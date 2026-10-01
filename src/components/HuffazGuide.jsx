import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText, blockText, blockList } from "../lib/homeContent.js";

function splitItem(text) {
  const s = String(text || "");
  const i = s.indexOf(":");
  if (i <= 0 || i > 60) return { head: "", body: s };
  return { head: s.slice(0, i).trim(), body: s.slice(i + 1).trim() };
}

export default function HuffazGuide() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const h = home.huffaz || {};
  const sections = (Array.isArray(h.sections) ? h.sections : []).filter((s) => blockList(s, en).length || blockText(s, "intro", en));
  const [active, setActive] = useState(0);

  if (!sections.length) return null;
  const idx = Math.min(active, sections.length - 1);
  const cur = sections[idx];
  const list = blockList(cur, en);
  const intro = blockText(cur, "intro", en);
  const note = blockText(cur, "note", en);

  return (
    <section id="huffaz" className="section huffaz">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <span className="eyebrow">{homeText("huffaz", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("huffaz", "title", en, home)}</h2>
          <p className="section__lead">{homeText("huffaz", "lead", en, home)}</p>
        </Reveal>

        {sections.length > 1 && (
          <div className="huffaz__tabs" role="tablist">
            {sections.map((s, i) => (
              <button
                key={s.id || i}
                type="button"
                role="tab"
                aria-selected={i === idx}
                className={"huffaz__tab" + (i === idx ? " is-active" : "")}
                onClick={() => setActive(i)}
              >
                {(en ? s.en : s.ar) || s.ar}
                <span className="huffaz__count">{blockList(s, en).length}</span>
              </button>
            ))}
          </div>
        )}

        <Reveal className="huffaz__panel" key={cur.id || idx}>
          <h3 className="huffaz__h">{(en ? cur.en : cur.ar) || cur.ar}</h3>
          {intro && <p className="huffaz__intro">{intro}</p>}
          <ol className="huffaz__list">
            {list.map((it, i) => {
              const { head, body } = splitItem(it);
              return (
                <li className="huffaz__item" key={i}>
                  <span className="huffaz__num">{i + 1}</span>
                  <p>{head && <strong>{head}: </strong>}{body}</p>
                </li>
              );
            })}
          </ol>
          {note && <p className="huffaz__note">{note}</p>}
        </Reveal>
      </div>
    </section>
  );
}
