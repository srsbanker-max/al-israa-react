/* تصنيفات ومحتوى الصفحة الرئيسية الافتراضي */
import { EXTRA_HOME_CONTENT } from "./homePageSections.js";
import { mergeProgramOptions } from "./programs.js";
import { fixArabicObjectStrings } from "./arabicSpelling.js";

export const HOME_SECTIONS = [
  { id: "hero", ar: "الشاشة العلوية", hint: "العنوان والإحصائيات في أعلى الصفحة" },
  { id: "intro", ar: "المقدمة", hint: "شاشة الدخول الأولى" },
  { id: "about", ar: "عن المقرأة", hint: "نبذة عن المقرأة ونقاط التميّز" },
  { id: "word", ar: "كلمة المدير", hint: "كلمة مدير المقرأة في قسم «عن المقرأة»" },
  { id: "vision", ar: "الرؤية والرسالة", hint: "بطاقات الرؤية والرسالة والأهداف" },
  { id: "programs", ar: "البرامج", hint: "ما نقدّمه — بطاقات البرامج" },
  { id: "features", ar: "المزايا", hint: "مزايا المقرأة" },
  { id: "license", ar: "الترخيص", hint: "قسم الترخيص الرسمي" },
  { id: "summer", ar: "الكورسات الصيفية", hint: "الكورسات الصيفية" },
  { id: "online", ar: "التعلّم عن بُعد", hint: "عناوين ومزايا التعلّم عن بُعد" },
  { id: "teachers", ar: "المعلّمون", hint: "بطاقات المعلّمين على الصفحة الرئيسية" },
  { id: "projects", ar: "المشاريع", hint: "مشاريع ومبادرات المقرأة" },
  { id: "management", ar: "عناوين الإدارة", hint: "عناوين قسم الإدارة (الأعضاء من لوحة «إدارة المقرأة»)" },
  { id: "schedule", ar: "عناوين الجدول", hint: "عناوين الجدول (المواعيد من لوحة الجدول)" },
  { id: "honor", ar: "عناوين الشرف", hint: "عناوين لوحة الشرف" },
  { id: "media", ar: "عناوين الإعلام", hint: "عناوين المركز الإعلامي" },
  { id: "blog", ar: "عناوين المدوّنة", hint: "عناوين المدوّنة" },
  { id: "library", ar: "عناوين المكتبة", hint: "عناوين المكتبة" },
  { id: "mushaf", ar: "القرآن المحفظ", hint: "عناوين قسم المصحف المحفظ" },
  { id: "qiraat", ar: "مصحف القراءات العشر", hint: "عناوين مصحف القراءات العشر" },
  { id: "uthmani", ar: "المصحف العثماني بالقراءات", hint: "عناوين المصحف العثماني" },
  { id: "tarajim", ar: "أصول وتراجم القراء", hint: "عناوين قسم التراجم" },
  { id: "muhaffiz", ar: "المحفّظ الآلي", hint: "عناوين قسم اختبار الحفظ" },
  { id: "huffaz", ar: "حفظة القرآن", hint: "قواعد حفظ القرآن الكريم ونصائحه" },
  { id: "reflections", ar: "تأملات قرآنية", hint: "عناوين قسم التأملات" },
  { id: "memorizers", ar: "نماذج من حفاظ المقرأة", hint: "عناوين قسم نماذج من حفاظ المقرأة" },
  { id: "isnad", ar: "قراءات في السند المتصل", hint: "عناوين قسم قراءات في السند المتصل" },
  { id: "regulations", ar: "النظام الداخلي", hint: "قواعد وضوابط الحلقات" },
  { id: "policies", ar: "اللوائح والسياسات", hint: "شروط القبول والتسجيل" },
  { id: "privacy", ar: "سياسة الخصوصية", hint: "نص سياسة الخصوصية" },
  { id: "faq", ar: "الأسئلة الشائعة", hint: "أسئلة وأجوبة الزوار" },
  { id: "register", ar: "التسجيل", hint: "نصوص التسجيل وقائمة البرامج" },
  { id: "testimonials", ar: "آراء الزوار", hint: "تقييمات الزوار الظاهرة في الصفحة الرئيسية" },
  { id: "links", ar: "روابط إسلامية", hint: "روابط إسلامية مهمة" },
  { id: "contact", ar: "التواصل", hint: "عناوين التواصل والآية" },
  { id: "footer", ar: "التذييل", hint: "وصف أسفل الصفحة" },
  { id: "chat", ar: "المساعد", hint: "نصوص مساعد المحادثة" },
];

