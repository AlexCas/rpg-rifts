// Formas animales del Druida pintadas con Codixel: Oso con placas de corteza y runas verdes, Lobo ártico con
// escarcha en el lomo y Bisonte de melena espesa. De perfil y mirando a la derecha.
// Cada una tiene idle (8), walk (8, galope corto), attack (6: garra, mordida o testarazo) y special
// (6: pisotón, aliento de hielo o embestida).
import { brush, shader, ik, lerp, TAU } from './mobs/comun.mjs';

// Pata de cuatro tramos cortos: el pie sigue una elipse al andar. k: 1 delantera (dobla atrás), -1 trasera.
function leg(g, hip, ground, ph, o, { w, c, foot, claw, hoof, l1, l2, bend, stride, lift, lite }) {
  const s = Math.sin(ph), cc = Math.cos(ph);
  const f = o.walk ? [hip[0] + s * stride, ground - Math.max(0, cc) * lift] : [hip[0] + (o.dx || 0), ground - (o.up || 0)];
  const [kn, ft] = ik(hip, f, l1, l2, bend);
  g.tube([hip, kn], w + 1, w * 0.75, c); g.tube([kn, ft], w * 0.75, w * 0.6, c);
  if (lite) g.line([hip[0] - w * 0.4, hip[1]], [kn[0] - w * 0.4, kn[1]], lite);
  g.rect(ft[0] - w * 0.6, ft[1] - 1.4, ft[0] + w * 0.6 + foot, ft[1] + 0.6, hoof || c);
  if (claw) for (let k = 0; k < 3; k++) g.px(ft[0] + w * 0.4 + foot - k * 1.5, ft[1] + 0.5, claw);
  return ft;
}
// Mechones de pelo: rayitas repartidas por un contorno, con semilla fija para que no parpadeen.
function fur(P, g, cx, cy, rx, ry, n, cols, seed, dir = [-1.6, 1.6]) {
  const r = P.rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * 0.86, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
    g.line([x, y], [x + dir[0] * (0.6 + r() * 0.8), y + dir[1] * (0.6 + r() * 0.8)], cols[(r() * cols.length) | 0]);
  }
}
const cycle = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * TAU, i));

