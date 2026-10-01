/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — Google cloud client (ES module)
   Talks to the Google Apps Script web app.
   - Reads  via JSONP (avoids CORS entirely)
   - Writes via POST (no-cors, fire-and-forget)
   Falls back silently to local storage when not configured.
   ============================================================ */
import Store from "./store.js";

const Cloud = {
  url() { return (Store.getSettings().googleScriptUrl || "").trim(); },
  token() { return (Store.getSettings().googleToken || "").trim(); },
  enabled() { return /^https?:\/\//.test(this.url()); },

  /* ---- JSONP GET ---- */
  get(params) {
    return new Promise((resolve, reject) => {
      if (!this.enabled()) return reject(new Error("disabled"));
      const cb = "israaCb_" + Date.now() + "_" + Math.floor(Math.random() * 1e4);
      const s = document.createElement("script");
      const q = new URLSearchParams(Object.assign({}, params, { callback: cb })).toString();
      let done = false;
      const cleanup = () => { delete window[cb]; if (s.parentNode) s.remove(); };
      window[cb] = (data) => { done = true; cleanup(); resolve(data); };
      s.onerror = () => { cleanup(); reject(new Error("network")); };
      s.src = this.url() + "?" + q;
      document.body.appendChild(s);
      setTimeout(() => { if (!done) { cleanup(); reject(new Error("timeout")); } }, 12000);
    });
  },

  /* ---- POST (fire-and-forget) ---- */
  post(payload) {
    if (!this.enabled()) return Promise.reject(new Error("disabled"));
    return fetch(this.url(), {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
  },

  /* ---- high-level helpers ---- */
  register(data) { return this.post({ type: "register", data }); },
  fetchSchedule() { return this.get({ type: "schedule" }); },
  fetchManagement() { return this.get({ type: "management" }); },
  fetchSupervisors() { return this.get({ type: "supervisors" }); },
  fetchProgress() { return this.get({ type: "progress" }); },
  fetchTasks() { return this.get({ type: "tasks" }); },
  fetchExams() { return this.get({ type: "exams" }); },
  fetchMessages() { return this.get({ type: "messages" }); },
  fetchLive() { return this.get({ type: "live" }); },
  lookup(q) { return this.get({ type: "lookup", q }); },

  /* ---- public (no token) student actions ---- */
  submitTask(id, submission) { return this.post({ type: "task_submit", id, submission, submittedAt: new Date().toISOString() }); },
  sendMessage(data) { return this.post({ type: "message_add", data }); },
  fetchRegistrations() { return this.get({ type: "registrations", token: this.token() }); },
  fetchVisitorCount() { return this.get({ type: "visitor_count" }); },
  recordVisitorHit() { return this.post({ type: "visitor_hit" }); },
  fetchChat(params) { return this.get(Object.assign({ type: "chat" }, params || {})); },
  syncChatContext(context) { return this.post({ type: "chat_set_context", token: this.token(), context }); },
  admin(type, extra) { return this.post(Object.assign({ type, token: this.token() }, extra || {})); },
};

export const cloudOn = () => Cloud.enabled();
export default Cloud;
