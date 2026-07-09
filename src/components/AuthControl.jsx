import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import LoginModal from "./LoginModal.jsx";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";

function scrollToRegister() {
  document.body.classList.remove("modal-open");
  window.setTimeout(() => {
    document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 0);
}

export default function AuthControl() {
  const { me, lang } = useApp();
  const en = lang === "en";
  const [modalOpen, setModalOpen] = useState(false);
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

  function handleClick() {
    if (me && me.name) navigate(me.role === "teacher" ? "/teacher" : "/me");
    else setModalOpen(true);
  }

  return (
    <div className="auth">
      <button className={"auth-btn" + (me && me.name ? " is-user" : "")} type="button" onClick={handleClick}>
        {me && me.name ? (
          <>
            <span className="auth-btn__ic">👤</span>
            {firstName(me.name)}
          </>
        ) : (
          en ? "Sign in" : "تسجيل الدخول"
        )}
      </button>

      {modalOpen && <LoginModal onClose={() => setModalOpen(false)} />}
    </div>
  );
}
