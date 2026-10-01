/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — time / calendar (ICS + Google) helpers
   ============================================================ */
import Store from "./store.js";

const DAY_NUM = { "الأحد": 0, "الاثنين": 1, "الإثنين": 1, "الثلاثاء": 2, "الأربعاء": 3, "الخميس": 4, "الجمعة": 5, "السبت": 6 };
const DAY_CODE = { "الأحد": "SU", "الاثنين": "MO", "الإثنين": "MO", "الثلاثاء": "TU", "الأربعاء": "WE", "الخميس": "TH", "الجمعة": "FR", "السبت": "SA" };
const pad2 = (n) => String(n).padStart(2, "0");
const TZ = (Intl.DateTimeFormat().resolvedOptions().timeZone) || "Asia/Riyadh";

export const TYPE_LABEL = (t) => (Store.TYPES && Store.TYPES[t]) || (t === "lesson" ? "درس" : "تسميع");
export const TYPE_CLASS = (t) => (["recite", "lesson", "exam", "memorize"].indexOf(t) >= 0 ? t : "recite");
export const TYPE_ICON = { recite: "🎙️", lesson: "📖", memorize: "📗", exam: "📝" };

export function parseHM(t) {
  if (t == null) return [0, 0];
  const s = String(t);
  if (s.indexOf("T") >= 0) { const d = new Date(s); return [d.getHours(), d.getMinutes()]; }
  const [h, m] = s.split(":").map(Number);
  return [h || 0, m || 0];
}

export function fmtTime(t, en = false) {
  if (!t) return "";
  const [h, m] = parseHM(t);
  const h12 = ((h + 11) % 12) + 1;
  const mm = String(m).padStart(2, "0");
  if (en) {
    const period = h < 12 ? "AM" : "PM";
    return `${h12}:${mm} ${period}`;
  }
  const period = h < 12 ? "صباحًا" : "مساءً";
  return `${h12}:${mm} ${period}`;
}

const TYPE_EN = { recite: "Recitation", lesson: "Lesson", exam: "Exam", memorize: "Memorization" };
export function typeLabel(t, en = false) {
  if (en) return TYPE_EN[t] || t || "Session";
  return TYPE_LABEL(t);
}

export function nextOccurrence(dayName, time, weekStart) {
  const [h, m] = parseHM(time);
  const ws = String(weekStart || "").trim();
  if (ws) {
    const ymdStr = dateOfDayInWeek(ws, dayName);
    const d = parseYMD(ymdStr) || new Date();
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
  }
  const target = DAY_NUM[(dayName || "").trim()];
  const now = new Date();
  const d = new Date(now);
  d.setHours(h || 0, m || 0, 0, 0);
  if (target == null || isNaN(target)) return d;
  let add = (target - now.getDay() + 7) % 7;
  if (add === 0 && d <= now) add = 7;
  d.setDate(now.getDate() + add);
  return d;
}

const stamp = (d) => d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + "T" + pad2(d.getHours()) + pad2(d.getMinutes()) + "00";
const escIcs = (s) => String(s || "").replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
export const ymd = (d) => d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());

/* ---- أسابيع المقرأة 2026 (السبت → الجمعة) ---- */
export const ACADEMY_YEAR = 2026;

