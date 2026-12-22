// NPC del campamento pintados con Codixel desde su hoja de referencia: el Herrero (martillando sobre
// el yunque), la Encantadora (encapuchada, con runas turquesa entre las manos) y el Joyero (con su lupa). Miran a la derecha.
import { brush, shader, cyc, lerp, ik } from './comun.mjs';

const HR = {
  k0: '#2a160e', k1: '#5a3020', k2: '#8a5034', k3: '#b4744c', k4: '#d89a6c',
  l0: '#1a100a', l1: '#33200f', l2: '#4e3218', l3: '#6e4a26', l4: '#8e6634',
  p0: '#141a10', p1: '#26301c', p2: '#3a4628',
  b0: '#140c08', b1: '#2a1a12', b2: '#46301e',
  m0: '#1e1e26', m1: '#3a3a46', m2: '#62626e', m3: '#9a9aa6', m4: '#d0d0da',
  w0: '#2a1a0e', w1: '#4a2e18', w2: '#6a4424', w3: '#8e5e34',
  h0: '#ff5a10', h1: '#ffa030', h2: '#ffe080', h3: '#fff8d0',
};
export function herrero(P, hex) {
  const W = 52, H = 46, G = H - 2;
  const shade = shader(P, hex, [['k0', 'k1', 'k2', 'k3', 'k4'], ['l0', 'l1', 'l2', 'l3', 'l4'], ['p0', 'p1', 'p2'], ['b0', 'b1', 'b2'], ['m0', 'm1', 'm2', 'm3', 'm4'], ['w0', 'w1', 'w2', 'w3']].map((r) => r.map((k) => HR[k])));
  // o: { ha (ángulo del martillo: 0 abajo, π arriba), hit (chispas), heat, breath }
  function draw(o) {
    const g = brush(P, hex, W, H), br = o.breath || 0;
    const hip = [15, G - 13], neck = [17, G - 25 + br], head = [18, G - 29 + br];
    // Yunque sobre un tocón (delante, a la derecha).
    const ax = 34, ay = G - 10;
    g.poly([[ax - 6, G], [ax - 5, ay + 2], [ax + 6, ay + 2], [ax + 7, G]], HR.w2);
    g.line([ax - 6, G], [ax + 7, G], HR.w0);
    for (const x of [-3, 1, 4]) g.line([ax + x, ay + 3], [ax + x, G - 1], HR.w1);
    g.rect(ax - 2, ay - 2, ax + 4, ay + 2, HR.m1);
    g.poly([[ax - 7, ay - 5], [ax + 9, ay - 5], [ax + 12, ay - 4], [ax + 8, ay - 2], [ax - 6, ay - 2]], HR.m2);
    g.line([ax - 7, ay - 5], [ax + 11, ay - 5], HR.m3);
    // Hierro al rojo sobre el yunque.
    const ht = o.heat ?? 0.7;
    g.line([ax - 2, ay - 6], [ax + 6, ay - 6], ht > 0.6 ? HR.h1 : HR.h0, 2);
    g.px(ax + 2, ay - 6, ht > 0.8 ? HR.h3 : HR.h2);
    // Pierna lejana y cercana (postura firme, abiertas).
    for (const [x0, x1, c] of [[hip[0] + 2, hip[0] + 6, HR.p1], [hip[0] - 2, hip[0] - 4, HR.p2]]) {
      g.limb([x0, hip[1]], [lerp(x0, x1, 0.5) + 1, hip[1] + 6], [x1, G - 2], 4, c);
      g.rect(x1 - 2, G - 3, x1 + 4, G + 1, HR.b1);
      g.line([x1 - 2, G - 3], [x1 + 3, G - 3], HR.b2);
    }
    // Brazo lejano: sujeta las tenazas sobre el yunque.
    const shF = [neck[0] + 3, neck[1] + 2], hF = [ax - 6, ay - 7];
    const [eF] = ik(shF, hF, 6, 6, 1);
    g.limb(shF, eF, hF, 3, HR.k1);
    g.line(hF, [ax - 1, ay - 6], HR.m1); g.blob(hF[0], hF[1], 1.5, HR.l1);
    // Torso fornido con delantal de cuero.
    g.poly([[neck[0] - 6, neck[1]], [neck[0] + 5, neck[1] + 1], [hip[0] + 5, hip[1]], [hip[0] - 5, hip[1]]], HR.k2);
    g.blob(neck[0] - 1, neck[1] + 4, 4, HR.k3); // pecho
    g.poly([[neck[0] - 3, neck[1] + 3], [neck[0] + 4, neck[1] + 4], [hip[0] + 6, hip[1] + 7], [hip[0] - 5, hip[1] + 7]], HR.l2);
    g.line([neck[0] - 3, neck[1] + 3], [neck[0] + 4, neck[1] + 4], HR.l3);
    g.line([hip[0] - 5, hip[1] - 1], [hip[0] + 5, hip[1] - 1], HR.l0, 2); // cinturón
    g.px(hip[0] + 1, hip[1] - 1, HR.m3);
    for (const x of [-3, 2]) { g.rect(hip[0] + x, hip[1] + 1, hip[0] + x + 2, hip[1] + 4, HR.l1); g.px(hip[0] + x + 1, hip[1], HR.m2); } // bolsillos con herramientas
    g.line([neck[0] - 5, neck[1] + 1], [neck[0] - 3, neck[1] + 3], HR.l1); // tirante
    // Cabeza: gorro de cuero, barba poblada.
    const [hx, hy] = head;
    g.blob(hx, hy, 3.6, HR.k3);
    g.blob(hx - 0.5, hy - 1.5, 3.6, HR.l2, 0.8); // gorro
    g.line([hx - 3.5, hy - 0.5], [hx + 3.5, hy - 0.5], HR.l1);
    g.poly([[hx - 2, hy + 1], [hx + 3.5, hy + 1], [hx + 3, hy + 5], [hx, hy + 6], [hx - 2.5, hy + 4]], HR.b1); // barba
    g.line([hx + 0.5, hy + 2], [hx + 3, hy + 2], HR.b2); // bigote
    g.px(hx + 2, hy, HR.b0); g.px(hx + 1.5, hy - 0.6, HR.b1); // ojo y ceja
    g.px(hx + 3.8, hy + 0.5, HR.k2); // nariz
    // Brazo cercano con el martillo.
    const ha = o.ha ?? 0.9, shN = [neck[0] - 2, neck[1] + 2];
    const grip = [shN[0] + Math.sin(ha) * 9 + 3, shN[1] + Math.cos(ha) * 8 + 3];
    const [eN] = ik(shN, grip, 6, 6, 1);
    const d = [Math.sin(ha + 0.6), Math.cos(ha + 0.6)];
    const head2 = [grip[0] + d[0] * 9, grip[1] + d[1] * 9], n = [-d[1], d[0]];
    g.line(grip, head2, HR.w3, 1);
    g.poly([[head2[0] - n[0] * 3.5 - d[0], head2[1] - n[1] * 3.5 - d[1]], [head2[0] + n[0] * 3.5 - d[0], head2[1] + n[1] * 3.5 - d[1]], [head2[0] + n[0] * 3.5 + d[0] * 2, head2[1] + n[1] * 3.5 + d[1] * 2], [head2[0] - n[0] * 3.5 + d[0] * 2, head2[1] - n[1] * 3.5 + d[1] * 2]], HR.m2);
    g.blob(shN[0], shN[1], 3.6, HR.k3); // hombro
    g.limb(shN, eN, grip, 4, HR.k3, HR.k4);
    g.blob(eN[0], eN[1] - 0.5, 2.2, HR.k3); // bíceps
    g.rect(lerp(eN[0], grip[0], 0.55) - 1.5, lerp(eN[1], grip[1], 0.55) - 1.5, lerp(eN[0], grip[0], 0.55) + 1.5, lerp(eN[1], grip[1], 0.55) + 1.5, HR.l1); // guante
    g.blob(grip[0], grip[1], 1.8, HR.l2);
    // Chispas del golpe.
    for (const [x, y, c] of o.sparks || []) g.px(x, y, c);
    return shade(g.b);
  }
  // Ciclo de forja: levanta el martillo, golpea, saltan chispas, descansa un momento.
  const sp = (k, n) => Array.from({ length: n }, (_, i) => { const a = -0.3 - i * 0.45, r = 2 + k * 3 + (i % 3); return [36 + Math.cos(a) * r * (i % 2 ? 1.4 : 1), 28 - Math.sin(-a) * r * 0.6 - k * 2 - (i % 2), [HR.h3, HR.h2, HR.h1][Math.min(2, k)]]; });
  const idle = [
    draw({ ha: 1.2, heat: 0.7 }),
    draw({ ha: 2.2, heat: 0.7, breath: -1 }),
    draw({ ha: 3.0, heat: 0.7, breath: -1 }),
    draw({ ha: 2.0, heat: 0.75 }),
    draw({ ha: 0.95, heat: 1, sparks: sp(0, 8) }),
    draw({ ha: 0.9, heat: 0.95, sparks: sp(1, 7) }),
    draw({ ha: 1.0, heat: 0.85, sparks: sp(2, 5) }),
    draw({ ha: 1.1, heat: 0.75 }),
  ];
  return { idle };
}

