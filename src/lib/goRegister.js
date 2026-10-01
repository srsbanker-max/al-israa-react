const INTENT_KEY = "israa_register_intent";

export function rememberRegisterIntent(program, role = "student") {
  try {
    sessionStorage.setItem(INTENT_KEY, JSON.stringify({
      program: String(program || "").trim(),
      role: role === "teacher" ? "teacher" : "student",
      at: Date.now(),
    }));
  } catch (_) { /* ignore */ }
}

export function consumeRegisterIntent() {
  try {
    const raw = sessionStorage.getItem(INTENT_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(INTENT_KEY);
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    if (Date.now() - Number(data.at || 0) > 15 * 60 * 1000) return null;
    return {
      program: String(data.program || "").trim(),
      role: data.role === "teacher" ? "teacher" : "student",
    };
  } catch (_) {
    return null;
  }
}

export function scrollRegisterIntoView() {
  const el =
    document.querySelector("#register .register__form") ||
    document.getElementById("register");
  if (!el) return false;
  const nav = document.querySelector(".navbar");
  const offset = (nav && nav.getBoundingClientRect().height) || 88;
  const top = el.getBoundingClientRect().top + window.pageYOffset - offset - 12;
  window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  return true;
}

/** انتقل إلى نموذج التسجيل في الصفحة الرئيسية، مع اختيار الدورة إن وُجدت. */
export function goToRegister(opts = {}) {
  const program = String(opts.program || "").trim();
  const role = opts.role === "teacher" ? "teacher" : "student";
  rememberRegisterIntent(program, role);
  if (typeof window === "undefined") return;

  const detail = { program, role };
  const path = window.location.pathname || "/";
  const onHome = path === "/" || path === "" || /\/index\.html$/i.test(path);
  if (!onHome) {
    window.location.assign("/#register");
    return;
  }

  try {
    document.body.classList.remove("modal-open", "intro-active");
  } catch (_) { /* ignore */ }

  if (window.location.hash !== "#register") {
    window.location.hash = "register";
  }

  window.dispatchEvent(new CustomEvent("israa:register", { detail }));
  scrollRegisterIntoView();
  window.setTimeout(scrollRegisterIntoView, 80);
  window.setTimeout(scrollRegisterIntoView, 320);
}
