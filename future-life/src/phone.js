// Le smartphone et ses applications.
import * as S from './sim.js';
import { HOMES, DAILY_BILLS, TAXI_PRICE, DELIVERY, PRODUCTS } from './data.js';
import { JOBS } from './careers-data.js';

export function createPhone(game) {
  const { ui, world } = game;
  const state = () => game.state;
  const back = { label: '← Accueil', onClick: () => home() };
  const app = (title, items) => ui.menu(title, [...items, back]);

  const apps = {
    '🏦 Banque': () => app('Banque', [
      `Compte : ${state().bank} cr · Liquide : ${state().cash} cr · Dette : ${state().debt} cr`,
      state().debt > 0 && { label: 'Rembourser ma dette', disabled: !state().bank, onClick: () => { S.payDebt(state()); game.save(); apps['🏦 Banque'](); } },
      ...state().tx.slice(0, 10).map(t => `Jour ${t.day} · ${t.amount > 0 ? '+' : ''}${t.amount} cr · ${t.label}`),
    ]),
    '🗺️ GPS': () => app('GPS', Object.entries(world.places).map(([id, p]) => ({
      label: p.name,
      price: `${Math.round(Math.hypot(p.x - game.position().x, p.z - game.position().z))} m`,
      onClick: () => { game.target = { id, ...p }; ui.close(); ui.toast(`Itinéraire : ${p.name} (point rouge sur la carte).`); },
    }))),
    '🚕 Taxi': () => app('Taxi autonome', [
      `Course à prix fixe : ${TAXI_PRICE} cr, prélevés sur le compte.`,
      ...Object.values(world.places).map(p => ({
        label: p.name,
        disabled: state().bank < TAXI_PRICE || game.driving || !!game.mission,
        onClick: () => {
          if (!S.pay(state(), TAXI_PRICE, 'Taxi')) return;
          ui.close();
          game.teleport(p.x, p.z);
          S.advance(state(), 15);
          game.save();
        },
      })),
    ]),
    '💼 Emploi': () => game.work.offers([back]),
    '🏢 Entreprise': () => game.work.company([back]),
    '🍜 Repas': () => app('Livraison par drone', [
      `Contenu : ${DELIVERY.items.map(id => PRODUCTS[id].name).join(' + ')}. Livré au réfrigérateur en ${DELIVERY.minutes} minutes.`,
      {
        label: state().delivery ? 'Commande en route…' : 'Commander',
        price: `${DELIVERY.price} cr`,
        disabled: !!state().delivery || state().bank < DELIVERY.price,
        onClick: () => {
          if (!S.pay(state(), DELIVERY.price, 'Livraison')) return;
          state().delivery = { left: DELIVERY.minutes };
          ui.close(); ui.toast('Commande passée.'); game.save();
        },
      },
    ]),
    '💬 Messages': () => app('Messages', [
      !state().messages.length && 'Aucun message.',
      ...state().messages.map(m => `${m.from} (J${m.day}, ${S.timeLabel(m.minute)}) : ${m.text}`),
    ]),
    '👥 Contacts': () => game.social.contacts([back]),
    '🎁 Cadeaux': () => game.social.gifts([back]),
    '🏠 Logement': () => game.realty.list([back]),
    '🛒 Meubles': () => game.build.catalog(() => ui.toast('Livré dans votre réserve. Chez vous, touche B pour le placer.')),
    '📅 Agenda': () => app('Agenda', [
      `Aujourd’hui : jour ${state().day}.`,
      `Prochaine échéance logement : début du jour ${Math.floor((state().day - 1) / 7) * 7 + 8}.`,
      !state().home.owned.includes(state().home.id) && `Loyer : ${HOMES[state().home.id].rent} cr par semaine.`,
      state().home.loan && `Crédit : ${state().home.loan.weekly} cr par semaine (${state().home.loan.remaining} cr restants).`,
      `Factures : ${DAILY_BILLS} cr chaque jour à minuit.`,
      state().job && `Travail : arrivée entre ${S.timeLabel(JOBS[state().job.id].start)} et ${S.timeLabel(JOBS[state().job.id].lastArrival)} (${state().lastShiftDay === state().day ? 'fait aujourd’hui' : 'à faire'}).`,
      game.mission && { label: 'Abandonner la mission en cours', onClick: () => { game.mission = null; ui.close(); ui.toast('Service abandonné, sans salaire.'); } },
      'Horaires : Hyper Néon 7h–22h · Café 6h–23h · NovaCorp 7h–19h · Garage 7h–21h.',
    ]),
  };

  const home = () => ui.menu('Smartphone', [ui.grid(Object.entries(apps).map(([label, onClick]) => ({ label, onClick })))]);
  return home;
}
