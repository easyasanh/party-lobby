import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { ref, onValue, set, push, remove, onChildAdded } from 'firebase/database';
import {
  GraduationCap,
  Trophy,
  Crown,
  Clock,
  Volume2,
  VolumeX,
  RotateCcw,
  Play,
  Check,
  Flame,
  Sparkles,
  ChevronRight,
  SlidersHorizontal,
  Award,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  BILINGUAL UI STRINGS (EN / FR, BRITISH ENGLISH, ZERO EM DASHES)
 * ========================================================================== */
const UI = {
  en: {
    title: 'BOARDROOM TRIVIA',
    setupTitle: 'CONFIGURE YOUR QUIZ MIX',
    setupSub: 'Toggle as many difficulties and categories as you like (just like Hitster decades). At least one of each stays active.',
    diffHeading: 'INCLUDABLE DIFFICULTIES (MULTI-SELECT)',
    catHeading: 'INCLUDABLE CATEGORIES (MULTI-SELECT)',
    selectAll: 'All',
    questionsLabel: 'Questions',
    timerLabel: 'Timer',
    poolBadge: '{n} questions in active pool',
    startQuiz: 'Start Quiz',
    changeMix: 'Change Difficulties',
    questionOf: 'Q {c} / {t}',
    finalDouble: 'FINAL QUESTION - 2X POINTS!',
    lockedCount: 'Locked In: {c} / {t}',
    revealNow: 'Reveal Answer',
    nextQuestion: 'Next Question',
    finalPodium: 'Final Podium',
    didYouKnow: 'DID YOU KNOW?',
    liveStandings: 'LIVE STANDINGS',
    pickOptionPhone: 'TAP YOUR ANSWER',
    lockedTitle: 'Answer Locked In!',
    lockedSub: 'Eyes on the main screen for the reveal...',
    correctVerdict: 'SPOT ON!',
    wrongVerdict: 'NOT QUITE!',
    timeUpVerdict: 'OUT OF TIME!',
    streakTag: '{n}x Streak',
    pts: 'pts',
    waitingHostSetup: 'Host is picking the difficulty mix on the main screen...',
    waitingForHost: 'Waiting for host...',
    gameOver: 'QUIZ COMPLETE!',
    playAgain: 'Play Again',
    longestStreakAward: 'Best Streak',
    difficulties: {
      easy: 'Easy (+100)',
      medium: 'Medium (+150)',
      hard: 'Hard (+200)',
      niche: 'Niche (+250)',
    },
    diffShort: {
      easy: 'EASY',
      medium: 'MEDIUM',
      hard: 'HARD',
      niche: 'NICHE',
    },
    categories: {
      general: 'General',
      pop: 'Pop & Music',
      science: 'Science & Nature',
      world: 'World & History',
      sport: 'Sport & Games',
      food: 'Food & UK Life',
    },
  },
  fr: {
    title: 'QUIZ DU SALON',
    setupTitle: 'COMPOSEZ VOTRE QUIZ',
    setupSub: 'Activez ou désactivez librement plusieurs niveaux de difficulté et catégories (comme les décennies dans Hitster).',
    diffHeading: 'DIFFICULTÉS INCLUSES (MULTI-SÉLECTION)',
    catHeading: 'CATÉGORIES INCLUSES (MULTI-SÉLECTION)',
    selectAll: 'Tout',
    questionsLabel: 'Questions',
    timerLabel: 'Chrono',
    poolBadge: '{n} questions disponibles',
    startQuiz: 'Lancer le Quiz',
    changeMix: 'Modifier les difficultés',
    questionOf: 'Q {c} / {t}',
    finalDouble: 'QUESTION FINALE - POINTS DOUBLÉS !',
    lockedCount: 'Validés : {c} / {t}',
    revealNow: 'Révéler',
    nextQuestion: 'Question suivante',
    finalPodium: 'Podium final',
    didYouKnow: 'LE SAVIEZ-VOUS ?',
    liveStandings: 'CLASSEMENT',
    pickOptionPhone: 'CHOISIS TA RÉPONSE',
    lockedTitle: 'Réponse verrouillée !',
    lockedSub: "Regarde l'écran principal pour le résultat...",
    correctVerdict: 'EXACT !',
    wrongVerdict: 'RATÉ !',
    timeUpVerdict: 'TEMPS ÉCOULÉ !',
    streakTag: 'Série {n}x',
    pts: 'pts',
    waitingHostSetup: "L'hôte choisit les difficultés sur l'écran principal...",
    waitingForHost: "En attente de l'hôte...",
    gameOver: 'QUIZ TERMINÉ !',
    playAgain: 'Rejouer',
    longestStreakAward: 'Meilleure série',
    difficulties: {
      easy: 'Facile (+100)',
      medium: 'Moyen (+150)',
      hard: 'Difficile (+200)',
      niche: 'Pointu (+250)',
    },
    diffShort: {
      easy: 'FACILE',
      medium: 'MOYEN',
      hard: 'DIFFICILE',
      niche: 'POINTU',
    },
    categories: {
      general: 'Général',
      pop: 'Pop & Musique',
      science: 'Sciences & Nature',
      world: 'Monde & Histoire',
      sport: 'Sport & Jeux',
      food: 'Cuisine & Quotidien',
    },
  },
};

const DIFF_KEYS = ['easy', 'medium', 'hard', 'niche'];
const CAT_KEYS = ['general', 'pop', 'science', 'world', 'sport', 'food'];
const DIFF_BASE_PTS = { easy: 100, medium: 150, hard: 200, niche: 250 };
const DIFF_COLORS = {
  easy: '#2ec4b6',
  medium: '#e59f3c',
  hard: '#d64545',
  niche: '#7c4d8b',
};
const LETTERS = ['A', 'B', 'C', 'D'];

/* ============================================================================
 *  144 CURATED BILINGUAL TRIVIA QUESTIONS ACROSS ALL 4 DIFFICULTIES & 6 CATS
 *  Tuple format: [difficulty, category, qEn, qFr, [correctEn, w1En, w2En, w3En], [correctFr, w1Fr, w2Fr, w3Fr], factEn, factFr]
 * ========================================================================== */
const RAW_BANK = [
  // ==================== EASY (36) ====================
  ['easy','general','How many colours are in a traditional rainbow?','Combien de couleurs compte traditionnellement un arc-en-ciel ?',['7','6','8','5'],['7','6','8','5'],'Isaac Newton chose seven colours to match the seven notes in a musical scale.','Isaac Newton a choisi sept couleurs en écho aux sept notes de la gamme musicale.'],
  ['easy','general','Which planet is famously known as the Red Planet?','Quelle planète est surnommée la Planète Rouge ?',['Mars','Venus','Jupiter','Mercury'],['Mars','Vénus','Jupiter','Mercure'],'Iron oxide (rust) on its surface gives Mars its reddish glow.',"L'oxyde de fer (rouille) à sa surface donne à Mars sa teinte rougeâtre."],
  ['easy','general','What is the currency of Japan?','Quelle est la monnaie du Japon ?',['Yen','Won','Yuan','Baht'],['Yen','Won','Yuan','Baht'],'The word yen literally means round object in Japanese.','Le mot yen signifie littéralement objet rond en japonais.'],
  ['easy','general','How many sides does a standard hexagon have?','Combien de côtés possède un hexagone ?',['6','5','7','8'],['6','5','7','8'],'Bees build honeycomb cells as hexagons because it uses the least wax.','Les abeilles construisent des alvéoles hexagonales pour économiser la cire.'],
  ['easy','general','Which ocean lies between Europe and North America?','Quel océan sépare l’Europe de l’Amérique du Nord ?',['Atlantic Ocean','Pacific Ocean','Indian Ocean','Arctic Ocean'],['Océan Atlantique','Océan Pacifique','Océan Indien','Océan Arctique'],'The Atlantic covers roughly one fifth of Earth’s entire surface.','L’Atlantique couvre environ un cinquième de la surface terrestre.'],
  ['easy','general','Which chess piece can only move diagonally?','Quelle pièce aux échecs ne se déplace qu’en diagonale ?',['Bishop','Knight','Rook','Pawn'],['Le Fou','Le Cavalier','La Tour','Le Pion'],'Therefore each bishop stays on a single square colour for the whole match.','Chaque fou reste donc sur la même couleur de case toute la partie.'],
  ['easy','pop','Which British band released the album Abbey Road?','Quel groupe britannique a sorti l’album Abbey Road ?',['The Beatles','Queen','Oasis','The Rolling Stones'],['The Beatles','Queen','Oasis','The Rolling Stones'],'The iconic zebra crossing photo outside Abbey Road Studios took just ten minutes to shoot.','La célèbre photo sur le passage piéton a été prise en dix minutes seulement.'],
  ['easy','pop','In Harry Potter, what bird is Harry’s pet Hedwig?','Dans Harry Potter, quel oiseau est Hedwige ?',['Snowy Owl','Barn Owl','Peregrine Falcon','Raven'],['Harfang des neiges','Effraie des clochers','Faucon pèlerin','Corbeau'],'Although Hedwig is female, snowy owl actors playing her in the films were male for pure white feathers.','Bien qu’Hedwige soit une femelle, des mâles au plumage blanc pur ont joué le rôle au cinéma.'],
  ['easy','pop','Who sang the James Bond theme song Skyfall?','Qui interprète la chanson Skyfall pour James Bond ?',['Adele','Sam Smith','Billie Eilish','Shirley Bassey'],['Adele','Sam Smith','Billie Eilish','Shirley Bassey'],'Skyfall became the very first James Bond theme to win an Academy Award.','Skyfall a été la toute première chanson de James Bond à remporter un Oscar.'],
  ['easy','pop','What colour are the ghosts Blinky, Pinky, Inky, and Clyde chasing in Pac-Man?','De quelle couleur est Pac-Man ?',['Yellow','Blue','Orange','Green'],['Jaune','Bleu','Orange','Vert'],'Creator Toru Iwatani got the shape idea after taking a slice out of a pizza.','Son créateur Toru Iwatani s’est inspiré d’une pizza à laquelle il manquait une part.'],
  ['easy','pop','Which streaming series is set in the fictional Indiana town of Hawkins?','Quelle série se déroule dans la ville fictive de Hawkins ?',['Stranger Things','Wednesday','Severance','Dark'],['Stranger Things','Mercredi','Severance','Dark'],'Stranger Things was originally pitched under the working title Montauk.','Stranger Things s’intitulait initialement Montauk lors de sa création.'],
  ['easy','pop','Which animated film features a clownfish named Marlin searching for his son?','Quel film d’animation suit un poisson-clown nommé Marin cherchant son fils ?',['Finding Nemo','Shark Tale','Moana','Luca'],['Le Monde de Nemo','Gang de requins','Vaiana','Luca'],'Marine biologists praised the film’s ocean currents, though clownfish do not travel thousands of miles.','Le film a battu des records de ventes DVD dès sa sortie en 2003.'],
  ['easy','science','What gas do plants absorb from the air during photosynthesis?','Quel gaz les plantes absorbent-elles lors de la photosynthèse ?',['Carbon dioxide','Oxygen','Nitrogen','Helium'],['Dioxyde de carbone','Oxygène','Azote','Hélium'],'Trees store that carbon to build their trunks, branches, and leaves.','Les arbres utilisent ce carbone pour former leur bois et leurs feuilles.'],
  ['easy','science','What is the fastest land animal in the world?','Quel est l’animal terrestre le plus rapide au monde ?',['Cheetah','Pronghorn','Lion','Greyhound'],['Guépard','Antilope','Lion','Lévrier'],'A cheetah can accelerate from 0 to 60 mph in about three seconds.','Un guépard peut passer de 0 à 95 km/h en trois secondes environ.'],
  ['easy','science','At what temperature in Celsius does pure water freeze at sea level?','À quelle température en degrés Celsius l’eau pure gèle-t-elle ?',['0°C','-10°C','32°C','4°C'],['0 °C','-10 °C','32 °C','4 °C'],'Anders Celsius originally defined 0 as boiling and 100 as freezing before it was flipped!','Anders Celsius avait d’abord placé 0 à l’ébullition avant que l’échelle ne soit inversée !'],
  ['easy','science','How many hearts does an octopus have?','Combien de cœurs possède une pieuvre ?',['3','1','2','8'],['3','1','2','8'],'Two pump blood through the gills while the third pumps blood to the rest of the body.','Deux pompent le sang vers les branchies et le troisième irrigue le reste du corps.'],
  ['easy','science','Which mammal is capable of true sustained flight?','Quel mammifère est capable d’un véritable vol battu ?',['Bat','Flying squirrel','Sugar glider','Ostrich'],['Chauve-souris','Écureuil volant','Phalanger volant','Autruche'],'There are over 1,400 species of bats, making up a fifth of all mammal species.','Il existe plus de 1 400 espèces de chauves-souris dans le monde.'],
  ['easy','science','What is the chemical symbol for Gold?','Quel est le symbole chimique de l’or ?',['Au','Ag','Gd','Go'],['Au','Ag','Gd','Go'],'It comes from the Latin word aurum, meaning shining dawn.','Il vient du mot latin aurum qui signifie aurore brillante.'],
  ['easy','world','Which city is home to the Colosseum?','Dans quelle ville se trouve le Colisée ?',['Rome','Athens','Naples','Milan'],['Rome','Athènes','Naples','Milan'],'Completed in AD 80, the Colosseum could seat over 50,000 spectators.','Achevé en l’an 80, le Colisée pouvait accueillir plus de 50 000 spectateurs.'],
  ['easy','world','What is the capital city of Scotland?','Quelle est la capitale de l’Écosse ?',['Edinburgh','Glasgow','Aberdeen','Inverness'],['Édimbourg','Glasgow','Aberdeen','Inverness'],'Glasgow is larger by population, while Edinburgh has been capital since the 15th century.','Glasgow est plus peuplée, mais Édimbourg est la capitale depuis le XVe siècle.'],
  ['easy','world','Which river flows through the centre of London?','Quel fleuve traverse le centre de Londres ?',['River Thames','River Severn','River Trent','River Mersey'],['La Tamise','La Severn','La Trent','La Mersey'],'Over 200 bridges cross the Thames along its 215-mile course.','Plus de 200 ponts enjambent la Tamise sur l’ensemble de son parcours.'],
  ['easy','world','In which country would you visit Machu Picchu?','Dans quel pays peut-on visiter le Machu Picchu ?',['Peru','Bolivia','Chile','Mexico'],['Pérou','Bolivie','Chili','Mexique'],'The Inca citadel sits nearly 2,430 metres above sea level in the Andes.','La citadelle inca culmine à 2 430 mètres d’altitude dans les Andes.'],
  ['easy','world','Which country gifted the Statue of Liberty to the United States?','Quel pays a offert la Statue de la Liberté aux États-Unis ?',['France','United Kingdom','Spain','Italy'],['La France','Le Royaume-Uni','L’Espagne','L’Italie'],'Gustave Eiffel designed the statue’s internal iron framework.','Gustave Eiffel a conçu la charpente métallique interne de la statue.'],
  ['easy','world','What is the largest country in the world by land area?','Quel est le plus grand pays du monde par sa superficie ?',['Russia','Canada','China','Brazil'],['Russie','Canada','Chine','Brésil'],'Russia spans eleven time zones across Europe and Asia.','La Russie s’étend sur onze fuseaux horaires entre l’Europe et l’Asie.'],
  ['easy','sport','How many rings appear on the Olympic flag?','Combien d’anneaux figurent sur le drapeau olympique ?',['5','6','4','7'],['5','6','4','7'],'The five colours plus white background matched at least one colour on every nation’s flag in 1913.','Les cinq couleurs et le fond blanc figuraient sur tous les drapeaux nationaux en 1913.'],
  ['easy','sport','On what surface is the Wimbledon tennis championship played?','Sur quelle surface se joue le tournoi de Wimbledon ?',['Grass','Clay','Hard court','Carpet'],['Gazon','Terre battue','Dur','Moquette'],'Wimbledon is the only Grand Slam tournament still played on grass.','Wimbledon est le seul tournoi du Grand Chelem encore disputé sur gazon.'],
  ['easy','sport','In football, how long is regular time in a standard match?','Au football, combien de minutes dure le temps réglementaire ?',['90 minutes','80 minutes','100 minutes','60 minutes'],['90 minutes','80 minutes','100 minutes','60 minutes'],'The 90-minute rule was standardised back in 1866 during a match between London and Sheffield.','La durée de 90 minutes a été fixée dès 1866 lors d’un match Londres-Sheffield.'],
  ['easy','sport','What is the highest score possible with three darts in a single turn?','Quel est le score maximal possible avec trois fléchettes en une volée ?',['180','150','200','170'],['180','150','200','170'],'Three treble-20s beat hitting three inner bullseyes (which only scores 150).','Trois triples 20 valent 180 points, contre 150 pour trois centres rouges.'],
  ['easy','sport','In bowling, what is it called when you knock down all ten pins with your first ball?','Au bowling, comment appelle-t-on le fait de faire tomber les dix quilles du premier coup ?',['Strike','Spare','Split','Turkey'],['Strike','Spare','Split','Turkey'],'Three strikes in a row is traditionally called a turkey!','Trois strikes consécutifs portent le surnom anglais de turkey !'],
  ['easy','sport','How many players from one team are on a basketball court during play?','Combien de joueurs d’une même équipe sont sur le parquet au basket ?',['5','6','7','11'],['5','6','7','11'],'The very first basketball game in 1891 was played with nine players per side and peach baskets.','Le tout premier match en 1891 se jouait à neuf contre neuf avec des paniers de pêches.'],
  ['easy','food','What is the main ingredient in traditional guacamole?','Quel est l’ingrédient principal du guacamole traditionnel ?',['Avocado','Peas','Courgette','Pistachio'],['Avocat','Petits pois','Courgette','Pistache'],'The word guacamole comes from the Aztec Nahuatl word ahuacamolli (avocado sauce).','Le mot guacamole vient du nahuatl ahuacamolli qui signifie sauce à l’avocat.'],
  ['easy','food','Which fruit is dried to make a raisin?','Quel fruit sèche-t-on pour obtenir des raisins secs ?',['Grape','Plum','Fig','Apricot'],['Raisin','Prune','Figue','Abricot'],'Dried plums are prunes, while dried grapes become raisins, sultanas, or currants.','Les prunes séchées donnent quant à elles des pruneaux.'],
  ['easy','food','What gives Earl Grey tea its distinctive citrus aroma?','Quel agrume parfume traditionnellement le thé Earl Grey ?',['Bergamot','Grapefruit','Yuzu','Lime'],['Bergamote','Pamplemousse','Yuzu','Citron vert'],'Bergamot oranges grow primarily in Calabria in southern Italy.','La bergamote est cultivée principalement en Calabre, dans le sud de l’Italie.'],
  ['easy','food','Which Italian cheese is traditionally layered on a Margherita pizza?','Quel fromage italien garnit traditionnellement une pizza Margherita ?',['Mozzarella','Gorgonzola','Ricotta','Mascarpone'],['Mozzarella','Gorgonzola','Ricotta','Mascarpone'],'Red tomato, white mozzarella, and green basil mirror the Italian tricolour flag.','La tomate, la mozzarella et le basilic reprennent les trois couleurs du drapeau italien.'],
  ['easy','food','What nut is used to make marzipan?','Quel fruit à coque est la base du massepain (pâte d’amande) ?',['Almond','Hazelnut','Walnut','Cashew'],['Amande','Noisette','Noix','Noix de cajou'],'Finely ground almonds mixed with sugar give marzipan its sculpting texture.','Les amandes finement broyées avec du sucre donnent sa texture malléable.'],
  ['easy','food','In a classic British chippy, what condiment is famously poured on chips alongside salt?','Au Royaume-Uni, quel condiment verse-t-on traditionnellement sur les chips avec le sel ?',['Malt vinegar','Soy sauce','Honey','Olive oil'],['Vinaigre de malt','Sauce soja','Miel','Huile d’olive'],'Many traditional chippies actually serve non-brewed condiment flavoured to taste like malt vinegar!','C’est un grand classique des fish and chips britanniques depuis le XIXe siècle.'],

  // ==================== MEDIUM (36) ====================
  ['medium','general','Which London Underground line is coloured black on the Tube map?','Quelle ligne du métro de Londres est représentée en noir sur le plan ?',['Northern line','Central line','Victoria line','Jubilee line'],['Northern line','Central line','Victoria line','Jubilee line'],'Harry Beck designed the iconic schematic Tube map in 1931 inspired by electrical circuit diagrams.','Harry Beck a dessiné le célèbre plan schématique en 1931 en s’inspirant de circuits électriques.'],
  ['medium','general','In Roman numerals, what number does the letter L represent?','En chiffres romains, quel nombre représente la lettre L ?',['50','100','500','40'],['50','100','500','40'],'C stands for 100 (centum) and D stands for 500.','C vaut 100 (centum) et D vaut 500.'],
  ['medium','general','Which luxury carmaker uses a trident as its emblem?','Quel constructeur automobile arbore un trident pour emblème ?',['Maserati','Alfa Romeo','Aston Martin','Bugatti'],['Maserati','Alfa Romeo','Aston Martin','Bugatti'],'It was inspired by the Fountain of Neptune in Bologna’s Piazza Maggiore.','Le logo s’inspire de la fontaine de Neptune située à Bologne.'],
  ['medium','general','What does the HTTP status code 418 famously joke that the server is?','Que signifie le célèbre code HTTP humoristique 418 ?',['I’m a teapot','Gone fishing','Out of coffee','Too many cats'],['Je suis une théière','Parti pêcher','Plus de café','Trop de chats'],'It was added on April Fools’ Day 1998 as part of the Hyper Text Coffee Pot Control Protocol.','Il a été créé le 1er avril 1998 dans une spécification humoristique de cafetières en réseau.'],
  ['medium','general','How many keys are on a standard full-size modern piano?','Combien de touches compte un piano moderne standard ?',['88','76','92','84'],['88','76','92','84'],'52 white keys and 36 black keys span seven octaves plus a minor third.','Il comprend 52 touches blanches et 36 touches noires.'],
  ['medium','general','Which board game lets you buy Mayfair and Park Lane in its standard UK edition?','Dans quel jeu de société achète-t-on Mayfair ou la Rue de la Paix ?',['Monopoly','Cluedo','Risk','Catan'],['Monopoly','Cluedo','Risk','Catan'],'London’s Monopoly streets were picked in 1935 by Victor Watson of Waddingtons in Leeds.','La version britannique de Londres a été créée en 1935 par l’éditeur Waddingtons.'],
  ['medium','pop','Who directed the 2023 film Oppenheimer?','Qui a réalisé le film Oppenheimer sorti en 2023 ?',['Christopher Nolan','Denis Villeneuve','Ridley Scott','David Fincher'],['Christopher Nolan','Denis Villeneuve','Ridley Scott','David Fincher'],'Nolan recreated the Trinity nuclear test sequence using practical effects without CGI.','Christopher Nolan a tourné l’explosion sans images de synthèse numériques.'],
  ['medium','pop','Which singer’s real name is Stefani Joanne Angelina Germanotta?','Quelle chanteuse a pour vrai nom Stefani Joanne Angelina Germanotta ?',['Lady Gaga','Dua Lipa','Madonna','Katy Perry'],['Lady Gaga','Dua Lipa','Madonna','Katy Perry'],'Her stage name came from Queen’s 1984 hit Radio Ga Ga.','Son nom de scène vient de la chanson Radio Ga Ga du groupe Queen.'],
  ['medium','pop','In The Simpsons, what instrument does Lisa Simpson play?','Dans Les Simpson, de quel instrument joue Lisa Simpson ?',['Baritone saxophone','Clarinet','Trumpet','Cello'],['Saxophone baryton','Clarinette','Trompette','Violoncelle'],'In the opening credits she gets kicked out of band rehearsal for playing an improvised solo.','Elle improvise un solo différent dans le générique de nombreux épisodes.'],
  ['medium','pop','Which video game franchise takes place across the land of Hyrule?','Quelle saga de jeux vidéo se déroule dans le royaume d’Hyrule ?',['The Legend of Zelda','Final Fantasy','Elden Ring','Fire Emblem'],['The Legend of Zelda','Final Fantasy','Elden Ring','Fire Emblem'],'Shigeru Miyamoto named Princess Zelda after American novelist Zelda Fitzgerald.','Shigeru Miyamoto a nommé la princesse Zelda en hommage à la romancière Zelda Fitzgerald.'],
  ['medium','pop','Which ABBA song did Madonna sample heavily on her 2005 hit Hung Up?','Quelle chanson d’ABBA Madonna a-t-elle samplée dans son tube Hung Up ?',['Gimme! Gimme! Gimme!','Voulez-Vous','SOS','Lay All Your Love on Me'],['Gimme! Gimme! Gimme!','Voulez-Vous','SOS','Lay All Your Love on Me'],'Madonna wrote a personal letter to Benny and Björn, making it only the second sample ABBA ever cleared.','C’était seulement la deuxième fois de leur carrière qu’ABBA autorisait un sample officiel.'],
  ['medium','pop','Which actor played Detective Benoit Blanc in Knives Out and Glass Onion?','Quel acteur incarne le détective Benoit Blanc dans À couteaux tirés ?',['Daniel Craig','Colin Firth','Jude Law','Ralph Fiennes'],['Daniel Craig','Colin Firth','Jude Law','Ralph Fiennes'],'Rian Johnson cast Craig during a unexpected break before filming No Time to Die.','Daniel Craig a tourné le premier volet juste avant Mourir peut attendre.'],
  ['medium','science','Which element is liquid at room temperature alongside Mercury?','Quel élément chimique est liquide à température ambiante avec le mercure ?',['Bromine','Gallium','Cesium','Chlorine'],['Brome','Gallium','Césium','Chlore'],'Gallium melts slightly higher at 29.8°C, right in the palm of your hand.','Le gallium fond juste au-dessus, vers 29,8 °C, dans le creux de la main.'],
  ['medium','science','What is the largest internal organ in the human body?','Quel est le plus volumineux organe interne du corps humain ?',['Liver','Lungs','Stomach','Brain'],['Le foie','Les poumons','L’estomac','Le cerveau'],'Skin is the heaviest organ overall, while the liver is the heaviest internal organ.','La peau est le plus grand organe au total, et le foie le plus lourd des organes internes.'],
  ['medium','science','Which planet in our solar system rotates on its side at roughly 98 degrees?','Quelle planète du système solaire tourne couchée sur le côté à 98 degrés ?',['Uranus','Neptune','Saturn','Venus'],['Uranus','Neptune','Saturne','Vénus'],'Astronomers believe a giant Earth-sized collision knocked Uranus sideways billions of years ago.','Une collision géante dans sa jeunesse aurait fait basculer son axe de rotation.'],
  ['medium','science','What unit is used to measure electrical resistance?','Quelle unité mesure la résistance électrique ?',['Ohm','Watt','Volt','Ampere'],['Ohm','Watt','Volt','Ampère'],'Its symbol is the Greek capital letter Omega (Ω).','Son symbole est la lettre grecque majuscule Oméga (Ω).'],
  ['medium','science','Which blood type is known as the universal red-cell donor?','Quel groupe sanguin est appelé donneur universel de globules rouges ?',['O negative','AB positive','O positive','A negative'],['O négatif','AB positif','O positif','A négatif'],'AB positive is the universal plasma donor and universal red-cell recipient.','À l’inverse, le groupe AB positif est receveur universel.'],
  ['medium','science','Approximately how long does sunlight take to reach Earth?','Environ combien de temps met la lumière du Soleil pour atteindre la Terre ?',['8 minutes 20 seconds','1 minute 15 seconds','24 minutes','4 seconds'],['8 minutes 20 secondes','1 minute 15 secondes','24 minutes','4 secondes'],'Light travels roughly 150 million kilometres across space at 300,000 km/s.','La lumière parcourt environ 150 millions de kilomètres à 300 000 km/s.'],
  ['medium','world','Which two South American countries are completely landlocked?','Quels sont les deux seuls pays d’Amérique du Sud sans accès à la mer ?',['Bolivia and Paraguay','Bolivia and Uruguay','Paraguay and Ecuador','Peru and Bolivia'],['Bolivie et Paraguay','Bolivie et Uruguay','Paraguay et Équateur','Pérou et Bolivie'],'Despite being landlocked since 1884, Bolivia still maintains a small river & lake navy!','Bien que sans littoral depuis 1884, la Bolivie entretient toujours une marine fluviale !'],
  ['medium','world','In which year did the Berlin Wall fall?','En quelle année le mur de Berlin est-il tombé ?',['1989','1991','1987','1990'],['1989','1991','1987','1990'],'A mistaken press conference answer on 9 November 1989 opened the checkpoints immediately that evening.','Une annonce confuse en conférence de presse le 9 novembre 1989 a précipité l’ouverture immédiate.'],
  ['medium','world','What is the capital city of Australia?','Quelle est la capitale de l’Australie ?',['Canberra','Sydney','Melbourne','Brisbane'],['Canberra','Sydney','Melbourne','Brisbane'],'Canberra was purpose-built in 1913 as a compromise between rivals Sydney and Melbourne.','Canberra a été fondée en 1913 comme compromis entre les rivales Sydney et Melbourne.'],
  ['medium','world','Which strait separates Spain from Morocco?','Quel détroit sépare l’Espagne du Maroc ?',['Strait of Gibraltar','Bosphorus','Strait of Hormuz','Strait of Dover'],['Détroit de Gibraltar','Bosphore','Détroit d’Ormuz','Pas de Calais'],'At its narrowest point, Europe and Africa are only 14 kilometres apart.','Au point le plus étroit, seuls 14 kilomètres séparent l’Europe de l’Afrique.'],
  ['medium','world','Who was the first woman to win a Nobel Prize?','Qui fut la première femme à recevoir un prix Nobel ?',['Marie Curie','Rosalind Franklin','Ada Lovelace','Dorothy Hodgkin'],['Marie Curie','Rosalind Franklin','Ada Lovelace','Dorothy Hodgkin'],'She remains the only person ever to win Nobel Prizes in two different sciences (Physics & Chemistry).','Elle demeure la seule personne récompensée dans deux disciplines scientifiques distinctes.'],
  ['medium','world','Istanbul was previously known as Constantinople and before that by what ancient Greek name?','Avant Constantinople, quel était le nom grec antique d’Istanbul ?',['Byzantium','Troy','Smyrna','persepolis'],['Byzance','Troie','Smyrne','Persépolis'],'Founded around 657 BC, it straddles both Europe and Asia across the Bosphorus.','Fondée vers 657 av. J.-C., la cité s’étend à cheval sur l’Europe et l’Asie.'],
  ['medium','sport','In snooker, how many points is the black ball worth?','Au snooker, combien de points vaut la bille noire ?',['7','8','6','5'],['7','8','6','5'],'Clearing 15 reds with 15 blacks plus all six colours makes a maximum 147 break.','Empocher 15 rouges avec 15 noires puis toutes les couleurs donne le break maximal de 147.'],
  ['medium','sport','Which country won the very first FIFA Men’s World Cup in 1930?','Quel pays a remporté la toute première Coupe du monde de football en 1930 ?',['Uruguay','Brazil','Argentina','Italy'],['Uruguay','Brésil','Argentine','Italie'],'Uruguay hosted the tournament in Montevideo and beat Argentina 4-2 in the final.','L’Uruguay organisait le tournoi à Montevideo et a battu l’Argentine 4-2 en finale.'],
  ['medium','sport','How many miles (rounded) is an official marathon?','Combien de kilomètres mesure exactement un marathon officiel ?',['26.2 miles (42.2 km)','24.0 miles (38.6 km)','28.5 miles (45.8 km)','22.2 miles (35.7 km)'],['42,195 km','40,000 km','45,500 km','38,600 km'],'The extra 385 yards were added at the 1908 London Olympics so the race started at Windsor Castle and finished in front of the Royal Box!','Les 195 mètres supplémentaires datent des JO de Londres 1908 pour relier le château de Windsor à la loge royale !'],
  ['medium','sport','In Formula 1, what does a solid blue flag waved at a driver mean?','En Formule 1, qu’indique un drapeau bleu agité à un pilote ?',['Let a faster lapping car pass','Track is slippery','Return to pit lane','One lap remaining'],['Laisser passer une voiture qui prend un tour','Piste glissante','Rentrer aux stands','Dernier tour'],'Ignoring three blue flags in succession earns a time penalty.','Ignorer trois drapeaux bleus d’affilée entraîne une pénalité.'],
  ['medium','sport','In cricket, how many legal deliveries make up one standard over?','Au cricket, combien de lancers valides composent une série (over) ?',['6','5','8','4'],['6','5','8','4'],'Australia actually used eight-ball overs in domestic and Test cricket right up until 1979!','L’Australie a utilisé des séries de huit balles jusqu’en 1979 !'],
  ['medium','sport','Which Grand Slam tennis venue has a centre court named Court Philippe-Chatrier?','Quel tournoi du Grand Chelem possède le court Philippe-Chatrier ?',['Roland-Garros (French Open)','Australian Open','US Open','Wimbledon'],['Roland-Garros','Open d’Australie','US Open','Wimbledon'],'Rafael Nadal won an astonishing 14 French Open singles titles on that clay court.','Rafael Nadal y a remporté le record incroyable de 14 titres en simple.'],
  ['medium','food','Which spice is the most expensive in the world by weight?','Quelle épice est la plus chère au monde au poids ?',['Saffron','Vanilla','Cardamom','Star anise'],['Safran','Vanille','Cardamome','Badiane'],'It takes around 150,000 crocus flowers hand-picked at dawn to produce 1 kilogram of saffron.','Il faut récolter à la main environ 150 000 fleurs de crocus pour obtenir un kilo de safran.'],
  ['medium','food','What distinguishes a Bakewell tart from a Bakewell pudding?','De quelle ville anglaise du Derbyshire vient la célèbre Bakewell tart ?',['Shortcrust pastry & jam/frangipane (Bakewell)','Choux pastry & custard','Puff pastry & lemon curd','Filo pastry & honey'],['Bakewell (pâte sablée, confiture et frangipane)','Pâte à choux et crème','Pâte feuilletée au citron','Pâte filo et miel'],'The original Bakewell pudding was supposedly created by accident at the White Horse Inn around 1820.','Le pudding original de Bakewell serait né d’une erreur de recette dans une auberge vers 1820.'],
  ['medium','food','From which plant is tequila legally distilled?','À partir de quelle plante distille-t-on obligatoirement la tequila ?',['Blue agave','Sugarcane','Prickly pear cactus','Maize'],['Agave bleu','Canne à sucre','Figuier de Barbarie','Maïs'],'Agaves look like cacti, though botanically they belong to the asparagus order!','Bien qu’il ressemble à un cactus, l’agave est botaniquement cousin de l’asperge !'],
  ['medium','food','What does the Japanese culinary word umami roughly translate to?','Que signifie approximativement le mot culinaire japonais umami ?',['Pleasant savoury taste','Smoky heat','Fermented sourness','Crisp texture'],['Goût savoureux','Chaleur fumée','Acidité fermentée','Texture croquante'],'Chemist Kikunae Ikeda identified glutamate in kombu seaweed broth as the source of umami in 1908.','Le chimiste Kikunae Ikeda a identifié cette cinquième saveur en 1908 dans le bouillon de kombu.'],
  ['medium','food','Which French region produces authentic Roquefort blue cheese from sheep’s milk?','Dans quelle région du sud de la France affine-t-on le véritable Roquefort au lait de brebis ?',['Occitanie (Aveyron)','Normandy','Brittany','Burgundy'],['Occitanie (Aveyron)','Normandie','Bretagne','Bourgogne'],'By law, Roquefort must be aged inside the natural Combalou caves of Roquefort-sur-Soulzon.','Le cahier des charges impose un affinage dans les caves naturelles de Roquefort-sur-Soulzon.'],
  ['medium','food','In a classic Negroni cocktail, gin and sweet vermouth are mixed in equal parts with what?','Dans un cocktail Negroni classique, avec quelle liqueur mélange-t-on à parts égales le gin et le vermouth rouge ?',['Campari','Aperol','Triple Sec','Chartreuse'],['Campari','Aperol','Triple Sec','Chartreuse'],'Count Camillo Negroni asked his Florence bartender in 1919 to strengthen his Americano by swapping soda water for gin.','Le comte Camillo Negroni l’a inventé à Florence en 1919 en remplaçant l’eau gazeuse de son Americano par du gin.'],

  // ==================== HARD (36) ====================
  ['hard','general','Which letter does NOT appear anywhere on the Periodic Table of Elements symbols?','Quelle lettre n’apparaît dans AUCUN symbole chimique du tableau périodique ?',['J','Q','X','Z'],['J','Q','X','Z'],'Both J and Q are absent from official 1- and 2-letter chemical symbols!','Les lettres J et Q sont les deux seules absentes de tous les symboles officiels !'],
  ['hard','general','On a standard QWERTY keyboard, what is the longest common English word typed using only the top letter row?','Sur un clavier QWERTY, quel long mot anglais courant s’écrit uniquement avec la rangée supérieure de lettres ?',['TYPEWRITER','PROPRIETOR','REPERTOIRE','TERRITORY'],['TYPEWRITER','CLAVIER','ORDINATEUR','IMPRIMANTE'],'All ten letters of TYPEWRITER sit on the Q-W-E-R-T-Y-U-I-O-P row!','Les dix lettres de TYPEWRITER se trouvent toutes sur la ligne Q-W-E-R-T-Y-U-I-O-P !'],
  ['hard','general','What colour is an aircraft’s "black box" flight recorder in reality?','De quelle couleur est en réalité la « boîte noire » d’un avion de ligne ?',['Bright orange','Matte black','Canary yellow','Signal green'],['Orange vif','Noir mat','Jaune canari','Vert fluo'],'International aviation rules mandate high-visibility "international orange" so crews can spot it in wreckage.','La couleur orange haute visibilité facilite les recherches après un accident.'],
  ['hard','general','Which architect designed the glass pyramid in the courtyard of the Louvre?','Quel architecte a conçu la pyramide de verre de la cour du Louvre ?',['I. M. Pei','Renzo Piano','Norman Foster','Frank Gehry'],['I. M. Pei','Renzo Piano','Norman Foster','Frank Gehry'],'Inaugurated in 1989, the pyramid uses 673 glass panes (not 666, despite a famous urban legend!).','Inaugurée en 1989, elle compte exactement 673 losanges et triangles de verre (et non 666 !).'],
  ['hard','general','In typography, what do you call the dot floating above a lowercase "i" or "j"?','En typographie, quel est le nom anglais précis du point placé sur un « i » ou un « j » minuscule ?',['Tittle','Serif','Ampersand','Interrobang'],['Tittle (point suscrit)','Empattement','Esperluette','Point exclamatif'],'The phrase "to a T" / "jot and tittle" refers to the tiniest stroke or dot in writing.','Le terme anglais tittle désigne ce minuscule point depuis le Moyen Âge.'],
  ['hard','general','Which British banknote currently features computer pioneer Alan Turing on the reverse?','Quel billet de banque britannique représente le mathématicien Alan Turing ?',['£50 note','£20 note','£10 note','£5 note'],['Le billet de 50 £','Le billet de 20 £','Le billet de 10 £','Le billet de 5 £'],'The Bank of England £50 note includes Turing’s birthday in binary code on a ticker tape!','Le billet inclut la date de naissance d’Alan Turing écrite en code binaire !'],
  ['hard','pop','Which classic 1994 film was edited by Sally Menke and features a mysterious glowing briefcase with combination 666?','Dans quel film culte de 1994 voit-on une mallette au contenu lumineux mystérieux ?',['Pulp Fiction','The Shawshank Redemption','Léon','The Usual Suspects'],['Pulp Fiction','Les Évadés','Léon','Usual Suspects'],'Quentin Tarantino confirmed the glow was simply an orange lightbulb inside the briefcase, leaving its contents to the viewer’s imagination.','Quentin Tarantino n’a jamais révélé le contenu : il s’agissait simplement d’une ampoule orange cachée à l’intérieur.'],
  ['hard','pop','Who composed the iconic synth theme music for Doctor Who in 1963, arranged electronically by Delia Derbyshire?','Qui a réalisé électroniquement le générique mythique de Doctor Who en 1963 composé par Ron Grainer ?',['Ron Grainer & Delia Derbyshire','John Barry','Vangelis','Jean-Michel Jarre'],['Delia Derbyshire & Ron Grainer','John Barry','Vangelis','Jean-Michel Jarre'],'Delia Derbyshire built the entire track at the BBC Radiophonic Workshop by cutting and splicing magnetic tape loops by hand!','Delia Derbyshire l’a façonné sans synthétiseur en découpant et collant des bandes magnétiques à la main !'],
  ['hard','pop','Which Pink Floyd album stayed on the US Billboard 200 chart for over 980 weeks?','Quel album de Pink Floyd est resté plus de 980 semaines dans le classement Billboard 200 ?',['The Dark Side of the Moon','The Wall','Wish You Were Here','Animals'],['The Dark Side of the Moon','The Wall','Wish You Were Here','Animals'],'Released in March 1973, it spent nearly 19 cumulative years on the album chart.','Sorti en 1973, il a cumulé près de 19 années de présence dans les classements.'],
  ['hard','pop','In Studio Ghibli’s Spirited Away, what kind of animals are Chihiro’s parents turned into?','Dans Le Voyage de Chihiro, en quels animaux les parents de Chihiro sont-ils transformés ?',['Pigs','Frogs','Oxen','Cranes'],['Des cochons','Des grenouilles','Des bœufs','Des grues'],'Spirited Away won the 2003 Oscar for Best Animated Feature and held Japan’s box-office record for 19 years.','Le film d’Hayao Miyazaki a remporté l’Oscar du meilleur film d’animation en 2003.'],
  ['hard','pop','Which novel opens with the line "It was a bright cold day in April, and the clocks were striking thirteen"?','Quel roman s’ouvre sur : « C’était une journée d’avril froide et claire. Les horloges sonnaient treize heures » ?',['Nineteen Eighty-Four (George Orwell)','Brave New World','Fahrenheit 451','A Clockwork Orange'],['1984 (George Orwell)','Le Meilleur des mondes','Fahrenheit 451','Orange mécanique'],'George Orwell wrote much of 1984 on the remote Scottish island of Jura.','George Orwell a rédigé la majeure partie de 1984 sur l’île écossaise isolée de Jura.'],
  ['hard','pop','Before becoming frontman of Foo Fighters, Dave Grohl was drummer for which band?','Avant de fonder les Foo Fighters, de quel groupe Dave Grohl était-il le batteur ?',['Nirvana','Pearl Jam','Soundgarden','Jane’s Addiction'],['Nirvana','Pearl Jam','Soundgarden','Jane’s Addiction'],'Dave Grohl recorded virtually every instrument himself on the 1995 debut Foo Fighters album!','Dave Grohl a enregistré presque tous les instruments seul sur le premier album des Foo Fighters !'],
  ['hard','science','Which moon of Saturn possesses a thick nitrogen atmosphere and liquid methane lakes?','Quelle lune de Saturne possède une atmosphère épaisse et des lacs de méthane liquide ?',['Titan','Enceladus','Europa','Ganymede'],['Titan','Encelade','Europe','Ganymède'],'ESA’s Huygens probe landed on Titan in 2005, the farthest landing ever achieved on another world.','La sonde européenne Huygens s’est posée sur Titan en 2005, record d’atterrissage le plus lointain.'],
  ['hard','science','What is the only rock that humans regularly eat?','Quelle est la seule roche minérale couramment consommée par l’être humain ?',['Halite (Rock salt)','Chalk','Gypsum','Quartz'],['Halite (sel gemme)','Craie','Gypse','Quartz'],'Halite is crystalline sodium chloride formed by ancient evaporating seas.','La halite est le minéral naturel composé de chlorure de sodium.'],
  ['hard','science','What phenomenon explains why an ambulance siren drops in pitch right after passing you?','Quel phénomène physique explique la baisse de hauteur d’une sirène juste après son passage ?',['Doppler effect','Coriolis effect','Venturi effect','Photoelectric effect'],['Effet Doppler','Force de Coriolis','Effet Venturi','Effet photoélectrique'],'Christian Doppler first tested his 1842 theory using a train full of trumpeters!','Christian Doppler a vérifié sa théorie en 1845 grâce à des trompettistes placés sur un train en marche !'],
  ['hard','science','Which part of the human eye contains no photoreceptors, creating a natural blind spot?','Quelle zone de l’œil humain est dépourvue de photorécepteurs, créant la tache aveugle ?',['Optic disc','Fovea','Cornea','Iris'],['La papille optique','La fovéa','La cornée','L’iris'],'Cephalopod eyes (like octopuses) evolved separately and actually have no blind spot at all!','Les yeux des pieuvres ont évolué différemment et ne possèdent aucune tache aveugle !'],
  ['hard','science','What particle did Peter Higgs predict in 1964 that was finally detected at CERN in 2012?','Quelle particule prédite en 1964 a été confirmée au CERN en 2012 ?',['Higgs boson',' Positron','Muon','Graviton'],['Boson de Higgs','Positron','Muon','Graviton'],'Interactions with the Higgs field explain how fundamental particles acquire mass.','L’interaction avec le champ de Higgs explique l’origine de la masse des particules élémentaires.'],
  ['hard','science','Roughly what percentage of human DNA is shared identically with bananas?','Quel ordre de grandeur des gènes codants humains possède un équivalent chez la banane ?',['Around 40-50% of protein-coding homologues','98.8%','Less than 2%','85%'],['Environ 40 à 50 % d’homologues protéiques','98,8 %','Moins de 2 %','85 %'],'Basic housekeeping genes for cell division and respiration have been conserved since plants and animals diverged!','Les gènes fondamentaux de la respiration cellulaire sont conservés depuis notre ancêtre commun !'],
  ['hard','world','Which country has the most time zones in the world when overseas territories are included?','Quel pays possède le plus grand nombre de fuseaux horaires au monde (outre-mer inclus) ?',['France (12)','Russia (11)','United States (11)','United Kingdom (9)'],['La France (12)','La Russie (11)','Les États-Unis (11)','Le Royaume-Uni (9)'],'From French Polynesia (UTC-10) to Wallis and Futuna (UTC+12), France spans 12 distinct time zones!','De la Polynésie française à Wallis-et-Futuna, la République française couvre 12 fuseaux horaires !'],
  ['hard','world','Which ancient wonder was located in modern-day Bodrum, Turkey, giving us a word for grand tombs?','Quelle merveille du monde antique située à Halicarnasse a donné son nom aux tombeaux monumentaux ?',['Mausoleum at Halicarnassus','Temple of Artemis','Colossus of Rhodes','Lighthouse of Alexandria'],['Le Mausolée d’Halicarnasse','Le Temple d’Artémis','Le Colosse de Rhodes','Le Phare d’Alexandrie'],'Built around 350 BC for Satrap Mausolus, his name gave us the word mausoleum.','Construit pour le gouverneur Mausole vers 350 av. J.-C., il a donné le mot mausolée.'],
  ['hard','world','Which sovereign nation has the world’s only non-rectangular national flag?','Quel pays souverain possède le seul drapeau national non rectangulaire au monde ?',['Nepal','Bhutan','Switzerland','Vatican City'],['Le Népal','Le Bhoutan','La Suisse','Le Vatican'],'Nepal’s twin crimson pennants represent the Himalayas and the two major religions Hinduism and Buddhism.','Les deux pennons superposés du Népal évoquent les sommets de l’Himalaya.'],
  ['hard','world','In 1519, Ferdinand Magellan set sail to circumnavigate the globe; who actually captained the last surviving ship back to Spain in 1522?','Magellan étant mort aux Philippines, quel navigateur a ramené l’unique navire survivant en Espagne en 1522 ?',['Juan Sebastián Elcano','Vasco da Gama','Francis Drake','Amerigo Vespucci'],['Juan Sebastián Elcano','Vasco de Gama','Francis Drake','Amerigo Vespucci'],'Only 18 of the original ~270 crew returned aboard the Victoria after three years at sea.','Seuls 18 marins sur environ 270 sont revenus à bord de la nef Victoria.'],
  ['hard','world','Which African country was never colonised by a European power (aside from a brief WWII Italian occupation)?','Quel pays africain n’a jamais été colonisé (hormis une brève occupation italienne de 1936 à 1941) ?',['Ethiopia','Ghana','Kenya','Senegal'],['L’Éthiopie','Le Ghana','Le Kenya','Le Sénégal'],'Ethiopia defeated invading Italian forces at the Battle of Adwa in 1896.','L’Éthiopie de Ménélik II a vaincu l’armée italienne à la bataille d’Adoua en 1896.'],
  ['hard','world','Which capital city sits highest above sea level in the world (seat of government)?','Quelle capitale (siège du gouvernement) est la plus haute du monde en altitude ?',['La Paz, Bolivia','Quito, Ecuador','Thimphu, Bhutan','Bogotá, Colombia'],['La Paz (Bolivie)','Quito (Équateur)','Thimphou (Bhoutan)','Bogota (Colombie)'],'La Paz sits at roughly 3,650 metres — boiling water there reaches only about 88°C!','Perchée à 3 650 mètres, La Paz a une pression si basse que l’eau y bout vers 88 °C !'],
  ['hard','sport','Who is the only footballer to have won three FIFA Men’s World Cups as a player?','Qui est le seul footballeur de l’histoire à avoir remporté trois Coupes du monde en tant que joueur ?',['Pelé','Cafu','Diego Maradona','Ronaldo Nazário'],['Pelé','Cafu','Diego Maradona','Ronaldo Nazário'],'Pelé lifted the trophy with Brazil in 1958 (aged 17!), 1962, and 1970.','Pelé a soulevé le trophée avec le Brésil en 1958 (à 17 ans !), 1962 et 1970.'],
  ['hard','sport','In chess, what is the fewest number of moves in which Checkmate can occur from the starting position?','Aux échecs, en combien de coups au minimum un échec et mat peut-il survenir dès le début ?',['2 moves (Fool’s Mate)','3 moves','4 moves (Scholar’s Mate)','5 moves'],['2 coups (Mat du lion / de l’imbécile)','3 coups','4 coups (Coup du berger)','5 coups'],'1. f3 e5 2. g4 Qh4# ends the match after just two moves by each side!','La suite 1. f3 e5 2. g4 Dh4# met fin à la partie dès le deuxième coup des Noirs !'],
  ['hard','sport','Which cycling race awards the Maglia Rosa (Pink Jersey) to its overall leader?','Quelle grande course cycliste récompense son leader du maillot rose (Maglia Rosa) ?',['Giro d’Italia','Vuelta a España','Paris-Roubaix','Milan-San Remo'],['Le Giro (Tour d’Italie)','La Vuelta','Paris-Roubaix','Milan-San Remo'],'It is pink because sponsoring newspaper La Gazzetta dello Sport has been printed on pink paper since 1899!','Le rose vient du papier rose du journal organisateur La Gazzetta dello Sport !'],
  ['hard','sport','In Olympic fencing, which of the three weapons allows hits with the side of the blade (cuts) as well as the tip?','En escrime olympique, laquelle des trois armes autorise les touches du tranchant en plus de la pointe ?',['Sabre','Foil','Épée','Rapier'],['Le sabre','Le fleuret','L’épée','La rapière'],'Foil and épée are strictly point-thrusting weapons, whereas sabre scores cuts above the waist.','Le fleuret et l’épée sont uniquement des armes d’estoc (pointe), contrairement au sabre.'],
  ['hard','sport','Which British city has more miles of canals than Venice and hosted the 2022 Commonwealth Games?','Quelle ville britannique compte plus de kilomètres de canaux que Venise et a accueilli les Jeux du Commonwealth 2022 ?',['Birmingham','Manchester','Bristol','Bath'],['Birmingham','Manchester','Bristol','Bath'],'Birmingham boasts roughly 35 miles of canals compared to Venice’s 26 miles, built during the Industrial Revolution.','Birmingham compte environ 56 km de canaux hérités de la révolution industrielle, contre 42 km à Venise.'],
  ['hard','sport','In golf, what term means scoring three strokes under par on a single hole?','Au golf, comment appelle-t-on un score de trois coups sous le par sur un même trou ?',['Albatross (Double Eagle)','Condor','Eagle','Osprey'],['Albatros','Condor','Eagle','Balbuzard'],'Four under par on a par-5 is called a Condor — only achieved a handful of times in golf history!','Quatre coups sous le par s’appelle un Condor, exploit rarissime dans l’histoire du golf !'],
  ['hard','food','What gives traditional Worcestershire sauce its deep savoury umami kick after aging for 18 months?','Quel poisson fermenté pendant 18 mois donne sa saveur umami à la véritable sauce Worcestershire ?',['Fermented anchovies','Smoked mackerel','Dried shrimp','Oysters'],['Anchois fermentés','Maquereau fumé','Crevettes séchées','Huîtres'],'Chemists Lea and Perrins initially hated their first batch in Worcester, forgot a barrel in the cellar, and found it delicious 18 months later!','Les pharmaciens Lea et Perrins avaient oublié un tonneau jugé raté en cave avant de le redécouvrir délicieux 18 mois plus tard !'],
  ['hard','food','Cashew nuts grow dangling from the bottom of a fleshy tropical fruit known as what?','Sous quel faux-fruit charnu tropical pousse une unique noix de cajou suspendue à sa base ?',['Cashew apple','Breadfruit','Jackfruit','Tamarind pod'],['La pomme de cajou','Le fruit à pain','Le jacquier','La gousse de tamarin'],'Raw cashew shells contain urushiol (the same irritant as poison ivy), which is why "raw" shop cashews are always steamed first!','La coque brute contient une résine irritante : les noix de cajou du commerce sont donc toujours étuvées !'],
  ['hard','food','Which French mother sauce is made from a white roux and warm milk?','Laquelle des grandes sauces mères françaises est préparée à base de roux blanc et de lait ?',['Béchamel','Velouté','Espagnole','Hollandaise'],['La béchamel','Le velouté','La sauce espagnole','La sauce hollandaise'],'Auguste Escoffier codified the five classic French mother sauces: Béchamel, Velouté, Espagnole, Hollandaise, and Tomate.','Auguste Escoffier a codifié les cinq sauces mères de la gastronomie française au début du XXe siècle.'],
  ['hard','food','What botanical family do strawberries, apples, pears, peaches, and almonds all belong to?','À quelle famille botanique appartiennent aussi bien les fraises que les pommes, les pêches et les amandes ?',['Rose family (Rosaceae)','Nightshade family','Citrus family','Mint family'],['Les Rosacées (famille de la rose)','Les Solanacées','Les Rutacées','Les Lamiacées'],'Strawberries aren’t even true botanical berries — bananas, kiwis, and tomatoes are!','Botaniquement, la fraise n’est pas une baie, contrairement à la banane ou la tomate !'],
  ['hard','food','In 1906, George Washington (an inventor living in Guatemala, not the US president!) pioneered the first mass-produced version of what pantry staple?','En 1906, quel produit du quotidien l’inventeur belge-américain George Constant Washington a-t-il industrialisé en premier ?',['Instant coffee','Cornflakes','Peanut butter','Teabags'],['Le café soluble','Les corn-flakes','Le beurre de cacahuète','Le sachet de thé'],'His Red E Coffee became a vital ration for Allied troops in the WWI trenches.','Son café soluble est devenu un incontournable des rations militaires dès la Première Guerre mondiale.'],
  ['hard','food','What gives red velvet cake its original reddish-brown hue in pre-food-colouring 19th-century recipes?','Avant les colorants, quelle réaction chimique donnait sa teinte brun-rouge au gâteau Red Velvet ?',['Non-alkalised cocoa reacting with buttermilk & vinegar','Beetroot juice','Pomegranate syrup','Hibiscus tea'],['Cacao brut réagissant avec le babeurre acide et le vinaigre','Jus de betterave','Sirop de grenade','Infusion d’hibiscus'],'Natural anthocyanins in raw cocoa powder turn reddish when mixed with acidic buttermilk and vinegar!','Les anthocyanes naturels du cacao non alcalinisé rougissent au contact de l’acidité du babeurre !'],

  // ==================== NICHE (36) ====================
  ['niche','general','What is the official national animal of Scotland?','Quel est l’animal national officiel de l’Écosse ?',['Unicorn','Highland Cow','Red Deer','Golden Eagle'],['La licorne','La vache Highland','Le cerf élaphe','L’aigle royal'],'Adopted on Scottish royal coats of arms in the late 1300s because folklore said only a unicorn could tame a lion!','Choisie au XIVe siècle car le folklore affirmait que seule la licorne pouvait rivaliser avec le lion anglais !'],
  ['niche','general','In 1932, Australia deployed soldiers armed with Lewis machine guns against 20,000 birds in what real military operation?','En 1932, contre quels oiseaux l’armée australienne a-t-elle mené une véritable opération militaire à la mitrailleuse ?',['The Great Emu War','The Cassowary Campaign','The Magpie Siege','The Cockatoo Blockade'],['La Grande Guerre des Émeus','La Campagne des Casoars','Le Siège des Pies','Le Blocus des Cacatoès'],'The emus outmanoeuvred the trucks and won — Major Meredith joked they could face machine-gun fire with the invulnerability of tanks!','Les émeus ont esquivé les tirs et remporté la victoire face aux militaires !'],
  ['niche','general','What was the original product sold by Nintendo when Fusajiro Yamauchi founded it in Kyoto in 1889?','Quel était le tout premier produit vendu par Nintendo lors de sa fondation à Kyoto en 1889 ?',['Handmade Hanafuda playing cards','Wooden spinning tops','Silk umbrellas','Matchboxes'],['Des cartes à jouer Hanafuda peintes à la main','Des toupies en bois','Des ombrelles en soie','Des boîtes d’allumettes'],'Nintendo still manufactures traditional Hanafuda flower cards in Japan more than 135 years later!','Plus de 135 ans après, Nintendo fabrique encore des jeux de cartes Hanafuda au Japon !'],
  ['niche','general','Why do London’s Savoy Court cars drive on the RIGHT-hand side of the road — the only street in Britain to do so?','Pourquoi Savoy Court, devant l’hôtel Savoy à Londres, est-elle l’unique rue britannique où l’on roule à DROITE ?',['So theatre-goers in horse carriages could step out straight onto the theatre kerb','Because it is technically French embassy territory','Due to a 1920s typographical error in Parliament','To align with an underground sewer vault'],['Pour que les passagers des fiacres descendent directement côté théâtre sans contourner la voiture','Car le terrain appartenait à l’ambassade de France','À cause d’une coquille dans une loi de 1924','Pour éviter une voûte souterraine fragile'],'An 1902 Act of Parliament let cabs keep right with a 25-foot turning circle so ladies didn’t step into muddy horses!','Un texte du Parlement de 1902 a officialisé cet usage hérité des calèches se rendant au Savoy Theatre !'],
  ['niche','general','What is the Plastic/Metal tip at the end of a shoelace called?','Comment s’appelle le petit embout rigide au bout d’un lacet de chaussure ?',['Aglet','Ferrule','Grommet','Pintle'],['Un aglet (ou ferlet)','Une virole','Un œillet','Un gond'],'The word comes from Old French aguillette ("little needle")!','Le mot anglais aglet vient directement de l’ancien français aguillette (petite aiguille) !'],
  ['niche','general','In London slang & banking history, which famous clock bell actually weighs 13.7 tonnes inside Elizabeth Tower?','Que désigne strictement le nom « Big Ben » à Londres ?',['Big Ben is strictly the Great Bell, not the tower','The clock hands','The four chimes','The pendulum'],['Uniquement la grande cloche de 13,7 tonnes (et non la tour)','Les aiguilles de l’horloge','L’ensemble du carillon','Le balancier'],'Big Ben cracked two months after installation in 1859 — they rotated it a quarter-turn and chipped out the crack, giving its distinct E-natural chime!','Fêlée dès 1859, la cloche a été tournée d’un quart de tour, ce qui lui donne son timbre si particulier !'],
  ['niche','pop','In Monty Python and the Holy Grail, why do King Arthur and his knights clap coconut halves together instead of riding real horses?','Dans Monty Python : Sacré Graal !, pourquoi le roi Arthur utilise-t-il des noix de coco au lieu de vrais chevaux ?',['Their tiny £229,000 film budget genuinely couldn’t afford horses','A horse bit John Cleese on Day 1','Scottish rain flooded the stables','The BBC banned animals on set'],['Leur minuscule budget ne permettait réellement pas de louer des chevaux','Un cheval avait mordu John Cleese le premier jour','Les écuries écossaises étaient inondées','Une grève bloquait les dresseurs'],'Funded partly by Pink Floyd, Led Zeppelin, and Elton John, they couldn’t afford horses so they turned the problem into one of cinema’s greatest sight gags!','Financé en partie par Pink Floyd et Led Zeppelin, le film manquait d’argent pour des chevaux et en a fait un gag légendaire !'],
  ['niche','pop','What unexpected job did actor Harrison Ford work to pay the bills right when George Lucas asked him to read lines for Star Wars?','Quel métier artisanal Harrison Ford exerçait-il à Hollywood quand George Lucas lui a fait lire les répliques de Han Solo ?',['Carpenter building cabinets for film directors','Nightclub bouncer','Pizza delivery driver','Zoo groundskeeper'],['Menuisier-charpentier chez des réalisateurs','Videur de boîte de nuit','Livreur de pizzas','Jardinier au zoo'],'Ford was installing a door at Francis Ford Coppola’s studio office when Lucas asked him to help audition other actors!','Il posait justement une porte dans les bureaux du studio quand George Lucas lui a proposé de donner la réplique aux candidats !'],
  ['niche','pop','Which classic arcade game caused such a national shortage of 100-yen coins in Japan in 1978 that the Bank of Japan tripled coin production?','Quel jeu d’arcade de 1978 aurait provoqué une pénurie de pièces de 100 yens au Japon ?',['Space Invaders','Donkey Kong','Galaxian','Pong'],['Space Invaders','Donkey Kong','Galaxian','Pong'],'Taito built over 300,000 Space Invaders cabinets in Japan inside a single year!','Plus de 300 000 bornes Space Invaders ont envahi cafés et salles de jeux japonais en un an !'],
  ['niche','pop','In Toto’s song "Africa", how did songwriter David Paich pick the line about Kilimanjaro rising above the Serengeti?','Quelle petite erreur géographique célèbre se cache dans les paroles d’Africa du groupe Toto ?',['Kilimanjaro is actually over 200 miles away from the Serengeti','Kilimanjaro is in Uganda','The Serengeti is a rainforest','He originally sang Kalahari'],['Le Kilimandjaro se trouve en réalité à plus de 300 km du Serengeti','Le Kilimandjaro est en Ouganda','Le Serengeti est une île','Le texte original parlait du Sahara'],'Paich had never been to Africa when writing it in 1981 — he got inspired watching a late-night documentary!','Le claviériste David Paich n’avait jamais mis les pieds en Afrique en écrivant ce tube en 1981 !'],
  ['niche','pop','What instrument gives the Beach Boys’ "Good Vibrations" its eerie sci-fi wailing sound (actually an electro-theremin)?','Quel type d’instrument électronique produit le son planant de science-fiction sur Good Vibrations des Beach Boys ?',['Electro-Theremin (Tannerin)','Mellotron','Ondes Martenot','Stylophone'],['Un électro-thérémine (Tannerin)','Un mellotron','Les ondes Martenot','Un stylophone'],'Paul Tanner built a sliding-knob version of the theremin because playing a pure antenna theremin in tune in a studio was notoriously tricky!','Le musicien Paul Tanner utilisait un curseur mécanique pour jouer juste plus facilement qu’avec les antennes d’un thérémine classique !'],
  ['niche','pop','Which Oscar-winning film features only around 1,000 words of spoken dialogue by its title lead across 2 hours — wait: in WALL-E, how long before humans speak regular dialogue scenes?','Dans le film Pixar WALL-E, combien de temps s’écoule environ avant la première vraie scène de dialogue humain ?',['Nearly 40 minutes','12 minutes','65 minutes','5 minutes'],['Près de 40 minutes','12 minutes','65 minutes','5 minutes'],'Sound designer Ben Burtt crafted WALL-E’s entire vocabulary from servo motors, hand-cranked generators, and his own modulated voice.','Le bruiteur Ben Burtt (créateur de R2-D2) a raconté tout le premier acte quasiment sans paroles humaines.'],
  ['niche','science','Wombats are the only animals on Earth known to produce droppings in what geometric shape?','Quelle est la particularité géométrique unique au monde des crottes de wombat ?',['Cubes','Pyramids','Flat discs','Hexagonal prisms'],['Des cubes','Des pyramides','Des disques plats','Des étoiles'],'Scientists won an Ig Nobel Prize in 2019 for discovering elastic grooves in wombat intestines mould cube-shaped poop so it doesn’t roll off rocks!','Une équipe a reçu un prix Ig-Nobel en 2019 en expliquant comment leur intestin moule des cubes qui ne roulent pas lorsqu’ils marquent leur territoire !'],
  ['niche','science','On Venus, which takes longer: one full rotation on its axis (a sidereal Venusian day) or one full orbit around the Sun (a Venusian year)?','Sur Vénus, qu’est-ce qui dure le plus longtemps : sa rotation complète sur elle-même (jour sidéral) ou son orbite autour du Soleil (année) ?',['Its sidereal day (243 Earth days vs 225-day year!)','Its year','They are locked identically','Its day is only 9 hours'],['Sa rotation sidérale (243 jours terrestres contre 225 pour son année !)','Son année','Elles sont strictement identiques','Sa rotation ne dure que 9 heures'],'Venus spins backwards (retrograde) so slowly that one full spin takes 18 Earth days longer than orbiting the Sun!','Vénus tourne à l’envers et si lentement qu’un tour complet sur son axe dépasse la durée de son année !'],
  ['niche','science','Why are flamingoes actually pink instead of grey-white like their chicks?','Pourquoi les flamants roses deviennent-ils roses alors qu’ils naissent gris-blanc ?',['Carotenoid pigments in the brine shrimp & algae they eat','Iron-rich volcanic mud','UV radiation reacting with feather keratin','Copper in salt-lake water'],['Les pigments caroténoïdes des algues et petits crustacés qu’ils mangent','La boue volcanique riche en fer','Les rayons UV sur leurs plumes','Le cuivre des lacs salés'],'Like carrots and salmon, beta-carotene and canthaxanthin dye their feathers from the inside out!','Comme pour le saumon, ce sont les pigments caroténoïdes de leur alimentation qui colorent leur plumage !'],
  ['niche','science','Sharks existed on Earth before which of the following evolved?','Les requins peuplaient déjà les océans avant l’apparition sur Terre de laquelle de ces choses ?',['Both trees AND Saturn’s rings!','Only dinosaurs','Only flowering grass','Neither'],['Les arbres ET les anneaux de Saturne !','Uniquement les humains','Uniquement les mammifères','Uniquement les oiseaux'],'Fossil scales show shark ancestors swam ~450 million years ago — ~60 million years before the earliest true trees (Archaeopteris)!','Les premiers requins remontent à plus de 400 millions d’années, bien avant les premiers arbres forestiers !'],
  ['niche','science','What bizarre defence mechanism does the Texas horned lizard use when cornered by coyotes?','Quel mécanisme de défense stupéfiant le lézard à cornes du Texas utilise-t-il face à un prédateur ?',['Squirts a stream of blood from its eyes up to 1.5 metres','Detaches and explodes its tail','Inflates into a floating sphere','Mimics a rattlesnake rattle with its ribs'],['Il projette un jet de sang par les yeux jusqu’à 1,5 mètre','Il gonfle comme un ballon volant','Il imite le cri d’un aigle','Il devient totalement transparent'],'Compounds in its blood taste foul specifically to canines like wolves, foxes, and dogs!','Ce jet contient des substances au goût répulsif spécialement pour les canidés !'],
  ['niche','science','If you folded a standard 0.1mm sheet of paper in half 42 times, roughly how thick would the stack reach?','Si l’on pouvait plier une feuille de papier de 0,1 mm en deux 42 fois, quelle hauteur atteindrait l’épaisseur obtenue ?',['Past the Moon (~439,800 km!)','Height of Eiffel Tower','Top of Mount Everest','Halfway across the Atlantic'],['Au-delà de la Lune (~439 800 km !)','La hauteur de la tour Eiffel','Le sommet de l’Everest','La largeur de la Manche'],'0.1mm × 2^42 equals 439,804 kilometres — exponential growth is wild!','0,1 mm multiplié par 2 puissance 42 dépasse les 384 400 km qui nous séparent de la Lune !'],
  ['niche','world','Which two countries share the longest continuous international land border with France?','Avec quel pays la France partage-t-elle sa plus longue frontière terrestre ?',['Brazil (via French Guiana - 730 km!)','Spain','Belgium','Germany'],['Le Brésil (730 km via la Guyane !)','L’Espagne','La Belgique','L’Allemagne'],'French Guiana’s 730 km jungle border with Brazil beats France’s 623 km border with Spain and 620 km border with Belgium!','Les 730 km de frontière entre la Guyane française et le Brésil dépassent les frontières avec l’Espagne (623 km) et la Belgique (620 km) !'],
  ['niche','world','Between 1912 and 1948, alongside athletics and swimming, you could genuinely win Olympic gold medals in what?','Entre 1912 et 1948, dans quelles disciplines artistiques pouvait-on réellement remporter une médaille olympique ?',['Architecture, Painting, Literature, Sculpture & Music','Chess & Bridge','Ballroom Dancing & Cooking','Hot-Air Ballooning & Fishing'],['Architecture, Peinture, Littérature, Sculpture et Musique','Échecs et Bridge','Cuisine et Pâtisserie','Pêche à la ligne'],'Baron Pierre de Coubertin himself won a 1912 Olympic Gold Medal for Literature under a pseudonym!','Pierre de Coubertin lui-même a remporté l’or olympique en littérature en 1912 sous pseudonyme !'],
  ['niche','world','For nearly 50 years until 2022, Canada and Denmark waged a polite "Whisky War" over barren Hans Island by doing what?','Pendant près de 50 ans sur l’île Hans, comment le Canada et le Danemark ont-ils mené leur « guerre du whisky » ?',['Swapping flags and leaving a bottle of Canadian whisky or Danish schnapps','Playing an annual ice-hockey match','Mailing each other parking tickets','Painting rocks red and white'],['En remplaçant le drapeau adverse et en laissant une bouteille de whisky ou de schnaps','En jouant un match annuel de curling','En s’envoyant des contraventions par courrier','En déplaçant une borne de trois mètres'],'In June 2022 they peacefully split the Arctic rock in half, unexpectedly giving Canada and Europe (Greenland/Denmark) a land border!','En 2022, les deux pays ont partagé l’îlot en deux, créant une frontière terrestre entre le Canada et le Royaume du Danemark !'],
  ['niche','world','In 1814, nine people died in central London after a giant vat ruptured and flooded Tottenham Court Road with 1.4 million litres of what?','En 1814 à Londres, l’explosion d’une cuve géante a inondé tout un quartier avec plus d’un million de litres de quoi ?',['Porter beer (The London Beer Flood)','Hot treacle','whale oil','Vinegar'],['De bière brune (London Beer Flood)','De mélasse chaude','De vinaigre de malt','De soupe de pois'],'A 22-foot wooden fermentation vat at Meux & Co’s Horse Shoe Brewery burst, sending a 15-foot wave of porter down the street!','Une cuve de 6 mètres de haut de la brasserie Meux a cédé, déclenchant une vague de bière de plus de 4 mètres !'],
  ['niche','world','Which tiny town in Wales holds the longest official place name in Europe at 58 letters?','Combien de lettres compte le nom gallois complet du village de Llanfairpwll... au Pays de Galles, le plus long d’Europe ?',['58 letters (Llanfairpwllgwyngyll...)','44 letters','72 letters','39 letters'],['58 lettres (Llanfairpwllgwyngyll...)','44 lettres','72 lettres','39 lettres'],'Locals lengthened the station sign in the 1860s as a brilliant Victorian publicity stunt to attract railway tourists!','Le nom a été rallongé dans les années 1860 sur le quai de la gare pour attirer les touristes curieux !'],
  ['niche','world','Cleopatra VII lived closer in time to the 1969 Apollo 11 Moon Landing than to the construction of what?','Cléopâtre a vécu plus près dans le temps des premiers pas sur la Lune (1969) que de la construction de quel monument ?',['The Great Pyramid of Giza','The Colosseum in Rome','Hadrian’s Wall','Angkor Wat'],['La Grande Pyramide de Gizeh','Le Colisée de Rome','Le mur d’Hadrien','Angkor Vat'],'Khufu’s Great Pyramid (~2560 BC) was built ~2,530 years before Cleopatra’s death (30 BC), whereas Apollo 11 was 1,999 years after!','La Grande Pyramide (~2560 av. J.-C.) précédait Cléopâtre de plus de 2 500 ans, contre 1 999 ans jusqu’à Apollo 11 !'],
  ['niche','sport','At the 1904 St. Louis Olympic marathon, winner Thomas Hicks crossed the line after trainers gave him raw eggs, brandy, and doses of what poison?','Lors du marathon olympique délirant de Saint-Louis en 1904, quelle substance toxique les entraîneurs du vainqueur Thomas Hicks lui ont-ils injectée comme stimulant ?',['Strychnine (rat poison!)','Arsenic','Mercury','Belladonna'],['De la strychnine (mort-aux-rats !)','De l’arsenic','Du mercure','De la cigüe'],'Another runner hitched a ride in a car, a third took a nap after eating rotten apples in an orchard, and only 14 of 32 finished!','Dans cette même course rocambolesque, un autre coureur a triché en voiture et un troisième a fait une sieste après avoir mangé des pommes !'],
  ['niche','sport','Why are tennis scores counted 15, 30, 40 instead of 1, 2, 3?','Quelle est l’explication historique la plus répandue du comptage 15, 30, 40 au tennis ?',['Quarter-hands on a medieval French jeu de paume clock face (45 shortened to 40)','Tax brackets in 16th-century Paris','Distances in yards from the net','King Henry VIII’s waist measurements'],['Les quarts d’un cadran d’horloge de jeu de paume (15, 30, 45 abrégé en 40)','Les tarifs des paris royaux à Paris','La distance en pas depuis le filet','L’âge des quatre fils du roi'],'Moving a clock hand 15, 30, 45, 60 marked the four points, and "quarante-cinq" got shortened in speech to "quarante" (40) for deuce rollback!','On avançait l’aiguille de 15 en 15 sur un cadran de 60, « quarante-cinq » ayant été raccourci oralement en « quarante » !'],
  ['niche','sport','In 1923 at Belmont Park, jockey Frank Hayes became the only jockey in history to win a horse race despite what happening mid-race?','En 1923 sur l’hippodrome de Belmont Park, pourquoi la victoire du jockey Frank Hayes est-elle restée unique dans l’histoire du sport ?',['He suffered a fatal heart attack mid-race and stayed in the saddle across the finish!','His horse ran backwards','He lost both stirrups and rode standing up','He accidentally rode the wrong horse'],['Il est décédé d’une crise cardiaque à mi-parcours mais est resté en selle jusqu’à la ligne d’arrivée !','Son cheval a couru sans bride','Il a perdu ses bottes au départ','Un brouillard total cachait la piste'],'His 20-1 outsider horse was hauntingly named "Sweet Kiss" and never raced again afterwards.','Son cheval, un outsider à 20 contre 1 nommé Sweet Kiss, a franchi la ligne en tête avec lui en selle.'],
  ['niche','sport','In professional table tennis, why did the ITTF increase ball diameter from 38mm to 40mm after the 2000 Sydney Olympics?','Pourquoi la fédération internationale de tennis de table a-t-elle agrandi la balle de 38 mm à 40 mm en l’an 2000 ?',['To increase air drag and slow rallies down so TV audiences could actually see the ball!','To stop balls getting swallowed','Because 38mm moulds went out of patent','To make the bounce louder on radio'],['Pour ralentir légèrement la balle grâce à la résistance de l’air afin qu’on la voie mieux à la télévision !','Pour éviter que la balle ne se fende','Car l’usine historique avait brûlé','Pour augmenter le bruit sur la table'],'At 38mm, smashes exceeded 110 km/h over a 2.74m table, making points almost invisible on standard-definition TVs!','Avec 38 mm, les smashs étaient devenus quasi invisibles sur les téléviseurs de l’époque !'],
  ['niche','sport','In Monopoly’s World Championships, statistically which single property square is landed on most often across a full match?','Au Monopoly, quelle est statistiquement la case propriété (hors Prison) sur laquelle les joueurs tombent le plus souvent ?',['Trafalgar Square (Illinois Avenue - red, 24th square)','Mayfair (Boardwalk)','Old Kent Road',' Vine Street'],['Trafalgar Square / Avenue Henri-Martin (case rouge n°24)','Mayfair / Rue de la Paix','Whitechapel / Boulevard de Belleville','King’s Cross / Gare Montparnasse'],'Because players constantly exit Jail (square 10) and roll 7s (the most probable 2-dice sum), the Orange & Red corner gets hammered!','Les sorties fréquentes de prison (case 10) combinées aux jets de dés les plus probables (6, 7, 8) favorisent massivement les cases orange et rouges !'],
  ['niche','sport','Which unusual Olympic event held only once in Paris 1900 involved shooting live birds (later banned forever)?','Quelle épreuve insolite a réellement figuré au programme officiel des Jeux olympiques de Paris 1900 ?',['Underwater obstacle-course swimming (swimming under boats & poles!)','Blindfolded archery','Tandem unicycle jousting',' Stilts marathon'],['Le 200 mètres nage avec obstacles (grimper sur une barque et plonger sous une autre !)','Le tir à l’arc les yeux bandés','La course d’échasses','Le saut à ski sur herbe'],'Held in the River Seine, swimmers had to climb over a pole, scramble over a row of boats, and swim underneath another row of boats!','Disputée dans la Seine, l’épreuve imposait d’escalader une rangée de barques puis de nager sous une seconde rangée !'],
  ['niche','food','Why do British packs of salt & vinegar crisps (led by Walkers) wear GREEN packets while most other brands wear BLUE for salt & vinegar and GREEN for cheese & onion?','Chez le géant britannique des chips Walkers, quelle couleur de paquet correspond à « Cheese & Onion » (Fromage & Oignon), à rebours des autres marques ?',['Walkers always used Blue for Cheese & Onion and Green for Salt & Vinegar since 1954!','A 1988 factory ink mix-up','EU packaging law','To help colour-blind shoppers'],['Bleu pour Fromage & Oignon et Vert pour Sel & Vinaigre (depuis 1954) !','Violet et Noir','Rouge et Jaune','Orange et Blanc'],'Despite a widespread urban myth that Walkers swapped them in the 1980s, Walkers confirms their colours never changed — Golden Wonder simply used the opposite!','Contrairement à une tenace légende urbaine britannique parlant d’une inversion dans les années 80, Walkers a toujours gardé ces couleurs depuis 1954 !'],
  ['niche','food','Under UK VAT tax law, how did McVitie’s famously prove in a 1991 tribunal that Jaffa Cakes are tax-free CAKES rather than chocolate-covered BISCUITS?','En 1991 devant un tribunal fiscal britannique, comment McVitie’s a-t-il prouvé que les Jaffa Cakes sont des gâteaux (exonérés de TVA) et non des biscuits ?',['Baked a giant Jaffa Cake and showed they go HARD when stale (cakes harden; biscuits go soft!)','Measured the exact orange-to-chocolate weight ratio','Brought Queen Elizabeth II’s head chef to testify','Showed people eat them with forks'],['En montrant qu’en rassissant ils durcissent comme un gâteau, alors qu’un biscuit ramollit !','En pesant le ratio exact chocolat/orange','En faisant témoigner le pâtissier royal','En prouvant qu’ils se mangent à la petite cuillère'],'That stale-texture test saved McVitie’s millions of pounds a year in 20% VAT!','McVitie’s a même cuit un Jaffa Cake géant au tribunal pour démontrer sa texture de génoise, économisant des millions de livres de TVA !'],
  ['niche','food','Before becoming a sweet purple root-beer/candy staple, what were carrots’ main cultivated colours before 17th-century Dutch growers popularised orange ones?','De quelles couleurs étaient majoritairement les carottes cultivées avant que les horticulteurs néerlandais ne popularisent la carotte orange au XVIIe siècle ?',['Purple, yellow, and white','Bright blue and green','Jet black only','Crimson and silver'],['Violettes, jaunes et blanches','Bleues et vertes','Uniquement noires','Grises et roses'],'Wild and medieval cultivated carrots from Afghanistan/Persia were mostly purple or yellow until Dutch breeders selected beta-carotene-rich orange strains!','Les carottes anciennes d’Asie centrale étaient surtout violettes ou jaunes avant la sélection de variétés riches en bêta-carotène aux Pays-Bas !'],
  ['niche','food','Why does eating fresh pineapple make your tongue tingle or feel slightly sore?','Pourquoi l’ananas frais picote-t-il la langue lorsqu’on en mange beaucoup ?',['It contains bromelain, a protein-digesting enzyme literally breaking down mouth proteins!','Microscopic silica thorns','Citric acid crystals','Histamine spores'],['Il contient de la bromélaïne, une enzyme qui digère littéralement les protéines de surface !','De l’acide formique','Du piment naturel','Du sel volcanique'],'Cooking or canning pineapple destroys bromelain, which is why tinned pineapple doesn’t tingle and works safely in jelly!','La cuisson détruit la bromélaïne, raison pour laquelle l’ananas en boîte ou rôti ne pique plus du tout !'],
  ['niche','food','Which beloved fizzy Scottish drink consistently outsells Coca-Cola in Scotland (making Scotland one of the very few places on Earth where Coke isn’t #1)?','Quelle boisson gazeuse orange écossaise rivalise historiquement avec Coca-Cola en tête des ventes en Écosse ?',['Irn-Bru','Tizer','Dandelion & Burdock','Vimto'],['Irn-Bru','Tizer','Vimto','Lucozade'],'Originally launched in 1901 as Iron Brew ("Made in Scotland from Girders"), only three people alive know its secret 32-flavour recipe!','Lancée en 1901 avec le slogan humoristique « Fabriquée en Écosse à partir de poutrelles métalliques », sa recette de 32 arômes reste secrète !'],
  ['niche','food','Which popular cheese has holes ("eyes") that started shrinking in the 2000s because modern Swiss milking buckets became TOO clean?','Pourquoi les trous de l’Emmental suisse ont-ils mystérieusement rétréci dans les années 2000 avant que les scientifiques n’en trouvent la cause ?',['Microscopic hay dust particles in traditional buckets actually nucleated the CO2 bubbles!','Cows switched to indoor winter silage','Higher Alpine temperatures','Pasteurisation killed the rind yeast'],['Le lait était devenu trop filtré : ce sont de microscopiques particules de foin qui servent de germes aux bulles de gaz !','Les vaches buvaient une eau trop froide','L’altitude des caves avait changé','Le sel utilisé était trop fin'],'Agroscope researchers in 2015 proved tiny hay microparticles trap fermentation gas to form the classic Emmental holes!','En 2015, l’institut suisse Agroscope a prouvé que d’infimes poussières de foin servaient de point de départ à la formation des célèbres trous !'],
];

const QUESTION_BANK = RAW_BANK.map((row, idx) => ({
  id: `q_${idx}`,
  difficulty: row[0],
  category: row[1],
  q: { en: row[2], fr: row[3] },
  opts: { en: row[4], fr: row[5] }, // index 0 is canonical correct before shuffling
  fact: { en: row[6], fr: row[7] },
}));

/* ============================================================================
 *  PERSISTENT ANTI-REPEAT SHUFFLE QUEUE
 * ========================================================================== */
const QUEUE_KEY = 'boardroom_trivia_queue_v1';

function drawQuestionsFromPool(allowedDiffs, allowedCats, count) {
  const diffSet = new Set(allowedDiffs.length ? allowedDiffs : DIFF_KEYS);
  const catSet = new Set(allowedCats.length ? allowedCats : CAT_KEYS);
  const pool = QUESTION_BANK.filter((q) => diffSet.has(q.difficulty) && catSet.has(q.category));
  const usablePool = pool.length > 0 ? pool : QUESTION_BANK;

  let seenIds = [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) seenIds = parsed;
    }
  } catch {
    seenIds = [];
  }

  const seenSet = new Set(seenIds);
  let fresh = usablePool.filter((q) => !seenSet.has(q.id));
  if (fresh.length < count) {
    // Reset seen history for ids in this pool so we never run dry
    const poolIdSet = new Set(usablePool.map((q) => q.id));
    seenIds = seenIds.filter((id) => !poolIdSet.has(id));
    fresh = [...usablePool];
  }

  // Fisher-Yates shuffle
  const shuffled = [...fresh];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const picked = shuffled.slice(0, count);
  const nextSeen = [...seenIds, ...picked.map((q) => q.id)].slice(-220);
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(nextSeen));
  } catch {
    // Ignore
  }

  // For each picked question, randomize option permutation [0,1,2,3]
  return picked.map((q) => {
    const perm = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    const correctDisplayIdx = perm.indexOf(0);
    return {
      id: q.id,
      difficulty: q.difficulty,
      category: q.category,
      q: q.q,
      optionsEn: perm.map((idx) => q.opts.en[idx]),
      optionsFr: perm.map((idx) => q.opts.fr[idx]),
      correctIdx: correctDisplayIdx,
      fact: q.fact,
    };
  });
}

