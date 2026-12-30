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
  Brain,
  GraduationCap,
  Megaphone,
  MapPin,
  Drama,
  Zap,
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
  handandbrain: Brain,
  trivia: GraduationCap,
  articulate: Megaphone,
  geoguess: MapPin,
  fibbage: Drama,
  quiplash: Zap,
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
      width: 240,
      margin: 1,
      color: { dark: '#111312', light: '#ffffff' },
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
      onExistingActiveGame: (ag) => {
        if (ag?.gameId) {
          setSelectedGameId(ag.gameId);
          setActiveNativeGame(ag);
        }
      },
      onError: (err) => setError(err?.message || t(lang, 'connectionError')),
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
      setError(err?.message || t(lang, 'launchFailed'));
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
          <FullscreenBtn lang={lang} />
        </div>
      </header>

      {showHighlights && (
        <div className="panel highlights-drawer">
          <div className="section-head highlights-head">
            <span className="highlights-title-wrap">
              <Film size={17} color="#e59f3c" />
              <h3>{lang === 'fr' ? 'Récap de la soirée' : 'Tonight’s Highlight Reel'}</h3>
            </span>
            <div className="highlights-actions">
              <button type="button" className="ghost-btn" onClick={() => clearHighlights(roomCode)}>
                {t(lang, 'clear')}
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setShowHighlights(false)}
                title={t(lang, 'close')}
                aria-label={t(lang, 'close')}
              >
                <X size={15} />
              </button>
            </div>
          </div>
          <div className="highlights-grid">
            {highlights.map((h, i) => (
              <div
                key={`${h.ts}-${i}`}
                className="highlight-card"
                style={{ '--hl-color': h.color || '#e59f3c' }}
              >
                <div className="highlight-game">{h.gameName}</div>
                <div className="highlight-title">{h.title}</div>
                {h.detail && <div className="highlight-detail">{h.detail}</div>}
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
                <img
                  src={qrDataUrl}
                  alt={
                    lang === 'fr'
                      ? `Code QR pour le salon ${roomCode}`
                      : `QR code for room ${roomCode}`
                  }
                />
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
                          <span
                            className="champ-crown"
                            title={t(lang, 'defendingChamp')}
                            aria-label={t(lang, 'defendingChamp')}
                          >
                            <Crown size={14} color="#e59f3c" />
                          </span>
                        )}
                        {p.name}
                      </span>
                      <button
                        type="button"
                        className="kick-btn"
                        onClick={() => {
                          telemetryRef.current?.recordKick(p);
                          netRef.current?.kickPlayer(p.id);
                        }}
                        title={t(lang, 'remove')}
                        aria-label={t(lang, 'remove')}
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
                    <div className="game-icon">
                      <Icon size={19} />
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
            {Array.isArray(selectedGame.settingsSchema) && selectedGame.settingsSchema.length > 0 && (
              <div className="settings-rows">
                {selectedGame.settingsSchema.map((field) => {
                  const activeVal = currentSettings[field.key];
                  const isMulti = Boolean(field.multiSelect);
                  const activeArr = isMulti
                    ? Array.isArray(activeVal)
                      ? activeVal
                      : field.options.map((o) => o.value)
                    : [];
                  return (
                    <div key={field.key} className="setting-row">
                      <span className="setting-label">
                        {field.label?.[lang] || field.label?.en || field.key}
                      </span>
                      <div className="seg-group">
                        {field.options.map((opt) => {
                          const isSelectedOpt = isMulti
                            ? activeArr.includes(opt.value)
                            : activeVal === opt.value;
                          return (
                            <button
                              key={String(opt.value)}
                              type="button"
                              className={`seg-btn ${isSelectedOpt ? 'active' : ''}`}
                              onClick={() => {
                                if (!isMulti) {
                                  handleSettingChange(field.key, opt.value);
                                  return;
                                }
                                const exists = activeArr.includes(opt.value);
                                if (exists && activeArr.length <= 1) return;
                                const nextArr = exists
                                  ? activeArr.filter((v) => v !== opt.value)
                                  : [...activeArr, opt.value];
                                handleSettingChange(field.key, nextArr);
                              }}
                            >
                              {opt.label?.[lang] || opt.label?.en || String(opt.value)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="launch-bar">
              <div className="launch-bar-meta">
                {players.length === 0 && (
                  <span className="muted-sm">{t(lang, 'needPlayers')}</span>
                )}
              </div>
              <button
                type="button"
                className="launch-btn"
                disabled={launching}
                onClick={() => handleLaunch()}
              >
                <Play size={18} fill="currentColor" />
                {launching
                  ? t(lang, 'launching')
                  : `${t(lang, 'launchGame')}: ${selectedGame.name[lang] || selectedGame.name.en}`}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
