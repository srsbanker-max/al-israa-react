/* ============================================================
   مصفوفة صلاحيات مقرأة الإسراء
   الافتراضي في PERMISSION_GROUPS — والتعديلات يحفظها المشرف العام.
   ============================================================ */
import Store from "./store.js";
import { jsonStoreGet, jsonStoreSet } from "./jsonStore.js";

export const ROLE_IDS = ["admin", "deputy", "teacher", "student"];

export const ROLES = [
  { id: "admin", ar: "المشرف العام / المدير", en: "General supervisor", desc: "يملك كامل الصلاحيات، ووحده يُنشئ نواب المشرف ويحذف حساباتهم." },
  { id: "deputy", ar: "نائب المشرف العام", en: "Deputy supervisor", desc: "صلاحيات مماثلة للمشرف العام حسب ما يفعّله المشرف، دون إدارة حسابات النواب." },
  { id: "teacher", ar: "المعلّم / المعلّمة", en: "Teacher", desc: "يدير فقط ملفه وملفات طلابه المعيّنين له بعد موافقة المشرف." },
  { id: "student", ar: "الطالب / الطالبة", en: "Student", desc: "يعدّل بياناته الشخصية فقط، ويعرض إنجازه ودرجاته دون تعديل." },
];

/** صلاحيات لا يمكن سحبها عن المشرف أو منحها لغير المسموح (حماية النظام) */
export const LOCKED_CELLS = {
  "system.adminLogin": { admin: true, deputy: true, teacher: false, student: false },
  "system.manageDeputies": { admin: true, deputy: false, teacher: false, student: false },
  "system.permissions": { admin: true, teacher: false, student: false },
  "users.directory": { admin: true, deputy: true, teacher: false, student: false },
  "users.sessions": { admin: true, deputy: true, teacher: false, student: false },
};

