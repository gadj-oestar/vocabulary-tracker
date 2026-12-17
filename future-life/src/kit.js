// Petites briques 3D réutilisables.
import * as THREE from 'three';

const materials = new Map();

export function material(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
  return materials.get(key);
}

export const neon = color => material(color, { emissive: color, emissiveIntensity: 0.9 });

const unitBox = new THREE.BoxGeometry(1, 1, 1);

// Boîte posée sur le sol (y = bas de la boîte).
export function box(parent, x, y, z, w, h, d, mat) {
  const mesh = new THREE.Mesh(unitBox, typeof mat === 'number' ? material(mat) : mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = h > 0.3;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function sign(parent, text, x, y, z, color = '#35e0ff', width = 7) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const g = canvas.getContext('2d');
  g.fillStyle = 'rgba(5,10,25,.85)';
  g.fillRect(0, 0, 512, 96);
  g.font = 'bold 52px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 18;
  g.fillStyle = color;
  g.fillText(text, 256, 50, 490);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * 96 / 512),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Façade de gratte-ciel : fenêtres qui s'allument la nuit.
export function windowTexture(seed, litColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 64, 128);
  let r = seed;
  const random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let y = 4; y < 124; y += 10) {
    for (let x = 4; x < 60; x += 10) {
      g.fillStyle = random() > 0.55 ? litColor : '#0b1426';
      g.fillRect(x, y, 6, 6);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function humanoid(shirt, skin = 0x8d5a3b, pants = 0x22293f) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  box(body, 0, 0.85, 0, 0.55, 0.65, 0.32, shirt);
  box(body, 0, 1.52, 0, 0.34, 0.34, 0.34, skin);
  box(body, 0, 1.82, -0.02, 0.37, 0.1, 0.37, 0x14100e);
  box(body, 0, 1.63, 0.175, 0.26, 0.05, 0.02, neon(0x35e0ff));
  const limb = (x, y, w, h, color) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    box(pivot, 0, -h, 0, w, h, w, color);
    body.add(pivot);
    return pivot;
  };
  const legs = [limb(-0.14, 0.85, 0.2, 0.85, pants), limb(0.14, 0.85, 0.2, 0.85, pants)];
  const arms = [limb(-0.37, 1.45, 0.15, 0.65, shirt), limb(0.37, 1.45, 0.15, 0.65, shirt)];
  return { root, body, legs, arms };
}

export function animate(person, pose, t) {
  const { body, legs, arms } = person;
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  for (const l of [...legs, ...arms]) l.rotation.set(0, 0, 0);
  if (pose === 'walk' || pose === 'run') {
    const swing = Math.sin(t * (pose === 'run' ? 12 : 8)) * (pose === 'run' ? 0.9 : 0.55);
    legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing; arms[1].rotation.x = swing;
  } else if (pose === 'lie') {
    body.rotation.x = -Math.PI / 2;
    body.position.set(0, 0.75, 0.9);
  } else if (pose === 'sit') {
    body.position.y = -0.3;
    for (const l of legs) l.rotation.x = -Math.PI / 2;
    for (const a of arms) a.rotation.x = -0.7 + Math.sin(t * 6) * 0.12;
  } else if (pose === 'exercise') {
    body.position.y = -Math.abs(Math.sin(t * 4)) * 0.35;
    arms[0].rotation.z = -Math.abs(Math.sin(t * 4)) * 2.6;
    arms[1].rotation.z = -arms[0].rotation.z;
  } else if (pose === 'eat') {
    arms[1].rotation.x = -1.6 - Math.sin(t * 7) * 0.4;
  } else if (pose === 'wash') {
    for (const a of arms) a.rotation.x = -2 + Math.sin(t * 9) * 0.5;
  } else {
    arms[0].rotation.z = -0.05 - Math.sin(t * 2) * 0.02;
    arms[1].rotation.z = -arms[0].rotation.z;
  }
}

export function carModel(color) {
  const root = new THREE.Group();
  box(root, 0, 0.35, 0, 2, 0.6, 4, material(color, { metalness: 0.5, roughness: 0.3 }));
  box(root, 0, 0.95, -0.2, 1.7, 0.6, 2, material(0x10203a, { metalness: 0.8, roughness: 0.15 }));
  for (const x of [-1, 1]) for (const z of [-1.35, 1.35]) box(root, x, 0, z, 0.3, 0.7, 0.7, 0x111319);
  box(root, 0, 0.6, 2.01, 1.6, 0.14, 0.05, neon(0xdff6ff));
  box(root, 0, 0.6, -2.01, 1.6, 0.14, 0.05, neon(0xff3355));
  box(root, 0, 0.3, 0, 2.05, 0.05, 3.6, neon(0x35e0ff));
  return root;
}
