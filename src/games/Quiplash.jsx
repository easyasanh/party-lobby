import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, set, push, remove } from 'firebase/database';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';
import { hapticSuccess, hapticError } from '../utils/haptics';

/* ==========================================================================
   110 CURATED BILINGUAL COMEDY PROMPTS (British English & Natural French)
   ========================================================================== */

const PROMPTS = [
  ['A terrible name for a new flavour of crisps', 'Un nom catastrophique pour un nouveau parfum de chips'],
  ['The worst thing to whisper during a driving test', 'La pire chose à chuchoter pendant l’examen du permis de conduire'],
  ['What pigeons are actually gossiping about on rooftops', 'Ce que les pigeons racontent vraiment sur les toits'],
  ['A rejected slogan for the London Underground', 'Un slogan refusé pour le métro'],
  ['The real reason dinosaurs went extinct', 'La vraie raison de la disparition des dinosaures'],
  ['Something you should never say to a customs officer', 'Quelque chose à ne jamais dire à un douanier'],
  ['A terrible gift to bring to a housewarming party', 'Un cadeau affreux à apporter à une pendaison de crémaillère'],
  ['What your dog thinks you do all day at work', 'Ce que votre chien imagine que vous faites au travail'],
  ['The worst possible superpower to wake up with', 'Le pire super-pouvoir avec lequel se réveiller'],
  ['A suspicious thing to buy at 3am from a petrol station', 'Un achat suspect à 3 h du matin dans une station-service'],
  ['The worst thing to hear from your pilot right before take-off', 'La pire phrase à entendre du pilote juste avant le décollage'],
  ['A terrible name for a luxury perfume', 'Un nom terrible pour un parfum de luxe'],
  ['What cats are secretly plotting at 2am', 'Ce que les chats complotent secrètement à 2 h du matin'],
  ['The worst excuse for being two hours late to work', 'La pire excuse pour arriver avec deux heures de retard au bureau'],
  ['Something you definitely do not want to find in your loft', 'Quelque chose que vous ne voulez surtout pas trouver dans votre grenier'],
  ['A rejected Olympic sport', 'Une discipline olympique refusée'],
  ['The worst thing to shout on a silent rollercoaster drop', 'La pire chose à crier dans une descente de montagnes russes'],
  ['A terrible Wi-Fi password for a coffee shop', 'Un mot de passe Wi-Fi catastrophique pour un café'],
  ['What aliens say right before they fly past Earth without stopping', 'Ce que disent les extraterrestres juste avant de passer devant la Terre sans s’arrêter'],
  ['The worst thing to accidentally send in the work group chat', 'La pire chose à envoyer par erreur sur le groupe WhatsApp du boulot'],
  ['A terrible theme for a five-year-old’s birthday party', 'Un thème catastrophique pour l’anniversaire d’un enfant de 5 ans'],
  ['The real reason British people talk about the weather so much', 'La vraie raison pour laquelle tout le monde parle autant de la météo'],
  ['Something a medieval knight would complain about in 2026', 'Ce dont un chevalier du Moyen Âge se plaindrait aujourd’hui'],
  ['The worst thing to hear from a dentist holding a drill', 'La pire phrase à entendre d’un dentiste qui tient sa fraise'],
  ['A terrible name for a retirement home', 'Un nom affreux pour une maison de retraite'],
  ['What you should never put on a CV', 'Quelque chose à ne jamais écrire sur un CV'],
  ['The worst flavour for an energy drink', 'Le pire goût possible pour une boisson énergisante'],
  ['A terrible thing to say at the end of a first date', 'Une phrase catastrophique à la fin d’un premier rendez-vous'],
  ['What ghosts do when nobody is home to haunt', 'Ce que font les fantômes quand il n’y a personne à hanter'],
  ['The worst thing to engrave on a wedding ring', 'La pire chose à faire graver dans une alliance'],
  ['A terrible name for a budget airline', 'Un nom terrible pour une compagnie aérienne low-cost'],
  ['Something you should never yell in a library', 'Quelque chose à ne jamais crier dans une bibliothèque'],
  ['The worst way to break up with someone', 'La pire façon de rompre avec quelqu’un'],
  ['A rejected flavour of Ben & Jerry’s ice cream', 'Un parfum de glace refusé par Ben & Jerry’s'],
  ['What Siri really thinks of you', 'Ce que Siri pense vraiment de vous'],
  ['The worst thing to find inside a fortune cookie', 'Le pire message à trouver dans un biscuit chinois'],
  ['A terrible name for a pub', 'Un nom catastrophique pour un pub'],
  ['The real reason socks vanish in the washing machine', 'La vraie raison pour laquelle les chaussettes disparaissent dans la machine'],
  ['Something you should never do during a job interview', 'Quelque chose à ne jamais faire pendant un entretien d’embauche'],
  ['A terrible motto for a driving school', 'Une devise catastrophique pour une auto-école'],
  ['What the Mona Lisa is actually smirking about', 'Ce qui fait vraiment sourire la Joconde'],
  ['The worst thing to hear from a surgeon right before anaesthetic kicks in', 'La pire phrase à entendre d’un chirurgien juste avant l’anesthésie'],
  ['A terrible title for your autobiography', 'Un titre affreux pour votre autobiographie'],
  ['Something you should never bring through airport security', 'Quelque chose à ne jamais passer au contrôle de l’aéroport'],
  ['The worst possible prize to win in a raffle', 'Le pire lot possible à gagner à une tombola'],
  ['What the person behind you in the queue is secretly judging you for', 'Ce pour quoi la personne derrière vous dans la file vous juge secrètement'],
  ['A terrible name for a yacht', 'Un nom catastrophique pour un yacht'],
  ['The worst thing to write in a boss’s leaving card', 'La pire chose à écrire dans la carte de départ de son patron'],
  ['A rejected flavour of toothpaste', 'Un goût de dentifrice refusé'],
  ['What really happens to your trolley when one wheel goes rogue', 'Ce qui arrive vraiment au chariot quand une roue part en vrille'],
  ['The worst thing to hear when your flatmate knocks on your door', 'La pire phrase à entendre quand votre colocataire frappe à votre porte'],
  ['A terrible name for a boyband', 'Un nom catastrophique pour un boys band'],
  ['Something you should never say at a wedding', 'Quelque chose à ne jamais dire à un mariage'],
  ['The worst possible ringtone to go off in a funeral', 'La pire sonnerie de téléphone possible pendant un enterrement'],
  ['A rejected IKEA product name', 'Un nom de meuble refusé par IKEA'],
  ['What seagulls are screaming at the beach', 'Ce que crient vraiment les mouettes sur la plage'],
  ['The worst thing to discover halfway through a haircut', 'La pire chose à découvrir au milieu d’une coupe de cheveux'],
  ['A terrible name for a pet goldfish', 'Un nom terrible pour un poisson rouge'],
  ['Something you should never order at a fancy restaurant', 'Quelque chose à ne jamais commander dans un restaurant gastronomique'],
  ['The worst thing to say when meeting your partner’s parents', 'La pire chose à dire en rencontrant les parents de votre partenaire'],
  ['A terrible invention that somehow got funded', 'Une invention catastrophique qui a pourtant été financée'],
  ['What your neighbour is actually building at 7am on a Sunday', 'Ce que votre voisin fabrique vraiment à 7 h un dimanche matin'],
  ['The worst possible flavour for a birthday cake', 'Le pire parfum possible pour un gâteau d’anniversaire'],
  ['A rejected tagline for a dating app', 'Un slogan refusé pour une application de rencontre'],
  ['Something you should never google on a work laptop', 'Quelque chose à ne jamais chercher sur Google au bureau'],
  ['The worst thing to yell while playing hide and seek', 'La pire chose à crier en jouant à cache-cache'],
  ['A terrible name for a superhero', 'Un nom catastrophique pour un super-héros'],
  ['What the Queen’s corgis actually talk about', 'Ce dont parlent vraiment les corgis de la Reine'],
  ['The worst item to bring to a deserted island', 'Le pire objet à emporter sur une île déserte'],
  ['A terrible name for a gym', 'Un nom terrible pour une salle de sport'],
  ['Something you should never say right after sneezing', 'Quelque chose à ne jamais dire juste après avoir éternué'],
  ['The worst thing to hear from a fortune teller', 'La pire chose à entendre d’une voyante'],
  ['A rejected Monopoly chance card', 'Une carte Chance refusée au Monopoly'],
  ['What your fridge light does when you close the door', 'Ce que fait la lumière du frigo quand vous fermez la porte'],
  ['The worst possible name for a racehorse', 'Le pire nom possible pour un cheval de course'],
  ['Something you should never whisper to a stranger in a lift', 'Quelque chose à ne jamais chuchoter à un inconnu dans un ascenseur'],
  ['A terrible slogan for a hospital', 'Un slogan catastrophique pour un hôpital'],
  ['What happens in the final 10 seconds before an alarm goes off', 'Ce qui se passe dans les 10 secondes avant que le réveil sonne'],
  ['The worst thing to accidentally pack instead of sunscreen', 'La pire chose à emporter par erreur à la place de la crème solaire'],
  ['A terrible name for a true crime podcast', 'Un nom catastrophique pour un podcast de faits divers'],
  ['Something you should never put in a microwave', 'Quelque chose à ne jamais mettre au micro-ondes'],
  ['The worst thing to write on a protest sign', 'La pire chose à écrire sur une pancarte de manifestation'],
  ['A rejected flavour of crisps for Christmas', 'Un parfum de chips de Noël refusé'],
  ['What your browser history says about you in three words', 'Ce que votre historique de navigation dit de vous en trois mots'],
  ['The worst thing to hear from an estate agent showing you a flat', 'La pire phrase à entendre d’un agent immobilier lors d’une visite'],
  ['A terrible name for a Michelin-star restaurant', 'Un nom affreux pour un restaurant étoilé'],
  ['Something you should never do with a leaf blower', 'Quelque chose à ne jamais faire avec un souffleur de feuilles'],
  ['The worst possible thing to find in a second-hand sofa', 'La pire chose à trouver dans un canapé d’occasion'],
  ['A rejected Disney princess', 'Une princesse Disney refusée'],
  ['What happens if you press the mysterious red button in the office', 'Ce qui arrive si on appuie sur le mystérieux bouton rouge au bureau'],
  ['The worst thing to say when handed a newborn baby', 'La pire chose à dire quand on vous tend un nouveau-né'],
  ['A terrible name for a cruise ship', 'Un nom catastrophique pour un paquebot de croisière'],
  ['Something a time traveller from 1920 would lose their mind over', 'Quelque chose qui rendrait fou un voyageur temporel venu de 1920'],
  ['The worst thing to bring to a potluck dinner', 'Le pire plat à apporter à un dîner partagé'],
  ['A terrible excuse for failing a breathalyser', 'Une excuse catastrophique devant un éthylotest'],
  ['What IKEA instructions are actually trying to tell us', 'Ce que les notices IKEA essaient vraiment de nous dire'],
  ['The worst possible job for someone who hates mornings', 'Le pire métier possible pour quelqu’un qui déteste le matin'],
  ['A terrible name for a detective agency', 'Un nom catastrophique pour une agence de détectives'],
  ['Something you should never write on a birthday cake', 'Quelque chose à ne jamais écrire sur un gâteau d’anniversaire'],
  ['The real reason the Wi-Fi drops right during the best part', 'La vraie raison pour laquelle le Wi-Fi coupe toujours au meilleur moment'],
];

