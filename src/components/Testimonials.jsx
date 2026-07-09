import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Testimonials() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const t = home.testimonials || {};
  const quotes = Array.isArray(t.quotes) ? t.quotes : [];

  return (
    <section id="testimonials" className="section testimonials">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("testimonials", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("testimonials", "title", en, home)}</h2>
        </Reveal>
        <div className="cards">
          {quotes.map((q) => (
            <Reveal as="figure" className="quote" key={q.id || q.name}>
              <blockquote>{en ? q.en : q.ar}</blockquote>
              <figcaption>
                <span className="quote__avatar">{q.a}</span>
                <div><strong>{en ? (q.nameEn || q.name) : q.name}</strong><span>{en ? (q.whoEn || q.who) : q.who}</span></div>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
