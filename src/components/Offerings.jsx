import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText, DEFAULT_HOME_CONTENT } from "../lib/homeContent.js";
import { goToRegister } from "../lib/goRegister.js";

const I = {
  memorize: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>,
  recite: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/></svg>,
  ijazah: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="5"/><path d="M8.2 13.4 7 22l5-2.5L17 22l-1.2-8.6"/></svg>,
  lecture: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19V7a2 2 0 0 1 2-2h9l5 5v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M15 5v4h4M8 13h8M8 17h5"/></svg>,
  tafsir: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 1.9 4.6L18 9l-4.1 1.4L12 15l-1.9-4.6L6 9l4.1-1.4Z"/><path d="M5 20h14"/></svg>,
};

const ICONS = [I.memorize, I.recite, I.ijazah, I.lecture, I.tafsir];

function offeringItems(saved) {
  const defaults = DEFAULT_HOME_CONTENT.programs.items;
  const list = Array.isArray(saved) ? saved : [];
  return defaults.map((d) => {
    const hit = list.find((s) => s && String(s.ar || "").trim() === d.ar);
    return hit ? { ...d, ...hit, id: d.id, ar: d.ar } : d;
  });
}

export default function Offerings() {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const p = home.programs || {};
  const items = offeringItems(p.items);

  return (
    <section id="programs" className="section offer">
      <div className="container">
        <Reveal className="section__head section__head--center offer__head">
          <h2 className="section__title">{homeText("programs", "title", en, home)}</h2>
          <div className="offer__divider"><span>۝</span></div>
        </Reveal>
        <div className="cards">
          {items.map((it, i) => {
            const program = it.ar || it.en || "";
            const openRegister = () => goToRegister({ program, role: "student" });
            return (
            <Reveal
              as="article"
              className="card offer__card"
              key={it.id || it.en || i}
              onClick={openRegister}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openRegister();
                }
              }}
            >
              <div className="offer__card-head">
                <div className="offer__icon">{ICONS[i % ICONS.length]}</div>
                <h3 className="offer__title">{en ? (it.en || it.ar) : it.ar}</h3>
              </div>
              <p className="offer__text">{en ? (it.enT || it.arT) : it.arT}</p>
              <button
                type="button"
                className="btn btn--gold-outline btn--sm summer-card__btn"
                onClick={(e) => { e.stopPropagation(); openRegister(); }}
              >
                {homeText("summer", "btn", en, home) || (en ? "Register now" : "سجّل الآن")}
              </button>
            </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
