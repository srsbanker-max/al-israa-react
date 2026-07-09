import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText, blockText, blockList } from "../lib/homeContent.js";

export default function Policies() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const p = home.policies || {};
  const sections = Array.isArray(p.sections) ? p.sections : [];

  return (
    <section id="policies" className="section policies">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <div className="policies__badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18M5 7h14M7 7l-3 6a3 3 0 0 0 6 0L7 7Zm10 0-3 6a3 3 0 0 0 6 0l-3-6ZM8 21h8"/></svg>
          </div>
          <h2 className="section__title">{homeText("policies", "title", en, home)}</h2>
          <p className="section__lead">{homeText("policies", "lead", en, home)}</p>
        </Reveal>

        <Reveal className="policies__card">
          <div className="policies__pill">{homeText("policies", "pill", en, home)}</div>

          {sections.map((s) => {
            const intro = blockText(s, "intro", en);
            const sub = blockText(s, "sub", en);
            const note = blockText(s, "note", en);
            const list = blockList(s, en);
            return (
              <div className="policies__block" key={s.id || s.en}>
                <h3 className="policies__h">{en ? s.en : s.ar}</h3>
                {intro && <p className="policies__p">{intro}</p>}
                {list.length > 0 && !sub && (
                  <ul className="policies__list">{list.map((it, i) => <li key={i}>{it}</li>)}</ul>
                )}
                {sub && (
                  <>
                    <p className="policies__sub">{sub}</p>
                    <ul className="policies__list">{list.map((it, i) => <li key={i}>{it}</li>)}</ul>
                  </>
                )}
                {note && <p className="policies__note">{note}</p>}
              </div>
            );
          })}

          <div className="policies__closing">
            <strong>✦ {homeText("policies", "closing", en, home)}</strong>
            <span>{homeText("policies", "closingSub", en, home)}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
