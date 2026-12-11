import { useEffect, useMemo, useState } from "react";
import "./Services.css";
import ServiceCard from "../components/ServiceCard";
import ServiceHero from "../components/ServiceHero";
import {
  createServiceContrallerVars,
  getServiceContrallerThemeMode,
} from "../controllers/serviceContraller";
import { servicesPageCatalog } from "../data/services";
import { serviceRecaps } from "../data/serviceRecaps";

export default function Services() {
  const [themeMode, setThemeMode] = useState(() =>
    getServiceContrallerThemeMode(document.documentElement.getAttribute("data-theme"))
  );

  useEffect(() => {
    const root = document.documentElement;
    const syncThemeMode = () => {
      setThemeMode(getServiceContrallerThemeMode(root.getAttribute("data-theme")));
    };

    syncThemeMode();

    const observer = new MutationObserver(syncThemeMode);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => observer.disconnect();
  }, []);

  const controllerVars = useMemo(() => createServiceContrallerVars(themeMode), [themeMode]);

  return (
    <section
      className="services-page landing-panel landing-services-panel"
      id="service-page"
      style={controllerVars}
    >
      <div className="services-shell">
        <ServiceHero />
        <div className="services-catalog-divider" aria-hidden="true" />

        <div className="services-grid" id="services-grid">
          {servicesPageCatalog.map((service) => (
            <ServiceCard
              key={service.slug}
              service={service}
              recap={serviceRecaps[service.slug]}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
