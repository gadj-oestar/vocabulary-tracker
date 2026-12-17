// Cycle jour/nuit et météo.
import * as THREE from 'three';

export const WEATHERS = { clair: '☀️ Dégagé', pluie: '🌧️ Pluie', brume: '🌫️ Brume' };

export function createSky(scene, world) {
  const hemi = new THREE.HemisphereLight(0xbfd8ff, 0x302a3f, 1);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -35;
  cam.right = cam.top = 35;
  cam.far = 150;
  scene.add(hemi, sun, sun.target);
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0x000000, 60, 220);

  const drops = new Float32Array(1500 * 3);
  for (let i = 0; i < drops.length; i += 3) {
    drops[i] = Math.random() * 50 - 25;
    drops[i + 1] = Math.random() * 20;
    drops[i + 2] = Math.random() * 50 - 25;
  }
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(drops, 3));
  const rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.09, transparent: true, opacity: 0.7 }));
  scene.add(rain);

  const night = new THREE.Color(0x0a0f24), day = new THREE.Color(0x7fb2e8), dusk = new THREE.Color(0xd9708f);
  const grey = new THREE.Color(0x4d5a75);
  let weather = 'clair', nextChange = 180;

  return {
    get weather() { return weather; },
    update(state, focus, dt, gameMinutes, indoors = false) {
      nextChange -= gameMinutes;
      if (nextChange <= 0) {
        const roll = Math.random();
        weather = roll < 0.6 ? 'clair' : roll < 0.85 ? 'pluie' : 'brume';
        nextChange = 120 + Math.random() * 240;
      }
      const hour = state.minute / 60;
      const light = THREE.MathUtils.clamp(Math.sin((hour - 6) / 12 * Math.PI) * 1.6, 0, 1);
      const twilight = Math.max(0, 1 - Math.abs(hour - 6.5) / 1.5, 1 - Math.abs(hour - 18) / 1.5);
      scene.background.copy(night).lerp(day, light).lerp(dusk, twilight * 0.6);
      if (weather !== 'clair') scene.background.lerp(grey, 0.5 * light);
      scene.fog.color.copy(scene.background);
      scene.fog.near = weather === 'brume' ? 15 : 60;
      scene.fog.far = weather === 'brume' ? 80 : 230;
      hemi.intensity = 1.3 + light * 0.5;
      sun.intensity = light * (weather === 'clair' ? 2 : 0.8);
      const angle = (hour - 6) / 12 * Math.PI;
      sun.position.set(focus.x + Math.cos(angle) * 50, Math.max(8, Math.sin(angle) * 60), focus.z + 20);
      sun.target.position.copy(focus);
      for (const m of world.windows) m.emissiveIntensity = 1.1 - light * 0.9;

      rain.visible = weather === 'pluie' && !indoors;
      if (rain.visible) {
        for (let i = 1; i < drops.length; i += 3) drops[i] = (drops[i] - 18 * dt + 20) % 20;
        rainGeometry.attributes.position.needsUpdate = true;
        rain.position.set(focus.x, 0, focus.z);
      }
    },
  };
}
