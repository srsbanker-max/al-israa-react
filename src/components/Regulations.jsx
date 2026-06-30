import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const RULES = [
  { ar: "الانتظام والحضور", en: "Attendance & commitment", arT: "الالتزام بمواعيد الحلقات والحضور قبل الموعد بخمس دقائق، وإشعار المشرف عند التعذّر.", enT: "Commit to circle times, arrive five minutes early, and notify your supervisor if unable to attend." },
  { ar: "الاستعداد المسبق", en: "Prior preparation", arT: "تحضير المقرّر للتسميع والمراجعة قبل كل لقاءٍ لضمان أعلى استفادة.", enT: "Prepare the assigned portion for recitation and revision before each session." },
  { ar: "الأدب وحسن الخلق", en: "Manners & conduct", arT: "التحلّي بآداب طالب القرآن من احترام المعلّم والزملاء وحسن الإصغاء.", enT: "Uphold the etiquette of a Quran student: respect teachers and peers and listen well." },
  { ar: "بيئة اللقاء", en: "Session environment", arT: "اختيار مكانٍ هادئٍ مناسب، وإغلاق المايك عند عدم الحاجة، وإبقاء الكاميرا حسب التوجيه.", enT: "Choose a quiet place, mute when not needed, and keep the camera on as directed." },
  { ar: "المتابعة والتقييم", en: "Follow-up & assessment", arT: "يسجّل المشرف الإنجاز والملاحظات في ملف الطالب، وتُحتسب نسبة الإنجاز تلقائيًا.", enT: "The supervisor logs progress and notes in the student's file; the percentage is computed automatically." },
  { ar: "الخصوصية والاحترام", en: "Privacy & respect", arT: "الحفاظ على خصوصية الحلقة وعدم تسجيل أو نشر المحتوى دون إذنٍ من الإدارة.", enT: "Respect the circle's privacy; do not record or publish content without the administration's permission." },
];

export default function Regulations() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="rules" className="section rules">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Bylaws" : "النظام الداخلي"}</span>
          <h2 className="section__title">{en ? "Together for a fruitful circle" : "معًا لحلقةٍ مثمرة"}</h2>
          <p className="section__lead">{en ? "Simple guidelines that keep our circles disciplined and beneficial for everyone." : "ضوابطُ بسيطةٌ تحفظ انضباط حلقاتنا ونفعها للجميع."}</p>
        </Reveal>
        <div className="rules__list">
          {RULES.map((r, i) => (
            <Reveal as="div" className="rule-item" key={r.en}>
              <div className="rule-item__num">{i + 1}</div>
              <div>
                <h3 className="rule-item__title">{en ? r.en : r.ar}</h3>
                <p className="rule-item__text">{en ? r.enT : r.arT}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
