import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Zap,
  Check,
  X,
  Delete,
  Trash2,
  Volume2,
  VolumeX,
  ArrowLeft,
  RotateCcw,
  Trophy,
  Sparkles,
  Clock,
  Shuffle,
  Crown,
  ChevronRight,
  Eye,
  Send,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

// ============================================================================
// BILINGUAL UI STRINGS
// ============================================================================
const I18N = {
  en: {
    title: 'EmojiRush',
    subtitle: 'Live Emoji Pictionary',
    round: 'Round',
    of: 'of',
    clueGiver: 'Clue-Giver',
    yourTurnClue: 'YOU ARE THE CLUE-GIVER!',
    secretPrompt: 'Secret Prompt',
    craftingClues: 'Clue-Giver is picking emojis...',
    tapEmojis: 'Tap emojis to give clues. No words!',
    nativePlaceholder: 'Or tap here for phone emoji keyboard...',
    emojisOnly: 'Emojis only. No letters or numbers.',
    reroll: 'Swap Prompt',
    rerollsLeft: 'swaps left',
    buzzIn: 'BUZZ IN!',
    typeGuessOpt: 'Optional: type your guess before buzzing...',
    buzzedBanner: 'BUZZED IN!',
    shoutGuess: 'SHOUT YOUR GUESS!',
    youBuzzed: 'YOU BUZZED IN!',
    youBuzzedSub: 'Say your answer out loud now!',
    waitingVerdict: 'Waiting for Clue-Giver or Host to judge...',
    judgeTitle: 'Did they get it right?',
    correctBtn: 'CORRECT',
    wrongBtn: 'WRONG',
    correctPts: '+150 Guesser · +100 Clue-Giver',
    wrongSub: 'Re-opens buzzing!',
    cooldownWait: 'Wrong guess! Wait',
    someoneBuzzed: 'buzzed in!',
    giveUp: 'Reveal Answer',
    roundReveal: 'THE ANSWER WAS...',
    nailedIt: 'NAILED IT!',
    timesUp: "TIME'S UP!",
    revealedEarly: 'ANSWER REVEALED',
    nextRound: 'Next Round',
    finalResults: 'See Final Results',
    gameOver: 'FINAL PODIUM',
    playAgain: 'Play Again',
    backToLobby: 'Back to Lobby',
    trophiesAwarded: 'Trophy points awarded to Lobby Scoreboard!',
    waitingHost: 'Waiting for Host...',
    getReady: 'GET READY!',
    upNextClue: 'is up next as Clue-Giver!',
    youAreUpNext: 'YOU are the Clue-Giver! Eyes on your phone!',
    skipIntro: 'Start Now',
    wrongGuesses: 'Missed guesses',
    noPlayers: 'Waiting for players to join...',
    pts: 'pts',
    cats: {
      thing: '📦 Thing',
      food: '🍕 Food & Drink',
      place: '🌍 Place',
      activity: '🏃 Job & Activity',
      idea: '💡 Everyday Idea',
    },
    kbTabs: {
      faces: 'Faces',
      animals: 'Animals',
      objects: 'Objects',
      places: 'Places',
      nature: 'Nature',
      actions: 'Actions',
      food: 'Food',
    },
  },
  fr: {
    title: 'EmojiRush',
    subtitle: 'Pictionary Emoji en Direct',
    round: 'Manche',
    of: 'sur',
    clueGiver: 'Maître Emoji',
    yourTurnClue: 'TU ES LE MAÎTRE EMOJI !',
    secretPrompt: 'Mot Secret',
    craftingClues: 'Le Maître Emoji choisit ses indices...',
    tapEmojis: 'Tape des emojis. Aucun mot !',
    nativePlaceholder: 'Ou utilise le clavier emoji du téléphone...',
    emojisOnly: 'Emojis uniquement. Pas de lettres ni chiffres.',
    reroll: 'Changer',
    rerollsLeft: 'restant(s)',
    buzzIn: 'BUZZER !',
    typeGuessOpt: 'Optionnel : tape ta réponse avant de buzzer...',
    buzzedBanner: 'A BUZZÉ !',
    shoutGuess: 'DONNE TA RÉPONSE !',
    youBuzzed: 'TU AS BUZZÉ !',
    youBuzzedSub: 'Dis ta réponse à voix haute maintenant !',
    waitingVerdict: 'En attente du verdict...',
    judgeTitle: 'Est-ce la bonne réponse ?',
    correctBtn: 'CORRECT',
    wrongBtn: 'FAUX',
    correctPts: '+150 Deviner · +100 Maître Emoji',
    wrongSub: 'Rouvre le buzzer !',
    cooldownWait: 'Raté ! Attends',
    someoneBuzzed: 'a buzzé !',
    giveUp: 'Révéler',
    roundReveal: 'LA RÉPONSE ÉTAIT...',
    nailedIt: 'BIEN JOUÉ !',
    timesUp: 'TEMPS ÉCOULÉ !',
    revealedEarly: 'RÉPONSE RÉVÉLÉE',
    nextRound: 'Manche Suivante',
    finalResults: 'Voir le Podium',
    gameOver: 'PODIUM FINAL',
    playAgain: 'Rejouer',
    backToLobby: 'Retour au Salon',
    trophiesAwarded: 'Points trophée ajoutés au classement !',
    waitingHost: "En attente de l'hôte...",
    getReady: 'PRÉPAREZ-VOUS !',
    upNextClue: 'est le prochain Maître Emoji !',
    youAreUpNext: 'TU es le Maître Emoji ! Regarde ton téléphone !',
    skipIntro: 'Commencer',
    wrongGuesses: 'Essais ratés',
    noPlayers: 'En attente des joueurs...',
    pts: 'pts',
    cats: {
      thing: '📦 Objet',
      food: '🍕 Nourriture',
      place: '🌍 Lieu',
      activity: '🏃 Métier & Activité',
      idea: '💡 Idée du quotidien',
    },
    kbTabs: {
      faces: 'Visages',
      animals: 'Animaux',
      objects: 'Objets',
      places: 'Lieux',
      nature: 'Nature',
      actions: 'Actions',
      food: 'Nourriture',
    },
  },
};

