// Bosque de Espinas y Ánimas (Atlas) pintado con Codixel desde su hoja de referencia:
// Reptador de Zarzas, Feral Enraizado, Ánima Corrupta y Sylvanor, el Coloso de Espinas (jefe).
// Corteza parda, musgo y luz verde de ánima. Miran a la derecha.
import { brush, shader, cyc, lerp, stepLeg, ik, TAU } from './comun.mjs';

const B = {
  c0: '#170e0a', c1: '#2e1d13', c2: '#4a3020', c3: '#6b4830', c4: '#8e6646', c5: '#b48c62',
  m0: '#141e0c', m1: '#2a3e14', m2: '#46661e', m3: '#6c942c', m4: '#a0c84a',
  h0: '#4e4430', h1: '#867650', h2: '#bcae80', h3: '#e6dab0',
  g0: '#0c4a2a', g1: '#1ea04c', g2: '#58f078', g3: '#e0ffdc', k: '#080a06', te: '#e8dcb4',
};
const R = { bark: ['c0', 'c1', 'c2', 'c3', 'c4', 'c5'], moss: ['m0', 'm1', 'm2', 'm3', 'm4'], horn: ['h0', 'h1', 'h2', 'h3'] };
export const RAMPAS_BOSQUE = { corteza: [R.bark.map((k) => B[k])] };
const rampsOf = (P, hex) => shader(P, hex, Object.values(R).map((r) => r.map((c) => B[c])));
// Asta ramificada: s es el lado (1 derecha, -1 izquierda) y k el tamaño.
function antler(g, x, y, s, k, c, hi) {
  const p = [[x, y], [x + s * 3 * k, y - 3 * k], [x + s * 4 * k, y - 8 * k], [x + s * 2.6 * k, y - 12 * k]];
  g.tube(p, 1.1 * k, 0.5, c);
  g.line(p[1], [p[1][0] + s * 4 * k, p[1][1] - 3 * k], c, k > 1 ? 2 : 1); g.line(p[2], [p[2][0] + s * 4 * k, p[2][1] - 3 * k], c, k > 1 ? 2 : 1);
  g.line(p[2], [p[2][0] - s * 2.5 * k, p[2][1] - 2 * k], c);
  for (const [a, b] of [p[3], [p[1][0] + s * 4 * k, p[1][1] - 3 * k], [p[2][0] + s * 4 * k, p[2][1] - 3 * k]]) g.px(a, b, hi);
}

