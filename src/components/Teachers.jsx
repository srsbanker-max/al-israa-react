import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Teachers() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const t = home.teachers || {};
  const items = Array.isArray(t.items) ? t.items : [];

  return (
    <section id="teachers" className="section teachers">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("teachers", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("teachers", "title", en, home)}</h2>
          <p className="section__lead">{homeText("teachers", "lead", en, home)}</p>
        </Reveal>
        <div className="teachers__grid">
          {items.map((teacher) => (
            <Reveal as="article" className="teacher" key={teacher.id || teacher.name}>
              <div className="teacher__avatar">{teacher.avatar || (teacher.name || "؟").trim().charAt(0)}</div>
              <h3 className="teacher__name">{en ? (teacher.nameEn || teacher.name) : teacher.name}</h3>
              <p className="teacher__role">{en ? (teacher.roleEn || teacher.role) : teacher.role}</p>
              <p className="teacher__bio">{en ? (teacher.bioEn || teacher.bio) : teacher.bio}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