/** مجموعات الصلاحيات — القيم الافتراضية (deputy يتبع admin إن لم يُحدَّد) */
export const PERMISSION_GROUPS = [
  {
    id: "people",
    title: "الأشخاص والملفات",
    items: [
      { id: "students.all", label: "عرض وإضافة وحذف وتعديل كل ملفات الطلاب", admin: true, teacher: false, student: false },
      { id: "students.assigned", label: "عرض وتعديل ملفات الطلاب المعيّنين له فقط", admin: true, teacher: true, student: false },
      { id: "students.create", label: "إضافة طالب جديد على النظام", admin: true, teacher: false, student: false },
      { id: "students.assignTeacher", label: "تعيين معلّم للطالب", admin: true, teacher: false, student: false },
      { id: "students.approve", label: "الموافقة على طلبات تسجيل الطلاب وربطهم بمعلّم وجدول", admin: true, teacher: false, student: false },
      { id: "students.selfView", label: "عرض ملفه: الإنجاز والدرجات والأداء (قراءة فقط)", admin: true, teacher: true, student: true },
      { id: "students.selfEditPersonal", label: "تعديل بياناته الشخصية فقط (هاتف، عنوان، مدينة…)", admin: false, teacher: false, student: true },
      { id: "teachers.manage", label: "إدارة المعلّمين (إضافة / تعديل / حذف)", admin: true, teacher: false, student: false },
      { id: "teachers.approve", label: "الموافقة على طلبات تسجيل المعلّمين", admin: true, teacher: false, student: false },
      { id: "teachers.viewCard", label: "عرض بطاقة معلّمه (بدون تعديل)", admin: true, teacher: true, student: true },
      { id: "users.changePassword", label: "تغيير كلمات مرور الطلاب والمعلّمين ولوحة الإدارة", admin: true, deputy: true, teacher: false, student: false },
      { id: "users.directory", label: "دليل كل الحسابات وكلمات المرور (عرض وتعديل بيانات الدخول)", admin: true, deputy: true, teacher: false, student: false },
      { id: "users.sessions", label: "عرض الجلسات الشغّالة وإخراج المستخدم (Kick out)", admin: true, deputy: true, teacher: false, student: false },
      { id: "profile.selfPhoto", label: "تغيير صورته الشخصية", admin: true, deputy: true, teacher: true, student: true },
    ],
  },
  {
    id: "academic",
    title: "التقييم والدرجات والمتابعة",
    items: [
      { id: "grades.all", label: "تعديل درجات وتقييمات كل الطلاب", admin: true, teacher: false, student: false },
      { id: "grades.assigned", label: "تعديل درجات وتقييمات طلابه فقط", admin: true, teacher: true, student: false },
      { id: "grades.viewOwn", label: "عرض درجاته وأدائه فقط (بدون تعديل)", admin: false, teacher: false, student: true },
      { id: "progress.editAssigned", label: "تسجيل إنجاز وواجبات واختبارات طلابه فقط", admin: true, teacher: true, student: false },
      { id: "tasks.submit", label: "إرسال حلول الواجبات", admin: false, teacher: false, student: true },
      { id: "tasks.review", label: "مراجعة واعتماد حلول واجبات طلابه", admin: true, teacher: true, student: false },
      { id: "certs.issue", label: "إصدار شهادات لطلابه / لكل الطلاب", admin: true, teacher: true, student: false },
      { id: "certs.viewOwn", label: "عرض / طباعة شهادته", admin: false, teacher: false, student: true },
      { id: "fees.manage", label: "إدارة المستحقات المالية", admin: true, teacher: false, student: false },
      { id: "fees.viewOwn", label: "عرض المستحقات الخاصة به", admin: true, teacher: false, student: true },
      { id: "reports.all", label: "تقارير شاملة للنظام", admin: true, teacher: false, student: false },
      { id: "reports.own", label: "تقارير طلابه فقط", admin: true, teacher: true, student: false },
    ],
  },
  {
    id: "schedule",
    title: "الجدول والحلقات واللقاءات",
    items: [
      { id: "schedule.manage", label: "إضافة / تعديل / حذف كل الحصص والمواعيد", admin: true, teacher: false, student: false },
      { id: "schedule.manageOwn", label: "إضافة / تعديل / حذف مواعيد حلقاته ودروسه فقط", admin: true, teacher: true, student: false },
      { id: "schedule.viewOwn", label: "عرض مواعيد حلقاته فقط", admin: true, teacher: true, student: false },
      { id: "schedule.view", label: "عرض الجدول والمواعيد", admin: true, teacher: true, student: true },
      { id: "live.manage", label: "إدارة الحلقات المباشرة / اللقاءات وروابطها", admin: true, teacher: false, student: false },
      { id: "live.join", label: "الدخول إلى روابط اللقاءات المتاحة", admin: true, teacher: true, student: true },
    ],
  },
  {
    id: "content",
    title: "محتوى الموقع",
    items: [
      { id: "content.home", label: "تحرير محتوى الصفحة الرئيسية", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.stats", label: "تحرير إحصائيات المقرأة (طلاب، تسميع، دول، خريطة)", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.reviews", label: "إدارة تقييمات الزوار (إخفاء / حذف)", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.management", label: "إدارة فريق المقرأة الظاهر للزوّار", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.blog", label: "المدوّنة والنشرات المكتوبة (إضافة / حذف)", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.media", label: "المركز الإعلامي: فيديو ومسموعيات وبودكاست", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.library", label: "المكتبة والكتب والمصادر", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.extras", label: "تأملات، نماذج حفاظ، سند، لوحة الشرف", admin: true, deputy: true, teacher: false, student: false },
      { id: "content.viewPublic", label: "عرض المحتوى العام في الموقع (للزوّار متاح دائمًا؛ لا يقيّد الصفحة الرئيسية)", admin: true, teacher: true, student: true },
    ],
  },
  {
    id: "system",
    title: "النظام والإعدادات",
    items: [
      { id: "system.settings", label: "إعدادات الموقع والنسخ الاحتياطي", admin: true, deputy: true, teacher: false, student: false },
      { id: "system.permissions", label: "عرض وتنظيم الصلاحيات", admin: true, teacher: false, student: false },
      { id: "system.manageDeputies", label: "إضافة / تعديل / حذف نواب المشرف العام", admin: true, deputy: false, teacher: false, student: false },
      { id: "system.subjects", label: "كتالوج المواد والدورات", admin: true, teacher: false, student: false },
      { id: "system.adminLogin", label: "الدخول إلى لوحة المشرف العام", admin: true, teacher: false, student: false },
    ],
  },
];

export function isStaffRole(role) {
  return role === "admin" || role === "deputy";
}

export function isPrimaryAdmin(me) {
  return !!(me && me.role === "admin");
}

export function normalizeRole(role) {
  return ROLE_IDS.includes(role) ? role : "student";
}

function emptyRoleFlags() {
  return { admin: false, deputy: false, teacher: false, student: false };
}

function flagsFromItem(item) {
  return {
    admin: !!item.admin,
    deputy: item.deputy !== undefined ? !!item.deputy : !!item.admin,
    teacher: !!item.teacher,
    student: !!item.student,
  };
}

export function notifyPermissionsUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-permissions-update"));
}

