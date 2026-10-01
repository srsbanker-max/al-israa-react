import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadHonors } from "../lib/data.js";
import { printNode } from "../lib/printNode.js";
import HonorCertificate from "./HonorCertificate.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function HonorBoard() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [honors, setHonors] = useState([]);
  const [zoom, setZoom] = useState(null);
  const settings = Store.getSettings();
  const printRef = useRef(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      loadHonors()
        .then((d) => { if (alive) setHonors(Array.isArray(d) ? d : []); })
        .catch(() => { if (alive) setHonors(Store.getHonors()); });
    };
    refresh();
    const onUp = () => refresh();
    window.addEventListener("israa-honors-update", onUp);
    window.addEventListener("focus", onUp);
    return () => {
      alive = false;
      window.removeEventListener("israa-honors-update", onUp);
      window.removeEventListener("focus", onUp);
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setZoom(null); };
    if (zoom) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoom]);

  return (
    <section id="honor" className="section honor">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{homeText("honor", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("honor", "title", en, home)}</h2>
          <p className="section__lead">{homeText("honor", "lead", en, home)}</p>
        </Reveal>

        {honors.length === 0 ? (
          <Reveal className="honor__empty">{en ? "Certificates will be published here soon, God willing." : "ستُنشر شهادات التكريم هنا قريبًا بإذن الله."}</Reveal>
        ) : (
          <div className="honor__gallery">
            {honors.map((h) => (
              <figure
                className="honor__cert"
                key={h.id}
                role="button"
                tabIndex={0}
                aria-label={en ? `View certificate for ${h.name}` : `عرض شهادة ${h.name}`}
                onClick={() => setZoom(h)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setZoom(h); }
                }}
              >
                <HonorCertificate honor={h} settings={settings} />
                <figcaption className="honor__cert-hint">
                  {en ? "Click to enlarge · Print / Save PDF" : "اضغط للتكبير · طباعة / حفظ PDF"}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {zoom && (
        <div className="honor__lightbox" onClick={() => setZoom(null)}>
          <div className="honor__lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <HonorCertificate ref={printRef} honor={zoom} settings={settings} full />
            <div className="honor__lightbox-actions">
              <button className="btn btn--gold btn--sm" onClick={() => printNode(printRef.current, "شهادة " + (zoom.name || ""))}>
                🖨️ {en ? "Print / Save PDF" : "طباعة / حفظ PDF"}
              </button>
              <button className="btn btn--gold-outline btn--sm" onClick={() => setZoom(null)}>
                {en ? "Close" : "إغلاق"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
