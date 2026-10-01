import { useEffect, useMemo, useState } from "react";
import Store from "../lib/store.js";
import { persistLocal, apiAdd, apiPatch } from "../lib/persist.js";
import { fmtPct, fmtNum } from "../lib/format.js";
import {
  buildStudentSubjectRows,
  averageSubjectScore,
  subjectLabel,
  clampPercent,
  canEditStudentGrades,
} from "../lib/subjects.js";
import { ProgressDonutChart } from "./ProgressCharts.jsx";

function CourseCompletionChart({ rows, en }) {
  const withCompletion = rows.filter((r) => r.completion != null);
  if (!withCompletion.length) {
    return <p className="schedule__empty prog-chart__empty">{en ? "No course progress yet." : "لم تُسجّل نسب إنجاز الدورات بعد."}</p>;
  }
  return (
    <div className="prog-chart prog-chart--students subj-completion-chart" role="img" aria-label={en ? "Course completion" : "إنجاز الدورات"}>
      {withCompletion.map((r) => (
        <div className="prog-chart__student-row" key={r.subjectId}>
          <div className="prog-chart__student-head">
            <span className="prog-chart__student-name">{r.subject.icon} {subjectLabel(r.subject, en)}</span>
            <b className="prog-chart__student-pct">{fmtPct(r.completion, en)}</b>
          </div>
          <div className="prog-chart__hbar">
            <span style={{ width: r.completion + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function GradesTable({ rows, overall, en, showMeta }) {
  const scored = rows.filter((r) => r.score != null);
  return (
    <div className="admin-table-wrap subj-grades-table-wrap">
      <table className="admin-table subj-grades-table">
        <thead>
          <tr>
            <th>{en ? "Subject" : "المادة / الدورة"}</th>
            <th>{en ? "Course %" : "إنجاز الدورة"}</th>
            <th>{en ? "Grade /100" : "الدرجة /100"}</th>
            {showMeta && <th>{en ? "Teacher" : "المعلّم"}</th>}
            {showMeta && <th>{en ? "Note" : "ملاحظة"}</th>}
          </tr>
        </thead>
        <tbody>
          {!scored.length && !rows.some((r) => r.completion != null) ? (
            <tr><td colSpan={showMeta ? 5 : 3} className="schedule__empty">{en ? "Grades will appear when your teacher enters them." : "ستظهر الدرجات بعد إدخال معلّمك لها."}</td></tr>
          ) : rows.map((r) => (
            <tr key={r.subjectId}>
              <td><strong>{r.subject.icon} {subjectLabel(r.subject, en)}</strong></td>
              <td>{r.completion != null ? fmtPct(r.completion, en) : "—"}</td>
              <td>{r.score != null ? fmtPct(r.score, en) : "—"}</td>
              {showMeta && <td className="muted">{r.updatedBy || "—"}</td>}
              {showMeta && <td className="muted">{r.note || "—"}</td>}
            </tr>
          ))}
          {(overall != null || scored.length > 0) && (
            <tr className="subj-grades-table__overall">
              <td><strong>{en ? "Overall average" : "المعدّل العام"}</strong></td>
              <td>—</td>
              <td><strong>{overall != null ? fmtPct(overall, en) : "—"}</strong></td>
              {showMeta && <td colSpan="2" className="muted">{en ? "Average of entered subject grades" : "متوسط علامات المواد المُدخَلة"}</td>}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function SubjectGradesSection({
  student,
  subjects,
  grades,
  reload,
  toast,
  editorName = "",
  isAdmin = false,
  readOnly = false,
  en = false,
  compact = false,
}) {
  const rows = useMemo(
    () => (student ? buildStudentSubjectRows(subjects, grades, student.id) : []),
    [subjects, grades, student]
  );
  const overall = useMemo(() => averageSubjectScore(rows), [rows]);
  const canEdit = !readOnly && canEditStudentGrades({ student, editorName, isAdmin });

  const [draft, setDraft] = useState({});

  useEffect(() => {
    if (!student?.id) return;
    const next = {};
    subjects.forEach((sub) => {
      const g = grades.find((x) => x.studentId === student.id && x.subjectId === sub.id);
      next[sub.id] = {
        score: g?.score != null && g.score !== "" ? String(g.score) : "",
        completion: g?.completion != null && g.completion !== "" ? String(g.completion) : "",
        note: g?.note || "",
      };
    });
    setDraft(next);
  }, [student?.id, subjects, grades]);

  function setDraftField(subjectId, field, value) {
    setDraft((d) => ({ ...d, [subjectId]: { ...d[subjectId], [field]: value } }));
  }

  function saveSubject(subjectId) {
    if (!student?.id) return;
    const d = draft[subjectId] || {};
    const scoreRaw = String(d.score ?? "").trim();
    const completionRaw = String(d.completion ?? "").trim();
    if (!scoreRaw && !completionRaw) {
      toast(en ? "Enter a grade or course completion %" : "أدخل درجة أو نسبة إنجاز الدورة");
      return;
    }
    const score = scoreRaw ? clampPercent(scoreRaw) : null;
    const completion = completionRaw ? clampPercent(completionRaw) : null;
    if (scoreRaw && score == null) { toast(en ? "Grade must be 0–100" : "الدرجة يجب أن تكون بين 0 و100"); return; }
    if (completionRaw && completion == null) { toast(en ? "Completion must be 0–100" : "نسبة الإنجاز يجب أن تكون بين 0 و100"); return; }

    const entry = {
      studentId: student.id,
      subjectId,
      score,
      completion,
      note: String(d.note || "").trim(),
      updatedBy: editorName || (isAdmin ? "إدارة المقرأة" : ""),
    };
    const existing = Store.getSubjectGrades().find(
      (g) => g.studentId === student.id && g.subjectId === subjectId
    );
    Store.upsertSubjectGrade(entry);
    const saved = Store.getSubjectGrades().find(
      (g) => g.studentId === student.id && g.subjectId === subjectId
    );
    if (existing?.id) {
      persistLocal(() => {}, () => apiPatch("subjectGrades", existing.id, { ...entry, id: existing.id }));
    } else if (saved?.id) {
      persistLocal(() => {}, () => apiAdd("subjectGrades", saved));
    }
    reload();
    toast(en ? "Saved" : "تم حفظ الدرجات");
  }

  if (!student) return null;

  return (
    <div className="subj-grades">
      <div className="subj-grades__summary">
          <ProgressDonutChart
            percent={overall ?? 0}
            size={120}
            label={en ? "Average" : "المعدّل"}
            sublabel={overall != null ? (en ? "Out of 100" : "من 100") : (en ? "Not set yet" : "لم يُحدَّد بعد")}
          />
          <div className="subj-grades__summary-text">
            <h3 className="prog-charts__heading">{en ? "Overall grade" : "المعدّل العام من 100"}</h3>
            <p className="muted">
              {overall != null
                ? (en ? `Average of ${fmtNum(rows.filter((r) => r.score != null).length, true)} subjects.` : `متوسط ${fmtNum(rows.filter((r) => r.score != null).length)} مواد.`)
                : (en ? "Your teacher will enter grades per subject." : "يُدخل معلّمك الدرجة لكل مادة/دورة.")}
            </p>
            {student.supervisor && (
              <p className="muted">{en ? "Teacher: " : "المعلّم المسؤول: "}<strong>{student.supervisor}</strong></p>
            )}
          </div>
        </div>

      <div className="prog-charts__panel">
        <h3 className="prog-charts__heading">{en ? "Course completion" : "نسبة إنجاز الدورات"}</h3>
        <p className="muted prog-charts__lead">{en ? "Tajweed, lessons, and other courses — entered by your teacher." : "التجويد والدروس وغيرها — يُدخلها معلّمك أو الإدارة."}</p>
        <CourseCompletionChart rows={rows} en={en} />
      </div>

      <div className="prog-charts__panel">
        <h3 className="prog-charts__heading">{en ? "Grades table" : "جدول الدرجات"}</h3>
        <p className="muted prog-charts__lead">{en ? "Each subject out of 100. Overall = average of entered grades." : "كل مادة من 100. المعدّل = متوسط علامات المواد المُدخَلة."}</p>
        <GradesTable rows={rows} overall={overall} en={en} showMeta={!compact && canEdit} />
      </div>

      {canEdit && (
        <div className="subj-grades__edit">
          <h2>{en ? "Enter grades & course progress" : "إدخال الدرجات وإنجاز الدورات"}</h2>
          <p className="muted">{en ? "Only the assigned teacher or admin can edit." : "يُدخلها المعلّم المسؤول عن الطالب أو مدير المقرأة."}</p>
          <div className="subj-grades__forms">
            {subjects.map((sub) => {
              const d = draft[sub.id] || { score: "", completion: "", note: "" };
              return (
                <form
                  key={sub.id}
                  className="subj-grades__form admin-form"
                  onSubmit={(e) => { e.preventDefault(); saveSubject(sub.id); }}
                >
                  <div className="subj-grades__form-title">{sub.icon} {subjectLabel(sub, en)}</div>
                  <div className="field">
                    <label>{en ? "Course completion %" : "إنجاز الدورة %"}</label>
                    <input type="number" min="0" max="100" step="1" value={d.completion} onChange={(e) => setDraftField(sub.id, "completion", e.target.value)} placeholder="0–100" />
                  </div>
                  <div className="field">
                    <label>{en ? "Grade /100" : "الدرجة /100"}</label>
                    <input type="number" min="0" max="100" step="1" value={d.score} onChange={(e) => setDraftField(sub.id, "score", e.target.value)} placeholder="0–100" />
                  </div>
                  <div className="field field--full">
                    <label>{en ? "Note" : "ملاحظة"}</label>
                    <input type="text" value={d.note} onChange={(e) => setDraftField(sub.id, "note", e.target.value)} placeholder={en ? "Optional" : "اختياري"} />
                  </div>
                  <button type="submit" className="btn btn--gold btn--sm">{en ? "Save" : "حفظ"}</button>
                </form>
              );
            })}
          </div>
        </div>
      )}

      {!canEdit && editorName && student.supervisor && editorName.trim() !== student.supervisor.trim() && !isAdmin && (
        <p className="muted" style={{ fontSize: ".88rem" }}>{en ? "This student is assigned to another teacher." : "هذا الطالب معيّن لمعلّم آخر — العرض فقط."}</p>
      )}
    </div>
  );
}

export function CohortGradesOverview({ students, subjects, grades, en = false }) {
  const rows = useMemo(() => {
    if (!students.length) return [];
    return students.map((s) => {
      const subRows = buildStudentSubjectRows(subjects, grades, s.id);
      return {
        id: s.id,
        name: s.name,
        overall: averageSubjectScore(subRows),
        subjects: subRows,
      };
    }).sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));
  }, [students, subjects, grades]);

  if (!rows.length) return null;

  const classAvg = (() => {
    const vals = rows.map((r) => r.overall).filter((v) => v != null);
    if (!vals.length) return null;
    return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  })();

  return (
    <div className="admin-card prog-charts prog-charts--teacher">
      <div className="admin-head-row">
        <div>
          <h2>{en ? "Students grades overview" : "جدول معدّلات الطلاب"}</h2>
          <p className="muted">{en ? "Overall average per student (from subject grades)" : "المعدّل العام لكل طالب — متوسط علامات المواد"}{classAvg != null ? ` · ${en ? "Class avg" : "متوسط الحلقة"}: ${fmtPct(classAvg, en)}` : ""}</p>
        </div>
        {classAvg != null && <ProgressDonutChart percent={classAvg} size={96} label={en ? "Avg" : "متوسط"} />}
      </div>
      <div className="prog-chart prog-chart--students">
        {rows.map((r) => (
          <div className="prog-chart__student-row" key={r.id}>
            <div className="prog-chart__student-head">
              <span className="prog-chart__student-name">{r.name}</span>
              <b className="prog-chart__student-pct">{r.overall != null ? fmtPct(r.overall, en) : "—"}</b>
            </div>
            {r.overall != null && (
              <div className="prog-chart__hbar">
                <span style={{ width: r.overall + "%" }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
