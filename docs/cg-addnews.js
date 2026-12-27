/* CAIRO GLOBE — «أضف خبرك»: خبر مكتوب بره الداشبورد (لابتوب أو موبايل) يتحط بكل تفاصيله ويتبعت للوحة الموقع «قيد المراجعة».
   النص بيتبعت زي ما اتكتب بالظبط: لا Gemini ولا إعادة صياغة. المسودات في نفس مخزن المواد (ARTS)، فالخبر يكمّل في «نفّذ السوشيال» عادي. */
"use strict";
(() => { const i = NAV.findIndex(n => n[0] === "write"); NAV.splice(i, 0, ["addnews", "أضف خبرك"]); })();

const AN = { a: null, img: false };
const anBlank = () => ({ id: "n-" + Date.now().toString(36), added: true, created: new Date().toISOString(), updated: "", status: "مسودة", mode: "own", srcType: "own", srcName: "", link: "", tab: "", input: "", image: null, imageCredit: "",
  title: "", subtitle: "", description: "", points: ["", "", ""], body: "", quote: "", section: "", tags: [], seo: { focus: "", meta_title: "", slug: "", keywords: [] }, attribution: "", questions: [], webSources: [], storyId: null });
const anList = () => Object.values(ARTS.all()).filter(a => a.added).sort((x, y) => (y.updated || "").localeCompare(x.updated || ""));
const anHas = a => !!(a.title || a.body || a.image);
const anSplit = v => v.split(/[،,]/).map(x => x.trim()).filter(Boolean);
function anSave() {
  const a = AN.a; if (!a || !anHas(a)) return true; a.updated = new Date().toISOString();
  ARTS.save(a); const ok = ARTS.all()[a.id]?.updated === a.updated;   // store.set بيبلع خطأ امتلاء المساحة، فبنتأكد إن الخبر اتخزن فعلًا
  const s = $("#anSaved"); if (s) s.textContent = ok ? "محفوظ على هذا الجهاز" : "لم يُحفظ: مساحة المتصفح امتلأت، احذف أخبارًا قديمة من القائمة بالأسفل"; return ok;
}
// النسخة اللي بتتبعت: كل سطر فقرة، والخانات الفاضية المطلوبة للموقع بتتملى من النص نفسه من غير أي معلومة جديدة
function anReady(a) {
  const body = String(a.body).replace(/\r/g, "").split(/\n+/).map(x => x.trim()).filter(Boolean).join("\n\n"), focus = a.seo.focus.trim() || edFocus(a.title, body);
  const first = body.split("\n\n").find(p => !p.startsWith("## ")) || "";
  return { ...a, input: a.body, body, title: a.title.trim(), subtitle: a.subtitle.trim(), description: a.description.trim() || edClip(first, 155), points: a.points.map(x => x.trim()).filter(Boolean),
    seo: { focus, meta_title: a.seo.meta_title.trim() || edClip(a.title, 60), slug: a.seo.slug.trim() || edSlug(focus, a.title), keywords: a.seo.keywords.length ? a.seo.keywords : [...new Set([focus, ...a.tags])].filter(Boolean) } };
}
VIEWS.addnews = arg => {
  if (arg) { const f = ARTS.all()[arg]; if (f && f.id !== AN.a?.id) AN.a = f; }
  const sv = AN.a && ARTS.all()[AN.a.id]; if (sv && sv.updated > AN.a.updated) AN.a = { ...sv, image: sv.image || AN.a.image };   // اتعدّل من شاشة تانية
  const a = AN.a = AN.a || anList().find(x => x.status === "مسودة" && !x.sentAt) || anBlank(), linked = !!store.get("site_endpoint", "");
  while (a.points.length < 3) a.points.push("");
  const F = (k, t, v, ph = "", x = "") => `<label class="fl">${t}<input data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}" oninput="anEdit(this)" ${x}></label>`;
  const T = (k, t, v, h, ph = "") => `<label class="fl">${t}<textarea data-k="${k}" style="min-height:${h}px" placeholder="${esc(ph)}" oninput="anEdit(this)">${esc(v)}</textarea></label>`;
  return `<h1>أضف <em>خبرك</em></h1><p class="sub">الخبر اللي كتبته على اللابتوب أو الموبايل: الصقه هنا بتفاصيله، واضغط «أرسل للوحة الموقع». بيوصل زي ما كتبته، «قيد المراجعة»، ومش بيتنشر لوحده.</p>
  ${linked ? "" : `<div class="warn" id="anLink"><b>الجهاز ده لسه مش مربوط بلوحة الموقع.</b> حط رابط الاستقبال والمفتاح مرة واحدة (نفس اللي في Settings على جهازك التاني).
    <div class="an-link"><input id="anEp" inputmode="url" dir="ltr" placeholder="https://cairoglobe.com/..."><input type="password" id="anKey" dir="ltr" autocomplete="off" placeholder="مفتاح الربط"><button class="btn" onclick="anLinkSave()">اربط</button></div></div>`}
  <div class="grid g2 artgrid an"><div>
   <div class="panel"><div class="an-h"><b>الخبر</b><span id="anSaved" class="meta">${a.updated ? "محفوظ على هذا الجهاز" : ""}</span><button class="btn ghost" onclick="anNew()">خبر جديد</button></div>
    <details class="an-paste" ${anHas(a) ? "" : "open"}><summary>الصق الخبر كله مرة واحدة</summary><textarea id="anAll" style="min-height:120px" placeholder="أول سطر عنوان، وبعده نص الخبر"></textarea><button class="btn teal" onclick="anPaste()">وزّعه على الخانات</button></details>
    ${F("title", "العنوان *", a.title)}${F("subtitle", "العنوان الفرعي", a.subtitle)}
    <label class="fl">القسم *<select data-k="tab" onchange="anEdit(this)"><option value="">اختر القسم</option>${getTabs().map(t => `<option value="${esc(t.id)}" ${a.tab === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
    ${T("body", "نص الخبر *", a.body, 320, "كل سطر جديد فقرة")}
    <button class="btn ghost" onclick="anSub()">+ عنوان فرعي داخل الخبر</button></div>
   <div class="panel"><b>الصورة</b><div id="anImg">${anImgHTML(a)}</div>${F("imageCredit", "حقوق الصورة", a.imageCredit, "مثال: رويترز")}</div>
   <div class="panel"><b>المصدر</b>
    <label class="fl">نوع المصدر<select data-k="srcType" onchange="anEdit(this)">${Object.entries(SRC_TYPES).map(([k, t]) => `<option value="${k}" ${a.srcType === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    ${F("srcName", "اسم المصدر", a.srcName, "مثال: وزارة التعليم العالي")}${F("link", "رابط المصدر", a.link, "https://", 'inputmode="url" dir="ltr"')}</div>
   <details class="panel"><summary><b>تفاصيل إضافية</b> <span class="meta">لو سبتها فاضية، الوصف وSEO بيتملوا من نص الخبر</span></summary>
    ${T("description", "الوصف (يظهر في جوجل)", a.description, 70)}${[0, 1, 2].map(i => F("points." + i, "النقطة " + (i + 1), a.points[i])).join("")}${T("quote", "الجملة المميزة داخل الخبر", a.quote, 60)}
    ${F("tags", "الوسوم (افصل بفاصلة)", a.tags.join("، "))}${F("seo.focus", "الكلمة المفتاحية", a.seo.focus)}${F("seo.meta_title", "عنوان المتصفح (حتى 60 حرفًا)", a.seo.meta_title)}${F("seo.slug", "الرابط المختصر", a.seo.slug, "egypt-news", 'dir="ltr"')}${F("seo.keywords", "الكلمات المفتاحية (افصل بفاصلة)", a.seo.keywords.join("، "))}</details>
   <div id="anMsg" role="status" aria-live="polite">${anMsg(a)}</div>
   <div class="an-send"><button class="btn" id="anGo" onclick="anSend()">${a.sentAt ? "أرسله مرة أخرى" : "أرسل للوحة الموقع"}</button><button class="btn ghost" onclick="anSocial()">نفّذ السوشيال ←</button></div>
  </div><div><h2 style="margin-top:0">شكله على الموقع</h2><div class="cgart" id="anPrev">${articleHTML(anReady(a))}</div><div id="anChk">${anCheck(a)}</div></div></div>
  <div id="anRows">${anRows()}</div>`;
};
const anRows = () => { const L = anList(); return `<h2>أخبارك المضافة (${L.length})</h2><div class="list">${L.map(x => `<div class="row"><div style="flex:1;min-width:180px"><b dir="auto">${esc(x.title || "بلا عنوان")}</b><div class="meta"><span class="tag ${x.sentAt ? "t" : ""}">${x.sentAt ? "وصل للوحة الموقع" : "مسودة"}</span>${x.sentAt ? fmtDate(x.sentAt) : fmtAgo(x.updated)}</div></div>
    <button class="btn ghost" onclick="anOpen('${esc(x.id)}')">افتح</button><button class="btn ghost" onclick="anDel('${esc(x.id)}')">حذف</button></div>`).join("") || `<div class="empty">لا توجد أخبار مضافة بعد</div>`}</div>`; };
const anImgHTML = a => (a.image ? `<img src="${a.image}" alt="صورة الخبر" class="an-img"><button class="btn ghost" onclick="AN.a.image=null;ART_IMG=null;anSave();anPaint(true)">احذف الصورة</button> ` : "") + `<label class="btn teal an-file">${a.image ? "غيّر الصورة" : "اختر صورة من الجهاز"}<input type="file" accept="image/*" onchange="anImage(this)"></label>`;
const anMsg = a => a.sentAt ? `<div class="note" style="border-color:var(--teal)">وصل للوحة الموقع ${fmtDate(a.sentAt)}. هتلاقيه هناك «قيد المراجعة».</div>` : "";
function anCheck(a) {
  const r = anReady(a), n = wc(r.body), w = [];
  if (r.body && n < 400) w.push(`طول الخبر ${n} كلمة. سياسة الموقع 400 على الأقل`);
  if (r.title.length > 70) w.push(`العنوان ${r.title.length} حرفًا: ممكن يتقطع في جوجل بعد 70`);
  if (!a.image) w.push("الخبر من غير صورة"); else if (!a.imageCredit) w.push("حقوق الصورة ناقصة");
  if (r.body && ["agency", "site", "tv"].includes(a.srcType) && !/نقلًا عن|نقلا عن|في تصريحات ل/.test(r.body)) w.push("المصدر وكالة أو موقع: اكتب «نقلًا عن …» داخل الخبر");
  return anHas(a) && w.length ? `<div class="warn"><b>ملاحظات (ما بتمنعش الإرسال)</b><ul style="margin:4px 0;padding-inline-start:20px">${w.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "";
}
window.anPaint = img => { const a = AN.a; $("#anPrev") && ($("#anPrev").innerHTML = articleHTML(anReady(a))); $("#anChk") && ($("#anChk").innerHTML = anCheck(a)); if (img && $("#anImg")) $("#anImg").innerHTML = anImgHTML(a); };
window.anEdit = el => {
  const k = el.dataset.k, v = el.value, a = AN.a;
  if (k.startsWith("points.")) a.points[+k.slice(7)] = v; else if (k === "seo.keywords") a.seo.keywords = anSplit(v); else if (k.startsWith("seo.")) a.seo[k.slice(4)] = v;
  else if (k === "tags") a.tags = anSplit(v); else if (k === "tab") { a.tab = v; a.section = v ? tabName(v) : ""; } else a[k] = v;
  el.style.borderColor = ""; clearTimeout(AN.t); AN.t = setTimeout(() => { anSave(); anPaint(); }, 350);
};
window.anPaste = () => {
  const L = $("#anAll").value.replace(/\r/g, "").split(/\n+/).map(x => x.trim()).filter(Boolean); if (!L.length) { toast("الصق الخبر أولًا"); return; }
  if (AN.a.body && !confirm("هيستبدل العنوان والنص الموجودين. تكمل؟")) return;
  AN.a.title = L[0]; AN.a.body = (L.length > 1 ? L.slice(1) : L).join("\n\n"); anSave(); route(); toast("اتوزّع: راجع العنوان واختر القسم");
};
window.anSub = () => { const t = $('.an textarea[data-k="body"]'), p = t.selectionStart, pre = t.value.slice(0, p).replace(/\s+$/, ""), ins = (pre ? pre + "\n\n" : "") + "## "; t.value = ins + t.value.slice(p).replace(/^[ \t]+/, ""); t.focus(); t.setSelectionRange(ins.length, ins.length); anEdit(t); };
window.anImage = async el => {
  const f = el.files[0]; if (!f) return;
  try { const im = await cgLoadImage(f, 1800), cv = document.createElement("canvas"); let url = "", s = 1;
    for (const q of [.86, .78, .7, .62, .6, .6, .6]) { if (url && q <= .62) s *= .82; cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); const c = cv.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height); url = cv.toDataURL("image/jpeg", q); if (url.length < 880000) break; }   // أقل من حد التخزين علشان الصورة ما تضيعش
    AN.a.image = url; anSave(); anPaint(true); toast("أُضيفت الصورة");
  } catch (e) { toast("الصورة دي ما اتفتحتش: جرّب JPG أو PNG"); }
};
window.anLinkSave = () => { const u = $("#anEp").value.trim(); if (!/^https:\/\/([a-z0-9-]+\.)*cairoglobe\.com\//i.test(u)) { toast("الرابط لازم يبدأ بـ https://cairoglobe.com/"); return; } store.set("site_endpoint", u); store.set("site_key", $("#anKey").value.trim()); $("#anLink").remove(); toast("الجهاز اتربط بلوحة الموقع"); };
window.anNew = () => { clearTimeout(AN.t); if (!anSave()) return; AN.a = anBlank(); if (location.hash !== "#/addnews") location.hash = "#/addnews"; else route(); };
window.anOpen = id => { clearTimeout(AN.t); anSave(); AN.a = ARTS.all()[id]; ART_IMG = null; route(); };
window.anDel = id => { const m = ARTS.all(), x = m[id]; if (!x || !confirm(`حذف «${x.title || "بلا عنوان"}» من هذا الجهاز؟${x.sentAt ? " النسخة اللي وصلت للموقع هتفضل هناك." : ""}`)) return; clearTimeout(AN.t); delete m[id]; store.set("articles", m); if (AN.a?.id === id) AN.a = anBlank(); if (ART?.id === id) ART = null; if (location.hash === "#/addnews/" + id) location.hash = "#/addnews"; else route(); };
window.anSocial = () => { if (!AN.a.title.trim()) { toast("اكتب العنوان أولًا"); return; } clearTimeout(AN.t); anSave(); ART = anReady(AN.a); ART_IMG = null; if (ART.image) { const im = new Image(); im.onload = () => ART_IMG = im; im.src = ART.image; } location.hash = "#/social/" + ART.id; };
window.anSend = async () => {
  clearTimeout(AN.t); const a = AN.a, miss = [["title", "العنوان"], ["tab", "القسم"], ["body", "نص الخبر"]].filter(([k]) => !String(a[k]).trim()), box = $("#anMsg");
  if (miss.length) { miss.forEach(([k]) => { const e = $(`.an [data-k="${k}"]`); if (e) e.style.borderColor = "var(--orange)"; }); $(`.an [data-k="${miss[0][0]}"]`)?.focus(); box.innerHTML = `<div class="warn">ناقص: ${miss.map(x => x[1]).join("، ")}</div>`; return; }
  if (a.link && !/^https?:\/\//i.test(a.link)) { box.innerHTML = `<div class="warn">رابط المصدر لازم يبدأ بـ https://</div>`; return; }
  anSave(); if (!store.get("site_endpoint", "")) { box.innerHTML = `<div class="warn">الجهاز ده لسه مش مربوط بلوحة الموقع. حط الرابط والمفتاح في الخانة اللي فوق. الخبر محفوظ ومش هيضيع.</div>`; $("#anLink")?.scrollIntoView({ behavior: "smooth" }); return; }
  if (!confirm(a.sentAt ? "الخبر ده اتبعت قبل كده. تبعته مرة أخرى؟ ممكن يظهر مرتين في اللوحة." : "هيتبعت الخبر للوحة الموقع «قيد المراجعة»، ومش هيتنشر. تكمل؟")) return;
  const b = $("#anGo"); b.disabled = true; b.textContent = "جارٍ الإرسال…";
  let html; try { await postArticle(anReady(a)); a.status = "قيد المراجعة"; a.sentAt = new Date().toISOString(); anSave(); html = anMsg(a); toast("وصل للوحة الموقع للمراجعة"); }
  catch (e) { const m = e instanceof TypeError ? "ما قدرناش نوصل للموقع. اتأكد من الإنترنت ومن رابط الاستقبال في Settings، أو إن الموقع سامح باستقبال الأخبار من الداشبورد (CORS)" : e.message; html = `<div class="warn"><b>الخبر ما اتبعتش:</b> ${esc(m)}. الخبر محفوظ هنا، جرّب تاني.</div>`; }
  if (AN.a === a && $("#anMsg")) { $("#anRows").innerHTML = anRows(); $("#anMsg").innerHTML = html; const g = $("#anGo"); g.disabled = false; g.textContent = a.sentAt ? "أرسله مرة أخرى" : "أرسل للوحة الموقع"; }
};
