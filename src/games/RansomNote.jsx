import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, set, push, onValue, onChildAdded, remove } from 'firebase/database';
import {
  Scissors,
  Clock,
  Check,
  Shuffle,
  Trash2,
  Undo2,
  Send,
  Crown,
  Trophy,
  RotateCcw,
  ArrowLeft,
  Volume2,
  VolumeX,
  Sparkles,
  Vote,
  ArrowRight,
  Award,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR)
 * ========================================================================== */
const UI = {
  en: {
    title: 'RANSOM NOTE',
    subtitle: 'Fridge-Magnet Comedy',
    round: 'Round',
    lobby: 'Lobby',
    backToLobby: '← Back to Lobby',
    playAgain: 'Play Again',
    building: 'Building...',
    ready: 'Ready!',
    endBuildEarly: 'End Build Early →',
    revealNow: 'Reveal Authors →',
    nextRound: 'Next Round →',
    finalPodium: 'Final Podium 🏆',
    yourNoteStrip: 'TAP MAGNETS BELOW TO BUILD YOUR NOTE',
    tapToRemove: 'Tap any placed magnet to remove it',
    undo: 'Undo',
    clear: 'Clear',
    shuffle: 'Shuffle',
    submit: 'Submit Note',
    submittedTitle: 'Note Pinned to the Fridge!',
    submittedSub: 'Look at the big screen while everyone finishes...',
    votePromptHost: 'VOTE FOR THE FUNNIEST NOTE!',
    votePromptPhone: 'Tap the funniest ransom note!',
    votesCast: 'votes cast',
    yourNote: 'YOUR NOTE',
    voteLocked: 'Vote Locked In!',
    voteLockedSub: 'Eyes on the big screen for the dramatic reveal...',
    noOtherNotes: 'No other notes to vote on this round — waiting for host!',
    noSubmissions: 'Nobody submitted a note this round!',
    revealTitle: 'THE AUTHORS REVEALED!',
    roundWinner: 'ROUND WINNER',
    ptsPerVote: '+100 / vote',
    winnerBonus: '+100 winner bonus',
    votes: 'votes',
    vote: 'vote',
    youEarned: 'You earned',
    ptsThisRound: 'pts this round!',
    yourScore: 'Your Score',
    rank: 'Rank',
    gameOver: 'GAME OVER!',
    podiumTitle: 'FINAL PODIUM',
    funniestNote: 'FUNNIEST NOTE OF THE NIGHT',
    by: 'by',
    trophyAwarded: 'Trophy pts',
    waitingHost: 'Waiting for host to start...',
    noteNum: 'Note',
    tilesLeft: 'magnets',
    autoSubmitted: 'Time up! Your draft was sent.',
  },
  fr: {
    title: 'LETTRES DÉCOUPÉES',
    subtitle: 'Comédie sur Frigo',
    round: 'Manche',
    lobby: 'Salon',
    backToLobby: '← Retour au Salon',
    playAgain: 'Rejouer',
    building: 'En cours...',
    ready: 'Prêt !',
    endBuildEarly: 'Terminer la manche →',
    revealNow: 'Révéler les auteurs →',
    nextRound: 'Manche suivante →',
    finalPodium: 'Podium final 🏆',
    yourNoteStrip: 'TOUCHE LES AIMANTS CI-DESSOUS POUR CRÉER TA NOTE',
    tapToRemove: 'Touche un aimant posé pour le retirer',
    undo: 'Annuler',
    clear: 'Effacer',
    shuffle: 'Mélanger',
    submit: 'Envoyer la note',
    submittedTitle: 'Note collée sur le frigo !',
    submittedSub: "Regarde le grand écran pendant que les autres finissent...",
    votePromptHost: 'VOTEZ POUR LA NOTE LA PLUS DRÔLE !',
    votePromptPhone: 'Touche la note la plus drôle !',
    votesCast: 'votes reçus',
    yourNote: 'TA NOTE',
    voteLocked: 'Vote enregistré !',
    voteLockedSub: 'Regarde le grand écran pour la révélation...',
    noOtherNotes: "Aucune autre note à voter cette manche — en attente de l'hôte !",
    noSubmissions: "Personne n'a envoyé de note cette manche !",
    revealTitle: 'LES AUTEURS RÉVÉLÉS !',
    roundWinner: 'GAGNANT DE LA MANCHE',
    ptsPerVote: '+100 / vote',
    winnerBonus: '+100 bonus gagnant',
    votes: 'votes',
    vote: 'vote',
    youEarned: 'Tu as gagné',
    ptsThisRound: 'pts cette manche !',
    yourScore: 'Ton Score',
    rank: 'Rang',
    gameOver: 'PARTIE TERMINÉE !',
    podiumTitle: 'PODIUM FINAL',
    funniestNote: 'NOTE LA PLUS DRÔLE DE LA SOIRÉE',
    by: 'par',
    trophyAwarded: 'Pts trophée',
    waitingHost: "En attente de l'hôte...",
    noteNum: 'Note',
    tilesLeft: 'aimants',
    autoSubmitted: 'Temps écoulé ! Ton brouillon a été envoyé.',
  },
};

/* ============================================================================
 *  75 CURATED HILARIOUS PROMPTS (BILINGUAL EN / FR)
 * ========================================================================== */