const SAFETY_QUIPS_EN = [
  'A slightly damp badger',
  'Three raccoons in a trench coat',
  'Tax evasion, obviously',
  'My nan’s secret recipe',
  'Absolute chaos in beige',
  'An aggressively polite goose',
  'Suspiciously lukewarm beans',
  'Strictly for legal reasons, no comment',
];

const SAFETY_QUIPS_FR = [
  'Un blaireau légèrement humide',
  'Trois ratons laveurs dans un manteau',
  'De la fraude fiscale, évidemment',
  'La recette secrète de mamie',
  'Une oie étrangement polie',
  'Des haricots tièdes suspects',
  'Pour des raisons juridiques, aucun commentaire',
  'Un pigeon très ambitieux',
];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const QUEUE_KEY = 'quiplash_deck_v1';

function drawPrompts(count) {
  let queue = [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) queue = parsed;
    }
  } catch {
    queue = [];
  }
  queue = queue.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < PROMPTS.length);
  const picked = [];
  while (picked.length < count) {
    if (queue.length === 0) queue = shuffle(PROMPTS.map((_, i) => i));
    const idx = queue.shift();
    if (!picked.includes(idx)) picked.push(idx);
  }
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore
  }
  return picked.map((idx) => ({ en: PROMPTS[idx][0], fr: PROMPTS[idx][1] }));
}

