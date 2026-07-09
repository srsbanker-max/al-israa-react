import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

const ICONS = {
  vision: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ),
  mission: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /><path d="M9 7h7M9 11h7" />
    </svg>
  ),
  goals: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  ),
};

const ICON_BY_ID = { vision: ICONS.vision, mission: ICONS.mission, goals: ICONS.goals };

export default function VisionMission() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const v = home.vision || {};
  const cards = Array.isArray(v.cards) ? v.cards : [];

  return (
    <section id="vision" className="section vmgoals">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <h2 className="section__title">{homeText("vision", "title", en, home)}</h2>
          <div className="vmgoals__divider"><span>۝</span></div>
        </Reveal>
        <div className="cards vmgoals__cards">
          {cards.map((c) => (
            <Reveal as="article" className="card vmgoals__card" key={c.id || c.titleAr}>
              <div className="vmgoals__icon">{ICON_BY_ID[c.id] || ICONS.vision}</div>
              <h3 className="card__title">{en ? (c.titleEn || c.titleAr) : c.titleAr}</h3>
              <p className="card__text">{en ? (c.bodyEn || c.bodyAr) : c.bodyAr}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
