import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Tv, Smartphone, Sparkles } from 'lucide-react';
import { getInitialLang, saveLang, t } from './i18n';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import { hapticTap } from './utils/haptics';
import LangToggle from './components/LangToggle';
import FullscreenBtn from './components/FullscreenBtn';
import HostLobby from './components/HostLobby';
import PlayerLobby from './components/PlayerLobby';

const OpsDashboard = lazy(() => import('./components/OpsDashboard'));

function isOpsRoute() {
  if (typeof window === 'undefined') return false;
  const h = (window.location.hash || '').toLowerCase();
  const p = (window.location.pathname || '').toLowerCase();
  return h.startsWith('#/ops') || p === '/ops' || p === '/ops/';
}

function getUrlParams() {
  if (typeof window === 'undefined') return {};
  const p = new URLSearchParams(window.location.search);
  return {
    host: p.get('host') === '1',
    room: (p.get('room') || '').toUpperCase().trim(),
    pid: p.get('pid') || '',
    name: p.get('name') || '',
    color: p.get('color') || '',
  };
}

export default function App() {
  const isNestedInIframe = typeof window !== 'undefined' && window.self !== window.top;
  useEffect(() => {
    if (isNestedInIframe) {
      window.parent.postMessage({ type: 'HARIZ_RETURN_LOBBY' }, '*');
    }
  }, [isNestedInIframe]);

  const initial = getUrlParams();
  const [opsMode, setOpsMode] = useState(isOpsRoute);
  const [lang, setLang] = useState(getInitialLang);
  const [inGame, setInGame] = useState(false);
  useAutoUpdate(inGame || opsMode);

  useEffect(() => {
    const onHash = () => setOpsMode(isOpsRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Subtle tactile haptic tap on phone buttons across the entire app
  useEffect(() => {
    const onTap = (e) => {
      if (e.target && typeof e.target.closest === 'function') {
        const btn = e.target.closest('button:not(:disabled), [role="button"]');
        if (btn) hapticTap();
      }
    };
    window.addEventListener('pointerdown', onTap, { passive: true });
    return () => window.removeEventListener('pointerdown', onTap);
  }, []);

  const [role, setRole] = useState(() => {
    if (initial.host) return 'host';
    if (initial.room) return 'player';
    return 'landing';
  });

  if (isNestedInIframe) {
    return null;
  }

  if (opsMode) {
    return (
      <Suspense fallback={<div style={{ padding: 24, color: '#f4ebd9' }}>Loading...</div>}>
        <OpsDashboard />
      </Suspense>
    );
  }

  const handleLangChange = (next) => {
    setLang(next);
    saveLang(next);
  };

  if (role === 'host') {
    return (
      <HostLobby
        initialRoomCode={initial.room}
        lang={lang}
        onLangChange={handleLangChange}
        onGameActiveChange={setInGame}
        onBack={() => {
          setInGame(false);
          if (window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          setRole('landing');
        }}
      />
    );
  }

  if (role === 'player') {
    return (
      <PlayerLobby
        initialRoomCode={initial.room}
        initialPid={initial.pid}
        initialName={initial.name}
        initialColor={initial.color}
        lang={lang}
        onLangChange={handleLangChange}
        onGameActiveChange={setInGame}
        onBack={() => {
          setInGame(false);
          if (window.location.search) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          setRole('landing');
        }}
      />
    );
  }

  return (
    <div className="landing">
      <div className="landing-lang">
        <LangToggle lang={lang} onChange={handleLangChange} />
        <FullscreenBtn lang={lang} />
      </div>

      <div className="brand-badge">
        <Sparkles size={15} /> {t(lang, 'badge')}
      </div>
      <h1 className="landing-title">{t(lang, 'title')}</h1>
      <p className="landing-sub">{t(lang, 'subtitle')}</p>

      <div className="landing-cards">
        <button className="mode-card" onClick={() => setRole('host')}>
          <div className="mode-icon">
            <Tv size={28} />
          </div>
          <h2>{t(lang, 'hostTitle')}</h2>
          <p>{t(lang, 'hostDesc')}</p>
        </button>

        <button className="mode-card secondary" onClick={() => setRole('player')}>
          <div className="mode-icon">
            <Smartphone size={28} />
          </div>
          <h2>{t(lang, 'joinTitle')}</h2>
          <p>{t(lang, 'joinDesc')}</p>
        </button>
      </div>
    </div>
  );
}
