/* قوالب كايرو جلوب — كل قالب = طبقات تقدر تحركها وتكبّرها وتغيّرها */
"use strict";
const C = { ink: "#14151A", ink2: "#22242B", paper: "#F4F1EA", or: "#FF4D2E", teal: "#11A89B", lav: "#A99BFF", orD: "#C7361C", muted: "#B8B4AA", mutedP: "#5B5A60", navy: "#243456" };
let _id = 1; const nid = () => "L" + Date.now().toString(36) + (_id++);
const K = (s, w, col = C.or) => { if (!w) return s; const i = s.indexOf(w); if (i < 0) return s; const st = i > 0 && s[i - 1] === "و" && (i < 2 || s[i - 2] === " ") ? i - 1 : i; return s.slice(0, st) + `<span style="color:${col}">${s.slice(st, i + w.length)}</span>` + s.slice(i + w.length); };
const lines = (arr) => arr.map(x => `<div>${x}</div>`).join("");
function img(x, y, w, h, src, o = {}) { return { id: nid(), type: "image", name: o.name || "صورة", x, y, w, h, src, zoom: 1, px: .5, py: o.py ?? .4, rad: o.rad || 0, op: 1, rot: 0, border: o.border || "", bw: o.bw || 0, ...o }; }
function rect(x, y, w, h, fill, o = {}) { return { id: nid(), type: "rect", name: o.name || "شكل", x, y, w, h, fill, rad: o.rad || 0, op: o.op ?? 1, rot: 0, skew: o.skew || 0, border: o.border || "", bw: o.bw || 0, ...o }; }
function ell(x, y, s, fill, o = {}) { return rect(x, y, s, s, fill, { name: "دائرة", rad: "50%", ...o }); }
function grad(x, y, w, h, from, to, o = {}) { return rect(x, y, w, h, "", { name: "تدرّج", g: { a: from, b: to, ang: o.ang ?? 180 }, ...o }); }
function txt(html, x, y, w, o = {}) {
  return { id: nid(), type: "text", name: o.name || "نص", x, y, w, h: 0, html, size: o.size || 40, weight: o.weight || 800, color: o.color || C.paper, lh: o.lh || 1.35,
    align: o.align || "right", font: o.font || "Cairo", ls: o.ls || 0, ibg: o.ibg || "", pad: o.pad ?? 0, trad: o.trad || 0, ul: o.ul || "", ulw: o.ulw || 8,
    list: o.list || "", bcol: o.bcol || C.or, op: 1, rot: 0, shadow: o.shadow || 0, dir: o.dir || "rtl", ...o };
}
function tag(text, xRight, y, bg = C.or, fg = C.ink, size = 28, o = {}) { const w = 600; return txt(text, xRight - w, y, w, { name: "الوسم", size, weight: 800, color: fg, ibg: bg, pad: Math.round(size * .32), trad: o.rad ?? 14, lh: 1.6, ...o }); }
function logo(x, y, h, tone = "dark", mode = "full") { return { id: nid(), type: "logo", name: "اللوجو", x, y, w: mode === "full" ? h * 7.6 : h, h, tone, mode, op: 1, rot: 0 }; }
function footer(W, H, { tone = "dark", source = "المصدر: اكتب المصدر", strip = C.or } = {}) {
  const muted = tone === "dark" ? C.muted : tone === "orange" ? C.ink : C.mutedP, site = tone === "dark" ? C.paper : C.ink;
  const L = [];
  if (source) L.push(txt(source, W - 64 - 700, H - 118, 700, { name: "المصدر", size: 24, weight: 600, color: muted }));
  L.push(txt("www.cairoglobe.com", W - 64 - 400, H - 84, 400, { name: "الموقع", size: 22, weight: 800, color: site, dir: "ltr", align: "right" }));
  L.push(logo(64, H - 87, 33, tone));
  if (strip) L.push(rect(0, H - 14, W, 14, strip, { name: "الشريط السفلي" }));
  return L;
}
const PH = "اسحب صورتك هنا";
const T = []; const tp = (id, name, group, w, h, bg, layers) => T.push({ id, name, group, w, h, bg, layers });

/* ---------------- بنرات ---------------- */
tp("news", "البنر الإخباري — بطاقة منحنية", "بنرات", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 780, "ed-f2.jpg"), logo(52, 44, 60, "dark", "mark"), tag("مصر", 1016, 48),
  rect(0, 620, 1080, 730, C.ink, { name: "البطاقة المنحنية", rad: "0 72px 0 0" }),
  txt(K("هنا عنوان الخبر من 8 لـ 14 كلمة والعبارة الملوّنة جواه", "العبارة الملوّنة"), 64, 660, 952, { name: "العنوان", size: 76, weight: 800 }),
  rect(896, 1000, 120, 6, C.or, { name: "خط تحت العنوان" }),
  txt("سطر شارح قصير تحت العنوان", 64, 1018, 952, { name: "سطر الشرح", size: 36, weight: 600, color: C.muted, lh: 1.55 }), ...footer(1080, 1350)]);

