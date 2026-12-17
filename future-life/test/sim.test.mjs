import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/sim.js';
import * as R from '../src/social.js';
import * as J from '../src/jobs.js';

test('le temps fait baisser les besoins', () => {
  const s = S.newState();
  S.advance(s, 120);
  assert.equal(Math.round(s.needs.faim), 57);
  assert.equal(Math.round(s.needs.soif), 50);
});

test('factures chaque jour, loyer tous les 7 jours, dette si fonds insuffisants', () => {
  const s = S.newState();
  s.minute = 0;
  S.advance(s, 1440);
  assert.equal(s.bank, 788);
  s.bank = 50;
  S.advance(s, 1440 * 5);
  assert.equal(s.day, 7);
  assert.equal(s.debt, 10);
  S.advance(s, 1440);
  assert.equal(s.debt, 10 + 12 + 320);
});

test('courses : payer puis ranger au réfrigérateur', () => {
  const s = S.newState();
  s.basket = { eau: 2, salade: 1 };
  assert.ok(S.checkout(s, 'cash'));
  assert.equal(s.cash, 89);
  assert.equal(s.basket, null);
  assert.equal(S.storeGroceries(s), 3);
  assert.equal(s.fridge.eau, 4);
  assert.equal(s.fridge.salade, 1);
});

test('paiement refusé sans fonds', () => {
  const s = S.newState();
  s.basket = { eau: 1 };
  s.cash = 0;
  assert.equal(S.checkout(s, 'cash'), false);
  assert.deepEqual(s.basket, { eau: 1 });
});

test('travail : horaires, salaire et promotion', () => {
  const s = S.newState();
  assert.equal(J.workStatus(s).ok, false);
  J.hire(s, 'bureau');
  s.minute = 9 * 60;
  assert.equal(J.workStatus(s).ok, true);
  assert.deepEqual(J.finishShift(s, 1), { salary: 90, promoted: null });
  assert.equal(J.workStatus(s).ok, false);
  J.finishShift(s, 1);
  assert.equal(J.finishShift(s, 1).promoted, 'Employé');
  assert.equal(s.bank, 1070);
});

test('une voiture ne s’achète qu’avec l’argent nécessaire', () => {
  const s = S.newState();
  assert.equal(S.buyCar(s, 'volt'), false);
  s.bank = 3000;
  assert.ok(S.buyCar(s, 'volt'));
  assert.equal(s.bank, 600);
});

test('sauvegarde puis chargement', () => {
  const data = new Map();
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(S.load(storage), null);
  const s = S.newState();
  s.bank = 42;
  S.save(s, storage);
  assert.equal(S.load(storage).bank, 42);
});

test('le mobilier de départ est valide et ne bloque pas la porte', () => {
  const { items } = S.newState().home;
  for (const item of items) assert.ok(S.fits('studio', items, item), item.type);
  assert.equal(S.fits('studio', items, { uid: 99, type: 'plant', x: 0, z: 4.75, q: 0 }), false);
});

test('meubles : acheter, placer sans chevauchement, ranger, vendre', () => {
  const s = S.newState();
  const uid = S.buyFurniture(s, 'plant');
  assert.equal(s.bank, 760);
  assert.equal(S.placeItem(s, uid, -5.5, -3.5, 0), false); // sur le lit
  assert.ok(S.placeItem(s, uid, 2, 2, 0));
  assert.equal(s.home.storage.length, 0);
  assert.ok(S.storeItem(s, uid));
  assert.equal(S.sellItem(s, uid), 20);
  assert.equal(s.bank, 780);
});

