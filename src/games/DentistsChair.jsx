import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Stethoscope,
  Sparkles,
  AlertTriangle,
  Eye,
  EyeOff,
  Check,
  Clock,
  Crown,
  Trophy,
  Volume2,
  VolumeX,
  RotateCcw,
  Send,
  ChevronRight,
  RefreshCw,
  ShieldCheck,
  Users,
  Award,
  Search,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR, BRITISH ENGLISH)
 * ========================================================================== */
const UI = {
  en: {
    title: "DENTIST'S CHAIR",
    round: 'Round',
    dentist: 'The Dentist',
    dentistTag: '{name} (The Dentist)',
    waitingForPlayers: 'Waiting for players to join the room...',
    waitingForHost: 'Waiting for host...',
    needMorePlayers: 'Best with 3+ players (you can still start with 2).',
    checkupQuestionLabel: 'CHECK-UP QUESTION',
    newQuestion: 'New Question',
    startInterrogation: 'Start Interrogation',
    answersIn: 'Patients Ready',
    youAreDentist: 'YOU ARE THE DENTIST',
    dentistWaitSub: 'One patient has a Hidden Cavity and must sneak a secret slip-up word into their answer. Watch the big screen while they write!',
    sparklingClean: 'SPARKLING CLEAN',
    cleanSub: 'You have healthy teeth! Answer the check-up question honestly so the Dentist trusts you.',
    hiddenCavity: 'HIDDEN CAVITY!',
    cavitySub: 'You are the culprit! Sneak your secret slip-up word naturally into your answer without getting caught.',
    secretWordLabel: 'SECRET SLIP-UP WORD',
    hideSecret: 'Hide',
    showSecret: 'Peek',
    yourAnswerLabel: 'Write your answer below',
    submitAnswer: 'Submit Answer',
    submitting: 'Sending...',
    answerLockedTitle: 'Answer Submitted!',
    answerLockedSub: 'Keep a straight face and watch the big screen...',
    interrogationHeader: 'INTERROGATION TIME!',
    interrogationBigSub: '{name}, grill the patients out loud and put the Hidden Cavity in the chair!',
    hostClickHint: 'The Dentist picks on their phone (or host can click a patient card below).',
    dentistPickTitle: 'PUT THE CULPRIT IN THE CHAIR',
    dentistPickSub: 'Ask follow-up questions out loud. Tap who you suspect, then confirm.',
    putInChair: 'Put in the Chair',
    confirmPickHint: 'Tap a patient below to select them, then tap Put in the Chair.',
    patientInterrogateTitle: 'DEFEND YOUR TEETH!',
    patientInterrogateSub: '{name} is interrogating the room. Act innocent and talk your way out of the chair!',
    cavityInterrogateSub: '{name} is hunting for you! Act natural and deflect suspicion onto someone else.',
    revealCaughtHeader: 'CAVITY CAUGHT!',
    revealEscapedHeader: 'INNOCENT DRILLED!',
    putInChairLabel: 'PUT IN THE CHAIR',
    actualCavityLabel: 'THE HIDDEN CAVITY WAS',
    secretWordWas: 'SECRET SLIP-UP WORD',
    caughtSummary: '{dentist} spotted {cavity}! Dentist +200 pts, Clean Patients +100 pts.',
    escapedSummary: '{dentist} drilled {accused}, but {cavity} got away with it! {cavity} +250 pts.',
    slippedInBadge: 'Sneaked the word in!',
    missedWordBadge: 'Forgot to use the word',
    nextRound: 'Next Round',
    finalPodium: 'Final Podium',
    liveStandings: 'Live Standings',
    youEarned: 'You earned',
    ptsThisRound: 'pts this round',
    youCaughtCavity: 'Spot on! You caught the Hidden Cavity (+200 pts).',
    youMissedCavity: 'Wrong patient! The Hidden Cavity escaped (+0 pts).',
    youCleanSafe: 'The Cavity was caught! Your teeth are safe (+100 pts).',
    youCleanDrilled: 'Ouch! The Dentist drilled an innocent patient (+0 pts).',
    youCavityEscaped: 'Smooth operator! You dodged the chair (+250 pts).',
    youCavityCaught: 'Busted! The Dentist spotted your Cavity (+0 pts).',
    gameOver: 'CHECK-UP COMPLETE!',
    podiumTitle: 'FINAL PODIUM',
    playAgain: 'Play Again',
    yourRank: 'Final Rank',
    yourScore: 'Total Score',
    sharpestDentist: 'Sharpest Dentist',
    masterOfDecay: 'Sneakiest Cavity',
    catchesLabel: 'catches',
    escapesLabel: 'escapes',
    noAnswerSubmitted: '(Stayed suspiciously quiet)',
    interrogateTimerLabel: 'Interrogation',
    pts: 'pts',
    soundOn: 'Sound on',
    soundOff: 'Muted',
  },
  fr: {
    title: 'CHEZ LE DENTISTE',
    round: 'Manche',
    dentist: 'Le Dentiste',
    dentistTag: '{name} (Le Dentiste)',
    waitingForPlayers: 'En attente des joueurs...',
    waitingForHost: "En attente de l'hôte...",
    needMorePlayers: 'Idéal à 3+ joueurs (jouable dès 2).',
    checkupQuestionLabel: 'QUESTION DU BILAN',
    newQuestion: 'Nouvelle question',
    startInterrogation: "Lancer l'interrogatoire",
    answersIn: 'Patients prêts',
    youAreDentist: 'TU ES LE DENTISTE',
    dentistWaitSub: 'Un patient cache une Carie et doit glisser un mot secret dans sa réponse. Regarde le grand écran !',
    sparklingClean: 'DENTS IMPECCABLES',
    cleanSub: 'Tes dents sont saines ! Réponds franchement pour gagner la confiance du Dentiste.',
    hiddenCavity: 'CARIE CACHÉE !',
    cavitySub: 'Tu es le coupable ! Glisse ton mot secret naturellement dans ta réponse sans te faire repérer.',
    secretWordLabel: 'MOT SECRET À GLISSER',
    hideSecret: 'Cacher',
    showSecret: 'Voir',
    yourAnswerLabel: 'Écris ta réponse ci-dessous',
    submitAnswer: 'Envoyer la réponse',
    submitting: 'Envoi...',
    answerLockedTitle: 'Réponse envoyée !',
    answerLockedSub: 'Garde ton calme et regarde le grand écran...',
    interrogationHeader: "C'EST L'INTERROGATOIRE !",
    interrogationBigSub: '{name}, questionne la salle à voix haute et envoie la Carie sur le fauteuil !',
    hostClickHint: "Le Dentiste choisit sur son téléphone (ou l'hôte peut cliquer sur une carte).",
    dentistPickTitle: 'ENVOIE LE COUPABLE AU FAUTEUIL',
    dentistPickSub: 'Pose des questions à voix haute. Touche ton suspect, puis confirme.',
    putInChair: 'Mettre au fauteuil',
    confirmPickHint: 'Touche un patient puis touche Mettre au fauteuil.',
    patientInterrogateTitle: 'DÉFENDS TES DENTS !',
    patientInterrogateSub: '{name} interroge la salle. Reste innocent et évite le fauteuil !',
    cavityInterrogateSub: '{name} te cherche ! Reste naturel et détourne les soupçons.',
    revealCaughtHeader: 'CARIE REPÉRÉE !',
    revealEscapedHeader: 'INNOCENT FRAISÉ !',
    putInChairLabel: 'MIS AU FAUTEUIL',
    actualCavityLabel: 'LA CARIE CACHÉE ÉTAIT',
    secretWordWas: 'LE MOT SECRET ÉTAIT',
    caughtSummary: '{dentist} a démasqué {cavity} ! Dentiste +200 pts, Patients sains +100 pts.',
    escapedSummary: '{dentist} a choisi {accused}, mais {cavity} s en est sorti ! {cavity} +250 pts.',
    slippedInBadge: 'Mot glissé avec succès !',
    missedWordBadge: 'Mot secret oublié',
    nextRound: 'Manche suivante',
    finalPodium: 'Podium final',
    liveStandings: 'Classement',
    youEarned: 'Tu as gagné',
    ptsThisRound: 'pts cette manche',
    youCaughtCavity: 'Bien joué ! Tu as trouvé la Carie (+200 pts).',
    youMissedCavity: 'Mauvais patient ! La Carie a fui (+0 pts).',
    youCleanSafe: 'La Carie est démasquée ! Tes dents sont sauves (+100 pts).',
    youCleanDrilled: 'Aïe ! Le Dentiste a choisi un innocent (+0 pts).',
    youCavityEscaped: 'Bien joué ! Tu as évité le fauteuil (+250 pts).',
    youCavityCaught: 'Grillé ! Le Dentiste a trouvé ta Carie (+0 pts).',
    gameOver: 'BILAN TERMINÉ !',
    podiumTitle: 'PODIUM FINAL',
    playAgain: 'Rejouer',
    yourRank: 'Classement final',
    yourScore: 'Score total',
    sharpestDentist: 'Meilleur Dentiste',
    masterOfDecay: 'Carie la plus rusée',
    catchesLabel: 'trouvées',
    escapesLabel: 'évasions',
    noAnswerSubmitted: '(Est resté étrangement silencieux)',
    interrogateTimerLabel: 'Interrogatoire',
    pts: 'pts',
    soundOn: 'Son activé',
    soundOff: 'Muet',
  },
};

/* ============================================================================
 *  84 BILINGUAL CHECK-UP QUESTIONS (BRITISH ENGLISH + FRENCH)
 * ========================================================================== */
