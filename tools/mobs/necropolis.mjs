// Necrópolis de Ceniza (Atlas) pintada con Codixel desde su hoja de referencia:
// Excavador de Tumbas, Ghoul de Ceniza, Espectro de Linterna y Osgrim, el Titán de Hueso y Ceniza (jefe).
// Hueso viejo, tela parda y fuego espectral verde. Miran a la derecha.
import { brush, shader, cyc, lerp, stepLeg, ik } from './comun.mjs';

const N = {
  b0: '#4a402e', b1: '#7e7254', b2: '#b6a97e', b3: '#dcd2a8', b4: '#f4eed2',
  t0: '#1a1214', t1: '#33242a', t2: '#4e383c', t3: '#6c5050',
  a0: '#1c1c20', a1: '#35353a', a2: '#54545a', a3: '#77777c', a4: '#9c9ca0', a5: '#c2c2c2',
  h0: '#0c1016', h1: '#1a222c', h2: '#2a3642', h3: '#3e4e5a', h4: '#5a6e78',
  m0: '#20242a', m1: '#444c54', m2: '#727c84', m3: '#a8b4ba', ox: '#8a4a26',
  w0: '#2e1c10', w1: '#5a3a20', w2: '#86592e',
  g0: '#0c4a34', g1: '#1c9a62', g2: '#48f09a', g3: '#d8ffe8', k: '#0a080c', r: '#a8323a',
  d0: '#2a1c12', d1: '#4e3622', d2: '#745236',
};
const R = {
  bone: ['b0', 'b1', 'b2', 'b3', 'b4'], cloth: ['t0', 't1', 't2', 't3'], ash: ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'],
  hood: ['h0', 'h1', 'h2', 'h3', 'h4'], metal: ['m0', 'm1', 'm2', 'm3'],
};
export const RAMPAS_NECROPOLIS = {
  excavador: [R.bone.map((k) => N[k])], ghoul: [R.ash.map((k) => N[k])], espectro: [R.hood.map((k) => N[k])],
};
const rampsOf = (P, hex, keys) => shader(P, hex, keys.map((k) => R[k].map((c) => N[c])));

