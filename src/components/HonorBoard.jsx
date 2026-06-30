import { useEffect, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { loadHonors } from "../lib/data.js";
import { printNode } from "../lib/printNode.js";
import HonorCertificate from "./HonorCertificate.jsx";
import { useApp } from "../context/AppContext.jsx";

export default function HonorBoard() {
  const { lang } = useApp();
  const en = lang === "en";
  const [honors, setHonors] = useState([]);
  const [zoom, setZoom] = useState(null);
  const settings = Store.getSettings();
  const printRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadHonors().then((d) => { if (alive) setHonors(Array.isArray(d) ? d : []); });
    return () => { alive = false; };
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
          <span className="eyebrow">{en ? "Honor board" : "لوحة الشرف"}</span>
          <h2 className="section__title">{en ? "Our students' honor board" : "لوحة شرف أبنائنا في مقرأة الإسراء"}</h2>
          <p className="section__lead">{en ? "Names that shone with diligence and excellence — may Allah bless them." : "أسماءٌ أشرقت بالاجتهاد والتميّز، نكرّمها بشهادات شكرٍ وتقدير. بارك الله فيهم."}</p>
        </Reveal>

        {honors.length === 0 ? (
          <Reveal className="honor__empty">{en ? "Certificates will be published here soon, God willing." : "ستُنشر شهادات التكريم هنا قريبًا بإذن الله."}</Reveal>
        ) : (
          <div className="honor__grid">
            {honors.map((h) => (
              <Reveal as="figure" className="honor-cert-card" key={h.id} onClick={() => setZoom(h)}>
                <HonorCertificate honor={h} settings={settings} />
                <figcaption className="honor-cert-card__cap">
                  <strong>{h.name}</strong>
                  <span>🔍 {en ? "View certificate" : "عرض الشهادة"}</span>
                </figcaption>
              </Reveal>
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
