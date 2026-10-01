import { useEffect, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { fmtNum } from "../lib/format.js";
import { getVisitorCount, recordVisit, refreshVisitorCount, VISITOR_UPDATE } from "../lib/visitors.js";
import { CONSENT_EVENT } from "../lib/consent.js";
import { cloudOn } from "../lib/cloud.js";

export default function VisitorCounter() {
  const { lang } = useApp();
  const en = lang === "en";
  const [count, setCount] = useState(() => getVisitorCount());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const n = await recordVisit();
      if (!cancelled) setCount(n);
    })();

    const onUpdate = () => setCount(getVisitorCount());
    const onConsent = (e) => {
      onUpdate();
      if (e?.detail?.choice === "accepted") {
        recordVisit().then((n) => { if (!cancelled) setCount(n); });
      }
    };
    window.addEventListener(VISITOR_UPDATE, onUpdate);
    window.addEventListener(CONSENT_EVENT, onConsent);

    if (cloudOn()) {
      refreshVisitorCount().then((n) => { if (!cancelled) setCount(n); });
    }

    return () => {
      cancelled = true;
      window.removeEventListener(VISITOR_UPDATE, onUpdate);
      window.removeEventListener(CONSENT_EVENT, onConsent);
    };
  }, []);

  return (
    <div
      className="visitor-counter"
      title={en ? "Total site visitors" : "إجمالي زوار الموقع"}
      aria-label={en ? `Visitors: ${count}` : `عدد الزوار: ${count}`}
    >
      <svg className="visitor-counter__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
      </svg>
      <span className="visitor-counter__text">
        <span className="visitor-counter__label">{en ? "Visitors" : "الزوار"}</span>
        <span className="visitor-counter__num" aria-live="polite">{fmtNum(count, en)}</span>
      </span>
    </div>
  );
}
