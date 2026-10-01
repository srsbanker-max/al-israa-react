import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import ReviewLaunch from "./ReviewLaunch.jsx";
import AuthControl from "./AuthControl.jsx";
import VisitorCounter from "./VisitorCounter.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { getSocialItems, SOCIAL_ICONS } from "../lib/socialLinks.js";
import { goToRegister } from "../lib/goRegister.js";

// كل عناوين الموقع مرتّبة ضمن قوائم منسدلة حسب الموضوع
const MENU = [
  {
    ar: "المقرأة", en: "Academy",
    items: [
      { href: "#about", ar: "عن المقرأة", en: "About" },
      { href: "#stats", ar: "إحصائيات", en: "Statistics" },
      { href: "#teachers", ar: "المعلّمون", en: "Teachers" },
      { href: "#management", ar: "الإدارة", en: "Management" },
      { href: "#honor", ar: "لوحة الشرف", en: "Honor board" },
    ],
  },
  {
    ar: "البرامج", en: "Programs",
    items: [
      { href: "#programs", ar: "البرامج", en: "Programs" },
      { href: "#summer", ar: "الكورسات الصيفية", en: "Summer courses" },
      { href: "#online", ar: "التعلّم عن بُعد", en: "Online learning" },
      { href: "#projects", ar: "المشاريع", en: "Projects" },
      { href: "#circles", ar: "أوقات المقرأة", en: "Circle times" },
      { href: "#schedule", ar: "الجدول", en: "Schedule" },
    ],
  },
  {
    ar: "المحتوى", en: "Content",
    items: [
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
    ar: "اللوائح", en: "Policies",
    items: [
      { href: "#rules", ar: "النظام الداخلي", en: "Bylaws" },
      { href: "#policies", ar: "اللوائح والسياسات", en: "Regulations & policies" },
      { href: "#privacy", ar: "سياسة الخصوصية", en: "Privacy policy" },
      { href: "#faq", ar: "الأسئلة الشائعة", en: "FAQ" },
    ],
  },
];

// روابط التواصل المعروضة بجانب الشعار

export default function Navbar({ settings }) {
  const { theme, toggleTheme, lang, toggleLang } = useApp();
  const home = useHomeContent();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const en = lang === "en";
  const brandName = en ? (home.hero?.titleEn || "Al-Israa Global Quran Academy") : settings.academyName;

  const socials = getSocialItems(settings, { en });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // التحكم باتجاه الصفحة الرئيسية فقط، وإعادته للعربية عند المغادرة.
  useEffect(() => {
    const el = document.documentElement;
    el.setAttribute("lang", lang);
    el.setAttribute("dir", en ? "ltr" : "rtl");
    return () => {
      el.setAttribute("lang", "ar");
      el.setAttribute("dir", "rtl");
    };
  }, [lang, en]);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    document.body.classList.toggle("nav-open", menuOpen);
    return () => document.body.classList.remove("nav-open");
  }, [menuOpen]);

  const socialBlock = (extraClass) => socials.length > 0 && (
    <div className={"navbar__social" + (extraClass ? " " + extraClass : "")} aria-label={en ? "Social media" : "حسابات التواصل"}>
      {socials.map((s) => (
        <a
          key={s.key}
          className={"navbar__social-link navbar__social-link--" + s.key}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          title={s.label}
          aria-label={s.label}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path || SOCIAL_ICONS[s.key]} /></svg>
        </a>
      ))}
    </div>
  );

  return (
    <header className={"navbar" + (scrolled ? " scrolled" : "") + (menuOpen ? " menu-open" : "")}>
      {menuOpen && <button type="button" className="navbar__overlay" aria-label={en ? "Close menu" : "إغلاق القائمة"} onClick={closeMenu} />}
      <div className="container navbar__inner">
        <a href="#hero" className="navbar__brand" onClick={closeMenu}>
          <img src="/assets/logo.png" alt="أكاديمية و مقرأة الإسراء" className="navbar__logo" />
          <span className="navbar__name">{brandName}</span>
        </a>

        {socialBlock("navbar__social--bar")}

        <nav className={"navbar__links" + (menuOpen ? " open" : "")} aria-label={en ? "Main menu" : "القائمة الرئيسية"}>
          {MENU.map((g) => (
            <div className="nav-group" key={g.en}>
              <button type="button" className="nav-group__btn">
                {en ? g.en : g.ar}<span className="nav-caret" aria-hidden="true">▾</span>
              </button>
              <div className="nav-dropdown">
                {g.items.map((it) => (
                  <a key={it.href} href={it.href} onClick={closeMenu}>{en ? it.en : it.ar}</a>
                ))}
              </div>
            </div>
          ))}
          <a href="#reviews" className="nav-direct" onClick={closeMenu}>{en ? "Reviews" : "التقييم"}</a>
          <a href="#contact" className="nav-direct" onClick={closeMenu}>{en ? "Contact" : "تواصل معنا"}</a>
          <a href="#register" className="navbar__cta navbar__cta--drawer" onClick={(e) => { e.preventDefault(); closeMenu(); goToRegister(); }}>{en ? "Register" : "سجّل الآن"}</a>

          <div className="navbar__drawer-tools">
            {socialBlock()}
            <Link to={{ pathname: "/admin", hash: "" }} className="nav-admin" onClick={closeMenu} title={en ? "Admin panel" : "لوحة الإدارة"}>
              <span className="nav-admin__ic" aria-hidden="true">⚙</span>
              <span className="nav-admin__txt">{en ? "Admin" : "لوحة الإدارة"}</span>
            </Link>
            <div className="navbar__drawer-row">
              <ReviewLaunch onClick={closeMenu} />
              <button
                className="lang-toggle"
                type="button"
                aria-label={en ? "التبديل إلى العربية" : "Switch to English"}
                title={en ? "العربية" : "English"}
                onClick={toggleLang}
              >
                {en ? "ع" : "EN"}
              </button>
              <button
                className="theme-toggle"
                type="button"
                aria-label="الوضع الليلي / النهاري"
                title="الوضع الليلي / النهاري"
                onClick={toggleTheme}
              >
                {theme === "light" ? "☀️" : "🌙"}
              </button>
            </div>
          </div>
        </nav>

        <div className="navbar__bar-actions">
          <VisitorCounter />
          <div className="navbar__auth-cluster">
            <ReviewLaunch />
            <NotificationBell />
            <a href="#register" className="navbar__cta navbar__cta--bar" onClick={(e) => { e.preventDefault(); closeMenu(); goToRegister(); }}>{en ? "Register" : "سجّل الآن"}</a>
            <AuthControl />
          </div>

          <Link to={{ pathname: "/admin", hash: "" }} className="nav-admin nav-admin--bar" title={en ? "Admin panel" : "لوحة الإدارة"}>
            <span className="nav-admin__ic" aria-hidden="true">⚙</span>
            <span className="nav-admin__txt">{en ? "Admin" : "لوحة الإدارة"}</span>
          </Link>

          <button
            className="lang-toggle lang-toggle--bar"
            type="button"
            aria-label={en ? "التبديل إلى العربية" : "Switch to English"}
            title={en ? "العربية" : "English"}
            onClick={toggleLang}
          >
            {en ? "ع" : "EN"}
          </button>

          <button
            className="theme-toggle theme-toggle--bar"
            type="button"
            aria-label="الوضع الليلي / النهاري"
            title="الوضع الليلي / النهاري"
            onClick={toggleTheme}
          >
            {theme === "light" ? "☀️" : "🌙"}
          </button>

          <button
            className="navbar__burger"
            aria-label="القائمة"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  );
}
