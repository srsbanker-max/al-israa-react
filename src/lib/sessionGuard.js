/* ============================================================
   جلسة واحدة لكل حساب: الشغّال يبقى، والدخول الثاني يُرفض.
   المشرف يُخرج الجلسات من الإعدادات.
   ============================================================ */
import { useEffect, useRef } from "react";
import { API_BASE } from "./apiClient.js";
import { jsonStoreList } from "./jsonStore.js";

export const IDLE_MS = 30 * 60 * 1000;
/** كافية لتجاوز تهدئة المتصفح للتبويبات في الخلفية */
export const ONLINE_MS = 3 * 60 * 1000;
export const HEARTBEAT_MS = 8 * 1000;
export const TAB_LOCK_MS = 25 * 1000;
export const LIVE_PREFIX = "live_session:";
export const STAFF_FLAG_KEY = "israa_admin_session";
export const STAFF_ME_KEY = "israa_admin_me";

const TOKEN_KEY = "israa_session_token";
const USER_KEY = "israa_session_uid";
const LOCK_KEY = "israa_session_lock";
const ACTIVITY_KEY = "israa_session_activity";
const CLAIM_AT_KEY = "israa_session_claim_at";
const TAB_OWNER_KEY = "israa_tab_owner";
const CHANNEL_NAME = "israa-live-session";
const TAB_ID = makeToken();

function makeToken() {
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
      return globalThis.crypto.randomUUID();
    }
  } catch (_) { /* ignore */ }
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}

function storeKey(userId) {
  return "live_session:" + String(userId || "");
}

export function sessionUserId(me) {
  if (!me) return "";
  if (me.role === "admin") return "staff:admin";
  if (me.role === "deputy") return "staff:" + (me.id || "deputy");
  if (me.role === "teacher") return "teacher:" + (me.id || me.email || me.name || "");
  return "student:" + (me.id || me.email || me.name || "");
}

export function touchActivity() {
  try { sessionStorage.setItem(ACTIVITY_KEY, String(Date.now())); } catch (_) { /* ignore */ }
}

export function lastActivityAt() {
  try {
    const n = Number(sessionStorage.getItem(ACTIVITY_KEY) || 0);
    return n > 0 ? n : 0;
  } catch (_) {
    return 0;
  }
}

export function isIdleExpired() {
  const at = lastActivityAt();
  if (!at) return false;
  return Date.now() - at >= IDLE_MS;
}

function openChannel() {
  try {
    if (typeof BroadcastChannel === "undefined") return null;
    return new BroadcastChannel(CHANNEL_NAME);
  } catch (_) {
    return null;
  }
}

export function sessionBusyMessage(en = false) {
  return en
    ? "This account is already signed in elsewhere. The active session stays. Ask the supervisor to kick it out if needed."
    : "هذا الحساب شغال الآن من طرف آخر. الجلسة الحالية تبقى شغالًا، ولا يمكن الدخول من هنا. اطلب من المشرف إخراج الجلسة إن لزم.";
}

export function sessionDuplicateMessage(en = false) {
  return en
    ? "This account is already open in another window on this device. Use the first window."
    : "هذا الحساب مفتوح في نافذة أخرى على هذا الجهاز. استخدم النافذة الأولى.";
}

export function sessionKickedMessage(en = false) {
  return en
    ? "You were signed out by the supervisor."
    : "تم إخراجك من الحساب بواسطة المشرف.";
}

export function sessionAcquireFailMessage(reason, en = false) {
  if (reason === "duplicate") return sessionDuplicateMessage(en);
  return sessionBusyMessage(en);
}

export function sessionMeta(me) {
  if (!me) return {};
  return {
    role: me.role || "",
    name: me.name || "",
    login: me.email || me.username || me.phone || "",
    kind: me.role === "deputy" ? "deputy" : (me.role || ""),
  };
}

export function isKickedPayload(payload) {
  if (!payload) return false;
  if (payload.status === "kicked") return true;
  return String(payload.token || "").startsWith("kicked:");
}

export function isClosedPayload(payload) {
  if (!payload) return false;
  if (payload.status === "closed") return true;
  return String(payload.token || "").startsWith("closed:");
}

