import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, set, push, remove } from 'firebase/database';
import { db } from '../net/firebaseConfig';
import { hapticSuccess, hapticError } from '../utils/haptics';

/* ==========================================================================
   CATEGORIES & TEAM DEFINITIONS (Boardroom Classic Palette)
   ========================================================================== */

const CATEGORIES = [
  {
    id: 'object',
    code: 'OB',
    color: '#e59f3c',
    textOnColor: '#111312',
    en: 'Object',
    fr: 'Objet',
    hintEn: 'Everyday things, tools, food, clothes & gadgets',
    hintFr: 'Objets du quotidien, outils, vêtements et gadgets',
  },
  {
    id: 'nature',
    code: 'NA',
    color: '#2ec4b6',
    textOnColor: '#111312',
    en: 'Nature',
    fr: 'Nature',
    hintEn: 'Animals, plants, weather, body parts & elements',
    hintFr: 'Animaux, plantes, météo, corps humain et éléments',
  },
  {
    id: 'person',
    code: 'PE',
    color: '#d64545',
    textOnColor: '#f4ebd9',
    en: 'Person',
    fr: 'Personne',
    hintEn: 'Famous icons, characters & well-known professions',
    hintFr: 'Célébrités, personnages cultes et métiers connus',
  },
  {
    id: 'action',
    code: 'AC',
    color: '#1f5699',
    textOnColor: '#f4ebd9',
    en: 'Action',
    fr: 'Action',
    hintEn: 'Verbs, sports, hobbies & things people do',
    hintFr: 'Verbes, sports, loisirs et actions',
  },
  {
    id: 'world',
    code: 'WO',
    color: '#d97706',
    textOnColor: '#111312',
    en: 'World',
    fr: 'Monde',
    hintEn: 'Countries, cities, landmarks & places',
    hintFr: 'Pays, villes, monuments et lieux célèbres',
  },
  {
    id: 'random',
    code: 'RA',
    color: '#6d28d9',
    textOnColor: '#f4ebd9',
    en: 'Random',
    fr: 'Mystère',
    hintEn: 'Concepts, idioms, culture, music & surprises',
    hintFr: 'Concepts, culture, musique et surprises',
  },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const TEAM_PRESETS = [
  { id: 'red', color: '#d64545', text: '#f4ebd9', en: 'Red Team', fr: 'Équipe Rouge', shortEn: 'Red', shortFr: 'Rouge' },
  { id: 'blue', color: '#1f5699', text: '#f4ebd9', en: 'Blue Team', fr: 'Équipe Bleue', shortEn: 'Blue', shortFr: 'Bleue' },
  { id: 'gold', color: '#e59f3c', text: '#111312', en: 'Gold Team', fr: 'Équipe Or', shortEn: 'Gold', shortFr: 'Or' },
  { id: 'mint', color: '#2ec4b6', text: '#111312', en: 'Mint Team', fr: 'Équipe Menthe', shortEn: 'Mint', shortFr: 'Menthe' },
];

/* ==========================================================================
   CURATED BILINGUAL WORD BANK (540 Cards: 90 per Category)
   British English + Natural French
   ========================================================================== */

const WORD_BANK = {
  object: [
    ['Kettle', 'Bouilloire'],
    ['Umbrella', 'Parapluie'],
    ['Toothbrush', 'Brosse à dents'],
    ['Passport', 'Passeport'],
    ['Wheelbarrow', 'Brouette'],
    ['Toaster', 'Grille-pain'],
    ['Sunglasses', 'Lunettes de soleil'],
    ['Suitcase', 'Valise'],
    ['Scissors', 'Ciseaux'],
    ['Pillow', 'Oreiller'],
    ['Pyjamas', 'Pyjama'],
    ['Rain Boots', 'Bottes de pluie'],
    ['Corkscrew', 'Tire-bouchon'],
    ['Binoculars', 'Jumelles'],
    ['Chandelier', 'Lustre'],
    ['Skateboard', 'Skateboard'],
    ['Thermometer', 'Thermomètre'],
    ['Paperclip', 'Trombone'],
    ['Trampoline', 'Trampoline'],
    ['Candlestick', 'Bougeoir'],
    ['Shopping Trolley', 'Chariot de courses'],
    ['Mailbox', 'Boîte aux lettres'],
    ['Magnifying Glass', 'Loupe'],
    ['Hammock', 'Hamac'],
    ['Headphones', 'Casque audio'],
    ['Fire Extinguisher', 'Extincteur'],
    ['Hourglass', 'Sablier'],
    ['Padlock', 'Cadenas'],
    ['Boomerang', 'Boomerang'],
    ['Compass', 'Boussole'],
    ['Stapler', 'Agrafeuse'],
    ['Teapot', 'Théière'],
    ['Croissant', 'Croissant'],
    ['Aubergine', 'Aubergine'],
    ['Biscuit', 'Biscuit'],
    ['Crisps', 'Chips'],
    ['Rolling Pin', 'Rouleau à pâtisserie'],
    ['Safety Pin', 'Épingle à nourrice'],
    ['Sleeping Bag', 'Sac de couchage'],
    ['Traffic Cone', 'Cône de chantier'],
    ['Hot Water Bottle', 'Bouillotte'],
    ['Microphone', 'Microphone'],
    ['Accordion', 'Accordéon'],
    ['Parachute', 'Parachute'],
    ['Stethoscope', 'Stéthoscope'],
    ['Typewriter', 'Machine à écrire'],
    ['Washing Machine', 'Machine à laver'],
    ['Lawnmower', 'Tondeuse à gazon'],
    ['Ironing Board', 'Planche à repasser'],
    ['Snowboard', 'Snowboard'],
    ['Telescope', 'Télescope'],
    ['Lightbulb', 'Ampoule'],
    ['Wallet', 'Portefeuille'],
    ['Necktie', 'Cravate'],
    ['Balloon', 'Ballon de baudruche'],
    ['Whistle', 'Sifflet'],
    ['Dice', 'Dé à jouer'],
    ['Envelope', 'Enveloppe'],
    ['Spatula', 'Spatule'],
    ['Torch', 'Lampe torche'],
    ['Colander', 'Passoire'],
    ['Doorbell', 'Sonnette'],
    ['Dustpan', 'Pelle à poussière'],
    ['Funnel', 'Entonnoir'],
    ['Garlic Press', 'Presse-ail'],
    ['Tape Measure', 'Mètre ruban'],
    ['Spirit Level', 'Niveau à bulle'],
    ['Paint Roller', 'Rouleau à peinture'],
    ['Plunger', 'Ventouse'],
    ['Ladle', 'Louche'],
    ['Tongs', 'Pince de cuisine'],
    ['Chopping Board', 'Planche à découper'],
    ['Ice Cube Tray', 'Bac à glaçons'],
    ['Oven Glove', 'Gant de cuisine'],
    ['Waffle Iron', 'Gaufrier'],
    ['Pressure Cooker', 'Cocotte-minute'],
    ['Air Fryer', 'Friteuse à air chaud'],
    ['Pepper Mill', 'Moulin à poivre'],
    ['Cereal Bowl', 'Bol à céréales'],
    ['Watering Can', 'Arrosoir'],
    ['Secateurs', 'Sécateur'],
    ['Deckchair', 'Transat'],
    ['Doorstop', 'Cale-porte'],
    ['Extension Lead', 'Rallonge électrique'],
    ['Chalk', 'Craie'],
    ['Fountain Pen', 'Stylo-plume'],
    ['Noticeboard', 'Panneau d’affichage'],
    ['Windscreen Wiper', 'Essuie-glace'],
    ['Jump Leads', 'Câbles de démarrage'],
    ['Bike Helmet', 'Casque de vélo'],
  ],
  nature: [
    ['Hedgehog', 'Hérisson'],
    ['Flamingo', 'Flamant rose'],
    ['Octopus', 'Pieuvre'],
    ['Chameleon', 'Caméléon'],
    ['Volcano', 'Volcan'],
    ['Rainbow', 'Arc-en-ciel'],
    ['Sunflower', 'Tournesol'],
    ['Cactus', 'Cactus'],
    ['Jellyfish', 'Méduse'],
    ['Peacock', 'Paon'],
    ['Penguin', 'Manchot'],
    ['Giraffe', 'Girafe'],
    ['Kangaroo', 'Kangourou'],
    ['Platypus', 'Ornithorynque'],
    ['Thunderstorm', 'Orage'],
    ['Avalanche', 'Avalanche'],
    ['Waterfall', 'Cascade'],
    ['Coral Reef', 'Récif corallien'],
    ['Dandelion', 'Pissenlit'],
    ['Mushroom', 'Champignon'],
    ['Bumblebee', 'Bourdon'],
    ['Dragonfly', 'Libellule'],
    ['Caterpillar', 'Chenille'],
    ['Porcupine', 'Porc-épic'],
    ['Seahorse', 'Hippocampe'],
    ['Dolphin', 'Dauphin'],
    ['Polar Bear', 'Ours polaire'],
    ['Sloth', 'Paresseux'],
    ['Koala', 'Koala'],
    ['Squirrel', 'Écureuil'],
    ['Badger', 'Blaireau'],
    ['Owl', 'Hibou'],
    ['Woodpecker', 'Pic-vert'],
    ['Lobster', 'Homard'],
    ['Starfish', 'Étoile de mer'],
    ['Tornado', 'Tornade'],
    ['Eclipse', 'Éclipse'],
    ['Quicksand', 'Sables mouvants'],
    ['Iceberg', 'Iceberg'],
    ['Pinecone', 'Pomme de pin'],
    ['Willow Tree', 'Saule pleureur'],
    ['Four-Leaf Clover', 'Trèfle à quatre feuilles'],
    ['Eyebrow', 'Sourcil'],
    ['Collarbone', 'Clavicule'],
    ['Heartbeat', 'Battement de cœur'],
    ['Goosebumps', 'Chair de poule'],
    ['Coconut', 'Noix de coco'],
    ['Pomegranate', 'Grenade'],
    ['Avocado', 'Avocat'],
    ['Garlic', 'Ail'],
    ['Cinnamon', 'Cannelle'],
    ['Cheetah', 'Guépard'],
    ['Rhinoceros', 'Rhinocéros'],
    ['Walrus', 'Morse'],
    ['Beaver', 'Castor'],
    ['Meerkat', 'Suricate'],
    ['Firefly', 'Luciole'],
    ['Snail', 'Escargot'],
    ['Tidal Wave', 'Raz-de-marée'],
    ['Northern Lights', 'Aurore boréale'],
    ['Aardvark', 'Oryctérope'],
    ['Albatross', 'Albatros'],
    ['Armadillo', 'Tatou'],
    ['Axolotl', 'Axolotl'],
    ['Capybara', 'Capybara'],
    ['Cassowary', 'Casoar'],
    ['Kingfisher', 'Martin-pêcheur'],
    ['Hummingbird', 'Colibri'],
    ['Lemur', 'Lémurien'],
    ['Manatee', 'Lamantin'],
    ['Narwhal', 'Narval'],
    ['Orca', 'Orque'],
    ['Otter', 'Loutre'],
    ['Pangolin', 'Pangolin'],
    ['Pufferfish', 'Poisson-globe'],
    ['Red Panda', 'Panda roux'],
    ['Scorpion', 'Scorpion'],
    ['Sea Urchin', 'Oursin'],
    ['Tarantula', 'Mygale'],
    ['Wombat', 'Wombat'],
    ['Bamboo', 'Bambou'],
    ['Baobab', 'Baobab'],
    ['Fern', 'Fougère'],
    ['Ivy', 'Lierre'],
    ['Mistletoe', 'Gui'],
    ['Venus Flytrap', 'Dionée attrape-mouche'],
    ['Geyser', 'Geyser'],
    ['Hailstones', 'Grêlons'],
    ['Sandstorm', 'Tempête de sable'],
    ['Stalactite', 'Stalactite'],
  ],
  person: [
    ['Sherlock Holmes', 'Sherlock Holmes'],
    ['David Attenborough', 'David Attenborough'],
    ['Beyoncé', 'Beyoncé'],
    ['William Shakespeare', 'William Shakespeare'],
    ['Albert Einstein', 'Albert Einstein'],
    ['James Bond', 'James Bond'],
    ['Cleopatra', 'Cléopâtre'],
    ['Harry Potter', 'Harry Potter'],
    ['Taylor Swift', 'Taylor Swift'],
    ['Gordon Ramsay', 'Gordon Ramsay'],
    ['Freddie Mercury', 'Freddie Mercury'],
    ['Leonardo da Vinci', 'Léonard de Vinci'],
    ['Robin Hood', 'Robin des Bois'],
    ['Mary Poppins', 'Mary Poppins'],
    ['Elvis Presley', 'Elvis Presley'],
    ['Astronaut', 'Astronaute'],
    ['Firefighter', 'Pompier'],
    ['Lifeguard', 'Maître-nageur'],
    ['Detective', 'Détective'],
    ['Magician', 'Magicien'],
    ['Dentist', 'Dentiste'],
    ['Referee', 'Arbitre'],
    ['Blacksmith', 'Forgeron'],
    ['Beekeeper', 'Apiculteur'],
    ['Ventriloquist', 'Ventriloque'],
    ['Stunt Double', 'Cascadeur'],
    ['Queen Elizabeth II', 'Reine Elizabeth II'],
    ['Charlie Chaplin', 'Charlie Chaplin'],
    ['Marilyn Monroe', 'Marilyn Monroe'],
    ['Michael Jackson', 'Michael Jackson'],
    ['David Beckham', 'David Beckham'],
    ['Usain Bolt', 'Usain Bolt'],
    ['Serena Williams', 'Serena Williams'],
    ['Lionel Messi', 'Lionel Messi'],
    ['Batman', 'Batman'],
    ['Spider-Man', 'Spider-Man'],
    ['Darth Vader', 'Dark Vador'],
    ['Homer Simpson', 'Homer Simpson'],
    ['Shrek', 'Shrek'],
    ['Willy Wonka', 'Willy Wonka'],
    ['Father Christmas', 'Père Noël'],
    ['Dracula', 'Dracula'],
    ['Frankenstein', 'Frankenstein'],
    ['Napoleon', 'Napoléon'],
    ['Julius Caesar', 'Jules César'],
    ['Mozart', 'Mozart'],
    ['Picasso', 'Picasso'],
    ['Frida Kahlo', 'Frida Kahlo'],
    ['Marie Curie', 'Marie Curie'],
    ['Neil Armstrong', 'Neil Armstrong'],
    ['Elton John', 'Elton John'],
    ['Adele', 'Adele'],
    ['Rowan Atkinson', 'Mr Bean'],
    ['Indiana Jones', 'Indiana Jones'],
    ['Cinderella', 'Cendrillon'],
    ['Peter Pan', 'Peter Pan'],
    ['Pirate', 'Pirate'],
    ['Gladiator', 'Gladiateur'],
    ['Architect', 'Architecte'],
    ['Orchestra Conductor', 'Chef d’orchestre'],
    ['Ada Lovelace', 'Ada Lovelace'],
    ['Amelia Earhart', 'Amelia Earhart'],
    ['Bob Marley', 'Bob Marley'],
    ['Bruce Lee', 'Bruce Lee'],
    ['Coco Chanel', 'Coco Chanel'],
    ['Jane Goodall', 'Jane Goodall'],
    ['Louis Pasteur', 'Louis Pasteur'],
    ['Nelson Mandela', 'Nelson Mandela'],
    ['Simone Biles', 'Simone Biles'],
    ['Vincent van Gogh', 'Vincent van Gogh'],
    ['Wolfgang Puck', 'Wolfgang Puck'],
    ['Bugs Bunny', 'Bugs Bunny'],
    ['Don Quixote', 'Don Quichotte'],
    ['Hercules', 'Hercule'],
    ['Mulan', 'Mulan'],
    ['Pippi Longstocking', 'Fifi Brindacier'],
    ['SpongeBob SquarePants', 'Bob l’éponge'],
    ['The Little Mermaid', 'La Petite Sirène'],
    ['Tintin', 'Tintin'],
    ['Yoda', 'Yoda'],
    ['Air Traffic Controller', 'Contrôleur aérien'],
    ['Archaeologist', 'Archéologue'],
    ['Auctioneer', 'Commissaire-priseur'],
    ['Dog Groomer', 'Toiletteur pour chiens'],
    ['Forensic Scientist', 'Expert de la police scientifique'],
    ['Mountain Guide', 'Guide de haute montagne'],
    ['Paramedic', 'Secouriste ambulancier'],
    ['Puppeteer', 'Marionnettiste'],
    ['Sommelier', 'Sommelier'],
    ['Zookeeper', 'Soigneur animalier'],
  ],
  action: [
    ['Juggling', 'Jongler'],
    ['Whispering', 'Chuchoter'],
    ['Hitchhiking', 'Faire de l’auto-stop'],
    ['Sleepwalking', 'Marcher en dormant'],
    ['Sunbathing', 'Bronzer'],
    ['Ice Skating', 'Patiner sur glace'],
    ['Winking', 'Faire un clin d’œil'],
    ['Yawning', 'Bâiller'],
    ['Sneezing', 'Éternuer'],
    ['Hiccuping', 'Avoir le hoquet'],
    ['Arm Wrestling', 'Faire un bras de fer'],
    ['Skydiving', 'Sauter en parachute'],
    ['Tightrope Walking', 'Marcher sur un fil'],
    ['Knitting', 'Tricoter'],
    ['Origami', 'Plier un origami'],
    ['Karaoke', 'Chanter au karaoké'],
    ['Limbo', 'Danser le limbo'],
    ['Moonwalking', 'Faire le moonwalk'],
    ['Parallel Parking', 'Faire un créneau'],
    ['Skipping Stones', 'Faire des ricochets'],
    ['Blowing Bubbles', 'Faire des bulles'],
    ['Thumb Wrestling', 'Bataille de pouces'],
    ['Gargling', 'Se gargariser'],
    ['Shivering', 'Frissonner'],
    ['Tiptoeing', 'Marcher sur la pointe des pieds'],
    ['Somersault', 'Faire une galipette'],
    ['Cartwheel', 'Faire la roue'],
    ['Fencing', 'Faire de l’escrime'],
    ['Archery', 'Tirer à l’arc'],
    ['Rowing', 'Ramer'],
    ['Surfing', 'Surfer'],
    ['Rock Climbing', 'Faire de l’escalade'],
    ['Scuba Diving', 'Plongée sous-marine'],
    ['Bowling', 'Jouer au bowling'],
    ['Billiards', 'Jouer au billard'],
    ['Tug of War', 'Tir à la corde'],
    ['Hide and Seek', 'Jouer à cache-cache'],
    ['Leapfrog', 'Saute-mouton'],
    ['Queueing', 'Faire la queue'],
    ['Daydreaming', 'Rêvasser'],
    ['Eavesdropping', 'Écouter aux portes'],
    ['Procrastinating', 'Procrastiner'],
    ['Apologising', 'S’excuser'],
    ['Photobombing', 'Gâcher une photo'],
    ['Speed Dating', 'Speed dating'],
    ['Window Shopping', 'Lèche-vitrines'],
    ['Camping', 'Camper'],
    ['Barbecuing', 'Faire un barbecue'],
    ['Flipping a Pancake', 'Faire sauter une crêpe'],
    ['Peeling an Onion', 'Éplucher un oignon'],
    ['Threading a Needle', 'Enfiler une aiguille'],
    ['Unwrapping a Present', 'Déballer un cadeau'],
    ['Blowing Out Candles', 'Souffler des bougies'],
    ['Walking the Dog', 'Promener le chien'],
    ['Milking a Cow', 'Traire une vache'],
    ['Shearing a Sheep', 'Tondre un mouton'],
    ['Panning for Gold', 'Chercher de l’or'],
    ['Lassoing', 'Lancer un lasso'],
    ['Tap Dancing', 'Faire des claquettes'],
    ['Meditation', 'Méditer'],
    ['Baking Bread', 'Faire du pain'],
    ['Blowing a Kiss', 'Envoyer un baiser'],
    ['Bobbing for Apples', 'Attraper des pommes avec les dents'],
    ['Building a Sandcastle', 'Construire un château de sable'],
    ['Clapping', 'Applaudir'],
    ['Cracking Your Knuckles', 'Se faire craquer les doigts'],
    ['Doing a Handstand', 'Faire le poirier'],
    ['Feeding the Ducks', 'Donner à manger aux canards'],
    ['Flossing', 'Se passer du fil dentaire'],
    ['Flying a Kite', 'Faire voler un cerf-volant'],
    ['Haggling', 'Marchander'],
    ['Hula Hooping', 'Faire du hula hoop'],
    ['Jumping Rope', 'Sauter à la corde'],
    ['Kayaking', 'Faire du kayak'],
    ['Learning to Drive', 'Apprendre à conduire'],
    ['Making a Snow Angel', 'Faire un ange dans la neige'],
    ['Making the Bed', 'Faire son lit'],
    ['Mime', 'Mimer'],
    ['Peeling a Banana', 'Éplucher une banane'],
    ['Picking a Lock', 'Crocheter une serrure'],
    ['Playing Darts', 'Jouer aux fléchettes'],
    ['Pottery', 'Faire de la poterie'],
    ['Raking Leaves', 'Ratisser les feuilles'],
    ['Reading Lips', 'Lire sur les lèvres'],
    ['Riding a Unicycle', 'Faire du monocycle'],
    ['Setting an Alarm', 'Mettre un réveil'],
    ['Snoring', 'Ronfler'],
    ['Squeezing a Lemon', 'Presser un citron'],
    ['Stargazing', 'Observer les étoiles'],
    ['Water Skiing', 'Faire du ski nautique'],
  ],
  world: [
    ['Eiffel Tower', 'Tour Eiffel'],
    ['Big Ben', 'Big Ben'],
    ['Great Wall of China', 'Grande Muraille de Chine'],
    ['Pyramids of Giza', 'Pyramides de Gizeh'],
    ['Statue of Liberty', 'Statue de la Liberté'],
    ['Colosseum', 'Colisée de Rome'],
    ['Sydney Opera House', 'Opéra de Sydney'],
    ['Taj Mahal', 'Taj Mahal'],
    ['Machu Picchu', 'Machu Picchu'],
    ['Stonehenge', 'Stonehenge'],
    ['Niagara Falls', 'Chutes du Niagara'],
    ['Grand Canyon', 'Grand Canyon'],
    ['Mount Everest', 'Mont Everest'],
    ['Sahara Desert', 'Désert du Sahara'],
    ['Amazon Rainforest', 'Forêt amazonienne'],
    ['Antarctica', 'Antarctique'],
    ['Venice', 'Venise'],
    ['Tokyo', 'Tokyo'],
    ['New York', 'New York'],
    ['Rio de Janeiro', 'Rio de Janeiro'],
    ['Amsterdam', 'Amsterdam'],
    ['Edinburgh', 'Édimbourg'],
    ['Iceland', 'Islande'],
    ['Madagascar', 'Madagascar'],
    ['New Zealand', 'Nouvelle-Zélande'],
    ['Switzerland', 'Suisse'],
    ['Greece', 'Grèce'],
    ['Japan', 'Japon'],
    ['Brazil', 'Brésil'],
    ['Canada', 'Canada'],
    ['Egypt', 'Égypte'],
    ['Mexico', 'Mexique'],
    ['Loch Ness', 'Loch Ness'],
    ['Buckingham Palace', 'Palais de Buckingham'],
    ['Louvre Museum', 'Musée du Louvre'],
    ['Leaning Tower of Pisa', 'Tour de Pise'],
    ['Golden Gate Bridge', 'Pont du Golden Gate'],
    ['Hollywood', 'Hollywood'],
    ['Las Vegas', 'Las Vegas'],
    ['Hawaii', 'Hawaï'],
    ['Bermuda Triangle', 'Triangle des Bermudes'],
    ['North Pole', 'Pôle Nord'],
    ['Suez Canal', 'Canal de Suez'],
    ['Mediterranean Sea', 'Mer Méditerranée'],
    ['Alcatraz', 'Alcatraz'],
    ['Vatican City', 'Vatican'],
    ['Pompeii', 'Pompéi'],
    ['Acropolis', 'Acropole d’Athènes'],
    ['Easter Island', 'Île de Pâques'],
    ['Galapagos Islands', 'Îles Galápagos'],
    ['Dead Sea', 'Mer Morte'],
    ['Mount Fuji', 'Mont Fuji'],
    ['Kilimanjaro', 'Kilimandjaro'],
    ['Serengeti', 'Serengeti'],
    ['Transylvania', 'Transylvanie'],
    ['Subway Station', 'Station de métro'],
    ['Roundabout', 'Rond-point'],
    ['Lighthouse', 'Phare'],
    ['Igloo', 'Igloo'],
    ['Treehouse', 'Cabane dans les arbres'],
    ['Angkor Wat', 'Angkor Wat'],
    ['Berlin Wall', 'Mur de Berlin'],
    ['Burj Khalifa', 'Burj Khalifa'],
    ['Cape Town', 'Le Cap'],
    ['Chernobyl', 'Tchernobyl'],
    ['Cinque Terre', 'Cinque Terre'],
    ['Dubai', 'Dubaï'],
    ['Empire State Building', 'Empire State Building'],
    ['Great Barrier Reef', 'Grande Barrière de corail'],
    ['Hagia Sophia', 'Sainte-Sophie'],
    ['Hollywood Sign', 'Panneau Hollywood'],
    ['Iguazú Falls', 'Chutes d’Iguazú'],
    ['Istanbul', 'Istanbul'],
    ['Lake Baikal', 'Lac Baïkal'],
    ['Lisbon', 'Lisbonne'],
    ['Mariana Trench', 'Fosse des Mariannes'],
    ['Mount Rushmore', 'Mont Rushmore'],
    ['Nile', 'Nil'],
    ['Notre-Dame de Paris', 'Notre-Dame de Paris'],
    ['Petra', 'Pétra'],
    ['Prague', 'Prague'],
    ['Sagrada Família', 'Sagrada Família'],
    ['Santorini', 'Santorin'],
    ['Table Mountain', 'Montagne de la Table'],
    ['Tasmania', 'Tasmanie'],
    ['Terracotta Army', 'Armée de terre cuite'],
    ['Times Square', 'Times Square'],
    ['Victoria Falls', 'Chutes Victoria'],
    ['Yellowstone', 'Yellowstone'],
    ['Zanzibar', 'Zanzibar'],
  ],
  random: [
    ['Déjà Vu', 'Déjà-vu'],
    ['April Fools', 'Poisson d’avril'],
    ['Leap Year', 'Année bissextile'],
    ['Time Machine', 'Machine à remonter le temps'],
    ['Treasure Map', 'Carte au trésor'],
    ['Morse Code', 'Code Morse'],
    ['Brain Freeze', 'Cerveau gelé'],
    ['Rollercoaster', 'Montagnes russes'],
    ['Haunted House', 'Maison hantée'],
    ['Tooth Fairy', 'Petite souris'],
    ['Jet Lag', 'Décalage horaire'],
    ['Wi-Fi Password', 'Mot de passe Wi-Fi'],
    ['Autocorrect', 'Correcteur automatique'],
    ['Spoiler Alert', 'Alerte spoiler'],
    ['Cliffhanger', 'Suspense de fin'],
    ['Earworm', 'Chanson dans la tête'],
    ['Guilty Pleasure', 'Plaisir coupable'],
    ['Poker Face', 'Visage impassible'],
    ['Beginner’s Luck', 'Chance du débutant'],
    ['White Elephant', 'Cadeau encombrant'],
    ['Crocodile Tears', 'Larmes de crocodile'],
    ['Cold Feet', 'Avoir la trouille'],
    ['Sweet Tooth', 'Bec sucré'],
    ['Nightmare', 'Cauchemar'],
    ['Lullaby', 'Berceuse'],
    ['National Anthem', 'Hymne national'],
    ['Standing Ovation', 'Ovation debout'],
    ['Red Carpet', 'Tapis rouge'],
    ['Fireworks', 'Feu d’artifice'],
    ['New Year’s Eve', 'Réveillon du Nouvel An'],
    ['Birthday Cake', 'Gâteau d’anniversaire'],
    ['Wedding Ring', 'Alliance'],
    ['Family Tree', 'Arbre généalogique'],
    ['Horoscope', 'Horoscope'],
    ['Superstition', 'Superstition'],
    ['Black Friday', 'Black Friday'],
    ['Flea Market', 'Marché aux puces'],
    ['Trivia Night', 'Soirée quiz'],
    ['Pancake Stack', 'Pile de crêpes'],
    ['Coffee Break', 'Pause café'],
    ['Fish and Chips', 'Fish and chips'],
    ['Family Dinner', 'Dîner en famille'],
    ['Public Holiday', 'Jour férié'],
    ['Rush Hour', 'Heure de pointe'],
    ['Traffic Jam', 'Embouteillage'],
    ['Lost Property', 'Objets trouvés'],
    ['Secret Password', 'Mot de passe secret'],
    ['Lie Detector', 'Détecteur de mensonges'],
    ['World Record', 'Record du monde'],
    ['Olympic Torch', 'Flamme olympique'],
    ['Penalty Shootout', 'Tirs au but'],
    ['Photo Finish', 'Photo-finish'],
    ['Checkmate', 'Échec et mat'],
    ['Rock Paper Scissors', 'Pierre-feuille-ciseaux'],
    ['Crossword Puzzle', 'Mots croisés'],
    ['Rubik’s Cube', 'Rubik’s Cube'],
    ['Jigsaw Puzzle', 'Puzzle'],
    ['Pinball', 'Flipper'],
    ['Fortune Cookie', 'Biscuit chinois'],
    ['Genie in a Bottle', 'Génie de la lampe'],
    ['Aha Moment', 'Déclic'],
    ['Alternate Ending', 'Fin alternative'],
    ['Big Bang', 'Big Bang'],
    ['Black Hole', 'Trou noir'],
    ['Bucket List', 'Liste de choses à faire dans sa vie'],
    ['Double Rainbow', 'Double arc-en-ciel'],
    ['Encore', 'Rappel'],
    ['Fake News', 'Infox'],
    ['Flashback', 'Retour en arrière'],
    ['Foreshadowing', 'Indice annonçant la suite'],
    ['Happy Ending', 'Fin heureuse'],
    ['Hidden Camera', 'Caméra cachée'],
    ['Inside Joke', 'Blague entre initiés'],
    ['Intermission', 'Entracte'],
    ['Invisibility Cloak', 'Cape d’invisibilité'],
    ['Jackpot', 'Gros lot'],
    ['Lucky Charm', 'Porte-bonheur'],
    ['Mirage', 'Mirage'],
    ['Mugshot', 'Photo d’identité judiciaire'],
    ['Open Mic', 'Scène ouverte'],
    ['Plot Twist', 'Retournement de situation'],
    ['Pop Quiz', 'Interro surprise'],
    ['Power Cut', 'Coupure de courant'],
    ['Scavenger Hunt', 'Jeu de piste'],
    ['Slow Motion', 'Ralenti'],
    ['Sound Effect', 'Effet sonore'],
    ['Surprise Party', 'Fête surprise'],
    ['Tongue Twister', 'Virelangue'],
    ['Twin Telepathy', 'Télépathie entre jumeaux'],
    ['Wishful Thinking', 'Prendre ses désirs pour des réalités'],
  ],
};

/* ==========================================================================
   BOARD HELPERS & DECK QUEUE
   ========================================================================== */

function getSpaceMeta(index, targetSpaces) {
  const total = Number(targetSpaces) || 24;
  if (index <= 0) {
    return {
      index: 0,
      isStart: true,
      isFinish: false,
      isAllPlay: false,
      category: CATEGORIES[0],
    };
  }
  if (index >= total) {
    return {
      index: total,
      isStart: false,
      isFinish: true,
      isAllPlay: true,
      category: CATEGORIES[(total - 1) % CATEGORIES.length],
    };
  }
  const cat = CATEGORIES[(index - 1) % CATEGORIES.length];
  const isAllPlay = index % 5 === 0;
  return {
    index,
    isStart: false,
    isFinish: false,
    isAllPlay,
    category: cat,
  };
}

function drawNextCardForCategory(categoryId) {
  const pool = WORD_BANK[categoryId] || WORD_BANK.random;
  const storageKey = `articulate_deck_v2_${categoryId}`;
  let queue = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) queue = parsed;
    }
  } catch {
    queue = [];
  }

  queue = queue.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < pool.length);

  if (queue.length === 0) {
    queue = pool.map((_, i) => i);
    for (let i = queue.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
  }

  const nextIdx = queue.shift();
  try {
    localStorage.setItem(storageKey, JSON.stringify(queue));
  } catch {
    // ignore storage errors in private browsing
  }

  const pair = pool[nextIdx] || pool[0];
  return {
    cardId: `${categoryId}_${nextIdx}_${Date.now().toString(36)}`,
    category: categoryId,
    en: pair[0],
    fr: pair[1],
  };
}

