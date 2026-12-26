/* CAIRO GLOBE — استوديو الفيديو: 3 قوالب (حوار / حكاية / تقرير) + شريط زمني تتحكم فيه في كل عنصر
   كل حاجة بتحصل في المتصفح، والتصدير فيديو واحد بالصوت (MP4 لو متاح، وإلا WebM). */
"use strict";
const SV_W = 1080, SV_H = 1920, SV_END = 2.4;
const SV_TPL = {
  talk: { name: "حوار", desc: "الفيديو فوق، ولوحة غامقة تحت فيها موجة الصوت والجملة المهمة" },
  story: { name: "حكاية", desc: "صور ولقطات بحركة بطيئة، والكلام بيظهر كلمة كلمة مع الراوي" },
  report: { name: "تقرير", desc: "لقطات، عنوان كبسولات، اسم الضيف، ترجمة سطر، وملصق في الآخر" },
  glow: { name: "حكاية مضيئة", desc: "لقطات سينمائية، والكلام بيترسم بخط مضيء على المشهد + اسم السلسلة" },
  quote: { name: "تصريح صوتي", desc: "كارت اقتباس فيه الاسم وموجة الصوت والترجمة، وبينهم عناوين كبسولات" },
  viral: { name: "متداول", desc: "فيديو من السوشيال + كلمة «متداول» + عنوان ثابت في مربعين" },
  card: { name: "شريط + كارت عنوان", desc: "الفيديو في شريط بالنص بين خطين، وتحته كارت ورقي فيه العنوان الكبير بركن مطوي (زي Economy Plus)" }
};
const SV_INTROS = { "": "من غير مقدمة", dot: "١ النقطة", globe: "٢ الكرة", bars: "٣ الشرائط", tagline: "٤ الشعار", reveal: "٥ الكشف (صورة + عنوان)", frame: "٦ الإطار (صورة + عنوان)", slices: "٧ الشرائح (صورة + عنوان)", lens: "٨ العدسة (صورة + عنوان)" };
const SV_TAGS = ["عاجل", "متداول", "خاص", "حصري", "مباشر"];
const SV_TYPES = { pills: "عنوان كبسولات", name: "اسم المتحدث (من اللوجو)", sub: "ترجمة / جملة", words: "كلام كلمة كلمة", text: "نص كبير", sticker: "ملصق دعوة" };
const SV_LANE = { pills: 0, text: 0, name: 1, sub: 2, words: 2, sticker: 3 };
const SV_COLORS = { pills: "#FF4D2E", text: "#FF4D2E", name: "#11A89B", sub: "#A99BFF", words: "#A99BFF", sticker: "#F4F1EA" };
const SV_ACC = { orange: "#FF4D2E", teal: "#11A89B", lav: "#A99BFF" };
const SV = { tpl: "report", section: "مصر", side: "", ai: false, city: "", tag: "", ltSide: "r", ltSize: 100, introStyle: "", introTitle: "", introKey: "", introImg: null, series: "حكاية", vTitle: "السطر الأول من العنوان\nوالتاني فيه الكلمة المهمة", vKey: "الكلمة المهمة", acc: "orange", font: "Cairo", size: 100, endCard: true, imgDur: 4,
  media: [], narr: null, intro: null, outro: null, items: [], sel: null, t: 0, playing: false, actx: null, dest: null, an: null, srcs: new Map(), uid: 1 };
const svId = () => "i" + (SV.uid++);
const svAccent = () => SV_ACC[SV.acc] || SV_ACC.orange;
const svF = (w, px) => `${w} ${Math.round(px * SV.size / 100)}px "${SV.font}", Cairo`;

function svDefaults(tpl) {
  const it = (type, a, b, o) => ({ id: svId(), type, a, b, ...o });
  if (tpl === "report") return [it("pills", 0.3, 4.5, { text: "السطر الأول من العنوان\nالسطر التاني\nالسطر التالت", pos: "bottom" }), it("name", 5, 10, { name: "اسم الضيف", role: "صفته" }),
    it("sub", 5, 8, { text: "هنا الترجمة أو الكلام اللي بيتقال" }), it("sticker", 10, 14, { text: "الخبر كامل على", handle: "www.cairoglobe.com" })];
  if (tpl === "story") return [it("words", 0.3, 3.2, { text: "اكتب هنا أول جملة في الحكاية", key: "أول جملة" }), it("words", 3.4, 6.5, { text: "والجملة التانية بتظهر كلمة كلمة", key: "كلمة كلمة" })];
  if (tpl === "glow") return [it("words", 0.3, 3.4, { text: "الكلام هنا بيترسم بالنور على المشهد", key: "بالنور" }), it("words", 3.6, 7, { text: "والجملة التانية بنفس الطريقة", key: "" })];
  if (tpl === "quote") return [it("name", 0, 30, { name: "اسم المتحدث", role: "صفته ومنصبه", card: true }), it("sub", 0.4, 4, { text: "ترجمة كلام المتحدث بتظهر هنا تحت الكارت" }), it("pills", 4.2, 8, { text: "السطر الأول أبيض\nوالتاني ملوّن\nبحركة المسح", pos: "middle" })];
  if (tpl === "viral") return [it("sub", 0.5, 4, { text: "لو فيه كلام في الفيديو، الترجمة هنا" })];
  if (tpl === "card") return [it("sub", 0.4, 4, { text: "الترجمة أو الكلام اللي بيتقال بيظهر هنا على الفيديو" })];
  return [it("sub", 0.3, 4, { text: "الجملة المهمة من الحوار تظهر هنا" })];
}

/* ---------- المدد والمقاطع ---------- */
const svCin = m => m.kind === "video" ? (m.cin || 0) : 0, svCout = m => m.cout == null ? (m.el.duration || 0) : Math.min(m.cout, m.el.duration || 0); // بداية ونهاية القص بتوقيت الملف الأصلي
const svMediaDur = m => m.kind === "video" ? Math.max(0, svCout(m) - svCin(m)) : (m.dur || SV.imgDur);
function svMain() {
  let D = SV.media.reduce((s, m) => s + svMediaDur(m), 0);
  if (SV.narr && SV.narr.el.duration) { const imgs = SV.media.filter(m => m.kind === "image"); if (SV.media.length && imgs.length === SV.media.length && SV.tpl === "story" && D < SV.narr.el.duration) { const d = SV.narr.el.duration / imgs.length; imgs.forEach(m => m.dur = +d.toFixed(2)); D = SV.narr.el.duration; } else D = Math.max(D, SV.narr.el.duration); }
  return D;
}
function svSegs() {
  const L = []; let t = 0;
  if (SV.intro) { L.push({ k: "intro", v: SV.intro.el, a: t, d: SV.intro.el.duration }); t += SV.intro.el.duration; }
  else if (SV.introStyle) { L.push({ k: "bintro", a: t, d: 2.8 }); t += 2.8; }
  const D = svMain(), m0 = t; let u = t;
  SV.media.forEach(m => { const d = svMediaDur(m); L.push({ k: "main", m, a: u, d }); u += d; });
  if (D > u - m0) L.push({ k: "main", m: null, a: u, d: D - (u - m0) });
  t = m0 + D;
  if (SV.outro) { L.push({ k: "outro", v: SV.outro.el, a: t, d: SV.outro.el.duration }); t += SV.outro.el.duration; }
  else if (SV.endCard && D > 0) { L.push({ k: "card", a: t, d: SV_END }); t += SV_END; }
  return { L, T: t, m0, D };
}
const svAt = t => { const { L } = svSegs(); return L.find(s => t >= s.a && t < s.a + s.d) || L[L.length - 1]; };

/* ---------- الواجهة ---------- */
const svMrow = (m, i) => `<div class="svm"><span>${m.kind === "video" ? "🎬" : "🖼"} ${esc(m.name)}${m.ai ? " · توضيحي AI" : ""}</span>
    ${m.kind === "image" ? `<input type="number" min="1" step="0.5" value="${m.dur || SV.imgDur}" title="ثواني" oninput="SV.media[${i}].dur=+this.value;svRefresh()">ث` : `<small>${fmtT(svMediaDur(m))}${svTrimmed(m) ? ` من ${fmtT(m.el.duration)}` : ""}</small><button class="btn ghost" title="قص الفيديو" onclick="svTrimOpen(${i})">✂ قص</button>`}
    <label title="صورة مولدة بالذكاء الاصطناعي"><input type="checkbox" ${m.ai ? "checked" : ""} onchange="SV.media[${i}].ai=this.checked;svRefresh()">AI</label>
    <button class="btn ghost" onclick="svMove(${i},-1)">↑</button><button class="btn ghost" onclick="svMove(${i},1)">↓</button><button class="btn ghost" onclick="svDel(${i})">✕</button></div>`;

