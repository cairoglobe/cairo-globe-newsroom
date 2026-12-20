/* «عين على العالم» (فاروس داخليًا) — الدخول بالإيميل وكلمة المرور + الفريق والحسابات (Firebase Authentication + Firestore)
   - مفيش تسجيل مفتوح: المدير بس هو اللي بيضيف الأعضاء من «الفريق والحسابات».
   - العضو الجديد بيوصله إيميل يعمل منه كلمة المرور بنفسه.
   - أي حساب مش موجود في الفريق أو موقوف بيتقفل في وشه. */
"use strict";
const PH_LH = s => `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true"><path d="M3 24 Q24 5 45 24 Q24 43 3 24 Z" fill="none" stroke="#F4F1EA" stroke-width="3.6" stroke-linejoin="round"/><circle cx="24" cy="24" r="9.5" fill="#FF4D2E"/><ellipse cx="24" cy="24" rx="4.2" ry="9.5" fill="none" stroke="#14151A" stroke-width="1.6"/><path d="M14.5 24 H33.5" stroke="#14151A" stroke-width="1.6"/><circle cx="27.5" cy="20.5" r="2" fill="#F4F1EA"/></svg>`;
const PH_NAME = "عين على العالم", PH_EN = "EYE ON THE WORLD";
const PH_ROLES = { admin: ["مدير", "#FF4D2E"], editor: ["محرر", "#11A89B"], designer: ["مصمم", "#A99BFF"], video: ["فيديو", "#A99BFF"] };
const PH = { user: null, auth: null, db: null, cfg: window.PHAROS_CONFIG || {} };
const phEsc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PH_ERR = { "auth/invalid-credential": "الإيميل أو كلمة المرور غلط", "auth/wrong-password": "الإيميل أو كلمة المرور غلط", "auth/user-not-found": "الإيميل أو كلمة المرور غلط", "auth/invalid-email": "الإيميل مكتوب غلط",
  "auth/too-many-requests": "محاولات كتير غلط — الحساب اتقفل شوية للحماية. استنى أو اعمل «نسيت كلمة المرور»", "auth/network-request-failed": "مفيش إنترنت أو الاتصال اتقطع", "auth/user-disabled": "الحساب ده موقوف",
  "auth/email-already-in-use": "الإيميل ده عنده حساب بالفعل", "auth/weak-password": "كلمة المرور ضعيفة", "permission-denied": "مش مسموح — اتأكد من قواعد Firestore" };
const phMsg = e => PH_ERR[e?.code] || e?.message || String(e);

