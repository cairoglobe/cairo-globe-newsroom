/* CAIRO GLOBE — محرّك رسم التصميمات (Canvas)
   كل قوالب الهوية: البنرات، المواجهة، الإنفو، الريلز، «على بُعد». الشعار والتذييل ثابتان في كل تصميم. */
"use strict";
const CG = {
  ink: "#14151A", ink2: "#22242B", paper: "#F4F1EA", orange: "#FF4D2E", teal: "#11A89B", lav: "#A99BFF",
  orangeD: "#C7361C", tealD: "#0B7A70", lavD: "#5B45D6", muted: "#B8B4AA", mutedP: "#5B5A60", slot: "#2A2C33"
};
const CG_ACC = { orange: [CG.orange, CG.orangeD, "عاجل وأزمات"], teal: [CG.teal, CG.tealD, "إنجاز وعلوم"], lav: [CG.lav, CG.lavD, "تحليل وشرح"] };
let CG_D = {};  // بيانات التصميم الحالي: أحجام الخطوط، أماكن السحب، تكبير الصورة
const FS = k => ((CG_D._fs && CG_D._fs[k]) || 100) / 100;
const CG_PHOTOS = []; let CG_IMGS = [];   // أماكن الصور على البنر (للسحب والتكبير)
const CG_HIT = [];  // أماكن العناصر القابلة للسحب (للماوس)
let CG_ACT = 0;  // جوه عنصر بيتحرك بطريقته (cgAt / cgPara)
function cgAt(c, k, fn) { const o = (CG_D._off && CG_D._off[k]) || [0, 0]; c.save(); c.translate(o[0], o[1]); CG_ACT++; const pk = c._cgk; c._cgk = k; try { return fn(); } finally { CG_ACT--; c._cgk = pk; c.restore(); } }
/* سحب أي نص في أي قالب: نعرف النص ده تبع أنهي خانة (العنوان، الاسم، المنصب…) ونحرّكه */
const CG_DRAG_F = ["title", "quote", "quoteB", "quoteC", "name", "nameB", "nameC", "role", "date", "deck", "tag", "source", "sentence", "kicker", "why", "city", "place", "number", "unit", "dur", "km"];
function cgDragWrap(c, d) {
  if (c._cgw) return; c._cgw = 1; const orig = c.fillText.bind(c), norm = t => String(t || "").replace(/[«»"“”:]/g, "").trim();
  c.fillText = function (t, x, y, ...r) {
    const st = c._cgst; if (!st) return orig(t, x, y, ...r);
    const rec = (f, o, px0) => { const w = c.measureText(t).width, px = +(/(\d+)px/.exec(c.font) || [0, 30])[1], al = c.textAlign, dir = c.direction;
      const x0 = al === "center" ? x - w / 2 : (al === "right" || (al === "start" && dir === "rtl") || (al === "end" && dir !== "rtl")) ? x - w : x;
      const m = c.getTransform(), bx = x0 + o[0] + m.e, by = y + o[1] - px + m.f, b = st.box[f] || (st.box[f] = [1e9, 1e9, -1e9, -1e9]);
      b[0] = Math.min(b[0], bx); b[1] = Math.min(b[1], by); b[2] = Math.max(b[2], bx + w); b[3] = Math.max(b[3], by + px * 1.25); };
    c._tk = null; if (CG_ACT) { c._tk = c._cgk || null; if (c._cgk) rec(c._cgk, [0, 0]); return orig(t, x, y, ...r); }
    const n = norm(t); let f = null;
    if (n) { const has = k => { const v = st.d[k]; return v && typeof v === "string" && norm(v).includes(n); }; f = st.last && has(st.last) ? st.last : CG_DRAG_F.find(has) || null; }
    if (!f) return orig(t, x, y, ...r);
    st.last = c._tk = f; const o = (st.d._off && st.d._off[f]) || [0, 0]; orig(t, x + o[0], y + o[1], ...r); rec(f, o);
  };
}
const CG_SERIF = "'Libre Baskerville', Georgia, 'Times New Roman', serif";

const CG_FAMS = { "": "Cairo (الأساسي)", "CGTajawal": "Tajawal", "CGChanga": "Changa", "CGMessiri": "El Messiri", "CGReem": "Reem Kufi", "CGAmiri": "Amiri" };
let CG_FAM_LOADED = false;
async function cgFamLoad() { if (CG_FAM_LOADED) return; CG_FAM_LOADED = true;
  const F = [["CGTajawal", "ed-tajawal-arabic-400-normal.woff2", "400"], ["CGTajawal", "ed-tajawal-arabic-700-normal.woff2", "700"], ["CGTajawal", "ed-tajawal-arabic-900-normal.woff2", "800 900"],
    ["CGChanga", "ed-changa-arabic-wght-normal.woff2", "200 800"], ["CGMessiri", "ed-el-messiri-arabic-wght-normal.woff2", "400 700"], ["CGReem", "ed-reem-kufi-arabic-wght-normal.woff2", "400 700"],
    ["CGAmiri", "ed-amiri-arabic-400-normal.woff2", "400"], ["CGAmiri", "ed-amiri-arabic-700-normal.woff2", "700 900"]];
  await Promise.all(F.map(async ([n, u, w]) => { try { const f = new FontFace(n, `url(${u})`, { weight: w }); await f.load(); document.fonts.add(f); } catch { } })); }
/* نوع الخط لأي قالب: بنبدّل Cairo بالخط المختار على اللوحة دي بس */
function cgFamWrap(c) {
  if (c._cgf) return; c._cgf = 1; const P = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "font");
  Object.defineProperty(c, "font", { configurable: true, get() { return P.get.call(this); }, set(v) { const f = c._fam; P.set.call(this, f ? String(v).replace(/\bCairo\b/, f + ", Cairo") : v); } });
}
async function cgFonts() {
  try { await Promise.all(["900 60px Cairo", "800 60px Cairo", "700 40px Cairo", "600 30px Cairo", "700 40px 'Libre Baskerville'"].map(f => document.fonts.load(f))); } catch { }
}
function cgWrap(ctx, text, maxW) {
  const out = [];
  String(text || "").split("\n").forEach(par => {
    let line = "";
    par.split(/[ \t\n]+/).filter(Boolean).forEach(w => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
    if (line) out.push(line);
  });
  return out;
}
// يلوّن كلمات العبارة المفتاحية أينما وقعت (حتى لو انقسمت على سطرين)
function cgRich(ctx, line, xRight, y, key, accent, base) {
  const kw = new Set(String(key || "").replace(/[«»"]/g, "").split(/[\s،,]+/).filter(w => w.length > 1));
  ctx.direction = "rtl"; ctx.textAlign = "right"; let x = xRight; const sp = ctx.measureText(" ").width;
  line.split(" ").forEach(w => { const bare = w.replace(/[.,،:؛«»"()]/g, ""); ctx.fillStyle = kw.has(bare) || kw.has(w) ? accent : base; ctx.fillText(w, x, y); x -= ctx.measureText(w).width + sp; });
}
// يكتب فقرة ملتفة ويعيد y الجديد؛ يصغّر الخط حتى تدخل في maxLines
function cgPara(ctx, text, { x, y, w, size, weight = 800, lh = 1.35, maxLines = 4, key = "", accent = CG.orange, color = CG.paper, min = 26, align = "right", k = "" }) {
  if (k) { size = Math.round(size * FS(k)); min = Math.round(min * FS(k)); const o = (CG_D._off && CG_D._off[k]) || [0, 0]; if (o[0] || o[1]) { ctx.save(); ctx.translate(o[0], o[1]); CG_ACT++; let r; try { r = cgPara(ctx, text, { x, y, w, size, weight, lh, maxLines, key, accent, color, min, align }); } finally { CG_ACT--; } ctx.restore(); CG_HIT.push({ k, x: x + o[0], y: y + o[1], w, h: r - y }); return r + o[1]; } }
  let fs = size, lines;
  for (; fs >= min; fs -= 2) { ctx.font = `${weight} ${fs}px Cairo`; lines = cgWrap(ctx, text, w); if (lines.length <= maxLines) break; }
  lines = lines.slice(0, maxLines); const y0 = y; if (k) CG_ACT++;
  lines.forEach(l => {
    y += fs * lh;
    if (align === "center") { ctx.textAlign = "center"; ctx.direction = "rtl"; const lw = ctx.measureText(l).width; cgRich(ctx, l, x + w / 2 + lw / 2, y, key, accent, color); }
    else cgRich(ctx, l, x + w, y, key, accent, color);
  });
  if (k) CG_ACT--; const out = y + fs * (lh - 1) * 0.6; if (k) CG_HIT.push({ k, x, y: y0, w, h: out - y0 }); return out;
}
function cgRound(c, x, y, w, h, r) {
  const R = typeof r === "number" ? [r, r, r, r] : r; // [tl,tr,br,bl]
  c.beginPath(); c.moveTo(x + R[0], y); c.lineTo(x + w - R[1], y); c.quadraticCurveTo(x + w, y, x + w, y + R[1]);
  c.lineTo(x + w, y + h - R[2]); c.quadraticCurveTo(x + w, y + h, x + w - R[2], y + h); c.lineTo(x + R[3], y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - R[3]); c.lineTo(x, y + R[0]); c.quadraticCurveTo(x, y, x + R[0], y); c.closePath();
}
// صورة تملأ الصندوق كاملًا (بلا شرائط) مع موضع رأسي
function cgPhoto(c, img, x, y, w, h, pos = 0.25, label = "اسحب صورة صحفية حقيقية", radius = 0) {
  c.save(); if (radius) { cgRound(c, x, y, w, h, radius); c.clip(); } else { c.beginPath(); c.rect(x, y, w, h); c.clip(); }
  if (img) {
    const pi = CG_IMGS.indexOf(img), o = (CG_D._ph && CG_D._ph[pi]) || {}; pos = o.y ?? pos; const zz = o.z ?? (CG_D._zoom || 1), px = o.x ?? (CG_D._px == null ? 0.5 : CG_D._px);
    let sc = Math.max(w / img.width, h / img.height) * zz; const dw = img.width * sc, dh = img.height * sc; if (pi >= 0) CG_PHOTOS.push({ i: pi, box: [x, y, w, h], sl: [dw - w, dh - h], v: { x: px, y: pos, z: zz } });
    c.drawImage(img, x - (dw - w) * px, y - (dh - h) * pos, dw, dh);
  } else {
    c.fillStyle = CG.slot; c.fillRect(x, y, w, h); c.fillStyle = "#8A8C96"; c.font = "600 28px Cairo"; c.textAlign = "center"; c.direction = "rtl"; c.fillText(label, x + w / 2, y + h / 2);
  }
  c.restore();
}
function cgFade(c, y0, y1, color = CG.ink, W = 1080) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(1, color); c.fillStyle = g; c.fillRect(0, y0, W, y1 - y0 + 1); }
function cgTag(c, text, xRight, y, bg, fg = CG.ink, size = 28, r = 14) {
  if (!text) return 0; c.font = `800 ${size}px Cairo`; c.direction = "rtl"; c.textAlign = "right";
  const w = c.measureText(text).width + size * 1.4, h = size * 1.75; c.fillStyle = bg; cgRound(c, xRight - w, y, w, h, r); c.fill();
  c.fillStyle = fg; c.fillText(text, xRight - size * 0.7, y + h * 0.68); return w;
}
// الشعار: حرف C سميك + نقطة برتقالي + Cairo Globe + كايرو جلوب
function cgMark(c, x, y, s, fg = CG.paper, dot = CG.orange) {
  const k = s / 40; c.save(); c.translate(x, y); c.scale(k, k);
  c.strokeStyle = fg; c.lineWidth = 7; c.beginPath(); c.arc(20, 20, 14, -Math.PI / 4, Math.PI / 4, true); c.stroke();
  c.fillStyle = dot; c.beginPath(); c.arc(20, 20, 5, 0, Math.PI * 2); c.fill(); c.restore();
}
function cgLogo(c, xLeft, yMid, size = 26, tone = "dark") {
  const fg = tone === "dark" ? CG.paper : CG.ink, dot = tone === "orange" ? CG.ink : CG.orange;
  const m = Math.round(size * 1.25); cgMark(c, xLeft, yMid - m / 2, m, fg, dot);
  let x = xLeft + m + size * 0.4; c.direction = "ltr"; c.textAlign = "left"; c.fillStyle = fg;
  c.font = `700 ${size}px ${CG_SERIF}`; c.fillText("Cairo Globe", x, yMid + size * 0.36); x += c.measureText("Cairo Globe").width + size * 0.4;
  c.globalAlpha = .55; c.fillRect(x, yMid - size * 0.52, 2, size * 1.05); c.globalAlpha = 1; x += size * 0.4;
  c.font = `700 ${Math.round(size * 0.8)}px Cairo`; c.fillText("كايرو جلوب", x, yMid + size * 0.3);
  return x + c.measureText("كايرو جلوب").width - xLeft;
}
// التذييل الثابت: المصدر + cairoglobe.com يمينًا، الشعار يسارًا، والشريط البرتقالي
function cgFooter(c, W, H, { source = "", tone = "dark", pad = 64, bottom = 40, strip = true, stripColor = CG.orange } = {}) {
  const muted = tone === "dark" ? CG.muted : tone === "orange" ? CG.ink : CG.mutedP, site = tone === "dark" ? CG.paper : CG.ink;
  const yb = H - bottom - 14;
  c.direction = "rtl"; c.textAlign = "right";
  c.font = `600 ${Math.round(24 * FS("source"))}px Cairo`; c.fillStyle = muted; if (source) cgAt(c, "source", () => { const t = source.startsWith("المصدر") || source.startsWith("المصادر") ? source : "المصدر: " + source; c.fillText(t, W - pad, yb - 30); const o = (CG_D._off && CG_D._off.source) || [0, 0]; const tw = c.measureText(t).width; CG_HIT.push({ k: "source", x: W - pad - tw + o[0], y: yb - 30 - 28 + o[1], w: tw, h: 36 }); });
  c.direction = "ltr"; c.textAlign = "right"; c.font = "800 22px Cairo"; c.fillStyle = site; c.fillText("cairoglobe.com", W - pad, yb);
  cgLogo(c, pad, yb - 16, 26, tone);
  if (strip) { c.fillStyle = stripColor; c.fillRect(0, H - 14, W, 14); }
}
// مقياس التحقق: عدد المصادر المستقلة
function cgVerify(c, xLeft, y, v, tone = "dark") {
  if (!v || !v.on) return;
  const n = Math.max(0, Math.min(3, v.n || 0)), lbl = v.label || (n >= 3 ? "مؤكد" : n === 2 ? "مؤكد جزئيًا" : "لم يتأكد بعد");
  const txt = `${v.n || 0} ${v.n === 1 ? "مصدر" : "مصادر"} · ${lbl}`; c.font = "800 22px Cairo"; const w = c.measureText(txt).width + 120;
  c.fillStyle = tone === "dark" ? "rgba(20,21,26,.82)" : "rgba(244,241,234,.92)"; cgRound(c, xLeft, y, w, 44, 22); c.fill();
  for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? (n >= 3 ? CG.teal : CG.orange) : (tone === "dark" ? "#4A4D57" : "#CFC9BC"); c.beginPath(); c.arc(xLeft + 24 + i * 22, y + 22, 7, 0, 7); c.fill(); }
  c.fillStyle = tone === "dark" ? CG.paper : CG.ink; c.direction = "rtl"; c.textAlign = "right"; c.fillText(txt, xLeft + w - 16, y + 30);
}
// «الخبر الحي»: ختم التحديث
function cgLive(c, W, y, live) {
  if (!live || !live.on) return 0;
  const t = `تحديث ${live.n || 1} · ${live.time || ""}`; c.font = "900 24px Cairo"; const w = c.measureText(t).width + 70;
  c.fillStyle = CG.orange; cgRound(c, 64, y, w, 46, 23); c.fill(); c.fillStyle = CG.ink; c.beginPath(); c.arc(64 + 24, y + 23, 7, 0, 7); c.fill();
  c.direction = "rtl"; c.textAlign = "right"; c.fillText(t, 64 + w - 16, y + 32); return w;
}

/* ------------------------------------------------ القوالب
   كل قالب: الاسم، المجموعة، المقاس، الحقول (للتحرير وGemini)، دالة الرسم */
const F = {
  tag: ["الوسم (مصر، العالم، اقتصاد…)", "text"], title: ["العنوان (8–14 كلمة)", "text"], key: ["العبارة الملوّنة (لا تزيد عن 4 كلمات وموجودة في العنوان)", "text"],
  deck: ["سطر شارح (لماذا يهم القارئ العربي)", "text"], points: ["النقاط (كل نقطة في سطر، حتى 8)", "list"], number: ["الرقم", "text"], unit: ["الوحدة", "text"],
  sentence: ["جملة تشرح الرقم (أو: الرد على الرد في الحوار)", "text"], name: ["الاسم", "text"], role: ["المنصب/الصفة", "text"], quote: ["الاقتباس كما قيل حرفيًا", "text"],
  date: ["التاريخ", "text"], nameB: ["اسم الطرف الثاني", "text"], roleB: ["صفة الطرف الثاني", "text"], quoteB: ["كلام الطرف الثاني حرفيًا", "text"],
  events: ["الأحداث (كل سطر: التاريخ | الحدث)", "list"], place: ["المكان (لجنة/برنامج/مؤتمر)", "text"], city: ["المدينة، الدولة", "text"],
  km: ["المسافة من القاهرة بالكيلومتر", "text"], tz: ["فرق الساعة عن القاهرة", "text"], why: ["ليه يهمك في مصر؟ (سطرين)", "text"], kicker: ["الكيكر (كلمة أو اثنتان)", "text"],
  dur: ["مدة الفيديو", "text"], source: ["المصدر", "text"],
  nameC: ["اسم الشخص التالت", "text"], quoteC: ["كلام الشخص التالت حرفيًا", "text"], soon: ["اكتب «نعم» لإضافة «انتظرونا قريبًا»", "text"]
};
const TPL = {};
function tpl(id, o) { const draw = o.draw; TPL[id] = { id, ...o, draw(c, d, I, a) { const outer = !c._cgst; CG_D = d || {}; if (outer) { CG_PHOTOS.length = 0; CG_IMGS = I || []; CG_HIT.length = 0; CG_ACT = 0; cgDragWrap(c, d); cgFamWrap(c); c._fam = (d && d._fam) || ""; c._cgst = { d: d || {}, box: {}, last: null }; }
  try { return draw.call(this, c, d || {}, I || [], a || CG_ACC.orange); } finally { if (outer) { const st = c._cgst; c._cgst = null; Object.entries(st.box).forEach(([k, b]) => { if (b[2] > b[0] && !CG_HIT.some(h => h.k === k)) CG_HIT.push({ k, x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] }); }); } } } }; }
const R0 = W => W - 64;

tpl("news", { name: "البنر الإخباري — بطاقة منحنية", group: "بنرات", size: [1080, 1350], fields: ["tag", "title", "key", "deck", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 780, d._pos);
    cgTag(c, d.tag, R0(W), 48, a[0]); cgMark(c, 52, 44, 60); c.fillStyle = CG.ink; cgRound(c, 0, 620, W, 730, [0, 72, 0, 0]); c.fill();
    let y = cgPara(c, d.title, { x: 64, y: 650, w: W - 128, size: 76, maxLines: 3, key: d.key, accent: a[0] }); c.fillStyle = a[0]; c.fillRect(R0(W) - 120, y + 10, 120, 6);
    cgPara(c, d.deck, { x: 64, y: y + 30, w: W - 128, size: 36, weight: 600, lh: 1.55, maxLines: 2, color: CG.muted }); cgFooter(c, W, H, { source: d.source }); } });
tpl("breaking", { name: "كارت العاجل — مساحة منحنية", group: "بنرات", size: [1080, 1350], fields: ["title", "key", "source"], photos: 1,
  draw(c, d, I) { const W = 1080, H = 1350, bg = d._curve || CG.teal, dark = bg === CG.ink; c.fillStyle = bg; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 640, d._pos);
    c.fillStyle = bg; cgRound(c, 0, 560, W, 790, [0, 96, 0, 0]); c.fill(); const fg = dark ? CG.paper : CG.ink;
    cgAt(c, "tag", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `900 ${Math.round(92 * FS("tag"))}px Cairo`; c.fillStyle = dark ? CG.orange : CG.ink; c.fillText("عاجل", R0(W) - 50, 720);
      c.fillStyle = dark ? CG.paper : CG.orange; c.beginPath(); c.arc(R0(W) - 13, 690, 13, 0, 7); c.fill(); });
    cgPara(c, d.title, { x: 64, y: 740, w: W - 128, size: 64, weight: 800, maxLines: 5, color: fg, key: d.key, accent: dark ? CG.orange : CG.paper, k: "title" });
    cgFooter(c, W, H, { source: d.source, tone: dark ? "dark" : "light", stripColor: CG.orange }); } });
tpl("statement", { name: "تصريح بنقاط — قال فلان (الجزيرة)", group: "بنرات", size: [1080, 1350], fields: ["name", "role", "points", "date", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 560, d._pos);
    c.fillStyle = CG.paper; cgRound(c, 0, 470, W, 880, [0, 72, 0, 0]); c.fill(); let y;
    if (d._headline) { y = cgPara(c, d.title, { x: 64, y: 520, w: W - 128, size: 60, weight: 900, lh: 1.32, maxLines: 4, color: CG.ink, key: d.key, accent: CG.orange, k: "title" }); c.fillStyle = a[1]; c.fillRect(R0(W) - 120, y + 8, 120, 6); y += 40; }
    else { cgAt(c, "name", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `800 ${Math.round(60 * FS("name"))}px Cairo`; c.fillStyle = CG.ink; c.fillText(d.name || "", R0(W), 590);
      const nw = Math.min(c.measureText(d.name || "").width, W - 128); c.fillStyle = a[1]; c.fillRect(R0(W) - nw, 610, nw, 6);
      c.font = `700 ${Math.round(34 * FS("role"))}px Cairo`; c.fillStyle = CG.mutedP; c.fillText(d.role ? d.role + ":" : "", R0(W), 665); }); y = 700; }
    (d.points || []).slice(0, 4).forEach(p => { c.fillStyle = a[1]; c.beginPath(); c.arc(R0(W) - 7, y + 30, 7, 0, 7); c.fill(); y = cgPara(c, p, { x: 64, y, w: W - 128 - 36, size: 36, weight: 600, lh: 1.55, maxLines: 2, color: CG.ink }) + 20; });
    cgFooter(c, W, H, { source: [d.source, d.date].filter(Boolean).join(" — "), tone: "light" }); } });
tpl("statement2", { name: "تصريح بنقاط — عنوان على طول (بدون اسم)", group: "بنرات", size: [1080, 1350], fields: ["title", "key", "points", "date", "source"], photos: 1,
  draw(c, d, I, a) { return TPL.statement.draw(c, { ...d, _headline: true }, I, a); } });
tpl("boxed", { name: "عنوان في مربعات (DW)", group: "بنرات", size: [1080, 1350], fields: ["tag", "title", "key", "deck", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 660, d._pos); cgTag(c, d.tag, R0(W), 64, a[0]);
    const fs = Math.round(60 * FS("title")); c.font = `900 ${fs}px Cairo`; const lines = cgWrap(c, d.title, W - 200).slice(0, 3), bh = Math.round(fs * 1.45);
    let y = cgAt(c, "title", () => { let yy = 620; lines.forEach(l => { const w = c.measureText(l).width + 48; c.fillStyle = CG.paper; c.fillRect(R0(W) - w, yy, w, bh); c.font = `900 ${fs}px Cairo`; cgRich(c, l, R0(W) - 24, yy + bh * 0.71, d.key, a[0] === CG.orange ? CG.orange : a[1], CG.ink); yy += bh + 8; }); return yy; });
    cgPara(c, d.deck, { x: 64, y: y + 60, w: W - 128, size: 36, weight: 600, lh: 1.6, maxLines: 4, color: CG.muted, k: "deck" }); cgFooter(c, W, H, { source: d.source }); } });
