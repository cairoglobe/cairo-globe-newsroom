/* CAIRO GLOBE — خاص كايرو جلوب: «على بُعد» تلقائي، «في نفس اللحظة»، «ارجع للأصل»، «الخبر الحي»، «3 عدسات»، «نوّر بلدك»، «مقياس التحقق» */
"use strict";
const TZ = { SA: "Asia/Riyadh", AE: "Asia/Dubai", KW: "Asia/Kuwait", QA: "Asia/Qatar", BH: "Asia/Bahrain", OM: "Asia/Muscat", YE: "Asia/Aden", JO: "Asia/Amman", LB: "Asia/Beirut", SY: "Asia/Damascus", IQ: "Asia/Baghdad", PS: "Asia/Gaza", IL: "Asia/Jerusalem",
  LY: "Africa/Tripoli", TN: "Africa/Tunis", DZ: "Africa/Algiers", MA: "Africa/Casablanca", SD: "Africa/Khartoum", SS: "Africa/Juba", MR: "Africa/Nouakchott", SO: "Africa/Mogadishu", DJ: "Africa/Djibouti", ET: "Africa/Addis_Ababa", KE: "Africa/Nairobi", NG: "Africa/Lagos", ZA: "Africa/Johannesburg", TD: "Africa/Ndjamena", ER: "Africa/Asmara",
  TR: "Europe/Istanbul", IR: "Asia/Tehran", GB: "Europe/London", FR: "Europe/Paris", DE: "Europe/Berlin", IT: "Europe/Rome", ES: "Europe/Madrid", NL: "Europe/Amsterdam", BE: "Europe/Brussels", SE: "Europe/Stockholm", NO: "Europe/Oslo", DK: "Europe/Copenhagen", CH: "Europe/Zurich", AT: "Europe/Vienna", GR: "Europe/Athens", PL: "Europe/Warsaw", UA: "Europe/Kyiv", RU: "Europe/Moscow", IE: "Europe/Dublin", PT: "Europe/Lisbon", FI: "Europe/Helsinki", CY: "Asia/Nicosia",
  US: "America/New_York", CA: "America/Toronto", MX: "America/Mexico_City", BR: "America/Sao_Paulo", AR: "America/Argentina/Buenos_Aires", CL: "America/Santiago", CO: "America/Bogota", VE: "America/Caracas",
  CN: "Asia/Shanghai", JP: "Asia/Tokyo", KR: "Asia/Seoul", IN: "Asia/Kolkata", PK: "Asia/Karachi", AF: "Asia/Kabul", BD: "Asia/Dhaka", ID: "Asia/Jakarta", MY: "Asia/Kuala_Lumpur", SG: "Asia/Singapore", TH: "Asia/Bangkok", VN: "Asia/Ho_Chi_Minh", PH: "Asia/Manila", AU: "Australia/Sydney", NZ: "Pacific/Auckland", KZ: "Asia/Almaty", AZ: "Asia/Baku", GE: "Asia/Tbilisi", AM: "Asia/Yerevan" };
function tzOff(z) { const n = new Date(); return (new Date(n.toLocaleString("en-US", { timeZone: z })) - new Date(n.toLocaleString("en-US", { timeZone: "UTC" }))) / 36e5; }
function tzText(code) { const z = TZ[code]; if (!z) return ""; const d = Math.round((tzOff(z) - tzOff("Africa/Cairo")) * 2) / 2; if (!d) return "نفس توقيت القاهرة"; const h = Math.abs(d), u = h === 1 ? "ساعة" : h === 2 ? "ساعتين" : `${h} ساعات`; return `${d > 0 ? "+" : "−"}${u} عن القاهرة`; }

