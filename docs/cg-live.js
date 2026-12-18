/* CAIRO GLOBE — «عيش الخبر»: فيلم قصير يصنعه الذكاء الاصطناعي لكل خبر
   الخبر ← سكريبت ومشاهد (Gemini) ← صور من مصادر مفتوحة ورسمية + توضيح بالذكاء الاصطناعي موسوم ← تعليق صوتي بنبرة الخبر (Gemini TTS)
   ← تصميم المشاهد والحركة ← فيلم 9:16 بالصوت ← مراجعة المحرر واعتماده ← تاب «عيش الخبر» داخل الخبر.
   قواعد «المراسل الميداني الافتراضي»: لا ادعاء وجود في موقع الحدث، لا شهادات أو تفاصيل مختلقة، لا صورة مولدة تُعرض كأنها حقيقية،
   ولا صورة من وسيلة إعلام أخرى بلا ترخيص — كل مادة لها سطر في «سجل الحقوق». */
"use strict";

(() => { const i = NAV.findIndex(n => n[0] === "write"); if (i >= 0) NAV.splice(i + 1, 0, ["live", "نفّذ عيش الخبر"]); })();

const LV_W = 1080, LV_H = 1920, LV_INTRO = 2.6, LV_OUTRO = 3.2;
const LV_TONES = {
  sad: ["حزينة ومتأثرة", "Charon", "slowly, in a soft, low, moved and sad voice, like a respectful documentary narrator", CG.lav],
  calm: ["هادئة ورزينة", "Kore", "calmly and steadily, in a measured, serious voice", CG.teal],
  neutral: ["إخبارية محايدة", "Kore", "clearly, like a professional neutral news anchor", CG.paper],
  joy: ["فرحانة ودافئة", "Puck", "warmly and joyfully, with a smile in the voice", CG.teal],
  pride: ["فخر وأمل", "Fenrir", "proudly and uplifting, with warm energy", CG.orange],
  urgent: ["عاجلة وجادة", "Orus", "seriously and urgently, but controlled and calm", CG.orange]
};
const LV_VOICES = ["Kore", "Charon", "Puck", "Fenrir", "Orus", "Aoede", "Leda", "Zephyr", "Sulafat", "Achird"];
const LV_CH = ["البداية", "اللي حصل", "الأرقام", "دلوقتي", "ما نعرفه"];
const LV_SRC = { article: "صورة الخبر", upload: "رسمية / من فريقنا", commons: "ويكيميديا كومنز", openverse: "Openverse", ai: "توضيح بالذكاء الاصطناعي", design: "تصميم كايرو جلوب" };
const LV = { art: null, plan: null, media: [], wav: null, buf: null, dur: 0, times: [], playing: false, t: 0, raf: 0, actx: null, srcNode: null, film: null, uploads: [], busy: false, cands: {} };

/* ---------- التخزين: IndexedDB للفيلم والصور، وlocalStorage للملخص ---------- */
function lvDB() { return new Promise((res, rej) => { const r = indexedDB.open("cg_live", 1); r.onupgradeneeded = () => r.result.createObjectStore("films", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function lvPut(o) { const db = await lvDB(); return new Promise((res, rej) => { const t = db.transaction("films", "readwrite"); t.objectStore("films").put(o); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function lvGet(id) { const db = await lvDB(); return new Promise(res => { const r = db.transaction("films").objectStore("films").get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); }
const lvMeta = (id, v) => { const m = store.get("live_meta", {}); if (v === undefined) return m[id] || null; if (v === null) delete m[id]; else m[id] = { ...(m[id] || {}), ...v }; store.set("live_meta", m); };

/* ---------- Gemini: نص، صوت، صورة ---------- */
async function lvCall(models, body) {
  const key = store.get("gemini_key", ""); if (!key) throw new Error("أضف مفتاح Gemini من صفحة Settings");
  let last;
  for (const m of [...new Set(models.filter(Boolean))]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({})); if (r.ok) return { j, model: m };
    last = new Error(j.error?.message || ("HTTP " + r.status));
    if (r.status === 400 && !/model|not found|not supported|modalit/i.test(j.error?.message || "")) throw last;
  }
  throw last;
}
const TTS_MODELS = () => [store.get("tts_model", ""), "gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts", "gemini-2.5-pro-preview-tts"];
const IMG_MODELS = () => [store.get("img_model", ""), "gemini-2.5-flash-image", "gemini-2.5-flash-image-preview", "gemini-3-pro-image-preview"];
function pcmToWav(b64, rate = 24000) {
  const pcm = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)), h = new ArrayBuffer(44), v = new DataView(h), s = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  s(0, "RIFF"); v.setUint32(4, 36 + pcm.length, true); s(8, "WAVE"); s(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, pcm.length, true);
  return new Blob([h, pcm], { type: "audio/wav" });
}
async function lvTTS(text, tone, voice) {
  const T = LV_TONES[tone] || LV_TONES.neutral;
  const prompt = `Read the following Arabic news narration ${T[2]}. Pronounce Arabic correctly, pause briefly between paragraphs. Read only the Arabic text:\n\n${text}`;
  const { j, model } = await lvCall(TTS_MODELS(), { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice || T[1] } } } } });
  const p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData); if (!p) throw new Error("لم يرجع صوت");
  store.set("tts_model", model); const rate = +((p.inlineData.mimeType || "").match(/rate=(\d+)/)?.[1] || 24000);
  return pcmToWav(p.inlineData.data, rate);
}
async function lvIllustrate(prompt) {
  const full = `${prompt}\n\nStyle: premium documentary-inspired editorial illustration for an international news outlet, cinematic natural light, muted realistic tones with dark charcoal and a restrained warm orange accent. Vertical 9:16 composition, clean negative space in the lower third. Symbolic scene only: no identifiable real people, no faces in close-up, no victims, no blood, no weapons in use, no text, no letters, no logos, no flags with text, no watermark. Do not pretend to show the actual event.`;
  const { j, model } = await lvCall(IMG_MODELS(), { contents: [{ parts: [{ text: full }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } });
  const p = j.candidates?.[0]?.content?.parts?.find(x => x.inlineData); if (!p) throw new Error("لم ترجع صورة");
  store.set("img_model", model); return `data:${p.inlineData.mimeType || "image/png"};base64,${p.inlineData.data}`;
}

/* ---------- الصور المفتوحة: ويكيميديا كومنز + Openverse (مع فحص الترخيص وإمكانية الرسم) ---------- */
const stripHTML = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const OK_LIC = l => /^(cc0|cc[- ]by(?![-\s]?(nc|nd))|cc[- ]by[- ]sa|public domain|pd\b|pdm)/i.test(String(l || "").trim()) && !/nc|nd/i.test(String(l || ""));
async function searchCommons(q) {
  const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1400`;
  const j = await (await fetch(u)).json().catch(() => ({}));
  return Object.values(j.query?.pages || {}).map(p => { const ii = p.imageinfo?.[0] || {}, m = ii.extmetadata || {};
    return { src: "commons", url: ii.thumburl || ii.url, w: ii.width, title: stripHTML(m.ObjectName?.value || p.title.replace(/^File:/, "")), desc: stripHTML(m.ImageDescription?.value).slice(0, 180),
      author: stripHTML(m.Artist?.value).slice(0, 80) || "غير مذكور", license: stripHTML(m.LicenseShortName?.value), page: ii.descriptionurl, date: stripHTML(m.DateTimeOriginal?.value).slice(0, 20) }; })
    .filter(x => x.url && x.w >= 700 && OK_LIC(x.license));
}
async function searchOpenverse(q) {
  const j = await (await fetch(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=commercial,modification&page_size=6&mature=false`)).json().catch(() => ({}));
  return (j.results || []).map(r => ({ src: "openverse", url: r.url, thumb: r.thumbnail, title: r.title || "", desc: (r.tags || []).slice(0, 8).map(t => t.name).join(", "), author: r.creator || "غير مذكور",
    license: `${String(r.license || "").toUpperCase().replace(/^BY/, "CC BY").replace(/^CC0$/, "CC0")} ${r.license_version || ""}`.trim(), page: r.foreign_landing_url, date: "" })).filter(x => x.url);
}
function loadCORS(url, ms = 15000) {
  return new Promise(res => { const im = new Image(); let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    im.crossOrigin = "anonymous"; im.referrerPolicy = "no-referrer";
    im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 2; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 2, 2); x.getImageData(0, 0, 1, 1); fin(im); } catch { fin(null); } };
    im.onerror = () => fin(null); im.src = url; setTimeout(() => fin(null), ms); });
}
function imgToData(im, max = 1400) { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", .86); }
const dataImg = d => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = d; });

