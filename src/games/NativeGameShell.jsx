import React, { Suspense, lazy, useEffect, useMemo, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GAMES } from '../gamesCatalog';
import { t } from '../i18n';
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
const HandAndBrain = lazy(() => import('./HandAndBrain'));
const Trivia = lazy(() => import('./Trivia'));
const Articulate = lazy(() => import('./Articulate'));
const GeoGuess = lazy(() => import('./GeoGuess'));
const Fibbage = lazy(() => import('./Fibbage'));
const Quiplash = lazy(() => import('./Quiplash'));

const GAME_COMPONENTS = {
  bombsquad: BombSquad,
  wikiredact: WikiRedact,
  vibecheck: VibeCheck,
  majorityrules: MajorityRules,
  twofacedjudge: TwoFacedJudge,
  codenames: Codenames,
  handandbrain: HandAndBrain,
  trivia: Trivia,
  articulate: Articulate,
  geoguess: GeoGuess,
  fibbage: Fibbage,
  quiplash: Quiplash,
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

  const iframeRef = useRef(null);
  const langRef = useRef(lang);
  langRef.current = lang;
  const roleRef = useRef(role);
  roleRef.current = role;
  const onReturnToLobbyRef = useRef(onReturnToLobby);
  onReturnToLobbyRef.current = onReturnToLobby;
  const awardedMatchesRef = useRef(new Set());

  const iframeKey = `${gameId}-${roomCode}-${role}`;
  const initialIframeLangRef = useRef({ key: '', lang, expected: 0 });
  if (initialIframeLangRef.current.key !== iframeKey) {
    const onlineCount = (players || []).filter((p) => p && p.connected !== false).length;
    initialIframeLangRef.current = { key: iframeKey, lang, expected: onlineCount };
  }
  const initialIframeLang = initialIframeLangRef.current.lang;
  const initialExpectedPlayers = initialIframeLangRef.current.expected;

  const gameMeta = GAMES.find((g) => g.id === gameId);
  const gameTitle = gameMeta ? gameMeta.name[lang] || gameMeta.name.en : gameId;
  const Component = GAME_COMPONENTS[gameId];

  const handleAwardPoints = (entries = []) => {
    awardTrophyPoints(roomCode, entries);
    onGameScores?.(entries);
    const winner = entries.find((e) => e.win) || entries[0];
    if (winner && gameMeta) {
      const highlightTitle =
        lang === 'fr'
          ? `${winner.name} a gagné ${gameMeta.name.fr || gameMeta.name.en} !`
          : `${winner.name} won ${gameMeta.name.en}!`;
      recordHighlight(roomCode, {
        gameName: gameMeta.name[lang] || gameMeta.name.en,
        title: highlightTitle,
        detail: `+${winner.points} 🏆`,
        color: winner.color || gameMeta.accent,
      });
    }
  };

  const handleAwardPointsRef = useRef(handleAwardPoints);
  handleAwardPointsRef.current = handleAwardPoints;

  // Handle embedded iframe messages: HARIZ_RETURN_LOBBY & HARIZ_AWARD_POINTS
  useEffect(() => {
    const onMsg = (e) => {
      if (!e.data || typeof e.data !== 'object') return;
      if (
        e.origin &&
        e.origin !== 'null' &&
        window.location.origin &&
        e.origin !== window.location.origin
      ) {
        return;
      }

      if (e.data.type === 'HARIZ_RETURN_LOBBY') {
        onReturnToLobbyRef.current?.();
        return;
      }

      if (
        e.data.type === 'HARIZ_AWARD_POINTS' &&
        roleRef.current === 'host' &&
        Array.isArray(e.data.entries) &&
        e.data.entries.length > 0
      ) {
        const matchId = e.data.matchId != null ? String(e.data.matchId) : null;
        if (matchId) {
          if (awardedMatchesRef.current.has(matchId)) return;
          awardedMatchesRef.current.add(matchId);
        }
        handleAwardPointsRef.current(e.data.entries);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // Live-update embedded game language without reloading or destroying the match
  useEffect(() => {
    try {
      iframeRef.current?.contentWindow?.postMessage({ type: 'HARIZ_SET_LANG', lang }, '*');
    } catch {
      // Ignore postMessage errors
    }
  }, [lang]);

  const iframeSrc = useMemo(() => {
    if (Component || !gameMeta?.embeddedPath) return '';
    const ver = typeof __BUILD_VERSION__ !== 'undefined' ? __BUILD_VERSION__ : '';
    const query =
      role === 'host'
        ? `?host=1&room=${encodeURIComponent(roomCode)}&from=lobby&embed=1&expected=${initialExpectedPlayers}&lang=${encodeURIComponent(initialIframeLang)}&v=${ver}`
        : `?room=${encodeURIComponent(roomCode)}&pid=${encodeURIComponent(
            me?.id || ''
          )}&name=${encodeURIComponent(me?.name || '')}&color=${encodeURIComponent(
            me?.color || '#3A86FF'
          )}&lang=${encodeURIComponent(initialIframeLang)}&from=lobby&embed=1&v=${ver}`;
    return `${gameMeta.embeddedPath}${query}`;
  }, [Component, gameMeta?.embeddedPath, role, roomCode, me?.id, me?.name, me?.color, initialIframeLang, initialExpectedPlayers]);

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
            <span>{me?.name || t(lang, 'playerDefault')}</span>
          </span>
        )}
        <span className="brand-inline unified-brand">BOARDROOM ARCADE</span>
        <span className="unified-game-crumb">{gameTitle}</span>
      </div>

      <div className="unified-topbar-right">
        <span className="unified-room-badge">{roomCode}</span>
        {onLangChange && <LangToggle lang={lang} onChange={onLangChange} />}
        <FullscreenBtn lang={lang} />
      </div>
    </header>
  );

  // Embedded same-origin game (all 7 classic Boardroom Arcade games)
  if (!Component && gameMeta?.embeddedPath) {
    return (
      <div className="unified-shell">
        {renderUnifiedBar()}
        {role === 'host' && <HostReactionOverlay roomCode={roomCode} soundEnabled />}
        <div className="unified-stage">
          <iframe
            ref={iframeRef}
            key={iframeKey}
            src={iframeSrc}
            title={gameTitle}
            allow="autoplay; encrypted-media; fullscreen"
            className="unified-iframe"
            onLoad={() => {
              try {
                iframeRef.current?.contentWindow?.postMessage(
                  { type: 'HARIZ_SET_LANG', lang: langRef.current },
                  '*'
                );
              } catch {
                // Ignore postMessage errors
              }
            }}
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
          <p>
            {t(lang, 'unknownGame')}: {gameId}
          </p>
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
              {t(lang, 'loading')} {gameTitle}...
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
                <PlayerReactionBar roomCode={roomCode} playerName={me.name} lang={lang} inline />
              ) : null
            }
          />
        </Suspense>
      </div>
    </div>
  );
}