function studioUI() {
  const chip = k => `<button class="chip ${SV.tpl === k ? "on" : ""}" onclick="svTpl('${k}')"><b>${SV_TPL[k].name}</b><br><small>${SV_TPL[k].desc}</small></button>`;
  const one = (k, label) => `<div class="veslot ${SV[k] ? "on" : ""}"><b>${label}</b><span>${SV[k] ? esc(SV[k].name) : "اختياري"}</span><label class="btn ghost">${SV[k] ? "تغيير" : "ارفع"}<input type="file" accept="${k === "narr" ? "audio/*,video/*" : "video/*"}" hidden onchange="svOne('${k}',this)"></label>${SV[k] ? `<button class="btn ghost" onclick="SV['${k}']=null;route()">✕</button>` : ""}</div>`;
  return `<div class="chips svtpl">${Object.keys(SV_TPL).map(chip).join("")}</div>
  <div class="grid g2"><div>
   <div class="panel"><h3>1) الملفات</h3>
    ${one("intro", "المقدمة")}
    <div class="veslot on" style="display:block"><b>${SV.tpl === "talk" ? "مقطع الحوار" : "اللقطات والصور (بالترتيب)"}</b>
     <div id="svmedia">${SV.media.map(svMrow).join("") || `<div class="meta">لسه ما رفعتش حاجة</div>`}</div>
     <label class="btn">+ ارفع ${SV.tpl === "story" ? "صور أو لقطات" : "لقطات"}<input type="file" accept="video/*,image/*" multiple hidden onchange="svAdd(this)"></label></div>
    ${SV.tpl !== "talk" ? one("narr", "صوت الراوي / التعليق") : ""}
    ${one("outro", "النهاية")}
    <label><input type="checkbox" ${SV.endCard ? "checked" : ""} onchange="SV.endCard=this.checked;svRefresh()"> كارت نهاية كايرو جلوب لو مفيش نهاية</label></div>
   <div class="panel"><h3>2) الشكل</h3><div class="filters">
    <label>القسم تحت اللوجو <input value="${esc(SV.section)}" style="width:120px" oninput="SV.section=this.value;svFrame()"></label>
    <label>اللون <select onchange="SV.acc=this.value;svFrame()">${Object.keys(SV_ACC).map(k => `<option value="${k}" ${SV.acc === k ? "selected" : ""}>${{ orange: "برتقالي", teal: "تركواز", lav: "بنفسجي" }[k]}</option>`).join("")}</select></label>
    <label>الخط <select onchange="SV.font=this.value;document.fonts.load('900 40px &quot;'+this.value+'&quot;','عربي').then(svFrame)">${Object.keys(VE_FONTS).map(f => `<option ${SV.font === f ? "selected" : ""}>${f}</option>`).join("")}</select></label>
    <label>الحجم <input type="range" min="70" max="140" value="${SV.size}" oninput="SV.size=+this.value;svFrame()"></label></div>
    <div class="filters"><label>المدينة (شريط فوق يمين) <input value="${esc(SV.city)}" placeholder="مثال: القاهرة" style="width:130px" oninput="SV.city=this.value;svFrame()"></label>
     <label>شريط الكلمة <select onchange="SV.tag=this.value==='__'?(prompt('اكتب الكلمة')||''):this.value;route()"><option value="">من غير</option>${SV_TAGS.map(w => `<option ${SV.tag === w ? "selected" : ""}>${w}</option>`).join("")}${SV.tag && !SV_TAGS.includes(SV.tag) ? `<option selected>${esc(SV.tag)}</option>` : ""}<option value="__">كلمة تانية…</option></select></label></div>
    <div class="filters"><label>اسم المتحدث يطلع من <select onchange="SV.ltSide=this.value;svFrame()"><option value="r" ${SV.ltSide === "r" ? "selected" : ""}>اليمين</option><option value="l" ${SV.ltSide === "l" ? "selected" : ""}>الشمال</option></select></label>
     <label>حجم خط الاسم والصفة <input type="number" min="50" max="200" value="${SV.ltSize}" style="width:70px" oninput="SV.ltSize=+this.value||100;svFrame()">%</label></div>
    <div class="filters"><label>المقدمة الجاهزة <select onchange="SV.introStyle=this.value;route()">${Object.entries(SV_INTROS).map(([k, n]) => `<option value="${k}" ${SV.introStyle === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>
     ${["reveal", "frame", "slices", "lens"].includes(SV.introStyle) ? `<label>عنوان المقدمة <input value="${esc(SV.introTitle)}" style="width:220px" oninput="SV.introTitle=this.value;svFrame()"></label><label>كلمة ملوّنة <input value="${esc(SV.introKey)}" style="width:110px" oninput="SV.introKey=this.value;svFrame()"></label><label class="btn ghost">${SV.introImg ? "غيّر صورة المقدمة" : "صورة المقدمة"}<input type="file" accept="image/*" hidden onchange="svIntroImg(this)"></label>` : ""}</div>
    ${SV.intro && SV.introStyle ? `<div class="meta">انت رافع مقدمة فيديو، فهي اللي هتشتغل بدل المقدمة الجاهزة.</div>` : ""}
    ${SV.tpl === "glow" ? `<label class="fl">اسم السلسلة (فوق يمين) <input value="${esc(SV.series)}" oninput="SV.series=this.value;svFrame()"></label>` : ""}
    ${SV.tpl === "card" ? `<label class="fl">عنوان الكارت (اكتبه زي ما عاوزه يتقسم سطور) <textarea style="min-height:70px" oninput="SV.vTitle=this.value;svFrame()">${esc(SV.vTitle)}</textarea></label><label class="fl">الكلمة الملوّنة <input value="${esc(SV.vKey)}" oninput="SV.vKey=this.value;svFrame()"></label>
     <div class="filters"><label>لون الخلفية <select onchange="SV.cardBg=this.value;svFrame()">${[["#243456", "كحلي"], ["#14151A", "غامق"], ["#0F5E57", "تيل غامق"], ["#F4F1EA", "ورقي"]].map(([v, n]) => `<option value="${v}" ${(SV.cardBg || "#243456") === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
     <label>حجم خط العنوان <input type="range" min="60" max="150" value="${SV.cardFs || 100}" oninput="SV.cardFs=+this.value;svFrame()"></label>
     <label>مكان الفيديو رأسيًا <input type="range" min="0" max="100" value="${SV.cardPy == null ? 50 : SV.cardPy}" oninput="SV.cardPy=+this.value;svFrame()"></label></div>` : ""}
    ${SV.tpl === "viral" ? `<label class="fl">العنوان الثابت (كل سطر مربع) <textarea style="min-height:60px" oninput="SV.vTitle=this.value;svFrame()">${esc(SV.vTitle)}</textarea></label><label class="fl">الكلمة الملوّنة <input value="${esc(SV.vKey)}" oninput="SV.vKey=this.value;svFrame()"></label>` : ""}
    <label class="fl">المصدر — السطر الرأسي على الشمال (موجود في كل القوالب) <input value="${esc(SV.side)}" placeholder="مثال: المصدر: وزارة الصحة" oninput="SV.side=this.value;svFrame()"></label>
    <div class="meta">لو أي صورة متعلّم عليها AI، السطر ده بيبقى «صورة توضيحية مولّدة بالذكاء الاصطناعي» تلقائيًا وما يتشالش.</div></div>
   <div class="panel"><h3>3) الكلام</h3><div class="filters">
    <button class="btn ghost" id="svtr" onclick="svTranscribe()">تفريغ الكلام تلقائيًا ← عناصر (Gemini)</button>
    <label class="btn ghost">ارفع SRT<input type="file" accept=".srt,.vtt" hidden onchange="svSrt(this)"></label></div>
    <div class="meta">${SV.tpl === "story" ? "التفريغ بيتعمل من «صوت الراوي» ويتقسم جمل تظهر كلمة كلمة." : "التفريغ بيتعمل من أول لقطة فيها كلام، ويتحول لعناصر ترجمة على الشريط."} الحد 18 ميجا.</div></div>
  </div>
  <div style="position:sticky;top:10px;align-self:start;text-align:center">
   <canvas id="svc" width="${SV_W}" height="${SV_H}" style="width:100%;max-width:380px;border-radius:14px;background:#14151A"></canvas>
   <div class="filters" style="justify-content:center"><button class="btn" onclick="svPlay()">▶ تشغيل</button><button class="btn ghost" onclick="svStop()">■</button><button class="btn teal" id="svrec" onclick="svExport()">صدّر الفيديو</button></div><div class="meta" id="svtime"></div><div class="note" style="margin-top:8px">وقّف الفيديو ودوس على أي كلام أو صورة عليه: اسحبه تحرّكه، والعجلة أو الدايرة اللي في الركن تكبّره (وعلى الموبايل بصباعين). <button class="btn ghost" onclick="svResetPos()">رجّع الأماكن</button></div><div id="svtrim"></div><div id="svcut"></div></div></div>
  <div class="panel"><div class="filters" style="justify-content:space-between"><h3 style="margin:0">4) الشريط الزمني — دوس على أي عنصر تعدّله، اسحبه تحرّكه، واسحب طرفه تغيّر مدته</h3>
   <span><select id="svaddt">${Object.entries(SV_TYPES).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select> <button class="btn" onclick="svAddItem()">+ عنصر عند المؤشر</button></span></div>
   <div id="svtl" class="svtl"></div><div id="sved"></div></div>`;
}
function studioAfter() {
  if (!SV.items.length) SV.items = svDefaults(SV.tpl);
  svTrimUI(); cutPaint(); cgStage($("#svc"), svTargets, { draw: () => svFrame(), off: () => SV.playing, pick: t => { if (t && SV.items.some(i => i.id === t.id)) { SV.sel = t.id; svTimeline(); svEditor(); } } }); cgFonts().then(() => { svTimeline(); svEditor(); svFrame(); });
}
window.svTpl = k => { if (SV.tpl === k) return; const fresh = SV.items.every(x => /^(اكتب|السطر|هنا|الجملة المهمة|اسم الضيف|اسم المتحدث|والجملة|الكلام هنا|ترجمة|لو فيه)/.test(x.text || x.name || "") || x.type === "sticker"); SV.tpl = k; if (fresh) SV.items = svDefaults(k); SV.sel = null; route(); };
function svRefresh() { svTimeline(); svFrame(); }

/* ---------- الملفات ---------- */
function svMakeEl(f) { return new Promise(res => { const isV = /^video|^audio/.test(f.type), el = document.createElement(isV ? (f.type.startsWith("audio") ? "audio" : "video") : "img"), url = URL.createObjectURL(f);
  if (isV) { el.playsInline = true; el.preload = "auto"; el.onloadedmetadata = () => res(el); el.onerror = () => res(null); } else { el.onload = () => res(el); el.onerror = () => res(null); } el.src = url; }); }
window.svAdd = async inp => { for (const f of inp.files) { const el = await svMakeEl(f); if (!el) { toast("ملف مش مقروء: " + f.name); continue; } SV.media.push({ kind: el.tagName === "IMG" ? "image" : "video", el, name: f.name, file: f, dur: SV.imgDur, ai: false }); } route(); };
window.svOne = async (k, inp) => { const f = inp.files[0]; if (!f) return; const el = await svMakeEl(f); if (!el || el.tagName === "IMG") return toast("الملف ده لازم يكون فيديو أو صوت"); SV[k] = { el, name: f.name, file: f }; route(); };
window.svMove = (i, d) => { const j = i + d; if (j < 0 || j >= SV.media.length) return; if (SV.playing) svStop(); const go = () => { [SV.media[i], SV.media[j]] = [SV.media[j], SV.media[i]]; }; svShared(SV.media[i]) || svShared(SV.media[j]) ? svRemap(go) : go(); route(); };
window.svDel = i => { const m = SV.media[i]; if (SV.playing) svStop(); m.el.pause?.(); const go = () => SV.media.splice(i, 1); svShared(m) ? svRemap(go) : go(); if (SV.trim === m) SV.trim = null; route(); };
window.svIntroImg = async inp => { const f = inp.files[0]; if (!f) return; SV.introImg = await svMakeEl(f); route(); };

/* ---------- قص الفيديو: بداية ونهاية لكل مقطع + تقسيم ----------
   القص مش بيغيّر الملف الأصلي: بنحفظ cin / cout بس، فتقدر ترجّع أي حاجة قصّيتها. */
const svTrimmed = m => m.kind === "video" && (svCin(m) > .01 || svCout(m) < (m.el.duration || 0) - .01);
const svShared = m => SV.media.some(o => o !== m && o.file === m.file);   // مقطع متقسم من نفس الملف
const svFmt1 = s => { const d = Math.round(Math.max(0, s) * 10); return `${Math.floor(d / 600)}:${String(Math.floor(d % 600 / 10)).padStart(2, "0")}.${d % 10}`; };
const svOff = m => { let o = 0; for (const x of SV.media) { if (x === m) break; o += svMediaDur(x); } return o; };
const svTrimClip = () => { const vs = SV.media.filter(m => m.kind === "video"); if (!vs.includes(SV.trim)) SV.trim = vs[0] || null; return SV.trim; };
// الترجمة والكلام بيفضلوا ماسكين في لحظتهم من الفيديو بعد القص. لو فيه صوت راوي فالكلام تابع للراوي ومش بيتحرك.
const svPinned = it => it.type === "sub" || it.type === "words";
function svPin() {
  if (SV.narr) return;
  SV.items.filter(svPinned).forEach(it => { if (it.anc && it.anc.a === it.a && it.anc.b === it.b) return; delete it.anc;
    for (const m of SV.media) { const o = svOff(m), d = svMediaDur(m); if (it.a >= o - .001 && it.a < o + d) { it.anc = { m, s: svCin(m) + it.a - o, len: it.b - it.a }; break; } } });
}
function svPlace() {
  if (SV.narr) return;
  const ov = (n, m) => Math.min(n.s + n.len, svCout(m)) - Math.max(n.s, svCin(m));
  SV.items.forEach(it => { const n = it.anc; if (!n || (SV.media.includes(n.m) && ov(n, n.m) >= .1)) return; const o = SV.media.filter(m => m.file === n.m.file).sort((p, q) => ov(n, q) - ov(n, p))[0]; if (o) n.m = o; }); // الجملة تنتقل للجزء اللي فيه كلامها
  SV.items = SV.items.filter(it => !it.anc || SV.media.includes(it.anc.m));
  SV.items.forEach(it => { const n = it.anc; if (!n) return; const i0 = svCin(n.m), i1 = svCout(n.m), x = Math.max(n.s, i0), y = Math.min(n.s + n.len, i1), o = svOff(n.m);
    it.hid = y - x < .1; it.a = it.hid ? -1 : +(o + x - i0).toFixed(2); it.b = it.hid ? -1 : +(o + y - i0).toFixed(2); n.a = it.a; n.b = it.b; });
  if (SV.items.find(i => i.id === SV.sel)?.hid) SV.sel = null;
}
function svRemap(change) { svPin(); change(); svPlace(); }
function svTrimSet(m, a, b, side) {
  const D = m.el.duration || 0, min = Math.min(.5, D); if (!isFinite(a) || !isFinite(b)) return;
  if (side === "in") a = Math.max(0, Math.min(a, b - min)); else b = Math.min(D, Math.max(b, a + min));
  if (SV.playing) svStop();
  svRemap(() => { m.cin = +a.toFixed(2); m.cout = b >= D - .01 ? null : +b.toFixed(2); });
  const { m0 } = svSegs(), at = m0 + svOff(m); svSeek(side === "in" ? at + .001 : at + svMediaDur(m) - .06); svTrimPaint();
}
window.svTrimOpen = i => { SV.trim = SV.media[i]; if (SV.playing) svStop(); svTrimUI(); svSeek(svSegs().m0 + svOff(SV.trim) + .001); $("#svtrim")?.scrollIntoView({ block: "center", behavior: "smooth" }); };
window.svTrimPick = i => { SV.trim = SV.media[i]; svTrimUI(); svSeek(svSegs().m0 + svOff(SV.trim) + .001); };
window.svTrimType = (side, v) => { const m = svTrimClip(); if (!m) return; if (!/^\s*\d+([:.,]\d+)*\s*$/.test(v)) { toast("اكتب الوقت كده: 1:05.5"); return svTrimPaint(); } side === "in" ? svTrimSet(m, tsec(v), svCout(m), side) : svTrimSet(m, svCin(m), tsec(v), side); svTrimDone(); };
window.svTrimStep = (side, d) => { const m = svTrimClip(); if (!m) return; side === "in" ? svTrimSet(m, svCin(m) + d, svCout(m), side) : svTrimSet(m, svCin(m), svCout(m) + d, side); svTrimDone(); };
// مكان المؤشر بتوقيت الملف الأصلي، أو null لو المؤشر برّه المقطع
const svTrimCur = m => { const l = SV.t - svSegs().m0 - svOff(m); return l >= -.01 && l <= svMediaDur(m) + .01 ? svCin(m) + Math.max(0, l) : null; };
window.svTrimHere = side => { const m = svTrimClip(); if (!m) return; const c = svTrimCur(m); if (c == null) return toast("المؤشر مش على المقطع ده — شغّل المقطع ووقّف عند اللحظة اللي عاوزها"); side === "in" ? svTrimSet(m, c, svCout(m), side) : svTrimSet(m, svCin(m), c, side); svTrimDone(); };
window.svTrimReset = () => { const m = svTrimClip(); if (!m) return; svStop(); svRemap(() => { SV.media = SV.media.filter(o => o === m || o.file !== m.file); m.cin = 0; m.cout = null; }); route(); svSeek(svSegs().m0 + svOff(m) + .001); };
window.svTrimPlay = () => { const m = svTrimClip(); if (!m) return; svSeek(svSegs().m0 + svOff(m) + .001); svPlay(); };
window.svSplit = async () => { const m = svTrimClip(); if (!m) return; if (SV.playing) svStop(); const c = svTrimCur(m);
  if (c == null || c - svCin(m) < .5 || svCout(m) - c < .5) return toast("وقّف المؤشر جوه المقطع، بعيد نص ثانية على الأقل عن أوله وآخره");
  const el = await svMakeEl(m.file); if (!el) return toast("ما قدرتش أقسّم الملف ده"); const n = { ...m, el, cin: +c.toFixed(2), cout: m.cout };
  svRemap(() => { m.cout = n.cin; SV.media.splice(SV.media.indexOf(m) + 1, 0, n); SV.items.forEach(it => { if (it.anc && it.anc.m === m && it.anc.s >= n.cin - .01) it.anc.m = n; }); });
  SV.trim = n; route(); svSeek(svSegs().m0 + svOff(n) + .001); toast("اتقسم جزئين — لو عاوز تشيل جزء اختاره ودوس «احذف المقطع»"); };
function svTrimDone() { const el = $("#svmedia"); if (el) el.innerHTML = SV.media.map(svMrow).join(""); svTimeline(); svEditor(); svTrimPaint(); }
function svTrimUI() {
  const el = $("#svtrim"); if (!el) return; const m = svTrimClip(); if (!m) { el.innerHTML = ""; return; }
  const vs = SV.media.filter(x => x.kind === "video"), side = (k, n) => `<div class="svtside"><b>${n}</b><div><button class="btn ghost" aria-label="${n}: رجّع عُشر ثانية" onclick="svTrimStep('${k}',-.1)">−</button><input id="svt${k}" dir="ltr" inputmode="text" aria-label="${n}" onchange="svTrimType('${k}',this.value)"><button class="btn ghost" aria-label="${n}: قدّم عُشر ثانية" onclick="svTrimStep('${k}',.1)">+</button></div><button class="btn ghost" onclick="svTrimHere('${k}')">${n} عند المؤشر</button></div>`;
  el.innerHTML = `<style>
   #svtrim{text-align:right;margin-top:10px}#svtrim .svtbox{border:1px solid #3A3D47;border-radius:12px;padding:12px}
   #svtrim h3{margin:0 0 8px}#svtrim select{width:100%;margin-bottom:8px}
   .svtbar{position:relative;height:52px;margin:6px 22px 2px;background:#3A3D47;border-radius:8px;touch-action:none;cursor:pointer;direction:rtl}
   .svtsel{position:absolute;top:0;bottom:0;background:rgba(255,77,46,.35);border-block:3px solid #FF4D2E;box-sizing:border-box;pointer-events:none}
   .svth{position:absolute;top:0;bottom:0;width:22px;background:#FF4D2E;cursor:ew-resize;touch-action:none}.svth::before{content:"";position:absolute;inset:0 -11px}.svth::after{content:"";position:absolute;left:9px;top:16px;width:4px;height:20px;border-radius:2px;background:#F4F1EA}
   #svthin{border-radius:0 8px 8px 0;transform:translateX(22px)}#svthout{border-radius:8px 0 0 8px}
   .svtph{position:absolute;top:-4px;bottom:-4px;width:2px;background:#F4F1EA;pointer-events:none}
   .svtsides{display:flex;gap:10px;margin-top:10px}.svtside{flex:1;min-width:0;text-align:center}.svtside>div{display:flex;gap:4px;margin:4px 0;direction:ltr}.svtside input{width:100%;min-width:0;text-align:center}.svtside>div .btn{padding:6px 12px}.svtside>.btn{width:100%}
   .svtact{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.svtact .btn{flex:1 1 45%}</style>
  <div class="svtbox"><h3>✂ قص الفيديو</h3>
   ${vs.length > 1 ? `<select aria-label="المقطع" onchange="svTrimPick(+this.value)">${vs.map((v, k) => `<option value="${SV.media.indexOf(v)}" ${v === m ? "selected" : ""}>مقطع ${k + 1}: ${esc(v.name.slice(0, 28))}</option>`).join("")}</select>` : ""}
   <div class="svtbar" id="svtbar"><div class="svtsel" id="svtsel"></div><div class="svtph" id="svtph"></div><div class="svth" id="svthin" title="البداية"></div><div class="svth" id="svthout" title="النهاية"></div></div>
   <div class="svtsides">${side("in", "البداية")}${side("out", "النهاية")}</div>
   <div class="svtact"><button class="btn" onclick="svTrimPlay()">▶ شغّل المقطع</button><button class="btn ghost" onclick="svSplit()">قسّم عند المؤشر</button><button class="btn ghost" onclick="svDel(SV.media.indexOf(svTrimClip()))">احذف المقطع</button><button class="btn ghost" onclick="svTrimReset()">رجّع الفيديو كامل</button></div>
   <div class="meta" id="svtinfo" style="margin-top:8px"></div></div>`;
  const bar = $("#svtbar"), at = e => { const r = bar.getBoundingClientRect(); return clamp((r.right - e.clientX) / r.width) * (m.el.duration || 0); };
  ["in", "out"].forEach(k => { const h = $("#svth" + k); h.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); h.setPointerCapture(e.pointerId); const g = at(e) - (k === "in" ? svCin(m) : svCout(m)); let moved = false;
    h.onpointermove = ev => { moved = true; const v = at(ev) - g; k === "in" ? svTrimSet(m, v, svCout(m), k) : svTrimSet(m, svCin(m), v, k); };
    h.onpointerup = h.onpointercancel = () => { h.onpointermove = h.onpointerup = h.onpointercancel = null; if (moved) svTrimDone(); }; }); });
  bar.addEventListener("pointerdown", e => { const go = ev => { const v = Math.min(svCout(m) - .05, Math.max(svCin(m), at(ev))); svSeek(svSegs().m0 + svOff(m) + v - svCin(m) + .001); }; bar.setPointerCapture(e.pointerId); go(e); bar.onpointermove = go; bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = bar.onpointerup = bar.onpointercancel = null; }; });
  svTrimPaint();
}
function svTrimPaint() {
  const m = SV.trim, bar = $("#svtbar"); if (!m || !bar) return; const D = m.el.duration || 1, a = svCin(m), b = svCout(m), pc = v => (v / D * 100).toFixed(3) + "%", T = svSegs().T;
  $("#svtsel").style.right = pc(a); $("#svtsel").style.width = pc(b - a); $("#svthin").style.right = pc(a); $("#svthout").style.right = pc(b);
  [["in", a], ["out", b]].forEach(([k, v]) => { const i = $("#svt" + k); if (i) i.value = svFmt1(v); });
  $("#svtinfo").textContent = `المقطع ${svFmt1(b - a)} من ${svFmt1(D)}. الفيديو كله بعد القص ${svFmt1(T)}` + (T > 90 ? " (أطول من 90 ثانية بتاعة ريلز إنستجرام)" : ""); svTrimHead();
}
function svTrimHead() { const p = $("#svtph"), m = SV.trim; if (!p || !m) return; const c = svTrimCur(m); p.hidden = c == null; if (c != null) p.style.right = (c / (m.el.duration || 1) * 100).toFixed(3) + "%"; }
// قبل التشغيل والتصدير: نجهّز كل مقطع واقف على بدايته علشان ما يظهرش كادر من الجزء المقصوص
function svCue() {
  const s = svAt(SV.t);
  return Promise.all(SV.media.filter(m => m.kind === "video").map(m => new Promise(res => { const to = s?.m === m ? svCin(m) + SV.t - s.a : svCin(m); if (!m.el.seeking && Math.abs(m.el.currentTime - to) < .04) return res(); const done = () => { clearTimeout(tm); m.el.removeEventListener("seeked", done); res(); }, tm = setTimeout(done, 2500); m.el.addEventListener("seeked", done); m.el.currentTime = to; })));
}

