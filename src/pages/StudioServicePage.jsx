import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { serviceExperiences } from "../data/serviceExperiences";
import "./ServiceExperience.css";
import ResponsiveImage from "../components/ResponsiveImage";
import useActiveSection from "../hooks/useActiveSection";

const SECTION_IDS = ["sx-services", "sx-delivery", "sx-process", "sx-enquiry"];

function ServiceIcon({ name }) {
  const icons = {
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    check: <path d="m5 12 4 4L19 6" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),
    layers: (
      <>
        <path d="m3 7 9-5 9 5-9 5ZM3 12l9 5 9-5M3 17l9 5 9-5" />
      </>
    ),
    workflow: (
      <>
        <rect x="8" y="2" width="8" height="6" rx="2" />
        <rect x="2" y="16" width="7" height="6" rx="2" />
        <rect x="15" y="16" width="7" height="6" rx="2" />
        <path d="M12 8v4M5.5 16v-4h13v4" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7a9 9 0 1 0 1 8M20 2v6h-6" />
      </>
    ),
    spark: (
      <path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z" />
    ),
    document: (
      <>
        <path d="M14 2H5v20h14V7Zm0 0v5h5M8 12h8M8 16h8" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name] || icons.spark}
    </svg>
  );
}

function SectionTitle({ eyebrow, lines, children, id }) {
  return (
    <header className="sx-section-heading" data-sx-reveal>
      <div>
        <span className="sx-eyebrow">{eyebrow}</span>
        <h2 id={id}>
          {lines[0]}
          <br />
          <span>{lines[1]}</span>
        </h2>
      </div>
      {children && <p>{children}</p>}
    </header>
  );
}

