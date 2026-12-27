/* محرر البنرات — كايرو جلوب: طبقات، سحب، تكبير وتصغير، أحجام بالأرقام، خلفية، صفحات كاروسيل، تصدير */
"use strict";
const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));
const SW = ["#14151A", "#22242B", "#F4F1EA", "#FFFFFF", "#FF4D2E", "#C7361C", "#11A89B", "#A99BFF", "#243456", "#B8B4AA", "#5B5A60", "#000000"];
const FONTS = ["Cairo", "Tajawal", "Changa", "El Messiri", "Reem Kufi", "Amiri", "Lora"];
const S = { pages: [], cur: 0, sel: null, scale: .5, pan: false, editing: null, hist: [], fut: [], tab: "t" };
const pg = () => S.pages[S.cur];
const L = id => pg().layers.find(l => l.id === id);
const toast = m => { const t = $("#toast"); t.textContent = m; t.style.display = "block"; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = "none", 1800); };

/* ---------- الحالة والرجوع ---------- */
function snap() { S.hist.push(JSON.stringify({ p: S.pages, c: S.cur })); if (S.hist.length > 80) S.hist.shift(); S.fut = []; persist(); }
function undo() { if (!S.hist.length) return; S.fut.push(JSON.stringify({ p: S.pages, c: S.cur })); const o = JSON.parse(S.hist.pop()); S.pages = o.p; S.cur = Math.min(o.c, S.pages.length - 1); S.sel = null; renderAll(); }
function redo() { if (!S.fut.length) return; S.hist.push(JSON.stringify({ p: S.pages, c: S.cur })); const o = JSON.parse(S.fut.pop()); S.pages = o.p; S.cur = o.c; S.sel = null; renderAll(); }
let _pt; function persist() { clearTimeout(_pt); _pt = setTimeout(() => { try { localStorage.setItem("cg_editor", JSON.stringify({ p: S.pages, c: S.cur })); } catch (e) { } }, 400); }

/* ---------- رسم الطبقات ---------- */
const fillCSS = l => l.g ? `linear-gradient(${l.g.ang}deg, ${l.g.a}, ${l.g.b})` : l.fill;
const radCSS = r => typeof r === "number" ? r + "px" : (r || 0);
function bgCSS(el, bg, w, h) {
  el.style.background = ""; el.innerHTML = "";
  if (bg.type === "color") el.style.background = bg.color;
  else if (bg.type === "gradient") el.style.background = `linear-gradient(${bg.ang || 180}deg, ${bg.a}, ${bg.b})`;
  else if (bg.type === "image") { el.style.background = bg.color || "#14151A"; if (bg.src) { const im = new Image(); im.src = bg.src; im.className = "bgimg"; im.style.cssText = "position:absolute;max-width:none;" + (bg.blur ? `filter:blur(${bg.blur}px);` : ""); im.onload = () => placeImg(im, w, h, bg); if (im.complete) placeImg(im, w, h, bg); el.appendChild(im); }
    if (bg.dim) { const d = document.createElement("div"); d.style.cssText = `position:absolute;inset:0;background:rgba(20,21,26,${bg.dim})`; el.appendChild(d); } }
}
function placeImg(im, w, h, o) { const iw = im.naturalWidth || 1, ih = im.naturalHeight || 1, s = Math.max(w / iw, h / ih) * (o.zoom || 1); const dw = iw * s, dh = ih * s;
  im.style.width = dw + "px"; im.style.height = dh + "px"; im.style.left = (w - dw) * (o.px ?? .5) + "px"; im.style.top = (h - dh) * (o.py ?? .5) + "px"; if (o.flip) im.style.transform = "scaleX(-1)"; else im.style.transform = ""; }
