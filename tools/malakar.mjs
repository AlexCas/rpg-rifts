// Malakar, el Bufón del Caos, pintado en código con Codixel a partir de su hoja de referencia: payaso
// demoníaco de rojo sangre y blanco, con cuernos de carnero rematados en cascabeles, gorguera, mangas y
// bombachos a rayas, faldón morado y un bastón con una calavera de bufón.
// malakar(): idle, walk, cast (alza el bastón), swing y swing2 (golpes del combo), charge (acometida de
// perfil), ball (haciendo equilibrio sobre la pelota) y fall (aturdido en el suelo).
import { shader } from './nyxara.mjs';

const INK = '#0d0910';
const C = {
  r0: '#3a0a14', r1: '#651220', r2: '#8f1c2a', r3: '#b52c36', r4: '#d8504c', r5: '#f08a74',
  w0: '#6a5a60', w1: '#a08f88', w2: '#cfc0ac', w3: '#ece2cc', w4: '#fffaec',
  p0: '#1e1838', p1: '#33295c', p2: '#4c3f86', p3: '#6c5cb0',
  g0: '#5a3812', g1: '#9a6a20', g2: '#d8a030', g3: '#ffdc70',
  s0: '#33141f', s1: '#5a2434', s2: '#85384a', s3: '#a85a66',
  f1: '#ff5a1a', f2: '#ffb030', f3: '#fff0a0',
};

// Herramientas de pintura compartidas con los juguetes (tools/juguetes.mjs): cada parte del cuerpo se pinta
// aparte, se sombrea y se pega con su propio contorno, para que se lea sobre las demás.
export function painter(P, hex, C, ramps) {
  const col = (k) => hex(C[k] || k), ink = P.col(hex(INK));
  const shade = shader(P, ramps.map((r) => r.map((k) => P.col(col(k)))));
  function part(b, draw, { stripe = null, outline = true, lit = true } = {}) {
    let t = new P.Buf(b.w, b.h);
    t.ox = b.ox; t.oy = b.oy;
    draw(t);
    if (stripe) for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) if (t.px[y * t.w + x] >>> 24) { const c = stripe(x + t.ox, y + t.oy); if (c) t.px[y * t.w + x] = P.col(col(c)); }
    if (lit) t = shade(t);
    const on = (x, y) => x >= 0 && y >= 0 && x < t.w && y < t.h && t.px[y * t.w + x] >>> 24;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      if (on(x, y)) b.px[y * b.w + x] = t.px[y * b.w + x];
      else if (outline && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) b.px[y * b.w + x] = ink;
    }
  }
  // Línea quebrada que se afina de w0 a w1.
  function tube(b, pts, w0, w1, c) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.5));
      for (let k = 0; k <= n; k++) { const u = (i - 1 + k / n) / (pts.length - 1); b.blob(ax + ((bx - ax) * k) / n + 0.5, ay + ((by - ay) * k) / n + 0.5, (w0 + (w1 - w0) * u) / 2 + 0.1, typeof c === 'function' ? c(u) : col(c)); }
    }
  }
  return { col, part, tube, ink };
}