export default function StudioServicePage({ service }) {
  const content = serviceExperiences[service.slug];
  const [selected, setSelected] = useState(content.offers[0].id);
  const [name, setName] = useState("");
  const [brief, setBrief] = useState("");
  const [budget, setBudget] = useState("");
  const root = useRef(null);
  const sectionNavigation = useRef(null);
  const activeSection = useActiveSection(SECTION_IDS, sectionNavigation);
  const projectSelect = useRef(null);
  const active = content.offers.find((offer) => offer.id === selected);
  const message = [
    "Hi NuraNova! I'd like to discuss " + active.prompt.toLowerCase() + ".",
    name.trim() && "Name / business: " + name.trim(),
    brief.trim() && "Project: " + brief.trim(),
    budget.trim() && "Budget / timing: " + budget.trim(),
    "Please help me confirm the scope, price, and next steps.",
  ]
    .filter(Boolean)
    .join("\n");
  const whatsapp =
    "https://wa.me/94763307535?text=" + encodeURIComponent(message);

  useEffect(() => {
    if (
      !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 1023px)").matches
    )
      return undefined;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.animate(
            [
              { opacity: 0, transform: "translateY(22px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 600, easing: "cubic-bezier(.2,.7,.2,1)" },
          );
          observer.unobserve(entry.target);
        }),
      { threshold: 0.08 },
    );
    root.current
      .querySelectorAll("[data-sx-reveal]")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const planProject = () => {
    document
      .getElementById("sx-enquiry")
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
        block: "start",
      });
    projectSelect.current?.focus({ preventScroll: true });
  };

  return (
    <main
      className={"service-experience sx-page sx-" + content.kind}
      ref={root}
    >
      <section className="sx-section sx-hero" aria-labelledby="sx-title">
        <div className="sx-hero-copy">
          <Link className="sx-back" to="/#service-page">
            NuraNova <span>/</span> Our services{" "}
            <span aria-hidden="true">↗</span>
          </Link>
          <span className="sx-eyebrow">{service.title}</span>
          <h1 id="sx-title">
            {content.headline[0]}
            <br />
            <span>{content.headline[1]}</span>
          </h1>
          <p>{content.intro}</p>
          <div className="sx-hero-actions">
            <a className="sx-button sx-button-primary" href="#sx-enquiry">
              Let’s talk about it <ServiceIcon name="arrow" />
            </a>
            <a
              className="sx-text-link"
              href={service.portfolioProjects?.length ? "#software-showcase" : "#sx-services"}
            >
              {service.portfolioProjects?.length ? "View our work" : "Explore the service"}
              <span aria-hidden="true">↙</span>
            </a>
          </div>
          <ul className="sx-disciplines">
            {content.disciplines.map((item) => (
              <li key={item}>
                <span />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div
          className="sx-art"
          aria-label={
            content.kind === "software"
              ? "Software development illustration"
              : "Design and creative media illustration"
          }
        >
          <div className="sx-art-orbit" aria-hidden="true" />
          <div className="sx-art-board">
            <span className="sx-art-overline">
              {content.kind === "software"
                ? "Built around your business"
                : "A consistent creative direction"}
            </span>
            <ResponsiveImage
              src={service.image}
              sizes="(max-width: 1023px) 70vw, 440px"
              loading="eager"
              alt=""
              width="512"
              height="512"
              fetchPriority="high"
            />
            <div className="sx-art-board-copy">
              <strong>{content.artTitle}</strong>
              <span>{content.artNote}</span>
            </div>
          </div>
          <div className="sx-art-tag sx-art-tag-top">
            <ServiceIcon
              name={content.kind === "software" ? "workflow" : "spark"}
            />
            <span>
              {content.kind === "software"
                ? "Made to work together"
                : "A recognisable point of view"}
            </span>
          </div>
          <div className="sx-art-tag sx-art-tag-bottom">
            {content.kind === "software" ? (
              <>
                <span>Design</span>
                <ServiceIcon name="arrow" />
                <span>Build</span>
                <ServiceIcon name="arrow" />
                <span>Launch</span>
              </>
            ) : (
              <>
                <span className="sx-swatch sx-swatch-one" />
                <span className="sx-swatch sx-swatch-two" />
                <span className="sx-swatch sx-swatch-three" />
                <span>One visual language.</span>
              </>
            )}
          </div>
          <span className="sx-art-star" aria-hidden="true">
            ✳
          </span>
        </div>
      </section>

      <nav
        className="sx-jumpnav sx-section"
        ref={sectionNavigation}
        aria-label={service.title + " sections"}
      >
        <a href="#sx-services" aria-current={activeSection === "sx-services" ? "location" : undefined}>
          <span className="section-nav-label-desktop">What we can help with</span>
          <span className="section-nav-label-mobile">Services</span>
        </a>
        <a href="#sx-delivery" aria-current={activeSection === "sx-delivery" ? "location" : undefined}>
          <span className="section-nav-label-desktop">What you receive</span>
          <span className="section-nav-label-mobile">Included</span>
        </a>
        <a href="#sx-process" aria-current={activeSection === "sx-process" ? "location" : undefined}>
          <span className="section-nav-label-desktop">How it works</span>
          <span className="section-nav-label-mobile">Process</span>
        </a>
        <a href="#sx-enquiry" aria-current={activeSection === "sx-enquiry" ? "location" : undefined}>
          <span className="section-nav-label-desktop">Start a conversation</span>
          <span className="section-nav-label-mobile">Enquire</span>
          <ServiceIcon name="arrow" />
        </a>
      </nav>

      {service.portfolioProjects?.length > 0 && (
        <section
          className="sx-section sx-showcase"
          id="software-showcase"
          aria-labelledby="sx-showcase-title"
        >
          <SectionTitle
            id="sx-showcase-title"
            eyebrow="Live website showcase"
            lines={["Built for real businesses.", "Ready to explore."]}
          >
            Explore our restaurant website, booking platform, and retail POS
            system. Open a live project or tell us about a similar idea.
          </SectionTitle>
          <div className="sx-project-grid">
            {service.portfolioProjects.map((project, index) => (
              <article className="sx-project-card" key={project.url} data-sx-reveal>
                <span className="sx-eyebrow">{project.category}</span>
                <h3>{project.name}</h3>
                <p>{project.description}</p>
                <ul className="sx-feature-list">
                  {project.tech.map((feature) => (
                    <li key={feature}><ServiceIcon name="check" />{feature}</li>
                  ))}
                </ul>
                <div className="sx-project-actions">
                  <a
                    className="sx-button sx-button-primary"
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={"View " + project.name + " (opens in a new tab)"}
                  >
                    {project.primaryActionLabel} <ServiceIcon name="arrow" />
                  </a>
                  <button
                    className="sx-text-link"
                    type="button"
                    onClick={() => {
                      setSelected(index === 0 ? "website" : "webapp");
                      setBrief("I'd like a project similar to " + project.name + ".");
                      planProject();
                    }}
                  >
                    {project.secondaryActionLabel} <ServiceIcon name="arrow" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section
        className="sx-section sx-offerings"
        id="sx-services"
        aria-labelledby="sx-services-title"
      >
        <SectionTitle
          id="sx-services-title"
          eyebrow="Find your starting point"
          lines={content.offerTitle}
        >
          {content.offerIntro}
        </SectionTitle>
        <div
          className="sx-offer-grid"
          role="group"
          aria-label="Choose your project type"
        >
          {content.offers.map((offer, index) => (
            <button
              key={offer.id}
              className="sx-offer-card"
              type="button"
              aria-pressed={selected === offer.id}
              onClick={() => setSelected(offer.id)}
            >
              <span className="sx-icon-tile">
                <ServiceIcon name={offer.icon} />
              </span>
              <span className="sx-card-number">0{index + 1}</span>
              <span className="sx-card-title">{offer.title}</span>
              <span className="sx-card-description">{offer.description}</span>
              <span className="sx-card-action">
                {selected === offer.id
                  ? "Selected for your enquiry"
                  : "Explore this service"}
                <ServiceIcon name={selected === offer.id ? "check" : "arrow"} />
              </span>
            </button>
          ))}
        </div>
        <div className="sx-offer-detail" aria-live="polite">
          <div>
            <span className="sx-eyebrow">A useful starting point</span>
            <h3>{active.title}</h3>
            <p>{active.question}</p>
            <button
              type="button"
              className="sx-text-link"
              onClick={planProject}
            >
              Discuss this project <ServiceIcon name="arrow" />
            </button>
          </div>
          <ul>
            {active.details.map((detail) => (
              <li key={detail}>
                <ServiceIcon name="check" />
                {detail}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        className="sx-section sx-delivery"
        id="sx-delivery"
        aria-labelledby="sx-delivery-title"
      >
        <div data-sx-reveal>
          <span className="sx-eyebrow">The details matter</span>
          <h2 id="sx-delivery-title">
            {content.deliveryTitle[0]}
            <br />
            <span>{content.deliveryTitle[1]}</span>
          </h2>
          <p>{content.deliveryIntro}</p>
          <span className="sx-scope-note">
            Final deliverables are agreed in your project scope.
          </span>
        </div>
        <ul className="sx-delivery-list" data-sx-reveal>
          {content.deliverables.map((item, index) => (
            <li key={item}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{item}</strong>
              <ServiceIcon name="check" />
            </li>
          ))}
        </ul>
      </section>

      <section
        className="sx-section sx-process"
        id="sx-process"
        aria-labelledby="sx-process-title"
      >
        <SectionTitle
          id="sx-process-title"
          eyebrow="A clear way forward"
          lines={["From the first conversation", "to the final details."]}
        >
          A shared understanding of the work, with space to review and refine
          along the way.
        </SectionTitle>
        <ol data-sx-reveal>
          {content.process.map((step, index) => (
            <li key={step.title}>
              <span>0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {service.pricingPlans?.length > 0 && (
        <section
          className="sx-section sx-packages"
          id="sx-pricing"
          aria-labelledby="sx-pricing-title"
        >
          <SectionTitle
            id="sx-pricing-title"
            eyebrow={service.pricingTitle}
            lines={["Choose your starting point.", "Build from there."]}
          >
            {service.pricingSubtitle}
          </SectionTitle>
          <div className="sx-package-grid">
            {service.pricingPlans.map((plan, index) => (
              <article
                className={"sx-package-card" + (plan.featured ? " is-featured" : "")}
                key={plan.name}
                data-sx-reveal
              >
                {plan.badge && <span className="sx-package-badge">{plan.badge}</span>}
                <h3>{plan.name}</h3>
                <p>{plan.tagline}</p>
                <div className="sx-package-price">
                  <span>{plan.pricePrefix}</span>
                  <strong>{plan.price}</strong>
                </div>
                <ul className="sx-feature-list">
                  {plan.features.map((feature) => (
                    <li key={feature}><ServiceIcon name="check" />{feature}</li>
                  ))}
                </ul>
                <button
                  className="sx-button sx-button-primary"
                  type="button"
                  onClick={() => {
                    setSelected(index === 2 ? "webapp" : "website");
                    setBrief("I'm interested in the " + plan.name + " package.");
                    setBudget(plan.price + " starting price; final scope to be discussed");
                    planProject();
                  }}
                >
                  Discuss this package <ServiceIcon name="arrow" />
                </button>
              </article>
            ))}
          </div>
          <p className="sx-package-note">
            Every project is unique. Final pricing and delivery are confirmed
            after a free requirement discussion.
          </p>
        </section>
      )}

      <section
        className="sx-section sx-enquiry"
        id="sx-enquiry"
        aria-labelledby="sx-enquiry-title"
      >
        <div className="sx-enquiry-copy" data-sx-reveal>
          <span className="sx-eyebrow">Let’s make a start</span>
          <h2 id="sx-enquiry-title">
            {content.enquiryTitle[0]}
            <br />
            <span>{content.enquiryTitle[1]}</span>
          </h2>
          <p>{content.enquiryIntro}</p>
          <a className="sx-contact-phone" href="tel:+94763307535">
            +94 76 330 7535 <ServiceIcon name="arrow" />
          </a>
          <a className="sx-email" href="mailto:nuranovasolutions@gmail.com">
            nuranovasolutions@gmail.com
          </a>
          <span className="sx-enquiry-note">
            Share what you know so far. We’ll confirm the scope, quote, and
            timing together.
          </span>
        </div>
        <form
          className="sx-enquiry-form"
          onSubmit={(event) => {
            event.preventDefault();
            window.open(whatsapp, "_blank", "noopener,noreferrer");
          }}
        >
          <div className="sx-form-heading">
            <span className="sx-icon-tile">
              <ServiceIcon
                name={content.kind === "software" ? "workflow" : "spark"}
              />
            </span>
            <div>
              <h3>Your project starts here</h3>
              <p>A little context goes a long way.</p>
            </div>
          </div>
          <label htmlFor="sx-project-type">What do you need?</label>
          <select
            id="sx-project-type"
            ref={projectSelect}
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
          >
            {content.offers.map((offer) => (
              <option key={offer.id} value={offer.id}>
                {offer.title}
              </option>
            ))}
          </select>
          <label htmlFor="sx-name">
            Your name or business <small>(optional)</small>
          </label>
          <input
            id="sx-name"
            value={name}
            maxLength={150}
            onChange={(event) => setName(event.target.value)}
            autoComplete="organization"
            placeholder="What should we call you?"
          />
          <label htmlFor="sx-brief">
            Tell us about the project <small>(optional)</small>
          </label>
          <textarea
            id="sx-brief"
            value={brief}
            maxLength={1800}
            rows={4}
            onChange={(event) => setBrief(event.target.value)}
            placeholder={content.detailPlaceholder}
          />
          <label htmlFor="sx-budget">
            Budget or preferred timing <small>(optional)</small>
          </label>
          <input
            id="sx-budget"
            value={budget}
            maxLength={150}
            onChange={(event) => setBudget(event.target.value)}
            placeholder="A budget range, a deadline, or still exploring"
          />
          <button className="sx-button sx-button-primary" type="submit">
            Continue on WhatsApp <ServiceIcon name="arrow" />
          </button>
          <p className="sx-form-footnote">
            Opens WhatsApp with your details. You review and send the message.
          </p>
        </form>
      </section>

      <section className="sx-section sx-faq" aria-labelledby="sx-faq-title">
        <div>
          <span className="sx-eyebrow">Before we begin</span>
          <h2 id="sx-faq-title">
            A few things
            <br />
            <span>you might ask.</span>
          </h2>
        </div>
        <div>
          {content.faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <ServiceIcon name="plus" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
