// Terreno y objetos de los tres biomas del Atlas pintados con Codixel desde su hoja de referencia.
// Baldosas (t_<bioma>_suelo, _muro y _techo, 6 variantes de 20x20) y objetos (<bioma>_<nombre>).
import { brush, shader, lerp, TAU } from './comun.mjs';

const D = {
  s0: '#131318', s1: '#25252c', s2: '#383841', s3: '#4f4f59', s4: '#6c6c76', s5: '#92929a',
  w0: '#1c110a', w1: '#352114', w2: '#533520', w3: '#75502f', w4: '#9a7046',
  m0: '#101a0c', m1: '#213212', m2: '#38541c', m3: '#567a28', m4: '#86ac40',
  e0: '#1c1310', e1: '#2c1e17', e2: '#402c20', e3: '#574030',
  i0: '#12263c', i1: '#214564', i2: '#3f7ea8', i3: '#7cc0e0', i4: '#c4ecfa', i5: '#ffffff',
  c0: '#111a26', c1: '#1e2c3c', c2: '#2f4356', c3: '#466074', c4: '#668498',
  b0: '#4a402e', b1: '#7e7254', b2: '#b6a97e', b3: '#dcd2a8', b4: '#f4eed2',
  g0: '#0c4a34', g1: '#1c9a62', g2: '#48f09a', g3: '#d8ffe8',
  f0: '#8a2a0a', f1: '#f07020', f2: '#ffd070',
  h0: '#1a1a20', h1: '#3c3c46', h2: '#70707e', h3: '#b0b0be', o1: '#8a5e18', o2: '#dca030', o3: '#ffe08a',
  p0: '#6a5232', p1: '#b8986a', p2: '#e6d2a2', v1: '#3a1470', v2: '#7a3ad8', v3: '#c890ff', k: '#07060a',
};
const RAMPS = [['s0', 's1', 's2', 's3', 's4', 's5'], ['w0', 'w1', 'w2', 'w3', 'w4'], ['m0', 'm1', 'm2', 'm3', 'm4'], ['c0', 'c1', 'c2', 'c3', 'c4'], ['b0', 'b1', 'b2', 'b3', 'b4'], ['h0', 'h1', 'h2', 'h3'], ['i0', 'i1', 'i2', 'i3', 'i4', 'i5'], ['p0', 'p1', 'p2']];
const rnd = (seed) => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

