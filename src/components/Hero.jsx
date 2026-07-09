import Reveal from "./Reveal.jsx";
import Counter from "./Counter.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Hero() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const h = home.hero || {};
  const stats = Array.isArray(h.stats) ? h.stats : [];

  return (
    <section id="hero" className="hero">
      <div className="hero__bg" aria-hidden="true" />
      <div className="hero__pattern" aria-hidden="true" />
      <Reveal className="container hero__inner">
        <img src="/assets/logo.png" alt="شعار مقرأة الإسراء العالمية" className="hero__logo" />
        <p className="hero__eyebrow">{homeText("hero", "eyebrow", en, home)}</p>
        <h1 className="hero__title">{homeText("hero", "title", en, home)}</h1>
        <p className="hero__subtitle">{homeText("hero", "subtitle", en, home)}</p>
        <div className="hero__actions">
          <a href="#register" className="btn btn--gold">{homeText("hero", "ctaPrimary", en, home)}</a>
          <a href="#programs" className="btn btn--ghost">{homeText("hero", "ctaSecondary", en, home)}</a>
        </div>
        <div className="hero__stats">
          {stats.map((s) => (
            <div className="stat" key={s.id || s.en}>
              <Counter key={lang + (s.id || s.n)} target={Number(s.n) || 0} en={en} />
              <span className="stat__label">{en ? (s.en || s.ar) : s.ar}</span>
            </div>
          ))}
        </div>
      </Reveal>
      <a href="#about" className="hero__scroll" aria-label={en ? "Scroll down" : "انزل للأسفل"}><span /></a>
    </section>
  );
}
