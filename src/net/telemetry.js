import {
  ref,
  get,
  set,
  update,
  push,
  onDisconnect,
  serverTimestamp,
} from 'firebase/database';
import { db, sanitizeForRtdb } from './firebaseConfig';

/**
 * Silent backend-only activity telemetry for Boardroom Arcade.
 * NEVER exposed or rendered anywhere in the web UI.
 *
 * Writes exclusively to `admin_telemetry/sessions/${sessionId}` (write-only RTDB rule:
 * `.read: false, .write: true`) so public web clients can never read session logs.
 */

const TELEMETRY_ROOT = 'admin_telemetry/sessions';

const EMBEDDED_ROOM_PATH = {
  hitster: (code) => `rooms/${code}`,
  wavelength: (code) => `rooms/wavelength_${code}`,
  justone: (code) => `rooms/justone_${code}`,
  fakeartist: (code) => `rooms/fakeartist_${code}`,
  sketchchain: (code) => `rooms_sketchchain/${code}`,
  hotseat: (code) => `rooms_hotseat/${code}`,
  highlow: (code) => `rooms_highlow/${code}`,
};

function safeKey(str) {
  return String(str || 'unknown')
    .trim()
    .replace(/[.#$/[\]\s]+/g, '_')
    .slice(0, 64) || 'unknown';
}

function detectDeviceSummary() {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent || '';
  let os = 'Other';
  if (/Macintosh|Mac OS X/i.test(ua)) os = 'macOS';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  return `${os} / ${browser}`;
}

let cachedGeoPromise = null;

/**
 * Excludes automated browser testing (Playwright/Puppeteer/Selenium via navigator.webdriver),
 * explicit `?notrack=1` / `?test=1` URLs, or browsers marked via the `/ops` "Ignore This Browser" toggle.
 */
export function isTelemetrySuppressed() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  if (navigator.webdriver === true) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('notrack') === '1' || params.get('test') === '1') return true;
    if (localStorage.getItem('ba_ops_notrack') === '1') return true;
  } catch {
    // ignore storage errors
  }
  return false;
}

function formatLocation(city, region, countryCode, country) {
  const parts = [];
  if (city) parts.push(String(city).trim());
  if (region && region !== city) parts.push(String(region).trim());
  const c = countryCode || country;
  if (c) parts.push(String(c).trim());
  return parts.join(', ') || null;
}

function fetchClientGeo() {
  if (typeof fetch === 'undefined') return Promise.resolve(null);
  if (!cachedGeoPromise) {
    cachedGeoPromise = (async () => {
      const tryJson = async (url) => {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
        const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (!res.ok) return null;
        return res.json();
      };

      // 1) GeoJS (free HTTPS + CORS, returns ip, city, region, country_code, latitude, longitude)
      try {
        const d = await tryJson('https://get.geojs.io/v1/ip/geo.json');
        if (d && typeof d.ip === 'string' && d.ip.trim()) {
          const lat = Number(d.latitude);
          const lon = Number(d.longitude);
          return {
            ip: d.ip.trim(),
            location: formatLocation(d.city, d.region, d.country_code, d.country),
            lat: Number.isFinite(lat) ? lat : null,
            lon: Number.isFinite(lon) ? lon : null,
          };
        }
      } catch {
        // try next
      }

      // 2) ipwho.is fallback
      try {
        const d = await tryJson('https://ipwho.is/');
        if (d && d.success !== false && typeof d.ip === 'string' && d.ip.trim()) {
          const lat = Number(d.latitude);
          const lon = Number(d.longitude);
          return {
            ip: d.ip.trim(),
            location: formatLocation(d.city, d.region, d.country_code, d.country),
            lat: Number.isFinite(lat) ? lat : null,
            lon: Number.isFinite(lon) ? lon : null,
          };
        }
      } catch {
        // try next
      }

      // 3) ipify IP-only fallback
      try {
        const d = await tryJson('https://api.ipify.org?format=json');
        if (d && typeof d.ip === 'string' && d.ip.trim()) {
          return { ip: d.ip.trim(), location: null, lat: null, lon: null };
        }
      } catch {
        // ignore
      }
      return null;
    })();
  }
  return cachedGeoPromise;
}

/**
 * Called silently by a player's client to write their own IP, geo location & device summary
 * directly into the write-only `admin_telemetry` node (never exposed in `lobbies/`).
 */
