import { lazy, Suspense, useLayoutEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getServiceBySlug } from "../data/services";
const EducationPlatform = lazy(() => import("./EducationPlatform"));
const CreativeServiceDetail = lazy(() => import("./CreativeServiceDetail"));
const StudioServicePage = lazy(() => import("./StudioServicePage"));
const BloomPhotography = lazy(() => import("./BloomPhotography"));

export default function ServiceDetail() {
  const { slug } = useParams();
  const service = getServiceBySlug(slug);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [slug]);
  if (!service) return <Navigate to="/" replace />;
  return (
    <Suspense fallback={<main className="page-loading" role="status">Loading {service.title}…</main>}>
      {slug === "education-tutorials" ? <EducationPlatform service={service} />
        : slug === "photography-services" ? <BloomPhotography />
        : slug === "video-production-editing" ? <CreativeServiceDetail service={service} />
        : <StudioServicePage key={slug} service={service} />}
    </Suspense>
  );
}
