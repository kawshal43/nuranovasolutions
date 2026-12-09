import { useEffect } from "react";
import "./FluidSurfaces.css";

const CARDS =
  '[class$="-card"],[class*="-card "],.bc-service-tile,.education-feature-grid article,.ai-principle-grid article,.creative-detail-service-grid article';
const PANELS =
  '.sx-art-board,.sx-offer-detail,.sx-delivery-list,.sx-enquiry,.sx-enquiry-form,.bc-video-addon,.bc-video-note,.bc-finishing-photo,.bc-enquiry,.bc-enquiry-form,.bc-art-label,.bc-hero-photo,.project-browser,.project-path-panel,.web-package-content,.why-us-statement,.education-dashboard-band,.education-player-sidebar,.education-empty-state,.education-auth-modal,.education-profile-modal,.ai-capability-console,.ai-capability-display,.ai-lab-interface,.ai-stage-output,.bc-segment,.sx-jumpnav,.bc-jumpnav,.c-form,.c-info,[class$="-box"],[class*="-box "]';
const BUTTONS =
  'button,[role="button"],a[class*="button"],a[class*="btn"],.bc-finishing-tags>span';
const FIELDS =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="file"]):not([type="color"]),textarea,select';
const SELECTOR = [CARDS, PANELS, BUTTONS, FIELDS].join(",");
const BLOCKED =
  "svg,svg *,video,iframe,canvas,.ui-fluid-layer,.ui-fluid-layer *";
