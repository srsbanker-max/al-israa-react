import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const PROJECTS = [
  { icon: "🌍", ar: "حلقاتٌ حول العالم", en: "Circles around the world", arT: "حلقاتٌ مباشرةٌ تربط طلاب القرآن في مختلف الدول بمعلّمين مجازين.", enT: "Live circles connecting Quran students across countries with certified teachers.", tag: "مستمر", tagEn: "Ongoing" },
  { icon: "🎓", ar: "كفالة طالب قرآن", en: "Sponsor a Quran student", arT: "ساهم في تعليم طالبٍ محتاجٍ ونيله الإجازة عبر برنامج الكفالة.", enT: "Help a student in need learn and earn an ijazah through our sponsorship program.", tag: "تبرّع", tagEn: "Donate" },
  { icon: "📖", ar: "مشروع الإجازات", en: "Ijazah project", arT: "إعداد جيلٍ من حملة الإجازات المتّصلة بالسند إلى النبي ﷺ.", enT: "Preparing a generation of ijazah holders with chains back to the Prophet ﷺ.", tag: "متقدّم", tagEn: "Advanced" },
  { icon: "👧", ar: "براعم القرآن", en: "Quran buds (kids)", arT: "مشروعٌ متخصّصٌ لتأهيل الأطفال في الحفظ والتلاوة بأسلوبٍ محبّب.", enT: "A dedicated project preparing children in memorization and recitation.", tag: "أطفال", tagEn: "Kids" },
  { icon: "🤝", ar: "إعداد المعلّمين", en: "Teacher development", arT: "دوراتٌ لتأهيل المعلّمين والمعلّمات في التعليم والتلقين والإقراء.", enT: "Courses to qualify teachers in instruction and Quran teaching methods.", tag: "تطوير", tagEn: "Development" },
  { icon: "💡", ar: "مبادرة رمضان", en: "Ramadan initiative", arT: "برامج مكثّفةٌ في رمضان للختمات والمراجعة والمجالس القرآنية.", enT: "Intensive Ramadan programs for completions, revision, and Quran gatherings.", tag: "موسمي", tagEn: "Seasonal" },
];

export default function Projects() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="projects" className="section projects-sec">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Our projects" : "مشاريعنا"}</span>
          <h2 className="section__title">{en ? "Initiatives serving the Quran" : "مبادراتٌ في خدمة القرآن"}</h2>
          <p className="section__lead">{en ? "Projects and initiatives that spread the Book of Allah and support its people everywhere." : "مشاريع ومبادراتٌ تنشر كتاب الله وتدعم أهله في كل مكان."}</p>
        </Reveal>
        <div className="cards">
          {PROJECTS.map((p) => (
            <Reveal as="article" className="card project-card" key={p.en}>
              <div className="card__icon">{p.icon}</div>
              <span className="project-card__tag">{en ? p.tagEn : p.tag}</span>
              <h3 className="card__title">{en ? p.en : p.ar}</h3>
              <p className="card__text">{en ? p.enT : p.arT}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