// ============================================================================
// CURATED BANK OF 120 EVERYDAY BILINGUAL PROMPTS
// ============================================================================
const PROMPTS = [
  // --- EVERYDAY THINGS (30) ---
  { id: 't01', cat: 'thing', en: 'Toothbrush', fr: 'Brosse à dents' },
  { id: 't02', cat: 'thing', en: 'Alarm Clock', fr: 'Réveil' },
  { id: 't03', cat: 'thing', en: 'Washing Machine', fr: 'Machine à laver' },
  { id: 't04', cat: 'thing', en: 'Traffic Jam', fr: 'Embouteillage' },
  { id: 't05', cat: 'thing', en: 'Rollercoaster', fr: 'Montagnes russes' },
  { id: 't06', cat: 'thing', en: 'Sunburn', fr: 'Coup de soleil' },
  { id: 't07', cat: 'thing', en: 'Vending Machine', fr: 'Distributeur automatique' },
  { id: 't08', cat: 'thing', en: 'Haircut', fr: 'Coupe de cheveux' },
  { id: 't09', cat: 'thing', en: 'Elevator', fr: 'Ascenseur' },
  { id: 't10', cat: 'thing', en: 'Passport', fr: 'Passeport' },
  { id: 't11', cat: 'thing', en: 'Fireworks', fr: 'Feux d’artifice' },
  { id: 't12', cat: 'thing', en: 'Hammock', fr: 'Hamac' },
  { id: 't13', cat: 'thing', en: 'Snowman', fr: 'Bonhomme de neige' },
  { id: 't14', cat: 'thing', en: 'Umbrella', fr: 'Parapluie' },
  { id: 't15', cat: 'thing', en: 'Trampoline', fr: 'Trampoline' },
  { id: 't16', cat: 'thing', en: 'Backpack', fr: 'Sac à dos' },
  { id: 't17', cat: 'thing', en: 'Campfire', fr: 'Feu de camp' },
  { id: 't18', cat: 'thing', en: 'Traffic Light', fr: 'Feu rouge' },
  { id: 't19', cat: 'thing', en: 'Binoculars', fr: 'Jumelles' },
  { id: 't20', cat: 'thing', en: 'Treasure Map', fr: 'Carte au trésor' },
  { id: 't21', cat: 'thing', en: 'Scarecrow', fr: 'Épouvantail' },
  { id: 't22', cat: 'thing', en: 'Treehouse', fr: 'Cabane dans les arbres' },
  { id: 't23', cat: 'thing', en: 'Telescope', fr: 'Télescope' },
  { id: 't24', cat: 'thing', en: 'Submarine', fr: 'Sous-marin' },
  { id: 't25', cat: 'thing', en: 'Hot Air Balloon', fr: 'Montgolfière' },
  { id: 't26', cat: 'thing', en: 'Ferris Wheel', fr: 'Grande roue' },
  { id: 't27', cat: 'thing', en: 'Sandcastle', fr: 'Château de sable' },
  { id: 't28', cat: 'thing', en: 'Rainbow', fr: 'Arc-en-ciel' },
  { id: 't29', cat: 'thing', en: 'Sunglasses', fr: 'Lunettes de soleil' },
  { id: 't30', cat: 'thing', en: 'Piggy Bank', fr: 'Tirelire' },

  // --- FOOD & DRINK (25) ---
  { id: 'f01', cat: 'food', en: 'Ice Cream Cone', fr: 'Cornet de glace' },
  { id: 'f02', cat: 'food', en: 'Birthday Cake', fr: 'Gâteau d’anniversaire' },
  { id: 'f03', cat: 'food', en: 'Peanut Butter', fr: 'Beurre de cacahuète' },
  { id: 'f04', cat: 'food', en: 'Popcorn', fr: 'Pop-corn' },
  { id: 'f05', cat: 'food', en: 'Breakfast in Bed', fr: 'Petit-déjeuner au lit' },
  { id: 'f06', cat: 'food', en: 'Cotton Candy', fr: 'Barbe à papa' },
  { id: 'f07', cat: 'food', en: 'Hot Chocolate', fr: 'Chocolat chaud' },
  { id: 'f08', cat: 'food', en: 'Sushi', fr: 'Sushi' },
  { id: 'f09', cat: 'food', en: 'Lemonade', fr: 'Limonade' },
  { id: 'f10', cat: 'food', en: 'Pancakes', fr: 'Crêpes' },
  { id: 'f11', cat: 'food', en: 'Milkshake', fr: 'Milkshake' },
  { id: 'f12', cat: 'food', en: 'Cheese Fondue', fr: 'Fondue au fromage' },
  { id: 'f13', cat: 'food', en: 'Fried Egg', fr: 'Œuf au plat' },
  { id: 'f14', cat: 'food', en: 'Banana Split', fr: 'Banana split' },
  { id: 'f15', cat: 'food', en: 'Garlic Bread', fr: 'Pain à l’ail' },
  { id: 'f16', cat: 'food', en: 'Bubble Tea', fr: 'Bubble tea' },
  { id: 'f17', cat: 'food', en: 'Marshmallow', fr: 'Chamallow' },
  { id: 'f18', cat: 'food', en: 'Cheeseburger', fr: 'Cheeseburger' },
  { id: 'f19', cat: 'food', en: 'Apple Pie', fr: 'Tarte aux pommes' },
  { id: 'f20', cat: 'food', en: 'Iced Coffee', fr: 'Café glacé' },
  { id: 'f21', cat: 'food', en: 'Fruit Salad', fr: 'Salade de fruits' },
  { id: 'f22', cat: 'food', en: 'Candy Cane', fr: 'Sucre d’orge' },
  { id: 'f23', cat: 'food', en: 'Grilled Cheese', fr: 'Croque-monsieur' },
  { id: 'f24', cat: 'food', en: 'Barbecue', fr: 'Barbecue' },
  { id: 'f25', cat: 'food', en: 'Picnic', fr: 'Pique-nique' },

  // --- PLACES (20) ---
  { id: 'p01', cat: 'place', en: 'Airport', fr: 'Aéroport' },
  { id: 'p02', cat: 'place', en: 'Beach', fr: 'Plage' },
  { id: 'p03', cat: 'place', en: 'Library', fr: 'Bibliothèque' },
  { id: 'p04', cat: 'place', en: 'Amusement Park', fr: 'Parc d’attractions' },
  { id: 'p05', cat: 'place', en: 'Hospital', fr: 'Hôpital' },
  { id: 'p06', cat: 'place', en: 'Gym', fr: 'Salle de sport' },
  { id: 'p07', cat: 'place', en: 'Cinema', fr: 'Cinéma' },
  { id: 'p08', cat: 'place', en: 'Zoo', fr: 'Zoo' },
  { id: 'p09', cat: 'place', en: 'Bakery', fr: 'Boulangerie' },
  { id: 'p10', cat: 'place', en: 'Train Station', fr: 'Gare' },
  { id: 'p11', cat: 'place', en: 'Haunted House', fr: 'Maison hantée' },
  { id: 'p12', cat: 'place', en: 'Museum', fr: 'Musée' },
  { id: 'p13', cat: 'place', en: 'Swimming Pool', fr: 'Piscine' },
  { id: 'p14', cat: 'place', en: 'Supermarket', fr: 'Supermarché' },
  { id: 'p15', cat: 'place', en: 'Lighthouse', fr: 'Phare' },
  { id: 'p16', cat: 'place', en: 'Desert Island', fr: 'Île déserte' },
  { id: 'p17', cat: 'place', en: 'Ski Resort', fr: 'Station de ski' },
  { id: 'p18', cat: 'place', en: 'Post Office', fr: 'Bureau de poste' },
  { id: 'p19', cat: 'place', en: 'Aquarium', fr: 'Aquarium' },
  { id: 'p20', cat: 'place', en: 'Farm', fr: 'Ferme' },

  // --- JOBS & ACTIVITIES (25) ---
  { id: 'a01', cat: 'activity', en: 'Firefighter', fr: 'Pompier' },
  { id: 'a02', cat: 'activity', en: 'Astronaut', fr: 'Astronaute' },
  { id: 'a03', cat: 'activity', en: 'Dentist', fr: 'Dentiste' },
  { id: 'a04', cat: 'activity', en: 'Photographer', fr: 'Photographe' },
  { id: 'a05', cat: 'activity', en: 'Magician', fr: 'Magicien' },
  { id: 'a06', cat: 'activity', en: 'Detective', fr: 'Détective' },
  { id: 'a07', cat: 'activity', en: 'Chef', fr: 'Chef cuisinier' },
  { id: 'a08', cat: 'activity', en: 'Pilot', fr: 'Pilote' },
  { id: 'a09', cat: 'activity', en: 'Gardener', fr: 'Jardinier' },
  { id: 'a10', cat: 'activity', en: 'Lifeguard', fr: 'Maître-nageur' },
  { id: 'a11', cat: 'activity', en: 'Surfing', fr: 'Surf' },
  { id: 'a12', cat: 'activity', en: 'Bowling', fr: 'Bowling' },
  { id: 'a13', cat: 'activity', en: 'Fishing', fr: 'Pêche' },
  { id: 'a14', cat: 'activity', en: 'Karaoke', fr: 'Karaoké' },
  { id: 'a15', cat: 'activity', en: 'Yoga', fr: 'Yoga' },
  { id: 'a16', cat: 'activity', en: 'Scuba Diving', fr: 'Plongée sous-marine' },
  { id: 'a17', cat: 'activity', en: 'Skateboarding', fr: 'Skateboard' },
  { id: 'a18', cat: 'activity', en: 'Baking', fr: 'Pâtisserie' },
  { id: 'a19', cat: 'activity', en: 'Painting', fr: 'Peinture' },
  { id: 'a20', cat: 'activity', en: 'Rock Climbing', fr: 'Escalade' },
  { id: 'a21', cat: 'activity', en: 'Hide and Seek', fr: 'Cache-cache' },
  { id: 'a22', cat: 'activity', en: 'Pillow Fight', fr: 'Bataille d’oreillers' },
  { id: 'a23', cat: 'activity', en: 'Road Trip', fr: 'Road trip' },
  { id: 'a24', cat: 'activity', en: 'Camping', fr: 'Camping' },
  { id: 'a25', cat: 'activity', en: 'Graduation', fr: 'Remise de diplôme' },

  // --- EVERYDAY IDEAS & MOMENTS (20) ---
  { id: 'i01', cat: 'idea', en: 'Brain Freeze', fr: 'Mal de tête glacé' },
  { id: 'i02', cat: 'idea', en: 'Jet Lag', fr: 'Décalage horaire' },
  { id: 'i03', cat: 'idea', en: 'Hangover', fr: 'Gueule de bois' },
  { id: 'i04', cat: 'idea', en: 'First Date', fr: 'Premier rendez-vous' },
  { id: 'i05', cat: 'idea', en: 'Power Cut', fr: 'Panne de courant' },
  { id: 'i06', cat: 'idea', en: 'Parking Ticket', fr: 'Amende de stationnement' },
  { id: 'i07', cat: 'idea', en: 'Midnight Snack', fr: 'Grignotage de minuit' },
  { id: 'i08', cat: 'idea', en: 'Weekend', fr: 'Week-end' },
  { id: 'i09', cat: 'idea', en: 'Snooze Button', fr: 'Bouton snooze' },
  { id: 'i10', cat: 'idea', en: 'Bad Hair Day', fr: 'Mauvaise journée capillaire' },
  { id: 'i11', cat: 'idea', en: 'Rainy Day', fr: 'Jour de pluie' },
  { id: 'i12', cat: 'idea', en: 'Secret Santa', fr: 'Père Noël secret' },
  { id: 'i13', cat: 'idea', en: 'Spring Cleaning', fr: 'Ménage de printemps' },
  { id: 'i14', cat: 'idea', en: 'Coffee Break', fr: 'Pause café' },
  { id: 'i15', cat: 'idea', en: 'Rush Hour', fr: 'Heure de pointe' },
  { id: 'i16', cat: 'idea', en: 'Lucky Charm', fr: 'Porte-bonheur' },
  { id: 'i17', cat: 'idea', en: 'Daydreaming', fr: 'Rêverie' },
  { id: 'i18', cat: 'idea', en: 'Stage Fright', fr: 'Trac' },
  { id: 'i19', cat: 'idea', en: 'Lost Keys', fr: 'Clés perdues' },
  { id: 'i20', cat: 'idea', en: 'Homesick', fr: 'Mal du pays' },
];

// ============================================================================
// CATEGORIZED QUICK-TAP EMOJI KEYBOARD
// ============================================================================
const EMOJI_KEYBOARD = {
  faces: {
    icon: '😀',
    items: [
      '😀', '😂', '😍', '😎', '😱', '😡',
      '😭', '🤯', '🥶', '🥵', '🤢', '😴',
      '🤡', '👻', '💀', '👽', '🤖', '😈',
      '👼', '🤴', '👸', '🧙', '🧛', '🧟',
      '🦸', '🥷', '🕵️', '👮', '👨‍🚀', '🎅',
      '👶', '👴', '💃', '🕺', '👫', '👨‍👩‍👧',
    ],
  },
  animals: {
    icon: '🦁',
    items: [
      '🐶', '🐱', '🐭', '🐰', '🦊', '🐻',
      '🐼', '🐯', '🦁', '🐮', '🐷', '🐸',
      '🐵', '🐔', '🐧', '🐦', '🦉', '🦅',
      '🦇', '🐺', '🐴', '🦄', '🐝', '🦋',
      '🕷️', '🦂', '🐢', '🐍', '🦖', '🦕',
      '🐙', '🦑', '🐠', '🦈', '🐳', '🐘',
    ],
  },
  objects: {
    icon: '🎬',
    items: [
      '👑', '💍', '💎', '💰', '💵', '🔑',
      '🚪', '💣', '🔫', '⚔️', '🛡️', '🪄',
      '🔮', '🎸', '🎤', '🎧', '🎵', '🎬',
      '📺', '📱', '💻', '⌚', '⏰', '💡',
      '📖', '✉️', '🎁', '🎈', '🎉', '🧸',
      '🎩', '👓', '🕶️', '👟', '☂️', '🔍',
    ],
  },
  places: {
    icon: '🌍',
    items: [
      '🌍', '🏝️', '🌋', '🏔️', '🏜️', '🏖️',
      '🏠', '🏰', '🏥', '🏫', '🏨', '🏙️',
      '🌉', '🗽', '🗼', '🎡', '⛺', '🛸',
      '🚀', '✈️', '🚁', '🚢', '⛵', '🚗',
      '🏎️', '🚕', '🚌', '🚂', '🚲', '🛏️',
    ],
  },
  nature: {
    icon: '🔥',
    items: [
      '🔥', '💧', '🌊', '❄️', '☃️', '⚡',
      '🌈', '☀️', '🌙', '⭐', '🌟', '☁️',
      '🌧️', '⛈️', '🌪️', '💨', '🌳', '🌲',
      '🌴', '🌵', '🌹', '🌻', '🍄', '🍁',
      '🪨', '🧊', '☄️', '🌌', '🫧', '🩸',
    ],
  },
  actions: {
    icon: '⚡',
    items: [
      '❤️', '💔', '💛', '💜', '🖤', '💯',
      '💥', '💫', '💤', '💬', '❓', '❗',
      '👀', '👁️', '👂', '👅', '👄', '🧠',
      '💪', '🦵', '🦶', '✋', '👍', '👎',
      '👏', '🙏', '🤝', '🏃', '🏊', '🥊',
      '⬆️', '⬇️', '⬅️', '➡️', '🔄', '🚫',
    ],
  },
  food: {
    icon: '🍕',
    items: [
      '🍰', '🎂', '🍪', '🍩', '🍫', '🍬',
      '🍭', '🍦', '🍕', '🍔', '🍟', '🌭',
      '🌮', '🍿', '🧀', '🥚', '🥓', '🍖',
      '🍗', '🍎', '🍌', '🍓', '🍒', '🌶️',
      '🥔', '🌽', '🍞', '🥛', '☕', '🍺',
    ],
  },
};

