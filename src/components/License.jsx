import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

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

function LicenseDoc({ settings, en }) {
  const name = settings.academyName || "مقرأة الإسراء العالمية";
  return (
    <div className="license-doc">
      {pattern()}
      <div className="license-doc__seal-mini">۝</div>
      <div className="license-doc__basmala">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
      <div className="license-doc__pill">{en ? "Circle opening permit" : "تصريح افتتاح حلقة"}</div>
      <div className="license-doc__body">
        <p>{en ? "All praise is due to Allah, and peace and blessings be upon the Messenger of Allah. To proceed:" : "الحمد لله والصلاة والسلام على رسول الله، أما بعد:"}</p>
        <p>{en ? `An accredited body has approved the issuance of a remote teaching permit for` : `فقد تقرّر بعد استيفاء الشروط إصدار تصريحٍ رسميٍّ للتعليم عن بُعد لـ`}</p>
        <p className="license-doc__name">«{name}»</p>
        <p className="license-doc__num">{en ? "Permit No. (76016)" : "رقم التصريح (٧٦٠١٦)"}</p>
        <p>{en ? "We ask Allah for success, guidance, and rectitude." : "هذا، ونسأل الله التوفيق والإعانة والسداد ،،،"}</p>
      </div>
      <div className="license-doc__foot">
        <div className="license-doc__dates">
          <span>{en ? "Issued: 1447/05/06 AH" : "تاريخ الإصدار: ١٤٤٧/٠٥/٠٦هـ"}</span>
          <span>{en ? "Expires: 1449/05/06 AH" : "تاريخ الانتهاء: ١٤٤٩/٠٥/٠٦هـ"}</span>
        </div>
        <div className="license-doc__stamp">✺</div>
      </div>
    </div>
  );
}

export default function License({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const [zoom, setZoom] = useState(false);

  return (
    <section id="license" className="section license">
      <div className="container license__wrap">
        <Reveal className="license__card">
          <button type="button" className="license__frame" onClick={() => setZoom(true)} aria-label={en ? "Enlarge" : "اضغط للتكبير"}>
            <LicenseDoc settings={settings} en={en} />
            <span className="license__hint">{en ? "Click to enlarge" : "اضغط للتكبير"}</span>
          </button>
          <div className="license__caption">
            <div className="license__badge">✦</div>
            <h2 className="license__title">{en ? "Officially accredited license" : "ترخيص رسمي معتمد"}</h2>
            <p className="license__sub">{en ? "Accredited for teaching and memorizing the Holy Quran" : "معتمدةٌ لتعليم وتحفيظ القرآن الكريم"}</p>
          </div>
        </Reveal>
      </div>

      {zoom && (
        <div className="license__lightbox" onClick={(e) => { if (e.target === e.currentTarget) setZoom(false); }}>
          <button type="button" className="license__close" onClick={() => setZoom(false)} aria-label="إغلاق">✕</button>
          <div className="license__zoomed">
            <LicenseDoc settings={settings} en={en} />
          </div>
        </div>
      )}
    </section>
  );
}
