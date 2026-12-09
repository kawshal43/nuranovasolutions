import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { getAppBySlug } from "../data/apps";
import AppEmblem from "../components/AppEmblem";
import "./Apps.css";
import "./AppGuide.css";

function DownloadIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5v11.2m0 0l4.2-4.2M12 14.7l-4.2-4.2M4.5 17.5v1.3A1.7 1.7 0 006.2 20.5h11.6a1.7 1.7 0 001.7-1.7v-1.3"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const AVAILABLE_TOC_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "screens", label: "Main Screens" },
  { id: "recovery", label: "Recovery Features" },
  { id: "workflow", label: "Safe Workflow" },
  { id: "diagnostics", label: "Diagnostics & Data" },
  { id: "install", label: "Install & Agreement" },
  { id: "tech", label: "Tech & Dev" },
  { id: "limits", label: "Verification & Limits" },
];

const UPCOMING_TOC_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "pipeline", label: "How It Works" },
  { id: "capabilities", label: "Capabilities" },
  { id: "modules", label: "Core Modules" },
  { id: "tech-notes", label: "Tech & Updates" },
];

export default function AppGuide() {
  const { slug } = useParams();
  const { hash } = useLocation();
  const app = getAppBySlug(slug);
  const isUpcoming = app?.status === "upcoming";
  const updateLink = app?.companyLinks.find((link) => link.label === "Nuranova Solutions Facebook");

  const tocItems = useMemo(
    () => (isUpcoming ? UPCOMING_TOC_ITEMS : AVAILABLE_TOC_ITEMS),
    [isUpcoming]
  );

  const [copiedKey, setCopiedKey] = useState(null);
  const [prevSlug, setPrevSlug] = useState(slug);
  const [activeSection, setActiveSection] = useState(() =>
    tocItems.find((item) => item.id === hash.slice(1))?.id ?? "overview"
  );

  useEffect(() => {
    if (!app) return undefined;
    const previousTitle = document.title;
    document.title = `${app.name} Guide | NuraNova Solutions`;
    return () => { document.title = previousTitle; };
  }, [app]);

  if (prevSlug !== slug) {
    setPrevSlug(slug);
    setActiveSection(tocItems.find((item) => item.id === hash.slice(1))?.id ?? "overview");
    setCopiedKey(null);
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = hash && document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "auto", block: "start" });
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [slug, hash]);

  useEffect(() => {
    const sections = tocItems.map((item) => document.getElementById(item.id)).filter(Boolean);
    if (!sections.length) return undefined;

    let frame = null;
    const update = () => {
      frame = null;
      const paddingTop = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const toc = document.querySelector(".app-guide-page .ad-toc");
      const readingLine = (toc?.getBoundingClientRect().bottom ?? 132) + 16;
      let next = sections[0].id;

      for (const section of sections) {
        // Native anchor placement includes both scroll padding and scroll margin.
        const marginTop = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        const threshold = Math.max(readingLine, paddingTop + marginTop) + 2;
        if (section.getBoundingClientRect().top <= threshold) next = section.id;
      }

      setActiveSection((current) => current === next ? current : next);
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [slug, tocItems]);

  if (!app) {
    return <Navigate to="/apps" replace />;
  }

  async function handleCopy(key, text) {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    }
  }

  function scrollToGuideSection(event, id) {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    setActiveSection(id);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    window.history.replaceState(window.history.state, "", `#${id}`);
  }

  if (isUpcoming) {
    return (
      <main className="app-guide-page">
        <div className="app-guide-shell">
          <Link to={`/apps/${app.slug}`} className="app-back-link">
            <span aria-hidden="true">←</span>
            <span>{app.name} introduction</span>
          </Link>

          <header className="ad-hero">
            <div className="ad-hero-top">
              <div className="ad-hero-identity">
                <div className="app-head-row">
                  <AppEmblem slug={app.slug} />
                  <div>
                    <div className="app-badges">
                      <span className="app-badge app-badge--free">Free</span>
                      <span className="app-badge app-badge--upcoming">{app.releaseBadge}</span>
                    </div>
                    <h1 className="app-title">{app.name} technical guide</h1>
                    <p className="app-subtitle">{app.subtitle}</p>
                  </div>
                </div>

                <div className="ad-meta-line">
                  <span>
                    <strong>Status:</strong> Coming Soon
                  </span>
                  {app.version !== "Upcoming" ? (
                    <span>
                      <strong>Current Build:</strong> v{app.version}
                    </span>
                  ) : null}
                  <span>
                    <strong>Updated:</strong> {app.updatedAt}
                  </span>
                  <span>
                    <strong>Company:</strong> {app.company}
                  </span>
                  {app.credits ? (
                    <span>
                      <strong>Team:</strong> {app.credits}
                    </span>
                  ) : null}
                  {app.licenseLabel ? (
                    <span>
                      <strong>License:</strong> {app.licenseLabel}
                    </span>
                  ) : null}
                </div>

                <p className="app-desc" style={{ marginBottom: 0 }}>
                  {app.summary}
                </p>
              </div>

              <div className="ad-download-box">
                <div className="ad-upcoming-status-box">Coming Soon · 100% Free</div>
                <div className="ad-download-meta">
                  <span>{app.category}</span>
                  <span>{app.version === "Upcoming" ? "In Packaging" : `v${app.version}`}</span>
                </div>
                <p className="ad-format-note">
                  <strong>Target:</strong> {app.platform}
                </p>
                <p className="ad-format-note">
                  <strong>Runtime:</strong> {app.runtime}
                </p>
                <Link
                  to={`/apps/${app.slug}`}
                  className="app-btn-secondary"
                  style={{ width: "100%", marginTop: 4 }}
                >
                  <span>Explore {app.name}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>

            <div className="ad-alert ad-alert--info" role="note">
              <strong style={{ flexShrink: 0 }}>Upcoming Release:</strong>
              <span>{app.statusNotice}</span>
            </div>

            <div className="ad-facts-grid">
              {app.quickFacts.map((fact) => (
                <div key={fact.label} className="ad-fact">
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </div>
              ))}
            </div>
          </header>

          <nav className="ad-toc" aria-label="Preview sections">
            {tocItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={activeSection === item.id ? "is-active" : ""}
                aria-current={activeSection === item.id ? "true" : undefined}
                onClick={(event) => scrollToGuideSection(event, item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <section id="overview" className="ad-section">
            <span className="ad-section-kicker">What it does</span>
            <h2 className="ad-section-title">Key features planned for release</h2>
            <p className="ad-section-lead">{app.tagline}</p>

            <div className="ad-grid-3">
              {app.highlights.map((item) => (
                <div key={item.title} className="ad-subcard">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              ))}
            </div>

            {app.speedPresets?.length ? (
              <>
                <h3 style={{ margin: "24px 0 12px", fontSize: 16, fontWeight: 800 }}>
                  GPU Speed Presets
                </h3>
                <div className="ad-grid-3">
                  {app.speedPresets.map((preset) => (
                    <div key={preset.name} className="ad-subcard">
                      <div className="ad-mode-head">
                        <h3>{preset.name}</h3>
                        <span className="app-badge app-badge--version">{preset.badge}</span>
                      </div>
                      <div className="ad-mode-limit">{preset.limit}</div>
                      <p>{preset.description}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </section>

          <section id="pipeline" className="ad-section">
            <span className="ad-section-kicker">Workflow</span>
            <h2 className="ad-section-title">How {app.name} works</h2>
            <p className="ad-section-lead">
              End-to-end workflow built to run fast, predictably, and directly under your control.
            </p>
            <div className="ad-steps">
              {app.pipelineSteps.map((item) => (
                <div key={item.step} className="ad-step">
                  <span className="ad-step-num">{item.step}</span>
                  <h3>{item.title}</h3>
                  <p>{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="capabilities" className="ad-section">
            <span className="ad-section-kicker">Deep dive</span>
            <h2 className="ad-section-title">Capabilities &amp; current scope</h2>
            <div className="ad-grid-2">
              {app.modeGroups.map((group) => (
                <div key={group.title} className="ad-subcard">
                  <h3>{group.title}</h3>
                  <ul className="ad-list" style={{ marginTop: 10 }}>
                    {group.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section id="modules" className="ad-section">
            <span className="ad-section-kicker">Architecture</span>
            <h2 className="ad-section-title">Core modules inside {app.name}</h2>
            <div className="ad-grid-2">
              {app.modules.map((mod) => (
                <div key={mod.name} className="ad-subcard">
                  <h3>{mod.name}</h3>
                  <p>{mod.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="tech-notes" className="ad-section">
            <span className="ad-section-kicker">Technology &amp; release updates</span>
            <h2 className="ad-section-title">Built with modern native tooling</h2>
            <div className="ad-pill-row" style={{ marginBottom: 18 }}>
              {app.techStack.map((tech) => (
                <span key={tech} className="ad-pill">
                  {tech}
                </span>
              ))}
            </div>

            <ul className="ad-list" style={{ marginTop: 0 }}>
              {app.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>

            <h3 style={{ margin: "24px 0 4px", fontSize: 15, fontWeight: 800 }}>
              Follow for release announcements
            </h3>
            <div className="ad-link-grid">
              {app.companyLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="ad-ext-link"
                >
                  <div>
                    <strong>{link.label}</strong>
                    <small>{link.brand}</small>
                  </div>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </section>

          <section className="ad-bottom-cta">
            <div>
              <h2>{app.name} · Coming soon</h2>
              <p>
                Follow NuraNova for {app.name} release announcements and updates.
              </p>
            </div>
            <div className="app-actions" style={{ marginBottom: 0 }}>
              <Link to={`/apps/${app.slug}`} className="app-btn-primary">
                <span>Back to {app.name}</span>
                <span aria-hidden="true">→</span>
              </Link>
              {updateLink && (
                <a href={updateLink.url} target="_blank" rel="noreferrer" className="app-btn-secondary">
                  Follow updates <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="app-guide-page">
      <div className="app-guide-shell">
        <Link to={`/apps/${app.slug}`} className="app-back-link">
          <span aria-hidden="true">←</span>
          <span>{app.name} introduction</span>
        </Link>

        {/* HERO */}
        <header className="ad-hero">
          <div className="ad-hero-top">
            <div className="ad-hero-identity">
              <div className="app-head-row">
                <AppEmblem slug={app.slug} />
                <div>
                  <div className="app-badges">
                    <span className="app-badge app-badge--free">Free</span>
                    <span className="app-badge app-badge--version">v{app.version}</span>
                    <span className="app-badge app-badge--stage">{app.releaseBadge}</span>
                  </div>
                  <h1 className="app-title">{app.name} App Guide</h1>
                  <p className="app-subtitle">{app.subtitle}</p>
                </div>
              </div>

              <div className="ad-meta-line">
                <span>
                  <strong>Version:</strong> {app.version}
                </span>
                <span>
                  <strong>Updated:</strong> {app.updatedAt}
                </span>
                <span>
                  <strong>Company:</strong> {app.company}
                </span>
                {app.relatedBrand ? (
                  <span>
                    <strong>Related brand:</strong> {app.relatedBrand}
                  </span>
                ) : null}
              </div>

              <p className="app-desc" style={{ marginBottom: 0 }}>
                {app.summary}
              </p>
            </div>

            <div className="ad-download-box">
              <a
                href={app.download.url}
                download={app.download.fileName}
                className="app-btn-primary"
                style={{ width: "100%" }}
              >
                <DownloadIcon />
                <span>{app.download.label}</span>
              </a>
              <div className="ad-download-meta">
                <span>{app.download.installerType}</span>
                <span>{app.download.sizeLabel}</span>
              </div>
              <div className="app-hash-bar">
                <span className="app-hash-label">SHA-256</span>
                <code className="app-hash-code" title={app.download.sha256}>
                  {app.download.sha256}
                </code>
                <button
                  type="button"
                  className="app-hash-copy"
                  onClick={() => handleCopy("sha256", app.download.sha256)}
                >
                  {copiedKey === "sha256" ? "Copied!" : "Copy"}
                </button>
              </div>
              <p className="ad-format-note">
                Requires {app.platform} and {app.runtime}. {app.download.additionalFormatsNote}
              </p>
            </div>
          </div>

          <div className="ad-alert ad-alert--amber" role="note">
            <strong style={{ flexShrink: 0 }}>Test Build Notice:</strong>
            <span>{app.statusNotice}</span>
          </div>

          <div className="ad-facts-grid">
            {app.quickFacts.map((fact) => (
              <div key={fact.label} className="ad-fact">
                <span>{fact.label}</span>
                <strong>{fact.value}</strong>
              </div>
            ))}
          </div>
        </header>

        {/* STICKY TOC */}
        <nav className="ad-toc" aria-label="Guide sections">
          {tocItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={activeSection === item.id ? "is-active" : ""}
              aria-current={activeSection === item.id ? "true" : undefined}
              onClick={(event) => scrollToGuideSection(event, item.id)}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* OVERVIEW */}
        <section id="overview" className="ad-section">
          <span className="ad-section-kicker">What the app does</span>
          <h2 className="ad-section-title">Built for calm, transparent recovery</h2>
          <p className="ad-section-lead">
            {app.name} targets {app.platform} using the {app.runtime} — designed to inspect drives,
            discover deleted partitions, recover files with read-only discipline, and document every
            outcome cleanly.
          </p>
          <div className="ad-grid-3">
            {app.highlights.map((item) => (
              <div key={item.title} className="ad-subcard">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* MAIN SCREENS */}
        <section id="screens" className="ad-section">
          <span className="ad-section-kicker">Workspace navigation</span>
          <h2 className="ad-section-title">Main screens &amp; shortcuts</h2>
          <p className="ad-section-lead">
            Jump across all seven workspace screens instantly using keyboard shortcuts. Active scans
            and recovery state persist across screen navigation while the app stays open.
          </p>

          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th>Screen</th>
                  <th>Purpose</th>
                  <th>Shortcut</th>
                </tr>
              </thead>
              <tbody>
                {app.screens.map((screen) => (
                  <tr key={screen.shortcut}>
                    <td>{screen.name}</td>
                    <td>{screen.purpose}</td>
                    <td>
                      <kbd className="ad-kbd">{screen.shortcut}</kbd>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="ad-list">
            {app.changelogNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>

        {/* RECOVERY FEATURES */}
        <section id="recovery" className="ad-section">
          <span className="ad-section-kicker">Recovery engine</span>
          <h2 className="ad-section-title">Scan modes, filesystems &amp; previews</h2>
          <p className="ad-section-lead">
            Filesystem metadata scanning supports{" "}
            <strong>{app.supportedFilesystems.join(", ")}</strong>. Choose the depth that fits your
            storage device and recovery situation.
          </p>

          <div className="ad-grid-3">
            {app.scanModes.map((mode) => (
              <div key={mode.name} className="ad-subcard">
                <div className="ad-mode-head">
                  <h3>{mode.name}</h3>
                  <span className="app-badge app-badge--version">{mode.badge}</span>
                </div>
                <div className="ad-mode-limit">{mode.limit}</div>
                <p>{mode.description}</p>
              </div>
            ))}
          </div>

          <div className="ad-format-grid" aria-label="Signature carving formats">
            {app.carvingGroups.map((entry) => (
              <div key={entry.group} className="ad-format-group">
                <h4>{entry.group}</h4>
                <div className="ad-pill-row">
                  {entry.formats.map((format) => (
                    <span key={format} className="ad-pill">
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="app-unsigned-note">{app.carvingNote}</p>

          <ul className="ad-list">
            {app.recoveryDetails.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </section>

        {/* SAFE WORKFLOW */}
        <section id="workflow" className="ad-section">
          <span className="ad-section-kicker">Best practices</span>
          <h2 className="ad-section-title">Safe 5-step recovery workflow</h2>
          <p className="ad-section-lead">
            Follow these steps whenever recovering deleted files — always write extracted files to a{" "}
            <strong>different physical disk</strong>.
          </p>

          <div className="ad-steps">
            {app.safeWorkflow.map((item) => (
              <div key={item.step} className="ad-step">
                <span className="ad-step-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="ad-subcard">
            <h3>Built-in safety guardrails</h3>
            <ul className="ad-list" style={{ marginTop: 10 }}>
              {app.safetyControls.map((control) => (
                <li key={control}>{control}</li>
              ))}
            </ul>
          </div>

          <div className="ad-alert ad-alert--info" role="note">
            <strong style={{ flexShrink: 0 }}>Important distinction:</strong>
            <span>{app.safetyCaveat}</span>
          </div>
        </section>

        {/* DIAGNOSTICS & LOCAL DATA */}
        <section id="diagnostics" className="ad-section">
          <span className="ad-section-kicker">Privacy &amp; reporting</span>
          <h2 className="ad-section-title">Diagnostics, reports &amp; local data</h2>
          <div className="ad-grid-2">
            <div className="ad-subcard">
              <h3>Hardware &amp; health readings</h3>
              <p>{app.diagnostics.healthReadings}</p>
            </div>
            <div className="ad-subcard">
              <h3>Report exports</h3>
              <p style={{ marginBottom: 12 }}>
                Preview technical summaries inside HAARA and export in structured formats:
              </p>
              <div className="ad-pill-row">
                {app.diagnostics.reportFormats.map((fmt) => (
                  <span key={fmt} className="ad-pill">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
            <div className="ad-subcard">
              <h3>Local SQLite storage</h3>
              <p>{app.diagnostics.localStorage}</p>
            </div>
            <div className="ad-subcard">
              <h3>Offline &amp; zero telemetry</h3>
              <p>{app.diagnostics.privacy}</p>
            </div>
          </div>
        </section>

        {/* INSTALLATION & AGREEMENT */}
        <section id="install" className="ad-section">
          <span className="ad-section-kicker">Setup &amp; licensing</span>
          <h2 className="ad-section-title">Installation, agreement &amp; silent deploy</h2>
          <p className="ad-section-lead">{app.installation.upgradeTip}</p>

          <div className="ad-grid-2">
            <div className="ad-subcard">
              <h3>Installation agreement (EULA)</h3>
              <p>{app.installation.agreement}</p>
            </div>
            <div className="ad-subcard">
              <h3>Optional company-links prompt</h3>
              <p>{app.installation.companyLinksPrompt}</p>
            </div>
          </div>

          <div className="ad-grid-2" style={{ marginTop: 14 }}>
            {app.installation.silentCommands.map((item) => (
              <div key={item.label} className="ad-code-card">
                <div className="ad-code-head">
                  <span>{item.label}</span>
                  <button
                    type="button"
                    className="ad-code-copy"
                    onClick={() => handleCopy(item.label, item.command)}
                  >
                    {copiedKey === item.label ? "Copied!" : "Copy"}
                  </button>
                </div>
                <pre className="ad-code-pre">
                  <code>{item.command}</code>
                </pre>
              </div>
            ))}
          </div>

          <h3 style={{ margin: "22px 0 4px", fontSize: 15, fontWeight: 800 }}>
            Official company &amp; related brand links
          </h3>
          <div className="ad-link-grid">
            {app.companyLinks.map((link) => (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="ad-ext-link"
              >
                <div>
                  <strong>{link.label}</strong>
                  <small>{link.brand}</small>
                </div>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </section>

        {/* TECH & DEVELOPMENT */}
        <section id="tech" className="ad-section">
          <span className="ad-section-kicker">Architecture</span>
          <h2 className="ad-section-title">Technology &amp; development</h2>
          <div className="ad-pill-row" style={{ marginBottom: 16 }}>
            {app.techStack.map((tech) => (
              <span key={tech} className="ad-pill">
                {tech}
              </span>
            ))}
          </div>

          <div className="ad-grid-3" style={{ marginBottom: 16 }}>
            {app.repoLayout.map((item) => (
              <div key={item.path} className="ad-subcard">
                <h3>
                  <code>{item.path}</code>
                </h3>
                <p>{item.role}</p>
              </div>
            ))}
          </div>

          <p className="ad-section-lead" style={{ marginBottom: 8 }}>
            <strong>Requirements:</strong> {app.devRequirements}
          </p>

          <div className="ad-code-card">
            <div className="ad-code-head">
              <span>Development &amp; verification commands (PowerShell)</span>
              <button
                type="button"
                className="ad-code-copy"
                onClick={() => handleCopy("dev-cmds", app.devCommands)}
              >
                {copiedKey === "dev-cmds" ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="ad-code-pre">
              <code>{app.devCommands}</code>
            </pre>
          </div>

          <div className="ad-code-card">
            <div className="ad-code-head">
              <span>Build unsigned test installers (PowerShell)</span>
              <button
                type="button"
                className="ad-code-copy"
                onClick={() => handleCopy("release-cmd", app.releaseCommand)}
              >
                {copiedKey === "release-cmd" ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="ad-code-pre">
              <code>{app.releaseCommand}</code>
            </pre>
          </div>

          <p className="app-unsigned-note">{app.devNote}</p>
        </section>

        {/* VERIFICATION & KNOWN LIMITS */}
        <section id="limits" className="ad-section">
          <span className="ad-section-kicker">Quality &amp; honesty</span>
          <h2 className="ad-section-title">Verification &amp; remaining limits</h2>

          <div className="ad-stats">
            {app.verificationStats.map((stat) => (
              <div key={stat.label} className="ad-stat">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>

          <p className="ad-section-lead">{app.verificationSummary}</p>

          <div className="ad-grid-2">
            <div className="ad-subcard">
              <h3>Remaining release qualification</h3>
              <ul className="ad-list" style={{ marginTop: 10 }}>
                {app.remainingReleaseWork.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="ad-subcard">
              <h3>Known recovery &amp; format limits</h3>
              <ul className="ad-list" style={{ marginTop: 10 }}>
                {app.knownLimits.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="ad-doc-chips" aria-label="Source repository documentation references">
            {app.relatedDocs.map((doc) => (
              <span key={doc} className="ad-doc-chip">
                {doc}
              </span>
            ))}
          </div>
        </section>

        {/* BOTTOM DOWNLOAD CTA */}
        <section className="ad-bottom-cta">
          <div>
            <h2>
              Ready to try {app.name} v{app.version}?
            </h2>
            <p>
              Free Windows 10/11 x64 installer ({app.download.sizeLabel} · unsigned local test
              candidate).
            </p>
          </div>
          <div className="app-actions" style={{ marginBottom: 0 }}>
            <a
              href={app.download.url}
              download={app.download.fileName}
              className="app-btn-primary"
            >
              <DownloadIcon />
              <span>Download {app.download.fileName}</span>
            </a>
            <Link to="/apps" className="app-btn-secondary">
              All Free Apps
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
