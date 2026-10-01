/* خيارات الملف الوظيفي للمعلّم — يحدّدها المدير العام عند الموافقة أو الإضافة */

export const TEACHER_SPECIALTIES = [
  "حفظ القرآن الكريم",
  "تجويد وتحسين التلاوة",
  "القراءات العشر",
  "الإجازة بالسند",
  "تصحيح التلاوة",
  "تعليم الأطفال",
  "الحديث الشريف",
  "التفسير",
  "الفقه",
  "العقيدة",
  "السيرة النبوية",
  "علوم القرآن",
  "اللغة العربية",
  "متعدد التخصصات",
];

/** الدرجة العلمية / الإقرائية */
export const TEACHER_RANKS = [
  "حافظ متقن",
  "مجاز بالسند",
  "معلّم أول",
  "معلّم",
  "مساعد معلّم",
  "متدرّب",
  "دكتوراه",
  "ماجستير",
  "بكالوريوس علوم شرعية",
  "أخرى",
];

export function emptyTeacherMeta() {
  return {
    role: "",
    specialty: "",
    rank: "",
    programs: [],
    maxStudents: "",
    notes: "",
    active: true,
  };
}

export function metaFromSupervisor(s) {
  if (!s) return emptyTeacherMeta();
  const programs = Array.isArray(s.programs)
    ? s.programs.slice()
    : String(s.programs || "")
        .split("|")
        .map((p) => p.trim())
        .filter(Boolean);
  return {
    role: s.role || s.requestedRole || "",
    specialty: s.specialty || "",
    rank: s.rank || "",
    programs,
    maxStudents: s.maxStudents != null && s.maxStudents !== "" ? String(s.maxStudents) : "",
    notes: s.notes || "",
    active: s.active !== false,
  };
}

export function metaToPatch(meta) {
  const programs = Array.isArray(meta.programs) ? meta.programs.filter(Boolean) : [];
  const maxRaw = String(meta.maxStudents || "").trim();
  const maxStudents = maxRaw === "" ? "" : Math.max(0, parseInt(maxRaw, 10) || 0);
  return {
    role: (meta.role || "").trim(),
    specialty: (meta.specialty || "").trim(),
    rank: (meta.rank || "").trim(),
    programs,
    maxStudents,
    notes: (meta.notes || "").trim(),
    active: meta.active !== false,
  };
}

export function validateTeacherMeta(meta, { requireAll = true } = {}) {
  const p = metaToPatch(meta);
  if (requireAll) {
    if (!p.role) return "اختر الدور / المهمة";
    if (!p.specialty) return "اختر التخصص";
    if (!p.rank) return "اختر الدرجة";
  }
  return "";
}

export function formatTeacherMetaLine(s) {
  if (!s) return "";
  const parts = [s.role, s.specialty, s.rank].filter(Boolean);
  return parts.join(" · ");
}

export function teacherProgramList(s) {
  if (!s) return [];
  if (Array.isArray(s.programs)) return s.programs.map((p) => String(p || "").trim()).filter(Boolean);
  return String(s.programs || "")
    .split(/[|,،]/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function teacherMaxStudentsLabel(s) {
  const n = Number(s && (s.maxStudents ?? s.max_students));
  if (!Number.isFinite(n) || n <= 0) return "";
  return String(Math.round(n));
}
