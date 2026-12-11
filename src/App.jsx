import { lazy, Suspense, useEffect, useState } from "react";
import { preload } from "react-dom";
import { Route, Routes, useLocation } from "react-router-dom";
import "./App.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Background from "./components/Background";
import LandingPage from "./pages/LandingPage";
import { getVideoMotionPoster, VIDEO_MOTION_HERO_ID, WHEEL_POSTER_SIZES } from "./lib/videoMotionPosters";

const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const CreativeServiceDetail = lazy(() => {
  const poster = getVideoMotionPoster(VIDEO_MOTION_HERO_ID);
  if (poster) {
    preload(poster.src, {
      as: "image",
      imageSrcSet: poster.srcSet,
      imageSizes: WHEEL_POSTER_SIZES,
      fetchPriority: "high",
    });
  }
  return import("./pages/CreativeServiceDetail");
});
const Apps = lazy(() => import("./pages/Apps"));
const AppDetail = lazy(() => import("./pages/AppDetail"));
const AppGuide = lazy(() => import("./pages/AppGuide"));
const ConcertPaymentPage = lazy(() => import("./pages/ConcertPaymentPage"));
const ConcertPaymentAdmin = lazy(() => import("./pages/ConcertPaymentAdmin"));

export default function App() {
  const location = useLocation();
  const isPrivatePaymentRoute =
    location.pathname === "/payment" || location.pathname.startsWith("/payment/");
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "dark";
    return localStorage.getItem("nuranova-theme") || "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("nuranova-theme", theme);
  }, [theme]);

  return (
    <>
      <Background theme={theme} />
      {!isPrivatePaymentRoute && (
        <Navbar
          theme={theme}
          onToggleTheme={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
        />
      )}
      <Suspense fallback={<main className="page-loading" role="status">Loading page…</main>}>
        <Routes>
          <Route path="/" element={<LandingPage theme={theme} />} />
          <Route path="/apps" element={<Apps />} />
          <Route path="/apps/:slug" element={<AppDetail />} />
          <Route path="/apps/:slug/guide" element={<AppGuide />} />
          <Route path="/services/video-production-editing" element={<CreativeServiceDetail />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/payment" element={<ConcertPaymentPage />} />
          <Route path="/payment/admin" element={<ConcertPaymentAdmin />} />
        </Routes>
      </Suspense>
      {!isPrivatePaymentRoute && <Footer />}
    </>
  );
}
