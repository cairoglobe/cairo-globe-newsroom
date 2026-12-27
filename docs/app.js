/* CAIRO GLOBE — لوحة غرفة الأخبار
   تقرأ ملفات data/*.json التي يكتبها محرك الجمع كل 10 دقائق تقريبًا. لا توجد أي بيانات مدمجة أو وهمية. */
"use strict";
const D = { videos: null, studio: null, stories: [], byId: {}, trends: null, events: [], countries: [], cby: {}, cidx: {}, health: null, brief: null, archive: { days: [], briefings: [] } };
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || "") ? esc(u) : "#";
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("cg_" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("cg_" + k, JSON.stringify(v)); } catch { toast("تعذّر الحفظ في المتصفح"); } }
};
const CAT = { conflicts: "صراعات وأزمات", politics: "سياسة ودبلوماسية", economy: "اقتصاد وأعمال", science: "علوم وتكنولوجيا", humanitarian: "أزمات إنسانية", culture: "ثقافة وفنون", sports: "رياضة", environment: "بيئة ومناخ", general: "عام" };
const LAB = { breaking: ["عاجل الآن", "o"], rising: ["يتصاعد بسرعة", "o"], most_shared: ["الأكثر تداولًا", "t"], arab_impact: ["تأثير عربي", "l"], strategic: ["أهمية استراتيجية", "t"], watch: ["تستحق المتابعة", ""], achievement: ["إنجاز/اكتشاف", "l"] };
const TRUST = { high: "ثقة مرتفعة", medium: "ثقة متوسطة", low: "تحتاج تأكيدًا" };
const CONT = { africa: "أفريقيا", middle_east: "الشرق الأوسط", europe: "أوروبا", asia: "آسيا", americas: "الأمريكتان", oceania: "أوقيانوسيا", other: "أخرى" };
const LANG = { ar: "العربية", en: "الإنجليزية", fr: "الفرنسية", es: "الإسبانية", ru: "الروسية", zh: "الصينية", pt: "البرتغالية", tr: "التركية", fa: "الفارسية", de: "الألمانية", hi: "الهندية", it: "الإيطالية", ja: "اليابانية", ko: "الكورية", id: "الإندونيسية", sw: "السواحيلية", ur: "الأردية", he: "العبرية" };

// روابط نص الذكاء الاصطناعي: نسمح فقط بـ http/https ونفتحها في نافذة منفصلة (حماية من حقن الروابط عبر عناوين الأخبار)
const safeMd = html => html.replace(/<a\s+href="([^"]*)"/gi, (m, u) => /^https?:\/\//i.test(u.replace(/&amp;/g, "&")) ? `<a target="_blank" rel="noopener noreferrer" href="${u}"` : `<a href="#"`).replace(/<img\b[^>]*>/gi, "");
const fmtAgo = iso => { if (!iso) return ""; const m = (Date.now() - new Date(iso)) / 6e4; if (m < 1) return "الآن"; if (m < 60) return `قبل ${Math.round(m)} دقيقة`; if (m < 1440) return `قبل ${Math.round(m / 60)} ساعة`; return `قبل ${Math.round(m / 1440)} يوم`; };
const fmtDate = (iso, time = true) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return esc(iso); return d.toLocaleString("ar-EG", { timeZone: "Africa/Cairo", weekday: "short", day: "numeric", month: "short", ...(time && iso.length > 10 ? { hour: "2-digit", minute: "2-digit" } : {}) }); };
const cName = code => D.cby[code]?.ar || code || "";
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, 2600); }

async function load(path, fresh) { const r = await fetch(path + "?v=" + (fresh ? Date.now() : Math.floor(Date.now() / 6e4))); if (!r.ok) throw new Error(path + " " + r.status); return r.json(); }
// التحديث: زر يدوي + فحص تلقائي كل دقيقتين طول ما اللوحة مفتوحة
const busyView = () => { const v = location.hash.slice(2).split("/")[0] || defaultView(), f = document.activeElement; return !["top", "dashboard", "world", "breaking", "trends", "studio", "briefing", "missed", "health", ...Object.keys(VIEWS_FILTER)].includes(v) || !$("#drawer").hidden || (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)); };
function statusLine() {
  const el = $("#status"); if (!el) return; const old = D.generated && Date.now() - new Date(D.generated) > 45 * 6e4;
  $("#stText").innerHTML = D.generated ? `<span class="${old ? "bad" : ""}">آخر تحديث: ${fmtAgo(D.generated)}</span><span class="cnt"> · ${D.stories.length} قصة</span>` : `<span class="bad">لا توجد بيانات بعد</span>`;
}
async function refreshNews(manual) {
  if (refreshNews.busy) return; refreshNews.busy = true; const b = $("#refreshBtn"); if (manual) { b.disabled = true; b.textContent = "بيحدّث…"; }
  try {
    const r = await fetch("data/stories.json?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status);
    const j = await r.json();
    if (j.generated_at && j.generated_at !== D.generated) {
      const had = new Set(Object.keys(D.byId)), fresh = j.stories.filter(s => !had.has(s.id)).length, y = window.scrollY, quietOnly = busyView();
      await loadData(true); renderNav(); statusLine(); checkAlerts();
      if (manual ? !quietOnly || !D.generated : !quietOnly) { route(); if (!manual) window.scrollTo(0, y); }
      toast(fresh ? `نزل ${fresh} خبر جديد` : "الأخبار اتحدّثت"); refreshNews.wait = 0;
    } else if (manual) {
      const m = Math.round((Date.now() - new Date(D.generated)) / 6e4);
      toast(`معاك آخر نسخة (من ${m < 1 ? "أقل من دقيقة" : m + " دقيقة"}). أول ما الجمع الجاي يخلص هتنزل لوحدها`); refreshNews.wait = Date.now() + 15 * 6e4;
    }
  } catch (e) { if (manual) toast("ما قدرتش أحدّث: اتأكد من الإنترنت وجرّب تاني"); }
  refreshNews.busy = false; if (manual) { b.disabled = false; b.textContent = "تحديث"; } statusLine();
}
window.refreshNews = refreshNews;
setInterval(() => { if (!document.hidden && (D.generated || refreshNews.wait)) { statusLine(); const every = refreshNews.wait > Date.now() ? 3e4 : 12e4; if (Date.now() - (refreshNews.last || 0) >= every) { refreshNews.last = Date.now(); refreshNews(false); } } }, 15e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden && D.generated) { refreshNews.last = Date.now(); refreshNews(false); } });
async function boot() {
  await loadData(); statusLine(); refreshNews.last = Date.now();
  renderNav(); route(); checkAlerts();
}
async function loadData(fresh) {
  const res = await Promise.allSettled(["data/stories.json", "data/trends.json", "data/events.json", "data/countries.json", "data/countries_index.json", "data/health.json", "data/briefing.json", "data/archive_index.json", "data/studio.json", "data/videos.json"].map(p => load(p, fresh)));
  const v = i => res[i].status === "fulfilled" ? res[i].value : null;
  if (fresh && !v(0)) throw new Error("stories");
  D.stories = v(0)?.stories || []; D.generated = v(0)?.generated_at; D.byId = {};
  D.stories.forEach(s => D.byId[s.id] = s);
  D.trends = v(1); D.events = v(2)?.events || []; D.countries = v(3) || [];
  D.countries.forEach(c => D.cby[c.code] = c); D.cidx = v(4)?.countries || {}; D.health = v(5); D.brief = v(6);
  D.archive = v(7) || D.archive; D.archive.studio = D.archive.studio || []; D.studio = v(8); D.videos = v(9);
}

/* ------------------------------------------------------------ التنقل */
const NAV = [
  ["grp", "الأهم"], ["top", "غرفة الأخبار (التقسيمة)"], ["briefing", "EDITOR'S MORNING BRIEFING"], ["studio", "استوديو المحتوى"], ["videos", "الفيديوهات الأكثر انتشارًا"],
  ["grp", "الإنتاج"], ["write", "اكتب المادة"], ["banner", "مصمم البنر"], ["editor", "محرر البنرات (فوتوشوب)"], ["published", "المنشور على الموقع"],
  ["grp", "اليوم"], ["dashboard", "لوحة التحكم"],
  ["grp", "الرصد"], ["world", "World News"], ["breaking", "Breaking News"], ["trends", "Global Trends"], ["next", "What's Next"], ["events", "Future Events"], ["map", "خريطة العالم والدول"],
  ["grp", "الأقسام"], ["achievements", "Human Achievements"], ["politics", "Politics & Diplomacy"], ["conflicts", "Conflicts & Crises"], ["economy", "Economy & Business"], ["science", "Science & Technology"], ["culture", "Culture & Arts"], ["sports", "Sports"], ["arab", "Arab World"],
  ["grp", "غرفة التحرير"], ["finder", "Story Finder"], ["factcheck", "Fact Checking"], ["media", "Media Library"], ["desk", "Editorial Desk"], ["publish", "Publishing Center"], ["saved", "Saved Stories"], ["archive", "الأرشيف"],
  ["grp", "النظام"], ["health", "صحة المصادر"], ["settings", "Settings"]
];
function countFor(k) {
  const f = VIEWS_FILTER[k]; if (f) return D.stories.filter(f).length;
  if (k === "saved") return store.get("saved", []).length; if (k === "events" || k === "next") return D.events.filter(e => new Date(e.start) - Date.now() < 7 * 864e5).length;
  return "";
}
function renderNav() {
  const cur = location.hash.slice(2).split("/")[0] || defaultView();
  $("#side").innerHTML = NAV.map(([k, t]) => k === "grp" ? `<div class="grp">${t}</div>` : k[0] === "@" ? `<a href="${k.slice(1)}" target="_blank">${t} ↗</a>` : `<a href="#/${k}" class="${k === cur ? "on" : ""}">${t}<span class="n">${countFor(k) || ""}</span></a>`).join("");
}
const defaultView = () => "top";
window.addEventListener("hashchange", () => { renderNav(); route(); $("#side").classList.remove("open"); });
$("#menuBtn").onclick = () => $("#side").classList.toggle("open");
$("#q").addEventListener("input", e => { const q = e.target.value.trim(); if (q.length > 1) { location.hash = "#/world"; setTimeout(() => { VIEW_STATE.world.q = q; route(); }, 0); } });

const VIEWS_FILTER = {
  breaking: s => s.labels.includes("breaking"), achievements: s => s.labels.includes("achievement"),
  politics: s => s.categories[0] === "politics", conflicts: s => s.categories.includes("conflicts") || s.categories[0] === "humanitarian",
  economy: s => s.categories[0] === "economy", science: s => s.categories[0] === "science", culture: s => s.categories[0] === "culture",
  sports: s => s.categories[0] === "sports", arab: s => s.labels.includes("arab_impact")
};
const VIEW_STATE = { world: { tab: "all", sort: "score", cont: "", country: "", cat: "", q: "" } };
function route() {
  const [v, arg] = location.hash.slice(2).split("/");
  const view = v || defaultView(); window.scrollTo(0, 0); resetTabCache();
  const m = $("#main");
  if (!D.generated && !["settings", "health", "addnews", "write", "write-all", "banner", "editor", "published", "social", "visual", "special", "live"].includes(view)) { m.innerHTML = noData(); return; }
  const fn = VIEWS[view] || (VIEWS_FILTER[view] ? () => sectionView(view) : VIEWS.dashboard);
  m.innerHTML = fn(arg) || ""; (AFTER[view] || (() => { }))(arg);
}
const noData = () => `<h1>CAIRO <em>GLOBE</em> — غرفة الأخبار</h1><div class="warn">لم يكتمل أول تشغيل لمحرك جمع الأخبار بعد. بعد تفعيل GitHub Actions سيظهر أول تحديث خلال دقائق (راجع خطوات دليل التركيب). إذا استمرت هذه الرسالة، افتح «صحة المصادر» أو تبويب Actions في GitHub.</div>`;

/* ------------------------------------------------------------ مكونات */
function card(s, i) {
  if (!s) return "";
  const a = s.articles[0] || {};
  const tTitle = s.title_ar && s.title_ar !== s.title ? `${esc(s.title_ar)}<span class="orig">${esc(s.title)}</span>` : esc(s.title);
  return `<article class="card">${i != null ? `<div class="rank">${i + 1}</div>` : ""}
  <div class="body"><h3 onclick="openStory('${s.id}')">${tTitle}</h3>
  ${s.summary ? `<p>${esc(s.summary.slice(0, 220))}</p>` : ""}
  <div class="meta">${s.labels.map(l => LAB[l] ? `<span class="tag ${LAB[l][1]}">${LAB[l][0]}</span>` : "").join("")}
   <span class="tag">${CAT[s.categories[0]] || ""}</span>
   <span class="trust-${s.trust}">● ${TRUST[s.trust]}</span>
   <span>${s.countries.slice(0, 3).map(cName).join("، ")}</span>
   <span>· ${fmtAgo(s.last_seen)}</span><span>· مستقلة: ${s.n_independent} / مواقع: ${s.n_domains}</span>
   <span>· <a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.source)}</a></span>
   <span>· أهمية ${Math.round(s.score)}</span></div>
  <ul class="why">${s.why.slice(0, 2).map(w => `<li>${esc(w)}</li>`).join("")}${s.why_arab ? `<li>${esc(s.why_arab)}</li>` : ""}</ul>
  </div>${s.image ? `<img loading="lazy" src="${safeUrl(s.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</article>`;
}
const cards = (arr, ranked) => arr.length ? `<div class="list">${arr.map((s, i) => card(s, ranked ? i : null)).join("")}</div>` : `<div class="empty">لا توجد قصص في هذا التصنيف حاليًا.</div>`;
function eventRow(e) {
  const st = { confirmed: '<span class="tag t">مؤكد</span>', tentative: '<span class="tag">مبدئي</span>', expected: '<span class="tag o">متوقع — غير مؤكد</span>' }[e.status] || "";
  return `<div class="row"><div class="when">${fmtDate(e.start)}</div><div style="flex:1"><b>${esc(e.title_ar || e.title)}</b> ${st}
  <div class="meta">${e.country ? cName(e.country) : ""} ${e.city ? "· " + esc(typeof e.city === "string" ? e.city : "") : ""} ${e.status_note ? "· " + esc(e.status_note) : ""}
  ${(e.sources || []).map(s => `· <a href="${safeUrl(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(" ")}</div>
  ${e.importance ? `<div style="font-size:13px">${esc(e.importance)}</div>` : ""}</div></div>`;
}
const within = (e, h) => { const t = new Date(e.start) - Date.now(); return t > -6 * 36e5 && t <= h * 36e5; };

/* ------------------------------------------------------------ الشاشات */
const VIEWS = {};
const AFTER = {};

VIEWS.briefing = (date) => {
  const b = date ? null : D.brief;
  if (date) { load(`data/archive/briefings/${date}.json`).then(x => { $("#main").innerHTML = briefHTML(x); }).catch(() => $("#main").innerHTML = `<div class="empty">لا يوجد إيجاز لهذا اليوم.</div>`); return `<div class="loading">جارٍ التحميل…</div>`; }
  if (!b) return `<h1>EDITOR'S MORNING <em>BRIEFING</em></h1><div class="empty">يُكتب الإيجاز تلقائيًا كل يوم الساعة 6:45 صباحًا بتوقيت القاهرة (أول تشغيل بعدها)، بشرط وجود 5 قصص على الأقل لها مصدران مستقلان. لم يُكتب إيجاز بعد.</div>`;
  return briefHTML(b, true);
};
function briefHTML(b, live) {
  const lv = live && b.live?.stories?.length ? b.live : null, top = lv ? lv.stories : b.stories, n24 = lv ? lv.next_24h : b.next_24h;
  const pastList = D.archive.briefings.slice(-14).reverse().map(d => `<a href="#/briefing/${d}">${d}</a>`).join(" · ");
  return `<h1>EDITOR'S MORNING <em>BRIEFING</em></h1><p class="sub">${lv ? `أهم 10 قصص بتتحدّث مع كل جمع أخبار · آخر تحديث ${fmtAgo(lv.generated_at)}` : `إيجاز ${esc(b.date)} — كُتب ${fmtDate(b.generated_at)}`}</p>
  <div class="brief-q">«${esc(b.question)}»</div>
  <h2>${lv ? "أهم 10 قصص الآن ولماذا" : "أهم 10 قصص اليوم ولماذا"}</h2><div class="list">${top.map(s => `<article class="card"><div class="rank">${s.rank}</div><div class="body">
   <h3 onclick="openStory('${s.id}')">${esc(s.title_ar || s.title)}${s.title_ar ? `<span class="orig">${esc(s.title)}</span>` : ""}</h3>
   <div class="meta"><span class="tag o">${esc(s.tab ? tabName(s.tab) : CAT[s.category] || "")}</span><span class="trust-${s.trust}">● ${TRUST[s.trust]}</span><span>${s.countries.slice(0, 3).map(cName).join("، ")}</span>${s.last_seen ? `<span>· ${fmtAgo(s.last_seen)}</span>` : ""}</div>
   <ul class="why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}${s.why_arab ? `<li>${esc(s.why_arab)}</li>` : ""}</ul>
   <p><b style="color:var(--teal)">ماذا نجهّز:</b> ${esc(s.prepare)}</p>
   <div class="meta">${s.sources.map(a => `<a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.source)}</a>`).join(" · ")}</div>
   <div style="margin-top:8px"><button class="btn ghost" onclick="toDesk('${s.id}')">إلى غرفة التحرير</button></div></div></article>`).join("")}</div>
  ${b.ai_text ? `<h2>الإيجاز التحريري الصباحي (كُتب ${fmtDate(b.generated_at)})</h2><div class="panel md">${window.marked ? safeMd(marked.parse(esc(b.ai_text))) : esc(b.ai_text)}</div><div class="note">${esc(b.ai_note)}</div>` : `<div class="note">${esc(b.ai_note || "")} — القائمة أدناه مبنية على بيانات الرصد مباشرة.</div>`}
  <h2>ما الذي نجهّز له خلال الـ24 ساعة المقبلة</h2><div class="panel">${n24.length ? n24.map(eventRow).join("") : `<div class="empty">لا توجد أحداث مسجلة في المصادر خلال 24 ساعة. أضف الأحداث المؤكدة يدويًا (راجع الدليل).</div>`}</div>
  ${b.rising_trends?.length ? `<h2>موضوعات تصعد الآن</h2><div class="meta">${b.rising_trends.map(t => `<span class="tag o">${esc(t.term)}</span>`).join(" ")}</div>` : ""}
  ${pastList ? `<h2>إيجازات سابقة</h2><div>${pastList}</div>` : ""}`;
}

