import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { loadSchedule } from "../lib/data.js";
import { fmtTime, TYPE_LABEL, mySessions, downloadICS, gcalLink } from "../lib/calendar.js";
import { useApp } from "../context/AppContext.jsx";

const PROGRAM_OPTIONS = [
  "تصحيح التلاوة", "حفظ القرآن الكريم", "الإجازة بالسند",
  "برنامج الأطفال", "القراءات العشر", "دورات النساء",
];

export default function Register({ settings }) {
  const { login, lang } = useApp();
  const en = lang === "en";
  const navigate = useNavigate();
  const open = settings.registrationOpen !== false;
  const [submitted, setSubmitted] = useState(false);
  const [agree, setAgree] = useState(false);
  const [myProgram, setMyProgram] = useState("");
  const [mine, setMine] = useState([]);

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!agree) { return; }
    const data = {
      id: "r" + Date.now(),
      date: new Date().toISOString(),
      name: form.name.value.trim(),
      gender: form.gender.value,
      email: form.email.value.trim(),
      phone: form.phone.value.trim(),
      program: form.program.value,
      notes: form.notes.value.trim(),
      status: "new",
    };
    if (cloudOn()) { Cloud.register(data).catch(() => {}); }
    Store.addRegistration(data);
    login({ id: data.id, name: data.name, gender: data.gender, role: "student", program: data.program, email: data.email, phone: data.phone });
    setSubmitted(true);
    setMyProgram(data.program);
    const schedule = await loadSchedule();
    const visible = schedule.filter((e) => !data.gender || !e.gender || e.gender === data.gender);
    setMine(mySessions(visible, data.program));
    form.reset();
  }

  return (
    <section id="register" className="section register">
      <div className="container register__grid">
        <Reveal className="register__intro">
          <span className="eyebrow">{en ? "Student registration" : "تسجيل الطلاب"}</span>
          <h2 className="section__title">{en ? "Join the people of the Quran" : "انضمّ إلى ركب أهل القرآن"}</h2>
          <p className="section__lead">{en ? "Submit your details and our team will contact you to assess your level and choose the right program for you." : "سجّل بياناتك وسيتواصل معك فريقنا لتحديد المستوى واختيار البرنامج المناسب لك."}</p>
          <ul className="register__perks">
            {en ? (
              <>
                <li>A free trial session to assess your level.</li>
                <li>A study plan tailored to your goal.</li>
                <li>Continuous follow-up until mastery.</li>
              </>
            ) : (
              <>
                <li>حصّةٌ تجريبيةٌ مجانية لتقييم المستوى.</li>
                <li>خطة دراسيّةٌ مخصّصةٌ حسب هدفك.</li>
                <li>متابعةٌ مستمرةٌ حتى تحقيق الإتقان.</li>
              </>
            )}
          </ul>
        </Reveal>
        <Reveal as="form" className="register__form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="name">{en ? "Full name" : "الاسم الكامل"}</label>
            <input type="text" id="name" name="name" placeholder={en ? "Your name" : "اكتب اسمك"} required disabled={!open} />
          </div>
          <div className="field">
            <label htmlFor="gender">{en ? "Gender" : "الجنس"}</label>
            <select id="gender" name="gender" required disabled={!open} defaultValue="">
              <option value="" disabled>{en ? "Choose" : "اختر"}</option>
              <option value="male">{en ? "Male" : "ذكر"}</option>
              <option value="female">{en ? "Female" : "أنثى"}</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="email">{en ? "Email" : "البريد الإلكتروني"}</label>
            <input type="email" id="email" name="email" placeholder="example@mail.com" required disabled={!open} />
          </div>
          <div className="field">
            <label htmlFor="phone">{en ? "Phone number" : "رقم الهاتف"}</label>
            <input type="tel" id="phone" name="phone" placeholder="+966 5x xxx xxxx" required disabled={!open} />
          </div>
          <div className="field">
            <label htmlFor="program">{en ? "Desired program" : "البرنامج المطلوب"}</label>
            <select id="program" name="program" required disabled={!open} defaultValue="">
              <option value="" disabled>{en ? "Choose a program" : "اختر البرنامج"}</option>
              {PROGRAM_OPTIONS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="field field--full">
            <label htmlFor="notes">{en ? "Notes (optional)" : "ملاحظات (اختياري)"}</label>
            <textarea id="notes" name="notes" rows="3" placeholder={en ? "Tell us about your level or goal" : "أخبرنا عن مستواك أو هدفك"} disabled={!open} />
          </div>
          <label className="consent register__consent field--full">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={!open} />
            <span>
              {en ? "I have read and agree to the " : "أتعهّد بالاطّلاع على "}
              <a href="#policies">{en ? "Regulations & Policies" : "اللوائح والسياسات"}</a>
              {en ? " and pledge to abide by them." : " والالتزام بها."}
            </span>
          </label>
          <button type="submit" className="btn btn--gold btn--block" disabled={!open || submitted || !agree}>{en ? "Submit registration" : "إرسال طلب التسجيل"}</button>

          {(submitted || !open) && (
            <p className="register__success" style={{ display: "block" }}>
              {open
                ? (en ? "Your request was received — we'll contact you soon, God willing ✦" : "تم استلام طلبك بنجاح — سنتواصل معك قريبًا بإذن الله ✦")
                : (en ? "Registration is currently closed — follow us for the next opening." : "التسجيل مغلق حاليًا — تابعنا لمعرفة موعد فتح التسجيل القادم.")}
            </p>
          )}

          {submitted && (
            <div className="mycal">
              <button type="button" className="btn btn--gold btn--block" style={{ marginBottom: 14 }} onClick={() => navigate("/me")}>
                {en ? "→ Go to my account & profile" : "← الذهاب إلى حسابي وملفي الشخصي"}
              </button>
              <h3 className="mycal__title">{en ? "📅 Your program schedule" : "📅 مواعيد برنامجك"}</h3>
              <p className="mycal__sub">{en ? "Your program: " : "برنامجك: "}{myProgram}</p>
              <div className="mycal__list">
                {mine.length ? (
                  mine.map((e) => (
                    <div className="mycal__item" key={e.id}>
                      <div className="mycal__item-main">
                        <b>{e.title}</b>
                        <span>{e.day} · {fmtTime(e.time)} · {TYPE_LABEL(e.type)}</span>
                      </div>
                      <a href={gcalLink(e)} target="_blank" rel="noopener noreferrer">{en ? "Add to Google" : "إضافة إلى Google"}</a>
                    </div>
                  ))
                ) : (
                  <p className="mycal__empty">{en ? "No sessions linked to your program yet. You'll be notified once scheduled." : "لا توجد مواعيد مرتبطة ببرنامجك حاليًا. سيتم إشعارك عند جدولتها."}</p>
                )}
              </div>
              {mine.length > 0 && (
                <button
                  type="button"
                  className="btn btn--gold btn--block"
                  onClick={() => downloadICS(mine, "مواعيد-" + myProgram + ".ics")}
                >
                  {en ? "Add all sessions to my calendar (ICS)" : "أضِف كل المواعيد إلى تقويمي (ICS)"}
                </button>
              )}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
