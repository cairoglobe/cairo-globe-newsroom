/* CAIRO GLOBE — صفحات جديدة: «اللي فاتنا ومراقبة المنافسين»، «ترند الدولة»، «الأداء وأحسن وقت للنشر» */
"use strict";
(() => {
  const i = NAV.findIndex(n => n[0] === "videos");
  NAV.splice(i + 1, 0, ["missed", "اللي فاتنا ومراقبة المنافسين"], ["ctrend", "ترند الدولة"], ["perf", "الأداء وأحسن وقت للنشر"]);
})();
const X = { missed: null, viral: null, perf: null, loading: {} };
async function xLoad(k) {
  if (X[k] || X.loading[k]) return X[k];
  X.loading[k] = true;
  try { X[k] = await load(`data/${k === "perf" ? "performance" : k}.json`); } catch (e) { X[k] = { error: true }; }
  X.loading[k] = false; route(); return X[k];
}
const xWait = k => X[k] ? null : (xLoad(k), `<div class="loading">جارٍ التحميل…</div>`);
const DAYS = ["الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت", "الحد"];
const xLink = (u, t) => `<a href="${safeUrl(u)}" target="_blank" rel="noopener" dir="auto">${esc(t)}</a>`;

/* ---------- 1) اللي فاتنا ومراقبة المنافسين ---------- */
VIEW_STATE.missed = { tab: "missed", comp: "" };
VIEWS.missed = () => {
  const w = xWait("missed"); if (w) return w; const M = X.missed, v = VIEW_STATE.missed;
  if (M.error) return `<h1>اللي <em>فاتنا</em></h1><div class="warn">لسه البيانات ما اتجمعتش. شغّل Run workflow مرة واستنى لحد ما يخلص.</div>`;
  const tb = (k, n) => `<button class="${v.tab === k ? "on" : ""}" onclick="VIEW_STATE.missed.tab='${k}';route()">${n}</button>`;
  const head = `<h1>اللي <em>فاتنا</em> ومراقبة المنافسين</h1><p class="sub">بنقارن أهم القصص في آخر 24 ساعة باللي منشور فعلًا على cairoglobe.com — آخر مراجعة ${fmtAgo(M.generated_at)} · عندنا ${M.ours_count} خبر في خلاصة الموقع</p>
   <div class="kpis"><div class="kpi"><b style="color:var(--orange)">${M.missed.length}</b><span>قصة مهمة فاتتنا</span></div><div class="kpi"><b style="color:var(--teal)">${M.have.length}</b><span>قصة عندنا</span></div><div class="kpi"><b>${M.competitors.length}</b><span>منافس بنراقبه</span></div></div>
   <div class="tabs">${tb("missed", `اللي فاتنا (${M.missed.length})`)}${tb("have", `اللي عندنا (${M.have.length})`)}${tb("comp", "المنافسين")}${tb("ours", "المنشور عندنا")}</div>`;
  if (!M.ours_count) return head + `<div class="warn">ما قدرناش نقرا خلاصة الموقع (${esc(M.feed)}). اتأكد إن رابط RSS شغال، أو افتح «صحة المصادر».</div>`;
  const row = s => `<div class="row"><div class="when">${fmtAgo(s.first_seen)}</div><div style="flex:1"><b dir="auto">${esc(s.title)}</b>
    <div class="meta">${s.tab ? `<span class="tag">${esc(tabName(s.tab))}</span>` : ""}<span>التقييم ${s.score}</span><span>· ${s.n_sources} مصادر مستقلة</span></div>
    <div class="meta">${s.sources.map(a => xLink(a.url, a.source)).join(" · ")}</div>
    ${s.ours ? `<div class="meta" style="color:var(--teal)">✓ عندنا: ${xLink(s.ours.url, s.ours.title)} · ${fmtAgo(s.ours.published)}</div>` : ""}</div>
    ${s.ours ? "" : `<button class="btn" onclick="location.hash='#/write/${s.id}'">اكتبها</button>`}</div>`;
  if (v.tab === "missed") return head + `<div class="note">مترتبة حسب الأهمية. «اكتبها» بتفتح الخبر في «اكتب المادة» بكل مصادره.</div><div class="list">${M.missed.map(row).join("") || `<div class="empty">مفيش حاجة مهمة فاتتنا 👌</div>`}</div>`;
  if (v.tab === "have") return head + `<div class="list">${M.have.map(row).join("")}</div>`;
  if (v.tab === "ours") return head + `<div class="list">${M.ours.map(o => `<div class="row"><div class="when">${fmtAgo(o.published)}</div><div style="flex:1">${xLink(o.url, o.title)}${o.section ? ` <span class="tag">${esc(o.section)}</span>` : ""}</div></div>`).join("")}</div>`;
  const cur = M.competitors.find(c => c.domain === v.comp) || M.competitors[0];
  return head + `<table><tr><th>المنافس</th><th>آخر ساعة</th><th>آخر 24 ساعة</th><th>عندهم ومش عندنا</th></tr>${M.competitors.map(c => `<tr style="cursor:pointer;${cur && c.domain === cur.domain ? "background:rgba(255,77,46,.12)" : ""}" onclick="VIEW_STATE.missed.comp='${c.domain}';route()"><td><b>${esc(c.name)}</b> <span class="meta">${esc(c.domain)}</span></td><td>${c.last1}</td><td>${c.last24}</td><td style="color:var(--orange)">${c.missed.length}</td></tr>`).join("")}</table>
   ${cur ? `<h2>عند ${esc(cur.name)} ومش عندنا</h2><div class="list">${cur.missed.map(a => `<div class="row"><div class="when">${fmtAgo(a.published)}</div><div style="flex:1">${xLink(a.url, a.title)}</div><button class="btn ghost" onclick="xToWrite(${JSON.stringify(a.title).replace(/"/g, "&quot;")},${JSON.stringify(a.url).replace(/"/g, "&quot;")},${JSON.stringify(cur.name).replace(/"/g, "&quot;")})">اكتبها</button></div>`).join("") || `<div class="empty">مفيش</div>`}</div>` : ""}`;
};
window.xToWrite = (t, u, src) => { store.set("w2_form", { mode: "ready", src: "site" }); location.hash = "#/write"; setTimeout(() => { const x = $("#w2text"); if (x) { x.value = `العنوان: ${t}\nالمصدر: ${src} (${u})`; $("#w2name").value = src; $("#w2link").value = u; } }, 300); };

