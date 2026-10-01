/* ============================================================
   PHP API client — production: same-origin /API
   Local (Vite + Laragon): /API is proxied to /<project-folder>/API
   Optional override: VITE_API_BASE=http://127.0.0.1/al-israa-react-2/API
   Response shape: { success, data, error }
   ============================================================ */

export const PROJECT_NAME = "al-israa-react";
export const API_BASE = (import.meta.env.VITE_API_BASE || "/API").replace(/\/$/, "");

/** Logical app name → PHP file (without .php) */
export const ENTITY_FILE = {
  profiles: "profiles",
  registrations: "registrations",
  supervisors: "supervisors",
  management: "management",
  schedule: "schedule",
  live: "live_sessions",
  live_sessions: "live_sessions",
  progress: "progress",
  tasks: "tasks",
  exams: "exams",
  muhaffiz_scores: "muhaffiz_scores",
  muhaffizScores: "muhaffiz_scores",
  messages: "messages",
  honors: "honors",
  blog: "blog",
  certificates: "certificates",
  app_settings: "app_settings",
  fees: "fees",
  subjects: "subjects",
  subject_grades: "subject_grades",
  subjectGrades: "subject_grades",
  media: "media",
  library: "library",
  deputies: "deputies",
};

function fileOf(entity) {
  const f = ENTITY_FILE[entity];
  if (!f) throw new Error("Unknown API entity: " + entity);
  return f;
}

function strip(obj, keys) {
  const out = { ...(obj || {}) };
  keys.forEach((k) => delete out[k]);
  return out;
}

function parseJsonField(val) {
  if (val && typeof val === "object") return val;
  if (typeof val === "string") {
    const s = val.trim();
    if (!s) return {};
    try {
      const parsed = JSON.parse(s);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }
  return {};
}

function toMysqlDateTime(v) {
  if (v == null || v === "") return v;
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 19).replace("T", " ");
  return s.replace("T", " ").replace(/Z$/, "").replace(/\.\d+/, "").slice(0, 19);
}