// ---------- Oso ----------
const O = {
  o0: '#23140e', o1: '#3e2418', o2: '#5e3a24', o3: '#7e5232', o4: '#a37245', o5: '#c89a66',
  b0: '#2a2620', b1: '#4b4030', b2: '#746146', b3: '#a08a62',
  g1: '#17884e', g2: '#3fe07e', g3: '#b4ffc8', k: '#120a08', c: '#e8e0cc', c2: '#a89c84', m: '#8a2c2c',
};
export function oso(P, hex) {
  const W = 72, H = 56, G = H - 3;
  const shade = shader(P, hex, [['o0', 'o1', 'o2', 'o3', 'o4', 'o5'].map((k) => O[k]), ['b0', 'b1', 'b2', 'b3'].map((k) => O[k])]);
  // o: ph, walk, bob, rear (0..1: se alza sobre las patas traseras), swipe (ángulo del zarpazo), open, dy, dx, glow
  function draw(o) {
    const g = brush(P, hex, W, H), r = o.rear || 0, dx = o.dx || 0, bob = o.bob || 0;
    const hip = [24 + r * 4 + dx, G - 16 + bob], a = -0.08 - r * 0.95;
    const L = 20, sh = [hip[0] + Math.cos(a) * L, hip[1] + Math.sin(a) * L + bob * 0.4];
    const head = [sh[0] + 10 - r * 3 + (o.hx || 0), sh[1] - 1 - r * 6 + (o.hy || 0)];
    const gl = o.glow || 0;
    // Patas lejanas.
    const back = { w: 3.6, foot: 3, claw: O.c2, l1: 8, l2: 8.5, bend: -1, stride: 5.5, lift: 3.4 };
    const front = { w: 3.4, foot: 3, claw: O.c2, l1: 8.5, l2: 8.5, bend: 1, stride: 5.5, lift: 3.4 };
    leg(g, [hip[0] + 4, hip[1] + 1], G, o.ph + Math.PI * 0.9, { walk: o.walk, dx: 2 + r * 2 }, { ...back, c: O.o1 });
    const paw = (S, k, c, lite, ph) => {
      if (r < 0.15) return leg(g, [S[0], S[1] + 3], G, ph, { walk: o.walk, dx: k }, { ...front, c, lite });
      const pa = (k > 0 ? o.pawF : o.pawN) || [8, 6], T = [S[0] + pa[0], S[1] + pa[1]], [el, ft] = ik(S, T, 8, 8, 1);
      g.tube([S, el], 4.6, 3.8, c); g.tube([el, ft], 3.8, 3.2, c); g.blob(ft[0], ft[1], 3.6, c);
      const d = Math.hypot(ft[0] - el[0], ft[1] - el[1]) || 1, u = [(ft[0] - el[0]) / d, (ft[1] - el[1]) / d];
      for (const q of [-2.2, 0, 2.2]) g.line([ft[0] + u[0] * 3 - u[1] * q, ft[1] + u[1] * 3 + u[0] * q], [ft[0] + u[0] * 6 - u[1] * q * 1.2, ft[1] + u[1] * 6 + u[0] * q * 1.2], O.c);
      return ft;
    };
    paw([sh[0] + 2, sh[1] + 2], 3, O.o1, null, o.ph + Math.PI);
    // Cuerpo: grupa, lomo con joroba y pecho.
    g.blob(hip[0] - 9, hip[1] - 2, 2.4, O.o2); // cola
    g.tube([[hip[0] - 1, hip[1] - 1], [lerp(hip[0], sh[0], 0.5), lerp(hip[1], sh[1], 0.5) + 0.5], sh], 9.4, 9.6, O.o2);
    g.blob(hip[0] - 1, hip[1] - 1, 9.4, O.o2);
    const nx = -Math.sin(a), ny = Math.cos(a); // hacia el vientre
    g.blob(sh[0] - 2 - nx * 3, sh[1] - ny * 3, 8, O.o3);
    g.tube([[hip[0] - 1 - nx * 4, hip[1] - 1 - ny * 4], [sh[0] - 4 - nx * 5, sh[1] - ny * 5]], 5, 5, O.o3);
    fur(P, g, lerp(hip[0], sh[0], 0.45), lerp(hip[1], sh[1], 0.45), 14, 8, 34, [O.o1, O.o3, O.o4, O.o2], 11);
    // Placas de corteza con runas verdes en el lomo y el hombro.
    const P1 = [lerp(hip[0], sh[0], 0.42) - nx * 7, lerp(hip[1], sh[1], 0.42) - ny * 7];
    g.poly([[P1[0] - 6, P1[1] + 2], [P1[0] - 4, P1[1] - 2], [P1[0] + 5, P1[1] - 3], [P1[0] + 7, P1[1] + 1], [P1[0] + 4, P1[1] + 5], [P1[0] - 4, P1[1] + 5]], O.b1);
    g.line([P1[0] - 4, P1[1] - 1.6], [P1[0] + 5, P1[1] - 2.6], O.b3); g.line([P1[0] - 4, P1[1] + 5], [P1[0] + 4, P1[1] + 5], O.b0);
    g.line([P1[0] - 2, P1[1] + 3], [P1[0] + 1, P1[1]], gl > 0.5 ? O.g3 : O.g2); g.line([P1[0] + 1, P1[1]], [P1[0] + 4, P1[1] + 3], O.g2);
    // Pata trasera cercana.
    g.blob(hip[0] - 1, hip[1] + 3, 6.4, O.o2);
    leg(g, [hip[0] - 3, hip[1] + 3], G, o.ph, { walk: o.walk, dx: -1 + r * 2 }, { ...back, w: 4, c: O.o2, lite: O.o3, claw: O.c });
    // Cuello y cabeza: hocico claro, orejas redondas.
    const [hx, hy] = head, op = o.open || 0;
    g.tube([[sh[0], sh[1] - 1], [hx - 2, hy]], 8, 6, O.o3);
    g.blob(hx - 3.4, hy - 6, 2.4, O.o2); g.blob(hx - 3.2, hy - 5.6, 1.1, O.o1);
    g.blob(hx, hy, 6.8, O.o3);
    g.blob(hx + 1.4, hy - 6, 2.4, O.o3); g.blob(hx + 1.6, hy - 5.6, 1.1, O.o1);
    if (op > 0.2) { g.poly([[hx + 2, hy + 3], [hx + 7.6, hy + 3], [hx + 6.6, hy + 4.4 + op * 3.4], [hx + 1.6, hy + 6 + op * 1.6]], O.m); g.line([hx + 1.4, hy + 6.4 + op * 2], [hx + 6.4, hy + 4.8 + op * 3.6], O.o2, 2); g.px(hx + 5.8, hy + 3.6 + op * 2.4, O.c); }
    g.poly([[hx + 2, hy - 1.6], [hx + 6, hy - 1.2], [hx + 8.2, hy - 0.4], [hx + 8.4, hy + 3], [hx + 6.6, hy + 4.4], [hx + 2, hy + 5]], O.o4);
    g.line([hx + 3, hy - 1.2], [hx + 7, hy - 0.8], O.o5);
    g.rect(hx + 6.8, hy - 0.8, hx + 9, hy + 1, O.k);
    g.line([hx + 4, hy + 3.6], [hx + 7.8, hy + 3], O.o1);
    if (op > 0.2) { g.line([hx + 7, hy + 3.4], [hx + 7, hy + 5.2], O.c); g.line([hx + 4.6, hy + 4], [hx + 4.6, hy + 5], O.c); }
    g.px(hx + 2.6, hy - 1.8, O.g3); g.px(hx + 3.4, hy - 1.8, O.g2); g.line([hx + 1.6, hy - 3], [hx + 4, hy - 2.6], O.o1);
    g.line([hx - 1.4, hy - 4.6], [hx + 0.4, hy - 2.4], O.g2); // runa de la frente
    fur(P, g, hx - 5, hy + 3, 4.6, 5, 10, [O.o2, O.o4], 23);
    // Hombro cercano con placa y pata.
    const sN = [sh[0] - 2, sh[1] + 2];
    g.blob(sN[0], sN[1], 6.6, O.o3);
    paw(sN, -1, r < 0.15 ? O.o3 : O.o4, O.o4, o.ph + Math.PI * 0.1);
    g.poly([[sN[0] - 5, sN[1] - 1], [sN[0] - 3, sN[1] - 5], [sN[0] + 3, sN[1] - 5], [sN[0] + 5, sN[1] - 0.5], [sN[0] + 2, sN[1] + 3.4], [sN[0] - 3, sN[1] + 3]], O.b2);
    g.line([sN[0] - 3, sN[1] - 4.6], [sN[0] + 3, sN[1] - 4.6], O.b3); g.line([sN[0] - 3, sN[1] + 3], [sN[0] + 2, sN[1] + 3.4], O.b0);
    g.blob(sN[0], sN[1] - 0.6, 2.4, O.g1); g.blob(sN[0], sN[1] - 0.6, 1.3, gl > 0.5 ? O.g3 : O.g2);
    return shade(g.b);
  }
  return {
    idle: cycle(8, (p) => draw({ ph: 0, bob: Math.sin(p) > 0.2 ? 1 : 0, hy: Math.sin(p - 0.8) * 0.8, glow: Math.sin(p) > 0 ? 1 : 0 })),
    walk: cycle(8, (p) => draw({ ph: p, walk: 1, bob: Math.abs(Math.sin(p)) * 1.4, hy: Math.cos(p * 2) * 1, hx: 0.6 })),
    attack: [
      { rear: 0.45, pawN: [2, -10], pawF: [8, 4], open: 0.5 }, { rear: 0.6, pawN: [5, -13], pawF: [8, 4], open: 0.8 },
      { rear: 0.45, pawN: [15, -3], pawF: [7, 5], open: 1, dx: 3 }, { rear: 0.35, pawN: [14, 8], pawF: [7, 6], open: 1, dx: 5 },
      { rear: 0.3, pawN: [8, 12], pawF: [8, 7], open: 0.6, dx: 3 }, { rear: 0.16, pawN: [5, 13], pawF: [8, 12], open: 0.2, dx: 1 },
    ].map((q) => draw({ ph: 0, ...q })),
    special: [
      { rear: 0.7, pawN: [7, -9], pawF: [9, -10], open: 0.6 }, { rear: 1, pawN: [7, -13], pawF: [10, -13], open: 1, glow: 1 },
      { rear: 0.5, pawN: [13, 2], pawF: [15, 1], open: 1, dx: 2, glow: 1 }, { rear: 0, open: 1, dx: 3, bob: 3, hy: 3, glow: 1 },
      { rear: 0, open: 0.8, dx: 2, bob: 2, hy: 2, glow: 1 }, { rear: 0, open: 0.2, dx: 1, bob: 1 },
    ].map((q) => draw({ ph: 0, ...q })),
  };
}

