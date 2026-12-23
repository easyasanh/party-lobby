import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, set, onValue, onChildAdded, push, remove } from 'firebase/database';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowLeft,
  ShieldCheck,
  Flame,
  Battery,
  AlertTriangle,
  BookOpen,
  Radio,
  CheckCircle2,
  Eye,
  Zap,
  Users,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
   BILINGUAL STRINGS (EN / FR)
   ============================================================================ */
const STRINGS = {
  en: {
    title: 'BOMB SQUAD',
    subtitle: 'Asymmetric Co-op Defusal',
    backToLobby: 'Back to Lobby',
    playAgain: 'Play Again',
    serial: 'SERIAL',
    batteries: 'BATTERIES',
    indicator: 'INDICATOR',
    strikes: 'STRIKES',
    modules: 'MODULES',
    defused: 'DEFUSED',
    armed: 'ARMED',
    lit: 'LIT',
    unlit: 'OFF',
    room: 'ROOM',
    holdToLight: 'HOLD FOR STRIP',
    releaseOn: 'HOLDING...',
    stage: 'STAGE',
    pos: 'POS',
    strikeFlash: 'STRIKE!',
    memoryReset: 'WRONG! RESET TO STAGE 1',
    holdTooFast: 'TOO FAST! HOLD THE BUTTON!',
    holdTooLong: 'TAP ONLY! DO NOT HOLD!',
    wrongDigit: 'WRONG TIMER DIGIT!',
    victoryTitle: 'BOMB DEFUSED!',
    victorySub: 'All 4 modules disarmed in time.',
    teamReward: 'Team Reward: +2 🏆 each!',
    timeLeft: 'Time Remaining',
    boomTitle: 'BOOM! DETONATED!',
    boomStrikes: 'Too many strikes (3/3).',
    boomTime: 'The countdown reached 00:00.',
    manualHeader: 'DEFUSAL MANUAL',
    classified: 'EYES ONLY — DO NOT SHOW THE DEFUSER',
    yourPages: 'YOUR ASSIGNED PAGES',
    peekAll: 'Emergency Peek All',
    hideAll: 'Assigned Only',
    pingHost: 'Ping Module on Screen',
    pinged: 'Pinged!',
    waitingHost: 'Connecting to Bomb...',
    solvedTag: 'SOLVED',
    activeTag: 'ACTIVE',
    chapters: {
      wires: 'Ch. 1: Cut the Wire',
      button: 'Ch. 2: The Big Button',
      keypad: 'Ch. 3: Symbol Keypad',
      memory: 'Ch. 4: Memory Pad',
    },
    shortChapters: {
      wires: '1. Wires',
      button: '2. Button',
      keypad: '3. Keypad',
      memory: '4. Memory',
    },
    colors: {
      red: 'Red',
      blue: 'Blue',
      yellow: 'Yellow',
      white: 'White',
      black: 'Black',
    },
    btnLabels: {
      ABORT: 'ABORT',
      DETONATE: 'DETONATE',
      HOLD: 'HOLD',
      PRESS: 'PRESS',
    },
    // Manual content
    wiresIntro: 'Follow the FIRST rule that matches. Wires are numbered 1 (top) to bottom.',
    wires4Title: 'IF 4 WIRES:',
    wires5Title: 'IF 5 WIRES:',
    wires4Rules: [
      'More than 1 Red wire AND last Serial digit is ODD → Cut the LAST Red wire.',
      'Last wire is Yellow AND no Red wires → Cut the 1st wire.',
      'Exactly 1 Blue wire → Cut the 1st wire.',
      'More than 1 Yellow wire → Cut the LAST wire.',
      'Otherwise → Cut the 2nd wire.',
    ],
    wires5Rules: [
      'Last wire is Black AND last Serial digit is ODD → Cut the 4th wire.',
      'Exactly 1 Red wire AND more than 1 Yellow wire → Cut the 1st wire.',
      'No Black wires → Cut the 2nd wire.',
      'Last wire is White → Cut the 3rd wire.',
      'Otherwise → Cut the 1st wire.',
    ],
    buttonIntro: 'Follow the FIRST rule that matches. Check Batteries & Lit Indicator on the bomb casing.',
    buttonRules: [
      'Blue button saying "ABORT" → HOLD the button.',
      'More than 1 Battery AND button says "DETONATE" → TAP & release immediately.',
      'White button AND LIT "CAR" indicator → HOLD the button.',
      'More than 2 Batteries AND LIT "FRK" indicator → TAP & release immediately.',
      'Yellow button → HOLD the button.',
      'Red button saying "HOLD" → TAP & release immediately.',
      'Otherwise → HOLD the button.',
    ],
    buttonHoldTitle: 'IF HOLDING — RELEASE BY STRIP COLOR:',
    buttonHoldNote: 'Hold until the side strip lights up, then release when the countdown timer contains that digit in ANY position:',
    stripRules: [
      { color: 'blue', text: 'Blue strip → Release when timer has a 4' },
      { color: 'yellow', text: 'Yellow strip → Release when timer has a 5' },
      { color: 'red', text: 'Red strip → Release when timer has a 1' },
      { color: 'white', text: 'White strip → Release when timer has a 2' },
    ],
    keypadIntro: 'Find the ONE column below that contains ALL 4 symbols shown on the keypad. Press the 4 buttons in TOP-TO-BOTTOM order.',
    colLabel: 'COL',
    memoryIntro: 'Complete 3 stages. Remember the POSITION (1–4, left to right) and the LABEL of each button you press! A strike resets to Stage 1.',
    memoryStages: [
      {
        title: 'STAGE 1',
        rules: [
          'Display is 1 → Press button in Position 2.',
          'Display is 2 → Press button in Position 2.',
          'Display is 3 → Press button in Position 3.',
          'Display is 4 → Press button in Position 4.',
        ],
      },
      {
        title: 'STAGE 2',
        rules: [
          'Display is 1 → Press button labeled "4".',
          'Display is 2 → Press SAME POSITION as Stage 1.',
          'Display is 3 → Press button in Position 1.',
          'Display is 4 → Press SAME POSITION as Stage 1.',
        ],
      },
      {
        title: 'STAGE 3',
        rules: [
          'Display is 1 → Press SAME LABEL as Stage 2.',
          'Display is 2 → Press SAME LABEL as Stage 1.',
          'Display is 3 → Press button in Position 3.',
          'Display is 4 → Press button labeled "4".',
        ],
      },
    ],
    teamCount: (n) => `${n} Expert${n === 1 ? '' : 's'} Connected`,
    hardMode: 'HARD',
    normalMode: 'NORMAL',
  },
  fr: {
    title: 'BOMB SQUAD',
    subtitle: 'Désamorçage Coopératif Asymétrique',
    backToLobby: 'Retour au Lobby',
    playAgain: 'Rejouer',
    serial: 'SÉRIE',
    batteries: 'PILES',
    indicator: 'VOYANT',
    strikes: 'ERREURS',
    modules: 'MODULES',
    defused: 'DÉSAMORCÉ',
    armed: 'ARMÉ',
    lit: 'ALLUMÉ',
    unlit: 'ÉTEINT',
    room: 'SALLE',
    holdToLight: 'MAINTENIR',
    releaseOn: 'MAINTIEN...',
    stage: 'ÉTAPE',
    pos: 'POS',
    strikeFlash: 'ERREUR !',
    memoryReset: 'FAUX ! RETOUR ÉTAPE 1',
    holdTooFast: 'TROP VITE ! MAINTENEZ !',
    holdTooLong: 'CLIQUEZ JUSTE ! NE MAINTENEZ PAS !',
    wrongDigit: 'MAUVAIS CHIFFRE DU CHRONO !',
    victoryTitle: 'BOMBE DÉSAMORCÉE !',
    victorySub: 'Les 4 modules ont été neutralisés à temps.',
    teamReward: 'Récompense équipe : +2 🏆 chacun !',
    timeLeft: 'Temps restant',
    boomTitle: 'BOUM ! EXPLOSION !',
    boomStrikes: 'Trop d’erreurs (3/3).',
    boomTime: 'Le compte à rebours a atteint 00:00.',
    manualHeader: 'MANUEL DE DÉSAMORÇAGE',
    classified: 'CONFIDENTIEL — NE PAS MONTRER AU DÉMINEUR',
    yourPages: 'VOS PAGES ASSIGNÉES',
    peekAll: 'Urgence : Tout voir',
    hideAll: 'Mes pages',
    pingHost: 'Signaler sur l’écran',
    pinged: 'Signalé !',
    waitingHost: 'Connexion à la bombe...',
    solvedTag: 'RÉSOLU',
    activeTag: 'ACTIF',
    chapters: {
      wires: 'Ch. 1 : Couper le Fil',
      button: 'Ch. 2 : Le Gros Bouton',
      keypad: 'Ch. 3 : Clavier Symboles',
      memory: 'Ch. 4 : Pavé Mémoire',
    },
    shortChapters: {
      wires: '1. Fils',
      button: '2. Bouton',
      keypad: '3. Symboles',
      memory: '4. Mémoire',
    },
    colors: {
      red: 'Rouge',
      blue: 'Bleu',
      yellow: 'Jaune',
      white: 'Blanc',
      black: 'Noir',
    },
    btnLabels: {
      ABORT: 'ANNULER',
      DETONATE: 'DÉTONER',
      HOLD: 'MAINTENIR',
      PRESS: 'APPUYER',
    },
    wiresIntro: 'Suivez la PREMIÈRE règle qui s’applique. Les fils sont numérotés de 1 (haut) vers le bas.',
    wires4Title: 'SI 4 FILS :',
    wires5Title: 'SI 5 FILS :',
    wires4Rules: [
      'Plus d’1 fil Rouge ET dernier chiffre de Série IMPAIR → Coupez le DERNIER fil Rouge.',
      'Dernier fil Jaune ET aucun fil Rouge → Coupez le 1er fil.',
      'Exactement 1 fil Bleu → Coupez le 1er fil.',
      'Plus d’1 fil Jaune → Coupez le DERNIER fil.',
      'Sinon → Coupez le 2e fil.',
    ],
    wires5Rules: [
      'Dernier fil Noir ET dernier chiffre de Série IMPAIR → Coupez le 4e fil.',
      'Exactement 1 fil Rouge ET plus d’1 fil Jaune → Coupez le 1er fil.',
      'Aucun fil Noir → Coupez le 2e fil.',
      'Dernier fil Blanc → Coupez le 3e fil.',
      'Sinon → Coupez le 1er fil.',
    ],
    buttonIntro: 'Suivez la PREMIÈRE règle qui s’applique. Vérifiez les Piles et le Voyant sur le boîtier.',
    buttonRules: [
      'Bouton Bleu marqué « ANNULER » → MAINTENIR le bouton.',
      'Plus d’1 Pile ET marqué « DÉTONER » → APPUYER & relâcher aussitôt.',
      'Bouton Blanc ET voyant « CAR » ALLUMÉ → MAINTENIR le bouton.',
      'Plus de 2 Piles ET voyant « FRK » ALLUMÉ → APPUYER & relâcher aussitôt.',
      'Bouton Jaune → MAINTENIR le bouton.',
      'Bouton Rouge marqué « MAINTENIR » → APPUYER & relâcher aussitôt.',
      'Sinon → MAINTENIR le bouton.',
    ],
    buttonHoldTitle: 'SI MAINTIEN — RELÂCHEZ SELON LA BANDE :',
    buttonHoldNote: 'Maintenez jusqu’à ce que la bande s’allume, puis relâchez quand le chrono affiche ce chiffre à N’IMPORTE QUELLE position :',
    stripRules: [
      { color: 'blue', text: 'Bande Bleue → Relâchez quand le chrono a un 4' },
      { color: 'yellow', text: 'Bande Jaune → Relâchez quand le chrono a un 5' },
      { color: 'red', text: 'Bande Rouge → Relâchez quand le chrono a un 1' },
      { color: 'white', text: 'Bande Blanche → Relâchez quand le chrono a un 2' },
    ],
    keypadIntro: 'Trouvez l’UNIQUE colonne ci-dessous contenant LES 4 symboles affichés. Appuyez dessus de HAUT EN BAS.',
    colLabel: 'COL',
    memoryIntro: 'Réussissez 3 étapes. Retenez la POSITION (1–4, gauche à droite) et le CHIFFRE de chaque bouton pressé ! Une erreur renvoie à l’étape 1.',
    memoryStages: [
      {
        title: 'ÉTAPE 1',
        rules: [
          'Écran affiche 1 → Appuyez en Position 2.',
          'Écran affiche 2 → Appuyez en Position 2.',
          'Écran affiche 3 → Appuyez en Position 3.',
          'Écran affiche 4 → Appuyez en Position 4.',
        ],
      },
      {
        title: 'ÉTAPE 2',
        rules: [
          'Écran affiche 1 → Appuyez sur le chiffre « 4 ».',
          'Écran affiche 2 → Appuyez à la MÊME POSITION qu’à l’Étape 1.',
          'Écran affiche 3 → Appuyez en Position 1.',
          'Écran affiche 4 → Appuyez à la MÊME POSITION qu’à l’Étape 1.',
        ],
      },
      {
        title: 'ÉTAPE 3',
        rules: [
          'Écran affiche 1 → Appuyez sur le MÊME CHIFFRE qu’à l’Étape 2.',
          'Écran affiche 2 → Appuyez sur le MÊME CHIFFRE qu’à l’Étape 1.',
          'Écran affiche 3 → Appuyez en Position 3.',
          'Écran affiche 4 → Appuyez sur le chiffre « 4 ».',
        ],
      },
    ],
    teamCount: (n) => `${n} Expert${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}`,
    hardMode: 'DIFFICILE',
    normalMode: 'NORMAL',
  },
};

