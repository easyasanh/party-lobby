export const PLAYER_COLORS = [
  '#FF4D6D',
  '#FF9F1C',
  '#2EC4B6',
  '#3A86FF',
  '#9B5DE5',
  '#F15BB5',
  '#06D6A0',
  '#FFD166',
];

export const GAMES = [
  {
    id: 'wavelength',
    url: 'https://boardroomarcade.com/games/wavelength/',
    embeddedPath: './games/wavelength/',
    accent: '#FF4D6D',
    players: '2–12',
    name: { en: 'Wavelength', fr: 'Wavelength' },
    tagline: {
      en: 'Read each other’s minds on a hidden spectrum',
      fr: 'Devinez où se cache la cible sur le spectre',
    },
    defaultSettings: {
      mode: 'ffa',
      rounds: 8,
      deck: 'all',
    },
    settingsSchema: [
      {
        key: 'mode',
        label: { en: 'Game Mode', fr: 'Mode de jeu' },
        options: [
          { value: 'ffa', label: { en: 'Free-for-All', fr: 'Chacun pour soi' } },
          { value: 'teams', label: { en: '2 Teams', fr: '2 Équipes' } },
        ],
      },
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 12, label: { en: '12', fr: '12' } },
        ],
      },
      {
        key: 'deck',
        label: { en: 'Card Deck', fr: 'Paquet de cartes' },
        options: [
          { value: 'all', label: { en: 'All Cards', fr: 'Toutes' } },
          { value: 'universal', label: { en: 'Universal', fr: 'Universel' } },
          { value: 'quirky', label: { en: 'Quirky', fr: 'Décalé' } },
          { value: 'family', label: { en: 'Family', fr: 'Famille' } },
        ],
      },
    ],
  },
  {
    id: 'fakeartist',
    url: 'https://boardroomarcade.com/games/fakeartist/',
    embeddedPath: './games/fakeartist/',
    accent: '#FF9F1C',
    players: '3–10',
    name: { en: 'Fake Artist', fr: 'Faux Artiste' },
    tagline: {
      en: 'Draw one stroke each and spot who does not know the word',
      fr: 'Un trait chacun pour démasquer celui qui ne connaît pas le mot',
    },
    defaultSettings: {
      strokesPerPlayer: 2,
      rounds: 5,
      category: 'all',
    },
    settingsSchema: [
      {
        key: 'strokesPerPlayer',
        label: { en: 'Strokes per Player', fr: 'Traits par joueur' },
        options: [
          { value: 2, label: { en: '2 Strokes', fr: '2 traits' } },
          { value: 3, label: { en: '3 Strokes', fr: '3 traits' } },
        ],
      },
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 3, label: { en: '3', fr: '3' } },
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
        ],
      },
      {
        key: 'category',
        label: { en: 'Category', fr: 'Catégorie' },
        options: [
          { value: 'all', label: { en: 'All', fr: 'Toutes' } },
          { value: 'animals', label: { en: 'Animals', fr: 'Animaux' } },
          { value: 'food', label: { en: 'Food', fr: 'Nourriture' } },
          { value: 'objects', label: { en: 'Objects', fr: 'Objets' } },
          { value: 'nature', label: { en: 'Nature', fr: 'Nature' } },
          { value: 'fun', label: { en: 'Fun', fr: 'Fun' } },
        ],
      },
    ],
  },
  {
    id: 'justone',
    url: 'https://boardroomarcade.com/games/justone/',
    embeddedPath: './games/justone/',
    accent: '#3A86FF',
    players: '3–10',
    name: { en: 'Just One', fr: 'Just One' },
    tagline: {
      en: 'Co-op word guessing where duplicate clues cancel out',
      fr: 'Jeu coopératif où les indices identiques s’annulent',
    },
    defaultSettings: {
      totalCards: 13,
      difficulty: 'all',
    },
    settingsSchema: [
      {
        key: 'totalCards',
        label: { en: 'Cards to Play', fr: 'Nombre de cartes' },
        options: [
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 10, label: { en: '10', fr: '10' } },
          { value: 13, label: { en: '13 (Classic)', fr: '13 (Classique)' } },
          { value: 15, label: { en: '15', fr: '15' } },
        ],
      },
      {
        key: 'difficulty',
        label: { en: 'Word Difficulty', fr: 'Difficulté' },
        options: [
          { value: 'all', label: { en: 'All', fr: 'Toutes' } },
          { value: 'easy', label: { en: 'Easy', fr: 'Facile' } },
          { value: 'medium', label: { en: 'Medium', fr: 'Moyen' } },
        ],
      },
    ],
  },
  {
    id: 'hitster',
    url: 'https://boardroomarcade.com/games/hitster/',
    embeddedPath: './games/hitster/',
    accent: '#9B5DE5',
    players: '2–10',
    name: { en: 'Hitster', fr: 'Hitster' },
    tagline: {
      en: 'Listen to hits, build your music timeline & steal with tokens',
      fr: 'Écoutez des hits, placez-les dans le temps et volez des cartes',
    },
    defaultSettings: {
      gameMode: 'custom',
      winTarget: 10,
      audioSource: 'itunes',
    },
    settingsSchema: [
      {
        key: 'gameMode',
        label: { en: 'Game Mode', fr: 'Mode de jeu' },
        options: [
          { value: 'custom', label: { en: 'Andia', fr: 'Andia' } },
          { value: 'traditional', label: { en: 'Classic', fr: 'Classique' } },
        ],
      },
      {
        key: 'winTarget',
        label: { en: 'Cards to Win', fr: 'Cartes pour gagner' },
        options: [
          { value: 7, label: { en: '7 (Quick)', fr: '7 (Rapide)' } },
          { value: 10, label: { en: '10 (Classic)', fr: '10 (Classique)' } },
          { value: 12, label: { en: '12 (Long)', fr: '12 (Long)' } },
        ],
      },
      {
        key: 'audioSource',
        label: { en: 'Audio Source', fr: 'Source audio' },
        options: [
          { value: 'itunes', label: { en: 'Free Previews', fr: 'Extraits gratuits' } },
          { value: 'spotify', label: { en: 'Spotify Premium', fr: 'Spotify Premium' } },
        ],
      },
    ],
  },
  {
    id: 'sketchchain',
    url: 'https://boardroomarcade.com/games/sketchchain/',
    embeddedPath: './games/sketchchain/',
    accent: '#06D6A0',
    players: '2–10',
    name: { en: 'SketchChain', fr: 'SketchChain' },
    tagline: {
      en: 'Drawing telephone. Sketch, guess, and see how the chain changed.',
      fr: 'Téléphone dessiné. Dessinez, devinez et découvrez le résultat.',
    },
    defaultSettings: {
      mode: 'classic',
      drawSeconds: 60,
    },
    settingsSchema: [
      {
        key: 'mode',
        label: { en: 'Start Mode', fr: 'Mode de départ' },
        options: [
          { value: 'classic', label: { en: 'Write Prompts', fr: 'Écrire les thèmes' } },
          { value: 'random', label: { en: 'Random Prompts', fr: 'Thèmes aléatoires' } },
        ],
      },
      {
        key: 'drawSeconds',
        label: { en: 'Draw Timer', fr: 'Temps de dessin' },
        options: [
          { value: 45, label: { en: '45s (Fast)', fr: '45s (Rapide)' } },
          { value: 60, label: { en: '60s (Classic)', fr: '60s (Classique)' } },
          { value: 90, label: { en: '90s (Chill)', fr: '90s (Détente)' } },
        ],
      },
    ],
  },
  {
    id: 'hotseat',
    url: 'https://boardroomarcade.com/games/hotseat/',
    embeddedPath: './games/hotseat/',
    accent: '#F15BB5',
    players: '3–12',
    name: { en: 'HotSeat', fr: 'HotSeat' },
    tagline: {
      en: 'Most Likely To. Vote secretly on your phone and see the results live.',
      fr: 'Qui est le plus susceptible. Votez en secret et voyez les résultats en direct.',
    },
    defaultSettings: {
      rounds: 10,
      pack: 'all',
      voteSeconds: 25,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 10, label: { en: '10', fr: '10' } },
          { value: 15, label: { en: '15', fr: '15' } },
        ],
      },
      {
        key: 'pack',
        label: { en: 'Prompt Pack', fr: 'Pack de questions' },
        options: [
          { value: 'all', label: { en: 'All Packs', fr: 'Tous' } },
          { value: 'family', label: { en: 'Family', fr: 'Famille' } },
          { value: 'chaos', label: { en: 'Party Chaos', fr: 'Chaos' } },
          { value: 'deep', label: { en: 'Spicy / Deep', fr: 'Pimenté' } },
        ],
      },
    ],
  },
  {
    id: 'highlow',
    url: 'https://boardroomarcade.com/games/highlow/',
    embeddedPath: './games/highlow/',
    accent: '#FFD166',
    players: '2–12',
    name: { en: 'HighLow', fr: 'HighLow' },
    tagline: {
      en: 'Higher or Lower. Bet your chips on real-world numbers and stats.',
      fr: 'Plus ou Moins. Pariez vos jetons sur des chiffres et stats réels.',
    },
    defaultSettings: {
      rounds: 10,
      category: 'all',
      betSeconds: 20,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 10, label: { en: '10', fr: '10' } },
          { value: 15, label: { en: '15', fr: '15' } },
        ],
      },
      {
        key: 'category',
        label: { en: 'Category', fr: 'Catégorie' },
        options: [
          { value: 'all', label: { en: 'All Mixed', fr: 'Tout mélangé' } },
          { value: 'geography', label: { en: 'Populations', fr: 'Populations' } },
          { value: 'movies', label: { en: 'Box Office', fr: 'Box-Office' } },
          { value: 'music', label: { en: 'Spotify Streams', fr: 'Streams Spotify' } },
          { value: 'world', label: { en: 'World Records', fr: 'Records du monde' } },
        ],
      },
    ],
  },
  {
    id: 'bombsquad',
    native: true,
    accent: '#EF4444',
    players: '2–8',
    name: { en: 'BombSquad', fr: 'BombSquad' },
    tagline: {
      en: 'Co-op bomb defusal. Bomb on the main screen, manual split across phones.',
      fr: 'Désamorçage en équipe. La bombe sur l’écran principal, le manuel sur vos téléphones.',
    },
    defaultSettings: {
      difficulty: 'normal',
      timeSeconds: 180,
    },
    settingsSchema: [
      {
        key: 'timeSeconds',
        label: { en: 'Bomb Timer', fr: 'Chrono' },
        options: [
          { value: 180, label: { en: '3:00 (Tense)', fr: '3:00 (Tendu)' } },
          { value: 240, label: { en: '4:00 (Classic)', fr: '4:00 (Classique)' } },
        ],
      },
      {
        key: 'difficulty',
        label: { en: 'Difficulty', fr: 'Difficulté' },
        options: [
          { value: 'normal', label: { en: 'Normal', fr: 'Normal' } },
          { value: 'hard', label: { en: 'Hard', fr: 'Difficile' } },
        ],
      },
    ],
  },
  {
    id: 'emojirush',
    native: true,
    accent: '#F59E0B',
    players: '3–10',
    name: { en: 'EmojiRush', fr: 'EmojiRush' },
    tagline: {
      en: 'Describe a movie or song using only emojis while everyone races to buzz in',
      fr: 'Faites deviner un film ou une chanson en emojis pendant que les autres buzzent',
    },
    defaultSettings: {
      rounds: 8,
      roundSeconds: 60,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 12, label: { en: '12', fr: '12' } },
        ],
      },
      {
        key: 'roundSeconds',
        label: { en: 'Timer', fr: 'Chrono' },
        options: [
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 60, label: { en: '60s', fr: '60s' } },
        ],
      },
    ],
  },
  {
    id: 'ransomnote',
    native: true,
    accent: '#EC4899',
    players: '3–10',
    name: { en: 'RansomNote', fr: 'RansomNote' },
    tagline: {
      en: 'Build funny answers using random fridge-magnet word tiles',
      fr: 'Composez des réponses avec des mots magnétiques tirés au hasard',
    },
    defaultSettings: {
      rounds: 5,
      buildSeconds: 60,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
        ],
      },
      {
        key: 'buildSeconds',
        label: { en: 'Build Time', fr: 'Temps' },
        options: [
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 60, label: { en: '60s', fr: '60s' } },
        ],
      },
    ],
  },
  {
    id: 'wikiredact',
    native: true,
    accent: '#38BDF8',
    players: '2–10',
    name: { en: 'WikiRedact', fr: 'WikiRedact' },
    tagline: {
      en: 'Reveal a redacted Wikipedia article word by word and race to guess the title',
      fr: 'Dévoilez un article Wikipédia censuré mot par mot et trouvez le titre',
    },
    defaultSettings: {
      rounds: 5,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Articles', fr: 'Articles' },
        options: [
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
        ],
      },
    ],
  },
  {
    id: 'vibecheck',
    native: true,
    accent: '#A855F7',
    players: '3–10',
    name: { en: 'VibeCheck', fr: 'VibeCheck' },
    tagline: {
      en: 'Secretly rank 5 items from 1 to 5 and see who matches the Vibe Master',
      fr: 'Classez 5 choix de 1 à 5 et devinez l’ordre du Vibe Master',
    },
    defaultSettings: {
      rounds: 5,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
        ],
      },
    ],
  },
];