/** DB row → UI shape */
export function toJs(entity, row) {
  if (!row || typeof row !== "object") return row;
  if (entity === "supervisors") {
    return {
      ...row,
      requestedRole: row.requested_role || row.requestedRole || "",
      userId: row.user_id || row.userId || "",
      createdAt: row.created_at || row.createdAt || "",
      maxStudents: row.max_students != null ? row.max_students : (row.maxStudents ?? ""),
      programs: Array.isArray(row.programs)
        ? row.programs
        : String(row.programs || "").split("|").map((p) => p.trim()).filter(Boolean),
      active: row.active !== false && row.active !== "false" && row.active !== 0 && row.active !== "0",
    };
  }
  if (entity === "progress") {
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      score: row.score != null && row.score !== "" ? Number(row.score) : (row.score === 0 ? 0 : ""),
    };
  }
  if (entity === "tasks") {
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      submittedAt: row.submitted_at || row.submittedAt || "",
      done: row.done === true || row.done === 1 || row.done === "1",
      score: row.score != null && row.score !== "" ? Number(row.score) : (row.score === 0 ? 0 : ""),
    };
  }
  if (entity === "exams") {
    return { ...row, studentId: row.student_id || row.studentId || "" };
  }
  if (entity === "muhaffiz_scores" || entity === "muhaffizScores") {
    const num = (v) => (v == null || v === "" ? 0 : Number(v));
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      studentName: row.student_name || row.studentName || "",
      studentEmail: row.student_email || row.studentEmail || "",
      surah: num(row.surah),
      surahName: row.surah_name || row.surahName || "",
      fromAyah: num(row.from_ayah != null ? row.from_ayah : row.fromAyah),
      toAyah: num(row.to_ayah != null ? row.to_ayah : row.toAyah),
      correct: num(row.correct),
      mistakes: num(row.mistakes),
      attempts: num(row.attempts),
      ayahsDone: num(row.ayahs_done != null ? row.ayahs_done : row.ayahsDone),
      ayahsTotal: num(row.ayahs_total != null ? row.ayahs_total : row.ayahsTotal),
      score: row.score != null && row.score !== "" ? Number(row.score) : 0,
      reciter: row.reciter || "",
      method: row.method || "",
      strictness: row.strictness || "",
      date: row.date || "",
    };
  }
  if (entity === "messages") {
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      from: row.from_who || row.from || "student",
    };
  }
  if (entity === "fees") {
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      title: row.title || "",
      amount: row.amount != null ? Number(row.amount) : 0,
      status: row.status === "paid" ? "paid" : "pending",
      dueDate: row.due_date || row.dueDate || "",
      createdAt: row.created_at || row.createdAt || "",
      updatedAt: row.updated_at || row.updatedAt || "",
      note: row.note || "",
    };
  }
  if (entity === "subject_grades" || entity === "subjectGrades") {
    return {
      ...row,
      studentId: row.student_id || row.studentId || "",
      subjectId: row.subject_id || row.subjectId || "",
      score: row.score != null && row.score !== "" ? Number(row.score) : null,
      completion: row.completion != null && row.completion !== "" ? Number(row.completion) : null,
      updatedBy: row.updated_by || row.updatedBy || "",
      note: row.note || "",
      date: row.date || "",
    };
  }
  if (entity === "deputies") {
    return {
      ...row,
      active: row.active !== false && row.active !== "false" && row.active !== 0 && row.active !== "0",
      createdAt: row.created_at || row.createdAt || "",
      updatedAt: row.updated_at || row.updatedAt || "",
      role: row.role || "deputy",
    };
  }
  if (entity === "certificates") {
    let data = row.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (_) { data = {}; }
    }
    return { ...(data || {}), id: row.id, studentId: row.student_id || row.studentId || "", issuedAt: row.issued_at || row.issuedAt || "" };
  }
  if (entity === "registrations") {
    return {
      ...row,
      studyLevel: row.study_level != null && row.study_level !== "" ? String(row.study_level) : (row.studyLevel || ""),
      studentNo: Number(row.student_no) > 0 ? Number(row.student_no) : null,
      ageGroup: row.age_group || row.ageGroup || "",
      active: row.active !== false && row.active !== "false" && row.active !== 0 && row.active !== "0",
    };
  }
  if (entity === "schedule") {
    return {
      ...row,
      weekStart: row.week_start || row.weekStart || "",
    };
  }
  if (entity === "honors") {
    const { student_no, student_id, ...rest } = row;
    return { ...rest, studentNo: student_no || row.studentNo || "", studentId: student_id || row.studentId || "" };
  }
  if (entity === "app_settings") {
    let data = row.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (_) { data = {}; }
    }
    return { id: row.id, ...(data || {}) };
  }
  if (entity === "media") {
    const extra = parseJsonField(row.body);
    const merged = {
      id: row.id,
      title: row.title || extra.ar || "",
      type: extra.cat || row.type || row.cat || "podcast",
      url: extra.audio || extra.video || extra.link || row.url || "",
      thumb: extra.icon || row.thumb || "",
      cat: extra.cat || row.cat || row.type || "podcast",
      date: extra.date || row.date || "",
      icon: extra.icon || "",
      ar: extra.ar || row.title || "",
      en: extra.en || "",
      arT: extra.arT || "",
      enT: extra.enT || "",
      audio: extra.audio || "",
      video: extra.video || "",
      link: extra.link || "",
      audioRef: extra.audioRef || "",
      ...extra,
    };
    if (!merged.audio && !merged.video && row.url) {
      if (/\.(mp3|wav|ogg|m4a|aac|opus)(\?|$)/i.test(row.url) || String(row.url).includes("/uploads/media/")) merged.audio = row.url;
      else if (/\.(mp4|webm|ogv|mov|m4v)(\?|$)/i.test(row.url) || /youtube|youtu\.be/i.test(row.url)) merged.video = row.url;
      else merged.link = merged.link || row.url;
    }
    if (!merged.audio && extra.audio) merged.audio = extra.audio;
    merged.ar = merged.ar || row.title || "";
    merged.cat = merged.cat || extra.cat || row.cat || row.type || "podcast";
    return merged;
  }
  if (entity === "library") {
    const extra = parseJsonField(row.body);
    return {
      id: row.id,
      title: extra.ar || row.title || "",
      author: extra.en || row.author || "",
      url: extra.url || row.url || "",
      cat: extra.cat || row.cat || "",
      cover: extra.icon || row.cover || "",
      date: extra.date || row.date || "",
      icon: extra.icon || "📚",
      ar: extra.ar || row.title || "",
      en: extra.en || "",
      arT: extra.arT || "",
      enT: extra.enT || "",
      cta: extra.cta || "افتح",
      ctaEn: extra.ctaEn || "Open",
      pdfName: extra.pdfName || "",
      ...extra,
      url: extra.url || row.url || "",
    };
  }
  return { ...row };
}

