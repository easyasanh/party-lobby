import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Users,
  Clock,
  Volume2,
  VolumeX,
  Check,
  Lock,
  Sparkles,
  Trophy,
  RotateCcw,
  Merge,
  Undo2,
  ArrowRight,
  Crown,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR, British English, Zero Em Dashes)
 * ========================================================================== */
const UI = {
  en: {
    round: 'Round',
    of: 'of',
    score: 'Score',
    pts: 'pts',
    pt: 'pt',
    lockedIn: 'locked in',
    thinking: 'Thinking...',
    ready: 'Locked',
    revealAnswers: 'Reveal Answers',
    lockInAnswer: 'Lock In Answer',
    yourAnswer: 'Your Answer',
    typeOneAnswer: 'Write the answer you think everyone else will pick.',
    answerLockedTitle: 'Answer Locked In!',
    answerLockedSub: 'Eyes on the big screen to see if you matched the room.',
    youWrote: 'You wrote',
    waitingHost: 'Waiting for host...',
    waitingPlayers: 'Waiting for players to join the room...',
    mooBtnSingle: 'MOO AT',
    mooBtnGroup: 'MOO AT SLOWPOKES!',
    mooCooldown: 'MOOOED!',
    mooBannerHost: '{from} mooed at {target}!',
    mooBannerPhone: '{from} is mooing at you! Hurry up!',
    mooAutoBanner: 'MOOO! Hurry up, {target}!',
    timeUp: 'Time is up!',
    noTimer: 'No Timer',
    majorityWinner: 'MAJORITY (+2 PTS)',
    tiedMajority: 'TIED MAJORITY (+1 PT)',
    noMatch: 'NO MATCH (+0)',
    oddOneOut: 'ODD ONE OUT!',
    noAnswers: 'Nobody locked in an answer this round!',
    mergeHint: 'Tap two answer cards to merge close matches. Scores update live.',
    mergeSelectedHint: 'Now tap another card to merge with "{label}", or tap again to cancel.',
    cancelMerge: 'Cancel',
    resetGroups: 'Reset Groups',
    nextRound: 'Lock Scores & Next Round',
    finalPodium: 'Lock Scores & Final Podium',
    standings: 'Standings',
    gameOver: 'GAME OVER',
    podiumTitle: 'FINAL PODIUM',
    playAgain: 'Play Again',
    backToLobby: 'Back to Lobby',
    trophyPts: 'Trophy pts',
    rank: 'Rank',
    finalScore: 'Final Score',
    youMatchedMajority: 'You matched the majority! (+2 pts)',
    youTiedMajority: 'Tied for largest group! (+1 pt)',
    youWereOddOneOut: 'You were the Odd One Out! (+0 pts)',
    youMissedMajority: 'No match this round (+0 pts)',
    youDidNotAnswer: 'You did not lock in an answer (+0 pts)',
    projected: 'Live round result',
    herdLeader: 'Herd Leader',
    loneWolf: 'Lone Wolf',
    majorityHits: 'majority hits',
    oddCount: 'odd one out',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    answersCount: 'answers',
    playerCount: 'players',
    soloPlayer: '1 player',
    multiPlayers: '{n} players',
    mergedFrom: 'Merged',
    hostTip: 'Everyone writes an answer. Match the largest group to score!',
    phoneRankSub: 'Final result',
    champion: 'CHAMPION',
  },
  fr: {
    round: 'Manche',
    of: 'sur',
    score: 'Score',
    pts: 'pts',
    pt: 'pt',
    lockedIn: 'verrouillés',
    thinking: 'Réfléchit...',
    ready: 'Prêt',
    revealAnswers: 'Révéler les réponses',
    lockInAnswer: 'Verrouiller ma réponse',
    yourAnswer: 'Ta réponse',
    typeOneAnswer: 'Écris la réponse que tout le monde risque de choisir.',
    answerLockedTitle: 'Réponse verrouillée !',
    answerLockedSub: 'Regarde le grand écran pour voir si tu suis la majorité.',
    youWrote: 'Tu as écrit',
    waitingHost: 'En attente de l’hôte...',
    waitingPlayers: 'En attente des joueurs dans le salon...',
    mooBtnSingle: 'MEUGLER SUR',
    mooBtnGroup: 'MEUGLER SUR LES LENTS !',
    mooCooldown: 'MEUUUH !',
    mooBannerHost: '{from} meugle sur {target} !',
    mooBannerPhone: '{from} meugle sur toi ! Dépêche-toi !',
    mooAutoBanner: 'MEUUUH ! Dépêche-toi, {target} !',
    timeUp: 'Temps écoulé !',
    noTimer: 'Sans chrono',
    majorityWinner: 'MAJORITÉ (+2 PTS)',
    tiedMajority: 'ÉGALITÉ (+1 PT)',
    noMatch: 'AUCUN POINT (+0)',
    oddOneOut: 'SEUL CONTRE TOUS !',
    noAnswers: 'Personne n’a verrouillé de réponse cette manche !',
    mergeHint: 'Touche deux cartes pour fusionner les variantes proches. Le score s’adapte en direct.',
    mergeSelectedHint: 'Touche une autre carte pour la fusionner avec « {label} », ou retouche pour annuler.',
    cancelMerge: 'Annuler',
    resetGroups: 'Réinitialiser',
    nextRound: 'Valider & Manche suivante',
    finalPodium: 'Valider & Podium final',
    standings: 'Classement',
    gameOver: 'FIN DE PARTIE',
    podiumTitle: 'PODIUM FINAL',
    playAgain: 'Rejouer',
    backToLobby: 'Retour au salon',
    trophyPts: 'Pts trophée',
    rank: 'Rang',
    finalScore: 'Score final',
    youMatchedMajority: 'Tu as suivi la majorité ! (+2 pts)',
    youTiedMajority: 'Égalité en tête ! (+1 pt)',
    youWereOddOneOut: 'Tu es seul contre tous ! (+0 pt)',
    youMissedMajority: 'Raté pour cette manche (+0 pt)',
    youDidNotAnswer: 'Tu n’as pas répondu cette manche (+0 pt)',
    projected: 'Résultat en direct',
    herdLeader: 'Chef du troupeau',
    loneWolf: 'Loup solitaire',
    majorityHits: 'majorités',
    oddCount: 'seul contre tous',
    soundOn: 'Son activé',
    soundOff: 'Son coupé',
    answersCount: 'réponses',
    playerCount: 'joueurs',
    soloPlayer: '1 joueur',
    multiPlayers: '{n} joueurs',
    mergedFrom: 'Fusionné',
    hostTip: 'Tout le monde répond. Rejoignez le plus grand groupe pour marquer !',
    phoneRankSub: 'Résultat final',
    champion: 'CHAMPION',
  },
};

/* ============================================================================
 *  130 BILINGUAL EN / FR PROMPTS (British English, Zero Em Dashes)
 * ========================================================================== */