/* ---------- 1) السكريبت والمشاهد ---------- */
const LV_RULES = `قواعد «المراسل الميداني الافتراضي» في كايرو جلوب (إلزامية):
- الفيلم يحكي الخبر بأسلوب المراسل الميداني لكن لا يدّعي أبدًا أن كايرو جلوب في موقع الحدث: ممنوع «من قلب الحدث» و«مراسلنا يشاهد» و«شاهدنا». استخدم «تشير المعلومات المتاحة»، «بحسب [الجهة]»، «تتجه الأنظار إلى».
- ممنوع اختلاق أي شاهد أو اقتباس أو رقم أو تفصيلة حسية (أصوات، روائح، مشاهد) غير موجودة في النص.
- كل رقم يُنسب لمصدره ويُذكر إن كان أوليًا. الروايات المتضاربة تُعرض كما هي دون حسم.
- احترام كرامة الضحايا وخصوصيتهم، لا تفاصيل دموية.
- الفصل بين ما تأكد، وما تقوله جهة بعينها، وما لا يزال غير معروف.`;
function lvPrompt(a, o) {
  const n = { 45: 5, 60: 6, 90: 8 }[o.len] || 6, words = Math.round(o.len * 2.2);
  return `${CG_POLICY}\n\n${LV_RULES}\n\nحوّل الخبر التالي إلى فيلم قصير «عيش الخبر» مدته نحو ${o.len} ثانية (التعليق الصوتي كله ${words - 15}–${words} كلمة) مقسّم إلى ${n} مشاهد.
لغة التعليق: ${o.lang === "eg" ? "عامية مصرية محترمة وواضحة، بلا ألفاظ سوقية" : "فصحى مبسطة قريبة من الناس"}. التعليق يحكي ما حدث كقصة متصلة بنبرة تناسب الخبر، لكن بلا مبالغة.
اختر النبرة: sad (وفاة، كارثة، معاناة)، calm (خبر جاد هادئ)، neutral (إداري/سياسي عادي)، joy (فرحة، تكريم، نجاح)، pride (إنجاز مصري/عربي)، urgent (عاجل وتطور خطير).
الفصول بالترتيب: ${LV_CH.join(" ← ")}. ليس شرطًا استخدام كل الفصول، لكن المشهد الأخير «ما نعرفه» إذا كان في الخبر معلومات لم تتأكد بعد.
أنواع المشاهد: photo (صورة)، map (خريطة لمكان الحدث — حدد كود الدولة ISO2)، number (رقم مهم موجود حرفيًا في الخبر)، quote (اقتباس حرفي من الخبر)، known (ما نعرفه/ما لا نعرفه).
لكل مشهد photo اكتب search_en: كلمات إنجليزية للبحث في ويكيميديا كومنز عن صورة حقيقية للمكان أو المؤسسة أو الشيء (مبنى، مدينة، جامعة، معمل، شعار مؤسسة)، وليس للحدث نفسه؛ وإذا كان الخبر عن شخص معروف ضع اسمه بالإنجليزية. واكتب illustration_en: وصف إنجليزي لمشهد توضيحي رمزي بلا أشخاص معروفين ولا وجوه ولا نص، يُستخدم فقط لو مفيش صورة حقيقية.
أعد JSON فقط:
{"tone":"…","title":"عنوان الفيلم 4-8 كلمات","hook":"جملة افتتاحية على الشاشة 5-10 كلمات","country":"ISO2 لمكان الحدث",
"scenes":[{"chapter":"…","kind":"photo|map|number|quote|known","narration":"جملة التعليق الصوتي لهذا المشهد","caption":"عنوان المشهد على الشاشة 3-8 كلمات","key":"كلمة أو كلمتان من caption تتلون",
"search_en":"…","illustration_en":"…","country":"ISO2","number":"الرقم كما هو","number_label":"ماذا يعني الرقم","quote":"","speaker":"","known":["…"],"unknown":["…"]}],
"see_coverage":["أسماء وسائل الإعلام التي نشرت الخبر إن وردت في النص"]}

━━ الخبر ━━
العنوان: ${a.title}
${a.subtitle || ""}
${a.body}
المصدر: ${a.srcName || ""} (${SRC_TYPES[a.srcType] || ""})`;
}