tp("quad", "4 صور وشريطين في النص", "بنرات", 1080, 1080, { type: "color", color: "#ffffff" }, () => [
  img(545, 0, 535, 417, "ed-f2.jpg", { name: "صورة فوق يمين" }), img(0, 0, 535, 417, "ed-f24.jpg", { name: "صورة فوق شمال" }), img(545, 676, 535, 404, "ed-f33.jpg", { name: "صورة تحت يمين" }), img(0, 676, 535, 404, "ed-f9.jpg", { name: "صورة تحت شمال" }),
  rect(0, 417, 1080, 110, C.ink, { name: "الشريط الصغير" }), rect(0, 527, 1080, 149, C.or, { name: "شريط العنوان" }), grad(0, 0, 1080, 170, "rgba(20,21,26,.6)", "rgba(20,21,26,0)"), logo(64, 59, 38),
  txt("السطر الصغير هنا", 54, 440, 972, { name: "السطر الصغير", size: 42, weight: 900, align: "center" }), txt("عنوان الخبر على سطرين يتكتب هنا في الشريط الكبير زي ما هو", 54, 533, 972, { name: "العنوان", size: 52, weight: 900, color: "#ffffff", align: "center", lh: 1.26 }),
  grad(0, 990, 1080, 90, "rgba(20,21,26,0)", "rgba(20,21,26,.8)"), txt("www.cairoglobe.com", 64, 1002, 420, { name: "الموقع", size: 26, weight: 800, dir: "ltr", align: "left" }), txt("المصدر: اكتب المصدر", 516, 1002, 500, { name: "المصدر", size: 26 })]);
tp("ribbon", "صورة كبيرة بقوس كايرو جلوب", "بنرات", 1080, 1350, { type: "color", color: C.ink }, () => [
  ell(-426, -1326, 2132, C.or, { name: "القوس البرتقالي" }), img(-410, -1310, 2100, 2100, "ed-f41.jpg", { name: "الصورة", rad: "50%", py: .5 }), logo(64, 59, 38),
  rect(420, 766, 596, 76, C.paper, { name: "خلفية السطر الصغير", rad: 8 }), txt("السطر الصغير هنا", 420, 772, 596, { name: "السطر الصغير", size: 42, color: C.ink, align: "center" }),
  txt(K("العبارة المهمة بلون مختلف وبعدها باقي الخبر على سطرين", "العبارة المهمة بلون مختلف"), 64, 872, 952, { name: "العنوان", size: 74, weight: 900, lh: 1.4 }), ...footer(1080, 1350)]);
tp("halfquote", "تصريح — صورة والكلام جنبها", "بنرات", 1080, 1350, { type: "color", color: C.paper }, () => [
  rect(0, 0, 576, 1336, C.or, { name: "حافة ملوّنة", rad: "0 0 180px 0" }), img(0, 0, 560, 1336, "ed-f50.jpg", { rad: "0 0 170px 0" }), logo(64, 59, 38),
  txt("”", 824, 130, 200, { name: "علامة الاقتباس", size: 220, weight: 900, color: C.or, lh: 1 }), txt("كلام المتحدث زي ما قاله بالظبط، من غير تغيير", 612, 300, 412, { name: "الكلام", size: 58, weight: 900, color: C.ink, lh: 1.42 }),
  txt("اسم المتحدث", 612, 980, 412, { name: "الاسم", size: 42, weight: 900, color: C.ink }), txt("صفته", 612, 1046, 412, { name: "الصفة", size: 27, color: C.mutedP }), txt("المصدر: اكتب المصدر", 612, 1272, 404, { name: "المصدر", size: 26, color: C.mutedP }),
  txt("www.cairoglobe.com", 64, 1272, 400, { name: "الموقع", size: 26, weight: 800, dir: "ltr", align: "left" }), rect(0, 1336, 1080, 14, C.or, { name: "الشريط السفلي" })]);

