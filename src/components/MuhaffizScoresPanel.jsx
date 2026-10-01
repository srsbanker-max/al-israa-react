import { useMemo } from "react";
import { fmtNum, fmtScore } from "../lib/format.js";
import {
  scoresForStudent,
  averageMuhaffiz,
  methodLabel,
  strictLabel,
} from "../lib/muhaffizScores.js";

function fmtD(d) {
  if (!d) return "—";
  try {
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return d;
    return dt.toLocaleString("ar-EG", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return d;
  }
}

function ayahRange(row) {
  const a = Number(row.fromAyah);
  const b = Number(row.toAyah);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return "—";
  return a === b ? String(a) : `${a}–${b}`;
}

/**
 * تقييم الحفظ الذاتي — خانة منفصلة عن المعدّل العام.
 * تظهر للطالب (عرض) ولمعلّمه وللمشرف العام ونائبه.
 */
export default function MuhaffizScoresPanel({
  student,
  scores = [],
  readOnly = true,
  onRemove,
  compact = false,
}) {
  const mine = useMemo(() => scoresForStudent(scores, student), [scores, student]);
  const avg = useMemo(() => averageMuhaffiz(mine), [mine]);

  if (!student) return null;

  return (
    <div className="admin-card activity-scores muhaffiz-scores">
      <h2>تقييم الحفظ الذاتي</h2>
      <p className="muted">
        {readOnly
          ? "علامات جلسات المحفّظ الذاتي من 100 — منفصلة عن المعدّل العام للمواد والواجبات."
          : "علامات جلسات المحفّظ الذاتي من 100 — تُحسب تلقائيًا عند إنهاء الطالب للجلسة، ولا تدخل في المعدّل العام."}
      </p>

      <div className="admin-stats" style={{ marginBottom: 16 }}>
        <div className="admin-stat">
          <b>{avg != null ? fmtNum(avg) : "—"}</b>
          <span>معدّل الحفظ الذاتي /100</span>
        </div>
        <div className="admin-stat">
          <b>{fmtNum(mine.length)}</b>
          <span>عدد الجلسات</span>
        </div>
      </div>

      {!compact && (
        <>
          <h3 className="dash-subtitle" style={{ marginTop: 8 }}>جلسات التسميع الذاتي</h3>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>السورة</th>
                  <th>الآيات</th>
                  <th>الصحيح</th>
                  <th>الأخطاء</th>
                  <th>العلامة /100</th>
                  <th>الطريقة</th>
                  {!readOnly ? <th></th> : null}
                </tr>
              </thead>
              <tbody>
                {!mine.length ? (
                  <tr>
                    <td colSpan={readOnly ? 7 : 8} className="schedule__empty">
                      لا توجد جلسات حفظ ذاتي بعد. تظهر العلامة هنا بعد أن يُنهي الطالب جلسة المحفّظ وهو مسجّل الدخول.
                    </td>
                  </tr>
                ) : mine.map((row) => (
                  <tr key={row.id}>
                    <td>{fmtD(row.date)}</td>
                    <td>{row.surahName ? `سورة ${row.surahName}` : (row.surah ? `سورة ${row.surah}` : "—")}</td>
                    <td>{ayahRange(row)}</td>
                    <td>{fmtNum(row.correct || 0)}</td>
                    <td>{fmtNum(row.mistakes || 0)}</td>
                    <td>{fmtScore(row.score, 100)}</td>
                    <td>{methodLabel(row.method)}{row.strictness ? ` · ${strictLabel(row.strictness)}` : ""}</td>
                    {!readOnly ? (
                      <td>
                        <button type="button" className="btn btn--gold-outline btn--sm" onClick={() => onRemove?.(row.id)}>حذف</button>
                      </td>
                    ) : null}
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

export function CohortMuhaffizOverview({ students = [], scores = [] }) {
  const rows = useMemo(() => {
    return (students || []).map((s) => {
      const mine = scoresForStudent(scores, s);
      return {
        id: s.id,
        name: s.name,
        count: mine.length,
        avg: averageMuhaffiz(mine),
      };
    }).filter((r) => r.count > 0)
      .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
  }, [students, scores]);

  if (!rows.length) return null;

  const classAvg = (() => {
    const vals = rows.map((r) => r.avg).filter((v) => v != null);
    if (!vals.length) return null;
    return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
  })();

  return (
    <div className="admin-card">
      <div className="admin-head-row">
        <div>
          <h2>معدّلات الحفظ الذاتي</h2>
          <p className="muted">
            متوسط علامات جلسات المحفّظ الذاتي لكل طالب — منفصل عن معدّل المواد
            {classAvg != null ? ` · متوسط الحلقة: ${fmtNum(classAvg)}` : ""}
          </p>
        </div>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr><th>الطالب</th><th>الجلسات</th><th>معدّل الحفظ الذاتي /100</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.name}</td>
                <td>{fmtNum(r.count)}</td>
                <td>{r.avg != null ? fmtNum(r.avg) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
