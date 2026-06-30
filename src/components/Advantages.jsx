import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const I = {
  remote: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>,
  clock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>,
  teacher: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>,
  cert: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V10l7-5 7 5v11"/><path d="M9 21v-6h6v6"/></svg>,
  globe: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"/></svg>,
  plan: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 7 2 2 3-3M3 13l2 2 3-3M3 19l2 2 3-3M13 7h8M13 13h8M13 19h8"/></svg>,
  mosque: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2c2 2.5 4 4 4 6a4 4 0 0 1-8 0c0-2 2-3.5 4-6Z"/><path d="M4 21v-7a3 3 0 0 1 3-3M20 21v-7a3 3 0 0 0-3-3M4 21h16M10 21v-3a2 2 0 0 1 4 0v3"/></svg>,
  report: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="m7 14 3-3 3 3 5-6"/></svg>,
};

const ITEMS = [
  { icon: I.remote, ar: "تعليمٌ عن بُعد عبر منصةٍ إلكترونيةٍ تفاعليةٍ آمنة.", en: "Remote learning via a safe, interactive online platform." },
  { icon: I.clock, ar: "مرونةٌ في الأوقات تناسب مختلف الفئات.", en: "Flexible timings suited to all groups." },
  { icon: I.teacher, ar: "معلّمون ومعلّماتٌ مؤهّلون ومجازون.", en: "Qualified, certified male and female teachers." },
  { icon: I.cert, ar: "تعليمٌ قرآنيٌّ بإشرافٍ معتمدٍ وشهاداتٌ موثّقة.", en: "Accredited Quran education with certified diplomas." },
  { icon: I.globe, ar: "يمكنك التسجيل من مكانك أينما كنت.", en: "Register from wherever you are." },
  { icon: I.plan, ar: "خططٌ تعليميةٌ واضحة (حفظ - مراجعة - تصحيح).", en: "Clear learning plans (memorize - revise - correct)." },
  { icon: I.mosque, ar: "بيئةٌ تعليميةٌ منضبطةٌ تراعي الضوابط الشرعية.", en: "A disciplined environment observing Shariah guidelines." },
  { icon: I.report, ar: "متابعةٌ وتقاريرٌ دوريةٌ لمستوى الطالب.", en: "Ongoing follow-up and periodic student reports." },
];

export default function Advantages({ settings = {} }) {
  const { lang } = useApp();
  const en = lang === "en";
  const name = settings.academyName || "مقرأة الإسراء العالمية";

  return (
    <section id="features" className="section adv">
      <div className="container">
        <Reveal className="section__head section__head--center">
          <h2 className="section__title">{en ? "Our academy's advantages" : `مزايا ${name}`}</h2>
          <div className="adv__divider"><span>★</span></div>
        </Reveal>
        <div className="adv__grid">
          {ITEMS.map((it, i) => (
            <Reveal as="article" className="adv__card" key={i}>
              <div className="adv__icon">{it.icon}</div>
              <p>{en ? it.en : it.ar}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
