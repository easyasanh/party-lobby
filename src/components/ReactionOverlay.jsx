import React, { useEffect, useRef, useState } from 'react';
import { ref, push, onChildAdded, remove } from 'firebase/database';
import { db } from '../net/firebaseConfig';

export const REACTION_EMOJIS = [
  { id: 'clap', emoji: '👏', label: { en: 'Clap', fr: 'Bravo' } },
  { id: 'laugh', emoji: '😂', label: { en: 'Haha', fr: 'Haha' } },
  { id: 'fire', emoji: '🔥', label: { en: 'Fire', fr: 'Feu' } },
  { id: 'horn', emoji: '🎺', label: { en: 'Horn', fr: 'Trompette' } },
  { id: 'skull', emoji: '💀', label: { en: 'Dead', fr: 'Mort de rire' } },
  { id: 'poop', emoji: '💩', label: { en: 'Oops', fr: 'Oups' } },
];

let sharedCtx = null;
function playReactionTone(id) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedCtx) sharedCtx = new AudioCtx();
    if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
    const now = sharedCtx.currentTime;
    const osc = sharedCtx.createOscillator();
    const gain = sharedCtx.createGain();
    osc.connect(gain);
    gain.connect(sharedCtx.destination);

    if (id === 'horn') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (id === 'poop') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (id === 'skull') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(id === 'fire' ? 660 : id === 'clap' ? 520 : 590, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch {
    // Ignore audio errors
  }
}

export function sendCouchReaction(roomCode, emojiObj, senderName) {
  if (!roomCode) return;
  const r = ref(db, `lobbies/${roomCode.toUpperCase()}/reactions`);
  push(r, {
    id: emojiObj.id,
    emoji: emojiObj.emoji,
    sender: senderName || '',
    ts: Date.now(),
  }).catch(() => {});
}

export function HostReactionOverlay({ roomCode, soundEnabled = true }) {
  const [bubbles, setBubbles] = useState([]);
  const mountedAtRef = useRef(Date.now());
  const soundRef = useRef(soundEnabled);
  const timersRef = useRef(new Set());
  soundRef.current = soundEnabled;

  useEffect(() => {
    if (!roomCode) return;
    const timers = timersRef.current;
    const r = ref(db, `lobbies/${roomCode.toUpperCase()}/reactions`);
    const unsub = onChildAdded(r, (snap) => {
      const val = snap.val();
      remove(snap.ref).catch(() => {});
      if (!val || !val.emoji) return;
      if (val.ts && val.ts < mountedAtRef.current - 5000) return;

      if (soundRef.current) playReactionTone(val.id);

      const bid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const left = 12 + Math.random() * 76;
      setBubbles((prev) => [...prev.slice(-18), { bid, emoji: val.emoji, sender: val.sender, left }]);
      const tid = setTimeout(() => {
        timers.delete(tid);
        setBubbles((prev) => prev.filter((b) => b.bid !== bid));
      }, 2800);
      timers.add(tid);
    });
    return () => {
      unsub();
      for (const tid of timers) {
        clearTimeout(tid);
      }
      timers.clear();
    };
  }, [roomCode]);

  if (bubbles.length === 0) return null;

  return (
    <div className="reaction-overlay" aria-hidden="true">
      {bubbles.map((b) => (
        <div key={b.bid} className="reaction-bubble" style={{ left: `${b.left}%` }}>
          <span className="reaction-emoji">{b.emoji}</span>
          {b.sender && <span className="reaction-sender">{b.sender}</span>}
        </div>
      ))}
    </div>
  );
}

export function PlayerReactionBar({ roomCode, playerName, lang = 'en', inline = false }) {
  const [cooldown, setCooldown] = useState(false);
  const cooldownTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
        cooldownTimerRef.current = null;
      }
    };
  }, []);

  const handleTap = (item) => {
    if (cooldown || !roomCode) return;
    sendCouchReaction(roomCode, item, playerName);
    setCooldown(true);
    if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = setTimeout(() => {
      cooldownTimerRef.current = null;
      setCooldown(false);
    }, 600);
  };

  return (
    <div className={inline ? 'reaction-bar reaction-bar-inline' : 'reaction-bar'}>
      {REACTION_EMOJIS.map((item) => {
        const label =
          typeof item.label === 'string'
            ? item.label
            : item.label?.[lang] || item.label?.en || item.id;
        return (
          <button
            key={item.id}
            type="button"
            className="reaction-btn"
            disabled={cooldown}
            onClick={() => handleTap(item)}
            title={label}
            aria-label={label}
          >
            {item.emoji}
          </button>
        );
      })}
    </div>
  );
}
