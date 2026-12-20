// Bestiario del Abismo Ahogado pintado con Codixel desde su hoja de referencia:
// Ahogado, Sanguijuela, Sirena de la marea, Cangrejo de roca y el Leviatán de la Marea (jefe).
// Tonos de agua profunda y brillos turquesa. Miran a la derecha.
import { brush, shader, cyc, lerp, stepLeg, ik } from './comun.mjs';

const AB = {
  s0: '#0e1a1a', s1: '#1c3030', s2: '#2c4a46', s3: '#3e6660', s4: '#56847a', s5: '#78a89a',
  v0: '#14100e', v1: '#2a201a', v2: '#463428', v3: '#644c38',
  d0: '#0a0c14', d1: '#161a26', d2: '#24293a', d3: '#363c50', d4: '#4c5268',
  k0: '#1a0a12', k1: '#4a1a2a', k2: '#8a3a4a', k3: '#c07a7a',
  t0: '#16100c', t1: '#3a3024', t2: '#6a5a40', t3: '#9a8660', t4: '#c8b488',
  wa0: '#1a6a6a', wa1: '#40c0b0', wa2: '#a0fff0', e0: '#40ffe0', e1: '#e0fff8',
  sw0: '#1a2a10', sw1: '#3a5a1a', sw2: '#5a7a2a', co0: '#6a2a1a', co1: '#b05a3a', co2: '#e09a70',
  tf: '#e8e0c8',
};
const R = {
  skin: ['s0', 's1', 's2', 's3', 's4', 's5'], rag: ['v0', 'v1', 'v2', 'v3'], dark: ['d0', 'd1', 'd2', 'd3', 'd4'],
  flesh: ['k0', 'k1', 'k2', 'k3'], rock: ['t0', 't1', 't2', 't3', 't4'], weed: ['sw0', 'sw1', 'sw2'], coral: ['co0', 'co1', 'co2'],
};
const rampsOf = (P, hex, keys) => shader(P, hex, keys.map((k) => R[k].map((c) => AB[c])));
// Gotas que caen del cuerpo.
const drips = (g, pts, ph) => pts.forEach(([x, y], k) => { const u = (ph + k * 0.37) % 1; g.px(x, y + u * 4, u < 0.5 ? AB.wa1 : AB.wa0); });

