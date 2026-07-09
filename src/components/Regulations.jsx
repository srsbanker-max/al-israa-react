import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Regulations() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const r = home.regulations || {};
  const items = Array.isArray(r.items) ? r.items : [];

  return (
    <section id="rules" className="section rules">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("regulations", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("regulations", "title", en, home)}</h2>
          <p className="section__lead">{homeText("regulations", "lead", en, home)}</p>
        </Reveal>
        <div className="rules__list">
          {items.map((item, i) => (
            <Reveal as="div" className="rule-item" key={item.id || item.en}>
              <div className="rule-item__num">{i + 1}</div>
              <div>
                <h3 className="rule-item__title">{en ? item.en : item.ar}</h3>
                <p className="rule-item__text">{en ? item.enT : item.arT}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