tpl("spokes", { name: "خبر على لسان متحدث (شكل مجلس الوزراء)", group: "بنرات", size: [1080, 1350], fields: ["title", "key", "name", "role", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 720, d._pos); cgFade(c, 460, 740); cgMark(c, 64, 56, 56);
    let y = cgPara(c, d.title, { x: 80, y: 690, w: W - 160, size: 50, lh: 1.5, maxLines: 5, key: d.key, accent: a[0], align: "center" });
    c.fillStyle = a[0]; c.fillRect(W / 2 - 45, y + 14, 90, 6); c.textAlign = "center"; c.direction = "rtl"; c.font = "900 44px Cairo"; c.fillStyle = CG.paper; c.fillText(d.name || "", W / 2, y + 90);
    c.font = "700 30px Cairo"; c.fillStyle = a[0]; c.fillText(d.role || "", W / 2, y + 140); cgFooter(c, W, H, { source: d.source }); } });
tpl("paper", { name: "بإطار ورقي (USA Today)", group: "بنرات", size: [1080, 1350], fields: ["tag", "title", "key", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350, bg = d._bg || CG.ink, light = bg === CG.paper, onOr = bg === CG.orange; c.fillStyle = bg; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 64, 72, W - 128, 760, d._pos);
    if (d.tag) { c.font = "800 28px Cairo"; const tw = c.measureText(d.tag).width + 44; c.fillStyle = onOr ? CG.ink : a[0]; cgRound(c, R0(W) - tw, 72, tw, 50, [0, 0, 0, 14]); c.fill(); c.fillStyle = onOr ? CG.paper : CG.ink; c.direction = "rtl"; c.textAlign = "right"; c.fillText(d.tag, R0(W) - 22, 107); }
    cgPara(c, d.title, { x: 64, y: 850, w: W - 128, size: 72, weight: 900, lh: 1.3, maxLines: 3, key: d.key, accent: onOr ? CG.ink : light ? a[1] : CG.orange, color: light ? CG.ink : CG.paper, k: "title" });
    cgFooter(c, W, H, { source: d.source, tone: light ? "light" : onOr ? "orange" : "dark", stripColor: onOr ? CG.ink : CG.orange }); } });
