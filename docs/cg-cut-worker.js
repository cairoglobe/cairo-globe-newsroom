/* تفريغ الصور جوه المتصفح: الصورة ما بتترفعش لأي سيرفر */
importScripts("vendor/ort.wasm.min.js");
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("vendor/", self.location.href).href;
let sess = null; const N = 1024;
async function model() {
  if (sess) return sess; const r = await fetch("vendor/isnet-q.onnx"); if (!r.ok) throw new Error("ملف التفريغ مش موجود (" + r.status + ")");
  const total = +r.headers.get("content-length") || 46360717, rd = r.body.getReader(), parts = []; let got = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; postMessage({ p: Math.min(99, Math.round(got / total * 100)) }); }
  const buf = new Uint8Array(got); let o = 0; parts.forEach(x => { buf.set(x, o); o += x.length; }); sess = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] }); return sess;
}
onmessage = async e => { try { const s = await model(); postMessage({ p: 100 }); const d = e.data.rgba, n = N * N, x = new Float32Array(n * 3); let mx = 1; for (let i = 0; i < n * 4; i++) if (i % 4 !== 3 && d[i] > mx) mx = d[i];
  for (let i = 0; i < n; i++) { x[i] = d[i * 4] / mx - .5; x[i + n] = d[i * 4 + 1] / mx - .5; x[i + 2 * n] = d[i * 4 + 2] / mx - .5; }
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, N, N]) }), y = out[s.outputNames[0]].data; let a = Infinity, b = -Infinity; for (let i = 0; i < n; i++) { if (y[i] < a) a = y[i]; if (y[i] > b) b = y[i]; }
  const m = new Uint8ClampedArray(n); for (let i = 0; i < n; i++) m[i] = (y[i] - a) / (b - a || 1) * 255; postMessage({ mask: m }, [m.buffer]); } catch (err) { postMessage({ err: String(err && err.message || err) }); } };
