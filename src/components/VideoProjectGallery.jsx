import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { videoFilters, videoProjects } from "../data/videoMotionPortfolio";
import { ChevronIcon, PlayIcon, VideoThumbnail } from "./VideoProjectMedia";

const galleries = videoFilters.map((filter) => ({
  ...filter,
  projects: filter.id === "all"
    ? videoProjects
    : videoProjects.filter((project) => project.categories.includes(filter.id)),
}));

function ProjectCard({ project, expanded, onOpen, onPreview, onDismiss, onToggle }) {
  const detailsId = useId();

  return (
    <article
      className="vm-project-card"
      data-expanded={expanded}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") onPreview(project.id, "hover");
      }}
      onPointerLeave={() => onDismiss(project.id, "hover")}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onDismiss(project.id, "focus");
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && expanded) {
          event.stopPropagation();
          onDismiss(project.id);
        }
      }}
    >
      <button
        type="button"
        className="vm-project-trigger"
        aria-label={`Play ${project.title}`}
        aria-describedby={`${detailsId}-description`}
        aria-haspopup="dialog"
        onFocus={(event) => {
          if (event.currentTarget.matches(":focus-visible")) onPreview(project.id, "focus");
        }}
        onClick={(event) => onOpen(project, event.currentTarget)}
      >
        <span className="vm-project-media">
          <VideoThumbnail project={project} />
          <span className="vm-play"><PlayIcon /></span>
        </span>
        <strong className="vm-project-title">{project.title}</strong>
        <span className="vm-project-details" id={detailsId} aria-hidden={!expanded}>
          <span className="vm-project-label">{project.label}</span>
          <span className="vm-project-description" id={`${detailsId}-description`}>{project.description}</span>
          <span className="vm-project-meta">
            <span><span className="vm-sr-only">Duration </span>{project.duration}</span>
            <span className="vm-card-play-label"><PlayIcon /> Play video</span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className="vm-project-toggle"
        aria-label={`${expanded ? "Hide" : "Show"} details for ${project.title}`}
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => onToggle(project.id)}
      >
        <ChevronIcon />
      </button>
    </article>
  );
}

export default function VideoProjectGallery({ onOpen }) {
  const [selection, setSelection] = useState({ current: 0, previous: null, direction: 1 });
  const [preview, setPreview] = useState(null);
  const tabs = useRef(null);
  const panels = useRef([]);
  const viewport = useRef(null);

  useEffect(() => {
    if (preview?.source !== "toggle") return;
    const dismissOutside = (event) => {
      if (!event.target.closest?.(".vm-project-card[data-expanded='true']")) setPreview(null);
    };
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [preview]);

  const showPreview = (id, source) => {
    setPreview((current) => {
      if (current?.id === id && (current.source === "toggle" || current.source === "focus")) return current;
      return { id, source };
    });
  };

  const dismissPreview = (id, source) => {
    setPreview((current) => current?.id === id && (!source || current.source === source) ? null : current);
  };

  const togglePreview = (id) => {
    setPreview((current) => current?.id === id ? null : { id, source: "toggle" });
  };

  useLayoutEffect(() => {
    if (selection.previous === null) return;
    const current = panels.current[selection.current];
    const previous = panels.current[selection.previous];
    const travel = Math.min(96, viewport.current.clientWidth * 0.14) * selection.direction;
    const leaving = previous.animate(
      [selection.leavingFrom, { opacity: 0, transform: `translateX(${-travel}px)` }],
      { duration: 255, easing: "cubic-bezier(.3,0,.85,.6)", fill: "both" },
    );
    const arriving = current.animate(
      [selection.arrivingFrom ?? { opacity: 0, transform: `translateX(${travel}px)` }, { opacity: 1, transform: "translateX(0)" }],
      { duration: 390, easing: "cubic-bezier(.2,.75,.2,1)", fill: "both" },
    );

    arriving.onfinish = () => {
      setSelection((latest) => latest === selection ? { ...latest, previous: null } : latest);
    };

    return () => {
      arriving.onfinish = null;
      leaving.cancel();
      arriving.cancel();
    };
  }, [selection]);

  const select = (index) => {
    if (index === selection.current) return;
    setPreview(null);
    const getFrame = (panel) => {
      if (panel.hidden) return undefined;
      const { opacity, transform } = getComputedStyle(panel);
      return { opacity, transform };
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSelection({
      current: index,
      previous: reduce ? null : selection.current,
      direction: index > selection.current ? 1 : -1,
      leavingFrom: reduce ? undefined : getFrame(panels.current[selection.current]),
      arrivingFrom: reduce ? undefined : getFrame(panels.current[index]),
    });
  };

  const moveFocus = (event, index) => {
    let nextIndex;
    const count = galleries.length;
    switch (event.key) {
      case "ArrowLeft": nextIndex = (index - 1 + count) % count; break;
      case "ArrowRight": nextIndex = (index + 1) % count; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = count - 1; break;
      default: return;
    }
    event.preventDefault();
    tabs.current.querySelectorAll("[role='tab']")[nextIndex].focus({ preventScroll: true });
    select(nextIndex);
  };

  return (
    <section className="vm-work vm-section" id="selected-work" aria-labelledby="vm-work-title">
      <h2 id="vm-work-title">Selected work</h2>
      <div className="vm-tab-stage">
        <div
          ref={tabs}
          className="vm-tab-stack"
          role="tablist"
          aria-label="Project categories"
          style={{
            "--vm-tab-index": selection.current,
            "--vm-mobile-column": selection.current % 2,
            "--vm-mobile-row": Math.floor(selection.current / 2),
          }}
        >
          {galleries.map((gallery, index) => (
            <button
              key={gallery.id}
              type="button"
              role="tab"
              id={`vm-tab-${gallery.id}`}
              aria-controls={`vm-panel-${gallery.id}`}
              aria-selected={selection.current === index}
              tabIndex={selection.current === index ? 0 : -1}
              onClick={() => select(index)}
              onKeyDown={(event) => moveFocus(event, index)}
            >
              {gallery.label}
            </button>
          ))}
        </div>
      </div>

      <div className="vm-gallery-viewport" ref={viewport} data-transitioning={selection.previous !== null}>
        {galleries.map((gallery, index) => {
          const leaving = selection.previous === index;
          const visible = selection.current === index || leaving;
          return (
            <div
              key={gallery.id}
              ref={(node) => { panels.current[index] = node; }}
              id={`vm-panel-${gallery.id}`}
              className={`vm-project-panel${leaving ? " is-leaving" : ""}`}
              role="tabpanel"
              aria-labelledby={`vm-tab-${gallery.id}`}
              aria-hidden={leaving ? true : undefined}
              inert={leaving}
              hidden={!visible}
            >
              {visible && (
                <div className="vm-project-grid">
                  {gallery.projects.map((project) => (
                    <ProjectCard
                      key={project.id}
                      project={project}
                      expanded={!leaving && preview?.id === project.id}
                      onPreview={showPreview}
                      onDismiss={dismissPreview}
                      onToggle={togglePreview}
                      onOpen={(item, trigger) => onOpen(item, gallery.projects, trigger)}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
