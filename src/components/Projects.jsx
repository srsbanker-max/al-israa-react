import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Projects() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const p = home.projects || {};
  const items = Array.isArray(p.items) ? p.items : [];

  return (
    <section id="projects" className="section projects-sec">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("projects", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("projects", "title", en, home)}</h2>
          <p className="section__lead">{homeText("projects", "lead", en, home)}</p>
        </Reveal>
        <div className="cards">
          {items.map((proj) => (
            <Reveal as="article" className="card project-card" key={proj.id || proj.en}>
              <div className="card__icon">{proj.icon || "📌"}</div>
              <span className="project-card__tag">{en ? (proj.tagEn || proj.tag) : proj.tag}</span>
              <h3 className="card__title">{en ? (proj.en || proj.ar) : proj.ar}</h3>
              <p className="card__text">{en ? (proj.enT || proj.arT) : proj.arT}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