export const DEFAULT_HOME_CONTENT = {
  hero: {
    eyebrowAr: "بسم الله الرحمن الرحيم",
    eyebrowEn: "In the Name of Allah, the Most Gracious, the Most Merciful",
    titleAr: "أكاديمية و مقرأة الإسراء العالمية",
    titleEn: "Al-Israa Global Quran Academy",
    subtitleAr: "منارةٌ عالميةٌ لتعليم القرآن الكريم وتجويده وحفظه، بإتقانٍ وإحسانٍ على يد نخبةٍ من المعلّمين المجازين.",
    subtitleEn: "A global beacon for teaching the Holy Quran, its recitation and memorization — with excellence, at the hands of a select group of certified teachers.",
    ctaPrimaryAr: "ابدأ رحلتك القرآنية",
    ctaPrimaryEn: "Start your Quran journey",
    ctaSecondaryAr: "استكشف البرامج",
    ctaSecondaryEn: "Explore programs",
    stats: [],
  },
  about: {
    eyebrowAr: "عن المقرأة",
    eyebrowEn: "About us",
    titleAr: "رسالةٌ تتجاوز الحدود",
    titleEn: "A message beyond borders",
    leadAr: "تأسست «أكاديمية و مقرأة الإسراء العالمية» لتكون جسرًا يصل قلوب المسلمين في كل مكان بكتاب الله، فنجمع بين أصالة التلقّي وإتقان الأداء وأحدث وسائل التعليم.",
    leadEn: "Al-Israa Global Quran Academy was founded to connect the hearts of Muslims everywhere with the Book of Allah, blending authentic transmission, mastery of recitation, and the latest teaching methods.",
    badgeNum: 15,
    badgeAr: "عامًا من العطاء القرآني",
    badgeEn: "years of Quranic service",
    bullets: [
      { id: "b1", labelAr: "سندٌ متّصل:", labelEn: "Connected chain:", textAr: "تعلّمٌ على روايات متعددة بأسانيد موثّقة.", textEn: "learning multiple narrations with authenticated chains." },
      { id: "b2", labelAr: "منهجٌ متدرّج:", labelEn: "Progressive curriculum:", textAr: "من تصحيح التلاوة إلى الحفظ المتقن والإجازة.", textEn: "from correcting recitation to mastered memorization and ijazah." },
      { id: "b3", labelAr: "إحسانٌ في الأداء:", labelEn: "Excellence in performance:", textAr: "عنايةٌ بالتجويد والترتيل والتدبّر.", textEn: "care for tajweed, tarteel and reflection." },
    ],
    ctaAr: "تعرّف علينا أكثر",
    ctaEn: "Learn more about us",
  },
  word: {
    titleAr: "كلمة إدارة المقرأة",
    titleEn: "A word from the academy",
    textAr: "نرحّب بكم في أكاديمية و مقرأة الإسراء العالمية، ونسأل الله أن يجعلها منارةً لخدمة كتابه الكريم وأهله، وأن يبارك في معلّميها وطلابها.",
    textEn: "We welcome you to Al-Israa Global Quran Academy. We ask Allah to make it a beacon for serving His Book and its people, and to bless its teachers and students.",
  },
  vision: {
    titleAr: "الرؤية والرسالة والأهداف",
    titleEn: "Vision, Mission & Goals",
    cards: [
      { id: "vision", titleAr: "الرؤية", titleEn: "Vision", bodyAr: "أن تكون أكاديمية و مقرأة الإسراء العالمية منصةً رائدةً في تعليم القرآن الكريم عن بُعد، تُسهم في نشر كتاب الله وإتقانه والعمل به.", bodyEn: "For Al-Israa Global Quran Academy to be a leading platform in teaching the Quran remotely, contributing to spreading the Book of Allah, mastering it, and acting upon it." },
      { id: "mission", titleAr: "الرسالة", titleEn: "Mission", bodyAr: "تقديم تعليمٍ قرآنيٍّ إلكترونيٍّ متميّزٍ وآمن، يراعي الضوابط الشرعية والتربوية، ويُيسّر تعلّم القرآن الكريم لجميع الفئات.", bodyEn: "Providing distinguished, safe online Quran education that observes Shariah and educational standards, easing Quran learning for everyone." },
      { id: "goals", titleAr: "الأهداف", titleEn: "Goals", bodyAr: "تمكين أفراد المجتمع من تعلّم القرآن الكريم تلاوةً وحفظًا وإتقانًا، وتيسير التعليم القرآني عن بُعد، وإعداد جيلٍ متّصلٍ بكتاب الله.", bodyEn: "Empowering people to learn the Quran in recitation, memorization, and mastery, easing remote learning, and raising a generation connected to the Book of Allah." },
    ],
  },
  programs: {
    titleAr: "ماذا نقدّم",
    titleEn: "What we offer",
    items: [
      { id: "p1", ar: "برنامج حفظ ومراجعة القرآن الكريم لجميع الأعمار", en: "Quran memorization and revision for all ages", arT: "حفظ كتاب الله ومراجعته بخطط تناسب جميع الأعمار والمستويات.", enT: "Memorize and revise the Quran with plans suited to all ages and levels." },
      { id: "p2", ar: "برنامج تحسين تلاوة وأحكام التجويد", en: "Recitation improvement and tajweed", arT: "تحسين التلاوة وضبط المخارج مع دراسة أحكام التجويد نظريًا وعمليًا.", enT: "Improve recitation and articulation with theoretical and practical tajweed." },
      { id: "p3", ar: "إجازات بالسند المتصل", en: "Ijazah with connected chain", arT: "إجازاتٌ متّصلةُ السند إلى النبي ﷺ للمتقنين بعد استيفاء المتطلّبات.", enT: "Ijazahs with a connected chain to the Prophet ﷺ for proficient students." },
      { id: "p4", ar: "محاضرات في القرآن وعلومه", en: "Lectures in the Quran and its sciences", arT: "محاضراتٌ علميةٌ في القرآن الكريم وعلومه لطلاب العلم.", enT: "Scholarly lectures on the Quran and its sciences." },
      { id: "p5", ar: "دورات في التفسير", en: "Tafsir courses", arT: "دوراتٌ منهجيةٌ في تفسير القرآن الكريم.", enT: "Structured courses in Quranic exegesis (tafsir)." },
    ],
  },
  features: {
    titleAr: "مزايا أكاديمية و مقرأة الإسراء العالمية",
    titleEn: "Our academy's advantages",
    items: [
      { id: "f1", ar: "تعليمٌ عن بُعد عبر منصةٍ إلكترونيةٍ تفاعليةٍ آمنة.", en: "Remote learning via a safe, interactive online platform." },
      { id: "f2", ar: "مرونةٌ في الأوقات تناسب مختلف الفئات.", en: "Flexible timings suited to all groups." },
      { id: "f3", ar: "معلّمون ومعلّماتٌ مؤهّلون ومجازون.", en: "Qualified, certified male and female teachers." },
      { id: "f4", ar: "تعليمٌ قرآنيٌّ بإشرافٍ معتمدٍ وشهاداتٌ موثّقة.", en: "Accredited Quran education with certified diplomas." },
      { id: "f5", ar: "يمكنك التسجيل من مكانك أينما كنت.", en: "Register from wherever you are." },
      { id: "f6", ar: "خططٌ تعليميةٌ واضحة (حفظ، مراجعة، تصحيح).", en: "Clear learning plans (memorize - revise - correct)." },
      { id: "f7", ar: "بيئةٌ تعليميةٌ منضبطةٌ تراعي الضوابط الشرعية.", en: "A disciplined environment observing Shariah guidelines." },
      { id: "f8", ar: "متابعةٌ وتقاريرٌ دوريةٌ لمستوى الطلاب.", en: "Ongoing follow-up and periodic student reports." },
    ],
  },
  teachers: {
    eyebrowAr: "معلّمونا",
    eyebrowEn: "Our teachers",
    titleAr: "نخبةٌ من المعلّمين المجازين",
    titleEn: "A select group of certified teachers",
    leadAr: "صفوةٌ من أهل القرآن، جمعوا بين الإجازة العالية والخبرة التربوية والرفق بالطلاب.",
    leadEn: "An elite of Quran people who combine high ijazah, educational experience and kindness to students.",
    items: [],
  },
  projects: {
    eyebrowAr: "مشاريعنا",
    eyebrowEn: "Our projects",
    titleAr: "مبادراتٌ في خدمة القرآن",
    titleEn: "Initiatives serving the Quran",
    leadAr: "مشاريع ومبادراتٌ تنشر كتاب الله وتدعم أهله في كل مكان.",
    leadEn: "Projects and initiatives that spread the Book of Allah and support its people everywhere.",
    items: [
      { id: "pr1", icon: "🌍", ar: "حلقاتٌ حول العالم", en: "Circles around the world", arT: "حلقاتٌ مباشرةٌ تربط طلاب القرآن في مختلف الدول بمعلّمين مجازين.", enT: "Live circles connecting Quran students across countries with certified teachers.", tag: "مستمر", tagEn: "Ongoing" },
      { id: "pr2", icon: "🎓", ar: "كفالة طالب قرآن", en: "Sponsor a Quran student", arT: "ساهم في تعليم طالبٍ محتاجٍ ونيله الإجازة عبر برنامج الكفالة.", enT: "Help a student in need learn and earn an ijazah through our sponsorship program.", tag: "تبرّع", tagEn: "Donate" },
      { id: "pr3", icon: "📖", ar: "مشروع الإجازات", en: "Ijazah project", arT: "إعداد جيلٍ من حملة الإجازات المتّصلة بالسند إلى النبي ﷺ.", enT: "Preparing a generation of ijazah holders with chains back to the Prophet ﷺ.", tag: "متقدّم", tagEn: "Advanced" },
      { id: "pr4", icon: "👧", ar: "براعم القرآن", en: "Quran buds (kids)", arT: "مشروعٌ متخصّصٌ لتأهيل الأطفال في الحفظ والتلاوة بأسلوبٍ محبّب.", enT: "A dedicated project preparing children in memorization and recitation.", tag: "أطفال", tagEn: "Kids" },
      { id: "pr5", icon: "🤝", ar: "إعداد المعلّمين", en: "Teacher development", arT: "دوراتٌ لتأهيل المعلّمين والمعلّمات في التعليم والتلقين والإقراء.", enT: "Courses to qualify teachers in instruction and Quran teaching methods.", tag: "تطوير", tagEn: "Development" },
      { id: "pr6", icon: "💡", ar: "مبادرة رمضان", en: "Ramadan initiative", arT: "برامج مكثّفةٌ في رمضان للختمات والمراجعة والمجالس القرآنية.", enT: "Intensive Ramadan programs for completions, revision, and Quran gatherings.", tag: "موسمي", tagEn: "Seasonal" },
    ],
  },
  management: {
    eyebrowAr: "القائمون عليها",
    eyebrowEn: "The team",
    titleAr: "إدارة المقرأة",
    titleEn: "Academy management",
    subtitleAr: "فريق الإدارة القائم على سير العمل وجودة التعليم في أكاديمية و مقرأة الإسراء العالمية.",
    subtitleEn: "The management team overseeing the workflow and teaching quality at Al-Israa Global Quran Academy.",
  },
  faq: {
    eyebrowAr: "الأسئلة الشائعة",
    eyebrowEn: "FAQ",
    titleAr: "إجاباتٌ عن تساؤلاتك",
    titleEn: "Answers to your questions",
    leadAr: "أكثر الأسئلة شيوعًا حول الانضمام والدراسة في المقرأة.",
    leadEn: "The most common questions about joining and studying at the academy.",
    items: [
      { id: "q1", ar: "كيف أسجّل في المقرأة؟", en: "How do I register?", arA: "اضغط على «سجّل الآن» في الأعلى، واملأ بياناتك، وسيتواصل معك فريقنا لتحديد مستواك واختيار البرنامج المناسب.", enA: "Click “Register” at the top, fill in your details, and our team will contact you to assess your level and choose the right program." },
      { id: "q2", ar: "هل الحلقات مجانية؟", en: "Are the circles free?", arA: "نوفّر حلقاتٍ مجانيةً ضمن برامج محدّدة، إضافةً إلى برامج برسومٍ رمزية. تواصل معنا لمعرفة التفاصيل.", enA: "We offer free circles within specific programs, plus low-cost programs. Contact us for details." },
      { id: "q3", ar: "ما المتطلّبات التقنية للحضور؟", en: "What do I need to attend?", arA: "تحتاج فقط إلى اتصالٍ بالإنترنت وجهازٍ (هاتف أو حاسوب) وتطبيق الاجتماعات الذي يصلك رابطه قبل الحلقة.", enA: "You only need an internet connection, a device (phone/computer), and the meeting app whose link is sent before the circle." },
      { id: "q4", ar: "هل تمنحون إجازةً بالسند؟", en: "Do you grant an ijazah with chain?", arA: "نعم، للطلاب المتقنين إجازاتٌ متّصلةُ السند إلى النبي ﷺ في الروايات المعتمدة بعد اجتياز المتطلّبات.", enA: "Yes. Proficient students receive ijazahs with a chain to the Prophet ﷺ in accredited narrations after meeting the requirements." },
      { id: "q5", ar: "هل يوجد برنامجٌ للأطفال والنساء؟", en: "Is there a program for kids and women?", arA: "نعم، لدينا حلقاتٌ مخصّصةٌ للأطفال وأخرى للأخوات على يد معلّماتٍ مجازاتٍ في بيئةٍ مناسبة.", enA: "Yes, we have dedicated circles for children and others for sisters with certified female teachers." },
      { id: "q6", ar: "كيف تُحتسب نسبة الإنجاز والشهادة؟", en: "How are progress and certificates handled?", arA: "يسجّل المعلّم إنجازك بعد كل لقاء، وتظهر نسبتك في ملفك، وعند الإتمام يُصدر لك مدير المقرأة شهادةً معتمدة.", enA: "Your teacher logs your progress after each session; your percentage appears in your file, and upon completion the manager issues an accredited certificate." },
    ],
  },
  ...EXTRA_HOME_CONTENT,
};

