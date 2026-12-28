import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  ref,
  set,
  push,
  onValue,
  onChildAdded,
  remove,
} from 'firebase/database';
import {
  BookOpen,
  Sparkles,
  Lightbulb,
  Trophy,
  Send,
  KeyRound,
  ArrowRight,
  RotateCcw,
  Home,
  Volume2,
  VolumeX,
  SkipForward,
  CheckCircle2,
  XCircle,
  Search,
  Zap,
  Crown,
} from 'lucide-react';
import { db, sanitizeForRtdb } from '../net/firebaseConfig';

// ============================================================================
// STOP WORDS (always visible from the start of every round)
// ============================================================================
const STOP_WORDS = new Set([
  'the', 'is', 'a', 'of', 'in', 'and', 'to', 'was', 'for', 'with',
  'on', 'as', 'by', 'from', 'at', 'it', 'that', 'are', 'an', 'or', 'be',
  'its', 'his', 'her', 'their', 'have', 'has', 'had', 'were', 'been',
  'this', 'these', 'those', 'which', 'into', 'more', 'also', 'over',
  'most', 'they', 'who', 'not', 'but', 'all', 'can', 'one', 'two',
  'out', 'than', 'when', 'where', 'while', 'after', 'before', 'between',
  'through', 'during', 'under', 'about',
]);

const CATEGORY_LABELS = {
  en: {
    Landmark: 'Landmark',
    'Historical Figure': 'Historical Figure',
    Food: 'Food',
    Space: 'Space',
    Nature: 'Nature',
    Science: 'Science',
    Invention: 'Invention',
    Art: 'Art',
    History: 'History',
    Sports: 'Sport',
    Sport: 'Sport',
    Culture: 'Culture',
    'Pop Culture': 'Pop Culture',
    Animal: 'Animal',
    Country: 'Country',
    Place: 'Place',
    Geography: 'Geography',
  },
  fr: {
    Landmark: 'Monument',
    'Historical Figure': 'Personnage historique',
    Food: 'Gastronomie',
    Space: 'Espace',
    Nature: 'Nature',
    Science: 'Science',
    Invention: 'Invention',
    Art: 'Art',
    History: 'Histoire',
    Sports: 'Sport',
    Sport: 'Sport',
    Culture: 'Culture',
    'Pop Culture': 'Culture pop',
    Animal: 'Animal',
    Country: 'Pays',
    Place: 'Lieu',
    Geography: 'Géographie',
  },
};

function getCategoryLabel(category, lang) {
  if (!category) return lang === 'fr' ? 'Article' : 'Article';
  const table = CATEGORY_LABELS[lang === 'fr' ? 'fr' : 'en'];
  return table[category] || category;
}

