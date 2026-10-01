import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import LoginModal from "./LoginModal.jsx";
import { scrollRegisterIntoView } from "../lib/goRegister.js";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";

function scrollToRegister() {
  document.body.classList.remove("modal-open");
  window.setTimeout(() => {
    scrollRegisterIntoView();
  }, 0);
}

export default function AuthControl() {
  const { me, lang, logout } = useApp();
  const en = lang === "en";
  const [modalOpen, setModalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function goRegister() {
      setModalOpen(false);
      document.body.classList.remove("modal-open");
      if (window.location.hash !== "#register") window.location.hash = "register";
      scrollToRegister();
    }
    function onHash() {
      const hash = (window.location.hash || "").replace(/^#/, "");
      if (hash === "register") goRegister();
    }
    onHash();
    window.addEventListener("hashchange", onHash);
    window.addEventListener("israa:register", goRegister);
    return () => {
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("israa:register", goRegister);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    function onDoc(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setMenuOpen(false);
    }
    function onKey(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
  }

  function goAccount() {
    setMenuOpen(false);
    navigate(me?.role === "teacher" ? "/teacher" : "/me");
  }

  if (me && me.name) {
    return (
      <div className="auth" ref={wrapRef}>
        <button
          className="auth-btn is-user"
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="auth-btn__ic">👤</span>
          {firstName(me.name)}
        </button>
        {menuOpen && (
          <div className="auth-menu" role="menu">
            <div className="auth-menu__hi">{en ? "Signed in as" : "مسجّل الدخول باسم"}</div>
            <div className="auth-menu__name">{me.name}</div>
            <button type="button" className="auth-menu__link" role="menuitem" onClick={goAccount}>
              {en ? "My account" : "حسابي"}
            </button>
            <button type="button" className="auth-menu__logout" role="menuitem" onClick={handleLogout}>
              {en ? "Sign out" : "تسجيل الخروج"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="auth">
      <button className="auth-btn" type="button" onClick={() => setModalOpen(true)}>
        <span className="auth-btn__ic" aria-hidden="true">👤</span>
        <span className="auth-btn__txt">{en ? "Sign in" : "دخول"}</span>
      </button>
      {modalOpen && <LoginModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
