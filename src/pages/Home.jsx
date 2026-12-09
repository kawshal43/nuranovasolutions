import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./Home.css";
import "../components/JellyLogoCanvas.css";
import nuranovaMark from "../assets/nuranova-mark.png";
import useLiteMotion from "../hooks/useLiteMotion";

const JellyLogoOverlay = lazy(() =>
  import("../components/JellyLogoCanvas").then((module) => ({ default: module.JellyLogoOverlay }))
);
const JellyLogoHitbox = lazy(() =>
  import("../components/JellyLogoCanvas").then((module) => ({ default: module.JellyLogoHitbox }))
);

const DISCIPLINES = [
  "SOFTWARE DEVELOPMENT",
  "CREATIVE TECHNOLOGY",
  "DIGITAL EXPERIENCES",
];

export default function Home({ theme = "dark", bootReady = true }) {
  const liteMotion = useLiteMotion();
  const heroRef = useRef(null);
  const anchorRef = useRef(null);
  const chargeRingRef = useRef(null);
  const chargeArcRef = useRef(null);

  const [showFallback, setShowFallback] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);

  const interactionRef = useRef({
    mouseX: 0,
    mouseY: 0,
    mouseInside: false,
    isDown: false,
    pointerId: null,
    downX: 0,
    downY: 0,
    hasDragged: false,
    elapsedDown: 0,
    elapsedDrag: 0,
    justTriggeredBlast: false,
    pendingRelease: null,
    pendingKeyBlast: false,
  });

  const handleFirstInteract = useCallback(() => {
    setHintDismissed((prev) => (prev ? prev : true));
  }, []);

  const handleWebGLFallback = useCallback((failed) => {
    setShowFallback(Boolean(failed));
  }, []);

  const scrollToTarget = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, []);

  const staticLogo = (
    <div className="jelly-hitbox is-static" ref={anchorRef}>
      <img src={nuranovaMark} alt="NuraNova Solutions N mark" className="jelly-fallback-img" />
    </div>
  );

  return (
    <div className={`home-container landing-panel landing-home-panel ${liteMotion ? "is-lite" : ""}`} id="home">
      <section className="home-hero home-section" ref={heroRef}>
        <div className="heroBackdrop" aria-hidden="true" />
        <div className="heroFloorLine" aria-hidden="true" />

        {!liteMotion && (
          <Suspense fallback={null}>
            <JellyLogoOverlay
              heroRef={heroRef}
              anchorRef={anchorRef}
              theme={theme}
              bootReady={bootReady}
              interactionRef={interactionRef}
              onFirstInteract={handleFirstInteract}
              onWebGLFallback={handleWebGLFallback}
              chargeRingRef={chargeRingRef}
              chargeArcRef={chargeArcRef}
            />
          </Suspense>
        )}

        <div className="container heroShell">
          <div className="heroSplit">
            <div className="heroInner heroCopyCol">
              <div className="kicker">ENGINEERED FOR TOMORROW</div>

              <h1 className="heroTitle">
                Building
                <br />
                what&rsquo;s <span className="heroTitleAccent">next.</span>
              </h1>

              <p className="heroLead">
                Technology, design and digital experiences
                <br className="heroLeadBreak" /> built for a world that never stands still.
              </p>

              <div className="btnRow">
                <button
                  type="button"
                  className="btn btnHero"
                  onClick={() => scrollToTarget("service-page")}
                >
                  Explore our work
                </button>

                <button
                  type="button"
                  className="heroTextLink"
                  onClick={() => scrollToTarget("contact")}
                >
                  <span>Get in touch</span>
                  <span className="heroTextLinkArrow" aria-hidden="true">↗</span>
                </button>
              </div>
            </div>

            <div className="heroJellyCol">
              {liteMotion ? staticLogo : (
                <Suspense fallback={staticLogo}>
                  <JellyLogoHitbox
                    heroRef={heroRef}
                    anchorRef={anchorRef}
                    interactionRef={interactionRef}
                    showFallback={showFallback}
                    hintDismissed={hintDismissed}
                  />
                </Suspense>
              )}
            </div>
          </div>

          <div className="heroFooterStrip" aria-label="Core disciplines">
            <div className="heroDisciplines">
              {DISCIPLINES.map((label, index) => (
                <span key={label} className="heroDisciplineItem">
                  {index > 0 ? (
                    <span className="heroDisciplineSlash" aria-hidden="true">/</span>
                  ) : null}
                  <span>{label}</span>
                </span>
              ))}
            </div>

            <span className="heroStripRule" aria-hidden="true" />

            <Link to="/apps" className="heroStripAppsLink">
              <span>FREE APPS · HAARA</span>
              <span className="heroStripAppsArrow" aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
