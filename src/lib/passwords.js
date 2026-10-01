/** مساعدات كلمة المرور للحسابات المحلية (طلاب / معلّمون) */

export const MIN_PASSWORD_LEN = 6;

export function validatePassword(password, { en = false } = {}) {
  const p = String(password || "");
  if (!p) return en ? "Password is required." : "كلمة المرور مطلوبة.";
  if (p.length < MIN_PASSWORD_LEN) {
    return en
      ? `Password must be at least ${MIN_PASSWORD_LEN} characters.`
      : `كلمة المرور ${MIN_PASSWORD_LEN} أحرف على الأقل.`;
  }
  return "";
}

export function passwordsMatch(a, b, { en = false } = {}) {
  if (String(a || "") !== String(b || "")) {
    return en ? "Passwords do not match." : "كلمتا المرور غير متطابقتين.";
  }
  return "";
}

/** مقارنة بسيطة لكلمة المرور المخزّنة */
export function passwordOk(stored, input) {
  if (!stored) return false;
  return String(stored) === String(input || "");
}

/** هل للحساب كلمة مرور محفوظة؟ (الخادم يرسل has_password بدل كلمة المرور نفسها) */
export function hasPassword(row) {
  if (!row) return false;
  return !!(row.password || row.hasPassword === true || row.has_password === true || row.has_password === 1 || row.has_password === "1");
}

/** إزالة كلمة المرور من كائن الجلسة */
export function withoutPassword(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const { password, ...rest } = obj;
  return rest;
}
