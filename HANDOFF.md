# CAIRO GLOBE Newsroom — ملف التسليم للمهندس

هذا المجلد هو النسخة الكاملة من غرفة الأخبار، بكل التعديلات حتى 18 ديسمبر 2026.
المستودع الحي: https://github.com/cairoglobe/cairo-globe-newsroom
اللوحة: https://cairoglobe.github.io/cairo-globe-newsroom/

> قد يختلف مجلد `archive/` في المستودع عن هذه النسخة، لأن البوت يضيف إليه الأرشيف اليومي تلقائيًا. الكود نفسه هنا هو الأحدث.

## المعمارية باختصار

- **لا خادم ولا قاعدة بيانات.** GitHub Actions يشغّل `collector/collect.py` كل 30 دقيقة (`.github/workflows/newsroom.yml`)، فيكتب ملفات JSON في `site/data`، ثم ينشر `docs/` + البيانات على GitHub Pages.
- **الواجهة** في `docs/` مكتوبة بـ JavaScript خام (لا build step) في ملف `app.js`، ومكتباتها في `docs/vendor`: d3، وtopojson، وmarked.
- **حالة الجامع بين التشغيلات** (آخر 72 ساعة من المواد، ومؤشرات التدوير) تُحفظ في `actions/cache` ضمن مجلد `state/`، ولا تُحفظ في المستودع.
- **الأرشيف** (الأيام، والإيجازات، والاستوديو) يُحفظ في `archive/` ويُكمَّت تلقائيًا.
- **الذكاء الاصطناعي:** Gemini API.
  - في الجامع: الإيجاز الصباحي والاستوديو، بالمفتاح `GEMINI_API_KEY` في GitHub Secrets.
  - في المتصفح: الترجمة، و«اكتب المادة»، والتحقق عبر `google_search` grounding، واستخراج الكيانات، والمفتاح محفوظ في localStorage.
- **بيانات المستخدم** (المسودات، والتصحيحات، والتبويبات، والمنشور، والمفتاح) كلها في localStorage بالبادئة `cg_`، ولا مزامنة بين الأجهزة.

## مسار الجمع (collect.py → main)

1. **خلاصات RSS مباشرة** (`sources.json → rss`): متوازية بـ 16 خيطًا، ومهلة الطلب 15 ثانية.
2. **Google News RSS** (`google_news_topics` وهي بحث موضوعي لكل تبويب، و`google_news` وهي مجموعات مواقع عبر `site:`، و`google_news_editions` وهي إصدار كل دولة).
   - **تنبيه:** Google News يرد 503/429 على خوادم GitHub. لذلك يوجد قاطع دائرة يوقفه بعد 3 رفضات متتالية.
3. **GDELT DOC API:**
   - مجموعات مصر عبر `domain:` في كل تشغيل.
   - تدوير على بقية المجموعات والموضوعات (حقل `gdelt` في كل موضوع) واللغات، ثم تدوير على كل الدول.
   - حدود: 32 طلبًا، و7 دقائق، وإيقاف بعد 5 رفضات متتالية.
   - GDELT يرد 429 أحيانًا لأن عناوين IP لخوادم GitHub مشتركة.
4. **ترندات** Wikipedia وGoogle Trends، **وأحداث** من Launch Library 2 وNager.Date و`manual_events.json`.
5. **تحليل كل مادة:**
   - الدول عبر `countries_in`.
   - المجال عبر `categorize`، وهو مطابقة كلمات مفتاحية بسيطة.
6. **التجميع والتقييم:**
   - `build_clusters` يجمع المواد داخل اللغة الواحدة فقط.
   - `score_cluster` يحسب الأهمية من 100 ومؤشر الثقة.
7. **`assign_tabs`** يحدد تبويبات Cairo Globe:
   - التبويب الرئيسي والتبويبات الثانوية: مصر، العالم، سياسة، اقتصاد، علوم، ثقافة، رياضة.
   - منطقة العالم بست مناطق على طريقة رويترز.
   - الأقسام الفرعية للعلوم: ريادة الأعمال والجامعات.
8. **الإيجاز الصباحي:** أول تشغيل بعد 6:45 بتوقيت القاهرة، بحد أقصى 3 قصص لكل تبويب.
9. **`content_studio`:**
   - يتحدّث مع كل تشغيل: مصر في عيون العالم، وعرب ومصريون في الخارج، ورقم اليوم.
   - مرة واحدة يوميًا: في مثل هذا اليوم (Wikipedia) ومخرجات Gemini.

**المخرجات** في `site/data`: `stories.json`، و`trends.json`، و`events.json`، و`country_index.json`، و`health.json`، و`briefing.json`، و`studio.json`، و`archive_index.json`.

## شاشات الواجهة (app.js → VIEWS)

