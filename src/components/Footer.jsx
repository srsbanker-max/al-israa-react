import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";

const COLS = [
  {
    ar: "المنصّة", en: "Platform",
    links: [
      { href: "#programs", ar: "البرامج", en: "Programs" },
      { href: "#summer", ar: "الكورسات الصيفية", en: "Summer courses" },
      { href: "#online", ar: "التعلّم عن بُعد", en: "Online learning" },
      { href: "#schedule", ar: "الجدول", en: "Schedule" },
    ],
  },
  {
    ar: "المقرأة", en: "Academy",
    links: [
      { href: "#about", ar: "عن المقرأة", en: "About us" },
      { href: "#teachers", ar: "المعلّمون", en: "Teachers" },
      { href: "#projects", ar: "المشاريع", en: "Projects" },
      { href: "#management", ar: "الإدارة", en: "Management" },
      { href: "#honor", ar: "لوحة الشرف", en: "Honor board" },
    ],
  },
  {
    ar: "المحتوى", en: "Content",
    links: [
      { href: "#media", ar: "المركز الإعلامي", en: "Media center" },
      { href: "#blog", ar: "المدوّنات", en: "Blog" },
      { href: "#library", ar: "المكتبة", en: "Library" },
      { href: "#links", ar: "روابط إسلامية مهمة", en: "Islamic links" },
    ],
  },
  {
    ar: "الوصول", en: "Access",
    links: [
      { href: "#faq", ar: "الأسئلة الشائعة", en: "FAQ" },
      { href: "#rules", ar: "النظام الداخلي", en: "Bylaws" },
      { href: "#policies", ar: "اللوائح والسياسات", en: "Policies" },
      { href: "#register", ar: "سجّل الآن", en: "Register" },
      { href: "#contact", ar: "تواصل معنا", en: "Contact us" },
      { to: "/me", ar: "حسابي", en: "My account" },
    ],
  },
];

export default function Footer({ settings }) {
  const { lang } = useApp();
  const en = lang === "en";
  const name = en ? "Al-Israa Global Quran Academy" : settings.academyName;

  return (
    <footer className="footer">
      <div className="container footer__top">
        <div className="footer__brand">
          <img src="/assets/logo.png" alt={name} />
          <span className="footer__brand-name">{name}</span>
          <p className="footer__brand-desc">
            {en
              ? "A global Quran academy connecting hearts to the Book of Allah — authentic transmission, certified teachers, and modern online learning."
              : "مقرأةٌ عالميةٌ تصل القلوب بكتاب الله — تلقٍّ أصيل، ومعلّمون مجازون، وتعلّمٌ عصريٌّ عن بُعد."}
          </p>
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
                    <li key={l.href}><a href={l.href}>{en ? l.en : l.ar}</a></li>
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
        </p>
      </div>
    </footer>
  );
}
