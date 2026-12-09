import { useEffect, useId, useRef, useState } from "react";
import ResponsiveImage from "./ResponsiveImage";
import "./HaaraScreenshots.css";

export default function AppScreenshotGallery({ app, media }) {
  const screenshots = media.screens;
  const id = useId();
  const [index, setIndex] = useState(0);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  const [zoomed, setZoomed] = useState(false);
  const dialog = useRef(null);
  const thumbnails = useRef(null);
  const screen = screenshots[index];
  const source = screen[theme] || screen.src;
  const versionLabel = screen.versionLabel || media.versionLabel;

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setTheme(root.dataset.theme === "dark" ? "dark" : "light"));
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const strip = thumbnails.current;
    const button = strip?.querySelectorAll("button")[index];
    if (!strip || !button) return;
    if (button.offsetLeft < strip.scrollLeft) strip.scrollLeft = button.offsetLeft;
    else if (button.offsetLeft + button.offsetWidth > strip.scrollLeft + strip.clientWidth)
      strip.scrollLeft = button.offsetLeft + button.offsetWidth - strip.clientWidth;
  }, [index]);

  function showFullSize() {
    setZoomed(false);
    dialog.current?.showModal();
  }

  function nextScreen(direction) {
    setIndex((current) => (current + direction + screenshots.length) % screenshots.length);
    setZoomed(false);
  }

  return (
    <figure className="haara-gallery" data-app={app.slug} style={{ "--screenshot-ratio": `${screen.width} / ${screen.height}`, "--screenshot-width": `${screen.width}px` }} aria-labelledby={`${id}-heading`}>
      <div className="haara-gallery-heading">
        <div><span className="haara-gallery-eyebrow">{app.name} · {media.subtitle}</span><h2 id={`${id}-heading`}>Inside {app.name}</h2></div>
        <span className="haara-gallery-version">{versionLabel}</span>
      </div>
      <button className="haara-gallery-preview" type="button" onClick={showFullSize} aria-label={`View ${screen.title} screenshot full size`}>
        <ResponsiveImage src={source} alt={screen.alt} width={screen.width} height={screen.height} sizes="(max-width: 800px) calc(100vw - 80px), 580px" loading="eager" />
        <span className="haara-gallery-expand"><span aria-hidden="true">⤢</span> View full size</span>
      </button>
      <div ref={thumbnails} className="haara-gallery-tabs" role="group" aria-label={`Choose a ${app.name} screenshot`}>
        {screenshots.map((item, itemIndex) => (
          <button key={item.id} type="button" aria-pressed={index === itemIndex} aria-controls={`${id}-caption`} onClick={() => setIndex(itemIndex)}>
            <ResponsiveImage src={item[theme] || item.src} alt="" aria-hidden="true" width={item.width} height={item.height} sizes="130px" />
            <span>{item.title}</span>
          </button>
        ))}
      </div>
      <figcaption className="haara-gallery-caption" id={`${id}-caption`} aria-live="polite" aria-atomic="true">
        <h3>{screen.title}</h3>
        <p>{screen.description}</p>
        <span>{screen.captureNote || media.captureNote}</span>
      </figcaption>

      <dialog
        ref={dialog}
        className="haara-lightbox"
        aria-labelledby={`${id}-full-title`}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current.close(); }}
        onKeyDown={(event) => {
          if (!zoomed && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            event.preventDefault();
            nextScreen(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <div className="haara-lightbox-content">
          <header className="haara-lightbox-header">
            <div><span>{app.name} · {versionLabel}</span><h2 id={`${id}-full-title`}>{screen.title}</h2></div>
            <div className="haara-lightbox-actions">
              <button type="button" onClick={() => nextScreen(-1)} aria-label="Previous screenshot">←</button>
              <button type="button" onClick={() => nextScreen(1)} aria-label="Next screenshot">→</button>
              <button type="button" onClick={() => setZoomed((current) => !current)} aria-pressed={zoomed}>{zoomed ? "Fit to screen" : "Actual size"}</button>
              <button type="button" onClick={() => dialog.current.close()} aria-label="Close screenshot">✕</button>
            </div>
          </header>
          <div className={`haara-lightbox-image ${zoomed ? "is-zoomed" : ""}`}>
            <img src={source} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" />
          </div>
          <p>{screen.description}{zoomed ? " Scroll to inspect the full screenshot." : ""}</p>
        </div>
      </dialog>
    </figure>
  );
}
