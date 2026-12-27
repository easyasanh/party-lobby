import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Disc3,
  Gauge,
  Brush,
  Sparkles,
  Play,
  Users,
  X,
  RefreshCw,
  Trophy,
  Bomb,
  FileSearch,
  Flame,
  TrendingUp,
  Pencil,
  MessageSquareQuote,
  ListOrdered,
  Film,
  Crown,
  UsersRound,
  Scale,
  Grid3X3,
  Stethoscope,
} from 'lucide-react';
import { GAMES } from '../gamesCatalog';
import { LobbyHostNet, generateRoomCode } from '../net/lobbyNet';
import { LobbyTelemetry } from '../net/telemetry';
import { subscribeScoreboard, resetTonightScoreboard } from '../net/scoreboard';
import { subscribeHighlights, clearHighlights } from '../net/highlights';
import { useWakeLock } from '../hooks/useWakeLock';
import FullscreenBtn from './FullscreenBtn';
import { HostReactionOverlay } from './ReactionOverlay';
import NativeGameShell from '../games/NativeGameShell';
import { t } from '../i18n';
import LangToggle from './LangToggle';

const GAME_ICONS = {
  wavelength: Gauge,
  fakeartist: Brush,
  justone: MessageSquareQuote,
  hitster: Disc3,
  sketchchain: Pencil,
  hotseat: Flame,
  highlow: TrendingUp,
  bombsquad: Bomb,
  wikiredact: FileSearch,
  vibecheck: ListOrdered,
  majorityrules: UsersRound,
  twofacedjudge: Scale,
  codenames: Grid3X3,
  dentistschair: Stethoscope,
};

