import React, { Suspense, lazy, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GAMES } from '../gamesCatalog';
import { awardTrophyPoints } from '../net/scoreboard';
import { recordHighlight } from '../net/highlights';
import { useWakeLock } from '../hooks/useWakeLock';
import FullscreenBtn from '../components/FullscreenBtn';
import LangToggle from '../components/LangToggle';
import { HostReactionOverlay, PlayerReactionBar } from '../components/ReactionOverlay';

const BombSquad = lazy(() => import('./BombSquad'));
const WikiRedact = lazy(() => import('./WikiRedact'));
const VibeCheck = lazy(() => import('./VibeCheck'));
const MajorityRules = lazy(() => import('./MajorityRules'));
const TwoFacedJudge = lazy(() => import('./TwoFacedJudge'));
const Codenames = lazy(() => import('./Codenames'));
const DentistsChair = lazy(() => import('./DentistsChair'));

const GAME_COMPONENTS = {
  bombsquad: BombSquad,
  wikiredact: WikiRedact,
  vibecheck: VibeCheck,
  majorityrules: MajorityRules,
  twofacedjudge: TwoFacedJudge,
  codenames: Codenames,
  dentistschair: DentistsChair,
};

export default function NativeGameShell({
  gameId,
  role,
  roomCode,
  players,
  me,
  settings,
  lang,
  onLangChange,
  onGameScores,
  onReturnToLobby,
}) {
  useWakeLock(true);

  // If any embedded iframe posts HARIZ_RETURN_LOBBY, cleanly step 1 level back in the parent shell
  useEffect(() => {
    const onMsg = (e) => {
      if (e.data && e.data.type === 'HARIZ_RETURN_LOBBY') {
        onReturnToLobby?.();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [onReturnToLobby]);

  const gameMeta = GAMES.find((g) => g.id === gameId);
  const gameTitle = gameMeta ? gameMeta.name[lang] || gameMeta.name.en : gameId;
  const Component = GAME_COMPONENTS[gameId];

  const handleAwardPoints = (entries = []) => {
    awardTrophyPoints(roomCode, entries);
    onGameScores?.(entries);
    const winner = entries.find((e) => e.win) || entries[0];
    if (winner && gameMeta) {
      recordHighlight(roomCode, {
        gameName: gameMeta.name[lang] || gameMeta.name.en,
        title: `${winner.name} won ${gameMeta.name.en}!`,
        detail: `+${winner.points} 🏆`,
        color: winner.color || gameMeta.accent,
      });
    }
  };

  // Unified top bar matching the Game Selector layout (consistent icons & positions everywhere, zero bottom floating buttons)
  const renderUnifiedBar = () => (
    <header className="unified-topbar">
      <div className="unified-topbar-left">
        {role === 'host' ? (
          <button type="button" className="ghost-btn" onClick={onReturnToLobby}>
            <ArrowLeft size={15} /> {lang === 'fr' ? 'Jeux' : 'Games'}
          </button>
        ) : (
          <span className="unified-player-pill">
            <span className="player-dot" style={{ background: me?.color || '#e59f3c' }} />
            <span>{me?.name || 'Player'}</span>
          </span>
        )}
        <span className="brand-inline unified-brand">BOARDROOM ARCADE</span>
        <span className="unified-game-crumb">{gameTitle}</span>
      </div>

      <div className="unified-topbar-right">
        <span className="unified-room-badge">{roomCode}</span>
        {onLangChange && <LangToggle lang={lang} onChange={onLangChange} />}
        <FullscreenBtn />
      </div>
    </header>
  );

  // Embedded same-origin game (all 7 classic Hariz Party games)
  if (!Component && gameMeta?.embeddedPath) {
    const ver = typeof __BUILD_VERSION__ !== 'undefined' ? __BUILD_VERSION__ : '';
    const query =
      role === 'host'
        ? `?host=1&room=${encodeURIComponent(roomCode)}&from=lobby&embed=1&lang=${encodeURIComponent(lang)}&v=${ver}`
        : `?room=${encodeURIComponent(roomCode)}&pid=${encodeURIComponent(
            me?.id || ''
          )}&name=${encodeURIComponent(me?.name || '')}&color=${encodeURIComponent(
            me?.color || '#3A86FF'
          )}&lang=${encodeURIComponent(lang)}&from=lobby&embed=1&v=${ver}`;

    const iframeSrc = `${gameMeta.embeddedPath}${query}`;

    return (
      <div className="unified-shell">
        {renderUnifiedBar()}
        {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}
        <div className="unified-stage">
          <iframe
            key={`${gameId}-${roomCode}-${role}-${lang}`}
            src={iframeSrc}
            title={gameTitle}
            allow="autoplay; encrypted-media; fullscreen"
            className="unified-iframe"
          />
        </div>
      </div>
    );
  }

  if (!Component) {
    return (
      <div className="unified-shell">
        {renderUnifiedBar()}
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <p>Unknown game: {gameId}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="unified-shell">
      {renderUnifiedBar()}
      {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}
      <div className="unified-stage unified-stage-scroll">
        <Suspense
          fallback={
            <div style={{ padding: '3rem', textAlign: 'center', color: '#b8c7be' }}>
              Loading {gameTitle}...
            </div>
          }
        >
          <Component
            role={role}
            roomCode={roomCode}
            players={players}
            me={me}
            settings={settings || {}}
            lang={lang}
            onAwardPoints={handleAwardPoints}
            onReturnToLobby={onReturnToLobby}
            renderReactions={() =>
              role === 'player' && me?.name ? (
                <PlayerReactionBar roomCode={roomCode} playerName={me.name} inline />
              ) : null
            }
          />
        </Suspense>
      </div>
    </div>
  );
}
