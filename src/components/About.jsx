import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

export default function About({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const wordText = (settings.aboutWordText || "").trim();

  return (
    <section id="about" className="section about">
      <div className="container about__grid">
        <Reveal className="about__media">
          <div className="about__frame">
            <img src="/assets/logo.png" alt="شعار المقرأة" className="about__img" />
          </div>
          <div className="about__badge">
            <span className="about__badge-num">+15</span>
            <span className="about__badge-text">{en ? "years of Quranic service" : "عامًا من العطاء القرآني"}</span>
          </div>
        </Reveal>
        <Reveal className="about__content">
          <span className="eyebrow">{en ? "About us" : "عن المقرأة"}</span>
          <h2 className="section__title">{en ? "A message beyond borders" : "رسالةٌ تتجاوز الحدود"}</h2>
          <p className="section__lead">
            {en
              ? "Al-Israa Global Quran Academy was founded to connect the hearts of Muslims everywhere with the Book of Allah, blending authentic transmission, mastery of recitation, and the latest teaching methods."
              : "تأسست «مقرأة الإسراء العالمية» لتكون جسرًا يصل قلوب المسلمين في كل مكان بكتاب الله، فنجمع بين أصالة التلقّي وإتقان الأداء وأحدث وسائل التعليم."}
          </p>
          <ul className="about__list">
            {en ? (
              <>
                <li><strong>Connected chain:</strong> learning multiple narrations with authenticated chains.</li>
                <li><strong>Progressive curriculum:</strong> from correcting recitation to mastered memorization and ijazah.</li>
                <li><strong>Excellence in performance:</strong> care for tajweed, tarteel and reflection.</li>
              </>
            ) : (
              <>
                <li><strong>سندٌ متّصل:</strong> تعلّمٌ على روايات متعددة بأسانيد موثّقة.</li>
                <li><strong>منهجٌ متدرّج:</strong> من تصحيح التلاوة إلى الحفظ المتقن والإجازة.</li>
                <li><strong>إحسانٌ في الأداء:</strong> عنايةٌ بالتجويد والترتيل والتدبّر.</li>
              </>
            )}
          </ul>
          {wordText && (
            <div className="about__word">
              <h3 className="about__word-title">{settings.aboutWordTitle}</h3>
              <p className="about__word-text">{wordText}</p>
            </div>
          )}
          <a href="#contact" className="btn btn--gold-outline">{en ? "Learn more about us" : "تعرّف علينا أكثر"}</a>
        </Reveal>
      </div>
    </section>
  );
}