const MAX_EMOJIS = 16;
const USED_PROMPTS_KEY = 'emojirush_used_prompts_v2';
const COOLDOWN_MS = 4000;
const MAX_REROLLS = 2;

const CAT_COLORS = {
  thing: { bg: 'rgba(255, 77, 109, 0.2)', border: 'rgba(255, 77, 109, 0.5)', text: '#ff8fa3' },
  food: { bg: 'rgba(245, 158, 11, 0.2)', border: 'rgba(245, 158, 11, 0.5)', text: '#fcd34d' },
  place: { bg: 'rgba(56, 189, 248, 0.2)', border: 'rgba(56, 189, 248, 0.5)', text: '#7dd3fc' },
  activity: { bg: 'rgba(139, 92, 246, 0.2)', border: 'rgba(139, 92, 246, 0.5)', text: '#c4b5fd' },
  idea: { bg: 'rgba(16, 185, 129, 0.2)', border: 'rgba(16, 185, 129, 0.5)', text: '#6ee7b7' },
};

// ============================================================================
// HELPERS
// ============================================================================
function splitGraphemes(str) {
  if (!str) return [];
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
    return Array.from(seg.segment(str), (s) => s.segment);
  }
  return Array.from(str);
}

function extractEmojisOnly(str) {
  const graphemes = splitGraphemes(str);
  let emojiRe = null;
  try {
    emojiRe = new RegExp('[\\p{Extended_Pictographic}\\p{Regional_Indicator}]', 'u');
  } catch {
    emojiRe = null;
  }
  return graphemes.filter((g) => {
    const trimmed = g.trim();
    if (!trimmed) return false;
    if (emojiRe) {
      return emojiRe.test(trimmed);
    }
    // Fallback for runtimes without Unicode property escapes: reject ASCII & Latin accented letters
    if (/^[\u0000-\u024F\u1E00-\u1EFF]+$/.test(trimmed)) return false;
    return true;
  });
}

function pickPromptsWithAntiRepeat(count) {
  let used = [];
  try {
    const raw = localStorage.getItem(USED_PROMPTS_KEY);
    if (raw) used = JSON.parse(raw);
    if (!Array.isArray(used)) used = [];
  } catch {
    used = [];
  }

  const usedSet = new Set(used);
  let pool = PROMPTS.filter((p) => !usedSet.has(p.id));

  // If not enough fresh prompts, reset history and use all
  if (pool.length < count + MAX_REROLLS * 3) {
    pool = [...PROMPTS];
    used = [];
  }

  // Fisher-Yates shuffle
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const picked = shuffled.slice(0, count);
  const reserve = shuffled.slice(count, count + 20);

  try {
    const nextUsed = [...used, ...picked.map((p) => p.id)].slice(-PROMPTS.length);
    localStorage.setItem(USED_PROMPTS_KEY, JSON.stringify(nextUsed));
  } catch {
    // ignore storage errors
  }

  return { picked, reserve };
}

function getPromptById(id) {
  return PROMPTS.find((p) => p.id === id) || PROMPTS[0];
}

// ============================================================================
// WEB AUDIO SFX SYNTHESIZER
// ============================================================================
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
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

  pop(index = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 380 + (index % 8) * 55;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  buzzIn() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.22, now + i * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.26);
    });
  }

  correct() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.55 : 0.22));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (i === 3 ? 0.58 : 0.25));
    });
  }

  wrong() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [195, 148].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.85, t + 0.13);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  tick(urgent = false) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 920 : 640, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(urgent ? 0.12 : 0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  gameOver() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.44];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + times[i];
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (i === 4 ? 0.7 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + (i === 4 ? 0.75 : 0.2));
    });
  }
}