/* ============================================================================
   CUSTOM SVG SYMBOLS FOR MODULE 3 (100% consistent across all devices)
   ============================================================================ */
const KEYPAD_COLUMNS = [
  ['omega', 'trident', 'eye', 'spiral', 'lightning', 'anchor'],
  ['crescent', 'omega', 'hourglass', 'star', 'crown', 'eye'],
  ['skull', 'crown', 'spiral', 'diamond', 'star', 'trident'],
  ['anchor', 'hourglass', 'diamond', 'skull', 'crescent', 'lightning'],
];

function SymbolIcon({ id, size = 34 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 40 40',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2.8',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };

  switch (id) {
    case 'omega':
      return (
        <svg {...common}>
          <path d="M8 31h7v-3a10 10 0 1 1 10 0v3h7" />
        </svg>
      );
    case 'trident':
      return (
        <svg {...common}>
          <path d="M20 7v27" />
          <path d="M10 11v7a10 10 0 0 0 20 0v-7" />
          <path d="M16 10l4-4 4 4" />
          <path d="M15 34h10" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...common}>
          <path d="M4 20s6.5-10 16-10 16 10 16 10-6.5 10-16 10S4 20 4 20z" />
          <circle cx="20" cy="20" r="4.5" fill="currentColor" />
        </svg>
      );
    case 'spiral':
      return (
        <svg {...common}>
          <path d="M20 20a2.5 2.5 0 1 1 2.5 2.5A5.5 5.5 0 0 1 17 17a8.5 8.5 0 0 1 8.5-8.5A11.5 11.5 0 0 1 37 20a14.5 14.5 0 0 1-14.5 14.5A15 15 0 0 1 7 21" />
        </svg>
      );
    case 'lightning':
      return (
        <svg {...common}>
          <path d="M23 5L9 22h10l-2 13 14-17H21l2-13z" />
        </svg>
      );
    case 'anchor':
      return (
        <svg {...common}>
          <circle cx="20" cy="9" r="3.5" />
          <path d="M20 13v21" />
          <path d="M13 18h14" />
          <path d="M8 24a12 12 0 0 0 24 0" />
        </svg>
      );
    case 'crescent':
      return (
        <svg {...common}>
          <path d="M28 29A12.5 12.5 0 1 1 23 7a10 10 0 1 0 5 22z" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg {...common}>
          <path d="M10 7h20M10 33h20" />
          <path d="M12 7v5l8 8 8-8V7" />
          <path d="M12 33v-5l8-8 8 8v5" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <polygon points="20,5 24.5,14.5 35,16 27.5,23.2 29.3,34 20,28.8 10.7,34 12.5,23.2 5,16 15.5,14.5" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path d="M6 29l3-16 6.5 7L20 10l4.5 10L31 13l3 16H6z" />
          <path d="M6 33h28" />
        </svg>
      );
    case 'skull':
      return (
        <svg {...common}>
          <path d="M9 21a11 11 0 1 1 22 0c0 4-2 6-3.5 7.5V33h-15v-4.5C11 27 9 25 9 21z" />
          <circle cx="15.5" cy="19.5" r="2.2" fill="currentColor" />
          <circle cx="24.5" cy="19.5" r="2.2" fill="currentColor" />
          <path d="M17 33v-4M23 33v-4" />
        </svg>
      );
    case 'diamond':
      return (
        <svg {...common}>
          <polygon points="20,5 34,20 20,35 6,20" />
          <circle cx="20" cy="20" r="3" fill="currentColor" />
        </svg>
      );
    default:
      return null;
  }
}

/* ============================================================================
   WEB AUDIO SYNTHESIZER (ZERO EXTERNAL ASSETS)
   ============================================================================ */
class BombAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  _ensure() {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  tick(urgent = false) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(urgent ? 1180 : 820, now);
    gain.gain.setValueAtTime(urgent ? 0.06 : 0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
  snip() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.08);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
  click() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }
  solved() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.1, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.24);
    });
  }
  strike() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [160, 118].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.16, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.24);
    });
  }
  defused() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      gain.gain.setValueAtTime(0.13, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.48);
    });
  }
  boom() {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Low rumble
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.9);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.05);

    // White noise burst
    const bufferSize = ctx.sampleRate * 0.8;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.25, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    noise.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }
}

/* ============================================================================
   DETERMINISTIC BOMB PUZZLE GENERATOR & RULE EVALUATORS
   ============================================================================ */
const ALL_CHAPTERS = ['wires', 'button', 'keypad', 'memory'];
const WIRE_COLORS = ['red', 'blue', 'yellow', 'white', 'black'];
const BTN_COLORS = ['red', 'blue', 'yellow', 'white'];
const BTN_LABELS = ['ABORT', 'DETONATE', 'HOLD', 'PRESS'];
const INDICATORS = ['CAR', 'FRK', 'SIG', 'SND'];

function randItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSerial() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '0123456789';
  const a = randItem(letters);
  const b = randItem(digits);
  const c = randItem(letters);
  const d = randItem(digits);
  const e = randItem(digits);
  const f = randItem(digits);
  return `${a}${b}${c}-${d}${e}${f}`;
}

function isSerialOdd(serial) {
  const lastChar = serial[serial.length - 1];
  return parseInt(lastChar, 10) % 2 === 1;
}

function computeCorrectWireIndex(wires, serial) {
  const odd = isSerialOdd(serial);
  const count = (c) => wires.filter((w) => w === c).length;
  const lastIdx = wires.length - 1;

  if (wires.length === 4) {
    if (count('red') > 1 && odd) return wires.lastIndexOf('red');
    if (wires[lastIdx] === 'yellow' && count('red') === 0) return 0;
    if (count('blue') === 1) return 0;
    if (count('yellow') > 1) return lastIdx;
    return 1;
  }
  // 5 wires
  if (wires[lastIdx] === 'black' && odd) return 3;
  if (count('red') === 1 && count('yellow') > 1) return 0;
  if (count('black') === 0) return 1;
  if (wires[lastIdx] === 'white') return 2;
  return 0;
}

function computeButtonAction(btnColor, btnLabel, batteries, indicator) {
  if (btnColor === 'blue' && btnLabel === 'ABORT') return 'hold';
  if (batteries > 1 && btnLabel === 'DETONATE') return 'tap';
  if (btnColor === 'white' && indicator.label === 'CAR' && indicator.lit) return 'hold';
  if (batteries > 2 && indicator.label === 'FRK' && indicator.lit) return 'tap';
  if (btnColor === 'yellow') return 'hold';
  if (btnColor === 'red' && btnLabel === 'HOLD') return 'tap';
  return 'hold';
}

function getStripTargetDigit(stripColor) {
  if (stripColor === 'blue') return '4';
  if (stripColor === 'yellow') return '5';
  if (stripColor === 'red') return '1';
  return '2'; // white
}

function generateMemoryStages() {
  const stages = [];
  for (let i = 0; i < 3; i++) {
    stages.push({
      display: Math.floor(Math.random() * 4) + 1,
      buttons: shuffle([1, 2, 3, 4]),
    });
  }
  return stages;
}

