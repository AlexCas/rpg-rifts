// Bestiario del Osario pintado con Codixel desde su hoja de referencia:
// Gnarlo, Larva del pozo, Osario tirador, Cornúpeta y el Heraldo de la Grieta (jefe).
// Cada criatura devuelve idle, walk y attack (los jefes, también cast). Miran a la derecha.
import { brush, shader, cyc, lerp, stepLeg, ik } from './comun.mjs';

// ---------- Gnarlo: bestia de pelaje pardo, encorvada, con hombrera de hueso y un hueso por garrote ----------
const GN = {
  f0: '#170f0b', f1: '#2e1e14', f2: '#4a3020', f3: '#6a4630', f4: '#8e6444', f5: '#b48a60',
  b0: '#5a5040', b1: '#948468', b2: '#cfc2a0', b3: '#f0e6c8',
  l0: '#1e130e', l1: '#3a2619', l2: '#5a3c26',
  e0: '#ff8a1a', e1: '#ffd060', m: '#2a0808', t: '#e8dcc0',
};
export function gnarlo(P, hex) {
  const W = 36, H = 34, G = 28; // se pinta en 30 de alto y se baja 4 para dejar sitio al garrote en alto
  const shade = shader(P, hex, [['f0', 'f1', 'f2', 'f3', 'f4', 'f5'].map((k) => GN[k]), ['b0', 'b1', 'b2', 'b3'].map((k) => GN[k]), ['l0', 'l1', 'l2'].map((k) => GN[k])]);
  // o: { ph (paso), walk (0/1), bob, lean, club (ángulo del garrote: 0 abajo, + adelante, π arriba), open (boca), tail }
  function draw(o) {
    const g = brush(P, hex, W, H);
    g.b.oy = -4;
    const bob = o.bob || 0, lean = o.lean || 0;
    const hip = [13 + lean * 2, 17 + bob];
    const sh = [hip[0] + 5 + lean * 4, hip[1] - 7 + Math.abs(lean) * 1.5];
    const head = [sh[0] + 4 + lean * 2, sh[1] - 2 + lean * 1.5];
    // Cola peluda hacia atrás.
    const tw = o.tail || 0;
    g.tube([[hip[0] - 1, hip[1] - 1], [hip[0] - 5, hip[1] + 1 + tw], [hip[0] - 9, hip[1] + 3 + tw * 1.5], [hip[0] - 11, hip[1] + 6 + tw]], 2.2, 1, GN.f2);
    g.px(hip[0] - 11, hip[1] + 7 + tw, GN.f1);
    // Piernas de bestia (rodilla adelante, corvejón atrás).
    const legs = [[o.ph + Math.PI, GN.f1, 1.6], [o.ph, GN.f3, -0.6]];
    for (const [ph, c, dx] of legs) {
      const L = o.walk ? stepLeg([hip[0] + dx, hip[1] + 1], G, ph, { stride: 3.5, lift: 2.5, l1: 5, l2: 5.5, bend: 1 }) : stepLeg([hip[0] + dx, hip[1] + 1], G, 0, { stride: 0, lift: 0, l1: 5, l2: 5.5, bend: 1, dx: dx > 0 ? 1.5 : -1.5 });
      g.limb(L.hip, L.knee, L.foot, 3, c);
      g.blob(L.hip[0], L.hip[1], 2.6, c);
      g.rect(L.foot[0] - 1, L.foot[1] - 1, L.foot[0] + 3, L.foot[1] + 1, c);
      g.px(L.foot[0] + 3, L.foot[1], GN.b2); g.px(L.foot[0] + 2, L.foot[1], GN.b1);
    }
    // Brazo lejano (garra).
    const aF = [sh[0] - 1, sh[1] + 1], hF = [sh[0] + 3 + (o.reach || 0) * 0.5, sh[1] + 8 - (o.reach || 0)];
    const [eF] = ik(aF, hF, 4, 4.5, 1);
    g.limb(aF, eF, hF, 2, GN.f1);
    g.blob(hF[0], hF[1], 1.3, GN.f1);
    // Torso encorvado y peludo.
    g.tube([hip, [lerp(hip[0], sh[0], 0.5) - 1, lerp(hip[1], sh[1], 0.5) - 1], sh], 4.2, 4.8, GN.f2);
    g.blob(sh[0] - 1, sh[1] - 1, 4.2, GN.f3);
    // Melena erizada en la espalda.
    for (let k = 0; k < 6; k++) {
      const u = k / 5, x = lerp(hip[0] - 2, sh[0] + 1, u), y = lerp(hip[1] - 3, sh[1] - 4, u) - 1;
      g.line([x, y + 2], [x - 1.5, y - 1.5 - (k % 2)], k % 2 ? GN.f3 : GN.f2, 1);
    }
    // Vientre más claro y taparrabos de cuero.
    g.blob(lerp(hip[0], sh[0], 0.45) + 2, lerp(hip[1], sh[1], 0.45) + 2, 2.4, GN.f4);
    g.poly([[hip[0] - 3, hip[1] - 1], [hip[0] + 4, hip[1] - 1], [hip[0] + 3, hip[1] + 5], [hip[0] + 0.5, hip[1] + 4], [hip[0] - 2, hip[1] + 5]], GN.l1);
    g.line([hip[0] - 3, hip[1] - 1], [hip[0] + 4, hip[1] - 1], GN.l2);
    // Correa cruzada con hueso.
    g.line([sh[0] - 3, sh[1] - 2], [hip[0] + 3, hip[1] - 2], GN.l0, 1);
    // Hombrera de hueso con pinchos.
    g.blob(sh[0] - 1.5, sh[1] - 1.5, 2.6, GN.b1, 0.8);
    g.px(sh[0] - 3, sh[1] - 4, GN.b2); g.px(sh[0] - 4, sh[1] - 5, GN.b3); g.px(sh[0] - 0.5, sh[1] - 4, GN.b2); g.px(sh[0] - 0.5, sh[1] - 5, GN.b3);
    // Cabeza de lobo: orejas puntiagudas, hocico, ojos naranjas.
    const [hx, hy] = head;
    g.poly([[hx - 3, hy - 1], [hx - 3.5, hy - 6], [hx - 0.5, hy - 2.5]], GN.f2);
    g.poly([[hx, hy - 2], [hx + 1, hy - 6.5], [hx + 2.5, hy - 1.5]], GN.f3);
    g.px(hx + 1, hy - 4, GN.f1);
    g.blob(hx, hy, 3.4, GN.f3);
    g.blob(hx - 1.5, hy + 1, 2.5, GN.f2); // carrillos con pelo
    const op = o.open || 0;
    g.poly([[hx + 1, hy - 1], [hx + 6, hy + 0.5], [hx + 6, hy + 1.5], [hx + 1, hy + 2]], GN.f4); // hocico
    g.poly([[hx + 1, hy + 2 + op * 0.3], [hx + 5, hy + 2 + op], [hx + 4.5, hy + 3 + op], [hx + 0.5, hy + 3.5]], GN.f3); // mandíbula
    if (op > 0.4) { g.line([hx + 2, hy + 2], [hx + 5, hy + 1.8 + op * 0.5], GN.m); g.px(hx + 4, hy + 2.2, GN.t); g.px(hx + 2.5, hy + 2.6 + op * 0.4, GN.t); }
    else g.px(hx + 4, hy + 2, GN.t);
    g.px(hx + 6, hy + 0.5, GN.f0); // nariz
    g.px(hx + 1.5, hy - 0.5, GN.e0); g.px(hx + 2, hy - 0.5, GN.e1); g.px(hx + 1.5, hy - 1.2, GN.f1);
    // Brazo cercano con el hueso.
    const aN = [sh[0], sh[1] + 1];
    const ca = o.club ?? 0.6, hN = o.hand || [sh[0] + 2, sh[1] + 8];
    const [eN] = ik(aN, hN, 4.5, 4.5, 1);
    const d = [Math.sin(ca), Math.cos(ca)];
    const tip = [hN[0] + d[0] * 9, hN[1] + d[1] * 9];
    if (o.smear) for (const [a0, k] of o.smear) {
      const t2 = [hN[0] + Math.sin(a0) * 9, hN[1] + Math.cos(a0) * 9];
      g.line(hN, t2, k > 0.6 ? GN.b2 : GN.b1, 1);
    }
    g.line(hN, tip, GN.b1, 2);
    g.line([hN[0] - 0.5, hN[1] - 0.5], [tip[0] - 0.5, tip[1] - 0.5], GN.b2, 1);
    g.blob(tip[0], tip[1], 1.6, GN.b2); g.blob(tip[0] + d[1] * 1.2, tip[1] - d[0] * 1.2, 1.3, GN.b2);
    g.px(tip[0] - 0.5, tip[1] - 1, GN.b3);
    g.limb(aN, eN, hN, 3, GN.f3, GN.f4);
    g.blob(hN[0], hN[1], 1.5, GN.f3);
    g.line([eN[0] - 1, eN[1]], [eN[0] + 1, eN[1] + 1], GN.l1, 1); // brazalete
    return shade(g.b);
  }
  const idle = cyc(4, (s, c) => draw({ ph: 0, bob: s > 0 ? 0 : 1, lean: 0.1, club: 0.5 + 0.05 * s, tail: c, open: 0 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(Math.cos(ph)) > 0.6 ? 0 : 1, lean: 0.25, club: 0.9 + 0.25 * s, hand: null, tail: s * 1.2, open: 0.2 }));
  const attack = [
    draw({ ph: 0, lean: -0.15, club: 2.9, hand: [21, 7], open: 1, bob: 0 }),
    draw({ ph: 0, lean: -0.25, club: 3.2, hand: [19, 6], open: 1.4, bob: 0 }),
    draw({ ph: 0, lean: 0.5, club: 1.0, hand: [25, 17], open: 1.6, bob: 1, reach: 2, smear: [[2.6, 0.3], [2.0, 0.5], [1.5, 0.8]] }),
    draw({ ph: 0, lean: 0.35, club: 0.7, hand: [23, 19], open: 0.6, bob: 1 }),
  ];
  return { idle, walk, attack };
}