const PROMPTS = [
  { id: 'p001', cat: 'food', en: 'Name a biscuit', fr: 'Cite un biscuit' },
  { id: 'p002', cat: 'food', en: 'Best crisp flavour', fr: 'Meilleur parfum de chips' },
  { id: 'p003', cat: 'uk', en: 'Name a London Underground line', fr: 'Cite une ligne du métro de Londres' },
  { id: 'p004', cat: 'food', en: 'Best pizza topping', fr: 'Meilleure garniture de pizza' },
  { id: 'p005', cat: 'classic', en: 'Pick a number between 1 and 10', fr: 'Choisis un nombre entre 1 et 10' },
  { id: 'p006', cat: 'daily', en: 'First thing you do when you wake up', fr: 'Première chose que tu fais au réveil' },
  { id: 'p007', cat: 'food', en: 'Best pub snack', fr: 'Meilleur encas de pub' },
  { id: 'p008', cat: 'culture', en: 'Name a classic board game', fr: 'Cite un jeu de société classique' },
  { id: 'p009', cat: 'daily', en: 'A classic excuse for being late', fr: 'Une excuse classique pour être en retard' },
  { id: 'p010', cat: 'classic', en: 'Name a colour of the rainbow', fr: 'Cite une couleur de l’arc-en-ciel' },
  { id: 'p011', cat: 'food', en: 'Essential item on a Full English breakfast', fr: 'Ingrédient indispensable d’un petit-déjeuner anglais' },
  { id: 'p012', cat: 'food', en: 'Best ice cream flavour', fr: 'Meilleur parfum de glace' },
  { id: 'p013', cat: 'food', en: 'Best takeaway to order on a Friday night', fr: 'Meilleur plat à emporter un vendredi soir' },
  { id: 'p014', cat: 'food', en: 'Name a chocolate bar', fr: 'Cite une barre chocolatée' },
  { id: 'p015', cat: 'food', en: 'Best thing to dip in your tea', fr: 'Meilleure chose à tremper dans son thé' },
  { id: 'p016', cat: 'food', en: 'Best part of a Sunday roast', fr: 'Meilleur élément d’un rôti du dimanche' },
  { id: 'p017', cat: 'food', en: 'Name a type of cheese', fr: 'Cite un fromage' },
  { id: 'p018', cat: 'food', en: 'Best sandwich filling', fr: 'Meilleure garniture de sandwich' },
  { id: 'p019', cat: 'food', en: 'Best fruit to put in a smoothie', fr: 'Meilleur fruit pour un smoothie' },
  { id: 'p020', cat: 'food', en: 'Name a pasta shape', fr: 'Cite une forme de pâtes' },
  { id: 'p021', cat: 'food', en: 'Best sauce to have with chips', fr: 'Meilleure sauce avec des frites' },
  { id: 'p022', cat: 'food', en: 'Name a hot drink', fr: 'Cite une boisson chaude' },
  { id: 'p023', cat: 'food', en: 'Best cake for a birthday', fr: 'Meilleur gâteau d’anniversaire' },
  { id: 'p024', cat: 'food', en: 'Name a vegetable you hated as a child', fr: 'Cite un légume que tu détestais enfant' },
  { id: 'p025', cat: 'food', en: 'Best breakfast cereal', fr: 'Meilleures céréales du matin' },
  { id: 'p026', cat: 'food', en: 'Name a fizzy drink', fr: 'Cite une boisson gazeuse' },
  { id: 'p027', cat: 'food', en: 'Best topping on a jacket potato', fr: 'Meilleure garniture sur une pomme de terre au four' },
  { id: 'p028', cat: 'food', en: 'Name a soup flavour', fr: 'Cite un parfum de soupe' },
  { id: 'p029', cat: 'food', en: 'Best snack to sneak into the cinema', fr: 'Meilleur encas à glisser au cinéma' },
  { id: 'p030', cat: 'food', en: 'Name a herb or spice in every kitchen', fr: 'Cite une herbe ou épice présente dans toutes les cuisines' },
  { id: 'p031', cat: 'uk', en: 'Name a UK supermarket', fr: 'Cite un supermarché britannique' },
  { id: 'p032', cat: 'uk', en: 'Name a British seaside town', fr: 'Cite une ville côtière britannique' },
  { id: 'p033', cat: 'uk', en: 'Name a famous London landmark', fr: 'Cite un monument célèbre de Londres' },
  { id: 'p034', cat: 'uk', en: 'Name a British TV soap or drama', fr: 'Cite une série télé britannique culte' },
  { id: 'p035', cat: 'uk', en: 'Name a classic British band', fr: 'Cite un groupe de musique britannique culte' },
  { id: 'p036', cat: 'uk', en: 'Best thing to order at the chippy', fr: 'Meilleur plat à commander au fish and chips' },
  { id: 'p037', cat: 'uk', en: 'Name a UK city other than London', fr: 'Cite une ville britannique autre que Londres' },
  { id: 'p038', cat: 'uk', en: 'Something British people love to complain about', fr: 'Une chose dont les Britanniques adorent se plaindre' },
  { id: 'p039', cat: 'uk', en: 'Name a Premier League football club', fr: 'Cite un club de football de Premier League' },
  { id: 'p040', cat: 'uk', en: 'Name a British royal', fr: 'Cite un membre de la famille royale britannique' },
  { id: 'p041', cat: 'daily', en: 'Something you always forget to pack on holiday', fr: 'Quelque chose qu’on oublie toujours en partant en vacances' },
  { id: 'p042', cat: 'daily', en: 'Something you always lose around the house', fr: 'Quelque chose qu’on perd toujours à la maison' },
  { id: 'p043', cat: 'daily', en: 'Worst household chore', fr: 'Pire corvée ménagère' },
  { id: 'p044', cat: 'daily', en: 'Something you buy at a petrol station', fr: 'Quelque chose qu’on achète dans une station-service' },
  { id: 'p045', cat: 'daily', en: 'Something in your kitchen junk drawer', fr: 'Quelque chose dans le tiroir fourre-tout de la cuisine' },
  { id: 'p046', cat: 'daily', en: 'Best day of the week', fr: 'Meilleur jour de la semaine' },
  { id: 'p047', cat: 'daily', en: 'Worst month of the year', fr: 'Pire mois de l’année' },
  { id: 'p048', cat: 'daily', en: 'Something you do when stuck in a queue', fr: 'Quelque chose qu’on fait en attendant dans une file' },
  { id: 'p049', cat: 'daily', en: 'Something you check before leaving the house', fr: 'Quelque chose qu’on vérifie avant de sortir de chez soi' },
  { id: 'p050', cat: 'daily', en: 'Name an app on almost every phone', fr: 'Cite une application présente sur presque tous les téléphones' },
  { id: 'p051', cat: 'daily', en: 'Something you keep on your bedside table', fr: 'Quelque chose que tu gardes sur ta table de chevet' },
  { id: 'p052', cat: 'daily', en: 'Best excuse to leave a party early', fr: 'Meilleure excuse pour quitter une soirée tôt' },
  { id: 'p053', cat: 'daily', en: 'Something you only do on a Sunday', fr: 'Quelque chose qu’on ne fait que le dimanche' },
  { id: 'p054', cat: 'daily', en: 'A sound that wakes you up in the morning', fr: 'Un bruit qui te réveille le matin' },
  { id: 'p055', cat: 'daily', en: 'Something you always take to the beach', fr: 'Quelque chose qu’on emporte toujours à la plage' },
  { id: 'p056', cat: 'daily', en: 'Most annoying thing someone can do on a train', fr: 'Chose la plus agaçante dans un train' },
  { id: 'p057', cat: 'daily', en: 'Something you put in your pockets every day', fr: 'Quelque chose que tu mets dans tes poches chaque jour' },
  { id: 'p058', cat: 'daily', en: 'A chore you put off as long as possible', fr: 'Une tâche que tu repousses le plus longtemps possible' },
  { id: 'p059', cat: 'daily', en: 'Something that always runs out at the worst time', fr: 'Quelque chose qui tombe toujours en panne ou à sec au pire moment' },
  { id: 'p060', cat: 'daily', en: 'Best thing to do on a rainy afternoon', fr: 'Meilleure activité un après-midi de pluie' },
  { id: 'p061', cat: 'culture', en: 'Name a Disney film', fr: 'Cite un film Disney' },
  { id: 'p062', cat: 'culture', en: 'Name a superhero', fr: 'Cite un super-héros' },
  { id: 'p063', cat: 'culture', en: 'Name a video game everyone knows', fr: 'Cite un jeu vidéo que tout le monde connaît' },
  { id: 'p064', cat: 'culture', en: 'Best karaoke song', fr: 'Meilleure chanson de karaoké' },
  { id: 'p065', cat: 'culture', en: 'Name a famous movie villain', fr: 'Cite un méchant célèbre du cinéma' },
  { id: 'p066', cat: 'culture', en: 'Name a Pixar film', fr: 'Cite un film Pixar' },
  { id: 'p067', cat: 'culture', en: 'Name a musical instrument', fr: 'Cite un instrument de musique' },
  { id: 'p068', cat: 'culture', en: 'Name a Harry Potter character', fr: 'Cite un personnage de Harry Potter' },
  { id: 'p069', cat: 'culture', en: 'Name a famous sitcom', fr: 'Cite une sitcom célèbre' },
  { id: 'p070', cat: 'culture', en: 'Name a classic Christmas film', fr: 'Cite un film de Noël classique' },
  { id: 'p071', cat: 'culture', en: 'Name a card game', fr: 'Cite un jeu de cartes' },
  { id: 'p072', cat: 'culture', en: 'Name a famous pop star', fr: 'Cite une pop star célèbre' },
  { id: 'p073', cat: 'culture', en: 'Name a children’s fairy tale', fr: 'Cite un conte de fées' },
  { id: 'p074', cat: 'culture', en: 'Name a Star Wars character', fr: 'Cite un personnage de Star Wars' },
  { id: 'p075', cat: 'culture', en: 'Name a famous detective', fr: 'Cite un détective célèbre' },
  { id: 'p076', cat: 'culture', en: 'Name a cartoon character', fr: 'Cite un personnage de dessin animé' },
  { id: 'p077', cat: 'culture', en: 'Name a famous film director', fr: 'Cite un réalisateur célèbre' },
  { id: 'p078', cat: 'culture', en: 'Name a famous book everyone pretends they read', fr: 'Cite un livre célèbre que tout le monde prétend avoir lu' },
  { id: 'p079', cat: 'culture', en: 'Name a dance style', fr: 'Cite un style de danse' },
  { id: 'p080', cat: 'culture', en: 'Name a famous theme park', fr: 'Cite un parc d’attractions célèbre' },
  { id: 'p081', cat: 'classic', en: 'Name a farm animal', fr: 'Cite un animal de la ferme' },
  { id: 'p082', cat: 'classic', en: 'Name a jungle animal', fr: 'Cite un animal de la jungle' },
  { id: 'p083', cat: 'classic', en: 'Name a pet people keep in a cage or tank', fr: 'Cite un animal de compagnie en cage ou aquarium' },
  { id: 'p084', cat: 'classic', en: 'Name a sea creature', fr: 'Cite une créature marine' },
  { id: 'p085', cat: 'classic', en: 'Name a bird you see in the park', fr: 'Cite un oiseau qu’on voit au parc' },
  { id: 'p086', cat: 'classic', en: 'Name a dog breed', fr: 'Cite une race de chien' },
  { id: 'p087', cat: 'classic', en: 'Name a planet in our solar system', fr: 'Cite une planète de notre système solaire' },
  { id: 'p088', cat: 'classic', en: 'Name a country in Europe', fr: 'Cite un pays d’Europe' },
  { id: 'p089', cat: 'classic', en: 'Name a capital city', fr: 'Cite une capitale' },
  { id: 'p090', cat: 'classic', en: 'Name a famous river', fr: 'Cite un fleuve célèbre' },
  { id: 'p091', cat: 'classic', en: 'Name a season of the year', fr: 'Cite une saison de l’année' },
  { id: 'p092', cat: 'classic', en: 'Name a flower', fr: 'Cite une fleur' },
  { id: 'p093', cat: 'classic', en: 'Name a tree', fr: 'Cite un arbre' },
  { id: 'p094', cat: 'classic', en: 'Name a shape', fr: 'Cite une forme géométrique' },
  { id: 'p095', cat: 'classic', en: 'Name a precious stone or gem', fr: 'Cite une pierre précieuse' },
  { id: 'p096', cat: 'classic', en: 'Name a school subject', fr: 'Cite une matière scolaire' },
  { id: 'p097', cat: 'classic', en: 'Name an Olympic sport', fr: 'Cite un sport olympique' },
  { id: 'p098', cat: 'classic', en: 'Name a mode of transport', fr: 'Cite un moyen de transport' },
  { id: 'p099', cat: 'classic', en: 'Name a piece of furniture', fr: 'Cite un meuble' },
  { id: 'p100', cat: 'classic', en: 'Name an item of winter clothing', fr: 'Cite un vêtement d’hiver' },
  { id: 'p101', cat: 'classic', en: 'Name a kitchen appliance', fr: 'Cite un appareil de cuisine' },
  { id: 'p102', cat: 'classic', en: 'Name a tool in a toolbox', fr: 'Cite un outil dans une boîte à outils' },
  { id: 'p103', cat: 'classic', en: 'Name a room in a house', fr: 'Cite une pièce d’une maison' },
  { id: 'p104', cat: 'classic', en: 'Name a part of the body you have two of', fr: 'Cite une partie du corps qu’on a en double' },
  { id: 'p105', cat: 'classic', en: 'Name a job that wears a uniform', fr: 'Cite un métier où l’on porte un uniforme' },
  { id: 'p106', cat: 'wild', en: 'Best superpower to have', fr: 'Meilleur super-pouvoir à avoir' },
  { id: 'p107', cat: 'wild', en: 'First thing you would buy if you won the lottery', fr: 'Première chose que tu achèterais en gagnant au loto' },
  { id: 'p108', cat: 'wild', en: 'One item you would bring to a desert island', fr: 'Un objet à emporter sur une île déserte' },
  { id: 'p109', cat: 'wild', en: 'Best animal to ride into battle', fr: 'Meilleur animal à monter au combat' },
  { id: 'p110', cat: 'wild', en: 'Worst gift to receive for your birthday', fr: 'Pire cadeau à recevoir pour son anniversaire' },
  { id: 'p111', cat: 'wild', en: 'A classic dad joke topic or punchline', fr: 'Un grand classique de blague de papa' },
  { id: 'p112', cat: 'wild', en: 'Name a mythical creature', fr: 'Cite une créature mythologique' },
  { id: 'p113', cat: 'wild', en: 'Something you would find in a haunted house', fr: 'Quelque chose qu’on trouve dans une maison hantée' },
  { id: 'p114', cat: 'wild', en: 'A terrible place for a first date', fr: 'Un endroit catastrophique pour un premier rendez-vous' },
  { id: 'p115', cat: 'wild', en: 'Something that smells amazing', fr: 'Quelque chose qui sent divinement bon' },
  { id: 'p116', cat: 'wild', en: 'Something that smells awful', fr: 'Quelque chose qui sent terriblement mauvais' },
  { id: 'p117', cat: 'wild', en: 'Best hiding spot in a house', fr: 'Meilleure cachette dans une maison' },
  { id: 'p118', cat: 'wild', en: 'A classic fancy dress costume', fr: 'Un déguisement classique' },
  { id: 'p119', cat: 'wild', en: 'Something you shout when you stub your toe', fr: 'Quelque chose qu’on crie quand on se cogne l’orteil' },
  { id: 'p120', cat: 'wild', en: 'Name a famous holiday destination', fr: 'Cite une destination de vacances célèbre' },
  { id: 'p121', cat: 'food', en: 'Best flavour of crisps in a multipack', fr: 'Meilleur paquet dans un assortiment de chips' },
  { id: 'p122', cat: 'food', en: 'Name a cocktail', fr: 'Cite un cocktail' },
  { id: 'p123', cat: 'food', en: 'Best item in a bakery', fr: 'Meilleure gourmandise en boulangerie' },
  { id: 'p124', cat: 'daily', en: 'Name a car brand', fr: 'Cite une marque de voiture' },
  { id: 'p125', cat: 'daily', en: 'Name a famous fast food chain', fr: 'Cite une chaîne de fast-food célèbre' },
  { id: 'p126', cat: 'classic', en: 'Pick a vowel', fr: 'Choisis une voyelle' },
  { id: 'p127', cat: 'classic', en: 'Pick a playing card (e.g. Ace of Spades)', fr: 'Choisis une carte à jouer (ex. As de Pique)' },
  { id: 'p128', cat: 'classic', en: 'Name a coin or banknote value', fr: 'Cite la valeur d’une pièce ou d’un billet' },
  { id: 'p129', cat: 'wild', en: 'Something you see at a wedding', fr: 'Quelque chose qu’on voit à un mariage' },
  { id: 'p130', cat: 'wild', en: 'Something people always argue about at Christmas', fr: 'Un sujet de débat classique à Noël' },
];

