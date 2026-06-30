import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { loadBlog } from "../lib/data.js";
import { useApp } from "../context/AppContext.jsx";

const excerpt = (s, n = 150) => {
  const t = String(s || "").trim();
  return t.length > n ? t.slice(0, n).trim() + "…" : t;
};

export default function Blog() {
  const { lang } = useApp();
  const en = lang === "en";
  const [posts, setPosts] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let alive = true;
    loadBlog().then((d) => { if (alive) setPosts(Array.isArray(d) ? d : []); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setOpen(null); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section id="blog" className="section blog">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Blog" : "المدوّنة"}</span>
          <h2 className="section__title">{en ? "Important and varied articles" : "مقالاتٌ مهمةٌ ومتنوّعة"}</h2>
          <p className="section__lead">{en ? "Selected reads in reflection, memorization, tajweed, and motivation — by our team and supervisors." : "قراءاتٌ مختارةٌ في التدبّر والحفظ والتجويد والهمّة، بأقلام فريق المقرأة ومشرفيها."}</p>
        </Reveal>

        {posts.length === 0 ? (
          <Reveal className="honor__empty">{en ? "Articles will be published here soon, God willing." : "ستُنشر المقالات هنا قريبًا بإذن الله."}</Reveal>
        ) : (
          <div className="cards">
            {posts.map((p) => (
              <Reveal as="article" className="card blog-card" key={p.id} onClick={() => setOpen(p)} style={{ cursor: "pointer" }}>
                {p.image && <div className="blog-card__img"><img src={p.image} alt={p.title} /></div>}
                <div className="blog-card__top">
                  <span className="blog-card__cat">{p.cat || (en ? "Article" : "مقال")}</span>
                  {p.date && <span className="blog-card__date">{p.date}</span>}
                </div>
                <h3 className="card__title">{p.title}</h3>
                <p className="card__text">{excerpt(p.body)}</p>
                {p.author && <span className="blog-card__author">✍ {p.author}</span>}
                <span className="blog-card__more">{en ? "Read more →" : "اقرأ المزيد ←"}</span>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {open && (
        <div className="blog__reader" onClick={() => setOpen(null)}>
          <article className="blog__reader-inner" onClick={(e) => e.stopPropagation()}>
            <button className="blog__reader-x" onClick={() => setOpen(null)} aria-label={en ? "Close" : "إغلاق"}>✕</button>
            {open.image && <div className="blog__reader-img"><img src={open.image} alt={open.title} /></div>}
            <div className="blog__reader-meta">
              <span className="blog-card__cat">{open.cat || (en ? "Article" : "مقال")}</span>
              {open.date && <span className="blog-card__date">{open.date}</span>}
            </div>
            <h3 className="blog__reader-title">{open.title}</h3>
            {open.author && <p className="blog__reader-author">✍ {open.author}</p>}
            <div className="blog__reader-body">
              {String(open.body || "").split(/\n+/).map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
