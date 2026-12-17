// Boucle de jeu : déplacements, caméra, activités et liaison entre les modules.
import * as THREE from 'three';
import * as S from './sim.js';
import { CARS } from './data.js';
import { humanoid, animate, carModel } from './kit.js';
import { buildCity, LIMIT } from './world.js';
import { createSky } from './sky.js';
import { createPeople, updatePeople, createTraffic, updateTraffic } from './city-life.js';
import { createUI } from './ui.js';
import { createActions } from './actions.js';
import { createPhone } from './phone.js';
import { createHome } from './home.js';
import { createBuildMode } from './build.js';
import { createRealty } from './realty.js';
import { HOMES } from './data.js';
import { createSocial } from './social-ui.js';
import { createWork } from './work-ui.js';

const $ = id => document.getElementById(id);
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
const resize = () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
addEventListener('resize', resize);
resize();

const world = buildCity(scene);
const sky = createSky(scene, world);
const hero = humanoid(0x35e0ff);
scene.add(hero.root);
const traffic = createTraffic(scene);
const ui = createUI();

const game = {
  state: S.load(localStorage) || S.newState(),
  ui, world, people: [], target: null, driving: false, activity: null, running: false,
};
let car, carSpeed = 0;
const view = { yaw: 0, pitch: 0.55, first: false };
const keys = new Set();

// --- Services utilisés par les actions et le smartphone ---
game.position = () => game.driving ? game.state.car : game.state.player;
game.save = () => { if (game.running) S.save(game.state, localStorage); };
game.teleport = (x, z) => { game.state.player.x = x; game.state.player.z = z; };
game.carNear = (x, z, r) => Math.hypot(game.state.car.x - x, game.state.car.z - z) < r;
game.startActivity = a => {
  // Chaque activité dure quelques secondes réelles, quel que soit le temps de jeu écoulé.
  game.activity = { ...a, elapsed: 0, seconds: Math.min(7, 2 + a.minutes / 90) };
  if (a.spot) { game.state.player.x = a.spot.x; game.state.player.z = a.spot.z; hero.root.rotation.y = a.spot.rot; }
};

function makeCar() {
  if (car) scene.remove(car);
  car = carModel(CARS[game.state.car.id].color);
  scene.add(car);
}
game.selectCar = id => {
  Object.assign(game.state.car, { id, x: 40, z: 53.5, rot: Math.PI / 2, battery: 100 });
  carSpeed = 0;
  makeCar();
};

game.home = createHome(scene, world);
game.build = createBuildMode({ game, scene, camera, canvas, ui });
game.realty = createRealty(game);
game.social = createSocial(game);
game.work = createWork(game);

// Repère lumineux de la mission en cours.
const beacon = new THREE.Mesh(
  new THREE.CylinderGeometry(2.5, 2.5, 14, 20, 1, true),
  new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }),
);
scene.add(beacon);
const actions = createActions(game);
const openPhone = createPhone(game);

// --- Collisions ---
function blocked(x, z, radius) {
  if (Math.abs(x) > LIMIT - radius || Math.abs(z) > LIMIT - radius) return true;
  return world.colliders.some(c => !c.open && x > c.x1 - radius && x < c.x2 + radius && z > c.z1 - radius && z < c.z2 + radius);
}

const zoneAt = p => world.zones.find(z => p.x > z.x1 && p.x < z.x2 && p.z > z.z1 && p.z < z.z2);

// --- Interaction la plus proche ---
function nearest() {
  if (game.driving) return null;
  const p = game.state.player;
  let best = null, bestDistance = Infinity;
  for (const it of world.interactables) {
    // Pour un meuble, on mesure la distance à son bord et non à son centre.
    const d = Math.hypot(Math.max(0, Math.abs(it.x - p.x) - (it.w || 0) / 2), Math.max(0, Math.abs(it.z - p.z) - (it.d || 0) / 2));
    if (d < it.r && d < bestDistance) { best = it; bestDistance = d; }
  }
  for (const npc of game.people) {
    const d = Math.hypot(npc.x - p.x, npc.z - p.z);
    // Les personnes passent avant les meubles tout proches.
    if (npc.visible && d < 2.2 && d - 1 < bestDistance) { best = { npc }; bestDistance = d - 1; }
  }
  return best;
}

