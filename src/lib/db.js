/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — Supabase data layer (CRUD)
   - يحوّل بين أعمدة قاعدة البيانات (snake_case) وأشكال الواجهة (camelCase).
   - كل دالة تُرجع null عند الفشل/التعطّل ليتمكّن النداء من الرجوع المحلي.
   ============================================================ */
import { supabase, supaOn } from "./supabase.js";

/* تحويل صف قاعدة البيانات -> كائن الواجهة، والعكس، لكل جدول */
const MAP = {
  registrations: { table: "registrations" },
  supervisors: {
    table: "supervisors",
    toJs: (r) => ({
      ...r,
      requestedRole: r.requested_role || "",
      userId: r.user_id || "",
      createdAt: r.created_at || "",
      maxStudents: r.max_students != null ? r.max_students : "",
      programs: Array.isArray(r.programs)
        ? r.programs
        : String(r.programs || "")
            .split("|")
            .map((p) => p.trim())
            .filter(Boolean),
      active: r.active !== false && r.active !== "false",
    }),
    toDb: (o) => {
      const programs = Array.isArray(o.programs)
        ? o.programs.filter(Boolean).join("|")
        : String(o.programs || "");
      const maxRaw = o.maxStudents != null && o.maxStudents !== "" ? Number(o.maxStudents) : null;
      return {
        ...strip(o, ["requestedRole", "userId", "createdAt", "maxStudents", "programs", "active"]),
        requested_role: o.requestedRole || "",
        user_id: o.userId || "",
        created_at: o.createdAt || o.created_at || new Date().toISOString(),
        max_students: Number.isFinite(maxRaw) ? maxRaw : null,
        programs,
        active: o.active !== false,
      };
    },
  },
  management: { table: "management" },
  schedule: { table: "schedule" },
  live: {
    table: "live_sessions",
  },
  progress: {
    table: "progress",
    toJs: (r) => ({ ...r, studentId: r.student_id }),
    toDb: (o) => ({ ...strip(o, ["studentId"]), student_id: o.studentId }),
  },
  tasks: {
    table: "tasks",
    toJs: (r) => ({ ...r, studentId: r.student_id, submittedAt: r.submitted_at }),
    toDb: (o) => ({ ...strip(o, ["studentId", "submittedAt"]), student_id: o.studentId, submitted_at: o.submittedAt || "" }),
  },
  exams: {
    table: "exams",
    toJs: (r) => ({ ...r, studentId: r.student_id }),
    toDb: (o) => ({ ...strip(o, ["studentId"]), student_id: o.studentId }),
  },
  messages: {
    table: "messages",
    toJs: (r) => ({ ...r, studentId: r.student_id, from: r.from_who }),
    toDb: (o) => ({ ...strip(o, ["studentId", "from"]), student_id: o.studentId, from_who: o.from || "student" }),
  },
  honors: { table: "honors" },
  blog: { table: "blog" },
  certificates: {
    table: "certificates",
    toJs: (r) => ({ ...(r.data || {}), id: r.id, studentId: r.student_id, issuedAt: r.issued_at }),
    toDb: (o) => ({ id: o.id, student_id: o.studentId || "", issued_at: o.issuedAt || new Date().toISOString(), data: strip(o, ["id", "studentId", "issuedAt"]) }),
  },
};

function strip(obj, keys) {
  const out = { ...obj };
  keys.forEach((k) => delete out[k]);
  return out;
}
function jsOf(name, row) { const m = MAP[name]; return m.toJs ? m.toJs(row) : row; }
function dbOf(name, obj) { const m = MAP[name]; return m.toDb ? m.toDb(obj) : obj; }

/* قراءة كل صفوف جدول (مع تحويلها لأشكال الواجهة) */
export async function list(name) {
  if (!supaOn() || !MAP[name]) return null;
  try {
    const { data, error } = await supabase.from(MAP[name].table).select("*");
    if (error) throw error;
    return (data || []).map((r) => jsOf(name, r));
  } catch (e) { return null; }
}

/* إدراج/تحديث صف واحد */
export async function upsert(name, obj) {
  if (!supaOn() || !MAP[name]) return null;
  try {
    const { error } = await supabase.from(MAP[name].table).upsert(dbOf(name, obj));
    if (error) throw error;
    return true;
  } catch (e) { return null; }
}

/* تحديث حقول محدّدة بالمعرّف */
export async function patch(name, id, fields) {
  if (!supaOn() || !MAP[name]) return null;
  try {
    const dbFields = dbOf(name, { id, ...fields });
    delete dbFields.id;
    const { error } = await supabase.from(MAP[name].table).update(dbFields).eq("id", id);
    if (error) throw error;
    return true;
  } catch (e) { return null; }
}

/* حذف صف بالمعرّف */
export async function remove(name, id) {
  if (!supaOn() || !MAP[name]) return null;
  try {
    const { error } = await supabase.from(MAP[name].table).delete().eq("id", id);
    if (error) throw error;
    return true;
  } catch (e) { return null; }
}

/* استبدال كل صفوف جدول (للجداول التي تُحفظ ككتلة واحدة) */
export async function replaceAll(name, arr) {
  if (!supaOn() || !MAP[name]) return null;
  try {
    const t = MAP[name].table;
    await supabase.from(t).delete().neq("id", "__none__");
    if (arr && arr.length) {
      const { error } = await supabase.from(t).insert(arr.map((o) => dbOf(name, o)));
      if (error) throw error;
    }
    return true;
  } catch (e) { return null; }
}

export default { list, upsert, patch, remove, replaceAll };
