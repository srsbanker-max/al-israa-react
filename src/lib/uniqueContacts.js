/**
 * تفرّد البريد الإلكتروني ورقم الهاتف عبر الطلاب والمعلّمين والنواب.
 */
import Store from "./store.js";
import { loadRegistrations, loadSupervisors } from "./data.js";
import {
  normalizeEmail,
  normalizePhone,
  emailsEqual,
  phonesEqual,
} from "./contactNormalize.js";

export { normalizeEmail, normalizePhone, emailsEqual, phonesEqual };

function roleLabel(kind, { en = false } = {}) {
  if (kind === "teacher") return en ? "a teacher" : "معلّم";
  if (kind === "deputy") return en ? "a deputy" : "نائب مشرف";
  return en ? "a student" : "طالب";
}

/**
 * @returns {{ field: 'email'|'phone', kind: string, name: string, id: string } | null}
 */
export function findContactConflict(email, phone, {
  excludeId = "",
  registrations = null,
  supervisors = null,
  deputies = null,
} = {}) {
  const wantEmail = normalizeEmail(email);
  const wantPhone = normalizePhone(phone);
  if (!wantEmail && !wantPhone) return null;

  const skip = String(excludeId || "");
  const pools = [
    { kind: "student", rows: Array.isArray(registrations) ? registrations : Store.getRegistrations() },
    { kind: "teacher", rows: Array.isArray(supervisors) ? supervisors : Store.getSupervisors() },
    { kind: "deputy", rows: Array.isArray(deputies) ? deputies : (Store.getDeputies ? Store.getDeputies() : []) },
  ];

  for (const { kind, rows } of pools) {
    for (const row of rows || []) {
      if (!row) continue;
      if (skip && String(row.id || "") === skip) continue;
      if (wantEmail && emailsEqual(row.email, wantEmail)) {
        return { field: "email", kind, name: row.name || "", id: String(row.id || "") };
      }
      if (wantPhone && phonesEqual(row.phone, wantPhone)) {
        return { field: "phone", kind, name: row.name || "", id: String(row.id || "") };
      }
    }
  }
  return null;
}

export function contactConflictMessage(conflict, { en = false } = {}) {
  if (!conflict) return "";
  const who = roleLabel(conflict.kind, { en });
  if (conflict.field === "email") {
    return en
      ? `This email is already registered for ${who}. Use a different email.`
      : `هذا البريد الإلكتروني مسجّل مسبقًا لـ${who}. استخدم بريدًا مختلفًا.`;
  }
  return en
    ? `This phone number is already registered for ${who}. Use a different number.`
    : `رقم الهاتف مسجّل مسبقًا لـ${who}. استخدم رقمًا مختلفًا.`;
}

/** فحص سريع من التخزين المحلي فقط. */
export function contactConflictLocal(email, phone, opts = {}) {
  return findContactConflict(email, phone, opts);
}

/**
 * فحص شامل: يجلب الطلاب/المعلّمين من الـ API إن وُجد، مع المحلي.
 * @returns {Promise<string>} رسالة خطأ أو فارغة
 */
export async function checkContactConflictMessage(email, phone, {
  excludeId = "",
  en = false,
} = {}) {
  let registrations = Store.getRegistrations();
  let supervisors = Store.getSupervisors();
  try {
    const [regs, sups] = await Promise.all([loadRegistrations(), loadSupervisors()]);
    if (Array.isArray(regs)) registrations = regs;
    if (Array.isArray(sups)) supervisors = sups;
  } catch (e) {
    /* استخدم المحلي */
  }
  const conflict = findContactConflict(email, phone, {
    excludeId,
    registrations,
    supervisors,
    deputies: Store.getDeputies ? Store.getDeputies() : [],
  });
  return contactConflictMessage(conflict, { en });
}