const sfx = new SoundFX();

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function EmojiRush({
  role = 'host',
  roomCode = 'DEMO',
  players = [],
  me = null,
  settings = {},
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
}) {
  const L = I18N[lang] || I18N.en;
  const cleanRoom = (roomCode || 'DEMO').toUpperCase().trim();
  const statePath = `lobbies/${cleanRoom}/gameState_emojirush`;
  const inboxPath = `lobbies/${cleanRoom}/gameInbox_emojirush`;

  const totalRounds = Math.max(1, Number(settings?.rounds) || 8);
  const roundSeconds = Math.max(15, Number(settings?.roundSeconds) || 60);

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Phone-specific local UI state
  const [kbTab, setKbTab] = useState('faces');
  const [nativeInput, setNativeInput] = useState('');
  const [inputWarning, setInputWarning] = useState('');
  const [guessText, setGuessText] = useState('');
  const [localEmojis, setLocalEmojis] = useState([]);
  const [buzzPending, setBuzzPending] = useState(false);

  // Refs for authoritative Host logic
  const stateRef = useRef(null);
  const processedInboxRef = useRef(new Set());
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const prevSfxNonceRef = useRef(0);
  const prevEmojiCountRef = useRef(0);
  const lastTickSecRef = useRef(null);
  const playersRef = useRef(players);
  playersRef.current = players;

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  const toggleMute = () => {
    setMuted((m) => {
      sfx.muted = !m;
      return !m;
    });
  };

  // ==========================================================================
  // HOST: CREATE / START NEW GAME
  // ==========================================================================
  const startNewGame = useCallback(async () => {
    const pList = playersRef.current || [];
    const { picked, reserve } = pickPromptsWithAntiRepeat(totalRounds);
    const initialScores = {};
    pList.forEach((p) => {
      initialScores[p.id] = 0;
    });

    const firstClueGiver = pList[0]?.id || '';
    const gameId = `er_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    currentGameIdRef.current = gameId;
    const now = Date.now();

    const initialState = {
      gameId,
      phase: 'ROUND_INTRO',
      roundIndex: 0,
      totalRounds,
      roundSeconds,
      promptIds: picked.map((p) => p.id),
      reservePromptIds: reserve.map((p) => p.id),
      currentPromptId: picked[0]?.id || PROMPTS[0].id,
      clueGiverId: firstClueGiver,
      emojis: [],
      rerollsUsed: 0,
      scores: initialScores,
      phaseEndsAt: now + 2600,
      remainingSeconds: roundSeconds,
      buzzedPlayerId: null,
      buzzedGuess: '',
      wrongAttempts: [],
      cooldowns: {},
      revealOutcome: null,
      roundWinnerId: null,
      sfxEvent: { type: 'start', nonce: 1 },
      updatedAt: now,
    };

    processedInboxRef.current = new Set();
    await remove(ref(db, inboxPath)).catch(() => {});
    await set(ref(db, statePath), sanitizeForRtdb(initialState)).catch(() => {});
  }, [inboxPath, statePath, totalRounds, roundSeconds]);

  // Initialize game on Host mount
  useEffect(() => {
    if (role !== 'host') return;
    startNewGame();
  }, [role, startNewGame]);

  // ==========================================================================
  // SUBSCRIBE TO GAME STATE (BOTH HOST & PLAYER)
  // ==========================================================================
  useEffect(() => {
    const r = ref(db, statePath);
    const unsub = onValue(r, (snap) => {
      const val = snap.val();
      if (val) {
        setGameState(val);
      }
    });
    return () => unsub();
  }, [statePath]);

  // Sync local phone inputs when round changes
  const curRoundKey = `${gameState?.gameId}_${gameState?.roundIndex}_${gameState?.currentPromptId}`;
  useEffect(() => {
    setGuessText('');
    setNativeInput('');
    setInputWarning('');
  }, [curRoundKey]);

  // Keep clue-giver localEmojis synced only on round/prompt/game change (avoid RTDB echo clobber)
  useEffect(() => {
    if (!gameState) return;
    setLocalEmojis(Array.isArray(gameState.emojis) ? gameState.emojis : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.gameId, gameState?.roundIndex, gameState?.currentPromptId]);

  // Reset buzzPending and clear guessText when phase or wrongAttempts changes
  useEffect(() => {
    setBuzzPending(false);
    if ((gameState?.wrongAttempts?.length || 0) > 0) {
      setGuessText('');
    }
  }, [gameState?.phase, gameState?.wrongAttempts?.length, gameState?.roundIndex, gameState?.gameId]);

  // ==========================================================================
  // SFX REACTIONS (HOST + PLAYERS)
  // ==========================================================================
  useEffect(() => {
    if (!gameState) return;
    const ev = gameState.sfxEvent;
    if (ev && ev.nonce && ev.nonce !== prevSfxNonceRef.current) {
      prevSfxNonceRef.current = ev.nonce;
      if (ev.type === 'buzz') sfx.buzzIn();
      else if (ev.type === 'correct') sfx.correct();
      else if (ev.type === 'wrong') sfx.wrong();
      else if (ev.type === 'timeout') sfx.wrong();
      else if (ev.type === 'gameover') sfx.gameOver();
    }
  }, [gameState?.sfxEvent?.nonce]);

  // Pop SFX when a new emoji tile appears on main screen
  useEffect(() => {
    const count = Array.isArray(gameState?.emojis) ? gameState.emojis.length : 0;
    if (count > prevEmojiCountRef.current) {
      sfx.pop(count - 1);
    }
    prevEmojiCountRef.current = count;
  }, [gameState?.emojis?.length]);

  // ==========================================================================
  // HOST: WRITE STATE HELPER
  // ==========================================================================
  const writeState = useCallback(
    (next) => {
      stateRef.current = next;
      set(ref(db, statePath), sanitizeForRtdb(next)).catch(() => {});
    },
    [statePath]
  );

  // Host: assign first player as clueGiverId if game started before players joined
  useEffect(() => {
    if (role !== 'host' || !gameState) return;
    if (!gameState.clueGiverId && players.length > 0 && players[0]?.id) {
      writeState({
        ...gameState,
        clueGiverId: players[0].id,
        updatedAt: Date.now(),
      });
    }
  }, [role, gameState, players, writeState]);

  // ==========================================================================
  // HOST: JUDGE VERDICT & ROUND TRANSITIONS
  // ==========================================================================
  const handleJudge = useCallback(
    (verdict) => {
      const cur = stateRef.current;
      if (!cur || cur.phase !== 'BUZZED') return;
      const now = Date.now();
      const nextNonce = (cur.sfxEvent?.nonce || 0) + 1;

      if (verdict === 'correct') {
        const nextScores = { ...(cur.scores || {}) };
        const guesserId = cur.buzzedPlayerId;
        const clueId = cur.clueGiverId;
        if (guesserId) nextScores[guesserId] = (nextScores[guesserId] || 0) + 150;
        if (clueId) nextScores[clueId] = (nextScores[clueId] || 0) + 100;

        writeState({
          ...cur,
          phase: 'ROUND_REVEAL',
          scores: nextScores,
          revealOutcome: 'correct',
          roundWinnerId: guesserId,
          sfxEvent: { type: 'correct', nonce: nextNonce },
          updatedAt: now,
        });
      } else {
        const wrongAttempts = Array.isArray(cur.wrongAttempts) ? [...cur.wrongAttempts] : [];
        if (cur.buzzedPlayerId) {
          wrongAttempts.push({
            playerId: cur.buzzedPlayerId,
            guess: cur.buzzedGuess || '',
            at: now,
          });
        }
        const cooldowns = { ...(cur.cooldowns || {}) };
        if (cur.buzzedPlayerId) {
          cooldowns[cur.buzzedPlayerId] = now + COOLDOWN_MS;
        }
        const rem = Math.max(3, Number(cur.remainingSeconds) || 10);

        writeState({
          ...cur,
          phase: 'CLUEING',
          buzzedPlayerId: null,
          buzzedGuess: '',
          wrongAttempts,
          cooldowns,
          phaseEndsAt: now + rem * 1000,
          remainingSeconds: rem,
          sfxEvent: { type: 'wrong', nonce: nextNonce },
          updatedAt: now,
        });
      }
    },
    [writeState]
  );

  const handleRevealEarly = useCallback(() => {
    const cur = stateRef.current;
    if (!cur || (cur.phase !== 'CLUEING' && cur.phase !== 'BUZZED')) return;
    const now = Date.now();
    const nextNonce = (cur.sfxEvent?.nonce || 0) + 1;
    writeState({
      ...cur,
      phase: 'ROUND_REVEAL',
      buzzedPlayerId: null,
      revealOutcome: 'revealed',
      roundWinnerId: null,
      sfxEvent: { type: 'timeout', nonce: nextNonce },
      updatedAt: now,
    });
  }, [writeState]);

  const handleBeginClueing = useCallback(() => {
    const cur = stateRef.current;
    if (!cur || cur.phase !== 'ROUND_INTRO') return;
    const now = Date.now();
    writeState({
      ...cur,
      phase: 'CLUEING',
      phaseEndsAt: now + cur.roundSeconds * 1000,
      remainingSeconds: cur.roundSeconds,
      updatedAt: now,
    });
  }, [writeState]);

  const handleNextRound = useCallback(() => {
    const cur = stateRef.current;
    if (!cur) return;
    const now = Date.now();
    const nextIdx = cur.roundIndex + 1;
    const nextNonce = (cur.sfxEvent?.nonce || 0) + 1;

    if (nextIdx >= cur.totalRounds) {
      writeState({
        ...cur,
        phase: 'GAME_OVER',
        sfxEvent: { type: 'gameover', nonce: nextNonce },
        updatedAt: now,
      });
      return;
    }

    const pList = playersRef.current || [];
    const nextClueGiver = pList.length ? pList[nextIdx % pList.length].id : cur.clueGiverId;
    const promptIds = Array.isArray(cur.promptIds) ? cur.promptIds : [];
    const nextPromptId = promptIds[nextIdx] || PROMPTS[nextIdx % PROMPTS.length].id;

    writeState({
      ...cur,
      phase: 'ROUND_INTRO',
      roundIndex: nextIdx,
      currentPromptId: nextPromptId,
      clueGiverId: nextClueGiver,
      emojis: [],
      rerollsUsed: 0,
      phaseEndsAt: now + 2600,
      remainingSeconds: cur.roundSeconds,
      buzzedPlayerId: null,
      buzzedGuess: '',
      wrongAttempts: [],
      cooldowns: {},
      revealOutcome: null,
      roundWinnerId: null,
      updatedAt: now,
    });
  }, [writeState]);

  // ==========================================================================
  // HOST: PROCESS PLAYER INBOX ACTIONS
  // ==========================================================================
  useEffect(() => {
    if (role !== 'host') return;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, (snap) => {
      const key = snap.key;
      if (!key || processedInboxRef.current.has(key)) return;
      processedInboxRef.current.add(key);

      const action = snap.val();
      // Clean up processed action
      remove(ref(db, `${inboxPath}/${key}`)).catch(() => {});

      const cur = stateRef.current;
      if (!cur || !action || !action.type) return;
      const now = Date.now();

      if (action.type === 'SET_EMOJIS') {
        if (cur.phase !== 'CLUEING' && cur.phase !== 'ROUND_INTRO') return;
        if (action.playerId !== cur.clueGiverId) return;
        const clean = Array.isArray(action.emojis) ? action.emojis.slice(0, MAX_EMOJIS) : [];
        writeState({
          ...cur,
          emojis: clean,
          updatedAt: now,
        });
      } else if (action.type === 'REROLL_PROMPT') {
        if (cur.phase !== 'CLUEING') return;
        if (action.playerId !== cur.clueGiverId) return;
        if ((cur.rerollsUsed || 0) >= MAX_REROLLS) return;
        const reserve = Array.isArray(cur.reservePromptIds) ? [...cur.reservePromptIds] : [];
        const replacement = reserve.shift() || PROMPTS[Math.floor(Math.random() * PROMPTS.length)].id;
        writeState({
          ...cur,
          currentPromptId: replacement,
          reservePromptIds: reserve,
          emojis: [],
          rerollsUsed: (cur.rerollsUsed || 0) + 1,
          phaseEndsAt: now + cur.roundSeconds * 1000,
          remainingSeconds: cur.roundSeconds,
          wrongAttempts: [],
          cooldowns: {},
          updatedAt: now,
        });
      } else if (action.type === 'BUZZ') {
        if (cur.phase !== 'CLUEING') return;
        if (!action.playerId || action.playerId === cur.clueGiverId) return;
        const cd = cur.cooldowns?.[action.playerId] || 0;
        if (cd > now) return;

        const rem = Math.max(1, Math.ceil(((cur.phaseEndsAt || now) - now) / 1000));
        const nextNonce = (cur.sfxEvent?.nonce || 0) + 1;
        writeState({
          ...cur,
          phase: 'BUZZED',
          buzzedPlayerId: action.playerId,
          buzzedGuess: (action.guess || '').trim().slice(0, 80),
          remainingSeconds: rem,
          sfxEvent: { type: 'buzz', nonce: nextNonce },
          updatedAt: now,
        });
      } else if (action.type === 'JUDGE') {
        if (cur.phase !== 'BUZZED') return;
        if (action.playerId !== cur.clueGiverId) return;
        handleJudge(action.verdict === 'correct' ? 'correct' : 'wrong');
      }
    });

    return () => unsub();
  }, [role, inboxPath, writeState, handleJudge]);

  // ==========================================================================
  // TIMER LOOP (SMOOTH UI TICK + HOST PHASE TIMEOUTS)
  // ==========================================================================
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      const cur = stateRef.current;
      if (!cur) return;

      if (role === 'host') {
        if (cur.phase === 'ROUND_INTRO' && cur.phaseEndsAt && now >= cur.phaseEndsAt) {
          handleBeginClueing();
        } else if (cur.phase === 'CLUEING' && cur.phaseEndsAt) {
          const secsLeft = Math.ceil((cur.phaseEndsAt - now) / 1000);
          if (secsLeft <= 10 && secsLeft > 0 && lastTickSecRef.current !== secsLeft) {
            lastTickSecRef.current = secsLeft;
            sfx.tick(secsLeft <= 5);
          }
          if (now >= cur.phaseEndsAt) {
            lastTickSecRef.current = null;
            const nextNonce = (cur.sfxEvent?.nonce || 0) + 1;
            writeState({
              ...cur,
              phase: 'ROUND_REVEAL',
              remainingSeconds: 0,
              revealOutcome: 'timeout',
              roundWinnerId: null,
              sfxEvent: { type: 'timeout', nonce: nextNonce },
              updatedAt: now,
            });
          }
        }
      }
    }, 200);
    return () => clearInterval(id);
  }, [role, handleBeginClueing, writeState]);

  // ==========================================================================
  // AWARD TROPHY POINTS ONCE ON GAME_OVER (HOST)
  // ==========================================================================
  const rankedPlayers = useMemo(() => {
    const scores = gameState?.scores || {};
    return [...players]
      .map((p) => ({
        ...p,
        score: scores[p.id] || 0,
      }))
      .sort((a, b) => b.score - a.score);
  }, [players, gameState?.scores]);

  useEffect(() => {
    if (role !== 'host') return;
    if (gameState?.phase !== 'GAME_OVER') return;
    if (!gameState.gameId || gameState.gameId !== currentGameIdRef.current) return;
    if (awardedGameIdRef.current === gameState.gameId) return;
    awardedGameIdRef.current = gameState.gameId;

    if (typeof onAwardPoints === 'function' && rankedPlayers.length > 0) {
      const trophyScale = [3, 2, 1];
      const entries = rankedPlayers.slice(0, 3).map((p, idx) => ({
        name: p.name,
        color: p.color,
        points: trophyScale[idx],
        win: idx === 0,
      }));
      onAwardPoints(entries);
    }
  }, [role, gameState?.phase, gameState?.gameId, rankedPlayers, onAwardPoints]);

  // ==========================================================================
  // PLAYER: SEND ACTION TO INBOX
  // ==========================================================================
  const sendAction = useCallback(
    (payload) => {
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          ...payload,
          playerId: me?.id || '',
          at: Date.now(),
        })
      ).catch(() => {});
    },
    [inboxPath, me?.id]
  );

  // Clue-Giver emoji helpers
  const pushEmojiUpdate = (nextArr) => {
    const trimmed = nextArr.slice(0, MAX_EMOJIS);
    setLocalEmojis(trimmed);
    sendAction({ type: 'SET_EMOJIS', emojis: trimmed });
  };

  const handleTapEmoji = (emoji) => {
    if (localEmojis.length >= MAX_EMOJIS) return;
    sfx.pop(localEmojis.length);
    pushEmojiUpdate([...localEmojis, emoji]);
  };

  const handleBackspaceEmoji = () => {
    if (!localEmojis.length) return;
    pushEmojiUpdate(localEmojis.slice(0, -1));
  };

  const handleClearEmojis = () => {
    if (!localEmojis.length) return;
    pushEmojiUpdate([]);
  };

  const handleNativeInputChange = (e) => {
    const val = e.target.value;
    if (!val) {
      setNativeInput('');
      return;
    }
    const extracted = extractEmojisOnly(val);
    if (extracted.length === 0) {
      setInputWarning(L.emojisOnly);
      setTimeout(() => setInputWarning(''), 1800);
      setNativeInput('');
      return;
    }
    setInputWarning('');
    const next = [...localEmojis, ...extracted].slice(0, MAX_EMOJIS);
    sfx.pop(next.length - 1);
    pushEmojiUpdate(next);
    setNativeInput('');
  };

  // ==========================================================================
  // DERIVED DISPLAY VALUES
  // ==========================================================================
  const currentPrompt = getPromptById(gameState?.currentPromptId);
  const promptText = lang === 'fr' ? currentPrompt.fr : currentPrompt.en;
  const altPromptText = lang === 'fr' ? currentPrompt.en : currentPrompt.fr;
  const catStyle = CAT_COLORS[currentPrompt.cat] || CAT_COLORS.movie;
  const catLabel = L.cats[currentPrompt.cat] || L.cats.movie;

  const getPlayer = (pid) => players.find((p) => p.id === pid) || { id: pid, name: 'Player', color: '#ff4d6d' };
  const clueGiver = getPlayer(gameState?.clueGiverId);
  const buzzedPlayer = gameState?.buzzedPlayerId ? getPlayer(gameState.buzzedPlayerId) : null;
  const roundWinner = gameState?.roundWinnerId ? getPlayer(gameState.roundWinnerId) : null;

  const liveEmojis = Array.isArray(gameState?.emojis) ? gameState.emojis : [];
  const wrongAttempts = Array.isArray(gameState?.wrongAttempts) ? gameState.wrongAttempts : [];

  const displaySeconds = useMemo(() => {
    if (!gameState) return roundSeconds;
    if (gameState.phase === 'CLUEING' && gameState.phaseEndsAt) {
      return Math.max(0, Math.ceil((gameState.phaseEndsAt - nowMs) / 1000));
    }
    return Math.max(0, Number(gameState.remainingSeconds) || 0);
  }, [gameState, nowMs, roundSeconds]);

  const timerPct = Math.min(100, Math.max(0, (displaySeconds / (gameState?.roundSeconds || roundSeconds)) * 100));
  const timerState = displaySeconds <= 10 ? 'danger' : displaySeconds <= 20 ? 'warn' : 'ok';

  // ==========================================================================
  // LOADING STATE
  // ==========================================================================
  if (!gameState) {
    return (
      <div className="er-root">
        <style>{STYLES}</style>
        <div className="er-loading">
          <div className="er-spinner">⚡</div>
          <p>{L.title}...</p>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // HOST (PROJECTOR) VIEW
  // ==========================================================================
  if (role === 'host') {
    return (
      <div className="er-root er-host">
        <style>{STYLES}</style>

        {/* Top Bar */}
        <header className="er-topbar">
          <div className="er-topbar-left">
            <button className="er-btn-ghost" onClick={onReturnToLobby}>
              <ArrowLeft size={18} /> {L.backToLobby}
            </button>
            <div className="er-brand">
              <span className="er-brand-icon">⚡</span>
              <span>{L.title}</span>
            </div>
          </div>

          <div className="er-topbar-center">
            {gameState.phase !== 'GAME_OVER' && (
              <div className="er-round-pill">
                {L.round} <strong>{gameState.roundIndex + 1}</strong> {L.of} {gameState.totalRounds}
              </div>
            )}
          </div>

          <div className="er-topbar-right">
            <div className="er-room-pill">{cleanRoom}</div>
            <button className="er-icon-btn" onClick={toggleMute} title={muted ? 'Unmute' : 'Mute'}>
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </header>

        {/* Main Stage */}
        <main className="er-host-stage">
          {players.length === 0 && (
            <div className="er-center-card">
              <h2>{L.noPlayers}</h2>
            </div>
          )}

          {/* PHASE: ROUND_INTRO */}
          {players.length > 0 && gameState.phase === 'ROUND_INTRO' && (
            <div className="er-center-card er-intro-card">
              <div className="er-kicker">{L.getReady}</div>
              <div className="er-intro-round">
                {L.round} {gameState.roundIndex + 1} / {gameState.totalRounds}
              </div>
              <div className="er-intro-giver" style={{ '--pcolor': clueGiver.color || '#ff4d6d' }}>
                <span className="er-avatar-dot" style={{ background: clueGiver.color || '#ff4d6d' }} />
                <span>{clueGiver.name}</span>
              </div>
              <p className="er-intro-sub">{L.upNextClue}</p>
              <button className="er-btn-primary" onClick={handleBeginClueing}>
                {L.skipIntro} <ChevronRight size={18} />
              </button>
            </div>
          )}

          {/* PHASE: CLUEING or BUZZED */}
          {players.length > 0 && (gameState.phase === 'CLUEING' || gameState.phase === 'BUZZED') && (
            <div className="er-play-stage">
              {/* Top Meta Strip: Clue-Giver, Category, Timer */}
              <div className="er-meta-row">
                <div className="er-giver-chip">
                  <span className="er-avatar-dot" style={{ background: clueGiver.color || '#ff4d6d' }} />
                  <span className="er-giver-label">{L.clueGiver}:</span>
                  <strong>{clueGiver.name}</strong>
                </div>

                <div
                  className="er-cat-badge"
                  style={{ background: catStyle.bg, borderColor: catStyle.border, color: catStyle.text }}
                >
                  {catLabel}
                </div>

                <div className={`er-timer-box ${timerState} ${gameState.phase === 'BUZZED' ? 'paused' : ''}`}>
                  <Clock size={22} />
                  <span className="er-timer-num">{displaySeconds}s</span>
                </div>
              </div>

              {/* Timer Progress Bar */}
              <div className="er-timer-track">
                <div
                  className={`er-timer-fill ${timerState}`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>

              {/* Giant Glowing Emoji Tiles */}
              <div className="er-emoji-board">
                {liveEmojis.length === 0 ? (
                  <div className="er-emoji-empty">
                    <div className="er-empty-dots">
                      <span>🤔</span>
                      <span>✨</span>
                      <span>🎬</span>
                    </div>
                    <p>{L.craftingClues}</p>
                  </div>
                ) : (
                  <div className="er-emoji-tiles">
                    {liveEmojis.map((em, i) => (
                      <div key={`${i}_${em}`} className="er-emoji-tile" style={{ animationDelay: `${Math.min(i * 30, 180)}ms` }}>
                        {em}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Wrong Guesses Log */}
              {wrongAttempts.length > 0 && gameState.phase === 'CLUEING' && (
                <div className="er-wrong-strip">
                  <span className="er-wrong-label">{L.wrongGuesses}:</span>
                  {wrongAttempts.slice(-5).map((wa, idx) => {
                    const wp = getPlayer(wa.playerId);
                    return (
                      <span key={idx} className="er-wrong-pill">
                        <span className="er-mini-dot" style={{ background: wp.color }} />
                        {wp.name}
                        {wa.guess ? `: "${wa.guess}"` : ' ✕'}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* BUZZED OVERLAY CARD */}
              {gameState.phase === 'BUZZED' && buzzedPlayer && (
                <div className="er-buzz-banner" style={{ '--bcolor': buzzedPlayer.color || '#ff4d6d' }}>
                  <div className="er-buzz-top">
                    <Zap size={32} className="er-buzz-bolt" />
                    <span className="er-buzz-name">{buzzedPlayer.name}</span>
                    <span className="er-buzz-tag">{L.buzzedBanner}</span>
                  </div>
                  {gameState.buzzedGuess ? (
                    <div className="er-buzz-guess">“{gameState.buzzedGuess}”</div>
                  ) : (
                    <div className="er-buzz-shout">{L.shoutGuess}</div>
                  )}
                  <div className="er-judge-actions">
                    <button className="er-btn-correct" onClick={() => handleJudge('correct')}>
                      <Check size={24} />
                      <div>
                        <div>{L.correctBtn}</div>
                        <small>{L.correctPts}</small>
                      </div>
                    </button>
                    <button className="er-btn-wrong" onClick={() => handleJudge('wrong')}>
                      <X size={24} />
                      <div>
                        <div>{L.wrongBtn}</div>
                        <small>{L.wrongSub}</small>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Host Early Reveal Button */}
              {gameState.phase === 'CLUEING' && (
                <div className="er-host-footer-actions">
                  <button className="er-btn-subtle" onClick={handleRevealEarly}>
                    <Eye size={16} /> {L.giveUp}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* PHASE: ROUND_REVEAL */}
          {players.length > 0 && gameState.phase === 'ROUND_REVEAL' && (
            <div className="er-center-card er-reveal-card">
              <div className={`er-reveal-badge ${gameState.revealOutcome === 'correct' ? 'win' : 'miss'}`}>
                {gameState.revealOutcome === 'correct'
                  ? `🎉 ${L.nailedIt}`
                  : gameState.revealOutcome === 'timeout'
                    ? `⏰ ${L.timesUp}`
                    : `👀 ${L.revealedEarly}`}
              </div>

              <div className="er-reveal-label">{L.roundReveal}</div>
              <h1 className="er-reveal-answer">{promptText}</h1>
              {altPromptText !== promptText && (
                <div className="er-reveal-alt">({altPromptText})</div>
              )}

              {liveEmojis.length > 0 && (
                <div className="er-reveal-emojis">
                  {liveEmojis.map((em, i) => (
                    <span key={i} className="er-reveal-emoji-chip">{em}</span>
                  ))}
                </div>
              )}

              {gameState.revealOutcome === 'correct' && roundWinner && (
                <div className="er-points-award-row">
                  <div className="er-award-pill winner">
                    <span className="er-avatar-dot" style={{ background: roundWinner.color }} />
                    <strong>{roundWinner.name}</strong>
                    <span className="er-pts-plus">+150</span>
                  </div>
                  <div className="er-award-pill giver">
                    <span className="er-avatar-dot" style={{ background: clueGiver.color }} />
                    <strong>{clueGiver.name}</strong>
                    <span className="er-pts-plus">+100</span>
                  </div>
                </div>
              )}

              <button className="er-btn-primary er-btn-lg" onClick={handleNextRound}>
                {gameState.roundIndex + 1 >= gameState.totalRounds ? (
                  <>
                    <Trophy size={20} /> {L.finalResults}
                  </>
                ) : (
                  <>
                    {L.nextRound} <ChevronRight size={20} />
                  </>
                )}
              </button>
            </div>
          )}

          {/* PHASE: GAME_OVER */}
          {gameState.phase === 'GAME_OVER' && (
            <div className="er-center-card er-gameover-card">
              <div className="er-kicker">
                <Trophy size={16} /> {L.gameOver}
              </div>

              <div className="er-podium">
                {rankedPlayers.slice(0, 3).map((p, idx) => {
                  const medals = ['🥇', '🥈', '🥉'];
                  const trophies = ['+3 🏆', '+2 🏆', '+1 🏆'];
                  return (
                    <div key={p.id} className={`er-podium-slot rank-${idx + 1}`}>
                      <div className="er-podium-medal">{medals[idx]}</div>
                      <div className="er-podium-name" style={{ color: idx === 0 ? '#fde047' : '#fff' }}>
                        <span className="er-avatar-dot" style={{ background: p.color }} />
                        {p.name}
                      </div>
                      <div className="er-podium-score">
                        {p.score} {L.pts}
                      </div>
                      <div className="er-podium-trophy">{trophies[idx]}</div>
                    </div>
                  );
                })}
              </div>

              {rankedPlayers.length > 3 && (
                <div className="er-other-ranks">
                  {rankedPlayers.slice(3).map((p, i) => (
                    <div key={p.id} className="er-other-rank-row">
                      <span>#{i + 4}</span>
                      <span className="er-avatar-dot" style={{ background: p.color }} />
                      <span className="er-other-name">{p.name}</span>
                      <strong>
                        {p.score} {L.pts}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              <div className="er-trophy-note">
                <Sparkles size={15} /> {L.trophiesAwarded}
              </div>

              <div className="er-gameover-actions">
                <button className="er-btn-primary er-btn-lg" onClick={startNewGame}>
                  <RotateCcw size={18} /> {L.playAgain}
                </button>
                <button className="er-btn-ghost er-btn-lg" onClick={onReturnToLobby}>
                  <ArrowLeft size={18} /> {L.backToLobby}
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Bottom Live Scoreboard Strip */}
        {gameState.phase !== 'GAME_OVER' && rankedPlayers.length > 0 && (
          <footer className="er-scoreboard-bar">
            {rankedPlayers.map((p, idx) => {
              const isGiver = p.id === gameState.clueGiverId;
              const isBuzzed = p.id === gameState.buzzedPlayerId;
              return (
                <div
                  key={p.id}
                  className={`er-score-chip ${isGiver ? 'is-giver' : ''} ${isBuzzed ? 'is-buzzed' : ''}`}
                >
                  {idx === 0 && p.score > 0 && <Crown size={14} className="er-crown" />}
                  <span className="er-avatar-dot" style={{ background: p.color || '#ff4d6d' }} />
                  <span className="er-score-name">{p.name}</span>
                  {isGiver && <span className="er-role-tag">🎭</span>}
                  <strong className="er-score-val">{p.score}</strong>
                </div>
              );
            })}
          </footer>
        )}
      </div>
    );
  }

  // ==========================================================================
  // PLAYER (PHONE) VIEW
  // ==========================================================================
  const isClueGiver = me?.id && me.id === gameState.clueGiverId;
  const isMeBuzzed = me?.id && me.id === gameState.buzzedPlayerId;
  const myCooldownUntil = (me?.id && gameState.cooldowns?.[me.id]) || 0;
  const cooldownLeft = Math.max(0, Math.ceil((myCooldownUntil - nowMs) / 1000));
  const rerollsRemaining = Math.max(0, MAX_REROLLS - (gameState.rerollsUsed || 0));
  const myScore = (me?.id && gameState.scores?.[me.id]) || 0;

  return (
    <div className="er-root er-phone">
      <style>{STYLES}</style>

      {/* Compact Phone Header */}
      <header className="er-phone-header">
        <div className="er-phone-me">
          <span className="er-avatar-dot" style={{ background: me?.color || '#ff4d6d' }} />
          <strong>{me?.name || 'Player'}</strong>
          <span className="er-phone-score">
            {myScore} {L.pts}
          </span>
        </div>
        <div className="er-phone-right">
          <span className="er-phone-round">
            {gameState.roundIndex + 1}/{gameState.totalRounds}
          </span>
          <button className="er-icon-btn sm" onClick={toggleMute}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      <main className="er-phone-body">
        {/* PHASE: ROUND_INTRO */}
        {gameState.phase === 'ROUND_INTRO' && (
          <div className="er-phone-center">
            <div className="er-kicker">{L.getReady}</div>
            <h2 className="er-phone-title">
              {L.round} {gameState.roundIndex + 1} / {gameState.totalRounds}
            </h2>
            {isClueGiver ? (
              <div className="er-phone-alert-card highlight">
                <div className="er-big-emoji">🎭</div>
                <p>{L.youAreUpNext}</p>
              </div>
            ) : (
              <div className="er-phone-alert-card">
                <div className="er-big-emoji">⚡</div>
                <p>
                  <strong>{clueGiver.name}</strong> {L.upNextClue}
                </p>
              </div>
            )}
          </div>
        )}

        {/* PHASE: CLUEING / BUZZED — CLUE-GIVER PHONE */}
        {(gameState.phase === 'CLUEING' || gameState.phase === 'BUZZED') && isClueGiver && (
          <div className="er-giver-phone">
            {/* Secret Prompt Card */}
            <div className="er-secret-card">
              <div className="er-secret-top">
                <span
                  className="er-cat-badge sm"
                  style={{ background: catStyle.bg, borderColor: catStyle.border, color: catStyle.text }}
                >
                  {catLabel}
                </span>
                <span className={`er-timer-pill ${timerState}`}>
                  <Clock size={14} /> {displaySeconds}s
                </span>
              </div>

              <div className="er-secret-label">{L.secretPrompt}</div>
              <div className="er-secret-word">{promptText}</div>

              {gameState.phase === 'CLUEING' && rerollsRemaining > 0 && (
                <button
                  className="er-reroll-btn"
                  onClick={() => sendAction({ type: 'REROLL_PROMPT' })}
                >
                  <Shuffle size={13} /> {L.reroll} ({rerollsRemaining} {L.rerollsLeft})
                </button>
              )}
            </div>

            {/* If someone buzzed in: SHOW JUDGING CONTROLS */}
            {gameState.phase === 'BUZZED' && buzzedPlayer ? (
              <div className="er-phone-judge-card" style={{ '--bcolor': buzzedPlayer.color || '#ff4d6d' }}>
                <div className="er-judge-who">
                  <Zap size={22} />
                  <span>{buzzedPlayer.name}</span> {L.buzzedBanner}
                </div>
                {gameState.buzzedGuess && (
                  <div className="er-phone-guess-quote">“{gameState.buzzedGuess}”</div>
                )}
                <p className="er-judge-q">{L.judgeTitle}</p>
                <div className="er-phone-judge-btns">
                  <button
                    className="er-btn-correct full"
                    onClick={() => sendAction({ type: 'JUDGE', verdict: 'correct' })}
                  >
                    <Check size={24} /> {L.correctBtn}
                  </button>
                  <button
                    className="er-btn-wrong full"
                    onClick={() => sendAction({ type: 'JUDGE', verdict: 'wrong' })}
                  >
                    <X size={24} /> {L.wrongBtn}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Live Emoji Preview Strip + Backspace / Clear */}
                <div className="er-emoji-composer">
                  <div className="er-composer-preview">
                    {localEmojis.length === 0 ? (
                      <span className="er-composer-hint">{L.tapEmojis}</span>
                    ) : (
                      localEmojis.map((em, i) => (
                        <span key={i} className="er-composer-em">
                          {em}
                        </span>
                      ))
                    )}
                  </div>
                  <div className="er-composer-controls">
                    <span className="er-count-tag">
                      {localEmojis.length}/{MAX_EMOJIS}
                    </span>
                    <button
                      className="er-ctrl-btn"
                      onClick={handleBackspaceEmoji}
                      disabled={!localEmojis.length}
                      aria-label="Backspace"
                    >
                      <Delete size={18} />
                    </button>
                    <button
                      className="er-ctrl-btn danger"
                      onClick={handleClearEmojis}
                      disabled={!localEmojis.length}
                      aria-label="Clear"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Native Emoji Input */}
                <div className="er-native-wrap">
                  <input
                    type="text"
                    className="er-native-input"
                    value={nativeInput}
                    onChange={handleNativeInputChange}
                  />
                  {inputWarning && <div className="er-input-warn">{inputWarning}</div>}
                </div>

                {/* Categorized Fast Emoji Keyboard */}
                <div className="er-kb-tabs">
                  {Object.entries(EMOJI_KEYBOARD).map(([key, tab]) => (
                    <button
                      key={key}
                      className={`er-kb-tab ${kbTab === key ? 'active' : ''}`}
                      onClick={() => setKbTab(key)}
                      title={L.kbTabs[key]}
                    >
                      <span className="er-kb-tab-icon">{tab.icon}</span>
                      <span className="er-kb-tab-label">{L.kbTabs[key]}</span>
                    </button>
                  ))}
                </div>

                <div className="er-kb-grid">
                  {(EMOJI_KEYBOARD[kbTab]?.items || []).map((em, idx) => (
                    <button
                      key={`${kbTab}_${idx}`}
                      type="button"
                      className="er-kb-key"
                      onClick={() => handleTapEmoji(em)}
                      disabled={localEmojis.length >= MAX_EMOJIS}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* PHASE: CLUEING / BUZZED — GUESSER PHONE */}
        {(gameState.phase === 'CLUEING' || gameState.phase === 'BUZZED') && !isClueGiver && (
          <div className="er-guesser-phone">
            <div className="er-guesser-meta">
              <span
                className="er-cat-badge sm"
                style={{ background: catStyle.bg, borderColor: catStyle.border, color: catStyle.text }}
              >
                {catLabel}
              </span>
              <span className={`er-timer-pill ${timerState}`}>
                <Clock size={14} /> {displaySeconds}s
              </span>
            </div>

            {/* Mirrored Live Emoji Tiles */}
            <div className="er-phone-emoji-mirror">
              {liveEmojis.length === 0 ? (
                <span className="er-mirror-wait">{L.craftingClues}</span>
              ) : (
                liveEmojis.map((em, i) => (
                  <span key={i} className="er-mirror-tile">
                    {em}
                  </span>
                ))
              )}
            </div>

            {/* State: YOU Buzzed! */}
            {gameState.phase === 'BUZZED' && isMeBuzzed && (
              <div className="er-you-buzzed-card">
                <Zap size={44} className="er-buzz-bolt" />
                <h2>{L.youBuzzed}</h2>
                <p>{L.youBuzzedSub}</p>
                {gameState.buzzedGuess && (
                  <div className="er-phone-guess-quote">“{gameState.buzzedGuess}”</div>
                )}
                <div className="er-wait-verdict">{L.waitingVerdict}</div>
              </div>
            )}

            {/* State: SOMEONE ELSE Buzzed */}
            {gameState.phase === 'BUZZED' && !isMeBuzzed && buzzedPlayer && (
              <div className="er-other-buzzed-card">
                <div className="er-other-who">
                  <span className="er-avatar-dot" style={{ background: buzzedPlayer.color }} />
                  <strong>{buzzedPlayer.name}</strong> {L.someoneBuzzed}
                </div>
                {gameState.buzzedGuess && (
                  <div className="er-phone-guess-quote">“{gameState.buzzedGuess}”</div>
                )}
                <div className="er-wait-verdict">{L.waitingVerdict}</div>
              </div>
            )}

            {/* State: CLUEING — Big Buzz Button + Optional Guess Input */}
            {gameState.phase === 'CLUEING' && (
              <div className="er-buzz-controls">
                <div className="er-guess-input-row">
                  <input
                    type="text"
                    className="er-guess-input"
                    value={guessText}
                    onChange={(e) => setGuessText(e.target.value)}
                    maxLength={80}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && cooldownLeft === 0 && !buzzPending) {
                        setBuzzPending(true);
                        sfx.buzzIn();
                        sendAction({ type: 'BUZZ', guess: guessText });
                        setGuessText('');
                      }
                    }}
                  />
                  {guessText.trim() && (
                    <button
                      className="er-send-guess-btn"
                      disabled={cooldownLeft > 0 || buzzPending}
                      onClick={() => {
                        if (cooldownLeft > 0 || buzzPending) return;
                        setBuzzPending(true);
                        sfx.buzzIn();
                        sendAction({ type: 'BUZZ', guess: guessText });
                        setGuessText('');
                      }}
                    >
                      <Send size={18} />
                    </button>
                  )}
                </div>

                <button
                  className={`er-giant-buzzer ${cooldownLeft > 0 || buzzPending ? 'cooldown' : ''}`}
                  disabled={cooldownLeft > 0 || buzzPending}
                  onClick={() => {
                    if (cooldownLeft > 0 || buzzPending) return;
                    setBuzzPending(true);
                    sfx.buzzIn();
                    sendAction({ type: 'BUZZ', guess: guessText });
                    setGuessText('');
                  }}
                >
                  <Zap size={44} />
                  <span>
                    {cooldownLeft > 0 ? `${L.cooldownWait} ${cooldownLeft}s...` : L.buzzIn}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* PHASE: ROUND_REVEAL (PHONE) */}
        {gameState.phase === 'ROUND_REVEAL' && (
          <div className="er-phone-center">
            <div className={`er-reveal-badge ${gameState.revealOutcome === 'correct' ? 'win' : 'miss'}`}>
              {gameState.revealOutcome === 'correct'
                ? `🎉 ${L.nailedIt}`
                : gameState.revealOutcome === 'timeout'
                  ? `⏰ ${L.timesUp}`
                  : `👀 ${L.revealedEarly}`}
            </div>
            <div className="er-reveal-label">{L.roundReveal}</div>
            <h2 className="er-phone-reveal-ans">{promptText}</h2>
            {gameState.revealOutcome === 'correct' && roundWinner && (
              <p className="er-phone-winner-line">
                <strong>{roundWinner.name}</strong> (+150) &amp; <strong>{clueGiver.name}</strong> (+100)
              </p>
            )}
            <p className="er-wait-host">{L.waitingHost}</p>
          </div>
        )}

        {/* PHASE: GAME_OVER (PHONE) */}
        {gameState.phase === 'GAME_OVER' && (
          <div className="er-phone-center">
            <div className="er-big-emoji">🏆</div>
            <h2 className="er-phone-title">{L.gameOver}</h2>
            <div className="er-phone-standings">
              {rankedPlayers.map((p, idx) => (
                <div
                  key={p.id}
                  className={`er-phone-rank-row ${p.id === me?.id ? 'is-me' : ''}`}
                >
                  <span className="er-rank-num">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </span>
                  <span className="er-avatar-dot" style={{ background: p.color }} />
                  <span className="er-rank-name">{p.name}</span>
                  <strong>
                    {p.score} {L.pts}
                  </strong>
                </div>
              ))}
            </div>
            <p className="er-wait-host">{L.waitingHost}</p>
          </div>
        )}
      </main>
    </div>
  );
}

// ============================================================================
// SCOPED STYLES (.er-*)
// ============================================================================
const STYLES = `
.er-root {
  min-height: 100%;
  width: 100%;
  color: #f5f7ff;
  background: radial-gradient(circle at 18% 0%, #1c2754 0%, #080b16 55%),
    radial-gradient(circle at 85% 95%, #2f1445 0%, #080b16 60%);
  display: flex;
  flex-direction: column;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
  touch-action: manipulation;
  user-select: none;
}

.er-loading {
  margin: auto;
  text-align: center;
  color: #98a4c7;
}
.er-spinner {
  font-size: 3rem;
  animation: erPulse 1s infinite ease-in-out;
}

/* Topbar (Host) */
.er-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 28px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(10, 14, 30, 0.65);
  backdrop-filter: blur(12px);
}
.er-topbar-left, .er-topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.er-brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 800;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}
.er-brand-icon {
  font-size: 1.4rem;
}
.er-round-pill {
  padding: 7px 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  font-size: 0.95rem;
  color: #cbd5f5;
}
.er-round-pill strong {
  color: #fff;
}
.er-room-pill {
  font-family: 'Space Grotesk', monospace;
  font-weight: 800;
  letter-spacing: 0.14em;
  padding: 6px 14px;
  border-radius: 10px;
  background: rgba(255, 77, 109, 0.16);
  border: 1px solid rgba(255, 77, 109, 0.35);
  color: #ff8fa3;
}
.er-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  color: #f5f7ff;
  cursor: pointer;
}
.er-icon-btn.sm {
  width: 32px;
  height: 32px;
  border-radius: 10px;
}

/* Buttons */
.er-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 13px 26px;
  border-radius: 14px;
  border: none;
  background: linear-gradient(135deg, #ff4d6d 0%, #f59e0b 100%);
  color: #fff;
  font-weight: 800;
  font-size: 1.05rem;
  cursor: pointer;
  box-shadow: 0 10px 28px rgba(255, 77, 109, 0.35);
  transition: transform 0.14s ease, filter 0.14s ease;
}
.er-btn-primary:hover {
  transform: translateY(-2px);
  filter: brightness(1.06);
}
.er-btn-primary.er-btn-lg, .er-btn-ghost.er-btn-lg {
  padding: 15px 30px;
  font-size: 1.1rem;
}
.er-btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8ff;
  font-weight: 600;
  font-size: 0.92rem;
  cursor: pointer;
}
.er-btn-ghost:hover {
  background: rgba(255, 255, 255, 0.12);
}
.er-btn-subtle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: #98a4c7;
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
}
.er-btn-subtle:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.er-avatar-dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  box-shadow: 0 0 10px currentColor;
}
.er-mini-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