const PROMPTS = [
  { en: "Text your boss why you're 3 hours late", fr: "Écris à ton patron pourquoi tu as 3 heures de retard" },
  { en: "Leave a 1-star review for planet Earth", fr: "Laisse un avis 1 étoile pour la planète Terre" },
  { en: "Write a breakup note to your ex", fr: "Écris une lettre de rupture à ton ex" },
  { en: "What aliens say after visiting your hometown", fr: "Ce que disent les extraterrestres après avoir visité ta ville" },
  { en: "Write your brutally honest dating app bio", fr: "Écris ta bio de site de rencontre brutalement honnête" },
  { en: "A ransom demand for your neighbor's stolen toaster", fr: "Une demande de rançon pour le grille-pain volé du voisin" },
  { en: "The warning label printed on your forehead", fr: "L'étiquette d'avertissement imprimée sur ton front" },
  { en: "Apologize to your landlord for what happened in the kitchen", fr: "Excuse-toi auprès de ton proprio pour ce qui s'est passé dans la cuisine" },
  { en: "Your wedding vows written 5 minutes before the ceremony", fr: "Tes vœux de mariage écrits 5 minutes avant la cérémonie" },
  { en: "A note from your cat explaining why it knocked over the TV", fr: "Un mot de ton chat expliquant pourquoi il a renversé la télé" },
  { en: "What your search history says about you in court", fr: "Ce que ton historique de recherche dit de toi au tribunal" },
  { en: "An urgent warning sent by you from the year 2099", fr: "Un avertissement urgent envoyé par toi depuis l'an 2099" },
  { en: "Your obituary written by your worst enemy", fr: "Ta nécrologie écrite par ton pire ennemi" },
  { en: "Explain to the police why there's a raccoon in your trunk", fr: "Explique à la police pourquoi il y a un raton laveur dans ton coffre" },
  { en: "A 5-star review for a suspiciously cheap sushi restaurant", fr: "Un avis 5 étoiles pour un restaurant de sushis louchement pas cher" },
  { en: "The note left on the office fridge next to your lunch", fr: "Le mot collé sur le frigo du bureau à côté de ton repas" },
  { en: "What the dentist is really thinking while looking in your mouth", fr: "Ce que pense vraiment le dentiste en regardant dans ta bouche" },
  { en: "Write a resignation letter you throw like a smoke bomb", fr: "Écris une lettre de démission à lancer comme une bombe fumigène" },
  { en: "A fortune cookie message that ruins your whole week", fr: "Un message de biscuit chinois qui ruine toute ta semaine" },
  { en: "What your Wi-Fi router would say if it could talk", fr: "Ce que dirait ta box Wi-Fi si elle pouvait parler" },
  { en: "Your terrible excuse for missing your best friend's wedding", fr: "Ta pire excuse pour avoir raté le mariage de ton meilleur ami" },
  { en: "A review of your own cooking left by a brave guest", fr: "Un avis sur ta cuisine laissé par un invité courageux" },
  { en: "The inscription on your tombstone", fr: "L'épitaphe gravée sur ta pierre tombale" },
  { en: "A complaint email to IKEA about a haunted bookshelf", fr: "Un mail de réclamation à IKEA pour une étagère hantée" },
  { en: "What a ghost writes on your bathroom mirror", fr: "Ce qu'un fantôme écrit sur le miroir de ta salle de bain" },
  { en: "Your campaign slogan for President of the World", fr: "Ton slogan de campagne pour devenir Président du Monde" },
  { en: "A note slipped under your noisy neighbor's door at 3 AM", fr: "Un mot glissé sous la porte du voisin bruyant à 3h du matin" },
  { en: "Explain to your grandma what you do for a living", fr: "Explique à ta grand-mère ce que tu fais dans la vie" },
  { en: "The disclaimer at the start of your autobiography", fr: "L'avertissement au début de ton autobiographie" },
  { en: "What your dog texts you while you're at work", fr: "Ce que ton chien t'envoie par SMS pendant que tu travailles" },
  { en: "A suspiciously specific sign at a public swimming pool", fr: "Un panneau étrangement précis à la piscine municipale" },
  { en: "Your acceptance speech for winning 'Worst Roommate of the Year'", fr: "Ton discours pour le prix du 'Pire Colocataire de l'Année'" },
  { en: "A doctor's note excusing you from adult responsibilities", fr: "Un certificat médical te dispensant d'être adulte" },
  { en: "What the pilot accidentally says over the intercom", fr: "Ce que le pilote dit par accident au micro de l'avion" },
  { en: "A love letter to your favorite midnight snack", fr: "Une lettre d'amour à ton encas de minuit préféré" },
  { en: "The text you accidentally send to the family group chat", fr: "Le SMS que tu envoies par erreur sur le groupe familial" },
  { en: "What your Uber driver writes in their review of you", fr: "Ce que ton chauffeur Uber écrit dans son avis sur toi" },
  { en: "A Craigslist ad selling your haunted sofa", fr: "Une annonce Leboncoin pour vendre ton canapé hanté" },
  { en: "Your last words before touching the glowing red button", fr: "Tes derniers mots avant d'appuyer sur le gros bouton rouge" },
  { en: "What a medieval peasant says after tasting an energy drink", fr: "Ce qu'un paysan médiéval dit après avoir goûté une boisson énergisante" },
  { en: "A note from the Tooth Fairy explaining why she's broke", fr: "Un mot de la Petite Souris expliquant pourquoi elle est fauchée" },
  { en: "The secret rule everyone ignores at family dinners", fr: "La règle secrète que tout le monde ignore aux dîners de famille" },
  { en: "Your pitch to Shark Tank for a completely useless invention", fr: "Ton pitch pour vendre une invention totalement inutile" },
  { en: "A polite threat to whoever keeps stealing your pens", fr: "Une menace polie pour celui qui vole toujours tes stylos" },
  { en: "What your houseplant would scream if it had lungs", fr: "Ce que ta plante verte crierait si elle avait des poumons" },
  { en: "An honest welcome sign for your hometown", fr: "Un panneau de bienvenue honnête à l'entrée de ta ville" },
  { en: "Your alibi for the Great Lasagna Incident of 2024", fr: "Ton alibi pour le Grand Incident des Lasagnes de 2024" },
  { en: "A letter to Santa explaining why you deserve a second chance", fr: "Une lettre au Père Noël expliquant pourquoi tu mérites une seconde chance" },
  { en: "What the AI overlords will put in our cage instructions", fr: "Ce que les robots écriront sur le mode d'emploi de notre cage" },
  { en: "A passive-aggressive Airbnb review from your host", fr: "Un avis Airbnb passif-agressif laissé par ton hôte" },
  { en: "The text you send after waking up in a different country", fr: "Le SMS que tu envoies en te réveillant dans un autre pays" },
  { en: "What your gym membership card says when you finally visit", fr: "Ce que dit ta carte de salle de sport quand tu viens enfin" },
  { en: "A warning posted outside the office microwave", fr: "Un avis affiché sur le micro-ondes du bureau" },
  { en: "Your cover letter for becoming a professional supervillain", fr: "Ta lettre de motivation pour devenir super-vilain professionnel" },
  { en: "What the barista writes on your cup when they hate you", fr: "Ce que le barista écrit sur ton gobelet quand il te déteste" },
  { en: "An apology letter to your past self", fr: "Une lettre d'excuses à ton toi du passé" },
  { en: "The real reason dinosaurs went extinct", fr: "La vraie raison de l'extinction des dinosaures" },
  { en: "A message in a bottle thrown from a cruise ship buffet", fr: "Une bouteille à la mer lancée depuis le buffet d'une croisière" },
  { en: "What your phone battery says at 1%", fr: "Ce que dit la batterie de ton téléphone à 1%" },
  { en: "Your Yelp review of the afterlife", fr: "Ton avis Google sur l'au-delà" },
  { en: "A note left on a car you slightly scratched in the parking lot", fr: "Un mot laissé sur une voiture que tu as rayée sur le parking" },
  { en: "What the monster under your bed complains about", fr: "Ce dont se plaint le monstre sous ton lit" },
  { en: "Your official excuse for not answering texts for 3 months", fr: "Ton excuse officielle pour ne pas avoir répondu pendant 3 mois" },
  { en: "A secret confession whispered to a pigeon", fr: "Une confession secrète chuchotée à un pigeon" },
  { en: "The worst motivational poster to hang in a hospital", fr: "Le pire poster de motivation à accrocher dans un hôpital" },
  { en: "What your bank account texts you at 2 AM on Saturday", fr: "Ce que ton compte bancaire t'envoie à 2h du matin le samedi" },
  { en: "A note from the raccoon who now owns your garage", fr: "Un mot du raton laveur qui possède désormais ton garage" },
  { en: "Your review of being an adult (out of 5 stars)", fr: "Ta critique de la vie d'adulte (sur 5 étoiles)" },
  { en: "What your reflection says when you walk away", fr: "Ce que dit ton reflet quand tu quittes le miroir" },
  { en: "A prophecy found on the back of a grocery receipt", fr: "Une prophétie trouvée au dos d'un ticket de caisse" },
  { en: "Your emergency instructions if you get abducted by clowns", fr: "Tes instructions d'urgence si tu te fais enlever par des clowns" },
  { en: "What the microwave is whispering while spinning your soup", fr: "Ce que murmure le micro-ondes en faisant tourner ta soupe" },
  { en: "A brutally honest thank-you card for a terrible gift", fr: "Une carte de remerciement trop honnête pour un cadeau nul" },
  { en: "The headline of tomorrow's newspaper starring you", fr: "La une du journal de demain avec toi en vedette" },
  { en: "A warning to future archeologists digging up your bedroom", fr: "Un avertissement aux futurs archéologues fouillant ta chambre" },
];

/* ============================================================================
 *  300+ WORD MAGNET POOL PER LANGUAGE (BALANCED BY CATEGORY FOR HILARITY!)
 * ========================================================================== */
