import { useState } from "react";
import ReportsHub from "../reports/ReportsHub.jsx";
import Store from "../../lib/store.js";
import {
  buildTeacherRosterReport,
  buildTeacherSubmissionsReport,
  buildTeacherGradesReport,
  buildTeacherScheduleReport,
  buildStudentFileReport,
  buildProgressReport,
  buildTasksExamsReport,
  printReport,
  downloadExcel,
} from "../../lib/reports.js";

export default function TeacherReportsPanel({
  students, progress, tasks, exams, subjects, subjectGrades, schedule,
  teacherName, toast,
}) {
  const [selStudent, setSelStudent] = useState(students[0]?.id || "");
  const academyName = Store.getSettings().academyName || "أكاديمية و مقرأة الإسراء العالمية";
  const student = students.find((s) => s.id === selStudent) || null;

  const reports = [
    {
      id: "roster",
      icon: "🎓",
      title: "كشف طلاب حلقتي",
      description: "أسماء الطلاب المعيّنين لك مع نسب الحفظ والتواصل.",
      build: () => buildTeacherRosterReport(students, progress, teacherName),
    },
    {
      id: "progress",
      icon: "📈",
      title: "تقرير إنجاز الطلاب",
      description: "تفصيل إنجاز الحفظ لكل طالب في حلقتك.",
      build: () => {
        const d = buildProgressReport(students, progress);
        return { ...d, subtitle: "إنجاز طلابي — " + teacherName, filename: "تقرير-إنجاز-طلابي" };
      },
    },
    {
      id: "grades",
      icon: "📊",
      title: "تقرير الدرجات والدورات",
      description: "درجات المواد ونسب إنجاز الدورات لطلابك.",
      build: () => buildTeacherGradesReport(students, subjects, subjectGrades, teacherName),
    },
    {
      id: "submissions",
      icon: "📩",
      title: "تقرير الواجبات",
      description: "متابعة تسليم الواجبات وحلول بانتظار مراجعتك.",
      build: () => buildTeacherSubmissionsReport(students, tasks, teacherName),
    },
    {
      id: "exams",
      icon: "🎯",
      title: "تقرير الاختبارات",
      description: "نتائج اختبارات طلاب حلقتك.",
      build: () => {
        const ids = new Set(students.map((s) => s.id));
        const mine = exams.filter((x) => ids.has(x.studentId));
        const d = buildTasksExamsReport(students, [], mine);
        return { ...d, subtitle: "اختبارات طلابي — " + teacherName, filename: "تقرير-اختبارات" };
      },
    },
    {
      id: "schedule",
      icon: "🗓️",
      title: "تقرير جدول حلقاتي",
      description: "مواعيد حلقاتك ودروسك الأسبوعية.",
      build: () => buildTeacherScheduleReport(schedule, teacherName),
    },
  ];

  function studentFileData() {
    if (!student) return null;
    return buildStudentFileReport(student, progress, tasks, exams, subjects, subjectGrades);
  }

  function printStudentFile() {
    const data = studentFileData();
    if (!data) { toast("اختر طالبًا"); return; }
    const ok = printReport({
      title: "الملف الشامل — " + student.name,
      subtitle: data.subtitle,
      academyName,
      stats: data.stats,
      headers: data.headers,
      rows: data.rows,
      footer: "تقرير صادر من لوحة المعلّم — " + teacherName,
    });
    if (!ok) toast("يرجى السماح بالنوافذ المنبثقة");
  }

  function excelStudentFile() {
    const data = studentFileData();
    if (!data) { toast("اختر طالبًا"); return; }
    const date = new Date().toISOString().slice(0, 10);
    downloadExcel(
      (data.filename || "ملف-طالب") + "-" + date,
      data.headers,
      data.rows,
      student.name || "طالب"
    );
    toast("تم تنزيل ملف Excel");
  }

  const extra = students.length ? (
    <div className="admin-card report-student-pick">
      <h2>تقرير طالب واحد (ملف شامل)</h2>
      <p className="muted">تقرير مفصّل يجمع الإنجاز والواجبات والاختبارات والدرجات — للاجتماعات أو أولياء الأمور.</p>
      <div className="admin-form" style={{ alignItems: "flex-end" }}>
        <div className="field" style={{ minWidth: 260, margin: 0 }}>
          <label htmlFor="rptStu">الطالب</label>
          <select id="rptStu" value={selStudent} onChange={(e) => setSelStudent(e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.program}</option>)}
          </select>
        </div>
        <button type="button" className="btn btn--gold btn--sm" onClick={excelStudentFile}>Excel</button>
        <button type="button" className="btn btn--gold-outline btn--sm" onClick={printStudentFile}>طباعة / PDF</button>
      </div>
    </div>
  ) : (
    <div className="admin-card"><p className="schedule__empty">لا يوجد طلاب معيّنون لك بعد — ستظهر التقارير عند تعيين طلاب.</p></div>
  );

  return (
    <ReportsHub
      title="تقارير المعلّم"
      lead="تقارير مخصّصة لدورك: متابعة طلابك، الواجبات، الدرجات، والجدول — Excel وPDF والطباعة."
      reports={reports}
      academyName={academyName}
      toast={toast}
      extra={extra}
    />
  );
}
