// Mascotas pintadas con Codixel desde su hoja de referencia: Cuervo de Ceniza, Basilisco de Hueso, Gárgola de
// Cantera, Escarabajo de Cripta, Wisp de Ánima y Lince de Espinas, con sus huevos y el nido del campamento.
// Miran a la derecha. Las que vuelan usan los mismos cuadros quietas y en marcha.
import { brush, shader, cyc, stepLeg, TAU } from './comun.mjs';

const M = {
  a0: '#0e0b16', a1: '#1e1a2c', a2: '#322c46', a3: '#4a4266', a4: '#6a6088', // plumas de ceniza
  b0: '#4a402e', b1: '#7e7254', b2: '#b6a97e', b3: '#dcd2a8', b4: '#f6f0d6', // hueso
  s0: '#1e1e28', s1: '#3a3a48', s2: '#585866', s3: '#7a7a88', s4: '#a4a4b0', // piedra
  o0: '#2e1a0a', o1: '#5e3a16', o2: '#946024', o3: '#c88c3a', o4: '#f0c468', // caparazón
  n0: '#0a0e0e', n1: '#1a2222', n2: '#2a3634', n3: '#3e4e4a', n4: '#5a6e66', // pelaje oscuro
  w0: '#1c110a', w1: '#38230f', w2: '#5a3a1c', w3: '#7e562c', w4: '#a87c46', // madera y paja
  c0: '#0c3a48', c1: '#1878a0', c2: '#38c8e8', c3: '#a8f4ff', // ánima
  v0: '#3a1470', v1: '#8a40e0', v2: '#d090ff', g0: '#0c4a28', g1: '#28b060', g2: '#70ffa0', f1: '#f08020', f2: '#ffd070', k: '#07060a', z: '#ffffff',
};
const RAMPS = ['a', 'b', 's', 'o', 'n', 'w'].map((l) => [0, 1, 2, 3, 4].map((i) => M[l + i]));

