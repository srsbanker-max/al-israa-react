import { useCallback, useEffect, useMemo, useState } from "react";
import Store from "../../lib/store.js";
import Cloud, { cloudOn } from "../../lib/cloud.js";
import { loadMessages } from "../../lib/data.js";
import { issueCertificate } from "../../lib/certificate.js";
import CertModal, { certDefaults, buildCertOpts } from "./CertModal.jsx";
import { fmtNum, fmtPct, fmtScore } from "../../lib/format.js";
import { totalJuzFromEntries } from "../../lib/progressStats.js";
import { StudentProgressCharts, TeacherProgressOverview } from "../ProgressCharts.jsx";
import SubjectGradesSection, { CohortGradesOverview } from "../SubjectGradesSection.jsx";

const afterWrite = (fn) => setTimeout(fn, 1100);
const todayISO = () => new Date().toISOString().slice(0, 10);
function hijriNow() {
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || "";
    return { d: get("day"), m: get("month"), y: get("year") };
  } catch (e) { return { d: "", m: "", y: "" }; }
}
function gregNow() {
  const n = new Date();
  return { d: String(n.getDate()), m: String(n.getMonth() + 1), y: String(n.getFullYear()) };
}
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

export default function StudentsPanel({
  students, progress, tasks, exams, subjects, subjectGrades,
  reloadProgress, reloadTasks, reloadExams, reloadSubjectGrades,
  toast, showCohortChart = false, showGradesCohort = false,
  editorName = "", isAdmin = false,
}) {
  const [selId, setSelId] = useState(students[0]?.id || "");
  const [avatarV, setAvatarV] = useState(0);
  const student = students.find((s) => s.id === selId) || null;

  const myProgress = useMemo(() => progress.filter((p) => p.studentId === selId), [progress, selId]);
  const myTasks = useMemo(() => tasks.filter((t) => t.studentId === selId), [tasks, selId]);
  const myExams = useMemo(() => exams.filter((x) => x.studentId === selId), [exams, selId]);
  const percent = Store.progressPercent(myProgress);
  const totalJuz = useMemo(() => totalJuzFromEntries(myProgress), [myProgress]);

  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const reloadMessages = useCallback(async () => setMessages(await loadMessages()), []);
  useEffect(() => { reloadMessages(); }, [reloadMessages]);
  const myMessages = useMemo(
    () => messages.filter((m) => m.studentId === selId).sort((a, b) => String(a.date).localeCompare(String(b.date))),
    [messages, selId]
  );

  function sendReply() {
    const text = reply.trim();
    if (!text || !selId) return;
    const entry = { studentId: selId, from: "supervisor", text, date: new Date().toISOString() };
    if (cloudOn()) { Cloud.sendMessage(entry); toast("جارٍ الإرسال…"); afterWrite(reloadMessages); }
    else { Store.addMessage(entry); reloadMessages(); }
    setReply("");
  }

  /* ---- forms ---- */
  const [pForm, setPForm] = useState({ date: todayISO(), title: "", juz: "", note: "" });
  const [tForm, setTForm] = useState({ title: "", due: "", note: "" });
  const [xForm, setXForm] = useState({ title: "", date: todayISO(), score: "", max: "100", note: "" });
  const [showCert, setShowCert] = useState(false);
  const [cForm, setCForm] = useState(null);

  function onAvatar(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(selId, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ الصورة"); };
    reader.readAsDataURL(file);
  }

  /* ---- progress ---- */
  function addProgress(e) {
    e.preventDefault();
    if (!pForm.title.trim()) return;
    const entry = {
      studentId: selId, date: pForm.date || todayISO(),
      title: pForm.title.trim(), juz: pForm.juz === "" ? "" : Number(pForm.juz),
      note: pForm.note.trim(), supervisor: student?.supervisor || "",
    };
    if (cloudOn()) { entry.id = "p" + Date.now(); Cloud.admin("progress_add", { data: entry }); toast("جارٍ الحفظ…"); afterWrite(reloadProgress); }
    else { Store.addProgress(entry); reloadProgress(); toast("تم تسجيل الإنجاز"); }
    setPForm({ date: todayISO(), title: "", juz: "", note: "" });
  }
  function removeProgress(id) {
    if (cloudOn()) { Cloud.admin("progress_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reloadProgress); }
    else { Store.removeProgress(id); reloadProgress(); }
  }

  /* ---- tasks ---- */
  function addTask(e) {
    e.preventDefault();
    if (!tForm.title.trim()) return;
    const entry = { studentId: selId, title: tForm.title.trim(), due: tForm.due, done: false, note: tForm.note.trim() };
    if (cloudOn()) { entry.id = "t" + Date.now(); Cloud.admin("task_add", { data: entry }); toast("جارٍ الحفظ…"); afterWrite(reloadTasks); }
    else { Store.addTask(entry); reloadTasks(); toast("تمت إضافة الواجب"); }
    setTForm({ title: "", due: "", note: "" });
  }
  function toggleTask(t) {
    const done = !t.done;
    if (cloudOn()) { Cloud.admin("task_update", { id: t.id, patch: { done } }); toast("جارٍ التحديث…"); afterWrite(reloadTasks); }
    else { Store.updateTask(t.id, { done }); reloadTasks(); }
  }
  function removeTask(id) {
    if (cloudOn()) { Cloud.admin("task_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reloadTasks); }
    else { Store.removeTask(id); reloadTasks(); }
  }

  /* ---- exams ---- */
  function addExam(e) {
    e.preventDefault();
    if (!xForm.title.trim()) return;
    const entry = {
      studentId: selId, title: xForm.title.trim(), date: xForm.date,
      score: xForm.score === "" ? "" : Number(xForm.score),
      max: xForm.max === "" ? 100 : Number(xForm.max), note: xForm.note.trim(),
    };
    if (cloudOn()) { entry.id = "x" + Date.now(); Cloud.admin("exam_add", { data: entry }); toast("جارٍ الحفظ…"); afterWrite(reloadExams); }
    else { Store.addExam(entry); reloadExams(); toast("تم تسجيل الاختبار"); }
    setXForm({ title: "", date: todayISO(), score: "", max: "100", note: "" });
  }
  function removeExam(id) {
    if (cloudOn()) { Cloud.admin("exam_remove", { id }); toast("جارٍ الحذف…"); afterWrite(reloadExams); }
    else { Store.removeExam(id); reloadExams(); }
  }

  function openCertForm() {
    if (!student) return;
    const h = hijriNow(), g = gregNow();
    setCForm({
      ...certDefaults(),
      name: student.name || "",
      region: student.city || student.country || "",
      juzText: "",
      grade: "ممتاز",
      supervisor: student.supervisor || "",
      program: student.program || "",
      hd: h.d, hm: h.m, hy: h.y,
      gd: g.d, gm: g.m, gy: g.y,
    });
    setShowCert(true);
  }
  function issueFromForm() {
    if (!cForm) return;
    issueCertificate(buildCertOpts(cForm));
    Store.addCertificate({ ...cForm, studentId: selId });
    toast("تم إصدار الشهادة وحفظها في «الشهادات الصادرة»");
    setShowCert(false);
  }

  const avatar = useMemo(() => (selId ? Store.getAvatar(selId) : ""), [selId, avatarV]);

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>ملفات الطلاب</h2><p className="muted">اختر طالبًا لإدارة إنجازه وواجباته واختباراته وإصدار شهادته.</p></div>
          <div className="field" style={{ minWidth: 240, margin: 0 }}>
            <label htmlFor="stuSel">الطالب</label>
            <select id="stuSel" value={selId} onChange={(e) => setSelId(e.target.value)}>
              <option value="">— اختر طالبًا —</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.program}</option>)}
            </select>
          </div>
        </div>
      </div>

      {showCohortChart && students.length > 0 && (
        <TeacherProgressOverview
          students={students}
          allProgress={progress}
          title="مقارنة إنجاز الطلاب"
          subtitlePrefix="نسب الإنجاز لجميع الطلاب"
        />
      )}

      {showGradesCohort && students.length > 0 && subjects?.length > 0 && (
        <CohortGradesOverview students={students} subjects={subjects} grades={subjectGrades || []} />
      )}

      {!student ? (
        <div className="admin-card"><p className="schedule__empty">لا يوجد طالب محدد. اختر طالبًا من القائمة بالأعلى.</p></div>
      ) : (
        <>
          {/* ---- profile header ---- */}
          <div className="admin-card">
            <div className="stu-head">
              <div className="stu-avatar">
                {avatar ? <img src={avatar} alt={student.name} /> : <span>{(student.name || "؟").trim().charAt(0)}</span>}
                <label className="stu-avatar__edit" title="تغيير الصورة">
                  📷<input type="file" accept="image/*" hidden onChange={onAvatar} />
                </label>
              </div>
              <div className="stu-head__info">
                <h2>{student.name}</h2>
                <p className="muted">{student.program} · المعلّم: {student.supervisor || "—"}</p>
                <div className="stu-progress">
                  <div className="stu-progress__bar"><span style={{ width: percent + "%" }} /></div>
                  <b>{fmtPct(percent)}</b>
                </div>
              </div>
              <button className="btn btn--gold btn--sm" onClick={openCertForm}>🏅 إصدار شهادة</button>
            </div>
          </div>

          <div className="admin-card">
            <h2>مخططات الإنجاز</h2>
            <p className="muted">رسوم بيانية لنسبة إنجاز الطالب وتطوّره عبر الجلسات.</p>
            <StudentProgressCharts progress={myProgress} percent={percent} totalJuz={totalJuz} />
          </div>

          <div className="admin-card">
            <h2>الدرجات والدورات</h2>
            <p className="muted">درجات المواد من 100 ونسب إنجاز الدورات (التجويد، الدروس، …) — يُدخلها المعلّم المسؤول.</p>
            <SubjectGradesSection
              student={student}
              subjects={subjects || []}
              grades={subjectGrades || []}
              reload={reloadSubjectGrades}
              toast={toast}
              editorName={editorName}
              isAdmin={isAdmin}
            />
          </div>

          {/* ---- progress ---- */}
          <div className="admin-card">
            <h2>جدول الإنجاز</h2>
            <p className="muted">سجّل ما أنجزه الطالب بعد كل لقاء (يُحتسب عدد الأجزاء في نسبة الإنجاز تلقائيًا).</p>
            <form className="admin-form" onSubmit={addProgress}>
              <div className="field"><label>التاريخ</label><input type="date" value={pForm.date} onChange={(e) => setPForm({ ...pForm, date: e.target.value })} /></div>
              <div className="field"><label>عدد الأجزاء المنجزة (اختياري)</label><input type="number" min="0" max="30" step="0.25" placeholder="مثال: 1" value={pForm.juz} onChange={(e) => setPForm({ ...pForm, juz: e.target.value })} /></div>
              <div className="field field--full"><label>ما الذي أُنجز؟</label><input type="text" placeholder="مثال: تسميع الجزء الأول / سورة البقرة" value={pForm.title} onChange={(e) => setPForm({ ...pForm, title: e.target.value })} required /></div>
              <div className="field field--full"><label>ملاحظة المعلّم (اختياري)</label><input type="text" placeholder="ملاحظة عن الأداء" value={pForm.note} onChange={(e) => setPForm({ ...pForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">إضافة إنجاز</button>
            </form>
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>التاريخ</th><th>الإنجاز</th><th>الأجزاء</th><th>ملاحظة</th><th></th></tr></thead>
                <tbody>
                  {!myProgress.length ? (
                    <tr><td colSpan="5" className="schedule__empty">لا توجد إنجازات بعد.</td></tr>
                  ) : myProgress.map((p) => (
                    <tr key={p.id}>
                      <td>{fmtD(p.date)}</td>
                      <td>{p.title}</td>
                      <td>{p.juz || "—"}</td>
                      <td>{p.note || "—"}</td>
                      <td><button className="icon-btn" title="حذف" onClick={() => removeProgress(p.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---- tasks ---- */}
          <div className="admin-card">
            <h2>المهام والواجبات</h2>
            <form className="admin-form" onSubmit={addTask}>
              <div className="field field--full"><label>عنوان الواجب</label><input type="text" placeholder="مثال: مراجعة الجزء الأول" value={tForm.title} onChange={(e) => setTForm({ ...tForm, title: e.target.value })} required /></div>
              <div className="field"><label>موعد التسليم</label><input type="date" value={tForm.due} onChange={(e) => setTForm({ ...tForm, due: e.target.value })} /></div>
              <div className="field"><label>ملاحظة (اختياري)</label><input type="text" value={tForm.note} onChange={(e) => setTForm({ ...tForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">إضافة واجب</button>
            </form>
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>الحالة</th><th>الواجب</th><th>التسليم</th><th>إجابة الطالب</th><th>ملاحظة</th><th></th></tr></thead>
                <tbody>
                  {!myTasks.length ? (
                    <tr><td colSpan="6" className="schedule__empty">لا توجد واجبات.</td></tr>
                  ) : myTasks.map((t) => (
                    <tr key={t.id}>
                      <td><span className={"status-pill " + (t.done ? "status-done" : t.submission ? "status-contacted" : "status-new")} style={{ cursor: "pointer" }} onClick={() => toggleTask(t)} title="اضغط لتبديل حالة الإنجاز">{t.done ? "منجز" : t.submission ? "بانتظار المراجعة" : "قيد التنفيذ"}</span></td>
                      <td>{t.title}</td>
                      <td>{fmtD(t.due)}</td>
                      <td>{t.submission ? <div className="task-sub-cell"><p>{t.submission}</p>{t.submittedAt && <span className="muted">{fmtDT(t.submittedAt)}</span>}</div> : <span className="muted">—</span>}</td>
                      <td>{t.note || "—"}</td>
                      <td><button className="icon-btn" title="حذف" onClick={() => removeTask(t.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---- exams ---- */}
          <div className="admin-card">
            <h2>الاختبارات</h2>
            <form className="admin-form" onSubmit={addExam}>
              <div className="field field--full"><label>عنوان الاختبار</label><input type="text" placeholder="مثال: اختبار الجزء الأول" value={xForm.title} onChange={(e) => setXForm({ ...xForm, title: e.target.value })} required /></div>
              <div className="field"><label>التاريخ</label><input type="date" value={xForm.date} onChange={(e) => setXForm({ ...xForm, date: e.target.value })} /></div>
              <div className="field"><label>الدرجة</label><input type="number" min="0" placeholder="مثال: 95" value={xForm.score} onChange={(e) => setXForm({ ...xForm, score: e.target.value })} /></div>
              <div className="field"><label>من</label><input type="number" min="1" value={xForm.max} onChange={(e) => setXForm({ ...xForm, max: e.target.value })} /></div>
              <div className="field field--full"><label>ملاحظة (اختياري)</label><input type="text" value={xForm.note} onChange={(e) => setXForm({ ...xForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">إضافة اختبار</button>
            </form>
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th><th>ملاحظة</th><th></th></tr></thead>
                <tbody>
                  {!myExams.length ? (
                    <tr><td colSpan="5" className="schedule__empty">لا توجد اختبارات.</td></tr>
                  ) : myExams.map((x) => (
                    <tr key={x.id}>
                      <td>{fmtD(x.date)}</td>
                      <td>{x.title}</td>
                      <td>{fmtScore(x.score, x.max || 100)}</td>
                      <td>{x.note || "—"}</td>
                      <td><button className="icon-btn" title="حذف" onClick={() => removeExam(x.id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---- messages ---- */}
          <div className="admin-card">
            <h2>الرسائل والملاحظات</h2>
            <p className="muted">محادثة بينك وبين الطالب — يصل ردّك إلى ملفه مباشرة.</p>
            <div className="msg-thread">
              {!myMessages.length ? (
                <p className="schedule__empty">لا توجد رسائل من هذا الطالب بعد.</p>
              ) : myMessages.map((m) => (
                <div className={"msg msg--" + (m.from === "supervisor" ? "me" : "sup")} key={m.id}>
                  <div className="msg__bubble">
                    <span className="msg__who">{m.from === "supervisor" ? "المعلّم" : student.name}</span>
                    <p>{m.text}</p>
                    <span className="msg__time">{fmtDT(m.date)}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="msg-form">
              <textarea rows="2" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="اكتب ردًّا للطالب…" />
              <button type="button" className="btn btn--gold btn--sm" onClick={sendReply}>إرسال</button>
            </div>
          </div>
        </>
      )}

      {showCert && cForm && (
        <CertModal
          form={cForm}
          setForm={setCForm}
          onSubmit={issueFromForm}
          onClose={() => setShowCert(false)}
        />
      )}
    </section>
  );
}