/* ---------- 2) اختيار الصور بالذكاء الاصطناعي ---------- */
async function lvPickImages(plan, log) {
  const sc = plan.scenes, wantOpen = $("#lvopen")?.checked !== false;
  const pool = [];
  if (LV.art.image) pool.push({ src: "article", data: LV.art.image, title: "صورة الخبر", author: LV.art.imageCredit || "غير مذكور", license: "حسب حقوق صورة الخبر", page: LV.art.link || "" });
  LV.uploads.forEach(u => pool.push(u));
  LV.cands = {};
  if (wantOpen) {
    await Promise.all(sc.map(async (s, i) => { if (s.kind !== "photo" || !s.search_en) return;
      const [a, b] = await Promise.all([searchCommons(s.search_en).catch(() => []), searchOpenverse(s.search_en).catch(() => [])]); LV.cands[i] = [...a, ...b].slice(0, 8); }));
    const list = Object.entries(LV.cands).filter(([, c]) => c.length);
    if (list.length) {
      log("الذكاء الاصطناعي بيختار الصور المناسبة ويستبعد اللي مش مطابقة…");
      const q = `أنت محرر صور في كايرو جلوب. لكل مشهد اختر رقم الصورة المناسبة من المرشحات أو -1 لو مفيش صورة مناسبة.
شروط القبول: الصورة تُظهر المكان أو المؤسسة أو الشيء أو الشخص المذكور فعلًا. ارفض أي صورة لشخص آخر غير المقصود، أو لحدث مختلف، أو صورة قديمة تُفهم كأنها من الحدث نفسه، أو صورة صادمة. لو الصورة أرشيفية للمكان فهذا مقبول.
الخبر: ${LV.art.title}
${list.map(([i, c]) => `المشهد ${i}: ${sc[i].caption} — ${sc[i].narration}\n${c.map((x, k) => `  [${k}] ${x.title} — ${x.desc}`).join("\n")}`).join("\n\n")}
أعد JSON فقط: {"picks":{"رقم المشهد": رقم الصورة أو -1}}`;
      try { const j = parseJSON(await gemini(q)); Object.entries(j.picks || {}).forEach(([i, k]) => { if (LV.cands[i] && k >= 0 && LV.cands[i][k]) { const c = LV.cands[i].splice(k, 1)[0]; LV.cands[i].unshift(c); LV.cands[i].picked = true; } }); } catch { }
    }
  }
  const media = [];
  let pi = 0;
  for (let i = 0; i < sc.length; i++) {
    const s = sc[i]; media[i] = null;
    if (s.kind !== "photo") { media[i] = { src: "design", title: s.kind === "map" ? "توضيح بالخريطة" : "تصميم", author: "كايرو جلوب", license: "ملك كايرو جلوب" }; continue; }
    if (pi < pool.length) { const p = pool[pi++]; media[i] = { ...p, img: await dataImg(p.data) }; continue; }
    const c = LV.cands[i]; if (c?.picked) { for (const x of c.slice(0, 3)) { let im = await loadCORS(x.url); if (!im && x.thumb) im = await loadCORS(x.thumb); if (im) { const d = imgToData(im); media[i] = { ...x, data: d, img: await dataImg(d) }; break; } } }
    if (media[i]) { log(`المشهد ${i + 1}: صورة من ${LV_SRC[media[i].src]} (${media[i].license})`); continue; }
    if ($("#lvai")?.checked && s.illustration_en) {
      try { log(`المشهد ${i + 1}: مفيش صورة حقيقية مسموحة — بيرسم مشهد توضيحي…`); const d = await lvIllustrate(s.illustration_en); media[i] = { src: "ai", data: d, img: await dataImg(d), title: s.illustration_en, author: "توليد بالذكاء الاصطناعي (Gemini)", license: "توضيحي — ليس من الحدث" }; continue; }
      catch (e) { log(`التوليد غير متاح بمفتاحك المجاني (${e.message.slice(0, 80)}) — هيتحول لمشهد مصمم`); }
    }
    media[i] = { src: "design", title: "مشهد مصمم بلا صورة", author: "كايرو جلوب", license: "ملك كايرو جلوب" };
  }
  return media;
}

/* ---------- 3) التوقيت ---------- */
function lvTiming() {
  const sc = LV.plan.scenes, L = sc.map(s => Math.max(12, (s.narration || "").length)), sum = L.reduce((a, b) => a + b, 0);
  const total = LV.buf ? LV.buf.duration : Math.max(sc.length * 5, sum / 14);
  let t = LV_INTRO; LV.times = sc.map((s, i) => { const d = Math.max(3.2, total * L[i] / sum); const r = [t, d]; t += d; return r; });
  LV.dur = t + LV_OUTRO;
}

