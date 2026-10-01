/* أقسام محتوى شبيهة بالمكتبة — تأملات، نماذج من حفاظ المقرأة، قراءات في السند المتصل */
import Store from "./store.js";

export const CONTENT_LIBRARY_SECTIONS = {
  reflections: {
    slug: "reflections",
    sectionId: "quran-reflections",
    homeKey: "reflections",
    defaultIcon: "🌙",
    emptyAr: "سيُضاف المحتوى قريبًا بإذن الله.",
    emptyEn: "Content will be added soon, God willing.",
    updateEvent: "israa-reflections-update",
    admin: {
      icon: "🌙",
      title: "تأملات قرآنية",
      shortNav: "تأملات قرآنية",
      desc: "أضف تأملات وقراءات في آيات القرآن — PDF أو Google Drive أو رابط.",
      addBtn: "إضافة تأمل",
      listTitle: "تأملات منشورة",
      previewHash: "#quran-reflections",
      dashboard: "تأملات وتدبرات قرآنية في الصفحة الرئيسية",
    },
  },
  memorizers: {
    slug: "memorizers",
    sectionId: "memorizer-samples",
    homeKey: "memorizers",
    defaultIcon: "🏅",
    emptyAr: "سيُعرض نماذج من حفاظ المقرأة قريبًا بإذن الله.",
    emptyEn: "Samples from academy memorizers will appear soon.",
    updateEvent: "israa-memorizers-update",
    admin: {
      icon: "🏅",
      title: "نماذج من حفاظ المقرأة",
      shortNav: "نماذج من حفاظ المقرأة",
      desc: "أضف تسجيلات أو ملفات لنماذج من حفظة ومجازي المقرأة.",
      addBtn: "إضافة نموذج",
      listTitle: "نماذج منشورة",
      previewHash: "#memorizer-samples",
      dashboard: "نماذج صوتية أو مرئية من حفاظ المقرأة",
    },
  },
  isnad: {
    slug: "isnad",
    sectionId: "isnad-readings",
    homeKey: "isnad",
    defaultIcon: "📜",
    emptyAr: "سيُضاف محتوى «قراءات في السند المتصل» قريبًا بإذن الله.",
    emptyEn: "Readings in the connected isnad will be added soon.",
    updateEvent: "israa-isnad-update",
    admin: {
      icon: "📜",
      title: "قراءات في السند المتصل",
      shortNav: "قراءات في السند المتصل",
      desc: "أضف قراءات ومحاضرات في الإجازة والسند المتصل.",
      addBtn: "إضافة قراءة",
      listTitle: "قراءات منشورة",
      previewHash: "#isnad-readings",
      dashboard: "قراءات ومحتوى في السند المتصل",
    },
  },
};

const STORE_API = {
  reflections: {
    get: () => Store.getQuranReflections(),
    save: (arr) => Store.saveQuranReflections(arr),
    add: (entry) => Store.addQuranReflection(entry),
    update: (id, patch) => Store.updateQuranReflection(id, patch),
    remove: (id) => Store.removeQuranReflection(id),
  },
  memorizers: {
    get: () => Store.getMemorizerSamples(),
    save: (arr) => Store.saveMemorizerSamples(arr),
    add: (entry) => Store.addMemorizerSample(entry),
    update: (id, patch) => Store.updateMemorizerSample(id, patch),
    remove: (id) => Store.removeMemorizerSample(id),
  },
  isnad: {
    get: () => Store.getIsnadReadings(),
    save: (arr) => Store.saveIsnadReadings(arr),
    add: (entry) => Store.addIsnadReading(entry),
    update: (id, patch) => Store.updateIsnadReading(id, patch),
    remove: (id) => Store.removeIsnadReading(id),
  },
};

export function getContentLibraryStore(slug) {
  return STORE_API[slug] || null;
}

export function notifyContentLibraryUpdate(slug) {
  const ev = CONTENT_LIBRARY_SECTIONS[slug]?.updateEvent;
  if (ev && typeof window !== "undefined") window.dispatchEvent(new Event(ev));
}

export const CONTENT_LIBRARY_SLUGS = Object.keys(CONTENT_LIBRARY_SECTIONS);
