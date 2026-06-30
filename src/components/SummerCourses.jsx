import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const COURSES = [
  { icon: "☀️", ar: "تأهيل حفظ مكثّف", en: "Intensive memorization", arT: "خطةٌ صيفيةٌ مكثّفةٌ لحفظ أكبر قدرٍ من القرآن خلال الإجازة.", enT: "An intensive summer plan to memorize as much Quran as possible during the break.", dur: "6 أسابيع", durEn: "6 weeks", level: "كل المستويات", levelEn: "All levels" },
  { icon: "🎯", ar: "دورة التجويد العملي", en: "Practical tajweed course", arT: "تطبيقٌ عمليٌّ لأحكام التجويد مع تصحيحٍ فرديٍّ مباشر.", enT: "Hands-on application of tajweed rules with direct individual correction.", dur: "4 أسابيع", durEn: "4 weeks", level: "مبتدئ", levelEn: "Beginner" },
  { icon: "🧒", ar: "نادي القرآن للأطفال", en: "Kids Quran club", arT: "أنشطةٌ ممتعةٌ وحفظٌ ميسّرٌ للأطفال في أجواءٍ صيفيةٍ محبّبة.", enT: "Fun activities and easy memorization for kids in a joyful summer setting.", dur: "8 أسابيع", durEn: "8 weeks", level: "أطفال", levelEn: "Kids" },
  { icon: "📜", ar: "دورة الإجازة الصيفية", en: "Summer ijazah track", arT: "مسارٌ مكثّفٌ لطلاب الإتقان للحصول على الإجازة بالسند.", enT: "An intensive track for proficient students to attain an ijazah.", dur: "8 أسابيع", durEn: "8 weeks", level: "متقدّم", levelEn: "Advanced" },
];

export default function SummerCourses() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="summer" className="section summer">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Summer courses" : "الكورسات الصيفية"}</span>
          <h2 className="section__title">{en ? "Make your summer Quranic" : "اجعل صيفك قرآنيًّا"}</h2>
          <p className="section__lead">{en ? "Seasonal intensive programs that make the most of the summer break." : "برامج صيفيةٌ مكثّفةٌ تستثمر الإجازة في خير الأعمال."}</p>
        </Reveal>
        <div className="cards">
          {COURSES.map((c) => (
            <Reveal as="article" className="card summer-card" key={c.en}>
              <div className="card__icon">{c.icon}</div>
              <h3 className="card__title">{en ? c.en : c.ar}</h3>
              <p className="card__text">{en ? c.enT : c.arT}</p>
              <div className="summer-card__meta">
                <span>⏱ {en ? c.durEn : c.dur}</span>
                <span>📊 {en ? c.levelEn : c.level}</span>
              </div>
              <a href="#register" className="btn btn--gold-outline btn--sm summer-card__btn">{en ? "Join now" : "سجّل الآن"}</a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
