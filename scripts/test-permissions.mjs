/**
 * اختبار منطق الصلاحيات والبحث دون متصفح.
 * تشغيل: node scripts/test-permissions.mjs
 */
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => { mem.set(k, String(v)); },
  removeItem: (k) => { mem.delete(k); },
  clear: () => { mem.clear(); },
};
globalThis.window = {
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};

const {
  can,
  getEffectiveFlags,
  saveUserOverridesForPerson,
  clearUserOverridesForPerson,
  savePermissionMatrix,
  getPermissionMatrix,
  buildDefaultMatrix,
  resetPermissionMatrix,
  resetAllUserOverrides,
  personTargetValue,
  parsePermissionTarget,
} = await import("../src/lib/permissions.js");
const { purgeDemoPeopleOnce } = await import("../src/lib/seed.js");
const { default: Store } = await import("../src/lib/store.js");

function searchPeople(list, q) {
  const query = String(q || "").trim().toLowerCase();
  return list
    .filter((p) => {
      const name = String(p.name || "").toLowerCase();
      const email = String(p.email || "").toLowerCase();
      return name.includes(query) || email.includes(query);
    })
    .sort((a, b) => {
      const an = String(a.name || "").toLowerCase();
      const bn = String(b.name || "").toLowerCase();
      const as = an.startsWith(query) ? 0 : 1;
      const bs = bn.startsWith(query) ? 0 : 1;
      return as - bs || an.localeCompare(bn, "ar");
    });
}

function section(title) {
  console.log("\n✓ " + title);
}

mem.clear();
resetPermissionMatrix();
resetAllUserOverrides();

section("مفاتيح الهدف فريدة ولا تتصادم بالبريد المتشابه");
const a = { id: "r_fatima", name: "فاطمة العبيدي", email: "same@mail.com" };
const b = { id: "r_other", name: "أحمد الدسوقي", email: "same@mail.com" };
const c = { id: "sup_shadi", name: "shadi al sharif", email: "shadi@mail.com" };
const ta = personTargetValue("student", a);
const tb = personTargetValue("student", b);
const tc = personTargetValue("teacher", c);
assert.notEqual(ta, tb, "مفتاحان مختلفان لشخصين بنفس البريد");
assert.equal(ta, "user:student:id:r_fatima");
assert.equal(tc, "user:teacher:id:sup_shadi");
assert.deepEqual(parsePermissionTarget(ta), {
  kind: "user",
  role: "student",
  keyType: "id",
  subjectKey: "r_fatima",
  raw: ta,
});

section("البحث عن فاطم يُرجع فاطمة وليس shadi/أحمد");
const people = [a, b, c, { id: "r_fatima2", name: "فاطمة الزهراني", email: "fatima@mail.com" }];
const hits = searchPeople(people, "فاطم");
assert.ok(hits.length >= 1);
assert.ok(hits.every((p) => String(p.name).includes("فاطم")), "كل النتائج تحتوي فاطم");
assert.ok(!hits.some((p) => /shadi|أحمد/i.test(p.name)), "لا يظهر shadi أو أحمد");

section("اختيار هدف من البحث يطابق الاسم المحفوظ");
const chosen = hits[0];
const chosenTarget = personTargetValue("student", chosen);
assert.equal(parsePermissionTarget(chosenTarget).subjectKey, chosen.id);
assert.match(chosen.name, /فاطم/);

section("حفظ تخصيص شخص لا يؤثر على آخر");
const baseStudent = getEffectiveFlags("student", null);
const overrideVal = !baseStudent["profile.selfPhoto"];
saveUserOverridesForPerson(a, { "profile.selfPhoto": overrideVal }, "student");

assert.equal(can({ ...a, role: "student" }, "profile.selfPhoto"), overrideVal, "تطبيق على فاطمة");
assert.equal(
  can({ ...b, role: "student" }, "profile.selfPhoto"),
  !!baseStudent["profile.selfPhoto"],
  "أحمد لم يتأثر"
);
assert.equal(
  can({ ...c, role: "teacher" }, "profile.selfPhoto"),
  !!getEffectiveFlags("teacher", null)["profile.selfPhoto"],
  "المعلّم لم يتأثر"
);

section("حفظ مجموعة المعلّمين يغيّر الدور فقط");
const matrix = getPermissionMatrix();
const beforeTeacher = !!matrix["reports.own"].teacher;
const beforeStudent = !!matrix["reports.own"].student;
matrix["reports.own"] = { ...matrix["reports.own"], teacher: !beforeTeacher };
savePermissionMatrix(matrix);
const after = getPermissionMatrix();
assert.equal(!!after["reports.own"].teacher, !beforeTeacher);
assert.equal(!!after["reports.own"].student, beforeStudent, "صلاحية الطالب لم تتغير مع مجموعة المعلّمين");

section("تبديل هدفين ثم الحفظ لكل منهما بشكل مستقل");
const teacherBase = getEffectiveFlags("teacher", null);
const studentPhoto = !baseStudent["tasks.submit"];
const teacherReports = !teacherBase["reports.own"];
saveUserOverridesForPerson(a, { "tasks.submit": studentPhoto }, "student");
saveUserOverridesForPerson(c, { "reports.own": teacherReports }, "teacher");
assert.equal(can({ ...a, role: "student" }, "tasks.submit"), studentPhoto);
assert.equal(can({ ...c, role: "teacher" }, "reports.own"), teacherReports);
assert.equal(can({ ...b, role: "student" }, "tasks.submit"), !!baseStudent["tasks.submit"]);

section("مسح تخصيص فاطمة يعيدها للمجموعة");
clearUserOverridesForPerson(a);
assert.equal(
  can({ ...a, role: "student" }, "profile.selfPhoto"),
  !!getEffectiveFlags("student", null)["profile.selfPhoto"]
);

section("إعادة الافتراضي");
const defaults = buildDefaultMatrix();
savePermissionMatrix(defaults);
assert.equal(!!getPermissionMatrix()["reports.own"].teacher, !!defaults["reports.own"].teacher);

section("تنظيف البيانات الوهمية يبدأ بقوائم أشخاص فارغة");
localStorage.setItem(Store.KEYS.registrations, JSON.stringify([a, b]));
localStorage.setItem(Store.KEYS.supervisors, JSON.stringify([c]));
localStorage.removeItem("israa_people_fresh_start_v2");
assert.equal(purgeDemoPeopleOnce(), true);
assert.deepEqual(Store.getRegistrations(), []);
assert.deepEqual(Store.getSupervisors(), []);
assert.deepEqual(Store.getUserPermissions(), {});
assert.equal(purgeDemoPeopleOnce(), false, "التنظيف لا يتكرر بعد إضافة بيانات حقيقية");

console.log("\nكل اختبارات الصلاحيات نجحت.\n");