export function mascotas(P, hex) {
  const shade = shader(P, hex, RAMPS), out = {};
  const one = (w, h, fn) => { const g = brush(P, hex, w, h); fn(g); return shade(g.b); };
  const leg = (g, hip, G, ph, walk, c, w, o = {}) => { const L = stepLeg(hip, G, ph, { stride: walk ? 3.2 : 0, lift: walk ? 2.2 : 0, l1: 4, l2: 4.5, ...o }); g.line(L.hip, L.knee, c, w); g.line(L.knee, L.foot, c, w > 1 ? w - 1 : 1); g.line(L.foot, [L.foot[0] + 1.5, L.foot[1]], c); };

  // ---------- Cuervo de Ceniza: vuela ----------
  const cuervo = cyc(6, (s, c, i, ph) => one(40, 36, (g) => {
    const y = 19 - s * 1.4, up = c * 11;
    for (let k = 0; k < 4; k++) { const u = (ph / TAU + k / 4) % 1; g.blob(8 - u * 6, y - 1 - u * 8, 1.8 * (1 - u) + 0.4, k % 2 ? M.v0 : M.a3); } // humo
    g.poly([[20, y - 2], [15, y - 7 - up * 0.7], [8, y - 5 - up], [13, y + 1]], M.a1); // ala del fondo
    g.poly([[12, y - 2], [2, y + 1], [4, y + 3], [1, y + 5], [13, y + 4]], M.a2); // cola
    g.tube([[12, y + 1], [19, y], [25, y - 2]], 3.6, 4.2, M.a2, 0.9);
    g.blob(29, y - 5, 4.2, M.a2); g.poly([[31, y - 7], [39, y - 4], [31, y - 2]], M.a1); g.line([32, y - 6], [37, y - 4.4], M.a4);
    g.rect(29, y - 7, 31, y - 5, M.v2); g.px(30, y - 7, M.z);
    // Ala cercana con plumas sueltas.
    const tip = [6, y - 3 - up]; g.poly([[23, y - 4], [16, y - 9 - up * 0.6], tip, [9, y - 1 - up * 0.6], [11, y + 1 - up * 0.3], [15, y + 2], [22, y + 2]], M.a3);
    for (const [a, b] of [[[21, y - 2], [8, y - 3 - up * 0.8]], [[21, y], [11, y - up * 0.45]]]) g.line(a, b, M.a1);
    for (const x of [24, 26, 28]) g.line([x, y + 0.5 + (x === 26 ? 1 : 0)], [x, y + 3 + (x === 26 ? 1 : 0)], M.b3); // collar de huesos
    g.line([17, y + 4], [15, y + 7], M.b1); g.line([20, y + 4], [18, y + 7], M.b1);
  }));
  out.cuervo = { idle: cuervo, walk: cuervo };

  // ---------- Basilisco de Hueso ----------
  const basilisco = (walk) => (s, c, i, ph) => one(44, 28, (g) => {
    const G = 26, y = 15 + (walk ? Math.abs(s) * -0.8 : s * 0.5);
    for (const [x, f] of [[17, Math.PI], [27, 0]]) leg(g, [x + 1, y + 2], G, ph + f, walk, M.b1, 1, { bend: x < 20 ? -1 : 1 });
    const tail = [[14, y], [8, y + 1 + s], [3, y - 4 + s], [4, y - 10 + s * 2], [8, y - 11 + s * 2]]; g.tube(tail, 1.8, 0.7, M.b2); for (const [x, yy] of tail.slice(1, 4)) g.px(x, yy - 1.5, M.b4);
    g.tube([[14, y], [21, y - 2.5], [29, y - 2]], 1.6, 1.6, M.b2);
    for (let k = 0; k < 6; k++) { const x = 15 + k * 2.4, t = y - 1 - Math.sin((k / 5) * Math.PI) * 1.6; g.line([x, t], [x - 0.6, t + 5.6 - Math.abs(k - 2.5) * 0.5], k % 2 ? M.b3 : M.b2); g.line([x, t - 3], [x + 0.6, t - 1], M.b3); }
    for (const [x, f] of [[16, 0], [28, Math.PI]]) leg(g, [x, y + 2], G, ph + f, walk, M.b3, 2, { bend: x < 20 ? -1 : 1 });
    g.tube([[29, y - 2], [32, y - 5]], 1.6, 1.6, M.b2);
    g.poly([[30, y - 9], [36, y - 9], [42, y - 5], [42, y - 3], [35, y - 2], [30, y - 4]], M.b3); g.line([34, y - 0.5], [41, y - 1], M.b2); for (const x of [37, 39, 41]) g.px(x, y - 2, M.b4);
    g.tube([[31, y - 8], [28, y - 11], [29, y - 14]], 1.2, 0.5, M.b2); g.tube([[34, y - 9], [33, y - 12], [36, y - 14]], 1.2, 0.5, M.b3);
    g.rect(34, y - 8, 37, y - 5, M.k); g.rect(35, y - 7, 37, y - 5, M.g2); g.px(21, y + 1, M.g1); g.px(24, y + 1, M.g1);
  });
  out.basilisco = { idle: cyc(4, basilisco(0)), walk: cyc(6, basilisco(1)) };

  // ---------- Gárgola de Cantera: aletea a saltos ----------
  const gargola = cyc(6, (s, c, i, ph) => one(42, 36, (g) => {
    const y = 20 - s * 1.3, w = c * 5;
    const wing = (sx, col, bone) => { const x = 20 + sx * 3; g.poly([[x, y - 5], [x + sx * 8, y - 14 - w], [x + sx * 16, y - 11 - w * 1.4], [x + sx * 13, y - 4 - w * 0.8], [x + sx * 10, y - 5 - w * 0.4], [x + sx * 8, y + 1], [x + sx * 4, y - 1]], col); g.line([x, y - 5], [x + sx * 8, y - 14 - w], bone); g.line([x + sx * 8, y - 14 - w], [x + sx * 16, y - 11 - w * 1.4], bone); g.line([x + sx * 8, y - 13 - w], [x + sx * 9, y - 1], bone); };
    wing(1, M.s1, M.s2); wing(-1, M.s1, M.s3);
    g.tube([[16, y + 6], [10, y + 8], [7, y + 5 + s]], 1.3, 0.8, M.s2); g.poly([[7, y + 5 + s], [4, y + 3 + s], [7, y + 2 + s]], M.s3);
    g.blob(20, y + 2, 5.4, M.s2, 1.1); g.blob(21, y + 3, 3.4, M.s3, 1.1);
    for (const x of [16, 23]) { g.line([x, y + 6], [x - 0.5, y + 10], M.s2, 3); g.line([x - 1, y + 11], [x + 2, y + 11], M.s3); }
    for (const x of [15, 26]) { g.line([x, y - 1], [x + (x < 20 ? -1 : 2), y + 4], M.s3, 2); g.px(x + (x < 20 ? -1 : 2), y + 5, M.b3); }
    g.blob(22, y - 7, 5, M.s3); g.poly([[24, y - 6], [29, y - 5], [28, y - 3], [23, y - 2]], M.s3);
    g.tube([[19, y - 10], [16, y - 13], [17, y - 16]], 1.1, 0.5, M.s4); g.tube([[24, y - 11], [26, y - 14], [25, y - 17]], 1.1, 0.5, M.s4);
    g.rect(20, y - 8, 22, y - 6, M.v2); g.rect(24, y - 8, 26, y - 6, M.v2); g.line([22, y - 3], [27, y - 3], M.s0); g.px(24, y - 2, M.b4);
    g.line([19, y], [21, y + 2], M.v1); g.line([21, y + 2], [19, y + 5], M.v1); g.px(21, y + 2, M.v2); g.px(12, y - 9 - w, M.v1); g.px(30, y - 8 - w, M.v1);
  }));
  out.gargola = { idle: gargola, walk: gargola };

  // ---------- Escarabajo de Cripta: lleva alforjas ----------
  const escarabajo = (walk) => (s, c, i, ph) => one(42, 28, (g) => {
    const G = 26, y = 16 + (walk ? s * 0.6 : s * 0.4);
    for (let k = 0; k < 3; k++) { const x = 13 + k * 7, f = Math.sin(ph + k * 2.1 + Math.PI) * (walk ? 2.4 : 0); g.line([x, y + 3], [x + 2 + f * 0.5, y + 2], M.o1); g.line([x + 2 + f * 0.5, y + 2], [x + 4 + f, G - 1], M.o1); }
    g.blob(18, y, 11, M.o2, 0.72); g.blob(16, y - 2, 8, M.o3, 0.6); g.line([10, y - 6], [25, y + 4], M.o1); g.line([8, y + 3], [27, y + 4], M.o0);
    g.px(20, y - 4, M.f2); g.rect(21, y - 3, 23, y - 1, M.f2); g.px(24, y - 1, M.f1); g.rect(12, y + 1, 14, y + 3, M.f1);
    // Alforjas.
    g.rect(9, y - 12, 19, y - 4, M.w2); g.rect(9, y - 12, 19, y - 10, M.w3); g.rect(13, y - 10, 15, y - 7, M.o4); g.tube([[8, y - 13], [20, y - 13]], 1.5, 1.5, M.w4); g.rect(5, y - 6, 12, y + 1, M.w2); g.rect(5, y - 6, 12, y - 4, M.w3); g.px(8, y - 3, M.o4);
    g.blob(30, y + 1, 4.6, M.o2, 0.9); g.tube([[32, y - 1], [37, y - 3], [40, y - 9]], 1.8, 0.6, M.o3); g.line([31, y - 3], [32, y - 7], M.o3); g.line([33, y + 4], [36, y + 5], M.o1);
    g.rect(31, y, 33, y + 2, M.f2);
    for (let k = 0; k < 3; k++) { const x = 12 + k * 7.5, f = Math.sin(ph + k * 2.1) * (walk ? 2.6 : 0); g.line([x, y + 5], [x - 1 + f * 0.5, y + 3], M.o3, 1); g.line([x - 1 + f * 0.5, y + 3], [x + (k - 1) * 2 + f, G], M.o2, 2); }
  });
  out.escarabajo = { idle: cyc(4, escarabajo(0)), walk: cyc(6, escarabajo(1)) };

  // ---------- Wisp de Ánima: calavera en llamas azules ----------
  const wisp = cyc(6, (s, c, i, ph) => one(28, 38, (g) => {
    const y = 25 + s, t = ph / TAU;
    for (const [n, r, h, col] of [[11, 5, 22, M.c0], [9, 4.4, 18, M.c1], [7, 3.2, 13, M.c2]]) for (let k = 0; k < n; k++) { const u = (t + k / n) % 1, a = k * 2.4; g.blob(14 + Math.cos(a) * 7 * (1 - u * 0.8) + Math.sin(ph + u * 5) * 2 * u, y + 2 - u * h, r * (1 - u) + 0.5, col); }
    g.blob(14, y, 7.6, M.c1); g.blob(14, y - 1, 6.2, M.c3); g.rect(11, y + 3, 18, y + 7, M.c3);
    for (const x of [11, 17]) { g.blob(x, y, 1.9, M.c0); g.px(x, y, M.z); } g.rect(14, y + 2, 15, y + 4, M.c0); for (const x of [12, 14, 16]) g.line([x, y + 5], [x, y + 6], M.c1);
  }));
  out.wisp = { idle: wisp, walk: wisp };

  // ---------- Lince de Espinas ----------
  const lince = (walk) => (s, c, i, ph) => one(44, 32, (g) => {
    const G = 30, y = 17 + (walk ? -Math.abs(s) : s * 0.4);
    for (const [x, f] of [[14, Math.PI], [27, 0]]) leg(g, [x + 2, y + 3], G, ph + f, walk, M.n1, 3, { l1: 5, l2: 6, bend: x < 20 ? -1 : 1 });
    g.tube([[11, y], [6, y - 3], [4, y - 9 + s], [7, y - 13 + s]], 1.9, 1.5, M.n2); for (const [x, yy] of [[4, y - 5], [3, y - 9], [6, y - 13]]) g.line([x, yy + s * 0.5], [x - 2, yy - 2 + s * 0.5], M.n4);
    g.tube([[13, y], [20, y - 1], [28, y - 1]], 4.6, 5, M.n2);
    for (const x of [13, 17, 21, 25]) g.poly([[x - 1.5, y - 4], [x - 2, y - 9], [x + 1.5, y - 4]], M.n3);
    for (const [x, f] of [[13, 0], [27, Math.PI]]) leg(g, [x, y + 3], G, ph + f, walk, M.n3, 4, { l1: 5, l2: 6, bend: x < 20 ? -1 : 1 });
    // Venas de zarza que brillan.
    g.line([13, y - 1], [18, y + 1], M.g1); g.line([18, y + 1], [22, y - 2], M.g1); g.line([22, y - 2], [27, y + 1], M.g1); g.line([18, y + 1], [18, y + 4], M.g1); g.line([13, y + 5], [13, y + 9], M.g1); g.px(22, y - 2, M.g2); g.px(18, y + 1, M.g2); g.px(27, y + 6, M.g2);
    g.blob(34, y - 6, 5.2, M.n2); g.poly([[31, y - 3], [30, y + 1], [34, y - 1]], M.n3); g.poly([[37, y - 6], [42, y - 4], [40, y - 1], [35, y - 1]], M.n3); g.rect(41, y - 5, 43, y - 4, M.n0);
    for (const [x, d] of [[30, -1], [36, 1]]) { g.poly([[x - 2, y - 9], [x + d, y - 16], [x + 3, y - 9]], M.n3); g.line([x + d, y - 16], [x + d * 1.5, y - 18], M.n4); g.px(x + d * 0.5, y - 11, M.g1); }
    g.rect(33, y - 8, 35, y - 6, M.g2); g.rect(37, y - 8, 39, y - 6, M.g2);
  });
  out.lince = { idle: cyc(4, lince(0)), walk: cyc(6, lince(1)) };
  return out;
}

