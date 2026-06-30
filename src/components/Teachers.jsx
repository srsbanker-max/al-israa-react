import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const TEACHERS = [
  { a: "أ", name: "الشيخ أحمد الإسراء", nameEn: "Sheikh Ahmad Al-Israa", role: "مُجاز بالقراءات العشر", roleEn: "Certified in the ten readings", bio: "خبرة تزيد عن عشرين عامًا في الإقراء والإجازة بالسند المتّصل.", bioEn: "Over twenty years of experience in teaching and granting ijazah with a connected chain." },
  { a: "م", name: "الشيخ محمود القدسي", nameEn: "Sheikh Mahmoud Al-Qudsi", role: "مُجاز برواية حفص", roleEn: "Certified in Hafs narration", bio: "متخصّص في تصحيح التلاوة وتأسيس المبتدئين بأسلوبٍ ميسّر.", bioEn: "Specialized in correcting recitation and grounding beginners with an easy approach." },
  { a: "س", name: "الأستاذة سارة النور", nameEn: "Ustadha Sara Al-Noor", role: "مُجازة في الحفظ والتجويد", roleEn: "Certified in memorization and tajweed", bio: "مشرفةٌ على حلقات الأخوات والأطفال بخبرةٍ تربويةٍ متميّزة.", bioEn: "Supervises the sisters' and children's circles with distinguished educational experience." },
  { a: "ع", name: "الشيخ عبدالرحمن طه", nameEn: "Sheikh Abdulrahman Taha", role: "مُجاز بالقراءات", roleEn: "Certified in the readings", bio: "معلّمٌ للقراءات المتواترة لطلاب المستوى المتقدّم والمنتهي.", bioEn: "Teaches the mutawatir readings for advanced and finishing students." },
];

export default function Teachers() {
  const { lang } = useApp();
  const en = lang === "en";

  return (
    <section id="teachers" className="section teachers">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Our teachers" : "معلّمونا"}</span>
          <h2 className="section__title">{en ? "A select group of certified teachers" : "نخبةٌ من المعلّمين المجازين"}</h2>
          <p className="section__lead">{en ? "An elite of Quran people who combine high ijazah, educational experience and kindness to students." : "صفوةٌ من أهل القرآن، جمعوا بين الإجازة العالية والخبرة التربوية والرفق بالطلاب."}</p>
        </Reveal>
        <div className="teachers__grid">
          {TEACHERS.map((t) => (
            <Reveal as="article" className="teacher" key={t.name}>
              <div className="teacher__avatar">{t.a}</div>
              <h3 className="teacher__name">{en ? t.nameEn : t.name}</h3>
              <p className="teacher__role">{en ? t.roleEn : t.role}</p>
              <p className="teacher__bio">{en ? t.bioEn : t.bio}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
