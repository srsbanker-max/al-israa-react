import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const I = {
  memorize: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>,
  recite: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>,
  review: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>,
  tajweed: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 1.9 4.6L18 9l-4.1 1.4L12 15l-1.9-4.6L6 9l4.1-1.4Z"/><path d="M18.5 14.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6Z"/></svg>,
  beginner: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M7 20c0-4 2-7 7-7M11 20c0-6 4-10 10-10-1 6-5 9-9 9"/><path d="M11 20v-2"/></svg>,
  paths: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/></svg>,
};

const ITEMS = [
  { icon: I.memorize, ar: "تحفيظ القرآن الكريم", en: "Quran memorization", arT: "مساراتٌ منهجيةٌ لحفظ كتاب الله كاملًا أو أجزاءٍ منه.", enT: "Structured paths to memorize the whole Quran or parts of it." },
  { icon: I.recite, ar: "تصحيح التلاوة", en: "Recitation correction", arT: "ضبط الأداء القرآني وتصحيح المخارج والصفات.", enT: "Refining recitation and correcting articulation and attributes." },
  { icon: I.review, ar: "مراجعة المحفوظ", en: "Revision of memorized", arT: "برامج مراجعةٍ مكثّفةٍ للمتقنين لتثبيت الحفظ.", enT: "Intensive revision programs to firmly retain what's memorized." },
  { icon: I.tajweed, ar: "أحكام التجويد", en: "Tajweed rules", arT: "دروسٌ نظريةٌ وتطبيقيةٌ في علم التجويد.", enT: "Theoretical and practical lessons in the science of tajweed." },
  { icon: I.beginner, ar: "برامج المبتدئين", en: "Beginners' programs", arT: "تأسيسٌ صحيحٌ في القراءة من الصفر (القاعدة النورانية).", enT: "A solid reading foundation from scratch (Al-Qaida Al-Nooraniyah)." },
  { icon: I.paths, ar: "المسارات التعليمية", en: "Learning tracks", arT: "مساراتٌ تناسب مختلف الأعمار والمستويات.", enT: "Tracks suited to all ages and levels." },
];

export default function Offerings() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="programs" className="section offer">
      <div className="container">
        <Reveal className="section__head section__head--center offer__head">
          <h2 className="section__title">{en ? "What we offer" : "ماذا نقدّم"}</h2>
          <div className="offer__divider"><span>۝</span></div>
        </Reveal>
        <div className="cards">
          {ITEMS.map((it) => (
            <Reveal as="article" className="card offer__card" key={it.en}>
              <div className="offer__card-head">
                <div className="offer__icon">{it.icon}</div>
                <h3 className="offer__title">{en ? it.en : it.ar}</h3>
              </div>
              <p className="offer__text">{en ? it.enT : it.arT}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