const brk = (id, name, bg, fg, kcol, tagc, dot, tone, strip) => tp(id, name, "بنرات", 1080, 1350, { type: "color", color: bg }, () => [
  img(0, 0, 1080, 640, "ed-f24.jpg"), rect(0, 560, 1080, 790, bg, { name: "المساحة المنحنية", rad: "0 96px 0 0" }),
  txt("عاجل", 516, 618, 400, { name: "كلمة عاجل", size: 92, weight: 900, color: tagc }), ell(977, 678, 26, dot, { name: "نقطة عاجل" }),
  txt(K("هنا نص الخبر العاجل كما هو، والكلمة المهمة تتلوّن في مكانها", "والكلمة المهمة", kcol), 64, 755, 952, { name: "العنوان", size: 64, weight: 800, color: fg }),
  ...footer(1080, 1350, { tone, strip })]);
brk("breaking_ink", "كارت العاجل — كحلي (جديد)", C.ink, C.paper, C.or, C.or, C.paper, "dark", C.or);
brk("breaking_teal", "كارت العاجل — تيل (جديد)", C.teal, C.ink, C.paper, C.ink, C.or, "light", C.or);
brk("breaking", "كارت العاجل — برتقالي (القديم)", C.or, C.ink, C.ink, C.ink, C.paper, "orange", C.ink);

const stm = (id, name, headline) => tp(id, name, "بنرات", 1080, 1350, { type: "color", color: C.paper }, () => [
  img(0, 0, 1080, 560, "ed-f66.jpg"), rect(0, 470, 1080, 880, C.paper, { name: "البطاقة", rad: "0 72px 0 0" }),
  ...(headline ? [txt(K("العنوان هنا على طول من غير اسم ولا منصب، والسطور بتلف لوحدها والكلمة المهمة بالبرتقالي", "والكلمة المهمة"), 64, 520, 952, { name: "العنوان", size: 60, weight: 900, color: C.ink, lh: 1.32 }), rect(896, 790, 120, 6, C.orD, { name: "خط" })]
    : [txt("اسم المتحدث", 64, 520, 952, { name: "الاسم", size: 60, weight: 800, color: C.ink, ul: C.orD, ulw: 6 }), txt("صفته ومنصبه:", 64, 620, 952, { name: "الصفة", size: 34, weight: 700, color: C.mutedP })]),
  txt(lines(["النقطة الأولى من التصريح زي ما اتقالت", "النقطة التانية من التصريح", "النقطة التالتة"]), 64, headline ? 830 : 700, 952, { name: "النقاط", size: 36, weight: 600, color: C.ink, lh: 1.55, list: "dot", bcol: C.orD }),
  ...footer(1080, 1350, { tone: "light", source: "المصدر — التاريخ" })]);
stm("statement", "تصريح بنقاط — قال فلان (الجزيرة)", false);
stm("statement2", "تصريح بنقاط — عنوان على طول (جديد)", true);

tp("boxed2", "عنوان في مربعات — تحت الصورة (جديد)", "بنرات", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 660, "ed-f9.jpg"), tag("العالم", 1016, 64),
  txt(K("العنوان في مربعات تحت الصورة والكلمة الملوّنة تفضل مكانها في السطر", "الكلمة الملوّنة"), 116, 640, 900, { name: "العنوان", size: 60, weight: 900, color: C.ink, ibg: C.paper, pad: 18, lh: 1.75 }),
  txt("سطر الشرح هنا نازل لتحت شوية عشان يبقى فيه مسافة بينه وبين العنوان.", 64, 1010, 952, { name: "سطر الشرح", size: 36, weight: 600, color: C.muted, lh: 1.6 }), ...footer(1080, 1350)]);
tp("boxed", "عنوان في مربعات DW (القديم)", "بنرات", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 760, "ed-f9.jpg"), tag("العالم", 1016, 64),
  txt("السطر الأول من العنوان<br>والسطر التاني", 116, 520, 900, { name: "العنوان", size: 64, weight: 900, color: C.paper, ibg: C.ink, pad: 22, lh: 1.75 }),
  txt("العبارة الملوّنة", 116, 740, 900, { name: "العبارة الملوّنة", size: 64, weight: 900, color: C.ink, ibg: C.or, pad: 22, lh: 1.45 }),
  txt("سطر شارح تحت العنوان", 64, 850, 952, { name: "سطر الشرح", size: 38, weight: 600, lh: 1.55 }), ...footer(1080, 1350)]);

tp("spokes", "خبر على لسان متحدث (مجلس الوزراء)", "بنرات", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 720, "ed-f88.jpg", { py: .25 }), grad(0, 460, 1080, 282, "rgba(20,21,26,0)", C.ink), logo(64, 56, 56, "dark", "mark"),
  txt(K("هنا الخبر على لسان المتحدث، والعبارة المهمة بلون مختلف في نص الكلام", "العبارة المهمة"), 80, 720, 920, { name: "العنوان", size: 50, weight: 800, lh: 1.5, align: "center" }),
  rect(495, 960, 90, 6, C.or, { name: "خط" }), txt("اسم المتحدث", 140, 985, 800, { name: "الاسم", size: 44, weight: 900, align: "center" }),
  txt("صفته ومنصبه", 140, 1048, 800, { name: "الصفة", size: 30, weight: 700, color: C.or, align: "center" }), ...footer(1080, 1350)]);

