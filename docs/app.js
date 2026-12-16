/* CAIRO GLOBE — لوحة غرفة الأخبار
   تقرأ ملفات data/*.json التي يكتبها محرك الجمع كل 30 دقيقة. لا توجد أي بيانات مدمجة أو وهمية. */
"use strict";
const D = { stories: [], byId: {}, trends: null, events: [], countries: [], cby: {}, cidx: {}, health: null, brief: null, archive: { days: [], briefings: [] } };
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

const fmtAgo = iso => { if (!iso) return ""; const m = (Date.now() - new Date(iso)) / 6e4; if (m < 1) return "الآن"; if (m < 60) return `قبل ${Math.round(m)} دقيقة`; if (m < 1440) return `قبل ${Math.round(m / 60)} ساعة`; return `قبل ${Math.round(m / 1440)} يوم`; };
const fmtDate = (iso, time = true) => { if (!iso) return ""; const d = new Date(iso); if (isNaN(d)) return esc(iso); return d.toLocaleString("ar-EG", { timeZone: "Africa/Cairo", weekday: "short", day: "numeric", month: "short", ...(time && iso.length > 10 ? { hour: "2-digit", minute: "2-digit" } : {}) }); };
const cName = code => D.cby[code]?.ar || code || "";
function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, 2600); }

async function load(path) { const r = await fetch(path + "?v=" + Math.floor(Date.now() / 6e4)); if (!r.ok) throw new Error(path + " " + r.status); return r.json(); }
async function boot() {
  const res = await Promise.allSettled(["data/stories.json", "data/trends.json", "data/events.json", "data/countries.json", "data/countries_index.json", "data/health.json", "data/briefing.json", "data/archive_index.json"].map(load));
  const v = i => res[i].status === "fulfilled" ? res[i].value : null;
  D.stories = v(0)?.stories || []; D.generated = v(0)?.generated_at;
  D.stories.forEach(s => D.byId[s.id] = s);
  D.trends = v(1); D.events = v(2)?.events || []; D.countries = v(3) || [];
  D.countries.forEach(c => D.cby[c.code] = c); D.cidx = v(4)?.countries || {}; D.health = v(5); D.brief = v(6);
  D.archive = v(7) || D.archive;
  $("#status").innerHTML = D.generated ? `آخر تحديث: ${fmtAgo(D.generated)} · ${D.stories.length} قصة` : `<span class="bad">لا توجد بيانات بعد</span>`;
  renderNav(); route(); checkAlerts();
}

