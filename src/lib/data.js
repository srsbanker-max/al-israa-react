/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — data loading
   الأولوية: PHP API ثم التخزين المحلي عند فشل الشبكة.
   ============================================================ */
import { apiList, ENTITY_FILE } from "./apiClient.js";
import { flushPendingApi, pushMissingToApi, isRememberedDeleted } from "./persist.js";
import Store from "./store.js";
import { emailsEqual, phonesEqual, samePerson } from "./contactNormalize.js";
import { verifyAccountPassword } from "./serverAuth.js";
import { isAccountActive, isStudentRejected, isStudentPending, normalizeStudentStatus, normalizeTeacherStatus } from "./accountStatus.js";
import { jsonStoreGet } from "./jsonStore.js";

const inflight = new Map();
function coalesced(key, fn) {
  const existing = inflight.get(key);
  if (existing) return existing;
  const p = Promise.resolve().then(fn).finally(() => {
    if (inflight.get(key) === p) inflight.delete(key);
  });
  inflight.set(key, p);
  return p;
}

async function loadList(entity, localGetter, localSaver) {
  return coalesced(entity, async () => {
    const local = typeof localGetter === "function" ? localGetter() : [];
    if (ENTITY_FILE[entity]) {
      try {
        const rows = await apiList(entity);
        if (Array.isArray(rows)) {
          const merged = mergeById(entity, rows, local);
          if (typeof localSaver === "function") {
            try { localSaver(merged); } catch (_) { /* ignore */ }
          }
          pushMissingToApi(entity, rows, merged);
          return merged;
        }
      } catch (e) {
        console.warn("[API] load " + entity + " failed:", e.message || e);
      }
    }
    return local;
  });
}

function mergeById(entity, remote, local) {
  const rows = (Array.isArray(remote) ? remote.filter(Boolean) : []).filter((r) => r && r.id && !isRememberedDeleted(entity, r.id));
  /* المحتوى العام يُؤخذ من الخادم فقط حتى لا يُعاد إنشاء عنصر محذوف من النسخة المحلية */
  if (entity === "media" || entity === "blog" || entity === "library" || entity === "honors") {
    return rows;
  }
  const loc = Array.isArray(local) ? local.filter(Boolean) : [];
  const ids = new Set(rows.map((r) => r && r.id).filter(Boolean));
  const extras = loc.filter((r) => r && r.id && !ids.has(r.id) && !isRememberedDeleted(entity, r.id));
  return extras.length ? rows.concat(extras) : rows;
}

/** دمج المعلّمين: الخادم أولًا، مع إسقاط النسخ المحلية المكررة (بريد/هاتف/اسم معلّق). */
function mergeSupervisors(remote, local) {
  const rows = Array.isArray(remote) ? remote.filter(Boolean) : [];
  const loc = Array.isArray(local) ? local.filter(Boolean) : [];
  const ids = new Set(rows.map((r) => r && r.id).filter(Boolean));
  const extras = loc.filter((r) => {
    if (!r || !r.id || ids.has(r.id)) return false;
    const pending = Store.isSupervisorPending(r);
    if (rows.some((rem) => samePerson(rem, r, { allowName: pending }))) return false;
    return true;
  });
  return extras.length ? rows.concat(extras) : rows;
}

export async function loadSchedule() {
  return loadList("schedule", () => Store.getSchedule(), (arr) => Store.saveSchedule(arr));
}
export async function loadManagement() {
  return loadList("management", () => Store.getManagement(), (arr) => Store.saveManagement(arr));
}
export async function loadSupervisors() {
  return coalesced("supervisors", async () => {
    const local = Store.getSupervisors();
    try {
      const rows = await apiList("supervisors");
      if (!Array.isArray(rows)) return local;
      const merged = mergeSupervisors(rows, local);
      Store.saveSupervisors(merged);
      pushMissingToApi("supervisors", rows, merged);
      return merged;
    } catch (e) {
      console.warn("[API] load supervisors failed:", e.message || e);
      return local;
    }
  });
}

export async function loadApprovedSupervisors() {
  const list = await loadSupervisors();
  return (list || []).filter((s) => Store.isSupervisorApproved(s));
}