// ---------- Reptador de Zarzas: cuadrúpedo de raíces cubierto de espinas ----------
export function reptador(P, hex) {
  const W = 48, H = 32, G = H - 2, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), st = o.stretch || 0, bob = o.bob || 0, p = o.ph || 0;
    const hip = [13 - st, G - 10 + bob], sh = [28 + st, G - 11 + bob], hd = [36 + st * 2, G - 11 + bob + (o.duck || 0)];
    // Cola de zarza.
    g.tube([hip, [6 - st, hip[1] - 1], [3, hip[1] - 5 + (o.tail || 0)], [6, hip[1] - 9 + (o.tail || 0)]], 2.6, 0.8, B.c2);
    g.px(2, hip[1] - 6 + (o.tail || 0), B.m3); g.px(7, hip[1] - 10 + (o.tail || 0), B.m4);
    const leg = (b, ph, c, near, fr) => {
      const f = o.pose ? [b[0] + o.pose[fr] + (near ? -1 : 3), G] : [b[0] + 1 + Math.sin(ph) * 4, G - Math.max(0, Math.cos(ph)) * 2.5];
      const [k] = ik(b, f, 6, 6, fr ? 1 : -1);
      g.line(b, k, c, 4); g.line(k, f, c, 3); g.blob(k[0], k[1], 1.6, c);
      for (const u of [-1, 1.4, 3.6]) g.line([f[0], f[1] - 1], [f[0] + u, f[1]], near ? B.c4 : B.c2);
    };
    leg([hip[0] + 2, hip[1] + 2], p + Math.PI, B.c1, 0, 0); leg([sh[0] + 1, sh[1] + 2], p, B.c1, 0, 1);
    // Cuerpo: raíces trenzadas.
    g.tube([hip, [(hip[0] + sh[0]) / 2, hip[1] - 3], sh], 6, 7, B.c3, 0.95);
    for (let k = 0; k < 5; k++) { const x = hip[0] - 3 + k * 4.5; g.line([x, hip[1] + 4], [x + 4, hip[1] - 1], B.c1); g.line([x + 1, hip[1] + 3], [x + 5, hip[1] - 2], B.c4); }
    // Enredaderas y espinas en el lomo.
    for (let k = 0; k < 9; k++) {
      const u = k / 8, x = lerp(hip[0] - 4, sh[0] + 3, u), y = hip[1] - 5 - Math.sin(u * Math.PI) * 4.5;
      g.blob(x, y + 1, 1.7, k % 2 ? B.m2 : B.m1);
      g.poly([[x - 1, y], [x - 2 + (k % 3), y - 5 - (k % 2) * 2], [x + 1.2, y]], k % 3 ? B.c4 : B.m3);
    }
    g.line([hip[0] - 2, hip[1] - 1], [sh[0], sh[1] - 4], B.m3); g.line([hip[0] + 4, hip[1] - 5], [sh[0] + 3, sh[1] + 2], B.m2);
    leg([hip[0], hip[1] + 2], p, B.c3, 1, 0); leg([sh[0] - 1, sh[1] + 3], p + Math.PI, B.c3, 1, 1);
    // Cabeza de madera con fauces y ojos verdes.
    const [hx, hy] = hd, op = o.open || 0;
    g.blob(hx - 1, hy - 1, 5.4, B.c3, 0.9);
    g.poly([[hx, hy - 4], [hx + 7, hy - 1], [hx + 7, hy + 1], [hx, hy + 1]], B.c3);
    g.poly([[hx, hy + 1], [hx + 7, hy + 1], [hx + 5.5, hy + 3 + op * 2.4], [hx, hy + 3 + op * 2]], B.k);
    g.poly([[hx - 2, hy + 3 + op * 2], [hx + 5.5, hy + 3 + op * 2.4], [hx + 4, hy + 5 + op * 2.4], [hx - 2, hy + 5 + op]], B.c2);
    for (const u of [1.5, 3.5, 5.5]) { g.px(hx + u, hy + 1.6, B.te); g.px(hx + u - 0.5, hy + 2.6 + op * 2.2, B.te); }
    g.px(hx + 2, hy - 1, B.g2); g.px(hx + 3, hy - 1, B.g3); g.px(hx + 2, hy - 2, B.g1); g.px(hx - 1, hy - 1, B.g1);
    for (const [x, y] of [[-4, -8], [-1, -9], [2, -7]]) g.poly([[hx + x, hy - 3.5], [hx + x - 1.5, hy + y], [hx + x + 2, hy - 3.5]], B.m2);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ pose: [0, 2], bob: s > 0.4 ? 1 : 0, tail: s * 1.5, open: s > 0 ? 0.5 : 0 })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, bob: Math.abs(s) * 0.8, tail: c * 1.5, open: 0.4 })),
    attack: [
      draw({ pose: [0, 0], bob: 2, tail: -2, open: 0.5, stretch: -1 }), draw({ pose: [0, -1], bob: 3, tail: -3, open: 1.4, stretch: -1.5 }),
      draw({ pose: [-4, 5], stretch: 2, open: 1.8, duck: 1, tail: 2 }), draw({ pose: [-3, 4], stretch: 1.2, open: 0.4, duck: 1 }),
    ],
  };
}