export function parseYMD(s) {
  const m = String(s || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function toYMD(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return "";
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

/** سبت بداية أسبوع المقرأة الذي يقع فيه التاريخ */
export function weekStartOf(date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const sinceSat = (d.getDay() + 1) % 7; // السبت=0 … الجمعة=6
  d.setDate(d.getDate() - sinceSat);
  return toYMD(d);
}

export function currentWeekStart() {
  return weekStartOf(new Date());
}

export function shiftWeek(weekStartYmd, deltaWeeks) {
  const d = parseYMD(weekStartYmd);
  if (!d) return weekStartYmd;
  d.setDate(d.getDate() + (Number(deltaWeeks) || 0) * 7);
  return toYMD(d);
}

export function weekEndOf(weekStartYmd) {
  const d = parseYMD(weekStartYmd);
  if (!d) return "";
  d.setDate(d.getDate() + 6);
  return toYMD(d);
}

/** كل بدايات الأسابيع (سبت) التي تتقاطع مع سنة المقرأة */
export function weekStartsForYear(year = ACADEMY_YEAR) {
  const first = weekStartOf(new Date(year, 0, 1));
  const last = weekStartOf(new Date(year, 11, 31));
  const list = [];
  let ws = first;
  let guard = 0;
  while (ws && ws <= last && guard < 60) {
    list.push(ws);
    ws = shiftWeek(ws, 1);
    guard += 1;
  }
  return list;
}

export function clampWeekToAcademy(weekStartYmd, year = ACADEMY_YEAR) {
  const weeks = weekStartsForYear(year);
  if (!weeks.length) return weekStartYmd;
  if (!weekStartYmd || weekStartYmd < weeks[0]) return weeks[0];
  if (weekStartYmd > weeks[weeks.length - 1]) return weeks[weeks.length - 1];
  return weekStartYmd;
}

export function defaultWeekStart(year = ACADEMY_YEAR) {
  const cur = currentWeekStart();
  return clampWeekToAcademy(cur, year);
}

export function normalizeWeekStart(entry) {
  if (!entry) return "";
  return String(entry.weekStart || entry.week_start || "").trim();
}

/** الموعد يظهر في هذا الأسبوع: إمّا مرتبط به، أو أسبوعي متكرر بلا weekStart */
export function entryInWeek(entry, weekStartYmd) {
  const ws = normalizeWeekStart(entry);
  if (!ws) return true;
  return ws === weekStartYmd;
}

export function filterScheduleByWeek(schedule, weekStartYmd) {
  return (schedule || []).filter((e) => entryInWeek(e, weekStartYmd));
}

export function dateOfDayInWeek(weekStartYmd, dayName) {
  let name = String(dayName || "").trim();
  if (name === "الاثنين") name = "الإثنين";
  const idx = Store.DAYS.indexOf(name);
  const d = parseYMD(weekStartYmd);
  if (!d) return "";
  if (idx >= 0) d.setDate(d.getDate() + idx);
  return toYMD(d);
}

const MONTH_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatYmdShort(ymd, en = false) {
  const d = parseYMD(ymd);
  if (!d) return "";
  const day = d.getDate();
  const mon = en ? MONTH_EN[d.getMonth()] : MONTH_AR[d.getMonth()];
  return en ? `${day} ${mon}` : `${day} ${mon}`;
}

export function formatWeekRange(weekStartYmd, en = false) {
  const start = weekStartYmd;
  const end = weekEndOf(weekStartYmd);
  if (!start || !end) return "";
  const a = parseYMD(start);
  const b = parseYMD(end);
  if (!a || !b) return start;
  const year = a.getFullYear() === b.getFullYear() ? a.getFullYear() : `${a.getFullYear()}–${b.getFullYear()}`;
  if (en) {
    return `${formatYmdShort(start, true)} – ${formatYmdShort(end, true)} ${year}`;
  }
  return `${formatYmdShort(start)} – ${formatYmdShort(end)} ${year}`;
}

export function weekNumberInYear(weekStartYmd, year = ACADEMY_YEAR) {
  const weeks = weekStartsForYear(year);
  const i = weeks.indexOf(weekStartYmd);
  return i >= 0 ? i + 1 : 0;
}

export function formatWeekLabel(weekStartYmd, en = false) {
  const n = weekNumberInYear(weekStartYmd);
  const range = formatWeekRange(weekStartYmd, en);
  if (en) return n ? `Week ${n} · ${range}` : range;
  return n ? `الأسبوع ${n} · ${range}` : range;
}

function eventDescription(e) {
  return TYPE_LABEL(e.type) + (e.teacher ? " — " + e.teacher : "") + " | أكاديمية و مقرأة الإسراء العالمية";
}

export function buildICS(events) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Al-Israa//Quran Academy//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  events.forEach((e, i) => {
    const ws = normalizeWeekStart(e);
    const start = nextOccurrence(e.day, e.time, ws);
    const end = new Date(start.getTime() + 60 * 60000);
    lines.push("BEGIN:VEVENT");
    lines.push("UID:" + (e.id || "ev" + i) + "-" + Date.now() + "@al-israa");
    lines.push("DTSTAMP:" + stamp(new Date()));
    lines.push("DTSTART:" + stamp(start));
    lines.push("DTEND:" + stamp(end));
    if (!ws) lines.push("RRULE:FREQ=WEEKLY;BYDAY=" + (DAY_CODE[(e.day || "").trim()] || "SA"));
    lines.push("SUMMARY:" + escIcs(e.title));
    lines.push("DESCRIPTION:" + escIcs(eventDescription(e)));
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadICS(events, filename) {
  if (!events.length) return;
  const blob = new Blob([buildICS(events)], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename || "israa-schedule.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function gcalLink(e) {
  const ws = normalizeWeekStart(e);
  const start = nextOccurrence(e.day, e.time, ws);
  const end = new Date(start.getTime() + 60 * 60000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    details: eventDescription(e),
    dates: stamp(start) + "/" + stamp(end),
    ctz: TZ,
  });
  if (!ws) params.set("recur", "RRULE:FREQ=WEEKLY;BYDAY=" + (DAY_CODE[(e.day || "").trim()] || "SA"));
  return "https://calendar.google.com/calendar/render?" + params.toString();
}

export function isGeneralProgram(p) {
  const v = (p || "").trim();
  return !v || v === "عام" || v === "للجميع";
}

/** مواعيد الطالب: حلقات معلّمه المسؤول + ما يطابق برنامجه (أو المواعيد العامة) */
export function studentSessions(schedule, { program, supervisor, gender } = {}) {
  const prog = (program || "").trim();
  const sup = (supervisor || "").trim();

  return (schedule || []).filter((e) => {
    if (gender && e.gender && e.gender !== gender) return false;
    const teacher = (e.teacher || "").trim();
    const p = (e.program || "").trim();
    const programOk = isGeneralProgram(p) || !prog || p === prog;

    if (sup) {
      // حلقات معلّمه فقط (حسب البرنامج)، أو مواعيد عامة بلا معلّم محدد
      if (teacher && teacher !== sup) return false;
      return programOk;
    }

    // بلا معلّم معيّن: مواعيد البرنامج أو العامة
    return programOk;
  }).sort((a, b) => (Store.DAYS.indexOf(a.day) - Store.DAYS.indexOf(b.day)) || String(a.time).localeCompare(String(b.time)));
}

export function mySessions(schedule, program, supervisor) {
  return studentSessions(schedule, { program, supervisor });
}

/** حلقات مباشرة مرتبطة بمعلّم الطالب */
export function studentLiveSessions(live, { supervisor, gender } = {}) {
  const sup = (supervisor || "").trim();
  return (live || []).filter((e) => {
    if (gender && e.gender && e.gender !== gender) return false;
    const teacher = (e.teacher || "").trim();
    if (sup && teacher) return teacher === sup;
    if (sup && !teacher) return false;
    return true;
  });
}

/** اسم اليوم الحالي بالعربية (يطابق Store.DAYS) */
export function todayArabicDay() {
  const map = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  return map[new Date().getDay()];
}

/** استخراج يوم الحلقة من الحقل day أو من نص الوقت مثل «السبت · 19:37» */
export function extractSessionDay(session) {
  if (!session) return "";
  let raw = String(session.day || "").trim();
  if (raw === "الاثنين") raw = "الإثنين";
  if (raw && Store.DAYS.includes(raw)) return raw;
  const text = String(session.time || "");
  for (const d of Store.DAYS) {
    if (text.includes(d)) return d;
  }
  if (text.includes("الاثنين")) return "الإثنين";
  return "";
}

/** ساعة الموعد من نص مثل «السبت · 16:32» أو «16:32» */
export function extractSessionClock(session) {
  const text = String((session && session.time) || "");
  const m = text.match(/(\d{1,2}):(\d{2})/);
  if (!m) return "99:99";
  return pad2(Number(m[1])) + ":" + m[2];
}

/**
 * حلقات اليوم فقط ضمن أسبوع المقرأة الحالي.
 * الجلسات بلا يوم مذكور تبقى ظاهرة (لقاء دائم).
 */
export function liveSessionsForToday(live, weekStartYmd = currentWeekStart()) {
  const today = todayArabicDay();
  const week = weekStartYmd || currentWeekStart();
  return (live || []).filter((e) => {
    if (!entryInWeek(e, week)) return false;
    const day = extractSessionDay(e);
    if (!day) return true;
    return day === today;
  }).sort((a, b) => extractSessionClock(a).localeCompare(extractSessionClock(b)));
}

/** تحويل موعد من الجدول → بطاقة لقاء مباشر (مع دمج الرابط إن وُجد) */
export function scheduleToLiveCard(entry, liveList = []) {
  if (!entry || !entry.id) return null;
  const liveId = "live_" + entry.id;
  const synced = (liveList || []).find((l) =>
    (l.scheduleId && l.scheduleId === entry.id) || l.id === liveId
  );
  const timeStr = entry.time
    ? ((entry.day || "") + " · " + entry.time)
    : (entry.day || "");
  const ws = normalizeWeekStart(entry);
  return {
    id: (synced && synced.id) || liveId,
    scheduleId: entry.id,
    title: entry.title || "",
    topic: (Store.TYPES && Store.TYPES[entry.type]) || entry.type || "",
    teacher: entry.teacher || "",
    time: timeStr,
    day: entry.day || "",
    weekStart: ws || (synced && normalizeWeekStart(synced)) || "",
    gender: entry.gender || "",
    link: (synced && synced.link) || "",
  };
}

/**
 * مواعيد أسبوع محدد → لقاءات مباشرة + اللقاءات اليدوية غير المرتبطة بالجدول.
 */
export function buildLiveFromSchedule(schedule, live, weekStartYmd = currentWeekStart()) {
  const liveList = Array.isArray(live) ? live : [];
  const week = weekStartYmd || currentWeekStart();
  const sched = filterScheduleByWeek(schedule, week);
  const fromSchedule = sched.map((e) => scheduleToLiveCard(e, liveList)).filter(Boolean);
  const covered = new Set();
  fromSchedule.forEach((c) => {
    covered.add(c.id);
    if (c.scheduleId) {
      covered.add("live_" + c.scheduleId);
      covered.add(c.scheduleId);
    }
  });
  const orphans = liveList.filter((l) => {
    if (!l) return false;
    if (!entryInWeek(l, week)) return false;
    if (l.scheduleId && covered.has(l.scheduleId)) return false;
    if (covered.has(l.id)) return false;
    if (l.scheduleId && sched.some((s) => s.id === l.scheduleId)) return false;
    if (l.id && String(l.id).startsWith("live_")) {
      const sid = String(l.id).slice(5);
      if (sched.some((s) => s.id === sid)) return false;
    }
    return true;
  });
  return fromSchedule.concat(orphans);
}

export function relWhen(d) {
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((b - a) / 86400000);
  if (days <= 0) return "اليوم";
  if (days === 1) return "غدًا";
  if (days === 2) return "بعد يومين";
  return "بعد " + days + " أيام";
}