export async function loadPendingSupervisors() {
  const list = await loadSupervisors();
  return (list || []).filter((s) => Store.isSupervisorPending(s));
}

/** اختر سجل المعلّم المطابق مع تفضيل المعتمد على المعلّق المكرر. */
export function pickSupervisorMatch(list, me) {
  if (!me) return null;
  const hits = (list || []).filter((s) =>
    (me.id && (s.id === me.id || s.userId === me.id))
    || emailsEqual(s.email, me.email)
    || phonesEqual(s.phone, me.phone)
    || samePerson(s, { name: me.name, gender: me.gender, email: me.email, phone: me.phone }, { allowName: true })
  );
  if (!hits.length) return null;
  hits.sort((a, b) => {
    const rank = (s) => {
      const st = normalizeTeacherStatus(s.status);
      if (st === "approved") return 0;
      if (st === "pending") return 1;
      return 2;
    };
    return rank(a) - rank(b);
  });
  return hits[0];
}

/** ربط حساب معلّم بسجله في قائمة المعلّمين (بالمعرّف أو البريد أو الاسم). */
export async function findSupervisorForMe(me) {
  if (!me) return null;
  const list = await loadSupervisors();
  return pickSupervisorMatch(list, me);
}
export async function loadProgress() {
  return loadList("progress", () => Store.getProgress(), (arr) => Store.saveProgress(arr));
}
export async function loadTasks() {
  return loadList("tasks", () => Store.getTasks(), (arr) => Store.saveTasks(arr));
}
export async function loadExams() {
  return loadList("exams", () => Store.getExams(), (arr) => Store.saveExams(arr));
}
export async function loadMessages() {
  return loadList("messages", () => Store.getMessages(), (arr) => Store.saveMessages(arr));
}
export async function loadLiveSessions() {
  return loadList("live", () => Store.getLiveSessions(), (arr) => Store.saveLiveSessions(arr));
}
export async function loadBlog() {
  return loadList("blog", () => Store.getBlog(), (arr) => Store.saveBlog(arr));
}
export async function loadHonors() {
  return loadList("honors", () => Store.getHonors(), (arr) => Store.saveHonors(arr));
}
export async function loadMedia() {
  return loadList("media", () => Store.getMedia(), (arr) => Store.saveMedia(arr));
}
export async function loadLibrary() {
  const rows = await loadList("library", () => Store.getLibrary(), (arr) => Store.saveLibrary(arr));
  if (Array.isArray(rows) && rows.length) return rows;
  const local = Store.getLibrary();
  return local.length ? local : Store.getDefaultLibrary();
}
async function loadJsonList(key, localGetter, localSaver) {
  try {
    const payload = await jsonStoreGet(key);
    if (Array.isArray(payload)) {
      if (typeof localSaver === "function") localSaver(payload);
      return payload;
    }
  } catch (e) {
    console.warn("[API] load " + key + " failed:", e.message || e);
  }
  return localGetter();
}