/** UI shape → DB columns (only keys present on obj) */
export function toDb(entity, obj) {
  const o = obj || {};
  if (entity === "supervisors") {
    const out = strip(o, ["requestedRole", "userId", "createdAt", "maxStudents"]);
    if ("requestedRole" in o || "requested_role" in o) out.requested_role = o.requestedRole || o.requested_role || "";
    if ("userId" in o || "user_id" in o) out.user_id = o.userId || o.user_id || "";
    if ("createdAt" in o || "created_at" in o) {
      const dt = toMysqlDateTime(o.createdAt || o.created_at);
      if (dt) out.created_at = dt;
      else delete out.created_at;
    }
    if ("maxStudents" in o || "max_students" in o) {
      const maxRaw = o.maxStudents != null && o.maxStudents !== "" ? Number(o.maxStudents) : (o.max_students != null ? Number(o.max_students) : null);
      out.max_students = Number.isFinite(maxRaw) ? maxRaw : null;
    }
    if ("programs" in o) {
      out.programs = Array.isArray(o.programs) ? o.programs.filter(Boolean).join("|") : String(o.programs || "");
    }
    if ("active" in o) out.active = o.active !== false && o.active !== 0 && o.active !== "0" ? 1 : 0;
    return out;
  }
  if (entity === "progress") {
    const out = strip(o, ["studentId"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("score" in o) out.score = o.score === "" || o.score == null ? null : Number(o.score);
    return out;
  }
  if (entity === "tasks") {
    const out = strip(o, ["studentId", "submittedAt"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("submittedAt" in o || "submitted_at" in o) out.submitted_at = o.submittedAt || o.submitted_at || "";
    if ("done" in o) out.done = o.done ? 1 : 0;
    if ("score" in o) out.score = o.score === "" || o.score == null ? null : Number(o.score);
    return out;
  }
  if (entity === "exams") {
    const out = strip(o, ["studentId"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    return out;
  }
  if (entity === "muhaffiz_scores" || entity === "muhaffizScores") {
    const out = strip(o, ["studentId", "studentName", "studentEmail", "surahName", "fromAyah", "toAyah", "ayahsDone", "ayahsTotal"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("studentName" in o || "student_name" in o) out.student_name = o.studentName || o.student_name || "";
    if ("studentEmail" in o || "student_email" in o) out.student_email = o.studentEmail || o.student_email || "";
    if ("surahName" in o || "surah_name" in o) out.surah_name = o.surahName || o.surah_name || "";
    if ("fromAyah" in o || "from_ayah" in o) out.from_ayah = o.fromAyah != null ? o.fromAyah : o.from_ayah;
    if ("toAyah" in o || "to_ayah" in o) out.to_ayah = o.toAyah != null ? o.toAyah : o.to_ayah;
    if ("ayahsDone" in o || "ayahs_done" in o) out.ayahs_done = o.ayahsDone != null ? o.ayahsDone : o.ayahs_done;
    if ("ayahsTotal" in o || "ayahs_total" in o) out.ayahs_total = o.ayahsTotal != null ? o.ayahsTotal : o.ayahs_total;
    return out;
  }
  if (entity === "messages") {
    const out = strip(o, ["studentId", "from"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("from" in o || "from_who" in o) out.from_who = o.from || o.from_who || "student";
    return out;
  }
  if (entity === "fees") {
    const out = strip(o, ["studentId", "createdAt", "updatedAt", "dueDate"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("createdAt" in o || "created_at" in o) out.created_at = o.createdAt || o.created_at || "";
    if ("updatedAt" in o || "updated_at" in o) out.updated_at = o.updatedAt || o.updated_at || "";
    if ("dueDate" in o || "due_date" in o) out.due_date = o.dueDate || o.due_date || "";
    if ("amount" in o) out.amount = Number(o.amount) || 0;
    if ("status" in o) out.status = o.status === "paid" ? "paid" : "pending";
    return out;
  }
  if (entity === "subject_grades" || entity === "subjectGrades") {
    const out = strip(o, ["studentId", "subjectId", "updatedBy"]);
    if ("studentId" in o || "student_id" in o) out.student_id = o.studentId || o.student_id || "";
    if ("subjectId" in o || "subject_id" in o) out.subject_id = o.subjectId || o.subject_id || "";
    if ("updatedBy" in o || "updated_by" in o) out.updated_by = o.updatedBy || o.updated_by || "";
    if ("score" in o) out.score = o.score == null || o.score === "" ? null : Number(o.score);
    if ("completion" in o) out.completion = o.completion == null || o.completion === "" ? null : Number(o.completion);
    return out;
  }
  if (entity === "deputies") {
    const out = strip(o, ["createdAt", "updatedAt", "role"]);
    if ("active" in o) out.active = o.active !== false && o.active !== 0 && o.active !== "0" ? 1 : 0;
    if ("createdAt" in o || "created_at" in o) {
      const dt = toMysqlDateTime(o.createdAt || o.created_at);
      if (dt) out.created_at = dt;
      else delete out.created_at;
    }
    if ("updatedAt" in o || "updated_at" in o) {
      const dt = toMysqlDateTime(o.updatedAt || o.updated_at);
      if (dt) out.updated_at = dt;
      else delete out.updated_at;
    }
    return out;
  }
  if (entity === "honors") {
    const out = strip(o, ["studentNo", "studentId"]);
    if ("studentNo" in o || "student_no" in o) out.student_no = String(o.studentNo ?? o.student_no ?? "").trim();
    if ("studentId" in o || "student_id" in o) out.student_id = String(o.studentId ?? o.student_id ?? "");
    return out;
  }
  if (entity === "registrations") {
    const out = strip(o, ["studyLevel", "studentNo", "student_no", "ageGroup"]);
    if ("ageGroup" in o || "age_group" in o) {
      const ag = String(o.ageGroup ?? o.age_group ?? "");
      out.age_group = ag === "child" || ag === "adult" ? ag : null;
    }
    if ("studyLevel" in o || "study_level" in o) {
      const v = String(o.studyLevel ?? o.study_level ?? "").trim();
      out.study_level = v || null;
    }
    if ("date" in o && o.date) out.date = toMysqlDateTime(o.date);
    if (!("status" in out) || !String(out.status || "").trim()) out.status = "pending";
    if ("active" in o) out.active = o.active !== false && o.active !== 0 && o.active !== "0" ? 1 : 0;
    else if (!("active" in out)) out.active = 1;
    return out;
  }
  if (entity === "schedule") {
    const out = strip(o, ["weekStart"]);
    if ("weekStart" in o || "week_start" in o) {
      out.week_start = String(o.weekStart ?? o.week_start ?? "").trim() || null;
    }
    return out;
  }
  if (entity === "certificates") {
    const meta = strip(o, ["id", "studentId", "issuedAt", "student_id", "issued_at", "data"]);
    return {
      id: o.id,
      student_id: o.studentId || o.student_id || "",
      issued_at: o.issuedAt || o.issued_at || new Date().toISOString(),
      data: o.data && typeof o.data === "object" ? o.data : meta,
    };
  }
  if (entity === "app_settings") {
    const data = strip(o, ["id", "adminPassword", "adminPasswordSet"]);
    return { id: o.id != null ? o.id : 1, data };
  }
  if (entity === "media") {
    const extra = {
      cat: o.cat || o.type || "podcast",
      icon: o.icon || "",
      ar: o.ar || o.title || "",
      en: o.en || "",
      arT: o.arT || "",
      enT: o.enT || "",
      audio: o.audio || "",
      video: o.video || "",
      link: o.link || "",
      date: o.date || "",
    };
    return {
      id: o.id,
      title: extra.ar,
      type: extra.cat,
      url: extra.audio || extra.video || extra.link || o.url || "",
      thumb: extra.icon,
      cat: extra.cat,
      date: extra.date,
      body: extra,
    };
  }
  if (entity === "library") {
    const extra = {
      icon: o.icon || "📚",
      ar: o.ar || o.title || "",
      en: o.en || "",
      arT: o.arT || "",
      enT: o.enT || "",
      url: o.url || "",
      pdfName: o.pdfName || "",
      cta: o.cta || "افتح",
      ctaEn: o.ctaEn || "Open",
      date: o.date || "",
    };
    return {
      id: o.id,
      title: extra.ar,
      author: extra.en,
      url: extra.url,
      cat: o.cat || "",
      cover: extra.icon,
      date: extra.date,
      body: extra,
    };
  }
  return { ...o };
}

/**
 * Core fetch wrapper.
 * @returns {Promise<{success:boolean, data:any, error:any}>}
 */
export async function apiRequest(entity, { id, method = "GET", body, override } = {}) {
  const file = fileOf(entity);
  const params = new URLSearchParams();
  if (id != null && id !== "") params.set("id", String(id));
  if (override) params.set("_method", override);
  const qs = params.toString();
  const url = `${API_BASE}/${file}.php${qs ? `?${qs}` : ""}`;

  const opts = { method, headers: {} };
  if (method === "POST") {
    opts.headers["Content-Type"] = "application/json; charset=utf-8";
    opts.body = JSON.stringify(body || {});
  }

  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  if (ctrl) opts.signal = ctrl.signal;
  const timer = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (_) { /* ignore */ } }, 12000);

  let res;
  try {
    res = await fetch(url, opts);
  } catch (e) {
    const aborted = e && (e.name === "AbortError" || /abort/i.test(String(e.message || "")));
    return { success: false, data: null, error: aborted ? "انتهت مهلة الاتصال بالخادم" : (e.message || "Network error") };
  } finally {
    clearTimeout(timer);
  }

  let json;
  const rawText = await res.text();
  try {
    json = rawText ? JSON.parse(rawText) : null;
  } catch (_) {
    const start = rawText.indexOf("{");
    const end = rawText.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { json = JSON.parse(rawText.slice(start, end + 1)); } catch (_) { json = null; }
    }
  }
  if (!json || typeof json !== "object") {
    const snippet = String(rawText || "").replace(/\s+/g, " ").trim().slice(0, 180);
    return { success: false, data: null, error: snippet || "Invalid JSON from API" };
  }

  if (!json || typeof json.success === "undefined") {
    return { success: false, data: null, error: "Malformed API response" };
  }
  return json;
}

export async function apiList(entity) {
  const r = await apiRequest(entity, { method: "GET" });
  if (!r.success) throw new Error(r.error || "List failed");
  const rows = Array.isArray(r.data) ? r.data : [];
  return rows.map((row) => toJs(entity, row));
}

export async function apiGet(entity, id) {
  const r = await apiRequest(entity, { method: "GET", id });
  if (!r.success) throw new Error(r.error || "Get failed");
  return toJs(entity, r.data);
}

export async function apiCreate(entity, data) {
  const r = await apiRequest(entity, { method: "POST", body: toDb(entity, data) });
  if (!r.success) throw new Error(r.error || "Create failed");
  return toJs(entity, r.data);
}

export async function apiUpdate(entity, id, data) {
  const payload = toDb(entity, { ...(data || {}), id });
  delete payload.id;
  const r = await apiRequest(entity, { method: "POST", id, override: "PUT", body: payload });
  if (!r.success) throw new Error(r.error || "Update failed");
  return toJs(entity, r.data);
}

export async function apiDelete(entity, id) {
  const r = await apiRequest(entity, { method: "POST", id, override: "DELETE", body: {} });
  if (!r.success) throw new Error(r.error || "Delete failed");
  return r.data;
}

/** Create or update by id */
export async function apiUpsert(entity, data) {
  const row = data || {};
  if (row.id) {
    try {
      await apiGet(entity, row.id);
      return apiUpdate(entity, row.id, row);
    } catch (_) {
      return apiCreate(entity, row);
    }
  }
  return apiCreate(entity, row);
}

/** Delete every row (uses list + delete only — no extra endpoint) */
export async function apiClear(entity) {
  const rows = await apiList(entity);
  for (const row of rows) {
    if (row && row.id != null) await apiDelete(entity, row.id);
  }
  return true;
}

/** Replace all rows (clear + create) */
export async function apiReplaceAll(entity, arr) {
  await apiClear(entity);
  const out = [];
  for (const item of arr || []) {
    out.push(await apiCreate(entity, item));
  }
  return out;
}

export default {
  API_BASE,
  PROJECT_NAME,
  ENTITY_FILE,
  apiRequest,
  apiList,
  apiGet,
  apiCreate,
  apiUpdate,
  apiDelete,
  apiUpsert,
  apiClear,
  apiReplaceAll,
  toJs,
  toDb,
};
