import { Link } from "react-router-dom";
import { allAppsCatalog } from "../data/apps";
import AppProductCard from "./AppProductCard";
import "./FreeAppsSection.css";

export default function FreeAppsSection() {
  return (
    <section className="free-apps-band landing-panel" id="free-apps-showcase" aria-labelledby="free-apps-band-title">
      <div className="free-apps-band__shell">
        <div className="free-apps-band__head">
          <div>
            <span className="free-apps-band__eyebrow">Made by NuraNova</span>
            <h2 className="free-apps-band__title" id="free-apps-band-title">Free apps.<br /><span>Built for what you do.</span></h2>
            <p className="free-apps-band__sub">Recover files, bring performances into Blender, or manage your servers. Explore our first release and what's on the way.</p>
          </div>
          <Link to="/apps" className="product-button product-button-secondary">Explore all apps <span aria-hidden="true">&#8599;</span></Link>
        </div>
        <div className="free-apps-band__grid">
          {allAppsCatalog.map((app) => <AppProductCard key={app.slug} app={app} />)}
        </div>
      </div>
    </section>
  );
}
