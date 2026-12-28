import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Scale,
  Gavel,
  Eye,
  EyeOff,
  Lock,
  Check,
  Crown,
  Trophy,
  Clock,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowLeft,
  Sparkles,
  Users,
  ShieldAlert,
  Search,
  Award,
  Send,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR, BRITISH ENGLISH)
 * ========================================================================== */
const UI = {
  en: {
    title: 'TWO-FACED JUDGE',
    round: 'Round',
    judge: 'Judge',
    youAreJudge: 'YOU ARE THE JUDGE',
    topSecretBias: 'TOP SECRET SCORING BIAS',
    secretWarning: 'Keep this secret! Pick the answer that best fits this rule.',
    hideSecret: 'Hide',
    showSecret: 'Peek',
    waitingForPlayers: 'Waiting for players to join the room...',
    waitingForHost: 'Waiting for host...',
    answersIn: 'Answers In',
    guessesIn: 'Guesses In',
    closeSubmissions: 'Close Submissions',
    newPrompt: 'New Prompt',
    needOneAnswer: 'Waiting for at least 1 answer...',
    yourAnswerLabel: 'Write your answer below',
    submitAnswer: 'Submit Answer',
    submitting: 'Sending...',
    answerLockedTitle: 'Answer Submitted!',
    answerLockedSub: 'Eyes on the big screen while everyone else finishes...',
    judgeWaitingAnswers: 'Players are writing their answers...',
    judgeWaitingSub: 'Watch the big screen and get ready to judge secretly.',
    judgingHeader: 'TIME TO JUDGE!',
    judgingBigSub: '{name} is picking the #1 winning answer using their secret bias...',
    hostOverrideHint: 'Host can also click a card below to crown the winner.',
    judgePickTitle: 'TAP YOUR #1 WINNER',
    judgePickSub: 'Follow your secret bias below. Players will try to guess your rule next!',
    crownWinner: 'Crown #1 Winner',
    confirmPickHint: 'Tap an answer card to select it, then tap Crown #1 Winner.',
    otherJudgingTitle: 'THE JUDGE IS DECIDING!',
    otherJudgingSub: '{name} is picking a winner right now. Study the answers on the big screen and try to spot their hidden bias!',
    winningAnswerBadge: "JUDGE'S #1 WINNER",
    otherAnswersLabel: 'Other Submissions',
    biasGuessHeader: 'EXPOSE THE BIAS!',
    biasGuessBigSub: 'Why did {name} pick that answer? Lock in your guess on your phone!',
    revealResults: 'Reveal Results',
    guessPromptTitle: 'WHAT WAS THE SECRET BIAS?',
    guessPromptSub: 'Look at the winning answer above. Which secret rule was {name} following?',
    guessLockedTitle: 'Guess Locked In!',
    guessLockedSub: 'Eyes on the big screen for the dramatic reveal...',
    judgeGuessWaitTitle: 'PLAYERS ARE EXPOSING YOU!',
    judgeGuessWaitSub: 'If at least 1 player guesses your bias, you earn +100 pts!',
    revealHeader: 'THE VERDICT IS IN!',
    winningAuthorLabel: 'Winning Answer By',
    secretBiasWas: 'THE SECRET BIAS WAS',
    guessedRight: 'Guessed the Bias (+150 pts)',
    nobodyGuessed: 'Nobody spotted the bias!',
    judgeBonusEarned: '{name} earned +100 pts (Fairly Biased Judge!)',
    judgeBonusMissed: '{name} earned +0 pts (Too sneaky! Nobody guessed it)',
    nextRound: 'Next Round',
    finalPodium: 'Final Podium',
    liveStandings: 'Live Standings',
    youEarned: 'You earned',
    ptsThisRound: 'pts this round',
    youWonAnswer: 'Your answer won! (+200 pts)',
    youGuessedBias: 'You exposed the bias! (+150 pts)',
    youMissedBias: 'You missed the secret bias.',
    youJudgeEarned: 'Players spotted your bias! (+100 pts)',
    youJudgeMissed: 'Nobody guessed your bias (+0 pts).',
    gameOver: 'COURT ADJOURNED!',
    podiumTitle: 'FINAL PODIUM',
    playAgain: 'Play Again',
    backToLobby: 'Back to Lobby',
    yourRank: 'Final Rank',
    yourScore: 'Total Score',
    sharpestDetective: 'Sharpest Detective',
    crowdFavourite: 'Most Winning Answers',
    winsCount: 'wins',
    hitsCount: 'biases exposed',
    submitted: 'In',
    writing: 'Writing...',
    guessed: 'Locked',
    thinking: 'Thinking...',
    timeUp: 'Time is up!',
    timerOff: 'No Timer',
    charCount: '{count}/140',
    anonymous: 'Anonymous',
  },
  fr: {
    title: 'JUGE DOUBLE-FACE',
    round: 'Manche',
    judge: 'Juge',
    youAreJudge: 'TU ES LE JUGE',
    topSecretBias: 'CRITÈRE SECRET DU JUGE',
    secretWarning: 'Garde ça secret ! Choisis la réponse qui correspond le mieux à cette règle.',
    hideSecret: 'Cacher',
    showSecret: 'Voir',
    waitingForPlayers: 'En attente de joueurs dans le salon...',
    waitingForHost: "En attente de l'hôte...",
    answersIn: 'Réponses reçues',
    guessesIn: 'Votes reçus',
    closeSubmissions: 'Clore les réponses',
    newPrompt: 'Nouvelle question',
    needOneAnswer: 'En attente d’au moins 1 réponse...',
    yourAnswerLabel: 'Écris ta réponse ci-dessous',
    submitAnswer: 'Envoyer la réponse',
    submitting: 'Envoi...',
    answerLockedTitle: 'Réponse envoyée !',
    answerLockedSub: 'Regarde le grand écran pendant que les autres finissent...',
    judgeWaitingAnswers: 'Les joueurs écrivent leurs réponses...',
    judgeWaitingSub: 'Regarde le grand écran et prépare-toi à juger en secret.',
    judgingHeader: 'L’HEURE DU VERDICT !',
    judgingBigSub: '{name} choisit sa réponse #1 selon son critère secret...',
    hostOverrideHint: "L'hôte peut aussi cliquer sur une carte pour désigner le gagnant.",
    judgePickTitle: 'CHOISIS TA RÉPONSE #1',
    judgePickSub: 'Suis ton critère secret ci-dessous. Les autres devront deviner ta règle !',
    crownWinner: 'Couronner le #1',
    confirmPickHint: 'Touche une carte pour la sélectionner, puis touche Couronner le #1.',
    otherJudgingTitle: 'LE JUGE DÉLIBÈRE !',
    otherJudgingSub: '{name} choisit son gagnant. Observe les réponses sur le grand écran pour repérer son critère caché !',
    winningAnswerBadge: 'GAGNANT #1 DU JUGE',
    otherAnswersLabel: 'Autres réponses',
    biasGuessHeader: 'DÉMASQUEZ LE CRITÈRE !',
    biasGuessBigSub: 'Pourquoi {name} a choisi cette réponse ? Vote sur ton téléphone !',
    revealResults: 'Révéler le verdict',
    guessPromptTitle: 'QUEL ÉTAIT LE CRITÈRE SECRET ?',
    guessPromptSub: 'Regarde la réponse gagnante. Quelle règle secrète {name} a suivi ?',
    guessLockedTitle: 'Vote verrouillé !',
    guessLockedSub: 'Regarde le grand écran pour la révélation...',
    judgeGuessWaitTitle: 'LES JOUEURS TE DÉMASQUENT !',
    judgeGuessWaitSub: 'Si au moins 1 joueur devine ton critère, tu gagnes +100 pts !',
    revealHeader: 'LE VERDICT EST TOMBÉ !',
    winningAuthorLabel: 'Réponse gagnante de',
    secretBiasWas: 'LE CRITÈRE SECRET ÉTAIT',
    guessedRight: 'Ont trouvé le critère (+150 pts)',
    nobodyGuessed: 'Personne n’a trouvé le critère !',
    judgeBonusEarned: '{name} gagne +100 pts (Juge cohérent !)',
    judgeBonusMissed: '{name} gagne +0 pts (Trop sournois ! Personne n’a trouvé)',
    nextRound: 'Manche suivante',
    finalPodium: 'Podium final',
    liveStandings: 'Classement',
    youEarned: 'Tu as gagné',
    ptsThisRound: 'pts cette manche',
    youWonAnswer: 'Ta réponse a gagné ! (+200 pts)',
    youGuessedBias: 'Tu as démasqué le critère ! (+150 pts)',
    youMissedBias: 'Tu as raté le critère secret.',
    youJudgeEarned: 'Des joueurs ont deviné ton critère ! (+100 pts)',
    youJudgeMissed: 'Personne n’a deviné ton critère (+0 pts).',
    gameOver: 'SÉANCE LEVÉE !',
    podiumTitle: 'PODIUM FINAL',
    playAgain: 'Rejouer',
    backToLobby: 'Retour au salon',
    yourRank: 'Classement final',
    yourScore: 'Score total',
    sharpestDetective: 'Meilleur détective',
    crowdFavourite: 'Plus de réponses gagnantes',
    winsCount: 'victoires',
    hitsCount: 'critères trouvés',
    submitted: 'Reçu',
    writing: 'Écrit...',
    guessed: 'Prêt',
    thinking: 'Réfléchit...',
    timeUp: 'Temps écoulé !',
    timerOff: 'Sans chrono',
    charCount: '{count}/140',
    anonymous: 'Anonyme',
  },
};

/* ============================================================================
 *  108 BILINGUAL BRITISH-ENGLISH PROMPTS (EN / FR)
 * ========================================================================== */
