import { useMemo } from "react";
import { fmtScore, fmtNum } from "../lib/format.js";
import { averageScores, hasScore, parseScore100 } from "../lib/activityScores.js";

function fmtD(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  } catch (e) {
    return d;
  }
}

/**
 * خانة الدرجات والعلامات للواجبات والإنجازات (من 100).
 * المعلّم يعبّئ الدرجات؛ الطالب يعرضها فقط.
 */
export default function ActivityScoresPanel({
  tasks = [],
  progress = [],
  exams = [],
  readOnly = false,
  onTaskScore,
  onProgressScore,
}) {
  const taskAvg = useMemo(() => averageScores(tasks), [tasks]);
  const progressAvg = useMemo(() => averageScores(progress), [progress]);
  const examAvg = useMemo(() => averageScores(exams), [exams]);
  const allScored = useMemo(() => {
    const list = [];
    (tasks || []).forEach((t) => { if (hasScore(t)) list.push(t); });
    (progress || []).forEach((p) => { if (hasScore(p)) list.push(p); });
    (exams || []).forEach((x) => { if (hasScore(x)) list.push(x); });
    return list;
  }, [tasks, progress, exams]);
  const overall = useMemo(() => averageScores(allScored), [allScored]);

  function scoreField(value, onCommit, ariaLabel) {
    if (readOnly) {
      return <span>{fmtScore(value, 100)}</span>;
    }
    return (
      <input
        type="number"
        min="0"
        max="100"
        step="1"
        className="score-input"
        aria-label={ariaLabel}
        defaultValue={value === "" || value == null ? "" : value}
        key={String(value ?? "") + "-" + ariaLabel}
        placeholder="/100"
        onBlur={(e) => {
          const next = parseScore100(e.target.value);
          const prev = parseScore100(value);
          if (String(next) === String(prev)) return;
          onCommit?.(next);
        }}
      />
    );
  }

  return (
    <div className="admin-card activity-scores">
      <h2>الدرجات والعلامات</h2>
      <p className="muted">
        {readOnly
          ? "درجات واجباتك وإنجازاتك التي يمنحها معلّمك من 100. تقييم الحفظ الذاتي يظهر في خانة مستقلة."
          : "امنح درجة من 100 لكل واجب أو إنجاز مسجّل للطالب. احفظ بالخروج من خانة الدرجة. تقييم الحفظ الذاتي يظهر في خانة مستقلة ولا يدخل في هذا المعدّل."}
      </p>

      <div className="admin-stats" style={{ marginBottom: 16 }}>
        <div className="admin-stat"><b>{overall != null ? fmtNum(overall) : "—"}</b><span>المعدّل العام /100</span></div>
        <div className="admin-stat"><b>{taskAvg != null ? fmtNum(taskAvg) : "—"}</b><span>معدّل الواجبات</span></div>
        <div className="admin-stat"><b>{progressAvg != null ? fmtNum(progressAvg) : "—"}</b><span>معدّل الإنجازات</span></div>
        <div className="admin-stat"><b>{examAvg != null ? fmtNum(examAvg) : "—"}</b><span>معدّل الاختبارات</span></div>
      </div>

      <h3 className="dash-subtitle" style={{ marginTop: 8 }}>الواجبات المطلوبة</h3>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>الواجب</th>
              <th>التسليم</th>
              <th>الحالة</th>
              <th>الدرجة /100</th>
            </tr>
          </thead>
          <tbody>
            {!tasks.length ? (
              <tr><td colSpan="4" className="schedule__empty">لا توجد واجبات مسجّلة.</td></tr>
            ) : tasks.map((t) => (
              <tr key={t.id}>
                <td>
                  <b>{t.title}</b>
                  {t.note ? <div className="muted" style={{ fontSize: ".8rem" }}>{t.note}</div> : null}
                </td>
                <td>{fmtD(t.due)}</td>
                <td>
                  <span className={"status-pill " + (t.done ? "status-done" : t.submission ? "status-contacted" : "status-new")}>
                    {t.done ? "منجز" : t.submission ? "بانتظار المراجعة" : "قيد التنفيذ"}
                  </span>
                </td>
                <td>{scoreField(t.score, (s) => onTaskScore?.(t, s), "درجة الواجب " + (t.title || ""))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3 className="dash-subtitle">الإنجازات المسجّلة</h3>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>الإنجاز</th>
              <th>الأجزاء</th>
              <th>الدرجة /100</th>
            </tr>
          </thead>
          <tbody>
            {!progress.length ? (
              <tr><td colSpan="4" className="schedule__empty">لا توجد إنجازات مسجّلة.</td></tr>
            ) : progress.map((p) => (
              <tr key={p.id}>
                <td>{fmtD(p.date)}</td>
                <td>
                  <b>{p.title}</b>
                  {p.note ? <div className="muted" style={{ fontSize: ".8rem" }}>{p.note}</div> : null}
                </td>
                <td>{p.juz || "—"}</td>
                <td>{scoreField(p.score, (s) => onProgressScore?.(p, s), "درجة الإنجاز " + (p.title || ""))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!!exams.length && (
        <>
          <h3 className="dash-subtitle">الاختبارات (مرجع)</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th></tr>
              </thead>
              <tbody>
                {exams.map((x) => (
                  <tr key={x.id}>
                    <td>{fmtD(x.date)}</td>
                    <td>{x.title}</td>
                    <td>{fmtScore(x.score, x.max || 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
