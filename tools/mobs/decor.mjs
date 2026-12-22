// Decorado del campamento pintado con Codixel desde la hoja de referencia: la Grieta de Umbra (portal con
// piedras rúnicas), el arco del Asalto, la forja, la pared de herramientas, el banco, la mesa de la
// Encantadora, la fogata, tiendas, pinos, cajas, barriles, farolas, estatuas y las baldosas del suelo.
import { brush, shader, lerp, TAU } from './comun.mjs';

const D = {
  st0: '#121018', st1: '#24222c', st2: '#36343f', st3: '#4c4a56', st4: '#686672', st5: '#8a8894',
  w0: '#1a100a', w1: '#2e1c10', w2: '#4a2e18', w3: '#6a4424', w4: '#8e5e34', w5: '#b07c48',
  c0: '#3a3424', c1: '#6a5e40', c2: '#968660', c3: '#bcac80', c4: '#dcd0a4',
  pn0: '#0a1410', pn1: '#12261c', pn2: '#1c3a28', pn3: '#2a5034', pn4: '#3a6a40',
  g0: '#141c10', g1: '#1e2c16', g2: '#2a3a1c', g3: '#364a22', g4: '#46602a',
  dt0: '#1c140e', dt1: '#2c2016', dt2: '#3e2e1e', dt3: '#523e28', dt4: '#6a5034',
  m0: '#1e1e26', m1: '#3a3a46', m2: '#62626e', m3: '#9a9aa6',
  f0: '#7a1a08', f1: '#d04010', f2: '#ff8a20', f3: '#ffd060', f4: '#fff8d0',
  v0: '#1a0830', v1: '#3a1470', v2: '#6a2ac0', v3: '#a050ff', v4: '#d8a0ff', v5: '#ffffff',
  b0: '#0a1030', b1: '#1a3080', b2: '#3a6ae0', b3: '#90b8ff', b4: '#e0f0ff',
  t0: '#0a3a3a', t1: '#1a8a8a', t2: '#40e0d0', t3: '#b0fff4',
  pa0: '#6a5a3a', pa1: '#b8a478', pa2: '#e8dcb8', pot1: '#7a2a8a', pot2: '#40a050',
};
const RAMPS = [['st0', 'st1', 'st2', 'st3', 'st4', 'st5'], ['w0', 'w1', 'w2', 'w3', 'w4', 'w5'], ['c0', 'c1', 'c2', 'c3', 'c4'], ['pn0', 'pn1', 'pn2', 'pn3', 'pn4'], ['m0', 'm1', 'm2', 'm3'], ['pa0', 'pa1', 'pa2']];