VIEWS.dashboard = () => {
  const top = D.stories.slice(0, 20), br = D.stories.filter(VIEWS_FILTER.breaking).slice(0, 5);
  const tr = (D.trends?.rising || []).slice(0, 10);
  const next24 = D.events.filter(e => within(e, 24) && e.kind !== "holiday"), week = D.events.filter(e => within(e, 168) && e.kind !== "holiday").slice(0, 12);
  const ach = D.stories.filter(VIEWS_FILTER.achievements).slice(0, 5), pol = D.stories.filter(s => ["politics", "conflicts"].includes(s.categories[0])).slice(0, 6);
  const h = D.health;
  return `<h1>CAIRO <em>GLOBE</em> — غرفة الأخبار العالمية</h1><p class="sub">نرصد الحدث، نتحقق من المعلومة، نفهم السياق، ثم نقدم القصة.</p>
  <div class="kpis"><div class="kpi"><b>${D.stories.length}</b><span>قصة مرصودة (آخر 24 ساعة)</span></div>
   <div class="kpi"><b>${h?.window_articles ?? "—"}</b><span>مادة من ${h?.pub_countries ?? "—"} دولة نشر</span></div>
   <div class="kpi"><b>${h?.languages?.length ?? "—"}</b><span>لغة</span></div>
   <div class="kpi"><b>${h ? `${h.ok}/${h.total}` : "—"}</b><span>مصادر تعمل الآن</span></div>
   <div class="kpi"><b>${next24.length}</b><span>حدث خلال 24 ساعة</span></div></div>
  ${br.length ? `<h2>تنبيهات عاجلة</h2>${cards(br)}` : ""}
  <h2>خريطة العالم الإخبارية</h2><svg id="map"></svg>
  <div class="grid g2"><div><h2>أهم 20 خبرًا في العالم</h2>${cards(top, true)}</div>
  <div><h2>أهم 10 ترندات صاعدة</h2><div class="panel">${tr.length ? tr.map(trendRow).join("") : `<div class="empty">تحتاج الترندات إلى تراكم 6 ساعات من البيانات على الأقل.</div>`}</div>
   <h2>أبرز أحداث الـ24 ساعة المقبلة</h2><div class="panel">${next24.length ? next24.map(eventRow).join("") : `<div class="empty">لا أحداث مسجلة.</div>`}</div>
   <h2>أهم أحداث الأسبوع</h2><div class="panel">${week.length ? week.map(eventRow).join("") : `<div class="empty">لا أحداث مسجلة.</div>`}</div>
   <h2>أبرز التطورات السياسية والصراعات</h2>${cards(pol)}
   <h2>أحدث الإنجازات والاكتشافات</h2>${cards(ach)}
   <h2>قصص مقترحة لغرفة التحرير</h2><div class="panel">${ideas().slice(0, 5).map(ideaRow).join("") || `<div class="empty">لا اقتراحات بعد.</div>`}</div></div></div>`;
};
AFTER.dashboard = () => drawMap();

VIEWS.world = () => {
  const st = VIEW_STATE.world;
  let arr = D.stories.slice();
  const tabs = { all: "الكل", breaking: "عاجل الآن", today: "أهم أخبار اليوم", most_shared: "الأكثر تداولًا عالميًا", rising: "تتصاعد بسرعة", watch: "تستحق المتابعة", strategic: "أهمية استراتيجية", arab_impact: "تأثير عربي وإقليمي" };
  if (st.tab === "today") arr = arr.filter(s => (Date.now() - new Date(s.first_seen)) < 24 * 36e5);
  else if (st.tab !== "all") arr = arr.filter(s => s.labels.includes(st.tab));
  if (st.cont) arr = arr.filter(s => s.continents.includes(st.cont));
  if (st.country) arr = arr.filter(s => s.countries.includes(st.country));
  if (st.cat) arr = arr.filter(s => s.categories.includes(st.cat));
  if (st.q) { const q = st.q.toLowerCase(); arr = arr.filter(s => (s.title + " " + (s.title_ar || "") + " " + s.summary + " " + s.countries.map(cName).join(" ")).toLowerCase().includes(q)); }
  const sorters = { score: (a, b) => b.score - a.score, spread: (a, b) => b.pub_countries.length - a.pub_countries.length || b.n_independent - a.n_independent, recent: (a, b) => b.last_seen.localeCompare(a.last_seen), velocity: (a, b) => b.last2h - a.last2h };
  arr.sort(sorters[st.sort]);
  const countries = Object.keys(D.cidx).sort((a, b) => cName(a).localeCompare(cName(b), "ar"));
  return `<h1>WORLD <em>NEWS</em></h1><p class="sub">مرتبة حسب الأهمية الصحفية افتراضيًا — ${arr.length} قصة${st.q ? ` · بحث: «${esc(st.q)}» <a href="#/world" onclick="VIEW_STATE.world.q='';$('#q').value=''">مسح</a>` : ""}</p>
  <div class="tabs">${Object.entries(tabs).map(([k, t]) => `<button class="${st.tab === k ? "on" : ""}" onclick="VIEW_STATE.world.tab='${k}';route()">${t}</button>`).join("")}</div>
  <div class="filters"><select onchange="VIEW_STATE.world.sort=this.value;route()">${[["score", "الأهمية"], ["spread", "الانتشار"], ["recent", "الحداثة"], ["velocity", "سرعة التصاعد"]].map(([k, t]) => `<option value="${k}" ${st.sort === k ? "selected" : ""}>ترتيب: ${t}</option>`).join("")}</select>
  <select onchange="VIEW_STATE.world.cont=this.value;route()"><option value="">كل القارات</option>${Object.entries(CONT).map(([k, t]) => `<option value="${k}" ${st.cont === k ? "selected" : ""}>${t}</option>`).join("")}</select>
  <select onchange="VIEW_STATE.world.country=this.value;route()"><option value="">كل الدول</option>${countries.map(c => `<option value="${c}" ${st.country === c ? "selected" : ""}>${cName(c)} (${D.cidx[c].count})</option>`).join("")}</select>
  <select onchange="VIEW_STATE.world.cat=this.value;route()"><option value="">كل المجالات</option>${Object.entries(CAT).map(([k, t]) => `<option value="${k}" ${st.cat === k ? "selected" : ""}>${t}</option>`).join("")}</select></div>
  ${cards(arr.slice(0, 150), true)}`;
};

function sectionView(k) {
  const titles = { breaking: "BREAKING <em>NEWS</em>", achievements: "HUMAN <em>ACHIEVEMENTS</em>", politics: "POLITICS & <em>DIPLOMACY</em>", conflicts: "CONFLICTS & <em>CRISES</em>", economy: "ECONOMY & <em>BUSINESS</em>", science: "SCIENCE & <em>TECHNOLOGY</em>", culture: "CULTURE & <em>ARTS</em>", sports: "<em>SPORTS</em>", arab: "ARAB <em>WORLD</em>" };
  const notes = {
    achievements: "تُرصد بكلمات دالة على الإنجاز والاكتشاف. القصص ذات المصدر الواحد تحتاج توثيقًا مستقلًا قبل النشر.",
    conflicts: "يميّز النظام بين عدد الروايات المستقلة والمواقع الناقلة. التصريحات الرسمية والادعاءات لا تُعامل كحقائق — افتح القصة لمراجعة المصادر.",
    breaking: "عاجل = خلال آخر 90 دقيقة، مع 3 روايات مستقلة أو كلمة «عاجل» في المصدر."
  };
  const arr = D.stories.filter(VIEWS_FILTER[k]);
  return `<h1>${titles[k]}</h1>${notes[k] ? `<div class="note">${notes[k]}</div>` : ""}${cards(arr.slice(0, 120), true)}`;
}

function trendRow(t) {
  const sc = { global: "عالمي", regional: "إقليمي", local: "محلي" }[t.scope] || "";
  return `<div class="row"><div style="flex:1"><b>${esc(t.term)}</b> <span class="tag o">×${t.ratio}</span> <span class="tag">${sc}</span>
  <div class="meta">آخر 6 ساعات: ${t.count_6h} مادة من ${t.domains} موقعًا · قبلها: ${t.count_prev_6h} · اللغات: ${t.langs.map(l => LANG[l] || l).join("، ")} ${t.countries.length ? "· " + t.countries.slice(0, 5).map(cName).join("، ") : ""}</div>
  <div class="meta">${t.examples.slice(0, 2).map(e => `<a href="${safeUrl(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a>`).join("<br>")}</div></div></div>`;
}
VIEWS.trends = () => {
  const T = D.trends || {};
  const ur = (T.under_radar || []).map(id => D.byId[id]).filter(Boolean);
  const wl = Object.entries(T.wikipedia || {}), gt = Object.entries(T.google_trends || {});
  return `<h1>GLOBAL TREND <em>RADAR</em></h1>
  <div class="note">الصعود يُقاس بمعدل ظهور الموضوع في آخر 6 ساعات مقارنة بالـ42 ساعة السابقة عبر كل المصادر المرصودة. كثرة المنشورات ليست دليلًا على الأهمية ولا على صحة المعلومة.</div>
  <div class="tabs">${["rising:ترند صاعد", "global:عالمي", "regional:إقليمي", "local:محلي", "declining:متراجع", "expected:متوقع", "radar:مهم ولم يصبح ترندًا", "external:اتجاهات البحث والقراءة"].map(x => { const [k, t] = x.split(":"); return `<button onclick="location.hash='#/trends/${k}'" class="${(location.hash.split("/")[2] || "rising") === k ? "on" : ""}">${t}</button>`; }).join("")}</div>
  <div id="tview"></div>`;
};
AFTER.trends = (k = "rising") => {
  const T = D.trends || {}; let h = "";
  if (["rising", "global", "regional", "local"].includes(k)) { const a = (T.rising || []).filter(t => k === "rising" ? t.direction === "rising" : t.scope === k); h = `<div class="panel">${a.map(trendRow).join("") || `<div class="empty">لا شيء حاليًا.</div>`}</div>`; }
  if (k === "declining") h = `<div class="panel">${(T.declining || []).map(t => `<div class="row"><b>${esc(t.term)}</b><span class="meta">من ${t.count_prev_6h} إلى ${t.count_6h} مادة</span></div>`).join("") || `<div class="empty">لا شيء.</div>`}</div>`;
  if (k === "expected") h = `<div class="note">موضوعات مرشحة للاهتمام لأنها مرتبطة بحدث مجدول خلال 72 ساعة — هذا توقع وليس ترندًا قائمًا.</div><div class="panel">${(T.expected || []).map(t => eventRow({ ...t, title: t.term })).join("") || `<div class="empty">لا شيء.</div>`}</div>`;
  if (k === "radar") h = `<div class="note">قصص من مصادر علمية أو رسمية أو ذات طابع إنجاز، أهميتها جيدة لكن تغطيتها ما زالت محدودة.</div>` + cards((T.under_radar || []).map(id => D.byId[id]).filter(Boolean));
  if (k === "external") {
    h = `<div class="note">Wikipedia: أكثر المقالات قراءة أمس في كل لغة (الأحمر = دخل القائمة لأول مرة مقارنة باليوم السابق). Google Trends: عمليات البحث الرائجة في كل دولة.</div><div class="grid g2">` +
      Object.entries(T.google_trends || {}).map(([g, rows]) => `<div class="panel"><b>Google Trends — ${cName(g)}</b>${rows.slice(0, 10).map(r => `<div class="row"><div style="flex:1"><b>${esc(r.term)}</b> <span class="meta">${esc(r.traffic || "")}</span>${r.news_title ? `<div class="meta"><a href="${safeUrl(r.news_url)}" target="_blank" rel="noopener">${esc(r.news_title)}</a> — ${esc(r.news_source || "")}</div>` : ""}</div></div>`).join("")}</div>`).join("") +
      Object.entries(T.wikipedia || {}).map(([l, w]) => `<div class="panel"><b>Wikipedia (${LANG[l] || l}) — ${esc(w.date)}</b>${w.items.slice(0, 15).map(r => `<div class="row"><a href="${safeUrl(r.url)}" target="_blank" rel="noopener" style="flex:1;${r.new_today ? "color:var(--orange)" : ""}">${esc(r.title)}</a><span class="meta">${r.views.toLocaleString("ar-EG")}</span></div>`).join("")}</div>`).join("") + `</div>`;
  }
  $("#tview").innerHTML = h;
};

VIEWS.next = () => VIEWS.events("7d", true);
AFTER.next = () => { };
VIEWS.events = (rng = "7d", isNext) => {
  const R = { today: ["اليوم", 24], tomorrow: ["غدًا", 48], "7d": ["7 أيام", 168], month: ["الشهر الحالي", 744], "3m": ["3 أشهر", 2200], year: ["العام المقبل", 9000] };
  const st = VIEWS.events.st || (VIEWS.events.st = { kind: "", status: "", hol: false });
  if (!R[rng]) rng = "7d";
  let a = D.events.filter(e => within(e, R[rng][1]));
  if (rng === "tomorrow") a = a.filter(e => new Date(e.start) - Date.now() > 0 && new Date(e.start).toDateString() !== new Date().toDateString());
  if (!st.hol) a = a.filter(e => e.kind !== "holiday");
  if (st.status) a = a.filter(e => e.status === st.status);
  const base = isNext ? "next" : "events";
  return `<h1>${isNext ? "WHAT'S <em>NEXT</em>" : "FUTURE <em>EVENTS</em>"}</h1>
  <div class="note">المصادر المتاحة مجانًا الآن: إطلاقات الفضاء (Launch Library 2) والعطلات الرسمية لدول العالم (Nager.Date) والأحداث التي تضيفها أنت بمصدر رسمي في ملف manual_events.json. القمم والانتخابات والمؤتمرات لا يوجد لها مصدر مجاني موحّد موثوق — أضفها يدويًا. المؤكد والمبدئي والمتوقع مفصولة بوضوح.</div>
  <div class="tabs">${Object.entries(R).map(([k, [t]]) => `<button class="${rng === k ? "on" : ""}" onclick="location.hash='#/${base === "next" ? "events" : "events"}/${k}'">${t}</button>`).join("")}</div>
  <div class="filters"><select onchange="VIEWS.events.st.status=this.value;route()"><option value="">كل الحالات</option><option value="confirmed" ${st.status === "confirmed" ? "selected" : ""}>مؤكد</option><option value="tentative" ${st.status === "tentative" ? "selected" : ""}>مبدئي</option><option value="expected" ${st.status === "expected" ? "selected" : ""}>متوقع</option></select>
  <label><input type="checkbox" ${st.hol ? "checked" : ""} onchange="VIEWS.events.st.hol=this.checked;route()"> إظهار العطلات الرسمية</label></div>
  <div class="panel">${a.length ? a.slice(0, 300).map(eventRow).join("") : `<div class="empty">لا أحداث في هذه الفترة.</div>`}</div>`;
};

