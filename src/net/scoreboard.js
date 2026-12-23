import { ref, get, set, onValue } from 'firebase/database';
import { db, sanitizeForRtdb } from './firebaseConfig';

function normalizeNameKey(name) {
  return (
    (name || 'player')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_-]/g, '_')
      .slice(0, 24) || 'player'
  );
}

/**
 * Awards trophy points strictly to this room's Trophy Board.
 * entries: Array<{ name: string, color?: string, points: number, win?: boolean }>
 */
export async function awardTrophyPoints(roomCode, entries = []) {
  if (!entries.length || !roomCode) return;
  const cleanRoom = roomCode.toUpperCase().trim();

  for (const entry of entries) {
    if (!entry?.name || !entry.points) continue;
    const key = normalizeNameKey(entry.name);
    const nightRef = ref(db, `lobbies/${cleanRoom}/scoreboard/${key}`);
    const snap = await get(nightRef).catch(() => null);
    const cur = snap?.exists()
      ? snap.val()
      : { name: entry.name, color: entry.color || '#e59f3c', points: 0, wins: 0 };

    await set(
      nightRef,
      sanitizeForRtdb({
        name: entry.name,
        color: entry.color || cur.color || '#e59f3c',
        points: (cur.points || 0) + entry.points,
        wins: (cur.wins || 0) + (entry.win ? 1 : 0),
        updatedAt: Date.now(),
      })
    ).catch(() => {});
  }
}

export function subscribeScoreboard(roomCode, callback) {
  if (!roomCode) return () => {};
  const r = ref(db, `lobbies/${roomCode.toUpperCase().trim()}/scoreboard`);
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
