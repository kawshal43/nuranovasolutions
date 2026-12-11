import { Link } from "react-router-dom";
import ResponsiveImage from "./ResponsiveImage";
import "./ServiceCard.css";

export default function ServiceCard({ service, recap }) {
  const href = `/services/${service.slug}`;
  const enquiryHref = recap.enquiryTarget ? `${href}#${recap.enquiryTarget}` : "/#contact";

  return (
    <article className="service-card" data-service={service.slug} aria-labelledby={`card-${service.slug}`}>
      <div className="service-card-head">
        <h3 className="service-title" id={`card-${service.slug}`}>
          <Link to={href}>{service.title}</Link>
        </h3>
        <div className="service-img-wrap" aria-hidden="true">
          <ResponsiveImage className="service-image" src={service.image} alt="" sizes="76px" />
        </div>
      </div>
      <div className="service-content">
        <div className="service-copy">
          <p className="service-desc">{recap.summary}</p>
        </div>
        <div className="service-actions">
          <Link className="service-btn btn-primary" to={href} aria-label={`Explore ${service.title}`}>
            <span className="service-btn-label">Learn More</span>
            <span className="service-btn-icon service-btn-icon--trail" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </span>
          </Link>
          <Link className="service-btn btn-secondary" to={enquiryHref} aria-label={`Contact us about ${service.title}`}>
            <span className="service-btn-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z" />
              </svg>
            </span>
            <span className="service-btn-label">Contact</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