const PROMPTS = [
  { id: 'p001', en: 'What should you bring to a first date?', fr: 'Que faut-il apporter à un premier rendez-vous ?' },
  { id: 'p002', en: 'Worst thing to hear from a pilot', fr: 'La pire chose à entendre de la bouche d’un pilote' },
  { id: 'p003', en: 'A gift for someone you barely know', fr: 'Un cadeau pour quelqu’un que tu connais à peine' },
  { id: 'p004', en: 'Best excuse for being late to work', fr: 'La meilleure excuse pour arriver en retard au travail' },
  { id: 'p005', en: 'What would you buy with £100 right now?', fr: 'Qu’achèterais-tu avec 100 £ tout de suite ?' },
  { id: 'p006', en: 'Ideal Sunday afternoon', fr: 'Un dimanche après-midi idéal' },
  { id: 'p007', en: 'Something you should never say at a wedding', fr: 'Quelque chose à ne jamais dire à un mariage' },
  { id: 'p008', en: 'A terrible name for a pet dog', fr: 'Un nom terrible pour un chien' },
  { id: 'p009', en: 'What is hiding at the back of your fridge?', fr: 'Qu’est-ce qui se cache au fond de ton frigo ?' },
  { id: 'p010', en: 'Best thing to shout when you win the lottery', fr: 'La meilleure chose à crier quand tu gagnes au loto' },
  { id: 'p011', en: 'A suspicious item to pack in hand luggage', fr: 'Un objet suspect à mettre dans son bagage cabine' },
  { id: 'p012', en: 'The ultimate Friday night takeaway', fr: 'Le repas à emporter ultime du vendredi soir' },
  { id: 'p013', en: 'Worst theme for a children’s birthday party', fr: 'Le pire thème pour un anniversaire d’enfant' },
  { id: 'p014', en: 'What would you put in a time capsule for the year 3000?', fr: 'Que mettrais-tu dans une capsule temporelle pour l’an 3000 ?' },
  { id: 'p015', en: 'An immediate red flag in a flatmate', fr: 'Un drapeau rouge immédiat chez un colocataire' },
  { id: 'p016', en: 'Something you can say in a pub and at a job interview', fr: 'Quelque chose qu’on peut dire au pub et en entretien d’embauche' },
  { id: 'p017', en: 'Best superpower for everyday commuting', fr: 'Le meilleur super-pouvoir pour les trajets quotidiens' },
  { id: 'p018', en: 'A strange thing to collect as a hobby', fr: 'Une chose étrange à collectionner comme passe-temps' },
  { id: 'p019', en: 'What should be banned on public transport?', fr: 'Que devrait-on interdire dans les transports en commun ?' },
  { id: 'p020', en: 'The first thing you do in a hotel room', fr: 'La première chose que tu fais dans une chambre d’hôtel' },
  { id: 'p021', en: 'A terrible flavour for crisps', fr: 'Une saveur horrible pour des chips' },
  { id: 'p022', en: 'What would your autobiography be titled?', fr: 'Quel serait le titre de ton autobiographie ?' },
  { id: 'p023', en: 'Worst advice to give a teenager', fr: 'Le pire conseil à donner à un adolescent' },
  { id: 'p024', en: 'Something you only buy when you are feeling fancy', fr: 'Quelque chose que tu n’achètes que quand tu te sens chic' },
  { id: 'p025', en: 'An odd thing to whisper to a stranger in a queue', fr: 'Une chose bizarre à chuchoter à un inconnu dans une file d’attente' },
  { id: 'p026', en: 'Best way to ruin a family dinner', fr: 'La meilleure façon de gâcher un dîner de famille' },
  { id: 'p027', en: 'What would you name a brand new pub?', fr: 'Comment appellerais-tu un tout nouveau pub ?' },
  { id: 'p028', en: 'A terrible job for someone who hates mornings', fr: 'Un métier terrible pour quelqu’un qui déteste le matin' },
  { id: 'p029', en: 'The most overrated holiday destination', fr: 'La destination de vacances la plus surestimée' },
  { id: 'p030', en: 'Something you should never lend to a friend', fr: 'Quelque chose à ne jamais prêter à un ami' },
  { id: 'p031', en: 'What is the real reason dinosaurs went extinct?', fr: 'Quelle est la vraie raison de l’extinction des dinosaures ?' },
  { id: 'p032', en: 'A bold outfit choice for a court appearance', fr: 'Une tenue audacieuse pour comparaître au tribunal' },
  { id: 'p033', en: 'Best snack to sneak into the cinema', fr: 'Le meilleur en-cas à faire entrer en douce au cinéma' },
  { id: 'p034', en: 'Something you would never want to find in your bed', fr: 'Quelque chose que tu ne voudrais jamais trouver dans ton lit' },
  { id: 'p035', en: 'A guaranteed way to get kicked out of a museum', fr: 'Un moyen garanti de se faire expulser d’un musée' },
  { id: 'p036', en: 'What should replace the national anthem?', fr: 'Qu’est-ce qui devrait remplacer l’hymne national ?' },
  { id: 'p037', en: 'Worst thing to hear from your dentist', fr: 'La pire chose à entendre de ton dentiste' },
  { id: 'p038', en: 'A surprisingly useful skill during an apocalypse', fr: 'Une compétence étonnamment utile pendant une apocalypse' },
  { id: 'p039', en: 'What would you do if you were invisible for an hour?', fr: 'Que ferais-tu si tu étais invisible pendant une heure ?' },
  { id: 'p040', en: 'Best thing to eat at 2 a.m.', fr: 'La meilleure chose à manger à 2 heures du matin' },
  { id: 'p041', en: 'An awful slogan for an airline', fr: 'Un slogan catastrophique pour une compagnie aérienne' },
  { id: 'p042', en: 'Something you always forget to pack on holiday', fr: 'Quelque chose que tu oublies toujours de mettre dans ta valise' },
  { id: 'p043', en: 'A terrible way to propose marriage', fr: 'Une façon terrible de faire sa demande en mariage' },
  { id: 'p044', en: 'What is definitely a scam?', fr: 'Qu’est-ce qui est clairement une arnaque ?' },
  { id: 'p045', en: 'Best excuse to leave a boring party early', fr: 'La meilleure excuse pour quitter tôt une soirée ennuyeuse' },
  { id: 'p046', en: 'Something you would buy if you became a billionaire overnight', fr: 'Quelque chose que tu achèterais si tu devenais milliardaire demain' },
  { id: 'p047', en: 'Worst present to receive from your boss', fr: 'Le pire cadeau à recevoir de ton patron' },
  { id: 'p048', en: 'A bizarre Olympic sport that should exist', fr: 'Un sport olympique bizarre qui devrait exister' },
  { id: 'p049', en: 'What do cats actually think about all day?', fr: 'À quoi pensent vraiment les chats toute la journée ?' },
  { id: 'p050', en: 'A terrible flavour of ice cream', fr: 'Un parfum de glace épouvantable' },
  { id: 'p051', en: 'Best way to spend a rainy bank holiday', fr: 'La meilleure façon de passer un jour férié pluvieux' },
  { id: 'p052', en: 'Something you should never Google at work', fr: 'Quelque chose à ne jamais chercher sur Google au travail' },
  { id: 'p053', en: 'An odd thing to keep in your car glovebox', fr: 'Une chose étrange à garder dans la boîte à gants' },
  { id: 'p054', en: 'Worst thing to shout during a quiet film', fr: 'La pire chose à crier pendant un film calme' },
  { id: 'p055', en: 'A brilliant name for a racing horse', fr: 'Un nom génial pour un cheval de course' },
  { id: 'p056', en: 'What would you ban if you were Prime Minister for a day?', fr: 'Qu’interdirais-tu si tu dirigeais le pays pendant un jour ?' },
  { id: 'p057', en: 'A questionable tattoo idea', fr: 'Une idée de tatouage douteuse' },
  { id: 'p058', en: 'Best thing to dunk in a cup of tea', fr: 'La meilleure chose à tremper dans une tasse de thé' },
  { id: 'p059', en: 'Something that instantly makes someone look rich', fr: 'Quelque chose qui donne instantanément l’air riche' },
  { id: 'p060', en: 'Worst thing to hear from a surgeon before going under', fr: 'La pire chose à entendre d’un chirurgien avant l’anesthésie' },
  { id: 'p061', en: 'An unusual way to break the ice at a party', fr: 'Une façon inhabituelle de briser la glace en soirée' },
  { id: 'p062', en: 'What belongs in Room 101 forever?', fr: 'Qu’est-ce qui mérite de disparaître à tout jamais ?' },
  { id: 'p063', en: 'A terrible theme for a luxury restaurant', fr: 'Un thème désastreux pour un restaurant de luxe' },
  { id: 'p064', en: 'Something you pretend to enjoy to seem cultured', fr: 'Quelque chose que tu fais semblant d’aimer pour avoir l’air cultivé' },
  { id: 'p065', en: 'Best thing to find in an old coat pocket', fr: 'La meilleure chose à trouver dans la poche d’un vieux manteau' },
  { id: 'p066', en: 'A bad name for a cruise ship', fr: 'Un mauvais nom pour un paquebot de croisière' },
  { id: 'p067', en: 'What would aliens laugh at most about humans?', fr: 'De quoi les extraterrestres riraient-ils le plus chez les humains ?' },
  { id: 'p068', en: 'A terrible thing to bring to a potluck dinner', fr: 'Une chose terrible à apporter à un dîner canadien' },
  { id: 'p069', en: 'Best song to walk into a room to in slow motion', fr: 'La meilleure chanson pour entrer dans une pièce au ralenti' },
  { id: 'p070', en: 'Something you would never admit to your neighbour', fr: 'Quelque chose que tu n’avouerais jamais à ton voisin' },
  { id: 'p071', en: 'An awful idea for a reality TV show', fr: 'Une idée catastrophique pour une émission de téléréalité' },
  { id: 'p072', en: 'What is the secret to a happy life?', fr: 'Quel est le secret d’une vie heureuse ?' },
  { id: 'p073', en: 'A terrible gift for a romantic anniversary', fr: 'Un cadeau terrible pour un anniversaire de couple' },
  { id: 'p074', en: 'Best thing to yell on a rollercoaster', fr: 'La meilleure chose à hurler dans des montagnes russes' },
  { id: 'p075', en: 'Something that should come with a warning label', fr: 'Quelque chose qui devrait avoir une étiquette d’avertissement' },
  { id: 'p076', en: 'Worst thing to hear from a driving instructor', fr: 'La pire chose à entendre d’un moniteur d’auto-école' },
  { id: 'p077', en: 'A strange reason to call in sick', fr: 'Une raison étrange pour se mettre en arrêt maladie' },
  { id: 'p078', en: 'What would you put on a billboard on the motorway?', fr: 'Que mettrais-tu sur un panneau publicitaire sur l’autoroute ?' },
  { id: 'p079', en: 'A terrible name for a perfume', fr: 'Un nom horrible pour un parfum' },
  { id: 'p080', en: 'Best item to have on a desert island', fr: 'Le meilleur objet à avoir sur une île déserte' },
  { id: 'p081', en: 'Something you should never do on a Zoom call', fr: 'Quelque chose à ne jamais faire pendant un appel vidéo' },
  { id: 'p082', en: 'An awkward thing to say after a first kiss', fr: 'Une chose gênante à dire après un premier baiser' },
  { id: 'p083', en: 'Best way to impress your partner’s parents', fr: 'La meilleure façon d’impressionner ses beaux-parents' },
  { id: 'p084', en: 'A suspiciously cheap item at a car boot sale', fr: 'Un objet suspicieusement bon marché dans une brocante' },
  { id: 'p085', en: 'What should be taught in every school?', fr: 'Que devrait-on enseigner dans toutes les écoles ?' },
  { id: 'p086', en: 'Worst thing to hear in a haunted house', fr: 'La pire chose à entendre dans une maison hantée' },
  { id: 'p087', en: 'A terrible way to spend your last £10', fr: 'Une façon terrible de dépenser ses derniers 10 £' },
  { id: 'p088', en: 'Something that makes you feel instantly old', fr: 'Quelque chose qui te fait te sentir vieux instantanément' },
  { id: 'p089', en: 'A terrible superpower with a catch', fr: 'Un super-pouvoir nul avec un piège' },
  { id: 'p090', en: 'Best thing to cook when trying to show off', fr: 'Le meilleur plat à cuisiner pour épater la galerie' },
  { id: 'p091', en: 'An odd thing to name your Wi-Fi network', fr: 'Un nom bizarre pour son réseau Wi-Fi' },
  { id: 'p092', en: 'Worst thing to forget on your wedding day', fr: 'La pire chose à oublier le jour de son mariage' },
  { id: 'p093', en: 'A hilarious way to quit a job', fr: 'Une façon hilarante de démissionner' },
  { id: 'p094', en: 'Something that is way harder than it looks', fr: 'Quelque chose de bien plus dur qu’il n’y paraît' },
  { id: 'p095', en: 'Best excuse for not replying to a text for three weeks', fr: 'La meilleure excuse pour ne pas répondre à un message pendant trois semaines' },
  { id: 'p096', en: 'A terrible mascot for a football club', fr: 'Une mascotte terrible pour un club de foot' },
  { id: 'p097', en: 'What would you never eat even for £1,000?', fr: 'Que ne mangerais-tu jamais même pour 1 000 £ ?' },
  { id: 'p098', en: 'An unforgettable last meal request', fr: 'Un dernier repas inoubliable' },
  { id: 'p099', en: 'Something you secretly judge people for', fr: 'Quelque chose pour lequel tu juges secrètement les gens' },
  { id: 'p100', en: 'Worst thing to hear from a taxi driver', fr: 'La pire chose à entendre d’un chauffeur de taxi' },
  { id: 'p101', en: 'A brilliant invention that does not exist yet', fr: 'Une invention géniale qui n’existe pas encore' },
  { id: 'p102', en: 'What is the most British thing imaginable?', fr: 'Quelle est la chose la plus britannique imaginable ?' },
  { id: 'p103', en: 'A terrible place to fall asleep', fr: 'Un endroit terrible pour s’endormir' },
  { id: 'p104', en: 'Something that sounds fancy but is actually rubbish', fr: 'Quelque chose qui a l’air chic mais qui est nul' },
  { id: 'p105', en: 'Best thing to say when you trip in public', fr: 'La meilleure chose à dire quand tu trébuches en public' },
  { id: 'p106', en: 'A terrible board game to play at Christmas', fr: 'Un jeu de société terrible pour Noël' },
  { id: 'p107', en: 'What would you put on your gravestone?', fr: 'Que ferais-tu graver sur ta pierre tombale ?' },
  { id: 'p108', en: 'The boldest thing to order at a posh restaurant', fr: 'La chose la plus audacieuse à commander dans un restaurant chic' },
];

/* ============================================================================
 *  48 BILINGUAL SECRET JUDGE BIASES (EN / FR)
 * ========================================================================== */
