import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { loadSchedule, loadManagement, loadSupervisors, loadProgress, loadTasks, loadExams, loadLiveSessions, loadHonors, loadBlog, loadMedia, loadLibrary, loadSubjects, loadSubjectGrades, loadFees, loadRegistrations } from "../lib/data.js";
import { supaOn } from "../lib/supabase.js";
import { signInAdmin, signOut as authSignOut } from "../lib/auth.js";
import { seedDemo, clearDemo, DEMO_LOGINS } from "../lib/seed.js";
import { exportData, importData } from "../lib/backup.js";
import { getVisitorCount, refreshVisitorCount, resetLocalVisitorCount, setVisitorCountBase } from "../lib/visitors.js";
import { syncChatContext } from "../lib/chatbot.js";
import StudentsPanel from "../components/admin/StudentsPanel.jsx";
import CertificatesPanel from "../components/admin/CertificatesPanel.jsx";
import HonorPanel from "../components/admin/HonorPanel.jsx";
import BlogPanel from "../components/admin/BlogPanel.jsx";
import MediaPanel from "../components/admin/MediaPanel.jsx";
import LibraryPanel from "../components/admin/LibraryPanel.jsx";
import SubjectCatalogPanel from "../components/admin/SubjectCatalogPanel.jsx";
import AdminReportsPanel from "../components/admin/AdminReportsPanel.jsx";
import FeesPanel from "../components/admin/FeesPanel.jsx";
import HomeContentPanel from "../components/admin/HomeContentPanel.jsx";

const SESSION_KEY = "israa_admin_session";
const STATUS = { new: "جديد", contacted: "تم التواصل", done: "مكتمل" };
const STATUS_NEXT = { new: "contacted", contacted: "done", done: "new" };
const afterWrite = (fn) => setTimeout(fn, 1100);

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }) +
      " · " + d.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch (e) { return iso; }
}

