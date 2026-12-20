// Bestiario de la Colmena de Ceniza pintado con Codixel desde su hoja de referencia:
// Obrera de ceniza, Chispa alada, Escupidor, Mantis carapacho y la Reina de la Colmena (jefe).
// Insectos de caparazón negro con grietas de brasa. Miran a la derecha.
import { brush, shader, cyc, lerp, ik } from './comun.mjs';

const CZ = {
  c0: '#0c0a0c', c1: '#1a1618', c2: '#2a2426', c3: '#3e3634', c4: '#564a44', c5: '#74645a',
  l0: '#5a1206', l1: '#a02a0a', l2: '#e0601a', l3: '#ffa030', l4: '#ffe080',
  w0: '#6a3a1a', w1: '#b0702a', w2: '#f0b050', w3: '#fff0b0',
};
const ramps = (P, hex) => shader(P, hex, [['c0', 'c1', 'c2', 'c3', 'c4', 'c5'].map((k) => CZ[k])]);

// Pata de insecto: muslo hacia arriba y afuera, tibia hasta el suelo.
function bugLeg(g, base, foot, up, c, w = 1) {
  const knee = [lerp(base[0], foot[0], 0.45), Math.min(base[1], foot[1]) - up];
  g.line(base, knee, c, w); g.line(knee, foot, c, 1);
  return knee;
}
// Grieta de brasa: zigzag corto.
function crack(g, x, y, k, t = 0) {
  const c = k > 0.66 ? CZ.l3 : k > 0.33 ? CZ.l2 : CZ.l1;
  g.px(x, y, c); g.px(x + 1, y + (t % 2 ? 1 : 0), c); if (k > 0.5) g.px(x - 1, y - 1, CZ.l1);
}

// ---------- Obrera de ceniza: araña de caparazón negro con grietas de brasa ----------
export function obrera(P, hex) {
  const W = 42, H = 28, G = H - 2, shade = ramps(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), ph = o.ph || 0, rear = o.rear || 0, bob = o.bob || 0;
    const ab = [13, G - 10 + bob], th = [22 + (o.lunge || 0), G - 9 + bob - rear * 2], hd = [27 + (o.lunge || 0) * 1.3, G - 8 + bob - rear * 3];
    // Patas lejanas.
    for (let k = 0; k < 4; k++) {
      const a = ph + k * 1.6, sw = o.walk ? Math.sin(a) * 2 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 2 : 0;
      bugLeg(g, [th[0] - 2 + k * 1.5, th[1] - 1], [th[0] - 12 + k * 7 + sw + (k === 3 ? rear * 4 : 0), G - 2 - lift - (k === 3 ? rear * 5 : 0)], 7, CZ.c2, 2);
    }
    // Patas cercanas.
    for (let k = 0; k < 4; k++) {
      const a = ph + k * 1.6 + Math.PI, sw = o.walk ? Math.sin(a) * 2.5 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 2.5 : 0;
      const front = k === 3;
      const kn = bugLeg(g, [th[0] - 3 + k * 2, th[1] + 1], [th[0] - 16 + k * 9.5 + sw + (front ? rear * 4 : 0), G - lift - (front ? rear * 6 : 0)], 6, CZ.c4, 2);
      g.px(kn[0], kn[1], CZ.l2);
    }
    // Abdomen grande con grietas.
    g.blob(ab[0], ab[1], 6.5, CZ.c2, 0.85);
    g.blob(ab[0] - 1, ab[1] - 2, 4, CZ.c3, 0.8);
    const gl = o.glow ?? 0.6;
    crack(g, ab[0] - 3, ab[1] - 2, gl); crack(g, ab[0] + 1, ab[1] - 3, gl * 0.8, 1); crack(g, ab[0] - 1, ab[1] + 1, gl, 1); crack(g, ab[0] + 3, ab[1], gl * 0.7); crack(g, ab[0] - 5, ab[1] + 1, gl * 0.5);
    // Tórax y cabeza.
    g.blob(th[0], th[1], 3.8, CZ.c3, 0.85);
    g.blob(hd[0], hd[1], 2.8, CZ.c2);
    for (const [x, y] of [[hd[0] + 1, hd[1] - 1], [hd[0] + 2, hd[1]], [hd[0], hd[1] - 1.5]]) g.px(x, y, CZ.l3);
    g.px(hd[0] + 2, hd[1] - 1, CZ.l4);
    // Quelíceros.
    const op = o.open || 0;
    g.line([hd[0] + 2, hd[1] + 1], [hd[0] + 3.5, hd[1] + 3 + op], CZ.l1); g.line([hd[0] + 1, hd[1] + 1.5], [hd[0] + 2, hd[1] + 3.5 - op * 0.5], CZ.c4);
    // Ascuas en el suelo.
    for (const [x, c] of o.embers || []) g.px(x, G + 1, c);
    return shade(g.b);
  }
  const idle = cyc(4, (s, c) => draw({ ph: 0, bob: s > 0 ? 0 : 0.6, glow: 0.5 + 0.4 * s, embers: [[8, CZ.l1], [15, CZ.l2]] }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph: ph, walk: 1, bob: i % 2 ? 0.5 : 0, glow: 0.6, embers: [[6 + i * 2, CZ.l1]] }));
  const attack = [
    draw({ rear: 0.6, glow: 0.8, open: 0.5 }),
    draw({ rear: 1, glow: 1, open: 1 }),
    draw({ rear: 0, lunge: 3, glow: 1, open: 1.5, bob: 1 }),
    draw({ rear: 0.2, lunge: 1, glow: 0.7, open: 0.3 }),
  ];
  return { idle, walk, attack };
}

