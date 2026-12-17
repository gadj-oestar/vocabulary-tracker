// Règles des relations. Sans DOM ni 3D : testable avec Node.
import { PEOPLE, PRODUCTS, GIFTS, HOMES, WEDDING_PRICE, DIVORCE_PRICE, SPOUSE_SHARE } from './data.js';
import { pay, earn, message, addItem, applyEffects } from './sim.js';

const clamp = v => Math.max(0, Math.min(100, v));
export const personOf = name => PEOPLE.find(p => p.name === name);
export const nowOf = state => state.day * 1440 + state.minute;

export const blank = day => ({ friendship: 0, romance: 0, status: null, last: day, day: 0, count: 0, mood: null, known: [], gifted: 0, kissed: 0, helped: 0, helpDay: -9 });

export function rel(state, name) {
  return state.relations[name] ||= blank(state.day);
}
// Lecture seule : ne crée pas de contact.
export const peek = (state, name) => state.relations[name] || blank(state.day);

export const partnerOf = state => Object.keys(state.relations).find(n => state.relations[n].status) || null;

export function relationLabel(r) {
  if (r.status === 'married') return 'Votre conjoint·e';
  if (r.status === 'couple') return 'En couple avec vous';
  return r.friendship >= 60 ? 'Ami proche' : r.friendship >= 25 ? 'Ami' : r.friendship > 0 ? 'Connaissance' : 'Inconnu';
}

// Que fait cet habitant à cette heure ?
const LEISURE = ['park', 'cafe', 'market', 'gym'];
export function routine(npc, minute) {
  const h = minute / 60;
  if (h < 7 || h >= 23) return { where: 'home', label: 'dort' };
  if (h >= 8 && h < 12) return { where: npc.work, label: 'travaille' };
  if (h >= 12 && h < 14) return { where: 'cafe', label: 'déjeune' };
  if (h >= 14 && h < 18) return { where: npc.work, label: 'travaille' };
  if (h >= 18 && h < 21) return { where: LEISURE[(npc.index + 1) % LEISURE.length], label: 'sort' };
  return { where: 'home', label: 'rentre' };
}
export const routineOf = (name, minute) => routine({ ...personOf(name), index: PEOPLE.findIndex(p => p.name === name) }, minute);

// Humeur du jour : stable dans la journée, différente d'un habitant à l'autre.
const MOODS = ['heureux', 'neutre', 'neutre', 'stressé', 'triste'];
export function moodOf(state, name) {
  const r = peek(state, name);
  if (r.mood?.day === state.day) return r.mood.value;
  let hash = state.day * 31;
  for (const c of name) hash = (hash * 17 + c.charCodeAt(0)) % 9973;
  return MOODS[hash % MOODS.length];
}

// Au-delà de quatre échanges dans la journée, on n'avance presque plus.
function gain(state, name, friendship, romance = 0) {
  const r = rel(state, name);
  if (r.day !== state.day) { r.day = state.day; r.count = 0; }
  r.last = state.day;
  r.count += 1;
  const tired = r.count > 4;
  r.friendship = clamp(r.friendship + (tired && friendship > 0 ? 1 : friendship));
  r.romance = clamp(r.romance + (tired && romance > 0 ? 1 : romance));
  return tired;
}

const social = state => applyEffects(state, { social: 10, bonheur: 2 });

export function chat(state, name, topic) {
  const p = personOf(name);
  const liked = p.likes.includes(topic), disliked = p.dislike === topic;
  const tired = gain(state, name, liked ? 10 : disliked ? -3 : 5);
  const r = rel(state, name);
  if ((liked || disliked) && !r.known.includes(topic)) r.known.push(topic);
  social(state);
  if (tired) return 'On a déjà beaucoup parlé aujourd’hui…';
  return liked ? 'Oh, j’adore ce sujet !' : disliked ? 'Franchement, ce n’est pas mon truc.' : 'Intéressant, raconte encore.';
}

