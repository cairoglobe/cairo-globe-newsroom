/* CAIRO GLOBE — استوديو الفيديو: 3 قوالب (حوار / حكاية / تقرير) + شريط زمني تتحكم فيه في كل عنصر
   كل حاجة بتحصل في المتصفح، والتصدير فيديو واحد بالصوت (MP4 لو متاح، وإلا WebM). */
"use strict";
const SV_W = 1080, SV_H = 1920, SV_END = 2.4;
const SV_TPL = {
  talk: { name: "حوار", desc: "الفيديو فوق، ولوحة غامقة تحت فيها موجة الصوت والجملة المهمة" },
  story: { name: "حكاية", desc: "صور ولقطات بحركة بطيئة، والكلام بيظهر كلمة كلمة مع الراوي" },
  report: { name: "تقرير", desc: "لقطات، عنوان كبسولات، اسم الضيف، ترجمة سطر، وملصق في الآخر" }
};
const SV_TYPES = { pills: "عنوان كبسولات", name: "اسم الضيف", sub: "ترجمة / جملة", words: "كلام كلمة كلمة", text: "نص كبير", sticker: "ملصق دعوة" };
const SV_LANE = { pills: 0, text: 0, name: 1, sub: 2, words: 2, sticker: 3 };
const SV_COLORS = { pills: "#FF4D2E", text: "#FF4D2E", name: "#11A89B", sub: "#A99BFF", words: "#A99BFF", sticker: "#F4F1EA" };
const SV_ACC = { orange: "#FF4D2E", teal: "#11A89B", lav: "#A99BFF" };
const SV = { tpl: "report", section: "مصر", side: "", ai: false, acc: "orange", font: "Cairo", size: 100, endCard: true, imgDur: 4,
  media: [], narr: null, intro: null, outro: null, items: [], sel: null, t: 0, playing: false, actx: null, dest: null, an: null, srcs: new Map(), uid: 1 };
const svId = () => "i" + (SV.uid++);
const svAccent = () => SV_ACC[SV.acc] || SV_ACC.orange;
const svF = (w, px) => `${w} ${Math.round(px * SV.size / 100)}px "${SV.font}", Cairo`;

function svDefaults(tpl) {
  const it = (type, a, b, o) => ({ id: svId(), type, a, b, ...o });
  if (tpl === "report") return [it("pills", 0.3, 4.5, { text: "السطر الأول من العنوان\nالسطر التاني\nالسطر التالت", pos: "bottom" }), it("name", 5, 10, { name: "اسم الضيف", role: "صفته" }),
    it("sub", 5, 8, { text: "هنا الترجمة أو الكلام اللي بيتقال" }), it("sticker", 10, 14, { text: "الخبر كامل على", handle: "cairoglobe.com" })];
  if (tpl === "story") return [it("words", 0.3, 3.2, { text: "اكتب هنا أول جملة في الحكاية", key: "أول جملة" }), it("words", 3.4, 6.5, { text: "والجملة التانية بتظهر كلمة كلمة", key: "كلمة كلمة" })];
  return [it("sub", 0.3, 4, { text: "الجملة المهمة من الحوار تظهر هنا" })];
}