// ---------- Lobo ártico ----------
const L = {
  s0: '#3c5880', s1: '#6488b4', s2: '#94b8d8', s3: '#c2dcee', s4: '#e6f4fc', s5: '#ffffff',
  i1: '#3a8ad0', i2: '#7ad8ff', i3: '#d8fbff', k: '#16202e', m: '#8a3a56', c: '#ffffff',
};
export function lobo(P, hex) {
  const W = 72, H = 48, G = H - 3;
  const shade = shader(P, hex, [['s0', 's1', 's2', 's3', 's4', 's5'].map((k) => L[k])]);
  // o: ph, walk, bob, pitch (inclinación del lomo), dx, hx, hy, open, tail, mist, sN/sF (patas delanteras estiradas)
  function draw(o) {
    const g = brush(P, hex, W, H), dx = o.dx || 0, bob = o.bob || 0, a = o.pitch || 0, t = o.t || 0;
    const hip = [25 + dx, G - 15 + bob + a * 5], sh = [hip[0] + 17, hip[1] - 1 - a * 14];
    const head = [sh[0] + 9 + (o.hx || 0), sh[1] - 6 + (o.hy || 0)];
    const back = { w: 2, foot: 2, l1: 7, l2: 8, bend: -1, stride: 7, lift: 4 }, front = { w: 1.9, foot: 2, l1: 7.5, l2: 7.5, bend: 1, stride: 7, lift: 4 };
    // Cola espesa.
    const tw = o.tail || 0;
    g.tube([[hip[0] - 5, hip[1] - 2], [hip[0] - 11, hip[1] + tw], [hip[0] - 16, hip[1] + 2 + tw * 2]], 3.4, 3.2, L.s2);
    g.tube([[hip[0] - 15, hip[1] + 1.6 + tw * 1.8], [hip[0] - 21, hip[1] + 2.6 + tw * 2.6]], 3, 0.6, L.s4);
    // Patas lejanas.
    leg(g, [hip[0] + 2, hip[1] + 2], G, o.ph + Math.PI * 0.8, { walk: o.walk, dx: 1 + (o.push || 0) }, { ...back, c: L.s1 });
    leg(g, [sh[0] + 2, sh[1] + 3], G, o.ph + Math.PI * 1.15, { walk: o.walk, dx: 3 + (o.reach || 0), up: o.lift || 0 }, { ...front, c: L.s1 });
    // Cuerpo esbelto: pecho hondo, cintura recogida.
    g.tube([[hip[0], hip[1]], [lerp(hip[0], sh[0], 0.45), lerp(hip[1], sh[1], 0.45) - 0.6], sh], 5.6, 7, L.s3);
    g.blob(hip[0], hip[1], 5.8, L.s3);
    g.tube([[lerp(hip[0], sh[0], 0.3), lerp(hip[1], sh[1], 0.3) + 4], [sh[0], sh[1] + 5]], 2, 3.4, L.s2);
    // Lomo con mechones erizados de escarcha.
    for (let k = 0; k < 7; k++) {
      const u = k / 6, x = lerp(hip[0] - 4, sh[0] + 3, u), y = lerp(hip[1] - 5, sh[1] - 6.6, u);
      g.poly([[x - 1.4, y + 2], [x - 4 - (k % 2), y - 2.4 - (k % 3)], [x + 1.6, y + 1.4]], k % 2 ? L.s4 : L.s2);
      g.px(x - 4 - (k % 2), y - 2.6 - (k % 3), L.i2);
    }
    fur(P, g, lerp(hip[0], sh[0], 0.55), lerp(hip[1], sh[1], 0.55), 11, 5, 20, [L.s2, L.s4, L.s1], 5, [-2, 0.8]);
    // Muslo y patas cercanas.
    g.blob(hip[0] - 0.5, hip[1] + 2, 4.8, L.s3);
    leg(g, [hip[0] - 1.5, hip[1] + 3], G, o.ph, { walk: o.walk, dx: -2 + (o.push || 0) }, { ...back, w: 2.3, c: L.s3, lite: L.s4 });
    leg(g, [sh[0] - 1.5, sh[1] + 4], G, o.ph + Math.PI * 0.35, { walk: o.walk, dx: 0 + (o.reach || 0), up: (o.lift || 0) * 0.7 }, { ...front, w: 2.2, c: L.s3, lite: L.s4 });
    // Cuello con melena.
    const [hx, hy] = head, op = o.open || 0;
    g.tube([[sh[0] + 1, sh[1] - 1], [hx - 2, hy + 1]], 6.6, 4.8, L.s3);
    for (const [x, y, x2, y2] of [[-4, 3, -7, 8], [-1, 5, -2.6, 10], [-6, 0, -10, 3], [-4, -3, -8.6, -4], [1, 5, 1, 9]]) g.poly([[hx + x - 1.6, hy + y - 1], [hx + x2, hy + y2], [hx + x + 1.8, hy + y + 0.6]], L.s4);
    // Orejas, cabeza y hocico afilado.
    g.poly([[hx - 3.4, hy - 2], [hx - 4.4, hy - 8], [hx - 0.6, hy - 4]], L.s2);
    g.blob(hx, hy, 4.4, L.s4);
    g.poly([[hx - 1.4, hy - 3], [hx - 0.8, hy - 9], [hx + 2.4, hy - 3.4]], L.s4); g.line([hx - 0.2, hy - 4.6], [hx - 0.4, hy - 7], L.s1);
    if (op > 0.1) {
      g.poly([[hx + 1.6, hy + 1], [hx + 8.4, hy + 1], [hx + 7.4, hy + 2 + op * 3.6], [hx + 1, hy + 3 + op * 1.6]], L.m);
      g.line([hx + 1, hy + 3.4 + op * 1.8], [hx + 7.2, hy + 2.4 + op * 3.8], L.s3, 2);
      for (const [x, y] of [[6.6, 1.4 + op * 3], [4.4, 1.8 + op * 2.4]]) g.px(hx + x, hy + y, L.c);
    }
    g.poly([[hx + 1.4, hy - 2.4], [hx + 5, hy - 1.4], [hx + 9.4, hy - 0.4], [hx + 9.2, hy + 1.4], [hx + 1.6, hy + 2.6]], L.s4);
    g.line([hx + 2, hy + 2], [hx + 8.6, hy + 1.4], op > 0.1 ? L.k : L.s1);
    if (op > 0.1) for (const x of [7.8, 5.6, 4]) { g.px(hx + x, hy + 2, L.c); if (x > 6) g.px(hx + x, hy + 3, L.c); }
    g.rect(hx + 8.6, hy - 1, hx + 10, hy + 0.2, L.k);
    g.line([hx + 0.8, hy - 2.4], [hx + 3.4, hy - 1.6], L.s0); g.px(hx + 2.2, hy - 0.9, L.i1); g.px(hx + 3, hy - 0.9, L.i2);
    // Vaho helado que se desprende del lomo y del hocico.
    const o2 = shade(g.b), q = brush(P, hex, W, H);
    q.b.px.set(o2.px);
    for (let k = 0; k < 6; k++) {
      const u = (t / TAU + k / 6) % 1, x = lerp(hip[0] - 6, sh[0] + 2, ((k * 5) % 6) / 5) - u * 6, y = sh[1] - 8 - u * 7;
      if (y > 0) { q.px(x, y, u < 0.5 ? L.i2 : L.i1); if (u < 0.4) q.px(x + 1, y, L.i3); }
    }
    if (o.mist) for (let k = 0; k < 9; k++) q.px(hx + 10 + ((k * 7) % 11) * o.mist * 0.7, hy + 1 + ((k * 5) % 7) - 3, k % 2 ? L.i3 : L.i2);
    return q.b;
  }
  return {
    idle: cycle(8, (p) => draw({ ph: 0, t: p, bob: Math.sin(p) > 0.2 ? 1 : 0, tail: Math.sin(p) * 1.2, hy: Math.sin(p - 0.8) * 0.7 })),
    walk: cycle(8, (p) => draw({ ph: p, t: p, walk: 1, bob: Math.cos(p * 2) * 1.2, pitch: Math.sin(p) * 0.12, tail: -2 + Math.sin(p + 1), hy: 1 - Math.sin(p) * 1.4, hx: 1 })),
    attack: [
      { pitch: -0.12, dx: -3, bob: 2, hy: 3, open: 0.2 }, { pitch: 0.15, dx: -1, hy: 0, open: 0.9 },
      { pitch: 0.32, dx: 5, hx: 2, hy: 1, open: 1.1, reach: 5, lift: 5, push: -4 }, { pitch: 0.12, dx: 7, hx: 3, hy: 3, open: 0.15, reach: 5, lift: 2, push: -5 },
      { pitch: 0, dx: 5, hx: 2, hy: 3, open: 0.4, reach: 3, push: -2 }, { pitch: 0, dx: 2, hy: 1, open: 0.1 },
    ].map((q, i) => draw({ ph: 0, t: i, tail: -2, ...q })),
    special: [
      { dx: -2, bob: 1, hy: -2, hx: -2, open: 0.2, pitch: 0.1 }, { dx: -3, bob: 1, hy: -4, hx: -3, open: 0.4, pitch: 0.16 },
      { dx: 2, bob: 1, hy: 2, hx: 3, open: 1.1, mist: 1, pitch: -0.06 }, { dx: 3, bob: 2, hy: 3, hx: 3, open: 1.2, mist: 1.3, pitch: -0.1 },
      { dx: 2, bob: 2, hy: 3, hx: 3, open: 1, mist: 1, pitch: -0.08 }, { dx: 1, bob: 1, hy: 1, hx: 1, open: 0.3 },
    ].map((q, i) => draw({ ph: 0, t: i, tail: 1, ...q })),
  };
}