/* ---------- 4) رسم المشاهد ---------- */
const lvEase = v => 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3);
function lvKB(c, img, p, dir, dark = 0) {
  const s0 = Math.max(LV_W / img.width, LV_H / img.height), s = s0 * (1.04 + .1 * p), dw = img.width * s, dh = img.height * s;
  const x = (LV_W - dw) / 2 + (dir ? 1 : -1) * (dw - LV_W) * .35 * (p - .5), y = (LV_H - dh) / 2 - (dh - LV_H) * .15 * (p - .5);
  c.drawImage(img, x, y, dw, dh); if (dark) { c.fillStyle = `rgba(20,21,26,${dark})`; c.fillRect(0, 0, LV_W, LV_H); }
}
function lvBlobs(c, t, acc) {
  c.fillStyle = CG.ink; c.fillRect(0, 0, LV_W, LV_H);
  [[acc, .3, 520, 0], [CG.teal, .7, 440, 2], [CG.lav, .5, 380, 4]].forEach(([col, fx, r, ph]) => { const x = LV_W * fx + Math.sin(t * .4 + ph) * 160, y = 700 + Math.cos(t * .3 + ph) * 260, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + "55"); g.addColorStop(1, col + "00"); c.fillStyle = g; c.fillRect(0, 0, LV_W, LV_H); });
}
function lvPill(c, text, xR, y, bg, fg, size = 28) { c.font = `800 ${size}px Cairo`; c.direction = "rtl"; const w = c.measureText(text).width + size * 1.2, h = size * 1.7; c.fillStyle = bg; cgRound(c, xR - w, y, w, h, h / 2); c.fill(); c.fillStyle = fg; c.textAlign = "right"; c.fillText(text, xR - size * .6, y + h * .7); return w; }
function lvMap(c, s, p) {
  c.fillStyle = CG.ink; c.fillRect(0, 0, LV_W, LV_H);
  if (!CGWORLD || typeof d3 === "undefined") return;
  const code = (s.country || LV.plan.country || "").toUpperCase(), f = countryFeature(code), eg = countryFeature("EG");
  const ws = (LV_W - 60) / (2 * Math.PI), ts = f ? d3.geoMercator().fitExtent([[180, 420], [LV_W - 180, 1080]], f).scale() : ws * 3;
  const k = lvEase(p / .55), sc = ws + (Math.min(ts, ws * 14) - ws) * k;
  const ctr = f ? d3.geoCentroid(f) : [31.2, 30]; const proj = d3.geoMercator().scale(sc).center([ctr[0] * k, ctr[1] * k]).translate([LV_W / 2, 760]); const path = d3.geoPath(proj, c);
  CGWORLD.forEach(g => { if (g.properties?.name === "Antarctica") return; c.beginPath(); path(g); c.fillStyle = g === f ? CG.orange : (g === eg ? "#4A4D57" : "#2A2C33"); c.fill(); c.strokeStyle = CG.ink; c.lineWidth = 1; c.stroke(); });
  if (f) { const [x, y] = proj(ctr), r = 20 + 30 * ((p * 3) % 1); c.strokeStyle = CG.orange; c.globalAlpha = 1 - ((p * 3) % 1); c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.globalAlpha = 1;
    c.fillStyle = CG.paper; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill();
    c.font = "900 64px Cairo"; c.textAlign = "center"; c.direction = "rtl"; c.fillStyle = CG.paper; c.fillText(cName(code), LV_W / 2, 1180);
    if (code !== "EG") { c.font = "700 36px Cairo"; c.fillStyle = CG.muted; c.fillText(`على بُعد ${kmFromCairo(ctr).toLocaleString("en")} كم من القاهرة`, LV_W / 2, 1240); } }
  lvPill(c, "توضيح بالخريطة", LV_W - 64, 300, CG.ink2, CG.muted, 26);
}
function lvNumber(c, s, p, acc, t) {
  lvBlobs(c, t, acc); const raw = String(s.number || ""), m = raw.match(/[\d.,]+/), n = m ? parseFloat(m[0].replace(/,/g, "")) : NaN, k = lvEase(p / .5);
  const shown = isNaN(n) ? raw : raw.replace(m[0], (Number.isInteger(n) ? Math.round(n * k) : (n * k).toFixed(1)).toLocaleString("en"));
  c.textAlign = "center"; c.direction = "rtl"; let fs = 300; do { c.font = `900 ${fs}px Cairo`; fs -= 10; } while (c.measureText(shown).width > LV_W - 120 && fs > 80);
  c.fillStyle = acc; c.fillText(shown, LV_W / 2, 900); cgPara(c, s.number_label || "", { x: 120, y: 960, w: LV_W - 240, size: 56, align: "center", maxLines: 3, color: CG.paper });
}
function lvQuote(c, s, p, acc, t) {
  lvBlobs(c, t, acc); c.fillStyle = acc; c.font = "900 260px Georgia"; c.textAlign = "right"; c.fillText("”", LV_W - 70, 620);
  const txt = s.quote || s.caption, words = txt.split(/\s+/), n = Math.ceil(words.length * lvEase(p / .6));
  cgPara(c, words.slice(0, n).join(" "), { x: 90, y: 600, w: LV_W - 180, size: 66, maxLines: 7, color: CG.paper });
  if (s.speaker) { c.font = "800 38px Cairo"; c.direction = "rtl"; c.textAlign = "right"; c.fillStyle = acc; c.fillText("— " + s.speaker, LV_W - 90, 1240); }
}
function lvKnown(c, s, p, t) {
  lvBlobs(c, t, CG.teal); c.direction = "rtl"; c.textAlign = "right";
  const col = (title, arr, y0, color, mark, delay) => { c.font = "900 52px Cairo"; c.fillStyle = color; c.fillText(title, LV_W - 90, y0); let y = y0 + 30;
    (arr || []).slice(0, 3).forEach((x, i) => { c.globalAlpha = lvEase((p - delay - i * .08) / .15); c.font = "900 40px Cairo"; c.fillStyle = color; c.fillText(mark, LV_W - 90, y + 58); y = cgPara(c, x, { x: 90, y, w: LV_W - 250, size: 40, weight: 700, maxLines: 3 }) + 16; c.globalAlpha = 1; }); return y; };
  const y = col("ما نعرفه", s.known, 470, CG.teal, "✓", 0); col("ما لا نعرفه بعد", s.unknown, Math.max(y + 110, 980), CG.orange, "؟", .3);
}
function lvSceneBody(c, i, lt) {
  const s = LV.plan.scenes[i], m = LV.media[i], d = LV.times[i][1], p = Math.min(1, lt / d), tc = (LV_TONES[LV.plan.tone] || LV_TONES.neutral)[3], acc = tc === CG.paper ? CG.orange : tc;
  if (s.kind === "map") lvMap(c, s, p);
  else if (s.kind === "number") lvNumber(c, s, p, acc, LV.t);
  else if (s.kind === "quote") lvQuote(c, s, p, acc, LV.t);
  else if (s.kind === "known") lvKnown(c, s, p, LV.t);
  else if (m?.img) { c.fillStyle = CG.ink; c.fillRect(0, 0, LV_W, LV_H); lvKB(c, m.img, p, i % 2); }
  else lvBlobs(c, LV.t, acc);
  return { s, m, p, acc };
}
function lvChrome(c, i, lt, info) {
  const { s, m, acc } = info, sc = LV.plan.scenes;
  let g = c.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, "rgba(20,21,26,.85)"); g.addColorStop(1, "rgba(20,21,26,0)"); c.fillStyle = g; c.fillRect(0, 0, LV_W, 420);
  g = c.createLinearGradient(0, 1050, 0, LV_H); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(.45, "rgba(20,21,26,.85)"); g.addColorStop(1, CG.ink); c.fillStyle = g; c.fillRect(0, 1050, LV_W, LV_H - 1050);
  c.fillStyle = "rgba(244,241,234,.18)"; c.fillRect(0, 0, LV_W, 8); c.fillStyle = CG.orange; c.fillRect(LV_W - LV_W * (LV.t / LV.dur), 0, LV_W * (LV.t / LV.dur), 8);
  cgLogo(c, 60, 92, 26, "dark"); lvPill(c, "▶ عيش الخبر", LV_W - 60, 58, CG.orange, CG.ink, 28);
  // الفصول
  const chs = [...new Set(sc.map(x => x.chapter))]; c.font = "700 26px Cairo"; let x = LV_W - 60;
  chs.forEach(ch => { const on = ch === s.chapter, w = c.measureText(ch).width + 34; c.fillStyle = on ? CG.paper : "rgba(244,241,234,.14)"; cgRound(c, x - w, 160, w, 48, 24); c.fill(); c.fillStyle = on ? CG.ink : CG.paper; c.direction = "rtl"; c.textAlign = "right"; c.fillText(ch, x - 17, 194); x -= w + 10; });
  if (m?.src === "ai") lvPill(c, "صورة توضيحية بالذكاء الاصطناعي — ليست من الحدث", LV_W - 60, 232, "rgba(169,155,255,.92)", CG.ink, 24);
  // عنوان المشهد
  if (s.kind === "photo" || !s.kind) { c.globalAlpha = lvEase(lt / .6); const y = cgPara(c, s.caption || "", { x: 70, y: 1230, w: LV_W - 140, size: 72, weight: 900, maxLines: 3, key: s.key, accent: acc }); c.globalAlpha = 1; c.fillStyle = acc; c.fillRect(LV_W - 70 - 90, y + 14, 90, 7); }
  // الترجمة (التعليق الصوتي مكتوبًا)
  const words = (s.narration || "").split(/\s+/).filter(Boolean), chunks = []; for (let k = 0; k < words.length; k += 8) chunks.push(words.slice(k, k + 8).join(" "));
  if (chunks.length) { const ci = Math.min(chunks.length - 1, Math.floor(lt / (LV.times[i][1] / chunks.length))); c.font = "700 38px Cairo"; c.direction = "rtl"; const lines = cgWrap(c, chunks[ci], LV_W - 200).slice(0, 2);
    const h = lines.length * 54 + 30; c.fillStyle = "rgba(20,21,26,.78)"; cgRound(c, 80, 1640, LV_W - 160, h, 18); c.fill(); c.fillStyle = CG.paper; c.textAlign = "center"; lines.forEach((l, k) => c.fillText(l, LV_W / 2, 1640 + 56 + k * 54)); }
  // النبرة + الحقوق
  const T = LV_TONES[LV.plan.tone] || LV_TONES.neutral; c.font = "700 24px Cairo"; c.direction = "rtl"; c.textAlign = "left"; c.fillStyle = CG.muted;
  for (let k = 0; k < 14; k++) { const hh = 6 + Math.abs(Math.sin(LV.t * 6 + k)) * 22 * (LV.playing ? 1 : .3); c.fillRect(70 + k * 10, 1600 - hh / 2, 5, hh); }
  c.fillText("النبرة: " + T[0], 230, 1609);
  const cred = m ? (m.src === "design" ? (s.kind === "map" ? "توضيح بالخريطة — كايرو جلوب" : "تصميم كايرو جلوب") : `الصورة: ${m.author} · ${m.license} · ${LV_SRC[m.src]}`) : "";
  c.font = "600 22px Cairo"; c.textAlign = "right"; c.fillStyle = CG.muted; c.fillText(cred.slice(0, 95), LV_W - 70, 1872);
  c.fillStyle = CG.orange; c.fillRect(0, LV_H - 12, LV_W, 12);
}
function lvIntro(c, t) {
  const m = LV.media.find(x => x?.img); c.fillStyle = CG.ink; c.fillRect(0, 0, LV_W, LV_H); if (m) lvKB(c, m.img, t / LV_INTRO, 0, .62); else lvBlobs(c, t, CG.orange);
  const k = lvEase(t / .8); c.globalAlpha = k; lvPill(c, "▶ عيش الخبر مع كايرو جلوب", LV_W - 80, 520, CG.orange, CG.ink, 40);
  const y = cgPara(c, LV.plan.title || LV.art.title, { x: 80, y: 640, w: LV_W - 160, size: 96, weight: 900, maxLines: 4, key: "", color: CG.paper });
  cgPara(c, LV.plan.hook || "", { x: 80, y: y + 20, w: LV_W - 160, size: 46, weight: 700, maxLines: 3, color: CG.muted });
  c.font = "700 32px Cairo"; c.direction = "rtl"; c.textAlign = "right"; c.fillStyle = CG.paper; c.fillText(`فيلم قصير · ${Math.round(LV.dur)} ثانية`, LV_W - 80, 1700); c.globalAlpha = 1;
  cgLogo(c, 60, 92, 26, "dark"); c.fillStyle = CG.orange; c.fillRect(0, LV_H - 12, LV_W, 12);
}
function lvOutro(c, t) {
  c.fillStyle = CG.ink; c.fillRect(0, 0, LV_W, LV_H); const k = lvEase(t / .7); c.globalAlpha = k;
  cgMark(c, LV_W / 2 - 110, 560, 220); c.font = `700 72px ${CG_SERIF}`; c.direction = "ltr"; c.textAlign = "center"; c.fillStyle = CG.paper; c.fillText("Cairo Globe", LV_W / 2, 900);
  c.font = "800 52px Cairo"; c.fillText("كايرو جلوب", LV_W / 2, 980); c.font = "600 36px Cairo"; c.fillStyle = CG.muted; c.direction = "rtl"; c.fillText("صوت لمصر، وعين على العالم", LV_W / 2, 1050);
  c.font = "800 40px Cairo"; c.fillStyle = CG.orange; c.fillText("الخبر كامل على cairoglobe.com", LV_W / 2, 1220);
  const used = [...new Set(LV.media.filter(Boolean).map(m => LV_SRC[m.src]))].join(" · "); c.font = "600 26px Cairo"; c.fillStyle = CG.muted; cgWrap(c, "المواد: " + used, LV_W - 200).forEach((l, i) => c.fillText(l, LV_W / 2, 1600 + i * 40));
  if (LV.media.some(m => m?.src === "ai")) { c.fillStyle = CG.lav; c.fillText("المشاهد التوضيحية مولدة بالذكاء الاصطناعي وليست صورًا من الحدث", LV_W / 2, 1720); }
  c.globalAlpha = 1; c.fillStyle = CG.orange; c.fillRect(0, LV_H - 12, LV_W, 12);
}
function lvFrame() {
  const cv = $("#lvc"); if (!cv || !LV.plan) return; const c = cv.getContext("2d"), t = LV.t;
  if (t < LV_INTRO) return lvIntro(c, t);
  if (t >= LV.dur - LV_OUTRO) return lvOutro(c, t - (LV.dur - LV_OUTRO));
  const i = Math.max(0, LV.times.findIndex(([a, d]) => t >= a && t < a + d)), lt = t - LV.times[i][0];
  const info = lvSceneBody(c, i, lt);
  if (lt < .5 && i > 0) { c.save(); c.globalAlpha = 1 - lt / .5; lvSceneBody(c, i - 1, LV.times[i - 1][1]); c.restore(); }
  lvChrome(c, i, lt, info);
}