export async function loadQuranReflections() {
  return loadJsonList("content_reflections", () => Store.getQuranReflections(), (arr) => Store.saveQuranReflections(arr));
}
export async function loadMemorizerSamples() {
  return loadJsonList("content_memorizers", () => Store.getMemorizerSamples(), (arr) => Store.saveMemorizerSamples(arr));
}
export async function loadIsnadReadings() {
  return loadJsonList("content_isnad", () => Store.getIsnadReadings(), (arr) => Store.saveIsnadReadings(arr));
}
export async function loadHomeContent() {
  try {
    const payload = await jsonStoreGet("home_content");
    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      Store.saveHomeContent(payload);
    }
  } catch (e) {
    console.warn("[API] load home_content failed:", e.message || e);
  }
  return Store.getHomeContent();
}
export async function loadAppSettings() {
  try {
    const rows = await apiList("app_settings");
    const row = Array.isArray(rows) ? rows.find((r) => r && (r.academyName || r.adminPasswordSet || r.email)) || rows[0] : null;
    if (row && typeof row === "object") {
      const { id, ...rest } = row;
      if (Object.keys(rest).length) Store.saveSettings(rest);
    }
  } catch (e) {
    console.warn("[API] load app_settings failed:", e.message || e);
  }
  return Store.getSettings();
}
export async function loadSubjects() {
  return loadList("subjects", () => Store.getSubjects(), (arr) => Store.saveSubjects(arr));
}
export async function loadSubjectGrades() {
  return loadList("subjectGrades", () => Store.getSubjectGrades(), (arr) => Store.saveSubjectGrades(arr));
}
export async function loadMuhaffizScores() {
  return loadList("muhaffizScores", () => Store.getMuhaffizScores(), (arr) => Store.saveMuhaffizScores(arr));
}
export async function loadFees() {
  return loadList("fees", () => Store.getFees(), (arr) => Store.saveFees(arr));
}
function mergeLocalExtras(remote, local) {
  const rows = Array.isArray(remote) ? remote.filter(Boolean) : [];
  const loc = Array.isArray(local) ? local.filter(Boolean) : [];
  const ids = new Set(rows.map((r) => r.id).filter(Boolean));
  const emails = new Set(rows.map((r) => String(r.email || "").trim().toLowerCase()).filter(Boolean));
  const extras = loc.filter((r) => {
    if (!r.id || ids.has(r.id)) return false;
    const em = String(r.email || "").trim().toLowerCase();
    if (em && emails.has(em)) return false;
    return true;
  });
  return extras.length ? rows.concat(extras) : rows;
}

export async function loadRegistrations() {
  return coalesced("registrations", async () => {
    const local = Store.getRegistrations ? Store.getRegistrations() : [];
    try {
      const rows = await apiList("registrations");
      if (!Array.isArray(rows)) return local;
      const merged = mergeLocalExtras(rows, local);
      if (Store.saveRegistrations) Store.saveRegistrations(merged, true);
      pushMissingToApi("registrations", rows, merged);
      return merged;
    } catch (e) {
      console.warn("[API] load registrations failed:", e.message || e);
      return local;
    }
  });
}
export async function loadCertificates() {
  return loadList("certificates", () => Store.getCertificates(), (arr) => Store.saveCertificates(arr));
}
export async function loadDeputies() {
  return loadList("deputies", () => (Store.getDeputies ? Store.getDeputies() : []), (arr) => Store.saveDeputies(arr));
}

/** جلب كل الجداول من الخادم إلى التخزين المحلي حتى تظهر على أي جهاز. */
export async function hydrateStoreFromApi() {
  const flush = flushPendingApi().catch((e) => {
    console.warn("[API] flush pending failed:", e && e.message ? e.message : e);
  });
  await Promise.all([
    loadRegistrations(),
    loadSupervisors(),
    loadDeputies(),
    loadSchedule(),
    loadProgress(),
    loadTasks(),
    loadExams(),
    loadMessages(),
    loadLiveSessions(),
    loadHonors(),
    loadBlog(),
    loadMedia(),
    loadLibrary(),
    loadSubjects(),
    loadSubjectGrades(),
    loadMuhaffizScores(),
    loadFees(),
    loadCertificates(),
    loadManagement(),
  ].map((p) => p.catch((e) => {
    console.warn("[API] hydrate failed:", e && e.message ? e.message : e);
    return null;
  })));
  await Promise.race([flush, new Promise((resolve) => setTimeout(resolve, 2500))]);
}
export async function loadProfiles() {
  return loadList("profiles", () => []);
}

// تسجيل دخول المعلّم عبر البريد أو الاسم أو رقم الهاتف + كلمة المرور.
export async function lookupSupervisor(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  const list = await loadSupervisors();
  const hit = pickSupervisorMatch(list, { email: raw, phone: raw, name: raw })
    || (list || []).find((s) =>
      emailsEqual(s.email, raw) || phonesEqual(s.phone, raw) || nameMatches(s.name, raw)
    );
  if (!hit) return null;
  return mapSupervisor(hit);
}

function mapSupervisor(hit) {
  return {
    id: hit.id || "",
    name: hit.name || "",
    phone: hit.phone || "",
    gender: hit.gender || "",
    role: hit.role || "",
    status: hit.status || "approved",
    active: isAccountActive(hit),
    email: hit.email || "",
  };
}