const COPY = {
  en: {
    title: 'Quiplash',
    round: 'Round',
    lastLash: 'THE LAST LASH (2x POINTS!)',
    writeHeading: 'Write Your Funniest Answers!',
    promptOf: 'Prompt',
    submitQuip: 'Lock In Answer',
    safetyQuip: 'Safety Quip',
    allDoneWrite: 'All answers locked in! Waiting for everyone else...',
    closeWriting: 'Start Voting Now',
    matchupOf: 'Matchup',
    voteHeading: 'Vote for the Funniest!',
    votePhoneHint: 'Tap your favourite answer:',
    yourBattle: 'Your matchup is live on The Big Screen! Fingers crossed!',
    voteLocked: 'Vote locked in!',
    revealVotes: 'Reveal Votes Now',
    quiplashBanner: 'QUIPLASH! (+250 SWEEP BONUS)',
    votesLabel: 'votes',
    noAnswer: '(No answer submitted)',
    nextMatchup: 'Next Matchup',
    nextRound: 'Next Round',
    seeWinner: 'Final Standings',
    winner: 'Comedy Champion',
    quiplashesCount: 'Quiplashes',
    playAgain: 'Play Again',
    backLobby: 'Back to Lobby',
    pts: 'pts',
    votedBy: 'Voted by',
    nobody: 'No votes',
    emptyErr: 'Type an answer first!',
  },
  fr: {
    title: 'Quiplash',
    round: 'Manche',
    lastLash: 'MANCHE FINALE (POINTS x2 !)',
    writeHeading: 'Écrivez vos réponses les plus drôles !',
    promptOf: 'Question',
    submitQuip: 'Valider ma réponse',
    safetyQuip: 'Réponse secours',
    allDoneWrite: 'Toutes vos réponses sont envoyées ! En attente des autres...',
    closeWriting: 'Passer aux votes',
    matchupOf: 'Duel',
    voteHeading: 'Votez pour la plus drôle !',
    votePhoneHint: 'Touchez votre réponse préférée :',
    yourBattle: 'Votre duel est sur l’écran principal ! Croisez les doigts !',
    voteLocked: 'Vote enregistré !',
    revealVotes: 'Révéler les votes',
    quiplashBanner: 'QUIPLASH ! (+250 BONUS UNANIME)',
    votesLabel: 'votes',
    noAnswer: '(Aucune réponse)',
    nextMatchup: 'Duel suivant',
    nextRound: 'Manche suivante',
    seeWinner: 'Classement final',
    winner: 'Champion de l’Humour',
    quiplashesCount: 'Quiplashs',
    playAgain: 'Rejouer',
    backLobby: 'Retour au salon',
    pts: 'pts',
    votedBy: 'Voté par',
    nobody: 'Aucun vote',
    emptyErr: 'Écrivez une réponse d’abord !',
  },
};

