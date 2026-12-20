// Arena circular del Asalto a los antiguos: suelo dentro de un círculo de radio R (en baldosas)
// alrededor del centro del mapa, muro en el resto.
export function generateArena(R, rng = Math.random) {
  const grid = new Uint8Array(MAP_W * MAP_H).fill(1);
  const floor = [];
  const cx = MAP_W / 2, cy = MAP_H / 2;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < (R + 1.2) ** 2) { grid[y * MAP_W + x] = 0; floor.push(y * MAP_W + x); }
    }
  }
  const shade = new Uint8Array(grid.length);
  for (let i = 0; i < shade.length; i++) shade[i] = (rng() * 255) | 0;
  return { grid, floor, shade };
}

// Generación procedural de cuevas con autómata celular.
import { MAP_W, MAP_H } from './config.js';

export function generateMap(rng = Math.random) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const grid = new Uint8Array(MAP_W * MAP_H); // 1 = muro, 0 = suelo
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const edge = x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2;
        grid[y * MAP_W + x] = edge || rng() < 0.45 ? 1 : 0;
      }
    }
    let cur = grid;
    for (let it = 0; it < 5; it++) {
      const next = new Uint8Array(cur.length);
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          if (x < 1 || y < 1 || x >= MAP_W - 1 || y >= MAP_H - 1) { next[y * MAP_W + x] = 1; continue; }
          let walls = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (dx || dy) walls += cur[(y + dy) * MAP_W + x + dx];
          }
          next[y * MAP_W + x] = walls >= 5 || (it < 2 && walls <= 1) ? 1 : 0;
        }
      }
      cur = next;
    }
    // Conservar sólo la región conectada más grande.
    const region = new Int32Array(cur.length).fill(-1);
    let best = -1, bestSize = 0, id = 0;
    const stack = [];
    for (let i = 0; i < cur.length; i++) {
      if (cur[i] || region[i] !== -1) continue;
      let size = 0;
      stack.push(i); region[i] = id;
      while (stack.length) {
        const c = stack.pop(); size++;
        const cx = c % MAP_W, cy = (c / MAP_W) | 0;
        const nb = [c - 1, c + 1, c - MAP_W, c + MAP_W];
        const ok = [cx > 0, cx < MAP_W - 1, cy > 0, cy < MAP_H - 1];
        for (let k = 0; k < 4; k++) {
          const n = nb[k];
          if (ok[k] && !cur[n] && region[n] === -1) { region[n] = id; stack.push(n); }
        }
      }
      if (size > bestSize) { bestSize = size; best = id; }
      id++;
    }
    if (bestSize < MAP_W * MAP_H * 0.35) continue;
    const floor = [];
    for (let i = 0; i < cur.length; i++) {
      if (region[i] !== best) cur[i] = 1; else floor.push(i);
    }
    // Variación visual por baldosa.
    const shade = new Uint8Array(cur.length);
    for (let i = 0; i < shade.length; i++) shade[i] = (rng() * 255) | 0;
    return { grid: cur, floor, shade };
  }
  throw new Error('No se pudo generar el mapa');
}
