import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { fixArabicSpelling } from "../lib/arabicSpelling.js";

function pattern() {
  return (
    <svg className="license__pattern" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <pattern id="lic-geo" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="20" height="20" fill="none" />
          <path d="M10 0 L20 10 L10 20 L0 10 Z" fill="none" stroke="#3f7d5e" strokeWidth="1.4" />
          <circle cx="10" cy="10" r="2.4" fill="#3f7d5e" />
        </pattern>
      </defs>
      <rect width="120" height="120" fill="url(#lic-geo)" opacity="0.55" />
    </svg>
  );
}

function LicenseDoc({ settings, en, home }) {
  const name = fixArabicSpelling(settings.academyName || "أكاديمية و مقرأة الإسراء العالمية");
  return (
    <div className="license-doc">
      {pattern()}
      <div className="license-doc__seal-mini">۝</div>
      <div className="license-doc__basmala">{homeText("license", "basmala", en, home)}</div>
      <div className="license-doc__pill">{homeText("license", "pill", en, home)}</div>
      <div className="license-doc__body">
        <p>{homeText("license", "body1", en, home)}</p>
        <p>{homeText("license", "body2", en, home)}</p>
        <p className="license-doc__name">«{name}»</p>
        <p className="license-doc__num">{homeText("license", "permitNum", en, home)}</p>
        <p>{homeText("license", "closing", en, home)}</p>
      </div>
      <div className="license-doc__foot">
        <div className="license-doc__dates">
          <span>{homeText("license", "issued", en, home)}</span>
          <span>{homeText("license", "expires", en, home)}</span>
        </div>
        <div className="license-doc__stamp">✺</div>
      </div>
    </div>
  );
}

export default function License({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const [zoom, setZoom] = useState(false);
  const hint = homeText("license", "hint", en, home);

  return (
    <section id="license" className="section license">
      <div className="container license__wrap">
        <Reveal className="license__card">
          <button type="button" className="license__frame" onClick={() => setZoom(true)} aria-label={hint}>
            <LicenseDoc settings={settings} en={en} home={home} />
            <span className="license__hint">{hint}</span>
          </button>
          <div className="license__caption">
            <div className="license__badge">✦</div>
            <h2 className="license__title">{homeText("license", "title", en, home)}</h2>
            <p className="license__sub">{homeText("license", "sub", en, home)}</p>
          </div>
        </Reveal>
      </div>

      {zoom && (
        <div className="license__lightbox" onClick={(e) => { if (e.target === e.currentTarget) setZoom(false); }}>
          <button type="button" className="license__close" onClick={() => setZoom(false)} aria-label="إغلاق">✕</button>
          <div className="license__zoomed">
            <LicenseDoc settings={settings} en={en} home={home} />
          </div>
        </div>
      )}
    </section>
  );
}