const NO_CHILDREN = new Set([
  "INPUT",
  "TEXTAREA",
  "SELECT",
  "IMG",
  "VIDEO",
  "IFRAME",
  "CANVAS",
  "UL",
  "OL",
  "TABLE",
  "TBODY",
  "TR",
]);
const MOTION_VARS = [
  "x",
  "y",
  "axis-x",
  "axis-y",
  "angle",
  "scale",
  "bend-a",
  "bend-b",
  "light-x",
  "light-y",
  "presence",
];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export default function FluidSurfaces() {
  useEffect(() => {
    const root = document.getElementById("root");
    const preference = matchMedia("(prefers-reduced-motion: reduce), (max-width: 839px), (hover: none), (pointer: coarse)");
    let stop = () => {};
    const start = () => {
      stop();
      if (!root || preference.matches) return;
      const states = new Map(),
        moving = new Set(),
        hovering = new Set();
      let frame = null,
        resizeFrame = null,
        lastTime = 0;

      const resetMotion = (state, cancelWave = false) => {
        Object.assign(state, {
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          p: 0,
          vp: 0,
          tx: 0,
          ty: 0,
          tp: 0,
        });
        MOTION_VARS.forEach((name) =>
          state.node.style.removeProperty("--ui-fluid-" + name),
        );
        state.node.removeAttribute("data-fluid-active");
        moving.delete(state);
        hovering.delete(state);
        if (cancelWave) {
          state.waveAnimation?.cancel();
          state.waveAnimation = null;
        }
      };
      const measureCorners = (state) => {
        const node = state.node;
        node.removeAttribute("data-fluid-kind");
        const style = getComputedStyle(node);
        for (const [corner, property] of [
          ["tl", "borderTopLeftRadius"],
          ["tr", "borderTopRightRadius"],
          ["br", "borderBottomRightRadius"],
          ["bl", "borderBottomLeftRadius"],
        ]) {
          node.style.setProperty(
            "--ui-fluid-radius-" + corner,
            (parseFloat(style[property]) || 0) + "px",
          );
        }
        node.dataset.fluidKind = state.kind;
      };
      const makeLayer = (state) => {
        if (NO_CHILDREN.has(state.node.tagName)) return;
        if (state.layer?.parentNode === state.node) return;
        state.waveAnimation?.cancel();
        const layer = document.createElement("span");
        layer.className = "ui-fluid-layer";
        layer.setAttribute("aria-hidden", "true");
        const sheen = document.createElement("span");
        sheen.className = "ui-fluid-sheen";
        const wave = document.createElement("span");
        wave.className = "ui-fluid-wave";
        layer.append(sheen, wave);
        state.node.append(layer);
        state.layer = layer;
        state.wave = wave;
      };
      const register = (node) => {
        if (!(node instanceof HTMLElement) || node.matches(BLOCKED)) return;
        if (states.has(node)) {
          makeLayer(states.get(node));
          return;
        }
        const kind = node.matches(CARDS)
          ? "card"
          : node.matches(BUTTONS)
            ? "button"
            : node.matches(FIELDS)
              ? "field"
              : "panel";
        if (
          ["MAIN", "HEADER", "FOOTER", "DIALOG"].includes(node.tagName) || (node.tagName === "NAV" && !node.matches(".sx-jumpnav,.bc-jumpnav"))
        )
          return;
        const staticPanel = node.matches(
          ".education-auth-modal,.education-profile-modal,.education-player-card",
        );
        const strength = staticPanel
          ? 0
          : node.closest(".navbar,.navbar-account-menu,.mobile-nav-dialog")
            ? 0.25
            : 1;
        const state = {
          node,
          kind,
          strength,
          visible: true,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          p: 0,
          vp: 0,
          tx: 0,
          ty: 0,
          tp: 0,
          originalPosition: node.style.position,
          layer: null,
          wave: null,
          waveAnimation: null,
        };
        states.set(node, state);
        if (
          getComputedStyle(node).position === "static" &&
          !NO_CHILDREN.has(node.tagName)
        )
          node.style.position = "relative";
        measureCorners(state);
        node.dataset.fluidSurface = "";
        makeLayer(state);
        visibilityObserver?.observe(node);
      };
      const scan = (node) => {
        if (!(node instanceof Element)) return;
        if (node.matches(SELECTOR)) register(node);
        node.querySelectorAll(SELECTOR).forEach(register);
      };
      const disposeState = (state) => {
        resetMotion(state, true);
        visibilityObserver?.unobserve(state.node);
        state.layer?.remove();
        state.node.removeAttribute("data-fluid-surface");
        state.node.removeAttribute("data-fluid-kind");
        for (const corner of ["tl", "tr", "br", "bl"])
          state.node.style.removeProperty("--ui-fluid-radius-" + corner);
        if (state.node.style.position === "relative")
          state.node.style.position = state.originalPosition;
        states.delete(state.node);
      };
      const visibilityObserver =
        typeof IntersectionObserver === "undefined"
          ? null
          : new IntersectionObserver((entries) => {
              for (const entry of entries) {
                const state = states.get(entry.target);
                if (!state) continue;
                state.visible = entry.isIntersecting;
                if (!state.visible) resetMotion(state, true);
              }
            });
      scan(root);
      const mutations = new MutationObserver((records) => {
        let removed = false;
        for (const record of records) {
          if (record.removedNodes.length) removed = true;
          if (states.has(record.target)) makeLayer(states.get(record.target));
          record.addedNodes.forEach(scan);
        }
        if (removed)
          for (const state of states.values())
            if (!root.contains(state.node)) disposeState(state);
      });
      mutations.observe(root, { childList: true, subtree: true });

      const paint = (state) => {
        const { node, kind, x, y, strength } = state,
          p = clamp(state.p, 0, 1),
          length = Math.hypot(x, y);
        const shift =
          kind === "card"
            ? 3.5
            : kind === "panel"
              ? 1.2
              : kind === "button"
                ? 1.4
                : 0;
        const tilt =
          kind === "card"
            ? 2
            : kind === "panel"
              ? 0.55
              : kind === "button"
                ? 0.8
                : 0;
        const lift =
          kind === "card"
            ? 3
            : kind === "panel"
              ? 0.8
              : kind === "button"
                ? 0.6
                : 0;
        const values = {
          x: (x * shift * strength).toFixed(3) + "px",
          y: ((y * shift - p * lift) * strength).toFixed(3) + "px",
          "axis-x": length > 0.001 ? (-y / length).toFixed(4) : "0",
          "axis-y": length > 0.001 ? (x / length).toFixed(4) : "1",
          angle: (length * tilt * strength).toFixed(3) + "deg",
          scale: (
            1 +
            p *
              (kind === "button" ? 0.006 : 0.003) *
              strength *
              (kind === "field" ? 0 : 1)
          ).toFixed(5),
          "bend-a":
            (
              (x + y) *
              (kind === "card" ? 2 : kind === "panel" ? 0.6 : 0) *
              strength
            ).toFixed(3) + "px",
          "bend-b":
            (
              (x - y) *
              (kind === "card" ? 2 : kind === "panel" ? 0.6 : 0) *
              strength
            ).toFixed(3) + "px",
          "light-x": (50 + x * 38).toFixed(2) + "%",
          "light-y": (50 + y * 38).toFixed(2) + "%",
          presence: p.toFixed(4),
        };
        for (const [name, value] of Object.entries(values))
          node.style.setProperty("--ui-fluid-" + name, value);
      };
      const tick = (time) => {
        frame = null;
        const dt = Math.min((time - lastTime) / 1000 || 1 / 60, 1 / 30);
        lastTime = time;
        for (const state of moving) {
          for (const [value, velocity, target] of [
            ["x", "vx", "tx"],
            ["y", "vy", "ty"],
            ["p", "vp", "tp"],
          ]) {
            state[velocity] +=
              ((state[target] - state[value]) * 180 - state[velocity] * 22) *
              dt;
            state[value] += state[velocity] * dt;
          }
          paint(state);
          if (
            Math.abs(state.x - state.tx) +
              Math.abs(state.y - state.ty) +
              Math.abs(state.p - state.tp) <
              0.002 &&
            Math.abs(state.vx) + Math.abs(state.vy) + Math.abs(state.vp) < 0.015
          ) {
            if (!state.tp) resetMotion(state);
            else {
              state.node.removeAttribute("data-fluid-active");
              moving.delete(state);
            }
          }
        }
        if (moving.size) frame = requestAnimationFrame(tick);
      };
      const wake = (state) => {
        moving.add(state);
        state.node.dataset.fluidActive = "true";
        if (frame === null) {
          lastTime = performance.now();
          frame = requestAnimationFrame(tick);
        }
      };
      const release = (state) => {
        state.tx = 0;
        state.ty = 0;
        state.tp = 0;
        if (
          Math.abs(state.x) +
            Math.abs(state.y) +
            Math.abs(state.p) +
            Math.abs(state.vx) +
            Math.abs(state.vy) +
            Math.abs(state.vp) >
          0.001
        )
          wake(state);
        else resetMotion(state);
      };
      const targets = (event) =>
        event
          .composedPath()
          .filter(
            (node) =>
              states.has(node) &&
              !node.disabled &&
              node.getAttribute("aria-disabled") !== "true",
          )
          .slice(0, 2)
          .map((node) => states.get(node));
      const move = (event) => {
        if (event.pointerType === "touch" || document.hidden) return;
        const next = new Set(targets(event));
        for (const state of hovering) if (!next.has(state)) release(state);
        hovering.clear();
        for (const state of next) {
          if (!state.visible) continue;
          const r = state.node.getBoundingClientRect();
          // Remove our small translation from the pointer's local coordinates.
          const offsetX =
              parseFloat(state.node.style.getPropertyValue("--ui-fluid-x")) ||
              0,
            offsetY =
              parseFloat(state.node.style.getPropertyValue("--ui-fluid-y")) ||
              0;
          state.tx = clamp(
            ((event.clientX - r.left + offsetX) / r.width - 0.5) * 2,
            -1,
            1,
          );
          state.ty = clamp(
            ((event.clientY - r.top + offsetY) / r.height - 0.5) * 2,
            -1,
            1,
          );
          state.tp = 1;
          hovering.add(state);
          wake(state);
        }
      };
      const ripple = (state, event) => {
        if (!state.visible || !state.wave) return;
        const r = state.node.getBoundingClientRect();
        const size = Math.min(480, Math.max(r.width, r.height) * 1.5);
        state.wave.style.width = size + "px";
        state.wave.style.height = size + "px";
        state.wave.style.left = event.clientX - r.left + "px";
        state.wave.style.top = event.clientY - r.top + "px";
        state.waveAnimation?.cancel();
        state.waveAnimation = state.wave.animate(
          [
            { opacity: 0.26, transform: "translate(-50%,-50%) scale(.08)" },
            { opacity: 0, transform: "translate(-50%,-50%) scale(1.5)" },
          ],
          { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)" },
        );
        state.waveAnimation.onfinish = () => {
          state.waveAnimation = null;
        };
      };
      const down = (event) => {
        if (!document.hidden)
          targets(event).forEach((state) => ripple(state, event));
      };
      const leave = (event) => {
        if (event.relatedTarget && root.contains(event.relatedTarget)) return;
        for (const state of hovering) release(state);
        hovering.clear();
      };
      const cancel = (event) =>
        targets(event).forEach((state) => {
          release(state);
          state.waveAnimation?.cancel();
          state.waveAnimation = null;
        });
      const pause = () => {
        if (document.hidden) {
          cancelAnimationFrame(frame);
          frame = null;
          states.forEach((state) => resetMotion(state, true));
        }
      };
      const resize = () => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() =>
          states.forEach(measureCorners),
        );
      };
      root.addEventListener("pointermove", move, {
        capture: true,
        passive: true,
      });
      root.addEventListener("pointerdown", down, {
        capture: true,
        passive: true,
      });
      root.addEventListener("pointerout", leave, { passive: true });
      root.addEventListener("pointercancel", cancel, {
        capture: true,
        passive: true,
      });
      document.addEventListener("visibilitychange", pause);
      window.addEventListener("resize", resize, { passive: true });
      stop = () => {
        mutations.disconnect();
        visibilityObserver?.disconnect();
        cancelAnimationFrame(frame);
        cancelAnimationFrame(resizeFrame);
        root.removeEventListener("pointermove", move, true);
        root.removeEventListener("pointerdown", down, true);
        root.removeEventListener("pointerout", leave);
        root.removeEventListener("pointercancel", cancel, true);
        document.removeEventListener("visibilitychange", pause);
        window.removeEventListener("resize", resize);
        states.forEach(disposeState);
      };
    };
    start();
    preference.addEventListener("change", start);
    return () => {
      preference.removeEventListener("change", start);
      stop();
    };
  }, []);
  return null;
}
