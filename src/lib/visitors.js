/* ============================================================
   مقرأة الإسراء — عداد زوار الموقع
   - يُحسب زيارة واحدة لكل جلسة متصفح (sessionStorage)
   - عند تفعيل Google Apps Script: العدّ مركزي لجميع الزوار
   - بدون سحابة: يُخزَّن محليًا مع رقم بداية اختياري من الإعدادات
   ============================================================ */
import { hasAnalyticsConsent } from "./consent.js";
import Cloud, { cloudOn } from "./cloud.js";
import Store from "./store.js";

const LS_KEY = "israa_visitors";
const SESSION_KEY = "israa_visit_recorded";
export const VISITOR_UPDATE = "israa-visitors-update";

function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocal(count) {
  localStorage.setItem(LS_KEY, JSON.stringify({ count: Math.max(0, Number(count) || 0), at: Date.now() }));
  window.dispatchEvent(new Event(VISITOR_UPDATE));
}

function localBase() {
  return Math.max(0, Number(Store.getSettings().visitorCountBase) || 0);
}

/** العدد المعروض حاليًا */
export function getVisitorCount() {
  const saved = readLocal();
  if (typeof saved.count === "number") return saved.count;
  return localBase();
}

/** جلب العدد من السحابة (إن وُجد) */
export async function refreshVisitorCount() {
  if (!cloudOn()) return getVisitorCount();
  try {
    const res = await Cloud.fetchVisitorCount();
    if (res && res.ok && typeof res.count === "number") {
      writeLocal(res.count);
      return res.count;
    }
  } catch { /* fallback */ }
  return getVisitorCount();
}

/** تسجيل زيارة جديدة (مرة واحدة لكل جلسة) — بعد موافقة ملفات الارتباط فقط */
export async function recordVisit() {
  if (!hasAnalyticsConsent()) return getVisitorCount();
  if (sessionStorage.getItem(SESSION_KEY)) return getVisitorCount();
  sessionStorage.setItem(SESSION_KEY, "1");

  if (cloudOn()) {
    try {
      await Cloud.recordVisitorHit();
      return await refreshVisitorCount();
    } catch { /* fallback local */ }
  }

  const next = getVisitorCount() + 1;
  writeLocal(next);
  return next;
}

/** إعادة ضبط العدّ المحلي (لوحة الإدارة) */
export function resetLocalVisitorCount() {
  writeLocal(localBase());
  return getVisitorCount();
}

/** تحديث رقم البداية في الإعدادات */
export function setVisitorCountBase(n) {
  const base = Math.max(0, Number(n) || 0);
  Store.saveSettings({ visitorCountBase: base });
  if (!cloudOn()) writeLocal(base);
  window.dispatchEvent(new Event(VISITOR_UPDATE));
  return base;
}