const QUIP_CSS = `
.qp-shell {
  width: 100%;
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 16px 12px;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.22) 1.25px, transparent 1.25px);
  background-size: 16px 16px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
}
.qp-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 14px;
  background: #0d3129;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  flex-shrink: 0;
}
.qp-title {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.05rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.qp-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border: 2px solid #111312;
  border-radius: 4px;
  font-weight: 900;
  font-size: 0.78rem;
  text-transform: uppercase;
  background: #e59f3c;
  color: #111312;
}
.qp-pill.mint { background: #2ec4b6; }
.qp-pill.crimson { background: #d64545; color: #f4ebd9; }
.qp-clock {
  font-family: 'Space Grotesk', monospace;
  font-weight: 900;
  font-size: 1.45rem;
  color: #e59f3c;
}
.qp-clock.urgent { color: #d64545; }
.qp-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.55fr 0.75fr;
  gap: 14px;
}
.qp-main {
  background: #0d3129;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  overflow: hidden;
}
.qp-side {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow: hidden;
}
.qp-prompt-box {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 16px 18px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: clamp(1.18rem, 2.2vw, 1.6rem);
  line-height: 1.28;
  text-align: center;
  flex-shrink: 0;
}
.qp-duel-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  align-content: center;
  overflow-y: auto;
}
.qp-answer-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 18px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
  min-height: 145px;
}
.qp-answer-card.is-winner {
  background: #2ec4b6;
}
.qp-answer-text {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: clamp(1.15rem, 2vw, 1.5rem);
  line-height: 1.22;
  word-break: break-word;
}
.qp-roster {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-content: flex-start;
  flex: 1;
  overflow-y: auto;
}
.qp-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2px 2px 0 #111312;
  font-weight: 800;
}
.qp-chip.done { background: #2ec4b6; }
.qp-score-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.qp-score-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 7px 10px;
  background: #ffffff;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2px 2px 0 #111312;
  font-weight: 800;
  font-size: 0.9rem;
}
.qp-btn {
  background: #e59f3c;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 11px 16px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 0.95rem;
  text-transform: uppercase;
  cursor: pointer;
}
.qp-btn.cream { background: #f4ebd9; box-shadow: 3px 3px 0 #111312; }
.qp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.qp-phone {
  width: 100%;
  height: 100%;
  max-height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 14px;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.22) 1.25px, transparent 1.25px);
  background-size: 16px 16px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, sans-serif;
}
.qp-input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  font-family: 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 1.05rem;
  background: #ffffff;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
}
.qp-vote-btn {
  width: 100%;
  text-align: left;
  padding: 15px 14px;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.02rem;
  cursor: pointer;
}
`;

