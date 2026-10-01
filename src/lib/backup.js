/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — نسخ احتياطي / استرجاع لكل البيانات
   يحفظ كل بيانات المقرأة في ملف JSON يمكن استرجاعه لاحقًا أو
   نقله إلى جهاز آخر — فلا تضيع البيانات عند حذف البرنامج.
   ============================================================ */
import Store from "./store.js";

// المفاتيح التي تُحفظ في النسخة الاحتياطية (نستثني جلسة الدخول me).
const BACKUP_KEYS = [
  Store.KEYS.settings, Store.KEYS.schedule, Store.KEYS.registrations,
  Store.KEYS.management, Store.KEYS.supervisors, Store.KEYS.live,
  Store.KEYS.progress, Store.KEYS.tasks, Store.KEYS.exams, Store.KEYS.muhaffizScores,
  Store.KEYS.messages, Store.KEYS.honors, Store.KEYS.blog, Store.KEYS.media, Store.KEYS.library,
  Store.KEYS.quranReflections, Store.KEYS.memorizerSamples, Store.KEYS.isnadReadings,
  Store.KEYS.subjects, Store.KEYS.subjectGrades, Store.KEYS.fees, Store.KEYS.homeContent, Store.KEYS.certificates,
  Store.KEYS.avatars, Store.KEYS.visitors, Store.KEYS.theme, Store.KEYS.permissions,
  Store.KEYS.userPermissions, Store.KEYS.deputies, Store.KEYS.academyStats, Store.KEYS.reviews,
];

export function exportData() {
  const data = {};
  BACKUP_KEYS.forEach((k) => {
    const raw = localStorage.getItem(k);
    if (raw != null) data[k] = raw;
  });
  const payload = {
    app: "al-israa-academy",
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "نسخة-الإسراء-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function importData(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("no file"));
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const data = parsed && parsed.data ? parsed.data : parsed;
        if (!data || typeof data !== "object") throw new Error("bad format");
        let count = 0;
        Object.keys(data).forEach((k) => {
          if (BACKUP_KEYS.includes(k) && typeof data[k] === "string") {
            localStorage.setItem(k, data[k]);
            count++;
          }
        });
        resolve(count);
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(new Error("read error"));
    reader.readAsText(file);
  });
}
