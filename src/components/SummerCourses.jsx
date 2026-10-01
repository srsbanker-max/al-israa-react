import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { goToRegister } from "../lib/goRegister.js";

export default function SummerCourses() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const s = home.summer || {};
  const courses = Array.isArray(s.items) ? s.items : [];

  return (
    <section id="summer" className="section summer">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("summer", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("summer", "title", en, home)}</h2>
          <p className="section__lead">{homeText("summer", "lead", en, home)}</p>
        </Reveal>
        <div className="cards">
          {courses.map((c) => {
            const program = c.ar || c.en || "";
            const openRegister = () => goToRegister({ program, role: "student" });
            return (
            <Reveal
              as="article"
              className="card summer-card"
              key={c.id || c.en}
              onClick={openRegister}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openRegister();
                }
              }}
            >
              <div className="card__icon">{c.icon}</div>
              <h3 className="card__title">{en ? c.en : c.ar}</h3>
              <p className="card__text">{en ? c.enT : c.arT}</p>
              <div className="summer-card__meta">
                <span>⏱ {en ? c.durEn : c.dur}</span>
                <span>📊 {en ? c.levelEn : c.level}</span>
              </div>
              <button
                type="button"
                className="btn btn--gold-outline btn--sm summer-card__btn"
                onClick={(e) => { e.stopPropagation(); openRegister(); }}
              >
                {homeText("summer", "btn", en, home) || (en ? "Register" : "سجّل الآن")}
              </button>
            </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
