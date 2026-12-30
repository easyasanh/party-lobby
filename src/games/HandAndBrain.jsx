import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Brain,
  Hand,
  Crown,
  Trophy,
  Clock,
  Volume2,
  VolumeX,
  RotateCcw,
  Users,
  Shuffle,
  Play,
  Flag,
  Check,
  AlertTriangle,
  Bot,
  RefreshCw,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR, BRITISH ENGLISH, ZERO EM DASHES)
 * ========================================================================== */
const UI = {
  en: {
    title: 'HAND & BRAIN CHESS',
    setupTitle: 'ASSEMBLE BRAINS & HANDS',
    setupSub: 'The Brain calls a piece type on their phone. The Hand must pick and move one of those pieces on the board!',
    modeLabel: 'Game Mode',
    modeTeams: '2v2 Teams',
    modeBot: 'Co-op vs Bot',
    clockLabel: 'Clock',
    clockOff: 'Off',
    botLabel: 'Bot Level',
    botCasual: 'Casual',
    botClub: 'Club',
    botSharp: 'Sharp',
    whiteTeam: 'WHITE TEAM',
    blackTeam: 'BLACK TEAM',
    botTeamName: 'BOARDROOM BOT (BLACK)',
    brainRole: 'Brain',
    handRole: 'Hand',
    bothRole: 'Brain & Hand',
    joinWhiteBrain: 'White Brain',
    joinWhiteHand: 'White Hand',
    joinBlackBrain: 'Black Brain',
    joinBlackHand: 'Black Hand',
    autoAssign: 'Shuffle Teams',
    swapRoles: 'Swap Brains & Hands',
    startMatch: 'Start Match',
    needPlayers: 'Waiting for at least 1 player to start...',
    teamsBtn: 'Teams / Roles',
    newMatch: 'New Match',
    resign: 'Resign',
    offerDraw: 'Agree Draw',
    keepBoardResume: 'Resume Current Board',
    waitingBrain: '{name} ({side} Brain) is choosing a piece type...',
    brainCalledStamp: '{name} CALLED:',
    waitingHand: '{name} ({side} Hand), move any highlighted {piece}!',
    botThinking: 'Boardroom Bot is calculating...',
    youAreBrainPick: 'YOU ARE THE BRAIN - CALL A PIECE!',
    brainPickHint: 'Tap one piece type below. Do not say which square!',
    youCalledWait: 'YOU CALLED: {piece}',
    watchHandSub: 'Keep a poker face while {name} chooses the move!',
    waitPartnerBrain: '{name} (your Brain) is choosing a piece type...',
    yourTurnHand: 'BRAIN CALLED: {piece} - MAKE YOUR MOVE!',
    handTapHint: 'Tap a highlighted {piece}, then tap a target square.',
    opponentTurn: '{side} is playing their turn...',
    promoteTitle: 'PROMOTE PAWN TO:',
    checkAlert: 'CHECK!',
    checkmate: 'CHECKMATE!',
    stalemate: 'STALEMATE - DRAW!',
    timeoutWin: 'TIME OUT!',
    resignWin: 'BY RESIGNATION!',
    drawAgreed: 'DRAW AGREED!',
    drawMaterial: 'DRAW - INSUFFICIENT MATERIAL!',
    drawFifty: 'DRAW - 50-MOVE RULE!',
    whiteWins: 'WHITE TEAM WINS!',
    blackWins: 'BLACK TEAM WINS!',
    botWins: 'BOARDROOM BOT WINS!',
    moveLogTitle: 'MOVE LOG',
    noMovesYet: '1. Waiting for White Brain...',
    legalMovesCount: '{n} legal',
    white: 'White',
    black: 'Black',
    waitingForHost: 'Waiting for host...',
    playAgain: 'Play Again',
    pieces: {
      P: 'Pawn',
      N: 'Knight',
      B: 'Bishop',
      R: 'Rook',
      Q: 'Queen',
      K: 'King',
    },
  },
  fr: {
    title: 'ÉCHECS MAIN & CERVEAU',
    setupTitle: 'FORMEZ LES DUOS MAIN & CERVEAU',
    setupSub: "Le Cerveau annonce un type de pièce sur son téléphone. La Main doit déplacer l'une de ces pièces sur l'échiquier !",
    modeLabel: 'Mode',
    modeTeams: 'Équipes 2v2',
    modeBot: 'Coop vs Bot',
    clockLabel: 'Pendule',
    clockOff: 'Aucun',
    botLabel: 'Niveau Bot',
    botCasual: 'Détente',
    botClub: 'Club',
    botSharp: 'Coriace',
    whiteTeam: 'ÉQUIPE BLANCHE',
    blackTeam: 'ÉQUIPE NOIRE',
    botTeamName: 'AUTOMATE DU SALON (NOIRS)',
    brainRole: 'Cerveau',
    handRole: 'Main',
    bothRole: 'Cerveau & Main',
    joinWhiteBrain: 'Cerveau Blanc',
    joinWhiteHand: 'Main Blanche',
    joinBlackBrain: 'Cerveau Noir',
    joinBlackHand: 'Main Noire',
    autoAssign: 'Mélanger',
    swapRoles: 'Inverser Rôles',
    startMatch: 'Lancer la partie',
    needPlayers: "En attente d'au moins 1 joueur...",
    teamsBtn: 'Équipes / Rôles',
    newMatch: 'Nouvelle partie',
    resign: 'Abandonner',
    offerDraw: 'Nulle',
    keepBoardResume: 'Reprendre la partie',
    waitingBrain: '{name} (Cerveau {side}) choisit une pièce...',
    brainCalledStamp: '{name} ANNONCE :',
    waitingHand: '{name} (Main {side}), joue un(e) {piece} en surbrillance !',
    botThinking: "L'Automate réfléchit...",
    youAreBrainPick: 'TU ES LE CERVEAU - ANNONCE UNE PIÈCE !',
    brainPickHint: "Touche un type de pièce. Interdit d'indiquer la case !",
    youCalledWait: 'TU AS ANNONCÉ : {piece}',
    watchHandSub: 'Garde ton sang-froid pendant que {name} joue !',
    waitPartnerBrain: '{name} (ton Cerveau) choisit un type de pièce...',
    yourTurnHand: 'CERVEAU : {piece} - À TOI DE JOUER !',
    handTapHint: 'Touche un(e) {piece} en surbrillance puis une case cible.',
    opponentTurn: "C'est au tour de l'adversaire ({side})...",
    promoteTitle: 'PROMOUVOIR LE PION EN :',
    checkAlert: 'ÉCHEC !',
    checkmate: 'ÉCHEC ET MAT !',
    stalemate: 'PAT - MATCH NUL !',
    timeoutWin: 'TEMPS ÉCOULÉ !',
    resignWin: 'PAR ABANDON !',
    drawAgreed: 'NULLE CONVENUE !',
    drawMaterial: 'NULLE - MATÉRIEL INSUFFISANT !',
    drawFifty: 'NULLE - RÈGLE DES 50 COUPS !',
    whiteWins: "L'ÉQUIPE BLANCHE GAGNE !",
    blackWins: "L'ÉQUIPE NOIRE GAGNE !",
    botWins: "L'AUTOMATE GAGNE !",
    moveLogTitle: 'HISTORIQUE',
    noMovesYet: '1. En attente du Cerveau Blanc...',
    legalMovesCount: '{n} coup(s)',
    white: 'Blancs',
    black: 'Noirs',
    waitingForHost: "En attente de l'hôte...",
    playAgain: 'Rejouer',
    pieces: {
      P: 'Pion',
      N: 'Cavalier',
      B: 'Fou',
      R: 'Tour',
      Q: 'Dame',
      K: 'Roi',
    },
  },
};

const PIECE_ORDER = ['P', 'N', 'B', 'R', 'Q', 'K'];
const PIECE_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function fmt(str, vars = {}) {
  return String(str || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function sanitizeKey(s) {
  return String(s || '').trim().replace(/[.#$/[\]]/g, '_');
}

/* ============================================================================
 *  CRISP INLINE STAUNTON CHESS PIECE SVGS
 * ========================================================================== */
function ChessPieceSvg({ code, size = 40 }) {
  if (!code) return null;
  const side = code[0]; // 'w' | 'b'
  const type = code[1]; // 'P'|'N'|'B'|'R'|'Q'|'K'
  const fill = side === 'w' ? '#fbf6eb' : '#161918';
  const stroke = side === 'w' ? '#111312' : '#f4ebd9';
  const accent = side === 'w' ? '#111312' : '#e59f3c';

  return (
    <svg width={size} height={size} viewBox="0 0 45 45" style={{ display: 'block', pointerEvents: 'none' }}>
      {type === 'P' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" />
        </g>
      )}
      {type === 'R' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
        </g>
      )}
      {type === 'N' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15.5" cy="15.5" r="1.2" fill={accent} stroke="none" />
        </g>
      )}
      {type === 'B' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.3" />
          <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" stroke={accent} strokeWidth="1.7" />
        </g>
      )}
      {type === 'Q' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="14" cy="9" r="2.2" />
          <circle cx="22.5" cy="8" r="2.2" />
          <circle cx="31" cy="9" r="2.2" />
          <circle cx="39" cy="12" r="2.2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" stroke={accent} strokeWidth="1.5" />
        </g>
      )}
      {type === 'K' && (
        <g fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" stroke={stroke} strokeWidth="2.4" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" stroke={accent} strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

/* ============================================================================
 *  COMPLETE PURE-JS CHESS ENGINE (64-CELL BOARD, 0=a8 .. 63=h1)
 * ========================================================================== */
function createInitialPosition() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const board = Array(64).fill('');
  for (let c = 0; c < 8; c++) {
    board[c] = `b${back[c]}`;
    board[8 + c] = 'bP';
    board[48 + c] = 'wP';
    board[56 + c] = `w${back[c]}`;
  }
  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    ep: -1, // en-passant target square index or -1
    halfMove: 0,
    fullMove: 1,
  };
}

function sqToAlg(sq) {
  return `${FILES[sq % 8]}${8 - Math.floor(sq / 8)}`;
}

function isSquareAttacked(board, sq, bySide) {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // Pawn attacks
  const pawnRow = bySide === 'w' ? r + 1 : r - 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    if (c - 1 >= 0 && board[pawnRow * 8 + (c - 1)] === `${bySide}P`) return true;
    if (c + 1 < 8 && board[pawnRow * 8 + (c + 1)] === `${bySide}P`) return true;
  }

  // Knights
  const kJumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kJumps) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === `${bySide}N`) return true;
  }

  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === `${bySide}K`) return true;
    }
  }

  // Orthogonal sliders (Rook / Queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p[0] === bySide && (p[1] === 'R' || p[1] === 'Q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Diagonal sliders (Bishop / Queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p[0] === bySide && (p[1] === 'B' || p[1] === 'Q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function findKing(board, side) {
  return board.indexOf(`${side}K`);
}