export function biomas(P, hex) {
  const shade = shader(P, hex, RAMPS.map((r) => r.map((k) => D[k])));
  const one = (w, h, fn) => { const g = brush(P, hex, w, h); fn(g); return shade(g.b); };
  const many = (n, w, h, fn) => Array.from({ length: n }, (_, i) => one(w, h, (g) => fn(g, i, (i / n) * TAU)));
  // En las baldosas, rect incluye su última fila y columna para que no queden rendijas entre ellas.
  const tiles = (seed, fn) => Array.from({ length: 6 }, (_, v) => { const g = brush(P, hex, 20, 20), r = rnd(seed + v * 977); g.rect = (x0, y0, x1, y1, c) => g.b.rect(x0, y0, x1 + 1, y1 + 1, hex(c)); for (let k = 0; k < 5; k++) r(); fn(g, v, r); return g.b; });
  const out = {};
  const dots = (g, r, n, cols, w = 1) => { for (let i = 0; i < n; i++) { const x = (r() * (21 - w)) | 0, y = (r() * 20) | 0; g.rect(x, y, x + w - 1, y, cols[(r() * cols.length) | 0]); } };
  // Losas de dos filas con junta oscura y borde claro arriba.
  const slabs = (g, r, joint, a, b, hi) => {
    g.rect(0, 0, 19, 19, joint);
    for (const [y0, y1] of [[0, 9], [10, 19]]) { const cut = y0 ? 7 + ((r() * 5) | 0) : 10 + ((r() * 5) | 0); for (const [x0, x1] of [[0, cut - 1], [cut, 19]]) { g.rect(x0 + 1, y0 + 1, x1, y1, r() < 0.5 ? a : b); g.line([x0 + 1, y0 + 1], [x1, y0 + 1], hi); } }
  };
  const cobble = (g, r, joint, cols) => {
    g.rect(0, 0, 19, 19, joint);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = 2.5 + x * 5 + (y % 2) * 2.4 - 1.2, cy = 2.5 + y * 5, c = cols[(r() * (cols.length - 1)) | 0]; g.blob(cx, cy, 2.3 + r() * 0.3, c, 0.92); g.line([cx - 1, cy - 1.8], [cx + 0.6, cy - 1.8], cols[cols.length - 1]); }
  };
  const crack = (g, r, c) => { let x = 4 + r() * 10, y = 2 + r() * 6; for (let i = 0; i < 9; i++) { g.px(x, y, c); x += r() < 0.5 ? 1 : r() < 0.4 ? -1 : 0; y += r() < 0.75 ? 1 : 0; } };

  // ---------- Necrópolis: losas y adoquín grises, ceniza y ladrillo oscuro ----------
  out.t_necropolis_suelo = tiles(11, (g, v, r) => {
    if (v === 2) cobble(g, r, '#1c1c22', ['#33333b', '#3a3a42', '#3f3f48', '#4b4b55']);
    else slabs(g, r, '#1b1b21', '#35353d', '#3a3a43', '#474751');
    if (v === 1) crack(g, r, '#17171c');
    if (v === 4) for (let k = 0; k < 9; k++) { const x = 5 + r() * 10, y = 6 + r() * 8; g.blob(x, y, 1 + r() * 1.6, r() < 0.5 ? '#5a5a5c' : '#4b4b50', 0.6); } // ceniza
    if (v === 5) for (let k = 0; k < 7; k++) g.blob(4 + r() * 12, 5 + r() * 10, 1.4 + r() * 1.5, r() < 0.5 ? '#3a2e26' : '#30261f', 0.7); // tierra
    dots(g, r, 12, ['#2a2a31', '#44444d', '#24242a']);
  });
  out.t_necropolis_muro = tiles(12, (g, v, r) => {
    g.rect(0, 0, 19, 19, '#0f0f13');
    for (let y = 0; y < 4; y++) for (let x = y % 2 ? -5 : 0; x < 20; x += 10) { const b = ['#3b3b44', '#33333b', '#2d2d34', '#26262c'][y], c = r() < 0.25 ? '#2f3a34' : b; g.rect(x + 1, y * 5 + 1, x + 9, y * 5 + 4, c); g.line([x + 1, y * 5 + 1], [x + 9, y * 5 + 1], ['#5a5a66', '#4a4a54', '#40404a', '#34343c'][y]); }
    if (v === 3) crack(g, r, '#0b0b0e');
    if (v === 5) { g.rect(6, 5, 13, 16, '#0a0a0d'); g.blob(9.5, 5, 3.6, '#0a0a0d'); g.blob(9.5, 11, 1.8, D.b2); g.rect(8, 12, 11, 13, D.b1); g.px(8.6, 11, D.k); g.px(10.6, 11, D.k); } // nicho con calavera
    g.rect(0, 18, 19, 19, '#0b0b0e');
  });
  out.t_necropolis_techo = tiles(13, (g, v, r) => { g.rect(0, 0, 19, 19, '#0d0d11'); dots(g, r, 14, ['#16161b', '#1b1b21'], 2); });

  // ---------- Bosque: tierra, musgo y raíces; barrancos de tierra con hierba ----------
  out.t_bosque_suelo = tiles(21, (g, v, r) => {
    g.rect(0, 0, 19, 19, '#33251a'); dots(g, r, 40, ['#3d2d20', '#2a1e15', '#46341f'], 2);
    if (v === 1 || v === 4) for (let k = 0; k < 14; k++) g.blob(r() * 20, r() * 20, 1.5 + r() * 2.2, r() < 0.5 ? '#2f431b' : '#273a18', 0.8);
    if (v === 2) { for (let k = 0; k < 6; k++) { const x = 3 + r() * 14, y = 3 + r() * 14; g.blob(x, y, 2.6, '#41453c', 0.8); g.line([x - 1.4, y - 1.6], [x + 1, y - 1.6], '#585c50'); } for (let k = 0; k < 6; k++) g.blob(r() * 20, r() * 20, 1.3, '#2f431b'); }
    if (v === 3) for (let k = 0; k < 2; k++) { let x = 0, y = 4 + r() * 12; for (let i = 0; i < 20; i++) { g.px(x + i, y, '#553c26'); g.px(x + i, y + 1, '#221710'); y += r() < 0.3 ? 1 : r() < 0.4 ? -1 : 0; } } // raíz
    for (let k = 0; k < (v === 1 || v === 4 ? 12 : 4); k++) { const x = r() * 20, y = 2 + r() * 17; g.line([x, y], [x + (r() - 0.5) * 2, y - 2], r() < 0.4 ? '#55762a' : '#3f5a20'); }
    if (v === 5) for (let k = 0; k < 5; k++) { g.px(3 + r() * 14, 3 + r() * 14, '#6a4a26'); g.px(3 + r() * 14, 3 + r() * 14, '#58801f'); }
  });
  out.t_bosque_muro = tiles(22, (g, v, r) => {
    g.rect(0, 0, 19, 19, '#1b120c'); dots(g, r, 24, ['#2a1c12', '#231710'], 2);
    for (let k = 0; k < 6; k++) { let x = 1 + k * 3.4 + r() * 1.5; const c = ['#4b3420', '#3a2818', '#57402a'][(r() * 3) | 0]; for (let y = 3; y < 20; y++) { g.rect(x, y, x + 1, y, c); if (y % 5 === k % 5) g.px(x - 1, y, c); x += Math.sin(y * 0.5 + k * 2) * 0.5; } }
    g.rect(0, 0, 19, 2, '#2b4016'); for (let x = 0; x < 20; x++) { const l = 2 + r() * 4; g.line([x, 2], [x, l], r() < 0.4 ? '#4a6c22' : '#35501a'); g.px(x, 0, r() < 0.5 ? '#5c8428' : '#46661f'); }
    if (v === 4) { g.blob(6, 12, 2, D.g1); g.blob(6, 11.6, 1.2, D.g2); g.blob(12, 15, 1.4, D.g1); g.px(12, 14.6, D.g3); } // hongos
    g.rect(0, 19, 19, 19, '#100a07');
  });
  out.t_bosque_techo = tiles(23, (g, v, r) => { g.rect(0, 0, 19, 19, '#0c140a'); for (let k = 0; k < 9; k++) { const x = r() * 20, y = r() * 20; g.blob(x, y, 2 + r() * 2, r() < 0.5 ? '#121d0d' : '#17240f', 0.8); g.px(x, y - 1, '#22341a'); } });

  // ---------- Abismo Helado: piedra azul, hielo pulido y nieve ----------
  out.t_helado_suelo = tiles(31, (g, v, r) => {
    if (v === 3) { // hielo
      g.rect(0, 0, 19, 19, '#1d4660'); dots(g, r, 22, ['#235270', '#1a3f58'], 3);
      for (let k = 0; k < 4; k++) { const x = r() * 16, y = r() * 14; g.line([x, y + 5], [x + 5, y], k % 2 ? '#3f7fa0' : '#7fbcd4'); }
    } else if (v === 2) cobble(g, r, '#142030', ['#2a3d50', '#2f4558', '#35506a', '#4a6c86']);
    else slabs(g, r, '#132030', '#293c4e', '#2d4356', '#3d5a70');
    if (v === 1) crack(g, r, '#101a28');
    if (v === 4 || v === 0) for (let k = 0; k < (v ? 9 : 2); k++) g.blob(3 + r() * 14, 4 + r() * 12, 1.2 + r() * 1.8, r() < 0.5 ? '#7d9fb4' : '#5f8298', 0.55); // nieve
    dots(g, r, 10, ['#223446', '#40607a', '#1c2c3c']);
  });
  out.t_helado_muro = tiles(32, (g, v, r) => {
    g.rect(0, 0, 19, 19, '#0a1422');
    for (let y = 0; y < 4; y++) for (let x = y % 2 ? -5 : 0; x < 20; x += 10) { g.rect(x + 1, y * 5 + 1, x + 9, y * 5 + 4, ['#34506a', '#2b435a', '#24384c', '#1c2d3e'][y]); g.line([x + 1, y * 5 + 1], [x + 9, y * 5 + 1], ['#5c84a2', '#44657f', '#365268', '#294053'][y]); }
    for (let x = 0; x < 20; x++) { const l = 2 + (r() < 0.3 ? 3 + r() * 6 : r() * 2); g.line([x, 0], [x, l], l > 4 ? '#7cc0e0' : '#b4dcee'); g.px(x, l, '#e8faff'); } // carámbanos
    if (v === 5) { g.poly([[5, 18], [8, 7], [10, 18]], '#3f7ea8'); g.line([8, 8], [8, 17], '#9ee0f6'); g.poly([[10, 18], [13, 11], [14, 18]], '#5c9cc0'); }
    g.rect(0, 19, 19, 19, '#070f18');
  });
  out.t_helado_techo = tiles(33, (g, v, r) => { g.rect(0, 0, 19, 19, '#0a121e'); dots(g, r, 14, ['#111d2d', '#16263a'], 2); if (v % 3 === 0) g.blob(5 + r() * 10, 5 + r() * 10, 2.4, '#1c3044', 0.6); });

  // ---------- Objetos de la Necrópolis ----------
  const mound = (g, x, y, w, a, b) => { g.blob(x, y, w, a, 0.34); g.blob(x - 1, y - 1, w * 0.7, b, 0.3); };
  out.necropolis_tumba = [0, 1].map((v) => one(30, 32, (g) => {
    mound(g, 18, 28, 10, D.e1, D.e2); if (!v) { g.blob(20, 27.5, 6, D.k, 0.36); g.blob(20, 26.4, 5.6, D.e0, 0.24); }
    g.poly(v ? [[5, 28], [5, 10], [8, 5], [14, 5], [17, 10], [17, 28]] : [[3, 28], [6, 10], [10, 6], [16, 7], [18, 12], [15, 28]], D.s3);
    g.line([v ? 11 : 11, 10], [v ? 11 : 10, 19], D.s1, 1); g.line([8, 13], [14, 13], D.s1); g.line([7, 22], [13, 22], D.s2); g.px(14, 26, D.m3); g.px(5, 27, D.m3); g.px(6, 26, D.m2);
  }));
  out.necropolis_mausoleo = [one(48, 56, (g) => {
    const cx = 24, b = 53;
    g.rect(4, b - 3, 44, b, D.s2); g.line([4, b - 3], [44, b - 3], D.s4);
    g.rect(8, b - 27, 40, b - 4, D.s2); for (let y = b - 24; y < b - 4; y += 4) { g.line([8, y], [40, y], D.s1); for (let x = 10 + ((y >> 2) % 2) * 4; x < 40; x += 8) g.line([x, y], [x, y + 3], D.s1); }
    g.poly([[4, b - 26], [cx, b - 46], [44, b - 26]], D.s3); g.poly([[10, b - 27], [cx, b - 41], [38, b - 27]], D.s2);
    g.poly([[30, b - 38], [40, b - 29], [36, b - 27], [28, b - 34]], D.m1); g.line([31, b - 37], [38, b - 31], D.m2); // musgo del tejado
    g.line([cx, b - 53], [cx, b - 45], D.s5, 2); g.line([cx - 3, b - 50], [cx + 3, b - 50], D.s5, 1);
    g.blob(cx, b - 18, 7, D.k); g.rect(cx - 7, b - 18, cx + 7, b - 4, D.k); g.ring(cx, b - 18, 7.5, 1.4, D.s4);
    for (const u of [-5, -2, 1, 4]) g.line([cx + u, b - 23], [cx + u, b - 4], D.h2); g.line([cx - 6, b - 12], [cx + 6, b - 12], D.h1);
    for (const x of [9, 37]) { g.rect(x - 2, b - 30, x + 3, b - 4, D.s3); g.poly([[x - 3, b - 30], [x + 0.5, b - 38], [x + 4, b - 30]], D.s4); }
    g.blob(12, b - 1, 2.4, D.m2, 0.6); g.blob(38, b - 1, 2, D.m1, 0.6);
  })];
  out.necropolis_farol = many(4, 24, 46, (g, i, ph) => {
    g.rect(6, 42, 13, 44, D.h1); g.rect(8, 8, 10, 42, D.h1); g.line([8, 9], [8, 41], D.h2); g.line([9, 8], [9, 3], D.h2); g.px(9, 2, D.h3);
    g.line([10, 8], [16, 7], D.h1, 2); g.line([16, 7], [17, 11], D.h2);
    const u = Math.sin(ph) > 0 ? 1 : 0; g.blob(17, 17, 5 + u, D.g0); g.rect(14, 11, 20, 12, D.h2); g.rect(14.5, 13, 19.5, 21, D.g1); g.blob(17, 17, 1.8 + u * 0.4, D.g2, 1.4); g.px(17, 17, D.g3); g.px(17, 16 - u, D.g3);
    g.line([14, 13], [14, 21], D.h1); g.line([20, 13], [20, 21], D.h1); g.rect(14, 22, 20, 23, D.h2);
  });
  out.necropolis_huesos = [0, 1].map((v) => one(30, 20, (g) => {
    mound(g, 15, 15, 13, D.e1, D.e2);
    for (const [x, y, dx, dy] of [[4, 13, 7, -3], [20, 14, 7, -4], [9, 17, 9, 1], [16, 12, 8, 4], [6, 10, 5, 6]]) { g.line([x, y], [x + dx, y + dy], D.b2, 1); g.blob(x, y, 1.2, D.b3); g.blob(x + dx, y + dy, 1.2, D.b3); }
    for (let k = 0; k < 4; k++) g.ring(9 + k * 3, 13, 2.4, 0.8, k % 2 ? D.b1 : D.b2, 1.1);
    const x = v ? 19 : 14; g.blob(x, 7, 4, D.b3); g.rect(x - 2, 9, x + 2, 11, D.b2); for (const u of [-1.6, 1.4]) g.rect(x + u - 0.4, 6.6, x + u + 0.6, 7.8, D.k); g.px(x, 9, D.k);
  }));
  out.necropolis_ataud = [one(38, 26, (g) => {
    g.poly([[3, 13], [23, 22], [23, 25], [3, 17]], D.s1); g.poly([[23, 22], [36, 13], [36, 17], [23, 25]], D.s2);
    g.poly([[2, 11], [15, 3], [37, 11], [23, 21]], D.s3); g.poly([[6, 11], [15, 6], [32, 11], [22, 18]], D.s4); g.line([13, 9], [25, 14], D.s2); g.line([20, 9], [16, 13], D.s2);
    g.px(4, 16, D.m3); g.px(5, 16, D.m2); g.px(34, 15, D.m2);
  })];
  out.necropolis_arbol = many(4, 44, 52, (g, i, ph) => {
    const T = D.w0, U = D.w1; g.tube([[20, 50], [21, 38], [19, 28], [22, 18]], 4, 2, U);
    for (const [a, b, c] of [[[20, 34], [10, 26], [5, 14]], [[20, 28], [32, 22], [38, 11]], [[21, 22], [15, 12], [16, 3]], [[22, 20], [28, 11], [27, 4]], [[11, 26], [4, 25], [2, 21]], [[31, 22], [39, 22], [42, 18]]]) g.tube([a, b, c], 1.6, 0.6, U);
    for (const [x, y, dx] of [[8, 19, -4], [36, 15, 4], [15, 9, -4], [28, 8, 5], [24, 14, 3]]) g.line([x, y], [x + dx, y - 4], T);
    for (const u of [-7, -3, 4, 8]) g.line([20 + u * 0.4, 47], [20 + u, 51], U, 2);
    const h = Math.sin(ph) > 0; g.line([19, 45], [21, 38], D.f0, 1); g.line([21, 38], [19, 33], h ? D.f1 : D.f0); g.px(20, 41, h ? D.f2 : D.f1); g.px(19, 44, D.f1);
    for (let k = 0; k < 4; k++) { const v = ((ph / TAU) + k / 4) % 1; g.px(14 + k * 5 + Math.sin(v * 6 + k) * 2, 44 - v * 34, v < 0.5 ? D.f1 : D.f0); }
  });

  // ---------- Objetos del Bosque ----------
  const vine = (g, pts, c = D.w2, w = 1.4) => { g.tube(pts, w, w * 0.6, c); pts.forEach(([x, y], i) => { if (i % 2) g.line([x, y], [x + (i % 4 ? 2 : -2), y - 2], D.w3); }); };
  out.bosque_altar = many(4, 38, 44, (g, i, ph) => {
    g.rect(4, 38, 33, 41, D.s2); g.rect(8, 33, 29, 38, D.s3); g.line([4, 38], [33, 38], D.s4);
    g.poly([[10, 33], [10, 12], [14, 5], [22, 4], [27, 10], [27, 33]], D.s3); g.poly([[13, 32], [13, 13], [16, 8], [21, 7], [24, 12], [24, 32]], D.s2);
    const h = Math.sin(ph) > 0; g.ring(18.5, 16, 4, 1, h ? D.g2 : D.g1); g.line([18.5, 14], [18.5, 28], h ? D.g3 : D.g2); g.line([16, 24], [18.5, 26], D.g1); g.px(18, 16, D.g3);
    vine(g, [[6, 41], [9, 35], [7, 29], [11, 25], [9, 19]], D.w2); vine(g, [[31, 41], [28, 34], [31, 27], [27, 22]], D.w2);
    for (const [x, y] of [[8, 18], [30, 21], [12, 26], [26, 6], [5, 37], [32, 36]]) { g.blob(x, y, 1.4, D.m3); g.px(x, y - 1, D.m4); }
  });
  out.bosque_zarzal = [0, 1].map((v) => one(40, 30, (g) => {
    for (let k = 0; k < 7; k++) { const x = 4 + k * 5, h = 8 + ((k * 7 + v * 5) % 9), d = k % 2 ? 6 : -5, pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6; pts.push([x + d * u * 1.6 + Math.sin(u * 5 + k) * 2, 27 - Math.sin(u * Math.PI * 0.9) * h * 1.7]); } vine(g, pts, k % 3 ? D.w2 : D.w1, 1.5); }
    for (const [x, y] of [[8, 14], [19, 10], [29, 13], [14, 20], [34, 19]]) { g.poly([[x - 1, y], [x + v, y - 4], [x + 1, y]], D.b2); }
    for (let k = 0; k < 8; k++) g.blob(4 + k * 4.6, 27, 1.8, k % 2 ? D.m2 : D.m1, 0.7);
  }));
  out.bosque_tronco = [one(42, 28, (g) => {
    g.tube([[10, 20], [34, 11]], 7, 6, D.w2); for (const u of [-4, -1, 2, 5]) g.line([10, 20 + u], [34, 11 + u * 0.9], u % 2 ? D.w1 : D.w3);
    g.blob(9, 20.5, 6.2, D.w3, 1.05); g.blob(8.6, 20.6, 4.2, D.k, 1.05); g.ring(9, 20.5, 5, 0.8, D.w4, 1.05);
    g.line([30, 8], [35, 2], D.w2, 2);
    for (const [x, y, r] of [[17, 9, 3], [23, 6, 2.2], [27, 18, 2.6], [12, 11, 1.8]]) { g.line([x, y], [x, y + 3], D.b2); g.blob(x, y, r, D.g1, 0.65); g.blob(x - 0.4, y - 0.6, r * 0.5, D.g2, 0.6); g.px(x, y - 1, D.g3); }
    for (const x of [18, 24, 31, 36]) g.blob(x, 24 - (x - 18) * 0.2, 2, D.m2, 0.6);
  })];
  out.bosque_totem = [one(38, 50, (g) => {
    const cx = 19; for (const s of [-1, 1]) { g.tube([[cx + s * 5, 16], [cx + s * 11, 11], [cx + s * 14, 3]], 1.4, 0.8, D.w3); g.line([cx + s * 11, 11], [cx + s * 17, 9], D.w3); g.line([cx + s * 9, 12], [cx + s * 8, 5], D.w3); g.poly([[cx + s * 6, 19], [cx + s * 13, 17], [cx + s * 7, 23]], D.w2); }
    g.poly([[cx - 7, 47], [cx - 7, 18], [cx - 4, 13], [cx + 4, 13], [cx + 7, 18], [cx + 7, 47]], D.w2); g.poly([[cx - 4, 14], [cx + 4, 14], [cx + 3, 28], [cx - 3, 28]], D.w3);
    for (const s of [-1, 1]) { g.line([cx + s * 2, 19], [cx + s * 6, 17], D.w4); g.rect(cx + s * 4 - 1, 20, cx + s * 4 + 1, 21, D.k); g.px(cx + s * 4, 20, D.g2); }
    g.rect(cx - 1, 26, cx + 1, 27, D.k); g.line([cx - 6, 32], [cx + 6, 32], D.w0); g.rect(cx - 4, 36, cx + 4, 40, D.k); for (const u of [-3, 0, 3]) g.px(cx + u, 36, D.b3); g.line([cx - 5, 43], [cx + 5, 43], D.w1);
    for (const x of [cx - 8, cx - 3, cx + 5, cx + 8]) g.blob(x, 47, 2, D.m2, 0.6);
  })];
  out.bosque_capullo = many(4, 28, 40, (g, i, ph) => {
    const cx = 14, y = 24, h = Math.sin(ph);
    for (const s of [-1, 1]) { vine(g, [[cx + s * 11, 38], [cx + s * 10, 28], [cx + s * 6, 16], [cx, 4]], s > 0 ? D.w2 : D.w1, 2.2); vine(g, [[cx + s * 4, 38], [cx + s * 9, 32], [cx + s * 8, 20], [cx + s * 2, 10]], D.m2, 1.4); }
    g.blob(cx, y, 7.4, D.g0, 1.35); g.blob(cx, y, 5.4 + h * 0.4, D.g1, 1.35);
    for (const [x, yy] of [[-2, -4], [2, -1], [-2, 3], [2, 5]]) { g.blob(cx + x, y + yy, 1.7, D.g2, 1.3); g.px(cx + x, y + yy, D.g3); }
    g.line([cx - 7, y + 7], [cx + 6, y + 3], D.w2, 1); g.line([cx + 7, y + 8], [cx - 3, y + 11], D.w2); for (let k = 0; k < 3; k++) { const u = ((ph / TAU) + k / 3) % 1; g.px(cx - 6 + k * 6, y - 8 - u * 12, D.g2); }
  });
  out.bosque_raiz = [one(46, 40, (g) => {
    g.tube([[42, 0], [32, 12], [20, 22]], 7, 5, D.w2);
    for (const [e, w] of [[[4, 37], 3.4], [[14, 38], 3], [[25, 38], 3], [[37, 37], 3], [[2, 27], 2.4]]) g.tube([[24, 18], [lerp(24, e[0], 0.55), 26], e], w, 1, e[0] % 2 ? D.w1 : D.w2);
    g.line([42, 2], [24, 19], D.w4); g.line([38, 1], [22, 17], D.w3); g.line([22, 22], [8, 34], D.w3); for (const [x, y] of [[30, 9], [24, 15], [14, 27], [34, 29]]) g.blob(x, y, 2, D.m2, 0.7);
  })];

  // ---------- Objetos del Abismo Helado ----------
  const crys = (g, x, y, dx, dy, w) => { const l = Math.hypot(dx, dy), nx = (-dy / l) * w, ny = (dx / l) * w; g.poly([[x - nx, y - ny], [x + dx * 0.72 - nx, y + dy * 0.72 - ny], [x + dx, y + dy], [x + dx * 0.72 + nx, y + dy * 0.72 + ny], [x + nx, y + ny]], D.i2); g.poly([[x - nx, y - ny], [x + dx * 0.72 - nx, y + dy * 0.72 - ny], [x + dx, y + dy], [x, y]], D.i3); g.line([x + dx * 0.2, y + dy * 0.2], [x + dx, y + dy], D.i4); };
  out.helado_brasero = many(6, 28, 42, (g, i, ph) => {
    for (const x of [6, 21]) g.line([x, 38], [13.5 + (x - 13.5) * 0.4, 28], D.h1, 2); g.line([13, 39], [13, 30], D.h1, 2);
    for (let k = 0; k < 10; k++) { const u = ((ph / TAU) * 2 + k / 10) % 1, x = 13.5 + Math.sin(k * 2.7) * 5 * (1 - u * 0.6) + Math.sin(ph + k) * 0.8; g.blob(x, 23 - u * 18, (1 - u) * 3.6 + 0.5, u < 0.25 ? D.i4 : u < 0.55 ? D.i3 : D.i2); }
    g.blob(13.5, 22, 3, D.i5, 0.7);
    g.poly([[3, 23], [24, 23], [20, 30], [7, 30]], D.h1); g.line([3, 23], [24, 23], D.h2, 2); for (const x of [7, 11, 16, 20]) g.line([x, 24], [x, 29], D.h0); for (const x of [5, 13, 22]) g.line([x, 25], [x, 28], D.i4);
  });
  out.helado_estatua = [one(44, 54, (g) => {
    const cx = 22; g.rect(cx - 11, 46, cx + 11, 51, D.c2); g.rect(cx - 9, 41, cx + 9, 46, D.c3); g.line([cx - 11, 46], [cx + 11, 46], D.i4);
    for (const s of [-1, 1]) { g.poly([[cx + s * 5, 20], [cx + s * 11, 5], [cx + s * 19, 4], [cx + s * 18, 14], [cx + s * 20, 24], [cx + s * 15, 22], [cx + s * 13, 32], [cx + s * 9, 25], [cx + s * 6, 30]], D.c2); g.line([cx + s * 6, 20], [cx + s * 18, 5], D.c4); g.line([cx + s * 7, 22], [cx + s * 18, 20], D.c3); }
    g.poly([[cx - 7, 20], [cx + 7, 20], [cx + 6, 34], [cx - 6, 34]], D.c3); for (const s of [-1, 1]) { g.line([cx + s * 7, 21], [cx + s * 8, 30], D.c3, 4); g.line([cx + s * 4, 33], [cx + s * 9, 34], D.c3, 5); g.line([cx + s * 8, 34], [cx + s * 7, 41], D.c2, 4); g.line([cx + s * 3, 9], [cx + s * 7, 4], D.c4, 2); }
    g.blob(cx, 14, 5, D.c3, 1.1); for (const s of [-1, 1]) g.px(cx + s * 2, 14, D.i3); g.line([cx - 2, 17], [cx + 2, 17], D.c0);
    for (const [x, l] of [[cx - 17, 5], [cx - 10, 4], [cx + 13, 6], [cx + 18, 4], [cx - 7, 5], [cx + 6, 4]]) g.line([x, 24], [x, 24 + l], D.i4); g.poly([[cx - 7, 20], [cx, 18], [cx + 7, 20], [cx, 22]], D.i4); for (const x of [cx - 9, cx - 3, cx + 5, cx + 10]) g.line([x, 47], [x, 50], D.i3);
  })];
  out.helado_cristales = [0, 1].map((v) => one(38, 38, (g) => {
    g.blob(19, 34, 15, D.i1, 0.24); for (const [x, y, dx, dy, w] of v ? [[22, 34, 3, -24, 3.6], [15, 34, -5, -16, 3], [28, 35, 7, -12, 2.6], [10, 35, -6, -8, 2]] : [[19, 34, 1, -30, 4], [12, 34, -5, -20, 3], [26, 34, 6, -21, 3.2], [8, 35, -6, -10, 2.2], [31, 35, 6, -9, 2.2], [20, 35, -3, -13, 2.4]]) crys(g, x, y, dx, dy, w);
    for (const x of [8, 16, 25, 31]) g.blob(x, 35, 2.4, D.i4, 0.5);
  }));
  out.helado_craneo = [one(46, 34, (g) => {
    g.blob(23, 29, 20, D.i3, 0.22); g.blob(21, 28, 14, D.i4, 0.2);
    g.tube([[26, 13], [34, 9], [40, 1]], 2.6, 0.8, D.b1); g.tube([[31, 17], [40, 15], [44, 8]], 2.4, 0.8, D.b1);
    g.poly([[4, 21], [10, 15], [20, 10], [31, 11], [35, 19], [31, 27], [12, 28], [4, 26]], D.b2); g.blob(27, 17, 7, D.b3, 0.85); g.poly([[5, 21], [11, 16], [20, 13], [18, 20], [8, 23]], D.b3);
    g.blob(22, 18.5, 2.8, D.k); g.px(22, 18.5, D.i3); g.blob(8, 21, 1.3, D.k); for (let x = 6; x < 24; x += 3) g.poly([[x - 1, 25], [x, 29], [x + 1.4, 25]], D.b4); for (const x of [28, 31, 34]) g.line([x, 22], [x, 27], D.i3);
  })];
  out.helado_pilar = [0, 1].map((v) => one(26, 48, (g) => {
    const t = v ? 18 : 6; g.rect(4, 41, 21, 45, D.c3); g.rect(7, t, 18, 41, D.c2); for (let y = t + 6; y < 41; y += 7) { g.line([7, y], [18, y], D.c0); g.line([12 + (y % 2) * 3, y - 6], [12 + (y % 2) * 3, y], D.c1); }
    if (v) g.poly([[7, t], [10, t - 5], [13, t - 1], [16, t - 7], [18, t]], D.c2); else { g.rect(4, 3, 21, 8, D.c3); g.line([4, 3], [21, 3], D.i5); }
    for (const [x, l] of [[5, 5], [8, 9], [11, 4], [15, 11], [18, 6], [20, 4]]) g.line([x, v ? t : 8], [x, (v ? t : 8) + l], D.i4); g.blob(6, 45, 3, D.i4, 0.5); g.blob(19, 45, 4, D.i4, 0.5); g.line([8, 34], [8, 40], D.i3);
  }));

  // ---------- Cofres de cada bioma: cerrado y abierto ----------
  const chest = (fe, deco) => [0, 1].map((op) => one(30, 28, (g) => {
    if (op) { g.rect(4, 5, 25, 11, D.w1); g.line([4, 5], [25, 5], fe, 2); g.rect(4, 12, 25, 24, D.w2); g.rect(6, 11, 23, 14, D.k); for (const x of [8, 12, 16, 20]) g.px(x, 13, D.o2); }
    else { g.rect(4, 13, 25, 24, D.w2); g.blob(14.5, 12.5, 11, D.w3, 0.6); g.rect(4, 12, 25, 13, D.w3); g.line([4, 14], [25, 14], fe); }
    for (const x of [6, 22]) g.rect(x, op ? 12 : 8, x + 1, 24, fe); g.line([4, 24], [25, 24], fe); g.line([4, 19], [25, 19], D.w1);
    if (!op) { g.rect(13, 12, 16, 17, D.o2); g.px(14, 14, D.k); g.px(15, 14, D.k); }
    deco(g, op);
  }));
  out.necropolis_cofre = chest(D.h2, (g, op) => { if (!op) { g.blob(14.5, 14, 3, D.b3); g.rect(13, 16, 16, 18, D.b2); g.px(13.4, 14, D.k); g.px(15.6, 14, D.k); } g.px(5, 25, D.m2); });
  out.bosque_cofre = chest(D.h1, (g) => { vine(g, [[3, 26], [6, 19], [4, 12], [9, 8]], D.w3, 1.5); vine(g, [[27, 26], [23, 21], [26, 14], [21, 9]], D.w3, 1.5); g.blob(4, 25, 2, D.m2, 0.7); g.blob(24, 25, 2.4, D.m3, 0.6); });
  out.helado_cofre = chest(D.h2, (g, op) => { if (!op) for (let k = 0; k < 11; k++) { g.blob(4 + k * 2.1, 8 + k * 1.3, 1, k % 2 ? D.h3 : D.h1); g.blob(25 - k * 2.1, 8 + k * 1.3, 1, k % 2 ? D.h1 : D.h3); } for (const x of [5, 11, 19, 24]) g.line([x, 24], [x, 26], D.i4); g.blob(6, 25, 3, D.i4, 0.5); g.blob(23, 25, 3, D.i4, 0.5); });

  // ---------- Mesa del Atlas (campamento) y mapa enrollado (botín) ----------
  out.mesa_atlas = many(6, 56, 48, (g, i, ph) => {
    for (const x of [8, 44]) { g.rect(x, 30, x + 4, 45, D.w1); g.line([x, 30], [x, 44], D.w3); } g.rect(9, 38, 47, 39, D.w1);
    g.poly([[2, 30], [9, 19], [47, 19], [54, 30]], D.w3); g.rect(2, 30, 54, 33, D.w2); g.line([2, 33], [54, 33], D.w1);
    g.poly([[10, 29], [14, 20], [42, 20], [46, 29]], D.p1); g.poly([[12, 28], [15, 21], [41, 21], [44, 28]], D.p2);
    const n = [[17, 26], [22, 23], [28, 26], [34, 22], [39, 26], [27, 22]]; for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5]]) g.line(n[a], n[b], D.p0); n.forEach(([x, y], k) => g.rect(x - 1, y, x, y, k === i ? D.v3 : D.v1));
    // Grieta en miniatura que flota sobre el mapa.
    const y = 11 + Math.sin(ph) * 1.2; g.blob(28, y, 6, D.v1, 1.2); g.blob(28, y, 4, D.v2, 1.2); g.blob(28, y, 1.8, D.v3, 1.4); g.px(28, y, '#ffffff');
    for (let k = 0; k < 6; k++) { const a = ph + (k / 6) * TAU; g.px(28 + Math.cos(a) * 9, y + Math.sin(a) * 3.4, k % 2 ? D.v3 : D.v2); }
    g.rect(49, 22, 50, 27, D.b3); g.blob(49.5, 20, 1.2, i % 2 ? D.f2 : D.f1, 1.4); g.tube([[4, 27], [10, 24]], 1.6, 1.6, D.p1);
  });
  out.mapa = [one(24, 24, (g) => {
    g.poly([[4, 7], [18, 4], [20, 17], [6, 20]], D.p2); g.tube([[3, 7], [19, 3.6]], 2, 2, D.p1); g.tube([[5, 20], [21, 17]], 2, 2, D.p1);
    const n = [[8, 15], [11, 11], [15, 13], [16, 9]]; g.line(n[0], n[1], D.v2); g.line(n[1], n[2], D.v2); g.line(n[2], n[3], D.v2); for (const [x, y] of n) g.rect(x - 1, y - 1, x, y, D.v1); g.rect(15, 8, 16, 9, '#d02040');
  })];

  // ---------- Pilares: dormido (0), despierto (1 a 4) y apagado (5) ----------
  // c: piedra o madera, de oscura a clara. l: luz, de oscura a clara.
  const pillar = (c, l, top, foot) => Array.from({ length: 6 }, (_, i) => one(40, 62, (g) => {
    const on = i > 0 && i < 5, ph = (i / 4) * TAU, cx = 19.5, rune = on ? l[1 + (i % 2)] : i ? c[0] : l[0];
    g.rect(4, 54, 36, 59, c[1]); g.rect(7, 49, 33, 54, c[2]); g.line([7, 49], [32, 49], c[4]); g.line([4, 54], [35, 54], c[3]);
    g.poly([[10, 49], [12, 21], [27, 21], [29, 49]], c[2]); g.poly([[11, 48], [13, 22], [17, 22], [16, 48]], c[3]); g.poly([[25, 22], [27, 22], [29, 49], [25, 49]], c[1]);
    // Una runa por cada parte de la barra.
    for (const y of [26, 34, 42]) { g.rect(16, y - 1, 24, y + 5, c[0]); g.line([20, y], [20, y + 3], rune); g.line([18, y + 1], [22, y + 1], rune); g.px(18, y + 3, rune); g.px(22, y + 3, rune); }
    g.rect(8, 17, 32, 21, c[3]); g.line([8, 17], [31, 17], c[4]); g.line([8, 20], [31, 20], c[1]);
    top(g, cx, c);
    if (i === 5) { g.poly([[14, 17], [17, 11], [20, 14], [23, 12], [25, 17]], l[0]); g.line([12, 24], [18, 33], c[0]); g.line([18, 33], [15, 41], c[0]); g.line([26, 30], [23, 39], c[0]); }
    else {
      const y = on ? 9 + Math.sin(ph) : 11, r = on ? 6 : 5;
      g.poly([[cx, y - r - 2], [cx + r - 1, y], [cx, y + r], [cx - r + 1, y]], l[on ? 1 : 0]); g.poly([[cx, y - r], [cx + 1, y], [cx, y + r - 2], [cx - 3, y]], l[on ? 2 : 1]);
      if (on) { g.blob(cx, y, 1.6, l[3], 1.4); for (let k = 0; k < 5; k++) { const a = ph + (k / 5) * TAU; g.px(cx + Math.cos(a) * 12, y + 2 + Math.sin(a) * 4, l[2 + (k % 2)]); } }
    }
    foot(g);
  }));
  const S = [D.s0, D.s1, D.s2, D.s3, D.s4], W = [D.w0, D.w1, D.w2, D.w3, D.w4], C = [D.c0, D.c1, D.c2, D.c3, D.c4];
  const horns = (col, up) => (g, cx) => { for (const s of [-1, 1]) g.tube([[cx + s * 11, 18], [cx + s * 15, 13], [cx + s * 13, up]], 2, 0.8, col); };
  out.necropolis_monolito = pillar(S, ['#12402a', '#28b070', '#70f0a8', '#e0fff0'], horns(D.b2, 5), (g) => { for (const x of [7, 32]) { g.blob(x, 55, 3, D.b3); g.blob(x, 57.5, 1.8, D.b2); g.px(x - 1, 55, D.k); g.px(x + 1, 55, D.k); } });
  out.bosque_monolito = pillar(W, ['#1c4416', '#4ab030', '#90f060', '#f0ffd0'], horns(D.w3, 4), (g) => { vine(g, [[6, 58], [12, 47], [11, 36], [16, 28]], D.m2, 1.6); vine(g, [[34, 58], [27, 48], [30, 38]], D.m3, 1.4); for (const x of [6, 14, 26, 34]) g.blob(x, 57, 2.6, D.m2, 0.6); });
  out.helado_monolito = pillar(C, ['#1c4668', '#3a98d8', '#8adcff', '#ffffff'], horns(D.i3, 5), (g) => { for (const [x, l] of [[9, 6], [13, 4], [24, 5], [30, 7]]) g.line([x, 21], [x, 21 + l], D.i4); for (const x of [6, 13, 27, 34]) g.blob(x, 58, 3.4, D.i4, 0.45); });

  // ---------- Tablas de modificador ----------
  const tablet = (col, light, mark) => [one(26, 28, (g) => {
    g.poly([[4, 8], [8, 3], [18, 3], [22, 8], [22, 25], [4, 25]], D.s1); g.poly([[5, 8], [9, 4], [17, 4], [20, 8], [20, 23], [5, 23]], D.s3); g.poly([[7, 9], [10, 6], [16, 6], [18, 9], [18, 21], [7, 21]], D.s1);
    g.line([5, 8], [9, 4], D.s5); g.line([9, 4], [17, 4], D.s5); g.line([5, 9], [5, 22], D.s4); for (const [x, y] of [[6, 22], [19, 22], [13, 4]]) g.px(x, y, light);
    mark(g, col, light);
  })];
  out.tabla_horda = tablet('#c8803a', '#ffd090', (g, c, l) => { for (const [x, y] of [[12.5, 10], [9.5, 16], [15.5, 16]]) { g.blob(x, y, 2.4, c); g.rect(x - 1, y + 2, x + 2, y + 4, c); g.px(x - 1, y, D.k); g.px(x + 1, y, D.k); g.px(x, y - 2, l); } });
  out.tabla_coloso = tablet('#30b8a0', '#a0ffe8', (g, c, l) => { for (const s of [-1, 1]) g.line([12.5 + s * 3, 12], [12.5 + s * 5, 8], c, 2); g.poly([[8, 11], [17, 11], [16, 17], [14, 20], [11, 20], [9, 17]], c); g.rect(10, 13, 12, 15, l); g.rect(14, 13, 16, 15, l); });
  out.tabla_sangre = tablet('#d02838', '#ffa0a0', (g, c, l) => { g.poly([[12.5, 7], [16, 14], [9, 14]], c); g.blob(12.5, 15.5, 4, c); g.line([10, 15], [11, 17], l); });
  out.tabla_marcados = tablet('#4a78f0', '#c0d8ff', (g, c, l) => { g.poly([[7, 13.5], [12.5, 9], [18, 13.5], [12.5, 18]], c); g.blob(12.5, 13.5, 2.4, l); g.rect(12, 12, 14, 16, D.k); g.line([12.5, 7], [12.5, 8], l); g.line([12.5, 19], [12.5, 20], l); });
  out.tabla_ritual = tablet('#a050f0', '#e8c0ff', (g, c, l) => { g.ring(12.5, 13.5, 5.2, 1, c); g.poly([[12.5, 9], [15, 13.5], [12.5, 18], [10, 13.5]], l); });
  return out;
}