/* ==========================================================================
   WEB AUDIO SYNTHESIS (Host SFX, Zero External Assets)
   ========================================================================== */

function createSoundEngine() {
  let ctx = null;
  const ensure = () => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = null; // sound effects disabled
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const tone = (freq, dur = 0.12, type = 'sine', vol = 0.16, delay = 0) => {
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };

  return {
    correct() {
      tone(587.33, 0.09, 'triangle', 0.18, 0);
      tone(880, 0.16, 'triangle', 0.2, 0.06);
    },
    pass() {
      tone(320, 0.08, 'sine', 0.12, 0);
      tone(250, 0.09, 'sine', 0.1, 0.05);
    },
    foul() {
      tone(155, 0.26, 'sawtooth', 0.22, 0);
      tone(138, 0.3, 'sawtooth', 0.22, 0.09);
    },
    tick() {
      tone(760, 0.05, 'square', 0.08, 0);
    },
    timeUp() {
      tone(440, 0.14, 'sawtooth', 0.18, 0);
      tone(330, 0.16, 'sawtooth', 0.18, 0.12);
      tone(220, 0.34, 'sawtooth', 0.22, 0.25);
    },
    fanfare() {
      tone(523.25, 0.14, 'triangle', 0.18, 0);
      tone(659.25, 0.14, 'triangle', 0.18, 0.11);
      tone(783.99, 0.14, 'triangle', 0.2, 0.22);
      tone(1046.5, 0.36, 'triangle', 0.22, 0.34);
    },
  };
}

