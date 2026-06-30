import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { lookupUser, lookupSupervisor } from "../lib/data.js";
import { useApp } from "../context/AppContext.jsx";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";
const PROGRAM_OPTIONS = [
  "تصحيح التلاوة", "حفظ القرآن الكريم", "الإجازة بالسند",
  "برنامج الأطفال", "القراءات العشر", "دورات النساء",
];

export default function LoginModal({ onClose }) {
  const { login, toast, lang } = useApp();
  const en = lang === "en";
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // login | register
  const [role, setRole] = useState("student"); // student | teacher
  const [value, setValue] = useState("");
  const [form, setForm] = useState({ name: "", gender: "", email: "", phone: "", program: "", notes: "" });
  const [error, setError] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    document.body.classList.add("modal-open");
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 50);
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.classList.remove("modal-open");
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  async function handleLogin() {
    if (!value.trim()) return;
    setBusy(true); setError("");
    if (role === "teacher") {
      const sup = await lookupSupervisor(value);
      setBusy(false);
      if (sup && sup.name) {
        login({ role: "teacher", id: sup.id, name: sup.name, phone: sup.phone || "", gender: sup.gender || "" });
        toast((en ? "Welcome, " : "مرحبًا، ") + firstName(sup.name) + " 🌿");
        onClose(); navigate("/teacher");
      } else {
        setError(en ? "No teacher/supervisor found. Register below or ask the manager." : "لم نجد معلّمًا/مشرفًا بهذه البيانات. سجّل بالأسفل أو اطلب من المدير إضافتك.");
      }
      return;
    }
    const found = await lookupUser(value);
    setBusy(false);
    if (found && found.name) {
      login({ role: "student", id: found.id || "", name: found.name, program: found.program || "", email: found.email || "", phone: found.phone || "", supervisor: found.supervisor || "", gender: found.gender || "" });
      toast((en ? "Welcome back, " : "مرحبًا بعودتك، ") + firstName(found.name) + " 🌿");
      onClose(); navigate("/me");
    } else {
      setError(en ? "No registration found with this email or phone." : "لم نجد تسجيلًا بهذا البريد أو الهاتف.");
    }
  }

  function handleRegister() {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const gender = form.gender;
    if (!name) { setError(en ? "Please enter your name." : "اكتب اسمك من فضلك."); return; }
    if (!gender) { setError(en ? "Please choose your gender." : "اختر الجنس من فضلك."); return; }

    if (role === "teacher") {
      if (!phone) { setError(en ? "Please enter your phone number." : "اكتب رقم هاتفك من فضلك."); return; }
      const entry = { id: "sup" + Date.now(), name, phone, gender };
      if (cloudOn()) { Cloud.admin("sup_add", { data: entry }); }
      Store.addSupervisor(entry);
      login({ role: "teacher", id: entry.id, name, phone, gender });
      toast((en ? "Welcome, " : "مرحبًا، ") + firstName(name) + " 🌿");
      onClose(); navigate("/teacher");
      return;
    }

    const email = form.email.trim();
    if (!email && !phone) { setError(en ? "Enter an email or phone number." : "اكتب بريدًا إلكترونيًا أو رقم هاتف."); return; }
    if (!form.program) { setError(en ? "Please choose a program." : "اختر البرنامج من فضلك."); return; }
    const data = {
      id: "r" + Date.now(), date: new Date().toISOString(),
      name, gender, email, phone, program: form.program, notes: form.notes.trim(), status: "new",
    };
    if (cloudOn()) { Cloud.register(data).catch(() => {}); }
    Store.addRegistration(data);
    login({ role: "student", id: data.id, name, gender, program: data.program, email, phone });
    toast((en ? "Registered successfully! Welcome 🌿" : "تم تسجيلك بنجاح! أهلًا بك 🌿"));
    onClose(); navigate("/me");
  }

  function submit(e) {
    e.preventDefault();
    setError("");
    if (!agree) { setError(en ? "Please agree to the regulations & policies to continue." : "يرجى الموافقة على اللوائح والسياسات والتعهّد بالالتزام بها للمتابعة."); return; }
    if (mode === "login") handleLogin();
    else handleRegister();
  }

  const isReg = mode === "register";
  const isTeacher = role === "teacher";

  return (
    <div className="modal">
      <div className="modal__overlay" onClick={onClose} />
      <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
        <button type="button" className="modal__x" aria-label={en ? "Close" : "إغلاق"} onClick={onClose}>✕</button>
        <img src="/assets/logo.png" alt="" className="modal__logo" />
        <h3 id="loginTitle">{isReg ? (en ? "Create an account" : "إنشاء حساب جديد") : (en ? "Sign in" : "تسجيل الدخول")}</h3>

        <div className="role-tabs" role="tablist">
          <button type="button" className={"role-tab" + (role === "student" ? " active" : "")} onClick={() => { setRole("student"); setError(""); }}>
            🎓 {en ? "Student" : "طالب"}
          </button>
          <button type="button" className={"role-tab" + (role === "teacher" ? " active" : "")} onClick={() => { setRole("teacher"); setError(""); }}>
            👨‍🏫 {en ? "Teacher / Supervisor" : "معلّم / مشرف"}
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {!isReg ? (
            <>
              <p className="modal__sub">
                {isTeacher
                  ? (en ? "Enter your name or phone registered by the manager." : "أدخل اسمك أو رقم هاتفك المسجّل لدى مدير المقرأة.")
                  : (en ? "Enter the email or phone you registered with." : "أدخل البريد الإلكتروني أو رقم الهاتف الذي سجّلت به سابقًا.")}
              </p>
              <div className="field">
                <label htmlFor="loginId">{isTeacher ? (en ? "Name or phone" : "الاسم أو رقم الهاتف") : (en ? "Email or phone" : "البريد الإلكتروني أو رقم الهاتف")}</label>
                <input id="loginId" type="text" ref={inputRef} autoComplete="username" required
                  placeholder={isTeacher ? (en ? "e.g. Sheikh Ahmad / 05xxxxxxxx" : "مثال: الشيخ أحمد / 05xxxxxxxx") : "example@mail.com أو 05xxxxxxxx"}
                  value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <p className="modal__sub">
                {isTeacher
                  ? (en ? "Register as a teacher/supervisor to manage your students." : "سجّل كمعلّم/مشرف لإدارة طلابك ومتابعتهم.")
                  : (en ? "Create your student account to follow your progress and schedule." : "أنشئ حساب طالب لمتابعة إنجازك ومواعيد برنامجك.")}
              </p>
              <div className="field">
                <label htmlFor="rName">{en ? "Full name" : "الاسم الكامل"}</label>
                <input id="rName" type="text" ref={inputRef} required placeholder={en ? "Your name" : "اكتب اسمك"} value={form.name} onChange={setF("name")} />
              </div>
              <div className="field">
                <label htmlFor="rGender">{en ? "Gender" : "الجنس"}</label>
                <select id="rGender" value={form.gender} onChange={setF("gender")}>
                  <option value="">{en ? "Choose" : "اختر"}</option>
                  <option value="male">{en ? "Male" : "ذكر"}</option>
                  <option value="female">{en ? "Female" : "أنثى"}</option>
                </select>
              </div>
              {!isTeacher && (
                <div className="field">
                  <label htmlFor="rEmail">{en ? "Email" : "البريد الإلكتروني"}</label>
                  <input id="rEmail" type="email" placeholder="example@mail.com" value={form.email} onChange={setF("email")} />
                </div>
              )}
              <div className="field">
                <label htmlFor="rPhone">{en ? "Phone number" : "رقم الهاتف"}</label>
                <input id="rPhone" type="tel" placeholder="+966 5x xxx xxxx" value={form.phone} onChange={setF("phone")} />
              </div>
              {!isTeacher && (
                <>
                  <div className="field">
                    <label htmlFor="rProgram">{en ? "Desired program" : "البرنامج المطلوب"}</label>
                    <select id="rProgram" value={form.program} onChange={setF("program")}>
                      <option value="">{en ? "Choose a program" : "اختر البرنامج"}</option>
                      {PROGRAM_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="rNotes">{en ? "Notes (optional)" : "ملاحظات (اختياري)"}</label>
                    <textarea id="rNotes" rows="2" placeholder={en ? "Your level or goal" : "مستواك أو هدفك"} value={form.notes} onChange={setF("notes")} />
                  </div>
                </>
              )}
            </>
          )}

          <label className="consent">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>
              {en ? "I have read and agree to the " : "أتعهّد بالاطّلاع على "}
              <a href="/#policies" onClick={onClose}>{en ? "Regulations & Policies" : "اللوائح والسياسات"}</a>
              {en ? " and pledge to abide by them." : " والالتزام بها."}
            </span>
          </label>

          <button type="submit" className="btn btn--gold modal__submit" disabled={busy || !agree}>
            {busy ? (en ? "Verifying..." : "جارٍ التحقق...") : isReg ? (en ? "Create account" : "إنشاء الحساب") : (en ? "Sign in" : "دخول")}
          </button>
          {error && <p className="modal__msg" style={{ display: "block" }}>{error}</p>}
        </form>

        <p className="modal__alt">
          {isReg ? (
            <>
              {en ? "Already have an account? " : "لديك حساب بالفعل؟ "}
              <a href="#login" onClick={(e) => { e.preventDefault(); setMode("login"); setError(""); }}>{en ? "Sign in" : "تسجيل الدخول"}</a>
            </>
          ) : (
            <>
              {en ? "Don't have an account? " : "ليس لديك حساب؟ "}
              <a href="#register" onClick={(e) => { e.preventDefault(); setMode("register"); setError(""); }}>{en ? "Register now" : "سجّل الآن"}</a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
