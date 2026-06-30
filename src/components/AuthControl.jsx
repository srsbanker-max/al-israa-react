import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import LoginModal from "./LoginModal.jsx";

const firstName = (n) => String(n || "").trim().split(/\s+/)[0] || "حسابي";

export default function AuthControl() {
  const { me, lang } = useApp();
  const en = lang === "en";
  const [modalOpen, setModalOpen] = useState(false);
  const navigate = useNavigate();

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
