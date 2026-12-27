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
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

/* ============================================================================
 *  320 BILINGUAL EN (BRITISH ENGLISH) / FR CODENAMES WORD BANK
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
  ['Pound', 'Livre'],
  ['Cricket', 'Cricket'],
  ['Chip', 'Jeton'],
  ['Shadow', 'Ombre'],
  ['Key', 'Clé'],
  ['Ghost', 'Fantôme'],
  ['Diamond', 'Diamant'],
  ['Train', 'Train'],
  ['Anchor', 'Ancre'],
  ['Apple', 'Pomme'],
  ['Armour', 'Armure'],
  ['Arrow', 'Flèche'],
  ['Atlas', 'Atlas'],
  ['Badge', 'Insigne'],
  ['Balloon', 'Ballon'],
  ['Band', 'Bande'],
  ['Bark', 'Écorce'],
  ['Barrel', 'Tonneau'],
  ['Bat', 'Chauve-souris'],
  ['Battery', 'Batterie'],
  ['Beach', 'Plage'],
  ['Bear', 'Ours'],
  ['Beat', 'Rythme'],
  ['Bed', 'Lit'],
  ['Bell', 'Cloche'],
  ['Belt', 'Ceinture'],
  ['Berry', 'Baie'],
  ['Bill', 'Facture'],
  ['Biscuit', 'Biscuit'],
  ['Blade', 'Lame'],
  ['Block', 'Bloc'],
  ['Board', 'Planche'],
  ['Bolt', 'Boulon'],
  ['Bomb', 'Bombe'],
  ['Bond', 'Lien'],
  ['Bone', 'Os'],
  ['Bonnet', 'Capot'],
  ['Book', 'Livre'],
  ['Boom', 'Boom'],
  ['Bottle', 'Bouteille'],
  ['Bow', 'Arc'],
  ['Box', 'Boîte'],
  ['Branch', 'Branche'],
  ['Brass', 'Laiton'],
  ['Bread', 'Pain'],
  ['Brick', 'Brique'],
  ['Brush', 'Brosse'],
  ['Bubble', 'Bulle'],
  ['Buck', 'Cerf'],
  ['Bug', 'Insecte'],
  ['Bugle', 'Clairon'],
  ['Bulb', 'Ampoule'],
  ['Bull', 'Taureau'],
  ['Button', 'Bouton'],
  ['Cab', 'Taxi'],
  ['Cabin', 'Cabane'],
  ['Cable', 'Câble'],
  ['Cactus', 'Cactus'],
  ['Cage', 'Cage'],
  ['Cake', 'Gâteau'],
  ['Calf', 'Veau'],
  ['Camel', 'Chameau'],
  ['Camera', 'Caméra'],
  ['Camp', 'Camp'],
  ['Canal', 'Canal'],
  ['Candle', 'Bougie'],
  ['Cannon', 'Canon'],
  ['Canvas', 'Toile'],
  ['Cap', 'Casquette'],
  ['Cape', 'Cap'],
  ['Capital', 'Capitale'],
  ['Car', 'Voiture'],
  ['Card', 'Carte'],
  ['Carpet', 'Tapis'],
  ['Carrot', 'Carotte'],
  ['Case', 'Valise'],
  ['Castle', 'Château'],
  ['Cat', 'Chat'],
  ['Cave', 'Grotte'],
  ['Cell', 'Cellule'],
  ['Centre', 'Centre'],
  ['Chain', 'Chaîne'],
  ['Chair', 'Chaise'],
  ['Chalk', 'Craie'],
  ['Chamber', 'Chambre'],
  ['Channel', 'Canal'],
  ['Charge', 'Charge'],
  ['Charm', 'Charme'],
  ['Chart', 'Carte'],
  ['Check', 'Échec'],
  ['Cheese', 'Fromage'],
  ['Cheque', 'Chèque'],
  ['Cherry', 'Cerise'],
  ['Chest', 'Coffre'],
  ['Chick', 'Poussin'],
  ['Chimney', 'Cheminée'],
  ['China', 'Porcelaine'],
  ['Choir', 'Choeur'],
  ['Church', 'Église'],
  ['Cider', 'Cidre'],
  ['Circle', 'Cercle'],
  ['Circus', 'Cirque'],
  ['Cliff', 'Falaise'],
  ['Cloak', 'Manteau'],
  ['Clock', 'Horloge'],
  ['Cloud', 'Nuage'],
  ['Club', 'Club'],
  ['Coach', 'Car'],
  ['Coal', 'Charbon'],
  ['Coast', 'Côte'],
  ['Coat', 'Manteau'],
  ['Code', 'Code'],
  ['Coffee', 'Café'],
  ['Coil', 'Bobine'],
  ['Coin', 'Pièce'],
  ['Cold', 'Froid'],
  ['Collar', 'Col'],
  ['Comb', 'Peigne'],
  ['Comet', 'Comète'],
  ['Compass', 'Boussole'],
  ['Concert', 'Concert'],
  ['Cone', 'Cône'],
  ['Copper', 'Cuivre'],
  ['Coral', 'Corail'],
  ['Cord', 'Corde'],
  ['Cork', 'Bouchon'],
  ['Corn', 'Maïs'],
  ['Corner', 'Coin'],
  ['Cotton', 'Coton'],
  ['Court', 'Cour'],
  ['Cover', 'Couverture'],
  ['Crab', 'Crabe'],
  ['Craft', 'Artisanat'],
  ['Crane', 'Grue'],
  ['Crate', 'Caisse'],
  ['Cream', 'Crème'],
  ['Creek', 'Crique'],
  ['Crest', 'Crête'],
  ['Cross', 'Croix'],
  ['Crow', 'Corbeau'],
  ['Cruise', 'Croisière'],
  ['Crumb', 'Miette'],
  ['Crystal', 'Cristal'],
  ['Cube', 'Cube'],
  ['Cup', 'Tasse'],
  ['Current', 'Courant'],
  ['Curtain', 'Rideau'],
  ['Cushion', 'Coussin'],
  ['Cycle', 'Cycle'],
  ['Dagger', 'Dague'],
  ['Daisy', 'Marguerite'],
  ['Dam', 'Barrage'],
  ['Dance', 'Danse'],
  ['Dart', 'Fléchette'],
  ['Date', 'Date'],
  ['Dawn', 'Aube'],
  ['Deck', 'Pont'],
  ['Deer', 'Cerf'],
  ['Delta', 'Delta'],
  ['Den', 'Tanière'],
  ['Desert', 'Désert'],
  ['Desk', 'Bureau'],
  ['Dial', 'Cadran'],
  ['Dice', 'Dé'],
  ['Diner', 'Bistrot'],
  ['Dish', 'Plat'],
  ['Dock', 'Quai'],
  ['Doctor', 'Docteur'],
  ['Dome', 'Dôme'],
  ['Domino', 'Domino'],
  ['Door', 'Porte'],
  ['Draft', 'Brouillon'],
  ['Dragon', 'Dragon'],
  ['Drain', 'Égout'],
  ['Drama', 'Drame'],
  ['Drawer', 'Tiroir'],
  ['Dream', 'Rêve'],
  ['Dress', 'Robe'],
  ['Drift', 'Dérive'],
  ['Drill', 'Perceuse'],
  ['Drop', 'Goutte'],
  ['Drum', 'Tambour'],
  ['Duck', 'Canard'],
  ['Duel', 'Duel'],
  ['Duke', 'Duc'],
  ['Dune', 'Dune'],
  ['Dust', 'Poussière'],
  ['Dwarf', 'Nain'],
  ['Eagle', 'Aigle'],
  ['Earth', 'Terre'],
  ['Echo', 'Écho'],
  ['Edge', 'Bord'],
  ['Egg', 'Oeuf'],
  ['Elbow', 'Coude'],
  ['Elm', 'Orme'],
  ['Ember', 'Braise'],
  ['Emerald', 'Émeraude'],
  ['Empire', 'Empire'],
  ['Engine', 'Moteur'],
  ['Estate', 'Domaine'],
  ['Eye', 'Oeil'],
  ['Fable', 'Fable'],
  ['Fabric', 'Tissu'],
  ['Face', 'Visage'],
  ['Fair', 'Foire'],
  ['Falcon', 'Faucon'],
  ['Fall', 'Chute'],
  ['Fan', 'Éventail'],
  ['Fang', 'Croc'],
  ['Farm', 'Ferme'],
  ['Feast', 'Festin'],
  ['Feather', 'Plume'],
  ['Fence', 'Clôture'],
  ['Ferry', 'Ferry'],
  ['Field', 'Champ'],
  ['Fig', 'Figue'],
  ['File', 'Dossier'],
  ['Film', 'Film'],
  ['Fin', 'Nageoire'],
  ['Fire', 'Feu'],
  ['Firm', 'Firme'],
  ['Fish', 'Poisson'],
  ['Flag', 'Drapeau'],
  ['Flame', 'Flamme'],
  ['Flask', 'Flacon'],
  ['Fleet', 'Flotte'],
  ['Flight', 'Vol'],
  ['Flint', 'Silex'],
  ['Float', 'Flotteur'],
  ['Flood', 'Crue'],
  ['Floor', 'Sol'],
  ['Flour', 'Farine'],
  ['Flower', 'Fleur'],
  ['Flute', 'Flûte'],
  ['Fly', 'Mouche'],
  ['Foam', 'Mousse'],
  ['Fog', 'Brouillard'],
  ['Foil', 'Fleuret'],
  ['Fold', 'Pli'],
  ['Foot', 'Pied'],
  ['Force', 'Force'],
  ['Ford', 'Gué'],
  ['Forest', 'Forêt'],
  ['Forge', 'Forge'],
  ['Fork', 'Fourchette'],
  ['Form', 'Forme'],
  ['Fort', 'Fort'],
  ['Fossil', 'Fossile'],
  ['Fox', 'Renard'],
  ['Frame', 'Cadre'],
  ['Frost', 'Gel'],
  ['Fruit', 'Fruit'],
  ['Fuel', 'Carburant'],
  ['Fume', 'Vapeur'],
  ['Fuse', 'Fusible'],
  ['Gale', 'Tempête'],
  ['Gallery', 'Galerie'],
  ['Game', 'Jeu'],
  ['Garden', 'Jardin'],
  ['Garnet', 'Grenat'],
  ['Gate', 'Portail'],
  ['Gauge', 'Jauge'],
  ['Gear', 'Engrenage'],
  ['Gem', 'Gemme'],
  ['Genie', 'Génie'],
  ['Giant', 'Géant'],
  ['Ginger', 'Gingembre'],
  ['Glacier', 'Glacier'],
  ['Glass', 'Verre'],
  ['Glove', 'Gant'],
  ['Glow', 'Lueur'],
  ['Glue', 'Colle'],
  ['Goat', 'Chèvre'],
  ['Gold', 'Or'],
  ['Golf', 'Golf'],
  ['Gong', 'Gong'],
  ['Goose', 'Oie'],
  ['Gorge', 'Gorge'],
  ['Gown', 'Robe'],
  ['Grace', 'Grâce'],
  ['Grade', 'Note'],
  ['Grain', 'Grain'],
  ['Granite', 'Granit'],
  ['Grape', 'Raisin'],
  ['Graph', 'Graphe'],
  ['Grass', 'Herbe'],
  ['Gravel', 'Gravier'],
  ['Green', 'Vert'],
  ['Grid', 'Grille'],
  ['Grill', 'Gril'],
  ['Grip', 'Prise'],
  ['Grove', 'Bosquet'],
  ['Guard', 'Garde'],
  ['Guide', 'Guide'],
  ['Guild', 'Guilde'],
  ['Guitar', 'Guitare'],
  ['Gulf', 'Golfe'],
  ['Gull', 'Mouette'],
  ['Gum', 'Gomme'],
  ['Gutter', 'Gouttière'],
  ['Habit', 'Habitude'],
  ['Hail', 'Grêle'],
  ['Hall', 'Salle'],
  ['Halo', 'Halo'],
  ['Hammer', 'Marteau'],
  ['Hammock', 'Hamac'],
  ['Hand', 'Main'],
  ['Harbour', 'Port'],
  ['Harp', 'Harpe'],
  ['Harvest', 'Récolte'],
  ['Hat', 'Chapeau'],
  ['Hatch', 'Trappe'],
  ['Hawk', 'Faucon'],
  ['Hay', 'Foin'],
  ['Hazel', 'Noisette'],
  ['Head', 'Tête'],
  ['Heart', 'Coeur'],
  ['Hearth', 'Foyer'],
  ['Heath', 'Lande'],
  ['Hedge', 'Haie'],
  ['Heel', 'Talon'],
  ['Helm', 'Gouvernail'],
  ['Helmet', 'Casque'],
  ['Herb', 'Herbe'],
  ['Herd', 'Troupeau'],
  ['Hero', 'Héros'],
  ['Heron', 'Héron'],
  ['Hinge', 'Charnière'],
  ['Hive', 'Ruche'],
  ['Hoard', 'Trésor'],
  ['Hockey', 'Hockey'],
  ['Holly', 'Houx'],
  ['Honey', 'Miel'],
  ['Hood', 'Capuche'],
  ['Hook', 'Crochet'],
  ['Hoop', 'Cerceau'],
  ['Horn', 'Corne'],
  ['Horse', 'Cheval'],
  ['Hose', 'Tuyau'],
  ['Host', 'Hôte'],
  ['Hotel', 'Hôtel'],
  ['Hound', 'Limier'],
  ['House', 'Maison'],
  ['Hub', 'Moyeu'],
  ['Hull', 'Coque'],
  ['Husk', 'Cosse'],
  ['Ice', 'Glace'],
  ['Icon', 'Icône'],
  ['Idol', 'Idole'],
  ['Igloo', 'Igloo'],
  ['Image', 'Image'],
  ['Imp', 'Lutin'],
  ['Index', 'Index'],
  ['Indigo', 'Indigo'],
  ['Ink', 'Encre'],
  ['Inn', 'Auberge'],
  ['Iron', 'Fer'],
  ['Island', 'Île'],
  ['Ivory', 'Ivoire'],
  ['Ivy', 'Lierre'],
  ['Jack', 'Valet'],
  ['Jacket', 'Veste'],
  ['Jade', 'Jade'],
  ['Jam', 'Confiture'],
  ['Jar', 'Bocal'],
  ['Jaw', 'Mâchoire'],
  ['Jazz', 'Jazz'],
  ['Jet', 'Jet'],
  ['Jewel', 'Bijou'],
  ['Jigsaw', 'Puzzle'],
  ['Joker', 'Joker'],
  ['Jolly', 'Joyeux'],
  ['Journal', 'Journal'],
  ['Judge', 'Juge'],
  ['Jug', 'Cruche'],
  ['Juice', 'Jus'],
  ['Jumper', 'Pull'],
  ['Jungle', 'Jungle'],
  ['Jury', 'Jury'],
  ['Keel', 'Quille'],
  ['Keep', 'Donjon'],
  ['Kelp', 'Varech'],
  ['Kennel', 'Chenil'],
  ['Kernel', 'Noyau'],
  ['Kettle', 'Bouilloire'],
  ['Kiln', 'Four'],
  ['Kilt', 'Kilt'],
  ['King', 'Roi'],
  ['Kiosk', 'Kiosque'],
  ['Kit', 'Trousse'],
  ['Kite', 'Cerf-volant'],
  ['Kiwi', 'Kiwi'],
  ['Knife', 'Couteau'],
  ['Knight', 'Chevalier'],
  ['Knob', 'Bouton'],
  ['Knot', 'Noeud'],
  ['Label', 'Étiquette'],
  ['Lace', 'Dentelle'],
  ['Ladder', 'Échelle'],
  ['Ladle', 'Louche'],
  ['Lagoon', 'Lagune'],
  ['Lake', 'Lac'],
  ['Lamb', 'Agneau'],
  ['Lamp', 'Lampe'],
  ['Lance', 'Lance'],
  ['Lane', 'Ruelle'],
  ['Lantern', 'Lanterne'],
  ['Lap', 'Tour'],
  ['Lark', 'Alouette'],
  ['Laser', 'Laser'],
  ['Latch', 'Loquet'],
  ['Laurel', 'Laurier'],
  ['Lava', 'Lave'],
  ['Lawn', 'Pelouse'],
  ['Lead', 'Plomb'],
  ['Leaf', 'Feuille'],
  ['League', 'Ligue'],
  ['Leather', 'Cuir'],
  ['Ledge', 'Corniche'],
  ['Ledger', 'Registre'],
  ['Leek', 'Poireau'],
  ['Legend', 'Légende'],
  ['Lemon', 'Citron'],
  ['Lens', 'Lentille'],
  ['Leopard', 'Léopard'],
  ['Letter', 'Lettre'],
  ['Level', 'Niveau'],
  ['Lever', 'Levier'],
  ['Library', 'Bibliothèque'],
  ['Lift', 'Ascenseur'],
  ['Light', 'Lumière'],
  ['Lilac', 'Lilas'],
  ['Lily', 'Lys'],
  ['Limb', 'Membre'],
  ['Lime', 'Citron'],
  ['Line', 'Ligne'],
  ['Linen', 'Lin'],
  ['Link', 'Maillon'],
  ['Lion', 'Lion'],
  ['Liquid', 'Liquide'],
  ['Lizard', 'Lézard'],
  ['Loaf', 'Miche'],
  ['Lobby', 'Hall'],
  ['Lobster', 'Homard'],
  ['Loch', 'Loch'],
  ['Lock', 'Serrure'],
  ['Locket', 'Médaillon'],
  ['Lodge', 'Chalet'],
  ['Loft', 'Grenier'],
  ['Log', 'Bûche'],
  ['Loom', 'Métier'],
  ['Loop', 'Boucle'],
  ['Lorry', 'Camion'],
  ['Lotus', 'Lotus'],
  ['Lounge', 'Salon'],
  ['Lute', 'Luth'],
  ['Lynx', 'Lynx'],
  ['Lyre', 'Lyre'],
  ['Mace', 'Masse'],
  ['Magnet', 'Aimant'],
  ['Magpie', 'Pie'],
  ['Mail', 'Courrier'],
  ['Maize', 'Maïs'],
  ['Mallet', 'Maillet'],
  ['Mammoth', 'Mammouth'],
  ['Mane', 'Crinière'],
  ['Mango', 'Mangue'],
  ['Manor', 'Manoir'],
  ['Mantle', 'Manteau'],
  ['Map', 'Carte'],
  ['Maple', 'Érable'],
  ['Marble', 'Marbre'],
  ['March', 'Marche'],
  ['Mare', 'Jument'],
  ['Margin', 'Marge'],
  ['Market', 'Marché'],
  ['Marsh', 'Marais'],
  ['Mask', 'Masque'],
  ['Mason', 'Maçon'],
  ['Mast', 'Mât'],
  ['Match', 'Allumette'],
  ['Matrix', 'Matrice'],
  ['Maze', 'Labyrinthe'],
  ['Meadow', 'Prairie'],
  ['Medal', 'Médaille'],
  ['Melon', 'Melon'],
  ['Memo', 'Mémo'],
  ['Menu', 'Menu'],
  ['Mesh', 'Maille'],
  ['Metal', 'Métal'],
  ['Meteor', 'Météore'],
  ['Metre', 'Mètre'],
  ['Mice', 'Souris'],
  ['Midge', 'Moucheron'],
  ['Mile', 'Mille'],
  ['Milk', 'Lait'],
  ['Mill', 'Moulin'],
  ['Mime', 'Mime'],
  ['Mine', 'Mine'],
  ['Mint', 'Menthe'],
  ['Mirror', 'Miroir'],
  ['Mist', 'Brume'],
  ['Mitre', 'Mitre'],
  ['Moat', 'Douve'],
  ['Model', 'Modèle'],
  ['Mole', 'Taupe'],
  ['Monarch', 'Monarque'],
  ['Monk', 'Moine'],
  ['Monkey', 'Singe'],
  ['Moon', 'Lune'],
  ['Moor', 'Lande'],
  ['Moose', 'Élan'],
  ['Mop', 'Balai'],
  ['Moral', 'Morale'],
  ['Mortar', 'Mortier'],
  ['Mosaic', 'Mosaïque'],
  ['Moss', 'Mousse'],
  ['Moth', 'Papillon'],
  ['Motor', 'Moteur'],
  ['Motto', 'Devise'],
  ['Mould', 'Moule'],
  ['Mount', 'Mont'],
  ['Mouse', 'Souris'],
  ['Moustache', 'Moustache'],
  ['Mouth', 'Bouche'],
  ['Muffin', 'Muffin'],
  ['Mug', 'Tasse'],
  ['Mule', 'Mule'],
  ['Mummy', 'Momie'],
  ['Mural', 'Fresque'],
  ['Museum', 'Musée'],
  ['Music', 'Musique'],
  ['Musket', 'Mousquet'],
  ['Mustard', 'Moutarde'],
  ['Myth', 'Mythe'],
  ['Nail', 'Clou'],
  ['Nape', 'Nuque'],
  ['Napkin', 'Serviette'],
  ['Nectar', 'Nectar'],
  ['Needle', 'Aiguille'],
  ['Neon', 'Néon'],
  ['Nerve', 'Nerf'],
  ['Nest', 'Nid'],
  ['Net', 'Filet'],
  ['Nettle', 'Ortie'],
  ['Newt', 'Triton'],
  ['Nickel', 'Nickel'],
  ['Night', 'Nuit'],
  ['Ninja', 'Ninja'],
  ['Noble', 'Noble'],
  ['Node', 'Noeud'],
  ['Noon', 'Midi'],
  ['North', 'Nord'],
  ['Note', 'Note'],
  ['Novel', 'Roman'],
  ['Nozzle', 'Buse'],
  ['Nugget', 'Pépite'],
  ['Nurse', 'Infirmière'],
  ['Nut', 'Noix'],
  ['Nutmeg', 'Muscade'],
  ['Nylon', 'Nylon'],
  ['Oak', 'Chêne'],
  ['Oar', 'Rame'],
  ['Oasis', 'Oasis'],
  ['Oat', 'Avoine'],
  ['Oath', 'Serment'],
  ['Oboe', 'Hautbois'],
  ['Ocean', 'Océan'],
  ['Ochre', 'Ocre'],
  ['Octopus', 'Poulpe'],
  ['Ode', 'Ode'],
  ['Oil', 'Huile'],
  ['Olive', 'Olive'],
  ['Omen', 'Présage'],
  ['Onion', 'Oignon'],
  ['Onyx', 'Onyx'],
  ['Opal', 'Opale'],
  ['Opera', 'Opéra'],
  ['Optic', 'Optique'],
  ['Oracle', 'Oracle'],
  ['Orange', 'Orange'],
  ['Orb', 'Orbe'],
  ['Orbit', 'Orbite'],
  ['Orchard', 'Verger'],
  ['Orchid', 'Orchidée'],
  ['Order', 'Ordre'],
  ['Ore', 'Minerai'],
  ['Organ', 'Orgue'],
  ['Origami', 'Origami'],
  ['Oriole', 'Loriot'],
  ['Osprey', 'Balbuzard'],
  ['Ostrich', 'Autruche'],
  ['Otter', 'Loutre'],
  ['Ounce', 'Once'],
  ['Oven', 'Four'],
  ['Owl', 'Hibou'],
  ['Ox', 'Boeuf'],
  ['Oyster', 'Huître'],
  ['Ozone', 'Ozone'],
  ['Pack', 'Meute'],
  ['Pad', 'Bloc'],
  ['Paddle', 'Pagaie'],
  ['Page', 'Page'],
  ['Pagoda', 'Pagode'],
  ['Pail', 'Seau'],
  ['Paint', 'Peinture'],
  ['Palace', 'Palais'],
  ['Palette', 'Palette'],
  ['Palm', 'Paume'],
  ['Pan', 'Poêle'],
  ['Panda', 'Panda'],
  ['Pane', 'Vitre'],
  ['Panel', 'Panneau'],
  ['Pansy', 'Pensée'],
  ['Panther', 'Panthère'],
  ['Pantry', 'Garde-manger'],
  ['Paper', 'Papier'],
  ['Papyrus', 'Papyrus'],
  ['Parade', 'Parade'],
  ['Parcel', 'Colis'],
  ['Park', 'Parc'],
  ['Parlour', 'Salon'],
  ['Parrot', 'Perroquet'],
  ['Parsley', 'Persil'],
  ['Part', 'Pièce'],
  ['Party', 'Fête'],
  ['Pass', 'Col'],
  ['Pasta', 'Pâtes'],
  ['Paste', 'Pâte'],
  ['Pastry', 'Pâtisserie'],
  ['Patch', 'Pièce'],
  ['Patent', 'Brevet'],
  ['Path', 'Sentier'],
  ['Patio', 'Patio'],
  ['Patrol', 'Patrouille'],
  ['Pattern', 'Motif'],
  ['Pause', 'Pause'],
  ['Pavement', 'Trottoir'],
  ['Paw', 'Patte'],
  ['Pawn', 'Pion'],
  ['Pea', 'Pois'],
  ['Peace', 'Paix'],
  ['Peach', 'Pêche'],
  ['Peacock', 'Paon'],
  ['Peak', 'Sommet'],
  ['Peanut', 'Cacahuète'],
  ['Pear', 'Poire'],
  ['Pearl', 'Perle'],
  ['Peat', 'Tourbe'],
  ['Pebble', 'Galet'],
  ['Pedal', 'Pédale'],
  ['Peel', 'Pelure'],
  ['Peg', 'Cheville'],
  ['Pelican', 'Pélican'],
  ['Pelt', 'Fourrure'],
  ['Pen', 'Stylo'],
  ['Pencil', 'Crayon'],
  ['Pendant', 'Pendentif'],
  ['Penguin', 'Manchot'],
  ['Penny', 'Sou'],
  ['Pepper', 'Poivre'],
  ['Perch', 'Perche'],
  ['Perfume', 'Parfum'],
  ['Peril', 'Péril'],
  ['Permit', 'Permis'],
  ['Pestle', 'Pilon'],
  ['Petal', 'Pétale'],
  ['Petrol', 'Essence'],
  ['Pewter', 'Étain'],
  ['Phantom', 'Fantôme'],
  ['Phase', 'Phase'],
  ['Phoenix', 'Phénix'],
  ['Phone', 'Téléphone'],
  ['Photo', 'Photo'],
  ['Piano', 'Piano'],
  ['Picnic', 'Pique-nique'],
  ['Pie', 'Tarte'],
  ['Pier', 'Jetée'],
  ['Pigeon', 'Pigeon'],
  ['Pike', 'Brochet'],
  ['Pillar', 'Pilier'],
  ['Pillow', 'Oreiller'],
  ['Pilot', 'Pilote'],
  ['Pin', 'Épingle'],
  ['Pine', 'Pin'],
  ['Pint', 'Pinte'],
  ['Pipe', 'Tuyau'],
  ['Pirate', 'Pirate'],
  ['Pistol', 'Pistolet'],
  ['Piston', 'Piston'],
  ['Pit', 'Fosse'],
  ['Pivot', 'Pivot'],
  ['Pixel', 'Pixel'],
  ['Pizza', 'Pizza'],
  ['Plaid', 'Tartan'],
  ['Plain', 'Plaine'],
  ['Plan', 'Plan'],
  ['Plane', 'Avion'],
  ['Planet', 'Planète'],
  ['Plank', 'Planche'],
  ['Plant', 'Plante'],
  ['Plaque', 'Plaque'],
  ['Plasma', 'Plasma'],
  ['Plaster', 'Plâtre'],
  ['Plate', 'Assiette'],
  ['Platform', 'Quai'],
  ['Platter', 'Plateau'],
  ['Plaza', 'Place'],
  ['Pledge', 'Gage'],
  ['Plinth', 'Socle'],
  ['Plot', 'Complot'],
  ['Plough', 'Charrue'],
  ['Plum', 'Prune'],
  ['Plume', 'Panache'],
  ['Plunge', 'Plongeon'],
  ['Plush', 'Peluche'],
  ['Pocket', 'Poche'],
  ['Pod', 'Cosse'],
  ['Podium', 'Podium'],
  ['Poem', 'Poème'],
  ['Poet', 'Poète'],
  ['Point', 'Pointe'],
  ['Poison', 'Poison'],
  ['Poker', 'Poker'],
  ['Pole', 'Pôle'],
  ['Police', 'Police'],
  ['Polish', 'Vernis'],
  ['Pollen', 'Pollen'],
  ['Polo', 'Polo'],
  ['Pond', 'Étang'],
  ['Pony', 'Poney'],
  ['Pool', 'Piscine'],
  ['Poppy', 'Coquelicot'],
  ['Porch', 'Porche'],
  ['Pore', 'Pore'],
  ['Port', 'Port'],
  ['Portal', 'Portail'],
  ['Porter', 'Porteur'],
  ['Pose', 'Pose'],
  ['Post', 'Poste'],
  ['Poster', 'Affiche'],
  ['Pot', 'Pot'],
  ['Potato', 'Patate'],
  ['Potion', 'Potion'],
  ['Pouch', 'Bourse'],
  ['Powder', 'Poudre'],
  ['Power', 'Pouvoir'],
  ['Prawn', 'Crevette'],
  ['Press', 'Presse'],
  ['Prey', 'Proie'],
  ['Price', 'Prix'],
  ['Pride', 'Fierté'],
  ['Prime', 'Prime'],
  ['Prince', 'Prince'],
  ['Print', 'Empreinte'],
  ['Prism', 'Prisme'],
  ['Prison', 'Prison'],
  ['Prize', 'Prix'],
  ['Probe', 'Sonde'],
  ['Profile', 'Profil'],
  ['Profit', 'Profit'],
  ['Prom', 'Bal'],
  ['Prompt', 'Indice'],
  ['Prong', 'Dent'],
  ['Proof', 'Preuve'],
  ['Prop', 'Accessoire'],
  ['Prose', 'Prose'],
  ['Prow', 'Proue'],
  ['Proxy', 'Mandat'],
  ['Prune', 'Pruneau'],
  ['Pub', 'Pub'],
  ['Puck', 'Palet'],
  ['Puddle', 'Flaque'],
  ['Puff', 'Bouffée'],
  ['Puffin', 'Macareux'],
  ['Pug', 'Carlin'],
  ['Pulley', 'Poulie'],
  ['Pulp', 'Pulpe'],
  ['Pulse', 'Pouls'],
  ['Puma', 'Puma'],
  ['Pump', 'Pompe'],
  ['Pumpkin', 'Citrouille'],
  ['Punch', 'Punch'],
  ['Pupil', 'Élève'],
  ['Puppet', 'Marionnette'],
  ['Puppy', 'Chiot'],
  ['Purse', 'Bourse'],
  ['Puzzle', 'Énigme'],
  ['Pyramid', 'Pyramide'],
  ['Python', 'Python'],
  ['Quail', 'Caille'],
  ['Quake', 'Séisme'],
  ['Quarry', 'Carrière'],
  ['Quart', 'Quart'],
  ['Quartz', 'Quartz'],
  ['Quay', 'Quai'],
  ['Queen', 'Reine'],
  ['Quest', 'Quête'],
  ['Quiche', 'Quiche'],
  ['Quid', 'Livre'],
  ['Quill', 'Plume'],
  ['Quilt', 'Couette'],
  ['Quince', 'Coing'],
  ['Quirk', 'Manie'],
  ['Quiver', 'Carquois'],
  ['Quiz', 'Quiz'],
  ['Quota', 'Quota'],
  ['Quote', 'Citation'],
  ['Rabbit', 'Lapin'],
  ['Race', 'Course'],
  ['Rack', 'Étagère'],
  ['Racket', 'Raquette'],
  ['Radar', 'Radar'],
  ['Radio', 'Radio'],
  ['Radish', 'Radis'],
  ['Radius', 'Rayon'],
  ['Raffle', 'Tombola'],
  ['Raft', 'Radeau'],
  ['Rafter', 'Chevron'],
  ['Rag', 'Chiffon'],
  ['Raid', 'Raid'],
  ['Rail', 'Rail'],
  ['Rain', 'Pluie'],
  ['Rainbow', 'Arc-en-ciel'],
  ['Raisin', 'Raisin'],
  ['Rake', 'Râteau'],
  ['Rally', 'Rallye'],
  ['Ram', 'Bélier'],
  ['Ramp', 'Rampe'],
  ['Ranch', 'Ranch'],
  ['Range', 'Chaîne'],
  ['Rank', 'Rang'],
  ['Ransom', 'Rançon'],
  ['Rapid', 'Rapide'],
  ['Raptor', 'Rapace'],
  ['Rasp', 'Râpe'],
  ['Rat', 'Rat'],
  ['Rate', 'Taux'],
  ['Ration', 'Ration'],
  ['Rattle', 'Hochet'],
  ['Raven', 'Corbeau'],
  ['Ravine', 'Ravin'],
  ['Ray', 'Rayon'],
  ['Razor', 'Rasoir'],
  ['Reach', 'Portée'],
  ['Realm', 'Royaume'],
  ['Ream', 'Rame'],
  ['Reaper', 'Faucheur'],
  ['Rebel', 'Rebelle'],
  ['Receipt', 'Reçu'],
  ['Recipe', 'Recette'],
  ['Record', 'Disque'],
  ['Red', 'Rouge'],
  ['Reed', 'Roseau'],
  ['Reef', 'Récif'],
  ['Reel', 'Bobine'],
  ['Refuge', 'Refuge'],
  ['Regent', 'Régent'],
  ['Region', 'Région'],
  ['Reign', 'Règne'],
  ['Rein', 'Rêne'],
  ['Relic', 'Relique'],
  ['Relief', 'Relief'],
  ['Relish', 'Condiment'],
  ['Remedy', 'Remède'],
  ['Remote', 'Télécommande'],
  ['Rent', 'Loyer'],
  ['Replica', 'Réplique'],
  ['Report', 'Rapport'],
  ['Reptile', 'Reptile'],
  ['Rescue', 'Secours'],
  ['Reserve', 'Réserve'],
  ['Resin', 'Résine'],
  ['Resort', 'Station'],
  ['Rest', 'Repos'],
  ['Retail', 'Détail'],
  ['Retreat', 'Retraite'],
  ['Revenge', 'Vengeance'],
  ['Reverie', 'Rêverie'],
  ['Review', 'Revue'],
  ['Reward', 'Récompense'],
  ['Rhino', 'Rhino'],
  ['Rhubarb', 'Rhubarbe'],
  ['Rhyme', 'Rime'],
  ['Rhythm', 'Rythme'],
  ['Rib', 'Côte'],
  ['Ribbon', 'Ruban'],
  ['Rice', 'Riz'],
  ['Riddle', 'Énigme'],
  ['Ridge', 'Crête'],
  ['Rifle', 'Fusil'],
  ['Rift', 'Faille'],
  ['Rig', 'Gréement'],
  ['Rim', 'Jante'],
  ['Rime', 'Givre'],
  ['Rind', 'Écorce'],
  ['Rink', 'Patinoire'],
  ['Riot', 'Émeute'],
  ['Ripple', 'Onde'],
  ['Risk', 'Risque'],
  ['Ritual', 'Rituel'],
  ['Rival', 'Rival'],
  ['River', 'Rivière'],
  ['Rivet', 'Rivet'],
  ['Roach', 'Gardon'],
  ['Road', 'Route'],
  ['Roar', 'Rugissement'],
  ['Roast', 'Rôti'],
  ['Robe', 'Robe'],
  ['Robin', 'Rouge-gorge'],
  ['Robot', 'Robot'],
  ['Rock', 'Rocher'],
  ['Rocket', 'Fusée'],
  ['Rod', 'Tige'],
  ['Rodeo', 'Rodéo'],
  ['Rogue', 'Voyou'],
  ['Role', 'Rôle'],
  ['Roll', 'Rouleau'],
  ['Roller', 'Rouleau'],
  ['Roof', 'Toit'],
  ['Rook', 'Tour'],
  ['Room', 'Pièce'],
  ['Roost', 'Perchoir'],
  ['Root', 'Racine'],
  ['Rope', 'Corde'],
  ['Rose', 'Rose'],
  ['Rosette', 'Rosette'],
  ['Rosin', 'Résine'],
  ['Roster', 'Liste'],
  ['Rotor', 'Rotor'],
  ['Rouge', 'Rouge'],
  ['Round', 'Ronde'],
  ['Route', 'Route'],
  ['Rover', 'Vagabond'],
  ['Row', 'Rangée'],
  ['Royal', 'Royal'],
  ['Rubbish', 'Déchets'],
  ['Rubble', 'Gravats'],
  ['Ruby', 'Rubis'],
  ['Rudder', 'Gouvernail'],
  ['Ruffle', 'Volant'],
  ['Rug', 'Tapis'],
  ['Rugby', 'Rugby'],
  ['Ruin', 'Ruine'],
  ['Rule', 'Règle'],
  ['Ruler', 'Règle'],
  ['Rum', 'Rhum'],
  ['Rumble', 'Grondement'],
  ['Rumour', 'Rumeur'],
  ['Run', 'Course'],
  ['Rune', 'Rune'],
  ['Rung', 'Échelon'],
  ['Runway', 'Piste'],
  ['Rush', 'Jonc'],
  ['Rust', 'Rouille'],
  ['Rut', 'Ornière'],
  ['Rye', 'Seigle'],
  ['Sabre', 'Sabre'],
  ['Sack', 'Sac'],
  ['Saddle', 'Selle'],
  ['Safari', 'Safari'],
  ['Safe', 'Coffre'],
  ['Saffron', 'Safran'],
  ['Saga', 'Saga'],
  ['Sage', 'Sauge'],
  ['Sail', 'Voile'],
  ['Sailor', 'Marin'],
  ['Saint', 'Saint'],
  ['Salad', 'Salade'],
  ['Salary', 'Salaire'],
  ['Sale', 'Vente'],
  ['Salmon', 'Saumon'],
  ['Salon', 'Salon'],
  ['Salsa', 'Salsa'],
  ['Salt', 'Sel'],
  ['Salute', 'Salut'],
  ['Salvage', 'Sauvetage'],
  ['Salve', 'Baume'],
  ['Samba', 'Samba'],
  ['Sample', 'Échantillon'],
  ['Sand', 'Sable'],
  ['Sandal', 'Sandale'],
  ['Sap', 'Sève'],
  ['Sapphire', 'Saphir'],
  ['Sardine', 'Sardine'],
  ['Sari', 'Sari'],
  ['Sash', 'Écharpe'],
  ['Satchel', 'Cartable'],
  ['Satin', 'Satin'],
  ['Satire', 'Satire'],
  ['Saturn', 'Saturne'],
  ['Sauce', 'Sauce'],
  ['Saucer', 'Soucoupe'],
  ['Sauna', 'Sauna'],
  ['Sausage', 'Saucisse'],
  ['Savour', 'Saveur'],
  ['Saw', 'Scie'],
  ['Scale', 'Écaille'],
  ['Scalp', 'Cuir'],
  ['Scam', 'Arnaque'],
  ['Scan', 'Scan'],
  ['Scar', 'Cicatrice'],
  ['Scarf', 'Écharpe'],
  ['Scene', 'Scène'],
  ['Scent', 'Parfum'],
  ['Sceptre', 'Sceptre'],
  ['Scheme', 'Plan'],
  ['Scholar', 'Érudit'],
  ['School', 'École'],
  ['Scone', 'Scone'],
  ['Scoop', 'Louche'],
  ['Scooter', 'Trottinette'],
  ['Scope', 'Portée'],
  ['Score', 'Score'],
  ['Scout', 'Éclaireur'],
  ['Scowl', 'Moue'],
  ['Scrap', 'Ferraille'],
  ['Screen', 'Écran'],
  ['Screw', 'Vis'],
  ['Scribe', 'Scribe'],
  ['Script', 'Scénario'],
  ['Scroll', 'Parchemin'],
  ['Scrub', 'Brousse'],
  ['Scrum', 'Mêlée'],
  ['Sculpt', 'Sculpture'],
  ['Scythe', 'Faux'],
  ['Sea', 'Mer'],
  ['Seal', 'Phoque'],
  ['Seam', 'Couture'],
  ['Season', 'Saison'],
  ['Seat', 'Siège'],
  ['Second', 'Seconde'],
  ['Secret', 'Secret'],
  ['Sector', 'Secteur'],
  ['Sedan', 'Berline'],
  ['Sedge', 'Laîche'],
  ['Seed', 'Graine'],
  ['Seer', 'Voyant'],
  ['Segment', 'Segment'],
  ['Senate', 'Sénat'],
  ['Sense', 'Sens'],
  ['Sensor', 'Capteur'],
  ['Sentry', 'Sentinelle'],
  ['Sepia', 'Sépia'],
  ['Sequel', 'Suite'],
  ['Sequin', 'Paillette'],
  ['Serf', 'Serf'],
  ['Series', 'Série'],
  ['Sermon', 'Sermon'],
  ['Serpent', 'Serpent'],
  ['Serum', 'Sérum'],
  ['Server', 'Serveur'],
  ['Service', 'Service'],
  ['Sesame', 'Sésame'],
  ['Session', 'Séance'],
  ['Set', 'Plateau'],
  ['Setter', 'Setter'],
  ['Shade', 'Ombre'],
  ['Shaft', 'Puits'],
  ['Shale', 'Schiste'],
  ['Shawl', 'Châle'],
  ['Sheaf', 'Gerbe'],
  ['Shear', 'Cisaille'],
  ['Sheath', 'Fourreau'],
  ['Shed', 'Remise'],
  ['Sheen', 'Éclat'],
  ['Sheep', 'Mouton'],
  ['Sheet', 'Drap'],
  ['Shelf', 'Étagère'],
  ['Shell', 'Coquille'],
  ['Shelter', 'Abri'],
  ['Sheriff', 'Shérif'],
  ['Sherry', 'Xérès'],
  ['Shield', 'Bouclier'],
  ['Shift', 'Relève'],
  ['Shingle', 'Bardeau'],
  ['Ship', 'Navire'],
  ['Shire', 'Comté'],
  ['Shirt', 'Chemise'],
  ['Shoal', 'Banc'],
  ['Shock', 'Choc'],
  ['Shoe', 'Chaussure'],
  ['Shoot', 'Pousse'],
  ['Shop', 'Boutique'],
  ['Shore', 'Rivage'],
  ['Shot', 'Tir'],
  ['Shovel', 'Pelle'],
  ['Show', 'Spectacle'],
  ['Shower', 'Douche'],
  ['Shred', 'Lambeau'],
  ['Shrew', 'Musaraigne'],
  ['Shrimp', 'Crevette'],
  ['Shrine', 'Sanctuaire'],
  ['Shroud', 'Linceul'],
  ['Shrub', 'Arbuste'],
  ['Shutter', 'Volet'],
  ['Shuttle', 'Navette'],
  ['Sickle', 'Faucille'],
  ['Side', 'Côté'],
  ['Siege', 'Siège'],
  ['Sieve', 'Tamis'],
  ['Sigh', 'Soupir'],
  ['Sight', 'Vue'],
  ['Sign', 'Signe'],
  ['Signal', 'Signal'],
  ['Signet', 'Chevalière'],
  ['Silence', 'Silence'],
  ['Silk', 'Soie'],
  ['Sill', 'Rebord'],
  ['Silo', 'Silo'],
  ['Silt', 'Limon'],
  ['Silver', 'Argent'],
  ['Simmer', 'Mijoter'],
  ['Sinew', 'Tendon'],
  ['Singer', 'Chanteur'],
  ['Single', 'Simple'],
  ['Sink', 'Évier'],
  ['Sip', 'Gorgée'],
  ['Siren', 'Sirène'],
  ['Sitar', 'Sitar'],
  ['Site', 'Site'],
  ['Size', 'Taille'],
  ['Skate', 'Patin'],
  ['Skein', 'Écheveau'],
  ['Sketch', 'Croquis'],
  ['Skewer', 'Brochette'],
  ['Ski', 'Ski'],
  ['Skiff', 'Esquif'],
  ['Skill', 'Talent'],
  ['Skillet', 'Poêle'],
  ['Skin', 'Peau'],
  ['Skip', 'Benne'],
  ['Skipper', 'Capitaine'],
  ['Skirt', 'Jupe'],
  ['Skittle', 'Quille'],
  ['Skull', 'Crâne'],
  ['Skunk', 'Moufette'],
  ['Sky', 'Ciel'],
  ['Slab', 'Dalle'],
  ['Slack', 'Mou'],
  ['Slag', 'Scorie'],
  ['Slam', 'Claquement'],
  ['Slang', 'Argot'],
  ['Slant', 'Pente'],
  ['Slap', 'Gifle'],
  ['Slate', 'Ardoise'],
  ['Sled', 'Luge'],
  ['Sledge', 'Traîneau'],
  ['Sleep', 'Sommeil'],
  ['Sleet', 'Grésil'],
  ['Sleeve', 'Manche'],
  ['Sleigh', 'Traîneau'],
  ['Slice', 'Tranche'],
  ['Slick', 'Nappe'],
  ['Slide', 'Toboggan'],
  ['Sling', 'Fronde'],
  ['Slip', 'Cale'],
  ['Slipper', 'Pantoufle'],
  ['Slit', 'Fente'],
  ['Sloop', 'Sloop'],
  ['Slope', 'Pente'],
  ['Slot', 'Fente'],
  ['Sloth', 'Paresseux'],
  ['Slough', 'Bourbier'],
  ['Slug', 'Limace'],
  ['Sluice', 'Écluse'],
  ['Slumber', 'Sommeil'],
  ['Slump', 'Chute'],
  ['Slur', 'Tache'],
  ['Smack', 'Claque'],
  ['Smash', 'Fracasser'],
  ['Smear', 'Tache'],
  ['Smell', 'Odeur'],
  ['Smelt', 'Éperlan'],
  ['Smile', 'Sourire'],
  ['Smith', 'Forgeron'],
  ['Smock', 'Blouse'],
  ['Smog', 'Smog'],
  ['Smoke', 'Fumée'],
  ['Snack', 'En-cas'],
  ['Snag', 'Accroc'],
  ['Snail', 'Escargot'],
  ['Snake', 'Serpent'],
  ['Snap', 'Déclic'],
  ['Snare', 'Piège'],
  ['Snarl', 'Grogne'],
  ['Snatch', 'Prise'],
  ['Sneaker', 'Basket'],
  ['Sneer', 'Rictus'],
  ['Sneeze', 'Éternuer'],
  ['Sniff', 'Renifler'],
  ['Snipe', 'Bécassine'],
  ['Sniper', 'Tireur'],
  ['Snip', 'Coup'],
  ['Snob', 'Snob'],
  ['Snooker', 'Snooker'],
  ['Snoop', 'Fouineur'],
  ['Snore', 'Ronfler'],
  ['Snorkel', 'Tuba'],
  ['Snout', 'Groin'],
  ['Snow', 'Neige'],
  ['Snub', 'Affront'],
  ['Snuff', 'Tabac'],
  ['Soak', 'Trempage'],
  ['Soap', 'Savon'],
  ['Soar', 'Essor'],
  ['Sob', 'Sanglot'],
  ['Soccer', 'Football'],
  ['Sock', 'Chaussette'],
  ['Socket', 'Prise'],
  ['Sod', 'Gazon'],
  ['Soda', 'Soda'],
  ['Sofa', 'Canapé'],
  ['Soil', 'Terre'],
  ['Solar', 'Solaire'],
  ['Solder', 'Soudure'],
  ['Soldier', 'Soldat'],
  ['Sole', 'Semelle'],
  ['Solid', 'Solide'],
  ['Solo', 'Solo'],
  ['Son', 'Fils'],
  ['Sonar', 'Sonar'],
  ['Sonata', 'Sonate'],
  ['Song', 'Chanson'],
  ['Sonic', 'Sonique'],
  ['Sonnet', 'Sonnet'],
  ['Soot', 'Suie'],
  ['Soprano', 'Soprano'],
  ['Sorbet', 'Sorbet'],
  ['Sorrel', 'Oseille'],
  ['Sorrow', 'Chagrin'],
  ['Sort', 'Tri'],
  ['Soul', 'Âme'],
  ['Sound', 'Son'],
  ['Soup', 'Soupe'],
  ['Source', 'Source'],
  ['South', 'Sud'],
  ['Sow', 'Truie'],
  ['Soy', 'Soja'],
  ['Spa', 'Spa'],
  ['Space', 'Espace'],
  ['Spade', 'Bêche'],
  ['Span', 'Portée'],
  ['Spanner', 'Clé'],
  ['Spar', 'Espar'],
  ['Spare', 'Rechange'],
  ['Spark', 'Étincelle'],
  ['Sparrow', 'Moineau'],
  ['Spasm', 'Spasme'],
  ['Spat', 'Querelle'],
  ['Spawn', 'Frai'],
  ['Speaker', 'Orateur'],
  ['Spear', 'Lance'],
  ['Speck', 'Grain'],
  ['Spectre', 'Spectre'],
  ['Speech', 'Discours'],
  ['Speed', 'Vitesse'],
  ['Spell', 'Sort'],
  ['Sphere', 'Sphère'],
  ['Sphinx', 'Sphinx'],
  ['Spice', 'Épice'],
  ['Spider', 'Araignée'],
  ['Spike', 'Pointe'],
  ['Spill', 'Déversement'],
  ['Spin', 'Vrille'],
  ['Spinach', 'Épinard'],
  ['Spindle', 'Fuseau'],
  ['Spine', 'Épine'],
  ['Spiral', 'Spirale'],
  ['Spire', 'Flèche'],
  ['Spirit', 'Esprit'],
  ['Spit', 'Broche'],
  ['Splash', 'Éclaboussure'],
  ['Spleen', 'Rate'],
  ['Splint', 'Attelle'],
  ['Split', 'Fente'],
  ['Spoil', 'Butin'],
  ['Spoke', 'Rayon'],
  ['Sponge', 'Éponge'],
  ['Sponsor', 'Parrain'],
  ['Spool', 'Bobine'],
  ['Spoon', 'Cuillère'],
  ['Spore', 'Spore'],
  ['Sport', 'Sport'],
  ['Spot', 'Tache'],
  ['Spout', 'Bec'],
  ['Sprain', 'Entorse'],
  ['Spray', 'Embrun'],
  ['Spread', 'Étendue'],
  ['Sprig', 'Brin'],
  ['Spring', 'Ressort'],
  ['Sprint', 'Sprint'],
  ['Sprite', 'Lutin'],
  ['Sprout', 'Pousse'],
  ['Spruce', 'Épicéa'],
  ['Spud', 'Patate'],
  ['Spume', 'Écume'],
  ['Spur', 'Éperon'],
  ['Squad', 'Escouade'],
  ['Squall', 'Grain'],
  ['Square', 'Carré'],
  ['Squash', 'Courge'],
  ['Squat', 'Squat'],
  ['Squeak', 'Couinement'],
  ['Squeeze', 'Pression'],
  ['Squid', 'Calmar'],
  ['Squint', 'Regard'],
  ['Squire', 'Écuyer'],
  ['Squirrel', 'Écureuil'],
  ['Squirt', 'Jet'],
  ['Stab', 'Coup'],
  ['Stable', 'Écurie'],
  ['Stack', 'Pile'],
  ['Stadium', 'Stade'],
  ['Staff', 'Bâton'],
  ['Stag', 'Cerf'],
  ['Stage', 'Scène'],
  ['Stain', 'Tache'],
  ['Stair', 'Marche'],
  ['Stake', 'Pieu'],
  ['Stalk', 'Tige'],
  ['Stall', 'Étal'],
  ['Stamina', 'Endurance'],
  ['Stamp', 'Timbre'],
  ['Stance', 'Posture'],
  ['Stand', 'Tribune'],
  ['Staple', 'Agrafe'],
  ['Star', 'Étoile'],
  ['Starch', 'Amidon'],
  ['Stare', 'Regard'],
  ['Starling', 'Étourneau'],
  ['Start', 'Départ'],
  ['Stash', 'Cachette'],
  ['State', 'État'],
  ['Static', 'Statique'],
  ['Station', 'Gare'],
  ['Statue', 'Statue'],
  ['Status', 'Statut'],
  ['Stave', 'Portée'],
  ['Stay', 'Séjour'],
  ['Steak', 'Steak'],
  ['Stealth', 'Furtivité'],
  ['Steam', 'Vapeur'],
  ['Steed', 'Destrier'],
  ['Steel', 'Acier'],
  ['Steeple', 'Clocher'],
  ['Steer', 'Bouvier'],
  ['Stem', 'Tige'],
  ['Stencil', 'Pochoir'],
  ['Step', 'Pas'],
  ['Steppe', 'Steppe'],
  ['Stereo', 'Stéréo'],
  ['Stern', 'Poupe'],
  ['Stew', 'Ragoût'],
  ['Steward', 'Intendant'],
  ['Stick', 'Bâton'],
  ['Sticker', 'Vignette'],
  ['Stile', 'Échalier'],
  ['Still', 'Alambic'],
  ['Stilt', 'Échasse'],
  ['Sting', 'Piqûre'],
  ['Stint', 'Séjour'],
  ['Stir', 'Remous'],
  ['Stirrup', 'Étrier'],
  ['Stitch', 'Point'],
  ['Stoat', 'Hermine'],
  ['Stock', 'Stock'],
  ['Stoke', 'Chauffe'],
  ['Stole', 'Étole'],
  ['Stomach', 'Estomac'],
  ['Stone', 'Pierre'],
  ['Stool', 'Tabouret'],
  ['Stoop', 'Perron'],
  ['Stop', 'Arrêt'],
  ['Stopper', 'Bouchon'],
  ['Store', 'Magasin'],
  ['Stork', 'Cigogne'],
  ['Storm', 'Orage'],
  ['Story', 'Histoire'],
  ['Stout', 'Stout'],
  ['Stove', 'Poêle'],
  ['Strain', 'Souche'],
  ['Strait', 'Détroit'],
  ['Strand', 'Brin'],
  ['Strap', 'Sangle'],
  ['Strata', 'Strate'],
  ['Straw', 'Paille'],
  ['Stray', 'Errant'],
  ['Streak', 'Traînée'],
  ['Stream', 'Ruisseau'],
  ['Street', 'Rue'],
  ['Stress', 'Tension'],
  ['Stretch', 'Tronçon'],
  ['Stride', 'Foulée'],
  ['Strife', 'Lutte'],
  ['Strike', 'Grève'],
  ['String', 'Ficelle'],
  ['Strip', 'Bande'],
  ['Stripe', 'Rayure'],
  ['Strobe', 'Strobe'],
  ['Stroke', 'Coup'],
  ['Stroll', 'Balade'],
  ['Strut', 'Entretoise'],
  ['Stub', 'Souche'],
  ['Stucco', 'Stuc'],
  ['Stud', 'Clou'],
  ['Studio', 'Studio'],
  ['Study', 'Étude'],
  ['Stuff', 'Étoffe'],
  ['Stump', 'Souche'],
  ['Stunt', 'Cascade'],
  ['Style', 'Style'],
  ['Stylus', 'Stylet'],
  ['Subway', 'Métro'],
  ['Suede', 'Daim'],
  ['Sugar', 'Sucre'],
  ['Suit', 'Costume'],
  ['Suite', 'Suite'],
  ['Sulphur', 'Soufre'],
  ['Sultan', 'Sultan'],
  ['Sum', 'Somme'],
  ['Summer', 'Été'],
  ['Summit', 'Sommet'],
  ['Sun', 'Soleil'],
  ['Sundae', 'Coupe'],
  ['Sundial', 'Cadran'],
  ['Sunset', 'Crépuscule'],
  ['Supper', 'Souper'],
  ['Surf', 'Ressac'],
  ['Surface', 'Surface'],
  ['Surge', 'Vague'],
  ['Surgeon', 'Chirurgien'],
  ['Surplus', 'Surplus'],
  ['Survey', 'Sondage'],
  ['Sushi', 'Sushi'],
  ['Swab', 'Tampon'],
  ['Swag', 'Butin'],
  ['Swallow', 'Hirondelle'],
  ['Swamp', 'Marais'],
  ['Swan', 'Cygne'],
  ['Swap', 'Troc'],
  ['Swarm', 'Essaim'],
  ['Swash', 'Ressac'],
  ['Swatch', 'Échantillon'],
  ['Sway', 'Emprise'],
  ['Sweat', 'Sueur'],
  ['Sweater', 'Chandail'],
  ['Sweep', 'Balayage'],
  ['Sweet', 'Bonbon'],
  ['Swell', 'Houle'],
  ['Swift', 'Martinet'],
  ['Swim', 'Nage'],
  ['Swing', 'Balançoire'],
  ['Swipe', 'Coup'],
  ['Swirl', 'Tourbillon'],
  ['Switch', 'Aiguillage'],
  ['Swivel', 'Pivot'],
  ['Swoon', 'Pâmoison'],
  ['Swoop', 'Piqué'],
  ['Sword', 'Épée'],
  ['Sycamore', 'Sycomore'],
  ['Symbol', 'Symbole'],
  ['Symmetry', 'Symétrie'],
  ['Symphony', 'Symphonie'],
  ['Symptom', 'Symptôme'],
  ['Synapse', 'Synapse'],
  ['Sync', 'Synchro'],
  ['Syrup', 'Sirop'],
  ['System', 'Système'],
  ['Tab', 'Onglet'],
  ['Tabby', 'Tigré'],
  ['Table', 'Table'],
  ['Tablet', 'Tablette'],
  ['Taboo', 'Tabou'],
  ['Tack', 'Punaise'],
  ['Tackle', 'Plaquage'],
  ['Taco', 'Taco'],
  ['Tact', 'Tact'],
  ['Tactic', 'Tactique'],
  ['Tadpole', 'Têtard'],
  ['Taffeta', 'Taffetas'],
  ['Tag', 'Étiquette'],
  ['Tail', 'Queue'],
  ['Tailor', 'Tailleur'],
  ['Taint', 'Souillure'],
  ['Take', 'Prise'],
  ['Talc', 'Talc'],
  ['Tale', 'Conte'],
  ['Talent', 'Talent'],
  ['Talisman', 'Talisman'],
  ['Talk', 'Discours'],
  ['Tallow', 'Suif'],
  ['Tally', 'Décompte'],
  ['Talon', 'Serre'],
  ['Tamarind', 'Tamarin'],
  ['Tambour', 'Tambour'],
  ['Tamp', 'Tasser'],
  ['Tan', 'Bronzage'],
  ['Tandem', 'Tandem'],
  ['Tang', 'Saveur'],
  ['Tangent', 'Tangente'],
  ['Tangle', 'Noeud'],
  ['Tango', 'Tango'],
  ['Tank', 'Char'],
  ['Tankard', 'Chope'],
  ['Tanner', 'Tanne'],
  ['Tansy', 'Tanaisie'],
  ['Tap', 'Robinet'],
  ['Tape', 'Ruban'],
  ['Taper', 'Cierge'],
  ['Tapestry', 'Tapisserie'],
  ['Tapir', 'Tapir'],
  ['Tar', 'Goudron'],
  ['Target', 'Cible'],
  ['Tariff', 'Tarif'],
  ['Tarmac', 'Tarmac'],
  ['Tarn', 'Lac'],
  ['Tarot', 'Tarot'],
  ['Tarp', 'Bâche'],
  ['Tart', 'Tarte'],
  ['Tartan', 'Tartan'],
  ['Task', 'Tâche'],
  ['Tassel', 'Gland'],
  ['Taste', 'Goût'],
  ['Tattoo', 'Tatouage'],
  ['Taunt', 'Raillerie'],
  ['Tavern', 'Taverne'],
  ['Tax', 'Impôt'],
  ['Taxi', 'Taxi'],
  ['Tea', 'Thé'],
  ['Teak', 'Teck'],
  ['Teal', 'Sarcelle'],
  ['Team', 'Équipe'],
  ['Teapot', 'Théière'],
  ['Tear', 'Larme'],
  ['Tease', 'Taquin'],
  ['Tech', 'Tech'],
  ['Tee', 'Tee'],
  ['Teeth', 'Dents'],
  ['Telescope', 'Télescope'],
  ['Teller', 'Caissier'],
  ['Temper', 'Humeur'],
  ['Tempest', 'Tempête'],
  ['Temple', 'Temple'],
  ['Tempo', 'Tempo'],
  ['Tenant', 'Locataire'],
  ['Tender', 'Offre'],
  ['Tendon', 'Tendon'],
  ['Tendril', 'Vrille'],
  ['Tenet', 'Dogme'],
  ['Tennis', 'Tennis'],
  ['Tenon', 'Tenon'],
  ['Tenor', 'Ténor'],
  ['Tense', 'Temps'],
  ['Tent', 'Tente'],
  ['Tenure', 'Mandat'],
  ['Term', 'Terme'],
  ['Terminal', 'Terminal'],
  ['Termite', 'Termite'],
  ['Tern', 'Sterne'],
  ['Terrace', 'Terrasse'],
  ['Terrain', 'Terrain'],
  ['Terrier', 'Terrier'],
  ['Test', 'Test'],
  ['Tether', 'Longe'],
  ['Text', 'Texte'],
  ['Textile', 'Textile'],
  ['Texture', 'Texture'],
  ['Thatch', 'Chaume'],
  ['Thaw', 'Dégel'],
  ['Theatre', 'Théâtre'],
  ['Theft', 'Vol'],
  ['Theme', 'Thème'],
  ['Theory', 'Théorie'],
  ['Thermal', 'Thermique'],
  ['Thermos', 'Thermos'],
  ['Thesis', 'Thèse'],
  ['Thicket', 'Fourré'],
  ['Thief', 'Voleur'],
  ['Thigh', 'Cuisse'],
  ['Thimble', 'Dé'],
  ['Thing', 'Chose'],
  ['Thirst', 'Soif'],
  ['Thistle', 'Chardon'],
  ['Thong', 'Lanière'],
  ['Thorn', 'Épine'],
  ['Thought', 'Pensée'],
  ['Thread', 'Fil'],
  ['Threat', 'Menace'],
  ['Thresh', 'Battage'],
  ['Thrift', 'Épargne'],
  ['Thrill', 'Frisson'],
  ['Throat', 'Gorge'],
  ['Throb', 'Battement'],
  ['Throne', 'Trône'],
  ['Throng', 'Foule'],
  ['Throttle', 'Manette'],
  ['Throw', 'Lancer'],
  ['Thrush', 'Grive'],
  ['Thrust', 'Poussée'],
  ['Thud', 'Bruit'],
  ['Thug', 'Voyou'],
  ['Thumb', 'Pouce'],
  ['Thump', 'Coup'],
  ['Thunder', 'Tonnerre'],
  ['Thyme', 'Thym'],
  ['Tiara', 'Diadème'],
  ['Tick', 'Tic'],
  ['Ticket', 'Billet'],
  ['Tide', 'Marée'],
  ['Tie', 'Cravate'],
  ['Tier', 'Gradin'],
  ['Tiff', 'Brouille'],
  ['Tiger', 'Tigre'],
  ['Tile', 'Tuile'],
  ['Till', 'Caisse'],
  ['Tiller', 'Barre'],
  ['Tilt', 'Inclinaison'],
  ['Timber', 'Bois'],
  ['Timbre', 'Timbre'],
  ['Time', 'Temps'],
  ['Timer', 'Minuteur'],
  ['Tin', 'Étain'],
  ['Tinder', 'Amadou'],
  ['Tine', 'Dent'],
  ['Tinge', 'Teinte'],
  ['Tingle', 'Picotement'],
  ['Tinker', 'Bricoleur'],
  ['Tinkle', 'Tintement'],
  ['Tinsel', 'Guirlande'],
  ['Tint', 'Teinte'],
  ['Tip', 'Pointe'],
  ['Tipple', 'Boisson'],
  ['Tiptoe', 'Pointe'],
  ['Tirade', 'Tirade'],
  ['Tissue', 'Tissu'],
  ['Titan', 'Titan'],
  ['Tithe', 'Dîme'],
  ['Title', 'Titre'],
  ['Toad', 'Crapaud'],
  ['Toast', 'Toast'],
  ['Tobacco', 'Tabac'],
  ['Toe', 'Orteil'],
  ['Toffee', 'Caramel'],
  ['Tofu', 'Tofu'],
  ['Toga', 'Toge'],
  ['Toggle', 'Bascule'],
  ['Toil', 'Labeur'],
  ['Token', 'Jeton'],
  ['Toll', 'Péage'],
  ['Tomato', 'Tomate'],
  ['Tomb', 'Tombe'],
  ['Tome', 'Tome'],
  ['Ton', 'Tonne'],
  ['Tone', 'Ton'],
  ['Tongs', 'Pince'],
  ['Tongue', 'Langue'],
  ['Tonic', 'Tonique'],
  ['Tool', 'Outil'],
  ['Toot', 'Klaxon'],
  ['Tooth', 'Dent'],
  ['Top', 'Sommet'],
  ['Topaz', 'Topaze'],
  ['Topic', 'Sujet'],
  ['Tor', 'Pic'],
  ['Tornado', 'Tornade'],
  ['Torpedo', 'Torpille'],
  ['Torque', 'Couple'],
  ['Torrent', 'Torrent'],
  ['Torso', 'Torse'],
  ['Tort', 'Délit'],
  ['Tortoise', 'Tortue'],
  ['Toss', 'Pile'],
  ['Totem', 'Totem'],
  ['Toucan', 'Toucan'],
  ['Touch', 'Touche'],
  ['Tour', 'Circuit'],
  ['Tourist', 'Touriste'],
  ['Tourniquet', 'Garrot'],
  ['Tow', 'Remorque'],
  ['Towel', 'Serviette'],
  ['Tower', 'Tour'],
  ['Town', 'Ville'],
  ['Toxin', 'Toxine'],
  ['Toy', 'Jouet'],
  ['Trace', 'Trace'],
  ['Track', 'Piste'],
  ['Tract', 'Tract'],
  ['Tractor', 'Tracteur'],
  ['Trade', 'Commerce'],
  ['Traffic', 'Trafic'],
  ['Tragedy', 'Tragédie'],
  ['Trail', 'Piste'],
  ['Trailer', 'Remorque'],
  ['Trait', 'Trait'],
  ['Tram', 'Tramway'],
  ['Tramp', 'Vagabond'],
  ['Trance', 'Transe'],
  ['Transit', 'Transit'],
  ['Trap', 'Piège'],
  ['Trapeze', 'Trapèze'],
  ['Trash', 'Rebut'],
  ['Trauma', 'Trauma'],
  ['Travel', 'Voyage'],
  ['Trawl', 'Chalut'],
  ['Tray', 'Plateau'],
  ['Tread', 'Bande'],
  ['Treason', 'Trahison'],
  ['Treasure', 'Trésor'],
  ['Treat', 'Friandise'],
  ['Treaty', 'Traité'],
  ['Treble', 'Triple'],
  ['Tree', 'Arbre'],
  ['Trefoil', 'Trèfle'],
  ['Trek', 'Trek'],
  ['Trellis', 'Treillis'],
  ['Tremor', 'Secousse'],
  ['Trench', 'Tranchée'],
  ['Trend', 'Tendance'],
  ['Trestle', 'Tréteau'],
  ['Triad', 'Triade'],
  ['Trial', 'Procès'],
  ['Tribe', 'Tribu'],
  ['Tribute', 'Tribut'],
  ['Trick', 'Tour'],
  ['Trident', 'Trident'],
  ['Trifle', 'Bagatelle'],
  ['Trigger', 'Gâchette'],
  ['Trill', 'Trille'],
  ['Trim', 'Bordure'],
  ['Trinity', 'Trinité'],
  ['Trinket', 'Bibelo'],
  ['Trio', 'Trio'],
  ['Trip', 'Voyage'],
  ['Tripe', 'Tripes'],
  ['Triple', 'Triple'],
  ['Tripod', 'Trépied'],
  ['Triumph', 'Triomphe'],
  ['Trolley', 'Chariot'],
  ['Troll', 'Troll'],
  ['Trombone', 'Trombone'],
  ['Troop', 'Troupe'],
  ['Trophy', 'Trophée'],
  ['Tropic', 'Tropique'],
  ['Trot', 'Trot'],
  ['Trouble', 'Ennui'],
  ['Trough', 'Auge'],
  ['Troupe', 'Troupe'],
  ['Trouser', 'Pantalon'],
  ['Trout', 'Truite'],
  ['Trove', 'Trésor'],
  ['Trowel', 'Truelle'],
  ['Truant', 'Absent'],
  ['Truce', 'Trêve'],
  ['Truck', 'Camion'],
  ['Truffle', 'Truffe'],
  ['Trump', 'Atout'],
  ['Trumpet', 'Trompette'],
  ['Trunk', 'Tronc'],
  ['Truss', 'Ferme'],
  ['Trust', 'Confiance'],
  ['Truth', 'Vérité'],
  ['Try', 'Essai'],
  ['Tub', 'Cuve'],
  ['Tuba', 'Tuba'],
  ['Tuber', 'Tubercule'],
  ['Tuck', 'Pli'],
  ['Tuft', 'Touffe'],
  ['Tug', 'Remorqueur'],
  ['Tulip', 'Tulipe'],
  ['Tulle', 'Tulle'],
  ['Tumble', 'Chute'],
  ['Tumbler', 'Gobelet'],
  ['Tummy', 'Ventre'],
  ['Tumult', 'Tumulte'],
  ['Tuna', 'Thon'],
  ['Tundra', 'Toundra'],
  ['Tune', 'Air'],
  ['Tunic', 'Tunique'],
  ['Tunnel', 'Tunnel'],
  ['Turban', 'Turban'],
  ['Turbine', 'Turbine'],
  ['Turbo', 'Turbo'],
  ['Turbot', 'Turbot'],
  ['Turf', 'Gazon'],
  ['Turkey', 'Dinde'],
  ['Turmoil', 'Tumulte'],
  ['Turn', 'Virage'],
  ['Turnip', 'Navet'],
  ['Turret', 'Tourelle'],
  ['Turtle', 'Tortue'],
  ['Tusk', 'Défense'],
  ['Tussle', 'Bagarre'],
  ['Tutor', 'Tuteur'],
  ['Tutu', 'Tutu'],
  ['Tuxedo', 'Smoking'],
  ['Twang', 'Accent'],
  ['Tweak', 'Réglage'],
  ['Tweed', 'Tweed'],
  ['Tweet', 'Gazouillis'],
  ['Twig', 'Brindille'],
  ['Twilight', 'Crépuscule'],
  ['Twill', 'Sergé'],
  ['Twin', 'Jumeau'],
  ['Twine', 'Ficelle'],
  ['Twinge', 'Élan'],
  ['Twinkle', 'Scintillement'],
  ['Twirl', 'Pirouette'],
  ['Twist', 'Torsade'],
  ['Twitch', 'Tic'],
  ['Tycoon', 'Magnat'],
  ['Typhoon', 'Typhon'],
  ['Tyrant', 'Tyran'],
  ['Tyre', 'Pneu'],
  ['Ukulele', 'Ukulélé'],
  ['Ulster', 'Ulster'],
  ['Umber', 'Ombre'],
  ['Umbra', 'Ombre'],
  ['Umbrella', 'Parapluie'],
  ['Umpire', 'Arbitre'],
  ['Uncle', 'Oncle'],
  ['Unicorn', 'Licorne'],
  ['Uniform', 'Uniforme'],
  ['Union', 'Union'],
  ['Unit', 'Unité'],
  ['Unity', 'Unité'],
  ['Universe', 'Univers'],
  ['Upkeep', 'Entretien'],
  ['Upland', 'Plateau'],
  ['Uproar', 'Vacarme'],
  ['Upset', 'Surprise'],
  ['Uptake', 'Prise'],
  ['Urchin', 'Oursin'],
  ['Urge', 'Envie'],
  ['Urn', 'Urne'],
  ['Usage', 'Usage'],
  ['Usher', 'Huissier'],
  ['Utopia', 'Utopie'],
  ['Vacancy', 'Vacance'],
  ['Vacuum', 'Vide'],
  ['Vagabond', 'Vagabond'],
  ['Vale', 'Val'],
  ['Valet', 'Valet'],
  ['Valley', 'Vallée'],
  ['Valour', 'Bravoure'],
  ['Value', 'Valeur'],
  ['Valve', 'Soupape'],
  ['Vampire', 'Vampire'],
  ['Van', 'Fourgon'],
  ['Vane', 'Girouette'],
  ['Vanguard', 'Avant-garde'],
  ['Vanilla', 'Vanille'],
  ['Vanity', 'Vanité'],
  ['Vantage', 'Avantage'],
  ['Vapour', 'Vapeur'],
  ['Varnish', 'Vernis'],
  ['Varsity', 'Fac'],
  ['Vase', 'Vase'],
  ['Vassal', 'Vassal'],
  ['Vat', 'Cuve'],
  ['Vault', 'Voûte'],
  ['Vector', 'Vecteur'],
  ['Veer', 'Écart'],
  ['Veil', 'Voile'],
  ['Vein', 'Veine'],
  ['Velcro', 'Velcro'],
  ['Vellum', 'Vélin'],
  ['Velocity', 'Vitesse'],
  ['Velour', 'Velours'],
  ['Velvet', 'Velours'],
  ['Vendor', 'Vendeur'],
  ['Veneer', 'Placage'],
  ['Venison', 'Venaison'],
  ['Venom', 'Venin'],
  ['Vent', 'Évent'],
  ['Venture', 'Entreprise'],
  ['Venue', 'Lieu'],
  ['Venus', 'Vénus'],
  ['Veranda', 'Véranda'],
  ['Verb', 'Verbe'],
  ['Verdict', 'Verdict'],
  ['Verge', 'Bord'],
  ['Vermin', 'Vermine'],
  ['Vermouth', 'Vermouth'],
  ['Verse', 'Vers'],
  ['Version', 'Version'],
  ['Vertex', 'Sommet'],
  ['Vertigo', 'Vertige'],
  ['Verve', 'Verve'],
  ['Vesper', 'Vêpres'],
  ['Vessel', 'Vaisseau'],
  ['Vest', 'Gilet'],
  ['Vestige', 'Vestige'],
  ['Vet', 'Vétérinaire'],
  ['Veteran', 'Vétéran'],
  ['Veto', 'Veto'],
  ['Viaduct', 'Viaduc'],
  ['Vial', 'Fiole'],
  ['Vibe', 'Onde'],
  ['Vicar', 'Vicaire'],
  ['Vice', 'Étau'],
  ['Victor', 'Vainqueur'],
  ['Victory', 'Victoire'],
  ['Video', 'Vidéo'],
  ['View', 'Vue'],
  ['Vigil', 'Veillée'],
  ['Vignette', 'Vignette'],
  ['Vigour', 'Vigueur'],
  ['Viking', 'Viking'],
  ['Villa', 'Villa'],
  ['Village', 'Village'],
  ['Villain', 'Méchant'],
  ['Vine', 'Vigne'],
  ['Vinegar', 'Vinaigre'],
  ['Vintage', 'Millésime'],
  ['Vinyl', 'Vinyle'],
  ['Viola', 'Alto'],
  ['Violet', 'Violette'],
  ['Violin', 'Violon'],
  ['Viper', 'Vipère'],
  ['Virgo', 'Vierge'],
  ['Virtue', 'Vertu'],
  ['Virus', 'Virus'],
  ['Visa', 'Visa'],
  ['Visage', 'Visage'],
  ['Viscount', 'Vicomte'],
  ['Vision', 'Vision'],
  ['Visit', 'Visite'],
  ['Visor', 'Visière'],
  ['Vista', 'Panorama'],
  ['Vitamin', 'Vitamine'],
  ['Vixen', 'Renarde'],
  ['Vocal', 'Voix'],
  ['Vodka', 'Vodka'],
  ['Vogue', 'Vogue'],
  ['Voice', 'Voix'],
  ['Void', 'Vide'],
  ['Volcano', 'Volcan'],
  ['Vole', 'Campagnol'],
  ['Volley', 'Volée'],
  ['Volt', 'Volt'],
  ['Volume', 'Volume'],
  ['Vortex', 'Vortex'],
  ['Vote', 'Vote'],
  ['Voucher', 'Bon'],
  ['Vow', 'Voeu'],
  ['Vowel', 'Voyelle'],
  ['Voyage', 'Voyage'],
  ['Vulture', 'Vautour'],
  ['Wad', 'Liasse'],
  ['Wader', 'Échassier'],
  ['Wafer', 'Gaufrette'],
  ['Waffle', 'Gaufre'],
  ['Waft', 'Effluve'],
  ['Wage', 'Salaire'],
  ['Wager', 'Pari'],
  ['Wagon', 'Chariot'],
  ['Waif', 'Gamin'],
  ['Wail', 'Plainte'],
  ['Waist', 'Taille'],
  ['Waiter', 'Serveur'],
  ['Wake', 'Sillage'],
  ['Walk', 'Marche'],
  ['Wall', 'Mur'],
  ['Wallaby', 'Wallaby'],
  ['Wallet', 'Portefeuille'],
  ['Walnut', 'Noix'],
  ['Walrus', 'Morse'],
  ['Waltz', 'Valse'],
  ['Wand', 'Baguette'],
  ['Wane', 'Déclin'],
  ['Want', 'Besoin'],
  ['War', 'Guerre'],
  ['Ward', 'Quartier'],
  ['Warden', 'Gardien'],
  ['Wardrobe', 'Armoire'],
  ['Ware', 'Denrée'],
  ['Warmth', 'Chaleur'],
  ['Warp', 'Chaîne'],
  ['Warrant', 'Mandat'],
  ['Warren', 'Garenne'],
  ['Warrior', 'Guerrier'],
  ['Wart', 'Verrue'],
  ['Wash', 'Lavage'],
  ['Wasp', 'Guêpe'],
  ['Waste', 'Déchet'],
  ['Watch', 'Montre'],
  ['Water', 'Eau'],
  ['Watt', 'Watt'],
  ['Wattle', 'Caroncule'],
  ['Wave', 'Vague'],
  ['Wax', 'Cire'],
  ['Way', 'Chemin'],
  ['Wealth', 'Richesse'],
  ['Weapon', 'Arme'],
  ['Wear', 'Usure'],
  ['Weasel', 'Belette'],
  ['Weather', 'Météo'],
  ['Weave', 'Trame'],
  ['Web', 'Toile'],
  ['Wedding', 'Mariage'],
  ['Wedge', 'Cale'],
  ['Weed', 'Herbe'],
  ['Week', 'Semaine'],
  ['Weight', 'Poids'],
  ['Weir', 'Déversoir'],
  ['Welcome', 'Accueil'],
  ['Weld', 'Soudure'],
  ['Well', 'Puits'],
  ['Welt', 'Trépointe'],
  ['West', 'Ouest'],
  ['Whale', 'Baleine'],
  ['Wharf', 'Quai'],
  ['Wheat', 'Blé'],
  ['Wheel', 'Roue'],
  ['Whelk', 'Buccin'],
  ['Whelp', 'Chiot'],
  ['Whey', 'Petit-lait'],
  ['Whiff', 'Bouffée'],
  ['Whim', 'Caprice'],
  ['Whine', 'Plainte'],
  ['Whip', 'Fouet'],
  ['Whir', 'Vrombissement'],
  ['Whirl', 'Tourbillon'],
  ['Whisk', 'Fouet'],
  ['Whisker', 'Moustache'],
  ['Whisky', 'Whisky'],
  ['Whisper', 'Murmure'],
  ['Whist', 'Whist'],
  ['Whistle', 'Sifflet'],
  ['White', 'Blanc'],
  ['Whittle', 'Tailler'],
  ['Whole', 'Tout'],
  ['Whoop', 'Cri'],
  ['Wick', 'Mèche'],
  ['Wicker', 'Osier'],
  ['Wicket', 'Guichet'],
  ['Widow', 'Veuve'],
  ['Width', 'Largeur'],
  ['Wig', 'Perruque'],
  ['Wiggle', 'Frétillement'],
  ['Wigwam', 'Wigwam'],
  ['Wild', 'Sauvage'],
  ['Wile', 'Ruse'],
  ['Will', 'Volonté'],
  ['Willow', 'Saule'],
  ['Wilt', 'Flétrir'],
  ['Wimp', 'Lâche'],
  ['Win', 'Victoire'],
  ['Wince', 'Grimace'],
  ['Winch', 'Treuil'],
  ['Wind', 'Vent'],
  ['Window', 'Fenêtre'],
  ['Wine', 'Vin'],
  ['Wing', 'Aile'],
  ['Wink', 'Clin'],
  ['Winner', 'Gagnant'],
  ['Winter', 'Hiver'],
  ['Wipe', 'Coup'],
  ['Wire', 'Fil'],
  ['Wisdom', 'Sagesse'],
  ['Wish', 'Voeu'],
  ['Wisp', 'Mèche'],
  ['Wit', 'Esprit'],
  ['Witch', 'Sorcière'],
  ['Witness', 'Témoin'],
  ['Wizard', 'Sorcier'],
  ['Woad', 'Guède'],
  ['Wobble', 'Oscillation'],
  ['Woe', 'Malheur'],
  ['Wok', 'Wok'],
  ['Wolf', 'Loup'],
  ['Wombat', 'Wombat'],
  ['Wonder', 'Merveille'],
  ['Wood', 'Bois'],
  ['Woof', 'Trame'],
  ['Wool', 'Laine'],
  ['Word', 'Mot'],
  ['Work', 'Travail'],
  ['World', 'Monde'],
  ['Worm', 'Ver'],
  ['Worry', 'Souci'],
  ['Worse', 'Pire'],
  ['Wort', 'Moût'],
  ['Worth', 'Valeur'],
  ['Wound', 'Blessure'],
  ['Wrack', 'Varech'],
  ['Wraith', 'Spectre'],
  ['Wrangle', 'Dispute'],
  ['Wrap', 'Étole'],
  ['Wrath', 'Colère'],
  ['Wreath', 'Couronne'],
  ['Wreck', 'Épave'],
  ['Wren', 'Roitelet'],
  ['Wrench', 'Clé'],
  ['Wrestle', 'Lutte'],
  ['Wretch', 'Misérable'],
  ['Wriggle', 'Tortiller'],
  ['Wring', 'Tordre'],
  ['Wrinkle', 'Ride'],
  ['Wrist', 'Poignet'],
  ['Writ', 'Bref'],
  ['Writer', 'Auteur'],
  ['Wrong', 'Tort'],
  ['Yacht', 'Yacht'],
  ['Yak', 'Yack'],
  ['Yam', 'Igname'],
  ['Yank', 'Secousse'],
  ['Yard', 'Cour'],
  ['Yarn', 'Fil'],
  ['Yawn', 'Bâillement'],
  ['Year', 'Année'],
  ['Yeast', 'Levure'],
  ['Yell', 'Cri'],
  ['Yellow', 'Jaune'],
  ['Yelp', 'Jappement'],
  ['Yen', 'Yen'],
  ['Yeoman', 'Fermier'],
  ['Yeti', 'Yéti'],
  ['Yew', 'If'],
  ['Yield', 'Rendement'],
  ['Yodel', 'Yodel'],
  ['Yoga', 'Yoga'],
  ['Yogi', 'Yogi'],
  ['Yoghurt', 'Yaourt'],
  ['Yoke', 'Joug'],
  ['Yolk', 'Jaune'],
  ['Youth', 'Jeunesse'],
  ['Yurt', 'Yourte'],
  ['Zeal', 'Zèle'],
  ['Zebra', 'Zèbre'],
  ['Zen', 'Zen'],
  ['Zenith', 'Zénith'],
  ['Zero', 'Zéro'],
  ['Zest', 'Zeste'],
  ['Zigzag', 'Zigzag'],
  ['Zinc', 'Zinc'],
  ['Zip', 'Fermeture'],
  ['Zipper', 'Glissière'],
  ['Zodiac', 'Zodiaque'],
  ['Zombie', 'Zombie'],
  ['Zone', 'Zone'],
  ['Zoo', 'Zoo'],
  ['Zoom', 'Zoom'],
];

const DECK_STORAGE_KEY = 'codenames_deck_queue_v1';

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
    waitingForClue: 'Waiting for {team} Spymaster to send a clue...',
    skipClueVerbal: 'Skip Clue (Verbal)',
    verbalClueLabel: 'VERBAL CLUE',
    yourClueTurn: 'YOUR TURN: GIVE A CLUE',
    clueWordLabel: 'One-Word Clue',
    clueCountLabel: 'Number of Words',
    sendClue: 'Send Clue',
    clueInvalid: 'Enter a single word with no spaces.',
    guessesRemaining: '{n} guesses left',
    unlimitedGuesses: 'Unlimited guesses',
    endTurn: 'End Turn',
    tapToReveal: 'Tap any unrevealed word to guess',
    hostCanClick: 'Operatives tap on phones, or host clicks a word here',
    waitingOtherTeam: '{team} is guessing...',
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
    exitMidGame: 'Change Teams / Roles',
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
    yourTeamLabel: 'Your Team',
    pickTeamPhonePrompt: 'Choose your team below to join the match.',
    spymasterAssigned: 'Spymaster locked in',
    noSpymaster: 'Auto-assigned on start',
    operativeStandby: 'Operative Mode',
    operativeWaitingClue: 'Watch the big screen for your Spymaster clue...',
    operativeGuessPrompt: 'Tap a word below to reveal it for {team}!',
    spymasterWatchGuess: 'Your team is guessing! Stay poker-faced.',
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
    waitingForClue: 'En attente de l’indice du Maître-Espion ({team})...',
    skipClueVerbal: 'Passer (Indice oral)',
    verbalClueLabel: 'INDICE ORAL',
    yourClueTurn: 'À TOI : DONNE UN INDICE',
    clueWordLabel: 'Indice (un seul mot)',
    clueCountLabel: 'Nombre de mots',
    sendClue: 'Envoyer l’indice',
    clueInvalid: 'Entre un seul mot sans espace.',
    guessesRemaining: '{n} essais restants',
    unlimitedGuesses: 'Essais illimités',
    endTurn: 'Fin du tour',
    tapToReveal: 'Touche un mot non révélé pour deviner',
    hostCanClick: 'Les agents votent sur mobile, ou l’hôte clique ici',
    waitingOtherTeam: '{team} réfléchit...',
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
    exitMidGame: 'Changer équipes / rôles',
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
    yourTeamLabel: 'Ton équipe',
    pickTeamPhonePrompt: 'Choisis ton équipe ci-dessous pour rejoindre la partie.',
    spymasterAssigned: 'Maître-Espion prêt',
    noSpymaster: 'Choisi auto au départ',
    operativeStandby: 'Mode Agent',
    operativeWaitingClue: 'Regarde le grand écran pour l’indice de ton Maître-Espion...',
    operativeGuessPrompt: 'Touche un mot ci-dessous pour {team} !',
    spymasterWatchGuess: 'Ton équipe devine ! Garde ton sang-froid.',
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
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${dst}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (timer) clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      const first = data?.[0]?.[0]?.[0];
      if (typeof first === 'string' && first.trim()) {
        translated = first.trim();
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
  let ctx = null;
  const ensureCtx = () => {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const tone = (freq, dur, type = 'triangle', gainVal = 0.08, delay = 0) => {
    const c = ensureCtx();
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
  background-image: radial-gradient(rgba(244, 235, 217, 0.11) 1.5px, transparent 1.5px);
  background-size: 20px 20px;
  color: #f4ebd9;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: 10px 14px 20px;
  position: relative;
}

.cn-root *, .cn-root *::before, .cn-root *::after {
  box-sizing: border-box;
}

/* Slim transparent HUD strip (no double topbar) */
.cn-hud {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 2px 10px;
  flex-wrap: wrap;
}

