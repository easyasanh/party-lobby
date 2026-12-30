export const PLAYER_COLORS = [
  '#FF4D6D',
  '#FF9F1C',
  '#2EC4B6',
  '#3A86FF',
  '#9B5DE5',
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
          { value: 'family', label: { en: 'Everyday', fr: 'Quotidien' } },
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
      themePack: 'all',
      decades: ['1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s'],
      genres: ['Pop', 'Rock', 'Hip-Hop', 'R&B/Soul', 'Dance', 'Indie/Alt'],
    },
    settingsSchema: [
      {
        key: 'themePack',
        label: { en: 'Theme Pack', fr: 'Pack thématique' },
        options: [
          { value: 'all', label: { en: 'All Hits', fr: 'Tous les hits' } },
          { value: 'uk', label: { en: 'UK Bangers', fr: 'Hits UK' } },
          { value: 'french', label: { en: 'French Classics', fr: 'Classiques FR' } },
          { value: 'soundtracks', label: { en: 'Movies & Musicals', fr: 'Films & BO' } },
          { value: 'throwbacks', label: { en: '90s & 00s', fr: 'Années 90-2000' } },
          { value: 'golden', label: { en: '60s–80s Oldies', fr: '60s–80s' } },
          { value: 'floorfillers', label: { en: 'Party Anthems', fr: 'Soirée / Dance' } },
          { value: 'rock', label: { en: 'Rock & Indie', fr: 'Rock & Indie' } },
          { value: 'hiphop_rnb', label: { en: 'Hip-Hop & R&B', fr: 'Hip-Hop & R&B' } },
          { value: 'modern', label: { en: 'Modern (2015+)', fr: 'Récents (2015+)' } },
        ],
      },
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
      {
        key: 'decades',
        multiSelect: true,
        label: { en: 'Decades', fr: 'Décennies' },
        options: [
          { value: '1960s', label: { en: '60s', fr: '60s' } },
          { value: '1970s', label: { en: '70s', fr: '70s' } },
          { value: '1980s', label: { en: '80s', fr: '80s' } },
          { value: '1990s', label: { en: '90s', fr: '90s' } },
          { value: '2000s', label: { en: '00s', fr: '00s' } },
          { value: '2010s', label: { en: '10s', fr: '10s' } },
          { value: '2020s', label: { en: '20s', fr: '20s' } },
        ],
      },
      {
        key: 'genres',
        multiSelect: true,
        label: { en: 'Genres', fr: 'Genres' },
        options: [
          { value: 'Pop', label: { en: 'Pop', fr: 'Pop' } },
          { value: 'Rock', label: { en: 'Rock', fr: 'Rock' } },
          { value: 'Hip-Hop', label: { en: 'Hip-Hop', fr: 'Hip-Hop' } },
          { value: 'R&B/Soul', label: { en: 'R&B/Soul', fr: 'R&B/Soul' } },
          { value: 'Dance', label: { en: 'Dance', fr: 'Dance' } },
          { value: 'Indie/Alt', label: { en: 'Indie/Alt', fr: 'Indie/Alt' } },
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
      showVoterBreakdown: true,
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
          { value: 'family', label: { en: 'Wholesome', fr: 'Sympa' } },
          { value: 'chaos', label: { en: 'Party Chaos', fr: 'Chaos' } },
          { value: 'deep', label: { en: 'Spicy / Deep', fr: 'Pimenté' } },
        ],
      },
      {
        key: 'voteSeconds',
        label: { en: 'Vote Timer', fr: 'Chrono' },
        options: [
          { value: 15, label: { en: '15s', fr: '15s' } },
          { value: 25, label: { en: '25s', fr: '25s' } },
          { value: 40, label: { en: '40s', fr: '40s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
      {
        key: 'showVoterBreakdown',
        label: { en: 'Show Who Voted', fr: 'Afficher les votes' },
        options: [
          { value: true, label: { en: 'On', fr: 'Oui' } },
          { value: false, label: { en: 'Off', fr: 'Non' } },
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
      betSeconds: 25,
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
        key: 'betSeconds',
        label: { en: 'Bet Timer', fr: 'Chrono' },
        options: [
          { value: 15, label: { en: '15s', fr: '15s' } },
          { value: 25, label: { en: '25s', fr: '25s' } },
          { value: 40, label: { en: '40s', fr: '40s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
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
  {
    id: 'majorityrules',
    native: true,
    accent: '#2EC4B6',
    players: '3–12',
    name: { en: 'Majority Rules', fr: 'La Majorité' },
    tagline: {
      en: 'Answer a simple prompt and score only if you match the most popular answer in the room',
      fr: 'Répondez à une question simple et marquez uniquement si vous suivez la majorité',
    },
    defaultSettings: {
      rounds: 8,
      timerSeconds: 30,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 6, label: { en: '6', fr: '6' } },
          { value: 8, label: { en: '8', fr: '8' } },
          { value: 12, label: { en: '12', fr: '12' } },
        ],
      },
      {
        key: 'timerSeconds',
        label: { en: 'Timer', fr: 'Chrono' },
        options: [
          { value: 20, label: { en: '20s', fr: '20s' } },
          { value: 30, label: { en: '30s', fr: '30s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
    ],
  },
  {
    id: 'twofacedjudge',
    native: true,
    accent: '#E59F3C',
    players: '3–10',
    name: { en: 'Two-Faced Judge', fr: 'Juge Double-Face' },
    tagline: {
      en: 'The Judge has a secret scoring bias. Answer the prompt, then guess what rule they were using.',
      fr: 'Le Juge suit un critère secret. Répondez, puis devinez quelle règle cachée il utilisait.',
    },
    defaultSettings: {
      rounds: 5,
      timerSeconds: 45,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 4, label: { en: '4', fr: '4' } },
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 8, label: { en: '8', fr: '8' } },
        ],
      },
      {
        key: 'timerSeconds',
        label: { en: 'Timer', fr: 'Chrono' },
        options: [
          { value: 30, label: { en: '30s', fr: '30s' } },
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
    ],
  },
  {
    id: 'codenames',
    native: true,
    accent: '#D64545',
    players: '4–12',
    name: { en: 'Codenames', fr: 'Codenames' },
    tagline: {
      en: 'Two teams, one 5x5 word grid. Spymasters see the secret keycard on their phones and give 1-word clues.',
      fr: 'Deux équipes, une grille de 25 mots. Les Maîtres-Espions voient la carte secrète sur leur téléphone.',
    },
    defaultSettings: {
      clueTimer: 0,
    },
    settingsSchema: [
      {
        key: 'clueTimer',
        label: { en: 'Turn Timer', fr: 'Chrono' },
        options: [
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
          { value: 60, label: { en: '60s', fr: '60s' } },
          { value: 90, label: { en: '90s', fr: '90s' } },
        ],
      },
    ],
  },
  {
    id: 'handandbrain',
    native: true,
    accent: '#E59F3C',
    players: '2–8',
    name: { en: 'Hand & Brain Chess', fr: 'Échecs Main & Cerveau' },
    tagline: {
      en: 'One player is the Brain and calls a piece type; the Hand must move one of those pieces on the board.',
      fr: "Le Cerveau annonce un type de pièce ; la Main doit jouer l'une de ces pièces sur l'échiquier.",
    },
    defaultSettings: {
      mode: 'teams',
      clockMinutes: 0,
      botDifficulty: 'club',
    },
    settingsSchema: [
      {
        key: 'mode',
        label: { en: 'Mode', fr: 'Mode' },
        options: [
          { value: 'teams', label: { en: '2v2 Teams', fr: 'Équipes 2v2' } },
          { value: 'coop_ai', label: { en: 'Co-op vs Bot', fr: 'Coop vs Bot' } },
        ],
      },
      {
        key: 'clockMinutes',
        label: { en: 'Clock', fr: 'Pendule' },
        options: [
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
          { value: 5, label: { en: '5 min', fr: '5 min' } },
          { value: 10, label: { en: '10 min', fr: '10 min' } },
        ],
      },
      {
        key: 'botDifficulty',
        label: { en: 'Bot Level', fr: 'Niveau Bot' },
        options: [
          { value: 'casual', label: { en: 'Casual', fr: 'Détente' } },
          { value: 'club', label: { en: 'Club', fr: 'Club' } },
          { value: 'sharp', label: { en: 'Sharp', fr: 'Coriace' } },
        ],
      },
    ],
  },
  {
    id: 'trivia',
    native: true,
    accent: '#2EC4B6',
    players: '2–12',
    name: { en: 'Boardroom Trivia', fr: 'Quiz du Salon' },
    tagline: {
      en: 'Classic multiple-choice quiz where you mix and match difficulties from easy crowd-pleasers to niche deep cuts.',
      fr: 'Quiz à choix multiples où vous combinez les niveaux de difficulté, des questions faciles aux pépites pointues.',
    },
    defaultSettings: {
      difficulties: ['easy', 'medium', 'hard', 'niche'],
      categories: ['general', 'science', 'history', 'world', 'pop', 'sport', 'food'],
      rounds: 10,
      timerSeconds: 20,
    },
    settingsSchema: [
      {
        key: 'difficulties',
        multiSelect: true,
        label: { en: 'Difficulties', fr: 'Difficultés' },
        options: [
          { value: 'easy', label: { en: 'Easy', fr: 'Facile' } },
          { value: 'medium', label: { en: 'Medium', fr: 'Moyen' } },
          { value: 'hard', label: { en: 'Hard', fr: 'Difficile' } },
          { value: 'niche', label: { en: 'Niche', fr: 'Pointu' } },
        ],
      },
      {
        key: 'categories',
        multiSelect: true,
        label: { en: 'Categories', fr: 'Catégories' },
        options: [
          { value: 'general', label: { en: 'General', fr: 'Culture G' } },
          { value: 'science', label: { en: 'Science', fr: 'Science' } },
          { value: 'history', label: { en: 'History', fr: 'Histoire' } },
          { value: 'world', label: { en: 'World', fr: 'Monde' } },
          { value: 'pop', label: { en: 'Pop & Music', fr: 'Pop & Ciné' } },
          { value: 'sport', label: { en: 'Sport', fr: 'Sport' } },
          { value: 'food', label: { en: 'Food', fr: 'Cuisine' } },
        ],
      },
      {
        key: 'rounds',
        label: { en: 'Questions', fr: 'Questions' },
        options: [
          { value: 10, label: { en: '10', fr: '10' } },
          { value: 15, label: { en: '15', fr: '15' } },
          { value: 20, label: { en: '20', fr: '20' } },
        ],
      },
      {
        key: 'timerSeconds',
        label: { en: 'Timer', fr: 'Chrono' },
        options: [
          { value: 15, label: { en: '15s', fr: '15s' } },
          { value: 20, label: { en: '20s', fr: '20s' } },
          { value: 30, label: { en: '30s', fr: '30s' } },
        ],
      },
    ],
  },
  {
    id: 'articulate',
    native: true,
    accent: '#FF9F1C',
    players: '4–12',
    name: { en: 'Articulate!', fr: 'Articulate !' },
    tagline: {
      en: 'Fast-talking team description race around the 6-category board. Describe as many words as you can in 30 seconds.',
      fr: 'Course de description rapide en équipe autour du plateau à 6 catégories. Faites deviner un maximum de mots en 30 secondes.',
    },
    defaultSettings: {
      targetSpaces: 24,
      turnSeconds: 30,
    },
    settingsSchema: [
      {
        key: 'targetSpaces',
        label: { en: 'Track Length', fr: 'Piste' },
        options: [
          { value: 18, label: { en: '18 (Quick)', fr: '18 (Rapide)' } },
          { value: 24, label: { en: '24 (Classic)', fr: '24 (Classique)' } },
          { value: 32, label: { en: '32 (Long)', fr: '32 (Long)' } },
        ],
      },
      {
        key: 'turnSeconds',
        label: { en: 'Turn Timer', fr: 'Chrono' },
        options: [
          { value: 30, label: { en: '30s', fr: '30s' } },
          { value: 45, label: { en: '45s', fr: '45s' } },
        ],
      },
    ],
  },
  {
    id: 'geoguess',
    native: true,
    accent: '#2EC4B6',
    players: '1–12',
    name: { en: 'Where in the World?', fr: 'Où dans le monde ?' },
    tagline: {
      en: 'See a photo of a real place and pick its name from four choices.',
      fr: 'Découvrez la photo d’un vrai lieu et choisissez son nom parmi quatre.',
    },
    defaultSettings: {
      difficulties: ['easy'],
      rounds: 8,
      timerSeconds: 20,
    },
    settingsSchema: [
      {
        key: 'difficulties',
        multiSelect: true,
        label: { en: 'Difficulties', fr: 'Difficultés' },
        options: [
          { value: 'easy', label: { en: 'Easy', fr: 'Facile' } },
          { value: 'medium', label: { en: 'Medium', fr: 'Moyen' } },
          { value: 'hard', label: { en: 'Hard', fr: 'Difficile' } },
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
        key: 'timerSeconds',
        label: { en: 'Timer', fr: 'Chrono' },
        options: [
          { value: 15, label: { en: '15s', fr: '15s' } },
          { value: 20, label: { en: '20s', fr: '20s' } },
          { value: 30, label: { en: '30s', fr: '30s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
    ],
  },
  {
    id: 'fibbage',
    native: true,
    accent: '#E59F3C',
    players: '2–10',
    name: { en: 'Fibbage', fr: 'Fibbage' },
    tagline: {
      en: 'Invent convincing lies to fill in the blank of a weird true fact. Spot the truth and fool your friends.',
      fr: 'Inventez des mensonges crédibles pour compléter un fait insolite. Trouvez la vérité et piégez vos amis.',
    },
    defaultSettings: {
      rounds: 7,
      writeSeconds: 60,
      voteSeconds: 30,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 5, label: { en: '5', fr: '5' } },
          { value: 7, label: { en: '7 (Classic)', fr: '7 (Classique)' } },
          { value: 9, label: { en: '9', fr: '9' } },
        ],
      },
      {
        key: 'writeSeconds',
        label: { en: 'Write Timer', fr: 'Écriture' },
        options: [
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 60, label: { en: '60s', fr: '60s' } },
          { value: 90, label: { en: '90s', fr: '90s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
      {
        key: 'voteSeconds',
        label: { en: 'Vote Timer', fr: 'Vote' },
        options: [
          { value: 30, label: { en: '30s', fr: '30s' } },
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
    ],
  },
  {
    id: 'quiplash',
    native: true,
    accent: '#2EC4B6',
    players: '3–10',
    name: { en: 'Quiplash', fr: 'Quiplash' },
    tagline: {
      en: 'Head-to-head comedy battles. Two players answer the same prompt, everyone else votes for the funniest.',
      fr: 'Duels d’humour face à face. Deux joueurs répondent à la même question, les autres votent pour la plus drôle.',
    },
    defaultSettings: {
      rounds: 3,
      writeSeconds: 60,
      voteSeconds: 25,
    },
    settingsSchema: [
      {
        key: 'rounds',
        label: { en: 'Rounds', fr: 'Manches' },
        options: [
          { value: 2, label: { en: '2', fr: '2' } },
          { value: 3, label: { en: '3 (Classic)', fr: '3 (Classique)' } },
          { value: 4, label: { en: '4', fr: '4' } },
        ],
      },
      {
        key: 'writeSeconds',
        label: { en: 'Write Timer', fr: 'Écriture' },
        options: [
          { value: 45, label: { en: '45s', fr: '45s' } },
          { value: 60, label: { en: '60s', fr: '60s' } },
          { value: 90, label: { en: '90s', fr: '90s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
      {
        key: 'voteSeconds',
        label: { en: 'Vote Timer', fr: 'Vote' },
        options: [
          { value: 25, label: { en: '25s', fr: '25s' } },
          { value: 35, label: { en: '35s', fr: '35s' } },
          { value: 0, label: { en: 'Off', fr: 'Aucun' } },
        ],
      },
    ],
  },
];
