import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Faq() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const f = home.faq || {};
  const items = Array.isArray(f.items) ? f.items : [];
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="section faq">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("faq", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("faq", "title", en, home)}</h2>
          <p className="section__lead">{homeText("faq", "lead", en, home)}</p>
        </Reveal>
        <div className="faq__list">
          {items.map((q, i) => (
            <Reveal as="div" className={"faq__item" + (open === i ? " open" : "")} key={q.id || q.en || i}>
              <button type="button" className="faq__q" onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{en ? (q.en || q.ar) : q.ar}</span>
                <span className="faq__icon">{open === i ? "−" : "+"}</span>
              </button>
              <div className="faq__a"><p>{en ? (q.enA || q.arA) : q.arA}</p></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