export function compliment(state, name) {
  const low = ['stressé', 'triste'].includes(moodOf(state, name));
  const tired = gain(state, name, low ? 7 : 4);
  social(state);
  return tired ? 'Tu vas me faire rougir pour de bon.' : low ? 'Merci… j’en avais vraiment besoin.' : 'C’est gentil, merci.';
}

export function joke(state, name) {
  const mood = moodOf(state, name);
  const good = mood === 'heureux' || (mood === 'neutre' && personOf(name).trait !== 'grincheux');
  gain(state, name, good ? 8 : -4);
  social(state);
  return good ? 'Haha ! Celle-là, je la garde.' : 'Pas maintenant, vraiment.';
}

export function mock(state, name) {
  gain(state, name, -15, -20);
  rel(state, name).mood = { day: state.day, value: 'fâché' };
  return 'C’était méchant.';
}

export function apologize(state, name) {
  gain(state, name, 6);
  rel(state, name).mood = { day: state.day, value: 'neutre' };
  return 'Bon… n’en parlons plus.';
}

export function buyGift(state, id) {
  if (!pay(state, GIFTS[id].price, GIFTS[id].name)) return false;
  addItem(state.gifts, id);
  return true;
}

export function gift(state, name, id) {
  if (!state.gifts[id]) return null;
  if (id === 'bague') return 'Une bague ? Cela se demande autrement…';
  const r = rel(state, name);
  if (r.gifted === state.day) return 'Un cadeau par jour, c’est déjà beaucoup !';
  r.gifted = state.day;
  addItem(state.gifts, id, -1);
  const favorite = personOf(name).gift === id;
  gain(state, name, favorite ? 18 : 7, r.status || r.romance > 0 ? (favorite ? 10 : 4) : 0);
  return favorite ? 'Mon cadeau préféré ! Comment tu as su ?' : 'Merci, c’est une belle attention.';
}

// Si vous avez déjà quelqu'un, les rumeurs circulent.
export function flirt(state, name, random = Math.random) {
  const r = rel(state, name);
  const partner = partnerOf(state);
  if (partner && partner !== name && random() < 0.35) {
    const other = rel(state, partner);
    other.romance = clamp(other.romance - 25);
    other.friendship = clamp(other.friendship - 10);
    message(state, partner, `On m’a dit que tu flirtais avec ${name}. Il faut qu’on parle.`);
  }
  if (r.friendship < 35) { gain(state, name, -5); return 'Euh… on se connaît à peine.'; }
  if (['fâché', 'triste'].includes(moodOf(state, name))) { gain(state, name, -3); return 'Ce n’est pas le moment.'; }
  gain(state, name, 2, 9);
  social(state);
  return r.romance >= 55 ? 'Tu me plais beaucoup, tu sais.' : 'Tiens, tiens… tu as du charme.';
}

export function coupleRefusal(state, name) {
  const r = peek(state, name), partner = partnerOf(state);
  if (partner) return `Vous êtes déjà engagé·e avec ${partner}.`;
  if (r.friendship < 50 || r.romance < 55) return 'Il faut 50 d’amitié et 55 de romance.';
  return moodOf(state, name) === 'fâché' ? 'Pas tant que la dispute dure.' : null;
}

export function askCouple(state, name) {
  const refusal = coupleRefusal(state, name);
  if (refusal) return refusal;
  rel(state, name).status = 'couple';
  rel(state, name).last = state.day;
  applyEffects(state, { bonheur: 30, social: 20 });
  return 'Oui ! J’espérais que tu demandes.';
}

export function proposalRefusal(state, name) {
  const r = peek(state, name);
  if (r.status !== 'couple') return 'Il faut d’abord être en couple.';
  if (r.romance < 80) return 'Il faut 80 de romance.';
  if (!state.gifts.bague) return 'Il faut une bague (application Cadeaux).';
  if (state.bank < WEDDING_PRICE) return `La cérémonie coûte ${WEDDING_PRICE} cr.`;
  return null;
}

