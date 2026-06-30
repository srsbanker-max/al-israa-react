import Reveal from "./Reveal.jsx";
import Counter from "./Counter.jsx";
import { useApp } from "../context/AppContext.jsx";

export default function Hero() {
  const { lang } = useApp();
  const en = lang === "en";
  const stats = [
    { n: 5200, ar: "طالب وطالبة", en: "Students" },
    { n: 120, ar: "معلّم مُجاز", en: "Certified teachers" },
    { n: 40, ar: "دولة حول العالم", en: "Countries" },
    { n: 900, ar: "إجازة قرآنية", en: "Ijazahs granted" },
  ];

  return (
    <section id="hero" className="hero">
      <div className="hero__bg" aria-hidden="true" />
      <div className="hero__pattern" aria-hidden="true" />
      <Reveal className="container hero__inner">
        <img src="/assets/logo.png" alt="شعار مقرأة الإسراء العالمية" className="hero__logo" />
        <p className="hero__eyebrow">{en ? "In the Name of Allah, the Most Gracious, the Most Merciful" : "بسم الله الرحمن الرحيم"}</p>
        <h1 className="hero__title">{en ? "Al-Israa Global Quran Academy" : "مقرأة الإسراء العالمية"}</h1>
        <p className="hero__subtitle">
          {en
            ? "A global beacon for teaching the Holy Quran, its recitation and memorization — with excellence, at the hands of a select group of certified teachers."
            : "منارةٌ عالميةٌ لتعليم القرآن الكريم وتجويده وحفظه، بإتقانٍ وإحسانٍ على يد نخبةٍ من المعلّمين المجازين."}
        </p>
        <div className="hero__actions">
          <a href="#register" className="btn btn--gold">{en ? "Start your Quran journey" : "ابدأ رحلتك القرآنية"}</a>
          <a href="#programs" className="btn btn--ghost">{en ? "Explore programs" : "استكشف البرامج"}</a>
        </div>
        <div className="hero__stats">
          {stats.map((s) => (
            <div className="stat" key={s.en}>
              <Counter target={s.n} />
              <span className="stat__label">{en ? s.en : s.ar}</span>
            </div>
          ))}
        </div>
      </Reveal>
      <a href="#about" className="hero__scroll" aria-label={en ? "Scroll down" : "انزل للأسفل"}><span /></a>
    </section>
  );
}
