// Abismo Helado y Ruinas (Atlas) pintado con Codixel desde su hoja de referencia:
// Caminante Helado, Acechador Glacial, Gólem de Escarcha e Yrmir, el Coloso del Abismo Helado (jefe).
// Acero frío, piedra gris y hielo celeste. Miran a la derecha.
import { brush, shader, cyc, lerp, stepLeg, ik } from './comun.mjs';

const E = {
  b0: '#3e4e5c', b1: '#6c8496', b2: '#a2bac8', b3: '#d4e4ec', b4: '#f6fcff',
  m0: '#141c28', m1: '#263648', m2: '#40566e', m3: '#647e98', m4: '#94aec4',
  i0: '#153a66', i1: '#2a6ea6', i2: '#4eb0dc', i3: '#9ae2f8', i4: '#e8fcff',
  f0: '#22384e', f1: '#46688a', f2: '#76a0c0', f3: '#b0d2e6', f4: '#eaf6fc',
  r0: '#16181e', r1: '#2a2e38', r2: '#424854', r3: '#5e6674', r4: '#828c9a',
  s0: '#1c3450', s1: '#2e5276', s2: '#4676a0', s3: '#689cc4', s4: '#9cc6e4',
  t0: '#1c1410', t1: '#38261e', t2: '#5a3e30', c0: '#22242c', c1: '#50545e', c2: '#8a909a', k: '#060a10',
};
const R = {
  bone: ['b0', 'b1', 'b2', 'b3', 'b4'], metal: ['m0', 'm1', 'm2', 'm3', 'm4'], ice: ['i0', 'i1', 'i2', 'i3', 'i4'],
  fur: ['f0', 'f1', 'f2', 'f3', 'f4'], rock: ['r0', 'r1', 'r2', 'r3', 'r4'], skin: ['s0', 's1', 's2', 's3', 's4'], cloth: ['t0', 't1', 't2'],
};
export const RAMPAS_HELADO = { caminante: [R.metal.map((k) => E[k])], acechador: [R.fur.map((k) => E[k])], golem: [R.rock.map((k) => E[k])] };
const rampsOf = (P, hex) => shader(P, hex, Object.values(R).map((r) => r.map((c) => E[c])));
// Cristal de hielo: aguja con cara clara. Base (x, y), punta relativa (dx, dy), medio ancho w.
function shard(g, x, y, dx, dy, w = 1.6) {
  const l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w;
  g.poly([[x - nx, y - ny], [x + dx * 0.6 - nx, y + dy * 0.6 - ny], [x + dx, y + dy], [x + dx * 0.6 + nx, y + dy * 0.6 + ny], [x + nx, y + ny]], E.i2);
  g.line([x, y], [x + dx, y + dy], E.i3); g.px(x + dx, y + dy, E.i4);
}