| الشاشة | ما تفعله |
|---|---|
| `top` | غرفة الأخبار: التقسيمة، والتبويبات، ونقل التصنيف، والترجمة |
| `briefing` | الإيجاز الصباحي |
| `studio` | استوديو المحتوى |
| `write` | قالب Cairo Globe التحريري، ويشمل وضع التحقق |
| `banner` | مصمم البنر على Canvas، مع تحميل PNG |
| `published` | سجل المواد المنشورة، ومنه يُصدَّر `published.json` |
| `map` و`country/XX` | الخريطة وصفحات الدول |
| `desk` و`publish` | GENERATE CAIRO GLOBE STORY، ونسخ المنصات |
| `settings` و`health` | الإعدادات وصحة المصادر |

خريطة الجمهور في `docs/public-map.html`، وتقرأ `data/published.json` فقط.

## مشاكل معروفة ومقترحات للمهندس

1. **حجب Google News لخوادم GitHub:** الأفضل تشغيل الجامع على خادم صغير، أو استخدام self-hosted runner، أو استبدال المجموعات بخلاصات RSS مباشرة بعد اختبار كل رابط.
2. **قيود GDELT (429):** المقترح جدولة الطلبات أو تخزينها عبر خادم وسيط.
3. **التصنيف بكلمات مفتاحية:** دقته محدودة، والأفضل تصنيف عبر نموذج لغوي على دفعات.
4. **لا دمج بين اللغات:** الخبر نفسه بالعربية والإنجليزية يظهر قصتين.
5. **غير منفّذ ويحتاج backend** (والمقترح Supabase):
   - تسجيل الدخول وتعدد المستخدمين بالصلاحيات (رئيس تحرير، ومحرر، ومراسل).
   - مزامنة المسودات بين الأجهزة.
   - ربط «معتمد» بنظام إدارة محتوى الموقع، ونشره مسودةً في التبويب الصحيح.
   - تحديث `published.json` تلقائيًا.
6. **حماية اللوحة:** رابط GitHub Pages عام. المسودات والمفتاح محليان، لكن البيانات المجمّعة متاحة لمن يعرف الرابط.
7. **مدة التشغيل:** يجب أن تبقى أقل من 25 دقيقة، وهي `timeout-minutes` في ملف الـ workflow. المعدّل الحالي المستهدف أقل من 10 دقائق.

## قواعد المشروع (لا تُكسر)

- لا بيانات وهمية.
- كل خبر له رابط مصدر حقيقي.
- لا نشر تلقائي.
- لا مفاتيح أو كلمات مرور داخل الكود.
- الجمع بطرق قانونية فقط: RSS، وواجهات APIs الرسمية، والبحث.
- هوية Cairo Globe:
  - خط Cairo.
  - الألوان: #14151A و#F4F1EA و#FF4D2E و#11A89B و#A99BFF.

## التشغيل المحلي

```bash
pip install -r collector/requirements.txt
mkdir -p site && cp -r docs/* site/
GEMINI_API_KEY=... python collector/collect.py --out site/data --state state --archive archive
cd site && python -m http.server 8000   # ثم افتح http://localhost:8000
```

## الاستوديو الجديد (ديسمبر 2026) — ملفات منفصلة بعد app.js
| الملف | المحتوى |
| --- | --- |
| `docs/cg-render.js` | محرك رسم Canvas لكل قوالب الهوية (`TPL`)، والشعار `cgLogo/cgMark`، والتذييل الثابت `cgFooter` (المصدر + cairoglobe.com + الشعار + الشريط)، و«مقياس التحقق» `cgVerify`، وختم «الخبر الحي» `cgLive`. |
| `docs/cg-studio.js` | `#/write` اكتب المادة (تحرير فقط، SEO، معاينة بشكل صفحة الخبر، إرسال للوحة الموقع) + `#/social` نفّذ السوشيال. الشاشة القديمة محفوظة على `#/write-all`، ومصمم البنر الكلاسيكي على `#/banner`. |
| `docs/cg-visual.js` | `#/visual` المحتوى المرئي: جرافيك القناة المتحرك (`MOT`) ومحرر الفيديو بالهوية؛ التصدير WebM عبر `MediaRecorder` داخل المتصفح. |
| `docs/cg-special.js` | `#/special` خاص كايرو جلوب: على بُعد (المسافة من القاهرة من مركز الدولة في `countries-110m.json`، وفرق الساعة من جدول `TZ`)، في نفس اللحظة، ارجع للأصل، الخبر الحي، 3 عدسات، نوّر بلدك، مقياس التحقق. |