export function isLiveSessionOnline(payload) {
  if (!payload || !payload.token) return false;
  if (isKickedPayload(payload) || isClosedPayload(payload)) return false;
  const at = Number(payload.at || 0);
  return at > 0 && (Date.now() - at) < ONLINE_MS;
}

function markTabOwner() {
  try { sessionStorage.setItem(TAB_OWNER_KEY, "1"); } catch (_) { /* ignore */ }
}

function isTabOwner() {
  try { return sessionStorage.getItem(TAB_OWNER_KEY) === "1"; } catch (_) { return false; }
}

function clearTabOwner() {
  try { sessionStorage.removeItem(TAB_OWNER_KEY); } catch (_) { /* ignore */ }
}

function isOtherTabLockActive(userId) {
  const lock = readLock();
  if (!lock || lock.userId !== userId) return false;
  if (lock.tabId === TAB_ID) return false;
  return (Date.now() - (lock.at || 0)) < TAB_LOCK_MS;
}

export function isDuplicateTab(userId) {
  if (!userId) return false;
  if (isTabOwner()) return false;
  return isOtherTabLockActive(userId);
}

function normalizeSessionPayload(payload) {
  if (!payload) return null;
  let raw = payload;
  if (typeof raw === "string") {
    try { raw = JSON.parse(raw); } catch (_) { return null; }
  }
  if (!raw || typeof raw !== "object") return null;
  return {
    ...raw,
    token: raw.token ? String(raw.token) : "",
    at: Number(raw.at || 0),
  };
}

async function writeRemoteSession(userId, patch, { replace = false, skipRead = false } = {}) {
  const key = storeKey(userId);
  let prev = null;
  if (!replace && !skipRead) {
    try { prev = await readRemoteSession(userId); } catch (_) { /* ignore */ }
  }
  const payload = {
    ...(replace ? {} : (prev || {})),
    ...(patch || {}),
    at: Date.now(),
  };
  if (!replace) payload.tabId = TAB_ID;
  const ctrl = (!skipRead && typeof AbortController !== "undefined") ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) { /* ignore */ } }, 8000) : null;
  try {
    const res = await fetch(API_BASE + "/json_store.php", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ key, payload }),
      signal: ctrl ? ctrl.signal : undefined,
      keepalive: true,
    });
    const json = await res.json().catch(() => null);
    return !!(json && json.success);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function writeRemoteToken(userId, token) {
  return writeRemoteSession(userId, { token, status: String(token || "").startsWith("closed:") ? "closed" : "online" });
}

async function readRemoteSession(userId) {
  const key = storeKey(userId);
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (_) { /* ignore */ } }, 8000);
  try {
    const res = await fetch(API_BASE + "/json_store.php?key=" + encodeURIComponent(key), {
      signal: ctrl ? ctrl.signal : undefined,
    });
    const json = await res.json().catch(() => null);
    if (!json || !json.success) return null;
    return normalizeSessionPayload(json.data && json.data.payload);
  } finally {
    clearTimeout(timer);
  }
}

async function readRemoteToken(userId) {
  const s = await readRemoteSession(userId);
  return s ? s.token : null;
}

function lastClaimAt() {
  try { return Number(localStorage.getItem(CLAIM_AT_KEY) || 0); } catch (_) { return 0; }
}

function persistClaimAt(at) {
  try { localStorage.setItem(CLAIM_AT_KEY, String(at || Date.now())); } catch (_) { /* ignore */ }
}

function writeLock(userId, token) {
  try {
    localStorage.setItem(LOCK_KEY, JSON.stringify({
      userId, token, tabId: TAB_ID, at: Date.now(),
    }));
  } catch (_) { /* ignore */ }
}

function readLock() {
  try {
    const raw = localStorage.getItem(LOCK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function readStoredToken() {
  try { return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY) || ""; } catch (_) { return ""; }
}

function readStoredUserId() {
  try { return sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY) || ""; } catch (_) { return ""; }
}

function persistToken(token, userId) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    if (userId) sessionStorage.setItem(USER_KEY, userId);
  } catch (_) { /* ignore */ }
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (userId) localStorage.setItem(USER_KEY, userId);
  } catch (_) { /* ignore */ }
}

function clearStoredToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(ACTIVITY_KEY);
    sessionStorage.removeItem(TAB_OWNER_KEY);
  } catch (_) { /* ignore */ }
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(CLAIM_AT_KEY);
  } catch (_) { /* ignore */ }
}

