import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  Crown,
  Skull,
  Shield,
  Volume2,
  VolumeX,
  Shuffle,
  Play,
  SkipForward,
  Check,
  Trophy,
  RotateCcw,
  Users,
  Send,
  Eye,
  EyeOff,
  Sparkles,
  MessageSquare,
  Clock,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';
import { hapticSuccess, hapticError, hapticTurn } from '../utils/haptics';

/* ============================================================================
 *  628 BILINGUAL EN (BRITISH ENGLISH) / FR CODENAMES WORD BANK
 * ========================================================================== */
const WORD_BANK = [
  ['Crown', 'Couronne'],
  ['Bridge', 'Pont'],
  ['Pitch', 'Terrain'],
  ['Tube', 'Tube'],
  ['Ring', 'Anneau'],
  ['Bank', 'Banque'],
  ['Mercury', 'Mercure'],
  ['Spy', 'Espion'],
  ['Torch', 'Torche'],
  ['Queue', 'File'],
  ['Flat', 'Appartement'],
  ['Boot', 'Botte'],
  ['Pound', 'Sterling'],
  ['Cricket', 'Cricket'],
  ['Chip', 'Jeton'],
  ['Shadow', 'Ombre'],
  ['Key', 'Clé'],
  ['Ghost', 'Fantôme'],
  ['Diamond', 'Diamant'],
  ['Train', 'Train'],
  ['Actor', 'Acteur'],
  ['Africa', 'Afrique'],
  ['Agent', 'Agent'],
  ['Air', 'Air'],
  ['Airport', 'Aéroport'],
  ['Alarm', 'Alarme'],
  ['Alien', 'Extraterrestre'],
  ['America', 'Amérique'],
  ['Anchor', 'Ancre'],
  ['Angel', 'Ange'],
  ['Apple', 'Pomme'],
  ['Arch', 'Arche'],
  ['Arm', 'Bras'],
  ['Armour', 'Armure'],
  ['Arrow', 'Flèche'],
  ['Astronaut', 'Astronaute'],
  ['Atlas', 'Atlas'],
  ['Australia', 'Australie'],
  ['Back', 'Dos'],
  ['Badge', 'Insigne'],
  ['Bag', 'Sac'],
  ['Balance', 'Balance'],
  ['Ball', 'Balle'],
  ['Balloon', 'Ballon'],
  ['Band', 'Bande'],
  ['Bar', 'Bar'],
  ['Bark', 'Écorce'],
  ['Barrel', 'Tonneau'],
  ['Bat', 'Chauve-souris'],
  ['Bath', 'Bain'],
  ['Battery', 'Batterie'],
  ['Beach', 'Plage'],
  ['Bear', 'Ours'],
  ['Beat', 'Rythme'],
  ['Bed', 'Lit'],
  ['Bell', 'Cloche'],
  ['Belt', 'Ceinture'],
  ['Bench', 'Banc'],
  ['Bill', 'Facture'],
  ['Biscuit', 'Biscuit'],
  ['Blade', 'Lame'],
  ['Block', 'Bloc'],
  ['Board', 'Planche'],
  ['Boat', 'Bateau'],
  ['Bolt', 'Boulon'],
  ['Bomb', 'Bombe'],
  ['Bond', 'Pacte'],
  ['Bone', 'Os'],
  ['Book', 'Livre'],
  ['Bottle', 'Bouteille'],
  ['Bow', 'Arc'],
  ['Box', 'Boîte'],
  ['Bread', 'Pain'],
  ['Brick', 'Brique'],
  ['Brush', 'Brosse'],
  ['Bubble', 'Bulle'],
  ['Bug', 'Insecte'],
  ['Bulb', 'Ampoule'],
  ['Bull', 'Taureau'],
  ['Button', 'Bouton'],
  ['Cabin', 'Cabane'],
  ['Cable', 'Câble'],
  ['Cactus', 'Cactus'],
  ['Cake', 'Gâteau'],
  ['Camera', 'Caméra'],
  ['Camp', 'Camp'],
  ['Canal', 'Canal'],
  ['Candle', 'Bougie'],
  ['Cannon', 'Canon'],
  ['Canvas', 'Tableau'],
  ['Cap', 'Casquette'],
  ['Cape', 'Cap'],
  ['Capital', 'Capitale'],
  ['Captain', 'Capitaine'],
  ['Car', 'Voiture'],
  ['Card', 'Carte'],
  ['Casino', 'Casino'],
  ['Cast', 'Plâtre'],
  ['Castle', 'Château'],
  ['Cat', 'Chat'],
  ['Cave', 'Grotte'],
  ['Cell', 'Cellule'],
  ['Centaur', 'Centaure'],
  ['Centre', 'Centre'],
  ['Chain', 'Chaîne'],
  ['Chair', 'Chaise'],
  ['Change', 'Monnaie'],
  ['Charge', 'Charge'],
  ['Check', 'Chèque'],
  ['Cheese', 'Fromage'],
  ['Cherry', 'Cerise'],
  ['Chess', 'Échecs'],
  ['Chest', 'Coffre'],
  ['Chicken', 'Poulet'],
  ['China', 'Chine'],
  ['Chips', 'Frites'],
  ['Chocolate', 'Chocolat'],
  ['Church', 'Église'],
  ['Cinema', 'Cinéma'],
  ['Circle', 'Cercle'],
  ['Circus', 'Cirque'],
  ['Cliff', 'Falaise'],
  ['Clock', 'Horloge'],
  ['Cloud', 'Nuage'],
  ['Clown', 'Clown'],
  ['Club', 'Club'],
  ['Coach', 'Car'],
  ['Coal', 'Charbon'],
  ['Coat', 'Manteau'],
  ['Code', 'Code'],
  ['Coffee', 'Café'],
  ['Coin', 'Pièce'],
  ['Cold', 'Froid'],
  ['Collar', 'Collier'],
  ['Colour', 'Couleur'],
  ['Compass', 'Boussole'],
  ['Computer', 'Ordinateur'],
  ['Concert', 'Concert'],
  ['Cook', 'Cuisinier'],
  ['Copper', 'Cuivre'],
  ['Cork', 'Bouchon'],
  ['Cotton', 'Coton'],
  ['Court', 'Cour'],
  ['Cover', 'Couverture'],
  ['Cow', 'Vache'],
  ['Crab', 'Crabe'],
  ['Crane', 'Grue'],
  ['Crash', 'Accident'],
  ['Cream', 'Crème'],
  ['Cross', 'Croix'],
  ['Crow', 'Corbeau'],
  ['Crystal', 'Cristal'],
  ['Cup', 'Tasse'],
  ['Curtain', 'Rideau'],
  ['Cycle', 'Cycle'],
  ['Dam', 'Barrage'],
  ['Dance', 'Danse'],
  ['Date', 'Date'],
  ['Day', 'Jour'],
  ['Deck', 'Terrasse'],
  ['Deer', 'Cerf'],
  ['Desert', 'Désert'],
  ['Detective', 'Détective'],
  ['Devil', 'Diable'],
  ['Dice', 'Dé'],
  ['Dinosaur', 'Dinosaure'],
  ['Doctor', 'Médecin'],
  ['Dog', 'Chien'],
  ['Doll', 'Poupée'],
  ['Dollar', 'Dollar'],
  ['Dolphin', 'Dauphin'],
  ['Door', 'Porte'],
  ['Dragon', 'Dragon'],
  ['Dream', 'Rêve'],
  ['Dress', 'Robe'],
  ['Drill', 'Perceuse'],
  ['Drop', 'Goutte'],
  ['Drum', 'Tambour'],
  ['Duck', 'Canard'],
  ['Dust', 'Poussière'],
  ['Dwarf', 'Nain'],
  ['Eagle', 'Aigle'],
  ['Earth', 'Terre'],
  ['Egg', 'Œuf'],
  ['Egypt', 'Égypte'],
  ['Elephant', 'Éléphant'],
  ['Elf', 'Elfe'],
  ['Engine', 'Moteur'],
  ['England', 'Angleterre'],
  ['Europe', 'Europe'],
  ['Eye', 'Œil'],
  ['Face', 'Visage'],
  ['Fair', 'Foire'],
  ['Fairy', 'Fée'],
  ['Fall', 'Chute'],
  ['Fan', 'Ventilateur'],
  ['Farm', 'Ferme'],
  ['Feather', 'Plume'],
  ['Fence', 'Clôture'],
  ['Field', 'Champ'],
  ['File', 'Dossier'],
  ['Film', 'Film'],
  ['Fire', 'Feu'],
  ['Fish', 'Poisson'],
  ['Flag', 'Drapeau'],
  ['Flame', 'Flamme'],
  ['Flash', 'Éclair'],
  ['Flood', 'Inondation'],
  ['Floor', 'Sol'],
  ['Flower', 'Fleur'],
  ['Flute', 'Flûte'],
  ['Fly', 'Mouche'],
  ['Fog', 'Brouillard'],
  ['Foot', 'Pied'],
  ['Football', 'Football'],
  ['Force', 'Force'],
  ['Forest', 'Forêt'],
  ['Fork', 'Fourchette'],
  ['Fort', 'Fort'],
  ['Fountain', 'Fontaine'],
  ['Fox', 'Renard'],
  ['Frame', 'Cadre'],
  ['France', 'France'],
  ['Fridge', 'Frigo'],
  ['Frog', 'Grenouille'],
  ['Galaxy', 'Galaxie'],
  ['Game', 'Jeu'],
  ['Garden', 'Jardin'],
  ['Gas', 'Gaz'],
  ['Gate', 'Portail'],
  ['Gear', 'Engrenage'],
  ['Genie', 'Génie'],
  ['Germany', 'Allemagne'],
  ['Giant', 'Géant'],
  ['Gift', 'Cadeau'],
  ['Glass', 'Verre'],
  ['Globe', 'Globe'],
  ['Glove', 'Gant'],
  ['Goal', 'But'],
  ['Goat', 'Chèvre'],
  ['Gold', 'Or'],
  ['Golf', 'Golf'],
  ['Grape', 'Raisin'],
  ['Grass', 'Herbe'],
  ['Grave', 'Tombe'],
  ['Greece', 'Grèce'],
  ['Green', 'Vert'],
  ['Guitar', 'Guitare'],
  ['Gum', 'Gomme'],
  ['Hall', 'Hall'],
  ['Hammer', 'Marteau'],
  ['Hand', 'Main'],
  ['Harbour', 'Havre'],
  ['Hat', 'Chapeau'],
  ['Head', 'Tête'],
  ['Heart', 'Cœur'],
  ['Helmet', 'Casque'],
  ['Hero', 'Héros'],
  ['Hockey', 'Hockey'],
  ['Hole', 'Trou'],
  ['Holiday', 'Vacances'],
  ['Hollywood', 'Hollywood'],
  ['Home', 'Maison'],
  ['Honey', 'Miel'],
  ['Hood', 'Capuche'],
  ['Hook', 'Crochet'],
  ['Horn', 'Corne'],
  ['Horse', 'Cheval'],
  ['Hospital', 'Hôpital'],
  ['Hotel', 'Hôtel'],
  ['Ice', 'Glace'],
  ['Igloo', 'Igloo'],
  ['India', 'Inde'],
  ['Ink', 'Encre'],
  ['Iron', 'Fer'],
  ['Island', 'Île'],
  ['Italy', 'Italie'],
  ['Ivory', 'Ivoire'],
  ['Jack', 'Valet'],
  ['Jacket', 'Veste'],
  ['Jail', 'Cachot'],
  ['Jam', 'Confiture'],
  ['Japan', 'Japon'],
  ['Jazz', 'Jazz'],
  ['Jet', 'Jet'],
  ['Jewel', 'Bijou'],
  ['Joker', 'Joker'],
  ['Judge', 'Juge'],
  ['Jungle', 'Jungle'],
  ['Kangaroo', 'Kangourou'],
  ['King', 'Roi'],
  ['Kiss', 'Baiser'],
  ['Kitchen', 'Cuisine'],
  ['Kite', 'Cerf-volant'],
  ['Knife', 'Couteau'],
  ['Knight', 'Chevalier'],
  ['Knot', 'Nœud'],
  ['Lab', 'Labo'],
  ['Ladder', 'Échelle'],
  ['Lady', 'Dame'],
  ['Lake', 'Lac'],
  ['Lamp', 'Lampe'],
  ['Laser', 'Laser'],
  ['Lava', 'Lave'],
  ['Lawyer', 'Avocat'],
  ['Lead', 'Plomb'],
  ['Leaf', 'Feuille'],
  ['Lemon', 'Citron'],
  ['Letter', 'Lettre'],
  ['Library', 'Bibliothèque'],
  ['Life', 'Vie'],
  ['Lift', 'Ascenseur'],
  ['Light', 'Lumière'],
  ['Lightning', 'Foudre'],
  ['Lime', 'Citron vert'],
  ['Line', 'Ligne'],
  ['Link', 'Lien'],
  ['Lion', 'Lion'],
  ['Lock', 'Serrure'],
  ['Log', 'Bûche'],
  ['London', 'Londres'],
  ['Lorry', 'Camion'],
  ['Love', 'Amour'],
  ['Luck', 'Chance'],
  ['Machine', 'Machine'],
  ['Magic', 'Magie'],
  ['Mail', 'Courrier'],
  ['Map', 'Plan'],
  ['Marble', 'Marbre'],
  ['March', 'Marche'],
  ['Market', 'Marché'],
  ['Mars', 'Mars'],
  ['Mask', 'Masque'],
  ['Match', 'Allumette'],
  ['Mermaid', 'Sirène'],
  ['Metal', 'Métal'],
  ['Mexico', 'Mexique'],
  ['Mill', 'Moulin'],
  ['Million', 'Million'],
  ['Mine', 'Mine'],
  ['Mint', 'Menthe'],
  ['Mirror', 'Miroir'],
  ['Missile', 'Missile'],
  ['Model', 'Modèle'],
  ['Mole', 'Taupe'],
  ['Money', 'Espèces'],
  ['Monster', 'Monstre'],
  ['Moon', 'Lune'],
  ['Moscow', 'Moscou'],
  ['Mouse', 'Souris'],
  ['Mummy', 'Momie'],
  ['Museum', 'Musée'],
  ['Music', 'Musique'],
  ['Nail', 'Clou'],
  ['Navy', 'Marine'],
  ['Needle', 'Aiguille'],
  ['Net', 'Filet'],
  ['Night', 'Nuit'],
  ['Ninja', 'Ninja'],
  ['North', 'Nord'],
  ['Note', 'Note'],
  ['Novel', 'Roman'],
  ['Nurse', 'Infirmière'],
  ['Nut', 'Noix'],
  ['Ocean', 'Océan'],
  ['Oil', 'Huile'],
  ['Olympic', 'Olympique'],
  ['Opera', 'Opéra'],
  ['Orange', 'Orange'],
  ['Orbit', 'Orbite'],
  ['Organ', 'Orgue'],
  ['Pack', 'Paquet'],
  ['Page', 'Page'],
  ['Paint', 'Peinture'],
  ['Palace', 'Palais'],
  ['Palm', 'Paume'],
  ['Pan', 'Poêle'],
  ['Paper', 'Papier'],
  ['Parachute', 'Parachute'],
  ['Paris', 'Paris'],
  ['Park', 'Parc'],
  ['Party', 'Fête'],
  ['Pass', 'Passe'],
  ['Passport', 'Passeport'],
  ['Pavement', 'Trottoir'],
  ['Peak', 'Pic'],
  ['Pearl', 'Perle'],
  ['Pen', 'Stylo'],
  ['Penguin', 'Pingouin'],
  ['Petrol', 'Essence'],
  ['Piano', 'Piano'],
  ['Pie', 'Tarte'],
  ['Pig', 'Cochon'],
  ['Pilot', 'Pilote'],
  ['Pin', 'Épingle'],
  ['Pine', 'Pin'],
  ['Pink', 'Fuchsia'],
  ['Pipe', 'Tuyau'],
  ['Pirate', 'Pirate'],
  ['Pistol', 'Pistolet'],
  ['Plane', 'Avion'],
  ['Planet', 'Planète'],
  ['Plant', 'Plante'],
  ['Plate', 'Assiette'],
  ['Play', 'Spectacle'],
  ['Plot', 'Complot'],
  ['Plug', 'Prise'],
  ['Pocket', 'Poche'],
  ['Point', 'Point'],
  ['Poison', 'Poison'],
  ['Pole', 'Pôle'],
  ['Police', 'Police'],
  ['Pool', 'Piscine'],
  ['Port', 'Port'],
  ['Post', 'Poteau'],
  ['Pot', 'Pot'],
  ['Press', 'Presse'],
  ['Prince', 'Prince'],
  ['Princess', 'Princesse'],
  ['Prison', 'Prison'],
  ['Pub', 'Pub'],
  ['Pump', 'Pompe'],
  ['Pyjamas', 'Pyjama'],
  ['Pyramid', 'Pyramide'],
  ['Quarter', 'Quart'],
  ['Queen', 'Reine'],
  ['Quiz', 'Quiz'],
  ['Race', 'Course'],
  ['Rain', 'Pluie'],
  ['Rainbow', 'Arc-en-ciel'],
  ['Rat', 'Rat'],
  ['Ray', 'Rayon'],
  ['Record', 'Disque'],
  ['Red', 'Rouge'],
  ['Reef', 'Récif'],
  ['Rifle', 'Fusil'],
  ['River', 'Rivière'],
  ['Road', 'Route'],
  ['Robot', 'Robot'],
  ['Rock', 'Rocher'],
  ['Rocket', 'Fusée'],
  ['Rome', 'Rome'],
  ['Room', 'Chambre'],
  ['Root', 'Racine'],
  ['Rope', 'Corde'],
  ['Rose', 'Rose'],
  ['Round', 'Rond'],
  ['Row', 'Rangée'],
  ['Rubber', 'Caoutchouc'],
  ['Rubbish', 'Déchets'],
  ['Ruby', 'Rubis'],
  ['Rugby', 'Rugby'],
  ['Ruler', 'Règle'],
  ['Saddle', 'Selle'],
  ['Safe', 'Coffre-fort'],
  ['Sail', 'Voile'],
  ['Satellite', 'Satellite'],
  ['Saw', 'Scie'],
  ['Scale', 'Écaille'],
  ['School', 'École'],
  ['Science', 'Science'],
  ['Scorpion', 'Scorpion'],
  ['Scotland', 'Écosse'],
  ['Screen', 'Écran'],
  ['Sea', 'Mer'],
  ['Seal', 'Phoque'],
  ['Season', 'Saison'],
  ['Seat', 'Siège'],
  ['Secret', 'Secret'],
  ['Seed', 'Graine'],
  ['Shark', 'Requin'],
  ['Sheet', 'Drap'],
  ['Shell', 'Coquille'],
  ['Shield', 'Bouclier'],
  ['Ship', 'Navire'],
  ['Shop', 'Boutique'],
  ['Shot', 'Tir'],
  ['Sign', 'Panneau'],
  ['Silk', 'Soie'],
  ['Silver', 'Argent'],
  ['Sink', 'Évier'],
  ['Siren', 'Gyrophare'],
  ['Skate', 'Patin'],
  ['Skeleton', 'Squelette'],
  ['Ski', 'Ski'],
  ['Skin', 'Peau'],
  ['Skull', 'Crâne'],
  ['Sky', 'Ciel'],
  ['Sleep', 'Sommeil'],
  ['Slide', 'Toboggan'],
  ['Smoke', 'Fumée'],
  ['Snake', 'Serpent'],
  ['Snow', 'Neige'],
  ['Snowman', 'Bonhomme'],
  ['Soldier', 'Soldat'],
  ['Sole', 'Semelle'],
  ['Song', 'Chanson'],
  ['Sound', 'Son'],
  ['Space', 'Espace'],
  ['Spade', 'Pelle'],
  ['Spain', 'Espagne'],
  ['Spark', 'Étincelle'],
  ['Spear', 'Lance'],
  ['Spell', 'Sort'],
  ['Spider', 'Araignée'],
  ['Spike', 'Pointe'],
  ['Spot', 'Tache'],
  ['Spring', 'Printemps'],
  ['Square', 'Carré'],
  ['Squid', 'Calmar'],
  ['Stadium', 'Stade'],
  ['Staff', 'Personnel'],
  ['Stage', 'Scène'],
  ['Stamp', 'Timbre'],
  ['Star', 'Étoile'],
  ['Station', 'Gare'],
  ['Statue', 'Statue'],
  ['Steam', 'Vapeur'],
  ['Steel', 'Acier'],
  ['Stick', 'Bâton'],
  ['Stock', 'Stock'],
  ['Stone', 'Pierre'],
  ['Storm', 'Orage'],
  ['Story', 'Histoire'],
  ['Straw', 'Paille'],
  ['Stream', 'Ruisseau'],
  ['Street', 'Rue'],
  ['Strike', 'Grève'],
  ['String', 'Ficelle'],
  ['Submarine', 'Sous-marin'],
  ['Suit', 'Costume'],
  ['Suitcase', 'Valise'],
  ['Summer', 'Été'],
  ['Sun', 'Soleil'],
  ['Surf', 'Surf'],
  ['Sweets', 'Bonbons'],
  ['Swing', 'Balançoire'],
  ['Switch', 'Interrupteur'],
  ['Sword', 'Épée'],
  ['Table', 'Table'],
  ['Tag', 'Étiquette'],
  ['Tail', 'Queue'],
  ['Tank', 'Char'],
  ['Tap', 'Robinet'],
  ['Tape', 'Ruban'],
  ['Target', 'Cible'],
  ['Tea', 'Thé'],
  ['Team', 'Équipe'],
  ['Telescope', 'Télescope'],
  ['Temple', 'Temple'],
  ['Theatre', 'Théâtre'],
  ['Thief', 'Voleur'],
  ['Thorn', 'Épine'],
  ['Thread', 'Fil'],
  ['Throne', 'Trône'],
  ['Thunder', 'Tonnerre'],
  ['Ticket', 'Billet'],
  ['Tide', 'Marée'],
  ['Tie', 'Cravate'],
  ['Tiger', 'Tigre'],
  ['Time', 'Temps'],
  ['Tin', 'Étain'],
  ['Tokyo', 'Tokyo'],
  ['Top', 'Sommet'],
  ['Tornado', 'Tornade'],
  ['Tower', 'Tour'],
  ['Toy', 'Jouet'],
  ['Track', 'Piste'],
  ['Trainers', 'Baskets'],
  ['Trap', 'Piège'],
  ['Treasure', 'Trésor'],
  ['Tree', 'Arbre'],
  ['Triangle', 'Triangle'],
  ['Trick', 'Ruse'],
  ['Trip', 'Voyage'],
  ['Trophy', 'Trophée'],
  ['Trumpet', 'Trompette'],
  ['Trunk', 'Tronc'],
  ['Tunnel', 'Tunnel'],
  ['Turkey', 'Dinde'],
  ['Tyre', 'Pneu'],
  ['Umbrella', 'Parapluie'],
  ['Unicorn', 'Licorne'],
  ['Uniform', 'Uniforme'],
  ['Universe', 'Univers'],
  ['Vacuum', 'Vide'],
  ['Valley', 'Vallée'],
  ['Vampire', 'Vampire'],
  ['Vault', 'Voûte'],
  ['Veil', 'Voilette'],
  ['Venice', 'Venise'],
  ['Venus', 'Vénus'],
  ['Viking', 'Viking'],
  ['Virus', 'Virus'],
  ['Volcano', 'Volcan'],
  ['Wall', 'Mur'],
  ['Walrus', 'Morse'],
  ['Wand', 'Baguette'],
  ['War', 'Guerre'],
  ['Watch', 'Montre'],
  ['Water', 'Eau'],
  ['Wave', 'Vague'],
  ['Wax', 'Cire'],
  ['Web', 'Toile'],
  ['Wedding', 'Mariage'],
  ['Well', 'Puits'],
  ['Whale', 'Baleine'],
  ['Wheel', 'Roue'],
  ['Whip', 'Fouet'],
  ['Whisky', 'Whisky'],
  ['White', 'Blanc'],
  ['Wig', 'Perruque'],
  ['Wind', 'Vent'],
  ['Wine', 'Vin'],
  ['Wing', 'Aile'],
  ['Winter', 'Hiver'],
  ['Wire', 'Fil de fer'],
  ['Witch', 'Sorcière'],
  ['Wizard', 'Sorcier'],
  ['Wolf', 'Loup'],
  ['Wood', 'Bois'],
  ['World', 'Monde'],
  ['Yacht', 'Yacht'],
  ['Zebra', 'Zèbre'],
  ['Zero', 'Zéro'],
  ['Zip', 'Fermeture'],
  ['Zombie', 'Zombie'],
  ['Zoo', 'Zoo'],
];

