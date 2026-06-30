import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const RES = [
  { icon: "📖", ar: "المصحف الإلكتروني", en: "Digital Mushaf", arT: "اقرأ القرآن الكريم برسم المصحف مع إمكانية التنقّل بين السور.", enT: "Read the Quran in mushaf script with easy navigation between surahs.", url: "https://quran.com", cta: "افتح", ctaEn: "Open" },
  { icon: "🎧", ar: "مكتبة التلاوات", en: "Recitations library", arT: "تلاواتٌ صوتيةٌ لكبار القرّاء للاستماع والمتابعة والحفظ.", enT: "Audio recitations by renowned reciters for listening and memorization.", url: "https://quranicaudio.com", cta: "استمع", ctaEn: "Listen" },
  { icon: "📝", ar: "مذكّرات الحفظ", en: "Memorization sheets", arT: "جداولُ ومتابعاتُ حفظٍ قابلةٌ للطباعة تساعدك على التنظيم.", enT: "Printable memorization trackers to help you stay organized.", url: "#register", cta: "حمّل", ctaEn: "Download" },
  { icon: "📚", ar: "كتب التجويد", en: "Tajweed books", arT: "مراجعُ مختارةٌ في أحكام التجويد والقراءات لطلاب العلم.", enT: "Selected references in tajweed and readings for students.", url: "https://shamela.ws", cta: "تصفّح", ctaEn: "Browse" },
  { icon: "🧭", ar: "أدوات التفسير", en: "Tafsir tools", arT: "تفاسيرُ ميسّرةٌ لفهم معاني الآيات وتدبّرها.", enT: "Accessible tafsir to understand and reflect on the verses.", url: "https://tafsir.app", cta: "افتح", ctaEn: "Open" },
  { icon: "📿", ar: "أذكارٌ وأدعية", en: "Adhkar & du'a", arT: "حصنٌ من الأذكار والأدعية المأثورة لرفقتك اليومية.", enT: "A fortress of authentic adhkar and supplications for your day.", url: "https://hisnmuslim.com", cta: "افتح", ctaEn: "Open" },
];

export default function Library() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="library" className="section library">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Library" : "المكتبة"}</span>
          <h2 className="section__title">{en ? "Resources between your hands" : "مصادرُ بين يديك"}</h2>
          <p className="section__lead">{en ? "Mushaf, recitations, books, and tools that support your Quran journey." : "مصحفٌ وتلاواتٌ وكتبٌ وأدواتٌ تدعم رحلتك مع القرآن."}</p>
        </Reveal>
        <div className="cards">
          {RES.map((r) => (
            <Reveal as="article" className="card library-card" key={r.en}>
              <div className="card__icon">{r.icon}</div>
              <h3 className="card__title">{en ? r.en : r.ar}</h3>
              <p className="card__text">{en ? r.enT : r.arT}</p>
              <a href={r.url} target={r.url.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="btn btn--gold-outline btn--sm library-card__btn">{en ? r.ctaEn : r.cta} ↗</a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