.cn-hud-scores {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cn-score-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  font-weight: 900;
  font-size: 14px;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.cn-score-pill.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-score-pill.is-ochre {
  background: #2563eb;
  color: #f4ebd9;
}

.cn-score-pill.is-active {
  transform: translateY(-2px);
  outline: 2px solid #f4ebd9;
  outline-offset: 2px;
}

.cn-score-num {
  font-size: 18px;
  line-height: 1;
  font-weight: 950;
}

.cn-turn-banner {
  background: #111312;
  color: #f4ebd9;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35);
  padding: 6px 14px;
  font-weight: 900;
  font-size: 13px;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.cn-turn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1.5px solid #f4ebd9;
  display: inline-block;
}

.cn-turn-dot.is-crimson { background: #d64545; }
.cn-turn-dot.is-ochre { background: #2563eb; }

.cn-mute-btn {
  background: #111312;
  color: #f4ebd9;
  border: 2px solid #111312;
  box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.35);
  padding: 6px 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 800;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.cn-mute-btn:hover {
  background: #1e2220;
}

/* Panels & Cut-paper Buttons */
.cn-panel {
  background: #111312;
  border: 2px solid #111312;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.42);
  padding: 16px;
  color: #f4ebd9;
}

.cn-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 18px;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  font-weight: 900;
  font-size: 14px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.12s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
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
  background: #2563eb;
  color: #f4ebd9;
}

.cn-btn-cream {
  background: #f4ebd9;
  color: #111312;
}

.cn-btn-ink {
  background: #1d2220;
  color: #f4ebd9;
  border-color: #f4ebd9;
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
  margin: 8px auto 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cn-setup-header {
  text-align: center;
  padding: 14px 16px;
  background: #111312;
  border: 2px solid #111312;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.4);
}

.cn-setup-title {
  margin: 0;
  font-size: clamp(22px, 3.6vw, 34px);
  font-weight: 950;
  letter-spacing: 0.08em;
  color: #f4ebd9;
}

.cn-setup-sub {
  margin: 6px 0 0;
  font-size: 14px;
  color: #c8d5ce;
}

.cn-teams-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.cn-team-box {
  background: #111312;
  border: 2px solid #111312;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.4);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cn-team-box-head {
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 950;
  font-size: 16px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border-bottom: 2px solid #111312;
}

.cn-team-box-head.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-team-box-head.is-ochre {
  background: #2563eb;
  color: #f4ebd9;
}

.cn-team-list {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 110px;
}

.cn-member-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  background: #1a211e;
  border: 1.5px solid rgba(244, 235, 217, 0.16);
}

.cn-member-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 15px;
}

.cn-member-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.cn-crown-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  background: #e59f3c;
  color: #111312;
  border: 1.5px solid #111312;
}

