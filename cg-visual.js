/* CAIRO GLOBE — المحتوى المرئي: محرر الفيديو بالهوية + جرافيك القناة المتحرك + الريلز
   كل التصدير داخل المتصفح (فيديو WebM) — لا شيء يُرفع لأي خادم. */
"use strict";
const clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - clamp(v), 3), seg = (t, a, b) => clamp((t - a) / (b - a));
const inOut = (t, dur, a = .2, b = .8) => Math.min(ease(seg(t, a, b)), 1 - ease(seg(t, dur - b, dur - a)));
let MO = { tpl: "opener", d: {}, bg: "dark", img: null, imgs: [], playing: false, t: 0, raf: 0 };

/* ---------- قوالب الحركة (1920×1080 أو 1080×1920) ---------- */
function moBG(c, W, H) {
  if (MO.bg === "green") { c.fillStyle = "#00B140"; c.fillRect(0, 0, W, H); }
  else if (MO.bg === "photo" && MO.img) cgPhoto(c, MO.img, 0, 0, W, H, .3);
  else { c.fillStyle = MO.bg === "photo" ? CG.slot : CG.ink; c.fillRect(0, 0, W, H); if (MO.bg === "photo") { c.fillStyle = "#8A8C96"; c.font = "600 34px Cairo"; c.textAlign = "center"; c.fillText("ارفع لقطة الاستوديو أو الموقع", W / 2, H / 2); } }
}
function lowerThird(c, W, H, t, dur, { name = "", role = "", kicker = "", acc = CG.orange, right = true, bottom = 120 }) {
  const k = inOut(t, dur), k2 = inOut(t, dur, .45, 1.05); if (k <= 0) return;
  c.font = "900 64px Cairo"; const nw = c.measureText(name).width + (kicker ? c.measureText(kicker).width * .5 + 70 : 0) + 80; c.font = "700 36px Cairo"; const rw = c.measureText(role).width + 80;
  const bw = 150, bh = 140, x0 = right ? W - 120 : 120 + bw + Math.max(nw, rw), y0 = H - bottom - bh;
  // مربع الشعار
  c.save(); c.translate(right ? x0 - bw / 2 : 120 + bw / 2, y0 + bh / 2); c.scale(ease(seg(t, .1, .5)) * (1 - ease(seg(t, dur - .5, dur - .1))), 1); c.fillStyle = acc; c.fillRect(-bw / 2, -bh / 2, bw, bh); cgMark(c, -46, -46, 92, CG.ink, CG.paper); c.restore();
  const xr = right ? x0 - bw : 120 + bw + Math.max(nw, rw);
  c.save(); c.beginPath(); c.rect(xr - nw * k, y0, nw * k, 86); c.clip(); c.fillStyle = CG.ink; c.fillRect(xr - nw, y0, nw, 86);
  c.direction = "rtl"; c.textAlign = "right"; let x = xr - 40;
  if (kicker) { c.font = "900 26px Cairo"; const kw = c.measureText(kicker).width + 30; c.fillStyle = acc; cgRound(c, x - kw, y0 + 24, kw, 40, 8); c.fill(); c.fillStyle = CG.ink; c.fillText(kicker, x - 15, y0 + 53); x -= kw + 20; }
  c.font = "900 64px Cairo"; c.fillStyle = CG.paper; c.fillText(name, x, y0 + 68); c.restore();
  if (role) { c.save(); c.beginPath(); c.rect(xr - rw * k2, y0 + 86, rw * k2, 54); c.clip(); c.fillStyle = CG.paper; c.fillRect(xr - rw, y0 + 86, rw, 54); c.fillStyle = CG.ink; c.font = "700 36px Cairo"; c.direction = "rtl"; c.textAlign = "right"; c.fillText(role, xr - 40, y0 + 126); c.restore(); }
}
function liveBug(c, W, t) { const k = ease(seg(t, 0, .4)); c.globalAlpha = k; c.fillStyle = CG.ink; cgRound(c, W - 72 - 84, 56, 84, 84, 14); c.fill(); cgMark(c, W - 72 - 84 + 13, 69, 58); c.globalAlpha = 1; }
const MOT = {
  opener: { name: "الافتتاحية", dur: 6, size: [1920, 1080], fields: [], draw(c, W, H, t) {
    c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); const s = 300, x = W / 2 - s / 2, y = 250, k = s / 40;
    const p = ease(seg(t, .2, 1.4)); c.save(); c.translate(x, y); c.scale(k, k); c.strokeStyle = CG.paper; c.lineWidth = 7; c.beginPath(); c.arc(20, 20, 14, -Math.PI / 4, -Math.PI / 4 - (Math.PI * 1.5) * p, true); c.stroke();
    const dp = ease(seg(t, 1.3, 1.8)); c.fillStyle = CG.orange; c.beginPath(); c.arc(20, 20 - 20 * (1 - dp), 5 * dp, 0, 7); c.fill(); c.restore();
    const wp = ease(seg(t, 1.8, 2.8)); c.save(); c.beginPath(); c.rect(W / 2 - 560 * wp, 600, 1120 * wp, 160); c.clip(); c.direction = "ltr"; c.textAlign = "center"; c.fillStyle = CG.paper;
    c.font = `700 110px ${CG_SERIF}`; const a = c.measureText("Cairo Globe").width; c.font = "800 92px Cairo"; const b = c.measureText("كايرو جلوب").width; const tot = a + b + 60, x0 = W / 2 - tot / 2;
    c.textAlign = "left"; c.font = `700 110px ${CG_SERIF}`; c.fillText("Cairo Globe", x0, 720); c.globalAlpha = .5; c.fillRect(x0 + a + 28, 615, 3, 115); c.globalAlpha = 1; c.font = "800 92px Cairo"; c.fillText("كايرو جلوب", x0 + a + 60, 715); c.restore();
    c.globalAlpha = ease(seg(t, 2.8, 3.6)); c.textAlign = "center"; c.direction = "rtl"; c.font = "700 46px Cairo"; c.fillStyle = CG.muted; c.fillText("صوت لمصر، وعين على العالم", W / 2, 830); c.globalAlpha = 1;
    c.fillStyle = CG.orange; c.fillRect(0, H - 18, W * ease(seg(t, 2.6, 3.4)), 18);
    c.fillStyle = CG.ink; c.globalAlpha = seg(t, 5.4, 6); c.fillRect(0, 0, W, H); c.globalAlpha = 1; } },
  closing: { name: "الختام", dur: 5, size: [1920, 1080], fields: [], draw(c, W, H, t) {
    c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); const k = ease(seg(t, .2, 1)); c.globalAlpha = k; cgLogo(c, W / 2 - 330, 430, 62, "dark");
    c.textAlign = "center"; c.direction = "ltr"; c.font = "900 64px Cairo"; c.fillStyle = CG.orange; c.globalAlpha = ease(seg(t, 1, 1.8)); c.fillText("cairoglobe.com", W / 2, 600);
    c.globalAlpha = ease(seg(t, 1.6, 2.4)); c.direction = "rtl"; c.font = "700 40px Cairo"; c.fillStyle = CG.muted; c.fillText("تابعونا لأخبار مصر والعالم من منظور عربي", W / 2, 690); c.globalAlpha = 1;
    c.fillStyle = CG.orange; c.fillRect(0, H - 18, W, 18); c.fillStyle = CG.ink; c.globalAlpha = seg(t, 4.3, 5); c.fillRect(0, 0, W, H); c.globalAlpha = 1; } },
  anchor: { name: "اسم المذيع", dur: 7, size: [1920, 1080], fields: ["name", "role"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t); lowerThird(c, W, H, t, 7, { name: d.name || "اسم المذيع", role: d.role || "كايرو جلوب — اسم البرنامج", acc: CG.orange }); } },
  reporter: { name: "اسم المراسل والمكان", dur: 7, size: [1920, 1080], fields: ["name", "city"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t); lowerThird(c, W, H, t, 7, { name: d.name || "اسم المراسل", role: "◉ " + (d.city || "المدينة، الدولة"), kicker: "مراسل", acc: CG.teal }); } },
  guest: { name: "اسم الضيف", dur: 7, size: [1920, 1080], fields: ["name", "role"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t); lowerThird(c, W, H, t, 7, { name: d.name || "اسم الضيف", role: d.role || "المنصب والصفة", kicker: "ضيف", acc: CG.lav }); } },
  twoguests: { name: "ضيفين مع بعض", dur: 7, size: [1920, 1080], fields: ["name", "role", "nameB", "roleB"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t);
    lowerThird(c, W, H, t, 7, { name: d.name || "الضيف الأول", role: d.role || "صفته", kicker: "ضيف", acc: CG.lav, right: true });
    lowerThird(c, W, H, Math.max(0, t - .3), 6.7, { name: d.nameB || "الضيف الثاني", role: d.roleB || "صفته", kicker: "ضيف", acc: CG.lav, right: false }); } },
  lineup: { name: "ضيوف الحلقة (حتى 4 بالصور)", dur: 8, size: [1920, 1080], fields: ["title", "points"], photos: 4, draw(c, W, H, t, d) {
    c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); c.direction = "rtl"; c.textAlign = "right"; c.globalAlpha = ease(seg(t, 0, .6)); c.font = "900 72px Cairo"; c.fillStyle = CG.paper; c.fillText(d.title || "ضيوف الحلقة", W - 120, 170); c.fillStyle = CG.orange; c.fillRect(W - 120 - 160, 200, 160, 8); c.globalAlpha = 1;
    const g = (d.points || []).filter(Boolean).slice(0, 4), n = Math.max(1, g.length || 3), cw = (W - 240 - (n - 1) * 40) / n;
    for (let i = 0; i < n; i++) { const k = inOut(t - .5 - i * .35, 7.5 - i * .35, 0, .6); if (k <= 0) continue; const x = W - 120 - (i + 1) * cw - i * 40, y = 280 + (1 - k) * 80; c.globalAlpha = k;
      cgPhoto(c, MO.imgs[i], x, y, cw, 520, .2, "صورة الضيف", 18); const [nm, rl] = String(g[i] || "الاسم | الصفة").split("|").map(s => s.trim());
      c.fillStyle = CG.paper; c.font = "900 44px Cairo"; c.textAlign = "right"; c.fillText(nm || "", x + cw, y + 590); c.font = "600 30px Cairo"; c.fillStyle = CG.muted; c.fillText(rl || "", x + cw, y + 640); c.globalAlpha = 1; }
    cgLogo(c, 120, H - 90, 30, "dark"); c.fillStyle = CG.orange; c.fillRect(0, H - 18, W, 18); } },
  breaking: { name: "عاجل + الخبر", dur: 7, size: [1920, 1080], fields: ["title"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t);
    const sw = ease(seg(t, 0, .45)), sw2 = ease(seg(t, .35, .8)); if (t < 1.1) { c.fillStyle = CG.orange; c.fillRect(W - W * sw, 0, W * sw, H); c.fillStyle = CG.ink; c.fillRect(W - W * sw2, 0, W * sw2 * (1 - seg(t, .8, 1.1)), H); }
    const k = inOut(t, 7, .9, 1.4); if (k <= 0) return; const y = H - 92 - 110; c.fillStyle = CG.orange; c.fillRect(W - 300 * k, y, 300 * k, 110);
    c.direction = "rtl"; c.textAlign = "right"; c.font = "900 64px Cairo"; c.fillStyle = CG.ink; c.save(); c.beginPath(); c.rect(W - 300, y, 300, 110); c.clip(); c.fillText("عاجل", W - 60, y + 78);
    c.beginPath(); c.arc(W - 30, y + 55, 11 * (.7 + .3 * Math.sin(t * 8)), 0, 7); c.fill(); c.restore();
    c.save(); c.beginPath(); c.rect(W - 300 - (W - 300) * k, y, (W - 300) * k, 110); c.clip(); c.fillStyle = CG.ink; c.fillRect(0, y, W - 300, 110); c.fillStyle = CG.paper; c.font = "900 56px Cairo"; c.fillText(d.title || "نص الخبر العاجل في سطر واحد", W - 340, y + 74); c.restore();
    tickerBar(c, W, H, t, ["تابعوا التفاصيل على cairoglobe.com"]); } },
  ticker: { name: "شريط الأخبار والساعة", dur: 14, size: [1920, 1080], fields: ["points"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); liveBug(c, W, t); tickerBar(c, W, H, t, (d.points || []).filter(Boolean).length ? d.points : ["الخبر الأول في الشريط", "الخبر الثاني", "الخبر الثالث"]); } },
  quote: { name: "اقتباس كلمة بكلمة", dur: 9, size: [1920, 1080], fields: ["quote", "name", "role"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H);
    const g = c.createLinearGradient(W, 0, W * .3, 0); g.addColorStop(0, "rgba(20,21,26,.95)"); g.addColorStop(1, "rgba(20,21,26,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.font = `700 200px ${CG_SERIF}`; c.fillStyle = CG.orange; c.direction = "ltr"; c.textAlign = "right"; c.globalAlpha = ease(seg(t, 0, .5)); c.fillText("”", W - 120, 300); c.globalAlpha = 1;
    const words = String(d.quote || "نص الاقتباس كما قيل حرفيًا").split(/\s+/), shown = Math.floor(words.length * seg(t, .6, 6.2)); c.font = "800 64px Cairo"; const lines = cgWrap(c, words.slice(0, Math.max(1, shown)).join(" "), 1000);
    let y = 330; lines.slice(0, 6).forEach(l => { y += 92; c.direction = "rtl"; c.textAlign = "right"; c.fillStyle = CG.paper; c.fillText(l, W - 120, y); });
    c.globalAlpha = ease(seg(t, 6.3, 7)); c.font = "900 44px Cairo"; c.fillStyle = CG.paper; c.fillText(d.name || "", W - 120, y + 110); c.font = "600 32px Cairo"; c.fillStyle = CG.muted; c.fillText(d.role || "", W - 120, y + 160); c.globalAlpha = 1; cgLogo(c, 120, H - 90, 30, "dark"); } },
  alaboud: { name: "خريطة «على بُعد»", dur: 8, size: [1920, 1080], fields: ["city", "km"], country: true, draw(c, W, H, t, d) { c.fillStyle = CG.ink; c.fillRect(0, 0, W, H); drawWorld(c, W, H, t, d); } },
  stinger: { name: "فاصل سريع (ستينجر)", dur: 1.4, size: [1920, 1080], fields: [], draw(c, W, H, t) { c.clearRect(0, 0, W, H); if (MO.bg !== "green") { c.fillStyle = MO.bg === "dark" ? CG.ink : "#000"; c.fillRect(0, 0, W, H); } else { c.fillStyle = "#00B140"; c.fillRect(0, 0, W, H); }
    [[CG.orange, 0], [CG.ink, .12], [CG.paper, .24]].forEach(([col, o]) => { const a = ease(seg(t, o, o + .5)), b = ease(seg(t, o + .6, o + 1.1)); c.fillStyle = col; c.fillRect(W - W * a, 0, W * (a - b), H); });
    const k = Math.min(ease(seg(t, .4, .7)), 1 - ease(seg(t, .9, 1.2))); if (k > 0) { c.globalAlpha = k; cgMark(c, W / 2 - 90, H / 2 - 90, 180, CG.ink, CG.orange); c.globalAlpha = 1; } } },
  reelopen: { name: "افتتاحية ريلز (عمودي)", dur: 3, size: [1080, 1920], fields: ["title", "key"], bg: "photo", draw(c, W, H, t, d) { moBG(c, W, H); cgFade(c, 900, 1500, "rgba(20,21,26,.95)", W); c.fillStyle = "rgba(20,21,26,.95)"; c.fillRect(0, 1500, W, H - 1500); cgLogo(c, 64, 260, 22, "dark");
    c.font = "900 100px Cairo"; const words = String(d.title || "جملة الخطّاف في أول 3 ثواني").split(/\s+/), n = Math.ceil(words.length * seg(t, .1, 2.2)); const lines = cgWrap(c, words.slice(0, Math.max(1, n)).join(" "), W - 128).slice(0, 5);
    let y = 1450 - lines.length * 120; const kw = new Set(String(d.key || "").split(/\s+/)); lines.forEach(l => { y += 120; cgRich(c, l, W - 64, y, d.key, CG.orange, CG.paper); }); c.fillStyle = CG.orange; c.fillRect(0, H - 14, W, 14); } }
};
function tickerBar(c, W, H, t, items) {
  const y = H - 92; c.fillStyle = CG.paper; c.fillRect(0, y, W, 92); c.fillStyle = CG.ink; c.fillRect(W - 110, y, 110, 92); cgMark(c, W - 110 + 29, y + 20, 52);
  c.fillStyle = CG.orange; c.fillRect(0, y, 190, 92); c.fillStyle = CG.ink; c.font = "900 40px Cairo"; c.direction = "ltr"; c.textAlign = "center";
  const now = new Date(); c.fillText(now.toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }), 95, y + 60);
  c.save(); c.beginPath(); c.rect(190, y, W - 300, 92); c.clip(); c.font = "700 36px Cairo"; c.direction = "rtl"; c.textAlign = "left";
  const txt = items.join("     ●     ") + "     ●     "; const tw = c.measureText(txt).width; let x = 190 + ((t * 140) % tw) - tw;
  for (let i = 0; i < 4; i++) { c.fillStyle = CG.ink; c.fillText(txt, x + i * tw, y + 60); } c.restore();
}
let CGWORLD = null;
async function loadWorld() { if (CGWORLD) return CGWORLD; const topo = await (await fetch("vendor/countries-110m.json")).json(); CGWORLD = topojson.feature(topo, topo.objects.countries).features; return CGWORLD; }
function countryFeature(code) { const c = D.cby[code]; if (!c || !CGWORLD) return null; return CGWORLD.find(f => String(+f.id) === String(+c.numeric)); }
const CAIRO = [31.2357, 30.0444];
function kmFromCairo(lonlat) { const R = 6371, r = x => x * Math.PI / 180; const [l1, p1] = CAIRO, [l2, p2] = lonlat; const a = Math.sin(r(p2 - p1) / 2) ** 2 + Math.cos(r(p1)) * Math.cos(r(p2)) * Math.sin(r(l2 - l1) / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(a)) / 10) * 10; }
function drawWorld(c, W, H, t, d) {
  if (!CGWORLD) { c.fillStyle = CG.muted; c.font = "600 34px Cairo"; c.textAlign = "center"; c.fillText("جارٍ تحميل الخريطة…", W / 2, H / 2); return; }
  const proj = d3.geoEquirectangular().fitExtent([[60, 120], [W - 60, H - 140]], { type: "Sphere" }), path = d3.geoPath(proj, c), f = countryFeature(d._code);
  CGWORLD.forEach(g => { if (g.properties?.name === "Antarctica") return; c.beginPath(); path(g); c.fillStyle = g === f ? CG.orange : (+g.id === 818 ? CG.paper : "#2F323C"); c.fill(); });
  const A = proj(CAIRO), B = f ? proj(d3.geoCentroid(f)) : [A[0] + 300, A[1] - 100], p = ease(seg(t, .6, 3));
  const mx = (A[0] + B[0]) / 2, my = Math.min(A[1], B[1]) - Math.hypot(B[0] - A[0], B[1] - A[1]) * .35; c.setLineDash([6, 14]); c.lineCap = "round"; c.strokeStyle = CG.paper; c.lineWidth = 5; c.beginPath();
  for (let i = 0; i <= 60 * p; i++) { const u = i / 60, x = (1 - u) ** 2 * A[0] + 2 * (1 - u) * u * mx + u * u * B[0], y = (1 - u) ** 2 * A[1] + 2 * (1 - u) * u * my + u * u * B[1]; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]);
  c.fillStyle = CG.orange; c.beginPath(); c.arc(A[0], A[1], 12, 0, 7); c.fill(); if (p > .98) { c.fillStyle = CG.teal; c.beginPath(); c.arc(B[0], B[1], 12 + 4 * Math.sin(t * 6), 0, 7); c.fill(); }
  const km = Math.round((+String(d.km || "").replace(/\D/g, "") || 0) * ease(seg(t, 1, 3.4)));
  c.fillStyle = "rgba(20,21,26,.88)"; cgRound(c, W - 640, 60, 580, 200, 18); c.fill(); c.direction = "rtl"; c.textAlign = "right"; c.font = "900 30px Cairo"; c.fillStyle = CG.orange; c.fillText("على بُعد", W - 100, 115);
  c.font = "900 92px Cairo"; c.fillStyle = CG.paper; c.direction = "ltr"; c.fillText(km.toLocaleString("en-US") + " km", W - 100, 215); c.direction = "rtl"; c.font = "700 30px Cairo"; c.fillStyle = CG.muted; c.fillText("من القاهرة إلى " + (d.city || cName(d._code) || ""), W - 100, 250);
  cgLogo(c, 60, H - 70, 28, "dark");
}

