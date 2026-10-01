/* برامج المقرأة ومستويات الطلاب — مصدر موحّد للقوائم */

/** خدمات المقرأة المعروضة للتسجيل وللقسم «ماذا نقدّم» */
export const ACADEMY_PROGRAMS = [
  { id: "p1", ar: "برنامج حفظ ومراجعة القرآن الكريم لجميع الأعمار", en: "Quran memorization and revision for all ages" },
  { id: "p2", ar: "برنامج تحسين تلاوة وأحكام التجويد", en: "Recitation improvement and tajweed" },
  { id: "p3", ar: "إجازات بالسند المتصل", en: "Ijazah with connected chain" },
  { id: "p4", ar: "محاضرات في القرآن وعلومه", en: "Lectures in the Quran and its sciences" },
  { id: "p5", ar: "دورات في التفسير", en: "Tafsir courses" },
];

export const PROGRAM_NAMES = ACADEMY_PROGRAMS.map((p) => p.ar);

/** مستويات الدراسة للطالب (اختياري — يحدّده المعلّم أو المشرف) */
export const STUDENT_LEVELS = [
  { value: "1", ar: "المستوى الأول", en: "Level 1" },
  { value: "2", ar: "المستوى الثاني", en: "Level 2" },
  { value: "3", ar: "المستوى الثالث", en: "Level 3" },
  { value: "4", ar: "المستوى الرابع", en: "Level 4" },
];

export function normalizeStudyLevel(raw) {
  const v = String(raw || "").trim();
  if (STUDENT_LEVELS.some((l) => l.value === v)) return v;
  return "";
}

export function studyLevelLabel(raw, { en = false } = {}) {
  const v = normalizeStudyLevel(raw);
  const hit = STUDENT_LEVELS.find((l) => l.value === v);
  if (!hit) return "";
  return en ? hit.en : hit.ar;
}

/** البرامج الخمسة فقط — لا تُعاد القوائم القديمة */
export function mergeProgramOptions(savedList) {
  const defaults = ACADEMY_PROGRAMS.map((p) => ({ ...p }));
  if (!Array.isArray(savedList) || !savedList.length) return defaults;
  const byAr = new Map();
  savedList.forEach((p) => {
    const row = typeof p === "string" ? { ar: p } : (p || {});
    const ar = String(row.ar || "").trim();
    if (ar) byAr.set(ar, row);
  });
  return defaults.map((d) => {
    const hit = byAr.get(d.ar);
    return hit ? { ...d, ...hit, id: d.id, ar: d.ar, en: hit.en || d.en } : d;
  });
}
