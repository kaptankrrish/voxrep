import { useEffect, useRef } from "react";

export function useWakeLock(active) {
  const wakeLockRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function acquire() {
      if (!active || !("wakeLock" in navigator)) return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          lock.release().catch(() => {});
        } else {
          wakeLockRef.current = lock;
        }
      } catch {
        // Ignore wake lock failures (e.g., low battery mode)
      }
    }

    function release() {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    }

    function onVisibilityChange() {
      if (document.visibilityState === "visible" && active) {
        acquire();
      }
    }

    if (active) {
      acquire();
      document.addEventListener("visibilitychange", onVisibilityChange);
    } else {
      release();
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibilityChange);
      release();
    };
  }, [active]);
}
