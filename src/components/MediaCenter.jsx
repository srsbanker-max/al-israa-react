import { useState } from "react";
import Reveal from "./Reveal.jsx";
import { useApp } from "../context/AppContext.jsx";

const CATS = [
  { id: "all", ar: "الكل", en: "All" },
  { id: "podcast", ar: "بودكاست", en: "Podcast" },
  { id: "video", ar: "فيديوهات", en: "Videos" },
  { id: "story", ar: "قصص النجاح", en: "Success stories" },
  { id: "khatm", ar: "مجلس ختم", en: "Khatm gathering" },
];

const ITEMS = [
  { cat: "podcast", icon: "🎙️", ar: "حلقة: كيف تبدأ رحلة الحفظ؟", en: "Episode: How to start your memorization journey?", arT: "نصائح عملية من معلّمينا لبدايةٍ ثابتةٍ في حفظ كتاب الله.", enT: "Practical tips from our teachers for a steady start in memorizing the Quran." },
  { cat: "podcast", icon: "🎧", ar: "بودكاست: أسرار الإتقان", en: "Podcast: Secrets of mastery", arT: "حديثٌ عن المراجعة وتثبيت المحفوظ وعلاج النسيان.", enT: "A talk on revision, retention, and overcoming forgetfulness." },
  { cat: "video", icon: "🎬", ar: "جولة في حلقاتنا المباشرة", en: "A tour inside our live circles", arT: "شاهد أجواء التسميع والدروس التفاعلية عبر الإنترنت.", enT: "See the atmosphere of recitation and interactive online lessons." },
  { cat: "video", icon: "📹", ar: "درس تجويد مصوّر", en: "Illustrated tajweed lesson", arT: "شرحٌ مرئيٌّ مبسّطٌ لأحكام التجويد ومخارج الحروف.", enT: "A simple visual explanation of tajweed rules and articulation." },
  { cat: "story", icon: "🌟", ar: "قصة طالب: من الصفر إلى الإجازة", en: "A student's story: from zero to ijazah", arT: "رحلةٌ ملهمةٌ لطالبٍ أتمّ حفظ القرآن ونال الإجازة بالسند.", enT: "An inspiring journey of a student who completed the Quran and earned an ijazah." },
  { cat: "story", icon: "💫", ar: "قصة أمٍّ حفظت مع أبنائها", en: "A mother who memorized with her children", arT: "كيف تحوّل البيت إلى حلقةٍ قرآنيةٍ صغيرة.", enT: "How a home turned into a small Quran circle." },
  { cat: "khatm", icon: "📿", ar: "مجلس ختمٍ جماعي", en: "Group khatm gathering", arT: "لحظاتٌ روحانيةٌ من ختماتنا الجماعية ودعاء الختم.", enT: "Spiritual moments from our group completions and the closing supplication." },
  { cat: "khatm", icon: "🕌", ar: "حفل تكريم الحفظة", en: "Honoring ceremony for memorizers", arT: "تكريمٌ سنويٌّ للطلاب المتمّين تشجيعًا وتثبيتًا.", enT: "An annual ceremony honoring graduating students." },
];

export default function MediaCenter() {
  const { lang } = useApp();
  const en = lang === "en";
  const [cat, setCat] = useState("all");
  const items = cat === "all" ? ITEMS : ITEMS.filter((i) => i.cat === cat);

  return (
    <section id="media" className="section media">
      <div className="container">
        <Reveal className="section__head">
          <span className="eyebrow">{en ? "Media center" : "المركز الإعلامي"}</span>
          <h2 className="section__title">{en ? "Listen, watch, and be inspired" : "اسمع وشاهد واستلهم"}</h2>
          <p className="section__lead">{en ? "Podcasts, videos, success stories, and moments from our khatm gatherings." : "بودكاست وفيديوهات وقصص نجاحٍ ولحظاتٌ من مجالس الختم."}</p>
        </Reveal>

        <div className="media__tabs">
          {CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={"media__tab" + (cat === c.id ? " active" : "")}
              onClick={() => setCat(c.id)}
            >
              {en ? c.en : c.ar}
            </button>
          ))}
        </div>

        <div className="cards">
          {items.map((it) => (
            <Reveal as="article" className="card media__card" key={(en ? it.en : it.ar)}>
              <div className="card__icon">{it.icon}</div>
              <span className="media__badge">{en ? CATS.find((c) => c.id === it.cat).en : CATS.find((c) => c.id === it.cat).ar}</span>
              <h3 className="card__title">{en ? it.en : it.ar}</h3>
              <p className="card__text">{en ? it.enT : it.arT}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