const DECK_STORAGE_KEY = 'codenames_deck_queue_v2';

/* ============================================================================
 *  BILINGUAL UI STRINGS (BRITISH ENGLISH / FRENCH, ZERO EM DASHES)
 * ========================================================================== */
const UI = {
  en: {
    crimson: 'Red Team',
    ochre: 'Blue Team',
    crimsonShort: 'Red',
    ochreShort: 'Blue',
    spymaster: 'Spymaster',
    operative: 'Operative',
    unassigned: 'Unassigned Players',
    autoBalance: 'Auto-Balance Teams',
    startMatch: 'Start Match',
    joinCrimson: 'Join Red',
    joinOchre: 'Join Blue',
    beSpymaster: 'Be Spymaster',
    stepDownSpymaster: 'Step Down as Spymaster',
    youAreSpymaster: 'You are Spymaster',
    teamSetupTitle: 'ASSEMBLE YOUR TEAMS',
    teamSetupSub: 'Pick a side on your phone and nominate one Spymaster per team.',
    noPlayersYet: 'Waiting for players to pick a team...',
    soloNote: 'Solo or pass-and-play ready: host can click cards directly on the board.',
    cluePhaseTitle: 'SPYMASTER CLUE',
    waitingForClue: 'Waiting for {who}...',
    skipClueVerbal: 'Skip Clue',
    skipClueVerbalFull: 'Skip Clue (Verbal)',
    verbalClueLabel: 'VERBAL CLUE',
    yourClueTurn: 'YOUR TURN: GIVE A CLUE',
    clueWordLabel: 'One-Word Clue',
    clueCountLabel: 'Number of Words (0 = Unlimited)',
    sendClue: 'Send Clue',
    clueInvalid: 'Enter a single word with no spaces.',
    guessesRemaining: '{n} left',
    unlimitedGuesses: 'Unlimited',
    endTurn: 'End Turn',
    tapToReveal: 'Tap any unrevealed word to guess',
    hostCanClick: 'Operatives tap on phones, or host clicks a word here',
    waitingOtherTeam: '{who} guessing...',
    spymasterKeycardTitle: 'SECRET KEYCARD',
    spymasterKeycardSub: 'Keep your screen hidden from operatives!',
    hideKeycard: 'Hide Keycard',
    showKeycard: 'Show Keycard',
    keyLegendCrimson: 'Red',
    keyLegendOchre: 'Blue',
    keyLegendNeutral: 'Bystander',
    keyLegendAssassin: 'Assassin',
    foundCrimson: '{word}: Red Agent!',
    foundOchre: '{word}: Blue Agent!',
    foundNeutral: '{word}: Innocent Bystander. Turn over.',
    foundAssassin: '{word}: THE ASSASSIN! Instant defeat!',
    turnEnded: '{team} ended their turn.',
    gameOver: 'MATCH COMPLETE',
    winsBanner: '{team} WINS!',
    winReasonCleared: 'All secret agents uncovered!',
    winReasonOpponentCleared: 'Their final agent was uncovered by the opposition!',
    winReasonAssassin: 'The opposition triggered the Assassin!',
    newBoardSameTeams: 'New Board (Same Teams)',
    switchTeams: 'Switch Teams & Roles',
    exitMidGame: 'Teams / Roles',
    resetTeamsRoles: 'Reset Teams & Roles',
    makeSpymaster: 'Make Spymaster',
    makeGuesser: 'Make Guesser',
    swapTeamShort: 'Swap',
    backToLobby: 'Back to Lobby',
    waitingHost: 'Waiting for host...',
    clueHistory: 'Recent Clues',
    noCluesYet: 'No clues yet',
    mute: 'Mute',
    unmute: 'Unmute',
    timeUp: 'TIME UP',
    yourTeamLabel: 'Your Team',
    pickTeamPhonePrompt: 'Choose your team below to join the match.',
    spymasterAssigned: 'Spymaster locked in',
    noSpymaster: 'Auto-assigned on start',
    operativeStandby: 'Operative Mode',
    operativeWaitingClue: 'Watch The Big Screen for {who}...',
    operativeGuessPrompt: 'Tap a word below to reveal it for {team}!',
    spymasterWatchGuess: '{who} guessing! Stay poker-faced.',
    revealedTag: 'Revealed',
    trophiesAwarded: '+3 Trophy Points awarded to every winning agent!',
    turnSuffix: 'Turn',
  },
  fr: {
    crimson: 'Équipe Rouge',
    ochre: 'Équipe Bleue',
    crimsonShort: 'Rouge',
    ochreShort: 'Bleu',
    spymaster: 'Maître-Espion',
    operative: 'Agent',
    unassigned: 'Joueurs sans équipe',
    autoBalance: 'Équilibrer les équipes',
    startMatch: 'Lancer la partie',
    joinCrimson: 'Rejoindre Rouge',
    joinOchre: 'Rejoindre Bleu',
    beSpymaster: 'Devenir Maître-Espion',
    stepDownSpymaster: 'Quitter le rôle Maître-Espion',
    youAreSpymaster: 'Tu es Maître-Espion',
    teamSetupTitle: 'FORMEZ VOS ÉQUIPES',
    teamSetupSub: 'Choisissez un camp sur votre téléphone et un Maître-Espion par équipe.',
    noPlayersYet: 'En attente des joueurs...',
    soloNote: 'Mode solo ou plateau partagé prêt : l’hôte peut cliquer directement sur les cartes.',
    cluePhaseTitle: 'INDICE DU MAÎTRE-ESPION',
    waitingForClue: 'Attente de {who}...',
    skipClueVerbal: 'Indice oral',
    skipClueVerbalFull: 'Passer (Indice oral)',
    verbalClueLabel: 'INDICE ORAL',
    yourClueTurn: 'À TOI : DONNE UN INDICE',
    clueWordLabel: 'Indice (un seul mot)',
    clueCountLabel: 'Nombre de mots (0 = Illimité)',
    sendClue: 'Envoyer l’indice',
    clueInvalid: 'Entre un seul mot sans espace.',
    guessesRemaining: '{n} rest.',
    unlimitedGuesses: 'Illimité',
    endTurn: 'Fin du tour',
    tapToReveal: 'Touche un mot non révélé pour deviner',
    hostCanClick: 'Les agents votent sur mobile, ou l’hôte clique ici',
    waitingOtherTeam: '{who} réfléchit...',
    spymasterKeycardTitle: 'GRILLE SECRÈTE',
    spymasterKeycardSub: 'Cache ton écran aux autres joueurs !',
    hideKeycard: 'Masquer la grille',
    showKeycard: 'Afficher la grille',
    keyLegendCrimson: 'Rouge',
    keyLegendOchre: 'Bleu',
    keyLegendNeutral: 'Témoin',
    keyLegendAssassin: 'Assassin',
    foundCrimson: '{word} : Agent Rouge !',
    foundOchre: '{word} : Agent Bleu !',
    foundNeutral: '{word} : Témoin innocent. Tour terminé.',
    foundAssassin: '{word} : L’ASSASSIN ! Défaite immédiate !',
    turnEnded: '{team} a terminé son tour.',
    gameOver: 'PARTIE TERMINÉE',
    winsBanner: '{team} GAGNE !',
    winReasonCleared: 'Tous les agents secrets ont été trouvés !',
    winReasonOpponentCleared: 'Le dernier agent a été révélé par l’adversaire !',
    winReasonAssassin: 'L’adversaire a déclenché l’Assassin !',
    newBoardSameTeams: 'Nouveau plateau (Mêmes équipes)',
    switchTeams: 'Changer équipes & rôles',
    exitMidGame: 'Équipes / Rôles',
    resetTeamsRoles: 'Réinitialiser équipes',
    makeSpymaster: 'Maître-Espion',
    makeGuesser: 'Devineur',
    swapTeamShort: 'Changer',
    backToLobby: 'Retour au salon',
    waitingHost: 'En attente de l’hôte...',
    clueHistory: 'Indices récents',
    noCluesYet: 'Aucun indice',
    mute: 'Muet',
    unmute: 'Son',
    timeUp: 'TEMPS ÉCOULÉ',
    yourTeamLabel: 'Ton équipe',
    pickTeamPhonePrompt: 'Choisis ton équipe ci-dessous pour rejoindre la partie.',
    spymasterAssigned: 'Maître-Espion prêt',
    noSpymaster: 'Auto au départ',
    operativeStandby: 'Mode Agent',
    operativeWaitingClue: 'Regarde le grand écran pour {who}...',
    operativeGuessPrompt: 'Touche un mot ci-dessous pour {team} !',
    spymasterWatchGuess: '{who} devine ! Garde ton sang-froid.',
    revealedTag: 'Révélé',
    trophiesAwarded: '+3 Points Trophée attribués à chaque agent vainqueur !',
    turnSuffix: 'Tour',
  },
};

