import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { goToRegister } from "../lib/goRegister.js";
import {
  CIRCLES_EVENT,
  getLocalCircles,
  loadCircles,
  offDays,
  dayLabel,
  fmtClock,
  durationMinutes,
  fmtDuration,
  daysCountLabel,
} from "../lib/circles.js";

const GENDER = {
  female: { ar: "نساء", en: "Women" },
  male: { ar: "رجال", en: "Men" },
  mixed: { ar: "للجميع", en: "All" },
};

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  );
}

function CircleCard({ c, en, hidden }) {
  const mins = durationMinutes(c);
  const off = offDays(c);
  const g = GENDER[c.gender] || GENDER.female;
  return (
    <article className="ccard" dir={en ? "ltr" : "rtl"} aria-hidden={hidden || undefined}>
      <header className="ccard__top">
        <span className="ccard__days">{daysCountLabel(c.days.length, en)}</span>
        <span className={"ccard__gender ccard__gender--" + c.gender}>{en ? g.en : g.ar}</span>
      </header>

      <h3 className="ccard__name">{c.name || (en ? "Circle" : "حلقة")}</h3>

      <div className="ccard__row">
        <span className="ccard__label">{en ? "Circle time" : "موعد الحلقة"}</span>
        <div className="ccard__time">
          <span>{fmtClock(c.from, en)} {en ? "to" : "إلى"} {fmtClock(c.to, en)}</span>
          {mins > 0 && <span className="ccard__dur"><ClockIcon /> {fmtDuration(mins, en)}</span>}
        </div>
      </div>

      <div className="ccard__row">
        <span className="ccard__label">{en ? "Days off" : "أيام الإجازة"}</span>
        <span className="ccard__val">{off.length ? off.map((d) => dayLabel(d, en)).join(" - ") : (en ? "None" : "لا يوجد")}</span>
      </div>

      <div className="ccard__row">
        <span className="ccard__label">{en ? "Qira'at" : "القراءات"}</span>
        <ul className="ccard__qiraat" tabIndex={hidden ? -1 : 0}>
          {c.qiraat.length ? c.qiraat.map((q) => <li key={q}>{q}</li>) : <li>—</li>}
        </ul>
      </div>

      <div className="ccard__row">
        <span className="ccard__label">{en ? "Teacher" : "المعلم"}</span>
        <span className="ccard__val">{c.teacher || "—"}</span>
      </div>

      <footer className="ccard__row ccard__row--foot">
        <span className="ccard__label">{en ? "Registration" : "إمكانية التسجيل"}</span>
        {c.open ? (
          <button
            type="button"
            className="ccard__badge ccard__badge--open"
            tabIndex={hidden ? -1 : 0}
            onClick={() => goToRegister({ program: c.name })}
          >
            {en ? "Open" : "متاح"}
          </button>
        ) : (
          <span className="ccard__badge ccard__badge--closed">{en ? "Closed" : "غير متاح"}</span>
        )}
      </footer>
    </article>
  );
}

export default function CirclesStrip() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [circles, setCircles] = useState(() => getLocalCircles());
  const [marquee, setMarquee] = useState(false);
  const viewRef = useRef(null);
  const setRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadCircles().then((list) => { if (alive) setCircles(list); });
    const refresh = () => setCircles(getLocalCircles());
    window.addEventListener(CIRCLES_EVENT, refresh);
    return () => { alive = false; window.removeEventListener(CIRCLES_EVENT, refresh); };
  }, []);

  useLayoutEffect(() => {
    const view = viewRef.current;
    const set = setRef.current;
    if (!view || !set || typeof ResizeObserver === "undefined") return undefined;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const check = () => setMarquee(!reduce && set.scrollWidth > view.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(view);
    ro.observe(set);
    return () => ro.disconnect();
  }, [circles.length]);

  if (!circles.length) return null;

  const speed = Math.max(24, circles.length * 7);

  return (
    <section id="circles" className="section circles">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("circles", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("circles", "title", en, home)}</h2>
          <p className="section__lead">{homeText("circles", "lead", en, home)}</p>
        </Reveal>
      </div>

      <div
        ref={viewRef}
        className={"circles__view" + (marquee ? " is-marquee" : "") + (en ? "" : " is-rtl")}
        role="region"
        aria-label={en ? "Circle times" : "أوقات المقرأة"}
      >
        <div className="circles__track" style={marquee ? { animationDuration: speed + "s" } : undefined}>
          <div ref={setRef} className="circles__set">
            {circles.map((c) => <CircleCard key={c.id} c={c} en={en} />)}
          </div>
          {marquee && (
            <div className="circles__set" aria-hidden="true">
              {circles.map((c) => <CircleCard key={"d" + c.id} c={c} en={en} hidden />)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
