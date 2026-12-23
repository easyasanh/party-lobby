import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

export default function FullscreenBtn({ compact = false }) {
  const [isFs, setIsFs] = useState(false);

  const supported =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        document.documentElement.webkitRequestFullscreen
    );

  useEffect(() => {
    const onChange = () => {
      setIsFs(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);

  if (!supported) return null;

  const toggle = async () => {
    try {
      if (!isFs) {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  return (
    <button
      type="button"
      className="ghost-btn"
      onClick={toggle}
      title={isFs ? 'Exit Fullscreen' : 'Fullscreen'}
      style={compact ? { padding: '0.4rem 0.6rem' } : undefined}
    >
      {isFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
      {!compact && (isFs ? 'Exit' : 'Fullscreen')}
    </button>
  );
}
