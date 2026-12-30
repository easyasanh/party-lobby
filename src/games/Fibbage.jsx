import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ref, onValue, set, push, remove } from 'firebase/database';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';
import { hapticSuccess, hapticError } from '../utils/haptics';

/* ==========================================================================
   HELPERS (Normalization, Anti-Truth Hash, Anti-Repeat Queue)
   ========================================================================== */

function normText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|le|la|les|un|une|des|du|de)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tinyHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) {
    h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  }
  return String(h >>> 0);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ==========================================================================
   90 CURATED BILINGUAL WEIRD-BUT-TRUE FACTS
   Tuple: [catEn, catFr, promptEn, promptFr, truthEn, truthFr, [houseLie1En, houseLie2En], [houseLie1Fr, houseLie2Fr]]
   ========================================================================== */

const FACTS = [
  ['Animals', 'Animaux', 'The official national animal of Scotland is the _______.', 'L’animal national officiel de l’Écosse est _______.', 'unicorn', 'la licorne', ['loch ness monster', 'golden eagle'], ['le monstre du Loch Ness', 'l’aigle royal']],
  ['History', 'Histoire', 'Before inventing the Pringles can, Fredric Baur asked for part of his ashes to be buried in _______.', 'Inventeur du tube de Pringles, Fredric Baur a demandé qu’une partie de ses cendres soit enterrée dans _______.', 'a Pringles can', 'un tube de Pringles', ['a biscuit tin', 'a bowling trophy'], ['une boîte à biscuits', 'un trophée de bowling']],
  ['Odd Laws', 'Lois insolites', 'In Switzerland, it is illegal to own just one _______ because they get lonely.', 'En Suisse, il est illégal de posséder un seul _______ car il souffre de solitude.', 'guinea pig', 'cochon d’Inde', ['goldfish', 'budgie'], ['poisson rouge', 'perruche']],
  ['Science', 'Science', 'Wombat poo is uniquely shaped like _______.', 'Les crottes de wombat ont la forme unique de _______.', 'cubes', 'cubes', ['pyramids', 'stars'], ['pyramides', 'étoiles']],
  ['History', 'Histoire', 'In 1932, Australia deployed soldiers with machine guns to fight a real war against _______.', 'En 1932, l’armée australienne a mené une vraie guerre à la mitrailleuse contre _______.', 'emus', 'des émeus', ['kangaroos', 'wild camels'], ['des kangourous', 'des chameaux sauvages']],
  ['Food', 'Cuisine', 'In 1834, tomato ketchup was sold in the United States as a medicine to cure _______.', 'En 1834, le ketchup était vendu aux États-Unis comme médicament contre _______.', 'indigestion', 'l’indigestion', ['baldness', 'hiccups'], ['la calvitie', 'le hoquet']],
  ['Animals', 'Animaux', 'A group of flamingos is officially called a _______.', 'En anglais, un groupe de flamants roses s’appelle officiellement un « _______ ».', 'flamboyance', 'flamboyance', ['chandelier', 'carnival'], ['lustre', 'carnaval']],
  ['Space', 'Espace', 'On Venus, a single day is longer than a _______.', 'Sur Vénus, une seule journée dure plus longtemps qu’_______.', 'year', 'une année', ['century', 'lunar eclipse'], ['un siècle', 'une éclipse']],
  ['History', 'Histoire', 'Cleopatra lived closer in time to the invention of _______ than to the building of the Great Pyramid.', 'Cléopâtre a vécu plus proche dans le temps de l’invention de _______ que de la construction de la Grande Pyramide.', 'the iPhone', 'l’iPhone', ['the steam train', 'the printing press'], ['le train à vapeur', 'l’imprimerie']],
  ['Science', 'Science', 'An octopus has three hearts, blue blood, and _______ brains.', 'Une pieuvre possède trois cœurs, du sang bleu et _______ cerveaux.', 'nine', 'neuf', ['two', 'five'], ['deux', 'cinq']],
  ['Geography', 'Géographie', 'Oxford University is older than the _______ Empire.', 'L’université d’Oxford est plus ancienne que l’Empire _______.', 'Aztec', 'aztèque', ['Roman', 'Ottoman'], ['romain', 'ottoman']],
  ['Food', 'Cuisine', 'The only food that naturally never spoils, even after 3,000 years in Egyptian tombs, is _______.', 'Le seul aliment naturel qui ne périme jamais, même après 3 000 ans dans une tombe, est _______.', 'honey', 'le miel', ['maple syrup', 'olive oil'], ['le sirop d’érable', 'l’huile d’olive']],
  ['Pop Culture', 'Culture pop', 'Nintendo was originally founded in 1889 as a company that made _______.', 'Nintendo a été fondée en 1889 en tant qu’entreprise fabriquant _______.', 'playing cards', 'des cartes à jouer', ['wooden toys', 'pocket watches'], ['des jouets en bois', 'des montres de poche']],
  ['Animals', 'Animaux', 'Sea otters hold hands while sleeping so they do not _______.', 'Les loutres de mer se tiennent la main en dormant pour ne pas _______.', 'drift apart', 'dériver loin l’une de l’autre', ['sink underwater', 'lose their snacks'], ['couler sous l’eau', 'perdre leur nourriture']],
  ['History', 'Histoire', 'During World War II, the British built fake inflatable _______ to fool enemy spy planes.', 'Pendant la Seconde Guerre mondiale, les Britanniques ont fabriqué de faux _______ gonflables pour tromper les avions espions.', 'tanks', 'chars d’assaut', ['castles', 'submarines'], ['châteaux', 'sous-marins']],
  ['Science', 'Science', 'Bananas are naturally slightly _______.', 'Les bananes sont naturellement légèrement _______.', 'radioactive', 'radioactives', ['magnetic', 'fluorescent'], ['magnétiques', 'fluorescentes']],
  ['Odd Laws', 'Lois insolites', 'In Singapore, it has been illegal since 1992 to sell or import _______.', 'À Singapour, il est illégal depuis 1992 de vendre ou d’importer _______.', 'chewing gum', 'du chewing-gum', ['energy drinks', 'fireworks'], ['des boissons énergisantes', 'des feux d’artifice']],
  ['Pop Culture', 'Culture pop', 'The inventor of the Rubik’s Cube took _______ to solve it the very first time.', 'L’inventeur du Rubik’s Cube a mis _______ pour le résoudre la toute première fois.', 'one month', 'un mois', ['three days', 'six months'], ['trois jours', 'six mois']],
  ['Animals', 'Animaux', 'A shrimp’s heart is located inside its _______.', 'Le cœur d’une crevette se trouve à l’intérieur de sa _______.', 'head', 'tête', ['tail', 'front claw'], ['queue', 'pince avant']],
  ['History', 'Histoire', 'In 1903, the Wright brothers’ first powered flight was shorter than the wingspan of a _______.', 'En 1903, le premier vol des frères Wright fut plus court que l’envergure d’un _______.', 'Boeing 747', 'Boeing 747', ['hot air balloon', 'double-decker bus'], ['montgolfière', 'bus à impériale']],
  ['Geography', 'Géographie', 'Canada has more _______ than the rest of the world combined.', 'Le Canada possède plus de _______ que tout le reste du monde réuni.', 'lakes', 'lacs', ['pine trees', 'islands'], ['sapins', 'îles']],
  ['Sport', 'Sport', 'The first modern Olympic Games in 1896 awarded _______ medals to first-place winners.', 'Aux premiers Jeux olympiques modernes de 1896, les vainqueurs recevaient des médailles en _______.', 'silver', 'argent', ['bronze', 'wood'], ['bronze', 'bois']],
  ['Science', 'Science', 'A single cloud can weigh as much as 100 _______.', 'Un seul nuage peut peser autant que 100 _______.', 'elephants', 'éléphants', ['cars', 'feathers'], ['voitures', 'plumes']],
  ['Pop Culture', 'Culture pop', 'The voice actors for Mickey Mouse and Minnie Mouse were _______ in real life.', 'Les comédiens de doublage originaux de Mickey et Minnie Mouse étaient _______ dans la vraie vie.', 'married', 'mariés', ['twins', 'next-door neighbours'], ['jumeaux', 'voisins']],
  ['Animals', 'Animaux', 'Cows have best friends and get stressed when they are _______.', 'Les vaches ont des meilleures amies et deviennent stressées quand elles sont _______.', 'separated', 'séparées', ['milked late', 'kept indoors'], ['traites en retard', 'gardées à l’intérieur']],
  ['History', 'Histoire', 'Ancient Romans used crushed _______ as toothpaste.', 'Les Romains de l’Antiquité utilisaient des _______ broyées comme dentifrice.', 'mouse brains', 'cervelles de souris', ['olive pits', 'oyster shells'], ['noyaux d’olive', 'coquilles d’huîtres']],
  ['Food', 'Cuisine', 'White chocolate is not technically chocolate because it contains zero _______.', 'Le chocolat blanc n’est pas techniquement du chocolat car il ne contient pas de _______.', 'cocoa solids', 'pâte de cacao', ['caffeine', 'vanilla'], ['caféine', 'vanille']],
  ['Space', 'Espace', 'Astronauts’ footprints on the Moon will last for millions of years because there is no _______.', 'Les empreintes des astronautes sur la Lune resteront intactes des millions d’années car il n’y a pas de _______.', 'wind', 'vent', ['gravity', 'sunlight'], ['gravité', 'soleil']],
  ['Odd Laws', 'Lois insolites', 'In France, it is illegal to name a pet pig _______.', 'Selon une vieille loi française, il était interdit d’appeler un cochon _______.', 'Napoleon', 'Napoléon', ['Louis', 'Charlemagne'], ['Louis', 'Charlemagne']],
  ['Science', 'Science', 'Sharks have existed on Earth for longer than _______.', 'Les requins existent sur Terre depuis plus longtemps que _______.', 'trees', 'les arbres', ['the Moon', 'volcanoes'], ['la Lune', 'les volcans']],
  ['History', 'Histoire', 'In 1811, a massive earthquake caused the Mississippi River to briefly _______.', 'En 1811, un puissant séisme a fait brièvement _______ le fleuve Mississippi.', 'flow backwards', 'couler à l’envers', ['freeze solid', 'boil'], ['geler entièrement', 'bouillir']],
  ['Pop Culture', 'Culture pop', 'Before choosing Google, the founders originally named their search engine _______.', 'Avant de l’appeler Google, ses fondateurs avaient baptisé leur moteur de recherche _______.', 'BackRub', 'BackRub', ['WebWorm', 'FindIt'], ['WebWorm', 'FindIt']],
  ['Animals', 'Animaux', 'A sneeze from an iguana shoots out tiny crystals of _______.', 'Quand un iguane éternue, il projette de minuscules cristaux de _______.', 'salt', 'sel', ['sand', 'sugar'], ['sable', 'sucre']],
  ['Geography', 'Géographie', 'There is a town in Norway whose entire name is just the single letter _______.', 'Il existe en Norvège un village dont le nom entier est la seule lettre _______.', 'Å', 'Å', ['O', 'Z'], ['O', 'Z']],
  ['History', 'Histoire', 'Before alarm clocks existed, people in Britain hired a "knocker-up" to wake them by tapping their window with _______.', 'Avant le réveil matin, en Grande-Bretagne, un « knocker-up » réveillait les gens en tapant à leur fenêtre avec _______.', 'a long stick', 'un long bâton', ['a slingshot', 'a brass bell'], ['un lance-pierre', 'une cloche en laiton']],
  ['Food', 'Cuisine', 'Carrots were originally _______ before Dutch growers popularised the orange variety.', 'Les carottes étaient à l’origine _______ avant que les cultivateurs néerlandais ne popularisent la variété orange.', 'purple', 'violettes', ['white', 'green'], ['blanches', 'vertes']],
  ['Science', 'Science', 'The human nose can detect roughly one trillion different _______.', 'Le nez humain peut distinguer environ mille milliards d’_______ différentes.', 'smells', 'odeurs', ['temperatures', 'dust particles'], ['températures', 'particules'],],
  ['Sport', 'Sport', 'In 1971, astronaut Alan Shepard smuggled a club head onto the Moon to play _______.', 'En 1971, l’astronaute Alan Shepard a emmené en cachette de quoi jouer au _______ sur la Lune.', 'golf', 'golf', ['cricket', 'tennis'], ['cricket', 'tennis']],
  ['Pop Culture', 'Culture pop', 'The tiny pocket inside the right front pocket of blue jeans was originally designed for _______.', 'La toute petite poche à l’intérieur de la poche droite d’un jean a été conçue à l’origine pour _______.', 'a pocket watch', 'une montre à gousset', ['gold coins', 'matches'], ['des pièces d’or', 'des allumettes']],
  ['Animals', 'Animaux', 'Dolphins give each other unique _______ to call one another across the ocean.', 'Les dauphins se donnent entre eux des _______ uniques pour s’appeler dans l’océan.', 'names', 'prénoms', ['shells', 'high fives'], ['coquillages', 'signaux de queue']],
  ['History', 'Histoire', 'The shortest war in recorded history, between Britain and Zanzibar in 1896, lasted only _______.', 'La plus courte guerre de l’histoire, entre le Royaume-Uni et Zanzibar en 1896, n’a duré que _______.', '38 minutes', '38 minutes', ['4 hours', '2 days'], ['4 heures', '2 jours']],
  ['Science', 'Science', 'Hot water can sometimes _______ faster than cold water, a puzzle known as the Mpemba effect.', 'L’eau chaude peut parfois _______ plus vite que l’eau froide, un phénomène appelé l’effet Mpemba.', 'freeze', 'geler', ['evaporate', 'dissolve salt'], ['s’évaporer', 'dissoudre du sel']],
  ['Geography', 'Géographie', 'London’s Savoy Court is the only street in Britain where cars are legally required to drive _______.', 'Savoy Court à Londres est la seule rue de Grande-Bretagne où les voitures doivent rouler _______.', 'on the right', 'à droite', ['in reverse', 'under 5 mph'], ['en marche arrière', 'à moins de 8 km/h']],
  ['Food', 'Cuisine', 'Peanuts are not actually nuts; botanically, they are _______.', 'Les cacahuètes ne sont pas des noix ; botaniquement, ce sont des _______.', 'legumes', 'légumineuses', ['roots', 'berries'], ['racines', 'baies']],
  ['Pop Culture', 'Culture pop', 'Bubble wrap was originally invented in 1957 to be sold as textured _______.', 'Le papier bulle a été inventé en 1957 pour être vendu comme _______ texturé.', 'wallpaper', 'papier peint', ['car insulation', 'shoe padding'], ['isolant auto', 'semelles de chaussures']],
  ['Animals', 'Animaux', 'Penguins propose to their mates by presenting them with a _______.', 'Les manchots font leur demande en mariage en offrant à leur partenaire _______.', 'pebble', 'un galet', ['shiny fish', 'feather'], ['un poisson brillant', 'une plume']],
  ['History', 'Histoire', 'In 1997, a small town in Alaska elected a _______ as its honorary mayor for 20 years.', 'En 1997, une petite ville d’Alaska a élu _______ comme maire honoraire pendant 20 ans.', 'cat', 'un chat', ['moose', 'husky'], ['un élan', 'un husky']],
  ['Space', 'Espace', 'Space smells faintly like seared steak and _______ according to returning astronauts.', 'Selon les astronautes, l’espace sent légèrement le steak grillé et _______.', 'hot metal', 'le métal chaud', ['burnt toast', 'fresh pine'], ['le pain grillé', 'le pin frais']],
  ['Science', 'Science', 'Your stomach gets a brand-new lining every few days so it does not _______.', 'Votre estomac renouvelle sa paroi tous les quelques jours pour ne pas _______.', 'digest itself', 'se digérer lui-même', ['shrink', 'turn acidic'], ['rétrécir', 'devenir trop rigide']],
  ['Pop Culture', 'Culture pop', 'The official name of the hashtag symbol (#) is an _______.', 'Le nom technique savant du symbole dièse (#) en typographie anglaise est _______.', 'octothorpe', 'octothorpe', ['gridmark', 'hexacross'], ['quadrille', 'hexacroix']],
  ['Animals', 'Animaux', 'A blue whale’s heart is roughly the size of a _______.', 'Le cœur d’une baleine bleue a à peu près la taille d’_______.', 'small car', 'une petite voiture', ['grand piano', 'telephone box'], ['un piano à queue', 'une cabine téléphonique']],
  ['History', 'Histoire', 'For 49 years, Canada and Denmark fought a polite border dispute over Hans Island by leaving each other bottles of _______.', 'Pendant 49 ans, le Canada et le Danemark se sont disputé l’île Hans en se laissant des bouteilles de _______.', 'whisky and schnapps', 'whisky et de schnaps', ['maple syrup', 'champagne'], ['sirop d’érable', 'champagne']],
  ['Food', 'Cuisine', 'Strawberries are not true botanical berries, but _______ are.', 'Les fraises ne sont pas de vraies baies botaniques, contrairement aux _______.', 'bananas', 'bananes', ['apples', 'almonds'], ['pommes', 'amandes']],
  ['Geography', 'Géographie', 'Vatican City has the highest per-capita consumption of _______ in the world.', 'Le Vatican possède la plus forte consommation par habitant de _______ au monde.', 'wine', 'vin', ['espresso', 'olive oil'], ['expresso', 'huile d’olive']],
  ['Sport', 'Sport', 'A regulation golf ball has between 300 and 500 _______ to help it fly farther.', 'Une balle de golf réglementaire comporte entre 300 et 500 _______ pour voler plus loin.', 'dimples', 'alvéoles', ['rubber threads', 'micro-grooves'], ['fils élastiques', 'micro-rainures']],
  ['Pop Culture', 'Culture pop', 'In 1998, a Japanese man was arrested for secretly stealing over 200 pairs of _______ from bowling alleys.', 'En 1998, un Japonais a été arrêté pour avoir volé plus de 200 paires de _______ dans des bowlings.', 'bowling shoes', 'chaussures de bowling', ['bowling gloves', 'socks'], ['gants de bowling', 'chaussettes']],
  ['Animals', 'Animaux', 'Honeybees can recognise and remember human _______.', 'Les abeilles sont capables de reconnaître et mémoriser des _______ humains.', 'faces', 'visages', ['voices', 'handshakes'], ['voix', 'gestes']],
  ['History', 'Histoire', 'In Victorian England, renting a _______ for the evening was a popular way to show off wealth at parties.', 'Dans l’Angleterre victorienne, louer _______ pour une soirée était un signe de richesse en société.', 'pineapple', 'un ananas', ['peacock', 'grandfather clock'], ['un paon', 'une horloge'],],
  ['Science', 'Science', 'Lightning strikes the Earth roughly _______ times every single second.', 'La foudre frappe la Terre environ _______ fois chaque seconde.', '100', '100', ['10', '1,000'], ['10', '1 000']],
  ['Odd Laws', 'Lois insolites', 'In Venice, it is illegal to feed _______ in St Mark’s Square.', 'À Venise, il est interdit de nourrir _______ sur la place Saint-Marc.', 'pigeons', 'les pigeons', ['seagulls', 'stray cats'], ['les mouettes', 'les chats errants']],
  ['Food', 'Cuisine', 'The world’s most expensive coffee, Kopi Luwak, is made from beans that have been eaten and digested by a _______.', 'Le café le plus cher du monde, le Kopi Luwak, est fabriqué à partir de grains digérés par _______.', 'civet', 'une civette', ['monkey', 'elephant'], ['un singe', 'un éléphant']],
  ['Pop Culture', 'Culture pop', 'The inventor of the microwave oven got the idea when a _______ melted in his pocket near a radar tube.', 'L’inventeur du four à micro-ondes a eu son idée quand _______ a fondu dans sa poche près d’un radar.', 'chocolate bar', 'une barre chocolatée', ['butter mint', 'candle'], ['un bonbon au beurre', 'une bougie']],
  ['Animals', 'Animaux', 'A crocodile cannot stick out its _______.', 'Un crocodile est incapable de tirer _______.', 'tongue', 'la langue', ['claws', 'bottom teeth'], ['ses griffes', 'ses dents du bas']],
  ['History', 'Histoire', 'Until 1913, it was briefly legal in the United States to send _______ through the parcel post.', 'Jusqu’en 1913, il fut brièvement légal aux États-Unis d’envoyer _______ par colis postal.', 'children', 'des enfants', ['live cows', 'gold bars'], ['des vaches', 'des lingots d’or']],
  ['Geography', 'Géographie', 'France’s longest land border with another country is with _______.', 'La plus longue frontière terrestre de la France avec un autre pays est avec _______.', 'Brazil', 'le Brésil', ['Spain', 'Germany'], ['l’Espagne', 'l’Allemagne']],
  ['Science', 'Science', 'The Eiffel Tower grows up to 15 centimetres taller during _______.', 'La tour Eiffel grandit jusqu’à 15 centimètres pendant _______.', 'summer', 'l’été', ['high tide', 'thunderstorms'], ['la marée haute', 'les orages']],
  ['Sport', 'Sport', 'Tug of war was an official _______ event from 1900 to 1920.', 'Le tir à la corde fut une discipline officielle aux _______ de 1900 à 1920.', 'Olympic', 'Jeux olympiques', ['Wimbledon', 'Commonwealth'], ['tournois de Wimbledon', 'Jeux du Commonwealth']],
  ['Pop Culture', 'Culture pop', 'The dot over a lowercase letter i or j is officially called a _______.', 'Le point au-dessus d’un « i » ou d’un « j » minuscule s’appelle en anglais un « _______ ».', 'tittle', 'tittle', ['pip', 'nib'], ['pip', 'bec']],
  ['Animals', 'Animaux', 'Koalas have _______ so similar to humans that they have confused crime-scene investigators.', 'Les koalas ont des _______ si proches de celles des humains qu’ils peuvent tromper la police scientifique.', 'fingerprints', 'empreintes digitales', ['teeth', 'kneecaps'], ['dents', 'rotules']],
  ['History', 'Histoire', 'In 1967, Sweden switched all of its roads from driving on the left to the right in a single morning called _______.', 'En 1967, la Suède a basculé toute sa circulation de gauche à droite en une seule matinée appelée _______.', 'H-Day', 'le Jour H', ['Flip Sunday', 'Right Turn Day'], ['le Dimanche Miroir', 'le Jour Droit']],
  ['Food', 'Cuisine', 'The fear of peanut butter sticking to the roof of your mouth is called _______.', 'La phobie du beurre de cacahuète collé au palais s’appelle _______.', 'arachibutyrophobia', 'l’arachibutyrophobie', ['nutaphobia', 'palatophobia'], ['la nutaphobie', 'la palatophobie']],
  ['Space', 'Espace', 'Saturn is the only planet in our Solar System that would _______ if placed in a giant bathtub of water.', 'Saturne est la seule planète du Système solaire qui _______ si on la posait dans une immense baignoire d’eau.', 'float', 'flotterait', ['spin backwards', 'dissolve'], ['tournerait à l’envers', 'se dissoudrait']],
  ['Science', 'Science', 'A bolt of lightning is about five times hotter than the surface of _______.', 'Un éclair est environ cinq fois plus chaud que la surface _______.', 'the Sun', 'du Soleil', ['lava', 'the Earth’s core'], ['de la lave', 'du noyau terrestre']],
  ['Pop Culture', 'Culture pop', 'Play-Doh was originally invented in the 1930s as a _______ cleaner.', 'La pâte à modeler Play-Doh a été inventée dans les années 1930 pour nettoyer _______.', 'wallpaper', 'le papier peint', ['typewriter', 'chimney'], ['les machines à écrire', 'les cheminées']],
  ['Animals', 'Animaux', 'Butterflies taste food using their _______.', 'Les papillons goûtent leur nourriture avec leurs _______.', 'feet', 'pattes', ['antennae', 'wings'], ['antennes', 'ailes']],
  ['History', 'Histoire', 'Napoleon was once famously attacked and chased off by a huge horde of _______.', 'Napoléon a un jour été attaqué et mis en fuite par une horde de _______.', 'rabbits', 'lapins', ['geese', 'bees'], ['oies', 'abeilles']],
  ['Geography', 'Géographie', 'There are more _______ in Antarctica than in any other continent on Earth.', 'Il y a plus de _______ en Antarctique que sur n’importe quel autre continent.', 'meteorites', 'météorites', ['volcanoes', 'freshwater fish'], ['volcans', 'poissons d’eau douce']],
  ['Odd Laws', 'Lois insolites', 'In Samoa, it is technically illegal to forget your wife’s _______.', 'Aux îles Samoa, il est techniquement illégal d’oublier _______ de sa femme.', 'birthday', 'l’anniversaire', ['middle name', 'wedding anniversary'], ['le deuxième prénom', 'l’anniversaire de mariage']],
  ['Food', 'Cuisine', 'The holes inside Swiss cheese are scientifically known as _______.', 'Les trous dans le fromage suisse sont scientifiquement appelés des _______.', 'eyes', 'yeux', ['pockets', 'bubbles'], ['poches', 'bulles']],
  ['Pop Culture', 'Culture pop', 'The first item ever scanned with a supermarket barcode in 1974 was a pack of _______.', 'Le tout premier produit scanné avec un code-barres en 1974 était un paquet de _______.', 'chewing gum', 'chewing-gum', ['cornflakes', 'baked beans'], ['cornflakes', 'haricots'],],
];

