/* حسابات وسلاسل بيانية لنسبة إنجاز الطلاب */

import Store from "./store.js";

export function sortProgressEntries(entries) {
  return [...(entries || [])].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
}

export function totalJuzFromEntries(entries) {
  return (entries || []).reduce((sum, p) => sum + (Number(p.juz) || 0), 0);
}

export function buildCumulativeSeries(entries) {
  const sorted = sortProgressEntries(entries);
  let cumulative = 0;
  return sorted.map((e) => {
    cumulative += Number(e.juz) || 0;
    cumulative = Math.min(Store.TOTAL_JUZ, cumulative);
    return {
      date: e.date,
      title: e.title,
      juz: Number(e.juz) || 0,
      cumulativeJuz: cumulative,
      percent: Math.min(100, Math.round((cumulative / Store.TOTAL_JUZ) * 100)),
    };
  });
}

export function buildStudentsProgressList(students, allProgress) {
  return (students || []).map((s) => {
    const entries = (allProgress || []).filter((p) => p.studentId === s.id);
    const totalJuz = totalJuzFromEntries(entries);
    return {
      id: s.id,
      name: s.name,
      program: s.program,
      entries,
      totalJuz,
      percent: Store.progressPercent(entries),
    };
  }).sort((a, b) => b.percent - a.percent || String(a.name).localeCompare(String(b.name), "ar"));
}

export function averagePercent(studentsProgressList) {
  if (!studentsProgressList.length) return 0;
  const sum = studentsProgressList.reduce((s, x) => s + x.percent, 0);
  return Math.round(sum / studentsProgressList.length);
}

function shortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

export { shortDate };