const ppr = (id, name, bg, fg, kcol, tone) => tp(id, name, "بنرات", 1080, 1350, { type: "color", color: bg }, () => [
  img(64, 72, 952, 760, "ed-f2.jpg"), tag("مصر", 1016, 72, C.or, C.ink, 28, { rad: 0 }),
  txt(K("هنا العنوان الكبير تحت الصورة والكلمة المهمة بلون مختلف", "الكلمة المهمة", kcol), 64, 865, 952, { name: "العنوان", size: 72, weight: 900, color: fg, lh: 1.3 }), ...footer(1080, 1350, { tone })]);
ppr("paper2", "بإطار — خلفية كحلي (جديد)", C.ink, C.paper, C.or, "dark");
ppr("paper", "بإطار ورقي USA Today (القديم)", C.paper, C.ink, C.orD, "light");

tp("quotephoto2", "تصريح على الصورة — المربع تحت (جديد)", "بنرات", 1080, 1350, { type: "image", src: "ed-f33.jpg", zoom: 1, px: .5, py: .4, dim: 0 }, () => [
  logo(52, 44, 60, "dark", "mark"), grad(0, 560, 1080, 260, "rgba(20,21,26,0)", "rgba(20,21,26,.55)"),
  rect(40, 760, 1000, 440, "rgba(36,52,86,.92)", { name: "مربع الاقتباس — كحلي فاتح", rad: 28 }), rect(1030, 800, 10, 360, C.or, { name: "خط جانبي" }),
  txt("“", 60, 740, 200, { name: "علامة الاقتباس", size: 130, weight: 700, color: C.or, font: "Lora", dir: "ltr", align: "left" }),
  txt(K("«هنا الاقتباس زي ما اتقال بالحرف، والكلمة المهمة فيه بالبرتقالي»", "والكلمة المهمة"), 104, 800, 872, { name: "الاقتباس", size: 50, weight: 800, lh: 1.45 }),
  txt("اسم المتحدث", 104, 1060, 872, { name: "الاسم", size: 34, weight: 800 }), txt("صفته · التاريخ", 104, 1110, 872, { name: "الصفة والتاريخ", size: 26, weight: 600, color: "#C9D2E6" }),
  rect(0, 1220, 1080, 130, "rgba(20,21,26,.9)", { name: "خلفية التذييل" }), ...footer(1080, 1350)]);
tp("quotephoto", "تصريح فوق الصورة DW (القديم)", "بنرات", 1080, 1350, { type: "image", src: "ed-f33.jpg", zoom: 1, px: .5, py: .4, dim: 0 }, () => [
  grad(0, 0, 1080, 760, "rgba(20,21,26,.93)", "rgba(20,21,26,0)"), grad(0, 1050, 1080, 300, "rgba(20,21,26,0)", C.ink),
  txt("”", 716, 40, 300, { name: "علامة الاقتباس", size: 160, weight: 700, color: C.or, font: "Lora", dir: "ltr" }),
  txt("«هنا الاقتباس كما قيل حرفيًا»", 64, 215, 952, { name: "الاقتباس", size: 56, weight: 800, lh: 1.45 }),
  txt("اسم المتحدث", 64, 480, 952, { name: "الاسم", size: 36, weight: 800 }), txt("صفته<br>التاريخ", 64, 530, 952, { name: "الصفة", size: 28, weight: 600, color: C.muted }), ...footer(1080, 1350)]);

tp("explain2", "بطاقة شرح — صورة أكبر ونقط (جديد)", "بنرات", 1080, 1350, { type: "color", color: C.paper }, () => [
  txt("بطاقة الشرح بصورة أكبر<br>ومساحة شرح أوسع", 64, 70, 952, { name: "العنوان", size: 64, weight: 900, color: C.ink, ul: C.or, ulw: 9, lh: 1.4 }),
  txt(lines(["النقطة الأولى في الشرح", "النقطة التانية ممكن تبقى أطول شوية وتلف على سطرين", "النقطة التالتة", "النقطة الرابعة"]), 64, 290, 952, { name: "الشرح", size: 32, weight: 600, color: C.ink, lh: 1.6, list: "square" }),
  img(0, 660, 1080, 550, "ed-f66.jpg"), ...footer(1080, 1350, { tone: "light" })]);