export function propose(state, name) {
  const refusal = proposalRefusal(state, name);
  if (refusal) return refusal;
  pay(state, WEDDING_PRICE, 'Cérémonie de mariage');
  addItem(state.gifts, 'bague', -1);
  rel(state, name).status = 'married';
  rel(state, name).last = state.day;
  applyEffects(state, { bonheur: 50, social: 40 });
  message(state, name, 'Mille fois oui. J’emménage chez toi dès ce soir.');
  return 'Oui, je le veux !';
}

export function kiss(state, name) {
  const r = rel(state, name);
  if (!r.status) return null;
  if (r.kissed === state.day) return 'Encore ? Garde-en pour demain.';
  r.kissed = state.day;
  gain(state, name, 1, 6);
  applyEffects(state, { bonheur: 10, social: 8 });
  return 'Je suis bien avec toi.';
}

export function breakUp(state, name) {
  const r = rel(state, name);
  if (r.status === 'married' && !pay(state, DIVORCE_PRICE, 'Divorce')) return `Le divorce coûte ${DIVORCE_PRICE} cr.`;
  r.status = null;
  r.romance = 0;
  r.friendship = clamp(r.friendship - 30);
  state.guests = state.guests.filter(g => g.name !== name);
  applyEffects(state, { bonheur: -30 });
  return 'D’accord. Prends soin de toi.';
}

// --- Services : chaque habitant poursuit un projet en trois étapes ---
export function requestOf(state, name) {
  const r = peek(state, name), p = personOf(name);
  if (r.friendship < 15 || r.helped >= p.requests.length || state.day - r.helpDay < 2) return null;
  return p.requests[r.helped];
}

export function canHelp(state, request) {
  if (request.type === 'item') return state.fridge[request.item] > 0;
  if (request.type === 'money') return state.bank >= request.amount;
  return state.needs.energie >= 20;
}

export const requestCost = request => request.type === 'item' ? `1 × ${PRODUCTS[request.item].name} (réfrigérateur)`
  : request.type === 'money' ? `${request.amount} cr` : `${request.minutes} minutes`;

export function help(state, name) {
  const request = requestOf(state, name);
  if (!request || !canHelp(state, request)) return null;
  if (request.type === 'item') addItem(state.fridge, request.item, -1);
  if (request.type === 'money') pay(state, request.amount, `Coup de pouce à ${name}`);
  if (request.type === 'time') applyEffects(state, { energie: -10 });
  const r = rel(state, name), p = personOf(name);
  r.helped += 1;
  r.helpDay = state.day;
  r.last = state.day;
  r.friendship = clamp(r.friendship + 15);
  applyEffects(state, { bonheur: 8, social: 10 });
  if (r.helped < p.requests.length) return { done: false, text: 'Merci, ça m’avance vraiment.' };
  r.friendship = clamp(r.friendship + 20);
  earn(state, 300, `Remerciement de ${name}`);
  message(state, name, `J’ai réussi à ${p.goal}. Sans toi, rien du tout. Voici 300 cr !`);
  return { done: true, text: 'On l’a fait !' };
}

// --- Visites et fêtes ---
export function inviteRefusal(state, name) {
  const r = peek(state, name);
  if (state.guests.some(g => g.name === name)) return 'est déjà chez vous';
  if (r.status === 'married') return null;
  if (r.friendship < 25) return 'ne vous connaît pas assez';
  if (moodOf(state, name) === 'fâché') return 'vous en veut encore';
  const { label } = routineOf(name, state.minute);
  return label === 'dort' ? 'dort' : label === 'travaille' ? 'travaille' : null;
}

export function invite(state, name, duration = 180) {
  if (inviteRefusal(state, name)) return false;
  state.guests.push({ name, until: nowOf(state) + duration });
  rel(state, name).last = state.day;
  return true;
}

export const partyPrice = count => 40 + 8 * count;

