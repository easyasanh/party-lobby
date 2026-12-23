import React, { Suspense, lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GAMES } from '../gamesCatalog';
import { awardTrophyPoints } from '../net/scoreboard';
import { recordHighlight } from '../net/highlights';
import { useWakeLock } from '../hooks/useWakeLock';
import FullscreenBtn from '../components/FullscreenBtn';
import { HostReactionOverlay, PlayerReactionBar } from '../components/ReactionOverlay';

const BombSquad = lazy(() => import('./BombSquad'));
const EmojiRush = lazy(() => import('./EmojiRush'));
const RansomNote = lazy(() => import('./RansomNote'));
const WikiRedact = lazy(() => import('./WikiRedact'));
const VibeCheck = lazy(() => import('./VibeCheck'));

const GAME_COMPONENTS = {
  bombsquad: BombSquad,
  emojirush: EmojiRush,
  ransomnote: RansomNote,
  wikiredact: WikiRedact,
  vibecheck: VibeCheck,
};

export default function NativeGameShell({
  gameId,
  role,
  roomCode,
  players,
  me,
  settings,
  lang,
  onReturnToLobby,
}) {
  useWakeLock(true);

  const gameMeta = GAMES.find((g) => g.id === gameId);
  const Component = GAME_COMPONENTS[gameId];

  // Same-origin zero-reload embedded game (all 7 classic Hariz Party games!)
  if (!Component && gameMeta?.embeddedPath) {
    const query =
      role === 'host'
        ? `?host=1&room=${encodeURIComponent(roomCode)}&from=lobby&lang=${encodeURIComponent(lang)}`
        : `?room=${encodeURIComponent(roomCode)}&pid=${encodeURIComponent(
            me?.id || ''
          )}&name=${encodeURIComponent(me?.name || '')}&color=${encodeURIComponent(
            me?.color || '#3A86FF'
          )}&lang=${encodeURIComponent(lang)}&from=lobby`;

    const iframeSrc = `${gameMeta.embeddedPath}${query}`;

    return (
      <div style={{ position: 'fixed', inset: 0, background: '#0b0e1a', zIndex: 50 }}>
        {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}

        {/* Top-right icon-only Fullscreen toggle */}
        <div className="shell-fs-corner">
          <FullscreenBtn />
        </div>

        {/* Bottom-left subtle Back to Lobby button (never covers top game logos/headers) */}
        {role === 'host' && (
          <div className="shell-lobby-corner">
            <button
              type="button"
              className="ghost-btn"
              onClick={onReturnToLobby}
              style={{
                background: 'rgba(17, 19, 18, 0.9)',
                borderColor: 'rgba(244,235,217,0.25)',
                backdropFilter: 'blur(8px)',
              }}
            >
              <ArrowLeft size={14} /> Lobby
            </button>
          </div>
        )}

        <iframe
          key={`${gameId}-${roomCode}-${role}`}
          src={iframeSrc}
          title={gameMeta.name.en}
          allow="autoplay; encrypted-media; fullscreen"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            display: 'block',
          }}
        />

        {role === 'player' && me?.name && (
          <PlayerReactionBar roomCode={roomCode} playerName={me.name} />
        )}
      </div>
    );
  }

  if (!Component) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#fff' }}>
        <p>Unknown game: {gameId}</p>
        {role === 'host' && (
          <button className="ghost-btn" onClick={onReturnToLobby}>
            ← Back to Lobby
          </button>
        )}
      </div>
    );
  }

  const handleAwardPoints = (entries = []) => {
    awardTrophyPoints(roomCode, entries);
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

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      <div className="shell-fs-corner">
        <FullscreenBtn />
      </div>
      {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
            }}
          >
            Loading game...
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
        />
      </Suspense>
      {role === 'player' && me?.name && (
        <PlayerReactionBar roomCode={roomCode} playerName={me.name} />
      )}
    </div>
  );
}