tp("explain", "بطاقة شرح فاتحة الجزيرة (القديم)", "بنرات", 1080, 1350, { type: "color", color: C.paper }, () => [
  txt("عنوان الشرح على سطرين<br>وتحته خط ملوّن", 64, 100, 952, { name: "العنوان", size: 72, weight: 900, color: C.ink, ul: C.or, ulw: 10, lh: 1.35 }),
  txt("فقرة الشرح هنا. اكتب فيها اللي القارئ محتاج يعرفه عن الحدث في جمل قصيرة وواضحة.", 64, 330, 952, { name: "الشرح", size: 36, weight: 600, color: C.ink, lh: 1.65 }),
  img(64, 690, 952, 460, "ed-f66.jpg", { rad: 56 }), ...footer(1080, 1350, { tone: "light" })]);

const gst = (id, name, soon) => tp(id, name, "بنرات", 1080, 1080, { type: "color", color: C.ink }, () => [
  img(0, 0, 560, 1080, "ed-f88.jpg", { py: .3 }), rect(470, 0, 120, 1080, C.ink, { name: "القطع المائل", skew: -3.2 }), rect(560, 0, 520, 1080, C.ink, { name: "خلفية النص" }),
  rect(480, 64, 600, 150, C.or, { name: "شريط الحوار" }), txt("حوار كايرو جلوب", 416, 78, 600, { name: "العنوان", size: 44, weight: 900, color: C.ink }),
  txt("الجمعة 26 ديسمبر · 9 مساءً", 416, 148, 600, { name: "التاريخ", size: 26, weight: 800, color: C.ink }),
  txt("ضيفنا", 616, 315, 400, { name: "ضيفنا", size: 28, weight: 800, color: C.muted }), txt("اسم الضيف", 560, 365, 456, { name: "الاسم", size: 96, weight: 900, lh: 1.1 }),
  txt("صفة الضيف ومنصبه", 560, 590, 456, { name: "الصفة", size: 30, weight: 600, color: C.muted, lh: 1.5 }),
  ...(soon ? [txt("انتظرونا قريبًا", 416, 800, 600, { name: "انتظرونا قريبًا", size: 34, weight: 900, color: C.ink, ibg: C.or, pad: 16, trad: 32, lh: 1.7 })]
    : [txt("شاهد الحوار كاملًا", 516, 862, 500, { name: "دعوة", size: 30, weight: 900 }), txt("www.cairoglobe.com ←", 516, 908, 500, { name: "الرابط", size: 30, weight: 900, color: C.or, dir: "ltr", align: "right" })]),
  logo(600, 993, 30), rect(0, 1066, 1080, 14, C.or, { name: "الشريط السفلي" })]);
gst("guest_soon", "إعلان ضيف — انتظرونا قريبًا (جديد)", true);
gst("guest", "إعلان ضيف أو حوار", false);

const rdr = (id, name, photo) => tp(id, name, "بنرات", 1080, 1080, { type: "color", color: C.or }, () => [
  tag("من قرّائنا", 1008, 72, C.ink, C.paper, 26),
  ...(photo ? [img(72, 72, 330, 330, "ed-f41.jpg", { name: "صورة القارئ", rad: "50%", border: C.ink, bw: 8 })] : [txt("”", 72, 40, 200, { name: "علامة الاقتباس", size: 150, weight: 700, color: C.ink, font: "Lora", dir: "ltr", align: "left" })]),
  txt("«هنا رأي القارئ زي ما كتبه، في جملتين أو تلاتة بالكتير»", 72, photo ? 430 : 215, 936, { name: "الرأي", size: photo ? 54 : 62, weight: 900, color: C.ink, lh: 1.4 }),
  txt("اسم القارئ", 140, photo ? 720 : 690, 800, { name: "الاسم", size: 38, weight: 800, color: C.ink, align: "center" }),
  txt("المدينة، الدولة", 140, photo ? 772 : 742, 800, { name: "المدينة", size: 28, weight: 600, color: C.ink, align: "center" }),
  rect(944, 920, 64, 64, C.ink, { name: "مربع اللوجو", rad: "14px 14px 0 14px" }), logo(952, 928, 48, "dark", "mark"),
  txt("كن جزءًا من القصة.", 224, 912, 700, { name: "سطر 1", size: 30, weight: 600, color: C.ink }), txt("شاركنا رأيك على www.cairoglobe.com", 224, 952, 700, { name: "سطر 2", size: 30, weight: 800, color: C.ink })]);
rdr("reader_photo", "رأي قارئ — بصورة (جديد)", true);
rdr("reader", "رأي قارئ Texas Tribune", false);