function interact() {
  if (game.activity || ui.open) return;
  const it = nearest();
  if (!it) return;
  if (!it.npc) return actions.run(it);
  const npc = it.npc;
  npc.model.root.rotation.y = Math.atan2(game.state.player.x - npc.x, game.state.player.z - npc.z);
  game.social.talk(npc.name);
}

function toggleCar() {
  if (game.activity || ui.open) return;
  const { player, car: c } = game.state;
  if (game.driving) {
    if (Math.abs(carSpeed) > 2) return ui.toast('Ralentissez avant de sortir.');
    for (const side of [1, -1]) {
      const x = c.x + Math.cos(c.rot) * side * 2.2, z = c.z - Math.sin(c.rot) * side * 2.2;
      if (!blocked(x, z, 0.35)) {
        Object.assign(player, { x, z });
        game.driving = false;
        carSpeed = 0;
        game.save();
        return;
      }
    }
    ui.toast('Pas assez de place pour ouvrir la portière.');
  } else if (game.carNear(player.x, player.z, 3.5)) {
    game.driving = true;
    view.yaw = c.rot + Math.PI;
  } else ui.toast('Approchez-vous de votre voiture (point jaune sur la carte).');
}

const atHome = () => !game.driving && zoneAt(game.state.player)?.id === game.state.home.id;
game.atHome = atHome;

// Places libres du logement, près de l'entrée d'abord.
function guestSeats() {
  const h = HOMES[game.state.home.id];
  const seats = [];
  for (let z = h.d / 2 - 2; z > -h.d / 2 + 0.8 && seats.length < 16; z -= 1.2) {
    for (const x of [-1.5, 1.5, -3, 3, -4.5, 4.5, 0]) {
      const p = { x: h.x + x, z: h.z + z };
      if (Math.abs(x) < h.w / 2 - 0.8 && !blocked(p.x, p.z, 0.45)) seats.push(p);
    }
  }
  while (seats.length < 16) seats.push({ x: h.x, z: h.z + h.d / 2 - 1 });
  return seats;
}

// Les visiteurs ne restent pas quand vous partez.
function watchGuests() {
  if (game.state.guests.length && !game.activity && !atHome()) {
    game.state.guests = [];
    ui.toast('Vos invités sont repartis.');
  }
}

function toggleBuild() {
  if (game.activity || ui.open) return;
  if (!atHome()) return ui.toast('Rentrez chez vous pour aménager.');
  keys.clear();
  game.build.enter();
}

