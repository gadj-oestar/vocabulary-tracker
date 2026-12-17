// Toutes les données du jeu. Ajouter un produit, un métier ou une voiture = ajouter une ligne ici.

export const NEEDS = {
  faim: { label: 'Faim', decay: 4 },
  soif: { label: 'Soif', decay: 5 },
  sommeil: { label: 'Sommeil', decay: 4 },
  hygiene: { label: 'Hygiène', decay: 2.5 },
  energie: { label: 'Énergie', decay: 2 },
  bonheur: { label: 'Bonheur', decay: 1.5 },
  sante: { label: 'Santé', decay: 0 },
  social: { label: 'Social', decay: 1.5 },
};

export const PRODUCTS = {
  eau: { name: 'Eau purifiée', price: 2, shelf: 'boissons', effects: { soif: 35 } },
  jus: { name: 'Jus de fruits', price: 4, shelf: 'boissons', effects: { soif: 30, faim: 5, sante: 3 } },
  boost: { name: 'Boisson énergétique', price: 5, shelf: 'boissons', effects: { soif: 15, energie: 25, sante: -4 } },
  pomme: { name: 'Pommes', price: 3, shelf: 'frais', effects: { faim: 15, sante: 5 } },
  salade: { name: 'Salade composée', price: 7, shelf: 'frais', effects: { faim: 30, sante: 8 } },
  legumes: { name: 'Légumes hydroponiques', price: 5, shelf: 'frais', effects: { faim: 10, sante: 4 } },
  pates: { name: 'Pâtes', price: 4, shelf: 'epicerie', effects: { faim: 12 } },
  proteine: { name: 'Protéine de culture', price: 9, shelf: 'epicerie', effects: { faim: 20 } },
  snack: { name: 'Barre chocolatée', price: 3, shelf: 'epicerie', effects: { faim: 12, bonheur: 8, sante: -3 } },
};

export const SHELVES = { boissons: 'Boissons', frais: 'Produits frais', epicerie: 'Épicerie' };

export const RECIPES = [
  { name: 'Pâtes aux légumes', needs: ['pates', 'legumes'], effects: { faim: 55, sante: 8, bonheur: 8, energie: 10 } },
  { name: 'Bol protéiné', needs: ['proteine', 'legumes'], effects: { faim: 65, sante: 12, bonheur: 10, energie: 18 } },
];

export const MENU = [
  { name: 'Café', price: 4, effects: { soif: 15, energie: 18, bonheur: 4 } },
  { name: 'Burger synthétique', price: 12, effects: { faim: 50, bonheur: 10, sante: -4 } },
  { name: 'Menu du chef', price: 24, effects: { faim: 70, soif: 30, bonheur: 18, sante: 6, social: 8 } },
];

export const CARS = {
  pixel: { name: 'Pixel d’occasion', price: 0, color: 0x4aa3ff, maxSpeed: 16, range: 2500 },
  volt: { name: 'Volt S électrique', price: 2400, color: 0x45e08a, maxSpeed: 24, range: 4200 },
  aero: { name: 'Aéro GT de luxe', price: 9500, color: 0xff4fc3, maxSpeed: 34, range: 5000 },
};

export const HOURS = {
  market: [7, 22],
  cafe: [6, 23],
  office: [7, 19],
  gym: [6, 23],
  garage: [7, 21],
  hospital: [0, 24],
  police: [0, 24],
};

export const RENT = 320;      // tous les 7 jours
export const DAILY_BILLS = 12;
export const CHARGE_PRICE = 18;
export const TAXI_PRICE = 15;
export const GYM_PRICE = 8;
export const DELIVERY = { price: 16, minutes: 45, items: ['salade', 'eau'] };

// --- Logement ---
export const HOMES = {
  studio: { name: 'Résidence Skyline', kind: 'Petit appartement', x: 0, z: 0, w: 14, d: 11, rent: RENT, price: 4500, guests: 3, accent: 0x35e0ff },
  loft: { name: 'Loft Aurora', kind: 'Grand appartement', x: 0, z: 40, w: 17, d: 13, rent: 520, price: 9000, guests: 5, accent: 0xffc857 },
  villa: { name: 'Villa Zénith', kind: 'Maison', x: 80, z: 40, w: 22, d: 17, rent: 1100, price: 24000, guests: 8, accent: 0xff5fc8 },
};
export const MOVE_FEE = 80;
export const CREDIT = { down: 0.2, interest: 0.1, weeks: 20 };

export const WALL_COLORS = { 'Bleu nuit': 0x59658a, 'Blanc nacré': 0xd9e2f2, Corail: 0xc9707a, Menthe: 0x5fae94, Violet: 0x7a5aa6, Sable: 0xc2a878 };
export const FLOOR_COLORS = { Ardoise: 0x3a4664, 'Chêne': 0x8a6a48, Marbre: 0xc8d0de, 'Moquette prune': 0x5b3a63 };
export const PAINT_PRICE = 40;

