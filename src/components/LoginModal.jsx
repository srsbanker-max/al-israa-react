import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import Store from "../lib/store.js";
import Cloud, { cloudOn } from "../lib/cloud.js";
import { supaOn } from "../lib/supabase.js";
import { signIn, signUp, resetPassword } from "../lib/auth.js";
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
  const useSupa = supaOn();
  const [mode, setMode] = useState(() => (window.location.hash === "#register" ? "register" : "login"));
  const [role, setRole] = useState("student");
  const [value, setValue] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [form, setForm] = useState({ name: "", gender: "", email: "", phone: "", program: "", notes: "", teacherRole: "" });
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

  function authErr(code, raw) {
    if (code === "Invalid login credentials") return en ? "Incorrect email or password." : "البريد أو كلمة المرور غير صحيحة.";
    if (raw && raw.includes("Email not confirmed")) return en ? "Please confirm your email first (check your inbox)." : "يرجى تأكيد بريدك أولًا (تحقق من صندوق الوارد).";
    return raw || (en ? "Something went wrong." : "حدث خطأ، حاول مرة أخرى.");
  }

  async function handleSupaLogin() {
    const em = email.trim();
    if (!em || !password) { setError(en ? "Enter email and password." : "أدخل البريد وكلمة المرور."); return; }
    setBusy(true); setError("");
    const res = await signIn(em, password);
    setBusy(false);
    if (!res.ok) { setError(authErr(res.error, res.error)); return; }
    if (!res.me) { setError(en ? "Profile not found." : "لم يُعثر على الملف الشخصي."); return; }
    if (res.me.role === "admin") { setError(en ? "Use the admin panel to sign in as manager." : "استخدم لوحة الإدارة لدخول المدير."); return; }
    login(res.me);
    toast((en ? "Welcome, " : "مرحبًا، ") + firstName(res.me.name) + " 🌿");
    onClose();
    navigate(res.me.role === "teacher" ? "/teacher" : "/me");
  }

  async function handleSupaRegister() {
    const name = form.name.trim();
    const gender = form.gender;
    const em = (form.email || email).trim();
    if (!name) { setError(en ? "Please enter your name." : "اكتب اسمك من فضلك."); return; }
    if (!gender) { setError(en ? "Please choose your gender." : "اختر الجنس من فضلك."); return; }
    if (!em) { setError(en ? "Email is required." : "البريد الإلكتروني مطلوب."); return; }
    if (!password || password.length < 6) { setError(en ? "Password must be at least 6 characters." : "كلمة المرور 6 أحرف على الأقل."); return; }
    if (role === "student" && !form.program) { setError(en ? "Please choose a program." : "اختر البرنامج من فضلك."); return; }
    if (role === "teacher" && !form.phone.trim()) { setError(en ? "Please enter your phone number." : "اكتب رقم هاتفك من فضلك."); return; }

    setBusy(true); setError("");
    const res = await signUp({
      email: em, password, name, gender,
      phone: form.phone.trim(), program: form.program,
      role, notes: form.notes.trim(),
    });
    setBusy(false);
    if (!res.ok) { setError(authErr(res.error, res.error)); return; }
    if (res.needsConfirm) {
      toast(en ? "Account created! Check your email to confirm, then sign in." : "تم إنشاء الحساب! تحقق من بريدك للتأكيد ثم سجّل الدخول.");
      setMode("login"); setEmail(em); setPassword(""); return;
    }
    if (res.me) {
      login(res.me);
      toast((en ? "Welcome, " : "مرحبًا، ") + firstName(res.me.name) + " 🌿");
      onClose();
      navigate(res.me.role === "teacher" ? "/teacher" : "/me");
    }
  }

  async function handleLegacyLogin() {
    if (!value.trim()) return;
    setBusy(true); setError("");
    if (role === "teacher") {
      const sup = await lookupSupervisor(value);
      setBusy(false);
      if (sup && sup.name) {
        login({ role: "teacher", id: sup.id, name: sup.name, phone: sup.phone || "", gender: sup.gender || "", teacherRole: sup.role || "" });
        toast((en ? "Welcome, " : "مرحبًا، ") + firstName(sup.name) + " 🌿");
        onClose(); navigate("/teacher");
      } else {
        setError(en ? "No teacher found." : "لم نجد معلّمًا/معلّمةً بهذه البيانات.");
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

  function handleLegacyRegister() {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const gender = form.gender;
    if (!name) { setError(en ? "Please enter your name." : "اكتب اسمك من فضلك."); return; }
    if (!gender) { setError(en ? "Please choose your gender." : "اختر الجنس من فضلك."); return; }

    if (role === "teacher") {
      if (!phone) { setError(en ? "Please enter your phone number." : "اكتب رقم هاتفك من فضلك."); return; }
      if (!form.teacherRole) { setError(en ? "Please choose your role." : "اختر دورك/مهمتك من فضلك."); return; }
      const entry = { id: "sup" + Date.now(), name, phone, gender, role: form.teacherRole };
      if (cloudOn()) Cloud.admin("sup_add", { data: entry });
      Store.addSupervisor(entry);
      login({ role: "teacher", id: entry.id, name, phone, gender, teacherRole: form.teacherRole });
      toast((en ? "Welcome, " : "مرحبًا، ") + firstName(name) + " 🌿");
      onClose(); navigate("/teacher");
      return;
    }

    const em = form.email.trim();
    if (!em && !phone) { setError(en ? "Enter an email or phone number." : "اكتب بريدًا إلكترونيًا أو رقم هاتف."); return; }
    if (!form.program) { setError(en ? "Please choose a program." : "اختر البرنامج من فضلك."); return; }
    const data = {
      id: "r" + Date.now(), date: new Date().toISOString(),
      name, gender, email: em, phone, program: form.program, notes: form.notes.trim(), status: "new",
    };
    if (cloudOn()) Cloud.register(data).catch(() => {});
    Store.addRegistration(data);
    login({ role: "student", id: data.id, name, gender, program: data.program, email: em, phone });
    toast((en ? "Registered successfully! Welcome 🌿" : "تم تسجيلك بنجاح! أهلًا بك 🌿"));
    onClose(); navigate("/me");
  }

  async function handleForgot() {
    const em = email.trim() || form.email.trim();
    if (!em) { setError(en ? "Enter your email first." : "أدخل بريدك أولًا."); return; }
    setBusy(true);
    const res = await resetPassword(em);
    setBusy(false);
    if (res.ok) toast(en ? "Password reset link sent to your email." : "أُرسل رابط استعادة كلمة المرور إلى بريدك.");
    else setError(authErr(res.error, res.error));
  }

  function submit(e) {
    e.preventDefault();
    setError("");
    if (!agree) { setError(en ? "Please agree to the regulations & policies to continue." : "يرجى الموافقة على اللوائح والسياسات للمتابعة."); return; }
    if (useSupa) {
      if (mode === "login") handleSupaLogin();
      else handleSupaRegister();
    } else {
      if (mode === "login") handleLegacyLogin();
      else handleLegacyRegister();
    }
  }

  const isReg = mode === "register";
  const isTeacher = role === "teacher";

  return createPortal(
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
            👨‍🏫 {en ? "Teacher" : "معلّم / معلّمة"}
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {!isReg ? (
            useSupa ? (
              <>
                <p className="modal__sub">{en ? "Sign in with your email and password." : "سجّل الدخول ببريدك وكلمة المرور."}</p>
                <div className="field">
                  <label htmlFor="loginEmail">{en ? "Email" : "البريد الإلكتروني"}</label>
                  <input id="loginEmail" type="email" ref={inputRef} autoComplete="username" required
                    placeholder="example@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="loginPwd">{en ? "Password" : "كلمة المرور"}</label>
                  <input id="loginPwd" type="password" autoComplete="current-password" required
                    placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <button type="button" className="linklike" style={{ marginBottom: 8 }} onClick={handleForgot}>
                  {en ? "Forgot password?" : "نسيت كلمة المرور؟"}
                </button>
              </>
            ) : (
              <>
                <p className="modal__sub">
                  {isTeacher
                    ? (en ? "Enter your name or phone registered by the manager." : "أدخل اسمك أو رقم هاتفك المسجّل لدى مدير المقرأة.")
                    : (en ? "Enter the email or phone you registered with." : "أدخل البريد الإلكتروني أو رقم الهاتف الذي سجّلت به سابقًا.")}
                </p>
                <div className="field">
                  <label htmlFor="loginId">{isTeacher ? (en ? "Name or phone" : "الاسم أو رقم الهاتف") : (en ? "Email or phone" : "البريد الإلكتروني أو رقم الهاتف")}</label>
                  <input id="loginId" type="text" ref={inputRef} autoComplete="username" required
                    placeholder={isTeacher ? (en ? "e.g. Sheikh Ahmad / 05xxxxxxxx" : "مثال: الشيخ أحمد أو 05xxxxxxxx") : (en ? "example@mail.com or 05xxxxxxxx" : "example@mail.com أو 05xxxxxxxx")}
                    value={value} onChange={(e) => setValue(e.target.value)} />
                </div>
              </>
            )
          ) : (
            <>
              <p className="modal__sub">
                {isTeacher
                  ? (en ? "Register as a teacher." : "سجّل كمعلّم/معلّمة لإدارة طلابك.")
                  : (en ? "Create your student account." : "أنشئ حساب طالب لمتابعة إنجازك.")}
              </p>
              <div className="field">
                <label htmlFor="rName">{en ? "Full name" : "الاسم الكامل"}</label>
                <input id="rName" type="text" ref={!useSupa ? inputRef : undefined} required placeholder={en ? "Your name" : "اكتب اسمك"} value={form.name} onChange={setF("name")} />
              </div>
              <div className="field">
                <label htmlFor="rGender">{en ? "Gender" : "الجنس"}</label>
                <select id="rGender" value={form.gender} onChange={(e) => {
                  const gender = e.target.value;
                  setForm((f) => {
                    const roles = Store.getTeacherRoles(gender);
                    return { ...f, gender, teacherRole: roles.includes(f.teacherRole) ? f.teacherRole : "" };
                  });
                }}>
                  <option value="">{en ? "Choose" : "اختر"}</option>
                  <option value="male">{en ? "Male" : "ذكر"}</option>
                  <option value="female">{en ? "Female" : "أنثى"}</option>
                </select>
              </div>
              {isTeacher && (
                <div className="field">
                  <label htmlFor="rTeacherRole">{en ? "Role / duty" : "الدور / المهمة"}</label>
                  <select id="rTeacherRole" value={form.teacherRole} onChange={setF("teacherRole")} required={isTeacher}>
                    <option value="">{en ? "Choose role" : "اختر الدور"}</option>
                    {Store.getTeacherRoles(form.gender || "male").map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              )}
              <div className="field">
                <label htmlFor="rEmail">{en ? "Email" : "البريد الإلكتروني"}</label>
                <input id="rEmail" type="email" required placeholder="example@mail.com" value={form.email} onChange={setF("email")} />
              </div>
              {useSupa && (
                <div className="field">
                  <label htmlFor="rPwd">{en ? "Password (min 6)" : "كلمة المرور (ستة أحرف على الأقل)"}</label>
                  <input id="rPwd" type="password" autoComplete="new-password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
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
              {en ? " and the " : " و"}
              <a href="/#privacy" onClick={onClose}>{en ? "Privacy Policy" : "سياسة الخصوصية"}</a>
              {en ? ", and pledge to abide by them." : "، والالتزام بها."}
            </span>
          </label>

          <button type="submit" className="btn btn--gold modal__submit" disabled={busy || !agree}>
            {busy ? (en ? "Please wait..." : "جارٍ التحقق...") : isReg ? (en ? "Create account" : "إنشاء الحساب") : (en ? "Sign in" : "دخول")}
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
              <a href="#register" onClick={(e) => {
                e.preventDefault();
                setError("");
                if (useSupa) {
                  setMode("register");
                  return;
                }
                onClose();
                window.dispatchEvent(new Event("israa:register"));
              }}>{en ? "Register now" : "سجّل الآن"}</a>
            </>
          )}
        </p>
      </div>
    </div>,
    document.body
  );
}