/* ---------- 5) تشغيل وتسجيل ---------- */
function lvStop() { cancelAnimationFrame(LV.raf); LV.playing = false; try { LV.srcNode?.stop(); } catch { } LV.srcNode = null; }
async function lvPlay(dest, onEnd) {
  lvStop(); await cgFonts(); LV.actx = LV.actx || new (window.AudioContext || window.webkitAudioContext)(); await LV.actx.resume();
  const t0 = LV.actx.currentTime + .05;
  if (LV.buf) { const s = LV.actx.createBufferSource(); s.buffer = LV.buf; s.connect(LV.actx.destination); if (dest) s.connect(dest); s.start(t0 + LV_INTRO); LV.srcNode = s; }
  LV.playing = true;
  const loop = () => { LV.t = LV.actx.currentTime - t0; if (LV.t >= LV.dur) { LV.t = LV.dur - .01; lvFrame(); lvStop(); onEnd && onEnd(); return; } lvFrame(); const sl = $("#lvscrub"); if (sl) sl.value = LV.t / LV.dur * 1000; LV.raf = requestAnimationFrame(loop); };
  LV.raf = requestAnimationFrame(loop);
}
window.lvToggle = () => LV.playing ? lvStop() : lvPlay();
window.lvSeek = v => { lvStop(); LV.t = v / 1000 * LV.dur; lvFrame(); };
window.lvRecord = () => new Promise((res, rej) => {
  try {
    const cv = $("#lvc"); LV.actx = LV.actx || new (window.AudioContext || window.webkitAudioContext)(); const dest = LV.actx.createMediaStreamDestination();
    const stream = new MediaStream([...cv.captureStream(30).getVideoTracks(), ...(LV.buf ? dest.stream.getAudioTracks() : [])]);
    const { rec, chunks } = recorderFor(stream);
    rec.onstop = async () => { LV.film = new Blob(chunks, { type: "video/webm" }); await lvSave(); lvRenderSide(); toast("الفيلم جاهز"); res(LV.film); };
    rec.start(); lvPlay(dest, () => setTimeout(() => rec.stop(), 350));
  } catch (e) { toast(e.message); rej(e); }
});