function inCheck(board, side) {
  const kSq = findKing(board, side);
  if (kSq < 0) return false;
  return isSquareAttacked(board, kSq, side === 'w' ? 'b' : 'w');
}

function applyRawMove(pos, move) {
  const board = pos.board.slice();
  const piece = board[move.from];
  const side = piece[0];
  const type = piece[1];
  const opp = side === 'w' ? 'b' : 'w';
  let captured = board[move.to] || '';

  board[move.from] = '';
  if (move.epCapture) {
    const capSq = side === 'w' ? move.to + 8 : move.to - 8;
    captured = board[capSq];
    board[capSq] = '';
  }

  if (move.castle === 'K') {
    const rookFrom = side === 'w' ? 63 : 7;
    const rookTo = side === 'w' ? 61 : 5;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = '';
  } else if (move.castle === 'Q') {
    const rookFrom = side === 'w' ? 56 : 0;
    const rookTo = side === 'w' ? 59 : 3;
    board[rookTo] = board[rookFrom];
    board[rookFrom] = '';
  }

  board[move.to] = move.promo ? `${side}${move.promo}` : piece;

  const castling = { ...pos.castling };
  if (piece === 'wK') { castling.wK = false; castling.wQ = false; }
  if (piece === 'bK') { castling.bK = false; castling.bQ = false; }
  if (move.from === 56 || move.to === 56) castling.wQ = false;
  if (move.from === 63 || move.to === 63) castling.wK = false;
  if (move.from === 0 || move.to === 0) castling.bQ = false;
  if (move.from === 7 || move.to === 7) castling.bK = false;

  let ep = -1;
  if (type === 'P' && Math.abs(move.to - move.from) === 16) {
    ep = (move.from + move.to) / 2;
  }

  const halfMove = type === 'P' || captured ? 0 : (pos.halfMove || 0) + 1;
  const fullMove = side === 'b' ? (pos.fullMove || 1) + 1 : (pos.fullMove || 1);

  return {
    board,
    turn: opp,
    castling,
    ep,
    halfMove,
    fullMove,
    captured,
  };
}

function generateLegalMoves(pos) {
  const { board, turn, castling, ep } = pos;
  const opp = turn === 'w' ? 'b' : 'w';
  const pseudo = [];

  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || p[0] !== turn) continue;
    const type = p[1];
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (type === 'P') {
      const dir = turn === 'w' ? -1 : 1;
      const startRank = turn === 'w' ? 6 : 1;
      const promoRank = turn === 'w' ? 0 : 7;
      const nr = r + dir;

      if (nr >= 0 && nr < 8) {
        const oneSq = nr * 8 + c;
        if (!board[oneSq]) {
          if (nr === promoRank) {
            for (const pr of ['Q', 'R', 'B', 'N']) pseudo.push({ from: sq, to: oneSq, piece: 'P', promo: pr });
          } else {
            pseudo.push({ from: sq, to: oneSq, piece: 'P' });
            if (r === startRank) {
              const twoSq = (r + dir * 2) * 8 + c;
              if (!board[twoSq]) pseudo.push({ from: sq, to: twoSq, piece: 'P' });
            }
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc >= 8) continue;
          const tSq = nr * 8 + nc;
          const target = board[tSq];
          if (target && target[0] === opp) {
            if (nr === promoRank) {
              for (const pr of ['Q', 'R', 'B', 'N']) pseudo.push({ from: sq, to: tSq, piece: 'P', promo: pr });
            } else {
              pseudo.push({ from: sq, to: tSq, piece: 'P' });
            }
          } else if (tSq === ep && ep >= 0) {
            pseudo.push({ from: sq, to: tSq, piece: 'P', epCapture: true });
          }
        }
      }
    } else if (type === 'N') {
      const jumps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of jumps) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const t = board[nr * 8 + nc];
        if (!t || t[0] === opp) pseudo.push({ from: sq, to: nr * 8 + nc, piece: 'N' });
      }
    } else if (type === 'K') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const t = board[nr * 8 + nc];
          if (!t || t[0] === opp) pseudo.push({ from: sq, to: nr * 8 + nc, piece: 'K' });
        }
      }
      // Castling
      if (turn === 'w' && sq === 60 && !inCheck(board, 'w')) {
        if (castling?.wK && !board[61] && !board[62] && board[63] === 'wR') {
          if (!isSquareAttacked(board, 61, 'b') && !isSquareAttacked(board, 62, 'b')) {
            pseudo.push({ from: 60, to: 62, piece: 'K', castle: 'K' });
          }
        }
        if (castling?.wQ && !board[59] && !board[58] && !board[57] && board[56] === 'wR') {
          if (!isSquareAttacked(board, 59, 'b') && !isSquareAttacked(board, 58, 'b')) {
            pseudo.push({ from: 60, to: 58, piece: 'K', castle: 'Q' });
          }
        }
      } else if (turn === 'b' && sq === 4 && !inCheck(board, 'b')) {
        if (castling?.bK && !board[5] && !board[6] && board[7] === 'bR') {
          if (!isSquareAttacked(board, 5, 'w') && !isSquareAttacked(board, 6, 'w')) {
            pseudo.push({ from: 4, to: 6, piece: 'K', castle: 'K' });
          }
        }
        if (castling?.bQ && !board[3] && !board[2] && !board[1] && board[0] === 'bR') {
          if (!isSquareAttacked(board, 3, 'w') && !isSquareAttacked(board, 2, 'w')) {
            pseudo.push({ from: 4, to: 2, piece: 'K', castle: 'Q' });
          }
        }
      }
    } else {
      const dirs =
        type === 'R'
          ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
          : type === 'B'
          ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
          : [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const tSq = nr * 8 + nc;
          const t = board[tSq];
          if (!t) {
            pseudo.push({ from: sq, to: tSq, piece: type });
          } else {
            if (t[0] === opp) pseudo.push({ from: sq, to: tSq, piece: type });
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    }
  }

  return pseudo.filter((m) => {
    const after = applyRawMove(pos, m);
    return !inCheck(after.board, turn);
  });
}

function isInsufficientMaterial(board) {
  const pieces = board.filter(Boolean);
  if (pieces.length === 2) return true; // K vs K
  if (pieces.length === 3) {
    return pieces.some((p) => p[1] === 'B' || p[1] === 'N');
  }
  return false;
}

function formatSan(pos, move, allLegal, nextPos, nextLegal) {
  if (move.castle === 'K') return 'O-O';
  if (move.castle === 'Q') return 'O-O-O';
  const piece = move.piece;
  const isCap = Boolean(pos.board[move.to]) || Boolean(move.epCapture);
  let san = '';
  if (piece === 'P') {
    if (isCap) san += FILES[move.from % 8];
  } else {
    san += piece;
    const ambig = allLegal.filter(
      (m) => m !== move && m.piece === piece && m.to === move.to && (!m.promo || m.promo === move.promo)
    );
    if (ambig.length > 0) {
      const sameFile = ambig.some((m) => m.from % 8 === move.from % 8);
      const sameRank = ambig.some((m) => Math.floor(m.from / 8) === Math.floor(move.from / 8));
      if (!sameFile) san += FILES[move.from % 8];
      else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
      else san += sqToAlg(move.from);
    }
  }
  if (isCap) san += 'x';
  san += sqToAlg(move.to);
  if (move.promo) san += `=${move.promo}`;
  const oppCheck = inCheck(nextPos.board, nextPos.turn);
  if (oppCheck) {
    san += nextLegal.length === 0 ? '#' : '+';
  }
  return san;
}

/* ============================================================================
 *  BUILT-IN CHESS BOT (ALPHA-BETA + PIECE-SQUARE TABLES)
 * ========================================================================== */
