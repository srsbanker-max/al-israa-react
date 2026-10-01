/** موافقة ملفات الارتباط والتخزين غير الضروري — GDPR / ePrivacy */

export const CONSENT_KEY = "israa_cookie_consent";
export const CONSENT_EVENT = "israa-consent-update";
export const CONSENT_VERSION = 1;

function readRaw() {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || (data.v !== CONSENT_VERSION && data.choice !== "accepted" && data.choice !== "rejected")) return null;
    return data;
  } catch {
    return null;
  }
}

export function getConsentChoice() {
  const data = readRaw();
  if (data?.choice === "accepted" || data?.choice === "rejected") return data.choice;
  return null;
}

export function hasAnalyticsConsent() {
  return getConsentChoice() === "accepted";
}

export function setConsentChoice(choice) {
  const value = choice === "accepted" ? "accepted" : "rejected";
  localStorage.setItem(CONSENT_KEY, JSON.stringify({
    choice: value,
    v: CONSENT_VERSION,
    at: new Date().toISOString(),
  }));
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: { choice: value } }));
}

export function reopenConsent() {
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: { reopen: true } }));
}
