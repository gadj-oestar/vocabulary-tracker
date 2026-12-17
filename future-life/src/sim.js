// Règles de la simulation. Aucun accès au DOM ni à la 3D : testable avec Node.
import { NEEDS, PRODUCTS, CARS, DAILY_BILLS, DELIVERY, HOURS, HOMES, FURNITURE, MOVE_FEE, CREDIT, PAINT_PRICE, WALL_COLORS, FLOOR_COLORS } from './data.js';

import { socialNewDay, blank } from './social.js';
import { companyNewDay } from './jobs.js';

export const SAVE_KEY = 'future-life-save';
const clamp = v => Math.max(0, Math.min(100, v));

export function newState() {
  return {
    v: 1,
    day: 1,
    minute: 7 * 60 + 30,
    needs: { faim: 65, soif: 60, sommeil: 80, hygiene: 70, energie: 85, bonheur: 65, sante: 100, social: 55 },
    bank: 800,
    cash: 100,
    debt: 0,
    tx: [],
    fridge: { eau: 2, pomme: 2 },
    basket: null,          // null = pas de panier en main
    bag: {},
    job: null,
    careers: {},
    courses: {},
    company: null,
    lastShiftDay: 0,
    lastStudyDay: 0,
    cars: ['pixel'],
    car: { id: 'pixel', x: 9, z: 17.5, rot: Math.PI / 2, battery: 70 },
    player: { x: 0, z: 1, rot: 0 },
    relations: {},
    gifts: {},
    guests: [],
    messages: [],
    delivery: null,
    home: defaultHome(),
  };
}

// Positions relatives au centre du logement ; q = nombre de quarts de tour.
function defaultHome() {
  const items = [
    ['bed', -5.4, -3.6, 0], ['shower', 5.75, -4.25, 0], ['sink', 3.5, -5, 0], ['fridge', 6.25, -0.75, 3],
    ['stove', 6.25, 1.5, 3], ['sofa', -3.5, 3, 2], ['tv', -3.5, 0, 0], ['computer', 0.25, -4.75, 0], ['bookshelf', -2.25, -5, 0],
  ].map(([type, x, z, q], i) => ({ uid: i + 1, type, x, z, q }));
  return { id: 'studio', owned: [], loan: null, walls: WALL_COLORS['Bleu nuit'], floor: FLOOR_COLORS.Ardoise, shutters: false, items, storage: [], next: items.length + 1 };
}

export function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(SAVE_KEY));
    if (!saved || saved.v !== 1) return null;
    const state = { ...newState(), ...saved };
    // Anciennes sauvegardes : un simple score d'amitié par habitant.
    for (const [name, friendship] of Object.entries(saved.friends || {})) {
      state.relations[name] ||= { ...blank(state.day), friendship };
    }
    delete state.friends;
    // Anciennes sauvegardes : le jour travaillé était rangé dans l'emploi.
    if (state.job?.lastShiftDay !== undefined) {
      state.lastShiftDay = state.job.lastShiftDay;
      delete state.job.lastShiftDay;
    }
    return state;
  } catch {
    return null;
  }
}

export const save = (state, storage) => storage.setItem(SAVE_KEY, JSON.stringify(state));

export const timeLabel = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

export function isOpen(place, minute) {
  if (!HOURS[place]) return true;
  const [open, close] = HOURS[place];
  return minute >= open * 60 && minute < close * 60;
}

export function message(state, from, text) {
  state.messages.unshift({ from, text, day: state.day, minute: Math.floor(state.minute) });
  state.messages.length = Math.min(state.messages.length, 30);
}

export function applyEffects(state, effects, factor = 1) {
  for (const [key, value] of Object.entries(effects)) state.needs[key] = clamp(state.needs[key] + value * factor);
}

function record(state, amount, label) {
  state.tx.unshift({ amount, label, day: state.day });
  state.tx.length = Math.min(state.tx.length, 40);
}

// method : 'bank' (carte) ou 'cash'
export function pay(state, amount, label, method = 'bank') {
  if (state[method] < amount) return false;
  state[method] -= amount;
  record(state, -amount, label);
  return true;
}

export function earn(state, amount, label) {
  state.bank += amount;
  record(state, amount, label);
}

export function withdraw(state, amount) {
  if (state.bank < amount) return false;
  state.bank -= amount;
  state.cash += amount;
  return true;
}

export function deposit(state, amount) {
  if (state.cash < amount) return false;
  state.cash -= amount;
  state.bank += amount;
  return true;
}

// Facture prélevée d'office : ce qui manque devient une dette.
function charge(state, amount, label) {
  const paid = Math.min(state.bank, amount);
  state.bank -= paid;
  state.debt += amount - paid;
  record(state, -paid, label);
}

export function payDebt(state) {
  const amount = Math.min(state.debt, state.bank);
  if (amount <= 0) return 0;
  pay(state, amount, 'Remboursement de dette');
  state.debt -= amount;
  return amount;
}

