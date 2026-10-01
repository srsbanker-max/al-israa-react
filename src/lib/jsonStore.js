import { API_BASE } from "./apiClient.js";

function fetchTimed(url, opts = {}, ms = 10000) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (_) { /* ignore */ } }, ms);
  const next = { ...opts };
  if (ctrl) next.signal = ctrl.signal;
  return fetch(url, next).finally(() => clearTimeout(timer));
}

export async function jsonStoreList(prefix = "") {
  const q = prefix ? ("?prefix=" + encodeURIComponent(prefix)) : "";
  const res = await fetchTimed(API_BASE + "/json_store.php" + q, {}, 15000);
  const json = await res.json().catch(() => null);
  if (!json || !json.success) throw new Error((json && json.error) || "json_store list failed");
  return Array.isArray(json.data) ? json.data : [];
}

export async function jsonStoreGet(key) {
  const res = await fetchTimed(API_BASE + "/json_store.php?key=" + encodeURIComponent(key));
  const json = await res.json().catch(() => null);
  if (!json || !json.success) throw new Error((json && json.error) || "json_store get failed");
  return json.data && Object.prototype.hasOwnProperty.call(json.data, "payload")
    ? json.data.payload
    : null;
}

export async function jsonStoreSet(key, payload) {
  const res = await fetchTimed(API_BASE + "/json_store.php", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ key, payload }),
  });
  const json = await res.json().catch(() => null);
  if (!json || !json.success) throw new Error((json && json.error) || "json_store save failed");
  return json.data && Object.prototype.hasOwnProperty.call(json.data, "payload")
    ? json.data.payload
    : payload;
}