const LIST_KEYS = ["stats", "bullets", "cards", "items", "sections", "features", "perks", "programOptions", "quotes", "quick"];

/** نص من كتلة سياسات/لوائح */
export function blockText(block, key, en) {
  if (!block) return "";
  const primary = en ? key + "En" : key + "Ar";
  const fallback = en ? key + "Ar" : key + "En";
  return String(block[primary] || block[fallback] || block[key] || "").trim();
}

/** قائمة من كتلة (عربي/إنجليزي) */
export function blockList(block, en) {
  const list = en ? (block.itemsEn || block.itemsAr) : (block.itemsAr || block.itemsEn);
  return Array.isArray(list) ? list : [];
}

export function homeSectionLabel(id) {
  return HOME_SECTIONS.find((s) => s.id === id)?.ar || id;
}

/** نص عربي/إنجليزي من كائن القسم */
export function homeText(section, key, en, home) {
  const s = home?.[section] || {};
  const primary = en ? key + "En" : key + "Ar";
  const fallback = en ? key + "Ar" : key + "En";
  return String(s[primary] || s[fallback] || "").trim();
}

export function mergeHomeContent(saved) {
  const out = JSON.parse(JSON.stringify(DEFAULT_HOME_CONTENT));
  if (!saved || typeof saved !== "object") {
    if (out.register) out.register.programOptions = mergeProgramOptions(out.register.programOptions);
    return fixArabicObjectStrings(out);
  }
  for (const sectionId of Object.keys(out)) {
    const patch = saved[sectionId];
    if (!patch || typeof patch !== "object") continue;
    out[sectionId] = { ...out[sectionId], ...patch };
    for (const lk of LIST_KEYS) {
      if (Array.isArray(patch[lk])) out[sectionId][lk] = patch[lk];
    }
  }
  if (out.register) {
    out.register.programOptions = mergeProgramOptions(out.register.programOptions);
  }
  if (out.programs) {
    const savedItems = Array.isArray(out.programs.items) ? out.programs.items : [];
    const defaults = DEFAULT_HOME_CONTENT.programs.items;
    out.programs.items = defaults.map((d) => {
      const hit = savedItems.find((s) => s && String(s.ar || "").trim() === d.ar);
      return hit ? { ...d, ...hit, id: d.id, ar: d.ar } : d;
    });
  }
  return fixArabicObjectStrings(out);
}

/** دمج إعدادات قديمة عند أول استخدام */
export function migrateHomeFromSettings(settings, base) {
  const out = mergeHomeContent(base);
  if (!settings || typeof settings !== "object") return out;
  if (settings.academyName) out.hero.titleAr = settings.academyName;
  if (settings.tagline) out.hero.subtitleAr = settings.tagline;
  if (settings.aboutWordTitle) out.word.titleAr = settings.aboutWordTitle;
  if (settings.aboutWordText) out.word.textAr = settings.aboutWordText;
  if (settings.mgmtEyebrow) out.management.eyebrowAr = settings.mgmtEyebrow;
  if (settings.mgmtTitle) out.management.titleAr = settings.mgmtTitle;
  if (settings.mgmtSubtitle) out.management.subtitleAr = settings.mgmtSubtitle;
  return out;
}

export function notifyHomeUpdate() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("israa-home-update"));
}
