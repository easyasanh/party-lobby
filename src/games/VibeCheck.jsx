import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, set, push, onValue, onChildAdded, remove } from 'firebase/database';
import {
  Sparkles,
  Crown,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  Lock,
  Eye,
  EyeOff,
  Trophy,
  RotateCcw,
  ArrowLeft,
  Volume2,
  VolumeX,
  Brain,
  Zap,
  Trash2,
  Users,
  Award,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR)
 * ========================================================================== */
const UI = {
  en: {
    title: 'VIBE CHECK',
    subtitle: 'Secret Ranking',
    round: 'Round',
    lobby: 'Lobby',
    backToLobby: '← Back to Lobby',
    playAgain: 'Play Again',
    vibeMaster: 'VIBE MASTER',
    youAreMaster: 'YOU ARE THE VIBE MASTER!',
    masterPhoneHint: 'Secretly rank #1 (Best) to #5 (Worst). Everyone else will try to read your mind!',
    masterProjectorWaiting: 'is locking in their secret ranking...',
    otherPhoneWaitingTitle: 'Read their mind!',
    otherPhoneWaitingSub: 'is secretly ranking these 5 items. Start predicting their #1 and #5!',
    bestLabel: '#1 BEST',
    worstLabel: '#5 WORST',
    tapToRank: 'Tap items below in order (#1 → #5)',
    allRankedHint: 'Use ▲ ▼ to tweak order, or tap a slot to clear it',
    clear: 'Clear',
    lockInVibe: 'Lock In My Vibe',
    lockInGuess: 'Lock In My Guess',
    guessPrompt: "Guess {name}'s exact #1 → #5!",
    guessSub: 'Match exact slots for +100 pts each (+150 bonus for 5/5!)',
    guessLockedTitle: 'Guess Locked In!',
    guessLockedSub: 'Eyes on the big screen while everyone else locks in...',
    masterLockedTitle: 'Your Vibe Is Locked!',
    masterLockedSub: 'Others are trying to read your mind right now...',
    hideMyRanking: 'Hide',
    peekMyRanking: 'Peek',
    guessingNow: 'EVERYONE IS GUESSING!',
    guessingSub: "Who knows {name}'s vibe best?",
    locked: 'Locked!',
    thinking: 'Thinking...',
    revealEarly: 'Reveal Early →',
    revealTitle: 'THE VIBE REVEAL!',
    trueRanking: "{name}'s True Ranking",
    exactMatches: 'exact',
    perfectBadge: 'PERFECT MIND-READ! +150',
    masterBonusLabel: 'Vibe Master Readability Bonus',
    masterBonusDetail: '{count} player(s) got 3+/5 → +{pts} pts',
    masterBonusZero: 'Nobody got 3+/5. +0 pts',
    nextVibeMaster: 'Next Vibe Master →',
    finalPodium: 'Final Podium 🏆',
    youScored: 'You earned',
    ptsThisRound: 'pts this round',
    yourRank: 'Rank',
    yourScore: 'Score',
    yourGuess: 'Your Guess',
    masterTrue: 'True Order',
    gameOver: 'GAME OVER!',
    podiumTitle: 'FINAL PODIUM',
    bestMindReader: 'BEST MIND-READER',
    exactTotal: 'exact matches',
    perfectCount: 'perfect 5/5',
    trophyPts: 'Trophy pts',
    waitingHost: 'Waiting for host...',
    noGuessers: 'No guessers locked in this round!',
    notLocked: 'Did not lock in',
    standings: 'Live Standings',
  },
  fr: {
    title: 'VIBE CHECK',
    subtitle: 'Classement Secret',
    round: 'Manche',
    lobby: 'Salon',
    backToLobby: '← Retour au Salon',
    playAgain: 'Rejouer',
    vibeMaster: 'MAÎTRE DU VIBE',
    youAreMaster: 'TU ES LE MAÎTRE DU VIBE !',
    masterPhoneHint: 'Classe secrètement du #1 (Meilleur) au #5 (Pire). Les autres vont lire dans tes pensées !',
    masterProjectorWaiting: 'verrouille son classement secret...',
    otherPhoneWaitingTitle: 'Lis dans ses pensées !',
    otherPhoneWaitingSub: 'classe secrètement ces 5 choix. Devine son #1 et son #5 !',
    bestLabel: '#1 TOP',
    worstLabel: '#5 FLOP',
    tapToRank: 'Touche les choix dans l’ordre (#1 → #5)',
    allRankedHint: 'Utilise ▲ ▼ pour ajuster, ou touche une case pour retirer',
    clear: 'Effacer',
    lockInVibe: 'Verrouiller mon Vibe',
    lockInGuess: 'Verrouiller ma prédiction',
    guessPrompt: 'Devine le top #1 → #5 de {name} !',
    guessSub: '+100 pts par position exacte (+150 bonus pour 5/5 !)',
    guessLockedTitle: 'Prédiction verrouillée !',
    guessLockedSub: 'Regarde le grand écran pendant que les autres finissent...',
    masterLockedTitle: 'Ton Vibe est verrouillé !',
    masterLockedSub: 'Les autres essaient de lire dans tes pensées...',
    hideMyRanking: 'Cacher',
    peekMyRanking: 'Voir',
    guessingNow: 'TOUT LE MONDE DEVINE !',
    guessingSub: 'Qui connaît le mieux le vibe de {name} ?',
    locked: 'Prêt !',
    thinking: 'Réfléchit...',
    revealEarly: 'Révéler maintenant →',
    revealTitle: 'LA RÉVÉLATION DU VIBE !',
    trueRanking: 'Vrai classement de {name}',
    exactMatches: 'exacts',
    perfectBadge: 'TÉLÉPATHIE PARFAITE ! +150',
    masterBonusLabel: 'Bonus Maître du Vibe',
    masterBonusDetail: '{count} joueur(s) à 3+/5 → +{pts} pts',
    masterBonusZero: 'Personne à 3+/5. +0 pts',
    nextVibeMaster: 'Prochain Maître du Vibe →',
    finalPodium: 'Podium final 🏆',
    youScored: 'Tu as gagné',
    ptsThisRound: 'pts cette manche',
    yourRank: 'Rang',
    yourScore: 'Score',
    yourGuess: 'Ta prédiction',
    masterTrue: 'Vrai ordre',
    gameOver: 'PARTIE TERMINÉE !',
    podiumTitle: 'PODIUM FINAL',
    bestMindReader: 'MEILLEUR TÉLÉPATHE',
    exactTotal: 'positions exactes',
    perfectCount: '5/5 parfaits',
    trophyPts: 'Pts trophée',
    waitingHost: "En attente de l'hôte...",
    noGuessers: "Personne n'a verrouillé de prédiction !",
    notLocked: 'Non envoyé',
    standings: 'Classement',
  },
};

/* ============================================================================
 *  CURATED BANK OF 96 BILINGUAL 5-ITEM RANKING SETS (BRITISH ENGLISH / FR)
 * ========================================================================== */