// ============================================================================
// CURATED BANK OF 64 ICONIC WIKIPEDIA-STYLE MINI-ARTICLES
// ============================================================================
const ARTICLES = [
  // --- LANDMARKS & WONDERS ---
  {
    id: 'eiffel-tower',
    title: 'Eiffel Tower',
    aliases: ['tour eiffel', 'the eiffel tower'],
    category: 'Landmark',
    text: "The Eiffel Tower is a wrought-iron lattice tower on the Champ de Mars in Paris, France. It is named after the engineer Gustave Eiffel, whose company designed and built the structure from 1887 to 1889 as the centrepiece of the 1889 World's Fair. Standing 330 metres tall, it was the tallest man-made structure in the world for 41 years until the Chrysler Building was completed in New York. Today it is the most visited paid monument on Earth, attracting millions of tourists every year.",
  },
  {
    id: 'great-wall',
    title: 'Great Wall of China',
    aliases: ['great wall', 'the great wall', 'the great wall of china', 'grande muraille de chine'],
    category: 'Landmark',
    text: 'The Great Wall of China is a series of fortifications built across the historical northern borders of ancient Chinese states and Imperial China. Constructed from stone, brick, tamped earth, and wood over many centuries, it was designed to protect against nomadic invasions and control trade along the Silk Road. The most famous surviving sections were built during the Ming dynasty and stretch for thousands of kilometres across rugged mountains and deserts. Despite a popular myth, the wall cannot easily be seen from the Moon with the naked eye.',
  },
  {
    id: 'taj-mahal',
    title: 'Taj Mahal',
    aliases: ['the taj mahal'],
    category: 'Landmark',
    text: 'The Taj Mahal is an ivory-white marble mausoleum on the right bank of the river Yamuna in Agra, India. It was commissioned in 1632 by the Mughal emperor Shah Jahan to house the tomb of his favourite wife, Mumtaz Mahal. Blending Persian, Islamic, and Indian architectural styles, the monument features a massive central dome, four slender minarets, and symmetrical reflecting pools. Recognised as a UNESCO World Heritage Site, it is widely regarded as the jewel of Muslim art in India.',
  },
  {
    id: 'statue-of-liberty',
    title: 'Statue of Liberty',
    aliases: ['the statue of liberty', 'lady liberty', 'statue de la liberte'],
    category: 'Landmark',
    text: 'The Statue of Liberty is a colossal neoclassical sculpture on Liberty Island in New York Harbor in the United States. The copper statue was a gift from the people of France, designed by French sculptor Frederic Auguste Bartholdi with an internal iron framework built by Gustave Eiffel. Dedicated in 1886, the robed female figure holds a torch above her head in her right hand and a tablet inscribed with the date of American independence in her left. Over decades, oxidation turned its shiny brown copper skin into its iconic green patina.',
  },
  {
    id: 'colosseum',
    title: 'Colosseum',
    aliases: ['the colosseum', 'colisee', 'flavian amphitheatre'],
    category: 'Landmark',
    text: 'The Colosseum is an elliptical amphitheatre in the centre of the city of Rome, Italy, just east of the Roman Forum. Built of travertine limestone, volcanic rock, and brick-faced concrete, it was completed in 80 AD under the emperor Titus and could hold more than 50,000 spectators. Ancient Romans gathered inside its tiered stone seating to watch gladiator contests, animal hunts, and public spectacles. Even though earthquakes and stone-robbers damaged its southern wall, it remains the largest ancient amphitheatre ever built.',
  },
  {
    id: 'machu-picchu',
    title: 'Machu Picchu',
    aliases: ['machu pichu'],
    category: 'Landmark',
    text: 'Machu Picchu is a 15th-century Inca citadel located in the Eastern Cordillera of southern Peru high in the Andes Mountains. Built around 1450 for the Inca emperor Pachacuti, the stone city was abandoned a century later during the Spanish conquest and remained hidden beneath dense forest. Its dry-stone walls were fitted together so precisely without mortar that not even a knife blade can fit between the blocks. American historian Hiram Bingham brought the mountaintop ruins to international attention in 1911.',
  },
  {
    id: 'pyramids-of-giza',
    title: 'Pyramids of Giza',
    aliases: ['great pyramid', 'great pyramid of giza', 'pyramids', 'giza pyramids', 'pyramides de gizeh'],
    category: 'Landmark',
    text: 'The Pyramids of Giza are ancient monumental tombs standing on the desert plateau on the outskirts of Cairo, Egypt. Built more than 4,500 years ago during the Fourth Dynasty, the largest pyramid was constructed for the pharaoh Khufu using over two million massive limestone blocks. Guarded nearby by the Great Sphinx, the Great Pyramid is the oldest and only surviving member of the Seven Wonders of the Ancient World. Ancient Egyptian builders aligned its four triangular faces with extraordinary precision to the cardinal points of the compass.',
  },
  {
    id: 'stonehenge',
    title: 'Stonehenge',
    aliases: ['stone henge'],
    category: 'Landmark',
    text: 'Stonehenge is a prehistoric monument on Salisbury Plain in Wiltshire, England, consisting of an outer ring of vertical standing stones topped by horizontal lintels. Archaeologists believe it was constructed in several stages between 3000 BC and 2000 BC, using massive sarsen stones and smaller bluestones hauled from Wales. The monument is aligned with the sunrise of the summer solstice and the sunset of the winter solstice. Historians still debate whether it served primarily as a burial ground, an astronomical calendar, or a sacred healing site.',
  },
  {
    id: 'sydney-opera-house',
    title: 'Sydney Opera House',
    aliases: ['the sydney opera house', 'opera de sydney'],
    category: 'Landmark',
    text: 'The Sydney Opera House is a multi-venue performing arts centre situated on Bennelong Point in Sydney Harbour, Australia. Designed by Danish architect Jorn Utzon and opened by Queen Elizabeth II in 1973, the building is famous for its interlocking white roof shells resembling billowing sails. More than one million glossy Swedish ceramic tiles cover its curved concrete ribs so the roof cleans itself in the rain. Hosting concerts, ballet, theatre, and opera, it is one of the most recognisable buildings of the 20th century.',
  },
  {
    id: 'golden-gate-bridge',
    title: 'Golden Gate Bridge',
    aliases: ['the golden gate bridge', 'golden gate'],
    category: 'Landmark',
    text: 'The Golden Gate Bridge is a suspension bridge spanning the strait connecting San Francisco Bay to the Pacific Ocean in California. Opened in 1937, its two Art Deco steel towers rise 227 metres above the water and support massive cables across a main span of 1,280 metres. Rather than painting it battleship grey or black and yellow, architects chose a bold orange-red colour called International Orange so ships could spot it through thick coastal fog. Millions of vehicles, cyclists, and pedestrians cross the bridge each year.',
  },

  // --- HISTORICAL FIGURES & ICONS ---
  {
    id: 'albert-einstein',
    title: 'Albert Einstein',
    aliases: ['einstein'],
    category: 'Historical Figure',
    text: 'Albert Einstein was a German-born theoretical physicist widely held to be one of the greatest and most influential scientists of all time. He developed the theory of relativity, formulated the famous mass-energy equivalence equation E equals mc squared, and won the 1921 Nobel Prize in Physics for explaining the photoelectric effect. Known for his wild white hair, playful sense of humour, and love of the violin, he emigrated to the United States in 1933 to escape Nazi persecution. His work laid the foundation for modern cosmology, GPS satellites, and quantum mechanics.',
  },
  {
    id: 'cleopatra',
    title: 'Cleopatra',
    aliases: ['cleopatra vii', 'cleopatre'],
    category: 'Historical Figure',
    text: 'Cleopatra was the last active ruler of the Ptolemaic Kingdom of Egypt, reigning from 51 BC until her death in 30 BC. Educated in Alexandria, she was a skilled diplomat and polyglot who could speak nine languages and was the first ruler in her Greek dynasty to learn the Egyptian language. She forged famous political and romantic alliances with Roman leaders Julius Caesar and Mark Antony in a bid to preserve Egypt from Roman annexation. Following defeat by Octavian at the Battle of Actium, she died in Alexandria, allegedly from the bite of a venomous snake.',
  },
  {
    id: 'william-shakespeare',
    title: 'William Shakespeare',
    aliases: ['shakespeare'],
    category: 'Historical Figure',
    text: 'William Shakespeare was an English playwright, poet, and actor born in Stratford-upon-Avon in 1564. Often called the Bard of Avon, he wrote around 39 plays and 154 sonnets, including timeless tragedies such as Hamlet, Macbeth, and Romeo and Juliet. Many of his dramas were performed at the open-air Globe Theatre in London before audiences ranging from royalty to commoners. His plays have been translated into every major living language and introduced hundreds of everyday words and phrases into English.',
  },
  {
    id: 'leonardo-da-vinci',
    title: 'Leonardo da Vinci',
    aliases: ['da vinci', 'leonard de vinci', 'leonardo'],
    category: 'Historical Figure',
    text: 'Leonardo da Vinci was an Italian polymath of the High Renaissance who excelled as a painter, sculptor, architect, scientist, and inventor. Born near Florence in 1452, he created iconic masterpieces including The Last Supper, Vitruvian Man, and the enigmatic portrait Mona Lisa. He filled thousands of notebook pages with mirror-written notes and detailed sketches of human anatomy, flying machines, parachutes, and armoured vehicles centuries before they were built. Today he is celebrated as the ultimate embodiment of the Renaissance genius.',
  },
  {
    id: 'marie-curie',
    title: 'Marie Curie',
    aliases: ['curie', 'madame curie'],
    category: 'Historical Figure',
    text: 'Marie Curie was a Polish and naturalised-French physicist and chemist who conducted pioneering research on radioactivity. Together with her husband Pierre, she discovered two new chemical elements, polonium and radium, after years of painstaking laboratory work in Paris. She became the first woman to win a Nobel Prize, the first person to win two Nobel Prizes, and the only person to win them in two different sciences, physics and chemistry. During World War I, she developed mobile X-ray vehicles to help battlefield surgeons treat wounded soldiers.',
  },
  {
    id: 'napoleon-bonaparte',
    title: 'Napoleon Bonaparte',
    aliases: ['napoleon'],
    category: 'Historical Figure',
    text: 'Napoleon Bonaparte was a French military commander and political leader who rose to prominence during the French Revolution and crowned himself Emperor of the French in 1804. Through brilliant battlefield tactics, he conquered much of continental Europe and introduced the Napoleonic Code, a legal system that still shapes laws in dozens of countries. His disastrous 1812 invasion of Russia weakened his empire and led to his first exile on the Mediterranean island of Elba. After escaping for a brief return known as the Hundred Days, he was finally defeated at the Battle of Waterloo in 1815.',
  },
  {
    id: 'mozart',
    title: 'Wolfgang Amadeus Mozart',
    aliases: ['mozart', 'wolfgang mozart'],
    category: 'Historical Figure',
    text: 'Wolfgang Amadeus Mozart was a prolific and influential Austrian composer of the Classical period born in Salzburg in 1756. A legendary child prodigy, he began playing keyboard and violin at age five and performed before European royalty across Vienna, Paris, and London. Despite dying at just 35 years old, he composed more than 800 works, including symphonies, piano concertos, and beloved operas like The Magic Flute and Don Giovanni. His effortless melodies and structural brilliance continue to define Western classical music.',
  },
  {
    id: 'frida-kahlo',
    title: 'Frida Kahlo',
    aliases: ['kahlo'],
    category: 'Historical Figure',
    text: 'Frida Kahlo was a Mexican painter best known for her uncompromising and brilliantly coloured self-portraits inspired by Mexican folk culture. After surviving polio as a child and a severe bus accident at age eighteen, she began painting while bedridden using a mirror mounted above her bed. Her deeply personal canvases explored themes of identity, pain, nature, and her turbulent marriage to muralist Diego Rivera. Recognised instantly by her unibrow and traditional braided hair, she became a global icon of modern art and feminism.',
  },
  {
    id: 'martin-luther-king',
    title: 'Martin Luther King Jr.',
    aliases: ['martin luther king', 'mlk', 'dr king', 'martin luther king junior'],
    category: 'Historical Figure',
    text: 'Martin Luther King Jr. was an American Baptist minister and activist who became the most visible spokesperson and leader of the civil rights movement from 1955 until his assassination in 1968. Inspired by Mahatma Gandhi, he championed nonviolent protest to end racial segregation and win voting rights for Black Americans. At the 1963 March on Washington, he delivered his famous I Have a Dream speech on the steps of the Lincoln Memorial before a quarter of a million people. At age 35, he became the youngest man to receive the Nobel Peace Prize.',
  },
  {
    id: 'julius-caesar',
    title: 'Julius Caesar',
    aliases: ['caesar', 'jules cesar'],
    category: 'Historical Figure',
    text: 'Julius Caesar was a Roman general and statesman who played a critical role in the events that led to the demise of the Roman Republic and the rise of the Roman Empire. After conquering Gaul, he defied the Senate by leading his army across the Rubicon river, sparking a civil war that left him dictator of Rome. He reformed the Roman calendar into a 365-day year with a leap day, giving his name to the month of July. On the Ides of March in 44 BC, he was assassinated by a group of senators led by Brutus and Cassius.',
  },

  // --- FOOD & DRINK ---
  {
    id: 'pizza',
    title: 'Pizza',
    aliases: ['neapolitan pizza'],
    category: 'Food',
    text: 'Pizza is a traditional Italian dish consisting of a usually round, flattened base of leavened wheat dough topped with tomatoes, cheese, and various other ingredients baked at high temperature. Modern pizza evolved in Naples during the 18th and 19th centuries, where street vendors sold inexpensive flatbreads to working-class residents. According to legend, the classic Margherita variety was created in 1889 using red tomato, white mozzarella, and green basil to represent the colours of the Italian flag. Today it is one of the most popular fast foods in the world, served in countless regional styles.',
  },
  {
    id: 'chocolate',
    title: 'Chocolate',
    aliases: ['chocolat', 'dark chocolate', 'milk chocolate'],
    category: 'Food',
    text: 'Chocolate is a sweet food preparation made from roasted and ground cacao seeds that is enjoyed in bars, desserts, and hot beverages worldwide. Ancient Mesoamerican civilisations such as the Maya and Aztecs first consumed it thousands of years ago as a bitter, spiced ritual drink and even used cacao beans as currency. After Spanish explorers brought cacao to Europe in the 16th century, sugar and milk were added to create the smooth confections known today. It comes primarily in dark, milk, and white varieties depending on the proportion of cocoa solids and cocoa butter.',
  },
  {
    id: 'coffee',
    title: 'Coffee',
    aliases: ['cafe', 'espresso'],
    category: 'Food',
    text: 'Coffee is a brewed beverage prepared from roasted beans, which are the seeds of berries from certain flowering plants in the genus Coffea. Legend traces its discovery to an Ethiopian goat herder named Kaldi who noticed his goats dancing energetically after eating red cherries from a wild bush. Cultivated across tropical regions such as Brazil, Colombia, and Vietnam, the beans are ground and brewed into espresso, filter, or cold drinks. Containing the natural stimulant caffeine, it is one of the most widely traded commodities and daily morning rituals on Earth.',
  },
  {
    id: 'sushi',
    title: 'Sushi',
    aliases: ['nigiri', 'maki'],
    category: 'Food',
    text: 'Sushi is a traditional Japanese dish featuring vinegared rice combined with ingredients such as raw or cooked seafood, vegetables, and occasionally tropical fruits. Originally developed in Southeast Asia as a method of preserving fish in fermented rice, modern hand-pressed nigiri took shape as fast street food in 19th-century Tokyo. Rolled varieties wrapped in dried seaweed sheets called nori are often served alongside pickled ginger, soy sauce, and fiery green wasabi paste. Master chefs spend years training to balance rice temperature, knife precision, and fresh seasonal flavours.',
  },
  {
    id: 'ice-cream',
    title: 'Ice Cream',
    aliases: ['icecream', 'gelato', 'glace'],
    category: 'Food',
    text: 'Ice cream is a sweetened frozen dessert typically made from milk or cream, sugar, and flavourings such as vanilla, strawberry, or cocoa. The mixture is churned continuously while cooling to incorporate tiny air bubbles and prevent large ice crystals from forming, giving it a smooth scoopable texture. Early frozen treats appeared in ancient Persia and China using mountain snow mixed with fruit juices and honey. Served in bowls, waffle cones, or sundaes, it is especially popular during warm summer months around the globe.',
  },
  {
    id: 'croissant',
    title: 'Croissant',
    aliases: ['croissants'],
    category: 'Food',
    text: 'A croissant is a buttery, flaky, crescent-shaped French pastry inspired by the Austrian kipferl and made using a yeast-leavened laminated dough. Bakers layer dough with cold butter, rolling and folding it repeatedly so that steam lifts dozens of paper-thin crisp layers during baking. Despite its strong association with Parisian bakeries and morning coffee, its curved shape originated in Vienna centuries earlier. It is enjoyed plain for breakfast or filled with almond paste, chocolate, ham, and cheese.',
  },
  {
    id: 'cheese',
    title: 'Cheese',
    aliases: ['fromage'],
    category: 'Food',
    text: 'Cheese is a dairy product produced in hundreds of textures and flavours by coagulating the milk protein casein from cows, goats, sheep, or buffalo. Humans began making it over 7,000 years ago as a clever way to preserve surplus milk during long winters and journeys. Depending on ageing time, bacteria, and harmless moulds, varieties range from fresh creamy mozzarella and tangy feta to pungent blue Roquefort and sharp aged cheddar. France, Italy, Switzerland, and the Netherlands are especially famous for their protected regional traditions.',
  },
  {
    id: 'popcorn',
    title: 'Popcorn',
    aliases: ['pop corn'],
    category: 'Food',
    text: 'Popcorn is a special variety of corn whose hard outer hull traps a tiny droplet of water inside a starchy core. When heated to around 180 degrees Celsius, the moisture turns into pressurised steam until the kernel explodes inside out into a puffy white foam. Archaeologists have discovered popped kernels dating back thousands of years in ancient caves in New Mexico and Peru. During the Great Depression, inexpensive bags of buttered and salted kernels became the signature snack of cinemas everywhere.',
  },
  {
    id: 'honey',
    title: 'Honey',
    aliases: ['miel'],
    category: 'Food',
    text: 'Honey is a sweet, viscous golden food substance produced by bees from the sugary nectar of flowering plants. Worker bees regurgitate, enzymatically transform, and fan the nectar inside wax honeycomb cells until most of the water evaporates. Because of its low moisture content and natural acidity, properly sealed jars never spoil and edible pots have been unearthed in 3,000-year-old Egyptian tombs. Humans have harvested it since prehistoric times as a natural sweetener, cooking ingredient, and soothing throat remedy.',
  },

  // --- SCIENCE, SPACE & NATURE ---
  {
    id: 'the-moon',
    title: 'The Moon',
    aliases: ['moon', 'la lune', 'lune'],
    category: 'Space',
    text: "The Moon is Earth's only natural satellite and the fifth-largest moon in the Solar System, orbiting our planet at an average distance of 384,400 kilometres. Its gravitational pull is the primary driver of ocean tides on Earth and helps stabilise our planet's axial tilt. Because its rotation matches its orbital period, the same cratered hemisphere always faces Earth while cycling through monthly phases from new to full. In July 1969, astronauts Neil Armstrong and Buzz Aldrin of the Apollo 11 mission became the first humans to walk on its dusty grey surface.",
  },
  {
    id: 'mount-everest',
    title: 'Mount Everest',
    aliases: ['everest', 'mont everest'],
    category: 'Nature',
    text: "Mount Everest is Earth's highest mountain above sea level, located in the Himalayas on the border between Nepal and Tibet. Rising to an official elevation of 8,848.86 metres, its snowy summit sits in a thin-air death zone where climbers require bottled oxygen to survive. Known as Sagarmatha in Nepali and Chomolungma in Tibetan, it was first summited in May 1953 by Sherpa mountaineer Tenzing Norgay and New Zealander Edmund Hillary. Extreme cold, hurricane-force winds, and shifting icefalls make ascending the peak one of humanity's toughest endurance challenges.",
  },
  {
    id: 'dinosaurs',
    title: 'Dinosaurs',
    aliases: ['dinosaur', 'dinosaures', 'dinosaure'],
    category: 'Nature',
    text: 'Dinosaurs are a diverse group of reptiles that dominated terrestrial ecosystems for more than 160 million years during the Mesozoic Era. Ranging from chicken-sized feathered hunters to towering long-necked sauropods and fierce predators like Tyrannosaurus rex, they lived on every continent including Antarctica. About 66 million years ago, a massive asteroid impact near modern Mexico triggered climate collapse and wiped out all non-avian species. Scientists now classify modern birds as living feathered descendants of small theropod ancestors.',
  },
  {
    id: 'black-hole',
    title: 'Black Hole',
    aliases: ['black holes', 'trou noir'],
    category: 'Space',
    text: "A black hole is a region of spacetime where gravity is so intense that nothing, not even particles or light, can escape once it crosses the boundary called the event horizon. Most form when massive stars exhaust their nuclear fuel and collapse inward in a dramatic supernova explosion, while supermassive giants lurk at the centres of nearly every galaxy. Predicted by Albert Einstein's general theory of relativity, they warp nearby starlight and slow down the passage of time. In 2019, astronomers used a global network of radio telescopes to capture the first direct image of a glowing ring surrounding one.",
  },
  {
    id: 'volcano',
    title: 'Volcano',
    aliases: ['volcanoes', 'volcan'],
    category: 'Nature',
    text: 'A volcano is a rupture in the crust of a planetary body that allows hot molten magma, volcanic ash, and gases to escape from a chamber below the surface. On Earth, most occur along tectonic plate boundaries, especially around the Pacific Ring of Fire, as well as over deep hotspots that created islands like Hawaii. Eruptions can range from gentle rivers of glowing red lava to catastrophic explosions like Mount Vesuvius, which buried the ancient Roman city of Pompeii in ash. Over time, weathered volcanic soil becomes remarkably fertile for agriculture.',
  },
  {
    id: 'amazon-rainforest',
    title: 'Amazon Rainforest',
    aliases: ['amazon', 'the amazon', 'the amazon rainforest', 'amazonie'],
    category: 'Nature',
    text: "The Amazon Rainforest is a vast moist broadleaf tropical forest covering most of the Amazon basin in South America across nine nations, with sixty per cent located inside Brazil. Fed by the mighty Amazon River, it accounts for over half of the planet's remaining rainforests and harbours an unmatched biodiversity of jaguars, macaws, pink dolphins, and millions of insect species. Often nicknamed the lungs of the Earth, its dense canopy plays a vital role in storing carbon and regulating global rainfall patterns. Deforestation from logging and cattle ranching poses a major threat to its fragile ecosystems.",
  },
  {
    id: 'aurora-borealis',
    title: 'Aurora Borealis',
    aliases: ['northern lights', 'aurora', 'aurore boreale'],
    category: 'Nature',
    text: "The Aurora Borealis, commonly known as the northern lights, is a dazzling natural light display in Earth's sky predominantly seen in high-latitude regions near the Arctic Circle. It occurs when charged particles from the solar wind collide with oxygen and nitrogen atoms in the upper atmosphere, guided downward by Earth's magnetic field. The collisions emit shimmering curtains, arcs, and spirals of green, pink, violet, and crimson light across the dark winter sky. Travellers frequently visit Norway, Iceland, Finland, and northern Canada hoping to witness the spectacle.",
  },
  {
    id: 'dna',
    title: 'DNA',
    aliases: ['deoxyribonucleic acid', 'adn'],
    category: 'Science',
    text: 'DNA is a long biological molecule that carries the genetic instructions for the development, functioning, growth, and reproduction of all known living organisms. Its famous double-helix shape resembles a twisted ladder made of two complementary strands paired by four chemical bases abbreviated A, T, C, and G. In 1953, James Watson and Francis Crick published its three-dimensional structure using crucial X-ray diffraction photographs taken by Rosalind Franklin. Modern genetics uses its unique sequences for medical diagnostics, ancestry testing, and forensic investigations.',
  },
  {
    id: 'gravity',
    title: 'Gravity',
    aliases: ['gravitation', 'gravite'],
    category: 'Science',
    text: "Gravity is the fundamental force of mutual attraction between all objects that possess mass or energy in the universe. It keeps planets orbiting the Sun, holds Earth's atmosphere in place, and causes dropped apples to fall straight toward the ground. Isaac Newton formulated the universal law of gravitation in 1687, and Albert Einstein later explained it as the curvature of spacetime caused by heavy objects. Although it is the weakest of the four fundamental forces at the atomic scale, it governs the large-scale architecture of galaxies.",
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    aliases: ['photosynthese'],
    category: 'Science',
    text: 'Photosynthesis is the biological process used by green plants, algae, and certain bacteria to convert sunlight into chemical energy stored in sugars. Inside tiny cellular structures called chloroplasts, the green pigment chlorophyll absorbs light to combine water from the soil with carbon dioxide from the air. As a crucial byproduct, plants release fresh oxygen into the atmosphere, making aerobic life possible for humans and animals. Nearly every food chain on Earth ultimately depends on the energy captured through this sunlit reaction.',
  },

  // --- INVENTIONS, TECH & TOYS ---
  {
    id: 'lego',
    title: 'LEGO',
    aliases: ['legos', 'lego bricks'],
    category: 'Invention',
    text: 'LEGO is a line of interlocking plastic construction toys manufactured by a family-owned Danish company founded by carpenter Ole Kirk Christiansen in 1932. The brand name comes from the Danish phrase leg godt, meaning play well, and its modern stud-and-tube brick design was patented in 1958. Because every brick is moulded to microscopic tolerances, pieces manufactured decades ago still click tightly onto brand-new sets today. Alongside colourful bricks and yellow minifigures, the brand spans theme parks, video games, and animated blockbuster films.',
  },
  {
    id: 'internet',
    title: 'Internet',
    aliases: ['the internet', 'world wide web', 'web'],
    category: 'Invention',
    text: 'The Internet is a global system of interconnected computer networks that communicate using standardised protocols to link billions of devices worldwide. Originating from a 1960s American defence research project called ARPANET, it expanded rapidly after Tim Berners-Lee invented the World Wide Web in 1989. Fibre-optic cables laid across ocean floors and wireless satellites carry emails, websites, streaming video, and instant messages across continents in milliseconds. It has fundamentally transformed human communication, commerce, education, and entertainment.',
  },
  {
    id: 'printing-press',
    title: 'Printing Press',
    aliases: ['the printing press', 'gutenberg press', 'imprimerie'],
    category: 'Invention',
    text: 'The printing press is a mechanical device that applies pressure to an inked surface resting upon paper or cloth, transferring text and images in mass quantities. Around 1440, German goldsmith Johannes Gutenberg revolutionised bookmaking in Mainz by combining movable metal type, oil-based ink, and a wooden screw press. Before his invention, scribes had to copy manuscripts painfully by hand, making books rare and expensive treasures. By making books affordable, the machine sparked the Renaissance, the Scientific Revolution, and widespread literacy across Europe.',
  },
  {
    id: 'bicycle',
    title: 'Bicycle',
    aliases: ['bike', 'velo', 'bicyclette'],
    category: 'Invention',
    text: 'A bicycle is a human-powered, pedal-driven vehicle with two wheels attached in tandem to a lightweight metal or carbon frame. Early prototypes appeared in 19th-century Europe, evolving from wooden balance runners and giant front-wheel penny-farthings into the chain-driven safety design still used today. It is the most energy-efficient form of human transportation ever invented, converting leg power smoothly into forward speed. Over one billion bikes exist worldwide for commuting, recreation, mountain trails, and elite races like the Tour de France.',
  },
  {
    id: 'compass',
    title: 'Compass',
    aliases: ['magnetic compass', 'boussole'],
    category: 'Invention',
    text: 'A compass is a navigation instrument that displays directions relative to the geographic cardinal points using a freely rotating magnetised needle. First invented in Han dynasty China using naturally magnetic lodestone for divination, it was later adapted for maritime navigation around the 11th century. Because Earth behaves like a giant bar magnet, the lightweight pointer aligns reliably with magnetic north even beneath overcast skies or dense fog. Its adoption enabled sailors during the Age of Discovery to cross open oceans far from the sight of land.',
  },
  {
    id: 'television',
    title: 'Television',
    aliases: ['tv', 'tele'],
    category: 'Invention',
    text: 'Television is a telecommunication medium for transmitting moving images and synchronised sound from broadcast studios into living rooms around the world. Developed by multiple inventors in the 1920s and 1930s, bulky black-and-white cathode-ray cabinets rapidly replaced radio as the centrepiece of family entertainment after World War II. Colour broadcasts arrived in the 1950s and 1960s, allowing hundreds of millions of viewers to watch historic events like the Moon landing live. Today thin high-definition flat screens deliver cable, live sports, and on-demand streaming apps.',
  },
  {
    id: 'airplane',
    title: 'Airplane',
    aliases: ['aeroplane', 'plane', 'avion'],
    category: 'Invention',
    text: 'An airplane is a fixed-wing aircraft propelled forward by thrust from a jet engine or propeller while its curved wings generate upward aerodynamic lift. In December 1903, American bicycle makers Orville and Wilbur Wright achieved the first sustained, controlled powered flight at Kitty Hawk, North Carolina, lasting twelve seconds. Rapid engineering advances during the 20th century transformed fragile wood-and-fabric biplanes into pressurised aluminium airliners capable of crossing oceans nonstop. Commercial aviation now carries billions of passengers and cargo shipments safely across the globe every year.',
  },
  {
    id: 'rubiks-cube',
    title: "Rubik's Cube",
    aliases: ['rubiks cube', 'rubik cube', 'magic cube'],
    category: 'Invention',
    text: "The Rubik's Cube is a three-dimensional combination puzzle invented in 1974 by Hungarian sculptor and architecture professor Erno Rubik. Each of its six square faces is covered by nine coloured stickers that twist smoothly around an internal pivot mechanism until every side displays a single solid colour. With more than 43 quintillion possible scrambled configurations, it became a global craze in the 1980s and the best-selling puzzle toy in history. Competitive speedcubers now memorise complex algorithms to solve the cube in under four seconds.",
  },
  {
    id: 'chess',
    title: 'Chess',
    aliases: ['echecs'],
    category: 'Invention',
    text: "Chess is a two-player abstract strategy board game played on a chequered square grid of 64 alternating light and dark squares. Tracing its roots back to the ancient Indian game chaturanga, each player commands sixteen pieces including pawns, rooks, knights, bishops, a powerful queen, and a king. The objective is to trap the opponent's king under an inescapable attack known as checkmate without any element of luck or hidden information. In 1997, IBM supercomputer Deep Blue famously defeated reigning world champion Garry Kasparov in a landmark match.",
  },

  // --- ART, CULTURE, FILM & SPORTS ---
  {
    id: 'mona-lisa',
    title: 'Mona Lisa',
    aliases: ['la joconde', 'joconde', 'the mona lisa'],
    category: 'Art',
    text: 'The Mona Lisa is a half-length oil portrait painted on a poplar wood panel by Italian Renaissance master Leonardo da Vinci in the early 16th century. Widely believed to depict Lisa Gherardini, the wife of a Florentine silk merchant, the painting is celebrated for its smoky sfumato shading and mysterious, shifting smile. After an Italian handyman famously stole it from Paris in 1911 and kept it hidden for two years, its recovery turned it into the most famous artwork on Earth. Today it hangs behind bulletproof glass at the Louvre Museum, viewed by millions of visitors annually.',
  },
  {
    id: 'titanic',
    title: 'Titanic',
    aliases: ['rms titanic', 'the titanic'],
    category: 'History',
    text: "RMS Titanic was a British luxury passenger liner operated by the White Star Line that was hailed as practically unsinkable when it launched in 1912. On its maiden voyage from Southampton to New York City, the massive ship struck a towering iceberg in the freezing North Atlantic Ocean late on April 14. Because it carried too few lifeboats for the 2,200 people aboard, more than 1,500 passengers and crew perished when the hull broke in two and sank. Its wreckage was discovered nearly four kilometres deep in 1985 and later inspired James Cameron's record-breaking 1997 film.",
  },
  {
    id: 'olympic-games',
    title: 'Olympic Games',
    aliases: ['olympics', 'the olympics', 'the olympic games', 'jeux olympiques'],
    category: 'Sports',
    text: "The Olympic Games are the world's foremost international sporting event, featuring summer and winter competitions in which thousands of athletes represent more than 200 nations. Inspired by ancient Greek festivals held in Olympia nearly 3,000 years ago, the modern games were revived in Athens in 1896 by French baron Pierre de Coubertin. Symbolised by five interlocking coloured rings and a lit torch relay, the event awards gold, silver, and bronze medals across athletics, swimming, gymnastics, and team sports. Host cities spend years building stadiums and villages to welcome spectators from every continent.",
  },
  {
    id: 'star-wars',
    title: 'Star Wars',
    aliases: ['starwars', 'la guerre des etoiles'],
    category: 'Culture',
    text: "Star Wars is an American epic space opera media franchise created by filmmaker George Lucas, which began with the eponymous 1977 blockbuster film. Set a long time ago in a galaxy far, far away, the saga follows heroic Jedi knights, smugglers, and rebels battling the tyrannical Galactic Empire and dark Sith lords like Darth Vader. Featuring glowing lightsabers, loyal droids, starships like the Millennium Falcon, and John Williams's soaring orchestral score, it revolutionised film special effects and merchandising. The universe has since expanded into trilogy sequels, animated shows, novels, and streaming series.",
  },
  {
    id: 'harry-potter',
    title: 'Harry Potter',
    aliases: ['potter'],
    category: 'Culture',
    text: 'Harry Potter is a series of seven fantasy novels written by British author J. K. Rowling that became the best-selling book franchise in literary history. The story chronicles a young orphan with a lightning-bolt scar who discovers on his eleventh birthday that he is a wizard invited to attend Hogwarts School of Witchcraft and Wizardry. Alongside best friends Ron Weasley and Hermione Granger, he learns magic, plays broomstick Quidditch, and confronts the dark wizard Lord Voldemort. Adapted into eight hit movies, the wizarding world sparked theme parks, stage plays, and a devoted global fandom.',
  },
  {
    id: 'the-beatles',
    title: 'The Beatles',
    aliases: ['beatles'],
    category: 'Culture',
    text: 'The Beatles were an English rock band formed in Liverpool in 1960, comprising John Lennon, Paul McCartney, George Harrison, and Ringo Starr. Starting with catchy pop hits that ignited screaming crowds of Beatlemania across Europe and America, they quickly pushed studio recording into psychedelic and orchestral territory. Classic albums such as Revolver, Sgt. Pepper, and Abbey Road produced timeless songs including Yesterday, Hey Jude, and Let It Be. Although they broke up in 1970 after just one decade together, they remain the best-selling music act of all time.',
  },
  {
    id: 'jazz',
    title: 'Jazz',
    aliases: ['jazz music'],
    category: 'Culture',
    text: 'Jazz is a vibrant music genre that originated in the African-American communities of New Orleans in the late 19th and early 20th centuries. Characterised by swing rhythms, blue notes, syncopation, and spontaneous improvisation, it allows musicians on trumpet, saxophone, piano, and double bass to invent solos live on stage. Legendary pioneers like Louis Armstrong, Duke Ellington, Ella Fitzgerald, and Miles Davis carried the sound from lively dance halls to concert stages worldwide. Over the decades it evolved into big band swing, fast bebop, cool modal styles, and electric fusion.',
  },
  {
    id: 'video-games',
    title: 'Video Games',
    aliases: ['video game', 'videogames', 'jeux video'],
    category: 'Culture',
    text: 'Video games are electronic interactive experiences that display visual feedback on a screen while players control characters or systems using controllers, keyboards, or touchscreens. Emerging from simple 1970s arcade cabinets like Pong and Space Invaders, the medium boomed in living rooms with home consoles from Nintendo, Sega, Sony, and Microsoft. Modern titles span every genre from competitive esports and cosy farming simulators to sprawling cinematic open worlds with orchestral soundtracks. Today the interactive entertainment industry generates more annual revenue than films and recorded music combined.',
  },
  {
    id: 'fifa-world-cup',
    title: 'FIFA World Cup',
    aliases: ['world cup', 'the world cup', 'coupe du monde'],
    category: 'Sports',
    text: "The FIFA World Cup is an international association football tournament contested every four years by the senior men's national teams of member countries. First held in Uruguay in 1930, the month-long competition draws billions of television viewers worldwide, making its championship final the most watched single sporting event on Earth. Brazil holds the record with five titles, followed closely by Germany, Italy, Argentina, and France. Iconic moments from Pele, Diego Maradona, Zinedine Zidane, and Lionel Messi lifting the golden trophy are etched into sports history.",
  },
  {
    id: 'origami',
    title: 'Origami',
    aliases: ['paper folding'],
    category: 'Culture',
    text: 'Origami is the traditional Japanese art of paper folding, whose name comes from the words ori meaning folding and kami meaning paper. Using a single uncut square sheet without glue or scissors, artists transform flat paper into intricate cranes, frogs, flowers, and geometric stars. According to Japanese folklore, anyone who folds one thousand paper cranes is granted a special wish for health, peace, or good fortune. Beyond artistic craft, engineers now apply its mathematical folding patterns to pack satellite solar panels, car airbags, and tiny medical stents.',
  },

  // --- ANIMALS & PLACES ---
  {
    id: 'penguin',
    title: 'Penguin',
    aliases: ['penguins', 'manchot', 'pingouin'],
    category: 'Animal',
    text: 'A penguin is a flightless aquatic bird living almost exclusively in the Southern Hemisphere, from icy Antarctic coastlines to the warm Galapagos Islands. Adapted superbly for life underwater, its stiff wings act as powerful flippers while its black-and-white tuxedo plumage camouflages it from predators above and below. Emperor species endure freezing winter blizzards by huddling together in tight groups while males balance a single precious egg on top of their feet. On land they waddle upright or toboggan swiftly across snow on their bellies.',
  },
  {
    id: 'octopus',
    title: 'Octopus',
    aliases: ['octopuses', 'poulpe', 'pieuvre'],
    category: 'Animal',
    text: 'An octopus is a soft-bodied, eight-armed marine mollusc renowned as one of the most intelligent invertebrates in the ocean. Equipped with three hearts, blue copper-based blood, and hundreds of sensitive suction cups, it can squeeze its boneless body through openings barely wider than its hard beak. Specialised skin cells allow it to change colour and texture in milliseconds to vanish against coral reefs or startle predators with a cloud of dark ink. In aquariums, clever individuals have been filmed unscrewing glass jars, solving mazes, and escaping tanks.',
  },
  {
    id: 'blue-whale',
    title: 'Blue Whale',
    aliases: ['the blue whale', 'baleine bleue'],
    category: 'Animal',
    text: 'The blue whale is a marine mammal and the largest animal known to have ever existed on Earth, surpassing even the biggest prehistoric dinosaurs. Growing up to 30 metres long and weighing nearly 200 metric tonnes, its heart alone is roughly the size of a small automobile. Despite its colossal size, it feeds almost exclusively on tiny shrimp-like crustaceans called krill, lunging open-mouthed to filter thousands of kilograms every day through comb-like baleen plates. Its haunting low-frequency songs travel hundreds of kilometres through deep ocean currents.',
  },
  {
    id: 'japan',
    title: 'Japan',
    aliases: ['japon'],
    category: 'Country',
    text: "Japan is an island country in East Asia situated in the northwest Pacific Ocean, comprising four main islands (Honshu, Hokkaido, Kyushu, and Shikoku) and thousands of smaller islets. Known as the Land of the Rising Sun, it blends centuries-old traditions like samurai heritage, Zen temples, and spring cherry blossoms with bullet trains, robotics, and neon-lit skyscrapers. Its capital, Tokyo, is the most populous metropolitan area in the world, while snow-capped Mount Fuji stands as its sacred national symbol. Globally celebrated for anime, cuisine, and precision craftsmanship, it is one of the world's largest economies.",
  },
  {
    id: 'antarctica',
    title: 'Antarctica',
    aliases: ['antarctique'],
    category: 'Place',
    text: "Antarctica is Earth's southernmost and least populated continent, surrounding the geographic South Pole and covered almost entirely by a thick permanent ice sheet. Holding about seventy per cent of the planet's fresh water in frozen form, it is simultaneously the coldest, windiest, and driest desert on Earth. No country owns the continent; instead, an international treaty dedicates it peacefully to scientific research, wildlife conservation, and climate studies. Only rotating teams of scientists and support staff live year-round at isolated research stations alongside seals and seabirds.",
  },
  {
    id: 'venice',
    title: 'Venice',
    aliases: ['venise', 'venezia'],
    category: 'Place',
    text: "Venice is a historic city in northeastern Italy built across more than 100 small islands inside a shallow lagoon of the Adriatic Sea. Instead of paved roads and cars, the city relies on winding canals, including the famous Grand Canal, navigated by sleek black gondolas, water buses, and over 400 pedestrian bridges. Once a wealthy maritime republic connecting Europe with Asian spice trade, it dazzles visitors with St. Mark's Basilica, Renaissance palaces, and ornate Carnival masks. Rising sea levels and seasonal high tides called acqua alta have prompted massive flood barriers to protect its fragile foundations.",
  },
];