/* ---------------- إنفوجراف ---------------- */
tp("points", "إنفو النقاط — صورة فوق وعمود نقاط", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 520, "ed-f50.jpg"), grad(0, 340, 1080, 200, "rgba(20,21,26,0)", C.ink), logo(52, 44, 60, "dark", "mark"), tag("مصر", 1016, 455),
  txt(K("عنوان الإنفو على سطرين والعبارة المهمة ملوّنة", "العبارة المهمة"), 64, 530, 952, { name: "العنوان", size: 60, weight: 900, lh: 1.3 }),
  txt(lines(["النقطة الأولى", "النقطة التانية", "النقطة التالتة", "النقطة الرابعة", "النقطة الخامسة"]), 64, 720, 952, { name: "النقاط", size: 34, weight: 600, lh: 1.7, list: "square" }), ...footer(1080, 1350)]);
tp("split", "إنفو صورة يسار + نقاط يمين (القاهرة 24)", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [
  tag("مصر", 1016, 64), txt(K("العنوان هنا على سطرين والعبارة المهمة ملوّنة", "العبارة المهمة"), 64, 140, 952, { name: "العنوان", size: 56, weight: 900, lh: 1.3 }),
  img(64, 330, 400, 640, "ed-f88.jpg", { rad: 14, py: .3 }),
  txt(lines(["النقطة الأولى من الكلام", "النقطة التانية", "النقطة التالتة", "النقطة الرابعة"]), 500, 330, 516, { name: "النقاط", size: 31, weight: 600, lh: 1.6, list: "dot" }), ...footer(1080, 1350)]);
tp("number", "إنفو الرقم", "إنفوجراف", 1080, 1080, { type: "color", color: C.ink }, () => [
  logo(64, 64, 56, "dark", "mark"), tag("رقم اليوم", 1016, 64), rect(64, 170, 952, 300, C.ink2, { name: "مربع الرقم", rad: 14 }),
  txt("2.5", 400, 175, 566, { name: "الرقم", size: 220, weight: 900, color: C.or, lh: 1.2 }), txt("مليون", 140, 300, 420, { name: "الوحدة", size: 60, weight: 800 }),
  txt("جملة قصيرة تشرح الرقم ده يعني إيه للقارئ", 64, 510, 952, { name: "الجملة", size: 56, weight: 800, lh: 1.4 }), ...footer(1080, 1080)]);
tp("timeline", "الخط الزمني", "إنفوجراف", 1080, 1350, { type: "color", color: C.paper }, () => [
  tag("تسلسل زمني", 1016, 72, C.orD, C.paper), txt(K("عنوان الخط الزمني والعبارة المهمة", "العبارة المهمة", C.orD), 64, 150, 952, { name: "العنوان", size: 66, weight: 900, color: C.ink, lh: 1.3 }),
  rect(986, 380, 4, 760, C.ink, { name: "الخط" }),
  txt(lines(["<b style='background:#14151A;color:#F4F1EA;padding:2px 14px;border-radius:20px'>2019</b> أول حدث في القصة", "<b style='background:#14151A;color:#F4F1EA;padding:2px 14px;border-radius:20px'>2021</b> الحدث التاني", "<b style='background:#14151A;color:#F4F1EA;padding:2px 14px;border-radius:20px'>2024</b> الحدث التالت", "<b style='background:#14151A;color:#F4F1EA;padding:2px 14px;border-radius:20px'>2026</b> اللي حصل النهارده"]), 64, 360, 952, { name: "الأحداث", size: 32, weight: 600, color: C.ink, lh: 2.6, list: "dot", bcol: C.or }),
  ...footer(1080, 1350, { tone: "light" })]);

const chart = (x, y, w, h, kind, data, o = {}) => ({ id: nid(), type: "chart", name: "رسم بياني", x, y, w, h, kind, data, fs: o.fs || 30, col: o.col || C.or, hcol: o.hcol ?? C.teal, tcol: o.tcol || C.paper, unit: o.unit || "", center: o.center || "", pct: o.pct || "", op: 1, rot: 0 });
tp("chart_bar", "إنفو رسم بياني — أعمدة", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [logo(52, 44, 60, "dark", "mark"), tag("أرقام", 1016, 56),
  txt(K("عنوان الرسم البياني والكلمة المهمة ملوّنة", "والكلمة المهمة"), 64, 140, 952, { name: "العنوان", size: 62, weight: 900, lh: 1.3 }),
  chart(64, 400, 952, 640, "bar", "2021 | 12\n2022 | 18\n2023 | 22\n2024 | 27\n2025 | 35", { unit: "مليار" }),
  txt("سطر يشرح الأرقام ومصدرها", 64, 1080, 952, { name: "الشرح", size: 32, weight: 600, color: C.muted, lh: 1.5 }), ...footer(1080, 1350)]);