// ---------- Excavador de Tumbas: esqueleto con capa raída y una pala ----------
export function excavador(P, hex) {
  const W = 46, H = 42, G = H - 2, shade = rampsOf(P, hex, ['bone', 'cloth', 'metal']);
  // sh: ángulo de la pala (0 = hacia arriba, π/2 = hacia delante); hy: altura de las manos.
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0;
    const hip = [19, G - 11 + bob], neck = [20 + lean * 6, G - 21 + bob + Math.abs(lean) * 1.5], head = [neck[0] + 1.5, neck[1] - 4.5];
    // Capa que cuelga por la espalda.
    g.poly([[neck[0] - 3, neck[1]], [neck[0] + 1, neck[1] + 1], [hip[0] - 2, hip[1] + 1], [hip[0] - 6 - (o.flap || 0), hip[1] + 4], [hip[0] - 5, hip[1] - 2]], N.t1);
    for (const [ph, c, dx] of [[(o.ph || 0) + Math.PI, N.b1, 1.8], [o.ph || 0, N.b2, -1.8]]) {
      const L = stepLeg([hip[0] + dx * 0.7, hip[1]], G, ph, { stride: o.walk ? 3.6 : 0, lift: o.walk ? 2.4 : 0, l1: 5.5, l2: 6, bend: -1, dx: o.walk ? 0 : dx });
      g.line(L.hip, L.knee, c, 2); g.line(L.knee, L.foot, c); g.blob(L.knee[0], L.knee[1], 1.3, N.b3);
      g.line([L.foot[0] - 1, L.foot[1]], [L.foot[0] + 3, L.foot[1]], c);
    }
    // Faldón de tela y pelvis.
    g.poly([[hip[0] - 3.5, hip[1] - 1], [hip[0] + 3.5, hip[1] - 1], [hip[0] + 2, hip[1] + 5], [hip[0] - 1, hip[1] + 3], [hip[0] - 3, hip[1] + 5]], N.t2);
    // Caja torácica: hueco oscuro, columna y costillas.
    const mx = (u) => [lerp(neck[0], hip[0], u), lerp(neck[1], hip[1], u)];
    g.poly([[neck[0] - 3.5, neck[1] + 1], [neck[0] + 4, neck[1] + 1], [mx(0.7)[0] + 2.5, mx(0.7)[1]], [mx(0.7)[0] - 2.5, mx(0.7)[1]]], N.k);
    g.line(neck, hip, N.b1);
    for (let k = 0; k < 4; k++) { const [x, y] = mx(0.14 + k * 0.17); g.line([x - 3.6 + k * 0.4, y], [x + 4 - k * 0.5, y + 0.6], k % 2 ? N.b2 : N.b3); }
    // Manos sobre la pala.
    const a = o.sh, d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], c = o.c || [27, G - 13];
    const at = (u, v = 0) => [c[0] + d[0] * u + n[0] * v, c[1] + d[1] * u + n[1] * v];
    const shF = [neck[0] + 3, neck[1] + 2], hF = at(4), [eF] = ik(shF, hF, 5, 5.5, 1);
    g.line(shF, eF, N.b1, 1); g.line(eF, hF, N.b1, 1);
    g.line(at(-10), at(9), N.w1, 2); g.line(at(-9, -0.5), at(8, -0.5), N.w2);
    g.line(at(-11, -2.2), at(-11, 2.2), N.w1, 1); // mango en T
    g.poly([at(8, -2.6), at(13, -3), at(17, 0), at(13, 3), at(8, 2.6)], N.m2);
    g.line(at(9, -1), at(14, -0.6), N.m3); g.px(...at(15, 1), N.ox); g.px(...at(14, 2), N.ox); g.px(...at(13, 0), N.ox);
    const shN = [neck[0] - 2.5, neck[1] + 2], hN = at(-5), [eN] = ik(shN, hN, 5.5, 6, 1);
    g.line(shN, eN, N.b2, 1); g.line(eN, hN, N.b2, 1); g.blob(eN[0], eN[1], 1, N.b3);
    g.blob(hN[0], hN[1], 1.3, N.b3); g.blob(hF[0], hF[1], 1.2, N.b2);
    // Bufanda y calavera.
    g.poly([[neck[0] - 4.5, neck[1] + 2.5], [neck[0] - 2.5, neck[1] - 1], [neck[0] + 3.5, neck[1] - 1], [neck[0] + 5, neck[1] + 1.5], [neck[0] + 1, neck[1] + 3.5]], N.t2);
    g.blob(head[0], head[1], 4.2, N.b3);
    g.rect(head[0] - 0.5, head[1] + 2, head[0] + 3.6, head[1] + 5 + (o.jaw || 0), N.b2);
    g.line([head[0], head[1] + 3.8], [head[0] + 3.4, head[1] + 3.8], N.k);
    for (const x of [0, 3]) g.rect(head[0] + x - 0.6, head[1] - 0.6, head[0] + x + 0.9, head[1] + 1, N.k);
    g.px(head[0] + 0.2, head[1] + 0.2, N.r); g.px(head[0] + 3.2, head[1] + 0.2, N.r);
    if (o.dirt) for (const [x, y, r] of [[36, 6, 2.4], [39, 11, 2], [33, 10, 1.4], [41, 6, 1], [38, 3, 1.8]]) g.blob(x, G - y * o.dirt, r, N.d1);
    if (o.dirt) for (const [x, y] of [[35, 13], [41, 14], [37, 16], [32, 12]]) g.px(x, G - y * o.dirt, N.d2);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ sh: 2.0 + s * 0.03, c: [27, G - 12 + (s > 0.5 ? 1 : 0)], bob: s > 0.5 ? 1 : 0, flap: s })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, sh: 1.8 + s * 0.12, c: [28, G - 13 - c * 0.6], bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.25, flap: 1 + s * 1.5 })),
    attack: [
      draw({ sh: 0.6, c: [22, G - 20], lean: -0.15, jaw: 1 }), draw({ sh: 0.1, c: [20, G - 23], lean: -0.3, jaw: 1 }),
      draw({ sh: 2.2, c: [28, G - 11], lean: 0.6, bob: 1, jaw: 1, dirt: 0.7, flap: 3 }), draw({ sh: 1.7, c: [28, G - 13], lean: 0.35, dirt: 1.2, flap: 2 }),
    ],
  };
}