const QUESTIONS = [
  { en: 'What is your honest excuse for not flossing since last Tuesday?', fr: "Quelle est ton excuse honnête pour ne pas avoir utilisé de fil dentaire depuis mardi dernier ?" },
  { en: 'Describe your exact morning toothbrush routine in one sentence.', fr: 'Décris ta routine exacte de brossage du matin en une phrase.' },
  { en: 'You dropped your toothbrush on the bathroom floor. What do you do next?', fr: 'Tu as fait tomber ta brosse à dents par terre dans la salle de bain. Que fais-tu ensuite ?' },
  { en: 'What was the last sugary snack you ate right before bed?', fr: 'Quel est le dernier truc sucré que tu as mangé juste avant de dormir ?' },
  { en: 'Why does your toothbrush look like it survived a hurricane?', fr: "Pourquoi ta brosse à dents a-t-elle l'air d'avoir survécu à un ouragan ?" },
  { en: 'What song plays in your head while brushing for two minutes?', fr: 'Quelle chanson tourne dans ta tête pendant que tu te brosses les dents deux minutes ?' },
  { en: 'What is the weirdest toothpaste flavour you would genuinely try?', fr: 'Quel est le goût de dentifrice le plus étrange que tu oserais vraiment tester ?' },
  { en: 'What do you stare at while brushing your teeth?', fr: 'Que fixes-tu du regard pendant que tu te brosses les dents ?' },
  { en: 'How do you squeeze a nearly empty tube of toothpaste?', fr: 'Comment presses-tu un tube de dentifrice presque vide ?' },
  { en: 'What is your biggest bathroom pet peeve when sharing a flat?', fr: 'Quelle est la chose qui t énerve le plus dans une salle de bain partagée ?' },
  { en: 'What did you tell the dentist when they asked if you brush twice a day?', fr: "Qu'as-tu répondu au dentiste quand il t'a demandé si tu te brosses les dents deux fois par jour ?" },
  { en: 'You forgot your toothbrush on a weekend away. How do you survive?', fr: 'Tu as oublié ta brosse à dents pour le week-end. Comment survis-tu ?' },
  { en: 'What is the most suspicious thing currently sitting in your bathroom cabinet?', fr: 'Quelle est la chose la plus suspecte dans ton armoire de salle de bain ?' },
  { en: 'Why were you late to your 9am dental appointment?', fr: 'Pourquoi es-tu arrivé en retard à ton rendez-vous chez le dentiste à 9h ?' },
  { en: 'What is the worst food to eat right after brushing your teeth?', fr: 'Quel est le pire aliment à manger juste après s être brossé les dents ?' },
  { en: 'Describe the exact sound you make when mouthwash starts burning.', fr: 'Décris le bruit exact que tu fais quand le bain de bouche commence à piquer.' },
  { en: 'What would you rename an electric toothbrush if you invented it?', fr: 'Comment renommerais-tu la brosse à dents électrique si tu l avais inventée ?' },
  { en: 'What is your secret midnight fridge raid snack?', fr: 'Quel est ton encas secret de minuit dans le frigo ?' },
  { en: 'If your toothbrush could talk, what would it complain about?', fr: 'Si ta brosse à dents pouvait parler, de quoi se plaindrait-elle ?' },
  { en: 'What is the most dramatic thing you have done in a dentist waiting room?', fr: "Quelle est la chose la plus dramatique que tu aies faite dans une salle d'attente ?" },
  { en: 'How do you secretly judge someone else’s bathroom?', fr: 'Comment juges-tu secrètement la salle de bain de quelqu un d autre ?' },
  { en: 'What is the oldest item currently in your washbag?', fr: 'Quel est l objet le plus vieux dans ta trousse de toilette ?' },
  { en: 'What do you think about during the awkward silence in the dentist chair?', fr: 'À quoi penses-tu pendant le silence gênant sur le fauteuil du dentiste ?' },
  { en: 'What is the wildest thing you have ever used as a toothpick?', fr: 'Quelle est la chose la plus folle que tu aies utilisée comme cure-dent ?' },
  { en: 'How do you answer when the dentist asks you a question with both hands in your mouth?', fr: 'Comment réponds-tu quand le dentiste te pose une question avec ses mains dans ta bouche ?' },
  { en: 'What colour is your toothbrush right now and why did you pick it?', fr: 'De quelle couleur est ta brosse à dents actuelle et pourquoi l as-tu choisie ?' },
  { en: 'What is the biggest lie you have told about your daily routine?', fr: 'Quel est le plus gros mensonge que tu aies raconté sur ta routine quotidienne ?' },
  { en: 'What do you do with an old toothbrush once you replace it?', fr: 'Que fais-tu de ta vieille brosse à dents quand tu la remplaces ?' },
  { en: 'What is the most British thing to eat with a cup of tea?', fr: 'Quelle est la meilleure chose à manger avec une tasse de thé ?' },
  { en: 'What is your go-to excuse for cancelling a dentist appointment?', fr: 'Quelle est ton excuse préférée pour annuler un rendez-vous chez le dentiste ?' },
  { en: 'What would make a dentist immediately gasp when you open your mouth?', fr: 'Qu est-ce qui ferait immédiatement sursauter un dentiste quand tu ouvres la bouche ?' },
  { en: 'Where is the strangest place you have ever brushed your teeth?', fr: 'Quel est l endroit le plus étrange où tu te sois brossé les dents ?' },
  { en: 'What do you do if you accidentally use someone else’s toothbrush?', fr: 'Que fais-tu si tu utilises accidentellement la brosse à dents de quelqu un d autre ?' },
  { en: 'What is your honest opinion on mint chocolate?', fr: 'Quel est ton avis honnête sur le chocolat à la menthe ?' },
  { en: 'What is the first thing you do after waking up on a Sunday?', fr: 'Quelle est la première chose que tu fais en te réveillant le dimanche ?' },
  { en: 'What snack is worth risking a toothache for?', fr: 'Quel encas vaut bien le risque d un mal de dents ?' },
  { en: 'How long do you actually keep a toothbrush before binning it?', fr: 'Combien de temps gardes-tu vraiment une brosse à dents avant de la jeter ?' },
  { en: 'What is the worst thing to get stuck between your front teeth on a first date?', fr: 'Quelle est la pire chose à avoir coincée entre les dents lors d un premier rendez-vous ?' },
  { en: 'Describe your dream luxury bathroom upgrade.', fr: 'Décris la transformation de rêve pour ta salle de bain.' },
  { en: 'What do you mutter to yourself when you stub your toe in the morning?', fr: 'Que marmonnes-tu quand tu te cognes l orteil le matin ?' },
  { en: 'What is the most chaotic thing that has happened to you before 8am?', fr: 'Quelle est la chose la plus chaotique qui te soit arrivée avant 8h du matin ?' },
  { en: 'How do you keep your breath fresh in an emergency?', fr: 'Comment gardes-tu une haleine fraîche en cas d urgence ?' },
  { en: 'What sweet from your childhood do you still miss?', fr: 'Quel bonbon de ton enfance te manque encore ?' },
  { en: 'What is your strategy for surviving a very chatty hygienist?', fr: 'Quelle est ta stratégie pour survivre à un dentiste très bavard ?' },
  { en: 'What is the worst flavour of chewing gum imaginable?', fr: 'Quel est le pire goût de chewing-gum imaginable ?' },
  { en: 'Why did the Tooth Fairy skip your house last time?', fr: 'Pourquoi la Petite Souris a-t-elle sauté ta maison la dernière fois ?' },
  { en: 'What do you always forget to pack for a holiday?', fr: 'Qu oublies-tu toujours de mettre dans ta valise pour les vacances ?' },
  { en: 'What is the crunchiest food you love eating loudly?', fr: 'Quel est l aliment le plus croquant que tu adores manger bruyamment ?' },
  { en: 'What is your tactic for getting the last bit out of a jar?', fr: 'Quelle est ta tactique pour récupérer le fond d un pot ?' },
  { en: 'What is the funniest thing you have ever heard someone say half asleep?', fr: 'Quelle est la chose la plus drôle que tu aies entendue de quelqu un à moitié endormi ?' },
  { en: 'What is your favourite excuse for staying up past midnight?', fr: 'Quelle est ton excuse préférée pour rester debout après minuit ?' },
  { en: 'What would you put in a luxury welcome basket for a hotel guest?', fr: 'Que mettrais-tu dans un panier de bienvenue de luxe à l hôtel ?' },
  { en: 'What is the oddest habit you have while waiting for the kettle to boil?', fr: 'Quelle est ton habitude la plus bizarre en attendant que la bouilloire chauffe ?' },
  { en: 'What is the most overpriced item at the chemist?', fr: 'Quel est l article le plus hors de prix à la pharmacie ?' },
  { en: 'How do you calm yourself down before a nervous appointment?', fr: 'Comment te calmes-tu avant un rendez-vous stressant ?' },
  { en: 'What is the boldest thing you have eaten straight from the packet?', fr: 'Quelle est la chose la plus audacieuse que tu aies mangée directement dans le paquet ?' },
  { en: 'What noise from another room annoys you the most at night?', fr: 'Quel bruit venant d une autre pièce t agace le plus la nuit ?' },
  { en: 'What would your autobiography about bad habits be titled?', fr: 'Quel serait le titre de ton autobiographie sur tes mauvaises habitudes ?' },
  { en: 'What is the strangest thing you have found in your coat pocket?', fr: 'Quelle est la chose la plus étrange que tu aies trouvée dans la poche de ton manteau ?' },
  { en: 'How do you react when someone borrows something without asking?', fr: 'Comment réagis-tu quand quelqu un t emprunte un truc sans demander ?' },
  { en: 'What is the worst drink to sip while still half asleep?', fr: 'Quelle est la pire boisson à boire en étant encore à moitié endormi ?' },
  { en: 'What is the most useless gadget you have ever bought?', fr: 'Quel est le gadget le plus inutile que tu aies jamais acheté ?' },
  { en: 'What is your go-to treat after surviving a tough Monday?', fr: 'Quelle est ta récompense préférée après avoir survécu à un lundi difficile ?' },
  { en: 'What is the weirdest thing you have ever done in your pyjamas?', fr: 'Quelle est la chose la plus bizarre que tu aies faite en pyjama ?' },
  { en: 'How do you politely tell a friend they have spinach in their teeth?', fr: 'Comment dis-tu poliment à un ami qu il a des épinards entre les dents ?' },
  { en: 'What is your biggest weakness in the supermarket bakery aisle?', fr: 'Quelle est ta plus grande faiblesse au rayon boulangerie du supermarché ?' },
  { en: 'What is the weirdest alarm sound you have ever used?', fr: 'Quelle est la sonnerie de réveil la plus étrange que tu aies utilisée ?' },
  { en: 'What is one chore you always put off until the last possible second?', fr: 'Quelle est la corvée que tu repousses toujours à la toute dernière seconde ?' },
  { en: 'What is the most suspicious reason to own six toothbrushes?', fr: 'Quelle est la raison la plus suspecte de posséder six brosses à dents ?' },
  { en: 'What is the best cure for a terrible night of sleep?', fr: 'Quel est le meilleur remède après une nuit horrible ?' },
  { en: 'What would you ban from public waiting rooms forever?', fr: 'Que bannirais-tu pour toujours des salles d attente ?' },
  { en: 'What is the cheekiest white lie you told this week?', fr: 'Quel est le petit mensonge le plus culotté que tu aies dit cette semaine ?' },
  { en: 'What is the strangest thing you have seen someone do in a queue?', fr: 'Quelle est la chose la plus étrange que tu aies vue quelqu un faire dans une file d attente ?' },
  { en: 'What is your emergency dinner when the cupboards are bare?', fr: 'Quel est ton dîner d urgence quand les placards sont vides ?' },
  { en: 'What is the most awkward small talk topic with a stranger?', fr: 'Quel est le sujet de conversation le plus gênant avec un inconnu ?' },
  { en: 'What is your secret talent that nobody ever asks to see?', fr: 'Quel est ton talent secret que personne ne demande jamais à voir ?' },
  { en: 'What is the most dramatic way to eat a biscuit?', fr: 'Quelle est la façon la plus dramatique de manger un biscuit ?' },
  { en: 'What is the worst advice you have ever been given?', fr: 'Quel est le pire conseil qu on t ait jamais donné ?' },
  { en: 'What is your favourite smell in the whole house?', fr: 'Quelle est ton odeur préférée dans toute la maison ?' },
  { en: 'What is the most ridiculous thing you have ever lost inside your own home?', fr: 'Quelle est la chose la plus ridicule que tu aies perdue chez toi ?' },
  { en: 'What would you do if the tap water suddenly tasted like lemonade?', fr: 'Que ferais-tu si l eau du robinet avait soudain le goût de limonade ?' },
  { en: 'What is your honest verdict on people who brush their teeth in the shower?', fr: 'Quel est ton avis honnête sur les gens qui se brossent les dents sous la douche ?' },
  { en: 'What is the weirdest thing you have ever done to avoid making a phone call?', fr: 'Quelle est la chose la plus bizarre que tu aies faite pour éviter de passer un appel ?' },
  { en: 'What is the ultimate guilty pleasure dessert?', fr: 'Quel est ton dessert plaisir coupable ultime ?' },
];