function textHTML(l) {
  let inner = l.html;
  if (l.ibg) inner = `<span class="ib" style="background:${l.ibg};padding:${l.pad * .35}px ${l.pad}px;border-radius:${l.trad}px">${inner}</span>`;
  return inner;
}
function layerEl(l, live = true) {
  const e = document.createElement("div"); e.className = "L " + l.type + (l.locked && live ? " locked" : ""); e.dataset.id = l.id;
  e.style.cssText += `left:${l.x}px;top:${l.y}px;width:${l.w}px;opacity:${l.op ?? 1};` + (l.type === "text" ? "" : `height:${l.h}px;`);
  let tf = []; if (l.rot) tf.push(`rotate(${l.rot}deg)`); if (l.skew) tf.push(`skewX(${l.skew}deg)`); if (l.flipH) tf.push("scaleX(-1)"); if (tf.length) e.style.transform = tf.join(" ");
  if (l.hidden) e.style.display = "none";
  if (l.shadow) e.style.filter = `drop-shadow(0 ${l.shadow / 2}px ${l.shadow}px rgba(0,0,0,.55))`;
  if (l.type === "rect") { e.style.background = fillCSS(l); e.style.borderRadius = radCSS(l.rad); if (l.bw) e.style.border = `${l.bw}px solid ${l.border}`; }
  else if (l.type === "text") {
    const t = document.createElement("div"); t.className = "tx" + (l.list ? " lst" + (l.list === "square" ? " sq" : "") : ""); t.dir = l.dir || "rtl";
    t.style.cssText = `font-family:'${l.font}',Cairo;font-size:${l.size}px;font-weight:${l.weight};color:${l.color};line-height:${l.lh};text-align:${l.align};letter-spacing:${l.ls || 0}px;--lh:${l.lh};--bc:${l.bcol || "#FF4D2E"};`
      + (l.ul ? `text-decoration:underline;text-decoration-color:${l.ul};text-decoration-thickness:${l.ulw}px;text-underline-offset:${Math.round(l.size * .22)}px;text-decoration-skip-ink:none;` : "")
      + (l.tstroke ? `-webkit-text-stroke:${l.tstroke}px ${l.tstrokeC || "#000"};paint-order:stroke fill;` : "");
    t.innerHTML = textHTML(l); e.appendChild(t);
  } else if (l.type === "image") {
    e.style.borderRadius = radCSS(l.rad); const box = document.createElement("div"); box.className = "in"; box.style.borderRadius = radCSS(l.rad); if (l.bw) e.style.boxShadow = `0 0 0 ${l.bw}px ${l.border}`;
    if (l.src) { const im = new Image(); im.src = l.src; im.draggable = false; im.onload = () => placeImg(im, l.w, l.h, l); if (im.complete) placeImg(im, l.w, l.h, l); box.appendChild(im); if (l.filter) im.style.filter = l.filter; }
    else box.innerHTML = `<div class="empty">اسحب صورتك هنا</div>`;
    e.appendChild(box);
  } else if (l.type === "chart") {
    e.innerHTML = chartSVG(l);
  } else if (l.type === "logo") {
    const dark = l.tone !== "light" && l.tone !== "orange", fg = dark ? "#F4F1EA" : "#14151A", dot = l.tone === "orange" ? "#14151A" : "#FF4D2E", h = l.h;
    const mark = `<svg width="${h}" height="${h}" viewBox="0 0 40 40" style="flex:none"><path d="M29.9 10.1A14 14 0 1 0 29.9 29.9" fill="none" stroke="${fg}" stroke-width="7"/><circle cx="20" cy="20" r="5" fill="${dot}"/></svg>`;
    e.style.display = l.hidden ? "none" : "flex"; e.style.alignItems = "center"; e.style.direction = "ltr"; e.style.gap = h * .3 + "px"; e.style.whiteSpace = "nowrap"; e.style.color = fg;
    e.innerHTML = l.mode === "mark" ? mark : `${mark}<span style="font-family:Lora,serif;font-weight:700;font-size:${h * .78}px">Cairo Globe</span><span style="width:2px;height:${h * .8}px;background:${fg};opacity:.55"></span><span style="font-family:Cairo;font-weight:700;font-size:${h * .62}px">كايرو جلوب</span>`;
  }
  return e;
}
/* رسم بياني: أعمدة، أعمدة أفقية، خط، دونات، دايرة */
const PAL = ["#FF4D2E", "#11A89B", "#A99BFF", "#F4F1EA", "#C7361C", "#B8B4AA", "#243456", "#5B5A60"];
function chartRows(l) { return String(l.data || "").split("\n").map(r => r.split(/[|،,:]/)).filter(r => r.length >= 2).map(([a, b]) => ({ label: a.trim(), v: parseFloat(String(b).replace(/[^\d.\-]/g, "")) || 0 })).slice(0, 12); }
function chartSVG(l) {
  const W = l.w, H = l.h, R = chartRows(l), fs = l.fs || 26, u = l.unit || "", col = l.col || "#FF4D2E", hc = l.hcol || "", tc = l.tcol || "#F4F1EA", n = Math.max(1, R.length), mx = Math.max(1, ...R.map(r => r.v));
  const T = (x, y, t, o = "") => `<text x="${x}" y="${y}" font-family="Cairo" font-size="${fs}" font-weight="800" fill="${tc}" text-anchor="middle" direction="rtl" ${o}>${esc(t)}</text>`;
  const fmt = v => (Math.round(v * 10) / 10).toLocaleString("en") + (u ? " " + u : "");
  let g = "";
  if (l.kind === "hbar") { const lw = l.lw || W * .32, rowH = H / n, bh = rowH * .6;
    R.forEach((r, i) => { const y = i * rowH + (rowH - bh) / 2, bw = (W - lw - fs * 4) * r.v / mx, c = hc && r.v === mx ? hc : col;
      g += `<rect x="${W - lw - bw}" y="${y}" width="${bw}" height="${bh}" rx="${bh * .18}" fill="${c}"/>` + T(W - lw / 2, y + bh * .68, r.label) + `<text x="${W - lw - bw - 12}" y="${y + bh * .68}" font-family="Cairo" font-size="${fs}" font-weight="900" fill="${tc}" text-anchor="end">${esc(fmt(r.v))}</text>`; });
  } else if (l.kind === "line") { const top = fs * 2, bot = fs * 2.4, ch = H - top - bot, step = W / n;
    const pts = R.map((r, i) => [W - step * (i + .5), top + ch * (1 - r.v / mx)]);
    g += `<line x1="0" y1="${top + ch}" x2="${W}" y2="${top + ch}" stroke="${tc}" stroke-opacity=".25" stroke-width="2"/><polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${col}" stroke-width="${Math.max(4, fs / 4)}" stroke-linejoin="round" stroke-linecap="round"/>`;
    pts.forEach(([x, y], i) => { g += `<circle cx="${x}" cy="${y}" r="${fs / 3}" fill="${hc && R[i].v === mx ? hc : col}" stroke="${tc}" stroke-width="3"/>` + T(x, y - fs * .7, fmt(R[i].v)) + T(x, H - fs * .6, R[i].label, `fill-opacity=".8"`); });
  } else if (l.kind === "donut" || l.kind === "pie") { const tot = R.reduce((a, r) => a + r.v, 0) || 1, S = Math.min(H, W * .55), cx = S / 2, cy = H / 2, ro = S / 2 - 4, ri = l.kind === "donut" ? ro * .58 : 0; let a0 = -Math.PI / 2;
    R.forEach((r, i) => { const a1 = a0 + r.v / tot * Math.PI * 2, big = a1 - a0 > Math.PI ? 1 : 0, c = PAL[i % PAL.length], P = (rr, a) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
      const [x0, y0] = P(ro, a0), [x1, y1] = P(ro, a1), [x2, y2] = P(ri, a1), [x3, y3] = P(ri, a0);
      g += ri ? `<path d="M${x0} ${y0}A${ro} ${ro} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${ri} ${ri} 0 ${big} 0 ${x3} ${y3}Z" fill="${c}"/>` : `<path d="M${cx} ${cy}L${x0} ${y0}A${ro} ${ro} 0 ${big} 1 ${x1} ${y1}Z" fill="${c}"/>`; a0 = a1;
      const ly = (H - n * fs * 1.7) / 2 + i * fs * 1.7 + fs; g += `<rect x="${W - fs}" y="${ly - fs * .75}" width="${fs * .8}" height="${fs * .8}" rx="4" fill="${c}"/><text x="${W - fs * 1.5}" y="${ly}" font-family="Cairo" font-size="${fs}" font-weight="800" fill="${tc}" text-anchor="start" direction="rtl" unicode-bidi="plaintext">${esc(r.label)}: ${esc(fmt(r.v))}${l.pct ? ` · ${Math.round(r.v / tot * 100)}%` : ""}</text>`; });
    if (ri && l.center) g += T(cx, cy + fs * .35, l.center, `font-size="${fs * 1.6}" font-weight="900"`);
  } else { const top = fs * 1.8, bot = fs * 2.4, ch = H - top - bot, step = W / n, bw = step * .62;
    R.forEach((r, i) => { const x = W - step * (i + 1) + (step - bw) / 2, h = ch * r.v / mx, c = hc && r.v === mx ? hc : col;
      g += `<rect x="${x}" y="${top + ch - h}" width="${bw}" height="${h}" rx="${Math.min(14, bw * .12)}" fill="${c}"/>` + T(x + bw / 2, top + ch - h - fs * .4, fmt(r.v), `font-weight="900"`) + T(x + bw / 2, H - fs * .6, r.label, `fill-opacity=".85"`); });
    g += `<line x1="0" y1="${top + ch}" x2="${W}" y2="${top + ch}" stroke="${tc}" stroke-opacity=".3" stroke-width="2"/>`; }
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="display:block;overflow:visible">${g}</svg>`;
}
function renderPage(p, host, live) {
  host.style.width = p.w + "px"; host.style.height = p.h + "px"; host.innerHTML = "";
  const bg = document.createElement("div"); bg.style.cssText = "position:absolute;inset:0;overflow:hidden"; bgCSS(bg, p.bg, p.w, p.h); host.appendChild(bg);
  p.layers.forEach(l => host.appendChild(layerEl(l, live)));
}

/* ---------- الشاشة ---------- */
function renderStage() { const st = $("#stage"); renderPage(pg(), st, true); const sel = document.createElement("div"); sel.id = "sel"; st.appendChild(sel); drawSel(); }
function fit() { const w = $("#wrap"), p = pg(); S.scale = Math.min((w.clientWidth - 60) / p.w, (w.clientHeight - 60) / p.h); applyScale(); }
function applyScale() { const p = pg(); $("#stageBox").style.transform = `scale(${S.scale}) translate(${-p.w / 2}px,${-p.h / 2}px)`; }
function bbox(l) { const el = $(`#stage .L[data-id="${l.id}"]`); return { x: l.x, y: l.y, w: l.w, h: el ? el.offsetHeight : l.h }; }
function drawSel() {
  const s = $("#sel"); if (!s) return; const l = S.sel && L(S.sel); if (!l || l.hidden) { s.style.display = "none"; return; }
  const b = bbox(l); s.style.display = "block"; s.className = S.pan ? "pan" : ""; s.style.left = b.x + "px"; s.style.top = b.y + "px"; s.style.width = b.w + "px"; s.style.height = b.h + "px";
  s.style.transform = l.rot ? `rotate(${l.rot}deg)` : ""; const k = 1 / S.scale;
  s.style.outlineWidth = 2 * k + "px";
  s.innerHTML = l.locked || S.pan ? "" : ["nw", "n", "ne", "e", "se", "s", "sw", "w"].map(h => { const pos = { nw: [0, 0], n: [50, 0], ne: [100, 0], e: [100, 50], se: [100, 100], s: [50, 100], sw: [0, 100], w: [0, 50] }[h];
    return `<div class="h" data-h="${h}" style="left:${pos[0]}%;top:${pos[1]}%;transform:scale(${k});cursor:${h}-resize"></div>`; }).join("") + `<div class="h rot" data-h="rot" style="left:50%;top:${-40 * k}px;transform:scale(${k})"></div>`;
}
function updateEl(l) { const el = $(`#stage .L[data-id="${l.id}"]`); if (!el) return; const n = layerEl(l, true); el.replaceWith(n); drawSel(); }

/* ---------- الماوس: تحريك، تكبير، تدوير، تحريك الصورة جوه الإطار ---------- */
let drag = null;
const toStage = e => { const r = $("#stage").getBoundingClientRect(); return { x: (e.clientX - r.left) / S.scale, y: (e.clientY - r.top) / S.scale }; };
$("#wrap").addEventListener("pointerdown", e => {
  if (S.editing && e.target.closest(".tx[contenteditable=true]")) return;
  if (S.editing) endEdit();
  const h = e.target.closest("#sel .h"), m = toStage(e);
  if (h) { const l = L(S.sel); drag = { mode: h.dataset.h, l, o: clone(l), m, bh: bbox(l).h }; e.preventDefault(); $("#wrap").setPointerCapture(e.pointerId); return; }
  const le = e.target.closest("#stage .L");
  if (!le) { if (!e.target.closest("#stage")) { select(null); } else select(null); return; }
  const l = L(le.dataset.id); if (!l) return;
  if (S.sel !== l.id) { S.pan = false; select(l.id); }
  if (l.locked) return;
  drag = { mode: S.pan && l.type === "image" ? "pan" : "move", l, o: clone(l), m, bh: bbox(l).h }; $("#wrap").setPointerCapture(e.pointerId); e.preventDefault();
});
$("#wrap").addEventListener("pointermove", e => {
  if (!drag) return; const m = toStage(e), l = drag.l, o = drag.o; let dx = m.x - drag.m.x, dy = m.y - drag.m.y; const p = pg();
  if (drag.mode === "move") { let nx = o.x + dx, ny = o.y + dy; const w = o.w, h = drag.bh, g = []; const T = 8 / S.scale;
    if (!e.altKey) { [[nx + w / 2, p.w / 2, "v", v => nx = v - w / 2], [nx, 0, "v", v => nx = v], [nx + w, p.w, "v", v => nx = v - w], [nx, 64, "v", v => nx = v], [nx + w, p.w - 64, "v", v => nx = v - w],
      [ny + h / 2, p.h / 2, "h", v => ny = v - h / 2], [ny, 0, "h", v => ny = v], [ny + h, p.h, "h", v => ny = v - h]].forEach(([a, b, d, f]) => { if (Math.abs(a - b) < T) { f(b); g.push([d, b]); } }); }
    l.x = Math.round(nx); l.y = Math.round(ny); guides(g); }
  else if (drag.mode === "pan") { const r = Math.max(l.w, l.h); l.px = Math.min(1, Math.max(0, o.px - dx / (r * (l.zoom || 1)))); l.py = Math.min(1, Math.max(0, o.py - dy / (r * (l.zoom || 1)))); }
  else if (drag.mode === "rot") { const b = bbox(l), cx = b.x + b.w / 2, cy = b.y + b.h / 2; let a = Math.atan2(m.y - cy, m.x - cx) * 180 / Math.PI + 90; if (!e.shiftKey) { const s = Math.round(a / 15) * 15; if (Math.abs(a - s) < 4) a = s; } l.rot = Math.round(a); }
  else { const hm = drag.mode, r = (o.rot || 0) * Math.PI / 180; const lx = dx * Math.cos(r) + dy * Math.sin(r), ly = -dx * Math.sin(r) + dy * Math.cos(r);
    let x = o.x, y = o.y, w = o.w, h = o.type === "text" ? drag.bh : o.h;
    if (hm.includes("e")) w = o.w + lx; if (hm.includes("w")) { w = o.w - lx; x = o.x + lx; }
    if (hm.includes("s")) h = (o.type === "text" ? drag.bh : o.h) + ly; if (hm.includes("n")) { h = (o.type === "text" ? drag.bh : o.h) - ly; y = o.y + ly; }
    const corner = hm.length === 2;
    if (o.type === "text" && corner) { // الزاوية في النص = تكبير الخط نفسه
      const k = Math.max(.15, w / o.w); l.size = Math.max(8, Math.round(o.size * k)); l.w = Math.round(o.w * k); l.x = Math.round(hm.includes("w") ? o.x + o.w - l.w : o.x); l.y = Math.round(hm.includes("n") ? o.y + drag.bh - drag.bh * k : o.y); if (o.pad) l.pad = Math.round(o.pad * k); if (o.ulw) l.ulw = Math.max(1, Math.round(o.ulw * k)); }
    else if ((o.type === "image" || o.type === "logo" || e.shiftKey) && corner && !(o.type === "image" && e.shiftKey)) { const k = Math.max(w / o.w, h / o.h); l.w = Math.round(o.w * k); l.h = Math.round(o.h * k); l.x = Math.round(hm.includes("w") ? o.x + o.w - l.w : o.x); l.y = Math.round(hm.includes("n") ? o.y + o.h - l.h : o.y); }
    else { l.w = Math.max(10, Math.round(w)); l.x = Math.round(x); if (o.type !== "text") { l.h = Math.max(2, Math.round(h)); l.y = Math.round(y); } }
    if (l.type === "logo") l.h = l.mode === "full" ? Math.round(l.w / 7.6) : l.w; }
  updateEl(l); propsLive();
});
$("#wrap").addEventListener("pointerup", () => { if (drag) { const ch = JSON.stringify(drag.l) !== JSON.stringify(drag.o); if (ch) { const cur = clone(drag.l); Object.assign(drag.l, drag.o); snap(); Object.assign(drag.l, cur); persist(); renderProps(); thumbs(); } drag = null; guides([]); } });
$("#wrap").addEventListener("dblclick", e => { const le = e.target.closest("#stage .L"); if (!le) return; const l = L(le.dataset.id); if (!l || l.locked) return;
  if (l.type === "text") startEdit(l); else if (l.type === "image") { S.pan = !S.pan; drawSel(); renderProps(); toast(S.pan ? "حرّك الصورة جوه الإطار — دبل كليك تاني للخروج" : "خلصت تحريك الصورة"); } });
$("#wrap").addEventListener("wheel", e => { e.preventDefault(); const l = S.sel && L(S.sel);
  if (l && l.type === "image" && (S.pan || e.altKey)) { l.zoom = Math.min(5, Math.max(1, (l.zoom || 1) * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); updateEl(l); propsLive(); clearTimeout(S._wz); S._wz = setTimeout(() => { snap(); }, 500); return; }
  S.scale = Math.min(3, Math.max(.1, S.scale * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); applyScale(); drawSel(); }, { passive: false });
function guides(g) { document.querySelectorAll(".guide").forEach(x => x.remove()); const st = $("#stage"), p = pg(), k = 1 / S.scale;
  g.forEach(([d, v]) => { const e = document.createElement("div"); e.className = "guide"; if (d === "v") e.style.cssText = `left:${v}px;top:0;width:${k}px;height:${p.h}px`; else e.style.cssText = `top:${v}px;left:0;height:${k}px;width:${p.w}px`; st.appendChild(e); }); }

/* تعديل النص مكانه */
function startEdit(l) { S.editing = l.id; const t = $(`#stage .L[data-id="${l.id}"] .tx`); if (l.ibg) t.innerHTML = l.html; t.contentEditable = "true"; t.focus(); document.getSelection().selectAllChildren(t); $("#sel").style.display = "none"; }
function endEdit() { const l = L(S.editing); S.editing = null; if (!l) return; const t = $(`#stage .L[data-id="${l.id}"] .tx`); if (!t) return; t.contentEditable = "false"; const h = t.innerHTML; if (h !== l.html) { snap(); l.html = h; } updateEl(l); renderProps(); thumbs(); }
function colorSel(col) { if (!S.editing) { toast("دبل كليك على النص وحدد الكلمة الأول"); return; } document.execCommand("styleWithCSS", false, true); document.execCommand("foreColor", false, col); }
function boldSel() { if (S.editing) document.execCommand("bold"); }

/* ---------- لوحة الخصائص ---------- */
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function fnum(lbl, key, o = {}) { return `<div class="fr"><label>${lbl}</label><input type="number" data-k="${key}" step="${o.step || 1}" ${o.min != null ? `min="${o.min}"` : ""} ${o.max != null ? `max="${o.max}"` : ""} value="${o.v}">${o.range ? `<input type="range" data-k="${key}" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.v}">` : ""}</div>`; }
function fcol(lbl, key, v) { return `<div class="fr"><label>${lbl}</label><input type="color" data-k="${key}" value="${toHex(v)}"><input type="text" data-k="${key}" value="${esc(v)}"></div><div class="sw" data-sw="${key}">${SW.map(c => `<b style="background:${c}" data-c="${c}"></b>`).join("")}</div>`; }
function fsel(lbl, key, v, opts) { return `<div class="fr"><label>${lbl}</label><select data-k="${key}">${opts.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? "selected" : ""}>${b}</option>`).join("")}</select></div>`; }
function toHex(c) { if (!c) return "#000000"; if (/^#[0-9a-f]{6}$/i.test(c)) return c; const m = String(c).match(/rgba?\(([^)]+)\)/); if (m) { const [r, g, b] = m[1].split(",").map(x => parseFloat(x)); return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, "0")).join(""); } return "#000000"; }
function renderProps() {
  const P = $("#props"), l = S.sel && L(S.sel), p = pg();
  if (!l) {
    const bg = p.bg;
    P.innerHTML = `<div class="ph"><h4>الصفحة والخلفية</h4>
     ${fsel("نوع الخلفية", "bg.type", bg.type, [["color", "لون"], ["gradient", "تدرّج"], ["image", "صورة"]])}
     ${bg.type === "color" ? fcol("اللون", "bg.color", bg.color) : ""}
     ${bg.type === "gradient" ? fcol("من", "bg.a", bg.a || "#14151A") + fcol("إلى", "bg.b", bg.b || "#243456") + fnum("الزاوية", "bg.ang", { v: bg.ang || 180, min: 0, max: 360, range: 1 }) : ""}
     ${bg.type === "image" ? `<div class="btns"><label class="tb">اختار صورة الخلفية<input type="file" accept="image/*" hidden onchange="bgImage(this)"></label></div>
       ${fnum("التكبير %", "bg.zoom%", { v: Math.round((bg.zoom || 1) * 100), min: 100, max: 400, range: 1 })}${fnum("يمين/شمال", "bg.px%", { v: Math.round((bg.px ?? .5) * 100), min: 0, max: 100, range: 1 })}${fnum("فوق/تحت", "bg.py%", { v: Math.round((bg.py ?? .5) * 100), min: 0, max: 100, range: 1 })}
       ${fnum("تغميق %", "bg.dim%", { v: Math.round((bg.dim || 0) * 100), min: 0, max: 95, range: 1 })}${fnum("تغبيش", "bg.blur", { v: bg.blur || 0, min: 0, max: 40, range: 1 })}` : ""}
     <div class="g2">${fnum("ع", "pw", { v: p.w, min: 200 })}${fnum("ط", "ph", { v: p.h, min: 200 })}</div>
     <p class="hint">• دوس على أي عنصر في البنر عشان تتحكم فيه.<br>• دبل كليك على النص تكتب فيه، وحدد كلمة ولوّنها.<br>• دبل كليك على الصورة تحركها جوه الإطار، وعجلة الماوس تكبّرها.<br>• زاوية النص بتكبّر الخط، والجوانب بتغيّر العرض.<br>• <bdi>Shift</bdi> مع السحب يحافظ على النسبة، و<bdi>Alt</bdi> يلغي المغناطيس.<br>• الأسهم تحرّك العنصر، و<bdi>Delete</bdi> تمسحه، و<bdi>Ctrl+D</bdi> تنسخه، و<bdi>Ctrl+Z</bdi> ترجع.</p></div>`;
    bindProps(P, null); return;
  }
  let h = `<div class="ph"><h4>${esc(l.name)} <span class="hint">${{ text: "نص", rect: "شكل", image: "صورة", logo: "لوجو", chart: "رسم بياني" }[l.type]}</span></h4>
   <div class="fr"><label>الاسم</label><input type="text" data-k="name" value="${esc(l.name)}"></div>
   <div class="g2">${fnum("س", "x", { v: l.x })}${fnum("ص", "y", { v: l.y })}${fnum("ع", "w", { v: l.w, min: 1 })}${l.type !== "text" ? fnum("ط", "h", { v: l.h, min: 1 }) : ""}</div>
   ${fnum("تدوير°", "rot", { v: l.rot || 0, min: -180, max: 180, range: 1 })}${fnum("الشفافية %", "op%", { v: Math.round((l.op ?? 1) * 100), min: 0, max: 100, range: 1 })}
   ${fnum("ظل", "shadow", { v: l.shadow || 0, min: 0, max: 60, range: 1 })}
   <div class="btns"><button onclick="align('r')">⇥ يمين</button><button onclick="align('c')">⇹ وسط</button><button onclick="align('l')">⇤ شمال</button><button onclick="align('m')">⇕ نص الارتفاع</button></div>
   <div class="btns"><button onclick="order(1)">⬆ لقدّام</button><button onclick="order(-1)">⬇ لورا</button><button onclick="dup()">⧉ نسخة</button><button onclick="toggle('locked')">${l.locked ? "🔓 فك القفل" : "🔒 قفل"}</button><button onclick="del()">🗑 مسح</button></div></div>`;
  if (l.type === "text") h += `<div class="ph"><h4>النص</h4>
   <div class="btns" style="margin:0 0 6px"><button onclick="startEdit(L(S.sel))">✎ اكتب في النص</button><button onclick="boldSel()"><b>B</b></button></div>
   ${fnum("حجم الخط", "size", { v: l.size, min: 6, max: 400, range: 1 })}
   ${fsel("الخط", "font", l.font, FONTS.map(f => [f, f]))}${fnum("التخانة", "weight", { v: l.weight, min: 200, max: 1000, step: 100, range: 1 })}
   ${fcol("اللون", "color", l.color)}
   <div class="fr"><label>لوّن كلمة</label><input type="text" id="kw" placeholder="اكتب الكلمة"><input type="color" id="kwc" value="#FF4D2E"><button class="tb" onclick="colorWord()">لوّن</button></div>
   <div class="sw">${SW.map(c => `<b style="background:${c}" onmousedown="event.preventDefault();colorSel('${c}')" title="لوّن الكلام المحدد"></b>`).join("")}</div><p class="hint" style="margin:0">المربعات دي بتلوّن الكلام اللي محدده وانت بتكتب.</p>
   ${fsel("المحاذاة", "align", l.align, [["right", "يمين"], ["center", "وسط"], ["left", "شمال"], ["justify", "ضبط"]])}
   ${fnum("المسافة بين السطور", "lh", { v: l.lh, min: .8, max: 3, step: .05, range: 1 })}${fnum("مسافة الحروف", "ls", { v: l.ls || 0, min: -5, max: 30, range: 1 })}
   ${fsel("قائمة نقط", "list", l.list || "", [["", "من غير"], ["dot", "نقط مدوّرة"], ["square", "مربعات"]])}${l.list ? fcol("لون النقط", "bcol", l.bcol || "#FF4D2E") : ""}
   ${fcol("خلفية السطور", "ibg", l.ibg || "")}<div class="btns"><button onclick="setK('ibg','')">من غير خلفية</button></div>${l.ibg ? fnum("الحشو", "pad", { v: l.pad, min: 0, max: 80, range: 1 }) + fnum("استدارة", "trad", { v: l.trad, min: 0, max: 80, range: 1 }) : ""}
   ${fcol("خط تحت", "ul", l.ul || "")}<div class="btns"><button onclick="setK('ul','')">من غير خط</button></div>${l.ul ? fnum("تخانة الخط", "ulw", { v: l.ulw, min: 1, max: 40, range: 1 }) : ""}
   ${fnum("حدود الحروف", "tstroke", { v: l.tstroke || 0, min: 0, max: 20, range: 1 })}${l.tstroke ? fcol("لون الحدود", "tstrokeC", l.tstrokeC || "#000000") : ""}
   ${fsel("الاتجاه", "dir", l.dir || "rtl", [["rtl", "عربي (يمين لشمال)"], ["ltr", "إنجليزي (شمال ليمين)"]])}</div>`;
  if (l.type === "rect") h += `<div class="ph"><h4>الشكل</h4>${fsel("التعبئة", "filltype", l.g ? "g" : "c", [["c", "لون"], ["g", "تدرّج"]])}
   ${l.g ? fcol("من", "g.a", l.g.a) + fcol("إلى", "g.b", l.g.b) + fnum("الزاوية", "g.ang", { v: l.g.ang, min: 0, max: 360, range: 1 }) : fcol("اللون", "fill", l.fill)}
   <div class="fr"><label>استدارة</label><input type="text" data-k="rad" value="${esc(l.rad)}"></div><p class="hint" style="margin:0">رقم واحد للكل، أو 4 أرقام: «0 72px 0 0»، أو 50% للدايرة.</p>
   ${fnum("ميلان", "skew", { v: l.skew || 0, min: -45, max: 45, range: 1 })}${fnum("حدود", "bw", { v: l.bw || 0, min: 0, max: 40, range: 1 })}${l.bw ? fcol("لون الحدود", "border", l.border || "#F4F1EA") : ""}</div>`;
  if (l.type === "image") h += `<div class="ph"><h4>الصورة</h4><div class="btns" style="margin:0 0 6px"><label class="tb">↺ غيّر الصورة<input type="file" accept="image/*" hidden onchange="replaceImg(this)"></label><button onclick="S.pan=!S.pan;drawSel();renderProps()">${S.pan ? "✓ خلصت التحريك" : "✥ حرّك جوه الإطار"}</button></div>
   ${fnum("التكبير %", "zoom%", { v: Math.round((l.zoom || 1) * 100), min: 100, max: 500, range: 1 })}${fnum("يمين/شمال", "px%", { v: Math.round((l.px ?? .5) * 100), min: 0, max: 100, range: 1 })}${fnum("فوق/تحت", "py%", { v: Math.round((l.py ?? .5) * 100), min: 0, max: 100, range: 1 })}
   <div class="fr"><label>استدارة</label><input type="text" data-k="rad" value="${esc(l.rad)}"></div>${fnum("إطار", "bw", { v: l.bw || 0, min: 0, max: 40, range: 1 })}${l.bw ? fcol("لون الإطار", "border", l.border || "#14151A") : ""}
   ${fsel("فلتر", "filter", l.filter || "", [["", "من غير"], ["grayscale(1)", "أبيض وأسود"], ["contrast(1.15) saturate(1.2)", "ألوان أقوى"], ["brightness(.7)", "أغمق"], ["sepia(.5)", "قديم"]])}
   <div class="btns"><button onclick="setK('flipH',!L(S.sel).flipH)">⇋ اقلب</button><button onclick="fillPage()">املا الصفحة</button></div><p class="hint">تقدر كمان تسحب صورة من جهازك وتسيبها على الإطار.</p></div>`;
  if (l.type === "chart") h += `<div class="ph"><h4>الرسم البياني</h4>${fsel("النوع", "kind", l.kind || "bar", [["bar", "أعمدة"], ["hbar", "أعمدة أفقية"], ["line", "خط"], ["donut", "دونات"], ["pie", "دايرة"]])}
   <label class="hint">البيانات: كل سطر «الاسم | الرقم»</label><textarea class="code" data-k="data" style="min-height:120px">${esc(l.data || "")}</textarea>
   ${fnum("حجم الخط", "fs", { v: l.fs || 26, min: 10, max: 80, range: 1 })}<div class="fr"><label>الوحدة</label><input type="text" data-k="unit" value="${esc(l.unit || "")}" placeholder="مثال: %، مليار"></div>
   ${["bar", "hbar", "line"].includes(l.kind || "bar") ? fcol("لون الأعمدة", "col", l.col || "#FF4D2E") + fcol("لون الأعلى", "hcol", l.hcol || "") + `<div class="btns"><button onclick="setK('hcol','')">نفس اللون للكل</button></div>` : `<div class="fr"><label>نص في النص</label><input type="text" data-k="center" value="${esc(l.center || "")}"></div><div class="fr"><label>نسبة مئوية</label><select data-k="pct"><option value="" ${!l.pct ? "selected" : ""}>لا</option><option value="1" ${l.pct ? "selected" : ""}>أيوه</option></select></div>`}
   ${fcol("لون الكلام", "tcol", l.tcol || "#F4F1EA")}</div>`;
  if (l.type === "logo") h += `<div class="ph"><h4>اللوجو</h4>${fsel("الشكل", "mode", l.mode, [["full", "كامل"], ["mark", "العلامة بس"]])}${fsel("اللون", "tone", l.tone, [["dark", "فاتح (على غامق)"], ["light", "غامق (على فاتح)"], ["orange", "على برتقالي"]])}</div>`;
  P.innerHTML = h; bindProps(P, l);
}
function getK(o, k) { return k.split(".").reduce((a, b) => a && a[b], o); }
function setPath(o, k, v) { const ks = k.split("."); const last = ks.pop(); const t = ks.reduce((a, b) => a[b] = a[b] || {}, o); t[last] = v; }
function bindProps(P, l) {
  let pend = false;
  const apply = (k, raw, el) => {
    if (!pend) { snap(); pend = true; setTimeout(() => pend = false, 600); }
    const tgt = l || pg(); let v = raw;
    if (el.type === "number" || el.type === "range") v = parseFloat(raw); if (isNaN(v) && (el.type === "number" || el.type === "range")) return;
    if (k.endsWith("%")) { k = k.slice(0, -1); v = v / 100; }
    if (!l) { if (k === "pw") { pg().w = v; renderAll(); return; } if (k === "ph") { pg().h = v; renderAll(); return; } setPath(pg(), k, v); if (k === "bg.type") { const b = pg().bg; if (v === "gradient") { b.a = b.a || "#14151A"; b.b = b.b || "#243456"; } renderAll(); return; } renderStage(); thumbs(); P.querySelectorAll(`[data-k="${el.dataset.k}"]`).forEach(x => { if (x !== el) x.value = el.type === "color" || x.type === "color" ? toHex(raw) : raw; }); return; }
    if (k === "filltype") { if (v === "g") l.g = { a: l.fill || "#14151A", b: "rgba(20,21,26,0)", ang: 180 }; else { l.fill = l.g ? l.g.a : l.fill; delete l.g; } updateEl(l); renderProps(); return; }
    if (k === "rad" && /^\d+$/.test(v)) v = +v;
    setPath(l, k, v); if (k === "mode" && l.type === "logo") l.w = v === "full" ? l.h * 7.6 : l.h;
    updateEl(l); if (["list", "ibg", "ul", "tstroke", "bw", "type", "mode", "kind"].includes(k) && el.tagName === "SELECT") renderProps(); else P.querySelectorAll(`[data-k="${el.dataset.k}"]`).forEach(x => { if (x !== el) x.value = x.type === "color" ? toHex(raw) : raw; });
    if (k === "name") renderLayers(); thumbsSoon();
  };
  P.querySelectorAll("[data-k]").forEach(el => { const ev = el.tagName === "SELECT" || el.type === "color" ? "input" : "input"; el.addEventListener(ev, () => apply(el.dataset.k, el.value, el)); if (el.type === "text" && ["ibg", "ul"].includes(el.dataset.k)) el.addEventListener("change", () => renderProps()); });
  P.querySelectorAll("[data-sw]").forEach(w => w.addEventListener("click", e => { const c = e.target.dataset.c; if (!c) return; const k = w.dataset.sw; const inp = P.querySelector(`input[type=text][data-k="${k}"]`); inp.value = c; apply(k, c, inp); if (["ibg", "ul"].includes(k)) renderProps(); }));
}
function propsLive() { const l = S.sel && L(S.sel); if (!l) return; ["x", "y", "w", "h", "size", "rot"].forEach(k => { document.querySelectorAll(`#props [data-k="${k}"]`).forEach(i => { if (document.activeElement !== i) i.value = l[k] ?? 0; }); });
  ["zoom", "px", "py"].forEach(k => document.querySelectorAll(`#props [data-k="${k}%"]`).forEach(i => i.value = Math.round((l[k] ?? .5) * 100))); }
function setK(k, v) { const l = L(S.sel); if (!l) return; snap(); l[k] = v; updateEl(l); renderProps(); thumbsSoon(); }
function colorWord() { const l = L(S.sel), w = $("#kw").value.trim(), c = $("#kwc").value; if (!l || !w) return; if (!l.html.includes(w)) { toast("الكلمة مش موجودة في النص"); return; } snap(); l.html = l.html.split(w).join(`<span style="color:${c}">${w}</span>`); updateEl(l); thumbsSoon(); }
function align(a) { const l = L(S.sel), p = pg(); if (!l) return; snap(); const b = bbox(l); if (a === "r") l.x = p.w - 64 - l.w; if (a === "l") l.x = 64; if (a === "c") l.x = Math.round((p.w - l.w) / 2); if (a === "m") l.y = Math.round((p.h - b.h) / 2); updateEl(l); propsLive(); thumbsSoon(); }
function order(d) { const a = pg().layers, i = a.findIndex(l => l.id === S.sel), j = i + d; if (i < 0 || j < 0 || j >= a.length) return; snap(); [a[i], a[j]] = [a[j], a[i]]; renderStage(); renderLayers(); thumbsSoon(); }
function dup() { const l = L(S.sel); if (!l) return; snap(); const n = clone(l); n.id = nid(); n.x += 30; n.y += 30; n.name += " (نسخة)"; const a = pg().layers; a.splice(a.indexOf(l) + 1, 0, n); S.sel = n.id; renderAll(); }
function del() { if (!S.sel) return; snap(); pg().layers = pg().layers.filter(l => l.id !== S.sel); S.sel = null; renderAll(); }
function toggle(k) { const l = L(S.sel); if (!l) return; snap(); l[k] = !l[k]; renderStage(); renderLayers(); renderProps(); }
function fillPage() { const l = L(S.sel), p = pg(); if (!l) return; snap(); Object.assign(l, { x: 0, y: 0, w: p.w, h: p.h, rot: 0 }); updateEl(l); renderProps(); thumbsSoon(); }
function select(id) { S.sel = id; if (!id) S.pan = false; drawSel(); renderProps(); renderLayers(); if (id && S.tab !== "l") leftTab("l"); }

/* ---------- الطبقات والقوالب والصفحات ---------- */
function renderLayers() { const box = $("#layers"); const a = pg().layers.slice().reverse();
  box.innerHTML = `<h4 style="margin:0 0 6px;font-size:13px">الطبقات <span class="hint">(اللي فوق = قدّام)</span></h4>` + a.map(l => `<div class="ly ${S.sel === l.id ? "on" : ""}" data-id="${l.id}"><i class="${l.hidden ? "off" : ""}" data-act="hidden" title="إظهار/إخفاء">👁</i><i class="${l.locked ? "" : "off"}" data-act="locked" title="قفل">🔒</i><span>${{ text: "T", rect: "■", image: "🖼", logo: "◐", chart: "📊" }[l.type]} ${esc(l.name)}</span></div>`).join("")
    + `<div class="btns"><button onclick="select(null)">الخلفية والصفحة</button></div>`;
  box.onclick = e => { const r = e.target.closest(".ly"); if (!r) return; const act = e.target.dataset.act; if (act) { const l = L(r.dataset.id); snap(); l[act] = !l[act]; renderStage(); renderLayers(); return; } select(r.dataset.id); };
}
function leftTab(t) { S.tab = t; $("#tabT").classList.toggle("on", t === "t"); $("#tabL").classList.toggle("on", t === "l"); $("#tplPane").style.display = t === "t" ? "" : "none"; $("#layers").style.display = t === "l" ? "" : "none"; }
function mini(p, w) { const box = document.createElement("div"); box.className = "th"; const k = w / p.w; box.style.width = w + "px"; box.style.height = p.h * k + "px";
  const inner = document.createElement("div"); inner.style.cssText = `position:absolute;left:0;top:0;transform:scale(${k});transform-origin:0 0;pointer-events:none`; renderPage(p, inner, false); box.appendChild(inner); return box; }
const tplPage = t => ({ w: t.w, h: t.h, bg: clone(t.bg), layers: t.layers() });
function renderTemplates() { const pane = $("#tplPane"); pane.innerHTML = ""; const groups = [...new Set(T.map(t => t.group))];
  const add = (name, page, onClick) => { const d = document.createElement("div"); d.className = "tpl"; d.appendChild(mini(page, 118)); const s = document.createElement("small"); s.textContent = name; d.appendChild(s); d.onclick = onClick; return d; };
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "دوس على قالب يتفتح في الصفحة الحالية. كل حاجة فيه تتحرك وتتعدّل."; pane.appendChild(hint);
  groups.forEach(g => { const h = document.createElement("div"); h.className = "grp"; h.textContent = g; pane.appendChild(h); const grid = document.createElement("div"); grid.className = "tpls";
    T.filter(t => t.group === g).forEach(t => grid.appendChild(add(t.name, tplPage(t), () => { snap(); S.pages[S.cur] = tplPage(t); S.sel = null; syncSize(); renderAll(); fit(); }))); pane.appendChild(grid); });
  const h = document.createElement("div"); h.className = "grp"; h.textContent = "مشاريع جاهزة"; pane.appendChild(h); const grid = document.createElement("div"); grid.className = "tpls";
  PROJECTS.forEach(pr => { const pages = pr.pages(); grid.appendChild(add(pr.name, pages[0], () => { snap(); S.pages = pages; S.cur = 0; S.sel = null; syncSize(); renderAll(); fit(); toast("كل سلايد صفحة لوحدها — حط فوقها أي نص أو صورة"); })); }); pane.appendChild(grid);
}
function thumbs() { const box = $("#pages"); box.innerHTML = ""; S.pages.forEach((p, i) => { const d = document.createElement("div"); d.className = "pg" + (i === S.cur ? " on" : ""); d.appendChild(mini(p, p.w >= p.h ? 120 : 68)); const b = document.createElement("b"); b.textContent = i + 1; d.appendChild(b); d.onclick = () => { if (S.editing) endEdit(); S.cur = i; S.sel = null; syncSize(); renderAll(); fit(); }; box.appendChild(d); });
  box.insertAdjacentHTML("beforeend", `<div class="btns" style="display:grid;grid-template-columns:auto auto;margin:0;flex:none"><button onclick="addPage()">＋ صفحة جديدة</button><button onclick="dupPage()">⧉ نسخ الصفحة</button><button onclick="movePage(-1)">→ قدّم</button><button onclick="movePage(1)">← أخّر</button><button onclick="delPage()">🗑 مسح الصفحة</button></div>`); }
let _th; const thumbsSoon = () => { clearTimeout(_th); _th = setTimeout(thumbs, 300); };
function addPage() { snap(); const p = pg(); S.pages.splice(S.cur + 1, 0, { w: p.w, h: p.h, bg: { type: "color", color: "#14151A" }, layers: [] }); S.cur++; S.sel = null; renderAll(); }
function dupPage() { snap(); const n = clone(pg()); n.layers.forEach(l => l.id = nid()); S.pages.splice(S.cur + 1, 0, n); S.cur++; renderAll(); }
function delPage() { if (S.pages.length < 2) { toast("لازم تفضل صفحة واحدة على الأقل"); return; } snap(); S.pages.splice(S.cur, 1); S.cur = Math.max(0, S.cur - 1); S.sel = null; renderAll(); }
function movePage(d) { const j = S.cur + d; if (j < 0 || j >= S.pages.length) return; snap(); [S.pages[S.cur], S.pages[j]] = [S.pages[j], S.pages[S.cur]]; S.cur = j; thumbs(); }
function syncSize() { const p = pg(), v = p.w + "x" + p.h, s = $("#sizeSel"); if (![...s.options].some(o => o.value === v)) s.insertAdjacentHTML("beforeend", `<option value="${v}">${p.w}×${p.h}</option>`); s.value = v; }
function setSize(v) { const [w, h] = v.split("x").map(Number), p = pg(); snap(); const ky = h / p.h; p.layers.forEach(l => { l.y = Math.round(l.y * ky); if (l.type !== "text" && l.h === p.h) l.h = h; }); p.w = w; p.h = h; renderAll(); fit(); }
function renderAll() { renderStage(); renderLayers(); renderProps(); thumbs(); applyScale(); persist(); }

/* ---------- إضافة عناصر ---------- */
function center(l) { const p = pg(); l.x = Math.round((p.w - l.w) / 2); l.y = Math.round((p.h - (l.h || 100)) / 2); return l; }
function push(l) { snap(); pg().layers.push(l); S.sel = l.id; renderAll(); }
function addText() { push(center(txt("اكتب هنا", 0, 0, 700, { name: "نص جديد", size: 72, weight: 900 }))); setTimeout(() => startEdit(L(S.sel)), 50); }
function addShape(k) { const l = k === "ell" ? ell(0, 0, 300, "#FF4D2E") : k === "line" ? rect(0, 0, 400, 8, "#FF4D2E", { name: "خط" }) : k === "grad" ? grad(0, 0, pg().w, 500, "rgba(20,21,26,0)", "#14151A") : rect(0, 0, 500, 300, "#FF4D2E", { rad: 24 }); push(k === "grad" ? Object.assign(l, { x: 0, y: pg().h - 500 }) : center(l)); }
function addChart() { push(center({ id: nid(), type: "chart", name: "رسم بياني", x: 0, y: 0, w: 900, h: 560, kind: "bar", data: "2022 | 12\n2023 | 18\n2024 | 25\n2025 | 31", fs: 28, col: "#FF4D2E", hcol: "#11A89B", tcol: "#F4F1EA", op: 1, rot: 0 })); }
function addLogo() { push(center(logo(0, 0, 40))); }
function addStamp(s) { const k = s.value, n = s.selectedOptions[0].textContent; s.value = ""; if (!k) return; const w = Math.round(Math.min(pg().w, pg().h) * .3); push(img(pg().w - w - 34, 34, w, w, "stamp-" + k + ".png", { name: "ختم " + n, py: .5 })); }
function addFooter() { snap(); const p = pg(); footer(p.w, p.h).forEach(l => p.layers.push(l)); renderAll(); }
function readImg(file, max = 2200) { return new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res({ src: c.toDataURL("image/jpeg", .9), w: c.width, h: c.height }); }; im.src = r.result; }; r.readAsDataURL(file); }); }
async function addImages(inp) { for (const f of inp.files) { const d = await readImg(f); const p = pg(), k = Math.min(1, (p.w * .7) / d.w, (p.h * .7) / d.h); push(center(img(0, 0, Math.round(d.w * k), Math.round(d.h * k), d.src, { name: f.name.slice(0, 24), py: .5 }))); } inp.value = ""; }
async function replaceImg(inp) { const l = L(S.sel); if (!l || !inp.files[0]) return; const d = await readImg(inp.files[0]); snap(); l.src = d.src; l.zoom = 1; l.px = .5; l.py = .4; updateEl(l); thumbsSoon(); inp.value = ""; }
async function bgImage(inp) { if (!inp.files[0]) return; const d = await readImg(inp.files[0]); snap(); Object.assign(pg().bg, { type: "image", src: d.src, zoom: 1, px: .5, py: .5 }); renderAll(); inp.value = ""; }
// سحب صورة من الجهاز على البنر
$("#wrap").addEventListener("dragover", e => e.preventDefault());
$("#wrap").addEventListener("drop", async e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(x => x.type.startsWith("image/")); if (!f) return; const d = await readImg(f);
  const le = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains("L") && x.classList.contains("image"));
  if (le) { const l = L(le.dataset.id); snap(); l.src = d.src; l.zoom = 1; l.px = .5; updateEl(l); select(l.id); thumbsSoon(); return; }
  const p = pg(), k = Math.min(1, (p.w * .7) / d.w); push(center(img(0, 0, Math.round(d.w * k), Math.round(d.h * k), d.src, { name: f.name.slice(0, 24) }))); });