// ---------- Ghoul de Ceniza: bestia encorvada de piel gris con espinas en el lomo ----------
export function ghoul(P, hex) {
  const W = 46, H = 32, G = H - 2, shade = rampsOf(P, hex, ['ash', 'bone']);
  function draw(o) {
    const g = brush(P, hex, W, H), st = o.stretch || 0, bob = o.bob || 0;
    const hip = [12 - st, G - 11 + bob], sh = [25 + st * 2, G - 13 + bob - (o.rear || 0) * 4], head = [32 + st * 3, sh[1] - 1 + (o.duck || 0)];
    const leg = (base, ph, c, near, front) => {
      const foot = o.pose ? [base[0] + o.pose[front ? 1 : 0] + (near ? -1 : 2), G - (front ? o.paw || 0 : 0)] : [base[0] + (front ? 3 : -1) + Math.sin(ph) * 5, G - Math.max(0, Math.cos(ph)) * 3];
      const [k] = ik(base, foot, 7, 7.5, front ? 1 : -1);
      g.line(base, k, c, near ? 3 : 2); g.line(k, foot, c, 2);
      for (const u of [0, 1.5, 3]) g.px(foot[0] + u, foot[1], N.b3); // garras
    };
    const p = o.ph || 0;
    leg([hip[0] + 1, hip[1] + 2], p + Math.PI, N.a1, 0, 0); leg([sh[0] + 1, sh[1] + 3], p, N.a1, 0, 1);
    // Tronco arqueado.
    const mid = [(hip[0] + sh[0]) / 2, Math.min(hip[1], sh[1]) - 3];
    g.tube([hip, mid, sh], 4.6, 5.6, N.a3);
    g.line([hip[0], hip[1] + 3], [sh[0] - 2, sh[1] + 5], N.a1, 1);
    for (let k = 0; k < 4; k++) { const x = lerp(mid[0] - 1, sh[0] + 1, k / 3), y = lerp(mid[1], sh[1], k / 3); g.line([x, y - 1], [x - 1.5, y + 4], N.a1); }
    // Espinas del lomo.
    for (let k = 0; k < 6; k++) { const u = k / 5, x = lerp(hip[0] - 1, sh[0] + 1, u), y = lerp(hip[1], sh[1], u) - 4 - Math.sin(u * Math.PI) * 4; g.poly([[x - 1.6, y + 2], [x - 3.5, y - 3 - Math.sin(u * 3) * 1.5], [x + 1.4, y + 1.5]], N.b1); g.px(x - 3, y - 2.5, N.b3); }
    leg([hip[0], hip[1] + 1.5], p, N.a3, 1, 0); leg([sh[0] - 1, sh[1] + 3], p + Math.PI, N.a4, 1, 1);
    // Cabeza calva con fauces.
    const [hx, hy] = head, op = o.open || 0;
    g.line(sh, head, N.a3, 5);
    g.blob(hx, hy, 4.4, N.a4, 0.92);
    g.poly([[hx + 1, hy + 1], [hx + 6, hy + 1], [hx + 5.5, hy + 3.4 + op * 2], [hx + 1.5, hy + 2.6 + op * 2]], N.k);
    for (const u of [2, 3.5, 5]) { g.px(hx + u, hy + 1.6, N.b4); g.px(hx + u, hy + 3.4 + op * 2, N.b4); }
    g.line([hx, hy + 4 + op * 2], [hx + 5, hy + 5 + op * 2], N.a3, 1);
    g.poly([[hx - 2, hy - 1], [hx - 6, hy - 4], [hx - 3, hy + 1.5]], N.a3); // oreja
    g.px(hx + 3, hy - 1, N.r); g.px(hx + 4, hy - 1, N.g3); g.line([hx + 1.5, hy - 2.2], [hx + 5, hy - 1.8], N.a1);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ pose: [0, 4], bob: s > 0.4 ? 1 : 0, open: s > 0 ? 0.6 : 0 })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, bob: Math.abs(s), stretch: c * 0.8, open: 0.5 })),
    attack: [
      draw({ pose: [-1, 0], bob: 3, open: 0.4, duck: 1, stretch: -1 }), draw({ pose: [-2, -1], bob: 4, open: 1, duck: 1, stretch: -1.4 }),
      draw({ pose: [-6, 13], paw: 6, stretch: 2, rear: 0.6, open: 1.6 }), draw({ pose: [-4, 10], paw: 1, stretch: 1.4, open: 1 }),
    ],
  };
}

