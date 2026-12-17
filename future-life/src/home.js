// Le domicile en 3D : mobilier, portes, volets et points d'interaction.
import * as THREE from 'three';
import { HOMES, FURNITURE, WALL_COLORS, FLOOR_COLORS } from './data.js';
import { footprint } from './sim.js';
import { box, material, neon } from './kit.js';

// Chaque meuble est dessiné autour de l'origine, face avant vers +z.
const MODELS = {
  bed: (g, w, d, color = 0x2b3a67) => { box(g, 0, 0, 0, w, 0.6, d, color); box(g, 0, 0.6, -d / 2 + 0.5, w * 0.8, 0.2, 0.7, 0xeaf6ff); box(g, 0, 0, -d / 2 + 0.05, w, 1.1, 0.1, 0x1c2547); },
  bed_king: (g, w, d) => { MODELS.bed(g, w, d, 0x5b3fa8); box(g, 0, 0.05, 0, w + 0.05, 0.06, d + 0.05, neon(0x8b7bff)); },
  shower: (g, w, d, color = 0x9fd8ef) => { box(g, 0, 0, 0, w, 0.1, d, color); box(g, w / 2 - 0.15, 0.1, -d / 2 + 0.15, 0.12, 2.4, 0.12, 0xc9d6ee); box(g, w / 2 - 0.45, 2.4, -d / 2 + 0.45, 0.8, 0.1, 0.8, 0xc9d6ee); },
  shower_spa: (g, w, d) => { MODELS.shower(g, w, d, 0x4de3c2); box(g, 0, 0.1, -d / 2 + 0.05, w, 2, 0.06, material(0x6fd8ff, { transparent: true, opacity: 0.35 })); box(g, 0, 2.1, -d / 2 + 0.08, w, 0.08, 0.05, neon(0x35e0ff)); },
  sink: (g, w, d) => { box(g, 0, 0, 0, w, 0.9, d, 0xdfe8f7); box(g, 0, 1.3, -d / 2, w * 0.9, 0.9, 0.05, neon(0x7fb8d8)); },
  fridge: (g, w, d) => { box(g, 0, 0, 0, w, 2.2, d, 0xcfd8ea); box(g, -w * 0.3, 1.1, d / 2 + 0.02, 0.08, 0.7, 0.04, neon(0x35e0ff)); },
  stove: (g, w, d) => { box(g, 0, 0, 0, w, 0.9, d, 0x313c5c); for (const x of [-w / 4, w / 4]) box(g, x, 0.9, 0, 0.55, 0.04, 0.55, neon(0xff7a45)); },
  kitchen_chef: (g, w, d) => { box(g, 0, 0, 0, w, 0.9, d, 0xe8edf7); box(g, 0, 0.9, 0, w, 0.08, d, 0x222a3f); for (const x of [-1, -0.35, 0.3]) box(g, x, 0.98, 0, 0.45, 0.04, 0.45, neon(0xff7a45)); box(g, 0, 1.9, -d / 2 + 0.25, w * 0.8, 0.5, 0.5, 0x8892a8); box(g, 1.1, 0.98, 0, 0.5, 0.3, 0.4, neon(0x4ade80)); },
  sofa: (g, w, d, color = 0x7b3f8c) => { box(g, 0, 0, 0, w, 0.55, d, color); box(g, 0, 0.55, -d / 2 + 0.12, w, 0.65, 0.22, color); for (const s of [-1, 1]) box(g, s * (w / 2 - 0.12), 0.55, 0, 0.24, 0.25, d, color); },
  sofa_lux: (g, w, d) => { MODELS.sofa(g, w, d, 0xe8e4f5); box(g, 0, 0.02, 0, w + 0.05, 0.05, d + 0.05, neon(0xff5fc8)); },
  tv: (g, w) => { box(g, 0, 0, 0, w, 0.5, 0.45, 0x20283f); box(g, 0, 0.6, 0, w * 0.95, 1.3, 0.1, neon(0x1f6f9f)); },
  tv_holo: (g, w) => { box(g, 0, 0, 0, w, 0.35, 0.6, 0x10162b); box(g, 0, 0.6, 0, w, 1.6, 0.04, material(0x35e0ff, { emissive: 0x35e0ff, emissiveIntensity: 0.7, transparent: true, opacity: 0.6 })); },
  computer: (g, w, d) => { box(g, 0, 0, 0, w, 0.8, d, 0x6b4f3a); box(g, 0, 0.8, -d / 4, 1.2, 0.75, 0.08, neon(0x35e0ff)); },
  computer_pro: (g, w, d) => { box(g, 0, 0, 0, w, 0.8, d, 0x10162b); for (const x of [-0.75, 0, 0.75]) box(g, x, 0.85, -d / 4, 0.7, 0.7, 0.06, neon(0x8b7bff)); box(g, 0, 0.05, d / 2, w, 0.05, 0.05, neon(0xff5fc8)); },
  bookshelf: (g, w, d) => { box(g, 0, 0, 0, w, 2, d, 0x6b4f3a); [0xff5fc8, 0x35e0ff, 0xffc857, 0x4ade80].forEach((c, i) => box(g, -0.5 + i * 0.33, 1.25, d / 2 + 0.02, 0.2, 0.45, 0.04, c)); },
  speaker: g => { box(g, 0, 0, 0, 0.6, 1.2, 0.6, 0x191f33); box(g, 0, 0.75, 0.31, 0.35, 0.35, 0.02, neon(0xff5fc8)); },
  plant: g => { box(g, 0, 0, 0, 0.5, 0.45, 0.5, 0xb0603a); box(g, 0, 0.45, 0, 0.7, 0.8, 0.7, 0x2fbf83); box(g, 0, 1.25, 0, 0.4, 0.4, 0.4, 0x3bd896); },
  lamp: g => { box(g, 0, 0, 0, 0.45, 0.08, 0.45, 0x39435f); box(g, 0, 0.08, 0, 0.08, 1.6, 0.08, 0x39435f); box(g, 0, 1.6, 0, 0.4, 0.4, 0.4, neon(0xffc857)); },
  table: (g, w, d) => { box(g, 0, 0.75, 0, w, 0.1, d, 0xeaf6ff); box(g, 0, 0, 0, 0.2, 0.75, 0.2, 0x39435f); },
  rug: (g, w, d) => { box(g, 0, 0.03, 0, w, 0.02, d, 0x9c3f6b); box(g, 0, 0.035, 0, w - 0.4, 0.02, d - 0.4, 0x35507f); },
  aquarium: (g, w, d) => { box(g, 0, 0, 0, w, 0.7, d, 0x222a3f); box(g, 0, 0.7, 0, w, 0.8, d, material(0x35b7ff, { emissive: 0x1a6fb0, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 })); for (const [x, y, c] of [[-0.5, 1, 0xff7a45], [0.2, 1.2, 0xffc857], [0.55, 0.9, 0xff5fc8]]) box(g, x, y, 0, 0.18, 0.1, 0.06, neon(c)); },
  hologram: g => { box(g, 0, 0, 0, 0.9, 0.3, 0.9, 0x191f33); for (let i = 0; i < 4; i++) box(g, 0, 0.5 + i * 0.35, 0, 0.7 - i * 0.14, 0.08, 0.7 - i * 0.14, neon(i % 2 ? 0x35e0ff : 0xff5fc8)).rotation.y = i * 0.5; },
};