VIEWS.map = (code) => {
  if (code) return countryView(code);
  const follow = store.get("follow", []);
  return `<h1>خريطة <em>العالم</em></h1><p class="sub">اضغط أي دولة لعرض أخبارها. اللون حسب عدد القصص المرصودة. كل دول العالم (${D.countries.length}) مدرجة.</p>
  <svg id="map"></svg>${follow.length ? `<h2>الدول التي تتابعها</h2><div class="meta">${follow.map(c => `<a class="tag" href="#/map/${c}">${cName(c)} (${D.cidx[c]?.count || 0})</a>`).join(" ")}</div>` : ""}
  <div class="filters" style="margin-top:16px"><input type="text" id="cq" placeholder="ابحث عن دولة…" oninput="filterCountries()"></div><div id="clist"></div>`;
};
AFTER.map = (code) => { if (!code) { drawMap(); filterCountries(); } };
window.filterCountries = () => {
  const q = ($("#cq")?.value || "").trim();
  $("#clist").innerHTML = Object.entries(CONT).filter(([k]) => k !== "other").map(([k, t]) => {
    const cs = D.countries.filter(c => c.continent === k && (!q || c.ar.includes(q) || c.en.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.ar.localeCompare(b.ar, "ar"));
    return cs.length ? `<h2>${t} (${cs.length})</h2><div class="clist">${cs.map(c => `<a href="#/map/${c.code}">${esc(c.ar)} ${D.cidx[c.code] ? `<span class="n">${D.cidx[c.code].count}</span>` : ""}</a>`).join("")}</div>` : "";
  }).join("");
};
function countryView(code) {
  const c = D.cby[code]; if (!c) return `<div class="empty">دولة غير معروفة.</div>`;
  const ix = D.cidx[code] || { stories: {}, count: 0 }, follow = store.get("follow", []);
  const evs = D.events.filter(e => e.country === code && within(e, 2200));
  const all = D.stories.filter(s => s.countries.includes(code));
  const byTab = {}; all.forEach(s => { const t = primaryTab(s); (byTab[t] = byTab[t] || []).push(s); });
  const sec = getTabs().filter(t => byTab[t.id]).map(t => `<h2>${esc(t.name)} (${byTab[t.id].length})</h2>${cards(byTab[t.id].slice(0, 10))}`).join("");
  const LOC = { EG: "ar", SA: "ar", AE: "ar", LB: "ar", FR: "fr", DE: "de", ES: "es", IT: "it", RU: "ru", TR: "tr", IL: "he", IR: "fa", CN: "zh-Hans", JP: "ja", KR: "ko", BR: "pt-419", PT: "pt-150", MX: "es-419", AR: "es-419" };
  const hl = LOC[code] || (c.arab ? "ar" : "en"), nm = hl === "ar" ? c.ar : c.en;
  const gnLocal = `https://news.google.com/search?q=${encodeURIComponent(nm + " when:1d")}&hl=${hl}&gl=${code}&ceid=${code}:${hl.split("-")[0] === "zh" ? hl : hl.split("-")[0]}`;
  return `<p><a href="#/map">← كل الدول</a></p><h1>${esc(c.ar)} <em>${esc(c.en)}</em></h1><p class="sub">${CONT[c.continent]} · ${ix.count} قصة مرصودة</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ${follow.includes(code) ? "ghost" : ""}" onclick="toggleFollow('${code}')">${follow.includes(code) ? "إلغاء المتابعة" : "متابعة هذه الدولة دائمًا (مع تنبيهات)"}</button>
  <a class="btn teal" href="${gnLocal}" target="_blank" rel="noopener">ابحث الآن عن أحدث أخبارها من مصادرها المحلية</a>
  <button class="btn ghost" id="entBtn" onclick="countryEntities('${code}')">استخرج أبرز الشخصيات والمؤسسات</button></div><div id="ents"></div>
  ${(D.videos?.by_region?.[code] || []).length ? `<h2>الأكثر رواجًا على يوتيوب في ${esc(c.ar)}</h2><div class="list">${D.videos.by_region[code].slice(0, 5).map(id => D.videos.videos.find(x => x.id === id)).filter(Boolean).map(videoCard).join("")}</div>` : ""}
  ${sec || `<div class="empty" style="margin-top:14px">لا توجد قصص مرصودة عن هذه الدولة في آخر 24 ساعة. تغطية GDELT تدور على كل الدول كل بضع ساعات.</div>`}
  <h2>الأحداث القادمة داخل الدولة</h2><div class="panel">${evs.length ? evs.map(eventRow).join("") : `<div class="empty">لا أحداث مسجلة.</div>`}</div>
`;
}
window.countryEntities = async code => {
  const L = D.stories.filter(s => s.countries.includes(code)).slice(0, 40); if (!L.length) { toast("لا قصص عن هذه الدولة الآن"); return; }
  const b = $("#entBtn"); b.disabled = true; b.textContent = "جارٍ الاستخراج…";
  try {
    const t = await gemini(`من عناوين الأخبار التالية فقط، استخرج أبرز الشخصيات والمؤسسات المذكورة. لا تضف أي اسم غير موجود في العناوين. أعد JSON فقط: {"people":[{"name":"الاسم بالعربية","role":"الصفة كما تظهر في العناوين أو فارغ","count":عدد العناوين}],"orgs":[{"name":"","count":0}]} مرتبة حسب العدد، بحد أقصى 10 لكل منهما.\n` + L.map(s => "- " + (s.title_ar || TR.get()[s.id]?.t || s.title)).join("\n"));
    const j = JSON.parse(t.replace(/^```(json)?|```$/gm, "").trim());
    $("#ents").innerHTML = `<div class="grid g2" style="margin-top:12px"><div class="panel"><b>الشخصيات</b>${(j.people || []).map(p => `<div class="row"><b>${esc(p.name)}</b><span class="meta">${esc(p.role || "")} · ${p.count}</span></div>`).join("") || "—"}</div>
    <div class="panel"><b>المؤسسات</b>${(j.orgs || []).map(p => `<div class="row"><b>${esc(p.name)}</b><span class="meta">${p.count}</span></div>`).join("") || "—"}</div></div><div class="note">مستخرجة آليًا من عناوين القصص الحالية فقط — راجع الأسماء قبل الاستخدام.</div>`;
  } catch (e) { toast("خطأ: " + e.message); }
  b.disabled = false; b.textContent = "استخرج أبرز الشخصيات والمؤسسات";
};
window.toggleFollow = c => { let f = store.get("follow", []); f = f.includes(c) ? f.filter(x => x !== c) : [...f, c]; store.set("follow", f); route(); };

let WORLD = null;
async function drawMap() {
  const svg = $("#map"); if (!svg || !window.d3 || !window.topojson) return;
  try { WORLD = WORLD || await (await fetch("vendor/countries-110m.json")).json(); } catch { svg.outerHTML = `<div class="empty">تعذّر تحميل الخريطة.</div>`; return; }
  const w = svg.clientWidth || 900, h = Math.round(w * 0.48);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.style.height = h + "px";
  const feats = topojson.feature(WORLD, WORLD.objects.countries).features;
  const byNum = {}; D.countries.forEach(c => byNum[String(+c.numeric)] = c);
  const max = Math.max(1, ...Object.values(D.cidx).map(x => x.count));
  const col = d3.scaleSequential(t => d3.interpolateRgb("#2A2D37", "#FF4D2E")(t)).domain([0, Math.log(1 + max)]);
  const proj = d3.geoNaturalEarth1().fitSize([w, h], { type: "FeatureCollection", features: feats.filter(f => f.id !== "010") });
  const path = d3.geoPath(proj);
  d3.select(svg).selectAll("path").data(feats).join("path").attr("d", path)
    .attr("fill", f => { const c = byNum[String(+f.id)]; const n = c && D.cidx[c.code]?.count || 0; return n ? col(Math.log(1 + n)) : "#24262E"; })
    .on("click", (e, f) => { const c = byNum[String(+f.id)]; if (c) location.hash = "#/map/" + c.code; })
    .append("title").text(f => { const c = byNum[String(+f.id)]; return c ? `${c.ar}: ${D.cidx[c.code]?.count || 0} قصة` : ""; });
}

/* ------------------------------------------------------------ نافذة القصة */
window.openStory = id => {
  const s = D.byId[id]; if (!s) { toast("القصة لم تعد ضمن أخبار آخر 24 ساعة"); return; }
  const saved = store.get("saved", []).includes(id);
  const dr = $("#drawer"); dr.hidden = false;
  dr.innerHTML = `<div><button class="btn ghost" onclick="$('#drawer').hidden=true">✕ إغلاق</button>
  <h1 style="font-size:22px;margin-top:14px">${esc(s.title_ar || s.title)}</h1>${s.title_ar && s.title_ar !== s.title ? `<p class="sub">${esc(s.title)}</p>` : ""}
  <div class="meta">${s.labels.map(l => LAB[l] ? `<span class="tag ${LAB[l][1]}">${LAB[l][0]}</span>` : "").join("")} <span class="tag">${CAT[s.categories[0]]}</span></div>
  ${s.summary ? `<p>${esc(s.summary)}</p>` : ""}
  <div class="meta">${storyTabs(s).map((t, i) => `<span class="tag ${i ? "" : "o"}">${esc(tabName(t))}</span>`).join("")}${s.region ? `<span class="tag t">${REGIONS[s.region]}</span>` : ""}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn" onclick="toWrite('${id}')">اكتب المادة (قالب Cairo Globe)</button><button class="btn ghost" onclick="toDesk('${id}')">GENERATE CAIRO GLOBE STORY</button><button class="btn ghost" onclick="toggleSave('${id}')">${saved ? "إزالة من المحفوظات" : "حفظ القصة"}</button></div>
  <h2>مؤشرات الانتشار</h2><ul class="why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
  <h2>الصلة العربية</h2><p>${s.why_arab ? esc(s.why_arab) : "لا توجد صلة عربية مباشرة في البيانات — يمكن لغرفة التحرير اقتراح زاوية عربية (Editorial Desk)."}</p>
  <h2>مؤشر الثقة: <span class="trust-${s.trust}">${TRUST[s.trust]}</span></h2><ul class="why">${s.trust_reasons.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
  <div class="note">المؤشر يقيس تعدد المصادر واستقلالها ونوعها، ولا يُغني عن التحقق التحريري من المصدر الأصلي.</div>
  <h2>تفاصيل التقييم (${Math.round(s.score)}/100)</h2><table>${Object.entries({ sources: "تعدد المصادر المستقلة", spread: "الانتشار الجغرافي واللغوي", tier: "نوع المصدر", recency: "الحداثة", velocity: "سرعة التصاعد", category: "وزن المجال", arab: "الصلة العربية" }).map(([k, t]) => `<tr><td>${t}</td><td>${s.score_parts[k]}</td></tr>`).join("")}</table>
  <h2>البيانات</h2><table><tr><td>أول ظهور</td><td>${fmtDate(s.first_seen)}</td></tr><tr><td>آخر تحديث</td><td>${fmtDate(s.last_seen)}</td></tr><tr><td>الدول المذكورة</td><td>${s.countries.map(cName).join("، ") || "—"}</td></tr><tr><td>دول النشر</td><td>${s.pub_countries.map(c => cName(c) || c).join("، ")}</td></tr><tr><td>اللغات</td><td>${s.langs.map(l => LANG[l] || l).join("، ")}</td></tr></table>
  <h2>المصادر (${s.n_articles} مادة)</h2>${s.articles.map(a => `<div class="row"><div class="when">${fmtAgo(a.published)}</div><div style="flex:1"><a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a><div class="meta">${esc(a.source)} · ${esc(a.domain)} · ${LANG[a.lang] || a.lang || ""} · ${esc(a.tier)}</div></div></div>`).join("")}
  </div>`;
  dr.onclick = e => { if (e.target === dr) dr.hidden = true; };
};
window.toggleSave = id => { let s = store.get("saved", []); s = s.includes(id) ? s.filter(x => x !== id) : [...s, id]; store.set("saved", s); const snap = store.get("saved_snap", {}); if (D.byId[id]) snap[id] = D.byId[id]; store.set("saved_snap", snap); toast("تم"); openStory(id); renderNav(); };
window.toDesk = id => { $("#drawer").hidden = true; location.hash = "#/desk/" + id; };

/* ------------------------------------------------------------ Story Finder */
function ideas() {
  const out = [];
  D.stories.slice(0, 300).forEach(s => {
    if (s.labels.includes("achievement") && s.n_independent <= 2) out.push({ s, type: "قصة إنجاز", why: "إنجاز لم يحظَ بتغطية واسعة بعد", miss: "توثيق من مصدر مستقل + الوصول لصاحب الإنجاز" });
    else if (s.labels.includes("strategic") && !s.labels.includes("arab_impact")) out.push({ s, type: "تحليل سياسي", why: "حدث دولي واسع الانتشار دون زاوية عربية واضحة في التغطية — ما تأثيره على العالم العربي؟", miss: "رأي خبير عربي + بيانات عن الصلة بالمنطقة" });
    else if (s.categories[0] === "humanitarian" && s.n_independent >= 2) out.push({ s, type: "قصة إنسانية", why: "أزمة إنسانية موثقة بأكثر من مصدر", miss: "شهادة مباشرة موثقة + أرقام من الأمم المتحدة أو المنظمات" });
    else if (s.categories[0] === "science" && s.labels.includes("watch")) out.push({ s, type: "فيديو تفسيري", why: "موضوع علمي من مصدر متخصص يصلح للتبسيط", miss: "الورقة العلمية الأصلية + مواد مرئية مرخّصة" });
    else if (s.trust === "low" && s.score >= 45) out.push({ s, type: "تحقيق محتمل", why: "قصة لافتة لكن مصادرها محدودة — قد تكون بداية قصة أكبر أو تحتاج نفيًا/تأكيدًا", miss: "مصدر أصلي ثانٍ مستقل" });
  });
  (D.trends?.rising || []).slice(0, 8).forEach(t => { if (t.scope !== "local") out.push({ t, type: "لماذا يحدث هذا الآن؟", why: `الموضوع «${t.term}» تضاعف ظهوره ${t.ratio} مرة خلال 6 ساعات`, miss: "تحديد الحدث المحرّك + الخلفية" }); });
  return out;
}
const ideaRow = i => `<div class="row"><span class="tag l">${esc(i.type)}</span><div style="flex:1">${i.s ? `<a href="javascript:openStory('${i.s.id}')">${esc(i.s.title_ar || i.s.title)}</a>` : `<b>${esc(i.t.term)}</b>`}
 <div class="meta">لماذا: ${esc(i.why)} · ينقص: ${esc(i.miss)}</div></div></div>`;
VIEWS.finder = () => { const I = ideas(); return `<h1>STORY <em>FINDER</em></h1><div class="note">اقتراحات تُبنى بقواعد واضحة من بيانات الرصد الحالية (المصادر الأولية متاحة داخل كل قصة). لكل فكرة: سبب الاقتراح وما ينقص لاستكمالها. الاقتراحات الأعمق بالذكاء الاصطناعي من زر «GENERATE CAIRO GLOBE STORY».</div><div class="panel">${I.map(ideaRow).join("") || `<div class="empty">لا اقتراحات بعد.</div>`}</div>`; };

/* ------------------------------------------------------------ Fact Checking */
VIEWS.factcheck = () => {
  const need = D.stories.filter(s => s.trust === "low" && s.score >= 40).slice(0, 40);
  const dup = D.stories.filter(s => s.n_domains - s.n_independent >= 2).slice(0, 30);
  return `<h1>FACT <em>CHECKING</em></h1><div class="note">ما يعمل الآن: مقارنة الروايات بين المواقع، اكتشاف العناوين المنقولة عن أصل واحد، إظهار عدد الروايات المستقلة ونوع المصدر وتواريخ النشر. ما يأتي في المرحلة الثالثة: رصد تناقض الروايات وفحص الصور والفيديوهات القديمة. لا يصف النظام خبرًا بأنه مؤكد لمجرد تكراره.</div>
  <h2>قصص لافتة تحتاج تأكيدًا قبل النشر</h2>${cards(need)}<h2>قصص منتشرة لكن أغلب مصادرها منقولة عن أصل واحد</h2>${cards(dup)}`;
};

/* ------------------------------------------------------------ Editorial Desk (Gemini) */
const DESK_PROMPT = `أنت محرر دولي في منصة CAIRO GLOBE (العالم من منظور عربي). المبدأ: نرصد الحدث، نتحقق من المعلومة، نفهم السياق، ثم نقدم القصة.
اكتب بالعربية الصحفية السليمة، بأسلوب مهني واضح ومحايد ومستقل.
قواعد لا تقبل الاستثناء:
- اعتمد فقط على المواد المرفقة. لا تختلق أي معلومة أو رقم أو اسم أو تاريخ أو تصريح أو اقتباس.
- أسند كل معلومة إلى مصدرها بالاسم. حافظ على الأسماء والأرقام والتواريخ كما هي.
- لا تحوّل التوقعات إلى حقائق. افصل بوضوح بين الخبر والتحليل.
- لا عناوين مضللة أو مبالغ فيها.
- إذا كانت المعلومة غير كافية لقسم ما، اكتب: «لا تتوفر معلومات كافية في المصادر — يحتاج استكمالًا».
- الخلفية والسياق: قدّمها فقط مما في المواد، وإن احتجت معلومات عامة معروفة فضعها تحت عنوان «سياق عام يحتاج تحققًا».
أخرج النص بصيغة Markdown بالأقسام التالية بالترتيب:
## 1. العنوان الرئيسي
## 2. عنوان بديل لمحركات البحث
## 3. المقدمة الصحفية
## 4. الخبر المتكامل
## 5. التقرير الموسع
## 6. الخلفية والسياق
## 7. تحليل التداعيات المحتملة (تحليل وليس خبرًا)
## 8. أسئلة صحفية لمتابعة القصة
## 9. أفكار لتقارير لاحقة
## 10. نسخة مختصرة للسوشيال ميديا
## 11. نص فيديو قصير (60 ثانية)
## 12. سيناريو فيديو تفسيري (إن كان الموضوع مناسبًا)
## ما يحتاج تحققًا قبل النشر
المواد:`;
/* نماذج Gemini تتغير: نجرب النموذج المحفوظ ثم البدائل الحديثة، ونحفظ أول نموذج يعمل */
const GEMINI_DEFAULT = "gemini-3.5-flash-lite";
const GEMINI_FALLBACKS = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3-flash-preview"];
/* حد Gemini (429) محسوب لكل نموذج لوحده: لو نموذج خلص حده نجرب اللي بعده.
   لو الحد «في الدقيقة» وكل النماذج مشغولة نستنى المدة اللي جوجل بتطلبها ونجرب مرة كمان. */
const gemIsQuota = (status, msg) => status === 429 || /quota|resource.?exhausted|rate.?limit/i.test(msg || "");
function gemQuotaError(raw) { const e = new Error("حد Gemini خلص على كل النماذج المتاحة. لو الدفع مفعّل، اتأكد إن المفتاح اللي في Settings من نفس المشروع المفعّل عليه الدفع (AI Studio ← API keys). لو المفتاح مجاني، الحد اليومي بيتجدد حوالي 10 الصبح بتوقيت القاهرة."); e.quota = true; e.raw = raw; return e; }
async function gemPost(models, body) {
  const key = store.get("gemini_key", ""); if (!key) throw new Error("لم تضف مفتاح Gemini بعد — من صفحة Settings");
  models = [...new Set(models.filter(Boolean))]; let last, raw = "";
  for (let round = 0; round < 2; round++) {
    let wait = Infinity, quota = false;
    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({})); if (r.ok) return { j, model };
      const msg = j.error?.message || ("HTTP " + r.status); last = new Error(msg);
      if (gemIsQuota(r.status, msg)) { quota = true; raw = msg; const det = j.error?.details || [], daily = /PerDay/i.test(JSON.stringify(det)), d = parseFloat(det.find(x => x.retryDelay)?.retryDelay); if (!daily && d > 0) wait = Math.min(wait, d); continue; }
      if (r.status >= 500 || r.status === 404 || /no longer available|not found|not supported|modalit/i.test(msg)) continue;   // عطل مؤقت أو نموذج مش متاح: جرّب اللي بعده
      throw last;
    }
    if (!quota) throw last;
    if (round === 0 && wait <= 65) { toast(`Gemini مشغول — هستنى ${Math.ceil(wait)} ثانية وأجرب تاني`); await new Promise(res => setTimeout(res, wait * 1000 + 800)); } else break;
  }
  throw gemQuotaError(raw);
}
function gemTextModels() {
  let saved = store.get("gemini_model", GEMINI_DEFAULT);
  if (/^gemini-(1|2)\./.test(saved)) saved = GEMINI_DEFAULT;          // نماذج قديمة لم تعد متاحة للمستخدمين الجدد
  return [saved, ...GEMINI_FALLBACKS];
}
async function geminiRaw(prompt, { search = false } = {}) {
  const body = { contents: [{ parts: [{ text: prompt }] }] };
  if (search) body.tools = [{ google_search: {} }];
  return (await gemPost(gemTextModels(), body)).j;
}
async function gemini(prompt) {
  const j = await geminiRaw(prompt);
  return j.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join("") || "";
}
VIEWS.desk = (id) => {
  const drafts = store.get("drafts", {});
  const s = id && (D.byId[id] || store.get("saved_snap", {})[id]);
  const list = Object.values(drafts).sort((a, b) => b.updated.localeCompare(a.updated));
  if (!s) return `<h1>EDITORIAL <em>DESK</em></h1><div class="note">اختر أي قصة واضغط «GENERATE CAIRO GLOBE STORY»، أو افتح مسودة محفوظة.</div>
   <h2>المسودات (${list.length})</h2><div class="panel">${list.map(d => `<div class="row"><span class="tag">${esc(d.status)}</span><a style="flex:1" href="#/desk/${d.id}">${esc(d.title)}</a><span class="meta">${fmtAgo(d.updated)}</span></div>`).join("") || `<div class="empty">لا مسودات.</div>`}</div>`;
  const d = drafts[id] || {};
  return `<p><a href="#/desk">← المسودات</a></p><h1>EDITORIAL <em>DESK</em></h1><h2>${esc(s.title_ar || s.title)}</h2>
  <div class="meta">${s.articles.length} مصدر · ثقة: <span class="trust-${s.trust}">${TRUST[s.trust]}</span> · <a href="javascript:openStory('${s.id}')">عرض المصادر</a></div>
  <div class="note">الذكاء الاصطناعي يرى العناوين والملخصات المتاحة فقط. لتقرير أدق، الصق نص الخبر الأصلي أو بيانًا رسميًا أو ملاحظاتك هنا:</div>
  <textarea id="extra" style="min-height:110px" placeholder="مواد إضافية من المصادر الأصلية (اختياري)…">${esc(d.extra || "")}</textarea>
  <div style="margin:10px 0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="gen" onclick="generateStory('${s.id}')">GENERATE CAIRO GLOBE STORY</button>
  <select id="dstatus">${STATUSES.map(x => `<option ${d.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
  <button class="btn teal" onclick="saveDraft('${s.id}')">حفظ المسودة</button><button class="btn ghost" onclick="navigator.clipboard.writeText($('#draft').value);toast('نُسخ')">نسخ</button></div>
  <textarea id="draft" style="min-height:520px" placeholder="سيظهر النص هنا — ويمكنك تعديله يدويًا بالكامل قبل اعتماده.">${esc(d.text || "")}</textarea>
  ${d.versions?.length ? `<h2>نسخ سابقة</h2>${d.versions.slice(-5).reverse().map((v, i) => `<div class="row"><span class="meta">${fmtDate(v.at)}</span><a href="javascript:restoreVersion('${s.id}',${d.versions.length - 1 - i})">استرجاع</a></div>`).join("")}` : ""}`;
};
window.generateStory = async id => {
  const s = D.byId[id] || store.get("saved_snap", {})[id]; const btn = $("#gen"); btn.disabled = true; btn.textContent = "جارٍ الكتابة…";
  const material = { story_title: s.title, arabic_title: s.title_ar, summary: s.summary, countries: s.countries.map(cName), first_seen: s.first_seen, trust: TRUST[s.trust], trust_reasons: s.trust_reasons,
    sources: s.articles.map(a => ({ source: a.source, title: a.title, url: a.url, published: a.published, language: a.lang })), editor_material: $("#extra").value };
  try { const t = await gemini(DESK_PROMPT + "\n" + JSON.stringify(material, null, 1)); const ta = $("#draft"); if (ta.value.trim()) pushVersion(id, ta.value); ta.value = t; saveDraft(id); }
  catch (e) { toast("خطأ: " + e.message); }
  btn.disabled = false; btn.textContent = "GENERATE CAIRO GLOBE STORY";
};
function pushVersion(id, text) { const dr = store.get("drafts", {}); const d = dr[id] || {}; d.versions = [...(d.versions || []), { at: new Date().toISOString(), text }].slice(-10); dr[id] = { ...d, id }; store.set("drafts", dr); }
window.saveDraft = id => { const s = D.byId[id] || store.get("saved_snap", {})[id]; const dr = store.get("drafts", {}); const d = dr[id] || {};
  dr[id] = { ...d, id, title: s.title_ar || s.title, text: $("#draft").value, extra: $("#extra").value, status: $("#dstatus").value, updated: new Date().toISOString() };
  store.set("drafts", dr); const snap = store.get("saved_snap", {}); snap[id] = s; store.set("saved_snap", snap); toast("حُفظت المسودة في هذا المتصفح"); };
window.restoreVersion = (id, i) => { const d = store.get("drafts", {})[id]; pushVersion(id, $("#draft").value); $("#draft").value = d.versions[i].text; toast("استُرجعت النسخة — احفظ لتثبيتها"); };

/* ------------------------------------------------------------ Publishing Center */
const PLAT = { web: "الموقع", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", telegram: "Telegram" };
VIEWS.publish = (id) => {
  const drafts = store.get("drafts", {}); const list = Object.values(drafts);
  if (!id) return `<h1>PUBLISHING <em>CENTER</em></h1><div class="warn">لا ينشر النظام أي شيء تلقائيًا. هنا تجهّز نسخة لكل منصة وتنسخها للنشر بنفسك. الربط المباشر بحسابات المنصات وجدولة النشر = المرحلة الرابعة، ويحتاج صلاحيات API لكل منصة.</div>
   <div class="panel">${list.map(d => `<div class="row"><span class="tag">${esc(d.status)}</span><a style="flex:1" href="#/publish/${d.id}">${esc(d.title)}</a></div>`).join("") || `<div class="empty">ابدأ من Editorial Desk واحفظ مسودة.</div>`}</div>`;
  const d = drafts[id]; if (!d) return `<div class="empty">المسودة غير موجودة.</div>`;
  const p = d.platforms || {};
  return `<p><a href="#/publish">← كل المواد</a></p><h1>PUBLISHING <em>CENTER</em></h1><h2>${esc(d.title)}</h2>
  <button class="btn" id="pgen" onclick="genPlatforms('${id}')">جهّز نسخة لكل منصة من المسودة</button>
  <div class="grid g2" style="margin-top:14px">${Object.entries(PLAT).map(([k, t]) => `<div class="panel"><b>${t}</b><textarea id="p_${k}" style="min-height:160px">${esc(p[k] || "")}</textarea>
  <button class="btn ghost" onclick="navigator.clipboard.writeText($('#p_${k}').value);toast('نُسخ')">نسخ</button></div>`).join("")}</div>
  <button class="btn teal" style="margin-top:12px" onclick="savePlatforms('${id}')">حفظ النسخ</button>`;
};
window.genPlatforms = async id => {
  const d = store.get("drafts", {})[id]; const b = $("#pgen"); b.disabled = true; b.textContent = "جارٍ التجهيز…";
  try {
    const t = await gemini(`حوّل المادة الصحفية التالية لمنصة CAIRO GLOBE إلى نسخ للنشر. لا تضف أي معلومة غير موجودة في المادة. أعد JSON فقط بالمفاتيح: web (عنوان + فقرة تمهيدية + كلمات مفتاحية)، facebook (نص المنشور بلا رابط داخله + ملاحظة «الرابط في أول تعليق»)، instagram (وصف + وسوم)، tiktok (نص فيديو قصير 30 ثانية + وسوم)، youtube (عنوان + وصف + وسوم)، x (تغريدة أقل من 270 حرفًا)، telegram (رسالة مختصرة).\n\nالمادة:\n` + d.text);
    const j = JSON.parse(t.replace(/^```(json)?|```$/gm, "").trim());
    Object.keys(PLAT).forEach(k => { if (j[k]) $("#p_" + k).value = typeof j[k] === "string" ? j[k] : Object.values(j[k]).join("\n\n"); });
    savePlatforms(id);
  } catch (e) { toast("خطأ: " + e.message); }
  b.disabled = false; b.textContent = "جهّز نسخة لكل منصة من المسودة";
};
window.savePlatforms = id => { const dr = store.get("drafts", {}); dr[id].platforms = Object.fromEntries(Object.keys(PLAT).map(k => [k, $("#p_" + k).value])); store.set("drafts", dr); toast("حُفظ"); };

/* ------------------------------------------------------------ تبويبات Cairo Globe + التقسيمة + الترجمة */
const TAB_DEFAULT = [
  { id: "egypt", name: "مصر", min: 4 }, { id: "world", name: "العالم", min: 8 }, { id: "politics", name: "سياسة", min: 2 },
  { id: "economy", name: "اقتصاد", min: 2 }, { id: "science", name: "علوم وتكنولوجيا وذكاء اصطناعي", min: 2 },
  { id: "opinion", name: "رأي", min: 0 }, { id: "culture", name: "ثقافة", min: 2 }, { id: "sports", name: "رياضة", min: 2 }
];
const REGIONS = { middle_east: "الشرق الأوسط", africa: "أفريقيا", europe: "أوروبا", asia: "آسيا", americas: "الأمريكتان", oceania: "أوقيانوسيا" };
const SCI_SUB = { entrepreneurship: "ريادة الأعمال", universities: "الجامعات" };
const getTabs = () => store.get("tabs", TAB_DEFAULT);
const tabName = id => (getTabs().find(t => t.id === id) || TAB_DEFAULT.find(t => t.id === id) || { name: id }).name;
const NEW_HOURS = 6;
const isNew = s => Date.now() - new Date(s.last_seen) < NEW_HOURS * 36e5;

/* تصحيحات المحرر: تُحفظ في هذا المتصفح، وتُطبَّق على القصة نفسها وعلى القصص الجديدة المشابهة لها في العنوان */
const toks = t => (t || "").toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [];
function learnedTab(s) {
  const fixes = _tc.fixes || (_tc.fixes = store.get("tab_fixes", [])); if (!fixes.length) return null;
  const mine = new Set(toks((s.title || "") + " " + (s.title_ar || "")));
  let best = null, bs = 0;
  for (const f of fixes) { const n = f.toks.filter(t => mine.has(t)).length; if (n >= 3 && n > bs) { best = f.tab; bs = n; } }
  return best;
}
let _tc = null;
const resetTabCache = () => { _tc = null; };
function storyTabs(s) {
  if (!_tc) _tc = { m: new Map(), ov: store.get("tab_override", {}), tr: TR.get(), tabs: getTabs().filter(t => t.keywords?.length) };
  if (_tc.m.has(s.id)) return _tc.m.get(s.id);
  const r = computeTabs(s); _tc.m.set(s.id, r); return r;
}
function computeTabs(s) {
  const ov = _tc.ov[s.id] || learnedTab(s);
  let base = s.tabs || [];
  if (ov) base = [ov, ...base.filter(t => t !== ov)];
  const txt = ((s.title || "") + " " + (s.title_ar || "") + " " + (_tc.tr[s.id]?.t || "")).toLowerCase();
  _tc.tabs.forEach(t => { if (!base.includes(t.id) && t.keywords.some(k => k && txt.includes(k.toLowerCase()))) base = [...base, t.id]; });
  return base;
}
const primaryTab = s => storyTabs(s)[0];
window.moveTab = (id, tab) => {
  const s = D.byId[id]; if (!s || !tab) return;
  const ov = store.get("tab_override", {}); ov[id] = tab; store.set("tab_override", ov);
  const fx = store.get("tab_fixes", []); fx.push({ tab, toks: [...new Set(toks((s.title || "") + " " + (s.title_ar || "")))].slice(0, 25) }); store.set("tab_fixes", fx.slice(-300));
  toast(`نُقلت إلى «${tabName(tab)}» — وسيطبّق النظام التصحيح على القصص المشابهة`); route();
};

const TOP_N = 60;
const TR = { get: () => store.get("tr", {}), set: v => store.set("tr", v) };
const isAr = t => /[\u0600-\u06FF]/.test(t || "");
const gtText = t => "https://translate.google.com/?sl=auto&tl=ar&op=translate&text=" + encodeURIComponent((t || "").slice(0, 4000));
const gtPage = u => /^https?:\/\//i.test(u || "") ? "https://translate.google.com/translate?sl=auto&tl=ar&u=" + encodeURIComponent(u) : "#";
VIEW_STATE.top = { tab: "", region: "", sub: "" };
const topSort = () => store.get("top_sort", "score"), topAge = () => +store.get("top_age", 24);
function tabStories(tab, region, sub) {
  return D.stories.filter(s => {
    const ts = storyTabs(s);
    if (tab && !ts.includes(tab)) return false;
    if (tab === "world" && region) { if (region === "intl" ? s.region : s.region !== region) return false; }
    if (tab === "science" && sub && !(s.sci_sub || []).includes(sub)) return false;
    return true;
  }).sort((a, b) => b.score - a.score);
}
const topList = () => { const v = VIEW_STATE.top, min = Date.now() - topAge() * 36e5, L = tabStories(v.tab, v.region, v.sub).filter(s => +new Date(s.last_seen) >= min); if (topSort() === "recent") L.sort((a, b) => b.last_seen.localeCompare(a.last_seen)); return L.slice(0, TOP_N); };
const topBar = () => `<div class="filters" id="topbar2"><label>الترتيب <select onchange="store.set('top_sort',this.value);route()"><option value="score" ${topSort() === "score" ? "selected" : ""}>الأهم أولًا</option><option value="recent" ${topSort() === "recent" ? "selected" : ""}>الأحدث أولًا</option></select></label>
  <label>الأخبار من <select onchange="store.set('top_age',+this.value);route()">${[[1, "آخر ساعة"], [3, "آخر 3 ساعات"], [6, "آخر 6 ساعات"], [12, "آخر 12 ساعة"], [24, "آخر 24 ساعة"]].map(([h, n]) => `<option value="${h}" ${topAge() === h ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>`;
function topCard(s, i) {
  const tr = TR.get()[s.id], a = s.articles[0] || {};
  const arTitle = s.title_ar || (isAr(s.title) ? s.title : tr?.t);
  const arSum = isAr(s.summary) ? s.summary : tr?.s;
  const ts = storyTabs(s);
  return `<article class="card"><div class="rank">${i + 1}</div><div class="body">
  <h3 onclick="openStory('${s.id}')"><bdi>${esc(arTitle || s.title)}</bdi>${arTitle && arTitle !== s.title ? `<span class="orig" dir="auto">${esc(s.title)}</span>` : ""}</h3>
  ${arSum ? `<p>${esc(arSum.slice(0, 300))}</p>` : s.summary ? `<p dir="auto" style="color:var(--muted);text-align:right">${esc(s.summary.slice(0, 220))}</p>` : ""}
  <div class="meta"><span class="tag o">${esc(tabName(ts[0]))}</span>${ts.slice(1).map(t => `<span class="tag">${esc(tabName(t))}</span>`).join("")}
   ${s.region ? `<span class="tag t">${REGIONS[s.region]}</span>` : ""}${(s.sci_sub || []).map(x => `<span class="tag l">${SCI_SUB[x]}</span>`).join("")}
   <span class="trust-${s.trust}">● ${TRUST[s.trust]}</span><span>${s.countries.slice(0, 3).map(cName).join("، ")}</span><span>· ${fmtAgo(s.last_seen)}</span>${new Date(s.last_seen) - new Date(s.first_seen) > 8 * 36e5 ? `<span>· أول نشر ${fmtAgo(s.first_seen)}</span>` : ""}<span>· ${s.n_independent} مصدر مستقل</span><span>· أهمية ${Math.round(s.score)}</span></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center">
   ${!arTitle ? `<button class="btn" onclick="translateOne('${s.id}', this)">ترجم للعربية</button>` : ""}
   <a class="btn ghost" href="${gtPage(a.url)}" target="_blank" rel="noopener">اقرأ الخبر كاملًا بالعربي</a>
   <a class="btn ghost" href="${safeUrl(a.url)}" target="_blank" rel="noopener">المصدر: ${esc(a.source || "")}</a>
   <button class="btn ghost" onclick="toWrite('${s.id}')">اكتب المادة</button>
   <select onchange="moveTab('${s.id}', this.value)" title="انقل إلى تبويب آخر"><option value="">انقل إلى تبويب…</option>${getTabs().filter(t => t.id !== "opinion").map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select>
  </div></div>${s.image ? `<img loading="lazy" src="${safeUrl(s.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</article>`;
}
function taqseema() {
  const v = VIEW_STATE.top;
  const chip = (on, onclick, label, n, nNew) => `<button class="btn ${on ? "" : "ghost"}" onclick="${onclick}">${esc(label)} <span style="opacity:.8">(${n}${nNew != null ? ` · جديد ${nNew}` : ""})</span></button>`;
  const tabs = getTabs().filter(t => !t.hidden);
  const row = tabs.map(t => {
    if (t.id === "opinion") return chip(v.tab === "opinion", "VIEW_STATE.top={tab:'opinion',region:'',sub:''};route()", t.name, (D.studio?.daily?.opinion || []).length);
    const a = tabStories(t.id); return chip(v.tab === t.id, `VIEW_STATE.top={tab:'${t.id}',region:'',sub:''};route()`, t.name, a.length, a.filter(isNew).length);
  }).join("");
  let sub = "";
  if (v.tab === "world") { const w = tabStories("world"); sub = Object.entries(REGIONS).map(([k, n]) => chip(v.region === k, `VIEW_STATE.top.region='${k}';route()`, n, w.filter(s => s.region === k).length)).join("") + chip(v.region === "intl", "VIEW_STATE.top.region='intl';route()", "دولي/عام", w.filter(s => !s.region).length); }
  if (v.tab === "science") { const w = tabStories("science"); sub = Object.entries(SCI_SUB).map(([k, n]) => chip(v.sub === k, `VIEW_STATE.top.sub='${k}';route()`, n, w.filter(s => (s.sci_sub || []).includes(k)).length)).join(""); }
  const weak = tabs.filter(t => t.min && tabStories(t.id).length < t.min);
  return `<div class="filters">${chip(!v.tab, "VIEW_STATE.top={tab:'',region:'',sub:''};route()", "الكل", D.stories.length, D.stories.filter(isNew).length)}${row}</div>
  ${sub ? `<div class="filters">${sub}</div>` : ""}
  ${weak.length ? `<div class="warn">تغطية ضعيفة الآن: ${weak.map(t => `«${esc(t.name)}» ${tabStories(t.id).length} من ${t.min} على الأقل`).join(" · ")}. النظام يبحث تلقائيًا عن أخبار هذه التبويبات في كل دورة جمع.</div>` : ""}`;
}
function opinionView() {
  const op = D.studio?.daily?.opinion || [];
  return `<div class="note">تبويب «رأي» لا يجمع أخبارًا: يقترح يوميًا موضوعات لمقالات الرأي من أهم قصص اليوم.</div>
  <div class="panel">${op.map(o => `<div class="row"><div style="flex:1"><b>${esc(o.topic)}</b><div><span class="tag l">السؤال المركزي</span> ${esc(o.central_question)}</div><div class="meta">لماذا الآن: ${esc(o.why)} ${D.byId[o.story_id] ? `· <a href="javascript:openStory('${o.story_id}')">القصة المرتبطة</a>` : ""}</div></div>
   <button class="btn ghost" onclick='ideaToDraft(${JSON.stringify("مقال رأي: " + (o.topic || "")).replace(/'/g, "&#39;")}, ${JSON.stringify(`السؤال المركزي: ${o.central_question || ""}\nلماذا الآن: ${o.why || ""}`).replace(/'/g, "&#39;")}, "${o.story_id || ""}")'>إلى غرفة التحرير</button></div>`).join("") || `<div class="empty">تُقترح موضوعات الرأي كل صباح بعد 6:45 (تحتاج مفتاح GEMINI_API_KEY في GitHub).</div>`}</div>`;
}
VIEWS.top = () => {
  const v = VIEW_STATE.top;
  const head = `<h1>غرفة <em>الأخبار</em></h1><p class="sub">التقسيمة على تبويبات Cairo Globe · الرقم = كل القصص الحالية · «جديد» = آخر ${NEW_HOURS} ساعات · آخر تحديث ${fmtAgo(D.generated)}</p>${taqseema()}`;
  if (v.tab === "opinion") return head + opinionView();
  const bar = topBar();
  const L = topList(), key = store.get("gemini_key", ""), pending = L.filter(s => !s.title_ar && !isAr(s.title) && !TR.get()[s.id]).length;
  return head + bar + (pending ? (key ? `<div class="note">${pending} خبر بلغة غير العربية. <button class="btn teal" id="trAll" onclick="translateAll()">ترجم كل العناوين للعربية</button></div>`
    : `<div class="note">لترجمة العناوين داخل اللوحة: ضع مفتاح Gemini المجاني في <a href="#/settings">Settings</a>. وبدونه يعمل زر «اقرأ الخبر كاملًا بالعربي» عن طريق ترجمة جوجل.</div>`) : "")
    + `<div class="list">${L.map(topCard).join("") || `<div class="empty">لا توجد قصص في هذا التبويب خلال المدة المختارة. وسّع المدة من فوق.</div>`}</div>`;
};
AFTER.top = () => { if (store.get("gemini_key", "") && store.get("auto_tr", true)) translateAll(true); };
async function translateBatch(list) {
  const items = list.map(s => ({ id: s.id, t: s.title, s: (s.summary || "").slice(0, 400) }));
  const out = await gemini(`ترجم عناوين الأخبار وملخصاتها التالية إلى العربية الصحفية السليمة. ترجمة أمينة فقط: لا تضف ولا تحذف أي معلومة، وحافظ على الأسماء والأرقام والتواريخ. أعد JSON فقط بالشكل {"ID": {"t": "العنوان بالعربية", "s": "الملخص بالعربية أو نص فارغ"}} بنفس المعرّفات.\n\n` + JSON.stringify(items));
  const j = parseJSON(out);
  const tr = TR.get(); Object.entries(j).forEach(([id, v]) => { if (v && v.t) tr[id] = { t: String(v.t), s: String(v.s || "") }; });
  const ids = Object.keys(tr); if (ids.length > 800) ids.slice(0, ids.length - 800).forEach(k => delete tr[k]);
  TR.set(tr);
}
window.translateAll = async quiet => {
  translateAll.tried = translateAll.tried || new Set();
  if (translateAll.busy) return; const todo = topList().filter(s => !s.title_ar && !isAr(s.title) && !TR.get()[s.id] && (!quiet || !translateAll.tried.has(s.id))).slice(0, quiet ? 25 : TOP_N); if (!todo.length) return;
  todo.forEach(s => translateAll.tried.add(s.id));
  translateAll.busy = true; const b = $("#trAll"); if (b) { b.disabled = true; b.textContent = "جارٍ الترجمة…"; }
  try { for (let i = 0; i < todo.length; i += 25) await translateBatch(todo.slice(i, i + 25)); if ((location.hash.slice(2).split("/")[0] || defaultView()) === "top") route(); }
  catch (e) { if (!quiet) toast("خطأ في الترجمة: " + e.message); const bb = $("#trAll"); if (bb) { bb.disabled = false; bb.textContent = "ترجم كل العناوين للعربية"; } }
  translateAll.busy = false;
};
window.translateOne = async (id, btn) => {
  const s = D.byId[id]; if (!store.get("gemini_key", "")) { window.open(gtText(s.title + "\n\n" + (s.summary || "")), "_blank", "noopener"); return; }
  btn.disabled = true; btn.textContent = "جارٍ الترجمة…";
  try { await translateBatch([s]); route(); } catch (e) { toast("خطأ: " + e.message); btn.disabled = false; btn.textContent = "ترجم للعربية"; }
};

/* ------------------------------------------------------------ استوديو المحتوى */
window.ideaToDraft = (title, text, storyId) => {
  const id = "idea-" + Date.now().toString(36); const dr = store.get("drafts", {});
  dr[id] = { id, title, text, extra: "", status: "مسودة", tab: "", updated: new Date().toISOString(), story: storyId || null };
  store.set("drafts", dr); toast("أُضيفت كمسودة"); location.hash = "#/write/draft:" + id;
};
const srcLink = (u, n) => `<a href="${safeUrl(u)}" target="_blank" rel="noopener">${esc(n || "المصدر")}</a>`;
const jsq = v => JSON.stringify(v ?? "").replace(/'/g, "&#39;").replace(/</g, "\\u003c");
VIEWS.studio = () => {
  const S = D.studio || {}, d = S.daily || {};
  const scopeAr = { egypt: "مصر", arab: "العالم العربي", world: "العالم" };
  const otd = (d.on_this_day || []).map(e => `<div class="row"><span class="tag ${e.scope === "egypt" ? "o" : e.scope === "arab" ? "t" : ""}">${scopeAr[e.scope]}</span><div style="flex:1"><b>${esc(e.year)}</b> — <span dir="auto">${esc(e.text)}</span>
    <div class="meta">${srcLink(e.url, e.source)}${e.linked_story ? ` · خبر معاصر عن الدولة نفسها: <a href="javascript:openStory('${e.linked_story.id}')">${esc(e.linked_story.title)}</a>` : ""}</div></div>
    <button class="btn ghost" onclick='ideaToDraft(${jsq("في مثل هذا اليوم: " + e.year)}, ${jsq(e.text + "\nالمصدر: " + e.url)}, ${jsq(e.linked_story?.id)})'>مسودة</button></div>`).join("");
  const eyes = (S.egypt_world_eyes || []).map(a => `<div class="row"><div class="when">${fmtAgo(a.published)}</div><div style="flex:1"><a href="${safeUrl(a.url)}" target="_blank" rel="noopener" dir="auto">${esc(a.title)}</a>
    <div class="meta">${esc(a.source)} · ${cName(a.pub_country) || esc(a.pub_country || "")} · ${LANG[a.lang] || esc(a.lang)} · <a href="${gtPage(a.url)}" target="_blank" rel="noopener">اقرأ بالعربي</a></div></div></div>`).join("");
  const abroad = (S.arabs_abroad || []).map(x => `<div class="row"><span class="trust-${x.trust}">●</span><div style="flex:1"><a href="javascript:openStory('${x.id}')">${esc(x.title)}</a>
    <div class="meta">${x.sources.map(a => srcLink(a.url, a.source)).join(" · ")} · ${TRUST[x.trust]}</div></div></div>`).join("");
  const nums = (S.number_of_day || []).map(n => `<div class="row"><b style="font-size:22px;color:var(--orange);min-width:110px" dir="auto">${esc(n.number)}</b><div style="flex:1"><span dir="auto">${esc(n.title)}</span><div class="meta">${srcLink(n.url, n.source)} · <a href="#/banner/num:${encodeURIComponent(n.number)}">صمّم كارت الرقم</a></div></div></div>`).join("");
  const ex = (d.explain || []).map(x => `<div class="panel"><b>${esc(x.title)}</b>${(x.qa || []).map(q => `<p><b style="color:var(--teal)">س: ${esc(q.q)}</b><br>ج: ${esc(q.a)}</p>`).join("")}
    <button class="btn ghost" onclick='ideaToDraft(${jsq("اشرحها في دقيقة: " + x.title)}, ${jsq((x.qa || []).map(q => "س: " + q.q + "\nج: " + q.a).join("\n\n"))}, ${jsq(x.story_id)})'>مسودة فيديو</button></div>`).join("");
  const qs = (d.questions || []).map(q => `<div class="row"><div style="flex:1">${esc(q.question)}</div>${D.byId[q.story_id] ? `<a href="javascript:openStory('${q.story_id}')">القصة</a>` : ""}</div>`).join("");
  const vid = (d.video_ideas || []).map(v => `<div class="panel"><b>${esc(v.idea)}</b><p><span class="tag o">الخطّاف</span> ${esc(v.hook)}</p><ol>${(v.scenes || []).map(x => `<li>${esc(x)}</li>`).join("")}</ol>
    <button class="btn ghost" onclick='ideaToDraft(${jsq("فكرة ريلز: " + v.idea)}, ${jsq("الخطاف: " + v.hook + "\n" + (v.scenes || []).map((x, i) => (i + 1) + ". " + x).join("\n"))}, ${jsq(v.story_id)})'>مسودة</button></div>`).join("");
  const op = (d.opinion || []).map(o => `<div class="row"><div style="flex:1"><b>${esc(o.topic)}</b><div class="meta">السؤال المركزي: ${esc(o.central_question)} · لماذا: ${esc(o.why)}</div></div></div>`).join("");
  const past = (D.archive.studio || []).slice(-10).reverse().map(x => `<a href="#/studio-day/${x}">${x}</a>`).join(" · ");
  const E = t => `<div class="empty">${t}</div>`;
  return `<h1>استوديو <em>المحتوى</em></h1><p class="sub">مواد جاهزة للتطوير من أخبار اليوم — كل عنصر بمصدره، ويتحول بضغطة إلى مسودة. ${d.date ? `مواد ${esc(d.date)}` : ""}</p>
  ${d.ai_note ? `<div class="note">${esc(d.ai_note)}</div>` : ""}
  <h2>في مثل هذا اليوم</h2><div class="panel">${otd || E("تُجمع كل صباح بعد 6:45 من Wikipedia.")}</div>
  <h2>مصر في عيون العالم (آخر 24 ساعة، وبحد أقصى 48)</h2><div class="note">ما نشرته وسائل إعلام غير مصرية وغير عربية عن مصر، بكل اللغات، منسوبًا لكل وسيلة.</div><div class="panel">${eyes || E("لا مواد حاليًا.")}</div>
  <h2>عرب ومصريون يصنعون الفرق</h2><div class="note">مرشحات آلية (قصص إنجاز يرد فيها ذكر مصريين أو عرب) — تحتاج تأكيدًا قبل الكتابة.</div><div class="panel">${abroad || E("لا مرشحات الآن.")}</div>
  <h2>رقم اليوم</h2><div class="panel">${nums || E("لا أرقام الآن.")}</div>
  <h2>اشرحها في دقيقة</h2><div class="grid g2">${ex || E("تُكتب كل صباح (تحتاج مفتاح GEMINI_API_KEY في GitHub).")}</div>
  <h2>سؤال اليوم للجمهور</h2><div class="panel">${qs || E("—")}</div>
  <h2>أفكار فيديو قصير</h2><div class="grid g2">${vid || E("—")}</div>
  <h2>أفكار مقالات الرأي</h2><div class="panel">${op || E("—")}</div>
  ${past ? `<h2>أرشيف الاستوديو</h2><div>${past}</div>` : ""}`;
};
VIEWS["studio-day"] = day => { load(`data/archive/studio/${day}.json`).then(x => { const keep = D.studio; D.studio = { daily: x }; $("#main").innerHTML = VIEWS.studio(); D.studio = keep; }).catch(() => $("#main").innerHTML = `<div class="empty">لا مواد لهذا اليوم.</div>`); return `<div class="loading">جارٍ التحميل…</div>`; };

/* ------------------------------------------------------------ اكتب المادة (قالب Cairo Globe) */
const CG_RULES = `أنت محرر في Cairo Globe (كايرو جلوب) — «صوت لمصر، وعين على العالم».
القواعد العامة (لا استثناء):
- لا تضف أي معلومة أو رقم أو تصريح غير موجود في النص المرفق.
- راجع الأسماء والمناصب والأرقام حرفًا حرفًا.
- لا علامات تعجب، ولا كلمات مثل «صادم» أو «لن تصدق». الأرقام غربية (13 وليس ١٣).
- إن نقص شيء (صورة، مصدر، تاريخ) فاكتبه سؤالًا في النهاية بدل التخمين.
- لا ينشر شيء إلا بموافقة المحرر.

■ الخبر للموقع: فصحى صحفية مبسطة، هرم مقلوب، لا يقل عن 400 كلمة (المستهدف 450–600) مع 3–4 عناوين فرعية. اجمع المعلومات المؤكدة من كل المصادر المذكورة وادمجها في خبر واحد بالنسب الصحيح. عنوان من 8 إلى 14 كلمة يبدأ بالفعل أو الفاعل الأهم + عنوان فرعي. المقدمة: من؟ ماذا؟ متى؟ أين؟ ثم التفاصيل والخلفية. ممنوع فقرة «لماذا يهم». اكتب «الكلمة المفتاحية» في أول سطر، وتظهر في العنوان وأول جملة وعنوانين فرعيين وتتكرر 5–7 مرات. في النهاية: القسم، و5 وسوم، ووصف SEO في 155 حرفًا.
■ بوست فيسبوك:
- سريع (أسلوب رويترز): جملة واحدة فيها الخبر كله، بلا إيموجي.
- مفصّل (أسلوب العربية): سطر عنوان، ثم #كايرو_جلوب + هاشتاج للموضوع، ثم 3 إلى 4 فقرات قبل كل منها 🟠: الخبر ← الخلفية ← التفاصيل ← الخطوة التالية.
- ترويجي (أسلوب الجارديان): «لا تفوّتوا [الاسم]» ← سطر المصداقية ← الموضوع في جملة ← «الرابط في أول تعليق».
- قصة إنسانية بالعامية المصرية وبأسلوب أحمد حمدي: «اللي في الصورة ده…» بالاسم واللقب الكامل ← «بس خلونا نتكلم عن…» ← «يعني…» ← فخر وتهنئة ← «وبالتوفيق والسداد دايمًا».
- لا رابط داخل البوست. اكتب نص «أول كومنت» منفصلًا. أي محتوى فيه عنف أو دم يبدأ بسطر: ⚠️ تحذير: محتوى قد يكون صادمًا. آخر سطر: «المصدر: …».
■ إنفوجراف/بنر: اختر القالب (البنر الإخباري، أو كارت العاجل، أو إنفو النقاط، أو إنفو الرقم، أو كارت الاقتباس) وقل لماذا. المقاس 1080×1350 (إنفو الرقم 1080×1080)، خط Cairo، أرضية #14151A، لون إشارة واحد: برتقالي #FF4D2E للعاجل والصراعات، أو تيل #11A89B للإنجازات والعلوم، أو لافندر #A99BFF للتحليل. صورة صحفية حقيقية تملأ العرض ويظهر فيها الجسم لا الوجه فقط، بلا نص محروق ولا شرائط سوداء. التوقيع: المصدر يمينًا، وشعار كايرو جلوب يسارًا، والشريط البرتقالي أسفل. أعطني: القالب وسببه، العنوان، الكلمة المفتاحية الملوّنة، النقاط أو الرقم أو الاقتباس، وصف الصورة المطلوبة.
■ ريلز: 1080×1920، من 20 إلى 45 ثانية، فكرة واحدة. سكريبت في جدول Markdown: الثانية | اللقطة | النص على الشاشة | التعليق الصوتي. أول 3 ثوانٍ جملة خطّاف على الشاشة. ترجمة محروقة بخط Cairo أبيض على الحبر والكلمة المفتاح بلون الإشارة. لقطات حقيقية فقط: لا رسوم ولا أنيميشن 2D ولا صور تبدو مولّدة بالذكاء الاصطناعي. آخر ثانيتين: كارت النهاية بالشعار و«صوت لمصر، وعين على العالم». ثم: وصف غلاف الريلز، وكابشن الريلز، وأدوات مجانية بالكامل بخطوات للمبتدئين.`;
const MODES = { ready: "خبر جاهز", verify: "معلومة أتحقق منها", own: "مادتي الخاصة" };
const OUTS = { site: "خبر للموقع", fb: "بوست فيسبوك", info: "إنفوجراف", reels: "ريلز" };
const POSTS = { auto: "اختاره أنت", quick: "سريع", detailed: "مفصّل", promo: "ترويجي", human: "قصة إنسانية" };
function storyMaterial(s) {
  return `العنوان: ${s.title_ar || s.title}${s.title_ar && s.title_ar !== s.title ? `\nالعنوان الأصلي: ${s.title}` : ""}\n${s.summary ? "الملخص: " + s.summary + "\n" : ""}المصادر:\n` +
    s.articles.slice(0, 8).map(a => `- ${a.source}: ${a.title} (${a.url}) ${a.published?.slice(0, 16) || ""}`).join("\n");
}
VIEWS.write = (arg) => {
  let s = null, d = null;
  if (arg?.startsWith("draft:")) d = store.get("drafts", {})[arg.slice(6)];
  else if (arg) s = D.byId[arg] || store.get("saved_snap", {})[arg];
  const f = store.get("write_form", { mode: "ready", outs: ["site", "fb"], post: "auto" });
  const text = d ? (d.text || "") : s ? storyMaterial(s) : "";
  const tab = d?.tab || (s ? primaryTab(s) : "");
  return `<h1>اكتب <em>المادة</em></h1><p class="sub">قالب Cairo Globe: خبر للموقع + بوست فيسبوك + إنفوجراف + ريلز — بالقواعد التحريرية كاملة.</p>
  <div class="panel"><div class="filters"><label>نوع الطلب <select id="wmode">${Object.entries(MODES).map(([k, t]) => `<option value="${k}" ${f.mode === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
  <label>نوع البوست <select id="wpost">${Object.entries(POSTS).map(([k, t]) => `<option value="${k}" ${f.post === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
  <label>القسم <select id="wtab"><option value="">اختاره أنت</option>${getTabs().map(t => `<option value="${t.id}" ${tab === t.id ? "selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label></div>
  <div class="filters">المطلوب: ${Object.entries(OUTS).map(([k, t]) => `<label><input type="checkbox" class="wout" value="${k}" ${f.outs.includes(k) ? "checked" : ""}> ${t}</label>`).join(" ")}</div>
  <div class="filters"><input id="wsrc" placeholder="المصدر: اسم الوكالة أو الجهة" style="min-width:260px" value="${esc(s?.articles?.[0]?.source || "")}"><input id="wlink" placeholder="الرابط (لأول كومنت)" style="min-width:320px" value="${esc(s?.articles?.[0]?.url || "")}"></div>
  <textarea id="wtext" style="min-height:200px" placeholder="الصق هنا الخبر، أو المعلومة اللي عاوز تتحقق منها، أو مادتك">${esc(text)}</textarea>
  <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="wgo" onclick="runWrite()">نفّذ</button>
  <button class="btn ghost" onclick="location.hash='#/banner'">صمّم البنر</button></div>
  <div class="note">«معلومة أتحقق منها» تبحث في Google عبر Gemini وتعطيك «بطاقة تحقق» بالمصادر قبل أي كتابة. «مادتي الخاصة» تصحح اللغة وترتب فقط، وتُعلَّم «خاص — كايرو جلوب».</div></div>
  <h2>النتيجة</h2><div id="wsources"></div><textarea id="wout" style="min-height:520px" placeholder="ستظهر النتيجة هنا — وتستطيع تعديلها بالكامل.">${esc(d?.result || "")}</textarea>
  <div class="filters" style="margin-top:10px"><select id="wstatus">${STATUSES.map(x => `<option ${d?.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
  <button class="btn teal" onclick="saveWrite('${d?.id || ""}','${s?.id || ""}')">حفظ كمسودة</button><button class="btn ghost" onclick="navigator.clipboard.writeText($('#wout').value);toast('نُسخ')">نسخ</button></div>`;
};
window.toWrite = id => { $("#drawer").hidden = true; location.hash = "#/write/" + id; };
const STATUSES = ["مسودة", "قيد المراجعة", "معتمد", "منشور", "مؤجل"];
window.runWrite = async () => {
  const mode = $("#wmode").value, post = $("#wpost").value, outs = [...document.querySelectorAll(".wout:checked")].map(x => x.value), tab = $("#wtab").value;
  store.set("write_form", { mode, outs, post });
  const txt = $("#wtext").value.trim(); if (!txt) { toast("الصق النص أولًا"); return; }
  const b = $("#wgo"); b.disabled = true; b.textContent = "جارٍ التنفيذ…"; $("#wsources").innerHTML = "";
  const req = `نوع الطلب: ${MODES[mode]}\nالمطلوب: ${outs.map(o => OUTS[o]).join(" + ") || "الكل"}\nنوع البوست: ${POSTS[post]}\nالقسم: ${tab ? tabName(tab) : "اختره أنت"}\nالمصدر: ${$("#wsrc").value || "غير محدد"}\nالرابط (لأول كومنت): ${$("#wlink").value || "لا يوجد"}\n\n━━ النص ━━\n${txt}`;
  const modeRule = {
    ready: "خبر جاهز: حوّله للأشكال المطلوبة فقط، وانسب أي تصريح خاص لمنصته («في تصريحات لـ…»).",
    verify: "معلومة أتحقق منها: ابحث في مصادر حقيقية (الجهة الرسمية، ثم الوكالات، ثم الصحف الكبرى). ابدأ بـ«بطاقة تحقق»: الحكم (مؤكدة / مؤكدة جزئيًا / غير مؤكدة / مضللة)، وما تأكد وما لم يتأكد، والمصادر بالاسم والتاريخ والرابط، وأي تعارض. المعلومة مؤكدة فقط إن وُجد مصدر رسمي أو مصدران مستقلان. ثم اكتب الجزء المؤكد فقط في الأشكال المطلوبة. وإن كانت مضللة فاقترح بوست تصحيح.",
    own: "مادتي الخاصة: أخرجها في شكلها النهائي؛ صحح اللغة ورتب واختصر التكرار دون إضافة معلومة أو تغيير صوت الكاتب. علّمها «خاص — كايرو جلوب». إن وُجدت جملة غامضة فاسأل عنها في النهاية."
  }[mode];
  try {
    const r = await geminiFull(CG_RULES + "\n\n━━ حسب نوع الطلب ━━\n" + modeRule + "\n\n━━ الطلب ━━\n" + req, { search: mode === "verify" });
    const o = $("#wout"); o.value = r.text;
    if (r.sources.length) $("#wsources").innerHTML = `<div class="panel"><b>المصادر التي وجدها البحث</b>${r.sources.map(x => `<div class="row">${srcLink(x.uri, x.title)}</div>`).join("")}</div>`;
    else if (mode === "verify") $("#wsources").innerHTML = `<div class="warn">لم يُرجع البحث مصادر — لا تعتبر المعلومة مؤكدة.</div>`;
  } catch (e) { toast("خطأ: " + e.message); }
  b.disabled = false; b.textContent = "نفّذ";
};
window.saveWrite = (draftId, storyId) => {
  const dr = store.get("drafts", {}); const id = draftId || storyId || ("w-" + Date.now().toString(36)); const d = dr[id] || {};
  const out = $("#wout").value, first = (out.split("\n").find(l => l.trim() && !l.startsWith("■")) || "مادة بلا عنوان").replace(/^[#*\s]+/, "").slice(0, 120);
  dr[id] = { ...d, id, title: d.title || first, text: $("#wtext").value, result: out, tab: $("#wtab").value, status: $("#wstatus").value, updated: new Date().toISOString(), story: storyId || d.story || null };
  store.set("drafts", dr); if (storyId && D.byId[storyId]) { const snap = store.get("saved_snap", {}); snap[storyId] = D.byId[storyId]; store.set("saved_snap", snap); }
  toast("حُفظت في هذا المتصفح"); if (!draftId) location.hash = "#/write/draft:" + id;
};
async function geminiFull(prompt, { search = false } = {}) {
  const j = await geminiRaw(prompt, { search });
  const c = j.candidates?.[0] || {};
  const sources = (c.groundingMetadata?.groundingChunks || []).map(g => g.web).filter(Boolean);
  return { text: c.content?.parts?.map(p => p.text).filter(Boolean).join("") || "", sources };
}

/* ------------------------------------------------------------ مصمم البنر (Canvas) */
const ACC = { orange: ["#FF4D2E", "عاجل وصراعات"], teal: ["#11A89B", "إنجازات وعلوم"], lav: ["#A99BFF", "تحليل"] };
const SIZES = { banner: [1080, 1350, "البنر الإخباري 1080×1350"], points: [1080, 1350, "إنفو النقاط 1080×1350 (أكثر من نقطة)"], breaking: [1080, 1350, "كارت العاجل 1080×1350"], number: [1080, 1080, "إنفو الرقم 1080×1080"], quote: [1080, 1350, "كارت الاقتباس 1080×1350"], reels: [1080, 1920, "غلاف ريلز 1080×1920"] };
VIEWS.editor = (arg) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><h1 style="margin:0">محرر <em>البنرات</em></h1><a class="btn ghost" href="editor.html${arg ? "?p=" + arg : ""}" target="_blank">افتحه في شاشة كاملة ↗</a></div>
  <iframe src="editor.html${arg ? "?p=" + arg : ""}" title="محرر البنرات" style="width:100%;height:calc(100vh - 120px);min-height:640px;border:1px solid #2F323C;border-radius:12px;background:#0e0f13"></iframe>`;
VIEWS.banner = (arg) => {
  const pre = arg?.startsWith("num:") ? decodeURIComponent(arg.slice(4)) : "";
  return `<h1>مصمم <em>البنر</em></h1><p class="sub">بهوية Cairo Globe: خط Cairo، أرضية الحبر، لون إشارة واحد، المصدر يمينًا والشعار يسارًا والشريط تحت.</p>
  <div class="grid g2"><div class="panel">
   <div class="filters"><label>القالب <select id="bt">${Object.entries(SIZES).map(([k, v]) => `<option value="${k}" ${pre && k === "number" ? "selected" : ""}>${v[2]}</option>`).join("")}</select></label>
   <label>لون الإشارة <select id="ba">${Object.entries(ACC).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join("")}</select></label></div>
   <label>الصورة الصحفية (حقيقية ومرخّصة) <input type="file" id="bimg" accept="image/*"></label>
   <div class="filters" style="margin-top:8px"><label>موضع الصورة رأسيًا <input type="range" id="bpos" min="0" max="100" value="20"></label></div>
   <input id="bsec" placeholder="القسم/الجهة في الصندوق (مثال: مصر · عاجل)" style="width:100%;margin:6px 0">
   ${pre ? `<input id="bnum" value="${esc(pre)}" style="width:100%;margin:6px 0" placeholder="الرقم">` : `<input id="bnum" placeholder="الرقم (لإنفو الرقم فقط)" style="width:100%;margin:6px 0">`}
   <textarea id="bh" style="min-height:90px" placeholder="العنوان أو النص أو الاقتباس"></textarea>
   <div id="bpoints" style="display:none;margin:6px 0"><b>النقاط</b> <span class="meta">(حتى 10 نقاط — كل نقطة في خانة)</span><div id="bplist"></div>
    <button class="btn ghost" type="button" onclick="addPoint()">+ إضافة نقطة</button></div>
   <input id="bk" placeholder="الكلمات المفتاحية الملوّنة — افصل بينها بفاصلة (تتلوّن في العنوان والنقاط)" style="width:100%;margin:6px 0">
   <input id="bname" placeholder="اسم صاحب الاقتباس ولقبه (للاقتباس فقط)" style="width:100%;margin:6px 0">
   <input id="bsrc" placeholder="المصدر (يظهر يمين التوقيع)" style="width:100%;margin:6px 0">
   <div style="display:flex;gap:8px"><button class="btn" onclick="drawBanner()">معاينة</button><button class="btn teal" onclick="downloadBanner()">تحميل PNG</button></div>
   <div class="note">الصورة تُعرض بعرض البنر كاملًا (بلا شرائط سوداء ولا خلفية مموهة). حرّك «موضع الصورة» ليظهر الجسم لا الوجه فقط. لا تستخدم صورة عليها نص محروق.</div>
  </div><div><canvas id="bc" style="width:100%;max-width:520px;border-radius:12px;background:#14151A"></canvas></div></div>`;
};
let BPOINTS = ["", "", ""];
function renderPoints() {
  const box = $("#bplist"); if (!box) return;
  box.innerHTML = BPOINTS.map((p, i) => `<div style="display:flex;gap:6px;margin:6px 0;align-items:center"><span style="color:var(--orange);font-weight:800">${i + 1}</span>
    <input value="${esc(p)}" placeholder="النقطة ${i + 1}" style="flex:1" oninput="BPOINTS[${i}]=this.value;drawBanner()">
    <button class="btn ghost" type="button" title="أعلى" onclick="movePoint(${i},-1)">▲</button><button class="btn ghost" type="button" title="أسفل" onclick="movePoint(${i},1)">▼</button>
    <button class="btn ghost" type="button" title="حذف" onclick="delPoint(${i})">✕</button></div>`).join("");
}
window.addPoint = () => { if (BPOINTS.length >= 10) { toast("الحد الأقصى 10 نقاط"); return; } BPOINTS.push(""); renderPoints(); $("#bplist").lastElementChild?.querySelector("input")?.focus(); };
window.delPoint = i => { BPOINTS.splice(i, 1); if (!BPOINTS.length) BPOINTS.push(""); renderPoints(); drawBanner(); };
window.movePoint = (i, d) => { const j = i + d; if (j < 0 || j >= BPOINTS.length) return; [BPOINTS[i], BPOINTS[j]] = [BPOINTS[j], BPOINTS[i]]; renderPoints(); drawBanner(); };
function togglePointsUI() { const on = $("#bt").value === "points"; $("#bpoints").style.display = on ? "block" : "none"; $("#bh").placeholder = on ? "العنوان (سطران بحد أقصى)" : "العنوان أو النص أو الاقتباس"; }
AFTER.banner = () => { renderPoints(); togglePointsUI(); $("#bt").addEventListener("change", togglePointsUI); ["bt", "ba", "bpos", "bsec", "bnum", "bh", "bk", "bname", "bsrc"].forEach(id => $("#" + id)?.addEventListener("input", () => drawBanner())); $("#bimg").addEventListener("change", e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { BIMG = im; drawBanner(); }; im.src = URL.createObjectURL(f); }); drawBanner(); };
let BIMG = null;
function wrapLines(ctx, text, maxW) {
  const out = []; (text || "").split("\n").forEach(par => { let line = ""; par.split(/\s+/).forEach(w => { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); });
  return out;
}
function drawRich(ctx, line, xRight, y, key, accent) {
  // تلوين كلمات العبارة المفتاحية حتى لو انقسمت على سطرين
  const kw = new Set((key || "").split(/[\s،,]+/).filter(Boolean));
  ctx.direction = "rtl"; ctx.textAlign = "right"; let x = xRight; const sp = ctx.measureText(" ").width;
  line.split(" ").forEach(w => { ctx.fillStyle = kw.has(w) ? accent : "#F4F1EA"; ctx.fillText(w, x, y); x -= ctx.measureText(w).width + sp; });
}
window.drawBanner = async () => {
  const c = $("#bc"); if (!c) return;
  try { await document.fonts.load("800 60px Cairo"); await document.fonts.load("600 30px Cairo"); } catch { }
  const t = $("#bt").value, [W, H] = SIZES[t], acc = ACC[$("#ba").value][0];
  c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#14151A"; x.fillRect(0, 0, W, H);
  const photoH = t === "points" ? Math.round(H * 0.42) : t === "number" ? Math.round(H * 0.45) : t === "reels" ? Math.round(H * 0.62) : Math.round(H * 0.56);
  if (BIMG) {
    let sc = W / BIMG.width; if (BIMG.height * sc < photoH) sc = photoH / BIMG.height;   // يملأ العرض كاملًا دائمًا — بلا شرائط
    const dw = BIMG.width * sc, dh = BIMG.height * sc, pos = +$("#bpos").value / 100;
    x.save(); x.beginPath(); x.rect(0, 0, W, photoH); x.clip();
    x.drawImage(BIMG, (W - dw) / 2, -(dh - photoH) * pos, dw, dh); x.restore();
    const g = x.createLinearGradient(0, photoH * 0.55, 0, photoH + 2); g.addColorStop(0, "rgba(20,21,26,0)"); g.addColorStop(1, "rgba(20,21,26,1)");
    x.fillStyle = g; x.fillRect(0, 0, W, photoH + 2);
  } else { x.fillStyle = "#1E2028"; x.fillRect(0, 0, W, photoH); x.fillStyle = "#8A8C96"; x.font = "600 30px Cairo"; x.textAlign = "center"; x.fillText("ارفع صورة صحفية حقيقية", W / 2, photoH / 2); }
  x.direction = "rtl"; x.textAlign = "right"; const R = W - 64;
  // صندوق القسم
  const sec = $("#bsec").value.trim() || (t === "breaking" ? "عاجل" : "");
  let y = photoH - 20;
  if (sec) { x.font = "800 34px Cairo"; const sw = x.measureText(sec).width + 44; x.fillStyle = acc; roundRect(x, R - sw, y - 58, sw, 58, 12); x.fill(); x.fillStyle = "#fff"; x.fillText(sec, R - 22, y - 16); }
  y += 40;
  if (t === "points") {
    // العنوان (سطران) ثم عمود النقاط — يصغر الخط تلقائيًا حتى تتسع كل النقاط فوق التوقيع
    const pts = BPOINTS.map(p => p.trim()).filter(Boolean).slice(0, 10), maxY = H - 150, key = $("#bk").value;
    x.font = "800 60px Cairo"; wrapLines(x, $("#bh").value, W - 128).slice(0, 2).forEach(l => { y += 84; drawRich(x, l, R, y, key, acc); });
    y += 26; x.fillStyle = acc; x.fillRect(R - 90, y, 90, 6); y += 14;
    let fs = 36, lines;
    for (; fs >= 22; fs -= 2) {
      x.font = `600 ${fs}px Cairo`;
      lines = pts.map(p => wrapLines(x, p, W - 128 - fs * 1.4));
      const h = lines.reduce((a, l) => a + l.length * fs * 1.6 + fs * 0.55, 0);
      if (y + h <= maxY) break;
    }
    lines.forEach(ls => {
      y += fs * 0.55;
      ls.forEach((l, k) => { y += fs * 1.6; if (k === 0) { x.fillStyle = acc; x.fillRect(R - fs * 0.55, y - fs * 0.62, fs * 0.5, fs * 0.5); } drawRich(x, l, R - fs * 1.1, y, key, acc); });
    });
  } else if (t === "number") {
    x.font = "900 150px Cairo"; x.fillStyle = acc; x.fillText($("#bnum").value || "0", R, y + 120); y += 170;
    x.font = "700 44px Cairo"; wrapLines(x, $("#bh").value, W - 128).slice(0, 4).forEach(l => { y += 64; drawRich(x, l, R, y, $("#bk").value, acc); });
  } else if (t === "quote") {
    x.font = "900 140px Cairo"; x.fillStyle = acc; x.fillText("”", R, y + 90);
    x.font = "700 52px Cairo"; y += 70; wrapLines(x, $("#bh").value, W - 128).slice(0, 6).forEach(l => { y += 74; drawRich(x, l, R, y, $("#bk").value, acc); });
    if ($("#bname").value) { y += 40; x.fillStyle = acc; x.fillRect(R - 90, y, 90, 6); y += 56; x.font = "700 34px Cairo"; x.fillStyle = "#F4F1EA"; x.fillText($("#bname").value, R, y); }
  } else {
    const fs = t === "reels" ? 64 : 66; x.font = `800 ${fs}px Cairo`;
    wrapLines(x, $("#bh").value, W - 128).slice(0, t === "reels" ? 6 : 5).forEach(l => { y += fs * 1.45; drawRich(x, l, R, y, $("#bk").value, acc); });
  }
  // المثلثان والتوقيع والشريط
  // الشعار الثابت أعلى اليسار، والتذييل الموحّد: المصدر + cairoglobe.com يمينًا والشعار يسارًا
  if (typeof cgMark === "function") { cgMark(x, 52, 44, 60); x.fillStyle = "#2F323C"; x.fillRect(64, H - 140, W - 128, 2); cgFooter(x, W, H, { source: $("#bsrc").value }); }
};
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
window.downloadBanner = () => { drawBanner().then(() => { const a = document.createElement("a"); a.download = `cairo-globe-${$("#bt").value}-${Date.now()}.png`; a.href = $("#bc").toDataURL("image/png"); a.click(); }); };

/* ------------------------------------------------------------ الفيديوهات الأكثر انتشارًا */
const nfmt = n => n >= 1e9 ? (n / 1e9).toFixed(1) + " مليار" : n >= 1e6 ? (n / 1e6).toFixed(1) + " مليون" : n >= 1e3 ? Math.round(n / 1e3) + " ألف" : String(n || 0);
const dfmt = s => s == null ? "" : s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
VIEW_STATE.videos = { scope: "global", region: "", sort: "spread", news: false, shorts: "all" };
const VSORT = { spread: "الأوسع انتشارًا (عدد الدول)", vph: "الأسرع صعودًا (مشاهدات/ساعة)", views: "الأكثر مشاهدة", recent: "الأحدث" };
function videoList() {
  const v = VIEW_STATE.videos; let L = (D.videos?.videos || []).slice();
  if (v.scope === "egypt") L = L.filter(x => x.regions.some(r => r.code === "EG"));
  if (v.scope === "arab") L = L.filter(x => x.arab);
  if (v.scope === "world") L = L.filter(x => x.regions.some(r => !D.cby[r.code]?.arab));
  if (v.scope === "region" && v.region) L = L.filter(x => x.regions.some(r => r.code === v.region)).sort((a, b) => a.regions.find(r => r.code === v.region).rank - b.regions.find(r => r.code === v.region).rank);
  if (v.news) L = L.filter(x => x.news);
  if (v.shorts === "short") L = L.filter(x => x.duration != null && x.duration <= 180);
  if (v.shorts === "long") L = L.filter(x => x.duration == null || x.duration > 180);
  if (!(v.scope === "region" && v.region)) {
    const k = { spread: (a, b) => b.spread - a.spread || b.score - a.score, vph: (a, b) => b.views_per_hour - a.views_per_hour, views: (a, b) => b.views - a.views, recent: (a, b) => new Date(b.published) - new Date(a.published) }[v.sort];
    L.sort(k);
  }
  return L.slice(0, 80);
}
function videoCard(x, i) {
  const tr = TR.get()["yt:" + x.id];
  const t = isAr(x.title) ? x.title : tr?.t;
  return `<article class="card"><div class="rank">${i + 1}</div><div class="body">
  <h3><a href="${safeUrl(x.url)}" target="_blank" rel="noopener"><bdi>${esc(t || x.title)}</bdi></a>${t && t !== x.title ? `<span class="orig" dir="auto">${esc(x.title)}</span>` : ""}</h3>
  <div class="meta"><span>${esc(x.channel || "")}</span><span>· ${fmtAgo(x.published)}</span>${x.duration != null ? `<span>· ${dfmt(x.duration)}${x.duration <= 180 ? " (قصير)" : ""}</span>` : ""}${x.news ? `<span class="tag o">أخبار وسياسة</span>` : ""}</div>
  <div class="meta"><b style="color:var(--orange)">${nfmt(x.views)} مشاهدة</b><span>· ${nfmt(x.views_per_hour)} مشاهدة/ساعة${x.vph_estimated ? " (تقدير)" : ""}</span><span>· ${nfmt(x.likes)} إعجاب</span><span>· ${nfmt(x.comments)} تعليق</span></div>
  <div class="meta">رائج في ${x.spread} ${x.spread > 10 ? "دولة" : x.spread > 2 ? "دول" : x.spread === 2 ? "دولتين" : "دولة"}: ${x.regions.slice(0, 8).map(r => `${esc(cName(r.code))} (#${r.rank})`).join("، ")}${x.regions.length > 8 ? "…" : ""}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
   <a class="btn" href="${safeUrl(x.url)}" target="_blank" rel="noopener">شاهد على يوتيوب</a>
   ${!t ? `<button class="btn ghost" onclick="translateVideo('${x.id}', this)">ترجم العنوان</button>` : ""}
   <button class="btn ghost" onclick='ideaToDraft(${jsq("فيديو منتشر: " + (t || x.title))}, ${jsq(`فيديو منتشر على يوتيوب\nالعنوان: ${x.title}\nالقناة: ${x.channel}\nالرابط: ${x.url}\nالمشاهدات: ${x.views} — رائج في: ${x.regions.map(r => r.code).join(", ")}\nنُشر: ${x.published}`)}, "")'>اكتب عنه</button>
  </div></div>${x.thumb ? `<a href="${safeUrl(x.url)}" target="_blank" rel="noopener"><img loading="lazy" src="${safeUrl(x.thumb)}" alt="" referrerpolicy="no-referrer"></a>` : ""}</article>`;
}
window.translateVideo = async (id, btn) => {
  const x = (D.videos?.videos || []).find(v => v.id === id); if (!x) return;
  if (!store.get("gemini_key", "")) { window.open(gtText(x.title), "_blank", "noopener"); return; }
  btn.disabled = true; btn.textContent = "جارٍ الترجمة…";
  try { await translateBatch([{ id: "yt:" + id, title: x.title, summary: "" }]); route(); } catch (e) { toast("خطأ: " + e.message); btn.disabled = false; btn.textContent = "ترجم العنوان"; }
};
VIEWS.videos = () => {
  const V = D.videos, v = VIEW_STATE.videos;
  const head = `<h1>الفيديوهات <em>الأكثر انتشارًا</em></h1><p class="sub">الأكثر رواجًا على يوتيوب عالميًا وفي ${(V?.regions || []).length} دولة، مع قسم «أخبار وسياسة» · ${nfmt(V?.total_seen || 0)} فيديو مرصود · آخر تحديث ${fmtAgo(V?.generated_at)}</p>`;
  if (!V || !V.enabled) return head + `<div class="warn">هذه الشاشة تحتاج مفتاح YouTube المجاني (YOUTUBE_API_KEY) في GitHub Secrets، وسطرًا واحدًا في ملف التشغيل. بعد إضافته تظهر الفيديوهات في التشغيل التالي.</div>
    <div class="note">لا تتوفر بيانات انتشار مجانية لتيك توك وفيسبوك وX — واجهاتها مغلقة أو مدفوعة.</div>`;
  const b = (on, js, t) => `<button class="btn ${on ? "" : "ghost"}" onclick="${js};route()">${t}</button>`;
  const regs = (V.regions || []).slice().sort((a, b) => cName(a).localeCompare(cName(b), "ar")).map(k => `<option value="${k}" ${v.region === k ? "selected" : ""}>${esc(cName(k))}</option>`).join("");
  const L = v.scope === "countries" ? [] : videoList();
  const scopes = `<div class="filters">${b(v.scope === "global", "VIEW_STATE.videos.scope='global'", "عالمي")}${b(v.scope === "egypt", "VIEW_STATE.videos.scope='egypt'", "مصر")}${b(v.scope === "arab", "VIEW_STATE.videos.scope='arab'", "العالم العربي")}${b(v.scope === "world", "VIEW_STATE.videos.scope='world'", "خارج المنطقة العربية")}${b(v.scope === "countries", "VIEW_STATE.videos.scope='countries'", "كل دولة على حدة")}
    <select onchange="VIEW_STATE.videos.scope=this.value?'region':'global';VIEW_STATE.videos.region=this.value;route()"><option value="">دولة معيّنة…</option>${regs}</select></div>`;
  const note = `<div class="note">الفيديوهات للرصد والمرجعية فقط: لا تُعاد نشرها أو تُقتطع منها لقطات دون إذن صاحبها. «مشاهدات/ساعة» تُحسب من الفرق بين تشغيلين؛ وفي أول ظهور للفيديو تكون تقديرًا من متوسط ما منذ نشره.</div>`;
  if (v.scope === "countries") return head + scopes + note + countriesGrid();
  return head + scopes + `${v.scope === "region" ? `<div class="sub">الترتيب كما في قائمة «الرائج» في ${esc(cName(v.region))}</div>` : `<div class="filters">${Object.entries(VSORT).map(([k, t]) => b(v.sort === k, `VIEW_STATE.videos.sort='${k}'`, t)).join("")}</div>`}
  <div class="filters">${b(v.news, "VIEW_STATE.videos.news=!VIEW_STATE.videos.news", "أخبار وسياسة فقط")}${b(v.shorts === "all", "VIEW_STATE.videos.shorts='all'", "كل الأطوال")}${b(v.shorts === "short", "VIEW_STATE.videos.shorts='short'", "قصيرة (3 دقائق أو أقل)")}${b(v.shorts === "long", "VIEW_STATE.videos.shorts='long'", "طويلة")}</div>
  ${note}<div class="list">${L.map(videoCard).join("") || `<div class="empty">لا فيديوهات بهذه التصفية.</div>`}</div>`;
};
function countriesGrid() {
  const V = D.videos, byId = Object.fromEntries((V.videos || []).map(x => [x.id, x])), q = (VIEW_STATE.videos.q || "").trim();
  const order = k => k === "EG" ? 0 : D.cby[k]?.arab ? 1 : 2;
  const codes = Object.keys(V.by_region || {}).filter(k => !q || cName(k).includes(q) || (D.cby[k]?.en || "").toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order(a) - order(b) || cName(a).localeCompare(cName(b), "ar"));
  const mini = (x, i) => { const t = isAr(x.title) ? x.title : TR.get()["yt:" + x.id]?.t || x.title;
    return `<div class="row"><b style="color:var(--orange);min-width:18px">${i + 1}</b>${x.thumb ? `<img src="${safeUrl(x.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:96px;height:54px;object-fit:cover;border-radius:6px">` : ""}
    <div style="flex:1;min-width:0"><a href="${safeUrl(x.url)}" target="_blank" rel="noopener" dir="auto" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t)}</a><div class="meta">${esc(x.channel || "")} · ${nfmt(x.views)} مشاهدة</div></div></div>`; };
  return `<div class="filters"><input id="vq" placeholder="ابحث عن دولة…" value="${esc(q)}" style="min-width:260px" oninput="VIEW_STATE.videos.q=this.value;clearTimeout(window._vq);window._vq=setTimeout(()=>{route();const e=$('#vq');e.focus();e.setSelectionRange(e.value.length,e.value.length)},350)"></div>
  <div class="grid g2">${codes.map(k => `<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center"><h3 style="margin:0">${esc(cName(k))}</h3>
   <a href="javascript:VIEW_STATE.videos.scope='region';VIEW_STATE.videos.region='${k}';route()">الأول حتى العاشر ←</a></div>
   ${(V.by_region[k] || []).slice(0, 3).map(id => byId[id]).filter(Boolean).map(mini).join("")}</div>`).join("") || `<div class="empty">لا دول مطابقة.</div>`}</div>`;
}

/* ------------------------------------------------------------ المنشور فعلًا (للخريطة العامة) */
VIEWS.published = () => {
  const P = store.get("published", []);
  return `<h1>المنشور على <em>الموقع</em></h1><p class="sub">سجّل هنا كل مادة نُشرت فعلًا على Cairo Globe — هذه القائمة وحدها هي ما تعرضه الخريطة العامة للجمهور.</p>
  <div class="panel"><div class="filters"><input id="pt" placeholder="عنوان المادة المنشورة" style="min-width:320px"><input id="pu" placeholder="رابطها على موقع Cairo Globe" style="min-width:300px">
  <select id="pc" multiple size="5">${D.countries.slice().sort((a, b) => a.ar.localeCompare(b.ar, "ar")).map(c => `<option value="${c.code}">${esc(c.ar)}</option>`).join("")}</select>
  <select id="ptab">${getTabs().map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join("")}</select>
  <button class="btn" onclick="addPublished()">إضافة</button></div></div>
  <div class="panel" style="margin-top:12px">${P.map((p, i) => `<div class="row"><div style="flex:1"><a href="${safeUrl(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a><div class="meta">${esc(tabName(p.tab))} · ${p.countries.map(cName).join("، ")} · ${fmtDate(p.date)}</div></div><button class="btn ghost" onclick="delPublished(${i})">حذف</button></div>`).join("") || `<div class="empty">لا مواد مسجلة بعد.</div>`}</div>
  <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn teal" onclick="exportPublished()">تنزيل published.json</button><a class="btn ghost" href="public-map.html" target="_blank">معاينة الخريطة العامة</a></div>
  <div class="note">لتحديث الخريطة العامة: نزّل الملف وارفعه داخل مجلد docs/data في GitHub (مكان القديم). عند ربط النظام بنظام إدارة محتوى الموقع لاحقًا ستتم هذه الخطوة تلقائيًا.</div>`;
};
window.addPublished = () => { const t = $("#pt").value.trim(), u = $("#pu").value.trim(), cs = [...$("#pc").selectedOptions].map(o => o.value); if (!t || !/^https?:\/\//.test(u) || !cs.length) { toast("أدخل العنوان والرابط واختر دولة واحدة على الأقل"); return; } const P = store.get("published", []); P.unshift({ title: t, url: u, countries: cs, tab: $("#ptab").value, date: new Date().toISOString() }); store.set("published", P); route(); };
window.delPublished = i => { const P = store.get("published", []); P.splice(i, 1); store.set("published", P); route(); };
window.exportPublished = () => { const b = new Blob([JSON.stringify({ updated: new Date().toISOString(), items: store.get("published", []) }, null, 1)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "published.json"; a.click(); };

/* ------------------------------------------------------------ إعداد التبويبات */
function tabsSettings() {
  const T = getTabs();
  return `<h2>تبويبات Cairo Globe</h2><div class="note">غيّر الأسماء والترتيب، أو أخفِ تبويبًا، أو أضف تبويبًا جديدًا بكلمات مفتاحية — دون إعادة بناء النظام. (تُحفظ في هذا المتصفح.)</div>
  <div class="panel">${T.map((t, i) => `<div class="row"><input value="${esc(t.name)}" onchange="tabEdit(${i},'name',this.value)" style="flex:1">
   ${TAB_DEFAULT.some(d => d.id === t.id) ? "" : `<input value="${esc((t.keywords || []).join("، "))}" placeholder="كلمات مفتاحية مفصولة بفاصلة" onchange="tabEdit(${i},'keywords',this.value)" style="flex:1">`}
   <label><input type="checkbox" ${t.hidden ? "" : "checked"} onchange="tabEdit(${i},'hidden',!this.checked)"> ظاهر</label>
   <button class="btn ghost" onclick="tabMove(${i},-1)">▲</button><button class="btn ghost" onclick="tabMove(${i},1)">▼</button>
   ${TAB_DEFAULT.some(d => d.id === t.id) ? "" : `<button class="btn ghost" onclick="tabDel(${i})">حذف</button>`}</div>`).join("")}
  <div class="filters" style="margin-top:10px"><input id="ntab" placeholder="اسم تبويب جديد"><input id="nkw" placeholder="كلماته المفتاحية (عربي/إنجليزي) مفصولة بفاصلة" style="min-width:320px"><button class="btn" onclick="tabAdd()">إضافة</button>
  <button class="btn ghost" onclick="store.set('tabs',null);localStorage.removeItem('cg_tabs');route()">استعادة الافتراضي</button></div></div>`;
}
window.tabEdit = (i, k, v) => { const T = getTabs(); T[i][k] = k === "keywords" ? v.split(/[،,]/).map(x => x.trim()).filter(Boolean) : v; store.set("tabs", T); };
window.tabMove = (i, d) => { const T = getTabs(); const j = i + d; if (j < 0 || j >= T.length) return; [T[i], T[j]] = [T[j], T[i]]; store.set("tabs", T); route(); };
window.tabDel = i => { const T = getTabs(); T.splice(i, 1); store.set("tabs", T); route(); };
window.tabAdd = () => { const n = $("#ntab").value.trim(); if (!n) return; const T = getTabs(); T.push({ id: "c" + Date.now().toString(36), name: n, min: 0, keywords: $("#nkw").value.split(/[،,]/).map(x => x.trim()).filter(Boolean) }); store.set("tabs", T); route(); };

/* ------------------------------------------------------------ أخرى */
VIEWS.saved = () => { const ids = store.get("saved", []), snap = store.get("saved_snap", {}); return `<h1>SAVED <em>STORIES</em></h1>${cards(ids.map(i => D.byId[i] || snap[i]).filter(Boolean))}`; };
VIEWS.media = () => `<h1>MEDIA <em>LIBRARY</em></h1><div class="warn">هذه الوحدة لم تُبنَ بعد (المرحلة الرابعة). الخطة: البحث في Wikimedia Commons وNASA Image Library وأرشيفات Public Domain مع عرض المالك ونوع الترخيص وهل الاستخدام التجاري مسموح. ظهور صورة على الإنترنت ليس إذنًا باستخدامها — الصور المصغّرة في القصص الحالية للعرض الداخلي فقط وليست مرخّصة للنشر.</div>`;
VIEWS.archive = () => `<h1><em>الأرشيف</em></h1><p class="sub">يُحفظ ملخص قصص كل يوم وكل إيجاز صباحي. الأيام المتاحة: ${D.archive.days.length}</p>
  <div class="filters"><input type="text" id="aq" placeholder="كلمة البحث"><select id="ad">${D.archive.days.slice().reverse().map(d => `<option>${d}</option>`).join("")}</select><button class="btn" onclick="searchArchive()">بحث</button></div><div id="ares"></div>`;
window.searchArchive = async () => {
  const q = $("#aq").value.trim().toLowerCase(), day = $("#ad").value; if (!day) return;
  try { const a = await load(`data/archive/days/${day}.json`); const r = a.filter(s => !q || (s.title + " " + (s.title_ar || "") + " " + s.summary).toLowerCase().includes(q));
    $("#ares").innerHTML = `<div class="panel">${r.map(s => `<div class="row"><div style="flex:1"><b>${esc(s.title_ar || s.title)}</b><div class="meta">${s.articles.map(a => `<a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.source)}</a>`).join(" · ")}</div></div></div>`).join("") || `<div class="empty">لا نتائج.</div>`}</div>`; }
  catch { $("#ares").innerHTML = `<div class="empty">تعذّر تحميل اليوم.</div>`; }
};
VIEWS.health = () => {
  const h = D.health; if (!h) return `<h1>صحة <em>المصادر</em></h1><div class="empty">لا يوجد تقرير بعد.</div>`;
  const bad = h.sources.filter(s => !s.ok);
  return `<h1>صحة <em>المصادر</em></h1><p class="sub">آخر فحص ${fmtDate(h.generated_at)} · مدة التشغيل ${h.run_seconds} ثانية</p>
  <div class="kpis"><div class="kpi"><b class="ok">${h.ok}</b><span>تعمل</span></div><div class="kpi"><b class="bad">${bad.length}</b><span>متعطلة</span></div><div class="kpi"><b>${h.window_articles}</b><span>مادة في الذاكرة (72 ساعة)</span></div><div class="kpi"><b>${h.pub_countries}</b><span>دولة نشر</span></div></div>
  <div class="note">حدود التغطية بوضوح: النظام لا يصل إلى كل خبر في العالم. يغطي ما تتيحه RSS المدرجة + GDELT (آلاف المواقع المحلية بأكثر من 60 لغة، بعناوين فقط دون نص كامل) + اتجاهات Wikipedia وGoogle Trends. تدوير GDELT على كل الدول يكتمل كل بضع ساعات. منصات التواصل (X، فيسبوك، تيك توك) غير مغطاة لأن واجهاتها مدفوعة أو مغلقة.</div>
  <h2>اللغات</h2><div class="meta">${h.languages.map(([l, n]) => `<span class="tag">${LANG[l] || l || "؟"}: ${n}</span>`).join(" ")}</div>
  <h2>كل المصادر</h2><table><tr><th>المصدر</th><th>النوع</th><th>الحالة</th><th>العدد</th><th>الخطأ</th></tr>${h.sources.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.kind)}</td><td class="${s.ok ? "ok" : "bad"}">${s.ok ? "يعمل" : "متعطل"}</td><td>${s.count}</td><td style="font-size:11px">${esc(s.error || "")}</td></tr>`).join("")}</table>`;
};
VIEWS.settings = () => {
  const al = store.get("alerts", { minScore: 70, countries: [], cats: [] });
  return `<h1><em>SETTINGS</em></h1>${tabsSettings()}
  <h2>مفتاح Gemini (مجاني) لغرفة التحرير</h2><div class="note">يُحفظ المفتاح في هذا المتصفح فقط ولا يُرسل إلا إلى Google. احصل عليه مجانًا من Google AI Studio (راجع الدليل).</div>
  <div class="filters"><input type="password" id="gk" style="min-width:320px" placeholder="الصق المفتاح هنا" value="${esc(store.get("gemini_key", ""))}"><input type="text" id="gm" value="${esc(store.get("gemini_model", GEMINI_DEFAULT))}"><button class="btn" onclick="store.set('gemini_key',$('#gk').value.trim());store.set('gemini_model',$('#gm').value.trim());toast('حُفظ')">حفظ</button>
  <button class="btn ghost" onclick="gemini('اكتب كلمة: يعمل').then(t=>toast('Gemini: '+t.slice(0,30))).catch(e=>toast('خطأ: '+e.message))">اختبار</button></div>
  <h2>التنبيهات</h2><div class="note">تظهر التنبيهات عند فتح اللوحة أو تحديثها (وكإشعار من المتصفح إن سمحت). التنبيهات خارج المتصفح (بريد/تليجرام) = المرحلة الرابعة.</div>
  <div class="filters"><label>الحد الأدنى للأهمية <input type="number" id="ams" value="${al.minScore}" min="0" max="100" style="width:80px"></label>
  <select id="acats" multiple size="4">${Object.entries(CAT).map(([k, t]) => `<option value="${k}" ${al.cats.includes(k) ? "selected" : ""}>${t}</option>`).join("")}</select>
  <button class="btn" onclick="saveAlerts()">حفظ التنبيهات</button><button class="btn ghost" onclick="Notification.requestPermission().then(p=>toast(p))">السماح بإشعارات المتصفح</button></div>
  <p class="meta">الدول المتابَعة تُضاف من صفحة كل دولة في الخريطة: ${store.get("follow", []).map(cName).join("، ") || "لا شيء"}</p>`;
};
window.saveAlerts = () => { store.set("alerts", { minScore: +$("#ams").value || 70, cats: [...$("#acats").selectedOptions].map(o => o.value), countries: store.get("follow", []) }); toast("حُفظ"); };
function checkAlerts() {
  const al = store.get("alerts", { minScore: 70, cats: [] }), follow = store.get("follow", []), seen = new Set(store.get("alerted", []));
  const hits = D.stories.filter(s => !seen.has(s.id) && (s.score >= al.minScore || s.labels.includes("breaking") || s.countries.some(c => follow.includes(c)) && s.score >= 40) && (!al.cats.length || al.cats.includes(s.categories[0])));
  if (!hits.length) return;
  toast(`تنبيه: ${hits.length} قصة جديدة تطابق إعداداتك`);
  try { if (Notification.permission === "granted") hits.slice(0, 3).forEach(s => new Notification("CAIRO GLOBE", { body: s.title_ar || s.title })); } catch { }
  store.set("alerted", [...seen, ...hits.map(s => s.id)].slice(-2000));
}

window.addEventListener("DOMContentLoaded", () => boot().catch(e => { $("#main").innerHTML = `<div class="warn">خطأ في التحميل: ${esc(e.message)}</div>`; }));
