/** انتقل إلى نموذج التقييم في الصفحة الرئيسية */

export function scrollReviewsIntoView(toForm = true) {
  const el =
    (toForm && document.getElementById("review-form")) ||
    document.getElementById("reviews") ||
    document.getElementById("testimonials");
  if (!el) return false;
  const nav = document.querySelector(".navbar");
  const offset = (nav && nav.getBoundingClientRect().height) || 88;
  const top = el.getBoundingClientRect().top + window.pageYOffset - offset - 12;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  return true;
}

export function goToReviews() {
  if (typeof window === "undefined") return;
  const path = window.location.pathname || "/";
  const onHome = path === "/" || path === "" || /\/index\.html$/i.test(path);
  if (!onHome) {
    window.location.assign("/#reviews");
    return;
  }
  if (window.location.hash !== "#reviews") {
    window.location.hash = "reviews";
  }
  scrollReviewsIntoView(true);
  window.setTimeout(() => scrollReviewsIntoView(true), 80);
  window.setTimeout(() => scrollReviewsIntoView(true), 320);
}