const PROMPT_BY_ID = Object.fromEntries(PROMPTS.map((p) => [p.id, p]));
const DECK_STORAGE_KEY = 'majorityrules_deck_queue_v1';

/* ============================================================================
 *  PERSISTENT SHUFFLE-DECK QUEUE (never repeats until all 130 played)
 * ========================================================================== */
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawPromptsFromDeck(count) {
  const allIds = PROMPTS.map((p) => p.id);
  const validSet = new Set(allIds);
  let queue = [];
  let recent = [];

  try {
    const raw = localStorage.getItem(DECK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.queue)) {
        queue = parsed.queue.filter((id) => validSet.has(id));
      }
      if (Array.isArray(parsed?.recent)) {
        recent = parsed.recent.filter((id) => validSet.has(id)).slice(-5);
      }
    }
  } catch {
    queue = [];
    recent = [];
  }

  const drawn = [];
  const drawnSet = new Set();

  const refill = () => {
    const recentSet = new Set([...recent, ...drawn].slice(-5));
    const fresh = shuffleArray(allIds.filter((id) => !recentSet.has(id)));
    const tail = shuffleArray(allIds.filter((id) => recentSet.has(id)));
    queue = [...fresh, ...tail];
  };

  while (drawn.length < count) {
    if (queue.length === 0) {
      refill();
    }
    const nextId = queue.shift();
    if (!nextId) break;
    if (drawnSet.has(nextId)) {
      if (queue.length === 0) break;
      continue;
    }
    drawn.push(nextId);
    drawnSet.add(nextId);
  }

  const nextRecent = [...recent, ...drawn].slice(-5);

  try {
    localStorage.setItem(
      DECK_STORAGE_KEY,
      JSON.stringify({ queue, recent: nextRecent })
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }

  return drawn;
}

/* ============================================================================
 *  ANSWER NORMALISATION, AUTO-GROUPING & SCORING ENGINE
 * ========================================================================== */
