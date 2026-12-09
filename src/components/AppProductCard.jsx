import { Link } from "react-router-dom";
import { appIntroductions } from "../data/appIntroductions";
import AppEmblem from "./AppEmblem";
import "./AppProducts.css";

export default function AppProductCard({ app }) {
  const intro = appIntroductions[app.slug];
  const available = app.status === "available";

  return (
    <article className={`product-card product-card--${app.slug}`}>
      <span className={`product-status ${available ? "is-available" : ""}`}>
        <span aria-hidden="true" />
        {available ? "Test build available" : "Coming soon"}
      </span>
      <AppEmblem slug={app.slug} />
      <div className="product-card-copy">
        <h3>{app.name}</h3>
        <p>{intro.shortSummary}</p>
      </div>
      <div className="product-card-bottom">
        <span className="product-card-platform">{intro.platformLabel}</span>
        <Link className="product-button product-button-secondary" to={`/apps/${app.slug}`}>
          {available ? "Explore" : "Preview"} {app.name}
          <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}