function computeMemoryTargetIndex(stageIdx, stageObj, history) {
  const { display, buttons } = stageObj;
  if (stageIdx === 0) {
    if (display === 1) return 1; // Position 2
    if (display === 2) return 1; // Position 2
    if (display === 3) return 2; // Position 3
    return 3; // Position 4
  }
  if (stageIdx === 1) {
    if (display === 1) return buttons.indexOf(4);
    if (display === 2) return history[0].pos;
    if (display === 3) return 0; // Position 1
    return history[0].pos;
  }
  // stageIdx === 2
  if (display === 1) return buttons.indexOf(history[1].label);
  if (display === 2) return buttons.indexOf(history[0].label);
  if (display === 3) return 2; // Position 3
  return buttons.indexOf(4);
}

function assignManualChapters(players) {
  const list = Array.isArray(players) ? players.filter((p) => p && p.id) : [];
  const assignments = {};
  if (list.length === 0) return assignments;

  if (list.length === 1) {
    assignments[list[0].id] = [...ALL_CHAPTERS];
    return assignments;
  }

  const shuffledChapters = shuffle(ALL_CHAPTERS);
  // Distribute evenly so NO single player has all 4 pages when >= 2 players
  if (list.length <= 4) {
    list.forEach((p) => {
      assignments[p.id] = [];
    });
    shuffledChapters.forEach((ch, idx) => {
      const target = list[idx % list.length];
      assignments[target.id].push(ch);
    });
    // Sort each player's chapters in canonical 1..4 order for clarity
    list.forEach((p) => {
      assignments[p.id].sort((a, b) => ALL_CHAPTERS.indexOf(a) - ALL_CHAPTERS.indexOf(b));
    });
  } else {
    // 5+ players: first 4 get 1 unique chapter, remaining players get 1 chapter round-robin
    list.forEach((p, idx) => {
      assignments[p.id] = [shuffledChapters[idx % shuffledChapters.length]];
    });
  }
  return assignments;
}