/* ---------- القفل ---------- */
document.documentElement.classList.add("ph-locked");
function phGate(html) {
  let g = document.getElementById("phgate"); if (!g) { g = document.createElement("div"); g.id = "phgate"; g.dir = "rtl"; (document.body || document.documentElement).appendChild(g); }
  g.innerHTML = html; return g;
}
function phBrandSide() {
  return `<div class="ph-hero"><div class="ph-beam"></div><div class="ph-logo">${PH_LH(92)}<div><div class="ph-name">${PH_NAME}</div><div class="ph-en">${PH_EN}</div></div></div>
    <div class="ph-tag">غرفة أخبار كايرو جلوب<br><span>نشوف العالم كله.. من القاهرة</span></div>
    <div class="ph-desc">رصد الأخبار من مصادر العالم، الكتابة، السوشيال، الفيديو، و«عيش الخبر» — في مكان واحد لفريق كايرو جلوب.</div>
    <div class="ph-cg">Cairo Globe | كايرو جلوب</div></div>`;
}
function phLogin(note = "", noteKind = "") {
  phGate(`<div class="ph-wrap">${phBrandSide()}<form class="ph-card" id="phform" autocomplete="on">
    <h2>تسجيل الدخول</h2><p class="ph-sub">للفريق فقط — الحسابات بيعملها المدير</p>
    <label>البريد الإلكتروني<input id="phmail" type="email" dir="ltr" autocomplete="username" required></label>
    <label>كلمة المرور<span class="ph-pw"><input id="phpass" type="password" dir="ltr" autocomplete="current-password" required><button type="button" id="phshow">إظهار</button></span></label>
    <div class="ph-row"><label class="ph-chk"><input type="checkbox" id="phrem" checked> افتكرني على الجهاز ده</label><a href="#" id="phforgot">نسيت كلمة المرور؟</a></div>
    <button class="ph-go" id="phgo" type="submit">دخول</button>
    <div class="ph-note ${noteKind}" id="phnote">${note || "لو كتبت كلمة المرور غلط كذا مرة، الحساب بيتقفل شوية للحماية."}</div></form></div>`);
  const f = document.getElementById("phform"), note2 = (t, k = "err") => { const n = document.getElementById("phnote"); n.textContent = t; n.className = "ph-note " + k; };
  document.getElementById("phshow").onclick = e => { const p = document.getElementById("phpass"); p.type = p.type === "password" ? "text" : "password"; e.target.textContent = p.type === "password" ? "إظهار" : "إخفاء"; };
  document.getElementById("phforgot").onclick = async e => { e.preventDefault(); const m = document.getElementById("phmail").value.trim(); if (!m) return note2("اكتب إيميلك الأول، وبعدين دوس «نسيت كلمة المرور؟»");
    try { await PH.auth.sendPasswordResetEmail(m); note2("لو الإيميل ده عنده حساب، هيوصله رابط يغيّر منه كلمة المرور. بص في الـ Spam كمان.", "ok"); } catch (er) { note2(phMsg(er)); } };
  f.onsubmit = async e => { e.preventDefault(); const b = document.getElementById("phgo"); b.disabled = true; b.textContent = "بيدخل…";
    try { await PH.auth.setPersistence(document.getElementById("phrem").checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION);
      await PH.auth.signInWithEmailAndPassword(document.getElementById("phmail").value.trim(), document.getElementById("phpass").value); }
    catch (er) { note2(phMsg(er)); b.disabled = false; b.textContent = "دخول"; } };
  setTimeout(() => document.getElementById("phmail")?.focus(), 50);
}
function phUnlock() {
  document.getElementById("phgate")?.remove(); document.documentElement.classList.remove("ph-locked");
  const tb = document.querySelector(".topbar"); if (tb && !document.getElementById("phuser")) {
    const r = PH_ROLES[PH.user.role] || ["عضو", "#B8B4AA"], el = document.createElement("div"); el.id = "phuser"; el.className = "ph-user";
    el.innerHTML = `<span class="ph-av" style="background:${r[1]}">${phEsc((PH.user.name || PH.user.email || "؟").trim()[0])}</span><span class="ph-who"><b>${phEsc(PH.user.name || PH.user.email)}</b><small>${r[0]}</small></span><button id="phout">خروج</button>`;
    tb.appendChild(el); document.getElementById("phout").onclick = () => PH.auth.signOut().then(() => location.reload());
  }
  if (PH.user.role === "admin" && typeof NAV !== "undefined" && !NAV.some(n => n[0] === "team")) { NAV.push(["grp", "الإدارة"], ["team", "الفريق والحسابات"]); if (typeof renderNav === "function") try { renderNav(); } catch { } }
  if (location.hash.startsWith("#/team") && typeof route === "function") route();
}