// ---------- Caminante Helado: esqueleto con armadura y espada de hielo ----------
export function caminante(P, hex) {
  const W = 52, H = 44, G = H - 2, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0;
    const hip = [20, G - 12 + bob], neck = [21 + lean * 6, G - 23 + bob + Math.abs(lean) * 1.5], hd = [neck[0] + 1.5, neck[1] - 4.5];
    g.poly([[neck[0] - 4, neck[1] + 1], [neck[0], neck[1] + 1], [hip[0] - 2, hip[1] + 5], [hip[0] - 7 - (o.flap || 0), hip[1] + 7]], E.t1); // capa rota
    for (const [ph, c, m, dx] of [[(o.ph || 0) + Math.PI, E.b0, E.m1, 2], [o.ph || 0, E.b1, E.m2, -2]]) {
      const L = stepLeg([hip[0] + dx * 0.7, hip[1]], G, ph, { stride: o.walk ? 3.6 : 0, lift: o.walk ? 2.2 : 0, l1: 6, l2: 6.4, bend: -1, dx: o.walk ? 0 : dx });
      g.line(L.hip, L.knee, c, 2); g.line(L.knee, L.foot, m, 3); g.blob(L.knee[0], L.knee[1], 1.7, E.m3);
      g.line([L.foot[0] - 1, L.foot[1]], [L.foot[0] + 3, L.foot[1]], m, 2);
    }
    // Brazo lejano.
    const shF = [neck[0] + 3.5, neck[1] + 2], hF = o.off || [neck[0] + 7, neck[1] + 11], [eF] = ik(shF, hF, 5, 5.5, 1);
    g.line(shF, eF, E.b1, 1); g.line(eF, hF, E.m1, 3); g.blob(hF[0], hF[1], 1.3, E.b2);
    // Costillas y falda de placas.
    const mx = (u) => [lerp(neck[0], hip[0], u), lerp(neck[1], hip[1], u)];
    g.poly([[neck[0] - 4, neck[1] + 1], [neck[0] + 4.5, neck[1] + 1], [mx(0.7)[0] + 3, mx(0.7)[1]], [mx(0.7)[0] - 3, mx(0.7)[1]]], E.k);
    g.line(neck, hip, E.b1, 1);
    for (let k = 0; k < 4; k++) { const [x, y] = mx(0.16 + k * 0.16); g.line([x - 3.6 + k * 0.4, y], [x + 4 - k * 0.5, y + 0.5], k % 2 ? E.b2 : E.b3); }
    g.poly([[hip[0] - 4.5, hip[1] - 2], [hip[0] + 4.5, hip[1] - 2], [hip[0] + 5.5, hip[1] + 5], [hip[0] + 1, hip[1] + 3], [hip[0] - 1, hip[1] + 6], [hip[0] - 5.5, hip[1] + 5]], E.m2);
    g.line([hip[0] - 4, hip[1] - 2], [hip[0] + 4, hip[1] - 2], E.t2); g.px(hip[0], hip[1] - 2, E.i3); g.line([hip[0], hip[1]], [hip[0], hip[1] + 4], E.m1);
    // Bufanda, calavera con escarcha.
    g.poly([[neck[0] - 4, neck[1] + 2], [neck[0] - 3, neck[1] - 1], [neck[0] + 4, neck[1] - 1], [neck[0] + 4.5, neck[1] + 2], [neck[0] + 1, neck[1] + 3.5]], E.t2);
    g.blob(hd[0], hd[1], 4.2, E.b3);
    g.rect(hd[0] - 0.4, hd[1] + 2, hd[0] + 3.6, hd[1] + 5 + (o.jaw || 0), E.b2); g.line([hd[0], hd[1] + 3.8], [hd[0] + 3.4, hd[1] + 3.8], E.k);
    for (const x of [0, 3]) { g.rect(hd[0] + x - 0.6, hd[1] - 0.6, hd[0] + x + 0.9, hd[1] + 1, E.k); g.px(hd[0] + x + 0.2, hd[1] + 0.2, E.i3); }
    // Hombreras con cristales.
    for (const [x, c] of [[neck[0] + 5, E.m2], [neck[0] - 5, E.m3]]) { shard(g, x, neck[1] + 1, x > neck[0] ? 3 : -3, -6, 1.2); shard(g, x + 1, neck[1] + 1, 0, -5, 1); g.blob(x, neck[1] + 2.5, 3.4, c, 0.8); g.line([x - 2.5, neck[1] + 4], [x + 2.5, neck[1] + 4], E.m1); }
    // Espada de hielo.
    const shN = [neck[0] - 3.5, neck[1] + 3], a = o.arm, hN = [shN[0] + Math.sin(a) * 9.5, shN[1] + Math.cos(a) * 9.5], [eN] = ik(shN, hN, 5, 5.5, -1);
    const s = o.sword, d = [Math.sin(s), -Math.cos(s)], n = [-d[1], d[0]], at = (u, v = 0) => [hN[0] + d[0] * u + n[0] * v, hN[1] + d[1] * u + n[1] * v];
    if (o.arc) for (let k = 0; k < 14; k++) { const b = s - o.arc * (k / 13), q = 15 - k * 0.12; g.blob(hN[0] + Math.sin(b) * q, hN[1] - Math.cos(b) * q, 1.7 * (1 - k / 15), k < 5 ? E.i4 : k < 9 ? E.i3 : E.i2); }
    g.line(at(-3), at(1), E.t2, 2); g.line(at(1.6, -3), at(1.6, 3), E.m3, 2);
    g.poly([at(3, -1.6), at(13, -2), at(17.5, 0), at(13, 1.8), at(3, 1.6)], E.i2); g.line(at(3, -0.6), at(16, -0.2), E.i4); g.px(...at(8, 2.4), E.i3); g.px(...at(11, -2.6), E.i3);
    g.line(shN, eN, E.b2, 1); g.line(eN, hN, E.m3, 3); g.blob(hN[0], hN[1], 1.4, E.b3);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ bob: s > 0.5 ? 1 : 0, arm: 0.75, sword: 1.95 + s * 0.04, flap: s })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.25, arm: 0.6 - s * 0.3, sword: 1.8 - s * 0.1, flap: 1 + s, off: [28 + s * 3, G - 14] })),
    attack: [
      draw({ lean: -0.2, arm: 2.6, sword: -0.6, jaw: 1 }), draw({ lean: -0.3, arm: 2.9, sword: -0.9, jaw: 1 }),
      draw({ lean: 0.6, arm: 1.3, sword: 1.7, bob: 1, jaw: 1, arc: 1.9, flap: 3 }), draw({ lean: 0.45, arm: 0.8, sword: 2.2, bob: 1, arc: 0.9, flap: 2 }),
    ],
  };
}

