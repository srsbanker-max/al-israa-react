/**
 * خريطة قوائم الموقع (المقرأة / البرامج / المحتوى / اللوائح)
 * إلى لوحات الإدارة وأقسام محتوى الصفحة الرئيسية — مطابقة لقائمة Navbar.
 */

export const SITE_MENU_ADMIN = [
  {
    id: "academy",
    ar: "المقرأة",
    en: "Academy",
    ic: "🏛",
    items: [
      { id: "about", ar: "عن المقرأة", panel: "homecontent", tab: "about", perm: "content.home" },
      { id: "stats", ar: "إحصائيات", panel: "stats", perm: "content.stats" },
      { id: "teachers", ar: "المعلّمون", panel: "supervisors", perm: "teachers.manage" },
      { id: "management", ar: "الإدارة", panel: "management", perm: "content.management" },
      { id: "honor", ar: "لوحة الشرف", panel: "honor", perm: "content.extras" },
      { id: "reviews", ar: "التقييمات", panel: "reviews", perm: "content.reviews" },
    ],
  },
  {
    id: "programs",
    ar: "البرامج",
    en: "Programs",
    ic: "📖",
    items: [
      { id: "programs", ar: "البرامج", panel: "homecontent", tab: "programs", perm: "content.home" },
      { id: "summer", ar: "الكورسات الصيفية", panel: "homecontent", tab: "summer", perm: "content.home" },
      { id: "online", ar: "التعلّم عن بُعد", panel: "homecontent", tab: "online", perm: "content.home" },
      { id: "projects", ar: "المشاريع", panel: "homecontent", tab: "projects", perm: "content.home" },
      { id: "schedule", ar: "الجدول", panel: "schedule", perm: "schedule.manage" },
      { id: "circles", ar: "أوقات المقرأة (الحلقات)", panel: "circles", perm: "schedule.manage" },
    ],
  },
  {
    id: "content",
    ar: "المحتوى",
    en: "Content",
    ic: "📚",
    items: [
      { id: "media", ar: "المركز الإعلامي", panel: "media", perm: "content.media" },
      { id: "blog", ar: "المدوّنة", panel: "blog", perm: "content.blog" },
      { id: "library", ar: "المكتبة", panel: "library", perm: "content.library" },
      { id: "mushaf", ar: "القرآن المحفظ", panel: "homecontent", tab: "mushaf", perm: "content.home" },
      { id: "qiraat", ar: "مصحف القراءات العشر", panel: "homecontent", tab: "qiraat", perm: "content.home" },
      { id: "uthmani", ar: "المصحف العثماني بالقراءات", panel: "homecontent", tab: "uthmani", perm: "content.home" },
      { id: "tarajim", ar: "أصول وتراجم القراء", panel: "homecontent", tab: "tarajim", perm: "content.home" },
      { id: "muhaffiz", ar: "المحفّظ الآلي", panel: "homecontent", tab: "muhaffiz", perm: "content.home" },
      { id: "huffaz", ar: "حفظة القرآن", panel: "homecontent", tab: "huffaz", perm: "content.home" },
      { id: "reflections", ar: "تأملات قرآنية", panel: "reflections", perm: "content.extras" },
      { id: "memorizers", ar: "نماذج من حفاظ المقرأة", panel: "memorizers", perm: "content.extras" },
      { id: "isnad", ar: "قراءات في السند المتصل", panel: "isnad", perm: "content.extras" },
      { id: "links", ar: "روابط إسلامية مهمة", panel: "homecontent", tab: "links", perm: "content.home" },
    ],
  },
  {
    id: "policies",
    ar: "اللوائح",
    en: "Policies",
    ic: "⚖",
    items: [
      { id: "regulations", ar: "النظام الداخلي", panel: "homecontent", tab: "regulations", perm: "content.home" },
      { id: "policies", ar: "اللوائح والسياسات", panel: "homecontent", tab: "policies", perm: "content.home" },
      { id: "privacy", ar: "سياسة الخصوصية", panel: "homecontent", tab: "privacy", perm: "content.home" },
      { id: "faq", ar: "الأسئلة الشائعة", panel: "homecontent", tab: "faq", perm: "content.home" },
    ],
  },
];

/** تجميع تبويبات محتوى الصفحة الرئيسية بنفس ترتيب قوائم الموقع */
export const HOME_CONTENT_TAB_GROUPS = [
  {
    ar: "عام",
    tabs: ["hero", "intro", "word", "vision", "features", "license", "register", "testimonials", "contact", "footer", "chat"],
  },
  {
    ar: "المقرأة",
    tabs: ["about", "teachers", "management", "honor"],
  },
  {
    ar: "البرامج",
    tabs: ["programs", "summer", "online", "projects", "circles", "schedule"],
  },
  {
    ar: "المحتوى",
    tabs: ["media", "blog", "library", "mushaf", "qiraat", "uthmani", "tarajim", "muhaffiz", "huffaz", "reflections", "memorizers", "isnad", "links"],
  },
  {
    ar: "اللوائح",
    tabs: ["regulations", "policies", "privacy", "faq"],
  },
];
