/** تقييمات الزوار — تُنشر على الصفحة الرئيسية ويراجعها المشرف عند الحاجة */

export const REVIEWS_EVENT = "israa-reviews-update";
export const REVIEWS_STORE_KEY = "site_reviews";

export const RATING_LEVELS = [
  { stars: 5, ar: "ممتاز", en: "Excellent" },
  { stars: 4, ar: "جيد جدًا", en: "Very good" },
  { stars: 3, ar: "جيد", en: "Good" },
  { stars: 2, ar: "مقبول", en: "Fair" },
  { stars: 1, ar: "ضعيف", en: "Weak" },
];

const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCaptchaCode(len = 5) {
  let s = "";
  for (let i = 0; i < len; i += 1) {
    s += CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)];
  }
  return s;
}

export function ratingMeta(stars) {
  const n = clampStars(stars);
  return RATING_LEVELS.find((r) => r.stars === n) || RATING_LEVELS[0];
}

export function starGlyphs(stars) {
  const n = clampStars(stars);
  return "★".repeat(n) + "☆".repeat(5 - n);
}

export function clampStars(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 5;
  return Math.max(1, Math.min(5, Math.round(n)));
}

function clean(str, max) {
  return String(str || "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function normalizeReview(raw, i = 0) {
  const r = raw && typeof raw === "object" ? raw : {};
  const id = String(r.id || ("rv" + Date.now() + "-" + i));
  return {
    id,
    name: clean(r.name, 80),
    role: clean(r.role, 80),
    stars: clampStars(r.stars),
    text: clean(r.text, 1200),
    at: String(r.at || new Date().toISOString()),
    hidden: !!r.hidden,
  };
}

export function normalizeReviews(raw) {
  const arr = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []);
  return arr.map(normalizeReview).filter((r) => r.name && r.text);
}

export function publishedReviews(list) {
  return normalizeReviews(list).filter((r) => !r.hidden);
}

export function reviewsSummary(list) {
  const pub = publishedReviews(list);
  const count = pub.length;
  const avg = count ? pub.reduce((sum, r) => sum + r.stars, 0) / count : 0;
  return { count, avg: Math.round(avg * 10) / 10 };
}

export function notifyReviews() {
  try { window.dispatchEvent(new Event(REVIEWS_EVENT)); } catch (_) { /* ignore */ }
}

export function initialFromName(name) {
  const t = String(name || "").trim();
  return t ? t.slice(0, 1) : "؟";
}
