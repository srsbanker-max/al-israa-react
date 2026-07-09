import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import AuthControl from "./AuthControl.jsx";
import VisitorCounter from "./VisitorCounter.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";

// كل عناوين الموقع مرتّبة ضمن قوائم منسدلة حسب الموضوع
const MENU = [
  {
    ar: "المقرأة", en: "Academy",
    items: [
      { href: "#about", ar: "عن المقرأة", en: "About" },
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
      { href: "#schedule", ar: "الجدول", en: "Schedule" },
    ],
  },
  {
    ar: "المحتوى", en: "Content",
    items: [
      { href: "#media", ar: "المركز الإعلامي", en: "Media center" },
      { href: "#blog", ar: "المدوّنة", en: "Blog" },
      { href: "#library", ar: "المكتبة", en: "Library" },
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
function waLink(v) {
  if (!v) return "";
  const t = String(v).trim();
  if (/^https?:/i.test(t)) return t;
  const digits = t.replace(/[^\d]/g, "");
  return digits ? "https://wa.me/" + digits : "";
}
const SOCIAL_ICONS = {
  whatsapp: "M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm0 18.15h-.01c-1.52 0-3.01-.41-4.3-1.18l-.31-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z",
  facebook: "M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.51 1.49-3.9 3.78-3.9 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z",
  instagram: "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.17 8.8 2.16 12 2.16zm0 1.62c-3.15 0-3.52.01-4.76.07-.95.04-1.47.2-1.81.34-.46.18-.78.39-1.12.73-.34.34-.55.66-.73 1.12-.14.34-.3.86-.34 1.81-.06 1.24-.07 1.61-.07 4.76s.01 3.52.07 4.76c.04.95.2 1.47.34 1.81.18.46.39.78.73 1.12.34.34.66.55 1.12.73.34.14.86.3 1.81.34 1.24.06 1.61.07 4.76.07s3.52-.01 4.76-.07c.95-.04 1.47-.2 1.81-.34.46-.18.78-.39 1.12-.73.34-.34.55-.66.73-1.12.14-.34.3-.86.34-1.81.06-1.24.07-1.61.07-4.76s-.01-3.52-.07-4.76c-.04-.95-.2-1.47-.34-1.81a3.02 3.02 0 0 0-.73-1.12 3.02 3.02 0 0 0-1.12-.73c-.34-.14-.86-.3-1.81-.34-1.24-.06-1.61-.07-4.76-.07zm0 2.76a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zm0 1.62a3.68 3.68 0 1 0 0 7.36 3.68 3.68 0 0 0 0-7.36zm5.48-.34a1.24 1.24 0 1 1-2.48 0 1.24 1.24 0 0 1 2.48 0z",
};

export default function Navbar({ settings }) {
  const { theme, toggleTheme, lang, toggleLang } = useApp();
  const home = useHomeContent();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const en = lang === "en";
  const brandName = en ? (home.hero?.titleEn || "Al-Israa Global Quran Academy") : settings.academyName;

  const socials = [
    { key: "whatsapp", label: "WhatsApp", href: waLink(settings.whatsapp) },
    { key: "facebook", label: "Facebook", href: (settings.facebook || "").trim() },
    { key: "instagram", label: "Instagram", href: (settings.instagram || "").trim() },
  ].filter((s) => s.href);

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

  return (
    <header className={"navbar" + (scrolled ? " scrolled" : "") + (menuOpen ? " menu-open" : "")}>
      <VisitorCounter />
      <div className="container navbar__inner">
        <a href="#hero" className="navbar__brand">
          <img src="/assets/logo.png" alt="مقرأة الإسراء" className="navbar__logo" />
          <span className="navbar__name">{brandName}</span>
        </a>

        {socials.length > 0 && (
          <div className="navbar__social" aria-label={en ? "Social media" : "حسابات التواصل"}>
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
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={SOCIAL_ICONS[s.key]} /></svg>
              </a>
            ))}
          </div>
        )}

        <nav className={"navbar__links" + (menuOpen ? " open" : "")}>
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
          <a href="#contact" className="nav-direct" onClick={closeMenu}>{en ? "Contact" : "تواصل معنا"}</a>
          <a href="#register" className="navbar__cta" onClick={() => { closeMenu(); window.dispatchEvent(new Event("israa:register")); }}>{en ? "Register" : "سجّل الآن"}</a>
        </nav>

        <NotificationBell />
        <AuthControl />

        <Link to="/admin" className="nav-admin" title={en ? "Admin panel" : "لوحة الإدارة"}>
          <span className="nav-admin__ic" aria-hidden="true">⚙</span>
          <span className="nav-admin__txt">{en ? "Admin" : "لوحة الإدارة"}</span>
        </Link>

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

        <button
          className="navbar__burger"
          aria-label="القائمة"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