// ---------- Acechador Glacial: lobo de hielo con cristales en el lomo ----------
export function acechador(P, hex) {
  const W = 54, H = 36, G = H - 2, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), st = o.stretch || 0, bob = o.bob || 0, p = o.ph || 0;
    const hip = [14 - st, G - 13 + bob], sh = [28 + st, G - 14.5 + bob - (o.rear || 0) * 3], hd = [38 + st * 1.5, sh[1] - 5 + (o.duck || 0)];
    // Cola espesa.
    g.poly([[hip[0] - 1, hip[1] - 3], [hip[0] - 7, hip[1] - 1 + (o.tail || 0)], [hip[0] - 13, hip[1] - 6 + (o.tail || 0)], [hip[0] - 9, hip[1] + 3 + (o.tail || 0)], [hip[0], hip[1] + 3]], E.f2);
    g.line([hip[0] - 3, hip[1]], [hip[0] - 12, hip[1] - 5 + (o.tail || 0)], E.f3);
    const leg = (b, ph, c, near, fr) => {
      const f = o.pose ? [b[0] + o.pose[fr] + (near ? -1 : 2.5), G - (fr ? o.paw || 0 : 0)] : [b[0] + Math.sin(ph) * 5.5, G - Math.max(0, Math.cos(ph)) * 3];
      const [k] = ik(b, f, 7, 7.5, fr ? 1 : -1);
      g.line(b, k, c, near ? 4 : 3); g.line(k, f, c, 2); g.line([f[0] - 1, f[1]], [f[0] + 2.5, f[1]], c, 2); g.px(f[0] + 3, f[1], E.i4);
    };
    leg([hip[0] + 2, hip[1] + 2], p + Math.PI * 0.8, E.f1, 0, 0); leg([sh[0] + 1, sh[1] + 3], p + 0.6, E.f1, 0, 1);
    // Cristales del lomo.
    for (let k = 0; k < 8; k++) { const u = k / 7, x = lerp(hip[0] - 1, sh[0] + 5, u), y = lerp(hip[1], sh[1], u) - 3; shard(g, x, y, -4 + u, -6 - Math.sin(u * 2.6) * 5, 1.5); }
    g.tube([hip, [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2 - 1], sh], 3.8, 5.2, E.f2);
    g.tube([sh, [hd[0] - 2, hd[1] + 1]], 4.6, 3.6, E.f3);
    g.poly([[sh[0] - 5, sh[1] - 5], [sh[0] + 6, sh[1] - 6], [sh[0] + 5, sh[1] + 3], [sh[0] + 1, sh[1] + 7], [sh[0] - 3, sh[1] + 4]], E.f3); // pecho peludo
    for (const [x, y] of [[-8, 1], [-11, -1], [-4, 3], [1, 2], [3, -2]]) g.line([sh[0] + x, sh[1] + y], [sh[0] + x - 2, sh[1] + y + 3], E.f1);
    for (let k = 0; k < 4; k++) g.line([hip[0] + 1 + k * 3.4, hip[1] + 4], [hip[0] + k * 3.4, hip[1] + 5], E.f2);
    leg([hip[0], hip[1] + 1], p, E.f2, 1, 0); leg([sh[0] - 1, sh[1] + 3], p + Math.PI, E.f3, 1, 1);
    // Cabeza.
    const [hx, hy] = hd, op = o.open || 0;
    g.poly([[hx - 7, hy + 7], [hx - 6, hy - 3], [hx, hy - 4], [hx + 1, hy + 5]], E.f3);
    g.blob(hx, hy, 4.6, E.f3, 0.92);
    g.poly([[hx - 3, hy - 2], [hx - 4, hy - 9], [hx + 1, hy - 3.5]], E.f2); g.poly([[hx, hy - 3], [hx + 1, hy - 8], [hx + 3, hy - 2.5]], E.f3);
    g.poly([[hx + 1, hy - 2.4], [hx + 8, hy], [hx + 8.4, hy + 1.8], [hx + 1, hy + 2]], E.f3);
    g.poly([[hx + 1.5, hy + 2], [hx + 7.6, hy + 1.8], [hx + 6, hy + 3 + op * 2.6], [hx + 1.5, hy + 3 + op]], E.k);
    g.line([hx, hy + 3.6 + op], [hx + 6, hy + 3.6 + op * 2.6], E.f2, 2);
    for (const u of [3, 5, 7]) g.px(hx + u, hy + 2.4, E.f4);
    g.px(hx + 8, hy, E.m0); g.px(hx + 8, hy + 0.9, E.m0); g.px(hx + 2.4, hy - 1.2, E.i2); g.px(hx + 3.2, hy - 1.2, E.i4); g.line([hx + 1, hy - 2.4], [hx + 4, hy - 2], E.f1);
    if (o.breath) for (let k = 0; k < 7; k++) g.blob(hx + 9 + k * 1.1, hy + 3 + Math.sin(k * 2.1) * (1 + k * 0.4), 1.2 + (k % 3) * 0.5, k % 2 ? E.i3 : E.i4);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ pose: [-1, 1], bob: s > 0.4 ? 1 : 0, tail: s, open: s > 0 ? 0.5 : 0 })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, bob: Math.abs(s), stretch: c * 0.8, tail: -c * 1.5, open: 0.4 })),
    attack: [
      draw({ pose: [-1, 0], bob: 2, duck: 2, stretch: -1, tail: -2, open: 0.4 }), draw({ pose: [-2, -1], bob: 3, duck: 1, stretch: -1.5, tail: -3, open: 1.3 }),
      draw({ pose: [-6, 9], paw: 5, stretch: 1.6, rear: 0.5, open: 1.6, breath: 1, tail: 2 }), draw({ pose: [-4, 7], paw: 1, stretch: 1, open: 0.8, breath: 1 }),
    ],
  };
}

