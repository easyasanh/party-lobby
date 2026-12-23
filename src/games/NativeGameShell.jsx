import React, { Suspense, lazy } from 'react';
import { awardTrophyPoints } from '../net/scoreboard';
import { HostReactionOverlay, PlayerReactionBar } from '../components/ReactionOverlay';

const BombSquad = lazy(() => import('./BombSquad'));
const EmojiRush = lazy(() => import('./EmojiRush'));
const RansomNote = lazy(() => import('./RansomNote'));
const WikiRedact = lazy(() => import('./WikiRedact'));

const GAME_COMPONENTS = {
  bombsquad: BombSquad,
  emojirush: EmojiRush,
  ransomnote: RansomNote,
  wikiredact: WikiRedact,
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
  const Component = GAME_COMPONENTS[gameId];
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

  return (
    <div style={{ position: 'relative', minHeight: '100vh' }}>
      {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}
      <Suspense
        fallback={
          <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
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
          onAwardPoints={(entries) => awardTrophyPoints(roomCode, entries)}
          onReturnToLobby={onReturnToLobby}
        />
      </Suspense>
      {role === 'player' && me?.name && (
        <PlayerReactionBar roomCode={roomCode} playerName={me.name} />
      )}
    </div>
  );
}
