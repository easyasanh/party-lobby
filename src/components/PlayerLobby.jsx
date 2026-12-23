import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, LogOut, Sparkles } from 'lucide-react';
import { GAMES, PLAYER_COLORS } from '../gamesCatalog';
import {
  LobbyClientNet,
  clearSession,
  generatePlayerId,
  loadSession,
  saveSession,
} from '../net/lobbyNet';
import { t } from '../i18n';
import { useWakeLock } from '../hooks/useWakeLock';
import FullscreenBtn from './FullscreenBtn';
import { PlayerReactionBar } from './ReactionOverlay';
import NativeGameShell from '../games/NativeGameShell';
import LangToggle from './LangToggle';

export default function PlayerLobby({
  initialRoomCode,
  initialPid,
  initialName,
  initialColor,
  lang,
  onLangChange,
  onGameActiveChange,
  onBack,
}) {
  const saved = loadSession();
  const [roomCode, setRoomCode] = useState(
    (initialRoomCode || '').toUpperCase()
  );
  const [name, setName] = useState(initialName || saved?.name || '');
  const [color, setColor] = useState(
    initialColor || saved?.color || PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)]
  );
  const [playerId] = useState(() => initialPid || saved?.playerId || generatePlayerId());

  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState('idle');
  const [lobbyMeta, setLobbyMeta] = useState(null);
  const [players, setPlayers] = useState([]);
  const [launchingGameName, setLaunchingGameName] = useState(null);
  const [activeNativeGame, setActiveNativeGame] = useState(null);
  useEffect(() => {
    onGameActiveChange?.(Boolean(joined && activeNativeGame?.gameId));
    return () => onGameActiveChange?.(false);
  }, [joined, activeNativeGame, onGameActiveChange]);
  const [notice, setNotice] = useState(null);

  const clientRef = useRef(null);
  const langRef = useRef(lang);
  langRef.current = lang;

  useWakeLock(joined);

  const connectToRoom = (code, playerName, playerColor) => {
    const cleanCode = code.toUpperCase().trim();
    const cleanName = playerName.trim();
    if (!cleanCode || !cleanName) return;

    setNotice(null);
    saveSession({
      roomCode: cleanCode,
      playerId,
      name: cleanName,
      color: playerColor,
    });

    if (clientRef.current) {
      clientRef.current.destroy();
    }

    const client = new LobbyClientNet({
      roomCode: cleanCode,
      playerId,
      name: cleanName,
      color: playerColor,
      lang: langRef.current,
      onStatusChange: (st) => {
        setStatus(st);
        if (st === 'connected') {
          setJoined(true);
        } else if (st === 'not_found') {
          setJoined(false);
          setNotice(t(langRef.current, 'roomNotFound'));
        }
      },
      onLobbyMeta: (meta) => setLobbyMeta(meta),
      onPlayersChange: (list) => setPlayers(list),
      onActiveGame: (active) => setActiveNativeGame(active || null),
      onLaunch: (launch) => {
        const g = GAMES.find((item) => item.id === launch.gameId);
        setLaunchingGameName(g ? g.name[langRef.current] : launch.gameId);
        const url = `${launch.gameUrl}/?room=${encodeURIComponent(
          cleanCode
        )}&pid=${encodeURIComponent(playerId)}&name=${encodeURIComponent(
          cleanName
        )}&color=${encodeURIComponent(playerColor)}&lang=${encodeURIComponent(
          langRef.current
        )}&from=lobby`;
        window.location.href = url;
      },
      onKicked: () => {
        clearSession();
        setJoined(false);
        setStatus('idle');
        setNotice(t(langRef.current, 'kickedMsg'));
      },
    });
    clientRef.current = client;
  };

  // Auto-join if returning from a game with full params, OR refreshing a phone already in this room
  useEffect(() => {
    if (initialRoomCode && initialPid && initialName) {
      connectToRoom(initialRoomCode, initialName, initialColor || color);
    } else if (
      initialRoomCode &&
      saved?.roomCode &&
      saved.roomCode.toUpperCase() === initialRoomCode.toUpperCase() &&
      saved.name
    ) {
      connectToRoom(initialRoomCode, saved.name, saved.color || color);
    }
    return () => {
      clientRef.current?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync language change to lobby node
  const handleLangChange = (nextLang) => {
    onLangChange(nextLang);
    clientRef.current?.updateLang(nextLang);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    connectToRoom(roomCode, name, color);
  };

  const handleLeave = () => {
    clientRef.current?.leave();
    clientRef.current = null;
    clearSession();
    setJoined(false);
    setStatus('idle');
    onBack();
  };

  const highlightedGame = GAMES.find((g) => g.id === lobbyMeta?.selectedGameId);

  if (joined && activeNativeGame?.gameId) {
    return (
      <NativeGameShell
        gameId={activeNativeGame.gameId}
        role="player"
        roomCode={roomCode}
        players={players}
        me={{ id: playerId, name, color }}
        settings={activeNativeGame.settings}
        lang={lang}
        onLangChange={handleLangChange}
        onReturnToLobby={() => setActiveNativeGame(null)}
      />
    );
  }

  return (
    <div className="player-shell">
      <header className="topbar compact">
        <button className="ghost-btn" onClick={joined ? handleLeave : onBack}>
          {joined ? <LogOut size={15} /> : <ArrowLeft size={15} />}
          {joined ? t(lang, 'leaveLobby') : t(lang, 'backHome')}
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <LangToggle lang={lang} onChange={handleLangChange} />
          <FullscreenBtn />
        </div>
      </header>

      {!joined ? (
        <form className="join-card" onSubmit={handleSubmit}>
          <h1>{t(lang, 'joinRoomTitle')}</h1>
          {notice && <div className="error-banner">{notice}</div>}

          <label className="field-label">
            {t(lang, 'roomCodeLabel')}
            <input
              type="text"
              maxLength={4}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ABCD"
              className="code-input"
              required
            />
          </label>

          <label className="field-label">
            {t(lang, 'nameLabel')}
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t(lang, 'namePlaceholder')}
              required
            />
          </label>

          <div className="field-label">
            <span>{t(lang, 'colorLabel')}</span>
            <div className="color-row">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-swatch ${color === c ? 'active' : ''}`}
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="primary-btn full"
            disabled={status === 'connecting' || roomCode.trim().length < 4 || !name.trim()}
          >
            {status === 'connecting' ? t(lang, 'connecting') : t(lang, 'joinBtn')}
          </button>
        </form>
      ) : (
        <div className="waiting-card">
          <div className="status-pill">
            {status === 'connected' ? (
              <>
                <CheckCircle2 size={15} /> {t(lang, 'connected')} · {roomCode}
              </>
            ) : (
              <>
                <Loader2 size={15} className="spin" /> {t(lang, 'reconnecting')}
              </>
            )}
          </div>

          <div className="avatar-badge" style={{ background: color }}>
            {name.slice(0, 2).toUpperCase()}
          </div>
          <h2>{name}</h2>

          {launchingGameName ? (
            <div className="launching-box">
              <Loader2 size={28} className="spin" />
              <p>
                {t(lang, 'launchingGame')} <strong>{launchingGameName}</strong>
              </p>
            </div>
          ) : (
            <>
              <p className="waiting-text">{t(lang, 'waitingForHost')}</p>
              {highlightedGame && (
                <div
                  className="preview-game-pill"
                  style={{ borderColor: highlightedGame.accent }}
                >
                  <Sparkles size={16} style={{ color: highlightedGame.accent }} />
                  <div>
                    <span className="muted-xs">{t(lang, 'hostSelected')}</span>
                    <strong>{highlightedGame.name[lang]}</strong>
                  </div>
                </div>
              )}

              {players.length > 0 && (
                <div className="mini-roster">
                  {players.map((p) => (
                    <span key={p.id} className="mini-player">
                      <span className="player-dot" style={{ background: p.color }} />
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
      {joined && <PlayerReactionBar roomCode={roomCode} playerName={name} />}
    </div>
  );
}
