import { useEffect, useRef } from 'react';

// Automatically detects a newer GitHub Pages deploy and reloads cleanly (zero manual hard-refresh!).
// Uses a cache-busting reload fetch + loop guard so GitHub Pages' 10-min CDN cache doesn't stall updates.
// When `pauseReload` is true (e.g., mid-game), waits until returning to lobby/landing before reloading.
export function useAutoUpdate(pauseReload = false) {
  const pendingVersionRef = useRef(null);

  const performCleanReload = async (targetVersion) => {
    try {
      const guardKey = 'boardroom_auto_reload_v';
      if (sessionStorage.getItem(guardKey) === String(targetVersion)) return;
      sessionStorage.setItem(guardKey, String(targetVersion));
      await fetch(window.location.href, { cache: 'reload' }).catch(() => {});
    } catch {
      // Ignore storage/fetch errors
    }
    window.location.reload();
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const current = typeof __BUILD_VERSION__ !== 'undefined' ? __BUILD_VERSION__ : null;
    if (!current) return;

    if (!pauseReload && pendingVersionRef.current) {
      performCleanReload(pendingVersionRef.current);
      return;
    }

    const check = async () => {
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.v && String(data.v) !== String(current)) {
          if (pauseReload) {
            pendingVersionRef.current = String(data.v);
          } else {
            performCleanReload(String(data.v));
          }
        }
      } catch {
        // Ignore offline/transient fetch errors
      }
    };

    check();
    const interval = setInterval(check, 90000);
    const onVis = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [pauseReload]);
}
