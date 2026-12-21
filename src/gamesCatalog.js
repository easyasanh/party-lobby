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
    url: 'https://wavelength.hariz.co.uk',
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
    url: 'https://fakeartist.hariz.co.uk',
    accent: '#FF9F1C',
    players: '3–10',
    name: { en: 'Fake Artist', fr: 'Faux Artiste' },
    tagline: {
      en: 'Draw one stroke each — spot who doesn’t know the word!',
      fr: 'Un trait chacun — démasquez celui qui ne connaît pas le mot !',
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
    url: 'https://justone.hariz.co.uk',
    accent: '#3A86FF',
    players: '3–10',
    name: { en: 'Just One', fr: 'Just One' },
    tagline: {
      en: 'Co-op word guessing — duplicate clues cancel out!',
      fr: 'Jeu coopératif — les indices identiques s’annulent !',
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
    url: 'https://hitster.hariz.co.uk',
    accent: '#9B5DE5',
    players: '2–10',
    name: { en: 'Hitster', fr: 'Hitster' },
    tagline: {
      en: 'Listen to hits, build your music timeline & steal with tokens',
      fr: 'Écoutez des hits, placez-les dans le temps et volez des cartes',
    },
    defaultSettings: {
      winTarget: 10,
      audioSource: 'itunes',
    },
    settingsSchema: [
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
];