export function reportPlayerClientInfo(sessionId, playerId) {
  if (!sessionId || !playerId || isTelemetrySuppressed()) return;
  const pid = safeKey(playerId);
  const targetRef = ref(db, `${TELEMETRY_ROOT}/${sessionId}/players/${pid}`);
  const device = detectDeviceSummary();
  update(targetRef, sanitizeForRtdb({ device })).catch(() => {});
  fetchClientGeo().then((geo) => {
    if (!geo) return;
    const patch = { ip: geo.ip };
    if (geo.location) patch.location = geo.location;
    if (geo.lat != null && geo.lon != null) {
      patch.lat = geo.lat;
      patch.lon = geo.lon;
    }
    update(targetRef, sanitizeForRtdb(patch)).catch(() => {});
  });
}

function makeSessionId(roomCode) {
  const now = new Date();
  const stamp = now
    .toISOString()
    .replace(/\.\d+Z$/, 'Z')
    .replace(/:/g, '-');
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp}_${safeKey(roomCode).toUpperCase()}_${rand}`;
}

/**
 * Opportunistically extracts per-player scores from an embedded iframe game's
 * RTDB `views` node without needing any modification to the embedded game repos.
 */
async function snapshotEmbeddedGameResult(gameId, roomCode) {
  const pathFn = EMBEDDED_ROOM_PATH[gameId];
  if (!pathFn || !roomCode) return null;
  try {
    const cleanCode = roomCode.toUpperCase().trim();
    const viewsSnap = await get(ref(db, `${pathFn(cleanCode)}/views`));
    if (!viewsSnap.exists()) return null;
    const views = viewsSnap.val() || {};
    const viewList = Object.values(views).filter((v) => v && typeof v === 'object');
    if (viewList.length === 0) return null;

    const first = viewList[0];
    const phase = String(first.phase || '').toUpperCase();
    const completed = phase === 'GAME_OVER' || phase === 'RESULTS';
    let entries = [];

    if (gameId === 'hitster') {
      // Hitster views have `me` or `players` with timeline length / tokens
      const seen = new Map();
      for (const v of viewList) {
        const list = Array.isArray(v.players) ? v.players : v.me ? [v.me] : [];
        for (const p of list) {
          if (!p?.name) continue;
          const cards = Array.isArray(p.timeline) ? p.timeline.length : Number(p.cards || p.score || 0);
          seen.set(p.id || p.name, {
            name: p.name,
            color: p.color || '#e59f3c',
            points: cards,
            metric: 'cards',
          });
        }
      }
      entries = Array.from(seen.values());
    } else if (gameId === 'highlow') {
      const seen = new Map();
      for (const v of viewList) {
        const list = Array.isArray(v.leaderboard) ? v.leaderboard : v.me ? [v.me] : [];
        for (const p of list) {
          if (!p?.name) continue;
          seen.set(p.id || p.name, {
            name: p.name,
            color: p.color || '#e59f3c',
            points: Number(p.chips ?? p.score ?? 0),
            metric: 'chips',
          });
        }
      }
      entries = Array.from(seen.values());
    } else if (gameId === 'justone') {
      const teamScore = Number(first.score ?? first.teamScore ?? 0);
      for (const v of viewList) {
        const me = v.me;
        if (!me?.name) continue;
        entries.push({
          name: me.name,
          color: me.color || '#e59f3c',
          points: teamScore,
          metric: 'coop_score',
        });
      }
    } else {
      // wavelength, fakeartist, hotseat, sketchchain
      const seen = new Map();
      for (const v of viewList) {
        const list = Array.isArray(v.playersSummary)
          ? v.playersSummary
          : Array.isArray(v.players)
          ? v.players
          : v.me
          ? [v.me]
          : [];
        for (const p of list) {
          if (!p?.name) continue;
          seen.set(p.id || p.name, {
            name: p.name,
            color: p.color || '#e59f3c',
            points: Number(p.score ?? p.points ?? 0),
            metric: 'points',
          });
        }
      }
      entries = Array.from(seen.values());
    }

    if (entries.length > 0) {
      entries.sort((a, b) => (b.points || 0) - (a.points || 0));
      const top = entries[0]?.points ?? 0;
      entries = entries.map((e) => ({
        ...e,
        win: top > 0 && e.points === top,
      }));
    }

    return { completed, phase: first.phase || '', entries };
  } catch {
    return null;
  }
}

export class LobbyTelemetry {
  constructor({ roomCode, lang = 'en' }) {
    this.roomCode = String(roomCode || 'ROOM').toUpperCase().trim();
    this.sessionId = makeSessionId(this.roomCode);
    this.basePath = `${TELEMETRY_ROOT}/${this.sessionId}`;
    this.createdAt = Date.now();
    this.closed = isTelemetrySuppressed();

    // Track per-player connection windows for accurate connected duration
    this.playerState = new Map(); // id -> { name, color, lang, firstJoinedAt, connected, connectedSince, accumulatedSec, joinCount }
    this.activeGames = new Map(); // playId -> { gameId, gameName, isEmbedded, startedAt, scored }
    this.activeGameOnDisconnect = null;

    if (!this.closed) {
      this._init(lang);
    }
  }

  _init(lang) {
    const now = this.createdAt;
    const iso = new Date(now).toISOString();
    const viewport =
      typeof window !== 'undefined'
        ? { width: window.innerWidth, height: window.innerHeight }
        : { width: 0, height: 0 };

    const sessionRef = ref(db, this.basePath);
    set(
      sessionRef,
      sanitizeForRtdb({
        sessionId: this.sessionId,
        roomCode: this.roomCode,
        dateKey: iso.slice(0, 10),
        createdAt: now,
        createdIso: iso,
        lastActiveAt: now,
        hostOnline: true,
        hostLang: lang || 'en',
        hostViewport: viewport,
        device: detectDeviceSummary(),
        totalPlayersJoined: 0,
        totalGamesPlayed: 0,
      })
    ).catch(() => {});

    onDisconnect(sessionRef)
      .update({
        hostOnline: false,
        hostDisconnectedAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      })
      .catch(() => {});

    // Share sessionId on lobby meta so joining players can silently report their own IP to write-only telemetry
    update(ref(db, `lobbies/${this.roomCode}/meta`), {
      telemetrySessionId: this.sessionId,
    }).catch(() => {});

    fetchClientGeo().then((geo) => {
      if (geo && !this.closed) {
        const patch = { hostIp: geo.ip };
        if (geo.location) patch.hostLocation = geo.location;
        if (geo.lat != null && geo.lon != null) {
          patch.hostLat = geo.lat;
          patch.hostLon = geo.lon;
        }
        update(sessionRef, sanitizeForRtdb(patch)).catch(() => {});
      }
    });

    this._logEvent('lobby_created', { roomCode: this.roomCode, lang: lang || 'en' });
  }

  _logEvent(type, details = {}) {
    if (this.closed) return;
    const now = Date.now();
    push(
      ref(db, `${this.basePath}/events`),
      sanitizeForRtdb({
        type,
        ts: now,
        iso: new Date(now).toISOString(),
        ...details,
      })
    ).catch(() => {});
  }

  _touch() {
    if (this.closed) return;
    const now = Date.now();
    update(ref(db, this.basePath), {
      lastActiveAt: now,
      lobbyDurationSec: Math.max(0, Math.round((now - this.createdAt) / 1000)),
    }).catch(() => {});
  }

  syncPlayers(players = []) {
    if (this.closed || !Array.isArray(players)) return;
    const now = Date.now();
    const currentIds = new Set();

    for (const p of players) {
      if (!p || !p.id) continue;
      const pid = safeKey(p.id);
      currentIds.add(pid);
      const isOnline = p.connected !== false;
      const existing = this.playerState.get(pid);

      if (!existing) {
        const joinedAt = p.joinedAt || now;
        const rec = {
          id: pid,
          name: String(p.name || 'Player').trim(),
          color: p.color || '#e59f3c',
          lang: p.lang || 'en',
          firstJoinedAt: joinedAt,
          firstJoinedIso: new Date(joinedAt).toISOString(),
          lastSeenAt: now,
          connected: isOnline,
          connectedSince: isOnline ? now : null,
          accumulatedSec: 0,
          joinCount: 1,
          kicked: false,
        };
        this.playerState.set(pid, rec);
        this._writePlayer(pid, rec);
        this._logEvent('player_joined', { playerId: pid, name: rec.name, color: rec.color });
      } else {
        let changed = false;
        if (existing.name !== (p.name || existing.name)) {
          existing.name = String(p.name || existing.name).trim();
          changed = true;
        }
        if (p.lang && existing.lang !== p.lang) {
          existing.lang = p.lang;
          changed = true;
        }
        if (existing.connected && !isOnline) {
          if (existing.connectedSince) {
            existing.accumulatedSec += Math.max(0, Math.round((now - existing.connectedSince) / 1000));
          }
          existing.connected = false;
          existing.connectedSince = null;
          existing.leftAt = now;
          existing.lastSeenAt = now;
          changed = true;
          this._logEvent('player_disconnected', { playerId: pid, name: existing.name });
        } else if (!existing.connected && isOnline) {
          existing.connected = true;
          existing.connectedSince = now;
          existing.joinCount += 1;
          existing.lastSeenAt = now;
          changed = true;
          this._logEvent('player_reconnected', { playerId: pid, name: existing.name });
        }
        if (changed) {
          this._writePlayer(pid, existing);
        }
      }
    }

    // Detect players removed from `lobbies/$room/players` (left voluntarily or kicked)
    for (const [pid, rec] of this.playerState.entries()) {
      if (!currentIds.has(pid) && rec.connected) {
        if (rec.connectedSince) {
          rec.accumulatedSec += Math.max(0, Math.round((now - rec.connectedSince) / 1000));
        }
        rec.connected = false;
        rec.connectedSince = null;
        rec.leftAt = now;
        rec.lastSeenAt = now;
        this._writePlayer(pid, rec);
        if (!rec.kicked) {
          this._logEvent('player_left', { playerId: pid, name: rec.name });
        }
      }
    }

    update(ref(db, this.basePath), {
      totalPlayersJoined: this.playerState.size,
      lastActiveAt: now,
      lobbyDurationSec: Math.max(0, Math.round((now - this.createdAt) / 1000)),
    }).catch(() => {});
  }

  _writePlayer(pid, rec) {
    const now = Date.now();
    const liveExtra =
      rec.connected && rec.connectedSince
        ? Math.max(0, Math.round((now - rec.connectedSince) / 1000))
        : 0;
    update(
      ref(db, `${this.basePath}/players/${pid}`),
      sanitizeForRtdb({
        id: rec.id,
        name: rec.name,
        color: rec.color,
        lang: rec.lang,
        firstJoinedAt: rec.firstJoinedAt,
        firstJoinedIso: rec.firstJoinedIso,
        lastSeenAt: rec.lastSeenAt,
        leftAt: rec.leftAt || null,
        connected: rec.connected,
        joinCount: rec.joinCount,
        kicked: Boolean(rec.kicked),
        totalConnectedSec: rec.accumulatedSec + liveExtra,
      })
    ).catch(() => {});
  }

  recordKick(player) {
    if (this.closed || !player?.id) return;
    const pid = safeKey(player.id);
    const rec = this.playerState.get(pid);
    if (rec) {
      rec.kicked = true;
      this._writePlayer(pid, rec);
    }
    this._logEvent('player_kicked', { playerId: pid, name: player.name || pid });
  }

  startGame({ gameId, gameName, isEmbedded = false, settings = {}, players = [] }) {
    if (this.closed) return null;
    const now = Date.now();
    const playId = `g_${now}_${safeKey(gameId)}`;
    const startedIso = new Date(now).toISOString();

    const playersAtStart = (Array.isArray(players) ? players : [])
      .filter((p) => p && p.name)
      .map((p) => ({
        id: safeKey(p.id || p.name),
        name: String(p.name).trim(),
        color: p.color || '#e59f3c',
        connected: p.connected !== false,
      }));

    this.activeGames.set(playId, {
      playId,
      gameId,
      gameName: gameName || gameId,
      isEmbedded: Boolean(isEmbedded),
      startedAt: now,
      scored: false,
      ended: false,
    });

    const gameRef = ref(db, `${this.basePath}/games/${playId}`);
    set(
      gameRef,
      sanitizeForRtdb({
        playId,
        gameId,
        gameName: gameName || gameId,
        isEmbedded: Boolean(isEmbedded),
        settings: settings || {},
        startedAt: now,
        startedIso,
        endedAt: null,
        durationSec: 0,
        status: 'in_progress',
        playersAtStart,
        playerNames: playersAtStart.map((p) => p.name),
        scores: [],
        winners: [],
      })
    ).catch(() => {});

    // Cancel any previous game onDisconnect and arm one for this running game
    if (this.activeGameOnDisconnect) {
      this.activeGameOnDisconnect.cancel().catch(() => {});
    }
    const od = onDisconnect(gameRef);
    od.update({
      status: 'abandoned',
      endedAt: serverTimestamp(),
    }).catch(() => {});
    this.activeGameOnDisconnect = od;

    update(ref(db, this.basePath), {
      totalGamesPlayed: this.activeGames.size,
      lastActiveAt: now,
      lobbyDurationSec: Math.max(0, Math.round((now - this.createdAt) / 1000)),
    }).catch(() => {});

    this._logEvent('game_started', {
      playId,
      gameId,
      gameName: gameName || gameId,
      playerCount: playersAtStart.length,
    });

    return playId;
  }

  recordGameScores(playId, entries = []) {
    if (this.closed || !playId) return;
    const game = this.activeGames.get(playId);
    if (!game) return;
    const now = Date.now();
    const durationSec = Math.max(0, Math.round((now - game.startedAt) / 1000));
    game.scored = true;

    const cleanScores = (Array.isArray(entries) ? entries : [])
      .filter((e) => e && e.name)
      .map((e) => ({
        name: String(e.name).trim(),
        color: e.color || '#e59f3c',
        points: Number(e.points || 0),
        win: Boolean(e.win),
      }));

    const winners = cleanScores.filter((e) => e.win).map((e) => e.name);

    update(
      ref(db, `${this.basePath}/games/${playId}`),
      sanitizeForRtdb({
        scores: cleanScores,
        winners,
        status: 'completed',
        endedAt: now,
        endedIso: new Date(now).toISOString(),
        durationSec,
      })
    ).catch(() => {});

    if (this.activeGameOnDisconnect) {
      this.activeGameOnDisconnect.cancel().catch(() => {});
      this.activeGameOnDisconnect = null;
    }

    this._logEvent('game_completed', {
      playId,
      gameId: game.gameId,
      durationSec,
      winners,
    });
    this._touch();
  }

  async endGame(playId) {
    if (this.closed || !playId) return;
    const game = this.activeGames.get(playId);
    if (!game || game.ended) return;
    game.ended = true;

    const now = Date.now();
    const durationSec = Math.max(0, Math.round((now - game.startedAt) / 1000));

    if (this.activeGameOnDisconnect) {
      this.activeGameOnDisconnect.cancel().catch(() => {});
      this.activeGameOnDisconnect = null;
    }

    const patch = {
      endedAt: now,
      endedIso: new Date(now).toISOString(),
      durationSec,
    };

    if (!game.scored) {
      if (game.isEmbedded) {
        const snap = await snapshotEmbeddedGameResult(game.gameId, this.roomCode);
        if (snap && snap.entries.length > 0) {
          patch.scores = snap.entries;
          patch.winners = snap.entries.filter((e) => e.win).map((e) => e.name);
          patch.status = snap.completed ? 'completed' : 'exited';
          patch.embeddedPhase = snap.phase;
        } else {
          patch.status = 'exited';
        }
      } else {
        patch.status = 'exited';
      }
    }

    update(ref(db, `${this.basePath}/games/${playId}`), sanitizeForRtdb(patch)).catch(() => {});
    this._logEvent('game_ended', {
      playId,
      gameId: game.gameId,
      durationSec,
      status: patch.status || 'completed',
    });
    this._touch();
  }

  syncScoreboard(scores = []) {
    if (this.closed || !Array.isArray(scores) || scores.length === 0) return;
    const clean = scores
      .filter((s) => s && s.name)
      .map((s) => ({
        name: String(s.name).trim(),
        color: s.color || '#e59f3c',
        points: Number(s.points || 0),
        wins: Number(s.wins || 0),
      }));
    set(ref(db, `${this.basePath}/scoreboard`), sanitizeForRtdb(clean)).catch(() => {});
    this._touch();
  }

  closeLobby() {
    if (this.closed) return;
    const now = Date.now();
    // Flush live connected time for any currently connected players
    for (const [pid, rec] of this.playerState.entries()) {
      if (rec.connected && rec.connectedSince) {
        rec.accumulatedSec += Math.max(0, Math.round((now - rec.connectedSince) / 1000));
        rec.connected = false;
        rec.connectedSince = null;
        rec.leftAt = now;
        this._writePlayer(pid, rec);
      }
    }
    update(ref(db, this.basePath), {
      hostOnline: false,
      hostDisconnectedAt: now,
      lastActiveAt: now,
      lobbyDurationSec: Math.max(0, Math.round((now - this.createdAt) / 1000)),
    }).catch(() => {});
    this.closed = true;
  }
}
