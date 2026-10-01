/** مساعدات لوحة تحرير محتوى الصفحة الرئيسية */

export const HEADER_TABS = new Set([
  "schedule", "honor", "media", "blog", "library", "reflections", "memorizers", "isnad",
]);

export const NO_LIST_TABS = new Set(["word", "management", "intro", "license", "footer", "contact", "mushaf", "qiraat", "uthmani", "tarajim", "muhaffiz"]);

export function listKeyForTab(id, listMode) {
  if (id === "hero") return "stats";
  if (id === "about") return "bullets";
  if (id === "vision") return "cards";
  if (id === "policies" || id === "privacy" || id === "huffaz") return "sections";
  if (id === "online") return "features";
  if (id === "testimonials") return "quotes";
  if (id === "chat") return "quick";
  if (id === "register") return listMode === "programs" ? "programOptions" : "perks";
  return "items";
}

export function emptyItem(id, listMode) {
  const lk = listKeyForTab(id, listMode);
  const ts = Date.now();
  if (lk === "stats") return { id: "st" + ts, n: 100, ar: "", en: "" };
  if (lk === "bullets") return { id: "b" + ts, labelAr: "", labelEn: "", textAr: "", textEn: "" };
  if (lk === "cards") return { id: "card" + ts, titleAr: "", titleEn: "", bodyAr: "", bodyEn: "" };
  if (id === "teachers") return { id: "t" + ts, avatar: "؟", name: "", nameEn: "", role: "", roleEn: "", bio: "", bioEn: "" };
  if (id === "projects") return { id: "pr" + ts, icon: "📌", ar: "", en: "", arT: "", enT: "", tag: "", tagEn: "" };
  if (id === "faq") return { id: "q" + ts, ar: "", en: "", arA: "", enA: "" };
  if (id === "summer") return { id: "su" + ts, icon: "☀️", ar: "", en: "", arT: "", enT: "", dur: "", durEn: "", level: "", levelEn: "" };
  if (id === "links") return { id: "lk" + ts, icon: "🔗", ar: "", en: "", arT: "", enT: "", url: "" };
  if (id === "testimonials") return { id: "tq" + ts, a: "؟", ar: "", en: "", name: "", nameEn: "", who: "", whoEn: "" };
  if (id === "online") return { id: "on" + ts, h: "", hEn: "", p: "", pEn: "" };
  if (id === "policies" || id === "privacy" || id === "huffaz") return { id: "blk" + ts, ar: "", en: "", introAr: "", introEn: "", subAr: "", subEn: "", noteAr: "", noteEn: "", itemsAr: [], itemsEn: [] };
  if (id === "register" && listMode === "programs") return { id: "pg" + ts, ar: "", en: "" };
  if (id === "chat") return { id: "cq" + ts, ar: "", en: "" };
  return { id: "i" + ts, ar: "", en: "", arT: "", enT: "" };
}

export const PREVIEW_ANCHORS = {
  hero: "#hero", intro: "#hero", about: "#about", word: "#about", vision: "#vision",
  programs: "#programs", features: "#features", license: "#license", summer: "#summer",
  online: "#online", teachers: "#teachers", projects: "#projects", management: "#management",
  schedule: "#schedule", honor: "#honor", media: "#media", blog: "#blog", library: "#library",
  mushaf: "#mushaf",
  qiraat: "#qiraat",
  uthmani: "#uthmani",
  tarajim: "#tarajim",
  muhaffiz: "#muhaffiz",
  huffaz: "#huffaz",
  reflections: "#quran-reflections", memorizers: "#memorizer-samples", isnad: "#isnad-readings",
  regulations: "#rules", policies: "#policies", privacy: "#privacy", faq: "#faq",
  register: "#register", testimonials: "#reviews", links: "#links", contact: "#contact",
};
