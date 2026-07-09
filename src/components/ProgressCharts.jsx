import { useMemo, useId } from "react";
import { fmtPct, fmtJuz } from "../lib/format.js";
import Store from "../lib/store.js";
import { buildCumulativeSeries, sortProgressEntries, shortDate } from "../lib/progressStats.js";

export function ProgressDonutChart({ percent, size = 148, label, sublabel }) {
  const gradId = useId().replace(/:/g, "");
  const p = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - p / 100);

  return (
    <div className="prog-chart prog-chart--donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`${p}%`}>
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--g-grad-a)" />
            <stop offset="100%" stopColor="var(--g-grad-b)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(120,120,120,.2)" strokeWidth="11" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="11"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="54" textAnchor="middle" className="prog-chart__pct">{p}%</text>
        {label && <text x="60" y="70" textAnchor="middle" className="prog-chart__sub">{label}</text>}
      </svg>
      {sublabel && <p className="muted prog-chart__cap">{sublabel}</p>}
    </div>
  );
}

export function ProgressTimelineChart({ series, emptyText = "لا توجد بيانات بعد." }) {
  if (!series.length) {
    return <p className="schedule__empty prog-chart__empty">{emptyText}</p>;
  }

  const maxPct = Math.max(...series.map((s) => s.percent), 5);

  return (
    <div className="prog-chart prog-chart--timeline" role="img" aria-label="مخطط تطور الإنجاز">
      <div className="prog-chart__timeline-grid">
        {series.map((pt, i) => (
          <div className="prog-chart__col" key={pt.date + "-" + i} title={(pt.title || "") + " · " + pt.percent + "%"}>
            <span className="prog-chart__col-val">{pt.percent}%</span>
            <div className="prog-chart__col-track">
              <div className="prog-chart__col-fill" style={{ height: `${(pt.percent / maxPct) * 100}%` }} />
            </div>
            <span className="prog-chart__col-lbl">{shortDate(pt.date)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProgressSessionBars({ entries, emptyText = "لا توجد جلسات مسجّلة." }) {
  const sorted = useMemo(() => sortProgressEntries(entries), [entries]);
  if (!sorted.length) {
    return <p className="schedule__empty prog-chart__empty">{emptyText}</p>;
  }

  const maxJuz = Math.max(...sorted.map((e) => Number(e.juz) || 0), 0.25);

  return (
    <div className="prog-chart prog-chart--sessions" role="img" aria-label="الأجزاء لكل جلسة">
      <div className="prog-chart__timeline-grid">
        {sorted.map((e, i) => {
          const j = Number(e.juz) || 0;
          return (
            <div className="prog-chart__col" key={e.id || i} title={(e.title || "") + " · " + j + " جزء"}>
              <span className="prog-chart__col-val">{j || "—"}</span>
              <div className="prog-chart__col-track prog-chart__col-track--session">
                <div className="prog-chart__col-fill prog-chart__col-fill--session" style={{ height: `${maxJuz ? (j / maxJuz) * 100 : 0}%` }} />
              </div>
              <span className="prog-chart__col-lbl">{shortDate(e.date)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StudentsProgressChart({ items, emptyText = "لا يوجد طلاب لعرض الإنجاز." }) {
  if (!items.length) {
    return <p className="schedule__empty prog-chart__empty">{emptyText}</p>;
  }

  return (
    <div className="prog-chart prog-chart--students" role="img" aria-label="مقارنة إنجاز الطلاب">
      {items.map((s) => (
        <div className="prog-chart__student-row" key={s.id}>
          <div className="prog-chart__student-head">
            <span className="prog-chart__student-name">{s.name}</span>
            <b className="prog-chart__student-pct">{fmtPct(s.percent)}</b>
          </div>
          <div className="prog-chart__hbar">
            <span style={{ width: s.percent + "%" }} />
          </div>
          <span className="muted prog-chart__student-meta">{fmtJuz(s.totalJuz)} · {Store.TOTAL_JUZ} جزءًا</span>
        </div>
      ))}
    </div>
  );
}

export function StudentProgressCharts({ progress, percent, totalJuz, showSessions = true }) {
  const series = useMemo(() => buildCumulativeSeries(progress), [progress]);

  return (
    <div className="prog-charts">
      <div className="prog-charts__top">
        <ProgressDonutChart
          percent={percent}
          label="الإنجاز"
          sublabel={fmtJuz(totalJuz) + " من " + Store.TOTAL_JUZ}
        />
        <div className="prog-charts__panel">
          <h3 className="prog-charts__heading">تطوّر الإنجاز عبر الزمن</h3>
          <p className="muted prog-charts__lead">نسبة تراكمية بعد كل جلسة مسجّلة.</p>
          <ProgressTimelineChart series={series} />
        </div>
      </div>
      {showSessions && (
        <div className="prog-charts__panel">
          <h3 className="prog-charts__heading">الأجزاء في كل جلسة</h3>
          <p className="muted prog-charts__lead">ما أُنجز في كل لقاء على حدة.</p>
          <ProgressSessionBars entries={progress} />
        </div>
      )}
    </div>
  );
}

export function TeacherProgressOverview({ students, allProgress, title = "مخططات إنجاز الطلاب", subtitlePrefix = "مقارنة نسب الإنجاز لطلاب حلقتك" }) {
  const items = useMemo(() => {
    return students.map((s) => {
      const entries = (allProgress || []).filter((p) => p.studentId === s.id);
      return {
        id: s.id,
        name: s.name,
        totalJuz: entries.reduce((sum, p) => sum + (Number(p.juz) || 0), 0),
        percent: Store.progressPercent(entries),
      };
    }).sort((a, b) => b.percent - a.percent);
  }, [students, allProgress]);

  const avg = items.length
    ? Math.round(items.reduce((s, x) => s + x.percent, 0) / items.length)
    : 0;

  if (!items.length) return null;

  return (
    <div className="admin-card prog-charts prog-charts--teacher">
      <div className="admin-head-row">
        <div>
          <h2>{title}</h2>
          <p className="muted">{subtitlePrefix} — متوسط: {fmtPct(avg)}</p>
        </div>
        <ProgressDonutChart percent={avg} size={100} label="متوسط" />
      </div>
      <StudentsProgressChart items={items} />
    </div>
  );
}
