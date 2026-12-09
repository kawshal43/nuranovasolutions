import { useEffect, useState } from "react";

export default function useActiveSection(sectionIds, navigationRef) {
  const [activeSection, setActiveSection] = useState(sectionIds[0]);

  useEffect(() => {
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    let frame = null;
    const update = () => {
      frame = null;
      const headerHeight = document.querySelector("header.navbar")?.offsetHeight || 0;
      const navigationHeight = window.matchMedia("(max-width: 1023px)").matches
        ? navigationRef.current?.offsetHeight || 0
        : 0;
      const probe = headerHeight + navigationHeight + 36;
      let nextSection = sectionIds[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= probe) nextSection = section.id;
      }
      setActiveSection(nextSection);
    };
    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    sections.forEach((section) => observer.observe(section));
    if (navigationRef.current) observer.observe(navigationRef.current);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [sectionIds, navigationRef]);

  return activeSection;
}