/* ---------- لوحة المفاتيح ---------- */
document.addEventListener("keydown", e => {
  if (S.editing) { if (e.key === "Escape") endEdit(); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const l = S.sel && L(S.sel);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
  if (!l) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); dup(); return; }
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); del(); return; }
  if (e.key === "Enter" && l.type === "text") { e.preventDefault(); startEdit(l); return; }
  const st = e.shiftKey ? 10 : 1, mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key];
  if (mv) { e.preventDefault(); if (!S._kn) { snap(); S._kn = 1; } clearTimeout(S._knT); S._knT = setTimeout(() => { S._kn = 0; thumbs(); }, 500); l.x += mv[0]; l.y += mv[1]; updateEl(l); propsLive(); }
  if (e.key === "Escape") select(null);
});
window.addEventListener("resize", () => { fit(); drawSel(); });

/* ---------- الحفظ والتصدير ---------- */
function download(name, url) { const a = document.createElement("a"); a.download = name; a.href = url; document.body.appendChild(a); a.click(); a.remove(); }
function saveProject() { const b = new Blob([JSON.stringify({ v: 1, pages: S.pages })], { type: "application/json" }); download("cairo-globe-design-" + Date.now() + ".json", URL.createObjectURL(b)); toast("اتحفظ ملف المشروع — تقدر تفتحه تاني وتكمّل"); }
function openProject(inp) { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const o = JSON.parse(r.result); snap(); S.pages = o.pages; S.cur = 0; S.sel = null; syncSize(); renderAll(); fit(); } catch (e) { toast("الملف ده مش مشروع"); } }; r.readAsText(f); inp.value = ""; }
async function pagePNG(p) {
  const host = document.createElement("div"); host.style.cssText = `position:fixed;left:-99999px;top:0;width:${p.w}px;height:${p.h}px;overflow:hidden`; const st = document.createElement("div"); st.style.position = "relative"; host.appendChild(st); document.body.appendChild(host); renderPage(p, st, false);
  await document.fonts.ready; await Promise.all([...st.querySelectorAll("img")].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  st.querySelectorAll(".L.image img").forEach(im => { const l = p.layers.find(x => x.id === im.closest(".L").dataset.id); if (l) placeImg(im, l.w, l.h, l); }); st.querySelectorAll(".bgimg").forEach(im => placeImg(im, p.w, p.h, p.bg));
  try { return await htmlToImage.toPng(st, { width: p.w, height: p.h, pixelRatio: 1, cacheBust: false }); } finally { host.remove(); }
}
async function exportPNG() { if (S.editing) endEdit(); toast("بيتجهّز…"); try { download(`cairo-globe-${S.cur + 1}-${Date.now()}.png`, await pagePNG(pg())); toast("اتحمّل ✓"); } catch (e) { toast("حصل خطأ في التحميل: " + e.message); } }
async function exportAll() { if (S.editing) endEdit(); if (S.pages.length === 1) return exportPNG(); toast("بيتجهّز " + S.pages.length + " صفحات…"); const z = new JSZip();
  for (let i = 0; i < S.pages.length; i++) { const u = await pagePNG(S.pages[i]); z.file(String(i + 1).padStart(2, "0") + ".png", u.split(",")[1], { base64: true }); }
  download("cairo-globe-pages-" + Date.now() + ".zip", URL.createObjectURL(await z.generateAsync({ type: "blob" }))); toast("اتحمّل ملف فيه كل الصفحات بالترتيب ✓"); }

/* ---------- البداية ---------- */
(function init() {
  let saved = null; try { saved = JSON.parse(localStorage.getItem("cg_editor") || "null"); } catch (e) { }
  const q = new URLSearchParams(location.search).get("t");
  const pq = new URLSearchParams(location.search).get("p"), pr = pq && PROJECTS.find(x => x.id === pq);
  if (pr) S.pages = pr.pages();
  else if (q && T.find(t => t.id === q)) S.pages = [tplPage(T.find(t => t.id === q))];
  else if (saved && saved.p && saved.p.length) { S.pages = saved.p; S.cur = Math.min(saved.c || 0, saved.p.length - 1); }
  else S.pages = [tplPage(T.find(t => t.id === "spokes"))];
  renderTemplates(); syncSize(); renderAll(); document.fonts.ready.then(() => { fit(); renderStage(); thumbs(); }); setTimeout(fit, 50);
})();
