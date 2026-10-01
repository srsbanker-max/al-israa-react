/* ============================================================
   حالة تفعيل الحساب (طالب / معلّم)
   active !== false → مفعّل (الافتراضي للسجلات القديمة)
   ============================================================ */

export function isAccountActive(row) {
  if (!row) return false;
  const a = row.active;
  if (a === false || a === 0 || a === "0" || a === "false") return false;
  return true;
}

export function accountActiveLabel(row, en = false) {
  return isAccountActive(row)
    ? (en ? "Active" : "مفعّل")
    : (en ? "Frozen" : "مجمّد");
}

/**
 * مسار اعتماد الطالب لدى المشرف العام:
 * pending = بانتظار الموافقة وتعيين معلّم
 * approved = معتمد ومربوط بمعلّم/جدول
 * rejected = مرفوض
 * السجلات القديمة: new/contacted → pending ، done → approved
 */
export const STUDENT_STATUS_LABEL = {
  pending: { ar: "بانتظار الموافقة", en: "Awaiting approval", class: "status-new" },
  approved: { ar: "معتمد", en: "Approved", class: "status-done" },
  rejected: { ar: "مرفوض", en: "Rejected", class: "status-late" },
};

export function normalizeStudentStatus(status) {
  const v = String(status || "").trim();
  if (v === "approved" || v === "done") return "approved";
  if (v === "rejected") return "rejected";
  return "pending";
}

export function isStudentPending(row) {
  return normalizeStudentStatus(row && row.status) === "pending";
}

export function isStudentApproved(row) {
  return normalizeStudentStatus(row && row.status) === "approved";
}

export function isStudentRejected(row) {
  return normalizeStudentStatus(row && row.status) === "rejected";
}

/** معلّم قديم بلا status يُعدّ معتمدًا. */
export function normalizeTeacherStatus(status) {
  const v = String(status || "").trim();
  if (v === "rejected") return "rejected";
  if (v === "pending" || v === "new") return "pending";
  return "approved";
}

export function isTeacherPending(row) {
  if (!row) return false;
  return normalizeTeacherStatus(row.status || row.teacherStatus) === "pending";
}

export function isTeacherApproved(row) {
  if (!row) return false;
  return normalizeTeacherStatus(row.status || row.teacherStatus) === "approved";
}

export function isTeacherRejected(row) {
  if (!row) return false;
  return normalizeTeacherStatus(row.status || row.teacherStatus) === "rejected";
}

/**
 * هل يُسمح بفتح جلسة الحساب؟
 * الطالب والمعلّم لا يدخلان إلا بعد موافقة المشرف العام.
 */
export function canActivateSession(me) {
  if (!me || !me.role) return false;
  if (me.role === "admin" || me.role === "deputy") return true;
  if (me.role === "student") {
    return isStudentApproved({ status: me.studentStatus || me.status });
  }
  if (me.role === "teacher") {
    return isTeacherApproved({ status: me.teacherStatus || me.status });
  }
  return false;
}

export function sessionBlockedReason(me) {
  if (!me) return "";
  if (me.role === "student") {
    const st = normalizeStudentStatus(me.studentStatus || me.status);
    if (st === "pending") return "pending";
    if (st === "rejected") return "rejected";
    return "";
  }
  if (me.role === "teacher") {
    const st = normalizeTeacherStatus(me.teacherStatus || me.status);
    if (st === "pending") return "pending";
    if (st === "rejected") return "rejected";
    return "";
  }
  return "";
}

export function studentStatusLabel(rowOrStatus, en = false) {
  const key = typeof rowOrStatus === "string"
    ? normalizeStudentStatus(rowOrStatus)
    : normalizeStudentStatus(rowOrStatus && rowOrStatus.status);
  const meta = STUDENT_STATUS_LABEL[key] || STUDENT_STATUS_LABEL.pending;
  return en ? meta.en : meta.ar;
}

export function studentStatusClass(rowOrStatus) {
  const key = typeof rowOrStatus === "string"
    ? normalizeStudentStatus(rowOrStatus)
    : normalizeStudentStatus(rowOrStatus && rowOrStatus.status);
  return (STUDENT_STATUS_LABEL[key] || STUDENT_STATUS_LABEL.pending).class;
}
