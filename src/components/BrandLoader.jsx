import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { beginPageLoad, endPageLoad, isPageLoading, PAGE_LOADER_EVENT } from "../lib/pageLoader.js";
import { useApp } from "../context/AppContext.jsx";

export function BrandLoader() {
  const { lang } = useApp();
  const en = lang === "en";
  return (
    <div className="page-loader" role="status" aria-live="polite" aria-busy="true">
      <div className="page-loader__inner">
        <div className="page-loader__mark" aria-hidden="true">
          <span className="page-loader__ring" />
          <img src="/assets/logo.png" alt="" className="page-loader__logo" />
        </div>
        <p>{en ? "Loading…" : "جارٍ التحميل…"}</p>
      </div>
    </div>
  );
}

/** طبقة واحدة فوق الموقع — لا تُعرض في الصفحة الرئيسية عند الفتح الأول */
export function PageLoaderHost() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(isPageLoading());
    window.addEventListener(PAGE_LOADER_EVENT, sync);
    return () => window.removeEventListener(PAGE_LOADER_EVENT, sync);
  }, []);
  useEffect(() => {
    if (!on) return undefined;
    document.body.classList.add("page-loader-on");
    return () => document.body.classList.remove("page-loader-on");
  }, [on]);
  if (!on || typeof document === "undefined") return null;
  return createPortal(<BrandLoader />, document.body);
}

/** انتظار انتقال المسار (من حساب إلى آخر أو إلى اللوحات) */
export function RouteChangeLoader() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    beginPageLoad();
    const t = window.setTimeout(endPageLoad, 420);
    return () => {
      window.clearTimeout(t);
      endPageLoad();
    };
  }, [pathname]);
  return null;
}

/** لـ Suspense عند جلب صفحة المعلّم / الطالب / الإدارة */
export function LazyPageFallback() {
  useEffect(() => {
    beginPageLoad();
    return () => endPageLoad();
  }, []);
  return null;
}
