import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText, blockText, blockList } from "../lib/homeContent.js";

export default function PrivacyPolicy({ settings = {} }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const p = home.privacy || {};
  const sections = Array.isArray(p.sections) ? p.sections : [];
  const email = settings.email || "info@al-israa.academy";
  const phone = settings.phone || "";
  const updatedAt = p.updatedAt || "";

  return (
    <section id="privacy" className="section policies privacy">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <div className="policies__badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <h2 className="section__title">{homeText("privacy", "title", en, home)}</h2>
          <p className="section__lead">{homeText("privacy", "lead", en, home)}</p>
          {updatedAt && (
            <p className="muted" style={{ marginTop: 8, fontSize: ".88rem" }}>
              {en ? `Last updated: ${updatedAt}` : `آخر تحديث: ${updatedAt.replace(/-/g, "/")}`}
            </p>
          )}
        </Reveal>

        <Reveal className="policies__card">
          <div className="policies__pill">{homeText("privacy", "pill", en, home)}</div>

          {sections.map((s) => {
            const intro = blockText(s, "intro", en);
            const note = blockText(s, "note", en);
            const list = blockList(s, en);
            return (
              <div className="policies__block" key={s.id || s.en}>
                <h3 className="policies__h">{en ? s.en : s.ar}</h3>
                {intro && <p className="policies__p">{intro}</p>}
                {list.length > 0 && (
                  <ul className="policies__list">{list.map((it, i) => <li key={i}>{it}</li>)}</ul>
                )}
                {note && <p className="policies__note">{note}</p>}
              </div>
            );
          })}

          <div className="policies__block">
            <h3 className="policies__h">{homeText("privacy", "contactTitle", en, home)}</h3>
            <p className="policies__p">{homeText("privacy", "contactIntro", en, home)}</p>
            <ul className="policies__list">
              <li>{en ? "Email" : "البريد"}: <a href={"mailto:" + email}>{email}</a></li>
              {phone && <li>{en ? "Phone" : "الهاتف"}: {phone}</li>}
              <li>{en ? "Contact form" : "نموذج التواصل"}: <a href="#contact">{en ? "Contact section" : "قسم تواصل معنا"}</a></li>
            </ul>
          </div>

          <div className="policies__closing">
            <strong>✦ {homeText("privacy", "closing", en, home)}</strong>
            <span>{homeText("privacy", "closingSub", en, home)}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