export default function Quiplash({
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
  const isHost = role === 'host';
  const myId = me?.id || '';
  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const L = COPY[lang] || COPY.en;
  const base = `lobbies/${cleanRoom}/games/quiplash`;

  const activePlayers = useMemo(
    () => (players || []).filter((p) => p && p.id && p.online !== false),
    [players]
  );

  const [gs, setGs] = useState(null);
  const [draft, setDraft] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [myVoteSent, setMyVoteSent] = useState(null);

  const gsRef = useRef(null);
  const answersRef = useRef({}); // matchupId -> { [playerId]: text }
  const votesRef = useRef({}); // playerId -> entryId
  const processedRef = useRef(new Set());
  const awardedRef = useRef(null);
  const hostInitRef = useRef(false);

  const writeState = useCallback(
    (next) => {
      if (!cleanRoom) return;
      gsRef.current = next;
      setGs(next);
      set(ref(db, `${base}/state`), sanitizeForRtdb(next)).catch(() => {});
    },
    [cleanRoom, base]
  );

  /* Build matchups for a round: classic N head-to-head pairs, or 1 shared Last Lash prompt in final round */
  const startRound = useCallback(
    (prevState, roundIdx) => {
      const isFinal = roundIdx === prevState.totalRounds - 1 && prevState.totalRounds >= 2;
      const roster = shuffle(activePlayers.map((p) => p.id));
      const matchups = [];

      if (isFinal || roster.length < 2) {
        const [pr] = drawPrompts(1);
        matchups.push({
          id: `r${roundIdx}_m0`,
          promptEn: pr.en,
          promptFr: pr.fr,
          isLastLash: true,
          playerIds: roster,
        });
      } else if (roster.length === 2) {
        const prs = drawPrompts(2);
        prs.forEach((pr, idx) => {
          matchups.push({
            id: `r${roundIdx}_m${idx}`,
            promptEn: pr.en,
            promptFr: pr.fr,
            isLastLash: false,
            playerIds: [roster[0], roster[1]],
          });
        });
      } else {
        const prs = drawPrompts(roster.length);
        roster.forEach((pid, idx) => {
          const opp = roster[(idx + 1) % roster.length];
          matchups.push({
            id: `r${roundIdx}_m${idx}`,
            promptEn: prs[idx].en,
            promptFr: prs[idx].fr,
            isLastLash: false,
            playerIds: [pid, opp],
          });
        });
      }

      answersRef.current = {};
      votesRef.current = {};
      const writeSec = Number(prevState.writeSeconds ?? 60);

      writeState({
        ...prevState,
        phase: 'WRITING',
        roundIndex: roundIdx,
        isLastLash: isFinal,
        matchups,
        matchupIndex: 0,
        submittedCounts: {},
        activeBallot: null,
        lockedVotes: {},
        reveal: null,
        endAt: writeSec > 0 ? Date.now() + writeSec * 1000 : 0,
        remainingSeconds: writeSec,
      });
    },
    [activePlayers, writeState]
  );

  const startFreshMatch = useCallback(() => {
    const totalRounds = Number(settings?.rounds) || 3;
    const writeSeconds = Number(settings?.writeSeconds ?? 60);
    const voteSeconds = Number(settings?.voteSeconds ?? 25);
    processedRef.current = new Set();
    remove(ref(db, `${base}/inbox`)).catch(() => {});

    const scores = {};
    const quiplashes = {};
    activePlayers.forEach((p) => {
      scores[p.id] = 0;
      quiplashes[p.id] = 0;
    });

    const fresh = {
      gameId: `qp_${Date.now()}`,
      phase: 'WRITING',
      roundIndex: 0,
      totalRounds,
      writeSeconds,
      voteSeconds,
      scores,
      quiplashes,
    };
    startRound(fresh, 0);
  }, [activePlayers, base, settings?.rounds, settings?.voteSeconds, settings?.writeSeconds, startRound]);

  /* Open voting for matchup index `mIdx` */
  const openMatchupVoting = useCallback(
    (stSnapshot, mIdx) => {
      const st = stSnapshot || gsRef.current;
      if (!st) return;
      const m = st.matchups?.[mIdx];
      if (!m) return;

      const ansMap = answersRef.current[m.id] || {};
      const entries = shuffle(
        (m.playerIds || []).map((pid, idx) => ({
          id: `ent_${idx}_${pid}`,
          authorId: pid,
          text: ansMap[pid] || '',
        }))
      );

      gsRef.current._secretEntries = entries;
      votesRef.current = {};

      const publicEntries = entries.map((e) => ({
        id: e.id,
        text: e.text,
        authorId: e.authorId, // used ONLY on phone to prevent self-voting in Last Lash; never displayed until reveal
      }));

      const voteSec = Number(st.voteSeconds ?? 25);
      writeState({
        ...st,
        phase: 'VOTING',
        matchupIndex: mIdx,
        activeBallot: {
          matchupId: m.id,
          promptEn: m.promptEn,
          promptFr: m.promptFr,
          isLastLash: Boolean(m.isLastLash),
          battlingIds: m.isLastLash ? [] : m.playerIds || [],
          entries: publicEntries,
        },
        lockedVotes: {},
        reveal: null,
        endAt: voteSec > 0 ? Date.now() + voteSec * 1000 : 0,
        remainingSeconds: voteSec,
      });
    },
    [writeState]
  );

  /* Reveal votes & score current matchup */
  const openMatchupReveal = useCallback(() => {
    const st = gsRef.current;
    if (!st || st.phase !== 'VOTING' || !st.activeBallot) return;

    const entries = st._secretEntries || st.activeBallot.entries || [];
    const mult = st.isLastLash ? 2 : 1;
    const totalVotes = Object.keys(votesRef.current).length;

    const scores = { ...(st.scores || {}) };
    const quiplashes = { ...(st.quiplashes || {}) };
    let quiplashWinnerId = null;

    const scoredEntries = entries.map((e) => {
      const voters = Object.entries(votesRef.current)
        .filter(([, entId]) => entId === e.id)
        .map(([pid]) => pid);
      const pct = totalVotes > 0 ? Math.round((voters.length / totalVotes) * 100) : 0;
      let pts = totalVotes > 0 ? Math.round((voters.length / totalVotes) * 1000 * mult) : 0;
      const isQuiplash = !st.isLastLash && totalVotes >= 2 && voters.length === totalVotes;
      if (isQuiplash) {
        pts += 250 * mult;
        quiplashWinnerId = e.authorId;
        quiplashes[e.authorId] = (Number(quiplashes[e.authorId]) || 0) + 1;
      }
      scores[e.authorId] = (Number(scores[e.authorId]) || 0) + pts;
      return {
        id: e.id,
        authorId: e.authorId,
        text: e.text,
        voters,
        pct,
        pts,
        isQuiplash,
      };
    });

    const maxVotes = Math.max(0, ...scoredEntries.map((e) => e.voters.length));

    writeState({
      ...st,
      phase: 'MATCHUP_REVEAL',
      scores,
      quiplashes,
      reveal: {
        entries: scoredEntries,
        maxVotes,
        quiplashWinnerId,
        totalVotes,
      },
      endAt: 0,
      remainingSeconds: 0,
    });
  }, [writeState]);

  /* Subscribe to state & Host mount init */
  useEffect(() => {
    if (!cleanRoom) return undefined;
    if (isHost && !hostInitRef.current) {
      hostInitRef.current = true;
      startFreshMatch();
    }
    const unsub = onValue(ref(db, `${base}/state`), (snap) => {
      const val = snap.val();
      if (val) {
        const prevSec = gsRef.current?._secretEntries;
        gsRef.current = prevSec ? { ...val, _secretEntries: prevSec } : val;
        setGs(val);
      }
    });
    return () => unsub();
  }, [cleanRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Reset phone vote on new matchup */
  useEffect(() => {
    setMyVoteSent(null);
  }, [gs?.gameId, gs?.roundIndex, gs?.matchupIndex, gs?.phase]);

  /* Host inbox listener */
  useEffect(() => {
    if (!isHost || !cleanRoom) return undefined;
    const unsub = onValue(ref(db, `${base}/inbox`), (snap) => {
      const val = snap.val();
      if (!val) return;
      Object.entries(val).forEach(([key, msg]) => {
        if (processedRef.current.has(key)) return;
        processedRef.current.add(key);
        remove(ref(db, `${base}/inbox/${key}`)).catch(() => {});
        const st = gsRef.current;
        if (!st || !msg || !msg.playerId) return;

        if (msg.type === 'ANSWER' && st.phase === 'WRITING' && msg.roundIndex === st.roundIndex) {
          const mid = msg.matchupId;
          if (!answersRef.current[mid]) answersRef.current[mid] = {};
          answersRef.current[mid][msg.playerId] = String(msg.text || '').trim().slice(0, 90);

          const doneCount = (st.matchups || []).filter(
            (m) => (m.playerIds || []).includes(msg.playerId) && answersRef.current[m.id]?.[msg.playerId]
          ).length;
          const submittedCounts = { ...(st.submittedCounts || {}), [msg.playerId]: doneCount };
          const next = { ...st, submittedCounts };
          writeState(next);

          // Check if every player finished all assigned prompts
          const allDone =
            activePlayers.length > 0 &&
            activePlayers.every((p) => {
              const assigned = (st.matchups || []).filter((m) => (m.playerIds || []).includes(p.id)).length;
              return (submittedCounts[p.id] || 0) >= assigned;
            });
          if (allDone) {
            openMatchupVoting(next, 0);
          }
        } else if (
          msg.type === 'VOTE' &&
          st.phase === 'VOTING' &&
          msg.matchupId === st.activeBallot?.matchupId
        ) {
          votesRef.current[msg.playerId] = msg.entryId;
          const lockedVotes = { ...(st.lockedVotes || {}), [msg.playerId]: true };
          const next = { ...st, lockedVotes };
          writeState(next);

          const battling = new Set(st.activeBallot?.battlingIds || []);
          const eligibleVoters = activePlayers.filter((p) => !battling.has(p.id));
          if (eligibleVoters.length > 0 && eligibleVoters.every((p) => lockedVotes[p.id])) {
            openMatchupReveal();
          }
        }
      });
    });
    return () => unsub();
  }, [isHost, cleanRoom, base, activePlayers, openMatchupVoting, openMatchupReveal, writeState]);

  /* Host 1s timer loop */
  useEffect(() => {
    if (!isHost || !gs || (gs.phase !== 'WRITING' && gs.phase !== 'VOTING') || !gs.endAt) {
      return undefined;
    }
    const iv = setInterval(() => {
      const cur = gsRef.current;
      if (!cur || !cur.endAt) return;
      const left = Math.max(0, Math.ceil((cur.endAt - Date.now()) / 1000));
      if (left <= 0) {
        if (cur.phase === 'WRITING') openMatchupVoting(cur, 0);
        else if (cur.phase === 'VOTING') openMatchupReveal();
        return;
      }
      if (left !== cur.remainingSeconds) {
        cur.remainingSeconds = left;
        setGs({ ...cur });
        set(ref(db, `${base}/state/remainingSeconds`), left).catch(() => {});
      }
    }, 350);
    return () => clearInterval(iv);
  }, [isHost, gs?.phase, gs?.endAt, base, openMatchupVoting, openMatchupReveal]);

  const handleAdvanceAfterReveal = () => {
    const st = gsRef.current;
    if (!st) return;
    const nextMatchup = (st.matchupIndex || 0) + 1;
    if (nextMatchup < (st.matchups || []).length) {
      openMatchupVoting(st, nextMatchup);
    } else if (st.roundIndex + 1 < st.totalRounds) {
      startRound(st, st.roundIndex + 1);
    } else {
      writeState({ ...st, phase: 'GAME_OVER' });
      if (onAwardPoints && awardedRef.current !== st.gameId) {
        awardedRef.current = st.gameId;
        const ranked = [...activePlayers].sort(
          (a, b) => (Number(st.scores?.[b.id]) || 0) - (Number(st.scores?.[a.id]) || 0)
        );
        const entries = ranked
          .map((p, i) => ({
            id: p.id,
            name: p.name,
            color: p.color,
            points: i === 0 ? 3 : i === 1 ? 2 : i === 2 ? 1 : 0,
            win: i === 0,
          }))
          .filter((e) => e.points > 0);
        if (entries.length) onAwardPoints(entries);
      }
    }
  };

  /* Phone: list of prompts assigned to me in current round */
  const myAssignedMatchups = useMemo(() => {
    if (!gs || !myId) return [];
    return (gs.matchups || []).filter((m) => (m.playerIds || []).includes(myId));
  }, [gs, myId]);

  const mySubmittedCount = Number(gs?.submittedCounts?.[myId] || 0);
  const currentPromptForMe = myAssignedMatchups[mySubmittedCount] || null;

  const submitAnswer = (overrideText = null) => {
    if (!gs || !myId || !currentPromptForMe) return;
    const text = String(overrideText ?? draft).trim();
    if (!text) {
      setErrMsg(L.emptyErr);
      hapticError();
      return;
    }
    setErrMsg('');
    setDraft('');
    hapticSuccess();
    push(ref(db, `${base}/inbox`), {
      type: 'ANSWER',
      roundIndex: gs.roundIndex,
      matchupId: currentPromptForMe.id,
      playerId: myId,
      text,
      ts: Date.now(),
    }).catch(() => {});
  };

  const submitVote = (entryId) => {
    if (!gs || !myId || !gs.activeBallot || myVoteSent) return;
    setMyVoteSent(entryId);
    hapticSuccess();
    push(ref(db, `${base}/inbox`), {
      type: 'VOTE',
      matchupId: gs.activeBallot.matchupId,
      playerId: myId,
      entryId,
      ts: Date.now(),
    }).catch(() => {});
  };

  const playerMap = useMemo(() => {
    const m = {};
    (players || []).forEach((p) => {
      if (p?.id) m[p.id] = p;
    });
    return m;
  }, [players]);

  const rankedPlayers = useMemo(() => {
    if (!gs) return [];
    return [...activePlayers].sort(
      (a, b) => (Number(gs.scores?.[b.id]) || 0) - (Number(gs.scores?.[a.id]) || 0)
    );
  }, [activePlayers, gs]);

  if (!gs) {
    return (
      <>
        <style>{QUIP_CSS}</style>
        <div className="qp-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div className="qp-title">QUIPLASH</div>
        </div>
      </>
    );
  }

  /* ========================================================================
     HOST VIEW (THE BIG SCREEN - 1512x780 ZERO-SCROLL)
     ======================================================================== */
  if (isHost) {
    const ballot = gs.activeBallot;
    const isMoreMatchups = (gs.matchupIndex || 0) + 1 < (gs.matchups || []).length;
    const isMoreRounds = gs.roundIndex + 1 < gs.totalRounds;

    return (
      <>
        <style>{QUIP_CSS}</style>
        <div className="qp-shell">
          <div className="qp-hud">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="qp-title">{L.title}</span>
              <span className={`qp-pill ${gs.isLastLash ? 'crimson' : 'mint'}`}>
                {gs.isLastLash ? L.lastLash : `${L.round} ${gs.roundIndex + 1} / ${gs.totalRounds}`}
              </span>
              {(gs.phase === 'VOTING' || gs.phase === 'MATCHUP_REVEAL') && !gs.isLastLash && (
                <span className="qp-pill">
                  {L.matchupOf} {(gs.matchupIndex || 0) + 1}/{(gs.matchups || []).length}
                </span>
              )}
            </div>
            {(gs.phase === 'WRITING' || gs.phase === 'VOTING') && gs.endAt > 0 && (
              <span className={`qp-clock ${(gs.remainingSeconds || 0) <= 8 ? 'urgent' : ''}`}>
                {gs.remainingSeconds ?? 0}s
              </span>
            )}
          </div>

          {gs.phase === 'GAME_OVER' ? (
            <div className="qp-side" style={{ flex: 1, padding: 20, gap: 14 }}>
              <div>
                <span className="qp-pill mint">{L.winner}</span>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '2rem', marginTop: 4 }}>
                  {rankedPlayers[0]?.name || '-'} ({gs.scores?.[rankedPlayers[0]?.id] || 0} {L.pts})
                </div>
              </div>
              <div className="qp-score-list">
                {rankedPlayers.map((p, i) => (
                  <div key={p.id} className="qp-score-row" style={{ fontSize: '1.05rem', padding: '10px 14px' }}>
                    <span>
                      <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                      {(gs.quiplashes?.[p.id] || 0) > 0 && (
                        <span className="qp-pill" style={{ marginLeft: 8 }}>
                          {gs.quiplashes[p.id]} {L.quiplashesCount}
                        </span>
                      )}
                    </span>
                    <strong>
                      {gs.scores?.[p.id] || 0} {L.pts}
                    </strong>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="qp-btn" style={{ flex: 1 }} onClick={startFreshMatch}>
                  {L.playAgain}
                </button>
                {onReturnToLobby && (
                  <button type="button" className="qp-btn cream" onClick={onReturnToLobby}>
                    {L.backLobby}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="qp-stage">
              <div className="qp-main">
                {gs.phase === 'WRITING' && (
                  <>
                    <div className="qp-prompt-box">{L.writeHeading}</div>
                    <div className="qp-roster">
                      {activePlayers.map((p) => {
                        const assigned = (gs.matchups || []).filter((m) => (m.playerIds || []).includes(p.id)).length;
                        const done = Number(gs.submittedCounts?.[p.id] || 0);
                        const complete = assigned > 0 && done >= assigned;
                        return (
                          <span key={p.id} className={`qp-chip ${complete ? 'done' : ''}`}>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, border: '1.5px solid #111312' }} />
                            {p.name} ({done}/{assigned}) {complete ? '✓' : ''}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="qp-btn cream"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={() => openMatchupVoting(gs, 0)}
                    >
                      {L.closeWriting}
                    </button>
                  </>
                )}

                {gs.phase === 'VOTING' && ballot && (
                  <>
                    <div className="qp-prompt-box">
                      {lang === 'fr' ? ballot.promptFr : ballot.promptEn}
                    </div>
                    <div style={{ fontWeight: 800, color: '#2ec4b6', fontSize: '0.95rem' }}>
                      {L.voteHeading} ({Object.keys(gs.lockedVotes || {}).length} {L.votesLabel})
                    </div>
                    <div className="qp-duel-grid">
                      {(ballot.entries || []).map((e, idx) => (
                        <div key={e.id} className="qp-answer-card">
                          <span className="qp-pill" style={{ alignSelf: 'flex-start' }}>
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <div className="qp-answer-text">{e.text || L.noAnswer}</div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="qp-btn cream"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={openMatchupReveal}
                    >
                      {L.revealVotes}
                    </button>
                  </>
                )}

                {gs.phase === 'MATCHUP_REVEAL' && ballot && gs.reveal && (
                  <>
                    <div className="qp-prompt-box">
                      {lang === 'fr' ? ballot.promptFr : ballot.promptEn}
                    </div>
                    {gs.reveal.quiplashWinnerId && (
                      <div
                        style={{
                          background: '#e59f3c',
                          color: '#111312',
                          border: '2.5px solid #111312',
                          borderRadius: 4,
                          padding: '8px 14px',
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          textAlign: 'center',
                          fontSize: '1.08rem',
                        }}
                      >
                        ★ {L.quiplashBanner}
                      </div>
                    )}
                    <div className="qp-duel-grid">
                      {(gs.reveal.entries || []).map((e) => {
                        const author = playerMap[e.authorId];
                        const isWin = gs.reveal.maxVotes > 0 && e.voters.length === gs.reveal.maxVotes;
                        const voterNames = (e.voters || []).map((id) => playerMap[id]?.name).filter(Boolean).join(', ');
                        return (
                          <div key={e.id} className={`qp-answer-card ${isWin ? 'is-winner' : ''}`}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <strong>{author?.name || 'Player'}</strong>
                              <span className="qp-pill">
                                {e.pct}% · +{e.pts} {L.pts}
                              </span>
                            </div>
                            <div className="qp-answer-text">{e.text || L.noAnswer}</div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, opacity: 0.85 }}>
                              {L.votedBy}: {voterNames || L.nobody}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      className="qp-btn"
                      style={{ alignSelf: 'flex-start' }}
                      onClick={handleAdvanceAfterReveal}
                    >
                      {isMoreMatchups ? L.nextMatchup : isMoreRounds ? L.nextRound : L.seeWinner}
                    </button>
                  </>
                )}
              </div>

              <div className="qp-side">
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '0.95rem', textTransform: 'uppercase' }}>
                  {L.title} · {L.round} {gs.roundIndex + 1}/{gs.totalRounds}
                </div>
                <div className="qp-score-list">
                  {rankedPlayers.map((p, i) => (
                    <div key={p.id} className="qp-score-row">
                      <span>
                        <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                      </span>
                      <strong>{gs.scores?.[p.id] || 0}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  /* ========================================================================
     PHONE CONTROLLER VIEW (390x844)
     ======================================================================== */
  const ballot = gs.activeBallot;
  const amIBattling = Boolean(ballot && (ballot.battlingIds || []).includes(myId));

  return (
    <>
      <style>{QUIP_CSS}</style>
      <div className="qp-phone">
        <div className="qp-hud" style={{ padding: '6px 10px' }}>
          <span className="qp-title" style={{ fontSize: '0.9rem' }}>
            {L.round} {gs.roundIndex + 1}/{gs.totalRounds}
          </span>
          <span className="qp-pill">{gs.scores?.[myId] || 0} {L.pts}</span>
          {(gs.phase === 'WRITING' || gs.phase === 'VOTING') && gs.endAt > 0 && (
            <span className={`qp-clock ${(gs.remainingSeconds || 0) <= 8 ? 'urgent' : ''}`} style={{ fontSize: '1.15rem' }}>
              {gs.remainingSeconds ?? 0}s
            </span>
          )}
        </div>

        {gs.phase === 'WRITING' && (
          <div className="qp-side" style={{ flex: 1, gap: 12 }}>
            {!currentPromptForMe ? (
              <div style={{ padding: 18, background: '#2ec4b6', border: '2px solid #111312', borderRadius: 4, fontWeight: 900, textAlign: 'center' }}>
                {L.allDoneWrite}
              </div>
            ) : (
              <>
                <span className="qp-pill" style={{ alignSelf: 'flex-start' }}>
                  {L.promptOf} {mySubmittedCount + 1} / {myAssignedMatchups.length}
                </span>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '1.12rem', lineHeight: 1.3 }}>
                  {lang === 'fr' ? currentPromptForMe.promptFr : currentPromptForMe.promptEn}
                </div>
                <input
                  type="text"
                  className="qp-input"
                  maxLength={85}
                  aria-label="Your answer"
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (errMsg) setErrMsg('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitAnswer();
                  }}
                />
                {errMsg && <div style={{ color: '#d64545', fontWeight: 900, fontSize: '0.86rem' }}>{errMsg}</div>}
                <button type="button" className="qp-btn" onClick={() => submitAnswer()}>
                  {L.submitQuip}
                </button>
                <button
                  type="button"
                  className="qp-btn cream"
                  onClick={() => {
                    const pool = lang === 'fr' ? SAFETY_QUIPS_FR : SAFETY_QUIPS_EN;
                    submitAnswer(pool[Math.floor(Math.random() * pool.length)]);
                  }}
                >
                  {L.safetyQuip}
                </button>
              </>
            )}
          </div>
        )}

        {gs.phase === 'VOTING' && ballot && (
          <div className="qp-side" style={{ flex: 1, gap: 10 }}>
            <div style={{ fontWeight: 900, fontSize: '0.98rem' }}>
              {lang === 'fr' ? ballot.promptFr : ballot.promptEn}
            </div>
            {amIBattling ? (
              <div style={{ padding: 16, background: '#e59f3c', border: '2px solid #111312', borderRadius: 4, fontWeight: 900, textAlign: 'center' }}>
                {L.yourBattle}
              </div>
            ) : myVoteSent || gs.lockedVotes?.[myId] ? (
              <div style={{ padding: 16, background: '#2ec4b6', border: '2px solid #111312', borderRadius: 4, fontWeight: 900, textAlign: 'center' }}>
                {L.voteLocked}
              </div>
            ) : (
              <>
                <div style={{ fontSize: '0.84rem', fontWeight: 800 }}>{L.votePhoneHint}</div>
                {(ballot.entries || [])
                  .filter((e) => !ballot.isLastLash || e.authorId !== myId)
                  .map((e, idx) => (
                    <button
                      key={e.id}
                      type="button"
                      className="qp-vote-btn"
                      onClick={() => submitVote(e.id)}
                    >
                      {String.fromCharCode(65 + idx)}. {e.text || L.noAnswer}
                    </button>
                  ))}
              </>
            )}
          </div>
        )}

        {(gs.phase === 'MATCHUP_REVEAL' || gs.phase === 'GAME_OVER') && (
          <div className="qp-side" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 12 }}>
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '1.35rem' }}>
              {gs.phase === 'GAME_OVER'
                ? `${L.winner}: ${rankedPlayers[0]?.name || '-'}`
                : `${gs.scores?.[myId] || 0} ${L.pts}`}
            </div>
            {renderReactions && <div style={{ width: '100%' }}>{renderReactions()}</div>}
          </div>
        )}
      </div>
    </>
  );
}
