import { Component } from "react";

const RELOAD_KEY = "israa_auto_reload";

export function recoverPageLoad() {
  try {
    const n = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
    if (n >= 2) return false;
    sessionStorage.setItem(RELOAD_KEY, String(n + 1));
    const url = new URL(window.location.href);
    url.searchParams.set("v", String(Date.now()));
    window.location.replace(url.pathname + url.search + url.hash);
    return true;
  } catch (_) {
    try { window.location.reload(); } catch (e) { /* ignore */ }
    return true;
  }
}

export function clearRecoverFlag() {
  try { sessionStorage.removeItem(RELOAD_KEY); } catch (_) { /* ignore */ }
}

export default class ErrorBoundary extends Component {
  componentDidCatch(err, info) {
    console.error("[israa] render error", err, info);
    recoverPageLoad();
  }

  render() {
    return this.props.children;
  }
}