// ---------- Gólem de Escarcha: roca y hielo, brazos enormes ----------
export function golem(P, hex) {
  const W = 60, H = 60, G = H - 2, cx = 29, shade = rampsOf(P, hex);
  // Bloque de roca facetado.
  const slab = (g, x, y, w, h, c, hi) => { g.poly([[x - w, y - h * 0.4], [x - w * 0.5, y - h], [x + w * 0.7, y - h * 0.9], [x + w, y], [x + w * 0.6, y + h], [x - w * 0.7, y + h * 0.9]], c); g.poly([[x - w * 0.7, y - h * 0.3], [x - w * 0.4, y - h * 0.8], [x + w * 0.4, y - h * 0.7], [x, y]], hi); g.line([x, y], [x + w * 0.5, y + h * 0.8], E.r1); };
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0, hipY = G - 13 + bob, ch = [cx + lean * 4, G - 27 + bob];
    for (const s of [1, -1]) {
      const l = (o.step || [0, 0])[s < 0 ? 0 : 1], x = cx + s * 7;
      slab(g, x, hipY + 2 - l, 4.4, 5, E.r2, E.r3); slab(g, x + s, G - 4 - l * 3, 5.6, 5, s > 0 ? E.r2 : E.r3, E.r4); g.line([x - 3, hipY + 6 - l * 2], [x + 3, hipY + 6 - l * 2], E.i1);
    }
    const arm = (s, hand, c) => {
      const sh = [ch[0] + s * 14, ch[1] - 2], el = [lerp(sh[0], hand[0], 0.5) + s * 2, lerp(sh[1], hand[1], 0.5)];
      g.line(sh, el, E.r1, 5); g.line(el, hand, E.r1, 5);
      slab(g, el[0], el[1], 4.4, 4.6, c, E.r4);
      for (const [dx, dy] of [[s * 5, -6], [s * 7, -2], [s * 2, -8]]) shard(g, hand[0], hand[1] - 1, dx, dy, 1.8);
      slab(g, hand[0], hand[1], 6.4, 6, c, E.r4); g.line([hand[0] - 3, hand[1] + 1], [hand[0] + 3, hand[1] + 2], E.i2);
      for (const [dx, dy] of [[s * 6, -8], [s * 1, -11], [-s * 4, -8], [s * 9, -3]]) shard(g, sh[0], sh[1] - 2, dx, dy, 2);
      slab(g, sh[0], sh[1], 6.6, 5.6, c, E.r4);
    };
    arm(-1, o.handL || [cx - 20, G - 11], E.r2);
    slab(g, cx, hipY - 1, 8, 5, E.r2, E.r3);
    slab(g, ch[0], ch[1], 13, 10, E.r3, E.r4);
    g.line([ch[0] - 9, ch[1] + 2], [ch[0] - 1, ch[1] + 7], E.r1); g.line([ch[0] + 9, ch[1] - 1], [ch[0] + 2, ch[1] + 6], E.r1);
    // Núcleo de hielo en el pecho.
    const gl = o.glow || 0;
    g.poly([[ch[0] + 1, ch[1] - 5 - gl], [ch[0] + 5 + gl, ch[1]], [ch[0] + 1, ch[1] + 5 + gl], [ch[0] - 3 - gl, ch[1]]], E.i2); g.poly([[ch[0] + 1, ch[1] - 2.5], [ch[0] + 3, ch[1]], [ch[0] + 1, ch[1] + 2.5], [ch[0] - 1, ch[1]]], E.i4);
    // Cabeza hundida entre los hombros.
    const hy = ch[1] - 10;
    shard(g, ch[0] - 2, hy - 2, -3, -6, 1.6); shard(g, ch[0] + 2, hy - 2, 1, -8, 1.8); shard(g, ch[0] + 5, hy - 1, 5, -5, 1.4);
    slab(g, ch[0] + 1.5, hy, 6, 5, E.r3, E.r4);
    g.line([ch[0] - 1, hy], [ch[0] + 6, hy], E.k, 2); for (const u of [0, 4.6]) { g.px(ch[0] + u, hy, E.i3); g.px(ch[0] + u + 1, hy, E.i4); }
    arm(1, o.handR || [cx + 21, G - 11], E.r3);
    if (o.spikes) for (const [x, y, dx, dy] of [[12, 1, -3, -9], [17, 1, 0, -14], [22, 1, 3, -11], [27, 1, 5, -7], [8, 1, -4, -5]]) shard(g, cx + x, G + y, dx * o.spikes, dy * o.spikes, 2.2);
    return shade(g.b);
  }
  return {
    idle: cyc(4, (s) => draw({ bob: s > 0.4 ? 1 : 0, glow: s * 0.6 })),
    walk: cyc(6, (s) => draw({ step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, handL: [cx - 20 + s * 3, G - 12], handR: [cx + 21 + s * 3, G - 12] })),
    attack: [
      draw({ lean: -0.3, handL: [cx - 14, G - 40], handR: [cx + 16, G - 41], glow: 1 }), draw({ lean: -0.5, handL: [cx - 11, G - 43], handR: [cx + 13, G - 44], glow: 1.6 }),
      draw({ lean: 0.6, bob: 3, handL: [cx + 3, G - 6], handR: [cx + 17, G - 6], spikes: 1, glow: 1 }), draw({ lean: 0.4, bob: 2, handL: [cx + 2, G - 7], handR: [cx + 17, G - 7], spikes: 0.7 }),
    ],
  };
}

