import ReportsHub from "../reports/ReportsHub.jsx";
import Store from "../../lib/store.js";
import {
  buildRegistrationsReport,
  buildStudentsReport,
  buildProgressReport,
  buildGradesReport,
  buildTasksExamsReport,
  buildTeacherWorkloadReport,
  buildScheduleReport,
  buildCertificatesReport,
} from "../../lib/reports.js";

export default function AdminReportsPanel({
  requests, progress, tasks, exams, subjects, subjectGrades,
  schedule, live, supervisors, certificates, toast,
}) {
  const academyName = Store.getSettings().academyName || "أكاديمية و مقرأة الإسراء العالمية";

  const reports = [
    {
      id: "reg",
      icon: "📥",
      title: "تقرير الطلبات والتسجيل",
      description: "جميع طلبات التسجيل وحالاتها — للمتابعة اليومية.",
      build: () => buildRegistrationsReport(requests),
    },
    {
      id: "students",
      icon: "🎓",
      title: "تقرير الطلاب والتعيين",
      description: "قائمة الطلاب والبرامج والمعلّم المسؤول عن كل طالب.",
      build: () => buildStudentsReport(requests),
    },
    {
      id: "progress",
      icon: "📈",
      title: "تقرير إنجاز الحفظ",
      description: "نسب الإنجاز والأجزاء المنجزة لكل طالب.",
      build: () => buildProgressReport(requests, progress),
    },
    {
      id: "grades",
      icon: "📊",
      title: "تقرير الدرجات والدورات",
      description: "المعدّلات ودرجات المواد (التجويد، الدروس، …) لجميع الطلاب.",
      build: () => buildGradesReport(requests, subjects, subjectGrades),
    },
    {
      id: "tasks",
      icon: "📝",
      title: "تقرير الواجبات والاختبارات",
      description: "حالة الواجبات والاختبارات على مستوى المقرأة.",
      build: () => buildTasksExamsReport(requests, tasks, exams),
    },
    {
      id: "teachers",
      icon: "👨‍🏫",
      title: "تقرير المعلّمين والحمل",
      description: "عدد طلاب كل معلّم، حلقاته، والواجبات المعلّقة للمراجعة.",
      build: () => buildTeacherWorkloadReport(requests, supervisors, tasks, schedule),
    },
    {
      id: "schedule",
      icon: "🗓️",
      title: "تقرير الجدول والحلقات",
      description: "الجدول الأسبوعي الكامل ومواعيد الحلقات.",
      build: () => buildScheduleReport(schedule, live),
    },
    {
      id: "certs",
      icon: "📜",
      title: "تقرير الشهادات الصادرة",
      description: "سجل الشهادات الرسمية التي أُصدرت للطلاب.",
      build: () => buildCertificatesReport(certificates),
      requireData: false,
    },
  ];

  return (
    <ReportsHub
      title="التقارير الإدارية"
      lead="تقارير جاهزة بصيغة Excel وPDF والطباعة — تغطي التسجيل، الطلاب، الإنجاز، الدرجات، المعلّمين، والجدول."
      reports={reports}
      academyName={academyName}
      toast={toast}
    />
  );
}
