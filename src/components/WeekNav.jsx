import {
  ACADEMY_YEAR,
  clampWeekToAcademy,
  defaultWeekStart,
  formatWeekLabel,
  shiftWeek,
  weekStartsForYear,
} from "../lib/calendar.js";

/**
 * تنقّل أسابيع المقرأة لسنة 2026 (سبت → جمعة).
 */
export default function WeekNav({
  value,
  onChange,
  en = false,
  year = ACADEMY_YEAR,
  className = "",
}) {
  const weeks = weekStartsForYear(year);
  const week = clampWeekToAcademy(value || defaultWeekStart(year), year);
  const idx = weeks.indexOf(week);
  const atStart = idx <= 0;
  const atEnd = idx < 0 || idx >= weeks.length - 1;

  function go(delta) {
    const next = clampWeekToAcademy(shiftWeek(week, delta), year);
    onChange?.(next);
  }

  function pick(e) {
    onChange?.(clampWeekToAcademy(e.target.value, year));
  }

  return (
    <div className={"week-nav " + className}>
      <button type="button" className="week-nav__btn" disabled={atStart} onClick={() => go(-1)} aria-label={en ? "Previous week" : "الأسبوع السابق"}>
        {en ? "‹" : "›"}
      </button>
      <div className="week-nav__center">
        <strong className="week-nav__label">{formatWeekLabel(week, en)}</strong>
        <select className="week-nav__select" value={week} onChange={pick} aria-label={en ? "Select week" : "اختر الأسبوع"}>
          {weeks.map((w, i) => (
            <option key={w} value={w}>
              {en ? `Week ${i + 1}` : `الأسبوع ${i + 1}`} — {w}
            </option>
          ))}
        </select>
        <span className="week-nav__year">{en ? `Academic year ${year}` : `السنة الدراسية ${year}`}</span>
      </div>
      <button type="button" className="week-nav__btn" disabled={atEnd} onClick={() => go(1)} aria-label={en ? "Next week" : "الأسبوع التالي"}>
        {en ? "›" : "‹"}
      </button>
      <button
        type="button"
        className="btn btn--gold-outline btn--sm week-nav__today"
        onClick={() => onChange?.(defaultWeekStart(year))}
      >
        {en ? "This week" : "هذا الأسبوع"}
      </button>
    </div>
  );
}
