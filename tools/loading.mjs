// Pantalla de carga pintada con Codixel (https://github.com/mankidev/codixel, MIT, copia en tools/vendor/codixel).
// Escena de 320x180: cielo violeta con nebulosa y estrellas, montañas, ruinas y pinos a los lados, un camino de losas
// y, al fondo, una Grieta de Umbra abierta en el aire. El Arcanista la mira de espaldas, en silueta contra su luz.
// Genera tres imágenes que index.html anima solo con CSS (no espera al JavaScript del juego):
//  - assets/loading-bg.png    fondo fijo (320x180)
//  - assets/loading-rift.png  la grieta: 12 cuadros en tira (RIFT_W x RIFT_H cada uno), va en RIFT_X, RIFT_Y
//  - assets/loading-hero.png  el Arcanista en silueta: 8 cuadros en tira (48x46), sacados de assets/art.png; va en (100, 101)
// Uso: node tools/loading.mjs   (necesita assets/art.png y art.json, que genera tools/build-art.mjs)
import { createRequire } from 'module';
import { readFileSync, writeFileSync } from 'fs';

const require = createRequire(import.meta.url);
const P = require('./vendor/codixel/pixel.js');
const OUT = new URL('../assets/', import.meta.url);
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cols = (list) => list.map((h) => P.col(hex(h)));
const TAU = Math.PI * 2;
const smooth = (a, b, v) => { const u = P.clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };

export const W = 320, H = 180, HORIZON = 118;
export const RIFT_X = 112, RIFT_Y = 14, RIFT_W = 96, RIFT_H = 126, RIFT_FRAMES = 12;
const CX = 160; // centro de la grieta en la escena

// Paleta: la del juego (fondo #07060a) con el violeta de la Grieta de Umbra.
const SKY = cols(['#07060a', '#0c0914', '#130d22', '#1c1232', '#281844', '#3a2160']);
const NEB = cols(['#281844', '#3a2160', '#53307e', '#6e44a0']);
const MT1 = cols(['#110b1d', '#170f27', '#211735', '#5a3f8c']);
const MT2 = cols(['#0d0a16', '#120e1e', '#1e1632', '#3e2c66']);
const GND = cols(['#07060a', '#0b0911', '#100d19', '#171226', '#221a38', '#33245a', '#4f3486']);
const STONE = cols(['#0a0810', '#120e1c', '#1b1529', '#272039', '#3a3054', '#5c4c86']);
const PINE = cols(['#06050a', '#0b0a12', '#13101e', '#2c2050']);
const RIFT = cols(['#12081f', '#260d44', '#401872', '#6428a8', '#8e4ad8', '#b98af4', '#e6d2ff', '#ffffff']);
export const PAGE_TOP = '#07060a', PAGE_BOTTOM = '#07060a';