tpl("quotephoto", { name: "تصريح فوق الصورة (DW)", group: "بنرات", size: [1080, 1350], fields: ["quote", "key", "name", "role", "date", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350, NAVY = "rgba(36,52,86,.92)"; cgPhoto(c, I[0], 0, 0, W, H, d._pos); cgMark(c, 52, 44, 60);
    c.font = `800 ${Math.round(50 * FS("title"))}px Cairo`; const ql = cgWrap(c, `«${d.quote || ""}»`, W - 208).slice(0, 5), boxH = ql.length * Math.round(50 * FS("title") * 1.45) + 230, top = H - 150 - boxH;
    cgFade(c, top - 200, top + 40, "rgba(20,21,26,.55)");
    cgAt(c, "title", () => { c.fillStyle = NAVY; cgRound(c, 40, top, W - 80, boxH, 28); c.fill(); c.fillStyle = a[0]; c.fillRect(W - 40 - 10, top + 40, 10, boxH - 80);
      c.font = `700 130px ${CG_SERIF}`; c.fillStyle = a[0]; c.direction = "ltr"; c.textAlign = "left"; c.fillText("“", 70, top + 110);
      let y = cgPara(c, `«${d.quote || ""}»`, { x: 104, y: top + 20, w: W - 208, size: Math.round(50 * FS("title")), lh: 1.45, maxLines: 5, key: d.key, accent: CG.orange });
      c.direction = "rtl"; c.textAlign = "right"; c.font = `800 ${Math.round(34 * FS("name"))}px Cairo`; c.fillStyle = CG.paper; c.fillText(d.name || "", W - 104, y + 50); c.font = `600 ${Math.round(26 * FS("role"))}px Cairo`; c.fillStyle = "#C9D2E6"; c.fillText([d.role, d.date].filter(Boolean).join(" · "), W - 104, y + 92); });
    c.fillStyle = "rgba(20,21,26,.9)"; c.fillRect(0, H - 130, W, 130); cgFooter(c, W, H, { source: d.source }); } });
