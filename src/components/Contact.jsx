import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

export default function Contact({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const socials = [
    { id: "whatsapp", label: "واتساب", text: "WA", href: settings.whatsapp },
    { id: "youtube", label: "يوتيوب", text: "YT", href: settings.youtube },
    { id: "instagram", label: "انستغرام", text: "IG", href: settings.instagram },
    { id: "twitter", label: "تويتر", text: "X", href: settings.twitter },
  ];
  return (
    <section id="contact" className="section contact">
      <div className="container contact__grid">
        <Reveal className="contact__info">
          <span className="eyebrow">{en ? "Contact us" : "تواصل معنا"}</span>
          <h2 className="section__title">{en ? "Happy to serve you" : "نسعد بخدمتك"}</h2>
          <p className="section__lead">{en ? "Our team is ready to answer your questions and help you start your Quran journey." : "فريقنا جاهزٌ للإجابة عن استفساراتك ومساعدتك في بدء رحلتك القرآنية."}</p>
          <ul className="contact__list">
            <li><span className="contact__ico">✉</span> <span>{settings.email}</span></li>
            <li><span className="contact__ico">☎</span> <span>{settings.phone}</span></li>
            <li><span className="contact__ico">⌖</span> <span>{settings.location}</span></li>
          </ul>
          <div className="contact__socials">
            {socials.map((s) => (
              <a key={s.id} href={s.href || "#"} aria-label={s.label} target={s.href ? "_blank" : undefined} rel="noopener noreferrer">{s.text}</a>
            ))}
          </div>
        </Reveal>
        <Reveal className="contact__card">
          <img src="/assets/logo.png" alt="مقرأة الإسراء العالمية" className="contact__logo" />
          <p className="contact__verse">«وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنْصِتُوا لَعَلَّكُمْ تُرْحَمُونَ»</p>
          <span className="contact__verse-src">{en ? "— Surah Al-A'raf" : "— سورة الأعراف"}</span>
        </Reveal>
      </div>
    </section>
  );
}