// ---------- Chispa alada: avispa de brasa que vuela, alas de fuego ----------
export function chispa(P, hex) {
  const W = 30, H = 30, G = H - 1, shade = ramps(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), y0 = G - 14 + (o.hover || 0), fl = o.flap || 0;
    const th = [15 + (o.dash || 0), y0], ab = [th[0] - 5, th[1] + 3 + (o.sting || 0) * 2];
    // Ala lejana.
    const wing = (root, up, c1, c2) => {
      const tip = [root[0] - 3, root[1] - 7 * up], back = [root[0] - 7, root[1] - 3 * up];
      g.poly([root, [root[0] + 1, root[1] - 4 * up], tip, back], c1);
      g.line(root, tip, c2); g.line(root, back, c2);
      g.px(tip[0] + 0.5, tip[1] + 1, CZ.w3);
    };
    wing([th[0] - 1, th[1] - 1], 0.4 + fl * 0.6, CZ.w0, CZ.w1);
    // Abdomen a rayas de brasa con aguijón.
    g.blob(ab[0], ab[1], 3.6, CZ.c2, 1.1);
    for (const d of [-1.5, 0.5, 2.5]) g.line([ab[0] - 3 + d * 0.3, ab[1] + d - 0.5], [ab[0] + 2 + d * 0.3, ab[1] + d - 1.5], CZ.l2);
    g.px(ab[0] - 1, ab[1] - 1, CZ.l3);
    g.line([ab[0] - 3, ab[1] + 3], [ab[0] - 4 - (o.sting || 0), ab[1] + 5 + (o.sting || 0) * 2], CZ.l3);
    // Tórax y cabeza con ojos encendidos.
    g.blob(th[0], th[1], 2.6, CZ.c3);
    g.blob(th[0] + 3.5, th[1] - 1, 2.2, CZ.c2);
    g.px(th[0] + 4, th[1] - 1.5, CZ.l3); g.px(th[0] + 4.5, th[1] - 2, CZ.l4);
    g.line([th[0] + 4, th[1] - 3], [th[0] + 6, th[1] - 6], CZ.c4); // antena
    // Patas colgando.
    for (const k of [-1, 0, 1]) g.line([th[0] + k, th[1] + 2], [th[0] + k * 1.5 + 1, th[1] + 5], CZ.c1);
    // Ala cercana, brillante.
    wing([th[0], th[1] - 1], 0.3 + fl * 0.7, CZ.w1, CZ.w2);
    // Chispas que caen.
    for (const [x, y, c] of o.sparks || []) g.px(x, y, c);
    return shade(g.b);
  }
  const sp = (i) => [[10 + ((i * 3) % 7), G - 8 + (i % 3) * 2, CZ.l3], [13 + ((i * 5) % 5), G - 4 + (i % 2) * 2, CZ.l2]];
  // Aleteo: alas arriba y abajo en cada fotograma, el cuerpo flota.
  const idle = cyc(4, (s, c, i) => draw({ flap: i % 2 ? 1 : -0.6, hover: s * 1.5, sparks: sp(i) }));
  const walk = cyc(6, (s, c, i) => draw({ flap: i % 2 ? 1 : -0.6, hover: s * 1.5, dash: 1, sparks: sp(i) }));
  const attack = [
    draw({ flap: 1, hover: -2, sting: 0.5 }),
    draw({ flap: -0.6, hover: -3, sting: 1 }),
    draw({ flap: 1, hover: 1, dash: 4, sting: 1.5, sparks: sp(2) }),
    draw({ flap: -0.6, hover: 0, dash: 2, sting: 0.5 }),
  ];
  return { idle, walk, attack };
}