export default function HostLobby({ initialRoomCode, lang, onLangChange, onGameActiveChange, onBack }) {
  const [roomCode, setRoomCode] = useState(
    () => (initialRoomCode || generateRoomCode()).toUpperCase()
  );
  const [players, setPlayers] = useState([]);
  const [selectedGameId, setSelectedGameId] = useState(GAMES[0].id);
  const [settingsByGame, setSettingsByGame] = useState(() => {
    const map = {};
    for (const g of GAMES) {
      map[g.id] = { ...g.defaultSettings };
    }
    return map;
  });
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [launching, setLaunching] = useState(false);
  const [activeNativeGame, setActiveNativeGame] = useState(null);
  useEffect(() => {
    onGameActiveChange?.(Boolean(activeNativeGame));
    return () => onGameActiveChange?.(false);
  }, [activeNativeGame, onGameActiveChange]);
  const [scores, setScores] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [showHighlights, setShowHighlights] = useState(false);
  const [error, setError] = useState(null);

  useWakeLock(true);

  const netRef = useRef(null);
  const telemetryRef = useRef(null);

  const selectedGame = GAMES.find((g) => g.id === selectedGameId) || GAMES[0];
  const currentSettings = settingsByGame[selectedGame.id] || selectedGame.defaultSettings;

  // Persist ?host=1&room=CODE in the browser URL so auto-update or page reloads never drop the room
  useEffect(() => {
    if (typeof window !== 'undefined' && roomCode) {
      const target = `/?host=1&room=${encodeURIComponent(roomCode)}`;
      if (window.location.search !== `?host=1&room=${encodeURIComponent(roomCode)}`) {
        window.history.replaceState({}, '', target);
      }
    }
  }, [roomCode]);

  // Generate QR code for current roomCode
  useEffect(() => {
    const joinUrl = `${window.location.origin}/?room=${roomCode}`;
    QRCode.toDataURL(joinUrl, {
      width: 260,
      margin: 1,
      color: { dark: '#0b0e1a', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [roomCode]);

  // Subscribe to Per-Room Trophy Leaderboard
  useEffect(() => {
    const unsub = subscribeScoreboard(roomCode, (list) => {
      setScores(list);
      telemetryRef.current?.syncScoreboard(list);
    });
    return () => unsub();
  }, [roomCode]);

  useEffect(() => {
    const unsub = subscribeHighlights(roomCode, setHighlights);
    return () => unsub();
  }, [roomCode]);

  // Connect LobbyHostNet & silent backend telemetry
  useEffect(() => {
    const telemetry = new LobbyTelemetry({ roomCode, lang });
    telemetryRef.current = telemetry;

    const net = new LobbyHostNet({
      roomCode,
      selectedGameId,
      onPlayersChange: (list) => {
        setPlayers(list);
        telemetry.syncPlayers(list);
      },
      onError: (err) => setError(err?.message || 'Connection error'),
    });
    netRef.current = net;
    return () => {
      net.destroy();
      netRef.current = null;
      telemetry.closeLobby();
      telemetryRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  const handleSelectGame = (gameId) => {
    setSelectedGameId(gameId);
    netRef.current?.setSelectedGame(gameId);
  };

  const handleSettingChange = (key, value) => {
    setSettingsByGame((prev) => ({
      ...prev,
      [selectedGame.id]: {
        ...(prev[selectedGame.id] || selectedGame.defaultSettings),
        [key]: value,
      },
    }));
  };

  const handleNewRoom = () => {
    const nextCode = generateRoomCode();
    setPlayers([]);
    setRoomCode(nextCode);
    window.history.replaceState({}, '', `/?host=1&room=${nextCode}`);
  };

  const handleLaunch = async (gameOverride = null) => {
    if (launching) return;
    const targetGame = gameOverride || selectedGame;
    const targetSettings = settingsByGame[targetGame.id] || targetGame.defaultSettings;
    setLaunching(true);
    try {
      if (targetGame.embeddedPath) {
        await netRef.current?.launchGame({
          gameId: targetGame.id,
          gameUrl: '',
          settings: targetSettings,
        });
      }

      const playId = telemetryRef.current?.startGame({
        gameId: targetGame.id,
        gameName: targetGame.name.en,
        isEmbedded: Boolean(targetGame.embeddedPath),
        settings: targetSettings,
        players,
      });

      await netRef.current?.startNativeGame({
        gameId: targetGame.id,
        settings: targetSettings,
      });
      setActiveNativeGame({
        gameId: targetGame.id,
        settings: targetSettings,
        playId,
      });
      setLaunching(false);
    } catch (err) {
      setError(err?.message || 'Failed to launch');
      setLaunching(false);
    }
  };

  if (activeNativeGame) {
    return (
      <NativeGameShell
        gameId={activeNativeGame.gameId}
        role="host"
        roomCode={roomCode}
        players={players}
        settings={activeNativeGame.settings}
        lang={lang}
        onLangChange={onLangChange}
        onGameScores={(entries) => {
          telemetryRef.current?.recordGameScores(activeNativeGame.playId, entries);
        }}
        onReturnToLobby={async () => {
          await telemetryRef.current?.endGame(activeNativeGame.playId);
          await netRef.current?.stopNativeGame();
          setActiveNativeGame(null);
        }}
      />
    );
  }

  return (
    <div className="host-shell">
      <HostReactionOverlay roomCode={roomCode} soundEnabled />
      <header className="topbar">
        <div className="topbar-left">
          <button className="ghost-btn" onClick={onBack}>
            <ArrowLeft size={16} /> {t(lang, 'backHome')}
          </button>
          <span className="brand-inline">BOARDROOM ARCADE</span>
        </div>
        <div className="topbar-right">
          {highlights.length > 0 && (
            <button className="ghost-btn" onClick={() => setShowHighlights((v) => !v)}>
              <Film size={15} color="#e59f3c" /> {lang === 'fr' ? 'Moments' : 'Recap'} ({highlights.length})
            </button>
          )}
          <button className="ghost-btn" onClick={handleNewRoom}>
            <RefreshCw size={15} /> {t(lang, 'newRoom')}
          </button>
          <LangToggle lang={lang} onChange={onLangChange} />
          <FullscreenBtn />
        </div>
      </header>

      {showHighlights && (
        <div className="panel" style={{ marginBottom: '1rem', borderColor: '#FFD166' }}>
          <div className="section-head" style={{ justifyContent: 'space-between', width: '100%' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Film size={18} color="#FFD166" />
              <h3 style={{ margin: 0 }}>{lang === 'fr' ? 'Récap de la soirée' : 'Tonight’s Highlight Reel'}</h3>
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="ghost-btn" onClick={() => clearHighlights(roomCode)}>
                Clear
              </button>
              <button className="ghost-btn" onClick={() => setShowHighlights(false)}>
                <X size={15} />
              </button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.65rem', marginTop: '0.75rem' }}>
            {highlights.map((h, i) => (
              <div
                key={`${h.ts}-${i}`}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  borderLeft: `3px solid ${h.color || '#FFD166'}`,
                }}
              >
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' }}>
                  {h.gameName}
                </div>
                <div style={{ fontWeight: 800, marginTop: '0.2rem' }}>{h.title}</div>
                {h.detail && <div style={{ fontSize: '0.82rem', color: '#FFD166', marginTop: '0.15rem' }}>{h.detail}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}

      <main className="host-grid">
        {/* Left Column: Room QR + Players */}
        <section className="panel room-panel">
          <div className="room-code-box">
            <span className="eyebrow">{t(lang, 'roomCode')}</span>
            <div className="room-code-big">{roomCode}</div>
            <p className="muted-sm">{t(lang, 'scanToJoin')}</p>
            {qrDataUrl && (
              <div className="qr-frame">
                <img src={qrDataUrl} alt={`QR for room ${roomCode}`} />
              </div>
            )}
          </div>

          <div className="players-section">
            <div className="section-head">
              <Users size={17} />
              <h3>
                {t(lang, 'playersInLobby')} ({players.length})
              </h3>
            </div>

            {players.length === 0 ? (
              <div className="empty-players">{t(lang, 'noPlayersYet')}</div>
            ) : (
              <ul className="player-list">
                {players.map((p) => {
                  const isChamp =
                    scores.length > 0 &&
                    scores[0].name.toLowerCase().trim() === (p.name || '').toLowerCase().trim();
                  return (
                    <li key={p.id} className={`player-chip ${p.connected === false ? 'offline' : ''}`}>
                      <span className="player-dot" style={{ background: p.color || '#3A86FF' }} />
                      <span className="player-name">
                        {isChamp && (
                          <Crown
                            size={14}
                            color="#e59f3c"
                            style={{ marginRight: 5, verticalAlign: '-2px' }}
                            title="Defending Champ"
                          />
                        )}
                        {p.name}
                      </span>
                      <button
                        className="kick-btn"
                        onClick={() => {
                          telemetryRef.current?.recordKick(p);
                          netRef.current?.kickPlayer(p.id);
                        }}
                        title="Remove"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Per-Room Trophy Leaderboard */}
          <div className="leaderboard-section">
            <div className="section-head" style={{ justifyContent: 'space-between', width: '100%' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <Trophy size={16} color="#e59f3c" />
                <h3 style={{ margin: 0 }}>{lang === 'fr' ? 'Classement' : 'Trophy Board'}</h3>
              </span>
              {scores.length > 0 && (
                <button
                  type="button"
                  className="ghost-btn"
                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
                  onClick={() => resetTonightScoreboard(roomCode)}
                >
                  {lang === 'fr' ? 'Réinitialiser' : 'Reset'}
                </button>
              )}
            </div>
            {scores.length === 0 ? (
              <div className="muted-sm" style={{ marginTop: '0.4rem' }}>
                {lang === 'fr'
                  ? 'Jouez une partie pour gagner des trophées !'
                  : 'Finish any game to earn trophies!'}
              </div>
            ) : (
              <ul className="trophy-list">
                {scores.slice(0, 8).map((s, idx) => (
                  <li key={`${s.name}-${idx}`} className="trophy-row">
                    <span className="trophy-rank">#{idx + 1}</span>
                    <span className="player-dot" style={{ background: s.color || '#e59f3c' }} />
                    <span className="trophy-name">{s.name}</span>
                    <span className="trophy-pts">🏆 {s.points}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right Column: Game Picker + Settings + Launch */}
        <section className="panel games-panel">
          <div className="section-head">
            <h2>{t(lang, 'chooseGame')}</h2>
          </div>

          <div className="games-grid">
            {GAMES.map((g) => {
              const Icon = GAME_ICONS[g.id] || Sparkles;
              const isSelected = g.id === selectedGame.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  className={`game-card ${isSelected ? 'selected' : ''}`}
                  style={{ '--accent': g.accent }}
                  onClick={() => handleSelectGame(g.id)}
                  onDoubleClick={() => {
                    handleSelectGame(g.id);
                    handleLaunch(g);
                  }}
                >
                  <div className="game-card-top">
                    <div className="game-icon" style={{ background: `${g.accent}22`, color: g.accent }}>
                      <Icon size={24} />
                    </div>
                    <span className="players-pill">
                      {g.players} {t(lang, 'playersCount')}
                    </span>
                  </div>
                  <h3>{g.name[lang] || g.name.en}</h3>
                  <p>{g.tagline[lang] || g.tagline.en}</p>
                </button>
              );
            })}
          </div>

          <div className="settings-box" style={{ '--accent': selectedGame.accent }}>
            <div className="launch-bar" style={{ marginTop: 0 }}>
              {players.length === 0 && (
                <span className="muted-sm">{t(lang, 'needPlayers')}</span>
              )}
              <button
                type="button"
                className="launch-btn"
                style={{ background: selectedGame.accent }}
                disabled={launching}
                onClick={() => handleLaunch()}
              >
                <Play size={20} fill="currentColor" />
                {launching
                  ? t(lang, 'launching')
                  : `${t(lang, 'launchGame')}: ${selectedGame.name[lang]}`}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
