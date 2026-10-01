import { useEffect, useMemo, useRef, useState } from "react";
import Reveal from "./Reveal.jsx";
import Store from "../lib/store.js";
import { apiAdd } from "../lib/persist.js";
import { useApp } from "../context/AppContext.jsx";
import { useHomeContent } from "../hooks/useHomeContent.js";
import { homeText } from "../lib/homeContent.js";
import { validatePassword, passwordsMatch, MIN_PASSWORD_LEN } from "../lib/passwords.js";
import { checkContactConflictMessage } from "../lib/uniqueContacts.js";
import { consumeRegisterIntent, scrollRegisterIntoView } from "../lib/goRegister.js";

export default function Register({ settings }) {
  const { lang, toast, me } = useApp();
  const en = lang === "en";
  const home = useHomeContent();
  const reg = home.register || {};
  const perks = Array.isArray(reg.perks) ? reg.perks : [];
  const programOptions = Array.isArray(reg.programOptions) ? reg.programOptions : [];
  const open = settings.registrationOpen !== false;
  const [role, setRole] = useState("student");
  const [submitted, setSubmitted] = useState(false);
  const [agree, setAgree] = useState(false);
  const [formError, setFormError] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [submittedRole, setSubmittedRole] = useState("");
  const [preferredProgram, setPreferredProgram] = useState("");
  const prevMe = useRef(me);

  const isTeacher = role === "teacher";

  const courseOptions = useMemo(() => {
    const list = Array.isArray(programOptions) ? programOptions.slice() : [];
    const name = String(preferredProgram || "").trim();
    if (!name) return list;
    const exists = list.some((pg) => String(pg.ar || "").trim() === name || String(pg.en || "").trim() === name);
    if (!exists) list.unshift({ id: "picked-" + name, ar: name, en: name });
    return list;
  }, [programOptions, preferredProgram]);

  function resetRegisterUi() {
    setRole("student");
    setSubmitted(false);
    setAgree(false);
    setFormError("");
    setFormKey((k) => k + 1);
    setSubmittedRole("");
    setPreferredProgram("");
  }

  function applyRegisterIntent(detail) {
    const program = String((detail && detail.program) || "").trim();
    const nextRole = detail && detail.role === "teacher" ? "teacher" : "student";
    setSubmitted(false);
    setAgree(false);
    setFormError("");
    setSubmittedRole("");
    setRole(nextRole);
    setPreferredProgram(program);
    setFormKey((k) => k + 1);
    window.setTimeout(() => {
      scrollRegisterIntoView();
      document.getElementById("name")?.focus({ preventScroll: true });
    }, 50);
  }

  useEffect(() => {
    if (prevMe.current && !me) resetRegisterUi();
    prevMe.current = me;
  }, [me]);

  useEffect(() => {
    const intent = consumeRegisterIntent();
    if (intent) applyRegisterIntent(intent);
    function onRegisterIntent(e) {
      applyRegisterIntent((e && e.detail) || {});
    }
    window.addEventListener("israa:register", onRegisterIntent);
    return () => window.removeEventListener("israa:register", onRegisterIntent);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!agree) { return; }
    const password = form.password.value;
    const password2 = form.password2.value;
    const pwdErr = validatePassword(password, { en });
    if (pwdErr) { setFormError(pwdErr); return; }
    const matchErr = passwordsMatch(password, password2, { en });
    if (matchErr) { setFormError(matchErr); return; }
    const name = form.name.value.trim();
    const gender = form.gender.value;
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    const notes = form.notes?.value?.trim?.() || "";

    if (isTeacher && !phone) {
      setFormError(en ? "Please enter your phone number." : "اكتب رقم هاتفك من فضلك.");
      return;
    }

    const conflict = await checkContactConflictMessage(email, phone, { en });
    if (conflict) { setFormError(conflict); return; }
    setFormError("");
    setSaving(true);

    const saveFailed = en
      ? "Could not save your request on the server. Check your connection and try again."
      : "تعذّر حفظ الطلب على الخادم. تحقق من الاتصال وحاول مرة أخرى.";

    try {
      if (isTeacher) {
        const entry = {
          id: "sup" + Date.now(),
          name,
          phone,
          gender,
          email,
          role: "",
          status: "pending",
          notes,
          password,
          createdAt: new Date().toISOString(),
        };
        const saved = await apiAdd("supervisors", entry);
        const row = saved && saved.id ? { ...entry, ...saved } : entry;
        Store.addSupervisor(row);
        setSubmittedRole("teacher");
        setSubmitted(true);
        form.reset();
        setAgree(false);
        toast?.(en
          ? "Teacher registration received. You can sign in only after the general supervisor approves your account."
          : "تم استلام طلبك كمعلّم/معلّمة. لا يمكن الدخول إلى الحساب إلا بعد موافقة المشرف العام.");
        return;
      }

      const program = form.program.value;
      const data = {
        id: "r" + Date.now(),
        date: new Date().toISOString().slice(0, 19).replace("T", " "),
        name,
        gender,
        ageGroup: form.ageGroup?.value === "child" ? "child" : "adult",
        email,
        phone,
        program,
        notes,
        status: "pending",
        supervisor: "",
        password,
        active: true,
      };
      const saved = await apiAdd("registrations", data);
      const row = saved && saved.id ? { ...data, ...saved } : data;
      Store.addRegistration(row);
      setSubmittedRole("student");
      setSubmitted(true);
      form.reset();
      setAgree(false);
      toast?.(en
        ? "Registration received. You can sign in only after the general supervisor approves your account and assigns a teacher."
        : "تم استلام طلبك. لا يمكن الدخول إلى الحساب إلا بعد موافقة المشرف العام وتعيين معلّم.");
    } catch (err) {
      setFormError((err && err.message) ? String(err.message) : saveFailed);
    } finally {
      setSaving(false);
    }
  }

  const showSuccess = submitted;
  const teacherPending = showSuccess && submittedRole === "teacher";

  return (
    <section id="register" className="section register">
      <div className="container register__grid">
        <Reveal className="register__intro">
          <span className="eyebrow">{homeText("register", "eyebrow", en, home)}</span>
          <h2 className="section__title">{homeText("register", "title", en, home)}</h2>
          <p className="section__lead">{homeText("register", "lead", en, home)}</p>
          <ul className="register__perks">
            {perks.map((pk) => (
              <li key={pk.id || pk.ar}>{en ? (pk.en || pk.ar) : pk.ar}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal as="form" key={formKey} className="register__form" onSubmit={handleSubmit} noValidate>
          <div className="field field--full register__role">
            <label>{en ? "I want to register as" : "أريد التسجيل كـ"}</label>
            <div className="role-tabs" role="tablist">
              <button
                type="button"
                className={"role-tab" + (!isTeacher ? " active" : "")}
                disabled={!open || showSuccess}
                onClick={() => { setRole("student"); setFormError(""); }}
              >
                🎓 {en ? "Student" : "طالب"}
              </button>
              <button
                type="button"
                className={"role-tab" + (isTeacher ? " active" : "")}
                disabled={!open || showSuccess}
                onClick={() => { setRole("teacher"); setFormError(""); }}
              >
                👨‍🏫 {en ? "Teacher" : "معلّم / معلّمة"}
              </button>
            </div>
            <p className="register__role-hint">
              {isTeacher
                ? (en
                  ? "Teacher accounts need manager approval after registration."
                  : "طلب المعلّم/المعلّمة يُراجع ويعتمد من المدير العام بعد التسجيل.")
                : (en
                  ? "Student accounts need general supervisor approval, then a teacher and schedule are assigned."
                  : "طلب الطالب يُراجع من المشرف العام، ثم يُعيَّن له معلّم ويُربط بالجدول.")}
            </p>
          </div>

          <div className="field">
            <label htmlFor="name">{en ? "Full name" : "الاسم الكامل"}</label>
            <input type="text" id="name" name="name" placeholder={en ? "Your name" : "اكتب اسمك"} required disabled={!open} autoComplete="name" />
          </div>
          <div className="field">
            <label htmlFor="gender">{en ? "Gender" : "الجنس"}</label>
            <select id="gender" name="gender" required disabled={!open} defaultValue="">
              <option value="" disabled>{en ? "Choose" : "اختر"}</option>
              <option value="male">{en ? "Male" : "ذكر"}</option>
              <option value="female">{en ? "Female" : "أنثى"}</option>
            </select>
          </div>
          {!isTeacher && (
            <div className="field">
              <label htmlFor="ageGroup">{en ? "Age group" : "الفئة العمرية"}</label>
              <select id="ageGroup" name="ageGroup" required disabled={!open} defaultValue="">
                <option value="" disabled>{en ? "Choose" : "اختر"}</option>
                <option value="adult">{en ? "Adult (15 or older)" : "بالغ (15 سنة فأكثر)"}</option>
                <option value="child">{en ? "Child (under 15)" : "طفل (أقل من 15 سنة)"}</option>
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="email">{en ? "Email" : "البريد الإلكتروني"}</label>
            <input type="email" id="email" name="email" placeholder="example@mail.com" required disabled={!open} autoComplete="email" />
          </div>
          <div className="field">
            <label htmlFor="password">{en ? `Password (min ${MIN_PASSWORD_LEN})` : `كلمة المرور (${MIN_PASSWORD_LEN} أحرف على الأقل)`}</label>
            <input type="password" id="password" name="password" placeholder="••••••••" required minLength={MIN_PASSWORD_LEN} autoComplete="new-password" disabled={!open} />
          </div>
          <div className="field">
            <label htmlFor="password2">{en ? "Confirm password" : "تأكيد كلمة المرور"}</label>
            <input type="password" id="password2" name="password2" placeholder="••••••••" required minLength={MIN_PASSWORD_LEN} autoComplete="new-password" disabled={!open} />
          </div>
          <div className="field">
            <label htmlFor="phone">{en ? "Phone number" : "رقم الهاتف"}</label>
            <input type="tel" id="phone" name="phone" placeholder="+966 5x xxx xxxx" required disabled={!open} autoComplete="tel" />
          </div>
          {!isTeacher && (
            <div className="field">
              <label htmlFor="program">{en ? "Desired program" : "البرنامج المطلوب"}</label>
              <select id="program" name="program" required disabled={!open} defaultValue={preferredProgram || ""}>
                <option value="" disabled>{en ? "Choose a program" : "اختر البرنامج"}</option>
                {courseOptions.map((pg) => (
                  <option key={pg.id || pg.ar} value={pg.ar}>{en ? (pg.en || pg.ar) : pg.ar}</option>
                ))}
              </select>
            </div>
          )}
          <div className={"field" + (isTeacher ? " field--full" : " field--full")}>
            <label htmlFor="notes">
              {isTeacher
                ? (en ? "Notes / experience (optional)" : "ملاحظات / خبرة (اختياري)")
                : (en ? "Notes (optional)" : "ملاحظات (اختياري)")}
            </label>
            <textarea
              id="notes"
              name="notes"
              rows="3"
              placeholder={
                isTeacher
                  ? (en ? "Tell us about your teaching experience" : "أخبرنا عن خبرتك في التعليم أو التخصص")
                  : (en ? "Tell us about your level or goal" : "أخبرنا عن مستواك أو هدفك")
              }
              disabled={!open}
            />
          </div>
          <label className="consent register__consent field--full">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} disabled={!open} />
            <span>
              {en ? "I have read and agree to the " : "أتعهّد بالاطّلاع على "}
              <a href="#policies">{en ? "Regulations & Policies" : "اللوائح والسياسات"}</a>
              {en ? " and the " : " و"}
              <a href="#privacy">{en ? "Privacy Policy" : "سياسة الخصوصية"}</a>
              {en ? ", and pledge to abide by them." : "، والالتزام بها."}
            </span>
          </label>
          <button type="submit" className="btn btn--gold btn--block" disabled={!open || showSuccess || !agree || saving}>
            {saving
              ? (en ? "Saving…" : "جاري الحفظ…")
              : isTeacher
                ? (en ? "Submit teacher application" : "إرسال طلب المعلّم / المعلّمة")
                : homeText("register", "submit", en, home)}
          </button>
          {formError && <p className="register__success" style={{ display: "block", color: "#b00020" }}>{formError}</p>}

          {!open && (
            <p className="register__success" style={{ display: "block" }}>
              {homeText("register", "closed", en, home)}
            </p>
          )}

          {showSuccess && (
            <>
              <p className="register__success" style={{ display: "block" }}>
                {teacherPending
                  ? (en
                    ? "Your teacher application was received. Sign-in stays closed until the general supervisor approves your account."
                    : "تم استلام طلبك كمعلّم/معلّمة بنجاح. لن يُفتح حسابك إلا بعد موافقة المشرف العام بإذن الله ✨")
                  : (en
                    ? "Your student request was received. Sign-in stays closed until the general supervisor approves it and assigns a teacher."
                    : "تم استلام طلبك كطالب بنجاح. لن يُفتح حسابك إلا بعد موافقة المشرف العام وتعيين معلّم بإذن الله ✨")}
              </p>
              <p className="mycal__empty" style={{ display: "block", marginTop: 8 }}>
                {en
                  ? "After approval you can sign in from the Login button with the same email and password."
                  : "بعد الموافقة يمكنك الدخول من زر «دخول» بنفس البريد وكلمة المرور."}
              </p>
            </>
          )}
        </Reveal>
      </div>
    </section>
  );
}
