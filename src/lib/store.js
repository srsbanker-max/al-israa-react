/* ============================================================
   مقرأة الإسراء العالمية — shared local data layer (ES module)
   Stores settings, schedule, registrations, management, profile
   and theme in the browser (localStorage).
   ============================================================ */

import { DEFAULT_MEDIA } from "./media.js";
import { DEFAULT_LIBRARY, notifyLibraryUpdate } from "./library.js";
import { DEFAULT_SUBJECTS, notifySubjectsUpdate, notifySubjectGradesUpdate } from "./subjects.js";
import { notifyFeesUpdate } from "./fees.js";
import { DEFAULT_HOME_CONTENT, mergeHomeContent, migrateHomeFromSettings, notifyHomeUpdate } from "./homeContent.js";

const KEYS = {
  theme: "israa_theme",
  settings: "israa_settings",
  schedule: "israa_schedule",
  registrations: "israa_registrations",
  management: "israa_management",
  supervisors: "israa_supervisors",
  live: "israa_live",
  progress: "israa_progress",
  tasks: "israa_tasks",
  exams: "israa_exams",
  messages: "israa_messages",
  honors: "israa_honors",
  blog: "israa_blog",
  media: "israa_media",
  library: "israa_library",
  subjects: "israa_subjects",
  subjectGrades: "israa_subject_grades",
  fees: "israa_fees",
  homeContent: "israa_home_content",
  certificates: "israa_certificates",
  avatars: "israa_avatars",
  visitors: "israa_visitors",
  me: "israa_me",
};

// كل القرآن = 30 جزءًا، تُحسب نسبة الإنجاز على أساسها.
const TOTAL_JUZ = 30;

const DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const PROGRAMS = ["تصحيح التلاوة", "حفظ القرآن الكريم", "الإجازة بالسند", "برنامج الأطفال", "القراءات العشر", "دورات النساء"];
const TYPES = { recite: "تسميع", lesson: "درس", exam: "اختبار", memorize: "حفظ" };

const DEFAULT_SETTINGS = {
  academyName: "مقرأة الإسراء العالمية",
  tagline: "منارةٌ عالميةٌ لتعليم القرآن الكريم وتجويده وحفظه",
  mgmtEyebrow: "القائمون عليها",
  mgmtTitle: "إدارة المقرأة",
  mgmtSubtitle: "فريق الإدارة القائم على سير العمل وجودة التعليم في مقرأة الإسراء العالمية.",
  aboutWordTitle: "كلمة إدارة المقرأة",
  aboutWordText: "نرحّب بكم في مقرأة الإسراء العالمية، ونسأل الله أن يجعلها منارةً لخدمة كتابه الكريم وأهله، وأن يبارك في معلّميها وطلابها.",
  email: "info@al-israa.academy",
  phone: "+966 5x xxx xxxx",
  location: "حلقاتٌ مباشرةٌ عبر الإنترنت — حول العالم",
  whatsapp: "",
  facebook: "",
  youtube: "",
  instagram: "",
  twitter: "",
  liveLink: "",
  liveLabel: "انضم للحلقة المباشرة",
  liveNote: "اضغط للانضمام إلى الحلقة عبر زووم أو واتساب",
  liveTitle: "حلقة تلاوة وتجويد",
  liveTopic: "أحكام النون الساكنة والتنوين",
  liveTeacher: "الشيخ أحمد الإسراء",
  registrationOpen: true,
  defaultTheme: "light",
  visitorCountBase: 0,
  chatbotEnabled: true,
  chatbotConfigured: false,
  openaiModel: "gpt-4o-mini",
  chatbotContextSyncedAt: "",
  adminPassword: "israa2026",
  googleScriptUrl: "",
  googleToken: "israa2026",
  // ===== قالب الشهادة الرسمية (قابل للتعديل من الإعدادات) =====
  certAcademySub: "لتعليم وتحفيظ القرآن الكريم",
  certTitle: "",
  certLeadSuffix: "بتقديرٍ واعتزازٍ بأن الأخ/ت:",
  certAchievementLabel: "قد أتمَّ وسردَ الجزء:",
  certGradeLabel: "بتقديرٍ:",
  certBodyText: "وذلك بعد اجتياز التسميع والإتقان المقرر في المقرأة.\nوإننا إذ نمنحه/ها هذه الشهادة، فإننا نوصيه/ها بتقوى الله تعالى، وتعاهد القرآن الكريم حفظًا ومراجعةً وعملًا.",
  certSignLabel: "المعلّم/ة:",
  certSealLabel: "الختم:",
};