// ---------- Feral Enraizado: hombre bestia con astas y garras ----------
export function feral(P, hex) {
  const W = 52, H = 56, G = H - 2, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean ?? 0.3, p = o.ph || 0;
    const hip = [21, G - 14 + bob], neck = [23 + lean * 9, G - 28 + bob + Math.abs(lean) * 3], hd = [neck[0] + 5, neck[1] - 3 + (o.nod || 0)];
    // Cola de raíz.
    g.tube([[hip[0] - 2, hip[1]], [hip[0] - 8, hip[1] + 3], [hip[0] - 13, hip[1] - 1 + (o.tail || 0)], [hip[0] - 15, hip[1] - 7 + (o.tail || 0)]], 2.4, 0.8, B.c2);
    const arm = (sh, hand, c, near) => {
      const [e] = ik(sh, hand, 8, 8.5, near ? 1 : 1);
      g.line(sh, e, c, 4); g.line(e, hand, c, 4); g.blob(e[0], e[1], 2.2, c);
      g.poly([[e[0] - 2, e[1]], [e[0] - 5, e[1] - 3], [e[0] + 1, e[1] - 2]], B.m2); // hojas del codo
      g.blob(hand[0], hand[1], 2.6, c);
      const cl = o.claw ?? 1.3;
      for (const u of [-0.5, 0, 0.5]) g.line(hand, [hand[0] + Math.cos(cl + u) * 5.5, hand[1] + Math.sin(cl + u) * 5.5], near ? B.te : B.h1);
    };
    const shF = [neck[0] + 4, neck[1] + 4], shN = [neck[0] - 4, neck[1] + 4];
    arm(shF, o.handF || [neck[0] + 13, hip[1] - 1], B.c2, 0);
    // Patas de bestia (corvejón hacia atrás).
    for (const [ph, c, dx] of [[p + Math.PI, B.c1, 3], [p, B.c3, -3]]) {
      const L = stepLeg([hip[0] + dx, hip[1]], G, ph, { stride: o.walk ? 5 : 0, lift: o.walk ? 3 : 0, l1: 7, l2: 8, bend: -1, dx: o.walk ? 1 : dx * 0.6 });
      g.line(L.hip, L.knee, c, 5); g.line(L.knee, L.foot, c, 3);
      g.line([L.foot[0] - 1, L.foot[1] - 1], [L.foot[0] + 4, L.foot[1]], c, 2); g.px(L.foot[0] + 5, L.foot[1], B.te); g.px(L.foot[0] + 3, L.foot[1], B.te);
    }
    // Torso ancho con pecho de musgo brillante.
    g.poly([[neck[0] - 7, neck[1] + 1], [neck[0] + 6, neck[1] + 1], [neck[0] + 7, neck[1] + 8], [hip[0] + 5, hip[1] + 1], [hip[0] - 5, hip[1] + 1], [neck[0] - 7, neck[1] + 8]], B.c3);
    for (let k = 0; k < 4; k++) g.line([neck[0] - 5 + k * 3, neck[1] + 5], [hip[0] - 3 + k * 2, hip[1] - 1], k % 2 ? B.c2 : B.c4);
    g.poly([[neck[0] - 7, neck[1]], [neck[0] + 7, neck[1]], [neck[0] + 3, neck[1] + 6], [neck[0] + 1, neck[1] + 10], [neck[0] - 2, neck[1] + 5]], B.m1);
    g.line([neck[0] - 5, neck[1] + 2], [neck[0] + 1, neck[1] + 8], B.m3); g.line([neck[0] + 5, neck[1] + 2], [neck[0] + 1, neck[1] + 7], B.g1); g.px(neck[0] + 1, neck[1] + 8, B.g2);
    g.poly([[hip[0] - 5, hip[1] - 1], [hip[0] + 5, hip[1] - 1], [hip[0] + 3, hip[1] + 6], [hip[0], hip[1] + 4], [hip[0] - 3, hip[1] + 7]], B.m1);
    arm(shN, o.handN || [neck[0] - 5, hip[1] + 4], B.c4, 1);
    g.blob(shN[0], shN[1], 3.6, B.c3); g.poly([[shN[0] - 3, shN[1] - 1], [shN[0] - 4, shN[1] - 6], [shN[0] + 1, shN[1] - 3]], B.m2);
    // Cabeza de lobo con astas.
    const [hx, hy] = hd, op = o.open || 0;
    antler(g, hx + 1, hy - 4, 1, 0.85, B.h0, B.h2); antler(g, hx - 3, hy - 4, -1, 0.95, B.h1, B.h3);
    g.poly([[hx - 7, hy + 5], [hx - 5, hy - 3], [hx - 1, hy + 4]], B.c2); // melena
    g.blob(hx - 1, hy, 4.8, B.c3);
    g.poly([[hx, hy - 2.5], [hx + 7, hy - 0.5], [hx + 7.5, hy + 1.5], [hx, hy + 2]], B.c4);
    g.poly([[hx + 0.5, hy + 2], [hx + 7, hy + 1.6], [hx + 5.5, hy + 3 + op * 2.5], [hx + 0.5, hy + 3.5 + op]], B.k);
    g.line([hx, hy + 4 + op], [hx + 5.5, hy + 3.8 + op * 2.5], B.c3, 2);
    for (const u of [2, 4, 6]) g.px(hx + u, hy + 2.2, B.te);
    g.px(hx + 7, hy - 0.5, B.k); g.px(hx + 1.6, hy - 1.4, B.g2); g.px(hx + 2.6, hy - 1.2, B.g3);
    g.poly([[hx - 4, hy - 2], [hx - 8, hy - 5], [hx - 3, hy - 5]], B.c3);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ bob: s > 0.4 ? 1 : 0, tail: s * 1.4, open: s > 0 ? 0.4 : 0 })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.55, tail: c * 2, open: 0.4, handN: [23 + s * 5, G - 13], handF: [35 - s * 5, G - 16] })),
    attack: [
      draw({ lean: 0.1, open: 1, handN: [12, G - 36], handF: [22, G - 42], claw: -1.6 }), draw({ lean: -0.1, open: 1.6, handN: [10, G - 40], handF: [20, G - 45], claw: -1.5, tail: -2 }),
      draw({ lean: 0.9, bob: 3, open: 1.6, handN: [37, G - 7], handF: [42, G - 10], claw: 0.9, tail: 3 }), draw({ lean: 0.7, bob: 2, open: 0.8, handN: [33, G - 6], handF: [40, G - 8], claw: 1.2 }),
    ],
  };
}

