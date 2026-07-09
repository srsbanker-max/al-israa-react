import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { loadProgress, loadTasks, loadExams, loadMessages, loadSchedule, loadSupervisors, loadSubjects, loadSubjectGrades, loadFees } from "../lib/data.js";
import { fmtMoney, feeStatusLabel, feeStatusClass, sumFees } from "../lib/fees.js";
import { issueCertificate } from "../lib/certificate.js";
import { fmtTime, TYPE_LABEL, TYPE_CLASS, studentSessions, downloadICS, gcalLink } from "../lib/calendar.js";
import { fmtNum, fmtPct, fmtScore, fmtJuz } from "../lib/format.js";
import { totalJuzFromEntries } from "../lib/progressStats.js";
import { buildStudentSubjectRows, averageSubjectScore } from "../lib/subjects.js";
import { StudentProgressCharts } from "../components/ProgressCharts.jsx";
import SubjectGradesSection from "../components/SubjectGradesSection.jsx";
import { AppProvider, useApp } from "../context/AppContext.jsx";

const afterWrite = (fn) => setTimeout(fn, 1100);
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
  return (
    <AppProvider>
      <StudentInner />
    </AppProvider>
  );
}

function StudentInner() {
  const { me, theme, toggleTheme, logout } = useApp();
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
  const [sup, setSup] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [subjectGrades, setSubjectGrades] = useState([]);
  const [fees, setFees] = useState([]);
  const [avatarV, setAvatarV] = useState(0);
  const supPhone = sup && sup.phone ? String(sup.phone) : "";
  const [answers, setAnswers] = useState({});
  const [msgText, setMsgText] = useState("");

  const loadAll = useCallback(async () => {
    if (!sid) return;
    const [p, t, x, m, s, subj, sgr, feeRows] = await Promise.all([
      loadProgress(), loadTasks(), loadExams(), loadMessages(), loadSchedule(), loadSubjects(), loadSubjectGrades(), loadFees(),
    ]);
    setProgress(p.filter((r) => r.studentId === sid));
    setTasks(t.filter((r) => r.studentId === sid));
    setExams(x.filter((r) => r.studentId === sid));
    setMessages(m.filter((r) => r.studentId === sid).sort((a, b) => String(a.date).localeCompare(String(b.date))));
    setSchedule(s);
    setSubjects(subj);
    setSubjectGrades(sgr.filter((g) => g.studentId === sid));
    setFees(feeRows.filter((f) => f.studentId === sid));
  }, [sid]);

  useEffect(() => { loadAll(); }, [loadAll]);

  useEffect(() => {
    const onFocus = () => loadAll();
    const onVis = () => { if (!document.hidden) loadAll(); };
    const onStorage = (e) => {
      if ([Store.KEYS.schedule, Store.KEYS.live, Store.KEYS.tasks, Store.KEYS.subjectGrades, Store.KEYS.subjects, Store.KEYS.fees].includes(e.key)) loadAll();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("storage", onStorage);
    const t = setInterval(loadAll, 20000);
    window.addEventListener("israa-subject-grades-update", onFocus);
    window.addEventListener("israa-fees-update", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("israa-subject-grades-update", onFocus);
      window.removeEventListener("israa-fees-update", onFocus);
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
  const pendingFees = useMemo(() => sumFees(fees, "pending"), [fees]);
  const paidFees = useMemo(() => sumFees(fees, "paid"), [fees]);
  const dueCount = useMemo(() => fees.filter((f) => f.status !== "paid").length, [fees]);
  const mine = useMemo(() => {
    if (!me) return [];
    const visible = schedule.filter((e) => !me.gender || !e.gender || e.gender === me.gender);
    return studentSessions(visible, { program: me.program, supervisor: me.supervisor, gender: me.gender });
  }, [schedule, me]);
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

  function onAvatar(e) {
    const file = e.target.files && e.target.files[0];
    if (!file || !sid) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(sid, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ صورتك"); };
    reader.readAsDataURL(file);
  }
  function submitAnswer(t) {
    const text = (answers[t.id] || "").trim();
    if (!text) return;
    if (cloudOn()) { Cloud.submitTask(t.id, text); toast("جارٍ الإرسال…"); afterWrite(loadAll); }
    else { Store.updateTask(t.id, { submission: text, submittedAt: new Date().toISOString() }); loadAll(); toast("تم إرسال الحل"); }
    setAnswers((a) => ({ ...a, [t.id]: "" }));
  }
  function sendMessage(e) {
    e.preventDefault();
    const text = msgText.trim();
    if (!text || !sid) return;
    const entry = { studentId: sid, from: "student", text, date: new Date().toISOString() };
    if (cloudOn()) { Cloud.sendMessage(entry); toast("جارٍ الإرسال…"); afterWrite(loadAll); }
    else { Store.addMessage(entry); loadAll(); }
    setMsgText("");
  }
  function viewCertificate() {
    issueCertificate({ name: me.name, program: me.program, percent, supervisor: me.supervisor || "", academyName: Store.getSettings().academyName });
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
            <span className="muted">{me.program || ""}</span>
            <div className="stu-progress" style={{ width: "100%" }}>
              <div className="stu-progress__bar"><span style={{ width: percent + "%" }} /></div>
              <b>{fmtPct(percent)}</b>
            </div>
          </div>

          <div className="admin-nav__group">
            <span className="admin-nav__label">عام</span>
            {navItem("overview", "▦", "نظرة عامة")}
            {navItem("schedule", "◷", "مواعيدي")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">ملفي</span>
            {navItem("achievements", "📈", "إنجازي")}
            {navItem("grades", "📊", "الدرجات والدورات")}
            {navItem("fees", "💰", "المستحقات المالية", dueCount ? <span className="badge">{dueCount}</span> : null)}
            {navItem("tasks", "📝", "المهام والواجبات", openTasks ? <span className="badge">{openTasks}</span> : null)}
            {navItem("exams", "🎯", "الاختبارات")}
            {navItem("card", "🪪", "بطاقة الطالب")}
            {navItem("teachers", "👨‍🏫", "بطاقة المعلمين")}
          </div>
          <div className="admin-nav__group">
            <span className="admin-nav__label">التواصل</span>
            {navItem("messages", "💬", "رسائل المعلّم")}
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
                  <p>{me.program ? "برنامجك: " + me.program : "أهلًا بك في مقرأتك"}{me.supervisor ? " · معلّمك: " + me.supervisor : ""}</p>
                </div>
                <img src="/assets/logo.png" alt="" className="dash-welcome__logo" />
              </div>
              <div className="admin-stats">
                <div className="admin-stat"><b>{fmtPct(percent)}</b><span>نسبة إنجاز الحفظ</span></div>
                <div className="admin-stat"><b>{gradeOverall != null ? fmtPct(gradeOverall) : "—"}</b><span>المعدّل العام /100</span></div>
                <div className="admin-stat"><b>{fmtNum(totalJuz)}</b><span>أجزاء أُنجزت</span></div>
                <div className="admin-stat"><b>{fmtNum(openTasks)}</b><span>واجبات مفتوحة</span></div>
              </div>
              <div className="admin-card">
                <h2>مخططات الإنجاز</h2>
                <p className="muted">رسم بياني لنسبة إنجازك وتطوّرك عبر الجلسات.</p>
                <StudentProgressCharts progress={progress} percent={percent} totalJuz={totalJuz} />
              </div>
              <h3 className="dash-subtitle">الوصول السريع</h3>
              <div className="dash-actions">
                <button className="dash-card" onClick={() => go("achievements")}><span className="dash-card__ic">📈</span><b>إنجازي</b><span>تابع تقدمك في الحفظ والتلاوة</span></button>
                <button className="dash-card" onClick={() => go("grades")}><span className="dash-card__ic">📊</span><b>الدرجات والدورات</b><span>درجات المواد وإنجاز التجويد والدروس</span></button>
                <button className="dash-card" onClick={() => go("fees")}><span className="dash-card__ic">💰</span><b>المستحقات المالية</b><span>رسومك ومستحقاتك في المقرأة</span></button>
                <button className="dash-card" onClick={() => go("tasks")}><span className="dash-card__ic">📝</span><b>المهام والواجبات</b><span>أرسل حلّ واجباتك للمعلّم</span></button>
                <button className="dash-card" onClick={() => go("exams")}><span className="dash-card__ic">🎯</span><b>الاختبارات</b><span>نتائجك في الاختبارات</span></button>
                <button className="dash-card" onClick={() => go("card")}><span className="dash-card__ic">🪪</span><b>بطاقة الطالب</b><span>بطاقتك التعريفية وبياناتك</span></button>
                <button className="dash-card" onClick={() => go("teachers")}><span className="dash-card__ic">👨‍🏫</span><b>المعلمون</b><span>بطاقات معلّمك ومعلميك</span></button>
                <button className="dash-card" onClick={() => go("schedule")}><span className="dash-card__ic">🗓️</span><b>مواعيدي</b><span>أضف مواعيدك إلى تقويمك</span></button>
                <button className="dash-card" onClick={() => go("messages")}><span className="dash-card__ic">💬</span><b>رسائل المعلّم</b><span>تواصل مباشر مع معلّمك</span></button>
                <button className="dash-card" onClick={viewCertificate}><span className="dash-card__ic">🏅</span><b>شهادتي</b><span>عرض / طباعة شهادتك</span></button>
              </div>
            </section>
          )}

          {/* ===== ACHIEVEMENTS ===== */}
          {panel === "achievements" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>إنجازي</h2>
                <p className="muted">سجلّ تقدمك الذي يثبّته معلّمك بعد كل لقاء — وتُحتسب الأجزاء في نسبة إنجازك.</p>
                <StudentProgressCharts progress={progress} percent={percent} totalJuz={totalJuz} />
                <div className="admin-table-wrap" style={{ marginTop: 16 }}>
                  <table className="admin-table">
                    <thead><tr><th>التاريخ</th><th>الإنجاز</th><th>الأجزاء</th><th>ملاحظة المعلّم</th></tr></thead>
                    <tbody>
                      {!progress.length ? (
                        <tr><td colSpan="4" className="schedule__empty">لم تُسجّل إنجازات بعد. ستظهر هنا بعد لقاءاتك.</td></tr>
                      ) : progress.map((p) => (
                        <tr key={p.id}><td>{fmtD(p.date)}</td><td>{p.title}</td><td>{p.juz || "—"}</td><td>{p.note || "—"}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== GRADES & COURSES ===== */}
          {panel === "grades" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>الدرجات والدورات</h2>
                <p className="muted">درجاتك في كل مادة من 100، ونسب إنجاز الدورات — يُدخلها معلّمك المسؤول.</p>
                <SubjectGradesSection
                  student={me}
                  subjects={subjects}
                  grades={subjectGrades}
                  reload={loadAll}
                  toast={toast}
                  compact
                />
              </div>
            </section>
          )}

          {/* ===== FINANCIAL FEES ===== */}
          {panel === "fees" && (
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
          {panel === "tasks" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>المهام والواجبات</h2>
                <p className="muted">اكتب حلّ كل واجب وأرسله لمعلّمك. يمكنك تعديل إجابتك ما لم تُعتمد.</p>
                {!tasks.length ? (
                  <p className="schedule__empty">لا توجد واجبات حاليًا.</p>
                ) : (
                  <div className="task-list">
                    {tasks.map((t) => {
                      const st = taskStatus(t);
                      return (
                        <div className="task-card" key={t.id}>
                          <div className="task-card__top"><b>{t.title}</b><span className={"status-pill " + st.c}>{st.l}</span></div>
                          {(t.due || t.note) && (
                            <p className="task-card__meta">{t.due && <>موعد التسليم: {fmtD(t.due)}</>}{t.due && t.note ? " · " : ""}{t.note}</p>
                          )}
                          {t.submission ? (
                            <div className="task-card__sub">
                              <span className="task-card__sublabel">إجابتك {t.submittedAt ? "(" + fmtDT(t.submittedAt) + ")" : ""}:</span>
                              <p>{t.submission}</p>
                              {!t.done && (
                                <details>
                                  <summary>تعديل الإجابة</summary>
                                  <textarea rows="2" value={answers[t.id] || ""} onChange={(e) => setAnswers((a) => ({ ...a, [t.id]: e.target.value }))} placeholder="اكتب إجابتك المعدّلة" />
                                  <button className="btn btn--gold btn--sm" onClick={() => submitAnswer(t)}>تحديث الإجابة</button>
                                </details>
                              )}
                            </div>
                          ) : t.done ? null : (
                            <div className="task-card__answer">
                              <textarea rows="2" value={answers[t.id] || ""} onChange={(e) => setAnswers((a) => ({ ...a, [t.id]: e.target.value }))} placeholder="اكتب حلّ الواجب هنا وأرسله للمعلّم" />
                              <button className="btn btn--gold btn--sm" onClick={() => submitAnswer(t)}>إرسال الحل</button>
                            </div>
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
          {panel === "exams" && (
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
          {panel === "card" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="admin-head-row">
                  <div><h2>بطاقة الطالب</h2><p className="muted">بطاقتك التعريفية في مقرأة الإسراء العالمية.</p></div>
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
                        <div><dt>المعلّم</dt><dd>{me.supervisor || "لم يُعيَّن بعد"}</dd></div>
                        {me.email && <div><dt>البريد</dt><dd>{me.email}</dd></div>}
                        {me.phone && <div><dt>الهاتف</dt><dd>{me.phone}</dd></div>}
                        <div><dt>نسبة الإنجاز</dt><dd>{fmtPct(percent)} ({fmtJuz(totalJuz)})</dd></div>
                        {joinDate && <div><dt>تاريخ الانضمام</dt><dd>{fmtD(joinDate)}</dd></div>}
                      </dl>
                    </div>
                  </div>
                  <div className="idcard__foot">
                    <span>رقم الطالب: {sid || "—"}</span>
                    <span>{Store.getSettings().academyName}</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ===== TEACHERS CARDS ===== */}
          {panel === "teachers" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>بطاقة المعلّم</h2>
                <p className="muted">المعلّم/ة المسؤول/ة عن متابعتك في المقرأة.</p>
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
          {panel === "schedule" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <div className="admin-head-row">
                  <div><h2>مواعيدي الأسبوعية</h2><p className="muted">{me.supervisor ? "حلقات معلّمك «" + me.supervisor + "»" + (me.program ? " وبرنامج «" + me.program + "»." : ".") : (me.program ? "مواعيد برنامج «" + me.program + "» والمواعيد العامة." : "المواعيد العامة للمقرأة.")}</p></div>
                  {mine.length > 0 && <button className="btn btn--gold btn--sm" onClick={() => downloadICS(mine, "مواعيد-" + (me.program || "المقرأة") + ".ics")}>📅 أضف كل مواعيدي إلى تقويمي</button>}
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead><tr><th>اليوم</th><th>الوقت</th><th>الحلقة أو الدرس</th><th>النوع</th><th>المعلّم</th><th>تقويم</th></tr></thead>
                    <tbody>
                      {!mine.length ? (
                        <tr><td colSpan="6" className="schedule__empty">لا توجد مواعيد مرتبطة بمعلّمك بعد — ستظهر هنا فور إضافتها.</td></tr>
                      ) : mine.map((e) => (
                        <tr key={e.id}>
                          <td>{e.day}</td>
                          <td><strong>{fmtTime(e.time)}</strong></td>
                          <td>{e.title}</td>
                          <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{TYPE_LABEL(e.type)}</span></td>
                          <td>{e.teacher || "—"}</td>
                          <td><a className="btn btn--gold-outline btn--sm" href={gcalLink(e)} target="_blank" rel="noreferrer">Google</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* ===== MESSAGES ===== */}
          {panel === "messages" && (
            <section className="admin-panel active">
              <div className="admin-card">
                <h2>التواصل مع المعلّم</h2>
                <p className="muted">{me.supervisor ? "معلّمك: " + me.supervisor : "ستصل رسالتك إلى معلّمك المسؤول."}{supPhone && <> · <a href={"tel:" + supPhone.replace(/\s/g, "")} style={{ color: "var(--gold-300)" }}>📞 اتصال مباشر</a></>}</p>
                <div className="msg-thread">
                  {!messages.length ? (
                    <p className="schedule__empty">ابدأ المحادثة مع معلّمك — اكتب سؤالك أو ملاحظتك بالأسفل.</p>
                  ) : messages.map((m) => (
                    <div className={"msg msg--" + (m.from === "student" ? "me" : "sup")} key={m.id}>
                      <div className="msg__bubble">
                        <span className="msg__who">{m.from === "student" ? "أنا" : "المعلّم"}</span>
                        <p>{m.text}</p>
                        <span className="msg__time">{fmtDT(m.date)}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <form className="msg-form" onSubmit={sendMessage}>
                  <textarea rows="2" value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="اكتب رسالة لمعلّمك…" />
                  <button type="submit" className="btn btn--gold btn--sm">إرسال</button>
                </form>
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
                    <p className="muted">
                      {me.program || "—"}
                      {me.email ? " · " + me.email : ""}
                      {me.phone ? " · " + me.phone : ""}
                    </p>
                    <p className="muted">المعلّم: {me.supervisor || "لم يُعيَّن بعد"}{supPhone && <> · <a href={"tel:" + supPhone.replace(/\s/g, "")} style={{ color: "var(--gold-300)" }}>📞 تواصل</a></>}</p>
                  </div>
                </div>
              </div>
              <div className="admin-card">
                <h2>شهادتي</h2>
                <p className="muted">أصدر شهادة إنجازك الحالية (نسبة الإنجاز {fmtPct(percent)}).</p>
                <button className="btn btn--gold btn--sm" onClick={viewCertificate}>🏅 عرض / طباعة شهادتي</button>
              </div>
            </section>
          )}
        </div>
      </div>

      <div className={"toast" + (toastMsg ? " show" : "")}>{toastMsg}</div>
    </div>
  );
}
