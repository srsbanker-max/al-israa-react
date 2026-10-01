import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import WeekNav from "./WeekNav.jsx";
import Store from "../lib/store.js";
import { loadSchedule } from "../lib/data.js";
import {
  fmtTime,
  TYPE_CLASS,
  typeLabel,
  studentSessions,
  downloadICS,
  defaultWeekStart,
  filterScheduleByWeek,
  dateOfDayInWeek,
  formatYmdShort,
  todayArabicDay,
} from "../lib/calendar.js";
import { fmtNum } from "../lib/format.js";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Schedule() {
  const { me, lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [data, setData] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [weekStart, setWeekStart] = useState(() => defaultWeekStart());
  const [active, setActive] = useState(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadSchedule().then((d) => { if (alive) { setData(d); setLoaded(true); } });
    refresh();
    const onFocus = () => refresh();
    const onStorage = (e) => { if (e.key === Store.KEYS.schedule) refresh(); };
    const onSched = () => refresh();
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    window.addEventListener("israa-schedule-update", onSched);
    const t = setInterval(refresh, 30000);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("israa-schedule-update", onSched);
      clearInterval(t);
    };
  }, []);

  const visible = useMemo(
    () => data.filter((e) => !me || !me.gender || !e.gender || e.gender === me.gender),
    [data, me]
  );

  const weekRows = useMemo(
    () => filterScheduleByWeek(visible, weekStart),
    [visible, weekStart]
  );

  const days = useMemo(
    () => Store.DAYS.filter((d) => weekRows.some((e) => e.day === d)),
    [weekRows]
  );

  useEffect(() => {
    const today = todayArabicDay();
    if (days.includes(today)) setActive(today);
    else if (days.length && !days.includes(active)) setActive(days[0]);
    else if (!days.length) setActive(null);
  }, [days, weekStart]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(
    () => weekRows.filter((e) => e.day === active).sort((a, b) => String(a.time).localeCompare(String(b.time))),
    [weekRows, active]
  );

  const mine = useMemo(
    () => (me ? studentSessions(weekRows, { program: me.program, supervisor: me.supervisor, gender: me.gender }) : []),
    [weekRows, me]
  );

  const activeDate = active ? dateOfDayInWeek(weekStart, active) : "";

  return (
    <section id="schedule" className="section schedule">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("schedule", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("schedule", "title", en, home)}</h2>
          <p className="section__lead">{homeText("schedule", "lead", en, home)}</p>
        </Reveal>

        <Reveal>
          <WeekNav value={weekStart} onChange={setWeekStart} en={en} />
        </Reveal>

        {me && mine.length > 0 && (
          <Reveal className="sched-mine">
            <span>
              {en
                ? <>You have {fmtNum(mine.length, true)} session{mine.length === 1 ? "" : "s"} this week{me.program ? <> in <strong>{me.program}</strong></> : null}.</>
                : <>لديك {fmtNum(mine.length)} موعد هذا الأسبوع{me.supervisor ? <> مع معلّمك <strong>{me.supervisor}</strong></> : null}{me.program ? <> في <strong>{me.program}</strong></> : null}.</>}
            </span>
            <button
              type="button"
              className="btn btn--gold btn--sm"
              onClick={() => downloadICS(mine, "مواعيد-" + (me.program || "israa") + ".ics")}
            >
              {en ? "📅 Add to my calendar" : "📅 أضف مواعيدي إلى تقويمي"}
            </button>
          </Reveal>
        )}

        <Reveal className="schedule__tabs">
          {days.map((d) => {
            const ymd = dateOfDayInWeek(weekStart, d);
            return (
              <button
                key={d}
                type="button"
                className={"sched-tab" + (d === active ? " active" : "")}
                onClick={() => setActive(d)}
              >
                <span className="sched-tab__day">{d}</span>
                <span className="sched-tab__date">{formatYmdShort(ymd, en)}</span>
              </button>
            );
          })}
        </Reveal>

        <Reveal className="schedule__table-wrap">
          {active && activeDate && (
            <p className="schedule__day-date">
              {en ? `${active} · ${activeDate}` : `${active} · ${formatYmdShort(activeDate)} ${activeDate.slice(0, 4)}`}
            </p>
          )}
          <table className="schedule__table">
            <thead>
              <tr>
                <th>{en ? "Time" : "الوقت"}</th>
                <th>{en ? "Circle / Lesson" : "الحلقة أو الدرس"}</th>
                <th>{en ? "Type" : "النوع"}</th>
                <th>{en ? "Teacher" : "المعلّم"}</th>
              </tr>
            </thead>
            <tbody>
              {!days.length ? (
                <tr>
                  <td colSpan="4" className="schedule__empty">
                    {loaded
                      ? (en ? "No sessions in this week." : "لا توجد مواعيد في هذا الأسبوع.")
                      : (en ? "Loading…" : "جارٍ التحميل…")}
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((e) => (
                  <tr key={e.id}>
                    <td><strong>{fmtTime(e.time, en)}</strong></td>
                    <td>{e.title}</td>
                    <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{typeLabel(e.type, en)}</span></td>
                    <td>{e.teacher || "—"}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="4" className="schedule__empty">{en ? "No sessions on this day." : "لا توجد مواعيد في هذا اليوم."}</td></tr>
              )}
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  );
}
