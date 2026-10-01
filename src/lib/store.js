/* ============================================================
   أكاديمية و مقرأة الإسراء العالمية — shared local data layer (ES module)
   Stores settings, schedule, registrations, management, profile
   and theme in the browser (localStorage).
   ============================================================ */

import { DEFAULT_MEDIA } from "./media.js";
import { DEFAULT_LIBRARY, notifyLibraryUpdate } from "./library.js";
import { DEFAULT_SUBJECTS, notifySubjectsUpdate, notifySubjectGradesUpdate } from "./subjects.js";
import { notifyFeesUpdate } from "./fees.js";
import { DEFAULT_HOME_CONTENT, mergeHomeContent, migrateHomeFromSettings, notifyHomeUpdate } from "./homeContent.js";
import { PROGRAM_NAMES } from "./programs.js";
import { fixArabicSpelling, fixArabicObjectStrings } from "./arabicSpelling.js";
import { fillSocialDefaults } from "./socialLinks.js";
import { normalizeTeacherStatus } from "./accountStatus.js";
import { mergeAcademyStats, notifyAcademyStats } from "./academyStats.js";
import { normalizeReviews, notifyReviews } from "./reviews.js";

function emit(name) {
  try {
    if (typeof window !== "undefined") window.dispatchEvent(new Event(name));
  } catch (_) { /* ignore */ }
}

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
  muhaffizScores: "israa_muhaffiz_scores",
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
  quranReflections: "israa_quran_reflections",
  memorizerSamples: "israa_memorizer_samples",
  isnadReadings: "israa_isnad_readings",
  avatars: "israa_avatars",
  visitors: "israa_visitors",
  me: "israa_me",
  permissions: "israa_permissions",
  userPermissions: "israa_user_permissions",
  deputies: "israa_deputies",
  academyStats: "israa_academy_stats",
  reviews: "israa_site_reviews",
};

// كل القرآن = 30 جزءًا، تُحسب نسبة الإنجاز على أساسها.
const TOTAL_JUZ = 30;

const DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const PROGRAMS = PROGRAM_NAMES.slice();
const TYPES = { recite: "تسميع", lesson: "درس", exam: "اختبار", memorize: "حفظ" };

const DEFAULT_SETTINGS = {
  academyName: "أكاديمية و مقرأة الإسراء العالمية",
  tagline: "منارةٌ عالميةٌ لتعليم القرآن الكريم وتجويده وحفظه",
  mgmtEyebrow: "القائمون عليها",
  mgmtTitle: "إدارة المقرأة",
  mgmtSubtitle: "فريق الإدارة القائم على سير العمل وجودة التعليم في أكاديمية و مقرأة الإسراء العالمية.",
  aboutWordTitle: "كلمة إدارة المقرأة",
  aboutWordText: "نرحّب بكم في أكاديمية و مقرأة الإسراء العالمية، ونسأل الله أن يجعلها منارةً لخدمة كتابه الكريم وأهله، وأن يبارك في معلّميها وطلابها.",
  email: "info@al-israa.academy",
  phone: "+966 5x xxx xxxx",
  location: "حلقاتٌ مباشرةٌ عبر الإنترنت — حول العالم",
  whatsapp: "972566006311",
  facebook: "https://www.facebook.com/profile.php?id=61586497558505",
  youtube: "",
  instagram: "https://www.instagram.com/maqratalesraa/",
  twitter: "",
  telegram: "https://t.me/+uWEZqTbL_LY5NmFk",
  liveLink: "",
  liveLabel: "انضم للحلقة المباشرة",
  liveNote: "اضغط للانضمام إلى الحلقة عبر زووم أو واتساب",
  liveTitle: "",
  liveTopic: "",
  liveTeacher: "",
  registrationOpen: true,
  defaultTheme: "light",
  visitorCountBase: 0,
  chatbotEnabled: true,
  chatbotConfigured: false,
  openaiModel: "gpt-4o-mini",
  chatbotContextSyncedAt: "",
  adminUsername: "1",
  googleScriptUrl: "",
  googleToken: "israa2026",
  // ===== قالب الشهادة الرسمية (قابل للتعديل من الإعدادات) =====
  certAcademySub: "لتعليم وتحفيظ القرآن الكريم",
  certTitle: "",
  certLeadSuffix: "بتقديرٍ واعتزازٍ بأن الأخ/ت:",
  certAchievementLabel: "قد أتمَّ وسردَ الجزء:",
  certGradeLabel: "بتقديرٍ:",
  certBodyText: "وذلك بعد اجتياز التسميع والإتقان المقرّر في المقرأة.\nوإننا إذ نمنحه/ها هذه الشهادة، فإننا نوصيه/ها بتقوى الله تعالى، وتعاهد القرآن الكريم حفظًا ومراجعةً وعملًا.",
  certSignLabel: "المعلّم/ة:",
  certSealLabel: "الختم:",
};