/** مصفوفة افتراضية: { permissionId: { admin, deputy, teacher, student } } */
export function buildDefaultMatrix() {
  const out = {};
  PERMISSION_GROUPS.forEach((g) => {
    g.items.forEach((item) => {
      out[item.id] = flagsFromItem(item);
    });
  });
  return out;
}

export function getPermissionMatrix() {
  const defaults = buildDefaultMatrix();
  const saved = Store.getPermissions ? Store.getPermissions() : null;
  if (!saved || typeof saved !== "object") {
    const locked = { ...defaults };
    Object.entries(LOCKED_CELLS).forEach(([id, lock]) => {
      locked[id] = { ...(locked[id] || emptyRoleFlags()), ...lock };
    });
    return locked;
  }
  const merged = { ...defaults };
  Object.keys(saved).forEach((id) => {
    if (!defaults[id]) return;
    const row = saved[id] || {};
    merged[id] = {
      admin: row.admin !== undefined ? !!row.admin : defaults[id].admin,
      deputy: row.deputy !== undefined ? !!row.deputy : defaults[id].deputy,
      teacher: row.teacher !== undefined ? !!row.teacher : defaults[id].teacher,
      student: row.student !== undefined ? !!row.student : defaults[id].student,
    };
  });
  Object.entries(LOCKED_CELLS).forEach(([id, lock]) => {
    merged[id] = { ...(merged[id] || emptyRoleFlags()), ...lock };
  });
  return merged;
}

function syncPermissionsRemote() {
  try {
    const matrix = Store.getPermissions ? Store.getPermissions() : null;
    const users = Store.getUserPermissions ? Store.getUserPermissions() : {};
    jsonStoreSet("permissions_matrix", matrix || {}).catch(() => {});
    jsonStoreSet("user_permissions", users || {}).catch(() => {});
  } catch (_) { /* ignore */ }
}

export async function loadRemotePermissions() {
  try {
    const matrix = await jsonStoreGet("permissions_matrix");
    if (matrix && typeof matrix === "object" && !Array.isArray(matrix)) {
      if (Store.savePermissions) Store.savePermissions(matrix);
    }
    const users = await jsonStoreGet("user_permissions");
    if (users && typeof users === "object" && !Array.isArray(users)) {
      if (Store.saveUserPermissions) Store.saveUserPermissions(users);
    }
    notifyPermissionsUpdate();
  } catch (_) { /* ignore */ }
}

export function savePermissionMatrix(matrix) {
  const next = { ...(matrix || {}) };
  Object.entries(LOCKED_CELLS).forEach(([id, lock]) => {
    next[id] = { ...(next[id] || emptyRoleFlags()), ...lock };
  });
  if (Store.savePermissions) Store.savePermissions(next);
  syncPermissionsRemote();
  notifyPermissionsUpdate();
  return getPermissionMatrix();
}

export function resetPermissionMatrix() {
  if (Store.resetPermissions) Store.resetPermissions();
  syncPermissionsRemote();
  notifyPermissionsUpdate();
  return getPermissionMatrix();
}

export function isCellLocked(permissionId, roleId) {
  const lock = LOCKED_CELLS[permissionId];
  return !!(lock && Object.prototype.hasOwnProperty.call(lock, roleId));
}

/** صلاحيات لا تُمنح عبر تخصيص فردي لغير الأدوار الإدارية المناسبة */
export function isUserPermissionForbidden(permissionId, roleId = "student") {
  if (permissionId === "system.manageDeputies") return roleId !== "admin";
  if (permissionId === "system.adminLogin") return !isStaffRole(roleId);
  if (permissionId === "system.permissions") return roleId !== "admin" && roleId !== "deputy";
  if (permissionId === "users.directory") return !isStaffRole(roleId);
  return false;
}

export function roleHas(roleId, permissionId) {
  const matrix = getPermissionMatrix();
  const row = matrix[permissionId];
  if (!row) return false;
  return !!row[roleId];
}

/** مفاتيح ممكنة لتخصيص صلاحيات شخص (المعرّف أولًا ثم البريد) */
export function permissionSubjectKeys(user) {
  if (!user) return [];
  const out = [];
  if (user.id) out.push(String(user.id).trim());
  if (user.userId) out.push(String(user.userId).trim());
  const email = String(user.email || "").trim().toLowerCase();
  if (email) out.push("email:" + email);
  return [...new Set(out.filter(Boolean))];
}

/**
 * مفاتيح الحفظ الفريدة فقط — لا نكتب على البريد إن وُجد id
 * حتى لا يتشارك شخصان نفس البريد نفس التخصيص بالخطأ.
 */