const DEFAULT_SCHEDULE = [
  { id: "s1", day: "السبت", time: "16:00", type: "recite", title: "تسميع حلقة الحفظ (أ)", teacher: "الشيخ أحمد الإسراء", program: "حفظ القرآن الكريم" },
  { id: "s2", day: "السبت", time: "18:00", type: "lesson", title: "درس التجويد", teacher: "الشيخ محمود القدسي", program: "تصحيح التلاوة" },
  { id: "s3", day: "الأحد", time: "17:00", type: "recite", title: "تسميع حلقة الأطفال", teacher: "الأستاذة سارة النور", program: "برنامج الأطفال" },
  { id: "s4", day: "الإثنين", time: "19:00", type: "lesson", title: "درس القراءات العشر", teacher: "الشيخ عبدالرحمن طه", program: "القراءات العشر" },
  { id: "s5", day: "الثلاثاء", time: "16:30", type: "recite", title: "تسميع حلقة الحفظ (ب)", teacher: "الشيخ أحمد الإسراء", program: "حفظ القرآن الكريم" },
  { id: "s6", day: "الأربعاء", time: "20:00", type: "lesson", title: "درس تصحيح التلاوة", teacher: "الشيخ محمود القدسي", program: "تصحيح التلاوة" },
  { id: "s7", day: "الخميس", time: "17:30", type: "recite", title: "تسميع حلقة النساء", teacher: "الأستاذة سارة النور", program: "دورات النساء" },
];

const DEFAULT_MANAGEMENT = [
  { id: "m1", name: "الشيخ أحمد الإسراء", role: "المدير العام", phone: "" },
  { id: "m2", name: "الشيخ محمود القدسي", role: "معلم تجويد", phone: "" },
  { id: "m3", name: "الأستاذة سارة النور", role: "مديرة القسم النسائي", phone: "" },
  { id: "m4", name: "أ. عبدالرحمن طه", role: "مسؤول التسجيل والتواصل", phone: "" },
];

// المدوّنة: مقالات يضيفها مدير المقرأة أو المشرفون وتُنشر على صفحة المدوّنة.
const DEFAULT_BLOG = [
  { id: "b1", cat: "تدبّر", title: "كيف تعيش مع آية؟", author: "إدارة المقرأة", date: "1447/12/05هـ", image: "", body: "تدبّر القرآن رحلةٌ يوميةٌ تبدأ بآيةٍ واحدةٍ تقف عندها وتتأمّل معانيها. في هذا المقال خطواتٌ عمليةٌ لتحويل التلاوة إلى أثرٍ في القلب والسلوك: اختر آيةً، اقرأ تفسيرها المختصر، ثم اسأل نفسك كيف أطبّقها اليوم." },
  { id: "b2", cat: "حفظ", title: "خمس عادات تثبّت الحفظ", author: "إدارة المقرأة", date: "1447/11/22هـ", image: "", body: "الحفظ المتين ثمرةُ عاداتٍ بسيطةٍ مستمرة: المراجعة اليومية، والتسميع لغيرك، وربط المتشابهات، والاستماع المتكرر لقارئٍ متقن، وتقسيم الورد إلى مقاطع صغيرة. داوم عليها تنعم بحفظٍ راسخٍ لا ينفلت." },
  { id: "b3", cat: "تجويد", title: "أخطاءٌ شائعةٌ في التلاوة", author: "إدارة المقرأة", date: "1447/11/03هـ", image: "", body: "من أكثر الأخطاء انتشارًا: عدم إتمام الحركات، والتعجّل في المدود، وإهمال الغنّة. تعرّف على هذه الأخطاء وكيفية تصحيحها بالتدريب المنتظم مع معلّمٍ متقن." },
  { id: "b4", cat: "تربية", title: "تحبيب القرآن لأطفالك", author: "إدارة المقرأة", date: "1447/10/18هـ", image: "", body: "اجعل القرآن جزءًا محبّبًا من حياة أبنائك اليومية عبر القدوة، والتشجيع بالهدايا، والقصص القرآنية، وربط الآيات بمواقف الحياة. البيئة المحبّبة أساسُ النشأة على القرآن." },
];