const DEFAULT_SCHEDULE = [];

const DEFAULT_MANAGEMENT = [];

// المدوّنة: مقالات يضيفها مدير المقرأة أو المشرفون وتُنشر على صفحة المدوّنة.
const DEFAULT_BLOG = [
  { id: "b1", cat: "تدبّر", title: "كيف تعيش مع آية؟", author: "إدارة المقرأة", date: "1447/12/05هـ", image: "", body: "تدبّر القرآن رحلةٌ يوميةٌ تبدأ بآيةٍ واحدةٍ تقف عندها وتتأمّل معانيها. في هذا المقال خطواتٌ عمليةٌ لتحويل التلاوة إلى أثرٍ في القلب والسلوك: اختر آيةً، اقرأ تفسيرها المختصر، ثم اسأل نفسك كيف أطبّقها اليوم." },
  { id: "b2", cat: "حفظ", title: "خمس عادات تثبّت الحفظ", author: "إدارة المقرأة", date: "1447/11/22هـ", image: "", body: "الحفظ المتين ثمرةُ عاداتٍ بسيطةٍ مستمرة: المراجعة اليومية، والتسميع لغيرك، وربط المتشابهات، والاستماع المتكرر لقارئٍ متقن، وتقسيم الورد إلى مقاطع صغيرة. داوم عليها تنعم بحفظٍ راسخٍ لا ينفلت." },
  { id: "b3", cat: "تجويد", title: "أخطاءٌ شائعةٌ في التلاوة", author: "إدارة المقرأة", date: "1447/11/03هـ", image: "", body: "من أكثر الأخطاء انتشارًا: عدم إتمام الحركات، والتعجّل في المدود، وإهمال الغنّة. تعرّف على هذه الأخطاء وكيفية تصحيحها بالتدريب المنتظم مع معلّمٍ متقن." },
  { id: "b4", cat: "تربية", title: "تحبيب القرآن لأطفالك", author: "إدارة المقرأة", date: "1447/10/18هـ", image: "", body: "اجعل القرآن جزءًا محبّبًا من حياة أبنائك اليومية عبر القدوة، والتشجيع بالهدايا، والقصص القرآنية، وربط الآيات بمواقف الحياة. البيئة المحبّبة أساسُ النشأة على القرآن." },
];

// لوحة الشرف: شهادات شكر وتقدير يعبّئها مدير المقرأة وتُنشر على صفحة لوحة الشرف.
const DEFAULT_HONORS = [];