const BIASES = [
  { id: 'b01', tag: { en: 'BORING', fr: 'ENNUYEUX' }, en: 'Pick the most BORING answer', fr: 'Choisis la réponse la plus ENNUYEUSE' },
  { id: 'b02', tag: { en: 'SHORTEST', fr: 'PLUS COURTE' }, en: 'Pick the SHORTEST answer', fr: 'Choisis la réponse la PLUS COURTE' },
  { id: 'b03', tag: { en: 'EXPENSIVE', fr: 'PLUS CHÈRE' }, en: 'Pick the most EXPENSIVE option', fr: 'Choisis l’option la plus CHÈRE' },
  { id: 'b04', tag: { en: 'POSHEST', fr: 'PLUS CHIC' }, en: 'Pick the POSHEST answer', fr: 'Choisis la réponse la plus CHIC' },
  { id: 'b05', tag: { en: 'CHAOTIC', fr: 'CHAOTIQUE' }, en: 'Pick the most CHAOTIC answer', fr: 'Choisis la réponse la plus CHAOTIQUE' },
  { id: 'b06', tag: { en: 'GOES WRONG', fr: 'CATASTROPHE' }, en: 'Pick the answer most likely to go wrong', fr: 'Choisis la réponse qui risque le plus de mal tourner' },
  { id: 'b07', tag: { en: 'LAZIEST', fr: 'PARESSEUSE' }, en: 'Pick the LAZIEST answer', fr: 'Choisis la réponse la plus PARESSEUSE' },
  { id: 'b08', tag: { en: 'BRITISH', fr: 'BRITANNIQUE' }, en: 'Pick the most BRITISH answer', fr: 'Choisis la réponse la plus BRITANNIQUE' },
  { id: 'b09', tag: { en: 'OLD-FASHIONED', fr: 'VIEUX JEU' }, en: 'Pick the OLDEST-FASHIONED answer', fr: 'Choisis la réponse la plus VIEUX JEU' },
  { id: 'b10', tag: { en: 'DRAMATIC', fr: 'DRAMATIQUE' }, en: 'Pick the most DRAMATIC answer', fr: 'Choisis la réponse la plus DRAMATIQUE' },
  { id: 'b11', tag: { en: 'LONGEST', fr: 'PLUS LONGUE' }, en: 'Pick the LONGEST answer', fr: 'Choisis la réponse la PLUS LONGUE' },
  { id: 'b12', tag: { en: 'CHEAPEST', fr: 'RADINE' }, en: 'Pick the CHEAPEST or most stingy answer', fr: 'Choisis la réponse la moins CHÈRE ou la plus radine' },
  { id: 'b13', tag: { en: 'WHOLESOME', fr: 'MIGNONNE' }, en: 'Pick the most WHOLESOME answer', fr: 'Choisis la réponse la plus MIGNONNE' },
  { id: 'b14', tag: { en: 'UNHINGED', fr: 'DÉJANTÉE' }, en: 'Pick the most UNHINGED answer', fr: 'Choisis la réponse la plus DÉJANTÉE' },
  { id: 'b15', tag: { en: 'ROMANTIC', fr: 'ROMANTIQUE' }, en: 'Pick the most ROMANTIC answer', fr: 'Choisis la réponse la plus ROMANTIQUE' },
  { id: 'b16', tag: { en: 'AWKWARD', fr: 'GÊNANTE' }, en: 'Pick the most AWKWARD answer', fr: 'Choisis la réponse la plus GÊNANTE' },
  { id: 'b17', tag: { en: 'ILLEGAL', fr: 'ILLÉGALE' }, en: 'Pick the answer that sounds MOST ILLEGAL', fr: 'Choisis la réponse qui semble la plus ILLÉGALE' },
  { id: 'b18', tag: { en: 'PRACTICAL', fr: 'PRATIQUE' }, en: 'Pick the most PRACTICAL answer', fr: 'Choisis la réponse la plus PRATIQUE' },
  { id: 'b19', tag: { en: 'CHILDISH', fr: 'ENFANTINE' }, en: 'Pick the most CHILDISH answer', fr: 'Choisis la réponse la plus ENFANTINE' },
  { id: 'b20', tag: { en: 'POLITE', fr: 'POLIE' }, en: 'Pick the most POLITE answer', fr: 'Choisis la réponse la plus POLIE' },
  { id: 'b21', tag: { en: 'RUDE', fr: 'IMPOLIE' }, en: 'Pick the RUDEST answer', fr: 'Choisis la réponse la plus IMPOLIE' },
  { id: 'b22', tag: { en: 'SPECIFIC', fr: 'PRÉCISE' }, en: 'Pick the most ODDLY SPECIFIC answer', fr: 'Choisis la réponse la plus ÉTRANGEMENT PRÉCISE' },
  { id: 'b23', tag: { en: 'VAGUE', fr: 'VAGUE' }, en: 'Pick the VAGUEST answer', fr: 'Choisis la réponse la plus VAGUE' },
  { id: 'b24', tag: { en: 'GRANNY APPROVED', fr: 'APPROUVÉE MAMIE' }, en: 'Pick the answer a GRANDMOTHER would love', fr: 'Choisis la réponse qu’une GRAND-MÈRE adorerait' },
  { id: 'b25', tag: { en: 'FOOD RELATED', fr: 'NOURRITURE' }, en: 'Pick the answer most related to FOOD or DRINK', fr: 'Choisis la réponse la plus liée à la NOURRITURE' },
  { id: 'b26', tag: { en: 'DANGEROUS', fr: 'DANGEREUSE' }, en: 'Pick the most DANGEROUS answer', fr: 'Choisis la réponse la plus DANGEREUSE' },
  { id: 'b27', tag: { en: 'SAD', fr: 'TRISTE' }, en: 'Pick the SADDEST or most depressing answer', fr: 'Choisis la réponse la plus TRISTE' },
  { id: 'b28', tag: { en: 'CONFIDENT', fr: 'CONFIANTE' }, en: 'Pick the most OVERCONFIDENT answer', fr: 'Choisis la réponse la plus ARROGANTE' },
  { id: 'b29', tag: { en: 'PARANOID', fr: 'PARANO' }, en: 'Pick the most PARANOID answer', fr: 'Choisis la réponse la plus PARANOÏAQUE' },
  { id: 'b30', tag: { en: 'DISGUSTING', fr: 'DÉGOÛTANTE' }, en: 'Pick the most DISGUSTING answer', fr: 'Choisis la réponse la plus DÉGOÛTANTE' },
  { id: 'b31', tag: { en: 'GENIUS', fr: 'GÉNIALE' }, en: 'Pick the most GENIUS answer', fr: 'Choisis la réponse la plus GÉNIALE' },
  { id: 'b32', tag: { en: 'CLICHE', fr: 'CLICHÉ' }, en: 'Pick the most CLICHE answer', fr: 'Choisis la réponse la plus CLICHÉ' },
  { id: 'b33', tag: { en: 'SUSPICIOUS', fr: 'SUSPECTE' }, en: 'Pick the most SUSPICIOUS answer', fr: 'Choisis la réponse la plus SUSPECTE' },
  { id: 'b34', tag: { en: 'MESSY', fr: 'SALISSANTE' }, en: 'Pick the MESSIEST answer', fr: 'Choisis la réponse la plus SALISSANTE' },
  { id: 'b35', tag: { en: 'LOUD', fr: 'BRUYANTE' }, en: 'Pick the LOUDEST or noisiest answer', fr: 'Choisis la réponse la plus BRUYANTE' },
  { id: 'b36', tag: { en: 'TINY', fr: 'MINUSCULE' }, en: 'Pick the SMALLEST or tiniest thing mentioned', fr: 'Choisis la chose la plus PETITE mentionnée' },
  { id: 'b37', tag: { en: 'GIANT', fr: 'GÉANTE' }, en: 'Pick the BIGGEST or heaviest thing mentioned', fr: 'Choisis la chose la plus GRANDE ou lourde' },
  { id: 'b38', tag: { en: 'REALISTIC', fr: 'RÉALISTE' }, en: 'Pick the most REALISTIC answer', fr: 'Choisis la réponse la plus RÉALISTE' },
  { id: 'b39', tag: { en: 'ABSURD', fr: 'ABSURDE' }, en: 'Pick the most ABSURD answer', fr: 'Choisis la réponse la plus ABSURDE' },
  { id: 'b40', tag: { en: 'DAD JOKE', fr: 'BLAGUE DE PAPA' }, en: 'Pick the biggest DAD JOKE answer', fr: 'Choisis la plus grosse BLAGUE DE PAPA' },
  { id: 'b41', tag: { en: 'VILLAIN', fr: 'MÉCHANT' }, en: 'Pick the answer a SUPERVILLAIN would give', fr: 'Choisis la réponse d’un SUPER-MÉCHANT' },
  { id: 'b42', tag: { en: 'TOURIST', fr: 'TOURISTE' }, en: 'Pick the most TOURISTY answer', fr: 'Choisis la réponse la plus TOURISTIQUE' },
  { id: 'b43', tag: { en: 'CORPORATE', fr: 'BUREAU' }, en: 'Pick the most CORPORATE office-speak answer', fr: 'Choisis la réponse la plus CORPORATE' },
  { id: 'b44', tag: { en: 'EMBARRASSING', fr: 'HONTEUSE' }, en: 'Pick the most EMBARRASSING answer', fr: 'Choisis la réponse la plus HONTEUSE' },
  { id: 'b45', tag: { en: 'HEALTHY', fr: 'SAINE' }, en: 'Pick the HEALTHIEST answer', fr: 'Choisis la réponse la plus SAINE' },
  { id: 'b46', tag: { en: 'UNHEALTHY', fr: 'MALSAINE' }, en: 'Pick the most UNHEALTHY answer', fr: 'Choisis la réponse la plus MALSAINE' },
  { id: 'b47', tag: { en: 'CINEMATIC', fr: 'CINÉMA' }, en: 'Pick the answer most like a MOVIE SCENE', fr: 'Choisis la réponse la plus CINÉMATOGRAPHIQUE' },
  { id: 'b48', tag: { en: 'COZY', fr: 'COSY' }, en: 'Pick the COSIEST answer', fr: 'Choisis la réponse la plus COSY' },
];

/* ============================================================================
 *  PERSISTENT SHUFFLE-DECK QUEUES (localStorage, try/catch safe)
 * ========================================================================== */
const PROMPT_QUEUE_KEY = 'tfj_prompt_queue_v1';
const BIAS_QUEUE_KEY = 'tfj_bias_queue_v1';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawFromDeck(storageKey, items, excludeIds = []) {
  const validIds = new Set(items.map((item) => item.id));
  let queue = [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        queue = parsed.filter((id) => validIds.has(id));
      }
    }
  } catch {
    queue = [];
  }

  const excludeSet = new Set(excludeIds);
  let chosenId = null;

  const availableIdx = queue.findIndex((id) => !excludeSet.has(id));
  if (availableIdx !== -1) {
    chosenId = queue[availableIdx];
    queue.splice(availableIdx, 1);
  } else {
    const fresh = shuffleArray(items.map((i) => i.id));
    const freshIdx = fresh.findIndex((id) => !excludeSet.has(id));
    if (freshIdx !== -1) {
      chosenId = fresh[freshIdx];
      fresh.splice(freshIdx, 1);
      queue = fresh;
    } else {
      chosenId = fresh[0];
      queue = fresh.slice(1);
    }
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(queue));
  } catch {
    // Ignore storage quota or private mode errors
  }

  return items.find((i) => i.id === chosenId) || items[0];
}

function buildBiasOptions(realBias) {
  const decoys = shuffleArray(BIASES.filter((b) => b.id !== realBias.id)).slice(0, 3);
  return shuffleArray([realBias, ...decoys]);
}

/* ============================================================================
 *  LIGHTWEIGHT WEB AUDIO SYNTH CUES
 * ========================================================================== */
function playTone(freq, duration = 0.12, type = 'triangle', gainVal = 0.08, delay = 0) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!window.__tfjAudioCtx) {
      window.__tfjAudioCtx = new AudioCtx();
    }
    const ctx = window.__tfjAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Audio optional
  }
}

function playCue(kind, muted) {
  if (muted) return;
  if (kind === 'submit') {
    playTone(520, 0.09, 'triangle', 0.07, 0);
    playTone(680, 0.11, 'triangle', 0.07, 0.07);
  } else if (kind === 'gavel') {
    playTone(220, 0.14, 'square', 0.07, 0);
    playTone(165, 0.18, 'square', 0.08, 0.12);
  } else if (kind === 'reveal') {
    playTone(440, 0.12, 'triangle', 0.08, 0);
    playTone(554, 0.12, 'triangle', 0.08, 0.1);
    playTone(659, 0.22, 'triangle', 0.09, 0.2);
  } else if (kind === 'fanfare') {
    playTone(523, 0.14, 'triangle', 0.08, 0);
    playTone(659, 0.14, 'triangle', 0.08, 0.11);
    playTone(784, 0.14, 'triangle', 0.08, 0.22);
    playTone(1046, 0.3, 'triangle', 0.1, 0.34);
  }
}

/* ============================================================================
 *  MAIN COMPONENT: TWO-FACED JUDGE
 * ========================================================================== */