.cn-mini-action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: rgba(244, 235, 217, 0.12);
  color: #f4ebd9;
  border: 1.5px solid rgba(244, 235, 217, 0.28);
  padding: 3px 7px;
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  border-radius: 3px;
  cursor: pointer;
}

.cn-mini-action:hover {
  border-color: #e59f3c;
  color: #e59f3c;
}

.cn-unassigned-strip {
  background: #111312;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  border: 2px solid #111312;
}

.cn-unassigned-chip {
  padding: 4px 10px;
  background: #202a26;
  border: 1px solid rgba(244, 235, 217, 0.25);
  font-size: 13px;
  font-weight: 700;
}

.cn-setup-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 4px;
}

/* GIANT CLUE BAR */
.cn-clue-banner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto 10px;
  background: #111312;
  border: 2px solid #111312;
  box-shadow: 5px 5px 0 rgba(0, 0, 0, 0.4);
  padding: 10px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.cn-clue-banner.is-crimson {
  border-left: 8px solid #d64545;
}

.cn-clue-banner.is-ochre {
  border-left: 8px solid #2563eb;
}

.cn-clue-giant {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
}

.cn-clue-word {
  font-size: clamp(24px, 4.2vw, 42px);
  font-weight: 950;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #f4ebd9;
  line-height: 1.05;
}