tpl("explain", { name: "بطاقة شرح فاتحة (الجزيرة)", group: "بنرات", size: [1080, 1350], fields: ["title", "deck", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H); const ts = Math.round(64 * FS("title")); c.font = `900 ${ts}px Cairo`; const lines = cgWrap(c, d.title, W - 128).slice(0, 2); let y = 70;
    lines.forEach(l => { y += ts * 1.32; c.direction = "rtl"; c.textAlign = "right"; const lw = c.measureText(l).width; c.fillStyle = a[0]; c.fillRect(R0(W) - lw, y + 8, lw, 9); c.fillStyle = CG.ink; c.fillText(l, R0(W), y); });
    const parts = String(d.deck || "").split("\n").map(x => x.trim()).filter(Boolean); y += 20;
    if (parts.length > 1) parts.slice(0, 6).forEach(p => { c.fillStyle = a[0]; c.fillRect(R0(W) - 14, y + 26, 14, 14); y = cgPara(c, p, { x: 64, y, w: W - 128 - 32, size: 32, weight: 600, lh: 1.55, maxLines: 2, color: CG.ink, k: "deck" }) + 8; });
    else y = cgPara(c, d.deck, { x: 64, y, w: W - 128, size: 34, weight: 600, lh: 1.6, maxLines: 6, color: CG.ink, k: "deck" });
    const py = Math.max(y + 30, 660); cgPhoto(c, I[0], 0, py, W, H - 140 - py, d._pos, "صورة الحدث", 0); cgFooter(c, W, H, { source: d.source, tone: "light" }); } });
tpl("guest", { name: "إعلان ضيف أو حوار", group: "بنرات", size: [1080, 1080], fields: ["name", "role", "date", "soon"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1080; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, 520, H, d._pos);
    c.fillStyle = CG.ink; c.beginPath(); c.moveTo(500, 0); c.lineTo(620, 0); c.lineTo(560, H); c.lineTo(440, H); c.fill(); c.fillRect(560, 0, W, H);
    c.fillStyle = a[0]; c.fillRect(480, 64, 600, 150); c.direction = "rtl"; c.textAlign = "right"; c.fillStyle = CG.ink; c.font = `900 ${Math.round(44 * FS("tag"))}px Cairo`; c.fillText("حوار كايرو جلوب", R0(W), 128); c.font = `800 ${Math.round(26 * FS("date"))}px Cairo`; c.fillText(d.date || "", R0(W), 180);
    c.fillStyle = CG.muted; c.font = "800 28px Cairo"; c.fillText("ضيفنا", R0(W), 350); let y = cgPara(c, d.name, { x: 560, y: 360, w: 456, size: 96, weight: 900, lh: 1.1, maxLines: 2, k: "name" });
    y = cgPara(c, d.role, { x: 560, y: y + 10, w: 456, size: 30, weight: 600, lh: 1.5, maxLines: 3, color: CG.muted, k: "role" });
    const soon = /^(نعم|yes|1|✓)$/i.test(String(d.soon || "").trim()) || d._soon;
    if (soon) { c.font = "900 34px Cairo"; const tw = c.measureText("انتظرونا قريبًا").width + 56; c.fillStyle = a[0]; cgRound(c, R0(W) - tw, 800, tw, 64, 32); c.fill(); c.fillStyle = CG.ink; c.direction = "rtl"; c.textAlign = "right"; c.fillText("انتظرونا قريبًا", R0(W) - 28, 845); }
    else { c.fillStyle = CG.paper; c.font = "900 30px Cairo"; c.fillText("شاهد الحوار كاملًا", R0(W), 900); c.fillStyle = a[0]; c.direction = "ltr"; c.fillText("cairoglobe.com ←", R0(W), 945); }
    cgLogo(c, 600, 1010, 24, "dark"); c.fillStyle = CG.orange; c.fillRect(0, H - 14, W, 14); } });
tpl("reader", { name: "رأي قارئ (Texas Tribune)", group: "بنرات", size: [1080, 1080], fields: ["quote", "name", "city"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1080, ph = I[0]; c.fillStyle = a[0]; c.fillRect(0, 0, W, H); cgTag(c, "من قرّائنا", W - 72, 72, CG.ink, CG.paper, 26);
    let qx = 72, qw = W - 144, top = 200;
    if (ph) { const S = d._big ? 360 : 260; c.save(); c.beginPath(); c.arc(72 + S / 2, 72 + S / 2, S / 2, 0, 7); c.clip(); cgPhoto(c, ph, 72, 72, S, S, d._pos); c.restore(); c.strokeStyle = CG.ink; c.lineWidth = 8; c.beginPath(); c.arc(72 + S / 2, 72 + S / 2, S / 2, 0, 7); c.stroke(); top = 72 + S + 10; }
    else { c.font = `700 150px ${CG_SERIF}`; c.fillStyle = CG.ink; c.direction = "ltr"; c.textAlign = "left"; c.fillText("”", 72, 190); }
    let y = cgPara(c, `«${d.quote || ""}»`, { x: qx, y: top, w: qw, size: ph && d._big ? 50 : ph ? 56 : 62, weight: 900, lh: 1.4, maxLines: ph ? 4 : 5, color: CG.ink, accent: CG.ink, k: "title" });
    c.fillStyle = CG.ink; c.textAlign = "center"; c.direction = "rtl"; c.font = `800 ${Math.round(38 * FS("name"))}px Cairo`; c.fillText(d.name || "", W / 2, Math.min(y + 60, 830)); c.font = "600 28px Cairo"; c.fillText(d.city || "", W / 2, Math.min(y + 105, 875));
    c.fillStyle = CG.ink; cgRound(c, W - 72 - 64, 920, 64, 64, [14, 14, 0, 14]); c.fill(); cgMark(c, W - 72 - 56, 928, 48);
    c.textAlign = "right"; c.font = "600 30px Cairo"; c.fillText("كن جزءًا من القصة.", W - 72 - 84, 945); c.font = "800 30px Cairo"; c.fillText("شاركنا رأيك على cairoglobe.com", W - 72 - 84, 985); } });

