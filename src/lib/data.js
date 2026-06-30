/* ============================================================
   مقرأة الإسراء العالمية — data loading (cloud first, local fallback)
   ============================================================ */
import Store from "./store.js";
import Cloud, { cloudOn } from "./cloud.js";

export async function loadSchedule() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchSchedule();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getSchedule();
}

export async function loadManagement() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchManagement();
      if (res && res.ok && Array.isArray(res.data) && res.data.length) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getManagement();
}

export async function loadSupervisors() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchSupervisors();
      if (res && res.ok && Array.isArray(res.data) && res.data.length) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getSupervisors();
}

export async function loadProgress() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchProgress();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getProgress();
}

export async function loadTasks() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchTasks();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getTasks();
}

export async function loadExams() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchExams();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getExams();
}

export async function loadMessages() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchMessages();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getMessages();
}

export async function loadLiveSessions() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchLive();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getLiveSessions();
}

export async function loadBlog() {
  // المدوّنة تُحفظ محليًا (مصدرها لوحة الإدارة والمشرفون).
  return Store.getBlog();
}

export async function loadHonors() {
  // لوحة الشرف تُحفظ محليًا (مصدرها لوحة الإدارة) — لا يلزم تكامل سحابي.
  return Store.getHonors();
}

export async function loadRegistrations() {
  if (cloudOn()) {
    try {
      const res = await Cloud.fetchRegistrations();
      if (res && res.ok && Array.isArray(res.data)) return res.data;
    } catch (e) { /* fall back */ }
  }
  return Store.getRegistrations ? Store.getRegistrations() : [];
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
  return hit ? { id: hit.id || "", name: hit.name || "", phone: hit.phone || "", gender: hit.gender || "" } : null;
}

export async function lookupUser(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  if (cloudOn()) {
    try {
      const r = await Cloud.lookup(raw);
      if (r && r.ok && r.found) {
        return { id: r.id || "", name: r.name, program: r.program, supervisor: r.supervisor || "", email: r.email || "", phone: r.phone || "", gender: r.gender || "" };
      }
    } catch (e) { /* fall back to local */ }
  }
  const ql = raw.toLowerCase();
  const qd = raw.replace(/\D/g, "");
  const list = Store.getRegistrations ? Store.getRegistrations() : [];
  const hit = list.find((r) => {
    const em = String(r.email || "").trim().toLowerCase();
    const ph = String(r.phone || "").replace(/\D/g, "");
    return (em && em === ql) || (qd && ph && ph === qd);
  });
  return hit
    ? { id: hit.id || "", name: hit.name, program: hit.program, supervisor: hit.supervisor || "", email: hit.email || "", phone: hit.phone || "", gender: hit.gender || "" }
    : null;
}
