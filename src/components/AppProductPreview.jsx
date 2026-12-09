import { useId, useState } from "react";
import AppScreenshotGallery from "./AppScreenshotGallery";
import { appScreenshotSets } from "../data/appScreenshots";
import "./AppProductPreview.css";

const WORKFLOWS = {
  haara: {
    label: "Recovery workflow",
    icons: ["disk", "scan", "restore"],
    steps: [
      {
        title: "Choose a source",
        description:
          "Inspect your connected disk or volume and choose where to look for deleted files. HAARA opens recovery sources with read-only access.",
      },
      {
        title: "Scan & preview",
        description:
          "Choose a scan mode, filter the results, and preview candidate files before deciding what to recover.",
      },
      {
        title: "Restore elsewhere",
        description:
          "Save recovered copies to a different physical disk, then review the results and export a recovery report.",
      },
    ],
  },
  "nova-cap": {
    label: "Performance workflow",
    icons: ["camera", "motion", "rig"],
    steps: [
      {
        title: "Bring your footage",
        description:
          "Load your performance footage and synchronise the camera views. Nova Cap supports one to six body cameras for a take.",
      },
      {
        title: "Reconstruct motion",
        description:
          "Process the footage locally with your CUDA GPU to capture body and hand motion, with face capture options for your performance.",
      },
      {
        title: "Continue in Blender",
        description:
          "Bring the captured motion into Blender, retarget it to your character, and refine the animation for your scene.",
      },
    ],
  },
  "vps-manager": {
    label: "Server workflow",
    icons: ["connect", "workspace", "monitor"],
    steps: [
      {
        title: "Connect securely",
        description:
          "Connect to your Ubuntu server through SSH and verify its host fingerprint. No remote management agent is required.",
      },
      {
        title: "Open a workspace",
        description:
          "Work with remote files, an editor, and terminal tabs in a dedicated server workspace, with transfers over SFTP.",
      },
      {
        title: "Monitor & manage",
        description:
          "Check server resources, inspect systemd services and logs, and manage supported APT packages from the same workspace.",
      },
    ],
  },
};

function WorkflowIcon({ name }) {
  const paths = {
    disk: <><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
    scan: <><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 12h10M12 7v10" /><circle cx="12" cy="12" r="3" /></>,
    restore: <><path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M8 16l3 3 5-6" /></>,
    camera: <><rect x="3" y="6" width="13" height="13" rx="3" /><path d="m16 10 5-3v11l-5-3M7 3h5" /><circle cx="9.5" cy="12.5" r="2.5" /></>,
    motion: <><circle cx="12" cy="4" r="2" /><path d="m5 10 7-3 7 3M12 7v7m0 0-5 7m5-7 5 7M4 5H2m20 0h-2M2 17h2m16 0h2" /><circle cx="12" cy="14" r="1" /></>,
    rig: <><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M12 12 3 7m9 5v10" /><circle cx="12" cy="12" r="2" /></>,
    connect: <><rect x="3" y="10" width="18" height="11" rx="3" /><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3" /><circle cx="12" cy="14" r="1" /></>,
    workspace: <><rect x="2" y="3" width="20" height="18" rx="3" /><path d="M2 8h20M9 8v13m4-9 3 2-3 2m4 1h2M5 5.5h.01M8 5.5h.01" /></>,
    monitor: <><rect x="2" y="3" width="20" height="15" rx="3" /><path d="M8 22h8m-4-4v4M5 12h3l2-5 4 8 2-4h3" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] || paths.workspace}
    </svg>
  );
}

/** An interactive workflow illustration, rather than a simulated app screen. */
function AppWorkflowPreview({ app, steps, className = "" }) {
  const id = useId();
  const [selection, setSelection] = useState({ slug: app?.slug, index: 0 });
  const workflow = WORKFLOWS[app?.slug] || WORKFLOWS.haara;
  const items = steps?.length ? steps.slice(0, 3) : workflow.steps;
  const selectedIndex = selection.slug === app?.slug && selection.index < items.length
    ? selection.index
    : 0;
  const selected = items[selectedIndex];
  const panelId = `${id}-detail`;

  return (
    <figure className={`app-visual app-visual--${app?.slug || "haara"} ${className}`} aria-labelledby={`${id}-heading`}>
      <figcaption className="app-visual-caption">
        <div>
          <span className="app-visual-product">{app?.name || "HAARA"}</span>
          <h2 className="app-visual-heading" id={`${id}-heading`}>{workflow.label}</h2>
        </div>
        <span className="app-visual-count" aria-hidden="true">
          {String(selectedIndex + 1).padStart(2, "0")}<span> / {String(items.length).padStart(2, "0")}</span>
        </span>
      </figcaption>

      <div className="app-visual-stages" role="group" aria-label={`${app?.name || "App"} workflow steps`}>
        {items.map((step, index) => (
          <button
            className="app-visual-step"
            type="button"
            key={`${index}-${step.title}`}
            id={`${id}-step-${index}`}
            aria-pressed={selectedIndex === index}
            aria-controls={panelId}
            onClick={() => setSelection({ slug: app?.slug, index })}
          >
            <span className="app-visual-step-icon"><WorkflowIcon name={workflow.icons[index]} /></span>
            <span className="app-visual-step-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="app-visual-step-title">{step.title}</span>
          </button>
        ))}
      </div>

      <div className="app-visual-detail" id={panelId} role="region" aria-labelledby={`${id}-step-${selectedIndex}`} aria-live="polite" aria-atomic="true">
        <span className="app-visual-detail-icon"><WorkflowIcon name={workflow.icons[selectedIndex]} /></span>
        <div>
          <span className="app-visual-detail-label">Step {String(selectedIndex + 1).padStart(2, "0")}</span>
          <h3 className="app-visual-detail-title">{selected.title}</h3>
          <p className="app-visual-description">{selected.description}</p>
        </div>
      </div>
      <p className="app-visual-hint">Choose a step to explore the workflow.</p>
    </figure>
  );
}

export default function AppProductPreview(props) {
  const media = appScreenshotSets[props.app?.slug];
  return media
    ? <AppScreenshotGallery key={props.app.slug} app={props.app} media={media} />
    : <AppWorkflowPreview {...props} />;
}