const QUEUE_KEY = 'fibbage_deck_v1';

function drawFactDeck(count) {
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
  queue = queue.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < FACTS.length);

  const picked = [];
  while (picked.length < count) {
    if (queue.length === 0) {
      queue = shuffle(FACTS.map((_, i) => i));
    }
    const idx = queue.shift();
    if (!picked.includes(idx)) picked.push(idx);
  }

  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore
  }
  return picked.map((idx) => {
    const row = FACTS[idx];
    return {
      idx,
      catEn: row[0],
      catFr: row[1],
      promptEn: row[2],
      promptFr: row[3],
      truthEn: row[4],
      truthFr: row[5],
      houseEn: row[6],
      houseFr: row[7],
    };
  });
}

/* ==========================================================================
   LOCALIZED COPY (British English & French, zero em dashes)
   ========================================================================== */

const COPY = {
  en: {
    title: 'Fibbage',
    round: 'Round',
    finalRound: 'FINAL FIBBAGE (2x POINTS!)',
    writeTitle: 'Invent a Convincing Lie!',
    writePromptHint: 'Type what could plausibly fill the blank:',
    submitLie: 'Lock In Lie',
    lieForMe: 'Lie For Me (Half Pts)',
    lieLocked: 'Lie locked in! Waiting for the others...',
    truthAlert: 'You typed the ACTUAL TRUTH! Write a convincing lie instead!',
    emptyAlert: 'Type a short lie first!',
    skipWriting: 'Close Writing Now',
    voteTitle: 'Find the Real Truth!',
    votePhoneHint: 'Tap the answer you think is 100% TRUE (your own lie is hidden):',
    voteLocked: 'Vote locked in! Eyes on The Big Screen...',
    revealNow: 'Reveal Now',
    truthBadge: 'THE TRUTH!',
    houseLie: 'House Lie',
    writtenBy: 'Lie by',
    fooled: 'Fooled',
    foundBy: 'Found by',
    nobody: 'Nobody!',
    nextRound: 'Next Fact',
    seeWinner: 'Final Standings',
    winner: 'Champion Bluffer',
    masterBluffer: 'Most Players Fooled',
    playAgain: 'Play Again',
    backLobby: 'Back to Lobby',
    pts: 'pts',
    lockedIn: 'locked in',
    voted: 'voted',
    youFoundTruth: 'You spotted the TRUTH!',
    youGotFooled: 'You fell for a lie!',
    youFooledCount: 'You fooled',
    playersWord: 'player(s)!',
  },
  fr: {
    title: 'Fibbage',
    round: 'Manche',
    finalRound: 'FINALE FIBBAGE (POINTS x2 !)',
    writeTitle: 'Inventez un mensonge crédible !',
    writePromptHint: 'Écrivez ce qui pourrait compléter le blanc :',
    submitLie: 'Valider mon mensonge',
    lieForMe: 'Mensonge auto (Moitié pts)',
    lieLocked: 'Mensonge validé ! En attente des autres...',
    truthAlert: 'Vous avez trouvé LA VÉRITÉ ! Écrivez un mensonge à la place !',
    emptyAlert: 'Écrivez un petit mensonge d’abord !',
    skipWriting: 'Passer au vote',
    voteTitle: 'Trouvez la vraie réponse !',
    votePhoneHint: 'Touchez la réponse que vous pensez VRAIE (votre mensonge est masqué) :',
    voteLocked: 'Vote enregistré ! Regardez l’écran principal...',
    revealNow: 'Révéler maintenant',
    truthBadge: 'LA VÉRITÉ !',
    houseLie: 'Piège du jeu',
    writtenBy: 'Mensonge de',
    fooled: 'Piégés',
    foundBy: 'Trouvé par',
    nobody: 'Personne !',
    nextRound: 'Fait suivant',
    seeWinner: 'Classement final',
    winner: 'Maître du Bluff',
    masterBluffer: 'Meilleur Bluffeur',
    playAgain: 'Rejouer',
    backLobby: 'Retour au salon',
    pts: 'pts',
    lockedIn: 'prêts',
    voted: 'ont voté',
    youFoundTruth: 'Vous avez trouvé la VÉRITÉ !',
    youGotFooled: 'Vous êtes tombé dans le piège !',
    youFooledCount: 'Vous avez piégé',
    playersWord: 'joueur(s) !',
  },
};

