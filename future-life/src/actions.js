// Ce que fait chaque point d'interaction (identifiant défini dans world.js).
import * as S from './sim.js';
import { PRODUCTS, SHELVES, RECIPES, MENU, CARS, CHARGE_PRICE, GYM_PRICE } from './data.js';

const cr = n => `${n} cr`;
const describe = effects => Object.entries(effects).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k}`).join(' · ');

export function createActions(game) {
  const { ui } = game;
  const state = () => game.state;

  // Activité animée : le temps défile et les besoins évoluent progressivement.
  const act = (label, minutes, effects, pose, spot, extra = {}) =>
    game.startActivity({ label, minutes, effects, pose, spot, ...extra });

  const closed = place => {
    if (S.isOpen(place, state().minute)) return false;
    ui.toast('C’est fermé à cette heure-ci.');
    return true;
  };

  const notify = (ok, yes, no = 'Fonds insuffisants.') => { ui.toast(ok ? yes : no); if (ok) game.save(); return ok; };

  // Paiement par carte ou en espèces.
  const payButtons = (amount, label, done) => ['bank', 'cash'].map(method => ({
    label: method === 'bank' ? 'Payer par carte' : 'Payer en espèces',
    sub: `Disponible : ${state()[method]} cr`,
    price: cr(amount),
    disabled: state()[method] < amount,
    onClick: () => { if (S.pay(state(), amount, label, method)) { ui.close(); game.save(); done(); } },
  }));

  function eat(id) {
    const product = PRODUCTS[id];
    S.addItem(state().fridge, id, -1);
    ui.close();
    act(`Vous consommez : ${product.name}`, 15, product.effects, 'eat');
  }

  function fridge() {
    const stored = S.storeGroceries(state());
    if (stored) { ui.toast(`${stored} article(s) rangé(s) au frais.`); game.save(); }
    const entries = Object.entries(state().fridge);
    ui.menu('Réfrigérateur', [
      !entries.length && 'Il est vide. Direction Hyper Néon, ou commandez depuis le smartphone.',
      ...entries.map(([id, q]) => ({ label: `${PRODUCTS[id].name} × ${q}`, sub: describe(PRODUCTS[id].effects), onClick: () => eat(id) })),
    ]);
  }

  // Les meubles haut de gamme amplifient les effets positifs.
  const boosted = (effects, factor = 1) => Object.fromEntries(Object.entries(effects).map(([k, v]) => [k, v > 0 ? Math.round(v * factor) : v]));

  function stove(spot) {
    ui.menu('Cuisiner', RECIPES.map(recipe => ({
      label: recipe.name,
      sub: 'Ingrédients : ' + recipe.needs.map(id => PRODUCTS[id].name).join(', '),
      disabled: !S.canCook(state(), recipe),
      onClick: () => {
        for (const id of recipe.needs) S.addItem(state().fridge, id, -1);
        ui.close();
        act(`Vous préparez et mangez : ${recipe.name}`, 45, boosted(recipe.effects, spot.boost), 'eat', spot);
      },
    })));
  }

  function shelf(id) {
    const s = state();
    if (!s.basket) return ui.toast('Prenez d’abord un panier à l’entrée.');
    const show = () => ui.menu(SHELVES[id], [
      `Total du panier : ${S.basketTotal(s.basket)} cr`,
      ...Object.entries(PRODUCTS).filter(([, p]) => p.shelf === id).flatMap(([pid, p]) => [
        { label: `Ajouter : ${p.name}`, sub: describe(p.effects), price: cr(p.price), onClick: () => { S.addItem(s.basket, pid); show(); } },
        s.basket[pid] && { label: `Retirer : ${p.name} (${s.basket[pid]} dans le panier)`, onClick: () => { S.addItem(s.basket, pid, -1); show(); } },
      ]),
    ]);
    show();
  }

  function checkout() {
    const s = state();
    const total = S.basketTotal(s.basket);
    if (!total) return ui.toast('Votre panier est vide.');
    ui.menu('Caisse', [
      ...Object.entries(s.basket).map(([id, q]) => `${q} × ${PRODUCTS[id].name} — ${q * PRODUCTS[id].price} cr`),
      ...['bank', 'cash'].map(method => ({
        label: method === 'bank' ? 'Payer par carte' : 'Payer en espèces',
        price: cr(total),
        disabled: s[method] < total,
        onClick: () => { ui.close(); notify(S.checkout(s, method), 'Payé ! Rangez vos courses dans le réfrigérateur.'); },
      })),
    ]);
  }

  function atm() {
    const show = () => ui.menu('Distributeur', [
      `Compte : ${state().bank} cr · Portefeuille : ${state().cash} cr`,
      ...[20, 100].map(n => ({ label: `Retirer ${n} cr`, disabled: state().bank < n, onClick: () => { S.withdraw(state(), n); game.save(); show(); } })),
      { label: 'Déposer tout mon liquide', disabled: !state().cash, onClick: () => { S.deposit(state(), state().cash); game.save(); show(); } },
    ]);
    show();
  }

  function cafe() {
    if (closed('cafe')) return;
    ui.menu('Café Orbite', MENU.map(dish => ({
      label: dish.name,
      sub: describe(dish.effects),
      price: cr(dish.price),
      onClick: () => ui.menu(dish.name, payButtons(dish.price, `Café Orbite : ${dish.name}`,
        () => act(`Vous savourez : ${dish.name}`, 30, dish.effects, 'eat'))),
    })));
  }

  function treadmill(spot) {
    if (closed('gym')) return;
    if (state().needs.energie < 20) return ui.toast('Pas assez d’énergie pour le sport.');
    ui.menu('Iron Pulse', payButtons(GYM_PRICE, 'Séance de sport',
      () => act('Séance de sport', 60, { energie: -20, sante: 12, bonheur: 14, hygiene: -30, soif: -15 }, 'exercise', spot)));
  }

  function doctor() {
    ui.menu('Centre médical', [
      `Santé actuelle : ${Math.round(state().needs.sante)} / 100`,
      ...payButtons(60, 'Consultation médicale', () => act('Consultation', 45, { sante: 60 }, 'idle')),
    ]);
  }

  function dealer() {
    if (closed('garage')) return;
    const s = state();
    ui.menu('Auto Quantum', Object.entries(CARS).map(([id, car]) => ({
      label: car.name,
      sub: `${Math.round(car.maxSpeed * 3.6)} km/h · autonomie ${car.range / 1000} km`,
      price: s.cars.includes(id) ? (s.car.id === id ? 'Active' : 'Choisir') : cr(car.price),
      disabled: s.car.id === id || (!s.cars.includes(id) && s.bank < car.price),
      onClick: () => {
        if (!s.cars.includes(id) && !S.buyCar(s, id)) return ui.toast('Fonds insuffisants.');
        game.selectCar(id);
        ui.close();
        notify(true, `${car.name} vous attend devant le garage.`);
      },
    })));
  }

  function charger() {
    if (!game.carNear(52, 51, 9)) return ui.toast('Garez votre voiture près de la borne.');
    const s = state();
    if (s.car.battery > 98) return ui.toast('La batterie est déjà pleine.');
    ui.menu('Borne de recharge', payButtons(CHARGE_PRICE, 'Recharge électrique',
      () => { s.car.battery = 100; ui.toast('Batterie rechargée à 100 %.'); game.save(); }));
  }

  // Activité sur un meuble du logement.
  const use = (label, minutes, effects, pose, extra) => spot => act(label, minutes, boosted(effects, spot.boost), pose, spot, extra);

  const handlers = {
    bed: spot => use('Vous dormez', spot.type === 'bed_king' ? 420 : 480, { sommeil: 100, energie: 95, bonheur: 5 }, 'lie', { asleep: true })(spot),
    shower: use('Douche', 20, { hygiene: 100, bonheur: 5 }, 'wash'),
    sink: use('Brossage de dents', 5, { hygiene: 12, sante: 1 }, 'wash'),
    sofa: use('Détente sur le canapé', 60, { energie: 18, bonheur: 12 }, 'sit'),
    tv: use('Télévision', 90, { bonheur: 24, energie: 6 }, 'sit'),
    computer: use('Jeux vidéo', 90, { bonheur: 32, energie: -6, social: 6 }, 'sit'),
    books: use('Lecture', 60, { bonheur: 14, energie: 4 }, 'idle'),
    speaker: use('Vous dansez', 30, { bonheur: 22, energie: -6 }, 'exercise'),
    window: () => { state().home.shutters = !state().home.shutters; game.home.refresh(state()); game.save(); },
    listing: (_, id) => game.realty.show(id),
    bench: spot => act('Pause au parc', 30, { bonheur: 14, energie: 8, social: 5 }, 'sit', spot),
    fridge: () => fridge(),
    stove: spot => stove(spot),
    baskets: () => {
      if (closed('market')) return;
      if (state().basket) return ui.toast('Vous avez déjà un panier.');
      state().basket = {};
      ui.toast('Panier en main. Choisissez vos produits dans les rayons.');
    },
    shelf: (spot, id) => { if (!closed('market')) shelf(id); },
    checkout: () => { if (!closed('market')) checkout(); },
    atm: () => atm(),
    reception: () => { if (!closed('office')) game.work.offers([], 'office'); },
    work: spot => game.work.atWork(spot),
    hq: spot => game.work.headquarters(spot),
    counter: () => cafe(),
    treadmill: spot => treadmill(spot),
    doctor: () => doctor(),
    dealer: () => dealer(),
    charger: () => charger(),
  };

  const labels = {
    bed: 'Dormir', speaker: 'Mettre de la musique', window: 'Ouvrir / fermer les volets', listing: 'Voir l’annonce', shower: 'Prendre une douche', sink: 'Se brosser les dents', sofa: 'Se détendre',
    tv: 'Regarder la télé', computer: 'Jouer à l’ordinateur', books: 'Lire', bench: 'S’asseoir',
    fridge: 'Ouvrir le réfrigérateur', stove: 'Cuisiner', baskets: 'Prendre un panier', shelf: 'Voir le rayon',
    checkout: 'Passer à la caisse', atm: 'Utiliser le distributeur', reception: 'Parler aux RH', work: 'Travailler / offres d’emploi', hq: 'Gérer mon entreprise',
    counter: 'Commander', treadmill: 'Faire du sport', doctor: 'Consulter un médecin', dealer: 'Voir les véhicules',
    charger: 'Recharger la voiture',
  };

  return {
    label: it => labels[it.id],
    run: it => handlers[it.id](it.id === 'shelf' ? null : it.data, it.data),
  };
}
