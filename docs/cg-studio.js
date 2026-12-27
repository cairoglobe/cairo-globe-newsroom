/* CAIRO GLOBE — الاستوديو: (1) اكتب المادة: تحرير فقط بنظام SEO وشكل صفحة الخبر  (2) نفّذ السوشيال
   القديم محفوظ كما هو: «القالب الشامل» على #/write-all، و«مصمم البنر» الكلاسيكي على #/banner. */
"use strict";

/* ---------- التنقل: صفحات الإنتاج الجديدة ---------- */
(() => {
  const i = NAV.findIndex(n => n[0] === "write");
  const j0 = NAV.findIndex(n => n[0] === "published");
  NAV.splice(i, j0 - i + 1, ["write", "اكتب المادة (التحرير)"], ["social", "نفّذ السوشيال"], ["visual", "المحتوى المرئي"], ["special", "خاص كايرو جلوب"], ["editor", "محرر البنرات (فوتوشوب)"], ["banner", "مصمم البنر الكلاسيكي"], ["published", "المنشور على الموقع"]);
  const j = NAV.findIndex(n => n[0] === "publish"); NAV.splice(j + 1, 0, ["write-all", "القالب الشامل (القديم)"]);
})();
VIEWS["write-all"] = VIEWS.write;            // الشاشة القديمة كما هي

/* ---------- السياسة التحريرية ---------- */
const CG_POLICY = `أنت محرر أول في Cairo Globe (كايرو جلوب) — «صوت لمصر، وعين على العالم». موقع إخباري مصري، عربي أولًا.
المعايير: معايير معاهد الصحافة الدولية (الدقة، التحقق، النسب للمصدر، الفصل بين الخبر والرأي، التوازن، عدم التشهير، حماية القُصّر والضحايا، لا تفاصيل دموية).
قاعدة النسب (إلزامية):
1) بيان رسمي صادر عن مؤسسة (رئاسة، وزارة، هيئة، جامعة، شركة) ومنقول من مصدره الرئيسي: يُصاغ دون «نقلًا عن»، وتكون الجهة فاعل الجملة: «أعلنت وزارة …».
2) أخبار الوكالات (رويترز، أ ف ب، أسوشيتد برس، الأناضول، أ ش أ …) والمواقع المتخصصة والصحف: يجب «نقلًا عن [اسم الوكالة/الموقع]» داخل الخبر، في الفقرة الأولى، وعند كل معلومة منقولة منها لاحقًا.
3) تصريح خاص لمنصة أخرى: «في تصريحات لـ[المنصة]».
4) مادة كايرو جلوب الخاصة: «علمت كايرو جلوب» أو «حصلت كايرو جلوب على».
ممنوع: اختراع أي معلومة أو رقم أو اسم أو تصريح — كل معلومة لازم تكون من النص المرفق أو من مصدر موثوق وجدته في البحث (جهة رسمية، وكالة أنباء، مؤسسة صحفية كبرى) ومنسوبة له؛ علامات التعجب؛ كلمات الإثارة («صادم»، «لن تصدق»)؛ الإيموجي. الأرقام غربية (13 لا ١٣).
الأسلوب: فصحى صحفية مبسطة، هرم مقلوب، فقرات قصيرة (جملتان إلى ثلاث)، المقدمة تجيب: من؟ ماذا؟ متى؟ أين؟ ثم التفاصيل، ثم الخلفية والسياق من المصادر، ثم ردود الفعل والخطوة التالية إن وُجدت. الخبر خبر فقط: ممنوع فقرة «لماذا يهم» أو «لماذا هذا الخبر مهم» أو أي تعليق أو رأي من المحرر.
الدمج: لو فيه أكثر من مصدر عن نفس الحدث، اجمع كل المعلومات المؤكدة منها في خبر واحد متماسك بلا تكرار، وانسب كل معلومة لمصدرها، ولو اختلفت المصادر في رقم أو تفصيلة اذكر الروايتين بنسبتهما.
SEO: حدد «الكلمة المفتاحية» (من كلمتين لـ 4 كلمات، وهي أكثر عبارة هيبحث بيها القارئ عن الحدث). لازم تظهر: في العنوان الرئيسي (في أوله إن أمكن)، وفي أول جملة من الخبر، وفي عنوانين فرعيين على الأقل، وفي الوصف، وفي عنوان المتصفح، ومجموع تكرارها في نص الخبر من 5 لـ 7 مرات بشكل طبيعي غير مقحم. العنوان من 8 إلى 14 كلمة (لا يزيد عن 70 حرفًا). عنوان SEO للمتصفح حتى 60 حرفًا. الوصف من 140 إلى 155 حرفًا. الرابط المختصر (slug) بحروف إنجليزية صغيرة وشرطات من 3 إلى 6 كلمات. 5 وسوم و5–8 كلمات مفتاحية. طول الخبر: لا يقل عن 400 كلمة أبدًا (المستهدف 450–600 كلمة)، مقسم بـ 3 أو 4 عناوين فرعية، كل عنوان فرعي في سطر لوحده يبدأ بـ «## ». لو المعلومات المؤكدة قليلة، كمّل بالخلفية والسياق الموثق من مصادر حقيقية، لا بالحشو ولا التكرار.`;
const ART_FORMAT = `أعد JSON فقط بلا أي نص قبله أو بعده، بهذا الشكل:
{"title":"العنوان","subtitle":"العنوان التفصيلي (جملة واحدة تضيف معلومة)","description":"الوصف 140-155 حرفًا","points":["نقطة 1","نقطة 2","نقطة 3"],
"body":"نص الخبر: فقرات يفصل بينها سطر فارغ، 450-600 كلمة (لا يقل عن 400)، فيه 3-4 عناوين فرعية تبدأ بـ ## ، والكلمة المفتاحية تتكرر 5-7 مرات","quote":"الجملة الأهم أو أقوى اقتباس كما ورد حرفيًا في النص",
"section":"القسم","tags":["…"],"seo":{"focus":"الكلمة المفتاحية (2-4 كلمات، موجودة حرفيًا في العنوان والنص)","meta_title":"…","slug":"…","keywords":["…"]},
"attribution":"كيف نسبت الخبر ولماذا (سطر واحد)","questions":["أي معلومة ناقصة أو غامضة تحتاج تأكيد المحرر"]}
النقاط الثلاث: أهم ثلاث حقائق في الخبر، كل نقطة 20 كلمة بحد أقصى. لا تكرر العنوان في النقاط.`;
const SRC_TYPES = { official: "بيان رسمي من المؤسسة نفسها", agency: "وكالة أنباء", site: "موقع أو صحيفة متخصصة", tv: "تصريح لمنصة/قناة أخرى", own: "خاص كايرو جلوب" };
const W_MODES = { ready: "خبر جاهز", verify: "معلومة أتحقق منها (بحث Google)", own: "مادتي الخاصة" };

