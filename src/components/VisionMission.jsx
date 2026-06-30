import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const ICONS = {
  vision: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ),
  mission: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /><path d="M9 7h7M9 11h7" />
    </svg>
  ),
  goals: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  ),
};

export default function VisionMission({ settings = {} }) {
  const { lang } = useApp();
  const en = lang === "en";
  const name = en ? "Al-Israa Global Quran Academy" : (settings.academyName || "مقرأة الإسراء العالمية");

  const CARDS = [
    {
      key: "vision", icon: ICONS.vision, ar: "الرؤية", enT: "Vision",
      arBody: `أن تكون ${settings.academyName || "مقرأة الإسراء العالمية"} منصةً رائدةً في تعليم القرآن الكريم عن بُعد، تُسهم في نشر كتاب الله وإتقانه والعمل به.`,
      enBody: `For ${name} to be a leading platform in teaching the Quran remotely, contributing to spreading the Book of Allah, mastering it, and acting upon it.`,
    },
    {
      key: "mission", icon: ICONS.mission, ar: "الرسالة", enT: "Mission",
      arBody: "تقديم تعليمٍ قرآنيٍّ إلكترونيٍّ متميّزٍ وآمن، يراعي الضوابط الشرعية والتربوية، ويُيسّر تعلّم القرآن الكريم لجميع الفئات.",
      enBody: "Providing distinguished, safe online Quran education that observes Shariah and educational standards, easing Quran learning for everyone.",
    },
    {
      key: "goals", icon: ICONS.goals, ar: "الأهداف", enT: "Goals",
      arBody: "تمكين أفراد المجتمع من تعلّم القرآن الكريم تلاوةً وحفظًا وإتقانًا، وتيسير التعليم القرآني عن بُعد، وإعداد جيلٍ متّصلٍ بكتاب الله.",
      enBody: "Empowering people to learn the Quran in recitation, memorization, and mastery, easing remote learning, and raising a generation connected to the Book of Allah.",
    },
  ];

  return (
    <section id="vision" className="section vmgoals">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <h2 className="section__title">{en ? "Vision, Mission & Goals" : "الرؤية والرسالة والأهداف"}</h2>
          <div className="vmgoals__divider"><span>۝</span></div>
        </Reveal>
        <div className="cards vmgoals__cards">
          {CARDS.map((c) => (
            <Reveal as="article" className="card vmgoals__card" key={c.key}>
              <div className="vmgoals__icon">{c.icon}</div>
              <h3 className="card__title">{en ? c.enT : c.ar}</h3>
              <p className="card__text">{en ? c.enBody : c.arBody}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
