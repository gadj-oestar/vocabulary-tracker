// Règles des carrières et de l'entreprise. Sans DOM ni 3D : testable avec Node.
import { JOBS, COURSES, COURSE_MINUTES, BUSINESSES, PRICE_DEMAND, MARKETING, MAX_STAFF, COMPANY_FLOAT, BANKRUPTCY } from './careers-data.js';
import { ROADS, BLOCKS } from './data.js';
import { pay, earn, message, advance, applyEffects, timeLabel } from './sim.js';

// --- Carrière ---
export const hasCourse = (state, id) => !id || (state.courses[id] || 0) >= COURSES[id].sessions;

export function quit(state) {
  if (!state.job) return;
  const { id, level, good } = state.job;
  state.careers[id] = { level, good };
  state.job = null;
}

// Changer de métier ne fait pas perdre l'ancienneté acquise.
export function hire(state, id) {
  if (!hasCourse(state, JOBS[id].course)) return false;
  quit(state);
  state.job = { id, level: 0, good: 0, ...state.careers[id] };
  return true;
}

export function workStatus(state) {
  if (!state.job) return { ok: false, why: 'Vous n’avez pas encore d’emploi.' };
  const job = JOBS[state.job.id];
  if (state.lastShiftDay === state.day) return { ok: false, why: 'Vous avez déjà travaillé aujourd’hui.' };
  if (state.minute < job.start || state.minute > job.lastArrival) {
    return { ok: false, why: `La prise de poste se fait entre ${timeLabel(job.start)} et ${timeLabel(job.lastArrival)}.` };
  }
  if (state.needs.energie < 15 || state.needs.sommeil < 15) return { ok: false, why: 'Vous êtes trop fatigué pour travailler.' };
  return { ok: true };
}

// performance : 0 à 1
export function finishShift(state, performance) {
  const job = JOBS[state.job.id];
  const level = job.levels[state.job.level];
  const salary = Math.round(level.pay * (0.6 + 0.4 * performance));
  state.lastShiftDay = state.day;
  earn(state, salary, `Salaire (${level.title})`);
  let promoted = null;
  if (performance >= 0.8) state.job.good += 1;
  if (state.job.good >= 3 && state.job.level < job.levels.length - 1) {
    state.job.level += 1;
    state.job.good = 0;
    promoted = job.levels[state.job.level].title;
  }
  return { salary, promoted };
}

// Une séance de formation par jour. Renvoie null si tout va bien.
export function study(state, id) {
  const course = COURSES[id];
  if (hasCourse(state, id)) return 'Vous avez déjà ce diplôme.';
  if (state.lastStudyDay === state.day) return 'Une séance par jour suffit.';
  if (state.needs.energie < 15) return 'Vous êtes trop fatigué pour étudier.';
  if (!pay(state, course.price, course.name)) return 'Fonds insuffisants.';
  state.lastStudyDay = state.day;
  state.courses[id] = (state.courses[id] || 0) + 1;
  applyEffects(state, { energie: -10 });
  advance(state, COURSE_MINUTES);
  return null;
}

// --- Épreuves : cinq petites tâches propres à chaque métier ---
const int = (random, min, max) => min + Math.floor(random() * (max - min + 1));
function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1));
    [copy[i], copy[k]] = [copy[k], copy[i]];
  }
  return copy;
}
const numbers = (question, answer, wrongA, wrongB, unit = '') => [question, `${answer}${unit}`, `${wrongA}${unit}`, `${wrongB}${unit}`];

const CALCULATIONS = {
  bureau: r => { const a = int(r, 3, 14), b = int(r, 2, 9), c = int(r, 1, 20), t = a * b + c; return numbers(`Facture : ${a} unités à ${b} cr, plus ${c} cr de frais. Total ?`, t, t + b, t - a, ' cr'); },
  commercant: r => { const price = int(r, 11, 89), given = price <= 50 ? 50 : 100, back = given - price; return numbers(`Le client doit ${price} cr et donne ${given} cr. Vous rendez…`, back, back + 10, back + 1, ' cr'); },
  developpeur: r => { const n = int(r, 3, 6), k = int(r, 2, 4), sum = k * n * (n + 1) / 2; return numbers(`Que vaut s ?  s = 0 ; pour i de 1 à ${n} : s = s + i × ${k}`, sum, sum - k * n, sum + k); },
  ingenieur: r => { const p = int(r, 2, 9) * 10, h = int(r, 2, 8); return numbers(`Un moteur de ${p} kW tourne ${h} heures. Énergie consommée ?`, p * h, p * h + p, p + h, ' kWh'); },
};