/* ---------- الصوت ---------- */
function svAudio() {
  SV.actx = SV.actx || new (window.AudioContext || window.webkitAudioContext)(); SV.dest = SV.dest || SV.actx.createMediaStreamDestination();
  if (!SV.an) { SV.an = SV.actx.createAnalyser(); SV.an.fftSize = 512; }
  const els = [...SV.media.filter(m => m.kind === "video").map(m => m.el), SV.narr?.el, SV.intro?.el, SV.outro?.el].filter(Boolean);
  els.forEach(el => { if (!SV.srcs.has(el)) { const s = SV.actx.createMediaElementSource(el); s.connect(SV.actx.destination); s.connect(SV.dest); s.connect(SV.an); SV.srcs.set(el, s); } });
  return SV.actx.resume();
}

/* ---------- الرسم ---------- */
function svCover(x, src, X, Y, W, H, p = 0, kb = false, dir = 0) {
  const iw = src.videoWidth || src.naturalWidth, ih = src.videoHeight || src.naturalHeight; if (!iw) return;
  const fm = SV.media.find(m => m.el === src), fx = fm?.fx ?? .5, fy = fm?.fy ?? .5, z = (kb ? 1.04 + .1 * p : 1) * (fm?.fz ?? 1), s = Math.max(W / iw, H / ih) * z, dw = iw * s, dh = ih * s, ox = kb ? (dir ? 1 : -1) * (dw - W) * .35 * (p - .5) : 0;
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.drawImage(src, X + (W - dw) * fx + ox, Y + (H - dh) * fy, dw, dh); x.restore(); if (fm) SV_HIT.push({ m: fm, box: [X, Y, W, H], sl: [dw - W, dh - H] });
}
function svPill(x, text, cx, y, bg, fg, px, k = 1) {
  x.font = svF(800, px); x.direction = "rtl"; const w = x.measureText(text).width + px * 1.1, h = px * 1.55, sc = .85 + .15 * k;
  x.save(); x.globalAlpha *= k; x.translate(cx, y + h / 2); x.scale(sc, sc); x.fillStyle = bg; cgRound(x, -w / 2, -h / 2, w, h, h * .28); x.fill();
  x.fillStyle = fg; x.textAlign = "center"; x.fillText(text, 0, px * .36); x.restore(); return h;
}
function svLineR(x, text, R, y, px, key, alpha = 1) {
  x.save(); x.globalAlpha = alpha; x.font = svF(900, px); x.direction = "rtl"; x.textAlign = "right"; x.shadowColor = "rgba(0,0,0,.9)"; x.shadowBlur = 14; x.shadowOffsetY = 3;
  if (key) cgRich(x, text, R, y, key, svAccent(), CG.paper); else { x.fillStyle = CG.paper; x.fillText(text, R, y); } x.restore();
}
function svShadowText(x, lines, cx, y, px, color, key) {
  x.font = svF(800, px); x.direction = "rtl"; x.textAlign = "center"; x.shadowColor = "rgba(0,0,0,.9)"; x.shadowBlur = 14; x.shadowOffsetY = 3;
  lines.forEach((l, i) => { if (key && l.includes(key)) { x.textAlign = "right"; const lw = x.measureText(l).width; cgRich(x, l, cx + lw / 2, y + i * px * 1.35, key, svAccent(), color); x.textAlign = "center"; } else { x.fillStyle = color; x.fillText(l, cx, y + i * px * 1.35); } });
  x.shadowBlur = 0; x.shadowOffsetY = 0;
}
const svIn = (lt, a, b, f = .35) => Math.min(ease(seg(lt, a, a + f)), 1 - ease(seg(lt, b - f, b)));
function svItem(x, it, lt, layout) { svMv(x, it, it.id, () => svItem0(x, it, lt, layout)); }
function svItem0(x, it, lt, layout) {
  const k = svIn(lt, it.a, it.b), acc = svAccent(); if (k <= 0) return;
  const posY = { top: 330, middle: SV_H / 2 - 120, bottom: layout.bottom }[it.pos || "bottom"];
  if (it.type === "pills") {
    const lines = String(it.text || "").split(/\n|\//).map(s => s.trim()).filter(Boolean).slice(0, 4); let y = posY - (it.pos === "bottom" ? lines.length * 92 : 0);
    lines.forEach((l, i) => { const ki = Math.min(ease(seg(lt, it.a + i * .22, it.a + i * .22 + .35)), 1 - ease(seg(lt, it.b - .3, it.b))); if (ki > 0) svPill(x, l, SV_W / 2, y, i === 0 ? CG.paper : acc, i === 0 ? CG.ink : CG.paper, 54, ki); y += 92; });
  } else if (it.type === "name") {
    if (SV.tpl === "quote") return; svLowerThird(x, it, lt, layout.name);
  } else if (it.type === "sub") {
    if (SV.tpl === "talk") return; x.globalAlpha = Math.min(1, k * 1.6); x.font = svF(700, 46); const ls = cgWrap(x, it.text || "", SV_W - 200).slice(0, 2); svShadowText(x, ls, SV_W / 2, layout.sub - (ls.length - 1) * 62, 46, CG.paper, ""); x.globalAlpha = 1;
  } else if (it.type === "words") {
    const words = String(it.text || "").split(/\s+/).filter(Boolean), span = Math.max(.4, (it.b - it.a) * .78), per = span / Math.max(1, words.length), n = Math.min(words.length, Math.floor((lt - it.a) / per) + 1);
    const shown = words.slice(0, n), px = 86; x.font = svF(900, px); const lines = cgWrap(x, shown.join(" "), SV_W - 160).slice(-2);
    const fade = 1 - ease(seg(lt, it.b - .3, it.b)); x.globalAlpha = fade; const lastP = clamp((lt - it.a - (n - 1) * per) / Math.min(.35, per));
    let y = layout.words - (lines.length - 1) * px * 1.25;
    lines.forEach((l, li) => { x.font = svF(900, px); const R = SV_W / 2 + x.measureText(l).width / 2;
      if (li === lines.length - 1 && lastP < 1) { const ws = l.split(" "), head = ws.slice(0, -1).join(" "), tail = ws[ws.length - 1], hw = head ? x.measureText(head + " ").width : 0;
        if (head) svLineR(x, head, R, y, px, it.key, fade);
        x.save(); x.filter = `blur(${((1 - lastP) * 10).toFixed(1)}px)`; svLineR(x, tail, R - hw, y, px, it.key && it.key.includes(tail) ? tail : "", fade * lastP); x.restore();
      } else svLineR(x, l, R, y, px, it.key, fade);
      y += px * 1.25; });
    x.globalAlpha = 1;
  } else if (it.type === "text") {
    x.globalAlpha = k; x.font = svF(900, 66); const ls = cgWrap(x, it.text || "", SV_W - 220).slice(0, 3), bh = ls.length * 66 * 1.4 + 44, y0 = it.pos === "top" ? 330 : it.pos === "middle" ? (SV_H - bh) / 2 : layout.bottom - bh;
    const bw = Math.max(...ls.map(l => x.measureText(l).width)) + 90; x.fillStyle = "rgba(20,21,26,.9)"; cgRound(x, (SV_W - bw) / 2, y0, bw, bh, 20); x.fill(); x.fillStyle = acc; x.fillRect((SV_W + bw) / 2 - 12, y0, 12, bh);
    ls.forEach((l, i) => { x.font = svF(900, 66); x.textAlign = "right"; x.direction = "rtl"; const lw = x.measureText(l).width; cgRich(x, l, SV_W / 2 + lw / 2, y0 + 22 + (i + .8) * 66 * 1.4, it.key, acc, CG.paper); }); x.globalAlpha = 1;
  } else if (it.type === "sticker") {
    const pulse = 1 + .03 * Math.sin(lt * 5), w = 360, h = 130, X = SV_W - 60 - w, Y = 120; x.save(); x.globalAlpha = k; x.translate(X + w / 2, Y + h / 2); x.scale(pulse * (.8 + .2 * k), pulse * (.8 + .2 * k)); x.translate(-(X + w / 2), -(Y + h / 2));
    x.fillStyle = acc; cgRound(x, X, Y, w, h, 22); x.fill(); x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = CG.paper; x.font = svF(700, 28); x.fillText(it.text || "", X + w - 26, Y + 48);
    x.direction = "ltr"; x.textAlign = "left"; x.font = svF(900, 38); x.fillText(it.handle || "", X + 26, Y + 102); cgMark(x, X + w - 70, Y + 66, 44); x.restore();
  }
}
// اسم المتحدث بيطلع من اللوجو: الدايرة تظهر وبعدين الشريط يتسحب منها يمين أو شمال
function svLowerThird(x, it, lt, yMid) {
  const side = it.side || SV.ltSide, z = (SV.ltSize || 100) / 100, acc = svAccent(), t = lt - it.a, out = it.b - lt;
  const kM = Math.min(ease(seg(t, 0, .4)), ease(seg(out, 0, .35))), kB = Math.min(ease(seg(t, .3, .85)), ease(seg(out, .15, .55))); if (kM <= 0) return;
  const R = 74, cy = yMid, cx = side === "r" ? SV_W - 60 - R : 60 + R;
  x.font = svF(900, 50 * z); const nw = x.measureText(it.name || "").width; x.font = svF(700, 34 * z); const rw = x.measureText(it.role || "").width;
  const bw = Math.max(nw, rw) + 120, bh = (it.role ? 132 : 96) * z;
  if (kB > 0) { x.save(); const bx = side === "r" ? cx - bw : cx; x.beginPath(); if (side === "r") x.rect(cx - bw * kB, cy - bh / 2, bw * kB, bh); else x.rect(cx, cy - bh / 2, bw * kB, bh); x.clip();
    x.fillStyle = CG.paper; cgRound(x, bx, cy - bh / 2, bw, bh, 20); x.fill(); x.direction = "rtl"; x.textAlign = "right"; const tx = side === "r" ? cx - R - 30 : cx + bw - 40;
    x.fillStyle = CG.ink; x.font = svF(900, 50 * z); x.fillText(it.name || "", tx, cy + (it.role ? -8 * z : 16 * z)); if (it.role) { x.fillStyle = acc; x.font = svF(700, 34 * z); x.fillText(it.role, tx, cy + 44 * z); } x.restore(); }
  x.save(); x.translate(cx, cy); x.rotate((1 - kM) * -1.6); x.scale(kM, kM); x.fillStyle = CG.ink; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.strokeStyle = acc; x.lineWidth = 8; x.stroke(); cgMark(x, -46, -46, 92); x.restore();
}
// شريطين فوق على اليمين: المدينة + الكلمة (عاجل/متداول/خاص…)
function svStrips(x, lt) {
  const word = SV.tpl === "viral" ? (SV.tag || "متداول") : SV.tag; let y = 70; const R = SV_W - 56;
  const strip = (text, bg, fg, d, dot) => { const k = ease(seg(lt, d, d + .45)); if (k <= 0 || !text) return; x.font = svF(800, 40); x.direction = "rtl"; const w = x.measureText(text).width + (dot ? 96 : 60), h = 64;
    x.save(); x.beginPath(); x.rect(R - w * k, y, w * k, h); x.clip(); x.fillStyle = bg; cgRound(x, R - w, y, w, h, 12); x.fill(); if (!dot) { x.fillStyle = svAccent(); x.fillRect(R - 10, y, 10, h); }
    x.fillStyle = fg; x.textAlign = "right"; x.fillText(text, R - (dot ? 64 : 30), y + 45); if (dot) { x.globalAlpha = .4 + .6 * Math.abs(Math.sin(lt * 3)); x.beginPath(); x.arc(R - 34, y + 32, 10, 0, 7); x.fill(); } x.restore(); y += h + 14; };
  strip(SV.city, "rgba(20,21,26,.92)", CG.paper, .1, false); strip(word, svAccent(), CG.paper, .35, true);
}
// المقدمات الجاهزة (8)
function svBIntro(x, t, D) {
  const st = SV.introStyle, acc = svAccent(), out = 1 - ease(seg(t, D - .35, D)), img = SV.introImg || SV.media.find(m => m.kind === "image")?.el || SV.media[0]?.el;
  x.fillStyle = CG.ink; x.fillRect(0, 0, SV_W, SV_H);
  const logoBig = k => { if (k <= 0) return; x.save(); x.globalAlpha = k * out; cgMark(x, SV_W / 2 - 110, 700, 220); x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = CG.paper; x.font = `700 92px ${CG_SERIF}`; x.fillText("Cairo Globe", SV_W / 2, 1040); x.direction = "rtl"; x.font = "800 52px Cairo"; x.fillText("كايرو جلوب", SV_W / 2, 1120); x.restore(); };
  const title = k => { if (k <= 0) return; x.save(); x.globalAlpha = k * out; x.font = svF(900, 78); const ls = cgWrap(x, SV.introTitle || "عنوان الخبر هنا", SV_W - 160).slice(0, 3); let y = SV_H - 330 - (ls.length - 1) * 104;
    ls.forEach((l, i) => { const ki = ease(seg(t, .9 + i * .15, 1.3 + i * .15)); x.save(); x.globalAlpha = ki * out; x.translate((1 - ki) * -60, 0); x.font = svF(900, 78); x.direction = "rtl"; x.textAlign = "right"; x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 16; cgRich(x, l, SV_W - 80, y, SV.introKey, acc, CG.paper); x.restore(); y += 104; });
    cgLogo(x, 56, 96, 24, "dark"); x.restore(); };
  if (st === "dot") { const k1 = ease(seg(t, 0, .5)), k2 = ease(seg(t, .4, 1.1)); x.save(); x.globalAlpha = out; x.translate(SV_W / 2, 800); x.strokeStyle = CG.paper; x.lineWidth = 38; x.lineCap = "butt"; x.beginPath(); x.arc(0, 0, 78, -Math.PI / 4, -Math.PI / 4 - (Math.PI * 1.5) * k2, true); x.stroke();
    x.fillStyle = CG.orange; x.beginPath(); x.arc(0, (1 - k1) * -400, 28, 0, 7); x.fill(); x.restore(); const k3 = ease(seg(t, 1.1, 1.6)); x.save(); x.globalAlpha = k3 * out; x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = CG.paper; x.font = `700 92px ${CG_SERIF}`; x.fillText("Cairo Globe", SV_W / 2, 1040 + (1 - k3) * 40); x.direction = "rtl"; x.font = "800 52px Cairo"; x.fillText("كايرو جلوب", SV_W / 2, 1120 + (1 - k3) * 40); x.restore(); }
  else if (st === "globe") { const k = 1 - ease(seg(t, 1.1, 1.5)); if (k > 0) { x.save(); x.translate(SV_W / 2, SV_H / 2); x.scale(k, k); x.strokeStyle = CG.paper; x.lineWidth = 6; for (let i = 0; i < 5; i++) { const sx = Math.abs(Math.cos(t * 2.4 + i * .63)); x.beginPath(); x.ellipse(0, 0, 260 * sx + 2, 260, 0, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(-260, 0); x.lineTo(260, 0); x.stroke(); x.restore(); } logoBig(ease(seg(t, 1.3, 1.8))); }
  else if (st === "bars") { logoBig(ease(seg(t, .7, 1.1))); [CG.orange, CG.teal, CG.lav].forEach((c, i) => { const p = ease(seg(t, i * .1, .55 + i * .1)), q = ease(seg(t, .6 + i * .1, 1.1 + i * .1)); x.fillStyle = c; const X = SV_W * (1 - p) - SV_W * q; x.fillRect(X, i * SV_H / 3, SV_W, SV_H / 3 + 1); }); }
  else if (st === "tagline") { const ws = ["صوت", "لمصر،", "وعين", "على", "العالم"], k = 1 - ease(seg(t, 1.5, 1.8)); x.save(); x.textAlign = "right"; x.direction = "rtl"; x.font = svF(900, 96);
    const l1 = ws.slice(0, 2).join(" "), l2 = ws.slice(2).join(" "); [[ws.slice(0, 2), 820], [ws.slice(2), 960]].forEach(([arr, y]) => { const full = arr.join(" "); let X = SV_W / 2 + x.measureText(full).width / 2; arr.forEach((w, j) => { const idx = ws.indexOf(w), kw = ease(seg(t, idx * .2, idx * .2 + .3)); x.globalAlpha = kw * k; x.fillStyle = w === "العالم" ? CG.orange : CG.paper; x.fillText(w, X, y + (1 - kw) * 30); X -= x.measureText(w + " ").width; }); }); x.restore(); logoBig(ease(seg(t, 1.7, 2.1))); }
  else {
    if (img) { if (st === "reveal") { svCover(x, img, 0, 0, SV_W, SV_H, t / D, true); const p = ease(seg(t, .2, .8)); x.fillStyle = acc; x.fillRect(0, 0, SV_W, SV_H * (1 - p)); }
      else if (st === "frame") { const p = ease(seg(t, .3, .9)), top = 60 * p, side = 60 * p, bot = 760 * p; svCover(x, img, side, top, SV_W - side * 2, SV_H - top - bot, t / D, true); if (p > .9) { x.strokeStyle = acc; x.lineWidth = 6; x.strokeRect(side, top, SV_W - side * 2, SV_H - top - bot); } }
      else if (st === "slices") { for (let i = 0; i < 3; i++) { const p = ease(seg(t, i * .15, .55 + i * .15)), w = SV_W / 3; x.save(); x.beginPath(); x.rect(SV_W - (i + 1) * w, SV_H * (1 - p), w + 1, SV_H); x.clip(); svCover(x, img, 0, SV_H * (1 - p), SV_W, SV_H); x.restore(); } }
      else if (st === "lens") { const p = ease(seg(t, .3, 1.1)); x.save(); x.beginPath(); x.arc(SV_W / 2, SV_H / 2, 1300 * p + 1, 0, 7); x.clip(); svCover(x, img, 0, 0, SV_W, SV_H, t / D, true); x.restore(); if (p < .3) { x.fillStyle = CG.orange; x.beginPath(); x.arc(SV_W / 2, SV_H / 2, 34 * (1 + ease(seg(t, 0, .3))), 0, 7); x.fill(); } } }
    else { x.fillStyle = "#8A8C96"; x.font = "700 40px Cairo"; x.textAlign = "center"; x.direction = "rtl"; x.fillText("ارفع صورة المقدمة", SV_W / 2, SV_H / 2); }
    const g = x.createLinearGradient(0, SV_H * .5, 0, SV_H); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(1, "rgba(20,21,26,.9)"); x.fillStyle = g; x.fillRect(0, SV_H * .5, SV_W, SV_H * .5); title(1);
  }
  x.fillStyle = acc; x.fillRect(0, SV_H - 10, SV_W, 10);
}
// كلام مضيء بيترسم على المشهد (حكاية مضيئة)
function svGlowWords(x, it, lt, y) { svMv(x, it, it.id, () => svGlowWords0(x, it, lt, y)); }
function svGlowWords0(x, it, lt, y) {
  const k = 1 - ease(seg(lt, it.b - .4, it.b)); if (k <= 0) return; x.save(); x.font = svF(800, 92); const ls = cgWrap(x, it.text || "", SV_W - 180).slice(0, 3); let yy = y - (ls.length - 1) * 60;
  ls.forEach((l, i) => { const p = ease(seg(lt, it.a + i * .7, it.a + i * .7 + 1)); if (p <= 0) { yy += 120; return; } x.font = svF(800, 92); const lw = x.measureText(l).width, R = SV_W / 2 + lw / 2;
    x.save(); x.beginPath(); x.rect(R - lw * p - 10, yy - 110, lw * p + 20, 150); x.clip(); x.globalAlpha = k; x.shadowColor = "rgba(255,214,170,.95)"; x.shadowBlur = 34; x.direction = "rtl"; x.textAlign = "right";
    cgRich(x, l, R, yy, it.key, "#FFD9CF", "#FFFFFF"); x.shadowBlur = 12; cgRich(x, l, R, yy, it.key, "#FFD9CF", "#FFFFFF"); x.restore();
    if (p < 1) { x.save(); x.globalAlpha = k; x.fillStyle = "#FFF3E0"; x.shadowColor = "#FFD9A0"; x.shadowBlur = 30; x.beginPath(); x.arc(R - lw * p, yy - 30, 10, 0, 7); x.fill(); x.restore(); } yy += 120; });
  x.restore();
}
// كارت التصريح الصوتي
function svQuoteCard(x, lt) { svMv(x, SV.mv.quote, "mv-quote", () => svQuoteCard0(x, lt)); }
function svQuoteCard0(x, lt) {
  const nm = SV.items.find(i => i.type === "name" && lt >= i.a && lt < i.b) || SV.items.find(i => i.type === "name"); if (!nm) return; const acc = svAccent(), k = ease(seg(lt - nm.a, 0, .5)), X = 80, Y = 1060, W = SV_W - 160, H = 300, z = (SV.ltSize || 100) / 100;
  x.save(); x.globalAlpha = k; x.translate(0, (1 - k) * 60); x.fillStyle = acc; x.globalAlpha = k * .93; cgRound(x, X, Y, W, H, 48); x.fill(); x.globalAlpha = k;
  x.fillStyle = "#fff"; x.font = `700 200px ${CG_SERIF}`; x.direction = "ltr"; x.textAlign = "right"; x.fillText("”", X + W - 40, Y + 170);
  x.direction = "rtl"; x.textAlign = "right"; x.font = svF(900, 56 * z); x.fillText(nm.name || "", X + W - 170, Y + 92); x.font = svF(700, 38 * z); x.globalAlpha = k * .9; x.fillText(nm.role || "", X + W - 170, Y + 146); x.globalAlpha = k; x.restore();
  x.save(); x.globalAlpha = k; svWave(x, X + 40, Y + 180, W - 80, 90); x.restore();
}
// العنوان الثابت في مربعين (متداول)
/* قالب «شريط + كارت عنوان»: الفيديو في شريط بين خطين، وتحته كارت ورقي بركن مطوي فيه العنوان */
function svCardLayout(x, src, lt, p, isImg) {
  const bg = SV.cardBg || "#243456", light = bg === "#F4F1EA", acc = svAccent(), BY = 330, BH = 740;
  x.fillStyle = bg; x.fillRect(0, 0, SV_W, SV_H);
  // شريط الفيديو
  if (src) { x.save(); x.beginPath(); x.rect(0, BY, SV_W, BH); x.clip(); const vw = src.videoWidth || src.naturalWidth || src.width || 16, vh = src.videoHeight || src.naturalHeight || src.height || 9;
    const sc = Math.max(SV_W / vw, BH / vh) * (isImg ? 1 + .06 * (p || 0) : 1), dw = vw * sc, dh = vh * sc, py = (SV.cardPy == null ? 50 : SV.cardPy) / 100; x.drawImage(src, (SV_W - dw) / 2, BY - (dh - BH) * py, dw, dh); x.restore(); }
  else { x.fillStyle = "rgba(255,255,255,.06)"; x.fillRect(0, BY, SV_W, BH); x.fillStyle = light ? CG.mutedP : CG.muted; x.font = "700 36px Cairo"; x.textAlign = "center"; x.direction = "rtl"; x.fillText("ارفع الفيديو من «الملفات»", SV_W / 2, BY + BH / 2); }
  x.fillStyle = acc; x.fillRect(0, BY - 8, SV_W, 6); x.fillRect(0, BY + BH + 2, SV_W, 6);
  // المصدر رأسي على شمال الفيديو
  const ai = SV.media.some(m => m.ai), side = ai ? "صورة توضيحية مولّدة بالذكاء الاصطناعي" : SV.side;
  if (side) { x.save(); x.translate(40, BY + BH / 2); x.rotate(-Math.PI / 2); x.font = "700 24px Cairo"; x.direction = "rtl"; x.textAlign = "center"; x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 8; x.fillStyle = ai ? CG.lav : CG.paper; x.fillText(side, 0, 8); x.restore(); }
  // الترجمة على الفيديو
  SV.items.filter(i => i.type === "sub" && lt >= i.a && lt < i.b).forEach(i => { x.save(); x.globalAlpha = svIn(lt, i.a, i.b, .2); x.font = svF(800, 46); x.direction = "rtl"; x.textAlign = "center"; x.lineWidth = 8; x.strokeStyle = "rgba(0,0,0,.75)"; x.lineJoin = "round";
    const ls = cgWrap(x, i.text || "", SV_W - 200).slice(0, 2); ls.forEach((l, k) => { const yy = BY + BH - 40 - (ls.length - 1 - k) * 60; x.strokeText(l, SV_W / 2, yy); x.fillStyle = "#fff"; x.fillText(l, SV_W / 2, yy); }); x.restore(); });
  // الكارت
  const k = ease(seg(lt, .15, .75)), CX = 120, CW = SV_W - 240, CY = 1190 + (1 - k) * 260, CH = 600, F = 150;
  x.save(); x.globalAlpha = k;
  x.fillStyle = "rgba(0,0,0,.25)"; x.beginPath(); x.moveTo(CX + 10, CY + 14); x.lineTo(CX + CW + 10, CY + 14); x.lineTo(CX + CW + 10, CY + CH + 14); x.lineTo(CX + F + 10, CY + CH + 14); x.lineTo(CX + 10, CY + CH - F + 14); x.closePath(); x.fill();
  x.fillStyle = light ? "#FFFFFF" : CG.paper; x.beginPath(); x.moveTo(CX, CY); x.lineTo(CX + CW, CY); x.lineTo(CX + CW, CY + CH); x.lineTo(CX + F, CY + CH); x.lineTo(CX, CY + CH - F); x.closePath(); x.fill();
  x.save(); x.clip(); x.fillStyle = "rgba(20,21,26,.07)"; for (let a = CX + 14; a < CX + CW; a += 26) for (let b = CY + 14; b < CY + CH; b += 26) { x.beginPath(); x.arc(a, b, 2.2, 0, 7); x.fill(); } x.restore();
  x.fillStyle = acc; x.beginPath(); x.moveTo(CX, CY + CH - F); x.lineTo(CX + F, CY + CH - F); x.lineTo(CX + F, CY + CH); x.closePath(); x.fill();   // الركن المطوي
  x.fillStyle = "rgba(0,0,0,.18)"; x.beginPath(); x.moveTo(CX + F, CY + CH - F); x.lineTo(CX + F, CY + CH); x.lineTo(CX + F - 18, CY + CH - F + 18); x.closePath(); x.fill();
  x.fillStyle = CG.teal; x.fillRect(CX + CW - 34, CY - 34, 68, 22); x.fillRect(CX + CW - 11, CY - 57, 22, 68);  // علامة +
  // العنوان
  const fs = Math.round(68 * (SV.cardFs || 100) / 100); x.font = `900 ${fs}px "${SV.font}", Cairo`; x.direction = "rtl";
  const raw = String(SV.vTitle || "عنوان الخبر هنا").split("\n").map(t => t.trim()).filter(Boolean), lines = []; raw.forEach(r => cgWrap(x, r, CW - 110).forEach(l => lines.push(l)));
  let y = CY + 70 + fs; lines.slice(0, 5).forEach((l, i) => { const kk = ease(seg(lt, .5 + i * .12, .9 + i * .12)); x.globalAlpha = k * kk; x.font = `900 ${fs}px "${SV.font}", Cairo`; cgRich(x, l, CX + CW - 55, y, SV.vKey || "", acc, CG.ink); y += fs * 1.32; });
  x.globalAlpha = k; cgLogo(x, CX + CW / 2 - 110, CY + CH - 70, 28, "light");
  x.restore();
  // فوق: اللوجو والقسم والشرائط
  svStrips(x, lt); cgLogo(x, 56, 96, 24, light ? "light" : "dark");
  if (SV.section) { x.font = "700 24px Cairo"; x.direction = "rtl"; const w = x.measureText(SV.section).width + 30, c = light ? CG.ink : CG.paper; x.strokeStyle = c; x.lineWidth = 2; cgRound(x, 56, 128, w, 38, 19); x.stroke(); x.fillStyle = c; x.textAlign = "center"; x.fillText(SV.section, 56 + w / 2, 155); }
  SV.items.filter(i => i.type !== "sub" && lt >= i.a && lt < i.b).forEach(i => svItem(x, i, lt, { bottom: 1160, name: 1000, sub: 1040, words: 1000 }));
}
function svViralBoxes(x, lt) { svMv(x, SV.mv.title, "mv-title", () => svViralBoxes0(x, lt)); }
function svViralBoxes0(x, lt) {
  const ls = String(SV.vTitle || "").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 3), acc = svAccent(); let y = 1250;
  ls.forEach((l, i) => { const k = ease(seg(lt, .2 + i * .15, .6 + i * .15)); if (k <= 0) { y += 140; return; } x.font = svF(900, 62); const w = SV_W - 140, h = 120, X = 70;
    x.save(); x.translate(SV_W / 2, y + h / 2); x.scale(k, 1); x.translate(-SV_W / 2, -(y + h / 2)); x.fillStyle = CG.ink; x.fillRect(X, y, w, h);
    x.fillStyle = "rgba(255,255,255,.13)"; for (let a = X + 10; a < X + w; a += 22) for (let b = y + 10; b < y + h; b += 22) { x.beginPath(); x.arc(a, b, 2.4, 0, 7); x.fill(); }
    x.strokeStyle = CG.paper; x.lineWidth = 7; x.strokeRect(X, y, w, h); x.direction = "rtl"; x.textAlign = "right"; const lw = x.measureText(l).width; cgRich(x, l, SV_W / 2 + lw / 2, y + 82, SV.vKey, acc, CG.paper); x.restore(); y += h + 18; });
}
function svChrome(x, mainSeg, lt = 99) {
  svStrips(x, lt);
  cgLogo(x, 56, 96, 24, "dark");
  if (SV.section) { x.font = "700 24px Cairo"; x.direction = "rtl"; const w = x.measureText(SV.section).width + 30; x.strokeStyle = CG.paper; x.lineWidth = 2; cgRound(x, 56, 128, w, 38, 19); x.stroke(); x.fillStyle = CG.paper; x.textAlign = "center"; x.fillText(SV.section, 56 + w / 2, 155); }
  const ai = SV.media.some(m => m.ai), side = ai ? "صورة توضيحية مولّدة بالذكاء الاصطناعي" : SV.side;
  if (side) { x.save(); x.translate(34, SV_H / 2); x.rotate(-Math.PI / 2); x.font = `700 ${ai ? 26 : 22}px Cairo`; x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = ai ? CG.lav : "rgba(244,241,234,.75)"; x.fillText(side, 0, 8); x.restore(); }
  if (SV.tpl === "glow" && SV.series) { x.save(); x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = CG.paper; x.font = "900 64px Cairo"; x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = 12; x.fillText(SV.series, SV_W - 56, (SV.city || SV.tag ? 300 : 120)); x.fillStyle = svAccent(); x.font = "800 30px Cairo"; x.fillText("كايرو جلوب", SV_W - 56, (SV.city || SV.tag ? 345 : 165)); x.restore(); }
  x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10);
}
function svWave(x, X, Y, W, H) {
  x.strokeStyle = "rgba(244,241,234,.55)"; x.lineWidth = 3; cgRound(x, X, Y, W, H, H / 2); x.stroke();
  const n = 46, data = new Uint8Array(SV.an ? SV.an.frequencyBinCount : 0); if (SV.an && SV.playing) SV.an.getByteFrequencyData(data);
  for (let i = 0; i < n; i++) { const v = SV.playing && data.length ? data[Math.floor(i / n * data.length * .6)] / 255 : .15 + .1 * Math.abs(Math.sin(i * 1.7)); const h = 6 + v * (H - 22);
    x.fillStyle = CG.paper; x.fillRect(X + 40 + i * ((W - 80) / n), Y + (H - h) / 2, 4, h); }
}
/* أماكن العناصر على الفيديو: كل عنصر بيتسجل مكانه وهو بيترسم، فتقدر تمسكه بالماوس */
let SV_HIT = []; SV.mv = { title: {}, quote: {}, talk: {} };
function svMv(x, o, id, fn) {
  x.save(); const s = o.s || 1, m = o.c || [SV_W / 2, SV_H / 2]; if (o.dx || o.dy || s !== 1) { x.translate(m[0] + (o.dx || 0), m[1] + (o.dy || 0)); x.scale(s, s); x.translate(-m[0], -m[1]); }
  const B = [1e9, 1e9, -1e9, -1e9], ft = CanvasRenderingContext2D.prototype.fillText;
  x.fillText = function (t, X, Y, ...r) { const w = x.measureText(t).width, h = +(/(\d+)px/.exec(x.font) || [0, 30])[1], al = x.textAlign, l = al === "center" ? X - w / 2 : al === "right" || (al === "start" && x.direction === "rtl") ? X - w : X, T = x.getTransform(); [[l, Y - h], [l + w, Y - h], [l, Y + h * .35], [l + w, Y + h * .35]].forEach(([a, b]) => { const u = T.a * a + T.c * b + T.e, v = T.b * a + T.d * b + T.f; B[0] = Math.min(B[0], u); B[1] = Math.min(B[1], v); B[2] = Math.max(B[2], u); B[3] = Math.max(B[3], v); }); return ft.call(x, t, X, Y, ...r); };
  try { fn(); } finally { delete x.fillText; x.restore(); } if (B[2] > B[0]) SV_HIT.push({ id, o, box: [B[0] - 14, B[1] - 14, B[2] - B[0] + 28, B[3] - B[1] + 28] });
}
const svPickC = h => { if (!h.o.c) h.o.c = [h.box[0] + h.box[2] / 2, h.box[1] + h.box[3] / 2]; };
function svTargets() {
  return [...cutTargets((SV.cuts || []).filter(l => { const t = SV.t - svSegs().m0; return t >= l.a && (l.b == null || t < l.b); })), ...SV_HIT.filter(h => h.o).reverse().map(h => ({ id: h.id, box: h.box, start: () => svPickC(h), move(dx, dy) { svPickC(h); h.o.dx = (h.o.dx || 0) + dx; h.o.dy = (h.o.dy || 0) + dy; }, zoom(f) { svPickC(h); h.o.s = Math.max(.3, Math.min(4, (h.o.s || 1) * f)); } })),
    ...SV_HIT.filter(h => h.m).reverse().map(h => photoTarget("m-" + SV.media.indexOf(h.m), h.box, h.sl, () => ({ x: h.m.fx ?? .5, y: h.m.fy ?? .5, z: h.m.fz ?? 1 }), v => { h.m.fx = v.x; h.m.fy = v.y; h.m.fz = v.z; }))];
}
window.svResetPos = () => { SV.items.forEach(i => { delete i.dx; delete i.dy; delete i.s; delete i.c; }); SV.mv = { title: {}, quote: {}, talk: {} }; SV.media.forEach(m => { delete m.fx; delete m.fy; delete m.fz; }); CG_SEL = null; svFrame(); };
function svFrame(tOv) {
  const c = $("#svc"); if (!c) return; if (typeof tOv !== "number") tOv = undefined; SV_HIT = []; svFrame0(tOv); const t = tOv ?? SV.t, { m0 } = svSegs(), s = svAt(t);
  if (s?.k === "main" || !s) cutDraw(c.getContext("2d"), SV.cuts, Math.max(0, t - m0)); c._stage?.();
}
function svFrame0(tOv) {
  const c = $("#svc"); if (!c) return; const x = c.getContext("2d"), t = tOv ?? SV.t, { m0, T } = svSegs(), s = svAt(t);
  x.fillStyle = CG.ink; x.fillRect(0, 0, SV_W, SV_H);
  const tm = $("#svtime"); if (tm) tm.textContent = `${fmtT(t)} / ${fmtT(T)}`;
  const ph = $("#svph"); if (ph && T) ph.style.right = `calc(70px + (100% - 70px) * ${(t / T).toFixed(4)})`; svTrimHead();
  if (!s) { x.fillStyle = "#8A8C96"; x.font = "700 40px Cairo"; x.textAlign = "center"; x.direction = "rtl"; x.fillText("ارفع اللقطات من «الملفات»", SV_W / 2, SV_H / 2); svChrome(x); svDrawItems(x, t - m0); return; }
  if (s.k === "card") return veEndSV(x, t - s.a);
  if (s.k === "bintro") return svBIntro(x, t - s.a, s.d);
  if (s.k === "intro" || s.k === "outro") { svCover(x, s.v, 0, 0, SV_W, SV_H); x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10); return; }
  const lt = t - m0, p = s.d ? (t - s.a) / s.d : 0, src = s.m?.el, idx = SV.media.indexOf(s.m);
  if (SV.tpl === "talk") {
    if (src) svCover(x, src, 0, 0, SV_W, 1060);
    const g = x.createLinearGradient(0, 860, 0, 1060); g.addColorStop(0, "rgba(34,36,43,0)"); g.addColorStop(1, "#22242B"); x.fillStyle = g; x.fillRect(0, 860, SV_W, 200);
    x.fillStyle = "#22242B"; cgRound(x, 0, 1040, SV_W, SV_H - 1040, 40); x.fill(); svWave(x, 190, 1200, 700, 110);
    const sub = SV.items.filter(i => i.type === "sub").find(i => lt >= i.a && lt < i.b);
    if (sub) svMv(x, sub, sub.id, () => { x.globalAlpha = svIn(lt, sub.a, sub.b, .25); x.font = svF(900, 66); const ls = cgWrap(x, sub.text || "", SV_W - 180).slice(0, 3); x.fillStyle = CG.paper; x.textAlign = "center"; x.direction = "rtl"; ls.forEach((l, i) => { if (sub.key) { x.textAlign = "right"; const lw = x.measureText(l).width; cgRich(x, l, SV_W / 2 + lw / 2, 1460 + i * 92, sub.key, svAccent(), CG.paper); x.textAlign = "center"; } else x.fillText(l, SV_W / 2, 1460 + i * 92); }); x.globalAlpha = 1; });
    svChrome(x, null, lt); svDrawItems(x, lt, { bottom: 1000, name: 820, sub: 1700, words: 1500 }); return;
  }
  if (SV.tpl === "card") { svCardLayout(x, src, lt, p, s.m && s.m.kind === "image"); return; }
  if (SV.tpl === "quote" || SV.tpl === "viral" || SV.tpl === "glow") {
    if (src) svCover(x, src, 0, 0, SV_W, SV_H, p, s.m.kind === "image" || SV.tpl === "glow", idx % 2);
    let g2 = x.createLinearGradient(0, SV_H * .4, 0, SV_H); g2.addColorStop(0, "rgba(20,21,26,0)"); g2.addColorStop(1, "rgba(20,21,26,.8)"); x.fillStyle = g2; x.fillRect(0, SV_H * .4, SV_W, SV_H * .6);
    g2 = x.createLinearGradient(0, 0, 0, 320); g2.addColorStop(0, "rgba(20,21,26,.55)"); g2.addColorStop(1, "rgba(20,21,26,0)"); x.fillStyle = g2; x.fillRect(0, 0, SV_W, 320);
    svChrome(x, null, lt);
    if (SV.tpl === "quote") { const pillOn = SV.items.some(i => i.type === "pills" && lt >= i.a && lt < i.b); if (!pillOn) svQuoteCard(x, lt); svDrawItems(x, lt, { bottom: 1500, name: 1240, sub: 1500, words: 1420 }); return; }
    if (SV.tpl === "viral") { svViralBoxes(x, lt); svDrawItems(x, lt, { bottom: 1180, name: 1050, sub: 1150, words: 1100 }); return; }
    SV.items.filter(i => i.type === "words" && lt >= i.a && lt < i.b).forEach(i => svGlowWords(x, i, lt, 960)); SV.items.filter(i => i.type !== "words" && lt >= i.a && lt < i.b).forEach(i => svItem(x, i, lt, { bottom: 1480, name: 1300, sub: 1640, words: 1420 })); return;
  }
  if (src) svCover(x, src, 0, 0, SV_W, SV_H, p, s.m.kind === "image", idx % 2);
  // تعتيم
  let g = x.createLinearGradient(0, SV_H * .45, 0, SV_H); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(1, SV.tpl === "story" ? "rgba(10,10,14,.92)" : "rgba(20,21,26,.7)"); x.fillStyle = g; x.fillRect(0, SV_H * .45, SV_W, SV_H * .55);
  g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, "rgba(20,21,26,.55)"); g.addColorStop(1, "rgba(20,21,26,0)"); x.fillStyle = g; x.fillRect(0, 0, SV_W, 300);
  svChrome(x, null, lt); svDrawItems(x, lt, { bottom: 1480, name: 1240, sub: 1640, words: 1420 });
}
function svDrawItems(x, lt, layout = { bottom: 1480, name: 1240, sub: 1640, words: 1420 }) { SV.items.slice().sort((a, b) => SV_LANE[a.type] - SV_LANE[b.type]).forEach(it => { if (lt >= it.a && lt < it.b) svItem(x, it, lt, layout); }); }
function veEndSV(x, t) { x.fillStyle = CG.ink; x.fillRect(0, 0, SV_W, SV_H); const k = ease(seg(t, 0, .5)); x.globalAlpha = k; cgMark(x, SV_W / 2 - 100, 640, 200); x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = CG.paper; x.font = `700 84px ${CG_SERIF}`; x.fillText("Cairo Globe", SV_W / 2, 960);
  x.direction = "rtl"; x.font = "700 42px Cairo"; x.fillStyle = CG.muted; x.fillText("صوت لمصر، وعين على العالم", SV_W / 2, 1040); x.fillStyle = svAccent(); x.font = "900 48px Cairo"; x.direction = "ltr"; x.fillText("www.cairoglobe.com", SV_W / 2, 1130); x.globalAlpha = 1; x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10); }

