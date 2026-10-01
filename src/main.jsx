import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext.jsx";
import SocialBar from "./components/SocialBar.jsx";
import CookieConsent from "./components/CookieConsent.jsx";
import ErrorBoundary, { recoverPageLoad, clearRecoverFlag } from "./components/ErrorBoundary.jsx";
import { PageLoaderHost, RouteChangeLoader, LazyPageFallback } from "./components/BrandLoader.jsx";
import { purgeDemoPeopleOnce } from "./lib/seed.js";
import Home from "./pages/Home.jsx";
import "./styles.css";

function lazyPage(importer) {
  return lazy(() =>
    importer().catch((err) => {
      recoverPageLoad();
      throw err;
    })
  );
}

const Admin = lazyPage(() => import("./pages/Admin.jsx"));
const Student = lazyPage(() => import("./pages/Student.jsx"));
const Teacher = lazyPage(() => import("./pages/Teacher.jsx"));

purgeDemoPeopleOnce();
window.addEventListener("load", () => {
  window.setTimeout(clearRecoverFlag, 2000);
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <SocialBar />
          <CookieConsent />
          <PageLoaderHost />
          <RouteChangeLoader />
          <Suspense fallback={<LazyPageFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/me" element={<Student />} />
              <Route path="/teacher" element={<Teacher />} />
            </Routes>
          </Suspense>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
