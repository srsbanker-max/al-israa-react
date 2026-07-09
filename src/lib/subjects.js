/* المواد والدورات — قائمة افتراضية + حسابات الدرجات */

export const DEFAULT_SUBJECTS = [
  { id: "tajweed", ar: "التجويد", en: "Tajweed", icon: "📖" },
  { id: "lessons", ar: "الدروس الشرعية", en: "Islamic lessons", icon: "📚" },
  { id: "memorization", ar: "الحفظ", en: "Memorization", icon: "🕌" },
  { id: "recitation", ar: "التلاوة", en: "Recitation", icon: "🎧" },
  { id: "arabic", ar: "اللغة العربية", en: "Arabic", icon: "✍️" },
  { id: "fiqh", ar: "الفقه", en: "Fiqh", icon: "⚖️" },
];

export function subjectLabel(sub, en = false) {
  if (!sub) return "";
  return en ? (sub.en || sub.ar) : sub.ar;
}

export function notifySubjectsUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-subjects-update"));
}

export function notifySubjectGradesUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-subject-grades-update"));
}

export function clampPercent(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function buildStudentSubjectRows(subjects, grades, studentId) {
  return (subjects || []).map((sub) => {
    const g = (grades || []).find((x) => x.studentId === studentId && x.subjectId === sub.id);
    const score = g?.score != null && g.score !== "" ? clampPercent(g.score) : null;
    const completion = g?.completion != null && g.completion !== "" ? clampPercent(g.completion) : null;
    return {
      subjectId: sub.id,
      subject: sub,
      score,
      completion,
      note: g?.note || "",
      updatedBy: g?.updatedBy || "",
      date: g?.date || "",
      gradeId: g?.id || "",
    };
  });
}

/** متوسط الدرجات من 100 — يعتمد على المواد التي أُدخلت درجاتها */
export function averageSubjectScore(rows) {
  const scored = (rows || []).filter((r) => r.score != null && Number.isFinite(r.score));
  if (!scored.length) return null;
  return Math.round(scored.reduce((s, r) => s + r.score, 0) / scored.length);
}

export function canEditStudentGrades({ student, editorName, isAdmin }) {
  if (isAdmin) return true;
  if (!editorName || !student) return false;
  const sup = String(student.supervisor || "").trim();
  if (!sup) return false;
  return sup === String(editorName).trim();
}
