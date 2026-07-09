/* ============================================================
   مقرأة الإسراء العالمية — بيانات تجريبية مترابطة (Demo seed)
   تملأ كل الشاشات ببيانات متّسقة: مشرفون، طلاب، جدول، حلقات
   مباشرة، إنجازات، واجبات، اختبارات، ورسائل — كلها مرتبطة ببعضها.
   ============================================================ */
import Store from "./store.js";

const iso = (daysAgo = 0, h = 12, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
const ymd = (daysFromNow = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};
const write = (key, val) => localStorage.setItem(key, JSON.stringify(val));

/* ---- المشرفون / المعلّمون ---- */
const SUP = {
  ahmad: "الشيخ أحمد الإسراء",
  sara: "الأستاذة سارة النور",
  mahmoud: "الشيخ محمود القدسي",
};

const SUPERVISORS = [
  { id: "sup_ahmad", name: SUP.ahmad, phone: "0501111111", gender: "male", role: "مدير القسم الرجالي" },
  { id: "sup_sara", name: SUP.sara, phone: "0502222222", gender: "female", role: "مديرة القسم النسائي" },
  { id: "sup_mahmoud", name: SUP.mahmoud, phone: "0503333333", gender: "male", role: "معلم تجويد" },
];

const MANAGEMENT = [
  { id: "m_1", name: SUP.ahmad, role: "المدير العام", phone: "0501111111" },
  { id: "m_2", name: SUP.mahmoud, role: "معلم تجويد", phone: "0503333333" },
  { id: "m_3", name: SUP.sara, role: "مديرة القسم النسائي", phone: "0502222222" },
  { id: "m_4", name: "أ. عبدالرحمن طه", role: "مسؤول التسجيل والتواصل", phone: "0504444444" },
];

/* ---- الطلاب (طلبات التسجيل) ---- */
const STUDENTS = [
  { id: "r_yusuf", date: iso(40), name: "يوسف الحربي", gender: "male", email: "yusuf@mail.com", phone: "0551000001", program: "حفظ القرآن الكريم", notes: "يرغب بإنهاء الحفظ خلال سنتين.", status: "contacted", supervisor: SUP.ahmad },
  { id: "r_maryam", date: iso(32), name: "مريم العتيبي", gender: "female", email: "maryam@mail.com", phone: "0551000002", program: "تصحيح التلاوة", notes: "مبتدئة.", status: "contacted", supervisor: SUP.sara },
  { id: "r_abdullah", date: iso(120), name: "عبدالله القحطاني", gender: "male", email: "abdullah@mail.com", phone: "0551000003", program: "الإجازة بالسند", notes: "أتمّ الحفظ ويريد الإجازة.", status: "done", supervisor: SUP.mahmoud },
  { id: "r_fatima", date: iso(18), name: "فاطمة الزهراني", gender: "female", email: "fatima@mail.com", phone: "0551000004", program: "برنامج الأطفال", notes: "ابنتها عمرها 8 سنوات.", status: "contacted", supervisor: SUP.sara },
  { id: "r_khaled", date: iso(7), name: "خالد الدوسري", gender: "male", email: "khaled@mail.com", phone: "0551000005", program: "القراءات العشر", notes: "طالب متقدّم.", status: "new", supervisor: SUP.mahmoud },
  { id: "r_noura", date: iso(3), name: "نورة السبيعي", gender: "female", email: "noura@mail.com", phone: "0551000006", program: "دورات النساء", notes: "", status: "new", supervisor: "" },
];

/* ---- الجدول الأسبوعي (المعلّم = اسم المشرف) ---- */
const SCHEDULE = [
  { id: "sc_1", day: "السبت", time: "16:00", type: "recite", title: "حلقة الحفظ (أ)", teacher: SUP.ahmad, program: "حفظ القرآن الكريم", gender: "male" },
  { id: "sc_2", day: "السبت", time: "18:00", type: "lesson", title: "درس التجويد", teacher: SUP.sara, program: "تصحيح التلاوة", gender: "" },
  { id: "sc_3", day: "الأحد", time: "17:00", type: "recite", title: "حلقة الأطفال", teacher: SUP.sara, program: "برنامج الأطفال", gender: "" },
  { id: "sc_4", day: "الإثنين", time: "19:00", type: "lesson", title: "درس القراءات العشر", teacher: SUP.mahmoud, program: "القراءات العشر", gender: "male" },
  { id: "sc_5", day: "الثلاثاء", time: "16:30", type: "recite", title: "حلقة الحفظ (ب)", teacher: SUP.ahmad, program: "حفظ القرآن الكريم", gender: "male" },
  { id: "sc_6", day: "الأربعاء", time: "20:00", type: "memorize", title: "مجلس مراجعة الإجازة", teacher: SUP.mahmoud, program: "الإجازة بالسند", gender: "male" },
  { id: "sc_7", day: "الخميس", time: "17:30", type: "recite", title: "حلقة النساء", teacher: SUP.sara, program: "دورات النساء", gender: "female" },
  { id: "sc_8", day: "الخميس", time: "19:30", type: "exam", title: "اختبار شهري — الحفظ", teacher: SUP.ahmad, program: "حفظ القرآن الكريم", gender: "male" },
];

/* ---- الحلقات المباشرة ---- */
const LIVE = [
  { id: "live_1", title: "حلقة الحفظ (أ)", topic: "تسميع الجزء التاسع", teacher: SUP.ahmad, link: "https://zoom.us/j/1112223334", time: "السبت · 16:00", gender: "male" },
  { id: "live_2", title: "درس التجويد", topic: "أحكام النون الساكنة والتنوين", teacher: SUP.sara, link: "https://wa.me/966502222222", time: "السبت · 18:00", gender: "female" },
  { id: "live_3", title: "درس القراءات العشر", topic: "الفروش — سورة البقرة", teacher: SUP.mahmoud, link: "", time: "الإثنين · 19:00", gender: "male" },
];

/* ---- الإنجازات (studentId = معرّف الطالب) ---- */
const PROGRESS = [
  { id: "pg_1", studentId: "r_yusuf", date: iso(35), title: "تسميع الجزء 1", juz: 1, note: "إتقان ممتاز.", supervisor: SUP.ahmad },
  { id: "pg_2", studentId: "r_yusuf", date: iso(21), title: "تسميع الأجزاء 2-3", juz: 2, note: "أخطاء يسيرة في المتشابهات.", supervisor: SUP.ahmad },
  { id: "pg_3", studentId: "r_yusuf", date: iso(7), title: "تسميع الأجزاء 4-6", juz: 3, note: "تحسّن واضح.", supervisor: SUP.ahmad },
  { id: "pg_4", studentId: "r_maryam", date: iso(20), title: "تصحيح سورة الفاتحة وقصار السور", juz: 0.5, note: "تحتاج لتثبيت المخارج.", supervisor: SUP.sara },
  { id: "pg_5", studentId: "r_abdullah", date: iso(90), title: "ختمة كاملة بالإتقان", juz: 30, note: "جاهز للإجازة.", supervisor: SUP.mahmoud },
  { id: "pg_6", studentId: "r_fatima", date: iso(10), title: "حفظ جزء عمّ (نصفه)", juz: 0.5, note: "متحمّسة ومتفاعلة.", supervisor: SUP.sara },
];

/* ---- الواجبات (بعضها مُرسل/منجز) ---- */
const TASKS = [
  { id: "tk_1", studentId: "r_yusuf", title: "مراجعة الأجزاء 1-3", due: ymd(2), done: false, note: "قبل حلقة السبت.", submission: "", submittedAt: "" },
  { id: "tk_2", studentId: "r_yusuf", title: "تسجيل تلاوة الجزء 4", due: ymd(-1), done: false, note: "", submission: "أرسلت التسجيل عبر التطبيق، راجعت أحكام المدود.", submittedAt: iso(1, 10, 30) },
  { id: "tk_3", studentId: "r_yusuf", title: "حفظ صفحة جديدة", due: ymd(-5), done: true, note: "تم بحمد الله.", submission: "أتممت الحفظ والمراجعة.", submittedAt: iso(5, 9, 0) },
  { id: "tk_4", studentId: "r_maryam", title: "تطبيق مخارج حروف الحلق", due: ymd(3), done: false, note: "", submission: "", submittedAt: "" },
  { id: "tk_5", studentId: "r_abdullah", title: "إعداد سند الرواية", due: ymd(1), done: false, note: "للمراجعة النهائية.", submission: "جهّزت السند ووثّقت السلسلة.", submittedAt: iso(0, 14, 0) },
  { id: "tk_6", studentId: "r_fatima", title: "حفظ سورة الناس والفلق", due: ymd(2), done: false, note: "", submission: "", submittedAt: "" },
];

/* ---- الاختبارات ---- */
const EXAMS = [
  { id: "ex_1", studentId: "r_yusuf", title: "اختبار الأجزاء 1-3", date: ymd(-6), score: 92, max: 100, note: "ممتاز." },
  { id: "ex_2", studentId: "r_yusuf", title: "اختبار التجويد", date: ymd(-20), score: 85, max: 100, note: "جيد جدًا." },
  { id: "ex_3", studentId: "r_abdullah", title: "اختبار الإجازة التمهيدي", date: ymd(-15), score: 98, max: 100, note: "متقن." },
  { id: "ex_4", studentId: "r_maryam", title: "اختبار المستوى", date: ymd(-10), score: 70, max: 100, note: "بداية موفّقة." },
];

const FEES = [
  { id: "fee_1", studentId: "r_yusuf", title: "رسوم الفصل الأول", amount: 500, dueDate: ymd(14), status: "pending", note: "يُسدّد قبل بداية الحلقة", createdAt: iso(10) },
  { id: "fee_2", studentId: "r_yusuf", title: "اشتراك المنصة الشهري", amount: 150, dueDate: ymd(-5), status: "paid", note: "", createdAt: iso(35) },
  { id: "fee_3", studentId: "r_maryam", title: "رسوم برنامج التلاوة", amount: 400, dueDate: ymd(7), status: "pending", note: "", createdAt: iso(5) },
];

/* ---- درجات المواد وإنجاز الدورات ---- */
const SUBJECT_GRADES = [
  { id: "sg_1", studentId: "r_yusuf", subjectId: "tajweed", score: 88, completion: 75, note: "إتقان جيد لأحكام النون.", updatedBy: SUP.ahmad, date: iso(5) },
  { id: "sg_2", studentId: "r_yusuf", subjectId: "memorization", score: 92, completion: 20, note: "", updatedBy: SUP.ahmad, date: iso(5) },
  { id: "sg_3", studentId: "r_yusuf", subjectId: "lessons", score: 85, completion: 60, note: "حضور منتظم.", updatedBy: SUP.ahmad, date: iso(5) },
  { id: "sg_4", studentId: "r_maryam", subjectId: "tajweed", score: 72, completion: 40, note: "تحتاج تثبيت المخارج.", updatedBy: SUP.sara, date: iso(8) },
  { id: "sg_5", studentId: "r_maryam", subjectId: "recitation", score: 78, completion: 35, note: "", updatedBy: SUP.sara, date: iso(8) },
  { id: "sg_6", studentId: "r_abdullah", subjectId: "memorization", score: 98, completion: 100, note: "ختمة كاملة.", updatedBy: SUP.mahmoud, date: iso(30) },
  { id: "sg_7", studentId: "r_abdullah", subjectId: "tajweed", score: 95, completion: 90, note: "", updatedBy: SUP.mahmoud, date: iso(30) },
  { id: "sg_8", studentId: "r_fatima", subjectId: "memorization", score: 80, completion: 15, note: "متحمسة.", updatedBy: SUP.sara, date: iso(4) },
];

/* ---- الرسائل (طالب <-> مشرف) ---- */
const MESSAGES = [
  { id: "ms_1", studentId: "r_yusuf", from: "student", text: "السلام عليكم شيخ، هل أبدأ بمراجعة الجزء الرابع قبل الحلقة؟", date: iso(2, 11, 0) },
  { id: "ms_2", studentId: "r_yusuf", from: "supervisor", text: "وعليكم السلام، نعم راجع 1-3 جيدًا وابدأ الرابع، وأحسنت في تسميعك الأخير.", date: iso(2, 12, 30) },
  { id: "ms_3", studentId: "r_yusuf", from: "student", text: "جزاك الله خيرًا، سأرسل التسجيل اليوم.", date: iso(1, 9, 15) },
  { id: "ms_4", studentId: "r_maryam", from: "student", text: "أستاذة، أجد صعوبة في حرف الضاد.", date: iso(3, 18, 0) },
];

export function seedDemo() {
  write(Store.KEYS.supervisors, SUPERVISORS);
  write(Store.KEYS.management, MANAGEMENT);
  write(Store.KEYS.registrations, STUDENTS);
  write(Store.KEYS.schedule, SCHEDULE);
  write(Store.KEYS.live, LIVE);
  write(Store.KEYS.progress, PROGRESS);
  write(Store.KEYS.tasks, TASKS);
  write(Store.KEYS.exams, EXAMS);
  write(Store.KEYS.subjectGrades, SUBJECT_GRADES);
  write(Store.KEYS.fees, FEES);
  write(Store.KEYS.messages, MESSAGES);
}

export function clearDemo() {
  [
    Store.KEYS.supervisors, Store.KEYS.management, Store.KEYS.registrations,
    Store.KEYS.schedule, Store.KEYS.live, Store.KEYS.progress,
    Store.KEYS.tasks, Store.KEYS.exams, Store.KEYS.subjectGrades, Store.KEYS.fees, Store.KEYS.messages,
    Store.KEYS.avatars, Store.KEYS.me,
  ].forEach((k) => localStorage.removeItem(k));
}

// بيانات الدخول التجريبية (للعرض في لوحة الإدارة).
export const DEMO_LOGINS = {
  students: STUDENTS.map((s) => ({ name: s.name, email: s.email, phone: s.phone, program: s.program })),
  teachers: SUPERVISORS.map((s) => ({ name: s.name, phone: s.phone })),
};

/* ============================================================
   تعبئة بيانات تجريبية لمعلّم/مشرف بعينه (إضافية وغير متلفة لغيره)
   تُستخدم من صفحة المعلّم لملء حلقاته وطلابه فورًا.
   ============================================================ */
const FIRST_NAMES = ["سعد", "ليان", "ريّان", "جنى", "تميم", "روان", "زياد", "ميار"];
const FAMILIES = ["الشهري", "المطيري", "الغامدي", "الأحمدي", "العنزي", "البلوي"];
const PROGRAMS3 = ["حفظ القرآن الكريم", "تصحيح التلاوة", "الإجازة بالسند"];

function mergeReplace(key, prefix, items) {
  let existing = [];
  try { existing = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { existing = []; }
  if (!Array.isArray(existing)) existing = [];
  const kept = existing.filter((x) => !String(x.id || "").startsWith(prefix));
  write(key, kept.concat(items));
}

export function seedForTeacher(teacher) {
  const tid = (teacher && teacher.id) || "supX";
  const tname = (teacher && teacher.name) || "المعلّم";
  const tgender = (teacher && teacher.gender) || "male";
  const prefix = "dt_" + tid + "_";
  // رقم أساس فريد للطالب من معرّف المعلّم.
  let base = 0;
  for (let i = 0; i < tid.length; i++) base = (base + tid.charCodeAt(i) * (i + 7)) % 900000;

  const students = [0, 1, 2].map((i) => ({
    id: prefix + "stu" + i,
    date: iso(30 - i * 7),
    name: FIRST_NAMES[(base + i) % FIRST_NAMES.length] + " " + FAMILIES[(base + i) % FAMILIES.length],
    gender: tgender,
    email: prefix.replace(/[^a-z0-9]/gi, "") + "s" + i + "@mail.com",
    phone: "05" + String(50000000 + ((base + i * 131) % 9000000)),
    program: PROGRAMS3[i % PROGRAMS3.length],
    notes: "",
    status: i === 0 ? "contacted" : i === 1 ? "new" : "done",
    supervisor: tname,
  }));

  const schedule = [
    { id: prefix + "sc0", day: "السبت", time: "16:00", type: "recite", title: "حلقة الحفظ مع " + tname.split(/\s+/).slice(-1)[0], teacher: tname, program: "حفظ القرآن الكريم", gender: tgender },
    { id: prefix + "sc1", day: "الثلاثاء", time: "18:30", type: "lesson", title: "درس التجويد", teacher: tname, program: "تصحيح التلاوة", gender: tgender },
    { id: prefix + "sc2", day: "الخميس", time: "19:30", type: "memorize", title: "مجلس المراجعة", teacher: tname, program: "الإجازة بالسند", gender: tgender },
  ];

  const live = [
    { id: prefix + "live0", title: "حلقة الحفظ", topic: "تسميع الجزء الثالث", teacher: tname, link: "https://zoom.us/j/9990001112", time: "السبت · 16:00", gender: tgender },
  ];

  const s0 = students[0].id, s1 = students[1].id, s2 = students[2].id;
  const progress = [
    { id: prefix + "pg0", studentId: s0, date: iso(21), title: "تسميع الجزء 1", juz: 1, note: "ممتاز.", supervisor: tname },
    { id: prefix + "pg1", studentId: s0, date: iso(7), title: "تسميع الأجزاء 2-4", juz: 3, note: "تقدّم جيد.", supervisor: tname },
    { id: prefix + "pg2", studentId: s2, date: iso(40), title: "ختمة بالإتقان", juz: 30, note: "جاهز للإجازة.", supervisor: tname },
  ];
  const tasks = [
    { id: prefix + "tk0", studentId: s0, title: "مراجعة الأجزاء 1-3", due: ymd(2), done: false, note: "", submission: "", submittedAt: "" },
    { id: prefix + "tk1", studentId: s0, title: "تسجيل تلاوة الجزء 4", due: ymd(-1), done: false, note: "", submission: "أرسلت التسجيل، ركّزت على المدود.", submittedAt: iso(1, 10, 0) },
    { id: prefix + "tk2", studentId: s1, title: "تطبيق مخارج الحروف", due: ymd(3), done: false, note: "", submission: "", submittedAt: "" },
  ];
  const exams = [
    { id: prefix + "ex0", studentId: s0, title: "اختبار الأجزاء 1-3", date: ymd(-5), score: 90, max: 100, note: "ممتاز." },
    { id: prefix + "ex1", studentId: s2, title: "اختبار الإجازة التمهيدي", date: ymd(-12), score: 97, max: 100, note: "متقن." },
  ];
  const messages = [
    { id: prefix + "ms0", studentId: s0, from: "student", text: "السلام عليكم، هل أبدأ بالجزء الرابع؟", date: iso(2, 11, 0) },
    { id: prefix + "ms1", studentId: s0, from: "supervisor", text: "وعليكم السلام، نعم وأحسنت في تسميعك.", date: iso(2, 12, 0) },
  ];

  mergeReplace(Store.KEYS.registrations, prefix, students);
  mergeReplace(Store.KEYS.schedule, prefix, schedule);
  mergeReplace(Store.KEYS.live, prefix, live);
  mergeReplace(Store.KEYS.progress, prefix, progress);
  mergeReplace(Store.KEYS.tasks, prefix, tasks);
  mergeReplace(Store.KEYS.exams, prefix, exams);
  mergeReplace(Store.KEYS.messages, prefix, messages);

  // تأكّد أن المعلّم موجود في قائمة المشرفين.
  try {
    const sups = JSON.parse(localStorage.getItem(Store.KEYS.supervisors) || "[]");
    if (Array.isArray(sups) && !sups.some((x) => x.id === tid)) {
      sups.push({ id: tid, name: tname, phone: (teacher && teacher.phone) || "", gender: tgender });
      write(Store.KEYS.supervisors, sups);
    }
  } catch (e) { /* ignore */ }

  return students.length;
}
