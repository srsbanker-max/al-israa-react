import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";
import { loadMessages } from "../../lib/data.js";
import { issueCertificate } from "../../lib/certificate.js";
import CertModal, { certDefaults, buildCertOpts } from "./CertModal.jsx";
import { fmtNum, fmtPct, fmtScore } from "../../lib/format.js";
import { totalJuzFromEntries } from "../../lib/progressStats.js";
import { StudentProgressCharts, TeacherProgressOverview } from "../ProgressCharts.jsx";
import SubjectGradesSection, { CohortGradesOverview } from "../SubjectGradesSection.jsx";
import { validatePassword, MIN_PASSWORD_LEN } from "../../lib/passwords.js";
import { checkContactConflictMessage } from "../../lib/uniqueContacts.js";
import { taskReminderTone } from "../../lib/tasks.js";
import TaskDueReminders from "../TaskDueReminders.jsx";
import ActivityScoresPanel from "../ActivityScoresPanel.jsx";
import MuhaffizScoresPanel, { CohortMuhaffizOverview } from "../MuhaffizScoresPanel.jsx";
import { parseScore100 } from "../../lib/activityScores.js";
import { STUDENT_LEVELS, normalizeStudyLevel, studyLevelLabel } from "../../lib/programs.js";
import ExportBar from "../ExportBar.jsx";
import { buildStudentsAccountsReport } from "../../lib/reports.js";
import { isAccountActive, accountActiveLabel, normalizeStudentStatus, isStudentPending } from "../../lib/accountStatus.js";
import ViewFileBtn, { NameWithView } from "../ViewFileBtn.jsx";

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
  students, progress, tasks, exams, subjects, subjectGrades, muhaffizScores = [],
  reloadProgress, reloadTasks, reloadExams, reloadSubjectGrades, reloadMuhaffizScores,
  reloadStudents,
  supervisors = [],
  toast, showCohortChart = false, showGradesCohort = false,
  editorName = "", isAdmin = false,
  allowProfileEdit = false,
  allowCreate = false,
  canAssignTeacher = false,
  canEditGrades = false,
  canEditProgress = false,
  canIssueCert = false,
  canChangePassword = false,
  panelTitle = "ملفات الطلاب",
  panelSubtitle = "اختر طالبًا لإدارة إنجازه وواجباته واختباراته وإصدار شهادته.",
  pendingRequests = [],
  onOpenRequests,
  focusId = "",
  onOpenTeacher,
}) {
  const [selId, setSelId] = useState(students[0]?.id || "");
  const [avatarV, setAvatarV] = useState(0);
  const scrolledFor = useRef("");
  const student = students.find((s) => s.id === selId) || null;
  const canEditProfile = allowProfileEdit || isAdmin;
  const mayCreate = allowCreate || isAdmin;
  const mayAssign = canAssignTeacher || isAdmin;
  const mayGrades = canEditGrades || isAdmin;
  const mayProgress = canEditProgress || isAdmin;
  const mayCert = canIssueCert || isAdmin;

  function openFile(s) {
    if (!s || !s.id) return;
    setSelId(s.id);
    setTimeout(() => {
      try { document.getElementById("student-file")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) { /* ignore */ }
    }, 40);
  }

  useEffect(() => {
    if (!focusId) return;
    const hit = students.find((s) => s.id === focusId);
    if (!hit) return;
    setSelId(focusId);
    if (scrolledFor.current === focusId) return;
    scrolledFor.current = focusId;
    const t = setTimeout(() => {
      try { document.getElementById("student-file")?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (_) { /* ignore */ }
    }, 80);
    return () => clearTimeout(t);
  }, [focusId, students]);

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
    persistLocal(
      () => Store.addMessage(entry),
      () => apiAdd("messages", entry)
    );
    reloadMessages();
    setReply("");
  }

  /* ---- forms ---- */
  const [pForm, setPForm] = useState({ date: todayISO(), title: "", juz: "", note: "", score: "" });
  const [tForm, setTForm] = useState({ title: "", due: "", note: "", score: "" });
  const [xForm, setXForm] = useState({ title: "", date: todayISO(), score: "", max: "100", note: "" });
  const [editProgressId, setEditProgressId] = useState("");
  const [editExamId, setEditExamId] = useState("");
  const [profileForm, setProfileForm] = useState({ name: "", phone: "", email: "", program: "", notes: "", status: "approved", gender: "", ageGroup: "adult", supervisor: "", studyLevel: "", evalLevel: "", evalSummary: "", password: "", active: true });
  const [newStudent, setNewStudent] = useState({ name: "", gender: "male", ageGroup: "adult", phone: "", email: "", program: "", supervisor: "", studyLevel: "", notes: "", password: "", active: true });
  const [showCert, setShowCert] = useState(false);
  const [cForm, setCForm] = useState(null);

  const supervisorsFor = useMemo(() => {
    const g = (profileForm.gender || student?.gender || "").trim();
    return (supervisors || []).filter((s) => s.name && s.active !== false && (!g || !s.gender || s.gender === g));
  }, [supervisors, profileForm.gender, student]);

  useEffect(() => {
    if (!student) return;
    setProfileForm({
      name: student.name || "",
      phone: student.phone || "",
      email: student.email || "",
      program: student.program || "",
      notes: student.notes || "",
      status: normalizeStudentStatus(student.status),
      gender: student.gender || "",
      ageGroup: student.ageGroup === "child" ? "child" : "adult",
      supervisor: student.supervisor || "",
      studyLevel: normalizeStudyLevel(student.studyLevel),
      evalLevel: student.evalLevel || "",
      evalSummary: student.evalSummary || student.evaluation || "",
      password: "",
      active: isAccountActive(student),
    });
    setEditProgressId("");
    setEditExamId("");
  }, [student]);

  function onAvatar(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) { toast("الصورة كبيرة، اختر صورة أصغر من 1.5MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { Store.setAvatar(selId, reader.result); setAvatarV((v) => v + 1); toast("تم حفظ الصورة"); };
    reader.readAsDataURL(file);
  }

  async function saveProfile(e) {
    e.preventDefault();
    if (!student || !canEditProfile) return;
    const patch = {
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
      program: profileForm.program.trim(),
      notes: profileForm.notes.trim(),
      status: normalizeStudentStatus(profileForm.status),
      ageGroup: profileForm.ageGroup === "child" ? "child" : "adult",
      studyLevel: normalizeStudyLevel(profileForm.studyLevel),
      evalLevel: (profileForm.evalLevel || "").trim(),
      evalSummary: (profileForm.evalSummary || "").trim(),
      evaluation: (profileForm.evalSummary || "").trim(),
      active: profileForm.active !== false,
    };
    if (mayAssign) {
      patch.gender = profileForm.gender || student.gender || "";
      patch.supervisor = (profileForm.supervisor || "").trim();
    }
    if (normalizeStudentStatus(patch.status) === "approved" && mayAssign && !(patch.supervisor || student.supervisor || "").trim()) {
      toast("عيّن معلّمًا قبل اعتماد الطالب حتى يُربط بالجدول ولوحة المعلّم");
      return;
    }
    if (canChangePassword && profileForm.password) {
      const pwdErr = validatePassword(profileForm.password);
      if (pwdErr) { toast(pwdErr); return; }
      patch.password = profileForm.password;
    }
    if (!patch.name) { toast("الاسم مطلوب"); return; }
    const conflict = await checkContactConflictMessage(patch.email, patch.phone, { excludeId: student.id });
    if (conflict) { toast(conflict); return; }
    persistLocal(
      () => Store.updateRegistration(student.id, patch),
      () => apiPatch("registrations", student.id, patch)
    );
    reloadStudents?.();
    toast("تم تحديث ملف الطالب");
  }

  async function createStudent(e) {
    e.preventDefault();
    if (!mayCreate) return;
    const name = newStudent.name.trim();
    if (!name) { toast("اكتب اسم الطالب"); return; }
    if (!newStudent.program) { toast("اختر البرنامج"); return; }
    const pwdErr = validatePassword(newStudent.password);
    if (pwdErr) { toast(pwdErr); return; }
    const phone = newStudent.phone.trim();
    const email = newStudent.email.trim();
    const teacher = (newStudent.supervisor || "").trim();
    if (!teacher) { toast("عيّن معلّمًا لربط الطالب واعتماده مباشرة"); return; }
    const conflict = await checkContactConflictMessage(email, phone);
    if (conflict) { toast(conflict); return; }
    const entry = {
      id: "r" + Date.now(),
      date: new Date().toISOString(),
      name,
      gender: newStudent.gender || "male",
      ageGroup: newStudent.ageGroup === "child" ? "child" : "adult",
      phone,
      email,
      program: newStudent.program,
      supervisor: teacher,
      studyLevel: normalizeStudyLevel(newStudent.studyLevel),
      notes: newStudent.notes.trim(),
      status: "approved",
      password: newStudent.password,
      active: newStudent.active !== false,
    };
    persistLocal(
      () => Store.addRegistration(entry),
      () => apiAdd("registrations", entry)
    );
    reloadStudents?.();
    setSelId(entry.id);
    setNewStudent({ name: "", gender: "male", ageGroup: "adult", phone: "", email: "", program: "", supervisor: "", studyLevel: "", notes: "", password: "", active: true });
    toast("تمت إضافة الطالب وربطه بالمعلّم والجدول");
  }

  function toggleStudentActive() {
    if (!student || !canEditProfile) return;
    const next = !isAccountActive(student);
    persistLocal(
      () => Store.updateRegistration(student.id, { active: next }),
      () => apiPatch("registrations", student.id, { active: next })
    );
    setProfileForm((f) => ({ ...f, active: next }));
    reloadStudents?.();
    toast(next ? "تم تفعيل حساب الطالب — يمكنه الدخول" : "تم تجميد حساب الطالب — لن يتمكن من الدخول");
  }

  /* ---- progress ---- */
  function addProgress(e) {
    e.preventDefault();
    if (!mayProgress) { toast("ليست لديك صلاحية تسجيل الإنجاز"); return; }
    if (!pForm.title.trim()) return;
    const score = parseScore100(pForm.score);
    const entry = {
      studentId: selId, date: pForm.date || todayISO(),
      title: pForm.title.trim(), juz: pForm.juz === "" ? "" : Number(pForm.juz),
      note: pForm.note.trim(), supervisor: student?.supervisor || "",
      score: score === "" ? "" : score,
    };
    if (editProgressId) {
      persistLocal(
        () => Store.updateProgress(editProgressId, entry),
        () => apiPatch("progress", editProgressId, entry)
      );
      toast("تم تحديث الإنجاز");
      setEditProgressId("");
    } else {
      persistLocal(
        () => Store.addProgress(entry),
        () => apiAdd("progress", entry)
      );
      toast("تم تسجيل الإنجاز");
    }
    reloadProgress();
    setPForm({ date: todayISO(), title: "", juz: "", note: "", score: "" });
  }
  function startEditProgress(p) {
    setEditProgressId(p.id);
    setPForm({
      date: (p.date || todayISO()).slice(0, 10),
      title: p.title || "",
      juz: p.juz === "" || p.juz == null ? "" : String(p.juz),
      note: p.note || "",
      score: p.score === "" || p.score == null ? "" : String(p.score),
    });
  }
  function removeProgress(id) {
    if (!mayProgress) return;
    persistLocal(
      () => Store.removeProgress(id),
      () => apiRemove("progress", id)
    );
    reloadProgress();
    if (editProgressId === id) {
      setEditProgressId("");
      setPForm({ date: todayISO(), title: "", juz: "", note: "", score: "" });
    }
  }
  function saveProgressScore(p, score) {
    if (!mayProgress) return;
    persistLocal(
      () => Store.updateProgress(p.id, { score: score === "" ? "" : score }),
      () => apiPatch("progress", p.id, { score: score === "" ? "" : score })
    );
    reloadProgress();
    toast(score === "" ? "أُزيلت درجة الإنجاز" : "تم حفظ درجة الإنجاز: " + score + "/100");
  }

  /* ---- tasks ---- */
  function addTask(e) {
    e.preventDefault();
    if (!mayProgress) { toast("ليست لديك صلاحية إضافة واجبات"); return; }
    if (!tForm.title.trim()) return;
    const score = parseScore100(tForm.score);
    const entry = {
      studentId: selId,
      title: tForm.title.trim(),
      due: tForm.due,
      done: false,
      note: tForm.note.trim(),
      score: score === "" ? "" : score,
    };
    persistLocal(
      () => Store.addTask(entry),
      () => apiAdd("tasks", entry)
    );
    reloadTasks();
    toast("تمت إضافة الواجب");
    setTForm({ title: "", due: "", note: "", score: "" });
  }
  function toggleTask(t) {
    if (!mayProgress) return;
    const done = !t.done;
    persistLocal(
      () => Store.updateTask(t.id, { done }),
      () => apiPatch("tasks", t.id, { done })
    );
    reloadTasks();
  }
  function removeTask(id) {
    if (!mayProgress) return;
    persistLocal(
      () => Store.removeTask(id),
      () => apiRemove("tasks", id)
    );
    reloadTasks();
  }
  function saveTaskScore(t, score) {
    if (!mayProgress) return;
    persistLocal(
      () => Store.updateTask(t.id, { score: score === "" ? "" : score }),
      () => apiPatch("tasks", t.id, { score: score === "" ? "" : score })
    );
    reloadTasks();
    toast(score === "" ? "أُزيلت درجة الواجب" : "تم حفظ درجة الواجب: " + score + "/100");
  }

  /* ---- exams ---- */
  function addExam(e) {
    e.preventDefault();
    if (!mayProgress) { toast("ليست لديك صلاحية إضافة اختبارات"); return; }
    if (!xForm.title.trim()) return;
    const entry = {
      studentId: selId, title: xForm.title.trim(), date: xForm.date,
      score: xForm.score === "" ? "" : Number(xForm.score),
      max: xForm.max === "" ? 100 : Number(xForm.max), note: xForm.note.trim(),
    };
    if (editExamId) {
      persistLocal(
        () => Store.updateExam(editExamId, entry),
        () => apiPatch("exams", editExamId, entry)
      );
      toast("تم تحديث الاختبار");
      setEditExamId("");
    } else {
      persistLocal(
        () => Store.addExam(entry),
        () => apiAdd("exams", entry)
      );
      toast("تم تسجيل الاختبار");
    }
    reloadExams();
    setXForm({ title: "", date: todayISO(), score: "", max: "100", note: "" });
  }
  function startEditExam(x) {
    setEditExamId(x.id);
    setXForm({
      title: x.title || "",
      date: (x.date || todayISO()).slice(0, 10),
      score: x.score === "" || x.score == null ? "" : String(x.score),
      max: x.max == null ? "100" : String(x.max),
      note: x.note || "",
    });
  }
  function removeExam(id) {
    if (!mayProgress) return;
    persistLocal(
      () => Store.removeExam(id),
      () => apiRemove("exams", id)
    );
    reloadExams();
    if (editExamId === id) {
      setEditExamId("");
      setXForm({ title: "", date: todayISO(), score: "", max: "100", note: "" });
    }
  }

  function removeMuhaffizScore(id) {
    if (!mayGrades) { toast("ليست لديك صلاحية حذف علامات الحفظ الذاتي"); return; }
    persistLocal(
      () => Store.removeMuhaffizScore(id),
      () => apiRemove("muhaffizScores", id)
    );
    reloadMuhaffizScores?.();
    toast("حُذفت جلسة الحفظ الذاتي");
  }

  function openCertForm() {
    if (!student) return;
    if (!mayCert) { toast("ليست لديك صلاحية إصدار الشهادات"); return; }
    const h = hijriNow(), g = gregNow();
    setCForm({
      ...certDefaults(),
      name: student.name || "",
      studentNo: student.studentNo || "",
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
    if (!cForm || !mayCert) return;
    issueCertificate(buildCertOpts(cForm));
    const certEntry = { ...cForm, studentId: selId };
    persistLocal(
      () => Store.addCertificate(certEntry),
      () => apiAdd("certificates", certEntry)
    );
    toast("تم إصدار الشهادة وحفظها في «الشهادات الصادرة»");
    setShowCert(false);
  }

  const avatar = useMemo(() => (selId ? Store.getAvatar(selId) : ""), [selId, avatarV]);
  const studentsReport = useMemo(() => buildStudentsAccountsReport(students), [students]);

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div><h2>{panelTitle}</h2><p className="muted">{panelSubtitle}</p></div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
            <ExportBar
              title={panelTitle || "قائمة الطلاب"}
              filename={studentsReport.filename}
              headers={studentsReport.headers}
              rows={studentsReport.rows}
              stats={studentsReport.stats}
              toast={toast}
            />
            <div className="field" style={{ minWidth: 240, margin: 0 }}>
              <label htmlFor="stuSel">الطالب</label>
              <select id="stuSel" value={selId} onChange={(e) => setSelId(e.target.value)}>
                <option value="">— اختر طالبًا —</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentNo ? `${s.studentNo} · ` : ""}{s.name} — {s.program}
                    {isStudentPending(s) ? " (بانتظار الموافقة)" : ""}
                    {!isAccountActive(s) ? " (مجمّد)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <p className="muted" style={{ margin: "0 0 10px" }}>اضغط العين بجانب الاسم لفتح الملف مباشرة.</p>
        <div className="admin-table-wrap">
          <table className="admin-table admin-table--teachers">
            <thead>
              <tr>
                <th>الصورة</th>
                <th>رقم الطالب</th>
                <th>الاسم</th>
                <th>البرنامج</th>
                <th>المعلّم</th>
                <th>الحالة</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {!students.length ? (
                <tr><td colSpan="7" className="schedule__empty">لا يوجد طلاب في هذه القائمة.</td></tr>
              ) : students.map((s) => {
                const av = Store.getAvatar(s.id);
                const open = selId === s.id;
                return (
                  <tr key={s.id} className={open ? "is-selected" : ""}>
                    <td>
                      <div className="avatar-cell">
                        {av ? <img className="avatar-cell__img" src={av} alt={s.name} /> : <span className="avatar-cell__img" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", background: "var(--panel)" }}>{(s.name || "؟").charAt(0)}</span>}
                      </div>
                    </td>
                    <td><b>{s.studentNo || "—"}</b></td>
                    <td>
                      <NameWithView
                        name={s.name}
                        title={`عرض ملف ${s.name}`}
                        onView={() => openFile(s)}
                        open={open}
                      />
                    </td>
                    <td className="tch-td-clip">{s.program || "—"}</td>
                    <td>
                      <NameWithView
                        name={s.supervisor || "—"}
                        title={s.supervisor ? `عرض ملف المعلّم ${s.supervisor}` : ""}
                        onView={s.supervisor && onOpenTeacher ? () => onOpenTeacher(s.supervisor) : undefined}
                      />
                    </td>
                    <td>
                      <span className={"status-pill " + (isAccountActive(s) ? "status-done" : "status-new")}>
                        {accountActiveLabel(s)}
                      </span>
                    </td>
                    <td>
                      <ViewFileBtn title={`عرض ملف ${s.name}`} onClick={() => openFile(s)} open={open} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {pendingRequests.length > 0 && (
        <div className="admin-card" style={{ borderColor: "var(--gold, #c9a227)" }}>
          <div className="admin-head-row">
            <div>
              <h2>طلبات بانتظار الموافقة ({pendingRequests.length})</h2>
              <p className="muted">سجّل الطالب نفسه من الموقع. عيّن معلّمًا ثم وافق من صفحة طلبات الطلاب ليظهر ملفه كاملًا ويُربط بالجدول.</p>
            </div>
            {onOpenRequests && (
              <button type="button" className="btn btn--gold btn--sm" onClick={onOpenRequests}>فتح طلبات الطلاب</button>
            )}
          </div>
          <ul style={{ margin: "8px 0 0", paddingInlineStart: "1.2rem" }}>
            {pendingRequests.map((r) => (
              <li key={r.id} style={{ marginBottom: 6, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong>{r.name}</strong>
                <ViewFileBtn title={`عرض ملف ${r.name}`} onClick={() => openFile(r)} />
                {r.program ? ` — ${r.program}` : ""}
                {r.email ? ` · ${r.email}` : ""}
                {r.phone ? ` · ${r.phone}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {mayCreate && (
        <div className="admin-card">
          <h2>إضافة طالب جديد</h2>
          <p className="muted">ينشئ المشرف العام ملف طالب معتمدًا مباشرة بعد تعيين معلّم لربطه بالجدول.</p>
          <form className="admin-form" onSubmit={createStudent}>
            <div className="field"><label>الاسم</label><input type="text" value={newStudent.name} onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })} required /></div>
            <div className="field"><label>الجنس</label>
              <select value={newStudent.gender} onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value, supervisor: "" })}>
                <option value="male">ذكر</option>
                <option value="female">أنثى</option>
              </select>
            </div>
            <div className="field"><label>الفئة العمرية</label>
              <select value={newStudent.ageGroup} onChange={(e) => setNewStudent({ ...newStudent, ageGroup: e.target.value })}>
                <option value="adult">بالغ (15 سنة فأكثر)</option>
                <option value="child">طفل (أقل من 15 سنة)</option>
              </select>
            </div>
            <div className="field"><label>الهاتف</label><input type="tel" value={newStudent.phone} onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })} /></div>
            <div className="field"><label>البريد</label><input type="email" value={newStudent.email} onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })} /></div>
            <div className="field"><label>كلمة المرور ({MIN_PASSWORD_LEN}+)</label><input type="password" value={newStudent.password} onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })} required autoComplete="new-password" placeholder="للدخول لاحقًا" /></div>
            <div className="field"><label>البرنامج</label>
              <select value={newStudent.program} onChange={(e) => setNewStudent({ ...newStudent, program: e.target.value })} required>
                <option value="">— اختر —</option>
                {(Store.PROGRAMS || []).map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field"><label>المستوى (اختياري)</label>
              <select value={newStudent.studyLevel || ""} onChange={(e) => setNewStudent({ ...newStudent, studyLevel: e.target.value })}>
                <option value="">— بدون تحديد —</option>
                {STUDENT_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.ar}</option>)}
              </select>
            </div>
            <div className="field"><label>المعلّم</label>
              <select value={newStudent.supervisor} onChange={(e) => setNewStudent({ ...newStudent, supervisor: e.target.value })} required>
                <option value="">— اختر معلّمًا —</option>
                {(supervisors || []).filter((s) => s.active !== false && (!newStudent.gender || !s.gender || s.gender === newStudent.gender)).map((s) => (
                  <option key={s.id || s.name} value={s.name}>{s.name}{s.role ? ` — ${s.role}` : ""}</option>
                ))}
              </select>
            </div>
            <div className="field field--full">
              <label className="consent" style={{ margin: 0 }}>
                <input
                  type="checkbox"
                  checked={newStudent.active !== false}
                  onChange={(e) => setNewStudent({ ...newStudent, active: e.target.checked })}
                />
                <span>حساب مفعّل (يمكنه تسجيل الدخول)</span>
              </label>
            </div>
            <div className="field field--full"><label>ملاحظات</label><textarea rows={2} value={newStudent.notes} onChange={(e) => setNewStudent({ ...newStudent, notes: e.target.value })} /></div>
            <button type="submit" className="btn btn--gold btn--sm">إضافة الطالب</button>
          </form>
        </div>
      )}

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
      {showGradesCohort && students.length > 0 && (
        <CohortMuhaffizOverview students={students} scores={muhaffizScores || []} />
      )}

      {!student ? (
        <div className="admin-card"><p className="schedule__empty">لا يوجد طالب محدد. اختر طالبًا من القائمة بالأعلى.</p></div>
      ) : (
        <>
          {/* ---- profile header ---- */}
          <div className="admin-card" id="student-file">
            <div className="stu-head">
              <div className="stu-avatar">
                {avatar ? <img src={avatar} alt={student.name} /> : <span>{(student.name || "؟").trim().charAt(0)}</span>}
                <label className="stu-avatar__edit" title="تغيير الصورة">
                  📷<input type="file" accept="image/*" hidden onChange={onAvatar} />
                </label>
              </div>
              <div className="stu-head__info">
                <h2>
                  {student.name}{" "}
                  <span className={"status-pill " + (isAccountActive(student) ? "status-done" : "status-new")}>
                    {accountActiveLabel(student)}
                  </span>
                </h2>
                <p className="stu-no">
                  رقم الطالب: <b>{student.studentNo || "—"}</b>
                  {!student.studentNo && <span className="muted"> (يُمنح تلقائيًا عند قبول الطالب)</span>}
                </p>
                <p className="muted">
                  {student.program || "—"}
                  {studyLevelLabel(student.studyLevel) ? ` · ${studyLevelLabel(student.studyLevel)}` : ""}
                  {" · المعلّم: "}
                  {student.supervisor ? (
                    <NameWithView
                      name={student.supervisor}
                      title={`عرض ملف المعلّم ${student.supervisor}`}
                      onView={onOpenTeacher ? () => onOpenTeacher(student.supervisor) : undefined}
                    />
                  ) : "—"}
                </p>
                {(student.evalLevel || student.evalSummary) && (
                  <p className="muted">
                    التقييم: {student.evalLevel || "—"}
                    {student.evalSummary ? ` — ${student.evalSummary}` : ""}
                  </p>
                )}
                <div className="stu-progress">
                  <div className="stu-progress__bar"><span style={{ width: percent + "%" }} /></div>
                  <b>{fmtPct(percent)}</b>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
                {canEditProfile && (
                  <button
                    type="button"
                    className={"btn btn--sm " + (isAccountActive(student) ? "btn--danger" : "btn--gold")}
                    onClick={toggleStudentActive}
                  >
                    {isAccountActive(student) ? "تجميد الحساب" : "تفعيل الحساب"}
                  </button>
                )}
                {mayCert && (
                  <button className="btn btn--gold btn--sm" onClick={openCertForm}>🏅 إصدار شهادة</button>
                )}
              </div>
            </div>
          </div>

          {canEditProfile && (
            <div className="admin-card">
              <h2>تعديل بيانات الطالب</h2>
              <p className="muted">حدّث بيانات التواصل والبرنامج والملاحظات والتقييم العام.</p>
              <form className="admin-form" onSubmit={saveProfile}>
                <div className="field"><label>الاسم</label><input type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} required /></div>
                {mayAssign && (
                  <div className="field"><label>الجنس</label>
                    <select value={profileForm.gender} onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}>
                      <option value="">—</option>
                      <option value="male">ذكر</option>
                      <option value="female">أنثى</option>
                    </select>
                  </div>
                )}
                <div className="field"><label>الهاتف</label><input type="tel" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} /></div>
                <div className="field"><label>البريد</label><input type="email" value={profileForm.email} onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })} /></div>
                {canChangePassword && (
                  <div className="field"><label>كلمة مرور جديدة (اختياري)</label><input type="password" value={profileForm.password || ""} onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })} placeholder="اتركه فارغًا للإبقاء" autoComplete="new-password" /></div>
                )}
                <div className="field">
                  <label>البرنامج</label>
                  <select value={profileForm.program} onChange={(e) => setProfileForm({ ...profileForm, program: e.target.value })}>
                    <option value="">— اختر —</option>
                    {(Store.PROGRAMS || []).map((p) => <option key={p} value={p}>{p}</option>)}
                    {profileForm.program && !(Store.PROGRAMS || []).includes(profileForm.program) && (
                      <option value={profileForm.program}>{profileForm.program}</option>
                    )}
                  </select>
                </div>
                <div className="field">
                  <label>الفئة العمرية</label>
                  <select value={profileForm.ageGroup || "adult"} onChange={(e) => setProfileForm({ ...profileForm, ageGroup: e.target.value })}>
                    <option value="adult">بالغ (15 سنة فأكثر)</option>
                    <option value="child">طفل (أقل من 15 سنة)</option>
                  </select>
                </div>
                <div className="field">
                  <label>المستوى الدراسي (اختياري)</label>
                  <select value={profileForm.studyLevel || ""} onChange={(e) => setProfileForm({ ...profileForm, studyLevel: e.target.value })}>
                    <option value="">— بدون تحديد —</option>
                    {STUDENT_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.ar}</option>)}
                  </select>
                </div>
                {mayAssign && (
                  <div className="field">
                    <label>المعلّم المعيّن</label>
                    <select value={profileForm.supervisor} onChange={(e) => setProfileForm({ ...profileForm, supervisor: e.target.value })}>
                      <option value="">— بدون معلّم —</option>
                      {supervisorsFor.map((s) => (
                        <option key={s.id || s.name} value={s.name}>{s.name}{s.role ? ` — ${s.role}` : ""}</option>
                      ))}
                      {profileForm.supervisor && !supervisorsFor.some((s) => s.name === profileForm.supervisor) && (
                        <option value={profileForm.supervisor}>{profileForm.supervisor}</option>
                      )}
                    </select>
                  </div>
                )}
                <div className="field">
                  <label>حالة الاعتماد</label>
                  <select value={profileForm.status} onChange={(e) => setProfileForm({ ...profileForm, status: e.target.value })}>
                    <option value="approved">معتمد</option>
                    <option value="pending">بانتظار الموافقة</option>
                    <option value="rejected">مرفوض</option>
                  </select>
                </div>
                <div className="field field--full">
                  <label className="consent" style={{ margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={profileForm.active !== false}
                      onChange={(e) => setProfileForm({ ...profileForm, active: e.target.checked })}
                    />
                    <span>حساب مفعّل (إلغاء التحديد = تجميد الحساب ومنع تسجيل الدخول)</span>
                  </label>
                </div>
                <div className="field">
                  <label>مستوى التقييم</label>
                  <select value={profileForm.evalLevel} onChange={(e) => setProfileForm({ ...profileForm, evalLevel: e.target.value })}>
                    <option value="">— بدون —</option>
                    {["ممتاز", "جيد جدًا", "جيد", "مقبول", "يحتاج متابعة"].map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>
                <div className="field field--full"><label>ملاحظات الملف</label><textarea rows={2} value={profileForm.notes} onChange={(e) => setProfileForm({ ...profileForm, notes: e.target.value })} /></div>
                <div className="field field--full"><label>ملخص التقييم</label><textarea rows={2} value={profileForm.evalSummary} onChange={(e) => setProfileForm({ ...profileForm, evalSummary: e.target.value })} placeholder="ملاحظات تقييمية عامة…" /></div>
                <button type="submit" className="btn btn--gold btn--sm">حفظ بيانات الطالب</button>
              </form>
            </div>
          )}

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
              isAdmin={mayGrades}
              readOnly={!mayGrades}
            />
          </div>

          <ActivityScoresPanel
            tasks={myTasks}
            progress={myProgress}
            exams={myExams}
            readOnly={!mayProgress}
            onTaskScore={mayProgress ? saveTaskScore : undefined}
            onProgressScore={mayProgress ? saveProgressScore : undefined}
          />

          <MuhaffizScoresPanel
            student={student}
            scores={muhaffizScores || []}
            readOnly={!mayGrades}
            onRemove={mayGrades ? removeMuhaffizScore : undefined}
          />

          {/* ---- progress ---- */}
          <div className="admin-card">
            <h2>جدول الإنجاز</h2>
            <p className="muted">سجّل ما أنجزه الطالب بعد كل لقاء (يُحتسب عدد الأجزاء في نسبة الإنجاز تلقائيًا). يمكنك منح درجة من 100 لكل إنجاز.</p>
            {mayProgress ? (
            <form className="admin-form" onSubmit={addProgress}>
              <div className="field"><label>التاريخ</label><input type="date" value={pForm.date} onChange={(e) => setPForm({ ...pForm, date: e.target.value })} /></div>
              <div className="field"><label>عدد الأجزاء المنجزة (اختياري)</label><input type="number" min="0" max="30" step="0.25" placeholder="مثال: 1" value={pForm.juz} onChange={(e) => setPForm({ ...pForm, juz: e.target.value })} /></div>
              <div className="field"><label>الدرجة /100 (اختياري)</label><input type="number" min="0" max="100" step="1" placeholder="مثال: 90" value={pForm.score} onChange={(e) => setPForm({ ...pForm, score: e.target.value })} /></div>
              <div className="field field--full"><label>ما الذي أُنجز؟</label><input type="text" placeholder="مثال: تسميع الجزء الأول / سورة البقرة" value={pForm.title} onChange={(e) => setPForm({ ...pForm, title: e.target.value })} required /></div>
              <div className="field field--full"><label>ملاحظة المعلّم (اختياري)</label><input type="text" placeholder="ملاحظة عن الأداء" value={pForm.note} onChange={(e) => setPForm({ ...pForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">{editProgressId ? "تحديث الإنجاز" : "إضافة إنجاز"}</button>
              {editProgressId && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => {
                  setEditProgressId("");
                  setPForm({ date: todayISO(), title: "", juz: "", note: "", score: "" });
                }}>إلغاء</button>
              )}
            </form>
            ) : (
              <p className="muted">عرض فقط — ليست لديك صلاحية تسجيل الإنجاز.</p>
            )}
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>التاريخ</th><th>الإنجاز</th><th>الأجزاء</th><th>الدرجة</th><th>ملاحظة</th>{mayProgress ? <th></th> : null}</tr></thead>
                <tbody>
                  {!myProgress.length ? (
                    <tr><td colSpan={mayProgress ? 6 : 5} className="schedule__empty">لا توجد إنجازات بعد.</td></tr>
                  ) : myProgress.map((p) => (
                    <tr key={p.id}>
                      <td>{fmtD(p.date)}</td>
                      <td>{p.title}</td>
                      <td>{p.juz || "—"}</td>
                      <td>{fmtScore(p.score, 100)}</td>
                      <td>{p.note || "—"}</td>
                      {mayProgress && (
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEditProgress(p)}>تعديل</button>{" "}
                          <button className="icon-btn" title="حذف" onClick={() => removeProgress(p.id)}>✕</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---- tasks ---- */}
          <TaskDueReminders
            tasks={myTasks}
            students={student ? [student] : []}
            variant="teacher"
          />
          <div className="admin-card">
            <h2>المهام والواجبات</h2>
            {mayProgress ? (
            <form className="admin-form" onSubmit={addTask}>
              <div className="field field--full"><label>عنوان الواجب</label><input type="text" placeholder="مثال: مراجعة الجزء الأول" value={tForm.title} onChange={(e) => setTForm({ ...tForm, title: e.target.value })} required /></div>
              <div className="field"><label>موعد التسليم</label><input type="date" value={tForm.due} onChange={(e) => setTForm({ ...tForm, due: e.target.value })} /></div>
              <div className="field"><label>الدرجة /100 (اختياري)</label><input type="number" min="0" max="100" step="1" placeholder="مثال: 85" value={tForm.score} onChange={(e) => setTForm({ ...tForm, score: e.target.value })} /></div>
              <div className="field"><label>ملاحظة (اختياري)</label><input type="text" value={tForm.note} onChange={(e) => setTForm({ ...tForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">إضافة واجب</button>
            </form>
            ) : (
              <p className="muted">عرض فقط — ليست لديك صلاحية إدارة الواجبات.</p>
            )}
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>الحالة</th><th>الواجب</th><th>التسليم</th><th>الدرجة</th><th>إجابة الطالب</th><th>ملاحظة</th>{mayProgress ? <th></th> : null}</tr></thead>
                <tbody>
                  {!myTasks.length ? (
                    <tr><td colSpan={mayProgress ? 7 : 6} className="schedule__empty">لا توجد واجبات.</td></tr>
                  ) : myTasks.map((t) => {
                    const tone = taskReminderTone(t);
                    return (
                    <tr key={t.id} className={tone === "today" ? "is-due-today" : tone === "overdue" ? "is-overdue" : ""}>
                      <td>
                        <span
                          className={"status-pill " + (t.done ? "status-done" : t.submission ? "status-contacted" : "status-new")}
                          style={{ cursor: mayProgress ? "pointer" : "default" }}
                          onClick={() => mayProgress && toggleTask(t)}
                          title={mayProgress ? "اضغط لتبديل حالة الإنجاز" : ""}
                        >
                          {t.done ? "منجز" : t.submission ? "بانتظار المراجعة" : "قيد التنفيذ"}
                        </span>
                        {tone === "today" ? <span className="status-pill status-new" style={{ marginInlineStart: 6 }}>اليوم</span> : null}
                        {tone === "overdue" ? <span className="status-pill status-late" style={{ marginInlineStart: 6 }}>متأخر</span> : null}
                      </td>
                      <td>{t.title}</td>
                      <td>{fmtD(t.due)}</td>
                      <td>{fmtScore(t.score, 100)}</td>
                      <td>{t.submission ? <div className="task-sub-cell"><p>{t.submission}</p>{t.submittedAt && <span className="muted">{fmtDT(t.submittedAt)}</span>}</div> : <span className="muted">—</span>}</td>
                      <td>{t.note || "—"}</td>
                      {mayProgress && <td><button className="icon-btn" title="حذف" onClick={() => removeTask(t.id)}>✕</button></td>}
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ---- exams ---- */}
          <div className="admin-card">
            <h2>الاختبارات</h2>
            {mayProgress ? (
            <form className="admin-form" onSubmit={addExam}>
              <div className="field field--full"><label>عنوان الاختبار</label><input type="text" placeholder="مثال: اختبار الجزء الأول" value={xForm.title} onChange={(e) => setXForm({ ...xForm, title: e.target.value })} required /></div>
              <div className="field"><label>التاريخ</label><input type="date" value={xForm.date} onChange={(e) => setXForm({ ...xForm, date: e.target.value })} /></div>
              <div className="field"><label>الدرجة</label><input type="number" min="0" placeholder="مثال: 95" value={xForm.score} onChange={(e) => setXForm({ ...xForm, score: e.target.value })} /></div>
              <div className="field"><label>من</label><input type="number" min="1" value={xForm.max} onChange={(e) => setXForm({ ...xForm, max: e.target.value })} /></div>
              <div className="field field--full"><label>ملاحظة (اختياري)</label><input type="text" value={xForm.note} onChange={(e) => setXForm({ ...xForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">{editExamId ? "تحديث الاختبار" : "إضافة اختبار"}</button>
              {editExamId && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => {
                  setEditExamId("");
                  setXForm({ title: "", date: todayISO(), score: "", max: "100", note: "" });
                }}>إلغاء</button>
              )}
            </form>
            ) : (
              <p className="muted">عرض فقط — ليست لديك صلاحية إدارة الاختبارات.</p>
            )}
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th><th>ملاحظة</th>{mayProgress ? <th></th> : null}</tr></thead>
                <tbody>
                  {!myExams.length ? (
                    <tr><td colSpan={mayProgress ? 5 : 4} className="schedule__empty">لا توجد اختبارات.</td></tr>
                  ) : myExams.map((x) => (
                    <tr key={x.id}>
                      <td>{fmtD(x.date)}</td>
                      <td>{x.title}</td>
                      <td>{fmtScore(x.score, x.max || 100)}</td>
                      <td>{x.note || "—"}</td>
                      {mayProgress && (
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEditExam(x)}>تعديل</button>{" "}
                          <button className="icon-btn" title="حذف" onClick={() => removeExam(x.id)}>✕</button>
                        </td>
                      )}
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