const EN = {
  r0: '#0a1414', r1: '#12262a', r2: '#1c3a3e', r3: '#285254', r4: '#386e6c',
  i0: '#141028', i1: '#241c40', i2: '#382c5a',
  au0: '#4a3a1a', au1: '#8a7034', au2: '#c8a852',
  s0: '#5a3a3a', s1: '#a8786a', s2: '#d8a890', hr: '#3a2450',
  g0: '#1a8a8a', g1: '#40e0d0', g2: '#a0fff0', g3: '#f0fffc',
  wd0: '#2a1a10', wd1: '#5a3a20', wd2: '#8a5a30', cr: '#7ff0ff',
};
export function encantadora(P, hex) {
  const W = 40, H = 46, G = H - 2;
  const shade = shader(P, hex, [['r0', 'r1', 'r2', 'r3', 'r4'], ['i0', 'i1', 'i2'], ['au0', 'au1', 'au2'], ['s0', 's1', 's2'], ['wd0', 'wd1', 'wd2']].map((r) => r.map((k) => EN[k])));
  function draw(o) {
    const g = brush(P, hex, W, H), t = o.t || 0, br = o.breath || 0;
    const cx = 17, neck = [cx + 1, G - 26 + br], head = [cx + 2, G - 30 + br];
    // Bastón con cristal (detrás, mano lejana).
    const st = [cx + 9, G], top = [cx + 10, G - 34 + br];
    g.line(st, top, EN.wd1, 2); g.line([st[0] - 0.5, st[1]], [top[0] - 0.5, top[1]], EN.wd2);
    g.tube([[top[0] - 2, top[1] + 2], [top[0] - 2.5, top[1] - 1], [top[0] - 1, top[1] - 3]], 0.8, 0.6, EN.wd1);
    g.tube([[top[0] + 2, top[1] + 2], [top[0] + 2.5, top[1] - 1], [top[0] + 1, top[1] - 3]], 0.8, 0.6, EN.wd1);
    g.poly([[top[0], top[1] - 6], [top[0] + 2, top[1] - 2], [top[0], top[1] + 1], [top[0] - 2, top[1] - 2]], EN.g1);
    g.px(top[0] - 0.5, top[1] - 3, EN.g3); g.px(top[0], top[1] - 2, EN.g2);
    // Túnica: manto amplio que llega al suelo y ondea.
    const sw = Math.sin(t) * 1.2;
    g.poly([[neck[0] - 5, neck[1] + 1], [neck[0] + 5, neck[1] + 1], [cx + 9 + sw, G], [cx + 3, G + 0.5], [cx - 2, G - 1], [cx - 8 - sw, G]], EN.r2);
    g.poly([[neck[0] - 2, neck[1] + 4], [neck[0] + 3, neck[1] + 4], [cx + 5 + sw * 0.5, G], [cx - 2 + sw * 0.5, G]], EN.i1); // falda interior
    g.line([neck[0] - 2, neck[1] + 4], [cx - 2 + sw * 0.5, G - 0.5], EN.au1); g.line([neck[0] + 3, neck[1] + 4], [cx + 5 + sw * 0.5, G - 0.5], EN.au1);
    // Runa del pecho y cinturón con bolsas.
    g.line([neck[0] - 4, neck[1] + 11], [neck[0] + 4, neck[1] + 11], EN.wd1, 2);
    g.px(neck[0], neck[1] + 11, EN.au2);
    g.rect(neck[0] - 4, neck[1] + 12, neck[0] - 1, neck[1] + 15, EN.wd1);
    g.line([neck[0] + 0.5, neck[1] + 3], [neck[0] + 0.5, neck[1] + 9], EN.au1);
    g.poly([[neck[0] + 0.5, neck[1] + 4], [neck[0] + 2.5, neck[1] + 6], [neck[0] + 0.5, neck[1] + 8], [neck[0] - 1.5, neck[1] + 6]], EN.g0);
    g.px(neck[0] + 0.5, neck[1] + 6, EN.g2);
    // Capucha y cara.
    const [hx, hy] = head;
    g.poly([[hx - 5, hy + 5], [hx - 5, hy - 1], [hx - 1, hy - 6], [hx + 3, hy - 5], [hx + 5, hy - 1], [hx + 5, hy + 5]], EN.r3);
    g.blob(hx + 1.2, hy + 0.8, 2.8, EN.s1);
    g.poly([[hx - 2, hy - 2], [hx + 4, hy - 3], [hx + 4.5, hy - 1], [hx - 1, hy]], EN.hr); // flequillo
    g.px(hx + 1, hy + 0.5, EN.g1); g.px(hx + 3, hy + 0.5, EN.g1); g.px(hx + 3, hy, EN.g3);
    g.px(hx + 2, hy + 2.5, EN.s0);
    g.line([hx - 5, hy - 1], [hx - 1, hy - 6], EN.r4);
    g.px(hx + 0.5, hy + 4.5, EN.au2); g.px(hx + 0.5, hy + 5.5, EN.g1); // broche
    // Brazos: manos al frente, con la magia girando entre ellas.
    const shN = [neck[0] - 3, neck[1] + 3], hN = [cx + 5 + Math.sin(t) * 0.5, neck[1] + 10 - (o.lift || 0)];
    const shF = [neck[0] + 3, neck[1] + 3], hF = [st[0], top[1] + 16];
    g.limb(shF, [shF[0] + 3, shF[1] + 5], hF, 3, EN.r1);
    g.blob(hF[0], hF[1], 1.2, EN.s1);
    // Remolino de magia.
    const k = o.glow ?? 0.6;
    for (let i = 0; i < 7; i++) {
      const a = t * 1.5 + i * 0.9, r = 3 + (i % 3) * 1.2;
      g.px(hN[0] + 3 + Math.cos(a) * r, hN[1] - 1 + Math.sin(a) * r * 0.7, i % 2 ? EN.g1 : EN.g2);
    }
    g.blob(hN[0] + 3, hN[1] - 1, 1 + k, EN.g1); g.px(hN[0] + 3, hN[1] - 1, EN.g3);
    g.limb(shN, [shN[0] + 1, shN[1] + 6], hN, 3, EN.r3, EN.r4);
    g.blob(hN[0], hN[1], 1.3, EN.s2);
    // Runas flotando.
    for (const [x, y, c] of o.runes || []) g.px(x, y, c);
    return shade(g.b);
  }
  const idle = cyc(8, (s, c, i, ph) => draw({ t: ph, breath: s > 0.3 ? -1 : 0, glow: 0.6 + 0.6 * Math.max(0, s), lift: Math.max(0, s), runes: Array.from({ length: 4 }, (_, k) => { const u = (i / 8 + k / 4) % 1; return [6 + k * 8 + Math.sin(u * 6 + k) * 2, G - 6 - u * 30, u < 0.3 ? EN.g3 : u < 0.7 ? EN.g1 : EN.g0]; }) }));
  return { idle };
}