### عقد الربط مع لوحة موقع كايرو جلوب (مطلوب من مهندس الموقع)
زر «أرسل للوحة كايرو جلوب» يرسل `POST` بصيغة JSON إلى الرابط المحفوظ في Settings، مع `Authorization: Bearer <المفتاح>` إن وُجد. المطلوب من الموقع:
1. Endpoint على HTTPS (مثال `https://cairoglobe.com/api/newsroom/articles`) يقبل الطلب ويرد `2xx`.
2. يسمح بـ CORS من `https://cairoglobe.github.io` (Access-Control-Allow-Origin + Allow-Headers: Content-Type, Authorization + OPTIONS).
3. يحفظ المادة **بحالة «قيد المراجعة» ولا ينشرها** أبدًا تلقائيًا.
4. إن وُجد `image.data_url` (JPEG base64) يحفظ الصورة في مكتبة الوسائط ويستبدل `{{IMAGE_URL}}` في `html` برابطها.
5. يتحقق من المفتاح، ويحدد حجم الطلب (مثلًا 5MB).
الحقول: `title, subtitle, description, points[3], body (فقرات بسطر فارغ، و«## » عنوان فرعي), pull_quote, section, tags[], seo{focus, meta_title, slug, keywords[]}, attribution, source_type, source_name, source_url, image{data_url, credit, alt, add_to_library}, html, status:"pending_review", created_at, updated_at`.
لو الموقع على دومين غير cairoglobe.com: أضفه إلى `connect-src` في وسم CSP داخل `docs/index.html`.

### ملاحظات
- كل نصوص Gemini ترجع JSON ويُعرض للمحرر قبل أي استخدام؛ لا شيء يُنشر تلقائيًا.
- «نوّر بلدك» يحتاج أرقام زيارات حقيقية حسب البلد (Cloudflare Web Analytics أو GA4) — حاليًا تُلصق يدويًا.
- تصدير الفيديو يعمل في Chrome/Edge على الكمبيوتر. MP4 غير مضمون في المتصفح؛ الـ WebM يُفتح في CapCut.

## إضافات 26 ديسمبر 2026
- `docs/cg-editor.js`: «محرر كايرو جلوب»، محرر بقواعد من غير Gemini (`edCompose`)، نصوص السوشيال (`edSocial`)، خانات القوالب (`edFields`)، وموضوعات جوجل (`edTopics`). أسلوب الموقع في Settings (`cg_house_style`).
- `docs/cg-cut.js` + `docs/cg-cut-worker.js`: تفريغ الصور جوه المتصفح (IS-Net عبر onnxruntime-web في `docs/vendor`)، و`cgStage` للتحكم بالماوس في السوشيال والفيديو.
- `docs/cg-render.js`: قوالب `quad` و`ribbon` و`halfquote`.
- `docs/app.js`: `gemPost` مسار واحد لكل طلبات Gemini، و`refreshNews` لزر التحديث.
- `collector/collect.py`: `entry_dt` لتاريخ المواد، `front_pages` لصدارة الدول، `top_ten` لأهم 10 كل تشغيل.
- `.github/workflows/newsroom.yml`: كل تشغيل ناجح يطلب اللي بعده (دورة 10 دقائق تقريبًا)، والأرشيف ما يوقفش النشر.
- `docs/cg-color.js`: تغيير ألوان البنرات بضغطة على العنصر في «نفّذ السوشيال» (بيشتغل مع كل القوالب).
- قالب `obit` في `docs/cg-render.js`: بنر وفاة أبيض وأسود (`mono: true` بيحوّل الصورة والصور المفرّغة).
- أماكن الهوية الثابتة لبنرات الأخبار في `CG_POS` و`cgBase` داخل `docs/cg-render.js`: اللوجو فوق شمال، المصدر تحت يمين، www.cairoglobe.com تحت شمال.

## إضافات 27 ديسمبر 2026
- `docs/cg-addnews.js`: `#/addnews` «أضف خبرك»: خبر مكتوب بره الداشبورد يتضاف بتفاصيله وصورته ويتبعت للوحة الموقع زي ما هو (من غير Gemini). بيستخدم نفس مخزن المواد `ARTS` (علامة `added: true`) ونفس رابط الاستقبال والمفتاح في Settings.
- `postArticle(a)` في `docs/cg-studio.js`: دالة الإرسال المشتركة بين «اكتب المادة» و«أضف خبرك». شكل البيانات المرسلة لم يتغير.
- `docs/cg-stamp.js` + `docs/stamp-*.png`: أختام «انفراد» و«خاص» البرتقالي (مليان ومفرّغ) في «نفّذ السوشيال» واستوديو الفيديو ومصمم البنر الكلاسيكي، وزرار «＋ ختم» (`addStamp`) في محرر البنرات. الختم طبقة ضمن `cuts` بمصدر يبدأ بـ `stamp-`، وبيتشال لوحده لما المادة تتغير.
