/* CAIRO GLOBE — 1) تفريغ الصور  2) التحكم بالماوس/الصباع في عناصر البنر والفيديو */
"use strict";
const CUT = { lib: [], w: null, busy: false, uid: 1, ed: null };

/* ---------- التفريغ ---------- */
function cutMask(rgba, onP) {
  return new Promise((res, rej) => { CUT.w = CUT.w || new Worker("cg-cut-worker.js"); CUT.w.onerror = e => { CUT.w = null; rej(new Error("المتصفح ما قدرش يشغّل التفريغ")); };
    CUT.w.onmessage = e => { const m = e.data; if (m.err) rej(new Error(m.err)); else if (m.mask) res(m.mask); else onP(m.p); }; CUT.w.postMessage({ rgba }, [rgba.buffer]); });
}
const cutCv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function cutApply(it) { // من القناع لصورة شفافة، حسب درجة حدة القص وتعديلات الفرشة
  const { w, h } = it, c = cutCv(w, h), x = c.getContext("2d"), m = cutCv(1024, 1024), mx = m.getContext("2d"), d = mx.createImageData(1024, 1024), k = it.hard / 100, lo = 255 * (.04 + .42 * k), hi = 255 * (.96 - .42 * k);
  for (let i = 0; i < it.mask.length; i++) { const v = (it.mask[i] - lo) / (hi - lo); d.data[i * 4 + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; } mx.putImageData(d, 0, 0);
  x.imageSmoothingQuality = "high"; x.drawImage(m, 0, 0, w, h); if (it.add) x.drawImage(it.add, 0, 0); if (it.del) { x.globalCompositeOperation = "destination-out"; x.drawImage(it.del, 0, 0); }
  x.globalCompositeOperation = "source-in"; x.drawImage(it.orig, 0, 0); it.cv = c; it.box = cutBox(c); return it;
}
function cutBox(c) { // حدود الشخص من غير الفراغ
  const s = 160 / Math.max(c.width, c.height), t = cutCv(Math.max(1, c.width * s | 0), Math.max(1, c.height * s | 0)), x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0, t.width, t.height); const d = x.getImageData(0, 0, t.width, t.height).data; let a = t.width, b = t.height, e = 0, f = 0;
  for (let j = 0; j < t.height; j++) for (let i = 0; i < t.width; i++) if (d[(j * t.width + i) * 4 + 3] > 24) { a = Math.min(a, i); b = Math.min(b, j); e = Math.max(e, i + 1); f = Math.max(f, j + 1); }
  if (e <= a) return [0, 0, c.width, c.height]; const X = Math.max(0, (a - 1) / t.width * c.width), Y = Math.max(0, (b - 1) / t.height * c.height); return [X, Y, Math.min(c.width, (e + 1) / t.width * c.width) - X, Math.min(c.height, (f + 1) / t.height * c.height) - Y];
}
window.cutUpload = async (inp, where, raw) => {
  const f = inp.files[0]; inp.value = ""; if (!f || CUT.busy) return; CUT.busy = true; const st = t => document.querySelectorAll(".cutst").forEach(e => e.textContent = t);
  try { const im = await createImageBitmap(f), s = Math.min(1, 1600 / Math.max(im.width, im.height)), w = Math.round(im.width * s), h = Math.round(im.height * s), o = cutCv(w, h); o.getContext("2d").drawImage(im, 0, 0, w, h);
    const it = { id: "c" + CUT.uid++, name: f.name, orig: o, w, h, hard: 45 };
    if (raw) { it.cv = o; it.box = cutBox(o); it.raw = true; }
    else { st("بيجهّز التفريغ…"); const sm = cutCv(1024, 1024), sx = sm.getContext("2d", { willReadFrequently: true }); sx.fillStyle = "#fff"; sx.fillRect(0, 0, 1024, 1024); sx.drawImage(o, 0, 0, 1024, 1024);
      it.mask = await cutMask(sx.getImageData(0, 0, 1024, 1024).data, p => st(p < 100 ? `أول مرة بس: بينزّل أداة التفريغ ${p}%` : "بيفرّغ الصورة… ممكن ياخد لحد نص دقيقة على الموبايل")); cutApply(it); }
    CUT.lib.unshift(it); CUT.lib = CUT.lib.slice(0, 12); cutAdd(it.id, where); toast(raw ? "الصورة اتضافت" : "الصورة اتفرّغت واتضافت — اسحبها مكانها");
  } catch (e) { toast("التفريغ ما كملش: " + e.message); } CUT.busy = false; cutPaint();
};

