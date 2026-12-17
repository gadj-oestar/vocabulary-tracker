// Menus des relations : conversation, contacts, cadeaux et soirées.
import * as S from './sim.js';
import * as R from './social.js';
import { TOPICS, GIFTS, HOMES, PEOPLE, PRODUCTS, DIVORCE_PRICE, WEDDING_PRICE } from './data.js';

export function createSocial(game) {
  const { ui, world } = game;
  const state = () => game.state;
  const npcOf = name => game.people.find(p => p.name === name);
  const status = name => {
    const r = R.peek(state(), name);
    return `${R.relationLabel(r)} · Amitié ${Math.round(r.friendship)}/100 · Romance ${Math.round(r.romance)}/100 · Humeur : ${R.moodOf(state(), name)}`;
  };
  const release = name => () => { const npc = npcOf(name); if (npc) npc.busy = false; };

  // Conversation en face à face : le menu se rouvre avec la réponse.
  function talk(name, said) {
    const s = state();
    const r = R.peek(s, name);
    const npc = npcOf(name);
    if (npc) npc.busy = true;
    // Un échange : la règle s'applique, le temps passe, la réponse s'affiche.
    const say = (action, minutes = 10) => () => {
      const reply = action();
      S.advance(s, minutes);
      game.save();
      talk(name, reply);
    };
    const request = R.requestOf(s, name);
    const guest = R.atYourPlace(s, name) && game.atHome();
    const food = Object.keys(s.fridge).find(id => PRODUCTS[id].effects.faim);
    ui.menu(`${name}, ${R.personOf(name).age} ans`, [
      status(name),
      `« ${said || R.dialogue(s, name)} »`,
      { label: 'Discuter de…', onClick: () => topics(name) },
      { label: 'Complimenter', onClick: say(() => R.compliment(s, name)) },
      { label: 'Plaisanter', onClick: say(() => R.joke(s, name)) },
      request && {
        label: 'Rendre service',
        sub: `« ${request.text} »`,
        price: R.requestCost(request),
        disabled: !R.canHelp(s, request),
        onClick: say(() => R.help(s, name).text, request.minutes || 10),
      },
      { label: 'Offrir un cadeau', onClick: () => giving(name) },
      r.friendship >= 25 && { label: 'Flirter', onClick: say(() => R.flirt(s, name)) },
      !r.status && r.romance >= 30 && {
        label: 'Proposer de se mettre en couple',
        sub: R.coupleRefusal(s, name),
        disabled: !!R.coupleRefusal(s, name),
        onClick: say(() => R.askCouple(s, name)),
      },
      r.status === 'couple' && {
        label: 'Demander en mariage',
        sub: R.proposalRefusal(s, name) || `Cérémonie : ${WEDDING_PRICE} cr`,
        disabled: !!R.proposalRefusal(s, name),
        onClick: say(() => R.propose(s, name), 120),
      },
      r.status && { label: 'Embrasser', onClick: say(() => R.kiss(s, name), 5) },
      !guest && r.friendship >= 25 && { label: 'Inviter chez moi', onClick: () => inviteHome(name) },
      guest && world.interactables.some(i => i.id === 'tv') && {
        label: 'Regarder un film ensemble',
        onClick: () => together(name, 'Film à deux', 110, { bonheur: 25, social: 25 }, 8),
      },
      guest && {
        label: 'Partager un repas',
        sub: food ? `Utilise : ${PRODUCTS[food].name}` : 'Il n’y a rien à manger au réfrigérateur.',
        disabled: !food,
        onClick: () => {
          S.addItem(s.fridge, food, -1);
          together(name, 'Repas partagé', 45, { ...PRODUCTS[food].effects, social: 25, bonheur: 12 }, 10);
        },
      },
      guest && r.status !== 'married' && { label: 'Raccompagner à la porte', onClick: () => { s.guests = s.guests.filter(g => g.name !== name); ui.close(); game.save(); } },
      R.moodOf(s, name) === 'fâché' && { label: 'S’excuser', onClick: say(() => R.apologize(s, name)) },
      { label: 'Se moquer', sub: 'Détériore la relation', onClick: say(() => R.mock(s, name)) },
      r.status && {
        label: r.status === 'married' ? `Divorcer (${DIVORCE_PRICE} cr)` : 'Rompre',
        onClick: () => ui.menu('Vraiment ?', [
          `Mettre fin à votre relation avec ${name} ?`,
          { label: 'Oui, c’est fini', onClick: say(() => R.breakUp(s, name)) },
          { label: 'Non, revenir', primary: true, onClick: () => talk(name) },
        ], { closed: release(name) }),
      },
    ], { closed: release(name) });
  }

  function topics(name) {
    const r = R.peek(state(), name), p = R.personOf(name);
    ui.menu(`Parler avec ${name}`, [
      ...Object.entries(TOPICS).map(([id, label]) => ({
        label,
        price: r.known.includes(id) ? (p.likes.includes(id) ? '♥ aime' : '✕ n’aime pas') : '',
        onClick: () => { const reply = R.chat(state(), name, id); S.advance(state(), 15); game.save(); talk(name, reply); },
      })),
      { label: '← Retour', onClick: () => talk(name) },
    ], { closed: release(name) });
  }

  function giving(name) {
    const owned = Object.entries(state().gifts);
    ui.menu(`Un cadeau pour ${name}`, [
      !owned.length && 'Vous n’avez aucun cadeau. Achetez-en dans l’application « Cadeaux ».',
      ...owned.map(([id, q]) => ({ label: `${GIFTS[id].name} × ${q}`, onClick: () => { const reply = R.gift(state(), name, id); game.save(); talk(name, reply); } })),
      { label: '← Retour', onClick: () => talk(name) },
    ], { closed: release(name) });
  }

  // Activité commune avec un invité.
  function together(name, label, minutes, effects, friendship) {
    ui.close();
    const sofa = world.interactables.find(i => i.id === 'sofa');
    game.startActivity({
      label: `${label} avec ${name}`, minutes, effects, pose: 'sit', spot: sofa?.data,
      done: () => {
        const r = R.rel(state(), name);
        r.friendship = Math.min(100, r.friendship + friendship);
        if (r.status) r.romance = Math.min(100, r.romance + friendship);
        r.last = state().day;
      },
    });
  }

  function inviteHome(name) {
    if (!game.atHome()) return ui.toast('Rentrez d’abord chez vous pour recevoir quelqu’un.');
    const refusal = R.inviteRefusal(state(), name);
    if (refusal) return ui.toast(`${name} ${refusal}.`);
    R.invite(state(), name);
    S.advance(state(), 20);
    game.save();
    ui.close();
    ui.toast(`${name} arrive chez vous.`);
  }

  function contacts(extra = []) {
    const s = state();
    const known = Object.keys(s.relations).sort((a, b) => s.relations[b].friendship - s.relations[a].friendship);
    ui.menu('Contacts', [
      !known.length && 'Parlez à des habitants dans la rue pour les ajouter.',
      known.length > 0 && { label: '🎉 Organiser une soirée', primary: true, onClick: () => party() },
      ...known.map(name => ({
        label: name,
        sub: `${R.relationLabel(R.peek(s, name))} · en ce moment : ${R.atYourPlace(s, name) ? 'chez vous' : R.routineOf(name, s.minute).label}`,
        price: `${Math.round(R.peek(s, name).friendship)}/100`,
        onClick: () => contact(name, extra),
      })),
      ...extra,
    ]);
  }

  function contact(name, extra) {
    const s = state(), r = R.peek(s, name), p = R.personOf(name);
    const now = R.routineOf(name, s.minute);
    const request = R.requestOf(s, name);
    ui.menu(name, [
      status(name),
      `${p.age} ans · tempérament ${p.trait}`,
      `Aime : ${p.likes.filter(t => r.known.includes(t)).map(t => TOPICS[t]).join(', ') || '?'} · N’aime pas : ${r.known.includes(p.dislike) ? TOPICS[p.dislike] : '?'}`,
      `Projet : ${p.goal} (${r.helped}/${p.requests.length})`,
      request && `Besoin d’aide : « ${request.text} » (à régler en face à face).`,
      {
        label: 'Appeler', disabled: r.friendship < 25 && !r.status,
        onClick: () => {
          if (now.label === 'dort') return ui.toast(`${name} dort et ne répond pas.`);
          const reply = R.compliment(s, name);
          S.advance(s, 20); game.save(); ui.close(); ui.toast(`${name} : « ${reply} »`);
        },
      },
      { label: 'Inviter chez moi', onClick: () => inviteHome(name) },
      {
        label: 'Retrouver (GPS)',
        onClick: () => {
          const npc = npcOf(name);
          if (!npc.visible) return ui.toast(`${name} est à la maison.`);
          game.target = { id: name, name, x: npc.x, z: npc.z };
          ui.close();
        },
      },
      { label: '← Contacts', onClick: () => contacts(extra) },
    ]);
  }

  function party(chosen = new Set()) {
    if (!game.atHome()) return ui.toast('Une soirée s’organise depuis chez vous.');
    const s = state(), capacity = HOMES[s.home.id].guests;
    const friends = PEOPLE.map(p => p.name).filter(n => R.peek(s, n).friendship >= 25 || R.peek(s, n).status);
    ui.menu('Soirée à la maison', [
      `${chosen.size}/${capacity} invités · ${R.partyPrice(chosen.size)} cr`,
      !friends.length && 'Il vous faut d’abord des amis (25 d’amitié).',
      ...friends.map(name => {
        const refusal = s.guests.some(g => g.name === name) ? null : R.inviteRefusal(s, name);
        return {
          label: `${chosen.has(name) ? '☑' : '☐'} ${name}`,
          sub: refusal && `${name} ${refusal}`,
          disabled: !!refusal || (!chosen.has(name) && chosen.size >= capacity),
          onClick: () => { chosen.has(name) ? chosen.delete(name) : chosen.add(name); party(chosen); },
        };
      }),
      {
        label: 'Lancer la soirée', primary: true, disabled: !chosen.size,
        onClick: () => {
          const result = R.startParty(s, [...chosen]);
          if (result.refusal) return ui.toast(result.refusal);
          ui.close();
          const boost = s.home.items.some(i => i.type === 'speaker') ? 1.3 : 1;
          game.startActivity({
            label: `Soirée avec ${result.came.join(', ')}`, minutes: 180, pose: 'exercise',
            effects: { social: 50, bonheur: Math.round(30 * boost), energie: -20, hygiene: -10 },
          });
          game.save();
        },
      },
    ]);
  }

  function gifts(extra = []) {
    ui.menu('Cadeaux', [
      `Compte : ${state().bank} cr. Les cadeaux s’offrent en face à face.`,
      ...Object.entries(GIFTS).map(([id, g]) => ({
        label: g.name,
        sub: state().gifts[id] && `Vous en avez ${state().gifts[id]}`,
        price: `${g.price} cr`,
        disabled: state().bank < g.price,
        onClick: () => { R.buyGift(state(), id); game.save(); gifts(extra); },
      })),
      ...extra,
    ]);
  }

  return { talk, contacts, gifts };
}