// ---------------- Fondo ----------------
function background() {
  const b = new P.Buf(W, H);
  const rnd = P.rng(7);
  // Luz de la grieta: cuánto llega a cada punto de la escena.
  const glow = (x, y) => Math.exp(-(((x - CX) / 78) ** 2) - (((y - 72) / 62) ** 2));

  // Cielo con nebulosa alrededor de la grieta.
  for (let y = 0; y < HORIZON + 8; y++) for (let x = 0; x < W; x++) {
    const n = P.fbm(x * 0.018, y * 0.04, 4, 3), g = glow(x, y);
    let v = (y / (HORIZON + 10)) ** 1.6 * 0.62 + g * (0.25 + n * 0.55) + (n - 0.5) * 0.08;
    if (y < 3) v = 0;
    b.put(y * W + x, SKY[P.ditherIndex(P.clamp(v), SKY.length, x, y, 0.4)]);
    // Jirones de nebulosa más claros, con forma de corriente que sube hacia la grieta.
    const s = P.fbm(x * 0.03 + y * 0.012, y * 0.07, 4, 9);
    const neb = (s - 0.52) * 3.2 * g;
    if (neb > 0.05) b.put(y * W + x, NEB[P.ditherIndex(P.clamp(neb), NEB.length, x, y, 0.45)]);
  }
  // Estrellas: muchas tenues, pocas brillantes con cruz.
  const STAR = cols(['#3a2c5a', '#6a5a96', '#b8a8e8', '#ffffff']);
  for (let k = 0; k < 150; k++) {
    const x = Math.floor(rnd() * W), y = Math.floor(3 + rnd() * (HORIZON - 20) * (rnd() * 0.6 + 0.4));
    if (Math.abs(x - CX) < 18 && y > 10) continue;
    const m = rnd();
    b.pset(x, y, STAR[m < 0.6 ? 0 : m < 0.88 ? 1 : 2]);
    if (m > 0.965) { b.pset(x, y, STAR[3]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.pset(x + dx, y + dy, STAR[1]); }
  }

  // Montañas: dos capas, más bajas cerca de la grieta para no taparla, con el filo iluminado de violeta.
  const ridge = (x, base, amp, f, s) => {
    const open = 0.35 + 0.65 * smooth(18, 120, Math.abs(x - CX));
    return base - (P.fbm(x * f, 0.5, 5, s) * 0.8 + Math.abs(P.noise(x * f * 3, 2, s + 1) - 0.5) * 0.5) * amp * open;
  };
  for (let x = 0; x < W; x++) {
    const r1 = Math.round(ridge(x, HORIZON + 2, 58, 0.012, 11)), r2 = Math.round(ridge(x, HORIZON + 4, 30, 0.026, 21));
    for (let y = r1; y < HORIZON + 6; y++) {
      const d = y - r1, lit = glow(x, y) * (d < 2 ? 1 : 0.35) + (P.fbm(x * 0.08, y * 0.08, 3, 5) - 0.5) * 0.25;
      b.put(y * W + x, MT1[P.ditherIndex(P.clamp(d < 1 ? 0.55 + lit * 0.6 : 0.15 + lit * 0.5 - d * 0.004), MT1.length, x, y, 0.4)]);
    }
    for (let y = r2; y < HORIZON + 8; y++) {
      const d = y - r2, lit = glow(x, y) * 1.3;
      b.put(y * W + x, MT2[P.ditherIndex(P.clamp(d < 1 ? 0.35 + lit * 0.7 : 0.1 + lit * 0.3), MT2.length, x, y, 0.4)]);
    }
  }

  // Suelo: oscurece hacia abajo; la grieta derrama luz violeta delante de ella.
  for (let y = HORIZON + 4; y < H; y++) for (let x = 0; x < W; x++) {
    const n = P.fbm(x * 0.05, y * 0.12, 4, 31), depth = (y - HORIZON) / (H - HORIZON);
    const pool = Math.exp(-(((x - CX) / (40 + depth * 70)) ** 2) - (((y - 130) / 22) ** 2));
    let v = 0.4 - depth * 0.38 + (n - 0.5) * 0.22 + pool * 0.8;
    if (y >= H - 3) v = 0;
    b.put(y * W + x, GND[P.ditherIndex(P.clamp(v), GND.length, x, y, 0.4)]);
  }
  // Borde del suelo contra las montañas, roto.
  for (let x = 0; x < W; x++) {
    const y = HORIZON + 4 + Math.round((P.noise(x * 0.2, 4, 3) - 0.5) * 3);
    b.pset(x, y, GND[P.clamp(Math.round(2 + glow(x, y) * 4), 0, 6)]);
  }

  // Camino de losas hacia la grieta, en perspectiva.
  let row = 0;
  for (let y = 124; y < H; row++) {
    const depth = (y - 124) / (H - 124), hgt = Math.max(1, Math.round(1 + depth * 9)), half = 3 + (y - 124) * 0.72;
    const n = Math.max(1, Math.round(half / (3 + depth * 7)));
    for (let k = 0; k < n * 2; k++) {
      const off = row % 2 ? 0.5 : 0, x0 = CX - half + ((k + off) / (n * 2)) * half * 2, x1 = CX - half + ((k + off + 1) / (n * 2)) * half * 2 - 1;
      if (x1 > CX + half) continue;
      const lit = Math.exp(-(((y - 124) / 26) ** 2)) * 0.6, brk = P.hash(k, row, 5);
      if (brk < 0.12) continue; // losa que falta
      for (let yy = y; yy < Math.min(H - 2, y + hgt - 1); yy++) for (let xx = Math.round(x0); xx <= Math.round(x1); xx++) {
        const v = 0.38 + lit - (yy - y) / hgt * 0.15 + (P.hash(xx, yy, 2) - 0.5) * 0.14 - depth * 0.15;
        b.pset(xx, yy, STONE[P.ditherIndex(P.clamp(v), STONE.length, xx, yy, 0.35)]);
      }
      for (let xx = Math.round(x0); xx <= Math.round(x1); xx++) if (y < H - 2) b.pset(xx, y, STONE[Math.min(5, 3 + Math.round(lit * 3))]);
      if (brk > 0.82 && hgt > 4) b.line(x0 + 2, y + 1, x0 + 4, y + hgt - 2, STONE[0]); // grieta en la losa
    }
    y += hgt;
  }

  // Piedras sueltas por el suelo.
  for (let k = 0; k < 46; k++) {
    const x = rnd() * W, y = HORIZON + 8 + rnd() ** 1.4 * (H - HORIZON - 12);
    if (Math.abs(x - CX) < 8 + (y - 128) * 0.7) continue;
    const r = 0.8 + ((y - HORIZON) / (H - HORIZON)) * 2.2 * rnd(), lit = glow(x, y);
    b.blob(x, y, r, STONE[1], 1, 0, 0.6);
    b.pset(x + (x < CX ? 1 : -1) * Math.floor(r * 0.5), y - Math.floor(r * 0.5), STONE[2 + Math.round(lit * 3)]);
  }

  // Pinos en silueta a los dos lados.
  const pine = (x, base, h, s) => {
    const tiers = 5, rim = x < CX ? 1 : -1;
    for (let j = 0; j < tiers; j++) {
      const t0 = base - h + (j / tiers) * h * 0.82, t1 = t0 + h * 0.3, wid = h * (0.12 + j * 0.055);
      for (let py = Math.floor(t0); py <= t1; py++) {
        const u = (py - t0) / (t1 - t0), w = wid * u + (u > 0.85 ? (P.hash(py, j, s) - 0.5) * 2 : 0);
        for (let dx = -Math.round(w); dx <= Math.round(w); dx++) {
          const px = Math.round(x + dx), edge = rim * dx >= Math.round(w) - 1;
          const g = glow(px, py) * 2.4;
          b.pset(px, py, edge && P.bt(px, py) < g ? PINE[3] : edge || rim * dx > w * 0.35 ? PINE[2] : PINE[dx * rim > -w * 0.3 ? 1 : 0]);
        }
        // Puntas de las ramas.
        if (u > 0.9) for (const sd of [-1, 1]) if (P.hash(py, sd, s + j) < 0.6) b.pset(x + sd * (Math.round(w) + 1), py - 1, PINE[sd === rim ? 2 : 0]);
      }
    }
    b.rect(x - 1, base - h * 0.15, x + 2, base + 3, PINE[0]);
  };
  for (const [x, base, h, s] of [[6, 170, 92, 1], [26, 160, 70, 2], [-6, 186, 110, 3], [44, 150, 46, 4], [314, 172, 96, 5], [292, 160, 70, 6], [328, 186, 110, 7], [276, 150, 44, 8]]) pine(x, base, h, s);

  // Ruinas: columna rota a la izquierda y estatua sin cabeza a la derecha, iluminadas por el lado de la grieta.
  const lit = (x, y, side) => STONE[Math.min(5, 3 + Math.round(glow(x, y) * 2.5 * (side ? 1 : 0)))];
  // Columna.
  { const x0 = 82, x1 = 94, base = 150, top = 92;
    for (let y = top; y < base; y++) {
      const t = y < top + 8 ? Math.round((P.hash(y, 1, 9) - 0.5) * 6) : 0;
      for (let x = x0; x <= x1; x++) {
        if (y < top + 8 && (x - x0) * 0.8 > (y - top) * 1.3 + t + 2) continue; // rotura en diagonal
        const col = (x - x0) % 4 === 0 ? STONE[1] : x >= x1 - 1 ? lit(x, y, 1) : STONE[2];
        b.pset(x, y, col);
      }
    }
    b.rect(x0 - 2, base - 4, x1 + 3, base, STONE[2]); b.line(x0 - 2, base - 4, x1 + 2, base - 4, STONE[3]);
    b.line(x1 + 2, base - 4, x1 + 2, base - 1, lit(x1, base, 1));
    // Trozos caídos.
    b.blob(x1 + 9, base - 1, 3, STONE[2], 1, 0, 0.6); b.pset(x1 + 10, base - 3, STONE[4]);
    b.blob(x0 - 6, base - 0.5, 2.2, STONE[1], 1, 0, 0.6);
    for (const [mx, my] of [[x0 + 1, base - 12], [x0 + 2, base - 11], [x0 + 1, base - 22]]) b.pset(mx, my, '#2a4430'); // musgo
  }
  // Estatua: pedestal, cuerpo con capa y un brazo con espada partida.
  { const cx = 236, base = 146;
    b.rect(cx - 9, base - 8, cx + 10, base, STONE[2]); b.line(cx - 9, base - 8, cx + 9, base - 8, STONE[3]);
    b.line(cx - 9, base - 7, cx - 9, base - 1, lit(cx - 9, base, 1));
    b.poly([[cx - 6, base - 8], [cx + 6, base - 8], [cx + 4, base - 30], [cx - 4, base - 30]], STONE[2]);
    b.poly([[cx - 4, base - 30], [cx + 4, base - 30], [cx + 3, base - 40], [cx - 3, base - 40]], STONE[2]);
    b.line(cx - 6, base - 9, cx - 4, base - 39, lit(cx - 6, base - 20, 1)); b.line(cx - 5, base - 9, cx - 4, base - 30, lit(cx, base, 1));
    b.line(cx + 2, base - 32, cx + 1, base - 22, STONE[1]); // pliegue
    b.line(cx - 3, base - 36, cx - 10, base - 30, STONE[3]); b.line(cx - 10, base - 30, cx - 13, base - 44, STONE[4]); // brazo y espada
    b.line(cx - 12, base - 31, cx - 15, base - 33, STONE[3]);
    b.pset(cx - 1, base - 41, STONE[1]); b.pset(cx + 1, base - 42, STONE[2]); // cuello roto
    b.blob(cx + 14, base + 1, 2.6, STONE[1], 1, 0, 0.6); b.pset(cx + 13, base - 1, STONE[3]); // cabeza caída
  }

  // Viñeta: oscurece las esquinas con trama.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - CX) / (W * 0.62), dy = (y - H * 0.48) / (H * 0.66), v = dx * dx + dy * dy;
    if (P.bt(x, y) < (v - 0.62) * 1.6) b.put(y * W + x, SKY[0]);
  }
  for (let x = 0; x < W; x++) for (let y = H - 2; y < H; y++) b.put(y * W + x, SKY[0]);
  return b;
}

