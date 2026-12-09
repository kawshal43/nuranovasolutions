import { useEffect } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { allAppsCatalog, getAppBySlug } from "../data/apps";
import { appIntroductions } from "../data/appIntroductions";
import AppEmblem from "../components/AppEmblem";
import AppProductPreview from "../components/AppProductPreview";
import AppDownload from "../components/AppDownload";
import "./Apps.css";
import "./AppDetail.css";

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function AppDetail() {
  const { slug } = useParams();
  const { hash } = useLocation();
  const app = getAppBySlug(slug);
  const intro = appIntroductions[slug];

  useEffect(() => {
    if (!app) return undefined;
    const previousTitle = document.title;
    document.title = `${app.name} | NuraNova Free Apps`;
    return () => { document.title = previousTitle; };
  }, [app]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = hash && document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [slug, hash]);

  if (!app || !intro) return <Navigate to="/apps" replace />;

  const isAvailable = app.status === "available";
  const otherApps = allAppsCatalog.filter((entry) => entry.slug !== app.slug);

  return (
    <main
      className="app-intro-page"
      style={{ "--app-intro-accent": app.accent, "--app-intro-secondary": app.accentSecondary }}
    >
      <div className="app-intro-shell">
        <Link to="/apps" className="app-intro-back">
          <span aria-hidden="true">←</span> All free apps
        </Link>

        <section className="app-intro-hero" aria-labelledby="app-intro-title">
          <div className="app-intro-hero-copy">
            <div className="app-intro-identity">
              <AppEmblem slug={app.slug} size="sm" />
              <div>
                <p className="app-intro-name">{app.name}</p>
                <span className="app-intro-status">{isAvailable ? "Free Windows app" : "Coming soon · Free software"}</span>
              </div>
            </div>
            <h1 id="app-intro-title">{intro.headline}</h1>
            <p className="app-intro-summary">{intro.summary}</p>
            <AppDownload app={app} />
            <a className="app-intro-workflow-link" href="#app-intro-workflow">
              See how it works <ArrowIcon />
            </a>
          </div>
          <div className="app-intro-visual">
            <AppProductPreview app={app} steps={intro.workflow} />
          </div>
        </section>

        <section className="app-intro-section" aria-labelledby="app-intro-benefits-title">
          <div className="app-intro-section-heading">
            <span className="app-intro-eyebrow">Meet {app.name}</span>
            <h2 id="app-intro-benefits-title">What you can do</h2>
          </div>
          <div className="app-intro-benefits">
            {intro.benefits.map((benefit) => (
              <article key={benefit.title} className="app-intro-benefit">
                <span className="app-intro-benefit-mark" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="m6 12 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="app-intro-section app-intro-workflow" id="app-intro-workflow" aria-labelledby="app-intro-workflow-title">
          <div className="app-intro-section-heading">
            <span className="app-intro-eyebrow">The workflow</span>
            <h2 id="app-intro-workflow-title">Three steps to get started</h2>
          </div>
          <ol className="app-intro-steps">
            {intro.workflow.map((step, index) => (
              <li key={step.title}>
                <span className="app-intro-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="app-intro-section app-intro-compatibility" id="app-intro-compatibility" aria-labelledby="app-intro-compatibility-title">
          <div className="app-intro-section-heading">
            <span className="app-intro-eyebrow">Compatibility & availability</span>
            <h2 id="app-intro-compatibility-title">Before you get started</h2>
            <p>{isAvailable ? "Check your setup before downloading the test build." : "The current project targets the setup below. Public packaging is still in progress."}</p>
          </div>
          <dl className="app-intro-facts">
            <div>
              <dt>Platform</dt>
              <dd>{app.platform}</dd>
            </div>
            <div>
              <dt>Setup</dt>
              <dd>{app.runtime}</dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>{isAvailable ? `v${app.version} · ${app.releaseStage}` : "Coming soon"}</dd>
            </div>
            <div>
              <dt>Price</dt>
              <dd>Free</dd>
            </div>
          </dl>
        </section>

        <section className="app-intro-section app-intro-faq" aria-labelledby="app-intro-faq-title">
          <div className="app-intro-section-heading">
            <span className="app-intro-eyebrow">A few useful details</span>
            <h2 id="app-intro-faq-title">Common questions</h2>
          </div>
          <div className="app-intro-faq-list">
            {intro.faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <aside className="app-intro-guide-callout" aria-labelledby="app-intro-guide-title">
          <div>
            <span className="app-intro-eyebrow">The full reference</span>
            <h2 id="app-intro-guide-title">Need the details?</h2>
            <p>Read setup notes, feature details, and technical information in the {app.name} guide.</p>
          </div>
          <Link to={`/apps/${app.slug}/guide`} className="app-intro-guide-link">
            Read the {app.name} guide <ArrowIcon />
          </Link>
        </aside>

        <section className="app-intro-section app-intro-more" aria-labelledby="app-intro-more-title">
          <div className="app-intro-section-heading">
            <h2 id="app-intro-more-title">More from NuraNova</h2>
          </div>
          <div className="app-intro-other-apps">
            {otherApps.map((other) => (
              <Link key={other.slug} to={`/apps/${other.slug}`} className="app-intro-other-app">
                <AppEmblem slug={other.slug} size="sm" />
                <div>
                  <span className="app-intro-other-status">{other.status === "available" ? "Free test build" : "Coming soon"}</span>
                  <h3>{other.name}</h3>
                  <p>{appIntroductions[other.slug]?.shortSummary ?? other.shortCardDesc}</p>
                </div>
                <ArrowIcon />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