VIEW_STATE.special = { tab: "alaboud" };
window.SPS = [];
const SP = { get slides() { return window.SPS; }, set slides(v) { window.SPS = v; }, story: "", code: "", d: {}, live: store.get("live_updates", {}), counts: "" };
VIEWS.special = () => {
  const v = VIEW_STATE.special, tb = (k, n) => `<button class="${v.tab === k ? "on" : ""}" onclick="VIEW_STATE.special.tab='${k}';route()">${n}</button>`;
  const T = { alaboud: alaboudUI, moment: momentUI, origin: originUI, live: liveUI, lenses: lensesUI, nawwar: nawwarUI, verify: verifyUI }[v.tab];
  return `<h1>خاص <em>كايرو جلوب</em></h1><p class="sub">الأشكال اللي بتميّز كايرو جلوب — كلها بتتبني من بيانات غرفة الأخبار الحقيقية، ومفيش رقم متألّف.</p>
  <div class="tabs">${tb("alaboud", "على بُعد")}${tb("moment", "في نفس اللحظة")}${tb("origin", "ارجع للأصل")}${tb("live", "الخبر الحي")}${tb("lenses", "3 عدسات")}${tb("nawwar", "نوّر بلدك")}${tb("verify", "مقياس التحقق")}</div>${T()}`;
};
AFTER.special = () => { cgFonts().then(() => { const t = VIEW_STATE.special.tab; if (t === "alaboud") { loadWorld().then(() => { if (SP.code) spCountry(SP.code, true); drawAla(); }); } if (["moment", "origin", "live", "lenses"].includes(t)) drawSlides(); if (t === "nawwar") drawNawwar(); }); };
const storyOpts = (filter = () => true) => D.stories.filter(filter).slice(0, 150).map(s => `<option value="${s.id}" ${SP.story === s.id ? "selected" : ""}>${esc((s.title_ar || s.title).slice(0, 90))}</option>`).join("");
const countryOpts = sel => D.countries.slice().sort((a, b) => a.ar.localeCompare(b.ar, "ar")).filter(c => c.code !== "EG").map(c => `<option value="${c.code}" ${sel === c.code ? "selected" : ""}>${esc(c.ar)}</option>`).join("");

/* على بُعد */
function alaboudUI() {
  const d = SP.d, inp = (k, l) => `<label class="fl">${l}<input value="${esc(d[k] || "")}" oninput="SP.d['${k}']=this.value;drawAla()"></label>`;
  return `<div class="grid g2"><div class="panel"><div class="note">اختار خبر عالمي — اللوحة تحسب المسافة من القاهرة وفرق الساعة لوحدها من بلد الخبر.</div>
  <label class="fl">الخبر <select onchange="spStory(this.value)"><option value="">—</option>${storyOpts(s => !(s.countries || []).includes("EG"))}</select></label>
  <label class="fl">البلد <select id="spc" onchange="spCountry(this.value)"><option value="">—</option>${countryOpts(SP.code)}</select></label>
  ${inp("city", "المدينة، الدولة")}${inp("km", "المسافة (كم) — محسوبة")}${inp("tz", "فرق الساعة — محسوب")}${inp("title", "العنوان")}${inp("why", "ليه يهمك في مصر؟ (سطرين، من الخبر فقط)")}${inp("source", "المصدر")}
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="spwhy" onclick="spWhy()">اكتب العنوان و«ليه يهمك» من الخبر</button><button class="btn teal" onclick="cgDownload($('#spa'),'cairo-globe-ala-boud-'+Date.now()+'.png')">تحميل PNG</button>
  <button class="btn ghost" onclick="MO.tpl='alaboud';MO.d={_code:SP.code,km:SP.d.km,city:SP.d.city};VIEW_STATE.visual.tab='motion';location.hash='#/visual'">نسخة فيديو متحركة ←</button></div></div>
  <div><canvas id="spa" style="width:100%;max-width:460px;border-radius:12px"></canvas></div></div>`;
}
window.spStory = id => { SP.story = id; const s = D.byId[id]; if (!s) return; SP.d.title = s.title_ar || s.title; SP.d.source = s.articles?.[0]?.source || ""; const c = (s.countries || []).find(x => x !== "EG"); if (c) { SP.code = c; route(); } else route(); };
window.spCountry = (code, quiet) => { SP.code = code; const f = countryFeature(code); if (f) SP.d.km = kmFromCairo(d3.geoCentroid(f)).toLocaleString("en-US"); SP.d.tz = tzText(code) || SP.d.tz || ""; SP.d.city = SP.d.city && quiet ? SP.d.city : cName(code); if (!quiet) route(); else drawAla(); };
function drawAla() { const c = $("#spa"); if (!c) return; c.width = 1080; c.height = 1350; TPL.alaboud.draw(c.getContext("2d"), SP.d, [], CG_ACC.teal); }
window.spWhy = async () => { const s = D.byId[SP.story]; if (!s) { toast("اختار خبر الأول"); return; } const b = $("#spwhy"); b.disabled = true;
  try { const j = parseJSON(await gemini(`${CG_POLICY}\nمن الخبر التالي فقط أعد JSON: {"title":"عنوان 8-12 كلمة","why":"سطران: ليه الخبر ده يهم القارئ في مصر (أسعار، مصريون هناك، سفر، قرار مصري) — بشرط أن يكون السبب واضحًا من الخبر، وإلا اكتب: يمس المنطقة التي نعيش فيها ونتابع تطوراته."}\n\n${storyMaterial(s)}`));
    Object.assign(SP.d, j); route(); } catch (e) { toast("خطأ: " + e.message); } b.disabled = false; };