// ---------- Ahogado: muerto hinchado de piel verdosa, chaleco podrido, goteando ----------
export function ahogado(P, hex) {
  const W = 32, H = 36, G = H - 2, shade = rampsOf(P, hex, ['skin', 'rag']);
  function draw(o) {
    const g = brush(P, hex, W, H), bob = o.bob || 0, lean = o.lean || 0;
    const hip = [13 + lean, G - 11 + bob], neck = [15 + lean * 4, G - 20 + bob + Math.abs(lean) * 2], head = [17 + lean * 5, G - 23 + bob + lean * 2];
    // Brazo lejano extendido hacia delante.
    const shF = [neck[0] + 1, neck[1] + 1.5], hF = o.handF || [neck[0] + 8, neck[1] + 4];
    const [eF] = ik(shF, hF, 4.5, 4.5, 1);
    g.limb(shF, eF, hF, 2, AB.s2); g.line(hF, [hF[0] + 2, hF[1] + 1], AB.s2);
    // Piernas que arrastran los pies.
    for (const [ph, c, dx] of [[(o.ph || 0) + Math.PI, AB.s2, 1.2], [o.ph || 0, AB.v2, -1]]) {
      const L = stepLeg([hip[0] + dx, hip[1]], G, ph, { stride: o.walk ? 2.5 : 0, lift: o.walk ? 1 : 0, l1: 5.5, l2: 5.5, bend: 1, dx: o.walk ? 0 : dx * 1.4 });
      g.limb(L.hip, L.knee, L.foot, 3, c);
      g.line([L.foot[0] - 1, L.foot[1]], [L.foot[0] + 2, L.foot[1]], AB.s3, 2);
      g.px(L.knee[0] + 1, L.knee[1] + 1, AB.v1); // jirón del pantalón
    }
    // Torso: chaleco andrajoso sobre piel.
    g.poly([[neck[0] - 4, neck[1]], [neck[0] + 3.5, neck[1] + 0.5], [hip[0] + 4, hip[1]], [hip[0] - 4, hip[1]]], AB.s3);
    g.poly([[neck[0] - 4, neck[1]], [neck[0] - 0.5, neck[1] + 1], [hip[0] - 0.5, hip[1] + 3], [hip[0] - 4.5, hip[1] + 2]], AB.v2);
    g.poly([[neck[0] + 2, neck[1] + 1], [neck[0] + 3.5, neck[1] + 0.5], [hip[0] + 4, hip[1] + 2], [hip[0] + 1.5, hip[1] + 3]], AB.v2);
    g.px(hip[0] - 2, hip[1] + 3, AB.v1); g.px(hip[0] + 3, hip[1] + 3.5, AB.v1);
    g.px(neck[0] + 1, neck[1] + 4, AB.k1); g.px(neck[0] + 0, neck[1] + 6, AB.k2); // llaga
    g.line([hip[0] - 4, hip[1]], [hip[0] + 4, hip[1]], AB.v1, 2); // cinturón
    // Cabeza: calva con mechones, ojos blancos, boca abierta.
    const [hx, hy] = head, op = o.open || 0;
    g.blob(hx, hy, 3.6, AB.s3);
    g.blob(hx + 1.5, hy + 2, 2.4, AB.s3);
    g.line([hx - 3, hy - 2], [hx - 4, hy + 3], AB.v1); g.line([hx - 1.5, hy - 3.5], [hx - 3, hy + 1], AB.v0);
    g.px(hx + 1.5, hy - 0.5, AB.e1); g.px(hx + 3, hy - 0.5, AB.e1); g.px(hx + 1.5, hy - 1.2, AB.s1);
    g.rect(hx + 1.5, hy + 2, hx + 4, hy + 3 + op, AB.k0);
    g.px(hx + 2, hy + 2, AB.tf); g.px(hx + 3.5, hy + 3 + op, AB.tf);
    // Brazo cercano.
    const shN = [neck[0] - 1.5, neck[1] + 1.5], hN = o.handN || [neck[0] + 6, neck[1] + 7];
    const [eN] = ik(shN, hN, 4.5, 5, 1);
    g.limb(shN, eN, hN, 3, AB.s3, AB.s4);
    g.blob(hN[0], hN[1], 1.4, AB.s3);
    for (const k of [0, 1]) g.px(hN[0] + 1.5 + k, hN[1] + 1 + k, AB.s2);
    g.blob(shN[0], shN[1], 2, AB.v2); // hombro del chaleco
    drips(g, [[hN[0], hN[1] + 2], [hip[0] - 3, hip[1] + 4], [hF[0] + 1, hF[1] + 2]], o.t || 0);
    // Charco a los pies.
    g.line([hip[0] - 5, G + 1], [hip[0] + 5, G + 1], AB.wa0);
    return shade(g.b);
  }
  const idle = cyc(4, (s, c, i) => draw({ bob: s > 0 ? 0 : 1, lean: 0.15, open: s > 0 ? 1 : 0, t: i / 4, handN: [22, 18 + s], handF: [24, 15 - s] }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.3 + 0.08 * s, open: 1, t: i / 6, handN: [23 + s, 16], handF: [25 - s, 14] }));
  const attack = [
    draw({ lean: -0.1, open: 1, handN: [12, 6], handF: [16, 4] }),
    draw({ lean: -0.2, open: 2, handN: [11, 4], handF: [15, 3] }),
    draw({ lean: 0.5, open: 2, bob: 1, handN: [27, 20], handF: [28, 17] }),
    draw({ lean: 0.35, open: 1, bob: 1, handN: [24, 21], handF: [26, 19] }),
  ];
  return { idle, walk, attack };
}

