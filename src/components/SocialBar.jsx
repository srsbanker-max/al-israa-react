import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Store from "../lib/store.js";
import { getSocialItems } from "../lib/socialLinks.js";
import { useApp } from "../context/AppContext.jsx";

export default function SocialBar() {
  const { lang } = useApp();
  const en = lang === "en";
  const { pathname } = useLocation();
  const [items, setItems] = useState(() => getSocialItems(Store.getSettings(), { en }));

  useEffect(() => {
    const refresh = () => setItems(getSocialItems(Store.getSettings(), { en }));
    refresh();
    window.addEventListener("israa-settings-update", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("israa-settings-update", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [en]);

  if (pathname.startsWith("/admin") || !items.length) return null;

  return (
    <nav className="social-dock" aria-label={en ? "Social media" : "حسابات التواصل"}>
      {items.map((s) => (
        <a
          key={s.key}
          className={"social-dock__link social-dock__link--" + s.key}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          title={s.label}
          aria-label={s.label}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} /></svg>
        </a>
      ))}
    </nav>
  );
}