/* ============================================================================
 *  WEB AUDIO SFX
 * ========================================================================== */
function useTriviaSfx() {
  const [muted, setMuted] = useState(false);
  const ctxRef = useRef(null);

  const play = useCallback(
    (kind) => {
      if (muted) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const now = ctx.currentTime;

        if (kind === 'lock') {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(540, now);
          o.frequency.exponentialRampToValueAtTime(760, now + 0.08);
          g.gain.setValueAtTime(0.1, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
          o.connect(g); g.connect(ctx.destination);
          o.start(now); o.stop(now + 0.11);
        } else if (kind === 'reveal') {
          [440, 554.37, 659.25].forEach((f, i) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(f, now + i * 0.07);
            g.gain.setValueAtTime(0.11, now + i * 0.07);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + i * 0.07); o.stop(now + i * 0.07 + 0.24);
          });
        } else if (kind === 'win') {
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(f, now + i * 0.09);
            g.gain.setValueAtTime(0.12, now + i * 0.09);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.3);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.32);
          });
        }
      } catch {
        // Ignore
      }
    },
    [muted]
  );

  return { muted, setMuted, play };
}

function fmt(str, vars = {}) {
  return String(str || '').replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
  );
}

function sanitizeKey(s) {
  return String(s || '').trim().replace(/[.#$/[\]]/g, '_');
}

/* ============================================================================
 *  SCOPED STYLES (Boardroom Classic Pine & Ochre - Zero-Scroll 14" Fit)
 * ========================================================================== */
const STYLES = `
.trv-root {
  min-height: 100%;
  width: 100%;
  background-color: #14453a;
  background-image: radial-gradient(rgba(17, 19, 18, 0.22) 1.1px, transparent 1.1px);
  background-size: 9px 9px;
  color: #f4ebd9;
  font-family: 'Outfit', system-ui, -apple-system, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.trv-root * { box-sizing: border-box; }
.trv-host {
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  padding: 8px 16px 12px;
  gap: 10px;
}
.trv-phone {
  max-width: 500px;
  margin: 0 auto;
  padding: 10px 14px 24px;
  gap: 10px;
}
.trv-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: #0d3129;
  border: 2.5px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  border-radius: 4px;
  padding: 6px 13px;
  flex-shrink: 0;
}
.trv-strip-left, .trv-strip-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.trv-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  font-size: 0.8rem;
  font-weight: 800;
}
.trv-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 9px 16px;
  border-radius: 4px;
  border: 2.5px solid #111312;
  background: #e59f3c;
  color: #111312;
  font-weight: 900;
  font-size: 0.9rem;
  cursor: pointer;
  box-shadow: 3px 3px 0 #111312;
}
.trv-btn:active:not(:disabled) { transform: translate(1px, 1px); box-shadow: 2px 2px 0 #111312; }
.trv-btn:disabled { opacity: 0.48; cursor: not-allowed; }
.trv-btn-cream { background: #f4ebd9; color: #111312; }
.trv-btn-mint { background: #2ec4b6; color: #111312; }
.trv-btn-sm { padding: 5px 10px; font-size: 0.78rem; box-shadow: 2px 2px 0 #111312; }

.trv-paper {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  box-shadow: 5px 5px 0 #111312;
  border-radius: 4px;
  padding: 16px 20px;
}
.trv-dark {
  background: #0d3129;
  color: #f4ebd9;
  border: 2.5px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 13px 16px;
}

/* Multi-Select Chip Toggle (Hitster decade style!) */
.trv-chip-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.trv-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 4px;
  border: 2.5px solid #111312;
  background: #14453a;
  color: #c7d6ce;
  font-weight: 800;
  font-size: 0.88rem;
  cursor: pointer;
  box-shadow: 2px 2px 0 #111312;
  opacity: 0.72;
}
.trv-chip.active {
  background: #f4ebd9;
  color: #111312;
  opacity: 1;
  box-shadow: 3px 3px 0 #111312;
}
.trv-chip-dot {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1.5px solid #111312;
}

/* Question & 2x2 Options Stage */
.trv-main-wrap {
  flex: 1;
  min-height: 0;
  max-width: 1280px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
}
.trv-q-text {
  font-family: 'Space Grotesk', sans-serif;
  font-size: clamp(1.25rem, 2.2vw, 1.78rem);
  font-weight: 700;
  line-height: 1.24;
  margin: 0;
  color: #111312;
}
.trv-opts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.trv-opt-card {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 13px 16px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  text-align: left;
}
.trv-opt-card:nth-child(odd) { transform: rotate(-0.5deg); }
.trv-opt-card:nth-child(even) { transform: rotate(0.5deg); }
.trv-opt-card.correct {
  background: #2ec4b6;
  color: #111312;
  outline: 3px solid #f4ebd9;
}
.trv-opt-card.dimmed {
  opacity: 0.62;
}
.trv-opt-top {
  display: flex;
  align-items: center;
  gap: 11px;
}
.trv-letter {
  width: 34px;
  height: 34px;
  border-radius: 4px;
  background: #111312;
  color: #e59f3c;
  font-family: 'Space Grotesk', monospace;
  font-weight: 900;
  font-size: 1.05rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.trv-opt-card.correct .trv-letter { color: #2ec4b6; }
.trv-opt-label {
  font-weight: 800;
  font-size: clamp(0.98rem, 1.5vw, 1.16rem);
  line-height: 1.25;
}
.trv-voters {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.trv-voter-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: 3px;
  background: #111312;
  color: #f4ebd9;
  font-size: 0.74rem;
  font-weight: 800;
}

/* 2-Column Reveal Layout (fits 100% inside 722px) */
.trv-reveal-cols {
  flex: 1;
  min-height: 0;
  max-width: 1320px;
  width: 100%;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 14px;
  align-items: stretch;
}
.trv-standings-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.trv-rank-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 10px;
  border-radius: 4px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  font-weight: 800;
  font-size: 0.88rem;
}
.trv-phone-opt-btn {
  width: 100%;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  border-radius: 4px;
  padding: 13px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  font-weight: 800;
  font-size: 1rem;
  cursor: pointer;
}
.trv-phone-opt-btn:active { transform: translate(1px, 1px); box-shadow: 2px 2px 0 #111312; }
.trv-reactions-row { display: flex; justify-content: center; width: 100%; margin-top: 8px; }
`;

/* ============================================================================
 *  MAIN COMPONENT
 * ========================================================================== */
export default function Trivia({
  role,
  roomCode,
  players = [],
  me,
  settings = {},
  lang = 'en',
  onAwardPoints,
  renderReactions,
}) {
  const isHost = role === 'host';
  const myId = sanitizeKey(me?.id || me?.name || '');
  const cleanRoom = useMemo(() => sanitizeKey(roomCode || 'ROOM').toUpperCase(), [roomCode]);
  const L = UI[lang] || UI.en;

  const activePlayers = useMemo(() => {
    const seen = new Set();
    return (Array.isArray(players) ? players : [])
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

  const { muted, setMuted, play } = useTriviaSfx();
  const [gameState, setGameState] = useState(null);
  const [localPickedRound, setLocalPickedRound] = useState(-1);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const gameStateRef = useRef(null);
  const activePlayersRef = useRef(activePlayers);
  const deckRef = useRef([]); // full question list w/ correctIdx held ONLY on Host
  const answersRef = useRef({}); // pid -> { choice, ts }
  const initDoneRef = useRef(false);
  const currentGameIdRef = useRef('');
  const awardedGameIdRef = useRef('');
  const processedInboxRef = useRef(new Set());
  const timerRevealedRoundRef = useRef(-1);

  useEffect(() => { activePlayersRef.current = activePlayers; }, [activePlayers]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  const statePath = `lobbies/${cleanRoom}/games/trivia/state`;
  const inboxPath = `lobbies/${cleanRoom}/games/trivia/inbox`;

  const writeState = useCallback(
    async (next) => {
      gameStateRef.current = next;
      setGameState(next);
      if (isHost && cleanRoom) {
        await set(ref(db, statePath), sanitizeForRtdb(next)).catch(() => {});
      }
    },
    [isHost, cleanRoom, statePath]
  );

  useEffect(() => {
    if (!cleanRoom) return undefined;
    return onValue(ref(db, statePath), (snap) => {
      const val = snap.val();
      if (val) {
        gameStateRef.current = val;
        setGameState(val);
      }
    });
  }, [cleanRoom, statePath]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 300);
    return () => window.clearInterval(id);
  }, []);

  // Initialize SETUP stage on Host mount using settings.difficulties
  const openSetup = useCallback(async () => {
    if (!isHost || !cleanRoom) return;
    const initDiffs =
      Array.isArray(settings?.difficulties) && settings.difficulties.length > 0
        ? settings.difficulties.filter((d) => DIFF_KEYS.includes(d))
        : [...DIFF_KEYS];
    const gid = `trv_${Date.now()}`;
    currentGameIdRef.current = gid;
    processedInboxRef.current = new Set();
    await remove(ref(db, inboxPath)).catch(() => {});

    await writeState({
      gameId: gid,
      phase: 'SETUP',
      difficulties: initDiffs.length ? initDiffs : [...DIFF_KEYS],
      categories: [...CAT_KEYS],
      totalRounds: Number(settings?.rounds) || 10,
      timerSeconds: Number(settings?.timerSeconds) || 20,
      roundIndex: 0,
      currentCard: null,
      endsAt: 0,
      lockedIds: {},
      reveal: null,
      scores: {},
      streaks: {},
      bestStreaks: {},
    });
  }, [isHost, cleanRoom, settings, inboxPath, writeState]);

  useEffect(() => {
    if (!isHost || !cleanRoom || initDoneRef.current) return;
    initDoneRef.current = true;
    openSetup();
  }, [isHost, cleanRoom, openSetup]);

  const dealQuestion = useCallback(
    async (st, rIdx, deck) => {
      const q = deck[rIdx];
      answersRef.current = {};
      timerRevealedRoundRef.current = -1;
      const timerSec = Number(st.timerSeconds) || 20;
      const startedAt = Date.now();
      await writeState({
        ...st,
        phase: 'QUESTION',
        roundIndex: rIdx,
        startedAt,
        endsAt: startedAt + timerSec * 1000,
        lockedIds: {},
        reveal: null,
        // Spoiler-free public card (no correctIdx!)
        currentCard: {
          difficulty: q.difficulty,
          category: q.category,
          q: q.q,
          optionsEn: q.optionsEn,
          optionsFr: q.optionsFr,
        },
      });
    },
    [writeState]
  );

  const handleStartQuiz = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !st) return;
    const gid = `trv_${Date.now()}`;
    currentGameIdRef.current = gid;
    const deck = drawQuestionsFromPool(st.difficulties, st.categories, st.totalRounds);
    deckRef.current = deck;

    const scores = {};
    const streaks = {};
    const bestStreaks = {};
    activePlayersRef.current.forEach((p) => {
      scores[p.id] = 0;
      streaks[p.id] = 0;
      bestStreaks[p.id] = 0;
    });

    await dealQuestion({ ...st, gameId: gid, scores, streaks, bestStreaks }, 0, deck);
  }, [isHost, dealQuestion]);

  const revealRound = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !st || st.phase !== 'QUESTION') return;
    const q = deckRef.current[st.roundIndex];
    if (!q) return;

    const isFinal = st.roundIndex === st.totalRounds - 1;
    const mult = isFinal ? 2 : 1;
    const base = DIFF_BASE_PTS[q.difficulty] || 150;
    const totalMs = (Number(st.timerSeconds) || 20) * 1000;

    const nextScores = { ...(st.scores || {}) };
    const nextStreaks = { ...(st.streaks || {}) };
    const nextBest = { ...(st.bestStreaks || {}) };
    const roundGains = {};
    const choices = {};

    activePlayersRef.current.forEach((p) => {
      const ans = answersRef.current[p.id];
      if (ans && Number.isInteger(ans.choice)) {
        choices[p.id] = ans.choice;
        if (ans.choice === q.correctIdx) {
          const speedRatio = Math.max(0, Math.min(1, (st.endsAt - ans.ts) / Math.max(1, totalMs)));
          const speedBonus = Math.round(speedRatio * 50);
          const newStreak = (Number(nextStreaks[p.id]) || 0) + 1;
          nextStreaks[p.id] = newStreak;
          if (newStreak > (Number(nextBest[p.id]) || 0)) nextBest[p.id] = newStreak;
          const streakBonus = newStreak >= 2 ? Math.min(75, (newStreak - 1) * 25) : 0;
          const gained = (base + speedBonus + streakBonus) * mult;
          roundGains[p.id] = gained;
          nextScores[p.id] = (Number(nextScores[p.id]) || 0) + gained;
        } else {
          nextStreaks[p.id] = 0;
          roundGains[p.id] = 0;
        }
      } else {
        nextStreaks[p.id] = 0;
        roundGains[p.id] = 0;
      }
    });

    play('reveal');
    await writeState({
      ...st,
      phase: 'REVEAL',
      scores: nextScores,
      streaks: nextStreaks,
      bestStreaks: nextBest,
      reveal: {
        correctIdx: q.correctIdx,
        fact: q.fact,
        choices,
        roundGains,
      },
    });
  }, [isHost, play, writeState]);

  const handleNext = useCallback(async () => {
    const st = gameStateRef.current;
    if (!isHost || !st || st.phase !== 'REVEAL') return;
    if (st.roundIndex + 1 >= st.totalRounds || st.roundIndex + 1 >= deckRef.current.length) {
      play('win');
      await writeState({ ...st, phase: 'GAME_OVER' });
      return;
    }
    await dealQuestion(st, st.roundIndex + 1, deckRef.current);
  }, [isHost, play, writeState, dealQuestion]);

  // Auto-reveal on timer expiry (host only)
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'QUESTION') return;
    if (gameState.endsAt > 0 && nowMs >= gameState.endsAt) {
      if (timerRevealedRoundRef.current !== gameState.roundIndex) {
        timerRevealedRoundRef.current = gameState.roundIndex;
        revealRound();
      }
    }
  }, [isHost, gameState, nowMs, revealRound]);

  // Host Inbox Listener
  useEffect(() => {
    if (!isHost || !cleanRoom) return undefined;
    const inboxRef = ref(db, inboxPath);
    const unsub = onChildAdded(inboxRef, async (snap) => {
      const key = snap.key;
      const msg = snap.val();
      if (!key || !msg || processedInboxRef.current.has(key)) return;
      processedInboxRef.current.add(key);
      remove(ref(db, `${inboxPath}/${key}`)).catch(() => {});

      const st = gameStateRef.current;
      if (!st || st.phase !== 'QUESTION') return;
      if (Number(msg.roundIndex) !== Number(st.roundIndex)) return;

      const pid = sanitizeKey(msg.playerId);
      const choice = Number(msg.choice);
      if (!pid || ![0, 1, 2, 3].includes(choice) || answersRef.current[pid]) return;

      answersRef.current[pid] = { choice, ts: Date.now() };
      play('lock');

      const nextLocked = { ...(st.lockedIds || {}), [pid]: true };
      const connectedRoster = activePlayersRef.current.filter((p) => p.connected !== false);
      const checkList = connectedRoster.length > 0 ? connectedRoster : activePlayersRef.current;
      const allLocked = checkList.length > 0 && checkList.every((p) => Boolean(nextLocked[p.id]));

      if (allLocked) {
        gameStateRef.current = { ...st, lockedIds: nextLocked };
        await revealRound();
      } else {
        gameStateRef.current = { ...st, lockedIds: nextLocked };
        setGameState(gameStateRef.current);
        await set(ref(db, `${statePath}/lockedIds/${pid}`), true).catch(() => {});
      }
    });
    return () => unsub();
  }, [isHost, cleanRoom, inboxPath, statePath, play, revealRound]);

  // Award trophies strictly once per gameId on GAME_OVER
  useEffect(() => {
    if (!isHost || !gameState || gameState.phase !== 'GAME_OVER') return;
    const gid = gameState.gameId;
    if (!gid || gid !== currentGameIdRef.current || awardedGameIdRef.current === gid) return;
    awardedGameIdRef.current = gid;

    const ranked = [...activePlayersRef.current]
      .map((p) => ({ ...p, pts: Number(gameState.scores?.[p.id] || 0) }))
      .sort((a, b) => b.pts - a.pts);

    const podiumScale = [3, 2, 1];
    const topScore = ranked[0]?.pts || 0;
    if (topScore <= 0) return;

    const uniqueScores = [...new Set(ranked.map((r) => r.pts).filter((s) => s > 0))];
    const entries = ranked
      .filter((r) => r.pts > 0)
      .map((r) => {
        const tier = uniqueScores.indexOf(r.pts);
        const trophies = tier >= 0 && tier < 3 ? podiumScale[tier] : 0;
        return {
          name: r.name,
          color: r.color,
          points: trophies,
          win: r.pts === topScore,
        };
      })
      .filter((e) => e.points > 0);

    if (entries.length > 0 && typeof onAwardPoints === 'function') {
      onAwardPoints(entries);
    }
  }, [isHost, gameState, onAwardPoints]);

  const sendAnswer = (choiceIdx) => {
    if (!gameState || gameState.phase !== 'QUESTION' || !myId) return;
    setLocalPickedRound(gameState.roundIndex);
    push(
      ref(db, inboxPath),
      sanitizeForRtdb({
        playerId: myId,
        roundIndex: gameState.roundIndex,
        choice: choiceIdx,
        ts: Date.now(),
      })
    ).catch(() => {});
  };

  const standings = useMemo(() => {
    return [...activePlayers]
      .map((p) => ({
        ...p,
        score: Number(gameState?.scores?.[p.id] || 0),
        streak: Number(gameState?.streaks?.[p.id] || 0),
        bestStreak: Number(gameState?.bestStreaks?.[p.id] || 0),
      }))
      .sort((a, b) => b.score - a.score);
  }, [activePlayers, gameState?.scores, gameState?.streaks, gameState?.bestStreaks]);

  if (!gameState) {
    return (
      <div className={`trv-root ${isHost ? 'trv-host' : 'trv-phone'}`}>
        <style>{STYLES}</style>
        <div className="trv-paper" style={{ margin: 'auto' }}><strong>{L.title}</strong></div>
      </div>
    );
  }

  const matchingPoolSize = QUESTION_BANK.filter(
    (q) =>
      (gameState.difficulties || DIFF_KEYS).includes(q.difficulty) &&
      (gameState.categories || CAT_KEYS).includes(q.category)
  ).length;

  const toggleMulti = (field, val, allKeys) => {
    const cur = Array.isArray(gameState[field]) ? gameState[field] : allKeys;
    const has = cur.includes(val);
    if (has && cur.length <= 1) return;
    const next = has ? cur.filter((x) => x !== val) : [...cur, val];
    writeState({ ...gameState, [field]: next });
  };

  const secondsLeft =
    gameState.phase === 'QUESTION' && gameState.endsAt > 0
      ? Math.max(0, Math.ceil((gameState.endsAt - nowMs) / 1000))
      : 0;

  /* ==========================================================================
   *  PHASE 1: SETUP (HITSTER-STYLE MULTI-SELECT DIFFICULTIES & CATEGORIES)
   * ======================================================================== */
  if (gameState.phase === 'SETUP') {
    if (isHost) {
      return (
        <div className="trv-root trv-host">
          <style>{STYLES}</style>
          <div className="trv-strip">
            <div className="trv-strip-left">
              <GraduationCap size={18} color="#e59f3c" />
              <strong>{L.title}</strong>
              <span className="trv-pill" style={{ background: '#2ec4b6' }}>
                {fmt(L.poolBadge, { n: matchingPoolSize })}
              </span>
            </div>
            <div className="trv-strip-right">
              <button type="button" className="trv-btn trv-btn-sm trv-btn-cream" onClick={() => setMuted((m) => !m)}>
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
            </div>
          </div>

          <div className="trv-main-wrap" style={{ justifyContent: 'center', gap: 14 }}>
            <div className="trv-paper">
              <h2 style={{ margin: '0 0 4px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.35rem' }}>
                {L.setupTitle}
              </h2>
              <p style={{ margin: '0 0 14px', fontSize: '0.88rem', fontWeight: 600, opacity: 0.85 }}>
                {L.setupSub}
              </p>

              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <strong style={{ fontSize: '0.78rem', letterSpacing: '0.07em', color: '#14453a' }}>{L.diffHeading}</strong>
                  <button
                    type="button"
                    className="trv-btn trv-btn-sm trv-btn-cream"
                    onClick={() => writeState({ ...gameState, difficulties: [...DIFF_KEYS] })}
                  >
                    {L.selectAll}
                  </button>
                </div>
                <div className="trv-chip-grid">
                  {DIFF_KEYS.map((dk) => {
                    const on = (gameState.difficulties || []).includes(dk);
                    return (
                      <button
                        key={dk}
                        type="button"
                        className={`trv-chip ${on ? 'active' : ''}`}
                        onClick={() => toggleMulti('difficulties', dk, DIFF_KEYS)}
                      >
                        <span className="trv-chip-dot" style={{ background: DIFF_COLORS[dk] }} />
                        <span>{L.difficulties[dk]}</span>
                        {on && <Check size={15} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                  <strong style={{ fontSize: '0.78rem', letterSpacing: '0.07em', color: '#14453a' }}>{L.catHeading}</strong>
                  <button
                    type="button"
                    className="trv-btn trv-btn-sm trv-btn-cream"
                    onClick={() => writeState({ ...gameState, categories: [...CAT_KEYS] })}
                  >
                    {L.selectAll}
                  </button>
                </div>
                <div className="trv-chip-grid">
                  {CAT_KEYS.map((ck) => {
                    const on = (gameState.categories || []).includes(ck);
                    return (
                      <button
                        key={ck}
                        type="button"
                        className={`trv-chip ${on ? 'active' : ''}`}
                        onClick={() => toggleMulti('categories', ck, CAT_KEYS)}
                      >
                        <span>{L.categories[ck]}</span>
                        {on && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="trv-dark" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800 }}>{L.questionsLabel}:</span>
                  {[10, 15, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`trv-btn trv-btn-sm ${gameState.totalRounds === n ? '' : 'trv-btn-cream'}`}
                      onClick={() => writeState({ ...gameState, totalRounds: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 800 }}>{L.timerLabel}:</span>
                  {[15, 20, 30].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`trv-btn trv-btn-sm ${gameState.timerSeconds === s ? 'trv-btn-mint' : 'trv-btn-cream'}`}
                      onClick={() => writeState({ ...gameState, timerSeconds: s })}
                    >
                      {s}s
                    </button>
                  ))}
                </div>
              </div>

              <button type="button" className="trv-btn" onClick={handleStartQuiz}>
                <Play size={17} /> {L.startQuiz}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="trv-root trv-phone">
        <style>{STYLES}</style>
        <div className="trv-paper" style={{ textAlign: 'center', padding: '24px 18px' }}>
          <GraduationCap size={38} color="#14453a" style={{ marginBottom: 8 }} />
          <h2 style={{ margin: '0 0 8px', fontFamily: 'Space Grotesk, sans-serif' }}>{L.title}</h2>
          <p style={{ margin: '0 0 12px', fontWeight: 600 }}>{L.waitingHostSetup}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            {(gameState.difficulties || []).map((dk) => (
              <span key={dk} className="trv-pill" style={{ background: DIFF_COLORS[dk], color: dk === 'hard' || dk === 'niche' ? '#f4ebd9' : '#111312' }}>
                {L.diffShort[dk]}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================================
   *  PHASE 2 & 3: QUESTION & REVEAL (HOST 1512x722 ZERO-SCROLL)
   * ======================================================================== */
  const card = gameState.currentCard;
  const isFinalQ = gameState.roundIndex === gameState.totalRounds - 1;
  const optsList = lang === 'fr' ? card?.optionsFr || [] : card?.optionsEn || [];
  const lockedMap = gameState.lockedIds || {};
  const connectedCount = activePlayers.filter((p) => p.connected !== false).length || activePlayers.length;
  const lockedCount = activePlayers.filter((p) => Boolean(lockedMap[p.id])).length;

  if (isHost && (gameState.phase === 'QUESTION' || gameState.phase === 'REVEAL')) {
    const rev = gameState.reveal;
    return (
      <div className="trv-root trv-host">
        <style>{STYLES}</style>

        <div className="trv-strip">
          <div className="trv-strip-left">
            <GraduationCap size={18} color="#e59f3c" />
            <strong>{L.title}</strong>
            <span className="trv-pill" style={{ background: '#e59f3c' }}>
              {fmt(L.questionOf, { c: gameState.roundIndex + 1, t: gameState.totalRounds })}
            </span>
            {card && (
              <span
                className="trv-pill"
                style={{
                  background: DIFF_COLORS[card.difficulty] || '#e59f3c',
                  color: card.difficulty === 'hard' || card.difficulty === 'niche' ? '#f4ebd9' : '#111312',
                }}
              >
                {L.diffShort[card.difficulty]}
              </span>
            )}
            {card && <span className="trv-pill">{L.categories[card.category]}</span>}
            {isFinalQ && (
              <span className="trv-pill" style={{ background: '#d64545', color: '#f4ebd9' }}>
                <Sparkles size={13} /> {L.finalDouble}
              </span>
            )}
          </div>
          <div className="trv-strip-right">
            {gameState.phase === 'QUESTION' && (
              <span className="trv-pill" style={{ background: secondsLeft <= 5 ? '#d64545' : '#f4ebd9', color: secondsLeft <= 5 ? '#f4ebd9' : '#111312' }}>
                <Clock size={14} /> {secondsLeft}s
              </span>
            )}
            <button type="button" className="trv-btn trv-btn-sm trv-btn-cream" onClick={openSetup}>
              <SlidersHorizontal size={14} /> {L.changeMix}
            </button>
            <button type="button" className="trv-btn trv-btn-sm trv-btn-cream" onClick={() => setMuted((m) => !m)}>
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
          </div>
        </div>

        {gameState.phase === 'QUESTION' ? (
          <div className="trv-main-wrap">
            <div className="trv-paper">
              <h1 className="trv-q-text">{lang === 'fr' ? card?.q?.fr : card?.q?.en}</h1>
            </div>

            <div className="trv-opts-grid">
              {optsList.map((txt, idx) => (
                <div key={idx} className="trv-opt-card">
                  <div className="trv-opt-top">
                    <span className="trv-letter">{LETTERS[idx]}</span>
                    <span className="trv-opt-label">{txt}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="trv-dark" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.86rem' }}>
                  {fmt(L.lockedCount, { c: lockedCount, t: connectedCount })}
                </strong>
                {activePlayers.map((p) => (
                  <span
                    key={p.id}
                    className="trv-pill"
                    style={{ background: lockedMap[p.id] ? '#2ec4b6' : '#14453a', color: lockedMap[p.id] ? '#111312' : '#f4ebd9' }}
                  >
                    {p.name} {lockedMap[p.id] && <Check size={13} />}
                  </span>
                ))}
              </div>
              <button type="button" className="trv-btn" onClick={revealRound}>
                {L.revealNow}
              </button>
            </div>
          </div>
        ) : (
          <div className="trv-reveal-cols">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0, justifyContent: 'space-between' }}>
              <div className="trv-paper" style={{ padding: '12px 16px' }}>
                <h2 className="trv-q-text" style={{ fontSize: '1.3rem' }}>
                  {lang === 'fr' ? card?.q?.fr : card?.q?.en}
                </h2>
              </div>

              <div className="trv-opts-grid">
                {optsList.map((txt, idx) => {
                  const isRight = rev?.correctIdx === idx;
                  const voters = activePlayers.filter((p) => rev?.choices?.[p.id] === idx);
                  return (
                    <div key={idx} className={`trv-opt-card ${isRight ? 'correct' : 'dimmed'}`} style={{ padding: '10px 13px' }}>
                      <div className="trv-opt-top">
                        <span className="trv-letter">{LETTERS[idx]}</span>
                        <span className="trv-opt-label" style={{ fontSize: '0.96rem' }}>{txt}</span>
                      </div>
                      {voters.length > 0 && (
                        <div className="trv-voters">
                          {voters.map((v) => (
                            <span key={v.id} className="trv-voter-tag">
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: v.color }} />
                              {v.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {rev?.fact && (
                <div className="trv-paper" style={{ background: '#fbf6eb', padding: '10px 14px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 900, color: '#14453a', letterSpacing: '0.07em' }}>
                    {L.didYouKnow}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                    {lang === 'fr' ? rev.fact.fr : rev.fact.en}
                  </div>
                </div>
              )}
            </div>

            <div className="trv-dark" style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.9rem', color: '#e59f3c' }}>{L.liveStandings}</strong>
                <button type="button" className="trv-btn trv-btn-sm" onClick={handleNext}>
                  {isFinalQ ? L.finalPodium : L.nextQuestion} <ChevronRight size={15} />
                </button>
              </div>
              <div className="trv-standings-scroll">
                {standings.map((p, idx) => {
                  const gain = Number(rev?.roundGains?.[p.id] || 0);
                  return (
                    <div key={p.id} className="trv-rank-row">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <span style={{ width: 20, opacity: 0.7 }}>#{idx + 1}</span>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, border: '1.5px solid #111312' }} />
                        <span>{p.name}</span>
                        {p.streak >= 2 && (
                          <span className="trv-pill" style={{ background: '#e59f3c', padding: '1px 6px', fontSize: '0.7rem' }}>
                            <Flame size={11} /> {p.streak}x
                          </span>
                        )}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        {gain > 0 && (
                          <span className="trv-pill" style={{ background: '#2ec4b6', padding: '1px 6px', fontSize: '0.72rem' }}>
                            +{gain}
                          </span>
                        )}
                        <strong>{p.score}</strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ==========================================================================
   *  PHASE 4: GAME_OVER (HOST & PHONE)
   * ======================================================================== */
  if (gameState.phase === 'GAME_OVER') {
    if (isHost) {
      const topStreakPlayer = [...standings].sort((a, b) => b.bestStreak - a.bestStreak)[0];
      return (
        <div className="trv-root trv-host">
          <style>{STYLES}</style>
          <div className="trv-main-wrap" style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
            <div className="trv-paper" style={{ width: '100%', maxWidth: 880 }}>
              <Trophy size={38} color="#e59f3c" style={{ marginBottom: 4 }} />
              <h1 style={{ margin: '0 0 12px', fontFamily: 'Space Grotesk, sans-serif', fontSize: '1.9rem' }}>
                {L.gameOver}
              </h1>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 14 }}>
                {standings.slice(0, 3).map((p, idx) => (
                  <div
                    key={p.id}
                    className="trv-paper"
                    style={{ background: idx === 0 ? '#e59f3c' : '#fbf6eb', textAlign: 'center', padding: '14px 12px' }}
                  >
                    {idx === 0 ? <Crown size={26} /> : <Award size={22} />}
                    <div style={{ fontWeight: 900, fontSize: '0.82rem' }}>#{idx + 1}</div>
                    <div style={{ fontWeight: 900, fontSize: '1.18rem', margin: '4px 0' }}>{p.name}</div>
                    <div style={{ fontWeight: 900, fontSize: '1.1rem' }}>{p.score} {L.pts}</div>
                  </div>
                ))}
              </div>

              {topStreakPlayer && topStreakPlayer.bestStreak >= 2 && (
                <div style={{ marginBottom: 14 }}>
                  <span className="trv-pill" style={{ background: '#2ec4b6' }}>
                    <Flame size={14} /> {L.longestStreakAward}: {topStreakPlayer.name} ({topStreakPlayer.bestStreak}x)
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="trv-btn" onClick={handleStartQuiz}>
                  <RotateCcw size={16} /> {L.playAgain}
                </button>
                <button type="button" className="trv-btn trv-btn-cream" onClick={openSetup}>
                  <SlidersHorizontal size={16} /> {L.changeMix}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const myRank = Math.max(1, standings.findIndex((p) => p.id === myId) + 1);
    const myScore = Number(gameState.scores?.[myId] || 0);
    return (
      <div className="trv-root trv-phone">
        <style>{STYLES}</style>
        <div className="trv-paper" style={{ textAlign: 'center', padding: '22px 16px' }}>
          <Trophy size={36} color="#e59f3c" style={{ marginBottom: 6 }} />
          <h2 style={{ margin: '0 0 10px', fontFamily: 'Space Grotesk, sans-serif' }}>{L.gameOver}</h2>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 10 }}>
            <span className="trv-pill" style={{ background: '#e59f3c' }}>#{myRank}</span>
            <span className="trv-pill" style={{ background: '#2ec4b6' }}>{myScore} {L.pts}</span>
          </div>
          <p style={{ margin: 0, fontWeight: 700, opacity: 0.78 }}>{L.waitingForHost}</p>
        </div>
        {renderReactions && <div className="trv-reactions-row">{renderReactions()}</div>}
      </div>
    );
  }

  /* ==========================================================================
   *  PHONE QUESTION & REVEAL VIEWS (390x844)
   * ======================================================================== */
  const myLocked = Boolean(lockedMap[myId]) || localPickedRound === gameState.roundIndex;
  const myScore = Number(gameState.scores?.[myId] || 0);
  const myRank = Math.max(1, standings.findIndex((p) => p.id === myId) + 1);

  if (gameState.phase === 'QUESTION') {
    return (
      <div className="trv-root trv-phone">
        <style>{STYLES}</style>
        <div className="trv-strip">
          <span className="trv-pill" style={{ background: '#e59f3c' }}>
            {fmt(L.questionOf, { c: gameState.roundIndex + 1, t: gameState.totalRounds })}
          </span>
          <span className="trv-pill">{secondsLeft}s</span>
        </div>

        <div className="trv-paper" style={{ padding: '12px 14px' }}>
          <strong style={{ fontSize: '1.02rem', lineHeight: 1.3 }}>
            {lang === 'fr' ? card?.q?.fr : card?.q?.en}
          </strong>
        </div>

        {myLocked ? (
          <div className="trv-paper" style={{ textAlign: 'center', padding: '22px 16px' }}>
            <Check size={32} color="#14453a" style={{ marginBottom: 6 }} />
            <h3 style={{ margin: '0 0 4px' }}>{L.lockedTitle}</h3>
            <p style={{ margin: 0, fontWeight: 600, opacity: 0.8 }}>{L.lockedSub}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {optsList.map((txt, idx) => (
              <button
                key={idx}
                type="button"
                className="trv-phone-opt-btn"
                onClick={() => sendAnswer(idx)}
              >
                <span className="trv-letter">{LETTERS[idx]}</span>
                <span>{txt}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Phone Reveal
  const rev = gameState.reveal;
  const myChoice = rev?.choices?.[myId];
  const isRight = myChoice !== undefined && myChoice === rev?.correctIdx;
  const gained = Number(rev?.roundGains?.[myId] || 0);

  return (
    <div className="trv-root trv-phone">
      <style>{STYLES}</style>
      <div
        className="trv-paper"
        style={{
          background: isRight ? '#2ec4b6' : '#d64545',
          color: isRight ? '#111312' : '#f4ebd9',
          textAlign: 'center',
        }}
      >
        <h2 style={{ margin: '0 0 4px', fontFamily: 'Space Grotesk, sans-serif' }}>
          {myChoice === undefined ? L.timeUpVerdict : isRight ? L.correctVerdict : L.wrongVerdict}
        </h2>
        <div style={{ fontWeight: 900, fontSize: '1.35rem' }}>+{gained} {L.pts}</div>
        <div style={{ fontSize: '0.84rem', fontWeight: 800, marginTop: 4 }}>
          #{myRank} &middot; {myScore} {L.pts}
        </div>
      </div>
      {renderReactions && <div className="trv-reactions-row">{renderReactions()}</div>}
    </div>
  );
}