// ============================================================================
// I18N STRINGS (EN / FR)
// ============================================================================
const COPY = {
  en: {
    title: 'WikiRedact',
    subtitle: 'Guess the Redacted Wikipedia Race',
    round: 'Round',
    of: 'of',
    unredacted: 'Unredacted',
    hintBtn: 'Hint: Reveal 3 Words',
    hintUsed: 'Hints',
    skipBtn: 'Skip',
    liveFeed: 'Live Guesses',
    noGuessesYet: 'Type any word on your phone to start uncovering the article!',
    scoreboard: 'Scores',
    classifiedTitle: 'CLASSIFIED DOSSIER',
    guessWordBtn: 'GUESS WORD',
    solveTitleBtn: 'SOLVE TITLE!',
    modeWord: 'Word',
    modeSolve: 'Solve Title',
    solvedBanner: 'ARTICLE SOLVED!',
    solvedBy: 'Solved by',
    skippedBanner: 'ARTICLE REVEALED',
    skippedSub: 'Host revealed the article',
    nextArticle: 'Next Round',
    finalResults: 'Final Results',
    gameOver: 'Final Standings',
    wins: 'Wins!',
    playAgain: 'Play Again',
    returnLobby: 'Return to Lobby',
    awardedNote: 'Trophy points awarded: 1st +3, 2nd +2, 3rd +1',
    waitingHost: 'Watch The Big Screen!',
    hits: 'matches',
    hitSingular: 'match',
    alreadyGuessed: 'Already revealed!',
    stopWordMsg: 'Common word (already visible)',
    noMatches: '0 matches',
    wrongTitle: 'Not the title! Cooldown...',
    cooldownWait: 'Wait',
    youSolvedIt: 'YOU SOLVED IT! +200 PTS',
    roundOverPhone: 'Round complete! Look at The Big Screen.',
    yourRecent: 'Your guesses',
    hintRevealed: 'Host revealed 3 hint words!',
    wrongTitleFeed: 'tried title',
    pts: 'pts',
    winBonus: '+200 SOLVE BONUS',
    enterWordPrompt: 'Enter a single word to uncover it everywhere in the article (+10 pts each).',
    enterTitlePrompt: 'Think you know the Wikipedia article? Solve it first for +200 pts!',
    mute: 'Mute sound',
    unmute: 'Unmute sound',
    playerFallback: 'Player',
    wordInputLabel: 'Guess a word',
    titleInputLabel: 'Guess the secret title',
    allRevealedTip: 'All article words are already revealed',
    yourRank: 'Rank',
    yourScore: 'Score',
  },
  fr: {
    title: 'WikiRedact',
    subtitle: 'Course à l’article Wikipédia censuré',
    round: 'Manche',
    of: 'sur',
    unredacted: 'Dévoilé',
    hintBtn: 'Indice : Révéler 3 mots',
    hintUsed: 'Indices',
    skipBtn: 'Passer',
    liveFeed: 'Propositions en direct',
    noGuessesYet: 'Tapez un mot sur votre téléphone pour dévoiler l’article !',
    scoreboard: 'Scores',
    classifiedTitle: 'DOSSIER CLASSIFIÉ',
    guessWordBtn: 'PROPOSER',
    solveTitleBtn: 'TROUVER LE TITRE !',
    modeWord: 'Mot',
    modeSolve: 'Titre',
    solvedBanner: 'ARTICLE TROUVÉ !',
    solvedBy: 'Trouvé par',
    skippedBanner: 'ARTICLE RÉVÉLÉ',
    skippedSub: 'L’hôte a révélé l’article',
    nextArticle: 'Manche suivante',
    finalResults: 'Résultats finaux',
    gameOver: 'Classement final',
    wins: 'gagne !',
    playAgain: 'Rejouer',
    returnLobby: 'Retour au salon',
    awardedNote: 'Points trophée attribués : 1er +3, 2e +2, 3e +1',
    waitingHost: 'Regardez le grand écran !',
    hits: 'trouvés',
    hitSingular: 'trouvé',
    alreadyGuessed: 'Déjà révélé !',
    stopWordMsg: 'Mot courant (déjà visible)',
    noMatches: '0 trouvé',
    wrongTitle: 'Mauvais titre ! Pause...',
    cooldownWait: 'Attendez',
    youSolvedIt: 'VOUS AVEZ TROUVÉ ! +200 PTS',
    roundOverPhone: 'Manche terminée ! Regardez le grand écran.',
    yourRecent: 'Vos essais',
    hintRevealed: 'L’hôte a révélé 3 mots indices !',
    wrongTitleFeed: 'a tenté le titre',
    pts: 'pts',
    winBonus: '+200 BONUS TITRE',
    enterWordPrompt: 'Entrez un mot (en anglais) pour le révéler dans tout l’article (+10 pts / mot).',
    enterTitlePrompt: 'Vous connaissez l’article ? Trouvez le titre en premier pour +200 pts !',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    playerFallback: 'Joueur',
    wordInputLabel: 'Proposer un mot (EN)',
    titleInputLabel: 'Deviner le titre secret',
    allRevealedTip: 'Tous les mots de l’article sont déjà révélés',
    yourRank: 'Rang',
    yourScore: 'Score',
  },
};