export function permissionSaveKeys(user) {
  if (!user) return [];
  const out = [];
  if (user.id) out.push(String(user.id).trim());
  if (user.userId && String(user.userId).trim() !== String(user.id || "").trim()) {
    out.push(String(user.userId).trim());
  }
  if (!out.length) {
    const email = String(user.email || "").trim().toLowerCase();
    if (email) out.push("email:" + email);
    else {
      const name = String(user.name || "").trim().toLowerCase();
      if (name) out.push("name:" + name);
    }
  }
  return [...new Set(out.filter(Boolean))];
}

export function permissionSubjectKey(user) {
  return permissionSubjectKeys(user)[0] || "";
}

/** مفتاح هدف فريد في لوحة الصلاحيات — id أولًا لتفادي تصادم البريد/الاسم */
export function personTargetValue(role, person) {
  if (!person) return "";
  const id = String(person.id || "").trim();
  if (id) return `user:${role}:id:${id}`;
  const email = String(person.email || "").trim().toLowerCase();
  if (email) return `user:${role}:email:${email}`;
  const name = String(person.name || "").trim().toLowerCase();
  if (name) return `user:${role}:name:${encodeURIComponent(name)}`;
  return "";
}

export function parsePermissionTarget(value) {
  if (!value) return { kind: "group", role: "teacher" };
  if (value.startsWith("group:")) {
    return { kind: "group", role: value.slice(6) };
  }
  if (value.startsWith("user:")) {
    const parts = value.split(":");
    if (parts.length < 4) return { kind: "group", role: "teacher" };
    const role = parts[1];
    const keyType = parts[2];
    const keyRest = parts.slice(3).join(":");
    return {
      kind: "user",
      role,
      keyType,
      subjectKey: keyType === "name" ? decodeURIComponent(keyRest) : keyRest,
      raw: value,
    };
  }
  return { kind: "group", role: "teacher" };
}

export function getAllUserOverrides() {
  return Store.getUserPermissions ? Store.getUserPermissions() : {};
}

export function getUserOverrides(subjectKey) {
  const key = String(subjectKey || "").trim();
  if (!key) return {};
  const all = getAllUserOverrides();
  const row = all[key];
  return row && typeof row === "object" ? { ...row } : {};
}

/** يجمع التخصيص من مفاتيح الحفظ الفريدة فقط */
export function getUserOverridesFor(userOrKey) {
  if (!userOrKey) return {};
  if (typeof userOrKey === "string") return getUserOverrides(userOrKey);
  for (const k of permissionSaveKeys(userOrKey)) {
    const o = getUserOverrides(k);
    if (Object.keys(o).length) return o;
  }
  return {};
}

export function saveUserOverrides(subjectKey, overrides) {
  const key = String(subjectKey || "").trim();
  if (!key) return {};
  const all = { ...getAllUserOverrides() };
  const cleaned = {};
  Object.entries(overrides || {}).forEach(([pid, val]) => {
    if (typeof val === "boolean") cleaned[pid] = val;
  });
  if (Object.keys(cleaned).length) all[key] = cleaned;
  else delete all[key];
  if (Store.saveUserPermissions) Store.saveUserPermissions(all);
  syncPermissionsRemote();
  notifyPermissionsUpdate();
  return getUserOverrides(key);
}

export function saveUserOverridesForPerson(person, overrides, roleId = "student") {
  const keys = permissionSaveKeys(person);
  if (!keys.length) return {};
  const all = { ...getAllUserOverrides() };
  const cleaned = {};
  Object.entries(overrides || {}).forEach(([pid, val]) => {
    if (isUserPermissionForbidden(pid, roleId)) return;
    if (typeof val === "boolean") cleaned[pid] = val;
  });
  keys.forEach((k) => {
    if (Object.keys(cleaned).length) all[k] = { ...cleaned };
    else delete all[k];
  });
  if (Store.saveUserPermissions) Store.saveUserPermissions(all);
  syncPermissionsRemote();
  notifyPermissionsUpdate();
  return cleaned;
}

export function clearUserOverrides(subjectKey) {
  const key = String(subjectKey || "").trim();
  if (!key) return;
  const all = { ...getAllUserOverrides() };
  delete all[key];
  if (Store.saveUserPermissions) Store.saveUserPermissions(all);
  syncPermissionsRemote();
  notifyPermissionsUpdate();
}

export function clearUserOverridesForPerson(person) {
  const keys = [...new Set([
    ...permissionSaveKeys(person),
    ...permissionSubjectKeys(person),
  ])];
  if (!keys.length) return;
  const all = { ...getAllUserOverrides() };
  keys.forEach((k) => { delete all[k]; });
  if (Store.saveUserPermissions) Store.saveUserPermissions(all);
  syncPermissionsRemote();
  notifyPermissionsUpdate();
}

