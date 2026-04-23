import { useEffect, useRef } from "react";
import { presenceApi } from "@/lib/api";

/**
 * Best-effort online presence:
 * - send heartbeat immediately after login
 * - keep it fresh every ~30s while tab is open
 * - also ping on focus/visibility changes
 */
export function usePresenceHeartbeat(enabled: boolean) {
  const inflight = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function beat() {
      if (cancelled) return;
      if (inflight.current) return;
      inflight.current = true;
      try {
        await presenceApi.heartbeat();
      } catch {
        // ignore: presence is non-critical
      } finally {
        inflight.current = false;
      }
    }

    beat();
    const interval = window.setInterval(beat, 30_000);

    function onVis() {
      if (document.visibilityState === "visible") beat();
    }

    window.addEventListener("focus", beat);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", beat);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled]);
}