function normalizeAnswer(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

  // Strip leading French apostrophe articles BEFORE removing punctuation so "l'eau" -> "eau"
  s = s.replace(/^(l|d|j|qu|c|s|n)['’`]\s*/i, '');

  // Replace hyphens/slashes with spaces, strip other punctuation
  s = s.replace(/[-_/]+/g, ' ').replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return '';

  // Strip leading English or French articles if something remains
  const stripped = s.replace(/^(a|an|the|le|la|les|un|une|des|du|de|l)\s+/i, '').trim();
  if (stripped) s = stripped;

  // Simple singularisation per word (handles trailing s / ies safely)
  const words = s.split(' ').map((w) => {
    if (w.length > 4 && w.endsWith('ies')) {
      return w.slice(0, -3) + 'y';
    }
    if (
      w.length > 3 &&
      w.endsWith('s') &&
      !w.endsWith('ss') &&
      !w.endsWith('us') &&
      !w.endsWith('is')
    ) {
      return w.slice(0, -1);
    }
    return w;
  });

  return words.join(' ').trim();
}

function autoGroupAnswers(answersMap) {
  const entries = Object.entries(answersMap || {}).filter(
    ([, txt]) => typeof txt === 'string' && txt.trim().length > 0
  );

  const buckets = new Map();
  for (const [pid, rawText] of entries) {
    const cleanText = rawText.trim();
    const key = normalizeAnswer(cleanText) || cleanText.toLowerCase();
    if (!buckets.has(key)) {
      buckets.set(key, {
        key,
        rawCounts: new Map(),
        variants: [],
        playerIds: [],
      });
    }
    const b = buckets.get(key);
    b.playerIds.push(pid);
    b.rawCounts.set(cleanText, (b.rawCounts.get(cleanText) || 0) + 1);
    if (!b.variants.some((v) => v.toLowerCase() === cleanText.toLowerCase())) {
      b.variants.push(cleanText);
    }
  }

  const groups = Array.from(buckets.values()).map((b, idx) => {
    // Pick the most frequent raw spelling as display label
    let bestLabel = b.variants[0] || '';
    let bestCount = -1;
    for (const [txt, cnt] of b.rawCounts.entries()) {
      if (cnt > bestCount) {
        bestCount = cnt;
        bestLabel = txt;
      }
    }
    return {
      id: `grp_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      label: bestLabel,
      variants: b.variants,
      playerIds: b.playerIds,
      mergedCount: 1,
    };
  });

  groups.sort((a, b) => b.playerIds.length - a.playerIds.length || a.label.localeCompare(b.label));
  return groups;
}

function evaluateGroups(groups) {
  const safeGroups = Array.isArray(groups) ? groups : [];
  const totalAnswered = safeGroups.reduce((sum, g) => sum + (g.playerIds?.length || 0), 0);
  const maxSize = safeGroups.reduce((m, g) => Math.max(m, g.playerIds?.length || 0), 0);

  const topGroups = maxSize >= 2 ? safeGroups.filter((g) => (g.playerIds?.length || 0) === maxSize) : [];
  const isStrictMajority = topGroups.length === 1;
  const isTiedMajority = topGroups.length > 1;
  const topIds = new Set(topGroups.map((g) => g.id));

  // Odd One Out: totalAnswered >= 3, everyone else matched in one single group, and 1 lone player is alone
  let oddOneOutGroupId = null;
  if (totalAnswered >= 3 && safeGroups.length === 2) {
    const solo = safeGroups.find((g) => (g.playerIds?.length || 0) === 1);
    const crowd = safeGroups.find((g) => (g.playerIds?.length || 0) === totalAnswered - 1);
    if (solo && crowd) {
      oddOneOutGroupId = solo.id;
    }
  }

  const pointsByPlayer = {};
  const statusByPlayer = {};
  const groupMeta = {};

  for (const g of safeGroups) {
    let status = 'none';
    let pts = 0;
    if (topIds.has(g.id)) {
      if (isStrictMajority) {
        status = 'majority';
        pts = 2;
      } else if (isTiedMajority) {
        status = 'tie';
        pts = 1;
      }
    } else if (g.id === oddOneOutGroupId) {
      status = 'odd';
      pts = 0;
    }

    groupMeta[g.id] = { status, pts, isOddOneOut: g.id === oddOneOutGroupId };
    for (const pid of g.playerIds || []) {
      pointsByPlayer[pid] = pts;
      statusByPlayer[pid] = status;
    }
  }

  return {
    totalAnswered,
    maxSize,
    isStrictMajority,
    isTiedMajority,
    oddOneOutGroupId,
    pointsByPlayer,
    statusByPlayer,
    groupMeta,
  };
}

/* ============================================================================
 *  LIGHTWEIGHT WEB AUDIO SFX
 * ========================================================================== */
function createSfx() {
  let ctx = null;
  const getCtx = () => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const tone = (freq, dur = 0.12, type = 'triangle', gainVal = 0.12, delay = 0) => {
    try {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore audio errors
    }
  };

  return {
    lock: () => {
      tone(520, 0.08, 'triangle', 0.1);
      tone(740, 0.11, 'triangle', 0.1, 0.05);
    },
    tick: () => {
      tone(880, 0.045, 'square', 0.05);
    },
    reveal: () => {
      tone(392, 0.12, 'triangle', 0.12, 0);
      tone(494, 0.12, 'triangle', 0.12, 0.08);
      tone(587, 0.18, 'triangle', 0.14, 0.16);
    },
    merge: () => {
      tone(440, 0.08, 'sine', 0.11, 0);
      tone(660, 0.12, 'sine', 0.12, 0.05);
    },
    podium: () => {
      tone(523.25, 0.16, 'triangle', 0.14, 0);
      tone(659.25, 0.16, 'triangle', 0.14, 0.12);
      tone(783.99, 0.18, 'triangle', 0.15, 0.24);
      tone(1046.5, 0.35, 'triangle', 0.16, 0.38);
    },
    moo: () => {
      try {
        const c = getCtx();
        if (!c) return;
        const now = c.currentTime;
        const osc = c.createOscillator();
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(112, now);
        osc.frequency.linearRampToValueAtTime(148, now + 0.22);
        osc.frequency.linearRampToValueAtTime(132, now + 0.5);
        osc.frequency.exponentialRampToValueAtTime(86, now + 0.85);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(5.5, now);
        lfoGain.gain.setValueAtTime(4.5, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.linearRampToValueAtTime(620, now + 0.25);
        filter.frequency.linearRampToValueAtTime(340, now + 0.85);
        filter.Q.setValueAtTime(2.6, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.08);
        gain.gain.setValueAtTime(0.2, now + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.92);
        lfo.stop(now + 0.92);
      } catch {
        // Ignore audio errors
      }
    },
  };
}

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function MajorityRules({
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
  const safeLang = lang === 'fr' ? 'fr' : 'en';
  const L = UI[safeLang];
  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const myId = me?.id || me?.name || '';

  const totalRounds = useMemo(() => {
    const r = Number(settings?.rounds);
    if (r === 6 || r === 8 || r === 12) return r;
    if (r > 0 && r <= 20) return r;
    return 8;
  }, [settings?.rounds]);

  const timerSeconds = useMemo(() => {
    if (settings?.timerSeconds === undefined || settings?.timerSeconds === null) return 30;
    const t = Number(settings.timerSeconds);
    return Number.isFinite(t) && t >= 0 ? t : 30;
  }, [settings?.timerSeconds]);

  const statePath = `lobbies/${cleanRoom}/games/majorityrules/state`;
  const inboxPath = `lobbies/${cleanRoom}/games/majorityrules/inbox`;

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(timerSeconds);
  const [selectedMergeId, setSelectedMergeId] = useState(null);

  // Phone local state
  const [inputText, setInputText] = useState('');
  const [pendingSubmit, setPendingSubmit] = useState(null); // { roundIndex, text }
  const [mooCooldown, setMooCooldown] = useState(false);
  const [activeMooBanner, setActiveMooBanner] = useState(null);
  const lastSeenMooIdRef = useRef(null);
  const autoMooRoundRef = useRef(-1);

  const sfxRef = useRef(null);
  const mutedRef = useRef(false);
  const gameStateRef = useRef(null);
  const playersRef = useRef(players);
  const processedRef = useRef(new Set());
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const autoRevealTimeoutRef = useRef(null);
  const lastTickSecondRef = useRef(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  const playSfx = useCallback((name) => {
    if (mutedRef.current) return;
    if (!sfxRef.current) sfxRef.current = createSfx();
    sfxRef.current?.[name]?.();
  }, []);

  /* --------------------------------------------------------------------------
   *  HOST: WRITE STATE HELPER
   * ------------------------------------------------------------------------ */
  const writeState = useCallback(
    (nextState) => {
      if (!cleanRoom) return;
      gameStateRef.current = nextState;
      setGameState(nextState);
      set(ref(db, statePath), sanitizeForRtdb(nextState)).catch(() => {});
    },
    [cleanRoom, statePath]
  );

  /* --------------------------------------------------------------------------
   *  HOST: START NEW GAME
   * ------------------------------------------------------------------------ */
  const startNewGame = useCallback(() => {
    if (!cleanRoom) return;
    if (autoRevealTimeoutRef.current) {
      clearTimeout(autoRevealTimeoutRef.current);
      autoRevealTimeoutRef.current = null;
    }

    const gameId = `mr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    currentGameIdRef.current = gameId;
    awardedGameIdRef.current = null;
    processedRef.current = new Set();
    setSelectedMergeId(null);

    // Clear stale inbox
    remove(ref(db, inboxPath)).catch(() => {});

    const promptIds = drawPromptsFromDeck(totalRounds);
    const initialScores = {};
    const initialStats = {};
    for (const p of playersRef.current || []) {
      const pid = p.id || p.name;
      if (!pid) continue;
      initialScores[pid] = 0;
      initialStats[pid] = { majorityHits: 0, tieHits: 0, oddOneOut: 0 };
    }

    const now = Date.now();
    const initialState = {
      gameId,
      phase: 'ANSWERING',
      roundIndex: 0,
      totalRounds: promptIds.length,
      timerSeconds,
      roundEndsAt: timerSeconds > 0 ? now + timerSeconds * 1000 : 0,
      promptIds,
      currentPromptId: promptIds[0] || PROMPTS[0].id,
      answers: {},
      groups: [],
      scores: initialScores,
      stats: initialStats,
      updatedAt: now,
    };

    writeState(initialState);
  }, [cleanRoom, inboxPath, totalRounds, timerSeconds, writeState]);

  /* --------------------------------------------------------------------------
   *  HOST: BOOTSTRAP ON MOUNT
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    startNewGame();
    return () => {
      if (autoRevealTimeoutRef.current) {
        clearTimeout(autoRevealTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  /* --------------------------------------------------------------------------
   *  SUBSCRIBE TO SHARED STATE (HOST + PLAYERS)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (!cleanRoom) return;
    const unsub = onValue(ref(db, statePath), (snap) => {
      const val = snap.val();
      if (!val) return;
      setGameState(val);
      gameStateRef.current = val;
    });
    return () => unsub();
  }, [cleanRoom, statePath]);

  /* --------------------------------------------------------------------------
   *  HOST: REVEAL ANSWERS (TRANSITION ANSWERING -> REVEAL)
   * ------------------------------------------------------------------------ */
  const revealCurrentRound = useCallback(() => {
    const st = gameStateRef.current;
    if (!st || st.phase !== 'ANSWERING') return;
    if (autoRevealTimeoutRef.current) {
      clearTimeout(autoRevealTimeoutRef.current);
      autoRevealTimeoutRef.current = null;
    }

    const groups = autoGroupAnswers(st.answers || {});
    setSelectedMergeId(null);
    playSfx('reveal');

    writeState({
      ...st,
      phase: 'REVEAL',
      groups,
      roundEndsAt: 0,
      updatedAt: Date.now(),
    });
  }, [playSfx, writeState]);

  /* --------------------------------------------------------------------------
   *  HOST: INBOX LISTENER (onChildAdded + processedRef + remove)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, (snap) => {
      const key = snap.key;
      if (!key || processedRef.current.has(key)) return;
      processedRef.current.add(key);

      const msg = snap.val();
      remove(snap.ref).catch(() => {});

      const st = gameStateRef.current;
      if (!msg || !st) return;
      if (msg.gameId !== st.gameId) return;
      if (st.phase !== 'ANSWERING') return;
      if (msg.roundIndex !== st.roundIndex) return;

      if (msg.type === 'MOO') {
        playSfx('moo');
        writeState({
          ...st,
          lastMoo: {
            id: `moo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            fromName: String(msg.fromName || 'The Herd').slice(0, 24),
            targetNames: String(msg.targetNames || '').slice(0, 60),
            ts: Date.now(),
          },
          updatedAt: Date.now(),
        });
        return;
      }

      if (msg.type !== 'SUBMIT_ANSWER') return;

      const pid = msg.playerId;
      const cleanText = typeof msg.text === 'string' ? msg.text.trim().slice(0, 80) : '';
      if (!pid || !cleanText) return;

      const nextAnswers = { ...(st.answers || {}), [pid]: cleanText };
      const nextScores = { ...(st.scores || {}) };
      if (nextScores[pid] === undefined) nextScores[pid] = 0;

      const nextStats = { ...(st.stats || {}) };
      if (!nextStats[pid]) nextStats[pid] = { majorityHits: 0, tieHits: 0, oddOneOut: 0 };

      playSfx('lock');

      const nextState = {
        ...st,
        answers: nextAnswers,
        scores: nextScores,
        stats: nextStats,
        updatedAt: Date.now(),
      };
      writeState(nextState);

      // Auto-reveal shortly after all active players have locked in
      const activeIds = (playersRef.current || []).map((p) => p.id || p.name).filter(Boolean);
      const answeredCount = activeIds.filter((id) => Boolean(nextAnswers[id])).length;
      if (activeIds.length >= 2 && answeredCount >= activeIds.length) {
        if (autoRevealTimeoutRef.current) clearTimeout(autoRevealTimeoutRef.current);
        autoRevealTimeoutRef.current = setTimeout(() => {
          revealCurrentRound();
        }, 900);
      }
    });

    return () => unsub();
  }, [role, cleanRoom, inboxPath, playSfx, writeState, revealCurrentRound]);

  /* --------------------------------------------------------------------------
   *  COUNTDOWN TIMER (HOST AUTO-REVEALS AT 0, PLAYERS DISPLAY LIVE)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (!gameState || gameState.phase !== 'ANSWERING' || !gameState.roundEndsAt) {
      setSecondsLeft(gameState?.timerSeconds || 0);
      lastTickSecondRef.current = null;
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(0, Math.ceil((gameState.roundEndsAt - Date.now()) / 1000));
      setSecondsLeft(diff);

      if (role === 'host') {
        if (diff > 0 && diff <= 5 && lastTickSecondRef.current !== diff) {
          lastTickSecondRef.current = diff;
          playSfx('tick');
        }
        if (diff <= 0) {
          revealCurrentRound();
        }
      }
    };

    updateTimer();
    const id = setInterval(updateTimer, 250);
    return () => clearInterval(id);
  }, [gameState?.phase, gameState?.roundEndsAt, gameState?.timerSeconds, role, playSfx, revealCurrentRound]);

  // Show temporary MOO banner & vibrate slowpoke's phone whenever a new MOO arrives
  useEffect(() => {
    const moo = gameState?.lastMoo;
    if (!moo || !moo.id || gameState?.phase !== 'ANSWERING') {
      setActiveMooBanner(null);
      return;
    }
    if (lastSeenMooIdRef.current === moo.id) return;
    lastSeenMooIdRef.current = moo.id;
    setActiveMooBanner(moo);

    if (role === 'player' && !gameState?.answers?.[myId]) {
      try {
        navigator.vibrate?.([140, 60, 200]);
      } catch {
        // Ignore
      }
    }

    const t = setTimeout(() => {
      setActiveMooBanner((cur) => (cur?.id === moo.id ? null : cur));
    }, 3200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.lastMoo?.id, gameState?.phase, role, myId]);

  // Host automatic MOO when 10s left and at least one player is still holding up the herd
  useEffect(() => {
    if (role !== 'host' || !gameState || gameState.phase !== 'ANSWERING') return;
    if (!gameState.timerSeconds || secondsLeft !== 10) return;
    if (autoMooRoundRef.current === gameState.roundIndex) return;
    const answersMap = gameState.answers || {};
    const waiting = (playersRef.current || []).filter((p) => !answersMap[p.id || p.name]);
    if (waiting.length === 0) return;
    autoMooRoundRef.current = gameState.roundIndex;
    playSfx('moo');
    writeState({
      ...gameState,
      lastMoo: {
        id: `automoo-${Date.now()}`,
        fromName: '',
        targetNames: waiting.map((p) => p.name).join(', '),
        auto: true,
        ts: Date.now(),
      },
      updatedAt: Date.now(),
    });
  }, [role, gameState, secondsLeft, playSfx, writeState]);

  const handleSendMoo = useCallback(
    (targetNames) => {
      if (mooCooldown || !cleanRoom || !gameState) return;
      setMooCooldown(true);
      setTimeout(() => setMooCooldown(false), 2500);
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          type: 'MOO',
          gameId: gameState.gameId,
          roundIndex: gameState.roundIndex,
          fromName: me?.name || 'Herd',
          targetNames,
          ts: Date.now(),
        })
      ).catch(() => {});
    },
    [mooCooldown, cleanRoom, gameState, inboxPath, me]
  );

  /* --------------------------------------------------------------------------
   *  PHONE: RESET INPUT WHEN ROUND OR GAME CHANGES
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    setInputText('');
    setPendingSubmit(null);
  }, [gameState?.gameId, gameState?.roundIndex]);

  /* --------------------------------------------------------------------------
   *  HOST: MERGE TWO GROUPS OR RESET GROUPS DURING REVEAL
   * ------------------------------------------------------------------------ */
  const handleCardClickForMerge = useCallback(
    (groupId) => {
      if (role !== 'host') return;
      const st = gameStateRef.current;
      if (!st || st.phase !== 'REVEAL') return;

      if (!selectedMergeId) {
        setSelectedMergeId(groupId);
        return;
      }
      if (selectedMergeId === groupId) {
        setSelectedMergeId(null);
        return;
      }

      const groups = [...(st.groups || [])];
      const idxA = groups.findIndex((g) => g.id === selectedMergeId);
      const idxB = groups.findIndex((g) => g.id === groupId);
      if (idxA === -1 || idxB === -1) {
        setSelectedMergeId(null);
        return;
      }

      const gA = groups[idxA];
      const gB = groups[idxB];
      // Keep the larger group's label (or first clicked on tie)
      const primary = (gB.playerIds?.length || 0) > (gA.playerIds?.length || 0) ? gB : gA;
      const secondary = primary === gA ? gB : gA;

      const mergedPlayerIds = Array.from(
        new Set([...(primary.playerIds || []), ...(secondary.playerIds || [])])
      );
      const mergedVariants = [...(primary.variants || [])];
      for (const v of secondary.variants || []) {
        if (!mergedVariants.some((x) => x.toLowerCase() === v.toLowerCase())) {
          mergedVariants.push(v);
        }
      }

      const mergedGroup = {
        id: primary.id,
        label: primary.label,
        variants: mergedVariants,
        playerIds: mergedPlayerIds,
        mergedCount: (primary.mergedCount || 1) + (secondary.mergedCount || 1),
      };

      const nextGroups = groups
        .filter((g) => g.id !== secondary.id)
        .map((g) => (g.id === primary.id ? mergedGroup : g))
        .sort((a, b) => (b.playerIds?.length || 0) - (a.playerIds?.length || 0));

      setSelectedMergeId(null);
      playSfx('merge');
      writeState({
        ...st,
        groups: nextGroups,
        updatedAt: Date.now(),
      });
    },
    [role, selectedMergeId, playSfx, writeState]
  );

  const handleResetGroups = useCallback(() => {
    if (role !== 'host') return;
    const st = gameStateRef.current;
    if (!st || st.phase !== 'REVEAL') return;
    setSelectedMergeId(null);
    const freshGroups = autoGroupAnswers(st.answers || {});
    writeState({
      ...st,
      groups: freshGroups,
      updatedAt: Date.now(),
    });
  }, [role, writeState]);

  /* --------------------------------------------------------------------------
   *  HOST: COMMIT SCORES & ADVANCE TO NEXT ROUND OR GAME_OVER
   * ------------------------------------------------------------------------ */
  const handleCommitAndAdvance = useCallback(() => {
    if (role !== 'host') return;
    const st = gameStateRef.current;
    if (!st || st.phase !== 'REVEAL') return;

    const evalRes = evaluateGroups(st.groups || []);
    const nextScores = { ...(st.scores || {}) };
    const nextStats = { ...(st.stats || {}) };

    // Ensure all current players exist in score map
    for (const p of playersRef.current || []) {
      const pid = p.id || p.name;
      if (pid && nextScores[pid] === undefined) nextScores[pid] = 0;
      if (pid && !nextStats[pid]) nextStats[pid] = { majorityHits: 0, tieHits: 0, oddOneOut: 0 };
    }

    for (const [pid, pts] of Object.entries(evalRes.pointsByPlayer)) {
      nextScores[pid] = (nextScores[pid] || 0) + pts;
      const curStat = nextStats[pid] || { majorityHits: 0, tieHits: 0, oddOneOut: 0 };
      const status = evalRes.statusByPlayer[pid];
      nextStats[pid] = {
        majorityHits: curStat.majorityHits + (status === 'majority' ? 1 : 0),
        tieHits: curStat.tieHits + (status === 'tie' ? 1 : 0),
        oddOneOut: curStat.oddOneOut + (status === 'odd' ? 1 : 0),
      };
    }

    const nextRoundIndex = st.roundIndex + 1;
    setSelectedMergeId(null);

    if (nextRoundIndex >= st.totalRounds) {
      playSfx('podium');
      writeState({
        ...st,
        phase: 'GAME_OVER',
        scores: nextScores,
        stats: nextStats,
        updatedAt: Date.now(),
      });
      return;
    }

    const nextPromptId = (st.promptIds || [])[nextRoundIndex] || PROMPTS[0].id;
    const now = Date.now();
    writeState({
      ...st,
      phase: 'ANSWERING',
      roundIndex: nextRoundIndex,
      currentPromptId: nextPromptId,
      answers: {},
      groups: [],
      scores: nextScores,
      stats: nextStats,
      roundEndsAt: st.timerSeconds > 0 ? now + st.timerSeconds * 1000 : 0,
      updatedAt: now,
    });
  }, [role, playSfx, writeState]);

  /* --------------------------------------------------------------------------
   *  DERIVED DATA: PLAYER MAP, STANDINGS, LIVE EVALUATION
   * ------------------------------------------------------------------------ */
  const playerMap = useMemo(() => {
    const m = {};
    for (const p of players || []) {
      const pid = p.id || p.name;
      if (pid) m[pid] = p;
    }
    return m;
  }, [players]);

  const sortedStandings = useMemo(() => {
    const scores = gameState?.scores || {};
    const stats = gameState?.stats || {};
    const allIds = new Set([
      ...(players || []).map((p) => p.id || p.name).filter(Boolean),
      ...Object.keys(scores),
    ]);

    const list = Array.from(allIds).map((pid) => {
      const info = playerMap[pid] || { id: pid, name: pid, color: '#e59f3c' };
      const st = stats[pid] || { majorityHits: 0, tieHits: 0, oddOneOut: 0 };
      return {
        id: pid,
        name: info.name || pid,
        color: info.color || '#e59f3c',
        score: scores[pid] || 0,
        majorityHits: st.majorityHits || 0,
        tieHits: st.tieHits || 0,
        oddOneOut: st.oddOneOut || 0,
      };
    });

    list.sort(
      (a, b) =>
        b.score - a.score ||
        b.majorityHits - a.majorityHits ||
        a.name.localeCompare(b.name)
    );
    return list;
  }, [players, playerMap, gameState?.scores, gameState?.stats]);

  const liveEval = useMemo(() => {
    if (!gameState || gameState.phase !== 'REVEAL') return null;
    return evaluateGroups(gameState.groups || []);
  }, [gameState]);

  /* --------------------------------------------------------------------------
   *  HOST: AWARD TROPHY POINTS ONCE ON GAME_OVER (GUARDED BY currentGameIdRef)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (
      role === 'host' &&
      gameState?.phase === 'GAME_OVER' &&
      gameState?.gameId &&
      currentGameIdRef.current === gameState.gameId &&
      awardedGameIdRef.current !== gameState.gameId &&
      typeof onAwardPoints === 'function'
    ) {
      awardedGameIdRef.current = gameState.gameId;
      const podiumAwards = [3, 2, 1];
      const topScore = sortedStandings[0]?.score ?? 0;
      const entries = sortedStandings.slice(0, 3).map((p, idx) => ({
        name: p.name,
        color: p.color,
        points: podiumAwards[idx],
        win: idx === 0 || (topScore > 0 && p.score === topScore),
      }));
      if (entries.length > 0) {
        onAwardPoints(entries);
      }
    }
  }, [role, gameState?.phase, gameState?.gameId, sortedStandings, onAwardPoints]);

  /* --------------------------------------------------------------------------
   *  PLAYER: SUBMIT ANSWER (WITH OPTIMISTIC PENDING LOCK)
   * ------------------------------------------------------------------------ */
  const myServerAnswer = myId ? gameState?.answers?.[myId] : null;
  const myLockedAnswer =
    myServerAnswer ||
    (pendingSubmit && pendingSubmit.roundIndex === gameState?.roundIndex
      ? pendingSubmit.text
      : null);

  const handleSubmitAnswer = useCallback(
    (e) => {
      if (e) e.preventDefault();
      if (!gameState || gameState.phase !== 'ANSWERING') return;
      if (!myId || myLockedAnswer) return;
      const trimmed = inputText.trim().slice(0, 80);
      if (!trimmed) return;

      setPendingSubmit({ roundIndex: gameState.roundIndex, text: trimmed });
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          type: 'SUBMIT_ANSWER',
          gameId: gameState.gameId,
          roundIndex: gameState.roundIndex,
          playerId: myId,
          playerName: me?.name || myId,
          text: trimmed,
          ts: Date.now(),
        })
      ).catch(() => {});
    },
    [gameState, myId, myLockedAnswer, inputText, inboxPath, me?.name]
  );

  /* --------------------------------------------------------------------------
   *  CURRENT PROMPT TEXT
   * ------------------------------------------------------------------------ */
  const currentPrompt = useMemo(() => {
    const p = PROMPT_BY_ID[gameState?.currentPromptId] || PROMPTS[0];
    return p[safeLang] || p.en;
  }, [gameState?.currentPromptId, safeLang]);

  /* --------------------------------------------------------------------------
   *  LOADING STATE
   * ------------------------------------------------------------------------ */
  if (!gameState) {
    return (
      <div className="mr-root">
        <style>{STYLES}</style>
        <div className="mr-loading-card">
          <Sparkles size={28} color="#e59f3c" />
          <p>{L.waitingHost}</p>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  HOST (BIG SCREEN) VIEW
   * ======================================================================== */
  if (role === 'host') {
    const activePlayers = players || [];
    const answersMap = gameState.answers || {};
    const answeredCount = activePlayers.filter((p) => Boolean(answersMap[p.id || p.name])).length;
    const totalActive = Math.max(activePlayers.length, Object.keys(answersMap).length);
    const hasTimer = gameState.timerSeconds > 0;
    const isLastRound = gameState.roundIndex + 1 >= gameState.totalRounds;
    const selectedGroup = (gameState.groups || []).find((g) => g.id === selectedMergeId);
    const hasMergedGroups = (gameState.groups || []).some((g) => (g.mergedCount || 1) > 1);

    const loneWolfAward =
      sortedStandings
        .filter((p) => p.oddOneOut > 0)
        .sort((a, b) => b.oddOneOut - a.oddOneOut)[0] || null;
    const herdLeaderAward =
      sortedStandings
        .filter((p) => p.majorityHits > 0)
        .sort((a, b) => b.majorityHits - a.majorityHits || b.score - a.score)[0] || null;

    return (
      <div className="mr-root">
        <style>{STYLES}</style>

        {/* Slim transparent status strip (no bulky header) */}
        <div className="mr-host-strip">
          <div className="mr-strip-left">
            <span className="mr-pill-dark">
              {L.round} {Math.min(gameState.roundIndex + 1, gameState.totalRounds)} / {gameState.totalRounds}
            </span>
            {gameState.phase === 'ANSWERING' && hasTimer && (
              <span className={`mr-pill-timer ${secondsLeft <= 5 ? 'mr-timer-urgent' : ''}`}>
                <Clock size={14} /> {secondsLeft}s
              </span>
            )}
            {gameState.phase === 'ANSWERING' && !hasTimer && (
              <span className="mr-pill-dark">{L.noTimer}</span>
            )}
          </div>

          <div className="mr-strip-right">
            <button
              type="button"
              className="mr-icon-btn"
              onClick={() => setMuted((m) => !m)}
              title={muted ? L.soundOff : L.soundOn}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        </div>

        {/* PHASE 1: ANSWERING */}
        {gameState.phase === 'ANSWERING' && (
          <div className="mr-host-stage">
            <div className="mr-prompt-card">
              <h1 className="mr-prompt-text">{currentPrompt}</h1>
              <p className="mr-prompt-sub">{L.hostTip}</p>
            </div>

            <div className="mr-panel">
              <div className="mr-progress-row">
                <div className="mr-progress-label">
                  <Users size={18} color="#e59f3c" />
                  <span>
                    <strong>{answeredCount}</strong> / {totalActive} {L.lockedIn}
                  </span>
                </div>

                {hasTimer && (
                  <div className="mr-timer-bar-wrap">
                    <div
                      className={`mr-timer-bar-fill ${secondsLeft <= 5 ? 'mr-timer-bar-urgent' : ''}`}
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, (secondsLeft / Math.max(1, gameState.timerSeconds)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                )}

                <button
                  type="button"
                  className="mr-btn-primary"
                  onClick={revealCurrentRound}
                >
                  <Eye size={17} />
                  {L.revealAnswers}
                </button>
              </div>

              {activeMooBanner && (
                <div className="mr-moo-banner">
                  <span className="mr-moo-cow">🐄</span>
                  <span>
                    {activeMooBanner.auto
                      ? L.mooAutoBanner.replace('{target}', activeMooBanner.targetNames || '...')
                      : L.mooBannerHost
                          .replace('{from}', activeMooBanner.fromName)
                          .replace('{target}', activeMooBanner.targetNames || '...')}
                  </span>
                </div>
              )}

              {activePlayers.length === 0 ? (
                <div className="mr-empty-note">{L.waitingPlayers}</div>
              ) : (
                <div className="mr-player-pills">
                  {activePlayers.map((p) => {
                    const pid = p.id || p.name;
                    const done = Boolean(answersMap[pid]);
                    return (
                      <div
                        key={pid}
                        className={`mr-player-pill ${done ? 'mr-pill-done' : 'mr-pill-wait'}`}
                      >
                        <span
                          className="mr-dot"
                          style={{ background: p.color || '#e59f3c' }}
                        />
                        <span className="mr-pill-name">{p.name}</span>
                        <span className="mr-pill-status">
                          {done ? <Check size={14} /> : L.thinking}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PHASE 2: REVEAL + LIVE MERGE */}
        {gameState.phase === 'REVEAL' && liveEval && (
          <div className="mr-host-stage">
            <div className="mr-prompt-card mr-prompt-compact">
              <h2 className="mr-prompt-text-sm">{currentPrompt}</h2>
            </div>

            {/* Host Merge Bar */}
            <div className="mr-merge-bar">
              <div className="mr-merge-hint">
                <Merge size={16} color="#e59f3c" />
                <span>
                  {selectedGroup
                    ? L.mergeSelectedHint.replace('{label}', selectedGroup.label)
                    : L.mergeHint}
                </span>
              </div>
              <div className="mr-merge-actions">
                {selectedMergeId && (
                  <button
                    type="button"
                    className="mr-btn-ghost"
                    onClick={() => setSelectedMergeId(null)}
                  >
                    {L.cancelMerge}
                  </button>
                )}
                {hasMergedGroups && (
                  <button
                    type="button"
                    className="mr-btn-ghost"
                    onClick={handleResetGroups}
                  >
                    <Undo2 size={15} /> {L.resetGroups}
                  </button>
                )}
                <button
                  type="button"
                  className="mr-btn-primary"
                  onClick={handleCommitAndAdvance}
                >
                  {isLastRound ? (
                    <>
                      <Trophy size={17} /> {L.finalPodium}
                    </>
                  ) : (
                    <>
                      {L.nextRound} <ArrowRight size={17} />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Grouped Answer Cards */}
            {(gameState.groups || []).length === 0 ? (
              <div className="mr-panel mr-empty-reveal">
                <AlertCircle size={28} color="#e59f3c" />
                <p>{L.noAnswers}</p>
              </div>
            ) : (
              <div className="mr-groups-grid">
                {(gameState.groups || []).map((g, idx) => {
                  const meta = liveEval.groupMeta[g.id] || {
                    status: 'none',
                    pts: 0,
                    isOddOneOut: false,
                  };
                  const isSelected = selectedMergeId === g.id;
                  const isMergeTarget = Boolean(selectedMergeId && selectedMergeId !== g.id);
                  const count = g.playerIds?.length || 0;
                  const tiltClass = idx % 2 === 0 ? 'mr-tilt-left' : 'mr-tilt-right';

                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleCardClickForMerge(g.id)}
                      className={[
                        'mr-group-card',
                        tiltClass,
                        meta.status === 'majority' ? 'mr-card-majority' : '',
                        meta.status === 'tie' ? 'mr-card-tie' : '',
                        meta.isOddOneOut ? 'mr-card-odd' : '',
                        isSelected ? 'mr-card-selected' : '',
                        isMergeTarget ? 'mr-card-target' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <div className="mr-card-top">
                        <span className="mr-count-badge">
                          {count === 1
                            ? L.soloPlayer
                            : L.multiPlayers.replace('{n}', String(count))}
                        </span>

                        {meta.status === 'majority' && (
                          <span className="mr-status-badge mr-badge-win">
                            <Crown size={13} /> {L.majorityWinner}
                          </span>
                        )}
                        {meta.status === 'tie' && (
                          <span className="mr-status-badge mr-badge-tie">
                            {L.tiedMajority}
                          </span>
                        )}
                        {meta.isOddOneOut && (
                          <span className="mr-status-badge mr-badge-odd">
                            {L.oddOneOut}
                          </span>
                        )}
                        {meta.status === 'none' && (
                          <span className="mr-status-badge mr-badge-none">
                            {L.noMatch}
                          </span>
                        )}
                      </div>

                      <div className="mr-card-answer">{g.label}</div>

                      {(g.variants || []).length > 1 && (
                        <div className="mr-card-variants">
                          {L.mergedFrom}: {g.variants.join(' / ')}
                        </div>
                      )}

                      <div className="mr-card-players">
                        {(g.playerIds || []).map((pid) => {
                          const pInfo = playerMap[pid] || { name: pid, color: '#111312' };
                          return (
                            <span key={pid} className="mr-card-player-chip">
                              <span
                                className="mr-dot"
                                style={{ background: pInfo.color || '#e59f3c' }}
                              />
                              {pInfo.name}
                            </span>
                          );
                        })}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Compact Live Standings Strip */}
            {sortedStandings.length > 0 && (
              <div className="mr-panel mr-standings-strip">
                <div className="mr-standings-title">{L.standings}</div>
                <div className="mr-standings-row">
                  {sortedStandings.map((p, idx) => {
                    const roundPts = liveEval.pointsByPlayer[p.id] || 0;
                    return (
                      <div key={p.id} className="mr-standing-chip">
                        <span className="mr-standing-rank">#{idx + 1}</span>
                        <span
                          className="mr-dot"
                          style={{ background: p.color }}
                        />
                        <span className="mr-standing-name">{p.name}</span>
                        <span className="mr-standing-pts">
                          {p.score}
                          {roundPts > 0 && (
                            <span className="mr-standing-delta">+{roundPts}</span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PHASE 3: GAME OVER PODIUM */}
        {gameState.phase === 'GAME_OVER' && (
          <div className="mr-host-stage">
            <div className="mr-podium-header">
              <div className="mr-prompt-kicker">{L.gameOver}</div>
              <h1 className="mr-podium-title">{L.podiumTitle}</h1>
            </div>

            <div className="mr-podium-grid">
              {sortedStandings.slice(0, 3).map((p, idx) => {
                const trophyPts = [3, 2, 1][idx] || 0;
                return (
                  <div
                    key={p.id}
                    className={`mr-podium-card mr-podium-rank-${idx + 1}`}
                  >
                    <div className="mr-podium-medal">
                      {idx === 0 ? <Crown size={28} /> : <span>#{idx + 1}</span>}
                    </div>
                    <div className="mr-podium-name">
                      <span className="mr-dot" style={{ background: p.color }} />
                      {p.name}
                    </div>
                    <div className="mr-podium-score">
                      {p.score} {p.score === 1 ? L.pt : L.pts}
                    </div>
                    <div className="mr-podium-trophy">
                      +{trophyPts} {L.trophyPts}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Fun Awards + Full Table */}
            {(herdLeaderAward || loneWolfAward) && (
              <div className="mr-awards-row">
                {herdLeaderAward && (
                  <div className="mr-award-pill">
                    <Crown size={16} color="#e59f3c" />
                    <strong>{L.herdLeader}:</strong> {herdLeaderAward.name} (
                    {herdLeaderAward.majorityHits} {L.majorityHits})
                  </div>
                )}
                {loneWolfAward && (
                  <div className="mr-award-pill mr-award-odd">
                    <Sparkles size={16} color="#d64545" />
                    <strong>{L.loneWolf}:</strong> {loneWolfAward.name} (
                    {loneWolfAward.oddOneOut} {L.oddCount})
                  </div>
                )}
              </div>
            )}

            {sortedStandings.length > 3 && (
              <div className="mr-panel mr-standings-strip">
                <div className="mr-standings-row">
                  {sortedStandings.slice(3).map((p, idx) => (
                    <div key={p.id} className="mr-standing-chip">
                      <span className="mr-standing-rank">#{idx + 4}</span>
                      <span className="mr-dot" style={{ background: p.color }} />
                      <span className="mr-standing-name">{p.name}</span>
                      <span className="mr-standing-pts">{p.score}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mr-podium-actions">
              <button
                type="button"
                className="mr-btn-primary mr-btn-lg"
                onClick={startNewGame}
              >
                <RotateCcw size={18} /> {L.playAgain}
              </button>
              {typeof onReturnToLobby === 'function' && (
                <button
                  type="button"
                  className="mr-btn-ghost mr-btn-lg"
                  onClick={onReturnToLobby}
                >
                  {L.backToLobby}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==========================================================================
   *  PLAYER (PHONE) VIEW
   * ======================================================================== */
  const myScore = gameState.scores?.[myId] || 0;
  const myRank = Math.max(
    1,
    sortedStandings.findIndex((p) => p.id === myId) + 1
  );
  const myLivePts = liveEval?.pointsByPlayer?.[myId] || 0;
  const myLiveStatus = liveEval?.statusByPlayer?.[myId] || null;
  const hasTimer = gameState.timerSeconds > 0;
  const answersMap = gameState.answers || {};
  const activePlayers = (players || []).filter((p) => p && (p.id || p.name));

  return (
    <div className="mr-root mr-phone-root">
      <style>{STYLES}</style>

      {/* Compact round / score bar on phone */}
      <div className="mr-phone-bar">
        <span className="mr-pill-dark">
          {L.round} {Math.min(gameState.roundIndex + 1, gameState.totalRounds)} / {gameState.totalRounds}
        </span>
        <span className="mr-pill-score">
          {L.score}: <strong>{myScore}</strong>
        </span>
      </div>

      {/* PHONE PHASE 1: ANSWERING */}
      {gameState.phase === 'ANSWERING' && (
        <div className="mr-phone-stage">
          <div className="mr-prompt-card mr-phone-prompt">
            {hasTimer && (
              <div className={`mr-phone-timer ${secondsLeft <= 5 ? 'mr-timer-urgent' : ''}`}>
                <Clock size={14} /> {secondsLeft}s
              </div>
            )}
            <h2 className="mr-phone-prompt-text">{currentPrompt}</h2>
          </div>

          {myLockedAnswer ? (
            <div className="mr-panel mr-phone-locked">
              <div className="mr-locked-icon">
                <Lock size={24} color="#111312" />
              </div>
              <h3 className="mr-locked-title">{L.answerLockedTitle}</h3>
              <div className="mr-locked-answer-box">
                <span className="mr-locked-label">{L.youWrote}</span>
                <span className="mr-locked-value">{myLockedAnswer}</span>
              </div>
              <p className="mr-locked-sub">{L.answerLockedSub}</p>
              {(() => {
                const slowPlayers = activePlayers.filter((p) => {
                  const pid = p.id || p.name;
                  return pid !== myId && !answersMap[pid];
                });
                if (slowPlayers.length === 0) return null;
                const targetNames = slowPlayers.map((p) => p.name).join(', ');
                const label = mooCooldown
                  ? `🐄 ${L.mooCooldown}`
                  : slowPlayers.length === 1
                  ? `🐄 ${L.mooBtnSingle} ${slowPlayers[0].name.toUpperCase()}!`
                  : `🐄 ${L.mooBtnGroup}`;
                return (
                  <button
                    type="button"
                    className="mr-moo-btn"
                    disabled={mooCooldown}
                    onClick={() => handleSendMoo(targetNames)}
                  >
                    {label}
                  </button>
                );
              })()}
            </div>
          ) : (
            <form className="mr-panel mr-phone-form" onSubmit={handleSubmitAnswer}>
              {activeMooBanner && (
                <div className="mr-moo-banner mr-moo-phone-alert">
                  <span className="mr-moo-cow">🐄</span>
                  <span>
                    {activeMooBanner.auto
                      ? L.mooAutoBanner.replace('{target}', me?.name || 'you')
                      : L.mooBannerPhone.replace('{from}', activeMooBanner.fromName)}
                  </span>
                </div>
              )}
              <label htmlFor="mr-answer-input" className="mr-input-label">
                {L.yourAnswer}
              </label>
              <p className="mr-input-help">{L.typeOneAnswer}</p>
              <input
                id="mr-answer-input"
                type="text"
                className="mr-text-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                maxLength={80}
                autoComplete="off"
                autoCorrect="on"
                enterKeyHint="send"
              />
              <button
                type="submit"
                className="mr-btn-primary mr-btn-block"
                disabled={!inputText.trim()}
              >
                <Lock size={17} /> {L.lockInAnswer}
              </button>
            </form>
          )}
        </div>
      )}

      {/* PHONE PHASE 2: REVEAL */}
      {gameState.phase === 'REVEAL' && (
        <div className="mr-phone-stage">
          <div className="mr-prompt-card mr-phone-prompt">
            <div className="mr-prompt-kicker">{L.projected}</div>
            <h2 className="mr-phone-prompt-text">{currentPrompt}</h2>
          </div>

          <div
            className={[
              'mr-panel',
              'mr-phone-reveal-card',
              myLiveStatus === 'majority' ? 'mr-reveal-win' : '',
              myLiveStatus === 'tie' ? 'mr-reveal-tie' : '',
              myLiveStatus === 'odd' ? 'mr-reveal-odd' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {myServerAnswer ? (
              <>
                <div className="mr-locked-answer-box">
                  <span className="mr-locked-label">{L.youWrote}</span>
                  <span className="mr-locked-value">{myServerAnswer}</span>
                </div>
                <div className="mr-phone-verdict">
                  {myLiveStatus === 'majority' && L.youMatchedMajority}
                  {myLiveStatus === 'tie' && L.youTiedMajority}
                  {myLiveStatus === 'odd' && L.youWereOddOneOut}
                  {myLiveStatus === 'none' && L.youMissedMajority}
                </div>
                {myLivePts > 0 && (
                  <div className="mr-phone-pts-pop">+{myLivePts}</div>
                )}
              </>
            ) : (
              <div className="mr-phone-verdict">{L.youDidNotAnswer}</div>
            )}
            <p className="mr-waiting-note">{L.waitingHost}</p>
            {renderReactions?.()}
          </div>
        </div>
      )}

      {/* PHONE PHASE 3: GAME OVER (NO Back to Lobby button) */}
      {gameState.phase === 'GAME_OVER' && (
        <div className="mr-phone-stage">
          <div className="mr-panel mr-phone-gameover">
            <div className="mr-podium-medal mr-phone-medal">
              {myRank === 1 ? <Crown size={30} /> : <span>#{myRank}</span>}
            </div>
            <div className="mr-prompt-kicker">{L.gameOver}</div>
            <h2 className="mr-phone-rank-title">
              {myRank === 1 ? L.champion : `${L.rank} #${myRank}`}
            </h2>
            <div className="mr-phone-final-score">
              {myScore} {myScore === 1 ? L.pt : L.pts}
            </div>
            <p className="mr-waiting-note">{L.waitingHost}</p>
            {renderReactions?.()}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 *  SCOPED STYLES (.mr-*) - BOARDROOM CLASSIC (PINE, INK, CREAM, OCHRE)
 * ========================================================================== */
const STYLES = `
  .mr-root {
    min-height: 100%;
    width: 100%;
    box-sizing: border-box;
    background-color: #14453a;
    background-image: radial-gradient(rgba(244, 235, 217, 0.12) 1.5px, transparent 1.5px);
    background-size: 20px 20px;
    color: #f4ebd9;
    padding: 14px 20px 28px;
    font-family: inherit;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .mr-root * {
    box-sizing: border-box;
  }

  .mr-loading-card {
    margin: auto;
    background: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.3);
    padding: 28px 36px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    color: #f4ebd9;
    font-weight: 700;
  }

  /* Slim Transparent Host Strip */
  .mr-host-strip,
  .mr-phone-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    max-width: 1260px;
    margin: 0 auto;
    background: transparent;
  }

  .mr-strip-left,
  .mr-strip-right {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .mr-pill-dark,
  .mr-pill-score,
  .mr-pill-timer {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: #111312;
    color: #f4ebd9;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
    padding: 5px 11px;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }

  .mr-pill-score strong {
    color: #e59f3c;
  }

  .mr-pill-timer {
    color: #e59f3c;
  }

  .mr-timer-urgent {
    background: #d64545 !important;
    color: #f4ebd9 !important;
    border-color: #0b0d0c !important;
  }

  .mr-icon-btn {
    background: #111312;
    color: #f4ebd9;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
    padding: 6px 9px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .mr-icon-btn:hover {
    background: #1d211f;
  }

  /* Host Stage */
  .mr-host-stage {
    width: 100%;
    max-width: 1260px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  /* Cream Cut-Paper Prompt Card */
  .mr-prompt-card {
    background: #f4ebd9;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.32);
    padding: 28px 30px;
    text-align: center;
  }

  .mr-prompt-compact {
    padding: 16px 24px;
  }

  .mr-prompt-kicker {
    display: inline-block;
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #14453a;
    margin-bottom: 6px;
  }

  .mr-prompt-text {
    margin: 0;
    font-size: clamp(1.8rem, 3.6vw, 2.85rem);
    line-height: 1.15;
    font-weight: 900;
    color: #111312;
  }

  .mr-prompt-text-sm {
    margin: 0;
    font-size: clamp(1.3rem, 2.4vw, 1.9rem);
    line-height: 1.2;
    font-weight: 900;
    color: #111312;
  }

  .mr-prompt-sub {
    margin: 10px 0 0;
    font-size: 0.95rem;
    font-weight: 600;
    color: #3a4440;
  }

  /* Straight Pitch Ink Panel */
  .mr-panel {
    background: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.3);
    padding: 18px 20px;
  }

  .mr-progress-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-bottom: 16px;
  }

  .mr-progress-label {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 1.05rem;
    font-weight: 700;
    color: #f4ebd9;
  }

  .mr-progress-label strong {
    color: #e59f3c;
    font-size: 1.25rem;
  }

  .mr-timer-bar-wrap {
    flex: 1;
    min-width: 140px;
    height: 10px;
    background: #232826;
    border: 1.5px solid #0b0d0c;
    border-radius: 2px;
    overflow: hidden;
  }

  .mr-timer-bar-fill {
    height: 100%;
    background: #e59f3c;
    transition: width 0.25s linear;
  }

  .mr-timer-bar-urgent {
    background: #d64545;
  }

  /* Player Status Pills */
  .mr-player-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .mr-player-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 13px;
    border-radius: 4px;
    border: 2px solid #0b0d0c;
    font-weight: 700;
    font-size: 0.92rem;
  }

  .mr-pill-wait {
    background: #1b201e;
    color: #b8c7be;
  }

  .mr-pill-done {
    background: #f4ebd9;
    color: #111312;
  }

  .mr-pill-status {
    display: inline-flex;
    align-items: center;
    font-size: 0.78rem;
    opacity: 0.85;
  }

  .mr-pill-done .mr-pill-status {
    color: #14453a;
    opacity: 1;
  }

  .mr-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1.5px solid #0b0d0c;
    flex-shrink: 0;
  }

  .mr-empty-note {
    color: #b8c7be;
    text-align: center;
    padding: 14px 0;
    font-weight: 600;
  }

  /* Buttons */
  .mr-btn-primary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: #e59f3c;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.35);
    padding: 10px 18px;
    font-size: 0.96rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: transform 0.1s ease, box-shadow 0.1s ease;
  }

  .mr-btn-primary:hover:not(:disabled) {
    transform: translate(-1px, -1px);
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.38);
  }

  .mr-btn-primary:active:not(:disabled) {
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35);
  }

  .mr-btn-primary:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .mr-btn-ghost {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    background: #1b201e;
    color: #f4ebd9;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
    padding: 9px 14px;
    font-size: 0.88rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    cursor: pointer;
  }

  .mr-btn-ghost:hover {
    background: #272e2b;
  }

  .mr-btn-lg {
    padding: 13px 24px;
    font-size: 1.02rem;
  }

  .mr-btn-block {
    width: 100%;
    padding: 14px 18px;
    font-size: 1rem;
  }

  /* Merge Bar */
  .mr-merge-bar {
    background: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.3);
    padding: 12px 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .mr-merge-hint {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    font-weight: 600;
    color: #d7e2dc;
  }

  .mr-merge-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  /* Answer Group Cards Grid */
  .mr-groups-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
    gap: 12px;
  }

  .mr-group-card {
    text-align: left;
    background: #f4ebd9;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
    padding: 16px 18px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 10px;
    transition: transform 0.14s ease, box-shadow 0.14s ease, outline 0.14s ease;
  }

  .mr-tilt-left {
    transform: rotate(-0.6deg);
  }

  .mr-tilt-right {
    transform: rotate(0.6deg);
  }

  .mr-group-card:hover {
    transform: rotate(0deg) translateY(-2px);
    box-shadow: 7px 7px 0 rgba(0, 0, 0, 0.36);
  }

  .mr-card-majority {
    background: #e59f3c;
    color: #111312;
  }

  .mr-card-tie {
    background: #f1cf8a;
    color: #111312;
  }

  .mr-card-odd {
    border-color: #d64545;
  }

  .mr-card-selected {
    transform: rotate(0deg) scale(1.02) !important;
    outline: 4px solid #f4ebd9;
    box-shadow: 0 0 0 6px #0b0d0c, 8px 8px 0 rgba(0, 0, 0, 0.45);
  }

  .mr-card-target {
    outline: 2px dashed #e59f3c;
  }

  .mr-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }

  .mr-count-badge {
    font-size: 0.78rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    background: rgba(17, 19, 18, 0.12);
    color: #111312;
    padding: 3px 8px;
    border-radius: 3px;
  }

  .mr-status-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.72rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 3px 8px;
    border-radius: 3px;
    border: 1.5px solid #0b0d0c;
  }

  .mr-badge-win {
    background: #111312;
    color: #e59f3c;
  }

  .mr-badge-tie {
    background: #111312;
    color: #f4ebd9;
  }

  .mr-badge-odd {
    background: #d64545;
    color: #f4ebd9;
  }

  .mr-badge-none {
    background: transparent;
    color: #3a4440;
    border-color: rgba(17, 19, 18, 0.25);
  }

  .mr-card-answer {
    font-size: 1.45rem;
    font-weight: 900;
    line-height: 1.18;
    color: #111312;
    word-break: break-word;
  }

  .mr-card-variants {
    font-size: 0.78rem;
    font-weight: 700;
    color: rgba(17, 19, 18, 0.72);
  }

  .mr-card-players {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 4px;
  }

  .mr-card-player-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: #111312;
    color: #f4ebd9;
    padding: 3px 8px;
    border-radius: 3px;
    font-size: 0.78rem;
    font-weight: 700;
  }

  .mr-empty-reveal {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 32px 20px;
    font-weight: 700;
  }

  /* Live Standings Strip */
  .mr-standings-strip {
    padding: 12px 16px;
  }

  .mr-standings-title {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #b8c7be;
    margin-bottom: 8px;
  }

  .mr-standings-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .mr-standing-chip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: #1b201e;
    border: 1.5px solid #0b0d0c;
    border-radius: 4px;
    padding: 5px 10px;
    font-size: 0.86rem;
    font-weight: 700;
  }

  .mr-standing-rank {
    color: #e59f3c;
    font-weight: 900;
  }

  .mr-standing-pts {
    color: #f4ebd9;
    font-weight: 900;
    margin-left: 4px;
  }

  .mr-standing-delta {
    color: #e59f3c;
    margin-left: 4px;
    font-weight: 900;
  }

  /* Podium */
  .mr-podium-header {
    text-align: center;
    background: #f4ebd9;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.32);
    padding: 20px 24px;
  }

  .mr-podium-title {
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.8rem);
    font-weight: 900;
    letter-spacing: 0.04em;
  }

  .mr-podium-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }

  .mr-podium-card {
    background: #111312;
    color: #f4ebd9;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
    padding: 22px 18px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    text-align: center;
  }

  .mr-podium-rank-1 {
    background: #e59f3c;
    color: #111312;
  }

  .mr-podium-medal {
    width: 52px;
    height: 52px;
    border-radius: 4px;
    background: #111312;
    color: #e59f3c;
    border: 2px solid #0b0d0c;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.25rem;
    font-weight: 900;
  }

  .mr-podium-rank-1 .mr-podium-medal {
    background: #111312;
    color: #e59f3c;
  }

  .mr-podium-name {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 1.35rem;
    font-weight: 900;
  }

  .mr-podium-score {
    font-size: 1.7rem;
    font-weight: 900;
  }

  .mr-podium-trophy {
    font-size: 0.82rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.85;
  }

  .mr-awards-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
  }

  .mr-award-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: #111312;
    color: #f4ebd9;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.3);
    padding: 10px 16px;
    font-size: 0.92rem;
  }

  .mr-podium-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
    margin-top: 6px;
  }

  /* Phone View */
  .mr-phone-root {
    padding: 12px 14px 28px;
  }

  .mr-phone-stage {
    width: 100%;
    max-width: 520px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .mr-phone-prompt {
    padding: 20px 18px;
  }

  .mr-phone-timer {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: #111312;
    color: #e59f3c;
    border: 1.5px solid #0b0d0c;
    border-radius: 4px;
    padding: 4px 10px;
    font-size: 0.82rem;
    font-weight: 800;
    margin-bottom: 10px;
  }

  .mr-phone-prompt-text {
    margin: 0;
    font-size: 1.35rem;
    line-height: 1.25;
    font-weight: 900;
    color: #111312;
  }

  .mr-phone-form {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .mr-input-label {
    font-size: 0.82rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #e59f3c;
  }

  .mr-input-help {
    margin: 0;
    font-size: 0.88rem;
    color: #b8c7be;
  }

  .mr-text-input {
    width: 100%;
    font-size: 16px;
    font-weight: 700;
    padding: 14px 14px;
    background: #f4ebd9;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    outline: none;
  }

  .mr-text-input:focus {
    box-shadow: 0 0 0 3px #e59f3c;
  }

  .mr-phone-locked,
  .mr-phone-reveal-card,
  .mr-phone-gameover {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12px;
    padding: 24px 18px;
  }

  .mr-locked-icon {
    width: 48px;
    height: 48px;
    border-radius: 4px;
    background: #e59f3c;
    border: 2px solid #0b0d0c;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .mr-locked-title {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 900;
    color: #f4ebd9;
  }

  .mr-locked-answer-box {
    width: 100%;
    background: #f4ebd9;
    color: #111312;
    border: 2px solid #0b0d0c;
    border-radius: 4px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .mr-locked-label {
    font-size: 0.72rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #14453a;
  }

  .mr-locked-value {
    font-size: 1.2rem;
    font-weight: 900;
    word-break: break-word;
  }

  .mr-locked-sub,
  .mr-waiting-note {
    margin: 0;
    font-size: 0.9rem;
    color: #b8c7be;
  }

  .mr-moo-banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    background: #e59f3c;
    color: #111312;
    border: 2px solid #111312;
    border-radius: 4px;
    box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.35);
    padding: 10px 14px;
    margin-bottom: 12px;
    font-weight: 900;
    font-size: 0.96rem;
    animation: mrMooShake 0.45s ease-in-out 2;
  }

  .mr-moo-cow {
    font-size: 1.35rem;
    line-height: 1;
  }

  .mr-moo-btn {
    margin-top: 10px;
    width: 100%;
    padding: 13px 16px;
    background: #e59f3c;
    color: #111312;
    border: 2px solid #111312;
    border-radius: 4px;
    box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.35);
    font-weight: 900;
    font-size: 0.95rem;
    letter-spacing: 0.04em;
    cursor: pointer;
    transition: transform 0.1s ease;
  }

  .mr-moo-btn:active:not(:disabled) {
    transform: translate(2px, 2px);
    box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35);
  }

  .mr-moo-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  @keyframes mrMooShake {
    0%, 100% { transform: translateX(0); }
    20% { transform: translateX(-6px) rotate(-1deg); }
    40% { transform: translateX(6px) rotate(1deg); }
    60% { transform: translateX(-4px); }
    80% { transform: translateX(4px); }
  }

  .mr-reveal-win {
    border-color: #e59f3c;
  }

  .mr-reveal-odd {
    border-color: #d64545;
  }

  .mr-phone-verdict {
    font-size: 1.1rem;
    font-weight: 900;
    color: #f4ebd9;
  }

  .mr-reveal-win .mr-phone-verdict {
    color: #e59f3c;
  }

  .mr-reveal-odd .mr-phone-verdict {
    color: #f08a86;
  }

  .mr-phone-pts-pop {
    font-size: 2rem;
    font-weight: 900;
    color: #e59f3c;
  }

  .mr-phone-medal {
    background: #e59f3c;
    color: #111312;
  }

  .mr-phone-rank-title {
    margin: 0;
    font-size: 1.6rem;
    font-weight: 900;
    color: #f4ebd9;
  }

  .mr-phone-final-score {
    font-size: 2rem;
    font-weight: 900;
    color: #e59f3c;
  }

  @media (max-width: 640px) {
    .mr-root {
      padding: 10px 12px 24px;
    }
    .mr-prompt-card {
      padding: 20px 16px;
    }
    .mr-groups-grid {
      grid-template-columns: 1fr;
    }
  }
`;
