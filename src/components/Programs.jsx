import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const PROGRAMS = [
  { icon: "۝", ar: "تصحيح التلاوة", en: "Recitation correction", arT: "إتقان مخارج الحروف وأحكام التجويد لتلاوةٍ سليمةٍ خاليةٍ من اللحن.", enT: "Master articulation points and tajweed rules for flawless recitation." },
  { icon: "﷽", ar: "حفظ القرآن الكريم", en: "Quran memorization", arT: "خطة حفظٍ متدرّجة مع المراجعة المنتظمة لترسيخ الحفظ وإتقانه.", enT: "A progressive memorization plan with regular revision to firmly retain it." },
  { icon: "☪", ar: "الإجازة بالسند", en: "Ijazah with chain", arT: "إجازاتٌ متّصلةٌ بسندٍ صحيحٍ إلى النبي ﷺ في الروايات المعتمدة.", enT: "Connected ijazahs with an authentic chain to the Prophet ﷺ in accredited narrations." },
  { icon: "✦", ar: "برنامج الأطفال", en: "Kids program", arT: "تعليمٌ ممتعٌ وآمنٌ يغرس حبّ القرآن في نفوس الصغار منذ البداية.", enT: "Fun, safe learning that plants the love of Quran in children from the start." },
  { icon: "❧", ar: "القراءات العشر", en: "The ten readings", arT: "دراسةٌ متخصّصةٌ للقراءات المتواترة لطلاب المستوى المتقدّم.", enT: "Specialized study of the mutawatir readings for advanced students." },
  { icon: "✧", ar: "دوراتٌ للنساء", en: "Women's courses", arT: "حلقاتٌ مخصّصةٌ للأخوات على يد معلّماتٍ مجازاتٍ في بيئةٍ مناسبة.", enT: "Dedicated circles for sisters with certified female teachers in a suitable setting." },
];

export default function Programs() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="programs" className="section programs">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Our programs" : "برامجنا القرآنية"}</span>
          <h2 className="section__title">{en ? "Paths for every student" : "مساراتٌ تناسب كل طالب وطالبة"}</h2>
          <p className="section__lead">{en ? "Programs carefully designed for all ages and levels, from beginner to ijazah." : "برامج مصمّمة بعنايةٍ لكل الأعمار والمستويات، من المبتدئ إلى طالب الإجازة."}</p>
        </Reveal>
        <div className="cards">
          {PROGRAMS.map((p) => (
            <Reveal as="article" className="card" key={p.en}>
              <div className="card__icon">{p.icon}</div>
              <h3 className="card__title">{en ? p.en : p.ar}</h3>
              <p className="card__text">{en ? p.enT : p.arT}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