/* ============================================================================
 *  66 BILINGUAL SECRET SLIP-UP WORDS (SNEAKABLE YET HILARIOUS)
 * ========================================================================== */
const SLIP_WORDS = [
  { en: 'marmalade', fr: 'marmelade' },
  { en: 'badger', fr: 'blaireau' },
  { en: 'velvet', fr: 'velours' },
  { en: 'custard', fr: 'crème' },
  { en: 'pigeon', fr: 'pigeon' },
  { en: 'umbrella', fr: 'parapluie' },
  { en: 'plunger', fr: 'ventouse' },
  { en: 'trombone', fr: 'trombone' },
  { en: 'flamingo', fr: 'flamant' },
  { en: 'biscuit', fr: 'biscuit' },
  { en: 'squirrel', fr: 'écureuil' },
  { en: 'mustard', fr: 'moutarde' },
  { en: 'slippers', fr: 'pantoufles' },
  { en: 'cactus', fr: 'cactus' },
  { en: 'pirate', fr: 'pirate' },
  { en: 'pancake', fr: 'crêpe' },
  { en: 'submarine', fr: 'sous-marin' },
  { en: 'hedgehog', fr: 'hérisson' },
  { en: 'accordion', fr: 'accordéon' },
  { en: 'lobster', fr: 'homard' },
  { en: 'trolley', fr: 'chariot' },
  { en: 'waffle', fr: 'gaufre' },
  { en: 'glitter', fr: 'paillettes' },
  { en: 'pineapple', fr: 'ananas' },
  { en: 'penguin', fr: 'pingouin' },
  { en: 'sausage', fr: 'saucisse' },
  { en: 'trampoline', fr: 'trampoline' },
  { en: 'noodle', fr: 'nouille' },
  { en: 'teapot', fr: 'théière' },
  { en: 'hamster', fr: 'hamster' },
  { en: 'broccoli', fr: 'brocoli' },
  { en: 'moustache', fr: 'moustache' },
  { en: 'jellyfish', fr: 'méduse' },
  { en: 'bagpipe', fr: 'cornemuse' },
  { en: 'cinnamon', fr: 'cannelle' },
  { en: 'boomerang', fr: 'boomerang' },
  { en: 'cucumber', fr: 'concombre' },
  { en: 'kangaroo', fr: 'kangourou' },
  { en: 'lollipop', fr: 'sucette' },
  { en: 'lighthouse', fr: 'phare' },
  { en: 'pretzel', fr: 'bretzel' },
  { en: 'octopus', fr: 'pieuvre' },
  { en: 'banjo', fr: 'banjo' },
  { en: 'avocado', fr: 'avocat' },
  { en: 'parachute', fr: 'parachute' },
  { en: 'turnip', fr: 'navet' },
  { en: 'peacock', fr: 'paon' },
  { en: 'doughnut', fr: 'beignet' },
  { en: 'compass', fr: 'boussole' },
  { en: 'walrus', fr: 'morse' },
  { en: 'gravy', fr: 'sauce' },
  { en: 'lantern', fr: 'lanterne' },
  { en: 'pelican', fr: 'pélican' },
  { en: 'pickle', fr: 'cornichon' },
  { en: 'carousel', fr: 'manège' },
  { en: 'giraffe', fr: 'girafe' },
  { en: 'porridge', fr: 'bouillie' },
  { en: 'kazoo', fr: 'kazoo' },
  { en: 'alpaca', fr: 'alpaga' },
  { en: 'croissant', fr: 'croissant' },
  { en: 'snorkel', fr: 'tuba' },
  { en: 'beetroot', fr: 'betterave' },
  { en: 'flamingo', fr: 'flamant' },
  { en: 'marshmallow', fr: 'guimauve' },
  { en: 'gondola', fr: 'gondole' },
  { en: 'toffee', fr: 'caramel' },
];

// Deduplicate slip words just in case
const UNIQUE_SLIP_WORDS = SLIP_WORDS.filter(
  (item, idx, arr) => arr.findIndex((x) => x.en === item.en) === idx
);

/* ============================================================================
 *  PERSISTENT SHUFFLE-DECK QUEUES (LOCALSTORAGE)
 * ========================================================================== */
const Q_QUEUE_KEY = 'dentistschair_q_queue_v1';
const SLIP_QUEUE_KEY = 'dentistschair_slip_queue_v1';

function shuffleIndices(length) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function drawFromPersistentQueue(storageKey, totalCount, avoidIndex = -1) {
  let queue = [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        queue = parsed.filter((n) => Number.isInteger(n) && n >= 0 && n < totalCount);
      }
    }
  } catch {
    queue = [];
  }
  if (queue.length === 0) {
    queue = shuffleIndices(totalCount);
    if (avoidIndex >= 0 && queue.length > 1 && queue[0] === avoidIndex) {
      const swapIdx = 1 + Math.floor(Math.random() * (queue.length - 1));
      [queue[0], queue[swapIdx]] = [queue[swapIdx], queue[0]];
    }
  }
  const picked = queue.shift();
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
  return picked;
}

/* ============================================================================
 *  WEB AUDIO SYNTHESIZER (DRILL BUZZ + FANFARE + SNEAKY ESCAPE)
 * ========================================================================== */
function useDentistSfx() {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef(null);

  const getCtx = useCallback(() => {
    if (muted) return null;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctxRef.current) ctxRef.current = new AudioCtx();
      if (ctxRef.current.state === 'suspended') ctxRef.current.resume().catch(() => {});
      return ctxRef.current;
    } catch {
      return null;
    }
  }, [muted]);

  const playPop = useCallback(() => {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }, [getCtx]);

  const playDrillReveal = useCallback(
    (caught) => {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Brief playful dental drill whir (0.32s)
      const drill = ctx.createOscillator();
      const drillGain = ctx.createGain();
      drill.type = 'sawtooth';
      drill.frequency.setValueAtTime(340, now);
      drill.frequency.linearRampToValueAtTime(860, now + 0.16);
      drill.frequency.linearRampToValueAtTime(620, now + 0.30);
      drillGain.gain.setValueAtTime(0.045, now);
      drillGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      drill.connect(drillGain);
      drillGain.connect(ctx.destination);
      drill.start(now);
      drill.stop(now + 0.33);

      // Follow-up chord
      const notes = caught ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 369.99, 349.23, 293.66];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = caught ? 'triangle' : 'sine';
        const t0 = now + 0.34 + idx * 0.09;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.11, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.3);
      });
    },
    [getCtx]
  );

  return { muted, setMuted, playPop, playDrillReveal };
}

