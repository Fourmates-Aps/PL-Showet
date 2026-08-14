import { useEffect } from "react";
const BUILD_ID = process.env.EXPO_PUBLIC_BUILD_ID;

const RELOAD_KEY = "pls-build-reload-target";


export const useBuildVersionReload = () => {
  useEffect(() => {
    if (typeof window === "undefined" || !BUILD_ID) return;

    let cancelled = false;

    const check = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { build?: string };
        const latest = data?.build;
        if (cancelled || !latest || latest === BUILD_ID) return;

        // Newer build is live. Reload once per target so we can't loop if the
        // edge is momentarily still serving the previous HTML.
        if (sessionStorage.getItem(RELOAD_KEY) === latest) return;
        sessionStorage.setItem(RELOAD_KEY, latest);
        window.location.reload();
      } catch {
        
      }
    };

    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", check);
    const interval = window.setInterval(check, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", check);
      window.clearInterval(interval);
    };
  }, []);
};