/** ثبت الجلسة الحالية (نفس التذكرة عند التحديث). لا يطرد الجلسة الشغّالة. */
export async function claimLiveSession(userId, opts = {}) {
  if (!userId) return "";
  const meta = opts.meta && typeof opts.meta === "object" ? opts.meta : {};
  const forceNew = !!opts.forceNew;
  let token = "";
  if (!forceNew) {
    const existingUid = readStoredUserId();
    const existing = readStoredToken();
    if (existing && existingUid === userId) token = existing;
  }
  if (!token) token = makeToken();
  persistToken(token, userId);
  persistClaimAt(Date.now());
  touchActivity();
  writeLock(userId, token);
  markTabOwner();
  try {
    await writeRemoteSession(userId, {
      token,
      status: "online",
      role: meta.role || "",
      name: meta.name || "",
      login: meta.login || "",
      kind: meta.kind || meta.role || "",
    });
  } catch (_) { /* offline */ }
  return token;
}

export async function tryAcquireSession(userId, meta = {}) {
  if (!userId) return { ok: false, reason: "nouser" };
  if (isDuplicateTab(userId)) return { ok: false, reason: "duplicate" };
  let remote = null;
  try { remote = await readRemoteSession(userId); } catch (_) { /* ignore */ }
  const existing = readStoredToken();
  const existingUid = readStoredUserId();
  const sameToken = !!(existing && existingUid === userId && remote && remote.token === existing);
  if (isLiveSessionOnline(remote) && !sameToken) {
    return { ok: false, reason: "busy" };
  }
  const token = await claimLiveSession(userId, { meta, forceNew: false });
  return { ok: true, token };
}

export async function heartbeatLiveSession(userId) {
  const token = readStoredToken();
  if (!userId || !token) return;
  writeLock(userId, token);
  try {
    const remote = await readRemoteSession(userId);
    if (isKickedPayload(remote)) return;
  } catch (_) { /* keep writing */ }
  try {
    await writeRemoteSession(userId, { token, status: "online" }, { skipRead: true });
  } catch (_) { /* ignore */ }
}

export async function kickLiveSession(userId, byName = "") {
  if (!userId) return false;
  return writeRemoteSession(userId, {
    token: "kicked:" + Date.now(),
    status: "kicked",
    kickedBy: byName || "المشرف",
    tabId: "",
  }, { replace: true });
}

export async function fetchLiveSessionMap() {
  const rows = await jsonStoreList(LIVE_PREFIX);
  const map = {};
  (rows || []).forEach((r) => {
    const k = String((r && (r.key || r.id)) || "");
    if (!k.startsWith(LIVE_PREFIX)) return;
    map[k.slice(LIVE_PREFIX.length)] = normalizeSessionPayload(r.payload);
  });
  return map;
}

export async function releaseLiveSession(userId) {
  const uid = userId || readStoredUserId();
  const token = readStoredToken();
  clearStoredToken();
  try {
    const lock = readLock();
    if (lock && (!uid || lock.userId === uid) && (!lock.tabId || lock.tabId === TAB_ID)) {
      localStorage.removeItem(LOCK_KEY);
    }
  } catch (_) { /* ignore */ }
  if (uid && token) {
    try {
      const remote = await readRemoteToken(uid);
      if (!remote || remote === token) await writeRemoteToken(uid, "closed:" + Date.now());
    } catch (_) { /* ignore */ }
  }
}

export async function isSessionStillMine(userId) {
  if (!userId) return false;
  const token = readStoredToken();
  if (!token) return true;
  try {
    if (!sessionStorage.getItem(TOKEN_KEY) && token) persistToken(token, userId);
  } catch (_) { /* ignore */ }
  try {
    const remote = await readRemoteSession(userId);
    if (!remote) return true;
    if (isKickedPayload(remote)) return false;
    return true;
  } catch (_) {
    return true;
  }
}

export function clearStaffSession() {
  try { sessionStorage.removeItem(STAFF_FLAG_KEY); } catch (_) { /* ignore */ }
  try { sessionStorage.removeItem(STAFF_ME_KEY); } catch (_) { /* ignore */ }
  try { localStorage.removeItem(STAFF_FLAG_KEY); } catch (_) { /* ignore */ }
  try { localStorage.removeItem(STAFF_ME_KEY); } catch (_) { /* ignore */ }
}