// ---------- Escupidor: escarabajo con cuerno y vientre de lava que escupe fuego ----------
export function escupidor(P, hex) {
  const W = 38, H = 28, G = H - 2, shade = ramps(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), ph = o.ph || 0, bob = o.bob || 0, pf = o.puff || 0;
    const body = [15, G - 8 + bob - pf * 0.5], hd = [25, G - 7 + bob - (o.rear || 0) * 2];
    // Patas lejanas.
    for (let k = 0; k < 3; k++) {
      const a = ph + k * 2.1, sw = o.walk ? Math.sin(a) * 2 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 1.5 : 0;
      bugLeg(g, [body[0] - 3 + k * 5, body[1] + 2], [body[0] - 3 + k * 6 + sw, G - 2 - lift], 2, CZ.c1, 2);
    }
    // Vientre de lava que se hincha antes de escupir.
    g.blob(body[0], body[1] + 3, 6 + pf * 1.2, CZ.l1, 0.7);
    g.blob(body[0] + 1, body[1] + 4, 4 + pf, CZ.l2, 0.6);
    g.blob(body[0] + 1, body[1] + 4.5, 2 + pf, CZ.l3, 0.5);
    // Élitros.
    g.blob(body[0], body[1], 7.5, CZ.c2, 0.75);
    g.blob(body[0] - 1, body[1] - 1.5, 5, CZ.c3, 0.7);
    g.line([body[0] - 7, body[1]], [body[0] + 6, body[1] - 1], CZ.c1);
    const gl = o.glow ?? 0.5;
    crack(g, body[0] - 3, body[1] - 3, gl); crack(g, body[0] + 2, body[1] - 4, gl, 1); crack(g, body[0] - 5, body[1] + 1, gl * 0.7);
    // Cabeza con cuerno curvo.
    g.blob(hd[0], hd[1], 3.4, CZ.c2);
    g.tube([[hd[0], hd[1] - 2], [hd[0] + 2, hd[1] - 5], [hd[0] + 4, hd[1] - 7], [hd[0] + 4.5, hd[1] - 9]], 1.6, 0.6, CZ.c4);
    g.px(hd[0] + 1.5, hd[1] - 0.5, CZ.l3); g.px(hd[0] + 2, hd[1] - 1, CZ.l4);
    // Boca y escupitajo.
    const sp = o.spit || 0;
    g.blob(hd[0] + 3, hd[1] + 1.5, 1 + sp * 0.8, sp ? CZ.l3 : CZ.l1);
    if (sp) for (let k = 0; k < 4; k++) g.blob(hd[0] + 5 + k * 2.4 * sp, hd[1] + 1 - k * 0.6, 2 - k * 0.35, k < 2 ? CZ.l4 : CZ.l2);
    // Patas cercanas.
    for (let k = 0; k < 3; k++) {
      const a = ph + k * 2.1 + Math.PI, sw = o.walk ? Math.sin(a) * 2.5 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 2 : 0;
      bugLeg(g, [body[0] - 4 + k * 5, body[1] + 3], [body[0] - 6 + k * 7 + sw, G - lift], 3, CZ.c3, 2);
    }
    return shade(g.b);
  }
  const idle = cyc(4, (s) => draw({ glow: 0.5 + 0.4 * s, puff: 0.2 + 0.2 * s }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: i % 2 ? 0.5 : 0, glow: 0.6 }));
  const attack = [
    draw({ puff: 1, rear: 0.5, glow: 0.9 }),
    draw({ puff: 1.6, rear: 1, glow: 1 }),
    draw({ puff: 0.3, rear: 0, spit: 1, glow: 1 }),
    draw({ puff: 0, rear: 0, spit: 0.5, glow: 0.6 }),
  ];
  return { idle, walk, attack };
}

