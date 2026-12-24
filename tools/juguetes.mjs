// Mundo de juguete de Malakar, pintado en código con Codixel desde su hoja de referencia.
// juguetes(): personajes con animaciones (payasito, soldado y caja sorpresa).
// circo(): piezas sueltas: bloques, tarima, pinchos, carpas, puerta, pelotas, cartas, sierra y sarcófago.
import { painter } from './malakar.mjs';

const C = {
  r0: '#4a0e18', r1: '#7e1a26', r2: '#b02a32', r3: '#d84440', r4: '#f47a64',
  b0: '#12284e', b1: '#1f478c', b2: '#2f70c8', b3: '#58a4ee', b4: '#b4e0ff',
  w0: '#7a6a70', w1: '#b4a498', w2: '#e0d2ba', w3: '#f6ecd8', w4: '#ffffff',
  g0: '#6a4214', g1: '#a87420', g2: '#e0ac38', g3: '#ffe07a',
  m0: '#44220e', m1: '#7a4420', m2: '#ac6a34', m3: '#d49a58',
  v0: '#0e3a20', v1: '#1c6a38', v2: '#34a050', v3: '#74d878', v4: '#d0ffc0',
  h0: '#2c2c3c', h1: '#565a70', h2: '#8e96ae', h3: '#ccd4e4', h4: '#ffffff',
  k0: '#8a5038', k1: '#c88460', k2: '#ecb48c', k3: '#ffd8b4',
  l0: '#1c1030', l1: '#3a2260', l2: '#6a3ca8', l3: '#a868f0', l4: '#e8c8ff',
  n0: '#0d0910', n1: '#1c1826',
};
const RAMPS = [['r0', 'r1', 'r2', 'r3', 'r4'], ['b0', 'b1', 'b2', 'b3', 'b4'], ['w0', 'w1', 'w2', 'w3', 'w4'], ['g0', 'g1', 'g2', 'g3'], ['m0', 'm1', 'm2', 'm3'], ['v0', 'v1', 'v2', 'v3', 'v4'], ['h0', 'h1', 'h2', 'h3', 'h4'], ['k0', 'k1', 'k2', 'k3'], ['l0', 'l1', 'l2', 'l3', 'l4']];
const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn(Math.sin((i / n) * Math.PI * 2), Math.cos((i / n) * Math.PI * 2), i));