/* ==========================================================================
   LOCALIZED UI COPY (Plain natural British English & French, zero em dashes)
   ========================================================================== */

const COPY = {
  en: {
    subtitle: 'Fast-Talking 6-Category Team Board Race',
    teamSetup: 'Team Setup',
    teamsCount: 'Teams',
    trackLen: 'Track',
    turnTimer: 'Turn Timer',
    shuffleTeams: 'Shuffle Teams',
    startGame: 'Start Articulate!',
    joinTeamPrompt: 'Tap a team to switch sides before the race starts',
    waitingForHost: 'Waiting for the host to start the race',
    needTwoPlayers: 'At least 2 players are needed to play Articulate!',
    spaces: 'spaces',
    startTile: 'START',
    finishTile: 'FINISH',
    allPlayBadge: 'ALL-PLAY',
    upNext: 'Up Next',
    describer: 'Describer',
    guessers: 'Guessers',
    soloRoomGuessers: 'Everyone in the room guesses!',
    category: 'Category',
    rulesTitle: 'No Saying the Word!',
    rulesDetail: 'No "sounds like", no "rhymes with", no spelling or root words.',
    startTurn: 'Start Timer!',
    hostStartTurn: 'Start Timer (Host)',
    describingNow: 'Describing Live!',
    gotIt: 'GOT IT! (+1)',
    passCard: 'PASS',
    foulBtn: 'FOUL! (Said Word / Rhymed)',
    refereeBadge: 'REFEREE VIEW',
    refereeHint: 'Watch the card silently. Tap FOUL if the describer slips up!',
    guesserBadge: 'YOUR TURN TO GUESS!',
    guesserHint: 'Listen to your describer and shout out as many answers as you can!',
    turnComplete: 'Time’s Up!',
    cardsScored: 'Scored',
    passedCount: 'Passed',
    fouledCount: 'Fouled',
    movedSpaces: 'Moved',
    landedAllPlay: 'Landed on an ALL-PLAY space! Bonus card coming up!',
    reachedCrown: 'Reached the FINISH CROWN! Win one All-Play card to take the match!',
    launchAllPlay: 'Start All-Play Showdown',
    nextTeamTurn: 'Next Team’s Turn',
    allPlayTitle: 'ALL-PLAY SHOWDOWN!',
    allPlayWinTitle: 'CROWN MATCH-POINT ALL-PLAY!',
    allPlayExplain: 'Every team guesses at once! First team to shout the word wins the card.',
    allPlayWinExplain: 'If the leading team gets this card first, they win the game! Any other team steals +2 spaces.',
    startAllPlayCard: 'Reveal All-Play Card!',
    whoGotItFirst: 'Which team shouted it first?',
    newAllPlayCard: 'Pass / Draw New Card',
    allPlayShout: 'SHOUT IT OUT! Every team is guessing right now!',
    champions: 'Champions!',
    mvpDescriber: 'Top Describer',
    ptsDescribed: 'pts described',
    playAgain: 'New Match (Same Teams)',
    editTeams: 'Reassign Teams',
    backLobby: 'Back to Lobby',
    teamsBtn: 'Teams',
    mute: 'Mute',
    unmute: 'Sound',
    noCardsYet: 'Cards appear here once scored, passed, or fouled',
    correctTag: '+1',
    passTag: 'PASS',
    foulTag: 'FOUL',
    yourCard: 'Describe This Word',
    crownSpot: 'On the Crown',
  },
  fr: {
    subtitle: 'Course d’équipe rapide autour des 6 catégories',
    teamSetup: 'Équipes',
    teamsCount: 'Équipes',
    trackLen: 'Piste',
    turnTimer: 'Chrono',
    shuffleTeams: 'Mélanger',
    startGame: 'Lancer Articulate !',
    joinTeamPrompt: 'Touchez une équipe pour changer de camp avant le départ',
    waitingForHost: 'En attente du lancement sur l’écran principal',
    needTwoPlayers: 'Il faut au moins 2 joueurs pour lancer Articulate !',
    spaces: 'cases',
    startTile: 'DÉPART',
    finishTile: 'ARRIVÉE',
    allPlayBadge: 'TOUS JOUENT',
    upNext: 'À suivre',
    describer: 'Orateur',
    guessers: 'Devineurs',
    soloRoomGuessers: 'Toute la salle peut deviner !',
    category: 'Catégorie',
    rulesTitle: 'Interdit de dire le mot !',
    rulesDetail: 'Pas de rimes, pas d’épellation ni de mot de la même famille.',
    startTurn: 'Lancer le chrono !',
    hostStartTurn: 'Lancer (Hôte)',
    describingNow: 'Description en cours !',
    gotIt: 'TROUVÉ ! (+1)',
    passCard: 'PASSER',
    foulBtn: 'FAUTE ! (Mot dit / Rime)',
    refereeBadge: 'ARBITRE ADVERSE',
    refereeHint: 'Surveillez la carte en silence. Appuyez sur FAUTE en cas d’écart !',
    guesserBadge: 'À VOUS DE DEVINER !',
    guesserHint: 'Écoutez votre coéquipier et criez un maximum de réponses !',
    turnComplete: 'Temps écoulé !',
    cardsScored: 'Trouvés',
    passedCount: 'Passés',
    fouledCount: 'Fautes',
    movedSpaces: 'Avancée',
    landedAllPlay: 'Case TOUS JOUENT atteinte ! Une carte bonus arrive !',
    reachedCrown: 'COURONNE FINALE atteinte ! Gagnez un Tous Jouent pour l’emporter !',
    launchAllPlay: 'Lancer le duel Tous Jouent',
    nextTeamTurn: 'Équipe suivante',
    allPlayTitle: 'DUEL TOUS JOUENT !',
    allPlayWinTitle: 'BALLE DE MATCH : TOUS JOUENT !',
    allPlayExplain: 'Toutes les équipes devinent en même temps ! La première équipe qui trouve remporte la carte.',
    allPlayWinExplain: 'Si l’équipe en tête trouve en premier, elle gagne la partie ! Sinon l’autre équipe vole +2 cases.',
    startAllPlayCard: 'Révéler la carte !',
    whoGotItFirst: 'Quelle équipe a trouvé en premier ?',
    newAllPlayCard: 'Passer / Nouvelle carte',
    allPlayShout: 'CRIEZ LA RÉPONSE ! Toutes les équipes jouent en même temps !',
    champions: 'Champions !',
    mvpDescriber: 'Meilleur Orateur',
    ptsDescribed: 'pts fait deviner',
    playAgain: 'Rejouer (Mêmes équipes)',
    editTeams: 'Changer les équipes',
    backLobby: 'Retour au salon',
    teamsBtn: 'Équipes',
    mute: 'Muet',
    unmute: 'Son',
    noCardsYet: 'Les cartes jouées s’affichent ici après coup',
    correctTag: '+1',
    passTag: 'PASSÉ',
    foulTag: 'FAUTE',
    yourCard: 'Faites deviner ce mot',
    crownSpot: 'Sur la Couronne',
  },
};

