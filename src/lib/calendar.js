/* ============================================================
   مقرأة الإسراء العالمية — time / calendar (ICS + Google) helpers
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

export function nextOccurrence(dayName, time) {
  const target = DAY_NUM[(dayName || "").trim()];
  const [h, m] = parseHM(time);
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

function eventDescription(e) {
  return TYPE_LABEL(e.type) + (e.teacher ? " — " + e.teacher : "") + " | مقرأة الإسراء العالمية";
}

export function buildICS(events) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Al-Israa//Quran Academy//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  events.forEach((e, i) => {
    const start = nextOccurrence(e.day, e.time);
    const end = new Date(start.getTime() + 60 * 60000);
    lines.push("BEGIN:VEVENT");
    lines.push("UID:" + (e.id || "ev" + i) + "-" + Date.now() + "@al-israa");
    lines.push("DTSTAMP:" + stamp(new Date()));
    lines.push("DTSTART:" + stamp(start));
    lines.push("DTEND:" + stamp(end));
    lines.push("RRULE:FREQ=WEEKLY;BYDAY=" + (DAY_CODE[(e.day || "").trim()] || "SA"));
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
  const start = nextOccurrence(e.day, e.time);
  const end = new Date(start.getTime() + 60 * 60000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    details: eventDescription(e),
    dates: stamp(start) + "/" + stamp(end),
    recur: "RRULE:FREQ=WEEKLY;BYDAY=" + (DAY_CODE[(e.day || "").trim()] || "SA"),
    ctz: TZ,
  });
  return "https://calendar.google.com/calendar/render?" + params.toString();
}

export function isGeneralProgram(p) {
  const v = (p || "").trim();
  return !v || v === "عام" || v === "للجميع";
}

/** مواعيد الطالب: حلقات معلّمه/معلّمتها + المواعيد العامة لبرنامجه */
export function studentSessions(schedule, { program, supervisor, gender } = {}) {
  const prog = (program || "").trim();
  const sup = (supervisor || "").trim();

  return (schedule || []).filter((e) => {
    if (gender && e.gender && e.gender !== gender) return false;
    const teacher = (e.teacher || "").trim();
    const p = (e.program || "").trim();

    if (sup && teacher) return teacher === sup;
    if (sup && !teacher) return isGeneralProgram(p) || p === prog;
    if (!sup && teacher) return isGeneralProgram(p) || !prog || p === prog;
    return isGeneralProgram(p) || !prog || p === prog;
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