/* ============================================================================
 *  HELPERS: SHUFFLE, PERSISTENT DECK QUEUE, AUDIO SYNTH
 * ========================================================================== */
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function translateClueWord(word, fromLang = 'en') {
  const clean = String(word || '').trim();
  if (!clean) return { wordEn: '', wordFr: '' };
  const src = fromLang === 'fr' ? 'fr' : 'en';
  const dst = src === 'fr' ? 'en' : 'fr';
  let translated = clean;
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${dst}&dt=t&dt=bd&q=${encodeURIComponent(clean.toLowerCase())}`;
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (timer) clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const meanings = [];
      const seen = new Set();
      const addMeaning = (val) => {
        if (typeof val !== 'string') return;
        const trimmed = val.trim();
        if (!trimmed) return;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        meanings.push(trimmed);
      };

      // Primary translation
      addMeaning(data?.[0]?.[0]?.[0]);

      // Dictionary alternate meanings: prioritize up to 2 per part of speech
      if (Array.isArray(data?.[1])) {
        for (const group of data[1]) {
          const terms = Array.isArray(group?.[1]) ? group[1] : [];
          let addedForPos = 0;
          for (const term of terms) {
            if (meanings.length >= 3 || addedForPos >= 2) break;
            const before = meanings.length;
            addMeaning(term);
            if (meanings.length > before) addedForPos += 1;
          }
          if (meanings.length >= 3) break;
        }
      }

      if (meanings.length > 0) {
        translated = meanings.slice(0, 3).join(' / ');
      }
    }
  } catch {
    // Graceful fallback to original word when offline or blocked
  }
  const origUpper = clean.toUpperCase();
  const transUpper = translated.toUpperCase();
  return src === 'fr'
    ? { wordEn: transUpper, wordFr: origUpper }
    : { wordEn: origUpper, wordFr: transUpper };
}

function draw25WordsFromPersistentDeck() {
  const total = WORD_BANK.length;
  let queue = [];
  try {
    const raw = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        queue = parsed.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < total);
      }
    }
  } catch {
    queue = [];
  }

  const chosen = [];
  const chosenSet = new Set();

  while (chosen.length < 25 && queue.length > 0) {
    const idx = queue.shift();
    if (!chosenSet.has(idx)) {
      chosen.push(idx);
      chosenSet.add(idx);
    }
  }

  if (chosen.length < 25) {
    const freshDeck = shuffleArray(Array.from({ length: total }, (_, i) => i));
    const remainingForQueue = [];
    for (let i = 0; i < freshDeck.length; i++) {
      const idx = freshDeck[i];
      if (chosen.length < 25 && !chosenSet.has(idx)) {
        chosen.push(idx);
        chosenSet.add(idx);
      } else {
        remainingForQueue.push(idx);
      }
    }
    queue = remainingForQueue;
  }

  try {
    window.localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota or private mode errors
  }

  return chosen.map((idx) => ({
    en: WORD_BANK[idx][0],
    fr: WORD_BANK[idx][1],
  }));
}

function generateKeyMap(startingTeam) {
  const secondTeam = startingTeam === 'crimson' ? 'ochre' : 'crimson';
  const types = [
    ...Array(9).fill(startingTeam),
    ...Array(8).fill(secondTeam),
    ...Array(7).fill('neutral'),
    'assassin',
  ];
  return shuffleArray(types);
}

function createSoundPlayer() {
  return {
    play: () => {},
  };
}

/* Legacy sound helper removed (sound effects disabled) */
function _unusedSoundStub() {
  const tone = () => {
    const c = null;
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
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
    clue: () => {
      tone(523.25, 0.14, 'triangle', 0.09, 0);
      tone(659.25, 0.18, 'triangle', 0.09, 0.08);
    },
    agent: () => {
      tone(440, 0.12, 'triangle', 0.09, 0);
      tone(554.37, 0.14, 'triangle', 0.09, 0.07);
      tone(659.25, 0.22, 'triangle', 0.1, 0.14);
    },
    opponent: () => {
      tone(392, 0.15, 'sawtooth', 0.06, 0);
      tone(311.13, 0.22, 'sawtooth', 0.06, 0.1);
    },
    neutral: () => {
      tone(293.66, 0.16, 'sine', 0.07, 0);
      tone(261.63, 0.2, 'sine', 0.06, 0.08);
    },
    assassin: () => {
      tone(146.83, 0.35, 'sawtooth', 0.11, 0);
      tone(138.59, 0.45, 'sawtooth', 0.11, 0.14);
      tone(98.0, 0.7, 'sawtooth', 0.12, 0.28);
    },
    win: () => {
      tone(523.25, 0.14, 'triangle', 0.1, 0);
      tone(659.25, 0.14, 'triangle', 0.1, 0.1);
      tone(783.99, 0.16, 'triangle', 0.1, 0.2);
      tone(1046.5, 0.38, 'triangle', 0.11, 0.32);
    },
    tap: () => {
      tone(600, 0.05, 'sine', 0.05, 0);
    },
    buzzer: () => {
      tone(330, 0.16, 'triangle', 0.09, 0);
      tone(261.63, 0.28, 'triangle', 0.09, 0.16);
    },
  };
}

function formatStr(template, vars = {}) {
  let out = template || '';
  Object.keys(vars).forEach((k) => {
    out = out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
  });
  return out;
}

/* ============================================================================
 *  SCOPED BOARDROOM CLASSIC STYLES (.cn-*)
 * ========================================================================== */
const STYLES = `
.cn-root {
  min-height: 100%;
  width: 100%;
  background-color: #14453a;
  background-image: radial-gradient(rgba(17, 19, 18, 0.22) 1.1px, transparent 1.1px);
  background-size: 9px 9px;
  color: #f4ebd9;
  font-family: 'Outfit', 'Space Grotesk', system-ui, -apple-system, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 8px 12px 18px;
  position: relative;
}

.cn-root.cn-is-host {
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  padding: 6px 14px 8px;
}

.cn-root *, .cn-root *::before, .cn-root *::after {
  box-sizing: border-box;
}

/* Slim HUD strip (Phones & Setup) */
.cn-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 0 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.cn-hud-scores {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.cn-score-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.cn-score-pill.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-score-pill.is-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-score-pill.is-active {
  outline: 2px solid #e59f3c;
  outline-offset: 2px;
}

.cn-score-num {
  font-size: 16px;
  line-height: 1;
  font-weight: 900;
}

.cn-turn-banner {
  background: #111312;
  color: #f4ebd9;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35);
  padding: 4px 10px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 12px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  max-width: 245px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cn-turn-banner > span:last-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cn-turn-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 1.5px solid #f4ebd9;
  display: inline-block;
  flex-shrink: 0;
}

.cn-turn-dot.is-crimson { background: #d64545; }
.cn-turn-dot.is-ochre { background: #1f5699; }

.cn-timer-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #e59f3c;
  color: #111312;
  font-family: 'Space Grotesk', 'Outfit', monospace;
  font-weight: 900;
  font-size: 12px;
  letter-spacing: 0.04em;
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: 2px 2px 0 #111312;
}

.cn-timer-pill.is-urgent {
  background: #d64545;
  color: #f4ebd9;
}

.cn-timer-pill.is-expired {
  background: #d64545;
  color: #f4ebd9;
  animation: cnPulse 0.9s infinite alternate;
}

@keyframes cnPulse {
  from { opacity: 1; }
  to { opacity: 0.55; }
}

.cn-mute-btn {
  background: #111312;
  color: #f4ebd9;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35);
  padding: 5px 9px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
  flex-shrink: 0;
}

.cn-mute-btn.is-icon-only {
  width: 32px;
  height: 32px;
  padding: 0;
}

.cn-mute-btn:hover {
  background: #1e2220;
  border-color: #e59f3c;
  color: #e59f3c;
}

/* MERGED SINGLE COMPACT HOST PLAYING BAR (<= 54px) */
.cn-host-bar {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto 8px;
  height: 52px;
  min-height: 48px;
  max-height: 54px;
  padding: 4px 10px;
  background: #0d3129;
  border: 2px solid #111312;
  border-left: 6px solid #d64545;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
}

.cn-host-bar.is-ochre {
  border-left-color: #1f5699;
}

.cn-host-bar-left {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
  min-width: 0;
}

.cn-host-bar-center {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.cn-host-bar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.cn-host-waiting {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 15px;
  font-weight: 800;
  color: #f4ebd9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cn-host-clue-word {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: clamp(18px, 2.2vw, 26px);
  font-weight: 900;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f4ebd9;
  line-height: 1.05;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 440px;
}

.cn-clue-alts {
  font-size: 0.65em;
  opacity: 0.72;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.cn-clue-num-sm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 0 7px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 17px;
  font-weight: 900;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2px 2px 0 #111312;
  flex-shrink: 0;
}

.cn-clue-num-sm.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-clue-num-sm.is-ochre { background: #1f5699; color: #f4ebd9; }

/* Panels & Cut-paper Buttons */
.cn-panel {
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 14px;
  color: #f4ebd9;
}

.cn-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 10px 16px;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.12s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.cn-btn-sm {
  padding: 5px 10px;
  font-size: 11.5px;
  box-shadow: 2px 2px 0 #111312;
  gap: 5px;
}

.cn-btn:active:not(:disabled) {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 #111312;
}

.cn-btn:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.cn-btn-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-btn-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-btn-gold {
  background: #e59f3c;
  color: #111312;
}

.cn-btn-cream {
  background: #f4ebd9;
  color: #111312;
}

.cn-btn-ink {
  background: #111312;
  color: #f4ebd9;
  border-color: #111312;
}

.cn-btn-ghost {
  background: transparent;
  color: #f4ebd9;
  border: 2px solid rgba(244, 235, 217, 0.45);
  box-shadow: none;
}

/* TEAM SETUP */
.cn-setup-wrap {
  max-width: 1020px;
  width: 100%;
  margin: 4px auto 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.cn-setup-header {
  text-align: center;
  padding: 12px 16px;
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  position: relative;
}

.cn-setup-title {
  margin: 0;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: clamp(20px, 3vw, 30px);
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #f4ebd9;
}

.cn-setup-sub {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: #c8d5ce;
}

.cn-teams-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.cn-team-box {
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cn-team-box-head {
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 15px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  border-bottom: 2px solid #111312;
  white-space: nowrap;
}

.cn-team-head-status {
  font-size: 11px;
  font-weight: 800;
  opacity: 0.92;
  white-space: nowrap;
  flex-shrink: 0;
}

.cn-team-box-head.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-team-box-head.is-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-team-list {
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-height: 96px;
}

.cn-member-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  background: #14453a;
  border: 2px solid #111312;
  border-radius: 4px;
}

.cn-member-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 14px;
}

.cn-member-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid #111312;
  flex-shrink: 0;
}

.cn-crown-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: #e59f3c;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
}

.cn-mini-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #111312;
  color: #f4ebd9;
  border: 1.5px solid rgba(244, 235, 217, 0.35);
  padding: 3px 7px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  border-radius: 4px;
  cursor: pointer;
}

.cn-mini-action:hover {
  border-color: #e59f3c;
  color: #e59f3c;
}

.cn-unassigned-strip {
  background: #0d3129;
  padding: 9px 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
}

.cn-unassigned-chip {
  padding: 4px 9px;
  background: #14453a;
  border: 1.5px solid #111312;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 700;
}

.cn-setup-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
}

/* PHONE CLUE BANNER */
.cn-clue-banner {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto 8px;
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 9px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.cn-clue-banner.is-crimson {
  border-left: 6px solid #d64545;
}

.cn-clue-banner.is-ochre {
  border-left: 6px solid #1f5699;
}

.cn-clue-giant {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
}

.cn-clue-word {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: clamp(18px, 4.5vw, 26px);
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #f4ebd9;
  line-height: 1.08;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cn-clue-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 34px;
  height: 34px;
  padding: 0 8px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 18px;
  font-weight: 900;
  border: 2px solid #111312;
  border-radius: 4px;
  flex-shrink: 0;
}

.cn-clue-num.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-clue-num.is-ochre { background: #1f5699; color: #f4ebd9; }

.cn-clue-meta {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 12px;
  font-weight: 800;
  color: #d6e2db;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  white-space: nowrap;
  flex-shrink: 0;
}

/* FLOATING AUTO-DISMISSING TOAST */
.cn-toast {
  width: 100%;
  max-width: 680px;
  margin: 0 auto 8px;
  padding: 7px 14px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 0.04em;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  text-align: center;
  text-transform: uppercase;
}

.cn-is-host .cn-toast {
  position: absolute;
  top: 64px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 30;
  pointer-events: none;
  width: auto;
  max-width: 680px;
  margin: 0;
  white-space: nowrap;
}

.cn-toast.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-toast.is-ochre { background: #1f5699; color: #f4ebd9; }
.cn-toast.is-neutral { background: #5c6b63; color: #f4ebd9; }
.cn-toast.is-assassin { background: #111312; color: #ff6b6b; border-color: #d64545; }
.cn-toast.is-info { background: #0d3129; color: #f4ebd9; }

/* 5x5 BOARD GRID */
.cn-board-wrap {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.cn-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
}

.cn-is-host .cn-grid {
  flex: 1;
  min-height: 0;
  height: 100%;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.cn-card {
  position: relative;
  min-height: 68px;
  padding: 6px 6px;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: clamp(13px, 1.65vw, 20px);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  word-break: break-word;
  overflow-wrap: anywhere;
  line-height: 1.12;
  transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.2s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.cn-is-host .cn-card {
  min-height: 0;
  height: 100%;
  padding: 6px 6px;
}

.cn-card.is-clickable {
  cursor: pointer;
}

.cn-card.is-clickable:hover {
  transform: translate(-1px, -2px);
  box-shadow: 5px 5px 0 #111312;
  background: #fff8e9;
  z-index: 2;
}

.cn-card.is-clickable:active {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 #111312;
}

/* Revealed states */
.cn-card.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-card.is-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-card.is-neutral {
  background: #5c6b63;
  color: #f4ebd9;
}

.cn-card.is-assassin {
  background: #111312;
  color: #f4ebd9;
  border-color: #d64545;
}

.cn-card.is-gameover-unrevealed {
  opacity: 0.72;
  border-style: dashed;
}

.cn-card-badge {
  position: absolute;
  top: 4px;
  right: 5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0.92;
}

.cn-card-word {
  width: 100%;
  padding: 0 2px;
}

.cn-card-inner-rule {
  width: 26px;
  height: 2px;
  background: currentColor;
  opacity: 0.28;
  margin-top: 4px;
}

/* SPYMASTER KEYCARD ON PHONE */
.cn-keycard-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 4px;
  width: 100%;
}

.cn-key-tile {
  position: relative;
  min-height: 44px;
  padding: 4px 2px;
  border: 2px solid #111312;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 10px;
  line-height: 1.1;
  text-transform: uppercase;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.cn-key-tile.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-key-tile.is-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-key-tile.is-neutral {
  background: #f4ebd9;
  color: #111312;
}

.cn-key-tile.is-assassin {
  background: #111312;
  color: #ff6b6b;
  border-color: #d64545;
}

.cn-key-tile.is-revealed {
  opacity: 0.36;
  text-decoration: line-through;
}

.cn-key-check {
  position: absolute;
  top: 2px;
  right: 2px;
}

/* SPYMASTER CLUE FORM */
.cn-clue-form {
  background: #0d3129;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 13px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.cn-field-label {
  display: block;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 11.5px;
  font-weight: 900;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: #d6e2db;
  margin-bottom: 5px;
}

.cn-input {
  width: 100%;
  padding: 10px 12px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 16px;
  font-weight: 800;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  outline: none;
}

.cn-input:focus {
  outline: 2px solid #e59f3c;
  outline-offset: 1px;
}

.cn-num-row {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 6px;
}

.cn-num-btn {
  padding: 9px 0;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 15px;
  font-weight: 900;
  background: #14453a;
  color: #f4ebd9;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2px 2px 0 #111312;
  cursor: pointer;
}

.cn-num-btn.is-inf {
  grid-column: span 2;
}

.cn-num-btn.is-selected {
  background: #e59f3c;
  color: #111312;
  border-color: #111312;
}

/* GAME OVER BANNER */
.cn-gameover-banner {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto 8px;
  padding: 10px 14px;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.cn-gameover-banner.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-gameover-banner.is-ochre {
  background: #1f5699;
  color: #f4ebd9;
}

.cn-gameover-title {
  margin: 0;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: clamp(18px, 2.5vw, 26px);
  font-weight: 900;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 8px;
}

.cn-gameover-sub {
  margin: 2px 0 0;
  font-size: 12.5px;
  font-weight: 700;
}

/* SINGLE NON-WRAPPING 28PX FOOTER BAR */
.cn-footer-bar {
  width: 100%;
  max-width: 1200px;
  margin: 6px auto 0;
  height: 28px;
  min-height: 28px;
  max-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  overflow: hidden;
  white-space: nowrap;
  flex-wrap: nowrap;
  flex-shrink: 0;
}

.cn-footer-hint {
  font-size: 12px;
  font-weight: 700;
  color: #c8d5ce;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.cn-legend {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.cn-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.cn-legend-swatch {
  width: 12px;
  height: 12px;
  border: 1.5px solid #111312;
  border-radius: 2px;
  display: inline-block;
}

.cn-history-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  overflow-x: auto;
  flex-shrink: 0;
  max-width: 100%;
}

.cn-history-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1.5px solid #111312;
  border-radius: 4px;
  white-space: nowrap;
}

.cn-history-guess {
  background: #f4ebd9;
  color: #111312;
  border: 1px solid #111312;
  border-radius: 3px;
  padding: 0px 5px;
  font-size: 10px;
  font-weight: 900;
}

.cn-history-chip.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-history-chip.is-ochre { background: #1f5699; color: #f4ebd9; }

/* MOBILE PHONE LAYOUT */
.cn-phone-stack {
  width: 100%;
  max-width: 540px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

@media (max-width: 680px) {
  .cn-root {
    padding: 8px 8px 18px;
  }
  .cn-teams-grid {
    grid-template-columns: 1fr;
  }
  .cn-grid {
    gap: 5px;
  }
  .cn-card {
    min-height: 52px;
    padding: 5px 2px;
    font-size: 10.5px;
    letter-spacing: 0.02em;
    box-shadow: 2px 2px 0 #111312;
  }
  .cn-card-inner-rule {
    display: none;
  }
  .cn-clue-banner {
    padding: 8px 10px;
  }
  .cn-clue-word {
    font-size: 20px;
  }
  .cn-clue-num {
    min-width: 30px;
    height: 30px;
    font-size: 16px;
  }
  .cn-score-pill {
    padding: 4px 8px;
    font-size: 12px;
  }
  .cn-score-num {
    font-size: 14px;
  }
  .cn-turn-banner {
    font-size: 11px;
    padding: 4px 8px;
  }
}
`;

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function Codenames({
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
  const isHost = role === 'host';
  const clueTimerSec = Number(settings?.clueTimer) || 0;

  const [gameState, setGameState] = useState(null);
  const [secretKey, setSecretKey] = useState(null);
  const [muted, setMuted] = useState(Boolean(settings?.muted));
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState(2);
  const [clueError, setClueError] = useState('');
  const [selectedCardIdx, setSelectedCardIdx] = useState(null);
  const [hideKeycard, setHideKeycard] = useState(false);
  const [visibleToastId, setVisibleToastId] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const soundRef = useRef(null);
  const processedRef = useRef(new Set());
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const gameStateRef = useRef(null);
  const secretKeyRef = useRef(null);
  const playersRef = useRef(players);
  const lastSoundKeyRef = useRef('');
  const timerBuzzedRef = useRef(0);

  useEffect(() => {
    soundRef.current = createSoundPlayer();
  }, []);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    secretKeyRef.current = secretKey;
  }, [secretKey]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);

  const playSfx = useCallback(
    (name) => {
      if (muted || !soundRef.current || !soundRef.current[name]) return;
      soundRef.current[name]();
    },
    [muted]
  );

  // Firebase paths
  const statePath = cleanRoom ? `lobbies/${cleanRoom}/games/codenames/state` : null;
  const secretPath = cleanRoom ? `lobbies/${cleanRoom}/games/codenames/secretKey` : null;
  const inboxPath = cleanRoom ? `lobbies/${cleanRoom}/games/codenames/inbox` : null;

  // Determine whether current client is allowed to read secretKey
  const isCrimsonSpymaster = Boolean(me?.id && gameState?.spymasters?.crimson === me.id);
  const isOchreSpymaster = Boolean(me?.id && gameState?.spymasters?.ochre === me.id);
  const canReadSecretKey = isHost || isCrimsonSpymaster || isOchreSpymaster;

  const myTeam = useMemo(() => {
    if (!me?.id || !gameState?.teams) return null;
    if ((gameState.teams.crimson || []).includes(me.id)) return 'crimson';
    if ((gameState.teams.ochre || []).includes(me.id)) return 'ochre';
    return null;
  }, [me?.id, gameState?.teams]);

  const isMySpymaster =
    (myTeam === 'crimson' && isCrimsonSpymaster) || (myTeam === 'ochre' && isOchreSpymaster);

  // Subscribe to public game state
  useEffect(() => {
    if (!statePath) return undefined;
    const stateRef = ref(db, statePath);
    const unsub = onValue(stateRef, (snap) => {
      const val = snap.val();
      if (val) {
        gameStateRef.current = val;
        setGameState(val);
      } else {
        gameStateRef.current = null;
        setGameState(null);
      }
    });
    return () => unsub();
  }, [statePath]);

  // CRITICAL SPOILER PROTECTION: Subscribe to secretKey ONLY for Host & Spymasters
  useEffect(() => {
    if (!secretPath || !canReadSecretKey) {
      secretKeyRef.current = null;
      setSecretKey(null);
      return undefined;
    }
    const secRef = ref(db, secretPath);
    const unsub = onValue(secRef, (snap) => {
      const val = snap.val();
      secretKeyRef.current = val || null;
      setSecretKey(val || null);
    });
    return () => unsub();
  }, [secretPath, canReadSecretKey]);

  // Host: write public state helper (synchronously update ref before RTDB write to prevent concurrent clobbering)
  const writeState = useCallback(
    async (nextState) => {
      gameStateRef.current = nextState;
      setGameState(nextState);
      if (!statePath) return;
      await set(ref(db, statePath), sanitizeForRtdb(nextState));
    },
    [statePath]
  );

  const writeSecretKey = useCallback(
    async (nextSecret) => {
      secretKeyRef.current = nextSecret;
      setSecretKey(nextSecret);
      if (!secretPath) return;
      await set(ref(db, secretPath), sanitizeForRtdb(nextSecret));
    },
    [secretPath]
  );

  // Host: ALWAYS initialize fresh TEAM_SETUP cleanly on host mount (no stale game adoption)
  useEffect(() => {
    if (!isHost || !statePath) return;
    const initId = `cn-setup-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    currentGameIdRef.current = initId;
    awardedGameIdRef.current = null;
    processedRef.current = new Set();

    const initial = {
      gameId: initId,
      phase: 'TEAM_SETUP',
      teams: { crimson: [], ochre: [] },
      spymasters: { crimson: null, ochre: null },
      startingTeam: 'crimson',
      activeTeam: 'crimson',
      subPhase: 'CLUE',
      remaining: { crimson: 9, ochre: 8 },
      currentClue: null,
      guessesUsed: 0,
      turnEndsAt: 0,
      board: [],
      clueHistory: [],
      lastEvent: null,
      winner: null,
      winReason: null,
      updatedAt: Date.now(),
    };

    if (inboxPath) {
      remove(ref(db, inboxPath)).catch(() => {});
    }
    writeSecretKey(null).catch(() => {});
    writeState(initial).catch(() => {});
  }, [isHost, statePath, inboxPath, writeSecretKey, writeState]);

  const makeTurnEnd = () => (clueTimerSec > 0 ? Date.now() + clueTimerSec * 1000 : 0);

  // Clear local card selection whenever the turn, phase, or game changes
  useEffect(() => {
    setSelectedCardIdx(null);
  }, [gameState?.gameId, gameState?.activeTeam, gameState?.subPhase, gameState?.phase]);

  // Auto-dismiss floating event toast after 2.6 seconds
  useEffect(() => {
    const ev = gameState?.lastEvent;
    if (!ev?.id || (ev.kind !== 'reveal' && ev.kind !== 'endTurn') || gameState?.phase === 'TEAM_SETUP') {
      setVisibleToastId(null);
      return undefined;
    }
    setVisibleToastId(ev.id);
    const t = setTimeout(() => {
      setVisibleToastId((cur) => (cur === ev.id ? null : cur));
    }, 2600);
    return () => clearTimeout(t);
  }, [gameState?.lastEvent?.id, gameState?.lastEvent?.kind, gameState?.phase]);

  // Local countdown ticker when clueTimer is active
  useEffect(() => {
    if (gameState?.phase !== 'PLAYING' || !gameState?.turnEndsAt) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(id);
  }, [gameState?.phase, gameState?.turnEndsAt]);

  const turnSecondsLeft =
    gameState?.phase === 'PLAYING' && gameState?.turnEndsAt > 0
      ? Math.max(0, Math.ceil((gameState.turnEndsAt - nowMs) / 1000))
      : null;

  // Soft buzzer once when countdown reaches 0s on Host
  useEffect(() => {
    if (!isHost || turnSecondsLeft !== 0 || !gameState?.turnEndsAt) return;
    if (timerBuzzedRef.current !== gameState.turnEndsAt) {
      timerBuzzedRef.current = gameState.turnEndsAt;
      playSfx('buzzer');
    }
  }, [isHost, turnSecondsLeft, gameState?.turnEndsAt, playSfx]);

  // Sound effects on state transitions (Host big screen)
  useEffect(() => {
    if (!isHost || !gameState) return;
    const ev = gameState.lastEvent;
    if (ev && ev.id && ev.id !== lastSoundKeyRef.current) {
      lastSoundKeyRef.current = ev.id;
      if (gameState.phase === 'GAME_OVER') {
        if (gameState.winReason === 'assassin') {
          playSfx('assassin');
        } else {
          playSfx('win');
        }
      } else if (ev.kind === 'clue') {
        playSfx('clue');
      } else if (ev.kind === 'reveal') {
        if (ev.cardType === 'assassin') playSfx('assassin');
        else if (ev.cardType === 'neutral') playSfx('neutral');
        else if (ev.matchedActive) playSfx('agent');
        else playSfx('opponent');
      }
    }
  }, [isHost, gameState, playSfx]);

  // Award trophy points strictly once per finished gameId on GAME_OVER
  useEffect(() => {
    if (
      isHost &&
      gameState?.phase === 'GAME_OVER' &&
      gameState?.gameId &&
      gameState.gameId === currentGameIdRef.current &&
      awardedGameIdRef.current !== gameState.gameId &&
      gameState.winner &&
      typeof onAwardPoints === 'function'
    ) {
      awardedGameIdRef.current = gameState.gameId;
      const winIds = gameState.teams?.[gameState.winner] || [];
      const winPlayers = playersRef.current.filter((p) => winIds.includes(p.id));
      const entries = winPlayers.map((p) => ({
        name: p.name,
        color: p.color || (gameState.winner === 'crimson' ? '#d64545' : '#1f5699'),
        points: 3,
        win: true,
      }));
      if (entries.length > 0) {
        onAwardPoints(entries);
      }
    }
  }, [isHost, gameState, players, onAwardPoints]);

  // Helper: map player ID to player object
  const playerMap = useMemo(() => {
    const map = {};
    players.forEach((p) => {
      if (p?.id) map[p.id] = p;
    });
    return map;
  }, [players]);

  /* ==========================================================================
   *  HOST GAME LOGIC ACTIONS
   * ======================================================================== */
  const handleAutoBalance = useCallback(() => {
    const st = gameStateRef.current;
    if (!st || st.phase !== 'TEAM_SETUP') return;
    const allIds = shuffleArray(playersRef.current.map((p) => p.id).filter(Boolean));
    const crimson = [];
    const ochre = [];
    allIds.forEach((id, idx) => {
      if (idx % 2 === 0) crimson.push(id);
      else ochre.push(id);
    });
    const nextSpy = {
      crimson: crimson.includes(st.spymasters?.crimson) ? st.spymasters.crimson : crimson[0] || null,
      ochre: ochre.includes(st.spymasters?.ochre) ? st.spymasters.ochre : ochre[0] || null,
    };
    writeState({
      ...st,
      teams: { crimson, ochre },
      spymasters: nextSpy,
      updatedAt: Date.now(),
    });
  }, [writeState]);

  const startNewBoard = useCallback(
    async (keepTeams = true) => {
      const st = gameStateRef.current;
      const existingTeams = keepTeams && st?.teams ? st.teams : { crimson: [], ochre: [] };
      const existingSpy = keepTeams && st?.spymasters ? st.spymasters : { crimson: null, ochre: null };

      const validPlayerIds = new Set(playersRef.current.map((p) => p.id));
      const crimson = (existingTeams.crimson || []).filter((id) => validPlayerIds.has(id));
      const ochre = (existingTeams.ochre || []).filter((id) => validPlayerIds.has(id));

      // Auto-assign any unassigned players when starting match
      const assigned = new Set([...crimson, ...ochre]);
      const unassigned = shuffleArray(
        playersRef.current.map((p) => p.id).filter((id) => id && !assigned.has(id))
      );
      unassigned.forEach((id) => {
        if (crimson.length <= ochre.length) crimson.push(id);
        else ochre.push(id);
      });

      const spymasters = {
        crimson: crimson.includes(existingSpy.crimson) ? existingSpy.crimson : crimson[0] || null,
        ochre: ochre.includes(existingSpy.ochre) ? existingSpy.ochre : ochre[0] || null,
      };

      const startingTeam = Math.random() < 0.5 ? 'crimson' : 'ochre';
      const words25 = draw25WordsFromPersistentDeck();
      const keyMap = generateKeyMap(startingTeam);
      const newGameId = `cn-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      currentGameIdRef.current = newGameId;

      const publicBoard = words25.map((word, idx) => ({
        idx,
        word,
        revealed: false,
        type: null,
        revealedBy: null,
      }));

      // Write secretKey FIRST so Spymasters have it before board appears
      await writeSecretKey({
        gameId: newGameId,
        keyMap,
      });

      await writeState({
        gameId: newGameId,
        phase: 'PLAYING',
        teams: { crimson, ochre },
        spymasters,
        startingTeam,
        activeTeam: startingTeam,
        subPhase: 'CLUE',
        remaining: {
          crimson: startingTeam === 'crimson' ? 9 : 8,
          ochre: startingTeam === 'ochre' ? 9 : 8,
        },
        currentClue: null,
        guessesUsed: 0,
        candidates: {},
        turnEndsAt: makeTurnEnd(),
        board: publicBoard,
        clueHistory: [],
        lastEvent: {
          id: `start-${Date.now()}`,
          kind: 'start',
          team: startingTeam,
        },
        winner: null,
        winReason: null,
        updatedAt: Date.now(),
      });
    },
    [writeSecretKey, writeState]
  );

  const handleReturnToTeamSetup = useCallback(async () => {
    const st = gameStateRef.current;
    const newId = `cn-setup-${Date.now()}`;
    currentGameIdRef.current = newId;
    await writeSecretKey(null);
    await writeState({
      gameId: newId,
      phase: 'TEAM_SETUP',
      teams: st?.teams || { crimson: [], ochre: [] },
      // Clear spymasters on exit/restart so roles can be cleanly reassigned
      spymasters: { crimson: null, ochre: null },
      startingTeam: 'crimson',
      activeTeam: 'crimson',
      subPhase: 'CLUE',
      remaining: { crimson: 9, ochre: 8 },
      currentClue: null,
      guessesUsed: 0,
      board: [],
      clueHistory: [],
      lastEvent: null,
      winner: null,
      winReason: null,
      updatedAt: Date.now(),
    });
  }, [writeSecretKey, writeState]);

  const handleResetTeamsAndRoles = useCallback(async () => {
    const st = gameStateRef.current;
    if (!st || st.phase !== 'TEAM_SETUP') return;
    await writeState({
      ...st,
      teams: { crimson: [], ochre: [] },
      spymasters: { crimson: null, ochre: null },
      updatedAt: Date.now(),
    });
  }, [writeState]);

  const handleHostMovePlayer = useCallback(
    async (pid, targetTeam) => {
      const st = gameStateRef.current;
      if (!st || st.phase !== 'TEAM_SETUP' || !pid) return;
      const target = targetTeam === 'ochre' ? 'ochre' : 'crimson';
      const other = target === 'crimson' ? 'ochre' : 'crimson';
      const nextTeams = {
        crimson: [...(st.teams?.crimson || [])].filter((id) => id !== pid),
        ochre: [...(st.teams?.ochre || [])].filter((id) => id !== pid),
      };
      nextTeams[target].push(pid);
      const nextSpy = {
        crimson: st.spymasters?.crimson || null,
        ochre: st.spymasters?.ochre || null,
      };
      if (nextSpy[other] === pid) nextSpy[other] = null;
      await writeState({
        ...st,
        teams: nextTeams,
        spymasters: nextSpy,
        updatedAt: Date.now(),
      });
    },
    [writeState]
  );

  const handleHostToggleSpymaster = useCallback(
    async (team, pid) => {
      const st = gameStateRef.current;
      if (!st || st.phase !== 'TEAM_SETUP' || !pid) return;
      const nextSpy = {
        crimson: st.spymasters?.crimson || null,
        ochre: st.spymasters?.ochre || null,
      };
      nextSpy[team] = nextSpy[team] === pid ? null : pid;
      await writeState({
        ...st,
        spymasters: nextSpy,
        updatedAt: Date.now(),
      });
    },
    [writeState]
  );

  const applyClue = useCallback(
    async ({ word, count, verbal = false, byName = '', byLang = 'en' }) => {
      const st = gameStateRef.current;
      if (!st || st.phase !== 'PLAYING' || st.subPhase !== 'CLUE') return;

      const cleanUpper = verbal ? '' : String(word || '').trim().toUpperCase();
      const translated = verbal
        ? { wordEn: '', wordFr: '' }
        : await translateClueWord(cleanUpper, byLang);

      const clueObj = {
        word: cleanUpper,
        wordEn: translated.wordEn || cleanUpper,
        wordFr: translated.wordFr || cleanUpper,
        count: verbal ? 'inf' : count === 'inf' ? 'inf' : Number(count) || 1,
        verbal: Boolean(verbal),
        team: st.activeTeam,
        byName,
        correctWords: [],
      };

      const history = [...(st.clueHistory || []), clueObj].slice(-8);

      await writeState({
        ...st,
        subPhase: 'GUESS',
        currentClue: clueObj,
        guessesUsed: 0,
        candidates: {},
        turnEndsAt: makeTurnEnd(),
        clueHistory: history,
        lastEvent: {
          id: `clue-${Date.now()}`,
          kind: 'clue',
          team: st.activeTeam,
          word: clueObj.word,
          count: clueObj.count,
          verbal: clueObj.verbal,
        },
        updatedAt: Date.now(),
      });
    },
    [writeState]
  );

  const applyEndTurn = useCallback(async () => {
    const st = gameStateRef.current;
    if (!st || st.phase !== 'PLAYING' || st.subPhase !== 'GUESS') return;
    const nextTeam = st.activeTeam === 'crimson' ? 'ochre' : 'crimson';
    await writeState({
      ...st,
      activeTeam: nextTeam,
      subPhase: 'CLUE',
      currentClue: null,
      guessesUsed: 0,
      candidates: {},
      turnEndsAt: makeTurnEnd(),
      lastEvent: {
        id: `endturn-${Date.now()}`,
        kind: 'endTurn',
        team: st.activeTeam,
      },
      updatedAt: Date.now(),
    });
  }, [writeState]);

  const applyRevealCard = useCallback(
    async (cardIdx, actorName = 'Host') => {
      const st = gameStateRef.current;
      const sec = secretKeyRef.current;
      if (!st || st.phase !== 'PLAYING' || st.subPhase !== 'GUESS') return;
      if (!sec || !Array.isArray(sec.keyMap) || sec.keyMap.length !== 25) return;
      if (cardIdx < 0 || cardIdx >= 25) return;

      const board = (st.board || []).map((c) => ({ ...c }));
      const card = board[cardIdx];
      if (!card || card.revealed) return;

      const cardType = sec.keyMap[cardIdx];
      card.revealed = true;
      card.type = cardType;
      card.revealedBy = actorName;

      const activeTeam = st.activeTeam;
      const otherTeam = activeTeam === 'crimson' ? 'ochre' : 'crimson';
      const remaining = {
        crimson: st.remaining?.crimson ?? 0,
        ochre: st.remaining?.ochre ?? 0,
      };

      if (cardType === 'crimson') remaining.crimson = Math.max(0, remaining.crimson - 1);
      if (cardType === 'ochre') remaining.ochre = Math.max(0, remaining.ochre - 1);

      let phase = 'PLAYING';
      let nextActiveTeam = activeTeam;
      let nextSubPhase = 'GUESS';
      let nextClue = st.currentClue;
      let nextGuessesUsed = (st.guessesUsed || 0) + 1;
      let winner = null;
      let winReason = null;

      if (cardType === 'assassin') {
        phase = 'GAME_OVER';
        winner = otherTeam;
        winReason = 'assassin';
      } else if (remaining[activeTeam] === 0) {
        phase = 'GAME_OVER';
        winner = activeTeam;
        winReason = 'cleared';
      } else if (remaining[otherTeam] === 0) {
        phase = 'GAME_OVER';
        winner = otherTeam;
        winReason = 'opponent_cleared';
      } else {
        const clueCountVal = st.currentClue?.count;
        const isUnlimited = st.currentClue?.verbal || clueCountVal === 'inf';
        const clueNum = Number(clueCountVal || 1);
        if (cardType === activeTeam) {
          const maxGuesses = isUnlimited ? Infinity : clueNum + 1;
          if (nextGuessesUsed >= maxGuesses) {
            nextActiveTeam = otherTeam;
            nextSubPhase = 'CLUE';
            nextClue = null;
            nextGuessesUsed = 0;
          }
        } else {
          // On a multi-word clue (count >= 2 or unlimited), don't skip the rest of the team's guesses on a miss
          const maxAfterMiss = isUnlimited ? Infinity : clueNum;
          if (clueNum <= 1 || nextGuessesUsed >= maxAfterMiss) {
            nextActiveTeam = otherTeam;
            nextSubPhase = 'CLUE';
            nextClue = null;
            nextGuessesUsed = 0;
          }
        }
      }

      // Track correctly guessed words under the active clue in clueHistory
      const nextHistory = (st.clueHistory || []).map((item) => ({
        ...item,
        correctWords: Array.isArray(item.correctWords) ? [...item.correctWords] : [],
      }));
      if (cardType === activeTeam && nextHistory.length > 0) {
        const lastClue = nextHistory[nextHistory.length - 1];
        if (lastClue.team === activeTeam) {
          const enStr = typeof card.word === 'string' ? card.word : card.word?.en || card.word?.fr || '';
          const frStr = typeof card.word === 'string' ? card.word : card.word?.fr || card.word?.en || '';
          lastClue.correctWords.push({ en: enStr, fr: frStr });
        }
      }

      // Clear candidate pin on revealed card (or all candidates if turn ended)
      // Use 'c_' prefixed keys so Firebase RTDB never coerces numeric keys into a sparse array
      const nextCandidates = {};
      if (phase === 'PLAYING' && nextActiveTeam === activeTeam && nextSubPhase === 'GUESS') {
        const revealedKey = `c_${cardIdx}`;
        Object.entries(st.candidates || {}).forEach(([k, v]) => {
          if (k !== revealedKey && k !== String(cardIdx) && v && typeof v === 'object') {
            nextCandidates[k.startsWith('c_') ? k : `c_${k}`] = v;
          }
        });
      }

      const turnFlipped = nextActiveTeam !== activeTeam || nextSubPhase !== st.subPhase;

      // On GAME_OVER, populate full keyMap types onto public board so everyone sees the complete reveal
      const finalBoard =
        phase === 'GAME_OVER'
          ? board.map((c, i) => ({
              ...c,
              type: sec.keyMap[i],
            }))
          : board;

      await writeState({
        ...st,
        phase,
        activeTeam: nextActiveTeam,
        subPhase: nextSubPhase,
        remaining,
        currentClue: nextClue,
        guessesUsed: nextGuessesUsed,
        candidates: nextCandidates,
        turnEndsAt: phase === 'GAME_OVER' ? 0 : turnFlipped ? makeTurnEnd() : st.turnEndsAt || 0,
        clueHistory: nextHistory,
        board: finalBoard,
        winner,
        winReason,
        lastEvent: {
          id: `rev-${cardIdx}-${Date.now()}`,
          kind: 'reveal',
          cardIdx,
          cardType,
          word: card.word,
          team: activeTeam,
          matchedActive: cardType === activeTeam,
          byName: actorName,
        },
        updatedAt: Date.now(),
      });
    },
    [writeState]
  );

  // Host inbox listener (onChildAdded + processedRef + remove)
  useEffect(() => {
    if (!isHost || !inboxPath) return undefined;
    const inRef = ref(db, inboxPath);
    const unsub = onChildAdded(inRef, async (snap) => {
      const key = snap.key;
      if (!key || processedRef.current.has(key)) return;
      processedRef.current.add(key);

      const action = snap.val();
      try {
        await remove(snap.ref);
      } catch {
        // Ignore remove errors
      }
      if (!action || !action.type) return;

      const st = gameStateRef.current;
      if (!st) return;

      const pid = action.playerId;
      const pname = action.playerName || playerMap[pid]?.name || 'Agent';

      if (action.type === 'JOIN_TEAM' && st.phase === 'TEAM_SETUP' && pid) {
        const target = action.team === 'ochre' ? 'ochre' : 'crimson';
        const other = target === 'crimson' ? 'ochre' : 'crimson';
        const nextTeams = {
          crimson: [...(st.teams?.crimson || [])].filter((id) => id !== pid),
          ochre: [...(st.teams?.ochre || [])].filter((id) => id !== pid),
        };
        nextTeams[target].push(pid);
        const nextSpy = {
          crimson: st.spymasters?.crimson || null,
          ochre: st.spymasters?.ochre || null,
        };
        if (nextSpy[other] === pid) nextSpy[other] = null;
        await writeState({
          ...st,
          teams: nextTeams,
          spymasters: nextSpy,
          updatedAt: Date.now(),
        });
      } else if (action.type === 'TOGGLE_SPYMASTER' && st.phase === 'TEAM_SETUP' && pid) {
        const inCrimson = (st.teams?.crimson || []).includes(pid);
        const inOchre = (st.teams?.ochre || []).includes(pid);
        const team = inCrimson ? 'crimson' : inOchre ? 'ochre' : null;
        if (!team) return;
        const nextSpy = {
          crimson: st.spymasters?.crimson || null,
          ochre: st.spymasters?.ochre || null,
        };
        nextSpy[team] = nextSpy[team] === pid ? null : pid;
        await writeState({
          ...st,
          spymasters: nextSpy,
          updatedAt: Date.now(),
        });
      } else if (action.type === 'SEND_CLUE' && st.phase === 'PLAYING' && st.subPhase === 'CLUE') {
        const activeSpy = st.spymasters?.[st.activeTeam];
        if (activeSpy && pid !== activeSpy) return;
        await applyClue({
          word: action.word,
          count: action.count,
          verbal: Boolean(action.verbal),
          byName: pname,
          byLang: action.lang || 'en',
        });
      } else if (action.type === 'TOGGLE_CANDIDATE' && st.phase === 'PLAYING' && st.subPhase === 'GUESS') {
        const activeIds = st.teams?.[st.activeTeam] || [];
        const activeSpy = st.spymasters?.[st.activeTeam];
        const isOnlyPlayerOnTeam = activeIds.length <= 1;
        const allowed = activeIds.includes(pid) && (pid !== activeSpy || isOnlyPlayerOnTeam);
        const idx = Number(action.cardIdx);
        if (!allowed || Number.isNaN(idx) || idx < 0 || idx >= 25 || st.board?.[idx]?.revealed) return;
        const nextCandidates = {};
        Object.entries(st.candidates || {}).forEach(([k, v]) => {
          if (v && typeof v === 'object') {
            const normKey = k.startsWith('c_') ? k : `c_${k}`;
            nextCandidates[normKey] = { ...v };
          }
        });
        const cKey = `c_${idx}`;
        const cardPins = nextCandidates[cKey] || {};
        if (cardPins[pid]) {
          delete cardPins[pid];
        } else {
          cardPins[pid] = {
            name: pname,
            color: playerMap[pid]?.color || '#e59f3c',
          };
        }
        if (Object.keys(cardPins).length > 0) nextCandidates[cKey] = cardPins;
        else delete nextCandidates[cKey];
        await writeState({
          ...st,
          candidates: nextCandidates,
          updatedAt: Date.now(),
        });
      } else if (action.type === 'GUESS_CARD' && st.phase === 'PLAYING' && st.subPhase === 'GUESS') {
        const activeIds = st.teams?.[st.activeTeam] || [];
        const activeSpy = st.spymasters?.[st.activeTeam];
        const isOnlyPlayerOnTeam = activeIds.length <= 1;
        const allowed = activeIds.includes(pid) && (pid !== activeSpy || isOnlyPlayerOnTeam);
        if (!allowed) return;
        await applyRevealCard(action.cardIdx, pname);
      } else if (action.type === 'END_TURN' && st.phase === 'PLAYING' && st.subPhase === 'GUESS') {
        const activeIds = st.teams?.[st.activeTeam] || [];
        const activeSpy = st.spymasters?.[st.activeTeam];
        const isOnlyPlayerOnTeam = activeIds.length <= 1;
        const allowed = activeIds.includes(pid) && (pid !== activeSpy || isOnlyPlayerOnTeam);
        if (!allowed) return;
        await applyEndTurn();
      }
    });

    return () => unsub();
  }, [isHost, inboxPath, playerMap, writeState, applyClue, applyRevealCard, applyEndTurn]);

  /* ==========================================================================
   *  PLAYER INBOX SENDER
   * ======================================================================== */
  const sendAction = useCallback(
    (payload) => {
      if (!inboxPath || !me?.id) return;
      playSfx('tap');
      push(
        ref(db, inboxPath),
        sanitizeForRtdb({
          ...payload,
          playerId: me.id,
          playerName: me.name || 'Agent',
          ts: Date.now(),
        })
      );
    },
    [inboxPath, me, playSfx]
  );

  const handleSubmitClue = (e) => {
    e.preventDefault();
    const cleaned = clueWord.trim().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.includes(' ')) {
      setClueError(L.clueInvalid);
      return;
    }
    setClueError('');
    sendAction({
      type: 'SEND_CLUE',
      word: cleaned.toUpperCase(),
      count: clueCount,
      verbal: false,
      lang: safeLang,
    });
    setClueWord('');
    setClueCount(2);
  };

  /* ==========================================================================
   *  DERIVED DISPLAY HELPERS
   * ======================================================================== */
  const teamLabel = (team) => (team === 'crimson' ? L.crimson : L.ochre);
  const teamShort = (team) => (team === 'crimson' ? L.crimsonShort : L.ochreShort);
  const spymasterName = (team) => {
    const spyId = gameState?.spymasters?.[team];
    return spyId && playerMap[spyId]?.name ? playerMap[spyId].name : '';
  };
  const guesserNames = (team) => {
    const ids = gameState?.teams?.[team] || [];
    const spyId = gameState?.spymasters?.[team];
    const ops = ids.filter((id) => id !== spyId).map((id) => playerMap[id]?.name).filter(Boolean);
    const list = ops.length > 0 ? ops : ids.map((id) => playerMap[id]?.name).filter(Boolean);
    if (list.length === 0) return '';
    if (list.length === 1) return list[0];
    return `${list.slice(0, -1).join(', ')} & ${list[list.length - 1]}`;
  };
  const spymasterLabel = (team) => {
    const n = spymasterName(team);
    return n ? `${n} (${teamShort(team)} ${L.spymaster})` : `${teamLabel(team)} ${L.spymaster}`;
  };
  const guessersLabel = (team) => {
    const names = guesserNames(team);
    return names ? `${names} (${teamShort(team)})` : teamLabel(team);
  };
  const clueDisplayWord = (c) => {
    if (!c || c.verbal) return L.verbalClueLabel;
    return safeLang === 'fr'
      ? c.wordFr || c.word || L.verbalClueLabel
      : c.wordEn || c.word || L.verbalClueLabel;
  };

  const renderToast = () => {
    const ev = gameState?.lastEvent;
    if (!ev || !visibleToastId || ev.id !== visibleToastId || gameState?.phase === 'TEAM_SETUP') {
      return null;
    }

    if (ev.kind === 'reveal') {
      const w = ev.word?.[safeLang] || ev.word?.en || '';
      let msg = '';
      if (ev.cardType === 'crimson') msg = formatStr(L.foundCrimson, { word: w });
      else if (ev.cardType === 'ochre') msg = formatStr(L.foundOchre, { word: w });
      else if (ev.cardType === 'neutral') msg = formatStr(L.foundNeutral, { word: w });
      else if (ev.cardType === 'assassin') msg = formatStr(L.foundAssassin, { word: w });
      return <div className={`cn-toast is-${ev.cardType}`}>{msg}</div>;
    }

    if (ev.kind === 'endTurn') {
      return (
        <div className="cn-toast is-info">
          {formatStr(L.turnEnded, { team: teamLabel(ev.team) })}
        </div>
      );
    }

    return null;
  };

  const renderHud = () => {
    const remCrimson = gameState?.remaining?.crimson ?? 9;
    const remOchre = gameState?.remaining?.ochre ?? 8;
    const active = gameState?.activeTeam || 'crimson';
    const showScores = gameState?.phase === 'PLAYING' || gameState?.phase === 'GAME_OVER';

    return (
      <div className="cn-hud">
        <div className="cn-hud-scores">
          {showScores && (
            <>
              <div
                className={`cn-score-pill is-crimson ${
                  gameState?.phase === 'PLAYING' && active === 'crimson' ? 'is-active' : ''
                }`}
              >
                <span>{L.crimsonShort}</span>
                <span className="cn-score-num">{remCrimson}</span>
              </div>
              <div
                className={`cn-score-pill is-ochre ${
                  gameState?.phase === 'PLAYING' && active === 'ochre' ? 'is-active' : ''
                }`}
              >
                <span>{L.ochreShort}</span>
                <span className="cn-score-num">{remOchre}</span>
              </div>
            </>
          )}
        </div>

        {gameState?.phase === 'PLAYING' && (
          <div className="cn-turn-banner">
            <span className={`cn-turn-dot is-${active}`} />
            <span>
              {gameState.subPhase === 'CLUE'
                ? spymasterLabel(active)
                : guessersLabel(active)}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isHost && gameState?.phase === 'PLAYING' && (
            <button
              type="button"
              className="cn-mute-btn"
              onClick={handleReturnToTeamSetup}
            >
              <Users size={15} />
              <span>{L.exitMidGame}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderPublicBoard = ({ interactive = false, onCardClick, selectedIdx = null }) => {
    const board = gameState?.board || [];
    const isGameOver = gameState?.phase === 'GAME_OVER';
    const candidates = gameState?.candidates || {};

    return (
      <div className="cn-board-wrap">
        <div className="cn-grid">
          {board.map((card) => {
            const wordText = card.word?.[safeLang] || card.word?.en || '';
            const showType = card.revealed || isGameOver ? card.type : null;
            const clickable = interactive && !card.revealed && !isGameOver;
            const rawPins = candidates[`c_${card.idx}`] || candidates[card.idx] || {};
            const pins = !card.revealed && !isGameOver && rawPins && typeof rawPins === 'object'
              ? Object.values(rawPins).filter((p) => p && typeof p === 'object')
              : [];
            const isSelected = selectedIdx === card.idx && clickable;

            const classes = ['cn-card'];
            if (showType) classes.push(`is-${showType}`);
            if (isGameOver && !card.revealed) classes.push('is-gameover-unrevealed');
            if (clickable) classes.push('is-clickable');

            return (
              <button
                key={card.idx}
                type="button"
                className={classes.join(' ')}
                style={isSelected ? { outline: '3px solid #e59f3c', outlineOffset: '-2px' } : undefined}
                disabled={!clickable}
                onClick={() => clickable && onCardClick?.(card.idx)}
              >
                {pins.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 3,
                      left: 4,
                      display: 'flex',
                      gap: 3,
                      flexWrap: 'wrap',
                      maxWidth: 'calc(100% - 8px)',
                    }}
                  >
                    {pins.map((pin, pi) => (
                      <span
                        key={pi}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          padding: '1px 5px',
                          background: '#111312',
                          color: '#f4ebd9',
                          borderRadius: 3,
                          fontSize: '9px',
                          fontWeight: 900,
                          lineHeight: 1.2,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: pin.color || '#e59f3c',
                          }}
                        />
                        {String(pin.name || '').slice(0, 7)}
                      </span>
                    ))}
                  </span>
                )}
                {showType === 'assassin' && (
                  <span className="cn-card-badge">
                    <Skull size={16} />
                  </span>
                )}
                {showType && showType !== 'assassin' && card.revealed && (
                  <span className="cn-card-badge">
                    <Check size={14} />
                  </span>
                )}
                <span className="cn-card-word">{wordText}</span>
                <span className="cn-card-inner-rule" />
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  /* ==========================================================================
   *  PHASE 1: TEAM_SETUP
   * ======================================================================== */
  const renderTeamSetup = () => {
    const crimsonIds = gameState?.teams?.crimson || [];
    const ochreIds = gameState?.teams?.ochre || [];
    const assignedSet = new Set([...crimsonIds, ...ochreIds]);
    const unassignedPlayers = players.filter((p) => p?.id && !assignedSet.has(p.id));

    if (!isHost) {
      return (
        <div className="cn-phone-stack">
          <div className="cn-setup-header">
            <h2 className="cn-setup-title">{L.teamSetupTitle}</h2>
            <p className="cn-setup-sub">{L.pickTeamPhonePrompt}</p>
          </div>

          <div className="cn-panel" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              className="cn-btn cn-btn-crimson"
              style={{
                outline: myTeam === 'crimson' ? '3px solid #f4ebd9' : 'none',
                outlineOffset: '2px',
              }}
              onClick={() => sendAction({ type: 'JOIN_TEAM', team: 'crimson' })}
            >
              <Shield size={17} />
              <span>{L.joinCrimson}</span>
              {myTeam === 'crimson' && <Check size={16} />}
            </button>

            <button
              type="button"
              className="cn-btn cn-btn-ochre"
              style={{
                outline: myTeam === 'ochre' ? '3px solid #f4ebd9' : 'none',
                outlineOffset: '2px',
              }}
              onClick={() => sendAction({ type: 'JOIN_TEAM', team: 'ochre' })}
            >
              <Shield size={17} />
              <span>{L.joinOchre}</span>
              {myTeam === 'ochre' && <Check size={16} />}
            </button>

            {myTeam && (
              <button
                type="button"
                className={`cn-btn ${isMySpymaster ? 'cn-btn-cream' : 'cn-btn-ink'}`}
                onClick={() => sendAction({ type: 'TOGGLE_SPYMASTER' })}
              >
                <Crown size={17} />
                <span>{isMySpymaster ? L.stepDownSpymaster : L.beSpymaster}</span>
              </button>
            )}
          </div>

          <div className="cn-teams-grid">
            {(['crimson', 'ochre']).map((team) => {
              const ids = team === 'crimson' ? crimsonIds : ochreIds;
              const spyId = gameState?.spymasters?.[team];
              return (
                <div key={team} className="cn-team-box">
                  <div className={`cn-team-box-head is-${team}`}>
                    <span>{teamLabel(team)}</span>
                    <span>{ids.length}</span>
                  </div>
                  <div className="cn-team-list" style={{ minHeight: '64px' }}>
                    {ids.length === 0 ? (
                      <span style={{ fontSize: '13px', opacity: 0.6 }}>{L.noPlayersYet}</span>
                    ) : (
                      ids.map((id) => {
                        const p = playerMap[id];
                        return (
                          <div key={id} className="cn-member-row">
                            <span className="cn-member-name">
                              <span
                                className="cn-member-dot"
                                style={{ background: p?.color || '#f4ebd9' }}
                              />
                              <span>{p?.name || id}</span>
                            </span>
                            {spyId === id && (
                              <span className="cn-crown-badge">
                                <Crown size={12} /> {L.spymaster}
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: 'center', fontSize: '13px', color: '#c8d5ce', fontWeight: 700 }}>
            {L.waitingHost}
          </div>
        </div>
      );
    }

    // HOST BIG SCREEN: TEAM_SETUP
    return (
      <div className="cn-setup-wrap">
        <div className="cn-setup-header">
          <h1 className="cn-setup-title">{L.teamSetupTitle}</h1>
          <p className="cn-setup-sub">{L.teamSetupSub}</p>
        </div>

        <div className="cn-teams-grid">
          {(['crimson', 'ochre']).map((team) => {
            const ids = team === 'crimson' ? crimsonIds : ochreIds;
            const spyId = gameState?.spymasters?.[team];
            return (
              <div key={team} className="cn-team-box">
                <div className={`cn-team-box-head is-${team}`}>
                  <span>{teamLabel(team)}</span>
                  <span style={{ fontSize: '13px', opacity: 0.9 }}>
                    {spyId ? L.spymasterAssigned : L.noSpymaster}
                  </span>
                </div>
                <div className="cn-team-list">
                  {ids.length === 0 ? (
                    <div style={{ opacity: 0.65, fontSize: '14px', padding: '8px 0' }}>
                      {L.noPlayersYet}
                    </div>
                  ) : (
                    ids.map((id) => {
                      const p = playerMap[id];
                      const isSpy = spyId === id;
                      const otherTeam = team === 'crimson' ? 'ochre' : 'crimson';
                      return (
                        <div key={id} className="cn-member-row">
                          <span className="cn-member-name">
                            <span
                              className="cn-member-dot"
                              style={{ background: p?.color || '#f4ebd9' }}
                            />
                            <span>{p?.name || id}</span>
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              className={isSpy ? 'cn-crown-badge' : 'cn-mini-action'}
                              onClick={() => handleHostToggleSpymaster(team, id)}
                              title={isSpy ? L.makeGuesser : L.makeSpymaster}
                              style={{ cursor: 'pointer' }}
                            >
                              <Crown size={12} /> {isSpy ? L.spymaster : L.operative}
                            </button>
                            <button
                              type="button"
                              className="cn-mini-action"
                              onClick={() => handleHostMovePlayer(id, otherTeam)}
                            >
                              ⇄ {teamShort(otherTeam)}
                            </button>
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {unassignedPlayers.length > 0 && (
          <div className="cn-unassigned-strip">
            <span style={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase', opacity: 0.75 }}>
              <Users size={14} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
              {L.unassigned}:
            </span>
            {unassignedPlayers.map((p) => (
              <span key={p.id} className="cn-unassigned-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span>{p.name}</span>
                <button type="button" className="cn-mini-action" onClick={() => handleHostMovePlayer(p.id, 'crimson')}>
                  + {L.crimsonShort}
                </button>
                <button type="button" className="cn-mini-action" onClick={() => handleHostMovePlayer(p.id, 'ochre')}>
                  + {L.ochreShort}
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="cn-setup-actions">
          <button
            type="button"
            className="cn-btn cn-btn-cream"
            onClick={handleAutoBalance}
            disabled={players.length === 0}
          >
            <Shuffle size={17} />
            <span>{L.autoBalance}</span>
          </button>

          <button
            type="button"
            className="cn-btn cn-btn-ink"
            onClick={handleResetTeamsAndRoles}
            disabled={crimsonIds.length === 0 && ochreIds.length === 0}
          >
            <RotateCcw size={16} />
            <span>{L.resetTeamsRoles}</span>
          </button>

          <button
            type="button"
            className="cn-btn cn-btn-ochre"
            onClick={() => startNewBoard(true)}
          >
            <Play size={17} />
            <span>{L.startMatch}</span>
          </button>
        </div>

        <div style={{ textAlign: 'center', fontSize: '12px', color: '#c8d5ce', opacity: 0.85 }}>
          {L.soloNote}
        </div>
      </div>
    );
  };

  /* ==========================================================================
   *  PHASE 2: PLAYING (HOST BIG SCREEN)
   * ======================================================================== */
  const renderHostPlaying = () => {
    const active = gameState.activeTeam;
    const sub = gameState.subPhase;
    const clue = gameState.currentClue;
    const isUnlimited = clue?.verbal || clue?.count === 'inf';
    const maxGuesses = isUnlimited ? Infinity : Number(clue?.count || 1) + 1;
    const left = isUnlimited ? null : Math.max(0, maxGuesses - (gameState.guessesUsed || 0));

    return (
      <>
        <div className={`cn-clue-banner is-${active}`}>
          {sub === 'CLUE' ? (
            <>
              <div>
                <div className="cn-clue-meta">{L.cluePhaseTitle}</div>
                <div style={{ fontSize: '18px', fontWeight: 900, marginTop: '2px' }}>
                  {formatStr(L.waitingForClue, { who: spymasterLabel(active) })}
                </div>
              </div>
              <button
                type="button"
                className="cn-btn cn-btn-cream"
                onClick={() => applyClue({ verbal: true, byName: 'Host' })}
              >
                <MessageSquare size={16} />
                <span>{L.skipClueVerbal}</span>
              </button>
            </>
          ) : (
            <>
              <div className="cn-clue-giant">
                <span className="cn-clue-word">
                  {clueDisplayWord(clue)}
                </span>
                <span className={`cn-clue-num is-${active}`}>
                  {isUnlimited ? '∞' : clue?.count}
                </span>
                <span className="cn-clue-meta">
                  {isUnlimited
                    ? L.unlimitedGuesses
                    : formatStr(L.guessesRemaining, { n: left })}
                </span>
              </div>

              <button
                type="button"
                className="cn-btn cn-btn-cream"
                onClick={applyEndTurn}
              >
                <SkipForward size={16} />
                <span>{L.endTurn}</span>
              </button>
            </>
          )}
        </div>

        {renderToast()}

        {renderPublicBoard({
          interactive: sub === 'GUESS',
          onCardClick: (idx) => applyRevealCard(idx, 'Host'),
        })}

        <div className="cn-footer-bar">
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#c8d5ce' }}>
            {sub === 'GUESS' ? L.hostCanClick : ''}
          </div>
          {(gameState.clueHistory || []).length > 0 && (
            <div className="cn-history-strip">
              <span style={{ fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', opacity: 0.75 }}>
                {L.clueHistory}:
              </span>
              {(gameState.clueHistory || []).slice(-5).map((h, i) => (
                <span key={`${h.word}-${i}`} className={`cn-history-chip is-${h.team}`}>
                  <span>
                    {clueDisplayWord(h)} · {h.count === 'inf' ? '∞' : h.count}
                  </span>
                  {Array.isArray(h.correctWords) &&
                    h.correctWords.map((cw, ci) => {
                      const label =
                        typeof cw === 'string'
                          ? cw
                          : typeof cw?.en === 'string' || typeof cw?.fr === 'string'
                          ? (lang === 'fr' ? cw.fr || cw.en : cw.en || cw.fr)
                          : (lang === 'fr'
                              ? cw?.fr?.fr || cw?.en?.fr || cw?.en?.en
                              : cw?.en?.en || cw?.fr?.en) || '';
                      return label ? (
                        <span key={ci} className="cn-history-guess">
                          ✓ {label}
                        </span>
                      ) : null;
                    })}
                </span>
              ))}
            </div>
          )}
        </div>
      </>
    );
  };

  /* ==========================================================================
   *  PHASE 2: PLAYING (PHONE: SPYMASTER & OPERATIVE)
   * ======================================================================== */
  const renderPhoneSpymasterKeycard = () => {
    const board = gameState?.board || [];
    const keyMap = secretKey?.gameId === gameState?.gameId ? secretKey.keyMap : null;

    return (
      <div className="cn-panel" style={{ padding: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', fontWeight: 950, letterSpacing: '0.07em' }}>
              <Crown size={14} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
              {L.spymasterKeycardTitle}
            </div>
            <div style={{ fontSize: '11px', color: '#c8d5ce', marginTop: '2px' }}>
              {L.spymasterKeycardSub}
            </div>
          </div>
          <button
            type="button"
            className="cn-mute-btn"
            onClick={() => setHideKeycard((v) => !v)}
          >
            {hideKeycard ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{hideKeycard ? L.showKeycard : L.hideKeycard}</span>
          </button>
        </div>

        {!hideKeycard && keyMap && (
          <>
            <div className="cn-keycard-grid">
              {board.map((card, i) => {
                const secretType = keyMap[i] || 'neutral';
                const wordText = card.word?.[safeLang] || card.word?.en || '';
                return (
                  <div
                    key={card.idx}
                    className={`cn-key-tile is-${secretType} ${card.revealed ? 'is-revealed' : ''}`}
                  >
                    {card.revealed && (
                      <span className="cn-key-check">
                        <Check size={10} />
                      </span>
                    )}
                    {secretType === 'assassin' && !card.revealed && (
                      <span className="cn-key-check">
                        <Skull size={10} />
                      </span>
                    )}
                    <span>{wordText}</span>
                  </div>
                );
              })}
            </div>
            <div className="cn-legend" style={{ marginTop: '8px', justifyContent: 'center' }}>
              <span className="cn-legend-item">
                <span className="cn-legend-swatch" style={{ background: '#d64545' }} />
                {L.keyLegendCrimson}
              </span>
              <span className="cn-legend-item">
                <span className="cn-legend-swatch" style={{ background: '#2563eb' }} />
                {L.keyLegendOchre}
              </span>
              <span className="cn-legend-item">
                <span className="cn-legend-swatch" style={{ background: '#d9cfb8' }} />
                {L.keyLegendNeutral}
              </span>
              <span className="cn-legend-item">
                <span
                  className="cn-legend-swatch"
                  style={{ background: '#111312', borderColor: '#ff6b6b' }}
                />
                {L.keyLegendAssassin}
              </span>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderPhonePlaying = () => {
    const active = gameState.activeTeam;
    const sub = gameState.subPhase;
    const clue = gameState.currentClue;
    const isMyTurn = myTeam === active;
    const activeTeamSize = (gameState.teams?.[active] || []).length;
    const canGuess = isMyTurn && sub === 'GUESS' && (!isMySpymaster || activeTeamSize <= 1);
    const canGiveClue = isMyTurn && sub === 'CLUE' && isMySpymaster;

    const isUnlimited = clue?.verbal || clue?.count === 'inf';
    const maxGuesses = isUnlimited ? Infinity : Number(clue?.count || 1) + 1;
    const left = isUnlimited ? null : Math.max(0, maxGuesses - (gameState.guessesUsed || 0));

    return (
      <div className="cn-phone-stack">
        {/* Role & Team Status Pill */}
        {myTeam && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              background: myTeam === 'crimson' ? '#d64545' : '#2563eb',
              color: '#f4ebd9',
              border: '2px solid #111312',
              boxShadow: '3px 3px 0 #111312',
              fontWeight: 900,
              fontSize: '13px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            <span>{teamLabel(myTeam)}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              {isMySpymaster ? <Crown size={14} /> : <Shield size={14} />}
              {isMySpymaster ? L.spymaster : L.operative}
            </span>
          </div>
        )}

        {/* Active Clue Display during GUESS */}
        {sub === 'GUESS' && (
          <div className={`cn-clue-banner is-${active}`} style={{ marginBottom: 0 }}>
            <div className="cn-clue-giant">
              <span className="cn-clue-word">
                {clueDisplayWord(clue)}
              </span>
              <span className={`cn-clue-num is-${active}`}>
                {isUnlimited ? '∞' : clue?.count}
              </span>
            </div>
            <div className="cn-clue-meta">
              {isUnlimited ? L.unlimitedGuesses : formatStr(L.guessesRemaining, { n: left })}
            </div>
          </div>
        )}

        {renderToast()}

        {/* SPYMASTER VIEW */}
        {isMySpymaster && (
          <>
            {canGiveClue ? (
              <form className="cn-clue-form" onSubmit={handleSubmitClue}>
                <div style={{ fontWeight: 950, fontSize: '15px', letterSpacing: '0.06em', color: '#e59f3c' }}>
                  <Sparkles size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                  {L.yourClueTurn}
                </div>

                <div>
                  <label htmlFor="cn-clue-input" className="cn-field-label">
                    {L.clueWordLabel}
                  </label>
                  <input
                    id="cn-clue-input"
                    type="text"
                    className="cn-input"
                    value={clueWord}
                    onChange={(e) => {
                      setClueWord(e.target.value);
                      if (clueError) setClueError('');
                    }}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={24}
                  />
                  {clueError && (
                    <div style={{ color: '#ff8787', fontSize: '12px', fontWeight: 800, marginTop: '4px' }}>
                      {clueError}
                    </div>
                  )}
                </div>

                <div>
                  <span className="cn-field-label">{L.clueCountLabel}</span>
                  <div className="cn-num-row">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'inf'].map((num) => (
                      <button
                        key={String(num)}
                        type="button"
                        className={`cn-num-btn ${clueCount === num ? 'is-selected' : ''}`}
                        onClick={() => setClueCount(num)}
                      >
                        {num === 'inf' ? '∞' : num}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className={`cn-btn ${myTeam === 'crimson' ? 'cn-btn-crimson' : 'cn-btn-ochre'}`}
                >
                  <Send size={16} />
                  <span>{L.sendClue}</span>
                </button>
              </form>
            ) : (
              <div className="cn-panel" style={{ padding: '12px', textAlign: 'center', fontWeight: 800, fontSize: '14px' }}>
                {isMyTurn && sub === 'GUESS'
                  ? formatStr(L.spymasterWatchGuess, { who: guessersLabel(active) })
                  : sub === 'CLUE'
                  ? formatStr(L.waitingForClue, { who: spymasterLabel(active) })
                  : formatStr(L.waitingOtherTeam, { who: guessersLabel(active) })}
              </div>
            )}

            {renderPhoneSpymasterKeycard()}

            {/* Solo/2-player fallback: if Spymaster is the only player on their team, let them guess */}
            {canGuess && (
              <>
                {renderPublicBoard({
                  interactive: true,
                  onCardClick: (idx) => sendAction({ type: 'GUESS_CARD', cardIdx: idx }),
                })}
                <button
                  type="button"
                  className="cn-btn cn-btn-cream"
                  onClick={() => sendAction({ type: 'END_TURN' })}
                >
                  <SkipForward size={16} />
                  <span>{L.endTurn}</span>
                </button>
              </>
            )}
          </>
        )}

        {/* OPERATIVE VIEW (NEVER SEES SECRET KEYCARD!) */}
        {!isMySpymaster && (
          <>
            <div className="cn-panel" style={{ padding: '11px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: '14px', fontWeight: 900 }}>
                {canGuess
                  ? formatStr(L.operativeGuessPrompt, { team: teamLabel(active) })
                  : sub === 'CLUE'
                  ? isMyTurn
                    ? formatStr(L.operativeWaitingClue, { who: spymasterLabel(active) })
                    : formatStr(L.waitingForClue, { who: spymasterLabel(active) })
                  : formatStr(L.waitingOtherTeam, { who: guessersLabel(active) })}
              </div>
            </div>

            {renderPublicBoard({
              interactive: canGuess,
              selectedIdx: selectedCardIdx,
              onCardClick: (idx) => {
                setSelectedCardIdx((prev) => (prev === idx ? null : idx));
                sendAction({ type: 'TOGGLE_CANDIDATE', cardIdx: idx });
              },
            })}

            {canGuess && selectedCardIdx !== null && gameState?.board?.[selectedCardIdx] && !gameState.board[selectedCardIdx].revealed && (
              <button
                type="button"
                className={`cn-btn ${myTeam === 'crimson' ? 'cn-btn-crimson' : 'cn-btn-ochre'}`}
                onClick={() => {
                  const idx = selectedCardIdx;
                  setSelectedCardIdx(null);
                  hapticSuccess();
                  sendAction({ type: 'GUESS_CARD', cardIdx: idx });
                }}
              >
                <Check size={16} />
                <span>
                  {lang === 'fr' ? 'Valider' : 'Confirm Guess'}:{' '}
                  {gameState.board[selectedCardIdx].word?.[safeLang] || gameState.board[selectedCardIdx].word?.en}
                </span>
              </button>
            )}

            {canGuess && (
              <button
                type="button"
                className="cn-btn cn-btn-cream"
                onClick={() => {
                  setSelectedCardIdx(null);
                  sendAction({ type: 'END_TURN' });
                }}
              >
                <SkipForward size={16} />
                <span>{L.endTurn}</span>
              </button>
            )}
          </>
        )}
      </div>
    );
  };

  /* ==========================================================================
   *  PHASE 3: GAME_OVER
   * ======================================================================== */
  const renderGameOver = () => {
    const winner = gameState.winner || 'crimson';
    const reasonText =
      gameState.winReason === 'assassin'
        ? L.winReasonAssassin
        : gameState.winReason === 'opponent_cleared'
        ? L.winReasonOpponentCleared
        : L.winReasonCleared;

    return (
      <>
        <div className={`cn-gameover-banner is-${winner}`}>
          <div>
            <h1 className="cn-gameover-title">
              <Trophy size={28} />
              <span>{formatStr(L.winsBanner, { team: teamLabel(winner) })}</span>
            </h1>
            <p className="cn-gameover-sub">{reasonText}</p>
            <p className="cn-gameover-sub" style={{ opacity: 0.88, fontSize: '12px' }}>
              {L.trophiesAwarded}
            </p>
          </div>

          {isHost && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="cn-btn cn-btn-cream"
                onClick={() => startNewBoard(true)}
              >
                <RotateCcw size={16} />
                <span>{L.newBoardSameTeams}</span>
              </button>
              <button
                type="button"
                className="cn-btn cn-btn-ink"
                onClick={handleReturnToTeamSetup}
              >
                <Users size={16} />
                <span>{L.switchTeams}</span>
              </button>
            </div>
          )}
        </div>

        {renderPublicBoard({ interactive: false })}

        {!isHost && (
          <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '13px', fontWeight: 700, color: '#c8d5ce' }}>
            <div>{L.waitingHost}</div>
            {renderReactions?.()}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="cn-root">
      <style>{STYLES}</style>
      {renderHud()}

      {!gameState && (
        <div style={{ margin: 'auto', textAlign: 'center', fontWeight: 800, color: '#c8d5ce' }}>
          {L.waitingHost}
        </div>
      )}

      {gameState?.phase === 'TEAM_SETUP' && renderTeamSetup()}
      {gameState?.phase === 'PLAYING' && (isHost ? renderHostPlaying() : renderPhonePlaying())}
      {gameState?.phase === 'GAME_OVER' && renderGameOver()}
    </div>
  );
}
