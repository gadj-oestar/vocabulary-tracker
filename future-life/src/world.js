// La ville : routes, gratte-ciel et lieux visitables.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, sign, material, neon, windowTexture, humanoid } from './kit.js';
import { HOMES, ROADS, BLOCKS } from './data.js';

export { ROADS, BLOCKS };
export const LIMIT = 108;

export function buildCity(scene) {
  const world = {
    colliders: [],      // { x1, x2, z1, z2, h }
    interactables: [],  // { id, x, z, r, data }
    zones: [],          // intérieurs : { id, x1, x2, z1, z2, roof }
    places: {},         // { id: { name, x, z, color } } — devant la porte
    windows: [],        // matériaux à allumer la nuit
    buildings: [],      // pour la mini-carte
    homes: {},          // { id: { wallMat, floorMat, leaf, collider } }
  };

  const collide = (x, z, w, d, h) => world.colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, h });
  const solid = (parent, x, z, w, h, d, mat) => { box(parent, x, 0, z, w, h, d, mat); collide(x, z, w, d, h); };
  const spot = (id, x, z, r = 1.7, data) => world.interactables.push({ id, x, z, r, data });

  // --- Sol, routes, lampadaires ---
  box(scene, 0, -1, 0, 240, 0.99, 240, 0x263048);
  for (const r of ROADS) {
    box(scene, r, -0.04, 0, 10, 0.05, 210, 0x121724);
    box(scene, 0, -0.035, r, 210, 0.05, 10, 0x121724);
    for (let s = -100; s <= 100; s += 8) {
      if (ROADS.some(q => Math.abs(q - s) < 6)) continue;
      box(scene, r, 0.012, s, 0.18, 0.01, 3, neon(0x2a8fb0));
      box(scene, s, 0.017, r, 3, 0.01, 0.18, neon(0x2a8fb0));
    }
  }
  for (const x of ROADS) for (const z of ROADS) {
    box(scene, x + 6, 0, z + 6, 0.18, 5, 0.18, 0x39435f);
    box(scene, x + 6, 5, z + 6, 0.7, 0.25, 0.7, neon((x + z) % 80 ? 0x35e0ff : 0xff5fc8));
  }

  // --- Lieux visitables : bâtiment d'un niveau, porte côté sud, toit masqué quand on entre ---
  function place(id, name, cx, cz, w, d, wall, accent, floor = 0x3a4664) {
    const g = new THREE.Group();
    g.position.set(0, 0, 0);
    scene.add(g);
    const H = 3, T = 0.3, door = 3.2;
    box(g, cx, 0, cz, w, 0.03, d, floor);
    solid(g, cx, cz - d / 2, w, H, T, wall);
    solid(g, cx - w / 2, cz, T, H, d, wall);
    solid(g, cx + w / 2, cz, T, H, d, wall);
    const side = (w - door) / 2;
    solid(g, cx - door / 2 - side / 2, cz + d / 2, side, 1.2, T, wall);
    solid(g, cx + door / 2 + side / 2, cz + d / 2, side, 1.2, T, wall);
    for (const s of [-1, 1]) box(g, cx + s * door / 2, 0, cz + d / 2, 0.2, H, 0.45, neon(accent));

    const roof = new THREE.Group();
    scene.add(roof);
    box(roof, cx, H, cz, w + 0.6, 0.35, d + 0.6, wall);
    box(roof, cx, H + 0.35, cz + d / 2, w + 0.6, 0.15, 0.6, neon(accent));
    box(roof, cx, 1.2, cz + d / 2, w - 0.2, 1.8, 0.1, material(0x6fd8ff, { transparent: true, opacity: 0.25 }));
    sign(roof, name, cx, H + 1.4, cz + d / 2 + 0.4, '#' + accent.toString(16).padStart(6, '0'), Math.min(w - 1, 9));

    world.zones.push({ id, x1: cx - w / 2, x2: cx + w / 2, z1: cz - d / 2, z2: cz + d / 2, roof });
    world.places[id] = { name, x: cx, z: cz + d / 2 + 2, color: accent };
    world.buildings.push({ x: cx, z: cz, w, d, color: '#' + accent.toString(16).padStart(6, '0') });
    return g;
  }

  // Logements : murs, sol et porte ; le mobilier est ajouté par home.js
  for (const [id, h] of Object.entries(HOMES)) {
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x59658a, roughness: 0.75 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a4664, roughness: 0.6 });
    place(id, h.name.toUpperCase(), h.x, h.z, h.w, h.d, wallMat, h.accent, floorMat);
    const panel = new THREE.Group(); // groupe à part : jamais fusionné avec le décor
    scene.add(panel);
    const leaf = new THREE.Group();
    panel.add(leaf);
    box(leaf, 0, 0, 0, 3.0, 2.2, 0.14, material(h.accent, { transparent: true, opacity: 0.55 }));
    box(leaf, 1.1, 1, 0.1, 0.1, 0.4, 0.05, 0xeaf6ff);
    leaf.position.set(h.x, 0, h.z + h.d / 2);
    const collider = { x1: h.x - 1.6, x2: h.x + 1.6, z1: h.z + h.d / 2 - 0.15, z2: h.z + h.d / 2 + 0.15, h: 2.2, open: false };
    world.colliders.push(collider);
    world.homes[id] = { wallMat, floorMat, leaf, collider };
  }

  // Supermarché
  {
    const g = place('market', 'HYPER NÉON', 40, 0, 20, 16, 0x4d5f7a, 0x4ade80);
    spot('baskets', 46, 6, 1.8);
    box(g, 47.5, 0, 6, 1, 0.8, 1, 0x4ade80);
    const shelf = (id, x, label, color) => {
      solid(g, x, -2.5, 1.2, 1.8, 7, 0x2b3552);
      for (let z = -5.5; z <= 0.5; z += 0.8) for (const y of [0.6, 1.25]) {
        for (const s of [-0.66, 0.66]) box(g, x + s, y, z, 0.15, 0.4, 0.5, color + ((z * 10) & 3) * 0x101010);
      }
      sign(g, label, x, 2.5, 1.1, '#eaf6ff', 2.8);
      spot('shelf', x + 1.6, -2.5, 1.9, id);
    };
    shelf('boissons', 32.8, 'Boissons', 0x2f86d6);
    shelf('frais', 37.8, 'Frais', 0x3bb45a);
    shelf('epicerie', 42.8, 'Épicerie', 0xc98a2b);
    solid(g, 35.5, 4.5, 4, 1, 1, 0x39496f);
    box(g, 34.5, 1, 4.5, 0.6, 0.5, 0.1, neon(0x4ade80));
    sign(g, 'CAISSE', 35.5, 2.3, 4.5, '#4ade80', 2.6);
    spot('checkout', 35.5, 6, 1.9);
    spot('atm', 48.6, 1.5, 1.6);
    solid(g, 49.4, 1.5, 0.6, 1.7, 1, 0x1c2a4a);
    box(g, 49.08, 0.9, 1.5, 0.05, 0.5, 0.6, neon(0x35e0ff));
  }

  // Bureaux
  {
    const g = place('office', 'NOVACORP', 0, -40, 18, 13, 0x56607c, 0xffc857);
    for (const x of [-6, -2, 2, 6]) {
      solid(g, x, -43, 2.2, 0.8, 1, 0x7a6248);
      box(g, x, 0.8, -43.3, 1, 0.7, 0.08, neon(0x35e0ff));
    }
    spot('work', -2, -41.6, 1.6, { place: 'office', x: -2, z: -41.9, rot: Math.PI });
    solid(g, 5, -37, 2.6, 1, 1, 0x39496f);
    sign(g, 'Accueil RH', 5, 2.2, -37, '#ffc857', 3);
    spot('reception', 5, -35.6, 1.8);
  }

  // Café-restaurant
  {
    const g = place('cafe', 'CAFÉ ORBITE', 40, -40, 14, 11, 0x6a4a6e, 0xff5fc8);
    solid(g, 40, -43.5, 7, 1.1, 1, 0x3d2c49);
    spot('counter', 40, -41.8, 2);
    for (const x of [35.5, 44.5]) {
      solid(g, x, -38, 1.4, 0.8, 1.4, 0xeaf6ff);
      box(g, x, 0.8, -38, 0.3, 0.25, 0.3, neon(0xff5fc8));
    }
  }

  // Salle de sport
  {
    const g = place('gym', 'IRON PULSE', -40, -40, 14, 12, 0x4b5570, 0xff7a45);
    for (const x of [-44, -40, -36]) {
      solid(g, x, -43.5, 1, 0.4, 2.2, 0x222a3f);
      box(g, x, 0.4, -44.4, 1, 1.1, 0.1, neon(0xff7a45));
    }
    spot('treadmill', -40, -41.3, 2, { x: -40, z: -42.3, rot: Math.PI });
  }

  // Hôpital
  {
    const g = place('hospital', 'CENTRE MÉDICAL', -40, 40, 16, 12, 0xb9c4da, 0xff4f6d);
    solid(g, -40, 36, 4, 1, 1, 0xeaf6ff);
    spot('doctor', -40, 37.7, 2);
  }

  // Garage, concession et borne de recharge
  {
    const g = place('garage', 'AUTO QUANTUM', 40, 40, 18, 13, 0x3f4a66, 0x8b7bff);
    solid(g, 34, 36, 2.4, 1, 1, 0x39496f);
    spot('dealer', 34, 37.7, 2);
    box(scene, 52, 0, 51, 0.5, 2.2, 0.5, 0x8b7bff);
    box(scene, 52, 2.2, 51, 0.8, 0.3, 0.8, neon(0x4ade80));
    sign(scene, '⚡ RECHARGE', 52, 3.2, 51, '#4ade80', 3.5);
    spot('charger', 50, 53.5, 6);
    world.places.charger = { name: 'Borne de recharge', x: 50, z: 53.5, color: 0x4ade80 };
  }

  // Postes de travail
  const station = (g, place, x, z, color) => {
    solid(g, x, z, 2, 0.9, 1, 0x39496f);
    box(g, x, 0.9, z - 0.2, 0.9, 0.55, 0.08, neon(color));
    spot('work', x, z + 1.5, 1.4, { place, x, z: z + 1.2, rot: Math.PI });
  };
  station(scene, 'hospital', -46, 39, 0xff4f6d);
  station(scene, 'cafe', 34.5, -44, 0xff5fc8);
  station(scene, 'market', 31.8, 4.5, 0x4ade80);
  station(scene, 'garage', 46, 36, 0x8b7bff);

  // Poste de police et incubateur d'entreprises
  {
    const g = place('police', 'POLICE', -80, -40, 14, 11, 0x3a4a75, 0x4f8cff);
    station(g, 'police', -80, -43.5, 0x4f8cff);
    const hq = place('hq', 'INCUBATEUR', 80, -40, 14, 11, 0x5b5470, 0x4ade80);
    solid(hq, 80, -43.5, 2.6, 0.8, 1.2, 0x7a6248);
    box(hq, 80, 0.8, -43.8, 1.2, 0.75, 0.08, neon(0x4ade80));
    spot('hq', 80, -41.8, 1.6, { x: 80, z: -42.2, rot: Math.PI });
  }

  // Parc
  {
    box(scene, -40, 0, 0, 27, 0.06, 27, 0x1f5a43);
    box(scene, -40, 0.06, 0, 3, 0.02, 27, 0x56607c);
    for (const [x, z] of [[-49, -8], [-31, -9], [-50, 7], [-33, 9], [-45, 1], [-34, -2]]) {
      solid(scene, x, z, 0.5, 2, 0.5, 0x5b4030);
      box(scene, x, 2, z, 2.6, 2, 2.6, material(0x2fbf83, { emissive: 0x0d5c3c }));
    }
    for (const z of [-5, 5]) box(scene, -37.5, 0, z, 0.8, 0.5, 2.4, 0x8a6a48);
    spot('bench', -37.5, 5, 1.8, { x: -37.5, z: 5, rot: -Math.PI / 2 });
    sign(scene, 'PARC HELIOS', -40, 3, 13, '#4ade80', 6);
    world.places.park = { name: 'Parc Helios', x: -40, z: 13, color: 0x4ade80 };
  }

  // --- Gratte-ciel ---
  const used = new Set(['0,0', '40,0', '0,-40', '40,-40', '-40,-40', '-40,40', '40,40', '-40,0', '0,40', '80,40', '-80,-40', '80,-40']);
  const palettes = ['#7fe9ff', '#ff8fd8', '#ffd98a', '#a9b4ff'];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const cx of BLOCKS) for (const cz of BLOCKS) {
    if (used.has(`${cx},${cz}`)) continue;
    // Quartier chic à l'est (tours hautes), quartier populaire à l'ouest.
    const rich = cx > 0;
    for (const dx of [-6.5, 6.5]) for (const dz of [-6.5, 6.5]) {
      const w = 8 + random() * 3, d = 8 + random() * 3;
      const h = rich ? 20 + random() * 32 : 7 + random() * 13;
      const texture = windowTexture(1 + Math.floor(random() * 1e6), palettes[Math.floor(random() * 4)]);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(1, Math.max(1, h / 16));
      const mat = new THREE.MeshStandardMaterial({
        color: rich ? 0x44587f : 0x5c4d5a, emissive: 0xffffff, emissiveMap: texture,
        emissiveIntensity: 0.2, roughness: 0.4, metalness: 0.3,
      });
      world.windows.push(mat);
      solid(scene, cx + dx, cz + dz, w, h, d, mat);
      box(scene, cx + dx, h, cz + dz, w * 0.6, 0.6, d * 0.6, neon(rich ? 0x35e0ff : 0xff7a45));
      world.buildings.push({ x: cx + dx, z: cz + dz, w, d, color: rich ? '#3f5683' : '#5c4a5c' });
    }
  }

  // Employés immobiles dans les commerces
  for (const [x, z, color] of [[35.5, 3, 0x4ade80], [40, -45, 0xff5fc8], [5, -38.3, 0xffc857], [-40, 34.8, 0xffffff], [34, 34.8, 0x8b7bff]]) {
    const clerk = humanoid(color);
    clerk.root.position.set(x, 0, z);
    scene.add(clerk.root);
  }

  mergeStatic(scene);
  for (const g of scene.children.filter(c => c.isGroup)) mergeStatic(g); // les portes, imbriquées, restent mobiles
  return world;
}

// Fusionne le décor immobile par matériau : beaucoup moins d’appels de dessin.
function mergeStatic(parent) {
  const batches = new Map();
  for (const mesh of parent.children.filter(c => c.isMesh)) {
    const key = `${mesh.material.uuid}:${mesh.castShadow}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(mesh);
  }
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const parts = meshes.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); });
    const merged = new THREE.Mesh(mergeGeometries(parts), meshes[0].material);
    merged.castShadow = meshes[0].castShadow;
    merged.receiveShadow = true;
    parent.remove(...meshes);
    parent.add(merged);
  }
}
