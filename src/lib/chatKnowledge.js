/* بناء سياق الموقع لمساعد ChatGPT — يُستخدم كمصدر وحيد للإجابات */
import Store from "./store.js";
import { mergeHomeContent } from "./homeContent.js";

function pick(en, ar, enAlt) {
  return (en ? (enAlt || ar) : ar) || "";
}

function addLines(lines, title, items, fmt) {
  if (!items?.length) return;
  lines.push(`\n## ${title}`);
  items.slice(0, 24).forEach((it, i) => lines.push(`${i + 1}. ${fmt(it)}`));
}

export function buildChatKnowledge(en = false) {
  const settings = Store.getSettings();
  const home = mergeHomeContent(Store.getHomeContent());
  const lines = [];

  lines.push("# معلومات المقرأة / Academy info");
  lines.push(`الاسم / Name: ${settings.academyName || "أكاديمية و مقرأة الإسراء العالمية"}`);
  lines.push(`الوصف / Tagline: ${pick(en, settings.tagline, home.hero?.subtitleEn)}`);
  lines.push(`البريد / Email: ${settings.email || "—"}`);
  lines.push(`الهاتف / Phone: ${settings.phone || "—"}`);
  lines.push(`الموقع / Location: ${settings.location || "—"}`);
  lines.push(`التسجيل / Registration: ${settings.registrationOpen !== false ? (en ? "Open" : "مفتوح") : (en ? "Closed" : "مغلق")}`);
  if (settings.whatsapp) lines.push(`واتساب / WhatsApp: ${settings.whatsapp}`);
  if (settings.facebook) lines.push(`فيسبوك / Facebook: ${settings.facebook}`);
  if (settings.instagram) lines.push(`إنستغرام / Instagram: ${settings.instagram}`);
  if (settings.telegram) lines.push(`تيليغرام / Telegram: ${settings.telegram}`);
  if (settings.liveLink) {
    lines.push(`الحلقة المباشرة / Live: ${settings.liveTitle || ""} — ${settings.liveTopic || ""} — ${settings.liveTeacher || ""}`);
  }

  const programs = home.programs?.items || [];
  addLines(lines, en ? "Programs" : "البرامج", programs, (p) =>
    `${pick(en, p.ar, p.en)}: ${pick(en, p.arT, p.enT)}`);

  const features = home.features?.items || [];
  addLines(lines, en ? "Features" : "المزايا", features, (f) => pick(en, f.ar, f.en));

  const teachers = home.teachers?.items || [];
  addLines(lines, en ? "Teachers" : "المعلّمون", teachers, (t) =>
    `${pick(en, t.name, t.nameEn)} — ${pick(en, t.role, t.roleEn)}: ${pick(en, t.bio, t.bioEn)}`);

  const projects = home.projects?.items || [];
  addLines(lines, en ? "Projects" : "المشاريع", projects, (p) =>
    `${pick(en, p.ar, p.en)}: ${pick(en, p.arT, p.enT)}`);

  const faq = home.faq?.items || [];
  addLines(lines, en ? "FAQ" : "الأسئلة الشائعة", faq, (q) =>
    `س: ${pick(en, q.ar, q.en)} | ج: ${pick(en, q.arA, q.enA)}`);

  const mgmt = Store.getManagement().slice(0, 12);
  addLines(lines, en ? "Management" : "الإدارة", mgmt, (m) =>
    `${m.name || ""} — ${m.role || ""}${m.phone ? " — " + m.phone : ""}`);

  const schedule = Store.getSchedule().slice(0, 30);
  addLines(lines, en ? "Weekly schedule" : "الجدول الأسبوعي", schedule, (s) =>
    `${s.day || ""} ${s.time || ""}: ${s.title || ""} (${s.type || ""}) — ${s.teacher || ""} — ${s.program || ""}`);

  const blog = Store.getBlog().slice(0, 8);
  addLines(lines, en ? "Blog posts" : "المدوّنة", blog, (b) =>
    `${pick(en, b.titleAr || b.title, b.titleEn || b.title)}: ${String(pick(en, b.excerptAr || b.excerpt, b.excerptEn || b.excerpt)).slice(0, 120)}`);

  const reflections = Store.getQuranReflections().slice(0, 8);
  addLines(lines, en ? "Quranic reflections" : "تأملات قرآنية", reflections, (r) =>
    `${pick(en, r.ar, r.en)}: ${String(pick(en, r.arT, r.enT)).slice(0, 100)}`);

  const memorizers = Store.getMemorizerSamples().slice(0, 8);
  addLines(lines, en ? "Samples from academy memorizers" : "نماذج من حفاظ المقرأة", memorizers, (r) =>
    `${pick(en, r.ar, r.en)}: ${String(pick(en, r.arT, r.enT)).slice(0, 100)}`);

  const isnad = Store.getIsnadReadings().slice(0, 8);
  addLines(lines, en ? "Readings in the connected isnad" : "قراءات في السند المتصل", isnad, (r) =>
    `${pick(en, r.ar, r.en)}: ${String(pick(en, r.arT, r.enT)).slice(0, 100)}`);

  lines.push(`\n## ${en ? "Site sections" : "أقسام الموقع"}`);
  lines.push(en
    ? "About, Statistics, Programs, Teachers, Schedule, Registration, Reviews, FAQ, Library, Memorization mushaf, Ten qira'at mushaf, Uthmani mushaf with qira'at, Usul and biographies of the reciters, Self muhaffiz, Quranic reflections, Samples from academy memorizers, Readings in the connected isnad, Blog, Media, Contact, Honor board, Regulations, Policies, Privacy Policy."
    : "عن المقرأة، الإحصائيات، البرامج، المعلّمون، الجدول، التسجيل، التقييمات، الأسئلة الشائعة، المكتبة، القرآن المحفظ، مصحف القراءات العشر، المصحف العثماني بالقراءات، أصول وتراجم القراء، المحفّظ الآلي، تأملات قرآنية، نماذج من حفاظ المقرأة، قراءات في السند المتصل، المدوّنة، المركز الإعلامي، التواصل، لوحة الشرف، اللوائح، سياسة الخصوصية.");
  lines.push(en
    ? "Statistics (under About): student counts, recitation faces, weekly reciters, memorizers, circles, and a world map of countries. Numbers are edited by the general supervisor and deputy."
    : "الإحصائيات (ضمن عن المقرأة): أعداد الطلاب، الأوجه المسمّعة، المسمّعين أسبوعياً، الحفاظ، الحلقات، وخريطة الدول. يعدّل الأرقام المشرف العام ونائبه.");

  lines.push(en
    ? "\nFees: students may have financial dues (ILS/shekel) shown in their personal panel after login."
    : "\nالرسوم: قد تظهر مستحقات مالية للطلاب (بالشيكل ₪) في لوحتهم الشخصية بعد تسجيل الدخول.");

  return lines.join("\n").slice(0, 12000);
}