const RANKING_SETS = [
  {
    id: 'breakfast_foods',
    emoji: '🥞',
    en: 'Breakfast Foods',
    fr: 'Petits-Déjeuners',
    items: [
      { id: 'a', emoji: '🥞', en: 'Pancakes', fr: 'Crêpes / Pancakes' },
      { id: 'b', emoji: '🥓', en: 'Bacon & Eggs', fr: 'Bacon & Œufs' },
      { id: 'c', emoji: '🥐', en: 'Croissant', fr: 'Croissant' },
      { id: 'd', emoji: '🥑', en: 'Avocado Toast', fr: 'Toast à l’avocat' },
      { id: 'e', emoji: '🥣', en: 'Cereal', fr: 'Céréales' },
    ],
  },
  {
    id: 'superpowers',
    emoji: '⚡',
    en: 'Superpowers',
    fr: 'Super-Pouvoirs',
    items: [
      { id: 'a', emoji: '🦅', en: 'Flight', fr: 'Voler' },
      { id: 'b', emoji: '👻', en: 'Invisibility', fr: 'Invisibilité' },
      { id: 'c', emoji: '🌀', en: 'Teleportation', fr: 'Téléportation' },
      { id: 'd', emoji: '⏳', en: 'Time Travel', fr: 'Voyage dans le temps' },
      { id: 'e', emoji: '🧠', en: 'Mind Reading', fr: 'Télépathie' },
    ],
  },
  {
    id: 'movie_genres',
    emoji: '🎬',
    en: 'Film Genres',
    fr: 'Genres de Films',
    items: [
      { id: 'a', emoji: '🚀', en: 'Sci-Fi', fr: 'Science-Fiction' },
      { id: 'b', emoji: '😂', en: 'Comedy', fr: 'Comédie' },
      { id: 'c', emoji: '👻', en: 'Horror', fr: 'Horreur' },
      { id: 'd', emoji: '💥', en: 'Action', fr: 'Action' },
      { id: 'e', emoji: '💘', en: 'Rom-Com', fr: 'Comédie romantique' },
    ],
  },
  {
    id: 'pizza_toppings',
    emoji: '🍕',
    en: 'Pizza Toppings',
    fr: 'Garnitures de Pizza',
    items: [
      { id: 'a', emoji: '🍕', en: 'Pepperoni', fr: 'Pepperoni' },
      { id: 'b', emoji: '🍄', en: 'Mushrooms', fr: 'Champignons' },
      { id: 'c', emoji: '🍍', en: 'Pineapple', fr: 'Ananas' },
      { id: 'd', emoji: '🧀', en: 'Extra Cheese', fr: 'Extra fromage' },
      { id: 'e', emoji: '🌶️', en: 'Jalapeños', fr: 'Jalapeños' },
    ],
  },
  {
    id: 'holiday_spots',
    emoji: '✈️',
    en: 'Dream Holiday Spots',
    fr: 'Destinations de Vacances',
    items: [
      { id: 'a', emoji: '🏝️', en: 'Tropical Beach', fr: 'Plage tropicale' },
      { id: 'b', emoji: '🏔️', en: 'Cosy Mountain Cabin', fr: 'Chalet à la montagne' },
      { id: 'c', emoji: '🗼', en: 'Tokyo City Trip', fr: 'Séjour à Tokyo' },
      { id: 'd', emoji: '🚗', en: 'European Road Trip', fr: 'Road trip en Europe' },
      { id: 'e', emoji: '🍹', en: 'All-Inclusive Resort', fr: 'Hôtel tout inclus' },
    ],
  },
  {
    id: 'household_chores',
    emoji: '🧹',
    en: 'Household Chores (Best to Worst)',
    fr: 'Corvées Ménagères (Moins pire à Pire)',
    items: [
      { id: 'a', emoji: '🧺', en: 'Doing Laundry', fr: 'Faire la lessive' },
      { id: 'b', emoji: '🧹', en: 'Hoovering', fr: "Passer l'aspirateur" },
      { id: 'c', emoji: '🍽️', en: 'Washing Up', fr: 'Faire la vaisselle' },
      { id: 'd', emoji: '🗑️', en: 'Taking Out the Bins', fr: 'Sortir les poubelles' },
      { id: 'e', emoji: '🚽', en: 'Cleaning the Bathroom', fr: 'Laver la salle de bain' },
    ],
  },
  {
    id: 'animals_to_fight',
    emoji: '🥊',
    en: 'Animals to Fight (Most to Least Winnable)',
    fr: 'Animaux à Affronter (Plus au Moins Gagnable)',
    items: [
      { id: 'a', emoji: '🪿', en: 'Angry Goose', fr: 'Oie en colère' },
      { id: 'b', emoji: '🦝', en: 'Buff Raccoon', fr: 'Raton laveur musclé' },
      { id: 'c', emoji: '🦘', en: 'Kangaroo', fr: 'Kangourou' },
      { id: 'd', emoji: '🐒', en: 'Chimpanzee', fr: 'Chimpanzé' },
      { id: 'e', emoji: '🐻', en: 'Grizzly Bear', fr: 'Ours grizzli' },
    ],
  },
  {
    id: 'weekend_vibes',
    emoji: '🛋️',
    en: 'Weekend Vibes',
    fr: 'Ambiances de Week-End',
    items: [
      { id: 'a', emoji: '😴', en: 'Sleeping Until Noon', fr: 'Grasse matinée' },
      { id: 'b', emoji: '🥂', en: 'Brunch with Friends', fr: 'Brunch entre amis' },
      { id: 'c', emoji: '📺', en: 'Sofa Film Marathon', fr: 'Marathon films canapé' },
      { id: 'd', emoji: '🛣️', en: 'Spontaneous Road Trip', fr: 'Road trip improvisé' },
      { id: 'e', emoji: '🪩', en: 'Night Out Dancing', fr: 'Soirée en boîte' },
    ],
  },
  {
    id: 'desserts',
    emoji: '🍰',
    en: 'Desserts',
    fr: 'Desserts',
    items: [
      { id: 'a', emoji: '🍫', en: 'Warm Chocolate Brownie', fr: 'Brownie chaud au chocolat' },
      { id: 'b', emoji: '☕', en: 'Tiramisu', fr: 'Tiramisu' },
      { id: 'c', emoji: '🍨', en: 'Ice Cream Sundae', fr: 'Coupe glacée' },
      { id: 'd', emoji: '🍰', en: 'Cheesecake', fr: 'Cheesecake' },
      { id: 'e', emoji: '🍓', en: 'Fresh Fruit Tart', fr: 'Tarte aux fruits frais' },
    ],
  },
  {
    id: 'fast_food_items',
    emoji: '🍔',
    en: 'Fast Food Cravings',
    fr: 'Envies de Fast-Food',
    items: [
      { id: 'a', emoji: '🍟', en: 'Crispy Chips', fr: 'Frites croustillantes' },
      { id: 'b', emoji: '🍔', en: 'Double Cheeseburger', fr: 'Double cheeseburger' },
      { id: 'c', emoji: '🍗', en: 'Fried Chicken Tenders', fr: 'Tenders de poulet' },
      { id: 'd', emoji: '🌮', en: 'Loaded Street Tacos', fr: 'Tacos bien garnis' },
      { id: 'e', emoji: '🍦', en: 'Whippy Ice Cream Cone', fr: 'Glace à l’italienne' },
    ],
  },
  {
    id: 'morning_drinks',
    emoji: '☕',
    en: 'Morning Drinks',
    fr: 'Boissons du Matin',
    items: [
      { id: 'a', emoji: '🧊', en: 'Iced Latte', fr: 'Latte glacé' },
      { id: 'b', emoji: '☕', en: 'Double Espresso', fr: 'Double expresso' },
      { id: 'c', emoji: '🍵', en: 'Matcha Latte', fr: 'Matcha latte' },
      { id: 'd', emoji: '🍫', en: 'Hot Chocolate', fr: 'Chocolat chaud' },
      { id: 'e', emoji: '🍊', en: 'Fresh Orange Juice', fr: "Jus d'orange pressé" },
    ],
  },
  {
    id: 'music_eras',
    emoji: '🎵',
    en: 'Music Eras',
    fr: 'Époques Musicales',
    items: [
      { id: 'a', emoji: '🎸', en: '80s Synth & Rock', fr: 'Années 80 Synth & Rock' },
      { id: 'b', emoji: '📼', en: '90s Hip-Hop & Grunge', fr: 'Années 90 Rap & Grunge' },
      { id: 'c', emoji: '💿', en: '2000s Pop Anthems', fr: 'Hits Pop 2000' },
      { id: 'd', emoji: '🎧', en: '2010s Indie & EDM', fr: 'Années 2010 Indie & EDM' },
      { id: 'e', emoji: '📱', en: "Today's Viral Hits", fr: 'Hits viraux actuels' },
    ],
  },
  {
    id: 'weather_vibes',
    emoji: '🌦️',
    en: 'Weather Vibes',
    fr: 'Météos Préférées',
    items: [
      { id: 'a', emoji: '🍂', en: 'Crisp Autumn Day', fr: "Belle journée d'automne" },
      { id: 'b', emoji: '☀️', en: 'Hot Beach Sunshine', fr: 'Soleil brûlant de plage' },
      { id: 'c', emoji: '⛈️', en: 'Cosy Rainstorm Indoors', fr: 'Orage cosy à l’intérieur' },
      { id: 'd', emoji: '❄️', en: 'Fresh Snowfall', fr: 'Neige fraîche' },
      { id: 'e', emoji: '🌸', en: 'Warm Spring Breeze', fr: 'Brise douce de printemps' },
    ],
  },
  {
    id: 'video_game_genres',
    emoji: '🎮',
    en: 'Video Game Genres',
    fr: 'Genres de Jeux Vidéo',
    items: [
      { id: 'a', emoji: '🗡️', en: 'Open-World RPG', fr: 'RPG Monde Ouvert' },
      { id: 'b', emoji: '🎉', en: 'Sofa Party Games', fr: 'Jeux de soirée canapé' },
      { id: 'c', emoji: '🎯', en: 'First-Person Shooter', fr: 'Jeu de tir (FPS)' },
      { id: 'd', emoji: '🌱', en: 'Cosy Farming Sim', fr: 'Jeu cosy / ferme' },
      { id: 'e', emoji: '🏎️', en: 'Racing & Sports', fr: 'Course & Sport' },
    ],
  },
  {
    id: 'ice_cream_flavors',
    emoji: '🍨',
    en: 'Ice Cream Flavours',
    fr: 'Parfums de Glace',
    items: [
      { id: 'a', emoji: '🍪', en: 'Cookies & Cream', fr: 'Cookies & Crème' },
      { id: 'b', emoji: '🍮', en: 'Salted Caramel', fr: 'Caramel beurre salé' },
      { id: 'c', emoji: '🌿', en: 'Mint Chocolate Chip', fr: 'Menthe chocolat' },
      { id: 'd', emoji: '💚', en: 'Pistachio', fr: 'Pistache' },
      { id: 'e', emoji: '🍦', en: 'Classic Vanilla Bean', fr: 'Vanille classique' },
    ],
  },
  {
    id: 'social_apps',
    emoji: '📱',
    en: 'Time-Waster Apps',
    fr: 'Applis Chronophages',
    items: [
      { id: 'a', emoji: '▶️', en: 'YouTube', fr: 'YouTube' },
      { id: 'b', emoji: '📸', en: 'Instagram', fr: 'Instagram' },
      { id: 'c', emoji: '🎵', en: 'TikTok', fr: 'TikTok' },
      { id: 'd', emoji: '👽', en: 'Reddit', fr: 'Reddit' },
      { id: 'e', emoji: '💬', en: 'Group Chat Only', fr: 'Juste les groupes de chat' },
    ],
  },
  {
    id: 'long_flight',
    emoji: '🛫',
    en: 'Long Flight Activities',
    fr: 'Activités en Long Vol',
    items: [
      { id: 'a', emoji: '🎬', en: 'Watch 3 Films', fr: 'Regarder 3 films' },
      { id: 'b', emoji: '😴', en: 'Sleep the Whole Way', fr: 'Dormir tout le vol' },
      { id: 'c', emoji: '📖', en: 'Read a Book', fr: 'Lire un livre' },
      { id: 'd', emoji: '🎧', en: 'Binge Podcasts', fr: 'Écouter des podcasts' },
      { id: 'e', emoji: '🗺️', en: 'Stare at the Flight Map', fr: 'Fixer la carte du vol' },
    ],
  },
  {
    id: 'fictional_worlds',
    emoji: '🌌',
    en: 'Fictional Worlds to Live In',
    fr: 'Mondes Fictifs où Vivre',
    items: [
      { id: 'a', emoji: '🪄', en: 'Wizarding World', fr: 'Monde des Sorciers' },
      { id: 'b', emoji: '🚀', en: 'Star Wars Galaxy', fr: 'Galaxie Star Wars' },
      { id: 'c', emoji: '💍', en: 'Middle-earth', fr: 'Terre du Milieu' },
      { id: 'd', emoji: '⚡', en: 'Pokémon World', fr: 'Monde Pokémon' },
      { id: 'e', emoji: '🌿', en: 'Studio Ghibli Town', fr: 'Village Studio Ghibli' },
    ],
  },
  {
    id: 'movie_snacks',
    emoji: '🍿',
    en: 'Cinema Snacks',
    fr: 'Snacks au Cinéma',
    items: [
      { id: 'a', emoji: '🍿', en: 'Buttered Popcorn', fr: 'Pop-corn beurré' },
      { id: 'b', emoji: '🍬', en: 'Sour Sweets', fr: 'Bonbons acidulés' },
      { id: 'c', emoji: '🧀', en: 'Nachos & Cheese', fr: 'Nachos au fromage' },
      { id: 'd', emoji: '🍫', en: 'Chocolate Bites', fr: 'Bouchées au chocolat' },
      { id: 'e', emoji: '🥖', en: 'Smuggled Full Meal', fr: 'Repas passé en douce' },
    ],
  },
  {
    id: 'first_dates',
    emoji: '💘',
    en: 'First Date Ideas',
    fr: 'Idées de Premier Rendez-Vous',
    items: [
      { id: 'a', emoji: '☕', en: 'Coffee & a Walk', fr: 'Café et balade' },
      { id: 'b', emoji: '🕹️', en: 'Arcade Bar', fr: 'Bar à jeux / Arcade' },
      { id: 'c', emoji: '🕯️', en: 'Fancy Candlelit Dinner', fr: 'Dîner chic aux chandelles' },
      { id: 'd', emoji: '⛳', en: 'Crazy Golf', fr: 'Mini-golf' },
      { id: 'e', emoji: '🍝', en: 'Cooking Together', fr: 'Cuisiner ensemble' },
    ],
  },
  {
    id: 'minor_inconveniences',
    emoji: '😤',
    en: 'Annoying Moments (Least to Most Infuriating)',
    fr: 'Petites Galères (Moins à Plus Rageant)',
    items: [
      { id: 'a', emoji: '🧦', en: 'Stepping in Water with Socks', fr: 'Chaussettes mouillées' },
      { id: 'b', emoji: '📶', en: 'Buffering Wi-Fi', fr: 'Wi-Fi qui rame' },
      { id: 'c', emoji: '🪫', en: 'Phone Dies at 1%', fr: 'Téléphone mort à 1%' },
      { id: 'd', emoji: '🚶', en: 'Stuck Behind Slow Walkers', fr: 'Bloqué derrière des gens lents' },
      { id: 'e', emoji: '🧱', en: 'Stepping on a LEGO', fr: 'Marcher sur un LEGO' },
    ],
  },
  {
    id: 'pasta_shapes',
    emoji: '🍝',
    en: 'Pasta Shapes',
    fr: 'Formes de Pâtes',
    items: [
      { id: 'a', emoji: '🥖', en: 'Rigatoni', fr: 'Rigatoni' },
      { id: 'b', emoji: '🍝', en: 'Spaghetti', fr: 'Spaghetti' },
      { id: 'c', emoji: '🥟', en: 'Ravioli', fr: 'Raviolis' },
      { id: 'd', emoji: '🌀', en: 'Fusilli', fr: 'Fusilli' },
      { id: 'e', emoji: '🧀', en: 'Macaroni', fr: 'Macaronis' },
    ],
  },
  {
    id: 'million_dollars',
    emoji: '💰',
    en: 'First Thing With £1 Million',
    fr: 'Premier Achat avec 1 Million',
    items: [
      { id: 'a', emoji: '🏡', en: 'Buy a Dream House', fr: 'Acheter la maison de rêve' },
      { id: 'b', emoji: '🌍', en: 'Travel the World', fr: 'Faire le tour du monde' },
      { id: 'c', emoji: '📈', en: 'Quit Job & Invest', fr: 'Démissionner & investir' },
      { id: 'd', emoji: '🍾', en: 'Throw an Epic Party', fr: 'Organiser une fête légendaire' },
      { id: 'e', emoji: '🏎️', en: 'Buy a Ridiculous Supercar', fr: 'Acheter une supercar' },
    ],
  },
  {
    id: 'karaoke_picks',
    emoji: '🎤',
    en: 'Karaoke Song Vibes',
    fr: 'Choix de Karaoké',
    items: [
      { id: 'a', emoji: '🎸', en: '80s Power Ballad', fr: 'Ballade rock années 80' },
      { id: 'b', emoji: '🏰', en: 'Disney Throwback', fr: 'Classique Disney' },
      { id: 'c', emoji: '🕺', en: '2000s Boy Band Hit', fr: 'Tube boys band 2000' },
      { id: 'd', emoji: '🎭', en: 'Dramatic Duet', fr: 'Duo dramatique' },
      { id: 'e', emoji: '🔥', en: 'Fast Rap You Barely Know', fr: 'Rap rapide mal maîtrisé' },
    ],
  },
  {
    id: 'board_games',
    emoji: '🎲',
    en: 'Game Night Classics',
    fr: 'Classiques de Soirée Jeux',
    items: [
      { id: 'a', emoji: '🌾', en: 'Catan', fr: 'Catane' },
      { id: 'b', emoji: '🎩', en: 'Monopoly', fr: 'Monopoly' },
      { id: 'c', emoji: '🃏', en: 'UNO', fr: 'UNO' },
      { id: 'd', emoji: '🕵️', en: 'Codenames', fr: 'Codenames' },
      { id: 'e', emoji: '🏎️', en: 'Mario Kart', fr: 'Mario Kart' },
    ],
  },
  {
    id: 'everyday_smells',
    emoji: '👃',
    en: 'Best Everyday Smells',
    fr: 'Meilleures Odeurs du Quotidien',
    items: [
      { id: 'a', emoji: '🥖', en: 'Freshly Baked Bread', fr: 'Pain chaud du four' },
      { id: 'b', emoji: '🌧️', en: 'Rain on Hot Tarmac', fr: 'Pluie sur le bitume chaud' },
      { id: 'c', emoji: '☕', en: 'Freshly Ground Coffee', fr: 'Café fraîchement moulu' },
      { id: 'd', emoji: '🔥', en: 'Campfire Smoke', fr: 'Feu de camp' },
      { id: 'e', emoji: '🚗', en: 'New Car Interior', fr: 'Voiture neuve' },
    ],
  },
  {
    id: 'late_excuses',
    emoji: '⏰',
    en: 'Excuses for Being Late (Most Believable to Wildest)',
    fr: 'Excuses de Retard (Plus Crédible à Plus Osée)',
    items: [
      { id: 'a', emoji: '🚦', en: 'Traffic Was Insane', fr: 'Bouchons incroyables' },
      { id: 'b', emoji: '🚆', en: 'Missed the Train', fr: 'Train raté de peu' },
      { id: 'c', emoji: '😴', en: 'Slept Through Alarm', fr: 'Réveil pas entendu' },
      { id: 'd', emoji: '🔑', en: "Couldn't Find My Keys", fr: 'Clés introuvables' },
      { id: 'e', emoji: '🛏️', en: '"5 Mins Away" (Still in Bed)', fr: '« J’arrive » (encore au lit)' },
    ],
  },
  {
    id: 'pets_to_own',
    emoji: '🐾',
    en: 'Pets to Own',
    fr: 'Animaux de Compagnie',
    items: [
      { id: 'a', emoji: '🐕', en: 'Golden Retriever', fr: 'Golden Retriever' },
      { id: 'b', emoji: '🐈', en: 'Chaotic Orange Cat', fr: 'Chat roux chaotique' },
      { id: 'c', emoji: '🦫', en: 'Chill Capybara', fr: 'Capybara zen' },
      { id: 'd', emoji: '🦜', en: 'Talking Parrot', fr: 'Perroquet bavard' },
      { id: 'e', emoji: '🐠', en: 'Low-Effort Goldfish', fr: 'Poisson rouge tranquille' },
    ],
  },
  {
    id: 'potato_forms',
    emoji: '🥔',
    en: 'Forms of Potato',
    fr: 'Façons de Manger la Patate',
    items: [
      { id: 'a', emoji: '🍟', en: 'Chips', fr: 'Frites' },
      { id: 'b', emoji: '🥣', en: 'Garlic Mashed Potatoes', fr: 'Purée à l’ail' },
      { id: 'c', emoji: '🧇', en: 'Crispy Hash Browns', fr: 'Röstis croustillants' },
      { id: 'd', emoji: '🥔', en: 'Loaded Jacket Potato', fr: 'Patate au four garnie' },
      { id: 'e', emoji: '🥨', en: 'Kettle Crisps', fr: 'Chips artisanales' },
    ],
  },
  {
    id: 'zombie_roles',
    emoji: '🧟',
    en: 'Zombie Apocalypse Squad Roles',
    fr: 'Rôles en Apocalypse Zombie',
    items: [
      { id: 'a', emoji: '🗺️', en: 'The Strategist', fr: 'Le Stratège' },
      { id: 'b', emoji: '🪓', en: 'The Weapons Expert', fr: "L'Expert en armes" },
      { id: 'c', emoji: '🩹', en: 'The Medic', fr: 'Le Médecin' },
      { id: 'd', emoji: '🤡', en: 'The Comic Relief', fr: 'Le Comique du groupe' },
      { id: 'e', emoji: '🏃', en: 'The Bait / Runner', fr: "L'Appât rapide" },
    ],
  },
  {
    id: 'tv_binges',
    emoji: '📺',
    en: 'TV Binge Genres',
    fr: 'Séries à Binge-Watcher',
    items: [
      { id: 'a', emoji: '🔍', en: 'True Crime Doc', fr: 'Docu True Crime' },
      { id: 'b', emoji: '😂', en: 'Comfort Sitcom Rewatch', fr: 'Sitcom réconfortante' },
      { id: 'c', emoji: '👑', en: 'Prestige Drama', fr: 'Drame prestigieux' },
      { id: 'd', emoji: '💅', en: 'Trashy Reality TV', fr: 'Télé-réalité addictive' },
      { id: 'e', emoji: '⚔️', en: 'Epic Anime', fr: 'Anime épique' },
    ],
  },
  {
    id: 'outdoor_activities',
    emoji: '🏕️',
    en: 'Outdoor Activities',
    fr: 'Activités en Plein Air',
    items: [
      { id: 'a', emoji: '🥾', en: 'Mountain Summit Hike', fr: 'Randonnée au sommet' },
      { id: 'b', emoji: '🔥', en: "Campfire & S'mores", fr: 'Feu de camp & chamallows' },
      { id: 'c', emoji: '🛶', en: 'Lake Kayaking', fr: 'Kayak sur un lac' },
      { id: 'd', emoji: '🧺', en: 'Sunny Park Picnic', fr: 'Pique-nique au parc' },
      { id: 'e', emoji: '✨', en: 'Midnight Stargazing', fr: 'Observer les étoiles' },
    ],
  },
  {
    id: 'sandwiches',
    emoji: '🥪',
    en: 'Ultimate Sandwiches',
    fr: 'Meilleurs Sandwichs',
    items: [
      { id: 'a', emoji: '🧀', en: 'Crispy Cheese Toastie', fr: 'Grilled cheese fondant' },
      { id: 'b', emoji: '🥓', en: 'Classic BLT', fr: 'BLT classique' },
      { id: 'c', emoji: '🥪', en: 'Triple-Decker Club', fr: 'Club sandwich' },
      { id: 'd', emoji: '🥖', en: 'Spicy Bánh Mì', fr: 'Bánh Mì épicé' },
      { id: 'e', emoji: '🥜', en: 'Peanut Butter & Jam', fr: 'Beurre de cacahuète confiture' },
    ],
  },
  {
    id: '2am_purchases',
    emoji: '🛒',
    en: '2 AM Impulse Purchases',
    fr: 'Achats Impulsifs à 2h du Mat',
    items: [
      { id: 'a', emoji: '🍳', en: 'Weird Kitchen Gadget', fr: 'Gadget de cuisine bizarre' },
      { id: 'b', emoji: '👟', en: "Trainers You Don't Need", fr: 'Baskets inutiles' },
      { id: 'c', emoji: '🎟️', en: 'Impulse Gig Tickets', fr: 'Billets de concert' },
      { id: 'd', emoji: '🧥', en: 'Oversized Cosy Hoodie', fr: 'Sweat géant ultra-doux' },
      { id: 'e', emoji: '🧸', en: 'Giant Plushie', fr: 'Peluche géante' },
    ],
  },
  {
    id: 'time_periods',
    emoji: '🕰️',
    en: 'Eras to Visit for a Weekend',
    fr: 'Époques à Visiter un Week-End',
    items: [
      { id: 'a', emoji: '🐪', en: 'Ancient Egypt', fr: 'Égypte antique' },
      { id: 'b', emoji: '🎷', en: 'Roaring 1920s', fr: 'Années folles (1920)' },
      { id: 'c', emoji: '🦖', en: 'Dinosaur Era', fr: 'Ère des dinosaures' },
      { id: 'd', emoji: '🎨', en: 'Renaissance Italy', fr: 'Italie de la Renaissance' },
      { id: 'e', emoji: '🤖', en: 'Year 3000', fr: "L'an 3000" },
    ],
  },
  {
    id: 'night_out_drinks',
    emoji: '🍸',
    en: 'Night-Out Drink Orders',
    fr: 'Boissons de Soirée',
    items: [
      { id: 'a', emoji: '🌶️', en: 'Spicy Margarita', fr: 'Margarita épicée' },
      { id: 'b', emoji: '🍺', en: 'Cold Craft Pint', fr: 'Bière artisanale fraîche' },
      { id: 'c', emoji: '☕', en: 'Espresso Martini', fr: 'Espresso Martini' },
      { id: 'd', emoji: '🍋', en: 'Gin & Tonic', fr: 'Gin Tonic' },
      { id: 'e', emoji: '🍓', en: 'Fancy Mocktail', fr: 'Cocktail sans alcool' },
    ],
  },
  {
    id: 'live_sports',
    emoji: '🏟️',
    en: 'Live Sports to Watch in Person',
    fr: 'Sports à Voir en Direct',
    items: [
      { id: 'a', emoji: '⚽', en: 'World Cup Football', fr: 'Coupe du monde de foot' },
      { id: 'b', emoji: '🏀', en: 'NBA Playoffs', fr: 'Playoffs NBA' },
      { id: 'c', emoji: '🏎️', en: 'Formula 1 Grand Prix', fr: 'Grand Prix de Formule 1' },
      { id: 'd', emoji: '🤸', en: 'Olympic Gymnastics', fr: 'Gymnastique olympique' },
      { id: 'e', emoji: '🎾', en: 'Tennis Grand Slam', fr: 'Grand Chelem de tennis' },
    ],
  },
  {
    id: 'bedroom_luxuries',
    emoji: '🛏️',
    en: 'Sleep & Bedroom Luxuries',
    fr: 'Luxes de la Chambre à Coucher',
    items: [
      { id: 'a', emoji: '🌑', en: 'Blackout Curtains', fr: 'Rideaux occultants' },
      { id: 'b', emoji: '❄️', en: 'Cold Side of the Pillow', fr: "Côté frais de l'oreiller" },
      { id: 'c', emoji: '🌀', en: 'White Noise Fan', fr: 'Ventilateur bruit blanc' },
      { id: 'd', emoji: '☁️', en: 'Giant Fluffy Duvet', fr: 'Couette nuage géante' },
      { id: 'e', emoji: '🔌', en: 'Extra-Long Charger Cable', fr: 'Câble chargeur extra-long' },
    ],
  },
  {
    id: 'signature_dishes',
    emoji: '👨‍🍳',
    en: 'Dishes to Flex Your Cooking Skills',
    fr: 'Plats pour Impressionner en Cuisine',
    items: [
      { id: 'a', emoji: '🍜', en: 'Homemade Ramen', fr: 'Ramen maison' },
      { id: 'b', emoji: '🍕', en: 'From-Scratch Pizza', fr: 'Pizza pâte maison' },
      { id: 'c', emoji: '🥩', en: 'Perfect Seared Steak', fr: 'Steak cuisson parfaite' },
      { id: 'd', emoji: '🌮', en: 'Fresh Guacamole & Salsa', fr: 'Guacamole & salsa maison' },
      { id: 'e', emoji: '🥐', en: 'Fresh Baked Pastries', fr: 'Viennoiseries maison' },
    ],
  },
  {
    id: 'instant_mood_boosters',
    emoji: '🌈',
    en: 'Instant Mood Boosters',
    fr: 'Boosters de Bonne Humeur',
    items: [
      { id: 'a', emoji: '🗓️', en: 'Surprise Day Off', fr: 'Jour de congé surprise' },
      { id: 'b', emoji: '🐶', en: 'Stroking a Random Dog', fr: 'Caresser un chien croisé' },
      { id: 'c', emoji: '💷', en: 'Finding a Tenner in a Jacket', fr: 'Trouver un billet dans une veste' },
      { id: 'd', emoji: '🙌', en: 'Plans You Dreaded Cancelled', fr: 'Sortie redoutée annulée' },
      { id: 'e', emoji: '🎶', en: 'Perfect Song on Shuffle', fr: 'La chanson parfaite en aléatoire' },
    ],
  },
  {
    id: 'theme_park_rides',
    emoji: '🎢',
    en: 'Theme Park Rides',
    fr: "Attractions de Parc d'Attractions",
    items: [
      { id: 'a', emoji: '🎢', en: 'Mega Rollercoaster', fr: 'Méga grand huit' },
      { id: 'b', emoji: '💦', en: 'Water Log Flume', fr: 'Bûches aquatiques' },
      { id: 'c', emoji: '🚗', en: 'Dodgems', fr: 'Auto-tamponneuses' },
      { id: 'd', emoji: '🎡', en: 'Giant Ferris Wheel', fr: 'Grande roue' },
      { id: 'e', emoji: '👻', en: 'Haunted Mansion', fr: 'Maison hantée' },
    ],
  },
  {
    id: 'street_foods',
    emoji: '🌮',
    en: 'World Street Foods',
    fr: 'Street-Foods du Monde',
    items: [
      { id: 'a', emoji: '🌮', en: 'Al Pastor Tacos', fr: 'Tacos al pastor' },
      { id: 'b', emoji: '🍜', en: 'Late-Night Ramen', fr: 'Ramen de minuit' },
      { id: 'c', emoji: '🧇', en: 'Belgian Waffles', fr: 'Gaufres belges' },
      { id: 'd', emoji: '🍟', en: 'Loaded Poutine', fr: 'Poutine bien garnie' },
      { id: 'e', emoji: '🥙', en: 'Crispy Falafel Wrap', fr: 'Wrap falafel croustillant' },
    ],
  },
  {
    id: 'guilty_pleasures',
    emoji: '🤫',
    en: 'Guilty Pleasures',
    fr: 'Plaisirs Coupables',
    items: [
      { id: 'a', emoji: '🍪', en: 'Eating Raw Cookie Dough', fr: 'Manger de la pâte à cookies crue' },
      { id: 'b', emoji: '🎤', en: 'Belting Songs in the Car', fr: 'Chanter à tue-tête en voiture' },
      { id: 'c', emoji: '📱', en: 'Stalking Old Classmates', fr: 'Stalker ses anciens camarades' },
      { id: 'd', emoji: '📺', en: 'Rewatching Teen Dramas', fr: 'Revoir des séries ado' },
      { id: 'e', emoji: '🧼', en: 'Oddly Satisfying Cleaning Clips', fr: 'Vidéos satisfaisantes de nettoyage' },
    ],
  },
  {
    id: 'school_subjects',
    emoji: '📚',
    en: 'School Subjects',
    fr: "Matières à l'École",
    items: [
      { id: 'a', emoji: '🎨', en: 'Art & Music', fr: 'Arts & Musique' },
      { id: 'b', emoji: '🏛️', en: 'History', fr: 'Histoire' },
      { id: 'c', emoji: '🧪', en: 'Science Lab', fr: 'Sciences & Labo' },
      { id: 'd', emoji: '⚽', en: 'P.E.', fr: 'Sport / EPS' },
      { id: 'e', emoji: '➗', en: 'Maths', fr: 'Maths' },
    ],
  },
  {
    id: 'travel_modes',
    emoji: '🚄',
    en: 'Ways to Travel',
    fr: 'Façons de Voyager',
    items: [
      { id: 'a', emoji: '🚄', en: 'High-Speed Train', fr: 'Train à grande vitesse' },
      { id: 'b', emoji: '🚘', en: 'Convertible Road Trip', fr: 'Road trip en décapotable' },
      { id: 'c', emoji: '🚢', en: 'Ocean Cruise Ship', fr: 'Paquebot de croisière' },
      { id: 'd', emoji: '✈️', en: 'First-Class Flight', fr: 'Vol en première classe' },
      { id: 'e', emoji: '🚐', en: 'Cosy Campervan', fr: 'Van aménagé' },
    ],
  },
  {
    id: 'desert_island',
    emoji: '🏝️',
    en: 'Desert Island Essentials',
    fr: 'Indispensables sur une Île Déserte',
    items: [
      { id: 'a', emoji: '🔪', en: 'Swiss Army Knife', fr: 'Couteau suisse' },
      { id: 'b', emoji: '🧴', en: 'Endless Sun Cream', fr: 'Crème solaire infinie' },
      { id: 'c', emoji: '🔊', en: 'Solar Speaker + Playlists', fr: 'Enceinte solaire + playlists' },
      { id: 'd', emoji: '🪢', en: 'Comfy Hammock', fr: 'Hamac ultra-confort' },
      { id: 'e', emoji: '🏐', en: 'Wilson the Volleyball', fr: 'Wilson le ballon de volley' },
    ],
  },
  {
    id: 'cheeses',
    emoji: '🧀',
    en: 'Cheese Hierarchy',
    fr: 'Hiérarchie des Fromages',
    items: [
      { id: 'a', emoji: '🍕', en: 'Melted Mozzarella', fr: 'Mozzarella fondue' },
      { id: 'b', emoji: '🧀', en: 'Mature Cheddar', fr: 'Cheddar affiné' },
      { id: 'c', emoji: '🥖', en: 'Creamy Brie', fr: 'Brie crémeux' },
      { id: 'd', emoji: '🔵', en: 'Stilton Blue Cheese', fr: 'Fromage bleu' },
      { id: 'e', emoji: '🍝', en: 'Parmigiano-Reggiano', fr: 'Parmesan' },
    ],
  },
  {
    id: 'holidays',
    emoji: '🎉',
    en: 'Celebrations & Bank Holidays',
    fr: 'Fêtes de l’Année',
    items: [
      { id: 'a', emoji: '🎄', en: 'Christmas', fr: 'Noël & Fêtes d’hiver' },
      { id: 'b', emoji: '🎃', en: 'Halloween', fr: 'Halloween' },
      { id: 'c', emoji: '🎆', en: "New Year's Eve", fr: 'Nouvel An' },
      { id: 'd', emoji: '☀️', en: 'Summer Bank Holiday', fr: 'Long week-end d’été' },
      { id: 'e', emoji: '🎂', en: 'Your Own Birthday', fr: 'Ton propre anniversaire' },
    ],
  },
  {
    id: 'compliments',
    emoji: '💖',
    en: 'Best Compliments to Receive',
    fr: 'Meilleurs Compliments à Recevoir',
    items: [
      { id: 'a', emoji: '😂', en: '"You are hilarious"', fr: '« Tu es hilarant(e) »' },
      { id: 'b', emoji: '✨', en: '"You have great taste"', fr: '« Tu as un goût incroyable »' },
      { id: 'c', emoji: '🔥', en: '"You look amazing"', fr: '« Tu es magnifique »' },
      { id: 'd', emoji: '🧠', en: '"You are so smart"', fr: '« Tu es super intelligent(e) »' },
      { id: 'e', emoji: '🤍', en: '"I feel safe with you"', fr: '« Je me sens bien avec toi »' },
    ],
  },
  {
    id: 'villain_lairs',
    emoji: '🌋',
    en: 'Supervillain Lairs',
    fr: 'Repaires de Super-Vilain',
    items: [
      { id: 'a', emoji: '🌋', en: 'Active Volcano Base', fr: 'Base dans un volcan actif' },
      { id: 'b', emoji: '🐙', en: 'Underwater Glass Dome', fr: 'Dôme de verre sous-marin' },
      { id: 'c', emoji: '🌙', en: 'Moon Crater Fortress', fr: 'Forteresse sur la Lune' },
      { id: 'd', emoji: '🏰', en: 'Haunted Gothic Castle', fr: 'Château gothique hanté' },
      { id: 'e', emoji: '🏙️', en: 'Secret Skyscraper Penthouse', fr: 'Penthouse secret au sommet' },
    ],
  },
  {
    id: 'group_chat_roles',
    emoji: '💬',
    en: 'Group Chat Personalities',
    fr: 'Personnalités de Groupe de Chat',
    items: [
      { id: 'a', emoji: '🐸', en: 'The Meme Spammer', fr: 'Le Spammeur de mèmes' },
      { id: 'b', emoji: '📅', en: 'The Event Organiser', fr: "L'Organisateur officiel" },
      { id: 'c', emoji: '👻', en: 'The Silent Lurker', fr: 'Le Fantôme qui lit tout' },
      { id: 'd', emoji: '🎙️', en: 'The 5-Min Voice Note Sender', fr: 'Le Roi des vocaux de 5 min' },
      { id: 'e', emoji: '⚡', en: 'The Instant Replier', fr: 'Celui qui répond en 2 sec' },
    ],
  },
  {
    id: 'fruits',
    emoji: '🍓',
    en: 'Fruit Tier List',
    fr: 'Classement des Fruits',
    items: [
      { id: 'a', emoji: '🥭', en: 'Ripe Mango', fr: 'Mangue bien mûre' },
      { id: 'b', emoji: '🍓', en: 'Fresh Strawberries', fr: 'Fraises fraîches' },
      { id: 'c', emoji: '🍉', en: 'Ice-Cold Watermelon', fr: 'Pastèque bien fraîche' },
      { id: 'd', emoji: '🍎', en: 'Crisp Red Apple', fr: 'Pomme croquante' },
      { id: 'e', emoji: '🍑', en: 'Juicy Peach', fr: 'Pêche juteuse' },
    ],
  },
  {
    id: 'snow_day',
    emoji: '☃️',
    en: 'Snow Day Activities',
    fr: 'Activités Jour de Neige',
    items: [
      { id: 'a', emoji: '☃️', en: 'Build a Giant Snowman', fr: 'Bonhomme de neige géant' },
      { id: 'b', emoji: '♨️', en: 'Outdoor Hot Tub', fr: 'Jacuzzi sous la neige' },
      { id: 'c', emoji: '🛋️', en: 'Pyjamas & Films All Day', fr: 'Pyjama & films toute la journée' },
      { id: 'd', emoji: '🛷', en: 'Sledging Down a Hill', fr: 'Descente en luge' },
      { id: 'e', emoji: '🍪', en: 'Bake Warm Biscuits', fr: 'Préparer des biscuits chauds' },
    ],
  },
  {
    id: 'mythical_roommates',
    emoji: '🐉',
    en: 'Mythical Creatures as a Flatmate',
    fr: 'Créatures Mythiques en Coloc',
    items: [
      { id: 'a', emoji: '🐉', en: 'Friendly Dragon', fr: 'Dragon sympa' },
      { id: 'b', emoji: '🦄', en: 'Wise Unicorn', fr: 'Licorne sage' },
      { id: 'c', emoji: '👺', en: 'Mischievous Goblin', fr: 'Gobelin farceur' },
      { id: 'd', emoji: '🦶', en: 'Chill Bigfoot', fr: 'Bigfoot super chill' },
      { id: 'e', emoji: '🧜', en: 'Dramatic Mermaid', fr: 'Sirène dramatique' },
    ],
  },
  {
    id: 'british_biscuits',
    emoji: '🍪',
    en: 'Ultimate Biscuits',
    fr: 'Meilleurs Biscuits',
    items: [
      { id: 'a', emoji: '🍫', en: 'Chocolate Digestive', fr: 'Biscuit digestif au chocolat' },
      { id: 'b', emoji: '🌾', en: 'Oaty Hobnob', fr: 'Biscuit croustillant à l’avoine' },
      { id: 'c', emoji: '🍓', en: 'Jammie Dodger', fr: 'Sablé à la confiture' },
      { id: 'd', emoji: '🍦', en: 'Custard Cream', fr: 'Biscuit fourré vanille' },
      { id: 'e', emoji: '🤎', en: 'Bourbon Cream', fr: 'Biscuit fourré chocolat' },
    ],
  },
  {
    id: 'crisp_flavours',
    emoji: '🥔',
    en: 'Crisp Flavours',
    fr: 'Parfums de Chips',
    items: [
      { id: 'a', emoji: '🧂', en: 'Ready Salted', fr: 'Nature salées' },
      { id: 'b', emoji: '🍋', en: 'Salt & Vinegar', fr: 'Sel et vinaigre' },
      { id: 'c', emoji: '🧀', en: 'Cheese & Onion', fr: 'Fromage et oignon' },
      { id: 'd', emoji: '🦐', en: 'Prawn Cocktail', fr: 'Cocktail de crevettes' },
      { id: 'e', emoji: '🥓', en: 'Smoky Bacon', fr: 'Bacon fumé' },
    ],
  },
  {
    id: 'pub_snacks',
    emoji: '🍺',
    en: 'Pub Snacks',
    fr: 'Snacks de Pub',
    items: [
      { id: 'a', emoji: '🥜', en: 'Dry Roasted Peanuts', fr: 'Cacahuètes grillées' },
      { id: 'b', emoji: '🥓', en: 'Pork Scratchings', fr: 'Grattons croustillants' },
      { id: 'c', emoji: '🍟', en: 'Bowl of Cheesy Chips', fr: 'Frites au fromage fondu' },
      { id: 'd', emoji: '🫒', en: 'Olives & Warm Bread', fr: 'Olives et pain chaud' },
      { id: 'e', emoji: '🍤', en: 'Scampi Fries', fr: 'Biscuits apéro scampi' },
    ],
  },
  {
    id: 'sunday_roast',
    emoji: '🍗',
    en: 'Sunday Roast Essentials',
    fr: 'Garnitures du Rôti du Dimanche',
    items: [
      { id: 'a', emoji: '🥐', en: 'Yorkshire Pudding', fr: 'Yorkshire Pudding' },
      { id: 'b', emoji: '🥔', en: 'Crispy Roast Potatoes', fr: 'Pommes de terre rôties' },
      { id: 'c', emoji: '🥕', en: 'Honey-Glazed Carrots', fr: 'Carottes glacées au miel' },
      { id: 'd', emoji: '🌭', en: 'Pigs in Blankets', fr: 'Saucisses roulées au bacon' },
      { id: 'e', emoji: '🥣', en: 'Lashings of Gravy', fr: 'Sauce brune maison' },
    ],
  },
  {
    id: 'friday_takeaways',
    emoji: '🥡',
    en: 'Friday Night Takeaways',
    fr: 'Plats à Emporter du Vendredi',
    items: [
      { id: 'a', emoji: '🐟', en: 'Fish & Chips', fr: 'Fish & Chips' },
      { id: 'b', emoji: '🍛', en: 'Indian Curry & Naan', fr: 'Curry indien et naan' },
      { id: 'c', emoji: '🍕', en: 'Stone-Baked Pizza', fr: 'Pizza feu de bois' },
      { id: 'd', emoji: '🥢', en: 'Chinese Crispy Duck', fr: 'Canard laqué croustillant' },
      { id: 'e', emoji: '🥙', en: 'Late-Night Kebab', fr: 'Kebab de fin de soirée' },
    ],
  },
  {
    id: 'british_weather',
    emoji: '🌧️',
    en: 'Classic Weather Complaints (Least to Most Grim)',
    fr: 'Plaintes Météo Classiques (Moins au Plus Pénible)',
    items: [
      { id: 'a', emoji: '🌧️', en: 'Sideways Drizzle', fr: 'Crachin qui mouille bien' },
      { id: 'b', emoji: '🥵', en: 'Muggy Heatwave', fr: 'Canicule étouffante' },
      { id: 'c', emoji: '💨', en: 'Freezing Wind Tunnel', fr: 'Vent glacial en pleine face' },
      { id: 'd', emoji: '☁️', en: 'Grey Skies for Weeks', fr: 'Ciel gris pendant des semaines' },
      { id: 'e', emoji: '🧊', en: 'Surprise Hailstorm', fr: 'Averse de grêle surprise' },
    ],
  },
  {
    id: 'queue_etiquette',
    emoji: '🚶',
    en: 'Queueing Crimes (Least to Most Unforgivable)',
    fr: "Crimes dans la File d'Attente",
    items: [
      { id: 'a', emoji: '👀', en: 'Subtle Queue-Jumping', fr: 'Doubler discrètement' },
      { id: 'b', emoji: '😬', en: 'Standing Too Close', fr: 'Coller la personne devant' },
      { id: 'c', emoji: '🪙', en: 'Slow Coin Counting', fr: 'Compter ses centimes lentement' },
      { id: 'd', emoji: '📢', en: 'Loud Speakerphone Call', fr: 'Appel sur haut-parleur' },
      { id: 'e', emoji: '👥', en: 'Saving a Spot for 6 Mates', fr: 'Garder la place pour 6 amis' },
    ],
  },
  {
    id: 'tea_and_hot_drinks',
    emoji: '🫖',
    en: 'Proper Hot Drinks',
    fr: 'Boissons Chaudes Réconfortantes',
    items: [
      { id: 'a', emoji: '🫖', en: "Builder's Tea", fr: 'Thé noir bien fort au lait' },
      { id: 'b', emoji: '🍋', en: 'Earl Grey', fr: 'Thé Earl Grey' },
      { id: 'c', emoji: '☕', en: 'Flat White', fr: 'Flat White' },
      { id: 'd', emoji: '🌶️', en: 'Spiced Chai Latte', fr: 'Chai latte épicé' },
      { id: 'e', emoji: '🌿', en: 'Peppermint Tea', fr: 'Infusion à la menthe' },
    ],
  },
  {
    id: 'chocolate_bars',
    emoji: '🍫',
    en: 'Corner Shop Chocolate Bars',
    fr: 'Barres Chocolatées de Bureau de Tabac',
    items: [
      { id: 'a', emoji: '🟣', en: 'Dairy Milk', fr: 'Chocolat au lait fondant' },
      { id: 'b', emoji: '🔴', en: 'KitKat', fr: 'KitKat' },
      { id: 'c', emoji: '🟡', en: 'Twix', fr: 'Twix' },
      { id: 'd', emoji: '🟠', en: 'Maltesers', fr: 'Maltesers' },
      { id: 'e', emoji: '🥜', en: 'Snickers', fr: 'Snickers' },
    ],
  },
  {
    id: 'petrol_station_treats',
    emoji: '⛽',
    en: 'Service Station Road-Trip Treats',
    fr: "Snacks d'Aire d'Autoroute",
    items: [
      { id: 'a', emoji: '🥐', en: 'Warm Sausage Roll', fr: 'Feuilleté saucisse chaud' },
      { id: 'b', emoji: '🍬', en: 'Share Bag of Sweets', fr: 'Gros sachet de bonbons' },
      { id: 'c', emoji: '🧊', en: 'Iced Coffee Can', fr: 'Canette de café glacé' },
      { id: 'd', emoji: '🥪', en: 'Meal Deal Sandwich', fr: 'Sandwich triangle formule' },
      { id: 'e', emoji: '🍫', en: 'Giant Chocolate Bar', fr: 'Tablette de chocolat géante' },
    ],
  },
  {
    id: 'festival_essentials',
    emoji: '🎪',
    en: 'Music Festival Essentials',
    fr: 'Indispensables de Festival',
    items: [
      { id: 'a', emoji: '🥾', en: 'Sturdy Wellies', fr: 'Bottes de pluie solides' },
      { id: 'b', emoji: '🔋', en: 'Portable Power Bank', fr: 'Batterie externe chargée' },
      { id: 'c', emoji: '🕶️', en: 'Sunglasses & Bucket Hat', fr: 'Lunettes de soleil & bob' },
      { id: 'd', emoji: '🪑', en: 'Comfy Folding Chair', fr: 'Chaise pliante confortable' },
      { id: 'e', emoji: '🧻', en: 'Pack of Wet Wipes', fr: 'Paquet de lingettes' },
    ],
  },
  {
    id: 'seaside_day',
    emoji: '🏖️',
    en: 'Seaside Day Classics',
    fr: 'Classiques du Bord de Mer',
    items: [
      { id: 'a', emoji: '🍟', en: 'Chips on the Pier', fr: 'Frites sur la jetée' },
      { id: 'b', emoji: '🪙', en: '2p Arcade Machines', fr: 'Machines à pièces de fête' },
      { id: 'c', emoji: '🍦', en: '99 Flake Ice Cream', fr: 'Glace italienne avec chocolat' },
      { id: 'd', emoji: '🕊️', en: 'Dodging Cheeky Seagulls', fr: 'Esquiver les mouettes voleuses' },
      { id: 'e', emoji: '🌊', en: 'Freezing Sea Dip', fr: 'Baignade dans une eau glacée' },
    ],
  },
  {
    id: 'tube_commute',
    emoji: '🚇',
    en: 'Commuting Nightmares (Least to Most Painful)',
    fr: 'Galères de Transports en Commun',
    items: [
      { id: 'a', emoji: '🧍', en: 'Standing Room Only', fr: 'Serré debout tout le trajet' },
      { id: 'b', emoji: '🔊', en: 'Music Without Headphones', fr: 'Musique sans écouteurs' },
      { id: 'c', emoji: '🚨', en: 'Delayed Signal Failure', fr: 'Arrêt prolongé en tunnel' },
      { id: 'd', emoji: '☂️', en: 'Wet Umbrella Drip', fr: 'Parapluie trempé contre toi' },
      { id: 'e', emoji: '🐟', en: 'Hot Tuna on the Train', fr: 'Thon chaud mangé dans le wagon' },
    ],
  },
  {
    id: 'pub_quiz_rounds',
    emoji: '🧠',
    en: 'Pub Quiz Rounds',
    fr: 'Manches de Quiz au Pub',
    items: [
      { id: 'a', emoji: '🎵', en: 'Music Intro Round', fr: 'Blind test musical' },
      { id: 'b', emoji: '🖼️', en: 'Picture Round', fr: 'Manche images' },
      { id: 'c', emoji: '🎬', en: 'Film & Telly', fr: 'Cinéma et séries' },
      { id: 'd', emoji: '🌍', en: 'Geography & Flags', fr: 'Géographie et drapeaux' },
      { id: 'e', emoji: '📚', en: 'General Knowledge', fr: 'Culture générale' },
    ],
  },
  {
    id: 'cosy_evenings',
    emoji: '🕯️',
    en: 'Cosy Night-In Rituals',
    fr: 'Rituels de Soirée Cocooning',
    items: [
      { id: 'a', emoji: '🛁', en: 'Hot Bubble Bath', fr: 'Bain moussant brûlant' },
      { id: 'b', emoji: '🛏️', en: 'Freshly Washed Bedding', fr: 'Draps tout juste lavés' },
      { id: 'c', emoji: '🕯️', en: 'Lighting a Scented Candle', fr: 'Allumer une bougie parfumée' },
      { id: 'd', emoji: '🧦', en: 'Thick Fluffy Socks', fr: 'Grosses chaussettes douillettes' },
      { id: 'e', emoji: '🎬', en: 'Rewatching a Comfort Film', fr: 'Revoir un film doudou' },
    ],
  },
  {
    id: 'household_upgrades',
    emoji: '🏠',
    en: 'Dream Home Upgrades',
    fr: 'Améliorations de Maison de Rêve',
    items: [
      { id: 'a', emoji: '🦶', en: 'Heated Bathroom Floors', fr: 'Sol chauffant salle de bain' },
      { id: 'b', emoji: '🥫', en: 'Walk-In Pantry', fr: 'Garde-manger géant' },
      { id: 'c', emoji: '🎥', en: 'Proper Home Cinema', fr: 'Vraie salle de cinéma' },
      { id: 'd', emoji: '🍕', en: 'Garden Pizza Oven', fr: 'Four à pizza au jardin' },
      { id: 'e', emoji: '📚', en: 'Secret Bookcase Door', fr: 'Porte secrète bibliothèque' },
    ],
  },
  {
    id: 'office_perks',
    emoji: '💼',
    en: 'Workplace Perks',
    fr: 'Avantages au Bureau',
    items: [
      { id: 'a', emoji: '📅', en: 'Four-Day Working Week', fr: 'Semaine de 4 jours' },
      { id: 'b', emoji: '☕', en: 'Free Barista Coffee', fr: 'Café barista gratuit' },
      { id: 'c', emoji: '🏡', en: 'Working From Home', fr: 'Télétravail libre' },
      { id: 'd', emoji: '🐶', en: 'Dog-Friendly Office', fr: 'Chiens acceptés au bureau' },
      { id: 'e', emoji: '✈️', en: 'Extra Paid Holiday Days', fr: 'Congés payés en plus' },
    ],
  },
  {
    id: 'wedding_moments',
    emoji: '💍',
    en: 'Best Parts of a Wedding',
    fr: "Meilleurs Moments d'un Mariage",
    items: [
      { id: 'a', emoji: '🥂', en: 'Open Bar Cocktails', fr: 'Open bar et cocktails' },
      { id: 'b', emoji: '🎤', en: 'Hilarious Best Man Speech', fr: 'Discours hilarant des témoins' },
      { id: 'c', emoji: '🕺', en: 'Chaos on the Dancefloor', fr: 'Folie sur la piste de danse' },
      { id: 'd', emoji: '🥓', en: 'Late-Night Bacon Butties', fr: 'Snacks chauds de minuit' },
      { id: 'e', emoji: '🎂', en: 'Three-Tier Wedding Cake', fr: 'Pièce montée / gâteau' },
    ],
  },
  {
    id: 'childhood_nostalgia',
    emoji: '📼',
    en: 'Childhood Throwbacks',
    fr: "Souvenirs d'Enfance",
    items: [
      { id: 'a', emoji: '⛺', en: 'Building a Blanket Fort', fr: 'Cabane en couvertures' },
      { id: 'b', emoji: '📺', en: 'Saturday Morning Cartoons', fr: 'Dessins animés du samedi matin' },
      { id: 'c', emoji: '🃏', en: 'Trading Playground Cards', fr: 'Échanger des cartes à la récré' },
      { id: 'd', emoji: '🌙', en: 'Staying Up Past Bedtime', fr: 'Veiller après l’heure du coucher' },
      { id: 'e', emoji: '🍦', en: 'Ice Cream Van Jingle', fr: 'Camion de glaces dans la rue' },
    ],
  },
  {
    id: 'cooking_herbs',
    emoji: '🌿',
    en: 'Kitchen Flavour Heroes',
    fr: 'Indispensables de la Cuisine',
    items: [
      { id: 'a', emoji: '🧄', en: 'Fresh Garlic', fr: 'Ail frais' },
      { id: 'b', emoji: '🌶️', en: 'Smoked Paprika', fr: 'Paprika fumé' },
      { id: 'c', emoji: '🧂', en: 'Flaky Sea Salt', fr: 'Fleur de sel' },
      { id: 'd', emoji: '🍋', en: 'Zesty Fresh Lemon', fr: 'Citron frais pressé' },
      { id: 'e', emoji: '🔥', en: 'Crushed Chilli Flakes', fr: 'Piment concassé' },
    ],
  },
  {
    id: 'condiments',
    emoji: '🥫',
    en: 'Condiment Tier List',
    fr: 'Classement des Sauces',
    items: [
      { id: 'a', emoji: '🍅', en: 'Tomato Ketchup', fr: 'Ketchup' },
      { id: 'b', emoji: '🧄', en: 'Garlic Mayo', fr: 'Mayonnaise à l’ail' },
      { id: 'c', emoji: '🌶️', en: 'Sweet Chilli Sauce', fr: 'Sauce sweet chilli' },
      { id: 'd', emoji: '🔥', en: 'Hot Sriracha', fr: 'Sauce Sriracha' },
      { id: 'e', emoji: '🟤', en: 'Brown Sauce', fr: 'Sauce brune HP' },
    ],
  },
  {
    id: 'fitness_vibes',
    emoji: '🏋️',
    en: 'Ways to Stay Active',
    fr: 'Façons de Faire du Sport',
    items: [
      { id: 'a', emoji: '🏃', en: 'Scenic Park Run', fr: 'Footing au parc' },
      { id: 'b', emoji: '⚽', en: 'Five-a-Side Football', fr: 'Foot à cinq entre amis' },
      { id: 'c', emoji: '🧘', en: 'Hot Yoga Class', fr: 'Cours de yoga' },
      { id: 'd', emoji: '🏋️', en: 'Lifting Heavy Weights', fr: 'Séance de musculation' },
      { id: 'e', emoji: '🏊', en: 'Open-Water Swim', fr: 'Nage en eau libre' },
    ],
  },
  {
    id: 'card_and_pub_games',
    emoji: '🎯',
    en: 'Pub & Table Games',
    fr: 'Jeux de Bar et de Table',
    items: [
      { id: 'a', emoji: '🎯', en: 'Darts', fr: 'Fléchettes' },
      { id: 'b', emoji: '🎱', en: 'Pool', fr: 'Billard' },
      { id: 'c', emoji: '⚽', en: 'Table Football', fr: 'Baby-foot' },
      { id: 'd', emoji: '🧱', en: 'Giant Jenga', fr: 'Jenga géant' },
      { id: 'e', emoji: '♠️', en: 'Classic Poker', fr: 'Poker classique' },
    ],
  },
  {
    id: 'music_instruments',
    emoji: '🎸',
    en: 'Instruments to Master Instantly',
    fr: 'Instruments à Maîtriser sur le Champ',
    items: [
      { id: 'a', emoji: '🎸', en: 'Electric Guitar', fr: 'Guitare électrique' },
      { id: 'b', emoji: '🎹', en: 'Grand Piano', fr: 'Piano à queue' },
      { id: 'c', emoji: '🎷', en: 'Jazz Saxophone', fr: 'Saxophone jazz' },
      { id: 'd', emoji: '🥁', en: 'Rock Drums', fr: 'Batterie rock' },
      { id: 'e', emoji: '🎻', en: 'Classical Violin', fr: 'Violon classique' },
    ],
  },
  {
    id: 'city_breaks',
    emoji: '🏙️',
    en: 'European City Breaks',
    fr: 'Escapades en Europe',
    items: [
      { id: 'a', emoji: '🍝', en: 'Rome for Pasta', fr: 'Rome pour les pâtes' },
      { id: 'b', emoji: '☀️', en: 'Barcelona for Sun', fr: 'Barcelone pour le soleil' },
      { id: 'c', emoji: '🚲', en: 'Amsterdam by Bike', fr: 'Amsterdam à vélo' },
      { id: 'd', emoji: '🏰', en: 'Prague for Architecture', fr: 'Prague pour les vues' },
      { id: 'e', emoji: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', en: 'Edinburgh for Charm', fr: 'Édimbourg pour le charme' },
    ],
  },
  {
    id: 'bakery_treats',
    emoji: '🥐',
    en: 'Bakery Counter Picks',
    fr: 'Choix à la Boulangerie',
    items: [
      { id: 'a', emoji: '🌀', en: 'Cinnamon Bun', fr: 'Roulé à la cannelle' },
      { id: 'b', emoji: '🍫', en: 'Pain au Chocolat', fr: 'Pain au chocolat' },
      { id: 'c', emoji: '🍓', en: 'Warm Scone with Jam', fr: 'Scone chaud et confiture' },
      { id: 'd', emoji: '🥐', en: 'Almond Croissant', fr: 'Croissant aux amandes' },
      { id: 'e', emoji: '🍩', en: 'Glazed Doughnut', fr: 'Donut glacé' },
    ],
  },
  {
    id: 'soups',
    emoji: '🍲',
    en: 'Winter Warmer Soups',
    fr: "Soupes Réconfortantes d'Hiver",
    items: [
      { id: 'a', emoji: '🍅', en: 'Roasted Tomato & Basil', fr: 'Tomate rôtie et basilic' },
      { id: 'b', emoji: '🥔', en: 'Chunky Leek & Potato', fr: 'Poireaux pommes de terre' },
      { id: 'c', emoji: '🍜', en: 'Spicy Thai Laksa', fr: 'Laksa thaï épicé' },
      { id: 'd', emoji: '🧅', en: 'French Onion Soup', fr: "Soupe à l'oignon gratinée" },
      { id: 'e', emoji: '🍗', en: 'Classic Chicken Noodle', fr: 'Bouillon poulet nouilles' },
    ],
  },
  {
    id: 'dips',
    emoji: '🥣',
    en: 'Party Dips',
    fr: 'Sauces Apéro à Partager',
    items: [
      { id: 'a', emoji: '🫘', en: 'Creamy Hummus', fr: 'Houmous crémeux' },
      { id: 'b', emoji: '🥑', en: 'Chunky Guacamole', fr: 'Guacamole maison' },
      { id: 'c', emoji: '🥒', en: 'Cool Tzatziki', fr: 'Tzatziki bien frais' },
      { id: 'd', emoji: '🧀', en: 'Baked Camembert', fr: 'Camembert rôti au four' },
      { id: 'e', emoji: '🌶️', en: 'Spicy Salsa', fr: 'Salsa relevée' },
    ],
  },
  {
    id: 'phone_notifications',
    emoji: '🔔',
    en: 'Best Phone Notifications',
    fr: 'Meilleures Notifications',
    items: [
      { id: 'a', emoji: '💷', en: '"Salary Paid"', fr: '« Salaire versé »' },
      { id: 'b', emoji: '📦', en: '"Parcel Delivered"', fr: '« Colis livré »' },
      { id: 'c', emoji: '✈️', en: '"Flight Upgraded"', fr: '« Vol surclassé »' },
      { id: 'd', emoji: '🎉', en: '"Drinks Tonight?"', fr: '« Un verre ce soir ? »' },
      { id: 'e', emoji: '💌', en: '"Text From Your Crush"', fr: '« Message de ton crush »' },
    ],
  },
  {
    id: 'supermarket_aisles',
    emoji: '🛒',
    en: 'Best Supermarket Aisles',
    fr: 'Meilleurs Rayons de Supermarché',
    items: [
      { id: 'a', emoji: '🥖', en: 'Fresh Bakery', fr: 'Boulangerie fraîche' },
      { id: 'b', emoji: '🍜', en: 'World Foods Aisle', fr: 'Rayon produits du monde' },
      { id: 'c', emoji: '🥔', en: 'Crisps & Snacks', fr: 'Chips et apéritifs' },
      { id: 'd', emoji: '🧀', en: 'Fancy Cheese Counter', fr: 'Rayon fromagerie' },
      { id: 'e', emoji: '🔧', en: 'Middle Aisle Mystery Deals', fr: 'Allée centrale promos folles' },
    ],
  },
  {
    id: 'movie_tropes',
    emoji: '🎥',
    en: 'Classic Film Tropes',
    fr: 'Clichés de Cinéma',
    items: [
      { id: 'a', emoji: '💥', en: 'Walking Away From Explosions', fr: 'Marcher dos à une explosion' },
      { id: 'b', emoji: '🌧️', en: 'Dramatic Rain Kiss', fr: 'Baiser dramatique sous la pluie' },
      { id: 'c', emoji: '🥊', en: 'Training Montage', fr: 'Montage d’entraînement épique' },
      { id: 'd', emoji: '🕵️', en: 'Plot-Twist Villain Reveal', fr: 'Révélation choc du méchant' },
      { id: 'e', emoji: '🏎️', en: 'High-Speed Car Chase', fr: 'Course-poursuite en voiture' },
    ],
  },
  {
    id: 'coffee_shops',
    emoji: '☕',
    en: 'Café Order Personalities',
    fr: 'Commandes au Café',
    items: [
      { id: 'a', emoji: '🥛', en: 'Oat Flat White', fr: 'Flat white lait d’avoine' },
      { id: 'b', emoji: '☕', en: 'Classic Cappuccino', fr: 'Cappuccino classique' },
      { id: 'c', emoji: '🧊', en: 'Iced Caramel Latte', fr: 'Latte glacé caramel' },
      { id: 'd', emoji: '🖤', en: 'Black Americano', fr: 'Café allongé noir' },
      { id: 'e', emoji: '🥐', en: 'Fancy Pistachio Pastry', fr: 'Viennoiserie à la pistache' },
    ],
  },
  {
    id: 'dog_breeds',
    emoji: '🐕',
    en: 'Dog Breeds to Befriend',
    fr: 'Races de Chiens à Câliner',
    items: [
      { id: 'a', emoji: '🦊', en: 'Cheeky Corgi', fr: 'Corgi malicieux' },
      { id: 'b', emoji: '☁️', en: 'Fluffy Samoyed', fr: 'Samoyède tout doux' },
      { id: 'c', emoji: '🐕', en: 'Loyal Labrador', fr: 'Labrador fidèle' },
      { id: 'd', emoji: '🌭', en: 'Tiny Dachshund', fr: 'Petit teckel' },
      { id: 'e', emoji: '💨', en: 'Zoomy Greyhound', fr: 'Lévrier ultra rapide' },
    ],
  },
  {
    id: 'texting_habits',
    emoji: '💬',
    en: 'Texting Red Flags (Least to Most Annoying)',
    fr: 'Mauvaises Habitudes par SMS',
    items: [
      { id: 'a', emoji: '👀', en: 'Leaving You on Read', fr: 'Laisser en « Vu »' },
      { id: 'b', emoji: '😐', en: 'Replying "K."', fr: 'Répondre juste « Ok. »' },
      { id: 'c', emoji: '👻', en: 'Three-Day Ghosting', fr: 'Répondre 3 jours plus tard' },
      { id: 'd', emoji: '💬', en: 'Typing Dots Then Nothing', fr: 'Écrit puis n’envoie rien' },
      { id: 'e', emoji: '🔔', en: '12 One-Word Texts in a Row', fr: '12 messages d’un mot d’affilée' },
    ],
  },
  {
    id: 'historical_inventions',
    emoji: '💡',
    en: 'Greatest Inventions Ever',
    fr: 'Plus Grandes Inventions',
    items: [
      { id: 'a', emoji: '🌐', en: 'The Internet', fr: 'Internet' },
      { id: 'b', emoji: '🚿', en: 'Hot Running Showers', fr: 'Douches chaudes' },
      { id: 'c', emoji: '✈️', en: 'Commercial Flights', fr: 'Avions commerciaux' },
      { id: 'd', emoji: '❄️', en: 'Air Conditioning', fr: 'Climatisation' },
      { id: 'e', emoji: '🎧', en: 'Noise-Cancelling Headphones', fr: 'Casque à réduction de bruit' },
    ],
  },
  {
    id: 'dinner_party_roles',
    emoji: '🍷',
    en: 'Dinner Party Guest Roles',
    fr: 'Rôles en Dîner entre Amis',
    items: [
      { id: 'a', emoji: '👨‍🍳', en: 'The Head Chef', fr: 'Le Chef cuistot' },
      { id: 'b', emoji: '🍷', en: 'The Wine Pourer', fr: 'Le Sommelier officiel' },
      { id: 'c', emoji: '🎵', en: 'The Playlist DJ', fr: 'Le DJ de la playlist' },
      { id: 'd', emoji: '🎭', en: 'The Storyteller', fr: 'Le Conteur d’anecdotes' },
      { id: 'e', emoji: '🧽', en: 'The Washing-Up Hero', fr: 'Le Héros de la vaisselle' },
    ],
  },
  {
    id: 'sleep_positions',
    emoji: '😴',
    en: 'Sleeping Setups',
    fr: 'Positions pour Dormir',
    items: [
      { id: 'a', emoji: '⭐', en: 'Starfish Across the Bed', fr: 'Étoile de mer sur tout le lit' },
      { id: 'b', emoji: '🥐', en: 'Cosy Side Curl', fr: 'En boule sur le côté' },
      { id: 'c', emoji: '🦶', en: 'One Foot Out of the Duvet', fr: 'Un pied hors de la couette' },
      { id: 'd', emoji: '🪵', en: 'Flat on Your Back', fr: 'Droit sur le dos' },
      { id: 'e', emoji: '🏔️', en: 'Pillow Mountain Fortress', fr: 'Forteresse d’oreillers' },
    ],
  },
  {
    id: 'charity_shop_finds',
    emoji: '🧥',
    en: 'Charity Shop & Vintage Finds',
    fr: 'Trésors de Friperie & Brocante',
    items: [
      { id: 'a', emoji: '🧥', en: 'Vintage Leather Jacket', fr: 'Veste en cuir vintage' },
      { id: 'b', emoji: '💿', en: 'Rare Vinyl Record', fr: 'Vinyle rare de collection' },
      { id: 'c', emoji: '⚽', en: 'Retro Football Shirt', fr: 'Maillot de foot rétro' },
      { id: 'd', emoji: '☕', en: 'Quirky Ceramic Mug', fr: 'Mug en céramique insolite' },
      { id: 'e', emoji: '📷', en: 'Classic Film Camera', fr: 'Appareil photo argentique' },
    ],
  },
  {
    id: 'airport_rituals',
    emoji: '🛂',
    en: 'Pre-Flight Airport Rituals',
    fr: "Rituels d'Aéroport Avant Vol",
    items: [
      { id: 'a', emoji: '🍺', en: '6 AM Airport Pint', fr: 'Pinte matinale à l’aéroport' },
      { id: 'b', emoji: '🧴', en: 'Duty-Free Perfume Spray', fr: 'Test parfums en duty-free' },
      { id: 'c', emoji: '🥐', en: 'Overpriced Pretzel & Coffee', fr: 'Café et viennoiserie hors de prix' },
      { id: 'd', emoji: '🚪', en: 'Checking the Gate 10 Times', fr: 'Vérifier la porte 10 fois' },
      { id: 'e', emoji: '🛫', en: 'Watching Planes Take Off', fr: 'Regarder décoller les avions' },
    ],
  },
  {
    id: 'ice_lollies',
    emoji: '🍦',
    en: 'Hot-Day Ice Lollies',
    fr: "Glaces d'Été en Bâtonnet",
    items: [
      { id: 'a', emoji: '🍫', en: 'Classic Magnum', fr: 'Magnum classique' },
      { id: 'b', emoji: '🥭', en: 'Fruity Solero', fr: 'Solero exotique' },
      { id: 'c', emoji: '🌀', en: 'Twister Lolly', fr: 'Glace Twister' },
      { id: 'd', emoji: '🍊', en: 'Calippo Tube', fr: 'Calippo à pousser' },
      { id: 'e', emoji: '🚀', en: 'Rocket Ice Lolly', fr: 'Glace fusée à l’eau' },
    ],
  },
  {
    id: 'garden_bbq',
    emoji: '🔥',
    en: 'Summer BBQ Essentials',
    fr: 'Indispensables du Barbecue',
    items: [
      { id: 'a', emoji: '🧀', en: 'Charred Halloumi Skewers', fr: 'Brochettes d’halloumi grillé' },
      { id: 'b', emoji: '🍔', en: 'Smash Burgers', fr: 'Smash burgers maison' },
      { id: 'c', emoji: '🌽', en: 'Buttered Corn on the Cob', fr: 'Épis de maïs au beurre' },
      { id: 'd', emoji: '🍹', en: "Cold Pitcher of Pimm's", fr: 'Pichet de cocktail bien frais' },
      { id: 'e', emoji: '🍡', en: 'Toasted Marshmallows', fr: 'Chamallows grillés' },
    ],
  },
  {
    id: 'life_milestones',
    emoji: '🌟',
    en: 'Underrated Adulting Wins',
    fr: "Petites Victoires d'Adulte",
    items: [
      { id: 'a', emoji: '🥡', en: 'Matching Tupperware Lids', fr: 'Tous les couvercles assortis' },
      { id: 'b', emoji: '📧', en: 'Reaching Inbox Zero', fr: 'Boîte mail à zéro' },
      { id: 'c', emoji: '🍳', en: 'Owning a Really Good Pan', fr: 'Avoir une super poêle' },
      { id: 'd', emoji: '🚗', en: 'Parallel Parking First Try', fr: 'Créneau réussi du premier coup' },
      { id: 'e', emoji: '🪴', en: 'Keeping a Houseplant Alive', fr: 'Garder une plante en vie' },
    ],
  },
];

/* ============================================================================
 *  PERSISTENT SHUFFLE-DECK QUEUE (LOCALSTORAGE ANTI-REPEAT)
 * ========================================================================== */
const DECK_QUEUE_KEY = 'vibecheck_deck_queue_v1';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function readDeckState() {
  try {
    const raw = localStorage.getItem(DECK_QUEUE_KEY);
    if (!raw) return { queue: [], recent: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { queue: [], recent: [] };
    const validIds = new Set(RANKING_SETS.map((t) => t.id));
    const seenInQueue = new Set();
    const queue = Array.isArray(parsed.queue)
      ? parsed.queue.filter((id) => {
          if (typeof id !== 'string' || !validIds.has(id) || seenInQueue.has(id)) return false;
          seenInQueue.add(id);
          return true;
        })
      : [];
    const recent = Array.isArray(parsed.recent)
      ? parsed.recent.filter((id) => typeof id === 'string' && validIds.has(id)).slice(-5)
      : [];
    return { queue, recent };
  } catch {
    return { queue: [], recent: [] };
  }
}

function writeDeckState(state) {
  try {
    localStorage.setItem(
      DECK_QUEUE_KEY,
      JSON.stringify({
        queue: Array.isArray(state.queue) ? state.queue : [],
        recent: Array.isArray(state.recent) ? state.recent.slice(-5) : [],
      })
    );
  } catch {
    // ignore storage quota or private-mode errors
  }
}

function buildFreshDeck(recentIds = []) {
  const allIds = RANKING_SETS.map((t) => t.id);
  const validSet = new Set(allIds);
  const lastFive = recentIds.filter((id) => validSet.has(id)).slice(-5);
  const lastFiveSet = new Set(lastFive);
  const front = shuffleArray(allIds.filter((id) => !lastFiveSet.has(id)));
  const back = shuffleArray(lastFive);
  return [...front, ...back];
}

function pickTopicsForGame(count) {
  const state = readDeckState();
  let queue = [...state.queue];
  let recent = [...state.recent];
  const chosen = [];
  const chosenSet = new Set();

  let safety = 0;
  while (chosen.length < count && safety < RANKING_SETS.length * 3) {
    safety += 1;
    if (queue.length === 0) {
      queue = buildFreshDeck(recent);
    }
    const nextId = queue.shift();
    if (!nextId || chosenSet.has(nextId)) continue;
    chosen.push(nextId);
    chosenSet.add(nextId);
    recent = [...recent.filter((id) => id !== nextId), nextId].slice(-5);
  }

  writeDeckState({ queue, recent });
  return chosen;
}

const TOPIC_MAP = Object.fromEntries(RANKING_SETS.map((t) => [t.id, t]));

/* ============================================================================
 *  WEB AUDIO SYNTHESIZED SFX
 * ========================================================================== */
function createSfxEngine() {
  let ctx = null;
  function getCtx() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', gainPeak = 0.14, delay = 0, endFreq = null) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    tap() {
      playTone(540, 0.075, 'triangle', 0.12, 0, 680);
    },
    remove() {
      playTone(420, 0.08, 'triangle', 0.1, 0, 290);
    },
    lockIn() {
      playTone(523.25, 0.12, 'triangle', 0.15, 0);
      playTone(783.99, 0.22, 'sine', 0.16, 0.09);
    },
    playerReady() {
      playTone(659.25, 0.11, 'sine', 0.12, 0);
      playTone(880, 0.16, 'triangle', 0.12, 0.07);
    },
    reveal() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, i) => playTone(n, 0.34, 'triangle', 0.14, i * 0.08));
    },
    perfect() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach((n, i) => playTone(n, 0.38, 'triangle', 0.16, i * 0.075));
      playTone(1046.5, 0.55, 'sine', 0.12, 0.32);
    },
    podium() {
      const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
      chord.forEach((n, i) => playTone(n, 0.6, 'triangle', 0.12, i * 0.065));
    },
  };
}