/* شرائح عامة (في نفس اللحظة / ارجع للأصل / الخبر الحي / 3 عدسات) */
function slidesBox(extra = "") { return `<div id="slides" class="slides"></div><div class="filters" style="margin-top:8px">${extra}<label>صورة واحدة لكل الشرائح <input type="file" accept="image/*" onchange="slidesAllImg('SPS',this,'drawSlidesEd')"></label><button class="btn teal" onclick="dlSlides()">تحميل كل الشرائح PNG</button></div>`; }
function drawSlides() { const box = $("#slides"); if (!box) return; box.innerHTML = SP.slides.map((_, i) => `<canvas data-i="${i}" style="width:220px;border-radius:10px"></canvas>`).join("") || `<div class="empty">الشرائح هتظهر هنا.</div>`;
  box.querySelectorAll("canvas").forEach(cv => { const s = SP.slides[+cv.dataset.i]; cv.width = 1080; cv.height = 1350; cgSlide(cv.getContext("2d"), s); }); }
window.dlSlides = () => { const cs = [...document.querySelectorAll("#slides canvas")]; cs.forEach((c, i) => setTimeout(() => cgDownload(c, `cairo-globe-${VIEW_STATE.special.tab}-${i + 1}.png`), i * 400)); };
const tCairo = iso => iso ? new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }) : "";

