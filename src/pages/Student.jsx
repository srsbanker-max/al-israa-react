import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Store from "../lib/store.js";
import { persistLocal, apiPatch } from "../lib/persist.js";
import { loadProgress, loadTasks, loadExams, loadMessages, loadSchedule, loadSupervisors, loadSubjects, loadSubjectGrades, loadMuhaffizScores, loadFees, loadRegistrations, loadCertificates } from "../lib/data.js";
import { fmtMoney, feeStatusLabel, feeStatusClass, sumFees } from "../lib/fees.js";
import { issueCertificate } from "../lib/certificate.js";
import { buildCertOpts } from "../components/admin/CertModal.jsx";
import { fmtTime, TYPE_LABEL, TYPE_CLASS, studentSessions, downloadICS, gcalLink, filterScheduleByWeek, defaultWeekStart, dateOfDayInWeek, formatYmdShort, formatWeekLabel } from "../lib/calendar.js";
import WeekNav from "../components/WeekNav.jsx";
import { fmtNum, fmtPct, fmtScore, fmtJuz } from "../lib/format.js";
import { totalJuzFromEntries } from "../lib/progressStats.js";
import { buildStudentSubjectRows, averageSubjectScore } from "../lib/subjects.js";
import { StudentProgressCharts } from "../components/ProgressCharts.jsx";
import SubjectGradesSection from "../components/SubjectGradesSection.jsx";
import { useApp } from "../context/AppContext.jsx";
import { can } from "../lib/permissions.js";
import { validatePassword, passwordsMatch, MIN_PASSWORD_LEN } from "../lib/passwords.js";
import { checkContactConflictMessage } from "../lib/uniqueContacts.js";
import { tasksDueToday, taskReminderTone } from "../lib/tasks.js";
import TaskDueReminders from "../components/TaskDueReminders.jsx";
import ActivityScoresPanel from "../components/ActivityScoresPanel.jsx";
import MuhaffizScoresPanel from "../components/MuhaffizScoresPanel.jsx";
import { scoresForStudent } from "../lib/muhaffizScores.js";
import MessagesInboxPanel from "../components/MessagesInboxPanel.jsx";
import MessageBell from "../components/MessageBell.jsx";
import { studyLevelLabel } from "../lib/programs.js";
import { unreadCount, markMessagesSeen, notifyMessagesUpdate } from "../lib/messageNotifs.js";
import { normalizeStudentStatus } from "../lib/accountStatus.js";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";
function fmtD(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  catch (e) { return d; }
}
function fmtDT(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleString("ar-EG", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch (e) { return d; }
}

export default function Student() {
  const { me, theme, toggleTheme, logout, login } = useApp();
  const [panel, setPanel] = useState("overview");
  const [toastMsg, setToastMsg] = useState("");
  const toast = useCallback((m) => { setToastMsg(m); setTimeout(() => setToastMsg(""), 2600); }, []);

  // Record each section change in browser history so Back returns to the previous step.
  const go = useCallback((p) => {
    setPanel(p);
    const target = `#${p}`;
    if (window.location.hash !== target) {
      window.history.pushState({ studentPanel: p }, "", target);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  useEffect(() => {
    const applyHash = () => {
      const h = (window.location.hash || "").replace(/^#/, "");
      setPanel(h || "overview");
    };
    if (window.location.hash) applyHash();
    else window.history.replaceState({ studentPanel: "overview" }, "", "#overview");
    window.addEventListener("popstate", applyHash);
    return () => window.removeEventListener("popstate", applyHash);
  }, []);

  const sid = me ? (me.id || me.email || "") : "";

  const [progress, setProgress] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [exams, setExams] = useState([]);
  const [messages, setMessages] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [schedWeek, setSchedWeek] = useState(() => defaultWeekStart());
  const [sup, setSup] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [subjectGrades, setSubjectGrades] = useState([]);
  const [muhaffizScores, setMuhaffizScores] = useState([]);
  const [fees, setFees] = useState([]);
  const [myCerts, setMyCerts] = useState([]);
  const [avatarV, setAvatarV] = useState(0);
  const supPhone = sup && sup.phone ? String(sup.phone) : "";
  const [answers, setAnswers] = useState({});
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [personalForm, setPersonalForm] = useState({
    phone: "", email: "", address: "", city: "", country: "", password: "", password2: "",
  });
  const [permTick, setPermTick] = useState(0);

  useEffect(() => {
    const onUp = () => setPermTick((n) => n + 1);
    window.addEventListener("israa-permissions-update", onUp);
    return () => window.removeEventListener("israa-permissions-update", onUp);
  }, []);

  const mayEditPersonal = can(me, "students.selfEditPersonal");
  const maySelfView = can(me, "students.selfView");
  const mayViewGrades = can(me, "grades.viewOwn") || maySelfView;
  const mayPhoto = can(me, "profile.selfPhoto");
  const mayFees = can(me, "fees.viewOwn");
  const maySubmitTasks = can(me, "tasks.submit");
  const mayViewCert = can(me, "certs.viewOwn");
  const maySchedule = can(me, "schedule.view") || can(me, "schedule.viewOwn");
  const mayTeacherCard = can(me, "teachers.viewCard");
  void permTick;

  const loadAll = useCallback(async () => {
    if (!sid) return;
    const [p, t, x, m, s, subj, sgr, mh, feeRows, regs] = await Promise.all([
      loadProgress(), loadTasks(), loadExams(), loadMessages(), loadSchedule(), loadSubjects(), loadSubjectGrades(), loadMuhaffizScores(), loadFees(), loadRegistrations(),
    ]);
    setProgress(p.filter((r) => r.studentId === sid));
    setTasks(t.filter((r) => r.studentId === sid));
    setExams(x.filter((r) => r.studentId === sid));
    setMessages(m.filter((r) => r.studentId === sid).sort((a, b) => String(a.date).localeCompare(String(b.date))));
    setSchedule(s);
    setSubjects(subj);
    setSubjectGrades(sgr.filter((g) => g.studentId === sid));
    setMuhaffizScores(scoresForStudent(mh, me || { id: sid }));
    setFees(feeRows.filter((f) => f.studentId === sid));
    const row = (regs || []).find((r) => r.id === sid)
      || (regs || []).find((r) => me && me.email && r.email && String(r.email).trim().toLowerCase() === String(me.email).trim().toLowerCase());
    const cur = Store.getMe();
    if (cur && cur.id === sid) {
      if (row) {
        const studyLevel = String(row.studyLevel || row.study_level || "");
        const studentStatus = normalizeStudentStatus(row.status);
        const next = {
          ...cur,
          program: row.program != null && row.program !== "" ? row.program : (cur.program || ""),
          studyLevel,
          supervisor: row.supervisor != null ? String(row.supervisor).trim() : (cur.supervisor || ""),
          gender: row.gender || cur.gender || "",
          phone: row.phone != null ? row.phone : cur.phone,
          email: row.email != null ? row.email : cur.email,
          address: row.address != null ? row.address : cur.address,
          city: row.city != null ? row.city : cur.city,
          country: row.country != null ? row.country : cur.country,
          studentStatus,
          studentNo: row.studentNo || cur.studentNo || null,
        };
        if (
          next.studentNo !== (cur.studentNo || null) ||
          next.program !== (cur.program || "")
          || next.studyLevel !== (cur.studyLevel || "")
          || next.supervisor !== (cur.supervisor || "")
          || next.gender !== (cur.gender || "")
          || next.phone !== (cur.phone || "")
          || next.email !== (cur.email || "")
          || next.studentStatus !== (cur.studentStatus || "")
        ) {
          login(next);
        }
      } else if (!cur.studentStatus) {
        login({ ...cur, studentStatus: "approved" });
      }
    }
    // شهادات صادرة لهذا الطالب
    try {
      const meName = String((cur && cur.name) || (me && me.name) || "").trim();
      const allCerts = await loadCertificates();
      const certs = (allCerts || []).filter((c) =>
        c.studentId === sid
        || (meName && c.name && String(c.name).trim() === meName)
      );
      setMyCerts(certs);
    } catch (_) {
      setMyCerts([]);
    }
  }, [sid, login, me]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    if (!sid) return;
    const refresh = () => {
      setUnreadMsgs(unreadCount(messages, { viewerSide: "student", viewerId: sid }));
    };
    refresh();
    const onUp = () => loadAll();
    window.addEventListener("israa-messages-update", onUp);
    return () => window.removeEventListener("israa-messages-update", onUp);
  }, [sid, messages, loadAll]);

  useEffect(() => {
    if (panel !== "messages" || !sid || !messages.length) return;
    const ids = messages.filter((m) => m.from === "supervisor").map((m) => m.id);
    markMessagesSeen(sid, ids);
    setUnreadMsgs(0);
    notifyMessagesUpdate();
  }, [panel, sid, messages]);

  useEffect(() => {
    if (!me) return;
    setPersonalForm({
      phone: me.phone || "",
      email: me.email || "",
      address: me.address || "",
      city: me.city || "",
      country: me.country || "",
    });
  }, [me]);

  useEffect(() => {
    const onFocus = () => loadAll();
    const onVis = () => { if (!document.hidden) loadAll(); };
    const onStorage = (e) => {
      if ([Store.KEYS.schedule, Store.KEYS.live, Store.KEYS.tasks, Store.KEYS.subjectGrades, Store.KEYS.subjects, Store.KEYS.fees, Store.KEYS.muhaffizScores].includes(e.key)) loadAll();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("storage", onStorage);
    const t = setInterval(loadAll, 20000);
    window.addEventListener("israa-subject-grades-update", onFocus);
    window.addEventListener("israa-fees-update", onFocus);
    window.addEventListener("israa-registrations-update", onFocus);
    window.addEventListener("israa-certificates-update", onFocus);
    window.addEventListener("israa-progress-update", onFocus);
    window.addEventListener("israa-tasks-update", onFocus);
    window.addEventListener("israa-muhaffiz-scores-update", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("israa-subject-grades-update", onFocus);
      window.removeEventListener("israa-fees-update", onFocus);
      window.removeEventListener("israa-registrations-update", onFocus);
      window.removeEventListener("israa-certificates-update", onFocus);
      window.removeEventListener("israa-progress-update", onFocus);
      window.removeEventListener("israa-tasks-update", onFocus);
      window.removeEventListener("israa-muhaffiz-scores-update", onFocus);
      clearInterval(t);
    };
  }, [loadAll]);

  useEffect(() => {
    let alive = true;
    setSup(null);
    if (me && me.supervisor) {
      loadSupervisors().then((list) => {
        if (!alive) return;
        const f = (list || []).find((x) => (x.name || "").trim() === me.supervisor.trim());
        if (f) setSup(f);
        else setSup({ name: me.supervisor });
      });
    }
    return () => { alive = false; };
  }, [me]);

  const percent = Store.progressPercent(progress);
  const totalJuz = useMemo(() => totalJuzFromEntries(progress), [progress]);
  const gradeOverall = useMemo(() => averageSubjectScore(buildStudentSubjectRows(subjects, subjectGrades, sid)), [subjects, subjectGrades, sid]);
  const openTasks = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);
  const dueTodayTasks = useMemo(() => tasksDueToday(tasks), [tasks]);
  const pendingFees = useMemo(() => sumFees(fees, "pending"), [fees]);
  const paidFees = useMemo(() => sumFees(fees, "paid"), [fees]);
  const dueCount = useMemo(() => fees.filter((f) => f.status !== "paid").length, [fees]);
  const mine = useMemo(() => {
    if (!me) return [];
    const visible = filterScheduleByWeek(
      schedule.filter((e) => !me.gender || !e.gender || e.gender === me.gender),
      schedWeek
    );
    return studentSessions(visible, { program: me.program, supervisor: me.supervisor, gender: me.gender });
  }, [schedule, me, schedWeek]);
  const avatar = useMemo(() => (sid ? Store.getAvatar(sid) : ""), [sid, avatarV]);

  const joinDate = useMemo(() => {
    const t = Number(String(sid).replace(/^r/, ""));
    return t && t > 1e12 ? new Date(t) : null;
  }, [sid]);

  const teachers = useMemo(() => {
    const map = {};
    mine.forEach((e) => {
      const tn = (e.teacher || "").trim();
      if (!tn) return;
      (map[tn] = map[tn] || []).push(e);
    });
    return Object.entries(map).map(([name, items]) => ({ name, items }));
  }, [mine]);

  if (!me || !me.name) return <Navigate to="/" replace />;

  const enrollment = me.studentStatus || "checking";
  if (enrollment === "pending" || enrollment === "rejected") {
    return <Navigate to="/" replace />;
  }
  if (enrollment === "checking") {
    return (
      <div className="admin-body">
        <div className="container" style={{ maxWidth: 480, margin: "4rem auto", textAlign: "center" }}>
          <p className="muted">جارٍ التحقق من حالة الحساب...</p>
        </div>
      </div>
    );
  }

  function onAvatar(e) {
    if (!mayPhoto) { toast("غير مسموح بتغيير الصورة حسب الصلاحيات"); return; }
    const file = e.target.files && e.target.files[0];
    if (!file || !sid) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(sid, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ صورتك"); };
    reader.readAsDataURL(file);
  }
  function submitAnswer(t) {
    if (!maySubmitTasks) { toast("غير مسموح بإرسال الحلول حسب الصلاحيات"); return; }
    const text = (answers[t.id] || "").trim();
    if (!text) return;
    persistLocal(
      () => Store.updateTask(t.id, { submission: text, submittedAt: new Date().toISOString() }),
      () => apiPatch("tasks", t.id, { submission: text, submittedAt: new Date().toISOString() })
    );
    loadAll();
    toast("تم إرسال الحل");
    setAnswers((a) => ({ ...a, [t.id]: "" }));
  }
  function viewCertificate(cert) {
    if (!mayViewCert) { toast("غير مسموح بعرض الشهادة حسب الصلاحيات"); return; }
    const issued = cert || myCerts[0];
    if (issued) {
      issueCertificate(buildCertOpts({
        ...issued,
        studentNo: issued.studentNo || me.studentNo || "",
        hd: issued.hd || "",
        hm: issued.hm || "",
        hy: issued.hy || "",
        gd: issued.gd || "",
        gm: issued.gm || "",
        gy: issued.gy || "",
      }));
      return;
    }
    // لا توجد شهادة صادرة بعد — أنشئ معاينة من بيانات الملف الحالية
    issueCertificate({
      name: me.name,
      studentNo: me.studentNo || "",
      program: me.program,
      percent,
      supervisor: me.supervisor || "",
      academyName: Store.getSettings().academyName,
    });
    toast("لا توجد شهادة صادرة بعد — هذه معاينة من بياناتك الحالية");
  }

  async function savePersonal(e) {
    e.preventDefault();
    if (!mayEditPersonal) { toast("غير مسموح بتعديل البيانات الشخصية حسب الصلاحيات"); return; }
    if (!me || !sid) return;
    // بيانات شخصية فقط — لا يُسمح بتعديل البرنامج أو المعلّم أو الدرجات أو التقييم
    const patch = {
      phone: personalForm.phone.trim(),
      email: personalForm.email.trim(),
      address: personalForm.address.trim(),
      city: personalForm.city.trim(),
      country: personalForm.country.trim(),
    };
    if (personalForm.password || personalForm.password2) {
      const pwdErr = validatePassword(personalForm.password);
      if (pwdErr) { toast(pwdErr); return; }
      const matchErr = passwordsMatch(personalForm.password, personalForm.password2);
      if (matchErr) { toast(matchErr); return; }
      patch.password = personalForm.password;
    }
    const conflict = await checkContactConflictMessage(patch.email, patch.phone, { excludeId: sid });
    if (conflict) { toast(conflict); return; }
    persistLocal(
      () => Store.updateRegistration(sid, patch),
      () => apiPatch("registrations", sid, patch)
    );
    const nextMe = { ...me, phone: patch.phone, email: patch.email, address: patch.address, city: patch.city, country: patch.country };
    login(nextMe);
    setPersonalForm((f) => ({ ...f, password: "", password2: "" }));
    toast("تم حفظ بياناتك الشخصية");
  }

  const taskStatus = (t) => (t.done ? { c: "status-done", l: "منجز" } : t.submission ? { c: "status-contacted", l: "بانتظار المراجعة" } : { c: "status-new", l: "قيد التنفيذ" });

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
            <b>حسابي · {firstName(me.name)}</b>
          </div>
          <div className="admin-topbar__actions">
            <MessageBell
              viewerId={sid}
              viewerSide="student"
              students={[{ id: sid, name: me.name }]}
              onOpen={() => go("messages")}
            />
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
          <div className="admin-nav__profile">
            <div className="stu-avatar stu-avatar--sm">
              {avatar ? <img src={avatar} alt={me.name} /> : <span>{(me.name || "؟").trim().charAt(0)}</span>}
              {mayPhoto && (
                <label className="stu-avatar__edit" title="تغيير صورتي">📷<input type="file" accept="image/*" hidden onChange={onAvatar} /></label>
              )}
            </div>
            <b>{me.name}</b>
            <span className="muted">{me.program || ""}{studyLevelLabel(me.studyLevel) ? " · " + studyLevelLabel(me.studyLevel) : ""}</span>
            <div className="stu-progress" style={{ width: "100%" }}>
              <div className="stu-progress__bar"><span style={{ width: percent + "%" }} /></div>
              <b>{fmtPct(percent)}</b>
            </div>
          </div>

          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("overview", "▦", "نظرة عامة")}
            {maySubmitTasks && navItem("due-tasks", "⏰", "تذكير الواجبات", dueTodayTasks.length ? <span className="badge">{dueTodayTasks.length}</span> : null)}
            {maySchedule && navItem("schedule", "◷", "مواعيدي")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">ملفي</span>
            {maySelfView && navItem("achievements", "📈", "إنجازي")}
            {mayViewGrades && navItem("grades", "📊", "الدرجات والدورات")}
            {mayFees && navItem("fees", "💰", "المستحقات المالية", dueCount ? <span className="badge">{dueCount}</span> : null)}
            {(maySubmitTasks || maySelfView) && navItem("tasks", "📝", "المهام والواجبات", openTasks ? <span className="badge">{openTasks}</span> : null)}
            {maySelfView && navItem("exams", "🎯", "الاختبارات")}
            {maySelfView && navItem("card", "🪪", "بطاقة الطالب")}
            {mayTeacherCard && navItem("teachers", "👨‍🏫", "بطاقة المعلمين")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">التواصل</span>
            {navItem("messages", "💬", "رسائل المعلّم", unreadMsgs ? <span className="badge">{unreadMsgs}</span> : null)}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">الحساب</span>
            {navItem("profile", "👤", "ملفي الشخصي")}
            <Link to="/" className="admin-nav__link"><span className="admin-nav__ic">⌂</span> الصفحة الرئيسية</Link>
            <button className="admin-nav__link" onClick={logout}><span className="admin-nav__ic">⏻</span> تسجيل الخروج</button>
          </div>
        </nav>

        <div>
          {/* ===== OVERVIEW ===== */}
          {panel === "overview" && (
            <section className="admin-panel active">
              <div className="dash-welcome">
                <div className="dash-welcome__text">
                  <span className="dash-welcome__tag">حسابي الشخصي</span>
                  <h2>مرحبًا، {firstName(me.name)} 🌿</h2>
                  <p>
                    {me.program ? "برنامجك: " + me.program : "أهلًا بك في مقرأتك"}
                    {studyLevelLabel(me.studyLevel) ? " · " + studyLevelLabel(me.studyLevel) : ""}
                    {me.supervisor ? " · معلّمك: " + me.supervisor : ""}
                  </p>
                </div>
                <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
              </div>
              <div className="admin-stats">
                <div className="admin-stat"><b>{fmtPct(percent)}</b><span>نسبة إنجاز الحفظ</span></div>
                <div className="admin-stat"><b>{gradeOverall != null ? fmtPct(gradeOverall) : "—"}</b><span>المعدّل العام /100</span></div>
                <div className="admin-stat"><b>{fmtNum(totalJuz)}</b><span>أجزاء أُنجزت</span></div>
                <div className="admin-stat"><b>{fmtNum(openTasks)}</b><span>واجبات مفتوحة</span></div>
                <div className="admin-stat"><b>{fmtNum(dueTodayTasks.length)}</b><span>واجبات اليوم</span></div>
              </div>
              <TaskDueReminders
                tasks={tasks}
                variant="student"
                onOpenAll={() => go("tasks")}
                onOpenTask={() => go("tasks")}
              />
              <div className="admin-card">
                <h2>مخططات الإنجاز</h2>
                <p className="muted">رسم بياني لنسبة إنجازك وتطوّرك عبر الجلسات.</p>
                <StudentProgressCharts progress={progress} percent={percent} totalJuz={totalJuz} />
              </div>
              <h3 className="dash-subtitle">الوصول السريع</h3>
              <div className="dash-actions">
                {maySubmitTasks && <button className="dash-card" onClick={() => go("due-tasks")}><span className="dash-card__ic">⏰</span><b>تذكير الواجبات</b><span>واجبات يوم التسليم للتذكير والمتابعة</span></button>}
                {maySelfView && <button className="dash-card" onClick={() => go("achievements")}><span className="dash-card__ic">📈</span><b>إنجازي</b><span>تابع تقدمك في الحفظ والتلاوة</span></button>}
                {mayViewGrades && <button className="dash-card" onClick={() => go("grades")}><span className="dash-card__ic">📊</span><b>الدرجات والدورات</b><span>درجات المواد وإنجاز التجويد والدروس</span></button>}
                {mayFees && <button className="dash-card" onClick={() => go("fees")}><span className="dash-card__ic">💰</span><b>المستحقات المالية</b><span>رسومك ومستحقاتك في المقرأة</span></button>}
                {(maySubmitTasks || maySelfView) && <button className="dash-card" onClick={() => go("tasks")}><span className="dash-card__ic">📝</span><b>المهام والواجبات</b><span>أرسل حلّ واجباتك للمعلّم</span></button>}
                {maySelfView && <button className="dash-card" onClick={() => go("exams")}><span className="dash-card__ic">🎯</span><b>الاختبارات</b><span>نتائجك في الاختبارات</span></button>}
                {maySelfView && <button className="dash-card" onClick={() => go("card")}><span className="dash-card__ic">🪪</span><b>بطاقة الطالب</b><span>بطاقتك التعريفية وبياناتك</span></button>}
                {mayTeacherCard && <button className="dash-card" onClick={() => go("teachers")}><span className="dash-card__ic">👨‍🏫</span><b>المعلمون</b><span>بطاقات معلّمك ومعلميك</span></button>}
                {maySchedule && <button className="dash-card" onClick={() => go("schedule")}><span className="dash-card__ic">🗓️</span><b>مواعيدي</b><span>أضف مواعيدك إلى تقويمك</span></button>}
                <button className="dash-card" onClick={() => go("messages")}><span className="dash-card__ic">💬</span><b>رسائل المعلّم</b><span>تواصل مباشر مع معلّمك</span></button>
                {mayViewCert && <button className="dash-card" onClick={() => viewCertificate()}><span className="dash-card__ic">🏅</span><b>شهادتي</b><span>{myCerts.length ? `${myCerts.length} شهادة صادرة` : "عرض / طباعة شهادتك"}</span></button>}
              </div>
            </section>
          )}

          {/* ===== DUE TASK REMINDERS ===== */}
          {panel === "due-tasks" && maySubmitTasks && (
            <section className="admin-panel active">
              <TaskDueReminders
                tasks={tasks}
                variant="student"
                onOpenAll={() => go("tasks")}
                onOpenTask={() => go("tasks")}
              />
              <div className="admin-card">
                <h2>ماذا أفعل؟</h2>
                <p className="muted" style={{ marginBottom: 12 }}>
                  في يوم التسليم يظهر الواجب هنا لتذكيرك. افتح «المهام والواجبات» واكتب الحل ثم أرسله لمعلّمك.
                </p>
                <button type="button" className="btn btn--gold" onClick={() => go("tasks")}>الذهاب إلى المهام والواجبات</button>
              </div>
            </section>
          )}

          {/* ===== ACHIEVEMENTS ===== */}
          {panel === "achievements" && maySelfView && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>إنجازي</h2>
                <p className="muted">سجلّ تقدمك الذي يثبّته معلّمك بعد كل لقاء — وتُحتسب الأجزاء في نسبة إنجازك.</p>
                <StudentProgressCharts progress={progress} percent={percent} totalJuz={totalJuz} />
                <div className="admin-table-wrap" style={{ marginTop: 16 }}>
                  <table className="admin-table">
                    <thead><tr><th>التاريخ</th><th>الإنجاز</th><th>الأجزاء</th><th>الدرجة</th><th>ملاحظة المعلّم</th></tr></thead>
                    <tbody>
                      {!progress.length ? (
                        <tr><td colSpan="5" className="schedule__empty">لم تُسجّل إنجازات بعد. ستظهر هنا بعد لقاءاتك.</td></tr>
                      ) : progress.map((p) => (
                        <tr key={p.id}><td>{fmtD(p.date)}</td><td>{p.title}</td><td>{p.juz || "—"}</td><td>{fmtScore(p.score, 100)}</td><td>{p.note || "—"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {panel === "grades" && mayViewGrades && (
            <section className="admin-panel active">
              <ActivityScoresPanel
                tasks={tasks}
                progress={progress}
                exams={exams}
                readOnly
              />
              <MuhaffizScoresPanel
                student={me}
                scores={muhaffizScores}
                readOnly
              />
              <div className="admin-card">
                <h2>الدرجات والدورات</h2>
                <p className="muted">عرض فقط — درجاتك وإنجاز الدورات يُدخلها معلّمك أو المشرف. لا يمكن للطالب تعديلها.</p>
                <SubjectGradesSection
                  student={me}
                  subjects={subjects}
                  grades={subjectGrades}
                  reload={loadAll}
                  toast={toast}
                  compact
                  readOnly
                />
              </div>
            </section>
          )}

          {/* ===== FINANCIAL FEES ===== */}
          {panel === "fees" && mayFees && (
            <section className="admin-panel active">
              <div className="admin-stats">
                <div className="admin-stat"><b>{fmtMoney(pendingFees)}</b><span>المبلغ المستحق</span></div>
                <div className="admin-stat"><b>{fmtMoney(paidFees)}</b><span>المدفوع</span></div>
                <div className="admin-stat"><b>{fees.length}</b><span>عدد البنود</span></div>
              </div>
              <div className="admin-card">
                <h2>المستحقات المالية</h2>
                <p className="muted">رسوم ومستحقاتك في المقرأة — يُحدّثها مدير المقرأة. للاستفسار تواصل مع الإدارة.</p>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr><th>البند</th><th>المبلغ</th><th>تاريخ الاستحقاق</th><th>الحالة</th><th>ملاحظة</th></tr>
                    </thead>
                    <tbody>
                      {!fees.length ? (
                        <tr><td colSpan="5" className="schedule__empty">لا توجد مستحقات مسجّلة حاليًا.</td></tr>
                      ) : fees.map((f) => (
                        <tr key={f.id}>
                          <td><strong>{f.title}</strong></td>
                          <td dir="ltr">{fmtMoney(f.amount)}</td>
                          <td>{fmtD(f.dueDate)}</td>
                          <td><span className={"status-pill " + feeStatusClass(f.status)}>{feeStatusLabel(f.status)}</span></td>
                          <td className="muted">{f.note || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== TASKS ===== */}
          {panel === "tasks" && (maySubmitTasks || maySelfView) && (
            <section className="admin-panel active">
              <TaskDueReminders
                tasks={tasks}
                variant="student"
                onOpenTask={() => {}}
              />
              <div className="admin-card">
                <h2>المهام والواجبات</h2>
                <p className="muted">اكتب حلّ كل واجب وأرسله لمعلّمك. يمكنك تعديل إجابتك ما لم تُعتمد.</p>
                {!tasks.length ? (
                  <p className="schedule__empty">لا توجد واجبات حاليًا.</p>
                ) : (
                  <div className="task-list">
                    {tasks.map((t) => {
                      const st = taskStatus(t);
                      const tone = taskReminderTone(t);
                      return (
                        <div className={"task-card" + (tone === "today" ? " is-due-today" : tone === "overdue" ? " is-overdue" : "")} key={t.id}>
                          <div className="task-card__top">
                            <b>{t.title}</b>
                            <span className={"status-pill " + st.c}>{st.l}</span>
                            {tone === "today" && <span className="status-pill status-new">مستحق اليوم</span>}
                            {tone === "overdue" && <span className="status-pill status-late">متأخر</span>}
                            {(t.score !== "" && t.score != null) && <span className="status-pill status-done">{fmtScore(t.score, 100)}</span>}
                          </div>
                          {(t.due || t.note) && (
                            <p className="task-card__meta">{t.due && <>موعد التسليم: {fmtD(t.due)}</>}{t.due && t.note ? " · " : ""}{t.note}</p>
                          )}
                          {t.submission ? (
                            <div className="task-card__sub">
                              <span className="task-card__sublabel">إجابتك {t.submittedAt ? "(" + fmtDT(t.submittedAt) + ")" : ""}:</span>
                              <p>{t.submission}</p>
                              {!t.done && maySubmitTasks && (
                                <details>
                                  <summary>تعديل الإجابة</summary>
                                  <textarea rows="2" value={answers[t.id] || ""} onChange={(e) => setAnswers((a) => ({ ...a, [t.id]: e.target.value }))} placeholder="اكتب إجابتك المعدّلة" />
                                  <button className="btn btn--gold btn--sm" onClick={() => submitAnswer(t)}>تحديث الإجابة</button>
                                </details>
                              )}
                            </div>
                          ) : t.done ? null : maySubmitTasks ? (
                            <div className="task-card__answer">
                              <textarea rows="2" value={answers[t.id] || ""} onChange={(e) => setAnswers((a) => ({ ...a, [t.id]: e.target.value }))} placeholder="اكتب حلّ الواجب هنا وأرسله للمعلّم" />
                              <button className="btn btn--gold btn--sm" onClick={() => submitAnswer(t)}>إرسال الحل</button>
                            </div>
                          ) : (
                            <p className="muted">عرض فقط — إرسال الحلول غير مفعّل لصلاحياتك.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ===== EXAMS ===== */}
          {panel === "exams" && maySelfView && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>الاختبارات</h2>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th><th>ملاحظة</th></tr></thead>
                    <tbody>
                      {!exams.length ? (
                        <tr><td colSpan="4" className="schedule__empty">لا توجد اختبارات بعد.</td></tr>
                      ) : exams.map((x) => (
                        <tr key={x.id}><td>{fmtD(x.date)}</td><td>{x.title}</td><td>{fmtScore(x.score, x.max || 100)}</td><td>{x.note || "—"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== STUDENT ID CARD ===== */}
          {panel === "card" && maySelfView && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="admin-head-row">
                  <div><h2>بطاقة الطالب</h2><p className="muted">بطاقتك التعريفية في أكاديمية و مقرأة الإسراء العالمية.</p></div>
                  <button className="btn btn--gold-outline btn--sm" onClick={() => window.print()}>🖨️ طباعة</button>
                </div>
                <div className="idcard idcard--student">
                  <div className="idcard__top">
                    <img src="/assets/logo.png" alt="" />
                    <div className="idcard__org">
                      <b>{Store.getSettings().academyName}</b>
                      <span>بطاقة طالب · Student Card</span>
                    </div>
                  </div>
                  <div className="idcard__body">
                    <div className="idcard__photo">
                      {avatar ? <img src={avatar} alt={me.name} /> : <span>{(me.name || "؟").trim().charAt(0)}</span>}
                    </div>
                    <div className="idcard__info">
                      <h3>{me.name}</h3>
                      <dl className="idcard__dl">
                        <div><dt>البرنامج</dt><dd>{me.program || "—"}</dd></div>
                        {studyLevelLabel(me.studyLevel) && (
                          <div><dt>المستوى</dt><dd>{studyLevelLabel(me.studyLevel)}</dd></div>
                        )}
                        <div><dt>المعلّم</dt><dd>{me.supervisor || "لم يُعيَّن بعد"}</dd></div>
                        {me.email && <div><dt>البريد</dt><dd>{me.email}</dd></div>}
                        {me.phone && <div><dt>الهاتف</dt><dd>{me.phone}</dd></div>}
                        <div><dt>نسبة الإنجاز</dt><dd>{fmtPct(percent)} ({fmtJuz(totalJuz)})</dd></div>
                        {joinDate && <div><dt>تاريخ الانضمام</dt><dd>{fmtD(joinDate)}</dd></div>}
                      </dl>
                    </div>
                  </div>
                  <div className="idcard__foot">
                    <span>رقم الطالب: {me.studentNo || "—"}</span>
                    <span>{Store.getSettings().academyName}</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ===== TEACHERS CARDS (عرض فقط — لا تعديل) ===== */}
          {panel === "teachers" && mayTeacherCard && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>بطاقة المعلّم</h2>
                <p className="muted">عرض بيانات معلّمك للتواصل فقط — لا يمكن تعديل ملفات المعلّمين من حساب الطالب.</p>
                {sup && sup.name ? (
                  <div className="teacher-card teacher-card--lead">
                    <div className="teacher-card__photo">
                      {sup.id && Store.getAvatar(sup.id) ? <img src={Store.getAvatar(sup.id)} alt={sup.name} /> : <span>{(sup.name || "؟").trim().charAt(0)}</span>}
                    </div>
                    <div className="teacher-card__info">
                      <b>{sup.name}</b>
                      <span className="teacher-card__role">{sup.role || "معلّم/ة"}</span>
                      {sup.phone ? (
                        <a className="teacher-card__link" href={"tel:" + String(sup.phone).replace(/\s/g, "")}>📞 {sup.phone}</a>
                      ) : (
                        <span className="muted">لا تتوفر وسيلة تواصل مباشرة</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="schedule__empty">لم يُعيَّن لك معلّم بعد — سيظهر هنا فور تعيينه.</p>
                )}
              </div>

              <div className="admin-card">
                <h2>معلمو حلقاتي</h2>
                <p className="muted">المعلمون المرتبطون بمواعيد برنامجك.</p>
                {!teachers.length ? (
                  <p className="schedule__empty">لا يوجد معلمون مرتبطون بمواعيدك بعد.</p>
                ) : (
                  <div className="teacher-grid">
                    {teachers.map((t) => (
                      <div className="teacher-card" key={t.name}>
                        <div className="teacher-card__photo"><span>{t.name.charAt(0)}</span></div>
                        <div className="teacher-card__info">
                          <b>{t.name}</b>
                          <span className="teacher-card__role">{t.items.length} موعد أسبوعي</span>
                          <ul className="teacher-card__sessions">
                            {t.items.map((e) => (
                              <li key={e.id}>{e.day} · {fmtTime(e.time)} — {e.title}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ===== SCHEDULE ===== */}
          {panel === "schedule" && maySchedule && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="admin-head-row">
                  <div>
                    <h2>مواعيدي</h2>
                    <p className="muted">
                      {formatWeekLabel(schedWeek)}
                      {" — "}
                      {me.supervisor
                        ? "حلقات معلّمك «" + me.supervisor + "»" + (me.program ? " وبرنامج «" + me.program + "»." : ".")
                        : (me.program ? "مواعيد برنامج «" + me.program + "» والمواعيد العامة." : "المواعيد العامة للمقرأة.")}
                    </p>
                  </div>
                  {mine.length > 0 && <button className="btn btn--gold btn--sm" onClick={() => downloadICS(mine, "مواعيد-" + (me.program || "المقرأة") + ".ics")}>📅 أضف مواعيد هذا الأسبوع</button>}
                </div>
                <WeekNav value={schedWeek} onChange={setSchedWeek} />
                <div className="admin-table-wrap" style={{ marginTop: 14 }}>
                  <table className="admin-table">
                    <thead><tr><th>اليوم / التاريخ</th><th>الوقت</th><th>الحلقة أو الدرس</th><th>النوع</th><th>المعلّم</th><th>تقويم</th></tr></thead>
                    <tbody>
                      {!mine.length ? (
                        <tr><td colSpan="6" className="schedule__empty">لا توجد مواعيد في هذا الأسبوع مرتبطة بمعلّمك وبرنامجك.</td></tr>
                      ) : mine.map((e) => {
                        const ymd = dateOfDayInWeek(e.weekStart || e.week_start || schedWeek, e.day);
                        return (
                        <tr key={e.id}>
                          <td>{e.day}{ymd ? ` · ${formatYmdShort(ymd)}` : ""}</td>
                          <td><strong>{fmtTime(e.time)}</strong></td>
                          <td>{e.title}</td>
                          <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{TYPE_LABEL(e.type)}</span></td>
                          <td>{e.teacher || "—"}</td>
                          <td><a className="btn btn--gold-outline btn--sm" href={gcalLink(e)} target="_blank" rel="noreferrer">Google</a></td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== MESSAGES ===== */}
          {panel === "messages" && (
            <MessagesInboxPanel
              students={[{ id: sid, name: me.name, program: me.program }]}
              viewerId={sid}
              viewerSide="student"
              toast={toast}
              title="التواصل مع المعلّم"
              subtitle={me.supervisor ? `معلّمك: ${me.supervisor}` : "ستصل رسالتك إلى معلّمك المسؤول."}
            />
          )}

          {/* ===== PROFILE ===== */}
          {panel === "profile" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="stu-head">
                  <div className="stu-avatar">
                    {avatar ? <img src={avatar} alt={me.name} /> : <span>{(me.name || "؟").trim().charAt(0)}</span>}
                    {mayPhoto && (
                      <label className="stu-avatar__edit" title="تغيير صورتي">📷<input type="file" accept="image/*" hidden onChange={onAvatar} /></label>
                    )}
                  </div>
                  <div className="stu-head__info">
                    <h2>{me.name}</h2>
                    <p className="stu-no">
                      رقم الطالب: <b>{me.studentNo || "—"}</b>
                      {!me.studentNo && <span className="muted"> (يُمنح عند قبول طلبك)</span>}
                    </p>
                    <p className="muted">
                      {me.program || "—"}
                      {studyLevelLabel(me.studyLevel) ? " · " + studyLevelLabel(me.studyLevel) : ""}
                      {me.email ? " · " + me.email : ""}
                      {me.phone ? " · " + me.phone : ""}
                    </p>
                    <p className="muted">المعلّم: {me.supervisor || "لم يُعيَّن بعد"}{supPhone && <> · <a href={"tel:" + supPhone.replace(/\s/g, "")} style={{ color: "var(--gold-300)" }}>📞 تواصل</a></>}</p>
                    <p className="muted" style={{ fontSize: ".85rem" }}>
                      {mayEditPersonal
                        ? "يمكنك تعديل بياناتك الشخصية فقط. الدرجات والإنجاز يحدّدهما المعلّم أو المشرف."
                        : "عرض الملف الشخصي فقط حسب إعدادات الصلاحيات."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <h2>بياناتي الشخصية</h2>
                {mayEditPersonal ? (
                  <>
                    <p className="muted">عدّل رقم الهاتف والعنوان وبيانات التواصل. البرنامج والمعلّم والدرجات غير قابلة للتعديل من هنا.</p>
                    <form className="admin-form" onSubmit={savePersonal}>
                      <div className="field">
                        <label>الاسم</label>
                        <input type="text" value={me.name || ""} disabled readOnly />
                      </div>
                      <div className="field">
                        <label>البرنامج</label>
                        <input type="text" value={me.program || "—"} disabled readOnly />
                      </div>
                      <div className="field">
                        <label>المستوى الدراسي</label>
                        <input type="text" value={studyLevelLabel(me.studyLevel) || "لم يُحدَّد بعد"} disabled readOnly />
                      </div>
                      <div className="field">
                        <label htmlFor="stuPhone">رقم الهاتف</label>
                        <input id="stuPhone" type="tel" value={personalForm.phone} onChange={(e) => setPersonalForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+966 5x xxx xxxx" />
                      </div>
                      <div className="field">
                        <label htmlFor="stuEmail">البريد الإلكتروني</label>
                        <input id="stuEmail" type="email" value={personalForm.email} onChange={(e) => setPersonalForm((f) => ({ ...f, email: e.target.value }))} placeholder="example@mail.com" />
                      </div>
                      <div className="field field--full">
                        <label htmlFor="stuAddress">العنوان</label>
                        <input id="stuAddress" type="text" value={personalForm.address} onChange={(e) => setPersonalForm((f) => ({ ...f, address: e.target.value }))} placeholder="الحي / الشارع" />
                      </div>
                      <div className="field">
                        <label htmlFor="stuCity">المدينة</label>
                        <input id="stuCity" type="text" value={personalForm.city} onChange={(e) => setPersonalForm((f) => ({ ...f, city: e.target.value }))} placeholder="مثال: الرياض" />
                      </div>
                      <div className="field">
                        <label htmlFor="stuCountry">الدولة</label>
                        <input id="stuCountry" type="text" value={personalForm.country} onChange={(e) => setPersonalForm((f) => ({ ...f, country: e.target.value }))} placeholder="مثال: السعودية" />
                      </div>
                      <div className="field">
                        <label htmlFor="stuPass">كلمة مرور جديدة (اختياري)</label>
                        <input id="stuPass" type="password" value={personalForm.password} onChange={(e) => setPersonalForm((f) => ({ ...f, password: e.target.value }))} placeholder={`${MIN_PASSWORD_LEN} أحرف على الأقل`} autoComplete="new-password" />
                      </div>
                      <div className="field">
                        <label htmlFor="stuPass2">تأكيد كلمة المرور</label>
                        <input id="stuPass2" type="password" value={personalForm.password2} onChange={(e) => setPersonalForm((f) => ({ ...f, password2: e.target.value }))} placeholder="••••••••" autoComplete="new-password" />
                      </div>
                      <button type="submit" className="btn btn--gold btn--sm">حفظ البيانات الشخصية</button>
                    </form>
                  </>
                ) : (
                  <p className="muted">لا يمكنك تعديل البيانات الشخصية حالياً حسب إعدادات الصلاحيات.</p>
                )}
              </div>

              <div className="admin-card">
                <h2>بيانات أكاديمية (عرض فقط)</h2>
                <p className="muted">هذه الحقول يحدّدها المعلّم أو المشرف العام ولا يمكن للطالب تعديلها.</p>
                <dl className="stu-dl" style={{ display: "grid", gap: 8, margin: 0 }}>
                  <div><dt style={{ opacity: .7 }}>نسبة الإنجاز</dt><dd><strong>{fmtPct(percent)}</strong></dd></div>
                  <div><dt style={{ opacity: .7 }}>المعلّم</dt><dd>{me.supervisor || "لم يُعيَّن بعد"}</dd></div>
                  <div><dt style={{ opacity: .7 }}>البرنامج</dt><dd>{me.program || "—"}</dd></div>
                  <div><dt style={{ opacity: .7 }}>المستوى الدراسي</dt><dd>{studyLevelLabel(me.studyLevel) || "لم يُحدَّد بعد"}</dd></div>
                </dl>
              </div>

              <div className="admin-card">
                <h2>شهاداتي الصادرة</h2>
                <p className="muted">الشهادات الرسمية من سجل الإدارة — نفس ما يظهر في «الشهادات الصادرة».</p>
                {!myCerts.length ? (
                  <p className="schedule__empty">لا توجد شهادات صادرة بعد.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>التاريخ</th><th>الجزء / الإنجاز</th><th>التقدير</th><th>المعلّم</th><th></th></tr></thead>
                      <tbody>
                        {myCerts.map((c) => (
                          <tr key={c.id}>
                            <td>{fmtD(c.issuedAt)}</td>
                            <td>{c.juzText || c.program || "—"}</td>
                            <td>{c.grade || "—"}</td>
                            <td>{c.supervisor || "—"}</td>
                            <td>
                              {mayViewCert && (
                                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => viewCertificate(c)}>
                                  عرض / طباعة
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {mayViewCert && (
                  <button className="btn btn--gold btn--sm" style={{ marginTop: 12 }} onClick={() => viewCertificate()}>
                    🏅 {myCerts.length ? "طباعة أحدث شهادة" : "معاينة من بياناتي"}
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
    </div>
  );
}
