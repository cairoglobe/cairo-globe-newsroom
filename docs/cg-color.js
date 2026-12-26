/* CAIRO GLOBE — ألوان البنرات بضغطة: دوس على أي شريط أو كلمة على البنر في «نفّذ السوشيال»، واختار اللون من اللوحة الصغيرة.
   شغّال مع كل القوالب من غير تعديل فيها: بنسجّل كل شكل وهو بيترسم، ونبدّل لونه لو المستخدم اختار لون. */
"use strict";
const COL = { map: {}, probe: null, open: null };   // map: قالب ← { مفتاح الشكل: لون }
const COL_SW = [["#FF4D2E", "برتقالي"], ["#D8361A", "برتقالي غامق"], ["#14151A", "أسود كايرو جلوب"], ["#2A2C33", "رمادي غامق"], ["#F4F1EA", "ورقي"], ["#FFFFFF", "أبيض"], ["#11A89B", "تركواز"], ["#0B6F67", "تركواز غامق"], ["#A99BFF", "بنفسجي"], ["#4B3FA8", "بنفسجي غامق"]];
const colMap = () => COL.map[SOC.tpl] = COL.map[SOC.tpl] || {};
const colParse = s => { if (typeof s !== "string") return null; if (s[0] === "#") { const n = s.length === 4 ? s.slice(1).replace(/./g, "$&$&") : s.slice(1); return [0, 2, 4].map(i => parseInt(n.substr(i, 2), 16)).concat(1); } const m = s.match(/[\d.]+/g); return m && m.length >= 3 ? [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]] : null; };
const colHex = p => "#" + p.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const colLum = p => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(p[0]) + .7152 * f(p[1]) + .0722 * f(p[2]); };
const colCon = (a, b) => { const x = colLum(a), y = colLum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

function colHook(c) {
  if (c._colh) return; c._colh = 1; const P = CanvasRenderingContext2D.prototype, live = () => c._colm && c._cgst && !c._nocol;
  const use = (key, orig, prop, run) => { const o = c._colm[key]; if (!o) return run(); const p = colParse(orig), q = colParse(o), old = c[prop]; c[prop] = `rgba(${q[0]},${q[1]},${q[2]},${p[3]})`; try { return run(); } finally { c[prop] = old; } };
  const name = (t, col, small) => { const base = `${t}|${c._cgk || ""}|${col}`; if (small) return base + "|s"; const n = c._coln[base] = (c._coln[base] || 0) + 1; return base + "|" + n; };
  const hit = (key, col, kind, k) => { COL.probe.push({ key, col: colHex(colParse(col)), kind, k }); };
  const inRect = (x, y, w, h) => { const q = c.getTransform().inverse().transformPoint(new DOMPoint(...c._colp)); return q.x >= Math.min(x, x + w) && q.x <= Math.max(x, x + w) && q.y >= Math.min(y, y + h) && q.y <= Math.max(y, y + h); };
  c.fillRect = function (x, y, w, h) { const s = c.fillStyle; if (!live() || typeof s !== "string") return P.fillRect.call(c, x, y, w, h);
    const p = colParse(s), T = c.getTransform(), full = Math.abs(w * T.a) >= c.canvas.width - 1 && Math.abs(h * T.d) >= c.canvas.height * .97; if (full && !c._colbg) c._colbg = s; const key = full && c._colbg === s ? "bg" : name("r", s, Math.abs(w) < 60 && Math.abs(h) < 60); if (c._colp && p[3] > .25 && inRect(x, y, w, h)) hit(key, s, "shape"); return use(key, s, "fillStyle", () => P.fillRect.call(c, x, y, w, h)); };
  c.fill = function (...r) { const s = c.fillStyle; if (!live() || typeof s !== "string") return P.fill.apply(c, r); const key = name("f", s), p = colParse(s); if (c._colp && p[3] > .25 && c.isPointInPath(...(r[0] instanceof Path2D ? [r[0]] : []), ...c._colp)) hit(key, s, "shape"); return use(key, s, "fillStyle", () => P.fill.apply(c, r)); };
  c.stroke = function (...r) { const s = c.strokeStyle; if (!live() || typeof s !== "string") return P.stroke.apply(c, r); const key = name("s", s); if (c._colp) { const lw = c.lineWidth; c.lineWidth = lw + 16; if (c.isPointInStroke(...(r[0] instanceof Path2D ? [r[0]] : []), ...c._colp)) hit(key, s, "shape"); c.lineWidth = lw; } return use(key, s, "strokeStyle", () => P.stroke.apply(c, r)); };
  c.drawImage = function (...r) { if (c._colp && c._cgst && !c._nocol) { const b = CG_PHOTOS[CG_PHOTOS.length - 1]?.box, [x, y] = c._colp; if (b && x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) COL.probe.push({ kind: "photo" }); } return P.drawImage.apply(c, r); };
  // التدرّج اللي بيدوّب الصورة في الخلفية يمشي مع لون الخلفية الجديد
  c.createLinearGradient = function (...a) { const g = P.createLinearGradient.apply(c, a), bg = live() && c._colbg && c._colm.bg; if (bg) { const o = colParse(c._colbg), q = colParse(bg), add = g.addColorStop.bind(g); if (a[1] > c.canvas.height * .25 || a[3] > c.canvas.height * .5) g.addColorStop = (t, s) => { const p = colParse(s); add(t, p && p[0] === o[0] && p[1] === o[1] && p[2] === o[2] ? `rgba(${q[0]},${q[1]},${q[2]},${p[3]})` : s); }; } return g; };
  c.fillText = function (t, x, y, ...r) { const s = c.fillStyle, run = () => P.fillText.call(c, t, x, y, ...r); if (!live() || typeof s !== "string" || !String(t).trim()) return run();
    const k = c._tk || "", key = k ? `t|${k}|${s}` : `t|~${String(t).slice(0, 18)}|${s}`, w = c.measureText(t).width, px = +(/(\d+)px/.exec(c.font) || [0, 30])[1], al = c.textAlign, L = al === "center" ? x - w / 2 : al === "right" || (al === "start" && c.direction === "rtl") || (al === "end" && c.direction !== "rtl") ? x - w : x;
    if (c._colp) { COL.texts.push({ key, k, col: colHex(colParse(s)) }); if (inRect(L - 6, y - px, w + 12, px * 1.3)) hit(key, s, "text", k); }
    if (c._colm[key]) return use(key, s, "fillStyle", run);
    if (Object.keys(c._colm).length && !c._colp) { const f = colFix(c, colParse(s), c.getTransform(), L, y - px * .35, w); if (f) { c.fillStyle = f; try { return run(); } finally { c.fillStyle = s; } } } return run(); };
}
// لو لون الشريط اتغيّر والكلام اللي عليه بقى مش مقروء: نقلبه أبيض أو أسود لوحده
function colBack(c, T, x, y, w) { try { const a = [0, 0, 0]; let n = 0; for (const f of [.04, .35, .65, .96]) { const X = T.a * (x + w * f) + T.c * y + T.e, Y = T.b * (x + w * f) + T.d * y + T.f; if (X < 0 || Y < 0 || X >= c.canvas.width || Y >= c.canvas.height) continue; const d = c.getImageData(X | 0, Y | 0, 1, 1).data; if (d[3] < 200) continue; a[0] += d[0]; a[1] += d[1]; a[2] += d[2]; n++; } return n ? a.map(v => v / n) : null; } catch { return null; } }
function colFix(c, fg, T, x, y, w) { const b = colBack(c, T, x, y, w); if (!b || colCon(fg, b) >= 1.9) return null; const p = colParse(CG.paper), i = colParse(CG.ink); return colCon(p, b) >= colCon(i, b) ? CG.paper : CG.ink; }

// اللوجو ثابت بألوانه، وبس بيتقلب فاتح/غامق حسب اللي تحته
{ const L = cgLogo, M = cgMark; const lock = (c, f) => { c._nocol = (c._nocol || 0) + 1; try { return f(); } finally { c._nocol--; } };
  cgMark = function (c, ...r) { return lock(c, () => M(c, ...r)); };
  cgLogo = function (c, x, y, s = 26, tone = "dark") { if (c._colm && Object.keys(c._colm).length && tone !== "orange") { const b = colBack(c, c.getTransform(), x, y, s * 11), fg = colParse(tone === "dark" ? CG.paper : CG.ink); if (b && colCon(fg, b) < 2.2) tone = tone === "dark" ? "light" : "dark"; } return lock(c, () => L(c, x, y, s, tone)); }; }

function colDraw(x, t) { colHook(x); x._colm = colMap(); x._coln = {}; x._colbg = null; try { t.draw(x, { ...SOC.data, _pos: SOC.pos }, SOC.imgs, CG_ACC[SOC.acc]); } finally { x._colm = null; } }
function colProbe(p) { // نرسم البنر على جنب ونشوف إيه اللي تحت الصباع
  const t = TPL[SOC.tpl], c = document.createElement("canvas"), x = c.getContext("2d"); c.width = t.size[0]; c.height = t.size[1]; COL.probe = []; COL.texts = []; x._colp = p; const ph = CG_PHOTOS.slice(), hi = CG_HIT.slice(), im = CG_IMGS; colDraw(x, t); CG_PHOTOS.splice(0, 1e3, ...ph); CG_HIT.splice(0, 1e3, ...hi); CG_IMGS = im; const r = COL.probe; COL.probe = null; return r;
}
const colClose = () => { COL.open?.remove(); COL.open = null; };
window.colSet = (key, v) => { const m = colMap(); v ? m[key] = v : delete m[key]; drawSoc(); COL.open?.querySelectorAll(".colrow").forEach(r => { if (r.dataset.key === key) { const now = v || r.dataset.col; r.querySelector("input").value = now.toLowerCase(); r.querySelectorAll("[data-c]").forEach(b => b.style.outline = b.dataset.c === now ? "3px solid #11A89B" : "none"); } }); };
window.colReset = () => { COL.map[SOC.tpl] = {}; colClose(); drawSoc(); };
function colTap(p) {
  colClose(); if (!SOC.tpl || cutTargets(SOC.cuts).some(t => t.id === CG_SEL)) return; const H = colProbe(p), top = H[H.length - 1]; if (!top || top.kind === "photo") return;
  const rows = [], add = (h, n) => { if (h && !rows.some(r => r.key === h.key)) rows.push({ ...h, n }); };
  if (top.kind === "text") { const same = top.k ? COL.texts.filter(t => t.k === top.k) : [top], cnt = {}; same.forEach(t => cnt[t.key] = (cnt[t.key] || 0) + 1); const L = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).map(k => same.find(t => t.key === k)); L.forEach((t, i) => add(t, i === 0 ? "لون الكلام" : "لون العبارة المهمة")); }
  const below = H.filter(h => h.kind !== "text"), sh = below[below.length - 1]; if (sh && sh.kind === "shape") add(sh, sh.key === "bg" ? "لون الخلفية" : top.kind === "text" ? "لون اللي ورا الكلام" : "لون الشكل"); if (!rows.length) return;
  const c = $("#soc"), wrap = c.parentNode, k = c.getBoundingClientRect().width / c.width, d = document.createElement("div"), m = colMap(); d.id = "colpop"; d.dir = "rtl";
  d.style.cssText = "position:absolute;z-index:20;width:264px;max-width:calc(100% - 8px);background:#1D1F26;border:1px solid #4A4D57;border-radius:12px;padding:10px;line-height:1.5;box-shadow:0 10px 30px rgba(0,0,0,.5);text-align:right";
  d.innerHTML = rows.map(r => { const now = m[r.key] || r.col; return `<div class="colrow" data-key="${esc(r.key)}" data-col="${r.col}" style="margin-bottom:8px"><b style="font-size:13px">${r.n}</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;align-items:center">${COL_SW.map(([h, n]) => `<button type="button" title="${n}" aria-label="${n}" data-c="${h}" style="width:32px;height:32px;padding:0;border-radius:8px;border:1px solid #6A6D77;cursor:pointer;background:${h};outline:${now === h ? "3px solid #11A89B" : "none"}"></button>`).join("")}<label title="أي لون" style="width:32px;height:32px;border-radius:8px;overflow:hidden;border:1px solid #6A6D77;cursor:pointer;position:relative;background:conic-gradient(red,#ff0,lime,cyan,blue,#f0f,red)"><input type="color" aria-label="أي لون" value="${now.toLowerCase()}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer"></label><button type="button" class="btn ghost" data-o="1" style="padding:4px 10px">الأصلي</button></div></div>`; }).join("") + `<div style="display:flex;gap:6px"><button type="button" class="btn" data-x="1" style="flex:1">تم</button><button type="button" class="btn ghost" onclick="colReset()">كل الألوان الأصلية</button></div>`;
  d.querySelectorAll(".colrow").forEach(r => { const key = r.dataset.key; r.querySelectorAll("[data-c]").forEach(b => b.onclick = () => colSet(key, b.dataset.c)); r.querySelector("[data-o]").onclick = () => colSet(key, null); r.querySelector("input").oninput = e => colSet(key, e.target.value.toUpperCase()); }); d.querySelector("[data-x]").onclick = colClose;
  wrap.appendChild(d); COL.open = d; const W = wrap.clientWidth, HH = c.getBoundingClientRect().height, h = d.offsetHeight, x = p[0] * k, y = p[1] * k; d.style.left = Math.max(4, Math.min(W - d.offsetWidth - 4, x - d.offsetWidth / 2)) + "px"; d.style.top = (y - h - 34 > -150 ? y - h - 34 : Math.min(HH - h - 4, y + 40)) + "px";
}
