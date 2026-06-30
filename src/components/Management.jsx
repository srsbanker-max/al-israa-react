import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { loadManagement } from "../lib/data.js";
import { useApp } from "../context/AppContext.jsx";

export default function Management({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const [data, setData] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    loadManagement().then((d) => { if (alive) { setData(d); setLoaded(true); } });
    return () => { alive = false; };
  }, []);

  return (
    <section id="management" className="section management">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "The team" : settings.mgmtEyebrow}</span>
          <h2 className="section__title">{en ? "Academy management" : settings.mgmtTitle}</h2>
          <p className="section__lead">{en ? "The management team overseeing the workflow and teaching quality at Al-Israa Global Quran Academy." : settings.mgmtSubtitle}</p>
        </Reveal>
        <div className="teachers__grid">
          {loaded && !data.length && (
            <p className="schedule__empty">{en ? "Management members will be added soon." : "سيتم إضافة أعضاء الإدارة قريبًا."}</p>
          )}
          {data.map((m) => (
            <article className="teacher reveal in" key={m.id || m.name}>
              <div className="teacher__avatar">{(m.name || "؟").trim().charAt(0)}</div>
              <h3 className="teacher__name">{m.name || ""}</h3>
              <p className="teacher__role">{m.role || ""}</p>
              {m.phone && (
                <a className="teacher__phone" href={"tel:" + String(m.phone).replace(/\s/g, "")}>{m.phone}</a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