/* ---------- الصفحة ---------- */
VIEW_STATE.visual = { tab: "motion" };
VIEWS.visual = () => {
  const v = VIEW_STATE.visual, tb = (k, n) => `<button class="${v.tab === k ? "on" : ""}" onclick="VIEW_STATE.visual.tab='${k}';route()">${n}</button>`;
  return `<h1>المحتوى <em>المرئي</em></h1><p class="sub">جرافيك القناة المتحرك، ومحرر الفيديو بهوية كايرو جلوب، والريلز، والفيديوهات الأكثر انتشارًا. كل شيء يتصدّر فيديو من المتصفح مباشرة.</p>
  <div class="tabs">${tb("motion", "جرافيك القناة (حركة)")}${tb("studio", "استوديو الفيديو ★")}${tb("editor", "المونتاج والترجمة")}${tb("trend", "الفيديوهات الأكثر انتشارًا")}</div>
  ${v.tab === "motion" ? motionUI() : v.tab === "studio" ? studioUI() : v.tab === "editor" ? editorUI() : `<div class="note">صفحة الفيديوهات الأكثر انتشارًا عالميًا وفي كل دولة.</div><a class="btn" href="#/videos">افتح الفيديوهات الأكثر انتشارًا ←</a>`}`;
};
AFTER.visual = () => { if (VIEW_STATE.visual.tab === "motion") motionAfter(); if (VIEW_STATE.visual.tab === "editor") editorAfter(); if (VIEW_STATE.visual.tab === "studio") studioAfter(); };