// بتقرا أول JSON كامل في رد Gemini، سواء قائمة [..] أو كائن {..}، وتتجاهل أي كلام حواليه
function parseJSON(t) {
  t = String(t || "").trim();
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== "{" && !(t[i] === "[" && /^\[\s*[\]{["]/.test(t.slice(i, i + 40)))) continue;
    let depth = 0, str = false, end = -1;
    for (let k = i; k < t.length; k++) { const c = t[k]; if (str) { if (c === "\\") k++; else if (c === '"') str = false; continue; } if (c === '"') str = true; else if (c === "{" || c === "[") depth++; else if ((c === "}" || c === "]") && --depth === 0) { end = k; break; } }
    if (end < 0) continue;
    try { return JSON.parse(t.slice(i, end + 1)); } catch { }
  }
  throw new Error("رد Gemini وصل ناقص أو مش مقروء — جرّب مرة ثانية");
}
const ARTS = { all: () => store.get("articles", {}), save(a) { const m = store.get("articles", {}); m[a.id] = { ...a, image: a.image && a.image.length < 900000 ? a.image : null }; store.set("articles", m); store.set("cur_article", a.id); } };
let ART = null;               // المادة الحالية في الذاكرة (بالصورة)
let ART_IMG = null;           // كائن Image للصورة

/* ---------- 1) اكتب المادة ---------- */
VIEWS.write = (arg) => {
  let s = null; if (arg && !arg.startsWith("a:")) s = D.byId[arg] || store.get("saved_snap", {})[arg];
  if (arg?.startsWith("a:")) ART = ARTS.all()[arg.slice(2)] || ART;
  else if (s) ART = null;
  const f = store.get("w2_form", { mode: "ready", src: "agency" });
  const input = ART?.input || (s ? storyMaterial(s) : "");
  const list = Object.values(ARTS.all()).sort((x, y) => (y.updated || "").localeCompare(x.updated || "")).slice(0, 30);
  return `<h1>اكتب <em>المادة</em></h1><p class="sub">تحرير فقط: تكتب أو تلصق الخبر ← «نفّذ» ← يظهر الخبر كاملًا بنظام SEO وبشكل صفحة الخبر على الموقع ← تراجع ← ترسله للوحة كايرو جلوب. السوشيال من «نفّذ السوشيال».</p>
  <div class="panel">
   <div class="filters"><label>نوع الطلب <select id="w2mode">${Object.entries(W_MODES).map(([k, t]) => `<option value="${k}" ${f.mode === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
   <label>نوع المصدر <select id="w2src">${Object.entries(SRC_TYPES).map(([k, t]) => `<option value="${k}" ${f.src === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
   <label>القسم <select id="w2tab"><option value="">اختاره أنت</option>${getTabs().map(t => `<option value="${t.id}" ${(ART?.tab || (s ? primaryTab(s) : "")) === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
   ${list.length ? `<label>أو افتح مادة سابقة <select onchange="if(this.value)location.hash='#/write/a:'+this.value"><option value="">—</option>${list.map(a => `<option value="${a.id}">${esc((a.title || "بلا عنوان").slice(0, 60))} · ${esc(a.status || "")}</option>`).join("")}</select></label>` : ""}</div>
   <div class="filters"><input id="w2name" placeholder="اسم المصدر (مثال: رويترز / وزارة التعليم العالي)" style="min-width:300px" value="${esc(ART?.srcName || s?.articles?.[0]?.source || "")}">
   <input id="w2link" placeholder="رابط المصدر" style="min-width:320px" value="${esc(ART?.link || s?.articles?.[0]?.url || "")}"></div>
   <textarea id="w2text" style="min-height:190px" placeholder="الصق نص الخبر أو البيان أو مادتك هنا">${esc(input)}</textarea>
   <div class="filters" style="margin-top:8px"><label>صورة الخبر (حقيقية ومرخّصة — تُرسل لمكتبة الموقع) <input type="file" id="w2img" accept="image/*"></label>
   <input id="w2credit" placeholder="حقوق الصورة (مثال: رويترز)" value="${esc(ART?.imageCredit || "")}"></div>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="w2go" onclick="runArticle()">نفّذ (خبر 400+ كلمة بالسيو)</button><button class="btn ghost" onclick="manualArticle()">احفظ النص كما هو (من غير Gemini)</button>
   ${ART ? `<button class="btn teal" onclick="goSocial()">نفّذ السوشيال ←</button>` : ""}</div>
   <div class="note">النسب تلقائي حسب نوع المصدر: البيان الرسمي يُكتب بلا «نقلًا عن»، والوكالات والمواقع لازم «نقلًا عن …» داخل الخبر. «معلومة أتحقق منها» تبحث في Google أولًا ولا تكتب إلا المؤكد.</div></div>
  <div id="w2out">${ART ? articleEditor(ART) : ""}</div>`;
};
AFTER.write = () => {
  $("#w2img")?.addEventListener("change", async e => { const f = e.target.files[0]; if (!f) return; ART_IMG = await cgLoadImage(f, 1800); const cv = document.createElement("canvas"); cv.width = ART_IMG.width; cv.height = ART_IMG.height; cv.getContext("2d").drawImage(ART_IMG, 0, 0); const url = cv.toDataURL("image/jpeg", .85); if (ART) { ART.image = url; refreshPreview(); } else window._pendingImg = url; toast("أُضيفت الصورة"); });
  if (ART?.image && !ART_IMG) { const im = new Image(); im.onload = () => ART_IMG = im; im.src = ART.image; }
};
window.runArticle = async () => {
  const mode = $("#w2mode").value, src = $("#w2src").value, txt = $("#w2text").value.trim(); store.set("w2_form", { mode, src });
  if (!txt) { toast("الصق النص أولًا"); return; }
  const b = $("#w2go"); b.disabled = true; b.textContent = "جارٍ كتابة الخبر…";
  const srcName = $("#w2name").value.trim(), tab = $("#w2tab").value;
  const modeRule = { ready: "المادة خبر من غرفة الأخبار أو خبر جاهز: ابحث في Google عن نفس الحدث في المصادر المذكورة (العناوين والروابط) وفي مصادر موثوقة أخرى (الجهة الرسمية، الوكالات، الصحف الكبرى)، واجمع كل المعلومات المؤكدة وادمجها في خبر واحد كامل للموقع بالنسب الصحيح لكل معلومة. لا تكتب أي معلومة لم تجدها في مصدر.", verify: "تحقق أولًا بالبحث في Google: اكتب فقط ما تأكد من مصدر رسمي أو مصدرين مستقلين، واذكر في questions ما لم يتأكد. اذكر المصادر التي وجدتها داخل الخبر بالنسب الصحيح.", own: "مادة خاصة: صحح اللغة ورتّب واختصر التكرار دون إضافة أي معلومة أو تغيير صوت الكاتب، وانسبها «خاص — كايرو جلوب»." }[mode];
  const prompt = `${CG_POLICY}\n\n${ART_FORMAT}\n\n━━ المطلوب ━━\n${modeRule}\nنوع المصدر: ${SRC_TYPES[src]}${srcName ? ` — الاسم: ${srcName}` : ""}\nالقسم: ${tab ? tabName(tab) : "اختره أنت من: مصر، العالم، سياسة، اقتصاد، تكنولوجيا وذكاء فائق، رأي، ثقافة، رياضة"}\n\n━━ النص ━━\n${txt}`;
  try {
    let noSearch = false, r;
    try { r = await geminiFull(prompt, { search: mode !== "own" }); }
    catch (e) { // حد بحث جوجل ممكن يخلص لوحده: الخبر الجاهز نكتبه من النص بس. «أتحقق منها» لازم بحث فبتقف.
      if (!e.quota || mode !== "ready") throw e;
      noSearch = true; b.textContent = "حد البحث خلص — بكتب من نصك بس…";
      r = await geminiFull(prompt.replace(modeRule, "لا يوجد بحث في هذه المرة: اكتب من النص الموجود تحت فقط. ممنوع إضافة أي معلومة أو رقم أو خلفية ليست في النص، حتى لو جاء الخبر أقصر من المطلوب."), { search: false });
    }
    const j = parseJSON(r.text); if (noSearch) j.questions = ["الخبر اتكتب من النص اللي لصقته بس، من غير بحث في جوجل: راجع المعلومات قبل النشر", ...(j.questions || [])];
    // لو الخبر أقل من 400 كلمة: نكمّله بمعلومات موثقة (لحد مرتين)
    for (let k = 0; k < 2 && wc(j.body) < 400 && mode !== "own" && !noSearch; k++) {
      b.textContent = `الخبر ${wc(j.body)} كلمة — بكمّله لـ 400+…`;
      let r2; try { r2 = await geminiFull(`${CG_POLICY}\n\nالخبر التالي ${wc(j.body)} كلمة بس، والمطلوب لا يقل عن 400 كلمة (المستهدف 450–600). ابحث في Google عن نفس الحدث وكمّله بمعلومات مؤكدة إضافية من مصادر موثوقة منسوبة لأصحابها: تفاصيل، أرقام، خلفية، سياق، ردود فعل، الخطوة التالية. حافظ على الكلمة المفتاحية «${j.seo?.focus || ""}» (5-7 مرات في النص وفي عنوانين فرعيين على الأقل) وعلى 3-4 عناوين فرعية تبدأ بـ ## . ممنوع الحشو والتكرار وفقرة «لماذا يهم». أعد JSON فقط: {"body":"النص الكامل بعد التكملة"}\n\n━━ العنوان ━━\n${j.title}\n━━ الخبر ━━\n${j.body}`, { search: true }); } catch (e) { toast("الخبر اتكتب، بس التكملة لـ 400 كلمة ما كملتش"); break; }
      try { const j2 = parseJSON(r2.text); if (wc(j2.body) > wc(j.body)) { j.body = j2.body; r.sources = [...(r.sources || []), ...(r2.sources || [])]; } } catch (e) { break; }
    }
    const old = ART || {};
    ART = { id: old.id || ("a-" + Date.now().toString(36)), created: old.created || new Date().toISOString(), updated: new Date().toISOString(), status: old.status || "مسودة",
      mode, srcType: src, srcName, link: $("#w2link").value.trim(), tab, input: txt, image: old.image || window._pendingImg || null, imageCredit: $("#w2credit").value.trim(),
      title: j.title || "", subtitle: j.subtitle || "", description: j.description || "", points: (j.points || []).slice(0, 3), body: j.body || "", quote: j.quote || "",
      section: j.section || (tab ? tabName(tab) : ""), tags: j.tags || [], seo: { focus: j.seo?.focus || "", meta_title: j.seo?.meta_title || "", slug: j.seo?.slug || "", keywords: j.seo?.keywords || [] },
      attribution: j.attribution || "", questions: j.questions || [], webSources: r.sources || [], storyId: old.storyId || (D.byId[(location.hash.split("/")[2] || "")] ? location.hash.split("/")[2] : null) };
    window._pendingImg = null; ARTS.save(ART); $("#w2out").innerHTML = articleEditor(ART); history.replaceState(null, "", "#/write/a:" + ART.id); toast("الخبر جاهز للمراجعة");
  } catch (e) { const q = e.quota || /quota|exceeded|429/i.test(e.message); $("#w2out").innerHTML = `<div class="warn" style="margin-top:12px"><b>${q ? "حد Gemini خلص" : "حصل خطأ في Gemini"}</b> — ${esc(e.message)}<br>تقدر تكمّل دلوقتي: اضغط «احفظ النص كما هو» وبعدين «نفّذ السوشيال»، وكل البنرات والفيديو هتشتغل على النص بتاعك.<div style="margin-top:8px"><button class="btn" onclick="manualArticle()">احفظ النص كما هو وكمّل</button></div></div>`; toast("خطأ: " + e.message); }
  b.disabled = false; b.textContent = "نفّذ (خبر 400+ كلمة بالسيو)";
};
// محرر الخبر + معاينة بشكل صفحة الخبر على الموقع
function articleEditor(a) {
  const inp = (k, ph, v, big) => big ? `<label class="fl">${ph}<textarea data-k="${k}" oninput="artEdit(this)" style="min-height:${big}px">${esc(v)}</textarea></label>` : `<label class="fl">${ph}<input data-k="${k}" oninput="artEdit(this)" value="${esc(v)}"></label>`;
  return `<div class="panel" style="border-color:#FF4D2E"><b>الكلمة المفتاحية:</b> <span style="color:#FF4D2E;font-weight:900">${esc(a.seo?.focus || "—")}</span> · تكررت ${kwCount(a.body, a.seo?.focus)} مرة · طول الخبر ${wc(a.body)} كلمة</div><h2>الخبر بشكل صفحة الموقع</h2>
  <div class="grid g2 artgrid"><div class="panel">
   ${inp("title", "العنوان", a.title)}${inp("subtitle", "العنوان التفصيلي", a.subtitle)}${inp("description", "الوصف (يظهر في جوجل)", a.description, 70)}
   ${[0, 1, 2].map(i => inp("points." + i, "النقطة " + (i + 1), a.points[i] || "")).join("")}
   ${inp("body", "نص الخبر (فقرات بسطر فارغ — «## » لعنوان فرعي)", a.body, 320)}${inp("quote", "الجملة المميزة داخل الخبر", a.quote, 60)}
   <h2>SEO</h2>${inp("seo.focus", "الكلمة المفتاحية", a.seo.focus)}${inp("seo.meta_title", "عنوان المتصفح (حتى 60 حرفًا)", a.seo.meta_title)}${inp("seo.slug", "الرابط المختصر", a.seo.slug)}
   ${inp("seo.keywords", "الكلمات المفتاحية (افصل بفاصلة)", (a.seo.keywords || []).join("، "))}${inp("tags", "الوسوم (افصل بفاصلة)", (a.tags || []).join("، "))}${inp("section", "القسم", a.section)}
   <div id="seochk">${seoChecks(a)}</div>
   ${a.attribution ? `<div class="note"><b>النسب:</b> ${esc(a.attribution)}</div>` : ""}
   ${a.questions?.length ? `<div class="warn"><b>أسئلة للمحرر قبل النشر:</b><ul>${a.questions.map(q => `<li>${esc(q)}</li>`).join("")}</ul></div>` : ""}
   ${a.webSources?.length ? `<div class="panel"><b>مصادر البحث</b>${a.webSources.map(x => `<div class="row">${srcLink(x.uri, x.title)}</div>`).join("")}</div>` : ""}
   <div class="filters" style="margin-top:10px"><select id="w2status" onchange="ART.status=this.value;ARTS.save(ART)">${STATUSES.map(x => `<option ${a.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
    <button class="btn teal" onclick="ARTS.save(ART);toast('حُفظت')">حفظ</button>
    <button class="btn" onclick="sendToSite()">أرسل للوحة كايرو جلوب للمراجعة</button>
    <button class="btn ghost" onclick="downloadArticle()">تحميل الخبر (JSON)</button>
    <button class="btn ghost" onclick="navigator.clipboard.writeText(articleHTML(ART,true));toast('نُسخ HTML الخبر')">نسخ HTML</button>
    <button class="btn" onclick="goSocial()">نفّذ السوشيال ←</button></div>
  </div><div><div class="cgart" id="artprev">${articleHTML(a)}</div></div></div>`;
}
function articleHTML(a, plain) {
  const paras = String(a.body || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const qi = Math.min(2, paras.length); let html = "";
  paras.forEach((p, i) => { if (i === qi && a.quote) html += `<blockquote class="pull">${esc(a.quote)}</blockquote>`; html += p.startsWith("## ") ? `<h3>${esc(p.slice(3))}</h3>` : `<p>${esc(p)}</p>`; });
  if (paras.length <= qi && a.quote) html += `<blockquote class="pull">${esc(a.quote)}</blockquote>`;
  const body = `<article class="cg-article" lang="ar" dir="rtl">
  <div class="sec">${esc(a.section || "")}</div><h1>${esc(a.title)}</h1>${a.subtitle ? `<h2 class="subt">${esc(a.subtitle)}</h2>` : ""}
  ${a.description ? `<p class="lede">${esc(a.description)}</p>` : ""}
  ${a.points?.filter(Boolean).length ? `<ul class="pts">${a.points.filter(Boolean).map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
  ${a.image ? `<figure><img src="${plain ? "{{IMAGE_URL}}" : a.image}" alt="${esc(a.title)}">${a.imageCredit ? `<figcaption>الصورة: ${esc(a.imageCredit)}</figcaption>` : ""}</figure>` : (plain ? "" : `<div class="imgph">صورة الخبر — أضفها من الأعلى</div>`)}
  <div class="byline">كايرو جلوب · ${fmtDate(a.updated || new Date().toISOString())}</div>${html}
  <div class="tags">${(a.tags || []).map(t => `<span>${esc(t)}</span>`).join("")}</div></article>`;
  return body;
}
const wc = t => String(t || "").replace(/^##\s.*$/gm, "").split(/\s+/).filter(Boolean).length;
const kwCount = (t, f) => f ? String(t || "").split(f).length - 1 : 0;
function seoChecks(a) {
  const t = a.title || "", d = a.description || "", f = (a.seo?.focus || "").trim(), first = String(a.body || "").split(/\n\s*\n/)[0] || "", words = String(a.body || "").split(/\s+/).filter(Boolean).length;
  const C = [[t.split(/\s+/).filter(Boolean).length >= 8 && t.split(/\s+/).length <= 14, `العنوان ${t.split(/\s+/).filter(Boolean).length} كلمة (المطلوب 8–14)`],
    [t.length <= 70, `طول العنوان ${t.length} حرفًا (حتى 70)`], [(a.seo?.meta_title || "").length <= 60 && (a.seo?.meta_title || "").length > 0, `عنوان المتصفح ${(a.seo?.meta_title || "").length} حرفًا (حتى 60)`],
    [d.length >= 120 && d.length <= 160, `الوصف ${d.length} حرفًا (المطلوب 140–155)`], [!!f && t.includes(f), "الكلمة المفتاحية في العنوان"], [!!f && first.includes(f), "الكلمة المفتاحية في أول فقرة"],
    [!!f && d.includes(f), "الكلمة المفتاحية في الوصف"], [/^[a-z0-9]+(-[a-z0-9]+){1,7}$/.test(a.seo?.slug || ""), "الرابط المختصر بحروف إنجليزية وشرطات"],
    [wc(a.body) >= 400, `طول الخبر ${wc(a.body)} كلمة (400 على الأقل)`],
    [!!f && kwCount(a.body, f) >= 5 && kwCount(a.body, f) <= 7, `الكلمة المفتاحية «${f}» تكررت ${kwCount(a.body, f)} مرة في الخبر (المطلوب 5–7)`],
    [!!f && String(a.body || "").split("\n").filter(l => l.startsWith("## ") && l.includes(f)).length >= 2, `الكلمة المفتاحية في ${String(a.body || "").split("\n").filter(l => l.startsWith("## ") && l.includes(f)).length} عنوان فرعي (المطلوب 2 على الأقل)`],
    [!!f && (a.seo?.meta_title || "").includes(f), "الكلمة المفتاحية في عنوان المتصفح"],
    [!/لماذا يهم|لماذا هذا الخبر مهم/.test(a.body || ""), "مفيش فقرة «لماذا يهم» (الخبر خبر بس)"], [(a.points || []).filter(Boolean).length === 3, "3 نقاط"], [!!a.quote, "جملة مميزة داخل الخبر"],
    [a.srcType === "official" || a.srcType === "own" || /نقلًا عن|نقلا عن|في تصريحات ل/.test(a.body || ""), "النسب للمصدر داخل الخبر"], [!/!/.test(t + a.body), "بلا علامات تعجب"]];
  const ok = C.filter(x => x[0]).length;
  return `<div class="panel"><b>فحص SEO والسياسة التحريرية: ${ok}/${C.length}</b>${C.map(([g, l]) => `<div class="${g ? "ok" : "bad"}" style="font-size:13px">${g ? "✓" : "✗"} ${esc(l)}</div>`).join("")}</div>`;
}
window.artEdit = el => { const k = el.dataset.k, v = el.value;
  if (k.startsWith("points.")) ART.points[+k.split(".")[1]] = v; else if (k.startsWith("seo.")) { const kk = k.slice(4); ART.seo[kk] = kk === "keywords" ? v.split(/[،,]/).map(x => x.trim()).filter(Boolean) : v; }
  else if (k === "tags") ART.tags = v.split(/[،,]/).map(x => x.trim()).filter(Boolean); else ART[k] = v;
  ART.updated = new Date().toISOString(); clearTimeout(window._artT); window._artT = setTimeout(() => { refreshPreview(); ARTS.save(ART); }, 300); };
function refreshPreview() { const p = $("#artprev"); if (p) p.innerHTML = articleHTML(ART); const s = $("#seochk"); if (s) s.innerHTML = seoChecks(ART); }
function articlePayload(a) {
  return { source: "cairo-globe-newsroom", version: 1, status: "pending_review", id: a.id, title: a.title, subtitle: a.subtitle, description: a.description, points: a.points, body: a.body, pull_quote: a.quote,
    section: a.section, tags: a.tags, seo: a.seo, attribution: a.attribution, source_type: SRC_TYPES[a.srcType], source_name: a.srcName, source_url: a.link,
    image: a.image ? { data_url: a.image, credit: a.imageCredit, alt: a.title, add_to_library: true } : null, html: articleHTML(a, true), created_at: a.created, updated_at: a.updated };
}
window.downloadArticle = () => { const b = new Blob([JSON.stringify(articlePayload(ART), null, 2)], { type: "application/json" }); const u = URL.createObjectURL(b), x = document.createElement("a"); x.href = u; x.download = `cairo-globe-${ART.seo.slug || ART.id}.json`; x.click(); };
// إرسال مادة واحدة لرابط استقبال الموقع؛ مشتركة بين «اكتب المادة» و«أضف خبرك». ترمي خطأ مفهومًا لو الموقع رفض.
async function postArticle(a) {
  const ep = store.get("site_endpoint", ""), key = store.get("site_key", "");
  const r = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/json", ...(key ? { Authorization: "Bearer " + key } : {}) }, body: JSON.stringify(articlePayload(a)) });
    if (!r.ok) { const d = (await r.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160), why = { 400: "الموقع رفض شكل البيانات", 401: "مفتاح الربط غلط أو ناقص", 403: "مفتاح الربط مش مسموح له", 404: "رابط الاستقبال غلط", 405: "الرابط ده مش بيستقبل أخبار", 413: "الصورة أكبر من المسموح في الموقع", 422: "الموقع رفض شكل البيانات" }[r.status] || (r.status >= 500 ? "عطل في الموقع نفسه" : "الموقع رفض الطلب"); throw new Error(`${why} (${r.status})${d ? " — " + d : ""}`); }
}
window.sendToSite = async () => {
  const ep = store.get("site_endpoint", "");
  if (!ep) { toast("أضف رابط استقبال الأخبار من Settings أولًا — نزّلت لك الخبر ملفًا مؤقتًا"); downloadArticle(); return; }
  if (!confirm("هيترسل الخبر بالصورة للوحة كايرو جلوب كمادة «قيد المراجعة» — مش هيتنشر. تكمل؟")) return;
  try { await postArticle(ART); ART.status = "قيد المراجعة"; ART.sentAt = new Date().toISOString(); ARTS.save(ART); $("#sendwarn")?.remove(); toast("وصل للوحة الموقع للمراجعة"); }
  catch (e) { const m = e instanceof TypeError ? "المتصفح ما قدرش يوصل للموقع: يا الرابط غلط، يا الموقع مش سامح باستقبال الأخبار من لوحة عين على العالم (CORS)" : e.message;
    let w = $("#sendwarn"); if (!w) { w = document.createElement("div"); w.id = "sendwarn"; w.className = "warn"; w.style.marginTop = "10px"; $("#w2status")?.parentElement.after(w); }
    w.textContent = "الخبر ما اتبعتش: " + m + ". نزّلت لك نسخة ملف علشان ما يضيعش."; toast("الخبر ما اتبعتش"); downloadArticle(); }
};
window.manualArticle = () => {
  const txt = ($("#w2text")?.value || "").trim(); if (!txt) { toast("الصق النص أولًا"); return; }
  const lines = txt.split(/\n+/).map(x => x.trim()).filter(Boolean), old = ART || {}, tab = $("#w2tab")?.value || "";
  ART = { id: old.id || ("a-" + Date.now().toString(36)), created: old.created || new Date().toISOString(), updated: new Date().toISOString(), status: old.status || "مسودة",
    mode: "own", srcType: $("#w2src")?.value, srcName: $("#w2name")?.value.trim() || "", link: $("#w2link")?.value.trim() || "", tab, input: txt, image: old.image || window._pendingImg || null, imageCredit: $("#w2credit")?.value.trim() || "",
    title: lines[0].slice(0, 160), subtitle: "", description: (lines[1] || lines[0]).slice(0, 200), points: lines.slice(1, 4).map(x => x.slice(0, 140)), body: lines.slice(1).join("\n\n") || lines[0], quote: "",
    section: tab ? tabName(tab) : "", tags: [], seo: { focus: "", meta_title: lines[0].slice(0, 60), slug: "", keywords: [] }, attribution: "", questions: [], webSources: [], storyId: old.storyId || null };
  window._pendingImg = null; ARTS.save(ART); $("#w2out").innerHTML = articleEditor(ART); history.replaceState(null, "", "#/write/a:" + ART.id); toast("اتحفظت — اضغط «نفّذ السوشيال»");
};
window.goSocial = () => { if (!ART) { toast("نفّذ المادة أولًا"); return; } ARTS.save(ART); location.hash = "#/social/" + ART.id; };

/* ---------- 2) نفّذ السوشيال ---------- */
const TEXT_OUTS = { fb_quick: ["بوست فيسبوك سريع", "جملة واحدة كاملة بأسلوب رويترز: مين عمل إيه لمين إمتى وفي أي سياق. بلا إيموجي."],
  fb_detail: ["بوست فيسبوك مفصّل", "سطر عنوان، ثم #كايرو_جلوب + هاشتاج للموضوع، ثم 3–4 فقرات قبل كل منها 🟠: الخبر ← الخلفية ← التفاصيل ← الخطوة الجاية. آخر سطر: المصدر."],
  fb_promo: ["بوست ترويجي", "«لا تفوّتوا …» ← سطر المصداقية ← الموضوع في جملة ← «الرابط في أول تعليق»."],
  fb_human: ["قصة إنسانية (عامية)", "بالعامية المصرية: «اللي في الصورة ده…» بالاسم واللقب ← «بس خلونا نتكلم عن…» ← «يعني…» ← فخر وتهنئة ← «وبالتوفيق والسداد دايمًا». فقط إن كانت المادة إنجازًا أو قصة إنسانية."],
  first: ["أول تعليق", "نص أول تعليق: جملة تدعو للقراءة + مكان الرابط {{LINK}}."],
  x: ["منشور X", "حتى 260 حرفًا، الخبر كاملًا في جملة + هاشتاجين، والمصدر."],
  ig: ["كابشن إنستجرام", "سطر خطّاف، ثم 3 أسطر قصيرة، ثم «الرابط في البايو»، ثم 5 هاشتاجات."],
  carousel: ["نصوص كاروسيل (6 شرائح)", "شريحة 1 غلاف بسؤال، ثم 4 شرائح كل واحدة فكرة واحدة (عنوان + سطرين)، ثم شريحة أخيرة: المصدر ورابط الموقع."],
  reel: ["سكريبت ريلز", "20–45 ثانية، جدول: الثانية | اللقطة | النص على الشاشة | التعليق. أول 3 ثوانٍ خطّاف. لقطات حقيقية فقط."] };
const SOC = { tpl: null, data: {}, imgs: [], acc: "orange", pos: .25, verify: { on: false, n: 0 }, live: { on: false, n: 1, time: "" } };
function verifyFromArticle(a) {
  if (!a) return { on: false, n: 0 }; if (a.srcType === "official") return { on: false, n: 1, label: "بيان رسمي" };
  const s = a.storyId && D.byId[a.storyId]; if (s) return { on: false, n: s.n_independent || 1 };
  return { on: false, n: a.webSources?.length ? Math.min(3, a.webSources.length) : 1 };
}
VIEWS.social = (arg) => {
  if (arg) ART = ARTS.all()[arg] || ART; if (!ART) { const id = store.get("cur_article", ""); ART = ARTS.all()[id] || null; }
  const list = Object.values(ARTS.all()).sort((x, y) => (y.updated || "").localeCompare(x.updated || "")).slice(0, 30);
  const groups = {}; Object.values(TPL).forEach(t => (groups[t.group] = groups[t.group] || []).push(t));
  return `<h1>نفّذ <em>السوشيال</em></h1><p class="sub">كل اللي ممكن يتعمل من الخبر: اختار الشكل ← المادة التحريرية تتكتب الأول ← تراجعها ← «نفّذ» يحوّلها تصميم كامل بهوية كايرو جلوب.</p>
  <div class="panel" style="border:1px solid #FF4D2E55"><h2 style="margin-top:0">كل أدوات التصميم والفيديو</h2><div class="cards" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">
   <a class="btn" style="display:block;padding:14px;text-align:right;line-height:1.7" href="#/editor"><b>محرر البنرات (فوتوشوب)</b><br><small>33 قالب: كل البنرات القديمة والجديدة + إنفوجراف (أعمدة/خط/دائرة) — سحب بالماوس، تكبير، حجم الخط بالرقم، الخلفية، كاروسيل</small></a>
   <a class="btn teal" style="display:block;padding:14px;text-align:right;line-height:1.7" href="#/visual" onclick="VIEW_STATE.visual.tab='studio'"><b>استوديو الفيديو</b><br><small>8 مقدمات، الاسم يطلع من اللوجو يمين/شمال، شريط المدينة وعاجل/متداول/خاص، المصدر، وقوالب حكاية مضيئة/تصريح صوتي/متداول</small></a>
   <a class="btn ghost" style="display:block;padding:14px;text-align:right;line-height:1.7" href="#/banner"><b>مصمم البنر الكلاسيكي</b><br><small>القوالب الأولى بعد تعديلاتك (تصريح، مواجهة، اقتباس، شرح…)</small></a>
  </div></div>
  <div class="panel"><div class="filters"><label>المادة <select onchange="location.hash='#/social/'+this.value"><option value="">— اختار —</option>${list.map(a => `<option value="${a.id}" ${ART?.id === a.id ? "selected" : ""}>${esc((a.title || "").slice(0, 70))}</option>`).join("")}</select></label>
  <a class="btn ghost" href="#/write">+ مادة جديدة</a></div>
  ${ART ? `<b style="font-size:18px">${esc(ART.title)}</b><div class="meta">${esc(ART.section || "")} · ${esc(ART.srcName || "")} · ${esc(ART.status || "")}</div>` : `<div class="warn">مفيش مادة مختارة — اكتب الخبر الأول من «اكتب المادة» ثم اضغط «نفّذ السوشيال».</div>`}</div>
  ${ART ? `<h2>اختار اللي عاوز تعمله</h2>
  ${Object.entries(groups).map(([g, ts]) => `<div class="sgrp"><b>${g}</b><div class="chips">${ts.map(t => `<button class="chip ${SOC.tpl === t.id ? "on" : ""}" onclick="pickTpl('${t.id}')">${esc(t.name)}</button>`).join("")}</div></div>`).join("")}
  <div class="sgrp"><b>كاروسيل وقصص متعددة الشرائح</b><div class="chips"><button class="chip" onclick="genCarousel('dark')">كاروسيل تحليل (غامق) — 6 شرائح</button><button class="chip" onclick="genCarousel('light')">كاروسيل شرح (فاتح) — 6 شرائح</button><a class="chip" href="#/editor/u30">كاروسيل «30 تحت الـ 30» (7 سلايدات — يفتح في المحرر)</a></div></div>
  <div class="sgrp"><b>نصوص المنصات</b><div class="chips">${Object.entries(TEXT_OUTS).map(([k, [n]]) => `<button class="chip" onclick="genText('${k}')">${n}</button>`).join("")}</div></div>
  <div class="sgrp"><b>القوالب الكلاسيكية</b><div class="chips"><button class="chip" onclick="toClassic()">افتح في مصمم البنر الكلاسيكي (القوالب الأولى)</button></div></div>
  <div id="sowork">${SOC.tpl ? socWork() : ""}</div><div id="sotext"></div>` : ""}`;
};
AFTER.social = () => { if (SOC.tpl) socAfter(); };
window.pickTpl = id => { colClose(); SOC.tpl = id; SOC.data = {}; SOC.verify = verifyFromArticle(ART); document.querySelectorAll(".chip").forEach(b => b.classList.toggle("on", b.getAttribute("onclick") === `pickTpl('${id}')`)); $("#sowork").innerHTML = socWork(); socAfter(); $("#sowork").scrollIntoView({ behavior: "smooth" }); };
function socWork() {
  const t = TPL[SOC.tpl], d = SOC.data;
  const field = k => { const [lb0, ty] = F[k], lbl = t.labels?.[k] || lb0, v = d[k] ?? (k === "obit" ? "وفاة" : undefined); return ty === "list" ? `<label class="fl">${lbl}<textarea data-f="${k}" style="min-height:120px" oninput="socEdit(this)">${esc((v || []).join("\n"))}</textarea></label>` : `<label class="fl">${lbl}<input data-f="${k}" value="${esc(v || "")}" oninput="socEdit(this)"></label>`; };
  return `<h2>${esc(t.name)} — ${t.size[0]}×${t.size[1]}</h2><div class="grid g2"><div class="panel">
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="sogen" onclick="genFields()">1) اكتب المادة التحريرية للقالب</button><button class="btn teal" onclick="drawSoc(true)">2) نفّذ البنر</button></div>
   <div class="note">الخطوة 1 بتكتب العنوان والعبارة الملوّنة والنقاط… من الخبر نفسه وبنفس القواعد. راجعها وعدّل براحتك قبل التنفيذ.</div>
   ${t.fields.map(field).join("")}
   ${t.multi ? `<label class="fl">ارفع الصور (اختار ${t.photos} مع بعض أو واحدة واحدة) <input type="file" accept="image/*" multiple onchange="socMulti(this)"></label>${[...Array(t.photos)].map((_, i) => { const p = (d._ph && d._ph[i]) || {}; return `<details class="panel" style="margin:6px 0"><summary><b>صورة ${i + 1}</b> — ${["فوق يمين", "فوق شمال", "تحت يمين", "تحت شمال"][i] || ""}</summary><label class="fl">غيّر الصورة <input type="file" accept="image/*" onchange="socImg(this,${i})"></label><label class="fl">تكبير <input type="range" min="100" max="300" value="${(p.z || 1) * 100}" oninput="socPh(${i},'z',this.value/100)"></label><label class="fl">يمين/شمال <input type="range" min="0" max="100" value="${(p.x == null ? .5 : p.x) * 100}" oninput="socPh(${i},'x',this.value/100)"></label><label class="fl">فوق/تحت <input type="range" min="0" max="100" value="${(p.y == null ? .3 : p.y) * 100}" oninput="socPh(${i},'y',this.value/100)"></label></details>`; }).join("")}` : t.photos ? [...Array(t.photos)].map((_, i) => `<label class="fl">${t.photos > 1 ? `صورة الطرف ${i ? "الثاني" : "الأول"}` : "الصورة"} (حقيقية ومرخّصة) <input type="file" accept="image/*" onchange="socImg(this,${i})"></label>`).join("") + `<label class="fl">موضع الصورة رأسيًا <input type="range" min="0" max="100" value="${SOC.pos * 100}" oninput="SOC.data._ph=null;SOC.pos=this.value/100;drawSoc()"></label>` : ""}
   <div class="filters"><label>لون الإشارة <select onchange="SOC.acc=this.value;drawSoc()">${Object.entries(CG_ACC).map(([k, v]) => `<option value="${k}" ${SOC.acc === k ? "selected" : ""}>${v[2]}</option>`).join("")}</select></label>
   <label><input type="checkbox" ${SOC.verify.on ? "checked" : ""} onchange="SOC.verify.on=this.checked;drawSoc()"> مقياس التحقق (${SOC.verify.label || SOC.verify.n + " مصادر"})</label>
   <label><input type="checkbox" ${SOC.live.on ? "checked" : ""} onchange="SOC.live.on=this.checked;drawSoc()"> ختم «الخبر الحي»</label>
   <input style="width:70px" type="number" min="1" value="${SOC.live.n}" oninput="SOC.live.n=+this.value;drawSoc()" title="رقم التحديث"><input style="width:90px" placeholder="14:20" value="${esc(SOC.live.time)}" oninput="SOC.live.time=this.value;drawSoc()" title="ساعة التحديث"></div>
   ${socCtl(t)}
   <button class="btn teal" onclick="drawSoc(true).then(()=>cgDownload($('#soc'),'cairo-globe-${SOC.tpl}-'+Date.now()+'.png'))">تحميل PNG</button>
  </div><div><canvas id="soc" style="width:100%;max-width:${t.size[0] > t.size[1] ? 640 : 460}px;border-radius:12px;background:#14151A"></canvas><div id="soccut">${cutPanel("soc")}</div></div></div>`;
}
const SOC_KEYS = { title: "العنوان / الاقتباس", name: "الاسم", role: "المنصب", date: "التاريخ", tag: "التصنيف", deck: "السطر الشارح", source: "المصدر", kicker: "السطر الصغير", quote: "الكلام", obit: "الكلمة" };
F.obit = ["الكلمة (وفاة / رحيل)", "text"];
const SOC_OPTS = {
  breaking: [["_curve", "لون المساحة", [["", "تيل (أخضر مائي)"], ["#14151A", "كحلي غامق"], ["#A99BFF", "لافندر"], ["#243456", "كحلي"]]]],
  paper: [["_bg", "لون الخلفية", [["", "كحلي غامق"], ["#F4F1EA", "ورقي فاتح"], ["#FF4D2E", "برتقالي"], ["#243456", "كحلي"]]]],
  vssplit: [["_nameColor", "لون مربع الاسم (للطرفين)", [["", "برتقالي"], ["#11A89B", "تيل"], ["#A99BFF", "لافندر"], ["#F4F1EA", "ورقي"]]]],
};
function socCtl(t) {
  const d = SOC.data, fs = d._fs || {}, keys = Object.keys(SOC_KEYS).filter(k => (k === "title" && t.id !== "obit") || k === "source" || t.fields.includes(k) || (k === "name" && t.fields.some(f => /^name/.test(f))));
  const sel = ([k, lbl, ops]) => `<label>${lbl} <select onchange="SOC.data['${k}']=this.value||undefined;drawSoc()">${ops.map(([v, n]) => `<option value="${v}" ${(d[k] || "") === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>`;
  return `<div class="panel" style="margin:10px 0;border:1px solid #11A89B66"><b>تعديل التصميم</b>
   <div class="note" style="margin:6px 0">دوس على أي كلام أو صورة على البنر نفسه: اسحبه تحرّكه، والعجلة أو الدايرة اللي في الركن تكبّره (وعلى الموبايل بصباعين). ولتغيير لون أي شريط أو كلمة: دوس عليه ضغطة واحدة، والألوان هتفتح فوقه.</div>
   <div class="grid g2" style="gap:6px 14px">${keys.map(k => `<label class="fl" style="margin:0">${SOC_KEYS[k]}: <b id="fsv-${k}">${fs[k] || 100}%</b><input type="range" min="50" max="180" value="${fs[k] || 100}" oninput="socFs('${k}',this.value)"></label>`).join("")}</div>
   ${t.photos && !t.multi ? `<div class="grid g2" style="gap:6px 14px;margin-top:6px"><label class="fl" style="margin:0">تكبير الصورة <input type="range" min="100" max="300" value="${Math.round((d._zoom || 1) * 100)}" oninput="SOC.data._ph=null;SOC.data._zoom=this.value/100;drawSoc()"></label>
     <label class="fl" style="margin:0">الصورة يمين/شمال <input type="range" min="0" max="100" value="${Math.round((d._px == null ? .5 : d._px) * 100)}" oninput="SOC.data._ph=null;SOC.data._px=this.value/100;drawSoc()"></label></div>` : ""}
   <div class="filters" style="margin-top:6px"><label>نوع الخط <select onchange="SOC.data._fam=this.value;cgFamLoad().then(drawSoc)">${Object.entries(CG_FAMS).map(([v, n]) => `<option value="${v}" ${(d._fam || "") === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>${(SOC_OPTS[t.id] || []).map(sel).join("")}
   ${t.id === "guest" ? `<label><input type="checkbox" ${d._soon ? "checked" : ""} onchange="SOC.data._soon=this.checked;drawSoc()"> «انتظرونا قريبًا»</label>` : ""}
   ${t.id === "reader" ? `<label><input type="checkbox" ${d._big ? "checked" : ""} onchange="SOC.data._big=this.checked;drawSoc()"> صورة كبيرة</label>` : ""}
   <button class="btn ghost" onclick="SOC.data._fs={};SOC.data._off={};SOC.data._ph=null;SOC.data._zoom=1;SOC.data._px=.5;$('#sowork').innerHTML=socWork();socAfter()">رجّع الأحجام والأماكن</button></div></div>`;
}
window.socFs = (k, v) => { SOC.data._fs = { ...(SOC.data._fs || {}), [k]: +v }; const e = $("#fsv-" + k); if (e) e.textContent = v + "%"; clearTimeout(window._soT); window._soT = setTimeout(drawSoc, 60); };
function socDrag() {
  const c = $("#soc"); if (!c) return;
  cgStage(c, () => [...cutTargets(SOC.cuts),
    ...CG_HIT.slice().sort((p, q) => p.w * p.h - q.w * q.h).map(h => ({ id: "t-" + h.k, box: [h.x, h.y, h.w, h.h], move(dx, dy) { const o = SOC.data._off = SOC.data._off || {}, v = o[h.k] || [0, 0]; o[h.k] = [v[0] + dx, v[1] + dy]; }, zoom(f) { const fs = SOC.data._fs = SOC.data._fs || {}; fs[h.k] = Math.max(40, Math.min(220, (fs[h.k] || 100) * f)); const e = $("#fsv-" + h.k); if (e) { e.textContent = Math.round(fs[h.k]) + "%"; const r = e.parentElement.querySelector("input"); if (r) r.value = fs[h.k]; } } })),
    ...CG_PHOTOS.slice().reverse().map(p => photoTarget("p-" + p.i, p.box, p.sl, () => ({ ...p.v, ...((SOC.data._ph || {})[p.i] || {}) }), v => { (SOC.data._ph = SOC.data._ph || {})[p.i] = v; }))], { draw: () => drawSoc(), tap: colTap, drag: colClose });
}
function socAfter() { socDrag(); cutPaint(); if (!SOC.imgs[0] && ART_IMG) SOC.imgs[0] = ART_IMG; else if (!SOC.imgs[0] && ART?.image) { const im = new Image(); im.onload = () => { SOC.imgs[0] = im; drawSoc(); }; im.src = ART.image; } if (!SOC.data.source && ART) SOC.data.source = ART.srcType === "own" ? "خاص — كايرو جلوب" : ART.srcName || ""; drawSoc(); }
window.socEdit = el => { const k = el.dataset.f; SOC.data[k] = F[k][1] === "list" ? el.value.split("\n").map(x => x.trim()).filter(Boolean) : el.value; clearTimeout(window._soT); window._soT = setTimeout(drawSoc, 150); };
window.socPh = (i, k, v) => { const p = SOC.data._ph = SOC.data._ph || {}; p[i] = { ...(p[i] || {}), [k]: v }; clearTimeout(window._soT); window._soT = setTimeout(drawSoc, 30); };
window.socMulti = async el => { const fs = [...el.files].slice(0, 4); if (fs.length === 1) { const i = [0, 1, 2, 3].find(k => !SOC.imgs[k]) ?? 0; SOC.imgs[i] = await cgLoadImage(fs[0]); } else for (let i = 0; i < fs.length; i++) SOC.imgs[i] = await cgLoadImage(fs[i]); drawSoc(); };
window.socImg = async (el, i) => { const f = el.files[0]; if (!f) return; SOC.imgs[i] = await cgLoadImage(f); drawSoc(); };
window.drawSoc = async () => {
  const c = $("#soc"); if (!c || !SOC.tpl) return; await cgFonts(); if (SOC.data._fam) await cgFamLoad(); const t = TPL[SOC.tpl]; c.width = t.size[0]; c.height = t.size[1];
  const x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); colDraw(x, t);
  const light = ["quad", "halfquote", "statement", "paper", "explain", "timeline", "vscols", "reelssplit"].includes(t.id);
  cgVerify(x, 64, t.size[1] === 1920 ? 330 : 140, SOC.verify, light ? "light" : "dark"); cgLive(x, t.size[0], t.size[1] === 1920 ? 390 : 196, SOC.live); cutDraw(x, SOC.cuts, null, t.mono); c._stage?.();
};
window.genFields = async () => {
  const t = TPL[SOC.tpl], b = $("#sogen"); b.disabled = true; b.textContent = "جارٍ الكتابة…";
  const spec = t.fields.map(k => `"${k}": ${F[k][1] === "list" ? "[…]" : "\"…\""}  // ${F[k][0]}`).join("\n");
  const prompt = `${CG_POLICY}\nاكتب المادة التحريرية لقالب «${t.name}» على السوشيال من الخبر التالي فقط. العنوان على التصميم من 8 إلى 14 كلمة، والعبارة الملوّنة كلمة إلى 4 كلمات موجودة حرفيًا في العنوان، والنقاط قصيرة (20 كلمة بحد أقصى). الاقتباسات حرفية. المصدر: ${ART.srcType === "official" ? "اسم الجهة الرسمية" : ART.srcType === "own" ? "خاص — كايرو جلوب" : "اسم الوكالة أو الموقع"}.
أعد JSON فقط بالمفاتيح:\n{${spec}}\n\n━━ الخبر ━━\nالعنوان: ${ART.title}\nالعنوان التفصيلي: ${ART.subtitle}\nالنقاط: ${ART.points.join(" | ")}\nالجملة المميزة: ${ART.quote}\nالمصدر: ${ART.srcName}\n${ART.body}`;
  try { const j = parseJSON(await gemini(prompt)); t.fields.forEach(k => { if (j[k] != null) SOC.data[k] = F[k][1] === "list" ? [].concat(j[k]).map(String) : String(j[k]); }); $("#sowork").innerHTML = socWork(); socAfter(); }
  catch (e) { toast("خطأ: " + e.message); b.disabled = false; b.textContent = "1) اكتب المادة التحريرية للقالب"; }
};
window.genText = async k => {
  const [n, rule] = TEXT_OUTS[k]; const box = $("#sotext"); box.innerHTML = `<h2>${n}</h2><div class="loading">جارٍ الكتابة…</div>`; box.scrollIntoView({ behavior: "smooth" });
  try { const t = await gemini(`${CG_POLICY}\nاكتب «${n}» من الخبر التالي فقط. ${rule}\nلا رابط داخل البوست. اكتب النص النهائي فقط.\n\n━━ الخبر ━━\n${ART.title}\n${ART.subtitle}\n${ART.body}\nالمصدر: ${ART.srcName}`);
    box.innerHTML = `<h2>${n}</h2><textarea id="sotx" style="min-height:260px">${esc(t.trim())}</textarea><div class="filters" style="margin-top:8px"><button class="btn" onclick="navigator.clipboard.writeText($('#sotx').value);toast('نُسخ')">نسخ</button></div>`; }
  catch (e) { box.innerHTML = `<div class="warn">خطأ: ${esc(e.message)}</div>`; }
};
window.toClassic = () => { store.set("banner_prefill", { h: ART?.title || "", src: ART?.srcName || "", sec: ART?.section || "" }); location.hash = "#/banner"; };
(() => { const old = AFTER.banner; AFTER.banner = (a) => { const p = store.get("banner_prefill", null); if (p) { $("#bh").value = p.h; $("#bsrc").value = p.src; $("#bsec").value = p.sec; store.set("banner_prefill", null); } old(a); }; })();

/* ---------- الإعدادات: رابط استقبال الأخبار في لوحة الموقع ---------- */
(() => { const old = VIEWS.settings; VIEWS.settings = () => old() + `<h2>الربط مع لوحة موقع كايرو جلوب</h2>
  <div class="note">زرار «أرسل للوحة كايرو جلوب» بيبعت الخبر كامل (بالصورة) لرابط استقبال في لوحة الموقع، بحالة «قيد المراجعة» — لا ينشر شيئًا. الرابط يجهّزه مهندس الموقع (التفاصيل في ملف HANDOFF.md). لحد ما يتجهز، الزرار بينزّل الخبر ملف JSON.</div>
  <div class="filters"><input id="sep" style="min-width:380px" placeholder="https://cairoglobe.com/api/newsroom/articles" value="${esc(store.get("site_endpoint", ""))}"><input type="password" id="skey" style="min-width:260px" placeholder="مفتاح الربط (من مهندس الموقع)" value="${esc(store.get("site_key", ""))}">
  <button class="btn" onclick="if($('#sep').value&&!/^https:\\/\\//.test($('#sep').value)){toast('الرابط لازم يبدأ بـ https');return;}store.set('site_endpoint',$('#sep').value.trim());store.set('site_key',$('#skey').value.trim());toast('حُفظ')">حفظ</button></div>`; })();

/* ---------- الكاروسيل كامل: المادة التحريرية ثم الشرائح ---------- */
window.CAR = []; var CAR = window.CAR;
window.genCarousel = async (tone) => {
  const box = $("#sotext"); box.innerHTML = `<h2>الكاروسيل</h2><div class="loading">جارٍ كتابة الشرائح…</div>`; box.scrollIntoView({ behavior: "smooth" });
  try { const j = parseJSON(await gemini(`${CG_POLICY}\nحوّل الخبر التالي لكاروسيل من 6 شرائح. الشريحة 1 غلاف بسؤال أو عنوان جذاب بلا إثارة، والشرائح 2-5 كل واحدة فكرة واحدة من الخبر فقط (عنوان قصير + سطرين)، والشريحة 6: الخلاصة + «التفاصيل على cairoglobe.com». أعد JSON فقط: {"slides":[{"title":"…","body":"…"}]}\n\n━━ الخبر ━━\n${ART.title}\n${ART.body}\nالمصدر: ${ART.srcName}`));
    const acc = tone === "light" ? CG.lavD : CG.lav, n = (j.slides || []).length;
    window.CAR = CAR = (j.slides || []).map((s, i) => ({ kicker: i === 0 ? (tone === "light" ? "شرح" : "تحليل") : "", count: `${i + 1}/${n}`, title: s.title || "", body: (s.body || "") + (i === 0 ? "\n\nاسحب ←" : ""), accent: i === 0 ? CG.lav : acc, light: tone === "light" && i > 0, source: i === n - 1 ? (ART.srcName || "") : "", photo: i === 0 ? (SOC.imgs[0] || ART_IMG || null) : undefined }));
    box.innerHTML = `<h2>الكاروسيل — راجع النصوص وعدّل</h2><div id="cared">${CAR.map((s, i) => `<div class="row" style="flex-wrap:wrap"><b>${i + 1}</b><input value="${esc(s.title)}" style="flex:1;min-width:240px" oninput="CAR[${i}].title=this.value;drawCar()"><textarea style="flex:2;min-width:260px;min-height:60px" oninput="CAR[${i}].body=this.value;drawCar()">${esc(s.body)}</textarea>${slideCtl("CAR", i, "drawCarEd")}</div>`).join("")}</div>
    <div id="carbox" class="slides"></div><div class="filters" style="margin-top:8px"><label>صورة واحدة لكل الشرائح <input type="file" accept="image/*" onchange="slidesAllImg('CAR',this,'drawCarEd')"></label><button class="btn teal" onclick="[...document.querySelectorAll('#carbox canvas')].forEach((c,i)=>setTimeout(()=>cgDownload(c,'cairo-globe-carousel-'+(i+1)+'.png'),i*400))">تحميل كل الشرائح PNG</button></div>`;
    await cgFonts(); drawCar(); } catch (e) { box.innerHTML = `<div class="warn">خطأ: ${esc(e.message)}</div>`; }
};
window.drawCarEd = () => { const e = $("#cared"); if (e) e.innerHTML = CAR.map((s, i) => `<div class="row" style="flex-wrap:wrap"><b>${i + 1}</b><input value="${esc(s.title)}" style="flex:1;min-width:240px" oninput="CAR[${i}].title=this.value;drawCar()"><textarea style="flex:2;min-width:260px;min-height:60px" oninput="CAR[${i}].body=this.value;drawCar()">${esc(s.body)}</textarea>${slideCtl("CAR", i, "drawCarEd")}</div>`).join(""); drawCar(); };
window.drawCar = () => { const b = $("#carbox"); if (!b) return; b.innerHTML = CAR.map((_, i) => `<canvas data-i="${i}" style="width:220px;border-radius:10px"></canvas>`).join(""); b.querySelectorAll("canvas").forEach(cv => { cv.width = 1080; cv.height = 1350; cgSlide(cv.getContext("2d"), CAR[+cv.dataset.i]); }); };
