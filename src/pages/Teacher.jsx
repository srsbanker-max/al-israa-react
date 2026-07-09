import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { loadRegistrations, loadProgress, loadTasks, loadExams, loadSchedule, loadBlog, loadSupervisors, loadSubjects, loadSubjectGrades } from "../lib/data.js";
import { fmtTime, TYPE_LABEL, TYPE_CLASS } from "../lib/calendar.js";
import { seedForTeacher } from "../lib/seed.js";
import { AppProvider, useApp } from "../context/AppContext.jsx";
import StudentsPanel from "../components/admin/StudentsPanel.jsx";
import BlogPanel from "../components/admin/BlogPanel.jsx";
import { TeacherProgressOverview } from "../components/ProgressCharts.jsx";
import { CohortGradesOverview } from "../components/SubjectGradesSection.jsx";
import TeacherReportsPanel from "../components/teacher/TeacherReportsPanel.jsx";

const afterWrite = (fn) => setTimeout(fn, 1100);
const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";
function fmtDT(d) {
  if (!d) return "";
  try { return new Date(d).toLocaleString("ar-EG", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); }
  catch (e) { return d; }
}

export default function Teacher() {
  return (
    <AppProvider>
      <TeacherInner />
    </AppProvider>
  );
}

function TeacherInner() {
  const { me, theme, toggleTheme, logout } = useApp();
  const [panel, setPanel] = useState("overview");
  const [toastMsg, setToastMsg] = useState("");
  const toast = useCallback((m) => { setToastMsg(m); setTimeout(() => setToastMsg(""), 2600); }, []);

  // Record each section change in browser history so Back returns to the previous step.
  const go = useCallback((p) => {
    setPanel(p);
    const target = `#${p}`;
    if (window.location.hash !== target) {
      window.history.pushState({ teacherPanel: p }, "", target);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  useEffect(() => {
    const applyHash = () => {
      const h = (window.location.hash || "").replace(/^#/, "");
      setPanel(h || "overview");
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
  const [blog, setBlog] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectGrades, setSubjectGrades] = useState([]);
  const [teacherRole, setTeacherRole] = useState(me?.teacherRole || "");
  const [avatarV, setAvatarV] = useState(0);

  const reloadRegs = useCallback(async () => setRegistrations(await loadRegistrations()), []);
  const reloadProgress = useCallback(async () => setProgress(await loadProgress()), []);
  const reloadTasks = useCallback(async () => setTasks(await loadTasks()), []);
  const reloadExams = useCallback(async () => setExams(await loadExams()), []);
  const reloadSchedule = useCallback(async () => setSchedule(await loadSchedule()), []);
  const reloadBlog = useCallback(async () => setBlog(await loadBlog()), []);
  const reloadSubjects = useCallback(async () => setSubjects(await loadSubjects()), []);
  const reloadSubjectGrades = useCallback(async () => setSubjectGrades(await loadSubjectGrades()), []);

  useEffect(() => {
    reloadRegs(); reloadProgress(); reloadTasks(); reloadExams(); reloadSchedule(); reloadBlog(); reloadSubjects(); reloadSubjectGrades();
  }, [reloadRegs, reloadProgress, reloadTasks, reloadExams, reloadSchedule, reloadBlog, reloadSubjects, reloadSubjectGrades]);

  useEffect(() => {
    if (!me) return;
    if (me.teacherRole) { setTeacherRole(me.teacherRole); return; }
    let alive = true;
    loadSupervisors().then((list) => {
      if (!alive) return;
      const hit = (list || []).find((s) =>
        (me.id && s.id === me.id) || (me.name && (s.name || "").trim() === me.name.trim())
      );
      if (hit && hit.role) setTeacherRole(hit.role);
    });
    return () => { alive = false; };
  }, [me]);

  // وصول الطلاب المُحوّلين تلقائيًا: أعد تحميل الطلبات عند العودة للصفحة + كل 20 ثانية.
  useEffect(() => {
    const onFocus = () => reloadRegs();
    const onVis = () => { if (!document.hidden) reloadRegs(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    const t = setInterval(reloadRegs, 20000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      clearInterval(t);
    };
  }, [reloadRegs]);

  const [scForm, setScForm] = useState({ day: Store.DAYS[0], time: "", type: "recite", title: "", program: "" });
  const setSc = (k) => (e) => setScForm((f) => ({ ...f, [k]: e.target.value }));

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
      (r) => (r.supervisor || "").trim() === teacherName
        && (!teacherGender || !r.gender || r.gender === teacherGender)
    ),
    [registrations, teacherName, teacherGender]
  );
  const myStudentIds = useMemo(() => myStudents.map((s) => s.id), [myStudents]);

  const mySchedule = useMemo(
    () => schedule.filter((e) => (e.teacher || "").trim() === teacherName)
      .slice().sort((a, b) => (Store.DAYS.indexOf(a.day) - Store.DAYS.indexOf(b.day)) || String(a.time).localeCompare(String(b.time))),
    [schedule, teacherName]
  );

  const submissions = useMemo(
    () => tasks.filter((t) => myStudentIds.includes(t.studentId) && t.submission && !t.done),
    [tasks, myStudentIds]
  );

  const avatar = useMemo(() => (me && me.id ? Store.getAvatar(me.id) : ""), [me, avatarV]);

  if (!me || !me.name || me.role !== "teacher") return <Navigate to="/" replace />;

  function onAvatar(e) {
    const file = e.target.files && e.target.files[0];
    if (!file || !me.id) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(me.id, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ صورتك"); };
    reader.readAsDataURL(file);
  }

  function fillDemo() {
    if (!confirm("سيتم إنشاء حلقات وطلاب وبيانات تجريبية مرتبطة باسمك. متابعة؟")) return;
    seedForTeacher({ id: me.id, name: me.name, phone: me.phone });
    reloadRegs(); reloadProgress(); reloadTasks(); reloadExams(); reloadSchedule();
    toast("تم تعبئة بيانات تجريبية لحلقاتك وطلابك");
  }

  function markReviewed(t) {
    if (cloudOn()) { Cloud.admin("task_update", { id: t.id, patch: { done: true } }); toast("جارٍ التحديث…"); afterWrite(reloadTasks); }
    else { Store.updateTask(t.id, { done: true }); reloadTasks(); toast("تم اعتماد الحل"); }
  }

  function addLecture(e) {
    e.preventDefault();
    if (!scForm.time || !scForm.title.trim()) { toast("أدخل وقت المحاضرة وعنوانها"); return; }
    const entry = { day: scForm.day, time: scForm.time, type: scForm.type, title: scForm.title.trim(), teacher: teacherName, program: scForm.program, gender: teacherGender };
    if (cloudOn()) { entry.id = "s" + Date.now(); Cloud.admin("sched_add", { data: entry }); Store.syncLiveFromSchedule(entry); toast("جارٍ الحفظ…"); afterWrite(reloadSchedule); }
    else { Store.addSchedule(entry); reloadSchedule(); toast("تم تثبيت المحاضرة في الجدول واللقاءات"); }
    setScForm({ day: Store.DAYS[0], time: "", type: "recite", title: "", program: "" });
  }
  function removeLecture(id) {
    if (cloudOn()) { Cloud.admin("sched_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reloadSchedule); }
    else { Store.removeSchedule(id); reloadSchedule(); toast("تم حذف المحاضرة"); }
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
              <label className="stu-avatar__edit" title="تغيير صورتي">📷<input type="file" accept="image/*" hidden onChange={onAvatar} /></label>
            </div>
            <b>{me.name}</b>
            <span className="muted">{teacherRole || "معلّم / معلّمة"}</span>
          </div>

          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("overview", "▦", "نظرة عامة")}
            {navItem("schedule", "◷", "جدول حلقاتي")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">طلابي</span>
            {navItem("students", "🎓", "ملفات طلابي")}
            {navItem("submissions", "📩", "حلول الواجبات", submissions.length ? <span className="badge">{submissions.length}</span> : null)}
            {navItem("reports", "📋", "التقارير")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">المحتوى</span>
            {navItem("blog", "📝", "المدوّنة")}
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
                  <p>متابعة طلابك، تصحيح الواجبات، وإدارة حلقاتك من مكان واحد.</p>
                </div>
                <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
              </div>
              {!myStudents.length && (
                <div className="admin-card" style={{ marginBottom: 18, textAlign: "center" }}>
                  <p className="muted" style={{ marginBottom: 12 }}>لا توجد بيانات مرتبطة بك بعد. يمكنك تعبئة بيانات تجريبية لتجربة كل الشاشات.</p>
                  <button className="btn btn--gold btn--sm" onClick={fillDemo}>🧪 تعبئة بيانات تجريبية لحلقاتي وطلابي</button>
                </div>
              )}
              <div className="admin-stats">
                <div className="admin-stat"><b>{myStudents.length}</b><span>طلابي</span></div>
                <div className="admin-stat"><b>{submissions.length}</b><span>حلول بانتظار المراجعة</span></div>
                <div className="admin-stat"><b>{mySchedule.length}</b><span>حلقاتي الأسبوعية</span></div>
                <div className="admin-stat"><b>{progress.filter((p) => myStudentIds.includes(p.studentId)).length}</b><span>إنجازات مسجّلة</span></div>
              </div>
              {!!myStudents.length && (
                <TeacherProgressOverview students={myStudents} allProgress={progress} />
              )}
              {!!myStudents.length && (
                <CohortGradesOverview students={myStudents} subjects={subjects} grades={subjectGrades} />
              )}
              <h3 className="dash-subtitle">الوصول السريع</h3>
              <div className="dash-actions">
                <button className="dash-card" onClick={() => go("reports")}><span className="dash-card__ic">📋</span><b>التقارير</b><span>طباعة كشوف الطلاب والدرجات والواجبات</span></button>
                <button className="dash-card" onClick={() => go("students")}><span className="dash-card__ic">🎓</span><b>ملفات طلابي</b><span>سجّل الإنجاز والواجبات والاختبارات</span></button>
                <button className="dash-card" onClick={() => go("submissions")}><span className="dash-card__ic">📩</span><b>حلول الواجبات</b><span>راجع واعتمد حلول طلابك</span></button>
                <button className="dash-card" onClick={() => go("schedule")}><span className="dash-card__ic">🗓️</span><b>جدول حلقاتي</b><span>مواعيد حلقاتك الأسبوعية</span></button>
                <button className="dash-card" onClick={() => go("profile")}><span className="dash-card__ic">👤</span><b>ملفي الشخصي</b><span>صورتك وبيانات تواصلك</span></button>
              </div>
            </section>
          )}

          {/* ===== STUDENTS (reuse admin panel, scoped) ===== */}
          {panel === "students" && (
            myStudents.length ? (
              <StudentsPanel
                students={myStudents}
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
                editorName={teacherName}
              />
            ) : (
              <section className="admin-panel active">
                <div className="admin-card" style={{ textAlign: "center" }}>
                  <p className="schedule__empty">لا يوجد طلاب معيّنون لك بعد. يقوم مدير المقرأة بتعيين الطلاب للمعلّمين.</p>
                  <button className="btn btn--gold btn--sm" onClick={fillDemo}>🧪 تعبئة بيانات تجريبية لطلابي</button>
                </div>
              </section>
            )
          )}

          {/* ===== SUBMISSIONS ===== */}
          {panel === "submissions" && (
            <section className="admin-panel active">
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

          {/* ===== REPORTS ===== */}
          {panel === "reports" && (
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

          {/* ===== BLOG ===== */}
          {panel === "blog" && (
            <BlogPanel posts={blog} reload={reloadBlog} toast={toast} defaultAuthor={me.name} ownerOnly />
          )}

          {/* ===== SCHEDULE ===== */}
          {panel === "schedule" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>إضافة محاضرة / حلقة</h2>
                <p className="muted">أضف محاضراتك وحلقاتك الخاصة بك — تظهر في جدول الموقع وفي قسم «التعلّم عن بُعد»، وتُضاف تلقائيًا لطلابك المعيّنين.</p>
                <form className="admin-form" onSubmit={addLecture}>
                  <div className="field">
                    <label>اليوم</label>
                    <select value={scForm.day} onChange={setSc("day")}>{Store.DAYS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                  </div>
                  <div className="field"><label>الوقت</label><input type="time" value={scForm.time} onChange={setSc("time")} required /></div>
                  <div className="field">
                    <label>النوع</label>
                    <select value={scForm.type} onChange={setSc("type")}>
                      <option value="recite">تسميع</option>
                      <option value="lesson">درس</option>
                      <option value="memorize">حفظ</option>
                      <option value="exam">اختبار</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>البرنامج المرتبط</label>
                    <select value={scForm.program} onChange={setSc("program")}>
                      <option value="">عام (لكل الطلاب)</option>
                      {Store.PROGRAMS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="field field--full"><label>عنوان المحاضرة / الحلقة</label><input type="text" placeholder="مثال: حلقة تسميع الجزء الأول" value={scForm.title} onChange={setSc("title")} required /></div>
                  <button type="submit" className="btn btn--gold btn--sm">➕ تثبيت المحاضرة</button>
                </form>
              </div>

              <div className="admin-card">
                <div className="admin-head-row">
                  <div><h2>جدول حلقاتي الأسبوعية</h2><p className="muted">المواعيد المرتبطة باسمك في جدول المقرأة.</p></div>
                  {!mySchedule.length && <button className="btn btn--gold-outline btn--sm" onClick={fillDemo}>🧪 بيانات تجريبية</button>}
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>اليوم</th><th>الوقت</th><th>الحلقة / الدرس</th><th>النوع</th><th>البرنامج</th><th></th></tr></thead>
                    <tbody>
                      {!mySchedule.length ? (
                        <tr><td colSpan="6" className="schedule__empty">لا توجد حلقات مرتبطة باسمك بعد. أضف محاضرتك من الأعلى.</td></tr>
                      ) : mySchedule.map((e) => (
                        <tr key={e.id}>
                          <td>{e.day}</td>
                          <td><strong>{fmtTime(e.time)}</strong></td>
                          <td>{e.title}</td>
                          <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{TYPE_LABEL(e.type)}</span></td>
                          <td>{e.program || "عام"}</td>
                          <td><button className="icon-btn" title="حذف" onClick={() => removeLecture(e.id)}>✕</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== PROFILE ===== */}
          {panel === "profile" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="stu-head">
                  <div className="stu-avatar">
                    {avatar ? <img src={avatar} alt={me.name} /> : <span>{(me.name || "؟").trim().charAt(0)}</span>}
                    <label className="stu-avatar__edit" title="تغيير صورتي">📷<input type="file" accept="image/*" hidden onChange={onAvatar} /></label>
                  </div>
                  <div className="stu-head__info">
                    <h2>{me.name}</h2>
                    <p className="muted">{teacherRole || "معلّم / معلّمة"}{me.phone ? " · " + me.phone : ""}</p>
                    <p className="muted">عدد طلابك: {myStudents.length}</p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
    </div>
  );
}
