import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allAppsCatalog, freeAppsCatalog, getAppCategories } from "../data/apps";
import { appIntroductions } from "../data/appIntroductions";
import AppEmblem from "../components/AppEmblem";
import AppProductCard from "../components/AppProductCard";
import AppProductPreview from "../components/AppProductPreview";
import AppDownload from "../components/AppDownload";
import "./AppsShowcase.css";

export default function Apps() {
  const [category, setCategory] = useState("All");
  const categories = getAppCategories();
  const featured = freeAppsCatalog.find((app) => app.isFeatured) || freeAppsCatalog[0];
  const intro = featured && appIntroductions[featured.slug];
  const visibleApps = allAppsCatalog.filter((app) => category === "All" || app.category === category);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document.title = "Free apps by NuraNova Solutions";
    return () => { document.title = "NuraNova Solutions"; };
  }, []);

  return (
    <main className="apps-directory">
      <div className="apps-directory-shell">
        <header className="apps-directory-header">
          <div>
            <span className="apps-directory-eyebrow">NuraNova software</span>
            <h1>Good tools.<br /><span>Made to be used.</span></h1>
          </div>
          <p>Recover files with HAARA, or explore the tools we're building for creators and developers. Made by NuraNova. Shared for free.</p>
        </header>

        {featured && (
          <section className="apps-featured" aria-labelledby="apps-featured-title">
            <div className="apps-featured-copy">
              <div className="apps-featured-name"><AppEmblem slug={featured.slug} /><span>{featured.name}</span><span className="apps-featured-tag">Free test build</span></div>
              <h2 id="apps-featured-title">{intro.headline}</h2>
              <p className="apps-featured-summary">{intro.summary}</p>
              <AppDownload app={featured} />
              <Link to={"/apps/" + featured.slug} className="apps-directory-text-link">Explore {featured.name} <span aria-hidden="true">&#8599;</span></Link>
            </div>
            <AppProductPreview app={featured} steps={intro.workflow} />
          </section>
        )}

        <section className="apps-collection" aria-labelledby="apps-collection-title">
          <div className="apps-collection-heading">
            <div><span className="apps-directory-eyebrow">The collection</span><h2 id="apps-collection-title">Find your next tool.</h2></div>
            <p>Available now and a look at what's next.</p>
          </div>
          <div className="apps-collection-toolbar">
            <div className="apps-category-filters" role="group" aria-label="Filter apps by category">
              {categories.map((item) => (
                <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
              ))}
            </div>
            <span className="apps-collection-count" role="status">{visibleApps.length} {visibleApps.length === 1 ? "app" : "apps"}</span>
          </div>
          <div className="apps-product-grid">
            {visibleApps.map((app) => <AppProductCard key={app.slug} app={app} />)}
          </div>
          {!visibleApps.length && <p className="apps-collection-empty">No apps in this category yet. Explore the full collection.</p>}
        </section>

        <section className="apps-directory-footer" aria-label="Product feedback">
          <div><h2>Something you'd like to build?</h2><p>Tell us what would make your day a little easier.</p></div>
          <Link className="product-button product-button-secondary" to="/#contact">Talk to NuraNova <span aria-hidden="true">&#8599;</span></Link>
        </section>
      </div>
    </main>
  );
}
