import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Store from "../lib/store.js";
import { persistLocal, apiPatch } from "../lib/persist.js";
import { loadRegistrations, loadProgress, loadTasks, loadExams, loadSchedule, loadSubjects, loadSubjectGrades, loadMuhaffizScores, findSupervisorForMe, loadMessages } from "../lib/data.js";
import { formatTeacherMetaLine, teacherProgramList, teacherMaxStudentsLabel } from "../lib/teacherMeta.js";
import { PersonFileFacts } from "../components/admin/PersonFileFacts.jsx";
import { can } from "../lib/permissions.js";
import { isStudentApproved } from "../lib/accountStatus.js";
import { useApp } from "../context/AppContext.jsx";
import StudentsPanel from "../components/admin/StudentsPanel.jsx";
import { TeacherProgressOverview } from "../components/ProgressCharts.jsx";
import { CohortGradesOverview } from "../components/SubjectGradesSection.jsx";
import TeacherReportsPanel from "../components/teacher/TeacherReportsPanel.jsx";
import TeacherGradesPanel from "../components/teacher/TeacherGradesPanel.jsx";
import TeacherSchedulePanel from "../components/teacher/TeacherSchedulePanel.jsx";
import TaskDueReminders from "../components/TaskDueReminders.jsx";
import MessagesInboxPanel from "../components/MessagesInboxPanel.jsx";
import MessageBell from "../components/MessageBell.jsx";
import { CohortMuhaffizOverview } from "../components/MuhaffizScoresPanel.jsx";
import { tasksDueToday } from "../lib/tasks.js";
import { unreadCount } from "../lib/messageNotifs.js";
import ViewFileBtn from "../components/ViewFileBtn.jsx";
import { scoresForStudents } from "../lib/muhaffizScores.js";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";
function fmtDT(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleString("ar-EG", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch (e) { return d; }
}

export default function Teacher() {
  const { me, theme, toggleTheme, logout } = useApp();
  const [panel, setPanel] = useState("overview");
  const [msgFocusId, setMsgFocusId] = useState("");
  const [fileFocusId, setFileFocusId] = useState("");
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [toastMsg, setToastMsg] = useState("");
  const toast = useCallback((m) => { setToastMsg(m); setTimeout(() => setToastMsg(""), 2600); }, []);

  // Record each section change in browser history so Back returns to the previous step.
  const go = useCallback((p, focusStudentId) => {
    if (p === "messages" && focusStudentId !== undefined) setMsgFocusId(focusStudentId || "");
    if (p === "students") setFileFocusId(focusStudentId || "");
    setPanel(p);
    const extra = (p === "students" || p === "messages") && focusStudentId ? `:${focusStudentId}` : "";
    const target = `#${p}${extra}`;
    if (window.location.hash !== target) {
      window.history.pushState({ teacherPanel: p }, "", target);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  useEffect(() => {
    const applyHash = () => {
      const h = (window.location.hash || "").replace(/^#/, "");
      const [p, id] = h.split(":");
      setPanel(p || "overview");
      if (p === "students") setFileFocusId(id || "");
      if (p === "messages" && id) setMsgFocusId(id);
    };
    if (window.location.hash) applyHash();
    else window.history.replaceState({ teacherPanel: "overview" }, "", "#overview");
    window.addEventListener("popstate", applyHash);
    return () => window.removeEventListener("popstate", applyHash);
  }, []);

  const [registrations, setRegistrations] = useState([]);
  const [progress, setProgress] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [exams, setExams] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectGrades, setSubjectGrades] = useState([]);
  const [muhaffizScores, setMuhaffizScores] = useState([]);
  const [teacherRole, setTeacherRole] = useState(me?.teacherRole || "");
  const [teacherMeta, setTeacherMeta] = useState(null);
  const [teacherStatus, setTeacherStatus] = useState(() => me?.teacherStatus || (me?.status === "new" ? "pending" : "checking"));
  const [avatarV, setAvatarV] = useState(0);
  const [permTick, setPermTick] = useState(0);

  useEffect(() => {
    const onUp = () => setPermTick((n) => n + 1);
    window.addEventListener("israa-permissions-update", onUp);
    return () => window.removeEventListener("israa-permissions-update", onUp);
  }, []);

  const mayStudents = can(me, "students.assigned");
  const mayGrades = can(me, "grades.assigned");
  const mayProgress = can(me, "progress.editAssigned");
  const mayReview = can(me, "tasks.review");
  const mayReports = can(me, "reports.own");
  const mayCerts = can(me, "certs.issue");
  const mayScheduleEdit = can(me, "schedule.manageOwn") || can(me, "schedule.manage");
  const mayScheduleView = mayScheduleEdit || can(me, "schedule.viewOwn") || can(me, "schedule.view");
  const mayPhoto = can(me, "profile.selfPhoto");
  void permTick; // إعادة تقييم can() بعد حفظ الصلاحيات

  const reloadRegs = useCallback(async () => setRegistrations(await loadRegistrations()), []);
  const reloadProgress = useCallback(async () => setProgress(await loadProgress()), []);
  const reloadTasks = useCallback(async () => setTasks(await loadTasks()), []);
  const reloadExams = useCallback(async () => setExams(await loadExams()), []);
  const reloadSchedule = useCallback(async () => setSchedule(await loadSchedule()), []);
  const reloadSubjects = useCallback(async () => setSubjects(await loadSubjects()), []);
  const reloadSubjectGrades = useCallback(async () => setSubjectGrades(await loadSubjectGrades()), []);
  const reloadMuhaffizScores = useCallback(async () => setMuhaffizScores(await loadMuhaffizScores()), []);

  useEffect(() => {
    reloadRegs(); reloadProgress(); reloadTasks(); reloadExams(); reloadSchedule(); reloadSubjects(); reloadSubjectGrades(); reloadMuhaffizScores();
  }, [reloadRegs, reloadProgress, reloadTasks, reloadExams, reloadSchedule, reloadSubjects, reloadSubjectGrades, reloadMuhaffizScores]);

  useEffect(() => {
    if (!me) return;
    let alive = true;
    findSupervisorForMe(me).then((hit) => {
      if (!alive) return;
      if (hit) {
        if (hit.role) setTeacherRole(hit.role);
        setTeacherMeta(hit);
        setTeacherStatus(hit.status || "approved");
      } else if (me.teacherStatus) {
        setTeacherStatus(me.teacherStatus);
      } else if (me.teacherRole) {
        setTeacherRole(me.teacherRole);
        setTeacherStatus("approved");
      } else {
        // معلّمون قدامى بلا سجل حالة = معتمدون
        setTeacherStatus(me.status === "new" ? "pending" : "approved");
      }
    });
    return () => { alive = false; };
  }, [me]);

  // وصول الطلاب المُحوّلين تلقائيًا: أعد تحميل الطلبات عند العودة للصفحة + كل 20 ثانية.
  useEffect(() => {
    const onFocus = () => reloadRegs();
    const onVis = () => { if (!document.hidden) reloadRegs(); };
    const onRegs = () => reloadRegs();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("israa-registrations-update", onRegs);
    const t = setInterval(reloadRegs, 20000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("israa-registrations-update", onRegs);
      clearInterval(t);
    };
  }, [reloadRegs]);

  useEffect(() => {
    const onUp = () => reloadMuhaffizScores();
    window.addEventListener("israa-muhaffiz-scores-update", onUp);
    const t = setInterval(reloadMuhaffizScores, 20000);
    return () => {
      window.removeEventListener("israa-muhaffiz-scores-update", onUp);
      clearInterval(t);
    };
  }, [reloadMuhaffizScores]);

  // صفحة المعلّم بالعربية دائمًا.
  useEffect(() => {
    const el = document.documentElement;
    el.setAttribute("lang", "ar");
    el.setAttribute("dir", "rtl");
  }, []);

  const teacherName = me ? (me.name || "").trim() : "";
  const teacherGender = me ? (me.gender || "") : "";

  const myStudents = useMemo(
    () => registrations.filter(
      (r) => isStudentApproved(r)
        && (r.supervisor || "").trim() === teacherName
        && (!teacherGender || !r.gender || r.gender === teacherGender)
    ),
    [registrations, teacherName, teacherGender]
  );
  const myStudentIds = useMemo(() => myStudents.map((s) => s.id), [myStudents]);

  const refreshUnreadMsgs = useCallback(async () => {
    if (!me?.id) { setUnreadMsgs(0); return; }
    const list = await loadMessages();
    setUnreadMsgs(unreadCount(list || [], {
      viewerSide: "supervisor",
      viewerId: me.id,
      studentIds: myStudentIds,
    }));
  }, [me?.id, myStudentIds]);

  useEffect(() => {
    refreshUnreadMsgs();
    const onUp = () => refreshUnreadMsgs();
    window.addEventListener("israa-messages-update", onUp);
    const t = setInterval(refreshUnreadMsgs, 20000);
    return () => {
      window.removeEventListener("israa-messages-update", onUp);
      clearInterval(t);
    };
  }, [refreshUnreadMsgs]);
  const myProgress = useMemo(() => progress.filter((p) => myStudentIds.includes(p.studentId)), [progress, myStudentIds]);
  const myTasks = useMemo(() => tasks.filter((t) => myStudentIds.includes(t.studentId)), [tasks, myStudentIds]);
  const myExams = useMemo(() => exams.filter((x) => myStudentIds.includes(x.studentId)), [exams, myStudentIds]);
  const mySubjectGrades = useMemo(
    () => subjectGrades.filter((g) => myStudentIds.includes(g.studentId)),
    [subjectGrades, myStudentIds]
  );
  const myMuhaffizScores = useMemo(
    () => scoresForStudents(muhaffizScores, myStudents),
    [muhaffizScores, myStudents]
  );

  const mySchedule = useMemo(
    () => schedule.filter((e) => (e.teacher || "").trim() === teacherName)
      .slice().sort((a, b) => (Store.DAYS.indexOf(a.day) - Store.DAYS.indexOf(b.day)) || String(a.time).localeCompare(String(b.time))),
    [schedule, teacherName]
  );

  const submissions = useMemo(
    () => tasks.filter((t) => myStudentIds.includes(t.studentId) && t.submission && !t.done),
    [tasks, myStudentIds]
  );
  const dueTodayTasks = useMemo(() => tasksDueToday(myTasks), [myTasks]);

  const avatar = useMemo(() => (me && me.id ? Store.getAvatar(me.id) : ""), [me, avatarV]);

  if (!me || !me.name || me.role !== "teacher") return <Navigate to="/" replace />;

  if (teacherStatus === "pending" || teacherStatus === "rejected") {
    return <Navigate to="/" replace />;
  }
  if (teacherStatus === "checking") {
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
    if (!file || !me.id) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(me.id, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ صورتك"); };
    reader.readAsDataURL(file);
  }

  function markReviewed(t) {
    persistLocal(
      () => Store.updateTask(t.id, { done: true }),
      () => apiPatch("tasks", t.id, { done: true })
    );
    reloadTasks();
    toast("تم اعتماد الحل");
  }

  const studentName = (id) => {
    const s = myStudents.find((x) => x.id === id);
    return s ? s.name : "طالب";
  };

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
            <b>المعلّم · {firstName(me.name)}</b>
          </div>
          <div className="admin-topbar__actions">
            <MessageBell
              viewerId={me.id}
              viewerSide="supervisor"
              students={myStudents}
              onOpen={(sid) => go("messages", sid || "")}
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
            <span className="muted">{formatTeacherMetaLine(teacherMeta) || teacherRole || "معلّم / معلّمة"}</span>
          </div>

          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("overview", "▦", "نظرة عامة")}
            {navItem("due-tasks", "⏰", "تذكير الواجبات", dueTodayTasks.length ? <span className="badge">{dueTodayTasks.length}</span> : null)}
            {mayScheduleView && navItem("schedule", "◷", "جدول حلقاتي")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">طلابي فقط</span>
            {mayStudents && navItem("students", "🎓", "ملفات طلابي", myStudents.length ? <span className="badge">{myStudents.length}</span> : null)}
            {mayStudents && navItem("messages", "💬", "الرسائل", unreadMsgs ? <span className="badge">{unreadMsgs}</span> : null)}
            {mayGrades && navItem("grades", "📊", "التقييمات والدرجات")}
            {mayReview && navItem("submissions", "📩", "حلول الواجبات", submissions.length ? <span className="badge">{submissions.length}</span> : null)}
            {mayReports && navItem("reports", "📋", "التقارير")}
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
                  <span className="dash-welcome__tag">لوحة المعلّم</span>
                  <h2>مرحبًا، {firstName(me.name)} 🌿</h2>
                  <p>صلاحيتك محصورة بطلابك المعيّنين لك: الملفات، الدرجات، والواجبات. محتوى الموقع والحصص العامة للمشرف فقط.</p>
                </div>
                <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
              </div>
              {!myStudents.length && (
                <div className="admin-card" style={{ marginBottom: 18, textAlign: "center" }}>
                  <p className="muted" style={{ margin: 0 }}>سيظهر طلابك هنا بعد موافقة المشرف العام على طلبهم وربطهم باسمك في الجدول.</p>
                </div>
              )}
              <div className="admin-stats">
                <div className="admin-stat"><b>{myStudents.length}</b><span>طلابي</span></div>
                <div className="admin-stat"><b>{submissions.length}</b><span>حلول بانتظار المراجعة</span></div>
                <div className="admin-stat"><b>{dueTodayTasks.length}</b><span>واجبات اليوم</span></div>
                <div className="admin-stat"><b>{mySchedule.length}</b><span>حلقاتي الأسبوعية</span></div>
                <div className="admin-stat"><b>{myProgress.length}</b><span>إنجازات مسجّلة</span></div>
              </div>
              <TaskDueReminders
                tasks={myTasks}
                students={myStudents}
                variant="teacher"
                onOpenAll={() => go(mayReview ? "submissions" : "students")}
                onOpenTask={() => go(mayStudents ? "students" : "submissions")}
              />
              {!!myStudents.length && mayProgress && (
                <TeacherProgressOverview students={myStudents} allProgress={myProgress} />
              )}
              {!!myStudents.length && mayGrades && (
                <CohortGradesOverview students={myStudents} subjects={subjects} grades={mySubjectGrades} />
              )}
              {!!myStudents.length && mayGrades && (
                <CohortMuhaffizOverview students={myStudents} scores={myMuhaffizScores} />
              )}
              <h3 className="dash-subtitle">الوصول السريع</h3>
              <div className="dash-actions">
                <button className="dash-card" onClick={() => go("due-tasks")}><span className="dash-card__ic">⏰</span><b>تذكير الواجبات</b><span>واجبات يوم التسليم لمتابعة طلابك</span></button>
                {mayStudents && <button className="dash-card" onClick={() => go("students")}><span className="dash-card__ic">🎓</span><b>ملفات طلابي</b><span>تعديل الملف والإنجاز والواجبات</span></button>}
                {mayStudents && <button className="dash-card" onClick={() => go("messages")}><span className="dash-card__ic">💬</span><b>الرسائل{unreadMsgs ? ` (${unreadMsgs})` : ""}</b><span>اقرأ واردّ دون فتح ملف الطالب</span></button>}
                {mayGrades && <button className="dash-card" onClick={() => go("grades")}><span className="dash-card__ic">📊</span><b>التقييمات والدرجات</b><span>درجات المواد والاختبارات والتقييم الشامل</span></button>}
                {mayReview && <button className="dash-card" onClick={() => go("submissions")}><span className="dash-card__ic">📩</span><b>حلول الواجبات</b><span>راجع واعتمد حلول طلابك</span></button>}
                {mayReports && <button className="dash-card" onClick={() => go("reports")}><span className="dash-card__ic">📋</span><b>التقارير</b><span>طباعة كشوف الطلاب والدرجات</span></button>}
                {mayScheduleView && (
                  <button className="dash-card" onClick={() => go("schedule")}>
                    <span className="dash-card__ic">🗓️</span>
                    <b>جدول حلقاتي</b>
                    <span>{mayScheduleEdit ? "أضف مواعيدك لتظهر في الجدول العام وللطلاب" : "عرض مواعيدك"}</span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* ===== DUE TASK REMINDERS ===== */}
          {panel === "due-tasks" && (
            <section className="admin-panel active">
              <TaskDueReminders
                tasks={myTasks}
                students={myStudents}
                variant="teacher"
                onOpenAll={() => go(mayReview ? "submissions" : "students")}
                onOpenTask={() => go(mayStudents ? "students" : "overview")}
              />
              <div className="admin-card">
                <h2>متابعة يوم التسليم</h2>
                <p className="muted" style={{ marginBottom: 12 }}>
                  تظهر هنا واجبات طلابك المستحقة اليوم لتذكيرك بالمتابعة. راجع الحلول من «حلول الواجبات» أو افتح ملف الطالب لإدارة الواجب.
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {mayReview && (
                    <button type="button" className="btn btn--gold" onClick={() => go("submissions")}>حلول الواجبات</button>
                  )}
                  {mayStudents && (
                    <button type="button" className="btn btn--gold-outline" onClick={() => go("students")}>ملفات الطلاب</button>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ===== STUDENTS (scoped to this teacher only) ===== */}
          {panel === "students" && mayStudents && (
            myStudents.length ? (
              <StudentsPanel
                students={myStudents}
                progress={myProgress}
                tasks={myTasks}
                exams={myExams}
                subjects={subjects}
                subjectGrades={mySubjectGrades}
                muhaffizScores={myMuhaffizScores}
                reloadProgress={reloadProgress}
                reloadTasks={reloadTasks}
                reloadExams={reloadExams}
                reloadSubjectGrades={reloadSubjectGrades}
                reloadMuhaffizScores={reloadMuhaffizScores}
                reloadStudents={reloadRegs}
                toast={toast}
                editorName={teacherName}
                allowProfileEdit={mayStudents}
                allowCreate={false}
                canAssignTeacher={false}
                canEditGrades={mayGrades}
                canEditProgress={mayProgress}
                canIssueCert={mayCerts}
                canChangePassword={can(me, "users.changePassword")}
                showCohortChart={mayProgress}
                showGradesCohort={mayGrades}
                panelTitle="ملفات طلابي"
                panelSubtitle="اضغط العين بجانب الاسم لفتح ملف الطالب مباشرة."
                focusId={panel === "students" ? fileFocusId : ""}
              />
            ) : (
              <section className="admin-panel active">
                <div className="admin-card" style={{ textAlign: "center" }}>
                  <p className="schedule__empty">لا يوجد طلاب معيّنون لك بعد. يقوم مدير المقرأة بتعيين الطلاب للمعلّمين.</p>
                </div>
              </section>
            )
          )}

          {panel === "messages" && mayStudents && (
            <MessagesInboxPanel
              students={myStudents}
              viewerId={me.id}
              viewerSide="supervisor"
              toast={toast}
              initialStudentId={msgFocusId}
              title="رسائل طلابي"
              subtitle="اقرأ رسائل طلابك واردّ عليها هنا مباشرة دون فتح ملف الطالب."
            />
          )}

          {panel === "grades" && mayGrades && (
            <TeacherGradesPanel
              students={myStudents}
              exams={myExams}
              subjects={subjects}
              subjectGrades={mySubjectGrades}
              muhaffizScores={myMuhaffizScores}
              reloadExams={reloadExams}
              reloadSubjectGrades={reloadSubjectGrades}
              reloadMuhaffizScores={reloadMuhaffizScores}
              reloadStudents={reloadRegs}
              toast={toast}
              editorName={teacherName}
              onOpenStudent={(id) => go("students", id)}
            />
          )}

          {panel === "submissions" && mayReview && (
            <section className="admin-panel active">
              <TaskDueReminders
                tasks={myTasks}
                students={myStudents}
                variant="teacher"
                onOpenTask={() => {}}
              />
              <div className="admin-card">
                <h2>حلول الواجبات بانتظار المراجعة</h2>
                <p className="muted">الحلول التي أرسلها طلابك ولم تُعتمد بعد. اضغط «اعتماد» بعد المراجعة.</p>
                {!submissions.length ? (
                  <p className="schedule__empty">لا توجد حلول بانتظار المراجعة حاليًا.</p>
                ) : (
                  <div className="task-list">
                    {submissions.map((t) => (
                      <div className="task-card" key={t.id}>
                        <div className="task-card__top">
                          <b>{studentName(t.studentId)} — {t.title}</b>
                          <span className="status-pill status-contacted">بانتظار المراجعة</span>
                        </div>
                        <div className="task-card__sub">
                          <span className="task-card__sublabel">إجابة الطالب {t.submittedAt ? "(" + fmtDT(t.submittedAt) + ")" : ""}:</span>
                          <p>{t.submission}</p>
                        </div>
                        <button className="btn btn--gold btn--sm" onClick={() => markReviewed(t)}>✓ اعتماد الحل</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {panel === "reports" && mayReports && (
            <TeacherReportsPanel
              students={myStudents}
              progress={progress}
              tasks={tasks}
              exams={exams}
              subjects={subjects}
              subjectGrades={subjectGrades}
              schedule={schedule}
              teacherName={teacherName}
              toast={toast}
            />
          )}

          {panel === "schedule" && mayScheduleView && (
            <TeacherSchedulePanel
              schedule={schedule}
              teacherName={teacherName}
              teacherGender={teacherGender}
              teacherPrograms={teacherMeta?.programs}
              reload={reloadSchedule}
              toast={toast}
              canEdit={mayScheduleEdit}
            />
          )}

          {/* ===== PROFILE ===== */}
          {panel === "profile" && (
            <section className="admin-panel active">
              <div className="admin-card" id="teacher-file">
                <div className="stu-head">
                  <div className="stu-avatar">
                    {avatar ? <img src={avatar} alt={me.name} /> : <span>{(me.name || "؟").trim().charAt(0)}</span>}
                    {mayPhoto && (
                      <label className="stu-avatar__edit" title="تغيير صورتي">📷<input type="file" accept="image/*" hidden onChange={onAvatar} /></label>
                    )}
                  </div>
                  <div className="stu-head__info">
                    <h2>{me.name}</h2>
                    <p className="muted">{formatTeacherMetaLine(teacherMeta) || teacherRole || "معلّم / معلّمة"}</p>
                    <p className="muted">
                      {(me.gender === "female" ? "أنثى" : me.gender === "male" ? "ذكر" : "")}
                      {me.phone ? (me.gender ? " · " : "") + me.phone : ""}
                      {me.email ? ` · ${me.email}` : ""}
                    </p>
                  </div>
                </div>

                <h3 className="stu-file__h">بيانات الملف</h3>
                <PersonFileFacts items={[
                  ["الدور / المهمة", teacherMeta?.role || teacherRole],
                  ["التخصص", teacherMeta?.specialty],
                  ["الدرجة", teacherMeta?.rank],
                  ["الجنس", me.gender === "female" ? "أنثى" : me.gender === "male" ? "ذكر" : ""],
                  ["الهاتف", me.phone || teacherMeta?.phone],
                  ["البريد الإلكتروني", me.email || teacherMeta?.email],
                  ["حد الطلاب", teacherMaxStudentsLabel(teacherMeta) || "بدون حد"],
                  ["حالة الاعتماد", teacherStatus === "pending" ? "بانتظار الموافقة" : teacherStatus === "rejected" ? "مرفوض" : "معتمد"],
                  ["عدد الطلاب المعيّنين", String(myStudents.length)],
                  ["تاريخ التسجيل", teacherMeta?.createdAt ? fmtDT(teacherMeta.createdAt) : ""],
                ]} />

                <h3 className="stu-file__h">البرامج المسموح بتدريسها</h3>
                {teacherProgramList(teacherMeta).length ? (
                  <div className="tch-chips">
                    {teacherProgramList(teacherMeta).map((p) => <span key={p} className="tch-chip">{p}</span>)}
                  </div>
                ) : (
                  <p className="muted">لم تُحدَّد برامج بعد.</p>
                )}

                {teacherMeta?.notes ? (
                  <>
                    <h3 className="stu-file__h">ملاحظات</h3>
                    <p style={{ margin: 0, lineHeight: 1.9 }}>{teacherMeta.notes}</p>
                  </>
                ) : null}

                <h3 className="stu-file__h">الطلاب المعيّنون</h3>
                {!myStudents.length ? (
                  <p className="muted">لا يوجد طلاب معيّنون لك حتى الآن.</p>
                ) : (
                  <ul className="tch-students">
                    {myStudents.map((r) => (
                      <li key={r.id}>
                        <span>
                          <strong>{r.name}</strong>
                          {r.program ? ` — ${r.program}` : ""}
                          {r.phone ? ` · ${r.phone}` : ""}
                        </span>
                        <ViewFileBtn title={`عرض ملف ${r.name}`} onClick={() => go("students", r.id)} />
                      </li>
                    ))}
                  </ul>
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
