import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronIcon } from "./VideoProjectMedia";

export default function VideoProjectPlayer({ project, queue, onClose, onNavigate }) {
  const dialog = useRef(null);

  useLayoutEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      className="vm-player-modal"
      aria-labelledby="vm-player-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current.close();
      }}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (queue.length < 2 || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        event.preventDefault();
        onNavigate(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div className="vm-player-content">
        <div className="vm-player-topbar">
          <span>{project.label} / {project.duration}</span>
          <button type="button" onClick={() => dialog.current.close()} aria-label="Close video player" autoFocus>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
        <div className="vm-player-frame">
          <iframe
            key={project.id}
            src={`https://www.youtube-nocookie.com/embed/${project.id}?autoplay=1&rel=0&playsinline=1`}
            title={project.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <span className="vm-player-watermark" aria-hidden="true">NuraNova</span>
        </div>
        <div className="vm-player-info">
          <div>
            <h2 id="vm-player-title">{project.title}</h2>
            <p>{project.description}</p>
          </div>
          {queue.length > 1 && (
            <div className="vm-player-nav" role="group" aria-label="Video navigation">
              <button type="button" onClick={() => onNavigate(-1)} aria-label="Previous video"><ChevronIcon direction="left" />Previous</button>
              <button type="button" onClick={() => onNavigate(1)} aria-label="Next video">Next<ChevronIcon /></button>
            </div>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