function momentUI() {
  return `<div class="panel"><div class="note">«في نفس اللحظة»: كل شريحة نصّين بنفس الساعة — فوق القاهرة، وتحت مكان تاني في العالم. اللوحة بتختار الأزواج من أخبار آخر 24 ساعة اللي حصلت في نفس الساعة، وتقدر تعدّل أي نص.</div>
  <div class="filters"><label>عدد الشرائح <select id="mn">${[3, 4, 5, 6].map(n => `<option>${n}</option>`).join("")}</select></label><button class="btn" onclick="buildMoment()">اقترح الأزواج من غرفة الأخبار</button></div>
  ${slidesEditor()}${slidesBox()}</div>`;
}
window.buildMoment = () => {
  const n = +$("#mn").value, t0 = Date.now() - 24 * 36e5, time = s => new Date(s.articles?.[0]?.published || s.last_seen || 0).getTime(), recent = D.stories.filter(s => time(s) > t0);
  const eg = recent.filter(s => (s.countries || []).includes("EG")).sort((a, b) => b.score - a.score), wo = recent.filter(s => (s.countries || []).length && !(s.countries || []).includes("EG"));
  const used = new Set(); const pairs = [];
  eg.forEach(e => { if (pairs.length >= n) return; const te = time(e); const w = wo.filter(s => !used.has(s.id) && Math.abs(time(s) - te) < 36e5).sort((a, b) => b.score - a.score)[0]; if (w) { used.add(w.id); pairs.push([e, w]); } });
  if (!pairs.length) { toast("مفيش أزواج بنفس الساعة في آخر 24 ساعة — اكتبها يدويًا"); }
  SP.slides = [{ kicker: "في نفس اللحظة", count: `1/${pairs.length + 1}`, title: "في نفس اللحظة", body: "اللي كان بيحصل في القاهرة، واللي كان بيحصل في نفس الدقيقة في العالم. اسحب.", accent: CG.lav }]
    .concat(pairs.map(([e, w], i) => ({ kicker: "في نفس اللحظة", count: `${i + 2}/${pairs.length + 1}`, accent: CG.teal, top: { place: "القاهرة", time: tCairo(e.articles?.[0]?.published || e.last_seen), text: e.title_ar || e.title, src: e.articles?.[0]?.source }, bottom: { place: cName(w.countries[0]), time: tCairo(w.articles?.[0]?.published || w.last_seen), text: w.title_ar || w.title, src: w.articles?.[0]?.source }, source: "غرفة أخبار كايرو جلوب" })));
  $("#sled").innerHTML = slidesEditorInner(); drawSlides();
};
window.drawSlidesEd = () => { const e = $("#sled"); if (e) e.innerHTML = slidesEditorInner(); drawSlides(); };
function slidesEditor() { return `<div id="sled">${slidesEditorInner()}</div>`; }
function slidesEditorInner() {
  return SP.slides.map((s, i) => s.top ? `<div class="row" style="flex-wrap:wrap"><b>${i + 1}</b>
    <input value="${esc(s.top.time)}" style="width:70px" oninput="SP.slides[${i}].top.time=this.value;drawSlides()"><input value="${esc(s.top.text)}" style="flex:1;min-width:240px" oninput="SP.slides[${i}].top.text=this.value;drawSlides()">
    <input value="${esc(s.bottom.place)}" style="width:120px" oninput="SP.slides[${i}].bottom.place=this.value;drawSlides()"><input value="${esc(s.bottom.time)}" style="width:70px" oninput="SP.slides[${i}].bottom.time=this.value;drawSlides()"><input value="${esc(s.bottom.text)}" style="flex:1;min-width:240px" oninput="SP.slides[${i}].bottom.text=this.value;drawSlides()">${slideCtl("SPS", i, "drawSlides")}</div>`
    : `<div class="row" style="flex-wrap:wrap"><b>${i + 1}</b><input value="${esc(s.title)}" style="flex:1;min-width:240px" oninput="SP.slides[${i}].title=this.value;drawSlides()"><textarea style="min-height:60px;flex:2;min-width:260px" oninput="SP.slides[${i}].body=this.value;drawSlides()">${esc(s.body)}</textarea>${slideCtl("SPS", i, "drawSlidesEd")}</div>`).join("");
}

/* ارجع للأصل */
function originUI() {
  return `<div class="panel"><div class="note">«ارجع للأصل»: كاروسيل بالمقلوب. أول شريحة النتيجة النهارده، وكل سحبة ترجع خطوة لورا لحد «أصل الحكاية». اكتب الأحداث بترتيبها الطبيعي (الأقدم الأول) — كل سطر: التاريخ | الحدث.</div>
  <label class="fl">الخبر (اختياري — ليقترح Gemini السلسلة من مصادره فقط) <select id="ors"><option value="">—</option>${storyOpts()}</select></label>
  <textarea id="orl" style="min-height:150px" placeholder="2024 | …&#10;مارس 2025 | …&#10;اليوم | …">${esc(SP.originRaw || "")}</textarea>
  <div class="filters" style="margin-top:8px"><button class="btn ghost" id="orgen" onclick="originSuggest()">اقترح السلسلة من الخبر</button><button class="btn" onclick="buildOrigin()">ابنِ الشرائح</button></div>
  ${slidesEditor()}${slidesBox()}</div>`;
}
window.originSuggest = async () => { const s = D.byId[$("#ors").value]; if (!s) { toast("اختار خبر"); return; } const b = $("#orgen"); b.disabled = true;
  try { const t = await gemini(`${CG_POLICY}\nمن الخبر ومصادره التالية فقط، اكتب سلسلة الأحداث التي أوصلت إليه، من الأقدم للأحدث، كل سطر: التاريخ | الحدث (جملة واحدة). من 3 إلى 6 أسطر. لا تضف أي حدث غير مذكور. اكتب الأسطر فقط.\n\n${storyMaterial(s)}`);
    $("#orl").value = t.trim(); SP.originRaw = t.trim(); } catch (e) { toast("خطأ: " + e.message); } b.disabled = false; };