/* Host Stage */
.er-host-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 36px;
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
}

.er-center-card {
  width: 100%;
  max-width: 780px;
  background: rgba(19, 25, 50, 0.82);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 28px;
  padding: 42px 36px;
  text-align: center;
  backdrop-filter: blur(16px);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.er-kicker {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 16px;
  border-radius: 999px;
  background: rgba(255, 77, 109, 0.18);
  border: 1px solid rgba(255, 77, 109, 0.4);
  color: #ff8fa3;
  font-weight: 800;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 16px;
}

.er-intro-round {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.4rem;
  color: #98a4c7;
  margin-bottom: 14px;
}
.er-intro-giver {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(2.2rem, 5vw, 3.6rem);
  font-weight: 900;
  padding: 12px 28px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.06);
  border: 2px solid var(--pcolor, #ff4d6d);
  margin-bottom: 14px;
}
.er-intro-sub {
  font-size: 1.25rem;
  color: #cbd5f5;
  margin: 0 0 28px;
}

/* Host Play Stage */
.er-play-stage {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.er-meta-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
}
.er-giver-chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 1.1rem;
}
.er-giver-label {
  color: #98a4c7;
}
.er-cat-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  border-radius: 999px;
  border: 1.5px solid;
  font-weight: 800;
  font-size: 1.15rem;
  letter-spacing: 0.02em;
}
.er-cat-badge.sm {
  padding: 5px 12px;
  font-size: 0.84rem;
}
.er-timer-box {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border-radius: 14px;
  background: rgba(16, 185, 129, 0.15);
  border: 1.5px solid rgba(16, 185, 129, 0.45);
  color: #6ee7b7;
  font-family: 'Space Grotesk', monospace;
  font-weight: 800;
  font-size: 1.45rem;
}
.er-timer-box.warn {
  background: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.55);
  color: #fcd34d;
}
.er-timer-box.danger {
  background: rgba(239, 68, 68, 0.22);
  border-color: rgba(239, 68, 68, 0.7);
  color: #fca5a5;
  animation: erPulse 0.7s infinite;
}
.er-timer-box.paused {
  animation: none;
  opacity: 0.8;
}