/* ---------- الشريط الزمني ---------- */
function svTimeline() {
  const el = $("#svtl"); if (!el) return; const { L, T, m0, D } = svSegs(), TT = Math.max(T, 1), pct = v => (v / TT * 100).toFixed(3) + "%";
  const lanes = ["العناوين", "الأسماء", "الكلام", "الملصق"];
  el.innerHTML = `<div class="svruler" onclick="svClickT(event)">${Array.from({ length: Math.floor(TT) + 1 }, (_, i) => i % 2 ? "" : `<span style="right:${pct(i)}">${fmtT(i)}</span>`).join("")}</div>
   <div class="svlane svmedia"><em>اللقطات</em>${L.map(s => `<div class="svb ${s.k}" style="right:${pct(s.a)};width:${pct(s.d)}">${s.k === "intro" ? "مقدمة" : s.k === "outro" ? "نهاية" : s.k === "card" ? "كارت" : esc((s.m?.name || "—").slice(0, 18))}</div>`).join("")}</div>
   ${lanes.map((n, li) => `<div class="svlane" data-lane="${li}"><em>${n}</em>${SV.items.filter(it => SV_LANE[it.type] === li && !it.hid).map(it => `<div class="svb it ${SV.sel === it.id ? "sel" : ""}" data-id="${it.id}" style="right:${pct(m0 + Math.min(it.a, D))};width:${pct(Math.max(.2, Math.min(it.b, D) - Math.min(it.a, D)))};background:${SV_COLORS[it.type]}" title="${SV_TYPES[it.type]}">${esc((it.text || it.name || "").split("\n")[0].slice(0, 26))}<i class="svh"></i></div>`).join("")}</div>`).join("")}
   <div id="svph" class="svph"></div>`;
  el.querySelectorAll(".svb.it").forEach(b => b.addEventListener("pointerdown", svDragStart));
  svFrame();
}
window.svClickT = e => { const r = e.currentTarget.getBoundingClientRect(), { T } = svSegs(); svSeek((r.right - e.clientX) / r.width * T); };
function svDragStart(e) {
  const b = e.currentTarget, it = SV.items.find(i => i.id === b.dataset.id); if (!it) return; e.preventDefault();
  const lane = b.parentElement.getBoundingClientRect(), { T } = svSegs(), sec = T / lane.width, x0 = e.clientX, a0 = it.a, b0 = it.b, resize = e.target.classList.contains("svh"); let moved = false;
  b.setPointerCapture(e.pointerId);
  b.onpointermove = ev => { const d = -(ev.clientX - x0) * sec; if (Math.abs(ev.clientX - x0) > 3) moved = true; if (!moved) return;
    if (resize) it.b = Math.max(it.a + .3, +(b0 + d).toFixed(2)); else { const len = b0 - a0; it.a = Math.max(0, +(a0 + d).toFixed(2)); it.b = +(it.a + len).toFixed(2); }
    const { m0 } = svSegs(), TT = Math.max(T, 1); b.style.right = ((m0 + it.a) / TT * 100) + "%"; b.style.width = ((it.b - it.a) / TT * 100) + "%"; svSeek(it.a + .4, true); };
  b.onpointerup = () => { b.onpointermove = b.onpointerup = null; SV.sel = it.id; if (!moved) { svSeek(it.a + .4, true); } svTimeline(); svEditor(); };
}
function svEditor() {
  const el = $("#sved"); if (!el) return; const it = SV.items.find(i => i.id === SV.sel);
  if (!it) { el.innerHTML = `<div class="meta">دوس على أي عنصر في الشريط علشان تعدّله.</div>`; return; }
  const f = (k, label, tag = "input", extra = "") => tag === "textarea" ? `<label class="fl">${label}<textarea data-k="${k}" style="min-height:70px">${esc(it[k] || "")}</textarea></label>` : `<label class="fl">${label}<input data-k="${k}" value="${esc(it[k] ?? "")}" ${extra}></label>`;
  const pos = ["pills", "text"].includes(it.type) ? `<label>المكان <select data-k="pos">${[["top", "فوق"], ["middle", "النص"], ["bottom", "تحت"]].map(([k, n]) => `<option value="${k}" ${(it.pos || "bottom") === k ? "selected" : ""}>${n}</option>`).join("")}</select></label>` : "";
  const body = { pills: f("text", "سطور العنوان (كل سطر كبسولة — الأول أبيض والباقي ملوّن)", "textarea"), name: f("name", "اسم المتحدث") + f("role", "صفته") + `<label>يطلع من <select data-k="side"><option value="" ${!it.side ? "selected" : ""}>زي الإعداد العام</option><option value="r" ${it.side === "r" ? "selected" : ""}>اليمين</option><option value="l" ${it.side === "l" ? "selected" : ""}>الشمال</option></select></label>`,
    sub: f("text", SV.tpl === "talk" ? "الجملة في اللوحة" : "الترجمة / الجملة", "textarea") + (SV.tpl === "talk" ? f("key", "كلمة ملونة (اختياري)") : ""),
    words: f("text", "الجملة (بتظهر كلمة كلمة)", "textarea") + f("key", "كلمة ملونة"), text: f("text", "النص", "textarea") + f("key", "كلمة ملونة"), sticker: f("text", "السطر الصغير") + f("handle", "السطر الكبير (الحساب أو الموقع)") }[it.type];
  el.innerHTML = `<div class="sved"><b style="color:${SV_COLORS[it.type]}">${SV_TYPES[it.type]}</b>${body}
   <div class="filters">${f("a", "يبدأ (ثانية)", "input", 'type="number" step="0.1" min="0"')}${f("b", "ينتهي (ثانية)", "input", 'type="number" step="0.1" min="0"')}${pos}</div>
   <div class="filters"><button class="btn ghost" onclick="svDup()">نسخة</button><button class="btn ghost" onclick="svRemove()">حذف</button><button class="btn ghost" onclick="SV.sel=null;svTimeline();svEditor()">تم</button></div></div>`;
  el.querySelectorAll("[data-k]").forEach(inp => inp.addEventListener("input", () => { const k = inp.dataset.k; it[k] = (k === "a" || k === "b") ? Math.max(0, +inp.value) : inp.value; if (it.b <= it.a) it.b = it.a + .5; svTimeline(); }));
}
window.svAddItem = () => { const type = $("#svaddt").value, { m0 } = svSegs(), a = +Math.max(0, SV.t - m0).toFixed(1);
  const base = { pills: { text: "سطر أول\nسطر تاني", pos: "bottom" }, name: { name: "اسم الضيف", role: "صفته" }, sub: { text: "اكتب الجملة" }, words: { text: "اكتب الجملة", key: "" }, text: { text: "اكتب النص", key: "", pos: "middle" }, sticker: { text: "الخبر كامل على", handle: "www.cairoglobe.com" } }[type];
  const it = { id: svId(), type, a, b: a + 3, ...base }; SV.items.push(it); SV.sel = it.id; svTimeline(); svEditor(); };