export function resetAllUserOverrides() {
  if (Store.resetUserPermissions) Store.resetUserPermissions();
  syncPermissionsRemote();
  notifyPermissionsUpdate();
}

export function getEffectiveFlags(roleId, subjectKeyOrUser) {
  const matrix = getPermissionMatrix();
  const overrides = subjectKeyOrUser
    ? (typeof subjectKeyOrUser === "string"
      ? getUserOverrides(subjectKeyOrUser)
      : getUserOverridesFor(subjectKeyOrUser))
    : {};
  const out = {};
  Object.keys(matrix).forEach((pid) => {
    if (isUserPermissionForbidden(pid, roleId) && !Object.prototype.hasOwnProperty.call(overrides, pid)) {
      if (pid === "system.manageDeputies" && roleId !== "admin") {
        out[pid] = false;
        return;
      }
      if (pid === "system.adminLogin" && !isStaffRole(roleId)) {
        out[pid] = false;
        return;
      }
    }
    if (Object.prototype.hasOwnProperty.call(overrides, pid)) {
      out[pid] = !!overrides[pid];
      return;
    }
    out[pid] = !!(matrix[pid] && matrix[pid][roleId]);
  });
  return out;
}

export function userHasCustomOverrides(subjectKeyOrUser) {
  if (!subjectKeyOrUser) return false;
  if (typeof subjectKeyOrUser === "string") return Object.keys(getUserOverrides(subjectKeyOrUser)).length > 0;
  return Object.keys(getUserOverridesFor(subjectKeyOrUser)).length > 0;
}

/** فحص صلاحية للمستخدم الحالي (تخصيص فردي ثم دور) */
export function can(me, permissionId) {
  if (!me) return false;
  const role = normalizeRole(me.role);
  if (permissionId === "system.manageDeputies" && role !== "admin") return false;
  if (permissionId === "system.adminLogin" && !isStaffRole(role)) return false;
  for (const k of permissionSaveKeys(me)) {
    const overrides = getUserOverrides(k);
    if (Object.prototype.hasOwnProperty.call(overrides, permissionId)) {
      if (permissionId === "system.manageDeputies" && role !== "admin") return false;
      return !!overrides[permissionId];
    }
  }
  return roleHas(role, permissionId);
}

export const ROLE_SUMMARIES = {
  admin: [
    "وحده يُنشئ نواب المشرف العام ويحذف حساباتهم",
    "إدارة كل بيانات الموقع والطلاب والمعلّمين والمحتوى",
    "تغيير كلمات مرور الحسابات ولوحة الإدارة",
    "دليل شامل لكل المستخدمين وكلمات السر مع التعديل",
    "تعديل صلاحيات كل الجهات والأشخاص",
  ],
  deputy: [
    "صلاحيات مماثلة للمشرف العام حسب تفعيل المشرف",
    "يدخل لوحة الإدارة ويُدير التشغيل والمحتوى وإحصائيات المقرأة",
    "يعرض ويعدّل دليل حسابات الطلاب والمعلّمين وكلمات المرور",
    "لا يستطيع إضافة نواب آخرين أو حذف حسابات النواب",
  ],
  teacher: [
    "حسب ما يفعّله المشرف: عادةً طلابُه المعيّنون فقط",
    "عرض جدول حلقاته دون إدارة محتوى الموقع",
    "لا يدخل لوحة المشرف العام",
  ],
  student: [
    "حسب ما يفعّله المشرف: عادةً بياناته الشخصية فقط",
    "عرض درجاته وإنجازه للقراءة",
    "بدون تعديل ملفات المعلّمين أو المحتوى العام",
  ],
};

/** ربط لوحة الإدارة بصلاحية مطلوبة */
export const ADMIN_PANEL_PERMISSION = {
  permissions: "system.permissions",
  deputies: "system.manageDeputies",
  settings: "system.settings",
  students: "students.all",
  requests: "students.approve",
  teacherApprovals: "teachers.approve",
  supervisors: "teachers.manage",
  fees: "fees.manage",
  certs: "certs.issue",
  reports: "reports.all",
  schedule: "schedule.manage",
  circles: "schedule.manage",
  live: "live.manage",
  homecontent: "content.home",
  stats: "content.stats",
  reviews: "content.reviews",
  management: "content.management",
  blog: "content.blog",
  media: "content.media",
  library: "content.library",
  reflections: "content.extras",
  memorizers: "content.extras",
  isnad: "content.extras",
  honor: "content.extras",
  messages: "students.all",
  accounts: "users.directory",
  sessions: "users.sessions",
};