// لوحة الشرف: شهادات شكر وتقدير يعبّئها مدير المقرأة وتُنشر على صفحة لوحة الشرف.
const DEFAULT_HONORS = [
  {
    id: "h1", name: "مريم محمد الحسن", gender: "female", title: "",
    body: "وذلك لتفوّقها واجتهادها في حفظ القرآن الكريم وإتمامها سورة البقرة حفظًا وإتقانًا، سائلين المولى عزّ وجلّ أن يجعلها ووالديها من أهل القرآن.",
    teacher: "الأستاذة يسرا عادل علي", date: "", image: "", program: "حفظ القرآن الكريم",
  },
  {
    id: "h2", name: "شادي الشريف", gender: "male", title: "",
    body: "وذلك لإتمامه حفظ القرآن الكريم كاملًا مع الإجازة بالسند المتّصل، نسأل الله أن ينفع به وأن يجعله من حملة كتابه العاملين به.",
    teacher: "الشيخ أحمد الإسراء", date: "", image: "", program: "حفظ القرآن الكريم",
  },
];

// أدوار المعلّمين/المعلّمات — يختارها مدير المقرأة عند إضافة معلّم.
const TEACHER_ROLES = {
  male: [
    "مدير القسم الرجالي",
    "مسؤول قسم التحفيظ",
    "محفظ",
    "معلم تجويد",
    "معلم عقيدة",
  ],
  female: [
    "مديرة القسم النسائي",
    "مسؤولة قسم التحفيظ",
    "محفظة",
    "معلمة تجويد",
    "معلمة عقيدة",
  ],
};

const DEFAULT_SUPERVISORS = [
  { id: "sup1", name: "الشيخ أحمد الإسراء", phone: "", gender: "male", role: "مدير القسم الرجالي" },
  { id: "sup2", name: "الشيخ محمود القدسي", phone: "", gender: "male", role: "معلم تجويد" },
  { id: "sup3", name: "الأستاذة سارة النور", phone: "", gender: "female", role: "مديرة القسم النسائي" },
  { id: "sup4", name: "الشيخ عبدالرحمن طه", phone: "", gender: "male", role: "محفظ" },
];

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function write(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
}