// ---------- Larva del pozo: gusano segmentado verde con púas y baba ácida ----------
const LV = {
  g0: '#141c08', g1: '#2a3a10', g2: '#46601a', g3: '#6a8a28', g4: '#94b43a', g5: '#c4dc5a',
  s0: '#3a3018', s1: '#7a6a3a', s2: '#c0b070',
  m: '#1a0a06', a0: '#4ab020', a1: '#9aff40', a2: '#e0ffa0',
};
export function larva(P, hex) {
  const W = 34, H = 24, G = H - 2;
  const shade = shader(P, hex, [['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].map((k) => LV[k]), ['s0', 's1', 's2'].map((k) => LV[k])]);
  // o: { wave (fase de la ondulación), rear (0..1 cuánto se alza la cabeza), open (boca), lunge, drip }
  function draw(o) {
    const g = brush(P, hex, W, H);
    const n = 7, rear = o.rear || 0, lunge = o.lunge || 0;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1); // 0 cola, 1 cabeza
      const x = 4 + u * 20 + lunge * u * u * 4;
      const up = Math.max(0, u - 0.55) / 0.45;
      const y = G - 3 - Math.max(0, Math.sin(o.wave - u * 5)) * 1.6 - up * up * rear * 9;
      pts.push([x, y, 3 + Math.sin(u * Math.PI) * 1.6 + u * 0.8]);
    }
    // Segmentos de atrás adelante, con su anillo oscuro y púas en el lomo.
    for (let i = 0; i < n; i++) {
      const [x, y, r] = pts[i];
      g.blob(x, y, r, LV.g2, 0.95);
      g.blob(x - 0.6, y - r * 0.4, r * 0.65, LV.g3, 0.8);
      g.px(x - 1, y - r * 0.7, LV.g4);
      if (i > 0) { const [px0, py0] = pts[i - 1]; g.line([lerp(px0, x, 0.55), y - r + 0.5], [lerp(px0, x, 0.55), y + r - 0.5], LV.g1); }
      if (i < n - 1) {
        g.line([x - 0.5, y - r], [x - 1.5, y - r - 2], LV.s1); g.px(x - 1.8, y - r - 2.5, LV.s2);
        // patitas
        g.line([x, y + r - 0.5], [x + 1, G + 0.5], LV.s0);
      }
      if (i % 2 === 0) g.px(x + 1, y - 0.5, LV.g5);
    }
    // Cabeza: boca circular con colmillos y baba.
    const [hx, hy] = pts[n - 1], op = o.open || 0;
    g.blob(hx + 1.5, hy, 3.6, LV.g3, 1.05);
    g.blob(hx + 3.2, hy + 0.5, 1.4 + op * 1.2, LV.m, 1.2);
    g.px(hx + 3, hy - 1 - op, LV.s2); g.px(hx + 4.5, hy - 0.5 - op * 0.6, LV.s2); g.px(hx + 4.5, hy + 1.5 + op * 0.6, LV.s2); g.px(hx + 3, hy + 2 + op, LV.s2);
    g.px(hx + 0.5, hy - 2, LV.m); // ojo pequeño
    const dr = o.drip || 0;
    g.line([hx + 3.5, hy + 2], [hx + 3.5, hy + 3 + dr], LV.a1);
    g.px(hx + 3.5, hy + 3.5 + dr, LV.a2);
    if (op > 0.6) { g.px(hx + 6, hy, LV.a1); g.px(hx + 7, hy - 1, LV.a0); g.px(hx + 7.5, hy + 1, LV.a1); }
    // Charco de baba en el suelo bajo la cabeza.
    g.line([hx + 1, G + 0.5], [hx + 5, G + 0.5], LV.a0);
    return shade(g.b);
  }
  const idle = cyc(4, (s, c, i, ph) => draw({ wave: ph * 0.5, rear: 0.35 + 0.1 * s, open: 0.3 + 0.3 * Math.max(0, s), drip: Math.max(0, c) * 2 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ wave: ph, rear: 0.25, open: 0.3, drip: 1 }));
  const attack = [
    draw({ wave: 0, rear: 0.8, open: 0.6, lunge: -1 }),
    draw({ wave: 0, rear: 1, open: 1, lunge: -1.5 }),
    draw({ wave: 1, rear: 0.3, open: 1.4, lunge: 2 }),
    draw({ wave: 2, rear: 0.4, open: 0.6, lunge: 0.8, drip: 2 }),
  ];
  return { idle, walk, attack };
}

// ---------- Osario tirador: esqueleto encapuchado con arco y ojos verdes ----------
const OT = {
  b0: '#4a4436', b1: '#8a8268', b2: '#c4bc98', b3: '#ece6c8',
  c0: '#0e0c10', c1: '#1e1a20', c2: '#302a32', c3: '#463e46',
  l0: '#2a1a12', l1: '#4a2e1c', l2: '#6e4a2c',
  e0: '#40e0a0', e1: '#b0ffe0', w0: '#3a2a1a', w1: '#7a5a34', w2: '#b08a50',
};
export function tirador(P, hex) {
  const W = 34, H = 36, G = H - 2;
  const shade = shader(P, hex, [['b0', 'b1', 'b2', 'b3'].map((k) => OT[k]), ['c0', 'c1', 'c2', 'c3'].map((k) => OT[k]), ['l0', 'l1', 'l2'].map((k) => OT[k]), ['w0', 'w1', 'w2'].map((k) => OT[k])]);
  // o: { ph, walk, bob, draw (0..1 tensión), bowUp (altura del arco), cape, release }
  function draw(o) {
    const g = brush(P, hex, W, H);
    const bob = o.bob || 0;
    const hip = [14, G - 10 + bob], neck = [15, G - 19 + bob], head = [16, G - 22 + bob];
    // Capa rasgada detrás.
    const cw = o.cape || 0;
    g.poly([[neck[0] - 3, neck[1]], [neck[0] + 1, neck[1] - 1], [hip[0] - 1, hip[1] + 4], [hip[0] - 4 - cw, hip[1] + 6], [hip[0] - 6 - cw, hip[1] + 3], [hip[0] - 7 - cw * 1.5, hip[1] + 5], [neck[0] - 7 - cw, neck[1] + 6]], OT.c1);
    g.line([neck[0] - 4, neck[1] + 2], [hip[0] - 5 - cw, hip[1] + 3], OT.c0);
    // Piernas de hueso.
    for (const [ph, c, dx] of [[o.ph + Math.PI, OT.b1, 1], [o.ph, OT.b2, -1]]) {
      const L = stepLeg([hip[0] + dx, hip[1]], G, ph, { stride: o.walk ? 3 : 0, lift: o.walk ? 2 : 0, l1: 5, l2: 5.5, bend: 1, dx: o.walk ? 0 : dx * 1.5 });
      g.line(L.hip, L.knee, c); g.line(L.knee, L.foot, c);
      g.blob(L.knee[0], L.knee[1], 0.9, OT.b3);
      g.line([L.foot[0] - 1, L.foot[1]], [L.foot[0] + 2, L.foot[1]], c);
      // vendas de cuero en la espinilla
      g.px(lerp(L.knee[0], L.foot[0], 0.5), lerp(L.knee[1], L.foot[1], 0.5), OT.l1);
    }
    // Pelvis y taparrabos andrajoso.
    g.blob(hip[0], hip[1], 2, OT.b1);
    g.poly([[hip[0] - 3, hip[1] - 1], [hip[0] + 3, hip[1] - 1], [hip[0] + 2, hip[1] + 4], [hip[0], hip[1] + 3], [hip[0] - 2, hip[1] + 5]], OT.c2);
    // Brazo lejano: sostiene el arco delante.
    const bowY = neck[1] + 3 - (o.bowUp || 0);
    const bowX = neck[0] + 9 - (o.draw || 0) * 0.5;
    const shF = [neck[0] + 1, neck[1] + 1];
    const [eF] = ik(shF, [bowX, bowY], 4, 4.5, -1);
    g.line(shF, eF, OT.b1); g.line(eF, [bowX, bowY], OT.b1);
    // Columna y costillas.
    g.line([hip[0], hip[1] - 1], neck, OT.b1, 1);
    for (let k = 0; k < 4; k++) {
      const y = neck[1] + 1.5 + k * 1.7, x = lerp(neck[0], hip[0], (y - neck[1]) / (hip[1] - neck[1]));
      g.line([x - 2.5 + k * 0.3, y], [x + 2.5 - k * 0.3, y + 0.5], k % 2 ? OT.b1 : OT.b2);
    }
    // Carcaj a la espalda con flechas.
    g.line([neck[0] - 3, neck[1] - 1], [hip[0] - 4, hip[1] - 2], OT.l1, 3);
    for (const k of [0, 1, 2]) { g.line([neck[0] - 3 + k, neck[1] - 1], [neck[0] - 4 + k, neck[1] - 4], OT.w1); g.px(neck[0] - 4 + k, neck[1] - 5, OT.e0); }
    g.line([neck[0] - 3, neck[1] + 1], [hip[0] + 3, hip[1] - 3], OT.l0); // correa
    // Arco: curva de madera y cuerda tensada hacia la mano cercana.
    const dr = o.draw || 0, top = [bowX - 1.5, bowY - 9], bot = [bowX - 1.5, bowY + 9];
    const pts = [top, [bowX + 0.5, bowY - 6], [bowX + 1.5, bowY], [bowX + 0.5, bowY + 6], bot];
    for (let i = 1; i < pts.length; i++) g.line(pts[i - 1], pts[i], OT.w1, 1);
    g.line([bowX + 1, bowY - 2], [bowX + 1, bowY + 2], OT.w2);
    g.px(top[0] - 0.5, top[1] - 0.5, OT.w2); g.px(bot[0] - 0.5, bot[1] + 0.5, OT.w2);
    const pull = [bowX - 2 - dr * 7, bowY];
    g.line(top, pull, OT.b0); g.line(pull, bot, OT.b0);
    if (dr > 0.2 && !o.release) { g.line(pull, [bowX + 5, bowY], OT.w2); g.px(bowX + 5.5, bowY, OT.e1); g.px(bowX + 4.5, bowY, OT.e0); }
    // Cabeza: calavera dentro de la capucha, ojos verdes.
    g.poly([[head[0] - 4, head[1] + 3], [head[0] - 4, head[1] - 2], [head[0] - 1, head[1] - 5], [head[0] + 3, head[1] - 4], [head[0] + 4, head[1] + 1], [head[0] + 2, head[1] + 4]], OT.c2);
    g.blob(head[0] + 0.8, head[1] + 0.2, 2.6, OT.b2);
    g.rect(head[0] + 0, head[1] + 2, head[0] + 3, head[1] + 4, OT.b1); // mandíbula
    g.px(head[0] + 1, head[1] + 2.5, OT.c0); g.px(head[0] + 2.5, head[1] + 2.5, OT.c0);
    g.px(head[0] + 1.5, head[1] - 0.2, OT.c0); g.px(head[0] + 2.5, head[1], OT.e0); g.px(head[0] + 2.6, head[1] - 0.6, OT.e1);
    g.line([head[0] - 4, head[1] - 2], [head[0] - 1, head[1] - 5], OT.c3);
    // Brazo cercano: tira de la cuerda.
    const shN = [neck[0] - 1, neck[1] + 1.5];
    const [eN] = ik(shN, pull, 4, 4.5, 1);
    g.line(shN, eN, OT.b2); g.line(eN, pull, OT.b2);
    g.blob(pull[0], pull[1], 0.9, OT.b3);
    g.blob(shN[0], shN[1], 1.6, OT.l1); // hombrera de cuero
    return shade(g.b);
  }
  const idle = cyc(4, (s, c) => draw({ ph: 0, bob: s > 0.5 ? 1 : 0, draw: 0, bowUp: -2, cape: c * 0.8 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, draw: 0, bowUp: -2 + s * 0.6, cape: 1.2 + s * 0.6 }));
  const attack = [
    draw({ ph: 0, draw: 0.35, bowUp: 1, cape: 0.5 }),
    draw({ ph: 0, draw: 1, bowUp: 2, cape: 0.8 }),
    draw({ ph: 0, draw: 0, bowUp: 2, release: 1, cape: 1.4 }),
    draw({ ph: 0, draw: 0, bowUp: 0.5, cape: 0.8 }),
  ];
  return { idle, walk, attack };
}

// ---------- Cornúpeta: bruto violeta con cuernos de carnero, ojos rojos y garras ----------
const CP = {
  p0: '#140a1c', p1: '#261434', p2: '#3e2254', p3: '#5a3478', p4: '#7a4c9c', p5: '#a070c0',
  h0: '#3a2e22', h1: '#6e5a40', h2: '#a8906a', h3: '#dcc8a0',
  e0: '#ff2a2a', e1: '#ffb0a0', m: '#1a0410', t: '#e8dcc8', l0: '#2a1a12', l1: '#4a3020',
};
export function cornupeta(P, hex) {
  const W = 52, H = 46, G = H - 2;
  const shade = shader(P, hex, [['p0', 'p1', 'p2', 'p3', 'p4', 'p5'].map((k) => CP[k]), ['h0', 'h1', 'h2', 'h3'].map((k) => CP[k]), ['l0', 'l1'].map((k) => CP[k])]);
  function horn(g, x, y, s, c1, c2) {
    // Cuerno de carnero enroscado al costado de la cabeza: sube, va hacia atrás y baja con la punta adelante.
    const pts = [[x, y], [x - 1 * s, y - 2.5], [x - 3.5 * s, y - 3.5], [x - 5.5 * s, y - 2], [x - 6 * s, y + 1], [x - 4.5 * s, y + 3], [x - 2.5 * s, y + 3]];
    g.tube(pts, 1.8, 0.7, c1);
    for (let i = 1; i < pts.length - 1; i += 2) g.px(pts[i][0], pts[i][1] - 0.8, c2);
  }
  // o: { ph, walk, bob, lean, armsUp (0..1), slam, open, tail }
  function draw(o) {
    const g = brush(P, hex, W, H);
    const bob = o.bob || 0, lean = o.lean || 0, up = o.armsUp || 0;
    const hip = [20 + lean * 2, G - 15 + bob];
    const sh = [hip[0] + 5 + lean * 5, hip[1] - 13 + Math.abs(lean) * 2 + up * -1];
    const head = [sh[0] + 5 + lean * 3, sh[1] - 2 + lean * 3];
    // Cola con púa.
    const tw = o.tail || 0;
    g.tube([[hip[0] - 2, hip[1]], [hip[0] - 8, hip[1] + 3 + tw], [hip[0] - 13, hip[1] + 2 + tw * 1.5], [hip[0] - 16, hip[1] - 1 + tw]], 2.4, 1, CP.p2);
    g.poly([[hip[0] - 16, hip[1] - 3 + tw], [hip[0] - 18.5, hip[1] - 1 + tw], [hip[0] - 15, hip[1] + 0.5 + tw]], CP.h2);
    // Brazo lejano.
    const shF = [sh[0] + 1, sh[1] + 2];
    const hF = up ? [sh[0] + 3 + up * 2, sh[1] - 8 * up + (o.slam ? 18 : 0)] : [sh[0] + 4 + (o.swing || 0), hip[1] + 4];
    const [eF] = ik(shF, hF, 6, 6, 1);
    g.limb(shF, eF, hF, 4, CP.p1);
    g.blob(hF[0], hF[1], 2.2, CP.p1);
    // Piernas gruesas.
    for (const [ph, c, dx] of [[o.ph + Math.PI, CP.p1, 3], [o.ph, CP.p3, -2]]) {
      const L = stepLeg([hip[0] + dx, hip[1]], G, ph, { stride: o.walk ? 4 : 0, lift: o.walk ? 2.5 : 0, l1: 8, l2: 8, bend: 1, dx: o.walk ? 0 : dx * 0.6 });
      g.blob(L.hip[0], L.hip[1], 4, c);
      g.limb(L.hip, L.knee, L.foot, 5, c);
      g.blob(L.knee[0], L.knee[1], 2.6, c);
      g.rect(L.foot[0] - 2, L.foot[1] - 1, L.foot[0] + 4, L.foot[1] + 1, c);
      for (const k of [0, 2, 4]) g.px(L.foot[0] + k, L.foot[1] + 0.5, CP.h2);
    }
    // Torso: espalda enorme y encorvada, pecho y vientre marcados.
    g.tube([[hip[0], hip[1] - 1], [lerp(hip[0], sh[0], 0.5) - 2, lerp(hip[1], sh[1], 0.5) - 1], sh], 7, 8, CP.p3);
    g.blob(sh[0] - 1, sh[1] - 1, 7.5, CP.p3);
    g.blob(sh[0] + 3, sh[1] + 4, 4, CP.p4); // pecho
    g.line([sh[0] + 3, sh[1] + 1], [sh[0] + 3, sh[1] + 7], CP.p2);
    for (let k = 0; k < 3; k++) g.line([hip[0] + 3, hip[1] - 4 - k * 2.5], [hip[0] + 7, hip[1] - 4 - k * 2.5], CP.p2); // abdomen
    // Púas en el lomo.
    for (let k = 0; k < 5; k++) {
      const u = k / 4, x = lerp(hip[0] - 3, sh[0] - 3, u), y = lerp(hip[1] - 6, sh[1] - 7, u);
      g.poly([[x - 1, y + 1], [x - 2, y - 1.5 - (k % 2)], [x + 1, y + 0.5]], CP.p1);
    }
    // Taparrabos.
    g.poly([[hip[0] - 4, hip[1] - 1], [hip[0] + 6, hip[1] - 1], [hip[0] + 5, hip[1] + 6], [hip[0] + 1, hip[1] + 5], [hip[0] - 3, hip[1] + 6]], CP.l1);
    g.line([hip[0] - 4, hip[1] - 1], [hip[0] + 6, hip[1] - 1], CP.l0, 2);
    // Cabeza: cuernos de carnero, morro con colmillos y ojos rojos.
    const [hx, hy] = head, op = o.open || 0;
    horn(g, hx - 0.5, hy - 2.5, 1, CP.h0, CP.h2);
    g.blob(hx, hy, 5, CP.p3);
    g.poly([[hx + 1, hy - 1], [hx + 7, hy + 1], [hx + 7, hy + 3], [hx + 2, hy + 4]], CP.p4);
    g.poly([[hx + 1, hy + 3 + op * 0.3], [hx + 6, hy + 3 + op], [hx + 5.5, hy + 5 + op], [hx, hy + 5]], CP.p3);
    g.line([hx + 2, hy + 3 + op * 0.5], [hx + 6, hy + 3 + op * 0.7], CP.m, op > 0.5 ? 2 : 1);
    g.px(hx + 3, hy + 2.5, CP.t); g.px(hx + 5, hy + 2.5, CP.t); g.px(hx + 4, hy + 4 + op, CP.t);
    g.px(hx + 6.5, hy + 0.5, CP.p0);
    g.rect(hx + 1, hy - 2, hx + 4, hy - 1, CP.p1); // ceño
    g.px(hx + 2, hy - 1, CP.e0); g.px(hx + 3, hy - 1, CP.e1);
    horn(g, hx + 0.5, hy - 2, 1, CP.h2, CP.h3);
    // Brazo cercano con garras.
    const shN = [sh[0] - 2, sh[1] + 1];
    const hN = up ? [sh[0] - 1 + up * 3, sh[1] - 9 * up + (o.slam ? 19 : 0)] : [sh[0] + 2 - (o.swing || 0), hip[1] + 5];
    const [eN] = ik(shN, hN, 6.5, 6.5, 1);
    g.limb(shN, eN, hN, 5, CP.p4, CP.p5);
    g.blob(shN[0], shN[1], 3.6, CP.p4);
    g.blob(hN[0], hN[1], 2.6, CP.p4);
    const dn = up && !o.slam ? -1 : 1;
    for (const k of [-2, 0, 2]) g.line([hN[0] + k, hN[1] + dn * 2], [hN[0] + k + 1, hN[1] + dn * 4], CP.h2);
    if (o.slam) { // polvo del golpe
      for (const [x, y] of [[hN[0] - 6, G - 1], [hN[0] + 7, G - 2], [hN[0] - 4, G - 4], [hN[0] + 5, G - 5], [hN[0] + 9, G]]) g.blob(x, y, 1.4, CP.h1);
    }
    return shade(g.b);
  }
  const idle = cyc(4, (s, c) => draw({ ph: 0, bob: s > 0 ? 0 : 1, lean: 0.2, open: 0.3 + 0.3 * Math.max(0, s), tail: c, swing: 0 }));
  const walk = cyc(6, (s, c, i, ph) => draw({ ph, walk: 1, bob: Math.abs(c) > 0.6 ? 0 : 1, lean: 0.3, open: 0.4, tail: s * 1.5, swing: s * 2 }));
  const attack = [
    draw({ ph: 0, lean: -0.1, armsUp: 0.7, open: 1, bob: 0 }),
    draw({ ph: 0, lean: -0.25, armsUp: 1, open: 1.6, bob: 0 }),
    draw({ ph: 0, lean: 0.6, armsUp: 1, slam: 1, open: 1.6, bob: 2 }),
    draw({ ph: 0, lean: 0.5, open: 0.8, bob: 1 }),
  ];
  return { idle, walk, attack };
}

// ---------- Heraldo de la Grieta (jefe): caballero de armadura negra con cuernos, núcleo rojo y capa carmesí ----------
const HE = {
  a0: '#0a090e', a1: '#17151e', a2: '#25222e', a3: '#363240', a4: '#4c4858', a5: '#6a6678',
  au0: '#4a3010', au1: '#8a6420', au2: '#c8a040',
  r0: '#3a060a', r1: '#6a0e14', r2: '#981a1e', r3: '#c42a28',
  h0: '#3a2e22', h1: '#6e5a40', h2: '#a8906a', h3: '#dcc8a0',
  g0: '#ff1a1a', g1: '#ff7050', g2: '#ffd0b0',
};
export function heraldo(P, hex) {
  const W = 64, H = 60, G = H - 2, cx = 32;
  const shade = shader(P, hex, [['a0', 'a1', 'a2', 'a3', 'a4', 'a5'].map((k) => HE[k]), ['au0', 'au1', 'au2'].map((k) => HE[k]), ['r0', 'r1', 'r2', 'r3'].map((k) => HE[k]), ['h0', 'h1', 'h2', 'h3'].map((k) => HE[k])]);
  // Llama roja en la mano.
  function fire(g, x, y, k, t) {
    if (k <= 0) return;
    for (let i = 0; i < 7; i++) {
      const u = ((t * 0.9 + i / 7) % 1), fx = x + Math.sin(i * 2.3 + t * 6) * 2.2, fy = y - u * 9 * k;
      g.blob(fx, fy, (1 - u) * 2.4 * k + 0.4, u < 0.3 ? HE.g2 : u < 0.6 ? HE.g1 : HE.g0);
    }
    g.blob(x, y, 2.2 * k, HE.g1);
  }
  // o: { breath, step:[l,r], armsUp, slam, glow, cape, t, fire }
  function draw(o) {
    const g = brush(P, hex, W, H);
    const br = o.breath || 0, up = o.armsUp || 0, cw = o.cape || 0, t = o.t || 0, gl = o.glow || 0;
    const hipY = G - 15 + (o.bob || 0), shY = hipY - 15 + br;
    // Capa carmesí detrás, rasgada.
    const hem = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8, x = cx - 16 + u * 32 + Math.sin(t + u * 4) * cw; hem.push([x, G - 1 - (i % 2 ? 3 : 0) + Math.cos(t + u * 3) * cw * 0.5]); }
    g.poly([[cx - 11, shY - 1], [cx + 11, shY - 1], ...hem.reverse()], HE.r1);
    g.poly([[cx - 6, shY], [cx + 6, shY], [cx + 9, G - 6], [cx - 9, G - 6]], HE.r2);
    // Piernas acorazadas.
    for (const s of [-1, 1]) {
      const lift = (o.step || [0, 0])[s < 0 ? 0 : 1];
      const hip = [cx + s * 5, hipY], foot = [cx + s * 7, G - lift * 3], knee = [cx + s * 7.5, lerp(hipY, G, 0.5) - lift * 2];
      g.limb(hip, knee, foot, 6, HE.a2);
      g.blob(knee[0], knee[1], 3, HE.a3);
      g.poly([[knee[0] - 2, knee[1] - 1], [knee[0] + s * 3, knee[1] - 4], [knee[0] + 2, knee[1]]], HE.a4);
      g.rect(foot[0] - 4, foot[1] - 2, foot[0] + 4, foot[1] + 1, HE.a1);
      g.line([foot[0] - 3, foot[1] - 2], [foot[0] + 3, foot[1] - 2], HE.au1);
    }
    // Faldón de placas y tabardo rojo.
    g.poly([[cx - 9, hipY - 3], [cx + 9, hipY - 3], [cx + 10, hipY + 5], [cx - 10, hipY + 5]], HE.a2);
    for (const x of [-6, 0, 6]) g.line([cx + x, hipY - 2], [cx + x, hipY + 5], HE.a1);
    g.poly([[cx - 4, hipY - 3], [cx + 4, hipY - 3], [cx + 3, hipY + 12 + Math.sin(t) * cw], [cx, hipY + 14], [cx - 3, hipY + 12 + Math.cos(t) * cw]], HE.r2);
    g.line([cx - 4, hipY - 3], [cx + 4, hipY - 3], HE.au1, 2);
    // Torso: peto con núcleo rojo y filos dorados.
    g.poly([[cx - 11, shY], [cx + 11, shY], [cx + 9, hipY - 3], [cx - 9, hipY - 3]], HE.a3);
    g.poly([[cx - 7, shY + 2], [cx + 7, shY + 2], [cx + 5, hipY - 5], [cx, hipY - 3], [cx - 5, hipY - 5]], HE.a4);
    g.line([cx - 7, shY + 2], [cx, hipY - 3], HE.au1); g.line([cx + 7, shY + 2], [cx, hipY - 3], HE.au1);
    g.line([cx, shY + 2], [cx, hipY - 4], HE.a2);
    // Núcleo: gema roja con rayos.
    const cy = shY + 7;
    g.blob(cx, cy, 2.8 + gl, HE.g0);
    g.blob(cx, cy, 1.4 + gl * 0.6, HE.g1);
    g.px(cx, cy, HE.g2);
    if (gl > 0.3) for (const [dx, dy] of [[0, -5], [0, 5], [-5, 0], [5, 0]]) g.line([cx + dx * 0.6, cy + dy * 0.6], [cx + dx * (1 + gl * 0.3), cy + dy * (1 + gl * 0.3)], HE.g1);
    // Brazos.
    for (const s of [-1, 1]) {
      const sh = [cx + s * 11, shY + 2];
      const hand = up ? [cx + s * (13 + up * 2), shY - 9 * up + (o.slam ? 26 : 0)] : [cx + s * 15, hipY + 2 + (o.swing || 0) * s];
      const el = up ? [cx + s * 16, shY - 1 + (o.slam ? 10 : 0)] : [cx + s * 15, shY + 9];
      g.limb(sh, el, hand, 5, HE.a2);
      g.blob(el[0], el[1], 2.4, HE.a3);
      g.blob(hand[0], hand[1], 3, HE.a1);
      g.px(hand[0] - 1, hand[1] - 1, HE.a4);
      // Hombrera con pinchos y filo dorado.
      g.blob(sh[0], sh[1] - 1, 5, HE.a3, 0.85);
      g.line([sh[0] - 4, sh[1] + 2], [sh[0] + 4, sh[1] + 2], HE.au1);
      g.poly([[sh[0] + s * 1, sh[1] - 4], [sh[0] + s * 4, sh[1] - 10], [sh[0] + s * 4, sh[1] - 3]], HE.a4);
      g.poly([[sh[0] + s * 4, sh[1] - 2], [sh[0] + s * 8, sh[1] - 6], [sh[0] + s * 6, sh[1]]], HE.a4);
      if (o.fire) fire(g, hand[0], hand[1] - 1, o.fire, t + (s > 0 ? 0.5 : 0));
    }
    // Yelmo con cuernos curvos y visera de brillo rojo.
    const hy = shY - 7 + br * 0.5;
    for (const s of [-1, 1]) g.tube([[cx + s * 4, hy - 2], [cx + s * 8, hy - 4], [cx + s * 10, hy - 8], [cx + s * 9.5, hy - 12], [cx + s * 8, hy - 14]], 2.2, 0.8, HE.h1);
    for (const s of [-1, 1]) g.px(cx + s * 9.5, hy - 11, HE.h3);
    g.blob(cx, hy, 5.5, HE.a3);
    g.poly([[cx - 5, hy - 1], [cx + 5, hy - 1], [cx + 4, hy + 6], [cx, hy + 7], [cx - 4, hy + 6]], HE.a3);
    g.line([cx, hy - 6], [cx, hy + 6], HE.au1);
    g.line([cx - 4, hy + 1], [cx + 4, hy + 1], HE.a0, 2);
    g.line([cx - 3.5, hy + 1], [cx - 1, hy + 2], HE.g0); g.line([cx + 1, hy + 2], [cx + 3.5, hy + 1], HE.g0);
    g.px(cx - 2, hy + 1, gl > 0.5 ? HE.g2 : HE.g1); g.px(cx + 2, hy + 1, gl > 0.5 ? HE.g2 : HE.g1);
    for (const y of [3, 4.5]) g.line([cx - 2, hy + y], [cx + 2, hy + y], HE.a1);
    return shade(g.b);
  }
  const idle = cyc(6, (s, c, i, ph) => draw({ breath: s > 0 ? 0 : 1, cape: 1 + 0.6 * s, t: ph, glow: 0.3 + 0.3 * s, fire: 0.5 + 0.15 * c }));
  const walk = cyc(6, (s, c, i, ph) => draw({ step: [Math.max(0, s), Math.max(0, -s)], bob: Math.abs(s) > 0.5 ? 0 : 1, cape: 1.6 + 0.6 * c, t: ph * 2, swing: s * 2, glow: 0.2, fire: 0.4 }));
  const attack = [
    draw({ armsUp: 0.7, cape: 1, t: 0, glow: 0.8, fire: 0.8 }),
    draw({ armsUp: 1, cape: 1.4, t: 1, glow: 1, fire: 1, breath: -1 }),
    draw({ armsUp: 1, slam: 1, cape: 2, t: 2, glow: 1, bob: 2, fire: 0.6 }),
    draw({ cape: 1.4, t: 3, glow: 0.5, bob: 1, fire: 0.4 }),
  ];
  const cast = cyc(4, (s, c, i, ph) => draw({ armsUp: 0.6, cape: 1.2 + 0.4 * s, t: ph, glow: 1 + 0.3 * s, fire: 1.1 + 0.2 * c, breath: -1 }));
  return { idle, walk, attack, cast };
}
