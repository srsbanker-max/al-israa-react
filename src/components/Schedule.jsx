import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadSchedule } from "../lib/data.js";
import { fmtTime, TYPE_CLASS, typeLabel, studentSessions, downloadICS } from "../lib/calendar.js";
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
  const [active, setActive] = useState(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadSchedule().then((d) => { if (alive) { setData(d); setLoaded(true); } });
    refresh();
    const onFocus = () => refresh();
    const onStorage = (e) => { if (e.key === Store.KEYS.schedule) refresh(); };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);
    const t = setInterval(refresh, 30000);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
      clearInterval(t);
    };
  }, []);

  // إخفاء حلقات الجنس المخالف عن المستخدم المسجَّل (للزائر تظهر الكل).
  const visible = useMemo(
    () => data.filter((e) => !me || !me.gender || !e.gender || e.gender === me.gender),
    [data, me]
  );

  const days = useMemo(
    () => Store.DAYS.filter((d) => visible.some((e) => e.day === d)),
    [visible]
  );

  useEffect(() => {
    if (days.length && !days.includes(active)) setActive(days[0]);
  }, [days, active]);

  const rows = useMemo(
    () => visible.filter((e) => e.day === active).sort((a, b) => a.time.localeCompare(b.time)),
    [visible, active]
  );

  const mine = useMemo(
    () => (me ? studentSessions(visible, { program: me.program, supervisor: me.supervisor, gender: me.gender }) : []),
    [visible, me]
  );

  return (
    <section id="schedule" className="section schedule">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("schedule", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("schedule", "title", en, home)}</h2>
          <p className="section__lead">{homeText("schedule", "lead", en, home)}</p>
        </Reveal>

        {me && mine.length > 0 && (
          <Reveal className="sched-mine">
            <span>
              {en ? <>You have {fmtNum(mine.length, true)} weekly session{mine.length === 1 ? "" : "s"} with your teacher{me.program ? <> in <strong>{me.program}</strong></> : null}.</> : <>لديك {fmtNum(mine.length)} موعد أسبوعي{me.supervisor ? <> مع معلّمك <strong>{me.supervisor}</strong></> : null}{me.program ? <> في <strong>{me.program}</strong></> : null}.</>}
            </span>
            <button
              type="button"
              className="btn btn--gold btn--sm"
              onClick={() => downloadICS(mine, "مواعيد-" + me.program + ".ics")}
            >
              {en ? "📅 Add my program to my calendar" : "📅 أضف مواعيد برنامجي إلى تقويمي"}
            </button>
          </Reveal>
        )}

        <Reveal className="schedule__tabs">
          {days.map((d) => (
            <button
              key={d}
              className={"sched-tab" + (d === active ? " active" : "")}
              onClick={() => setActive(d)}
            >
              {d}
            </button>
          ))}
        </Reveal>

        <Reveal className="schedule__table-wrap">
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
                <tr><td colSpan="4" className="schedule__empty">{loaded ? (en ? "Sessions will be added soon, God willing." : "سيتم إضافة المواعيد قريبًا بإذن الله.") : (en ? "Loading…" : "جارٍ التحميل…")}</td></tr>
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