function motionUI() {
  const T = MOT[MO.tpl], fld = k => { const [lbl, ty] = F[k] || [k, "text"]; const v = MO.d[k]; return ty === "list" ? `<label class="fl">${k === "points" && MO.tpl === "lineup" ? "الضيوف (كل سطر: الاسم | الصفة)" : lbl}<textarea data-m="${k}" style="min-height:110px" oninput="moEdit(this)">${esc((v || []).join("\n"))}</textarea></label>` : `<label class="fl">${lbl}<input data-m="${k}" value="${esc(v || "")}" oninput="moEdit(this)"></label>`; };
  return `<div class="grid g2"><div class="panel">
  <div class="chips">${Object.entries(MOT).map(([k, m]) => `<button class="chip ${MO.tpl === k ? "on" : ""}" onclick="moPick('${k}')">${m.name}</button>`).join("")}</div>
  <h2>${T.name} — ${T.size[0]}×${T.size[1]} · ${T.dur} ثانية</h2>
  ${T.fields.map(fld).join("")}
  ${T.country ? `<label class="fl">الدولة <select onchange="moCountry(this.value)"><option value="">—</option>${D.countries.slice().sort((a, b) => a.ar.localeCompare(b.ar, "ar")).map(c => `<option value="${c.code}" ${MO.d._code === c.code ? "selected" : ""}>${esc(c.ar)}</option>`).join("")}</select></label>` : ""}
  ${T.photos ? [...Array(T.photos)].map((_, i) => `<label class="fl">صورة الضيف ${i + 1} <input type="file" accept="image/*" onchange="moImgs(this,${i})"></label>`).join("") : ""}
  <div class="filters"><label>الخلفية <select onchange="MO.bg=this.value;moFrame()"><option value="dark" ${MO.bg === "dark" ? "selected" : ""}>حبر الهوية</option><option value="green" ${MO.bg === "green" ? "selected" : ""}>أخضر كروما (للمونتاج)</option><option value="photo" ${MO.bg === "photo" ? "selected" : ""}>لقطة من عندي</option></select></label>
  <label>اللقطة <input type="file" accept="image/*" onchange="moBgImg(this)"></label></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="moPlay()">▶ تشغيل</button><button class="btn ghost" onclick="moStop()">■ إيقاف</button><button class="btn teal" id="morec" onclick="moRecord()">تصدير فيديو (WebM)</button></div>
  <div class="note">«أخضر كروما»: حط الفيديو فوق لقطتك في CapCut (مجاني) واستخدم «إزالة الخلفية/Chroma Key» على اللون الأخضر — كده الاسم أو الشريط يظهر فوق الفيديو بتاعك. التصدير بيشتغل في الوقت الحقيقي، فسيب الصفحة مفتوحة لحد ما يخلص.</div>
  </div><div><canvas id="moc" style="width:100%;border-radius:12px;background:#14151A"></canvas><input type="range" id="mot" min="0" max="1000" value="${Math.round(MO.t / T.dur * 1000)}" style="width:100%" oninput="moStop();MO.t=this.value/1000*MOT[MO.tpl].dur;moFrame()"></div></div>`;
}
function motionAfter() { const T = MOT[MO.tpl]; if (T.bg && !MO.bgSet) MO.bg = MO.img ? "photo" : "dark"; if (T.country) loadWorld().then(moFrame); cgFonts().then(() => { if (!MO.t) MO.t = Math.min(T.dur * .5, 3.5); moFrame(); }); }
window.moPick = k => { moStop(); MO.tpl = k; MO.t = 0; MO.bgSet = false; route(); };
window.moEdit = el => { const k = el.dataset.m; MO.d[k] = (F[k]?.[1] === "list") ? el.value.split("\n").map(x => x.trim()).filter(Boolean) : el.value; if (!MO.playing) moFrame(); };
window.moCountry = code => { MO.d._code = code; loadWorld().then(() => { const f = countryFeature(code); if (f) { MO.d.km = String(kmFromCairo(d3.geoCentroid(f))); MO.d.city = MO.d.city || cName(code); const i = document.querySelector('[data-m="km"]'); if (i) i.value = MO.d.km; const j = document.querySelector('[data-m="city"]'); if (j && !j.value) j.value = MO.d.city; } moFrame(); }); };
window.moImgs = async (el, i) => { const f = el.files[0]; if (f) { MO.imgs[i] = await cgLoadImage(f); moFrame(); } };
window.moBgImg = async el => { const f = el.files[0]; if (f) { MO.img = await cgLoadImage(f, 2400); MO.bg = "photo"; MO.bgSet = true; moFrame(); } };
function moFrame() { const c = $("#moc"); if (!c) return; const T = MOT[MO.tpl]; if (c.width !== T.size[0]) { c.width = T.size[0]; c.height = T.size[1]; } const x = c.getContext("2d"); x.save(); T.draw(x, T.size[0], T.size[1], Math.min(MO.t, T.dur - .001), MO.d); x.restore(); const r = $("#mot"); if (r) r.value = Math.round(MO.t / T.dur * 1000); }
window.moPlay = (onEnd) => { moStop(); const T = MOT[MO.tpl]; MO.playing = true; const start = performance.now(); MO.t = 0;
  const loop = now => { MO.t = (now - start) / 1000; if (MO.t >= T.dur) { MO.t = T.dur; moFrame(); MO.playing = false; if (typeof onEnd === "function") onEnd(); return; } moFrame(); MO.raf = requestAnimationFrame(loop); }; MO.raf = requestAnimationFrame(loop); };