export function writeStaffSession(me) {
  if (!me) {
    clearStaffSession();
    return;
  }
  try {
    const raw = JSON.stringify(me);
    sessionStorage.setItem(STAFF_ME_KEY, raw);
    sessionStorage.setItem(STAFF_FLAG_KEY, "1");
    localStorage.setItem(STAFF_ME_KEY, raw);
    localStorage.setItem(STAFF_FLAG_KEY, "1");
  } catch (_) { /* ignore */ }
}

export function readStaffSession() {
  try {
    const flag = sessionStorage.getItem(STAFF_FLAG_KEY) || localStorage.getItem(STAFF_FLAG_KEY);
    if (flag !== "1") return null;
    const raw = sessionStorage.getItem(STAFF_ME_KEY) || localStorage.getItem(STAFF_ME_KEY);
    if (!raw) return null;
    const me = JSON.parse(raw);
    if (me && (me.role === "admin" || me.role === "deputy")) {
      if (sessionStorage.getItem(STAFF_FLAG_KEY) !== "1") writeStaffSession(me);
      return me;
    }
    return null;
  } catch (_) {
    return null;
  }
}

/**
 * @param {string} userId
 * @param {{ enabled?: boolean, onExpired?: Function, onBlocked?: Function }} opts
 */
export function useLiveSessionGuard(userId, opts = {}) {
  const enabled = !!opts.enabled && !!userId;
  const onExpired = opts.onExpired;
  const onBlocked = opts.onBlocked;
  const expiredRef = useRef(onExpired);
  expiredRef.current = onExpired;
  const blockedRef = useRef(onBlocked);
  blockedRef.current = onBlocked;
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
  }, [userId, enabled]);

  useEffect(() => {
    if (!enabled || !userId) return undefined;

    const kick = (reason) => {
      if (firedRef.current) return;
      firedRef.current = true;
      if (typeof expiredRef.current === "function") expiredRef.current(reason);
    };

    if (isDuplicateTab(userId)) {
      if (typeof blockedRef.current === "function") blockedRef.current("duplicate");
      return undefined;
    }

    if (isIdleExpired()) {
      kick("idle");
      return undefined;
    }
    touchActivity();
    markTabOwner();
    let tokenNow = readStoredToken();
    if (tokenNow) {
      persistToken(tokenNow, userId);
      writeLock(userId, tokenNow);
      heartbeatLiveSession(userId).catch(() => { /* ignore */ });
    } else {
      tryAcquireSession(userId).then((got) => {
        if (!got.ok) {
          if (got.reason === "duplicate" && typeof blockedRef.current === "function") blockedRef.current("duplicate");
          else kick(got.reason === "duplicate" ? "replaced" : "kicked");
        }
      }).catch(() => { /* ignore */ });
    }

    const bump = () => touchActivity();
    const activityEvents = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    activityEvents.forEach((ev) => window.addEventListener(ev, bump, { passive: true }));

    const onVis = () => {
      if (document.hidden) return;
      if (isIdleExpired()) { kick("idle"); return; }
      bump();
      heartbeatLiveSession(userId).catch(() => { /* ignore */ });
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onVis);

    const tick = async () => {
      if (isIdleExpired()) { kick("idle"); return; }
      let token = readStoredToken();
      if (!token) {
        try {
          const got = await tryAcquireSession(userId);
          if (!got.ok) {
            if (got.reason === "duplicate" && typeof blockedRef.current === "function") blockedRef.current("duplicate");
            else kick(got.reason === "duplicate" ? "replaced" : "kicked");
          }
        } catch (_) { /* keep restored login */ }
        return;
      }
      persistToken(token, userId);
      const ok = await isSessionStillMine(userId);
      if (!ok) {
        kick("kicked");
        return;
      }
      try { await heartbeatLiveSession(userId); } catch (_) { /* ignore */ }
    };
    const t = setInterval(tick, HEARTBEAT_MS);
    tick();

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onVis);
      activityEvents.forEach((ev) => window.removeEventListener(ev, bump));
      clearInterval(t);
    };
  }, [enabled, userId]);
}