// ---------- Sanguijuela: gusano oscuro de anillos con boca circular llena de dientes ----------
export function sanguijuela(P, hex) {
  const W = 32, H = 26, G = H - 2, shade = rampsOf(P, hex, ['dark', 'flesh']);
  function draw(o) {
    const g = brush(P, hex, W, H), rear = o.rear || 0, wave = o.wave || 0, lunge = o.lunge || 0;
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const up = Math.max(0, u - 0.4) / 0.6;
      pts.push([3 + u * 18 + lunge * u * u * 5 - up * up * rear * 4, G - 3 - Math.max(0, Math.sin(wave - u * 6)) * 1.5 - up * up * (4 + rear * 10), 2.6 + Math.sin(u * Math.PI) * 1 + u * 0.6]);
    }
    for (let i = 0; i < n; i++) {
      const [x, y, r] = pts[i];
      g.blob(x, y, r, AB.d2);
      g.px(x - 0.5, y - r + 0.5, AB.d4);
      if (i > 0) g.line([x - 0.5, y - r + 0.5], [x - 0.5, y + r - 0.5], AB.d1); // anillos
      g.px(x, y + r - 0.6, AB.k1); // vientre rosado
    }
    // Boca: disco de carne con anillo de dientes, mira hacia delante.
    const [hx, hy, hr] = pts[n - 1], op = o.open || 0;
    g.blob(hx + 1.5, hy, hr + 0.5, AB.d3, 1.15);
    g.blob(hx + 2.5, hy, 1.6 + op * 1.2, AB.k1, 1.3);
    g.blob(hx + 2.8, hy, 0.8 + op * 0.8, AB.k0, 1.3);
    const tr = 1.8 + op * 1.2;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.px(hx + 2.5 + Math.cos(a) * tr * 0.6, hy + Math.sin(a) * tr * 1.1, AB.tf); }
    drips(g, [[hx + 2, hy + 3], [pts[4][0], pts[4][1] + 3]], o.t || 0);
    g.line([pts[0][0], G + 1], [hx, G + 1], AB.wa0);
    return shade(g.b);
  }
  const idle = cyc(4, (s, c, i, ph) => draw({ wave: ph * 0.5, rear: 0.2 + 0.1 * s, open: 0.4 + 0.4 * Math.max(0, s), t: i / 4 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ wave: ph, rear: 0.1, open: 0.3, t: i / 6 }));
  const attack = [
    draw({ rear: 0.7, open: 0.8 }), draw({ rear: 1, open: 1.2 }),
    draw({ rear: 0.1, lunge: 2, open: 1.4 }), draw({ rear: 0.2, lunge: 1, open: 0.6 }),
  ];
  return { idle, walk, attack };
}