// ---------- Ánima Corrupta: máscara de madera flotante con llamas verdes ----------
export function anima(P, hex) {
  const W = 42, H = 48, G = H - 6, cx = 21, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), y = G - 17 + (o.up || 0), ph = o.ph || 0, op = o.open || 0, x = cx + (o.fwd || 0);
    // Llama de la coronilla.
    for (let k = 0; k < 8; k++) { const u = ((ph / TAU) + k / 8) % 1, r = (1 - u) * (3.4 + (o.fire || 0)) + 0.5; g.blob(x + Math.sin(k * 2.4 + ph) * 2.4, y - 9 - u * (11 + (o.fire || 0) * 2), r, u < 0.35 ? B.g2 : u < 0.7 ? B.g1 : B.g0); }
    g.blob(x, y - 10, 2, B.g3);
    // Ramas a los lados.
    for (const s of [-1, 1]) {
      antler(g, x + s * 6, y - 5, s, 1, s > 0 ? B.c2 : B.c3, B.m3);
      g.px(x + s * 13, y - 12, B.m4); g.px(x + s * 12, y - 17, B.m3);
      // Fuegos fatuos que orbitan.
      const a = ph + (s > 0 ? 0 : Math.PI), fx = x + Math.cos(a) * 16, fy = y + 6 + Math.sin(a) * 3;
      g.blob(fx, fy, 2, B.g1); g.blob(fx, fy + 0.4, 1, B.g3); g.px(fx - 0.5, fy - 3, B.g1);
    }
    // Máscara: tabla alargada con vetas, cejas y boca abierta.
    g.poly([[x - 8, y - 8], [x - 3, y - 10], [x + 4, y - 10], [x + 8, y - 7], [x + 8, y + 3], [x + 4, y + 11], [x, y + 14], [x - 4, y + 10], [x - 8, y + 3]], B.c3);
    for (const [a, b] of [[-6, 1], [-3, 10], [3, 10], [6, 2]]) g.line([x + a, y - 8], [x + a * 0.8, y + b - 1], a % 2 ? B.c2 : B.c4);
    g.poly([[x - 7, y - 5], [x - 1, y - 2], [x - 1, y - 4], [x - 6, y - 7]], B.c4); g.poly([[x + 7, y - 5], [x + 1, y - 2], [x + 1, y - 4], [x + 6, y - 7]], B.c4);
    for (const s of [-1, 1]) { g.blob(x + s * 4, y - 0.5, 2.7, B.k, 0.9); g.blob(x + s * 4, y - 0.4, 1.7, B.g2); g.px(x + s * 4, y - 0.5, B.g3); }
    g.poly([[x - 1, y + 1], [x + 1, y + 1], [x + 1.6, y + 4], [x - 1.6, y + 4]], B.c5);
    g.blob(x, y + 7.4, 2.8 + op, B.k, 1.05); if (op) { g.blob(x, y + 7.4, 1.4 + op, B.g1); g.blob(x, y + 7.4, op, B.g3); }
    // Raíces que cuelgan.
    for (const [a, l] of [[-5, 5], [-2, 7], [2, 8], [5, 4]]) g.line([x + a * 0.8, y + 9], [x + a + Math.sin(ph + a) * 1.2, y + 11 + l], a % 2 ? B.c2 : B.c3);
    g.blob(x + 5, y + 6, 1.6, B.m2); g.blob(x - 7, y + 2, 1.5, B.m2);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s, c, i, ph) => draw({ ph, up: s })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, up: s * 1.4, fwd: 1 })),
    attack: [draw({ ph: 0, up: 1, open: 0.8, fire: 1, fwd: -2 }), draw({ ph: 1, up: 1, open: 1.8, fire: 2, fwd: -3 }), draw({ ph: 2, up: -1, open: 2.4, fire: 2, fwd: 2 }), draw({ ph: 3, open: 1.2, fire: 1, fwd: 1 })],
  };
}

