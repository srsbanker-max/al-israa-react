/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — unified persistence
   يحفظ في التخزين المحلي ثم يزامن مع PHP API.
   إن فشل الخادم تُ صفّ العملية وتُعاد عند الفتح التالي.
   ============================================================ */
import { apiCreate, apiUpdate, apiDelete, apiClear, apiReplaceAll, apiUpsert, apiGet, ENTITY_FILE } from "./apiClient.js";
import Store from "./store.js";
import { jsonStoreSet } from "./jsonStore.js";
import { getContentLibraryStore } from "./contentLibrarySections.js";

const PENDING_KEY = "israa_pending_api_sync";
const MAX_PENDING = 250;

function readPending() {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function writePending(arr) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify((arr || []).slice(-MAX_PENDING)));
  } catch (_) { /* ignore */ }
}

const DELETED_KEY = "israa_deleted_ids";
const DELETED_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function readDeletedMap() {
  try {
    const raw = localStorage.getItem(DELETED_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
  } catch (_) {
    return {};
  }
}

function writeDeletedMap(map) {
  try { localStorage.setItem(DELETED_KEY, JSON.stringify(map || {})); } catch (_) { /* ignore */ }
}

function deletedKey(entity, id) {
  return String(entity || "") + ":" + String(id || "");
}

export function isRememberedDeleted(entity, id) {
  if (!entity || id == null || id === "") return false;
  const map = readDeletedMap();
  const at = map[deletedKey(entity, id)];
  if (!at) return false;
  if (Date.now() - Number(at) > DELETED_TTL_MS) {
    delete map[deletedKey(entity, id)];
    writeDeletedMap(map);
    return false;
  }
  return true;
}

function dropPendingWrites(entity, id) {
  const sid = String(id || "");
  if (!entity || !sid) return;
  writePending(readPending().filter((op) => {
    const oid = String(op.id || (op.data && op.data.id) || "");
    if (op.entity !== entity || oid !== sid) return true;
    return op.action === "delete" || op.action === "wipe";
  }));
}

/** امنع إعادة إنشاء سجل حُذف (دمج محلي+خادم أو طابور المزامنة). */
export function rememberDeleted(entity, id) {
  if (!entity || id == null || id === "") return;
  const map = readDeletedMap();
  const now = Date.now();
  Object.keys(map).forEach((k) => {
    if (now - Number(map[k]) > DELETED_TTL_MS) delete map[k];
  });
  map[deletedKey(entity, id)] = now;
  writeDeletedMap(map);
  dropPendingWrites(entity, id);
}

export function forgetDeleted(entity, id) {
  if (!entity || id == null || id === "") return;
  const map = readDeletedMap();
  delete map[deletedKey(entity, id)];
  writeDeletedMap(map);
}

function isNonRetryable(err) {
  const msg = String((err && err.message) || err || "");
  return /مسجّل مسبقًا|already exists|Duplicate|duplicate entry|409|Missing required|Field cannot be empty|Record not found|404/i.test(msg);
}

export function enqueueApiOp(op) {
  if (!op || !op.entity || !op.action) return;
  const q = readPending();
  const id = op.id || (op.data && op.data.id) || "";
  const exists = q.some((x) =>
    x.entity === op.entity && x.action === op.action && String(x.id || "") === String(id)
    && JSON.stringify(x.data || null) === JSON.stringify(op.data || null)
  );
  if (exists) return;
  q.push({
    entity: op.entity,
    action: op.action,
    id: id || "",
    data: op.data != null ? op.data : null,
    at: Date.now(),
  });
  writePending(q);
}

async function runOp(op) {
  const entity = op.entity;
  const data = op.data || {};
  if (op.action === "create") {
    const cid = op.id || data.id;
    if (isRememberedDeleted(entity, cid)) return { skipped: true };
    try {
      return await apiCreate(entity, data);
    } catch (e) {
      // إن وُجد السجل مسبقًا لا تُعَد الكتابة بحِمل التسجيل القديم (pending)،
      // حتى لا تُلغى موافقة المشرف بعد اعتمادها.
      if (data && data.id) {
        try {
          const existing = await apiGet(entity, data.id);
          if (existing) return existing;
        } catch (_) { /* ليس موجودًا بهذا المعرّف */ }
      }
      throw e;
    }
  }
  if (op.action === "update") return apiUpdate(entity, op.id, data);
  if (op.action === "delete") return apiDelete(entity, op.id);
  if (op.action === "wipe") return apiClear(entity);
  if (op.action === "replace") return apiReplaceAll(entity, Array.isArray(op.data) ? op.data : []);
  if (op.action === "upsert") return apiUpsert(entity, data);
  if (op.action === "json") return jsonStoreSet(op.id || entity, data);
  throw new Error("unknown pending op: " + op.action);
}

/** أعد إرسال العمليات التي فشلت سابقًا. */
export async function flushPendingApi() {
  const q = readPending();
  if (!q.length) return;
  const remain = [];
  const batch = q.slice(0, 20);
  const leftover = q.slice(20);
  for (const op of batch) {
    try {
      await Promise.race([
        runOp(op),
        new Promise((_, reject) => setTimeout(() => reject(new Error("pending op timeout")), 8000)),
      ]);
    } catch (e) {
      if (!isNonRetryable(e)) remain.push(op);
    }
  }
  writePending(remain.concat(leftover));
}

function wrapFail(entity, action, id, data, promise) {
  return Promise.resolve(promise).then((res) => {
    if (entity === "registrations" && res && res.id && res.studentNo) {
      const cur = Store.getRegistrations().find((r) => r.id === res.id);
      if (cur && cur.studentNo !== res.studentNo) Store.updateRegistration(res.id, { studentNo: res.studentNo });
    }
    return res;
  }).catch((e) => {
    if (!isNonRetryable(e)) enqueueApiOp({ entity, action, id, data });
    throw e;
  });
}

/** ارفع السجلات الموجودة على هذا الجهاز فقط إلى الخادم حتى تظهر على الأجهزة الأخرى. */
export function pushMissingToApi(entity, remote, merged) {
  if (!ENTITY_FILE[entity]) return;
  const remoteIds = new Set((remote || []).map((r) => r && r.id).filter(Boolean));
  const extras = (merged || []).filter((r) => r && r.id && !remoteIds.has(r.id) && !isRememberedDeleted(entity, r.id));
  extras.forEach((row) => {
    wrapFail(entity, "create", row.id, row, apiCreate(entity, row)).catch((e) => {
      console.warn("[API] push extra " + entity + " failed:", e.message || e);
    });
  });
}

/** نفّذ الحفظ محليًا أولًا، ثم أرسل للـ API إن وُجدت دالة مزامنة. */
export function persistLocal(localFn, apiFn) {
  const result = localFn?.();
  if (typeof apiFn === "function") {
    try {
      const out = apiFn();
      if (out && typeof out.catch === "function") {
        out.catch((e) => console.warn("[API] sync failed:", e.message || e));
      }
    } catch (e) {
      console.warn("[API] sync failed:", e.message || e);
    }
  }
  return result;
}

export const afterWrite = (fn, ms = 1100) => setTimeout(fn, ms);

/** Helpers used by pages/dialogs for entities that have PHP endpoints */
export function apiAdd(entity, data) {
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  if (data && data.id) forgetDeleted(entity, data.id);
  return wrapFail(entity, "create", data && data.id, data, apiCreate(entity, data));
}

export function apiPatch(entity, id, patch) {
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  return wrapFail(entity, "update", id, { ...(patch || {}), id }, apiUpdate(entity, id, patch));
}

export function apiRemove(entity, id) {
  rememberDeleted(entity, id);
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  return wrapFail(entity, "delete", id, null, apiDelete(entity, id).catch((e) => {
    if (/not found|404/i.test(String((e && e.message) || e || ""))) return { deleted: true, id };
    throw e;
  }));
}

export function apiSetAll(entity, arr) {
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  return wrapFail(entity, "replace", "", arr || [], apiReplaceAll(entity, arr || []));
}

export function apiWipe(entity) {
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  return wrapFail(entity, "wipe", "", null, apiClear(entity));
}

export function apiSave(entity, data) {
  if (!ENTITY_FILE[entity]) return Promise.resolve(null);
  return wrapFail(entity, "upsert", data && data.id, data, apiUpsert(entity, data));
}

export function persistSettings(patch) {
  const { adminPasswordNew, adminPassword: _ignored, ...rest } = patch || {};
  const saved = Store.saveSettings(adminPasswordNew ? { ...rest, adminPasswordSet: true } : rest);
  const payload = adminPasswordNew ? { ...saved, adminPasswordNew } : saved;
  persistLocal(() => saved, () => apiSave("app_settings", { id: 1, ...payload }));
  return saved;
}

export function persistHomeContent(content) {
  const saved = Store.saveHomeContent(content);
  persistLocal(() => saved, () => jsonStoreSet("home_content", saved).catch((e) => {
    enqueueApiOp({ entity: "home_content", action: "json", id: "home_content", data: saved });
    throw e;
  }));
  return saved;
}

export function persistAcademyStats(data) {
  const saved = Store.saveAcademyStats(data);
  persistLocal(() => saved, () => jsonStoreSet("academy_stats", saved).catch((e) => {
    enqueueApiOp({ entity: "academy_stats", action: "json", id: "academy_stats", data: saved });
    throw e;
  }));
  return saved;
}

export function persistReviews(data) {
  const saved = Store.saveReviews(data);
  persistLocal(() => saved, () => jsonStoreSet("site_reviews", saved).catch((e) => {
    enqueueApiOp({ entity: "site_reviews", action: "json", id: "site_reviews", data: saved });
    throw e;
  }));
  return saved;
}

export function persistContentLibrary(slug) {
  const store = getContentLibraryStore(slug);
  if (!store) return null;
  const arr = store.get() || [];
  const key = "content_" + slug;
  persistLocal(() => arr, () => jsonStoreSet(key, arr).catch((e) => {
    enqueueApiOp({ entity: key, action: "json", id: key, data: arr });
    throw e;
  }));
  return arr;
}

export { ENTITY_FILE };
