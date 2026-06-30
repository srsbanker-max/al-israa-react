import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const LINKS = [
  { icon: "🏛️", ar: "بنك المعرفة المصري", en: "Egyptian Knowledge Bank", url: "https://www.ekb.eg", arT: "أكبر مكتبةٍ رقميةٍ تعليميةٍ ومصادرُ معرفيةٌ موثوقة.", enT: "The largest digital educational library and trusted resources." },
  { icon: "🕌", ar: "وزارة الشؤون الإسلامية", en: "Ministry of Islamic Affairs", url: "https://www.moia.gov.sa", arT: "مصادرُ ومراجعُ شرعيةٌ ومصاحفُ وخدماتٌ رسمية.", enT: "Official Islamic references, mushafs, and services." },
  { icon: "📚", ar: "المكتبة الشاملة", en: "Al-Maktaba Al-Shamela", url: "https://shamela.ws", arT: "أكبر مكتبةٍ رقميةٍ للكتب الإسلامية في شتى الفنون.", enT: "The largest digital library of Islamic books." },
  { icon: "🕋", ar: "إسلام ويب", en: "IslamWeb", url: "https://www.islamweb.net", arT: "فتاوى ومقالاتٌ ومراجعُ شرعيةٌ موثوقة.", enT: "Trusted fatwas, articles, and references." },
  { icon: "🌿", ar: "شبكة الألوكة", en: "Alukah Network", url: "https://www.alukah.net", arT: "مقالاتٌ وأبحاثٌ ومكتبةٌ علميةٌ شرعيةٌ وأدبية.", enT: "Articles, research, and a scholarly library." },
  { icon: "🎧", ar: "MP3 Quran", en: "MP3 Quran", url: "https://mp3quran.net", arT: "تلاواتٌ صوتيةٌ لمشاهير القرّاء بجودةٍ عالية.", enT: "High-quality audio recitations by famous reciters." },
  { icon: "📖", ar: "مجمع الملك فهد لطباعة المصحف", en: "King Fahd Quran Complex", url: "https://qurancomplex.gov.sa", arT: "المصحف الشريف وترجماته وإصداراته المعتمدة.", enT: "The Mushaf, its translations, and approved editions." },
  { icon: "📜", ar: "الدرر السنية", en: "Dorar.net", url: "https://dorar.net", arT: "موسوعاتٌ علميةٌ في الحديث والعقيدة والفقه.", enT: "Scholarly encyclopedias in hadith, creed, and fiqh." },
];

export default function IslamicLinks() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="links" className="section ilinks">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Useful links" : "روابط إسلامية مهمة"}</span>
          <h2 className="section__title">{en ? "Important links" : "روابط مهمة"}</h2>
          <p className="section__lead">
            {en
              ? "Al-Israa Academy encourages its students to reduce screen time and to invest their time online in what benefits them. Here are some important and useful resources we recommend."
              : "تشجّع مقرأة الإسراء طلابها على التقليل من استخدام التكنولوجيا، واستغلال أوقاتهم على الإنترنت فيما يفيد. وترشّح المقرأة لطلابها بعض الروابط الهامّة والمفيدة على الشبكة العنكبوتية."}
          </p>
        </Reveal>
        <div className="ilinks__grid">
          {LINKS.map((l) => (
            <Reveal as="a" className="ilink" key={l.en} href={l.url} target="_blank" rel="noreferrer">
              <span className="ilink__icon">{l.icon}</span>
              <span className="ilink__body">
                <span className="ilink__title">{en ? l.en : l.ar}</span>
                <span className="ilink__text">{en ? l.enT : l.arT}</span>
              </span>
              <span className="ilink__arrow">↗</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