/* ==========================================================================
    EMBEDDED BOARDROOM CLASSIC STYLES (Zero-Scroll 1512x780 & 390x844)
   ========================================================================== */

const ARTICULATE_CSS = `
.art-shell {
  width: 100%;
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 10px 16px 12px;
  gap: 10px;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.22) 1.25px, transparent 1.25px);
  background-size: 16px 16px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
}

.art-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 12px;
  background: #0d3129;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  flex-shrink: 0;
}

.art-hud-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.art-hud-title {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 1.05rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #f4ebd9;
}

.art-hud-scores {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.art-score-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 10px;
  border-radius: 4px;
  border: 2px solid #111312;
  font-weight: 800;
  font-size: 0.86rem;
  box-shadow: 2px 2px 0 #111312;
  transition: transform 0.15s ease;
}

.art-score-pill.is-active {
  outline: 2.5px solid #f4ebd9;
  transform: translateY(-1px);
}

.art-hud-actions {
  display: flex;
  align-items: center;
  gap: 7px;
}

.art-mini-btn {
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  padding: 4px 10px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 0.78rem;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 2px 2px 0 #111312;
}

.art-mini-btn:hover {
  background: #e59f3c;
}

/* Main 2-Column Host Grid */
.art-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.24fr 0.96fr;
  gap: 14px;
}

.art-panel {
  background: #0d3129;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 12px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.art-panel-cream {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 14px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

/* Snaking 6-Category Board Grid */
.art-cat-legend {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.art-cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 4px;
  border: 2px solid #111312;
  font-size: 0.74rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  box-shadow: 2px 2px 0 #111312;
}

.art-board-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-auto-rows: 1fr;
  gap: 6px;
}

.art-tile {
  position: relative;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 2.5px 2.5px 0 #111312;
  padding: 4px 6px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 0;
  overflow: hidden;
  user-select: none;
}

.art-tile.is-highlight {
  outline: 3px solid #f4ebd9;
  z-index: 2;
}

.art-tile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 3px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 0.74rem;
  line-height: 1;
}

.art-tile-cat {
  font-weight: 800;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.art-tile-star {
  display: inline-block;
  background: #111312;
  color: #e59f3c;
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 0.64rem;
  font-weight: 900;
  letter-spacing: 0.03em;
}

.art-pawns-row {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: auto;
}

.art-pawn {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 2px solid #111312;
  box-shadow: 1.5px 1.5px 0 #111312;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.66rem;
  font-weight: 900;
  flex-shrink: 0;
}

/* Team Setup & Right Column Controls */
.art-setup-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.art-seg-group {
  display: flex;
  align-items: center;
  gap: 4px;
  background: #14453a;
  padding: 4px 6px;
  border-radius: 4px;
  border: 2px solid #111312;
}

.art-seg-label {
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  color: #f4ebd9;
  margin-right: 3px;
}

.art-seg-btn {
  background: #f4ebd9;
  color: #111312;
  border: 1.5px solid #111312;
  border-radius: 3px;
  padding: 3px 8px;
  font-weight: 800;
  font-size: 0.75rem;
  cursor: pointer;
}

.art-seg-btn.is-on {
  background: #e59f3c;
  color: #111312;
}

.art-teams-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  overflow-y: auto;
  margin-bottom: 10px;
}

.art-team-box {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.art-team-head {
  padding: 6px 10px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 0.85rem;
  text-transform: uppercase;
  border-bottom: 2px solid #111312;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.art-team-members {
  padding: 8px 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.art-member-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  background: #ffffff;
  border: 1.5px solid #111312;
  border-radius: 4px;
  font-weight: 700;
  font-size: 0.8rem;
}

.art-primary-btn {
  background: #e59f3c;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 11px 16px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 0.98rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: transform 0.08s ease;
}

.art-primary-btn:hover:not(:disabled) {
  transform: translate(-1px, -1px);
  box-shadow: 5px 5px 0 #111312;
}

.art-primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.art-secondary-btn {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  padding: 9px 14px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: 0.86rem;
  text-transform: uppercase;
  cursor: pointer;
}

/* Turn Live & Feed Cards (Stage 1 Whisper Accent +/-0.6deg on variable cards) */
.art-timer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  background: #111312;
  color: #f4ebd9;
  border-radius: 4px;
  margin-bottom: 10px;
  flex-shrink: 0;
}

.art-clock-digits {
  font-family: 'Space Grotesk', monospace;
  font-size: 2.15rem;
  font-weight: 900;
  line-height: 1;
  color: #e59f3c;
}

.art-clock-digits.is-urgent {
  color: #d64545;
}

.art-events-feed {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 7px;
  padding: 4px 2px;
}

.art-played-card {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  background: #ffffff;
  color: #111312;
  border: 2px solid #111312;
  border-radius: 4px;
  box-shadow: 2.5px 2.5px 0 #111312;
  font-weight: 800;
  font-size: 0.88rem;
}

.art-played-card:nth-child(odd) {
  transform: rotate(-0.6deg);
}

.art-played-card:nth-child(even) {
  transform: rotate(0.6deg);
}

.art-played-tag {
  padding: 2px 6px;
  border-radius: 3px;
  border: 1.5px solid #111312;
  font-size: 0.7rem;
  font-weight: 900;
  text-transform: uppercase;
}

/* Mobile Phone Controller (390x844 zero-scroll fit) */
.art-phone {
  width: 100%;
  height: 100%;
  max-height: 100%;
  overflow-y: auto;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  padding: 10px 12px 14px;
  gap: 10px;
  background-color: #14453a;
  background-image: radial-gradient(rgba(0, 0, 0, 0.22) 1.25px, transparent 1.25px);
  background-size: 16px 16px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
}

.art-phone-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  background: #0d3129;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  flex-shrink: 0;
}

.art-word-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 5px 5px 0 #111312;
  padding: 18px 14px;
  text-align: center;
  transform: rotate(-0.5deg);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex: 1;
  min-height: 165px;
}

.art-word-main {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: clamp(1.65rem, 7.2vw, 2.35rem);
  line-height: 1.12;
  color: #111312;
  word-break: break-word;
}

.art-big-actions {
  display: grid;
  grid-template-columns: 1.35fr 0.85fr;
  gap: 10px;
  flex-shrink: 0;
}

.art-btn-gotit {
  background: #2ec4b6;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  min-height: 68px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.12rem;
  text-transform: uppercase;
  cursor: pointer;
}

.art-btn-pass {
  background: #e59f3c;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  min-height: 68px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.02rem;
  text-transform: uppercase;
  cursor: pointer;
}

.art-btn-foul {
  background: #d64545;
  color: #f4ebd9;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  min-height: 64px;
  width: 100%;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.02rem;
  text-transform: uppercase;
  cursor: pointer;
}

@media (max-width: 1024px) {
  .art-stage {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }
}
`;

/* ==========================================================================
   MAIN COMPONENT
   ========================================================================== */

