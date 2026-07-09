import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";

export default function Contact({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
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
          <span className="eyebrow">{homeText("contact", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("contact", "title", en, home)}</h2>
          <p className="section__lead">{homeText("contact", "lead", en, home)}</p>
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
          <p className="contact__verse">{homeText("contact", "verse", en, home)}</p>
          <span className="contact__verse-src">{homeText("contact", "verseSrc", en, home)}</span>
        </Reveal>
      </div>
    </section>
  );
}