// ---------- Bisonte ----------
const B = {
  o0: '#1c1210', o1: '#33221a', o2: '#4e3626', o3: '#6c4d32', o4: '#8f6b44', o5: '#b8925e',
  m0: '#160e0c', m1: '#2a1a14', m2: '#422a1c', h0: '#6a6050', h1: '#b0a484', h2: '#ece4c8', k: '#0c0808', g2: '#3fe07e', g3: '#b4ffc8', n: '#5a4438',
};
export function bisonte(P, hex) {
  const W = 78, H = 56, G = H - 3;
  const shade = shader(P, hex, [['o0', 'o1', 'o2', 'o3', 'o4', 'o5'].map((k) => B[k]), ['h0', 'h1', 'h2'].map((k) => B[k])]);
  // o: ph, walk, bob, dx, hx, hy (cabeza), low (agacha el testuz 0..1), tail, dust
  function draw(o) {
    const g = brush(P, hex, W, H), dx = o.dx || 0, bob = o.bob || 0, low = o.low || 0;
    const hip = [24 + dx, G - 17 + bob], sh = [hip[0] + 19, hip[1] - 2 + low * 2];
    const head = [sh[0] + 12 + (o.hx || 0) + low * 3, sh[1] + 4 + (o.hy || 0) + low * 2.4];
    const back = { w: 2.7, foot: 1.6, l1: 8, l2: 8, bend: -1, stride: 6, lift: 3.6, hoof: B.k }, front = { w: 2.6, foot: 1.6, l1: 7.5, l2: 8, bend: 1, stride: 6, lift: 3.6, hoof: B.k };
    // Cola con borla.
    const tw = o.tail || 0;
    g.tube([[hip[0] - 8, hip[1] - 4], [hip[0] - 11 - tw, hip[1] + 1], [hip[0] - 11.5 - tw * 2, hip[1] + 7]], 1.2, 0.8, B.o2);
    g.blob(hip[0] - 11.6 - tw * 2, hip[1] + 8.5, 1.9, B.m1);
    leg(g, [hip[0] + 2, hip[1] + 3], G, o.ph + Math.PI * 0.9, { walk: o.walk, dx: 2 + (o.push || 0) }, { ...back, c: B.o1 });
    leg(g, [sh[0] + 3, sh[1] + 5], G, o.ph + Math.PI, { walk: o.walk, dx: 2 + (o.reach || 0), up: o.lift || 0 }, { ...front, c: B.o1 });
    // Cuerpo: grupa corta de pelo claro y joroba enorme.
    g.blob(hip[0] - 1, hip[1], 8, B.o3);
    g.tube([[hip[0], hip[1]], [lerp(hip[0], sh[0], 0.5), lerp(hip[1], sh[1], 0.5) - 1], [sh[0], sh[1] - 1]], 8, 11.4, B.o3);
    g.blob(sh[0] - 2, sh[1] - 6, 10, B.o3);
    fur(P, g, hip[0] + 2, hip[1] - 1, 9, 6, 16, [B.o2, B.o4], 9, [-1.6, 0.8]);
    fur(P, g, sh[0] - 3, sh[1] - 7, 10, 8, 40, [B.o4, B.o5, B.o2, B.o4], 13, [-1.4, 2.2]);
    // Patas cercanas; la delantera con calzas de pelo.
    g.blob(hip[0] - 2, hip[1] + 3, 5.8, B.o3);
    leg(g, [hip[0] - 3, hip[1] + 4], G, o.ph, { walk: o.walk, dx: -1 + (o.push || 0) }, { ...back, w: 3, c: B.o3, lite: B.o4 });
    leg(g, [sh[0] - 3, sh[1] + 6], G, o.ph + Math.PI * 0.2, { walk: o.walk, dx: 0 + (o.reach || 0), up: (o.lift || 0) * 0.6 }, { ...front, w: 3, c: B.o2, lite: B.o3 });
    g.blob(sh[0] - 3, sh[1] + 7, 4.4, B.o2);
    // Melena oscura del pecho.
    const [hx, hy] = head;
    g.tube([[sh[0] + 3, sh[1] - 3], [hx - 3, hy - 1]], 10, 7.4, B.m2);
    for (let k = 0; k < 7; k++) { const x = lerp(sh[0] - 1, hx - 1, k / 6), y = lerp(sh[1] + 7, hy + 6, k / 6); g.poly([[x - 2, y - 2], [x - 0.6, y + 4 + (k % 2) * 2], [x + 2, y - 2]], k % 2 ? B.m1 : B.m2); }
    fur(P, g, lerp(sh[0], hx, 0.45), lerp(sh[1], hy, 0.45), 8, 9, 70, [B.m1, B.o2, B.m1, B.o3, B.m0], 31, [-1, 2.4]);
    fur(P, g, sh[0] + 5, sh[1] - 5, 8, 8, 34, [B.m1, B.o2, B.o3], 57, [-0.8, 2.6]);
    // Cuerno lejano, cabeza ancha con copete, hocico, barba y cuerno cercano.
    const horn = (x, y, c, c2) => { g.tube([[x, y], [x + 3, y - 0.6], [x + 5, y - 3], [x + 4.4, y - 6.6]], 1.8, 0.5, c); g.line([x + 3.4, y - 1.4], [x + 4.6, y - 5], c2); };
    horn(hx + 2.4, hy - 4.6, B.h0, B.h1);
    g.blob(hx, hy - 1, 6.6, B.m2); g.poly([[hx - 3, hy - 4], [hx + 5, hy - 3], [hx + 7.4, hy + 5], [hx + 5, hy + 8], [hx - 1, hy + 6]], B.o2);
    g.poly([[hx + 1.6, hy + 3], [hx + 7.4, hy + 3.4], [hx + 7.8, hy + 6.6], [hx + 5, hy + 8.6], [hx + 1, hy + 7]], B.n);
    g.rect(hx + 5.8, hy + 4.6, hx + 7.4, hy + 5.8, B.k); g.line([hx + 2, hy + 7], [hx + 6, hy + 7.4], B.m0);
    g.poly([[hx - 2, hy + 6], [hx + 0.4, hy + 13], [hx + 3.6, hy + 7.6]], B.m1); g.line([hx, hy + 7], [hx + 0.6, hy + 11], B.m2); // barba
    g.poly([[hx - 5, hy - 3], [hx - 2, hy - 8], [hx + 3.4, hy - 7.4], [hx + 5.4, hy - 2.6], [hx + 2, hy - 0.6], [hx - 1, hy - 1]], B.m1);
    fur(P, g, hx + 0.6, hy - 4, 4.6, 3, 12, [B.m2, B.o2, B.o3], 41, [0.8, 2]);
    g.px(hx + 3.4, hy + 0.8, B.g3); g.px(hx + 4.2, hy + 0.8, B.g2); g.line([hx + 2.4, hy - 0.3], [hx + 5, hy - 0.1], B.m0);
    horn(hx - 2.2, hy - 3.4, B.h1, B.h2);
    const out = shade(g.b);
    if (o.dust) { const q = brush(P, hex, W, H); q.b.px.set(out.px); for (let k = 0; k < 7; k++) q.blob(hip[0] - 10 + ((k * 11) % 30), G - 1 - ((k * 5) % 4), 1.2 + (k % 3) * 0.5, k % 2 ? '#8a7050' : '#c0a478'); return q.b; }
    return out;
  }
  return {
    idle: cycle(8, (p) => draw({ ph: 0, bob: Math.sin(p) > 0.2 ? 1 : 0, tail: Math.sin(p) * 1.6, hy: Math.sin(p - 0.8) * 0.9 })),
    walk: cycle(8, (p) => draw({ ph: p, walk: 1, bob: Math.abs(Math.sin(p)) * 1.4, tail: 1 + Math.sin(p), hy: Math.cos(p * 2) * 1 })),
    attack: [
      { dx: -3, low: 0.7, bob: 1, tail: 1 }, { dx: -4, low: 1, bob: 2, tail: 2 }, { dx: 4, low: 0.8, bob: 1, tail: 3, reach: 2, push: -4, dust: 1 },
      { dx: 6, low: 0.1, hy: -4, tail: 3, reach: 2, push: -5, dust: 1 }, { dx: 4, low: 0, hy: -4, tail: 2, push: -3 }, { dx: 1, low: 0, tail: 1 },
    ].map((q) => draw({ ph: 0, ...q })),
    special: cycle(6, (p, i) => draw({ ph: p * 1.0, walk: 1, bob: i % 2 ? 2 : 0, low: 1, dx: 4, tail: 4, dust: 1 })),
  };
}