function newDay(state) {
  state.day += 1;
  charge(state, DAILY_BILLS, 'Factures (énergie, réseau)');
  if (state.day % 7 === 1) weeklyHousing(state);
  socialNewDay(state);
  companyNewDay(state);
}

// Fait avancer le temps de `minutes` minutes de jeu.
export function advance(state, minutes, { asleep = false, comfort = 0 } = {}) {
  let left = minutes;
  while (left > 0) {
    const step = Math.min(left, 10);
    left -= step;
    const hours = step / 60;
    for (const [key, { decay }] of Object.entries(NEEDS)) {
      if (asleep && (key === 'sommeil' || key === 'energie')) continue;
      state.needs[key] = clamp(state.needs[key] - decay * hours * (asleep ? 0.35 : 1));
    }
    const n = state.needs;
    const critical = ['faim', 'soif', 'sommeil'].filter(k => n[k] < 8).length;
    if (critical) n.sante = clamp(n.sante - 5 * critical * hours);
    else if (Math.min(n.faim, n.soif, n.sommeil, n.hygiene) > 40) n.sante = clamp(n.sante + 1.5 * hours);
    if (n.hygiene < 15 || n.social < 15) n.bonheur = clamp(n.bonheur - 2 * hours);

    if (comfort) n.bonheur = clamp(n.bonheur + comfort * 0.25 * hours);

    state.minute += step;
    if (state.minute >= 1440) { state.minute -= 1440; newDay(state); }

    if (state.delivery) {
      state.delivery.left -= step;
      if (state.delivery.left <= 0) {
        for (const id of DELIVERY.items) state.fridge[id] = (state.fridge[id] || 0) + 1;
        state.delivery = null;
        message(state, 'DroneExpress', 'Votre commande est arrivée dans votre réfrigérateur.');
      }
    }
  }
}

export function addItem(map, id, qty = 1) {
  map[id] = (map[id] || 0) + qty;
  if (map[id] <= 0) delete map[id];
}

export const basketTotal = basket => Object.entries(basket || {}).reduce((sum, [id, q]) => sum + PRODUCTS[id].price * q, 0);

export function checkout(state, method) {
  const total = basketTotal(state.basket);
  if (!total || !pay(state, total, 'Supermarché', method)) return false;
  for (const [id, q] of Object.entries(state.basket)) addItem(state.bag, id, q);
  state.basket = null;
  return true;
}

export function storeGroceries(state) {
  const count = Object.values(state.bag).reduce((a, b) => a + b, 0);
  for (const [id, q] of Object.entries(state.bag)) addItem(state.fridge, id, q);
  state.bag = {};
  return count;
}

export const canCook = (state, recipe) => recipe.needs.every(id => state.fridge[id] > 0);

export function buyCar(state, id) {
  if (state.cars.includes(id) || !pay(state, CARS[id].price, CARS[id].name)) return false;
  state.cars.push(id);
  return true;
}

// --- Logement ---
function weeklyHousing(state) {
  const { home } = state;
  if (!home.owned.includes(home.id)) {
    const { rent, name } = HOMES[home.id];
    charge(state, rent, `Loyer (${name})`);
    message(state, 'Régie immobilière', `Loyer de ${rent} cr prélevé.${state.debt ? ` Vous devez encore ${state.debt} cr.` : ''}`);
  }
  if (home.loan) {
    const due = Math.min(home.loan.weekly, home.loan.remaining);
    charge(state, due, 'Crédit immobilier');
    home.loan.remaining -= due;
    if (home.loan.remaining <= 0) {
      home.loan = null;
      message(state, 'Banque de Néo-Kivu', 'Félicitations : votre crédit immobilier est remboursé.');
    }
  }
}

export const comfort = state => Math.min(15, state.home.items.reduce((sum, i) => sum + (FURNITURE[i.type].comfort || 0), 0));

// Emprise au sol d'un meuble (un quart de tour échange largeur et profondeur).
export function footprint(item) {
  const { w, d } = FURNITURE[item.type];
  return item.q % 2 ? { x: item.x, z: item.z, w: d, d: w } : { x: item.x, z: item.z, w, d };
}

const overlaps = (a, b) => Math.abs(a.x - b.x) * 2 < a.w + b.w - 0.01 && Math.abs(a.z - b.z) * 2 < a.d + b.d - 0.01;

export function fits(homeId, items, item) {
  const home = HOMES[homeId];
  const r = footprint(item);
  if (Math.abs(r.x) + r.w / 2 > home.w / 2 - 0.1 || Math.abs(r.z) + r.d / 2 > home.d / 2 - 0.1) return false;
  const flat = !!FURNITURE[item.type].flat;
  // On garde le passage devant la porte d'entrée.
  if (!flat && overlaps(r, { x: 0, z: home.d / 2 - 0.75, w: 3.2, d: 1.5 })) return false;
  return !items.some(other => other.uid !== item.uid && !!FURNITURE[other.type].flat === flat && overlaps(r, footprint(other)));
}