/* ---------- الطبقات ---------- */
const cutHost = w => w === "soc" ? { list: SOC.cuts = SOC.cuts || [], W: $("#soc")?.width || 1080, H: $("#soc")?.height || 1350, draw: () => drawSoc() } : { list: SV.cuts = SV.cuts || [], W: SV_W, H: SV_H, draw: () => svFrame() };
window.cutAdd = (id, where) => { const h = cutHost(where); h.list.push({ id: "l" + CUT.uid++, src: id, x: h.W / 2, y: h.H * .42, h: h.H * .42, rot: 0, flip: false, a: 0, b: null }); CG_SEL = h.list[h.list.length - 1].id; h.draw(); cutPaint(); };
window.cutSet = (where, id, k, v) => { const h = cutHost(where), l = h.list.find(q => q.id === id); if (!l) return; if (k === "del") h.list.splice(h.list.indexOf(l), 1); else if (k === "top") { h.list.splice(h.list.indexOf(l), 1); h.list.push(l); } else l[k] = v; h.draw(); if (["del", "top", "flip"].includes(k)) cutPaint(); };
window.cutSave = id => { const it = CUT.lib.find(q => q.id === id); it.cv.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "cairo-globe-cutout.png"; a.click(); }); };
function cutSize(l) { const it = CUT.lib.find(q => q.id === l.src); return it ? { it, w: l.h * it.box[2] / it.box[3], h: l.h } : null; }
function cutDraw(c, list, t) {
  (list || []).forEach(l => { const z = cutSize(l); if (!z) return; let al = 1; if (t != null) { if (t < l.a || (l.b != null && t >= l.b)) return; al = Math.min(1, (t - l.a) / .3 + (l.a === 0 ? 1 : 0)); }
    c.save(); c.globalAlpha = al; c.translate(l.x, l.y); c.rotate(l.rot * Math.PI / 180); if (l.flip) c.scale(-1, 1); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 8; c.drawImage(z.it.cv, ...z.it.box, -z.w / 2, -z.h / 2, z.w, z.h); c.restore(); });
}
function cutPanel(where) {
  const h = cutHost(where), num = (l, k, n) => `<label>${n} <input type="number" step="0.5" min="0" style="width:74px" value="${l[k] ?? ""}" placeholder="${k === "b" ? "الآخر" : "0"}" onchange="cutSet('${where}','${l.id}','${k}',this.value===''?${k === "b" ? "null" : 0}:+this.value)"></label>`;
  return `<div class="panel cutp" style="text-align:right;margin-top:12px"><b>صورة مفرّغة</b><div class="note" style="margin:6px 0">ارفع صورة شخص أو شيء، واللوحة تشيل الخلفية وتحطه على ${where === "soc" ? "البنر" : "الفيديو"}. اسحبه بالماوس، وكبّره بالعجلة أو من الركن.</div>
   <div class="filters"><label class="btn">فرّغ صورة<input type="file" accept="image/*" hidden onchange="cutUpload(this,'${where}')"></label><label class="btn ghost">صورة PNG جاهزة<input type="file" accept="image/*" hidden onchange="cutUpload(this,'${where}',true)"></label></div><div class="meta cutst"></div>
   ${CUT.lib.length ? `<div style="display:flex;gap:8px;overflow-x:auto;padding:8px 0">${CUT.lib.map(i => `<div style="flex:none;width:96px;text-align:center"><canvas data-cut="${i.id}" width="96" height="96" style="border-radius:8px;background:repeating-conic-gradient(#3A3D47 0 25%,#2A2C33 0 50%) 0 0/16px 16px"></canvas><button class="btn ghost" style="width:100%;padding:4px" onclick="cutAdd('${i.id}','${where}')">أضف</button>${i.raw ? "" : `<button class="btn ghost" style="width:100%;padding:4px" onclick="cutEdit('${i.id}')">ظبّط القص</button>`}<button class="btn ghost" style="width:100%;padding:4px" onclick="cutSave('${i.id}')">حمّل PNG</button></div>`).join("")}</div>` : ""}
   ${h.list.filter(cutSize).map((l, n) => `<div style="border-top:1px solid #3A3D47;padding:8px 0"><b>طبقة ${n + 1}</b> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','flip',${!l.flip})">اقلب</button> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','top')">فوق الكل</button> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','del')">احذف</button>
     <label class="fl">ميل <input type="range" min="-45" max="45" value="${l.rot}" oninput="cutSet('${where}','${l.id}','rot',+this.value)"></label>${where === "sv" ? `<div class="filters">${num(l, "a", "تظهر من (ثانية)")}${num(l, "b", "لحد (ثانية)")}</div>` : ""}</div>`).join("")}</div>`;
}
function cutPaint() {
  [["soc", "#soccut"], ["sv", "#svcut"]].forEach(([w, s]) => { const e = $(s); if (e) e.innerHTML = cutPanel(w); });
  document.querySelectorAll("canvas[data-cut]").forEach(c => { const i = CUT.lib.find(q => q.id === c.dataset.cut), x = c.getContext("2d"), s = Math.min(92 / i.box[2], 92 / i.box[3]); x.clearRect(0, 0, 96, 96); x.drawImage(i.cv, ...i.box, 48 - i.box[2] * s / 2, 48 - i.box[3] * s / 2, i.box[2] * s, i.box[3] * s); });
}
/* فرشة: امسح جزء زيادة أو رجّع جزء اتمسح */
window.cutEdit = id => { const it = CUT.lib.find(q => q.id === id), d = document.createElement("div"); d.id = "cuted"; d.style.cssText = "position:fixed;inset:0;z-index:90;background:rgba(10,10,14,.94);display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px;overflow:auto";
  d.innerHTML = `<div class="filters" style="justify-content:center;margin:0"><button class="btn" data-m="del">امسح</button><button class="btn ghost" data-m="add">رجّع</button><label>حجم الفرشة <input type="range" id="cutbr" min="8" max="160" value="50"></label><label>حدة القص <input type="range" id="cuthd" min="0" max="100" value="${it.hard}"></label><button class="btn ghost" id="cutrs">من الأول</button><button class="btn teal" id="cutok">تم</button></div><canvas width="${it.w}" height="${it.h}" style="max-width:100%;max-height:calc(100vh - 130px);touch-action:none;cursor:crosshair;background:repeating-conic-gradient(#4A4D57 0 25%,#2A2C33 0 50%) 0 0/24px 24px"></canvas>`;
  document.body.appendChild(d); const c = d.querySelector("canvas"), x = c.getContext("2d"); let mode = "del", on = null;
  const show = () => { x.clearRect(0, 0, it.w, it.h); if (mode === "add") { x.globalAlpha = .28; x.drawImage(it.orig, 0, 0); x.globalAlpha = 1; } x.drawImage(it.cv, 0, 0); };
  const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * it.w / r.width, (e.clientY - r.top) * it.h / r.height, it.w / r.width]; };
  const dab = (p, q) => { it.add = it.add || cutCv(it.w, it.h); it.del = it.del || cutCv(it.w, it.h); [[mode, "source-over"], [mode === "del" ? "add" : "del", "destination-out"]].forEach(([k, op]) => { const y = it[k].getContext("2d"); y.globalCompositeOperation = op; y.lineCap = "round"; y.lineWidth = +d.querySelector("#cutbr").value * q[2]; y.beginPath(); y.moveTo(p[0], p[1]); y.lineTo(q[0] + .01, q[1]); y.stroke(); }); clearTimeout(it._t); it._t = setTimeout(() => { cutApply(it); show(); }, 25); };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); on = at(e); dab(on, on); }; c.onpointermove = e => { if (!on) return; const q = at(e); dab(on, q); on = q; }; c.onpointerup = c.onpointercancel = () => on = null;
  d.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; d.querySelectorAll("[data-m]").forEach(q => q.classList.toggle("ghost", q !== b)); show(); });
  d.querySelector("#cuthd").oninput = e => { it.hard = +e.target.value; cutApply(it); show(); }; d.querySelector("#cutrs").onclick = () => { it.add = it.del = null; it.hard = 45; d.querySelector("#cuthd").value = 45; cutApply(it); show(); };
  d.querySelector("#cutok").onclick = () => { clearTimeout(it._t); cutApply(it); d.remove(); cutPaint(); if ($("#soc")) drawSoc(); if ($("#svc")) svFrame(); }; show(); };