/* ============================================================================
 *  HELPERS
 * ========================================================================== */
function sanitizeKey(str) {
  return String(str || '')
    .trim()
    .replace(/[.#$/[\]]/g, '_');
}

function formatStr(template, vars = {}) {
  return String(template || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function normalizeForMatch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function checkSlipWordUsed(answerText, slipWordObj) {
  if (!answerText || !slipWordObj) return false;
  const normAns = normalizeForMatch(answerText);
  const enWord = normalizeForMatch(slipWordObj.en);
  const frWord = normalizeForMatch(slipWordObj.fr);
  return (enWord && normAns.includes(enWord)) || (frWord && normAns.includes(frWord));
}

function highlightSlipWord(answerText, slipWordObj) {
  if (!answerText || !slipWordObj) return answerText;
  const words = [slipWordObj.en, slipWordObj.fr].filter(Boolean);
  if (words.length === 0) return answerText;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = String(answerText).split(re);
  return parts.map((part, i) =>
    re.test(part) ? (
      <mark key={i} className="dc-slip-highlight">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

/* ============================================================================
 *  SCOPED STYLES (.dc-* BOARDROOM CLASSIC PINE & OCHRE)
 * ========================================================================== */
const STYLES = `
.dc-root {
  min-height: 100%;
  width: 100%;
  background: #14453a;
  color: #f4ebd9;
  font-family: 'Space Grotesk', 'Inter', system-ui, -apple-system, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 14px 18px 28px;
}

.dc-root * {
  box-sizing: border-box;
}

.dc-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 14px;
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 10px;
  box-shadow: 3px 3px 0 #111312;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.dc-strip-left {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  letter-spacing: 0.04em;
  font-size: 0.92rem;
}

.dc-strip-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.dc-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 700;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
}

.dc-pill-ochre {
  background: #e59f3c;
  color: #111312;
}

.dc-pill-mint {
  background: #2ec4b6;
  color: #111312;
}

.dc-pill-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.dc-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  cursor: pointer;
  box-shadow: 2px 2px 0 #111312;
}

.dc-icon-btn:active {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 #111312;
}

.dc-main {
  flex: 1;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.dc-phone-main {
  flex: 1;
  width: 100%;
  max-width: 520px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dc-paper {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #111312;
  padding: 20px 22px;
}

.dc-paper-dark {
  background: #0d3129;
  color: #f4ebd9;
  border: 3px solid #111312;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #111312;
  padding: 18px 20px;
}

.dc-question-label {
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #14453a;
  margin-bottom: 6px;
}

.dc-question-text {
  font-size: clamp(1.35rem, 2.6vw, 2.05rem);
  font-weight: 800;
  line-height: 1.22;
  color: #111312;
  margin: 0;
}

.dc-phone-question {
  font-size: 1.12rem;
  font-weight: 800;
  line-height: 1.3;
  color: #111312;
  margin: 0;
}

.dc-role-card {
  border: 3px solid #111312;
  border-radius: 14px;
  box-shadow: 4px 4px 0 #111312;
  padding: 16px 18px;
}

.dc-role-clean {
  background: #2ec4b6;
  color: #111312;
}

.dc-role-cavity {
  background: #d64545;
  color: #f4ebd9;
}

.dc-role-dentist {
  background: #e59f3c;
  color: #111312;
}

.dc-role-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 1.05rem;
  font-weight: 900;
  letter-spacing: 0.04em;
  margin-bottom: 6px;
}

.dc-secret-box {
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 2px dashed #111312;
  background: #f4ebd9;
  color: #111312;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}

.dc-secret-label {
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #d64545;
}

.dc-secret-word {
  font-size: 1.45rem;
  font-weight: 900;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: #111312;
}

.dc-textarea {
  width: 100%;
  min-height: 104px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 3px solid #111312;
  background: #ffffff;
  color: #111312;
  font-family: inherit;
  font-size: 16px;
  line-height: 1.4;
  resize: vertical;
  outline: none;
}

.dc-textarea:focus {
  box-shadow: 0 0 0 3px #e59f3c;
}

.dc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px 18px;
  border-radius: 10px;
  border: 3px solid #111312;
  background: #e59f3c;
  color: #111312;
  font-family: inherit;
  font-size: 0.98rem;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 4px 4px 0 #111312;
  transition: transform 0.08s ease;
}

.dc-btn:hover:not(:disabled) {
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0 #111312;
}

.dc-btn:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 #111312;
}

.dc-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dc-btn-secondary {
  background: #f4ebd9;
  color: #111312;
}

.dc-btn-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.dc-btn-full {
  width: 100%;
}

.dc-status-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.dc-player-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 13px;
  border-radius: 10px;
  border: 2px solid #111312;
  background: #14453a;
  color: #f4ebd9;
  font-weight: 700;
  font-size: 0.92rem;
}

.dc-player-chip-done {
  background: #2ec4b6;
  color: #111312;
}

.dc-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid #111312;
  flex-shrink: 0;
}

.dc-answers-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
}

.dc-answer-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #111312;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}

.dc-answer-card.dc-tilt-left {
  transform: rotate(-0.6deg);
}

.dc-answer-card.dc-tilt-right {
  transform: rotate(0.6deg);
}

.dc-answer-card:hover {
  transform: translateY(-2px);
  box-shadow: 6px 6px 0 #111312;
}

.dc-answer-card-selected {
  outline: 4px solid #e59f3c;
  background: #fff9ec;
}

.dc-answer-card-static {
  cursor: default;
}

.dc-answer-card-static:hover {
  transform: none;
  box-shadow: 5px 5px 0 #111312;
}

.dc-answer-author {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-weight: 800;
  font-size: 0.95rem;
  border-bottom: 2px solid rgba(17, 19, 18, 0.14);
  padding-bottom: 8px;
}

.dc-answer-body {
  font-size: 1.06rem;
  font-weight: 600;
  line-height: 1.4;
  color: #111312;
  word-break: break-word;
}

.dc-slip-highlight {
  background: #e59f3c;
  color: #111312;
  padding: 1px 5px;
  border-radius: 5px;
  font-weight: 900;
}

.dc-reveal-banner {
  padding: 18px 22px;
  border-radius: 14px;
  border: 3px solid #111312;
  box-shadow: 5px 5px 0 #111312;
  text-align: center;
}

.dc-reveal-caught {
  background: #2ec4b6;
  color: #111312;
}

.dc-reveal-escaped {
  background: #d64545;
  color: #f4ebd9;
}

.dc-reveal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}

.dc-standings-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dc-standing-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 14px;
  border-radius: 10px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  font-weight: 700;
}

.dc-podium-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 14px;
  margin: 10px 0;
}

.dc-podium-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 14px;
  box-shadow: 5px 5px 0 #111312;
  padding: 18px 16px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.dc-podium-first {
  background: #e59f3c;
}

.dc-reactions-wrap {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 6px;
}

.dc-actions-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
`;

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function DentistsChair({
  role,
  roomCode,
  players = [],
  me,
  settings = {},
  lang = 'en',
  onAwardPoints,
  renderReactions,
}) {
  // Hoist core identity & room values at the very top (never inside conditional branches)
  const isHost = role === 'host';
  const myId = sanitizeKey(me?.id || me?.name || '');
  const cleanRoom = useMemo(() => sanitizeKey(roomCode || 'ROOM').toUpperCase(), [roomCode]);
  const copy = UI[lang] || UI.en;

  const totalRounds = Number(settings?.rounds) || 5;
  const checkupTimerSetting =
    settings?.timerSeconds !== undefined ? Number(settings.timerSeconds) : 45;

  const activePlayers = useMemo(() => {
    const list = Array.isArray(players) ? players : [];
    const seen = new Set();
    return list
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

  const { muted, setMuted, playPop, playDrillReveal } = useDentistSfx();

  // Firebase state
  const [gameState, setGameState] = useState(null);
  const [myPrivateRole, setMyPrivateRole] = useState(null);

  // Local phone UI state
  const [answerDraft, setAnswerDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [localSubmittedRound, setLocalSubmittedRound] = useState(0);
  const [hideSecret, setHideSecret] = useState(false);
  const [selectedSuspectId, setSelectedSuspectId] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Refs for host lifecycle and deduplication
  const gameStateRef = useRef(null);
  const privateAnswersRef = useRef({});
  const privateCavityRef = useRef({ cavityId: '', slipWordIndex: 0 });
  const initTriggeredRef = useRef(false);
  const currentGameIdRef = useRef('');
  const awardedGameIdRef = useRef('');
  const lastRevealKeyRef = useRef('');
  const activePlayersRef = useRef(activePlayers);

  useEffect(() => {
    activePlayersRef.current = activePlayers;
  }, [activePlayers]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // 1-second ticker for countdown timers
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to public game state
  useEffect(() => {
    if (!cleanRoom) return undefined;
    const stateRef = ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`);
    const unsub = onValue(stateRef, (snap) => {
      const val = snap.val();
      setGameState(val || null);
    });
    return () => unsub();
  }, [cleanRoom]);

  // Subscribe to my own spoiler-free private role node (phones only)
  useEffect(() => {
    if (!cleanRoom || isHost || !myId) return undefined;
    const myRoleRef = ref(db, `lobbies/${cleanRoom}/games/dentistschair/roles/${myId}`);
    const unsub = onValue(myRoleRef, (snap) => {
      setMyPrivateRole(snap.val() || null);
    });
    return () => unsub();
  }, [cleanRoom, isHost, myId]);

  // Reset local draft / selection whenever round or phase changes
  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === 'CHECKUP') {
      if (localSubmittedRound !== gameState.round) {
        setAnswerDraft('');
        setSending(false);
      }
      setSelectedSuspectId('');
      setHideSecret(false);
    }
  }, [gameState?.round, gameState?.phase, localSubmittedRound]);

  // Play reveal SFX once per round reveal
  useEffect(() => {
    if (!gameState || gameState.phase !== 'ROUND_REVEAL' || !gameState.reveal) return;
    const key = `${gameState.gameId}_${gameState.round}`;
    if (lastRevealKeyRef.current !== key) {
      lastRevealKeyRef.current = key;
      playDrillReveal(Boolean(gameState.reveal.caught));
    }
  }, [gameState, playDrillReveal]);

  // Award lobby scoreboard points strictly once per gameId on GAME_OVER (host only)
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'GAME_OVER') return;
    const gid = gameState.gameId || '';
    if (!gid || awardedGameIdRef.current === gid) return;
    awardedGameIdRef.current = gid;

    if (typeof onAwardPoints === 'function') {
      const roster = Array.isArray(gameState.playerRoster) ? gameState.playerRoster : [];
      const scores = gameState.scores || {};
      const maxScore = Math.max(0, ...roster.map((p) => Number(scores[p.id] || 0)));
      const entries = roster.map((p) => {
        const pts = Number(scores[p.id] || 0);
        return {
          name: p.name,
          color: p.color || '#e59f3c',
          points: pts,
          win: maxScore > 0 && pts === maxScore,
        };
      });
      onAwardPoints(entries);
    }
  }, [isHost, gameState, onAwardPoints]);

  /* --------------------------------------------------------------------------
   *  HOST: START / ADVANCE ROUNDS
   * ------------------------------------------------------------------------ */
  const startRound = useCallback(
    async ({
      gameId,
      roundNum,
      roster,
      scores,
      stats,
      avoidQuestionIdx = -1,
      avoidSlipIdx = -1,
    }) => {
      if (!isHost || !cleanRoom || roster.length === 0) return;

      const dentistIdx = (roundNum - 1) % roster.length;
      const dentist = roster[dentistIdx];
      const patients = roster.filter((p) => p.id !== dentist.id);

      // Pick 1 Hidden Cavity among patients (if only 1 player somehow, fallback safely)
      const cavityPatient =
        patients.length > 0
          ? patients[Math.floor(Math.random() * patients.length)]
          : dentist;

      const questionIndex = drawFromPersistentQueue(
        Q_QUEUE_KEY,
        QUESTIONS.length,
        avoidQuestionIdx
      );
      const slipWordIndex = drawFromPersistentQueue(
        SLIP_QUEUE_KEY,
        UNIQUE_SLIP_WORDS.length,
        avoidSlipIdx
      );

      privateAnswersRef.current = {};
      privateCavityRef.current = {
        cavityId: cavityPatient.id,
        slipWordIndex,
      };

      const rolesPayload = {};
      roster.forEach((p) => {
        if (p.id === dentist.id) {
          rolesPayload[p.id] = {
            round: roundNum,
            role: 'dentist',
            slipWordIndex: null,
          };
        } else if (p.id === cavityPatient.id) {
          rolesPayload[p.id] = {
            round: roundNum,
            role: 'cavity',
            slipWordIndex,
          };
        } else {
          rolesPayload[p.id] = {
            round: roundNum,
            role: 'clean',
            slipWordIndex: null,
          };
        }
      });

      const timerEndsAt =
        checkupTimerSetting > 0 ? Date.now() + checkupTimerSetting * 1000 : 0;

      const nextState = {
        gameId,
        phase: 'CHECKUP',
        round: roundNum,
        totalRounds,
        dentistId: dentist.id,
        dentistName: dentist.name,
        dentistColor: dentist.color,
        patientIds: patients.map((p) => p.id),
        questionIndex,
        timerEndsAt,
        interrogateEndsAt: 0,
        submittedIds: {},
        answers: {},
        accusedId: '',
        reveal: null,
        scores,
        stats,
        playerRoster: roster,
      };

      // Write private roles first, clear old inbox, then publish state
      await set(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/roles`),
        sanitizeForRtdb(rolesPayload)
      );
      await remove(ref(db, `lobbies/${cleanRoom}/games/dentistschair/inbox`));
      await set(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
        sanitizeForRtdb(nextState)
      );
    },
    [isHost, cleanRoom, checkupTimerSetting, totalRounds]
  );

  const startNewGame = useCallback(async () => {
    if (!isHost || !cleanRoom) return;
    const roster = activePlayersRef.current;
    if (roster.length === 0) return;

    const newGameId = `dc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    currentGameIdRef.current = newGameId;

    const initialScores = {};
    const initialStats = {};
    roster.forEach((p) => {
      initialScores[p.id] = 0;
      initialStats[p.id] = { catches: 0, escapes: 0 };
    });

    await startRound({
      gameId: newGameId,
      roundNum: 1,
      roster,
      scores: initialScores,
      stats: initialStats,
    });
  }, [isHost, cleanRoom, startRound]);

  // Auto-start game once host mounts and players are present
  useEffect(() => {
    if (!isHost || !cleanRoom) return;
    if (activePlayers.length === 0) return;
    if (initTriggeredRef.current) return;
    initTriggeredRef.current = true;
    startNewGame();
  }, [isHost, cleanRoom, activePlayers.length, startNewGame]);

  const moveToInterrogation = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !cleanRoom || !st || st.phase !== 'CHECKUP') return;

    const patientIds = Array.isArray(st.patientIds) ? st.patientIds : [];
    const revealedAnswers = {};
    patientIds.forEach((pid) => {
      revealedAnswers[pid] = privateAnswersRef.current[pid] || '';
    });

    const nextState = {
      ...st,
      phase: 'INTERROGATION',
      answers: revealedAnswers,
      interrogateEndsAt: Date.now() + 45 * 1000,
    };

    await set(
      ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
      sanitizeForRtdb(nextState)
    );
  }, [isHost, cleanRoom]);

  const resolveAccusation = useCallback(
    async (accusedId) => {
      const st = gameStateRef.current;
      if (!isHost || !cleanRoom || !st || st.phase !== 'INTERROGATION') return;
      if (!accusedId) return;

      const roster = Array.isArray(st.playerRoster) ? st.playerRoster : [];
      const { cavityId, slipWordIndex } = privateCavityRef.current;
      const cavityPlayer = roster.find((p) => p.id === cavityId) || {
        id: cavityId,
        name: 'Unknown',
        color: '#d64545',
      };
      const accusedPlayer = roster.find((p) => p.id === accusedId) || {
        id: accusedId,
        name: 'Unknown',
        color: '#e59f3c',
      };

      const caught = accusedId === cavityId;
      const nextScores = { ...(st.scores || {}) };
      const nextStats = {};
      roster.forEach((p) => {
        nextStats[p.id] = {
          catches: Number(st.stats?.[p.id]?.catches || 0),
          escapes: Number(st.stats?.[p.id]?.escapes || 0),
        };
      });

      const roundPoints = {};
      roster.forEach((p) => {
        roundPoints[p.id] = 0;
      });

      if (caught) {
        roundPoints[st.dentistId] = 200;
        nextScores[st.dentistId] = Number(nextScores[st.dentistId] || 0) + 200;
        if (nextStats[st.dentistId]) nextStats[st.dentistId].catches += 1;

        (st.patientIds || []).forEach((pid) => {
          if (pid !== cavityId) {
            roundPoints[pid] = 100;
            nextScores[pid] = Number(nextScores[pid] || 0) + 100;
          }
        });
      } else {
        roundPoints[cavityId] = 250;
        nextScores[cavityId] = Number(nextScores[cavityId] || 0) + 250;
        if (nextStats[cavityId]) nextStats[cavityId].escapes += 1;
      }

      const cavityAnswer = (st.answers && st.answers[cavityId]) || '';
      const usedSlipWord = checkSlipWordUsed(
        cavityAnswer,
        UNIQUE_SLIP_WORDS[slipWordIndex]
      );

      const nextState = {
        ...st,
        phase: 'ROUND_REVEAL',
        accusedId,
        scores: nextScores,
        stats: nextStats,
        reveal: {
          caught,
          accusedId: accusedPlayer.id,
          accusedName: accusedPlayer.name,
          accusedColor: accusedPlayer.color,
          cavityId: cavityPlayer.id,
          cavityName: cavityPlayer.name,
          cavityColor: cavityPlayer.color,
          slipWordIndex,
          usedSlipWord,
          roundPoints,
        },
      };

      await set(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
        sanitizeForRtdb(nextState)
      );
    },
    [isHost, cleanRoom]
  );

  const handleSwapQuestion = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !cleanRoom || !st || st.phase !== 'CHECKUP') return;
    const nextQ = drawFromPersistentQueue(Q_QUEUE_KEY, QUESTIONS.length, st.questionIndex);
    const timerEndsAt =
      checkupTimerSetting > 0 ? Date.now() + checkupTimerSetting * 1000 : 0;
    await set(
      ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
      sanitizeForRtdb({
        ...st,
        questionIndex: nextQ,
        timerEndsAt,
      })
    );
  }, [isHost, cleanRoom, checkupTimerSetting]);

  const handleNextRound = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !cleanRoom || !st) return;

    if (st.round >= st.totalRounds) {
      await set(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
        sanitizeForRtdb({
          ...st,
          phase: 'GAME_OVER',
        })
      );
      return;
    }

    await startRound({
      gameId: st.gameId,
      roundNum: st.round + 1,
      roster: st.playerRoster || activePlayersRef.current,
      scores: st.scores || {},
      stats: st.stats || {},
      avoidQuestionIdx: st.questionIndex,
      avoidSlipIdx: privateCavityRef.current.slipWordIndex,
    });
  }, [isHost, cleanRoom, startRound]);

  // Host inbox listener for phone submissions & dentist accusations
  useEffect(() => {
    if (!isHost || !cleanRoom) return undefined;
    const inboxRef = ref(db, `lobbies/${cleanRoom}/games/dentistschair/inbox`);
    const unsub = onChildAdded(inboxRef, async (snap) => {
      const msg = snap.val();
      const key = snap.key;
      if (!msg || !key) return;

      // Always clean up processed message
      remove(ref(db, `lobbies/${cleanRoom}/games/dentistschair/inbox/${key}`)).catch(() => {});

      const st = gameStateRef.current;
      if (!st) return;

      if (msg.type === 'SUBMIT_ANSWER' && st.phase === 'CHECKUP') {
        if (Number(msg.round) !== Number(st.round)) return;
        const pid = sanitizeKey(msg.playerId);
        const patientIds = Array.isArray(st.patientIds) ? st.patientIds : [];
        if (!patientIds.includes(pid)) return;

        privateAnswersRef.current[pid] = String(msg.text || '').trim().slice(0, 220);
        playPop();

        const nextSubmitted = { ...(st.submittedIds || {}), [pid]: true };
        const allDone =
          patientIds.length > 0 && patientIds.every((id) => Boolean(nextSubmitted[id]));

        if (allDone) {
          const revealedAnswers = {};
          patientIds.forEach((id) => {
            revealedAnswers[id] = privateAnswersRef.current[id] || '';
          });
          await set(
            ref(db, `lobbies/${cleanRoom}/games/dentistschair/state`),
            sanitizeForRtdb({
              ...st,
              submittedIds: nextSubmitted,
              phase: 'INTERROGATION',
              answers: revealedAnswers,
              interrogateEndsAt: Date.now() + 45 * 1000,
            })
          );
        } else {
          await set(
            ref(db, `lobbies/${cleanRoom}/games/dentistschair/state/submittedIds`),
            sanitizeForRtdb(nextSubmitted)
          );
        }
      } else if (msg.type === 'ACCUSE_PATIENT' && st.phase === 'INTERROGATION') {
        if (Number(msg.round) !== Number(st.round)) return;
        const senderId = sanitizeKey(msg.playerId);
        if (senderId !== st.dentistId) return;
        const suspectId = sanitizeKey(msg.suspectId);
        if ((st.patientIds || []).includes(suspectId)) {
          await resolveAccusation(suspectId);
        }
      }
    });

    return () => unsub();
  }, [isHost, cleanRoom, playPop, resolveAccusation]);

  // Auto-advance CHECKUP when timer reaches 0 (host only)
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'CHECKUP') return;
    if (!gameState.timerEndsAt || gameState.timerEndsAt <= 0) return;
    if (nowMs >= gameState.timerEndsAt) {
      moveToInterrogation();
    }
  }, [isHost, gameState, nowMs, moveToInterrogation]);

  /* --------------------------------------------------------------------------
   *  PHONE ACTIONS
   * ------------------------------------------------------------------------ */
  const sendAnswerFromPhone = async () => {
    if (!gameState || !myId || sending) return;
    const trimmed = answerDraft.trim();
    if (!trimmed) return;
    setSending(true);
    try {
      await push(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/inbox`),
        sanitizeForRtdb({
          type: 'SUBMIT_ANSWER',
          round: gameState.round,
          playerId: myId,
          text: trimmed.slice(0, 220),
          ts: Date.now(),
        })
      );
      setLocalSubmittedRound(gameState.round);
    } finally {
      setSending(false);
    }
  };

  const sendAccusationFromPhone = async () => {
    if (!gameState || !myId || !selectedSuspectId || sending) return;
    setSending(true);
    try {
      await push(
        ref(db, `lobbies/${cleanRoom}/games/dentistschair/inbox`),
        sanitizeForRtdb({
          type: 'ACCUSE_PATIENT',
          round: gameState.round,
          playerId: myId,
          suspectId: selectedSuspectId,
          ts: Date.now(),
        })
      );
    } finally {
      setSending(false);
    }
  };

  /* --------------------------------------------------------------------------
   *  DERIVED DISPLAY VALUES
   * ------------------------------------------------------------------------ */
  const roster = useMemo(
    () => (Array.isArray(gameState?.playerRoster) ? gameState.playerRoster : activePlayers),
    [gameState?.playerRoster, activePlayers]
  );

  const sortedStandings = useMemo(() => {
    const scores = gameState?.scores || {};
    return [...roster].sort((a, b) => Number(scores[b.id] || 0) - Number(scores[a.id] || 0));
  }, [roster, gameState?.scores]);

  const currentQuestion =
    gameState && Number.isInteger(gameState.questionIndex)
      ? QUESTIONS[gameState.questionIndex % QUESTIONS.length]
      : QUESTIONS[0];

  const checkupSecondsLeft =
    gameState?.phase === 'CHECKUP' && gameState?.timerEndsAt > 0
      ? Math.max(0, Math.ceil((gameState.timerEndsAt - nowMs) / 1000))
      : null;

  const interrogateSecondsLeft =
    gameState?.phase === 'INTERROGATION' && gameState?.interrogateEndsAt > 0
      ? Math.max(0, Math.ceil((gameState.interrogateEndsAt - nowMs) / 1000))
      : null;

  const patientRoster = useMemo(() => {
    const ids = Array.isArray(gameState?.patientIds) ? gameState.patientIds : [];
    return ids
      .map((id) => roster.find((p) => p.id === id))
      .filter(Boolean);
  }, [gameState?.patientIds, roster]);

  /* --------------------------------------------------------------------------
   *  WAITING FOR PLAYERS / INITIAL STATE
   * ------------------------------------------------------------------------ */
  if (!gameState) {
    return (
      <div className="dc-root">
        <style>{STYLES}</style>
        <div className="dc-strip">
          <div className="dc-strip-left">
            <Stethoscope size={18} />
            <span>{copy.title}</span>
          </div>
          <div className="dc-strip-right">
            <span className="dc-pill">{cleanRoom}</span>
          </div>
        </div>
        <div className={isHost ? 'dc-main' : 'dc-phone-main'}>
          <div className="dc-paper" style={{ textAlign: 'center', padding: '36px 24px' }}>
            <Stethoscope size={42} style={{ marginBottom: 12, color: '#14453a' }} />
            <h2 style={{ margin: '0 0 8px', fontSize: '1.4rem', fontWeight: 900 }}>
              {isHost ? copy.waitingForPlayers : copy.waitingForHost}
            </h2>
            <p style={{ margin: 0, opacity: 0.78, fontWeight: 600 }}>
              {copy.needMorePlayers}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   *  TOP STATUS STRIP (SINGLE SLIM BAR, NO DOUBLE TOP BAR)
   * ------------------------------------------------------------------------ */
  const renderStatusStrip = () => (
    <div className="dc-strip">
      <div className="dc-strip-left">
        <Stethoscope size={18} />
        <span>{copy.title}</span>
        <span className="dc-pill dc-pill-ochre">
          {copy.round} {gameState.round}/{gameState.totalRounds}
        </span>
      </div>
      <div className="dc-strip-right">
        {gameState.phase !== 'GAME_OVER' && (
          <span className="dc-pill dc-pill-mint">
            <Stethoscope size={14} />
            {formatStr(copy.dentistTag, { name: gameState.dentistName })}
          </span>
        )}
        {checkupSecondsLeft !== null && (
          <span
            className={`dc-pill ${checkupSecondsLeft <= 10 ? 'dc-pill-crimson' : ''}`}
          >
            <Clock size={14} />
            {checkupSecondsLeft}s
          </span>
        )}
        {interrogateSecondsLeft !== null && (
          <span
            className={`dc-pill ${interrogateSecondsLeft <= 10 ? 'dc-pill-crimson' : ''}`}
          >
            <Clock size={14} />
            {interrogateSecondsLeft}s
          </span>
        )}
        {isHost && (
          <button
            type="button"
            className="dc-icon-btn"
            onClick={() => setMuted((m) => !m)}
            title={muted ? copy.soundOff : copy.soundOn}
            aria-label={muted ? copy.soundOff : copy.soundOn}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        )}
      </div>
    </div>
  );

  /* ==========================================================================
   *  HOST (THE BIG SCREEN) VIEWS
   * ======================================================================== */
  if (isHost) {
    const submittedMap = gameState.submittedIds || {};
    const submittedCount = patientRoster.filter((p) => Boolean(submittedMap[p.id])).length;

    return (
      <div className="dc-root">
        <style>{STYLES}</style>
        {renderStatusStrip()}

        <div className="dc-main">
          {/* PHASE 1: CHECKUP */}
          {gameState.phase === 'CHECKUP' && (
            <>
              <div className="dc-paper">
                <div className="dc-question-label">{copy.checkupQuestionLabel}</div>
                <h1 className="dc-question-text">
                  {lang === 'fr' ? currentQuestion.fr : currentQuestion.en}
                </h1>
              </div>

              <div className="dc-paper-dark">
                <div className="dc-actions-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Users size={18} />
                    <strong>
                      {copy.answersIn}: {submittedCount} / {patientRoster.length}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="dc-btn dc-btn-secondary"
                      onClick={handleSwapQuestion}
                    >
                      <RefreshCw size={16} />
                      {copy.newQuestion}
                    </button>
                    <button
                      type="button"
                      className="dc-btn"
                      onClick={moveToInterrogation}
                    >
                      <Search size={16} />
                      {copy.startInterrogation}
                    </button>
                  </div>
                </div>

                <div className="dc-status-grid">
                  {patientRoster.map((p) => {
                    const done = Boolean(submittedMap[p.id]);
                    return (
                      <div
                        key={p.id}
                        className={`dc-player-chip ${done ? 'dc-player-chip-done' : ''}`}
                      >
                        <span className="dc-dot" style={{ background: p.color }} />
                        <span>{p.name}</span>
                        {done && <Check size={15} />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* PHASE 2: INTERROGATION */}
          {gameState.phase === 'INTERROGATION' && (
            <>
              <div className="dc-paper">
                <div className="dc-actions-row" style={{ marginBottom: 8 }}>
                  <span className="dc-question-label" style={{ marginBottom: 0 }}>
                    {copy.interrogationHeader}
                  </span>
                  <span className="dc-pill dc-pill-ochre">
                    {copy.interrogateTimerLabel}: {interrogateSecondsLeft ?? 0}s
                  </span>
                </div>
                <h1 className="dc-question-text" style={{ marginBottom: 10 }}>
                  {lang === 'fr' ? currentQuestion.fr : currentQuestion.en}
                </h1>
                <p style={{ margin: 0, fontWeight: 700, color: '#14453a' }}>
                  {formatStr(copy.interrogationBigSub, { name: gameState.dentistName })}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', opacity: 0.72 }}>
                  {copy.hostClickHint}
                </p>
              </div>

              <div className="dc-answers-grid">
                {patientRoster.map((p, idx) => {
                  const ans = (gameState.answers && gameState.answers[p.id]) || '';
                  const tiltClass = idx % 2 === 0 ? 'dc-tilt-left' : 'dc-tilt-right';
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`dc-answer-card ${tiltClass}`}
                      onClick={() => resolveAccusation(p.id)}
                    >
                      <div className="dc-answer-author">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <span className="dc-dot" style={{ background: p.color }} />
                          {p.name}
                        </span>
                        <span className="dc-pill" style={{ fontSize: '0.72rem' }}>
                          {copy.putInChair}
                        </span>
                      </div>
                      <div className="dc-answer-body">
                        {ans || <em style={{ opacity: 0.6 }}>{copy.noAnswerSubmitted}</em>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* PHASE 3: ROUND REVEAL */}
          {gameState.phase === 'ROUND_REVEAL' && gameState.reveal && (
            <>
              <div
                className={`dc-reveal-banner ${
                  gameState.reveal.caught ? 'dc-reveal-caught' : 'dc-reveal-escaped'
                }`}
              >
                <h1 style={{ margin: '0 0 6px', fontSize: '2rem', fontWeight: 900 }}>
                  {gameState.reveal.caught
                    ? copy.revealCaughtHeader
                    : copy.revealEscapedHeader}
                </h1>
                <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                  {gameState.reveal.caught
                    ? formatStr(copy.caughtSummary, {
                        dentist: gameState.dentistName,
                        cavity: gameState.reveal.cavityName,
                      })
                    : formatStr(copy.escapedSummary, {
                        dentist: gameState.dentistName,
                        accused: gameState.reveal.accusedName,
                        cavity: gameState.reveal.cavityName,
                      })}
                </p>
              </div>

              <div className="dc-reveal-grid">
                <div className="dc-paper">
                  <div className="dc-question-label">{copy.putInChairLabel}</div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: '1.3rem',
                      fontWeight: 900,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      className="dc-dot"
                      style={{ background: gameState.reveal.accusedColor }}
                    />
                    {gameState.reveal.accusedName}
                  </div>
                  <div className="dc-answer-body" style={{ fontSize: '0.96rem', opacity: 0.85 }}>
                    {(gameState.answers && gameState.answers[gameState.reveal.accusedId]) ||
                      copy.noAnswerSubmitted}
                  </div>
                </div>

                <div className="dc-paper" style={{ background: '#fff7e6' }}>
                  <div className="dc-question-label" style={{ color: '#d64545' }}>
                    {copy.actualCavityLabel}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 10,
                        fontSize: '1.3rem',
                        fontWeight: 900,
                      }}
                    >
                      <span
                        className="dc-dot"
                        style={{ background: gameState.reveal.cavityColor }}
                      />
                      {gameState.reveal.cavityName}
                    </span>
                    <span
                      className={`dc-pill ${
                        gameState.reveal.usedSlipWord ? 'dc-pill-mint' : 'dc-pill-crimson'
                      }`}
                    >
                      {gameState.reveal.usedSlipWord
                        ? copy.slippedInBadge
                        : copy.missedWordBadge}
                    </span>
                  </div>

                  <div className="dc-secret-box" style={{ marginTop: 6, marginBottom: 10 }}>
                    <span className="dc-secret-label">{copy.secretWordWas}</span>
                    <span className="dc-secret-word">
                      {lang === 'fr'
                        ? UNIQUE_SLIP_WORDS[gameState.reveal.slipWordIndex]?.fr
                        : UNIQUE_SLIP_WORDS[gameState.reveal.slipWordIndex]?.en}
                    </span>
                  </div>

                  <div className="dc-answer-body" style={{ fontSize: '0.98rem' }}>
                    {highlightSlipWord(
                      (gameState.answers && gameState.answers[gameState.reveal.cavityId]) ||
                        copy.noAnswerSubmitted,
                      UNIQUE_SLIP_WORDS[gameState.reveal.slipWordIndex]
                    )}
                  </div>
                </div>
              </div>

              <div className="dc-paper-dark">
                <div className="dc-actions-row" style={{ marginBottom: 12 }}>
                  <strong style={{ fontSize: '1.05rem' }}>{copy.liveStandings}</strong>
                  <button type="button" className="dc-btn" onClick={handleNextRound}>
                    {gameState.round >= gameState.totalRounds
                      ? copy.finalPodium
                      : copy.nextRound}
                    <ChevronRight size={18} />
                  </button>
                </div>
                <div className="dc-standings-list">
                  {sortedStandings.map((p, idx) => {
                    const gained = Number(gameState.reveal?.roundPoints?.[p.id] || 0);
                    return (
                      <div key={p.id} className="dc-standing-row">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ width: 22, opacity: 0.65 }}>#{idx + 1}</span>
                          <span className="dc-dot" style={{ background: p.color }} />
                          <span>{p.name}</span>
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                          {gained > 0 && (
                            <span className="dc-pill dc-pill-mint">+{gained}</span>
                          )}
                          <strong>
                            {Number(gameState.scores?.[p.id] || 0)} {copy.pts}
                          </strong>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* PHASE 4: GAME OVER */}
          {gameState.phase === 'GAME_OVER' && (
            <>
              <div className="dc-paper" style={{ textAlign: 'center' }}>
                <Trophy size={40} style={{ color: '#e59f3c', marginBottom: 6 }} />
                <h1 style={{ margin: '0 0 4px', fontSize: '2.1rem', fontWeight: 900 }}>
                  {copy.gameOver}
                </h1>
                <div className="dc-question-label" style={{ marginBottom: 14 }}>
                  {copy.podiumTitle}
                </div>

                <div className="dc-podium-grid">
                  {sortedStandings.slice(0, 3).map((p, idx) => (
                    <div
                      key={p.id}
                      className={`dc-podium-card ${idx === 0 ? 'dc-podium-first' : ''}`}
                    >
                      {idx === 0 ? <Crown size={28} /> : <Award size={24} />}
                      <div style={{ fontSize: '0.82rem', fontWeight: 800 }}>#{idx + 1}</div>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: '1.25rem',
                          fontWeight: 900,
                        }}
                      >
                        <span className="dc-dot" style={{ background: p.color }} />
                        {p.name}
                      </div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                        {Number(gameState.scores?.[p.id] || 0)} {copy.pts}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Superlatives */}
                {(() => {
                  const bestDentist = [...roster].sort(
                    (a, b) =>
                      Number(gameState.stats?.[b.id]?.catches || 0) -
                      Number(gameState.stats?.[a.id]?.catches || 0)
                  )[0];
                  const bestCavity = [...roster].sort(
                    (a, b) =>
                      Number(gameState.stats?.[b.id]?.escapes || 0) -
                      Number(gameState.stats?.[a.id]?.escapes || 0)
                  )[0];
                  return (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                        marginTop: 12,
                        marginBottom: 18,
                      }}
                    >
                      {bestDentist && Number(gameState.stats?.[bestDentist.id]?.catches || 0) > 0 && (
                        <span className="dc-pill dc-pill-mint">
                          <Stethoscope size={14} />
                          {copy.sharpestDentist}: {bestDentist.name} (
                          {gameState.stats[bestDentist.id].catches} {copy.catchesLabel})
                        </span>
                      )}
                      {bestCavity && Number(gameState.stats?.[bestCavity.id]?.escapes || 0) > 0 && (
                        <span className="dc-pill dc-pill-crimson">
                          <AlertTriangle size={14} />
                          {copy.masterOfDecay}: {bestCavity.name} (
                          {gameState.stats[bestCavity.id].escapes} {copy.escapesLabel})
                        </span>
                      )}
                    </div>
                  );
                })()}

                <button type="button" className="dc-btn" onClick={startNewGame}>
                  <RotateCcw size={18} />
                  {copy.playAgain}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  PHONE (PLAYER) VIEWS
   * ======================================================================== */
  const isDentist = myId && gameState.dentistId === myId;
  const roleForCurrentRound =
    myPrivateRole && Number(myPrivateRole.round) === Number(gameState.round)
      ? myPrivateRole.role
      : isDentist
      ? 'dentist'
      : 'clean';
  const isCavity = roleForCurrentRound === 'cavity';
  const mySlipWordObj =
    isCavity && Number.isInteger(myPrivateRole?.slipWordIndex)
      ? UNIQUE_SLIP_WORDS[myPrivateRole.slipWordIndex % UNIQUE_SLIP_WORDS.length]
      : null;

  const mySubmitted =
    Boolean(gameState.submittedIds?.[myId]) || localSubmittedRound === gameState.round;
  const myScore = Number(gameState.scores?.[myId] || 0);
  const myRank = Math.max(1, sortedStandings.findIndex((p) => p.id === myId) + 1);
  const submittedCount = patientRoster.filter((p) => Boolean(gameState.submittedIds?.[p.id])).length;

  return (
    <div className="dc-root">
      <style>{STYLES}</style>
      {renderStatusStrip()}

      <div className="dc-phone-main">
        {/* PHONE PHASE 1: CHECKUP */}
        {gameState.phase === 'CHECKUP' && (
          <>
            <div className="dc-paper">
              <div className="dc-question-label">{copy.checkupQuestionLabel}</div>
              <p className="dc-phone-question">
                {lang === 'fr' ? currentQuestion.fr : currentQuestion.en}
              </p>
            </div>

            {isDentist ? (
              <div className="dc-role-card dc-role-dentist">
                <div className="dc-role-title">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Stethoscope size={20} />
                    {copy.youAreDentist}
                  </span>
                </div>
                <p style={{ margin: '0 0 12px', fontWeight: 600, fontSize: '0.94rem' }}>
                  {copy.dentistWaitSub}
                </p>
                <div className="dc-pill">
                  <Users size={14} />
                  {copy.answersIn}: {submittedCount} / {patientRoster.length}
                </div>
              </div>
            ) : (
              <>
                <div
                  className={`dc-role-card ${
                    isCavity ? 'dc-role-cavity' : 'dc-role-clean'
                  }`}
                >
                  <div className="dc-role-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {isCavity ? <AlertTriangle size={20} /> : <Sparkles size={20} />}
                      {isCavity ? copy.hiddenCavity : copy.sparklingClean}
                    </span>
                    {isCavity && (
                      <button
                        type="button"
                        className="dc-pill"
                        style={{ cursor: 'pointer', fontSize: '0.75rem' }}
                        onClick={() => setHideSecret((h) => !h)}
                      >
                        {hideSecret ? <Eye size={13} /> : <EyeOff size={13} />}
                        {hideSecret ? copy.showSecret : copy.hideSecret}
                      </button>
                    )}
                  </div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '0.92rem' }}>
                    {isCavity ? copy.cavitySub : copy.cleanSub}
                  </p>

                  {isCavity && mySlipWordObj && !hideSecret && (
                    <div className="dc-secret-box">
                      <span className="dc-secret-label">{copy.secretWordLabel}</span>
                      <span className="dc-secret-word">
                        {lang === 'fr' ? mySlipWordObj.fr : mySlipWordObj.en}
                      </span>
                    </div>
                  )}
                </div>

                {mySubmitted ? (
                  <div className="dc-paper" style={{ textAlign: 'center', padding: '24px 18px' }}>
                    <ShieldCheck size={34} style={{ color: '#14453a', marginBottom: 6 }} />
                    <h3 style={{ margin: '0 0 6px', fontWeight: 900 }}>
                      {copy.answerLockedTitle}
                    </h3>
                    <p style={{ margin: 0, opacity: 0.78, fontWeight: 600 }}>
                      {copy.answerLockedSub}
                    </p>
                  </div>
                ) : (
                  <div className="dc-paper" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label
                      htmlFor="dc-answer-input"
                      style={{ fontWeight: 800, fontSize: '0.9rem', color: '#14453a' }}
                    >
                      {copy.yourAnswerLabel}
                    </label>
                    <textarea
                      id="dc-answer-input"
                      className="dc-textarea"
                      maxLength={220}
                      value={answerDraft}
                      onChange={(e) => setAnswerDraft(e.target.value)}
                    />
                    <button
                      type="button"
                      className="dc-btn dc-btn-full"
                      disabled={sending || !answerDraft.trim()}
                      onClick={sendAnswerFromPhone}
                    >
                      <Send size={16} />
                      {sending ? copy.submitting : copy.submitAnswer}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* PHONE PHASE 2: INTERROGATION */}
        {gameState.phase === 'INTERROGATION' && (
          <>
            {isDentist ? (
              <>
                <div className="dc-role-card dc-role-dentist">
                  <div className="dc-role-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Search size={19} />
                      {copy.dentistPickTitle}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
                    {copy.dentistPickSub}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {patientRoster.map((p) => {
                    const ans = (gameState.answers && gameState.answers[p.id]) || '';
                    const selected = selectedSuspectId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`dc-answer-card ${
                          selected ? 'dc-answer-card-selected' : ''
                        }`}
                        onClick={() => setSelectedSuspectId(p.id)}
                      >
                        <div className="dc-answer-author">
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <span className="dc-dot" style={{ background: p.color }} />
                            {p.name}
                          </span>
                          {selected && <Check size={17} />}
                        </div>
                        <div className="dc-answer-body" style={{ fontSize: '0.96rem' }}>
                          {ans || <em style={{ opacity: 0.6 }}>{copy.noAnswerSubmitted}</em>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="dc-btn dc-btn-crimson dc-btn-full"
                  disabled={!selectedSuspectId || sending}
                  onClick={sendAccusationFromPhone}
                >
                  <Stethoscope size={18} />
                  {copy.putInChair}
                </button>
              </>
            ) : (
              <>
                <div
                  className={`dc-role-card ${
                    isCavity ? 'dc-role-cavity' : 'dc-role-clean'
                  }`}
                >
                  <div className="dc-role-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {isCavity ? <AlertTriangle size={20} /> : <Sparkles size={20} />}
                      {copy.patientInterrogateTitle}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '0.93rem' }}>
                    {formatStr(
                      isCavity ? copy.cavityInterrogateSub : copy.patientInterrogateSub,
                      { name: gameState.dentistName }
                    )}
                  </p>
                  {isCavity && mySlipWordObj && (
                    <div className="dc-secret-box">
                      <span className="dc-secret-label">{copy.secretWordLabel}</span>
                      <span className="dc-secret-word">
                        {lang === 'fr' ? mySlipWordObj.fr : mySlipWordObj.en}
                      </span>
                    </div>
                  )}
                </div>

                <div className="dc-paper">
                  <div className="dc-question-label">{copy.checkupQuestionLabel}</div>
                  <p className="dc-phone-question">
                    {lang === 'fr' ? currentQuestion.fr : currentQuestion.en}
                  </p>
                </div>
              </>
            )}
          </>
        )}

        {/* PHONE PHASE 3: ROUND REVEAL */}
        {gameState.phase === 'ROUND_REVEAL' && gameState.reveal && (
          <>
            {(() => {
              const myPoints = Number(gameState.reveal.roundPoints?.[myId] || 0);
              const caught = Boolean(gameState.reveal.caught);
              let verdictMsg = '';
              if (isDentist) {
                verdictMsg = caught ? copy.youCaughtCavity : copy.youMissedCavity;
              } else if (gameState.reveal.cavityId === myId) {
                verdictMsg = caught ? copy.youCavityCaught : copy.youCavityEscaped;
              } else {
                verdictMsg = caught ? copy.youCleanSafe : copy.youCleanDrilled;
              }

              return (
                <>
                  <div
                    className={`dc-reveal-banner ${
                      caught ? 'dc-reveal-caught' : 'dc-reveal-escaped'
                    }`}
                  >
                    <h2 style={{ margin: '0 0 6px', fontWeight: 900 }}>
                      {caught ? copy.revealCaughtHeader : copy.revealEscapedHeader}
                    </h2>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: '0.95rem' }}>
                      {verdictMsg}
                    </p>
                  </div>

                  <div className="dc-paper" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 800, opacity: 0.72 }}>
                      {copy.youEarned}
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 900, color: '#14453a' }}>
                      +{myPoints} {copy.pts}
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, marginTop: 4 }}>
                      {copy.yourScore}: {myScore} {copy.pts} (#{myRank})
                    </div>
                  </div>

                  {renderReactions && (
                    <div className="dc-reactions-wrap">{renderReactions()}</div>
                  )}
                </>
              );
            })()}
          </>
        )}

        {/* PHONE PHASE 4: GAME OVER */}
        {gameState.phase === 'GAME_OVER' && (
          <>
            <div className="dc-paper" style={{ textAlign: 'center', padding: '26px 20px' }}>
              <Trophy size={38} style={{ color: '#e59f3c', marginBottom: 8 }} />
              <h2 style={{ margin: '0 0 12px', fontSize: '1.5rem', fontWeight: 900 }}>
                {copy.gameOver}
              </h2>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 14,
                  marginBottom: 14,
                }}
              >
                <div className="dc-pill dc-pill-ochre">
                  {copy.yourRank}: #{myRank}
                </div>
                <div className="dc-pill dc-pill-mint">
                  {copy.yourScore}: {myScore} {copy.pts}
                </div>
              </div>
              <p style={{ margin: 0, opacity: 0.75, fontWeight: 600 }}>
                {copy.waitingForHost}
              </p>
            </div>

            {renderReactions && (
              <div className="dc-reactions-wrap">{renderReactions()}</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