/* خلية صورة ليها تكبير ومكان لوحدها (قوالب أكتر من صورة) */
function cgCell(c, d, img, i, x, y, w, h) { const p = (d._ph && d._ph[i]) || {}, z = CG_D._zoom, px = CG_D._px; CG_D._zoom = p.z || 1; CG_D._px = p.x == null ? .5 : p.x; try { cgPhoto(c, img, x, y, w, h, p.y == null ? .3 : p.y, "صورة " + (i + 1)); } finally { CG_D._zoom = z; CG_D._px = px; } }
/* لمسات مرسومة بالإيد: خط ماركر، وورقة لاصقة مايلة شوية */
function cgStroke(c, x0, x1, y, th, col, seed = 1) {
  const n = 6, r = i => Math.sin(seed * 12.9 + i * 78.2) * .5, P = [];
  for (let i = 0; i <= n; i++) { const p = i / n; P.push([x1 + (x0 - x1) * p, y - th * .5 + r(i) * th * .16 - p * th * .1]); }
  for (let i = n; i >= 0; i--) { const p = i / n; P.push([x1 + (x0 - x1) * p + (i === n ? -th * .06 : 0), y + th * .5 + r(i + 20) * th * .18 - p * th * .1]); }
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = P.length; c.save(); c.fillStyle = col; c.beginPath(); c.moveTo(...m(P[L - 1], P[0])); for (let i = 0; i < L; i++) { const e = m(P[i], P[(i + 1) % L]); c.quadraticCurveTo(P[i][0], P[i][1], e[0], e[1]); } c.closePath(); c.fill(); c.restore();
}
function cgKeySpan(c, line, key) { // مكان العبارة الملوّنة في السطر حتى لو مقسومة على سطرين
  const n = t => t.replace(/[«».,،:؛"]/g, ""), L = line.split(" "), K = String(key || "").trim().split(/\s+/).map(n).filter(Boolean); if (!K.length) return null; let best = null;
  for (let i = 0; i < L.length; i++) for (let k = 0; k < K.length; k++) { let m = 0; while (L[i + m] && K[k + m] && n(L[i + m]) === K[k + m]) m++; const whole = m === K.length || (k + m === K.length && i === 0) || (k === 0 && i + m === L.length); if (m && whole && (!best || m > best[1])) best = [i, m]; }
  if (!best) return null; const w = t => t ? c.measureText(t).width : 0, pre = L.slice(0, best[0]).join(" "); const s0 = pre ? w(pre + " ") : 0; return [s0, s0 + w(L.slice(best[0], best[0] + best[1]).join(" "))];
}
/* عنوان بخط ماركر ورا العبارة المهمة. align: right أو center */
function cgInk(c, k, text, { x, y, w, size, min = 34, max = 4, room = 1e4, lh = 1.4, color, key, mark, under = false }) {
  let fs = Math.round(size * FS(k)), ls; for (; fs > min; fs -= 2) { c.font = `900 ${fs}px Cairo`; ls = cgWrap(c, text, w); if (ls.length <= max && ls.length * fs * lh <= room && ls.every(l => c.measureText(l).width <= w)) break; }
  ls = (ls || []).slice(0, max + 6); return cgAt(c, k, () => { let yy = y; ls.forEach((l, i) => { c.font = `900 ${fs}px Cairo`; c.direction = "rtl"; c.textAlign = "right"; const sp = cgKeySpan(c, l, key), R = x + w, base = yy + fs;
    if (sp) under ? cgStroke(c, R - sp[1] - 4, R - sp[0] + 4, base + fs * .3, Math.max(7, fs * .13), mark, i + 3) : cgStroke(c, R - sp[1] - 12, R - sp[0] + 12, base - fs * .3, fs * 1.02, mark, i + 3);
    c.fillStyle = color; c.fillText(l, R, base); yy += fs * lh; }); return yy; });
}
function cgNote(c, k, text, R, y, { size = 38, bg, fg, rot = -1.6, maxW = 900 }) { // ورقة مايلة عليها السطر الصغير
  if (!text) return; cgAt(c, k, () => { let fs = Math.round(size * FS(k)); c.font = `800 ${fs}px Cairo`; while (fs > 20 && c.measureText(text).width > maxW - 60) { fs -= 2; c.font = `800 ${fs}px Cairo`; } const w = c.measureText(text).width + 60, h = fs * 1.85; c.save(); c.translate(R - w / 2, y + h / 2); c.rotate(rot * Math.PI / 180);
    c.fillStyle = bg; c.beginPath(); c.moveTo(-w / 2 + 3, -h / 2); c.lineTo(w / 2, -h / 2 + 3); c.lineTo(w / 2 - 5, h / 2); c.lineTo(-w / 2, h / 2 - 4); c.closePath(); c.fill(); c.fillStyle = fg; c.direction = "rtl"; c.textAlign = "center"; c.fillText(text, 0, fs * .36); c.restore(); });
}
tpl("quad", { name: "4 صور وشريطين في النص", group: "بنرات", size: [1080, 1080], fields: ["kicker", "title", "source"], photos: 4, multi: true,
  draw(c, d, I, a) { const W = 1080, H = 1080, g = 10, cw = (W - g) / 2, y1 = 417, y2 = 527, y3 = 676; c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    cgCell(c, d, I[0], 0, cw + g, 0, cw, y1); cgCell(c, d, I[1], 1, 0, 0, cw, y1); cgCell(c, d, I[2], 2, cw + g, y3, cw, H - y3); cgCell(c, d, I[3], 3, 0, y3, cw, H - y3);
    c.fillStyle = CG.ink; c.fillRect(0, y1, W, y2 - y1); c.fillStyle = a[0]; c.fillRect(0, y2, W, y3 - y2); const v = c.createLinearGradient(0, y2, 0, y3); v.addColorStop(0, "rgba(0,0,0,.16)"); v.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = v; c.fillRect(0, y2, W, y3 - y2);
    const mid = (k, text, top, h, size, max, lh, col) => { let fs = Math.round(size * FS(k)), ls; for (; fs > 24; fs -= 1) { c.font = `900 ${fs}px Cairo`; ls = cgWrap(c, text || "", W - 110); if (ls.length <= max && ls.length * fs * lh <= h - 14 && ls.every(l => c.measureText(l).width <= W - 110)) break; }
      cgAt(c, k, () => { c.direction = "rtl"; c.textAlign = "center"; c.fillStyle = col; ls.forEach((l, i) => c.fillText(l, W / 2, top + h / 2 + (i - (ls.length - 1) / 2) * fs * lh + fs * .34)); }); };
    if (d.kicker) mid("kicker", d.kicker, y1 + 4, y2 - y1, 42, 1, 1.3, CG.paper); mid("title", d.title, y2, y3 - y2, 52, 2, 1.26, "#fff");
    const u = c.createLinearGradient(0, 0, 0, 170); u.addColorStop(0, "rgba(20,21,26,.6)"); u.addColorStop(1, "rgba(20,21,26,0)"); c.fillStyle = u; c.fillRect(0, 0, W, 170); cgLogo(c, 48, 66, 28, "dark");
    const f = c.createLinearGradient(0, H - 90, 0, H); f.addColorStop(0, "rgba(20,21,26,0)"); f.addColorStop(1, "rgba(20,21,26,.8)"); c.fillStyle = f; c.fillRect(0, H - 90, W, 90);
    c.fillStyle = "#fff"; c.direction = "ltr"; c.textAlign = "center"; c.font = "800 24px Cairo"; if (!d.source) c.fillText("cairoglobe.com", W / 2, H - 22); else { c.fillText("cairoglobe.com", W / 4, H - 22); cgAt(c, "source", () => { c.direction = "rtl"; c.textAlign = "center"; c.font = `700 ${Math.round(24 * FS("source"))}px Cairo`; c.fillText(/^المص/.test(d.source) ? d.source : "المصدر: " + d.source, W * .75, H - 22); }); } } });
tpl("ribbon", { name: "صورة كبيرة بقوس كايرو جلوب", group: "بنرات", size: [1080, 1350], fields: ["kicker", "title", "key", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350, cx = 640, cy = -260, r = 1050; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip(); cgPhoto(c, I[0], 0, 0, W, 796, d._pos); const v = c.createLinearGradient(0, 0, 0, 170); v.addColorStop(0, "rgba(20,21,26,.55)"); v.addColorStop(1, "rgba(20,21,26,0)"); c.fillStyle = v; c.fillRect(0, 0, W, 170); c.restore();
    c.strokeStyle = a[0]; c.lineWidth = 16; c.beginPath(); c.arc(cx, cy, r + 8, Math.PI * .3, Math.PI * .8); c.stroke(); cgLogo(c, 64, 78, 30, "dark");
    if (d.kicker) cgAt(c, "kicker", () => { let fs = Math.round(42 * FS("kicker")); c.font = `800 ${fs}px Cairo`; while (fs > 22 && c.measureText(d.kicker).width > W - 200) { fs -= 1; c.font = `800 ${fs}px Cairo`; } const w = c.measureText(d.kicker).width + 60, h = fs * 1.8, x = W - 64 - w, y = 766; c.fillStyle = CG.paper; cgRound(c, x, y, w, h, 8); c.fill(); c.fillStyle = CG.ink; c.direction = "rtl"; c.textAlign = "center"; c.fillText(d.kicker, x + w / 2, y + h / 2 + fs * .34); });
    cgPara(c, d.title || "", { x: 64, y: d.kicker ? 868 : 836, w: W - 128, size: 74, lh: 1.4, maxLines: d.kicker ? 3 : 4, key: d.key, accent: a[0] });
    c.fillStyle = "rgba(244,241,234,.18)"; c.fillRect(64, H - 104, W - 128, 2); c.direction = "ltr"; c.textAlign = "left"; c.font = "800 26px Cairo"; c.fillStyle = CG.paper; c.fillText("cairoglobe.com", 64, H - 52);
    if (d.source) cgAt(c, "source", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `600 ${Math.round(26 * FS("source"))}px Cairo`; c.fillStyle = CG.muted; c.fillText(/^المص/.test(d.source) ? d.source : "المصدر: " + d.source, W - 64, H - 52); }); c.fillStyle = a[0]; c.fillRect(0, H - 14, W, 14); } });
/* نسخة أبيض وأسود من الصورة (بالبكسل علشان تشتغل على الآيفون كمان) */
const CG_GRAY = new WeakMap();
function cgGray(img) {
  if (!img) return null; if (CG_GRAY.has(img)) return CG_GRAY.get(img); const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, s = Math.min(1, 2000 / Math.max(W, H)), v = document.createElement("canvas"); v.width = Math.round(W * s); v.height = Math.round(H * s); const x = v.getContext("2d"); x.drawImage(img, 0, 0, v.width, v.height);
  try { const d = x.getImageData(0, 0, v.width, v.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const g = (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114 - 128) * 1.08 + 126; p[i] = p[i + 1] = p[i + 2] = g; } x.putImageData(d, 0, 0); } catch { } CG_GRAY.set(img, v); return v;
}
tpl("obit", { name: "بنر وفاة (أبيض وأسود)", group: "بنرات", size: [1080, 1350], fields: ["kicker", "obit", "name", "deck", "source"], photos: 1, mono: true, labels: { kicker: "البايلاين اللي فوق الاسم (اختياري، امسحه يختفي) — مثال: ملك الأغنية المصرية", obit: "الكلمة (وفاة / رحيل / وداعًا)", name: "الاسم", deck: "سطر تحت الاسم (اختياري) — مثال: عن عمر ناهز… عامًا" },
  draw(c, d, I) { const W = 1080, H = 1350, B = "#0E0E0F", P = "#F5F5F5", M = "#A9A9AB"; c.fillStyle = B; c.fillRect(0, 0, W, H);
    const g = cgGray(I[0]); CG_IMGS = [g]; cgPhoto(c, g, 0, 0, W, 960, d._pos); const shade = (y0, y1, a, b) => { const v = c.createLinearGradient(0, y0, 0, y1); v.addColorStop(0, `rgba(14,14,15,${a})`); v.addColorStop(1, `rgba(14,14,15,${b})`); c.fillStyle = v; c.fillRect(0, y0, W, y1 - y0 + 1); }; shade(0, 190, .6, 0); shade(480, 961, 0, 1);
    // شريط الحداد في الركن
    c.save(); c.translate(W, 0); c.rotate(Math.PI / 4); c.fillStyle = "#000000"; c.fillRect(-240, 118, 480, 50); c.fillStyle = P; c.fillRect(-240, 112, 480, 2); c.fillRect(-240, 172, 480, 2); c.restore();
    // اللوجو أبيض بالكامل
    cgMono(c, 60, 78, 30);
    const fit = (k, t, w, size, max) => { let fs = Math.round(size * FS(k)), ls; for (; fs > 24; fs -= 2) { c.font = `900 ${fs}px Cairo`; ls = cgWrap(c, t, w); if (ls.length <= max && ls.every(l => c.measureText(l).width <= w)) break; } return [fs, ls]; };
    const word = d.obit == null ? "وفاة" : d.obit, [nf, nl] = fit("name", (d.name || "").replace(/(^|\s)(عبد|أبو|أبي|ابن|بن|آل) /g, "$1$2\u00A0"), W - 128, 104, 2), wf = Math.round(54 * FS("obit")), kf0 = fit("kicker", d.kicker || "", W - 240, 36, 1), df = fit("deck", d.deck || "", W - 170, 34, 2);
    const hK = d.kicker ? kf0[0] * 1.9 + 22 : 0, hW = word ? wf * 1.45 : 0, hN = nl.length * nf * 1.3, hD = d.deck ? df[1].length * df[0] * 1.55 + 16 : 0; let y = 1206 - (hK + hW + hN + hD); c.direction = "rtl"; c.textAlign = "center";
    if (d.kicker) { cgAt(c, "kicker", () => { const fs = kf0[0]; c.font = `800 ${fs}px Cairo`; const w = c.measureText(d.kicker).width + 64, h = fs * 1.9; c.fillStyle = P; c.fillRect((W - w) / 2, y, w, h); c.fillStyle = B; c.direction = "rtl"; c.textAlign = "center"; c.fillText(d.kicker, W / 2, y + h / 2 + fs * .34); }); y += hK; }
    if (word) { cgAt(c, "obit", () => { c.direction = "rtl"; c.textAlign = "center"; c.font = `700 ${wf}px Cairo`; c.fillStyle = "#D9D9DB"; c.fillText(word, W / 2, y + wf * 1.05); const t = c.measureText(word).width / 2 + 34; c.fillStyle = "#77777A"; c.fillRect(W / 2 - t - 130, y + wf * .74, 130, 2); c.fillRect(W / 2 + t, y + wf * .74, 130, 2); }); y += hW; }
    cgAt(c, "name", () => { c.direction = "rtl"; c.textAlign = "center"; c.font = `900 ${nf}px Cairo`; c.fillStyle = P; nl.forEach((l, i) => c.fillText(l, W / 2, y + nf * (1.02 + i * 1.3))); }); y += hN;
    if (d.deck) cgAt(c, "deck", () => { c.direction = "rtl"; c.textAlign = "center"; c.font = `600 ${df[0]}px Cairo`; c.fillStyle = M; df[1].forEach((l, i) => c.fillText(l, W / 2, y + 12 + df[0] * (1.1 + i * 1.55))); });
    c.fillStyle = "#3A3A3D"; c.fillRect(64, H - 104, W - 128, 2); c.direction = "ltr"; c.textAlign = "left"; c.font = "800 26px Cairo"; c.fillStyle = P; c.fillText("cairoglobe.com", 64, H - 52);
    if (d.source) cgAt(c, "source", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `600 ${Math.round(26 * FS("source"))}px Cairo`; c.fillStyle = M; c.fillText(/^المص/.test(d.source) ? d.source : "المصدر: " + d.source, W - 64, H - 52); }); c.fillStyle = P; c.fillRect(0, H - 14, W, 14); } });