export function startParty(state, names) {
  const capacity = HOMES[state.home.id].guests;
  if (!names.length) return { refusal: 'Choisissez au moins un invité.' };
  if (names.length > capacity) return { refusal: `Ce logement accueille ${capacity} invités au maximum.` };
  const came = names.filter(n => state.guests.some(g => g.name === n) || !inviteRefusal(state, n));
  if (!came.length) return { refusal: 'Personne n’est disponible à cette heure.' };
  if (!pay(state, partyPrice(came.length), 'Soirée à la maison')) return { refusal: 'Fonds insuffisants.' };
  state.guests = state.guests.filter(g => !came.includes(g.name));
  for (const name of came) {
    state.guests.push({ name, until: nowOf(state) + 300 });
    const r = rel(state, name);
    r.last = state.day;
    r.friendship = clamp(r.friendship + 8);
    if (r.status) r.romance = clamp(r.romance + 6);
  }
  return { came };
}

// Ceux qui sont chez vous : invités en cours de visite et conjoint rentré pour la nuit.
export function atYourPlace(state, name) {
  if (state.guests.some(g => g.name === name && g.until > nowOf(state))) return true;
  return state.relations[name]?.status === 'married' && routineOf(name, state.minute).where === 'home';
}

// Appelé à chaque nouveau jour : les relations négligées s'abîment.
export function socialNewDay(state) {
  for (const [name, r] of Object.entries(state.relations)) {
    const away = state.day - r.last;
    if (away > 3) r.friendship = Math.max(Math.min(r.friendship, 10), r.friendship - 2);
    if (r.status && away > 2) r.romance = clamp(r.romance - 5);
    if (r.status === 'couple' && r.romance < 25) {
      r.status = null;
      message(state, name, 'Je préfère qu’on arrête. On ne se voit plus.');
    } else if (r.status === 'married' && r.romance < 15) {
      r.status = null;
      message(state, name, 'J’ai déposé les papiers du divorce. Je retourne chez moi.');
    } else if (r.status === 'married' && state.day % 7 === 1) {
      earn(state, SPOUSE_SHARE, `Participation de ${name}`);
    }
  }
  state.guests = state.guests.filter(g => g.until > nowOf(state));
}

// --- Dialogues ---
const TRAIT_LINES = {
  joyeux: 'Quelle belle journée à Néo-Kivu, non ?',
  curieux: 'Tu sais ce qu’ils construisent à l’est ? Moi je veux savoir.',
  énergique: 'J’ai déjà couru dix kilomètres ce matin !',
  calme: 'Prends ton temps. La ville ne va pas s’envoler.',
  timide: 'Oh… euh, salut.',
  drôle: 'Mon robot ménager a demandé une augmentation.',
  ambitieux: 'Dans un an, je dirige mon propre étage.',
  rêveur: 'Un jour j’irai vivre parmi les étoiles.',
  grincheux: 'Les drones de livraison, ça fait un bruit…',
};
const MOOD_LINES = {
  heureux: 'Je suis d’excellente humeur aujourd’hui.',
  stressé: 'Désolé, je cours partout, c’est la folie.',
  triste: 'Pas ma meilleure journée…',
  fâché: 'Qu’est-ce que tu veux encore ?',
};

export function dialogue(state, name) {
  const r = peek(state, name), p = personOf(name), mood = moodOf(state, name);
  if (mood === 'fâché') return MOOD_LINES.fâché;
  const hello = r.status === 'married' ? 'Te voilà, mon amour.' : r.status === 'couple' ? 'Tu m’as manqué.'
    : r.friendship >= 60 ? 'J’avais justement envie de te voir.' : r.friendship >= 25 ? 'Content de te revoir.' : '';
  const project = r.friendship >= 25 && r.helped < p.requests.length && (state.day + p.age) % 2 === 0;
  const body = MOOD_LINES[mood] || (project ? `Tu sais, je rêve de ${p.goal}.` : TRAIT_LINES[p.trait]);
  return `${hello} ${body}`.trim();
}