const JO = {
  v0: '#16101a', v1: '#28202c', v2: '#3c3040', v3: '#524456', v4: '#6c5c6e',
  c0: '#7a6a50', c1: '#b0a080', c2: '#dcd0b0',
  s0: '#6a3a28', s1: '#b07858', s2: '#dca480', s3: '#f4c8a0',
  b0: '#6a6a78', b1: '#a8a8b8', b2: '#dcdce8', b3: '#ffffff',
  o0: '#6a4410', o1: '#8a6428', o2: '#b89048', gl: '#90b8c0',
  r0: '#5a1420', r1: '#a02c3c', r2: '#d88a88',
};
// Anciano bajo y ancho, de barba blanca, chaleco ciruela apagado y lupa en un ojo: alza una gema a la luz y la examina.
export function joyero(P, hex) {
  const W = 44, H = 42, G = H - 2;
  const shade = shader(P, hex, [['v0', 'v1', 'v2', 'v3', 'v4'], ['c0', 'c1', 'c2'], ['s0', 's1', 's2', 's3'], ['b0', 'b1', 'b2', 'b3'], ['o0', 'o1', 'o2']].map((r) => r.map((k) => JO[k])));
  function draw({ breath: br = 0, lift = 0, spark = 0, turn = 0 }) {
    const g = brush(P, hex, W, H), cx = 19, ny = G - 21 + br, hx = cx + 1, hy = G - 26 + br;
    // Cuerpo: camisa crema, chaleco violeta con botones y faldón.
    g.poly([[cx - 8, ny + 2], [cx + 8, ny + 2], [cx + 10, G], [cx - 10, G]], JO.v2);
    g.poly([[cx - 2, ny + 1], [cx + 4, ny + 1], [cx + 3, G], [cx - 1, G]], JO.c1);
    g.line([cx - 2, ny + 3], [cx - 1, G], JO.o1); g.line([cx + 4, ny + 3], [cx + 3, G], JO.o1);
    g.line([cx - 9, G - 7], [cx + 9, G - 7], JO.v0, 2); g.rect(cx, G - 8, cx + 3, G - 5, JO.o2);
    // Brazo lejano apoyado, con pinzas.
    g.limb([cx - 6, ny + 4], [cx - 11, ny + 9], [cx - 8, ny + 14], 4, JO.v3, JO.v4);
    g.blob(cx - 8, ny + 14, 1.8, JO.s2); g.line([cx - 7, ny + 14], [cx - 3, ny + 16], JO.b1);
    // Cabeza grande, orejas, calva con pelo a los lados.
    g.blob(hx - 6, hy + 1, 1.8, JO.s1); g.blob(hx + 6, hy + 1, 1.6, JO.s1);
    g.blob(hx, hy, 5.8, JO.s2); g.blob(hx - 1, hy - 3, 3, JO.s3, 0.6);
    g.blob(hx - 5.5, hy - 1.5, 2, JO.b1); g.blob(hx + 5.5, hy - 1.5, 1.8, JO.b1);
    // Barba y bigote.
    g.poly([[hx - 5.5, hy + 2], [hx + 5.5, hy + 2], [hx + 5, hy + 7], [hx + 1, hy + 12], [hx - 4, hy + 8]], JO.b2);
    g.line([hx - 2, hy + 6], [hx - 1, hy + 9], JO.b1); g.line([hx + 2, hy + 5], [hx + 1.5, hy + 9], JO.b1);
    g.line([hx - 3, hy + 3], [hx + 4, hy + 3], JO.b3); g.blob(hx + 1.5, hy + 1.5, 1.5, JO.s1); // nariz
    g.px(hx - 2, hy - 0.5, JO.v0); g.line([hx - 3.5, hy - 2], [hx - 1, hy - 2], JO.b2); // ojo y ceja
    // Lupa de joyero en el ojo derecho, con su cinta.
    g.line([hx - 5, hy - 3.5], [hx + 5, hy - 2.5], JO.o0);
    g.blob(hx + 3.5, hy - 1, 2.3, JO.o1); g.blob(hx + 3.7, hy - 1, 1.3, JO.gl); g.px(hx + 3, hy - 1.6, JO.b3);
    // Brazo cercano: alza la gema a la altura del ojo.
    const hand = [cx + 14, ny + 2 - lift];
    g.limb([cx + 7, ny + 4], [cx + 12, ny + 9 - lift * 0.4], hand, 4, JO.v3, JO.v4);
    g.blob(hand[0], hand[1], 2, JO.s2);
    const gx = hand[0] + 1, gy = hand[1] - 5, w = 3.4 - turn * 1.4;
    g.poly([[gx - w, gy], [gx - w * 0.5, gy - 3], [gx + w * 0.5, gy - 3], [gx + w, gy], [gx, gy + 4]], JO.r1);
    g.poly([[gx, gy], [gx + w, gy], [gx, gy + 4]], JO.r0); g.px(gx - w * 0.4, gy - 2, JO.r2); g.px(gx - w * 0.6, gy - 1, JO.r2);
    if (spark) { const n = spark; g.line([gx - n, gy - 3], [gx + n, gy - 3], JO.b3); g.line([gx, gy - 3 - n], [gx, gy - 3 + n], JO.b3); }
    return shade(g.b);
  }
  const idle = cyc(8, (s, c, i) => draw({ breath: s > 0.3 ? -1 : 0, lift: Math.max(0, s) * 2, turn: 0.5 - 0.5 * Math.cos((i / 8) * Math.PI * 4), spark: [0, 1, 2, 1, 0, 0, 0, 0][i] }));
  return { idle };
}
