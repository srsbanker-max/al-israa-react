import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function IslamicLinks() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const l = home.links || {};
  const items = Array.isArray(l.items) ? l.items : [];

  return (
    <section id="links" className="section ilinks">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("links", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("links", "title", en, home)}</h2>
          <p className="section__lead">{homeText("links", "lead", en, home)}</p>
        </Reveal>
        <div className="ilinks__grid">
          {items.map((link) => (
            <Reveal as="a" className="ilink" key={link.id || link.en} href={link.url} target="_blank" rel="noreferrer">
              <span className="ilink__icon">{link.icon}</span>
              <span className="ilink__body">
                <span className="ilink__title">{en ? link.en : link.ar}</span>
                <span className="ilink__text">{en ? link.enT : link.arT}</span>
              </span>
              <span className="ilink__arrow">↗</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
