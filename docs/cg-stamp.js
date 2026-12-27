/* CAIRO GLOBE — أختام «انفراد» و«خاص» (برتقالي، بلوجو كايرو جلوب).
   الختم طبقة زي الصور المفرّغة بالظبط: بيتسحب ويتكبّر على «نفّذ السوشيال» واستوديو الفيديو، وبيتضاف كمان لمصمم البنر الكلاسيكي.
   محرر البنرات (editor.html) بيستخدم نفس الصور من زرار «＋ ختم». */
"use strict";
const STAMPS = { "infrad-solid": "انفراد", "khas-solid": "خاص", "infrad-line": "انفراد (مفرّغ)", "khas-line": "خاص (مفرّغ)" };
const STAMP_IT = {};
function stampLoad(k) {
  const id = "stamp-" + k; if (STAMP_IT[id]) return STAMP_IT[id].ready;
  const im = new Image(), it = STAMP_IT[id] = { id, name: STAMPS[k], cv: im, cvg: im, box: [0, 0, 900, 900], ok: false };   // cvg = cv: الختم يفضل برتقالي حتى في القوالب الأبيض وأسود
  it.ready = new Promise((res, rej) => { im.onload = () => { it.ok = true; res(it); }; im.onerror = () => { delete STAMP_IT[id]; rej(new Error("صورة الختم ما اتحملتش")); }; });
  im.src = id + ".png"; return it.ready;
}
const stampIs = l => String(l.src).startsWith("stamp-");

/* ---------- السوشيال والفيديو: الختم طبقة من طبقات الصور المفرّغة ---------- */
{
  const size0 = cutSize, panel0 = cutPanel;
  cutSize = l => { if (!stampIs(l)) return size0(l); const it = STAMP_IT[l.src]; return it?.ok ? { it, w: l.h, h: l.h } : null; };
  cutPanel = where => {
    const h = cutHost(where);
    // ختم خبر ما ينتقلش لخبر تاني
    if (where === "soc") for (let i = h.list.length - 1; i >= 0; i--) if (stampIs(h.list[i]) && h.list[i].art !== (ART?.id || "")) h.list.splice(i, 1);
    const on = h.list.find(stampIs)?.src;
    return `<div class="panel cutp" style="text-align:right;margin-top:12px"><b>ختم كايرو جلوب</b><div class="note" style="margin:6px 0">دوس على الختم يتحط فوق يمين. اسحبه مكان ما تحب، وكبّره من الركن. ودوس عليه تاني يتشال.</div>
     <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px">${Object.entries(STAMPS).map(([k, n]) => `<button class="btn ghost" aria-pressed="${on === "stamp-" + k}" style="padding:6px;line-height:1.5;font-size:12px${on === "stamp-" + k ? ";outline:3px solid #FF4D2E" : ""}" onclick="stampPick('${k}','${where}')"><img src="stamp-${k}.png" alt="" style="width:100%;display:block">${n}</button>`).join("")}</div></div>` + panel0(where);
  };
}
window.stampPick = async (k, where) => {
  try { await stampLoad(k); } catch (e) { toast(e.message); return; }
  const h = cutHost(where), i = h.list.findIndex(stampIs), src = "stamp-" + k;
  if (i >= 0 && h.list[i].src === src) h.list.splice(i, 1);
  else if (i >= 0) h.list[i].src = src;
  else { const s = Math.min(h.W, h.H) * .3; h.list.push({ id: "l" + CUT.uid++, src, x: h.W - s / 2 - 34, y: s / 2 + (h.H > 1.6 * h.W ? 190 : 34), h: s, rot: 0, flip: false, a: 0, b: null, art: ART?.id || "" }); CG_SEL = h.list[h.list.length - 1].id; }
  h.draw(); cutPaint();
};

/* ---------- مصمم البنر الكلاسيكي ---------- */
{
  let bs = null;   // { k, x, y, h }
  const view0 = VIEWS.banner, after0 = AFTER.banner, draw0 = window.drawBanner;
  VIEWS.banner = a => { bs = null; return view0(a).replace(`<div style="display:flex;gap:8px"><button class="btn" onclick="drawBanner()">`, m => `<label>الختم <select id="bstamp" onchange="bStamp(this.value)"><option value="">من غير ختم</option>${Object.entries(STAMPS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label><div class="note" style="margin:6px 0">الختم بيتحط فوق يمين، واسحبه وكبّره على البنر نفسه.</div>` + m); };
  AFTER.banner = a => { after0(a); cgStage($("#bc"), () => bs ? [{ id: "bstamp", box: [bs.x - bs.h / 2, bs.y - bs.h / 2, bs.h, bs.h], move(dx, dy) { bs.x += dx; bs.y += dy; }, zoom(f) { bs.h = Math.max(80, Math.min(1000, bs.h * f)); } }] : [], { draw: () => drawBanner() }); };
  window.bStamp = async k => { if (!k) bs = null; else { try { await stampLoad(k); } catch (e) { toast(e.message); return; } bs = bs ? { ...bs, k } : { k, x: 884, y: 196, h: 324 }; CG_SEL = "bstamp"; } drawBanner(); };
  window.drawBanner = async () => { await draw0(); const c = $("#bc"); if (!c) return; if (bs) c.getContext("2d").drawImage(STAMP_IT["stamp-" + bs.k].cv, bs.x - bs.h / 2, bs.y - bs.h / 2, bs.h, bs.h); c._stage?.(); };
}