const PST_CENTER = [
  0,  0,  0,  0,  0,  0,  0,  0,
  5, 10, 10, 10, 10, 10, 10,  5,
  5, 10, 20, 25, 25, 20, 10,  5,
  5, 15, 25, 35, 35, 25, 15,  5,
  5, 15, 25, 35, 35, 25, 15,  5,
  5, 10, 20, 25, 25, 20, 10,  5,
  5, 10, 10, 10, 10, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];

function evaluateBoard(board) {
  let score = 0; // positive = Black advantage (Bot plays Black)
  const vals = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const side = p[0];
    const type = p[1];
    let v = vals[type] || 0;
    if (type !== 'K') v += PST_CENTER[i] * (type === 'N' || type === 'P' ? 1 : 0.4);
    if (type === 'P') {
      const adv = side === 'b' ? Math.floor(i / 8) : 7 - Math.floor(i / 8);
      v += adv * 8;
    }
    score += side === 'b' ? v : -v;
  }
  return score;
}

function chooseBotMove(pos, difficulty = 'club') {
  const legal = generateLegalMoves(pos);
  if (legal.length === 0) return null;

  if (difficulty === 'casual') {
    const scored = legal.map((m) => {
      const next = applyRawMove(pos, m);
      return { m, s: evaluateBoard(next.board) + (Math.random() * 95 - 47) };
    });
    scored.sort((a, b) => b.s - a.s);
    return scored[0].m;
  }

  const maxDepth = difficulty === 'sharp' ? 3 : 2;

  function search(curPos, depth, alpha, beta, maximizing) {
    const moves = generateLegalMoves(curPos);
    if (moves.length === 0) {
      if (inCheck(curPos.board, curPos.turn)) {
        return maximizing ? -90000 - depth * 100 : 90000 + depth * 100;
      }
      return 0;
    }
    if (depth === 0) return evaluateBoard(curPos.board);

    // Order captures first for fast alpha-beta pruning
    moves.sort((a, b) => {
      const ca = curPos.board[a.to] ? PIECE_VALUES[curPos.board[a.to][1]] || 1 : 0;
      const cb = curPos.board[b.to] ? PIECE_VALUES[curPos.board[b.to][1]] || 1 : 0;
      return cb - ca;
    });

    if (maximizing) {
      let best = -Infinity;
      for (const mv of moves) {
        const val = search(applyRawMove(curPos, mv), depth - 1, alpha, beta, false);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) break;
      }
      return best;
    } else {
      let best = Infinity;
      for (const mv of moves) {
        const val = search(applyRawMove(curPos, mv), depth - 1, alpha, beta, true);
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) break;
      }
      return best;
    }
  }

  let bestMove = legal[0];
  let bestVal = -Infinity;
  for (const mv of legal) {
    const val = search(applyRawMove(pos, mv), maxDepth - 1, -Infinity, Infinity, false) + Math.random() * 4;
    if (val > bestVal) {
      bestVal = val;
      bestMove = mv;
    }
  }
  return bestMove;
}

/* ============================================================================
 *  WEB AUDIO SYNTHESIZER
 * ========================================================================== */
function useChessSfx() {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef(null);

  const getCtx = useCallback(() => {
    if (muted) return null;
    try {
      const AC = null; // sound effects disabled
      if (!AC) return null;
      if (!ctxRef.current) ctxRef.current = new AC();
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume().catch(() => {});
      return ctxRef.current;
    } catch {
      return null;
    }
  }, [muted]);

  const playTone = useCallback(
    (type) => {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (type === 'call') {
        [523.25, 659.25].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, now + i * 0.07);
          g.gain.setValueAtTime(0.11, now + i * 0.07);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.16);
          o.connect(g); g.connect(ctx.destination);
          o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.17);
        });
      } else if (type === 'move' || type === 'capture') {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type === 'capture' ? 'sawtooth' : 'sine';
        o.frequency.setValueAtTime(type === 'capture' ? 210 : 320, now);
        o.frequency.exponentialRampToValueAtTime(110, now + 0.09);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.11);
      } else if (type === 'check') {
        [880, 698.46].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'square';
          o.frequency.setValueAtTime(f, now + i * 0.09);
          g.gain.setValueAtTime(0.07, now + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.15);
          o.connect(g); g.connect(ctx.destination);
          o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.16);
        });
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(f, now + i * 0.09);
          g.gain.setValueAtTime(0.12, now + i * 0.09);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
          o.connect(g); g.connect(ctx.destination);
          o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.32);
        });
      }
    },
    [getCtx]
  );

  return { muted, setMuted, playTone };
}

/* ============================================================================
 *  SCOPED STYLES (Boardroom Classic Pine & Ochre, Zero-Scroll 14" Fit)
 * ========================================================================== */