/* ---------- 6) الحفظ والتنزيل ---------- */
async function lvSave(extra = {}) {
  const a = LV.art; if (!a || !LV.plan) return;
  const media = LV.media.map(m => m && { ...m, img: undefined });
  await lvPut({ id: a.id, plan: LV.plan, media, wav: LV.wav, film: LV.film, created: new Date().toISOString(), ...extra });
  lvMeta(a.id, { dur: Math.round(LV.dur), tone: LV.plan.tone, hasFilm: !!LV.film, created: new Date().toISOString(), approved: extra.approved ?? lvMeta(a.id)?.approved ?? false });
}
function lvRights() { return LV.media.map((m, i) => m && { scene: i + 1, type: LV_SRC[m.src], title: m.title || "", owner: m.author || "", license: m.license || "", link: m.page || "", obtained: new Date().toISOString().slice(0, 10), ai_illustration: m.src === "ai" }).filter(Boolean); }
window.lvDownloadFilm = () => { if (!LV.film) return toast("سجّل الفيلم الأول"); const u = URL.createObjectURL(LV.film), x = document.createElement("a"); x.href = u; x.download = `cairo-globe-live-${LV.art.seo?.slug || LV.art.id}.webm`; x.click(); };
window.lvDownloadPack = () => {
  const pack = { type: "cairo-globe-live-story", article_id: LV.art.id, slug: LV.art.seo?.slug, title: LV.plan.title, tone: LV.plan.tone, duration: Math.round(LV.dur), approved: !!lvMeta(LV.art.id)?.approved,
    script: LV.plan.scenes.map((s, i) => ({ scene: i + 1, chapter: s.chapter, kind: s.kind, caption: s.caption, narration: s.narration, start: +(LV.times[i]?.[0] || 0).toFixed(2), duration: +(LV.times[i]?.[1] || 0).toFixed(2) })),
    rights_log: lvRights(), see_coverage: lvCoverage(), film_file: `cairo-globe-live-${LV.art.seo?.slug || LV.art.id}.webm`, embed_html: `<button class="cg-live-btn" data-film="{{LIVE_FILM_URL}}">▶ عيش الخبر مع كايرو جلوب — شوف أو اسمع الخبر في دقيقة</button>` };
  const b = new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" }), x = document.createElement("a"); x.href = URL.createObjectURL(b); x.download = `cairo-globe-live-${LV.art.seo?.slug || LV.art.id}.json`; x.click();
};
function lvCoverage() {
  const s = LV.art.storyId && (D.byId[LV.art.storyId] || store.get("saved_snap", {})[LV.art.storyId]);
  const L = (s?.articles || []).slice(0, 8).map(a => ({ name: a.source, url: a.url })); if (LV.art.link && !L.some(x => x.url === LV.art.link)) L.unshift({ name: LV.art.srcName || "المصدر", url: LV.art.link });
  L.push({ name: "بحث يوتيوب عن الخبر", url: "https://www.youtube.com/results?search_query=" + encodeURIComponent(LV.art.title) }); return L;
}

/* ---------- 7) خط الإنتاج الكامل ---------- */
window.lvRun = async () => {
  if (LV.busy) return; if (!LV.art) return toast("اختار الخبر الأول");
  const o = { len: +$("#lvlen").value, lang: $("#lvlang").value }, logEl = $("#lvlog"), b = $("#lvgo");
  const log = msg => { logEl.insertAdjacentHTML("beforeend", `<div>• ${esc(msg)}</div>`); logEl.scrollTop = 1e6; };
  LV.busy = true; b.disabled = true; logEl.innerHTML = ""; lvStop(); LV.film = null;
  try {
    log("بيكتب السكريبت ويقسم المشاهد بسياسة كايرو جلوب…");
    const plan = parseJSON(await gemini(lvPrompt(LV.art, o))); if (!plan.scenes?.length) throw new Error("لم يرجع مشاهد");
    const forced = $("#lvtone").value; if (forced !== "auto") plan.tone = forced; if (!LV_TONES[plan.tone]) plan.tone = "neutral";
    LV.plan = plan; log(`${plan.scenes.length} مشاهد · النبرة: ${LV_TONES[plan.tone][0]}`);
    if (plan.scenes.some(s => s.kind === "map")) await loadWorld().catch(() => null);
    log("بيدوّر على صور حقيقية مسموح بيها (ويكيميديا كومنز + Openverse + صورك)…"); LV.media = await lvPickImages(plan, log);
    log("بيسجّل التعليق الصوتي بنبرة الخبر (Gemini)…");
    try { LV.wav = await lvTTS(plan.scenes.map(s => s.narration).join("\n\n"), plan.tone, $("#lvvoice").value); LV.buf = await LV.actx_decode(LV.wav); log(`الصوت جاهز: ${Math.round(LV.buf.duration)} ثانية`); }
    catch (e) { LV.wav = null; LV.buf = null; log("الصوت مش متاح دلوقتي (" + e.message.slice(0, 90) + ") — الفيلم هيطلع بالترجمة المكتوبة، وتقدر تعيد الصوت بعدين"); }
    lvTiming(); renderLiveWork(); LV.t = 0; lvFrame();
    log(`بيصوّر الفيلم (${Math.round(LV.dur)} ثانية) — سيب الصفحة مفتوحة لحد ما يخلص…`); await lvRecord(); log("خلص ✓ راجع المشاهد، وبعدين «اعتماد».");
  } catch (e) { log("خطأ: " + e.message); toast("خطأ: " + e.message); }
  LV.busy = false; b.disabled = false;
};
LV.actx_decode = async blob => { LV.actx = LV.actx || new (window.AudioContext || window.webkitAudioContext)(); return LV.actx.decodeAudioData(await blob.arrayBuffer()); };
window.lvRevoice = async () => {
  const b = $("#lvrv"); b.disabled = true; b.textContent = "بيسجّل…";
  try { LV.wav = await lvTTS(LV.plan.scenes.map(s => s.narration).join("\n\n"), LV.plan.tone, $("#lvvoice").value); LV.buf = await LV.actx_decode(LV.wav); lvTiming(); LV.film = null; await lvSave(); renderLiveWork(); toast("الصوت الجديد جاهز — سجّل الفيلم تاني"); }
  catch (e) { toast("الصوت: " + e.message); } b.disabled = false; b.textContent = "إعادة الصوت";
};
window.lvEdit = (i, k, v) => { LV.plan.scenes[i][k] = v; LV.film = null; clearTimeout(LV._t); LV._t = setTimeout(() => { lvTiming(); lvFrame(); lvSave(); }, 300); };
window.lvTone = v => { LV.plan.tone = v; LV.film = null; lvFrame(); lvSave(); };
window.lvSwap = async i => {
  const c = LV.cands[i] || []; for (let k = 0; k < c.length; k++) { const x = c.shift(); c.push(x); let im = await loadCORS(x.url); if (!im && x.thumb) im = await loadCORS(x.thumb); if (im) { const d = imgToData(im); LV.media[i] = { ...x, data: d, img: await dataImg(d) }; LV.plan.scenes[i].kind = "photo"; LV.film = null; lvFrame(); lvRenderSide(); lvSave(); return; } }
  toast("مفيش صور بديلة مسموحة للمشهد ده — ارفع صورة رسمية أو من فريقك");
};
window.lvAI = async i => { try { toast("بيرسم مشهد توضيحي…"); const d = await lvIllustrate(LV.plan.scenes[i].illustration_en || LV.plan.scenes[i].caption); LV.media[i] = { src: "ai", data: d, img: await dataImg(d), title: LV.plan.scenes[i].illustration_en, author: "توليد بالذكاء الاصطناعي (Gemini)", license: "توضيحي — ليس من الحدث" }; LV.plan.scenes[i].kind = "photo"; LV.film = null; lvFrame(); lvRenderSide(); lvSave(); } catch (e) { toast("التوليد: " + e.message.slice(0, 120)); } };
window.lvUp = (i, inp) => { const f = inp.files[0]; if (!f) return; const credit = prompt("مصدر الصورة وحقوقها (مثال: وزارة التعليم العالي — صورة رسمية للنشر، أو تصوير فريق كايرو جلوب)", "") || "غير مذكور";
  cgLoadImage(f, 1600).then(async im => { const d = imgToData(im, 1600); LV.media[i] = { src: "upload", data: d, img: await dataImg(d), title: f.name, author: credit, license: "رسمية للنشر / ملك كايرو جلوب" }; LV.plan.scenes[i].kind = "photo"; LV.film = null; lvFrame(); lvRenderSide(); lvSave(); }); };