// ---------------- Grieta (animada) ----------------
// Un desgarro vertical en el aire: borde blanco violeta, interior que fluye hacia arriba, halo tramado,
// chispas que suben hacia ella, rocas que flotan a su alrededor y un relámpago cada tanto.
function riftFrame(i) {
  const b = new P.Buf(RIFT_W, RIFT_H), ph = (i / RIFT_FRAMES) * TAU, cx = CX - RIFT_X;
  b.ox = 0; b.oy = 0;
  const top = 14, bot = 112, len = bot - top;
  // Forma: ancho por fila y eje que serpentea un poco. La silueta respira levemente.
  const half = (y) => {
    const u = (y - top) / len;
    if (u <= 0 || u >= 1) return 0;
    const base = Math.pow(Math.sin(Math.PI * u), 0.9) * 13 * (1 + 0.05 * Math.sin(ph));
    return base * (0.82 + 0.36 * P.fbm(u * 5, 1.3, 3, 4)) + (P.hash(y, 3, 1) - 0.5) * 1.4;
  };
  const axis = (y) => cx + Math.sin(((y - top) / len) * 5.2 + 0.6) * 3.2;
  // Halo tramado alrededor (se ve como luz contra el cielo).
  for (let y = 0; y < RIFT_H; y++) for (let x = 0; x < RIFT_W; x++) {
    const h = Math.max(half(y), 1), ax = axis(Math.min(Math.max(y, top), bot));
    const dy = y < top ? top - y : y > bot ? y - bot : 0;
    const d = Math.hypot(Math.max(0, Math.abs(x - ax) - h) * 1.15, dy * 1.8);
    if (d <= 0) continue;
    const a = Math.exp(-d / (5.5 + 1.2 * Math.sin(ph + y * 0.05)));
    if (P.bt(x, y) < a * 0.75) b.put(y * RIFT_W + x, RIFT[a > 0.6 ? 4 : a > 0.32 ? 3 : 2]);
  }
  // Interior: corriente que sube (ruido que se repite cada 12 cuadros).
  for (let y = top; y <= bot; y++) {
    const h = half(y), ax = axis(y);
    for (let x = Math.floor(ax - h - 1); x <= Math.ceil(ax + h + 1); x++) {
      const d = Math.abs(x + 0.5 - ax) / Math.max(h, 0.5);
      if (d > 1) continue;
      const n = P.loopNoise(x * 0.16, y * 0.07, i, RIFT_FRAMES, 1.1, 3, 7);
      const swirl = Math.sin(y * 0.22 - ph * 2 + (x - ax) * 0.5) * 0.5 + 0.5;
      let v = 0.12 + n * 0.42 + swirl * 0.18 - (1 - d) * 0.12;
      if (d > 0.78) v = 0.72 + (d - 0.78) * 1.2; // borde que arde
      b.pset(x, y, RIFT[P.ditherIndex(P.clamp(v), RIFT.length, x, y, 0.45)]);
    }
    // Filo: el píxel más exterior de cada lado, casi blanco.
    b.pset(Math.floor(ax - h), y, RIFT[6]); b.pset(Math.ceil(ax + h), y, RIFT[6 + (P.hash(y, i, 3) < 0.3 ? 1 : 0)]);
  }
  // Puntas: hilos de luz que se estiran arriba y abajo.
  for (let k = 0; k < 7; k++) { b.pset(axis(top) + Math.sin(k + ph) * 0.6, top - k, RIFT[k < 3 ? 6 : 4]); b.pset(axis(bot) + Math.sin(k - ph) * 0.6, bot + k, RIFT[k < 3 ? 6 : 4]); }
  // Chispas que suben y se meten en la grieta.
  for (let k = 0; k < 16; k++) {
    const u = ((i / RIFT_FRAMES) + k / 16) % 1, side = k % 2 ? 1 : -1, sy = bot + 6 - u * 70 - (k % 5) * 4;
    const x = axis(Math.min(Math.max(sy, top), bot)) + side * (6 + (1 - u) * (14 + (k % 4) * 6)) + Math.sin(u * 9 + k) * 2;
    b.pset(x, sy, RIFT[u < 0.65 ? 5 : 7]);
    if (u < 0.4) b.pset(x, sy + 1, RIFT[3]);
  }
  // Rocas flotando (suben y bajan, iluminadas del lado de la grieta).
  for (const [rx, ry, r, s] of [[cx - 30, 40, 3, 0], [cx + 28, 30, 2.4, 1.7], [cx - 24, 82, 2, 3.1], [cx + 33, 74, 3.4, 4.4], [cx + 18, 104, 1.6, 5.5]]) {
    const y = ry + Math.round(Math.sin(ph + s) * 1.6);
    b.blob(rx, y, r, STONE[1], 1, 0, 0.75); b.blob(rx + 0.5, y + r * 0.6, r * 0.6, STONE[0], 1, 0, 0.6);
    const side = rx < cx ? 1 : -1;
    for (let dy = -Math.floor(r * 0.6); dy <= Math.floor(r * 0.3); dy++) b.pset(rx + side * Math.floor(r - 0.5), y + dy, RIFT[4]);
    b.pset(rx + side * Math.floor(r - 1.5), y - Math.floor(r * 0.6), RIFT[5]);
  }
  // Relámpago: en dos cuadros salta del borde hacia afuera.
  const bolt = (sx, sy, dir, seed) => {
    let x = sx, y = sy; const rnd = P.rng(seed);
    for (let k = 0; k < 9; k++) {
      const nx = x + dir * (1 + Math.round(rnd() * 2)), ny = y + Math.round((rnd() - 0.5) * 4);
      b.line(x, y, nx, ny, RIFT[k < 5 ? 7 : 5]); x = nx; y = ny;
      if (k === 4) { let bx = x, by = y; for (let j = 0; j < 3; j++) { const nbx = bx + dir * 2, nby = by + 2; b.line(bx, by, nbx, nby, RIFT[4]); bx = nbx; by = nby; } }
    }
  };
  if (i === 3) bolt(axis(46) + half(46), 46, 1, 11);
  if (i === 4) bolt(axis(46) + half(46), 46, 1, 12);
  if (i === 9) bolt(axis(78) - half(78), 78, -1, 13);
  // Pulso de luz en el suelo, bajo la grieta.
  const gy = RIFT_H - 6, pr = 16 + 3 * Math.sin(ph);
  b.ring(cx, gy, pr, 1, RIFT[3], 0.5, 0.25); b.ring(cx, gy, pr * 0.6, 1, RIFT[4], 0.6, 0.25);
  return b;
}