/* ---------- المدد والمقاطع ---------- */
const svMediaDur = m => m.kind === "video" ? (m.el.duration || 0) : (m.dur || SV.imgDur);
function svMain() {
  let D = SV.media.reduce((s, m) => s + svMediaDur(m), 0);
  if (SV.narr && SV.narr.el.duration) { const imgs = SV.media.filter(m => m.kind === "image"); if (SV.media.length && imgs.length === SV.media.length && SV.tpl === "story" && D < SV.narr.el.duration) { const d = SV.narr.el.duration / imgs.length; imgs.forEach(m => m.dur = +d.toFixed(2)); D = SV.narr.el.duration; } else D = Math.max(D, SV.narr.el.duration); }
  return D;
}
function svSegs() {
  const L = []; let t = 0;
  if (SV.intro) { L.push({ k: "intro", v: SV.intro.el, a: t, d: SV.intro.el.duration }); t += SV.intro.el.duration; }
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
function studioUI() {
  const chip = k => `<button class="chip ${SV.tpl === k ? "on" : ""}" onclick="svTpl('${k}')"><b>${SV_TPL[k].name}</b><br><small>${SV_TPL[k].desc}</small></button>`;
  const mrow = (m, i) => `<div class="svm"><span>${m.kind === "video" ? "🎬" : "🖼"} ${esc(m.name)}${m.ai ? " · توضيحي AI" : ""}</span>
    ${m.kind === "image" ? `<input type="number" min="1" step="0.5" value="${m.dur || SV.imgDur}" title="ثواني" oninput="SV.media[${i}].dur=+this.value;svRefresh()">ث` : `<small>${fmtT(m.el.duration)}</small>`}
    <label title="صورة مولدة بالذكاء الاصطناعي"><input type="checkbox" ${m.ai ? "checked" : ""} onchange="SV.media[${i}].ai=this.checked;svRefresh()">AI</label>
    <button class="btn ghost" onclick="svMove(${i},-1)">↑</button><button class="btn ghost" onclick="svMove(${i},1)">↓</button><button class="btn ghost" onclick="svDel(${i})">✕</button></div>`;
  const one = (k, label) => `<div class="veslot ${SV[k] ? "on" : ""}"><b>${label}</b><span>${SV[k] ? esc(SV[k].name) : "اختياري"}</span><label class="btn ghost">${SV[k] ? "تغيير" : "ارفع"}<input type="file" accept="${k === "narr" ? "audio/*,video/*" : "video/*"}" hidden onchange="svOne('${k}',this)"></label>${SV[k] ? `<button class="btn ghost" onclick="SV['${k}']=null;route()">✕</button>` : ""}</div>`;
  return `<div class="chips svtpl">${Object.keys(SV_TPL).map(chip).join("")}</div>
  <div class="grid g2"><div>
   <div class="panel"><h3>1) الملفات</h3>
    ${one("intro", "المقدمة")}
    <div class="veslot on" style="display:block"><b>${SV.tpl === "talk" ? "مقطع الحوار" : "اللقطات والصور (بالترتيب)"}</b>
     <div id="svmedia">${SV.media.map(mrow).join("") || `<div class="meta">لسه ما رفعتش حاجة</div>`}</div>
     <label class="btn">+ ارفع ${SV.tpl === "story" ? "صور أو لقطات" : "لقطات"}<input type="file" accept="video/*,image/*" multiple hidden onchange="svAdd(this)"></label></div>
    ${SV.tpl !== "talk" ? one("narr", "صوت الراوي / التعليق") : ""}
    ${one("outro", "النهاية")}
    <label><input type="checkbox" ${SV.endCard ? "checked" : ""} onchange="SV.endCard=this.checked;svRefresh()"> كارت نهاية كايرو جلوب لو مفيش نهاية</label></div>
   <div class="panel"><h3>2) الشكل</h3><div class="filters">
    <label>القسم تحت اللوجو <input value="${esc(SV.section)}" style="width:120px" oninput="SV.section=this.value;svFrame()"></label>
    <label>اللون <select onchange="SV.acc=this.value;svFrame()">${Object.keys(SV_ACC).map(k => `<option value="${k}" ${SV.acc === k ? "selected" : ""}>${{ orange: "برتقالي", teal: "تركواز", lav: "بنفسجي" }[k]}</option>`).join("")}</select></label>
    <label>الخط <select onchange="SV.font=this.value;document.fonts.load('900 40px &quot;'+this.value+'&quot;','عربي').then(svFrame)">${Object.keys(VE_FONTS).map(f => `<option ${SV.font === f ? "selected" : ""}>${f}</option>`).join("")}</select></label>
    <label>الحجم <input type="range" min="70" max="140" value="${SV.size}" oninput="SV.size=+this.value;svFrame()"></label></div>
    <label class="fl">السطر الرأسي على الشمال (مصدر اللقطة) <input value="${esc(SV.side)}" placeholder="مثال: المصدر: وزارة الصحة" oninput="SV.side=this.value;svFrame()"></label>
    <div class="meta">لو أي صورة متعلّم عليها AI، السطر ده بيبقى «صورة توضيحية مولّدة بالذكاء الاصطناعي» تلقائيًا وما يتشالش.</div></div>
   <div class="panel"><h3>3) الكلام</h3><div class="filters">
    <button class="btn ghost" id="svtr" onclick="svTranscribe()">تفريغ الكلام تلقائيًا ← عناصر (Gemini)</button>
    <label class="btn ghost">ارفع SRT<input type="file" accept=".srt,.vtt" hidden onchange="svSrt(this)"></label></div>
    <div class="meta">${SV.tpl === "story" ? "التفريغ بيتعمل من «صوت الراوي» ويتقسم جمل تظهر كلمة كلمة." : "التفريغ بيتعمل من أول لقطة فيها كلام، ويتحول لعناصر ترجمة على الشريط."} الحد 18 ميجا.</div></div>
  </div>
  <div style="position:sticky;top:10px;align-self:start;text-align:center">
   <canvas id="svc" width="${SV_W}" height="${SV_H}" style="width:100%;max-width:380px;border-radius:14px;background:#14151A"></canvas>
   <div class="filters" style="justify-content:center"><button class="btn" onclick="svPlay()">▶ تشغيل</button><button class="btn ghost" onclick="svStop()">■</button><button class="btn teal" id="svrec" onclick="svExport()">صدّر الفيديو</button></div><div class="meta" id="svtime"></div></div></div>
  <div class="panel"><div class="filters" style="justify-content:space-between"><h3 style="margin:0">4) الشريط الزمني — دوس على أي عنصر تعدّله، اسحبه تحرّكه، واسحب طرفه تغيّر مدته</h3>
   <span><select id="svaddt">${Object.entries(SV_TYPES).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select> <button class="btn" onclick="svAddItem()">+ عنصر عند المؤشر</button></span></div>
   <div id="svtl" class="svtl"></div><div id="sved"></div></div>`;
}
function studioAfter() {
  if (!SV.items.length) SV.items = svDefaults(SV.tpl);
  cgFonts().then(() => { svTimeline(); svEditor(); svFrame(); });
}
window.svTpl = k => { if (SV.tpl === k) return; const fresh = SV.items.every(x => /^(اكتب|السطر|هنا|الجملة المهمة|اسم الضيف|والجملة)/.test(x.text || x.name || "") || x.type === "sticker"); SV.tpl = k; if (fresh) SV.items = svDefaults(k); SV.sel = null; route(); };
function svRefresh() { svTimeline(); svFrame(); }

/* ---------- الملفات ---------- */
function svMakeEl(f) { return new Promise(res => { const isV = /^video|^audio/.test(f.type), el = document.createElement(isV ? (f.type.startsWith("audio") ? "audio" : "video") : "img"), url = URL.createObjectURL(f);
  if (isV) { el.playsInline = true; el.preload = "auto"; el.onloadedmetadata = () => res(el); el.onerror = () => res(null); } else { el.onload = () => res(el); el.onerror = () => res(null); } el.src = url; }); }
window.svAdd = async inp => { for (const f of inp.files) { const el = await svMakeEl(f); if (!el) { toast("ملف مش مقروء: " + f.name); continue; } SV.media.push({ kind: el.tagName === "IMG" ? "image" : "video", el, name: f.name, file: f, dur: SV.imgDur, ai: false }); } route(); };
window.svOne = async (k, inp) => { const f = inp.files[0]; if (!f) return; const el = await svMakeEl(f); if (!el || el.tagName === "IMG") return toast("الملف ده لازم يكون فيديو أو صوت"); SV[k] = { el, name: f.name, file: f }; route(); };
window.svMove = (i, d) => { const j = i + d; if (j < 0 || j >= SV.media.length) return; [SV.media[i], SV.media[j]] = [SV.media[j], SV.media[i]]; route(); };
window.svDel = i => { SV.media.splice(i, 1); route(); };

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
  const z = kb ? 1.04 + .1 * p : 1, s = Math.max(W / iw, H / ih) * z, dw = iw * s, dh = ih * s, ox = kb ? (dir ? 1 : -1) * (dw - W) * .35 * (p - .5) : 0;
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.drawImage(src, X + (W - dw) / 2 + ox, Y + (H - dh) / 2, dw, dh); x.restore();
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
function svItem(x, it, lt, layout) {
  const k = svIn(lt, it.a, it.b), acc = svAccent(); if (k <= 0) return;
  const posY = { top: 330, middle: SV_H / 2 - 120, bottom: layout.bottom }[it.pos || "bottom"];
  if (it.type === "pills") {
    const lines = String(it.text || "").split(/\n|\//).map(s => s.trim()).filter(Boolean).slice(0, 4); let y = posY - (it.pos === "bottom" ? lines.length * 92 : 0);
    lines.forEach((l, i) => { const ki = Math.min(ease(seg(lt, it.a + i * .22, it.a + i * .22 + .35)), 1 - ease(seg(lt, it.b - .3, it.b))); if (ki > 0) svPill(x, l, SV_W / 2, y, i === 0 ? CG.paper : acc, i === 0 ? CG.ink : CG.paper, 54, ki); y += 92; });
  } else if (it.type === "name") {
    const y = layout.name; x.globalAlpha = k; const h = svPill(x, it.name || "", SV_W / 2, y, acc, CG.paper, 44, k);
    if (it.role) { x.font = svF(600, 32); x.fillStyle = CG.paper; x.textAlign = "center"; x.direction = "rtl"; x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 8; x.fillText(it.role, SV_W / 2, y + h + 40); x.shadowBlur = 0; } x.globalAlpha = 1;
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
function svChrome(x, mainSeg) {
  cgLogo(x, 56, 96, 24, "dark");
  if (SV.section) { x.font = "700 24px Cairo"; x.direction = "rtl"; const w = x.measureText(SV.section).width + 30; x.strokeStyle = CG.paper; x.lineWidth = 2; cgRound(x, 56, 128, w, 38, 19); x.stroke(); x.fillStyle = CG.paper; x.textAlign = "center"; x.fillText(SV.section, 56 + w / 2, 155); }
  const ai = SV.media.some(m => m.ai), side = ai ? "صورة توضيحية مولّدة بالذكاء الاصطناعي" : SV.side;
  if (side) { x.save(); x.translate(34, SV_H / 2); x.rotate(-Math.PI / 2); x.font = `700 ${ai ? 26 : 22}px Cairo`; x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = ai ? CG.lav : "rgba(244,241,234,.75)"; x.fillText(side, 0, 8); x.restore(); }
  x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10);
}
function svWave(x, X, Y, W, H) {
  x.strokeStyle = "rgba(244,241,234,.55)"; x.lineWidth = 3; cgRound(x, X, Y, W, H, H / 2); x.stroke();
  const n = 46, data = new Uint8Array(SV.an ? SV.an.frequencyBinCount : 0); if (SV.an && SV.playing) SV.an.getByteFrequencyData(data);
  for (let i = 0; i < n; i++) { const v = SV.playing && data.length ? data[Math.floor(i / n * data.length * .6)] / 255 : .15 + .1 * Math.abs(Math.sin(i * 1.7)); const h = 6 + v * (H - 22);
    x.fillStyle = CG.paper; x.fillRect(X + 40 + i * ((W - 80) / n), Y + (H - h) / 2, 4, h); }
}
function svFrame(tOv) {
  const c = $("#svc"); if (!c) return; const x = c.getContext("2d"), t = tOv ?? SV.t, { m0, T } = svSegs(), s = svAt(t);
  x.fillStyle = CG.ink; x.fillRect(0, 0, SV_W, SV_H);
  const tm = $("#svtime"); if (tm) tm.textContent = `${fmtT(t)} / ${fmtT(T)}`;
  const ph = $("#svph"); if (ph && T) ph.style.right = `calc(70px + (100% - 70px) * ${(t / T).toFixed(4)})`;
  if (!s) { x.fillStyle = "#8A8C96"; x.font = "700 40px Cairo"; x.textAlign = "center"; x.direction = "rtl"; x.fillText("ارفع اللقطات من «الملفات»", SV_W / 2, SV_H / 2); svChrome(x); svDrawItems(x, t - m0); return; }
  if (s.k === "card") return veEndSV(x, t - s.a);
  if (s.k === "intro" || s.k === "outro") { svCover(x, s.v, 0, 0, SV_W, SV_H); x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10); return; }
  const lt = t - m0, p = s.d ? (t - s.a) / s.d : 0, src = s.m?.el, idx = SV.media.indexOf(s.m);
  if (SV.tpl === "talk") {
    if (src) svCover(x, src, 0, 0, SV_W, 1060);
    const g = x.createLinearGradient(0, 860, 0, 1060); g.addColorStop(0, "rgba(34,36,43,0)"); g.addColorStop(1, "#22242B"); x.fillStyle = g; x.fillRect(0, 860, SV_W, 200);
    x.fillStyle = "#22242B"; cgRound(x, 0, 1040, SV_W, SV_H - 1040, 40); x.fill(); svWave(x, 190, 1200, 700, 110);
    const sub = SV.items.filter(i => i.type === "sub").find(i => lt >= i.a && lt < i.b);
    if (sub) { x.globalAlpha = svIn(lt, sub.a, sub.b, .25); x.font = svF(900, 66); const ls = cgWrap(x, sub.text || "", SV_W - 180).slice(0, 3); x.fillStyle = CG.paper; x.textAlign = "center"; x.direction = "rtl"; ls.forEach((l, i) => { if (sub.key) { x.textAlign = "right"; const lw = x.measureText(l).width; cgRich(x, l, SV_W / 2 + lw / 2, 1460 + i * 92, sub.key, svAccent(), CG.paper); x.textAlign = "center"; } else x.fillText(l, SV_W / 2, 1460 + i * 92); }); x.globalAlpha = 1; }
    svChrome(x); svDrawItems(x, lt, { bottom: 1000, name: 820, sub: 1700, words: 1500 }); return;
  }
  if (src) svCover(x, src, 0, 0, SV_W, SV_H, p, s.m.kind === "image", idx % 2);
  // تعتيم
  let g = x.createLinearGradient(0, SV_H * .45, 0, SV_H); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(1, SV.tpl === "story" ? "rgba(10,10,14,.92)" : "rgba(20,21,26,.7)"); x.fillStyle = g; x.fillRect(0, SV_H * .45, SV_W, SV_H * .55);
  g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, "rgba(20,21,26,.55)"); g.addColorStop(1, "rgba(20,21,26,0)"); x.fillStyle = g; x.fillRect(0, 0, SV_W, 300);
  svChrome(x); svDrawItems(x, lt, { bottom: 1480, name: 1240, sub: 1640, words: 1420 });
}
function svDrawItems(x, lt, layout = { bottom: 1480, name: 1240, sub: 1640, words: 1420 }) { SV.items.slice().sort((a, b) => SV_LANE[a.type] - SV_LANE[b.type]).forEach(it => { if (lt >= it.a && lt < it.b) svItem(x, it, lt, layout); }); }
function veEndSV(x, t) { x.fillStyle = CG.ink; x.fillRect(0, 0, SV_W, SV_H); const k = ease(seg(t, 0, .5)); x.globalAlpha = k; cgMark(x, SV_W / 2 - 100, 640, 200); x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = CG.paper; x.font = `700 84px ${CG_SERIF}`; x.fillText("Cairo Globe", SV_W / 2, 960);
  x.direction = "rtl"; x.font = "700 42px Cairo"; x.fillStyle = CG.muted; x.fillText("صوت لمصر، وعين على العالم", SV_W / 2, 1040); x.fillStyle = svAccent(); x.font = "900 48px Cairo"; x.direction = "ltr"; x.fillText("cairoglobe.com", SV_W / 2, 1130); x.globalAlpha = 1; x.fillStyle = svAccent(); x.fillRect(0, SV_H - 10, SV_W, 10); }

/* ---------- الشريط الزمني ---------- */
function svTimeline() {
  const el = $("#svtl"); if (!el) return; const { L, T, m0, D } = svSegs(), TT = Math.max(T, 1), pct = v => (v / TT * 100).toFixed(3) + "%";
  const lanes = ["العناوين", "الأسماء", "الكلام", "الملصق"];
  el.innerHTML = `<div class="svruler" onclick="svClickT(event)">${Array.from({ length: Math.floor(TT) + 1 }, (_, i) => i % 2 ? "" : `<span style="right:${pct(i)}">${fmtT(i)}</span>`).join("")}</div>
   <div class="svlane svmedia"><em>اللقطات</em>${L.map(s => `<div class="svb ${s.k}" style="right:${pct(s.a)};width:${pct(s.d)}">${s.k === "intro" ? "مقدمة" : s.k === "outro" ? "نهاية" : s.k === "card" ? "كارت" : esc((s.m?.name || "—").slice(0, 18))}</div>`).join("")}</div>
   ${lanes.map((n, li) => `<div class="svlane" data-lane="${li}"><em>${n}</em>${SV.items.filter(it => SV_LANE[it.type] === li).map(it => `<div class="svb it ${SV.sel === it.id ? "sel" : ""}" data-id="${it.id}" style="right:${pct(m0 + Math.min(it.a, D))};width:${pct(Math.max(.2, Math.min(it.b, D) - Math.min(it.a, D)))};background:${SV_COLORS[it.type]}" title="${SV_TYPES[it.type]}">${esc((it.text || it.name || "").split("\n")[0].slice(0, 26))}<i class="svh"></i></div>`).join("")}</div>`).join("")}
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
  const body = { pills: f("text", "سطور العنوان (كل سطر كبسولة — الأول أبيض والباقي ملوّن)", "textarea"), name: f("name", "اسم الضيف") + f("role", "صفته"),
    sub: f("text", SV.tpl === "talk" ? "الجملة في اللوحة" : "الترجمة / الجملة", "textarea") + (SV.tpl === "talk" ? f("key", "كلمة ملونة (اختياري)") : ""),
    words: f("text", "الجملة (بتظهر كلمة كلمة)", "textarea") + f("key", "كلمة ملونة"), text: f("text", "النص", "textarea") + f("key", "كلمة ملونة"), sticker: f("text", "السطر الصغير") + f("handle", "السطر الكبير (الحساب أو الموقع)") }[it.type];
  el.innerHTML = `<div class="sved"><b style="color:${SV_COLORS[it.type]}">${SV_TYPES[it.type]}</b>${body}
   <div class="filters">${f("a", "يبدأ (ثانية)", "input", 'type="number" step="0.1" min="0"')}${f("b", "ينتهي (ثانية)", "input", 'type="number" step="0.1" min="0"')}${pos}</div>
   <div class="filters"><button class="btn ghost" onclick="svDup()">نسخة</button><button class="btn ghost" onclick="svRemove()">حذف</button><button class="btn ghost" onclick="SV.sel=null;svTimeline();svEditor()">تم</button></div></div>`;
  el.querySelectorAll("[data-k]").forEach(inp => inp.addEventListener("input", () => { const k = inp.dataset.k; it[k] = (k === "a" || k === "b") ? Math.max(0, +inp.value) : inp.value; if (it.b <= it.a) it.b = it.a + .5; svTimeline(); }));
}
window.svAddItem = () => { const type = $("#svaddt").value, { m0 } = svSegs(), a = +Math.max(0, SV.t - m0).toFixed(1);
  const base = { pills: { text: "سطر أول\nسطر تاني", pos: "bottom" }, name: { name: "اسم الضيف", role: "صفته" }, sub: { text: "اكتب الجملة" }, words: { text: "اكتب الجملة", key: "" }, text: { text: "اكتب النص", key: "", pos: "middle" }, sticker: { text: "الخبر كامل على", handle: "cairoglobe.com" } }[type];
  const it = { id: svId(), type, a, b: a + 3, ...base }; SV.items.push(it); SV.sel = it.id; svTimeline(); svEditor(); };
window.svDup = () => { const it = SV.items.find(i => i.id === SV.sel); if (!it) return; const c = { ...it, id: svId(), a: it.b, b: it.b + (it.b - it.a) }; SV.items.push(c); SV.sel = c.id; svTimeline(); svEditor(); };
window.svRemove = () => { SV.items = SV.items.filter(i => i.id !== SV.sel); SV.sel = null; svTimeline(); svEditor(); };

/* ---------- التشغيل والتصدير ---------- */
function svSync(t, play) {
  const s = svAt(t), want = s?.k === "intro" || s?.k === "outro" ? s.v : s?.m?.kind === "video" ? s.m.el : null, lt = s ? t - s.a : 0;
  [...SV.media.filter(m => m.kind === "video").map(m => m.el), SV.intro?.el, SV.outro?.el].filter(Boolean).forEach(v => { if (v !== want && !v.paused) v.pause(); });
  if (want) { if (Math.abs(want.currentTime - lt) > (play ? .3 : .04)) want.currentTime = Math.min(lt, want.duration - .05); if (play && want.paused) want.play().catch(() => { }); if (!play && !want.paused) want.pause(); }
  const n = SV.narr?.el, { m0, D } = svSegs(), nt = t - m0;
  if (n) { if (play && nt >= 0 && nt < n.duration && nt < D) { if (Math.abs(n.currentTime - nt) > .3) n.currentTime = nt; if (n.paused) n.play().catch(() => { }); } else if (!n.paused) n.pause(); }
}
window.svSeek = (t, quiet) => { if (SV.playing) svStop(); SV.t = Math.max(0, t); svSync(SV.t, false); const s = svAt(SV.t); if (s?.m?.kind === "video" || s?.v) { const v = s.v || s.m.el; v.onseeked = () => { v.onseeked = null; svFrame(); }; } svFrame(); };
window.svStop = () => { SV.playing = false; cancelAnimationFrame(SV.raf); [...SV.media.map(m => m.el), SV.narr?.el, SV.intro?.el, SV.outro?.el].forEach(v => v && v.pause && v.pause()); };
function svRun() {
  return new Promise(async res => {
    if (!SV.media.length) { toast("ارفع لقطة أو صورة الأول"); return res(false); }
    await svAudio(); const { T } = svSegs(); SV.playing = true; const t0 = SV.actx.currentTime - (SV.t >= T - .05 ? 0 : SV.t); if (SV.t >= T - .05) SV.t = 0;
    const loop = () => { if (!SV.playing) return res(false); SV.t = SV.actx.currentTime - t0; if (SV.t >= T) { SV.t = T - .01; svFrame(); svStop(); return res(true); } svSync(SV.t, true); svFrame(); SV.raf = requestAnimationFrame(loop); };
    SV.raf = requestAnimationFrame(loop);
  });
}
window.svPlay = () => { if (SV.playing) return; svRun(); };
window.svExport = async () => {
  if (!SV.media.length) return toast("ارفع لقطة أو صورة الأول"); const c = $("#svc"), b = $("#svrec");
  try { await svAudio(); SV.t = 0; svSync(0, false); const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...SV.dest.stream.getAudioTracks()]);
    const { rec, chunks, mime } = recorderFor(stream, true); b.disabled = true; b.textContent = "بيصدّر… سيب الصفحة مفتوحة";
    rec.onstop = () => { const ext = mime.includes("mp4") ? "mp4" : "webm", a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(chunks, { type: mime.split(";")[0] })); a.download = `cairo-globe-${SV.tpl}-${Date.now()}.${ext}`; a.click(); b.disabled = false; b.textContent = "صدّر الفيديو"; toast(`نزل الفيديو (${ext.toUpperCase()})`); };
    rec.start(); const ok = await svRun(); setTimeout(() => rec.stop(), 300); if (!ok) toast("اتوقف قبل ما يخلص");
  } catch (e) { b.disabled = false; b.textContent = "صدّر الفيديو"; toast(e.message); }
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
    let off = 0; if (f !== SV.narr?.file) { for (const m of SV.media) { if (m.file === f) break; off += svMediaDur(m); } } arr.forEach(x => { x.start = +x.start + off; x.end = +x.end + off; });
    svFromLines(arr); toast(`${arr.length} سطر — راجعهم على الشريط`);
  } catch (e) { toast("التفريغ: " + e.message); } b.disabled = false; b.textContent = "تفريغ الكلام تلقائيًا ← عناصر (Gemini)";
};
window.svSrt = inp => { const f = inp.files[0]; if (!f) return; f.text().then(txt => { const arr = [];
  txt.replace(/\r/g, "").split(/\n\s*\n/).forEach(bk => { const m = bk.match(/([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/); if (m) arr.push({ start: tsec(m[1]), end: tsec(m[2]), text: m[3].replace(/<[^>]+>/g, "").replace(/\n/g, " ").trim() }); });
  if (!arr.length) return toast("الملف مش SRT/VTT"); svFromLines(arr); toast(`${arr.length} سطر`); }); };