test('louer, acheter à crédit, déménager et revendre', () => {
  const s = S.newState();
  assert.equal(S.rentHome(s, 'loft'), null); // 520 de loyer + 80 de déménagement
  assert.equal(s.bank, 200);
  assert.equal(s.home.id, 'loft');
  assert.equal(s.home.items.length, 9);

  assert.match(S.buyHome(s, 'studio', true), /emploi/);
  J.hire(s, 'bureau');
  s.bank = 2000;
  assert.equal(S.buyHome(s, 'studio', true), null); // apport 900 + 80
  assert.equal(s.bank, 1020);
  assert.deepEqual(s.home.loan, { home: 'studio', remaining: 3960, weekly: 198 });

  s.minute = 0;
  s.day = 7;
  S.advance(s, 1440);                                // échéance, sans loyer car propriétaire
  assert.equal(s.bank, 1020 - 12 - 198);
  assert.equal(s.home.loan.remaining, 3762);

  assert.match(S.sellHome(s, 'studio'), /Déménagez/);
  assert.equal(S.rentHome(s, 'loft'), null);
  assert.equal(S.saleValue(s, 'studio'), 3600 - 3762);
  assert.equal(S.sellHome(s, 'studio'), null);        // le solde du crédit est prélevé
  assert.deepEqual(s.home.owned, []);
  assert.equal(s.home.loan, null);
});

test('déménager dans plus petit met en réserve ce qui ne rentre pas', () => {
  const s = S.newState();
  s.bank = 50000;
  S.rentHome(s, 'villa');
  const uid = S.buyFurniture(s, 'plant');
  assert.ok(S.placeItem(s, uid, 9, 6, 0));
  S.rentHome(s, 'studio');
  assert.equal(s.home.items.length, 9);
  assert.deepEqual(s.home.storage, [{ uid, type: 'plant' }]);
});

test('amitié : les goûts comptent et les échanges répétés rapportent peu', () => {
  const s = S.newState();
  R.chat(s, 'Amani', 'musique');
  assert.equal(s.relations.Amani.friendship, 10);
  for (let i = 0; i < 4; i++) R.chat(s, 'Amani', 'musique');
  assert.equal(s.relations.Amani.friendship, 41);
  assert.deepEqual(s.relations.Amani.known, ['musique']);
});

test('couple, mariage, puis divorce si on se néglige', () => {
  const s = S.newState();
  s.bank = 2000;
  const r = R.rel(s, 'Léa');
  assert.match(R.askCouple(s, 'Léa'), /50 d’amitié/);
  Object.assign(r, { friendship: 70, romance: 60 });
  R.askCouple(s, 'Léa');
  assert.equal(r.status, 'couple');
  assert.match(R.coupleRefusal(s, 'Kofi'), /Léa/);
  r.romance = 85;
  assert.match(R.proposalRefusal(s, 'Léa'), /bague/);
  R.buyGift(s, 'bague');
  R.propose(s, 'Léa');
  assert.equal(r.status, 'married');
  assert.equal(s.bank, 1200);
  s.minute = 0;
  S.advance(s, 1440 * 30);
  assert.equal(r.status, null);
});

test('flirter ailleurs peut se savoir', () => {
  const s = S.newState();
  Object.assign(R.rel(s, 'Léa'), { status: 'couple', romance: 60, friendship: 60 });
  R.rel(s, 'Kofi').friendship = 50;
  R.flirt(s, 'Kofi', () => 0);
  assert.equal(s.relations['Léa'].romance, 35);
});

test('aider un habitant fait avancer son projet', () => {
  const s = S.newState();
  R.rel(s, 'Amani').friendship = 20;
  s.fridge.jus = 1;
  assert.equal(R.help(s, 'Amani').done, false);
  assert.equal(R.requestOf(s, 'Amani'), null); // pas avant deux jours
  s.day += 2;
  assert.equal(R.help(s, 'Amani').done, false);
  s.day += 2;
  assert.equal(R.help(s, 'Amani').done, true);
  assert.equal(s.bank, 800 - 60 + 300);
});

