import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { supaOn } from "../lib/supabase.js";
import { signIn, resetPassword } from "../lib/auth.js";
import { authenticateStudent, authenticateTeacher, findSupervisorForMe, loadRegistrations } from "../lib/data.js";
import { useApp } from "../context/AppContext.jsx";
import { validatePassword, withoutPassword } from "../lib/passwords.js";
import { isAccountActive, isStudentRejected, normalizeStudentStatus } from "../lib/accountStatus.js";
import { emailsEqual } from "../lib/contactNormalize.js";
import { goToRegister } from "../lib/goRegister.js";
import {
  sessionUserId,
  tryAcquireSession,
  sessionMeta,
  sessionAcquireFailMessage,
} from "../lib/sessionGuard.js";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";

export default function LoginModal({ onClose }) {
  const { login, toast, lang } = useApp();
  const en = lang === "en";
  const navigate = useNavigate();
  const useSupa = supaOn();
  const [role, setRole] = useState("student");
  const [value, setValue] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const isTeacher = role === "teacher";

  async function acquireOrFail(profile) {
    const got = await tryAcquireSession(sessionUserId(profile), sessionMeta(profile));
    if (!got.ok) {
      setError(sessionAcquireFailMessage(got.reason, en));
      return false;
    }
    return true;
  }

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

  function goRegister() {
    onClose();
    window.setTimeout(() => goToRegister(), 0);
  }

  async function handleSupaLogin() {
    const em = email.trim();
    if (!em || !password) { setError(en ? "Enter email and password." : "أدخل البريد وكلمة المرور."); return; }
    setBusy(true); setError("");
    const res = await signIn(em, password);
    if (!res.ok) { setBusy(false); setError(authErr(res.error, res.error)); return; }
    if (!res.me) { setBusy(false); setError(en ? "Profile not found." : "لم يُعثر على الملف الشخصي."); return; }
    if (res.me.role === "admin" || res.me.role === "deputy") {
      setBusy(false);
      setError(en ? "Use the admin panel to sign in as manager." : "استخدم لوحة الإدارة لدخول المشرف أو نائبه.");
      return;
    }
    let me = res.me;
    if (me.role === "teacher") {
      const sup = await findSupervisorForMe(me);
      const st = (sup && sup.status) || (me.status === "new" ? "pending" : "approved");
      me = { ...me, teacherRole: (sup && sup.role) || "", teacherStatus: st };
      if (sup && !isAccountActive(sup)) {
        setBusy(false);
        setError(en ? "Your account is frozen. Contact the administration." : "حسابك مجمّد. تواصل مع الإدارة.");
        return;
      }
      if (st === "pending") {
        setBusy(false);
        setError(en
          ? "Your teacher account is awaiting general supervisor approval. You cannot sign in yet."
          : "حسابك كمعلّم بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
        return;
      }
      if (st === "rejected") {
        setBusy(false);
        setError(en ? "Your teacher account was not approved." : "لم تتم الموافقة على حسابك كمعلّم.");
        return;
      }
    }
    if (me.role === "student") {
      const regs = await loadRegistrations();
      const row = (regs || []).find((r) => (me.id && r.id === me.id) || (me.email && emailsEqual(r.email, me.email)));
      if (row && !isAccountActive(row)) {
        setBusy(false);
        setError(en ? "Your account is frozen. Contact the administration." : "حسابك مجمّد. تواصل مع الإدارة.");
        return;
      }
      if (row && isStudentRejected(row)) {
        setBusy(false);
        setError(en ? "Your student account was not approved." : "لم تتم الموافقة على طلب تسجيلك كطالب.");
        return;
      }
      const st = row ? normalizeStudentStatus(row.status) : normalizeStudentStatus(me.status);
      me = {
        ...me,
        studentStatus: st,
        supervisor: (row && row.supervisor) || me.supervisor || "",
        program: (row && row.program) || me.program || "",
      };
      if (st === "pending") {
        setBusy(false);
        setError(en
          ? "Your student account is awaiting general supervisor approval. You cannot sign in yet."
          : "حسابك كطالب بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
        return;
      }
    }
    if (me.role === "student" && me.active === false) {
      setBusy(false);
      setError(en ? "Your account is frozen. Contact the administration." : "حسابك مجمّد. تواصل مع الإدارة.");
      return;
    }
    const ok = await acquireOrFail(me);
    setBusy(false);
    if (!ok) return;
    login(me);
    toast((en ? "Welcome, " : "مرحبًا، ") + firstName(me.name) + " 🌿");
    onClose();
    navigate(me.role === "teacher" ? "/teacher" : "/me");
  }

  async function handleLegacyLogin() {
    if (!value.trim()) {
      setError(en ? "Enter your email, phone, or name." : "أدخل البريد أو رقم الهاتف أو الاسم.");
      return;
    }
    const pwdErr = validatePassword(password, { en });
    if (pwdErr) { setError(pwdErr); return; }
    setBusy(true); setError("");

    if (role === "teacher") {
      const res = await authenticateTeacher(value, password);
      setBusy(false);
      if (!res.ok) {
        if (res.reason === "frozen") setError(en ? "Your account is frozen. Contact the administration." : "حسابك مجمّد. تواصل مع الإدارة.");
        else if (res.reason === "pending") setError(en
          ? "Your teacher account is awaiting general supervisor approval. You cannot sign in yet."
          : "حسابك كمعلّم بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
        else if (res.reason === "rejected") setError(en ? "Your teacher account was not approved." : "لم تتم الموافقة على حسابك كمعلّم.");
        else if (res.reason === "bad_password") setError(en ? "Incorrect password." : "كلمة المرور غير صحيحة.");
        else if (res.reason === "no_password") setError(en ? "This account has no password set. Contact the admin." : "هذا الحساب بلا كلمة مرور. تواصل مع الإدارة.");
        else if (res.reason === "offline") setError(en ? "Could not reach the server. Check your connection and try again." : "تعذّر الاتصال بالخادم. تحقّق من الاتصال وحاول مرة أخرى.");
        else setError(en ? "No teacher found with this email, phone, or name." : "لم نجد معلّمًا/معلّمةً بهذا البريد أو الهاتف أو الاسم.");
        return;
      }
      const sup = res.user;
      const me = withoutPassword({
        role: "teacher", id: sup.id, name: sup.name, phone: sup.phone || "", gender: sup.gender || "",
        email: sup.email || "", teacherRole: "", teacherStatus: "approved",
      });
      if (sup.status === "pending" || sup.status === "new") {
        setError(en
          ? "Your teacher account is awaiting general supervisor approval. You cannot sign in yet."
          : "حسابك كمعلّم بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
        return;
      }
      if (sup.status === "rejected") {
        setError(en ? "Your teacher account was not approved." : "لم تتم الموافقة على حسابك كمعلّم.");
        return;
      }
      const teacherMe = { ...me, teacherRole: sup.role || "", teacherStatus: "approved" };
      const ok = await acquireOrFail(teacherMe);
      if (!ok) return;
      login(teacherMe);
      toast((en ? "Welcome, " : "مرحبًا، ") + firstName(sup.name) + " 🌿");
      onClose();
      navigate("/teacher");
      return;
    }

    const res = await authenticateStudent(value, password);
    setBusy(false);
    if (!res.ok) {
      if (res.reason === "frozen") setError(en ? "Your account is frozen. Contact the administration." : "حسابك مجمّد. تواصل مع الإدارة.");
      else if (res.reason === "pending") setError(en
        ? "Your student account is awaiting general supervisor approval. You cannot sign in yet."
        : "حسابك كطالب بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
      else if (res.reason === "rejected") setError(en ? "Your student account was not approved." : "لم تتم الموافقة على طلب تسجيلك كطالب.");
      else if (res.reason === "bad_password") setError(en ? "Incorrect password." : "كلمة المرور غير صحيحة.");
      else if (res.reason === "no_password") setError(en ? "This account has no password set. Contact the admin." : "هذا الحساب بلا كلمة مرور. تواصل مع الإدارة.");
      else if (res.reason === "offline") setError(en ? "Could not reach the server. Check your connection and try again." : "تعذّر الاتصال بالخادم. تحقّق من الاتصال وحاول مرة أخرى.");
      else setError(en ? "No registration found with this email, phone, or name." : "لم نجد تسجيلًا بهذا البريد أو الهاتف أو الاسم.");
      return;
    }
    const found = res.user;
    const studentMe = withoutPassword({
      role: "student",
      id: found.id || "",
      name: found.name,
      program: found.program || "",
      email: found.email || "",
      phone: found.phone || "",
      supervisor: found.supervisor || "",
      gender: found.gender || "",
      address: found.address || "",
      city: found.city || "",
      country: found.country || "",
      studentStatus: "approved",
    });
    const ok = await acquireOrFail(studentMe);
    if (!ok) return;
    login(studentMe);
    toast((en ? "Welcome back, " : "مرحبًا بعودتك، ") + firstName(found.name) + " 🌿");
    onClose();
    navigate("/me");
  }

  async function handleForgot() {
    const em = email.trim() || value.trim();
    if (!em || !em.includes("@")) { setError(en ? "Enter your email first." : "أدخل بريدك أولًا."); return; }
    setBusy(true);
    const res = await resetPassword(em);
    setBusy(false);
    if (res.ok) toast(en ? "Password reset link sent to your email." : "أُرسل رابط استعادة كلمة المرور إلى بريدك.");
    else setError(authErr(res.error, res.error));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (useSupa) await handleSupaLogin();
    else await handleLegacyLogin();
  }

  return createPortal(
    <div className="modal">
      <div className="modal__overlay" onClick={onClose} />
      <div className="modal__box" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
        <button type="button" className="modal__x" aria-label={en ? "Close" : "إغلاق"} onClick={onClose}>✕</button>
        <img src="/assets/logo.png" alt="" className="modal__logo" />
        <h3 id="loginTitle">{en ? "Sign in" : "تسجيل الدخول"}</h3>

        <div className="role-tabs" role="tablist">
          <button type="button" className={"role-tab" + (role === "student" ? " active" : "")} onClick={() => { setRole("student"); setError(""); }}>
            🎓 {en ? "Student" : "طالب"}
          </button>
          <button type="button" className={"role-tab" + (role === "teacher" ? " active" : "")} onClick={() => { setRole("teacher"); setError(""); }}>
            👨‍🏫 {en ? "Teacher" : "معلّم / معلّمة"}
          </button>
        </div>

        <form onSubmit={submit} noValidate>
          {useSupa ? (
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
                {en
                  ? "Sign in with email, phone, or name — plus your password."
                  : "ادخل بالبريد أو رقم الهاتف أو الاسم، مع كلمة المرور."}
              </p>
              <div className="field">
                <label htmlFor="loginId">{en ? "Email, phone, or name" : "البريد أو الهاتف أو الاسم"}</label>
                <input id="loginId" type="text" ref={inputRef} autoComplete="username" required
                  placeholder={en ? "email / 05xxxxxxxx / name" : "البريد أو 05xxxxxxxx أو الاسم"}
                  value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="loginPwdLegacy">{en ? "Password" : "كلمة المرور"}</label>
                <input id="loginPwdLegacy" type="password" autoComplete="current-password" required
                  placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </>
          )}

          <button type="submit" className="btn btn--gold modal__submit" disabled={busy}>
            {busy ? (en ? "Please wait..." : "جارٍ التحقق...") : (en ? "Sign in" : "دخول")}
          </button>
          {error && <p className="modal__msg" style={{ display: "block" }}>{error}</p>}
        </form>

        <p className="modal__alt">
          {en ? "Don't have an account? " : "ليس لديك حساب؟ "}
          <a href="#register" onClick={(e) => { e.preventDefault(); goRegister(); }}>
            {en ? "Register on the website" : "سجّل من صفحة الموقع"}
          </a>
        </p>
      </div>
    </div>,
    document.body
  );
}