/* ---------- المسرح: اسحب وكبّر أي عنصر على الصورة نفسها ----------
   targets() بترجّع العناصر من فوق لتحت: {id, box:[x,y,w,h], move(dx,dy), zoom(f)} */
let CG_SEL = null;
function cgStage(c, targets, opts = {}) {
  if (c._stage) { c._stage(); return; } const wrap = document.createElement("div"); wrap.style.cssText = "position:relative;display:inline-block;width:100%;max-width:" + (c.style.maxWidth || "100%") + ";line-height:0"; c.parentNode.insertBefore(wrap, c); wrap.appendChild(c); c.style.touchAction = "pan-y";
  const o = document.createElement("div"); o.style.cssText = "position:absolute;border:2px dashed #FF4D2E;box-sizing:border-box;pointer-events:none;display:none;border-radius:4px"; const hd = document.createElement("i"); hd.style.cssText = "position:absolute;left:-13px;bottom:-13px;width:26px;height:26px;border-radius:50%;background:#FF4D2E;border:3px solid #F4F1EA;box-sizing:border-box;pointer-events:auto;cursor:nesw-resize;touch-action:none"; o.appendChild(hd); wrap.appendChild(o);
  const k = () => c.width / c.getBoundingClientRect().width, cur = () => targets().find(t => t.id === CG_SEL);
  const sync = c._stage = () => { const t = opts.off?.() ? null : cur(); if (!t) { o.style.display = "none"; c.style.touchAction = "pan-y"; return; } const s = 1 / k(), W = c.width, H = c.height, x = Math.max(0, t.box[0]), y = Math.max(0, t.box[1]), x2 = Math.min(W, t.box[0] + t.box[2]), y2 = Math.min(H, t.box[1] + t.box[3]); c.style.touchAction = "none"; o.style.display = "block"; o.style.left = x * s + "px"; o.style.top = y * s + "px"; o.style.width = Math.max(10, (x2 - x) * s) + "px"; o.style.height = Math.max(10, (y2 - y) * s) + "px"; };
  const P = new Map(); let last = null, dist = 0; const pt = e => { const r = c.getBoundingClientRect(), q = k(); return [(e.clientX - r.left) * q, (e.clientY - r.top) * q]; }; const hit = p => targets().find(t => p[0] >= t.box[0] - 8 && p[0] <= t.box[0] + t.box[2] + 8 && p[1] >= t.box[1] - 8 && p[1] <= t.box[1] + t.box[3] + 8);
  c.addEventListener("pointerdown", e => { if (opts.off?.()) return; const p = pt(e); P.set(e.pointerId, p); if (P.size === 1) { const t = hit(p); CG_SEL = t ? t.id : null; t?.start?.(); last = p; opts.pick?.(t); sync(); } else { const [a, b] = [...P.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); } try { c.setPointerCapture(e.pointerId); } catch { } });
  c.addEventListener("pointermove", e => { const p = pt(e); if (!P.has(e.pointerId)) { c.style.cursor = !opts.off?.() && hit(p) ? "grab" : "default"; return; } P.set(e.pointerId, p); const t = cur(); if (!t) return; e.preventDefault(); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) t.zoom(d / dist); dist = d; } else { t.move(p[0] - last[0], p[1] - last[1]); last = p; } opts.draw(); });
  const up = e => { if (!P.delete(e.pointerId)) return; dist = 0; last = [...P.values()][0] || null; if (!P.size) opts.done?.(); }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  c.addEventListener("wheel", e => { if (opts.off?.()) return; const t = cur(); if (!t || !hit(pt(e))) return; e.preventDefault(); t.start?.(); t.zoom(Math.exp(-e.deltaY * .0012)); opts.draw(); clearTimeout(c._wd); c._wd = setTimeout(() => opts.done?.(), 250); }, { passive: false });
  hd.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); hd.setPointerCapture(e.pointerId); const t0 = cur(); if (!t0) return; t0.start?.(); let p = pt(e), mid = [t0.box[0] + t0.box[2] / 2, t0.box[1] + t0.box[3] / 2], d0 = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1; hd.onpointermove = ev => { const q = pt(ev), d = Math.max(12, Math.hypot(q[0] - mid[0], q[1] - mid[1])); cur()?.zoom(d / d0); d0 = d; opts.draw(); }; hd.onpointerup = hd.onpointercancel = () => { hd.onpointermove = null; opts.done?.(); }; });
  window.addEventListener("resize", sync); sync();
}
const cutTargets = list => (list || []).slice().reverse().map(l => { const z = cutSize(l); return z && { id: l.id, box: [l.x - z.w / 2, l.y - z.h / 2, z.w, z.h], move(dx, dy) { l.x += dx; l.y += dy; }, zoom(f) { l.h = Math.max(60, Math.min(5000, l.h * f)); } }; }).filter(Boolean);
// صورة جوه إطار: السحب يحركها جوه الإطار، والعجلة تكبّرها
const photoTarget = (id, box, sl, get, set) => ({ id, box, move(dx, dy) { const p = get(); set({ ...p, x: sl[0] > 1 ? clamp(p.x - dx / sl[0]) : p.x, y: sl[1] > 1 ? clamp(p.y - dy / sl[1]) : p.y }); }, zoom(f) { const p = get(); set({ ...p, z: Math.max(1, Math.min(5, p.z * f)) }); } });