// ---------- Sirena de la marea: cola de pez turquesa, algas, tridente de coral brillante ----------
export function sirena(P, hex) {
  const W = 34, H = 40, G = H - 2, shade = rampsOf(P, hex, ['skin', 'weed', 'coral', 'dark']);
  function draw(o) {
    const g = brush(P, hex, W, H), sw = o.sway || 0, lean = o.lean || 0;
    const hip = [14 + lean, G - 10], neck = [15 + lean * 4, G - 21 + Math.abs(lean)], head = [16 + lean * 5, G - 24 + lean * 2];
    // Cola: se apoya enroscada en el suelo y termina en aleta.
    const tail = [hip, [hip[0] - 1 + sw, hip[1] + 4], [hip[0] + 2 + sw, G - 1], [hip[0] - 4, G], [hip[0] - 8 - sw, G - 2]];
    g.tube(tail, 3.4, 1.4, AB.s3);
    for (let i = 1; i < tail.length; i++) g.px(tail[i][0], tail[i][1] - 1, AB.s4); // escamas
    const fin = tail[tail.length - 1];
    g.poly([[fin[0], fin[1]], [fin[0] - 5, fin[1] - 5 + sw], [fin[0] - 3, fin[1]], [fin[0] - 5, fin[1] + 2 - sw * 0.5]], AB.s4);
    g.line([fin[0], fin[1]], [fin[0] - 4.5, fin[1] - 4.5 + sw], AB.s5);
    // Pelo largo detrás.
    g.poly([[head[0] - 3, head[1] - 2], [head[0] + 1, head[1] - 3], [neck[0] - 1, neck[1] + 4], [neck[0] - 4 - sw, neck[1] + 10], [neck[0] - 6 - sw, neck[1] + 5]], AB.d2);
    // Brazo lejano con el tridente.
    const shF = [neck[0] + 1.5, neck[1] + 1.5], hF = o.handF || [neck[0] + 6, neck[1] + 6];
    const [eF] = ik(shF, hF, 4, 4.5, 1);
    const ta = o.trident ?? 0.05, d = [Math.sin(ta), -Math.cos(ta)];
    const butt = [hF[0] - d[0] * 9, hF[1] - d[1] * 9], top = [hF[0] + d[0] * 14, hF[1] + d[1] * 14];
    g.line(butt, top, AB.co1); g.px(butt[0], butt[1], AB.co2);
    const n = [-d[1], d[0]];
    for (const k of [-2, 0, 2]) g.line([top[0] + n[0] * k, top[1] + n[1] * k], [top[0] + n[0] * k + d[0] * 4, top[1] + n[1] * k + d[1] * 4], AB.e0);
    g.line([top[0] - n[0] * 2.5, top[1] - n[1] * 2.5], [top[0] + n[0] * 2.5, top[1] + n[1] * 2.5], AB.wa1);
    if (o.glow > 0.5) { g.px(top[0] + d[0] * 2, top[1] + d[1] * 2, AB.e1); g.px(top[0] + d[0] * 5, top[1] + d[1] * 5, AB.wa2); }
    g.limb(shF, eF, hF, 2, AB.s2);
    // Torso y faldón de algas.
    g.poly([[neck[0] - 3, neck[1]], [neck[0] + 3, neck[1]], [hip[0] + 3, hip[1]], [hip[0] - 3, hip[1]]], AB.s3);
    for (let k = 0; k < 5; k++) { const x = hip[0] - 4 + k * 2; g.line([x, hip[1] - 2], [x - 1 - sw * 0.5, hip[1] + 4 + (k % 2) * 2], k % 2 ? AB.sw1 : AB.sw2); }
    g.line([neck[0] - 3, neck[1] + 3], [neck[0] + 3, neck[1] + 3], AB.sw1); // top de algas
    g.px(neck[0], neck[1] + 1, AB.co2); // collar de coral
    // Cabeza: aletas por orejas, ojos brillantes.
    const [hx, hy] = head;
    g.blob(hx, hy, 3.2, AB.s3);
    g.poly([[hx - 1, hy - 1], [hx - 4, hy - 4], [hx - 2, hy + 1]], AB.s4);
    g.px(hx + 1.5, hy - 0.3, AB.e0); g.px(hx + 2.2, hy - 0.3, AB.e1);
    g.px(hx + 2, hy + 2, AB.k2);
    g.poly([[hx - 3, hy - 2], [hx + 2, hy - 3.5], [hx + 3, hy - 2], [hx - 1, hy - 1]], AB.d3); // flequillo
    // Brazo cercano.
    const shN = [neck[0] - 1.5, neck[1] + 1.5], hN = o.handN || [neck[0] + 2, neck[1] + 9];
    const [eN] = ik(shN, hN, 4, 4.5, 1);
    g.limb(shN, eN, hN, 2, AB.s4, AB.s5);
    if (o.orb) { g.blob(hN[0] + 1, hN[1], 1.5 + o.orb, AB.wa1); g.px(hN[0] + 1, hN[1], AB.e1); }
    g.line([hip[0] - 6, G + 1], [hip[0] + 6, G + 1], AB.wa0);
    return shade(g.b);
  }
  const idle = cyc(4, (s) => draw({ sway: s, trident: 0.05 + 0.03 * s, glow: 0.3 + 0.3 * s }));
  const walk = cyc(6, (s, c) => draw({ sway: s * 2, lean: 0.15, trident: 0.2 + 0.05 * s, glow: 0.3 }));
  const attack = [
    draw({ sway: 0, lean: -0.1, trident: -0.3, glow: 1, handN: [13, 10], orb: 0.5 }),
    draw({ sway: -1, lean: -0.15, trident: -0.4, glow: 1.5, handN: [12, 8], orb: 1 }),
    draw({ sway: 1, lean: 0.25, trident: 0.9, glow: 1.5, handF: [24, 16], handN: [26, 17], orb: 1.5 }),
    draw({ sway: 0.5, lean: 0.15, trident: 0.4, glow: 0.6 }),
  ];
  return { idle, walk, attack };
}