// ---------------- Arcanista en silueta ----------------
function hero() {
  const art = JSON.parse(readFileSync(new URL('art.json', OUT), 'utf8'));
  const sheet = P.load(new URL('art.png', OUT).pathname);
  const a = art.player_idle, out = new P.Buf(a.w * a.f.length, a.h);
  const SIL = cols(['#06050b', '#0e0a18', '#5c3a9a', '#a77ae8', '#e6d2ff']);
  a.f.forEach(([fx, fy], i) => {
    const fr = P.crop(sheet, fx, fy, a.w, a.h), s = (x, y) => x >= 0 && y >= 0 && x < a.w && y < a.h && fr.px[y * a.w + x] >>> 24;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      if (!s(x, y)) continue;
      // La luz viene de detrás y de arriba: contorno de arriba más claro, laterales violeta.
      let c = SIL[0];
      const up = !s(x, y - 1), lft = !s(x - 1, y), rgt = !s(x + 1, y);
      if (up) c = y < a.h * 0.45 ? SIL[4] : SIL[3];
      else if (lft || rgt) c = y < a.h * 0.7 ? SIL[3] : SIL[2];
      else if (!s(x, y - 2) || !s(x - 2, y) || !s(x + 2, y)) c = SIL[1];
      // El cristal del báculo sigue brillando.
      const [r, g, bb] = P.unpack(fr.px[y * a.w + x]);
      if (y < a.h * 0.5 && g > 170 && bb > 170 && r < 160) c = P.col(hex('#8af0ff'));
      out.px[y * out.w + i * a.w + x] = c;
    }
  });
  return out;
}