function cgMono(c, x, y, s) { const m = Math.round(s * 1.25); c._nocol = (c._nocol || 0) + 1; const t = x + m + s * .4; cgMark(c, x, y - m / 2, m, "#F5F5F5", "#F5F5F5"); c.direction = "ltr"; c.textAlign = "left"; c.fillStyle = "#F5F5F5"; c.font = `700 ${s}px ${CG_SERIF}`; c.fillText("Cairo Globe", t, y + s * .36); let e = t + c.measureText("Cairo Globe").width + s * .4; c.globalAlpha = .55; c.fillRect(e, y - s * .52, 2, s * 1.05); c.globalAlpha = 1; e += s * .4; c.font = `700 ${Math.round(s * .8)}px Cairo`; c.fillText("كايرو جلوب", e, y + s * .3); c._nocol--; }
tpl("halfquote", { name: "تصريح — صورة بقوس والكلام جنبها", group: "بنرات", size: [1080, 1350], fields: ["quote", "key", "name", "role", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350, P = 56, r = 1240, ex = 560, cx = ex - r, cy = 640; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H);
    c.fillStyle = a[0]; c.beginPath(); c.arc(cx, cy, r + 16, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.clip(); cgPhoto(c, I[0], 0, 0, ex, H - 14, d._pos); const v = c.createLinearGradient(0, H - 330, 0, H); v.addColorStop(0, "rgba(20,21,26,0)"); v.addColorStop(1, "rgba(20,21,26,.82)"); c.fillStyle = v; c.fillRect(0, H - 330, ex, 330); c.restore();
    const X = ex + 52, w = W - P - X; cgLogo(c, W - P - 316, 84, 26, "light"); c.fillStyle = a[0]; c.font = `700 250px ${CG_SERIF}`; c.direction = "ltr"; c.textAlign = "right"; c.fillText("”", W - P + 8, 330);
    const nl = (() => { c.font = `900 ${Math.round(42 * FS("name"))}px Cairo`; return cgWrap(c, d.name || "", w).slice(0, 2); })(), rl = (() => { c.font = `700 ${Math.round(27 * FS("role"))}px Cairo`; return d.role ? cgWrap(c, d.role, w).slice(0, 2) : []; })();
    const nh = nl.length * 58 + rl.length * 40 + 44, y = cgInk(c, "quote", d.quote || "", { x: X, y: 246, w, size: 58, max: 12, room: H - 130 - 246 - nh, lh: 1.42, color: CG.ink, key: d.key, mark: a[0], under: true });
    let ny = y + 34; cgAt(c, "name", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `900 ${Math.round(42 * FS("name"))}px Cairo`; c.fillStyle = CG.ink; nl.forEach((l, i) => c.fillText(l, W - P, ny + 38 + i * 58)); }); ny += nl.length * 58;
    if (rl.length) cgAt(c, "role", () => { c.direction = "rtl"; c.textAlign = "right"; c.font = `700 ${Math.round(27 * FS("role"))}px Cairo`; c.fillStyle = CG.mutedP; rl.forEach((l, i) => c.fillText(l, W - P, ny + 28 + i * 40)); });
    if (d.source) cgAt(c, "source", () => { const sf = Math.round(27 * FS("source")); c.font = `700 ${sf}px Cairo`; c.direction = "rtl"; c.textAlign = "right"; c.fillStyle = CG.paper; const sl = cgWrap(c, /^المصدر/.test(d.source) ? d.source : "المصدر: " + d.source, 300).slice(0, 3); sl.forEach((l, i) => c.fillText(l, 344, H - 56 - (sl.length - 1 - i) * sf * 1.5)); });
    c.direction = "ltr"; c.textAlign = "right"; c.font = "800 26px Cairo"; c.fillStyle = CG.ink; c.fillText("cairoglobe.com", W - P, H - 50); c.fillStyle = a[0]; c.fillRect(0, H - 14, W, 14); } });
tpl("points", { name: "إنفو النقاط — صورة فوق وعمود نقاط", group: "إنفوجراف", size: [1080, 1350], fields: ["tag", "title", "key", "points", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 520, d._pos); cgFade(c, 340, 540); cgMark(c, 52, 44, 60);
    cgTag(c, d.tag, R0(W), 470, a[0]); let y = cgPara(c, d.title, { x: 64, y: 525, w: W - 128, size: 60, weight: 900, lh: 1.3, maxLines: 2, key: d.key, accent: a[0] }) + 10;
    const pts = (d.points || []).filter(Boolean).slice(0, 8); let fs = pts.length <= 4 ? 36 : pts.length <= 6 ? 31 : 27;
    pts.forEach(p => { c.fillStyle = a[0]; c.fillRect(R0(W) - 16, y + fs * 0.55, 16, 16); y = cgPara(c, p, { x: 64, y, w: W - 128 - 34, size: fs, weight: 600, lh: 1.5, maxLines: 2, min: 22 }) + (pts.length <= 4 ? 18 : 8); });
    cgFooter(c, W, H, { source: d.source }); } });
tpl("split", { name: "إنفو صورة يسار + نقاط يمين (القاهرة 24)", group: "إنفوجراف", size: [1080, 1350], fields: ["tag", "title", "key", "points", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgTag(c, d.tag, R0(W), 64, a[0]);
    let y = cgPara(c, d.title, { x: 64, y: 140, w: W - 128, size: 56, weight: 900, lh: 1.3, maxLines: 2, key: d.key, accent: a[0] }) + 20; const top = y;
    cgPhoto(c, I[0], 64, top + 10, 400, 640, d._pos, "صورة المتحدث", 14);
    (d.points || []).filter(Boolean).slice(0, 7).forEach(p => { c.fillStyle = a[0]; c.beginPath(); c.arc(R0(W) - 8, y + 38, 8, 0, 7); c.fill(); y = cgPara(c, p, { x: 500, y, w: W - 64 - 500 - 30, size: 31, weight: 600, lh: 1.55, maxLines: 3, min: 22 }) + 14; });
    cgFooter(c, W, H, { source: d.source }); } });
tpl("number", { name: "إنفو الرقم", group: "إنفوجراف", size: [1080, 1080], fields: ["tag", "number", "unit", "sentence", "source"], photos: 0,
  draw(c, d, I, a) { const W = 1080, H = 1080; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgMark(c, 64, 64, 56); cgTag(c, d.tag || "رقم اليوم", R0(W), 64, a[0]);
    c.fillStyle = CG.ink2; cgRound(c, 64, 170, W - 128, 300, 14); c.fill(); c.direction = "rtl"; c.textAlign = "right"; c.font = "900 220px Cairo"; c.fillStyle = a[0]; c.fillText(d.number || "", R0(W) - 50, 410);
    const nw = c.measureText(d.number || "").width; c.font = "800 60px Cairo"; c.fillStyle = CG.paper; c.fillText(d.unit || "", R0(W) - 80 - nw, 400); c.fillStyle = a[0]; c.fillRect(R0(W) - 50 - Math.min(nw, 120), 432, Math.min(nw, 120), 6);
    cgPara(c, d.sentence, { x: 64, y: 500, w: W - 128, size: 56, lh: 1.4, maxLines: 4 }); cgFooter(c, W, H, { source: d.source }); } });