// ---------- Espectro de Linterna: capucha flotante, cadenas y un farol de fuego verde ----------
export function espectro(P, hex) {
  const W = 42, H = 44, G = H - 3, shade = rampsOf(P, hex, ['hood', 'metal']);
  function draw(o) {
    const g = brush(P, hex, W, H), y0 = o.up || 0, w = o.wave || 0;
    const cx = 17 + (o.lean || 0) * 3, top = 6 + y0;
    // Jirones de la túnica que se deshacen en luz verde.
    for (let k = 0; k < 6; k++) {
      const x = cx - 9 + k * 3.2, l = G - 7 + y0 * 0.5 + Math.sin(w + k * 1.7) * 2 - Math.abs(k - 2.5);
      g.tube([[x + 1, top + 20], [x - 1 + Math.sin(w + k) * 1.5, l - 4], [x - 3 + Math.sin(w + k) * 2.5, l + 2]], 2.6, 0.6, k % 2 ? N.g0 : N.h1);
      g.px(x - 3 + Math.sin(w + k) * 2.5, l + 2, N.g1); g.px(x - 2 + Math.sin(w + k) * 2, l, N.g1);
    }
    // Túnica.
    g.poly([[cx - 4, top + 8], [cx + 5, top + 8], [cx + 8, top + 18], [cx + 8, top + 25], [cx - 9, top + 26], [cx - 8, top + 17]], N.h2);
    g.poly([[cx - 1, top + 12], [cx + 3, top + 12], [cx + 4, top + 26], [cx - 3, top + 26]], N.h1);
    for (const k of [-6, -3, 6]) g.line([cx + k * 0.6, top + 13], [cx + k, top + 25], N.h1);
    // Cadena cruzada con un dije.
    for (let k = 0; k < 9; k++) { const u = k / 8; g.px(cx - 7 + u * 14, top + 15 + Math.sin(u * Math.PI) * 4, k % 2 ? N.m3 : N.m1); }
    g.blob(cx, top + 14, 1.3, N.g2);
    // Brazo lejano.
    g.tube([[cx - 5, top + 11], [cx - 11, top + 16 + Math.sin(w) * 0.6], [cx - 12, top + 20]], 2.8, 2, N.h2);
    for (const u of [-1.5, 0, 1.5]) g.line([cx - 12 + u, top + 21], [cx - 13 + u, top + 24], N.g1);
    // Capucha: hueco negro con ojos.
    g.poly([[cx - 6, top + 11], [cx - 6.5, top + 3], [cx - 3, top - 2], [cx + 2, top - 4], [cx + 6, top + 1], [cx + 7, top + 8], [cx + 4, top + 12]], N.h3);
    g.blob(cx + 2, top + 5.5, 4, N.k, 1.2);
    g.px(cx + 1, top + 5, N.g2); g.px(cx + 4, top + 5, N.g2); g.px(cx + 1, top + 4, N.g3); g.px(cx + 4, top + 4, N.g3); g.px(cx + 1, top + 6, N.g1);
    // Brazo del farol.
    const hand = o.hand || [cx + 14, top + 11], lx = hand[0] + 1 + (o.sw || 0), ly = hand[1] + 7;
    g.tube([[cx + 5, top + 11], [cx + 9, top + 13], hand], 2.8, 2, N.h3);
    g.blob(hand[0], hand[1], 1.5, N.g1); g.px(hand[0] + 1, hand[1], N.g2);
    g.line([hand[0], hand[1] + 1], [lx, ly - 3], N.m2);
    const gl = o.glow || 0;
    if (gl) g.blob(lx, ly + 1, 5 + gl, N.g0);
    g.rect(lx - 3, ly - 3, lx + 3, ly - 2, N.m2); g.rect(lx - 2.5, ly - 2, lx + 2.5, ly + 5, N.g1);
    g.blob(lx, ly + 2, 1.8 + gl * 0.3, N.g2, 1.3); g.px(lx, ly + 2, N.g3); g.px(lx, ly + 1, N.g3);
    for (const s of [-3, 3]) g.line([lx + s, ly - 2], [lx + s, ly + 5], N.m1);
    g.rect(lx - 3, ly + 5, lx + 3, ly + 6, N.m2);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s, c, i, ph) => draw({ wave: ph, up: s, sw: c * 0.6 })),
    walk: cyc(6, (s, c, i, ph) => draw({ wave: ph, up: s, lean: 0.6, sw: -1 + c * 0.8 })),
    attack: [draw({ wave: 0, up: 0, hand: [27, 10], glow: 1 }), draw({ wave: 1, up: -1, hand: [27, 6], glow: 2 }), draw({ wave: 2, lean: 1, hand: [34, 14], glow: 2 }), draw({ wave: 3, lean: 0.6, hand: [33, 16], glow: 1 })],
  };
}

