import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { loadManagement } from "../lib/data.js";
import Store from "../lib/store.js";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Management() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [data, setData] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      loadManagement()
        .then((d) => { if (alive) { setData(Array.isArray(d) ? d : []); setLoaded(true); } })
        .catch(() => {
          if (alive) { setData(Store.getManagement()); setLoaded(true); }
        });
    };
    refresh();
    const onUp = () => refresh();
    window.addEventListener("israa-management-update", onUp);
    window.addEventListener("focus", onUp);
    return () => {
      alive = false;
      window.removeEventListener("israa-management-update", onUp);
      window.removeEventListener("focus", onUp);
    };
  }, []);

  return (
    <section id="management" className="section management">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("management", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("management", "title", en, home)}</h2>
          <p className="section__lead">{homeText("management", "subtitle", en, home)}</p>
        </Reveal>
        <div className="teachers__grid">
          {loaded && !data.length && (
            <p className="schedule__empty">{en ? "Management members will appear here after the supervisor adds them from the admin panel." : "يضيف المشرف العام أو نائبه أعضاء الإدارة من لوحة الإدارة ← المقرأة ← الإدارة."}</p>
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
