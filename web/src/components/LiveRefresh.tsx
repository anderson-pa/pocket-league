"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 10_000;

/**
 * Reloads the page's data once its stamp has changed on the server. Checking
 * first means a phone with no signal keeps showing the last standings.
 */
export function LiveRefresh({ stampPath, stamp }: { stampPath: string; stamp: string }) {
  const router = useRouter();
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(stampPath);
        const current = response.ok ? await response.text() : null;
        if (response.status === 404 || (current && current !== stamp)) router.refresh();
      } catch {
        // Offline; the next check will catch up.
      }
    };
    const timer = setInterval(check, EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, stampPath, stamp]);
  return null;
}