tp("chart_hbar", "إنفو رسم بياني — أعمدة أفقية", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [logo(52, 44, 60, "dark", "mark"), tag("ترتيب", 1016, 56),
  txt(K("أكتر 6 دول في الترتيب والرقم المهم", "والرقم المهم"), 64, 140, 952, { name: "العنوان", size: 62, weight: 900, lh: 1.3 }),
  chart(64, 380, 952, 700, "hbar", "مصر | 95\nالسعودية | 80\nالإمارات | 72\nالمغرب | 60\nالجزائر | 54\nالأردن | 41", { fs: 32 }), ...footer(1080, 1350)]);
tp("chart_line", "إنفو رسم بياني — خط", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [logo(52, 44, 60, "dark", "mark"), tag("اتجاه", 1016, 56),
  txt(K("الرقم بيطلع ولا بينزل؟ والكلمة المهمة", "والكلمة المهمة"), 64, 140, 952, { name: "العنوان", size: 62, weight: 900, lh: 1.3 }),
  chart(64, 400, 952, 620, "line", "يناير | 40\nفبراير | 46\nمارس | 43\nأبريل | 52\nمايو | 61\nيونيو | 58", { fs: 28 }), ...footer(1080, 1350)]);
tp("chart_donut", "إنفو رسم بياني — دونات", "إنفوجراف", 1080, 1350, { type: "color", color: C.ink }, () => [logo(52, 44, 60, "dark", "mark"), tag("نسب", 1016, 56),
  txt(K("توزيع النسب والكلمة المهمة", "والكلمة المهمة"), 64, 140, 952, { name: "العنوان", size: 62, weight: 900, lh: 1.3 }),
  chart(64, 380, 952, 640, "donut", "القطاع الأول | 45\nالقطاع التاني | 30\nالقطاع التالت | 15\nأخرى | 10", { fs: 30, pct: "1", center: "100%" }), ...footer(1080, 1350)]);

/* ---------------- مواجهة ---------------- */
const vs = (id, name, old) => tp(id, name, "مواجهة", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 480, 600, "ed-f24.jpg", { name: "صورة الطرف الأول" }), img(600, 650, 480, 560, "ed-f2.jpg", { name: "صورة الطرف التاني" }),
  txt("”", 816, 20, 200, { name: "علامة 1", size: 120, weight: 700, color: C.or, font: "Lora", dir: "ltr" }),
  txt("«كلام الطرف الأول زي ما اتقال بالحرف»", 540, 160, 476, { name: "كلام الطرف الأول", size: 44, weight: 800, lh: 1.45 }),
  tag("الطرف الأول", 1016, 400, C.or, C.ink, 30, { rad: 30 }),
  rect(0, 622, 1080, 6, C.or, { name: "خط الفاصل" }),
  ...(old ? [txt("في مواجهة", 440, 598, 200, { name: "في مواجهة", size: 28, weight: 900, align: "center", ibg: C.ink, pad: 14, trad: 27, lh: 1.6 })] : []),
  txt("“", 334, 650, 200, { name: "علامة 2", size: 120, weight: 700, color: old ? C.paper : C.or, font: "Lora", dir: "ltr" }),
  txt("«كلام الطرف التاني زي ما اتقال بالحرف»", 64, 790, 476, { name: "كلام الطرف التاني", size: 44, weight: 800, lh: 1.45 }),
  tag("الطرف التاني", 540, 1030, old ? C.paper : C.or, C.ink, 30, { rad: 30 }),
  rect(0, 1210, 1080, 140, C.ink, { name: "خلفية التذييل" }), ...footer(1080, 1350)]);
