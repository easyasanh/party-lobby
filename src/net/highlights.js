import { ref, push, onValue, set } from 'firebase/database';
import { db, sanitizeForRtdb } from './firebaseConfig';

export function recordHighlight(roomCode, { gameName, title, detail, color = '#FFD166' }) {
  if (!roomCode || !title) return;
  const r = ref(db, `lobbies/${roomCode.toUpperCase().trim()}/highlights`);
  push(
    r,
    sanitizeForRtdb({
      gameName,
      title,
      detail: detail || '',
      color,
      ts: Date.now(),
    })
  ).catch(() => {});
}

export function subscribeHighlights(roomCode, callback) {
  if (!roomCode) return () => {};
  const r = ref(db, `lobbies/${roomCode.toUpperCase().trim()}/highlights`);
  return onValue(r, (snap) => {
    const val = snap.val() || {};
    const list = Object.values(val)
      .filter((x) => x && x.title)
      .sort((a, b) => (b.ts || 0) - (a.ts || 0));
    callback(list);
  });
}

export async function clearHighlights(roomCode) {
  if (!roomCode) return;
  await set(ref(db, `lobbies/${roomCode.toUpperCase().trim()}/highlights`), null).catch(() => {});
}
