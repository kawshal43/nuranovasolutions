import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Home from "./Home";
import Services from "./Services";
import About from "./About";
import Contact from "./Contact";
import FreeAppsSection from "../components/FreeAppsSection";

export default function LandingPage({ theme }) {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "auto" });
  }, [hash]);

  return (
    <div className="main-content landing-flow">
      <Home theme={theme} />
      <div className="landing-secondary-flow">
        <Services />
        <FreeAppsSection />
        <About />
        <Contact />
      </div>
    </div>
  );
}
