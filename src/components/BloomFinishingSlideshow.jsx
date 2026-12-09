import { useCallback, useEffect, useRef, useState } from "react";
import { bloomFinishingSlides as slides } from "../data/bloomFinishingSlides";
import ResponsiveImage from "./ResponsiveImage";
import "./BloomFinishingSlideshow.css";

function SlideshowIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === "previous" && <path d="m14 6-6 6 6 6" />}
      {name === "next" && <path d="m10 6 6 6-6 6" />}
      {name === "pause" && <path d="M9 5v14M15 5v14" />}
      {name === "play" && <path d="m9 5 11 7-11 7Z" />}
    </svg>
  );
}

export default function BloomFinishingSlideshow({ children }) {
  const panel = useRef(null);
  const loaded = useRef(new Set());
  const touchStart = useRef(null);
  const [requested, setRequested] = useState(() => new Set([0, 1]));
  const [selected, setSelected] = useState(0);
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);
  const [autoplay, setAutoplay] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [inView, setInView] = useState(() => !window.IntersectionObserver);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const selectSlide = useCallback((index, manual = true) => {
    const next = (index + slides.length) % slides.length;
    setSelected(next);
    // Keep the previous photo visible until the next one finishes loading.
    setRequested((photos) => new Set([...photos, next, (next + 1) % slides.length]));
    if (loaded.current.has(next)) {
      setCurrent(next);
      setReady(true);
    }
    if (manual) setAutoplay(false);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = (event) => { if (event.matches) setAutoplay(false); };
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    media.addEventListener("change", onMotionChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    const observer = window.IntersectionObserver && new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer?.observe(panel.current);
    return () => {
      observer?.disconnect();
      media.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (!autoplay || !inView || !pageVisible || hovered || focused || !ready || selected !== current) return undefined;
    const timer = window.setTimeout(() => selectSlide(current + 1, false), 5000);
    return () => window.clearTimeout(timer);
  }, [autoplay, inView, pageVisible, hovered, focused, ready, selected, current, selectSlide]);

  return (
    <div
      ref={panel}
      className="bc-finishing-photo bc-finishing-slideshow"
      role="region"
      aria-roledescription="carousel"
      aria-label="Bloom Capture portraits"
      aria-busy={!ready || selected !== current}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          selectSlide(selected + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}
    >
      <div
        className="bc-slideshow-stage"
        onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
        onTouchEnd={(event) => {
          if (!touchStart.current) return;
          const dx = event.changedTouches[0].clientX - touchStart.current.x;
          const dy = event.changedTouches[0].clientY - touchStart.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) selectSlide(selected + (dx < 0 ? 1 : -1));
          touchStart.current = null;
        }}
        onTouchCancel={() => { touchStart.current = null; }}
      >
        {slides.map((slide, index) => requested.has(index) && (
          <ResponsiveImage
            key={slide.src}
            className={`bc-slideshow-image${index === current ? " is-current" : ""}`}
            src={slide.src}
            alt={index === current ? slide.alt : ""}
            aria-hidden={index !== current}
            sizes="(max-width: 600px) calc(100vw - 60px), (max-width: 800px) 510px, (max-width: 1280px) 45vw, 610px"
            loading={index === 0 ? "lazy" : "eager"}
            style={{ objectPosition: slide.position }}
            onLoad={() => {
              loaded.current.add(index);
              if (index === selected) {
                setCurrent(index);
                setReady(true);
              }
            }}
          />
        ))}
      </div>
      <span className="bc-finishing-caption">{children}</span>
      <button className="bc-slideshow-button bc-slideshow-play" type="button" onClick={() => { setFocused(false); setAutoplay((playing) => !playing); }} aria-label={autoplay ? "Pause photo slideshow" : "Play photo slideshow"}>
        <SlideshowIcon name={autoplay ? "pause" : "play"} />
      </button>
      <div className="bc-slideshow-navigation" role="group" aria-label="Slideshow controls">
        <button className="bc-slideshow-button" type="button" onClick={() => selectSlide(selected - 1)} aria-label="Previous photo"><SlideshowIcon name="previous" /></button>
        <div className="bc-slideshow-dots" role="group" aria-label="Choose a photo">
          {slides.map((slide, index) => (
            <button key={slide.src} type="button" onClick={() => selectSlide(index)} aria-label={`Show photo ${index + 1} of ${slides.length}`} aria-pressed={current === index}><span /></button>
          ))}
        </div>
        <button className="bc-slideshow-button" type="button" onClick={() => selectSlide(selected + 1)} aria-label="Next photo"><SlideshowIcon name="next" /></button>
      </div>
      <span className="bc-slideshow-status" aria-live={autoplay ? "off" : "polite"} aria-atomic="true">Photo {current + 1} of {slides.length}: {slides[current].alt}</span>
    </div>
  );
}