const Store = {
  KEYS,
  DAYS,
  PROGRAMS,
  TYPES,
  TEACHER_ROLES,

  getTeacherRoles(gender) {
    return TEACHER_ROLES[gender === "female" ? "female" : "male"];
  },

  /* ---- current visitor's registered program ---- */
  getMe() { return read(KEYS.me, null); },
  setMe(obj) { write(KEYS.me, obj); },
  clearMe() { localStorage.removeItem(KEYS.me); },

  /* ---- settings ---- */
  getSettings() {
    return Object.assign({}, DEFAULT_SETTINGS, read(KEYS.settings, {}));
  },
  saveSettings(obj) {
    write(KEYS.settings, Object.assign({}, this.getSettings(), obj));
    return this.getSettings();
  },
  resetSettings() { localStorage.removeItem(KEYS.settings); },

  /* ---- home page content (محتوى الصفحة الرئيسية) ---- */
  getHomeContent() {
    const saved = read(KEYS.homeContent, null);
    if (saved && typeof saved === "object") return mergeHomeContent(saved);
    return migrateHomeFromSettings(this.getSettings(), null);
  },
  saveHomeContent(data) {
    write(KEYS.homeContent, data);
    const h = data || {};
    this.saveSettings({
      academyName: (h.hero?.titleAr || "").trim(),
      tagline: (h.hero?.subtitleAr || "").trim(),
      aboutWordTitle: (h.word?.titleAr || "").trim(),
      aboutWordText: (h.word?.textAr || "").trim(),
      mgmtEyebrow: (h.management?.eyebrowAr || "").trim(),
      mgmtTitle: (h.management?.titleAr || "").trim(),
      mgmtSubtitle: (h.management?.subtitleAr || "").trim(),
    });
    notifyHomeUpdate();
    return this.getHomeContent();
  },
  resetHomeContent() { localStorage.removeItem(KEYS.homeContent); notifyHomeUpdate(); },

  /* ---- schedule ---- */
  getSchedule() {
    const s = read(KEYS.schedule, null);
    return Array.isArray(s) ? s : DEFAULT_SCHEDULE.slice();
  },
  getDefaultSchedule() { return DEFAULT_SCHEDULE.slice(); },
  saveSchedule(arr) { write(KEYS.schedule, arr); },
  addSchedule(entry) {
    const arr = this.getSchedule();
    entry.id = entry.id || ("s" + Date.now());
    arr.push(entry);
    this.saveSchedule(arr);
    this.syncLiveFromSchedule(entry);
    return arr;
  },
  removeSchedule(id) {
    const arr = this.getSchedule().filter((e) => e.id !== id);
    this.saveSchedule(arr);
    this.removeLiveByScheduleId(id);
    return arr;
  },
  resetSchedule() { localStorage.removeItem(KEYS.schedule); },

  /* ---- management team ---- */
  getManagement() {
    const m = read(KEYS.management, null);
    return Array.isArray(m) ? m : DEFAULT_MANAGEMENT.slice();
  },
  getDefaultManagement() { return DEFAULT_MANAGEMENT.slice(); },
  saveManagement(arr) { write(KEYS.management, arr); },
  addManagement(entry) {
    const arr = this.getManagement();
    entry.id = "m" + Date.now();
    arr.push(entry);
    this.saveManagement(arr);
    return arr;
  },
  removeManagement(id) {
    const arr = this.getManagement().filter((e) => e.id !== id);
    this.saveManagement(arr);
    return arr;
  },
  resetManagement() { localStorage.removeItem(KEYS.management); },

  /* ---- supervisors (manager-defined list) ---- */
  getSupervisors() {
    const s = read(KEYS.supervisors, null);
    return Array.isArray(s) ? s : DEFAULT_SUPERVISORS.slice();
  },
  getDefaultSupervisors() { return DEFAULT_SUPERVISORS.slice(); },
  saveSupervisors(arr) { write(KEYS.supervisors, arr); },
  addSupervisor(entry) {
    const arr = this.getSupervisors();
    entry.id = "sup" + Date.now();
    arr.push(entry);
    this.saveSupervisors(arr);
    return arr;
  },
  removeSupervisor(id) {
    const arr = this.getSupervisors().filter((e) => e.id !== id);
    this.saveSupervisors(arr);
    return arr;
  },
  updateSupervisor(id, patch) {
    const arr = this.getSupervisors().map((s) => (s.id === id ? Object.assign({}, s, patch) : s));
    this.saveSupervisors(arr);
    return arr;
  },
  resetSupervisors() { localStorage.removeItem(KEYS.supervisors); },

  /* ---- honor board certificates (شهادات شكر وتقدير) ---- */
  getHonors() {
    const h = read(KEYS.honors, null);
    return Array.isArray(h) ? h : DEFAULT_HONORS.slice();
  },
  getDefaultHonors() { return DEFAULT_HONORS.slice(); },
  saveHonors(arr) { write(KEYS.honors, arr); },
  addHonor(entry) {
    const arr = this.getHonors();
    entry.id = entry.id || ("h" + Date.now());
    arr.unshift(entry);
    this.saveHonors(arr);
    return arr;
  },
  updateHonor(id, patch) {
    const arr = this.getHonors().map((h) => (h.id === id ? Object.assign(h, patch) : h));
    this.saveHonors(arr);
    return arr;
  },
  removeHonor(id) {
    const arr = this.getHonors().filter((h) => h.id !== id);
    this.saveHonors(arr);
    return arr;
  },
  resetHonors() { localStorage.removeItem(KEYS.honors); },

  /* ---- blog / articles (مدير المقرأة + المشرفون) ---- */
  getBlog() {
    const b = read(KEYS.blog, null);
    return Array.isArray(b) ? b : DEFAULT_BLOG.slice();
  },
  getDefaultBlog() { return DEFAULT_BLOG.slice(); },
  saveBlog(arr) { write(KEYS.blog, arr); },
  addBlog(entry) {
    const arr = this.getBlog();
    entry.id = entry.id || ("b" + Date.now());
    arr.unshift(entry);
    this.saveBlog(arr);
    return arr;
  },
  updateBlog(id, patch) {
    const arr = this.getBlog().map((b) => (b.id === id ? Object.assign(b, patch) : b));
    this.saveBlog(arr);
    return arr;
  },
  removeBlog(id) {
    const arr = this.getBlog().filter((b) => b.id !== id);
    this.saveBlog(arr);
    return arr;
  },
  resetBlog() { localStorage.removeItem(KEYS.blog); },

  /* ---- media center (المركز الإعلامي) ---- */
  getMedia() {
    const m = read(KEYS.media, null);
    return Array.isArray(m) ? m : DEFAULT_MEDIA.slice();
  },
  getDefaultMedia() { return DEFAULT_MEDIA.slice(); },
  saveMedia(arr) { write(KEYS.media, arr); },
  addMedia(entry) {
    const arr = this.getMedia();
    entry.id = entry.id || ("med" + Date.now());
    arr.unshift(entry);
    this.saveMedia(arr);
    return arr;
  },
  updateMedia(id, patch) {
    const arr = this.getMedia().map((m) => (m.id === id ? Object.assign({}, m, patch) : m));
    this.saveMedia(arr);
    return arr;
  },
  removeMedia(id) {
    const arr = this.getMedia().filter((m) => m.id !== id);
    this.saveMedia(arr);
    return arr;
  },
  resetMedia() { localStorage.removeItem(KEYS.media); },

  /* ---- library (المكتبة) ---- */
  getLibrary() {
    const m = read(KEYS.library, null);
    return Array.isArray(m) ? m : DEFAULT_LIBRARY.slice();
  },
  getDefaultLibrary() { return DEFAULT_LIBRARY.slice(); },
  saveLibrary(arr) { write(KEYS.library, arr); notifyLibraryUpdate(); },
  addLibrary(entry) {
    const arr = this.getLibrary();
    entry.id = entry.id || ("lib" + Date.now());
    arr.unshift(entry);
    this.saveLibrary(arr);
    return arr;
  },
  updateLibrary(id, patch) {
    const arr = this.getLibrary().map((m) => (m.id === id ? Object.assign({}, m, patch) : m));
    this.saveLibrary(arr);
    return arr;
  },
  removeLibrary(id) {
    const arr = this.getLibrary().filter((m) => m.id !== id);
    this.saveLibrary(arr);
    return arr;
  },
  resetLibrary() { localStorage.removeItem(KEYS.library); notifyLibraryUpdate(); },

  /* ---- issued certificates (الشهادات الرسمية الصادرة) ---- */
  getCertificates() {
    const c = read(KEYS.certificates, null);
    return Array.isArray(c) ? c : [];
  },
  saveCertificates(arr) { write(KEYS.certificates, arr); },
  addCertificate(entry) {
    const arr = this.getCertificates();
    entry.id = entry.id || ("cert" + Date.now());
    entry.issuedAt = entry.issuedAt || new Date().toISOString();
    arr.unshift(entry);
    this.saveCertificates(arr);
    return arr;
  },
  updateCertificate(id, patch) {
    const arr = this.getCertificates().map((c) => (c.id === id ? Object.assign(c, patch) : c));
    this.saveCertificates(arr);
    return arr;
  },
  removeCertificate(id) {
    const arr = this.getCertificates().filter((c) => c.id !== id);
    this.saveCertificates(arr);
    return arr;
  },
  resetCertificates() { localStorage.removeItem(KEYS.certificates); },

  /* ---- live sessions (shown as cards in «التعلّم عن بُعد») ---- */
  getLiveSessions() { return read(KEYS.live, []); },
  saveLiveSessions(arr) { write(KEYS.live, arr); },
  addLiveSession(entry) {
    const arr = this.getLiveSessions();
    entry.id = entry.id || ("live" + Date.now());
    arr.push(entry);
    this.saveLiveSessions(arr);
    return arr;
  },
  updateLiveSession(id, patch) {
    const arr = this.getLiveSessions().map((e) => (e.id === id ? Object.assign(e, patch) : e));
    this.saveLiveSessions(arr);
    return arr;
  },
  removeLiveSession(id) {
    const arr = this.getLiveSessions().filter((e) => e.id !== id);
    this.saveLiveSessions(arr);
    return arr;
  },
  resetLiveSessions() { localStorage.removeItem(KEYS.live); },

  /** عند إضافة/تعديل موعد في الجدول → بطاقة لقاء في «التعلّم عن بُعد» */
  syncLiveFromSchedule(entry) {
    if (!entry || !entry.id) return;
    const arr = this.getLiveSessions();
    const idx = arr.findIndex((l) => l.scheduleId === entry.id);
    const timeStr = entry.time ? ((entry.day || "") + " · " + entry.time) : (entry.day || "");
    const liveEntry = {
      scheduleId: entry.id,
      title: entry.title || "",
      topic: (this.TYPES && this.TYPES[entry.type]) || entry.type || "",
      teacher: entry.teacher || "",
      time: timeStr,
      gender: entry.gender || "",
    };
    if (idx >= 0) {
      liveEntry.id = arr[idx].id;
      liveEntry.link = arr[idx].link || "";
      arr[idx] = Object.assign({}, arr[idx], liveEntry);
    } else {
      liveEntry.id = "live_" + entry.id;
      liveEntry.link = "";
      arr.push(liveEntry);
    }
    this.saveLiveSessions(arr);
  },
  removeLiveByScheduleId(scheduleId) {
    this.saveLiveSessions(this.getLiveSessions().filter((l) => l.scheduleId !== scheduleId));
  },

  /* ---- progress / achievements (per student) ---- */
  getProgress() { return read(KEYS.progress, []); },
  getProgressFor(studentId) { return this.getProgress().filter((p) => p.studentId === studentId); },
  addProgress(entry) {
    const arr = this.getProgress();
    entry.id = entry.id || ("p" + Date.now());
    arr.unshift(entry);
    write(KEYS.progress, arr);
    return arr;
  },
  removeProgress(id) {
    const arr = this.getProgress().filter((p) => p.id !== id);
    write(KEYS.progress, arr);
    return arr;
  },

  /* ---- tasks / homework (per student) ---- */
  getTasks() { return read(KEYS.tasks, []); },
  getTasksFor(studentId) { return this.getTasks().filter((t) => t.studentId === studentId); },
  addTask(entry) {
    const arr = this.getTasks();
    entry.id = entry.id || ("t" + Date.now());
    arr.unshift(entry);
    write(KEYS.tasks, arr);
    return arr;
  },
  updateTask(id, patch) {
    const arr = this.getTasks().map((t) => (t.id === id ? Object.assign(t, patch) : t));
    write(KEYS.tasks, arr);
    return arr;
  },
  removeTask(id) {
    const arr = this.getTasks().filter((t) => t.id !== id);
    write(KEYS.tasks, arr);
    return arr;
  },

  /* ---- exams (per student) ---- */
  getExams() { return read(KEYS.exams, []); },
  getExamsFor(studentId) { return this.getExams().filter((x) => x.studentId === studentId); },
  addExam(entry) {
    const arr = this.getExams();
    entry.id = entry.id || ("x" + Date.now());
    arr.unshift(entry);
    write(KEYS.exams, arr);
    return arr;
  },
  removeExam(id) {
    const arr = this.getExams().filter((x) => x.id !== id);
    write(KEYS.exams, arr);
    return arr;
  },

  /* ---- subjects / courses catalog ---- */
  getSubjects() {
    const s = read(KEYS.subjects, null);
    return Array.isArray(s) && s.length ? s : DEFAULT_SUBJECTS.slice();
  },
  getDefaultSubjects() { return DEFAULT_SUBJECTS.slice(); },
  saveSubjects(arr) { write(KEYS.subjects, arr); notifySubjectsUpdate(); },
  resetSubjects() { localStorage.removeItem(KEYS.subjects); notifySubjectsUpdate(); },

  /* ---- subject grades & course completion (per student) ---- */
  getSubjectGrades() { return read(KEYS.subjectGrades, []); },
  getSubjectGradesFor(studentId) {
    return this.getSubjectGrades().filter((g) => g.studentId === studentId);
  },
  saveSubjectGrades(arr) { write(KEYS.subjectGrades, arr); notifySubjectGradesUpdate(); },
  upsertSubjectGrade(entry) {
    const arr = this.getSubjectGrades();
    const idx = arr.findIndex((g) => g.studentId === entry.studentId && g.subjectId === entry.subjectId);
    const base = {
      id: idx >= 0 ? arr[idx].id : ("sg" + Date.now()),
      studentId: entry.studentId,
      subjectId: entry.subjectId,
      score: entry.score ?? null,
      completion: entry.completion ?? null,
      note: entry.note || "",
      updatedBy: entry.updatedBy || "",
      date: new Date().toISOString(),
    };
    if (idx >= 0) arr[idx] = Object.assign({}, arr[idx], base);
    else arr.push(base);
    this.saveSubjectGrades(arr);
    return arr;
  },
  removeSubjectGrade(id) {
    const arr = this.getSubjectGrades().filter((g) => g.id !== id);
    this.saveSubjectGrades(arr);
    return arr;
  },

  /* ---- financial fees (المستحقات المالية) ---- */
  getFees() { return read(KEYS.fees, []); },
  getFeesFor(studentId) { return this.getFees().filter((f) => f.studentId === studentId); },
  saveFees(arr) { write(KEYS.fees, arr); notifyFeesUpdate(); },
  addFee(entry) {
    const arr = this.getFees();
    entry.id = entry.id || ("fee" + Date.now());
    entry.createdAt = entry.createdAt || new Date().toISOString();
    entry.status = entry.status === "paid" ? "paid" : "pending";
    arr.unshift(entry);
    this.saveFees(arr);
    return arr;
  },
  updateFee(id, patch) {
    const arr = this.getFees().map((f) => {
      if (f.id !== id) return f;
      const next = Object.assign({}, f, patch);
      if (patch.amount != null) next.amount = Number(patch.amount);
      if (patch.status) next.status = patch.status === "paid" ? "paid" : "pending";
      next.updatedAt = new Date().toISOString();
      return next;
    });
    this.saveFees(arr);
    return arr;
  },
  removeFee(id) {
    const arr = this.getFees().filter((f) => f.id !== id);
    this.saveFees(arr);
    return arr;
  },

  /* ---- messages (student <-> supervisor) ---- */
  getMessages() { return read(KEYS.messages, []); },
  getMessagesFor(studentId) {
    return this.getMessages()
      .filter((m) => m.studentId === studentId)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  },
  addMessage(entry) {
    const arr = this.getMessages();
    entry.id = entry.id || ("msg" + Date.now());
    entry.date = entry.date || new Date().toISOString();
    arr.push(entry);
    write(KEYS.messages, arr);
    return arr;
  },

  /* ---- achievement percent (from progress juz total) ---- */
  TOTAL_JUZ,
  progressPercent(entries) {
    const totalJuz = (entries || []).reduce((sum, p) => sum + (Number(p.juz) || 0), 0);
    return Math.min(100, Math.round((totalJuz / TOTAL_JUZ) * 100));
  },

  /* ---- avatars (students & supervisors), stored as data URLs ---- */
  getAvatars() { return read(KEYS.avatars, {}); },
  getAvatar(id) { return this.getAvatars()[id] || ""; },
  setAvatar(id, dataUrl) {
    const map = this.getAvatars();
    map[id] = dataUrl;
    write(KEYS.avatars, map);
  },
  removeAvatar(id) {
    const map = this.getAvatars();
    delete map[id];
    write(KEYS.avatars, map);
  },

  /* ---- registrations ---- */
  getRegistrations() { return read(KEYS.registrations, []); },
  addRegistration(data) {
    const arr = this.getRegistrations();
    arr.unshift(Object.assign({
      id: "r" + Date.now(),
      date: new Date().toISOString(),
      status: "new",
    }, data));
    write(KEYS.registrations, arr);
    return arr;
  },
  updateRegistration(id, patch) {
    const arr = this.getRegistrations().map((r) => (r.id === id ? Object.assign(r, patch) : r));
    write(KEYS.registrations, arr);
    return arr;
  },
  removeRegistration(id) {
    const arr = this.getRegistrations().filter((r) => r.id !== id);
    write(KEYS.registrations, arr);
    return arr;
  },
  clearRegistrations() { localStorage.removeItem(KEYS.registrations); },

  /* ---- theme ---- */
  getTheme() {
    return localStorage.getItem(KEYS.theme) || this.getSettings().defaultTheme || "dark";
  },
  setTheme(theme) {
    localStorage.setItem(KEYS.theme, theme);
    this.applyTheme(theme);
  },
  applyTheme(theme) {
    const t = theme || this.getTheme();
    document.documentElement.setAttribute("data-theme", t);
    return t;
  },
};

export default Store;
