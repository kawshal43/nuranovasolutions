import { useEffect, useState } from "react";

const QUERY = "(max-width: 1023px), (prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)";

export default function useLiteMotion() {
  const [lite, setLite] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(QUERY);
    const update = () => setLite(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return lite;
}