const WORD_POOL = {
  en: {
    connectors: [
      'I', 'you', 'my', 'your', 'our', 'the', 'a', 'this', 'that', 'is', 'am',
      'are', 'was', 'were', 'will', 'never', 'always', 'please', 'sorry', 'stop',
      'don’t', 'can’t', 'because', 'with', 'without', 'inside', 'under', 'for',
      'to', 'from', 'and', 'but', 'or', 'only', 'very', 'too', 'now', 'tonight',
      'forever', 'again', 'maybe', 'help', 'bring', 'give', 'take', 'keep',
      'nobody', 'everyone', 'warning:', 'dear', 'sincerely,', 'oops', 'seriously',
      'zero', 'three', '100%', 'no', 'yes',
    ],
    verbs: [
      'ate', 'stole', 'licked', 'exploded', 'married', 'ghosted', 'summoned',
      'microwaved', 'abducted', 'hypnotized', 'screamed', 'bit', 'yeeted',
      'betrayed', 'sniffed', 'cursed', 'worshipped', 'destroyed', 'buried',
      'adopted', 'kissed', 'punched', 'haunted', 'juggled', 'deep-fried',
      'teleported', 'divorced', 'sued', 'twerked', 'vanished', 'slapped',
      'kidnapped', 'bribed', 'spilled', 'flushed', 'bites', 'smells', 'hates',
      'loves', 'fears', 'needs', 'wants', 'ruined', 'broke', 'hid', 'sold',
      'bought', 'swallowed', 'escaped', 'banned', 'fired', 'hired', 'texted',
      'blocked', 'melted', 'froze', 'scratched', 'stared', 'whispered',
      'confessed', 'exploded', 'danced', 'cried', 'regrets', 'demands',
    ],
    nouns: [
      'boss', 'grandma', 'raccoon', 'lasagna', 'Wi-Fi', 'pants', 'accountant',
      'pigeon', 'exorcist', 'bidet', 'cheese', 'cult', 'lawyer', 'hamster',
      'volcano', 'soup', 'toaster', 'dentist', 'ghost', 'clown', 'taxman',
      'squirrel', 'toilet', 'burrito', 'alien', 'mayor', 'neighbor', 'cat',
      'dog', 'pizza', 'fridge', 'sofa', 'brain', 'soul', 'butt', 'foot',
      'mustache', 'underwear', 'passport', 'money', 'rent', 'karma', 'crime',
      'nap', 'coffee', 'tequila', 'pickles', 'mayonnaise', 'goblin', 'wizard',
      'vampire', 'zombie', 'ninja', 'pirate', 'robot', 'baby', 'ex', 'crush',
      'therapist', 'landlord', 'barista', 'police', 'FBI', 'IKEA', 'Earth',
      'heaven', 'hell', 'microwave', 'bathroom', 'basement', 'garage', 'car',
      'boat', 'horse', 'goose', 'frog', 'shark', 'spider', 'worm', 'cactus',
      'banana', 'bacon', 'garlic', 'butter', 'glitter', 'duct tape', 'chainsaw',
      'kazoo', 'karaoke', 'funeral', 'wedding', 'divorce', 'secret', 'alibi',
      'disaster', 'miracle', 'nonsense', 'chaos',
    ],
    adjectives: [
      'moist', 'feral', 'haunted', 'illegal', 'spicy', 'cursed', 'naked',
      'suspicious', 'crispy', 'majestic', 'radioactive', 'soggy', 'angry',
      'tiny', 'giant', 'filthy', 'sacred', 'cheap', 'sticky', 'wet', 'sweaty',
      'drunk', 'unhinged', 'chaotic', 'forbidden', 'magical', 'expired',
      'screaming', 'crying', 'invisible', 'naked', 'glorious', 'terrible',
      'delicious', 'horrible', 'awkward', 'weird', 'evil', 'holy', 'juicy',
      'chunky', 'toxic', 'broke', 'rich', 'old', 'ancient', 'fresh', 'raw',
      'burned', 'frozen', 'loud', 'silent', 'secret', 'naked', 'bold',
      'desperate', 'dramatic', 'fancy', 'gross', 'cute', 'ugly', 'shady',
      'wild', 'polite', 'violent',
    ],
    punctuation: [
      '!', '?', '...', '!!!', 'P.S.', 'R.I.P.', 'SOS', 'LOL', 'NO REFUNDS',
      'CALL 911', '💀', '🔥', '👀', '🚩', '🧀', '💩', '🚨', '1/5 ⭐',
      'SEND HELP', 'DO NOT OPEN', 'FREE', 'URGENT', 'XOXO', 'TM', 'BYE',
    ],
  },
  fr: {
    connectors: [
      'je', 'tu', 'mon', 'ton', 'notre', 'le', 'la', 'les', 'un', 'une', 'ce',
      'cette', 'est', 'suis', 'sont', 'était', 'sera', 'jamais', 'toujours',
      'svp', 'pardon', 'stop', 'ne', 'pas', 'parce que', 'avec', 'sans', 'dans',
      'sous', 'pour', 'de', 'du', 'et', 'mais', 'ou', 'seulement', 'très',
      'trop', 'maintenant', 'ce soir', 'encore', 'peut-être', 'au secours',
      'apporte', 'donne', 'prends', 'garde', 'personne', 'tout le monde',
      'attention :', 'cher', 'cordialement,', 'oups', 'zéro', 'trois', '100%',
      'non', 'oui',
    ],
    verbs: [
      'a mangé', 'a volé', 'a léché', 'a explosé', 'a épousé', 'a ghosté',
      'a invoqué', 'a passé au micro-ondes', 'a enlevé', 'a hypnotisé',
      'a crié', 'a mordu', 'a balancé', 'a trahi', 'a reniflé', 'a maudit',
      'a détruit', 'a enterré', 'a adopté', 'a embrassé', 'a frappé',
      'a hanté', 'a jonglé', 'a frit', 'a téléporté', 'a divorcé', 'a poursuivi',
      'a disparu', 'a giflé', 'a soudoyé', 'a renversé', 'mord', 'pue',
      'déteste', 'adore', 'craint', 'veut', 'a ruiné', 'a cassé', 'a caché',
      'a vendu', 'a acheté', 'a avalé', 'a fui', 'a banni', 'a viré',
      'a bloqué', 'a fondu', 'a gelé', 'a rayé', 'a murmuré', 'avoue',
      'a dansé', 'a pleuré', 'regrette', 'exige', 'cherche', 'brûle',
      'ronfle', 'vomit', 'explose', 'menace', 'jure', 'refuse', 'ment',
    ],
    nouns: [
      'patron', 'mamie', 'raton laveur', 'lasagnes', 'Wi-Fi', 'pantalon',
      'comptable', 'pigeon', 'exorciste', 'bidet', 'fromage', 'secte', 'avocat',
      'hamster', 'volcan', 'soupe', 'grille-pain', 'dentiste', 'fantôme',
      'clown', 'impôts', 'écureuil', 'toilettes', 'kebab', 'extraterrestre',
      'maire', 'voisin', 'chat', 'chien', 'pizza', 'frigo', 'canapé', 'cerveau',
      'âme', 'fesses', 'pied', 'moustache', 'slip', 'passeport', 'argent',
      'loyer', 'karma', 'crime', 'sieste', 'café', 'tequila', 'cornichons',
      'mayonnaise', 'gobelin', 'sorcier', 'vampire', 'zombie', 'ninja',
      'pirate', 'robot', 'bébé', 'ex', 'crush', 'psy', 'proprio', 'police',
      'IKEA', 'Terre', 'paradis', 'enfer', 'micro-ondes', 'cave', 'garage',
      'voiture', 'cheval', 'oie', 'grenouille', 'requin', 'araignée', 'cactus',
      'banane', 'bacon', 'ail', 'beurre', 'paillettes', 'scotch', 'tronçonneuse',
      'karaoké', 'enterrement', 'mariage', 'divorce', 'secret', 'alibi',
      'désastre', 'miracle', 'chaos', 'baguette', 'croissant', 'camembert',
      'chaussette', 'facture', 'poubelle',
    ],
    adjectives: [
      'moite', 'sauvage', 'hanté', 'illégal', 'épicé', 'maudit', 'tout nu',
      'louche', 'croustillant', 'majestueux', 'radioactif', 'détrempé',
      'furieux', 'minuscule', 'géant', 'crade', 'sacré', 'radin', 'collant',
      'mouillé', 'bourré', 'cinglé', 'chaotique', 'interdit', 'magique',
      'périmé', 'hurlant', 'invisible', 'glorieux', 'horrible', 'délicieux',
      'gênant', 'bizarre', 'maléfique', 'juteux', 'toxique', 'fauché', 'riche',
      'vieux', 'frais', 'cru', 'brûlé', 'gelé', 'bruyant', 'secret', 'audacieux',
      'désespéré', 'dramatique', 'chic', 'dégueu', 'mignon', 'moche', 'louche',
      'poli', 'violent', 'suspect', 'gras', 'triste', 'bizarre', 'absurde',
      'puissant', 'fragile', 'explosif', 'légendaire', 'douteux',
    ],
    punctuation: [
      '!', '?', '...', '!!!', 'P.S.', 'R.I.P.', 'SOS', 'MDR', 'PAS REMBOURSÉ',
      'APPELEZ LE 17', '💀', '🔥', '👀', '🚩', '🧀', '💩', '🚨', '1/5 ⭐',
      'À L’AIDE', 'NE PAS OUVRIR', 'GRATUIT', 'URGENT', 'BISOUS', 'SALUT', 'STOP',
    ],
  },
};

/* ============================================================================
 *  MAGAZINE / FRIDGE-MAGNET VISUAL STYLES (12 distinct cut-out looks)
 * ========================================================================== */
const MAGNET_STYLES = [
  { bg: '#fffbeb', fg: '#18181b', border: '#d4d4d8', font: "'Georgia', serif", weight: 700, transform: 'none' },
  { bg: '#fde047', fg: '#09090b', border: '#ca8a04', font: "'Impact', 'Arial Black', sans-serif", weight: 900, transform: 'uppercase' },
  { bg: '#18181b', fg: '#fafafa', border: '#52525b', font: "'Courier New', monospace", weight: 700, transform: 'none' },
  { bg: '#ff4d6d', fg: '#ffffff', border: '#be123c', font: "'Outfit', sans-serif", weight: 800, transform: 'uppercase' },
  { bg: '#e0f2fe', fg: '#0c4a6e', border: '#7dd3fc', font: "'Trebuchet MS', sans-serif", weight: 800, transform: 'none' },
  { bg: '#f4f4f5', fg: '#18181b', border: '#a1a1aa', font: "'Times New Roman', serif", weight: 700, transform: 'none' },
  { bg: '#bef264', fg: '#1a2e05', border: '#65a30d', font: "'Outfit', sans-serif", weight: 800, transform: 'lowercase' },
  { bg: '#c084fc', fg: '#1e1b4b', border: '#7e22ce', font: "'Georgia', serif", weight: 900, transform: 'uppercase' },
  { bg: '#fed7aa', fg: '#7c2d12', border: '#fb923c', font: "'Courier New', monospace", weight: 800, transform: 'none' },
  { bg: '#ffffff', fg: '#dc2626', border: '#fca5a5', font: "'Impact', 'Arial Black', sans-serif", weight: 900, transform: 'uppercase' },
  { bg: '#0f172a', fg: '#38bdf8', border: '#0284c7', font: "'Outfit', sans-serif", weight: 800, transform: 'uppercase' },
  { bg: '#fef08a', fg: '#713f12', border: '#eab308', font: "'Georgia', serif", weight: 700, transform: 'italic' },
];

/* ============================================================================
 *  SUBTLE WEB AUDIO SFX ENGINE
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

  const tone = (freq, dur, type = 'triangle', gainVal = 0.08, delay = 0) => {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };

  return {
    clack: () => {
      tone(520, 0.055, 'triangle', 0.09, 0);
      tone(880, 0.04, 'sine', 0.05, 0.015);
    },
    pop: () => {
      tone(340, 0.06, 'sine', 0.07, 0);
      tone(220, 0.05, 'triangle', 0.05, 0.02);
    },
    shuffle: () => {
      tone(380, 0.04, 'triangle', 0.05, 0);
      tone(490, 0.04, 'triangle', 0.05, 0.045);
      tone(620, 0.05, 'triangle', 0.05, 0.09);
    },
    submit: () => {
      tone(523.25, 0.12, 'triangle', 0.09, 0);
      tone(659.25, 0.12, 'triangle', 0.09, 0.08);
      tone(783.99, 0.2, 'sine', 0.1, 0.16);
    },
    tick: () => {
      tone(840, 0.035, 'sine', 0.05, 0);
    },
    vote: () => {
      tone(587.33, 0.09, 'sine', 0.08, 0);
      tone(880, 0.14, 'triangle', 0.08, 0.07);
    },
    reveal: () => {
      tone(440, 0.14, 'triangle', 0.08, 0);
      tone(554.37, 0.14, 'triangle', 0.08, 0.09);
      tone(659.25, 0.16, 'triangle', 0.09, 0.18);
      tone(880, 0.3, 'sine', 0.1, 0.27);
    },
    fanfare: () => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.11));
    },
  };
}

/* ============================================================================
 *  HELPERS
 * ========================================================================== */
function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickUnique(arr, count) {
  return shuffleArr(arr).slice(0, count);
}

function dealHandForPlayer(langKey, playerIdx, roundNum) {
  const pool = WORD_POOL[langKey] || WORD_POOL.en;
  // Balanced 26-tile hand: 7 connectors, 6 verbs, 7 nouns, 4 adjectives, 2 punctuation
  const words = shuffleArr([
    ...pickUnique(pool.connectors, 7),
    ...pickUnique(pool.verbs, 6),
    ...pickUnique(pool.nouns, 7),
    ...pickUnique(pool.adjectives, 4),
    ...pickUnique(pool.punctuation, 2),
  ]);

  return words.map((text, idx) => ({
    id: `r${roundNum}_p${playerIdx}_t${idx}`,
    text,
    styleIdx: Math.floor(Math.random() * MAGNET_STYLES.length),
    rot: Number(((Math.random() * 6) - 3).toFixed(1)), // -3deg to +3deg
  }));
}

