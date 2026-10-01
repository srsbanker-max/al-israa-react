import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { getSocialItems } from "../lib/socialLinks.js";
import { goToRegister } from "../lib/goRegister.js";
import { reopenConsent } from "../lib/consent.js";

const COLS = [
  {
    ar: "المنصّة", en: "Platform",
    links: [
      { href: "#programs", ar: "البرامج", en: "Programs" },
      { href: "#summer", ar: "الكورسات الصيفية", en: "Summer courses" },
      { href: "#online", ar: "التعلّم عن بُعد", en: "Online learning" },
      { href: "#circles", ar: "أوقات المقرأة", en: "Circle times" },
      { href: "#schedule", ar: "الجدول", en: "Schedule" },
    ],
  },
  {
    ar: "المقرأة", en: "Academy",
    links: [
      { href: "#about", ar: "عن المقرأة", en: "About us" },
      { href: "#stats", ar: "إحصائيات", en: "Statistics" },
      { href: "#teachers", ar: "المعلّمون", en: "Teachers" },
      { href: "#projects", ar: "المشاريع", en: "Projects" },
      { href: "#management", ar: "الإدارة", en: "Management" },
      { href: "#honor", ar: "لوحة الشرف", en: "Honor board" },
      { href: "#reviews", ar: "التقييمات", en: "Reviews" },
    ],
  },
  {
    ar: "المحتوى", en: "Content",
    links: [
      { href: "#media", ar: "المركز الإعلامي", en: "Media center" },
      { href: "#blog", ar: "المدوّنة", en: "Blog" },
      { href: "#library", ar: "المكتبة", en: "Library" },
      { href: "#mushaf", ar: "القرآن المحفظ", en: "Memorization mushaf" },
      { href: "#qiraat", ar: "مصحف القراءات العشر", en: "Ten qira'at mushaf" },
      { href: "#uthmani", ar: "المصحف العثماني بالقراءات", en: "Uthmani mushaf" },
      { href: "#tarajim", ar: "أصول وتراجم القراء", en: "Usul and biographies" },
      { href: "#muhaffiz", ar: "المحفّظ الآلي", en: "Self muhaffiz" },
      { href: "#huffaz", ar: "حفظة القرآن", en: "Huffaz of the Quran" },
      { href: "#quran-reflections", ar: "تأملات قرآنية", en: "Quranic reflections" },
      { href: "#memorizer-samples", ar: "نماذج من حفاظ المقرأة", en: "Academy memorizers" },
      { href: "#isnad-readings", ar: "قراءات في السند المتصل", en: "Readings in the connected isnad" },
      { href: "#links", ar: "روابط إسلامية مهمة", en: "Islamic links" },
    ],
  },
  {
    ar: "الوصول", en: "Access",
    links: [
      { href: "#faq", ar: "الأسئلة الشائعة", en: "FAQ" },
      { href: "#rules", ar: "النظام الداخلي", en: "Bylaws" },
      { href: "#policies", ar: "اللوائح والسياسات", en: "Policies" },
      { href: "#privacy", ar: "سياسة الخصوصية", en: "Privacy" },
      { href: "#register", ar: "سجّل الآن", en: "Register" },
      { href: "#contact", ar: "تواصل معنا", en: "Contact us" },
      { to: "/me", ar: "حسابي", en: "My account" },
    ],
  },
];

export default function Footer({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const name = en ? (home.hero?.titleEn || "Al-Israa Global Quran Academy") : settings.academyName;

  return (
    <footer className="footer">
      <div className="container footer__top">
        <div className="footer__brand">
          <img src="/assets/logo.png" alt={name} />
          <span className="footer__brand-name">{name}</span>
          <p className="footer__brand-desc">{homeText("footer", "desc", en, home)}</p>
          <div className="footer__socials" aria-label={en ? "Social media" : "حسابات التواصل"}>
            {getSocialItems(settings, { en }).map((s) => (
              <a
                key={s.key}
                className={"footer__social footer__social--" + s.key}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                title={s.label}
                aria-label={s.label}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} /></svg>
              </a>
            ))}
          </div>
        </div>

        <nav className="footer__cols">
          {COLS.map((c) => (
            <div className="footer__col" key={c.en}>
              <h4 className="footer__col-title">{en ? c.en : c.ar}</h4>
              <ul>
                {c.links.map((l) =>
                  l.to ? (
                    <li key={l.to}><Link to={l.to}>{en ? l.en : l.ar}</Link></li>
                  ) : (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        onClick={l.href === "#register" ? (e) => { e.preventDefault(); goToRegister(); } : undefined}
                      >
                        {en ? l.en : l.ar}
                      </a>
                    </li>
                  )
                )}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="container footer__bottom">
        <p className="footer__copy">
          © {new Date().getFullYear()} {name} — {en ? "All rights reserved." : "جميع الحقوق محفوظة."}
          {" · "}
          <button type="button" className="footer__consent" onClick={reopenConsent}>
            {en ? "Cookies" : "ملفات الارتباط"}
          </button>
        </p>
      </div>
    </footer>
  );
}
