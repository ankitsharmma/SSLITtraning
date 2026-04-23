import { useEffect } from "react";
import AOS from "aos";

/** Call after list/filter content changes so AOS recalculates positions */
export function useAosRefresh(...deps: unknown[]) {
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      AOS.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, deps);
}
