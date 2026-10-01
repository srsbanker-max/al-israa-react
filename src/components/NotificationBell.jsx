import { useEffect, useMemo, useRef, useState } from "react";
import { loadSchedule } from "../lib/data.js";
import {
  fmtTime, TYPE_LABEL, TYPE_ICON, mySessions,
  nextOccurrence, relWhen, ymd, downloadICS, gcalLink,
} from "../lib/calendar.js";
import { useApp } from "../context/AppContext.jsx";
import { goToRegister } from "../lib/goRegister.js";

const SEEN_KEY = "israa_seen_notifs";
const getSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } };
const setSeen = (a) => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(a)); } catch (e) { /* ignore */ } };

export default function NotificationBell() {
  const { me } = useApp();
  const [schedule, setSchedule] = useState([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeenState] = useState(getSeen());
  const wrapRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadSchedule().then((d) => { if (alive) setSchedule(d); });
    return () => { alive = false; };
  }, []);

  const notifs = useMemo(() => {
    const program = me && me.program ? me.program : null;
    const visible = schedule.filter((e) => !me || !me.gender || !e.gender || e.gender === me.gender);
    const now = Date.now();
    return mySessions(visible, program)
      .map((e) => {
        const ws = e.weekStart || e.week_start || "";
        const date = nextOccurrence(e.day, e.time, ws);
        return { id: (e.id || e.title) + "@" + ymd(date), title: e.title, type: e.type, date, e };
      })
      .filter((n) => n.date.getTime() >= now - 60 * 60 * 1000)
      .sort((a, b) => a.date - b.date);
  }, [schedule, me]);

  const newCount = notifs.filter((n) => seen.indexOf(n.id) < 0).length;

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  function markSeen() {
    const next = getSeen();
    notifs.forEach((n) => { if (next.indexOf(n.id) < 0) next.push(n.id); });
    setSeen(next);
    setSeenState(next);
  }

  function toggle(e) {
    e.stopPropagation();
    setOpen((o) => {
      const next = !o;
      if (next) markSeen();
      return next;
    });
  }

  return (
    <div className="notif" ref={wrapRef}>
      <button className="notif__btn" type="button" aria-label="التنبيهات" aria-expanded={open} onClick={toggle}>
        🔔{newCount > 0 && <span className="notif__badge">{newCount > 9 ? "9+" : newCount}</span>}
      </button>
      {open && (
        <div className="notif__panel">
          <div className="notif__head">
            <b>التنبيهات</b>
            <button type="button" className="notif__mark" onClick={(e) => { e.stopPropagation(); markSeen(); }}>
              تحديد الكل كمقروء
            </button>
          </div>
          <div className="notif__list">
            {!notifs.length ? (
              me ? (
                <div className="notif__empty">لا توجد تنبيهات قادمة حاليًا.</div>
              ) : (
                <div className="notif__empty">
                  سجّل في أحد البرامج لتصلك تنبيهات حلقاتك ومواعيد الحفظ والاختبارات.<br />
                  <a href="#register" onClick={(e) => { e.preventDefault(); setOpen(false); goToRegister(); }}>سجّل الآن</a>
                </div>
              )
            ) : (
              notifs.map((n) => (
                <div className={"notif__item" + (seen.indexOf(n.id) < 0 ? " is-new" : "")} key={n.id}>
                  <div className="notif__ic">{TYPE_ICON[n.type] || "🔔"}</div>
                  <div className="notif__body">
                    <b>{n.title}</b>
                    <span className="notif__meta">
                      <span className="notif__when">{relWhen(n.date)}</span> · {n.e.day} · {fmtTime(n.e.time)} · {TYPE_LABEL(n.type)}
                    </span>
                  </div>
                  <a className="notif__add" href={gcalLink(n.e)} target="_blank" rel="noopener noreferrer" title="أضف إلى Google">📅</a>
                </div>
              ))
            )}
          </div>
          <div className="notif__foot">
            <a href="#schedule" onClick={() => setOpen(false)}>عرض الجدول</a>
            <button type="button" onClick={() => downloadICS(notifs.map((n) => n.e), "تنبيهات-المواعيد.ics")}>📅 أضف للتقويم</button>
          </div>
        </div>
      )}
    </div>
  );
}
