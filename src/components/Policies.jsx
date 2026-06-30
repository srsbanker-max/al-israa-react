import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const SECTIONS = [
  {
    ar: "أولًا: رسالة المقرأة ومنهجها", en: "First: The academy's message and approach",
    introAr: "مقرأة الإسراء العالمية مختصّةٌ بتعليم القرآن الكريم فقط، يقتصر دورها على:",
    introEn: "Al-Israa Global Quran Academy specializes in teaching the Holy Quran only. Its role is limited to:",
    itemsAr: ["تعليم التلاوة الصحيحة.", "إتقان أحكام التجويد.", "الحفظ والمراجعة.", "توفير الدعم بالهدايا والتحفيز للمستفيد ليتعلّم وفق بيئةٍ جاذبةٍ مشجّعةٍ للإنجاز."],
    itemsEn: ["Teaching correct recitation.", "Mastering tajweed rules.", "Memorization and revision.", "Providing support and motivation within an encouraging environment."],
    noteAr: "يُمنع الخروج عن هذا الإطار، ويكون ما يتعلّق بالتدبّر أو التفسير بالرجوع إلى المصادر الموثوقة المعتمدة.",
    noteEn: "Going beyond this scope is not allowed; reflection and tafsir matters refer to trusted, accredited sources.",
  },
  {
    ar: "ثانيًا: آلية التسجيل", en: "Second: Registration process",
    introAr: "يتمّ التسجيل حصريًا عبر رابط المقرأة الرسمي وتعبئة البيانات المطلوبة. لا يُعتدّ بأي تسجيلٍ يتمّ من خارج المنصة.",
    introEn: "Registration is done exclusively via the academy's official link by filling in the required data. No registration done outside the platform is recognized.",
  },
  {
    ar: "ثالثًا: الضوابط العامة", en: "Third: General rules",
    introAr: "الحلقات مخصّصةٌ لتعليم القرآن الكريم فقط.",
    introEn: "Circles are dedicated to teaching the Holy Quran only.",
    subAr: "يُمنع منعًا باتًّا:", subEn: "Strictly prohibited:",
    itemsAr: ["إرسال أي رسائل أو محتوى لا علاقة له بالحلقة.", "التواصل الخاص بين الأعضاء لغير أغراض التعليم."],
    itemsEn: ["Sending any messages or content unrelated to the circle.", "Private contact between members for non-educational purposes."],
  },
  {
    ar: "رابعًا: الالتزام والمتابعة", en: "Fourth: Commitment and follow-up",
    itemsAr: ["الالتزام بالإنجاز اليومي قدر المستطاع.", "رفع تقرير التسميع عبر المنصة بعد الانتهاء.", "الالتزام بالحضور في الوقت المحدّد أو التسميع بمقطعٍ صوتي.", "إبلاغ المعلّم أو إدارة المقرأة عند التغيّب بعذرٍ مناسب."],
    itemsEn: ["Daily progress as much as possible.", "Submitting the recitation report via the platform after each session.", "Attending on time or reciting via an audio clip.", "Notifying the teacher or administration when absent with a valid excuse."],
  },
  {
    ar: "خامسًا: صحة البيانات", en: "Fifth: Data accuracy",
    itemsAr: ["يُشترط تسجيل الاسم ثلاثيًّا صحيحًا.", "إدخال بريدٍ إلكترونيٍّ ورقم جوّالٍ صحيحين.", "يتحمّل المسجّل كامل المسؤولية عن صحة البيانات المُدخلة."],
    itemsEn: ["A correct full (three-part) name is required.", "Entering a valid email and mobile number.", "The registrant bears full responsibility for the accuracy of the entered data."],
  },
  {
    ar: "سادسًا: الدعم والرعاية", en: "Sixth: Support and sponsorship",
    introAr: "تتيح المقرأة إمكانية دعمها والمساهمة في استمرارها عبر قنوات الدعم المعتمدة لدى إدارة المقرأة لخدمة تعليم القرآن الكريم.",
    introEn: "The academy allows supporting and contributing to its continuity through its approved channels in service of Quran education.",
  },
  {
    ar: "سابعًا: الملاحظات والمقترحات", en: "Seventh: Feedback and suggestions",
    introAr: "يسعد إدارة المقرأة استقبال الملاحظات والاقتراحات والاستفسارات عبر التواصل المباشر مع إدارة المقرأة. نتشرّف بخدمتكم.",
    introEn: "The administration is glad to receive feedback, suggestions, and inquiries through direct contact. We are honored to serve you.",
  },
];

export default function Policies() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="policies" className="section policies">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <div className="policies__badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18M5 7h14M7 7l-3 6a3 3 0 0 0 6 0L7 7Zm10 0-3 6a3 3 0 0 0 6 0l-3-6ZM8 21h8"/></svg>
          </div>
          <h2 className="section__title">{en ? "Regulations & Policies" : "اللوائح والسياسات"}</h2>
          <p className="section__lead">{en ? "The comprehensive reference for the academy's organizational regulations and approved policies." : "المرجع الشامل للوائح التنظيمية والسياسات المعتمدة في مقرأة الإسراء العالمية."}</p>
        </Reveal>

        <Reveal className="policies__card">
          <div className="policies__pill">{en ? "Admission & Registration Terms (Registration Agreement)" : "شروط القبول والتسجيل (اتفاقية التسجيل)"}</div>

          {SECTIONS.map((s) => (
            <div className="policies__block" key={s.en}>
              <h3 className="policies__h">{en ? s.en : s.ar}</h3>
              {(en ? s.introEn : s.introAr) && <p className="policies__p">{en ? s.introEn : s.introAr}</p>}
              {s.itemsAr && !s.subAr && (
                <ul className="policies__list">{(en ? s.itemsEn : s.itemsAr).map((it, i) => <li key={i}>{it}</li>)}</ul>
              )}
              {s.subAr && (
                <>
                  <p className="policies__sub">{en ? s.subEn : s.subAr}</p>
                  <ul className="policies__list">{(en ? s.itemsEn : s.itemsAr).map((it, i) => <li key={i}>{it}</li>)}</ul>
                </>
              )}
              {(en ? s.noteEn : s.noteAr) && <p className="policies__note">{en ? s.noteEn : s.noteAr}</p>}
            </div>
          ))}

          <div className="policies__closing">
            <strong>✦ {en ? "Al-Israa .. towards a more beautiful life with the Quran" : "الإسراء .. للوصول إلى أجمل حياةٍ مع القرآن"}</strong>
            <span>{en ? "All rights reserved to Al-Israa Global Quran Academy" : "جميع الحقوق محفوظة لمقرأة الإسراء العالمية"}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
