/* ============================================================
   تقارير المقرأة — تجميع البيانات + طباعة + CSV
   ============================================================ */
import Store from "./store.js";
import { buildStudentsProgressList, totalJuzFromEntries } from "./progressStats.js";
import { buildStudentSubjectRows, averageSubjectScore, subjectLabel } from "./subjects.js";

const REG_STATUS = { new: "جديد", contacted: "تم التواصل", done: "مكتمل" };
const GENDER = { male: "ذكر", female: "أنثى" };

export function fmtReportDate(d = new Date()) {
  try {
    return new Date(d).toLocaleDateString("ar-EG", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  } catch {
    return String(d);
  }
}

export function fmtShortDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("ar-EG", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

export function downloadCsv(filename, headers, rows) {
  const csv = "\uFEFF" + [headers, ...rows]
    .map((row) => row.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function printReport({ title, subtitle, academyName, stats = [], headers = [], rows = [], footer = "" }) {
  const statHtml = stats.length
    ? `<div class="rpt-stats">${stats.map((s) => `<div class="rpt-stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}</div>`
    : "";
  const tableHtml = headers.length
    ? `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${
      rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")
    }</tbody></table>`
    : `<p class="rpt-empty">لا توجد بيانات في هذا التقرير.</p>`;

  const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&display=swap');
*{box-sizing:border-box}body{font-family:'Tajawal',sans-serif;margin:0;padding:28px;color:#1a1a1a;background:#fff}
.rpt-head{border-bottom:3px solid #c9a648;padding-bottom:16px;margin-bottom:20px}
.rpt-head h1{margin:0 0 6px;font-size:1.45rem;color:#2a2410}
.rpt-head p{margin:0;color:#555;font-size:.92rem}
.rpt-meta{margin:0 0 18px;color:#666;font-size:.85rem}
.rpt-stats{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:22px}
.rpt-stat{border:1px solid #ddd;border-radius:10px;padding:12px 16px;min-width:110px;background:#faf8f2}
.rpt-stat b{display:block;font-size:1.35rem;color:#9a7b2f}
.rpt-stat span{font-size:.82rem;color:#666}
table{width:100%;border-collapse:collapse;font-size:.88rem}
th,td{border:1px solid #ddd;padding:8px 10px;text-align:right}
th{background:#f5f0e4;color:#2a2410}
tr:nth-child(even) td{background:#fafafa}
.rpt-empty{color:#888;text-align:center;padding:24px}
.rpt-foot{margin-top:24px;padding-top:12px;border-top:1px solid #eee;font-size:.8rem;color:#888}
.noprint{position:fixed;top:16px;left:16px;z-index:9}
.noprint button{background:#c9a648;color:#2a2410;border:0;padding:10px 18px;border-radius:10px;font-family:inherit;font-weight:700;cursor:pointer;margin-left:8px}
@media print{.noprint{display:none}body{padding:12px}}
</style></head><body>
<div class="noprint"><button onclick="window.print()">🖨 طباعة / PDF</button><button onclick="window.close()">إغلاق</button></div>
<div class="rpt-head"><h1>${esc(title)}</h1><p>${esc(academyName || "مقرأة الإسراء العالمية")}</p></div>
<p class="rpt-meta">${esc(subtitle || "")} · ${esc(fmtReportDate())}</p>
${statHtml}${tableHtml}
<div class="rpt-foot">${esc(footer || "تقرير صادر من نظام مقرأة الإسراء — للاستخدام الإداري")}</div>
</body></html>`;

  const w = window.open("", "_blank", "width=1100,height=800");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  w.focus();
  setTimeout(() => { try { w.print(); } catch { /* ignore */ } }, 500);
  return true;
}

function studentName(students, id) {
  const s = students.find((x) => x.id === id);
  return s ? s.name : id || "—";
}

/* ---- Admin report builders ---- */

export function buildRegistrationsReport(requests) {
  const counts = { new: 0, contacted: 0, done: 0 };
  requests.forEach((r) => { if (counts[r.status] != null) counts[r.status]++; });
  return {
    stats: [
      { label: "إجمالي الطلبات", value: requests.length },
      { label: "جديدة", value: counts.new },
      { label: "تم التواصل", value: counts.contacted },
      { label: "مكتملة", value: counts.done },
    ],
    headers: ["التاريخ", "الاسم", "الجنس", "البرنامج", "المعلّم", "الحالة", "الهاتف"],
    rows: requests.map((r) => [
      fmtShortDate(r.date), r.name, GENDER[r.gender] || "—", r.program || "—",
      r.supervisor || "—", REG_STATUS[r.status] || r.status, r.phone || "—",
    ]),
    filename: "تقرير-الطلبات",
  };
}

export function buildStudentsReport(requests) {
  const unassigned = requests.filter((r) => !(r.supervisor || "").trim()).length;
  return {
    stats: [
      { label: "عدد الطلاب", value: requests.length },
      { label: "بدون معلّم", value: unassigned },
      { label: "معيّنون", value: requests.length - unassigned },
    ],
    headers: ["الاسم", "البرنامج", "المعلّم المسؤول", "الجنس", "الحالة", "البريد", "الهاتف"],
    rows: requests.map((r) => [
      r.name, r.program || "—", r.supervisor || "—", GENDER[r.gender] || "—",
      REG_STATUS[r.status] || r.status, r.email || "—", r.phone || "—",
    ]),
    filename: "تقرير-الطلاب",
  };
}

export function buildProgressReport(students, progress) {
  const list = buildStudentsProgressList(students, progress);
  const avg = list.length ? Math.round(list.reduce((s, x) => s + x.percent, 0) / list.length) : 0;
  return {
    stats: [
      { label: "عدد الطلاب", value: students.length },
      { label: "متوسط الإنجاز", value: avg + "%" },
      { label: "إنجازات مسجّلة", value: progress.length },
    ],
    headers: ["الطالب", "البرنامج", "المعلّم", "نسبة الحفظ", "الأجزاء", "آخر إنجاز"],
    rows: list.map((s) => {
      const st = students.find((x) => x.id === s.id);
      const last = s.entries.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
      return [
        s.name, st?.program || "—", st?.supervisor || "—",
        s.percent + "%", totalJuzFromEntries(s.entries), last?.title || "—",
      ];
    }),
    filename: "تقرير-الإنجاز",
  };
}

export function buildGradesReport(students, subjects, grades) {
  const rows = students.map((s) => {
    const subRows = buildStudentSubjectRows(subjects, grades, s.id);
    const avg = averageSubjectScore(subRows);
    const cols = subRows.filter((r) => r.score != null).map((r) => `${subjectLabel(r.subject)}: ${r.score}`);
    return [s.name, s.program || "—", s.supervisor || "—", avg != null ? avg + "%" : "—", cols.join(" · ") || "—"];
  });
  const withAvg = rows.filter((r) => r[3] !== "—").length;
  return {
    stats: [
      { label: "عدد الطلاب", value: students.length },
      { label: "لديهم معدّل", value: withAvg },
      { label: "عدد المواد", value: subjects.length },
    ],
    headers: ["الطالب", "البرنامج", "المعلّم", "المعدّل /100", "تفاصيل المواد"],
    rows,
    filename: "تقرير-الدرجات",
  };
}

export function buildTasksExamsReport(students, tasks, exams) {
  const pending = tasks.filter((t) => t.submission && !t.done).length;
  const open = tasks.filter((t) => !t.done).length;
  return {
    stats: [
      { label: "واجبات مفتوحة", value: open },
      { label: "بانتظار المراجعة", value: pending },
      { label: "اختبارات مسجّلة", value: exams.length },
    ],
    headers: ["النوع", "الطالب", "العنوان", "التاريخ/الموعد", "الحالة/الدرجة"],
    rows: [
      ...tasks.map((t) => [
        "واجب", studentName(students, t.studentId), t.title, fmtShortDate(t.due),
        t.done ? "منجز" : t.submission ? "بانتظار المراجعة" : "قيد التنفيذ",
      ]),
      ...exams.map((x) => [
        "اختبار", studentName(students, x.studentId), x.title, fmtShortDate(x.date),
        x.score != null ? `${x.score} / ${x.max || 100}` : "—",
      ]),
    ],
    filename: "تقرير-الواجبات-والاختبارات",
  };
}

export function buildTeacherWorkloadReport(requests, supervisors, tasks, schedule) {
  const pendingByTeacher = {};
  tasks.filter((t) => t.submission && !t.done).forEach((t) => {
    const st = requests.find((r) => r.id === t.studentId);
    const sup = (st?.supervisor || "—").trim() || "—";
    pendingByTeacher[sup] = (pendingByTeacher[sup] || 0) + 1;
  });
  const rows = supervisors.map((sup) => {
    const name = sup.name;
    const count = requests.filter((r) => (r.supervisor || "").trim() === name).length;
    const sessions = schedule.filter((e) => (e.teacher || "").trim() === name).length;
    return [name, sup.role || "—", count, sessions, pendingByTeacher[name] || 0];
  });
  const unassigned = requests.filter((r) => !(r.supervisor || "").trim()).length;
  if (unassigned) rows.push(["— غير معيّن —", "—", unassigned, 0, 0]);
  return {
    stats: [
      { label: "المعلّمون", value: supervisors.length },
      { label: "إجمالي الطلاب", value: requests.length },
      { label: "حلول معلّقة", value: tasks.filter((t) => t.submission && !t.done).length },
    ],
    headers: ["المعلّم", "الدور", "عدد الطلاب", "حلقات بالجدول", "واجبات للمراجعة"],
    rows,
    filename: "تقرير-المعلّمين",
  };
}

export function buildScheduleReport(schedule, live) {
  return {
    stats: [
      { label: "مواعيد الجدول", value: schedule.length },
      { label: "حلقات مباشرة", value: live.length },
    ],
    headers: ["اليوم", "الوقت", "النوع", "العنوان", "المعلّم", "البرنامج"],
    rows: schedule.map((e) => [
      e.day, e.time, e.type || "—", e.title, e.teacher || "—", e.program || "—",
    ]),
    filename: "تقرير-الجدول",
  };
}

export function buildCertificatesReport(certificates) {
  return {
    stats: [{ label: "شهادات صادرة", value: certificates.length }],
    headers: ["الطالب", "التاريخ", "الدرجة", "المعلّم", "البرنامج"],
    rows: certificates.map((c) => [
      c.name || c.studentName || "—", fmtShortDate(c.issuedAt), c.grade || c.percent || "—",
      c.supervisor || "—", c.program || "—",
    ]),
    filename: "تقرير-الشهادات",
  };
}

/* ---- Teacher report builders (scoped students) ---- */

export function buildTeacherRosterReport(students, progress, teacherName) {
  const list = buildStudentsProgressList(students, progress);
  return {
    stats: [
      { label: "طلاب حلقتي", value: students.length },
      { label: "المعلّم", value: teacherName },
    ],
    headers: ["الطالب", "البرنامج", "نسبة الحفظ", "الأجزاء", "الهاتف"],
    rows: list.map((s) => {
      const st = students.find((x) => x.id === s.id);
      return [s.name, st?.program || "—", s.percent + "%", totalJuzFromEntries(s.entries), st?.phone || "—"];
    }),
    filename: "تقرير-طلابي",
    subtitle: "كشف طلاب الحلقة — " + teacherName,
  };
}

export function buildTeacherSubmissionsReport(students, tasks, teacherName) {
  const ids = new Set(students.map((s) => s.id));
  const mine = tasks.filter((t) => ids.has(t.studentId));
  const pending = mine.filter((t) => t.submission && !t.done);
  return {
    stats: [
      { label: "بانتظار المراجعة", value: pending.length },
      { label: "واجبات مفتوحة", value: mine.filter((t) => !t.done).length },
    ],
    headers: ["الطالب", "الواجب", "موعد التسليم", "تاريخ الإرسال", "الحالة"],
    rows: mine.map((t) => [
      studentName(students, t.studentId), t.title, fmtShortDate(t.due),
      fmtShortDate(t.submittedAt), t.done ? "منجز" : t.submission ? "بانتظار المراجعة" : "لم يُسلّم",
    ]),
    filename: "تقرير-الواجبات",
    subtitle: "متابعة الواجبات — " + teacherName,
  };
}

export function buildTeacherGradesReport(students, subjects, grades, teacherName) {
  const data = buildGradesReport(students, subjects, grades);
  return { ...data, subtitle: "درجات ودورات طلابي — " + teacherName, filename: "تقرير-درجات-طلابي" };
}

export function buildTeacherScheduleReport(schedule, teacherName) {
  const mine = schedule.filter((e) => (e.teacher || "").trim() === teacherName);
  return {
    stats: [{ label: "حلقات أسبوعية", value: mine.length }],
    headers: ["اليوم", "الوقت", "النوع", "العنوان", "البرنامج"],
    rows: mine.map((e) => [e.day, e.time, e.type || "—", e.title, e.program || "—"]),
    filename: "تقرير-جدول-حلقاتي",
    subtitle: "جدول حلقاتي — " + teacherName,
  };
}

export function buildStudentFileReport(student, progress, tasks, exams, subjects, grades) {
  if (!student) return { stats: [], headers: [], rows: [], filename: "تقرير-طالب" };
  const myP = progress.filter((p) => p.studentId === student.id);
  const myT = tasks.filter((t) => t.studentId === student.id);
  const myX = exams.filter((x) => x.studentId === student.id);
  const subRows = buildStudentSubjectRows(subjects, grades, student.id);
  const avg = averageSubjectScore(subRows);
  const pct = Store.progressPercent(myP);

  const rows = [
    ["—", "البيانات", "—", "—"],
    ["البرنامج", student.program || "—", "المعلّم", student.supervisor || "—"],
    ["نسبة الحفظ", pct + "%", "المعدّل /100", avg != null ? avg + "%" : "—"],
    ["—", "الإنجازات", "—", "—"],
    ...myP.map((p) => [fmtShortDate(p.date), p.title, String(p.juz || "—"), p.note || "—"]),
    ["—", "الواجبات", "—", "—"],
    ...myT.map((t) => [t.title, fmtShortDate(t.due), t.done ? "منجز" : "مفتوح", t.submission ? "مُرسَل" : "—"]),
    ["—", "الاختبارات", "—", "—"],
    ...myX.map((x) => [x.title, fmtShortDate(x.date), `${x.score ?? "—"}/${x.max || 100}`, x.note || "—"]),
    ["—", "الدرجات والدورات", "—", "—"],
    ...subRows.map((r) => [
      subjectLabel(r.subject), r.score != null ? r.score + "/100" : "—",
      r.completion != null ? r.completion + "%" : "—", r.note || "—",
    ]),
  ];

  return {
    stats: [
      { label: "الطالب", value: student.name },
      { label: "إنجاز الحفظ", value: pct + "%" },
      { label: "المعدّل", value: avg != null ? avg + "%" : "—" },
    ],
    headers: ["البند / التاريخ", "التفاصيل", "قيمة", "ملاحظة"],
    rows,
    filename: "تقرير-" + (student.name || "طالب").replace(/\s+/g, "-"),
    subtitle: "الملف الشامل للطالب — " + student.name,
  };
}