// ---------- Yrmir, el Coloso del Abismo Helado (jefe) ----------
export function yrmir(P, hex) {
  const W = 108, H = 100, G = H - 3, cx = 52, shade = rampsOf(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, br = o.breath || 0, lean = o.lean || 0;
    const hip = [cx, G - 25 + bob], ch = [cx + lean * 6, G - 44 + bob + br];
    for (const s of [1, -1]) {
      const l = (o.step || [0, 0])[s < 0 ? 0 : 1], f = [cx + s * 12, G - 1 - l * 4], k = [cx + s * 11, G - 14 - l * 2];
      g.tube([[hip[0] + s * 6, hip[1] + 1], k, f], 7, 5.6, s > 0 ? E.s1 : E.s2);
      g.blob(k[0], k[1], 4, E.m2, 0.8); g.line([k[0] - 3, k[1] + 1], [k[0] + 3, k[1] + 1], E.m3);
      g.poly([[f[0] - 7, f[1] + 2], [f[0] - 5, f[1] - 4], [f[0] + 5, f[1] - 4], [f[0] + 8, f[1] + 2]], s > 0 ? E.s1 : E.s2);
      for (const u of [-4, 0, 4]) g.px(f[0] + u, f[1] + 1, E.i3); shard(g, f[0] + s * 5, f[1] - 3, s * 4, -5, 1.4);
    }
    // Faldón con cinturón y gema.
    g.poly([[hip[0] - 13, hip[1] - 2], [hip[0] + 13, hip[1] - 2], [hip[0] + 11, hip[1] + 8], [hip[0] + 5, hip[1] + 6], [hip[0], hip[1] + 14], [hip[0] - 5, hip[1] + 7], [hip[0] - 11, hip[1] + 9]], E.t1);
    for (const u of [-8, -3, 3, 8]) g.line([hip[0] + u, hip[1] + 1], [hip[0] + u * 0.9, hip[1] + 7], E.t2);
    const arm = (s, hand, near) => {
      const sh = [ch[0] + s * 18, ch[1] - 2], [el] = ik(sh, hand, 16, 16, s > 0 ? -1 : 1), c = near ? E.s3 : E.s2;
      g.tube([sh, el, hand], 7, 5, c); g.line([sh[0] - 3, sh[1]], [el[0] - 3, el[1]], E.s4);
      const q = (u) => [lerp(el[0], hand[0], u), lerp(el[1], hand[1], u)];
      g.line(q(0.55), q(0.7), E.c0, 12); g.line(q(0.6), q(0.66), E.c1, 11); // grillete
      for (const u of [0.1, 0.4]) shard(g, ...q(u), s * 7, -5, 1.8);
      g.blob(hand[0], hand[1], 5.4, c); for (const u of [-3, 0, 3]) g.line([hand[0] + u, hand[1] + 2], [hand[0] + u, hand[1] + 5], E.s1);
      for (let k = 0; k < 4; k++) g.px(q(0.62)[0] + s * 5, q(0.62)[1] + 2 + k * 2, k % 2 ? E.c1 : E.c2); // eslabones rotos
    };
    const pad = (s) => {
      const x = ch[0] + s * 18, y = ch[1] - 5;
      for (const [dx, dy, w] of [[s * 11, -9, 2.2], [s * 4, -15, 2.6], [-s * 4, -13, 2.2], [s * 13, -2, 2], [0, -10, 2]]) shard(g, x, y, dx, dy, w);
      g.blob(x, y + 1, 8.6, E.m2, 0.66); g.blob(x - 1, y - 1, 6, E.m3, 0.5); g.line([x - 7, y + 4], [x + 7, y + 4], E.m1, 2);
    };
    arm(-1, o.handL || [cx - 30, G - 22], false); pad(-1);
    // Torso musculoso.
    g.poly([[ch[0] - 18, ch[1] - 7], [ch[0] + 18, ch[1] - 7], [ch[0] + 17, ch[1] + 4], [hip[0] + 12, hip[1]], [hip[0] - 12, hip[1]], [ch[0] - 17, ch[1] + 4]], E.s2);
    g.blob(ch[0] - 7, ch[1] + 1, 7.4, E.s3, 0.75); g.blob(ch[0] + 7, ch[1] + 1, 7.4, E.s3, 0.75);
    g.line([ch[0], ch[1] + 2], [hip[0], hip[1] - 3], E.s1); for (const k of [0, 1]) for (const s of [-1, 1]) g.blob(cx + s * 4, hip[1] - 9 + k * 4 + br * 0.5, 3, E.s3, 0.55);
    // Cadenas cruzadas.
    for (let k = 0; k < 17; k++) { const u = k / 16; for (const s of [-1, 1]) { const x = ch[0] - s * 17 + s * u * 30, y = ch[1] - 6 + u * 19; g.blob(x, y, 1.3, k % 2 ? E.c1 : E.c0); if (k % 2) g.px(x - 0.5, y - 0.5, E.c2); } }
    g.rect(hip[0] - 13, hip[1] - 4, hip[0] + 13, hip[1], E.t2); g.poly([[hip[0], hip[1] - 7], [hip[0] + 5, hip[1] - 2], [hip[0], hip[1] + 3], [hip[0] - 5, hip[1] - 2]], E.i2); g.poly([[hip[0], hip[1] - 5], [hip[0] + 2.4, hip[1] - 2], [hip[0], hip[1] + 1], [hip[0] - 2.4, hip[1] - 2]], E.i4);
    // Garrote de cristal.
    const hR = o.handR || [cx + 31, G - 23], a = o.club ?? 2.4, d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], at = (u, v = 0) => [hR[0] + d[0] * u + n[0] * v, hR[1] + d[1] * u + n[1] * v];
    g.line(at(-6), at(12), E.t2, 3);
    g.poly([at(9, -3), at(15, -7), at(23, -6), at(28, 0), at(23, 6), at(15, 7), at(9, 3)], E.i1); g.poly([at(11, -2), at(16, -5), at(23, -4), at(20, 1), at(13, 2)], E.i3); g.line(at(12, -1), at(25, -1), E.i4);
    for (const [u, v] of [[14, -7], [21, -6], [15, 7], [22, 6]]) shard(g, ...at(u, v * 0.8), n[0] * v * 0.7 + d[0] * 2, n[1] * v * 0.7 + d[1] * 2, 1.5);
    arm(1, hR, true); pad(1);
    // Cabeza: corona de hielo, barba blanca y ojos encendidos.
    const hx = ch[0], hy = ch[1] - 12 + (o.nod || 0), op = o.open || 0;
    g.blob(hx, hy, 8, E.s3); g.poly([[hx - 9, hy - 3], [hx - 7, hy + 7], [hx - 4, hy + 1]], E.f3); g.poly([[hx + 9, hy - 3], [hx + 7, hy + 7], [hx + 4, hy + 1]], E.f3);
    g.poly([[hx - 7, hy + 1], [hx - 3, hy + 3], [hx + 3, hy + 3], [hx + 7, hy + 1], [hx + 6, hy + 11], [hx + 3, hy + 15 + op], [hx, hy + 19 + op], [hx - 3, hy + 15 + op], [hx - 6, hy + 11]], E.f3);
    for (const u of [-4, -1, 2, 5]) g.line([hx + u, hy + 5], [hx + u * 0.6, hy + 14 + op], E.f2); g.line([hx - 1, hy + 5], [hx - 0.5, hy + 13], E.f4);
    g.line([hx - 2, hy + 5], [hx + 2, hy + 5], E.k, op > 1 ? 3 : 1);
    g.rect(hx - 1, hy - 1, hx + 1, hy + 3, E.s4);
    for (const s of [-1, 1]) { g.line([hx + s * 2, hy - 1], [hx + s * 6, hy - 3], E.f4, 2); g.blob(hx + s * 3.6, hy + 0.6, 1.6, E.i1); g.px(hx + s * 3.6, hy + 0.6, E.i4); g.px(hx + s * 3.6 + 1, hy + 0.6, E.i3); }
    for (const [u, l] of [[-7, 7], [-4, 9], [0, 13], [4, 9], [7, 7]]) shard(g, hx + u, hy - 5, u * 0.35, -l, 1.7);
    g.line([hx - 8, hy - 4.6], [hx + 8, hy - 4.6], E.m2, 3); g.line([hx - 7, hy - 5.4], [hx + 7, hy - 5.4], E.m4); g.px(hx, hy - 4.6, E.i4);
    if (o.spikes) for (const [x, dx, dy] of [[16, -4, -8], [22, -1, -12], [38, 2, -13], [44, 4, -9], [49, 4, -6]]) shard(g, cx + x, G + 1, dx, dy * o.spikes, 2);
    return shade(g.b);
  }
  return {
    idle: cyc(6, (s) => draw({ breath: s > 0 ? 0 : 1, handL: [cx - 30, G - 22 + s], handR: [cx + 31, G - 23 - s * 0.6], club: 2.4 + s * 0.03 })),
    walk: cyc(6, (s) => draw({ step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, handL: [cx - 30 + s * 3, G - 23], handR: [cx + 31 + s * 2, G - 24], club: 2.35 + s * 0.08 })),
    attack: [
      draw({ lean: -0.3, handR: [cx + 30, G - 62], club: 0.4, open: 1 }), draw({ lean: -0.5, handR: [cx + 25, G - 67], club: -0.3, open: 2 }),
      draw({ lean: 0.6, bob: 3, handR: [cx + 31, G - 19], club: 2.4, open: 2, spikes: 1 }), draw({ lean: 0.4, bob: 2, handR: [cx + 31, G - 20], club: 2.4, open: 1, spikes: 0.7 }),
    ],
    cast: cyc(4, (s) => draw({ breath: -1, open: 2, handL: [cx - 34, G - 56 + s * 2], handR: [cx + 34, G - 52 - s * 2], club: 0.4 + s * 0.05 })),
  };
}
