import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const QA = [
  { ar: "كيف أسجّل في المقرأة؟", en: "How do I register?", arA: "اضغط على «سجّل الآن» في الأعلى، واملأ بياناتك، وسيتواصل معك فريقنا لتحديد مستواك واختيار البرنامج المناسب.", enA: "Click “Register” at the top, fill in your details, and our team will contact you to assess your level and choose the right program." },
  { ar: "هل الحلقات مجانية؟", en: "Are the circles free?", arA: "نوفّر حلقاتٍ مجانيةً ضمن برامج محدّدة، إضافةً إلى برامج برسومٍ رمزية. تواصل معنا لمعرفة التفاصيل.", enA: "We offer free circles within specific programs, plus low-cost programs. Contact us for details." },
  { ar: "ما المتطلّبات التقنية للحضور؟", en: "What do I need to attend?", arA: "تحتاج فقط إلى اتصالٍ بالإنترنت وجهازٍ (هاتف/حاسوب) وتطبيق الاجتماعات الذي يصلك رابطه قبل الحلقة.", enA: "You only need an internet connection, a device (phone/computer), and the meeting app whose link is sent before the circle." },
  { ar: "هل تمنحون إجازةً بالسند؟", en: "Do you grant an ijazah with chain?", arA: "نعم، للطلاب المتقنين إجازاتٌ متّصلةُ السند إلى النبي ﷺ في الروايات المعتمدة بعد اجتياز المتطلّبات.", enA: "Yes. Proficient students receive ijazahs with a chain to the Prophet ﷺ in accredited narrations after meeting the requirements." },
  { ar: "هل يوجد برنامجٌ للأطفال والنساء؟", en: "Is there a program for kids and women?", arA: "نعم، لدينا حلقاتٌ مخصّصةٌ للأطفال وأخرى للأخوات على يد معلّماتٍ مجازاتٍ في بيئةٍ مناسبة.", enA: "Yes, we have dedicated circles for children and others for sisters with certified female teachers." },
  { ar: "كيف تُحتسب نسبة الإنجاز والشهادة؟", en: "How are progress and certificates handled?", arA: "يسجّل المشرف إنجازك بعد كل لقاء، وتظهر نسبتك في ملفك، وعند الإتمام يُصدر لك مدير المقرأة شهادةً معتمدة.", enA: "Your supervisor logs your progress after each session; your percentage appears in your file, and upon completion the manager issues an accredited certificate." },
];

export default function Faq() {
  const { lang } = useApp();
  const en = lang === "en";
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="section faq">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "FAQ" : "الأسئلة الشائعة"}</span>
          <h2 className="section__title">{en ? "Answers to your questions" : "إجاباتٌ عن تساؤلاتك"}</h2>
          <p className="section__lead">{en ? "The most common questions about joining and studying at the academy." : "أكثر الأسئلة شيوعًا حول الانضمام والدراسة في المقرأة."}</p>
        </Reveal>
        <div className="faq__list">
          {QA.map((q, i) => (
            <Reveal as="div" className={"faq__item" + (open === i ? " open" : "")} key={q.en}>
              <button type="button" className="faq__q" onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{en ? q.en : q.ar}</span>
                <span className="faq__icon">{open === i ? "−" : "+"}</span>
              </button>
              <div className="faq__a"><p>{en ? q.enA : q.arA}</p></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
