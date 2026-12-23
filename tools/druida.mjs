// Druida pintado con Codixel a partir de su hoja de referencia: astas de ciervo, melena castaña, orejas
// puntiagudas y ojos verdes, hombreras de hojas, túnica azulada bajo cuero, tiras verdes en el faldón, capa
// verde oscura y un cayado de raíz con un cristal verde. Las formas animales están en formas.mjs.
import { H, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  l0: '#16301c', l1: '#28542a', l2: '#417a34', l3: '#66a542', l4: '#a2d45c',
  w0: '#2c1c14', w1: '#4c3322', w2: '#735034', w3: '#9c7348',
  a0: '#5c4430', a1: '#8e6c48', a2: '#c4a071',
  h0: '#38221a', h1: '#5a3826', h2: '#7c5236',
  s0: '#9a6448', s1: '#c88c64', s2: '#e6b48a',
  b0: '#1f2634', b1: '#333f55', b2: '#50607a',
  t0: '#352a28', t1: '#51413a', t2: '#6d5a4e',
  g1: '#17884e', g2: '#36d07a', g3: '#8dffb0', g4: '#ecfff2',
  metal: '#c8bfa0', face: '#120c0a',
};
const PAD_X = 8, PAD_Y = 14, W2 = 48 + PAD_X * 2, H2 = H + PAD_Y;

// Cayado de raíz: grip es el agarre, ang el giro desde la vertical (+ hacia delante), up/down el largo a cada
// lado. La punta se abre en dos ramas que abrazan el cristal. Devuelve el centro del cristal.
export function cayado(g, grip, ang, { up = 12, down = 12, glow = 0, size = 1, cols = C, leaf = 1 } = {}) {
  const u = [Math.sin(ang), -Math.cos(ang)], n = [Math.cos(ang), Math.sin(ang)];
  const at = (a, b = 0) => [grip[0] + u[0] * a + n[0] * b, grip[1] + u[1] * a + n[1] * b];
  // Mango nudoso: tramos que se desvían un poco.
  const wob = [0, 0.7, -0.3, 0.6, 0];
  for (let i = 0; i < 4; i++) {
    const a = -down + ((up + down) * i) / 4, b = -down + ((up + down) * (i + 1)) / 4;
    g.line(at(a, wob[i]), at(b, wob[i + 1]), cols.w1, 2);
    g.line(at(a, wob[i] - 0.6), at(b, wob[i + 1] - 0.6), cols.w2);
  }
  g.px(...at(up * 0.35, 0.6), cols.w3); g.px(...at(-down * 0.5, -0.5), cols.w3);
  const s = size, cc = at(up + 5.2 * s);
  // Ramas: la de atrás más larga y con un brote.
  for (const [k, len, c, c2] of [[-1, 9.6, cols.w2, cols.w3], [1, 8.2, cols.w1, cols.w2]]) {
    const p = [at(up - 0.5, 0), at(up + 2.2 * s, k * 2.7 * s), at(up + 5.6 * s, k * 3.7 * s), at(up + len * s, k * 1.7 * s)];
    for (let i = 1; i < p.length; i++) g.line(p[i - 1], p[i], c, i < 3 ? 2 : 1);
    g.line(p[1], p[2], c2);
    g.line(p[2], at(up + 7.2 * s, k * 5.4 * s), c);
  }
  if (leaf) { g.line(at(up + 1, -1.5), at(up + 2.5, -4.6), cols.l3); g.line(at(up - 1, 1), at(up - 2.4, 3.4), cols.l2); g.px(...at(up + 2.6, -4.8), cols.l4); }
  if (glow > 0.6) g.blob(cc[0], cc[1], 2.6 * s + glow, cols.g1);
  g.poly([at(up + 2 * s), at(up + 5 * s, -1.9 * s), at(up + 8.6 * s), at(up + 5 * s, 1.9 * s)], cols.g2);
  g.line(at(up + 3 * s, -0.4), at(up + 7.4 * s, -0.2), cols.g3);
  g.px(...at(up + 5.4 * s, -0.5), cols.g4);
  if (glow > 0.6) g.px(...at(up + 4.2 * s, 0.4), cols.g4);
  return cc;
}

