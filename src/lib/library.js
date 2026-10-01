/* عناصر المكتبة الافتراضية — كتب ومصادر وروابط */

import { extractGoogleDriveId, googleDrivePreviewUrl, isGoogleDriveUrl } from "./media.js";

export const MAX_LIBRARY_PDF_MB = 100;

export const DEFAULT_LIBRARY = [
  {
    id: "lib_mushaf",
    icon: "🕌",
    ar: "مصحف المدينة المنورة",
    en: "Madinah Mushaf",
    arT: "تحميل نسخة PDF رسمية من مصحف المدينة المنورة (رواية حفص) — مجمع الملك فهد لطباعة المصحف الشريف.",
    enT: "Download the official Madinah Mushaf PDF (Hafs narration) from King Fahd Complex.",
    url: "https://epub.qurancomplex.gov.sa/issues/hafs/standardthree/offline/download.pdf",
    cta: "حمّل",
    ctaEn: "Download",
  },
  {
    id: "lib1",
    icon: "📖",
    ar: "المصحف الإلكتروني",
    en: "Digital Mushaf",
    arT: "اقرأ القرآن الكريم برسم المصحف مع إمكانية التنقّل بين السور.",
    enT: "Read the Quran in mushaf script with easy navigation between surahs.",
    url: "https://quran.com",
    cta: "افتح",
    ctaEn: "Open",
  },
  {
    id: "lib2",
    icon: "🎧",
    ar: "مكتبة التلاوات",
    en: "Recitations library",
    arT: "تلاواتٌ صوتيةٌ لكبار القرّاء للاستماع والمتابعة والحفظ.",
    enT: "Audio recitations by renowned reciters for listening and memorization.",
    url: "https://quranicaudio.com",
    cta: "استمع",
    ctaEn: "Listen",
  },
  {
    id: "lib3",
    icon: "📝",
    ar: "مذكّرات الحفظ",
    en: "Memorization sheets",
    arT: "جداولُ ومتابعاتُ حفظٍ قابلةٌ للطباعة تساعدك على التنظيم.",
    enT: "Printable memorization trackers to help you stay organized.",
    url: "#register",
    cta: "حمّل",
    ctaEn: "Download",
  },
  {
    id: "lib4",
    icon: "📚",
    ar: "كتب التجويد",
    en: "Tajweed books",
    arT: "مراجعُ مختارةٌ في أحكام التجويد والقراءات لطلاب العلم.",
    enT: "Selected references in tajweed and readings for students.",
    url: "https://shamela.ws",
    cta: "تصفّح",
    ctaEn: "Browse",
  },
  {
    id: "lib5",
    icon: "🧭",
    ar: "أدوات التفسير",
    en: "Tafsir tools",
    arT: "تفاسيرُ ميسّرةٌ لفهم معاني الآيات وتدبّرها.",
    enT: "Accessible tafsir to understand and reflect on the verses.",
    url: "https://tafsir.app",
    cta: "افتح",
    ctaEn: "Open",
  },
  {
    id: "lib6",
    icon: "📿",
    ar: "أذكارٌ وأدعية",
    en: "Adhkar & du'a",
    arT: "حصنٌ من الأذكار والأدعية المأثورة لرفقتك اليومية.",
    enT: "A fortress of authentic adhkar and supplications for your day.",
    url: "https://hisnmuslim.com",
    cta: "افتح",
    ctaEn: "Open",
  },
];

export function notifyLibraryUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-library-update"));
}

export function isExternalLibraryUrl(url) {
  const s = String(url || "").trim();
  return /^https?:\/\//i.test(s) || s.startsWith("/uploads/");
}

export function isLibraryDriveUrl(url) {
  return isGoogleDriveUrl(url);
}

export function resolveLibraryHref(item) {
  const url = String(item?.url || "").trim();
  if (!url) return "#";
  const driveId = extractGoogleDriveId(url);
  if (driveId) return googleDrivePreviewUrl(driveId);
  return url;
}

export function isLibraryPdfLink(url) {
  const s = String(url || "").trim();
  return !!extractGoogleDriveId(s) || /\.pdf(\?|$)/i.test(s);
}