vs("vssplit2", "مواجهة فوق وتحت — نفس اللون (جديد)", false);
vs("vssplit", "مواجهة فوق وتحت (القديم)", true);
tp("vscols", "مواجهة — عمودين بأرقام", "مواجهة", 1080, 1350, { type: "color", color: C.paper }, () => [
  tag("مواجهة", 1016, 56, C.ink, C.paper), txt("اسم المؤتمر", 64, 62, 500, { name: "المكان", size: 28, weight: 700, color: C.mutedP, align: "left" }),
  img(552, 140, 464, 440, "ed-f24.jpg", { name: "صورة الطرف الأول" }), img(64, 140, 464, 440, "ed-f2.jpg", { name: "صورة الطرف التاني" }),
  rect(552, 580, 464, 68, C.ink, { name: "شريط 1" }), rect(64, 580, 464, 68, C.ink, { name: "شريط 2" }),
  ell(956, 594, 40, C.or, { name: "رقم 1" }), ell(468, 594, 40, C.paper, { name: "رقم 2" }),
  txt("الطرف الأول", 552, 588, 384, { name: "اسم 1", size: 30, weight: 900 }), txt("الطرف التاني", 64, 588, 384, { name: "اسم 2", size: 30, weight: 900 }),
  txt("«كلام الطرف الأول هنا ومساحته زي التاني بالظبط»", 552, 690, 464, { name: "كلام 1", size: 40, weight: 800, color: C.ink, align: "center", lh: 1.55 }),
  rect(537, 700, 6, 400, C.or, { name: "الفاصل" }),
  txt("«وكلام الطرف التاني بنفس حجم الخط ونفس المساحة»", 64, 690, 464, { name: "كلام 2", size: 40, weight: 800, color: C.ink, align: "center", lh: 1.55 }),
  ...footer(1080, 1350, { tone: "light", source: "" })]);
tp("vsdialog", "مواجهة — حوار 3 أدوار (جديد)", "مواجهة", 1080, 1350, { type: "color", color: C.ink }, () => {
  const L = []; const R = [["«كلام الشخص الأول»", "الأول", "ed-f24.jpg", C.or, false], ["«رد الشخص التاني»", "التاني", "ed-f2.jpg", C.paper, true], ["«وده كلام شخص تالت باسمه وصورته»", "التالت", "ed-f66.jpg", C.lav, false]];
  R.forEach(([q, n, s, col, right], i) => { const y0 = i * 394; L.push(rect(0, y0, 1080, 390, i === 1 ? C.ink2 : C.ink, { name: "صف " + (i + 1) }), img(right ? 600 : 0, y0, 480, 390, s, { name: "صورة " + (i + 1) }));
    const tx = right ? 64 : 544; L.push(txt(q, tx, y0 + 40, 472, { name: "كلام " + (i + 1), size: 50, weight: 900, lh: 1.35 }), ell(tx + 432, y0 + 310, 40, col, { name: "رقم " + (i + 1) }), txt(n, tx, y0 + 312, 420, { name: "اسم " + (i + 1), size: 28, weight: 800 }));
    if (i < 2) L.push(rect(0, y0 + 390, 1080, 4, C.or, { name: "فاصل" })); });
  return [...L, ...footer(1080, 1350)]; });

/* ---------------- كاروسيل ---------------- */
tp("car_cover", "كاروسيل — غلاف", "كاروسيل", 1080, 1350, { type: "color", color: C.ink }, () => [
  img(0, 0, 1080, 900, "ed-f2.jpg"), grad(0, 560, 1080, 360, "rgba(20,21,26,0)", C.ink),
  txt("عنوان السلسلة", 64, 56, 700, { name: "عنوان السلسلة", size: 30, weight: 800, color: C.paper, x: 316 }), txt("1 / 7", 64, 56, 200, { name: "الرقم", size: 30, weight: 800, color: C.muted, align: "left", dir: "ltr" }),
  txt(K("العنوان الكبير للكاروسيل والكلمة المهمة", "والكلمة المهمة"), 64, 880, 952, { name: "العنوان", size: 80, weight: 900, lh: 1.25 }), ...footer(1080, 1350, { source: "المصدر: اكتب المصدر" })]);
tp("car_slide", "كاروسيل — سلايد داخلي", "كاروسيل", 1080, 1350, { type: "color", color: C.ink }, () => [
  txt("عنوان السلسلة", 316, 56, 700, { name: "عنوان السلسلة", size: 30, weight: 800 }), txt("2 / 7", 64, 56, 200, { name: "الرقم", size: 30, weight: 800, color: C.muted, align: "left", dir: "ltr" }),
  img(64, 140, 952, 640, "ed-f66.jpg", { rad: 28 }), tag("الاسم أو الرقم", 1016, 810, C.or, C.ink, 34),
  txt("السطر اللي بيشرح السلايد ده في جملة أو اتنين", 64, 900, 952, { name: "الشرح", size: 44, weight: 800, lh: 1.45 }), ...footer(1080, 1350)]);

const PROJECTS = [{ id: "u30", name: "كاروسيل «30 تحت الـ 30» (7 سلايدات)", pages: () => [1, 2, 3, 4, 5, 6, 7].map(i => ({ w: 1080, h: 1350, bg: { type: "image", src: `ed-u${i}.jpg`, zoom: 1, px: .5, py: .5, dim: 0 }, layers: [] })) }];
