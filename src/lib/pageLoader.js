/** مؤشر تحميل الصفحة — يظهر فقط أثناء انتظار حقيقي، ويُخفى تلقائيًا */

const EVT = "israa-page-loader";
let pending = 0;
let failSafe = 0;

function emit() {
  try {
    window.dispatchEvent(new CustomEvent(EVT, { detail: pending > 0 }));
  } catch (_) { /* ignore */ }
}

export function beginPageLoad(maxMs = 12000) {
  pending += 1;
  emit();
  try { window.clearTimeout(failSafe); } catch (_) { /* ignore */ }
  failSafe = window.setTimeout(() => {
    pending = 0;
    emit();
  }, maxMs);
}

export function endPageLoad() {
  pending = Math.max(0, pending - 1);
  if (pending === 0) {
    try { window.clearTimeout(failSafe); } catch (_) { /* ignore */ }
  }
  emit();
}

export function isPageLoading() {
  return pending > 0;
}

export const PAGE_LOADER_EVENT = EVT;
