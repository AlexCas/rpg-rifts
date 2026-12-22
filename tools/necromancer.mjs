// Necromancer pintado con Codixel a partir de su hoja de referencia: capucha violeta con la cara en negro y
// ojos verde espectral, esclavina en picos con ribete verde, caja torácica de hueso sobre el pecho, cinturón
// de calaveras, faldón abierto con un paño central, capa hecha jirones, llama de almas en la mano y guadaña.
import { H, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  r0: '#120e1c', r1: '#221b32', r2: '#352b4c', r3: '#4b3f68', r4: '#6b5c8c',
  g0: '#0e4038', g1: '#1f7a64', g2: '#46c08c', g3: '#7dffc0', g4: '#e0fff0',
  b0: '#6a604c', b1: '#a89c7c', b2: '#d8ceac', b3: '#f4eed8',
  w0: '#2a1c16', w1: '#4e3626', w2: '#76563a',
  m0: '#1c3238', m1: '#35606a', m2: '#6aa8a0',
  face: '#05030a', boot: '#2e2024', boot2: '#483238',
};
// La guadaña no cabe en el lienzo común de las clases: este es más grande y conserva el mismo suelo y centro.
const PAD_X = 10, PAD_Y = 12, W2 = 48 + PAD_X * 2, H2 = H + PAD_Y;

// Guadaña: grip es el agarre, ang el giro del mango desde la vertical (+ hacia delante). La hoja nace en la
// punta y se curva hacia delante. up/down: largo del mango a cada lado del agarre. Devuelve la punta de la hoja.
export function scythe(g, grip, ang, { up = 13, down = 12, glow = 0, size = 1, cols = C } = {}) {
  const u = [Math.sin(ang), -Math.cos(ang)], n = [Math.cos(ang), Math.sin(ang)];
  const at = (a, b) => [grip[0] + u[0] * a + n[0] * b, grip[1] + u[1] * a + n[1] * b];
  g.line(at(-down, 0), at(up, 0), cols.w1, 2);
  g.line(at(-down, -0.6), at(up, -0.6), cols.w2);
  g.px(...at(-down, 0), cols.b1);
  // Media luna: lomo oscuro por fuera y filo de luz por dentro.
  const outer = [], inner = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, a = t * 1.75, wd = 4.6 * size * Math.pow(1 - t, 0.75);
    const x = Math.sin(a) * 12.5 * size, y = up + 1.8 * size - (1 - Math.cos(a)) * 9.5 * size;
    outer.push(at(y, x));
    inner.push(at(y - wd * Math.cos(a * 0.55), x - wd * Math.sin(a * 0.55)));
  }
  g.poly([...outer, ...inner.slice().reverse()], glow > 0.6 ? cols.g1 : cols.m1);
  for (let i = 1; i < outer.length; i++) {
    g.line(outer[i - 1], outer[i], cols.m0);
    g.line(inner[i - 1], inner[i], glow > 0.6 ? cols.g3 : cols.g2);
  }
  if (glow > 0.6) for (let i = 2; i < 8; i++) g.px(inner[i][0], inner[i][1], cols.g4);
  // Pico trasero y nudo de hueso con una gema en la unión.
  g.line(at(up, 0), at(up + 1.5, -3.2 * size), cols.m2); g.line(at(up + 1, 0), at(up + 4 * size, 0), cols.b1);
  g.blob(...at(up, 0), 1.5 * size, cols.b1);
  g.px(...at(up, 0), glow > 0.3 ? cols.g4 : cols.g3);
  return outer[10];
}

