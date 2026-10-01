import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import ContentLibraryCardBtn from "./ContentLibraryCardBtn.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { CONTENT_LIBRARY_SECTIONS } from "../lib/contentLibrarySections.js";
import { loadQuranReflections, loadMemorizerSamples, loadIsnadReadings } from "../lib/data.js";

const LOADERS = {
  reflections: loadQuranReflections,
  memorizers: loadMemorizerSamples,
  isnad: loadIsnadReadings,
};

export default function ContentLibrarySection({ sectionKey }) {
  const cfg = CONTENT_LIBRARY_SECTIONS[sectionKey];
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!cfg) return undefined;
    let alive = true;
    const load = LOADERS[sectionKey];
    const refresh = () => load().then((d) => {
      if (alive) { setItems(Array.isArray(d) ? d : []); setLoaded(true); }
    });
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener(cfg.updateEvent, refresh);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener(cfg.updateEvent, refresh);
    };
  }, [sectionKey, cfg]);

  if (!cfg) return null;
  const homeKey = cfg.homeKey;

  return (
    <section id={cfg.sectionId} className="section library content-library">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText(homeKey, "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText(homeKey, "title", en, home)}</h2>
          <p className="section__lead">{homeText(homeKey, "lead", en, home)}</p>
        </Reveal>
        <div className="cards">
          {!loaded ? (
            <p className="schedule__empty">{en ? "Loading…" : "جارٍ التحميل…"}</p>
          ) : !items.length ? (
            <p className="schedule__empty">{en ? cfg.emptyEn : cfg.emptyAr}</p>
          ) : items.map((r) => (
            <Reveal as="article" className="card library-card" key={r.id || r.ar}>
              <div className="card__icon">{r.icon || cfg.defaultIcon}</div>
              <h3 className="card__title">{en ? (r.en || r.ar) : r.ar}</h3>
              <p className="card__text">{en ? (r.enT || r.arT) : r.arT}</p>
              <ContentLibraryCardBtn item={r} en={en} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
