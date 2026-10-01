import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { getConsentChoice, reopenConsent, setConsentChoice, CONSENT_EVENT } from "../lib/consent.js";

export default function CookieConsent() {
  const { lang } = useApp();
  const en = lang === "en";
  const [open, setOpen] = useState(() => !getConsentChoice());

  useEffect(() => {
    const onUp = (e) => {
      if (e?.detail?.reopen) setOpen(true);
      else if (e?.detail?.choice) setOpen(false);
    };
    window.addEventListener(CONSENT_EVENT, onUp);
    return () => window.removeEventListener(CONSENT_EVENT, onUp);
  }, []);

  if (!open) return null;

  function choose(choice) {
    setConsentChoice(choice);
    setOpen(false);
  }

  return (
    <div className="cookie-consent" role="dialog" aria-modal="true" aria-labelledby="cookie-consent-title">
      <div className="cookie-consent__card">
        <h2 id="cookie-consent-title" className="cookie-consent__title">
          {en ? "Cookies and local storage" : "ملفات الارتباط والتخزين المحلّي"}
        </h2>
        <p className="cookie-consent__text">
          {en
            ? "We use essential storage so the site works (login, language, and theme). With your consent we also record an anonymous visit count and may use similar measurement tools. Quran audio and text come from trusted public sources. You can change this later from the footer."
            : "نستخدم تخزينًا ضروريًا لعمل الموقع (تسجيل الدخول واللغة والمظهر). وبموافقتك نُسجّل زيارة مجهولة لعداد الزوار، وقد نستخدم أدوات قياس مشابهة. تلاوة القرآن ونصّه من مصادر عامة موثوقة. يمكنك تغيير اختيارك لاحقًا من أسفل الصفحة."}
        </p>
        <p className="cookie-consent__links">
          <a href="/#privacy">{en ? "Privacy policy" : "سياسة الخصوصية"}</a>
        </p>
        <div className="cookie-consent__actions">
          <button type="button" className="cookie-consent__reject" onClick={() => choose("rejected")}>
            {en ? "Reject" : "أرفض"}
          </button>
          <button type="button" className="cookie-consent__accept" onClick={() => choose("accepted")}>
            {en ? "Accept" : "موافق"}
          </button>
        </div>
      </div>
    </div>
  );
}

export { reopenConsent };