function generateBombState({ difficulty = 'normal', timeSeconds = 180, players = [] }) {
  const serial = generateSerial();
  const batteries = Math.floor(Math.random() * 3) + 1; // 1..3
  const indicator = {
    label: randItem(INDICATORS),
    lit: Math.random() < 0.6,
  };

  // Module 1: Wires (4 on normal, 5 on hard)
  const wireCount = difficulty === 'hard' ? 5 : 4;
  const wires = Array.from({ length: wireCount }, () => randItem(WIRE_COLORS));
  const correctWireIndex = computeCorrectWireIndex(wires, serial);

  // Module 2: Big Button
  const btnColor = randItem(BTN_COLORS);
  const btnLabel = randItem(BTN_LABELS);
  const stripColor = randItem(['blue', 'yellow', 'red', 'white']);
  const expectedAction = computeButtonAction(btnColor, btnLabel, batteries, indicator);

  // Module 3: Symbol Keypad
  const colIdx = Math.floor(Math.random() * KEYPAD_COLUMNS.length);
  const col = KEYPAD_COLUMNS[colIdx];
  const chosenOrdered = col.filter((_, i) => i >= 0);
  // Pick 4 distinct indices from 0..5, keeping ascending order for solution
  const pickedIndices = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 4).sort((a, b) => a - b);
  const solutionOrder = pickedIndices.map((i) => chosenOrdered[i]);
  const gridSymbols = shuffle(solutionOrder);

  // Module 4: Memory Pad
  const memStages = generateMemoryStages();

  const now = Date.now();
  const duration = Number(timeSeconds) || 180;

  return {
    roundId: `bsq-${now}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'playing', // 'playing' | 'defused' | 'exploded'
    boomReason: null, // 'strikes' | 'time' | null
    difficulty,
    totalSeconds: duration,
    remainingSeconds: duration,
    startedAt: now,
    strikes: 0,
    maxStrikes: 3,
    serial,
    batteries,
    indicator,
    assignments: assignManualChapters(players),
    pingedModule: null,
    pingNonce: 0,
    modules: {
      wires: {
        solved: false,
        wires,
        cut: wires.map(() => false),
        correctIndex: correctWireIndex,
      },
      button: {
        solved: false,
        color: btnColor,
        label: btnLabel,
        stripColor,
        expectedAction,
      },
      keypad: {
        solved: false,
        symbols: gridSymbols,
        solution: solutionOrder,
        pressed: [], // symbol ids pressed correctly so far
      },
      memory: {
        solved: false,
        stage: 0, // 0, 1, 2
        stages: memStages,
        history: [], // [{ pos, label }]
      },
    },
  };
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/* ============================================================================
   COLOR SWATCH HELPERS
   ============================================================================ */
const WIRE_STYLES = {
  red: { bg: '#ef4444', border: '#fca5a5', glow: 'rgba(239,68,68,0.55)' },
  blue: { bg: '#3b82f6', border: '#93c5fd', glow: 'rgba(59,130,246,0.55)' },
  yellow: { bg: '#eab308', border: '#fde047', glow: 'rgba(234,179,8,0.55)' },
  white: { bg: '#f1f5f9', border: '#ffffff', glow: 'rgba(241,245,249,0.5)' },
  black: { bg: '#1e293b', border: '#64748b', glow: 'rgba(100,116,139,0.4)' },
};

const BTN_STYLES = {
  red: { bg: 'linear-gradient(145deg, #f87171, #b91c1c)', text: '#ffffff', shadow: '#7f1d1d' },
  blue: { bg: 'linear-gradient(145deg, #60a5fa, #1d4ed8)', text: '#ffffff', shadow: '#1e3a8a' },
  yellow: { bg: 'linear-gradient(145deg, #fde047, #ca8a04)', text: '#111827', shadow: '#854d0e' },
  white: { bg: 'linear-gradient(145deg, #ffffff, #cbd5e1)', text: '#0f172a', shadow: '#64748b' },
};

const STRIP_COLORS = {
  blue: '#3b82f6',
  yellow: '#facc15',
  red: '#ef4444',
  white: '#f8fafc',
};

/* ============================================================================
   MAIN COMPONENT
   ============================================================================ */
export default function BombSquad({
  role = 'host',
  roomCode = 'TEST',
  players = [],
  me = null,
  settings = {},
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
}) {
  const L = STRINGS[lang === 'fr' ? 'fr' : 'en'];
  const difficulty = settings?.difficulty === 'hard' ? 'hard' : 'normal';
  const timeSeconds = Number(settings?.timeSeconds) || 180;

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [strikeBanner, setStrikeBanner] = useState(null);
  const [holdingButton, setHoldingButton] = useState(false);
  const [stripLit, setStripLit] = useState(false);

  // Player-only local UI state
  const [activeTab, setActiveTab] = useState(null);
  const [peekAll, setPeekAll] = useState(false);
  const [pingFeedback, setPingFeedback] = useState(null);

  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = new BombAudio();

  const gameStateRef = useRef(null);
  gameStateRef.current = gameState;

  const awardedRoundRef = useRef(null);
  const processedInboxRef = useRef(new Set());
  const holdingButtonRef = useRef(false);
  const holdStartRef = useRef(null);
  const holdTimerRef = useRef(null);
  const strikeTimerRef = useRef(null);
  const playersRef = useRef(players);
  playersRef.current = players;

  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const statePath = `lobbies/${cleanRoom}/gameState_bombsquad`;
  const inboxPath = `lobbies/${cleanRoom}/gameInbox_bombsquad`;

  const syncStateToDb = useCallback(
    (nextState) => {
      gameStateRef.current = nextState;
      setGameState(nextState);
      if (role === 'host' && cleanRoom) {
        set(ref(db, statePath), sanitizeForRtdb(nextState)).catch(() => {});
      }
    },
    [role, cleanRoom, statePath]
  );

  const flashStrike = useCallback((msg) => {
    setStrikeBanner(msg);
    if (strikeTimerRef.current) clearTimeout(strikeTimerRef.current);
    strikeTimerRef.current = setTimeout(() => setStrikeBanner(null), 1600);
  }, []);

  // Mute toggle sync
  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  /* --------------------------------------------------------------------------
     HOST INITIALIZATION & PLAY AGAIN
     -------------------------------------------------------------------------- */
  const startNewRound = useCallback(() => {
    const fresh = generateBombState({
      difficulty,
      timeSeconds,
      players: playersRef.current,
    });
    awardedRoundRef.current = null;
    processedInboxRef.current = new Set();
    holdingButtonRef.current = false;
    setStrikeBanner(null);
    setHoldingButton(false);
    setStripLit(false);
    if (cleanRoom) {
      remove(ref(db, inboxPath)).catch(() => {});
    }
    syncStateToDb(fresh);
  }, [difficulty, timeSeconds, cleanRoom, inboxPath, syncStateToDb]);

  // Host mounts: initialize fresh bomb
  useEffect(() => {
    if (role !== 'host') return;
    startNewRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  // If players list changes on host while playing and a player has no assignment, assign them
  useEffect(() => {
    if (role !== 'host' || !gameStateRef.current) return;
    const gs = gameStateRef.current;
    const currentAssignments = gs.assignments || {};
    const missing = (players || []).some((p) => p?.id && !currentAssignments[p.id]);
    if (missing) {
      const next = {
        ...gs,
        assignments: assignManualChapters(players),
      };
      syncStateToDb(next);
    }
  }, [players, role, syncStateToDb]);

  /* --------------------------------------------------------------------------
     HOST COUNTDOWN TIMER LOOP
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (role !== 'host') return;
    const id = setInterval(() => {
      const gs = gameStateRef.current;
      if (!gs || gs.status !== 'playing') return;

      const nextSec = gs.remainingSeconds - 1;
      if (nextSec <= 0) {
        audioRef.current?.boom();
        const exploded = {
          ...gs,
          remainingSeconds: 0,
          status: 'exploded',
          boomReason: 'time',
        };
        syncStateToDb(exploded);
      } else {
        const urgent = nextSec <= 30 || gs.strikes >= 2;
        audioRef.current?.tick(urgent);
        const ticked = {
          ...gs,
          remainingSeconds: nextSec,
        };
        syncStateToDb(ticked);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [role, syncStateToDb]);

  /* --------------------------------------------------------------------------
     HOST INBOX LISTENER (Player pings / remote actions)
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, (snap) => {
      const key = snap.key;
      if (!key || processedInboxRef.current.has(key)) return;
      processedInboxRef.current.add(key);
      const action = snap.val();
      remove(snap.ref).catch(() => {});
      const gs = gameStateRef.current;
      if (!gs || gs.status !== 'playing' || !action) return;
      if (action.type === 'ping' && ALL_CHAPTERS.includes(action.module)) {
        audioRef.current?.click();
        syncStateToDb({
          ...gs,
          pingedModule: action.module,
          pingNonce: (gs.pingNonce || 0) + 1,
        });
      }
    });
    return () => unsub();
  }, [role, cleanRoom, inboxPath, syncStateToDb]);

  /* --------------------------------------------------------------------------
     PLAYER STATE SUBSCRIPTION
     -------------------------------------------------------------------------- */
  useEffect(() => {
    if (role !== 'player' || !cleanRoom) return;
    const unsub = onValue(ref(db, statePath), (snap) => {
      const val = snap.val();
      if (val) setGameState(val);
    });
    return () => unsub();
  }, [role, cleanRoom, statePath]);

  /* --------------------------------------------------------------------------
     HOST: APPLY STRIKE OR MODULE SOLVED CHECK
     -------------------------------------------------------------------------- */
  const applyModuleUpdate = useCallback(
    (updater, strikeMsg = null) => {
      const gs = gameStateRef.current;
      if (!gs || gs.status !== 'playing') return;

      let next = updater(gs);

      if (strikeMsg) {
        const nextStrikes = (next.strikes || 0) + 1;
        next = { ...next, strikes: nextStrikes };
        if (nextStrikes >= (next.maxStrikes || 3)) {
          audioRef.current?.boom();
          next = { ...next, status: 'exploded', boomReason: 'strikes' };
          flashStrike(strikeMsg);
        } else {
          audioRef.current?.strike();
          flashStrike(strikeMsg);
        }
      } else {
        const allSolved = ALL_CHAPTERS.every((k) => next.modules?.[k]?.solved);
        if (allSolved) {
          audioRef.current?.defused();
          next = { ...next, status: 'defused' };
          if (awardedRoundRef.current !== next.roundId) {
            awardedRoundRef.current = next.roundId;
            const entries = (playersRef.current || []).map((p) => ({
              name: p.name,
              color: p.color,
              points: 2,
              win: true,
            }));
            if (entries.length > 0) {
              onAwardPoints?.(entries);
            }
          }
        }
      }

      syncStateToDb(next);
    },
    [syncStateToDb, flashStrike, onAwardPoints]
  );

  /* --------------------------------------------------------------------------
     HOST MODULE HANDLERS
     -------------------------------------------------------------------------- */
  // Module 1: Cut Wire
  const handleCutWire = (wireIdx) => {
    const gs = gameStateRef.current;
    if (!gs || gs.status !== 'playing') return;
    const mod = gs.modules.wires;
    if (mod.solved || mod.cut[wireIdx]) return;

    audioRef.current?.snip();
    const nextCut = [...mod.cut];
    nextCut[wireIdx] = true;

    if (wireIdx === mod.correctIndex) {
      audioRef.current?.solved();
      applyModuleUpdate((s) => ({
        ...s,
        modules: {
          ...s.modules,
          wires: { ...s.modules.wires, cut: nextCut, solved: true },
        },
      }));
    } else {
      applyModuleUpdate(
        (s) => ({
          ...s,
          modules: {
            ...s.modules,
            wires: { ...s.modules.wires, cut: nextCut },
          },
        }),
        L.strikeFlash
      );
    }
  };

  // Module 2: Big Button (PointerDown / PointerUp)
  const handleButtonDown = (e) => {
    e.preventDefault();
    const gs = gameStateRef.current;
    if (!gs || gs.status !== 'playing' || gs.modules.button.solved) return;
    audioRef.current?.click();
    holdingButtonRef.current = true;
    setHoldingButton(true);
    setStripLit(false);
    holdStartRef.current = Date.now();
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    holdTimerRef.current = setTimeout(() => {
      if (holdingButtonRef.current) {
        setStripLit(true);
      }
    }, 380);
  };

  const handleButtonUp = useCallback(() => {
    if (!holdingButtonRef.current) return;
    holdingButtonRef.current = false;
    setHoldingButton(false);
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current);

    const gs = gameStateRef.current;
    const heldMs = Date.now() - (holdStartRef.current || Date.now());
    setStripLit(false);

    if (!gs || gs.status !== 'playing' || gs.modules.button.solved) return;
    const mod = gs.modules.button;

    if (mod.expectedAction === 'tap') {
      if (heldMs < 750) {
        audioRef.current?.solved();
        applyModuleUpdate((s) => ({
          ...s,
          modules: { ...s.modules, button: { ...s.modules.button, solved: true } },
        }));
      } else {
        applyModuleUpdate((s) => s, L.holdTooLong);
      }
    } else {
      // expectedAction === 'hold'
      if (heldMs < 380) {
        applyModuleUpdate((s) => s, L.holdTooFast);
      } else {
        const targetDigit = getStripTargetDigit(mod.stripColor);
        const clockStr = formatClock(gs.remainingSeconds);
        if (clockStr.includes(targetDigit)) {
          audioRef.current?.solved();
          applyModuleUpdate((s) => ({
            ...s,
            modules: { ...s.modules, button: { ...s.modules.button, solved: true } },
          }));
        } else {
          applyModuleUpdate((s) => s, L.wrongDigit);
        }
      }
    }
  }, [applyModuleUpdate, L]);

  const handleButtonUpRef = useRef(handleButtonUp);
  handleButtonUpRef.current = handleButtonUp;

  // Global pointerup so releasing outside button or within <1 frame still triggers release
  useEffect(() => {
    if (role !== 'host') return;
    const onUp = () => {
      if (holdingButtonRef.current) {
        handleButtonUpRef.current();
      }
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [role]);

  // Module 3: Symbol Keypad
  const handleKeypadPress = (symId) => {
    const gs = gameStateRef.current;
    if (!gs || gs.status !== 'playing') return;
    const mod = gs.modules.keypad;
    const pressed = mod.pressed || [];
    if (mod.solved || pressed.includes(symId)) return;

    audioRef.current?.click();
    const expectedNext = mod.solution[pressed.length];
    if (symId === expectedNext) {
      const nextPressed = [...pressed, symId];
      const isDone = nextPressed.length === mod.solution.length;
      if (isDone) audioRef.current?.solved();
      applyModuleUpdate((s) => ({
        ...s,
        modules: {
          ...s.modules,
          keypad: { ...s.modules.keypad, pressed: nextPressed, solved: isDone },
        },
      }));
    } else {
      applyModuleUpdate((s) => s, L.strikeFlash);
    }
  };

  // Module 4: Memory Pad
  const handleMemoryPress = (posIdx) => {
    const gs = gameStateRef.current;
    if (!gs || gs.status !== 'playing') return;
    const mod = gs.modules.memory;
    if (mod.solved) return;

    audioRef.current?.click();
    const stageIdx = mod.stage || 0;
    const stageObj = mod.stages[stageIdx];
    const history = mod.history || [];
    const targetPos = computeMemoryTargetIndex(stageIdx, stageObj, history);

    if (posIdx === targetPos) {
      const nextHistory = [...history, { pos: posIdx, label: stageObj.buttons[posIdx] }];
      const nextStage = stageIdx + 1;
      const isDone = nextStage >= 3;
      if (isDone) audioRef.current?.solved();
      applyModuleUpdate((s) => ({
        ...s,
        modules: {
          ...s.modules,
          memory: {
            ...s.modules.memory,
            stage: isDone ? 2 : nextStage,
            history: nextHistory,
            solved: isDone,
          },
        },
      }));
    } else {
      // Reset memory module back to Stage 1 with fresh shuffles
      const freshStages = generateMemoryStages();
      applyModuleUpdate(
        (s) => ({
          ...s,
          modules: {
            ...s.modules,
            memory: {
              ...s.modules.memory,
              stage: 0,
              stages: freshStages,
              history: [],
            },
          },
        }),
        L.memoryReset
      );
    }
  };

  /* --------------------------------------------------------------------------
     PLAYER: ASSIGNED MANUAL PAGES & PING ACTION
     -------------------------------------------------------------------------- */
  const myAssignedChapters = useMemo(() => {
    if (!gameState) return [];
    const map = gameState.assignments || {};
    if (me?.id && Array.isArray(map[me.id]) && map[me.id].length > 0) {
      return map[me.id];
    }
    // Deterministic fallback if player joined mid-round
    if (players.length <= 1) return [...ALL_CHAPTERS];
    const idx = Math.max(
      0,
      players.findIndex((p) => p.id === me?.id)
    );
    return [ALL_CHAPTERS[idx % ALL_CHAPTERS.length]];
  }, [gameState, me, players]);

  const canPeekAll = (players?.length || 0) < 2;
  const visibleChapters = peekAll && canPeekAll ? ALL_CHAPTERS : myAssignedChapters;

  useEffect(() => {
    if (visibleChapters.length > 0 && (!activeTab || !visibleChapters.includes(activeTab))) {
      setActiveTab(visibleChapters[0]);
    }
  }, [visibleChapters, activeTab]);

  const handlePingModule = (modKey) => {
    if (!cleanRoom) return;
    push(ref(db, inboxPath), sanitizeForRtdb({ type: 'ping', module: modKey, by: me?.name || 'Expert', at: Date.now() })).catch(
      () => {}
    );
    setPingFeedback(modKey);
    setTimeout(() => setPingFeedback(null), 1200);
  };

  const solvedCount = gameState
    ? ALL_CHAPTERS.filter((k) => gameState.modules?.[k]?.solved).length
    : 0;

  /* ==========================================================================
     RENDER: HOST VIEW (PROJECTOR — THE BOMB)
     ========================================================================== */
  if (role === 'host') {
    const gs = gameState;
    if (!gs) {
      return (
        <div className="bsq-root bsq-center">
          <StyleSheet />
          <div className="bsq-loading">{L.waitingHost}</div>
        </div>
      );
    }

    const urgent = gs.status === 'playing' && (gs.remainingSeconds <= 30 || gs.strikes >= 2);
    const modWires = gs.modules.wires;
    const modButton = gs.modules.button;
    const modKeypad = gs.modules.keypad;
    const modMemory = gs.modules.memory;
    const memStage = modMemory.stages[modMemory.stage || 0];

    return (
      <div className={`bsq-root bsq-host ${strikeBanner ? 'bsq-shake' : ''}`}>
        <StyleSheet />

        {/* TOP BAR */}
        <header className="bsq-topbar">
          <div className="bsq-top-left">
            <button className="bsq-btn-ghost bsq-back-btn" onClick={onReturnToLobby}>
              <ArrowLeft size={17} /> {L.backToLobby}
            </button>
            <div className="bsq-brand">
              <Flame size={19} className="bsq-brand-icon" />
              <span>{L.title}</span>
              <span className="bsq-pill">{difficulty === 'hard' ? L.hardMode : L.normalMode}</span>
            </div>
          </div>

          <div className="bsq-top-right">
            <div className="bsq-pill-muted">
              <Users size={15} /> {L.teamCount(players.length)}
            </div>
            <div className="bsq-pill-muted">
              {L.room}: <strong>{cleanRoom}</strong>
            </div>
            <button
              className="bsq-icon-btn"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button className="bsq-btn-ghost" onClick={startNewRound}>
              <RotateCcw size={16} /> {L.playAgain}
            </button>
          </div>
        </header>

        {/* STRIKE FLASH BANNER */}
        {strikeBanner && (
          <div className="bsq-strike-toast">
            <AlertTriangle size={24} /> {strikeBanner}
          </div>
        )}

        {/* MAIN BOMB CHASSIS */}
        <main className="bsq-chassis">
          {/* BOMB HEADER: SERIAL, BATTERIES, INDICATOR, STRIKES, GIANT CLOCK */}
          <section className="bsq-telemetry">
            <div className="bsq-hw-specs">
              <div className="bsq-spec-plate">
                <span className="bsq-spec-label">{L.serial}</span>
                <span className="bsq-serial-val">{gs.serial}</span>
              </div>

              <div className="bsq-spec-plate">
                <span className="bsq-spec-label">{L.batteries}</span>
                <div className="bsq-batteries-row">
                  {Array.from({ length: gs.batteries }).map((_, i) => (
                    <span key={i} className="bsq-battery-cell">
                      <Battery size={22} />
                    </span>
                  ))}
                  <span className="bsq-bat-num">{gs.batteries}× AA</span>
                </div>
              </div>

              <div className="bsq-spec-plate">
                <span className="bsq-spec-label">{L.indicator}</span>
                <div className={`bsq-ind-badge ${gs.indicator.lit ? 'lit' : 'unlit'}`}>
                  <span className="bsq-ind-dot" />
                  <span className="bsq-ind-code">{gs.indicator.label}</span>
                  <span className="bsq-ind-state">{gs.indicator.lit ? L.lit : L.unlit}</span>
                </div>
              </div>
            </div>

            {/* GIANT RED COUNTDOWN CLOCK */}
            <div className={`bsq-clock-box ${urgent ? 'urgent' : ''} ${gs.status === 'defused' ? 'defused' : ''}`}>
              <div className="bsq-clock-digits">{formatClock(gs.remainingSeconds)}</div>
              <div className="bsq-clock-meta">
                <span>
                  {L.modules}: <strong>{solvedCount}/4</strong>
                </span>
                <span className="bsq-strikes-lamps">
                  <span className="bsq-strikes-label">{L.strikes}</span>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`bsq-strike-x ${i < gs.strikes ? 'active' : ''}`}>
                      ✕
                    </span>
                  ))}
                </span>
              </div>
            </div>
          </section>

          {/* 4 BOMB MODULES GRID */}
          <section className="bsq-modules-grid">
            {/* MODULE 1: CUT THE WIRE */}
            <div
              className={`bsq-module ${modWires.solved ? 'solved' : ''} ${
                gs.pingedModule === 'wires' ? 'pinged' : ''
              }`}
              key={`wires-${gs.pingedModule === 'wires' ? gs.pingNonce : 0}`}
            >
              <div className="bsq-mod-head">
                <span className="bsq-mod-title">{L.shortChapters.wires}</span>
                <span className={`bsq-led ${modWires.solved ? 'green' : 'red'}`} />
              </div>

              <div className="bsq-wires-board">
                {modWires.wires.map((color, idx) => {
                  const isCut = modWires.cut[idx];
                  const st = WIRE_STYLES[color];
                  return (
                    <button
                      key={idx}
                      className={`bsq-wire-row ${isCut ? 'cut' : ''}`}
                      disabled={isCut || modWires.solved || gs.status !== 'playing'}
                      onClick={() => handleCutWire(idx)}
                    >
                      <span className="bsq-wire-num">{idx + 1}</span>
                      <span className="bsq-terminal" />
                      {isCut ? (
                        <span className="bsq-wire-snipped">
                          <span className="bsq-wire-stub" style={{ background: st.bg }} />
                          <span className="bsq-cut-gap">✂</span>
                          <span className="bsq-wire-stub" style={{ background: st.bg }} />
                        </span>
                      ) : (
                        <span
                          className="bsq-wire-strand"
                          style={{
                            background: st.bg,
                            borderColor: st.border,
                            boxShadow: `0 0 12px ${st.glow}`,
                          }}
                        />
                      )}
                      <span className="bsq-terminal" />
                      <span className="bsq-wire-cname">{L.colors[color]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MODULE 2: THE BIG BUTTON */}
            <div
              className={`bsq-module ${modButton.solved ? 'solved' : ''} ${
                gs.pingedModule === 'button' ? 'pinged' : ''
              }`}
              key={`button-${gs.pingedModule === 'button' ? gs.pingNonce : 0}`}
            >
              <div className="bsq-mod-head">
                <span className="bsq-mod-title">{L.shortChapters.button}</span>
                <span className={`bsq-led ${modButton.solved ? 'green' : 'red'}`} />
              </div>

              <div className="bsq-button-board">
                <button
                  className={`bsq-big-btn ${holdingButton ? 'pressed' : ''}`}
                  disabled={modButton.solved || gs.status !== 'playing'}
                  onPointerDown={handleButtonDown}
                  onPointerUp={handleButtonUp}
                  onPointerCancel={handleButtonUp}
                  style={{
                    background: BTN_STYLES[modButton.color].bg,
                    color: BTN_STYLES[modButton.color].text,
                    boxShadow: holdingButton
                      ? `0 2px 0 ${BTN_STYLES[modButton.color].shadow}`
                      : `0 10px 0 ${BTN_STYLES[modButton.color].shadow}, 0 16px 32px rgba(0,0,0,0.5)`,
                  }}
                >
                  <span className="bsq-big-btn-text">{L.btnLabels[modButton.label]}</span>
                </button>

                <div className="bsq-strip-col">
                  <div
                    className={`bsq-light-strip ${stripLit ? 'lit' : ''}`}
                    style={
                      stripLit
                        ? {
                            background: STRIP_COLORS[modButton.stripColor],
                            boxShadow: `0 0 26px ${STRIP_COLORS[modButton.stripColor]}`,
                          }
                        : undefined
                    }
                  />
                  <span className="bsq-strip-caption">
                    {stripLit ? L.colors[modButton.stripColor].toUpperCase() : holdingButton ? L.releaseOn : L.holdToLight}
                  </span>
                </div>
              </div>
            </div>

            {/* MODULE 3: SYMBOL KEYPAD */}
            <div
              className={`bsq-module ${modKeypad.solved ? 'solved' : ''} ${
                gs.pingedModule === 'keypad' ? 'pinged' : ''
              }`}
              key={`keypad-${gs.pingedModule === 'keypad' ? gs.pingNonce : 0}`}
            >
              <div className="bsq-mod-head">
                <span className="bsq-mod-title">{L.shortChapters.keypad}</span>
                <span className={`bsq-led ${modKeypad.solved ? 'green' : 'red'}`} />
              </div>

              <div className="bsq-keypad-grid">
                {modKeypad.symbols.map((symId) => {
                  const isPressed = (modKeypad.pressed || []).includes(symId);
                  return (
                    <button
                      key={symId}
                      className={`bsq-key-btn ${isPressed ? 'done' : ''}`}
                      disabled={isPressed || modKeypad.solved || gs.status !== 'playing'}
                      onClick={() => handleKeypadPress(symId)}
                    >
                      <span className={`bsq-key-led ${isPressed ? 'on' : ''}`} />
                      <SymbolIcon id={symId} size={46} />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MODULE 4: MEMORY / CODE PAD */}
            <div
              className={`bsq-module ${modMemory.solved ? 'solved' : ''} ${
                gs.pingedModule === 'memory' ? 'pinged' : ''
              }`}
              key={`memory-${gs.pingedModule === 'memory' ? gs.pingNonce : 0}`}
            >
              <div className="bsq-mod-head">
                <span className="bsq-mod-title">{L.shortChapters.memory}</span>
                <span className={`bsq-led ${modMemory.solved ? 'green' : 'red'}`} />
              </div>

              <div className="bsq-memory-board">
                <div className="bsq-mem-top">
                  <div className="bsq-mem-screen">
                    {modMemory.solved ? 'OK' : memStage.display}
                  </div>
                  <div className="bsq-mem-stages">
                    <span className="bsq-mem-stage-lbl">{L.stage}</span>
                    {[0, 1, 2].map((sIdx) => {
                      const lit = modMemory.solved || sIdx < (modMemory.stage || 0);
                      const current = !modMemory.solved && sIdx === (modMemory.stage || 0);
                      return (
                        <span
                          key={sIdx}
                          className={`bsq-stage-pip ${lit ? 'done' : ''} ${current ? 'curr' : ''}`}
                        >
                          {sIdx + 1}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="bsq-mem-keys">
                  {memStage.buttons.map((num, posIdx) => (
                    <button
                      key={posIdx}
                      className="bsq-mem-btn"
                      disabled={modMemory.solved || gs.status !== 'playing'}
                      onClick={() => handleMemoryPress(posIdx)}
                    >
                      <span className="bsq-mem-pos-tag">
                        {L.pos} {posIdx + 1}
                      </span>
                      <span className="bsq-mem-digit">{num}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* GAME OVER OVERLAY */}
        {gs.status !== 'playing' && (
          <div className={`bsq-overlay ${gs.status}`}>
            <div className="bsq-modal">
              {gs.status === 'defused' ? (
                <>
                  <div className="bsq-modal-icon win">
                    <ShieldCheck size={54} />
                  </div>
                  <h2>{L.victoryTitle}</h2>
                  <p>{L.victorySub}</p>
                  <div className="bsq-reward-badge">{L.teamReward}</div>
                  <div className="bsq-final-stat">
                    {L.timeLeft}: <strong>{formatClock(gs.remainingSeconds)}</strong> • {L.strikes}:{' '}
                    <strong>{gs.strikes}/3</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="bsq-modal-icon lose">
                    <Flame size={54} />
                  </div>
                  <h2>{L.boomTitle}</h2>
                  <p>{gs.boomReason === 'strikes' ? L.boomStrikes : L.boomTime}</p>
                  <div className="bsq-final-stat">
                    {L.modules}: <strong>{solvedCount}/4</strong> • {L.strikes}:{' '}
                    <strong>{gs.strikes}/3</strong>
                  </div>
                </>
              )}

              <div className="bsq-modal-actions">
                <button className="bsq-btn-primary" onClick={startNewRound}>
                  <RotateCcw size={18} /> {L.playAgain}
                </button>
                <button className="bsq-btn-ghost" onClick={onReturnToLobby}>
                  <ArrowLeft size={18} /> {L.backToLobby}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==========================================================================
     RENDER: PLAYER VIEW (PHONE — ASYMMETRIC DEFUSAL MANUAL)
     ========================================================================== */
  const gs = gameState;
  if (!gs) {
    return (
      <div className="bsq-root bsq-phone bsq-center">
        <StyleSheet />
        <div className="bsq-loading">{L.waitingHost}</div>
      </div>
    );
  }

  const urgent = gs.status === 'playing' && (gs.remainingSeconds <= 30 || gs.strikes >= 2);
  const currentChapter = activeTab && visibleChapters.includes(activeTab) ? activeTab : visibleChapters[0];
  const isCurrentSolved = Boolean(gs.modules?.[currentChapter]?.solved);

  return (
    <div className="bsq-root bsq-phone">
      <StyleSheet />

      {/* PHONE STICKY STATUS BAR */}
      <header className="bsq-phone-bar">
        <div className="bsq-phone-id">
          <BookOpen size={16} className="bsq-amber" />
          <span className="bsq-phone-title">{L.manualHeader}</span>
        </div>
        <div className="bsq-phone-stats">
          <span className={`bsq-mini-clock ${urgent ? 'urgent' : ''}`}>
            {formatClock(gs.remainingSeconds)}
          </span>
          <span className="bsq-mini-strikes">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i < gs.strikes ? 'on' : ''}>
                ✕
              </span>
            ))}
          </span>
        </div>
      </header>

      {/* CLASSIFIED RIBBON */}
      <div className="bsq-classified-bar">
        <span>{L.classified}</span>
        {canPeekAll && (
          <button className="bsq-peek-btn" onClick={() => setPeekAll((v) => !v)}>
            <Eye size={13} /> {peekAll ? L.hideAll : L.peekAll}
          </button>
        )}
      </div>

      {/* GAME OVER BANNER ON PHONE */}
      {gs.status !== 'playing' && (
        <div className={`bsq-phone-result ${gs.status}`}>
          {gs.status === 'defused' ? (
            <>
              <ShieldCheck size={28} />
              <div>
                <strong>{L.victoryTitle}</strong>
                <div>{L.teamReward}</div>
              </div>
            </>
          ) : (
            <>
              <Flame size={28} />
              <div>
                <strong>{L.boomTitle}</strong>
                <div>{gs.boomReason === 'strikes' ? L.boomStrikes : L.boomTime}</div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ASSIGNED CHAPTER TABS */}
      <div className="bsq-tabs-row">
        {visibleChapters.map((ch) => {
          const solved = Boolean(gs.modules?.[ch]?.solved);
          return (
            <button
              key={ch}
              className={`bsq-tab ${currentChapter === ch ? 'active' : ''} ${solved ? 'solved' : ''}`}
              onClick={() => setActiveTab(ch)}
            >
              <span>{L.shortChapters[ch]}</span>
              {solved && <CheckCircle2 size={14} />}
            </button>
          );
        })}
      </div>

      {/* MANUAL PAGE CARD */}
      <main className="bsq-manual-card">
        <div className="bsq-manual-head">
          <div>
            <h2>{L.chapters[currentChapter]}</h2>
            <span className={`bsq-status-chip ${isCurrentSolved ? 'solved' : 'active'}`}>
              {isCurrentSolved ? L.solvedTag : L.activeTag}
            </span>
          </div>
          {gs.status === 'playing' && !isCurrentSolved && (
            <button
              className="bsq-ping-btn"
              onClick={() => handlePingModule(currentChapter)}
            >
              <Radio size={14} /> {pingFeedback === currentChapter ? L.pinged : L.pingHost}
            </button>
          )}
        </div>

        {/* CHAPTER 1: WIRES */}
        {currentChapter === 'wires' && (
          <div className="bsq-manual-body">
            <p className="bsq-manual-intro">{L.wiresIntro}</p>
            <div className="bsq-swatch-legend">
              {WIRE_COLORS.map((c) => (
                <span key={c} className="bsq-swatch-pill">
                  <span
                    className="bsq-swatch-dot"
                    style={{ background: WIRE_STYLES[c].bg, borderColor: WIRE_STYLES[c].border }}
                  />
                  {L.colors[c]}
                </span>
              ))}
            </div>

            <div className="bsq-rule-block">
              <h3>{L.wires4Title}</h3>
              <ol className="bsq-rule-list">
                {L.wires4Rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </div>

            <div className="bsq-rule-block">
              <h3>{L.wires5Title}</h3>
              <ol className="bsq-rule-list">
                {L.wires5Rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* CHAPTER 2: BIG BUTTON */}
        {currentChapter === 'button' && (
          <div className="bsq-manual-body">
            <p className="bsq-manual-intro">{L.buttonIntro}</p>

            <div className="bsq-rule-block">
              <ol className="bsq-rule-list">
                {L.buttonRules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </div>

            <div className="bsq-rule-block highlight">
              <h3>
                <Zap size={15} /> {L.buttonHoldTitle}
              </h3>
              <p className="bsq-manual-note">{L.buttonHoldNote}</p>
              <div className="bsq-strip-list">
                {L.stripRules.map((item) => (
                  <div key={item.color} className="bsq-strip-item">
                    <span
                      className="bsq-strip-swatch"
                      style={{ background: STRIP_COLORS[item.color] }}
                    />
                    <span>{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CHAPTER 3: SYMBOL KEYPAD */}
        {currentChapter === 'keypad' && (
          <div className="bsq-manual-body">
            <p className="bsq-manual-intro">{L.keypadIntro}</p>
            <div className="bsq-cols-grid">
              {KEYPAD_COLUMNS.map((col, cIdx) => (
                <div key={cIdx} className="bsq-sym-col">
                  <div className="bsq-sym-col-head">
                    {L.colLabel} {String.fromCharCode(65 + cIdx)}
                  </div>
                  {col.map((symId, sIdx) => (
                    <div key={symId} className="bsq-sym-cell">
                      <span className="bsq-sym-ord">{sIdx + 1}</span>
                      <SymbolIcon id={symId} size={30} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CHAPTER 4: MEMORY PAD */}
        {currentChapter === 'memory' && (
          <div className="bsq-manual-body">
            <p className="bsq-manual-intro">{L.memoryIntro}</p>
            {L.memoryStages.map((st, idx) => (
              <div key={idx} className="bsq-rule-block">
                <h3>{st.title}</h3>
                <ul className="bsq-rule-list bullet">
                  {st.rules.map((r, rIdx) => (
                    <li key={rIdx}>{r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* ============================================================================
   SCOPED STYLES (.bsq-* prefix — zero collisions with party-lobby styles.css)
   ============================================================================ */
function StyleSheet() {
  return (
    <style>{`
      .bsq-root {
        min-height: 100%;
        background: radial-gradient(circle at 18% 0%, #1c192b 0%, #090c14 55%),
          radial-gradient(circle at 85% 100%, #2a1118 0%, #090c14 60%);
        color: #f1f5f9;
        font-family: 'Outfit', system-ui, -apple-system, sans-serif;
        display: flex;
        flex-direction: column;
      }
      .bsq-center {
        align-items: center;
        justify-content: center;
      }
      .bsq-loading {
        font-size: 1.2rem;
        color: #94a3b8;
        letter-spacing: 0.04em;
      }
      .bsq-shake {
        animation: bsqShake 0.42s cubic-bezier(.36,.07,.19,.97) both;
      }
      @keyframes bsqShake {
        10%, 90% { transform: translate3d(-4px, 0, 0); }
        20%, 80% { transform: translate3d(6px, 0, 0); }
        30%, 50%, 70% { transform: translate3d(-8px, 0, 0); }
        40%, 60% { transform: translate3d(8px, 0, 0); }
      }

      /* HOST TOP BAR */
      .bsq-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 20px;
        background: rgba(15, 20, 34, 0.86);
        border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        flex-wrap: wrap;
      }
      .bsq-top-left, .bsq-top-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .bsq-brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: 'Space Grotesk', sans-serif;
        font-weight: 800;
        letter-spacing: 0.06em;
        font-size: 1.05rem;
      }
      .bsq-brand-icon { color: #f97316; }
      .bsq-pill {
        font-size: 0.7rem;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(249, 115, 22, 0.2);
        border: 1px solid rgba(249, 115, 22, 0.45);
        color: #fdba74;
        font-weight: 800;
      }
      .bsq-pill-muted {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.09);
        font-size: 0.84rem;
        color: #cbd5e1;
      }
      .bsq-btn-ghost {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 13px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #f8fafc;
        font-weight: 600;
        font-size: 0.86rem;
        transition: background 0.15s ease;
      }
      .bsq-btn-ghost:hover { background: rgba(255, 255, 255, 0.16); }
      .bsq-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #f8fafc;
      }
      .bsq-btn-primary {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 12px 22px;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, #f97316, #ef4444);
        color: #ffffff;
        font-weight: 800;
        font-size: 1rem;
        box-shadow: 0 8px 24px rgba(239, 68, 68, 0.35);
      }

      /* STRIKE TOAST */
      .bsq-strike-toast {
        position: fixed;
        top: 76px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 60;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 12px 26px;
        border-radius: 14px;
        background: #dc2626;
        border: 2px solid #fca5a5;
        color: #ffffff;
        font-weight: 900;
        font-size: 1.15rem;
        letter-spacing: 0.06em;
        box-shadow: 0 12px 36px rgba(220, 38, 38, 0.65);
      }

      /* BOMB CHASSIS */
      .bsq-chassis {
        flex: 1;
        max-width: 1280px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 20px 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .bsq-telemetry {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 16px;
        align-items: stretch;
        background: linear-gradient(180deg, #1b2234 0%, #121726 100%);
        border: 2px solid #2e3852;
        border-radius: 18px;
        padding: 14px 18px;
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.08), 0 16px 40px rgba(0,0,0,0.45);
      }
      @media (max-width: 860px) {
        .bsq-telemetry { grid-template-columns: 1fr; }
      }

      .bsq-hw-specs {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 600px) {
        .bsq-hw-specs { grid-template-columns: 1fr; }
      }

      .bsq-spec-plate {
        background: #0b0f1a;
        border: 1px solid #2a344d;
        border-radius: 12px;
        padding: 10px 14px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
      }
      .bsq-spec-label {
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: #64748b;
      }
      .bsq-serial-val {
        font-family: 'Space Grotesk', ui-monospace, monospace;
        font-size: 1.55rem;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: #f8fafc;
        background: #172033;
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px dashed #475569;
        width: fit-content;
      }
      .bsq-batteries-row {
        display: flex;
        align-items: center;
        gap: 6px;
        color: #facc15;
      }
      .bsq-battery-cell {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(250, 204, 21, 0.12);
        border: 1px solid rgba(250, 204, 21, 0.35);
        border-radius: 6px;
        padding: 3px 5px;
      }
      .bsq-bat-num {
        font-weight: 800;
        font-size: 1.05rem;
        color: #fef08a;
        margin-left: 4px;
      }
      .bsq-ind-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border-radius: 10px;
        width: fit-content;
        font-weight: 800;
      }
      .bsq-ind-badge.lit {
        background: rgba(34, 197, 94, 0.14);
        border: 1px solid rgba(34, 197, 94, 0.5);
        color: #86efac;
      }
      .bsq-ind-badge.unlit {
        background: rgba(148, 163, 184, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.25);
        color: #94a3b8;
      }
      .bsq-ind-dot {
        width: 11px;
        height: 11px;
        border-radius: 50%;
      }
      .bsq-ind-badge.lit .bsq-ind-dot {
        background: #4ade80;
        box-shadow: 0 0 12px #4ade80;
      }
      .bsq-ind-badge.unlit .bsq-ind-dot {
        background: #334155;
      }
      .bsq-ind-code {
        font-family: 'Space Grotesk', ui-monospace, monospace;
        font-size: 1.2rem;
        letter-spacing: 0.08em;
      }
      .bsq-ind-state {
        font-size: 0.72rem;
        opacity: 0.85;
      }

      /* GIANT RED COUNTDOWN CLOCK */
      .bsq-clock-box {
        background: #07090f;
        border: 2px solid #3f1d24;
        border-radius: 14px;
        padding: 10px 24px;
        min-width: 270px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        box-shadow: inset 0 0 24px rgba(239, 68, 68, 0.16);
      }
      .bsq-clock-box.urgent {
        border-color: #ef4444;
        animation: bsqPulseBorder 0.8s infinite alternate;
      }
      .bsq-clock-box.defused {
        border-color: #22c55e;
        box-shadow: inset 0 0 24px rgba(34, 197, 94, 0.2);
      }
      @keyframes bsqPulseBorder {
        from { box-shadow: inset 0 0 18px rgba(239,68,68,0.2), 0 0 8px rgba(239,68,68,0.3); }
        to { box-shadow: inset 0 0 32px rgba(239,68,68,0.45), 0 0 24px rgba(239,68,68,0.65); }
      }
      .bsq-clock-digits {
        font-family: 'Space Grotesk', ui-monospace, monospace;
        font-size: 3.4rem;
        line-height: 1;
        font-weight: 900;
        letter-spacing: 0.08em;
        color: #ff2e4c;
        text-shadow: 0 0 22px rgba(255, 46, 76, 0.7);
      }
      .bsq-clock-box.defused .bsq-clock-digits {
        color: #4ade80;
        text-shadow: 0 0 20px rgba(74, 222, 128, 0.65);
      }
      .bsq-clock-meta {
        margin-top: 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        width: 100%;
        font-size: 0.8rem;
        color: #94a3b8;
      }
      .bsq-strikes-lamps {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .bsq-strikes-label {
        font-size: 0.7rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        margin-right: 2px;
      }
      .bsq-strike-x {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: #171c2b;
        border: 1px solid #2c344b;
        color: #334155;
        font-weight: 900;
        font-size: 0.85rem;
      }
      .bsq-strike-x.active {
        background: #dc2626;
        border-color: #fca5a5;
        color: #ffffff;
        box-shadow: 0 0 12px rgba(239, 68, 68, 0.75);
      }

      /* 4 MODULES GRID */
      .bsq-modules-grid {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 16px;
      }
      @media (max-width: 820px) {
        .bsq-modules-grid { grid-template-columns: 1fr; }
      }

      .bsq-module {
        background: linear-gradient(180deg, #1b2234 0%, #131929 100%);
        border: 2px solid #2f3a56;
        border-radius: 18px;
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        position: relative;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
        transition: border-color 0.25s ease;
      }
      .bsq-module.solved {
        border-color: #22c55e;
        box-shadow: 0 0 24px rgba(34, 197, 94, 0.16);
      }
      .bsq-module.pinged {
        animation: bsqPingGlow 1.1s ease 2;
      }
      @keyframes bsqPingGlow {
        0%, 100% { box-shadow: 0 0 0 rgba(250, 204, 21, 0); }
        50% { box-shadow: 0 0 0 4px #facc15, 0 0 28px rgba(250, 204, 21, 0.65); }
      }
      .bsq-mod-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding-bottom: 10px;
      }
      .bsq-mod-title {
        font-family: 'Space Grotesk', sans-serif;
        font-weight: 800;
        font-size: 1.05rem;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: #e2e8f0;
      }
      .bsq-led {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 2px solid rgba(0,0,0,0.5);
      }
      .bsq-led.red {
        background: #ef4444;
        box-shadow: 0 0 10px rgba(239, 68, 68, 0.7);
      }
      .bsq-led.green {
        background: #22c55e;
        box-shadow: 0 0 14px rgba(34, 197, 94, 0.9);
      }

      /* MODULE 1: WIRES */
      .bsq-wires-board {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 11px;
      }
      .bsq-wire-row {
        display: flex;
        align-items: center;
        gap: 10px;
        background: #0d1220;
        border: 1px solid #263149;
        border-radius: 12px;
        padding: 10px 14px;
        color: #cbd5e1;
        transition: transform 0.12s ease, border-color 0.15s ease;
      }
      .bsq-wire-row:hover:not(:disabled) {
        transform: scale(1.015);
        border-color: #94a3b8;
      }
      .bsq-wire-row:disabled { cursor: default; }
      .bsq-wire-num {
        font-family: 'Space Grotesk', monospace;
        font-weight: 800;
        font-size: 0.95rem;
        width: 18px;
        color: #94a3b8;
      }
      .bsq-terminal {
        width: 12px;
        height: 12px;
        border-radius: 3px;
        background: #64748b;
        border: 2px solid #cbd5e1;
        flex-shrink: 0;
      }
      .bsq-wire-strand {
        flex: 1;
        height: 13px;
        border-radius: 999px;
        border: 1.5px solid transparent;
      }
      .bsq-wire-snipped {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .bsq-wire-stub {
        flex: 1;
        height: 10px;
        border-radius: 999px;
        opacity: 0.45;
      }
      .bsq-cut-gap {
        font-size: 0.95rem;
        color: #94a3b8;
      }
      .bsq-wire-cname {
        font-size: 0.78rem;
        font-weight: 700;
        width: 56px;
        text-align: right;
        color: #94a3b8;
        text-transform: uppercase;
      }

      /* MODULE 2: BIG BUTTON */
      .bsq-button-board {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: space-around;
        gap: 20px;
        padding: 10px 6px;
      }
      .bsq-big-btn {
        width: 174px;
        height: 174px;
        border-radius: 50%;
        border: 5px solid rgba(255, 255, 255, 0.28);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.08s ease, box-shadow 0.08s ease;
        user-select: none;
        touch-action: none;
      }
      .bsq-big-btn.pressed {
        transform: translateY(7px) scale(0.98);
      }
      .bsq-big-btn:disabled {
        opacity: 0.65;
        cursor: default;
      }
      .bsq-big-btn-text {
        font-family: 'Space Grotesk', sans-serif;
        font-size: 1.45rem;
        font-weight: 900;
        letter-spacing: 0.08em;
      }
      .bsq-strip-col {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .bsq-light-strip {
        width: 34px;
        height: 140px;
        border-radius: 10px;
        background: #0a0f1c;
        border: 2px solid #334155;
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }
      .bsq-strip-caption {
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #94a3b8;
        text-align: center;
        max-width: 90px;
      }

      /* MODULE 3: SYMBOL KEYPAD */
      .bsq-keypad-grid {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 14px;
        padding: 4px;
      }
      .bsq-key-btn {
        position: relative;
        min-height: 98px;
        border-radius: 14px;
        background: linear-gradient(180deg, #e2e8f0 0%, #cbd5e1 100%);
        color: #0f172a;
        border: 3px solid #94a3b8;
        box-shadow: 0 6px 0 #475569;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.08s ease;
      }
      .bsq-key-btn:active:not(:disabled) {
        transform: translateY(4px);
        box-shadow: 0 2px 0 #475569;
      }
      .bsq-key-btn.done {
        background: linear-gradient(180deg, #dcfce7 0%, #86efac 100%);
        border-color: #22c55e;
        box-shadow: 0 3px 0 #15803d;
      }
      .bsq-key-led {
        position: absolute;
        top: 9px;
        left: 50%;
        transform: translateX(-50%);
        width: 28px;
        height: 6px;
        border-radius: 999px;
        background: #475569;
      }
      .bsq-key-led.on {
        background: #16a34a;
        box-shadow: 0 0 10px #22c55e;
      }

      /* MODULE 4: MEMORY PAD */
      .bsq-memory-board {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
      }
      .bsq-mem-top {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .bsq-mem-screen {
        flex: 1;
        height: 92px;
        border-radius: 14px;
        background: #06131a;
        border: 2px solid #0e7490;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: 'Space Grotesk', monospace;
        font-size: 3.4rem;
        font-weight: 900;
        color: #22d3ee;
        text-shadow: 0 0 18px rgba(34, 211, 238, 0.7);
      }
      .bsq-mem-stages {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        background: #0b101d;
        border: 1px solid #263149;
        border-radius: 12px;
        padding: 8px 12px;
      }
      .bsq-mem-stage-lbl {
        font-size: 0.65rem;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: #64748b;
      }
      .bsq-stage-pip {
        width: 24px;
        height: 20px;
        border-radius: 5px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 0.75rem;
        font-weight: 800;
        background: #1e293b;
        color: #64748b;
      }
      .bsq-stage-pip.curr {
        background: #0284c7;
        color: #ffffff;
        box-shadow: 0 0 10px rgba(2, 132, 199, 0.7);
      }
      .bsq-stage-pip.done {
        background: #22c55e;
        color: #052e16;
      }
      .bsq-mem-keys {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
      }
      .bsq-mem-btn {
        background: linear-gradient(180deg, #334155 0%, #1e293b 100%);
        border: 2px solid #475569;
        border-radius: 12px;
        padding: 12px 6px;
        color: #f8fafc;
        box-shadow: 0 5px 0 #0f172a;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        transition: transform 0.08s ease;
      }
      .bsq-mem-btn:hover:not(:disabled) {
        border-color: #38bdf8;
      }
      .bsq-mem-btn:active:not(:disabled) {
        transform: translateY(3px);
        box-shadow: 0 2px 0 #0f172a;
      }
      .bsq-mem-pos-tag {
        font-size: 0.68rem;
        font-weight: 700;
        color: #94a3b8;
        letter-spacing: 0.05em;
      }
      .bsq-mem-digit {
        font-family: 'Space Grotesk', monospace;
        font-size: 1.9rem;
        font-weight: 900;
      }

      /* GAME OVER OVERLAY */
      .bsq-overlay {
        position: fixed;
        inset: 0;
        z-index: 80;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(5, 8, 16, 0.84);
        backdrop-filter: blur(8px);
      }
      .bsq-modal {
        max-width: 480px;
        width: 100%;
        background: #121829;
        border: 2px solid rgba(255, 255, 255, 0.14);
        border-radius: 24px;
        padding: 32px 28px;
        text-align: center;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      }
      .bsq-modal-icon {
        width: 86px;
        height: 86px;
        border-radius: 50%;
        margin: 0 auto 16px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .bsq-modal-icon.win {
        background: rgba(34, 197, 94, 0.16);
        color: #4ade80;
        border: 2px solid rgba(34, 197, 94, 0.5);
      }
      .bsq-modal-icon.lose {
        background: rgba(239, 68, 68, 0.18);
        color: #f87171;
        border: 2px solid rgba(239, 68, 68, 0.55);
      }
      .bsq-modal h2 {
        margin: 0 0 8px;
        font-family: 'Space Grotesk', sans-serif;
        font-size: 2rem;
        font-weight: 900;
      }
      .bsq-modal p {
        margin: 0 0 18px;
        color: #cbd5e1;
        font-size: 1.05rem;
      }
      .bsq-reward-badge {
        display: inline-block;
        padding: 8px 18px;
        border-radius: 999px;
        background: rgba(250, 204, 21, 0.16);
        border: 1px solid rgba(250, 204, 21, 0.45);
        color: #fde047;
        font-weight: 800;
        margin-bottom: 14px;
      }
      .bsq-final-stat {
        color: #94a3b8;
        font-size: 0.95rem;
        margin-bottom: 22px;
      }
      .bsq-modal-actions {
        display: flex;
        justify-content: center;
        gap: 12px;
        flex-wrap: wrap;
      }

      /* ======================================================================
         PHONE MANUAL VIEW
         ====================================================================== */
      .bsq-phone {
        padding-bottom: 28px;
      }
      .bsq-phone-bar {
        position: sticky;
        top: 0;
        z-index: 20;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 14px;
        background: rgba(11, 15, 26, 0.95);
        backdrop-filter: blur(8px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .bsq-phone-id {
        display: inline-flex;
        align-items: center;
        gap: 7px;
      }
      .bsq-amber { color: #f59e0b; }
      .bsq-phone-title {
        font-family: 'Space Grotesk', sans-serif;
        font-weight: 800;
        font-size: 0.92rem;
        letter-spacing: 0.06em;
      }
      .bsq-phone-stats {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .bsq-mini-clock {
        font-family: 'Space Grotesk', monospace;
        font-weight: 900;
        font-size: 1.05rem;
        color: #ff4d6d;
        background: #07090f;
        padding: 3px 9px;
        border-radius: 8px;
        border: 1px solid #3f1d24;
      }
      .bsq-mini-clock.urgent {
        border-color: #ef4444;
        color: #ffffff;
        background: #dc2626;
      }
      .bsq-mini-strikes {
        display: inline-flex;
        gap: 3px;
        font-size: 0.82rem;
        font-weight: 900;
        color: #334155;
      }
      .bsq-mini-strikes .on { color: #ef4444; }

      .bsq-classified-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 14px;
        background: rgba(245, 158, 11, 0.12);
        border-bottom: 1px solid rgba(245, 158, 11, 0.25);
        color: #fcd34d;
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.06em;
      }
      .bsq-peek-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 999px;
        background: rgba(255,255,255,0.12);
        border: 1px solid rgba(255,255,255,0.2);
        color: #ffffff;
        font-size: 0.72rem;
        font-weight: 700;
      }

      .bsq-phone-result {
        margin: 12px 14px 0;
        padding: 14px;
        border-radius: 14px;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .bsq-phone-result.defused {
        background: rgba(34, 197, 94, 0.16);
        border: 1px solid rgba(34, 197, 94, 0.5);
        color: #86efac;
      }
      .bsq-phone-result.exploded {
        background: rgba(239, 68, 68, 0.18);
        border: 1px solid rgba(239, 68, 68, 0.55);
        color: #fca5a5;
      }

      .bsq-tabs-row {
        display: flex;
        gap: 8px;
        padding: 12px 14px 4px;
        overflow-x: auto;
      }
      .bsq-tab {
        flex: 1;
        min-width: fit-content;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 10px 12px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #cbd5e1;
        font-weight: 700;
        font-size: 0.88rem;
      }
      .bsq-tab.active {
        background: #f59e0b;
        border-color: #fbbf24;
        color: #0b0f1a;
      }
      .bsq-tab.solved {
        border-color: rgba(34, 197, 94, 0.55);
        color: #86efac;
      }
      .bsq-tab.active.solved {
        background: #22c55e;
        color: #052e16;
      }

      .bsq-manual-card {
        margin: 10px 14px;
        background: #131929;
        border: 1px solid #2d3854;
        border-radius: 18px;
        padding: 16px;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
      }
      .bsq-manual-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        padding-bottom: 12px;
        margin-bottom: 14px;
      }
      .bsq-manual-head h2 {
        margin: 0 0 6px;
        font-family: 'Space Grotesk', sans-serif;
        font-size: 1.25rem;
        font-weight: 800;
        color: #fef3c7;
      }
      .bsq-status-chip {
        display: inline-block;
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        padding: 3px 9px;
        border-radius: 999px;
      }
      .bsq-status-chip.active {
        background: rgba(239, 68, 68, 0.16);
        color: #fca5a5;
        border: 1px solid rgba(239, 68, 68, 0.4);
      }
      .bsq-status-chip.solved {
        background: rgba(34, 197, 94, 0.16);
        color: #86efac;
        border: 1px solid rgba(34, 197, 94, 0.45);
      }
      .bsq-ping-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 7px 11px;
        border-radius: 10px;
        background: rgba(250, 204, 21, 0.14);
        border: 1px solid rgba(250, 204, 21, 0.4);
        color: #fde047;
        font-weight: 700;
        font-size: 0.78rem;
        white-space: nowrap;
      }

      .bsq-manual-body {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .bsq-manual-intro {
        margin: 0;
        font-size: 0.92rem;
        line-height: 1.45;
        color: #cbd5e1;
      }
      .bsq-swatch-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .bsq-swatch-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #0d1220;
        border: 1px solid #263149;
        font-size: 0.78rem;
        font-weight: 700;
      }
      .bsq-swatch-dot {
        width: 11px;
        height: 11px;
        border-radius: 50%;
        border: 1px solid transparent;
      }

      .bsq-rule-block {
        background: #0d1220;
        border: 1px solid #263149;
        border-radius: 14px;
        padding: 13px 14px;
      }
      .bsq-rule-block.highlight {
        border-color: rgba(245, 158, 11, 0.45);
        background: rgba(245, 158, 11, 0.06);
      }
      .bsq-rule-block h3 {
        margin: 0 0 9px;
        font-family: 'Space Grotesk', sans-serif;
        font-size: 0.88rem;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #fbbf24;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .bsq-rule-list {
        margin: 0;
        padding-left: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 0.92rem;
        line-height: 1.4;
        color: #f1f5f9;
      }
      .bsq-rule-list.bullet {
        list-style-type: disc;
      }
      .bsq-manual-note {
        margin: 0 0 10px;
        font-size: 0.86rem;
        color: #cbd5e1;
        line-height: 1.4;
      }
      .bsq-strip-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .bsq-strip-item {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.9rem;
        font-weight: 600;
      }
      .bsq-strip-swatch {
        width: 20px;
        height: 20px;
        border-radius: 6px;
        flex-shrink: 0;
        border: 1px solid rgba(255,255,255,0.35);
      }

      /* SYMBOL KEYPAD MANUAL COLUMNS */
      .bsq-cols-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 380px) {
        .bsq-cols-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .bsq-sym-cell svg {
          width: 24px;
          height: 24px;
        }
      }
      .bsq-sym-col {
        background: #0d1220;
        border: 1px solid #2b3652;
        border-radius: 12px;
        padding: 8px 4px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .bsq-sym-col-head {
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.06em;
        color: #fbbf24;
        margin-bottom: 2px;
      }
      .bsq-sym-cell {
        position: relative;
        width: 100%;
        padding: 6px 2px;
        border-radius: 8px;
        background: #172036;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #f8fafc;
      }
      .bsq-sym-ord {
        position: absolute;
        top: 2px;
        left: 4px;
        font-size: 0.62rem;
        font-weight: 800;
        color: #64748b;
      }
    `}</style>
  );
}
