/* المستحقات المالية للطلاب */

export const FEE_STATUS = {
  pending: { ar: "مستحق", en: "Due", class: "status-new" },
  paid: { ar: "مدفوع", en: "Paid", class: "status-done" },
};

export function notifyFeesUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-fees-update"));
}

export function feeStatusLabel(status, en = false) {
  const s = FEE_STATUS[status] || FEE_STATUS.pending;
  return en ? s.en : s.ar;
}

export function feeStatusClass(status) {
  return (FEE_STATUS[status] || FEE_STATUS.pending).class;
}

export const CURRENCY_CODE = "ILS";
export const CURRENCY_SYMBOL = "₪";
export const CURRENCY_LABEL_AR = "شيكل";
export const CURRENCY_LABEL_EN = "ILS";

export function parseFeeAmount(v) {
  const n = Number(String(v ?? "").replace(/,/g, "").trim());
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

export function fmtMoney(amount, en = false) {
  const n = parseFeeAmount(amount);
  if (n == null) return "—";
  const formatted = new Intl.NumberFormat(en ? "en-IL" : "ar-IL", {
    style: "currency",
    currency: CURRENCY_CODE,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
  return formatted;
}

export function sumFees(items, status) {
  return (items || [])
    .filter((f) => !status || f.status === status)
    .reduce((s, f) => s + (parseFeeAmount(f.amount) || 0), 0);
}
