// Interface : jauges, messages, fenêtres et mini-carte.
import { NEEDS } from './data.js';
import { ROADS, LIMIT } from './world.js';
import { timeLabel } from './sim.js';
import { WEATHERS } from './sky.js';

const $ = id => document.getElementById(id);

export function createUI() {
  let onClose = null;
  const bars = {};
  for (const [key, { label }] of Object.entries(NEEDS)) {
    const row = document.createElement('div');
    row.className = 'need';
    row.innerHTML = `<span>${label}</span><div class="track"><i></i></div>`;
    $('needs').append(row);
    bars[key] = row.querySelector('i');
  }

  const ui = {
    get open() { return !$('panel').hidden; },

    close() {
      if ($('panel').hidden) return;
      $('panel').hidden = true;
      const callback = onClose;
      onClose = null;
      callback?.();
    },

    // items : texte (paragraphe), élément DOM, ou { label, sub, price, disabled, primary, onClick }
    menu(title, items, { closed } = {}) {
      onClose = closed || null;
      $('panel-title').textContent = title;
      const body = $('panel-body');
      body.replaceChildren(...items.filter(Boolean).map(item => {
        if (item instanceof Node) return item;
        if (typeof item === 'string') {
          const p = document.createElement('p');
          p.textContent = item;
          return p;
        }
        const button = document.createElement('button');
        button.className = 'row' + (item.primary ? ' primary' : '');
        button.disabled = !!item.disabled;
        const left = document.createElement('span');
        left.textContent = item.label;
        if (item.sub) {
          const small = document.createElement('small');
          small.textContent = item.sub;
          left.append(small);
        }
        const right = document.createElement('b');
        right.textContent = item.price ?? '';
        button.append(left, right);
        button.onclick = item.onClick;
        return button;
      }));
      $('panel').hidden = false;
      body.querySelector('button:not(:disabled)')?.focus();
    },

    grid(buttons) {
      const div = document.createElement('div');
      div.className = 'apps';
      for (const { label, onClick } of buttons) {
        const button = document.createElement('button');
        button.textContent = label;
        button.onclick = onClick;
        div.append(button);
      }
      return div;
    },

    toast(text) {
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = text;
      $('toasts').append(el);
      while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
      setTimeout(() => el.remove(), 5000);
    },

    prompt(text) {
      $('prompt').hidden = !text;
      if (text) $('prompt').textContent = text;
    },

    activity(label, progress) {
      $('activity').hidden = label === null;
      if (label === null) return;
      $('activity-label').textContent = label;
      $('activity-bar').style.width = `${progress * 100}%`;
    },

    drive(text) {
      $('drive').hidden = !text;
      if (text) $('drive').textContent = text;
    },

    mission(text) {
      $('mission').hidden = !text;
      if (text) $('mission').textContent = `🎯 ${text}`;
    },

    hud(state, weather, where) {
      $('clock').textContent = `Jour ${state.day} · ${timeLabel(state.minute)}`;
      $('weather').textContent = WEATHERS[weather];
      $('money').textContent = `💳 ${state.bank} cr · 💵 ${state.cash} cr`;
      for (const [key, bar] of Object.entries(bars)) {
        const value = state.needs[key];
        bar.style.width = `${value}%`;
        bar.style.background = value < 20 ? 'var(--bad)' : value < 45 ? 'var(--warn)' : 'var(--cyan)';
      }
      $('where').textContent = where;
    },

    minimap(world, player, car, target) {
      const canvas = $('minimap'), g = canvas.getContext('2d');
      const size = canvas.width, scale = size / (LIMIT * 2);
      const at = v => (v + LIMIT) * scale;
      g.fillStyle = '#1b2440';
      g.fillRect(0, 0, size, size);
      g.fillStyle = '#0b0f1c';
      for (const r of ROADS) {
        g.fillRect(at(r - 5), 0, 10 * scale, size);
        g.fillRect(0, at(r - 5), size, 10 * scale);
      }
      for (const b of world.buildings) {
        g.fillStyle = b.color;
        g.fillRect(at(b.x - b.w / 2), at(b.z - b.d / 2), b.w * scale, b.d * scale);
      }
      const dot = (x, z, color, r) => {
        g.fillStyle = color;
        g.beginPath();
        g.arc(at(x), at(z), r, 0, Math.PI * 2);
        g.fill();
      };
      if (target) { dot(target.x, target.z, '#ffffff', 5); dot(target.x, target.z, '#ff3355', 3); }
      dot(car.x, car.z, '#ffc857', 3);
      dot(player.x, player.z, '#ffffff', 3.5);
    },
  };

  $('panel-close').onclick = () => ui.close();
  return ui;
}