window.buildOrigin = () => { SP.originRaw = $("#orl").value; const ev = SP.originRaw.split("\n").map(l => l.split("|").map(x => x.trim())).filter(x => x[1]); if (ev.length < 2) { toast("اكتب حدثين على الأقل"); return; }
  const r = ev.slice().reverse(), n = r.length; SP.slides = r.map(([d, t], i) => ({ kicker: i === 0 ? "النهارده" : i === n - 1 ? "أصل الحكاية" : "ارجع خطوة", count: `${i + 1}/${n}`, title: d, body: t + (i < n - 1 ? "\n\nطب ده حصل ليه؟ اسحب ←" : ""), accent: i === n - 1 ? CG.teal : CG.orange, source: "كايرو جلوب" }));
  $("#sled").innerHTML = slidesEditorInner(); drawSlides(); };

/* الخبر الحي */
function liveUI() {
  const id = SP.liveId || "", L = SP.live[id] || { title: "", updates: [] };
  return `<div class="panel"><div class="note">«الخبر الحي»: القصة ليها رقم ثابت، وكل تحديث بيطلع بنفس الشكل ومكتوب عليه رقمه وساعته و«إيه اللي اتغيّر». كل البوستات تشاور على صفحة التغطية المباشرة على الموقع.</div>
  <div class="filters"><label>القصة <select onchange="SP.liveId=this.value;route()"><option value="">— قصة جديدة —</option>${Object.entries(SP.live).map(([k, x]) => `<option value="${k}" ${id === k ? "selected" : ""}>${esc(x.title.slice(0, 70))} (${x.updates.length})</option>`).join("")}</select></label></div>
  <label class="fl">عنوان القصة الثابت <input id="lvt" value="${esc(L.title)}"></label>
  <label class="fl">إيه اللي اتغيّر في التحديث الجديد (من مصدر مؤكد)<textarea id="lvx" style="min-height:80px"></textarea></label>
  <label class="fl">المصدر <input id="lvs"></label>
  <div class="filters"><button class="btn" onclick="addLive()">أضف التحديث وولّد الكارت</button></div>${slidesEditor()}
  ${L.updates.length ? `<div class="panel">${L.updates.map(u => `<div class="row"><div class="when">تحديث ${u.n} · ${esc(u.time)}</div><div>${esc(u.text)}</div></div>`).join("")}</div>` : ""}${slidesBox()}</div>`;
}
window.addLive = () => { const t = $("#lvt").value.trim(), x = $("#lvx").value.trim(); if (!t || !x) { toast("اكتب العنوان والتحديث"); return; }
  const id = SP.liveId || ("lv-" + Date.now().toString(36)); const L = SP.live[id] || { title: t, updates: [] }; L.title = t;
  const time = new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }); L.updates.push({ n: L.updates.length + 1, time, text: x, src: $("#lvs").value.trim() });
  SP.live[id] = L; SP.liveId = id; store.set("live_updates", SP.live); const u = L.updates[L.updates.length - 1];
  SP.slides = [{ kicker: `● الخبر الحي · تحديث ${u.n} · ${u.time}`, count: "", title: L.title, body: "إيه اللي اتغيّر: " + u.text + (L.updates.length > 1 ? "\n\nقبلها: " + L.updates.slice(-3, -1).reverse().map(p => `(${p.time}) ${p.text}`).join(" — ") : ""), accent: CG.orange, source: u.src }];
  route(); };