function createInitialGameState(players, settings, langKey) {
  const totalRounds = Number(settings?.rounds) || 5;
  const buildSeconds = Number(settings?.buildSeconds) || 60;
  const promptOrder = shuffleArr(PROMPTS.map((_, i) => i)).slice(0, totalRounds);
  const gameId = `rn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const scores = {};
  const hands = {};
  (players || []).forEach((p, idx) => {
    scores[p.id] = 0;
    hands[p.id] = dealHandForPlayer(langKey, idx, 1);
  });

  return {
    gameId,
    phase: 'BUILD',
    round: 1,
    totalRounds,
    buildSeconds,
    phaseEndsAt: Date.now() + buildSeconds * 1000,
    promptOrder,
    promptIdx: promptOrder[0] ?? 0,
    hands,
    submissions: {},
    voteOrder: [],
    votes: {},
    roundResults: null,
    scores,
    bestNote: null, // { promptIdx, playerId, playerName, playerColor, tiles, votes, round }
    updatedAt: Date.now(),
  };
}

/* ============================================================================
 *  MAGNET TILE COMPONENT
 * ========================================================================== */
function MagnetTile({ tile, onClick, disabled, size = 'md', used = false }) {
  const st = MAGNET_STYLES[tile.styleIdx % MAGNET_STYLES.length] || MAGNET_STYLES[0];
  const isItalic = st.transform === 'italic';
  const textTransform = isItalic ? 'none' : st.transform;

  const style = {
    backgroundColor: st.bg,
    color: st.fg,
    borderColor: st.border,
    fontFamily: st.font,
    fontWeight: st.weight,
    fontStyle: isItalic ? 'italic' : 'normal',
    textTransform,
    transform: `rotate(${tile.rot || 0}deg)`,
  };

  if (onClick) {
    return (
      <button
        type="button"
        className={`rn-magnet rn-magnet-${size} ${used ? 'rn-magnet-used' : ''}`}
        style={style}
        onClick={onClick}
        disabled={disabled || used}
      >
        {tile.text}
      </button>
    );
  }

  return (
    <span className={`rn-magnet rn-magnet-${size}`} style={style}>
      {tile.text}
    </span>
  );
}

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function RansomNote({
  role,
  roomCode,
  players = [],
  me,
  settings = { rounds: 5, buildSeconds: 60 },
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
}) {
  const langKey = lang === 'fr' ? 'fr' : 'en';
  const L = UI[langKey];
  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const statePath = `lobbies/${cleanRoom}/gameState_ransomnote`;
  const inboxPath = `lobbies/${cleanRoom}/gameInbox_ransomnote`;

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Player-local draft state
  const [draftIds, setDraftIds] = useState([]);
  const [trayOrder, setTrayOrder] = useState([]);
  const [localSubmittedRound, setLocalSubmittedRound] = useState(null);
  const [localVotedRound, setLocalVotedRound] = useState(null);
  const [autoSentNotice, setAutoSentNotice] = useState(false);

  const sfxRef = useRef(null);
  const stateRef = useRef(null);
  const playersRef = useRef(players);
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const transitionedRoundRef = useRef(null);
  const lastTickSecRef = useRef(null);
  const lastPhaseRef = useRef(null);
  const autoSubmittedKeyRef = useRef(null);

  stateRef.current = gameState;
  playersRef.current = players;

  const playSfx = useCallback(
    (name) => {
      if (muted) return;
      if (!sfxRef.current) sfxRef.current = createSfx();
      sfxRef.current[name]?.();
    },
    [muted]
  );

  // 1-second smooth timer ticker
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  // Push state helper (host only)
  const writeState = useCallback(
    async (next) => {
      if (!cleanRoom) return;
      await set(ref(db, statePath), sanitizeForRtdb({ ...next, updatedAt: Date.now() })).catch(() => {});
    },
    [cleanRoom, statePath]
  );

  // Send player action to inbox
  const sendAction = useCallback(
    async (payload) => {
      if (!cleanRoom) return;
      await push(ref(db, inboxPath), sanitizeForRtdb({ ...payload, ts: Date.now() })).catch(() => {});
    },
    [cleanRoom, inboxPath]
  );

  // Subscribe to RTDB gameState (both host and player)
  useEffect(() => {
    if (!cleanRoom) return;
    const r = ref(db, statePath);
    const unsub = onValue(r, (snap) => {
      const val = snap.val();
      if (val) setGameState(val);
    });
    return () => unsub();
  }, [cleanRoom, statePath]);

  // Host: initialize game on mount if not initialized (or if starting fresh)
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    let cancelled = false;
    const init = async () => {
      await set(ref(db, inboxPath), null).catch(() => {});
      if (cancelled) return;
      const initial = createInitialGameState(playersRef.current, settings, langKey);
      currentGameIdRef.current = initial.gameId;
      transitionedRoundRef.current = null;
      await writeState(initial);
    };
    init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  // Host: transition BUILD -> VOTE
  const transitionToVote = useCallback(
    async (st) => {
      if (!st || st.phase !== 'BUILD') return;
      const roundKey = `${st.gameId}_r${st.round}`;
      if (transitionedRoundRef.current === roundKey) return;
      transitionedRoundRef.current = roundKey;
      const subs = st.submissions || {};
      const submittedIds = Object.keys(subs).filter((pid) => subs[pid]?.tiles?.length > 0);
      const voteOrder = shuffleArr(submittedIds);

      if (voteOrder.length === 0) {
        // Nobody submitted anything -> jump straight to REVEAL
        await writeState({
          ...st,
          phase: 'REVEAL',
          voteOrder: [],
          votes: {},
          roundResults: {
            voteCounts: {},
            votersByTarget: {},
            winners: [],
            pointsEarned: {},
          },
        });
        return;
      }

      await writeState({
        ...st,
        phase: 'VOTE',
        voteOrder,
        votes: {},
        phaseEndsAt: null,
      });
    },
    [writeState]
  );

  // Host: transition VOTE -> REVEAL
  const transitionToReveal = useCallback(
    async (st) => {
      if (!st || st.phase !== 'VOTE') return;
      const subs = st.submissions || {};
      const votes = st.votes || {};
      const voteOrder = st.voteOrder || [];

      const voteCounts = {};
      const votersByTarget = {};
      voteOrder.forEach((pid) => {
        voteCounts[pid] = 0;
        votersByTarget[pid] = [];
      });

      Object.entries(votes).forEach(([voterId, targetId]) => {
        if (targetId && targetId !== voterId && voteCounts[targetId] !== undefined) {
          voteCounts[targetId] += 1;
          votersByTarget[targetId].push(voterId);
        }
      });

      const maxVotes = Math.max(0, ...Object.values(voteCounts));
      const winners = maxVotes > 0 ? Object.keys(voteCounts).filter((pid) => voteCounts[pid] === maxVotes) : [];

      const pointsEarned = {};
      const nextScores = { ...(st.scores || {}) };
      (playersRef.current || []).forEach((p) => {
        if (nextScores[p.id] === undefined) nextScores[p.id] = 0;
      });

      voteOrder.forEach((pid) => {
        const vCount = voteCounts[pid] || 0;
        const isWin = winners.includes(pid);
        const pts = vCount * 100 + (isWin ? 100 : 0);
        pointsEarned[pid] = pts;
        nextScores[pid] = (nextScores[pid] || 0) + pts;
      });

      // Track funniest winning note of the whole game
      let nextBest = st.bestNote || null;
      voteOrder.forEach((pid) => {
        const vCount = voteCounts[pid] || 0;
        if (!nextBest || vCount > (nextBest.votes || 0)) {
          const pObj = (playersRef.current || []).find((x) => x.id === pid);
          if (subs[pid]?.tiles?.length) {
            nextBest = {
              promptIdx: st.promptIdx,
              playerId: pid,
              playerName: pObj?.name || subs[pid]?.playerName || 'Player',
              playerColor: pObj?.color || '#ff4d6d',
              tiles: subs[pid].tiles,
              votes: vCount,
              round: st.round,
            };
          }
        }
      });

      await writeState({
        ...st,
        phase: 'REVEAL',
        scores: nextScores,
        bestNote: nextBest,
        roundResults: {
          voteCounts,
          votersByTarget,
          winners,
          pointsEarned,
        },
      });
    },
    [writeState]
  );

  // Host: listen to action inbox
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, async (snap) => {
      const action = snap.val();
      remove(snap.ref).catch(() => {});
      const st = stateRef.current;
      if (!action || !st || action.gameId !== st.gameId) return;

      if (action.type === 'SUBMIT_NOTE' && st.phase === 'BUILD' && action.round === st.round) {
        if (!action.playerId || !Array.isArray(action.tiles) || action.tiles.length === 0) return;
        const nextSubs = {
          ...(st.submissions || {}),
          [action.playerId]: {
            playerId: action.playerId,
            playerName: action.playerName || 'Player',
            tiles: action.tiles,
            submittedAt: Date.now(),
          },
        };
        const updated = { ...st, submissions: nextSubs };
        stateRef.current = updated;

        const activePlayerIds = (playersRef.current || []).map((p) => p.id);
        const allSubmitted =
          activePlayerIds.length > 0 && activePlayerIds.every((pid) => nextSubs[pid]?.tiles?.length > 0);

        if (allSubmitted) {
          await transitionToVote(updated);
        } else {
          await writeState(updated);
        }
      }

      if (action.type === 'CAST_VOTE' && st.phase === 'VOTE' && action.round === st.round) {
        if (!action.playerId || !action.targetId || action.playerId === action.targetId) return;
        const nextVotes = {
          ...(st.votes || {}),
          [action.playerId]: action.targetId,
        };
        const updated = { ...st, votes: nextVotes };
        stateRef.current = updated;

        // Eligible voters: players who have at least 1 other player's note in voteOrder
        const voteOrder = st.voteOrder || [];
        const eligibleVoters = (playersRef.current || []).filter((p) =>
          voteOrder.some((tid) => tid !== p.id)
        );
        const allVoted =
          eligibleVoters.length > 0 && eligibleVoters.every((p) => Boolean(nextVotes[p.id]));

        if (allVoted) {
          await transitionToReveal(updated);
        } else {
          await writeState(updated);
        }
      }
    });
    return () => unsub();
  }, [role, cleanRoom, inboxPath, transitionToVote, transitionToReveal, writeState]);

  // Host: auto-advance when BUILD timer reaches 0
  const timeLeftSec = useMemo(() => {
    if (!gameState?.phaseEndsAt || gameState.phase !== 'BUILD') return 0;
    return Math.max(0, Math.ceil((gameState.phaseEndsAt - nowMs) / 1000));
  }, [gameState?.phaseEndsAt, gameState?.phase, nowMs]);

  useEffect(() => {
    if (role !== 'host' || !gameState || gameState.phase !== 'BUILD') return;
    if (timeLeftSec <= 10 && timeLeftSec > 0 && lastTickSecRef.current !== timeLeftSec) {
      lastTickSecRef.current = timeLeftSec;
      playSfx('tick');
    }
    if (timeLeftSec === 0 && gameState.phaseEndsAt && nowMs >= gameState.phaseEndsAt + 1200) {
      // +1200ms grace period so players' auto-submitted drafts arrive first!
      transitionToVote(gameState);
    }
  }, [role, gameState, timeLeftSec, nowMs, playSfx, transitionToVote]);

  // Phase transition SFX (host)
  useEffect(() => {
    if (!gameState?.phase) return;
    if (lastPhaseRef.current && lastPhaseRef.current !== gameState.phase) {
      if (role === 'host') {
        if (gameState.phase === 'REVEAL') playSfx('reveal');
        if (gameState.phase === 'GAME_OVER') playSfx('fanfare');
      }
    }
    lastPhaseRef.current = gameState.phase;
  }, [gameState?.phase, role, playSfx]);

  // Host: award trophy points ONCE on GAME_OVER
  useEffect(() => {
    if (role !== 'host' || !gameState || gameState.phase !== 'GAME_OVER') return;
    if (!gameState.gameId || gameState.gameId !== currentGameIdRef.current) return;
    if (awardedGameIdRef.current === gameState.gameId) return;
    awardedGameIdRef.current = gameState.gameId;

    const standings = (players || [])
      .map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        score: gameState.scores?.[p.id] || 0,
      }))
      .sort((a, b) => b.score - a.score);

    const awards = [3, 2, 1];
    const entries = standings.slice(0, 3).map((p, idx) => ({
      name: p.name,
      color: p.color,
      points: awards[idx],
      win: idx === 0,
    }));

    if (entries.length > 0 && typeof onAwardPoints === 'function') {
      onAwardPoints(entries);
    }
  }, [role, gameState, players, onAwardPoints]);

  // Player: memoize fallback hand per (gameId, round, me.id) so late-joiners don't regenerate on every snapshot
  const fallbackHand = useMemo(() => {
    if (role !== 'player' || !me?.id || !gameState?.gameId) return [];
    return dealHandForPlayer(langKey, 99, gameState?.round || 1);
  }, [role, me?.id, gameState?.gameId, gameState?.round, langKey]);

  const myHand = useMemo(() => {
    if (role !== 'player' || !me?.id || !gameState) return [];
    const hand = gameState.hands?.[me.id];
    if (Array.isArray(hand)) return hand;
    return fallbackHand;
  }, [role, me?.id, gameState, fallbackHand]);

  useEffect(() => {
    if (role !== 'player' || !gameState) return;
    setDraftIds([]);
    setTrayOrder(myHand.map((t) => t.id));
    setAutoSentNotice(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState?.gameId, gameState?.round]);

  // Player: auto-submit current draft if timer hits 0 and they placed >= 1 tile
  useEffect(() => {
    if (role !== 'player' || !me?.id || !gameState || gameState.phase !== 'BUILD') return;
    const key = `${gameState.gameId}_r${gameState.round}`;
    const alreadySubmitted =
      Boolean(gameState.submissions?.[me.id]) || localSubmittedRound === key;
    if (alreadySubmitted || autoSubmittedKeyRef.current === key) return;

    if (timeLeftSec === 0 && draftIds.length > 0) {
      autoSubmittedKeyRef.current = key;
      const byId = Object.fromEntries(myHand.map((t) => [t.id, t]));
      const tiles = draftIds.map((id) => byId[id]).filter(Boolean);
      if (tiles.length > 0) {
        setLocalSubmittedRound(key);
        setAutoSentNotice(true);
        sendAction({
          type: 'SUBMIT_NOTE',
          gameId: gameState.gameId,
          round: gameState.round,
          playerId: me.id,
          playerName: me.name,
          tiles,
        });
      }
    }
  }, [role, me, gameState, timeLeftSec, draftIds, myHand, localSubmittedRound, sendAction]);

  // Host actions: Next Round / Game Over / Play Again
  const handleNextRound = async () => {
    if (!gameState) return;
    if (gameState.round >= gameState.totalRounds) {
      await writeState({
        ...gameState,
        phase: 'GAME_OVER',
      });
      return;
    }

    const nextRound = gameState.round + 1;
    const nextPromptIdx = gameState.promptOrder?.[nextRound - 1] ?? ((gameState.promptIdx + 1) % PROMPTS.length);
    const hands = {};
    (players || []).forEach((p, idx) => {
      hands[p.id] = dealHandForPlayer(langKey, idx, nextRound);
    });

    await writeState({
      ...gameState,
      phase: 'BUILD',
      round: nextRound,
      promptIdx: nextPromptIdx,
      phaseEndsAt: Date.now() + (gameState.buildSeconds || 60) * 1000,
      hands,
      submissions: {},
      voteOrder: [],
      votes: {},
      roundResults: null,
    });
  };

  const handlePlayAgain = async () => {
    await set(ref(db, inboxPath), null).catch(() => {});
    awardedGameIdRef.current = null;
    transitionedRoundRef.current = null;
    const fresh = createInitialGameState(players, settings, langKey);
    currentGameIdRef.current = fresh.gameId;
    await writeState(fresh);
  };

  // Player actions: build note & vote
  const handleAddTile = (tileId) => {
    if (draftIds.includes(tileId)) return;
    playSfx('clack');
    setDraftIds((prev) => [...prev, tileId]);
  };

  const handleRemoveTile = (tileId) => {
    playSfx('pop');
    setDraftIds((prev) => prev.filter((id) => id !== tileId));
  };

  const handleUndo = () => {
    if (!draftIds.length) return;
    playSfx('pop');
    setDraftIds((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (!draftIds.length) return;
    playSfx('pop');
    setDraftIds([]);
  };

  const handleShuffleTray = () => {
    playSfx('shuffle');
    setTrayOrder((prev) => shuffleArr(prev));
  };

  const handleSubmitNote = async () => {
    if (!gameState || !me?.id || draftIds.length === 0) return;
    const byId = Object.fromEntries(myHand.map((t) => [t.id, t]));
    const tiles = draftIds.map((id) => byId[id]).filter(Boolean);
    if (!tiles.length) return;

    playSfx('submit');
    setLocalSubmittedRound(`${gameState.gameId}_r${gameState.round}`);
    await sendAction({
      type: 'SUBMIT_NOTE',
      gameId: gameState.gameId,
      round: gameState.round,
      playerId: me.id,
      playerName: me.name,
      tiles,
    });
  };

  const handleCastVote = async (targetId) => {
    if (!gameState || !me?.id || targetId === me.id) return;
    playSfx('vote');
    setLocalVotedRound(`${gameState.gameId}_r${gameState.round}`);
    await sendAction({
      type: 'CAST_VOTE',
      gameId: gameState.gameId,
      round: gameState.round,
      playerId: me.id,
      targetId,
    });
  };

  // Derived data
  const promptObj = PROMPTS[gameState?.promptIdx ?? 0] || PROMPTS[0];
  const promptText = promptObj[langKey] || promptObj.en;

  const standings = useMemo(() => {
    return (players || [])
      .map((p) => ({
        ...p,
        score: gameState?.scores?.[p.id] || 0,
      }))
      .sort((a, b) => b.score - a.score);
  }, [players, gameState?.scores]);

  const playerMap = useMemo(() => {
    const m = {};
    (players || []).forEach((p) => {
      m[p.id] = p;
    });
    return m;
  }, [players]);

  /* ==========================================================================
   *  LOADING STATE
   * ======================================================================== */
  if (!gameState) {
    return (
      <div className="rn-root rn-center">
        <style>{STYLES}</style>
        <div className="rn-loading-card">
          <Scissors size={38} className="rn-spin-slow" />
          <h2>{L.title}</h2>
          <p>{L.waitingHost}</p>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  HOST (PROJECTOR) VIEW
   * ======================================================================== */
  if (role === 'host') {
    const subs = gameState.submissions || {};
    const voteOrder = gameState.voteOrder || [];
    const votes = gameState.votes || {};
    const results = gameState.roundResults || {};

    return (
      <div className="rn-root rn-host">
        <style>{STYLES}</style>

        {/* Top Bar */}
        <header className="rn-topbar">
          <div className="rn-topbar-left">
            <button type="button" className="rn-btn-ghost" onClick={onReturnToLobby}>
              <ArrowLeft size={16} /> {L.lobby}
            </button>
            <div className="rn-brand">
              <Scissors size={18} />
              <span>{L.title}</span>
            </div>
          </div>

          <div className="rn-topbar-center">
            {gameState.phase !== 'GAME_OVER' && (
              <span className="rn-pill rn-pill-round">
                {L.round} {gameState.round} / {gameState.totalRounds}
              </span>
            )}
            {gameState.phase === 'BUILD' && (
              <span className={`rn-pill rn-pill-timer ${timeLeftSec <= 10 ? 'urgent' : ''}`}>
                <Clock size={16} /> {timeLeftSec}s
              </span>
            )}
          </div>

          <div className="rn-topbar-right">
            <button
              type="button"
              className="rn-btn-icon"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </header>

        {/* PHASE 1: BUILD */}
        {gameState.phase === 'BUILD' && (
          <main className="rn-host-main">
            <div className="rn-prompt-board">
              <div className="rn-tape rn-tape-left" />
              <div className="rn-tape rn-tape-right" />
              <div className="rn-prompt-kicker">
                <Sparkles size={15} /> {L.subtitle}
              </div>
              <h1 className="rn-prompt-text">“{promptText}”</h1>
            </div>

            <div className="rn-status-grid">
              {players.map((p) => {
                const isDone = Boolean(subs[p.id]?.tiles?.length);
                return (
                  <div key={p.id} className={`rn-player-chip ${isDone ? 'ready' : ''}`}>
                    <span className="rn-dot" style={{ backgroundColor: p.color || '#ff4d6d' }} />
                    <span className="rn-chip-name">{p.name}</span>
                    <span className="rn-chip-state">
                      {isDone ? (
                        <>
                          <Check size={15} /> {L.ready}
                        </>
                      ) : (
                        L.building
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rn-host-actions">
              <button
                type="button"
                className="rn-btn-primary"
                onClick={() => transitionToVote(gameState)}
              >
                {L.endBuildEarly}
              </button>
            </div>
          </main>
        )}

        {/* PHASE 2: VOTE */}
        {gameState.phase === 'VOTE' && (
          <main className="rn-host-main">
            <div className="rn-phase-banner">
              <div className="rn-phase-badge">
                <Vote size={16} /> {L.votePromptHost}
              </div>
              <h2 className="rn-prompt-small">“{promptText}”</h2>
              <div className="rn-vote-progress">
                {Object.keys(votes).length} / {players.length} {L.votesCast}
              </div>
            </div>

            <div className="rn-notes-grid">
              {voteOrder.map((pid, idx) => {
                const note = subs[pid];
                if (!note?.tiles?.length) return null;
                return (
                  <div key={pid} className="rn-note-card">
                    <div className="rn-tape rn-tape-top" />
                    <div className="rn-note-label">
                      {L.noteNum} #{idx + 1}
                    </div>
                    <div className="rn-note-tiles">
                      {note.tiles.map((tile) => (
                        <MagnetTile key={tile.id} tile={tile} size="lg" />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rn-host-actions">
              <button
                type="button"
                className="rn-btn-primary"
                onClick={() => transitionToReveal(gameState)}
              >
                {L.revealNow}
              </button>
            </div>
          </main>
        )}

        {/* PHASE 3: REVEAL */}
        {gameState.phase === 'REVEAL' && (
          <main className="rn-host-main">
            <div className="rn-phase-banner">
              <div className="rn-phase-badge reveal">
                <Crown size={16} /> {L.revealTitle}
              </div>
              <h2 className="rn-prompt-small">“{promptText}”</h2>
            </div>

            {voteOrder.length === 0 ? (
              <div className="rn-empty-box">{L.noSubmissions}</div>
            ) : (
              <div className="rn-notes-grid">
                {voteOrder.map((pid) => {
                  const note = subs[pid];
                  if (!note?.tiles?.length) return null;
                  const author = playerMap[pid] || { name: note.playerName || 'Player', color: '#ff4d6d' };
                  const vCount = results.voteCounts?.[pid] || 0;
                  const voters = results.votersByTarget?.[pid] || [];
                  const isWinner = (results.winners || []).includes(pid);
                  const pts = results.pointsEarned?.[pid] || 0;

                  return (
                    <div key={pid} className={`rn-note-card ${isWinner ? 'rn-note-winner' : ''}`}>
                      {isWinner && (
                        <div className="rn-winner-ribbon">
                          <Crown size={14} /> {L.roundWinner}
                        </div>
                      )}
                      <div className="rn-note-tiles">
                        {note.tiles.map((tile) => (
                          <MagnetTile key={tile.id} tile={tile} size="lg" />
                        ))}
                      </div>

                      <div className="rn-reveal-footer">
                        <div className="rn-author-pill">
                          <span className="rn-dot" style={{ backgroundColor: author.color }} />
                          <strong>{author.name}</strong>
                        </div>
                        <div className="rn-pts-pill">
                          +{pts} pts
                          <span className="rn-vote-sub">
                            ({vCount} {vCount === 1 ? L.vote : L.votes})
                          </span>
                        </div>
                      </div>

                      {voters.length > 0 && (
                        <div className="rn-voters-row">
                          {voters.map((vid) => {
                            const vp = playerMap[vid];
                            return (
                              <span key={vid} className="rn-voter-tag">
                                <span
                                  className="rn-dot-sm"
                                  style={{ backgroundColor: vp?.color || '#94a3b8' }}
                                />
                                {vp?.name || 'Player'}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Compact Scoreboard Strip */}
            <div className="rn-score-strip">
              {standings.map((p, idx) => (
                <div key={p.id} className="rn-score-item">
                  <span className="rn-rank-num">#{idx + 1}</span>
                  <span className="rn-dot" style={{ backgroundColor: p.color }} />
                  <span className="rn-score-name">{p.name}</span>
                  <strong className="rn-score-val">{p.score}</strong>
                </div>
              ))}
            </div>

            <div className="rn-host-actions">
              <button type="button" className="rn-btn-primary rn-btn-lg" onClick={handleNextRound}>
                {gameState.round >= gameState.totalRounds ? L.finalPodium : L.nextRound}
              </button>
            </div>
          </main>
        )}

        {/* PHASE 4: GAME OVER */}
        {gameState.phase === 'GAME_OVER' && (
          <main className="rn-host-main rn-gameover">
            <div className="rn-gameover-header">
              <Trophy size={42} className="rn-trophy-icon" />
              <h1>{L.podiumTitle}</h1>
            </div>

            <div className="rn-podium">
              {standings.slice(0, 3).map((p, idx) => {
                const trophyPts = [3, 2, 1][idx];
                const placeClass = idx === 0 ? 'first' : idx === 1 ? 'second' : 'third';
                return (
                  <div key={p.id} className={`rn-podium-slot ${placeClass}`}>
                    <div className="rn-podium-medal">{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</div>
                    <div className="rn-podium-avatar" style={{ backgroundColor: p.color }}>
                      {(p.name || '?')[0].toUpperCase()}
                    </div>
                    <div className="rn-podium-name">{p.name}</div>
                    <div className="rn-podium-score">{p.score} pts</div>
                    <div className="rn-podium-trophy">
                      +{trophyPts} 🏆 {L.trophyAwarded}
                    </div>
                  </div>
                );
              })}
            </div>

            {standings.length > 3 && (
              <div className="rn-score-strip">
                {standings.slice(3).map((p, idx) => (
                  <div key={p.id} className="rn-score-item">
                    <span className="rn-rank-num">#{idx + 4}</span>
                    <span className="rn-dot" style={{ backgroundColor: p.color }} />
                    <span className="rn-score-name">{p.name}</span>
                    <strong className="rn-score-val">{p.score} pts</strong>
                  </div>
                ))}
              </div>
            )}

            {gameState.bestNote?.tiles?.length > 0 && (
              <div className="rn-best-note-box">
                <div className="rn-best-kicker">
                  <Award size={16} /> {L.funniestNote}
                </div>
                <div className="rn-best-prompt">
                  “{(PROMPTS[gameState.bestNote.promptIdx] || PROMPTS[0])[langKey]}”
                </div>
                <div className="rn-note-tiles rn-center-tiles">
                  {gameState.bestNote.tiles.map((tile) => (
                    <MagnetTile key={tile.id} tile={tile} size="lg" />
                  ))}
                </div>
                <div className="rn-best-author">
                  {L.by}{' '}
                  <span
                    className="rn-dot"
                    style={{ backgroundColor: gameState.bestNote.playerColor || '#ff4d6d' }}
                  />
                  <strong>{gameState.bestNote.playerName}</strong> ({gameState.bestNote.votes}{' '}
                  {gameState.bestNote.votes === 1 ? L.vote : L.votes})
                </div>
              </div>
            )}

            <div className="rn-host-actions rn-gameover-actions">
              <button type="button" className="rn-btn-primary rn-btn-lg" onClick={handlePlayAgain}>
                <RotateCcw size={18} /> {L.playAgain}
              </button>
              <button type="button" className="rn-btn-secondary rn-btn-lg" onClick={onReturnToLobby}>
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
  const roundKey = `${gameState.gameId}_r${gameState.round}`;
  const hasSubmitted =
    Boolean(gameState.submissions?.[me?.id]?.tiles?.length) || localSubmittedRound === roundKey;
  const hasVoted = Boolean(gameState.votes?.[me?.id]) || localVotedRound === roundKey;
  const mySubmittedTiles = gameState.submissions?.[me?.id]?.tiles || [];

  const handById = Object.fromEntries(myHand.map((t) => [t.id, t]));
  const orderedTray = (trayOrder.length ? trayOrder : myHand.map((t) => t.id))
    .map((id) => handById[id])
    .filter(Boolean);
  const placedTiles = draftIds.map((id) => handById[id]).filter(Boolean);

  const myRank = standings.findIndex((p) => p.id === me?.id) + 1;
  const myScore = gameState.scores?.[me?.id] || 0;

  return (
    <div className="rn-root rn-phone">
      <style>{STYLES}</style>

      {/* Compact Sticky Header */}
      <header className="rn-phone-header">
        <div className="rn-phone-meta">
          <span className="rn-brand-sm">
            <Scissors size={14} /> {L.round} {gameState.round}/{gameState.totalRounds}
          </span>
          {gameState.phase === 'BUILD' && (
            <span className={`rn-pill-sm ${timeLeftSec <= 10 ? 'urgent' : ''}`}>
              <Clock size={13} /> {timeLeftSec}s
            </span>
          )}
          <button
            type="button"
            className="rn-btn-icon-sm"
            onClick={() => setMuted((m) => !m)}
            aria-label="Toggle sound"
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
        {gameState.phase !== 'GAME_OVER' && (
          <div className="rn-phone-prompt">“{promptText}”</div>
        )}
      </header>

      {/* PHONE: BUILD PHASE */}
      {gameState.phase === 'BUILD' && (
        <main className="rn-phone-main">
          {hasSubmitted ? (
            <div className="rn-phone-wait">
              <div className="rn-check-circle">
                <Check size={34} />
              </div>
              <h2>{L.submittedTitle}</h2>
              <p>{autoSentNotice ? L.autoSubmitted : L.submittedSub}</p>
              <div className="rn-note-card rn-note-card-sm">
                <div className="rn-note-tiles">
                  {(mySubmittedTiles.length ? mySubmittedTiles : placedTiles).map((tile) => (
                    <MagnetTile key={tile.id} tile={tile} size="md" />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Workspace Strip */}
              <section className="rn-workspace">
                <div className="rn-workspace-label">
                  {placedTiles.length === 0 ? L.yourNoteStrip : L.tapToRemove}
                </div>
                <div className="rn-workspace-tiles">
                  {placedTiles.map((tile) => (
                    <MagnetTile
                      key={tile.id}
                      tile={tile}
                      size="md"
                      onClick={() => handleRemoveTile(tile.id)}
                    />
                  ))}
                </div>
              </section>

              {/* Controls */}
              <div className="rn-controls-row">
                <button
                  type="button"
                  className="rn-ctrl-btn"
                  onClick={handleUndo}
                  disabled={!draftIds.length}
                >
                  <Undo2 size={16} /> {L.undo}
                </button>
                <button
                  type="button"
                  className="rn-ctrl-btn"
                  onClick={handleClear}
                  disabled={!draftIds.length}
                >
                  <Trash2 size={16} /> {L.clear}
                </button>
                <button type="button" className="rn-ctrl-btn" onClick={handleShuffleTray}>
                  <Shuffle size={16} /> {L.shuffle}
                </button>
                <button
                  type="button"
                  className="rn-submit-btn"
                  onClick={handleSubmitNote}
                  disabled={!draftIds.length}
                >
                  <Send size={16} /> {L.submit}
                </button>
              </div>

              {/* 26-Tile Magnet Tray */}
              <section className="rn-tray">
                <div className="rn-tray-grid">
                  {orderedTray.map((tile) => (
                    <MagnetTile
                      key={tile.id}
                      tile={tile}
                      size="sm"
                      used={draftIds.includes(tile.id)}
                      onClick={() => handleAddTile(tile.id)}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      )}

      {/* PHONE: VOTE PHASE */}
      {gameState.phase === 'VOTE' && (
        <main className="rn-phone-main">
          {hasVoted ? (
            <div className="rn-phone-wait">
              <div className="rn-check-circle">
                <Vote size={32} />
              </div>
              <h2>{L.voteLocked}</h2>
              <p>{L.voteLockedSub}</p>
            </div>
          ) : (
            <div className="rn-vote-list">
              <div className="rn-vote-instruction">{L.votePromptPhone}</div>
              {(gameState.voteOrder || []).filter((pid) => pid !== me?.id).length === 0 ? (
                <div className="rn-empty-box">{L.noOtherNotes}</div>
              ) : (
                (gameState.voteOrder || []).map((pid, idx) => {
                  const note = gameState.submissions?.[pid];
                  if (!note?.tiles?.length) return null;
                  const isMine = pid === me?.id;
                  return (
                    <button
                      key={pid}
                      type="button"
                      className={`rn-vote-option ${isMine ? 'mine' : ''}`}
                      disabled={isMine}
                      onClick={() => handleCastVote(pid)}
                    >
                      <div className="rn-vote-option-head">
                        <span>
                          {L.noteNum} #{idx + 1}
                        </span>
                        {isMine ? (
                          <span className="rn-mine-badge">{L.yourNote}</span>
                        ) : (
                          <ArrowRight size={16} />
                        )}
                      </div>
                      <div className="rn-note-tiles">
                        {note.tiles.map((tile) => (
                          <MagnetTile key={tile.id} tile={tile} size="sm" />
                        ))}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </main>
      )}

      {/* PHONE: REVEAL PHASE */}
      {gameState.phase === 'REVEAL' && (
        <main className="rn-phone-main rn-phone-wait">
          <div className="rn-reveal-phone-card">
            {(gameState.roundResults?.winners || []).includes(me?.id) && (
              <div className="rn-winner-badge-lg">
                <Crown size={18} /> {L.roundWinner}
              </div>
            )}
            <div className="rn-earned-label">{L.youEarned}</div>
            <div className="rn-earned-pts">
              +{gameState.roundResults?.pointsEarned?.[me?.id] || 0}
            </div>
            <div className="rn-earned-sub">{L.ptsThisRound}</div>

            <div className="rn-phone-stats">
              <div>
                <span>{L.yourScore}</span>
                <strong>{myScore}</strong>
              </div>
              <div>
                <span>{L.rank}</span>
                <strong>#{myRank || '-'}</strong>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* PHONE: GAME OVER PHASE */}
      {gameState.phase === 'GAME_OVER' && (
        <main className="rn-phone-main rn-phone-wait">
          <Trophy size={44} className="rn-trophy-icon" />
          <h1 className="rn-phone-over-title">{L.gameOver}</h1>
          <div className="rn-reveal-phone-card">
            <div className="rn-phone-stats">
              <div>
                <span>{L.rank}</span>
                <strong>
                  {myRank === 1 ? '🥇 #1' : myRank === 2 ? '🥈 #2' : myRank === 3 ? '🥉 #3' : `#${myRank}`}
                </strong>
              </div>
              <div>
                <span>{L.yourScore}</span>
                <strong>{myScore} pts</strong>
              </div>
            </div>
          </div>

          {gameState.bestNote?.tiles?.length > 0 && (
            <div className="rn-best-note-box rn-best-note-sm">
              <div className="rn-best-kicker">
                <Award size={14} /> {L.funniestNote}
              </div>
              <div className="rn-note-tiles rn-center-tiles">
                {gameState.bestNote.tiles.map((tile) => (
                  <MagnetTile key={tile.id} tile={tile} size="sm" />
                ))}
              </div>
              <div className="rn-best-author">
                {L.by} <strong>{gameState.bestNote.playerName}</strong>
              </div>
            </div>
          )}

          <p>{L.waitingHost}</p>
        </main>
      )}
    </div>
  );
}

