import { goToReviews } from "../lib/goReviews.js";
import { useApp } from "../context/AppContext.jsx";

export default function ReviewLaunch({ onClick }) {
  const { lang } = useApp();
  const en = lang === "en";
  const label = en ? "Rate the academy" : "قيّم المقرأة";

  return (
    <button
      type="button"
      className="review-launch"
      aria-label={label}
      title={label}
      onClick={() => { if (onClick) onClick(); goToReviews(); }}
    >
      <span aria-hidden="true">★</span>
    </button>
  );
}