window.lvApprove = async () => { if (!LV.film) return toast("سجّل الفيلم الأول"); await lvSave({ approved: true }); lvMeta(LV.art.id, { approved: true }); toast("اتعتمد — ظهر تاب «عيش الخبر» في الخبر"); lvRenderSide(); };

/* ---------- 8) الواجهة ---------- */
VIEWS.live = (arg) => {
  if (arg) LV.art = ARTS.all()[arg] || (ART?.id === arg ? ART : null); if (!LV.art) { const id = store.get("cur_article", ""); LV.art = ARTS.all()[id] || null; }
  if (LV.art?.id === ART?.id && ART?.image) LV.art = ART;
  const list = Object.values(ARTS.all()).sort((x, y) => (y.updated || "").localeCompare(x.updated || "")).slice(0, 40);
  return `<h1>نفّذ <em>عيش الخبر</em></h1><p class="sub">الذكاء الاصطناعي يعمل فيلم قصير للخبر لوحده: يكتب السكريبت، يجيب الصور المسموح بيها، يرسم المشاهد الناقصة كتوضيح، يسجّل التعليق الصوتي بنبرة الخبر، ويصوّر الفيلم. بعد اعتمادك يظهر تاب «عيش الخبر» جوه الخبر.</p>
  <div class="panel"><div class="filters"><label>الخبر <select onchange="location.hash='#/live/'+this.value"><option value="">— اختار من «اكتب المادة» —</option>${list.map(a => `<option value="${a.id}" ${LV.art?.id === a.id ? "selected" : ""}>${esc((a.title || "").slice(0, 70))}${lvMeta(a.id)?.approved ? " · ▶ معتمد" : ""}</option>`).join("")}</select></label></div>
  ${LV.art ? `<b style="font-size:18px">${esc(LV.art.title)}</b><div class="meta">${esc(LV.art.section || "")} · ${esc(LV.art.srcName || "")} · ${LV.art.image ? "فيه صورة خبر" : "مفيش صورة خبر"}</div>
  <div class="filters" style="margin-top:10px"><label>المدة <select id="lvlen"><option value="45">45 ثانية</option><option value="60" selected>دقيقة</option><option value="90">دقيقة ونص</option></select></label>
   <label>لغة التعليق <select id="lvlang"><option value="fusha">فصحى مبسطة</option><option value="eg">مصري</option></select></label>
   <label>النبرة <select id="lvtone"><option value="auto">يحددها الذكاء الاصطناعي</option>${Object.entries(LV_TONES).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select></label>
   <label>الصوت <select id="lvvoice"><option value="">حسب النبرة</option>${LV_VOICES.map(v => `<option>${v}</option>`).join("")}</select></label></div>
  <div class="filters"><label><input type="checkbox" id="lvopen" checked> صور حقيقية مفتوحة الترخيص (ويكيميديا + Openverse)</label>
   <label><input type="checkbox" id="lvai" checked> مشاهد توضيحية بالذكاء الاصطناعي لو مفيش صورة (موسومة)</label></div>
  <label class="fl">صور رسمية أو من فريقنا (اختياري — بتدخل الأول) <input type="file" id="lvup" accept="image/*" multiple></label>
  <div class="note">المصادر: صورة الخبر وصورك ← صور ويكيميديا/Openverse بترخيص يسمح بإعادة النشر ← مشهد توضيحي مولد بعلامة واضحة ← خريطة/أرقام/اقتباس من تصميمنا. صور وفيديوهات القنوات والوكالات مش بتتنسخ؛ بتظهر كروابط «شوف تغطيتهم». كل مادة لها سطر في سجل الحقوق.</div>
  <button class="btn" id="lvgo" style="margin-top:10px;font-size:18px" onclick="lvRun()">نفّذ عيش الخبر — تلقائي بالكامل</button>
  <div id="lvlog" class="panel" style="max-height:190px;overflow:auto;font-size:14px;margin-top:10px"></div>` : `<div class="warn">مفيش خبر مختار — اكتب الخبر في «اكتب المادة» ودوس «نفّذ عيش الخبر».</div>`}</div>
  <div id="lvwork"></div>`;
};
AFTER.live = async () => {
  $("#lvup")?.addEventListener("change", async e => { LV.uploads = []; const credit = prompt("مصدر الصور وحقوقها (مثال: صور رسمية من رئاسة الجامعة، أو تصوير فريق كايرو جلوب)", "") || "غير مذكور";
    for (const f of e.target.files) { const im = await cgLoadImage(f, 1600); LV.uploads.push({ src: "upload", data: imgToData(im, 1600), title: f.name, author: credit, license: "رسمية للنشر / ملك كايرو جلوب" }); } toast(`${LV.uploads.length} صور اتضافت`); });
  if (!LV.art) return; const saved = await lvGet(LV.art.id);
  if (LV._for !== LV.art.id && !saved) { LV.plan = null; LV.media = []; LV.wav = null; LV.buf = null; LV.film = null; }
  if (saved && (!LV.plan || LV._for !== LV.art.id)) {
    LV.plan = saved.plan; LV.wav = saved.wav || null; LV.film = saved.film || null; LV.media = await Promise.all((saved.media || []).map(async m => m && (m.data ? { ...m, img: await dataImg(m.data) } : m)));
    LV.buf = LV.wav ? await LV.actx_decode(LV.wav).catch(() => null) : null; if (LV.plan.scenes.some(s => s.kind === "map")) await loadWorld().catch(() => null);
    lvTiming(); renderLiveWork(); LV.t = 1; lvFrame();
  } else if (LV.plan && LV._for === LV.art.id) { renderLiveWork(); lvFrame(); }
  LV._for = LV.art.id;
};
function renderLiveWork() {
  const w = $("#lvwork"); if (!w || !LV.plan) return;
  w.innerHTML = `<h2>الفيلم</h2><div class="grid g2"><div class="panel" style="text-align:center">
   <canvas id="lvc" width="${LV_W}" height="${LV_H}" style="width:100%;max-width:380px;border-radius:18px;background:#14151A"></canvas>
   <input type="range" id="lvscrub" min="0" max="1000" value="0" style="width:100%;max-width:380px" oninput="lvSeek(this.value)">
   <div class="filters" style="justify-content:center"><button class="btn" onclick="lvToggle()">تشغيل / إيقاف</button><button class="btn ghost" onclick="lvRecord()">سجّل الفيلم</button></div></div>
   <div id="lvside"></div></div>`;
  lvRenderSide();
}
function lvRenderSide() {
  const el = $("#lvside"); if (!el || !LV.plan) return; const meta = lvMeta(LV.art.id) || {};
  el.innerHTML = `<div class="panel"><div class="filters"><label>النبرة <select onchange="lvTone(this.value)">${Object.entries(LV_TONES).map(([k, v]) => `<option value="${k}" ${LV.plan.tone === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>
   <button class="btn ghost" id="lvrv" onclick="lvRevoice()">إعادة الصوت</button>${LV.wav ? `<audio controls src="${URL.createObjectURL(LV.wav)}" style="height:36px"></audio>` : `<span class="meta">بدون صوت</span>`}</div>
   <div class="meta">${Math.round(LV.dur)} ثانية · ${LV.film ? "الفيلم متسجّل ✓" : "<b>اتعدّل — سجّل الفيلم تاني</b>"} · ${meta.approved ? "معتمد ✓" : "مش معتمد"}</div>
   <div class="filters" style="margin-top:8px"><button class="btn teal" onclick="lvApprove()">اعتماد — يظهر في الخبر</button><button class="btn ghost" onclick="lvDownloadFilm()">تنزيل الفيلم (WebM)</button><button class="btn ghost" onclick="lvDownloadPack()">تنزيل حزمة عيش الخبر</button><button class="btn ghost" onclick="openLiveFilm('${LV.art.id}')">معاينة كقارئ</button></div></div>
  <h2>المشاهد</h2>${LV.plan.scenes.map((s, i) => { const m = LV.media[i];
    return `<div class="panel" style="margin-bottom:8px"><div class="meta"><b>${i + 1}. ${esc(s.chapter || "")}</b> · ${esc({ photo: "صورة", map: "خريطة", number: "رقم", quote: "اقتباس", known: "ما نعرفه" }[s.kind] || s.kind)} · ${m ? esc(LV_SRC[m.src] + " — " + (m.license || "")) : ""} <a href="javascript:lvJump(${i})">شوف المشهد</a></div>
     <label class="fl">على الشاشة<input value="${esc(s.caption || "")}" oninput="lvEdit(${i},'caption',this.value)"></label>
     <label class="fl">التعليق الصوتي<textarea style="min-height:60px" oninput="lvEdit(${i},'narration',this.value)">${esc(s.narration || "")}</textarea></label>
     ${s.kind === "photo" ? `<div class="filters"><button class="btn ghost" onclick="lvSwap(${i})">صورة مفتوحة تانية</button><button class="btn ghost" onclick="lvAI(${i})">مشهد توضيحي بالذكاء الاصطناعي</button><label class="btn ghost">ارفع صورة<input type="file" accept="image/*" hidden onchange="lvUp(${i},this)"></label></div>` : ""}</div>`; }).join("")}
  <h2>سجل الحقوق</h2><div class="panel" style="font-size:13px">${lvRights().map(r => `<div class="row"><b>${r.scene}</b><span style="flex:1">${esc(r.type)} · ${esc(r.owner)} · ${esc(r.license)}</span>${r.link ? srcLink(r.link, "الرابط") : ""}</div>`).join("")}</div>
  <h2>شوف تغطيتهم</h2><div class="panel" style="font-size:14px">${lvCoverage().map(x => `<div class="row">${srcLink(x.url, x.name)}</div>`).join("")}<div class="meta">روابط فقط — على الموقع ممكن تتحول لتضمين رسمي من يوتيوب/X.</div></div>`;
}
window.lvJump = i => { lvStop(); LV.t = LV.times[i][0] + .8; lvFrame(); };

/* ---------- 9) تاب «عيش الخبر» داخل الخبر + مشغّل القارئ ---------- */
window.openLiveFilm = async id => {
  const s = await lvGet(id); if (!s?.film) return toast("الفيلم لسه مش متسجّل");
  const rights = (s.media || []).filter(Boolean).map(m => `${LV_SRC[m.src]}: ${m.author} — ${m.license}`);
  const o = document.createElement("div"); o.className = "lvmodal"; o.innerHTML = `<div class="lvbox"><button class="btn ghost lvx" onclick="this.closest('.lvmodal').remove()">✕</button>
   <div class="lvhead">▶ عيش الخبر مع كايرو جلوب <span>${esc(LV_TONES[s.plan.tone]?.[0] || "")}</span></div><video controls autoplay playsinline src="${URL.createObjectURL(s.film)}"></video>
   <details><summary>مصادر الصور والصوت</summary><div>${[...new Set(rights)].map(esc).join("<br>")}<br>التعليق الصوتي: صوت مولّد بالذكاء الاصطناعي (Gemini)</div></details></div>`;
  o.addEventListener("click", e => { if (e.target === o) o.remove(); }); document.body.appendChild(o);
};
(() => {
  const ah = articleHTML; articleHTML = function (a, plain) {
    const html = ah(a, plain), m = a?.id && lvMeta(a.id); if (!m?.approved) return html;
    const card = plain ? `<button class="cg-live-btn" data-film="{{LIVE_FILM_URL}}">▶ عيش الخبر مع كايرو جلوب — شوف أو اسمع الخبر في دقيقة</button>`
      : `<div class="lvcard" onclick="openLiveFilm('${a.id}')"><span class="lvplay">▶</span><div><b>عيش الخبر مع كايرو جلوب</b><div>شوف أو اسمع الخبر في دقيقة</div></div></div>`;
    return html.replace(/(<div class="byline">[\s\S]*?<\/div>)/, `$1${card}`);
  };
  const ae = articleEditor; articleEditor = function (a) { return ae(a).replace(`onclick="goSocial()">نفّذ السوشيال ←</button>`, `onclick="goSocial()">نفّذ السوشيال ←</button><button class="btn" style="background:#A99BFF;color:#14151A" onclick="goLive()">نفّذ عيش الخبر ←</button>`); };
  const vw = VIEWS.write; VIEWS.write = arg => vw(arg).replace(`<button class="btn teal" onclick="goSocial()">نفّذ السوشيال ←</button>`, `<button class="btn teal" onclick="goSocial()">نفّذ السوشيال ←</button><button class="btn" style="background:#A99BFF;color:#14151A" onclick="goLive()">نفّذ عيش الخبر ←</button>`);
})();
window.goLive = () => { if (!ART) return toast("نفّذ المادة أولًا"); ARTS.save(ART); LV.art = ART; location.hash = "#/live/" + ART.id; };