/* ==========================================================================
   BOARDROOM CLASSIC STYLES (Zero-Scroll 1512x780 & 390x844)
   ========================================================================== */

const FIB_CSS = `
.fib-shell {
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
.fib-hud {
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
.fib-title {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.05rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.fib-pill {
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
.fib-pill.mint { background: #2ec4b6; }
.fib-pill.crimson { background: #d64545; color: #f4ebd9; }
.fib-clock {
  font-family: 'Space Grotesk', monospace;
  font-weight: 900;
  font-size: 1.45rem;
  color: #e59f3c;
}
.fib-clock.urgent { color: #d64545; }
.fib-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1.55fr 0.75fr;
  gap: 14px;
}
.fib-main {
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
.fib-side {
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
.fib-fact-box {
  background: #f4ebd9;
  color: #111312;
  border: 3px solid #111312;
  border-radius: 4px;
  box-shadow: 4px 4px 0 #111312;
  padding: 16px 18px;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 800;
  font-size: clamp(1.15rem, 2.1vw, 1.55rem);
  line-height: 1.32;
  flex-shrink: 0;
}
.fib-choices-grid {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  align-content: start;
}
.fib-choice-card {
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fib-choice-card.is-truth {
  background: #2ec4b6;
  border-width: 3px;
}
.fib-choice-card.is-fooled {
  background: #ffe9c7;
}
.fib-choice-text {
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1.08rem;
  line-height: 1.2;
}
.fib-roster {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-content: flex-start;
  flex: 1;
  overflow-y: auto;
}
.fib-player-chip {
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
  font-size: 0.9rem;
}
.fib-player-chip.done {
  background: #2ec4b6;
}
.fib-score-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.fib-score-row {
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
.fib-btn {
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
.fib-btn.cream { background: #f4ebd9; box-shadow: 3px 3px 0 #111312; }
.fib-btn.mint { background: #2ec4b6; }
.fib-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.fib-phone {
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
.fib-input {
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
.fib-vote-btn {
  width: 100%;
  text-align: left;
  padding: 13px 14px;
  background: #f4ebd9;
  color: #111312;
  border: 2.5px solid #111312;
  border-radius: 4px;
  box-shadow: 3px 3px 0 #111312;
  font-family: 'Space Grotesk', 'Outfit', sans-serif;
  font-weight: 900;
  font-size: 1rem;
  cursor: pointer;
}
.fib-vote-btn.picked { background: #e59f3c; }
`;