const bg = background();
writeFileSync(new URL('loading-bg.png', OUT), P.png(bg));
const strip = new P.Buf(RIFT_W * RIFT_FRAMES, RIFT_H);
for (let i = 0; i < RIFT_FRAMES; i++) { const f = riftFrame(i); for (let y = 0; y < RIFT_H; y++) for (let x = 0; x < RIFT_W; x++) strip.px[y * strip.w + i * RIFT_W + x] = f.px[y * RIFT_W + x]; }
writeFileSync(new URL('loading-rift.png', OUT), P.png(strip));
writeFileSync(new URL('loading-hero.png', OUT), P.png(hero()));

if (process.argv.includes('--preview')) {
  // Cuadro 0 compuesto y ampliado x3, para revisar la escena.
  const sc = new P.Buf(W, H); sc.px.set(bg.px);
  const f = riftFrame(0);
  for (let y = 0; y < RIFT_H; y++) for (let x = 0; x < RIFT_W; x++) { const c = f.px[y * RIFT_W + x]; if (c >>> 24) sc.px[(y + RIFT_Y) * W + x + RIFT_X] = c; }
  const h = hero();
  for (let y = 0; y < 46; y++) for (let x = 0; x < 48; x++) { const c = h.px[y * h.w + x]; if (c >>> 24) sc.px[(y + 101) * W + x + 100] = c; }
  writeFileSync('/tmp/loading-preview.png', P.png(sc.scaled(3)));
}
console.log('loading-bg.png, loading-rift.png, loading-hero.png listos');
