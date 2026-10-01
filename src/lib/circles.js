/* أوقات المقرأة — بطاقات الحلقات (الاسم، الموعد، أيام الإجازة، القراءات، المعلّم، إمكانية التسجيل)
   تُحفظ محليًا ثم في json_store بالمفتاح "circles". */
import { jsonStoreGet, jsonStoreSet } from "./jsonStore.js";
import { enqueueApiOp } from "./persist.js";

export const CIRCLES_KEY = "circles";
export const CIRCLES_EVENT = "israa-circles-update";
const LOCAL_KEY = "israa_circles";

export const WEEK_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const DAYS_EN = { "السبت": "Sat", "الأحد": "Sun", "الإثنين": "Mon", "الثلاثاء": "Tue", "الأربعاء": "Wed", "الخميس": "Thu", "الجمعة": "Fri" };

/** الروايات العشرون المتواترة (راويان لكل قارئ من العشرة) */
export const QIRAAT_OPTIONS = [
  "قالون عن نافع", "ورش عن نافع",
  "البزي عن ابن كثير", "قنبل عن ابن كثير",
  "الدوري عن أبي عمرو", "السوسي عن أبي عمرو",
  "هشام عن ابن عامر", "ابن ذكوان عن ابن عامر",
  "شعبة عن عاصم", "حفص عن عاصم",
  "خلف عن حمزة", "خلاد عن حمزة",
  "أبو الحارث عن الكسائي", "الدوري عن الكسائي",
  "ابن وردان عن أبي جعفر", "ابن جماز عن أبي جعفر",
  "رويس عن يعقوب", "روح عن يعقوب",
  "إسحاق عن خلف العاشر", "إدريس عن خلف العاشر",
];

export const EMPTY_CIRCLE = {
  name: "", gender: "female", days: [], from: "", to: "",
  qiraat: [], teacher: "", open: true,
};

function toMinutes(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function normalizeCircle(c = {}) {
  const days = Array.isArray(c.days) ? c.days.filter((d) => WEEK_DAYS.includes(d)) : [];
  return {
    id: String(c.id || "c" + Date.now() + Math.random().toString(36).slice(2, 6)),
    name: String(c.name || "").trim(),
    gender: c.gender === "male" ? "male" : c.gender === "mixed" ? "mixed" : "female",
    days: WEEK_DAYS.filter((d) => days.includes(d)),
    from: String(c.from || ""),
    to: String(c.to || ""),
    qiraat: Array.isArray(c.qiraat) ? c.qiraat.map(String).filter(Boolean) : [],
    teacher: String(c.teacher || "").trim(),
    open: c.open !== false && c.open !== 0 && c.open !== "0",
  };
}

export function normalizeCircles(raw) {
  const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.items) ? raw.items : []);
  return list.map(normalizeCircle);
}

export function offDays(c) {
  return WEEK_DAYS.filter((d) => !c.days.includes(d));
}

export function dayLabel(d, en) {
  return en ? (DAYS_EN[d] || d) : d;
}

/** "12:00 مساء" / "12:00 PM" */
export function fmtClock(t, en) {
  const mins = toMinutes(t);
  if (mins == null) return "—";
  const h24 = Math.floor(mins / 60) % 24;
  const mm = String(mins % 60).padStart(2, "0");
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const pm = h24 >= 12;
  return `${String(h12).padStart(2, "0")}:${mm} ${en ? (pm ? "PM" : "AM") : (pm ? "مساء" : "صباحًا")}`;
}

/** مدة الحلقة بالدقائق (تدعم الحلقات التي تتخطّى منتصف الليل) */
export function durationMinutes(c) {
  const a = toMinutes(c.from);
  const b = toMinutes(c.to);
  if (a == null || b == null) return 0;
  const d = b - a;
  return d > 0 ? d : d + 24 * 60;
}

export function fmtDuration(mins, en) {
  if (!mins) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (en) return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  const hs = h === 1 ? "ساعة" : h === 2 ? "ساعتان" : h ? `${h} ساعات` : "";
  const ms = m ? `${m} دقيقة` : "";
  return [hs, ms].filter(Boolean).join(" و");
}

export function daysCountLabel(n, en) {
  if (en) return `${n} day${n === 1 ? "" : "s"}`;
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  return `${n} أيام`;
}

export function getLocalCircles() {
  try { return normalizeCircles(JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]")); }
  catch (_) { return []; }
}

function writeLocal(list, quiet) {
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); } catch (_) { /* تخزين ممتلئ */ }
  if (!quiet) window.dispatchEvent(new Event(CIRCLES_EVENT));
}

export async function loadCircles() {
  try {
    const raw = await jsonStoreGet(CIRCLES_KEY);
    if (raw == null) return getLocalCircles();
    const list = normalizeCircles(raw);
    writeLocal(list, true);
    return list;
  } catch (_) {
    return getLocalCircles();
  }
}

export async function saveCircles(list) {
  const clean = normalizeCircles(list);
  writeLocal(clean);
  const payload = { items: clean };
  try {
    await jsonStoreSet(CIRCLES_KEY, payload);
  } catch (e) {
    enqueueApiOp({ entity: CIRCLES_KEY, action: "json", id: CIRCLES_KEY, data: payload });
    throw e;
  }
  return clean;
}