window.svDup = () => { const it = SV.items.find(i => i.id === SV.sel); if (!it) return; const c = { ...it, id: svId(), a: it.b, b: it.b + (it.b - it.a) }; SV.items.push(c); SV.sel = c.id; svTimeline(); svEditor(); };
window.svRemove = () => { SV.items = SV.items.filter(i => i.id !== SV.sel); SV.sel = null; svTimeline(); svEditor(); };

/* ---------- التشغيل والتصدير ---------- */
function svSync(t, play) {
  const s = svAt(t), want = s?.k === "intro" || s?.k === "outro" ? s.v : s?.m?.kind === "video" ? s.m.el : null, lt = s ? t - s.a + (s.m ? svCin(s.m) : 0) : 0, end = s?.m?.kind === "video" ? svCout(s.m) : want?.duration;
  [...SV.media.filter(m => m.kind === "video").map(m => m.el), SV.intro?.el, SV.outro?.el].filter(Boolean).forEach(v => { if (v !== want && !v.paused) v.pause(); });
  if (want) { if (Math.abs(want.currentTime - lt) > (play ? .3 : .04)) want.currentTime = Math.min(lt, end - .05); if (play && want.paused) want.play().catch(() => { }); if (!play && !want.paused) want.pause(); }
  const n = SV.narr?.el, { m0, D } = svSegs(), nt = t - m0;
  if (n) { if (play && nt >= 0 && nt < n.duration && nt < D) { if (Math.abs(n.currentTime - nt) > .3) n.currentTime = nt; if (n.paused) n.play().catch(() => { }); } else if (!n.paused) n.pause(); }
}
window.svSeek = (t, quiet) => { if (SV.playing) svStop(); SV.t = Math.max(0, t); svSync(SV.t, false); const s = svAt(SV.t); if (s?.m?.kind === "video" || s?.v) { const v = s.v || s.m.el; v.onseeked = () => { v.onseeked = null; svFrame(); }; } svFrame(); };
window.svStop = () => { SV.playing = false; cancelAnimationFrame(SV.raf); [...SV.media.map(m => m.el), SV.narr?.el, SV.intro?.el, SV.outro?.el].forEach(v => v && v.pause && v.pause()); };
function svRun() {
  return new Promise(async res => {
    if (!SV.media.length) { toast("ارفع لقطة أو صورة الأول"); return res(false); }
    await svAudio(); const { T } = svSegs(); if (SV.t >= T - .05) SV.t = 0; await svCue(); SV.playing = true; const t0 = SV.actx.currentTime - (SV.t >= T - .05 ? 0 : SV.t); if (SV.t >= T - .05) SV.t = 0;
    const loop = () => { if (!SV.playing) return res(false); if (SV.hold) { SV.raf = requestAnimationFrame(loop); return; } SV.t = SV.actx.currentTime - t0; if (SV.t >= T) { SV.t = T - .01; svFrame(); svStop(); return res(true); } svSync(SV.t, true); svFrame(); SV.raf = requestAnimationFrame(loop); };
    SV.raf = requestAnimationFrame(loop);
  });
}
window.svPlay = () => { if (SV.playing) return; svRun(); };
// لو الصفحة اختفت أو الشاشة قفلت: التصدير يقف كله (صورة وصوت وتسجيل) ويكمل من نفس اللحظة لما ترجع
function svGuard(rec) {
  let lock = null, on = true; const b = $("#svrec");
  const wake = () => navigator.wakeLock?.request("screen").then(l => { on ? lock = l : l.release(); }).catch(() => { });
  const pause = () => { if (rec.state !== "recording") return; SV.hold = true; rec.pause(); SV.actx.suspend(); [...SV.srcs.keys()].forEach(v => v.pause()); };
  const resume = async () => { if (rec.state !== "paused" || document.hidden) return; await SV.actx.resume(); if (rec.state === "paused" && !document.hidden) { SV.hold = false; rec.resume(); toast("التصدير كمّل من نفس المكان"); } wake(); };
  const vis = () => document.hidden ? pause() : resume();
  const tick = setInterval(() => { const l = Math.max(0, svSegs().T - SV.t); b.textContent = `بيصدّر… فاضل ${fmtT(l)} — سيب الصفحة مفتوحة`; }, 500);
  document.addEventListener("visibilitychange", vis); wake();
  return () => { on = false; SV.hold = false; clearInterval(tick); document.removeEventListener("visibilitychange", vis); lock?.release().catch(() => { }); };
}
window.svExport = async () => {
  if (!SV.media.length) return toast("ارفع لقطة أو صورة الأول"); const c = $("#svc"), b = $("#svrec"); let free = null;
  try { if (SV.playing) svStop(); await svAudio(); SV.t = 0; svSync(0, false); await svCue(); svFrame(); const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...SV.dest.stream.getAudioTracks()]);
    const { rec, chunks, mime } = recorderFor(stream, true); b.disabled = true;
    rec.onstop = () => { const ext = mime.includes("mp4") ? "mp4" : "webm", a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(chunks, { type: mime.split(";")[0] })); a.download = `cairo-globe-${SV.tpl}-${Date.now()}.${ext}`; a.click(); b.disabled = false; b.textContent = "صدّر الفيديو"; toast(`نزل الفيديو (${ext.toUpperCase()})`); };
    rec.start(); free = svGuard(rec); const ok = await svRun(); free(); setTimeout(() => rec.stop(), 300); if (!ok) toast("اتوقف قبل ما يخلص");
  } catch (e) { free?.(); b.disabled = false; b.textContent = "صدّر الفيديو"; toast(e.message); }
};

