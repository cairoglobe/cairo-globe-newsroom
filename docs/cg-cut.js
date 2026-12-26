/* CAIRO GLOBE — 1) تفريغ الصور  2) التحكم بالماوس/الصباع في عناصر البنر والفيديو */
"use strict";
const CUT = { lib: [], w: null, busy: false, uid: 1, ed: null };

/* ---------- التفريغ ---------- */
function cutMask(rgba, onP) {
  return new Promise((res, rej) => { CUT.w = CUT.w || new Worker("cg-cut-worker.js"); CUT.w.onerror = e => { CUT.w = null; rej(new Error("المتصفح ما قدرش يشغّل التفريغ")); };
    CUT.w.onmessage = e => { const m = e.data; if (m.err) rej(new Error(m.err)); else if (m.mask) res(m.mask); else onP(m.p); }; CUT.w.postMessage({ rgba }, [rgba.buffer]); });
}
const cutCv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function cutClean(M) { // تنضيف أوتوماتيك: يشيل البقع الغريبة، ويسد الشفافية اللي جوه الجسم، ويسيب الفراغات الحقيقية (زي ما بين الدراع والجسم)
  const N = 1024, n = N * N, st = new Int32Array(n), lab = new Int32Array(n);
  const flood = (ok, seeds, id) => { let sp = 0, cnt = 0, strong = 0; for (const s of seeds) if (!lab[s] && ok(s)) { lab[s] = id; st[sp++] = s; } while (sp) { const p = st[--sp], x = p % N; cnt++; if (M[p] > 128) strong++; if (x && !lab[p - 1] && ok(p - 1)) { lab[p - 1] = id; st[sp++] = p - 1; } if (x < N - 1 && !lab[p + 1] && ok(p + 1)) { lab[p + 1] = id; st[sp++] = p + 1; } if (p >= N && !lab[p - N] && ok(p - N)) { lab[p - N] = id; st[sp++] = p - N; } if (p < n - N && !lab[p + N] && ok(p + N)) { lab[p + N] = id; st[sp++] = p + N; } } return [cnt, strong]; };
  let id = 0; const S = []; for (let i = 0; i < n; i++) if (!lab[i] && M[i] > 40) { id++; S[id] = flood(p => M[p] > 40, [i], id)[1]; } const big = Math.max(1, ...S.filter(Boolean)); for (let i = 0; i < n; i++) if (M[i] <= 40 ? false : S[lab[i]] < big * .08) M[i] = 0;
  lab.fill(0); const out = new Uint8Array(n); id = 0; const small = []; for (let i = 0; i < n; i++) if (!lab[i] && M[i] < 70) { id++; const c = flood(p => M[p] < 70, [i], id)[0]; small[id] = c < n * .0015; } 
  const touch = new Set(); for (let i = 0; i < N; i++) [i, n - N + i, i * N, i * N + N - 1].forEach(p => lab[p] && touch.add(lab[p])); for (let i = 0; i < n; i++) out[i] = lab[i] && (!small[lab[i]] || touch.has(lab[i])) ? 1 : 0;
  const r = 7, D = new Uint8Array(n), F = new Float32Array(n); for (let y = 0; y < N; y++) { let last = -99; for (let x = 0; x < N; x++) { if (out[y * N + x]) last = x; if (x - last <= r) D[y * N + x] = 1; } last = 9999; for (let x = N - 1; x >= 0; x--) { if (out[y * N + x]) last = x; if (last - x <= r) D[y * N + x] = 1; } }
  for (let x = 0; x < N; x++) { let last = -99; const near = new Uint8Array(N); for (let y = 0; y < N; y++) { if (D[y * N + x]) last = y; if (y - last <= r) near[y] = 1; } last = 9999; for (let y = N - 1; y >= 0; y--) { if (D[y * N + x]) last = y; if (last - y <= r) near[y] = 1; } for (let y = 0; y < N; y++) F[y * N + x] = near[y] ? 0 : 255; }
  for (let pass = 0; pass < 2; pass++) [[1, N], [N, 1]].forEach(([dx, dy]) => { const T = F.slice(), q = 5; for (let j = 0; j < N; j++) { let sum = 0; for (let i = -q; i < N; i++) { if (i + q < N) sum += T[j * dy + (i + q) * dx]; if (i - q - 1 >= 0) sum -= T[j * dy + (i - q - 1) * dx]; if (i >= 0) F[j * dy + i * dx] = sum / (2 * q + 1); } } });   // حافة ناعمة بدل ما تبقى مسنّنة
  for (let i = 0; i < n; i++) if (F[i] > M[i]) M[i] = F[i]; return M;
}
function cutApply(it) { // من القناع لصورة شفافة، ومعاها إزالة لون الخلفية القديمة من الحواف
  const { w, h } = it, M = cutClean(it.mask), m = cutCv(1024, 1024), mx = m.getContext("2d"), d = mx.createImageData(1024, 1024); for (let i = 0; i < M.length; i++) { const v = (M[i] - 60) / 145; d.data[i * 4 + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; } mx.putImageData(d, 0, 0);
  const layer = f => { const c = cutCv(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; f(x); return [c, x]; }, [, ax] = layer(x => x.drawImage(m, 0, 0, w, h)), A = ax.getImageData(0, 0, w, h).data;
  const [cv, x] = layer(x => x.drawImage(it.orig, 0, 0)), O = x.getImageData(0, 0, w, h), P = O.data, [core, kx] = layer(() => { }), K = kx.createImageData(w, h); for (let i = 0; i < P.length; i += 4) if (A[i + 3] > 247) { K.data[i] = P[i]; K.data[i + 1] = P[i + 1]; K.data[i + 2] = P[i + 2]; K.data[i + 3] = 255; } kx.putImageData(K, 0, 0);
  const s = Math.max(4, Math.round(Math.max(w, h) / 200)), sm = cutCv(Math.ceil(w / s), Math.ceil(h / s)), sx = sm.getContext("2d"); sx.imageSmoothingQuality = "high"; sx.drawImage(core, 0, 0, sm.width, sm.height); const [, ex] = layer(x => { for (let i = 0; i < 4; i++) x.drawImage(sm, 0, 0, w, h); }), E = ex.getImageData(0, 0, w, h).data;
  for (let i = 0; i < P.length; i += 4) { const a = A[i + 3]; if (a && a < 248 && E[i + 3] > 20) { const t = (1 - a / 255) * .85; P[i] += (E[i] - P[i]) * t; P[i + 1] += (E[i + 1] - P[i + 1]) * t; P[i + 2] += (E[i + 2] - P[i + 2]) * t; } P[i + 3] = a; } x.putImageData(O, 0, 0); it.cv = cv; it.box = cutBox(cv); it.mask = null; return it;
}
function cutBox(c) { // حدود الشخص من غير الفراغ
  const s = 160 / Math.max(c.width, c.height), t = cutCv(Math.max(1, c.width * s | 0), Math.max(1, c.height * s | 0)), x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0, t.width, t.height); const d = x.getImageData(0, 0, t.width, t.height).data; let a = t.width, b = t.height, e = 0, f = 0;
  for (let j = 0; j < t.height; j++) for (let i = 0; i < t.width; i++) if (d[(j * t.width + i) * 4 + 3] > 24) { a = Math.min(a, i); b = Math.min(b, j); e = Math.max(e, i + 1); f = Math.max(f, j + 1); }
  if (e <= a) return [0, 0, c.width, c.height]; const X = Math.max(0, (a - 1) / t.width * c.width), Y = Math.max(0, (b - 1) / t.height * c.height); return [X, Y, Math.min(c.width, (e + 1) / t.width * c.width) - X, Math.min(c.height, (f + 1) / t.height * c.height) - Y];
}
window.cutUpload = async (inp, where, raw) => {
  const f = inp.files[0]; inp.value = ""; if (!f || CUT.busy) return; CUT.busy = true; const st = t => document.querySelectorAll(".cutst").forEach(e => e.textContent = t);
  try { const im = await createImageBitmap(f), s = Math.min(1, 1600 / Math.max(im.width, im.height)), w = Math.round(im.width * s), h = Math.round(im.height * s), o = cutCv(w, h); o.getContext("2d").drawImage(im, 0, 0, w, h);
    const it = { id: "c" + CUT.uid++, name: f.name, orig: o, w, h };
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
function cutDraw(c, list, t, mono) {
  (list || []).forEach(l => { const z = cutSize(l); if (!z) return; let al = 1; if (t != null) { if (t < l.a || (l.b != null && t >= l.b)) return; al = Math.min(1, (t - l.a) / .3 + (l.a === 0 ? 1 : 0)); }
    c.save(); c.globalAlpha = al; c.translate(l.x, l.y); c.rotate(l.rot * Math.PI / 180); if (l.flip) c.scale(-1, 1); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 26; c.shadowOffsetY = 8; c.drawImage(mono ? z.it.cvg = z.it.cvg || cutGray(z.it.cv) : z.it.cv, ...z.it.box, -z.w / 2, -z.h / 2, z.w, z.h); c.restore(); });
}
function cutGray(cv) { const v = cutCv(cv.width, cv.height), x = v.getContext("2d"); x.drawImage(cv, 0, 0); const d = x.getImageData(0, 0, v.width, v.height), p = d.data; for (let i = 0; i < p.length; i += 4) p[i] = p[i + 1] = p[i + 2] = p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114; x.putImageData(d, 0, 0); return v; }
function cutPanel(where) {
  const h = cutHost(where), num = (l, k, n) => `<label>${n} <input type="number" step="0.5" min="0" style="width:74px" value="${l[k] ?? ""}" placeholder="${k === "b" ? "الآخر" : "0"}" onchange="cutSet('${where}','${l.id}','${k}',this.value===''?${k === "b" ? "null" : 0}:+this.value)"></label>`;
  return `<div class="panel cutp" style="text-align:right;margin-top:12px"><b>صورة مفرّغة</b><div class="note" style="margin:6px 0">اختار الصورة، واللوحة تفرّغها لوحدها وتحطها على ${where === "soc" ? "البنر" : "الفيديو"}. وانت حرّكها مكان ما تحب بالماوس، وكبّرها بالعجلة أو من الركن.</div>
   <div class="filters"><label class="btn">فرّغ صورة<input type="file" accept="image/*" hidden onchange="cutUpload(this,'${where}')"></label><label class="btn ghost">صورة PNG جاهزة<input type="file" accept="image/*" hidden onchange="cutUpload(this,'${where}',true)"></label></div><div class="meta cutst"></div>
   ${CUT.lib.length ? `<div style="display:flex;gap:8px;overflow-x:auto;padding:8px 0">${CUT.lib.map(i => `<div style="flex:none;width:96px;text-align:center"><canvas data-cut="${i.id}" width="96" height="96" style="border-radius:8px;background:repeating-conic-gradient(#3A3D47 0 25%,#2A2C33 0 50%) 0 0/16px 16px"></canvas><button class="btn ghost" style="width:100%;padding:4px" onclick="cutAdd('${i.id}','${where}')">أضف</button><button class="btn ghost" style="width:100%;padding:4px" onclick="cutSave('${i.id}')">حمّل PNG</button></div>`).join("")}</div>` : ""}
   ${h.list.filter(cutSize).map((l, n) => `<div style="border-top:1px solid #3A3D47;padding:8px 0"><b>طبقة ${n + 1}</b> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','flip',${!l.flip})">اقلب</button> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','top')">فوق الكل</button> <button class="btn ghost" onclick="cutSet('${where}','${l.id}','del')">احذف</button>
     <label class="fl">ميل <input type="range" min="-45" max="45" value="${l.rot}" oninput="cutSet('${where}','${l.id}','rot',+this.value)"></label>${where === "sv" ? `<div class="filters">${num(l, "a", "تظهر من (ثانية)")}${num(l, "b", "لحد (ثانية)")}</div>` : ""}</div>`).join("")}</div>`;
}
function cutPaint() {
  [["soc", "#soccut"], ["sv", "#svcut"]].forEach(([w, s]) => { const e = $(s); if (e) e.innerHTML = cutPanel(w); });
  document.querySelectorAll("canvas[data-cut]").forEach(c => { const i = CUT.lib.find(q => q.id === c.dataset.cut), x = c.getContext("2d"), s = Math.min(92 / i.box[2], 92 / i.box[3]); x.clearRect(0, 0, 96, 96); x.drawImage(i.cv, ...i.box, 48 - i.box[2] * s / 2, 48 - i.box[3] * s / 2, i.box[2] * s, i.box[3] * s); });
}
/* ---------- المسرح: اسحب وكبّر أي عنصر على الصورة نفسها ----------
   targets() بترجّع العناصر من فوق لتحت: {id, box:[x,y,w,h], move(dx,dy), zoom(f)} */
let CG_SEL = null;
function cgStage(c, targets, opts = {}) {
  if (c._stage) { c._stage(); return; } const wrap = document.createElement("div"); wrap.style.cssText = "position:relative;display:inline-block;width:100%;max-width:" + (c.style.maxWidth || "100%") + ";line-height:0"; c.parentNode.insertBefore(wrap, c); wrap.appendChild(c); c.style.touchAction = "pan-y";
  const o = document.createElement("div"); o.style.cssText = "position:absolute;border:2px dashed #FF4D2E;box-sizing:border-box;pointer-events:none;display:none;border-radius:4px"; const hd = document.createElement("i"); hd.style.cssText = "position:absolute;left:-13px;bottom:-13px;width:26px;height:26px;border-radius:50%;background:#FF4D2E;border:3px solid #F4F1EA;box-sizing:border-box;pointer-events:auto;cursor:nesw-resize;touch-action:none"; o.appendChild(hd); wrap.appendChild(o);
  const k = () => c.width / c.getBoundingClientRect().width, cur = () => targets().find(t => t.id === CG_SEL);
  const sync = c._stage = () => { const t = opts.off?.() ? null : cur(); if (!t) { o.style.display = "none"; c.style.touchAction = "pan-y"; return; } const s = 1 / k(), W = c.width, H = c.height, x = Math.max(0, t.box[0]), y = Math.max(0, t.box[1]), x2 = Math.min(W, t.box[0] + t.box[2]), y2 = Math.min(H, t.box[1] + t.box[3]); c.style.touchAction = "none"; o.style.display = "block"; o.style.left = x * s + "px"; o.style.top = y * s + "px"; o.style.width = Math.max(10, (x2 - x) * s) + "px"; o.style.height = Math.max(10, (y2 - y) * s) + "px"; };
  const P = new Map(); let last = null, dist = 0; const pt = e => { const r = c.getBoundingClientRect(), q = k(); return [(e.clientX - r.left) * q, (e.clientY - r.top) * q]; }; const hit = p => targets().find(t => p[0] >= t.box[0] - 8 && p[0] <= t.box[0] + t.box[2] + 8 && p[1] >= t.box[1] - 8 && p[1] <= t.box[1] + t.box[3] + 8);
  c.addEventListener("pointerdown", e => { if (opts.off?.()) return; const p = pt(e); P.set(e.pointerId, p); if (P.size === 1) { const t = hit(p); CG_SEL = t ? t.id : null; t?.start?.(); last = p; c._tap = p; opts.pick?.(t); sync(); } else { const [a, b] = [...P.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); c._tap = null; } try { c.setPointerCapture(e.pointerId); } catch { } });
  c.addEventListener("pointermove", e => { const p = pt(e); if (!P.has(e.pointerId)) { c.style.cursor = !opts.off?.() && hit(p) ? "grab" : "default"; return; } P.set(e.pointerId, p); if (c._tap) { if (Math.hypot(p[0] - c._tap[0], p[1] - c._tap[1]) < 7 * k()) return; c._tap = null; opts.drag?.(); } const t = cur(); if (!t) return; e.preventDefault(); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) t.zoom(d / dist); dist = d; } else { t.move(p[0] - last[0], p[1] - last[1]); last = p; } opts.draw(); });
  const up = e => { if (!P.delete(e.pointerId)) return; dist = 0; last = [...P.values()][0] || null; if (!P.size) { const q = c._tap; c._tap = null; if (q && e.type === "pointerup") opts.tap?.(q); opts.done?.(); } }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  c.addEventListener("wheel", e => { if (opts.off?.()) return; const t = cur(); if (!t || !hit(pt(e))) return; e.preventDefault(); t.start?.(); t.zoom(Math.exp(-e.deltaY * .0012)); opts.draw(); clearTimeout(c._wd); c._wd = setTimeout(() => opts.done?.(), 250); }, { passive: false });
  hd.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); hd.setPointerCapture(e.pointerId); const t0 = cur(); if (!t0) return; t0.start?.(); let p = pt(e), mid = [t0.box[0] + t0.box[2] / 2, t0.box[1] + t0.box[3] / 2], d0 = Math.hypot(p[0] - mid[0], p[1] - mid[1]) || 1; hd.onpointermove = ev => { const q = pt(ev), d = Math.max(12, Math.hypot(q[0] - mid[0], q[1] - mid[1])); cur()?.zoom(d / d0); d0 = d; opts.draw(); }; hd.onpointerup = hd.onpointercancel = () => { hd.onpointermove = null; opts.done?.(); }; });
  window.addEventListener("resize", sync); sync();
}
const cutTargets = list => (list || []).slice().reverse().map(l => { const z = cutSize(l); return z && { id: l.id, box: [l.x - z.w / 2, l.y - z.h / 2, z.w, z.h], move(dx, dy) { l.x += dx; l.y += dy; }, zoom(f) { l.h = Math.max(60, Math.min(5000, l.h * f)); } }; }).filter(Boolean);
// صورة جوه إطار: السحب يحركها جوه الإطار، والعجلة تكبّرها
const photoTarget = (id, box, sl, get, set) => ({ id, box, move(dx, dy) { const p = get(); set({ ...p, x: sl[0] > 1 ? clamp(p.x - dx / sl[0]) : p.x, y: sl[1] > 1 ? clamp(p.y - dy / sl[1]) : p.y }); }, zoom(f) { const p = get(); set({ ...p, z: Math.max(1, Math.min(5, p.z * f)) }); } });
