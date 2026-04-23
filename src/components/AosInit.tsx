import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import AOS from "aos";

/**
 * Initializes AOS once and refreshes on route changes (SPA).
 * Pair sections with `data-aos` attributes.
 */
export function AosInit() {
  const { pathname } = useLocation();

  useEffect(() => {
    AOS.init({
      duration: 750,
      easing: "ease-out-cubic",
      once: true,
      offset: 48,
      delay: 0,
    });
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(() => AOS.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
}
