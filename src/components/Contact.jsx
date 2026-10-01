import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { getSocialItems, httpHref } from "../lib/socialLinks.js";

export default function Contact({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const socials = getSocialItems(settings, { en });
  const extra = [
    { key: "youtube", label: en ? "YouTube" : "يوتيوب", href: httpHref(settings.youtube), path: "" },
    { key: "twitter", label: en ? "X" : "تويتر", href: httpHref(settings.twitter), path: "" },
  ].filter((s) => s.href);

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
              <a
                key={s.key}
                href={s.href}
                className={"contact__social contact__social--" + s.key}
                aria-label={s.label}
                target="_blank"
                rel="noopener noreferrer"
                title={s.label}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} /></svg>
              </a>
            ))}
            {extra.map((s) => (
              <a key={s.key} href={s.href} aria-label={s.label} target="_blank" rel="noopener noreferrer">{s.key === "youtube" ? "YT" : "X"}</a>
            ))}
          </div>
        </Reveal>
        <Reveal className="contact__card">
          <img src="/assets/logo.png" alt="أكاديمية و مقرأة الإسراء العالمية" className="contact__logo" />
          <p className="contact__verse">{homeText("contact", "verse", en, home)}</p>
          <span className="contact__verse-src">{homeText("contact", "verseSrc", en, home)}</span>
        </Reveal>
      </div>
    </section>
  );
}
