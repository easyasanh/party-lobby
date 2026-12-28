const LANG_KEY = 'hariz_party_lang';

export function getInitialLang() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const urlLang = (params.get('lang') || '').toLowerCase();
    if (urlLang === 'fr' || urlLang === 'en') {
      try {
        localStorage.setItem(LANG_KEY, urlLang);
      } catch {
        // Ignore
      }
      return urlLang;
    }
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'fr' || saved === 'en') return saved;
    } catch {
      // Ignore
    }
  }
  return 'en';
}

export function saveLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore
  }
}

export const STRINGS = {
  en: {
    badge: 'Game Night',
    title: 'BOARDROOM ARCADE',
    subtitle:
      'Open this on the main screen, scan in on your phones, pick a game, and play together.',
    hostTitle: 'Host on The Big Screen',
    hostDesc:
      'Open on the big screen to display the QR code, choose a game, configure settings, and run the show.',
    joinTitle: 'Join on Phone',
    joinDesc:
      'Scan the QR code or enter the 4-letter room code to join the lobby and play from your phone.',
    roomCode: 'Room Code',
    scanToJoin: 'Scan with your phone or go to boardroomarcade.com',
    playersInLobby: 'Players in Lobby',
    noPlayersYet: 'Waiting for players to scan in...',
    chooseGame: 'Choose a Game',
    gameSettings: 'Game Settings',
    launchGame: 'Launch Game',
    launching: 'Launching...',
    needPlayers: 'Join on at least 1 phone (or launch anyway to test)',
    backHome: 'Home',
    newRoom: 'New Code',
    joinRoomTitle: 'Join Party Lobby',
    roomCodeLabel: 'Room Code',
    nameLabel: 'Your Name',
    colorLabel: 'Pick Your Colour',
    joinBtn: 'Join Lobby',
    roomNotFound: 'Room not found. Double-check the 4-letter code on the big screen.',
    connecting: 'Connecting...',
    reconnecting: 'Reconnecting...',
    connected: 'Connected',
    waitingForHost: 'You’re in! Waiting for the host to launch a game...',
    hostSelected: 'Host is looking at:',
    launchingGame: 'Launching game...',
    leaveLobby: 'Leave Lobby',
    kickedMsg: 'You were removed from the lobby.',
    playersCount: 'players',
    clear: 'Clear',
    close: 'Close',
    defendingChamp: 'Defending Champ',
    remove: 'Remove',
    playerDefault: 'Player',
    loading: 'Loading',
    unknownGame: 'Unknown game',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    connectionError: 'Connection error',
    launchFailed: 'Failed to launch',
  },
  fr: {
    badge: 'Soirée Jeux',
    title: 'BOARDROOM ARCADE',
    subtitle:
      'Affichez sur l’écran principal, scannez avec vos téléphones, choisissez un jeu et jouez ensemble.',
    hostTitle: 'Animer sur le Grand Écran',
    hostDesc:
      'Ouvrez sur l’écran principal pour afficher le code QR, choisir le jeu, régler les options et lancer la partie.',
    joinTitle: 'Rejoindre sur Téléphone',
    joinDesc:
      'Scannez le code QR ou entrez le code à 4 lettres pour rejoindre le salon et jouer depuis votre téléphone.',
    roomCode: 'Code du Salon',
    scanToJoin: 'Scannez avec votre téléphone ou allez sur boardroomarcade.com',
    playersInLobby: 'Joueurs dans le salon',
    noPlayersYet: 'En attente des joueurs...',
    chooseGame: 'Choisir un jeu',
    gameSettings: 'Paramètres du jeu',
    launchGame: 'Lancer la partie',
    launching: 'Lancement...',
    needPlayers: 'Rejoignez sur au moins 1 téléphone (ou lancez pour tester)',
    backHome: 'Accueil',
    newRoom: 'Nouveau code',
    joinRoomTitle: 'Rejoindre le Salon',
    roomCodeLabel: 'Code du salon',
    nameLabel: 'Votre prénom',
    colorLabel: 'Choisissez votre couleur',
    joinBtn: 'Rejoindre',
    roomNotFound: 'Salon introuvable. Vérifiez le code à 4 lettres sur le grand écran.',
    connecting: 'Connexion...',
    reconnecting: 'Reconnexion...',
    connected: 'Connecté',
    waitingForHost: 'Vous y êtes ! En attente que l’hôte lance un jeu...',
    hostSelected: 'L’hôte regarde :',
    launchingGame: 'Lancement du jeu...',
    leaveLobby: 'Quitter le salon',
    kickedMsg: 'Vous avez été retiré du salon.',
    playersCount: 'joueurs',
    clear: 'Effacer',
    close: 'Fermer',
    defendingChamp: 'Champion en titre',
    remove: 'Retirer',
    playerDefault: 'Joueur',
    loading: 'Chargement',
    unknownGame: 'Jeu introuvable',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    connectionError: 'Erreur de connexion',
    launchFailed: 'Échec du lancement',
  },
};

export function t(lang, key) {
  return STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
}