// Huevos (entero y roto) y nido: van con el decorado del campamento (cp_huevo_<especie>, cp_nido).
export function huevos(P, hex) {
  const shade = shader(P, hex, RAMPS), out = {};
  const egg = (dark, mid, lite, glow, deco) => [0, 1].map((open) => {
    const g = brush(P, hex, 26, 32), cx = 12.5;
    const shell = (y0, y1) => { for (let y = y0; y <= y1; y++) { const v = (y - 17.5) / 12.5, w = Math.sqrt(Math.max(0, 1 - v * v)) * (v < 0 ? 9.4 + v * 2 : 9.4); if (w > 0.5) { g.rect(cx - w, y, cx + w + 1, y + 1, mid); if (w > 4) { g.rect(cx - w + 1.5, y, cx - w * 0.35, y + 1, lite); g.rect(cx + w * 0.55, y, cx + w + 1, y + 1, dark); } } } };
    if (!open) { shell(5, 30); deco(g, glow); return shade(g.b); }
    shell(18, 30); g.blob(cx + 0.5, 17, 7, glow, 0.5); g.blob(cx + 0.5, 16, 3.6, M.z, 0.5);
    g.poly([[3, 20], [4, 13], [7, 18], [10, 14], [13, 19], [16, 14], [19, 18], [22, 13], [23, 20]], mid); g.line([4, 14], [7, 18], lite); g.line([10, 15], [13, 19], lite);
    g.poly([[2, 30], [5, 26], [8, 31]], lite); g.poly([[19, 31], [23, 27], [25, 31]], dark); for (const [x, y] of [[6, 8], [12, 4], [18, 7], [15, 10], [9, 11]]) g.px(x, y, glow);
    return shade(g.b);
  });
  const cracks = (g, c) => { g.line([12, 9], [9, 14], c); g.line([9, 14], [14, 18], c, 2); g.line([14, 18], [11, 24], c); g.line([14, 18], [19, 15], c); g.line([9, 14], [5, 16], c); g.line([11, 24], [15, 28], c); };
  out.huevo_cuervo = egg(M.a1, M.a2, M.a3, M.v2, cracks);
  out.huevo_basilisco = egg(M.b1, M.b2, M.b3, M.g2, (g, c) => { cracks(g, M.g1); g.blob(13, 18, 2.6, c); });
  out.huevo_gargola = egg(M.s1, M.s2, M.s3, M.v2, (g, c) => { cracks(g, M.v1); g.poly([[10, 16], [14, 13], [17, 18], [12, 21]], c); g.ring(8, 10, 2, 0.8, M.s1); g.ring(17, 25, 2, 0.8, M.s1); });
  out.huevo_escarabajo = egg(M.o1, M.o2, M.o3, M.f2, (g, c) => { g.line([4, 13], [21, 13], M.c1, 1); g.line([3, 24], [22, 24], M.c1, 1); for (const x of [6, 12, 18]) { g.line([x, 16], [x, 21], c, 1); g.line([x - 1, 17], [x + 2, 17], M.f1); g.px(x, 15, c); } g.poly([[12.5, 7], [15, 10], [10, 10]], M.o4); });
  out.huevo_wisp = egg(M.c0, M.c1, M.c2, M.c3, (g, c) => { g.blob(12.5, 18, 5, c); g.blob(12.5, 18, 2.4, M.z); for (const x of [6, 12, 18]) g.line([x, 7 + Math.abs(x - 12)], [x, 29 - Math.abs(x - 12) * 0.5], M.s1, 1); for (const y of [10, 19, 26]) g.line([4, y], [21, y], M.s2, 1); g.rect(8, 4, 17, 7, M.s2); });
  out.huevo_lince = egg(M.w1, M.w2, M.w3, M.g2, (g, c) => { for (const [a, b, d] of [[[4, 26], [9, 17], [7, 9]], [[11, 30], [14, 20], [11, 7]], [[21, 26], [17, 18], [19, 10]]]) { g.line(a, b, M.w0, 2); g.line(b, d, M.w0, 2); g.line([a[0] + 1, a[1]], [b[0] + 1, b[1]], M.g1); g.px(b[0] + 1, b[1], c); } for (const [x, y] of [[4, 11], [21, 12], [3, 21], [23, 22]]) g.poly([[x, y], [x + (x < 12 ? -3 : 3), y - 3], [x, y + 2]], M.w3); });
  const g = brush(P, hex, 64, 30);
  g.blob(32, 20, 27, M.w1, 0.34); g.blob(32, 17, 22, M.w0, 0.28);
  for (let k = 0; k < 46; k++) { const a = (k / 46) * TAU + (k % 3) * 0.1, r = 24 + (k % 4), x = 32 + Math.cos(a) * r, y = 18 + Math.sin(a) * r * 0.32; g.line([x - 5 * Math.sin(a) - 2, y + 2 * Math.cos(a)], [x + 5 * Math.sin(a) + 2, y - 2 * Math.cos(a) + (k % 3) - 1], [M.w2, M.w3, M.w4, M.w3][k % 4], k % 5 ? 1 : 2); }
  for (const [x, y] of [[8, 24], [53, 25], [30, 28], [58, 15]]) { g.line([x - 3, y], [x + 3, y - 1], M.b3); g.px(x - 3, y - 1, M.b4); g.px(x + 3, y, M.b4); }
  out.nido = [shade(g.b)];
  return out;
}
