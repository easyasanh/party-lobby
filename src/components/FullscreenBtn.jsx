import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { t } from '../i18n';

function getFullscreenEl() {
  if (typeof document === 'undefined') return null;
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

export default function FullscreenBtn({ className = '', lang = 'en' }) {
  const [isFs, setIsFs] = useState(() => Boolean(getFullscreenEl()));

  const supported =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        document.documentElement.webkitRequestFullscreen ||
        document.documentElement.mozRequestFullScreen
    );

  useEffect(() => {
    const sync = () => setIsFs(Boolean(getFullscreenEl()));
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    document.addEventListener('mozfullscreenchange', sync);
    window.addEventListener('resize', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
      document.removeEventListener('mozfullscreenchange', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    try {
      const active = getFullscreenEl();
      if (!active) {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
        else if (el.mozRequestFullScreen) await el.mozRequestFullScreen();
        setIsFs(true);
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
        else if (document.mozCancelFullScreen) await document.mozCancelFullScreen();
        setIsFs(false);
      }
    } catch {
      setIsFs(Boolean(getFullscreenEl()));
    }
  };

  const label = isFs ? t(lang, 'exitFullscreen') : t(lang, 'fullscreen');

  return (
    <button
      type="button"
      className={`ghost-btn fs-icon-btn ${className}`.trim()}
      onClick={toggle}
      title={label}
      aria-label={label}
    >
      {isFs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>
  );
}