// ---------- Cangrejo de roca: caparazón de piedra con púas, pinzas enormes y ojos turquesa ----------
export function cangrejo(P, hex) {
  const W = 54, H = 40, G = H - 2, cx = 24, shade = rampsOf(P, hex, ['rock']);
  function claw(g, base, tip, open, near) {
    const c = near ? AB.t3 : AB.t1, dk = near ? AB.t1 : AB.t0;
    const mid = [lerp(base[0], tip[0], 0.45), Math.min(base[1], tip[1]) - 2];
    g.line(base, mid, dk, 3); g.line(mid, [tip[0] - 2, tip[1]], dk, 3);
    g.line(base, mid, c, 2); g.line(mid, [tip[0] - 2, tip[1]], c, 2);
    // Pinza: palma redonda, dedo fijo abajo y dedo móvil arriba, con hueco entre ellos.
    g.blob(tip[0] - 1, tip[1], 2.8, c, 0.9);
    g.poly([[tip[0], tip[1] - 2], [tip[0] + 5, tip[1] - 3 - open * 1.5], [tip[0] + 5.5, tip[1] - 2 - open * 1.5], [tip[0] + 1, tip[1] - 0.5]], c);
    g.poly([[tip[0], tip[1] + 0.5], [tip[0] + 6, tip[1] + 0.5 + open * 0.6], [tip[0] + 5.5, tip[1] + 2 + open * 0.6], [tip[0], tip[1] + 2.5]], near ? AB.t2 : AB.t1);
    g.px(tip[0] + 5, tip[1] - 3 - open * 1.5, AB.t4);
    if (near) g.line([tip[0] - 2, tip[1] - 2], [tip[0] + 1, tip[1] - 2.5], AB.t4);
  }
  function draw(o) {
    const g = brush(P, hex, W, H), ph = o.ph || 0, bob = o.bob || 0, up = o.clawUp || 0;
    const by = G - 11 + bob;
    // Patas (cuatro por lado, en abanico).
    for (const near of [0, 1]) for (let k = 0; k < 4; k++) {
      const a = ph + k * 1.5 + near * Math.PI, sw = o.walk ? Math.sin(a) * 2.5 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 2 : 0;
      const side = k < 2 ? -1 : 1, base = [cx - 5 + k * 3.5, by + 1];
      const foot = [cx + side * (14 + (k % 2 ? 0 : 5)) + sw + near * 2, G - lift - (near ? 0 : 2)];
      const kn = [lerp(base[0], foot[0], 0.7), by - 5 - near + (k % 2 ? 1 : 0)];
      g.line(base, kn, near ? AB.t2 : AB.t1, 2); g.line(kn, foot, near ? AB.t2 : AB.t1, 2);
      g.px(kn[0], kn[1], near ? AB.t3 : AB.t2);
    }
    // Pinza lejana.
    claw(g, [cx + 8, by - 1], [cx + 17 + (o.reach || 0), by - 4 - up * 8 + (o.snap ? 9 : 0)], o.open || 0, 0);
    // Caparazón: roca con púas y percebes.
    g.blob(cx, by, 12, AB.t2, 0.5);
    g.blob(cx - 2, by - 1.5, 9, AB.t3, 0.45);
    g.poly([[cx - 6, by - 4], [cx - 3, by - 11], [cx + 1, by - 6], [cx + 3, by - 10], [cx + 6, by - 4]], AB.t3);
    for (const [x, y] of [[-9, -2], [-5, -6], [4, -6], [8, -3], [-1, -8]]) g.poly([[cx + x - 1, by + y + 1], [cx + x, by + y - 2.5], [cx + x + 1.2, by + y + 1]], AB.t4);
    for (const [x, y] of [[-6, 0], [3, -2], [7, 1]]) { g.blob(cx + x, by + y, 1, AB.t1); g.px(cx + x, by + y, AB.wa0); }
    g.line([cx - 10, by + 3], [cx + 10, by + 3], AB.t1);
    // Ojos con brillo.
    for (const s of [0, 3]) { g.line([cx + 7 + s, by - 4], [cx + 7 + s, by - 7], AB.t2); g.blob(cx + 7 + s, by - 7.5, 1, AB.e0); g.px(cx + 7 + s, by - 8, AB.e1); }
    // Pinza cercana, más grande.
    claw(g, [cx + 7, by + 2], [cx + 19 + (o.reach || 0), by - 1 - up * 9 + (o.snap ? 10 : 0)], o.open || 0, 1);
    if (o.splash) for (const [x, y] of [[cx + 22, G - 2], [cx + 25, G - 4], [cx + 20, G - 5], [cx + 27, G - 1]]) g.px(x, y, AB.wa1);
    return shade(g.b);
  }
  const idle = cyc(4, (s) => draw({ bob: s > 0 ? 0 : 0.6, open: Math.max(0, s) * 1.5, clawUp: 0.1 + 0.1 * s }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: i % 2 ? 0.6 : 0, open: 0.5, clawUp: 0.15 }));
  const attack = [
    draw({ clawUp: 0.8, open: 2, bob: -0.5 }), draw({ clawUp: 1, open: 3, bob: -1 }),
    draw({ clawUp: 1, snap: 1, reach: 3, open: 0, bob: 1, splash: 1 }), draw({ clawUp: 0.3, reach: 1, open: 1, bob: 0.5 }),
  ];
  return { idle, walk, attack };
}

