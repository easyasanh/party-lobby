import { useEffect } from 'react';

// Automatically detects a newer GitHub Pages deploy and reloads cleanly (zero manual hard-refresh!).
// When `pauseReload` is true (e.g., mid-game), waits until returning to lobby/landing before reloading.
export function useAutoUpdate(pauseReload = false) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const current = typeof __BUILD_VERSION__ !== 'undefined' ? __BUILD_VERSION__ : null;
    if (!current) return;

    let pendingReload = false;

    const check = async () => {
      try {
        const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.v && String(data.v) !== String(current)) {
          if (pauseReload) {
            pendingReload = true;
          } else {
            window.location.reload();
          }
        }
      } catch {
        // Ignore offline/transient fetch errors
      }
    };

    if (!pauseReload && pendingReload) {
      window.location.reload();
      return;
    }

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
