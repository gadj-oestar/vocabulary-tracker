// Mode aménagement : acheter, placer, tourner, ranger et vendre les meubles ; peindre.
import * as THREE from 'three';
import * as S from './sim.js';
import { HOMES, FURNITURE, WALL_COLORS, FLOOR_COLORS, PAINT_PRICE } from './data.js';
import { furnitureModel } from './home.js';

const STEP = 0.25;
const snap = v => Math.round(v / STEP) * STEP;

export function createBuildMode({ game, scene, camera, canvas, ui }) {
  const bar = document.getElementById('build');
  const help = document.getElementById('build-help');
  const tools = document.getElementById('build-tools');
  const raycaster = new THREE.Raycaster();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ghost = new THREE.Group();
  const marker = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45 }));
  scene.add(ghost, marker);
  ghost.visible = marker.visible = false;
  let active = false, held = null; // { uid, type, x, z, q }

  const state = () => game.state;
  const home = () => HOMES[state().home.id];

  function toolbar() {
    const buttons = held
      ? [['↻ Tourner (R)', rotate], ['✔ Poser (Entrée)', place], ['📦 Ranger', store], [`Vendre (${Math.round(FURNITURE[held.type].price / 2)} cr)`, sell], ['Annuler (Échap)', drop]]
      : [['🛒 Catalogue', () => catalog(hold)], [`📦 Réserve (${state().home.storage.length})`, reserve], ['🎨 Peinture', painting], ['Terminer (B)', exit]];
    tools.replaceChildren(...buttons.map(([label, onClick]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = () => { b.blur(); onClick(); };
      return b;
    }));
    help.textContent = held
      ? `${FURNITURE[held.type].name} : déplacez à la souris ou avec ZQSD/flèches, puis cliquez pour poser.`
      : `Cliquez sur un meuble pour le déplacer. Confort du logement : +${S.comfort(state())}/15.`;
  }

  function refreshGhost() {
    ghost.visible = marker.visible = !!held;
    if (!held) return;
    const h = home();
    ghost.position.set(h.x + held.x, 0.12, h.z + held.z);
    ghost.rotation.y = held.q * Math.PI / 2;
    const r = S.footprint(held);
    marker.position.set(h.x + r.x, 0.09, h.z + r.z);
    marker.scale.set(r.w + 0.4, 1, r.d + 0.4); // déborde du meuble pour rester visible
    marker.material.color.set(S.fits(state().home.id, state().home.items, held) ? 0x4ade80 : 0xff3355);
  }

  function moveTo(x, z) {
    const h = home(), r = S.footprint(held);
    const limitX = (h.w - r.w) / 2 - 0.15, limitZ = (h.d - r.d) / 2 - 0.15;
    held.x = THREE.MathUtils.clamp(snap(x), -Math.floor(limitX / STEP) * STEP, Math.floor(limitX / STEP) * STEP);
    held.z = THREE.MathUtils.clamp(snap(z), -Math.floor(limitZ / STEP) * STEP, Math.floor(limitZ / STEP) * STEP);
    refreshGhost();
  }

  const model = uid => game.home.group.children.find(c => c.userData.uid === uid);

  function hold(uid) {
    drop();
    const { items, storage } = state().home;
    const placed = items.find(i => i.uid === uid);
    const item = placed || storage.find(i => i.uid === uid);
    if (!item) return;
    held = { uid, type: item.type, x: placed?.x ?? 0, z: placed?.z ?? 0, q: placed?.q ?? 0 };
    if (placed) model(uid).visible = false;
    ghost.clear();
    ghost.add(furnitureModel(item.type));
    moveTo(held.x, held.z);
    toolbar();
  }

  // Lâche le meuble tenu sans rien changer : il reste où il était.
  function drop() {
    if (held) { const m = model(held.uid); if (m) m.visible = true; }
    held = null;
    refreshGhost();
    if (active) toolbar();
  }

  function changed() {
    held = null;
    game.home.refresh(state());
    refreshGhost();
    toolbar();
    game.save();
  }

  function place() {
    if (!S.placeItem(state(), held.uid, held.x, held.z, held.q)) return ui.toast('Impossible ici : ça chevauche, dépasse ou bloque la porte.');
    changed();
  }
  function rotate() { held.q = (held.q + 1) % 4; moveTo(held.x, held.z); }
  function store() { S.storeItem(state(), held.uid); changed(); }
  function sell() {
    const value = S.sellItem(state(), held.uid);
    ui.toast(`Vendu pour ${value} cr.`);
    changed();
  }

  // Aussi utilisé par l'application « Meubles » du smartphone.
  function catalog(onBought) {
    ui.menu('Catalogue de meubles', [
      `Compte : ${state().bank} cr. Livraison immédiate dans votre réserve.`,
      ...Object.entries(FURNITURE).map(([type, def]) => ({
        label: def.name,
        sub: [def.note, def.boost && `effets ×${def.boost}`, def.comfort && `confort +${def.comfort}`].filter(Boolean).join(' · '),
        price: `${def.price} cr`,
        disabled: state().bank < def.price,
        onClick: () => {
          const uid = S.buyFurniture(state(), type);
          if (!uid) return;
          game.save();
          ui.close();
          onBought(uid);
        },
      })),
    ]);
  }

  function reserve() {
    const { storage } = state().home;
    ui.menu('Réserve', [
      !storage.length && 'Aucun meuble en réserve.',
      ...storage.map(item => ({ label: FURNITURE[item.type].name, price: 'Placer', onClick: () => { ui.close(); hold(item.uid); } })),
    ]);
  }

  function painting() {
    const swatches = (title, surface, colors) => [title, ...Object.entries(colors).map(([label, color]) => ({
      label,
      price: state().home[surface] === color ? 'Actuel' : `${PAINT_PRICE} cr`,
      disabled: state().home[surface] === color || state().bank < PAINT_PRICE,
      onClick: () => { if (S.paint(state(), surface, color)) { game.home.refresh(state()); game.save(); painting(); } },
    }))];
    ui.menu('Peinture et sols', [...swatches('Murs', 'walls', WALL_COLORS), ...swatches('Sol', 'floor', FLOOR_COLORS)]);
  }

  function enter() {
    active = true;
    bar.hidden = false;
    toolbar();
  }

  function exit() {
    drop();
    active = false;
    bar.hidden = true;
  }

  function ray(e) {
    const rect = canvas.getBoundingClientRect();
    raycaster.setFromCamera({ x: (e.clientX - rect.left) / rect.width * 2 - 1, y: -(e.clientY - rect.top) / rect.height * 2 + 1 }, camera);
    return raycaster;
  }

  function pointer(e) {
    if (!held) {
      if (e.type !== 'pointerdown') return;
      let hit = ray(e).intersectObjects(game.home.group.children, true)[0]?.object;
      while (hit && !hit.userData.uid) hit = hit.parent;
      if (hit) hold(hit.userData.uid);
      return;
    }
    const point = ray(e).ray.intersectPlane(floor, new THREE.Vector3());
    if (point) moveTo(point.x - home().x, point.z - home().z);
    if (e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button === 0) place();
  }

  function key(e) {
    const letter = e.key.toLowerCase();
    if (e.code === 'Escape') return held ? drop() : exit();
    if (letter === 'b') return exit();
    if (!held) return;
    if (letter === 'r') return rotate();
    if (e.code === 'Enter') { e.preventDefault(); return place(); }
    if (e.code === 'Delete' || e.code === 'Backspace') return store();
    const moves = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    if (moves[e.code]) { e.preventDefault(); moveTo(held.x + moves[e.code][0] * STEP, held.z + moves[e.code][1] * STEP); }
  }

  // Vue plongeante qui montre tout le logement.
  function placeCamera() {
    const h = home();
    const height = Math.max(h.d * 1.15, h.w * 0.95 / camera.aspect) + 3;
    camera.position.set(h.x, height, h.z + height * 0.35);
    camera.lookAt(h.x, 0, h.z + 0.5);
  }

  return { get active() { return active; }, get held() { return held; }, enter, exit, hold, catalog, pointer, key, placeCamera };
}