export function malakar(P, hex) {
  const { col, part, tube } = painter(P, hex, C, [['r0', 'r1', 'r2', 'r3', 'r4', 'r5'], ['w0', 'w1', 'w2', 'w3', 'w4'], ['p0', 'p1', 'p2', 'p3'], ['g0', 'g1', 'g2', 'g3'], ['s0', 's1', 's2', 's3']]);
  const bell = (b, x, y, r = 1.7) => part(b, (t) => { t.blob(x + 0.5, y + 0.5, r + 0.3, col('g2')); t.pset(x, y - 1, col('g3')); t.pset(x, y + 1, col('g0')); }, { lit: false });

  // Cuerno de carnero anillado: sube, se abre y cae hasta un cascabel. sw: balanceo del cascabel.
  function horn(b, x, y, s, sw) {
    const pts = [[x + s * 4, y - 5], [x + s * 8, y - 12], [x + s * 14, y - 14], [x + s * 19, y - 10], [x + s * 20.5, y - 4], [x + s * 19.5 + sw, y + 1]];
    part(b, (t) => tube(t, pts, 7.5, 2.5, (u) => col(Math.floor(u * 11) % 2 ? 'r2' : 'r3')));
    bell(b, x + s * 19.5 + sw * 1.4, y + 4);
  }
  // Cabeza de payaso: cara blanca, ojos encendidos, nariz roja y sonrisa con colmillos.
  function head(b, x, y, { sw = 0, glow = false, open = 1 } = {}) {
    horn(b, x, y, -1, sw); horn(b, x, y, 1, sw);
    for (const s of [-1, 1]) part(b, (t) => t.poly([[x + s * 6, y - 1], [x + s * 13, y - 5], [x + s * 7, y + 4]], col('w2')));
    part(b, (t) => {
      t.blob(x + 0.5, y - 1, 7.6, col('w3'), 1, 0, 0.98);
      t.poly([[x - 7, y], [x + 7.5, y], [x + 5, y + 7], [x + 1, y + 11], [x - 1, y + 11], [x - 4.5, y + 7]], col('w3'));
    });
    // Frente con pico de viuda y ceño.
    b.line(x - 5, y - 4, x - 1, y - 2, col('w0'), 1); b.line(x + 6, y - 4, x + 2, y - 2, col('w0'), 1);
    for (const s of [-1, 1]) {
      const ex = x + (s < 0 ? -5 : 2);
      b.rect(ex, y - 2, ex + 4, y + 2, col('r1'));
      b.pset(x + (s < 0 ? -5 : 5), y - 3, col('r2')); b.pset(x + (s < 0 ? -4 : 4), y + 2, col('r2')); b.pset(x + (s < 0 ? -4 : 4), y + 3, col('r2'));
      b.rect(ex + 1, y - 1, ex + 3, y + 1, col(glow ? 'f3' : 'f2')); b.pset(ex + (s < 0 ? 2 : 1), y, col('f1'));
    }
    // Sonrisa de oreja a oreja, con labios rojos y dientes afilados.
    for (let k = -6; k <= 6; k++) {
      const q = 1 - (k / 6.5) ** 2, y0 = Math.round(y + 3.6 + q * 1.4), y1 = Math.round(y + 3.6 + q * (4.2 + open * 0.8));
      b.pset(x + k, y0, col('r3')); b.pset(x + k, y1, col('r2'));
      for (let yy = y0 + 1; yy < y1; yy++) b.pset(x + k, yy, col(yy === y0 + 1 && k % 2 === 0 ? 'w4' : yy === y1 - 1 && k % 2 && y1 - y0 > 3 ? 'w3' : 'r0'));
    }
    part(b, (t) => t.blob(x + 0.5, y + 2, 1.9, col('r4')), { lit: false }); b.pset(x, y + 1, col('r5'));
  }
  // Bastón: (hx, hy) es la mano y a, hacia dónde apunta la calavera.
  function staff(b, hx, hy, a, glow, up = 25, down = 33) {
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const at = (d, o = 0) => [hx + ux * d + nx * o, hy + uy * d + ny * o];
    part(b, (t) => {
      t.line(...at(-down), ...at(up), col('s2'), 2);
      for (let d = -down + 5; d < up - 2; d += 5) t.line(...at(d, -1), ...at(d + 2, 1), col('g2'), 1);
    });
    part(b, (t) => t.poly([at(-down + 1, -2), at(-down + 1, 2), at(-down - 6)], col('g2')));
    const [kx, ky] = at(up + 4);
    part(b, (t) => t.poly([at(up - 1, -6), at(up + 1, -2), at(up - 4, 0), at(up + 1, 2), at(up - 1, 6), at(up + 5, 3), at(up + 5, -3)], col('g2')));
    for (const o of [-1, 0, 1]) {
      const tip = o ? at(up + 9, o * 9) : at(up + 16, 1);
      part(b, (t) => tube(t, [at(up + 7, o * 2), o ? at(up + 12, o * 6) : at(up + 12, -1), tip], 4.4, 2, (u) => col(u > 0.35 && u < 0.6 ? 'w2' : 'r3')));
      bell(b, tip[0] + (o ? nx * o - ux * 2 : ux * 2), tip[1] + (o ? ny * o - uy * 2 : uy * 2), 1.2);
    }
    // La calavera siempre queda derecha para que se lea.
    part(b, (t) => { t.blob(kx + 0.5, ky, 4.4, col('w2')); t.rect(kx - 2, ky + 2, kx + 3, ky + 6, col('w2')); });
    for (const s of [-2, 1]) { b.rect(kx + s, ky - 1, kx + s + 2, ky + 1, col('r0')); if (glow) b.pset(kx + s + 0.6, ky, col('f2')); }
    b.pset(kx, ky + 2, col('r0'));
    for (const k of [-2, 0, 2]) b.pset(kx + k, ky + 5, col('w0'));
  }
  // Pierna: bombacho a rayas, media y zapato de punta enroscada.
  function leg(b, hip, foot, s, dir = s) {
    const kx = (hip[0] + foot[0]) / 2 + s * 1.5, ky = hip[1] + Math.min(11, (foot[1] - hip[1]) * 0.58);
    part(b, (t) => t.line(kx, ky, foot[0], foot[1] - 3, col('w2'), 3), { stripe: (x, y) => (Math.floor(y / 2) % 2 ? 'r2' : null) });
    part(b, (t) => {
      const [x, y] = foot;
      t.poly([[x - 3 * dir, y - 4], [x + 2 * dir, y - 4], [x + 6 * dir, y - 1], [x + 6 * dir, y + 1], [x - 3 * dir, y + 1]], col('r2'));
      t.rect(Math.min(x - 3, x + 3), y - 1, Math.max(x - 3, x + 3) + 1, y + 2, col('r2'));
      t.line(x + 6 * dir, y, x + 9 * dir, y - 2, col('r2'), 2); t.line(x + 9 * dir, y - 2, x + 9 * dir, y - 5, col('r3'), 1);
    });
    part(b, (t) => { for (const k of [-4, 0, 4]) t.poly([[kx + k - 2.5, ky + 3], [kx + k + 2.5, ky + 3], [kx + k, ky + 8]], col('r2')); });
    part(b, (t) => tube(t, [[hip[0], hip[1] + 1], [(hip[0] + kx) / 2 + s * 1.5, (hip[1] + ky) / 2 + 1], [kx, ky + 1]], 10, 12, 'w2'), { stripe: (x) => (((Math.round(x - kx + 40) % 6) + 6) % 6 < 3 ? 'r3' : 'w3') });
  }
  // Brazo: manga abullonada, antebrazo rojo, puño de volantes y guante con garras.
  function arm(b, sh, hand, s, { claw = true, bend = 3 } = {}) {
    const el = [(sh[0] + hand[0]) / 2 + s * bend, (sh[1] + hand[1]) / 2 + Math.abs(bend) * 0.6];
    part(b, (t) => tube(t, [[sh[0], sh[1] + 2], el, hand], 5, 4, 'r2'));
    const a = Math.atan2(hand[1] - el[1], hand[0] - el[0]), ux = Math.cos(a), uy = Math.sin(a);
    part(b, (t) => { t.blob(hand[0] + 0.5 - ux * 2, hand[1] + 0.5 - uy * 2, 3.7, col('w2')); }, { stripe: (x, y) => ((x + y) % 3 === 0 ? 'w1' : null) });
    part(b, (t) => {
      t.blob(hand[0] + ux + 0.5, hand[1] + uy + 0.5, 2.8, col('w3'));
      if (claw) for (const k of [-0.6, 0, 0.6]) t.line(hand[0] + ux * 2, hand[1] + uy * 2, hand[0] + Math.cos(a + k) * 6.5, hand[1] + Math.sin(a + k) * 6.5, col('w3'), 1);
    });
    part(b, (t) => t.blob(sh[0] + 0.5, sh[1] + 1.5, 5.6, col('w2'), 1, 0, 1.05), { stripe: (x, y) => ((((Math.round((x - sh[0]) * 1.1 + s * (y - sh[1]) * 0.6) + 40) % 5) < 2.5) ? 'r3' : 'w3') });
  }
  function torso(b, x, y, lean = 0) {
    const w = [x - lean, y + 16];
    part(b, (t) => t.poly([[x - 9, y], [x + 9, y], [x + 10, y + 5], [w[0] + 7, w[1] + 2], [w[0] - 7, w[1] + 2], [x - 10, y + 5]], col('r2')), { stripe: (px, py) => { const k = Math.round(px - x + (lean * (py - y)) / 16); return Math.abs(k) === 5 ? 'r0' : Math.abs(k) === 6 ? 'p1' : Math.abs(k) === 3 ? 'r3' : null; } });
    for (const yy of [8, 13]) { b.blob(x + 0.5 - (lean * yy) / 16, y + yy, 1.8, col('g2')); b.pset(x - (lean * yy) / 16, y + yy - 1, col('g3')); }
    // Faldón morado con picos ribeteados en oro y cinturón.
    const pts = [[w[0] - 8, w[1]], [w[0] + 8, w[1]]], hem = [[13, 3], [9, 9], [6, 5], [2, 11], [-2, 6], [-6, 10], [-8, 4], [-13, 4]].map(([a, c]) => [w[0] + a, w[1] + c]);
    part(b, (t) => { t.poly([...pts, ...hem], col('p2')); for (let i = 1; i < hem.length; i++) t.line(hem[i - 1][0], hem[i - 1][1], hem[i][0], hem[i][1], col('g1'), 1); });
    b.rect(w[0] - 7, w[1] - 1, w[0] + 8, w[1] + 1, col('s2')); b.rect(w[0] - 1, w[1] - 1, w[0] + 2, w[1] + 1, col('g3'));
  }
  // Gorguera: abanico de pliegues bajo la barbilla.
  function ruff(b, x, y) {
    part(b, (t) => {
      const pts = [];
      for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, k = i % 2 ? 1 : 0.82; pts.push([x + 0.5 + Math.cos(a) * 13 * k, y + Math.sin(a) * 6.5 * k]); }
      t.poly(pts, col('w3'));
    });
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * Math.PI * 2; b.line(x + 0.5 + Math.cos(a) * 5, y + Math.sin(a) * 2.6, x + 0.5 + Math.cos(a) * 11, y + Math.sin(a) * 5, col('w1'), 1); }
  }

  const W = 130, H = 96, X = 64, G = 88; // lienzo, eje y suelo
  // Pose completa. dy: baja el cuerpo; lean: inclina el torso; lh/rh: manos; sa: ángulo del bastón.
  function body({ dy = 0, lean = 0, feet = [[-9, 0], [9, 0]], dirs = [-1, 1], lh = [-19, 58], rh = [22, 51], sa = -1.3, glow = false, sw = 0, open = 1, front = false, orb = 0, up, down } = {}) {
    const b = new P.Buf(W, H), x = X + lean, y = 38 + dy, hipY = y + 18;
    const L = [X + lh[0], lh[1]], R = [X + rh[0], rh[1]];
    if (!front) staff(b, R[0], R[1], sa, glow, up, down);
    leg(b, [X - 4, hipY], [X + feet[0][0], G - 2 - feet[0][1]], -1, dirs[0]);
    leg(b, [X + 4, hipY], [X + feet[1][0], G - 2 - feet[1][1]], 1, dirs[1]);
    torso(b, x, y, lean);
    arm(b, [x - 12, y + 2], L, -1);
    if (front) staff(b, R[0], R[1], sa, glow, up, down);
    arm(b, [x + 12, y + 2], R, 1, { claw: false });
    ruff(b, x, y);
    head(b, x + lean * 0.25, y - 13, { sw, glow, open });
    if (orb) for (let k = 0; k < 3; k++) { const a = orb + k * 2.1; b.blob(L[0] + Math.cos(a) * 6, L[1] - 6 + Math.sin(a) * 4, 1.6, col('f1')); b.pset(L[0] + Math.cos(a) * 6, L[1] - 7 + Math.sin(a) * 4, col('f3')); }
    return b;
  }
  const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn(Math.sin((i / n) * Math.PI * 2), Math.cos((i / n) * Math.PI * 2), i));
  return {
    idle: cyc(8, (s, c) => body({ dy: 0.5 + 0.7 * s, lh: [-19 - 0.6 * c, 59 + s], rh: [22, 51 + 0.6 * s], sw: c, open: s > 0 ? 1 : 0 })),
    walk: cyc(8, (s, c) => body({ dy: Math.abs(c) * 1.2, lean: 1.5, feet: [[-7 + 7 * c, Math.max(0, s) * 6], [7 - 7 * c, Math.max(0, -s) * 6]], dirs: [1, 1], lh: [-18 + 4 * c, 58 - s], rh: [23 - 2 * c, 50], sa: -1.24 - 0.06 * c, sw: 1.5 * s })),
    cast: [0, 1, 2, 3].map((k) => body({ dy: [1.5, 0, -1, -0.5][k], lh: [[-19, 56], [-22, 42], [-23, 33], [-23, 34]][k], rh: [[22, 50], [24, 44], [25, 40], [25, 41]][k], sa: [-1.3, -1.22, -1.15, -1.18][k], glow: k > 0, sw: k % 2 ? 1 : -1, orb: k > 0 ? k * 1.4 : 0, up: 20 })),
    // Golpe de arriba abajo y revés de abajo arriba.
    swing: [
      body({ dy: 1.5, lean: -3, lh: [-10, 42], rh: [2, 36], sa: -2.4, front: true, glow: true, up: 22, down: 14 }),
      body({ dy: 0, lean: 0, lh: [4, 38], rh: [16, 34], sa: -1.1, front: true, glow: true, up: 22, down: 14, feet: [[-10, 0], [11, 0]] }),
      body({ dy: 2, lean: 4, lh: [10, 48], rh: [21, 48], sa: -0.15, front: true, glow: true, up: 22, down: 14, feet: [[-13, 0], [14, 0]], dirs: [1, 1] }),
      body({ dy: 3.5, lean: 6, lh: [9, 56], rh: [20, 58], sa: 0.55, front: true, glow: true, up: 22, down: 14, feet: [[-14, 0], [15, 0]], dirs: [1, 1] }),
      body({ dy: 2, lean: 4, lh: [-8, 56], rh: [20, 58], sa: 0.7, front: true, up: 22, down: 14, feet: [[-13, 0], [14, 0]], dirs: [1, 1] }),
    ],
    swing2: [
      body({ dy: 3, lean: 5, lh: [6, 58], rh: [16, 60], sa: 0.95, front: true, glow: true, up: 22, down: 14, feet: [[-13, 0], [14, 0]], dirs: [1, 1] }),
      body({ dy: 2, lean: 4, lh: [12, 52], rh: [22, 52], sa: 0.25, front: true, glow: true, up: 22, down: 14, feet: [[-13, 0], [14, 0]], dirs: [1, 1] }),
      body({ dy: 0.5, lean: 2, lh: [10, 42], rh: [21, 42], sa: -0.6, front: true, glow: true, up: 22, down: 14, feet: [[-11, 0], [12, 0]], dirs: [1, 1] }),
      body({ dy: -0.5, lean: -1, lh: [-8, 40], rh: [16, 34], sa: -1.5, front: true, glow: true, up: 22, down: 14 }),
      body({ dy: 0, lean: -2, lh: [-18, 50], rh: [14, 35], sa: -1.8, front: true, up: 22, down: 14 }),
    ],
    charge: cyc(6, (s, c) => body({ dy: 4 + Math.abs(s), lean: 9, feet: [[-14 + 9 * c, Math.max(0, s) * 7], [8 - 9 * c, Math.max(0, -s) * 7]], dirs: [1, 1], lh: [4, 54 + s], rh: [22, 53 + s], sa: 0.02, front: true, glow: true, up: 22, down: 22, sw: -3 })),
    // Sobre la pelota: pies juntos que corretean y brazos abiertos.
    ball: cyc(6, (s, c) => body({ dy: 2 + Math.abs(s), lean: 2 * s, feet: [[-5 + 4 * c, 4 + Math.max(0, s) * 4], [5 - 4 * c, 4 + Math.max(0, -s) * 4]], lh: [-25, 44 - 5 * s], rh: [24, 45 + 5 * s], sa: -1.1 + 0.25 * s, up: 18, down: 24, sw: 2 * s })),
    fall: [0, 1].map((k) => body({ dy: 11, lean: -2, feet: [[-17, 0], [17, 0]], lh: [-20, 74], rh: [20, 74], sa: 0.35 + k * 0.03, up: 16, down: 26, sw: k ? 2 : -2, open: 0 })),
  };
}