// Personajes: miran a la derecha y apoyan los pies en la última fila.
export function juguetes(P, hex) {
  const { col, part, tube } = painter(P, hex, C, RAMPS);

  // ---------- Payasito: el jugador convertido en juguete de cuerda ----------
  function payasito({ dy = 0, feet = [[-4, 0], [4, 0]], ham = -0.7, hand = [10, 29], key = 0, blink = false, lean = 0 } = {}) {
    const W = 76, H = 62, X = 38, G = 60, b = new P.Buf(W, H), x = X + lean, y = 30 + dy;
    // Llave de cuerda que gira en la espalda.
    const kw = Math.abs(Math.cos(key)) * 3.4 + 0.8;
    part(b, (t) => { t.line(x - 12, y + 8, x - 7, y + 8, col('g1'), 2); for (const s of [-1, 1]) t.blob(x - 13 + 0.5, y + 8 + s * kw, Math.max(1.6, kw * 0.75), col('g2')); });
    if (kw > 2.6) for (const s of [-1, 1]) b.pset(x - 13, y + 8 + s * kw, col('n0'));
    for (const i of [0, 1]) {
      const [fx, fy] = [X + feet[i][0], G - feet[i][1]];
      part(b, (t) => t.line(x + (i ? 3 : -3), y + 16, fx, fy - 3, col('b2'), 4));
      part(b, (t) => { t.rect(fx - 3, fy - 4, fx + 5, fy, col('r2')); t.rect(fx - 3, fy - 5, fx + 2, fy, col('r2')); });
    }
    part(b, (t) => tube(t, [[x - 7, y + 5], [x - 10, y + 10], [x - 9, y + 14]], 4, 4, 'b2'));
    part(b, (t) => t.blob(x - 8.5, y + 15.5, 2.3, col('w3')));
    part(b, (t) => t.poly([[x - 6, y + 3], [x + 7, y + 3], [x + 8.5, y + 17], [x - 7.5, y + 17]], col('r2')));
    for (const yy of [8, 13]) { b.blob(x + 3.5, y + yy, 1.5, col('g2')); b.pset(x + 3, y + yy - 1, col('g3')); }
    part(b, (t) => { for (let k = -3; k <= 3; k++) t.blob(x + 0.5 + k * 2.6, y + 3.5 + (k % 2 ? 1 : 0), 2.2, col('g3')); });
    // Cabeza, pelo y gorro.
    for (const s of [-1, 1]) part(b, (t) => { for (const [ox, oy, r] of [[9, -8, 4], [12, -11, 3], [11, -5, 2.8]]) t.blob(x + s * ox + 0.5, y + oy, r, col('r2')); });
    part(b, (t) => t.blob(x + 0.5, y - 6.5, 9, col('w3'), 1, 0, 0.98));
    part(b, (t) => t.poly([[x - 5, y - 13], [x + 6, y - 13], [x + 1.5, y - 24]], col('b2')));
    part(b, (t) => t.rect(x - 6, y - 14, x + 7, y - 12, col('g2')));
    part(b, (t) => t.blob(x + 1.5, y - 25, 2.4, col('g2')));
    for (const ex of [-1, 5]) { if (blink) b.rect(x + ex - 1, y - 7, x + ex + 1, y - 6, col('b0')); else { b.rect(x + ex - 1, y - 9, x + ex + 1, y - 5, col('b1')); b.pset(x + ex - 1, y - 9, col('b4')); } }
    b.line(x - 4, y - 3, x - 2, y - 1, col('r2'), 1); b.line(x - 2, y - 1, x + 5, y - 1, col('r2'), 1); b.line(x + 5, y - 1, x + 7, y - 3, col('r2'), 1);
    b.line(x - 1, y, x + 4, y, col('r3'), 1);
    part(b, (t) => t.blob(x + 2.5, y - 3.8, 2, col('r3'))); b.pset(x + 2, y - 5, col('r4'));
    // Martillo de madera.
    const hx = x + hand[0], hy = hand[1] + 4 + dy, ux = Math.cos(ham), uy = Math.sin(ham), nx = -uy, ny = ux, at = (d, o) => [hx + ux * d + nx * o, hy + uy * d + ny * o];
    part(b, (t) => t.line(...at(-4, 0), ...at(12, 0), col('m1'), 2));
    part(b, (t) => t.poly([at(11, -8), at(11, 8), at(20, 8), at(20, -8)], col('m2')));
    b.line(...at(12, -5), ...at(19, -5), col('m1'), 1); b.line(...at(12, 5), ...at(19, 5), col('m1'), 1);
    part(b, (t) => tube(t, [[x + 7, y + 5], [(x + 7 + hx) / 2 + 1, (y + 5 + hy) / 2 + 2], [hx, hy]], 4, 4, 'b2'));
    part(b, (t) => t.blob(hx + 0.5, hy + 0.5, 2.5, col('w3')));
    return b;
  }
  // ---------- Soldado de plomo ----------
  function soldado({ dy = 0, feet = [[-3, 0], [4, 0]], sab = -1.1, hand = [10, 32], lean = 0 } = {}) {
    const W = 64, H = 56, X = 30, G = 54, b = new P.Buf(W, H), x = X + lean, y = 24 + dy;
    for (const i of [0, 1]) {
      const [fx, fy] = [X + feet[i][0], G - feet[i][1]];
      part(b, (t) => t.line(x + (i ? 3 : -2), y + 15, fx, fy - 4, col('b1'), 4));
      part(b, (t) => { t.rect(fx - 2, fy - 5, fx + 3, fy, col('h0')); t.rect(fx - 2, fy - 2, fx + 5, fy, col('h0')); });
    }
    part(b, (t) => tube(t, [[x - 6, y + 4], [x - 9, y + 9], [x - 8, y + 14]], 4, 4, 'r2'));
    part(b, (t) => t.blob(x - 7.5, y + 15.5, 2, col('w3')));
    part(b, (t) => t.poly([[x - 6, y + 2], [x + 7, y + 2], [x + 7, y + 16], [x - 6, y + 16]], col('r2')));
    b.line(x - 5, y + 4, x + 6, y + 13, col('w3'), 1); b.line(x + 6, y + 4, x - 5, y + 13, col('w3'), 1);
    b.rect(x - 5, y + 14, x + 7, y + 15, col('w3')); b.blob(x + 1, y + 8.5, 1.5, col('g2'));
    for (const s of [-1, 1]) part(b, (t) => t.rect(x + s * 7 - 2, y + 1, x + s * 7 + 3, y + 4, col('g2')));
    part(b, (t) => t.rect(x - 5, y - 10, x + 7, y + 1, col('k2')));
    b.rect(x - 5, y - 4, x - 3, y - 2, col('r4')); b.rect(x + 5, y - 4, x + 7, y - 2, col('r4'));
    for (const ex of [0, 4]) { b.rect(x + ex, y - 7, x + ex + 2, y - 4, col('w4')); b.pset(x + ex + 1, y - 6, col('n0')); b.pset(x + ex + 1, y - 5, col('n0')); }
    b.line(x - 1, y - 9, x + 1, y - 8, col('m0'), 1); b.line(x + 6, y - 9, x + 4, y - 8, col('m0'), 1);
    b.line(x - 1, y - 2, x + 6, y - 2, col('m0'), 1); b.pset(x - 2, y - 3, col('m0')); b.pset(x + 7, y - 3, col('m0'));
    part(b, (t) => t.poly([[x - 6, y - 21], [x + 8, y - 21], [x + 7, y - 10], [x - 5, y - 10]], col('b1')));
    part(b, (t) => t.rect(x - 6, y - 11, x + 10, y - 9, col('b0')));
    b.rect(x - 5, y - 13, x + 7, y - 12, col('g2')); part(b, (t) => t.line(x + 1, y - 13, x + 1, y - 23, col('g3'), 2));
    // Sable.
    const hx = x + hand[0], hy = hand[1] + dy, ux = Math.cos(sab), uy = Math.sin(sab), nx = -uy, ny = ux;
    part(b, (t) => t.poly([[hx + nx, hy + ny], [hx - nx, hy - ny], [hx + ux * 17 - nx, hy + uy * 17 - ny], [hx + ux * 20 + nx * 2, hy + uy * 20 + ny * 2], [hx + ux * 12 + nx * 2, hy + uy * 12 + ny * 2]], col('h3')));
    part(b, (t) => t.line(hx + ux * 2 - nx * 3, hy + uy * 2 - ny * 3, hx + ux * 2 + nx * 3, hy + uy * 2 + ny * 3, col('g2'), 2));
    part(b, (t) => tube(t, [[x + 6, y + 4], [(x + 6 + hx) / 2 + 1, (y + 4 + hy) / 2 + 2], [hx, hy]], 4, 4, 'r2'));
    part(b, (t) => t.blob(hx + 0.5, hy + 0.5, 2.2, col('w3')));
    return b;
  }
  // ---------- Caja sorpresa: out, cuánto asoma el muñeco (0 a 1) ----------
  function caja({ out = 0, tilt = 0, reach = 0, up = 0 } = {}) {
    const W = 76, H = 62, X = 34, G = 60 - up, b = new P.Buf(W, H), y = G - 22;
    if (out > 0) {
      part(b, (t) => t.poly([[X + 9, y + 1], [X + 14, y - 13], [X + 19, y - 9], [X + 13, y + 1]], col('r1')));
      const hx = X - 1 + reach, hy = y - 2 - out * 15;
      part(b, (t) => tube(t, [[X - 2, y + 2], [X + 2 + reach * 0.4, (y + hy) / 2], [hx, hy + 6]], 5, 5, (u) => col(Math.floor(u * 7) % 2 ? 'h1' : 'h3')), { lit: false });
      for (const s of [-1, 1]) part(b, (t) => tube(t, [[hx + s * 2, hy + 8], [hx + s * 9 + reach * 0.3, hy + 7 - out * 3]], 3, 3, 'r2'));
      for (const s of [-1, 1]) part(b, (t) => tube(t, [[hx + s * 3, hy - 5], [hx + s * 8, hy - 11], [hx + s * 12, hy - 6]], 5, 2, s < 0 ? 'r2' : 'l2'));
      for (const s of [-1, 1]) part(b, (t) => t.blob(hx + s * 12 + 0.5, hy - 4, 1.8, col('g3')));
      part(b, (t) => t.blob(hx + 0.5, hy, 7, col('g3')));
      for (const ex of [-3, 3]) { b.rect(hx + ex - 1, hy - 3, hx + ex + 2, hy, col('w4')); b.pset(hx + ex + 1, hy - 2, col('b1')); b.pset(hx + ex + 1, hy - 1, col('b1')); }
      b.rect(hx - 4, hy + 2, hx + 6, hy + 5, col('r0')); for (let k = -4; k < 6; k += 2) b.pset(hx + k, hy + 2, col('w4'));
      b.blob(hx + 1.5, hy + 0.8, 1.5, col('r3'));
    }
    part(b, (t) => t.poly([[X - 12 + tilt, y], [X + 12 + tilt, y], [X + 12, G], [X - 12, G]], col('r2')));
    // Marco dorado y estrella.
    for (const [x0, y0, x1, y1] of [[X - 12, G - 3, X + 13, G], [X - 12 + tilt, y, X + 13 + tilt, y + 3], [X - 12 + tilt / 2, y, X - 9 + tilt / 2, G], [X + 10 + tilt / 2, y, X + 13 + tilt / 2, G]]) b.rect(x0, y0, x1, y1, col('g1'));
    b.rect(X - 12 + tilt, y, X + 12 + tilt, y + 1, col('g3')); b.rect(X - 12, G - 3, X + 12, G - 2, col('g2'));
    const star = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 2.6 : 6; star.push([X + 0.5 + tilt / 2 + Math.cos(a) * r, G - 11 + Math.sin(a) * r]); }
    b.poly(star, col('g3'));
    if (!out) { part(b, (t) => t.rect(X - 14 + tilt, y - 4, X + 15 + tilt, y + 1, col('r2'))); b.rect(X - 13 + tilt, y - 1, X + 14 + tilt, y, col('g2')); }
    part(b, (t) => { t.line(X + 13, G - 10, X + 17, G - 10, col('g1'), 2); t.line(X + 17, G - 10, X + 17, G - 14, col('g1'), 2); });
    return b;
  }

  return {
    payasito: {
      idle: cyc(8, (s, c, i) => payasito({ dy: s > 0 ? 0 : 1, key: i * 0.4, blink: i === 6 })),
      walk: cyc(8, (s, c, i) => payasito({ dy: Math.abs(c) * 1.4, feet: [[8 * c, Math.max(0, s) * 5], [-8 * c, Math.max(0, -s) * 5]], key: i * 0.8, ham: -0.8 + 0.12 * s, lean: 1 })),
      jump: [payasito({ dy: -1, feet: [[-7, 4], [6, 6]], ham: -1.2, hand: [11, 24], key: 1 }), payasito({ dy: 0, feet: [[-6, 1], [7, 3]], ham: -1, hand: [11, 23], key: 2 })],
      hit: [
        payasito({ dy: 1, ham: -2.4, hand: [3, 22], lean: -1 }), payasito({ dy: 0, ham: -1.3, hand: [9, 21], lean: 1 }),
        payasito({ dy: 1, ham: -0.1, hand: [12, 30], lean: 3, feet: [[-6, 0], [7, 0]] }), payasito({ dy: 2, ham: 0.55, hand: [12, 34], lean: 3, feet: [[-6, 0], [7, 0]] }),
        payasito({ dy: 1, ham: 0.3, hand: [12, 32], lean: 2, feet: [[-5, 0], [6, 0]] }),
      ],
    },
    soldado: {
      idle: cyc(4, (s) => soldado({ dy: s > 0 ? 0 : 1 })),
      walk: cyc(8, (s, c) => soldado({ dy: Math.abs(c), feet: [[7 * c, Math.max(0, s) * 5], [-7 * c, Math.max(0, -s) * 5]], sab: -1.1 + 0.1 * c })),
      attack: [soldado({ sab: -2.2, hand: [5, 26], lean: -1 }), soldado({ sab: -1.8, hand: [6, 25], lean: -2 }), soldado({ sab: 0, hand: [12, 32], lean: 3, feet: [[-6, 0], [8, 0]] }), soldado({ sab: 0.5, hand: [12, 34], lean: 3, feet: [[-6, 0], [8, 0]] })],
    },
    caja: {
      idle: cyc(4, (s) => caja({ tilt: Math.round(s * 2) })),
      walk: cyc(6, (s) => caja({ up: Math.max(0, s) * 4, out: 0.45 + 0.2 * s, tilt: s })),
      attack: [caja({ tilt: -2 }), caja({ out: 0.4, reach: -2 }), caja({ out: 1, reach: 12 }), caja({ out: 0.8, reach: 8 })],
    },
  };
}