.er-timer-track {
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
}
.er-timer-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #10b981, #38bdf8);
  transition: width 0.22s linear;
}
.er-timer-fill.warn {
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
}
.er-timer-fill.danger {
  background: linear-gradient(90deg, #ef4444, #ff4d6d);
}

/* Giant Glowing Emoji Board */
.er-emoji-board {
  min-height: 290px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  border-radius: 28px;
  background: rgba(15, 21, 44, 0.78);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  box-shadow: inset 0 0 60px rgba(99, 102, 241, 0.12), 0 20px 50px rgba(0, 0, 0, 0.35);
}
.er-emoji-empty {
  text-align: center;
  color: #98a4c7;
  font-size: 1.25rem;
}
.er-empty-dots {
  display: flex;
  justify-content: center;
  gap: 18px;
  font-size: 3.2rem;
  margin-bottom: 14px;
  opacity: 0.55;
  animation: erFloat 2.2s infinite ease-in-out;
}
.er-emoji-tiles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 18px;
}
.er-emoji-tile {
  display: flex;
  align-items: center;
  justify-content: center;
  width: clamp(92px, 10.5vw, 136px);
  height: clamp(92px, 10.5vw, 136px);
  font-size: clamp(3.4rem, 6vw, 5.2rem);
  border-radius: 24px;
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
  border: 2px solid rgba(255, 255, 255, 0.22);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35), 0 0 24px rgba(139, 92, 246, 0.28);
  animation: erTilePop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.er-wrong-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}
