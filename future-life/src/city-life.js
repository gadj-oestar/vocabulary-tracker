// Habitants (avec une routine selon l'heure) et circulation autonome.
import { humanoid, animate, carModel } from './kit.js';
import { ROADS } from './world.js';
import { PEOPLE } from './data.js';
import { routine, atYourPlace } from './social.js';

const COLORS = [0xff5fc8, 0x35e0ff, 0xffc857, 0x4ade80, 0xff7a45, 0x8b7bff, 0xeaf6ff, 0xd9465f];
const SKINS = [0x8d5a3b, 0x5c3a26, 0xc68a63, 0xe8b894];

// Trajet en suivant les trottoirs.
function path(from, to) {
  const roadX = ROADS.reduce((best, r) => Math.abs(r - (from.x + to.x) / 2) < Math.abs(best - (from.x + to.x) / 2) ? r : best);
  const sx = roadX + 6;
  return [{ x: sx, z: from.z }, { x: sx, z: to.z }, { x: to.x, z: to.z }];
}

export function createPeople(scene, world, state) {
  return PEOPLE.map(({ name, work, trait }, index) => {
    const model = humanoid(COLORS[index % COLORS.length], SKINS[index % SKINS.length]);
    scene.add(model.root);
    const home = { x: ROADS[index % ROADS.length] + 6.5, z: ROADS[(index * 5 + 2) % ROADS.length] - 6 };
    const npc = { name, work, trait, index, model, home, target: null, route: [], x: home.x, z: home.z, phase: index };
    const first = routine(npc, state.minute);
    const start = destination(npc, first.where, world);
    npc.x = start.x; npc.z = start.z; npc.target = first.where;
    return npc;
  });
}

function destination(npc, where, world) {
  if (where === 'home') return npc.home;
  const p = world.places[where];
  return { x: p.x + (npc.index % 5 - 2) * 1.3, z: p.z + (npc.index % 3) * 0.7 };
}

// seats : places libres dans votre logement, pour les visiteurs.
export function updatePeople(people, world, state, dt, t, seats) {
  let seated = 0;
  for (const npc of people) {
    if (atYourPlace(state, npc.name)) {
      const seat = seats()[seated++];
      npc.x = seat.x; npc.z = seat.z;
      npc.target = 'guest'; npc.route = [];
      npc.visible = npc.model.root.visible = true;
      npc.model.root.position.set(npc.x, 0, npc.z);
      if (!npc.busy) npc.model.root.rotation.y = 0;
      animate(npc.model, 'idle', t + npc.phase);
      continue;
    }
    // Fin de visite : on repart depuis votre porte.
    if (npc.target === 'guest') { const p = world.places[state.home.id]; npc.x = p.x; npc.z = p.z; }
    const now = routine(npc, state.minute);
    if (now.where !== npc.target) {
      npc.target = now.where;
      npc.route = path(npc, destination(npc, now.where, world));
    }
    const next = npc.route[0];
    let pose = 'idle';
    if (next && !npc.busy) {
      const dx = next.x - npc.x, dz = next.z - npc.z, dist = Math.hypot(dx, dz);
      const step = 2.6 * dt;
      if (dist <= step) { npc.x = next.x; npc.z = next.z; npc.route.shift(); }
      else { npc.x += dx / dist * step; npc.z += dz / dist * step; npc.model.root.rotation.y = Math.atan2(dx, dz); }
      pose = 'walk';
    }
    // Arrivé à la maison : à l'intérieur, donc invisible.
    npc.visible = !(now.where === 'home' && !npc.route.length);
    npc.model.root.visible = npc.visible;
    npc.model.root.position.set(npc.x, 0, npc.z);
    animate(npc.model, pose, t + npc.phase);
  }
}

export function createTraffic(scene) {
  // Des navettes autonomes roulent sur les grandes boucles.
  return [[-100, 100, 0x8b7bff, 0], [-60, 60, 0xffc857, 0.25], [-20, 100, 0xeaf6ff, 0.5], [-100, 20, 0xff7a45, 0.75], [-60, 100, 0x35e0ff, 0.1]]
    .map(([a, b, color, offset]) => {
      const model = carModel(color);
      scene.add(model);
      const corners = [[a + 2.5, a + 2.5], [b - 2.5, a + 2.5], [b - 2.5, b - 2.5], [a + 2.5, b - 2.5]];
      const length = (b - a - 5) * 4;
      return { model, corners, length, s: offset * length, x: 0, z: 0 };
    });
}

export function updateTraffic(traffic, obstacle, dt) {
  for (const car of traffic) {
    const side = car.length / 4;
    const at = s => {
      const i = Math.floor(s / side) % 4, f = (s % side) / side;
      const [ax, az] = car.corners[i], [bx, bz] = car.corners[(i + 1) % 4];
      return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, rot: Math.atan2(bx - ax, bz - az) };
    };
    const ahead = at((car.s + 5) % car.length);
    if (Math.hypot(ahead.x - obstacle.x, ahead.z - obstacle.z) > 4) car.s = (car.s + 9 * dt) % car.length;
    const p = at(car.s);
    car.x = p.x; car.z = p.z;
    car.model.position.set(p.x, 0, p.z);
    car.model.rotation.y = p.rot;
  }
}
