/** توحيد ومقارنة البريد ورقم الهاتف */

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

/** أرقام فقط، مع توحيد أكواد شائعة (+966 / +972 / 0). */
export function normalizePhone(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("966") && d.length >= 12) d = d.slice(3);
  if (d.startsWith("972") && d.length >= 12) d = d.slice(3);
  if (d.startsWith("970") && d.length >= 12) d = d.slice(3);
  if (d.startsWith("0") && d.length >= 9) d = d.slice(1);
  return d;
}

export function emailsEqual(a, b) {
  const ea = normalizeEmail(a);
  const eb = normalizeEmail(b);
  return !!(ea && eb && ea === eb);
}

export function phonesEqual(a, b) {
  const na = normalizePhone(a);
  const nb = normalizePhone(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ta = na.slice(-9);
  const tb = nb.slice(-9);
  if (ta.length >= 9 && tb.length >= 9 && ta === tb) return true;
  const longer = na.length >= nb.length ? na : nb;
  const shorter = na.length >= nb.length ? nb : na;
  return shorter.length >= 9 && (longer.startsWith(shorter) || longer.endsWith(shorter));
}

/** توحيد الاسم للمقارنة (أ/إ/آ، ة/ه، ى/ي). */
export function normalizePersonName(name) {
  return String(name || "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function namesEqual(a, b) {
  const na = normalizePersonName(a);
  const nb = normalizePersonName(b);
  return !!(na && nb && na === nb);
}

/**
 * هل السجلان لنفس الشخص؟ بالمعرّف أو البريد أو الهاتف،
 * واختياريًا بالاسم+الجنس لطيّ النسخ المكررة من التسجيل المتكرر.
 */
export function samePerson(a, b, { allowName = false } = {}) {
  if (!a || !b) return false;
  if (a.id && b.id && String(a.id) === String(b.id)) return true;
  if (emailsEqual(a.email, b.email)) return true;
  if (phonesEqual(a.phone, b.phone)) return true;
  if (allowName && namesEqual(a.name, b.name)) {
    if (!a.gender || !b.gender || a.gender === b.gender) return true;
  }
  return false;
}