export function necromancer(P, hex) {
  const { lerp } = util;

  // Llama de almas: tres lenguas verdes que suben desde la palma.
  function soulFire(g, p, t, size = 1) {
    g.blob(p[0], p[1] - 1, 1.7 * size + 0.3, C.g1);
    [[-1.2, -3], [0.3, -5], [1.6, -2.6]].forEach(([x, y], k) => {
      const w = Math.sin(t * 2.2 + k * 2) * 0.9;
      g.line([p[0] + x * 0.4, p[1] - 1], [p[0] + x + w, p[1] + y * size], k === 1 ? C.g3 : C.g2);
    });
    g.blob(p[0], p[1] - 1, 0.9, C.g4);
  }
  function skull(g, x, y) {
    g.blob(x, y, 1.6, C.b2);
    g.px(x - 0.8, y, C.face); g.px(x + 0.8, y, C.face);
    g.px(x, y + 1.4, C.b1);
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W2, H2), g = painter(b, P, hex), S = skeleton(pose);
    b.ox = -PAD_X; b.oy = -PAD_Y;
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;

    // Capa: cae de los hombros por detrás, rasgada y con el forro verde azulado.
    const cx = -2.5 - trail * 2.2;
    const hem = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, w = Math.sin(t + k * 1.3) * 0.8;
      hem.push([lerp(hip[0] + 1, hip[0] - 6 + cx, u) + w, hip[1] + 8.5 - trail * u * 2.2 - (k % 2 ? 2.2 : 0) + w * 0.4]);
    }
    g.poly([[neck[0] + 1, neck[1] + 1], ...hem, [neck[0] - 5 - trail, neck[1] + 3]], C.r1);
    g.line([neck[0] - 4 - trail, neck[1] + 4], [hem[5][0] + 1, hem[5][1] - 1], C.r2);
    g.line([neck[0] - 3, neck[1] + 5], [hem[3][0], hem[3][1] - 1], C.r0);
    for (const k of [2, 4, 6]) g.px(hem[k][0], hem[k][1], C.g1);

    if (o.back) scythe(g, armF.hand, o.ang, o);

    // Brazo lejano: manga y mano verdosa.
    g.limb(armF.sh, armF.el, armF.hand, 3, 2, C.r1);
    g.line([armF.el[0], armF.el[1]], [lerp(armF.el[0], armF.hand[0], 0.7), lerp(armF.el[1], armF.hand[1], 0.7)], C.r2, 3);

    // Botas y calzas.
    for (const [L, base, boot] of [[legF, C.r0, C.boot], [legN, C.r1, C.boot2]]) {
      g.limb(L.hip, L.knee, L.ankle, 3, 3, base);
      g.line([lerp(L.knee[0], L.ankle[0], 0.4), lerp(L.knee[1], L.ankle[1], 0.4)], L.ankle, boot, 3);
      g.boot(L, boot, null, C.face);
    }

    // Faldón: dos paños abiertos por delante y una tira central con ribete verde.
    const top = [[hip[0] - 4, hip[1] - 1], [hip[0] - 2.5, hip[1] - 1], [hip[0] - 1, hip[1] - 1], [hip[0] + 0.5, hip[1] - 1]];
    cloth(g, top, 8.5, 1.4 + trail * 1.1, t, C.r2, C.r1, { tatter: 1.8, amp: 0.7 });
    g.line([hip[0] - 4, hip[1]], [hip[0] - 5.2 - trail * 0.9, hip[1] + 6], C.r3);
    cloth(g, [[hip[0] + 2, hip[1] - 1], [hip[0] + 3, hip[1] - 1], [hip[0] + 4, hip[1] - 1]], 7, -0.6 + trail * 0.6, t + 1.4, C.r1, null, { tatter: 1.5, amp: 0.6 });
    const tab = cloth(g, [[hip[0] + 0.2, hip[1] - 1], [hip[0] + 2, hip[1] - 1]], 8, trail * 0.6, t + 0.6, C.r3, null, { amp: 0.5 });
    g.line([hip[0] + 2.2, hip[1]], tab[0], C.g1);

    // Torso: túnica y caja torácica de hueso.
    const up = (u, d = 0) => [lerp(hip[0], neck[0], u) + d, lerp(hip[1], neck[1], u)];
    g.poly([up(1, -3.8), up(1, 3.2), up(0, 3.4), up(0, -4)], C.r2);
    g.poly([up(0.8, -1.6), up(0.8, 3.4), up(0.25, 3), up(0.25, -1.4)], C.r0);
    for (const [u, l, r, c] of [[0.72, -1.8, 3.4, C.b3], [0.44, -1.6, 3.2, C.b2], [0.17, -1, 2.8, C.b1]]) {
      const p = up(u);
      g.line([p[0] + l, p[1] + 0.3], [p[0] + r, p[1] + 0.3], c);
    }
    g.line(up(0.8, 1), up(0.1, 1), C.b2);
    // Cinturón con calaveras.
    g.line([hip[0] - 4, hip[1] - 1], [hip[0] + 3.4, hip[1] - 1], C.w1, 2);
    skull(g, hip[0] - 3, hip[1] + 0.6); skull(g, hip[0] + 2.6, hip[1] + 0.6);

    // Esclavina en picos con ribete verde.
    g.poly([[neck[0] - 4.8, neck[1] + 0.2], [neck[0] + 4, neck[1] + 0.2], [neck[0] + 5, neck[1] + 2.6], [neck[0] + 3, neck[1] + 1.2], [neck[0] - 1.2, neck[1] + 1.2], [neck[0] - 3, neck[1] + 4.2], [neck[0] - 6.2 - trail * 0.3, neck[1] + 3.2]], C.r3);
    g.line([neck[0] - 6 - trail * 0.3, neck[1] + 3.2], [neck[0] - 3, neck[1] + 4.2], C.g1);
    g.line([neck[0] + 3, neck[1] + 1.2], [neck[0] + 5, neck[1] + 2.6], C.g1);
    g.line([neck[0] - 4.6, neck[1] + 0.4], [neck[0] - 1, neck[1] + 0.2], C.r4);

    // Capucha: ancha, con la punta caída, borde verde y la cara en negro.
    const hx = head[0], hy = head[1];
    g.poly([[hx - 4.4, hy + 4], [hx - 4.8, hy - 0.5], [hx - 3.4, hy - 4], [hx - 1.6 - trail * 0.3, hy - 6.2], [hx + 1, hy - 5], [hx + 3.6, hy - 2], [hx + 4.4, hy + 2], [hx + 2.6, hy + 4.4]], C.r3);
    g.line([hx - 4.4, hy - 0.5], [hx - 3, hy - 4], C.r4); g.line([hx - 3, hy - 4], [hx - 1.4 - trail * 0.3, hy - 5.8], C.r4);
    g.line([hx - 4.2, hy + 1], [hx - 3.8, hy + 4], C.r2); g.line([hx - 2.6, hy - 2.5], [hx - 2.4, hy + 3], C.r2);
    g.poly([[hx - 1.2, hy - 1.6], [hx + 1, hy - 3], [hx + 3.2, hy - 1], [hx + 3.6, hy + 1.6], [hx + 2, hy + 3.8], [hx - 0.6, hy + 3.4]], C.face);
    g.line([hx + 1, hy - 3.4], [hx + 3.6, hy - 1], C.g1); g.line([hx - 1.4, hy - 1.6], [hx + 0.8, hy - 3.2], C.g1);
    const e = o.eyes ?? 1;
    for (const x of [0.4, 2.6]) { g.px(hx + x, hy + 0.4, e > 0.5 ? C.g3 : C.g1); if (e > 1) g.px(hx + x, hy - 0.6, C.g4); }
    g.px(hx + 1.5, hy + 2.4, C.b0);

    if (!o.back) scythe(g, armF.hand, o.ang, o);
    g.blob(armF.hand[0], armF.hand[1], 1.2, C.g1);

    // Brazo cercano: manga ancha que se abre en la muñeca.
    g.limb(armN.sh, armN.el, armN.hand, 3, 2, C.r3, C.r4);
    const wr = [lerp(armN.el[0], armN.hand[0], 0.75), lerp(armN.el[1], armN.hand[1], 0.75)];
    g.line(armN.el, wr, C.r2, 3);
    g.line([wr[0] - 1, wr[1] + 1.5], [wr[0] + 1, wr[1] + 1], C.g1);
    g.blob(armN.hand[0], armN.hand[1], 1.2, C.g2);
    if (o.fire) soulFire(g, armN.hand, t, o.fire);
    for (const [x, y, c] of o.motes || []) g.px(x, y, c);
    return b;
  }

  const rel = (S, arm, p) => [p[0] - S[arm].sh[0], p[1] - S[arm].sh[1]];
  const out = { idle: [], walk: [], attack: [] };

  // Reposo: guadaña apoyada en el suelo, llama de almas en la mano y motas que suben.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0.03, legN: { t: -0.22, k: 0.05 }, legF: { t: 0.26, k: 0.05 }, breath: br };
    const S0 = skeleton(base);
    const hf = [S0.hip[0] + 7.5, S0.neck[1] + 5], hn = [S0.hip[0] - 6, S0.neck[1] + 4 - br * 0.5];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    const motes = [];
    for (let k = 0; k < 3; k++) {
      const u = ((i / 8) + k / 3) % 1;
      motes.push([hn[0] + Math.sin(u * 7 + k * 2) * 2.2, hn[1] - 6 - u * 8, u < 0.5 ? C.g3 : C.g1]);
    }
    out.idle.push(draw(pose, { t: ph, ang: 0.06, up: 15, down: 13, glow: 0.4, fire: 1, eyes: i === 5 ? 0 : 1, motes }));
  }

  // Caminar: la guadaña al hombro, la capa y el faldón se arrastran.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.58, lean: 0.16 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF };
    const S0 = skeleton(base), sw = w.swing;
    const hf = [S0.neck[0] + 6 - sw * 0.6, S0.neck[1] + 6];
    const hn = [S0.armN.sh[0] - 2.5 + sw * 2.5, S0.armN.sh[1] + 6.5 - Math.abs(sw) * 0.6];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    out.walk.push(draw(pose, { t: w.phase * 2, ang: 0.22 + sw * 0.07, up: 14, down: 9, glow: 0.3, fire: 0.6, trail: 1.5 + Math.cos(w.phase * 2) * 0.5 }));
  }

  // Siega: carga la guadaña por detrás del hombro, barre por delante a ras de suelo y la recoge.
  [
    { a: -1.0, hx: 0, hy: 3, lean: -0.1, dx: -1, back: 1, glow: 0.4 },
    { a: -0.5, hx: 2, hy: 1.5, lean: -0.04, dx: -0.5, back: 1, glow: 0.8 },
    { a: 0.75, hx: 6.5, hy: 3, lean: 0.22, dx: 1.5, glow: 1 },
    { a: 1.5, hx: 7, hy: 6, lean: 0.32, dx: 2.5, glow: 1 },
    { a: 1.15, hx: 6.5, hy: 6, lean: 0.22, dx: 1.6, glow: 0.7 },
    { a: 0.4, hx: 6.5, hy: 5.5, lean: 0.1, dx: 0.6, glow: 0.4 },
  ].forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.5, k: 0.1 }, legF: { t: 0.52, k: 0.35 } };
    const S0 = skeleton(base), hf = [S0.neck[0] + s.hx, S0.neck[1] + s.hy];
    const hn = [hf[0] - Math.sin(s.a) * 5, hf[1] + Math.cos(s.a) * 5];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    out.attack.push(draw(pose, { t: i * 1.3, ang: s.a, up: 13, down: 9, glow: s.glow, back: s.back, eyes: 2, trail: i >= 2 && i < 5 ? 1.8 : 0.5 }));
  });
  return out;
}
