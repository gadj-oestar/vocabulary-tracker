// Agence immobilière : louer, acheter, emménager, vendre.
import * as S from './sim.js';
import { HOMES, MOVE_FEE, CREDIT } from './data.js';

export function createRealty(game) {
  const { ui, world } = game;
  const state = () => game.state;

  const status = id => state().home.id === id
    ? (state().home.owned.includes(id) ? 'Chez vous (propriétaire)' : 'Chez vous (locataire)')
    : state().home.owned.includes(id) ? 'Vous appartient' : 'Disponible';

  // Applique une transaction ; après un déménagement, on arrive chez soi.
  function deal(action, success) {
    const before = state().home.id;
    const refusal = action();
    if (refusal) return ui.toast(refusal);
    game.home.refresh(state());
    ui.close();
    if (state().home.id !== before) {
      const h = HOMES[state().home.id];
      game.teleport(h.x, h.z + h.d / 2 - 1.5);
      S.advance(state(), 120);
      if (state().home.storage.length) ui.toast(`${state().home.storage.length} meuble(s) en réserve : touche B pour les placer.`);
    }
    ui.toast(success);
    game.save();
  }

  function show(id) {
    const info = HOMES[id];
    const { owned, loan, id: current } = state().home;
    const mine = owned.includes(id), here = current === id;
    const down = Math.round(info.price * CREDIT.down);
    const weekly = Math.ceil(Math.round((info.price - down) * (1 + CREDIT.interest)) / CREDIT.weeks);
    const fee = here ? 0 : MOVE_FEE;
    ui.menu(info.name, [
      `${info.kind} · ${info.w} × ${info.d} m · ${status(id)}`,
      loan?.home === id && `Crédit : ${loan.remaining} cr restants, ${loan.weekly} cr par semaine.`,
      !here && !mine && {
        label: 'Louer et emménager',
        sub: `Loyer ${info.rent} cr par semaine. Première semaine + déménagement maintenant.`,
        price: `${info.rent + MOVE_FEE} cr`,
        onClick: () => deal(() => S.rentHome(state(), id), `Bienvenue chez vous : ${info.name}.`),
      },
      !mine && {
        label: 'Acheter comptant',
        price: `${info.price + fee} cr`,
        onClick: () => deal(() => S.buyHome(state(), id), `${info.name} est à vous !`),
      },
      !mine && {
        label: 'Acheter à crédit',
        sub: `Apport ${down} cr, puis ${weekly} cr par semaine pendant ${CREDIT.weeks} semaines. Emploi exigé.`,
        price: `${down + fee} cr`,
        onClick: () => deal(() => S.buyHome(state(), id, true), `${info.name} est à vous !`),
      },
      mine && !here && {
        label: 'Emménager',
        price: `${MOVE_FEE} cr`,
        onClick: () => deal(() => S.moveHome(state(), id), `Bienvenue chez vous : ${info.name}.`),
      },
      mine && !here && {
        label: 'Vendre',
        sub: '80 % du prix, moins le crédit restant.',
        price: `${S.saleValue(state(), id)} cr`,
        onClick: () => deal(() => S.sellHome(state(), id), `${info.name} a été vendu.`),
      },
      { label: 'Guider (GPS)', onClick: () => { game.target = { id, ...world.places[id] }; ui.close(); } },
      { label: '← Toutes les annonces', onClick: () => list() },
    ]);
  }

  function list(extra = []) {
    ui.menu('Immobilier', [
      ...Object.entries(HOMES).map(([id, info]) => ({
        label: info.name,
        sub: `${info.kind} · ${status(id)}`,
        price: `${info.rent} cr/sem.`,
        onClick: () => show(id),
      })),
      ...extra,
    ]);
  }

  return { show, list };
}