/** إجابة محلية عند تعذّر ChatGPT — مطابقة بسيطة مع الأسئلة الشائعة */
export function offlineChatAnswer(question, en = false) {
  const home = mergeHomeContent(Store.getHomeContent());
  const faq = home.faq?.items || [];
  const q = String(question || "").trim().toLowerCase();
  if (!q) return null;

  for (const item of faq) {
    const ar = String(item.ar || "").toLowerCase();
    const enQ = String(item.en || "").toLowerCase();
    if (q.includes(ar.slice(0, 8)) || (enQ && q.includes(enQ.slice(0, 8)))) {
      return en ? (item.enA || item.arA) : item.arA;
    }
  }

  if (/تسج|register|signup|join/.test(q)) {
    return en
      ? "Click “Register” at the top, fill in your details, and our team will contact you."
      : "اضغط «سجّل الآن» في أعلى الموقع واملأ بياناتك، وسيتواصل معك فريقنا.";
  }
  if (/جدول|schedule|time|موعد/.test(q)) {
    return en
      ? "You'll find all session times in the “Schedule” section on the homepage."
      : "تجد مواعيد الحلقات والدروس في قسم «الجدول» على الصفحة الرئيسية.";
  }
  if (/إحصائ|احصائ|stats|statistic|خريط|تسميع|حفاظ/.test(q)) {
    return en
      ? "Open “Statistics” under Academy on the homepage. You will see student counts, recitation figures, memorizers, and a world map of countries. Supervisors edit the numbers from the admin panel."
      : "افتح «إحصائيات» ضمن قائمة المقرأة في الصفحة الرئيسية. ستجد أعداد الطلاب والتسميع والحفاظ وخريطة الدول. يعدّلها المشرف العام ونائبه من لوحة الإدارة.";
  }
  if (/تقييم|رأي|review|rate|نجوم/.test(q)) {
    return en
      ? "Click the gold star next to the bell, or open Reviews on the homepage. You can submit a rating and it appears publicly with the overall score."
      : "اضغط النجمة الذهبية بجانب الجرس، أو افتح قسم التقييم في الصفحة الرئيسية. يمكنك إرسال تقييمك فيظهر للعموم مع نتيجة التقييم.";
  }
  if (/برنامج|program|رسوم|fee|cost|price/.test(q)) {
    return en
      ? "See the “Programs” section for our offerings. Some programs are free, others have symbolic fees."
      : "اطّلع على قسم «البرامج» لمعرفة ما نقدّمه. بعض البرامج مجانية وبعضها برسوم رمزية.";
  }

  return en
    ? "I can only help with questions about Al-Israa Academy. Please use WhatsApp or the contact form for other inquiries."
    : "أستطيع المساعدة فقط فيما يتعلق بأكاديمية و مقرأة الإسراء. للاستفسارات الأخرى تواصل معنا عبر واتساب أو نموذج التواصل.";
}