// أدوار المعلّمين/المعلّمات — يختارها مدير المقرأة عند إضافة معلّم.
const TEACHER_ROLES = {
  male: [
    "مدير القسم الرجالي",
    "مسؤول قسم التحفيظ",
    "محفظ",
    "معلم تجويد",
    "معلم حديث",
    "معلم تفسير",
    "معلم فقه",
    "معلم عقيدة",
    "معلم سيرة",
    "معلم لغة عربية",
  ],
  female: [
    "مديرة القسم النسائي",
    "مسؤولة قسم التحفيظ",
    "محفظة",
    "معلمة تجويد",
    "معلمة حديث",
    "معلمة تفسير",
    "معلمة فقه",
    "معلمة عقيدة",
    "معلمة سيرة",
    "معلمة لغة عربية",
  ],
};

const DEFAULT_SUPERVISORS = [];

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

/** جلسة المستخدم في sessionStorage حتى تُلغى عند إغلاق التبويب/المتصفح. */
function readSession(key, fallback) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function writeSession(key, val) {
  try { sessionStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
}
function removeMeEverywhere() {
  try { sessionStorage.removeItem(KEYS.me); } catch (e) { /* ignore */ }
  try { localStorage.removeItem(KEYS.me); } catch (e) { /* ignore */ }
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

  /** المعلّمون القدامى بلا حقل status يُعدّون معتمدين. */
  isSupervisorApproved(s) {
    if (!s) return false;
    return normalizeTeacherStatus(s.status) === "approved";
  },

  isSupervisorPending(s) {
    return !!(s && normalizeTeacherStatus(s.status) === "pending");
  },

  getApprovedSupervisors() {
    return this.getSupervisors().filter((s) => this.isSupervisorApproved(s));
  },

  getPendingSupervisors() {
    return this.getSupervisors().filter((s) => this.isSupervisorPending(s));
  },

  /* ---- current visitor's registered program ---- */
  getMe() {
    const fromSession = readSession(KEYS.me, null);
    if (fromSession) return fromSession;
    const fromLocal = read(KEYS.me, null);
    if (fromLocal) {
      writeSession(KEYS.me, fromLocal);
      return fromLocal;
    }
    return null;
  },
  setMe(obj) {
    writeSession(KEYS.me, obj);
    write(KEYS.me, obj);
  },
  clearMe() { removeMeEverywhere(); },

  /* ---- settings ---- */
  getSettings() {
    const s = fillSocialDefaults(Object.assign({}, DEFAULT_SETTINGS, read(KEYS.settings, {})));
    delete s.adminPassword;
    ["academyName", "tagline", "aboutWordTitle", "aboutWordText", "mgmtTitle", "mgmtSubtitle", "mgmtEyebrow"].forEach((k) => {
      if (typeof s[k] === "string") s[k] = fixArabicSpelling(s[k]);
    });
    return s;
  },
  saveSettings(obj) {
    const patched = {};
    Object.keys(obj || {}).forEach((k) => {
      patched[k] = typeof obj[k] === "string" ? fixArabicSpelling(obj[k]) : obj[k];
    });
    write(KEYS.settings, Object.assign({}, this.getSettings(), patched));
    try {
      if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-settings-update"));
    } catch (e) { /* ignore */ }
    return this.getSettings();
  },
  resetSettings() { localStorage.removeItem(KEYS.settings); },

  /* ---- permissions matrix (editable by admin) ---- */
  getPermissions() {
    const p = read(KEYS.permissions, null);
    return p && typeof p === "object" ? p : null;
  },
  savePermissions(matrix) {
    write(KEYS.permissions, matrix || {});
    return this.getPermissions();
  },
  resetPermissions() { localStorage.removeItem(KEYS.permissions); },

  /* ---- per-user permission overrides ---- */
  getUserPermissions() {
    const p = read(KEYS.userPermissions, null);
    return p && typeof p === "object" ? p : {};
  },
  saveUserPermissions(map) {
    write(KEYS.userPermissions, map && typeof map === "object" ? map : {});
    return this.getUserPermissions();
  },
  resetUserPermissions() { localStorage.removeItem(KEYS.userPermissions); },

  /* ---- deputy supervisors (created only by primary admin) ---- */
  getDeputies() { return read(KEYS.deputies, []); },
  saveDeputies(list) { write(KEYS.deputies, Array.isArray(list) ? list : []); return this.getDeputies(); },
  addDeputy(entry) {
    const list = this.getDeputies();
    list.push(entry);
    return this.saveDeputies(list);
  },
  updateDeputy(id, patch) {
    const list = this.getDeputies().map((d) => (d.id === id ? { ...d, ...patch } : d));
    return this.saveDeputies(list);
  },
  removeDeputy(id) {
    return this.saveDeputies(this.getDeputies().filter((d) => d.id !== id));
  },
  getAcademyStats() {
    return mergeAcademyStats(read(KEYS.academyStats, null));
  },
  saveAcademyStats(data, quiet) {
    const cleaned = mergeAcademyStats(data);
    write(KEYS.academyStats, cleaned);
    if (!quiet) notifyAcademyStats();
    return cleaned;
  },
  getReviews() {
    return normalizeReviews(read(KEYS.reviews, []));
  },
  saveReviews(data, quiet) {
    const cleaned = normalizeReviews(data);
    write(KEYS.reviews, cleaned);
    if (!quiet) notifyReviews();
    return cleaned;
  },
  findDeputyByLogin(login) {
    const q = String(login || "").trim().toLowerCase();
    if (!q) return null;
    return this.getDeputies().find((d) => {
      if (d.active === false) return false;
      const email = String(d.email || "").trim().toLowerCase();
      const name = String(d.name || "").trim().toLowerCase();
      const username = String(d.username || "").trim().toLowerCase();
      return (email && email === q) || (username && username === q) || (name && name === q);
    }) || null;
  },

  /* ---- home page content (محتوى الصفحة الرئيسية) ---- */
  getHomeContent() {
    const saved = read(KEYS.homeContent, null);
    if (saved && typeof saved === "object") return mergeHomeContent(saved);
    return migrateHomeFromSettings(this.getSettings(), null);
  },
  saveHomeContent(data) {
    const cleaned = fixArabicObjectStrings(data || {});
    write(KEYS.homeContent, cleaned);
    const h = cleaned;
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
    return Array.isArray(s) ? s : [];
  },
  getDefaultSchedule() { return DEFAULT_SCHEDULE.slice(); },
  saveSchedule(arr) {
    write(KEYS.schedule, arr);
    emit("israa-schedule-update");
  },
  addSchedule(entry) {
    const arr = this.getSchedule();
    entry.id = entry.id || ("s" + Date.now());
    arr.push(entry);
    this.saveSchedule(arr);
    this.syncLiveFromSchedule(entry);
    return arr;
  },
  updateSchedule(id, patch) {
    const arr = this.getSchedule().map((e) => (e.id === id ? Object.assign({}, e, patch, { id }) : e));
    this.saveSchedule(arr);
    const hit = arr.find((e) => e.id === id);
    if (hit) this.syncLiveFromSchedule(hit);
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
    return Array.isArray(m) ? m : [];
  },
  getDefaultManagement() { return DEFAULT_MANAGEMENT.slice(); },
  saveManagement(arr) { write(KEYS.management, arr); emit("israa-management-update"); },
  addManagement(entry) {
    const arr = this.getManagement();
    entry.id = entry.id || ("m" + Date.now());
    arr.push(entry);
    this.saveManagement(arr);
    return arr;
  },
  updateManagement(id, patch) {
    const arr = this.getManagement().map((e) => (e.id === id ? Object.assign({}, e, patch, { id }) : e));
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
    return Array.isArray(s) ? s : [];
  },
  getDefaultSupervisors() { return DEFAULT_SUPERVISORS.slice(); },
  saveSupervisors(arr) { write(KEYS.supervisors, arr); emit("israa-supervisors-update"); },
  addSupervisor(entry) {
    const arr = this.getSupervisors();
    const next = Object.assign({}, entry);
    next.id = next.id || ("sup" + Date.now());
    if (!next.status) next.status = "approved";
    if (!next.createdAt) next.createdAt = new Date().toISOString();
    arr.push(next);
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
    return Array.isArray(h) ? h : [];
  },
  getDefaultHonors() { return DEFAULT_HONORS.slice(); },
  saveHonors(arr) { write(KEYS.honors, arr); emit("israa-honors-update"); },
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
    return Array.isArray(b) ? b : [];
  },
  getDefaultBlog() { return DEFAULT_BLOG.slice(); },
  saveBlog(arr) { write(KEYS.blog, arr); emit("israa-blog-update"); },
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
    return Array.isArray(m) ? m : [];
  },
  getDefaultMedia() { return DEFAULT_MEDIA.slice(); },
  saveMedia(arr) { write(KEYS.media, arr); emit("israa-media-update"); },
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
    return Array.isArray(m) ? m : [];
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

  /* ---- quran reflections (تأملات قرآنية) ---- */
  getQuranReflections() {
    const m = read(KEYS.quranReflections, null);
    return Array.isArray(m) ? m : [];
  },
  saveQuranReflections(arr) {
    write(KEYS.quranReflections, arr);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-reflections-update"));
  },
  addQuranReflection(entry) {
    const arr = this.getQuranReflections();
    entry.id = entry.id || ("refl" + Date.now());
    arr.unshift(entry);
    this.saveQuranReflections(arr);
    return arr;
  },
  updateQuranReflection(id, patch) {
    const arr = this.getQuranReflections().map((m) => (m.id === id ? Object.assign({}, m, patch) : m));
    this.saveQuranReflections(arr);
    return arr;
  },
  removeQuranReflection(id) {
    const arr = this.getQuranReflections().filter((m) => m.id !== id);
    this.saveQuranReflections(arr);
    return arr;
  },

  /* ---- memorizer samples (نماذج من حفاظ المقرأة) ---- */
  getMemorizerSamples() {
    const m = read(KEYS.memorizerSamples, null);
    return Array.isArray(m) ? m : [];
  },
  saveMemorizerSamples(arr) {
    write(KEYS.memorizerSamples, arr);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-memorizers-update"));
  },
  addMemorizerSample(entry) {
    const arr = this.getMemorizerSamples();
    entry.id = entry.id || ("mems" + Date.now());
    arr.unshift(entry);
    this.saveMemorizerSamples(arr);
    return arr;
  },
  updateMemorizerSample(id, patch) {
    const arr = this.getMemorizerSamples().map((m) => (m.id === id ? Object.assign({}, m, patch) : m));
    this.saveMemorizerSamples(arr);
    return arr;
  },
  removeMemorizerSample(id) {
    const arr = this.getMemorizerSamples().filter((m) => m.id !== id);
    this.saveMemorizerSamples(arr);
    return arr;
  },

  /* ---- isnad readings (قراءات في السند المتصل) ---- */
  getIsnadReadings() {
    const m = read(KEYS.isnadReadings, null);
    return Array.isArray(m) ? m : [];
  },
  saveIsnadReadings(arr) {
    write(KEYS.isnadReadings, arr);
    if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-isnad-update"));
  },
  addIsnadReading(entry) {
    const arr = this.getIsnadReadings();
    entry.id = entry.id || ("isnd" + Date.now());
    arr.unshift(entry);
    this.saveIsnadReadings(arr);
    return arr;
  },
  updateIsnadReading(id, patch) {
    const arr = this.getIsnadReadings().map((m) => (m.id === id ? Object.assign({}, m, patch) : m));
    this.saveIsnadReadings(arr);
    return arr;
  },
  removeIsnadReading(id) {
    const arr = this.getIsnadReadings().filter((m) => m.id !== id);
    this.saveIsnadReadings(arr);
    return arr;
  },

  /* ---- issued certificates (الشهادات الرسمية الصادرة) ---- */
  getCertificates() {
    const c = read(KEYS.certificates, null);
    return Array.isArray(c) ? c : [];
  },
  saveCertificates(arr) { write(KEYS.certificates, arr); emit("israa-certificates-update"); },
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
  saveLiveSessions(arr) { write(KEYS.live, arr); emit("israa-live-update"); },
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
    if (!entry || !entry.id) return null;
    const arr = this.getLiveSessions();
    const liveId = "live_" + entry.id;
    const idx = arr.findIndex((l) => l.scheduleId === entry.id || l.id === liveId);
    const timeStr = entry.time ? ((entry.day || "") + " · " + entry.time) : (entry.day || "");
    const weekStart = String(entry.weekStart || entry.week_start || "").trim();
    const liveEntry = {
      scheduleId: entry.id,
      title: entry.title || "",
      topic: (this.TYPES && this.TYPES[entry.type]) || entry.type || "",
      teacher: entry.teacher || "",
      time: timeStr,
      day: entry.day || "",
      weekStart,
      gender: entry.gender || "",
    };
    if (idx >= 0) {
      liveEntry.id = arr[idx].id || liveId;
      liveEntry.link = arr[idx].link || "";
      arr[idx] = Object.assign({}, arr[idx], liveEntry);
    } else {
      liveEntry.id = liveId;
      liveEntry.link = "";
      arr.push(liveEntry);
    }
    this.saveLiveSessions(arr);
    return liveEntry;
  },
  /** حمولة جاهزة لمزامنة الـ API (بدون scheduleId إن لم يدعمه الجدول) */
  livePayloadForApi(liveEntry) {
    if (!liveEntry) return null;
    return {
      id: liveEntry.id,
      title: liveEntry.title || "",
      topic: liveEntry.topic || "",
      teacher: liveEntry.teacher || "",
      link: liveEntry.link || "",
      time: liveEntry.time || "",
      gender: liveEntry.gender || "",
    };
  },
  removeLiveByScheduleId(scheduleId) {
    const liveId = "live_" + scheduleId;
    const kept = this.getLiveSessions().filter(
      (l) => l.scheduleId !== scheduleId && l.id !== liveId
    );
    this.saveLiveSessions(kept);
    return liveId;
  },

  /* ---- progress / achievements (per student) ---- */
  getProgress() { return read(KEYS.progress, []); },
  getProgressFor(studentId) { return this.getProgress().filter((p) => p.studentId === studentId); },
  addProgress(entry) {
    const arr = this.getProgress();
    entry.id = entry.id || ("p" + Date.now());
    arr.unshift(entry);
    this.saveProgress(arr);
    return arr;
  },
  saveProgress(arr) { write(KEYS.progress, Array.isArray(arr) ? arr : []); emit("israa-progress-update"); },
  updateProgress(id, patch) {
    const arr = this.getProgress().map((p) => (p.id === id ? Object.assign({}, p, patch) : p));
    write(KEYS.progress, arr);
    emit("israa-progress-update");
    return arr;
  },
  removeProgress(id) {
    const arr = this.getProgress().filter((p) => p.id !== id);
    write(KEYS.progress, arr);
    emit("israa-progress-update");
    return arr;
  },

  /* ---- tasks / homework (per student) ---- */
  getTasks() { return read(KEYS.tasks, []); },
  getTasksFor(studentId) { return this.getTasks().filter((t) => t.studentId === studentId); },
  addTask(entry) {
    const arr = this.getTasks();
    entry.id = entry.id || ("t" + Date.now());
    arr.unshift(entry);
    this.saveTasks(arr);
    return arr;
  },
  saveTasks(arr) { write(KEYS.tasks, Array.isArray(arr) ? arr : []); emit("israa-tasks-update"); },
  updateTask(id, patch) {
    const arr = this.getTasks().map((t) => (t.id === id ? Object.assign(t, patch) : t));
    write(KEYS.tasks, arr);
    emit("israa-tasks-update");
    return arr;
  },
  removeTask(id) {
    const arr = this.getTasks().filter((t) => t.id !== id);
    write(KEYS.tasks, arr);
    emit("israa-tasks-update");
    return arr;
  },

  /* ---- exams (per student) ---- */
  getExams() { return read(KEYS.exams, []); },
  getExamsFor(studentId) { return this.getExams().filter((x) => x.studentId === studentId); },
  addExam(entry) {
    const arr = this.getExams();
    entry.id = entry.id || ("x" + Date.now());
    arr.unshift(entry);
    this.saveExams(arr);
    return arr;
  },
  saveExams(arr) { write(KEYS.exams, Array.isArray(arr) ? arr : []); },
  updateExam(id, patch) {
    const arr = this.getExams().map((x) => (x.id === id ? Object.assign({}, x, patch) : x));
    write(KEYS.exams, arr);
    return arr;
  },
  removeExam(id) {
    const arr = this.getExams().filter((x) => x.id !== id);
    write(KEYS.exams, arr);
    return arr;
  },

  /* ---- self-muhaffiz session scores (per student) ---- */
  getMuhaffizScores() { return read(KEYS.muhaffizScores, []); },
  getMuhaffizScoresFor(studentId) {
    return this.getMuhaffizScores().filter((x) => x.studentId === studentId);
  },
  addMuhaffizScore(entry) {
    const arr = this.getMuhaffizScores();
    entry.id = entry.id || ("mh" + Date.now());
    arr.unshift(entry);
    write(KEYS.muhaffizScores, arr);
    emit("israa-muhaffiz-scores-update");
    return arr;
  },
  saveMuhaffizScores(arr) {
    write(KEYS.muhaffizScores, Array.isArray(arr) ? arr : []);
  },
  updateMuhaffizScore(id, patch) {
    const arr = this.getMuhaffizScores().map((x) => (x.id === id ? Object.assign({}, x, patch) : x));
    write(KEYS.muhaffizScores, arr);
    emit("israa-muhaffiz-scores-update");
    return arr;
  },
  removeMuhaffizScore(id) {
    const arr = this.getMuhaffizScores().filter((x) => x.id !== id);
    write(KEYS.muhaffizScores, arr);
    emit("israa-muhaffiz-scores-update");
    return arr;
  },

  /* ---- subjects / courses catalog ---- */
  getSubjects() {
    const s = read(KEYS.subjects, null);
    return Array.isArray(s) ? s : [];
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
    this.saveMessages(arr);
    return arr;
  },
  saveMessages(arr) {
    write(KEYS.messages, Array.isArray(arr) ? arr : []);
    try {
      if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-messages-update"));
    } catch (e) { /* ignore */ }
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
  saveRegistrations(arr, quiet) {
    write(KEYS.registrations, Array.isArray(arr) ? arr : []);
    if (!quiet) emit("israa-registrations-update");
    return this.getRegistrations();
  },
  addRegistration(data) {
    const arr = this.getRegistrations();
    arr.unshift(Object.assign({
      id: "r" + Date.now(),
      date: new Date().toISOString(),
      status: "pending",
    }, data));
    write(KEYS.registrations, arr);
    emit("israa-registrations-update");
    return arr;
  },
  updateRegistration(id, patch) {
    const arr = this.getRegistrations().map((r) => (r.id === id ? Object.assign(r, patch) : r));
    write(KEYS.registrations, arr);
    emit("israa-registrations-update");
    return arr;
  },
  removeRegistration(id) {
    const arr = this.getRegistrations().filter((r) => r.id !== id);
    write(KEYS.registrations, arr);
    emit("israa-registrations-update");
    return arr;
  },
  clearRegistrations() {
    localStorage.removeItem(KEYS.registrations);
    emit("israa-registrations-update");
  },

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