// ---------- Mantis carapacho: mantis de caparazón negro con guadañas de brasa ----------
export function mantis(P, hex) {
  const W = 48, H = 44, G = H - 2, shade = ramps(P, hex);
  function scythe(g, el, a, len, glow) {
    // Antebrazo con guadaña: a = ángulo (0 abajo, + adelante).
    const d = [Math.sin(a), Math.cos(a)], tip = [el[0] + d[0] * len, el[1] + d[1] * len];
    g.line(el, tip, CZ.c3, 2);
    const blade = [[el[0] + d[0] * 2, el[1] + d[1] * 2], [tip[0] + d[1] * 1.5, tip[1] - d[0] * 1.5], [tip[0] - d[0] * 2 - d[1] * 1, tip[1] - d[1] * 2 + d[0] * 1]];
    g.poly(blade, CZ.l1);
    g.line(blade[0], blade[1], glow > 0.5 ? CZ.l4 : CZ.l3);
    g.px(tip[0], tip[1], CZ.l2);
    return tip;
  }
  function draw(o) {
    const g = brush(P, hex, W, H), ph = o.ph || 0, bob = o.bob || 0, rear = o.rear || 0;
    const ab = [12, G - 12 + bob], th = [24 + (o.lunge || 0), G - 16 + bob - rear * 2];
    const neck = [th[0] + 3, th[1] - 8 - rear * 2], hd = [neck[0] + 2, neck[1] - 3];
    // Patas traseras (cuatro, largas).
    for (let k = 0; k < 2; k++) for (const near of [0, 1]) {
      const a = ph + k * Math.PI + near * Math.PI * 0.5, sw = o.walk ? Math.sin(a) * 3 : 0, lift = o.walk ? Math.max(0, Math.cos(a)) * 2 : 0;
      const kn = bugLeg(g, [th[0] - 3 + k * 2, th[1] + 2], [th[0] - 12 + k * 12 + sw + near * 2, G - lift - (near ? 0 : 1)], 6, near ? CZ.c3 : CZ.c1, near ? 2 : 1);
      if (near) g.px(kn[0], kn[1] - 1, CZ.l2);
    }
    // Abdomen alargado con alas plegadas.
    g.tube([[th[0] - 2, th[1]], [ab[0] + 3, ab[1] - 1], [ab[0] - 4, ab[1] + 2]], 3.6, 5, CZ.c2);
    g.poly([[th[0] - 1, th[1] - 3], [ab[0] - 6, ab[1] - 1], [ab[0] - 3, ab[1] + 2], [th[0] - 2, th[1]]], CZ.c3);
    const gl = o.glow ?? 0.5;
    for (let k = 0; k < 4; k++) crack(g, ab[0] - 3 + k * 3, ab[1] + 2 - k * 0.6, gl * (0.5 + k * 0.15), k);
    // Tórax erguido.
    g.tube([th, neck], 2.6, 2, CZ.c3);
    // Guadaña lejana.
    const shF = [neck[0] + 1, neck[1] + 3];
    const elF = [shF[0] + 3 + (o.reach || 0), shF[1] + 2 - (o.raise || 0) * 6];
    g.line(shF, elF, CZ.c1, 2);
    scythe(g, elF, o.aF ?? 2.8, 8, gl);
    // Cabeza triangular, ojos de brasa y antenas.
    g.poly([[hd[0] - 2.5, hd[1] - 1.5], [hd[0] + 3, hd[1] - 1.5], [hd[0] + 1, hd[1] + 3]], CZ.c3);
    g.blob(hd[0] - 1.5, hd[1] - 1.5, 1.4, CZ.l3); g.blob(hd[0] + 2.5, hd[1] - 1.5, 1.4, CZ.l3);
    g.px(hd[0] - 1.5, hd[1] - 2, CZ.l4); g.px(hd[0] + 2.5, hd[1] - 2, CZ.l4);
    g.line([hd[0] - 1, hd[1] - 3], [hd[0] - 3, hd[1] - 9], CZ.c4); g.line([hd[0] + 1.5, hd[1] - 3], [hd[0] + 3.5, hd[1] - 9], CZ.c4);
    // Guadaña cercana.
    const shN = [neck[0], neck[1] + 3];
    const elN = [shN[0] + 4 + (o.reach || 0), shN[1] + 3 - (o.raise || 0) * 7];
    g.line(shN, elN, CZ.c4, 2);
    scythe(g, elN, o.aN ?? 2.6, 10, gl);
    return shade(g.b);
  }
  const idle = cyc(4, (s) => draw({ bob: s > 0 ? 0 : 0.6, glow: 0.5 + 0.3 * s, aN: 2.6 + 0.1 * s, aF: 2.8 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: i % 2 ? 0.6 : 0, glow: 0.6, aN: 2.5 + s * 0.15, aF: 2.8 - s * 0.15 }));
  const attack = [
    draw({ rear: 0.5, raise: 0.8, aN: 3.4, aF: 3.5, glow: 0.9 }),
    draw({ rear: 1, raise: 1, aN: 3.8, aF: 3.9, glow: 1 }),
    draw({ rear: 0, lunge: 4, reach: 3, aN: 1.4, aF: 1.6, glow: 1, bob: 1 }),
    draw({ rear: 0, lunge: 2, reach: 1, aN: 1.9, aF: 2.2, glow: 0.7 }),
  ];
  return { idle, walk, attack };
}

