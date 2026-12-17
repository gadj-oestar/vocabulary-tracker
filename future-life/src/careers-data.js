// Métiers, formations et types d'entreprise.

const q = (question, good, ...others) => ({ q: question, good, others });

// place : bâtiment où l'on travaille ; start / lastArrival : prise de poste, en minutes.
function job(name, place, employer, pays, titles, extra) {
  return {
    name, place, employer,
    levels: titles.map((title, i) => ({ title, pay: pays[i] })),
    start: 8 * 60, lastArrival: 12 * 60, hours: 6,
    ...extra,
  };
}

export const JOBS = {
  bureau: job('Employé de bureau', 'office', 'NovaCorp', [90, 130, 190, 280], ['Stagiaire', 'Employé', 'Chef d’équipe', 'Directeur adjoint'], {
    lastArrival: 11 * 60, unit: 'dossiers',
    interview: [
      q('Pourquoi voulez-vous rejoindre NovaCorp ?', 'Pour apprendre et contribuer', 'Pour la machine à café', 'Je ne sais pas trop'),
      q('Un dossier urgent arrive à la fin du service. Que faites-vous ?', 'Je préviens et je priorise', 'Je l’ignore', 'Je le cache'),
      q('Un collègue a commis une erreur. Vous…', 'L’aidez à la corriger', 'Le signalez à tout le réseau', 'Faites comme si de rien n’était'),
    ],
  }),
  developpeur: job('Développeur informatique', 'office', 'NovaCorp', [140, 200, 290, 420], ['Développeur junior', 'Développeur', 'Développeur senior', 'Architecte'], {
    course: 'code', unit: 'tickets',
    interview: [
      q('Un bug apparaît en production. Première étape ?', 'Le reproduire', 'Tout réécrire', 'Attendre qu’il passe'),
      q('À quoi sert un test automatisé ?', 'Vérifier que le code se comporte bien', 'Ralentir l’équipe', 'Décorer le projet'),
      q('Vous ne savez pas faire une tâche. Vous…', 'Demandez et cherchez', 'Faites semblant', 'Abandonnez'),
    ],
  }),
  ingenieur: job('Ingénieur', 'garage', 'Auto Quantum', [150, 210, 300, 430], ['Ingénieur débutant', 'Ingénieur', 'Chef de projet', 'Directeur technique'], {
    course: 'ingenierie', unit: 'calculs',
    interview: [
      q('Une pièce casse aux essais. Vous…', 'Analysez la cause', 'La repeignez', 'La livrez quand même'),
      q('La priorité d’un véhicule ?', 'La sécurité', 'La couleur', 'Le bruit de la portière'),
      q('Un plan est ambigu. Vous…', 'Le faites préciser', 'Devinez', 'Le jetez'),
    ],
  }),
  medecin: job('Médecin', 'hospital', 'Centre médical', [180, 260, 360, 500], ['Interne', 'Médecin', 'Spécialiste', 'Chef de service'], {
    course: 'medecine', start: 7 * 60, unit: 'patients',
    interview: [
      q('Un patient a peur. Vous…', 'Expliquez calmement', 'Riez', 'Partez'),
      q('Vous avez un doute sur un diagnostic. Vous…', 'Demandez un second avis', 'Tirez au sort', 'N’en dites rien'),
      q('Deux patients arrivent en même temps. Qui d’abord ?', 'Le plus grave', 'Le plus poli', 'Le plus riche'),
    ],
  }),
  policier: job('Policier', 'police', 'Police de Néo-Kivu', [130, 180, 250, 360], ['Agent stagiaire', 'Agent', 'Lieutenant', 'Commandant'], {
    course: 'securite', start: 6 * 60, lastArrival: 18 * 60, mission: 'patrol', unit: 'interventions',
    interview: [
      q('Votre premier devoir ?', 'Protéger les habitants', 'Donner des amendes', 'Conduire vite'),
      q('Une dispute éclate. Vous…', 'Calmez le jeu', 'Criez plus fort', 'Regardez'),
      q('On vous offre un cadeau pour fermer les yeux. Vous…', 'Refusez et le signalez', 'Acceptez', 'Négociez'),
    ],
  }),
  chauffeur: job('Chauffeur', 'garage', 'Auto Quantum', [95, 135, 195, 270], ['Chauffeur débutant', 'Chauffeur', 'Chauffeur prestige', 'Chef de flotte'], {
    start: 6 * 60, lastArrival: 18 * 60, hours: 5, mission: 'rides', unit: 'courses à l’heure',
    interview: [
      q('Un passager est pressé. Vous…', 'Restez prudent et efficace', 'Grillez tout', 'Roulez au pas'),
      q('La batterie est presque vide. Vous…', 'Rechargez avant de partir', 'Espérez', 'Poussez'),
      q('Un passager oublie son sac. Vous…', 'Le rapportez', 'Le gardez', 'Le jetez'),
    ],
  }),
  commercant: job('Commerçant', 'market', 'Hyper Néon', [80, 115, 165, 240], ['Vendeur', 'Caissier confirmé', 'Chef de rayon', 'Gérant'], {
    start: 7 * 60, lastArrival: 13 * 60, unit: 'clients',
    interview: [
      q('Un client est mécontent. Vous…', 'L’écoutez et proposez une solution', 'L’ignorez', 'Le chassez'),
      q('Un produit est périmé. Vous…', 'Le retirez', 'Le mettez devant', 'Changez la date'),
      q('La caisse est fausse de 5 cr. Vous…', 'Le signalez', 'Vous taisez', 'Accusez un collègue'),
    ],
  }),
  restaurateur: job('Restaurateur', 'cafe', 'Café Orbite', [85, 125, 180, 260], ['Commis', 'Cuisinier', 'Chef de cuisine', 'Maître restaurateur'], {
    start: 6 * 60, lastArrival: 14 * 60, unit: 'commandes',
    interview: [
      q('Avant de cuisiner, vous…', 'Vous lavez les mains', 'Goûtez tout', 'Allumez la télé'),
      q('Un client signale une allergie. Vous…', 'Vérifiez chaque ingrédient', 'Servez comme d’habitude', 'Riez'),
      q('Le coup de feu arrive. Vous…', 'Organisez les commandes', 'Paniquez', 'Prenez une pause'),
    ],
  }),
};

