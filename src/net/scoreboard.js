import { ref, get, set, update, onValue } from 'firebase/database';
import { db, sanitizeForRtdb } from './firebaseConfig';

function normalizeNameKey(name) {
  return (name || 'player')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 24) || 'player';
}

/**
 * Awards trophy points to both Tonight's room scoreboard and the persistent All-Time scoreboard.
 * entries: Array<{ name: string, color?: string, points: number, win?: boolean }>
 */
export async function awardTrophyPoints(roomCode, entries = []) {
  if (!entries.length) return;
  const cleanRoom = (roomCode || '').toUpperCase().trim();

  for (const entry of entries) {
    if (!entry?.name || !entry.points) continue;
    const key = normalizeNameKey(entry.name);

    // 1. Update Tonight's room scoreboard
    if (cleanRoom) {
      const nightRef = ref(db, `lobbies/${cleanRoom}/scoreboard/${key}`);
      const snap = await get(nightRef).catch(() => null);
      const cur = snap?.exists() ? snap.val() : { name: entry.name, color: entry.color || '#FF4D6D', points: 0, wins: 0 };
      await set(
        nightRef,
        sanitizeForRtdb({
          name: entry.name,
          color: entry.color || cur.color || '#FF4D6D',
          points: (cur.points || 0) + entry.points,
          wins: (cur.wins || 0) + (entry.win ? 1 : 0),
          updatedAt: Date.now(),
        })
      ).catch(() => {});
    }

    // 2. Update persistent All-Time scoreboard (survives closing browser / playing next day!)
    const globalRef = ref(db, `global_scoreboard/${key}`);
    const gSnap = await get(globalRef).catch(() => null);
    const gCur = gSnap?.exists()
      ? gSnap.val()
      : { name: entry.name, color: entry.color || '#FF4D6D', points: 0, wins: 0 };
    await set(
      globalRef,
      sanitizeForRtdb({
        name: entry.name,
        color: entry.color || gCur.color || '#FF4D6D',
        points: (gCur.points || 0) + entry.points,
        wins: (gCur.wins || 0) + (entry.win ? 1 : 0),
        updatedAt: Date.now(),
      })
    ).catch(() => {});
  }
}

export function subscribeScoreboard(roomCode, scope, callback) {
  const path =
    scope === 'alltime'
      ? 'global_scoreboard'
      : `lobbies/${(roomCode || '').toUpperCase().trim()}/scoreboard`;
  const r = ref(db, path);
  return onValue(r, (snap) => {
    const val = snap.val() || {};
    const list = Object.values(val)
      .filter((x) => x && x.name)
      .sort((a, b) => (b.points || 0) - (a.points || 0) || (b.wins || 0) - (a.wins || 0));
    callback(list);
  });
}

export async function resetTonightScoreboard(roomCode) {
  if (!roomCode) return;
  await set(ref(db, `lobbies/${roomCode.toUpperCase().trim()}/scoreboard`), null).catch(() => {});
}