.cn-clue-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 44px;
  padding: 0 10px;
  font-size: 24px;
  font-weight: 950;
  border: 2px solid #f4ebd9;
}

.cn-clue-num.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-clue-num.is-ochre { background: #2563eb; color: #f4ebd9; border-color: #111312; }

.cn-clue-meta {
  font-size: 13px;
  font-weight: 800;
  color: #c8d5ce;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

/* LAST EVENT TOAST */
.cn-toast {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto 10px;
  padding: 8px 14px;
  font-weight: 900;
  font-size: 14px;
  letter-spacing: 0.04em;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  text-align: center;
  text-transform: uppercase;
}

.cn-toast.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-toast.is-ochre { background: #2563eb; color: #f4ebd9; }
.cn-toast.is-neutral { background: #5c6b63; color: #f4ebd9; }
.cn-toast.is-assassin { background: #111312; color: #ff6b6b; border-color: #ff6b6b; }
.cn-toast.is-info { background: #1d2824; color: #f4ebd9; }

/* 5x5 BOARD GRID */
.cn-board-wrap {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.cn-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  width: 100%;
}

.cn-card {
  position: relative;
  min-height: 82px;
  padding: 10px 6px;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
  box-shadow: 3px 3px 0 #111312;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: 900;
  font-size: clamp(13px, 1.8vw, 20px);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  word-break: break-word;
  overflow-wrap: anywhere;
  line-height: 1.15;
  transition: transform 0.12s ease, box-shadow 0.12s ease, background-color 0.2s ease;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.cn-card.is-clickable {
  cursor: pointer;
}

.cn-card.is-clickable:hover {
  transform: translate(-1px, -2px);
  box-shadow: 5px 5px 0 #111312;
  background: #fff8e9;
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
  background: #2563eb;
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
  opacity: 0.9;
}

.cn-card-word {
  width: 100%;
  padding: 0 2px;
}

.cn-card-inner-rule {
  width: 28px;
  height: 2px;
  background: currentColor;
  opacity: 0.28;
  margin-top: 5px;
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
  min-height: 46px;
  padding: 4px 2px;
  border: 2px solid #111312;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-weight: 900;
  font-size: 10.5px;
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
  background: #2563eb;
  color: #f4ebd9;
}

.cn-key-tile.is-neutral {
  background: #d9cfb8;
  color: #2b332f;
}

.cn-key-tile.is-assassin {
  background: #111312;
  color: #ff6b6b;
  border-color: #ff6b6b;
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
  background: #111312;
  border: 2px solid #111312;
  box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.4);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cn-field-label {
  display: block;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #c8d5ce;
  margin-bottom: 6px;
}

.cn-input {
  width: 100%;
  padding: 11px 12px;
  font-size: 16px;
  font-weight: 800;
  background: #f4ebd9;
  color: #111312;
  border: 2px solid #111312;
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
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.cn-num-btn {
  padding: 10px 0;
  font-size: 16px;
  font-weight: 950;
  background: #1e2723;
  color: #f4ebd9;
  border: 2px solid rgba(244, 235, 217, 0.25);
  cursor: pointer;
}

.cn-num-btn.is-selected {
  background: #f4ebd9;
  color: #111312;
  border-color: #111312;
  box-shadow: 2px 2px 0 #000;
}

/* GAME OVER BANNER */
.cn-gameover-banner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto 12px;
  padding: 16px 18px;
  border: 2px solid #111312;
  box-shadow: 5px 5px 0 #111312;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.cn-gameover-banner.is-crimson {
  background: #d64545;
  color: #f4ebd9;
}

.cn-gameover-banner.is-ochre {
  background: #2563eb;
  color: #f4ebd9;
}

.cn-gameover-title {
  margin: 0;
  font-size: clamp(22px, 3.6vw, 34px);
  font-weight: 950;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: 10px;
}

.cn-gameover-sub {
  margin: 4px 0 0;
  font-size: 14px;
  font-weight: 700;
}

/* FOOTER BAR & LEGEND */
.cn-footer-bar {
  width: 100%;
  max-width: 1120px;
  margin: 12px auto 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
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
  display: inline-block;
}

.cn-history-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.cn-history-chip {
  padding: 4px 8px;
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1.5px solid #111312;
}

.cn-history-chip.is-crimson { background: #d64545; color: #f4ebd9; }
.cn-history-chip.is-ochre { background: #2563eb; color: #f4ebd9; }

/* MOBILE PHONE LAYOUT */
.cn-phone-stack {
  width: 100%;
  max-width: 540px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 680px) {
  .cn-root {
    padding: 8px 8px 18px;
  }
  .cn-teams-grid {
    grid-template-columns: 1fr;
  }
  .cn-grid {
    gap: 4px;
  }
  .cn-card {
    min-height: 54px;
    padding: 5px 2px;
    font-size: 10.5px;
    letter-spacing: 0.02em;
    box-shadow: 2px 2px 0 #111312;
  }
  .cn-card-inner-rule {
    display: none;
  }
  .cn-clue-banner {
    padding: 10px 12px;
  }
  .cn-clue-word {
    font-size: 22px;
  }
  .cn-clue-num {
    min-width: 34px;
    height: 34px;
    font-size: 18px;
  }
  .cn-score-pill {
    padding: 4px 8px;
    font-size: 12px;
  }
  .cn-score-num {
    font-size: 15px;
  }
  .cn-turn-banner {
    font-size: 11px;
    padding: 5px 9px;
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

  const [gameState, setGameState] = useState(null);
  const [secretKey, setSecretKey] = useState(null);
  const [muted, setMuted] = useState(Boolean(settings?.muted));
  const [clueWord, setClueWord] = useState('');
  const [clueCount, setClueCount] = useState(2);
  const [clueError, setClueError] = useState('');
  const [hideKeycard, setHideKeycard] = useState(false);

  const soundRef = useRef(null);
  const processedRef = useRef(new Set());
  const currentGameIdRef = useRef(null);
  const awardedGameIdRef = useRef(null);
  const gameStateRef = useRef(null);
  const secretKeyRef = useRef(null);
  const playersRef = useRef(players);
  const lastSoundKeyRef = useRef('');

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
        setGameState(val);
      } else {
        setGameState(null);
      }
    });
    return () => unsub();
  }, [statePath]);

  // CRITICAL SPOILER PROTECTION: Subscribe to secretKey ONLY for Host & Spymasters
  useEffect(() => {
    if (!secretPath || !canReadSecretKey) {
      setSecretKey(null);
      return undefined;
    }
    const secRef = ref(db, secretPath);
    const unsub = onValue(secRef, (snap) => {
      const val = snap.val();
      setSecretKey(val || null);
    });
    return () => unsub();
  }, [secretPath, canReadSecretKey]);

  // Host: write public state helper
  const writeState = useCallback(
    async (nextState) => {
      if (!statePath) return;
      await set(ref(db, statePath), sanitizeForRtdb(nextState));
    },
    [statePath]
  );

  const writeSecretKey = useCallback(
    async (nextSecret) => {
      if (!secretPath) return;
      await set(ref(db, secretPath), sanitizeForRtdb(nextSecret));
    },
    [secretPath]
  );

  // Host: initialize TEAM_SETUP if no state exists
  useEffect(() => {
    if (!isHost || !statePath) return;
    const initTimer = setTimeout(() => {
      if (!gameStateRef.current) {
        const initId = `cn-${Date.now()}`;
        currentGameIdRef.current = initId;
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
          board: [],
          clueHistory: [],
          lastEvent: null,
          winner: null,
          winReason: null,
          updatedAt: Date.now(),
        };
        writeState(initial);
      }
    }, 350);
    return () => clearTimeout(initTimer);
  }, [isHost, statePath, writeState]);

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

  // Award trophy points once per gameId on GAME_OVER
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
      const winPlayers = players.filter((p) => winIds.includes(p.id));
      const entries = winPlayers.map((p) => ({
        name: p.name,
        color: p.color || (gameState.winner === 'crimson' ? '#d64545' : '#2563eb'),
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
      };

      const history = [...(st.clueHistory || []), clueObj].slice(-8);

      await writeState({
        ...st,
        subPhase: 'GUESS',
        currentClue: clueObj,
        guessesUsed: 0,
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
      } else if (cardType === activeTeam) {
        const clueCountVal = st.currentClue?.count;
        const isUnlimited = st.currentClue?.verbal || clueCountVal === 'inf';
        const maxGuesses = isUnlimited ? Infinity : Number(clueCountVal || 1) + 1;
        if (nextGuessesUsed >= maxGuesses) {
          nextActiveTeam = otherTeam;
          nextSubPhase = 'CLUE';
          nextClue = null;
          nextGuessesUsed = 0;
        }
      } else {
        // Opponent card or Neutral bystander -> end turn immediately
        nextActiveTeam = otherTeam;
        nextSubPhase = 'CLUE';
        nextClue = null;
        nextGuessesUsed = 0;
      }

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
  const clueDisplayWord = (c) => {
    if (!c || c.verbal) return L.verbalClueLabel;
    return safeLang === 'fr'
      ? c.wordFr || c.word || L.verbalClueLabel
      : c.wordEn || c.word || L.verbalClueLabel;
  };

  const renderToast = () => {
    const ev = gameState?.lastEvent;
    if (!ev || gameState?.phase === 'TEAM_SETUP') return null;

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
              {teamShort(active)} · {L.turnSuffix}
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
          <button
            type="button"
            className="cn-mute-btn"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? L.unmute : L.mute}
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span>{muted ? L.unmute : L.mute}</span>
          </button>
        </div>
      </div>
    );
  };

  const renderPublicBoard = ({ interactive = false, onCardClick }) => {
    const board = gameState?.board || [];
    const isGameOver = gameState?.phase === 'GAME_OVER';

    return (
      <div className="cn-board-wrap">
        <div className="cn-grid">
          {board.map((card) => {
            const wordText = card.word?.[safeLang] || card.word?.en || '';
            const showType = card.revealed || isGameOver ? card.type : null;
            const clickable = interactive && !card.revealed && !isGameOver;

            const classes = ['cn-card'];
            if (showType) classes.push(`is-${showType}`);
            if (isGameOver && !card.revealed) classes.push('is-gameover-unrevealed');
            if (clickable) classes.push('is-clickable');

            return (
              <button
                key={card.idx}
                type="button"
                className={classes.join(' ')}
                disabled={!clickable}
                onClick={() => clickable && onCardClick?.(card.idx)}
              >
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
                  {formatStr(L.waitingForClue, { team: teamLabel(active) })}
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
                  {clueDisplayWord(h)} · {h.count === 'inf' ? '∞' : h.count}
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
                  ? L.spymasterWatchGuess
                  : sub === 'CLUE'
                  ? formatStr(L.waitingForClue, { team: teamLabel(active) })
                  : formatStr(L.waitingOtherTeam, { team: teamLabel(active) })}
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
                    ? L.operativeWaitingClue
                    : formatStr(L.waitingForClue, { team: teamLabel(active) })
                  : formatStr(L.waitingOtherTeam, { team: teamLabel(active) })}
              </div>
            </div>

            {renderPublicBoard({
              interactive: canGuess,
              onCardClick: (idx) => sendAction({ type: 'GUESS_CARD', cardIdx: idx }),
            })}

            {canGuess && (
              <button
                type="button"
                className="cn-btn cn-btn-cream"
                onClick={() => sendAction({ type: 'END_TURN' })}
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