/* ------------------------------------------------------------ التنقل */
const NAV = [
  ["grp", "اليوم"], ["briefing", "EDITOR'S MORNING BRIEFING"], ["dashboard", "لوحة التحكم"],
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
  $("#side").innerHTML = NAV.map(([k, t]) => k === "grp" ? `<div class="grp">${t}</div>` : `<a href="#/${k}" class="${k === cur ? "on" : ""}">${t}<span class="n">${countFor(k) || ""}</span></a>`).join("");
}
const defaultView = () => { const h = +new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo", hour: "numeric", hour12: false }); return h >= 5 && h < 12 && D.brief ? "briefing" : "dashboard"; };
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
  const view = v || defaultView(); window.scrollTo(0, 0);
  const m = $("#main");
  if (!D.generated && !["settings", "health"].includes(view)) { m.innerHTML = noData(); return; }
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
  if (!b) return `<h1>EDITOR'S MORNING <em>BRIEFING</em></h1><div class="empty">يُكتب الإيجاز تلقائيًا كل يوم بعد الساعة 5 صباحًا بتوقيت القاهرة، بشرط وجود 5 قصص على الأقل لها مصدران مستقلان. لم يُكتب إيجاز بعد.</div>`;
  return briefHTML(b);
};
function briefHTML(b) {
  const pastList = D.archive.briefings.slice(-14).reverse().map(d => `<a href="#/briefing/${d}">${d}</a>`).join(" · ");
  return `<h1>EDITOR'S MORNING <em>BRIEFING</em></h1><p class="sub">إيجاز ${esc(b.date)} — كُتب ${fmtDate(b.generated_at)}</p>
  <div class="brief-q">«${esc(b.question)}»</div>
  ${b.ai_text ? `<h2>الإيجاز التحريري</h2><div class="panel md">${window.marked ? marked.parse(esc(b.ai_text)) : esc(b.ai_text)}</div><div class="note">${esc(b.ai_note)}</div>` : `<div class="note">${esc(b.ai_note || "")} — القائمة أدناه مبنية على بيانات الرصد مباشرة.</div>`}
  <h2>أهم 10 قصص اليوم ولماذا</h2><div class="list">${b.stories.map(s => `<article class="card"><div class="rank">${s.rank}</div><div class="body">
   <h3 onclick="openStory('${s.id}')">${esc(s.title_ar || s.title)}${s.title_ar ? `<span class="orig">${esc(s.title)}</span>` : ""}</h3>
   <div class="meta"><span class="tag">${CAT[s.category] || ""}</span><span class="trust-${s.trust}">● ${TRUST[s.trust]}</span><span>${s.countries.slice(0, 3).map(cName).join("، ")}</span></div>
   <ul class="why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}${s.why_arab ? `<li>${esc(s.why_arab)}</li>` : ""}</ul>
   <p><b style="color:var(--teal)">ماذا نجهّز:</b> ${esc(s.prepare)}</p>
   <div class="meta">${s.sources.map(a => `<a href="${safeUrl(a.url)}" target="_blank" rel="noopener">${esc(a.source)}</a>`).join(" · ")}</div>
   <div style="margin-top:8px"><button class="btn ghost" onclick="toDesk('${s.id}')">إلى غرفة التحرير</button></div></div></article>`).join("")}</div>
  <h2>ما الذي نجهّز له خلال الـ24 ساعة المقبلة</h2><div class="panel">${b.next_24h.length ? b.next_24h.map(eventRow).join("") : `<div class="empty">لا توجد أحداث مسجلة في المصادر خلال 24 ساعة. أضف الأحداث المؤكدة يدويًا (راجع الدليل).</div>`}</div>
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
  <div class="kpis"><div class="kpi"><b>${D.stories.length}</b><span>قصة مرصودة (آخر 36 ساعة)</span></div>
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
  const sec = Object.entries(ix.stories).map(([cat, ids]) => `<h2>${CAT[cat] || cat}</h2>${cards(ids.map(i => D.byId[i]).filter(Boolean))}`).join("");
  return `<p><a href="#/map">← كل الدول</a></p><h1>${esc(c.ar)} <em>${esc(c.en)}</em></h1><p class="sub">${CONT[c.continent]} · ${ix.count} قصة مرصودة</p>
  <button class="btn ${follow.includes(code) ? "ghost" : ""}" onclick="toggleFollow('${code}')">${follow.includes(code) ? "إلغاء المتابعة" : "متابعة هذه الدولة دائمًا"}</button>
  ${sec || `<div class="empty" style="margin-top:14px">لا توجد قصص مرصودة عن هذه الدولة في آخر 36 ساعة. تغطية GDELT تدور على كل الدول كل بضع ساعات.</div>`}
  <h2>الأحداث القادمة داخل الدولة</h2><div class="panel">${evs.length ? evs.map(eventRow).join("") : `<div class="empty">لا أحداث مسجلة.</div>`}</div>
  <div class="note">أبرز الشخصيات والمؤسسات: يُضاف استخراجها الآلي في المرحلة الثالثة (التحليل الذكي).</div>`;
}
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
  const s = D.byId[id]; if (!s) { toast("القصة لم تعد ضمن نافذة آخر 36 ساعة"); return; }
  const saved = store.get("saved", []).includes(id);
  const dr = $("#drawer"); dr.hidden = false;
  dr.innerHTML = `<div><button class="btn ghost" onclick="$('#drawer').hidden=true">✕ إغلاق</button>
  <h1 style="font-size:22px;margin-top:14px">${esc(s.title_ar || s.title)}</h1>${s.title_ar && s.title_ar !== s.title ? `<p class="sub">${esc(s.title)}</p>` : ""}
  <div class="meta">${s.labels.map(l => LAB[l] ? `<span class="tag ${LAB[l][1]}">${LAB[l][0]}</span>` : "").join("")} <span class="tag">${CAT[s.categories[0]]}</span></div>
  ${s.summary ? `<p>${esc(s.summary)}</p>` : ""}
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="toDesk('${id}')">GENERATE CAIRO GLOBE STORY</button><button class="btn ghost" onclick="toggleSave('${id}')">${saved ? "إزالة من المحفوظات" : "حفظ القصة"}</button></div>
  <h2>لماذا هذا الخبر مهم؟</h2><ul class="why">${s.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
  <h2>لماذا يستحق اهتمام الجمهور العربي؟</h2><p>${s.why_arab ? esc(s.why_arab) : "لا توجد صلة عربية مباشرة في البيانات — يمكن لغرفة التحرير اقتراح زاوية عربية (Editorial Desk)."}</p>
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
async function gemini(prompt) {
  const key = store.get("gemini_key", ""), model = store.get("gemini_model", "gemini-2.5-flash");
  if (!key) throw new Error("لم تضف مفتاح Gemini بعد — من صفحة Settings");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.3 } }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
  return j.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";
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
  <select id="dstatus">${["مسودة", "قيد المراجعة", "معتمد", "مؤجل"].map(x => `<option ${d.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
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
  <div class="kpis"><div class="kpi"><b class="ok">${h.ok}</b><span>تعمل</span></div><div class="kpi"><b class="bad">${bad.length}</b><span>متعطلة</span></div><div class="kpi"><b>${h.window_articles}</b><span>مادة في الذاكرة (48 ساعة)</span></div><div class="kpi"><b>${h.pub_countries}</b><span>دولة نشر</span></div></div>
  <div class="note">حدود التغطية بوضوح: النظام لا يصل إلى كل خبر في العالم. يغطي ما تتيحه RSS المدرجة + GDELT (آلاف المواقع المحلية بأكثر من 60 لغة، بعناوين فقط دون نص كامل) + اتجاهات Wikipedia وGoogle Trends. تدوير GDELT على كل الدول يكتمل كل بضع ساعات. منصات التواصل (X، فيسبوك، تيك توك) غير مغطاة لأن واجهاتها مدفوعة أو مغلقة.</div>
  <h2>اللغات</h2><div class="meta">${h.languages.map(([l, n]) => `<span class="tag">${LANG[l] || l || "؟"}: ${n}</span>`).join(" ")}</div>
  <h2>كل المصادر</h2><table><tr><th>المصدر</th><th>النوع</th><th>الحالة</th><th>العدد</th><th>الخطأ</th></tr>${h.sources.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.kind)}</td><td class="${s.ok ? "ok" : "bad"}">${s.ok ? "يعمل" : "متعطل"}</td><td>${s.count}</td><td style="font-size:11px">${esc(s.error || "")}</td></tr>`).join("")}</table>`;
};
VIEWS.settings = () => {
  const al = store.get("alerts", { minScore: 70, countries: [], cats: [] });
  return `<h1><em>SETTINGS</em></h1>
  <h2>مفتاح Gemini (مجاني) لغرفة التحرير</h2><div class="note">يُحفظ المفتاح في هذا المتصفح فقط ولا يُرسل إلا إلى Google. احصل عليه مجانًا من Google AI Studio (راجع الدليل).</div>
  <div class="filters"><input type="password" id="gk" style="min-width:320px" placeholder="الصق المفتاح هنا" value="${esc(store.get("gemini_key", ""))}"><input type="text" id="gm" value="${esc(store.get("gemini_model", "gemini-2.5-flash"))}"><button class="btn" onclick="store.set('gemini_key',$('#gk').value.trim());store.set('gemini_model',$('#gm').value.trim());toast('حُفظ')">حفظ</button>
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

boot().catch(e => { $("#main").innerHTML = `<div class="warn">خطأ في التحميل: ${esc(e.message)}</div>`; });