/* 3 عدسات */
function lensesUI() {
  return `<div class="panel"><div class="note">«3 عدسات»: نفس الخبر في 3 شرائح — العالم شايفه إزاي، العرب شايفينه إزاي، ويعني إيه ليك. الكلام بيتبني من عناوين المصادر الحقيقية اللي جمعتها اللوحة للقصة دي بس.</div>
  <label class="fl">الخبر <select id="lns"><option value="">—</option>${storyOpts(s => (s.articles || []).length >= 3)}</select></label>
  <div class="filters"><button class="btn" id="lngo" onclick="buildLenses()">ابنِ العدسات الثلاث</button></div>${slidesEditor()}${slidesBox()}</div>`;
}
window.buildLenses = async () => { const s = D.byId[$("#lns").value]; if (!s) { toast("اختار خبر"); return; } const b = $("#lngo"); b.disabled = true;
  const arts = s.articles.slice(0, 14).map(a => `- [${a.lang || ""}] ${a.source}: ${a.title}`).join("\n");
  try { const j = parseJSON(await gemini(`${CG_POLICY}\nالخبر: ${s.title_ar || s.title}\nعناوين المصادر الفعلية (مع لغتها):\n${arts}\n\nمن هذه العناوين فقط، أعد JSON:
{"world":{"title":"العالم شايفه إزاي (جملة)","body":"سطرين يلخصان زاوية المصادر غير العربية، مع ذكر أسماء مصدرين"},"arab":{"title":"العرب شايفينه إزاي","body":"سطرين يلخصان زاوية المصادر العربية، مع ذكر أسماء المصادر. إن لم توجد مصادر عربية اكتب ذلك بوضوح"},"you":{"title":"يعني إيه ليك","body":"سطران: الأثر على القارئ العربي، دون أي معلومة غير موجودة"}}`));
    SP.slides = [["world", "العالم", CG.lav], ["arab", "العرب", CG.teal], ["you", "إنت", CG.orange]].map(([k, n, col], i) => ({ kicker: `عدسة ${i + 1}: ${n}`, count: `${i + 1}/3`, title: j[k]?.title || "", body: j[k]?.body || "", accent: col, source: "مصادر متعددة — غرفة أخبار كايرو جلوب" }));
    $("#sled").innerHTML = slidesEditorInner(); drawSlides(); } catch (e) { toast("خطأ: " + e.message); } b.disabled = false; };

/* نوّر بلدك */
function nawwarUI() {
  return `<div class="grid g2"><div class="panel"><div class="note">هدفنا 1000 قارئ في كل دولة. الأرقام لازم تكون حقيقية من أداة إحصائيات الموقع (Cloudflare Web Analytics أو Google Analytics → الزوار حسب البلد). الصق الأرقام هنا — كل سطر: البلد: العدد — وتطلع الخريطة وكارت «نوّرت».</div>
  <textarea id="nwc" style="min-height:200px" placeholder="السويد: 1000&#10;هولندا: 870&#10;كندا: 640" oninput="SP.counts=this.value;drawNawwar()">${esc(SP.counts)}</textarea>
  <div class="filters" style="margin-top:8px"><button class="btn teal" onclick="cgDownload($('#nwmap'),'cairo-globe-nawwar-'+Date.now()+'.png')">تحميل كارت «نوّرت»</button></div></div>
  <div><canvas id="nwmap" style="width:100%;max-width:460px;border-radius:12px"></canvas></div></div>`;
}
function parseCounts() { const byName = {}; D.countries.forEach(c => { byName[c.ar] = c.code; byName[c.en.toLowerCase()] = c.code; byName[c.code] = c.code; });
  return String(SP.counts || "").split("\n").map(l => l.split(/[:：]/)).filter(x => x[1]).map(([n, v]) => [byName[n.trim()] || byName[n.trim().toLowerCase()], +String(v).replace(/\D/g, "")]).filter(x => x[0]); }