window.moStop = () => { cancelAnimationFrame(MO.raf); MO.playing = false; };
function recorderFor(stream, preferMp4 = false) {
  const types = [...(preferMp4 ? ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a"] : []), "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm;codecs=vp9", "video/webm"]; const mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error("المتصفح لا يدعم تسجيل الفيديو — استخدم Chrome أو Edge على الكمبيوتر");
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12e6 }), chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data); return { rec, chunks, mime };
}
window.moRecord = () => {
  const c = $("#moc"); try { const { rec, chunks } = recorderFor(c.captureStream(30)); const b = $("#morec"); b.disabled = true; b.textContent = "جارٍ التسجيل…";
    rec.onstop = () => { const blob = new Blob(chunks, { type: "video/webm" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `cairo-globe-${MO.tpl}-${Date.now()}.webm`; a.click(); b.disabled = false; b.textContent = "تصدير فيديو (WebM)"; toast("نزل الفيديو"); };
    rec.start(); moPlay(() => setTimeout(() => rec.stop(), 300)); } catch (e) { toast(e.message); }
};

/* ---------- المونتاج بالهوية: مقدمة + فيديو + نهاية ← فيديو واحد، مع الخط والكلام والترجمة ---------- */
const VE = { aspect: "9:16", fit: "cover", hook: "", key: "", name: "", role: "", lowerAt: 4, subs: "", subs2: "", subMode: "ar", texts: "", textPos: "top", source: "",
  end: true, logo: true, logoAll: false, font: "Cairo", size: 100, subColor: "#F4F1EA", subBg: true, mp4: true,
  el: { intro: null, main: null, outro: null }, names: { intro: "", main: "", outro: "" }, files: {}, src: {}, actx: null, dest: null, playing: false, t: 0 };
const ASP = { "9:16": [1080, 1920, "ريلز/ستوري 9:16"], "1:1": [1080, 1080, "مربع 1:1"], "16:9": [1920, 1080, "يوتيوب/القناة 16:9"], "4:5": [1080, 1350, "فيسبوك 4:5"] };
const VE_FONTS = { "Cairo": "Cairo", "Tajawal": "Tajawal", "Almarai": "Almarai", "Noto Kufi Arabic": "Noto Kufi Arabic", "IBM Plex Sans Arabic": "IBM Plex Sans Arabic", "Readex Pro": "Readex Pro" };
const VE_SLOTS = { intro: "1) المقدمة (اختياري)", main: "2) الفيديو الأساسي", outro: "3) النهاية (اختياري)" };
const VE_END = 2.4;
(function veLoadFonts() { if (document.getElementById("vefonts")) return; const l = document.createElement("link"); l.id = "vefonts"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800&family=Almarai:wght@700;800&family=Noto+Kufi+Arabic:wght@600;800&family=IBM+Plex+Sans+Arabic:wght@600;700&family=Readex+Pro:wght@600;700&display=swap"; document.head.appendChild(l); })();
const vf = (w, px) => `${w} ${Math.round(px * VE.size / 100)}px "${VE.font}", Cairo`;

function editorUI() {
  const inp = (k, ph) => `<label class="fl">${ph}<input value="${esc(VE[k])}" oninput="VE['${k}']=this.value;veFrame()"></label>`;
  const slot = k => `<div class="veslot ${VE.el[k] ? "on" : ""}"><b>${VE_SLOTS[k]}</b><span>${VE.el[k] ? esc(VE.names[k]) + " · " + fmtT(VE.el[k].duration) : "لم يُرفع"}</span>
    <label class="btn ghost">${VE.el[k] ? "تغيير" : "ارفع"}<input type="file" accept="video/*" hidden onchange="veLoad('${k}',this)"></label>${VE.el[k] ? `<button class="btn ghost" onclick="veClear('${k}')">✕</button>` : ""}</div>`;
  return `<div class="grid g2"><div class="panel">
  <h3>الملفات</h3>${slot("intro")}${slot("main")}${slot("outro")}
  <div class="note">الثلاثة بيتجمعوا بالترتيب في فيديو واحد. لو ما رفعتش نهاية، يتحط كارت نهاية كايرو جلوب (لو متعلّم).</div>
  <div class="filters"><label>المقاس <select onchange="VE.aspect=this.value;veSize();veFrame()">${Object.entries(ASP).map(([k, v]) => `<option value="${k}" ${VE.aspect === k ? "selected" : ""}>${v[2]}</option>`).join("")}</select></label>
   <label>العرض <select onchange="VE.fit=this.value;veFrame()"><option value="cover" ${VE.fit === "cover" ? "selected" : ""}>يملأ الشاشة (قص)</option><option value="contain" ${VE.fit === "contain" ? "selected" : ""}>الفيديو كامل</option></select></label></div>
  <div class="filters"><label><input type="checkbox" ${VE.logo ? "checked" : ""} onchange="VE.logo=this.checked;veFrame()"> الشعار في الركن</label>
   <label><input type="checkbox" ${VE.logoAll ? "checked" : ""} onchange="VE.logoAll=this.checked;veFrame()"> الشعار على المقدمة والنهاية كمان</label>
   <label><input type="checkbox" ${VE.end ? "checked" : ""} onchange="VE.end=this.checked;veDur()"> كارت نهاية كايرو جلوب لو مفيش نهاية</label></div>

  <h3>الخط والكلام</h3>
  <div class="filters"><label>الخط <select onchange="VE.font=this.value;document.fonts.load('800 40px &quot;'+this.value+'&quot;','عربي').then(veFrame)">${Object.keys(VE_FONTS).map(f => `<option ${VE.font === f ? "selected" : ""}>${f}</option>`).join("")}</select></label>
   <label>الحجم <input type="range" min="70" max="150" value="${VE.size}" oninput="VE.size=+this.value;veFrame()"></label>
   <label>لون الترجمة <input type="color" value="${VE.subColor}" oninput="VE.subColor=this.value;veFrame()"></label>
   <label><input type="checkbox" ${VE.subBg ? "checked" : ""} onchange="VE.subBg=this.checked;veFrame()"> خلفية ورا الترجمة</label></div>
  ${inp("hook", "جملة الخطّاف (أول 3 ثوانٍ من الفيديو الأساسي)")}${inp("key", "الكلمة الملوّنة في الخطّاف")}
  ${inp("name", "اسم المتحدث (يظهر أسفل الشاشة)")}${inp("role", "صفة المتحدث")}
  <label class="fl">ظهور الاسم عند الثانية <input type="number" min="0" value="${VE.lowerAt}" oninput="VE.lowerAt=+this.value;veFrame()"></label>
  <label class="fl">نصوص على الشاشة — كل سطر: البداية-النهاية | النص | كلمة ملوّنة (اختياري)<textarea style="min-height:80px" placeholder="0:05-0:09 | 233 طفلًا في أكبر تجربة | 233" oninput="VE.texts=this.value;veFrame()">${esc(VE.texts)}</textarea></label>
  <div class="filters"><label>مكان النصوص <select onchange="VE.textPos=this.value;veFrame()">${[["top", "فوق"], ["middle", "النص"], ["bottom", "تحت"]].map(([k, n]) => `<option value="${k}" ${VE.textPos === k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>

  <h3>الترجمة</h3>
  <div class="filters"><label class="btn ghost">ارفع ملف ترجمة (SRT / VTT)<input type="file" accept=".srt,.vtt,text/plain" hidden onchange="veSrt(this)"></label>
   <button class="btn ghost" id="vetr" onclick="veTranscribe()">تفريغ الكلام تلقائيًا (Gemini)</button>
   <button class="btn ghost" id="vetl" onclick="veTranslate()">ترجم للغة التانية (Gemini)</button>
   <button class="btn ghost" onclick="veSaveSrt()">تنزيل SRT</button></div>
  <label class="fl">الترجمة — كل سطر: البداية-النهاية | النص (الوقت من بداية الفيديو الأساسي)<textarea id="vesubs" style="min-height:130px" placeholder="0:03-0:06 | قال الوزير…" oninput="VE.subs=this.value;veFrame()">${esc(VE.subs)}</textarea></label>
  <label class="fl">الترجمة باللغة التانية (اختياري)<textarea id="vesubs2" style="min-height:90px" placeholder="0:03-0:06 | The minister said…" oninput="VE.subs2=this.value;veFrame()">${esc(VE.subs2)}</textarea></label>
  <div class="filters"><label>يظهر على الفيديو <select onchange="VE.subMode=this.value;veFrame()">${[["ar", "الترجمة الأولى"], ["en", "الترجمة التانية"], ["both", "الاتنين"], ["none", "بدون ترجمة"]].map(([k, n]) => `<option value="${k}" ${VE.subMode === k ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
  ${inp("source", "المصدر (في كارت النهاية)")}
  <div class="filters"><label><input type="checkbox" ${VE.mp4 ? "checked" : ""} onchange="VE.mp4=this.checked"> صدّر MP4 لو المتصفح يدعمه (أنسب لفيسبوك)</label></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="vePlay()">▶ معاينة</button><button class="btn ghost" onclick="veStop()">■</button><button class="btn teal" id="verec" onclick="veExport()">ادمج وصدّر الفيديو</button></div>
  <div class="note">التصدير بيشغّل الفيديو كله من أوله لآخره بالصوت — سيب الصفحة مفتوحة وما تقفلش التبويب. استخدم Chrome أو Edge على الكمبيوتر.</div>
  </div><div style="position:sticky;top:10px;align-self:start"><canvas id="vec" style="width:100%;max-width:${VE.aspect === "16:9" ? 720 : 420}px;border-radius:12px;background:#14151A"></canvas>
   <input type="range" id="vescrub" min="0" max="1000" value="0" style="width:100%;max-width:420px" oninput="veSeek(this.value)"><div class="meta" id="vetime"></div><div id="veclips" style="display:none"></div></div></div>`;
}
const fmtT = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "—";
const tsec = s => { const p = String(s).trim().replace(",", ".").split(":").map(Number); return p.reduce((a, v) => a * 60 + v, 0) || 0; };
const fmtS = s => { const m = Math.floor(s / 60), r = (s % 60).toFixed(1); return `${m}:${r.padStart(4, "0")}`; };
const parseLines = txt => String(txt || "").split("\n").map(l => { const m = l.match(/^\s*([\d:.,]+)\s*-\s*([\d:.,]+)\s*\|\s*([^|]+?)\s*(?:\|\s*(.+))?$/); return m ? [tsec(m[1]), tsec(m[2]), m[3].trim(), (m[4] || "").trim()] : null; }).filter(Boolean);
const parseSubs = () => parseLines(VE.subs);
function veSize() { const c = $("#vec"); if (!c) return; const [W, H] = ASP[VE.aspect]; c.width = W; c.height = H; }
function editorAfter() { veSize(); Object.entries(VE.el).forEach(([k, v]) => v && $("#veclips").appendChild(v)); veDur(); cgFonts().then(() => veFrame()); }

/* الملفات والصوت */
window.veLoad = (k, inp) => { const f = inp.files[0]; if (!f) return; const v = document.createElement("video"); v.playsInline = true; v.preload = "auto"; v.src = URL.createObjectURL(f);
  v.onloadedmetadata = () => { VE.el[k] = v; VE.names[k] = f.name; VE.files[k] = f; delete VE.src[k]; route(); toast("اترفع: " + VE_SLOTS[k].replace(/^\d\) /, "")); };
  v.onerror = () => toast("الملف ده مش فيديو يقدر المتصفح يقراه — جرّب MP4"); };
window.veClear = k => { VE.el[k] = null; VE.names[k] = ""; delete VE.files[k]; delete VE.src[k]; route(); };
function veAudio() {
  VE.actx = VE.actx || new (window.AudioContext || window.webkitAudioContext)(); VE.dest = VE.dest || VE.actx.createMediaStreamDestination();
  Object.entries(VE.el).forEach(([k, v]) => { if (v && !VE.src[k]) { const s = VE.actx.createMediaElementSource(v); s.connect(VE.actx.destination); s.connect(VE.dest); VE.src[k] = s; } });
  return VE.actx.resume();
}
function veSegs() { const L = []; let t = 0; for (const k of ["intro", "main", "outro"]) { const v = VE.el[k]; if (v) { L.push({ k, v, a: t, d: v.duration }); t += v.duration; } }
  if (!VE.el.outro && VE.end && VE.el.main) { L.push({ k: "card", a: t, d: VE_END }); t += VE_END; } return { L, T: t }; }
function veDur() { const { T } = veSegs(); const el = $("#vetime"); if (el) el.textContent = T ? `المدة الكلية: ${fmtT(T)}` : ""; return T; }
const veAt = t => { const { L } = veSegs(); return L.find(s => t >= s.a && t < s.a + s.d) || L[L.length - 1]; };

/* الرسم */
function veDraw(x, v, W, H) {
  if (!v || v.readyState < 2) return false; const r = VE.fit === "cover" ? Math.max(W / v.videoWidth, H / v.videoHeight) : Math.min(W / v.videoWidth, H / v.videoHeight);
  const dw = v.videoWidth * r, dh = v.videoHeight * r; x.drawImage(v, (W - dw) / 2, (H - dh) / 2, dw, dh); return true;
}
function veBox(x, lines, W, yTop, px, color, bg) {
  const lh = px * 1.45, bh = lines.length * lh + 26, bw = Math.max(...lines.map(l => x.measureText(l).width)) + 56;
  if (bg) { x.fillStyle = "rgba(20,21,26,.82)"; cgRound(x, (W - bw) / 2, yTop, bw, bh, 14); x.fill(); }
  x.fillStyle = color; x.textAlign = "center"; x.direction = /[\u0600-\u06FF]/.test(lines.join("")) ? "rtl" : "ltr"; if (!bg) { x.shadowColor = "rgba(0,0,0,.85)"; x.shadowBlur = 10; }
  lines.forEach((l, i) => x.fillText(l, W / 2, yTop + 13 + (i + .78) * lh)); x.shadowBlur = 0; return bh;
}
function veFrame(tOv) {
  const c = $("#vec"); if (!c) return; const x = c.getContext("2d"), [W, H] = ASP[VE.aspect], t = tOv ?? VE.t, s = veAt(t), safeT = H > W ? 250 : 60, safeB = H > W ? 300 : 80, P = H > W;
  x.fillStyle = CG.ink; x.fillRect(0, 0, W, H);
  if (!s) { x.fillStyle = "#8A8C96"; x.font = "600 34px Cairo"; x.textAlign = "center"; x.direction = "rtl"; x.fillText("ارفع الفيديو الأساسي", W / 2, H / 2); return; }
  if (s.k === "card") { veEnd(x, W, H, t - s.a); return; }
  veDraw(x, s.v, W, H);
  if (VE.logo && (s.k === "main" || VE.logoAll)) cgLogo(x, 48, safeT + 10, P ? 22 : 26, "dark");
  if (s.k !== "main") { x.fillStyle = CG.orange; x.fillRect(0, H - 12, W, 12); return; }
  const lt = t - s.a;
  if (VE.hook && lt < 3.2) { const fs = Math.round((P ? 76 : 64) * VE.size / 100), k = Math.min(ease(seg(lt, 0, .35)), 1 - ease(seg(lt, 2.8, 3.2))); x.globalAlpha = k; x.font = vf(900, P ? 76 : 64); x.direction = "rtl";
    const lines = cgWrap(x, VE.hook, W - 160).slice(0, 3); let y = safeT + 80;
    lines.forEach(l => { const lw = x.measureText(l).width; x.fillStyle = CG.ink; x.fillRect(W - 64 - lw - 40, y, lw + 40, fs * 1.35); x.font = vf(900, P ? 76 : 64); cgRich(x, l, W - 84, y + fs * 1.05, VE.key, CG.orange, CG.paper); y += fs * 1.35; }); x.globalAlpha = 1; }
  if (VE.name && lt >= VE.lowerAt && lt < VE.lowerAt + 6) lowerThirdSmall(x, W, H, lt - VE.lowerAt, safeB);
  // نصوص على الشاشة
  parseLines(VE.texts).filter(([a, b]) => lt >= a && lt < b).slice(0, 1).forEach(([a, b, txt, key]) => {
    const fs = Math.round((P ? 64 : 56) * VE.size / 100), k = Math.min(ease(seg(lt, a, a + .3)), 1 - ease(seg(lt, b - .3, b))); x.globalAlpha = k; x.font = vf(900, P ? 64 : 56); x.direction = "rtl";
    const lines = cgWrap(x, txt, W - 200).slice(0, 3), bh = lines.length * fs * 1.4 + 40, y0 = VE.textPos === "top" ? safeT + 90 : VE.textPos === "middle" ? (H - bh) / 2 : H - safeB - bh - 260;
    const bw = Math.max(...lines.map(l => x.measureText(l).width)) + 80; x.fillStyle = "rgba(20,21,26,.88)"; cgRound(x, (W - bw) / 2, y0, bw, bh, 18); x.fill(); x.fillStyle = CG.orange; x.fillRect((W + bw) / 2 - 10, y0, 10, bh);
    lines.forEach((l, i) => { x.font = vf(900, P ? 64 : 56); x.textAlign = "right"; const lw = x.measureText(l).width; cgRich(x, l, W / 2 + lw / 2, y0 + 20 + (i + .8) * fs * 1.4, key, CG.orange, CG.paper); }); x.globalAlpha = 1; });
  // الترجمة
  if (VE.subMode !== "none") {
    const s1 = (VE.subMode === "ar" || VE.subMode === "both") ? parseLines(VE.subs).find(([a, b]) => lt >= a && lt < b) : null;
    const s2 = (VE.subMode === "en" || VE.subMode === "both") ? parseLines(VE.subs2).find(([a, b]) => lt >= a && lt < b) : null;
    let y = H - safeB - 20;
    if (s2) { x.font = vf(700, VE.subMode === "both" ? (P ? 36 : 32) : (P ? 50 : 44)); const px = Math.round((VE.subMode === "both" ? (P ? 36 : 32) : (P ? 50 : 44)) * VE.size / 100); const ls = cgWrap(x, s2[2], W - 200).slice(0, 2); y -= ls.length * px * 1.45 + 26; veBox(x, ls, W, y, px, VE.subMode === "both" ? CG.muted : VE.subColor, VE.subBg); y -= 10; }
    if (s1) { x.font = vf(700, P ? 50 : 44); const px = Math.round((P ? 50 : 44) * VE.size / 100); const ls = cgWrap(x, s1[2], W - 200).slice(0, 2); y -= ls.length * px * 1.45 + 26; veBox(x, ls, W, y, px, VE.subColor, VE.subBg); }
  }
  x.fillStyle = CG.orange; x.fillRect(0, H - 12, W, 12);
}
function lowerThirdSmall(x, W, H, t, safeB) { const s = H > W ? .8 : .7; x.save(); x.translate(W, H - safeB - 210 * s); x.scale(s, s); x.translate(-W, 0); lowerThird(x, W, 210, Math.min(t, 5.99), 6, { name: VE.name, role: VE.role, acc: CG.orange, bottom: 40 }); x.restore(); }
function veEnd(x, W, H, t) { x.fillStyle = CG.ink; x.fillRect(0, 0, W, H); const k = ease(seg(t, 0, .5)); x.globalAlpha = k; cgMark(x, W / 2 - 90, H / 2 - 230, 180); x.textAlign = "center"; x.direction = "ltr"; x.fillStyle = CG.paper; x.font = `700 ${W > H ? 90 : 76}px ${CG_SERIF}`; x.fillText("Cairo Globe", W / 2, H / 2 + 50);
  x.direction = "rtl"; x.font = "700 40px Cairo"; x.fillStyle = CG.muted; x.fillText("صوت لمصر، وعين على العالم", W / 2, H / 2 + 120); x.fillStyle = CG.orange; x.font = "900 44px Cairo"; x.direction = "ltr"; x.fillText("cairoglobe.com", W / 2, H / 2 + 200);
  if (VE.source) { x.direction = "rtl"; x.font = "600 30px Cairo"; x.fillStyle = CG.muted; x.fillText("المصدر: " + VE.source, W / 2, H / 2 + 260); } x.globalAlpha = 1; x.fillStyle = CG.orange; x.fillRect(0, H - 12, W, 12); }

/* التشغيل المتتابع */
window.veSeek = async v => { veStop(); const { T } = veSegs(); VE.t = v / 1000 * T; const s = veAt(VE.t); if (s?.v) { s.v.currentTime = Math.min(VE.t - s.a, s.v.duration - .05); await new Promise(r => { s.v.onseeked = r; setTimeout(r, 400); }); } veFrame(); };
window.veStop = () => { VE.playing = false; Object.values(VE.el).forEach(v => v && v.pause()); };
async function veRun(onDone) {
  const { L, T } = veSegs(); if (!VE.el.main) { toast("ارفع الفيديو الأساسي"); return false; }
  await veAudio(); VE.playing = true; const sl = $("#vescrub");
  for (const s of L) {
    if (!VE.playing) return false;
    if (s.k === "card") { const st = performance.now(); await new Promise(r => { const f = () => { VE.t = s.a + (performance.now() - st) / 1000; veFrame(); if (sl) sl.value = VE.t / T * 1000; if (VE.t < s.a + s.d && VE.playing) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); continue; }
    s.v.currentTime = 0; await new Promise(r => { s.v.onseeked = r; setTimeout(r, 600); });
    await s.v.play().catch(e => toast(e.message));
    await new Promise(r => { const f = () => { VE.t = s.a + s.v.currentTime; veFrame(); if (sl) sl.value = VE.t / T * 1000; if (!s.v.ended && !s.v.paused && VE.playing) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); });
  }
  VE.playing = false; onDone && onDone(); return true;
}
window.vePlay = () => veRun();
window.veExport = async () => {
  if (!VE.el.main) return toast("ارفع الفيديو الأساسي"); const c = $("#vec"), b = $("#verec");
  try { await veAudio(); const stream = new MediaStream([...c.captureStream(30).getVideoTracks(), ...VE.dest.stream.getAudioTracks()]);
    const { rec, chunks, mime } = recorderFor(stream, VE.mp4); b.disabled = true; b.textContent = "بيدمج… سيب الصفحة مفتوحة";
    rec.onstop = () => { const ext = mime.includes("mp4") ? "mp4" : "webm", a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(chunks, { type: mime.split(";")[0] })); a.download = `cairo-globe-video-${Date.now()}.${ext}`; a.click(); b.disabled = false; b.textContent = "ادمج وصدّر الفيديو"; toast(`نزل الفيديو (${ext.toUpperCase()})`); };
    rec.start(); const ok = await veRun(); setTimeout(() => rec.stop(), 300); if (!ok) toast("اتوقف قبل ما يخلص — الملف هينزل لحد اللي اتسجّل");
  } catch (e) { b.disabled = false; b.textContent = "ادمج وصدّر الفيديو"; toast(e.message); }
};

/* الترجمة: ملف SRT، تفريغ تلقائي، ترجمة، تنزيل */
window.veSrt = inp => { const f = inp.files[0]; if (!f) return; f.text().then(txt => {
  const out = []; txt.replace(/\r/g, "").split(/\n\s*\n/).forEach(b => { const m = b.match(/(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3}|\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[.,]\d{1,3}|\d{1,2}:\d{2}[.,]\d{1,3})[^\n]*\n([\s\S]+)/); if (m) out.push(`${fmtS(tsec(m[1]))}-${fmtS(tsec(m[2]))} | ${m[3].replace(/<[^>]+>/g, "").replace(/\n/g, " ").trim()}`); });
  if (!out.length) return toast("الملف مش بصيغة SRT أو VTT"); VE.subs = out.join("\n"); $("#vesubs").value = VE.subs; veFrame(); toast(`${out.length} سطر ترجمة`); }); };
async function veGemini(parts) {
  const key = store.get("gemini_key", ""); if (!key) throw new Error("أضف مفتاح Gemini من Settings");
  let last; for (const m of [...new Set([store.get("gemini_model", GEMINI_DEFAULT), ...GEMINI_FALLBACKS])]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts }] }) });
    const j = await r.json().catch(() => ({})); if (r.ok) return j.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join("") || "";
    last = new Error(j.error?.message || r.status); if (!(r.status === 404 || /not found|not supported|no longer/i.test(j.error?.message || ""))) throw last; }
  throw last;
}
const toLines = arr => arr.filter(x => x && x.text).map(x => `${fmtS(+x.start)}-${fmtS(+x.end)} | ${String(x.text).trim()}`).join("\n");
window.veTranscribe = async () => {
  const f = VE.files.main; if (!f) return toast("ارفع الفيديو الأساسي"); if (f.size > 18e6) return toast("الفيديو أكبر من 18 ميجا — Gemini المجاني مش هيقبله مباشرة. قصّ الجزء المهم، أو ارفع ملف SRT، أو اكتب الترجمة.");
  const b = $("#vetr"); b.disabled = true; b.textContent = "بيسمع الفيديو…";
  try { const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(f); });
    const txt = await veGemini([{ inline_data: { mime_type: f.type || "video/mp4", data } }, { text: `فرّغ الكلام المنطوق في هذا الفيديو كما قيل بالضبط وبنفس لغته، مقسّمًا إلى سطور ترجمة قصيرة (من 3 إلى 9 كلمات) مع توقيت كل سطر بالثواني من بداية الفيديو. لا تضف أي كلمة لم تُنطق، ولا تصف الأصوات. إن لم يكن هناك كلام أعد []. أعد JSON فقط: [{"start":0.0,"end":2.4,"text":"..."}]` }]);
    const arr = parseJSON(txt); if (!Array.isArray(arr) || !arr.length) throw new Error("ما لقاش كلام منطوق");
    VE.subs = toLines(arr); $("#vesubs").value = VE.subs; veFrame(); toast(`${arr.length} سطر — راجعهم قبل التصدير`);
  } catch (e) { toast("التفريغ: " + e.message); } b.disabled = false; b.textContent = "تفريغ الكلام تلقائيًا (Gemini)";
};
window.veTranslate = async () => {
  const L = parseLines(VE.subs); if (!L.length) return toast("اكتب أو فرّغ الترجمة الأولى الأول"); const b = $("#vetl"); b.disabled = true; b.textContent = "بيترجم…";
  try { const ar = /[\u0600-\u06FF]/.test(L.map(x => x[2]).join(" ")), target = ar ? "الإنجليزية" : "العربية الفصحى المبسطة";
    const txt = await veGemini([{ text: `ترجم سطور الترجمة التالية إلى ${target} ترجمة صحفية دقيقة وقصيرة تصلح كترجمة على الشاشة. احتفظ بنفس عدد السطور ونفس الترتيب، ولا تضف معلومات. أعد JSON فقط: ["سطر 1","سطر 2",...]\n\n${JSON.stringify(L.map(x => x[2]))}` }]);
    const arr = parseJSON(txt); if (!Array.isArray(arr)) throw new Error("رد غير مفهوم");
    VE.subs2 = L.map((x, i) => `${fmtS(x[0])}-${fmtS(x[1])} | ${arr[i] || ""}`).join("\n"); $("#vesubs2").value = VE.subs2; if (VE.subMode === "ar") VE.subMode = "both"; route(); toast("الترجمة التانية جاهزة — راجعها");
  } catch (e) { toast("الترجمة: " + e.message); } b.disabled = false; b.textContent = "ترجم للغة التانية (Gemini)";
};
window.veSaveSrt = () => { const L = parseLines(VE.subMode === "en" ? VE.subs2 : VE.subs); if (!L.length) return toast("مفيش ترجمة");
  const off = VE.el.intro ? VE.el.intro.duration : 0, ts = s => { s += off; const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = Math.floor(s % 60), ms = Math.round((s % 1) * 1000); return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`; };
  const srt = L.map((x, i) => `${i + 1}\n${ts(x[0])} --> ${ts(x[1])}\n${x[2]}\n`).join("\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([srt], { type: "text/plain" })); a.download = "cairo-globe-subtitles.srt"; a.click(); };
