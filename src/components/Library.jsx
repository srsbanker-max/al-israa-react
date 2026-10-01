import { useEffect, useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { loadLibrary } from "../lib/data.js";
import { resolveLibraryHref, isExternalLibraryUrl, isLibraryDriveUrl, isLibraryPdfLink } from "../lib/library.js";
import { getPdfObjectUrl } from "../lib/pdfStorage.js";

function LibraryCardBtn({ item, en }) {
  const [href, setHref] = useState(() => resolveLibraryHref(item));
  const [loading, setLoading] = useState(!!item.pdfRef);
  const label = en ? (item.ctaEn || item.cta || "Open") : (item.cta || "افتح");

  useEffect(() => {
    const publicUrl = String(item.url || "").trim();
    const hasPublic = /^https?:\/\//i.test(publicUrl) || publicUrl.startsWith("/uploads/");
    if (!item.pdfRef || hasPublic) {
      setHref(resolveLibraryHref(item));
      setLoading(false);
      return;
    }
    let blobUrl = "";
    let alive = true;
    setLoading(true);
    getPdfObjectUrl(item.pdfRef).then((u) => {
      blobUrl = u;
      if (alive) { setHref(u); setLoading(false); }
    }).catch(() => {
      if (alive) { setHref(resolveLibraryHref(item)); setLoading(false); }
    });
    return () => {
      alive = false;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [item.pdfRef, item.url]);

  if (loading) {
    return <span className="btn btn--gold-outline btn--sm library-card__btn muted">{en ? "Loading…" : "جارٍ التحميل…"}</span>;
  }

  const fromPdf = Boolean(item.pdfRef);
  const fromDrive = isLibraryDriveUrl(item.url);
  const external = fromPdf || fromDrive || isExternalLibraryUrl(href);
  const isPdf = fromPdf || isLibraryPdfLink(item.url || href);
  const useDownload = isPdf && !fromDrive && (item.pdfName || /\.pdf(\?|$)/i.test(item.url || ""));

  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="btn btn--gold-outline btn--sm library-card__btn"
      {...(useDownload ? { download: item.pdfName || true } : {})}
    >
      {label} ↗
    </a>
  );
}

export default function Library() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    const refresh = () => loadLibrary().then((d) => {
      if (alive) { setItems(Array.isArray(d) ? d : []); setLoaded(true); }
    });
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("israa-library-update", refresh);
    return () => {
      alive = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("israa-library-update", refresh);
    };
  }, []);

  return (
    <section id="library" className="section library">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("library", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("library", "title", en, home)}</h2>
          <p className="section__lead">{homeText("library", "lead", en, home)}</p>
        </Reveal>
        <div className="cards">
          {!loaded ? (
            <p className="schedule__empty">{en ? "Loading…" : "جارٍ التحميل…"}</p>
          ) : !items.length ? (
            <p className="schedule__empty">{en ? "Resources will be added soon." : "سيُضاف المحتوى قريبًا بإذن الله."}</p>
          ) : items.map((r) => (
            <Reveal as="article" className="card library-card" key={r.id || r.ar}>
              <div className="card__icon">{r.icon || "📚"}</div>
              <h3 className="card__title">{en ? (r.en || r.ar) : r.ar}</h3>
              <p className="card__text">{en ? (r.enT || r.arT) : r.arT}</p>
              <LibraryCardBtn item={r} en={en} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