// ---------- Leviatán de la Marea (jefe): bestia marina con cuernos de coral, fauces enormes y aletas ----------
export function leviatan(P, hex) {
  const W = 72, H = 62, G = H - 2, cx = 36, shade = rampsOf(P, hex, ['skin', 'coral', 'flesh', 'rock']);
  function draw(o) {
    const g = brush(P, hex, W, H), br = o.breath || 0, op = o.open || 0, up = o.armsUp || 0, t = o.t || 0;
    const hipY = G - 13 + (o.bob || 0), shY = hipY - 15 + br;
    // Aletas dorsales detrás de los hombros.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const bx = cx + s * (8 + k * 4), by = shY - 2 + k * 3;
      g.poly([[bx, by + 3], [bx + s * (5 + k), by - 6 + k * 2], [bx + s * (3 + k), by + 4]], k % 2 ? AB.s2 : AB.s3);
    }
    // Piernas cortas y anchas.
    for (const s of [-1, 1]) {
      const lift = (o.step || [0, 0])[s < 0 ? 0 : 1];
      const hip = [cx + s * 7, hipY], knee = [cx + s * 11, hipY + 6 - lift * 2], foot = [cx + s * 10, G - lift * 3];
      g.limb(hip, knee, foot, 6, AB.s2);
      g.blob(hip[0], hip[1], 5, AB.s3);
      for (const k of [-2, 0, 2]) g.line([foot[0] + k, foot[1]], [foot[0] + k + s, foot[1] + 1.5], AB.tf);
    }
    // Cola gruesa detrás que asoma.
    g.tube([[cx + 4, hipY + 2], [cx + 14, G - 2], [cx + 22, G - 4 + Math.sin(t) * 2], [cx + 27, G - 9 + Math.sin(t) * 3]], 4, 1.5, AB.s2);
    // Cuerpo: torso enorme con vientre claro y escamas.
    g.blob(cx, shY + 9, 14, AB.s3, 0.95);
    g.blob(cx, shY + 12, 8.5, AB.s4, 1);
    for (let k = 0; k < 4; k++) g.line([cx - 6 + k * 0.5, shY + 7 + k * 3], [cx + 6 - k * 0.5, shY + 7 + k * 3], AB.s3);
    for (const [x, y] of [[-10, 4], [-12, 9], [9, 3], [11, 10], [-7, 0], [6, 0]]) { g.blob(cx + x, shY + y, 1.2, AB.t2); g.px(cx + x, shY + y - 0.5, AB.t4); }
    // Brazos con garras palmeadas.
    for (const s of [-1, 1]) {
      const sh = [cx + s * 12, shY + 3];
      const hand = up ? [cx + s * (18 + up * 3), shY - 8 * up + (o.slam ? 26 : 0)] : [cx + s * 19, hipY + 4 + (o.swing || 0) * s];
      const el = up ? [cx + s * 20, shY + 2 + (o.slam ? 8 : 0)] : [cx + s * 19, shY + 10];
      g.limb(sh, el, hand, 5, AB.s3, AB.s4);
      g.blob(sh[0], sh[1], 4.5, AB.s3);
      g.blob(hand[0], hand[1], 3, AB.s3);
      g.poly([[hand[0] - 3, hand[1]], [hand[0] + s * 1, hand[1] + 5 * (up && !o.slam ? -1 : 1)], [hand[0] + 3, hand[1]]], AB.s4);
      for (const k of [-2, 0, 2]) g.px(hand[0] + k, hand[1] + (up && !o.slam ? -5 : 5), AB.tf);
    }
    // Cabeza: cuernos de coral, ojos brillantes, fauces con dientes.
    const hy = shY - 3 + br * 0.5;
    for (const s of [-1, 1]) {
      const b = [cx + s * 6, hy - 6];
      g.tube([b, [b[0] + s * 3, b[1] - 6], [b[0] + s * 5, b[1] - 11]], 1.6, 0.8, AB.co1);
      g.line([b[0] + s * 3, b[1] - 6], [b[0] + s * 7, b[1] - 8], AB.co1);
      g.line([b[0] + s * 1.5, b[1] - 3], [b[0] - s * 1, b[1] - 7], AB.co1);
      g.px(b[0] + s * 5, b[1] - 11, AB.co2); g.px(b[0] + s * 7, b[1] - 8, AB.co2);
    }
    g.blob(cx, hy, 9, AB.s3, 0.85);
    g.poly([[cx - 2, hy - 8], [cx, hy - 12], [cx + 2, hy - 8]], AB.s4); // cresta
    // Boca: se abre hacia abajo.
    g.poly([[cx - 8, hy + 1], [cx + 8, hy + 1], [cx + 6, hy + 5 + op * 4], [cx - 6, hy + 5 + op * 4]], AB.k0);
    g.blob(cx, hy + 3 + op * 2, 2.5 + op, AB.k1, 0.6); // lengua
    for (let k = -3; k <= 3; k++) { g.line([cx + k * 2.2, hy + 1], [cx + k * 2.2, hy + 2.5], AB.tf); g.px(cx + k * 2.2 + 1, hy + 4 + op * 4, AB.tf); }
    g.poly([[cx - 8, hy + 5 + op * 4], [cx + 8, hy + 5 + op * 4], [cx + 5, hy + 7 + op * 4], [cx - 5, hy + 7 + op * 4]], AB.s3); // mandíbula
    for (const s of [-1, 1]) { g.blob(cx + s * 4.5, hy - 3, 1.5, AB.e0); g.px(cx + s * 4.5, hy - 3.5, AB.e1); g.line([cx + s * 2.5, hy - 5], [cx + s * 6.5, hy - 5.5], AB.s2); }
    // Agua que chorrea.
    drips(g, [[cx - 10, hy + 6], [cx + 9, hy + 7], [cx - 15, shY + 14], [cx + 16, shY + 13], [cx - 3, hy + 9 + op * 4]], t / (Math.PI * 2));
    if (o.splash) for (let k = 0; k < 9; k++) { const x = cx - 22 + k * 5.5; g.blob(x, G - 1 - (k % 3), 1.4, k % 2 ? AB.wa1 : AB.wa2); }
    return shade(g.b);
  }
  const idle = cyc(6, (s, c, i, ph) => draw({ breath: s > 0 ? 0 : 1, open: 0.3 + 0.3 * Math.max(0, s), t: ph }));
  const walk = cyc(6, (s, c, i, ph) => draw({ step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, swing: s * 2, open: 0.4, t: ph * 2 }));
  const attack = [
    draw({ armsUp: 0.7, open: 1, t: 0 }), draw({ armsUp: 1, open: 1.5, breath: -1, t: 1 }),
    draw({ armsUp: 1, slam: 1, open: 1.2, bob: 2, splash: 1, t: 2 }), draw({ open: 0.6, bob: 1, t: 3 }),
  ];
  const cast = cyc(4, (s, c, i, ph) => draw({ armsUp: 0.5, open: 1.6 + 0.3 * s, breath: -1, t: ph, splash: i % 2 }));
  return { idle, walk, attack, cast };
}
