import { useEffect } from 'react';

// Keeps phone/main screen screens awake during game night (eliminates sleep disconnects!)
export function useWakeLock(active = true) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinel = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        if (document.visibilityState === 'visible' && !cancelled) {
          sentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignore browser/battery-saver denials
      }
    };

    acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible') acquire();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release?.().catch(() => {});
    };
  }, [active]);
}