tpl("timeline", { name: "الخط الزمني", group: "إنفوجراف", size: [1080, 1350], fields: ["tag", "title", "key", "events", "source"], photos: 0,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H); cgTag(c, d.tag || "تسلسل زمني", R0(W), 72, a[1], CG.paper);
    let y = cgPara(c, d.title, { x: 64, y: 150, w: W - 128, size: 66, weight: 900, lh: 1.3, maxLines: 2, key: d.key, accent: a[1], color: CG.ink }) + 30;
    const ev = (d.events || []).filter(Boolean).slice(0, 6).map(r => { const i = r.indexOf("|"); return i < 0 ? ["", r] : [r.slice(0, i).trim(), r.slice(i + 1).trim()]; });
    const y0 = y; ev.forEach(([dt, tx]) => { c.fillStyle = CG.ink; c.beginPath(); c.arc(R0(W) - 26, y + 26, 26, 0, 7); c.fill(); c.fillStyle = a[0]; c.beginPath(); c.arc(R0(W) - 26, y + 26, 9, 0, 7); c.fill();
      c.font = "900 26px Cairo"; const dw = c.measureText(dt).width + 40; c.fillStyle = CG.ink; cgRound(c, R0(W) - 80 - dw, y + 4, dw, 44, 22); c.fill(); c.fillStyle = CG.paper; c.direction = "rtl"; c.textAlign = "right"; c.fillText(dt, R0(W) - 100, y + 35);
      c.fillStyle = "rgba(20,21,26,.06)"; const yy = cgPara(c, tx, { x: 64, y: y + 56, w: W - 128 - 110, size: 32, weight: 600, lh: 1.5, maxLines: 2, color: CG.ink }); y = yy + 26; });
    c.fillStyle = CG.ink; if (ev.length) c.fillRect(R0(W) - 28, y0 + 26, 4, y - y0 - 70); cgFooter(c, W, H, { source: d.source, tone: "light" }); } });

tpl("vssplit", { name: "مواجهة — فوق وتحت", group: "مواجهة", size: [1080, 1350], fields: ["quote", "name", "quoteB", "nameB", "source"], photos: 2,
  draw(c, d, I, a) { const W = 1080, H = 1350, box = d._nameColor || a[0], boxFg = box === CG.paper || box === CG.lav || box === CG.teal ? CG.ink : (box === CG.ink ? CG.paper : CG.ink); c.fillStyle = CG.ink; c.fillRect(0, 0, W, H);
    cgPhoto(c, I[0], 0, 0, 480, 600, d._pos, "الطرف الأول"); cgPhoto(c, I[1], W - 480, 650, 480, 560, d._pos, "الطرف الثاني");
    c.font = `700 120px ${CG_SERIF}`; c.fillStyle = a[0]; c.direction = "ltr"; c.textAlign = "right"; c.fillText("”", R0(W), 150);
    let y = cgPara(c, `«${d.quote || ""}»`, { x: 540, y: 150, w: 476, size: 44, lh: 1.45, maxLines: 5, k: "title" }); cgAt(c, "name", () => cgTag(c, d.name, R0(W), y + 20, box, boxFg, Math.round(30 * FS("name")), 30));
    c.fillStyle = a[0]; c.fillRect(0, 622, W, 6);
    c.font = `700 120px ${CG_SERIF}`; c.fillStyle = a[0]; c.direction = "ltr"; c.textAlign = "right"; c.fillText("“", 534, 780);
    y = cgPara(c, `«${d.quoteB || ""}»`, { x: 64, y: 780, w: 476, size: 44, lh: 1.45, maxLines: 5, k: "title" }); cgAt(c, "name", () => cgTag(c, d.nameB, 540, y + 20, box, boxFg, Math.round(30 * FS("name")), 30));
    c.fillStyle = CG.ink; c.fillRect(0, 1210, W, 140); cgFooter(c, W, H, { source: d.source }); } });
tpl("vscols", { name: "مواجهة — عمودين بأرقام", group: "مواجهة", size: [1080, 1350], fields: ["place", "name", "quote", "nameB", "quoteB", "source"], photos: 2,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H); cgTag(c, "مواجهة", R0(W), 56, CG.ink, CG.paper);
    c.font = "700 28px Cairo"; c.fillStyle = CG.mutedP; c.direction = "rtl"; c.textAlign = "left"; c.fillText(d.place || "", 64, 96);
    const cw = (W - 128 - 24) / 2; [[d.name, 0, a[0], "1"], [d.nameB, 1, CG.paper, "2"]].forEach(([n, i, col, num]) => { const x = R0(W) - cw - i * (cw + 24); cgPhoto(c, I[i], x, 140, cw, 440, d._pos, i ? "الطرف الثاني" : "الطرف الأول");
      c.fillStyle = CG.ink; c.fillRect(x, 580, cw, 68); c.fillStyle = col; c.beginPath(); c.arc(x + cw - 40, 614, 20, 0, 7); c.fill(); c.fillStyle = CG.ink; c.font = "900 24px Cairo"; c.textAlign = "center"; c.fillText(num, x + cw - 40, 623);
      c.fillStyle = CG.paper; c.textAlign = "right"; c.font = `900 ${Math.round(30 * FS("name"))}px Cairo`; c.fillText(n || "", x + cw - 76, 625); });
    // نفس الحجم ونفس المساحة للطرفين: نحسب أصغر حجم يدخّل الاتنين
    const qs = Math.round(40 * FS("title")); let fs = qs; c.font = `800 ${fs}px Cairo`;
    for (; fs >= 24; fs -= 2) { c.font = `800 ${fs}px Cairo`; if (cgWrap(c, `«${d.quote || ""}»`, cw).length <= 7 && cgWrap(c, `«${d.quoteB || ""}»`, cw).length <= 7) break; }
    cgPara(c, `«${d.quote || ""}»`, { x: R0(W) - cw, y: 690, w: cw, size: fs, weight: 800, lh: 1.55, maxLines: 7, min: fs, color: CG.ink, align: "center" });
    c.fillStyle = a[0]; c.fillRect(W / 2 - 3, 700, 6, 400); cgPara(c, `«${d.quoteB || ""}»`, { x: 64, y: 690, w: cw, size: fs, weight: 800, lh: 1.55, maxLines: 7, min: fs, color: CG.ink, align: "center" });
    cgFooter(c, W, H, { source: (d.source || "").trim(), tone: "light" }); } });

tpl("vsdialog", { name: "مواجهة — حوار 3 أدوار", group: "مواجهة", size: [1080, 1350], fields: ["quote", "name", "quoteB", "nameB", "quoteC", "nameC", "source"], photos: 3,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H);
    const rows = [[d.quote, d.name, I[0], a[0], "1"], [d.quoteB, d.nameB, I[1], CG.paper, "2"], [d.quoteC, d.nameC, I[2], CG.lav, "3"]];
    rows.forEach(([q, n, im, col, num], i) => { const y0 = i * 394, photoRight = i === 1; c.fillStyle = i === 1 ? CG.ink2 : CG.ink; c.fillRect(0, y0, W, 390);
      const hasP = !!im || i < 2; if (hasP) cgPhoto(c, im, photoRight ? W - 480 : 0, y0, 480, 390, d._pos, ["المتكلم الأول", "المتكلم الثاني", "المتكلم التالت"][i]);
      const tx = hasP ? (photoRight ? 64 : 544) : 64, tw = hasP ? W - 480 - 128 : W - 128; cgPara(c, `«${q || ""}»`, { x: tx, y: y0 + 30, w: tw, size: 50, weight: 900, lh: 1.35, maxLines: 3, k: "title" });
      c.fillStyle = col; c.beginPath(); c.arc(tx + tw - 20, y0 + 330, 20, 0, 7); c.fill(); c.fillStyle = CG.ink; c.font = "900 24px Cairo"; c.textAlign = "center"; c.fillText(num, tx + tw - 20, y0 + 339);
      c.fillStyle = CG.paper; c.direction = "rtl"; c.textAlign = "right"; c.font = `800 ${Math.round(28 * FS("name"))}px Cairo`; c.fillText(n || "", tx + tw - 52, y0 + 340); if (i < 2) { c.fillStyle = a[0]; c.fillRect(0, y0 + 390, W, 4); } });
    cgFooter(c, W, H, { source: d.source }); } });

tpl("reelscover", { name: "غلاف ريلز عالمي — كلمة بكلمة", group: "ريلز", size: [1080, 1920], fields: ["kicker", "title", "key", "dur", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1920; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, H, d._pos, "لقطة حقيقية من الفيديو"); cgFade(c, 900, 1500, "rgba(20,21,26,.95)"); c.fillStyle = "rgba(20,21,26,.95)"; c.fillRect(0, 1500, W, H - 1500);
    for (let i = 0; i < 5; i++) { c.fillStyle = i < 2 ? CG.paper : "rgba(244,241,234,.3)"; cgRound(c, R0(W) - (i + 1) * 190 + 10, 200, 180, 8, 4); c.fill(); }
    c.direction = "rtl"; c.textAlign = "right"; c.font = "800 30px Cairo"; c.fillStyle = CG.paper; c.fillText(d.kicker || "", R0(W), 270); cgLogo(c, 64, 258, 22, "dark");
    c.font = "900 104px Cairo"; const lines = cgWrap(c, d.title, W - 128).slice(0, 4); let y = 1500 - lines.length * 125;
    lines.forEach(l => { y += 125; c.direction = "rtl"; c.textAlign = "right"; c.font = "900 104px Cairo"; const has = d.key && l.includes(d.key.split(" ")[0]); if (has) { const lw = c.measureText(l).width; c.fillStyle = a[0]; cgRound(c, R0(W) - lw - 30, y - 100, lw + 60, 125, 14); c.fill(); } c.fillStyle = has ? CG.ink : CG.paper; c.fillText(l, R0(W) - (has ? 30 : 0), y); });
    c.font = "800 26px Cairo"; c.strokeStyle = "rgba(244,241,234,.5)"; c.lineWidth = 2; cgRound(c, R0(W) - 150, y + 60, 150, 52, 26); c.stroke(); c.fillStyle = CG.paper; c.fillText(d.dur || "", R0(W) - 24, y + 96);
    cgFooter(c, W, H, { source: d.source, bottom: 250 }); c.fillStyle = CG.orange; c.fillRect(0, H - 14, W, 14); } });
