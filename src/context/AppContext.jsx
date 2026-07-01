import { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import Store from "../lib/store.js";
import { supaOn } from "../lib/supabase.js";
import { getSessionMe, onAuthChange, signOut as authSignOut } from "../lib/auth.js";

const AppCtx = createContext(null);

const LANG_KEY = "israa_lang";

export function AppProvider({ children }) {
  const [theme, setThemeState] = useState(() => Store.getTheme());
  const [me, setMeState] = useState(() => (supaOn() ? null : Store.getMe()));
  const [authReady, setAuthReady] = useState(!supaOn());
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem(LANG_KEY) || "ar"; } catch (e) { return "ar"; }
  });
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef(null);

  useEffect(() => { Store.applyTheme(theme); }, [theme]);

  // استعادة جلسة Supabase عند التحميل
  useEffect(() => {
    if (!supaOn()) return;
    let alive = true;
    getSessionMe().then((m) => {
      if (!alive) return;
      if (m) { Store.setMe(m); setMeState(m); }
      setAuthReady(true);
    });
    const unsub = onAuthChange((m) => {
      if (m) { Store.setMe(m); setMeState(m); }
      else { Store.clearMe(); setMeState(null); }
    });
    return () => { alive = false; unsub(); };
  }, []);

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

  const login = useCallback((profile) => {
    Store.setMe(profile);
    setMeState(profile);
  }, []);

  const logout = useCallback(async () => {
    if (supaOn()) await authSignOut();
    Store.clearMe();
    setMeState(null);
  }, []);

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 3600);
  }, []);

  return (
    <AppCtx.Provider value={{ theme, toggleTheme, lang, toggleLang, me, login, logout, toast, authReady, supaOn: supaOn() }}>
      {children}
      <div className={"pub-toast" + (toastMsg ? " is-show" : "")}>{toastMsg}</div>
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