// Piezas sueltas del circo (se cargan como efectos: fx_<nombre>).
export function circo(P, hex) {
  const { col, part, tube } = painter(P, hex, C, RAMPS);
  const out = {};
  const T = 24;
  // Bloques de juguete con aspa y tarima a rayas.
  const block = (c) => {
    const b = new P.Buf(T, T), k = (i) => col(c + i);
    b.rect(0, 0, T, T, col('n0')); b.rect(1, 1, T - 1, T - 1, k(1)); b.rect(1, 1, T - 1, 3, k(2)); b.rect(1, 1, 3, T - 1, k(2));
    b.rect(4, 4, T - 4, T - 4, k(0)); b.rect(5, 5, T - 4, T - 4, k(1));
    b.line(6, 6, 17, 17, k(2), 2); b.line(17, 6, 6, 17, k(2), 2); b.line(6, 5, 17, 16, k(3), 1);
    for (const [x, y] of [[2, 2], [T - 3, 2], [2, T - 3], [T - 3, T - 3]]) b.pset(x, y, k(3));
    return b;
  };
  out.bloque = ['r', 'b', 'g', 'v'].map(block);
  const stage = new P.Buf(T, 14);
  for (let y = 0; y < 14; y++) for (let x = 0; x < T; x++) {
    const r = ((x + (y > 6 ? 6 : y)) % 12) < 6;
    stage.pset(x, y, col(y === 0 || y === 13 ? 'n0' : y === 1 ? (r ? 'r4' : 'w4') : y < 9 ? (r ? 'r2' : 'w2') : y === 9 ? 'g3' : y < 12 ? 'g1' : 'g0'));
  }
  out.tarima = [stage];
  const spikes = new P.Buf(T, 16);
  for (let i = 0; i < 3; i++) { const x = 4 + i * 8; part(spikes, (t) => t.poly([[x - 3.5, 16], [x + 3, 16], [x, 1]], col('h2'))); spikes.line(x - 1, 6, x - 2, 14, col('h4'), 1); }
  out.pinchos = [spikes];

  // Pelotas de colores brillantes, y con candado las que no tocan (lo dibuja el juego encima).
  const shiny = (r, c) => {
    const n = r * 2 + 4, b = new P.Buf(n, n), m = n / 2;
    part(b, (t) => { t.blob(m, m, r, col(c + 1)); t.blob(m - r * 0.12, m - r * 0.14, r * 0.8, col(c + 2)); t.blob(m - r * 0.26, m - r * 0.3, r * 0.45, col(c + 3)); }, { lit: false });
    b.blob(m - r * 0.4, m - r * 0.45, r * 0.2, col(c + 4)); b.blob(m + r * 0.45, m + r * 0.5, r * 0.14, col(c + 2));
    return b;
  };
  for (const [k, c] of [['azul', 'b'], ['rojo', 'r'], ['verde', 'v']]) out['bola_' + k] = [shiny(12, c)];
  const lock = new P.Buf(14, 16);
  part(lock, (t) => { t.ring(7, 6, 2.6, 1.6, col('h2')); }); part(lock, (t) => t.rect(2, 7, 12, 15, col('g2'))); lock.blob(7, 10.5, 1.4, col('n0')); lock.rect(6, 11, 8, 14, col('n0'));
  out.candado = [lock];
  out.corazon = [1, 0].map((on) => { const b = new P.Buf(17, 16); part(b, (t) => { const c = col(on ? 'r3' : 'n1'); t.blob(5.5, 6, 3.6, c); t.blob(11.5, 6, 3.6, c); t.poly([[2, 7], [15, 7], [8.5, 14.5]], c); }); if (on) b.rect(4, 4, 6, 6, col('w4')); return b; });

  // Pelota de circo a gajos, girando. r: radio; spiky: con púas (las que llueven).
  const beach = (r, a, spiky) => {
    const n = r * 2 + (spiky ? 12 : 4), b = new P.Buf(n, n), m = n / 2;
    if (spiky) part(b, (t) => { for (let i = 0; i < 8; i++) { const q = a + (i / 8) * Math.PI * 2; t.poly([[m + Math.cos(q - 0.24) * r, m + Math.sin(q - 0.24) * r], [m + Math.cos(q + 0.24) * r, m + Math.sin(q + 0.24) * r], [m + Math.cos(q) * (r + 5), m + Math.sin(q) * (r + 5)]], col('h2')); } });
    part(b, (t) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = x + 0.5 - m, dy = y + 0.5 - m, d = Math.hypot(dx, dy);
        if (d > r) continue;
        const q = Math.atan2(dy, dx) - a + (d / r) * 0.7, s = ((Math.floor((q / (Math.PI * 2)) * 8) % 8) + 8) % 8, li = (-dx - dy) / r;
        const lv = li > 0.55 ? 1 : li < -0.75 ? -1 : 0;
        t.pset(x, y, col(d < r * 0.2 ? 'g2' : s % 2 ? 'r' + (2 + lv) : 'w' + (2 + lv)));
      }
    }, { lit: false });
    b.blob(m - r * 0.4, m - r * 0.45, r * 0.16, col('w4'));
    return b;
  };
  out.pelota = cyc(6, (s, c, i) => beach(9, (i / 6) * (Math.PI / 2), true));
  out.pelotaza = cyc(8, (s, c, i) => beach(24, (i / 8) * (Math.PI / 2), false));

  // Carta girando sobre sí misma.
  out.carta = [1, 0.7, 0.25, 0.7, 1, 0.7, 0.25, 0.7].map((k, i) => {
    const b = new P.Buf(18, 20), w = 6 * k, back = i > 2 && i < 7;
    part(b, (t) => t.poly([[9 - w, 3], [9 + w, 2], [9 + w, 17], [9 - w, 18]], col(back ? 'r2' : 'w3')), { lit: false });
    if (k > 0.5) { const q = 3.4 * k; b.poly([[9, 6], [9 + q, 10], [9, 14.5], [9 - q, 10]], col(back ? 'g2' : 'r2')); if (!back) { b.pset(9 - w + 1.6, 5, col('r3')); b.pset(9 + w - 1.6, 15, col('r3')); } }
    return b;
  });

  // Sierra circular vista de frente, medio hundida: el juego la hace girar con estos cuadros.
  out.sierra = [0, 1, 2, 3].map((i) => {
    const r = 24, b = new P.Buf(62, 62), m = 31, a0 = (i / 4) * ((Math.PI * 2) / 12);
    part(b, (t) => { t.blob(m, m, r - 2, col('h2')); for (let k = 0; k < 12; k++) { const a = a0 + (k / 12) * Math.PI * 2; t.poly([[m + Math.cos(a - 0.2) * (r - 4), m + Math.sin(a - 0.2) * (r - 4)], [m + Math.cos(a + 0.26) * (r - 3), m + Math.sin(a + 0.26) * (r - 3)], [m + Math.cos(a + 0.24) * (r + 6), m + Math.sin(a + 0.24) * (r + 6)]], col('h3')); } });
    b.ring(m, m, 15, 1.5, col('h1')); b.ring(m, m, 9, 1.2, col('h3'));
    for (let k = 0; k < 4; k++) { const a = a0 * 3 + (k / 4) * Math.PI * 2; b.blob(m + Math.cos(a) * 12, m + Math.sin(a) * 12, 1.6, col('n0')); b.line(m + Math.cos(a) * 17, m + Math.sin(a) * 17, m + Math.cos(a + 0.35) * 21, m + Math.sin(a + 0.35) * 21, col('r2'), 2); }
    part(b, (t) => t.blob(m, m, 5, col('g2'))); b.blob(m, m, 1.6, col('n0'));
    return b;
  });

  // Sarcófago de bufón: cuadro 0 cerrado, 1 con los ojos encendidos.
  out.sarcofago = [0, 1].map((on) => {
    const b = new P.Buf(52, 80), x = 26;
    const box = (g) => [[x - 12 + g, 3 + g], [x + 12 - g, 3 + g], [x + 21 - g, 22], [x + 14 - g, 77 - g], [x - 14 + g, 77 - g], [x - 21 + g, 22]];
    part(b, (t) => t.poly(box(0), col('g1')));
    part(b, (t) => t.poly(box(3), col('r1')), { stripe: (px) => ((((px - x + 60) % 10) < 5) ? 'r2' : 'r1') });
    // Careta de payaso en relieve.
    for (const s of [-1, 1]) { part(b, (t) => tube(t, [[x + s * 4, 14], [x + s * 9, 8], [x + s * 13, 14]], 5, 2, 'r3')); part(b, (t) => t.blob(x + s * 13 + 0.5, 17, 1.8, col('g3'))); }
    part(b, (t) => { t.blob(x + 0.5, 21, 8, col('w2'), 1, 0, 1.1); });
    for (const s of [-1, 1]) { b.poly([[x + s * 2, 19], [x + s * 6, 17], [x + s * 5, 22]], col('n0')); if (on) b.pset(x + s * 4, 20, col('g3')); }
    b.blob(x + 0.5, 23.5, 1.7, col('r3')); b.line(x - 4, 25, x - 2, 27, col('r1'), 1); b.line(x - 2, 27, x + 3, 27, col('r1'), 1); b.line(x + 3, 27, x + 5, 25, col('r1'), 1);
    // Cadenas cruzadas con candado.
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const u = k / 8, px = x + s * (15 - 30 * u), py = 36 + 28 * u; b.ring(px, py, 0.9, 1.5, col(k % 2 ? 'h3' : 'h1')); }
    part(b, (t) => t.blob(x + 0.5, 50, 6, col('g2'))); b.blob(x + 0.5, 49, 1.7, col('n0')); b.rect(x - 0.5, 49, x + 1.5, 54, col('n0'));
    return b;
  });

  // Carpa del fondo y puerta de retorno (0 sellada, 1 abierta).
  const tent = (dim) => {
    const b = new P.Buf(120, 104), x = 60, R = dim ? 'l1' : 'r1', W2 = dim ? 'l0' : 'w0';
    b.line(x, 2, x, 14, col('g0'), 1); b.poly([[x + 1, 2], [x + 12, 5], [x + 1, 8]], col(dim ? 'l2' : 'r2'));
    for (let y = 12; y < 104; y++) {
      const u = (y - 12) / 38, h = y < 50 ? 3 + 47 * u ** 1.35 : 46 + Math.sin(y * 0.1) * 1;
      for (let px = -h; px <= h; px++) { const s = Math.floor(((px / h + 1) / 2) * 11); b.pset(x + px, y, col(s % 2 ? R : W2)); }
    }
    for (let k = -4; k <= 4; k++) b.blob(x + k * 10, 51, 5, col(k % 2 ? R : W2), 1, 0, 1.1);
    b.poly([[x - 12, 104], [x, 62], [x + 12, 104]], col('n0'));
    return b;
  };
  out.carpa = [tent(false), tent(true)];
  out.puerta = [0, 1].map((open) => {
    const b = new P.Buf(76, 96), x = 38;
    part(b, (t) => t.poly([[x, 2], [x + 34, 28], [x + 32, 34], [x - 32, 34], [x - 34, 28]], col('r2')), { stripe: (px, py) => (Math.floor((Math.atan2(px - x, py + 6) / 0.32) + 50) % 2 ? 'w2' : 'r2') });
    part(b, (t) => t.rect(x - 30, 34, x + 31, 96, col('w2')), { stripe: (px, py) => ((((px + py) % 12) + 12) % 12 < 6 ? 'r2' : 'w2') });
    const arch = (c, g) => (t) => { t.blob(x + 0.5, 54, 21 - g, col(c)); t.rect(x - 20 + g, 54, x + 21 - g, 96, col(c)); };
    part(b, arch('g1', 0));
    if (open) { part(b, arch('l1', 4), { lit: false }); for (let r = 14; r > 2; r -= 3) b.blob(x + 0.5, 66, r, col(r > 11 ? 'l1' : r > 7 ? 'l2' : r > 4 ? 'l3' : 'l4'), 1, 0, 1.5); }
    else {
      part(b, arch('r1', 4)); b.rect(x, 38, x + 1, 96, col('n0'));
      for (const s of [-1, 1]) { b.poly([[x + s * 4, 58], [x + s * 13, 53], [x + s * 11, 61], [x + s * 6, 62]], col('r3')); b.pset(x + s * 8, 58, col('g3')); b.ring(x + 0.5 + s * 4, 74, 1.4, 1.4, col('g2')); }
    }
    part(b, (t) => t.blob(x + 0.5, 33, 5, col('g2'))); b.blob(x + 0.5, 33, 2, col(open ? 'l3' : 'r3'));
    return b;
  });
  return out;
}
