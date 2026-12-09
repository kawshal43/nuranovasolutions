import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import "./App.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Background from "./components/Background";
import LandingPage from "./pages/LandingPage";

const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const Apps = lazy(() => import("./pages/Apps"));
const AppDetail = lazy(() => import("./pages/AppDetail"));
const AppGuide = lazy(() => import("./pages/AppGuide"));

export default function App() {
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
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
      />
      <Suspense fallback={<main className="page-loading" role="status">Loading page…</main>}>
        <Routes>
          <Route path="/" element={<LandingPage theme={theme} />} />
          <Route path="/apps" element={<Apps />} />
          <Route path="/apps/:slug" element={<AppDetail />} />
          <Route path="/apps/:slug/guide" element={<AppGuide />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
        </Routes>
      </Suspense>
      <Footer />
    </>
  );
}