.er-wrong-label {
  color: #98a4c7;
  font-size: 0.9rem;
}
.er-wrong-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(239, 68, 68, 0.14);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.88rem;
}

/* Buzzed Banner (Host) */
.er-buzz-banner {
  padding: 26px 30px;
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(25, 32, 65, 0.96), rgba(45, 20, 62, 0.96));
  border: 2.5px solid var(--bcolor, #ff4d6d);
  box-shadow: 0 0 40px rgba(255, 77, 109, 0.3);
  text-align: center;
  animation: erTilePop 0.25s ease-out;
}
.er-buzz-top {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 10px;
}
.er-buzz-bolt {
  color: #fde047;
  animation: erPulse 0.8s infinite;
}
.er-buzz-name {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 2.2rem;
  font-weight: 900;
}
.er-buzz-tag {
  padding: 4px 12px;
  border-radius: 999px;
  background: #fde047;
  color: #0b0e1a;
  font-weight: 900;
  font-size: 0.85rem;
}
.er-buzz-guess {
  font-size: 1.9rem;
  font-weight: 800;
  color: #fde047;
  margin-bottom: 18px;
}
.er-buzz-shout {
  font-size: 1.25rem;
  color: #cbd5f5;
  margin-bottom: 18px;
}
.er-judge-actions {
  display: flex;
  justify-content: center;
  gap: 18px;
  flex-wrap: wrap;
}
.er-btn-correct, .er-btn-wrong {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 14px 28px;
  border-radius: 16px;
  border: none;
  color: #fff;
  font-weight: 800;
  font-size: 1.15rem;
  cursor: pointer;
  text-align: left;
  transition: transform 0.12s ease;
}
.er-btn-correct {
  background: linear-gradient(135deg, #10b981, #059669);
  box-shadow: 0 10px 26px rgba(16, 185, 129, 0.35);
}
.er-btn-wrong {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  box-shadow: 0 10px 26px rgba(239, 68, 68, 0.35);
}
.er-btn-correct small, .er-btn-wrong small {
  display: block;
  font-weight: 500;
  font-size: 0.76rem;
  opacity: 0.9;
}
.er-btn-correct:hover, .er-btn-wrong:hover {
  transform: translateY(-2px);
}
.er-btn-correct.full, .er-btn-wrong.full {
  width: 100%;
  justify-content: center;
  padding: 18px;
  font-size: 1.2rem;
}

.er-host-footer-actions {
  display: flex;
  justify-content: flex-end;
}

/* Round Reveal */
.er-reveal-badge {
  display: inline-block;
  padding: 8px 20px;
  border-radius: 999px;
  font-weight: 900;
  font-size: 1rem;
  margin-bottom: 16px;
}
.er-reveal-badge.win {
  background: rgba(16, 185, 129, 0.2);
  border: 1.5px solid rgba(16, 185, 129, 0.55);
  color: #6ee7b7;
}
.er-reveal-badge.miss {
  background: rgba(245, 158, 11, 0.2);
  border: 1.5px solid rgba(245, 158, 11, 0.55);
  color: #fcd34d;
}
.er-reveal-label {
  color: #98a4c7;
  font-size: 0.92rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 8px;
}
.er-reveal-answer {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(2.2rem, 5.5vw, 3.8rem);
  font-weight: 900;
  margin: 0 0 8px;
  background: linear-gradient(135deg, #ffffff 0%, #fde047 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.er-reveal-alt {
  color: #98a4c7;
  font-size: 1.15rem;
  margin-bottom: 20px;
}
.er-reveal-emojis {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin: 18px 0 24px;
}
.er-reveal-emoji-chip {
  font-size: 2.2rem;
  padding: 6px 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
}
.er-points-award-row {
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 28px;
}
.er-award-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.er-pts-plus {
  color: #6ee7b7;
  font-weight: 900;
}

/* Game Over Podium */
.er-podium {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin: 22px 0;
}
.er-podium-slot {
  padding: 24px 16px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
}
.er-podium-slot.rank-1 {
  background: linear-gradient(180deg, rgba(253, 224, 71, 0.16), rgba(255, 255, 255, 0.05));
  border-color: rgba(253, 224, 71, 0.5);
  transform: scale(1.03);
}
.er-podium-medal {
  font-size: 2.6rem;
  margin-bottom: 8px;
}
.er-podium-name {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: 800;
  font-size: 1.25rem;
  margin-bottom: 6px;
}
.er-podium-score {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.45rem;
  font-weight: 900;
  color: #cbd5f5;
}
.er-podium-trophy {
  margin-top: 8px;
  font-size: 0.9rem;
  font-weight: 700;
  color: #fde047;
}
.er-other-ranks {
  max-width: 420px;
  margin: 0 auto 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.er-other-rank-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
}
.er-other-name {
  flex: 1;
  text-align: left;
}
.er-trophy-note {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #6ee7b7;
  font-size: 0.92rem;
  font-weight: 600;
  margin-bottom: 24px;
}
.er-gameover-actions {
  display: flex;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}

/* Bottom Scoreboard Strip (Host) */
.er-scoreboard-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(10, 14, 30, 0.72);
}
.er-score-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 15px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 0.95rem;
}
.er-score-chip.is-giver {
  border-color: rgba(139, 92, 246, 0.65);
  background: rgba(139, 92, 246, 0.16);
}
.er-score-chip.is-buzzed {
  border-color: #fde047;
  background: rgba(253, 224, 71, 0.18);
}
.er-crown {
  color: #fde047;
}
.er-score-val {
  font-family: 'Space Grotesk', monospace;
  color: #fde047;
  margin-left: 4px;
}