tpl("reelssplit", { name: "غلاف ريلز عالمي — فيديو فوق وكارت تحت", group: "ريلز", size: [1080, 1920], fields: ["kicker", "number", "unit", "sentence", "source"], photos: 1,
  draw(c, d, I, a) { const W = 1080, H = 1920; c.fillStyle = CG.paper; c.fillRect(0, 0, W, H); cgPhoto(c, I[0], 0, 0, W, 1080, d._pos, "الفيديو (مربع)"); cgLogo(c, 64, 236, 22, "dark");
    c.fillStyle = CG.ink; cgRound(c, R0(W) - 260, 1000, 260, 80, [14, 14, 0, 0]); c.fill(); c.direction = "rtl"; c.textAlign = "right"; c.font = "800 30px Cairo"; c.fillStyle = CG.paper; c.fillText(d.kicker || "الخلفية", R0(W) - 28, 1052);
    c.fillStyle = CG.ink; c.fillRect(0, 1080, W, 8); c.fillStyle = a[0]; c.fillRect(W * .67, 1080, W * .33, 8);
    c.font = "900 180px Cairo"; c.fillStyle = CG.ink; c.fillText(d.number || "", R0(W), 1330); const nw = c.measureText(d.number || "").width; c.font = "800 48px Cairo"; c.fillText(d.unit || "", R0(W) - nw - 24, 1320);
    cgPara(c, d.sentence, { x: 64, y: 1370, w: W - 128, size: 46, weight: 700, lh: 1.45, maxLines: 3, color: CG.ink }); cgFooter(c, W, H, { source: d.source, tone: "light", bottom: 250 }); c.fillStyle = CG.orange; c.fillRect(0, H - 14, W, 14); } });

tpl("alaboud", { name: "على بُعد — العالم مقيس من القاهرة", group: "خاص", size: [1080, 1350], fields: ["city", "km", "tz", "title", "why", "source"], photos: 0,
  draw(c, d, I, a) { const W = 1080, H = 1350; c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); cgTag(c, "على بُعد", R0(W), 64, a[0]); c.direction = "rtl"; c.textAlign = "right"; c.font = "700 26px Cairo"; c.fillStyle = CG.muted;
    c.font = "800 28px Cairo"; const tw = c.measureText("على بُعد").width + 40; c.font = "700 26px Cairo"; c.fillText("العالم مقيس من القاهرة", R0(W) - tw - 20, 104); cgMark(c, 64, 60, 56);
    c.setLineDash([4, 14]); c.lineCap = "round"; c.strokeStyle = CG.paper; c.lineWidth = 4; c.beginPath(); c.moveTo(964, 370); c.quadraticCurveTo(540, 60, 116, 370); c.stroke(); c.setLineDash([]);
    [[964, CG.orange], [116, a[0]]].forEach(([x, col]) => { c.fillStyle = col; c.beginPath(); c.arc(x, 370, 22, 0, 7); c.fill(); c.strokeStyle = col; c.globalAlpha = .5; c.lineWidth = 3; c.beginPath(); c.arc(x, 370, 38, 0, 7); c.stroke(); c.globalAlpha = 1; });
    c.textAlign = "center"; c.direction = "ltr"; c.font = "900 120px Cairo"; c.fillStyle = CG.paper; const kt = (d.km || "") ; c.fillText(kt, W / 2 - 40, 450); c.font = "800 52px Cairo"; c.fillText("كم", W / 2 + c.measureText(kt).width / 2 + 60, 450);
    c.direction = "rtl"; c.font = "700 30px Cairo"; c.fillStyle = CG.muted; c.fillText(d.tz || "", W / 2, 500); c.textAlign = "right"; c.font = "900 30px Cairo"; c.fillStyle = CG.paper; c.fillText("القاهرة", R0(W), 470); c.textAlign = "left"; c.fillStyle = a[0]; c.fillText(d.city || "", 64, 470);
    let y = cgPara(c, d.title, { x: 64, y: 560, w: W - 128, size: 62, weight: 900, lh: 1.32, maxLines: 3 }) + 20;
    c.fillStyle = CG.ink2; cgRound(c, 64, y, W - 128, 190, 14); c.fill(); c.strokeStyle = "#3A3D46"; c.lineWidth = 2; c.stroke(); c.direction = "rtl"; c.textAlign = "right"; c.font = "900 28px Cairo"; c.fillStyle = a[0]; c.fillText("ليه يهمك في مصر؟", R0(W) - 30, y + 50);
    cgPara(c, d.why, { x: 94, y: y + 60, w: W - 188, size: 34, weight: 600, lh: 1.5, maxLines: 2 }); cgFooter(c, W, H, { source: d.source }); } });

// لوحة الشريحة العامة لسلاسل الكاروسيل (في نفس اللحظة / ارجع للأصل / 3 عدسات)
function cgSlide(c, { W = 1080, H = 1350, kicker = "", count = "", top = null, bottom = null, title = "", body = "", accent = CG.orange, light = false, source = "", photo = null, pos = .25, ts = 100, bs = 100 }) {
  c.fillStyle = light ? CG.paper : CG.ink; c.fillRect(0, 0, W, H); const fg = light ? CG.ink : CG.paper;
  if (top && bottom) {  // شريحة مزدوجة: نصفين بنفس الساعة
    [[top, 0, CG.ink], [bottom, 1, CG.ink2]].forEach(([p, i, bg]) => { const y0 = 140 + i * 560; c.fillStyle = bg; c.fillRect(0, y0, W, 540);
      c.direction = "rtl"; c.textAlign = "right"; c.font = "900 30px Cairo"; c.fillStyle = i ? accent : CG.orange; c.fillText(p.place || "", R0(W), y0 + 70);
      c.textAlign = "left"; c.direction = "ltr"; c.font = "900 64px Cairo"; c.fillStyle = CG.paper; c.fillText(p.time || "", 64, y0 + 90);
      cgPara(c, p.text, { x: 64, y: y0 + 110, w: W - 128, size: Math.round(46 * ts / 100), weight: 800, lh: 1.45, maxLines: 5 }); c.direction = "rtl"; c.textAlign = "right"; c.font = "600 22px Cairo"; c.fillStyle = CG.muted; if (p.src) c.fillText("نقلًا عن " + p.src, R0(W), y0 + 515); });
  } else {
    if (photo !== undefined && photo !== null) { cgPhoto(c, photo, 64, 760, W - 128, 380, pos, "صورة داعمة", 40); }
    let y = cgPara(c, title, { x: 64, y: 160, w: W - 128, size: Math.round(66 * ts / 100), weight: 900, lh: 1.3, maxLines: 3, color: fg, key: "", accent }) + 10;
    c.fillStyle = accent; c.fillRect(R0(W) - 120, y, 120, 8);
    cgPara(c, body, { x: 64, y: y + 20, w: W - 128, size: Math.round(38 * bs / 100), weight: 600, lh: 1.6, maxLines: photo !== undefined && photo !== null ? 5 : 9, color: fg });
  }
  c.direction = "rtl"; c.textAlign = "right"; if (kicker) cgTag(c, kicker, R0(W), 56, accent, CG.ink, 26);
  c.direction = "ltr"; c.textAlign = "left"; c.font = "800 26px Cairo"; c.fillStyle = light ? CG.mutedP : CG.muted; c.fillText(count, 64, 92);
  cgFooter(c, W, H, { source, tone: light ? "light" : "dark" });
}
function cgDownload(canvas, name) { const a = document.createElement("a"); a.download = name; a.href = canvas.toDataURL("image/png"); a.click(); }
async function cgLoadImage(file, maxSide = 2200) {
  const url = URL.createObjectURL(file); const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  if (Math.max(im.width, im.height) <= maxSide) return im;
  const s = maxSide / Math.max(im.width, im.height), cv = document.createElement("canvas"); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
  const out = new Image(); out.src = cv.toDataURL("image/jpeg", .9); await new Promise(r => out.onload = r); return out;
}

/* أدوات تعديل أي شريحة: صورة، لون، فاتح/غامق، حجم العنوان والنص */
const SL_COLS = [["#FF4D2E", "برتقالي"], ["#11A89B", "تيل"], ["#A99BFF", "لافندر"], ["#243456", "كحلي"], ["#F4F1EA", "ورقي"]];
function slideCtl(arr, i, redraw) {
  const s = window[arr][i];
  return `<div class="filters" style="width:100%;gap:8px;font-size:13px;margin:2px 0 10px">
   <label>صورة <input type="file" accept="image/*" onchange="slideImg('${arr}',${i},this,'${redraw}')"></label>${s.photo ? `<button class="btn ghost" onclick="${arr}[${i}].photo=null;${redraw}()">شيل الصورة</button>` : ""}
   <label>اللون <select onchange="${arr}[${i}].accent=this.value;${redraw}()">${SL_COLS.map(([v, n]) => `<option value="${v}" ${s.accent === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
   <label><input type="checkbox" ${s.light ? "checked" : ""} onchange="${arr}[${i}].light=this.checked;${redraw}()"> خلفية فاتحة</label>
   <label>حجم العنوان <input type="range" min="60" max="160" value="${s.ts || 100}" oninput="${arr}[${i}].ts=+this.value;${redraw}()"></label>
   <label>حجم النص <input type="range" min="60" max="160" value="${s.bs || 100}" oninput="${arr}[${i}].bs=+this.value;${redraw}()"></label></div>`;
}
window.slideImg = async (arr, i, el, redraw) => { const f = el.files[0]; if (!f) return; window[arr][i].photo = await cgLoadImage(f); window[redraw](); };
window.slidesAllImg = async (arr, el, redraw) => { const f = el.files[0]; if (!f) return; const im = await cgLoadImage(f); window[arr].forEach(s => { if (!s.top) s.photo = im; }); window[redraw](); };