export function decor(P, hex) {
  const shade = shader(P, hex, RAMPS.map((r) => r.map((k) => D[k])));
  const one = (w, h, fn) => { const g = brush(P, hex, w, h); fn(g); return shade(g.b); };
  const many = (n, w, h, fn) => Array.from({ length: n }, (_, i) => one(w, h, (g) => fn(g, i, (i / n) * TAU)));
  // Llamas en bucle: lenguas que suben y se afinan. x, base y, ancho, alto.
  function flames(g, x, y, w, h, ph, k = 1) {
    for (let i = 0; i < 9; i++) {
      const u = ((ph / TAU) * 2 + i / 9) % 1, ox = Math.sin(i * 2.7) * w * 0.4 + Math.sin(ph * 2 + i) * 1;
      const r = (1 - u) * w * 0.32 * k + 0.4;
      g.blob(x + ox, y - u * h * k, r, u < 0.25 ? D.f3 : u < 0.55 ? D.f2 : u < 0.8 ? D.f1 : D.f0);
    }
    g.blob(x, y - 1, w * 0.3 * k, D.f2, 0.6); g.blob(x, y - 1.5, w * 0.16 * k, D.f4, 0.6);
  }
  // Piedra rúnica: losa con runa brillante.
  function runestone(g, x, y, glow, cA = D.v3, cB = D.v4) {
    g.poly([[x - 3, y], [x - 3.5, y - 8], [x - 1.5, y - 11], [x + 2, y - 10], [x + 3, y], [x, y + 1]], D.st2);
    g.line([x - 3.5, y - 8], [x - 1.5, y - 11], D.st4);
    g.line([x - 1, y - 8], [x, y - 6], glow > 0.5 ? cB : cA); g.line([x, y - 6], [x - 1, y - 4], cA); g.px(x + 1, y - 7, cA);
    g.px(x + 3, y - 1, D.g4); g.px(x - 3, y, D.g3); // musgo
  }
  const out = {};

  // ---- Grieta de Umbra: portal violeta en espiral sobre un estrado de piedra con cuatro piedras rúnicas ----
  out.portal = many(12, 72, 60, (g, i, ph) => {
    const cx = 36, cy = 50;
    g.blob(cx, cy, 25, D.st1, 0.42); g.blob(cx, cy - 0.5, 22, D.st2, 0.38); g.ring(cx, cy - 0.5, 15, 1, D.st1, 0.38);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.line([cx + Math.cos(a) * 15, cy + Math.sin(a) * 6], [cx + Math.cos(a) * 22, cy + Math.sin(a) * 8.5], D.st1); }
    g.ring(cx, cy - 0.5, 9, 1.5, D.v2, 0.38); // círculo de luz en el suelo
    const gl = (k) => 0.5 + 0.5 * Math.sin(ph + k);
    runestone(g, cx - 14, cy - 5, gl(0)); runestone(g, cx + 14, cy - 5, gl(2));
    // Vórtice: brazos en espiral que giran, núcleo oscuro.
    const vy = cy - 22, rx = 13, ry = 18;
    for (let y = -ry - 2; y <= ry + 2; y++) for (let x = -rx - 2; x <= rx + 2; x++) {
      const nx = x / rx, ny = y / ry, d = Math.hypot(nx, ny);
      if (d > 1.05) continue;
      const a = Math.atan2(ny, nx), sp = Math.sin(a * 2 + d * 7 - ph * 2), n = P.fbm(x * 0.2 + i * 0.3, y * 0.2, 2, 4);
      let v = d > 0.9 ? 0.9 : (sp * 0.5 + 0.5) * (0.35 + d * 0.65) + (n - 0.5) * 0.3;
      if (d < 0.25) v = 0.05;
      const cols = [D.v0, D.v1, D.v2, D.v3, D.v4];
      g.px(cx + x, vy + y, cols[P.ditherIndex(P.clamp(v), cols.length, x, y, 0.4)]);
    }
    g.ring(cx, vy, 13.5, 0.8, D.v4, 18 / 13.5);
    for (let k = 0; k < 6; k++) { const u = ((ph / TAU) + k / 6) % 1, a = k * 1.1 + ph; g.px(cx + Math.cos(a) * (15 + u * 4), vy + Math.sin(a) * 20 - u * 6, u < 0.5 ? D.v4 : D.v3); }
    runestone(g, cx - 19, cy + 3, gl(1)); runestone(g, cx + 19, cy + 3, gl(3));
  });

  // ---- Arco del Asalto: ruina de piedra con un velo azul que gira ----
  // cols: colores del velo de oscuro a claro; m1 y m2: motas. El Umbral de la Horda es el mismo arco en carmesí.
  const arch = (cols, m1, m2) => many(8, 56, 72, (g, i, ph) => {
    const cx = 28, base = 70;
    // Velo.
    for (let y = -24; y <= 24; y++) for (let x = -13; x <= 13; x++) {
      const nx = x / 13, ny = y / 24, d = Math.hypot(nx, ny);
      if (d > 1) continue;
      const a = Math.atan2(ny, nx), v = (Math.sin(a * 3 - d * 6 + ph * 2) * 0.5 + 0.5) * 0.7 + d * 0.3 + (P.fbm(x * 0.25, y * 0.15 + i, 2, 9) - 0.5) * 0.3;
      g.px(cx + x, base - 30 + y, cols[P.ditherIndex(P.clamp(v), cols.length, x, y, 0.4)]);
    }
    // Arco de dovelas.
    for (let k = 0; k <= 12; k++) {
      const a = Math.PI + (k / 12) * Math.PI, x = cx + Math.cos(a) * 18, y = base - 34 + Math.sin(a) * 24;
      g.blob(x, y, 4, k % 2 ? D.st3 : D.st2); g.px(x - 1, y - 2, D.st4);
    }
    g.poly([[cx - 3, base - 62], [cx + 3, base - 62], [cx + 2.5, base - 55], [cx - 2.5, base - 55]], D.st3); // clave
    g.px(cx, base - 59, m2);
    for (const s of [-1, 1]) {
      g.rect(cx + s * 18 - 4, base - 36, cx + s * 18 + 4, base - 2, D.st2);
      for (let y = base - 34; y < base - 2; y += 5) g.line([cx + s * 18 - 4, y], [cx + s * 18 + 4, y], D.st1);
      g.line([cx + s * 18 - 4, base - 36], [cx + s * 18 - 4, base - 2], D.st4);
      g.rect(cx + s * 18 - 6, base - 4, cx + s * 18 + 6, base, D.st3);
      g.px(cx + s * 18 + 3, base - 20, D.g4); g.px(cx + s * 18 + 2, base - 19, D.g3);
    }
    // Piedras caídas a un lado.
    g.blob(cx + 25, base - 3, 3, D.st2); g.blob(cx + 22, base - 1.5, 2, D.st3);
    for (let k = 0; k < 4; k++) { const u = ((ph / TAU) + k / 4) % 1; g.px(cx - 8 + k * 5 + Math.sin(u * 6) * 2, base - 10 - u * 40, u < 0.5 ? m1 : m2); }
  });
  out.arco = arch([D.b0, D.b1, D.b2, D.v2, D.b3], D.b4, D.b3);
  out.umbral = arch(['#1a0408', '#5a0a14', '#b01a24', D.f1, D.f2], D.f4, D.f3);

  // ---- Forja: horno de ladrillo con chimenea y fuego ----
  out.forja = many(6, 36, 52, (g, i, ph) => {
    const cx = 18, b = 50;
    g.rect(cx - 6, 2, cx + 6, b - 26, D.st2); // chimenea
    for (let y = 4; y < b - 26; y += 4) { g.line([cx - 6, y], [cx + 6, y], D.st1); g.px(cx - 1 + ((y / 4) % 2) * 4, y + 2, D.st1); }
    g.rect(cx - 7, 1, cx + 7, 4, D.st3);
    g.rect(cx - 15, b - 28, cx + 15, b, D.st2); // cuerpo
    for (let y = b - 26; y < b; y += 4) { g.line([cx - 15, y], [cx + 15, y], D.st1); for (let x = -12 + ((y / 4) % 2) * 3; x < 15; x += 6) g.line([cx + x, y], [cx + x, y + 3], D.st1); }
    g.line([cx - 15, b - 28], [cx + 15, b - 28], D.st4, 2);
    // Boca del horno con fuego y brasas.
    g.poly([[cx - 8, b - 6], [cx - 8, b - 16], [cx - 5, b - 20], [cx + 5, b - 20], [cx + 8, b - 16], [cx + 8, b - 6]], D.st0);
    flames(g, cx, b - 8, 12, 11, ph);
    for (let k = 0; k < 6; k++) g.blob(cx - 6 + k * 2.4, b - 6.5, 1.2, k % 2 ? D.f1 : D.f0);
    g.line([cx - 9, b - 5], [cx + 9, b - 5], D.st4, 2);
    // Leña apilada abajo.
    g.rect(cx - 9, b - 4, cx + 9, b, D.st1);
    for (let k = 0; k < 4; k++) { g.blob(cx - 6 + k * 4, b - 2, 1.8, D.w3); g.px(cx - 6 + k * 4, b - 2, D.w5); }
  });

  // ---- Pared del taller con herramientas colgadas y un farol ----
  out.pared = [one(60, 36, (g) => {
    g.rect(0, 4, 60, 34, D.w2);
    for (let y = 8; y < 34; y += 5) g.line([0, y], [60, y], D.w1);
    for (const x of [1, 30, 58]) { g.rect(x, 0, x + 3, 36, D.w3); g.line([x, 0], [x, 36], D.w4); }
    g.rect(0, 2, 60, 5, D.w3); g.line([0, 2], [60, 2], D.w4);
    // Herramientas: llaves, tenazas, sierra y martillos.
    const tools = [[8, 'llave'], [13, 'llave'], [18, 'tenaza'], [23, 'martillo'], [36, 'tenaza'], [41, 'llave'], [46, 'martillo'], [51, 'llave']];
    for (const [x, k] of tools) {
      g.px(x, 9, D.m1);
      if (k === 'llave') { g.line([x, 10], [x, 20], D.m2); g.ring(x, 9.5, 1.2, 0.8, D.m3); }
      if (k === 'tenaza') { g.line([x - 1, 10], [x - 1, 21], D.m2); g.line([x + 1, 10], [x + 1, 21], D.m1); g.px(x, 14, D.m3); }
      if (k === 'martillo') { g.line([x, 12], [x, 22], D.w4); g.rect(x - 2, 9, x + 3, 12, D.m2); }
    }
    // Farol.
    g.line([27, 6], [27, 10], D.m1); g.rect(25, 10, 30, 16, D.m1); g.rect(26, 11, 29, 15, D.f3); g.px(27, 12, D.f4);
  })];

  // ---- Banco de trabajo con herramientas y engranajes ----
  out.banco = [one(38, 24, (g) => {
    g.rect(2, 8, 36, 12, D.w3); g.line([2, 8], [36, 8], D.w5);
    g.rect(2, 12, 36, 13, D.w1);
    for (const x of [4, 33]) g.rect(x, 12, x + 3, 24, D.w2);
    g.line([6, 20], [33, 20], D.w2, 2);
    g.ring(11, 6, 2.5, 1.2, D.m2); g.px(11, 6, D.m1); g.ring(27, 6.5, 2, 1, D.m2);
    g.line([15, 6], [23, 7], D.m3); g.rect(21, 5, 24, 8, D.m2); // martillo
    g.line([29, 9], [34, 8], D.m3);
  })];

  // ---- Mesa de la Encantadora: losa rúnica que brilla, libro y pociones ----
  out.mesa = many(6, 40, 32, (g, i, ph) => {
    g.rect(3, 14, 37, 18, D.w2); g.line([3, 14], [37, 14], D.w4);
    g.rect(5, 18, 35, 32, D.w1);
    for (const x of [6, 32]) g.rect(x, 18, x + 3, 32, D.w2);
    g.rect(12, 21, 28, 29, D.w0); // panel rúnico
    const gl = 0.5 + 0.5 * Math.sin(ph);
    for (const [x0, y0, x1, y1] of [[14, 23, 18, 27], [18, 27, 22, 23], [22, 23, 26, 27]]) g.line([x0, y0], [x1, y1], gl > 0.5 ? D.t2 : D.t1);
    // Losa brillante.
    g.poly([[11, 13], [29, 13], [27, 9], [13, 9]], D.st1);
    g.poly([[13, 12], [27, 12], [25.5, 10], [14.5, 10]], gl > 0.6 ? D.t2 : D.t1);
    g.px(20, 11, D.t3);
    for (let k = 0; k < 5; k++) { const u = ((ph / TAU) + k / 5) % 1; g.px(15 + k * 2.5 + Math.sin(u * 5) * 1.5, 9 - u * 9, u < 0.5 ? D.t3 : D.t2); }
    // Libro abierto y pociones.
    g.poly([[3, 13], [10, 13], [10, 11], [3, 11]], D.pa1); g.line([6.5, 11], [6.5, 13], D.pa0);
    for (const [x, c] of [[31, D.pot1], [35, D.pot2]]) { g.blob(x, 11, 2, c); g.line([x, 6], [x, 9], D.st4); g.px(x - 0.5, 10, D.t3); }
  });

  // ---- Cristal en su soporte (lámpara de la Encantadora) ----
  out.cristal = many(6, 14, 36, (g, i, ph) => {
    g.line([7, 35], [7, 12], D.w1, 2); g.line([3, 35], [7, 30], D.w1); g.line([11, 35], [7, 30], D.w1);
    g.line([4, 12], [7, 15], D.w2); g.line([10, 12], [7, 15], D.w2);
    const f = Math.sin(ph) * 0.8;
    g.poly([[7, 1 + f], [10, 7 + f], [7, 13 + f], [4, 7 + f]], D.t1);
    g.poly([[7, 1 + f], [10, 7 + f], [7, 8 + f]], D.t2);
    g.px(6, 5 + f, D.t3);
  });

  // ---- Fogata: anillo de piedras, troncos y fuego ----
  out.fogata = many(8, 34, 34, (g, i, ph) => {
    const cx = 17, cy = 29;
    for (let k = 0; k < 10; k++) { const a = Math.PI + (k / 10) * Math.PI; g.blob(cx + Math.cos(a) * 11, cy + Math.sin(a) * 4, 2.2, D.st3, 0.8); }
    g.line([cx - 7, cy - 1], [cx + 7, cy + 1], D.w2, 3); g.line([cx - 6, cy + 1], [cx + 6, cy - 2], D.w3, 3);
    g.blob(cx, cy, 5, D.f1, 0.4);
    flames(g, cx, cy - 1, 11, 18, ph);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI; g.blob(cx + Math.cos(a) * 11, cy + Math.sin(a) * 4, 2.2, k % 2 ? D.st3 : D.st4, 0.8); }
    for (let k = 0; k < 3; k++) { const u = ((ph / TAU) * 1.5 + k / 3) % 1; g.px(cx - 3 + k * 3 + Math.sin(u * 7 + k) * 2, cy - 18 - u * 12, u < 0.5 ? D.f3 : D.f1); }
  });

  // ---- Tienda de lona ----
  out.tienda = [one(48, 36, (g) => {
    const cx = 24, b = 34;
    g.poly([[cx - 20, b], [cx - 2, 4], [cx + 2, 4], [cx + 20, b]], D.c2);
    g.poly([[cx + 2, 4], [cx + 20, b], [cx + 9, b]], D.c1); // lado en sombra
    g.poly([[cx - 6, b], [cx, 14], [cx + 6, b]], D.w0); // entrada
    g.poly([[cx, 14], [cx + 6, b], [cx + 9, b], [cx + 1, 12]], D.c3); // solapa
    g.line([cx - 2, 4], [cx - 20, b], D.c4); g.line([cx, 2], [cx, 6], D.w3, 2);
    for (const x of [-12, 12]) g.line([cx + x * 0.5, 20], [cx + x * 0.5, 21], D.c1);
    for (const [x, d] of [[-23, -1], [23, 1]]) { g.line([cx + x * 0.85, b - 8], [cx + x, b], D.c0); g.px(cx + x, b, D.w3); }
  })];

  // ---- Pinos (dos variantes) ----
  out.pino = [0, 1].map((v) => one(32, 52, (g) => {
    const cx = 16, b = 50;
    g.rect(cx - 2, b - 8, cx + 2, b, D.w2);
    const n = v ? 5 : 4;
    for (let k = 0; k < n; k++) {
      const y = b - 8 - k * (v ? 8 : 9.5), w = 14 - k * 2.6;
      g.poly([[cx - w, y], [cx, y - 13], [cx + w, y]], k % 2 ? D.pn2 : D.pn1);
      for (let x = -w + 2; x < w; x += 3) g.px(cx + x, y - 0.5, D.pn1);
      g.line([cx - w + 1, y - 1], [cx - 1, y - 12], D.pn3);
      g.px(cx - w * 0.5, y - 5, D.pn4);
    }
  }));

  out.caja = [one(16, 16, (g) => {
    g.rect(1, 3, 15, 16, D.w3); g.rect(1, 1, 15, 4, D.w4);
    g.line([1, 3], [15, 15], D.w2); g.line([2, 9], [14, 9], D.w2);
    g.rect(1, 3, 2, 16, D.w5); g.line([1, 1], [15, 1], D.w5);
  })];
  out.barril = [one(14, 17, (g) => {
    g.blob(7, 9, 6, D.w3, 1.3); g.blob(5, 7, 3, D.w4, 1.3);
    for (const y of [4, 13]) g.line([2, y], [12, y], D.m2);
    g.blob(7, 2.5, 5, D.w2, 0.4); g.ring(7, 2.5, 4, 1, D.w4, 0.4);
  })];
  out.farol = many(4, 14, 40, (g, i, ph) => {
    g.line([5, 39], [5, 5], D.w2, 2); g.line([4, 39], [4, 5], D.w4);
    g.line([5, 5], [11, 5], D.w2, 2); g.line([10, 6], [10, 8], D.m1);
    g.rect(8, 8, 13, 15, D.m1);
    g.rect(9, 9, 12, 14, 0.5 + 0.5 * Math.sin(ph) > 0.5 ? D.f3 : D.f2); g.px(10, 10, D.f4);
    g.rect(3, 37, 8, 40, D.st3);
  });
  out.tronco = [one(28, 12, (g) => {
    g.rect(4, 3, 24, 10, D.w2); g.line([4, 3], [24, 3], D.w4); g.line([5, 6], [22, 6], D.w1);
    g.blob(24, 6.5, 3.5, D.w3, 1.05); g.ring(24, 6.5, 1.8, 0.8, D.w5); g.px(24, 6.5, D.w2);
    g.blob(4, 6.5, 3.5, D.w2, 1.05);
  })];
  out.olla = [one(20, 22, (g) => {
    g.line([3, 21], [10, 2], D.w2); g.line([17, 21], [10, 2], D.w2); g.line([10, 2], [10, 9], D.m1);
    g.blob(10, 14, 5.5, D.m1, 0.8); g.blob(9, 12, 3, D.m2, 0.6); g.rect(4, 9, 16, 11, D.m2);
    g.blob(10, 9.5, 4, D.c1, 0.4);
  })];
  out.estatua = [one(22, 46, (g) => {
    const cx = 11;
    g.rect(cx - 8, 36, cx + 8, 46, D.st2); g.rect(cx - 9, 34, cx + 9, 37, D.st3); g.line([cx - 9, 34], [cx + 9, 34], D.st5);
    g.line([cx - 5, 40], [cx + 5, 40], D.st1);
    g.poly([[cx - 6, 34], [cx - 4, 14], [cx + 4, 14], [cx + 6, 34]], D.st3);
    g.poly([[cx - 4, 16], [cx - 4, 8], [cx, 3], [cx + 4, 8], [cx + 4, 16]], D.st3); // capucha
    g.blob(cx + 0.5, 11, 2, D.st1);
    g.line([cx - 2, 18], [cx + 3, 24], D.st2); g.line([cx + 3, 24], [cx + 1, 30], D.st2);
    g.line([cx - 4, 14], [cx - 6, 34], D.st4);
    g.px(cx + 5, 30, D.g4); g.px(cx - 7, 44, D.g3);
  })];
  // ---- Puesto del Joyero: toldo a rayas sobre dos postes, con faroles de gema que se mecen ----
  out.toldo = many(6, 84, 62, (g, i, ph) => {
    for (const x of [8, 73]) { g.rect(x, 14, x + 3, 61, D.w3); g.line([x, 14], [x, 61], D.w5); g.rect(x - 2, 58, x + 5, 61, D.st3); }
    g.rect(11, 20, 73, 24, D.w1); // viga del fondo
    // Tela: franjas violetas y crema que terminan en ondas.
    for (let k = 0; k < 10; k++) {
      const x0 = 10 + k * 6.4, x1 = x0 + 6.4, b0 = 2 + k * 8, b1 = b0 + 8, c = k % 2;
      g.poly([[x0, 3], [x1, 3], [b1, 18], [b0, 18]], c ? D.c3 : '#5a2a7a');
      g.blob((b0 + b1) / 2, 18, 3.9, c ? D.c2 : '#43205e', 0.8);
      g.line([x0 + 1, 4], [b0 + 1, 17], c ? D.c4 : '#7a44a0');
    }
    g.rect(9, 1, 75, 3, D.w3); g.line([9, 1], [75, 1], D.w5);
    // Gemas colgadas.
    for (const [x, c, l, d] of [[20, '#d02a34', '#ff9a90', 0], [34, '#2a70e0', '#a8d8ff', 2], [50, '#20a858', '#a0ffc0', 4], [64, '#e0a020', '#fff0a0', 1]]) {
      const s = Math.sin(ph + d) * 1.2, y = 29 + (d % 2) * 3;
      g.line([x, 21], [x + s, y - 4], D.m2);
      g.poly([[x + s, y - 4], [x + s + 3, y], [x + s, y + 4], [x + s - 3, y]], c); g.line([x + s - 1, y - 2], [x + s - 2, y], l);
    }
  });
  // ---- Mostrador del Joyero: terciopelo con gemas expuestas, balanza y cofrecito ----
  out.mostrador = many(6, 60, 30, (g, i, ph) => {
    g.rect(3, 12, 57, 29, D.w2); g.line([3, 12], [57, 12], D.w4);
    for (let x = 9; x < 57; x += 9) g.line([x, 14], [x, 28], D.w1);
    g.rect(1, 8, 59, 12, D.w3); g.line([1, 8], [59, 8], D.w5);
    g.poly([[12, 7], [48, 7], [51, 11], [9, 11]], '#4a1a5a'); g.poly([[24, 11], [36, 11], [36, 20], [30, 24], [24, 20]], '#4a1a5a'); // paño
    g.line([12, 7], [48, 7], '#7a3a90'); g.line([24, 20], [30, 24], '#d0a030'); g.line([30, 24], [36, 20], '#d0a030');
    g.poly([[30, 13], [33, 16], [30, 20], [27, 16]], '#40c8e0'); g.px(29, 15, D.b4);
    [['#d02a34', '#ff9a90'], ['#2a70e0', '#a8d8ff'], ['#20a858', '#a0ffc0'], ['#a040e0', '#e8b8ff'], ['#e0a020', '#fff0a0']].forEach(([c, l], k) => {
      const x = 16 + k * 7;
      g.poly([[x - 2.5, 7], [x - 1, 5], [x + 1.5, 5], [x + 3, 7], [x, 10]], c); g.px(x - 1, 6, l);
      if (Math.floor((ph / TAU) * 6 + 0.5) % 6 === k) { g.px(x, 3, D.v5); g.line([x - 1, 4], [x + 1, 4], D.v5); g.px(x, 5, D.v5); }
    });
    // Balanza a la derecha y cofrecito a la izquierda.
    g.line([54, 8], [54, 1], '#c89020'); g.line([50, 2], [58, 2], '#e8b840'); g.line([49, 5], [52, 5], '#c89020'); g.line([56, 5], [59, 5], '#c89020');
    g.rect(2, 3, 9, 8, D.w4); g.line([2, 3], [9, 3], D.w5); g.px(5, 5, '#ffd040'); g.px(6, 5, '#ffd040');
  });
  out.pergamino = [one(10, 12, (g) => {
    g.rect(2, 2, 8, 10, D.pa1); g.line([2, 2], [8, 2], D.pa2);
    g.line([1, 1.5], [9, 1.5], D.pa0, 2); g.line([1, 10.5], [9, 10.5], D.pa0, 2);
    for (const y of [4, 6, 8]) g.line([3, y], [7, y], D.pa0);
  })];
  out.roca = [one(16, 10, (g) => { g.blob(8, 6, 6, D.st2, 0.65); g.blob(6.5, 5, 3.5, D.st3, 0.6); g.px(5, 3.5, D.st5); g.px(12, 8, D.g4); })];
  out.arbusto = [one(18, 12, (g) => { for (const [x, y, r, c] of [[5, 8, 4, D.pn2], [12, 8, 4.5, D.pn2], [9, 5, 4.5, D.pn3], [7, 4, 2, D.pn4]]) g.blob(x, y, r, c); })];

  // ---- Baldosas (20x20, el juego las dibuja a 40x40): hierba, tierra y losas ----
  const tile = (pal, fn) => Array.from({ length: 6 }, (_, v) => {
    const g = brush(P, hex, 20, 20);
    for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
      const n = P.fbm((x + v * 20) * 0.18, y * 0.18, 3, 5);
      g.px(x, y, pal[P.ditherIndex(P.clamp(n * 1.4 - 0.2), pal.length, x, y, 0.5)]);
    }
    fn && fn(g, P.rng(v * 7 + 3), v);
    return g.b;
  });
  out.t_hierba = tile([D.g0, D.g1, D.g2, D.g3], (g, r) => {
    for (let k = 0; k < 7; k++) { const x = r() * 19, y = 2 + r() * 17; g.px(x, y, D.g4); g.px(x, y - 1, D.g3); }
    if (r() < 0.3) g.px(r() * 18, r() * 18, r() < 0.5 ? D.v3 : D.c4); // florecita
  });
  out.t_tierra = tile([D.dt0, D.dt1, D.dt2, D.dt3], (g, r) => {
    for (let k = 0; k < 4; k++) { const x = r() * 18, y = r() * 18; g.px(x, y, D.dt4); g.px(x + 1, y + 1, D.dt0); }
  });
  out.t_losa = Array.from({ length: 6 }, (_, v) => {
    const g = brush(P, hex, 20, 20), r = P.rng(v * 13 + 1);
    g.rect(0, 0, 20, 20, D.dt1);
    const rows = [[0, 7], [7, 13], [13, 20]];
    rows.forEach(([y0, y1], j) => {
      let x = -((j * 5 + v * 3) % 8);
      while (x < 20) {
        const w = 6 + Math.floor(r() * 4), c = [D.st2, D.st3, D.st2, D.st1][Math.floor(r() * 4)];
        g.rect(x + 1, y0 + 1, x + w, y1, c);
        g.line([x + 1, y0 + 1], [x + w - 1, y0 + 1], D.st4);
        if (r() < 0.2) g.px(x + 2 + r() * (w - 3), y1 - 1, D.g3);
        x += w;
      }
    });
    return g.b;
  });
  return out;
}