test('invitations et soirées', () => {
  const s = S.newState();
  s.minute = 19 * 60;
  R.rel(s, 'Amani').friendship = 30;
  assert.match(R.inviteRefusal(s, 'Léa'), /connaît/);
  assert.equal(R.startParty(s, ['Amani', 'Léa']).came.length, 1);
  assert.ok(R.atYourPlace(s, 'Amani'));
  assert.equal(s.bank, 800 - 48);
  s.minute += 301;
  assert.equal(R.atYourPlace(s, 'Amani'), false);
});

test('les anciennes sauvegardes gardent leurs amis', () => {
  const old = S.newState();
  delete old.relations;
  old.friends = { Amani: 24 };
  const loaded = S.load({ getItem: () => JSON.stringify(old) });
  assert.equal(loaded.relations.Amani.friendship, 24);
});

test('les diplômes ouvrent certains métiers, une séance par jour', () => {
  const s = S.newState();
  assert.equal(J.hire(s, 'developpeur'), false);
  assert.equal(J.study(s, 'code'), null);
  assert.match(J.study(s, 'code'), /par jour/);
  s.day += 1;
  J.study(s, 'code');
  assert.ok(J.hire(s, 'developpeur'));
  assert.equal(s.bank, 800 - 120);
});

test('changer de métier garde l’ancienneté, mais pas deux services le même jour', () => {
  const s = S.newState();
  J.hire(s, 'bureau');
  s.job.level = 2;
  s.minute = 9 * 60;
  J.finishShift(s, 1);
  J.hire(s, 'commercant');
  assert.equal(J.workStatus(s).ok, false);
  J.hire(s, 'bureau');
  assert.equal(s.job.level, 2);
});

test('chaque métier propose des tâches avec une bonne réponse', () => {
  for (const id of ['bureau', 'developpeur', 'ingenieur', 'medecin', 'policier', 'commercant', 'restaurateur']) {
    for (let n = 0; n < 50; n++) {
      const tasks = J.makeTasks(id);
      assert.equal(tasks.length, 5, id);
      for (const t of tasks) {
        assert.ok(t.options.includes(t.answer), id);
        assert.equal(new Set(t.options).size, t.options.length, t.q);
      }
    }
  }
});

test('missions : trois courses ou trois interventions', () => {
  const rides = J.makeMission('rides', { x: 0, z: 0 });
  assert.equal(rides.length, 6);
  assert.equal(rides.filter(step => step.scored).length, 3);
  assert.equal(J.makeMission('patrol', { x: 0, z: 0 }).length, 3);
});

test('entreprise : création, bilan quotidien, dividendes et faillite', () => {
  const s = S.newState();
  assert.match(J.foundCompany(s, 'cafe', 'X'), /insuffisants/);
  s.bank = 2000;
  assert.equal(J.foundCompany(s, 'cafe', '  Chez Moi '), null);
  assert.equal(s.company.name, 'Chez Moi');
  s.minute = 9 * 60;
  J.finishManaging(s);
  s.minute = 0;
  S.advance(s, 1440);
  assert.deepEqual(s.company.last, { day: 1, customers: 38, served: 30, revenue: 240, costs: 165, profit: 75 });
  assert.equal(s.company.cash, 375);
  assert.ok(J.takeProfit(s, 75));
  J.setStaff(s, -10); // plus personne pour servir : loyer et publicité à perte
  J.setMarketing(s, 60);
  for (let i = 0; i < 20 && s.company; i++) S.advance(s, 1440);
  assert.equal(s.company, null);
});

test('les anciennes sauvegardes gardent leur emploi', () => {
  const old = S.newState();
  old.day = 4;
  old.job = { id: 'bureau', level: 1, good: 2, lastShiftDay: 4 };
  delete old.lastShiftDay;
  const loaded = S.load({ getItem: () => JSON.stringify(old) });
  assert.equal(loaded.lastShiftDay, 4);
  assert.deepEqual(loaded.job, { id: 'bureau', level: 1, good: 2 });
});
