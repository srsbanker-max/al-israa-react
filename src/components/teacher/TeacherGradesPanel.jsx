import { useEffect, useMemo, useState } from "react";
import Store from "../../lib/store.js";
import { persistLocal, apiAdd, apiPatch, apiRemove } from "../../lib/persist.js";
import { fmtScore } from "../../lib/format.js";
import SubjectGradesSection, { CohortGradesOverview } from "../SubjectGradesSection.jsx";
import { averageSubjectScore, buildStudentSubjectRows } from "../../lib/subjects.js";
import { STUDENT_LEVELS, normalizeStudyLevel, studyLevelLabel } from "../../lib/programs.js";
import ViewFileBtn, { NameWithView } from "../ViewFileBtn.jsx";
import MuhaffizScoresPanel, { CohortMuhaffizOverview } from "../MuhaffizScoresPanel.jsx";

const todayISO = () => new Date().toISOString().slice(0, 10);
function fmtD(d) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" }); }
  catch (e) { return d; }
}

const EVAL_LEVELS = ["ممتاز", "جيد جدًا", "جيد", "مقبول", "يحتاج متابعة"];

/**
 * شاشة التقييمات والدرجات للمعلّم — طلابُه فقط.
 */
export default function TeacherGradesPanel({
  students,
  exams,
  subjects,
  subjectGrades,
  muhaffizScores = [],
  reloadExams,
  reloadSubjectGrades,
  reloadMuhaffizScores,
  reloadStudents,
  toast,
  editorName,
  onOpenStudent,
}) {
  const [selId, setSelId] = useState(students[0]?.id || "");
  const student = students.find((s) => s.id === selId) || null;
  const myExams = useMemo(() => exams.filter((x) => x.studentId === selId), [exams, selId]);
  const rows = useMemo(
    () => buildStudentSubjectRows(subjects, subjectGrades, selId),
    [subjects, subjectGrades, selId]
  );
  const avg = averageSubjectScore(rows);

  const [xForm, setXForm] = useState({ title: "", date: todayISO(), score: "", max: "100", note: "" });
  const [editExamId, setEditExamId] = useState("");
  const [evalForm, setEvalForm] = useState({ studyLevel: "", level: "", summary: "" });

  useEffect(() => {
    if (!student) return;
    setEvalForm({
      studyLevel: normalizeStudyLevel(student.studyLevel),
      level: student.evalLevel || "",
      summary: student.evalSummary || student.evaluation || "",
    });
    setEditExamId("");
  }, [student]);

  function saveEvaluation(e) {
    e.preventDefault();
    if (!student) return;
    const patch = {
      studyLevel: normalizeStudyLevel(evalForm.studyLevel),
      evalLevel: (evalForm.level || "").trim(),
      evalSummary: (evalForm.summary || "").trim(),
      evaluation: (evalForm.summary || "").trim(),
      evalUpdatedAt: new Date().toISOString(),
      evalUpdatedBy: editorName || "",
    };
    persistLocal(
      () => Store.updateRegistration(student.id, patch),
      () => apiPatch("registrations", student.id, patch)
    );
    reloadStudents?.();
    toast("تم حفظ التقييم");
  }

  function addExam(e) {
    e.preventDefault();
    if (!selId || !xForm.title.trim()) return;
    const entry = {
      studentId: selId,
      title: xForm.title.trim(),
      date: xForm.date,
      score: xForm.score === "" ? "" : Number(xForm.score),
      max: xForm.max === "" ? 100 : Number(xForm.max),
      note: xForm.note.trim(),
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
    persistLocal(
      () => Store.removeMuhaffizScore(id),
      () => apiRemove("muhaffizScores", id)
    );
    reloadMuhaffizScores?.();
    toast("حُذفت جلسة الحفظ الذاتي");
  }

  if (!students.length) {
    return (
      <section className="admin-panel active">
        <div className="admin-card">
          <p className="schedule__empty">لا يوجد طلاب معيّنون لك بعد لتسجيل درجاتهم وتقييماتهم.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="admin-panel active">
      <div className="admin-card">
        <div className="admin-head-row">
          <div>
            <h2>التقييمات والدرجات</h2>
            <p className="muted">درجات المواد والاختبارات والتقييم الشامل لطلابك فقط.</p>
          </div>
          <div className="field" style={{ minWidth: 240, margin: 0 }}>
            <label htmlFor="tgSel">الطالب</label>
            <select id="tgSel" value={selId} onChange={(e) => setSelId(e.target.value)}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} — {s.program || "بدون برنامج"}</option>
              ))}
            </select>
          </div>
        </div>
        {students.length > 0 && (
          <div className="tch-chips" style={{ marginTop: 12 }}>
            {students.map((s) => (
              <span key={s.id} className="name-with-view">
                <button
                  type="button"
                  className={"tch-chip" + (selId === s.id ? " tch-chip--on" : "")}
                  onClick={() => setSelId(s.id)}
                  style={{ cursor: "pointer", border: selId === s.id ? "1px solid var(--gold-500)" : undefined }}
                >
                  {s.name}
                </button>
                <ViewFileBtn title={`عرض ملف ${s.name}`} onClick={() => (onOpenStudent ? onOpenStudent(s.id) : setSelId(s.id))} open={selId === s.id} />
              </span>
            ))}
          </div>
        )}
      </div>

      <CohortGradesOverview students={students} subjects={subjects} grades={subjectGrades || []} />
      <CohortMuhaffizOverview students={students} scores={muhaffizScores || []} />

      {student && (
        <>
          <div className="admin-card">
            <div className="admin-head-row">
              <div>
                <h2>
                  <NameWithView
                    name={student.name}
                    title={`عرض ملف ${student.name}`}
                    onView={onOpenStudent ? () => onOpenStudent(student.id) : undefined}
                    open
                  />
                </h2>
                <p className="muted">
                  {student.program || "—"}
                  {studyLevelLabel(student.studyLevel) ? ` · ${studyLevelLabel(student.studyLevel)}` : ""}
                  {" · "}{student.phone || "بدون هاتف"}
                </p>
              </div>
              {avg != null && (
                <div className="admin-stat" style={{ margin: 0 }}>
                  <b>{avg}</b><span>متوسط الدرجات</span>
                </div>
              )}
            </div>
          </div>

          <div className="admin-card">
            <h2>التقييم الشامل</h2>
            <p className="muted">المستوى الدراسي (اختياري) ومستوى التقييم العام وملاحظات تظهر في ملف الطالب.</p>
            <form className="admin-form" onSubmit={saveEvaluation}>
              <div className="field">
                <label htmlFor="studyLevel">المستوى الدراسي (اختياري)</label>
                <select id="studyLevel" value={evalForm.studyLevel} onChange={(e) => setEvalForm((f) => ({ ...f, studyLevel: e.target.value }))}>
                  <option value="">— بدون تحديد —</option>
                  {STUDENT_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.ar}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="evalLevel">مستوى التقييم</label>
                <select id="evalLevel" value={evalForm.level} onChange={(e) => setEvalForm((f) => ({ ...f, level: e.target.value }))}>
                  <option value="">— اختر —</option>
                  {EVAL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div className="field field--full">
                <label htmlFor="evalSummary">ملاحظات التقييم</label>
                <textarea
                  id="evalSummary"
                  rows={3}
                  placeholder="ملخص أداء الطالب، نقاط القوة، وما يحتاج متابعة…"
                  value={evalForm.summary}
                  onChange={(e) => setEvalForm((f) => ({ ...f, summary: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn--gold btn--sm">حفظ التقييم</button>
            </form>
          </div>

          <div className="admin-card">
            <h2>درجات المواد والدورات</h2>
            <SubjectGradesSection
              student={student}
              subjects={subjects || []}
              grades={subjectGrades || []}
              reload={reloadSubjectGrades}
              toast={toast}
              editorName={editorName}
              isAdmin={false}
            />
          </div>

          <MuhaffizScoresPanel
            student={student}
            scores={muhaffizScores || []}
            readOnly={false}
            onRemove={removeMuhaffizScore}
          />

          <div className="admin-card">
            <h2>الاختبارات والدرجات</h2>
            <form className="admin-form" onSubmit={addExam}>
              <div className="field field--full">
                <label>عنوان الاختبار</label>
                <input type="text" placeholder="مثال: اختبار الجزء الأول" value={xForm.title} onChange={(e) => setXForm({ ...xForm, title: e.target.value })} required />
              </div>
              <div className="field"><label>التاريخ</label><input type="date" value={xForm.date} onChange={(e) => setXForm({ ...xForm, date: e.target.value })} /></div>
              <div className="field"><label>الدرجة</label><input type="number" min="0" placeholder="95" value={xForm.score} onChange={(e) => setXForm({ ...xForm, score: e.target.value })} /></div>
              <div className="field"><label>من</label><input type="number" min="1" value={xForm.max} onChange={(e) => setXForm({ ...xForm, max: e.target.value })} /></div>
              <div className="field field--full"><label>ملاحظة</label><input type="text" value={xForm.note} onChange={(e) => setXForm({ ...xForm, note: e.target.value })} /></div>
              <button type="submit" className="btn btn--gold btn--sm">{editExamId ? "تحديث الاختبار" : "إضافة اختبار"}</button>
              {editExamId && (
                <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => {
                  setEditExamId("");
                  setXForm({ title: "", date: todayISO(), score: "", max: "100", note: "" });
                }}>إلغاء التعديل</button>
              )}
            </form>
            <div className="admin-table-wrap" style={{ marginTop: 16 }}>
              <table className="admin-table">
                <thead><tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th><th>ملاحظة</th><th></th></tr></thead>
                <tbody>
                  {!myExams.length ? (
                    <tr><td colSpan="5" className="schedule__empty">لا توجد اختبارات لهذا الطالب.</td></tr>
                  ) : myExams.map((x) => (
                    <tr key={x.id}>
                      <td>{fmtD(x.date)}</td>
                      <td>{x.title}</td>
                      <td>{fmtScore(x.score, x.max || 100)}</td>
                      <td>{x.note || "—"}</td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => startEditExam(x)}>تعديل</button>{" "}
                        <button type="button" className="icon-btn" title="حذف" onClick={() => removeExam(x.id)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