export default function Fibbage({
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
  const base = `lobbies/${cleanRoom}/games/fibbage`;

  const activePlayers = useMemo(
    () => (players || []).filter((p) => p && p.id && p.online !== false),
    [players]
  );

  const [gs, setGs] = useState(null);
  const [draft, setDraft] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [myLieSent, setMyLieSent] = useState(false);
  const [myVoteSent, setMyVoteSent] = useState(null);

  const gsRef = useRef(null);
  const deckRef = useRef([]);
  const liesRef = useRef({});
  const votesRef = useRef({});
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

  /* Start a specific round index on Host */
  const startRound = useCallback(
    (prevState, roundIdx) => {
      const fact = deckRef.current[roundIdx];
      if (!fact) return;
      liesRef.current = {};
      votesRef.current = {};
      const writeSec = Number(prevState.writeSeconds ?? 60);
      const truthHashes = [
        tinyHash(normText(fact.truthEn)),
        tinyHash(normText(fact.truthFr)),
      ];
      writeState({
        ...prevState,
        phase: 'WRITING',
        roundIndex: roundIdx,
        catEn: fact.catEn,
        catFr: fact.catFr,
        promptEn: fact.promptEn,
        promptFr: fact.promptFr,
        houseEn: fact.houseEn,
        houseFr: fact.houseFr,
        truthHashes,
        lockedLies: {},
        options: [],
        lockedVotes: {},
        reveal: null,
        endAt: writeSec > 0 ? Date.now() + writeSec * 1000 : 0,
        remainingSeconds: writeSec,
      });
    },
    [writeState]
  );

  const startFreshMatch = useCallback(() => {
    const totalRounds = Number(settings?.rounds) || 7;
    const writeSeconds = Number(settings?.writeSeconds ?? 60);
    const voteSeconds = Number(settings?.voteSeconds ?? 30);
    deckRef.current = drawFactDeck(totalRounds);
    processedRef.current = new Set();
    remove(ref(db, `${base}/inbox`)).catch(() => {});

    const scores = {};
    const fooledCounts = {};
    activePlayers.forEach((p) => {
      scores[p.id] = 0;
      fooledCounts[p.id] = 0;
    });

    const fresh = {
      gameId: `fib_${Date.now()}`,
      phase: 'WRITING',
      roundIndex: 0,
      totalRounds,
      writeSeconds,
      voteSeconds,
      scores,
      fooledCounts,
    };
    startRound(fresh, 0);
  }, [activePlayers, base, settings?.rounds, settings?.voteSeconds, settings?.writeSeconds, startRound]);

  /* Move from WRITING -> VOTING */
  const openVoting = useCallback(() => {
    const st = gsRef.current;
    if (!st || st.phase !== 'WRITING') return;
    const fact = deckRef.current[st.roundIndex];
    if (!fact) return;

    const truthText = lang === 'fr' ? fact.truthFr : fact.truthEn;
    const truthNorm = normText(truthText);
    const byNorm = new Map();

    // Group player lies by normalized text (merge duplicates so they share credit)
    Object.entries(liesRef.current).forEach(([pid, entry]) => {
      if (!entry?.text) return;
      const n = normText(entry.text);
      if (!n || n === truthNorm) return;
      if (!byNorm.has(n)) {
        byNorm.set(n, {
          id: `lie_${byNorm.size}_${Date.now().toString(36)}`,
          text: entry.text.trim(),
          authors: [pid],
          auto: Boolean(entry.auto),
          isTruth: false,
          isHouse: false,
        });
      } else {
        const cur = byNorm.get(n);
        if (!cur.authors.includes(pid)) cur.authors.push(pid);
      }
    });

    // Add house lies if fewer than 3 player lies so ballot is always juicy
    const housePool = lang === 'fr' ? fact.houseFr : fact.houseEn;
    for (const hLie of housePool || []) {
      if (byNorm.size >= Math.max(3, activePlayers.length)) break;
      const hn = normText(hLie);
      if (hn && hn !== truthNorm && !byNorm.has(hn)) {
        byNorm.set(hn, {
          id: `house_${byNorm.size}`,
          text: hLie,
          authors: [],
          auto: false,
          isTruth: false,
          isHouse: true,
        });
      }
    }

    const truthOption = {
      id: 'truth_opt',
      text: truthText,
      authors: [],
      auto: false,
      isTruth: true,
      isHouse: false,
    };

    const ballot = shuffle([truthOption, ...byNorm.values()]);
    // Public ballot hides `isTruth` and `authors` (only exposes `id`, `text`, and `authorIds` for self-vote hiding!)
    const publicOptions = ballot.map((o) => ({
      id: o.id,
      text: o.text,
      authorIds: o.authors,
    }));

    // Keep secret full ballot in ref for reveal
    gsRef.current._secretBallot = ballot;
    votesRef.current = {};
    const voteSec = Number(st.voteSeconds ?? 30);

    writeState({
      ...st,
      phase: 'VOTING',
      options: publicOptions,
      lockedVotes: {},
      endAt: voteSec > 0 ? Date.now() + voteSec * 1000 : 0,
      remainingSeconds: voteSec,
    });
  }, [activePlayers.length, lang, writeState]);

  /* Move from VOTING -> REVEAL */
  const openReveal = useCallback(() => {
    const st = gsRef.current;
    if (!st || st.phase !== 'VOTING') return;
    const ballot = st._secretBallot || [];
    const mult = st.roundIndex === st.totalRounds - 1 ? 2 : 1;

    const scores = { ...(st.scores || {}) };
    const fooledCounts = { ...(st.fooledCounts || {}) };
    const roundGains = {};

    const revealCards = ballot.map((opt) => {
      const voters = Object.entries(votesRef.current)
        .filter(([, optId]) => optId === opt.id)
        .map(([pid]) => pid);

      if (opt.isTruth) {
        voters.forEach((pid) => {
          const pts = 1000 * mult;
          scores[pid] = (Number(scores[pid]) || 0) + pts;
          roundGains[pid] = (roundGains[pid] || 0) + pts;
        });
      } else if (!opt.isHouse && voters.length > 0) {
        const perVictim = (opt.auto ? 250 : 500) * mult;
        opt.authors.forEach((authorId) => {
          const pts = voters.length * perVictim;
          scores[authorId] = (Number(scores[authorId]) || 0) + pts;
          roundGains[authorId] = (roundGains[authorId] || 0) + pts;
          fooledCounts[authorId] = (Number(fooledCounts[authorId]) || 0) + voters.length;
        });
      }

      return {
        id: opt.id,
        text: opt.text,
        isTruth: opt.isTruth,
        isHouse: opt.isHouse,
        authors: opt.authors,
        voters,
      };
    });

    writeState({
      ...st,
      phase: 'REVEAL',
      scores,
      fooledCounts,
      reveal: { cards: revealCards, roundGains, mult },
      endAt: 0,
      remainingSeconds: 0,
    });
  }, [writeState]);

  /* Subscribe to Firebase state & Host mount init */
  useEffect(() => {
    if (!cleanRoom) return undefined;
    if (isHost && !hostInitRef.current) {
      hostInitRef.current = true;
      startFreshMatch();
    }
    const unsub = onValue(ref(db, `${base}/state`), (snap) => {
      const val = snap.val();
      if (val) {
        const prevSecret = gsRef.current?._secretBallot;
        gsRef.current = prevSecret ? { ...val, _secretBallot: prevSecret } : val;
        setGs(val);
      }
    });
    return () => unsub();
  }, [cleanRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Reset phone local inputs on new round or phase */
  useEffect(() => {
    setDraft('');
    setErrMsg('');
    setMyLieSent(false);
    setMyVoteSent(null);
  }, [gs?.gameId, gs?.roundIndex]);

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

        if (msg.type === 'LIE' && st.phase === 'WRITING' && msg.roundIndex === st.roundIndex) {
          liesRef.current[msg.playerId] = {
            text: String(msg.text || '').trim().slice(0, 60),
            auto: Boolean(msg.auto),
          };
          const lockedLies = { ...(st.lockedLies || {}), [msg.playerId]: true };
          const next = { ...st, lockedLies };
          writeState(next);
          if (activePlayers.length > 0 && activePlayers.every((p) => lockedLies[p.id])) {
            openVoting();
          }
        } else if (msg.type === 'VOTE' && st.phase === 'VOTING' && msg.roundIndex === st.roundIndex) {
          votesRef.current[msg.playerId] = msg.optionId;
          const lockedVotes = { ...(st.lockedVotes || {}), [msg.playerId]: true };
          const next = { ...st, lockedVotes };
          writeState(next);
          if (activePlayers.length > 0 && activePlayers.every((p) => lockedVotes[p.id])) {
            openReveal();
          }
        }
      });
    });
    return () => unsub();
  }, [isHost, cleanRoom, base, activePlayers, openVoting, openReveal, writeState]);

  /* Host 1s timer loop for WRITING & VOTING */
  useEffect(() => {
    if (!isHost || !gs || (gs.phase !== 'WRITING' && gs.phase !== 'VOTING') || !gs.endAt) {
      return undefined;
    }
    const iv = setInterval(() => {
      const cur = gsRef.current;
      if (!cur || !cur.endAt) return;
      const left = Math.max(0, Math.ceil((cur.endAt - Date.now()) / 1000));
      if (left <= 0) {
        if (cur.phase === 'WRITING') openVoting();
        else if (cur.phase === 'VOTING') openReveal();
        return;
      }
      if (left !== cur.remainingSeconds) {
        cur.remainingSeconds = left;
        setGs({ ...cur });
        set(ref(db, `${base}/state/remainingSeconds`), left).catch(() => {});
      }
    }, 350);
    return () => clearInterval(iv);
  }, [isHost, gs?.phase, gs?.endAt, base, openVoting, openReveal]);

  const handleNextOrFinish = () => {
    const st = gsRef.current;
    if (!st) return;
    if (st.roundIndex + 1 < st.totalRounds) {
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

  /* Phone actions */
  const submitLie = (overrideText = null, isAuto = false) => {
    if (!gs || !myId || myLieSent) return;
    const text = String(overrideText ?? draft).trim();
    if (!text) {
      setErrMsg(L.emptyAlert);
      hapticError();
      return;
    }
    const hash = tinyHash(normText(text));
    if (!isAuto && Array.isArray(gs.truthHashes) && gs.truthHashes.includes(hash)) {
      setErrMsg(L.truthAlert);
      hapticError();
      return;
    }
    setErrMsg('');
    setMyLieSent(true);
    hapticSuccess();
    push(ref(db, `${base}/inbox`), {
      type: 'LIE',
      roundIndex: gs.roundIndex,
      playerId: myId,
      text,
      auto: isAuto,
      ts: Date.now(),
    }).catch(() => {});
  };

  const submitVote = (optionId) => {
    if (!gs || !myId || myVoteSent) return;
    setMyVoteSent(optionId);
    hapticSuccess();
    push(ref(db, `${base}/inbox`), {
      type: 'VOTE',
      roundIndex: gs.roundIndex,
      playerId: myId,
      optionId,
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

  const masterBluffer = useMemo(() => {
    if (!gs?.fooledCounts) return null;
    let best = null;
    let bestN = 0;
    Object.entries(gs.fooledCounts).forEach(([pid, n]) => {
      if (Number(n) > bestN) {
        bestN = Number(n);
        best = playerMap[pid];
      }
    });
    return best ? { name: best.name, count: bestN } : null;
  }, [gs?.fooledCounts, playerMap]);

  if (!gs) {
    return (
      <>
        <style>{FIB_CSS}</style>
        <div className="fib-shell" style={{ alignItems: 'center', justifyContent: 'center' }}>
          <div className="fib-title">FIBBAGE</div>
        </div>
      </>
    );
  }

  const isFinal = gs.roundIndex === gs.totalRounds - 1;
  const promptText = lang === 'fr' ? gs.promptFr : gs.promptEn;
  const catText = lang === 'fr' ? gs.catFr : gs.catEn;

  /* ========================================================================
     HOST VIEW (THE BIG SCREEN - 1512x780 ZERO-SCROLL)
     ======================================================================== */
  if (isHost) {
    return (
      <>
        <style>{FIB_CSS}</style>
        <div className="fib-shell">
          <div className="fib-hud">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="fib-title">{L.title}</span>
              <span className="fib-pill">{catText}</span>
              <span className={`fib-pill ${isFinal ? 'crimson' : 'mint'}`}>
                {isFinal ? L.finalRound : `${L.round} ${gs.roundIndex + 1} / ${gs.totalRounds}`}
              </span>
            </div>
            {(gs.phase === 'WRITING' || gs.phase === 'VOTING') && gs.endAt > 0 && (
              <span className={`fib-clock ${(gs.remainingSeconds || 0) <= 8 ? 'urgent' : ''}`}>
                {gs.remainingSeconds ?? 0}s
              </span>
            )}
          </div>

          {gs.phase === 'GAME_OVER' ? (
            <div className="fib-side" style={{ flex: 1, padding: 20, gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="fib-pill mint">{L.winner}</span>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '2rem', marginTop: 4 }}>
                    {rankedPlayers[0]?.name || '-'} ({gs.scores?.[rankedPlayers[0]?.id] || 0} {L.pts})
                  </div>
                </div>
                {masterBluffer && (
                  <div className="fib-pill">
                    {L.masterBluffer}: {masterBluffer.name} ({masterBluffer.count})
                  </div>
                )}
              </div>

              <div className="fib-score-list">
                {rankedPlayers.map((p, i) => (
                  <div key={p.id} className="fib-score-row" style={{ fontSize: '1.05rem', padding: '10px 14px' }}>
                    <span>
                      <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                    </span>
                    <strong>
                      {gs.scores?.[p.id] || 0} {L.pts}
                    </strong>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="fib-btn" style={{ flex: 1 }} onClick={startFreshMatch}>
                  {L.playAgain}
                </button>
                {onReturnToLobby && (
                  <button type="button" className="fib-btn cream" onClick={onReturnToLobby}>
                    {L.backLobby}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="fib-stage">
              <div className="fib-main">
                <div className="fib-fact-box">{promptText}</div>

                {gs.phase === 'WRITING' && (
                  <>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#e59f3c' }}>
                      {L.writeTitle} ({Object.keys(gs.lockedLies || {}).length}/{activePlayers.length} {L.lockedIn})
                    </div>
                    <div className="fib-roster">
                      {activePlayers.map((p) => {
                        const done = Boolean(gs.lockedLies?.[p.id]);
                        return (
                          <span key={p.id} className={`fib-player-chip ${done ? 'done' : ''}`}>
                            <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.color, border: '1.5px solid #111312' }} />
                            {p.name} {done ? '✓' : '...'}
                          </span>
                        );
                      })}
                    </div>
                    <button type="button" className="fib-btn cream" style={{ alignSelf: 'flex-start' }} onClick={openVoting}>
                      {L.skipWriting}
                    </button>
                  </>
                )}

                {gs.phase === 'VOTING' && (
                  <>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#2ec4b6' }}>
                      {L.voteTitle} ({Object.keys(gs.lockedVotes || {}).length}/{activePlayers.length} {L.voted})
                    </div>
                    <div className="fib-choices-grid">
                      {(gs.options || []).map((opt, idx) => (
                        <div key={opt.id} className="fib-choice-card">
                          <div className="fib-choice-text">
                            {idx + 1}. {opt.text}
                          </div>
                        </div>
                      ))}
                    </div>
                    <button type="button" className="fib-btn cream" style={{ alignSelf: 'flex-start' }} onClick={openReveal}>
                      {L.revealNow}
                    </button>
                  </>
                )}

                {gs.phase === 'REVEAL' && gs.reveal && (
                  <>
                    <div className="fib-choices-grid">
                      {(gs.reveal.cards || []).map((c) => {
                        const authorNames = (c.authors || []).map((id) => playerMap[id]?.name).filter(Boolean).join(', ');
                        const voterNames = (c.voters || []).map((id) => playerMap[id]?.name).filter(Boolean).join(', ');
                        return (
                          <div
                            key={c.id}
                            className={`fib-choice-card ${c.isTruth ? 'is-truth' : c.voters?.length ? 'is-fooled' : ''}`}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <span className="fib-choice-text">{c.text}</span>
                              {c.isTruth && <span className="fib-pill">{L.truthBadge}</span>}
                            </div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, opacity: 0.85 }}>
                              {c.isTruth
                                ? `${L.foundBy}: ${voterNames || L.nobody}`
                                : `${c.isHouse ? L.houseLie : `${L.writtenBy} ${authorNames}`} · ${L.fooled}: ${voterNames || L.nobody}`}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <button type="button" className="fib-btn" style={{ alignSelf: 'flex-start' }} onClick={handleNextOrFinish}>
                      {gs.roundIndex + 1 < gs.totalRounds ? L.nextRound : L.seeWinner}
                    </button>
                  </>
                )}
              </div>

              {/* Right Sidebar: Live Standings */}
              <div className="fib-side">
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '0.95rem', textTransform: 'uppercase' }}>
                  {L.title} · {L.round} {gs.roundIndex + 1}/{gs.totalRounds}
                </div>
                <div className="fib-score-list">
                  {rankedPlayers.map((p, i) => {
                    const gain = gs.phase === 'REVEAL' ? gs.reveal?.roundGains?.[p.id] || 0 : 0;
                    return (
                      <div key={p.id} className="fib-score-row">
                        <span>
                          <span style={{ color: p.color }}>●</span> {i + 1}. {p.name}
                        </span>
                        <span>
                          {gain > 0 && <span style={{ color: '#14453a', marginRight: 6 }}>+{gain}</span>}
                          <strong>{gs.scores?.[p.id] || 0}</strong>
                        </span>
                      </div>
                    );
                  })}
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
  const myRevealCard =
    gs.phase === 'REVEAL' && gs.reveal?.cards
      ? gs.reveal.cards.find((c) => (c.voters || []).includes(myId))
      : null;
  const myFooledCount =
    gs.phase === 'REVEAL' && gs.reveal?.cards
      ? gs.reveal.cards
          .filter((c) => (c.authors || []).includes(myId))
          .reduce((sum, c) => sum + (c.voters?.length || 0), 0)
      : 0;

  return (
    <>
      <style>{FIB_CSS}</style>
      <div className="fib-phone">
        <div className="fib-hud" style={{ padding: '6px 10px' }}>
          <span className="fib-title" style={{ fontSize: '0.9rem' }}>
            {L.round} {gs.roundIndex + 1}/{gs.totalRounds}
          </span>
          <span className="fib-pill">{gs.scores?.[myId] || 0} {L.pts}</span>
          {(gs.phase === 'WRITING' || gs.phase === 'VOTING') && gs.endAt > 0 && (
            <span className={`fib-clock ${(gs.remainingSeconds || 0) <= 8 ? 'urgent' : ''}`} style={{ fontSize: '1.15rem' }}>
              {gs.remainingSeconds ?? 0}s
            </span>
          )}
        </div>

        {gs.phase === 'WRITING' && (
          <div className="fib-side" style={{ flex: 1, gap: 12 }}>
            <div style={{ fontWeight: 900, fontSize: '1.05rem', lineHeight: 1.3 }}>{promptText}</div>
            {myLieSent || gs.lockedLies?.[myId] ? (
              <div style={{ padding: 16, background: '#2ec4b6', border: '2px solid #111312', borderRadius: 4, fontWeight: 900, textAlign: 'center' }}>
                {L.lieLocked}
              </div>
            ) : (
              <>
                <label htmlFor="fib-lie-input" style={{ fontSize: '0.82rem', fontWeight: 800 }}>
                  {L.writePromptHint}
                </label>
                <input
                  id="fib-lie-input"
                  type="text"
                  className="fib-input"
                  maxLength={55}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (errMsg) setErrMsg('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitLie();
                  }}
                />
                {errMsg && (
                  <div style={{ color: '#d64545', fontWeight: 900, fontSize: '0.86rem' }}>{errMsg}</div>
                )}
                <button type="button" className="fib-btn" onClick={() => submitLie()}>
                  {L.submitLie}
                </button>
                <button
                  type="button"
                  className="fib-btn cream"
                  onClick={() => {
                    const pool = lang === 'fr' ? gs.houseFr : gs.houseEn;
                    const pick = (pool && pool[Math.floor(Math.random() * pool.length)]) || 'cheese';
                    submitLie(pick, true);
                  }}
                >
                  {L.lieForMe}
                </button>
              </>
            )}
          </div>
        )}

        {gs.phase === 'VOTING' && (
          <div className="fib-side" style={{ flex: 1, gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{L.votePhoneHint}</div>
            {myVoteSent || gs.lockedVotes?.[myId] ? (
              <div style={{ padding: 16, background: '#2ec4b6', border: '2px solid #111312', borderRadius: 4, fontWeight: 900, textAlign: 'center' }}>
                {L.voteLocked}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(gs.options || [])
                  .filter((opt) => !(opt.authorIds || []).includes(myId))
                  .map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="fib-vote-btn"
                      onClick={() => submitVote(opt.id)}
                    >
                      {opt.text}
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}

        {(gs.phase === 'REVEAL' || gs.phase === 'GAME_OVER') && (
          <div className="fib-side" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 12 }}>
            {gs.phase === 'REVEAL' ? (
              <>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '1.3rem' }}>
                  {myRevealCard?.isTruth ? L.youFoundTruth : L.youGotFooled}
                </div>
                {myFooledCount > 0 && (
                  <span className="fib-pill mint">
                    {L.youFooledCount} {myFooledCount} {L.playersWord}
                  </span>
                )}
              </>
            ) : (
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 900, fontSize: '1.45rem' }}>
                {L.winner}: {rankedPlayers[0]?.name || '-'}
              </div>
            )}
            {renderReactions && <div style={{ width: '100%' }}>{renderReactions()}</div>}
          </div>
        )}
      </div>
    </>
  );
}