/* ---------- 2) ترند الدولة ---------- */
VIEW_STATE.ctrend = { geo: "EG" };
VIEWS.ctrend = () => {
  const w = xWait("viral"); if (w) return w; const v = VIEW_STATE.ctrend, gt = D.trends?.google_trends || {}, V = D.videos || {}, viral = X.viral?.items || [];
  const geos = [...new Set([...Object.keys(gt), ...(V.regions || [])])].sort((a, b) => (a === "EG" ? -1 : b === "EG" ? 1 : cName(a).localeCompare(cName(b), "ar")));
  const terms = gt[v.geo] || [], vids = (V.by_region?.[v.geo] || []).map(id => (V.videos || []).find(x => x.id === id)).filter(Boolean);
  const vir = viral.filter(r => r.country === v.geo || r.pub_country === v.geo), virAll = viral.slice(0, 30);
  const tag = t => "#" + String(t).trim().replace(/[\s\-–]+/g, "_").replace(/[^\p{L}\p{N}_]/gu, "");
  const vrow = r => `<div class="row"><div class="when">${fmtAgo(r.published)}</div><div style="flex:1">${xLink(r.url, r.title)}<div class="meta"><span>${esc(r.source)}</span>${r.platforms.map(p => `<span class="tag o">${esc(p)}</span>`).join("")}${r.country ? `<span class="tag">${esc(cName(r.country))}</span>` : ""}</div></div>
    <button class="btn" onclick="xViral(${JSON.stringify(r.title).replace(/"/g, "&quot;")})">اعمله متداول</button></div>`;
  return `<h1>ترند <em>الدولة</em></h1><p class="sub">اللي طالع دلوقتي في كل دولة: بحث جوجل، الهاشتاجات، والفيديوهات اللي عاملة تفاعل — من غير ألعاب ولا أغاني.</p>
   <div class="filters"><label>الدولة <select onchange="VIEW_STATE.ctrend.geo=this.value;route()">${geos.map(g => `<option value="${g}" ${g === v.geo ? "selected" : ""}>${esc(cName(g))}</option>`).join("")}</select></label></div>
   <div class="grid g2"><div class="panel"><h3>الأكثر بحثًا على جوجل الآن (Google Trends)</h3>${terms.map((t, i) => `<div class="row"><div class="rank">${i + 1}</div><div style="flex:1"><b dir="auto">${esc(t.term)}</b> <span class="meta">${esc(t.traffic || "")} بحث</span>${t.news_url ? `<div class="meta">${xLink(t.news_url, t.news_title || "الخبر")} · ${esc(t.news_source || "")}</div>` : ""}</div><button class="btn ghost" onclick="location.hash='#/write';setTimeout(()=>{const x=$('#w2text');if(x)x.value=${JSON.stringify("ترند: " + t.term + (t.news_title ? "\n" + t.news_title : "")).replace(/"/g, "&quot;")}},300)">اكتب عنه</button></div>`).join("") || `<div class="empty">جوجل ما رجّعش ترند للدولة دي في آخر تحديث</div>`}</div>
    <div class="panel"><h3>الهاشتاجات الطالعة</h3><p class="meta">مبنية على أكتر الكلمات بحثًا. دوس على أي هاشتاج يتنسخ.</p><div style="display:flex;flex-wrap:wrap;gap:8px">${terms.map(t => `<button class="chip" onclick="navigator.clipboard.writeText('${tag(t.term).replace(/'/g, "")}');toast('اتنسخ')">${esc(tag(t.term))}</button>`).join("") || `<div class="empty">—</div>`}</div>
     <h3 style="margin-top:18px">جوجل نيوز وديسكفر</h3><div class="meta">أهم عناوين Google News في الدولة بتدخل في «غرفة الأخبار» من إصدار الدولة نفسه. ديسكفر جوجل ما بيدّيش بيانات لأي حد بره، فمش هنقدر نجيبه.</div></div></div>
   <h2>فيديوهات متداولة على السوشيال — ${esc(cName(v.geo))}</h2><div class="note">فيديوهات من تيك توك وإنستجرام وفيسبوك وإكس عملت ضجة واتغطت في الأخبار. «اعمله متداول» بيفتح استوديو الفيديو على قالب «متداول» بالعنوان جاهز.</div>
   <div class="list">${(vir.length ? vir : virAll).map(vrow).join("") || `<div class="empty">مفيش لسه</div>`}</div>${!vir.length && virAll.length ? `<div class="meta">مفيش للدولة دي دلوقتي — دي الأحدث من كل الدول.</div>` : ""}
   <h2>الرائج على يوتيوب — ${esc(cName(v.geo))}</h2><div class="cards">${vids.map(x => `<article class="card"><a href="${safeUrl(x.url)}" target="_blank" rel="noopener"><img src="${safeUrl(x.thumb)}" alt="" style="width:100%;border-radius:8px"></a><div class="body"><b dir="auto">${esc(x.title)}</b><div class="meta">${esc(x.channel || "")} · ${Number(x.views).toLocaleString("en")} مشاهدة</div><button class="btn ghost" onclick="xViral(${JSON.stringify(x.title).replace(/"/g, "&quot;")})">اعمله متداول</button></div></article>`).join("") || `<div class="empty">مفيش بيانات يوتيوب للدولة دي</div>`}</div>`;
};
AFTER.ctrend = () => xLoad("viral");
window.xViral = title => { if (typeof SV !== "undefined") { SV.tpl = "viral"; SV.items = svDefaults("viral"); SV.vTitle = String(title).slice(0, 90).replace(/\s+(\S+\s+\S+\s+\S+\s+\S+)$/, "\n$1"); SV.tag = "متداول"; } VIEW_STATE.visual = VIEW_STATE.visual || {}; VIEW_STATE.visual.tab = "studio"; location.hash = "#/visual"; toast("ارفع الفيديو في الاستوديو"); };

/* ---------- 3) الأداء وأحسن وقت للنشر ---------- */
VIEWS.perf = () => {
  const w = xWait("perf"); if (w) return w; const P = X.perf;
  const tokenUI = `<div class="panel"><h3>النشر السريع على صفحة فيسبوك</h3><p class="meta">بيستخدم «Page Access Token» محفوظ في المتصفح ده بس. حطه من «Settings» أو هنا.</p>
    <div class="filters"><input id="fbpage" placeholder="Page ID" value="${esc(store.get("fb_page", ""))}" style="width:180px"><input id="fbtok" type="password" placeholder="Page Access Token" value="${esc(store.get("fb_token", ""))}" style="min-width:280px"><button class="btn ghost" onclick="store.set('fb_page',$('#fbpage').value.trim());store.set('fb_token',$('#fbtok').value.trim());toast('اتحفظ')">حفظ</button></div>
    <textarea id="fbtext" placeholder="نص البوست (من غير لينك — اللينك في أول كومنت)" style="min-height:110px"></textarea>
    <div class="filters"><label>صورة <input type="file" id="fbimg" accept="image/*"></label><input id="fbcomment" placeholder="أول كومنت (اللينك)" style="min-width:260px"><label>ميعاد النشر (اختياري) <input type="datetime-local" id="fbwhen"></label></div>
    <button class="btn" id="fbgo" onclick="xFbPost()">انشر على فيسبوك</button></div>`;
  if (!P || P.error || !P.enabled) return `<h1>الأداء وأحسن <em>وقت للنشر</em></h1><div class="warn">لسه فيسبوك وإنستجرام مش متربطين. أول ما يتربطوا، الصفحة دي هتوريك أحسن البوستات وأحسن أيام وساعات للنشر محسوبة من تفاعل جمهوركم انتم.</div>
    <div class="panel"><h3>خطوات الربط (مرة واحدة)</h3><ol>
     <li>من <b>Meta Business Suite</b> اتأكد إن حساب إنستجرام بزنس ومتربط بصفحة فيسبوك.</li>
     <li>من <b>developers.facebook.com</b> اعمل App نوعه Business، وطلّع <b>Page Access Token</b> طويل المدة بصلاحيات: pages_read_engagement و pages_manage_posts و instagram_basic و instagram_manage_insights.</li>
     <li>في GitHub: Settings ← Secrets and variables ← Actions ← New repository secret، وضيف: <code>META_PAGE_TOKEN</code> و <code>META_PAGE_ID</code> و <code>IG_USER_ID</code>.</li>
     <li>شغّل Run workflow، والصفحة دي هتتملي.</li></ol>
     <div class="meta">لينكد إن ويوتيوب وتيك توك محتاجين App متوافق عليه من كل منصة (مراجعة بتاخد أيام). لحد ما يتوافق عليهم، «نفّذ السوشيال» بيجهزلك النص والمقاس لكل منصة وانت بتنشر بإيدك.</div></div>${tokenUI}`;
  const max = Math.max(1, ...P.online_hours.map(h => h.followers));
  const posts = (arr, n) => arr.length ? `<div class="list">${arr.slice(0, 10).map(p => `<div class="row"><div class="when">${fmtAgo(p.time)}</div><div style="flex:1">${xLink(p.url, p.text || "(من غير نص)")}</div><b>${p.engagement.toLocaleString("en")}</b></div>`).join("")}</div>` : `<div class="empty">مفيش ${n}</div>`;
  return `<h1>الأداء وأحسن <em>وقت للنشر</em></h1><p class="sub">محسوب من بوستاتكم انتم · آخر تحديث ${fmtAgo(P.generated_at)}</p>${P.errors?.length ? `<div class="warn">${P.errors.map(esc).join("<br>")}</div>` : ""}
   <div class="grid g2"><div class="panel"><h3>أحسن مواعيد للنشر (بتوقيت القاهرة)</h3><table><tr><th>اليوم</th><th>الساعة</th><th>متوسط التفاعل</th></tr>${P.best_slots.map(s => `<tr><td>${DAYS[s.day]}</td><td>${String(s.hour).padStart(2, "0")}:00</td><td>${s.avg_engagement}</td></tr>`).join("")}</table></div>
    <div class="panel"><h3>متابعين إنستجرام أونلاين حسب الساعة</h3>${P.online_hours.length ? `<div style="display:flex;align-items:flex-end;gap:3px;height:160px">${P.online_hours.map(h => `<div title="${h.hour}:00 — ${h.followers}" style="flex:1;background:var(--orange);height:${Math.round(h.followers / max * 100)}%;border-radius:3px 3px 0 0"></div>`).join("")}</div><div class="meta" style="display:flex;justify-content:space-between"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>` : `<div class="empty">ضيف IG_USER_ID عشان يظهر</div>`}</div></div>
   <div class="grid g2"><div class="panel"><h3>أعلى بوستات فيسبوك</h3>${posts(P.facebook, "بوستات")}</div><div class="panel"><h3>أعلى بوستات إنستجرام</h3>${posts(P.instagram, "بوستات")}</div></div>${tokenUI}`;
};
window.xFbPost = async () => {
  const page = store.get("fb_page", "") || $("#fbpage").value.trim(), tok = store.get("fb_token", "") || $("#fbtok").value.trim(), text = $("#fbtext").value.trim(), f = $("#fbimg").files[0], when = $("#fbwhen").value;
  if (!page || !tok) return toast("حط Page ID و Token الأول"); if (!text && !f) return toast("اكتب نص أو اختار صورة");
  if (!confirm("هيتنشر على صفحة فيسبوك" + (when ? " في الميعاد اللي اخترته" : " دلوقتي") + ". تكمل؟")) return;
  const b = $("#fbgo"); b.disabled = true; b.textContent = "بينشر…";
  try {
    const fd = new FormData(); fd.append("access_token", tok);
    if (when) { fd.append("published", "false"); fd.append("scheduled_publish_time", String(Math.floor(new Date(when).getTime() / 1000))); }
    let url = `https://graph.facebook.com/v21.0/${page}/feed`;
    if (f) { url = `https://graph.facebook.com/v21.0/${page}/photos`; fd.append("source", f); fd.append("caption", text); } else fd.append("message", text);
    const j = await (await fetch(url, { method: "POST", body: fd })).json(); if (j.error) throw new Error(j.error.message);
    const id = j.post_id || j.id, c = $("#fbcomment").value.trim();
    if (c && id && !when) { const fc = new FormData(); fc.append("access_token", tok); fc.append("message", c); await fetch(`https://graph.facebook.com/v21.0/${id}/comments`, { method: "POST", body: fc }); }
    toast(when ? "اتجدول ✓" : "اتنشر ✓");
  } catch (e) { toast("فيسبوك: " + e.message); }
  b.disabled = false; b.textContent = "انشر على فيسبوك";
};
