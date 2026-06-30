import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const QUOTES = [
  { a: "خ", ar: "أتممت حفظ القرآن مع المقرأة بعد سنواتٍ من المحاولة. الأسلوب راقٍ والمعلّمون أهلٌ للقرآن حقًّا.", en: "I completed memorizing the Quran with the academy after years of trying. The approach is refined and the teachers are truly people of the Quran.", name: "خالد م.", nameEn: "Khaled M.", who: "طالب حفظ — قطر", whoEn: "Memorization student — Qatar" },
  { a: "ن", ar: "المنصّة سهلة والحلقات منظّمة، وابنتي تحبّ معلّمتها كثيرًا. تجربةٌ تستحق الثناء.", en: "The platform is easy and the circles are organized, and my daughter loves her teacher. An experience worthy of praise.", name: "نورة س.", nameEn: "Noura S.", who: "وليّة أمر — السعودية", whoEn: "Parent — Saudi Arabia" },
  { a: "ع", ar: "حصلت على إجازتي برواية حفص بسندٍ متّصل. شكرًا لكل من في مقرأة الإسراء.", en: "I received my ijazah in Hafs narration with a connected chain. Thanks to everyone at Al-Israa Academy.", name: "عبدالله ت.", nameEn: "Abdullah T.", who: "طالب إجازة — ألمانيا", whoEn: "Ijazah student — Germany" },
];

export default function Testimonials() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="testimonials" className="section testimonials">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Student reviews" : "آراء طلابنا"}</span>
          <h2 className="section__title">{en ? "Stories from the heart" : "قصصٌ من القلب"}</h2>
        </Reveal>
        <div className="cards">
          {QUOTES.map((q) => (
            <Reveal as="figure" className="quote" key={q.name}>
              <blockquote>{en ? q.en : q.ar}</blockquote>
              <figcaption>
                <span className="quote__avatar">{q.a}</span>
                <div><strong>{en ? q.nameEn : q.name}</strong><span>{en ? q.whoEn : q.who}</span></div>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
