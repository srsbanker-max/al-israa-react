import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { TARAJIM, tarajimById } from "../lib/qiraatTarajim.js";

export default function QiraatTarajim() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [openId, setOpenId] = useState(() => {
    const m = String(window.location.hash || "").match(/^#tarajim\/([\w-]+)/);
    return m?.[1] && tarajimById(m[1]) ? m[1] : null;
  });
  const article = openId ? tarajimById(openId) : null;

  useEffect(() => {
    function applyHash() {
      const hash = String(window.location.hash || "");
      const m = hash.match(/^#tarajim(?:\/([\w-]+))?$/);
      if (!m) return;
      const id = m[1];
      setOpenId(id && tarajimById(id) ? id : null);
    }
    window.addEventListener("hashchange", applyHash);
    window.addEventListener("popstate", applyHash);
    return () => {
      window.removeEventListener("hashchange", applyHash);
      window.removeEventListener("popstate", applyHash);
    };
  }, []);

  function open(id) {
    setOpenId(id);
    window.history.pushState(null, "", `#tarajim/${id}`);
    document.getElementById("tarajim")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function back() {
    setOpenId(null);
    window.history.pushState(null, "", "#tarajim");
  }

  return (
    <section id="tarajim" className="section tarajim">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("tarajim", "eyebrow", en, home) || (en ? "The qira'at" : "القراءات القرآنية")}</span>
          <h2 className="section__title">{homeText("tarajim", "title", en, home) || (en ? "Usul and biographies of the reciters" : "أصول وتراجم القراء")}</h2>
          <p className="section__lead">
            {homeText("tarajim", "lead", en, home)
              || (en
                ? "Short biographies and usul notes from the well-known reports in Ghayat al-Nihayah and al-Nashr — original academy text, not copied from other sites."
                : "تراجم مختصرة وأصول الروايات من المشهور في غاية النهاية والنشر لابن الجزري — نصّ المقرأة، لا نَسخًا من مواقع أخرى.")}
          </p>
        </Reveal>

        {article ? (
          <article className="tarajim__article">
            <button type="button" className="tarajim__back" onClick={back}>
              {en ? "← All entries" : "أصول وتراجم القراء ←"}
            </button>
            <h3 className="tarajim__article-title">{en ? article.en : article.ar}</h3>
            {(en ? article.parasEn : article.parasAr).map((p, i) => (
              <p key={i} className="tarajim__p">{p}</p>
            ))}
            <p className="tarajim__src">
              {en
                ? "Sources: Ibn al-Jazari, Ghayat al-Nihayah and al-Nashr; standard usul of the ten readings."
                : "المصادر: ابن الجزري، غاية النهاية في طبقات القرّاء، والنشر في القراءات العشر، وما استقرّ في أصول العشر."}
            </p>
          </article>
        ) : (
          <div className="tarajim__list">
            {TARAJIM.map((t) => (
              <button key={t.id} type="button" className="tarajim__item" onClick={() => open(t.id)}>
                <span className="tarajim__item-title">{en ? t.en : t.ar}</span>
                <span className="tarajim__item-meta">{en ? "From Ghayat al-Nihayah / al-Nashr" : "من غاية النهاية والنشر"}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