/* ============================================================================
 *  RANKING PICKER COMPONENT (PHONE)
 * ========================================================================== */
function RankingPicker({
  items,
  order,
  onChangeOrder,
  onLock,
  lockLabel,
  locking = false,
  L,
  lang,
  playTap,
  playRemove,
}) {
  const itemById = useMemo(() => Object.fromEntries(items.map((it) => [it.id, it])), [items]);
  const unranked = items.filter((it) => !order.includes(it.id));
  const isComplete = order.length === 5;

  const handleAdd = (id) => {
    if (order.includes(id) || order.length >= 5) return;
    playTap();
    onChangeOrder([...order, id]);
  };

  const handleRemoveAt = (idx) => {
    playRemove();
    const next = [...order];
    next.splice(idx, 1);
    onChangeOrder(next);
  };

  const handleMove = (idx, dir, e) => {
    e.stopPropagation();
    const target = idx + dir;
    if (target < 0 || target >= order.length) return;
    playTap();
    const next = [...order];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeOrder(next);
  };

  const handleClear = () => {
    if (!order.length) return;
    playRemove();
    onChangeOrder([]);
  };

  return (
    <div className="vc-picker">
      <div className="vc-slots">
        {[0, 1, 2, 3, 4].map((slotIdx) => {
          const id = order[slotIdx];
          const item = id ? itemById[id] : null;
          const isNext = !item && slotIdx === order.length;

          return (
            <div
              key={slotIdx}
              className={`vc-slot ${item ? 'filled' : 'empty'} ${isNext ? 'next-target' : ''} ${slotIdx === 0 ? 'rank-1' : ''}`}
              onClick={() => item && handleRemoveAt(slotIdx)}
            >
              <div className="vc-slot-rank">
                {slotIdx + 1}
              </div>

              {item ? (
                <>
                  <span className="vc-slot-emoji">{item.emoji}</span>
                  <span className="vc-slot-label">{item[lang] || item.en}</span>
                  <div className="vc-slot-controls">
                    <button
                      type="button"
                      className="vc-arrow-btn"
                      disabled={slotIdx === 0}
                      onClick={(e) => handleMove(slotIdx, -1, e)}
                      aria-label="Move up"
                    >
                      <ChevronUp size={18} />
                    </button>
                    <button
                      type="button"
                      className="vc-arrow-btn"
                      disabled={slotIdx === order.length - 1}
                      onClick={(e) => handleMove(slotIdx, 1, e)}
                      aria-label="Move down"
                    >
                      <ChevronDown size={18} />
                    </button>
                  </div>
                </>
              ) : (
                <span className="vc-slot-placeholder">
                  {slotIdx === 0 ? L.bestLabel : slotIdx === 4 ? L.worstLabel : `#${slotIdx + 1}`}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {unranked.length > 0 ? (
        <div className="vc-pool-section">
          <div className="vc-pool-hint">{L.tapToRank}</div>
          <div className="vc-pool">
            {unranked.map((item) => (
              <button
                key={item.id}
                type="button"
                className="vc-pool-pill"
                onClick={() => handleAdd(item.id)}
              >
                <span className="vc-pool-emoji">{item.emoji}</span>
                <span>{item[lang] || item.en}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="vc-pool-hint ready-hint">{L.allRankedHint}</div>
      )}

      <div className="vc-picker-actions">
        <button
          type="button"
          className="vc-btn-ghost"
          onClick={handleClear}
          disabled={!order.length || locking}
        >
          <Trash2 size={16} /> {L.clear}
        </button>
        <button
          type="button"
          className="vc-btn-primary vc-lock-btn"
          disabled={!isComplete || locking}
          onClick={onLock}
        >
          <Lock size={17} /> {lockLabel}
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 *  MAIN COMPONENT: VIBECHECK
 * ========================================================================== */
export default function VibeCheck({
  role,
  roomCode,
  players = [],
  me,
  settings = {},
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
  renderReactions,
}) {
  const L = UI[lang === 'fr' ? 'fr' : 'en'];
  const safeLang = lang === 'fr' ? 'fr' : 'en';
  const cleanRoom = (roomCode || 'ROOM').toUpperCase().trim();
  const totalRounds = Number(settings?.rounds) === 8 ? 8 : 5;

  const statePath = `lobbies/${cleanRoom}/gameState_vibecheck`;
  const inboxPath = `lobbies/${cleanRoom}/gameInbox_vibecheck`;

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [draftOrder, setDraftOrder] = useState([]);
  const [hideSecret, setHideSecret] = useState(false);
  const [locking, setLocking] = useState(false);

  const sfxRef = useRef(null);
  const mutedRef = useRef(muted);
  const gameStateRef = useRef(null);
  const playersRef = useRef(players);
  playersRef.current = players;
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const prevPhaseRef = useRef(null);
  const prevGuessCountRef = useRef(0);

  if (!sfxRef.current) {
    sfxRef.current = createSfxEngine();
  }
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const playSfx = useCallback((name) => {
    if (mutedRef.current || !sfxRef.current?.[name]) return;
    sfxRef.current[name]();
  }, []);

  const playerMap = useMemo(() => {
    const map = {};
    for (const p of players) {
      if (p?.id) map[p.id] = p;
    }
    return map;
  }, [players]);

  /* --------------------------------------------------------------------------
   *  HOST: GAME LIFECYCLE & STATE WRITER
   * ------------------------------------------------------------------------ */
  const writeGameState = useCallback(
    (nextState) => {
      gameStateRef.current = nextState;
      setGameState(nextState);
      set(ref(db, statePath), sanitizeForRtdb(nextState)).catch(() => {});
    },
    [statePath]
  );

  const buildRoundState = useCallback(
    (base, roundIndex) => {
      const topicId = base.topicIds[roundIndex] || RANKING_SETS[0].id;
      const masterId = base.masterOrder[roundIndex % base.masterOrder.length] || players[0]?.id || '';
      const shuffledItemIds = shuffleArray(['a', 'b', 'c', 'd', 'e']);
      return {
        ...base,
        phase: 'MASTER_RANK',
        roundIndex,
        topicId,
        masterId,
        shuffledItemIds,
        masterRanking: null,
        guesses: {},
        roundResults: null,
        updatedAt: Date.now(),
      };
    },
    [players]
  );

  const startNewGame = useCallback(() => {
    if (role !== 'host') return;
    const pIds = players.map((p) => p.id).filter(Boolean);
    const masterOrder = shuffleArray(pIds.length ? pIds : ['host']);
    const topicIds = pickTopicsForGame(totalRounds);
    const scores = {};
    const stats = {};
    for (const p of players) {
      scores[p.id] = 0;
      stats[p.id] = { exactMatches: 0, perfects: 0, masterBonuses: 0 };
    }
    const base = {
      gameId: `vc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      totalRounds,
      topicIds,
      masterOrder,
      scores,
      stats,
    };
    currentGameIdRef.current = base.gameId;
    const initial = buildRoundState(base, 0);
    remove(ref(db, inboxPath)).catch(() => {});
    writeGameState(initial);
  }, [role, players, totalRounds, buildRoundState, inboxPath, writeGameState]);

  const computeRevealAndTransition = useCallback(
    (cur) => {
      if (!cur || cur.phase !== 'GUESS_RANK') return;
      const masterRanking = cur.masterRanking || cur.shuffledItemIds || ['a', 'b', 'c', 'd', 'e'];
      const guesses = cur.guesses || {};
      const nextScores = { ...(cur.scores || {}) };
      const nextStats = {};
      for (const pid of Object.keys(cur.stats || {})) {
        nextStats[pid] = { ...cur.stats[pid] };
      }

      const playerBreakdown = {};
      let readableCount = 0;
      let anyPerfect = false;

      for (const p of playersRef.current || []) {
        if (p.id === cur.masterId) continue;
        const guess = guesses[p.id];
        if (!Array.isArray(guess) || guess.length !== 5) {
          playerBreakdown[p.id] = {
            submitted: false,
            matches: 0,
            matchFlags: [false, false, false, false, false],
            perfect: false,
            points: 0,
          };
          continue;
        }
        const matchFlags = guess.map((itemId, idx) => itemId === masterRanking[idx]);
        const matches = matchFlags.filter(Boolean).length;
        const perfect = matches === 5;
        if (perfect) anyPerfect = true;
        if (matches >= 3) readableCount += 1;
        const points = matches * 100 + (perfect ? 150 : 0);

        nextScores[p.id] = (nextScores[p.id] || 0) + points;
        if (!nextStats[p.id]) nextStats[p.id] = { exactMatches: 0, perfects: 0, masterBonuses: 0 };
        nextStats[p.id].exactMatches += matches;
        if (perfect) nextStats[p.id].perfects += 1;

        playerBreakdown[p.id] = {
          submitted: true,
          matches,
          matchFlags,
          perfect,
          points,
        };
      }

      // Vibe Master readability bonus: +50 per player with >= 3/5
      const masterBonus = readableCount * 50;
      if (cur.masterId) {
        nextScores[cur.masterId] = (nextScores[cur.masterId] || 0) + masterBonus;
        if (!nextStats[cur.masterId]) {
          nextStats[cur.masterId] = { exactMatches: 0, perfects: 0, masterBonuses: 0 };
        }
        nextStats[cur.masterId].masterBonuses += masterBonus;
      }

      const nextState = {
        ...cur,
        phase: 'REVEAL',
        scores: nextScores,
        stats: nextStats,
        roundResults: {
          playerBreakdown,
          readableCount,
          masterBonus,
          anyPerfect,
        },
        updatedAt: Date.now(),
      };
      writeGameState(nextState);
    },
    [writeGameState]
  );

  const advanceFromReveal = useCallback(() => {
    const cur = gameStateRef.current;
    if (!cur || cur.phase !== 'REVEAL') return;

    if (cur.roundIndex + 1 < cur.totalRounds) {
      const next = buildRoundState(cur, cur.roundIndex + 1);
      writeGameState(next);
    } else {
      const finalState = {
        ...cur,
        phase: 'GAME_OVER',
        updatedAt: Date.now(),
      };
      writeGameState(finalState);
    }
  }, [buildRoundState, writeGameState]);

  // Host initializes game on mount
  useEffect(() => {
    if (role === 'host') {
      startNewGame();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  // Both Host & Player subscribe to gameState_vibecheck
  useEffect(() => {
    const r = ref(db, statePath);
    const unsub = onValue(r, (snap) => {
      const val = snap.val();
      if (val) {
        gameStateRef.current = val;
        setGameState(val);
      }
    });
    return () => unsub();
  }, [statePath]);

  // Host listens to gameInbox_vibecheck for player actions
  useEffect(() => {
    if (role !== 'host') return undefined;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, (snap) => {
      const msg = snap.val();
      const key = snap.key;
      if (key) {
        remove(ref(db, `${inboxPath}/${key}`)).catch(() => {});
      }
      if (!msg || !msg.type) return;

      const cur = gameStateRef.current;
      if (!cur || msg.gameId !== cur.gameId || msg.roundIndex !== cur.roundIndex) return;

      if (
        msg.type === 'MASTER_LOCK' &&
        cur.phase === 'MASTER_RANK' &&
        msg.playerId === cur.masterId &&
        Array.isArray(msg.ranking) &&
        msg.ranking.length === 5
      ) {
        const next = {
          ...cur,
          phase: 'GUESS_RANK',
          masterRanking: msg.ranking,
          guesses: {},
          updatedAt: Date.now(),
        };
        writeGameState(next);
      } else if (
        msg.type === 'PLAYER_GUESS' &&
        cur.phase === 'GUESS_RANK' &&
        msg.playerId &&
        msg.playerId !== cur.masterId &&
        Array.isArray(msg.ranking) &&
        msg.ranking.length === 5
      ) {
        const nextGuesses = {
          ...(cur.guesses || {}),
          [msg.playerId]: msg.ranking,
        };
        const updated = {
          ...cur,
          guesses: nextGuesses,
          updatedAt: Date.now(),
        };
        writeGameState(updated);

        // Check if all non-master players have locked in
        const guesserIds = (playersRef.current || []).filter((p) => p.id !== cur.masterId).map((p) => p.id);
        const allLocked = guesserIds.length > 0 && guesserIds.every((id) => Boolean(nextGuesses[id]));
        if (allLocked) {
          setTimeout(() => {
            const latest = gameStateRef.current;
            if (latest && latest.gameId === cur.gameId && latest.roundIndex === cur.roundIndex && latest.phase === 'GUESS_RANK') {
              computeRevealAndTransition(latest);
            }
          }, 420);
        }
      }
    });

    return () => unsub();
  }, [role, inboxPath, writeGameState, computeRevealAndTransition]);

  // Host: recover from 0-player start or departed Vibe Master on MASTER_RANK
  useEffect(() => {
    if (role !== 'host' || !gameState || gameState.phase !== 'MASTER_RANK') return;
    if (!players.length) return;
    const validIds = new Set(players.map((p) => p.id).filter(Boolean));
    if (!gameState.masterId || gameState.masterId === 'host' || !validIds.has(gameState.masterId)) {
      const nextMasterId = players[0].id;
      const nextMasterOrder = shuffleArray(Array.from(validIds));
      writeGameState({
        ...gameState,
        masterId: nextMasterId,
        masterOrder: nextMasterOrder,
        updatedAt: Date.now(),
      });
    }
  }, [role, gameState, players, writeGameState]);

  // Reset local draft order when round or phase changes
  useEffect(() => {
    setDraftOrder([]);
    setHideSecret(false);
    setLocking(false);
  }, [gameState?.gameId, gameState?.roundIndex, gameState?.phase]);

  // Play SFX on phase transitions & player lock-ins (Host)
  useEffect(() => {
    if (!gameState) return;
    const prevPhase = prevPhaseRef.current;
    if (prevPhase && prevPhase !== gameState.phase) {
      if (gameState.phase === 'GUESS_RANK') {
        playSfx('lockIn');
      } else if (gameState.phase === 'REVEAL') {
        if (gameState.roundResults?.anyPerfect) {
          playSfx('perfect');
        } else {
          playSfx('reveal');
        }
      } else if (gameState.phase === 'GAME_OVER') {
        playSfx('podium');
      }
    }
    prevPhaseRef.current = gameState.phase;
  }, [gameState, playSfx]);

  useEffect(() => {
    if (role !== 'host' || !gameState) return;
    const count = Object.keys(gameState.guesses || {}).length;
    if (gameState.phase === 'GUESS_RANK' && count > prevGuessCountRef.current) {
      playSfx('playerReady');
    }
    prevGuessCountRef.current = count;
  }, [role, gameState, playSfx]);

  // Award trophy points once on GAME_OVER (Host only)
  const sortedStandings = useMemo(() => {
    if (!gameState) return [];
    return [...players]
      .map((p) => ({
        ...p,
        score: gameState.scores?.[p.id] || 0,
        exactMatches: gameState.stats?.[p.id]?.exactMatches || 0,
        perfects: gameState.stats?.[p.id]?.perfects || 0,
        masterBonuses: gameState.stats?.[p.id]?.masterBonuses || 0,
      }))
      .sort((a, b) => b.score - a.score || b.exactMatches - a.exactMatches);
  }, [players, gameState]);

  useEffect(() => {
    if (
      role === 'host' &&
      gameState?.phase === 'GAME_OVER' &&
      gameState?.gameId &&
      gameState.gameId === currentGameIdRef.current &&
      awardedGameIdRef.current !== gameState.gameId &&
      typeof onAwardPoints === 'function'
    ) {
      awardedGameIdRef.current = gameState.gameId;
      const podiumAwards = [3, 2, 1];
      const entries = sortedStandings.slice(0, 3).map((p, idx) => ({
        name: p.name,
        color: p.color,
        points: podiumAwards[idx],
        win: idx === 0,
      }));
      if (entries.length) {
        onAwardPoints(entries);
      }
    }
  }, [role, gameState?.phase, gameState?.gameId, sortedStandings, onAwardPoints]);

  const bestMindReader = useMemo(() => {
    if (!sortedStandings.length) return null;
    return [...sortedStandings].sort(
      (a, b) => b.exactMatches - a.exactMatches || b.perfects - a.perfects || b.score - a.score
    )[0];
  }, [sortedStandings]);

  /* --------------------------------------------------------------------------
   *  PLAYER ACTIONS
   * ------------------------------------------------------------------------ */
  const sendAction = useCallback(
    (payload) => {
      if (!gameState) return;
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          ...payload,
          gameId: gameState.gameId,
          roundIndex: gameState.roundIndex,
          playerId: me?.id,
          ts: Date.now(),
        })
      ).catch(() => {});
    },
    [gameState, inboxPath, me?.id]
  );

  const handleMasterLock = () => {
    if (draftOrder.length !== 5 || locking) return;
    setLocking(true);
    playSfx('lockIn');
    sendAction({ type: 'MASTER_LOCK', ranking: draftOrder });
  };

  const handlePlayerGuessLock = () => {
    if (draftOrder.length !== 5 || locking) return;
    setLocking(true);
    playSfx('lockIn');
    sendAction({ type: 'PLAYER_GUESS', ranking: draftOrder });
  };

  /* --------------------------------------------------------------------------
   *  DERIVED DATA
   * ------------------------------------------------------------------------ */
  if (!gameState) {
    return (
      <div className="vc-root vc-loading">
        <style>{STYLES}</style>
        <div className="vc-spinner" />
        <p>{L.waitingHost}</p>
      </div>
    );
  }

  const topic = TOPIC_MAP[gameState.topicId] || RANKING_SETS[0];
  const topicTitle = topic[safeLang] || topic.en;
  const itemById = Object.fromEntries(topic.items.map((it) => [it.id, it]));
  const shuffledItems = (gameState.shuffledItemIds || ['a', 'b', 'c', 'd', 'e'])
    .map((id) => itemById[id])
    .filter(Boolean);

  const masterPlayer = playerMap[gameState.masterId] || {
    id: gameState.masterId,
    name: 'Vibe Master',
    color: '#e59f3c',
  };
  const guessers = players.filter((p) => p.id !== gameState.masterId);
  const guesses = gameState.guesses || {};
  const isMeMaster = role === 'player' && me?.id === gameState.masterId;
  const myGuess = role === 'player' && me?.id ? guesses[me.id] : null;

  /* ==========================================================================
   *  HOST (PROJECTOR) VIEW
   * ======================================================================== */
  if (role === 'host') {
    return (
      <div className="vc-root vc-host">
        <style>{STYLES}</style>

        {/* Top Bar */}
        <header className="vc-topbar">
          <div className="vc-topbar-left">
            <button type="button" className="vc-btn-ghost vc-sm" onClick={onReturnToLobby}>
              <ArrowLeft size={16} /> {L.lobby}
            </button>
            <div className="vc-brand">
              <Sparkles size={18} className="vc-brand-icon" />
              <span>{L.title}</span>
              <span className="vc-brand-sub">{L.subtitle}</span>
            </div>
          </div>

          <div className="vc-topbar-center">
            {gameState.phase !== 'GAME_OVER' && (
              <div className="vc-round-pill">
                {L.round} <strong>{gameState.roundIndex + 1}</strong> / {gameState.totalRounds}
              </div>
            )}
          </div>

          <div className="vc-topbar-right">
            <button
              type="button"
              className="vc-icon-btn"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </header>

        {/* PHASE 1: MASTER_RANK */}
        {gameState.phase === 'MASTER_RANK' && (
          <main className="vc-host-main">
            <div className="vc-topic-hero">
              <div className="vc-topic-emoji">{topic.emoji}</div>
              <h1 className="vc-topic-title">{topicTitle}</h1>
            </div>

            <div className="vc-unranked-row">
              {shuffledItems.map((item, idx) => (
                <div key={item.id} className="vc-unranked-card" style={{ animationDelay: `${idx * 65}ms` }}>
                  <div className="vc-unranked-emoji">{item.emoji}</div>
                  <div className="vc-unranked-name">{item[safeLang] || item.en}</div>
                </div>
              ))}
            </div>

            <div className="vc-master-spotlight">
              <div
                className="vc-avatar-badge"
                style={{ backgroundColor: masterPlayer.color || '#e59f3c' }}
              >
                <Crown size={22} />
              </div>
              <div className="vc-spotlight-text">
                <span className="vc-spotlight-kicker">{L.vibeMaster}</span>
                <span className="vc-spotlight-line">
                  <strong style={{ color: masterPlayer.color || '#e59f3c' }}>{masterPlayer.name}</strong>{' '}
                  {L.masterProjectorWaiting}
                </span>
              </div>
              <div className="vc-pulse-dots">
                <span />
                <span />
                <span />
              </div>
            </div>
          </main>
        )}

        {/* PHASE 2: GUESS_RANK */}
        {gameState.phase === 'GUESS_RANK' && (
          <main className="vc-host-main">
            <div className="vc-phase-header">
              <div className="vc-phase-pill">
                <Brain size={16} /> {L.guessingNow}
              </div>
              <h1 className="vc-topic-title vc-compact">
                <span>{topic.emoji}</span> {topicTitle}
              </h1>
              <p className="vc-phase-sub">
                {L.guessingSub.replace('{name}', masterPlayer.name)}
              </p>
            </div>

            <div className="vc-unranked-row vc-compact-row">
              {shuffledItems.map((item) => (
                <div key={item.id} className="vc-unranked-chip">
                  <span>{item.emoji}</span>
                  <span>{item[safeLang] || item.en}</span>
                </div>
              ))}
            </div>

            <div className="vc-readiness-grid">
              {guessers.map((p) => {
                const isDone = Boolean(guesses[p.id]);
                return (
                  <div key={p.id} className={`vc-player-status ${isDone ? 'locked' : ''}`}>
                    <span className="vc-dot" style={{ backgroundColor: p.color || '#e59f3c' }} />
                    <span className="vc-player-name">{p.name}</span>
                    <span className="vc-status-tag">
                      {isDone ? (
                        <>
                          <Check size={16} /> {L.locked}
                        </>
                      ) : (
                        L.thinking
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="vc-host-footer-actions">
              <button
                type="button"
                className="vc-btn-primary"
                onClick={() => computeRevealAndTransition(gameState)}
              >
                {L.revealEarly}
              </button>
            </div>
          </main>
        )}

        {/* PHASE 3: REVEAL */}
        {gameState.phase === 'REVEAL' && (
          <main className="vc-host-main vc-reveal-main">
            <div className="vc-reveal-header">
              <div>
                <div className="vc-phase-pill reveal">
                  <Sparkles size={15} /> {L.revealTitle}
                </div>
                <h1 className="vc-topic-title vc-compact">
                  <span>{topic.emoji}</span> {topicTitle}
                </h1>
              </div>

              <div className="vc-master-bonus-pill">
                <Crown size={18} style={{ color: '#e59f3c' }} />
                <div>
                  <div className="vc-mb-title">
                    {masterPlayer.name}: {L.masterBonusLabel}
                  </div>
                  <div className="vc-mb-sub">
                    {gameState.roundResults?.readableCount > 0
                      ? L.masterBonusDetail
                          .replace('{count}', String(gameState.roundResults.readableCount))
                          .replace('{pts}', String(gameState.roundResults.masterBonus))
                      : L.masterBonusZero}
                  </div>
                </div>
              </div>
            </div>

            <div className="vc-reveal-layout">
              {/* Left: Vibe Master True #1 -> #5 */}
              <section className="vc-true-col">
                <div className="vc-true-header">
                  <Crown size={18} style={{ color: '#e59f3c' }} />
                  <span>{L.trueRanking.replace('{name}', masterPlayer.name)}</span>
                </div>
                <div className="vc-true-list">
                  {(gameState.masterRanking || []).map((itemId, idx) => {
                    const item = itemById[itemId];
                    if (!item) return null;
                    return (
                      <div
                        key={itemId}
                        className={`vc-true-card ${idx === 0 ? 'rank-1' : ''}`}
                        style={{ animationDelay: `${idx * 90}ms` }}
                      >
                        <div className="vc-true-rank">
                          {idx + 1}
                        </div>
                        <span className="vc-true-emoji">{item.emoji}</span>
                        <span className="vc-true-name">{item[safeLang] || item.en}</span>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Right: Guesser Cards */}
              <section className="vc-guesses-grid">
                {guessers.length === 0 ? (
                  <div className="vc-empty-card">{L.noGuessers}</div>
                ) : (
                  guessers.map((p) => {
                    const guess = guesses[p.id];
                    const bd = gameState.roundResults?.playerBreakdown?.[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`vc-guess-card ${bd?.perfect ? 'perfect' : ''}`}
                      >
                        <div className="vc-guess-card-top">
                          <div className="vc-guess-player">
                            <span className="vc-dot" style={{ backgroundColor: p.color || '#e59f3c' }} />
                            <span>{p.name}</span>
                          </div>
                          <div className="vc-guess-score-pill">
                            +{bd?.points || 0} pts
                          </div>
                        </div>

                        {bd?.perfect && (
                          <div className="vc-perfect-banner">
                            <Zap size={14} /> {L.perfectBadge}
                          </div>
                        )}

                        {Array.isArray(guess) && guess.length === 5 ? (
                          <div className="vc-guess-rows">
                            {guess.map((itemId, idx) => {
                              const item = itemById[itemId];
                              const matched = bd?.matchFlags?.[idx];
                              return (
                                <div
                                  key={`${p.id}_${idx}`}
                                  className={`vc-guess-row ${matched ? 'hit' : 'miss'}`}
                                >
                                  <span className="vc-gr-num">{idx + 1}</span>
                                  <span className="vc-gr-emoji">{item?.emoji}</span>
                                  <span className="vc-gr-name">{item?.[safeLang] || item?.en}</span>
                                  <span className="vc-gr-mark">
                                    {matched ? <Check size={15} /> : <X size={13} />}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="vc-not-locked">{L.notLocked}</div>
                        )}

                        <div className="vc-guess-card-foot">
                          <span>
                            <strong>{bd?.matches || 0}/5</strong> {L.exactMatches}
                          </span>
                          <span className="vc-total-mini">
                            {gameState.scores?.[p.id] || 0} pts
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </section>
            </div>

            {/* Bottom bar: mini standings + Next button */}
            <div className="vc-reveal-footer">
              <div className="vc-mini-standings">
                {sortedStandings.map((p, idx) => (
                  <div key={p.id} className="vc-mini-chip">
                    <span className="vc-mini-pos">#{idx + 1}</span>
                    <span className="vc-dot" style={{ backgroundColor: p.color || '#e59f3c' }} />
                    <span className="vc-mini-name">{p.name}</span>
                    <strong className="vc-mini-pts">{p.score}</strong>
                  </div>
                ))}
              </div>

              <button type="button" className="vc-btn-primary vc-lg" onClick={advanceFromReveal}>
                {gameState.roundIndex + 1 < gameState.totalRounds ? (
                  <>
                    {L.nextVibeMaster}
                  </>
                ) : (
                  <>{L.finalPodium}</>
                )}
              </button>
            </div>
          </main>
        )}

        {/* PHASE 4: GAME_OVER */}
        {gameState.phase === 'GAME_OVER' && (
          <main className="vc-host-main vc-gameover-main">
            <div className="vc-phase-pill reveal">
              <Trophy size={16} /> {L.gameOver}
            </div>
            <h1 className="vc-gameover-title">{L.podiumTitle}</h1>

            <div className="vc-podium">
              {[1, 0, 2].map((rankIdx) => {
                const p = sortedStandings[rankIdx];
                if (!p) return null;
                const trophyAward = rankIdx === 0 ? 3 : rankIdx === 1 ? 2 : 1;
                return (
                  <div key={p.id} className={`vc-podium-col place-${rankIdx + 1}`}>
                    <div className="vc-podium-crown">
                      {rankIdx === 0 ? '👑' : rankIdx === 1 ? '🥈' : '🥉'}
                    </div>
                    <div className="vc-podium-name" style={{ color: p.color || '#f4ebd9' }}>
                      {p.name}
                    </div>
                    <div className="vc-podium-score">{p.score} pts</div>
                    <div className="vc-podium-trophy">
                      +{trophyAward} {L.trophyPts}
                    </div>
                    <div className="vc-podium-bar">#{rankIdx + 1}</div>
                  </div>
                );
              })}
            </div>

            {sortedStandings.length > 3 && (
              <div className="vc-rest-list">
                {sortedStandings.slice(3).map((p, i) => (
                  <div key={p.id} className="vc-mini-chip">
                    <span className="vc-mini-pos">#{i + 4}</span>
                    <span className="vc-dot" style={{ backgroundColor: p.color || '#e59f3c' }} />
                    <span className="vc-mini-name">{p.name}</span>
                    <strong className="vc-mini-pts">{p.score} pts</strong>
                  </div>
                ))}
              </div>
            )}

            {bestMindReader && (
              <div className="vc-award-banner">
                <Award size={26} style={{ color: '#e59f3c' }} />
                <div>
                  <div className="vc-award-kicker">{L.bestMindReader}</div>
                  <div className="vc-award-body">
                    <strong style={{ color: bestMindReader.color || '#f4ebd9' }}>
                      {bestMindReader.name}
                    </strong>{' '}
                    ({bestMindReader.exactMatches} {L.exactTotal})
                    {bestMindReader.perfects > 0
                      ? ` • ${bestMindReader.perfects}× ${L.perfectCount}`
                      : ''}
                  </div>
                </div>
              </div>
            )}

            <div className="vc-gameover-actions">
              <button type="button" className="vc-btn-primary vc-lg" onClick={startNewGame}>
                <RotateCcw size={18} /> {L.playAgain}
              </button>
              <button type="button" className="vc-btn-ghost vc-lg" onClick={onReturnToLobby}>
                {L.backToLobby}
              </button>
            </div>
          </main>
        )}
      </div>
    );
  }

  /* ==========================================================================
   *  PLAYER (PHONE) VIEW
   * ======================================================================== */
  const myScore = gameState.scores?.[me?.id] || 0;
  const myRankIdx = sortedStandings.findIndex((p) => p.id === me?.id);
  const myRank = myRankIdx === -1 ? '-' : myRankIdx + 1;
  const myBreakdown = gameState.roundResults?.playerBreakdown?.[me?.id];

  return (
    <div className="vc-root vc-phone">
      <style>{STYLES}</style>

      {/* Compact Phone Header */}
      <header className="vc-phone-header">
        <div className="vc-phone-brand">
          <Sparkles size={16} className="vc-brand-icon" />
          <span>{L.title}</span>
        </div>
        <div className="vc-phone-meta">
          {gameState.phase !== 'GAME_OVER' && (
            <span className="vc-phone-round">
              {gameState.roundIndex + 1}/{gameState.totalRounds}
            </span>
          )}
          <span className="vc-phone-score">{myScore} pts</span>
          <button
            type="button"
            className="vc-icon-btn vc-sm-icon"
            onClick={() => setMuted((m) => !m)}
            aria-label="Toggle sound"
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      <main className="vc-phone-main">
        {/* PHASE 1: MASTER_RANK */}
        {gameState.phase === 'MASTER_RANK' && (
          <>
            <div className="vc-phone-topic-card">
              <span className="vc-pt-emoji">{topic.emoji}</span>
              <h2 className="vc-pt-title">{topicTitle}</h2>
            </div>

            {isMeMaster ? (
              <>
                <div className="vc-role-banner master">
                  <Crown size={18} />
                  <div>
                    <div className="vc-rb-title">{L.youAreMaster}</div>
                    <div className="vc-rb-sub">{L.masterPhoneHint}</div>
                  </div>
                </div>

                <RankingPicker
                  items={shuffledItems}
                  order={draftOrder}
                  onChangeOrder={setDraftOrder}
                  onLock={handleMasterLock}
                  lockLabel={L.lockInVibe}
                  locking={locking}
                  L={L}
                  lang={safeLang}
                  playTap={() => playSfx('tap')}
                  playRemove={() => playSfx('remove')}
                />
              </>
            ) : (
              <div className="vc-wait-card">
                <div className="vc-wait-icon">
                  <Brain size={34} />
                </div>
                <h3>{L.otherPhoneWaitingTitle}</h3>
                <p>
                  <strong style={{ color: masterPlayer.color || '#e59f3c' }}>
                    {masterPlayer.name}
                  </strong>{' '}
                  {L.otherPhoneWaitingSub}
                </p>

                <div className="vc-preview-list">
                  {shuffledItems.map((item) => (
                    <div key={item.id} className="vc-preview-pill">
                      <span>{item.emoji}</span>
                      <span>{item[safeLang] || item.en}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* PHASE 2: GUESS_RANK */}
        {gameState.phase === 'GUESS_RANK' && (
          <>
            <div className="vc-phone-topic-card">
              <span className="vc-pt-emoji">{topic.emoji}</span>
              <h2 className="vc-pt-title">{topicTitle}</h2>
            </div>

            {isMeMaster ? (
              <div className="vc-wait-card">
                <div className="vc-wait-icon master">
                  <Lock size={30} />
                </div>
                <h3>{L.masterLockedTitle}</h3>
                <p>{L.masterLockedSub}</p>

                <div className="vc-live-counter">
                  <Users size={16} />
                  <span>
                    {Object.keys(guesses).length} / {guessers.length} {L.locked}
                  </span>
                </div>

                <div className="vc-secret-box">
                  <div className="vc-secret-head">
                    <span>{L.masterTrue}</span>
                    <button
                      type="button"
                      className="vc-btn-ghost vc-xs"
                      onClick={() => setHideSecret((h) => !h)}
                    >
                      {hideSecret ? <Eye size={14} /> : <EyeOff size={14} />}
                      {hideSecret ? L.peekMyRanking : L.hideMyRanking}
                    </button>
                  </div>
                  {!hideSecret && (
                    <div className="vc-locked-preview">
                      {(gameState.masterRanking || []).map((id, idx) => {
                        const it = itemById[id];
                        return (
                          <div key={id} className={`vc-lp-row ${idx === 0 ? 'rank-1' : ''}`}>
                            <span className="vc-lp-num">
                              {idx + 1}
                            </span>
                            <span>{it?.emoji}</span>
                            <span>{it?.[safeLang] || it?.en}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : myGuess ? (
              <div className="vc-wait-card">
                <div className="vc-wait-icon success">
                  <Check size={32} />
                </div>
                <h3>{L.guessLockedTitle}</h3>
                <p>{L.guessLockedSub}</p>

                <div className="vc-locked-preview">
                  {myGuess.map((id, idx) => {
                    const it = itemById[id];
                    return (
                      <div key={id} className={`vc-lp-row ${idx === 0 ? 'rank-1' : ''}`}>
                        <span className="vc-lp-num">
                          {idx + 1}
                        </span>
                        <span>{it?.emoji}</span>
                        <span>{it?.[safeLang] || it?.en}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="vc-role-banner guesser">
                  <Brain size={18} />
                  <div>
                    <div className="vc-rb-title">
                      {L.guessPrompt.replace('{name}', masterPlayer.name)}
                    </div>
                    <div className="vc-rb-sub">{L.guessSub}</div>
                  </div>
                </div>

                <RankingPicker
                  items={shuffledItems}
                  order={draftOrder}
                  onChangeOrder={setDraftOrder}
                  onLock={handlePlayerGuessLock}
                  lockLabel={L.lockInGuess}
                  locking={locking}
                  L={L}
                  lang={safeLang}
                  playTap={() => playSfx('tap')}
                  playRemove={() => playSfx('remove')}
                />
              </>
            )}
          </>
        )}

        {/* PHASE 3: REVEAL */}
        {gameState.phase === 'REVEAL' && (
          <div className="vc-phone-reveal">
            <div className="vc-phone-topic-card">
              <span className="vc-pt-emoji">{topic.emoji}</span>
              <h2 className="vc-pt-title">{topicTitle}</h2>
            </div>

            {isMeMaster ? (
              <div className="vc-score-burst">
                <div className="vc-sb-kicker">
                  <Crown size={16} /> {L.masterBonusLabel}
                </div>
                <div className="vc-sb-pts">+{gameState.roundResults?.masterBonus || 0} pts</div>
                <div className="vc-sb-sub">
                  {gameState.roundResults?.readableCount > 0
                    ? L.masterBonusDetail
                        .replace('{count}', String(gameState.roundResults.readableCount))
                        .replace('{pts}', String(gameState.roundResults.masterBonus))
                    : L.masterBonusZero}
                </div>
              </div>
            ) : (
              <div className={`vc-score-burst ${myBreakdown?.perfect ? 'perfect' : ''}`}>
                {myBreakdown?.perfect && (
                  <div className="vc-perfect-banner">
                    <Zap size={14} /> {L.perfectBadge}
                  </div>
                )}
                <div className="vc-sb-kicker">
                  {myBreakdown?.matches || 0} / 5 {L.exactMatches}
                </div>
                <div className="vc-sb-pts">+{myBreakdown?.points || 0} pts</div>
                <div className="vc-sb-sub">
                  {L.yourRank}: <strong>#{myRank}</strong> • {L.yourScore}: <strong>{myScore}</strong>
                </div>
              </div>
            )}

            <div className="vc-compare-card">
              <div className="vc-compare-title">
                {L.trueRanking.replace('{name}', masterPlayer.name)}
              </div>
              {(gameState.masterRanking || []).map((trueId, idx) => {
                const trueItem = itemById[trueId];
                const myPickId = myGuess?.[idx];
                const matched = !isMeMaster && myPickId === trueId;
                return (
                  <div key={trueId} className={`vc-compare-row ${matched ? 'hit' : ''} ${idx === 0 ? 'rank-1' : ''}`}>
                    <span className="vc-lp-num">
                      {idx + 1}
                    </span>
                    <span className="vc-cr-emoji">{trueItem?.emoji}</span>
                    <span className="vc-cr-name">{trueItem?.[safeLang] || trueItem?.en}</span>
                    {!isMeMaster && (
                      <span className={`vc-cr-badge ${matched ? 'hit' : 'miss'}`}>
                        {matched ? <Check size={15} /> : <X size={13} />}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ textAlign: 'center' }}>{renderReactions?.()}</div>
          </div>
        )}

        {/* PHASE 4: GAME_OVER */}
        {gameState.phase === 'GAME_OVER' && (
          <div className="vc-wait-card vc-phone-gameover">
            <div className="vc-wait-icon master">
              <Trophy size={34} />
            </div>
            <h2>{L.gameOver}</h2>
            <div className="vc-final-rank">#{myRank}</div>
            <div className="vc-final-pts">{myScore} pts</div>
            <p className="vc-final-stat">
              {gameState.stats?.[me?.id]?.exactMatches || 0} {L.exactTotal}
            </p>
            <p className="vc-muted-note">{L.waitingHost}</p>
            {renderReactions?.()}
          </div>
        )}
      </main>
    </div>
  );
}

/* ============================================================================
 *  SCOPED STYLES (.vc-*) - BOARDROOM CLASSIC (PINE & OCHRE CUT-PAPER)
 * ========================================================================== */
const STYLES = `
.vc-root {
  min-height: 100%;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.09) 1px, transparent 0);
  background-size: 7px 7px;
  color: #f4ebd9;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.vc-root * { box-sizing: border-box; }

.vc-loading {
  align-items: center;
  justify-content: center;
  gap: 1rem;
  color: #f4ebd9;
}
.vc-spinner {
  width: 36px;
  height: 36px;
  border-radius: 4px;
  border: 3px solid #0b0d0c;
  border-top-color: #e59f3c;
  background: #111312;
  animation: vc-spin 0.8s linear infinite;
}
@keyframes vc-spin { to { transform: rotate(360deg); } }

/* Buttons */
.vc-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  padding: 0.82rem 1.45rem;
  font-weight: 900;
  font-size: 1rem;
  letter-spacing: 0.02em;
  color: #111312;
  background: #e59f3c;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.32);
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.12s ease;
}
.vc-btn-primary:hover:not(:disabled) {
  background: #efb04f;
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.36);
}
.vc-btn-primary:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.32);
}
.vc-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}
.vc-btn-primary.vc-lg { padding: 0.95rem 1.9rem; font-size: 1.08rem; border-radius: 4px; }

.vc-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  border: 2px solid #0b0d0c;
  background: #111312;
  color: #f4ebd9;
  border-radius: 4px;
  padding: 0.62rem 1rem;
  font-weight: 800;
  font-size: 0.9rem;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
  cursor: pointer;
  transition: transform 0.12s ease, background-color 0.12s ease, border-color 0.12s ease;
}
.vc-btn-ghost:hover:not(:disabled) {
  background: #1c201e;
  border-color: #e59f3c;
}
.vc-btn-ghost:active:not(:disabled) {
  transform: translate(1px, 1px);
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.3);
}
.vc-btn-ghost:disabled { opacity: 0.4; cursor: not-allowed; box-shadow: none; }
.vc-btn-ghost.vc-sm { padding: 0.46rem 0.85rem; font-size: 0.84rem; }
.vc-btn-ghost.vc-xs { padding: 0.3rem 0.65rem; font-size: 0.78rem; border-radius: 3px; box-shadow: 2px 2px 0 rgba(0,0,0,0.3); }
.vc-btn-ghost.vc-lg { padding: 0.95rem 1.7rem; font-size: 1.05rem; border-radius: 4px; }

.vc-icon-btn {
  width: 40px;
  height: 40px;
  border-radius: 4px;
  border: 2px solid #0b0d0c;
  background: #1b201e;
  color: #f4ebd9;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.vc-icon-btn:hover { border-color: #e59f3c; color: #e59f3c; }
.vc-icon-btn.vc-sm-icon { width: 34px; height: 34px; border-radius: 4px; }

/* Host Topbar (Structural - Straight Pitch Ink) */
.vc-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.9rem 1.75rem;
  border-bottom: 2px solid #0b0d0c;
  background: #111312;
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.28);
}
.vc-topbar-left { display: flex; align-items: center; gap: 1rem; }
.vc-brand {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  font-size: 1.05rem;
  color: #f4ebd9;
}
.vc-brand-icon { color: #e59f3c; }
.vc-brand-sub {
  font-weight: 700;
  font-size: 0.8rem;
  color: #c8bfa8;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding-left: 0.55rem;
  border-left: 2px solid #2b312e;
}
.vc-round-pill {
  padding: 0.38rem 0.95rem;
  border-radius: 3px;
  background: #e59f3c;
  border: 2px solid #0b0d0c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.9rem;
  font-weight: 900;
  color: #111312;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
}

/* Host Main */
.vc-host-main {
  flex: 1;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 1.75rem 2rem 2.25rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.75rem;
}

.vc-topic-hero {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}
.vc-topic-emoji {
  font-size: 3.4rem;
  line-height: 1;
}
.vc-topic-title {
  margin: 0;
  font-size: clamp(2rem, 3.8vw, 3.2rem);
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f4ebd9;
  text-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35);
}
.vc-topic-title.vc-compact {
  font-size: clamp(1.5rem, 2.8vw, 2.3rem);
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

/* Variable Item Cards (Crisp Cream, Alternating ±0.6deg Tilt) */
.vc-unranked-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1.1rem;
  width: 100%;
}
.vc-unranked-card {
  --card-tilt: -0.6deg;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  padding: 1.5rem 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 0.75rem;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
  transform: rotate(var(--card-tilt));
  animation: vc-pop-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.vc-unranked-card:nth-child(even) { --card-tilt: 0.6deg; }
.vc-unranked-emoji { font-size: 2.5rem; line-height: 1; }
.vc-unranked-name { font-weight: 900; font-size: 1.1rem; line-height: 1.25; color: #111312; }

@keyframes vc-pop-in {
  from { opacity: 0; transform: translateY(12px) scale(0.96) rotate(var(--card-tilt, 0deg)); }
  to { opacity: 1; transform: translateY(0) scale(1) rotate(var(--card-tilt, 0deg)); }
}

/* Structural Spotlight Panel (Pitch Ink, Straight) */
.vc-master-spotlight {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.95rem 1.5rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
}
.vc-avatar-badge {
  width: 44px;
  height: 44px;
  border-radius: 3px;
  border: 2px solid #0b0d0c;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #111312;
  flex-shrink: 0;
}
.vc-spotlight-text { display: flex; flex-direction: column; gap: 0.15rem; }
.vc-spotlight-kicker {
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  color: #e59f3c;
  text-transform: uppercase;
}
.vc-spotlight-line { font-size: 1.15rem; font-weight: 800; color: #f4ebd9; }

.vc-pulse-dots { display: flex; gap: 6px; margin-left: 0.5rem; }
.vc-pulse-dots span {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background: #e59f3c;
  animation: vc-bounce 1.2s infinite ease-in-out;
}
.vc-pulse-dots span:nth-child(2) { animation-delay: 0.2s; }
.vc-pulse-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes vc-bounce {
  0%, 80%, 100% { transform: scale(0.65); opacity: 0.45; }
  40% { transform: scale(1.15); opacity: 1; }
}

/* Phase 2: Guess Rank (Host) */
.vc-phase-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.5rem;
}
.vc-phase-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.38rem 0.95rem;
  border-radius: 3px;
  background: #111312;
  border: 2px solid #0b0d0c;
  color: #e59f3c;
  font-weight: 900;
  font-size: 0.82rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
}
.vc-phase-pill.reveal {
  background: #e59f3c;
  border-color: #0b0d0c;
  color: #111312;
}
.vc-phase-sub { margin: 0; color: #f4ebd9; font-size: 1.08rem; font-weight: 700; }

.vc-compact-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.7rem;
}
.vc-unranked-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 0.95rem;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
  font-weight: 800;
  font-size: 0.95rem;
  transform: rotate(-0.6deg);
}
.vc-unranked-chip:nth-child(even) { transform: rotate(0.6deg); }

.vc-readiness-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  width: 100%;
  max-width: 920px;
}
.vc-player-status {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1.25rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  color: #f4ebd9;
  min-width: 215px;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.vc-player-status.locked {
  background: #e59f3c;
  border-color: #0b0d0c;
  color: #111312;
}
.vc-dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  border: 1.5px solid #0b0d0c;
  flex-shrink: 0;
}
.vc-player-name { font-weight: 800; font-size: 1.02rem; flex: 1; }
.vc-status-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.84rem;
  font-weight: 800;
  color: #c8bfa8;
}
.vc-player-status.locked .vc-status-tag { color: #111312; }

.vc-host-footer-actions { margin-top: 0.5rem; }

/* Phase 3: Reveal (Host) */
.vc-reveal-main {
  justify-content: flex-start;
  gap: 1.25rem;
  padding-top: 1.25rem;
}
.vc-reveal-header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
}
.vc-master-bonus-pill {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.7rem 1.15rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
}
.vc-mb-title { font-weight: 900; font-size: 0.9rem; color: #e59f3c; }
.vc-mb-sub { font-size: 0.82rem; color: #f4ebd9; font-weight: 600; }

.vc-reveal-layout {
  width: 100%;
  display: grid;
  grid-template-columns: 350px 1fr;
  gap: 1.25rem;
  align-items: start;
}
@media (max-width: 960px) {
  .vc-reveal-layout { grid-template-columns: 1fr; }
}

/* Structural True Ranking Panel (Pitch Ink, Straight) */
.vc-true-col {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  padding: 1.1rem;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
}
.vc-true-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 900;
  font-size: 0.98rem;
  margin-bottom: 0.9rem;
  color: #e59f3c;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.vc-true-list { display: flex; flex-direction: column; gap: 0.65rem; }

/* Variable True Ranking Cards (Crisp Cream + Ochre #1, ±0.6deg Tilt) */
.vc-true-card {
  --card-tilt: -0.6deg;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.72rem 0.85rem;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
  transform: rotate(var(--card-tilt));
  animation: vc-pop-in 0.35s ease both;
}
.vc-true-card:nth-child(even) { --card-tilt: 0.6deg; }
.vc-true-card.rank-1 {
  background: #e59f3c;
  color: #111312;
  border-color: #111312;
}
.vc-true-rank {
  width: 34px;
  height: 34px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.vc-true-emoji { font-size: 1.4rem; }
.vc-true-name { font-weight: 900; font-size: 0.98rem; color: #111312; }

/* Structural Guesser Cards (Pitch Ink, Straight) */
.vc-guesses-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(235px, 1fr));
  gap: 1rem;
}
.vc-guess-card {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  padding: 0.95rem;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.vc-guess-card.perfect {
  border-color: #e59f3c;
}
.vc-guess-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.vc-guess-player {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 800;
  font-size: 1rem;
  color: #f4ebd9;
}
.vc-guess-score-pill {
  padding: 0.22rem 0.6rem;
  border-radius: 3px;
  background: #e59f3c;
  color: #111312;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.84rem;
}
.vc-perfect-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0.38rem 0.65rem;
  border-radius: 3px;
  background: #e59f3c;
  border: 2px solid #0b0d0c;
  color: #111312;
  font-weight: 900;
  font-size: 0.76rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.vc-guess-rows { display: flex; flex-direction: column; gap: 0.4rem; }
.vc-guess-row {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.5rem;
  border-radius: 3px;
  font-size: 0.86rem;
  background: #1a1f1d;
  border: 1px solid #262d2a;
  color: #f4ebd9;
}
.vc-guess-row.hit {
  background: #1d5c4c;
  border: 1.5px solid #e59f3c;
  color: #f4ebd9;
}
.vc-guess-row.miss {
  background: #181b1a;
  color: #9e9686;
}
.vc-gr-num {
  width: 22px;
  height: 22px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.78rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.vc-gr-emoji { font-size: 1rem; }
.vc-gr-name { flex: 1; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vc-gr-mark { display: inline-flex; color: #e59f3c; }
.vc-guess-row.miss .vc-gr-mark { color: #d96b4b; }
.vc-not-locked { color: #c8bfa8; font-size: 0.9rem; padding: 1rem 0; text-align: center; font-weight: 700; }

.vc-guess-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
  color: #f4ebd9;
  padding-top: 0.45rem;
  border-top: 2px solid #242927;
}
.vc-total-mini {
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
}

.vc-reveal-footer {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: auto;
  padding-top: 0.85rem;
  border-top: 2px solid #0b0d0c;
}
.vc-mini-standings { display: flex; flex-wrap: wrap; gap: 0.55rem; }
.vc-mini-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.4rem 0.75rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.28);
  font-size: 0.85rem;
  color: #f4ebd9;
}
.vc-mini-pos {
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
}
.vc-mini-name { font-weight: 700; }
.vc-mini-pts {
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

/* Phase 4: Game Over (Host) */
.vc-gameover-main { gap: 1.5rem; text-align: center; }
.vc-gameover-title {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.2rem);
  font-weight: 900;
  letter-spacing: 0.04em;
  color: #f4ebd9;
  text-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35);
}
.vc-podium {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 1.25rem;
  width: 100%;
  max-width: 760px;
  margin-top: 0.5rem;
}
.vc-podium-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}
.vc-podium-crown { font-size: 2.3rem; }
.vc-podium-name { font-weight: 900; font-size: 1.25rem; text-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35); }
.vc-podium-score {
  font-weight: 900;
  font-size: 1.05rem;
  color: #f4ebd9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.vc-podium-trophy {
  font-size: 0.78rem;
  font-weight: 900;
  color: #111312;
  background: #e59f3c;
  border: 2px solid #0b0d0c;
  padding: 0.18rem 0.6rem;
  border-radius: 3px;
  margin-bottom: 0.35rem;
}
.vc-podium-bar {
  width: 100%;
  border-radius: 4px 4px 2px 2px;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 1.65rem;
}
.place-1 .vc-podium-bar {
  height: 150px;
  background: #e59f3c;
  color: #111312;
}
.place-2 .vc-podium-bar {
  height: 112px;
  background: #f4ebd9;
  color: #111312;
}
.place-3 .vc-podium-bar {
  height: 86px;
  background: #111312;
  color: #e59f3c;
}

.vc-rest-list { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.6rem; }

.vc-award-banner {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 0.9rem 1.5rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  text-align: left;
}
.vc-award-kicker {
  font-size: 0.74rem;
  font-weight: 900;
  letter-spacing: 0.12em;
  color: #e59f3c;
  text-transform: uppercase;
}
.vc-award-body { font-size: 1.05rem; color: #f4ebd9; font-weight: 700; }

.vc-gameover-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-top: 0.5rem;
}

/* ============================================================================
 *  PHONE VIEW STYLES
 * ========================================================================== */
.vc-phone {
  padding-bottom: 5.5rem;
}
.vc-phone-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.72rem 1rem;
  border-bottom: 2px solid #0b0d0c;
  background: #111312;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.28);
  position: sticky;
  top: 0;
  z-index: 10;
}
.vc-phone-brand {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-weight: 900;
  font-size: 0.95rem;
  letter-spacing: 0.06em;
  color: #f4ebd9;
}
.vc-phone-meta { display: flex; align-items: center; gap: 0.55rem; }
.vc-phone-round {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.78rem;
  font-weight: 900;
  padding: 0.22rem 0.52rem;
  border-radius: 3px;
  background: #e59f3c;
  color: #111312;
  border: 1.5px solid #0b0d0c;
}
.vc-phone-score {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.84rem;
  font-weight: 900;
  color: #e59f3c;
}

.vc-phone-main {
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

/* Structural Phone Topic & Role Banners (Pitch Ink, Straight) */
.vc-phone-topic-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  border-radius: 4px;
  background: #111312;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  color: #f4ebd9;
}
.vc-pt-emoji { font-size: 2rem; }
.vc-pt-title { margin: 0; font-size: 1.12rem; font-weight: 900; line-height: 1.25; color: #f4ebd9; }

.vc-role-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.8rem 0.95rem;
  border-radius: 4px;
  border: 2px solid #0b0d0c;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
}
.vc-role-banner.master {
  background: #e59f3c;
  color: #111312;
}
.vc-role-banner.guesser {
  background: #111312;
  color: #f4ebd9;
  border-left: 5px solid #e59f3c;
}
.vc-rb-title { font-weight: 900; font-size: 0.92rem; }
.vc-rb-sub { font-size: 0.8rem; margin-top: 0.15rem; line-height: 1.35; opacity: 0.92; font-weight: 600; }

/* Ranking Picker (Variable Cards: Cream + Ink + ±0.6deg Tilt) */
.vc-picker { display: flex; flex-direction: column; gap: 0.9rem; }
.vc-slots { display: flex; flex-direction: column; gap: 0.58rem; }
.vc-slot {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  min-height: 54px;
  padding: 0.45rem 0.55rem 0.45rem 0.5rem;
  border-radius: 4px;
  background: #0e332b;
  border: 2px dashed #2e6658;
  color: #f4ebd9;
  transition: transform 0.12s ease, background-color 0.12s ease, border-color 0.12s ease;
}
.vc-slot.next-target {
  border-style: solid;
  border-color: #e59f3c;
  background: #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
}
.vc-slot.next-target .vc-slot-placeholder {
  color: #e59f3c;
}
.vc-slot.filled {
  border-style: solid;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
  transform: rotate(-0.6deg);
  cursor: pointer;
}
.vc-slot.filled:nth-child(even) {
  transform: rotate(0.6deg);
}
.vc-slot.filled.rank-1 {
  background: #e59f3c;
  color: #111312;
  border-color: #111312;
}
.vc-slot-rank {
  width: 34px;
  height: 34px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.96rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.vc-slot-emoji { font-size: 1.35rem; }
.vc-slot-label { flex: 1; font-weight: 900; font-size: 0.95rem; color: #111312; }
.vc-slot-placeholder {
  color: #a9c4bc;
  font-weight: 800;
  font-size: 0.84rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.vc-slot-controls { display: flex; gap: 6px; }
.vc-arrow-btn {
  width: 38px;
  height: 38px;
  border-radius: 3px;
  border: 2px solid #111312;
  background: #111312;
  color: #f4ebd9;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.vc-arrow-btn:hover:not(:disabled) { color: #e59f3c; }
.vc-arrow-btn:disabled { opacity: 0.3; cursor: not-allowed; }

.vc-pool-section { display: flex; flex-direction: column; gap: 0.55rem; }
.vc-pool-hint {
  text-align: center;
  font-size: 0.82rem;
  font-weight: 800;
  color: #f4ebd9;
}
.vc-pool-hint.ready-hint { color: #e59f3c; }
.vc-pool {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  justify-content: center;
}
.vc-pool-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.68rem 0.95rem;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
  font-weight: 900;
  font-size: 0.94rem;
  transform: rotate(-0.6deg);
  cursor: pointer;
  transition: transform 0.12s ease, background-color 0.12s ease;
}
.vc-pool-pill:nth-child(even) { transform: rotate(0.6deg); }
.vc-pool-pill:hover { background: #e59f3c; }
.vc-pool-pill:active { transform: scale(0.96) rotate(0deg); }
.vc-pool-emoji { font-size: 1.2rem; }

.vc-picker-actions {
  display: flex;
  gap: 0.65rem;
  margin-top: 0.3rem;
}
.vc-lock-btn { flex: 1; }

/* Phone Wait / Locked / Reveal (Structural Panels: Pitch Ink, Straight) */
.vc-wait-card {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  padding: 1.35rem 1.1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.65rem;
  color: #f4ebd9;
}
.vc-wait-card h3, .vc-wait-card h2 { margin: 0; font-weight: 900; color: #f4ebd9; }
.vc-wait-card p { margin: 0; color: #d8d0be; font-size: 0.92rem; line-height: 1.4; }
.vc-wait-icon {
  width: 58px;
  height: 58px;
  border-radius: 4px;
  border: 2px solid #0b0d0c;
  background: #1b2220;
  color: #e59f3c;
  display: flex;
  align-items: center;
  justify-content: center;
}
.vc-wait-icon.master { background: #e59f3c; color: #111312; }
.vc-wait-icon.success { background: #e59f3c; color: #111312; }

.vc-preview-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
}
.vc-preview-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.75rem;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
  font-size: 0.85rem;
  font-weight: 800;
  transform: rotate(-0.6deg);
}
.vc-preview-pill:nth-child(even) { transform: rotate(0.6deg); }

.vc-live-counter {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.38rem 0.85rem;
  border-radius: 3px;
  background: #e59f3c;
  border: 2px solid #0b0d0c;
  color: #111312;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.86rem;
}

.vc-secret-box {
  width: 100%;
  margin-top: 0.4rem;
  padding-top: 0.75rem;
  border-top: 2px solid #242927;
}
.vc-secret-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;
  font-weight: 800;
  color: #e59f3c;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 0.6rem;
}

.vc-locked-preview {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.48rem;
  text-align: left;
}
.vc-lp-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.48rem 0.6rem;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.28);
  font-weight: 800;
  font-size: 0.88rem;
  transform: rotate(-0.6deg);
}
.vc-lp-row:nth-child(even) { transform: rotate(0.6deg); }
.vc-lp-row.rank-1 {
  background: #e59f3c;
  color: #111312;
}
.vc-lp-num {
  width: 26px;
  height: 26px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.82rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vc-phone-reveal { display: flex; flex-direction: column; gap: 0.9rem; }
.vc-score-burst {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  padding: 1rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.vc-score-burst.perfect {
  border-color: #e59f3c;
}
.vc-sb-kicker {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  font-size: 0.82rem;
  font-weight: 800;
  color: #f4ebd9;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.vc-sb-pts {
  font-size: 2.1rem;
  font-weight: 900;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.vc-sb-sub { font-size: 0.85rem; color: #d8d0be; font-weight: 600; }

.vc-compare-card {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  padding: 0.95rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.vc-compare-title {
  font-weight: 900;
  font-size: 0.88rem;
  color: #e59f3c;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 0.25rem;
}
.vc-compare-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.52rem 0.62rem;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.28);
  font-size: 0.9rem;
  font-weight: 800;
  transform: rotate(-0.6deg);
}
.vc-compare-row:nth-child(even) { transform: rotate(0.6deg); }
.vc-compare-row.rank-1 {
  background: #e59f3c;
  color: #111312;
}
.vc-compare-row.hit {
  box-shadow: 3px 3px 0 #14453a, 5px 5px 0 rgba(0, 0, 0, 0.3);
}
.vc-cr-emoji { font-size: 1.15rem; }
.vc-cr-name { flex: 1; color: #111312; }
.vc-cr-badge {
  width: 24px;
  height: 24px;
  border-radius: 3px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.vc-cr-badge.hit { background: #14453a; color: #f4ebd9; border: 1.5px solid #111312; }
.vc-cr-badge.miss { background: #111312; color: #d96b4b; }

.vc-phone-gameover { padding: 2rem 1.25rem; }
.vc-final-rank {
  font-size: 3rem;
  font-weight: 900;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  line-height: 1;
}
.vc-final-pts {
  font-size: 1.35rem;
  font-weight: 900;
  color: #f4ebd9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.vc-final-stat { color: #e59f3c; font-weight: 800; }
.vc-muted-note { color: #c8bfa8; font-size: 0.85rem; margin-top: 0.5rem; }
.vc-empty-card {
  color: #f4ebd9;
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
  text-align: center;
  padding: 2rem;
  font-weight: 700;
}
`;