const CASES = {
  medecin: [
    ['Fièvre, toux et courbatures.', 'Grippe', 'Fracture', 'Allergie au pollen'],
    ['Éternuements et yeux qui grattent au parc.', 'Allergie au pollen', 'Appendicite', 'Grippe'],
    ['Douleur vive au poignet après une chute.', 'Fracture possible : imagerie', 'Rhume', 'Indigestion'],
    ['Maux de tête et soif après des heures sans boire.', 'Déshydratation', 'Entorse', 'Allergie'],
    ['Cheville gonflée après une course.', 'Entorse', 'Grippe', 'Otite'],
    ['Douleur à l’oreille et audition réduite.', 'Otite', 'Fracture', 'Insomnie'],
    ['Douleur en bas à droite du ventre et fièvre.', 'Appendicite : urgence', 'Rhume', 'Courbature'],
    ['Nuits blanches répétées et irritabilité.', 'Manque de sommeil', 'Otite', 'Entorse'],
  ],
  restaurateur: [
    ['« Quelque chose de chaud, sans viande, qui réveille. »', 'Un café', 'Un burger', 'Une glace'],
    ['« J’ai très faim et peu de temps. »', 'Un burger synthétique', 'Un verre d’eau', 'Un menu en sept services'],
    ['« On fête ma promotion ! »', 'Le menu du chef', 'Du pain sec', 'Un café à emporter'],
    ['« Je suis allergique aux noix. »', 'Un plat vérifié sans noix', 'Le gâteau aux noix', 'Peu importe'],
    ['« Végétarien, et léger ce midi. »', 'Une salade composée', 'Le burger', 'La protéine frite'],
    ['« Mon plat est froid. »', 'Je le réchauffe tout de suite', 'C’est normal', 'Revenez demain'],
    ['« De l’eau, s’il vous plaît, il fait chaud. »', 'Une carafe d’eau fraîche', 'Un café brûlant', 'La carte des vins'],
  ],
};

export const INCIDENTS = [
  ['Un drone de livraison bloque le trottoir.', 'Le déplacer et prévenir son opérateur', 'Le détruire', 'L’ignorer'],
  ['Deux voisins se disputent une place.', 'Écouter les deux et apaiser', 'Arrêter tout le monde', 'Prendre parti au hasard'],
  ['Un enfant cherche ses parents.', 'Le rassurer et lancer la recherche', 'Lui dire de rentrer seul', 'Continuer la ronde'],
  ['Un habitant signale un sac abandonné.', 'Sécuriser la zone et appeler une équipe', 'L’ouvrir à coups de pied', 'L’emporter chez soi'],
  ['Une personne âgée s’est perdue.', 'La raccompagner', 'Lui donner une amende', 'Faire semblant de ne pas voir'],
  ['Un feu de circulation holographique est en panne.', 'Régler le passage et le signaler', 'Partir en pause', 'Couper le courant du quartier'],
];

// Chaque tâche : { q, options, answer }.
export function makeTasks(jobId, random = Math.random, count = 5) {
  const build = ([question, answer, ...others]) => ({ q: question, answer, options: shuffle([answer, ...others], random) });
  if (CALCULATIONS[jobId]) return Array.from({ length: count }, () => build(CALCULATIONS[jobId](random)));
  return shuffle(CASES[jobId] || INCIDENTS, random).slice(0, count).map(build);
}

// --- Missions de terrain : des points à rejoindre sur les routes ---
const roadPoint = random => ({ x: ROADS[int(random, 0, ROADS.length - 1)], z: BLOCKS[int(random, 0, BLOCKS.length - 1)] });