export function placeItem(state, uid, x, z, q) {
  const { home } = state;
  const current = home.items.find(i => i.uid === uid) || home.storage.find(i => i.uid === uid);
  if (!current) return false;
  const next = { uid, type: current.type, x, z, q };
  if (!fits(home.id, home.items, next)) return false;
  home.storage = home.storage.filter(i => i.uid !== uid);
  home.items = [...home.items.filter(i => i.uid !== uid), next];
  return true;
}

export function buyFurniture(state, type) {
  const def = FURNITURE[type];
  if (!pay(state, def.price, def.name)) return null;
  const uid = state.home.next++;
  state.home.storage.push({ uid, type });
  return uid;
}

export function storeItem(state, uid) {
  const { home } = state;
  const item = home.items.find(i => i.uid === uid);
  if (!item) return false;
  home.items = home.items.filter(i => i.uid !== uid);
  home.storage.push({ uid, type: item.type });
  return true;
}

export function sellItem(state, uid) {
  const { home } = state;
  const item = home.items.find(i => i.uid === uid) || home.storage.find(i => i.uid === uid);
  if (!item) return 0;
  home.items = home.items.filter(i => i.uid !== uid);
  home.storage = home.storage.filter(i => i.uid !== uid);
  const value = Math.round(FURNITURE[item.type].price / 2);
  earn(state, value, `Revente : ${FURNITURE[item.type].name}`);
  return value;
}

export function paint(state, surface, color) {
  if (state.home[surface] === color || !pay(state, PAINT_PRICE, 'Peinture')) return false;
  state.home[surface] = color;
  return true;
}

// Change de domicile. Ce qui ne rentre pas dans le nouveau logement part en réserve.
function relocate(state, id) {
  const { home } = state;
  state.guests = [];
  const moving = home.items;
  home.id = id;
  home.items = [];
  for (const item of moving) {
    if (fits(id, home.items, item)) home.items.push(item);
    else home.storage.push({ uid: item.uid, type: item.type });
  }
}

// Toutes les fonctions ci-dessous renvoient null si tout va bien, sinon la raison du refus.
export function rentHome(state, id) {
  if (state.home.id === id) return 'Vous habitez déjà ici.';
  if (state.home.owned.includes(id)) return 'Ce logement est à vous : emménagez directement.';
  const total = HOMES[id].rent + MOVE_FEE;
  if (!pay(state, total, `Première semaine et déménagement (${HOMES[id].name})`)) return 'Fonds insuffisants.';
  relocate(state, id);
  return null;
}

export function buyHome(state, id, credit = false) {
  const { home } = state;
  if (home.owned.includes(id)) return 'Ce logement est déjà à vous.';
  if (credit && !state.job && !state.company) return 'La banque exige un emploi ou une entreprise pour accorder un crédit.';
  if (credit && home.loan) return 'Vous avez déjà un crédit en cours.';
  const price = HOMES[id].price;
  const down = credit ? Math.round(price * CREDIT.down) : price;
  const fee = home.id === id ? 0 : MOVE_FEE;
  if (!pay(state, down + fee, `Achat : ${HOMES[id].name}`)) return 'Fonds insuffisants.';
  home.owned.push(id);
  if (credit) {
    const remaining = Math.round((price - down) * (1 + CREDIT.interest));
    home.loan = { home: id, remaining, weekly: Math.ceil(remaining / CREDIT.weeks) };
  }
  if (home.id !== id) relocate(state, id);
  return null;
}

export function moveHome(state, id) {
  if (state.home.id === id) return 'Vous habitez déjà ici.';
  if (!state.home.owned.includes(id)) return 'Ce logement n’est pas à vous.';
  if (!pay(state, MOVE_FEE, 'Déménagement')) return 'Fonds insuffisants.';
  relocate(state, id);
  return null;
}

// Revente à 80 % du prix, moins le crédit restant sur ce logement.
export function saleValue(state, id) {
  const loan = state.home.loan;
  return Math.round(HOMES[id].price * 0.8) - (loan?.home === id ? loan.remaining : 0);
}

export function sellHome(state, id) {
  const { home } = state;
  if (!home.owned.includes(id)) return 'Ce logement n’est pas à vous.';
  if (home.id === id) return 'Déménagez avant de vendre votre domicile.';
  const value = saleValue(state, id);
  if (value < 0 && !pay(state, -value, `Solde du crédit (${HOMES[id].name})`)) return 'Fonds insuffisants pour solder le crédit.';
  if (value > 0) earn(state, value, `Vente : ${HOMES[id].name}`);
  home.owned = home.owned.filter(h => h !== id);
  if (home.loan?.home === id) home.loan = null;
  return null;
}