export default function Articulate({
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

  const activePlayers = useMemo(
    () => (players || []).filter((p) => p && p.id && p.online !== false),
    [players]
  );

  const [gameState, setGameState] = useState(null);
  const [liveCard, setLiveCard] = useState(null);
  const [muted, setMuted] = useState(false);
  const [tapCooldown, setTapCooldown] = useState(false);

  const gameStateRef = useRef(null);
  const liveCardRef = useRef(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;
  const sfxRef = useRef(null);
  if (!sfxRef.current) sfxRef.current = createSoundEngine();

  const processedActionsRef = useRef(new Set());
  const awardedGameIdRef = useRef(null);
  const lastTickSecRef = useRef(null);

  const writeState = useCallback(
    (next) => {
      if (!cleanRoom) return;
      gameStateRef.current = next;
      setGameState(next);
      set(ref(db, `lobbies/${cleanRoom}/games/articulate/state`), next);
    },
    [cleanRoom]
  );

  const writeLiveCard = useCallback(
    (card) => {
      if (!cleanRoom) return;
      liveCardRef.current = card;
      setLiveCard(card);
      set(ref(db, `lobbies/${cleanRoom}/games/articulate/liveCard`), card);
    },
    [cleanRoom]
  );

  /* Build balanced teams helper */
  const buildBalancedTeams = useCallback(
    (count, roster) => {
      const numTeams = Math.max(2, Math.min(4, Number(count) || 2));
      const buckets = Array.from({ length: numTeams }, (_, i) => ({
        id: TEAM_PRESETS[i].id,
        members: [],
      }));
      const shuffled = [...roster];
      for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      shuffled.forEach((p, idx) => {
        buckets[idx % numTeams].members.push(p.id);
      });
      return buckets;
    },
    []
  );

  /* Subscribe to Firebase state & liveCard */
  useEffect(() => {
    if (!cleanRoom) return undefined;
    const stateRef = ref(db, `lobbies/${cleanRoom}/games/articulate/state`);
    const cardRef = ref(db, `lobbies/${cleanRoom}/games/articulate/liveCard`);

    const unsubState = onValue(stateRef, (snap) => {
      const val = snap.val();
      if (val) {
        gameStateRef.current = val;
        setGameState(val);
      } else if (isHost) {
        const initCount = 2;
        const initTarget = Number(settings?.targetSpaces) || 24;
        const initTimer = Number(settings?.turnSeconds) || 30;
        const fresh = {
          gameId: `art_${Date.now()}`,
          phase: 'TEAM_SETUP',
          teamCount: initCount,
          targetSpaces: initTarget,
          turnSeconds: initTimer,
          teams: buildBalancedTeams(initCount, activePlayers),
          positions: [0, 0],
          describerIndices: [0, 0],
          activeTeamIdx: 0,
          activeCategory: 'object',
          remainingSeconds: initTimer,
          turnEndAt: 0,
          turnEvents: [],
          turnScore: 0,
          turnPasses: 0,
          turnFouls: 0,
          pendingAllPlay: false,
          pendingAllPlayForWin: false,
          stats: {},
          winnerTeamIdx: -1,
          updatedAt: Date.now(),
        };
        writeState(fresh);
        writeLiveCard(null);
      }
    });

    const unsubCard = onValue(cardRef, (snap) => {
      const c = snap.val() || null;
      liveCardRef.current = c;
      setLiveCard(c);
    });

    return () => {
      unsubState();
      unsubCard();
    };
  }, [cleanRoom, isHost]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Sync late joiners into smallest team during TEAM_SETUP (or mid-game if unassigned) */
  useEffect(() => {
    if (!isHost || !gameStateRef.current) return;
    const gs = gameStateRef.current;
    const teams = (gs.teams || []).map((t) => ({
      ...t,
      members: Array.isArray(t.members) ? [...t.members] : [],
    }));
    if (teams.length === 0) return;

    const onlineIds = new Set(activePlayers.map((p) => p.id));
    let changed = false;

    if (gs.phase === 'TEAM_SETUP') {
      teams.forEach((t) => {
        const filtered = t.members.filter((id) => onlineIds.has(id));
        if (filtered.length !== t.members.length) {
          t.members = filtered;
          changed = true;
        }
      });
    }

    const assigned = new Set(teams.flatMap((t) => t.members));
    activePlayers.forEach((p) => {
      if (!assigned.has(p.id)) {
        let bestIdx = 0;
        for (let i = 1; i < teams.length; i += 1) {
          if (teams[i].members.length < teams[bestIdx].members.length) {
            bestIdx = i;
          }
        }
        teams[bestIdx].members.push(p.id);
        changed = true;
      }
    });

    if (changed) {
      writeState({ ...gs, teams, updatedAt: Date.now() });
    }
  }, [isHost, activePlayers, writeState]);

  /* Determine active Describer for activeTeamIdx */
  const getDescriberId = useCallback((gs, teamIdx) => {
    if (!gs || !Array.isArray(gs.teams)) return '';
    const team = gs.teams[teamIdx];
    const members = Array.isArray(team?.members) ? team.members : [];
    if (members.length === 0) return '';
    const ptr = Number(gs.describerIndices?.[teamIdx] || 0) % members.length;
    return members[ptr] || members[0] || '';
  }, []);

  /* Finish active 30s/45s describing turn */
  const finishTurn = useCallback(
    (gsSnapshot) => {
      const gs = gsSnapshot || gameStateRef.current;
      if (!gs || gs.phase !== 'DESCRIBING') return;

      if (!mutedRef.current) sfxRef.current?.timeUp();
      writeLiveCard(null);

      const tIdx = gs.activeTeamIdx || 0;
      const positions = [...(gs.positions || [])];
      const oldPos = Number(positions[tIdx] || 0);
      const gained = Number(gs.turnScore || 0);
      const target = Number(gs.targetSpaces) || 24;
      const newPos = Math.min(target, oldPos + gained);
      positions[tIdx] = newPos;

      const spaceMeta = getSpaceMeta(newPos, target);
      const triggeredCrown = newPos >= target && (gained > 0 || oldPos >= target);
      const triggeredAllPlay = !triggeredCrown && gained > 0 && spaceMeta.isAllPlay;

      writeState({
        ...gs,
        phase: 'TURN_SUMMARY',
        positions,
        remainingSeconds: 0,
        turnEndAt: 0,
        pendingAllPlay: Boolean(triggeredAllPlay || triggeredCrown),
        pendingAllPlayForWin: Boolean(triggeredCrown),
        updatedAt: Date.now(),
      });
    },
    [writeLiveCard, writeState]
  );

  /* Advance to next team's TURN_READY */
  const advanceToNextTeam = useCallback(
    (gsSnapshot) => {
      const gs = gsSnapshot || gameStateRef.current;
      if (!gs) return;
      const numTeams = (gs.teams || []).length || 2;
      const prevTeam = gs.activeTeamIdx || 0;
      const nextPtrs = [...(gs.describerIndices || Array(numTeams).fill(0))];
      nextPtrs[prevTeam] = (Number(nextPtrs[prevTeam]) || 0) + 1;

      let nextTeam = (prevTeam + 1) % numTeams;
      for (let step = 0; step < numTeams; step += 1) {
        const candidate = (prevTeam + 1 + step) % numTeams;
        const m = gs.teams?.[candidate]?.members || [];
        if (m.length > 0) {
          nextTeam = candidate;
          break;
        }
      }

      const pos = Number(gs.positions?.[nextTeam] || 0);
      const target = Number(gs.targetSpaces) || 24;
      const onCrown = pos >= target;
      const spaceMeta = getSpaceMeta(pos === 0 ? 1 : pos, target);
      const nextCategory = spaceMeta.category.id;

      writeLiveCard(null);
      if (onCrown) {
        writeState({
          ...gs,
          phase: 'ALL_PLAY_READY',
          activeTeamIdx: nextTeam,
          describerIndices: nextPtrs,
          activeCategory: 'random',
          pendingAllPlay: true,
          pendingAllPlayForWin: true,
          turnEvents: [],
          turnScore: 0,
          turnPasses: 0,
          turnFouls: 0,
          updatedAt: Date.now(),
        });
      } else {
        writeState({
          ...gs,
          phase: 'TURN_READY',
          activeTeamIdx: nextTeam,
          describerIndices: nextPtrs,
          activeCategory: nextCategory,
          remainingSeconds: Number(gs.turnSeconds) || 30,
          turnEndAt: 0,
          turnEvents: [],
          turnScore: 0,
          turnPasses: 0,
          turnFouls: 0,
          pendingAllPlay: false,
          pendingAllPlayForWin: false,
          updatedAt: Date.now(),
        });
      }
    },
    [writeLiveCard, writeState]
  );

  /* Declare Winning Team & Award Trophies once */
  const crownWinnerTeam = useCallback(
    (gs, winningIdx) => {
      if (!gs) return;
      if (!mutedRef.current) sfxRef.current?.fanfare();
      writeLiveCard(null);

      const nextState = {
        ...gs,
        phase: 'GAME_OVER',
        winnerTeamIdx: winningIdx,
        turnEndAt: 0,
        remainingSeconds: 0,
        updatedAt: Date.now(),
      };
      writeState(nextState);

      if (isHost && onAwardPoints && awardedGameIdRef.current !== gs.gameId) {
        awardedGameIdRef.current = gs.gameId;
        const winMembers = new Set(gs.teams?.[winningIdx]?.members || []);
        const entries = activePlayers.map((p) => {
          const isWin = winMembers.has(p.id);
          return {
            id: p.id,
            name: p.name,
            color: p.color,
            points: isWin ? 3 : 1,
            win: isWin,
          };
        });
        if (entries.length > 0) {
          onAwardPoints(entries);
        }
      }
    },
    [activePlayers, isHost, onAwardPoints, writeLiveCard, writeState]
  );

  /* Host 1s Countdown Loop during DESCRIBING */
  useEffect(() => {
    if (!isHost || gameState?.phase !== 'DESCRIBING') {
      lastTickSecRef.current = null;
      return undefined;
    }

    const iv = setInterval(() => {
      const cur = gameStateRef.current;
      if (!cur || cur.phase !== 'DESCRIBING' || !cur.turnEndAt) return;
      const secsLeft = Math.max(0, Math.ceil((cur.turnEndAt - Date.now()) / 1000));

      if (secsLeft <= 0) {
        finishTurn(cur);
        return;
      }

      if (secsLeft !== cur.remainingSeconds) {
        if (secsLeft <= 5 && secsLeft > 0 && lastTickSecRef.current !== secsLeft) {
          lastTickSecRef.current = secsLeft;
          if (!mutedRef.current) sfxRef.current?.tick();
        }
        const updated = { ...cur, remainingSeconds: secsLeft };
        gameStateRef.current = updated;
        setGameState(updated);
        set(
          ref(db, `lobbies/${cleanRoom}/games/articulate/state/remainingSeconds`),
          secsLeft
        );
      }
    }, 250);

    return () => clearInterval(iv);
  }, [isHost, gameState?.phase, cleanRoom, finishTurn]);

  /* Host Inbox Processor */
  const handleAction = useCallback(
    (action) => {
      const gs = gameStateRef.current;
      if (!gs || !action || !action.type) return;

      if (action.type === 'JOIN_TEAM' && gs.phase === 'TEAM_SETUP') {
        const tIdx = Number(action.teamIdx);
        const pid = action.playerId;
        if (!pid || Number.isNaN(tIdx) || !gs.teams?.[tIdx]) return;
        const teams = gs.teams.map((t, idx) => {
          const filtered = (t.members || []).filter((id) => id !== pid);
          if (idx === tIdx) filtered.push(pid);
          return { ...t, members: filtered };
        });
        writeState({ ...gs, teams, updatedAt: Date.now() });
        return;
      }

      if (action.type === 'START_TURN' && gs.phase === 'TURN_READY') {
        const descId = getDescriberId(gs, gs.activeTeamIdx || 0);
        if (action.playerId && action.playerId !== 'HOST' && action.playerId !== descId) {
          return;
        }
        const dur = Number(gs.turnSeconds) || 30;
        const firstCard = drawNextCardForCategory(gs.activeCategory || 'object');
        writeLiveCard(firstCard);
        writeState({
          ...gs,
          phase: 'DESCRIBING',
          remainingSeconds: dur,
          turnEndAt: Date.now() + dur * 1000,
          turnEvents: [],
          turnScore: 0,
          turnPasses: 0,
          turnFouls: 0,
          updatedAt: Date.now(),
        });
        return;
      }

      if (
        (action.type === 'CARD_CORRECT' ||
          action.type === 'CARD_PASS' ||
          action.type === 'CARD_FOUL') &&
        gs.phase === 'DESCRIBING'
      ) {
        const curCard = liveCardRef.current;
        if (!curCard) return;
        if (action.cardId && action.cardId !== curCard.cardId) return;

        const outcome =
          action.type === 'CARD_CORRECT'
            ? 'correct'
            : action.type === 'CARD_PASS'
            ? 'pass'
            : 'foul';

        if (!mutedRef.current) {
          if (outcome === 'correct') sfxRef.current?.correct();
          else if (outcome === 'pass') sfxRef.current?.pass();
          else sfxRef.current?.foul();
        }

        const events = Array.isArray(gs.turnEvents) ? [...gs.turnEvents] : [];
        events.unshift({
          cardId: curCard.cardId,
          category: curCard.category || gs.activeCategory || 'object',
          en: curCard.en,
          fr: curCard.fr,
          outcome,
          byName: action.byName || '',
        });

        const descId = getDescriberId(gs, gs.activeTeamIdx || 0);
        const nextStats = { ...(gs.stats || {}) };
        if (outcome === 'correct' && descId) {
          nextStats[descId] = (Number(nextStats[descId]) || 0) + 1;
        }

        const nextCard = drawNextCardForCategory(gs.activeCategory || 'object');
        writeLiveCard(nextCard);
        writeState({
          ...gs,
          turnEvents: events,
          turnScore: Number(gs.turnScore || 0) + (outcome === 'correct' ? 1 : 0),
          turnPasses: Number(gs.turnPasses || 0) + (outcome === 'pass' ? 1 : 0),
          turnFouls: Number(gs.turnFouls || 0) + (outcome === 'foul' ? 1 : 0),
          stats: nextStats,
          updatedAt: Date.now(),
        });
        return;
      }

      if (action.type === 'CARD_UNDO' && gs.phase === 'DESCRIBING') {
        const descId = getDescriberId(gs, gs.activeTeamIdx || 0);
        if (action.playerId && action.playerId !== 'HOST' && action.playerId !== descId) return;
        const events = Array.isArray(gs.turnEvents) ? [...gs.turnEvents] : [];
        if (events.length === 0) return;
        const last = events.shift();
        const nextStats = { ...(gs.stats || {}) };
        if (last.outcome === 'correct' && descId) {
          nextStats[descId] = Math.max(0, (Number(nextStats[descId]) || 0) - 1);
        }
        writeLiveCard({
          cardId: last.cardId || `undo_${Date.now().toString(36)}`,
          category: last.category || gs.activeCategory || 'object',
          en: last.en,
          fr: last.fr,
        });
        writeState({
          ...gs,
          turnEvents: events,
          turnScore: Math.max(0, Number(gs.turnScore || 0) - (last.outcome === 'correct' ? 1 : 0)),
          turnPasses: Math.max(0, Number(gs.turnPasses || 0) - (last.outcome === 'pass' ? 1 : 0)),
          turnFouls: Math.max(0, Number(gs.turnFouls || 0) - (last.outcome === 'foul' ? 1 : 0)),
          stats: nextStats,
          updatedAt: Date.now(),
        });
        return;
      }

      if (action.type === 'START_ALL_PLAY_CARD' && gs.phase === 'ALL_PLAY_READY') {
        const descId = getDescriberId(gs, gs.activeTeamIdx || 0);
        if (action.playerId && action.playerId !== 'HOST' && action.playerId !== descId) {
          return;
        }
        const card = drawNextCardForCategory(gs.activeCategory || 'random');
        writeLiveCard(card);
        writeState({
          ...gs,
          phase: 'ALL_PLAY_LIVE',
          updatedAt: Date.now(),
        });
        return;
      }

      if (action.type === 'ALL_PLAY_NEW_CARD' && gs.phase === 'ALL_PLAY_LIVE') {
        if (!mutedRef.current) sfxRef.current?.pass();
        const card = drawNextCardForCategory(gs.activeCategory || 'random');
        writeLiveCard(card);
        return;
      }

      if (action.type === 'ALL_PLAY_WINNER' && gs.phase === 'ALL_PLAY_LIVE') {
        const winIdx = Number(action.teamIdx);
        if (Number.isNaN(winIdx) || !gs.teams?.[winIdx]) return;
        const target = Number(gs.targetSpaces) || 24;

        if (gs.pendingAllPlayForWin && winIdx === gs.activeTeamIdx) {
          crownWinnerTeam(gs, winIdx);
          return;
        }

        if (!mutedRef.current) sfxRef.current?.correct();
        const positions = [...(gs.positions || [])];
        const bonus = gs.pendingAllPlayForWin ? 2 : 1;
        positions[winIdx] = Math.min(target, Number(positions[winIdx] || 0) + bonus);

        const updated = {
          ...gs,
          positions,
          pendingAllPlay: false,
          pendingAllPlayForWin: false,
        };
        advanceToNextTeam(updated);
      }
    },
    [advanceToNextTeam, crownWinnerTeam, getDescriberId, writeLiveCard, writeState]
  );

  useEffect(() => {
    if (!isHost || !cleanRoom) return undefined;
    const inboxRef = ref(db, `lobbies/${cleanRoom}/games/articulate/inbox`);
    const unsub = onValue(inboxRef, (snap) => {
      const val = snap.val();
      if (!val) return;
      Object.entries(val).forEach(([key, action]) => {
        if (processedActionsRef.current.has(key)) return;
        processedActionsRef.current.add(key);
        handleAction(action);
        remove(ref(db, `lobbies/${cleanRoom}/games/articulate/inbox/${key}`));
      });
    });
    return () => unsub();
  }, [isHost, cleanRoom, handleAction]);

  /* Phone -> Inbox sender with brief tap debounce */
  const sendAction = useCallback(
    (payload, debounceMs = 0) => {
      if (!cleanRoom) return;
      if (debounceMs > 0) {
        if (tapCooldown) return;
        setTapCooldown(true);
        setTimeout(() => setTapCooldown(false), debounceMs);
      }
      if (isHost) {
        handleAction(payload);
      } else {
        push(ref(db, `lobbies/${cleanRoom}/games/articulate/inbox`), {
          ...payload,
          ts: Date.now(),
        });
      }
    },
    [cleanRoom, handleAction, isHost, tapCooldown]
  );

  /* Host Team Setup Actions */
  const handleSetTeamCount = (count) => {
    if (!isHost || !gameState) return;
    const nextTeams = buildBalancedTeams(count, activePlayers);
    writeState({
      ...gameState,
      teamCount: count,
      teams: nextTeams,
      positions: Array(count).fill(0),
      describerIndices: Array(count).fill(0),
      updatedAt: Date.now(),
    });
  };

  const handleShuffleTeams = () => {
    if (!isHost || !gameState) return;
    const count = gameState.teamCount || 2;
    writeState({
      ...gameState,
      teams: buildBalancedTeams(count, activePlayers),
      updatedAt: Date.now(),
    });
  };

  const handleStartMatch = (keepTeams = true) => {
    if (!isHost || !gameState) return;
    const count = gameState.teamCount || 2;
    const teams = keepTeams
      ? (gameState.teams || []).map((t) => ({
          ...t,
          members: Array.isArray(t.members) ? t.members : [],
        }))
      : buildBalancedTeams(count, activePlayers);

    let firstTeam = 0;
    for (let i = 0; i < teams.length; i += 1) {
      if (teams[i].members.length > 0) {
        firstTeam = i;
        break;
      }
    }

    const firstMeta = getSpaceMeta(1, gameState.targetSpaces || 24);
    writeLiveCard(null);
    writeState({
      ...gameState,
      gameId: `art_${Date.now()}`,
      phase: 'TURN_READY',
      teams,
      positions: Array(teams.length).fill(0),
      describerIndices: Array(teams.length).fill(0),
      activeTeamIdx: firstTeam,
      activeCategory: firstMeta.category.id,
      remainingSeconds: Number(gameState.turnSeconds) || 30,
      turnEndAt: 0,
      turnEvents: [],
      turnScore: 0,
      turnPasses: 0,
      turnFouls: 0,
      pendingAllPlay: false,
      pendingAllPlayForWin: false,
      stats: {},
      winnerTeamIdx: -1,
      updatedAt: Date.now(),
    });
  };

  const handleReturnToTeamSetup = () => {
    if (!isHost || !gameState) return;
    writeLiveCard(null);
    writeState({
      ...gameState,
      phase: 'TEAM_SETUP',
      turnEndAt: 0,
      remainingSeconds: Number(gameState.turnSeconds) || 30,
      updatedAt: Date.now(),
    });
  };

  /* Derived Helpers */
  const playerMap = useMemo(() => {
    const m = {};
    (players || []).forEach((p) => {
      if (p?.id) m[p.id] = p;
    });
    return m;
  }, [players]);

  const gs = gameState;
  const teams = gs?.teams || [];
  const targetSpaces = Number(gs?.targetSpaces) || 24;
  const activeTeamIdx = Number(gs?.activeTeamIdx) || 0;
  const activePreset = TEAM_PRESETS[activeTeamIdx] || TEAM_PRESETS[0];
  const activeDescriberId = gs ? getDescriberId(gs, activeTeamIdx) : '';
  const activeDescriber = playerMap[activeDescriberId];
  const activeCatMeta = CATEGORY_MAP[gs?.activeCategory] || CATEGORIES[0];

  const myTeamIdx = useMemo(() => {
    if (!myId) return -1;
    return teams.findIndex((t) => Array.isArray(t.members) && t.members.includes(myId));
  }, [myId, teams]);

  /* Build Snaking Board Track Tiles (0 .. targetSpaces) */
  const snakingTiles = useMemo(() => {
    const totalTiles = targetSpaces + 1; // 0..targetSpaces
    const cols = 6;
    const rows = Math.ceil(totalTiles / cols);
    const ordered = [];
    for (let r = 0; r < rows; r += 1) {
      const rowItems = [];
      for (let c = 0; c < cols; c += 1) {
        const idx = r * cols + c;
        if (idx <= targetSpaces) {
          rowItems.push(getSpaceMeta(idx, targetSpaces));
        } else {
          rowItems.push(null);
        }
      }
      if (r % 2 === 1) rowItems.reverse();
      ordered.push(...rowItems);
    }
    return ordered;
  }, [targetSpaces]);

  /* Compute MVP Describer on GAME_OVER */
  const mvpEntry = useMemo(() => {
    const st = gs?.stats || {};
    let bestId = '';
    let bestPts = 0;
    Object.entries(st).forEach(([pid, pts]) => {
      if (Number(pts) > bestPts) {
        bestPts = Number(pts);
        bestId = pid;
      }
    });
    return bestId ? { player: playerMap[bestId], pts: bestPts } : null;
  }, [gs?.stats, playerMap]);

  if (!gs) {
    return (
      <>
        <style>{ARTICULATE_CSS}</style>
        <div className="art-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div className="art-hud-title">Articulate!</div>
        </div>
      </>
    );
  }

  /* ========================================================================
     HOST VIEW (THE BIG SCREEN - 1512x780 ZERO-SCROLL)
     ======================================================================== */
  if (isHost) {
    const activeTeamMembers = (teams[activeTeamIdx]?.members || [])
      .filter((id) => id !== activeDescriberId)
      .map((id) => playerMap[id]?.name)
      .filter(Boolean);

    const activePos = Number(gs.positions?.[activeTeamIdx] || 0);
    const winPreset =
      gs.winnerTeamIdx >= 0 ? TEAM_PRESETS[gs.winnerTeamIdx] || TEAM_PRESETS[0] : activePreset;

    return (
      <>
        <style>{ARTICULATE_CSS}</style>
        <div className="art-shell">
          {/* Compact Single-Row HUD */}
          <div className="art-hud">
            <div className="art-hud-brand">
              <span className="art-hud-title">ARTICULATE!</span>
              <span style={{ fontSize: '0.8rem', opacity: 0.85, fontWeight: 600 }}>
                {targetSpaces} {L.spaces}
              </span>
            </div>

            <div className="art-hud-scores">
              {teams.map((t, idx) => {
                const preset = TEAM_PRESETS[idx] || TEAM_PRESETS[0];
                const pos = Number(gs.positions?.[idx] || 0);
                const isAct = gs.phase !== 'TEAM_SETUP' && idx === activeTeamIdx;
                return (
                  <div
                    key={t.id || idx}
                    className={`art-score-pill ${isAct ? 'is-active' : ''}`}
                    style={{ background: preset.color, color: preset.text }}
                  >
                    <span>{lang === 'fr' ? preset.shortFr : preset.shortEn}</span>
                    <span
                      style={{
                        background: '#111312',
                        color: '#f4ebd9',
                        padding: '1px 6px',
                        borderRadius: 3,
                        fontSize: '0.78rem',
                      }}
                    >
                      {pos}/{targetSpaces}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="art-hud-actions">
              {gs.phase !== 'TEAM_SETUP' && (
                <button
                  type="button"
                  className="art-mini-btn"
                  onClick={handleReturnToTeamSetup}
                >
                  {L.teamsBtn}
                </button>
              )}
            </div>
          </div>

          {/* 2-Column Stage: Left = 6-Category Track, Right = Active Phase Panel */}
          <div className="art-stage">
            {/* LEFT: Snaking 6-Category Board */}
            <div className="art-panel">
              <div className="art-cat-legend">
                {CATEGORIES.map((c) => (
                  <span
                    key={c.id}
                    className="art-cat-chip"
                    style={{ background: c.color, color: c.textOnColor }}
                  >
                    {lang === 'fr' ? c.fr : c.en}
                  </span>
                ))}
                <span
                  className="art-cat-chip"
                  style={{ background: '#111312', color: '#e59f3c' }}
                >
                  ★ {L.allPlayBadge}
                </span>
              </div>

              <div className="art-board-grid">
                {snakingTiles.map((tile, gridIdx) => {
                  if (!tile) {
                    return <div key={`empty_${gridIdx}`} style={{ visibility: 'hidden' }} />;
                  }
                  const pawnsHere = teams
                    .map((t, tIdx) => ({
                      tIdx,
                      preset: TEAM_PRESETS[tIdx] || TEAM_PRESETS[0],
                      pos: Number(gs.positions?.[tIdx] || 0),
                    }))
                    .filter((item) => item.pos === tile.index);

                  const isTargetHighlight =
                    gs.phase !== 'TEAM_SETUP' && tile.index === activePos;

                  const bg = tile.isStart
                    ? '#f4ebd9'
                    : tile.isFinish
                    ? '#e59f3c'
                    : tile.category.color;
                  const fg = tile.isStart
                    ? '#111312'
                    : tile.isFinish
                    ? '#111312'
                    : tile.category.textOnColor;

                  return (
                    <div
                      key={`tile_${tile.index}`}
                      className={`art-tile ${isTargetHighlight ? 'is-highlight' : ''}`}
                      style={{ background: bg, color: fg }}
                    >
                      <div className="art-tile-top">
                        <span>{tile.index === 0 ? '0' : tile.index}</span>
                        {tile.isFinish ? (
                          <span className="art-tile-star">♛ {L.finishTile}</span>
                        ) : tile.isAllPlay ? (
                          <span className="art-tile-star">★</span>
                        ) : null}
                      </div>

                      <div className="art-tile-cat">
                        {tile.isStart
                          ? L.startTile
                          : tile.isFinish
                          ? L.allPlayBadge
                          : lang === 'fr'
                          ? tile.category.fr
                          : tile.category.en}
                      </div>

                      <div className="art-pawns-row">
                        {pawnsHere.map((pw) => (
                          <span
                            key={pw.tIdx}
                            className="art-pawn"
                            style={{ background: pw.preset.color, color: pw.preset.text }}
                            title={lang === 'fr' ? pw.preset.fr : pw.preset.en}
                          >
                            {(lang === 'fr' ? pw.preset.shortFr : pw.preset.shortEn).slice(0, 1)}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: Phase Spotlight Panel */}
            <div className="art-panel-cream">
              {gs.phase === 'TEAM_SETUP' && (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.22rem',
                          textTransform: 'uppercase',
                        }}
                      >
                        {L.teamSetup}
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, opacity: 0.78 }}>
                        {L.subtitle}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="art-secondary-btn"
                      onClick={handleShuffleTeams}
                    >
                      {L.shuffleTeams}
                    </button>
                  </div>

                  <div className="art-setup-controls">
                    <div className="art-seg-group">
                      <span className="art-seg-label">{L.teamsCount}</span>
                      {[2, 3, 4].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`art-seg-btn ${(gs.teamCount || 2) === n ? 'is-on' : ''}`}
                          onClick={() => handleSetTeamCount(n)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>

                    <div className="art-seg-group" style={{ opacity: 0.9 }}>
                      <span className="art-seg-label" style={{ marginRight: 0 }}>
                        {targetSpaces} {L.spaces} · {gs.turnSeconds || 30}s
                      </span>
                    </div>
                  </div>

                  <div className="art-teams-grid">
                    {teams.map((t, idx) => {
                      const preset = TEAM_PRESETS[idx] || TEAM_PRESETS[0];
                      const mList = (t.members || []).map((id) => playerMap[id]).filter(Boolean);
                      return (
                        <div key={t.id || idx} className="art-team-box">
                          <div
                            className="art-team-head"
                            style={{ background: preset.color, color: preset.text }}
                          >
                            <span>{lang === 'fr' ? preset.fr : preset.en}</span>
                            <span>{mList.length}</span>
                          </div>
                          <div className="art-team-members">
                            {mList.map((p) => (
                              <span key={p.id} className="art-member-tag">
                                <span
                                  style={{
                                    width: 9,
                                    height: 9,
                                    borderRadius: '50%',
                                    background: p.color || preset.color,
                                    border: '1px solid #111312',
                                  }}
                                />
                                {p.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {activePlayers.length < 2 && (
                    <div
                      style={{
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        color: '#d64545',
                        marginBottom: 8,
                      }}
                    >
                      {L.needTwoPlayers}
                    </div>
                  )}

                  <button
                    type="button"
                    className="art-primary-btn"
                    disabled={activePlayers.length < 2}
                    onClick={() => handleStartMatch(true)}
                  >
                    {L.startGame}
                  </button>
                </>
              )}

              {gs.phase === 'TURN_READY' && (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'inline-block',
                        padding: '5px 12px',
                        borderRadius: 4,
                        border: '2px solid #111312',
                        background: activePreset.color,
                        color: activePreset.text,
                        fontWeight: 900,
                        fontSize: '0.88rem',
                        textTransform: 'uppercase',
                        boxShadow: '2px 2px 0 #111312',
                        marginBottom: 10,
                      }}
                    >
                      {L.upNext}: {lang === 'fr' ? activePreset.fr : activePreset.en}
                    </div>

                    <div
                      style={{
                        padding: '14px',
                        background: '#ffffff',
                        border: '2.5px solid #111312',
                        borderRadius: 4,
                        boxShadow: '3px 3px 0 #111312',
                        marginBottom: 12,
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          opacity: 0.7,
                        }}
                      >
                        {L.describer}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.55rem',
                          marginBottom: 8,
                        }}
                      >
                        {activeDescriber?.name || 'Player'}
                      </div>

                      <div
                        style={{
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          opacity: 0.7,
                        }}
                      >
                        {L.guessers}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        {activeTeamMembers.length > 0
                          ? activeTeamMembers.join(', ')
                          : L.soloRoomGuessers}
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '12px 14px',
                        background: activeCatMeta.color,
                        color: activeCatMeta.textOnColor,
                        border: '2.5px solid #111312',
                        borderRadius: 4,
                        boxShadow: '3px 3px 0 #111312',
                        marginBottom: 10,
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                        }}
                      >
                        {L.category}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.45rem',
                          textTransform: 'uppercase',
                        }}
                      >
                        {lang === 'fr' ? activeCatMeta.fr : activeCatMeta.en}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 600, opacity: 0.92 }}>
                        {lang === 'fr' ? activeCatMeta.hintFr : activeCatMeta.hintEn}
                      </div>
                    </div>

                    <div style={{ fontSize: '0.83rem', fontWeight: 700 }}>
                      <strong>{L.rulesTitle}</strong> {L.rulesDetail}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="art-primary-btn"
                    onClick={() => sendAction({ type: 'START_TURN', playerId: 'HOST' })}
                  >
                    {L.hostStartTurn} ({gs.turnSeconds || 30}s)
                  </button>
                </div>
              )}

              {gs.phase === 'DESCRIBING' && (
                <>
                  <div className="art-timer-bar">
                    <div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          color: '#2ec4b6',
                        }}
                      >
                        {activeDescriber?.name} ·{' '}
                        {lang === 'fr' ? activeCatMeta.fr : activeCatMeta.en}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.2rem',
                        }}
                      >
                        +{gs.turnScore || 0} {L.spaces}
                      </div>
                    </div>

                    <div
                      className={`art-clock-digits ${
                        (gs.remainingSeconds || 0) <= 5 ? 'is-urgent' : ''
                      }`}
                    >
                      {gs.remainingSeconds ?? 0}s
                    </div>
                  </div>

                  <div className="art-events-feed">
                    {(!gs.turnEvents || gs.turnEvents.length === 0) && (
                      <div
                        style={{
                          width: '100%',
                          padding: '26px 14px',
                          textAlign: 'center',
                          fontWeight: 700,
                          opacity: 0.65,
                        }}
                      >
                        {L.noCardsYet}
                      </div>
                    )}
                    {(gs.turnEvents || []).map((ev, idx) => {
                      const tagBg =
                        ev.outcome === 'correct'
                          ? '#2ec4b6'
                          : ev.outcome === 'pass'
                          ? '#e59f3c'
                          : '#d64545';
                      const tagFg = ev.outcome === 'foul' ? '#f4ebd9' : '#111312';
                      const tagLabel =
                        ev.outcome === 'correct'
                          ? L.correctTag
                          : ev.outcome === 'pass'
                          ? L.passTag
                          : L.foulTag;
                      return (
                        <div key={idx} className="art-played-card">
                          <span>{lang === 'fr' ? ev.fr : ev.en}</span>
                          <span
                            className="art-played-tag"
                            style={{ background: tagBg, color: tagFg }}
                          >
                            {tagLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {gs.phase === 'TURN_SUMMARY' && (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                    minHeight: 0,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontWeight: 900,
                        fontSize: '1.45rem',
                        textTransform: 'uppercase',
                        marginBottom: 8,
                      }}
                    >
                      {L.turnComplete} (+{gs.turnScore || 0})
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 8,
                        marginBottom: 10,
                      }}
                    >
                      <div
                        style={{
                          background: '#2ec4b6',
                          border: '2px solid #111312',
                          borderRadius: 4,
                          padding: '8px',
                          textAlign: 'center',
                          fontWeight: 900,
                        }}
                      >
                        <div style={{ fontSize: '1.35rem' }}>{gs.turnScore || 0}</div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
                          {L.cardsScored}
                        </div>
                      </div>
                      <div
                        style={{
                          background: '#e59f3c',
                          border: '2px solid #111312',
                          borderRadius: 4,
                          padding: '8px',
                          textAlign: 'center',
                          fontWeight: 900,
                        }}
                      >
                        <div style={{ fontSize: '1.35rem' }}>{gs.turnPasses || 0}</div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
                          {L.passedCount}
                        </div>
                      </div>
                      <div
                        style={{
                          background: '#d64545',
                          color: '#f4ebd9',
                          border: '2px solid #111312',
                          borderRadius: 4,
                          padding: '8px',
                          textAlign: 'center',
                          fontWeight: 900,
                        }}
                      >
                        <div style={{ fontSize: '1.35rem' }}>{gs.turnFouls || 0}</div>
                        <div style={{ fontSize: '0.72rem', textTransform: 'uppercase' }}>
                          {L.fouledCount}
                        </div>
                      </div>
                    </div>

                    {gs.pendingAllPlay && (
                      <div
                        style={{
                          background: '#111312',
                          color: '#e59f3c',
                          padding: '10px 12px',
                          borderRadius: 4,
                          fontWeight: 800,
                          fontSize: '0.88rem',
                          marginBottom: 8,
                        }}
                      >
                        ★ {gs.pendingAllPlayForWin ? L.reachedCrown : L.landedAllPlay}
                      </div>
                    )}
                  </div>

                  <div className="art-events-feed">
                    {(gs.turnEvents || []).map((ev, idx) => (
                      <div key={idx} className="art-played-card">
                        <span>{lang === 'fr' ? ev.fr : ev.en}</span>
                      </div>
                    ))}
                  </div>

                  {gs.pendingAllPlay ? (
                    <button
                      type="button"
                      className="art-primary-btn"
                      onClick={() =>
                        writeState({
                          ...gs,
                          phase: 'ALL_PLAY_READY',
                          activeCategory: gs.pendingAllPlayForWin
                            ? 'random'
                            : gs.activeCategory,
                          updatedAt: Date.now(),
                        })
                      }
                    >
                      ★ {L.launchAllPlay}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="art-primary-btn"
                      onClick={() => advanceToNextTeam(gs)}
                    >
                      {L.nextTeamTurn}
                    </button>
                  )}
                </div>
              )}

              {(gs.phase === 'ALL_PLAY_READY' || gs.phase === 'ALL_PLAY_LIVE') && (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        background: '#111312',
                        color: '#e59f3c',
                        padding: '10px 14px',
                        borderRadius: 4,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontWeight: 900,
                        fontSize: '1.25rem',
                        textTransform: 'uppercase',
                        marginBottom: 12,
                      }}
                    >
                      ★ {gs.pendingAllPlayForWin ? L.allPlayWinTitle : L.allPlayTitle}
                    </div>

                    <p style={{ fontWeight: 700, fontSize: '0.94rem', margin: '0 0 12px' }}>
                      {gs.pendingAllPlayForWin ? L.allPlayWinExplain : L.allPlayExplain}
                    </p>

                    <div
                      style={{
                        padding: '12px 14px',
                        background: '#ffffff',
                        border: '2.5px solid #111312',
                        borderRadius: 4,
                        boxShadow: '3px 3px 0 #111312',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          opacity: 0.7,
                        }}
                      >
                        {L.describer}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.45rem',
                        }}
                      >
                        {activeDescriber?.name || 'Player'}
                      </div>
                    </div>
                  </div>

                  {gs.phase === 'ALL_PLAY_READY' ? (
                    <button
                      type="button"
                      className="art-primary-btn"
                      onClick={() =>
                        sendAction({ type: 'START_ALL_PLAY_CARD', playerId: 'HOST' })
                      }
                    >
                      {L.startAllPlayCard}
                    </button>
                  ) : (
                    <div>
                      <div
                        style={{
                          fontWeight: 900,
                          fontSize: '0.86rem',
                          textTransform: 'uppercase',
                          marginBottom: 8,
                        }}
                      >
                        {L.whoGotItFirst}
                      </div>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, 1fr)',
                          gap: 8,
                        }}
                      >
                        {teams.map((t, idx) => {
                          const preset = TEAM_PRESETS[idx] || TEAM_PRESETS[0];
                          return (
                            <button
                              key={t.id || idx}
                              type="button"
                              className="art-primary-btn"
                              style={{ background: preset.color, color: preset.text }}
                              onClick={() =>
                                sendAction({ type: 'ALL_PLAY_WINNER', teamIdx: idx })
                              }
                            >
                              {lang === 'fr' ? preset.fr : preset.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {gs.phase === 'GAME_OVER' && (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        padding: '16px',
                        background: winPreset.color,
                        color: winPreset.text,
                        border: '3px solid #111312',
                        borderRadius: 4,
                        boxShadow: '4px 4px 0 #111312',
                        textAlign: 'center',
                        marginBottom: 14,
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 900,
                          textTransform: 'uppercase',
                        }}
                      >
                        ♛ {L.champions}
                      </div>
                      <div
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontWeight: 900,
                          fontSize: '1.9rem',
                          textTransform: 'uppercase',
                        }}
                      >
                        {lang === 'fr' ? winPreset.fr : winPreset.en}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: 4 }}>
                        {(teams[gs.winnerTeamIdx]?.members || [])
                          .map((id) => playerMap[id]?.name)
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>

                    {mvpEntry?.player && (
                      <div
                        style={{
                          padding: '12px 14px',
                          background: '#ffffff',
                          border: '2.5px solid #111312',
                          borderRadius: 4,
                          boxShadow: '3px 3px 0 #111312',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              opacity: 0.7,
                            }}
                          >
                            {L.mvpDescriber}
                          </div>
                          <div style={{ fontWeight: 900, fontSize: '1.15rem' }}>
                            {mvpEntry.player.name}
                          </div>
                        </div>
                        <div
                          style={{
                            background: '#e59f3c',
                            border: '2px solid #111312',
                            borderRadius: 4,
                            padding: '4px 10px',
                            fontWeight: 900,
                          }}
                        >
                          {mvpEntry.pts} {L.ptsDescribed}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button
                      type="button"
                      className="art-primary-btn"
                      style={{ flex: 1 }}
                      onClick={() => handleStartMatch(true)}
                    >
                      {L.playAgain}
                    </button>
                    <button
                      type="button"
                      className="art-secondary-btn"
                      onClick={handleReturnToTeamSetup}
                    >
                      {L.editTeams}
                    </button>
                    {onReturnToLobby && (
                      <button
                        type="button"
                        className="art-secondary-btn"
                        onClick={onReturnToLobby}
                      >
                        {L.backLobby}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  /* ========================================================================
     PHONE CONTROLLER VIEW (390x844 ZERO-SPOILER)
     ======================================================================== */
  const myPreset = myTeamIdx >= 0 ? TEAM_PRESETS[myTeamIdx] : null;
  const amIDescriber = myId && myId === activeDescriberId;
  const amIOnActiveTeam = myTeamIdx !== -1 && myTeamIdx === activeTeamIdx;
  const amIReferee = myTeamIdx !== -1 && myTeamIdx !== activeTeamIdx;

  return (
    <>
      <style>{ARTICULATE_CSS}</style>
      <div className="art-phone">
        {/* Compact Phone Status Strip */}
        <div className="art-phone-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 900,
                fontSize: '0.95rem',
              }}
            >
              ARTICULATE!
            </span>
            {myPreset && (
              <span
                style={{
                  background: myPreset.color,
                  color: myPreset.text,
                  border: '1.5px solid #111312',
                  borderRadius: 4,
                  padding: '2px 8px',
                  fontWeight: 800,
                  fontSize: '0.75rem',
                }}
              >
                {lang === 'fr' ? myPreset.shortFr : myPreset.shortEn}{' '}
                {Number(gs.positions?.[myTeamIdx] || 0)}/{targetSpaces}
              </span>
            )}
          </div>

          {gs.phase === 'DESCRIBING' && (
            <span
              style={{
                fontFamily: "'Space Grotesk', monospace",
                fontWeight: 900,
                fontSize: '1.15rem',
                color: (gs.remainingSeconds || 0) <= 5 ? '#d64545' : '#e59f3c',
              }}
            >
              {gs.remainingSeconds ?? 0}s
            </span>
          )}
        </div>

        {/* PHONE: TEAM_SETUP */}
        {gs.phase === 'TEAM_SETUP' && (
          <div
            className="art-panel-cream"
            style={{ flex: 1, justifyContent: 'space-between', gap: 12 }}
          >
            <div>
              <div
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontWeight: 900,
                  fontSize: '1.15rem',
                  textTransform: 'uppercase',
                  marginBottom: 4,
                }}
              >
                {L.teamSetup}
              </div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 12 }}>
                {L.joinTeamPrompt}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {teams.map((t, idx) => {
                  const preset = TEAM_PRESETS[idx] || TEAM_PRESETS[0];
                  const isMine = idx === myTeamIdx;
                  const names = (t.members || [])
                    .map((id) => playerMap[id]?.name)
                    .filter(Boolean);
                  return (
                    <button
                      key={t.id || idx}
                      type="button"
                      onClick={() =>
                        sendAction({ type: 'JOIN_TEAM', teamIdx: idx, playerId: myId }, 200)
                      }
                      style={{
                        textAlign: 'left',
                        padding: '11px 12px',
                        borderRadius: 4,
                        border: isMine ? '3px solid #111312' : '2px solid #111312',
                        background: preset.color,
                        color: preset.text,
                        boxShadow: isMine ? '4px 4px 0 #111312' : '2px 2px 0 #111312',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontWeight: 900,
                          fontSize: '0.96rem',
                          textTransform: 'uppercase',
                        }}
                      >
                        <span>{lang === 'fr' ? preset.fr : preset.en}</span>
                        <span>{isMine ? '✓' : `${names.length}`}</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, marginTop: 3 }}>
                        {names.join(', ') || '...'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                textAlign: 'center',
                fontSize: '0.85rem',
                fontWeight: 700,
                opacity: 0.78,
              }}
            >
              {L.waitingForHost}
            </div>
          </div>
        )}

        {/* PHONE: TURN_READY */}
        {gs.phase === 'TURN_READY' && (
          <div
            className="art-panel-cream"
            style={{ flex: 1, justifyContent: 'space-between', gap: 12 }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '4px 10px',
                  borderRadius: 4,
                  border: '2px solid #111312',
                  background: activeCatMeta.color,
                  color: activeCatMeta.textOnColor,
                  fontWeight: 900,
                  fontSize: '0.85rem',
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                {L.category}: {lang === 'fr' ? activeCatMeta.fr : activeCatMeta.en}
              </div>

              {amIDescriber ? (
                <>
                  <div
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 900,
                      fontSize: '1.4rem',
                      marginBottom: 8,
                    }}
                  >
                    {L.describer}: {me?.name}
                  </div>
                  <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>
                    <strong>{L.rulesTitle}</strong> {L.rulesDetail}
                  </p>
                </>
              ) : (
                <>
                  <div
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontWeight: 900,
                      fontSize: '1.25rem',
                      marginBottom: 6,
                    }}
                  >
                    {activeDescriber?.name} ({lang === 'fr' ? activePreset.shortFr : activePreset.shortEn})
                  </div>
                  <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>
                    {amIOnActiveTeam ? L.guesserHint : L.refereeHint}
                  </p>
                </>
              )}
            </div>

            {amIDescriber && (
              <button
                type="button"
                className="art-primary-btn"
                onClick={() => sendAction({ type: 'START_TURN', playerId: myId }, 400)}
              >
                {L.startTurn} ({gs.turnSeconds || 30}s)
              </button>
            )}
          </div>
        )}

        {/* PHONE: DESCRIBING */}
        {gs.phase === 'DESCRIBING' && (
          <>
            {amIDescriber ? (
              <>
                <div className="art-word-card">
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 4,
                      border: '2px solid #111312',
                      background: activeCatMeta.color,
                      color: activeCatMeta.textOnColor,
                      fontWeight: 900,
                      fontSize: '0.78rem',
                      textTransform: 'uppercase',
                    }}
                  >
                    {lang === 'fr' ? activeCatMeta.fr : activeCatMeta.en} · +{gs.turnScore || 0}
                  </span>
                  <div className="art-word-main">
                    {liveCard ? (lang === 'fr' ? liveCard.fr : liveCard.en) : '...'}
                  </div>
                </div>

                <div className="art-big-actions">
                  <button
                    type="button"
                    className="art-btn-gotit"
                    disabled={!liveCard || tapCooldown}
                    onClick={() => {
                      hapticSuccess();
                      sendAction(
                        {
                          type: 'CARD_CORRECT',
                          cardId: liveCard?.cardId,
                          playerId: myId,
                        },
                        260
                      );
                    }}
                  >
                    {L.gotIt}
                  </button>
                  <button
                    type="button"
                    className="art-btn-pass"
                    disabled={!liveCard || tapCooldown}
                    onClick={() =>
                      sendAction(
                        {
                          type: 'CARD_PASS',
                          cardId: liveCard?.cardId,
                          playerId: myId,
                        },
                        260
                      )
                    }
                  >
                    {L.passCard}
                  </button>
                </div>

                {Array.isArray(gs.turnEvents) && gs.turnEvents.length > 0 && (
                  <button
                    type="button"
                    className="art-secondary-btn"
                    style={{ width: '100%' }}
                    disabled={tapCooldown}
                    onClick={() => sendAction({ type: 'CARD_UNDO', playerId: myId }, 260)}
                  >
                    {lang === 'fr' ? 'Annuler la dernière carte' : 'Undo Last Card'}
                  </button>
                )}
              </>
            ) : amIReferee && (teams[activeTeamIdx]?.members?.length || 0) >= 2 ? (
              <>
                <div className="art-word-card">
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 4,
                      border: '2px solid #111312',
                      background: '#111312',
                      color: '#e59f3c',
                      fontWeight: 900,
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                    }}
                  >
                    {L.refereeBadge}
                  </span>
                  <div className="art-word-main">
                    {liveCard ? (lang === 'fr' ? liveCard.fr : liveCard.en) : '...'}
                  </div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, opacity: 0.78 }}>
                    {L.refereeHint}
                  </div>
                </div>

                <button
                  type="button"
                  className="art-btn-foul"
                  disabled={!liveCard || tapCooldown}
                  onClick={() => {
                    hapticError();
                    sendAction(
                      {
                        type: 'CARD_FOUL',
                        cardId: liveCard?.cardId,
                        byName: me?.name || '',
                      },
                      350
                    );
                  }}
                >
                  {L.foulBtn}
                </button>
              </>
            ) : (
              <div
                className="art-panel-cream"
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 12,
                }}
              >
                <span
                  style={{
                    padding: '5px 12px',
                    borderRadius: 4,
                    border: '2px solid #111312',
                    background: activeCatMeta.color,
                    color: activeCatMeta.textOnColor,
                    fontWeight: 900,
                    textTransform: 'uppercase',
                  }}
                >
                  {lang === 'fr' ? activeCatMeta.fr : activeCatMeta.en}
                </span>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 900,
                    fontSize: '1.5rem',
                  }}
                >
                  {L.guesserBadge}
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{L.guesserHint}</div>
                <div
                  style={{
                    marginTop: 6,
                    padding: '8px 16px',
                    background: '#2ec4b6',
                    border: '2px solid #111312',
                    borderRadius: 4,
                    fontWeight: 900,
                    fontSize: '1.2rem',
                  }}
                >
                  +{gs.turnScore || 0}
                </div>
              </div>
            )}
          </>
        )}

        {/* PHONE: ALL_PLAY_READY & ALL_PLAY_LIVE */}
        {(gs.phase === 'ALL_PLAY_READY' || gs.phase === 'ALL_PLAY_LIVE') && (
          <>
            {amIDescriber ? (
              gs.phase === 'ALL_PLAY_READY' ? (
                <div
                  className="art-panel-cream"
                  style={{ flex: 1, justifyContent: 'space-between', gap: 12 }}
                >
                  <div>
                    <div
                      style={{
                        background: '#111312',
                        color: '#e59f3c',
                        padding: '8px 12px',
                        borderRadius: 4,
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        marginBottom: 10,
                      }}
                    >
                      ★ {gs.pendingAllPlayForWin ? L.allPlayWinTitle : L.allPlayTitle}
                    </div>
                    <p style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      {gs.pendingAllPlayForWin ? L.allPlayWinExplain : L.allPlayExplain}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="art-primary-btn"
                    onClick={() =>
                      sendAction({ type: 'START_ALL_PLAY_CARD', playerId: myId }, 350)
                    }
                  >
                    {L.startAllPlayCard}
                  </button>
                </div>
              ) : (
                <>
                  <div className="art-word-card">
                    <span
                      style={{
                        background: '#111312',
                        color: '#e59f3c',
                        padding: '3px 10px',
                        borderRadius: 4,
                        fontWeight: 900,
                        fontSize: '0.76rem',
                      }}
                    >
                      ★ {L.allPlayBadge}
                    </span>
                    <div className="art-word-main">
                      {liveCard ? (lang === 'fr' ? liveCard.fr : liveCard.en) : '...'}
                    </div>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: '0.82rem', textAlign: 'center' }}>
                    {L.whoGotItFirst}
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: 8,
                    }}
                  >
                    {teams.map((t, idx) => {
                      const preset = TEAM_PRESETS[idx] || TEAM_PRESETS[0];
                      return (
                        <button
                          key={t.id || idx}
                          type="button"
                          className="art-primary-btn"
                          style={{ background: preset.color, color: preset.text }}
                          onClick={() =>
                            sendAction({ type: 'ALL_PLAY_WINNER', teamIdx: idx }, 400)
                          }
                        >
                          {lang === 'fr' ? preset.shortFr : preset.shortEn}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className="art-secondary-btn"
                    onClick={() => sendAction({ type: 'ALL_PLAY_NEW_CARD' }, 300)}
                  >
                    {L.newAllPlayCard}
                  </button>
                </>
              )
            ) : (
              <div
                className="art-panel-cream"
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    background: '#111312',
                    color: '#e59f3c',
                    padding: '6px 14px',
                    borderRadius: 4,
                    fontWeight: 900,
                    fontSize: '1rem',
                  }}
                >
                  ★ {L.allPlayBadge}
                </div>
                <div
                  style={{
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontWeight: 900,
                    fontSize: '1.35rem',
                  }}
                >
                  {L.allPlayShout}
                </div>
              </div>
            )}
          </>
        )}

        {/* PHONE: TURN_SUMMARY & GAME_OVER (with End-of-Round Reactions) */}
        {(gs.phase === 'TURN_SUMMARY' || gs.phase === 'GAME_OVER') && (
          <div
            className="art-panel-cream"
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontWeight: 900,
                fontSize: '1.5rem',
                textTransform: 'uppercase',
              }}
            >
              {gs.phase === 'GAME_OVER'
                ? `♛ ${
                    lang === 'fr'
                      ? (TEAM_PRESETS[gs.winnerTeamIdx] || TEAM_PRESETS[0]).fr
                      : (TEAM_PRESETS[gs.winnerTeamIdx] || TEAM_PRESETS[0]).en
                  }`
                : `${L.turnComplete} (+${gs.turnScore || 0})`}
            </div>
            {renderReactions && (
              <div style={{ width: '100%', marginTop: 6 }}>{renderReactions()}</div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