// w = largeur, d = profondeur ; la face avant du meuble regarde vers +z.
// boost multiplie les effets positifs, comfort remonte le bonheur à la maison.
export const FURNITURE = {
  bed: { name: 'Lit simple', price: 150, w: 2, d: 3, action: 'bed' },
  bed_king: { name: 'Lit à gravité douce', price: 900, w: 2.75, d: 3, action: 'bed', boost: 1.3, comfort: 1, note: 'Nuit de 7 h seulement' },
  shower: { name: 'Douche', price: 200, w: 1.75, d: 1.75, action: 'shower' },
  shower_spa: { name: 'Douche spa', price: 700, w: 2, d: 2, action: 'shower', boost: 2, comfort: 1 },
  sink: { name: 'Lavabo', price: 80, w: 1, d: 0.5, action: 'sink' },
  fridge: { name: 'Réfrigérateur', price: 250, w: 1.25, d: 1, action: 'fridge' },
  stove: { name: 'Cuisinière', price: 180, w: 1.75, d: 1, action: 'stove' },
  kitchen_chef: { name: 'Cuisine de chef', price: 1200, w: 3, d: 1, action: 'stove', boost: 1.35, comfort: 2 },
  sofa: { name: 'Canapé', price: 220, w: 2.75, d: 1, action: 'sofa' },
  sofa_lux: { name: 'Canapé nuage', price: 850, w: 3.25, d: 1.25, action: 'sofa', boost: 1.4, comfort: 2 },
  tv: { name: 'Télévision', price: 300, w: 2.5, d: 0.5, action: 'tv' },
  tv_holo: { name: 'Écran holographique', price: 1400, w: 3, d: 0.75, action: 'tv', boost: 1.5, comfort: 2 },
  computer: { name: 'Bureau et ordinateur', price: 400, w: 2, d: 0.75, action: 'computer' },
  computer_pro: { name: 'Station de jeu immersive', price: 1600, w: 2.5, d: 1, action: 'computer', boost: 1.4, comfort: 1 },
  bookshelf: { name: 'Bibliothèque', price: 120, w: 1.5, d: 0.5, action: 'books', comfort: 1 },
  speaker: { name: 'Enceinte 3D', price: 260, w: 0.75, d: 0.75, action: 'speaker', comfort: 1 },
  plant: { name: 'Plante', price: 40, w: 0.75, d: 0.75, comfort: 2 },
  lamp: { name: 'Lampe néon', price: 60, w: 0.5, d: 0.5, comfort: 1 },
  table: { name: 'Table', price: 130, w: 1.5, d: 1.5, comfort: 1 },
  rug: { name: 'Tapis', price: 90, w: 3, d: 2, flat: true, comfort: 2 },
  aquarium: { name: 'Aquarium', price: 500, w: 1.75, d: 0.5, comfort: 4 },
  hologram: { name: 'Sculpture holographique', price: 700, w: 1, d: 1, comfort: 5 },
};

// --- Habitants (tous adultes) ---
export const TOPICS = { sport: 'Sport', tech: 'Technologie', cuisine: 'Cuisine', musique: 'Musique', espace: 'Espace', cinema: 'Cinéma', art: 'Art', travail: 'Travail' };
export const GIFTS = {
  chocolats: { name: 'Chocolats', price: 15 },
  fleurs: { name: 'Fleurs lumineuses', price: 25 },
  livre: { name: 'Livre papier rare', price: 35 },
  billet: { name: 'Billet de concert', price: 70 },
  gadget: { name: 'Mini-drone', price: 90 },
  bague: { name: 'Bague de fiançailles', price: 500 },
};
export const WEDDING_PRICE = 300;
export const DIVORCE_PRICE = 200;
export const SPOUSE_SHARE = 100; // participation hebdomadaire du conjoint

const item = (id, text) => ({ type: 'item', item: id, text });
const money = (amount, text) => ({ type: 'money', amount, text });
const time = (minutes, text) => ({ type: 'time', minutes, text });
const person = (name, age, work, trait, likes, dislike, gift, goal, requests) => ({ name, age, work, trait, likes, dislike, gift, goal, requests });