async function drawNawwar() { const c = $("#nwmap"); if (!c) return; await loadWorld(); c.width = 1080; c.height = 1350; const x = c.getContext("2d"), cnt = new Map(parseCounts());
  x.fillStyle = CG.ink; x.fillRect(0, 0, 1080, 1350); cgTag(x, "نوّر بلدك", 1016, 56, CG.orange); cgMark(x, 64, 56, 56);
  const proj = d3.geoEquirectangular().fitExtent([[30, 150], [1050, 640]], { type: "Sphere" }), path = d3.geoPath(proj, x);
  CGWORLD.forEach(f => { if (f.properties?.name === "Antarctica") return; const code = D.countries.find(c => +c.numeric === +f.id)?.code, n = cnt.get(code) || 0; x.beginPath(); path(f);
    x.fillStyle = code === "EG" ? CG.paper : n >= 1000 ? CG.orange : n >= 700 ? "#8A4A3C" : n > 0 ? "#4A3A38" : "#2F323C"; x.fill(); });
  const lit = [...cnt].filter(([, n]) => n >= 1000), next = [...cnt].filter(([, n]) => n < 1000).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const head = lit.length ? cName(lit[lit.length - 1][0]) : ""; x.direction = "rtl"; x.textAlign = "right"; x.font = "900 76px Cairo";
  if (head) { x.fillStyle = CG.orange; x.fillText(head, 1016, 760); const hw = x.measureText(head + " ").width; x.fillStyle = CG.paper; x.fillText("نوّرت", 1016 - hw, 760); x.font = "700 32px Cairo"; x.fillStyle = CG.muted; x.fillText(`${lit[lit.length - 1][1].toLocaleString("en-US")} قارئ من ${head} بيقروا كايرو جلوب`, 1016, 815); }
  else { x.fillStyle = CG.paper; x.fillText("مين ينوّر الأول؟", 1016, 760); }
  if (next.length) { x.fillStyle = CG.ink2; cgRound(x, 64, 860, 952, 70 + next.length * 80, 16); x.fill(); x.fillStyle = CG.paper; x.font = "900 30px Cairo"; x.fillText("الدور على:", 990, 910);
    next.forEach(([c, n], i) => { const y = 960 + i * 80; x.font = "800 28px Cairo"; x.fillStyle = CG.paper; x.textAlign = "right"; x.fillText(cName(c), 990, y); x.textAlign = "left"; x.direction = "ltr"; x.fillText(`${n} / 1000`, 90, y); x.direction = "rtl";
      x.fillStyle = "#3A3D46"; cgRound(x, 90, y + 16, 900, 12, 6); x.fill(); x.fillStyle = CG.orange; const w = 900 * Math.min(1, n / 1000); cgRound(x, 990 - w, y + 16, w, 12, 6); x.fill(); }); }
  cgFooter(x, 1080, 1350, { source: "المصدر: إحصائيات زيارات كايرو جلوب" }); }

/* مقياس التحقق */
function verifyUI() {
  return `<div class="panel"><div class="note">«مقياس التحقق» شريط صغير على التصميم بيقول للقارئ كام مصدر مستقل أكد الخبر: ●●● 3 مصادر — مؤكد، ●●○ مؤكد جزئيًا، ●○○ لم يتأكد بعد. العدد جاي من غرفة الأخبار (عدد المصادر المستقلة للقصة)، أو «بيان رسمي» لو المصدر الجهة نفسها.</div>
  <p>تفعيله: من «نفّذ السوشيال» ← اختار أي قالب ← علّم «مقياس التحقق». الرقم يتملا لوحده من القصة.</p>
  <canvas id="vfy" width="700" height="200" style="max-width:100%;border-radius:12px"></canvas></div>`;
}
(() => { const old = AFTER.special; AFTER.special = () => { old(); if (VIEW_STATE.special.tab === "verify") { const c = $("#vfy"); if (!c) return; const x = c.getContext("2d"); x.fillStyle = CG.ink; x.fillRect(0, 0, 700, 200); cgFonts().then(() => { [[3, ""], [2, ""], [1, ""]].forEach(([n], i) => cgVerify(x, 30 + i * 0, 20 + i * 58, { on: true, n }, "dark")); }); } }; })();
