// Esqueleto del Necromancer: huesos claros, ojos verde espectral y una espada mellada.
// idle, walk y attack como las demás criaturas, y además rise: sale del pozo hasta la cintura y se yergue.
import { brush, shader, stepLeg, ik, cyc, lerp } from './comun.mjs';

const C = {
  b0: '#5e543e', b1: '#988c6a', b2: '#cfc49c', b3: '#f2ebce',
  s0: '#2e3a40', s1: '#6a8084', s2: '#b4c8c4', w: '#5a3c26',
  g1: '#1f7a64', g2: '#46e09c', g3: '#c8ffe4', k: '#0c0a10',
};

export function esqueleto(P, hex) {
  const W = 52, H = 42, G = H - 2;
  const shade = shader(P, hex, [[C.b0, C.b1, C.b2, C.b3]]);
  // o: { ph, walk, bob, lean, arm (ángulo del brazo de la espada), sword (ángulo de la hoja), jaw, sink }
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0, sink = o.sink || 0;
    g.b.oy = -Math.round(sink); // se hunde en el suelo; lo que queda por debajo se borra
    const hip = [23, G - 10 + bob], neck = [24 + lean * 5, G - 19 + bob + Math.abs(lean)], head = [neck[0] + 1.2, neck[1] - 4];
    for (const [ph, c, dx] of [[o.ph + Math.PI, C.b1, 1.5], [o.ph, C.b2, -1.5]]) {
      const L = stepLeg([hip[0] + dx * 0.7, hip[1]], G, ph, { stride: o.walk ? 3.6 : 0, lift: o.walk ? 2.6 : 0, l1: 5, l2: 5.5, bend: -1, dx: o.walk ? 0 : dx });
      g.line(L.hip, L.knee, c); g.line(L.knee, L.foot, c);
      g.blob(L.knee[0], L.knee[1], 1, C.b3);
      g.line([L.foot[0] - 1, L.foot[1]], [L.foot[0] + 2.5, L.foot[1]], c);
    }
    // Brazo lejano, abierto para hacer equilibrio.
    const shF = [neck[0] + 2, neck[1] + 1.5], hF = [neck[0] + 5.5, neck[1] + 7 - (o.off || 0)];
    const [eF] = ik(shF, hF, 4, 4.5, 1);
    g.line(shF, eF, C.b1); g.line(eF, hF, C.b1); g.blob(hF[0], hF[1], 0.9, C.b1);
    // Pelvis, columna y costillas con el hueco en sombra.
    g.blob(hip[0], hip[1] - 0.5, 2.2, C.b1); g.px(hip[0], hip[1], C.k);
    g.poly([[neck[0] - 2.5, neck[1] + 1], [neck[0] + 3, neck[1] + 1], [lerp(neck[0], hip[0], 0.7) + 2, lerp(neck[1], hip[1], 0.7)], [lerp(neck[0], hip[0], 0.7) - 2, lerp(neck[1], hip[1], 0.7)]], C.k);
    g.line(neck, hip, C.b1);
    for (let k = 0; k < 3; k++) {
      const u = 0.16 + k * 0.2, x = lerp(neck[0], hip[0], u), y = lerp(neck[1], hip[1], u);
      g.line([x - 3 + k * 0.4, y + 0.4], [x + 3.4 - k * 0.5, y + 0.4], k === 1 ? C.b3 : C.b2);
    }
    // Calavera grande, ojos encendidos.
    g.blob(head[0], head[1], 3.9, C.b2);
    g.rect(head[0] - 0.5, head[1] + 2, head[0] + 3.4, head[1] + 4.6 + (o.jaw || 0), C.b1);
    g.line([head[0] - 0.2, head[1] + 3.4], [head[0] + 3, head[1] + 3.4], C.k);
    for (const x of [0.2, 2.8]) { g.rect(head[0] + x - 0.6, head[1] - 0.6, head[0] + x + 1.2, head[1] + 1.2, C.k); g.px(head[0] + x, head[1], C.g2); }
    g.px(head[0] + 2.8, head[1] - 0.6, C.g3);
    g.px(head[0] - 2, head[1] - 2.4, C.b3);
    // Brazo cercano con la espada mellada.
    const shN = [neck[0] - 2, neck[1] + 1.5], a = o.arm, hN = [shN[0] + Math.sin(a) * 7.4, shN[1] + Math.cos(a) * 7.4];
    const [eN] = ik(shN, hN, 4, 4.2, -1);
    const s = o.sword, d = [Math.sin(s), -Math.cos(s)], n = [-d[1], d[0]], at = (u, v = 0) => [hN[0] + d[0] * u + n[0] * v, hN[1] + d[1] * u + n[1] * v];
    g.line(at(-2), at(1), C.w, 2); g.line(at(1.6, -2), at(1.6, 2), C.s0, 1);
    g.poly([at(2, -1.1), at(11, -1.3), at(13.5, 0.6), at(11, 1.2), at(2, 1.1)], C.s1);
    g.line(at(2, -0.6), at(12, -0.6), C.s2); g.px(...at(6, 1), C.s0); g.px(...at(9, 1), C.s0);
    g.line(shN, eN, C.b2); g.line(eN, hN, C.b2);
    g.blob(shN[0], shN[1], 1.4, C.b3); g.blob(hN[0], hN[1], 1.1, C.b3);
    const b = shade(g.b);
    if (sink) {
      // Barro verde pegado a lo que asoma del pozo.
      for (let x = 0; x < W; x++) for (let y = G - 1; y < H; y++) if (y > G || !(b.px[y * W + x] >>> 24)) b.px[y * W + x] = 0;
      for (let x = 0; x < W; x++) if (b.px[(G - 1) * W + x] >>> 24) b.px[(G - 1) * W + x] = P.col(hex(x % 2 ? C.g2 : C.g1));
    }
    return b;
  }
  return {
    idle: cyc(4, (s) => draw({ ph: 0, bob: s > 0.5 ? 1 : 0, arm: 0.7, sword: 0.9 + s * 0.05, jaw: s > 0.5 ? 1 : 0 })),
    walk: cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.35, arm: 0.5 - s * 0.4, sword: 0.7 - s * 0.15, off: s * 1.5 })),
    attack: [
      draw({ ph: 0, lean: -0.2, arm: 2.5, sword: -0.5, jaw: 1, off: 2 }),
      draw({ ph: 0, lean: 0.1, arm: 2.2, sword: 0.4, jaw: 1, off: 1 }),
      draw({ ph: 0, lean: 0.7, arm: 1.3, sword: 1.7, jaw: 1, bob: 1 }),
      draw({ ph: 0, lean: 0.5, arm: 0.8, sword: 2.0, bob: 1 }),
    ],
    rise: [21, 16, 11, 6, 2].map((sink, i) => draw({ ph: 0, sink, lean: 0.3 - i * 0.06, arm: 2.4 - i * 0.35, sword: 0.2 + i * 0.12, jaw: 1, off: 4 - i })),
  };
}
