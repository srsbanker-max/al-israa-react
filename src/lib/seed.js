/* ============================================================
   بداية نظيفة: لا توجد بيانات طلاب أو معلّمين تجريبية.
   ============================================================ */
import Store from "./store.js";

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) { /* ignore */ }
};

/** أُبقي للتوافق مع أي استدعاء قديم، لكنه لا ينشئ بيانات وهمية. */
export function seedDemo() {
  return 0;
}

/** أُبقي للتوافق؛ تعبئة بيانات معلّم تجريبية معطّلة. */
export function seedForTeacher() {
  return 0;
}

export const DEMO_LOGINS = {
  students: [],
  teachers: [],
};

/** حذف بيانات الأشخاص والسجلات والمحتوى المرتبط بهم فقط. */
export function clearDemo() {
  const listKeys = [
    Store.KEYS.supervisors,
    Store.KEYS.management,
    Store.KEYS.registrations,
    Store.KEYS.schedule,
    Store.KEYS.live,
    Store.KEYS.progress,
    Store.KEYS.tasks,
    Store.KEYS.exams,
    Store.KEYS.muhaffizScores,
    Store.KEYS.subjectGrades,
    Store.KEYS.fees,
    Store.KEYS.messages,
    Store.KEYS.certificates,
    Store.KEYS.honors,
    Store.KEYS.memorizerSamples,
    Store.KEYS.blog,
    Store.KEYS.media,
  ];
  listKeys.forEach((key) => write(key, []));
  write(Store.KEYS.userPermissions, {});
  write(Store.KEYS.avatars, {});
  try { sessionStorage.removeItem(Store.KEYS.me); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(Store.KEYS.me); } catch (e) { /* ignore */ }
}

/**
 * تنظيف لمرة واحدة عند فتح النسخة الجديدة.
 * لا يمسح الطلاب/المعلّمين — بياناتهم مصدرها قاعدة البيانات.
 */
export function purgeDemoPeopleOnce() {
  const marker = "israa_people_fresh_start_v2";
  if (localStorage.getItem(marker) === "done") return false;
  localStorage.setItem(marker, "done");
  return false;
}