// --- Entrées ---
addEventListener('keydown', e => {
  if (!game.running) return;
  if (e.code === 'Escape' && ui.open) return ui.close();
  if (e.target instanceof HTMLInputElement) return; // on est en train d'écrire
  if (game.build.active) { if (!ui.open) game.build.key(e); return; }
  if (e.code === 'Escape') return;
  const letter = e.key.toLowerCase();
  if (letter === 'p') return ui.open ? ui.close() : (!game.activity && openPhone());
  if (ui.open) return;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  if (letter === 'e') interact();
  if (letter === 'f') toggleCar();
  if (letter === 'v') view.first = !view.first;
  if (letter === 'b') toggleBuild();
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null;
canvas.addEventListener('pointerdown', e => { if (game.build.active) return game.build.pointer(e); drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('pointermove', e => {
  if (game.build.active) return game.build.pointer(e);
  if (!drag) return;
  view.yaw -= (e.clientX - drag.x) * 0.006;
  view.pitch = THREE.MathUtils.clamp(view.pitch + (e.clientY - drag.y) * 0.004, view.first ? -0.9 : 0.12, 1.35);
  drag = { x: e.clientX, y: e.clientY };
});
$('phone-button').onclick = e => { e.currentTarget.blur(); if (!game.activity && !game.build.active) openPhone(); };
$('prompt').onclick = () => interact();

const axis = (positive, negative) => (positive.some(k => keys.has(k)) ? 1 : 0) - (negative.some(k => keys.has(k)) ? 1 : 0);
const forwardAxis = () => axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
const sideAxis = () => axis(['KeyD', 'ArrowRight'], ['KeyA', 'ArrowLeft']);

// --- Mise à jour ---
function walk(dt, t) {
  const p = game.state.player;
  const f = forwardAxis(), s = sideAxis();
  let pose = 'idle';
  if (f || s) {
    const running = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && game.state.needs.energie > 5;
    const speed = (running ? 8.5 : 4.2) * (game.state.needs.energie < 10 ? 0.6 : 1);
    // La caméra regarde vers (-sin yaw, -cos yaw).
    const dx = -Math.sin(view.yaw) * f + Math.cos(view.yaw) * s;
    const dz = -Math.cos(view.yaw) * f - Math.sin(view.yaw) * s;
    const length = Math.hypot(dx, dz);
    const mx = dx / length * speed * dt, mz = dz / length * speed * dt;
    if (!blocked(p.x + mx, p.z, 0.35)) p.x += mx;
    if (!blocked(p.x, p.z + mz, 0.35)) p.z += mz;
    hero.root.rotation.y = Math.atan2(dx, dz);
    pose = running ? 'run' : 'walk';
    if (running) S.applyEffects(game.state, { energie: -dt * 0.5 });
  }
  animate(hero, pose, t);
}

function drive(dt) {
  const c = game.state.car, spec = CARS[c.id];
  const throttle = c.battery > 0 ? forwardAxis() : 0;
  carSpeed += throttle * 14 * dt;
  carSpeed *= Math.exp(-(keys.has('Space') ? 4 : 0.6) * dt);
  carSpeed = THREE.MathUtils.clamp(carSpeed, -6, spec.maxSpeed);
  c.rot -= sideAxis() * dt * 1.9 * THREE.MathUtils.clamp(carSpeed / 7, -1, 1);
  const x = c.x + Math.sin(c.rot) * carSpeed * dt, z = c.z + Math.cos(c.rot) * carSpeed * dt;
  const hitsTraffic = traffic.some(o => Math.hypot(o.x - x, o.z - z) < 3);
  if (blocked(x, z, 1.6) || hitsTraffic) carSpeed *= -0.3;
  else {
    c.battery = Math.max(0, c.battery - Math.abs(carSpeed) * dt / spec.range * 100);
    c.x = x; c.z = z;
  }
  view.yaw += Math.atan2(Math.sin(c.rot + Math.PI - view.yaw), Math.cos(c.rot + Math.PI - view.yaw)) * Math.min(1, dt * 3);
}

function updateActivity(dt) {
  const a = game.activity;
  const step = Math.min(dt / a.seconds, 1 - a.elapsed);
  a.elapsed += step;
  S.advance(game.state, a.minutes * step, { asleep: a.asleep, comfort: atHome() ? S.comfort(game.state) : 0 });
  S.applyEffects(game.state, a.effects, step);
  ui.activity(a.label, a.elapsed);
  if (a.elapsed >= 0.9999) {
    game.activity = null;
    ui.activity(null);
    a.done?.();
    game.save();
  }
}

// Arrivée au repère d'une mission : les courses exigent d'être à l'arrêt en voiture.
function updateMission(dt) {
  const m = game.mission;
  if (!m || game.activity) return;
  m.time += dt;
  const step = m.steps[m.index], p = game.position();
  if (Math.hypot(step.x - p.x, step.z - p.z) > 4.5) { m.waiting = false; return; }
  if (m.waiting) return; // question fermée : revenir sur le repère pour la revoir
  if (m.job === 'chauffeur' && (!game.driving || Math.abs(carSpeed) > 3)) return;
  m.waiting = true;
  game.work.arrive();
}

// Leave the store without paying: the basket goes back on the shelves.
function watchStore(zone) {
  if (game.state.basket && zone?.id !== 'market') {
    game.state.basket = null;
    ui.toast('Panier reposé : rien n’a été payé.');
  }
}

function collapse() {
  const s = game.state;
  game.driving = false;
  game.activity = null;
  game.mission = null;
  ui.activity(null);
  ui.close();
  const p = world.places.hospital;
  game.teleport(p.x, p.z - 4);
  S.advance(s, 600, { asleep: true });
  Object.assign(s.needs, { sante: 60, faim: 60, soif: 60, sommeil: 70, energie: 60 });
  const bill = Math.min(150, s.bank);
  S.pay(s, bill, 'Urgences');
  s.debt += 150 - bill;
  ui.toast('Vous vous êtes effondré. Les urgences vous ont soigné (150 cr).');
  game.save();
}

// Petits événements aléatoires.
function randomEvent() {
  const s = game.state;
  const events = [
    () => { s.cash += 15; ui.toast('Vous trouvez 15 cr sur le trottoir.'); },
    () => { S.message(s, 'Mairie', 'Festival des hologrammes ce soir au parc Helios !'); ui.toast('Nouveau message de la Mairie.'); },
    () => { S.applyEffects(s, { bonheur: 8 }); ui.toast('Un drone-musicien joue votre air préféré. Bonheur +8.'); },
    () => {
      const friends = Object.keys(s.relations).filter(n => s.relations[n].friendship >= 25);
      const friend = friends[Math.floor(Math.random() * friends.length)];
      if (!friend) return;
      S.message(s, friend, 'On se voit au café un de ces jours ?');
      ui.toast(`Nouveau message de ${friend}.`);
    },
  ];
  events[Math.floor(Math.random() * events.length)]();
}

function placeCamera(zone) {
  const inside = zone && !game.driving;
  const focus = game.driving ? game.state.car : game.state.player;
  const headY = game.driving ? 1.6 : game.activity?.pose === 'sit' ? 1.3 : 1.65;
  if (view.first) {
    camera.position.set(focus.x, headY, focus.z);
    camera.rotation.set(-view.pitch * 0.6 + 0.2, view.yaw, 0, 'YXZ');
    return;
  }
  const pitch = inside ? Math.max(view.pitch, 0.95) : view.pitch;
  let distance = game.driving ? 11 : inside ? 9 : 7;
  const at = d => ({
    x: focus.x + Math.sin(view.yaw) * Math.cos(pitch) * d,
    y: 1.3 + Math.sin(pitch) * d,
    z: focus.z + Math.cos(view.yaw) * Math.cos(pitch) * d,
  });
  if (!inside) {
    // Rapproche la caméra si un immeuble la cacherait.
    for (let d = 1; d <= distance; d += 0.5) {
      const p = at(d);
      if (world.colliders.some(c => !c.open && p.y < c.h && p.x > c.x1 && p.x < c.x2 && p.z > c.z1 && p.z < c.z2)) { distance = Math.max(1.5, d - 0.7); break; }
    }
  }
  const p = at(distance);
  camera.position.set(p.x, p.y, p.z);
  camera.lookAt(focus.x, 1.2, focus.z);
}

const clock = new THREE.Clock();
let t = 0, saveTimer = 0, eventTimer = 60, hudTimer = 0;

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  const s = game.state;
  let gameMinutes = 0;

  if (game.running && !ui.open && !game.build.active) {
    const before = s.day * 1440 + s.minute;
    if (game.activity) {
      updateActivity(dt);
      const a = game.activity;
      if (a) animate(hero, a.pose, t);
    } else {
      S.advance(s, dt, { comfort: atHome() ? S.comfort(s) : 0 }); // 1 seconde réelle = 1 minute de jeu
      if (game.driving) drive(dt); else walk(dt, t);
    }
    gameMinutes = s.day * 1440 + s.minute - before;
    let seats;
    updatePeople(game.people, world, s, dt, t, () => seats ||= guestSeats());
    watchGuests();
    updateMission(dt);
    updateTraffic(traffic, game.position(), dt);
    if (s.needs.sante <= 0) collapse();
    if ((eventTimer -= dt) <= 0) { randomEvent(); eventTimer = 90 + Math.random() * 120; }
    if ((saveTimer += dt) > 5) { saveTimer = 0; game.save(); }
  }

  hero.root.position.set(s.player.x, 0, s.player.z);
  hero.root.visible = !game.driving && !view.first;
  car.position.set(s.car.x, 0, s.car.z);
  car.rotation.y = s.car.rot;
  car.visible = !(view.first && game.driving);

  game.home.update(s.player, dt);
  const step = game.mission?.steps[game.mission.index];
  beacon.visible = !!step;
  if (step) beacon.position.set(step.x, 7, step.z);
  const zone = game.driving ? null : zoneAt(s.player);
  for (const z of world.zones) z.roof.visible = z !== zone;
  if (game.running) watchStore(zoneAt(s.player));
  if (game.build.active) { game.build.placeCamera(); hero.root.visible = false; }
  else placeCamera(zone);
  sky.update(s, hero.root.position.clone().set(game.position().x, 0, game.position().z), dt, gameMinutes, !!zone || game.build.active);

  if (game.running) {
    const building = game.build.active;
    ui.mission(game.work.missionText());
    $('keys').hidden = building;
    const it = ui.open || game.activity || building ? null : nearest();
    ui.prompt(it ? `E — ${it.npc ? `Parler à ${it.npc.name}` : actions.label(it)}` : !game.driving && !ui.open && !game.activity && !building && game.carNear(s.player.x, s.player.z, 3.5) ? 'F — Monter en voiture' : '');
    ui.drive(game.driving ? `${CARS[s.car.id].name} · ${Math.round(Math.abs(carSpeed) * 3.6)} km/h · 🔋 ${Math.round(s.car.battery)} % · Espace : frein · F : sortir` : '');
    const tracked = game.target && game.people.find(n => n.name === game.target.id);
    if (tracked) Object.assign(game.target, { x: tracked.x, z: tracked.z });
    if (game.target && Math.hypot(game.target.x - game.position().x, game.target.z - game.position().z) < 5) {
      ui.toast(`Vous êtes arrivé : ${game.target.name}.`);
      game.target = null;
    }
    if ((hudTimer -= dt) <= 0) {
      hudTimer = 0.15;
      const extra = [s.basket && `🛒 Panier : ${S.basketTotal(s.basket)} cr`, Object.keys(s.bag).length && '🛍️ Courses à ranger'].filter(Boolean).join(' · ');
      ui.hud(s, sky.weather, [zone ? world.places[zone.id].name : 'Rues de Néo-Kivu', zone?.id === s.home.id && 'B : aménager', extra].filter(Boolean).join(' — '));
      ui.minimap(world, game.position(), s.car, step || game.target);
    }
  }
  renderer.render(scene, camera);
}

function start(state) {
  game.state = state;
  game.mission = null;
  game.home.refresh(state);
  // Un point de départ dans un meuble déplacé : on se retrouve devant la porte, à l'intérieur.
  if (blocked(state.player.x, state.player.z, 0.35)) {
    const h = HOMES[state.home.id];
    game.teleport(h.x, h.z + h.d / 2 - 1.2);
  }
  makeCar();
  for (const npc of game.people) scene.remove(npc.model.root);
  game.people = createPeople(scene, world, state);
  game.running = true;
  $('start').hidden = true;
  $('hud').hidden = false;
  if (!state.messages.length) {
    S.message(state, 'Guide de Néo-Kivu', 'Bienvenue ! Commencez par postuler chez NovaCorp (GPS), puis faites vos courses chez Hyper Néon.');
    ui.toast('Nouveau message : ouvrez votre smartphone avec P.');
  }
  game.save();
}

makeCar();
$('load-error').hidden = true;
const saved = S.load(localStorage);
$('continue').hidden = !saved;
$('continue').onclick = () => start(saved);
$('new').onclick = () => {
  if (saved && !confirm('Commencer une nouvelle vie ? La sauvegarde actuelle sera remplacée.')) return;
  start(S.newState());
};
addEventListener('beforeunload', () => game.save());
addEventListener('pagehide', () => game.save());
renderer.setAnimationLoop(frame);

// Accès pour le débogage et les tests.
window.__game = game;