export function furnitureModel(type) {
  const group = new THREE.Group();
  const { w, d } = FURNITURE[type];
  MODELS[type](group, w, d);
  return group;
}

// Point local (lx, lz) d'un meuble, exprimé dans le monde.
function front(origin, item, lz) {
  const angle = item.q * Math.PI / 2;
  return { x: origin.x + item.x + Math.sin(angle) * lz, z: origin.z + item.z + Math.cos(angle) * lz, angle };
}

export function createHome(scene, world) {
  const furniture = new THREE.Group();
  scene.add(furniture);
  const shutters = [];
  let current = null;

  // Deux fenêtres sur le mur gauche de chaque logement.
  for (const [id, h] of Object.entries(HOMES)) {
    for (const z of [-h.d / 4, h.d / 4]) {
      const x = h.x - h.w / 2 + 0.18;
      box(scene, x, 1.1, h.z + z, 0.05, 1.4, 2, material(0x9fe4ff, { emissive: 0x4aa8d8, emissiveIntensity: 0.6 }));
      const shutter = box(scene, x + 0.05, 1.1, h.z + z, 0.05, 1.4, 2, 0x222a3f);
      shutters.push({ id, mesh: shutter });
    }
  }

  // Où se tient le personnage quand il utilise un meuble.
  function useSpot(state, item) {
    const h = HOMES[state.home.id];
    const def = FURNITURE[item.type];
    const { action } = def;
    const facing = (p, turn = 0) => ({ x: p.x, z: p.z, rot: p.angle + turn });
    let spot;
    if (action === 'bed' || action === 'shower') spot = facing(front(h, item, 0));
    else if (action === 'sofa') spot = facing(front(h, item, 0.1));
    else spot = facing(front(h, item, def.d / 2 + 0.45), Math.PI);
    if (action === 'tv') {
      // S'il y a un canapé, on regarde la télé assis dessus.
      const sofa = state.home.items.find(i => FURNITURE[i.type].action === 'sofa');
      if (sofa) {
        const seat = front(h, sofa, 0.1);
        spot = { x: seat.x, z: seat.z, rot: Math.atan2(h.x + item.x - seat.x, h.z + item.z - seat.z) };
      }
    }
    return { ...spot, type: item.type, boost: def.boost || 1 };
  }

  function refresh(state) {
    current = state;
    const id = state.home.id;
    const h = HOMES[id];
    for (const [other, parts] of Object.entries(world.homes)) {
      parts.wallMat.color.setHex(other === id ? state.home.walls : WALL_COLORS['Bleu nuit']);
      parts.floorMat.color.setHex(other === id ? state.home.floor : FLOOR_COLORS.Ardoise);
    }
    furniture.clear();
    world.colliders = world.colliders.filter(c => !c.furniture);
    world.interactables = world.interactables.filter(i => !i.home);
    for (const item of state.home.items) {
      const def = FURNITURE[item.type];
      const model = furnitureModel(item.type);
      model.position.set(h.x + item.x, 0, h.z + item.z);
      model.rotation.y = item.q * Math.PI / 2;
      model.userData.uid = item.uid;
      furniture.add(model);
      const r = footprint(item);
      const x = h.x + r.x, z = h.z + r.z;
      if (!def.flat) world.colliders.push({ x1: x - r.w / 2, x2: x + r.w / 2, z1: z - r.d / 2, z2: z + r.d / 2, h: 1.5, furniture: true });
      if (def.action) world.interactables.push({ id: def.action, x, z, w: r.w, d: r.d, r: 0.9, home: true, data: useSpot(state, item) });
    }
    for (const z of [-h.d / 4, h.d / 4]) world.interactables.push({ id: 'window', x: h.x - h.w / 2 + 0.2, z: h.z + z, w: 0.1, d: 2, r: 0.9, home: true });
    for (const s of shutters) s.mesh.visible = s.id === id && state.home.shutters;
    // Portes des logements qui ne sont pas à vous : fermées, avec l'annonce.
    for (const [other, info] of Object.entries(HOMES)) {
      if (other === id || state.home.owned.includes(other)) continue;
      world.interactables.push({ id: 'listing', x: info.x, z: info.z + info.d / 2 + 0.5, r: 1.6, home: true, data: other });
    }
  }

  // Les portes coulissent à l'approche de leur propriétaire.
  function update(player, dt) {
    if (!current) return;
    for (const [id, parts] of Object.entries(world.homes)) {
      const h = HOMES[id];
      const mine = id === current.home.id || current.home.owned.includes(id);
      const near = Math.hypot(player.x - h.x, player.z - (h.z + h.d / 2)) < 3;
      // Personne ne reste enfermé : de l'intérieur, la porte s'ouvre toujours.
      const inside = Math.abs(player.x - h.x) < h.w / 2 && Math.abs(player.z - h.z) < h.d / 2;
      const open = near && (mine || inside);
      parts.collider.open = open;
      const target = open ? h.x + 3.1 : h.x;
      parts.leaf.position.x += (target - parts.leaf.position.x) * Math.min(1, dt * 8);
    }
  }

  return { group: furniture, refresh, update };
}