// ---------- Sylvanor, el Coloso de Espinas (jefe) ----------
export function sylvanor(P, hex) {
  const W = 100, H = 98, G = H - 3, cx = 50, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, br = o.breath || 0, lean = o.lean || 0, ph = o.ph || 0;
    const hip = [cx, G - 24 + bob], ch = [cx + lean * 6, G - 42 + bob + br];
    const twig = (x, y, s, l) => { g.line([x, y], [x + s * l * 0.5, y - l], B.c2); g.line([x + s * l * 0.25, y - l * 0.5], [x + s * l * 0.7, y - l * 0.6], B.c3); g.px(x + s * l * 0.5, y - l, B.m3); };
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) twig(ch[0] + s * (8 + k * 3), ch[1] - 7 + k, s, 9 - k); // ramas de la espalda
    // Piernas de raíces.
    for (const s of [1, -1]) {
      const lift = (o.step || [0, 0])[s < 0 ? 0 : 1], f = [cx + s * 13, G - 1 - lift * 4], k = [cx + s * 13, G - 14 - lift * 2];
      g.tube([[hip[0] + s * 6, hip[1]], k, f], 6, 4.6, s > 0 ? B.c2 : B.c3);
      for (const u of [-8, -4, 0, 4, 8]) g.line([f[0] + u * 0.4, f[1] - 3], [f[0] + u, f[1] + 1], u % 8 ? B.c3 : B.c4, 2);
      g.line([hip[0] + s * 7, hip[1]], [f[0] - 1, f[1] - 4], B.c4); g.line([hip[0] + s * 3, hip[1] + 2], [f[0] - 3, f[1] - 5], B.c1);
      g.blob(k[0] - 1, k[1] - 1, 2.4, B.m2);
    }
    const arm = (s, hand, near) => {
      const sh = [ch[0] + s * 17, ch[1] - 3], [el] = ik(sh, hand, 17, 17, s > 0 ? -1 : 1), c = near ? B.c3 : B.c2;
      g.tube([sh, el, hand], 6, 4.4, c);
      g.line([sh[0] - 2, sh[1]], [el[0] - 2, el[1]], B.c4); g.line([el[0] + 1, el[1]], [hand[0] + 1, hand[1]], B.c1); g.line([el[0] - 2, el[1]], [hand[0] - 2, hand[1]], B.c4);
      for (const u of [0.2, 0.5, 0.8]) { const x = lerp(el[0], hand[0], u), y = lerp(el[1], hand[1], u); g.poly([[x + s * 3, y - 1], [x + s * 8, y - 4], [x + s * 3, y + 2]], B.c4); }
      g.blob(el[0], el[1], 3, B.m2); g.blob(hand[0], hand[1], 5, c);
      const a0 = o.up && near === !!o.near ? -1.6 : 1.5;
      for (const u of [-0.8, -0.3, 0.2, 0.7]) { const e = [hand[0] + Math.cos(a0 + u) * 10, hand[1] + Math.sin(a0 + u) * 9]; g.line(hand, e, c, 2); g.px(e[0], e[1], B.te); }
      g.blob(sh[0], sh[1] - 1, 7.5, B.c3, 0.9); g.blob(sh[0] - 1, sh[1] - 4, 5.6, B.m2, 0.6); g.blob(sh[0] - 2, sh[1] - 5.5, 3, B.m3, 0.5);
      for (const u of [-5, 0, 5]) g.poly([[sh[0] + u - 1.4, sh[1] - 6], [sh[0] + u + s * 2, sh[1] - 13], [sh[0] + u + 1.6, sh[1] - 6]], B.c4);
    };
    arm(-1, o.handL || [cx - 32, G - 18], false);
    // Tronco trenzado con núcleo verde.
    g.poly([[ch[0] - 17, ch[1] - 8], [ch[0] + 17, ch[1] - 8], [ch[0] + 15, ch[1] + 5], [hip[0] + 9, hip[1] + 3], [hip[0] - 9, hip[1] + 3], [ch[0] - 15, ch[1] + 5]], B.c3);
    for (let k = -4; k <= 4; k++) g.line([ch[0] + k * 3.8, ch[1] - 6], [hip[0] + k * 1.9, hip[1] + 2], k % 2 ? B.c2 : k % 4 ? B.c4 : B.c1, k % 2 ? 2 : 1);
    const gl = o.glow || 0;
    g.blob(ch[0], ch[1] + 6, 7.5 + gl, B.g0); g.blob(ch[0], ch[1] + 6, 5 + gl, B.g1); g.blob(ch[0], ch[1] + 6, 2.8 + gl, B.g2); g.blob(ch[0], ch[1] + 6, 1.3 + gl * 0.6, B.g3);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.3; g.line([ch[0] + Math.cos(a) * 9.5, ch[1] + 6 + Math.sin(a) * 9], [ch[0] + Math.cos(a + 0.5) * 4.6, ch[1] + 6 + Math.sin(a + 0.5) * 4.6], B.c4); }
    for (let k = 0; k < 4; k++) { const u = ((ph / TAU) + k / 4) % 1; g.px(ch[0] - 8 + k * 5, ch[1] + 4 - u * 14, u < 0.6 ? B.g2 : B.g1); }
    // Faldón de musgo.
    g.poly([[hip[0] - 10, hip[1]], [hip[0] + 10, hip[1]], [hip[0] + 7, hip[1] + 8], [hip[0] + 4, hip[1] + 5], [hip[0], hip[1] + 13], [hip[0] - 4, hip[1] + 6], [hip[0] - 7, hip[1] + 10]], B.m1);
    for (const u of [-6, -2, 2, 6]) g.line([hip[0] + u, hip[1] + 1], [hip[0] + u * 0.8, hip[1] + 6], B.m3);
    arm(1, o.handR || [cx + 32, G - 18], true);
    // Cabeza: cráneo de ciervo con grandes astas.
    const hx = ch[0], hy = ch[1] - 12 + (o.nod || 0), op = o.open || 0;
    for (const s of [-1, 1]) {
      const p = [[hx + s * 4, hy - 6], [hx + s * 11, hy - 11], [hx + s * 17, hy - 18], [hx + s * 15, hy - 27]];
      g.tube(p, 2, 0.8, B.h1);
      g.line(p[1], [hx + s * 9, hy - 20], B.h1, 2); g.line(p[2], [hx + s * 24, hy - 22], B.h1, 2); g.line(p[1], [hx + s * 18, hy - 11], B.h1); g.line([hx + s * 16.5, hy - 22], [hx + s * 21, hy - 28], B.h1);
      for (const q of [p[3], [hx + s * 9, hy - 20], [hx + s * 24, hy - 22], [hx + s * 21, hy - 28]]) g.px(q[0], q[1], B.h3);
      g.poly([[hx + s * 5, hy - 3], [hx + s * 12, hy - 5], [hx + s * 6, hy + 1]], B.c3); // orejas
    }
    g.blob(hx, hy, 8.4, B.m1, 1.1); // melena de musgo
    g.poly([[hx - 6, hy - 7], [hx + 6, hy - 7], [hx + 6.5, hy - 1], [hx + 3, hy + 8 + op], [hx - 3, hy + 8 + op], [hx - 6.5, hy - 1]], B.h2);
    g.line([hx, hy - 6], [hx, hy + 3], B.h3, 2); g.line([hx - 3, hy + 6], [hx + 3, hy + 6], B.k, 1 + (op > 1 ? 1 : 0));
    for (const s of [-1, 1]) { g.blob(hx + s * 3.8, hy - 1, 2.3, B.k); g.blob(hx + s * 3.8, hy - 1, 1.3, B.g2); g.px(hx + s * 3.8, hy - 1, B.g3); g.px(hx + s * 1.4, hy + 4, B.k); }
    if (o.burst) for (let k = 0; k < 11; k++) { const x = cx + 14 + k * 3.2, l = 5 + ((k * 7) % 6); g.poly([[x - 1.6, G + 1], [x + ((k % 3) - 1) * 2, G - l], [x + 1.6, G + 1]], k % 2 ? B.c4 : B.m3); if (k % 3 === 0) g.px(x, G - l - 2, B.g2); }
    return shade(g.b);
  }
  return {
    idle: cyc(6, (s, c, i, ph) => draw({ ph, breath: s > 0 ? 0 : 1, glow: 0.7 * s, handL: [cx - 32, G - 18 + s], handR: [cx + 32, G - 18 - s] })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, handL: [cx - 32 + s * 3, G - 19], handR: [cx + 32 + s * 3, G - 19] })),
    attack: [
      draw({ lean: -0.3, handR: [cx + 33, G - 62], up: 1, near: 1, glow: 1, open: 1 }), draw({ lean: -0.5, handR: [cx + 28, G - 68], up: 1, near: 1, glow: 2, open: 2 }),
      draw({ lean: 0.6, bob: 3, handR: [cx + 34, G - 10], glow: 1, open: 2, burst: 1 }), draw({ lean: 0.4, bob: 2, handR: [cx + 33, G - 11], open: 1, burst: 1 }),
    ],
    cast: cyc(4, (s, c, i, ph) => draw({ ph, breath: -1, glow: 2.5 + s, open: 2, handL: [cx - 36, G - 38 + s], handR: [cx + 36, G - 38 - s] })),
  };
}
