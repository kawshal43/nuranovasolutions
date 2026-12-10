import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { WHEEL_POSTER_SIZES } from "../lib/videoMotionPosters";
import { PlayIcon, VideoThumbnail } from "./VideoProjectMedia";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrap = (index, length) => ((index % length) + length) % length;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function VideoProjectWheel({ projects, onOpen }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef(null);
  const cards = useRef([]);
  const position = useRef(0);
  const destination = useRef(0);
  const frame = useRef(0);
  const gesture = useRef(null);
  const skipPointerClick = useRef(false);
  const count = projects.length;

  const paint = useCallback((nextPosition) => {
    position.current = nextPosition;
    cards.current.forEach((card, index) => {
      if (!card) return;
      // Every frame uses the same angle, including when the project order wraps.
      const angle = (index - nextPosition) * (2 * Math.PI / count);
      const depth = Math.cos(angle);
      const front = Math.max(0, depth);
      const offset = Math.sin(angle);
      const opacity = front ** 1.7;

      if (opacity <= 0.02) {
        card.style.visibility = "hidden";
        return;
      }

      card.style.setProperty("--wheel-x", `${(offset * 78).toFixed(3)}%`);
      card.style.setProperty("--wheel-y", `${((1 - front) * 9).toFixed(3)}%`);
      card.style.setProperty("--wheel-turn", `${(-offset * 18).toFixed(3)}deg`);
      card.style.setProperty("--wheel-scale", (0.48 + 0.52 * front ** 2).toFixed(4));
      card.style.setProperty("--wheel-blur", `${((1 - front) * 6).toFixed(2)}px`);
      card.style.setProperty("--wheel-caption", clamp((front - 0.82) / 0.18, 0, 1).toFixed(3));
      card.style.opacity = opacity.toFixed(4);
      card.style.zIndex = String(Math.round((depth + 1) * 500));
      card.style.visibility = "visible";
    });
  }, [count]);

  useLayoutEffect(() => {
    paint(0);
    return () => cancelAnimationFrame(frame.current);
  }, [paint]);

  const rotateTo = useCallback((target) => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    destination.current = target;
    const start = position.current;
    const distance = target - start;

    const finish = () => {
      // Normalize only at rest. Whole turns have identical geometry.
      const index = wrap(target, count);
      destination.current = index;
      paint(index);
      setActiveIndex(index);
      frame.current = 0;
      if (stageRef.current?.contains(document.activeElement)) {
        cards.current[index]?.focus({ preventScroll: true });
      }
    };

    if (reducedMotion() || Math.abs(distance) < 0.002) {
      finish();
      return;
    }

    const startedAt = performance.now();
    const duration = clamp(370 + 120 * Math.abs(distance), 380, 760);
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      if (progress === 1) {
        finish();
        return;
      }
      paint(start + distance * (1 - (1 - progress) ** 3));
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [count, paint]);

  const step = useCallback((direction) => {
    rotateTo(destination.current + direction);
  }, [rotateTo]);

  useEffect(() => {
    const stage = stageRef.current;
    let lastTurn = -Infinity;
    const handleWheel = (event) => {
      if (event.ctrlKey || gesture.current?.dragging) return;
      // Keep normal page scrolling until the user focuses the deck.
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!horizontal && !event.shiftKey && !stage.contains(document.activeElement)) return;
      const delta = horizontal ? event.deltaX : event.deltaY;
      if (!delta) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastTurn < 340) return;
      lastTurn = now;
      step(Math.sign(delta));
    };
    stage.addEventListener("wheel", handleWheel, { passive: false });
    return () => stage.removeEventListener("wheel", handleWheel);
  }, [step]);

  const startDrag = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    skipPointerClick.current = false;
    gesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };

  const moveDrag = (event) => {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    const verticalDistance = event.clientY - drag.y;
    const stage = event.currentTarget;

    if (!drag.dragging) {
      if (Math.abs(distance) < 8 || Math.abs(distance) < Math.abs(verticalDistance)) return;
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      drag.dragging = true;
      drag.origin = position.current;
      drag.stepWidth = clamp(stage.clientWidth * 0.32, 138, 240);
      stage.dataset.dragging = "true";
      stage.setPointerCapture(event.pointerId);
    }

    if (!reducedMotion()) paint(drag.origin - distance / drag.stepWidth);
  };

  const endDrag = (event) => {
    const drag = gesture.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (!drag.dragging) return;

    delete event.currentTarget.dataset.dragging;
    skipPointerClick.current = true;
    const distance = drag.x - event.clientX;
    const bias = event.type === "pointerup" && Math.abs(distance) > 30
      ? Math.sign(distance) * 0.24
      : 0;
    const end = event.type === "pointerup" ? drag.origin + distance / drag.stepWidth : position.current;
    rotateTo(Math.round(end + bias));
  };

  const handleCaptureLoss = (event) => {
    // On touch, capture moves from the thumbnail to the stage. Ignore the thumbnail's event.
    if (event.target === event.currentTarget) endDrag(event);
  };

  const selectCard = (event, index) => {
    if (skipPointerClick.current && event.detail > 0) return;
    const nearest = index + Math.round((position.current - index) / count) * count;
    if (Math.abs(nearest - position.current) < 0.025 && frame.current === 0) {
      onOpen(projects[index], projects, event.currentTarget);
    } else {
      rotateTo(nearest);
    }
  };

  return (
    <div
      className="vm-hero-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Video portfolio"
      aria-describedby="vm-wheel-help"
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        step(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        ref={stageRef}
        className="vm-carousel-stage"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={handleCaptureLoss}
        onPointerLeave={() => { if (!gesture.current?.dragging) gesture.current = null; }}
      >
        {projects.map((project, index) => {
          const selected = index === activeIndex;
          const offset = wrap(index - activeIndex, count);
          const proximity = Math.min(offset, count - offset);
          return (
            <button
              key={project.id}
              ref={(node) => { cards.current[index] = node; }}
              type="button"
              className="vm-carousel-card"
              tabIndex={selected ? 0 : -1}
              aria-hidden={proximity > 2 ? true : undefined}
              aria-haspopup={selected ? "dialog" : undefined}
              aria-label={selected ? `Play ${project.title}` : `Show ${project.title}`}
              onClick={(event) => selectCard(event, index)}
            >
              <VideoThumbnail
                project={project}
                eager={selected}
                priority={index === 0}
                sizes={selected ? WHEEL_POSTER_SIZES : undefined}
              />
              <span className="vm-carousel-shade" aria-hidden="true" />
              <span className="vm-play"><PlayIcon /></span>
              <span className="vm-carousel-title">{project.title}</span>
            </button>
          );
        })}
      </div>
      <span className="vm-sr-only" id="vm-wheel-help">Use the left and right arrow keys to browse videos.</span>
      <span className="vm-sr-only" role="status">{projects[activeIndex].title}</span>
    </div>
  );
}