export default function TwoFacedJudge({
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
  const cleanRoom = (roomCode || '').toUpperCase().trim() || 'ROOM';

  const totalRounds = useMemo(() => {
    const r = Number(settings?.rounds);
    if (r === 4 || r === 5 || r === 8) return r;
    return r > 0 ? r : 5;
  }, [settings?.rounds]);

  const timerSeconds = useMemo(() => {
    if (settings?.timerSeconds === 0 || settings?.timerSeconds === '0') return 0;
    const t = Number(settings?.timerSeconds);
    if (t === 30 || t === 45 || t === 0) return t;
    return Number.isFinite(t) && t >= 0 ? t : 45;
  }, [settings?.timerSeconds]);

  const statePath = `lobbies/${cleanRoom}/games/twofacedjudge/state`;
  const inboxPath = `lobbies/${cleanRoom}/games/twofacedjudge/inbox`;

  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Phone local UI states
  const [answerDraft, setAnswerDraft] = useState('');
  const [pendingAction, setPendingAction] = useState(false);
  const [hideBias, setHideBias] = useState(false);
  const [selectedWinnerId, setSelectedWinnerId] = useState(null);

  // Refs for host lifecycle and deduplication
  const stateRef = useRef(null);
  const playersRef = useRef(players);
  const processedRef = useRef(new Set());
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const lastPhaseRef = useRef(null);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  const normalizedPlayers = useMemo(() => {
    const seen = new Set();
    return (players || []).filter((p) => {
      if (!p || !p.id || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
  }, [players]);

  const writeState = useCallback(
    (nextState) => {
      if (!cleanRoom) return;
      stateRef.current = nextState;
      set(ref(db, statePath), sanitizeForRtdb(nextState)).catch(() => {});
    },
    [cleanRoom, statePath]
  );

  /* --------------------------------------------------------------------------
   *  HOST: BUILD NEW ROUND / NEW GAME
   * ------------------------------------------------------------------------ */
  const createRoundState = useCallback(
    ({
      gameId,
      round,
      roster,
      judgeIndex,
      scores,
      stats,
      usedPromptIds = [],
      usedBiasIds = [],
    }) => {
      const prompt = drawFromDeck(PROMPT_QUEUE_KEY, PROMPTS, usedPromptIds);
      const secretBias = drawFromDeck(BIAS_QUEUE_KEY, BIASES, usedBiasIds);
      const biasOptions = buildBiasOptions(secretBias);

      const nextScores = { ...(scores || {}) };
      const nextStats = { ...(stats || {}) };
      roster.forEach((p) => {
        if (typeof nextScores[p.id] !== 'number') nextScores[p.id] = 0;
        if (!nextStats[p.id]) {
          nextStats[p.id] = { wins: 0, biasHits: 0, judgeBonuses: 0 };
        }
      });

      const safeJudgeIndex = roster.length ? judgeIndex % roster.length : 0;
      const judge = roster.length ? roster[safeJudgeIndex] : null;

      return {
        gameId,
        phase: 'ANSWERING',
        round,
        totalRounds,
        timerSeconds,
        timerEndsAt: timerSeconds > 0 ? Date.now() + timerSeconds * 1000 : null,
        promptId: prompt.id,
        prompt: { en: prompt.en, fr: prompt.fr },
        judgeId: judge ? judge.id : null,
        judgeName: judge ? judge.name : '',
        judgeColor: judge ? judge.color || '#e59f3c' : '#e59f3c',
        judgeIndex: safeJudgeIndex,
        secretBiasId: secretBias.id,
        secretBias,
        biasOptions,
        submissions: {},
        shuffledAnswerIds: [],
        winningAuthorId: null,
        biasGuesses: {},
        roundSummary: null,
        scores: nextScores,
        stats: nextStats,
        usedPromptIds: [...usedPromptIds, prompt.id],
        usedBiasIds: [...usedBiasIds, secretBias.id],
      };
    },
    [totalRounds, timerSeconds]
  );

  const startNewGame = useCallback(() => {
    const newGameId = `tfj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    currentGameIdRef.current = newGameId;
    awardedGameIdRef.current = null;
    processedRef.current = new Set();
    remove(ref(db, inboxPath)).catch(() => {});

    const roster = (playersRef.current || []).filter((p) => p && p.id);
    const initial = createRoundState({
      gameId: newGameId,
      round: 1,
      roster,
      judgeIndex: 0,
      scores: {},
      stats: {},
      usedPromptIds: [],
      usedBiasIds: [],
    });
    writeState(initial);
  }, [createRoundState, inboxPath, writeState]);

  /* --------------------------------------------------------------------------
   *  SUBSCRIBE TO RTDB STATE (BOTH HOST & PLAYER)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    const r = ref(db, statePath);
    const unsub = onValue(r, (snap) => {
      const val = snap.val();
      setGameState(val || null);
    });
    return () => unsub();
  }, [statePath]);

  // Host auto-initialises a fresh game on mount
  useEffect(() => {
    if (role !== 'host') return;
    startNewGame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  // Sound cues on phase transitions (host big screen)
  useEffect(() => {
    if (role !== 'host' || !gameState?.phase) return;
    if (lastPhaseRef.current && lastPhaseRef.current !== gameState.phase) {
      if (gameState.phase === 'JUDGING') playCue('gavel', muted);
      else if (gameState.phase === 'BIAS_GUESS') playCue('submit', muted);
      else if (gameState.phase === 'ROUND_REVEAL') playCue('reveal', muted);
      else if (gameState.phase === 'GAME_OVER') playCue('fanfare', muted);
    }
    lastPhaseRef.current = gameState.phase;
  }, [role, gameState?.phase, muted]);

  // Reset phone local state whenever phase, round, or prompt changes (fixes New Prompt soft-lock)
  useEffect(() => {
    setPendingAction(false);
    setSelectedWinnerId(null);
    if (gameState?.phase === 'ANSWERING') {
      setAnswerDraft('');
    }
  }, [gameState?.phase, gameState?.round, gameState?.gameId, gameState?.promptId, gameState?.prompt?.en]);

  /* --------------------------------------------------------------------------
   *  HOST: AUTO-ASSIGN JUDGE IF LAUNCHED WITH 0 PLAYERS & SYNC NEW PLAYERS
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (role !== 'host') return;
    const st = stateRef.current;
    if (!st || !normalizedPlayers.length) return;

    let changed = false;
    const nextScores = { ...(st.scores || {}) };
    const nextStats = { ...(st.stats || {}) };

    normalizedPlayers.forEach((p) => {
      if (typeof nextScores[p.id] !== 'number') {
        nextScores[p.id] = 0;
        changed = true;
      }
      if (!nextStats[p.id]) {
        nextStats[p.id] = { wins: 0, biasHits: 0, judgeBonuses: 0 };
        changed = true;
      }
    });

    let nextJudgeId = st.judgeId;
    let nextJudgeName = st.judgeName;
    let nextJudgeColor = st.judgeColor;
    let nextJudgeIndex = st.judgeIndex || 0;

    if (!nextJudgeId && normalizedPlayers.length > 0) {
      const first = normalizedPlayers[0];
      nextJudgeId = first.id;
      nextJudgeName = first.name;
      nextJudgeColor = first.color || '#e59f3c';
      nextJudgeIndex = 0;
      changed = true;
    }

    if (changed) {
      writeState({
        ...st,
        judgeId: nextJudgeId,
        judgeName: nextJudgeName,
        judgeColor: nextJudgeColor,
        judgeIndex: nextJudgeIndex,
        scores: nextScores,
        stats: nextStats,
      });
    }
  }, [role, normalizedPlayers, gameState?.gameId, writeState]);

  /* --------------------------------------------------------------------------
   *  HOST: PHASE TRANSITION HELPERS
   * ------------------------------------------------------------------------ */
  const moveToJudging = useCallback(
    (st) => {
      if (!st || st.phase !== 'ANSWERING') return;
      const subMap = st.submissions || {};
      const authorIds = Object.keys(subMap).filter(
        (id) => subMap[id] && String(subMap[id].text || '').trim().length > 0
      );
      if (authorIds.length === 0) return;

      const shuffled = shuffleArray(authorIds);
      writeState({
        ...st,
        phase: 'JUDGING',
        timerEndsAt: null,
        shuffledAnswerIds: shuffled,
      });
    },
    [writeState]
  );

  const pickWinner = useCallback(
    (st, authorId) => {
      if (!st || st.phase !== 'JUDGING') return;
      if (!st.submissions?.[authorId]) return;
      writeState({
        ...st,
        phase: 'BIAS_GUESS',
        winningAuthorId: authorId,
        biasGuesses: {},
      });
    },
    [writeState]
  );

  const revealRound = useCallback(
    (st) => {
      if (!st || st.phase !== 'BIAS_GUESS') return;
      const scores = { ...(st.scores || {}) };
      const stats = {};
      Object.keys(st.stats || {}).forEach((k) => {
        stats[k] = { ...(st.stats[k] || { wins: 0, biasHits: 0, judgeBonuses: 0 }) };
      });

      const ensurePlayer = (pid) => {
        if (!pid) return;
        if (typeof scores[pid] !== 'number') scores[pid] = 0;
        if (!stats[pid]) stats[pid] = { wins: 0, biasHits: 0, judgeBonuses: 0 };
      };

      const roundPoints = {};
      const addPts = (pid, pts) => {
        if (!pid || !pts) return;
        ensurePlayer(pid);
        scores[pid] += pts;
        roundPoints[pid] = (roundPoints[pid] || 0) + pts;
      };

      // +200 pts to winning answer author
      if (st.winningAuthorId) {
        addPts(st.winningAuthorId, 200);
        stats[st.winningAuthorId].wins += 1;
      }

      // +150 pts to every non-judge player who guessed the secret bias
      const guesses = st.biasGuesses || {};
      const correctGuesserIds = [];
      Object.entries(guesses).forEach(([pid, biasId]) => {
        if (pid === st.judgeId) return;
        if (biasId === st.secretBiasId) {
          correctGuesserIds.push(pid);
          addPts(pid, 150);
          stats[pid].biasHits += 1;
        }
      });

      // +100 pts to Judge if at least one player guessed their bias
      const judgeEarnedBonus = correctGuesserIds.length >= 1;
      if (judgeEarnedBonus && st.judgeId) {
        addPts(st.judgeId, 100);
        stats[st.judgeId].judgeBonuses += 1;
      }

      const winningSub = st.submissions?.[st.winningAuthorId] || null;
      writeState({
        ...st,
        phase: 'ROUND_REVEAL',
        scores,
        stats,
        roundSummary: {
          winningAuthorId: st.winningAuthorId,
          winningAuthorName: winningSub?.playerName || '',
          winningAuthorColor: winningSub?.playerColor || '#e59f3c',
          winningText: winningSub?.text || '',
          correctGuesserIds,
          judgeEarnedBonus,
          roundPoints,
        },
      });
    },
    [writeState]
  );

  const advanceNextRound = useCallback(() => {
    const st = stateRef.current;
    if (!st) return;
    if (st.round >= st.totalRounds) {
      writeState({
        ...st,
        phase: 'GAME_OVER',
      });
      return;
    }

    const roster = (playersRef.current || []).filter((p) => p && p.id);
    const nextJudgeIndex = roster.length ? ((st.judgeIndex || 0) + 1) % roster.length : 0;

    const next = createRoundState({
      gameId: st.gameId,
      round: st.round + 1,
      roster,
      judgeIndex: nextJudgeIndex,
      scores: st.scores,
      stats: st.stats,
      usedPromptIds: st.usedPromptIds || [],
      usedBiasIds: st.usedBiasIds || [],
    });
    writeState(next);
  }, [createRoundState, writeState]);

  const swapPrompt = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.phase !== 'ANSWERING') return;
    const prompt = drawFromDeck(PROMPT_QUEUE_KEY, PROMPTS, st.usedPromptIds || []);
    writeState({
      ...st,
      promptId: prompt.id,
      prompt: { en: prompt.en, fr: prompt.fr },
      timerEndsAt: st.timerSeconds > 0 ? Date.now() + st.timerSeconds * 1000 : null,
      submissions: {},
      usedPromptIds: [...(st.usedPromptIds || []), prompt.id],
    });
  }, [writeState]);

  /* --------------------------------------------------------------------------
   *  HOST: LISTEN TO INBOX (onChildAdded + processedRef + remove)
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (role !== 'host') return undefined;
    const inboxRef = ref(db, inboxPath);

    const unsub = onChildAdded(inboxRef, (snap) => {
      const key = snap.key;
      const msg = snap.val();
      remove(snap.ref).catch(() => {});
      if (!key || processedRef.current.has(key) || !msg) return;
      processedRef.current.add(key);

      const st = stateRef.current;
      if (!st) return;
      if (msg.gameId && msg.gameId !== st.gameId) return;

      const roster = (playersRef.current || []).filter((p) => p && p.id);
      const nonJudges = roster.filter((p) => p.id !== st.judgeId);

      if (msg.type === 'SUBMIT_ANSWER' && st.phase === 'ANSWERING') {
        if (!msg.playerId || msg.playerId === st.judgeId) return;
        const cleanText = String(msg.text || '').trim().slice(0, 140);
        if (!cleanText) return;

        const nextSubs = {
          ...(st.submissions || {}),
          [msg.playerId]: {
            playerId: msg.playerId,
            playerName: msg.playerName || 'Player',
            playerColor: msg.playerColor || '#e59f3c',
            text: cleanText,
            submittedAt: Date.now(),
          },
        };

        const updated = { ...st, submissions: nextSubs };
        const allIn =
          nonJudges.length > 0 && nonJudges.every((p) => Boolean(nextSubs[p.id]));

        if (allIn) {
          moveToJudging(updated);
        } else {
          playCue('submit', muted);
          writeState(updated);
        }
      } else if (msg.type === 'PICK_WINNER' && st.phase === 'JUDGING') {
        if (msg.playerId !== st.judgeId) return;
        if (!msg.authorId || !st.submissions?.[msg.authorId]) return;
        pickWinner(st, msg.authorId);
      } else if (msg.type === 'SUBMIT_BIAS_GUESS' && st.phase === 'BIAS_GUESS') {
        if (!msg.playerId || msg.playerId === st.judgeId) return;
        if (!msg.biasId) return;

        const nextGuesses = {
          ...(st.biasGuesses || {}),
          [msg.playerId]: msg.biasId,
        };
        const updated = { ...st, biasGuesses: nextGuesses };
        const allGuessed =
          nonJudges.length > 0 && nonJudges.every((p) => Boolean(nextGuesses[p.id]));

        if (allGuessed) {
          revealRound(updated);
        } else {
          playCue('submit', muted);
          writeState(updated);
        }
      }
    });

    return () => unsub();
  }, [role, inboxPath, moveToJudging, pickWinner, revealRound, writeState, muted]);

  /* --------------------------------------------------------------------------
   *  TIMER TICK & HOST AUTO-CLOSE ON TIMEOUT
   * ------------------------------------------------------------------------ */
  useEffect(() => {
    if (!gameState?.timerEndsAt || gameState?.phase !== 'ANSWERING') return undefined;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [gameState?.timerEndsAt, gameState?.phase]);

  const secondsLeft = useMemo(() => {
    if (!gameState?.timerEndsAt || gameState?.phase !== 'ANSWERING') return null;
    return Math.max(0, Math.ceil((gameState.timerEndsAt - nowMs) / 1000));
  }, [gameState?.timerEndsAt, gameState?.phase, nowMs]);

  const timerExpiredRoundRef = useRef('');
  useEffect(() => {
    if (role !== 'host') return;
    if (gameState?.phase !== 'ANSWERING') {
      timerExpiredRoundRef.current = '';
      return;
    }
    const rKey = `${gameState.gameId}_${gameState.round}_${gameState.promptId || ''}`;
    if (secondsLeft === 0 && timerExpiredRoundRef.current !== rKey) {
      timerExpiredRoundRef.current = rKey;
      const subCount = Object.keys(gameState.submissions || {}).length;
      if (subCount > 0) {
        moveToJudging(stateRef.current);
      }
    }
  }, [role, gameState?.phase, gameState?.gameId, gameState?.round, gameState?.promptId, gameState?.submissions, secondsLeft, moveToJudging]);

  /* --------------------------------------------------------------------------
   *  STANDINGS & GAME OVER TROPHY AWARDING (FIRES ONCE PER GAME)
   * ------------------------------------------------------------------------ */
  const sortedStandings = useMemo(() => {
    if (!gameState) return [];
    const map = new Map();
    normalizedPlayers.forEach((p) => {
      map.set(p.id, {
        id: p.id,
        name: p.name,
        color: p.color || '#e59f3c',
        score: gameState.scores?.[p.id] || 0,
        wins: gameState.stats?.[p.id]?.wins || 0,
        biasHits: gameState.stats?.[p.id]?.biasHits || 0,
        judgeBonuses: gameState.stats?.[p.id]?.judgeBonuses || 0,
      });
    });

    // Include any player present in scores even if briefly disconnected
    Object.keys(gameState.scores || {}).forEach((pid) => {
      if (!map.has(pid)) {
        const sub = gameState.submissions?.[pid];
        map.set(pid, {
          id: pid,
          name: sub?.playerName || (pid === gameState.judgeId ? gameState.judgeName : 'Player'),
          color: sub?.playerColor || '#e59f3c',
          score: gameState.scores?.[pid] || 0,
          wins: gameState.stats?.[pid]?.wins || 0,
          biasHits: gameState.stats?.[pid]?.biasHits || 0,
          judgeBonuses: gameState.stats?.[pid]?.judgeBonuses || 0,
        });
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => b.score - a.score || b.biasHits - a.biasHits || b.wins - a.wins
    );
  }, [normalizedPlayers, gameState]);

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

  const sharpestDetective = useMemo(() => {
    if (!sortedStandings.length) return null;
    return [...sortedStandings].sort((a, b) => b.biasHits - a.biasHits || b.score - a.score)[0];
  }, [sortedStandings]);

  const crowdFavourite = useMemo(() => {
    if (!sortedStandings.length) return null;
    return [...sortedStandings].sort((a, b) => b.wins - a.wins || b.score - a.score)[0];
  }, [sortedStandings]);

  /* --------------------------------------------------------------------------
   *  PLAYER ACTIONS (PUSH TO INBOX WITH OPTIMISTIC LOCK)
   * ------------------------------------------------------------------------ */
  const sendAction = useCallback(
    (payload) => {
      if (!me?.id || !gameState?.gameId) return;
      setPendingAction(true);
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          ...payload,
          gameId: gameState.gameId,
          playerId: me.id,
          playerName: me.name || 'Player',
          playerColor: me.color || '#e59f3c',
          ts: Date.now(),
        })
      ).catch(() => {
        setPendingAction(false);
      });
    },
    [me, gameState?.gameId, inboxPath]
  );

  const handleSubmitAnswer = (e) => {
    e.preventDefault();
    const cleaned = answerDraft.trim();
    if (!cleaned || pendingAction) return;
    sendAction({ type: 'SUBMIT_ANSWER', text: cleaned.slice(0, 140) });
  };

  const handleJudgeConfirmWinner = () => {
    if (!selectedWinnerId || pendingAction) return;
    sendAction({ type: 'PICK_WINNER', authorId: selectedWinnerId });
  };

  const handleGuessBias = (biasId) => {
    if (!biasId || pendingAction) return;
    sendAction({ type: 'SUBMIT_BIAS_GUESS', biasId });
  };

  /* --------------------------------------------------------------------------
   *  DERIVED CONVENIENCE VALUES
   * ------------------------------------------------------------------------ */
  const nonJudgePlayers = useMemo(
    () => normalizedPlayers.filter((p) => p.id !== gameState?.judgeId),
    [normalizedPlayers, gameState?.judgeId]
  );

  const submissionCount = useMemo(
    () => Object.keys(gameState?.submissions || {}).length,
    [gameState?.submissions]
  );

  const guessCount = useMemo(
    () => Object.keys(gameState?.biasGuesses || {}).length,
    [gameState?.biasGuesses]
  );

  const isMeJudge = Boolean(me?.id && gameState?.judgeId && me.id === gameState.judgeId);
  const mySubmission = me?.id ? gameState?.submissions?.[me.id] : null;
  const myBiasGuess = me?.id ? gameState?.biasGuesses?.[me.id] : null;

  const letterLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  /* --------------------------------------------------------------------------
   *  SHARED SLIM STATUS STRIP (NO DOUBLE TOPBAR)
   * ------------------------------------------------------------------------ */
  const renderStatusStrip = () => (
    <div className="tfj-strip">
      <div className="tfj-strip-left">
        <span className="tfj-strip-pill">
          <Scale size={14} />
          <span>
            {L.round} {gameState?.round || 1} / {gameState?.totalRounds || totalRounds}
          </span>
        </span>
        {gameState?.judgeName && gameState?.phase !== 'GAME_OVER' && (
          <span className="tfj-strip-judge">
            <Gavel size={13} />
            <span>
              {L.judge}: <strong>{gameState.judgeName}</strong>
            </span>
          </span>
        )}
      </div>

      <div className="tfj-strip-right">
        {role === 'host' && (
          <button
            type="button"
            className="tfj-mute-btn"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        )}
      </div>
    </div>
  );

  /* --------------------------------------------------------------------------
   *  LOADING / EMPTY STATE
   * ------------------------------------------------------------------------ */
  if (!gameState) {
    return (
      <div className="tfj-root">
        <style>{TFJ_STYLES}</style>
        <div className="tfj-wrap tfj-center">
          <div className="tfj-panel tfj-empty-box">
            <Scale size={36} className="tfj-ochre-icon" />
            <div className="tfj-empty-title">{L.title}</div>
            <div className="tfj-muted">{L.waitingForHost}</div>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  HOST (BIG SCREEN) VIEWS
   * ======================================================================== */
  const renderHost = () => {
    const promptText = gameState.prompt?.[safeLang] || gameState.prompt?.en || '';

    // 1. ANSWERING
    if (gameState.phase === 'ANSWERING') {
      const noPlayersYet = normalizedPlayers.length === 0;
      const timerUrgent = secondsLeft !== null && secondsLeft <= 10;

      return (
        <div className="tfj-host-stage">
          <div className="tfj-prompt-hero">
            <div className="tfj-kicker-row">
              <span className="tfj-badge-dark">
                <Gavel size={15} />
                <span>
                  {L.judge}: {gameState.judgeName || '...'}
                </span>
              </span>
              {secondsLeft !== null ? (
                <span className={`tfj-timer-badge ${timerUrgent ? 'urgent' : ''}`}>
                  <Clock size={15} />
                  <span>{secondsLeft === 0 ? L.timeUp : `${secondsLeft}s`}</span>
                </span>
              ) : (
                <span className="tfj-badge-dark">
                  <Clock size={15} />
                  <span>{L.timerOff}</span>
                </span>
              )}
            </div>

            <div className="tfj-prompt-card">
              <div className="tfj-prompt-text">{promptText}</div>
            </div>
          </div>

          <div className="tfj-panel tfj-progress-panel">
            <div className="tfj-progress-head">
              <div className="tfj-progress-title">
                <Users size={18} />
                <span>
                  {L.answersIn}:{' '}
                  <strong className="tfj-mono">
                    {submissionCount} / {nonJudgePlayers.length}
                  </strong>
                </span>
              </div>

              <div className="tfj-host-actions">
                <button type="button" className="tfj-btn-secondary" onClick={swapPrompt}>
                  <RefreshCw size={15} />
                  <span>{L.newPrompt}</span>
                </button>
                <button
                  type="button"
                  className="tfj-btn-primary"
                  disabled={submissionCount === 0}
                  onClick={() => moveToJudging(gameState)}
                >
                  <span>{L.closeSubmissions}</span>
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            {noPlayersYet ? (
              <div className="tfj-wait-note">{L.waitingForPlayers}</div>
            ) : (
              <div className="tfj-roster-grid">
                {nonJudgePlayers.map((p) => {
                  const hasSubmitted = Boolean(gameState.submissions?.[p.id]);
                  return (
                    <div
                      key={p.id}
                      className={`tfj-player-chip ${hasSubmitted ? 'done' : ''}`}
                    >
                      <span
                        className="tfj-dot"
                        style={{ background: p.color || '#e59f3c' }}
                      />
                      <span className="tfj-chip-name">{p.name}</span>
                      <span className="tfj-chip-state">
                        {hasSubmitted ? <Check size={14} /> : L.writing}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
            {!noPlayersYet && submissionCount === 0 && (
              <div className="tfj-wait-note">{L.needOneAnswer}</div>
            )}
          </div>
        </div>
      );
    }

    // 2. JUDGING
    if (gameState.phase === 'JUDGING') {
      const answerIds = gameState.shuffledAnswerIds || [];

      return (
        <div className="tfj-host-stage">
          <div className="tfj-phase-banner">
            <div className="tfj-banner-kicker">
              <Gavel size={18} />
              <span>{L.judgingHeader}</span>
            </div>
            <div className="tfj-banner-sub">
              {L.judgingBigSub.replace('{name}', gameState.judgeName || L.judge)}
            </div>
          </div>

          <div className="tfj-prompt-card compact">
            <div className="tfj-prompt-text compact">{promptText}</div>
          </div>

          <div className="tfj-answers-grid">
            {answerIds.map((authorId, idx) => {
              const sub = gameState.submissions?.[authorId];
              if (!sub) return null;
              const tiltClass = idx % 2 === 0 ? 'tilt-l' : 'tilt-r';
              return (
                <button
                  key={authorId}
                  type="button"
                  className={`tfj-answer-card ${tiltClass} clickable`}
                  onClick={() => pickWinner(gameState, authorId)}
                >
                  <span className="tfj-answer-letter">{letterLabels[idx] || idx + 1}</span>
                  <span className="tfj-answer-text">{sub.text}</span>
                </button>
              );
            })}
          </div>

          <div className="tfj-subtle-hint">{L.hostOverrideHint}</div>
        </div>
      );
    }

    // 3. BIAS_GUESS
    if (gameState.phase === 'BIAS_GUESS') {
      const winningSub = gameState.submissions?.[gameState.winningAuthorId];
      const otherIds = (gameState.shuffledAnswerIds || []).filter(
        (id) => id !== gameState.winningAuthorId
      );

      return (
        <div className="tfj-host-stage">
          <div className="tfj-phase-banner">
            <div className="tfj-banner-kicker">
              <Search size={18} />
              <span>{L.biasGuessHeader}</span>
            </div>
            <div className="tfj-banner-sub">
              {L.biasGuessBigSub.replace('{name}', gameState.judgeName || L.judge)}
            </div>
          </div>

          <div className="tfj-winner-showcase">
            <div className="tfj-winner-pill">
              <Crown size={15} />
              <span>{L.winningAnswerBadge}</span>
            </div>
            <div className="tfj-winner-prompt">{promptText}</div>
            <div className="tfj-winner-quote">{winningSub?.text || ''}</div>
          </div>

          {otherIds.length > 0 && (
            <div className="tfj-others-strip">
              <div className="tfj-strip-heading">{L.otherAnswersLabel}</div>
              <div className="tfj-others-row">
                {otherIds.map((id, idx) => {
                  const sub = gameState.submissions?.[id];
                  if (!sub) return null;
                  return (
                    <div
                      key={id}
                      className={`tfj-mini-answer ${idx % 2 === 0 ? 'tilt-l' : 'tilt-r'}`}
                    >
                      {sub.text}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="tfj-panel tfj-progress-panel">
            <div className="tfj-progress-head">
              <div className="tfj-progress-title">
                <Users size={18} />
                <span>
                  {L.guessesIn}:{' '}
                  <strong className="tfj-mono">
                    {guessCount} / {nonJudgePlayers.length}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                className="tfj-btn-primary"
                onClick={() => revealRound(gameState)}
              >
                <span>{L.revealResults}</span>
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="tfj-roster-grid">
              {nonJudgePlayers.map((p) => {
                const locked = Boolean(gameState.biasGuesses?.[p.id]);
                return (
                  <div key={p.id} className={`tfj-player-chip ${locked ? 'done' : ''}`}>
                    <span
                      className="tfj-dot"
                      style={{ background: p.color || '#e59f3c' }}
                    />
                    <span className="tfj-chip-name">{p.name}</span>
                    <span className="tfj-chip-state">
                      {locked ? <Check size={14} /> : L.thinking}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // 4. ROUND_REVEAL
    if (gameState.phase === 'ROUND_REVEAL') {
      const summary = gameState.roundSummary || {};
      const correctIds = summary.correctGuesserIds || [];
      const correctPlayers = correctIds.map((pid) => {
        const found = sortedStandings.find((p) => p.id === pid);
        return found || { id: pid, name: 'Player', color: '#e59f3c' };
      });
      const biasText =
        gameState.secretBias?.[safeLang] || gameState.secretBias?.en || '';
      const biasTag =
        gameState.secretBias?.tag?.[safeLang] || gameState.secretBias?.tag?.en || '';
      const isLastRound = gameState.round >= gameState.totalRounds;

      return (
        <div className="tfj-host-stage">
          <div className="tfj-reveal-grid">
            <div className="tfj-reveal-left">
              <div className="tfj-bias-reveal-box">
                <div className="tfj-bias-reveal-kicker">
                  <Sparkles size={16} />
                  <span>{L.secretBiasWas}</span>
                </div>
                <div className="tfj-bias-reveal-tag">{biasTag}</div>
                <div className="tfj-bias-reveal-rule">{biasText}</div>
              </div>

              <div className="tfj-panel tfj-verdict-card">
                <div className="tfj-verdict-row">
                  <div className="tfj-verdict-label">{L.winningAuthorLabel}</div>
                  <div className="tfj-verdict-author">
                    <span
                      className="tfj-dot lg"
                      style={{ background: summary.winningAuthorColor || '#e59f3c' }}
                    />
                    <span>{summary.winningAuthorName || L.anonymous}</span>
                    <span className="tfj-pts-badge">+200</span>
                  </div>
                  <div className="tfj-verdict-quote">{summary.winningText}</div>
                </div>

                <div className="tfj-divider" />

                <div className="tfj-verdict-row">
                  <div className="tfj-verdict-label">{L.guessedRight}</div>
                  {correctPlayers.length > 0 ? (
                    <div className="tfj-hit-list">
                      {correctPlayers.map((p) => (
                        <span key={p.id} className="tfj-hit-pill">
                          <span
                            className="tfj-dot"
                            style={{ background: p.color || '#e59f3c' }}
                          />
                          <span>{p.name}</span>
                          <strong>+150</strong>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="tfj-muted">{L.nobodyGuessed}</div>
                  )}
                </div>

                <div className="tfj-divider" />

                <div
                  className={`tfj-judge-bonus-strip ${
                    summary.judgeEarnedBonus ? 'earned' : 'missed'
                  }`}
                >
                  <Gavel size={16} />
                  <span>
                    {(summary.judgeEarnedBonus
                      ? L.judgeBonusEarned
                      : L.judgeBonusMissed
                    ).replace('{name}', gameState.judgeName || L.judge)}
                  </span>
                </div>
              </div>
            </div>

            <div className="tfj-panel tfj-standings-panel">
              <div className="tfj-standings-head">
                <Trophy size={18} className="tfj-ochre-icon" />
                <span>{L.liveStandings}</span>
              </div>

              <div className="tfj-standings-list">
                {sortedStandings.map((p, idx) => {
                  const delta = summary.roundPoints?.[p.id] || 0;
                  return (
                    <div
                      key={p.id}
                      className={`tfj-standing-row ${idx === 0 ? 'leader' : ''}`}
                    >
                      <span className="tfj-rank-num">#{idx + 1}</span>
                      <span
                        className="tfj-dot"
                        style={{ background: p.color || '#e59f3c' }}
                      />
                      <span className="tfj-standing-name">{p.name}</span>
                      {delta > 0 && <span className="tfj-delta">+{delta}</span>}
                      <span className="tfj-standing-score">{p.score}</span>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="tfj-btn-primary full"
                onClick={advanceNextRound}
              >
                <span>{isLastRound ? L.finalPodium : L.nextRound}</span>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 5. GAME_OVER
    const top3 = sortedStandings.slice(0, 3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);

    return (
      <div className="tfj-host-stage">
        <div className="tfj-phase-banner">
          <div className="tfj-banner-kicker">
            <Trophy size={20} />
            <span>{L.gameOver}</span>
          </div>
          <div className="tfj-banner-sub">{L.podiumTitle}</div>
        </div>

        <div className="tfj-podium-grid">
          {podiumOrder.map((p) => {
            const rank = sortedStandings.findIndex((x) => x.id === p.id) + 1;
            return (
              <div key={p.id} className={`tfj-podium-card rank-${rank}`}>
                <div className="tfj-podium-medal">
                  {rank === 1 ? <Crown size={28} /> : `#${rank}`}
                </div>
                <div className="tfj-podium-name">
                  <span
                    className="tfj-dot lg"
                    style={{ background: p.color || '#e59f3c' }}
                  />
                  <span>{p.name}</span>
                </div>
                <div className="tfj-podium-score">{p.score} pts</div>
              </div>
            );
          })}
        </div>

        <div className="tfj-awards-row">
          {sharpestDetective && sharpestDetective.biasHits > 0 && (
            <div className="tfj-panel tfj-award-card">
              <Search size={18} className="tfj-ochre-icon" />
              <div>
                <div className="tfj-award-kicker">{L.sharpestDetective}</div>
                <div className="tfj-award-val">
                  {sharpestDetective.name} ({sharpestDetective.biasHits} {L.hitsCount})
                </div>
              </div>
            </div>
          )}
          {crowdFavourite && crowdFavourite.wins > 0 && (
            <div className="tfj-panel tfj-award-card">
              <Award size={18} className="tfj-ochre-icon" />
              <div>
                <div className="tfj-award-kicker">{L.crowdFavourite}</div>
                <div className="tfj-award-val">
                  {crowdFavourite.name} ({crowdFavourite.wins} {L.winsCount})
                </div>
              </div>
            </div>
          )}
        </div>

        {sortedStandings.length > 3 && (
          <div className="tfj-panel tfj-standings-panel compact">
            <div className="tfj-standings-list">
              {sortedStandings.slice(3).map((p, i) => (
                <div key={p.id} className="tfj-standing-row">
                  <span className="tfj-rank-num">#{i + 4}</span>
                  <span
                    className="tfj-dot"
                    style={{ background: p.color || '#e59f3c' }}
                  />
                  <span className="tfj-standing-name">{p.name}</span>
                  <span className="tfj-standing-score">{p.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="tfj-gameover-actions">
          <button type="button" className="tfj-btn-primary" onClick={startNewGame}>
            <RotateCcw size={17} />
            <span>{L.playAgain}</span>
          </button>
          {typeof onReturnToLobby === 'function' && (
            <button type="button" className="tfj-btn-secondary" onClick={onReturnToLobby}>
              <ArrowLeft size={17} />
              <span>{L.backToLobby}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  /* ==========================================================================
   *  PLAYER (PHONE) VIEWS
   * ======================================================================== */
  const renderPhone = () => {
    const promptText = gameState.prompt?.[safeLang] || gameState.prompt?.en || '';
    const biasText = gameState.secretBias?.[safeLang] || gameState.secretBias?.en || '';
    const biasTag =
      gameState.secretBias?.tag?.[safeLang] || gameState.secretBias?.tag?.en || '';

    // 1. ANSWERING
    if (gameState.phase === 'ANSWERING') {
      if (isMeJudge) {
        return (
          <div className="tfj-phone-stage">
            <div className="tfj-secret-card">
              <div className="tfj-secret-top">
                <span className="tfj-secret-kicker">
                  <ShieldAlert size={16} />
                  <span>{L.topSecretBias}</span>
                </span>
                <button
                  type="button"
                  className="tfj-peek-btn"
                  onClick={() => setHideBias((h) => !h)}
                >
                  {hideBias ? <Eye size={15} /> : <EyeOff size={15} />}
                  <span>{hideBias ? L.showSecret : L.hideSecret}</span>
                </button>
              </div>

              {hideBias ? (
                <div className="tfj-secret-hidden">
                  <Lock size={22} />
                  <span>{L.youAreJudge}</span>
                </div>
              ) : (
                <>
                  <div className="tfj-secret-tag">{biasTag}</div>
                  <div className="tfj-secret-rule">{biasText}</div>
                </>
              )}

              <div className="tfj-secret-warning">{L.secretWarning}</div>
            </div>

            <div className="tfj-panel tfj-phone-status-box">
              <div className="tfj-phone-prompt-mini">{promptText}</div>
              <div className="tfj-live-counter">
                <Users size={18} className="tfj-ochre-icon" />
                <span>
                  {L.answersIn}:{' '}
                  <strong className="tfj-mono">
                    {submissionCount} / {nonJudgePlayers.length}
                  </strong>
                </span>
              </div>
              <div className="tfj-muted">{L.judgeWaitingSub}</div>
            </div>
          </div>
        );
      }

      // Non-Judge answering
      if (mySubmission) {
        return (
          <div className="tfj-phone-stage">
            <div className="tfj-panel tfj-locked-box">
              <div className="tfj-locked-icon">
                <Check size={28} />
              </div>
              <div className="tfj-locked-title">{L.answerLockedTitle}</div>
              <div className="tfj-answer-card tilt-l preview">
                <span className="tfj-answer-text">{mySubmission.text}</span>
              </div>
              <div className="tfj-muted">{L.answerLockedSub}</div>
            </div>
          </div>
        );
      }

      return (
        <div className="tfj-phone-stage">
          <div className="tfj-prompt-card compact">
            <div className="tfj-prompt-text compact">{promptText}</div>
          </div>

          <form className="tfj-panel tfj-answer-form" onSubmit={handleSubmitAnswer}>
            <div className="tfj-form-head">
              <label htmlFor="tfj-answer-input" className="tfj-input-label">
                {L.yourAnswerLabel}
              </label>
              <span className="tfj-char-count">
                {L.charCount.replace('{count}', String(answerDraft.length))}
              </span>
            </div>

            <textarea
              id="tfj-answer-input"
              className="tfj-textarea"
              rows={3}
              maxLength={140}
              value={answerDraft}
              onChange={(e) => setAnswerDraft(e.target.value)}
              disabled={pendingAction}
              autoComplete="off"
              autoCorrect="on"
            />

            <button
              type="submit"
              className="tfj-btn-primary full"
              disabled={!answerDraft.trim() || pendingAction}
            >
              <Send size={16} />
              <span>{pendingAction ? L.submitting : L.submitAnswer}</span>
            </button>
          </form>
        </div>
      );
    }

    // 2. JUDGING
    if (gameState.phase === 'JUDGING') {
      const answerIds = gameState.shuffledAnswerIds || [];

      if (isMeJudge) {
        return (
          <div className="tfj-phone-stage">
            <div className="tfj-secret-ribbon">
              <div className="tfj-ribbon-kicker">
                <ShieldAlert size={14} />
                <span>{L.topSecretBias}</span>
              </div>
              <div className="tfj-ribbon-rule">{biasText}</div>
            </div>

            <div className="tfj-phone-section-title">{L.judgePickTitle}</div>
            <div className="tfj-muted small">{L.confirmPickHint}</div>

            <div className="tfj-phone-answers-list">
              {answerIds.map((authorId, idx) => {
                const sub = gameState.submissions?.[authorId];
                if (!sub) return null;
                const isSelected = selectedWinnerId === authorId;
                return (
                  <button
                    key={authorId}
                    type="button"
                    className={`tfj-answer-card phone-pick ${
                      idx % 2 === 0 ? 'tilt-l' : 'tilt-r'
                    } ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedWinnerId(authorId)}
                    disabled={pendingAction}
                  >
                    <span className="tfj-answer-letter">
                      {letterLabels[idx] || idx + 1}
                    </span>
                    <span className="tfj-answer-text">{sub.text}</span>
                    {isSelected && (
                      <span className="tfj-pick-check">
                        <Crown size={16} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="tfj-btn-primary full"
              disabled={!selectedWinnerId || pendingAction}
              onClick={handleJudgeConfirmWinner}
            >
              <Crown size={17} />
              <span>{pendingAction ? L.submitting : L.crownWinner}</span>
            </button>
          </div>
        );
      }

      // Non-Judge watching judging
      return (
        <div className="tfj-phone-stage">
          <div className="tfj-panel tfj-locked-box">
            <div className="tfj-locked-icon">
              <Gavel size={26} />
            </div>
            <div className="tfj-locked-title">{L.otherJudgingTitle}</div>
            <div className="tfj-muted">
              {L.otherJudgingSub.replace('{name}', gameState.judgeName || L.judge)}
            </div>
          </div>
        </div>
      );
    }

    // 3. BIAS_GUESS
    if (gameState.phase === 'BIAS_GUESS') {
      const winningSub = gameState.submissions?.[gameState.winningAuthorId];

      if (isMeJudge) {
        return (
          <div className="tfj-phone-stage">
            <div className="tfj-secret-ribbon">
              <div className="tfj-ribbon-kicker">
                <ShieldAlert size={14} />
                <span>{L.topSecretBias}</span>
              </div>
              <div className="tfj-ribbon-rule">{biasText}</div>
            </div>

            <div className="tfj-panel tfj-locked-box">
              <div className="tfj-locked-title">{L.judgeGuessWaitTitle}</div>
              <div className="tfj-answer-card tilt-l preview">
                <span className="tfj-answer-text">{winningSub?.text || ''}</span>
              </div>
              <div className="tfj-live-counter">
                <Users size={18} className="tfj-ochre-icon" />
                <span>
                  {L.guessesIn}:{' '}
                  <strong className="tfj-mono">
                    {guessCount} / {nonJudgePlayers.length}
                  </strong>
                </span>
              </div>
              <div className="tfj-muted">{L.judgeGuessWaitSub}</div>
            </div>
          </div>
        );
      }

      if (myBiasGuess) {
        const chosen = (gameState.biasOptions || []).find((b) => b.id === myBiasGuess);
        return (
          <div className="tfj-phone-stage">
            <div className="tfj-panel tfj-locked-box">
              <div className="tfj-locked-icon">
                <Lock size={26} />
              </div>
              <div className="tfj-locked-title">{L.guessLockedTitle}</div>
              {chosen && (
                <div className="tfj-chosen-bias-pill">
                  {chosen[safeLang] || chosen.en}
                </div>
              )}
              <div className="tfj-muted">{L.guessLockedSub}</div>
            </div>
          </div>
        );
      }

      return (
        <div className="tfj-phone-stage">
          <div className="tfj-winner-showcase compact">
            <div className="tfj-winner-pill">
              <Crown size={14} />
              <span>{L.winningAnswerBadge}</span>
            </div>
            <div className="tfj-winner-quote compact">{winningSub?.text || ''}</div>
          </div>

          <div className="tfj-phone-section-title">{L.guessPromptTitle}</div>
          <div className="tfj-muted small">
            {L.guessPromptSub.replace('{name}', gameState.judgeName || L.judge)}
          </div>

          <div className="tfj-bias-options">
            {(gameState.biasOptions || []).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="tfj-bias-choice-btn"
                disabled={pendingAction}
                onClick={() => handleGuessBias(opt.id)}
              >
                <span className="tfj-choice-tag">
                  {opt.tag?.[safeLang] || opt.tag?.en || ''}
                </span>
                <span className="tfj-choice-text">{opt[safeLang] || opt.en}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 4. ROUND_REVEAL
    if (gameState.phase === 'ROUND_REVEAL') {
      const summary = gameState.roundSummary || {};
      const myPts = me?.id ? summary.roundPoints?.[me.id] || 0 : 0;
      const myRank = me?.id
        ? sortedStandings.findIndex((p) => p.id === me.id) + 1
        : 0;
      const myTotal = me?.id ? gameState.scores?.[me.id] || 0 : 0;
      const wonAnswer = me?.id && summary.winningAuthorId === me.id;
      const hitBias = me?.id && (summary.correctGuesserIds || []).includes(me.id);

      return (
        <div className="tfj-phone-stage">
          <div className="tfj-panel tfj-score-burst">
            <div className="tfj-burst-kicker">{L.youEarned}</div>
            <div className="tfj-burst-pts">+{myPts}</div>
            <div className="tfj-burst-sub">{L.ptsThisRound}</div>

            <div className="tfj-burst-reasons">
              {isMeJudge ? (
                <div className="tfj-reason-pill">
                  {summary.judgeEarnedBonus ? L.youJudgeEarned : L.youJudgeMissed}
                </div>
              ) : (
                <>
                  {wonAnswer && <div className="tfj-reason-pill">{L.youWonAnswer}</div>}
                  <div className={`tfj-reason-pill ${hitBias ? '' : 'muted'}`}>
                    {hitBias ? L.youGuessedBias : L.youMissedBias}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="tfj-bias-reveal-box compact">
            <div className="tfj-bias-reveal-kicker">{L.secretBiasWas}</div>
            <div className="tfj-bias-reveal-rule compact">{biasText}</div>
          </div>

          <div className="tfj-panel tfj-mini-rank-bar">
            <div>
              <span className="tfj-muted small">{L.yourRank}: </span>
              <strong className="tfj-mono">#{myRank || '-'}</strong>
            </div>
            <div>
              <span className="tfj-muted small">{L.yourScore}: </span>
              <strong className="tfj-mono">{myTotal} pts</strong>
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>{renderReactions?.()}</div>
        </div>
      );
    }

    // 5. GAME_OVER (NO phone Back to Lobby button)
    const myRank = me?.id
      ? sortedStandings.findIndex((p) => p.id === me.id) + 1
      : 0;
    const myEntry = me?.id ? sortedStandings.find((p) => p.id === me.id) : null;

    return (
      <div className="tfj-phone-stage">
        <div className="tfj-panel tfj-phone-gameover">
          <Trophy size={36} className="tfj-ochre-icon" />
          <div className="tfj-gameover-kicker">{L.gameOver}</div>
          <div className="tfj-final-rank">#{myRank || '-'}</div>
          <div className="tfj-final-score">{myEntry?.score || 0} pts</div>
          {myEntry && (
            <div className="tfj-final-stats">
              <span>
                {myEntry.wins} {L.winsCount}
              </span>
              <span>|</span>
              <span>
                {myEntry.biasHits} {L.hitsCount}
              </span>
            </div>
          )}
          <div className="tfj-muted">{L.waitingForHost}</div>
          {renderReactions?.()}
        </div>
      </div>
    );
  };

  return (
    <div className="tfj-root">
      <style>{TFJ_STYLES}</style>
      <div className="tfj-wrap">
        {renderStatusStrip()}
        {role === 'host' ? renderHost() : renderPhone()}
      </div>
    </div>
  );
}

/* ============================================================================
 *  BOARDROOM CLASSIC (SAUL BASS CUT-PAPER PINE & OCHRE) SCOPED CSS
 * ========================================================================== */
const TFJ_STYLES = `
.tfj-root {
  min-height: 100%;
  width: 100%;
  background-color: #14453a;
  background-image: radial-gradient(rgba(17, 19, 18, 0.28) 1.5px, transparent 1.5px);
  background-size: 18px 18px;
  color: #f4ebd9;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.tfj-root *,
.tfj-root *::before,
.tfj-root *::after {
  box-sizing: border-box;
}

.tfj-wrap {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 0.75rem 1rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  flex: 1;
}

.tfj-center {
  align-items: center;
  justify-content: center;
}

.tfj-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-ochre-icon {
  color: #e59f3c;
  flex-shrink: 0;
}

.tfj-muted {
  color: #d0c7b4;
  font-size: 0.92rem;
  line-height: 1.4;
}

.tfj-muted.small {
  font-size: 0.84rem;
}

/* Slim transparent status strip (no double topbar) */
.tfj-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  padding: 0.25rem 0;
  background: transparent;
}

.tfj-strip-left,
.tfj-strip-right {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
}

.tfj-strip-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.28rem 0.65rem;
  background: rgba(17, 19, 18, 0.86);
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  color: #e59f3c;
  font-size: 0.8rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tfj-strip-judge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.65rem;
  background: rgba(17, 19, 18, 0.65);
  border: 1.5px solid rgba(244, 235, 217, 0.25);
  border-radius: 4px;
  color: #f4ebd9;
  font-size: 0.8rem;
  font-weight: 700;
}

.tfj-mute-btn {
  width: 34px;
  height: 34px;
  border-radius: 4px;
  background: rgba(17, 19, 18, 0.86);
  border: 2px solid #0b0d0c;
  color: #f4ebd9;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.tfj-mute-btn:hover {
  color: #e59f3c;
}

/* Straight Pitch Ink Panels */
.tfj-panel {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.34);
  padding: 1.15rem;
}

.tfj-empty-box {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding: 2rem 2.5rem;
}

.tfj-empty-title {
  font-size: 1.35rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #e59f3c;
}

/* Buttons */
.tfj-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.72rem 1.25rem;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #e59f3c;
  color: #111312;
  font-weight: 900;
  font-size: 0.95rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.38);
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}

.tfj-btn-primary:hover:not(:disabled) {
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.42);
}

.tfj-btn-primary:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35);
}

.tfj-btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.tfj-btn-primary.full {
  width: 100%;
  padding: 0.88rem 1.25rem;
}

.tfj-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.7rem 1.05rem;
  border-radius: 4px;
  border: 2px solid #f4ebd9;
  background: #111312;
  color: #f4ebd9;
  font-weight: 800;
  font-size: 0.88rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  cursor: pointer;
}

.tfj-btn-secondary:hover {
  border-color: #e59f3c;
  color: #e59f3c;
}

/* Host Stage */
.tfj-host-stage {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.tfj-prompt-hero {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.tfj-kicker-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.tfj-badge-dark {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  padding: 0.4rem 0.8rem;
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  color: #f4ebd9;
  font-weight: 800;
  font-size: 0.88rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.28);
}

.tfj-timer-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.42rem;
  padding: 0.4rem 0.9rem;
  background: #e59f3c;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  font-weight: 900;
  font-size: 0.98rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.3);
}

.tfj-timer-badge.urgent {
  background: #d64545;
  color: #f4ebd9;
}

/* Cream Cut-Paper Prompt Card */
.tfj-prompt-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 7px 7px 0 rgba(0, 0, 0, 0.34);
  padding: 2rem 1.75rem;
  text-align: center;
}

.tfj-prompt-card.compact {
  padding: 1.05rem 1.25rem;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.32);
}

.tfj-prompt-text {
  font-size: clamp(1.5rem, 3.2vw, 2.45rem);
  font-weight: 900;
  line-height: 1.18;
  letter-spacing: -0.01em;
  color: #111312;
}

.tfj-prompt-text.compact {
  font-size: clamp(1.1rem, 2.2vw, 1.45rem);
}

/* Progress Panel */
.tfj-progress-panel {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.tfj-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.tfj-progress-title {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1rem;
  font-weight: 800;
  color: #f4ebd9;
}

.tfj-host-actions {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.tfj-roster-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.tfj-player-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.42rem 0.72rem;
  border-radius: 4px;
  background: #1b201e;
  border: 1.5px solid #2f3835;
  color: #d8d0be;
  font-size: 0.88rem;
  font-weight: 700;
}

.tfj-player-chip.done {
  background: #1b3b32;
  border-color: #e59f3c;
  color: #f4ebd9;
}

.tfj-chip-state {
  font-size: 0.76rem;
  color: #e59f3c;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
}

.tfj-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
  border: 1.5px solid rgba(17, 19, 18, 0.5);
}

.tfj-dot.lg {
  width: 14px;
  height: 14px;
}

.tfj-wait-note {
  color: #e59f3c;
  font-size: 0.88rem;
  font-weight: 700;
}

/* Phase Banner */
.tfj-phase-banner {
  background: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.34);
  padding: 1rem 1.25rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.tfj-banner-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  color: #e59f3c;
  font-size: 1.25rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.tfj-banner-sub {
  color: #f4ebd9;
  font-size: 0.98rem;
  font-weight: 600;
}

/* Variable Answer Cards (Cream + subtle +-0.6deg tilt) */
.tfj-answers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
}

.tfj-answer-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  text-align: left;
  padding: 1.05rem 1.15rem;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.34);
  font-weight: 800;
  font-size: 1.08rem;
  line-height: 1.32;
  transition: transform 0.12s ease, background 0.12s ease;
}

.tfj-answer-card.tilt-l {
  transform: rotate(-0.6deg);
}

.tfj-answer-card.tilt-r {
  transform: rotate(0.6deg);
}

.tfj-answer-card.clickable {
  cursor: pointer;
}

.tfj-answer-card.clickable:hover {
  background: #e59f3c;
  transform: rotate(0deg) translateY(-2px);
}

.tfj-answer-card.phone-pick {
  width: 100%;
  cursor: pointer;
  font-size: 1rem;
  padding: 0.9rem 0.95rem;
}

.tfj-answer-card.phone-pick.selected {
  background: #e59f3c;
  transform: rotate(0deg);
  box-shadow: 5px 5px 0 #111312;
}

.tfj-answer-card.preview {
  width: 100%;
  justify-content: center;
  text-align: center;
}

.tfj-answer-letter {
  width: 30px;
  height: 30px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tfj-answer-text {
  flex: 1;
  word-break: break-word;
}

.tfj-pick-check {
  width: 28px;
  height: 28px;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.tfj-subtle-hint {
  text-align: center;
  color: rgba(244, 235, 217, 0.72);
  font-size: 0.82rem;
  font-weight: 600;
}

/* Winning Answer Showcase (BIAS_GUESS) */
.tfj-winner-showcase {
  background: #e59f3c;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 7px 7px 0 rgba(0, 0, 0, 0.36);
  padding: 1.5rem 1.5rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.tfj-winner-showcase.compact {
  padding: 1rem 1rem;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.34);
}

.tfj-winner-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  padding: 0.25rem 0.65rem;
  background: #111312;
  color: #e59f3c;
  border-radius: 3px;
  font-size: 0.78rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.tfj-winner-prompt {
  font-size: 0.92rem;
  font-weight: 700;
  opacity: 0.85;
}

.tfj-winner-quote {
  font-size: clamp(1.35rem, 2.8vw, 2.1rem);
  font-weight: 900;
  line-height: 1.2;
  color: #111312;
}

.tfj-winner-quote.compact {
  font-size: 1.15rem;
}

.tfj-others-strip {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.tfj-strip-heading {
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #e59f3c;
}

.tfj-others-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.tfj-mini-answer {
  padding: 0.5rem 0.8rem;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.28);
  font-size: 0.88rem;
  font-weight: 700;
}

.tfj-mini-answer.tilt-l { transform: rotate(-0.6deg); }
.tfj-mini-answer.tilt-r { transform: rotate(0.6deg); }

/* ROUND REVEAL */
.tfj-reveal-grid {
  display: grid;
  grid-template-columns: 1.35fr 0.95fr;
  gap: 1.15rem;
  align-items: start;
}

@media (max-width: 820px) {
  .tfj-reveal-grid {
    grid-template-columns: 1fr;
  }
}

.tfj-reveal-left {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.tfj-bias-reveal-box {
  background: #e59f3c;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.36);
  padding: 1.4rem 1.35rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}

.tfj-bias-reveal-box.compact {
  padding: 1rem;
}

.tfj-bias-reveal-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  background: #111312;
  color: #e59f3c;
  padding: 0.24rem 0.65rem;
  border-radius: 3px;
}

.tfj-bias-reveal-tag {
  font-size: clamp(1.6rem, 3.2vw, 2.3rem);
  font-weight: 900;
  letter-spacing: 0.04em;
  line-height: 1.05;
  margin-top: 0.2rem;
}

.tfj-bias-reveal-rule {
  font-size: clamp(1.05rem, 2vw, 1.3rem);
  font-weight: 800;
  line-height: 1.25;
}

.tfj-bias-reveal-rule.compact {
  font-size: 1.02rem;
}

.tfj-verdict-card {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.tfj-verdict-row {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.tfj-verdict-label {
  font-size: 0.78rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #e59f3c;
}

.tfj-verdict-author {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.15rem;
  font-weight: 900;
  color: #f4ebd9;
}

.tfj-pts-badge {
  margin-left: auto;
  padding: 0.2rem 0.55rem;
  border-radius: 3px;
  background: #e59f3c;
  color: #111312;
  font-size: 0.82rem;
  font-weight: 900;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-verdict-quote {
  padding: 0.75rem 0.9rem;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #0b0d0c;
  border-radius: 4px;
  font-weight: 800;
  font-size: 1rem;
  transform: rotate(-0.5deg);
}

.tfj-divider {
  height: 1px;
  background: rgba(244, 235, 217, 0.16);
}

.tfj-hit-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.tfj-hit-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.65rem;
  background: #1b3b32;
  border: 1.5px solid #e59f3c;
  border-radius: 4px;
  font-size: 0.88rem;
  font-weight: 700;
}

.tfj-hit-pill strong {
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-judge-bonus-strip {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 0.75rem;
  border-radius: 4px;
  font-size: 0.88rem;
  font-weight: 800;
}

.tfj-judge-bonus-strip.earned {
  background: rgba(229, 159, 60, 0.18);
  border: 1.5px solid #e59f3c;
  color: #e59f3c;
}

.tfj-judge-bonus-strip.missed {
  background: rgba(244, 235, 217, 0.08);
  border: 1.5px solid rgba(244, 235, 217, 0.22);
  color: #d0c7b4;
}

/* Standings */
.tfj-standings-panel {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.tfj-standings-head {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.92rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #e59f3c;
}

.tfj-standings-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.tfj-standing-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.52rem 0.68rem;
  background: #1a1e1c;
  border: 1.5px solid #2b3330;
  border-radius: 4px;
  font-weight: 800;
  font-size: 0.92rem;
}

.tfj-standing-row.leader {
  background: #232b27;
  border-color: #e59f3c;
}

.tfj-rank-num {
  width: 28px;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
}

.tfj-standing-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tfj-delta {
  color: #6ee7b7;
  font-size: 0.8rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-standing-score {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: #f4ebd9;
  font-weight: 900;
}

/* Podium (GAME OVER) */
.tfj-podium-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  align-items: end;
}

.tfj-podium-card {
  background: #111312;
  border: 2.5px solid #0b0d0c;
  border-radius: 4px;
  box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.36);
  padding: 1.35rem 1rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
}

.tfj-podium-card.rank-1 {
  background: #e59f3c;
  color: #111312;
  border-color: #111312;
  padding: 1.75rem 1.15rem;
}

.tfj-podium-medal {
  font-size: 1.5rem;
  font-weight: 900;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-podium-card.rank-1 .tfj-podium-medal {
  color: #111312;
}

.tfj-podium-name {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 1.2rem;
  font-weight: 900;
}

.tfj-podium-score {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 900;
  font-size: 1.1rem;
}

.tfj-awards-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.9rem;
}

.tfj-award-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 1.1rem;
}

.tfj-award-kicker {
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #e59f3c;
}

.tfj-award-val {
  font-size: 0.96rem;
  font-weight: 800;
  color: #f4ebd9;
}

.tfj-gameover-actions {
  display: flex;
  justify-content: center;
  gap: 0.85rem;
  flex-wrap: wrap;
}

/* ============================================================================
 *  PHONE STAGE (MOBILE-FIRST)
 * ========================================================================== */
.tfj-phone-stage {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  max-width: 520px;
  width: 100%;
  margin: 0 auto;
}

.tfj-secret-card {
  background: #e59f3c;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.36);
  padding: 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.tfj-secret-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.tfj-secret-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: #111312;
  color: #e59f3c;
  padding: 0.25rem 0.55rem;
  border-radius: 3px;
  font-size: 0.74rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tfj-peek-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  background: rgba(17, 19, 18, 0.14);
  border: 1.5px solid #111312;
  border-radius: 3px;
  color: #111312;
  padding: 0.24rem 0.55rem;
  font-size: 0.76rem;
  font-weight: 800;
  cursor: pointer;
}

.tfj-secret-tag {
  font-size: 1.65rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  line-height: 1.05;
}

.tfj-secret-rule {
  font-size: 1.12rem;
  font-weight: 800;
  line-height: 1.25;
}

.tfj-secret-hidden {
  padding: 1.2rem 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-weight: 900;
  font-size: 1.05rem;
  background: rgba(17, 19, 18, 0.12);
  border-radius: 4px;
}

.tfj-secret-warning {
  font-size: 0.82rem;
  font-weight: 800;
  padding-top: 0.45rem;
  border-top: 1.5px solid rgba(17, 19, 18, 0.25);
}

.tfj-secret-ribbon {
  background: #e59f3c;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.32);
  padding: 0.75rem 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.tfj-ribbon-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.32rem;
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.tfj-ribbon-rule {
  font-size: 1rem;
  font-weight: 900;
  line-height: 1.22;
}

.tfj-phone-status-box {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  text-align: center;
  align-items: center;
}

.tfj-phone-prompt-mini {
  font-size: 1.02rem;
  font-weight: 800;
  color: #f4ebd9;
}

.tfj-live-counter {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.45rem 0.85rem;
  background: #1a201e;
  border: 1.5px solid #2e3734;
  border-radius: 4px;
  font-size: 0.95rem;
  font-weight: 800;
}

.tfj-answer-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.tfj-form-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.tfj-input-label {
  font-size: 0.84rem;
  font-weight: 800;
  color: #e59f3c;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.tfj-char-count {
  font-size: 0.78rem;
  color: #c8bfa8;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-textarea {
  width: 100%;
  min-height: 92px;
  padding: 0.8rem 0.85rem;
  border-radius: 4px;
  border: 2.5px solid #111312;
  background: #f4ebd9;
  color: #111312;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
  font-family: inherit;
  resize: none;
  outline: none;
}

.tfj-textarea:focus {
  border-color: #e59f3c;
  box-shadow: 0 0 0 2px rgba(229, 159, 60, 0.35);
}

.tfj-locked-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.75rem;
  padding: 1.6rem 1.2rem;
}

.tfj-locked-icon {
  width: 52px;
  height: 52px;
  border-radius: 4px;
  background: #e59f3c;
  color: #111312;
  border: 2px solid #111312;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.tfj-locked-title {
  font-size: 1.15rem;
  font-weight: 900;
  color: #f4ebd9;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.tfj-phone-section-title {
  font-size: 1rem;
  font-weight: 900;
  color: #e59f3c;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.tfj-phone-answers-list {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.tfj-bias-options {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.tfj-bias-choice-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  width: 100%;
  padding: 0.85rem 0.95rem;
  text-align: left;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.32);
  cursor: pointer;
}

.tfj-bias-choice-btn:active:not(:disabled) {
  background: #e59f3c;
  transform: translate(2px, 2px);
}

.tfj-bias-choice-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.tfj-choice-tag {
  display: inline-block;
  padding: 0.14rem 0.45rem;
  border-radius: 3px;
  background: #111312;
  color: #e59f3c;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.tfj-choice-text {
  font-size: 0.98rem;
  font-weight: 800;
  line-height: 1.25;
}

.tfj-chosen-bias-pill {
  padding: 0.6rem 0.85rem;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  font-weight: 800;
  font-size: 0.95rem;
}

.tfj-score-burst {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}

.tfj-burst-kicker {
  font-size: 0.82rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #f4ebd9;
}

.tfj-burst-pts {
  font-size: 2.4rem;
  font-weight: 900;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  line-height: 1;
}

.tfj-burst-sub {
  font-size: 0.86rem;
  color: #d0c7b4;
  font-weight: 700;
}

.tfj-burst-reasons {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 0.45rem;
  width: 100%;
}

.tfj-reason-pill {
  padding: 0.45rem 0.65rem;
  border-radius: 4px;
  background: #1b3b32;
  border: 1.5px solid #e59f3c;
  color: #f4ebd9;
  font-size: 0.86rem;
  font-weight: 800;
}

.tfj-reason-pill.muted {
  background: #1a1e1c;
  border-color: #2f3835;
  color: #c8bfa8;
}

.tfj-mini-rank-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.8rem 1rem;
  font-size: 0.95rem;
}

.tfj-phone-gameover {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 0.55rem;
  padding: 2rem 1.25rem;
}

.tfj-gameover-kicker {
  font-size: 0.88rem;
  font-weight: 900;
  letter-spacing: 0.08em;
  color: #e59f3c;
  text-transform: uppercase;
}

.tfj-final-rank {
  font-size: 3.1rem;
  font-weight: 900;
  color: #e59f3c;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  line-height: 1;
}

.tfj-final-score {
  font-size: 1.4rem;
  font-weight: 900;
  color: #f4ebd9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.tfj-final-stats {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  color: #e59f3c;
  font-size: 0.88rem;
  font-weight: 800;
  margin-bottom: 0.35rem;
}
`;