export const COURSES = {
  securite: { name: 'Brevet de sécurité', sessions: 1, price: 50 },
  code: { name: 'Certificat de programmation', sessions: 2, price: 60 },
  ingenierie: { name: 'Diplôme d’ingénierie', sessions: 3, price: 90 },
  medecine: { name: 'Diplôme de médecine', sessions: 4, price: 100 },
};
export const COURSE_MINUTES = 180;

// cap : clients servis par personne ; unit : prix de vente selon la politique tarifaire.
export const BUSINESSES = {
  cafe: { name: 'Café de quartier', price: 1500, rent: 30, wage: 45, cap: 15, cost: 3, unit: { bas: 6, normal: 8, haut: 11 }, demand: 1 },
  boutique: { name: 'Boutique de mode', price: 2500, rent: 45, wage: 55, cap: 10, cost: 9, unit: { bas: 14, normal: 19, haut: 26 }, demand: 0.7 },
  logiciel: { name: 'Studio de logiciels', price: 4000, rent: 60, wage: 110, cap: 3, cost: 5, unit: { bas: 55, normal: 75, haut: 105 }, demand: 0.15 },
};
export const PRICE_DEMAND = { bas: 1.3, normal: 1, haut: 0.7 };
export const MARKETING = [0, 20, 60];
export const MAX_STAFF = 6;
export const COMPANY_FLOAT = 300;   // trésorerie de départ, comprise dans le prix de création
export const BANKRUPTCY = -300;