export function makeMission(kind, from, random = Math.random) {
  let previous = from;
  const next = () => {
    let p;
    do p = roadPoint(random); while (Math.hypot(p.x - previous.x, p.z - previous.z) < 40);
    // Temps accordé, en secondes réelles : distance à parcourir en suivant les rues.
    const limit = Math.round((Math.abs(p.x - previous.x) + Math.abs(p.z - previous.z)) / 8 + 20);
    previous = p;
    return { ...p, limit };
  };
  if (kind === 'patrol') {
    const tasks = makeTasks('policier', random, 3);
    return tasks.map((task, i) => ({ ...next(), label: `Intervention ${i + 1}/3`, task }));
  }
  return [1, 2, 3].flatMap(i => [
    { ...next(), label: `Client ${i}/3 : allez le chercher` },
    { ...next(), label: `Client ${i}/3 : déposez-le`, scored: true },
  ]);
}

// --- Entreprise ---
export function foundCompany(state, type, name) {
  const kind = BUSINESSES[type];
  if (state.company) return 'Vous avez déjà une entreprise.';
  if (!pay(state, kind.price, `Création : ${kind.name}`)) return 'Fonds insuffisants.';
  state.company = {
    type, name: name.trim().slice(0, 30) || kind.name, cash: COMPANY_FLOAT,
    staff: 1, price: 'normal', marketing: 0, reputation: 30, workedDay: 0, last: null,
  };
  return null;
}

export function setStaff(state, delta) {
  const c = state.company;
  c.staff = Math.max(0, Math.min(MAX_STAFF, c.staff + delta));
}
export const setPrice = (state, price) => { if (price in PRICE_DEMAND) state.company.price = price; };
export const setMarketing = (state, amount) => { if (MARKETING.includes(amount)) state.company.marketing = amount; };

export function invest(state, amount) {
  if (!pay(state, amount, `Apport à ${state.company.name}`)) return false;
  state.company.cash += amount;
  return true;
}

export function takeProfit(state, amount) {
  if (amount <= 0 || state.company.cash < amount) return false;
  state.company.cash -= amount;
  earn(state, amount, `Dividendes de ${state.company.name}`);
  return true;
}

export function closeCompany(state) {
  if (state.company.cash > 0) takeProfit(state, state.company.cash);
  state.company = null;
}

// Bilan d'une journée, sans rien modifier.
export function forecast(company, worked) {
  const kind = BUSINESSES[company.type];
  const customers = Math.round((20 + company.reputation * 0.6 + company.marketing * 0.5) * PRICE_DEMAND[company.price] * kind.demand);
  const served = Math.min(customers, (company.staff + (worked ? 1 : 0)) * kind.cap);
  const revenue = served * kind.unit[company.price];
  const costs = kind.rent + company.staff * kind.wage + company.marketing + served * kind.cost;
  return { customers, served, revenue, costs, profit: revenue - costs };
}

// Appelé à chaque nouveau jour : bilan de la veille.
export function companyNewDay(state) {
  const c = state.company;
  if (!c) return;
  const yesterday = state.day - 1;
  const worked = c.workedDay === yesterday;
  const day = forecast(c, worked);
  c.cash += day.profit;
  c.last = { day: yesterday, ...day };
  let change = day.served < day.customers ? -2 : 1;
  change += c.price === 'bas' ? 1 : c.price === 'haut' ? -1 : 0;
  if (worked) change += 3;
  c.reputation = Math.max(0, Math.min(100, c.reputation + change));
  if (c.cash < BANKRUPTCY) {
    message(state, 'Tribunal de commerce', `${c.name} est en faillite et ferme ses portes.`);
    state.company = null;
  }
}

export function manageDay(state) {
  if (!state.company) return 'Vous n’avez pas d’entreprise.';
  if (state.lastShiftDay === state.day) return 'Vous avez déjà travaillé aujourd’hui.';
  if (state.needs.energie < 15 || state.needs.sommeil < 15) return 'Vous êtes trop fatigué pour travailler.';
  if (state.minute > 14 * 60 || state.minute < 6 * 60) return 'Une journée de direction commence entre 06:00 et 14:00.';
  return null;
}

export function finishManaging(state) {
  state.lastShiftDay = state.day;
  if (state.company) state.company.workedDay = state.day;
}