export function druida(P, hex) {
  const { lerp } = util;

  // Asta: tronco curvo que sube hacia atrás (k=-1) o hacia delante (k=1) con tres candiles.
  function antler(g, x, y, k, base, lite) {
    const p = [[x, y], [x + 2.4 * k, y - 2.6], [x + 5 * k, y - 5.2], [x + 5.4 * k, y - 8.6], [x + 4 * k, y - 11.4]];
    for (let i = 1; i < p.length; i++) g.line(p[i - 1], p[i], base, i < 3 ? 2 : 1);
    g.line(p[1], [x + 0.6 * k, y - 6], base); g.line(p[2], [x + 8 * k, y - 6.6], base); g.line(p[3], [x + 7.6 * k, y - 10.6], base);
    g.line(p[0], p[1], lite); g.px(...p[2], lite); g.px(...p[4], lite); g.px(x + 8 * k, y - 6.6, lite); g.px(x + 0.6 * k, y - 6, lite);
  }
  // Hojas en abanico de una hombrera.
  function leaves(g, x, y, dir, trail = 0) {
    const L = [[-5.6, 1.6, C.l1], [-4.4, 4, C.l0], [-2, 5, C.l1], [-5.4, -0.8, C.l2], [-3.6, 2.4, C.l2], [-1, 3.4, C.l3]];
    for (const [dx, dy, c] of L) {
      const e = [x + dx * dir - trail * 0.3, y + dy];
      g.poly([[x + 1.4 * dir, y - 1.4], [x + dx * 0.6 * dir + 0.8, y + dy * 0.4 + 1.3], e, [x + dx * 0.6 * dir - 0.8, y + dy * 0.4 - 1.3]], c);
    }
    g.line([x + 0.5 * dir, y - 0.6], [x - 3.6 * dir, y + 0.2], C.l4);
    g.px(x - 1.2 * dir, y + 2, C.l4);
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W2, H2), g = painter(b, P, hex), S = skeleton(pose);
    b.ox = -PAD_X; b.oy = -PAD_Y;
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;

    // Capa verde oscura, rota abajo.
    const cx = -2 - trail * 2.1, hem = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, w = Math.sin(t + k * 1.3) * 0.8;
      hem.push([lerp(hip[0] + 1, hip[0] - 6 + cx, u) + w, hip[1] + 8.5 - trail * u * 2 - (k % 2 ? 1.8 : 0) + w * 0.4]);
    }
    g.poly([[neck[0] + 1, neck[1] + 1], ...hem, [neck[0] - 5 - trail, neck[1] + 3]], C.l0);
    g.line([neck[0] - 4 - trail, neck[1] + 4], [hem[5][0] + 1, hem[5][1] - 1], C.l1);
    g.line([neck[0] - 3, neck[1] + 6], [hem[3][0], hem[3][1] - 1], '#0e2014');
    for (const k of [1, 3, 5]) g.px(hem[k][0], hem[k][1], C.l2);

    if (o.back) cayado(g, armF.hand, o.ang, o);

    // Brazo lejano: manga azulada y brazal.
    g.limb(armF.sh, armF.el, armF.hand, 3, 2, C.b0);
    g.line([lerp(armF.el[0], armF.hand[0], 0.3), lerp(armF.el[1], armF.hand[1], 0.3)], [lerp(armF.el[0], armF.hand[0], 0.8), lerp(armF.el[1], armF.hand[1], 0.8)], C.w1, 3);

    // Piernas: calzas y botas de cuero atadas.
    for (const [L, base, boot, lite] of [[legF, C.t0, C.w0, C.w1], [legN, C.t1, C.w1, C.w2]]) {
      g.limb(L.hip, L.knee, L.ankle, 3, 3, base);
      g.line([lerp(L.knee[0], L.ankle[0], 0.2), lerp(L.knee[1], L.ankle[1], 0.2)], L.ankle, boot, 3);
      g.boot(L, boot, lite, C.face);
      g.px(lerp(L.knee[0], L.ankle[0], 0.4), lerp(L.knee[1], L.ankle[1], 0.4), lite);
    }

    // Faldón de cuero raído con tiras verdes por delante.
    cloth(g, [[hip[0] - 4, hip[1] - 1], [hip[0] - 2, hip[1] - 1], [hip[0], hip[1] - 1], [hip[0] + 2, hip[1] - 1], [hip[0] + 3.8, hip[1] - 1]], 7.5, 0.8 + trail, t, C.t1, C.t0, { tatter: 1.6, amp: 0.7 });
    g.line([hip[0] - 3.8, hip[1]], [hip[0] - 4.8 - trail * 0.8, hip[1] + 5], C.t2);
    const tab = cloth(g, [[hip[0], hip[1] - 1], [hip[0] + 1.4, hip[1] - 1], [hip[0] + 2.6, hip[1] - 1]], 7.6, trail * 0.6, t + 0.6, C.l2, null, { tatter: 1.6, amp: 0.6 });
    g.line([hip[0] + 1.2, hip[1] + 1], [tab[1][0], tab[1][1] - 1], C.l3);
    g.line([hip[0] - 1.6, hip[1]], [hip[0] - 2.2 - trail * 0.6, hip[1] + 5], C.l1);

    // Torso: túnica azulada, chaleco de cuero cruzado.
    const up = (u, d = 0) => [lerp(hip[0], neck[0], u) + d, lerp(hip[1], neck[1], u)];
    g.poly([up(1, -3.6), up(1, 3.2), up(0, 3.6), up(0, -4)], C.b1);
    g.poly([up(1, 0.6), up(1, 3.2), up(0, 3.6), up(0, 1.6)], C.t1);
    g.poly([up(1, -3.6), up(1, -1.8), up(0, -2), up(0, -4)], C.t1);
    g.line(up(0.8, -0.6), up(0.2, -0.4), C.b2);
    g.line(up(0.9, 2.6), up(0.1, -2.8), C.w2); // correa
    // Cinturón ancho con hebilla y bolsa.
    g.line([hip[0] - 4, hip[1] - 1], [hip[0] + 3.6, hip[1] - 1], C.w1, 2);
    g.line([hip[0] - 3.8, hip[1] - 1.8], [hip[0] + 3.4, hip[1] - 1.8], C.w2);
    g.blob(hip[0] + 1, hip[1] - 1, 1.3, C.metal); g.px(hip[0] + 1, hip[1] - 1, C.w1);
    g.rect(hip[0] - 4.4, hip[1] + 0.2, hip[0] - 2.4, hip[1] + 2.6, C.w2); g.px(hip[0] - 3.4, hip[1] + 1, C.w0);

    leaves(g, neck[0] + 2.6, neck[1] + 1.2, -1);

    // Cabeza: asta lejana, melena por detrás, cara de 3/4 con barba, oreja puntiaguda y asta cercana.
    const hx = head[0], hy = head[1];
    antler(g, hx + 1.8, hy - 4, 1, C.a0, C.a1);
    g.poly([[hx - 4, hy - 2], [hx - 2.4, hy - 4.6], [hx + 1.6, hy - 5], [hx + 3.4, hy - 2.4], [hx + 2, hy + 2], [hx + 0, hy + 5.5], [hx - 3.4 - trail * 0.8, hy + 7], [hx - 5 - trail * 0.6, hy + 4]], C.h1);
    g.line([hx - 4.2, hy + 1], [hx - 4.4 - trail * 0.7, hy + 5], C.h0); g.line([hx - 2.8, hy + 2], [hx - 3 - trail * 0.6, hy + 6], C.h2);
    g.poly([[hx - 0.8, hy - 1.2], [hx + 3, hy - 1.4], [hx + 3.6, hy + 0.4], [hx + 3, hy + 3], [hx + 0.8, hy + 4], [hx - 1, hy + 2.4]], C.s1);
    g.px(hx + 1.6, hy + 1.2, C.s2);
    g.px(hx + 3.7, hy + 0.9, C.s2); // nariz
    g.poly([[hx - 1, hy + 1.6], [hx + 0.8, hy + 2.2], [hx + 3.2, hy + 2.2], [hx + 3, hy + 4.4], [hx + 1.6, hy + 5.6], [hx, hy + 4.6]], C.h1); // barba
    g.px(hx + 2.2, hy + 2.6, C.s0);
    const e = o.eyes ?? 1;
    g.line([hx + 0.6, hy - 0.9], [hx + 3, hy - 0.9], C.h0); // cejas
    for (const x of [0.9, 2.9]) { g.px(hx + x, hy + 0.1, e ? C.g3 : C.s0); if (e > 1) g.px(hx + x + 1, hy + 0.1, C.g2); }
    g.poly([[hx - 1, hy - 0.4], [hx - 3.8, hy - 2.6], [hx - 1.6, hy + 1.6]], C.s1); g.px(hx - 1.8, hy + 0, C.s0); // oreja
    g.poly([[hx - 2.6, hy - 4], [hx + 2.6, hy - 4.2], [hx + 3.4, hy - 1.8], [hx - 1.4, hy - 1.6]], C.h1); g.line([hx - 1.4, hy - 1.6], [hx - 1.8, hy + 4.6], C.h2); g.line([hx - 2.4, hy - 4.2], [hx + 2.4, hy - 4.2], C.h2); g.line([hx - 1.6, hy - 2.6], [hx + 3, hy - 2.8], C.a2); // diadema
    g.px(hx + 1.8, hy - 2.8, C.g3);
    antler(g, hx - 1.6, hy - 4.2, -1, C.a1, C.a2);

    if (!o.back) cayado(g, armF.hand, o.ang, o);
    g.blob(armF.hand[0], armF.hand[1], 1.2, C.s0);

    // Hombrera y brazo cercanos.
    g.limb(armN.sh, armN.el, armN.hand, 3, 2, C.b1, C.b2);
    g.line([lerp(armN.el[0], armN.hand[0], 0.25), lerp(armN.el[1], armN.hand[1], 0.25)], [lerp(armN.el[0], armN.hand[0], 0.75), lerp(armN.el[1], armN.hand[1], 0.75)], C.w2, 3);
    g.blob(armN.hand[0], armN.hand[1], 1.2, C.s1);
    leaves(g, neck[0] - 2.4, neck[1] + 1.2, 1, trail);
    if (o.fire) {
      const p = armN.hand;
      g.blob(p[0], p[1] - 1, 1.8 * o.fire + 0.3, C.g1);
      [[-1.2, -3], [0.3, -5], [1.6, -2.6]].forEach(([x, y], k) => g.line([p[0] + x * 0.4, p[1] - 1], [p[0] + x + Math.sin(t * 2.2 + k * 2) * 0.9, p[1] + y * o.fire], k === 1 ? C.g3 : C.g2));
      g.blob(p[0], p[1] - 1, 0.9, C.g4);
    }
    for (const [x, y, c] of o.motes || []) { g.px(x, y, c); g.px(x + 1, y, c); }
    return b;
  }

  const rel = (S, arm, p) => [p[0] - S[arm].sh[0], p[1] - S[arm].sh[1]];
  const out = { idle: [], walk: [], attack: [] };

  // Reposo: cayado apoyado, llama verde en la mano y hojas que suben girando.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0.02, legN: { t: -0.2, k: 0.05 }, legF: { t: 0.24, k: 0.05 }, breath: br };
    const S0 = skeleton(base);
    const hf = [S0.hip[0] + 7.6, S0.neck[1] + 5], hn = [S0.hip[0] - 6.4, S0.neck[1] + 5 - br * 0.5];
    const motes = [];
    for (let k = 0; k < 4; k++) {
      const u = ((i / 8) + k / 4) % 1;
      motes.push([S0.hip[0] - 9 + ((k * 7) % 20) + Math.sin(u * 7 + k * 2) * 2, S0.hip[1] + 6 - u * 22, u < 0.6 ? C.l3 : C.g2]);
    }
    out.idle.push(draw({ ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 },
      { t: ph, ang: 0.05, up: 10, down: 13.5, glow: 0.5 + 0.3 * Math.sin(ph), fire: 0.9, eyes: i === 5 ? 0 : 1, motes }));
  }
  // Caminar: el cayado hace de bastón.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.58, lean: 0.13 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF }, S0 = skeleton(base), sw = w.swing;
    const hf = [S0.neck[0] + 6.6 - sw, S0.neck[1] + 5.6], hn = [S0.armN.sh[0] - 1 + sw * 3, S0.armN.sh[1] + 6.8 - Math.abs(sw) * 0.6];
    out.walk.push(draw({ ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 },
      { t: w.phase * 2, ang: 0.1 + sw * 0.16, up: 10, down: 11, glow: 0.4, trail: 1.4 + Math.cos(w.phase * 2) * 0.5 }));
  }
  // Espina Viva: carga el cayado atrás y lo proyecta al frente con un destello.
  [
    { a: -0.9, hx: 0, hy: 3, lean: -0.08, dx: -0.6, back: 1, glow: 0.9 },
    { a: -0.55, hx: 1, hy: 2, lean: -0.12, dx: -1, back: 1, glow: 1.3 },
    { a: 1.05, hx: 6, hy: 4, lean: 0.2, dx: 1.2, glow: 1.7 },
    { a: 1.2, hx: 7, hy: 4.6, lean: 0.24, dx: 1.6, glow: 1.4 },
    { a: 0.85, hx: 6.6, hy: 5, lean: 0.14, dx: 0.8, glow: 0.9 },
    { a: 0.35, hx: 6.6, hy: 5, lean: 0.05, dx: 0.3, glow: 0.5 },
  ].forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.42, k: 0.12 }, legF: { t: 0.46, k: 0.3 } };
    const S0 = skeleton(base), hf = [S0.neck[0] + s.hx, S0.neck[1] + s.hy];
    const hn = i < 2 ? [S0.hip[0] + 5, S0.neck[1] + 4] : [S0.hip[0] - 5, S0.hip[1] - 2];
    out.attack.push(draw({ ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 },
      { t: i * 1.3, ang: s.a, up: 8.5, down: 11, glow: s.glow, back: s.back, eyes: 2, fire: i < 2 ? 0.7 : 0, trail: i >= 2 && i < 5 ? 1.5 : 0.4 }));
  });
  return out;
}