// ---------- Reina de la Colmena (jefe): soberana alada con corona de cuernos y abdomen de lava ----------
export function reina(P, hex) {
  const W = 72, H = 62, G = H - 2, cx = 36, shade = ramps(P, hex);
  function draw(o) {
    const g = brush(P, hex, W, H), br = o.breath || 0, fl = o.flap || 0, gl = o.glow ?? 0.6, up = o.armsUp || 0;
    const ab = [cx, G - 12 + (o.bob || 0)], th = [cx, G - 26 + br + (o.bob || 0)], hd = [cx, th[1] - 9];
    // Alas: dos pares de membrana con venas de brasa.
    for (const s of [-1, 1]) {
      for (const [len, dy, c] of [[26, -6, CZ.w0], [20, 6, CZ.w0]]) {
        const root = [cx + s * 6, th[1] - 2];
        const tip = [cx + s * len, th[1] + dy - 12 * fl], low = [cx + s * (len - 6), th[1] + dy + 8 - 6 * fl];
        g.poly([root, [cx + s * (len * 0.6), th[1] + dy - 15 * fl - 4], tip, low], c);
        g.line(root, tip, CZ.w1); g.line(root, low, CZ.w1);
        g.line([lerp(root[0], tip[0], 0.5), lerp(root[1], tip[1], 0.5)], low, CZ.l1);
        g.px(tip[0], tip[1], CZ.w2);
        // Agujeros quemados en la membrana.
        g.px(lerp(root[0], tip[0], 0.7), lerp(root[1], low[1], 0.4), CZ.c1);
      }
    }
    // Patas (tres pares) apoyadas en el suelo.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const lift = (o.step || [0, 0])[(k + (s > 0 ? 1 : 0)) % 2] * 3;
      const base = [cx + s * 5, th[1] + 4 + k * 2], foot = [cx + s * (16 + k * 3), G - lift];
      const kn = [cx + s * (13 + k * 3), G - 12 + k * 2 - lift];
      g.line(base, kn, CZ.c1, 2); g.line(kn, foot, CZ.c2, 1);
      g.px(foot[0] + s, foot[1], CZ.l2);
    }
    // Abdomen grande de lava, segmentado.
    g.blob(ab[0], ab[1], 10, CZ.c2, 0.8);
    for (let k = 0; k < 4; k++) g.blob(ab[0], ab[1] - 4 + k * 3, 8 - k * 1.2, k % 2 ? CZ.l1 : CZ.l2, 0.35);
    g.blob(ab[0], ab[1] - 1, 4 * gl + 1, CZ.l3, 0.6);
    g.blob(ab[0], ab[1] - 1, 2 * gl, CZ.l4, 0.6);
    for (const x of [-8, -4, 4, 8]) g.line([ab[0] + x, ab[1] - 6], [ab[0] + x * 1.1, ab[1] + 6], CZ.c1);
    // Tórax acorazado con vetas.
    g.blob(th[0], th[1], 7, CZ.c3, 1);
    g.poly([[th[0] - 6, th[1] - 3], [th[0] + 6, th[1] - 3], [th[0] + 3, th[1] + 6], [th[0] - 3, th[1] + 6]], CZ.c4);
    g.line([th[0], th[1] - 3], [th[0], th[1] + 6], CZ.l2);
    crack(g, th[0] - 3, th[1] + 1, gl); crack(g, th[0] + 2, th[1] + 2, gl, 1);
    // Brazos con guadañas.
    for (const s of [-1, 1]) {
      const sh = [th[0] + s * 6, th[1] - 2];
      const el = [sh[0] + s * 6, sh[1] + 4 - up * 10];
      const tip = up ? [el[0] + s * 4, el[1] - 9 + (o.slam ? 22 : 0)] : [el[0] - s * 2, el[1] + 10 + (o.swing || 0) * s];
      g.blob(sh[0], sh[1], 3, CZ.c4);
      g.line(sh, el, CZ.c3, 3);
      g.line(el, tip, CZ.c3, 2);
      g.poly([el, tip, [lerp(el[0], tip[0], 0.5) + s * 3, lerp(el[1], tip[1], 0.5)]], CZ.l1);
      g.line([lerp(el[0], tip[0], 0.2) + s * 1.5, lerp(el[1], tip[1], 0.2)], tip, gl > 0.7 ? CZ.l4 : CZ.l3);
    }
    // Cabeza con corona de cuernos y tres ojos.
    for (const s of [-1, 1]) g.tube([[hd[0] + s * 3, hd[1] - 2], [hd[0] + s * 7, hd[1] - 7], [hd[0] + s * 8, hd[1] - 12], [hd[0] + s * 6.5, hd[1] - 15]], 1.8, 0.7, CZ.c4);
    g.poly([[hd[0] - 2, hd[1] - 3], [hd[0], hd[1] - 10], [hd[0] + 2, hd[1] - 3]], CZ.c4);
    g.blob(hd[0], hd[1], 5, CZ.c3);
    g.poly([[hd[0] - 4, hd[1] + 1], [hd[0] + 4, hd[1] + 1], [hd[0] + 2, hd[1] + 6], [hd[0] - 2, hd[1] + 6]], CZ.c2);
    for (const [x, y] of [[-2.5, 0], [2.5, 0], [0, -3]]) { g.blob(hd[0] + x, hd[1] + y, 1.2, CZ.l3); g.px(hd[0] + x, hd[1] + y - 0.5, CZ.l4); }
    g.line([hd[0] - 1.5, hd[1] + 4], [hd[0] + 1.5, hd[1] + 4], CZ.l1); // fauces
    g.px(hd[0] - 2, hd[1] + 5, CZ.c5); g.px(hd[0] + 2, hd[1] + 5, CZ.c5);
    for (const [x, y, c] of o.embers || []) g.px(x, y, c);
    return shade(g.b);
  }
  const em = (i) => Array.from({ length: 5 }, (_, k) => [cx - 18 + k * 9 + ((i * 3 + k) % 4), G - ((i * 4 + k * 5) % 14), k % 2 ? CZ.l2 : CZ.l3]);
  const idle = cyc(6, (s, c, i) => draw({ flap: 0.3 + 0.3 * s, breath: s > 0 ? 0 : 1, glow: 0.6 + 0.3 * s, embers: em(i) }));
  const walk = cyc(6, (s, c, i) => draw({ flap: i % 2 ? 0.7 : 0, step: [Math.max(0, s), Math.max(0, -s)], bob: i % 2, swing: s * 2, glow: 0.6 }));
  const attack = [
    draw({ armsUp: 0.7, flap: 0.6, glow: 0.9 }),
    draw({ armsUp: 1, flap: 1, glow: 1, breath: -1 }),
    draw({ armsUp: 1, slam: 1, flap: 0, glow: 1, bob: 2 }),
    draw({ flap: 0.3, glow: 0.7, bob: 1 }),
  ];
  const cast = cyc(4, (s, c, i) => draw({ flap: i % 2 ? 1 : 0.2, armsUp: 0.4, glow: 1 + 0.2 * s, breath: -1, embers: em(i + 3) }));
  return { idle, walk, attack, cast };
}
