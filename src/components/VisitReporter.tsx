import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { VISIT_BEAT_MS, isCountedPath } from "@/lib/activity";
import { PUBLISHED_ORIGINS } from "@/lib/site";

/** Tells the admin panel which page is open. The random id lives only in this open page and is never saved. */
export function VisitReporter() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const id = useRef("");

  useEffect(() => {
    if (!PUBLISHED_ORIGINS.includes(window.location.origin)) return;
    const report = (leave: boolean) => {
      if (leave && !id.current) return;
      id.current ||= crypto.randomUUID();
      // keepalive lets the last report finish after the page has closed; a lost report is harmless.
      void fetch("/api/visit", {
        method: "POST",
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.current, path: isCountedPath(path) ? path : "/", leave }),
      }).catch(() => undefined);
    };
    if (!isCountedPath(path)) {
      report(true);
      return;
    }
    const seen = () => {
      if (document.visibilityState === "visible") report(false);
    };
    const left = () => report(true);
    seen();
    const timer = window.setInterval(seen, VISIT_BEAT_MS);
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pagehide", left);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pagehide", left);
    };
  }, [path]);

  return null;
}