const STYLES = `
.hb-root {
  min-height: 100%;
  width: 100%;
  background-color: #14453a;
  background-image: radial-gradient(rgba(17, 19, 18, 0.22) 1.1px, transparent 1.1px);
  background-size: 9px 9px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.hb-root * { box-sizing: border-box; }
.hb-host {
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  padding: 8px 14px 10px;
  gap: 8px;
}
.hb-phone {
  max-width: 500px;
  margin: 0 auto;
  padding: 10px 12px 22px;
  gap: 10px;
}
.hb-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: #0d3129;
  border: 2.5px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  border-radius: 4px;
  padding: 6px 12px;
  flex-shrink: 0;
}
.hb-strip-left, .hb-strip-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hb-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  font-size: 0.78rem;
  font-weight: 800;
}
.hb-pill-ochre { background: #e59f3c; color: #111312; }
.hb-pill-mint { background: #2ec4b6; color: #111312; }
.hb-pill-crimson { background: #d64545; color: #f4ebd9; }
.hb-pill-dark { background: #111312; color: #f4ebd9; }

.hb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 4px;
  border: 2.5px solid #111312;
  background: #e59f3c;
  color: #111312;
  font-weight: 900;
  font-size: 0.88rem;
  cursor: pointer;
  box-shadow: 3px 3px 0 #111312;
}
.hb-btn:active:not(:disabled) { transform: translate(1px, 1px); box-shadow: 2px 2px 0 #111312; }
.hb-btn:disabled { opacity: 0.45; cursor: not-allowed; }
.hb-btn-cream { background: #f4ebd9; color: #111312; }
.hb-btn-mint { background: #2ec4b6; color: #111312; }
.hb-btn-crimson { background: #d64545; color: #f4ebd9; }
.hb-btn-sm { padding: 5px 10px; font-size: 0.78rem; box-shadow: 2px 2px 0 #111312; }

.hb-card {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 12px 14px;
}
.hb-card-dark {
  background: #0d3129;
  color: #f4ebd9;
  border: 2.5px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 11px 13px;
}

/* Host 2-Column Playing Stage (fits 722px cleanly) */
.hb-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 370px;
  gap: 14px;
  align-items: center;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
}
.hb-board-col {
  height: 100%;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}
.hb-board-frame {
  background: #111312;
  padding: 8px;
  border-radius: 4px;
  box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.45);
  width: min(610px, calc(100vh - 124px));
  height: min(610px, calc(100vh - 124px));
  max-width: 100%;
  aspect-ratio: 1 / 1;
  display: flex;
}
.hb-phone-board-frame {
  background: #111312;
  padding: 5px;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  width: 100%;
  max-width: 366px;
  margin: 0 auto;
  aspect-ratio: 1 / 1;
  display: flex;
}
.hb-grid {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  grid-template-rows: repeat(8, 1fr);
  border: 2px solid #111312;
}
.hb-sq {
  position: relative;
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
}
.hb-sq-light { background: #f4ebd9; }
.hb-sq-dark { background: #236354; }
.hb-sq-last-light { background: #f2cf88; }
.hb-sq-last-dark { background: #6b8744; }
.hb-sq-selected { background: #e59f3c !important; }
.hb-sq-check { background: #d64545 !important; }
.hb-sq-callable::after {
  content: '';
  position: absolute;
  inset: 3px;
  border: 3px solid #2ec4b6;
  border-radius: 3px;
  pointer-events: none;
}
.hb-target-dot {
  position: absolute;
  width: 28%;
  height: 28%;
  border-radius: 50%;
  background: rgba(17, 19, 18, 0.45);
  border: 2px solid #2ec4b6;
  pointer-events: none;
}
.hb-target-ring {
  position: absolute;
  inset: 3px;
  border-radius: 50%;
  border: 3.5px solid #d64545;
  pointer-events: none;
}
.hb-coord-rank {
  position: absolute;
  top: 2px;
  left: 3px;
  font-size: 0.62rem;
  font-weight: 900;
  opacity: 0.72;
  pointer-events: none;
}
.hb-coord-file {
  position: absolute;
  bottom: 1px;
  right: 3px;
  font-size: 0.62rem;
  font-weight: 900;
  opacity: 0.72;
  pointer-events: none;
}
.hb-sq-light .hb-coord-rank, .hb-sq-light .hb-coord-file { color: #14453a; }
.hb-sq-dark .hb-coord-rank, .hb-sq-dark .hb-coord-file { color: #f4ebd9; }

.hb-side-col {
  height: 100%;
  max-height: 610px;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.hb-call-stamp {
  background: #e59f3c;
  color: #111312;
  border: 3px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 10px 12px;
  transform: rotate(-0.6deg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.hb-team-box {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  border-radius: 4px;
  padding: 8px 11px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.hb-team-box.active-turn { outline: 3px solid #e59f3c; }
.hb-clock {
  font-family: 'Space Grotesk', monospace;
  font-weight: 700;
  font-size: 1.05rem;
  padding: 2px 8px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
}
.hb-log-box {
  flex: 1;
  min-height: 0;
  background: #0d3129;
  border: 2.5px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  border-radius: 4px;
  padding: 8px 11px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hb-log-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-family: 'Space Grotesk', monospace;
  font-size: 0.8rem;
}
.hb-piece-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.hb-piece-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 6px;
  border-radius: 4px;
  border: 2.5px solid #111312;
  background: #f4ebd9;
  color: #111312;
  box-shadow: 3px 3px 0 #111312;
  cursor: pointer;
  font-weight: 900;
  font-size: 0.82rem;
}
.hb-piece-btn:disabled { opacity: 0.35; cursor: not-allowed; box-shadow: none; }
.hb-setup-wrap {
  flex: 1;
  min-height: 0;
  max-width: 1080px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}
.hb-teams-setup-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
@media (max-width: 720px) { .hb-teams-setup-grid { grid-template-columns: 1fr; } }
.hb-reactions-row { display: flex; justify-content: center; width: 100%; margin-top: 8px; }
`;

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function HandAndBrain({
  role,
  roomCode,
  players = [],
  me,
  settings = {},
  lang = 'en',
  onAwardPoints,
  renderReactions,
}) {
  const isHost = role === 'host';
  const myId = sanitizeKey(me?.id || me?.name || '');
  const cleanRoom = useMemo(() => sanitizeKey(roomCode || 'ROOM').toUpperCase(), [roomCode]);
  const L = UI[lang] || UI.en;

  const activePlayers = useMemo(() => {
    const seen = new Set();
    return (Array.isArray(players) ? players : [])
      .filter((p) => p && (p.id || p.name))
      .map((p) => ({
        id: sanitizeKey(p.id || p.name),
        name: String(p.name || p.id || 'Player').trim(),
        color: p.color || '#e59f3c',
        connected: p.connected !== false,
      }))
      .filter((p) => {
        if (seen.has(p.id)) return false;
        seen.add(p.id);
        return true;
      });
  }, [players]);

  const { muted, setMuted, playTone } = useChessSfx();
  const [gameState, setGameState] = useState(null);
  const [selectedSq, setSelectedSq] = useState(-1);
  const [pendingPromo, setPendingPromo] = useState(null); // { from, to }
  const [nowMs, setNowMs] = useState(() => Date.now());

  const gameStateRef = useRef(null);
  const activePlayersRef = useRef(activePlayers);
  const currentGameIdRef = useRef('');
  const awardedGameIdRef = useRef('');
  const initDoneRef = useRef(false);
  const processedInboxRef = useRef(new Set());
  const lastSoundKeyRef = useRef('');

  useEffect(() => { activePlayersRef.current = activePlayers; }, [activePlayers]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  const statePath = `lobbies/${cleanRoom}/games/handandbrain/state`;
  const inboxPath = `lobbies/${cleanRoom}/games/handandbrain/inbox`;

  const writeState = useCallback(
    async (next) => {
      gameStateRef.current = next;
      setGameState(next);
      if (isHost && cleanRoom) {
        await set(ref(db, statePath), sanitizeForRtdb(next)).catch(() => {});
      }
    },
    [isHost, cleanRoom, statePath]
  );

  // Subscribe to Firebase state
  useEffect(() => {
    if (!cleanRoom) return undefined;
    return onValue(ref(db, statePath), (snap) => {
      const val = snap.val();
      if (val) {
        gameStateRef.current = val;
        setGameState(val);
      }
    });
  }, [cleanRoom, statePath]);

  // 500ms ticker for chess clocks
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Build balanced default assignments
  const buildAutoAssignments = useCallback((roster, mode) => {
    const map = {};
    if (mode === 'coop_ai') {
      roster.forEach((p, idx) => {
        map[p.id] = { team: 'w', role: idx === 0 ? 'brain' : 'hand', name: p.name, color: p.color };
      });
      return map;
    }
    roster.forEach((p, idx) => {
      const team = idx % 2 === 0 ? 'w' : 'b';
      const slot = Math.floor(idx / 2);
      map[p.id] = { team, role: slot === 0 ? 'brain' : 'hand', name: p.name, color: p.color };
    });
    return map;
  }, []);

  // Host initializes TEAM_SETUP on mount
  const initSetup = useCallback(
    async (keepExistingBoard = false) => {
      if (!isHost || !cleanRoom) return;
      const cur = gameStateRef.current;
      const mode = settings?.mode || (activePlayersRef.current.length <= 3 ? 'coop_ai' : 'teams');
      const clockMin = Number(settings?.clockMinutes) || 0;
      const botDifficulty = settings?.botDifficulty || 'club';
      const gid = keepExistingBoard && cur?.gameId ? cur.gameId : `hb_${Date.now()}`;
      currentGameIdRef.current = gid;
      processedInboxRef.current = new Set();
      await remove(ref(db, inboxPath)).catch(() => {});

      const assignments =
        keepExistingBoard && cur?.assignments
          ? cur.assignments
          : buildAutoAssignments(activePlayersRef.current, mode);

      const pos = keepExistingBoard && cur?.pos ? cur.pos : createInitialPosition();
      await writeState({
        gameId: gid,
        phase: 'TEAM_SETUP',
        hasStartedMatch: Boolean(keepExistingBoard && cur?.hasStartedMatch),
        mode,
        clockMinutes: clockMin,
        botDifficulty,
        assignments,
        pos,
        subPhase: keepExistingBoard && cur?.subPhase ? cur.subPhase : 'BRAIN_PICK',
        calledPiece: keepExistingBoard ? cur?.calledPiece || '' : '',
        calledBy: keepExistingBoard ? cur?.calledBy || '' : '',
        lastMove: keepExistingBoard ? cur?.lastMove || null : null,
        history: keepExistingBoard && Array.isArray(cur?.history) ? cur.history : [],
        clocks:
          keepExistingBoard && cur?.clocks
            ? cur.clocks
            : { wMs: clockMin * 60000, bMs: clockMin * 60000, lastTickAt: 0 },
        result: null,
      });
    },
    [isHost, cleanRoom, settings, inboxPath, buildAutoAssignments, writeState]
  );

  useEffect(() => {
    if (!isHost || !cleanRoom || initDoneRef.current) return;
    initDoneRef.current = true;
    initSetup(false);
  }, [isHost, cleanRoom, initSetup]);

  // Sync newly joined players into TEAM_SETUP automatically
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'TEAM_SETUP') return;
    const curAssign = { ...(gameState.assignments || {}) };
    let changed = false;
    activePlayers.forEach((p, idx) => {
      if (!curAssign[p.id]) {
        const team = gameState.mode === 'coop_ai' ? 'w' : idx % 2 === 0 ? 'w' : 'b';
        const teamMembers = Object.values(curAssign).filter((a) => a.team === team);
        const hasBrain = teamMembers.some((a) => a.role === 'brain');
        curAssign[p.id] = { team, role: hasBrain ? 'hand' : 'brain', name: p.name, color: p.color };
        changed = true;
      }
    });
    if (changed) {
      writeState({ ...gameState, assignments: curAssign });
    }
  }, [isHost, activePlayers, gameState, writeState]);

  // Clear selection when turn or subPhase changes
  useEffect(() => {
    setSelectedSq(-1);
    setPendingPromo(null);
  }, [gameState?.pos?.turn, gameState?.subPhase, gameState?.calledPiece]);

  // Play SFX on state transitions
  useEffect(() => {
    if (!gameState) return;
    const key = `${gameState.phase}_${gameState.pos?.turn}_${gameState.subPhase}_${gameState.history?.length || 0}`;
    if (lastSoundKeyRef.current && lastSoundKeyRef.current !== key) {
      if (gameState.phase === 'GAME_OVER') playTone('win');
      else if (gameState.subPhase === 'HAND_MOVE' && gameState.calledPiece) playTone('call');
      else if (gameState.pos && inCheck(gameState.pos.board, gameState.pos.turn)) playTone('check');
      else playTone(gameState.lastMove?.captured ? 'capture' : 'move');
    }
    lastSoundKeyRef.current = key;
  }, [gameState, playTone]);

  // Award trophies strictly once per completed gameId (host only)
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'GAME_OVER' || !gameState.result) return;
    const gid = gameState.gameId;
    if (!gid || gid !== currentGameIdRef.current || awardedGameIdRef.current === gid) return;
    awardedGameIdRef.current = gid;

    const winnerSide = gameState.result.winner; // 'w' | 'b' | 'draw'
    const assign = gameState.assignments || {};
    const entries = activePlayersRef.current
      .filter((p) => assign[p.id])
      .map((p) => {
        const pTeam = assign[p.id].team;
        const isWin = winnerSide !== 'draw' && pTeam === winnerSide;
        const pts = winnerSide === 'draw' ? 1 : isWin ? 3 : 0;
        return { name: p.name, color: p.color, points: pts, win: isWin };
      })
      .filter((e) => e.points > 0);

    if (entries.length > 0 && typeof onAwardPoints === 'function') {
      onAwardPoints(entries);
    }
  }, [isHost, gameState, onAwardPoints]);

  /* --------------------------------------------------------------------------
   *  LEGAL MOVES & TEAM HELPERS
   * ------------------------------------------------------------------------ */
  const legalMoves = useMemo(() => {
    if (!gameState?.pos) return [];
    return generateLegalMoves(gameState.pos);
  }, [gameState?.pos]);

  const legalCountByPiece = useMemo(() => {
    const counts = { P: 0, N: 0, B: 0, R: 0, Q: 0, K: 0 };
    legalMoves.forEach((m) => {
      counts[m.piece] = (counts[m.piece] || 0) + 1;
    });
    return counts;
  }, [legalMoves]);

  const getTeamRoster = useCallback(
    (side) => {
      const assign = gameState?.assignments || {};
      const list = Object.entries(assign)
        .filter(([, a]) => a && a.team === side)
        .map(([id, a]) => ({ id, ...a }));
      const brains = list.filter((x) => x.role === 'brain');
      const hands = list.filter((x) => x.role === 'hand');
      return {
        all: list,
        brain: brains[0] || list[0] || null,
        hand: hands[0] || list[0] || null,
        hands: hands.length > 0 ? hands : list,
      };
    },
    [gameState?.assignments]
  );

  /* --------------------------------------------------------------------------
   *  HOST: APPLY BRAIN CALL & HAND MOVE
   * ------------------------------------------------------------------------ */
  const executeMoveOnHost = useCallback(
    async (rawMove) => {
      const st = gameStateRef.current;
      if (!isHost || !st || st.phase !== 'PLAYING') return;
      const curLegal = generateLegalMoves(st.pos);
      const matched = curLegal.find(
        (m) =>
          m.from === rawMove.from &&
          m.to === rawMove.to &&
          (!m.promo || m.promo === (rawMove.promo || 'Q'))
      );
      if (!matched) return;
      if (st.calledPiece && matched.piece !== st.calledPiece && !(st.mode === 'coop_ai' && st.pos.turn === 'b')) {
        return;
      }

      // Save snapshot for Undo (keep up to 40 plies)
      const prevUndo = Array.isArray(st.undoStack) ? st.undoStack : [];
      const snap = {
        pos: st.pos,
        lastMove: st.lastMove || null,
        historyLen: Array.isArray(st.history) ? st.history.length : 0,
        clocks: st.clocks || null,
      };
      const nextUndoStack = [...prevUndo, snap].slice(-40);

      const now = Date.now();
      const nextClocks = { ...(st.clocks || { wMs: 0, bMs: 0, lastTickAt: 0 }) };
      if (st.clockMinutes > 0 && nextClocks.lastTickAt > 0) {
        const elapsed = Math.max(0, now - nextClocks.lastTickAt);
        if (st.pos.turn === 'w') nextClocks.wMs = Math.max(0, nextClocks.wMs - elapsed);
        else nextClocks.bMs = Math.max(0, nextClocks.bMs - elapsed);
      }
      nextClocks.lastTickAt = now;

      const nextPos = applyRawMove(st.pos, matched);
      const nextLegal = generateLegalMoves(nextPos);
      const san = formatSan(st.pos, matched, curLegal, nextPos, nextLegal);

      const history = [
        ...(Array.isArray(st.history) ? st.history : []),
        {
          side: st.pos.turn,
          san,
          called: st.calledPiece || matched.piece,
          from: matched.from,
          to: matched.to,
        },
      ];

      let phase = 'PLAYING';
      let result = null;
      if (nextLegal.length === 0) {
        phase = 'GAME_OVER';
        if (inCheck(nextPos.board, nextPos.turn)) {
          result = { winner: st.pos.turn, reason: 'checkmate' };
        } else {
          result = { winner: 'draw', reason: 'stalemate' };
        }
      } else if (isInsufficientMaterial(nextPos.board)) {
        phase = 'GAME_OVER';
        result = { winner: 'draw', reason: 'material' };
      } else if (nextPos.halfMove >= 100) {
        phase = 'GAME_OVER';
        result = { winner: 'draw', reason: 'fifty' };
      }

      const isNextBot = phase === 'PLAYING' && st.mode === 'coop_ai' && nextPos.turn === 'b';

      await writeState({
        ...st,
        phase,
        pos: nextPos,
        subPhase: isNextBot ? 'BOT_TURN' : 'BRAIN_PICK',
        calledPiece: '',
        calledBy: '',
        lastMove: { from: matched.from, to: matched.to, captured: Boolean(nextPos.captured) },
        history,
        undoStack: nextUndoStack,
        clocks: nextClocks,
        result,
      });
    },
    [isHost, writeState]
  );

  const executeBrainCallOnHost = useCallback(
    async (pieceType, callerName) => {
      const st = gameStateRef.current;
      if (!isHost || !st || st.phase !== 'PLAYING' || st.subPhase !== 'BRAIN_PICK') return;
      const curLegal = generateLegalMoves(st.pos);
      const hasLegal = curLegal.some((m) => m.piece === pieceType);
      if (!hasLegal) return;

      await writeState({
        ...st,
        subPhase: 'HAND_MOVE',
        calledPiece: pieceType,
        calledBy: callerName || 'Brain',
      });
    },
    [isHost, writeState]
  );

  // Built-in Bot Turn Trigger on Host
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'PLAYING') return undefined;
    if (gameState.mode !== 'coop_ai' || gameState.pos?.turn !== 'b') return undefined;

    const timer = window.setTimeout(() => {
      const st = gameStateRef.current;
      if (!st || st.phase !== 'PLAYING' || st.pos?.turn !== 'b') return;
      const mv = chooseBotMove(st.pos, st.botDifficulty || 'club');
      if (mv) executeMoveOnHost(mv);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [isHost, gameState?.phase, gameState?.mode, gameState?.pos?.turn, gameState?.history?.length, executeMoveOnHost]);

  // Clock timeout check on Host
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'PLAYING' || !(gameState.clockMinutes > 0)) return;
    const cl = gameState.clocks;
    if (!cl || !cl.lastTickAt) return;
    const elapsed = Math.max(0, nowMs - cl.lastTickAt);
    const wLeft = gameState.pos.turn === 'w' ? cl.wMs - elapsed : cl.wMs;
    const bLeft = gameState.pos.turn === 'b' ? cl.bMs - elapsed : cl.bMs;
    if (wLeft <= 0 || bLeft <= 0) {
      const winner = wLeft <= 0 ? 'b' : 'w';
      writeState({
        ...gameState,
        phase: 'GAME_OVER',
        clocks: { ...cl, wMs: Math.max(0, wLeft), bMs: Math.max(0, bLeft), lastTickAt: 0 },
        result: { winner, reason: 'timeout' },
      });
    }
  }, [isHost, gameState, nowMs, writeState]);

  // Host Inbox Listener
  useEffect(() => {
    if (!isHost || !cleanRoom) return undefined;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, async (snap) => {
      const key = snap.key;
      const msg = snap.val();
      if (!key || !msg || processedInboxRef.current.has(key)) return;
      processedInboxRef.current.add(key);
      remove(ref(db, `${inboxPath}/${key}`)).catch(() => {});

      const st = gameStateRef.current;
      if (!st) return;

      if (msg.type === 'SET_ROLE' && st.phase === 'TEAM_SETUP') {
        const pid = sanitizeKey(msg.playerId);
        const nextAssign = {
          ...(st.assignments || {}),
          [pid]: {
            team: st.mode === 'coop_ai' ? 'w' : msg.team === 'b' ? 'b' : 'w',
            role: msg.role === 'brain' ? 'brain' : 'hand',
            name: msg.playerName || 'Player',
            color: msg.playerColor || '#e59f3c',
          },
        };
        await writeState({ ...st, assignments: nextAssign });
      } else if (msg.type === 'BRAIN_CALL' && st.phase === 'PLAYING') {
        if (msg.turn !== st.pos.turn) return;
        await executeBrainCallOnHost(msg.piece, msg.playerName);
      } else if (msg.type === 'HAND_MOVE' && st.phase === 'PLAYING') {
        if (msg.turn !== st.pos.turn) return;
        await executeMoveOnHost({ from: Number(msg.from), to: Number(msg.to), promo: msg.promo || null });
      }
    });
    return () => unsub();
  }, [isHost, cleanRoom, inboxPath, writeState, executeBrainCallOnHost, executeMoveOnHost]);

  /* --------------------------------------------------------------------------
   *  PHONE / HOST INTERACTION HELPERS
   * ------------------------------------------------------------------------ */
  const sendInbox = useCallback(
    (payload) => {
      if (!cleanRoom || !myId) return;
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          ...payload,
          playerId: myId,
          playerName: me?.name || 'Player',
          playerColor: me?.color || '#e59f3c',
          ts: Date.now(),
        })
      ).catch(() => {});
    },
    [cleanRoom, inboxPath, myId, me]
  );

  const handleStartMatch = async (resumeBoard = false) => {
    const st = gameStateRef.current;
    if (!isHost || !st) return;
    const gid = resumeBoard && st.hasStartedMatch ? st.gameId : `hb_${Date.now()}`;
    currentGameIdRef.current = gid;
    const pos = resumeBoard && st.hasStartedMatch ? st.pos : createInitialPosition();
    const clockMs = (Number(st.clockMinutes) || 0) * 60000;
    await writeState({
      ...st,
      gameId: gid,
      phase: 'PLAYING',
      hasStartedMatch: true,
      pos,
      subPhase: resumeBoard && st.hasStartedMatch ? st.subPhase : 'BRAIN_PICK',
      calledPiece: resumeBoard && st.hasStartedMatch ? st.calledPiece : '',
      calledBy: resumeBoard && st.hasStartedMatch ? st.calledBy : '',
      lastMove: resumeBoard && st.hasStartedMatch ? st.lastMove : null,
      history: resumeBoard && st.hasStartedMatch ? st.history || [] : [],
      clocks:
        resumeBoard && st.hasStartedMatch && st.clocks
          ? { ...st.clocks, lastTickAt: Date.now() }
          : { wMs: clockMs, bMs: clockMs, lastTickAt: Date.now() },
      undoStack: resumeBoard && st.hasStartedMatch ? st.undoStack || [] : [],
      result: null,
    });
  };

  const handleUndoMove = async () => {
    const st = gameStateRef.current;
    if (!isHost || !st) return;
    const stack = Array.isArray(st.undoStack) ? [...st.undoStack] : [];
    if (stack.length === 0) return;

    // In Co-op vs Bot, pop back to White's turn so we undo both bot reply + human move
    let snap = stack.pop();
    if (st.mode === 'coop_ai' && snap?.pos?.turn === 'b' && stack.length > 0) {
      snap = stack.pop();
    }
    if (!snap || !snap.pos) return;

    const trimmedHistory = Array.isArray(st.history) ? st.history.slice(0, snap.historyLen || 0) : [];
    await writeState({
      ...st,
      phase: 'PLAYING',
      pos: snap.pos,
      subPhase: 'BRAIN_PICK',
      calledPiece: '',
      calledBy: '',
      lastMove: snap.lastMove || null,
      history: trimmedHistory,
      clocks: snap.clocks ? { ...snap.clocks, lastTickAt: Date.now() } : st.clocks,
      undoStack: stack,
      result: null,
    });
  };

  const handleSwapRoles = async () => {
    const st = gameStateRef.current;
    if (!isHost || !st) return;
    const next = {};
    Object.entries(st.assignments || {}).forEach(([pid, a]) => {
      next[pid] = { ...a, role: a.role === 'brain' ? 'hand' : 'brain' };
    });
    await writeState({ ...st, assignments: next });
  };

  // Determine whether current client can act as Hand right now
  const myAssign = gameState?.assignments?.[myId] || null;
  const turnSide = gameState?.pos?.turn || 'w';
  const activeRoster = getTeamRoster(turnSide);
  const isSoloOnTeam = activeRoster.all.length <= 1;

  const amIActiveBrain =
    !isHost &&
    gameState?.phase === 'PLAYING' &&
    gameState?.subPhase === 'BRAIN_PICK' &&
    myAssign?.team === turnSide &&
    (myAssign?.role === 'brain' || isSoloOnTeam || activeRoster.brain?.id === myId);

  const amIActiveHand =
    gameState?.phase === 'PLAYING' &&
    gameState?.subPhase === 'HAND_MOVE' &&
    (isHost ||
      (myAssign?.team === turnSide &&
        (myAssign?.role === 'hand' || isSoloOnTeam || !activeRoster.all.some((x) => x.role === 'hand'))));

  const validHandMoves = useMemo(() => {
    if (!gameState?.calledPiece) return [];
    return legalMoves.filter((m) => m.piece === gameState.calledPiece);
  }, [legalMoves, gameState?.calledPiece]);

  const callableFromSquares = useMemo(() => {
    return new Set(validHandMoves.map((m) => m.from));
  }, [validHandMoves]);

  const targetMovesForSelected = useMemo(() => {
    if (selectedSq < 0) return [];
    return validHandMoves.filter((m) => m.from === selectedSq);
  }, [validHandMoves, selectedSq]);

  const handleSquareTap = (sq) => {
    if (!amIActiveHand || gameState?.phase !== 'PLAYING' || gameState?.subPhase !== 'HAND_MOVE') return;

    // Did user tap a legal destination for currently selected piece?
    const matchingTargets = targetMovesForSelected.filter((m) => m.to === sq);
    if (matchingTargets.length > 0) {
      if (matchingTargets.some((m) => m.promo)) {
        setPendingPromo({ from: selectedSq, to: sq });
      } else if (isHost) {
        executeMoveOnHost({ from: selectedSq, to: sq });
        setSelectedSq(-1);
      } else {
        sendInbox({ type: 'HAND_MOVE', turn: turnSide, from: selectedSq, to: sq });
        setSelectedSq(-1);
      }
      return;
    }

    // Otherwise check if tapped square is a valid piece of the Brain's called type
    if (callableFromSquares.has(sq)) {
      setSelectedSq(sq === selectedSq ? -1 : sq);
    } else {
      setSelectedSq(-1);
    }
  };

  const confirmPromotion = (promoPiece) => {
    if (!pendingPromo) return;
    if (isHost) {
      executeMoveOnHost({ from: pendingPromo.from, to: pendingPromo.to, promo: promoPiece });
    } else {
      sendInbox({
        type: 'HAND_MOVE',
        turn: turnSide,
        from: pendingPromo.from,
        to: pendingPromo.to,
        promo: promoPiece,
      });
    }
    setPendingPromo(null);
    setSelectedSq(-1);
  };

  /* --------------------------------------------------------------------------
   *  CHESSBOARD RENDERER (Supports White or Black orientation!)
   * ------------------------------------------------------------------------ */
  const renderBoard = (flipped = false, isPhone = false) => {
    const board = gameState?.pos?.board || Array(64).fill('');
    const kingInCheckSq =
      gameState?.pos && inCheck(board, turnSide) ? findKing(board, turnSide) : -1;
    const targetMap = new Map();
    targetMovesForSelected.forEach((m) => targetMap.set(m.to, Boolean(board[m.to]) || Boolean(m.epCapture)));

    const indices = Array.from({ length: 64 }, (_, idx) => (flipped ? 63 - idx : idx));
    const piecePx = isPhone ? 36 : 58;

    return (
      <div className={isPhone ? 'hb-phone-board-frame' : 'hb-board-frame'}>
        <div className="hb-grid">
          {indices.map((sq, visualIdx) => {
            const r = Math.floor(sq / 8);
            const c = sq % 8;
            const isLight = (r + c) % 2 === 0;
            const isLast =
              gameState?.lastMove && (gameState.lastMove.from === sq || gameState.lastMove.to === sq);
            const isSel = selectedSq === sq;
            const isKingCheck = kingInCheckSq === sq;
            const isCallable =
              gameState?.phase === 'PLAYING' &&
              gameState?.subPhase === 'HAND_MOVE' &&
              callableFromSquares.has(sq);
            const hasTarget = targetMap.has(sq);
            const isCaptureTarget = targetMap.get(sq) === true;

            let cls = 'hb-sq ';
            if (isLast) cls += isLight ? 'hb-sq-last-light ' : 'hb-sq-last-dark ';
            else cls += isLight ? 'hb-sq-light ' : 'hb-sq-dark ';
            if (isSel) cls += 'hb-sq-selected ';
            if (isKingCheck) cls += 'hb-sq-check ';
            if (isCallable) cls += 'hb-sq-callable ';

            const showRank = visualIdx % 8 === 0;
            const showFile = visualIdx >= 56;

            return (
              <button
                key={sq}
                type="button"
                className={cls}
                onClick={() => handleSquareTap(sq)}
                aria-label={sqToAlg(sq)}
              >
                {showRank && <span className="hb-coord-rank">{8 - r}</span>}
                {showFile && <span className="hb-coord-file">{FILES[c]}</span>}
                {board[sq] && <ChessPieceSvg code={board[sq]} size={piecePx} />}
                {hasTarget && (
                  <span className={isCaptureTarget ? 'hb-target-ring' : 'hb-target-dot'} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  if (!gameState) {
    return (
      <div className={`hb-root ${isHost ? 'hb-host' : 'hb-phone'}`}>
        <style>{STYLES}</style>
        <div className="hb-card" style={{ margin: 'auto', textAlign: 'center' }}>
          <strong>{L.title}</strong>
        </div>
      </div>
    );
  }

  const formatClock = (side) => {
    if (!(gameState.clockMinutes > 0) || !gameState.clocks) return null;
    const base = side === 'w' ? gameState.clocks.wMs : gameState.clocks.bMs;
    const extra =
      gameState.phase === 'PLAYING' && gameState.pos.turn === side && gameState.clocks.lastTickAt
        ? Math.max(0, nowMs - gameState.clocks.lastTickAt)
        : 0;
    const totalSec = Math.max(0, Math.ceil((base - extra) / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  /* ==========================================================================
   *  PHASE 1: TEAM_SETUP (HOST & PHONE)
   * ======================================================================== */
  if (gameState.phase === 'TEAM_SETUP') {
    const wRoster = getTeamRoster('w');
    const bRoster = getTeamRoster('b');

    if (isHost) {
      return (
        <div className="hb-root hb-host">
          <style>{STYLES}</style>
          <div className="hb-strip">
            <div className="hb-strip-left">
              <Brain size={17} color="#e59f3c" />
              <strong>{L.title}</strong>
            </div>
            <div className="hb-strip-right">
            </div>
          </div>

          <div className="hb-setup-wrap">
            <div className="hb-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ margin: '0 0 3px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.25rem' }}>{L.setupTitle}</h2>
                <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600, opacity: 0.85 }}>{L.setupSub}</p>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="hb-pill hb-pill-ochre">
                  {gameState.mode === 'coop_ai' ? L.modeBot : L.modeTeams}
                </span>
                <span className="hb-pill hb-pill-mint">
                  {Number(gameState.clockMinutes) === 0 ? L.clockOff : `${gameState.clockMinutes}m`}
                </span>
                {gameState.mode === 'coop_ai' && (
                  <span className="hb-pill">
                    {gameState.botDifficulty === 'casual'
                      ? L.botCasual
                      : gameState.botDifficulty === 'sharp'
                      ? L.botSharp
                      : L.botClub}
                  </span>
                )}
              </div>
            </div>

            <div className="hb-teams-setup-grid">
              <div className="hb-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>{L.whiteTeam}</strong>
                  <span className="hb-pill">{wRoster.all.length}</span>
                </div>
                {wRoster.all.length === 0 ? (
                  <div style={{ fontSize: '0.84rem', opacity: 0.7 }}>{L.needPlayers}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {wRoster.all.map((p) => (
                      <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: '#fbf6eb', border: '2px solid #111312', borderRadius: 4 }}>
                        <span style={{ fontWeight: 800 }}>{p.name}</span>
                        <span className={`hb-pill ${p.role === 'brain' ? 'hb-pill-ochre' : 'hb-pill-mint'}`}>
                          {wRoster.all.length === 1 ? L.bothRole : p.role === 'brain' ? L.brainRole : L.handRole}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="hb-card-dark">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong>{gameState.mode === 'coop_ai' ? L.botTeamName : L.blackTeam}</strong>
                  {gameState.mode === 'coop_ai' ? (
                    <span className="hb-pill hb-pill-ochre">
                      {gameState.botDifficulty === 'casual'
                        ? L.botCasual
                        : gameState.botDifficulty === 'sharp'
                        ? L.botSharp
                        : L.botClub}
                    </span>
                  ) : (
                    <span className="hb-pill">{bRoster.all.length}</span>
                  )}
                </div>
                {gameState.mode === 'coop_ai' ? (
                  <div style={{ fontSize: '0.86rem', opacity: 0.9, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Bot size={22} color="#e59f3c" />
                    <span>{L.modeBot} ({gameState.botDifficulty})</span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {bRoster.all.map((p) => (
                      <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 8px', background: '#14453a', border: '2px solid #111312', borderRadius: 4 }}>
                        <span style={{ fontWeight: 800 }}>{p.name}</span>
                        <span className={`hb-pill ${p.role === 'brain' ? 'hb-pill-ochre' : 'hb-pill-mint'}`}>
                          {bRoster.all.length === 1 ? L.bothRole : p.role === 'brain' ? L.brainRole : L.handRole}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="hb-btn hb-btn-cream"
                  onClick={() =>
                    writeState({
                      ...gameState,
                      assignments: buildAutoAssignments(activePlayers, gameState.mode),
                    })
                  }
                >
                  <Shuffle size={16} /> {L.autoAssign}
                </button>
                <button type="button" className="hb-btn hb-btn-cream" onClick={handleSwapRoles}>
                  <RefreshCw size={16} /> {L.swapRoles}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {gameState.hasStartedMatch && (
                  <button type="button" className="hb-btn hb-btn-mint" onClick={() => handleStartMatch(true)}>
                    <Play size={16} /> {L.keepBoardResume}
                  </button>
                )}
                <button
                  type="button"
                  className="hb-btn"
                  disabled={activePlayers.length === 0}
                  onClick={() => handleStartMatch(false)}
                >
                  <Play size={16} /> {gameState.hasStartedMatch ? L.newMatch : L.startMatch}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Phone Setup View
    return (
      <div className="hb-root hb-phone">
        <style>{STYLES}</style>
        <div className="hb-card">
          <h2 style={{ margin: '0 0 6px', fontSize: '1.15rem' }}>{L.setupTitle}</h2>
          <p style={{ margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 600 }}>{L.setupSub}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={`hb-btn ${myAssign?.team === 'w' && myAssign?.role === 'brain' ? 'hb-btn-mint' : 'hb-btn-cream'}`}
              onClick={() => sendInbox({ type: 'SET_ROLE', team: 'w', role: 'brain' })}
            >
              <Brain size={16} /> {L.joinWhiteBrain}
            </button>
            <button
              type="button"
              className={`hb-btn ${myAssign?.team === 'w' && myAssign?.role === 'hand' ? 'hb-btn-mint' : 'hb-btn-cream'}`}
              onClick={() => sendInbox({ type: 'SET_ROLE', team: 'w', role: 'hand' })}
            >
              <Hand size={16} /> {L.joinWhiteHand}
            </button>
            {gameState.mode !== 'coop_ai' && (
              <>
                <button
                  type="button"
                  className={`hb-btn ${myAssign?.team === 'b' && myAssign?.role === 'brain' ? 'hb-btn-mint' : 'hb-btn-cream'}`}
                  onClick={() => sendInbox({ type: 'SET_ROLE', team: 'b', role: 'brain' })}
                >
                  <Brain size={16} /> {L.joinBlackBrain}
                </button>
                <button
                  type="button"
                  className={`hb-btn ${myAssign?.team === 'b' && myAssign?.role === 'hand' ? 'hb-btn-mint' : 'hb-btn-cream'}`}
                  onClick={() => sendInbox({ type: 'SET_ROLE', team: 'b', role: 'hand' })}
                >
                  <Hand size={16} /> {L.joinBlackHand}
                </button>
              </>
            )}
          </div>
        </div>
        <div className="hb-card-dark" style={{ textAlign: 'center', fontWeight: 700 }}>
          {L.waitingForHost}
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  PLAYING & GAME_OVER (HOST BIG SCREEN - ZERO SCROLL 1512x722)
   * ======================================================================== */
  const wRoster = getTeamRoster('w');
  const bRoster = getTeamRoster('b');
  const activeBrainName = activeRoster.brain?.name || (turnSide === 'w' ? L.white : L.black);
  const activeHandName = activeRoster.hand?.name || (turnSide === 'w' ? L.white : L.black);
  const sideLabel = turnSide === 'w' ? L.white : L.black;
  const isCheckNow = gameState.phase === 'PLAYING' && inCheck(gameState.pos.board, turnSide);

  // Move pairs for history log
  const movePairs = [];
  const hist = Array.isArray(gameState.history) ? gameState.history : [];
  for (let i = 0; i < hist.length; i += 2) {
    movePairs.push({ num: i / 2 + 1, w: hist[i], b: hist[i + 1] || null });
  }

  if (isHost) {
    return (
      <div className="hb-root hb-host">
        <style>{STYLES}</style>

        <div className="hb-strip">
          <div className="hb-strip-left">
            <Brain size={17} color="#e59f3c" />
            <strong>{L.title}</strong>
            <span className="hb-pill hb-pill-ochre">
              {gameState.mode === 'coop_ai' ? L.modeBot : L.modeTeams}
            </span>
            {isCheckNow && (
              <span className="hb-pill hb-pill-crimson">
                <AlertTriangle size={13} /> {L.checkAlert}
              </span>
            )}
          </div>
          <div className="hb-strip-right">
            <button type="button" className="hb-btn hb-btn-sm hb-btn-cream" onClick={() => initSetup(true)}>
              <Users size={14} /> {L.teamsBtn}
            </button>
            {Array.isArray(gameState.undoStack) && gameState.undoStack.length > 0 && (
              <button
                type="button"
                className="hb-btn hb-btn-sm hb-btn-cream"
                onClick={handleUndoMove}
              >
                <RotateCcw size={13} /> {lang === 'fr' ? 'Annuler' : 'Undo'}
              </button>
            )}
            {gameState.phase === 'PLAYING' && (
              <>
                <button
                  type="button"
                  className="hb-btn hb-btn-sm hb-btn-cream"
                  onClick={() => writeState({ ...gameState, phase: 'GAME_OVER', result: { winner: 'draw', reason: 'agreed' } })}
                >
                  {L.offerDraw}
                </button>
                <button
                  type="button"
                  className="hb-btn hb-btn-sm hb-btn-crimson"
                  onClick={() =>
                    writeState({
                      ...gameState,
                      phase: 'GAME_OVER',
                      result: { winner: turnSide === 'w' ? 'b' : 'w', reason: 'resign' },
                    })
                  }
                >
                  <Flag size={13} /> {L.resign}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="hb-stage">
          <div className="hb-board-col">{renderBoard(false, false)}</div>

          <aside className="hb-side-col">
            {/* Turn / Verdict Banner */}
            {gameState.phase === 'GAME_OVER' && gameState.result ? (
              <div className="hb-call-stamp" style={{ background: '#2ec4b6', transform: 'none', flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 900, fontSize: '1.15rem' }}>
                  <Trophy size={22} />
                  <span>
                    {gameState.result.winner === 'draw'
                      ? L.stalemate
                      : gameState.result.winner === 'w'
                      ? L.whiteWins
                      : gameState.mode === 'coop_ai'
                      ? L.botWins
                      : L.blackWins}
                  </span>
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                  {gameState.result.reason === 'checkmate'
                    ? L.checkmate
                    : gameState.result.reason === 'timeout'
                    ? L.timeoutWin
                    : gameState.result.reason === 'resign'
                    ? L.resignWin
                    : gameState.result.reason === 'material'
                    ? L.drawMaterial
                    : gameState.result.reason === 'fifty'
                    ? L.drawFifty
                    : L.drawAgreed}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button type="button" className="hb-btn hb-btn-sm" onClick={() => handleStartMatch(false)}>
                    <RotateCcw size={14} /> {L.playAgain}
                  </button>
                  <button type="button" className="hb-btn hb-btn-sm hb-btn-cream" onClick={handleSwapRoles}>
                    <RefreshCw size={14} /> {L.swapRoles}
                  </button>
                </div>
              </div>
            ) : gameState.mode === 'coop_ai' && turnSide === 'b' ? (
              <div className="hb-card-dark" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Bot size={24} color="#e59f3c" />
                <strong>{L.botThinking}</strong>
              </div>
            ) : gameState.subPhase === 'BRAIN_PICK' ? (
              <div className="hb-card">
                <div style={{ fontWeight: 900, fontSize: '0.92rem', marginBottom: 6 }}>
                  {fmt(L.waitingBrain, { name: activeBrainName, side: sideLabel })}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {PIECE_ORDER.filter((pt) => legalCountByPiece[pt] > 0).map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      className="hb-btn hb-btn-sm hb-btn-cream"
                      onClick={() => executeBrainCallOnHost(pt, activeBrainName)}
                    >
                      {L.pieces[pt]}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="hb-call-stamp">
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.06em' }}>
                    {fmt(L.brainCalledStamp, { name: (gameState.calledBy || activeBrainName).toUpperCase() })}
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, fontFamily: 'Space Grotesk, sans-serif' }}>
                    {(L.pieces[gameState.calledPiece] || gameState.calledPiece).toUpperCase()}!
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 800 }}>
                    {fmt(L.waitingHand, {
                      name: activeHandName,
                      side: sideLabel,
                      piece: L.pieces[gameState.calledPiece] || gameState.calledPiece,
                    })}
                  </div>
                </div>
                <ChessPieceSvg code={`${turnSide}${gameState.calledPiece || 'N'}`} size={46} />
              </div>
            )}

            {/* Black & White Team Rosters */}
            <div className={`hb-team-box ${gameState.phase === 'PLAYING' && turnSide === 'b' ? 'active-turn' : ''}`} style={{ background: '#1c2421', color: '#f4ebd9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.84rem' }}>
                  {gameState.mode === 'coop_ai' ? L.botTeamName : L.blackTeam}
                </strong>
                {formatClock('b') && <span className="hb-clock">{formatClock('b')}</span>}
              </div>
              {gameState.mode !== 'coop_ai' && (
                <div style={{ fontSize: '0.78rem', fontWeight: 700, opacity: 0.9 }}>
                  {L.brainRole}: {bRoster.brain?.name || '-'} &middot; {L.handRole}: {bRoster.hand?.name || '-'}
                </div>
              )}
            </div>

            <div className={`hb-team-box ${gameState.phase === 'PLAYING' && turnSide === 'w' ? 'active-turn' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.84rem' }}>{L.whiteTeam}</strong>
                {formatClock('w') && <span className="hb-clock">{formatClock('w')}</span>}
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                {L.brainRole}: {wRoster.brain?.name || '-'} &middot; {L.handRole}: {wRoster.hand?.name || '-'}
              </div>
            </div>

            {/* Scrollable Move Log */}
            <div className="hb-log-box">
              <div style={{ fontSize: '0.74rem', fontWeight: 900, color: '#e59f3c', letterSpacing: '0.06em' }}>
                {L.moveLogTitle} ({hist.length})
              </div>
              <div className="hb-log-scroll">
                {movePairs.length === 0 ? (
                  <div style={{ opacity: 0.7 }}>{L.noMovesYet}</div>
                ) : (
                  movePairs.map((pair) => (
                    <div key={pair.num} style={{ display: 'grid', gridTemplateColumns: '28px 1fr 1fr', gap: 6 }}>
                      <span style={{ opacity: 0.6 }}>{pair.num}.</span>
                      <span>{pair.w?.san || ''}</span>
                      <span>{pair.b?.san || ''}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>

        {pendingPromo && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70 }}>
            <div className="hb-card" style={{ textAlign: 'center' }}>
              <strong style={{ display: 'block', marginBottom: 10 }}>{L.promoteTitle}</strong>
              <div style={{ display: 'flex', gap: 8 }}>
                {['Q', 'R', 'B', 'N'].map((pr) => (
                  <button key={pr} type="button" className="hb-btn hb-btn-cream" onClick={() => confirmPromotion(pr)}>
                    <ChessPieceSvg code={`${turnSide}${pr}`} size={36} />
                    <span>{L.pieces[pr]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==========================================================================
   *  PHONE CONTROLLER VIEW (390x844)
   * ======================================================================== */
  const myTeamSide = myAssign?.team || 'w';
  const flipPhoneBoard = myTeamSide === 'b';

  return (
    <div className="hb-root hb-phone">
      <style>{STYLES}</style>

      <div className="hb-strip">
        <div className="hb-strip-left">
          <span className="hb-pill hb-pill-ochre">
            {myTeamSide === 'w' ? L.white : L.black} &middot;{' '}
            {myAssign?.role === 'brain' ? L.brainRole : L.handRole}
          </span>
          {isCheckNow && <span className="hb-pill hb-pill-crimson">{L.checkAlert}</span>}
        </div>
        {formatClock(turnSide) && <span className="hb-clock">{formatClock(turnSide)}</span>}
      </div>

      {gameState.phase === 'GAME_OVER' && gameState.result ? (
        <>
          <div className="hb-card" style={{ textAlign: 'center', padding: '20px 16px' }}>
            <Trophy size={36} color="#e59f3c" style={{ marginBottom: 6 }} />
            <h2 style={{ margin: '0 0 6px', fontFamily: 'Space Grotesk, sans-serif' }}>
              {gameState.result.winner === 'draw'
                ? L.stalemate
                : gameState.result.winner === 'w'
                ? L.whiteWins
                : gameState.mode === 'coop_ai'
                ? L.botWins
                : L.blackWins}
            </h2>
            <p style={{ margin: 0, fontWeight: 700, opacity: 0.78 }}>{L.waitingForHost}</p>
          </div>
          {renderReactions && <div className="hb-reactions-row">{renderReactions()}</div>}
        </>
      ) : amIActiveBrain ? (
        <>
          <div className="hb-card" style={{ background: '#e59f3c' }}>
            <div style={{ fontWeight: 900, fontSize: '0.96rem' }}>{L.youAreBrainPick}</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{L.brainPickHint}</div>
          </div>
          {renderBoard(flipPhoneBoard, true)}
          <div className="hb-piece-grid">
            {PIECE_ORDER.map((pt) => {
              const cnt = legalCountByPiece[pt] || 0;
              return (
                <button
                  key={pt}
                  type="button"
                  className="hb-piece-btn"
                  disabled={cnt === 0}
                  onClick={() => sendInbox({ type: 'BRAIN_CALL', turn: turnSide, piece: pt })}
                >
                  <ChessPieceSvg code={`${turnSide}${pt}`} size={34} />
                  <span>{L.pieces[pt]}</span>
                  <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>
                    {fmt(L.legalMovesCount, { n: cnt })}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : amIActiveHand ? (
        <>
          <div className="hb-call-stamp" style={{ transform: 'none' }}>
            <div>
              <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
                {fmt(L.yourTurnHand, { piece: (L.pieces[gameState.calledPiece] || '').toUpperCase() })}
              </div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                {fmt(L.handTapHint, { piece: L.pieces[gameState.calledPiece] || '' })}
              </div>
            </div>
            <ChessPieceSvg code={`${turnSide}${gameState.calledPiece || 'P'}`} size={38} />
          </div>
          {renderBoard(flipPhoneBoard, true)}
        </>
      ) : (
        <>
          <div className="hb-card-dark" style={{ textAlign: 'center' }}>
            <strong>
              {myAssign?.team === turnSide && gameState.subPhase === 'HAND_MOVE'
                ? fmt(L.youCalledWait, { piece: (L.pieces[gameState.calledPiece] || '').toUpperCase() })
                : myAssign?.team === turnSide
                ? fmt(L.waitPartnerBrain, { name: activeBrainName })
                : fmt(L.opponentTurn, { side: sideLabel })}
            </strong>
            {myAssign?.team === turnSide && gameState.subPhase === 'HAND_MOVE' && (
              <div style={{ fontSize: '0.8rem', marginTop: 4, opacity: 0.85 }}>
                {fmt(L.watchHandSub, { name: activeHandName })}
              </div>
            )}
          </div>
          {renderBoard(flipPhoneBoard, true)}
        </>
      )}

      {pendingPromo && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 70, padding: 14 }}>
          <div className="hb-card" style={{ textAlign: 'center', width: '100%', maxWidth: 340 }}>
            <strong style={{ display: 'block', marginBottom: 10 }}>{L.promoteTitle}</strong>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {['Q', 'R', 'B', 'N'].map((pr) => (
                <button key={pr} type="button" className="hb-btn hb-btn-cream" onClick={() => confirmPromotion(pr)}>
                  <ChessPieceSvg code={`${turnSide}${pr}`} size={32} />
                  <span>{L.pieces[pr]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