/* ---------- الكلام: تفريغ وSRT ---------- */
function svFromLines(arr) {
  if (SV.tpl === "story") { SV.items = SV.items.filter(i => i.type !== "words"); arr.forEach(x => SV.items.push({ id: svId(), type: "words", a: +x.start, b: +x.end, text: x.text, key: "" })); }
  else { SV.items = SV.items.filter(i => i.type !== "sub"); arr.forEach(x => SV.items.push({ id: svId(), type: "sub", a: +x.start, b: +x.end, text: x.text })); }
  svTimeline(); svEditor();
}
window.svTranscribe = async () => {
  const f = SV.tpl === "story" ? (SV.narr?.file || SV.media.find(m => m.kind === "video")?.file) : (SV.media.find(m => m.kind === "video")?.file || SV.narr?.file);
  if (!f) return toast(SV.tpl === "story" ? "ارفع صوت الراوي الأول" : "ارفع لقطة فيها كلام"); if (f.size > 18e6) return toast("الملف أكبر من 18 ميجا — ارفع SRT أو قصّ الجزء المهم");
  const b = $("#svtr"); b.disabled = true; b.textContent = "بيسمع…";
  try { const data = await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(f); });
    const words = SV.tpl === "story" ? "من 4 إلى 9 كلمات (جملة كاملة المعنى)" : "من 3 إلى 8 كلمات";
    const txt = await veGemini([{ inline_data: { mime_type: f.type || "video/mp4", data } }, { text: `فرّغ الكلام المنطوق كما قيل بالضبط وبنفس لغته، مقسّمًا إلى سطور ${words} مع توقيت كل سطر بالثواني من بداية الملف. لا تضف كلمة لم تُنطق ولا تصف الأصوات. أعد JSON فقط: [{"start":0.0,"end":2.4,"text":"..."}]` }]);
    const arr = parseJSON(txt); if (!Array.isArray(arr) || !arr.length) throw new Error("ما لقاش كلام");
    // التوقيت هنا من بداية الملف: لو الملف لقطة مش أول لقطة، نزوّد بدايتها
    if (f !== SV.narr?.file && !SV.narr) { svFromLines([]); const cl = SV.media.filter(m => m.file === f), type = SV.tpl === "story" ? "words" : "sub"; // كل سطر بيمسك في لحظته، واللي في الجزء المقصوص بيستخبى
      arr.forEach(x => { const st = +x.start, m = cl.find(c => st >= svCin(c) && st < svCout(c)) || cl.find(c => +x.end > svCin(c) && st < svCout(c)) || cl[0]; SV.items.push({ id: svId(), type, a: -1, b: -1, text: x.text, ...(type === "words" ? { key: "" } : {}), anc: { m, s: st, len: Math.max(.3, +x.end - st) } }); });
      svPlace(); svTimeline(); svEditor(); }
    else { if (f !== SV.narr?.file) { const m = SV.media.find(c => c.file === f), o = svOff(m) - svCin(m); arr.forEach(x => { x.start = +x.start + o; x.end = +x.end + o; }); } svFromLines(arr); }
    toast(`${arr.length} سطر — راجعهم على الشريط`);
  } catch (e) { toast("التفريغ: " + e.message); } b.disabled = false; b.textContent = "تفريغ الكلام تلقائيًا ← عناصر (Gemini)";
};
window.svSrt = inp => { const f = inp.files[0]; if (!f) return; f.text().then(txt => { const arr = [];
  txt.replace(/\r/g, "").split(/\n\s*\n/).forEach(bk => { const m = bk.match(/([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/); if (m) arr.push({ start: tsec(m[1]), end: tsec(m[2]), text: m[3].replace(/<[^>]+>/g, "").replace(/\n/g, " ").trim() }); });
  if (!arr.length) return toast("الملف مش SRT/VTT"); svFromLines(arr); toast(`${arr.length} سطر`); }); };
