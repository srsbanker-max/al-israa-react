import { useEffect, useMemo, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadSchedule } from "../lib/data.js";
import { fmtTime, TYPE_LABEL, TYPE_CLASS, mySessions, downloadICS } from "../lib/calendar.js";
import { useApp } from "../context/AppContext.jsx";

export default function Schedule() {
  const { me, lang } = useApp();
  const en = lang === "en";
  const [data, setData] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => {
    let alive = true;
    loadSchedule().then((d) => {
      if (!alive) return;
      setData(d);
      setLoaded(true);
    });
    return () => { alive = false; };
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
    () => (me && me.program ? mySessions(visible, me.program) : []),
    [visible, me]
  );

  return (
    <section id="schedule" className="section schedule">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Schedule" : "المواعيد"}</span>
          <h2 className="section__title">{en ? "Recitation & lessons schedule" : "جدول التسميع والدروس"}</h2>
          <p className="section__lead">{en ? "Follow the weekly recitation circles and lessons and pick the day that suits you." : "تابع مواعيد حلقات التسميع والدروس الأسبوعية واختر اليوم المناسب لك."}</p>
        </Reveal>

        {me && me.program && mine.length > 0 && (
          <Reveal className="sched-mine">
            <span>
              {en ? <>You are enrolled in <strong>{me.program}</strong> — you have {mine.length} weekly session(s).</> : <>أنت مسجَّل في <strong>{me.program}</strong> — لديك {mine.length} موعد أسبوعي.</>}
              {me.supervisor && <>{en ? <> · Supervisor: <strong>{me.supervisor}</strong></> : <> · مشرفك: <strong>{me.supervisor}</strong></>}</>}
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
                <th>{en ? "Circle / Lesson" : "الحلقة / الدرس"}</th>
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
                    <td><strong>{fmtTime(e.time)}</strong></td>
                    <td>{e.title}</td>
                    <td><span className={"sched-type sched-type--" + TYPE_CLASS(e.type)}>{TYPE_LABEL(e.type)}</span></td>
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
