import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { initAnalytics, trackPageView } from "@/lib/analytics";

/** Loads GA4 once and sends SPA page views on route change when `VITE_GA_MEASUREMENT_ID` is set */
export function Analytics() {
  const location = useLocation();

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    const path = location.pathname + location.search;
    const id = window.setTimeout(() => trackPageView(path), 120);
    return () => window.clearTimeout(id);
  }, [location.pathname, location.search]);

  return null;
}
