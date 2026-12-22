// Objetos de la Horda sin fin pintados con Codixel: gemas en bruto, orbes de experiencia, cofre, imán y los iconos de sus armas.
// La guadaña se usa además como proyectil: el juego la hace girar sobre su centro.
import { brush, TAU } from './comun.mjs';

const C = {
  w1: '#2e1c10', w2: '#5a3418', w3: '#8a5426', w4: '#b87a3c',
  o1: '#8a5a10', o2: '#e0a030', o3: '#ffe080',
  m1: '#3a3a46', m2: '#7a7a8c', m3: '#c0c4d8', m4: '#ffffff',
  r1: '#6a0a1a', r2: '#c81a34', r3: '#ff6a70',
  b1: '#1a3a8a', b2: '#3a7ae0', b3: '#90d0ff', g1: '#0a5a3a', g2: '#20b070', g3: '#90ffc0',
  v1: '#3a1470', v2: '#7a3ad8', v3: '#c890ff', y1: '#b07a10', y2: '#ffd040', y3: '#fff6c0',
  f1: '#a02a08', f2: '#ff7a20', f3: '#ffd060',
};

export function horda(P, hex) {
  const one = (w, h, fn) => { const g = brush(P, hex, w, h); fn(g); return g.b; };
  const icon = (fn) => [one(20, 20, fn)];
  const out = {};

  // Orbe de experiencia: esfera de luz, de menos a más valor (verde, turquesa, violeta y dorado).
  out.orbe = [['#0a5a3a', '#30c080', '#b0ffd0'], ['#0a4a6a', '#30b0d8', '#b8f4ff'], [C.v1, '#8a4ae8', '#e0c0ff'], [C.y1, C.y2, C.y3]].map(([d, m, l], i) => one(9, 11, (g) => {
    const r = i > 1 ? 3.6 : 3;
    g.blob(4.5, 5.5, r, d); g.blob(4.2, 5.2, r - 0.8, m); g.blob(3.6, 4.4, 1.1, l); g.px(3, 4, C.m4);
  }));

  // Gema en bruto, la moneda de la Horda.
  out.gema = [[C.b1, C.b2, C.b3]].map(([d, m, l]) => one(9, 11, (g) => {
    g.poly([[4, 1], [7, 5], [4, 9], [1, 5]], m);
    g.poly([[4, 5], [7, 5], [4, 9]], d);
    g.line([4, 1], [2, 4], l); g.px(3, 4, l); g.px(4, 3, C.m4);
  }));

  // Cofre: cerrado, con herrajes dorados.
  out.cofre = [one(22, 18, (g) => {
    g.rect(2, 8, 19, 16, C.w2); g.rect(2, 8, 19, 9, C.w1);
    g.blob(10.5, 7, 9, C.w3, 0.55); g.rect(2, 7, 19, 8, C.w3); g.line([4, 4], [16, 4], C.w4);
    for (const x of [4, 16]) g.rect(x, 3, x + 1, 16, C.o2);
    g.line([2, 9], [19, 9], C.o1); g.line([2, 16], [19, 16], C.o1);
    g.rect(9, 7, 12, 11, C.o2); g.px(9, 7, C.o3); g.px(10, 9, C.w1); g.px(11, 9, C.w1);
  })];

  out.iman = [one(16, 16, (g) => {
    g.ring(8, 7, 4.5, 3.4, C.r2); g.rect(0, 8, 15, 15, 0);
    for (const x of [2, 10]) { g.rect(x, 7, x + 3, 11, C.r2); g.rect(x, 11, x + 3, 13, C.m3); g.line([x, 6], [x, 10], C.r3); }
  })];

  out.runas = icon((g) => {
    g.ring(10, 10, 7, 1, C.b1);
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.5, x = 10 + Math.cos(a) * 7, y = 10 + Math.sin(a) * 7; g.blob(x, y, 2.6, C.b2); g.blob(x - 0.5, y - 0.5, 1.2, C.m4); }
    g.blob(10, 10, 1.6, C.b3);
  });
  out.aura = icon((g) => {
    g.blob(10, 10, 8.5, C.v1); g.ring(10, 10, 8, 1.2, C.v2); g.ring(10, 10, 4.8, 1, C.v3);
    g.blob(10, 10, 2, C.m4);
  });
  out.rayo = icon((g) => {
    g.poly([[12, 1], [4, 11], [9, 11], [6, 19], [16, 8], [11, 8], [15, 1]], C.y2);
    g.line([12, 2], [6, 10], C.y3); g.line([11, 12], [7, 17], C.y1);
  });
  out.esquirlas = icon((g) => {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.26, c = Math.cos(a), s = Math.sin(a), n = [-s, c];
      g.poly([[10 + c * 9, 10 + s * 9], [10 + c * 4 + n[0] * 2, 10 + s * 4 + n[1] * 2], [10 + c * 2, 10 + s * 2], [10 + c * 4 - n[0] * 2, 10 + s * 4 - n[1] * 2]], k % 2 ? C.b2 : C.b3);
      g.line([10 + c * 3, 10 + s * 3], [10 + c * 7, 10 + s * 7], C.m4);
    }
  });
  out.brasas = icon((g) => {
    g.blob(10, 15, 8, C.f1, 0.45); g.blob(10, 15, 5.5, C.f2, 0.4);
    for (const [x, h] of [[5, 7], [10, 13], [15, 8]]) { g.poly([[x - 2.5, 15], [x, 16 - h], [x + 2.5, 15]], C.f2); g.poly([[x - 1.2, 15], [x, 19 - h], [x + 1.2, 15]], C.f3); }
  });
  out.guadana = icon((g) => {
    g.line([5, 18], [13, 3], C.w3, 2); g.line([5, 17], [12, 4], C.w4);
    g.poly([[13, 2], [7, 2], [2, 5], [0, 10], [4, 7], [8, 5.5], [13, 6]], C.m2);
    g.line([13, 2], [7, 2], C.m4); g.line([7, 2], [2, 5], C.m4); g.line([2, 5], [0, 10], C.m3);
  });
  out.almas = icon((g) => {
    g.poly([[4, 8], [1, 2], [7, 5], [10, 0], [13, 5], [19, 2], [16, 8]], C.g1); g.poly([[6, 7], [6, 4], [10, 3], [14, 4], [14, 7]], C.g2);
    g.blob(10, 10, 6, C.g3); g.rect(7, 13, 13, 17, C.g3);
    g.blob(7.5, 10, 1.7, C.g1); g.blob(12.5, 10, 1.7, C.g1); g.px(10, 13, C.g1);
    for (const x of [8, 10, 12]) g.line([x, 15], [x, 17], C.g2);
  });
  return out;
}