/* ============================================================================
 *  SELF-CONTAINED STYLES (.rn- SCOPED)
 * ========================================================================== */
const STYLES = `
.rn-root {
  min-height: 100%;
  color: #f8fafc;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
  background:
    radial-gradient(circle at 15% 10%, rgba(255, 77, 109, 0.16) 0%, transparent 45%),
    radial-gradient(circle at 85% 85%, rgba(56, 189, 248, 0.14) 0%, transparent 48%),
    #080b16;
}
.rn-center {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.rn-loading-card {
  text-align: center;
  padding: 36px 40px;
  border-radius: 22px;
  background: rgba(20, 26, 48, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.rn-spin-slow {
  color: #fde047;
  margin-bottom: 10px;
  animation: rn-wiggle 2.2s ease-in-out infinite;
}
@keyframes rn-wiggle {
  0%, 100% { transform: rotate(-10deg); }
  50% { transform: rotate(10deg); }
}

/* Topbar (Host) */
.rn-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 28px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(11, 15, 30, 0.72);
  backdrop-filter: blur(12px);
}
.rn-topbar-left, .rn-topbar-center, .rn-topbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.rn-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #fde047;
  font-size: 1.05rem;
}
.rn-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.92rem;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.rn-pill-timer {
  background: rgba(56, 189, 248, 0.15);
  border-color: rgba(56, 189, 248, 0.4);
  color: #7dd3fc;
}
.rn-pill-timer.urgent, .rn-pill-sm.urgent {
  background: rgba(239, 68, 68, 0.25);
  border-color: #ef4444;
  color: #fecaca;
  animation: rn-pulse 0.8s ease-in-out infinite;
}
@keyframes rn-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.07); }
}

.rn-btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
  font-weight: 700;
  font-size: 0.88rem;
}
.rn-btn-ghost:hover { background: rgba(255, 255, 255, 0.12); }
.rn-btn-icon, .rn-btn-icon-sm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #e2e8f0;
  width: 38px;
  height: 38px;
}
.rn-btn-icon-sm { width: 30px; height: 30px; }

.rn-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 24px;
  border-radius: 14px;
  border: none;
  background: linear-gradient(135deg, #ff4d6d, #f97316);
  color: #fff;
  font-weight: 800;
  font-size: 1rem;
  box-shadow: 0 8px 24px rgba(255, 77, 109, 0.35);
  transition: transform 0.15s ease;
}
.rn-btn-primary:hover { transform: translateY(-2px); }
.rn-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 22px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #f8fafc;
  font-weight: 700;
  font-size: 0.96rem;
}
.rn-btn-lg { padding: 14px 28px; font-size: 1.06rem; }

/* Host Main */
.rn-host-main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 24px 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
}
.rn-prompt-board {
  position: relative;
  width: 100%;
  max-width: 860px;
  padding: 42px 36px;
  border-radius: 24px;
  background: linear-gradient(180deg, #1b2342, #131932);
  border: 2px solid rgba(253, 224, 71, 0.35);
  box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45);
  text-align: center;
}
.rn-tape {
  position: absolute;
  width: 78px;
  height: 22px;
  background: rgba(254, 240, 138, 0.42);
  border: 1px solid rgba(254, 240, 138, 0.3);
  backdrop-filter: blur(2px);
}
.rn-tape-left { top: -10px; left: 26px; transform: rotate(-12deg); }
.rn-tape-right { top: -10px; right: 26px; transform: rotate(11deg); }
.rn-tape-top { top: -10px; left: 50%; transform: translateX(-50%) rotate(-2deg); width: 64px; height: 18px; }

.rn-prompt-kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.84rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #fde047;
  margin-bottom: 12px;
}
.rn-prompt-text {
  margin: 0;
  font-size: clamp(1.7rem, 3.6vw, 2.8rem);
  line-height: 1.2;
  font-weight: 900;
  color: #ffffff;
}

.rn-status-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  width: 100%;
  max-width: 900px;
}
.rn-player-chip {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-weight: 700;
  transition: all 0.2s ease;
}
.rn-player-chip.ready {
  background: rgba(34, 197, 94, 0.16);
  border-color: rgba(74, 222, 128, 0.55);
  transform: scale(1.03);
}
.rn-dot {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  flex-shrink: 0;
}
.rn-dot-sm {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 999px;
}
.rn-chip-state {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 0.84rem;
  color: #94a3b8;
}
.rn-player-chip.ready .rn-chip-state { color: #86efac; }

/* Phase Banners & Notes Grid */
.rn-phase-banner {
  text-align: center;
  max-width: 860px;
}
.rn-phase-badge {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(253, 224, 71, 0.16);
  border: 1px solid rgba(253, 224, 71, 0.4);
  color: #fde047;
  font-weight: 800;
  font-size: 0.85rem;
  letter-spacing: 0.06em;
  margin-bottom: 10px;
}
.rn-phase-badge.reveal {
  background: rgba(255, 77, 109, 0.2);
  border-color: rgba(255, 77, 109, 0.5);
  color: #fda4af;
}
.rn-prompt-small {
  margin: 0 0 8px;
  font-size: clamp(1.25rem, 2.4vw, 1.85rem);
  font-weight: 800;
}
.rn-vote-progress {
  font-size: 0.95rem;
  color: #94a3b8;
  font-weight: 600;
}

.rn-notes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
  gap: 20px;
  width: 100%;
}
.rn-note-card {
  position: relative;
  padding: 24px 20px 20px;
  border-radius: 20px;
  background: linear-gradient(160deg, #1b223d, #12172c);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.rn-note-card-sm {
  width: 100%;
  margin-top: 12px;
  padding: 16px;
}
.rn-note-winner {
  border-color: #fde047;
  box-shadow: 0 0 0 2px rgba(253, 224, 71, 0.25), 0 18px 42px rgba(253, 224, 71, 0.16);
}
.rn-winner-ribbon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  padding: 4px 10px;
  border-radius: 999px;
  background: #fde047;
  color: #09090b;
  font-weight: 900;
  font-size: 0.74rem;
  letter-spacing: 0.05em;
}
.rn-note-label {
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #94a3b8;
}
.rn-note-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 7px;
  align-items: center;
}
.rn-center-tiles { justify-content: center; }

/* Cut-Out Magazine / Fridge Magnet Tile */
.rn-magnet {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 2px solid;
  border-radius: 4px;
  box-shadow: 2px 3px 0 rgba(0, 0, 0, 0.55);
  line-height: 1.1;
  user-select: none;
  transition: transform 0.12s ease, opacity 0.12s ease;
}
button.rn-magnet:active:not(:disabled) {
  transform: scale(0.93) !important;
}
.rn-magnet-sm {
  padding: 7px 10px;
  font-size: 0.9rem;
}
.rn-magnet-md {
  padding: 8px 12px;
  font-size: 1rem;
}
.rn-magnet-lg {
  padding: 9px 14px;
  font-size: 1.15rem;
}
.rn-magnet-used {
  opacity: 0.22;
  box-shadow: none;
  cursor: default;
}

/* Reveal Footer */
.rn-reveal-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px dashed rgba(255, 255, 255, 0.14);
}
.rn-author-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
}
.rn-pts-pill {
  font-weight: 900;
  color: #fde047;
  font-size: 1rem;
}
.rn-vote-sub {
  margin-left: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #94a3b8;
}
.rn-voters-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.rn-voter-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  font-size: 0.78rem;
  color: #cbd5e1;
}

/* Score Strip */
.rn-score-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  width: 100%;
}
.rn-score-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.rn-rank-num { font-weight: 800; color: #94a3b8; font-size: 0.85rem; }
.rn-score-val { color: #fde047; }

/* Game Over Podium */
.rn-gameover-header {
  text-align: center;
}
.rn-gameover-header h1 {
  margin: 8px 0 0;
  font-size: 2.2rem;
  font-weight: 900;
  letter-spacing: 0.04em;
}
.rn-trophy-icon { color: #fde047; }
.rn-podium {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: flex-end;
  gap: 18px;
  width: 100%;
}
.rn-podium-slot {
  width: 210px;
  padding: 22px 16px;
  border-radius: 20px;
  background: rgba(20, 26, 48, 0.9);
  border: 1.5px solid rgba(255, 255, 255, 0.14);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.rn-podium-slot.first {
  border-color: #fde047;
  background: linear-gradient(180deg, rgba(253, 224, 71, 0.16), rgba(20, 26, 48, 0.95));
  transform: translateY(-10px);
}
.rn-podium-medal { font-size: 2rem; }
.rn-podium-avatar {
  width: 52px;
  height: 52px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 900;
  font-size: 1.4rem;
  color: #fff;
}
.rn-podium-name { font-weight: 800; font-size: 1.15rem; }
.rn-podium-score { font-weight: 900; color: #fde047; font-size: 1.1rem; }
.rn-podium-trophy {
  font-size: 0.8rem;
  font-weight: 700;
  color: #86efac;
  background: rgba(34, 197, 94, 0.14);
  padding: 4px 10px;
  border-radius: 999px;
}

.rn-best-note-box {
  width: 100%;
  max-width: 760px;
  padding: 24px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.05);
  border: 1.5px dashed rgba(253, 224, 71, 0.45);
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.rn-best-note-sm { padding: 16px; margin: 12px 0; }
.rn-best-kicker {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 0.82rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #fde047;
}
.rn-best-prompt { font-size: 1rem; color: #cbd5e1; font-style: italic; }
.rn-best-author {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 0.92rem;
  color: #cbd5e1;
}
.rn-gameover-actions { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; }
.rn-empty-box {
  padding: 28px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
  text-align: center;
}

/* ============================================================================
 *  PHONE VIEW STYLES
 * ========================================================================== */
.rn-phone {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}
.rn-phone-header {
  position: sticky;
  top: 0;
  z-index: 20;
  padding: 12px 14px;
  background: rgba(11, 15, 30, 0.94);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}
.rn-phone-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.rn-brand-sm {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 0.82rem;
  color: #fde047;
  letter-spacing: 0.04em;
}
.rn-pill-sm {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.84rem;
  background: rgba(56, 189, 248, 0.18);
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #7dd3fc;
}
.rn-phone-prompt {
  font-weight: 800;
  font-size: 1.02rem;
  line-height: 1.25;
  color: #ffffff;
}
.rn-phone-main {
  flex: 1;
  padding: 12px 14px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 560px;
  width: 100%;
  margin: 0 auto;
}

.rn-workspace {
  min-height: 118px;
  padding: 12px;
  border-radius: 16px;
  background: linear-gradient(180deg, #1a223e, #12172b);
  border: 2px dashed rgba(253, 224, 71, 0.4);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rn-workspace-label {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #94a3b8;
  text-transform: uppercase;
}
.rn-workspace-tiles {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 6px;
  align-items: center;
}

.rn-controls-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.rn-ctrl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 10px 8px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.07);
  color: #e2e8f0;
  font-weight: 700;
  font-size: 0.8rem;
  min-width: 0;
}
.rn-ctrl-btn:disabled { opacity: 0.35; cursor: not-allowed; }
.rn-submit-btn {
  grid-column: 1 / -1;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 12px;
  border: none;
  background: linear-gradient(135deg, #22c55e, #10b981);
  color: #052e16;
  font-weight: 900;
  font-size: 0.92rem;
}
.rn-submit-btn:disabled { opacity: 0.35; cursor: not-allowed; }

.rn-tray {
  flex: 1;
  padding: 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
}
.rn-tray-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 9px 7px;
  justify-content: center;
}

.rn-phone-wait {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  padding: 20px 8px;
}
.rn-phone-wait h2 { margin: 4px 0 0; font-size: 1.35rem; }
.rn-phone-wait p { margin: 0; color: #94a3b8; font-size: 0.94rem; }
.rn-check-circle {
  width: 66px;
  height: 66px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.18);
  border: 2px solid #4ade80;
  color: #86efac;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Phone Voting */
.rn-vote-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.rn-vote-instruction {
  text-align: center;
  font-weight: 800;
  color: #fde047;
  font-size: 0.96rem;
}
.rn-vote-option {
  width: 100%;
  text-align: left;
  padding: 14px;
  border-radius: 16px;
  border: 1.5px solid rgba(255, 255, 255, 0.15);
  background: rgba(20, 26, 48, 0.92);
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform 0.12s ease, border-color 0.12s ease;
}
.rn-vote-option:active:not(:disabled) {
  transform: scale(0.98);
  border-color: #fde047;
}
.rn-vote-option.mine {
  opacity: 0.52;
  cursor: not-allowed;
  border-style: dashed;
}
.rn-vote-option-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 800;
  font-size: 0.82rem;
  color: #94a3b8;
  text-transform: uppercase;
}
.rn-mine-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 77, 109, 0.25);
  color: #fda4af;
  font-size: 0.72rem;
}

/* Phone Reveal & Game Over */
.rn-reveal-phone-card {
  width: 100%;
  padding: 24px 18px;
  border-radius: 20px;
  background: rgba(20, 26, 48, 0.92);
  border: 1.5px solid rgba(255, 255, 255, 0.12);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.rn-winner-badge-lg {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  background: #fde047;
  color: #09090b;
  font-weight: 900;
  font-size: 0.84rem;
  margin-bottom: 8px;
}
.rn-earned-label { font-size: 0.9rem; color: #94a3b8; font-weight: 700; }
.rn-earned-pts { font-size: 3rem; font-weight: 900; color: #fde047; line-height: 1; }
.rn-earned-sub { font-size: 0.92rem; color: #cbd5e1; margin-bottom: 12px; }
.rn-phone-stats {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.rn-phone-stats > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.rn-phone-stats span { font-size: 0.78rem; color: #94a3b8; }
.rn-phone-stats strong { font-size: 1.25rem; color: #ffffff; }
.rn-phone-over-title { margin: 6px 0; font-size: 1.7rem; font-weight: 900; }
`;
