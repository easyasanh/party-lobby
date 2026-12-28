import {
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
} from 'firebase/database';
import { db, sanitizeForRtdb } from './firebaseConfig';
import { reportPlayerClientInfo } from './telemetry';

const SESSION_KEY = 'hariz_party_lobby_session_v1';

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generatePlayerId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage errors
  }
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export class LobbyHostNet {
  constructor({ roomCode, selectedGameId, onPlayersChange, onExistingActiveGame, onError }) {
    this.roomCode = roomCode.toUpperCase();
    this.selectedGameId = selectedGameId;
    this.onPlayersChange = onPlayersChange;
    this.onExistingActiveGame = onExistingActiveGame;
    this.onError = onError;
    this.destroyed = false;
    this.unsubs = [];
    this._init();
  }

  async _init() {
    try {
      const lobbyRef = ref(db, `lobbies/${this.roomCode}`);
      const metaRef = ref(db, `lobbies/${this.roomCode}/meta`);
      const playersRef = ref(db, `lobbies/${this.roomCode}/players`);

      // Preserve existing players and active game if host refreshes mid-game!
      const snap = await get(lobbyRef);
      if (this.destroyed) return;

      if (snap.exists()) {
        const existing = snap.val() || {};
        const existingActive = existing.activeGame || null;
        const patch = {
          'meta/roomCode': this.roomCode,
          'meta/hostOnline': true,
          'meta/selectedGameId': existing.meta?.selectedGameId || this.selectedGameId,
          'meta/updatedAt': Date.now(),
        };
        if (!existingActive) {
          patch.launch = null;
        }
        await update(lobbyRef, patch);
        if (existingActive && !this.destroyed) {
          this.onExistingActiveGame?.(existingActive);
        }
      } else {
        await set(lobbyRef, {
          meta: {
            roomCode: this.roomCode,
            hostOnline: true,
            selectedGameId: this.selectedGameId,
            createdAt: Date.now(),
          },
          launch: null,
          activeGame: null,
        });
      }

      onDisconnect(metaRef).update({ hostOnline: false }).catch(() => {});

      const unsubPlayers = onValue(
        playersRef,
        (pSnap) => {
          if (this.destroyed) return;
          const val = pSnap.val() || {};
          const list = Object.values(val)
            .filter((p) => p && p.id)
            .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
          this.onPlayersChange?.(list);
        },
        (err) => {
          if (!this.destroyed) this.onError?.(err);
        }
      );
      this.unsubs.push(unsubPlayers);
    } catch (err) {
      if (!this.destroyed) this.onError?.(err);
    }
  }

  setSelectedGame(gameId) {
    if (this.destroyed) return;
    this.selectedGameId = gameId;
    const metaRef = ref(db, `lobbies/${this.roomCode}/meta`);
    update(metaRef, { selectedGameId: gameId, updatedAt: Date.now() }).catch(() => {});
  }

  kickPlayer(playerId) {
    if (this.destroyed || !playerId) return;
    const pRef = ref(db, `lobbies/${this.roomCode}/players/${playerId}`);
    remove(pRef).catch(() => {});
  }

  async launchGame({ gameId, gameUrl, settings }) {
    if (this.destroyed) return;
    const launchRef = ref(db, `lobbies/${this.roomCode}/launch`);
    const payload = sanitizeForRtdb({
      gameId,
      gameUrl,
      settings,
      launchedAt: Date.now(),
      nonce: Math.random().toString(36).slice(2, 10),
    });
    await set(launchRef, payload);
  }

  async startNativeGame({ gameId, settings }) {
    if (this.destroyed) return;
    const activeRef = ref(db, `lobbies/${this.roomCode}/activeGame`);
    await set(
      activeRef,
      sanitizeForRtdb({
        gameId,
        settings,
        startedAt: Date.now(),
        nonce: Math.random().toString(36).slice(2, 10),
      })
    );
  }

  async clearActiveGame() {
    return this.stopNativeGame();
  }

  async stopNativeGame() {
    if (this.destroyed) return;
    await update(ref(db, `lobbies/${this.roomCode}`), {
      activeGame: null,
      launch: null,
    }).catch(() => {});
  }

  destroy() {
    this.destroyed = true;
    for (const unsub of this.unsubs) {
      try {
        unsub();
      } catch {
        // Ignore
      }
    }
    this.unsubs = [];
  }
}

export class LobbyClientNet {
  constructor({
    roomCode,
    playerId,
    name,
    color,
    lang,
    onStatusChange,
    onLobbyMeta,
    onPlayersChange,
    onLaunch,
    onActiveGame,
    onKicked,
  }) {
    this.roomCode = roomCode.toUpperCase().trim();
    this.playerId = playerId;
    this.name = name;
    this.color = color;
    this.lang = lang;
    this.onStatusChange = onStatusChange;
    this.onLobbyMeta = onLobbyMeta;
    this.onPlayersChange = onPlayersChange;
    this.onLaunch = onLaunch;
    this.onActiveGame = onActiveGame;
    this.onKicked = onKicked;

    this.destroyed = false;
    this.kicked = false;
    this.unsubs = [];
    this.joinedOnce = false;
    this.connectedAt = Date.now();
    this.launchedNonce = null;

    this._connect();
  }

