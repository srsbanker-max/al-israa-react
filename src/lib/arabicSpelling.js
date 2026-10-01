/* تصحيح إملائي شائع للنصوص العربية الظاهرة في الموقع */

/** الاسم الرسمي */
export const ACADEMY_NAME_AR = "أكاديمية و مقرأة الإسراء العالمية";
export const ACADEMY_NAME_EN = "Al-Israa Global Quran Academy";
/** الاسم المختصر (عند الحاجة) */
export const ACADEMY_NAME_SHORT_AR = "أكاديمية و مقرأة الإسراء";

/** توحيد شكل الاسم الصحيح: مقرأة (بهمزة على الألف) لا مقرآة ولا مقراة */
export function fixArabicSpelling(text) {
  let s = String(text ?? "");
  if (!s) return s;
  try {
    s = s.normalize("NFC");
  } catch {
    /* ignore */
  }
  s = s
    // مقر + آ/ا/إ + ة → مقرأة (همزة فوق الألف)
    .replace(/مقر[\u0622\u0627\u0625]ة/g, "مقرأة")
    .replace(/مقرآة/g, "مقرأة")
    .replace(/مقرأه/g, "مقرأة")
    .replace(/مقرآء/g, "مقرأة")
    .replace(/مقراة/g, "مقرأة")
    .replace(/ان شاء الله/g, "إن شاء الله")
    .replace(/انشالله/g, "إن شاء الله")
    .replace(/مسئول/g, "مسؤول")
    .replace(/مسؤلية/g, "مسؤولية")
    .replace(/مسئولية/g, "مسؤولية");

  // ترقية الأسماء القديمة إلى الاسم الرسمي الحالي
  const token = "\u0001ACADEMY\u0001";
  s = s.replace(/أكاديمية و مقرأة الإسراء العالمية/g, token);
  s = s.replace(/أكاديمية مقرأة الإسراء العالمية/g, token);
  s = s.replace(/مقرأة الإسراء العالمية/g, token);
  s = s.replace(new RegExp(token, "g"), ACADEMY_NAME_AR);

  // الاسم المختصر فقط إن لم يكن متبوعًا بـ «العالمية»
  const shortToken = "\u0001ACADEMY_SHORT\u0001";
  s = s.replace(/أكاديمية و مقرأة الإسراء(?!\s*العالمية)/g, shortToken);
  s = s.replace(/أكاديمية مقرأة الإسراء(?!\s*العالمية)/g, shortToken);
  s = s.replace(new RegExp(shortToken, "g"), ACADEMY_NAME_SHORT_AR);
  return s;
}

export function fixArabicObjectStrings(obj, depth = 0) {
  if (obj == null || depth > 6) return obj;
  if (typeof obj === "string") return fixArabicSpelling(obj);
  if (Array.isArray(obj)) return obj.map((x) => fixArabicObjectStrings(x, depth + 1));
  if (typeof obj !== "object") return obj;
  const out = {};
  Object.keys(obj).forEach((k) => {
    out[k] = fixArabicObjectStrings(obj[k], depth + 1);
  });
  return out;
}