async function getRequests() {
  const rows = await loadRegistrations();
  return rows.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export default function Admin() {
  const [authed, setAuthed] = useState(() => !supaOn() && sessionStorage.getItem(SESSION_KEY) === "1");
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [loginError, setLoginError] = useState("");
  const [panel, setPanel] = useState("dashboard");
  const [theme, setTheme] = useState(() => Store.getTheme());

  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(null);
  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 2600);
  }, []);

  const [requests, setRequests] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [management, setManagement] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [progress, setProgress] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [exams, setExams] = useState([]);
  const [live, setLive] = useState([]);
  const [honors, setHonors] = useState([]);
  const [blog, setBlog] = useState([]);
  const [media, setMedia] = useState([]);
  const [library, setLibrary] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectGrades, setSubjectGrades] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [fees, setFees] = useState([]);

  const reloadRequests = useCallback(async () => setRequests(await getRequests()), []);
  const reloadSchedule = useCallback(async () => {
    const arr = (await loadSchedule()).slice();
    const order = Store.DAYS;
    arr.sort((a, b) => (order.indexOf(a.day) - order.indexOf(b.day)) || a.time.localeCompare(b.time));
    setSchedule(arr);
  }, []);
  const reloadManagement = useCallback(async () => setManagement(await loadManagement()), []);
  const reloadSupervisors = useCallback(async () => setSupervisors(await loadSupervisors()), []);
  const reloadProgress = useCallback(async () => setProgress(await loadProgress()), []);
  const reloadTasks = useCallback(async () => setTasks(await loadTasks()), []);
  const reloadExams = useCallback(async () => setExams(await loadExams()), []);
  const reloadLive = useCallback(async () => setLive(await loadLiveSessions()), []);
  const reloadHonors = useCallback(async () => setHonors(await loadHonors()), []);
  const reloadBlog = useCallback(async () => setBlog(await loadBlog()), []);
  const reloadMedia = useCallback(async () => setMedia(await loadMedia()), []);
  const reloadLibrary = useCallback(async () => setLibrary(await loadLibrary()), []);
  const reloadSubjects = useCallback(async () => setSubjects(await loadSubjects()), []);
  const reloadSubjectGrades = useCallback(async () => setSubjectGrades(await loadSubjectGrades()), []);
  const reloadCertificates = useCallback(async () => setCertificates(Store.getCertificates()), []);
  const reloadFees = useCallback(async () => setFees(await loadFees()), []);

  useEffect(() => {
    if (!authed) return;
    reloadRequests();
    reloadSchedule();
    reloadManagement();
    reloadSupervisors();
    reloadProgress();
    reloadTasks();
    reloadExams();
    reloadLive();
    reloadHonors();
    reloadBlog();
    reloadMedia();
    reloadLibrary();
    reloadSubjects();
    reloadSubjectGrades();
    reloadCertificates();
    reloadFees();
  }, [authed, reloadRequests, reloadSchedule, reloadManagement, reloadSupervisors, reloadProgress, reloadTasks, reloadExams, reloadLive, reloadHonors, reloadBlog, reloadMedia, reloadLibrary, reloadSubjects, reloadSubjectGrades, reloadCertificates, reloadFees]);

  useEffect(() => { Store.applyTheme(theme); }, [theme]);
  const toggleTheme = () => setTheme((t) => {
    const next = t === "light" ? "dark" : "light";
    Store.setTheme(next);
    return next;
  });

  // Navigate between panels and record each step in the browser history
  // so the browser Back button returns to the previous panel/step.
  const go = useCallback((p) => {
    setPanel(p);
    const target = `#${p}`;
    if (window.location.hash !== target) {
      window.history.pushState({ adminPanel: p }, "", target);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Restore the panel from the URL hash when the user presses Back/Forward,
  // and seed a baseline entry so the first Back stays inside the admin area.
  useEffect(() => {
    if (!authed) return;
    const applyHash = () => {
      const h = (window.location.hash || "").replace(/^#/, "").split(":")[0];
      setPanel(h || "dashboard");
    };
    if (window.location.hash) {
      applyHash();
    } else {
      window.history.replaceState({ adminPanel: "dashboard" }, "", "#dashboard");
    }
    window.addEventListener("popstate", applyHash);
    return () => window.removeEventListener("popstate", applyHash);
  }, [authed]);

  useEffect(() => {
    if (!supaOn()) return;
    import("../lib/auth.js").then(({ getSessionMe }) =>
      getSessionMe().then((m) => { if (m && m.role === "admin") setAuthed(true); })
    );
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setLoginError("");
    if (supaOn()) {
      if (!email.trim() || !pwd) { setLoginError("أدخل البريد وكلمة المرور."); return; }
      const res = await signInAdmin(email.trim(), pwd);
      if (res.ok) {
        setAuthed(true);
        setLoginError("");
      } else if (res.error === "not_admin") {
        setLoginError("هذا الحساب ليس مديرًا. اطلب من مدير المقرأة منحك صلاحية admin.");
      } else {
        setLoginError("البريد أو كلمة المرور غير صحيحة.");
      }
      return;
    }
    if (pwd === Store.getSettings().adminPassword) {
      sessionStorage.setItem(SESSION_KEY, "1");
      setAuthed(true);
    } else {
      setLoginError("كلمة المرور غير صحيحة، حاول مرة أخرى.");
    }
  }
  async function logout() {
    if (supaOn()) await authSignOut();
    sessionStorage.removeItem(SESSION_KEY);
    setEmail("");
    setPwd("");
    setAuthed(false);
  }

  if (!authed) {
    return (
      <div className="admin-body">
        <div className="admin-login" style={{ display: "flex" }}>
          <form className="admin-login__card" onSubmit={handleLogin}>
            <img src="/assets/logo.png" alt="" className="admin-login__logo" />
            <h1>لوحة الإدارة</h1>
            <p>مقرأة الإسراء العالمية</p>
            <div className="field">
              {supaOn() ? (
                <>
                  <label htmlFor="adminEmail">البريد الإلكتروني (حساب المدير)</label>
                  <input type="email" id="adminEmail" placeholder="admin@mail.com" autoComplete="username"
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </>
              ) : null}
              <label htmlFor="pwd">كلمة المرور</label>
              <input type="password" id="pwd" placeholder="أدخل كلمة المرور" autoComplete="current-password"
                value={pwd} onChange={(e) => setPwd(e.target.value)} />
            </div>
            <button type="submit" className="btn btn--gold btn--block" style={{ marginTop: 16 }}>دخول</button>
            <div className="admin-login__error">{loginError}</div>
            <Link to="/" className="btn btn--ghost btn--block" style={{ marginTop: 12 }}>← العودة إلى الصفحة الرئيسية</Link>
            <p style={{ marginTop: 14, fontSize: ".8rem", opacity: .7 }}>
              {supaOn()
                ? "سجّل دخولك بحساب مدير (role=admin في Supabase)."
                : "كلمة المرور الافتراضية: israa2026 (يمكن تغييرها من الإعدادات)"}
            </p>
          </form>
        </div>
        <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
      </div>
    );
  }

  const newCount = requests.filter((r) => r.status === "new").length;
  const navItem = (p, ic, label, extra) => (
    <button className={panel === p ? "active" : ""} onClick={() => go(p)}>
      <span className="admin-nav__ic">{ic}</span> {label} {extra}
    </button>
  );

  return (
    <div className="admin-body">
      <div className="admin-topbar">
        <div className="container admin-topbar__brand" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div className="admin-topbar__brand">
            <img src="/assets/logo.png" alt="" />
            <b>لوحة الإدارة</b>
          </div>
          <div className="admin-topbar__actions">
            <Link to="/" className="btn btn--gold btn--sm">🏠 الصفحة الرئيسية</Link>
            <button className="theme-toggle" type="button" aria-label="الوضع الليلي / النهاري" onClick={toggleTheme}>
              {theme === "light" ? "☀️" : "🌙"}
            </button>
            <button className="btn btn--gold-outline btn--sm" onClick={logout}>خروج</button>
          </div>
        </div>
      </div>

      <div className="container admin-layout">
        <nav className="admin-nav">
          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("dashboard", "▦", "لوحة التحكم")}
            <Link to="/" className="admin-nav__link"><span className="admin-nav__ic">⌂</span> الصفحة الرئيسية</Link>
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">التسجيل</span>
            {navItem("requests", "✉", "الطلبات", <span className="badge">{newCount}</span>)}
            {navItem("students", "🎓", "ملفات الطلاب")}
            {navItem("reports", "📋", "التقارير")}
            {navItem("fees", "💰", "المستحقات المالية")}
            {navItem("certs", "📜", "الشهادات الصادرة")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">المحتوى</span>
            {navItem("homecontent", "🏠", "الصفحة الرئيسية")}
            {navItem("schedule", "◷", "الجدول")}
            {navItem("live", "🔴", "الحلقات المباشرة")}
            {navItem("management", "☗", "إدارة المقرأة")}
            {navItem("supervisors", "✦", "المعلّمون")}
            {navItem("blog", "📝", "المدوّنة")}
            {navItem("media", "🎧", "المركز الإعلامي")}
            {navItem("library", "📚", "المكتبة")}
            {navItem("honor", "🏅", "لوحة الشرف")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">الحساب</span>
            {navItem("settings", "⚙", "الإعدادات")}
            <button className="admin-nav__link" onClick={logout}><span className="admin-nav__ic">⏻</span> تسجيل الخروج</button>
          </div>
        </nav>

        <div>
          {panel === "dashboard" && (
            <DashboardPanel requests={requests} schedule={schedule} management={management} go={go} />
          )}
          {panel === "requests" && (
            <RequestsPanel requests={requests} supervisors={supervisors} reload={reloadRequests} toast={toast} />
          )}
          {panel === "homecontent" && (
            <HomeContentPanel toast={toast} />
          )}
          {panel === "schedule" && (
            <SchedulePanel schedule={schedule} reload={reloadSchedule} toast={toast} />
          )}
          {panel === "management" && (
            <ManagementPanel management={management} reload={reloadManagement} toast={toast} />
          )}
          {panel === "supervisors" && (
            <SupervisorsPanel supervisors={supervisors} reload={reloadSupervisors} toast={toast} />
          )}
          {panel === "live" && (
            <LivePanel live={live} schedule={schedule} reload={reloadLive} toast={toast} />
          )}
          {panel === "honor" && (
            <HonorPanel honors={honors} reload={reloadHonors} toast={toast} />
          )}
          {panel === "blog" && (
            <BlogPanel posts={blog} reload={reloadBlog} toast={toast} defaultAuthor="إدارة المقرأة" />
          )}
          {panel === "media" && (
            <MediaPanel items={media} reload={reloadMedia} toast={toast} />
          )}
          {panel === "library" && (
            <LibraryPanel items={library} reload={reloadLibrary} toast={toast} />
          )}
          {panel === "students" && (
            <StudentsPanel
              students={requests}
              progress={progress}
              tasks={tasks}
              exams={exams}
              subjects={subjects}
              subjectGrades={subjectGrades}
              reloadProgress={reloadProgress}
              reloadTasks={reloadTasks}
              reloadExams={reloadExams}
              reloadSubjectGrades={reloadSubjectGrades}
              toast={toast}
              showCohortChart
              showGradesCohort
              isAdmin
            />
          )}
          {panel === "fees" && (
            <FeesPanel students={requests} fees={fees} reload={reloadFees} toast={toast} />
          )}
          {panel === "reports" && (
            <AdminReportsPanel
              requests={requests}
              progress={progress}
              tasks={tasks}
              exams={exams}
              subjects={subjects}
              subjectGrades={subjectGrades}
              schedule={schedule}
              live={live}
              supervisors={supervisors}
              certificates={certificates}
              toast={toast}
            />
          )}
          {panel === "certs" && (
            <CertificatesPanel toast={toast} />
          )}
          {panel === "settings" && (
            <SettingsPanel toast={toast} reloadAll={() => { reloadSchedule(); reloadManagement(); }} />
          )}
        </div>
      </div>

      <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
    </div>
  );
}

/* ===================== DASHBOARD ===================== */
function DashboardPanel({ requests, schedule, management, go }) {
  const newCount = requests.filter((r) => r.status === "new").length;
  const cards = [
    { p: "homecontent", ic: "🏠", t: "الصفحة الرئيسية", s: "كلمة المدير والنصوص والبنود الظاهرة للزوار" },
    { p: "requests", ic: "📥", t: "الطلبات", s: "استعراض ومعالجة طلبات التسجيل" },
    { p: "fees", ic: "💰", t: "المستحقات المالية", s: "رسوم ومستحقات الطلاب" },
    { p: "reports", ic: "📋", t: "التقارير", s: "تقارير الطلاب والإنجاز والدرجات والمعلّمين" },
    { p: "schedule", ic: "🗓️", t: "الجدول", s: "إدارة مواعيد التسميع والدروس" },
    { p: "media", ic: "🎧", t: "المركز الإعلامي", s: "إضافة بودكاست ومحاضرات وفيديوهات وقصص" },
    { p: "library", ic: "📚", t: "المكتبة", s: "كتب ومصادر وروابط تحميل في قسم المكتبة" },
    { p: "management", ic: "👥", t: "إدارة المقرأة", s: "أعضاء الفريق الظاهرون في الموقع" },
    { p: "settings", ic: "⚙️", t: "الإعدادات", s: "بيانات الموقع والربط والأمان" },
  ];
  return (
    <section className="admin-panel active">
      <div className="dash-welcome">
        <div className="dash-welcome__text">
          <span className="dash-welcome__tag">لوحة تحكم الإدارة</span>
          <h2>مرحبًا بك في مقرأة الإسراء العالمية</h2>
          <p>تم تسجيل الدخول بصلاحية المدير العام</p>
        </div>
        <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
      </div>
      <div className="admin-stats">
        <div className="admin-stat"><b>{requests.length}</b><span>إجمالي الطلبات</span></div>
        <div className="admin-stat"><b>{newCount}</b><span>طلبات جديدة</span></div>
        <div className="admin-stat"><b>{schedule.length}</b><span>مواعيد الجدول</span></div>
        <div className="admin-stat"><b>{management.length}</b><span>أعضاء الإدارة</span></div>
      </div>
      <h3 className="dash-subtitle">العناصر الرئيسية</h3>
      <div className="dash-actions">
        {cards.map((c) => (
          <button className="dash-card" key={c.p} onClick={() => go(c.p)}>
            <span className="dash-card__ic">{c.ic}</span><b>{c.t}</b><span>{c.s}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ===================== REQUESTS ===================== */
function RequestsPanel({ requests, supervisors, reload, toast }) {
  const counts = {
    total: requests.length,
    new: requests.filter((r) => r.status === "new").length,
    contacted: requests.filter((r) => r.status === "contacted").length,
    done: requests.filter((r) => r.status === "done").length,
  };
  // المعلّمون المتاحون لطالبٍ حسب جنسه (لا يُسند معلّم ذكر لطالبة وبالعكس).
  const supsFor = (gender) =>
    (supervisors || []).filter((s) => s.name && (!gender || !s.gender || s.gender === gender));
  const GLABEL = { male: "ذكر", female: "أنثى" };

  function cycleStatus(r) {
    const next = STATUS_NEXT[r.status] || "new";
    if (cloudOn()) { Cloud.admin("reg_update", { id: r.id, patch: { status: next } }); toast("جارٍ التحديث…"); afterWrite(reload); }
    else { Store.updateRegistration(r.id, { status: next }); reload(); }
  }

  function assignSupervisor(r, value) {
    const v = (value || "").trim();
    if (v === (r.supervisor || "")) return;
    if (cloudOn()) { Cloud.admin("reg_update", { id: r.id, patch: { supervisor: v } }); toast("جارٍ حفظ المعلّم…"); afterWrite(reload); }
    else { Store.updateRegistration(r.id, { supervisor: v }); reload(); toast(v ? "تم تعيين المعلّم" : "تم إلغاء المعلّم"); }
  }

  function onSupChange(r, val) {
    if (val === "__other__") {
      const name = prompt("اكتب اسم المعلّم:", r.supervisor || "");
      if (name === null) return;
      assignSupervisor(r, name);
    } else {
      assignSupervisor(r, val);
    }
  }
  function remove(r) {
    if (!confirm("حذف هذا الطلب؟")) return;
    if (cloudOn()) { Cloud.admin("reg_remove", { id: r.id }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.removeRegistration(r.id); reload(); toast("تم حذف الطلب"); }
  }
  function clearAll() {
    if (!confirm("سيتم حذف جميع الطلبات نهائيًا. متابعة؟")) return;
    if (cloudOn()) { Cloud.admin("reg_clear", {}); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.clearRegistrations(); reload(); toast("تم حذف جميع الطلبات"); }
  }
  function exportCsv() {
    if (!requests.length) { toast("لا توجد طلبات للتصدير"); return; }
    const head = ["التاريخ", "الاسم", "الجنس", "البريد", "الهاتف", "البرنامج", "ملاحظات", "المعلّم", "الحالة"];
    const rows = requests.map((r) => [fmtDate(r.date), r.name, GLABEL[r.gender] || "", r.email, r.phone, r.program || "", (r.notes || "").replace(/\n/g, " "), r.supervisor || "", STATUS[r.status] || r.status]);
    const csv = "\uFEFF" + [head, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "registrations-" + new Date().toISOString().slice(0, 10) + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="admin-panel active">
      <div className="admin-stats">
        <div className="admin-stat"><b>{counts.total}</b><span>إجمالي الطلبات</span></div>
        <div className="admin-stat"><b>{counts.new}</b><span>جديدة</span></div>
        <div className="admin-stat"><b>{counts.contacted}</b><span>تم التواصل</span></div>
        <div className="admin-stat"><b>{counts.done}</b><span>مكتملة</span></div>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>طلبات التسجيل</h2>
            <p className="muted">الطلبات الواردة من نموذج التسجيل في الموقع. اضغط على الحالة لتغييرها.</p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn--gold-outline btn--sm" onClick={exportCsv}>تصدير CSV</button>
            <button className="btn btn--danger btn--sm" onClick={clearAll}>حذف الكل</button>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>التاريخ</th><th>الاسم</th><th>الجنس</th><th>البريد</th><th>الهاتف</th><th>البرنامج</th><th>ملاحظات</th><th>المعلّم</th><th>الحالة</th><th></th></tr>
            </thead>
            <tbody>
              {!requests.length ? (
                <tr><td colSpan="10" className="schedule__empty">لا توجد طلبات حتى الآن.</td></tr>
              ) : (
                requests.map((r) => {
                  const supNames = supsFor(r.gender).map((s) => s.name);
                  return (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{fmtDate(r.date)}</td>
                    <td><strong>{r.name}</strong></td>
                    <td>{GLABEL[r.gender] || "—"}</td>
                    <td>{r.email}</td>
                    <td>{r.phone}</td>
                    <td>{r.program || "—"}</td>
                    <td>{r.notes || "—"}</td>
                    <td>
                      <select
                        className="sup-select"
                        value={r.supervisor || ""}
                        onChange={(e) => onSupChange(r, e.target.value)}
                        title={r.gender ? "تعيين معلّم للطالب (نفس الجنس)" : "تعيين معلّم للطالب"}
                      >
                        <option value="">— بدون معلّم —</option>
                        {supsFor(r.gender).map((s) => (
                          <option key={s.name} value={s.name}>{s.role ? `${s.name} — ${s.role}` : s.name}</option>
                        ))}
                        {r.supervisor && !supNames.includes(r.supervisor) && (
                          <option value={r.supervisor}>{r.supervisor}</option>
                        )}
                        <option value="__other__">أخرى…</option>
                      </select>
                    </td>
                    <td><span className={"status-pill status-" + r.status} style={{ cursor: "pointer" }} onClick={() => cycleStatus(r)}>{STATUS[r.status] || r.status}</span></td>
                    <td><button className="icon-btn" title="حذف" onClick={() => remove(r)}>✕</button></td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== SCHEDULE ===================== */
function SchedulePanel({ schedule, reload, toast }) {
  const empty = { day: Store.DAYS[0], time: "", type: "recite", program: "", title: "", teacher: "", gender: "" };
  const [form, setForm] = useState(empty);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const GLABEL = { male: "ذكور", female: "إناث" };

  function add(e) {
    e.preventDefault();
    const entry = { ...form, title: form.title.trim(), teacher: form.teacher.trim() };
    if (cloudOn()) { entry.id = "s" + Date.now(); Cloud.admin("sched_add", { data: entry }); toast("جارٍ الإضافة…"); afterWrite(reload); }
    else { Store.addSchedule(entry); reload(); toast("تمت إضافة الموعد"); }
    setForm(empty);
  }
  function remove(id) {
    if (cloudOn()) { Cloud.admin("sched_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.removeSchedule(id); reload(); toast("تم حذف الموعد"); }
  }
  function reset() {
    if (!confirm("استعادة الجدول الافتراضي؟")) return;
    if (cloudOn()) { Cloud.admin("sched_set", { data: Store.getDefaultSchedule() }); toast("جارٍ الاستعادة…"); afterWrite(reload); }
    else { Store.resetSchedule(); reload(); toast("تم استعادة الجدول الافتراضي"); }
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إضافة موعد جديد</h2>
        <p className="muted">أضف مواعيد التسميع والدروس لتظهر في جدول الموقع وفي قسم «التعلّم عن بُعد»، وتُضاف تلقائيًا لطلاب المعلّم.</p>
        <form className="admin-form" onSubmit={add}>
          <div className="field">
            <label htmlFor="sDay">اليوم</label>
            <select id="sDay" value={form.day} onChange={set("day")} required>
              {Store.DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sTime">الوقت</label>
            <input type="time" id="sTime" value={form.time} onChange={set("time")} required />
          </div>
          <div className="field">
            <label htmlFor="sType">النوع</label>
            <select id="sType" value={form.type} onChange={set("type")} required>
              <option value="recite">تسميع</option>
              <option value="lesson">درس</option>
              <option value="memorize">حفظ</option>
              <option value="exam">اختبار</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="sProgram">البرنامج المرتبط</label>
            <select id="sProgram" value={form.program} onChange={set("program")}>
              <option value="">عام (لكل الطلاب)</option>
              {Store.PROGRAMS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sGender">مخصّص لـ</label>
            <select id="sGender" value={form.gender} onChange={set("gender")}>
              <option value="">الجميع</option>
              <option value="male">الذكور</option>
              <option value="female">الإناث</option>
            </select>
          </div>
          <div className="field field--full">
            <label htmlFor="sTitle">عنوان الحلقة / الدرس</label>
            <input type="text" id="sTitle" placeholder="مثال: تسميع حلقة الحفظ (أ)" value={form.title} onChange={set("title")} required />
          </div>
          <div className="field field--full">
            <label htmlFor="sTeacher">المعلّم</label>
            <input type="text" id="sTeacher" placeholder="اسم المعلّم" value={form.teacher} onChange={set("teacher")} />
          </div>
          <button type="submit" className="btn btn--gold btn--sm">إضافة الموعد</button>
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>المواعيد الحالية</h2><p className="muted">قائمة بكل المواعيد المعروضة في الموقع.</p></div>
          <button className="btn btn--gold-outline btn--sm" onClick={reset}>استعادة الافتراضي</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>اليوم</th><th>الوقت</th><th>العنوان</th><th>النوع</th><th>البرنامج</th><th>مخصّص لـ</th><th>المعلّم</th><th></th></tr></thead>
            <tbody>
              {!schedule.length ? (
                <tr><td colSpan="8" className="schedule__empty">لا توجد مواعيد.</td></tr>
              ) : (
                schedule.map((e) => (
                  <tr key={e.id}>
                    <td>{e.day}</td>
                    <td>{e.time}</td>
                    <td>{e.title}</td>
                    <td><span className={"sched-type sched-type--" + (["recite", "lesson", "exam", "memorize"].indexOf(e.type) >= 0 ? e.type : "recite")}>{(Store.TYPES && Store.TYPES[e.type]) || "تسميع"}</span></td>
                    <td>{e.program || "عام"}</td>
                    <td>{GLABEL[e.gender] || "الجميع"}</td>
                    <td>{e.teacher || "—"}</td>
                    <td><button className="icon-btn" title="حذف" onClick={() => remove(e.id)}>✕</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== MANAGEMENT ===================== */
function ManagementPanel({ management, reload, toast }) {
  const empty = { name: "", role: "", phone: "" };
  const [form, setForm] = useState(empty);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function add(e) {
    e.preventDefault();
    const entry = { name: form.name.trim(), role: form.role.trim(), phone: form.phone.trim() };
    if (cloudOn()) { entry.id = "m" + Date.now(); Cloud.admin("mgmt_add", { data: entry }); toast("جارٍ الإضافة…"); afterWrite(reload); }
    else { Store.addManagement(entry); reload(); toast("تمت إضافة العضو"); }
    setForm(empty);
  }
  function remove(id) {
    if (cloudOn()) { Cloud.admin("mgmt_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.removeManagement(id); reload(); toast("تم حذف العضو"); }
  }
  function reset() {
    if (!confirm("استعادة قائمة الإدارة الافتراضية؟")) return;
    if (cloudOn()) { Cloud.admin("mgmt_set", { data: Store.getDefaultManagement() }); toast("جارٍ الاستعادة…"); afterWrite(reload); }
    else { Store.resetManagement(); reload(); toast("تم استعادة القائمة الافتراضية"); }
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إضافة عضو إدارة</h2>
        <p className="muted">يظهر هؤلاء في قسم «إدارة المقرأة» في الصفحة الرئيسية.</p>
        <form className="admin-form" onSubmit={add}>
          <div className="field"><label htmlFor="mName">الاسم</label><input type="text" id="mName" placeholder="اسم العضو" value={form.name} onChange={set("name")} required /></div>
          <div className="field"><label htmlFor="mRole">المنصب</label><input type="text" id="mRole" placeholder="مثال: المدير العام" value={form.role} onChange={set("role")} required /></div>
          <div className="field"><label htmlFor="mPhone">هاتف (اختياري)</label><input type="text" id="mPhone" placeholder="+966 ..." value={form.phone} onChange={set("phone")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">إضافة العضو</button>
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>أعضاء الإدارة</h2><p className="muted">القائمة الظاهرة للزوّار في الموقع.</p></div>
          <button className="btn btn--gold-outline btn--sm" onClick={reset}>استعادة الافتراضي</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>الاسم</th><th>المنصب</th><th>الهاتف</th><th></th></tr></thead>
            <tbody>
              {!management.length ? (
                <tr><td colSpan="4" className="schedule__empty">لا يوجد أعضاء.</td></tr>
              ) : (
                management.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.role}</td>
                    <td>{m.phone || "—"}</td>
                    <td><button className="icon-btn" title="حذف" onClick={() => remove(m.id)}>✕</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== TEACHERS (SUPERVISORS LIST) ===================== */
function SupervisorsPanel({ supervisors, reload, toast }) {
  const empty = { name: "", phone: "", gender: "male", role: "" };
  const GLABEL = { male: "ذكر", female: "أنثى" };
  const [form, setForm] = useState(empty);
  const [avV, setAvV] = useState(0);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const roleOptions = (gender) => Store.getTeacherRoles(gender);

  function onGenderChange(e) {
    const gender = e.target.value;
    setForm((f) => {
      const roles = roleOptions(gender);
      return { ...f, gender, role: roles.includes(f.role) ? f.role : "" };
    });
  }

  function onAvatar(id, e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(id, reader.result); setAvV((v) => v + 1); toast("تم حفظ الصورة"); };
    reader.readAsDataURL(file);
  }

  function add(e) {
    e.preventDefault();
    const entry = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      gender: form.gender || "male",
      role: form.role || "",
    };
    if (!entry.name) return;
    if (!entry.role) { toast("اختر دور/مهمة المعلّم"); return; }
    if (cloudOn()) { entry.id = "sup" + Date.now(); Cloud.admin("sup_add", { data: entry }); toast("جارٍ الإضافة…"); afterWrite(reload); }
    else { Store.addSupervisor(entry); reload(); toast("تمت إضافة المعلّم"); }
    setForm(empty);
  }
  function updateRole(id, role) {
    if (cloudOn()) { toast("التعديل محلي فقط حاليًا"); return; }
    Store.updateSupervisor(id, { role }); reload(); toast("تم تحديث الدور");
  }
  function remove(id) {
    if (cloudOn()) { Cloud.admin("sup_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.removeSupervisor(id); reload(); toast("تم حذف المعلّم"); }
  }
  function reset() {
    if (!confirm("استعادة قائمة المعلّمين الافتراضية؟")) return;
    if (cloudOn()) { Cloud.admin("sup_set", { data: Store.getDefaultSupervisors() }); toast("جارٍ الاستعادة…"); afterWrite(reload); }
    else { Store.resetSupervisors(); reload(); toast("تم استعادة القائمة الافتراضية"); }
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إضافة معلّم</h2>
        <p className="muted">يختار مدير المقرأة من هذه القائمة معلّم كل طالب، ويظهر الاسم والدور في ملف الطالب.</p>
        <form className="admin-form" onSubmit={add}>
          <div className="field"><label htmlFor="supName">اسم المعلّم/ة</label><input type="text" id="supName" placeholder="اسم المعلّم/ة" value={form.name} onChange={set("name")} required /></div>
          <div className="field"><label htmlFor="supGender">الجنس</label>
            <select id="supGender" value={form.gender} onChange={onGenderChange}>
              <option value="male">ذكر</option>
              <option value="female">أنثى</option>
            </select>
          </div>
          <div className="field"><label htmlFor="supRole">الدور / المهمة</label>
            <select id="supRole" value={form.role} onChange={set("role")} required>
              <option value="">— اختر الدور —</option>
              {roleOptions(form.gender).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="supPhone">هاتف / وسيلة تواصل (اختياري)</label><input type="text" id="supPhone" placeholder="+966 ..." value={form.phone} onChange={set("phone")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">إضافة المعلّم</button>
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>قائمة المعلّمين</h2><p className="muted">المعلّمون المتاحون لتعيينهم للطلاب.</p></div>
          <button className="btn btn--gold-outline btn--sm" onClick={reset}>استعادة الافتراضي</button>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table" data-rev={avV}>
            <thead><tr><th>الصورة</th><th>الاسم</th><th>الدور</th><th>الجنس</th><th>الهاتف</th><th></th></tr></thead>
            <tbody>
              {!supervisors.length ? (
                <tr><td colSpan="6" className="schedule__empty">لا يوجد معلّمون.</td></tr>
              ) : (
                supervisors.map((m) => {
                  const av = Store.getAvatar(m.id);
                  const roles = roleOptions(m.gender || "male");
                  return (
                    <tr key={m.id}>
                      <td>
                        <div className="avatar-cell">
                          {av ? <img className="avatar-cell__img" src={av} alt={m.name} /> : <span className="avatar-cell__img" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--panel)" }}>{(m.name || "؟").charAt(0)}</span>}
                          <label>📷 صورة<input type="file" accept="image/*" hidden onChange={(e) => onAvatar(m.id, e)} /></label>
                        </div>
                      </td>
                      <td><strong>{m.name}</strong></td>
                      <td>
                        <select className="sup-select" value={m.role || ""} onChange={(e) => updateRole(m.id, e.target.value)}>
                          <option value="">— بدون —</option>
                          {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                          {m.role && !roles.includes(m.role) && <option value={m.role}>{m.role}</option>}
                        </select>
                      </td>
                      <td>{GLABEL[m.gender] || "—"}</td>
                      <td>{m.phone || "—"}</td>
                      <td><button className="icon-btn" title="حذف" onClick={() => remove(m.id)}>✕</button></td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== LIVE SESSIONS ===================== */
function LivePanel({ live, schedule, reload, toast }) {
  const empty = { title: "", topic: "", teacher: "", link: "", time: "", gender: "" };
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState("");
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const GLABEL = { male: "ذكور", female: "إناث" };

  function submit(e) {
    e.preventDefault();
    const entry = {
      title: form.title.trim(), topic: form.topic.trim(),
      teacher: form.teacher.trim(), link: form.link.trim(), time: form.time.trim(),
      gender: form.gender,
    };
    if (!entry.title && !entry.topic && !entry.teacher) { toast("اكتب عنوان اللقاء على الأقل"); return; }
    if (editId) {
      if (cloudOn()) { Cloud.admin("live_update", { id: editId, patch: entry }); toast("جارٍ التحديث…"); afterWrite(reload); }
      else { Store.updateLiveSession(editId, entry); reload(); toast("تم تحديث الحلقة"); }
    } else {
      if (cloudOn()) { entry.id = "live" + Date.now(); Cloud.admin("live_add", { data: entry }); toast("جارٍ الإضافة…"); afterWrite(reload); }
      else { Store.addLiveSession(entry); reload(); toast("تمت إضافة الحلقة"); }
    }
    setForm(empty);
    setEditId("");
  }
  function edit(s) {
    setEditId(s.id);
    setForm({ title: s.title || "", topic: s.topic || "", teacher: s.teacher || "", link: s.link || "", time: s.time || "", gender: s.gender || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function cancelEdit() { setForm(empty); setEditId(""); }
  function remove(id) {
    if (cloudOn()) { Cloud.admin("live_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.removeLiveSession(id); reload(); toast("تم حذف الحلقة"); }
  }
  function clearAll() {
    if (!confirm("حذف جميع الحلقات المباشرة؟")) return;
    if (cloudOn()) { Cloud.admin("live_set", { data: [] }); toast("جارٍ الحذف…"); afterWrite(reload); }
    else { Store.saveLiveSessions([]); reload(); toast("تم حذف الحلقات"); }
  }
  function importFromSchedule() {
    if (!schedule.length) { toast("لا يوجد جدول للاستيراد منه"); return; }
    const imported = schedule.map((e) => ({
      id: "live" + Date.now() + Math.random().toString(36).slice(2, 6),
      title: e.title || "",
      topic: (Store.TYPES && Store.TYPES[e.type]) || "",
      teacher: e.teacher || "",
      link: "",
      time: (e.day || "") + " · " + (e.time || ""),
    }));
    if (cloudOn()) { Cloud.admin("live_set", { data: imported }); toast("جارٍ الاستيراد…"); afterWrite(reload); }
    else { Store.saveLiveSessions(imported); reload(); toast("تم استيراد " + imported.length + " حلقة — عدّل الروابط ثم احفظ"); }
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>{editId ? "تعديل حلقة مباشرة" : "إضافة حلقة مباشرة"}</h2>
        <p className="muted">تظهر هذه الحلقات في قسم «التعلّم عن بُعد» في الصفحة الرئيسية، وكل حلقة لها زر انضمام خاص بها.</p>
        <form className="admin-form" onSubmit={submit}>
          <div className="field field--full"><label>عنوان اللقاء</label><input type="text" placeholder="مثال: حلقة تلاوة وتجويد" value={form.title} onChange={set("title")} /></div>
          <div className="field field--full"><label>موضوع اللقاء</label><input type="text" placeholder="مثال: أحكام النون الساكنة والتنوين" value={form.topic} onChange={set("topic")} /></div>
          <div className="field"><label>المعلّم المقدّم</label><input type="text" placeholder="اسم المعلّم" value={form.teacher} onChange={set("teacher")} /></div>
          <div className="field"><label>الوقت (اختياري)</label><input type="text" placeholder="مثال: السبت · 18:00" value={form.time} onChange={set("time")} /></div>
          <div className="field"><label>مخصّص لـ</label><select value={form.gender} onChange={set("gender")}><option value="">الجميع</option><option value="male">الذكور</option><option value="female">الإناث</option></select></div>
          <div className="field field--full"><label>رابط الانضمام (زووم / واتساب)</label><input type="text" placeholder="https://zoom.us/j/... أو https://wa.me/9665xxxxxxx أو رقم واتساب" value={form.link} onChange={set("link")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">{editId ? "حفظ التعديل" : "إضافة الحلقة"}</button>
          {editId && <button type="button" className="btn btn--gold-outline btn--sm" onClick={cancelEdit}>إلغاء</button>}
        </form>
      </div>
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>الحلقات المباشرة الحالية</h2><p className="muted">تظهر كلها للزوّار. اضغط «تعديل» لتغيير أي حلقة.</p></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn--gold-outline btn--sm" onClick={importFromSchedule}>استيراد من الجدول</button>
            {live.length > 0 && <button className="btn btn--danger btn--sm" onClick={clearAll}>حذف الكل</button>}
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>العنوان</th><th>الموضوع</th><th>المعلّم</th><th>الوقت</th><th>مخصّص لـ</th><th>الرابط</th><th></th></tr></thead>
            <tbody>
              {!live.length ? (
                <tr><td colSpan="7" className="schedule__empty">لا توجد حلقات مباشرة بعد — ستظهر بطاقة واحدة من الإعدادات حتى تضيف حلقات.</td></tr>
              ) : live.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.title || "—"}</strong></td>
                  <td>{e.topic || "—"}</td>
                  <td>{e.teacher || "—"}</td>
                  <td>{e.time || "—"}</td>
                  <td>{GLABEL[e.gender] || "الجميع"}</td>
                  <td>{e.link ? <a href={e.link} target="_blank" rel="noreferrer" style={{ color: "var(--gold-300)" }}>رابط ↗</a> : <span className="muted">—</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <button className="icon-btn" title="تعديل" onClick={() => edit(e)}>✎</button>
                    <button className="icon-btn" title="حذف" onClick={() => remove(e.id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ===================== SETTINGS ===================== */
function SettingsPanel({ toast, reloadAll }) {
  const [s, setS] = useState(() => Store.getSettings());
  const [gStatus, setGStatus] = useState({ text: "", error: false });
  const [newPwd, setNewPwd] = useState("");
  const [visitorCount, setVisitorCount] = useState(() => getVisitorCount());
  const set = (k) => (e) => setS((o) => ({ ...o, [k]: e.target.value }));

  function saveSettings(e) {
    e.preventDefault();
    Store.saveSettings({
      academyName: s.academyName.trim(),
      tagline: (s.tagline || "").trim(),
      email: (s.email || "").trim(),
      phone: (s.phone || "").trim(),
      location: (s.location || "").trim(),
      whatsapp: (s.whatsapp || "").trim(),
      facebook: (s.facebook || "").trim(),
      youtube: (s.youtube || "").trim(),
      instagram: (s.instagram || "").trim(),
      twitter: (s.twitter || "").trim(),
      liveLink: (s.liveLink || "").trim(),
      liveLabel: (s.liveLabel || "").trim(),
      liveNote: (s.liveNote || "").trim(),
      liveTitle: (s.liveTitle || "").trim(),
      liveTopic: (s.liveTopic || "").trim(),
      liveTeacher: (s.liveTeacher || "").trim(),
      defaultTheme: s.defaultTheme,
      registrationOpen: String(s.registrationOpen) === "true",
    });
    toast("تم حفظ الإعدادات بنجاح");
  }
  function saveCertTpl(e) {
    e.preventDefault();
    Store.saveSettings({
      certAcademySub: (s.certAcademySub || "").trim(),
      certTitle: (s.certTitle || "").trim(),
      certLeadSuffix: (s.certLeadSuffix || "").trim(),
      certAchievementLabel: (s.certAchievementLabel || "").trim(),
      certGradeLabel: (s.certGradeLabel || "").trim(),
      certBodyText: (s.certBodyText || "").trim(),
      certSignLabel: (s.certSignLabel || "").trim(),
      certSealLabel: (s.certSealLabel || "").trim(),
    });
    toast("تم حفظ قالب الشهادة");
  }
  function saveGoogle(e) {
    e.preventDefault();
    Store.saveSettings({ googleScriptUrl: (s.googleScriptUrl || "").trim(), googleToken: (s.googleToken || "").trim() });
    toast("تم حفظ إعدادات الربط");
  }
  async function testGoogle() {
    Store.saveSettings({ googleScriptUrl: (s.googleScriptUrl || "").trim(), googleToken: (s.googleToken || "").trim() });
    if (!cloudOn()) { setGStatus({ text: "الرجاء إدخال رابط صحيح يبدأ بـ https://", error: true }); return; }
    setGStatus({ text: "جارٍ الاختبار…", error: false });
    try {
      const sched = await Cloud.fetchSchedule();
      const reg = await Cloud.fetchRegistrations();
      if (sched && sched.ok) {
        if (reg && reg.ok) setGStatus({ text: "✓ تم الاتصال بنجاح، والرمز السري صحيح.", error: false });
        else setGStatus({ text: "✓ تم الاتصال، لكن الرمز السري غير مطابق (لن تظهر الطلبات).", error: false });
      } else {
        setGStatus({ text: "تعذّر قراءة البيانات — تأكد من نشر التطبيق بصلاحية (أي شخص).", error: true });
      }
    } catch (err) {
      setGStatus({ text: "فشل الاتصال — تحقق من الرابط ومن نشر التطبيق.", error: true });
    }
  }
  function savePassword(e) {
    e.preventDefault();
    const v = newPwd.trim();
    if (!v) { toast("لم يتم تغيير كلمة المرور"); return; }
    Store.saveSettings({ adminPassword: v });
    setNewPwd("");
    toast("تم تحديث كلمة المرور");
  }
  function resetAll() {
    if (confirm("سيتم استعادة كل الإعدادات والجدول إلى الوضع الافتراضي (لن تُحذف الطلبات). متابعة؟")) {
      Store.resetSettings();
      Store.resetSchedule();
      setS(Store.getSettings());
      reloadAll();
      toast("تمت إعادة الضبط");
    }
  }
  async function saveVisitorBase(e) {
    e.preventDefault();
    const base = setVisitorCountBase(s.visitorCountBase);
    setS((o) => ({ ...o, visitorCountBase: base }));
    if (cloudOn()) {
      try {
        await Cloud.admin("visitor_set_base", { value: base });
        const n = await refreshVisitorCount();
        setVisitorCount(n);
        toast("تم حفظ رقم البداية وتحديث العداد");
        return;
      } catch { /* fallback */ }
    }
    setVisitorCount(getVisitorCount());
    toast("تم حفظ رقم البداية");
  }
  async function refreshVisitors() {
    const n = await refreshVisitorCount();
    setVisitorCount(n);
    toast("تم تحديث عدد الزوار");
  }
  async function resetVisitors() {
    if (!confirm("إعادة ضبط عدّاد الزوار؟")) return;
    if (cloudOn()) {
      try {
        await Cloud.admin("visitor_reset");
        const n = await refreshVisitorCount();
        setVisitorCount(n);
        toast("تم إعادة ضبط العداد");
        return;
      } catch { /* fallback */ }
    }
    setVisitorCount(resetLocalVisitorCount());
    toast("تم إعادة ضبط العداد المحلي");
  }
  async function saveChatbot(e) {
    e.preventDefault();
    if (!cloudOn()) {
      toast("فعّل الربط مع Google أولاً لتفعيل المساعد الذكي");
      return;
    }
    const key = String(s.openaiApiKey || "").trim();
    if (key) {
      try {
        await Cloud.admin("openai_set_key", { key });
      } catch {
        toast("تعذّر حفظ مفتاح OpenAI");
        return;
      }
    }
    Store.saveSettings({
      chatbotEnabled: String(s.chatbotEnabled) !== "false",
      openaiModel: (s.openaiModel || "gpt-4o-mini").trim(),
      chatbotConfigured: key ? true : !!Store.getSettings().chatbotConfigured,
    });
    setS((o) => ({ ...o, openaiApiKey: "", chatbotConfigured: key ? true : o.chatbotConfigured }));
    toast(key ? "تم حفظ إعدادات المساعد الذكي" : "تم حفظ الإعدادات");
  }
  async function syncChatKnowledge() {
    if (!cloudOn()) { toast("فعّل الربط مع Google أولاً"); return; }
    toast("جارٍ مزامنة معلومات الموقع…");
    const ok = await syncChatContext();
    if (ok) {
      setS((o) => ({ ...o, chatbotContextSyncedAt: Store.getSettings().chatbotContextSyncedAt }));
      toast("تم تحديث معلومات المساعد من الموقع");
    } else toast("تعذّرت المزامنة — تحقق من الربط");
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <h2>إعدادات المقرأة</h2>
        <p className="muted">تتحكم هذه الإعدادات في بيانات الموقع العام مثل الاسم ومعلومات التواصل. لتحرير كلمة المدير ونصوص الأقسام استخدم لوحة «الصفحة الرئيسية».</p>
        <form className="admin-form" onSubmit={saveSettings}>
          <div className="field field--full"><label>اسم المقرأة</label><input type="text" value={s.academyName} onChange={set("academyName")} /></div>
          <div className="field field--full"><label>الوصف المختصر</label><input type="text" value={s.tagline || ""} onChange={set("tagline")} /></div>
          <div className="field"><label>البريد الإلكتروني</label><input type="text" value={s.email || ""} onChange={set("email")} /></div>
          <div className="field"><label>رقم الهاتف</label><input type="text" value={s.phone || ""} onChange={set("phone")} /></div>
          <div className="field field--full"><label>الموقع / طريقة الحضور</label><input type="text" value={s.location || ""} onChange={set("location")} /></div>
          <div className="field"><label>رابط واتساب (يظهر بجانب الشعار)</label><input type="text" placeholder="https://wa.me/9665xxxxxxx أو رقم" value={s.whatsapp || ""} onChange={set("whatsapp")} /></div>
          <div className="field"><label>رابط فيسبوك (يظهر بجانب الشعار)</label><input type="text" placeholder="https://facebook.com/..." value={s.facebook || ""} onChange={set("facebook")} /></div>
          <div className="field"><label>رابط انستغرام (يظهر بجانب الشعار)</label><input type="text" placeholder="https://instagram.com/..." value={s.instagram || ""} onChange={set("instagram")} /></div>
          <div className="field"><label>رابط يوتيوب</label><input type="text" value={s.youtube || ""} onChange={set("youtube")} /></div>
          <div className="field"><label>رابط تويتر (X)</label><input type="text" value={s.twitter || ""} onChange={set("twitter")} /></div>
          <div className="field field--full"><label>رابط الحلقة المباشرة (زووم / واتساب)</label><input type="text" placeholder="https://zoom.us/j/... أو https://wa.me/9665xxxxxxx أو رقم واتساب" value={s.liveLink || ""} onChange={set("liveLink")} /></div>
          <div className="field"><label>نص زر الانضمام</label><input type="text" placeholder="انضم للحلقة المباشرة" value={s.liveLabel || ""} onChange={set("liveLabel")} /></div>
          <div className="field"><label>ملاحظة أسفل الزر</label><input type="text" placeholder="اضغط للانضمام عبر زووم أو واتساب" value={s.liveNote || ""} onChange={set("liveNote")} /></div>
          <div className="field"><label>الحلقة المباشرة: عنوان اللقاء</label><input type="text" placeholder="مثال: حلقة تلاوة وتجويد" value={s.liveTitle || ""} onChange={set("liveTitle")} /></div>
          <div className="field"><label>الحلقة المباشرة: موضوع اللقاء</label><input type="text" placeholder="مثال: أحكام النون الساكنة" value={s.liveTopic || ""} onChange={set("liveTopic")} /></div>
          <div className="field"><label>الحلقة المباشرة: المعلّم</label><input type="text" placeholder="اسم المعلّم المقدّم" value={s.liveTeacher || ""} onChange={set("liveTeacher")} /></div>
          <div className="field"><label>الوضع الافتراضي للموقع</label>
            <select value={s.defaultTheme} onChange={set("defaultTheme")}><option value="dark">ليلي (داكن)</option><option value="light">نهاري (فاتح)</option></select>
          </div>
          <div className="field"><label>حالة التسجيل</label>
            <select value={String(s.registrationOpen)} onChange={set("registrationOpen")}><option value="true">مفتوح</option><option value="false">مغلق</option></select>
          </div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ الإعدادات</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>قالب الشهادة الرسمية</h2>
        <p className="muted">يتحكم هذا القالب في النصوص الثابتة للشهادة الرسمية. يمكنك تجاوز أي نص لكل شهادة على حدة عند الإصدار.</p>
        <form className="admin-form" onSubmit={saveCertTpl}>
          <div className="field field--full"><label>عنوان إضافي تحت الترويسة (اختياري)</label><input type="text" placeholder="مثال: شهادة إتمام حفظ" value={s.certTitle || ""} onChange={set("certTitle")} /></div>
          <div className="field field--full"><label>وصف المقرأة (يظهر بعد الاسم)</label><input type="text" placeholder="لتعليم وتحفيظ القرآن الكريم" value={s.certAcademySub || ""} onChange={set("certAcademySub")} /></div>
          <div className="field field--full"><label>عبارة التقديم</label><input type="text" placeholder="بتقديرٍ واعتزازٍ بأن الأخ/ت:" value={s.certLeadSuffix || ""} onChange={set("certLeadSuffix")} /></div>
          <div className="field"><label>عبارة الإنجاز</label><input type="text" placeholder="قد أتمَّ وسردَ الجزء:" value={s.certAchievementLabel || ""} onChange={set("certAchievementLabel")} /></div>
          <div className="field"><label>عبارة التقدير</label><input type="text" placeholder="بتقديرٍ:" value={s.certGradeLabel || ""} onChange={set("certGradeLabel")} /></div>
          <div className="field field--full"><label>متن الشهادة (كل سطر فقرة مستقلة)</label><textarea rows="4" placeholder="وذلك بعد اجتياز التسميع..." value={s.certBodyText || ""} onChange={set("certBodyText")} /></div>
          <div className="field"><label>عنوان التوقيع</label><input type="text" placeholder="المعلّم/ة:" value={s.certSignLabel || ""} onChange={set("certSignLabel")} /></div>
          <div className="field"><label>عنوان الختم</label><input type="text" placeholder="الختم:" value={s.certSealLabel || ""} onChange={set("certSealLabel")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ قالب الشهادة</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>عداد زوار الموقع</h2>
        <p className="muted">يظهر العداد في أعلى يمين الصفحة الرئيسية. يُحسب زيارة واحدة لكل جلسة متصفح. عند تفعيل «الربط مع Google» يُحفظ العدد مركزيًا لجميع الزوار.</p>
        <p style={{ marginBottom: 12 }}><strong>العدد الحالي:</strong> {visitorCount.toLocaleString("ar-EG")}</p>
        <form className="admin-form" onSubmit={saveVisitorBase}>
          <div className="field"><label>رقم البداية (اختياري — لدمج زيارات سابقة)</label>
            <input type="number" min="0" step="1" value={s.visitorCountBase ?? 0} onChange={set("visitorCountBase")} />
          </div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ رقم البداية</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={refreshVisitors}>تحديث العدد</button>
          <button type="button" className="btn btn--danger btn--sm" onClick={resetVisitors}>إعادة ضبط العداد</button>
        </form>
      </div>

      <div className="admin-card">
        <h2>المساعد الذكي (ChatGPT)</h2>
        <p className="muted">يردّ المساعد على أسئلة الزوار <strong>فقط</strong> بما يتعلق بمقرأة الإسراء ومحتوى الموقع. يحتاج ربط Google Apps Script ومفتاح OpenAI API.</p>
        <form className="admin-form" onSubmit={saveChatbot}>
          <div className="field"><label>تفعيل المساعد</label>
            <select value={String(s.chatbotEnabled !== false)} onChange={set("chatbotEnabled")}>
              <option value="true">مفعّل</option>
              <option value="false">معطّل</option>
            </select>
          </div>
          <div className="field"><label>نموذج ChatGPT</label>
            <select value={s.openaiModel || "gpt-4o-mini"} onChange={set("openaiModel")}>
              <option value="gpt-4o-mini">gpt-4o-mini (اقتصادي)</option>
              <option value="gpt-4o">gpt-4o (أدق)</option>
            </select>
          </div>
          <div className="field field--full"><label>مفتاح OpenAI API</label>
            <input type="password" placeholder={s.chatbotConfigured ? "•••••••• (محفوظ — اتركه فارغًا للإبقاء)" : "sk-..."} value={s.openaiApiKey || ""} onChange={set("openaiApiKey")} autoComplete="off" />
          </div>
          {s.chatbotContextSyncedAt && (
            <p className="muted" style={{ fontSize: ".82rem" }}>آخر مزامنة للمحتوى: {new Date(s.chatbotContextSyncedAt).toLocaleString("ar-EG")}</p>
          )}
          <button type="submit" className="btn btn--gold btn--sm">حفظ إعدادات المساعد</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={syncChatKnowledge}>مزامنة محتوى الموقع</button>
        </form>
        <p className="muted" style={{ marginTop: 10, fontSize: ".82rem" }}>بعد تحديث السكربت في Google، انشر نسخة جديدة. ثم احفظ المفتاح واضغط «مزامنة محتوى الموقع».</p>
      </div>

      <div className="admin-card">
        <h2>الربط مع Google</h2>
        <p className="muted">اربط الموقع بجدول Google لاستقبال الطلبات وعرض الجدول على كل الأجهزة. اتبع الخطوات في ملف google-setup-AR.txt.</p>
        <form className="admin-form" onSubmit={saveGoogle}>
          <div className="field field--full"><label>رابط تطبيق الويب (Web App URL)</label><input type="text" placeholder="https://script.google.com/macros/s/.../exec" value={s.googleScriptUrl || ""} onChange={set("googleScriptUrl")} /></div>
          <div className="field field--full"><label>رمز الاتصال (يطابق SECRET في السكربت)</label><input type="text" placeholder="israa2026" value={s.googleToken || ""} onChange={set("googleToken")} /></div>
          <button type="submit" className="btn btn--gold btn--sm">حفظ الربط</button>
          <button type="button" className="btn btn--gold-outline btn--sm" onClick={testGoogle}>اختبار الاتصال</button>
        </form>
        <div className="admin-login__error" style={{ color: gStatus.error ? "#ff8a8a" : "var(--gold-300)" }}>{gStatus.text}</div>
      </div>

      <div className="admin-card">
        <h2>الأمان</h2>
        <p className="muted">غيّر كلمة مرور لوحة الإدارة.</p>
        <form className="admin-form" onSubmit={savePassword}>
          <div className="field"><label>كلمة مرور جديدة</label><input type="password" placeholder="اتركه فارغًا لعدم التغيير" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} /></div>
          <button type="submit" className="btn btn--gold-outline btn--sm">تحديث كلمة المرور</button>
        </form>
      </div>

      <SubjectCatalogPanel toast={toast} />

      <div className="admin-card">
        <h2>النسخ الاحتياطي والاسترجاع</h2>
        <p className="muted">احفظ كل بيانات المقرأة في ملف على جهازك حتى لا تضيع عند حذف المتصفّح أو البرنامج، واسترجعها متى شئت أو انقلها لجهاز آخر.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn btn--gold btn--sm" onClick={() => { exportData(); toast("تم تنزيل النسخة الاحتياطية"); }}>⬇ تنزيل نسخة احتياطية</button>
          <label className="btn btn--gold-outline btn--sm" style={{ cursor: "pointer", margin: 0 }}>
            ⬆ استرجاع من ملف
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (!f) return;
                if (!confirm("سيتم استبدال البيانات الحالية بمحتوى الملف. متابعة؟")) { e.target.value = ""; return; }
                importData(f)
                  .then((n) => { toast("تم استرجاع " + n + " مجموعة بيانات"); setTimeout(() => window.location.reload(), 700); })
                  .catch(() => toast("تعذّر قراءة الملف — تأكد أنه نسخة صحيحة"));
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p className="muted" style={{ marginTop: 12, fontSize: ".82rem" }}>للحفظ الدائم والمزامنة بين كل الأجهزة تلقائيًا، فعّل «الربط مع Google» بالأعلى.</p>
      </div>

      <div className="admin-card">
        <h2>بيانات تجريبية</h2>
        <p className="muted">املأ كل الشاشات ببيانات وهمية مترابطة (معلّمون، طلاب، جدول، حلقات مباشرة، إنجازات، واجبات، اختبارات، رسائل) للتأكد من عمل النظام وتكامله.</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <button className="btn btn--gold btn--sm" onClick={() => { if (confirm("سيتم استبدال البيانات الحالية ببيانات تجريبية. متابعة؟")) { seedDemo(); toast("تم تحميل البيانات التجريبية"); setTimeout(() => window.location.reload(), 600); } }}>تحميل بيانات تجريبية</button>
          <button className="btn btn--danger btn--sm" onClick={() => { if (confirm("حذف كل البيانات (المعلّمون، الطلاب، الجدول، الإنجازات، …)؟")) { clearDemo(); toast("تم حذف البيانات"); setTimeout(() => window.location.reload(), 600); } }}>حذف كل البيانات</button>
        </div>
        <div className="demo-creds">
          <div>
            <h4>دخول الطلاب (طالب):</h4>
            <ul>
              {DEMO_LOGINS.students.map((s) => (
                <li key={s.email}><strong>{s.name}</strong> — {s.email} · {s.phone} <span className="muted">({s.program})</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h4>دخول المعلّمين:</h4>
            <ul>
              {DEMO_LOGINS.teachers.map((t) => (
                <li key={t.phone}><strong>{t.name}</strong> — {t.phone}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="admin-card">
        <h2>منطقة الخطر</h2>
        <p className="muted">استعادة جميع الإعدادات إلى الوضع الافتراضي.</p>
        <button className="btn btn--danger btn--sm" onClick={resetAll}>إعادة ضبط كل البيانات</button>
      </div>
    </section>
  );
}
