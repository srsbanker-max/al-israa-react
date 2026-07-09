/* ============================================================
   مقرأة الإسراء العالمية — data loading
   الأولوية: Supabase (إن ضُبطت المفاتيح) ثم التخزين المحلي.
   ============================================================ */
import Store from "./store.js";
import Db from "./db.js";
import { supaOn } from "./supabase.js";

// يرجع مصفوفة Supabase إن نجحت، وإلا القيمة المحلية.
async function loadList(name, localGetter, { fallbackIfEmpty = false } = {}) {
  if (supaOn()) {
    const rows = await Db.list(name);
    if (Array.isArray(rows) && (!fallbackIfEmpty || rows.length)) return rows;
  }
  return localGetter();
}

export async function loadSchedule() {
  return loadList("schedule", () => Store.getSchedule());
}
export async function loadManagement() {
  return loadList("management", () => Store.getManagement(), { fallbackIfEmpty: true });
}
export async function loadSupervisors() {
  return loadList("supervisors", () => Store.getSupervisors(), { fallbackIfEmpty: true });
}
export async function loadProgress() {
  return loadList("progress", () => Store.getProgress());
}
export async function loadTasks() {
  return loadList("tasks", () => Store.getTasks());
}
export async function loadExams() {
  return loadList("exams", () => Store.getExams());
}
export async function loadMessages() {
  return loadList("messages", () => Store.getMessages());
}
export async function loadLiveSessions() {
  return loadList("live", () => Store.getLiveSessions());
}
export async function loadBlog() {
  return loadList("blog", () => Store.getBlog(), { fallbackIfEmpty: true });
}
export async function loadHonors() {
  return loadList("honors", () => Store.getHonors(), { fallbackIfEmpty: true });
}
export async function loadMedia() {
  return loadList("media", () => Store.getMedia(), { fallbackIfEmpty: true });
}
export async function loadLibrary() {
  return loadList("library", () => Store.getLibrary(), { fallbackIfEmpty: true });
}
export async function loadSubjects() {
  return loadList("subjects", () => Store.getSubjects(), { fallbackIfEmpty: true });
}
export async function loadSubjectGrades() {
  return loadList("subjectGrades", () => Store.getSubjectGrades());
}
export async function loadFees() {
  return loadList("fees", () => Store.getFees());
}
export async function loadHomeContent() {
  return Store.getHomeContent();
}
export async function loadRegistrations() {
  return loadList("registrations", () => (Store.getRegistrations ? Store.getRegistrations() : []));
}

// تسجيل دخول المعلّم/المشرف عبر الاسم أو رقم الهاتف من قائمة المشرفين.
export async function lookupSupervisor(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  const list = await loadSupervisors();
  const ql = raw.toLowerCase();
  const qd = raw.replace(/\D/g, "");
  const hit = (list || []).find((s) => {
    const nm = String(s.name || "").trim().toLowerCase();
    const ph = String(s.phone || "").replace(/\D/g, "");
    return (nm && nm === ql) || (qd && ph && ph === qd) || (nm && ql.length > 2 && nm.includes(ql));
  });
  return hit ? { id: hit.id || "", name: hit.name || "", phone: hit.phone || "", gender: hit.gender || "", role: hit.role || "" } : null;
}

export async function lookupUser(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  const ql = raw.toLowerCase();
  const qd = raw.replace(/\D/g, "");
  const list = await loadRegistrations();
  const hit = (list || []).find((r) => {
    const em = String(r.email || "").trim().toLowerCase();
    const ph = String(r.phone || "").replace(/\D/g, "");
    return (em && em === ql) || (qd && ph && ph === qd);
  });
  return hit
    ? { id: hit.id || "", name: hit.name, program: hit.program, supervisor: hit.supervisor || "", email: hit.email || "", phone: hit.phone || "", gender: hit.gender || "" }
    : null;
}
