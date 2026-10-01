import { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Store from "../lib/store.js";
import { supaOn } from "../lib/supabase.js";
import { getSessionMe, onAuthChange, signOut as authSignOut } from "../lib/auth.js";
import { loadRegistrations, loadSupervisors, loadAppSettings, loadHomeContent, hydrateStoreFromApi, pickSupervisorMatch } from "../lib/data.js";
import { isAccountActive, normalizeStudentStatus, normalizeTeacherStatus, canActivateSession } from "../lib/accountStatus.js";
import { emailsEqual } from "../lib/contactNormalize.js";
import {
  sessionUserId,
  claimLiveSession,
  releaseLiveSession,
  useLiveSessionGuard,
  sessionMeta,
  sessionKickedMessage,
  sessionDuplicateMessage,
} from "../lib/sessionGuard.js";

const AppCtx = createContext(null);

const LANG_KEY = "israa_lang";

function expireMessage(reason) {
  if (reason === "idle") return "انتهت الجلسة بسبب عدم الاستخدام لمدة 30 دقيقة. سجّل الدخول مجددًا.";
  if (reason === "kicked") return sessionKickedMessage();
  if (reason === "replaced") return sessionKickedMessage();
  if (reason === "left") return "تم تسجيل الخروج لأنك غادرت صفحة الحساب.";
  return "";
}

export function AppProvider({ children }) {
  const navigate = useNavigate();
  const [theme, setThemeState] = useState(() => Store.getTheme());
  const [me, setMeState] = useState(() => {
    if (supaOn()) return null;
    const saved = Store.getMe();
    if (saved && !canActivateSession(saved)) {
      Store.clearMe();
      return null;
    }
    return saved;
  });
  const [authReady, setAuthReady] = useState(!supaOn());
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem(LANG_KEY) || "ar"; } catch (e) { return "ar"; }
  });
  const [dupTab, setDupTab] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(null);
  const meRef = useRef(me);
  meRef.current = me;

  useEffect(() => { Store.applyTheme(theme); }, [theme]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await loadAppSettings();
        await loadHomeContent();
        await hydrateStoreFromApi();
        try { const { loadRemotePermissions } = await import("../lib/permissions.js"); await loadRemotePermissions(); } catch (_) { /* ignore */ }
        if (!alive) return;
        const current = meRef.current;
        if (current && current.role === "student") {
          try {
            const list = await loadRegistrations();
            const row = (list || []).find((r) =>
              (current.id && r.id === current.id) || (current.email && emailsEqual(r.email, current.email))
            );
            if (row) {
              const studentStatus = normalizeStudentStatus(row.status);
              if (!isAccountActive(row) || studentStatus !== "approved") {
                Store.clearMe();
                setMeState(null);
                meRef.current = null;
                if (window.location.pathname === "/me" || window.location.pathname === "/teacher") {
                  navigate("/", { replace: true });
                }
              } else {
                login({
                  ...current,
                  id: row.id || current.id,
                  name: row.name || current.name,
                  program: row.program != null && row.program !== "" ? row.program : current.program,
                  studyLevel: row.studyLevel || row.study_level || current.studyLevel || "",
                  supervisor: row.supervisor != null ? String(row.supervisor) : (current.supervisor || ""),
                  email: row.email || current.email,
                  phone: row.phone != null ? row.phone : current.phone,
                  gender: row.gender || current.gender,
                  studentStatus,
                });
              }
            }
          } catch (_) { /* ignore */ }
        } else if (current && current.role === "teacher") {
          try {
            const list = await loadSupervisors();
            const row = pickSupervisorMatch(list, current);
            if (row) {
              const teacherStatus = normalizeTeacherStatus(row.status || current.teacherStatus);
              if (!isAccountActive(row) || teacherStatus === "pending" || teacherStatus === "new" || teacherStatus === "rejected") {
                Store.clearMe();
                setMeState(null);
                meRef.current = null;
                if (window.location.pathname === "/me" || window.location.pathname === "/teacher") {
                  navigate("/", { replace: true });
                }
              } else {
                login({
                  ...current,
                  id: row.id || current.id,
                  name: row.name || current.name,
                  email: row.email || current.email,
                  phone: row.phone != null ? row.phone : current.phone,
                  gender: row.gender || current.gender,
                  teacherRole: row.role || current.teacherRole || "",
                  teacherStatus,
                });
              }
            }
          } catch (_) { /* ignore */ }
        }
        if (!alive) return;
        window.dispatchEvent(new Event("israa-home-update"));
        window.dispatchEvent(new Event("israa-settings-update"));
      } catch (_) { /* ignore */ }
    })();
    return () => { alive = false; };
  }, []);

  const toast = useCallback((msg) => {
    if (!msg) return;
    setToastMsg(msg);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 3600);
  }, []);

  const logout = useCallback(async (reason) => {
    const uid = sessionUserId(meRef.current);
    try { await releaseLiveSession(uid); } catch (_) { /* ignore */ }
    if (supaOn()) await authSignOut();
    Store.clearMe();
    setMeState(null);
    setDupTab(false);
    const msg = expireMessage(typeof reason === "string" ? reason : "");
    if (msg) toast(msg);
    if (window.location.pathname !== "/") navigate("/", { replace: true });
  }, [navigate, toast]);

  const login = useCallback((profile) => {
    if (!canActivateSession(profile)) {
      Store.clearMe();
      setMeState(null);
      meRef.current = null;
      return false;
    }
    const nextId = sessionUserId(profile);
    const prevId = sessionUserId(meRef.current);
    Store.setMe(profile);
    setMeState(profile);
    meRef.current = profile;
    if (nextId && nextId !== prevId) {
      claimLiveSession(nextId, { meta: sessionMeta(profile) });
      setDupTab(false);
    }
    return true;
  }, []);

  useLiveSessionGuard(sessionUserId(me), {
    enabled: !!me && (me.role === "student" || me.role === "teacher") && !dupTab,
    onBlocked: () => setDupTab(true),
    onExpired: (reason) => { logout(reason); },
  });

  // استعادة جلسة Supabase عند التحميل
  useEffect(() => {
    if (!supaOn()) return;
    let alive = true;
    getSessionMe().then((m) => {
      if (!alive) return;
      if (m && canActivateSession(m)) { Store.setMe(m); setMeState(m); }
      else if (m) { Store.clearMe(); setMeState(null); }
      setAuthReady(true);
    });
    const unsub = onAuthChange((m) => {
      if (m && canActivateSession(m)) { Store.setMe(m); setMeState(m); }
      else { Store.clearMe(); setMeState(null); }
    });
    return () => { alive = false; unsub(); };
  }, []);

  // إن جُمّد الحساب أثناء الجلسة — أخرج المستخدم
  useEffect(() => {
    if (!me || (me.role !== "student" && me.role !== "teacher")) return undefined;
    let alive = true;
    async function verify() {
      try {
        if (me.role === "student") {
          const list = await loadRegistrations();
          const row = (list || []).find((r) =>
            (me.id && r.id === me.id) || (me.email && emailsEqual(r.email, me.email))
          );
          if (row && alive) {
            if (!isAccountActive(row)) {
              logout();
              toast("تم تجميد حسابك. تواصل مع الإدارة.");
            } else if (normalizeStudentStatus(row.status) !== "approved") {
              logout();
              toast(normalizeStudentStatus(row.status) === "rejected"
                ? "لم تتم الموافقة على طلب تسجيلك كطالب."
                : "حسابك بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
            }
          }
        } else if (me.role === "teacher") {
          const list = await loadSupervisors();
          const row = pickSupervisorMatch(list, me);
          if (row && alive) {
            if (!isAccountActive(row)) {
              logout();
              toast("تم تجميد حسابك. تواصل مع الإدارة.");
            } else if (normalizeTeacherStatus(row.status) === "rejected") {
              logout();
              toast("لم تتم الموافقة على حسابك كمعلّم.");
            } else if (normalizeTeacherStatus(row.status) === "pending") {
              logout();
              toast("حسابك بانتظار موافقة المشرف العام. لا يمكن الدخول قبل الاعتماد.");
            }
          }
        }
      } catch (_) { /* ignore */ }
    }
    verify();
    const onFocus = () => verify();
    window.addEventListener("focus", onFocus);
    const t = setInterval(verify, 45000);
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      clearInterval(t);
    };
  }, [me, logout, toast]);

  const toggleTheme = useCallback(() => {
    setThemeState((t) => {
      const next = t === "light" ? "dark" : "light";
      Store.setTheme(next);
      return next;
    });
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((l) => {
      const next = l === "en" ? "ar" : "en";
      try { localStorage.setItem(LANG_KEY, next); } catch (e) { /* ignore */ }
      return next;
    });
  }, []);

  return (
    <AppCtx.Provider value={{ theme, toggleTheme, lang, toggleLang, me, login, logout, toast, authReady, supaOn: supaOn() }}>
      {children}
      {dupTab && me && (me.role === "student" || me.role === "teacher") && (
        <div className="sess-block" role="alertdialog" aria-modal="true">
          <div className="sess-block__card">
            <img src="/assets/logo.png" alt="" className="admin-login__logo" />
            <h2>الحساب مفتوح في نافذة أخرى</h2>
            <p>{sessionDuplicateMessage(lang === "en")}</p>
            <button type="button" className="btn btn--gold btn--block" onClick={() => window.location.reload()}>
              {lang === "en" ? "Try again" : "حاول مرة أخرى"}
            </button>
          </div>
        </div>
      )}
      <div className={"pub-toast" + (toastMsg ? " is-show" : "")}>{toastMsg}</div>
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
