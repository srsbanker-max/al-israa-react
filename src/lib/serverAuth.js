/* التحقق من كلمات المرور على الخادم — الخادم لا يرسل كلمات المرور إلى المتصفح */
import { API_BASE } from "./apiClient.js";

async function post(body) {
  try {
    const res = await fetch(`${API_BASE}/login.php`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!json || !json.success || !json.data) return { offline: true };
    return json.data;
  } catch (_) {
    return { offline: true };
  }
}

/**
 * @param {"registrations"|"supervisors"|"deputies"} kind
 * @param {string[]} ids candidates in priority order
 * @returns {Promise<{offline?: true, matchedId?: string|null, anyHasPassword?: boolean}>}
 */
export async function verifyAccountPassword(kind, ids, password) {
  const list = (ids || []).map((x) => String(x || "")).filter(Boolean);
  if (!list.length) return { matchedId: null, anyHasPassword: false };
  const r = await post({ kind, ids: list, password: String(password || "") });
  if (r.offline) return r;
  return { matchedId: r.matchedId != null ? String(r.matchedId) : null, anyHasPassword: !!r.anyHasPassword };
}

export async function verifyAdminPassword(username, password) {
  const r = await post({ kind: "admin", username: String(username || "").trim(), password: String(password || "") });
  if (r.offline) return r;
  return { ok: !!r.ok };
}