/* ---------- البداية ---------- */
(function phStart() {
  const c = PH.cfg;
  const ready = () => {
    if (!window.firebase || !c.firebase || !c.firebase.apiKey || !c.owner) {
      phGate(`<div class="ph-wrap">${phBrandSide()}<div class="ph-card"><h2>${PH_NAME} محتاجة إعداد</h2><p class="ph-sub">ملف <b>pharos-config.js</b> لسه فاضي.</p>
        <div class="ph-note">حط فيه إعداد Firebase وإيميل المدير، وارفعه على GitHub. الخطوات عند أحمد في الشات.</div></div></div>`); return;
    }
    firebase.initializeApp(c.firebase); PH.auth = firebase.auth(); PH.auth.languageCode = "ar"; PH.db = firebase.firestore();
    phGate(`<div class="ph-wrap">${phBrandSide()}<div class="ph-card"><h2>لحظة…</h2><p class="ph-sub">بيتأكد من الدخول</p></div></div>`);
    PH.auth.onAuthStateChanged(async u => {
      if (!u) return phLogin();
      try {
        const ref = PH.db.collection("team").doc(u.uid); let snap = await ref.get();
        if (!snap.exists && (u.email || "").toLowerCase() === c.owner.toLowerCase()) {
          await ref.set({ name: c.ownerName || "المدير", email: u.email.toLowerCase(), role: "admin", active: true, created: firebase.firestore.FieldValue.serverTimestamp() }); snap = await ref.get(); }
        if (!snap.exists || snap.data().active !== true) { await PH.auth.signOut(); return phLogin(!snap.exists ? "الحساب ده مش في فريق «" + PH_NAME + "» — كلّم المدير." : "الحساب ده موقوف — كلّم المدير.", "err"); }
        PH.user = { uid: u.uid, ...snap.data() }; ref.update({ lastLogin: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => { });
        phUnlock();
      } catch (e) { phGate(`<div class="ph-wrap">${phBrandSide()}<div class="ph-card"><h2>تعذّر التحقق</h2><div class="ph-note err">${phEsc(phMsg(e))}</div><button class="ph-go" onclick="firebase.auth().signOut().then(()=>location.reload())">رجوع لشاشة الدخول</button></div></div>`); }
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();

/* ---------- صفحة «الفريق والحسابات» (للمدير بس) ---------- */
if (typeof VIEWS !== "undefined") {
  VIEWS.team = () => {
    if (!PH.user || PH.user.role !== "admin") return `<h1>الفريق والحسابات</h1><div class="warn">الصفحة دي للمدير بس.</div>`;
    return `<h1>الفريق <em>والحسابات</em></h1><p class="sub">مين يقدر يدخل «${PH_NAME}». الحسابات الجديدة بتتعمل من هنا بس، والعضو بيعمل كلمة المرور بنفسه من الإيميل.</p>
    <div class="grid g3" id="phstats"></div>
    <div class="panel"><div class="filters" style="justify-content:space-between"><h3 style="margin:0">الأعضاء</h3><button class="btn" onclick="phAddForm()">+ إضافة عضو</button></div><div id="phadd"></div><div id="phlist" class="meta">بيحمّل…</div></div>`;
  };
  AFTER.team = () => { if (PH.user?.role === "admin") phLoadTeam(); };
}
async function phLoadTeam() {
  const L = $("#phlist"); if (!L) return;
  try {
    const qs = await PH.db.collection("team").get(), rows = qs.docs.map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => (a.role === "admin" ? -1 : 0) - (b.role === "admin" ? -1 : 0) || String(a.name).localeCompare(String(b.name), "ar"));
    const today = new Date().toDateString(), ts = v => v?.toDate ? v.toDate() : null, ago = d => { if (!d) return "لم يدخل بعد"; const m = Math.round((Date.now() - d) / 6e4); return m < 2 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : d.toLocaleDateString("ar-EG"); };
    $("#phstats").innerHTML = [["الأعضاء", rows.length, "#F4F1EA"], ["دخلوا النهارده", rows.filter(r => ts(r.lastLogin)?.toDateString() === today).length, "#11A89B"], ["موقوفين", rows.filter(r => !r.active).length, "#B8B4AA"]]
      .map(([a, n, c]) => `<div class="panel"><div class="meta">${a}</div><div style="font-size:32px;font-weight:900;color:${c}">${n}</div></div>`).join("");
    L.className = ""; L.innerHTML = `<table class="ph-table"><thead><tr><th>الاسم</th><th>الإيميل</th><th>الدور</th><th>آخر دخول</th><th></th></tr></thead><tbody>${rows.map(r => { const me = r.uid === PH.user.uid;
      return `<tr class="${r.active ? "" : "off"}"><td><b>${phEsc(r.name)}</b>${me ? " <small>(إنت)</small>" : ""}</td><td dir="ltr" style="text-align:right">${phEsc(r.email)}</td>
      <td><select ${me ? "disabled" : ""} onchange="phSet('${r.uid}',{role:this.value})">${Object.entries(PH_ROLES).map(([k, v]) => `<option value="${k}" ${r.role === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></td>
      <td class="meta">${r.active ? ago(ts(r.lastLogin)) : "موقوف"}</td>
      <td>${me ? "" : `<button class="btn ghost" onclick="phSet('${r.uid}',{active:${!r.active}})">${r.active ? "إيقاف" : "تفعيل"}</button> <button class="btn ghost" onclick="phReset('${phEsc(r.email)}')">رابط كلمة مرور جديد</button>`}</td></tr>`; }).join("")}</tbody></table>`;
  } catch (e) { L.innerHTML = `<div class="warn">${phEsc(phMsg(e))}</div>`; }
}
window.phSet = async (uid, v) => { try { await PH.db.collection("team").doc(uid).update(v); toast("اتحفظ"); phLoadTeam(); } catch (e) { toast(phMsg(e)); } };
window.phReset = async email => { try { await PH.auth.sendPasswordResetEmail(email); toast("اتبعت رابط تغيير كلمة المرور لـ " + email); } catch (e) { toast(phMsg(e)); } };
window.phAddForm = () => { $("#phadd").innerHTML = `<div class="panel ph-addbox"><h3>إضافة عضو جديد</h3>
  <label class="fl">الاسم<input id="phn"></label><label class="fl">الإيميل<input id="phe" type="email" dir="ltr"></label>
  <label class="fl">الدور<select id="phr">${Object.entries(PH_ROLES).map(([k, v]) => `<option value="${k}" ${k === "editor" ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>
  <div class="note">العضو بيوصله إيميل فيه رابط يعمل منه كلمة المرور بنفسه — إنت ما بتعرفش كلمة المرور بتاعته.</div>
  <div class="filters"><button class="btn" id="phaddgo" onclick="phAdd()">أضف وابعت الدعوة</button><button class="btn ghost" onclick="$('#phadd').innerHTML=''">إلغاء</button></div></div>`; };
window.phAdd = async () => {
  const name = $("#phn").value.trim(), email = $("#phe").value.trim().toLowerCase(), role = $("#phr").value, b = $("#phaddgo");
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast("اكتب الاسم والإيميل صح");
  b.disabled = true; b.textContent = "بيضيف…";
  try {
    const sec = firebase.apps.find(a => a.name === "phsec") || firebase.initializeApp(PH.cfg.firebase, "phsec");
    await sec.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    const tmp = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(16).padStart(2, "0")).join("") + "Aa1!";
    const cred = await sec.auth().createUserWithEmailAndPassword(email, tmp);
    await PH.db.collection("team").doc(cred.user.uid).set({ name, email, role, active: true, created: firebase.firestore.FieldValue.serverTimestamp(), addedBy: PH.user.email });
    await sec.auth().signOut(); await PH.auth.sendPasswordResetEmail(email);
    toast(`اتضاف ${name} — وصله إيميل يعمل منه كلمة المرور`); $("#phadd").innerHTML = ""; phLoadTeam();
  } catch (e) { toast(phMsg(e) + (e.code === "auth/email-already-in-use" ? " — امسحه من Firebase (Authentication) لو عاوز تضيفه من جديد" : "")); }
  b.disabled = false; b.textContent = "أضف وابعت الدعوة";
};