// ---------- Osgrim, el Titán de Hueso y Ceniza (jefe) ----------
export function osgrim(P, hex) {
  const W = 96, H = 104, G = H - 3, cx = 48, shade = rampsOf(P, hex, ['bone', 'ash', 'cloth']);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0;
    const hip = [cx - 1, G - 27 + bob], neck = [cx + lean * 8, G - 52 + bob + (o.breath || 0) + Math.abs(lean) * 5];
    const bone = (a, b, w, c) => { g.line(a, b, c, w); g.blob(a[0], a[1], w * 0.7, c); g.blob(b[0], b[1], w * 0.7, c); };
    // Piernas de hueso con grebas de piedra.
    for (const s of [1, -1]) {
      const lift = (o.step || [0, 0])[s < 0 ? 0 : 1], h = [hip[0] + s * 6, hip[1] + 1], f = [cx + s * 11 + (o.stride || 0) * s, G - 2 - lift * 4];
      const k = [cx + s * 11, lerp(h[1], f[1], 0.48)], c = s > 0 ? N.b1 : N.b2;
      bone(h, k, 4, c); bone(k, f, 4, c);
      g.poly([[k[0] - 4, k[1] - 3], [k[0] + 4, k[1] - 3], [k[0] + 3.5, k[1] + 8], [k[0] - 3, k[1] + 8]], s > 0 ? N.a1 : N.a2);
      g.blob(k[0], k[1] - 1, 3, N.b3);
      g.poly([[f[0] - 5, f[1] + 2], [f[0] - 3, f[1] - 2], [f[0] + 5, f[1] - 1], [f[0] + 8, f[1] + 2]], c);
      for (const u of [2, 5]) g.line([f[0] + u, f[1]], [f[0] + u, f[1] + 1.5], N.b0);
    }
    // Taparrabos pardo violáceo.
    g.poly([[hip[0] - 9, hip[1] - 1], [hip[0] + 9, hip[1] - 1], [hip[0] + 6, hip[1] + 12], [hip[0] + 3, hip[1] + 9], [hip[0], hip[1] + 16 + (o.flap || 0)], [hip[0] - 4, hip[1] + 10], [hip[0] - 7, hip[1] + 13]], N.t2);
    g.line([hip[0], hip[1] + 2], [hip[0], hip[1] + 13], N.t1); g.line([hip[0] - 5, hip[1] + 2], [hip[0] - 5, hip[1] + 9], N.t1);
    g.blob(hip[0], hip[1] - 1, 8, N.b2, 0.45); g.blob(hip[0], hip[1] - 1, 2.4, N.b4);
    const arm = (s, hand, near) => {
      const sh = [neck[0] + s * 16, neck[1] + 6], [el] = ik(sh, hand, 14, 14, s > 0 ? -1 : 1), c = near ? N.b3 : N.b2;
      bone(sh, el, 4, c); bone(el, hand, 4, c);
      const v = [hand[0] - el[0], hand[1] - el[1]], q = (u) => [el[0] + v[0] * u, el[1] + v[1] * u];
      g.line(q(0.3), q(0.8), N.a2, 8); g.line(q(0.35), q(0.4), N.a4, 7); g.line(q(0.7), q(0.75), N.a4, 7);
      g.blob(hand[0], hand[1], 4, c);
      return [sh, el];
    };
    // Brazo lejano (izquierda de la pantalla) con garras.
    const hL = o.handL || [cx - 25, G - 25];
    arm(-1, hL, 0);
    for (const u of [-3, -1, 1, 3]) g.line([hL[0] + u, hL[1] + 2], [hL[0] + u * 1.3, hL[1] + 7], N.b3);
    // Tórax: hueco con núcleo verde y costillas anchas.
    const rib = (u) => [lerp(neck[0], hip[0], u), lerp(neck[1] + 3, hip[1], u)];
    g.poly([[neck[0] - 13, neck[1] + 5], [neck[0] + 13, neck[1] + 5], [hip[0] + 6, hip[1] - 6], [hip[0] - 6, hip[1] - 6]], N.k);
    const co = rib(0.38), gl = o.glow || 0;
    g.blob(co[0], co[1], 9 + gl, N.g0); g.blob(co[0], co[1], 6 + gl, N.g1); g.blob(co[0], co[1], 3 + gl, N.g2); g.blob(co[0], co[1], 1.4 + gl * 0.5, N.g3);
    g.line(neck, hip, N.b1, 4);
    for (let k = 0; k < 5; k++) {
      const [x, y] = rib(0.08 + k * 0.155), w = 14 - k * 1.7;
      for (const s of [-1, 1]) { g.line([x + s * 2, y], [x + s * w, y + 1], k % 2 ? N.b2 : N.b3, 2); g.line([x + s * w, y + 1], [x + s * (w - 3), y + 4], N.b2, 2); }
    }
    // Hombreras grises con púas.
    for (const s of [-1, 1]) {
      const x = neck[0] + s * 17, y = neck[1] + 3;
      for (const [dx, dy] of [[0, -14], [6 * s, -11], [-5 * s, -10]]) g.poly([[x + dx * 0.6 - 2.5, y - 4], [x + dx, y + dy], [x + dx * 0.6 + 2.5, y - 4]], N.b2);
      g.blob(x, y, 9, N.a2, 0.72); g.blob(x - 1, y - 2, 6, N.a3, 0.6);
      g.line([x - 8, y + 3], [x + 8, y + 3], N.a1, 2); g.px(x, y, N.g2); g.px(x - 1, y, N.g1); g.px(x + 1, y, N.g1);
    }
    // Calavera.
    const hx = neck[0] + 2, hy = neck[1] - 6 + (o.nod || 0), j = o.jaw || 0;
    g.blob(hx, hy, 9, N.b3, 0.95); g.blob(hx - 2, hy - 3, 5, N.b4, 0.7);
    g.poly([[hx - 5, hy + 5], [hx + 7, hy + 5], [hx + 6, hy + 11 + j], [hx - 3, hy + 11 + j]], N.b2);
    g.rect(hx - 3, hy + 7, hx + 5, hy + 8 + j, N.k); for (let u = -3; u <= 5; u += 2) { g.px(hx + u, hy + 7, N.b4); g.px(hx + u, hy + 8 + j, N.b4); }
    for (const s of [-3.6, 4]) { g.blob(hx + s, hy + 1, 2.8, N.k); g.blob(hx + s, hy + 1, 1.5, N.g2); g.px(hx + s, hy + 1, N.g3); }
    g.poly([[hx - 1, hy + 5], [hx + 0.5, hy + 2.5], [hx + 2, hy + 5]], N.k);
    g.line([hx - 6, hy - 6], [hx - 3, hy - 3], N.b1); g.line([hx - 3, hy - 3], [hx - 5, hy - 1], N.b1); // grieta
    // Maza: fémur enorme con anillos de piedra.
    const hR = o.handR || [cx + 26, G - 26], a = o.club ?? 2.5, d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], at = (u, v = 0) => [hR[0] + d[0] * u + n[0] * v, hR[1] + d[1] * u + n[1] * v];
    g.line(at(-7), at(17), N.b2, 5); g.line(at(-6, -1.2), at(16, -1.2), N.b4, 1);
    g.blob(...at(-8), 3.2, N.b2); g.line(at(9), at(11), N.a2, 8); g.line(at(14), at(15), N.a2, 8);
    g.blob(...at(20, -3.6), 5.4, N.b3); g.blob(...at(20, 3.6), 5.4, N.b2); g.blob(...at(18), 4.5, N.b2);
    arm(1, hR, 1);
    for (const u of [-2, 0, 2]) g.line(at(u, -3), at(u, 3), N.b4);
    if (o.dust) for (let k = 0; k < 9; k++) { const x = cx + 16 + k * 3.4; g.blob(x, G - (k % 3) * 2.4, 2.2 - (k % 2) * 0.8, k % 3 ? N.d1 : N.d2); }
    return shade(g.b);
  }
  return {
    idle: cyc(6, (s) => draw({ breath: s > 0 ? 0 : 1, glow: 0.6 * s, handL: [cx - 25, G - 25 + s], handR: [cx + 26, G - 26 - s * 0.6], club: 2.5 + s * 0.03 })),
    walk: cyc(6, (s, c) => draw({ step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, handL: [cx - 25 + s * 2, G - 26], handR: [cx + 26 + s * 2, G - 27], club: 2.45 + s * 0.08, flap: c * 2 })),
    attack: [
      draw({ lean: -0.2, handR: [cx + 24, G - 60], club: 0.5, jaw: 2, handL: [cx - 26, G - 32] }), draw({ lean: -0.3, handR: [cx + 19, G - 66], club: -0.3, jaw: 3, glow: 1.5, handL: [cx - 27, G - 34] }),
      draw({ lean: 0.5, bob: 3, handR: [cx + 26, G - 21], club: 2.3, jaw: 3, dust: 1, glow: 1 }), draw({ lean: 0.3, bob: 2, handR: [cx + 26, G - 22], club: 2.3, jaw: 1, dust: 1 }),
    ],
    cast: cyc(4, (s) => draw({ handL: [cx - 28, G - 58 + s * 2], handR: [cx + 26, G - 27], club: 2.6, jaw: 2 + s, glow: 2 + s, breath: -1 })),
  };
}