// ============================================================================
// TEXT NORMALISATION, TOKENISATION & TROPHY HELPERS
// ============================================================================
function stripDiacritics(str) {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeWord(w) {
  return stripDiacritics(w)
    .toLowerCase()
    .replace(/['’]s$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeTitle(str) {
  return stripDiacritics(str)
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|le|la|les|l|rms)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UK_US_EXACT = {
  grey: 'gray',
  tyre: 'tire',
  tyres: 'tires',
  aluminium: 'aluminum',
  aeroplane: 'airplane',
  aeroplanes: 'airplanes',
  pyjama: 'pajama',
  pyjamas: 'pajamas',
  jewellery: 'jewelry',
  plough: 'plow',
  ploughs: 'plows',
  ploughed: 'plowed',
  ploughing: 'plowing',
  sulphur: 'sulfur',
  manoeuvre: 'maneuver',
  manoeuvres: 'maneuvers',
  manoeuvred: 'maneuvered',
  manoeuvring: 'maneuvering',
  draught: 'draft',
  draughts: 'drafts',
  cheque: 'check',
  cheques: 'checks',
  gaol: 'jail',
  kerb: 'curb',
  kerbs: 'curbs',
  mould: 'mold',
  moulds: 'molds',
  moulded: 'molded',
  artefact: 'artifact',
  artefacts: 'artifacts',
  encyclopaedia: 'encyclopedia',
  mediaeval: 'medieval',
  paediatric: 'pediatric',
  archaeology: 'archeology',
  archaeological: 'archeological',
  archaeologist: 'archeologist',
  archaeologists: 'archeologists',
  oestrogen: 'estrogen',
  oesophagus: 'esophagus',
  foetus: 'fetus',
  anaemia: 'anemia',
  anaesthesia: 'anesthesia',
  catalogue: 'catalog',
  catalogues: 'catalogs',
  dialogue: 'dialog',
  dialogues: 'dialogs',
  analogue: 'analog',
  epilogue: 'epilog',
  prologue: 'prolog',
  monologue: 'monolog',
  programme: 'program',
  programmes: 'programs',
  tonne: 'ton',
  tonnes: 'tons',
  whisky: 'whiskey',
  yoghurt: 'yogurt',
  doughnut: 'donut',
  doughnuts: 'donuts',
  woollen: 'woolen',
  axe: 'ax',
  ageing: 'aging',
  judgement: 'judgment',
  judgements: 'judgments',
  acknowledgement: 'acknowledgment',
  skilful: 'skillful',
  fulfil: 'fulfill',
  enrol: 'enroll',
  practise: 'practice',
  practised: 'practiced',
  practising: 'practicing',
  licence: 'license',
  licences: 'licenses',
  defence: 'defense',
  defences: 'defenses',
  offence: 'offense',
  offences: 'offenses',
  pretence: 'pretense',
  marvellous: 'marvelous',
  jeweller: 'jeweler',
  jewellers: 'jewelers',
  jr: 'junior',
};

const IRREGULAR_GROUPS = [
  ['build', 'builds', 'built', 'building'],
  ['make', 'makes', 'made', 'making'],
  ['write', 'writes', 'wrote', 'written', 'writing'],
  ['run', 'runs', 'ran', 'running'],
  ['begin', 'begins', 'began', 'begun', 'beginning'],
  ['become', 'becomes', 'became', 'becoming'],
  ['come', 'comes', 'came', 'coming'],
  ['go', 'goes', 'went', 'gone', 'going'],
  ['give', 'gives', 'gave', 'given', 'giving'],
  ['take', 'takes', 'took', 'taken', 'taking'],
  ['see', 'sees', 'saw', 'seen', 'seeing'],
  ['know', 'knows', 'knew', 'known', 'knowing'],
  ['think', 'thinks', 'thought', 'thinking'],
  ['find', 'finds', 'found', 'finding'],
  ['hold', 'holds', 'held', 'holding'],
  ['stand', 'stands', 'stood', 'standing'],
  ['grow', 'grows', 'grew', 'grown', 'growing'],
  ['draw', 'draws', 'drew', 'drawn', 'drawing'],
  ['fly', 'flies', 'flew', 'flown', 'flying'],
  ['swim', 'swims', 'swam', 'swum', 'swimming'],
  ['sing', 'sings', 'sang', 'sung', 'singing'],
  ['ring', 'rings', 'rang', 'rung', 'ringing'],
  ['drink', 'drinks', 'drank', 'drunk', 'drinking'],
  ['eat', 'eats', 'ate', 'eaten', 'eating'],
  ['fall', 'falls', 'fell', 'fallen', 'falling'],
  ['feel', 'feels', 'felt', 'feeling'],
  ['fight', 'fights', 'fought', 'fighting'],
  ['get', 'gets', 'got', 'gotten', 'getting'],
  ['hear', 'hears', 'heard', 'hearing'],
  ['keep', 'keeps', 'kept', 'keeping'],
  ['lead', 'leads', 'led', 'leading'],
  ['leave', 'leaves', 'left', 'leaving'],
  ['lose', 'loses', 'lost', 'losing'],
  ['meet', 'meets', 'met', 'meeting'],
  ['pay', 'pays', 'paid', 'paying'],
  ['ride', 'rides', 'rode', 'ridden', 'riding'],
  ['rise', 'rises', 'rose', 'risen', 'rising'],
  ['say', 'says', 'said', 'saying'],
  ['sell', 'sells', 'sold', 'selling'],
  ['send', 'sends', 'sent', 'sending'],
  ['shoot', 'shoots', 'shot', 'shooting'],
  ['show', 'shows', 'showed', 'shown', 'showing'],
  ['sit', 'sits', 'sat', 'sitting'],
  ['sleep', 'sleeps', 'slept', 'sleeping'],
  ['speak', 'speaks', 'spoke', 'spoken', 'speaking'],
  ['spend', 'spends', 'spent', 'spending'],
  ['steal', 'steals', 'stole', 'stolen', 'stealing'],
  ['strike', 'strikes', 'struck', 'striking'],
  ['teach', 'teaches', 'taught', 'teaching'],
  ['tell', 'tells', 'told', 'telling'],
  ['throw', 'throws', 'threw', 'thrown', 'throwing'],
  ['understand', 'understands', 'understood', 'understanding'],
  ['wear', 'wears', 'wore', 'worn', 'wearing'],
  ['win', 'wins', 'won', 'winning'],
  ['break', 'breaks', 'broke', 'broken', 'breaking'],
  ['bring', 'brings', 'brought', 'bringing'],
  ['buy', 'buys', 'bought', 'buying'],
  ['catch', 'catches', 'caught', 'catching'],
  ['choose', 'chooses', 'chose', 'chosen', 'choosing'],
  ['drive', 'drives', 'drove', 'driven', 'driving'],
  ['hide', 'hides', 'hid', 'hidden', 'hiding'],
  ['sink', 'sinks', 'sank', 'sunk', 'sinking'],
  ['bear', 'bears', 'bore', 'born', 'borne', 'bearing'],
  ['burn', 'burns', 'burned', 'burnt', 'burning'],
  ['learn', 'learns', 'learned', 'learnt', 'learning'],
  ['dream', 'dreams', 'dreamed', 'dreamt', 'dreaming'],
  ['spell', 'spells', 'spelled', 'spelt', 'spelling'],
  ['die', 'dies', 'died', 'dying'],
  ['lie', 'lies', 'lied', 'lying'],
  ['tie', 'ties', 'tied', 'tying'],
  ['child', 'children'],
  ['man', 'men'],
  ['woman', 'women'],
  ['person', 'persons', 'people', 'peoples'],
  ['foot', 'feet'],
  ['tooth', 'teeth'],
  ['goose', 'geese'],
  ['mouse', 'mice'],
  ['leaf', 'leaves'],
  ['life', 'lives'],
  ['knife', 'knives'],
  ['wife', 'wives'],
  ['wolf', 'wolves'],
  ['half', 'halves'],
  ['shelf', 'shelves'],
  ['thief', 'thieves'],
  ['loaf', 'loaves'],
  ['phenomenon', 'phenomena'],
  ['criterion', 'criteria'],
  ['datum', 'data'],
  ['medium', 'media'],
  ['cactus', 'cacti', 'cactuses'],
  ['fungus', 'fungi', 'funguses'],
  ['octopus', 'octopi', 'octopuses'],
  ['nucleus', 'nuclei'],
  ['radius', 'radii'],
];

const IRREGULAR_ROOT = new Map();
IRREGULAR_GROUPS.forEach((group) => {
  const root = group[0];
  group.forEach((form) => IRREGULAR_ROOT.set(form, root));
});

const UK_RE_PREFIXES = [
  'centr', 'metr', 'theatr', 'fibr', 'litr', 'lustr', 'meagr',
  'ochr', 'sabr', 'sceptr', 'sombr', 'spectr', 'calibr',
];

function canonicalizeSpelling(word) {
  if (!word) return '';
  let w = UK_US_EXACT[word] || word;
  // UK -re -> US -er (centre/center, kilometre/kilometer, amphitheatre/amphitheater, etc.)
  for (const pref of UK_RE_PREFIXES) {
    if (w.endsWith(`${pref}e`)) {
      w = `${w.slice(0, -2)}er`;
      break;
    }
    if (w.endsWith(`${pref}es`)) {
      w = `${w.slice(0, -3)}ers`;
      break;
    }
    if (w.endsWith(`${pref}ed`)) {
      w = `${w.slice(0, -3)}ered`;
      break;
    }
    if (w.endsWith(`${pref}ing`)) {
      w = `${w.slice(0, -4)}ering`;
      break;
    }
  }
  // UK -our -> US -or (colour/color, favourite/favorite, harbour/harbor, etc.)
  if (w.length >= 5 && !/^(four|hour|pour|sour|tour|your|scour|devour|flour)/.test(w)) {
    w = w.replace(/our(s|ed|ing|ite|ites|ful|less|able)?$/, 'or$1');
  }
  // UK -ise/-isation -> US -ize/-ization
  if (w.length >= 6) {
    w = w
      .replace(/isation(s)?$/, 'ization$1')
      .replace(/is(e|es|ed|ing|er|ers)$/, 'iz$1');
  }
  // UK -yse -> US -yze (analyse/analyze, paralyse/paralyze)
  if (w.length >= 6) {
    w = w.replace(/ys(e|es|ed|ing)$/, 'yz$1');
  }
  // UK doubled -ll- before -ed/-ing/-er (travelled/traveled, cancelled/canceled, modelled/modeled)
  if (w.length >= 7) {
    w = w.replace(/([aeiou])ll(ed|ing|er|ers)$/, '$1l$2');
  }
  return UK_US_EXACT[w] || w;
}

function getWordStems(rawNorm) {
  const w = canonicalizeSpelling(rawNorm);
  const stems = new Set([w]);
  const irr = IRREGULAR_ROOT.get(w);
  if (irr) stems.add(irr);

  if (w.length >= 4) {
    // Plurals / 3rd-person singular
    if (w.endsWith('ies') && w.length >= 5) {
      stems.add(`${w.slice(0, -3)}y`);
    } else if (w.endsWith('es') && w.length >= 4) {
      stems.add(w.slice(0, -2));
      stems.add(w.slice(0, -1));
    } else if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) {
      stems.add(w.slice(0, -1));
    }

    // Past tense (-ied, -ed)
    if (w.endsWith('ied') && w.length >= 5) {
      stems.add(`${w.slice(0, -3)}y`);
    } else if (w.endsWith('ed') && w.length >= 5) {
      const base = w.slice(0, -2);
      stems.add(base);
      stems.add(`${base}e`);
      // Doubled final consonant (stopped -> stop, planned -> plan)
      if (base.length >= 3 && base[base.length - 1] === base[base.length - 2]) {
        stems.add(base.slice(0, -1));
      }
    }

    // Present participle (-ing)
    if (w.endsWith('ing') && w.length >= 6) {
      const base = w.slice(0, -3);
      stems.add(base);
      stems.add(`${base}e`);
      if (base.length >= 3 && base[base.length - 1] === base[base.length - 2]) {
        stems.add(base.slice(0, -1));
      }
    }
  }

  // Also map any derived stem through irregular roots (e.g. if a pluralized/spelled variant maps)
  for (const st of [...stems]) {
    const r = IRREGULAR_ROOT.get(st);
    if (r) stems.add(r);
  }
  return stems;
}

function wordsMatch(tokenNorm, guessNorm) {
  if (!tokenNorm || !guessNorm) return false;
  if (tokenNorm === guessNorm) return true;
  const a = getWordStems(tokenNorm);
  const b = getWordStems(guessNorm);
  for (const s of a) {
    if (b.has(s)) return true;
  }
  return false;
}

function isTitleMatch(guess, article) {
  const cleanGuess = normalizeTitle(guess);
  if (!cleanGuess || cleanGuess.length < 2) return false;
  const targets = [article.title, ...(article.aliases || [])].map(normalizeTitle).filter(Boolean);
  for (const target of targets) {
    if (cleanGuess === target) return true;
    // Allow 1-character typo (Levenshtein distance <= 1) for titles >= 6 chars
    if (target.length >= 6 && Math.abs(cleanGuess.length - target.length) <= 1) {
      if (levenshtein(cleanGuess, target) <= 1) return true;
    }
  }
  return false;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function tokenizeText(text) {
  // Keeps possessives like "Rubik's" or "Earth's" as a single word token
  const parts =
    text.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]+(?:['’]s\b)?|[^A-Za-zÀ-ÖØ-öø-ÿ0-9]+/g) || [];
  return parts.map((part, idx) => {
    const isWord = /[A-Za-zÀ-ÖØ-öø-ÿ0-9]/.test(part);
    if (!isWord) {
      return { id: idx, type: 'sep', text: part };
    }
    const norm = normalizeWord(part);
    const isStop = STOP_WORDS.has(norm);
    return {
      id: idx,
      type: 'word',
      text: part,
      norm,
      len: part.length,
      stop: isStop,
      revealed: isStop,
      by: null,
      color: null,
      ts: 0,
      hint: false,
    };
  });
}

function computeTrophyAwards(rankedList) {
  const podiumAwards = [3, 2, 1];
  const result = new Map();
  let currentRank = 0;
  for (let i = 0; i < rankedList.length; i++) {
    const p = rankedList[i];
    if (i > 0 && (p.score || 0) < (rankedList[i - 1].score || 0)) {
      currentRank = i;
    }
    if ((p.score || 0) <= 0) {
      result.set(p.id, { rank: currentRank + 1, trophyPts: 0, win: false });
    } else {
      const pts = podiumAwards[currentRank] || 0;
      result.set(p.id, {
        rank: currentRank + 1,
        trophyPts: pts,
        win: currentRank === 0 && pts > 0,
      });
    }
  }
  return result;
}

function toPublicTokens(tokens, revealAll = false) {
  return tokens.map((tok) => {
    if (tok.type === 'sep') {
      return { t: 's', v: tok.text };
    }
    if (revealAll || tok.revealed) {
      return {
        t: 'w',
        v: tok.text,
        l: tok.len,
        r: true,
        st: tok.stop ? 1 : 0,
        c: tok.color || '',
        ts: tok.ts || 0,
        h: tok.hint ? 1 : 0,
      };
    }
    return {
      t: 'w',
      l: tok.len,
      r: false,
    };
  });
}

// ============================================================================
// LIVE MULTI-PARAGRAPH WIKIPEDIA EXTRACT FETCHER (with curated fallback)
// ============================================================================
function cleanWikiExtract(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let text = raw
    // Remove IPA / pronunciation / language parentheticals that contain non-ASCII phonetic symbols or semicolons
    .replace(/\s*\([^)]*(?:\/[^/]+\/|\[[^\]]+\]|listen|ⓘ|pronounced)[^)]*\)/gi, '')
    .replace(/\s*\(\s*[;,]\s*/g, ' (')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ');

  const paras = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 30 && !p.startsWith('='));

  if (paras.length === 0) return '';

  const picked = [];
  let wordCount = 0;
  for (const p of paras) {
    const words = p.split(/\s+/);
    if (picked.length >= 1 && wordCount >= 180 && wordCount + words.length > 270) {
      break;
    }
    if (wordCount + words.length > 290 && picked.length === 0) {
      // Single very long paragraph: trim cleanly at sentence boundary around ~240 words
      const sentences = p.match(/[^.!?]+[.!?]+/g) || [p];
      let chunk = '';
      let wc = 0;
      for (const s of sentences) {
        const sw = s.trim().split(/\s+/).length;
        if (wc > 0 && wc + sw > 250) break;
        chunk += (chunk ? ' ' : '') + s.trim();
        wc += sw;
      }
      if (chunk) {
        picked.push(chunk);
        wordCount += wc;
      }
      break;
    }
    picked.push(p);
    wordCount += words.length;
    if (wordCount >= 220) break;
  }

  return picked.join('\n\n');
}

async function fetchLongerWikiText(article) {
  if (!article?.title || typeof fetch === 'undefined') return article?.text || '';
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(
      article.title
    )}`;
    const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    if (timer) clearTimeout(timer);
    if (!res.ok) return article.text;
    const data = await res.json();
    const pages = data?.query?.pages || {};
    const page = Object.values(pages)[0];
    const cleaned = cleanWikiExtract(page?.extract || '');
    const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;
    if (wordCount >= 110) {
      return cleaned;
    }
  } catch {
    // Fall back silently to curated text
  }
  return article.text;
}

// ============================================================================
// ANTI-REPEAT ARTICLE PICKER (localStorage)
// ============================================================================
const SEEN_KEY = 'wikiredact_seen_ids_v1';

function pickArticleDeck(count) {
  let seen = [];
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (raw) seen = JSON.parse(raw);
    if (!Array.isArray(seen)) seen = [];
  } catch {
    seen = [];
  }

  let pool = ARTICLES.filter((a) => !seen.includes(a.id));
  if (pool.length < count) {
    // Reset seen history cleanly while avoiding immediate last 5 if possible
    const recent = seen.slice(-5);
    pool = ARTICLES.filter((a) => !recent.includes(a.id));
    seen = [];
  }

  // Fisher-Yates shuffle
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const chosen = shuffled.slice(0, count);
  try {
    const nextSeen = [...new Set([...seen, ...chosen.map((a) => a.id)])];
    localStorage.setItem(SEEN_KEY, JSON.stringify(nextSeen));
  } catch {
    // ignore storage quota issues
  }
  return chosen;
}

// ============================================================================
// WEB AUDIO SFX SYNTHESIZER
// ============================================================================
let sharedAudioCtx = null;
function getAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playSfx(type, count = 1, muted = false) {
  if (muted) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq, start, dur, wave = 'sine', gainVal = 0.14) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  };

  if (type === 'unlock') {
    const base = 523.25; // C5
    const steps = Math.min(count, 4);
    const ratios = [1, 1.25, 1.5, 2];
    for (let i = 0; i < steps; i++) {
      tone(base * ratios[i], now + i * 0.045, 0.16, 'triangle', 0.13);
    }
  } else if (type === 'miss') {
    tone(190, now, 0.1, 'sine', 0.08);
  } else if (type === 'wrong') {
    tone(155, now, 0.18, 'sawtooth', 0.11);
    tone(130, now + 0.14, 0.24, 'sawtooth', 0.11);
  } else if (type === 'hint') {
    tone(659.25, now, 0.15, 'sine', 0.1);
    tone(783.99, now + 0.08, 0.18, 'sine', 0.1);
    tone(987.77, now + 0.16, 0.26, 'sine', 0.11);
  } else if (type === 'solve') {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      tone(f, now + i * 0.075, 0.34, 'triangle', 0.15);
    });
  } else if (type === 'gameover') {
    const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      tone(f, now + i * 0.09, 0.55, 'triangle', 0.13);
    });
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function WikiRedact({
  role = 'host',
  roomCode = '',
  players = [],
  me = null,
  settings = {},
  lang = 'en',
  onAwardPoints,
  onReturnToLobby,
  renderReactions,
}) {
  const safeLang = lang === 'fr' ? 'fr' : 'en';
  const t = COPY[safeLang];
  const cleanRoom = (roomCode || '').toUpperCase().trim();
  const totalRounds = Number(settings?.rounds) === 8 ? 8 : 5;

  // Shared RTDB state (consumed by both host UI and player UI)
  const [gameState, setGameState] = useState(null);
  const [muted, setMuted] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Phone-only local UI state
  const [inputMode, setInputMode] = useState('word'); // 'word' | 'solve'
  const [draft, setDraft] = useState('');
  const [solveCooldownUntil, setSolveCooldownUntil] = useState(0);
  const [localHistory, setLocalHistory] = useState([]);
  const [sending, setSending] = useState(false);
  const [feedbackLocalTs, setFeedbackLocalTs] = useState(0);

  // Host authoritative refs
  const deckRef = useRef([]);
  const roundIndexRef = useRef(0);
  const titleTokensRef = useRef([]);
  const bodyTokensRef = useRef([]);
  const scoresRef = useRef({});
  const guessedWordsRef = useRef(new Set());
  const feedRef = useRef([]);
  const feedbackRef = useRef({});
  const hintsUsedRef = useRef(0);
  const phaseRef = useRef('PLAYING');
  const roundWinnerRef = useRef(null);
  const processedInboxRef = useRef(new Set());
  const awardedRef = useRef(false);
  const lastFeedbackIdRef = useRef(null);
  const lastPhaseRef = useRef(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const playersRef = useRef(players);
  playersRef.current = players;

  const inputRef = useRef(null);

  // Ticker for smooth highlight fades & phone cooldown countdown
  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  // Build sorted leaderboard helper
  const buildLeaderboard = useCallback((scoresMap, currentPlayers) => {
    const byId = new Map();
    (currentPlayers || []).forEach((p) => {
      if (p?.id) {
        byId.set(p.id, {
          id: p.id,
          name: p.name || t.playerFallback,
          color: p.color || '#e59f3c',
          score: scoresMap[p.id]?.score || 0,
          solves: scoresMap[p.id]?.solves || 0,
          words: scoresMap[p.id]?.words || 0,
        });
      }
    });
    Object.entries(scoresMap || {}).forEach(([pid, data]) => {
      if (!byId.has(pid)) {
        byId.set(pid, {
          id: pid,
          name: data.name || t.playerFallback,
          color: data.color || '#e59f3c',
          score: data.score || 0,
          solves: data.solves || 0,
          words: data.words || 0,
        });
      }
    });
    return Array.from(byId.values()).sort(
      (a, b) => b.score - a.score || b.solves - a.solves || b.words - a.words
    );
  }, [t.playerFallback]);

  // Host: publish public snapshot to Firebase RTDB
  const publishState = useCallback(() => {
    if (role !== 'host' || !cleanRoom) return;
    const article = deckRef.current[roundIndexRef.current];
    if (!article) return;

    const isReveal = phaseRef.current === 'ROUND_REVEAL' || phaseRef.current === 'GAME_OVER';
    const contentTokens = bodyTokensRef.current.filter((tok) => tok.type === 'word' && !tok.stop);
    const revealedContent = contentTokens.filter((tok) => tok.revealed).length;
    const pct = contentTokens.length
      ? Math.round((revealedContent / contentTokens.length) * 100)
      : 100;

    const snapshot = {
      phase: phaseRef.current,
      round: roundIndexRef.current + 1,
      totalRounds: deckRef.current.length,
      pct,
      hintsUsed: hintsUsedRef.current,
      titleTokens: toPublicTokens(titleTokensRef.current, isReveal),
      bodyTokens: toPublicTokens(bodyTokensRef.current, isReveal),
      revealedTitle: isReveal ? article.title : '',
      revealedCategory: isReveal ? article.category : '',
      roundWinner: roundWinnerRef.current,
      feed: feedRef.current.slice(0, 14),
      scores: scoresRef.current,
      leaderboard: buildLeaderboard(scoresRef.current, playersRef.current),
      feedback: feedbackRef.current,
      updatedAt: Date.now(),
    };

    set(ref(db, `lobbies/${cleanRoom}/gameState_wikiredact`), sanitizeForRtdb(snapshot)).catch(() => {});
  }, [role, cleanRoom, buildLeaderboard]);

  // Host: start a specific round index
  const startRound = useCallback(
    async (idx) => {
      const article = deckRef.current[idx];
      if (!article) return;
      phaseRef.current = 'STARTING';
      roundIndexRef.current = idx;
      const fullText = await fetchLongerWikiText(article);
      if (roundIndexRef.current !== idx) return;
      titleTokensRef.current = tokenizeText(article.title);
      bodyTokensRef.current = tokenizeText(fullText || article.text);
      guessedWordsRef.current = new Set();
      feedRef.current = [];
      feedbackRef.current = {};
      hintsUsedRef.current = 0;
      roundWinnerRef.current = null;
      processedInboxRef.current = new Set();

      if (cleanRoom) {
        const inboxRef = ref(db, `lobbies/${cleanRoom}/gameInbox_wikiredact`);
        await remove(inboxRef).catch(() => {});
      }
      phaseRef.current = 'PLAYING';
      publishState();
    },
    [cleanRoom, publishState]
  );

  // Host: initialise a fresh match
  const initMatch = useCallback(() => {
    const deck = pickArticleDeck(totalRounds);
    deckRef.current = deck;
    awardedRef.current = false;

    const initialScores = {};
    (playersRef.current || []).forEach((p) => {
      if (p?.id) {
        initialScores[p.id] = {
          name: p.name || t.playerFallback,
          color: p.color || '#e59f3c',
          score: 0,
          solves: 0,
          words: 0,
        };
      }
    });
    scoresRef.current = initialScores;
    startRound(0);
  }, [totalRounds, startRound, t.playerFallback]);

  // Host: mount initialization
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    initMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, cleanRoom]);

  // Subscribe to shared game state (both Host and Player)
  useEffect(() => {
    if (!cleanRoom) return;
    const stateRef = ref(db, `lobbies/${cleanRoom}/gameState_wikiredact`);
    const unsub = onValue(stateRef, (snap) => {
      const val = snap.val();
      if (val) setGameState(val);
    });
    return () => unsub();
  }, [cleanRoom]);

  // Player: react to phase transitions & personal feedback SFX
  useEffect(() => {
    if (!gameState) return;
    if (lastPhaseRef.current !== gameState.phase) {
      if (gameState.phase === 'PLAYING' && lastPhaseRef.current !== 'PLAYING') {
        setLocalHistory([]);
        setDraft('');
        setInputMode('word');
        setSolveCooldownUntil(0);
        setFeedbackLocalTs(0);
      }
      lastPhaseRef.current = gameState.phase;
    }

    if (role === 'player' && me?.id && gameState.feedback?.[me.id]) {
      const fb = gameState.feedback[me.id];
      if (fb.id && fb.id !== lastFeedbackIdRef.current) {
        lastFeedbackIdRef.current = fb.id;
        setFeedbackLocalTs(Date.now());
        if (fb.status === 'hit') {
          playSfx('unlock', fb.count || 1, mutedRef.current);
        } else if (fb.status === 'solved') {
          playSfx('solve', 1, mutedRef.current);
        } else if (fb.status === 'wrong_title') {
          playSfx('wrong', 1, mutedRef.current);
          setSolveCooldownUntil(Date.now() + 2600);
        } else if (fb.status === 'miss') {
          playSfx('miss', 1, mutedRef.current);
        }
        if (fb.word) {
          setLocalHistory((prev) => [
            { id: fb.id, word: fb.word, status: fb.status, pts: fb.pts || 0, count: fb.count || 0 },
            ...prev.slice(0, 11),
          ]);
        }
      }
    }
  }, [gameState, role, me?.id]);

  // Host: process incoming player actions from gameInbox_wikiredact
  useEffect(() => {
    if (role !== 'host' || !cleanRoom) return;
    const inboxRef = ref(db, `lobbies/${cleanRoom}/gameInbox_wikiredact`);

    const unsub = onChildAdded(inboxRef, (snap) => {
      const key = snap.key;
      const action = snap.val();
      if (!key || !action || processedInboxRef.current.has(key)) return;
      processedInboxRef.current.add(key);

      // Remove processed action to keep inbox tiny
      remove(ref(db, `lobbies/${cleanRoom}/gameInbox_wikiredact/${key}`)).catch(() => {});

      if (phaseRef.current !== 'PLAYING') return;
      if (action.round && action.round !== roundIndexRef.current + 1) return;

      const article = deckRef.current[roundIndexRef.current];
      if (!article) return;

      const pid = action.playerId || 'anon';
      const pName = action.playerName || t.playerFallback;
      const pColor = action.playerColor || '#e59f3c';
      const now = Date.now();

      if (!scoresRef.current[pid]) {
        scoresRef.current[pid] = {
          name: pName,
          color: pColor,
          score: 0,
          solves: 0,
          words: 0,
        };
      } else {
        scoresRef.current[pid].name = pName;
        scoresRef.current[pid].color = pColor;
      }

      if (action.type === 'WORD') {
        const rawWord = String(action.word || '').trim().split(/\s+/)[0] || '';
        const norm = normalizeWord(rawWord);
        if (!norm) return;

        if (STOP_WORDS.has(norm)) {
          feedbackRef.current[pid] = {
            id: key,
            status: 'stop',
            word: rawWord,
            pts: 0,
            ts: now,
          };
          publishState();
          return;
        }

        if (guessedWordsRef.current.has(norm)) {
          feedbackRef.current[pid] = {
            id: key,
            status: 'already',
            word: rawWord,
            pts: 0,
            ts: now,
          };
          publishState();
          return;
        }

        // Check matches in both title and body
        let newlyRevealed = 0;
        let alreadyMatchedCount = 0;

        const checkAndReveal = (tokens) => {
          tokens.forEach((tok) => {
            if (tok.type === 'word' && !tok.stop && wordsMatch(tok.norm, norm)) {
              if (!tok.revealed) {
                tok.revealed = true;
                tok.by = pid;
                tok.color = pColor;
                tok.ts = now;
                tok.hint = false;
                newlyRevealed += 1;
              } else {
                alreadyMatchedCount += 1;
              }
            }
          });
        };

        checkAndReveal(titleTokensRef.current);
        checkAndReveal(bodyTokensRef.current);

        if (newlyRevealed > 0) {
          guessedWordsRef.current.add(norm);
          const pts = newlyRevealed * 10;
          scoresRef.current[pid].score += pts;
          scoresRef.current[pid].words += newlyRevealed;

          // Check if the entire title is now unredacted (ignoring stop words & Jr./Sr. suffixes)
          const titleWordTokens = titleTokensRef.current.filter((tok) => tok.type === 'word');
          const requiredTitleTokens = titleWordTokens.filter(
            (tok) => !tok.stop && tok.norm !== 'jr' && tok.norm !== 'sr'
          );
          const allTitleRevealed =
            (requiredTitleTokens.length > 0 &&
              requiredTitleTokens.every((tok) => tok.revealed)) ||
            titleWordTokens.every((tok) => tok.revealed);

          if (allTitleRevealed) {
            scoresRef.current[pid].score += 200;
            scoresRef.current[pid].solves += 1;
            phaseRef.current = 'ROUND_REVEAL';
            roundWinnerRef.current = {
              id: pid,
              name: pName,
              color: pColor,
              bonus: 200,
              wordBonus: pts,
              viaWord: rawWord,
            };
            feedRef.current = [
              {
                id: key,
                type: 'solve',
                playerName: pName,
                playerColor: pColor,
                text: article.title,
                pts: 200 + pts,
                ts: now,
              },
              ...feedRef.current.slice(0, 15),
            ];
            feedbackRef.current[pid] = {
              id: key,
              status: 'solved',
              word: article.title,
              pts: 200 + pts,
              ts: now,
            };
            playSfx('solve', 1, mutedRef.current);
            publishState();
            return;
          }

          feedRef.current = [
            {
              id: key,
              type: 'hit',
              playerName: pName,
              playerColor: pColor,
              word: rawWord,
              count: newlyRevealed,
              pts,
              ts: now,
            },
            ...feedRef.current.slice(0, 15),
          ];
          feedbackRef.current[pid] = {
            id: key,
            status: 'hit',
            word: rawWord,
            count: newlyRevealed,
            pts,
            ts: now,
          };
          playSfx('unlock', newlyRevealed, mutedRef.current);
          publishState();
        } else if (alreadyMatchedCount > 0) {
          guessedWordsRef.current.add(norm);
          feedbackRef.current[pid] = {
            id: key,
            status: 'already',
            word: rawWord,
            pts: 0,
            ts: now,
          };
          publishState();
        } else {
          guessedWordsRef.current.add(norm);
          feedRef.current = [
            {
              id: key,
              type: 'miss',
              playerName: pName,
              playerColor: pColor,
              word: rawWord,
              count: 0,
              pts: 0,
              ts: now,
            },
            ...feedRef.current.slice(0, 15),
          ];
          feedbackRef.current[pid] = {
            id: key,
            status: 'miss',
            word: rawWord,
            count: 0,
            pts: 0,
            ts: now,
          };
          playSfx('miss', 1, mutedRef.current);
          publishState();
        }
      } else if (action.type === 'SOLVE') {
        const rawGuess = String(action.guess || '').trim();
        if (!rawGuess) return;

        if (isTitleMatch(rawGuess, article)) {
          scoresRef.current[pid].score += 200;
          scoresRef.current[pid].solves += 1;
          phaseRef.current = 'ROUND_REVEAL';
          roundWinnerRef.current = {
            id: pid,
            name: pName,
            color: pColor,
            bonus: 200,
          };
          feedRef.current = [
            {
              id: key,
              type: 'solve',
              playerName: pName,
              playerColor: pColor,
              text: article.title,
              pts: 200,
              ts: now,
            },
            ...feedRef.current.slice(0, 15),
          ];
          feedbackRef.current[pid] = {
            id: key,
            status: 'solved',
            word: article.title,
            pts: 200,
            ts: now,
          };
          playSfx('solve', 1, mutedRef.current);
          publishState();
        } else {
          feedRef.current = [
            {
              id: key,
              type: 'wrong_title',
              playerName: pName,
              playerColor: pColor,
              word: rawGuess,
              ts: now,
            },
            ...feedRef.current.slice(0, 15),
          ];
          feedbackRef.current[pid] = {
            id: key,
            status: 'wrong_title',
            word: rawGuess,
            pts: 0,
            ts: now,
          };
          playSfx('wrong', 1, mutedRef.current);
          publishState();
        }
      }
    });

    return () => unsub();
  }, [role, cleanRoom, publishState]);

  // Host: Hint button - Reveal 3 unrevealed content words in the body (NEVER any word from the article title/aliases)
  const handleHostHint = useCallback(() => {
    if (role !== 'host' || phaseRef.current !== 'PLAYING') return;
    const article = deckRef.current[roundIndexRef.current];
    const forbiddenTitleNorms = new Set();
    const collectForbidden = (str) => {
      tokenizeText(str || '').forEach((tok) => {
        if (tok.type === 'word' && !tok.stop && tok.norm) {
          forbiddenTitleNorms.add(tok.norm);
        }
      });
    };
    if (article) {
      collectForbidden(article.title);
      (article.aliases || []).forEach(collectForbidden);
    }
    const isTitleWord = (norm) => {
      for (const tw of forbiddenTitleNorms) {
        if (wordsMatch(norm, tw)) return true;
        if (tw.length >= 4 && (norm.includes(tw) || tw.includes(norm))) return true;
      }
      return false;
    };

    const unrevealed = bodyTokensRef.current.filter(
      (tok) => tok.type === 'word' && !tok.stop && !tok.revealed && !isTitleWord(tok.norm)
    );
    if (!unrevealed.length) return;

    // Pick up to 3 distinct normalised words (preferring helpful length >= 4)
    const uniqueNorms = Array.from(new Set(unrevealed.map((tok) => tok.norm)));
    const rich = uniqueNorms.filter((w) => w.length >= 4);
    const source = rich.length >= 3 ? rich : uniqueNorms;

    const chosen = [];
    const pool = [...source];
    while (chosen.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      chosen.push(pool.splice(idx, 1)[0]);
    }

    const now = Date.now();
    const revealedSampleWords = [];
    chosen.forEach((norm) => {
      guessedWordsRef.current.add(norm);
      let sample = '';
      bodyTokensRef.current.forEach((tok) => {
        if (tok.type === 'word' && !tok.revealed && wordsMatch(tok.norm, norm)) {
          tok.revealed = true;
          tok.hint = true;
          tok.color = '#e59f3c';
          tok.ts = now;
          if (!sample) sample = tok.text;
        }
      });
      if (sample) revealedSampleWords.push(sample);
    });

    hintsUsedRef.current += 1;
    feedRef.current = [
      {
        id: `hint_${now}`,
        type: 'hint',
        words: revealedSampleWords,
        ts: now,
      },
      ...feedRef.current.slice(0, 15),
    ];
    playSfx('hint', 1, mutedRef.current);
    publishState();
  }, [role, publishState]);

  // Host: Skip article -> reveal
  const handleHostSkip = useCallback(() => {
    if (role !== 'host' || phaseRef.current !== 'PLAYING') return;
    phaseRef.current = 'ROUND_REVEAL';
    roundWinnerRef.current = null;
    playSfx('hint', 1, mutedRef.current);
    publishState();
  }, [role, publishState]);

  // Host: Advance to next round or GAME_OVER
  const handleNextRound = useCallback(() => {
    if (role !== 'host') return;
    const nextIdx = roundIndexRef.current + 1;
    if (nextIdx < deckRef.current.length) {
      startRound(nextIdx);
    } else {
      phaseRef.current = 'GAME_OVER';
      playSfx('gameover', 1, mutedRef.current);
      publishState();

      // Award trophy points once to podium finishers with score > 0 (ties share spots)
      if (!awardedRef.current && typeof onAwardPoints === 'function') {
        awardedRef.current = true;
        const ranked = buildLeaderboard(scoresRef.current, playersRef.current);
        const awardMap = computeTrophyAwards(ranked);
        const entries = ranked
          .map((p) => {
            const info = awardMap.get(p.id);
            if (!info || info.trophyPts <= 0) return null;
            return {
              name: p.name,
              color: p.color,
              points: info.trophyPts,
              win: info.win,
            };
          })
          .filter(Boolean);
        if (entries.length) {
          onAwardPoints(entries);
        }
      }
    }
  }, [role, startRound, publishState, onAwardPoints, buildLeaderboard]);

  // Player: submit word or title solve
  const handlePlayerSubmit = async (e) => {
    if (e) e.preventDefault();
    if (role !== 'player' || !cleanRoom || !me?.id) return;
    if (gameState?.phase !== 'PLAYING') return;

    const trimmed = draft.trim();
    if (!trimmed || sending) return;

    if (inputMode === 'solve' && nowTick < solveCooldownUntil) return;

    setSending(true);
    try {
      const inboxRef = ref(db, `lobbies/${cleanRoom}/gameInbox_wikiredact`);
      if (inputMode === 'solve') {
        await push(
          inboxRef,
          sanitizeForRtdb({
            type: 'SOLVE',
            round: gameState.round || 1,
            playerId: me.id,
            playerName: me.name || t.playerFallback,
            playerColor: me.color || '#e59f3c',
            guess: trimmed,
            ts: Date.now(),
          })
        );
      } else {
        const singleWord = trimmed.split(/\s+/)[0];
        await push(
          inboxRef,
          sanitizeForRtdb({
            type: 'WORD',
            round: gameState.round || 1,
            playerId: me.id,
            playerName: me.name || t.playerFallback,
            playerColor: me.color || '#e59f3c',
            word: singleWord,
            ts: Date.now(),
          })
        );
      }
      setDraft('');
      setTimeout(() => inputRef.current?.focus(), 20);
    } catch {
      // ignore transient network errors
    } finally {
      setSending(false);
    }
  };

  // Render tokenized text with crisp proportional black redaction bars
  const renderTokens = (tokens = [], isTitle = false) => {
    return tokens.map((tok, i) => {
      if (tok.t === 's') {
        if (!isTitle && typeof tok.v === 'string' && tok.v.includes('\n')) {
          return <span key={i} className="wr-para-break" />;
        }
        return <React.Fragment key={i}>{tok.v}</React.Fragment>;
      }
      if (!tok.r) {
        const barWidthCh = Math.max(2, Math.min(tok.l || 4, 18));
        return (
          <span
            key={i}
            className={`wr-redact ${isTitle ? 'wr-redact-title' : ''}`}
            style={{ width: `${barWidthCh * 0.68}em` }}
            aria-label={`${tok.l} letters`}
          >
            {'█'.repeat(Math.max(2, Math.min(tok.l || 4, 16)))}
          </span>
        );
      }

      const isFresh = tok.ts && nowTick - tok.ts < 3600;
      const isHint = tok.h === 1;
      const isStop = tok.st === 1;

      if (isStop) {
        return (
          <span key={i} className="wr-word-stop">
            {tok.v}
          </span>
        );
      }

      return (
        <span
          key={i}
          className={`wr-word-revealed ${isFresh ? 'wr-word-fresh' : ''} ${isHint ? 'wr-word-hint' : ''}`}
          style={
            isFresh && tok.c
              ? {
                  backgroundColor: `${tok.c}33`,
                  borderBottomColor: tok.c,
                  boxShadow: `0 0 0 2px ${tok.c}55`,
                }
              : tok.c
              ? { borderBottomColor: `${tok.c}99` }
              : undefined
          }
        >
          {tok.v}
        </span>
      );
    });
  };

  const leaderboard = useMemo(() => {
    if (gameState?.leaderboard) return gameState.leaderboard;
    return buildLeaderboard(gameState?.scores || {}, players);
  }, [gameState, players, buildLeaderboard]);

  const myScoreObj = useMemo(() => {
    if (!me?.id) return { score: 0, solves: 0, words: 0 };
    return (
      leaderboard.find((p) => p.id === me.id) || {
        score: 0,
        solves: 0,
        words: 0,
      }
    );
  }, [leaderboard, me?.id]);

  const myFeedback = me?.id ? gameState?.feedback?.[me.id] : null;
  const cooldownLeft = Math.max(0, Math.ceil((solveCooldownUntil - nowTick) / 1000));

  // ==========================================================================
  // RENDER: GAME OVER (Host & Player)
  // ==========================================================================
  if (gameState?.phase === 'GAME_OVER') {
    const podium = leaderboard.slice(0, 3);
    const trophyPts = [3, 2, 1];
    return (
      <div className="wr-root">
        <style>{STYLES}</style>
        <div className="wr-gameover">
          <div className="wr-gameover-badge">
            <Trophy size={18} /> {t.title} · {t.gameOver}
          </div>
          <h1 className="wr-gameover-title">
            {podium[0] ? `${podium[0].name} ${t.wins}` : t.gameOver}
          </h1>
          <p className="wr-gameover-sub">{t.awardedNote}</p>

          <div className="wr-podium">
            {podium.map((p, idx) => (
              <div
                key={p.id}
                className={`wr-podium-card wr-rank-${idx + 1}`}
                style={{ borderColor: p.color }}
              >
                <div className="wr-podium-rank">
                  {idx === 0 ? <Crown size={22} color="#fbbf24" /> : `#${idx + 1}`}
                </div>
                <div className="wr-podium-avatar" style={{ background: p.color }}>
                  {(p.name || '?')[0].toUpperCase()}
                </div>
                <div className="wr-podium-name">{p.name}</div>
                <div className="wr-podium-score">
                  {p.score} <span>{t.pts}</span>
                </div>
                <div className="wr-podium-meta">
                  +{trophyPts[idx]} 🏆 · {p.solves} ★
                </div>
              </div>
            ))}
          </div>

          {leaderboard.length > 3 && (
            <div className="wr-rest-list">
              {leaderboard.slice(3).map((p, idx) => (
                <div key={p.id} className="wr-rest-row">
                  <span className="wr-rest-rank">#{idx + 4}</span>
                  <span className="wr-dot" style={{ background: p.color }} />
                  <span className="wr-rest-name">{p.name}</span>
                  <span className="wr-rest-score">
                    {p.score} {t.pts}
                  </span>
                </div>
              ))}
            </div>
          )}

          {role === 'host' ? (
            <div className="wr-gameover-actions">
              <button className="wr-btn wr-btn-primary" onClick={initMatch}>
                <RotateCcw size={18} /> {t.playAgain}
              </button>
            </div>
          ) : (
            <>
              <div className="wr-phone-wait-pill">{t.waitingHost}</div>
              {renderReactions && <div className="wr-reactions-row">{renderReactions()}</div>}
            </>
          )}
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDER: HOST PROJECTOR VIEW
  // ==========================================================================
  if (role === 'host') {
    const isReveal = gameState?.phase === 'ROUND_REVEAL';
    const isLastRound =
      gameState && gameState.round >= (gameState.totalRounds || totalRounds);

    return (
      <div className="wr-root wr-host">
        <style>{STYLES}</style>

        {/* Top Status Strip (single non-banner div) */}
        <div className="wr-header">
          <div className="wr-brand">
            <div className="wr-brand-icon">
              <BookOpen size={18} />
            </div>
            <div>
              <div className="wr-brand-title">{t.title}</div>
              <div className="wr-brand-sub">{t.subtitle}</div>
            </div>
          </div>

          <div className="wr-header-center">
            <span className="wr-pill">
              {t.round} <strong>{gameState?.round || 1}</strong> {t.of}{' '}
              <strong>{gameState?.totalRounds || totalRounds}</strong>
            </span>
            <span className="wr-pill wr-pill-pct">
              {t.unredacted}: <strong>{gameState?.pct ?? 0}%</strong>
            </span>
          </div>

          <div className="wr-header-actions">
            {!isReveal && (
              <>
                <button
                  className="wr-btn wr-btn-hint"
                  disabled={(gameState?.pct ?? 0) >= 100}
                  onClick={handleHostHint}
                >
                  <Lightbulb size={16} /> {t.hintBtn}
                </button>
                <button className="wr-btn wr-btn-subtle" onClick={handleHostSkip}>
                  <SkipForward size={16} /> {t.skipBtn}
                </button>
              </>
            )}
            <button
              className="wr-icon-btn"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>

        {/* Main 2-Column Main Screen Layout */}
        <div className="wr-host-grid">
          {/* Left: Wikipedia Redacted Article Dossier */}
          <main className="wr-article-col">
            {isReveal && (
              <div className="wr-reveal-banner">
                {gameState?.roundWinner ? (
                  <div className="wr-reveal-left">
                    <div className="wr-reveal-kicker">
                      <Sparkles size={16} /> {t.solvedBanner} · {t.winBonus}
                    </div>
                    <div className="wr-reveal-winner">
                      {t.solvedBy}{' '}
                      <span
                        className="wr-winner-chip"
                        style={{ background: gameState.roundWinner.color }}
                      >
                        {gameState.roundWinner.name}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="wr-reveal-left">
                    <div className="wr-reveal-kicker">{t.skippedBanner}</div>
                    <div className="wr-reveal-winner">{t.skippedSub}</div>
                  </div>
                )}

                <button className="wr-btn wr-btn-next" onClick={handleNextRound}>
                  {isLastRound ? t.finalResults : t.nextArticle}{' '}
                  <ArrowRight size={18} />
                </button>
              </div>
            )}

            <article className={`wr-wiki-card ${isReveal ? 'wr-wiki-card-revealed' : ''}`}>
              <div className="wr-wiki-topbar">
                <span className="wr-wiki-globe">W</span>
                <span className="wr-wiki-meta">
                  {isReveal
                    ? `WIKIPEDIA · ${gameState?.revealedCategory?.toUpperCase() || 'ARTICLE'}`
                    : `WIKIPEDIA · ${t.classifiedTitle}`}
                </span>
                <div className="wr-progress-bar">
                  <div
                    className="wr-progress-fill"
                    style={{ width: `${gameState?.pct ?? 0}%` }}
                  />
                </div>
              </div>

              <h1 className="wr-wiki-title">
                {renderTokens(gameState?.titleTokens || [], true)}
              </h1>

              <div className="wr-wiki-divider" />

              <p className="wr-wiki-body">
                {renderTokens(gameState?.bodyTokens || [], false)}
              </p>
            </article>
          </main>

          {/* Right: Live Scores + Live Guess Feed */}
          <aside className="wr-side-col">
            <section className="wr-panel">
              <div className="wr-panel-head">
                <Trophy size={16} /> {t.scoreboard}
              </div>
              <div className="wr-scores-list">
                {leaderboard.map((p, idx) => (
                  <div key={p.id} className="wr-score-row">
                    <span className="wr-score-rank">#{idx + 1}</span>
                    <span className="wr-dot" style={{ background: p.color }} />
                    <span className="wr-score-name">{p.name}</span>
                    <span className="wr-score-pts">
                      {p.score} <small>{t.pts}</small>
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="wr-panel wr-feed-panel">
              <div className="wr-panel-head">
                <Zap size={16} /> {t.liveFeed}
              </div>
              <div className="wr-feed-list">
                {(!gameState?.feed || gameState.feed.length === 0) && (
                  <div className="wr-feed-empty">{t.noGuessesYet}</div>
                )}
                {(gameState?.feed || []).map((item) => (
                  <div
                    key={item.id}
                    className={`wr-feed-item wr-feed-${item.type}`}
                  >
                    {item.type === 'hint' ? (
                      <div className="wr-feed-hint-line">
                        <Lightbulb size={14} /> {t.hintRevealed}{' '}
                        <strong>{(item.words || []).join(', ')}</strong>
                      </div>
                    ) : (
                      <>
                        <span
                          className="wr-dot"
                          style={{ background: item.playerColor }}
                        />
                        <span className="wr-feed-player">{item.playerName}</span>
                        {item.type === 'hit' && (
                          <>
                            <span className="wr-feed-word">“{item.word}”</span>
                            <span className="wr-feed-badge wr-badge-hit">
                              +{item.pts} ({item.count}×)
                            </span>
                          </>
                        )}
                        {item.type === 'miss' && (
                          <>
                            <span className="wr-feed-word wr-muted-word">
                              “{item.word}”
                            </span>
                            <span className="wr-feed-badge wr-badge-miss">0</span>
                          </>
                        )}
                        {item.type === 'wrong_title' && (
                          <>
                            <span className="wr-feed-word wr-wrong-word">
                              {t.wrongTitleFeed}: “{item.word}”
                            </span>
                            <span className="wr-feed-badge wr-badge-wrong">✕</span>
                          </>
                        )}
                        {item.type === 'solve' && (
                          <>
                            <span className="wr-feed-word wr-solve-word">
                              ★ {item.text}
                            </span>
                            <span className="wr-feed-badge wr-badge-solve">
                              +{item.pts}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // RENDER: PLAYER PHONE CONTROLLER VIEW
  // ==========================================================================
  const isPlaying = gameState?.phase === 'PLAYING';
  const isReveal = gameState?.phase === 'ROUND_REVEAL';

  return (
    <div className="wr-root wr-phone">
      <style>{STYLES}</style>

      {/* Phone Status Row */}
      <div className="wr-phone-header">
        <div className="wr-phone-player">
          <span
            className="wr-dot wr-dot-lg"
            style={{ background: me?.color || '#e59f3c' }}
          />
          <div>
            <div className="wr-phone-name">{me?.name || 'Player'}</div>
            <div className="wr-phone-round">
              {t.title} · {t.round} {gameState?.round || 1}/
              {gameState?.totalRounds || totalRounds}
            </div>
          </div>
        </div>
        <div className="wr-phone-score">
          <span>{myScoreObj.score}</span>
          <small>{t.pts}</small>
        </div>
      </div>

      {/* Main Phone Body */}
      <div className="wr-phone-body">
        {isReveal ? (
          <div className="wr-phone-reveal-card">
            <div className="wr-phone-reveal-icon">
              <Sparkles size={32} />
            </div>
            <div className="wr-phone-reveal-title">
              {gameState?.revealedTitle}
            </div>
            <div className="wr-phone-reveal-cat">
              {gameState?.revealedCategory}
            </div>
            {gameState?.roundWinner ? (
              <div className="wr-phone-reveal-winner">
                {gameState.roundWinner.id === me?.id
                  ? t.youSolvedIt
                  : `${t.solvedBy} ${gameState.roundWinner.name} (+200)`}
              </div>
            ) : (
              <div className="wr-phone-reveal-winner">{t.roundOverPhone}</div>
            )}
            <p className="wr-phone-wait-sub">{t.waitingHost}</p>
            {renderReactions && <div className="wr-reactions-row">{renderReactions()}</div>}
          </div>
        ) : (
          <>
            {/* Mode Switcher: Single Word vs Solve Title */}
            <div className="wr-mode-tabs">
              <button
                type="button"
                className={`wr-mode-tab ${inputMode === 'word' ? 'active' : ''}`}
                onClick={() => {
                  setInputMode('word');
                  setTimeout(() => inputRef.current?.focus(), 20);
                }}
              >
                <Search size={16} /> {t.modeWord} (+10)
              </button>
              <button
                type="button"
                className={`wr-mode-tab wr-mode-solve ${inputMode === 'solve' ? 'active' : ''}`}
                onClick={() => {
                  setInputMode('solve');
                  setTimeout(() => inputRef.current?.focus(), 20);
                }}
              >
                <KeyRound size={16} /> {t.solveTitleBtn} (+200)
              </button>
            </div>

            <p className="wr-phone-prompt">
              {inputMode === 'solve' ? t.enterTitlePrompt : t.enterWordPrompt}
            </p>

            {/* Fast Input Form */}
            <form className="wr-phone-form" onSubmit={handlePlayerSubmit}>
              <input
                ref={inputRef}
                type="text"
                className={`wr-phone-input ${inputMode === 'solve' ? 'wr-input-solve' : ''}`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck="false"
                disabled={!isPlaying}
              />
              <button
                type="submit"
                className={`wr-phone-submit ${inputMode === 'solve' ? 'wr-submit-solve' : ''}`}
                disabled={
                  !isPlaying ||
                  !draft.trim() ||
                  sending ||
                  (inputMode === 'solve' && cooldownLeft > 0)
                }
              >
                {inputMode === 'solve' ? (
                  cooldownLeft > 0 ? (
                    `${t.cooldownWait} ${cooldownLeft}s`
                  ) : (
                    <>
                      <KeyRound size={18} /> {t.solveTitleBtn}
                    </>
                  )
                ) : (
                  <>
                    <Send size={18} /> {t.guessWordBtn}
                  </>
                )}
              </button>
            </form>

            {/* Instant Feedback Banner */}
            {myFeedback && feedbackLocalTs > 0 && nowTick - feedbackLocalTs < 4500 && (
              <div className={`wr-fb-banner wr-fb-${myFeedback.status}`}>
                {myFeedback.status === 'hit' && (
                  <>
                    <CheckCircle2 size={18} />
                    <span>
                      <strong>“{myFeedback.word}”</strong>: {myFeedback.count}{' '}
                      {myFeedback.count === 1 ? t.hitSingular : t.hits}!{' '}
                      <strong>+{myFeedback.pts} {t.pts}</strong>
                    </span>
                  </>
                )}
                {myFeedback.status === 'miss' && (
                  <>
                    <XCircle size={18} />
                    <span>
                      <strong>“{myFeedback.word}”</strong>: {t.noMatches}
                    </span>
                  </>
                )}
                {myFeedback.status === 'already' && (
                  <span>
                    <strong>“{myFeedback.word}”</strong>: {t.alreadyGuessed}
                  </span>
                )}
                {myFeedback.status === 'stop' && (
                  <span>
                    <strong>“{myFeedback.word}”</strong>: {t.stopWordMsg}
                  </span>
                )}
                {myFeedback.status === 'wrong_title' && (
                  <>
                    <XCircle size={18} />
                    <span>{t.wrongTitle}</span>
                  </>
                )}
              </div>
            )}

            {/* Player's Recent Guesses */}
            {localHistory.length > 0 && (
              <div className="wr-phone-history">
                <div className="wr-phone-history-label">{t.yourRecent}</div>
                <div className="wr-history-chips">
                  {localHistory.map((h) => (
                    <span key={h.id} className={`wr-hchip wr-hchip-${h.status}`}>
                      {h.word}
                      {h.pts > 0 ? ` +${h.pts}` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SCOPED STYLES (wr- prefix - Boardroom Classic Pine & Ochre "Classified Dossier")
// ============================================================================
const STYLES = `
.wr-root {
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
.wr-root * { box-sizing: border-box; }
.wr-host {
  height: 100%;
  max-height: 100%;
  overflow: hidden;
  padding: 8px 16px 12px;
  max-width: 1520px;
  margin: 0 auto;
  gap: 10px;
}
.wr-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  background: #0d3129;
  border: 2.5px solid #111312;
  border-radius: 4px;
  padding: 7px 14px;
  box-shadow: 3px 3px 0 #111312;
  flex-shrink: 0;
}
.wr-brand { display: flex; align-items: center; gap: 10px; }
.wr-brand-icon {
  width: 32px;
  height: 32px;
  border-radius: 4px;
  background: #e59f3c;
  border: 2px solid #111312;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #111312;
  box-shadow: 2px 2px 0 #111312;
}
.wr-brand-title { font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 1.08rem; color: #f4ebd9; }
.wr-brand-sub { font-size: 0.74rem; color: #c9d5cd; }
.wr-header-center { display: flex; align-items: center; gap: 8px; }
.wr-pill {
  padding: 4px 11px;
  border-radius: 4px;
  background: #f4ebd9;
  border: 2px solid #111312;
  font-size: 0.84rem;
  font-weight: 800;
  color: #111312;
  box-shadow: 2px 2px 0 #111312;
}
.wr-pill-pct { background: #2ec4b6; color: #111312; }
.wr-header-actions { display: flex; align-items: center; gap: 8px; }
.wr-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 2.5px solid #111312;
  border-radius: 4px;
  padding: 7px 13px;
  font-weight: 800;
  font-size: 0.86rem;
  cursor: pointer;
  box-shadow: 3px 3px 0 #111312;
}
.wr-btn:active:not(:disabled) { transform: translate(1px, 1px); box-shadow: 2px 2px 0 #111312; }
.wr-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.wr-btn-hint, .wr-btn-primary, .wr-btn-next { background: #e59f3c; color: #111312; }
.wr-btn-subtle, .wr-btn-ghost { background: #f4ebd9; color: #111312; }
.wr-icon-btn {
  width: 34px;
  height: 34px;
  border-radius: 4px;
  border: 2px solid #111312;
  background: #f4ebd9;
  color: #111312;
  box-shadow: 2px 2px 0 #111312;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.wr-host-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 14px;
  flex: 1;
  min-height: 0;
  align-items: stretch;
}
@media (max-width: 1020px) { .wr-host-grid { grid-template-columns: 1fr; } }
.wr-article-col { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
.wr-reveal-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-radius: 4px;
  background: #2ec4b6;
  color: #111312;
  border: 2.5px solid #111312;
  box-shadow: 4px 4px 0 #111312;
  flex-shrink: 0;
}
.wr-reveal-kicker { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; font-weight: 900; letter-spacing: 0.07em; text-transform: uppercase; }
.wr-reveal-winner { font-size: 1.08rem; font-weight: 900; margin-top: 2px; display: flex; align-items: center; gap: 8px; }
.wr-winner-chip { padding: 2px 10px; border-radius: 4px; border: 2px solid #111312; color: #111312; background: #f4ebd9; font-size: 0.95rem; font-weight: 900; }
.wr-wiki-card {
  background: #f4ebd9;
  color: #111312;
  border-radius: 4px;
  padding: 18px 24px 20px;
  box-shadow: 5px 5px 0 #111312;
  border: 3px solid #111312;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.wr-wiki-card-revealed { outline: 3px solid #2ec4b6; }
.wr-wiki-topbar { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.wr-wiki-globe { width: 26px; height: 26px; border-radius: 4px; background: #111312; color: #f4ebd9; font-family: Georgia, serif; font-weight: 700; font-size: 0.92rem; display: inline-flex; align-items: center; justify-content: center; }
.wr-wiki-meta { font-size: 0.75rem; font-weight: 900; letter-spacing: 0.09em; color: #14453a; }
.wr-progress-bar { margin-left: auto; width: 130px; height: 10px; border-radius: 3px; background: #dfd3bc; border: 2px solid #111312; overflow: hidden; }
.wr-progress-fill { height: 100%; background: #2ec4b6; transition: width 0.3s ease; }
.wr-wiki-title { font-family: 'Space Grotesk', Georgia, serif; font-size: clamp(1.55rem, 2.5vw, 2.05rem); font-weight: 700; line-height: 1.2; margin: 0 0 10px; color: #111312; }
.wr-wiki-divider { height: 2px; background: #111312; opacity: 0.22; margin-bottom: 14px; }
.wr-wiki-body { font-family: Georgia, 'Times New Roman', serif; font-size: clamp(1.06rem, 1.48vw, 1.24rem); line-height: 1.62; margin: 0; color: #111312; word-wrap: break-word; }
.wr-redact { display: inline-block; background: #111312; color: transparent; border-radius: 3px; height: 1.02em; line-height: 1; vertical-align: -0.13em; user-select: none; overflow: hidden; white-space: nowrap; }
.wr-redact-title { height: 0.94em; border-radius: 3px; vertical-align: -0.1em; }
.wr-word-stop { color: #2b332f; }
.wr-word-revealed { display: inline; padding: 0 3px; border-radius: 3px; border-bottom: 2px solid transparent; }
.wr-word-fresh { font-weight: 800; background: #e59f3c; color: #111312; }
.wr-word-hint { background-color: rgba(229, 159, 60, 0.35); border-bottom-color: #111312; }
.wr-para-break { display: block; height: 12px; }
.wr-side-col { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.wr-panel { background: #0d3129; border: 2.5px solid #111312; border-radius: 4px; padding: 12px 14px; box-shadow: 4px 4px 0 #111312; }
.wr-panel-head { display: flex; align-items: center; gap: 8px; font-weight: 900; font-size: 0.8rem; letter-spacing: 0.06em; text-transform: uppercase; color: #e59f3c; margin-bottom: 8px; }
.wr-scores-list { display: flex; flex-direction: column; gap: 6px; max-height: 210px; overflow-y: auto; }
.wr-score-row { display: flex; align-items: center; gap: 9px; padding: 7px 10px; border-radius: 4px; background: #f4ebd9; color: #111312; border: 2px solid #111312; }
.wr-score-rank { font-weight: 900; color: #14453a; width: 22px; font-size: 0.82rem; }
.wr-dot { width: 11px; height: 11px; border-radius: 50%; border: 1.5px solid #111312; flex-shrink: 0; }
.wr-dot-lg { width: 14px; height: 14px; }
.wr-score-name { font-weight: 800; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wr-score-pts { font-weight: 900; font-size: 0.95rem; color: #111312; }
.wr-score-pts small { font-size: 0.7rem; color: #46524c; font-weight: 700; }
.wr-feed-panel { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.wr-feed-list { display: flex; flex-direction: column; gap: 6px; flex: 1; min-height: 0; overflow-y: auto; }
.wr-feed-empty { color: #c8d6ce; font-size: 0.85rem; line-height: 1.4; padding: 6px 2px; }
.wr-feed-item { display: flex; align-items: center; gap: 7px; padding: 6px 9px; border-radius: 4px; background: #14453a; border: 1.5px solid #111312; font-size: 0.84rem; }
.wr-feed-solve { background: #2ec4b6; color: #111312; border: 2px solid #111312; }
.wr-feed-hint { background: #e59f3c; color: #111312; border: 2px solid #111312; }
.wr-feed-hint-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-weight: 800; }
.wr-feed-player { font-weight: 800; white-space: nowrap; }
.wr-feed-word { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #f4ebd9; }
.wr-feed-solve .wr-feed-word { color: #111312; }
.wr-muted-word { color: #b8c9c0; }
.wr-wrong-word { color: #ffb4b4; }
.wr-solve-word { color: #111312; font-weight: 900; }
.wr-feed-badge { font-size: 0.72rem; font-weight: 900; padding: 2px 7px; border-radius: 3px; border: 1.5px solid #111312; flex-shrink: 0; }
.wr-badge-hit { background: #2ec4b6; color: #111312; }
.wr-badge-miss { background: #0d3129; color: #c8d6ce; }
.wr-badge-wrong { background: #d64545; color: #f4ebd9; }
.wr-badge-solve { background: #e59f3c; color: #111312; }
.wr-phone { max-width: 520px; margin: 0 auto; padding: 12px 14px 24px; gap: 12px; }
.wr-phone-header { display: flex; align-items: center; justify-content: space-between; background: #0d3129; border: 2.5px solid #111312; box-shadow: 3px 3px 0 #111312; border-radius: 4px; padding: 9px 13px; }
.wr-phone-player { display: flex; align-items: center; gap: 9px; }
.wr-phone-name { font-weight: 800; font-size: 1rem; }
.wr-phone-round { font-size: 0.76rem; color: #c8d6ce; }
.wr-phone-score { display: flex; align-items: baseline; gap: 4px; background: #e59f3c; border: 2px solid #111312; color: #111312; padding: 4px 10px; border-radius: 4px; font-weight: 900; font-size: 1.05rem; }
.wr-phone-score small { font-size: 0.7rem; font-weight: 800; }
.wr-phone-body { display: flex; flex-direction: column; gap: 12px; }
.wr-mode-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #0d3129; padding: 5px; border-radius: 4px; border: 2.5px solid #111312; box-shadow: 3px 3px 0 #111312; }
.wr-mode-tab { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 8px; border-radius: 3px; border: 2px solid transparent; background: transparent; color: #c8d6ce; font-weight: 800; font-size: 0.86rem; cursor: pointer; }
.wr-mode-tab.active { background: #f4ebd9; color: #111312; border-color: #111312; }
.wr-mode-tab.wr-mode-solve.active { background: #e59f3c; color: #111312; border-color: #111312; }
.wr-phone-prompt { margin: 0; font-size: 0.86rem; color: #e2ebe5; font-weight: 600; line-height: 1.35; }
.wr-phone-form { display: flex; flex-direction: column; gap: 10px; }
.wr-phone-input { width: 100%; padding: 13px 15px; font-size: 16px; font-weight: 700; border-radius: 4px; border: 2.5px solid #111312; background: #fbf6eb; color: #111312; box-shadow: 3px 3px 0 #111312; outline: none; }
.wr-phone-input:focus { box-shadow: 0 0 0 3px #e59f3c, 3px 3px 0 #111312; }
.wr-phone-submit { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 13px 16px; border-radius: 4px; border: 2.5px solid #111312; background: #2ec4b6; color: #111312; font-weight: 900; font-size: 0.98rem; cursor: pointer; box-shadow: 4px 4px 0 #111312; }
.wr-submit-solve { background: #e59f3c; color: #111312; }
.wr-phone-submit:disabled { opacity: 0.55; cursor: not-allowed; }
.wr-fb-banner { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 4px; border: 2px solid #111312; box-shadow: 3px 3px 0 #111312; font-size: 0.9rem; font-weight: 700; }
.wr-fb-hit, .wr-fb-solved { background: #2ec4b6; color: #111312; }
.wr-fb-miss { background: #f4ebd9; color: #111312; }
.wr-fb-already, .wr-fb-stop { background: #e59f3c; color: #111312; }
.wr-fb-wrong_title { background: #d64545; color: #f4ebd9; }
.wr-phone-history { margin-top: 2px; background: #0d3129; border: 2.5px solid #111312; box-shadow: 3px 3px 0 #111312; border-radius: 4px; padding: 10px 12px; }
.wr-phone-history-label { font-size: 0.74rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.06em; color: #e59f3c; margin-bottom: 7px; }
.wr-history-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.wr-hchip { padding: 4px 9px; border-radius: 4px; border: 1.5px solid #111312; font-size: 0.8rem; font-weight: 800; }
.wr-hchip-hit, .wr-hchip-solved { background: #2ec4b6; color: #111312; }
.wr-hchip-miss { background: #14453a; color: #f4ebd9; }
.wr-hchip-already, .wr-hchip-stop { background: #e59f3c; color: #111312; }
.wr-hchip-wrong_title { background: #d64545; color: #f4ebd9; }
.wr-phone-reveal-card { margin-top: 8px; padding: 20px 16px; border-radius: 4px; background: #f4ebd9; color: #111312; border: 3px solid #111312; box-shadow: 4px 4px 0 #111312; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.wr-phone-reveal-icon { width: 50px; height: 50px; border-radius: 4px; background: #2ec4b6; border: 2px solid #111312; color: #111312; display: flex; align-items: center; justify-content: center; }
.wr-phone-reveal-title { font-family: 'Space Grotesk', Georgia, serif; font-size: 1.45rem; font-weight: 800; color: #111312; }
.wr-phone-reveal-cat { font-size: 0.74rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; color: #14453a; }
.wr-phone-reveal-winner { margin-top: 4px; padding: 6px 14px; border-radius: 4px; background: #e59f3c; border: 2px solid #111312; font-weight: 900; color: #111312; }
.wr-phone-wait-sub { margin: 4px 0 0; color: #3a4540; font-weight: 600; font-size: 0.88rem; }
.wr-reactions-row { display: flex; justify-content: center; width: 100%; margin-top: 8px; }
.wr-gameover { max-width: 820px; width: 100%; margin: auto; padding: 18px 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.wr-gameover-badge { display: inline-flex; align-items: center; gap: 8px; padding: 5px 14px; border-radius: 4px; background: #e59f3c; border: 2px solid #111312; box-shadow: 2px 2px 0 #111312; color: #111312; font-weight: 900; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.06em; }
.wr-gameover-title { font-family: 'Space Grotesk', sans-serif; font-size: clamp(1.8rem, 4vw, 2.5rem); font-weight: 700; margin: 0; }
.wr-gameover-sub { margin: 0 0 6px; color: #d5e2db; font-size: 0.92rem; }
.wr-podium { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; width: 100%; }
.wr-podium-card { background: #f4ebd9; color: #111312; border: 3px solid #111312; box-shadow: 4px 4px 0 #111312; border-radius: 4px; padding: 16px 14px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.wr-rank-1 { background: #e59f3c; transform: translateY(-3px); }
.wr-podium-rank { font-weight: 900; font-size: 1rem; color: #111312; }
.wr-podium-avatar { width: 46px; height: 46px; border-radius: 4px; border: 2px solid #111312; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 1.35rem; color: #fff; }
.wr-podium-name { font-weight: 900; font-size: 1.08rem; }
.wr-podium-score { font-size: 1.35rem; font-weight: 900; color: #111312; }
.wr-podium-score span { font-size: 0.8rem; color: #3a4540; }
.wr-podium-meta { font-size: 0.8rem; font-weight: 700; color: #3a4540; }
.wr-rest-list { width: 100%; max-width: 460px; display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
.wr-rest-row { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 4px; background: #f4ebd9; color: #111312; border: 2px solid #111312; }
.wr-rest-rank { color: #14453a; font-weight: 900; width: 28px; text-align: left; }
.wr-rest-name { flex: 1; text-align: left; font-weight: 800; }
.wr-rest-score { font-weight: 900; color: #111312; }
.wr-gameover-actions { display: flex; align-items: center; gap: 12px; margin-top: 10px; flex-wrap: wrap; justify-content: center; }
.wr-phone-wait-pill { margin-top: 8px; padding: 8px 16px; border-radius: 4px; background: #0d3129; border: 2px solid #111312; color: #f4ebd9; font-weight: 800; }
`;