  async _connect() {
    if (this.destroyed) return;
    this.onStatusChange?.('connecting');

    try {
      const metaRef = ref(db, `lobbies/${this.roomCode}/meta`);
      let exists = false;
      for (let i = 0; i < 12; i++) {
        if (this.destroyed) return;
        const snap = await get(metaRef);
        if (snap.exists()) {
          exists = true;
          break;
        }
        if (i < 11) await new Promise((r) => setTimeout(r, 600));
      }
      if (this.destroyed) return;

      if (!exists) {
        this.onStatusChange?.('not_found');
        return;
      }

      const playerRef = ref(db, `lobbies/${this.roomCode}/players/${this.playerId}`);
      await set(
        playerRef,
        sanitizeForRtdb({
          id: this.playerId,
          name: this.name,
          color: this.color,
          lang: this.lang,
          connected: true,
          joinedAt: Date.now(),
        })
      );
      this.joinedOnce = true;

      onDisconnect(playerRef).update({ connected: false }).catch(() => {});

      const connRef = ref(db, '.info/connected');
      const unsubConn = onValue(connRef, (cSnap) => {
        if (this.destroyed) return;
        if (cSnap.val()) {
          this.onStatusChange?.('connected');
          if (!this.kicked) {
            onDisconnect(playerRef).update({ connected: false }).catch(() => {});
            update(playerRef, { connected: true }).catch(() => {});
          }
        } else {
          this.onStatusChange?.('reconnecting');
        }
      });
      this.unsubs.push(unsubConn);

      let reportedTelemetryId = null;
      const unsubMeta = onValue(metaRef, (mSnap) => {
        if (this.destroyed) return;
        const meta = mSnap.val() || null;
        if (meta?.telemetrySessionId && meta.telemetrySessionId !== reportedTelemetryId) {
          reportedTelemetryId = meta.telemetrySessionId;
          reportPlayerClientInfo(meta.telemetrySessionId, this.playerId);
        }
        this.onLobbyMeta?.(meta);
      });
      this.unsubs.push(unsubMeta);

      const playersRef = ref(db, `lobbies/${this.roomCode}/players`);
      const unsubPlayers = onValue(playersRef, (pSnap) => {
        if (this.destroyed) return;
        const val = pSnap.val() || {};
        if (this.joinedOnce && !val[this.playerId]) {
          this.kicked = true;
          onDisconnect(playerRef).cancel().catch(() => {});
          this.destroy();
          this.onKicked?.();
          return;
        }
        const list = Object.values(val)
          .filter((p) => p && p.id)
          .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
        this.onPlayersChange?.(list);
      });
      this.unsubs.push(unsubPlayers);

      const launchRef = ref(db, `lobbies/${this.roomCode}/launch`);
      const unsubLaunch = onValue(launchRef, (lSnap) => {
        if (this.destroyed) return;
        const launch = lSnap.val();
        if (!launch || !launch.gameUrl || !launch.nonce) return;
        // Ignore stale launches older than 30 seconds before joining
        if (launch.launchedAt && launch.launchedAt < this.connectedAt - 30000) return;
        if (this.launchedNonce === launch.nonce) return;
        this.launchedNonce = launch.nonce;
        this.onLaunch?.(launch);
      });
      this.unsubs.push(unsubLaunch);

      // Zero-reload native game listener
      const activeRef = ref(db, `lobbies/${this.roomCode}/activeGame`);
      const unsubActive = onValue(activeRef, (aSnap) => {
        if (this.destroyed) return;
        this.onActiveGame?.(aSnap.val() || null);
      });
      this.unsubs.push(unsubActive);
    } catch {
      if (!this.destroyed) this.onStatusChange?.('reconnecting');
    }
  }

  updateLang(newLang) {
    this.lang = newLang;
    if (this.destroyed || this.kicked) return;
    const playerRef = ref(db, `lobbies/${this.roomCode}/players/${this.playerId}`);
    update(playerRef, { lang: newLang }).catch(() => {});
  }

  leave() {
    if (this.destroyed) return;
    const playerRef = ref(db, `lobbies/${this.roomCode}/players/${this.playerId}`);
    onDisconnect(playerRef).cancel().catch(() => {});
    remove(playerRef).catch(() => {});
    this.destroy();
  }

  destroy() {
    this.destroyed = true;
    for (const unsub of this.unsubs) {
      try {
        unsub();
      } catch {
        // Ignore
      }
    }
    this.unsubs = [];
  }
}