export const PEOPLE = [
  person('Amani', 29, 'office', 'joyeux', ['musique', 'cuisine'], 'travail', 'billet', 'ouvrir un bar à concerts', [item('jus', 'J’ai une dégustation ce soir et plus un seul jus de fruits.'), time(90, 'Tu m’aiderais à écouter les maquettes des groupes ?'), money(60, 'Il me manque 60 cr pour réserver la salle.')]),
  person('Léa', 26, 'cafe', 'curieux', ['espace', 'art'], 'sport', 'livre', 'publier un reportage sur la station orbitale', [time(60, 'Relis mon premier chapitre avec moi ?'), item('boost', 'Nuit blanche à écrire : il me faudrait une boisson énergétique.'), money(50, 'Les archives sont payantes, 50 cr.')]),
  person('Kofi', 31, 'gym', 'énergique', ['sport', 'cuisine'], 'art', 'gadget', 'créer un club de course', [item('proteine', 'Je n’ai plus de protéine de culture pour mon programme.'), time(120, 'Viens tracer le parcours avec moi.'), money(80, '80 cr pour les dossards, tu avances ?')]),
  person('Nadia', 34, 'hospital', 'calme', ['art', 'cuisine'], 'cinema', 'fleurs', 'monter une clinique gratuite', [item('salade', 'Pas eu le temps de manger, tu aurais une salade ?'), money(100, 'On collecte pour du matériel : 100 cr.'), time(120, 'Aide-moi à trier les dons.')]),
  person('Yuki', 24, 'market', 'timide', ['cinema', 'tech'], 'sport', 'chocolats', 'réaliser un premier court métrage', [time(90, 'Tu… tu voudrais bien jouer un figurant ?'), money(70, 'La caméra coûte 70 cr à louer.'), item('snack', 'Il faut des en-cas pour le tournage.')]),
  person('Malik', 38, 'garage', 'drôle', ['tech', 'cinema'], 'travail', 'gadget', 'restaurer une voiture volante', [money(120, 'Une pièce introuvable, 120 cr.'), time(120, 'Tiens-moi la clé quantique une heure ou deux.'), item('boost', 'Le moteur et moi avons besoin d’énergie.')]),
  person('Sofia', 33, 'office', 'ambitieux', ['travail', 'tech'], 'cuisine', 'livre', 'diriger un étage entier', [time(90, 'Fais-moi répéter ma présentation.'), item('pomme', 'Réunion sans fin : une pomme me sauverait.'), money(90, 'Une formation à 90 cr, je te rends ça en amitié.')]),
  person('Ravi', 27, 'cafe', 'rêveur', ['espace', 'musique'], 'travail', 'billet', 'partir sur la station orbitale', [money(100, 'Le dossier de candidature coûte 100 cr.'), time(60, 'Entraîne-moi pour l’entretien.'), item('pates', 'Je révise et mon placard est vide, des pâtes ?')]),
  person('Inès', 30, 'gym', 'joyeux', ['sport', 'musique'], 'tech', 'fleurs', 'organiser un festival de danse', [time(90, 'Viens répéter la chorégraphie !'), money(80, '80 cr pour les lumières.'), item('eau', 'On meurt de soif à la répétition.')]),
  person('Tariq', 45, 'market', 'grincheux', ['cuisine', 'cinema'], 'musique', 'chocolats', 'retrouver la recette de sa mère', [item('legumes', 'Il me faut des légumes. Pas des drones, des légumes.'), time(60, 'Goûte et dis-moi la vérité.'), item('proteine', 'Dernier essai : de la protéine.')]),
  person('Zola', 28, 'office', 'curieux', ['art', 'tech'], 'cuisine', 'gadget', 'exposer des hologrammes', [money(90, 'La galerie demande 90 cr.'), time(90, 'Aide-moi à calibrer les projecteurs.'), item('jus', 'Du jus pour le vernissage ?')]),
  person('Mia', 25, 'hospital', 'calme', ['espace', 'cinema'], 'sport', 'livre', 'devenir médecin de vol spatial', [time(120, 'Fais-moi réviser l’anatomie.'), item('pomme', 'Une pomme pour tenir la garde ?'), money(60, 'Le manuel coûte 60 cr.')]),
  person('Elias', 36, 'garage', 'drôle', ['sport', 'espace'], 'art', 'billet', 'gagner la course des aéroglisseurs', [money(110, '110 cr d’inscription, et je partage la gloire.'), time(90, 'Chronomètre mes tours.'), item('boost', 'Une boisson énergétique pour le pilote !')]),
  person('Awa', 32, 'market', 'énergique', ['travail', 'musique'], 'cinema', 'fleurs', 'ouvrir une boutique', [time(60, 'On compte le stock ensemble ?'), money(100, 'Il me manque 100 cr pour la caution.'), item('salade', 'Pas de pause aujourd’hui, une salade ?')]),
  person('Noé', 23, 'cafe', 'timide', ['tech', 'art'], 'travail', 'chocolats', 'terminer un jeu vidéo', [time(120, 'Tu testerais mon jeu ?'), item('snack', 'Je code, il me faut du sucre.'), money(50, '50 cr pour les sons.')]),
  person('Lina', 37, 'office', 'rêveur', ['cuisine', 'espace'], 'tech', 'livre', 'écrire un livre de recettes lunaires', [item('pates', 'Recette numéro 12 : il me manque des pâtes.'), time(90, 'Viens goûter et prendre des notes.'), money(70, 'La photographe prend 70 cr.')]),
];

// Axes des rues et centres des pâtés de maisons.
export const ROADS = [-100, -60, -20, 20, 60, 100];
export const BLOCKS = [-80, -40, 0, 40, 80];