function mapStudent(hit) {
  return {
    id: hit.id || "",
    name: hit.name,
    program: hit.program,
    studyLevel: hit.studyLevel || hit.study_level || "",
    supervisor: hit.supervisor || "",
    email: hit.email || "",
    phone: hit.phone || "",
    gender: hit.gender || "",
    address: hit.address || "",
    city: hit.city || "",
    country: hit.country || "",
    active: isAccountActive(hit),
    status: normalizeStudentStatus(hit.status),
  };
}

function byNewest(a, b) {
  return String(b.date || b.createdAt || "").localeCompare(String(a.date || a.createdAt || ""));
}

function nameMatches(personName, query) {
  const nm = String(personName || "").trim().toLowerCase();
  const ql = String(query || "").trim().toLowerCase();
  if (!nm || !ql) return false;
  return nm === ql || (ql.length > 2 && nm.includes(ql));
}

function matchesStudentLogin(row, raw) {
  return emailsEqual(row.email, raw)
    || phonesEqual(row.phone, raw)
    || nameMatches(row.name, raw);
}

/** بحث طالب بالبريد أو الهاتف أو الاسم (بدون كلمة المرور). */
export async function lookupUser(q) {
  const raw = String(q || "").trim();
  if (!raw) return null;
  const list = await loadRegistrations();
  const hits = (list || []).filter((r) => matchesStudentLogin(r, raw));
  if (!hits.length) return null;
  hits.sort(byNewest);
  return mapStudent(hits[0]);
}

/**
 * دخول طالب: بريد أو هاتف أو اسم + كلمة مرور.
 * @returns {{ ok: true, user: object } | { ok: false, reason: 'not_found'|'bad_password'|'no_password'|'frozen'|'rejected' }}
 */
export async function authenticateStudent(q, password) {
  const raw = String(q || "").trim();
  if (!raw) return { ok: false, reason: "not_found" };
  const list = await loadRegistrations();
  const hits = (list || []).filter((r) => matchesStudentLogin(r, raw));
  if (!hits.length) return { ok: false, reason: "not_found" };
  hits.sort(byNewest);
  const check = await verifyAccountPassword("registrations", hits.map((r) => r.id), password);
  if (check.offline) return { ok: false, reason: "offline" };
  const matched = hits.find((r) => String(r.id) === check.matchedId);
  if (matched) {
    if (!isAccountActive(matched)) return { ok: false, reason: "frozen" };
    if (isStudentRejected(matched)) return { ok: false, reason: "rejected" };
    if (isStudentPending(matched)) return { ok: false, reason: "pending" };
    return { ok: true, user: mapStudent(matched) };
  }
  if (check.anyHasPassword) return { ok: false, reason: "bad_password" };
  return { ok: false, reason: "no_password" };
}

/**
 * دخول معلّم: بريد أو هاتف أو اسم + كلمة مرور.
 */
export async function authenticateTeacher(q, password) {
  const raw = String(q || "").trim();
  if (!raw) return { ok: false, reason: "not_found" };
  const list = await loadSupervisors();
  const hits = (list || []).filter((s) =>
    emailsEqual(s.email, raw) || phonesEqual(s.phone, raw) || nameMatches(s.name, raw)
  );
  if (!hits.length) return { ok: false, reason: "not_found" };
  hits.sort((a, b) => {
    const rank = (s) => {
      const st = normalizeTeacherStatus(s.status);
      if (st === "approved") return 0;
      if (st === "pending") return 1;
      return 2;
    };
    const d = rank(a) - rank(b);
    if (d) return d;
    return byNewest(a, b);
  });
  const check = await verifyAccountPassword("supervisors", hits.map((s) => s.id), password);
  if (check.offline) return { ok: false, reason: "offline" };
  const matched = hits.find((s) => String(s.id) === check.matchedId);
  if (matched) {
    if (!isAccountActive(matched)) return { ok: false, reason: "frozen" };
    const st = String(matched.status || "approved").trim();
    if (st === "rejected") return { ok: false, reason: "rejected" };
    if (st === "pending" || st === "new") return { ok: false, reason: "pending" };
    return { ok: true, user: mapSupervisor(matched) };
  }
  if (check.anyHasPassword) return { ok: false, reason: "bad_password" };
  return { ok: false, reason: "no_password" };
}
