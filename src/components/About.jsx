import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { fmtNumPlus } from "../lib/format.js";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function About() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const a = home.about || {};
  const w = home.word || {};
  const bullets = Array.isArray(a.bullets) ? a.bullets : [];
  const wordText = (en ? w.textEn : w.textAr) || w.textAr || "";

  return (
    <section id="about" className="section about">
      <div className="container about__grid">
        <Reveal className="about__media">
          <div className="about__frame">
            <img src="/assets/logo.png" alt="شعار المقرأة" className="about__img" />
          </div>
          <div className="about__badge">
            <span className="about__badge-num">{fmtNumPlus(Number(a.badgeNum) || 15, en)}</span>
            <span className="about__badge-text">{en ? (a.badgeEn || a.badgeAr) : a.badgeAr}</span>
          </div>
        </Reveal>
        <Reveal className="about__content">
          <span className="eyebrow">{homeText("about", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("about", "title", en, home)}</h2>
          <p className="section__lead">{homeText("about", "lead", en, home)}</p>
          <ul className="about__list">
            {bullets.map((b) => (
              <li key={b.id || b.labelAr}>
                <strong>{en ? (b.labelEn || b.labelAr) : b.labelAr}</strong>{" "}
                {en ? (b.textEn || b.textAr) : b.textAr}
              </li>
            ))}
          </ul>
          {wordText.trim() && (
            <div className="about__word">
              <h3 className="about__word-title">{en ? (w.titleEn || w.titleAr) : w.titleAr}</h3>
              <p className="about__word-text">{wordText}</p>
            </div>
          )}
          <a href="#contact" className="btn btn--gold-outline">{homeText("about", "cta", en, home)}</a>
        </Reveal>
      </div>
    </section>
  );
}