/* ==========================================================================
   PHONE VIEW
   ========================================================================== */
.er-phone-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(10, 14, 30, 0.8);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.er-phone-me {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.95rem;
}
.er-phone-score {
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(253, 224, 71, 0.15);
  color: #fde047;
  font-weight: 800;
  font-size: 0.8rem;
}
.er-phone-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.er-phone-round {
  font-size: 0.82rem;
  font-weight: 700;
  color: #98a4c7;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
}
.er-phone-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 14px 14px 20px;
  max-width: 520px;
  width: 100%;
  margin: 0 auto;
}
.er-phone-center {
  margin: auto 0;
  text-align: center;
}
.er-phone-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.7rem;
  margin: 0 0 16px;
}
.er-big-emoji {
  font-size: 3.4rem;
  margin-bottom: 10px;
}
.er-phone-alert-card {
  padding: 24px 20px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  font-size: 1.1rem;
}
.er-phone-alert-card.highlight {
  border-color: rgba(255, 77, 109, 0.6);
  background: rgba(255, 77, 109, 0.14);
}

/* Clue-Giver Phone */
.er-giver-phone {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.er-secret-card {
  padding: 14px 16px;
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(30, 38, 76, 0.92), rgba(48, 22, 68, 0.92));
  border: 1.5px solid rgba(255, 77, 109, 0.45);
  text-align: center;
}
.er-secret-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.er-timer-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.18);
  color: #6ee7b7;
  font-weight: 800;
  font-size: 0.85rem;
}
.er-timer-pill.warn {
  background: rgba(245, 158, 11, 0.2);
  color: #fcd34d;
}
.er-timer-pill.danger {
  background: rgba(239, 68, 68, 0.25);
  color: #fca5a5;
}
.er-secret-label {
  font-size: 0.72rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: #98a4c7;
}
.er-secret-word {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.65rem;
  font-weight: 900;
  color: #fff;
  margin: 2px 0 8px;
}
.er-reroll-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #cbd5f5;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
}

/* Composer Strip */
.er-emoji-composer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(15, 21, 44, 0.85);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  min-height: 58px;
}
.er-composer-preview {
  flex: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.er-composer-hint {
  color: #98a4c7;
  font-size: 0.85rem;
}
.er-composer-em {
  font-size: 1.65rem;
  line-height: 1.1;
}
.er-composer-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.er-count-tag {
  font-size: 0.72rem;
  color: #98a4c7;
  font-weight: 700;
}
.er-ctrl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  cursor: pointer;
}
.er-ctrl-btn.danger {
  color: #fca5a5;
}
.er-ctrl-btn:disabled {
  opacity: 0.35;
}

.er-native-wrap {
  position: relative;
}
.er-native-input {
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  font-size: 16px;
  outline: none;
}
.er-native-input::placeholder {
  color: #7d89ad;
}
.er-input-warn {
  margin-top: 4px;
  font-size: 0.78rem;
  color: #fca5a5;
  font-weight: 700;
}

/* Emoji Keyboard Tabs & Grid */
.er-kb-tabs {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
@media (max-width: 480px) {
  .er-kb-tabs {
    display: flex;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    gap: 6px;
    padding-bottom: 2px;
  }
  .er-kb-tab {
    flex: 0 0 auto;
    min-width: 58px;
    min-height: 40px;
    padding: 6px 8px;
  }
}
.er-kb-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 7px 2px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  color: #98a4c7;
  cursor: pointer;
}
.er-kb-tab.active {
  background: rgba(255, 77, 109, 0.22);
  border-color: rgba(255, 77, 109, 0.55);
  color: #fff;
}
.er-kb-tab-icon {
  font-size: 1.25rem;
}
.er-kb-tab-label {
  font-size: 0.62rem;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.er-kb-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}
.er-kb-key {
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  font-size: 1.75rem;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.06);
  cursor: pointer;
  transition: transform 0.08s ease, background 0.1s ease;
}
.er-kb-key:active {
  transform: scale(0.88);
  background: rgba(255, 77, 109, 0.28);
}
.er-kb-key:disabled {
  opacity: 0.35;
}

/* Clue-Giver Judge Card on Phone */
.er-phone-judge-card {
  padding: 20px 16px;
  border-radius: 22px;
  background: rgba(20, 26, 52, 0.92);
  border: 2px solid var(--bcolor, #ff4d6d);
  text-align: center;
}
.er-judge-who {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 1.25rem;
  font-weight: 900;
  color: #fde047;
  margin-bottom: 10px;
}
.er-phone-guess-quote {
  font-size: 1.35rem;
  font-weight: 800;
  color: #fff;
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.08);
  margin: 10px 0 14px;
}
.er-judge-q {
  color: #cbd5f5;
  margin: 0 0 14px;
}
.er-phone-judge-btns {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* Guesser Phone */
.er-guesser-phone {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.er-guesser-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.er-phone-emoji-mirror {
  min-height: 110px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  border-radius: 20px;
  background: rgba(15, 21, 44, 0.8);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
}
.er-mirror-wait {
  color: #98a4c7;
  font-size: 0.95rem;
}
.er-mirror-tile {
  font-size: 2.35rem;
  padding: 6px 8px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.08);
  animation: erTilePop 0.25s ease-out;
}

.er-buzz-controls {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.er-guess-input-row {
  display: flex;
  gap: 8px;
}
.er-guess-input {
  flex: 1;
  padding: 13px 14px;
  border-radius: 14px;
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
  font-size: 1rem;
  outline: none;
}
.er-guess-input:focus {
  border-color: #ff4d6d;
}
.er-send-guess-btn {
  width: 48px;
  border-radius: 14px;
  border: none;
  background: #ff4d6d;
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.er-giant-buzzer {
  flex: 1;
  min-height: 190px;
  border-radius: 28px;
  border: 3px solid rgba(255, 255, 255, 0.25);
  background: linear-gradient(145deg, #ff4d6d 0%, #f59e0b 100%);
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.9rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  box-shadow: 0 18px 44px rgba(255, 77, 109, 0.45);
  cursor: pointer;
  transition: transform 0.08s ease;
}
.er-giant-buzzer:active:not(:disabled) {
  transform: scale(0.95);
}
.er-giant-buzzer.cooldown {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(239, 68, 68, 0.4);
  color: #fca5a5;
  box-shadow: none;
  font-size: 1.25rem;
}

.er-you-buzzed-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 28px 20px;
  border-radius: 26px;
  background: linear-gradient(145deg, rgba(245, 158, 11, 0.25), rgba(255, 77, 109, 0.25));
  border: 2.5px solid #fde047;
  text-align: center;
}
.er-you-buzzed-card h2 {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.8rem;
  margin: 10px 0 6px;
  color: #fde047;
}
.er-other-buzzed-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 18px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.06);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  text-align: center;
}
.er-other-who {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1.2rem;
  margin-bottom: 10px;
}
.er-wait-verdict {
  margin-top: 12px;
  font-size: 0.88rem;
  color: #98a4c7;
}

.er-phone-reveal-ans {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 2rem;
  margin: 6px 0 12px;
  color: #fde047;
}
.er-phone-winner-line {
  color: #6ee7b7;
  font-size: 1rem;
}
.er-wait-host {
  color: #98a4c7;
  margin-top: 18px;
}
.er-phone-standings {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 14px 0;
}
.er-phone-rank-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.06);
}
.er-phone-rank-row.is-me {
  border: 1.5px solid #ff4d6d;
  background: rgba(255, 77, 109, 0.14);
}
.er-rank-num {
  width: 28px;
  font-weight: 800;
}
.er-rank-name {
  flex: 1;
  text-align: left;
  font-weight: 600;
}

/* Keyframes */
@keyframes erTilePop {
  0% {
    opacity: 0;
    transform: scale(0.55) translateY(10px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
@keyframes erPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.06); }
}
@keyframes erFloat {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
`;
