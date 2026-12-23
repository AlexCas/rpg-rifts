// Centinela pintado con Codixel a partir de su hoja de referencia: armadura completa de acero ennegrecido,
// yelmo con cuernos y visera de brillo rojo, hombreras con pinchos, faldón granate, capa desgarrada
// y un mandoble con el filo teñido de rojo.
import { W, H, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  a0: '#121018', a1: '#24222c', a2: '#3a3844', a3: '#5a5866', a4: '#8a889a', a5: '#c0bece',
  r0: '#4a0a12', r1: '#901820', r2: '#d83a2a', r3: '#ff8048', r4: '#ffd0a0',
  cp0: '#120a12', cp1: '#22141e', cp2: '#34202e',
  t0: '#24101a', t1: '#3a1826', t2: '#52243a',
  le: '#3a2418', le2: '#5a3a24', gold: '#a07a30',
};

export function centinela(P, hex) {
  const { lerp } = util;

  // Mandoble: g = mano, a = ángulo de la hoja (0 hacia arriba, + hacia delante). smear = estela del tajo.
  function sword(g, grip, a, glow = 0) {
    const d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]];
    const at = (u, v = 0) => [grip[0] + d[0] * u + n[0] * v, grip[1] + d[1] * u + n[1] * v];
    g.line(at(-3), at(1), C.le, 1); // empuñadura
    g.px(...at(-3.6), C.a3); // pomo
    g.line(at(1.5, -2.5), at(1.5, 2.5), C.a3, 1); // guarda
    g.px(...at(1.5, -2.5), C.a4); g.px(...at(1.5, 2.5), C.a2);
    g.px(...at(1.5), C.r2);
    // Hoja ancha: dos tonos y filo claro, roja hacia la punta.
    g.poly([at(2, -1.3), at(13, -1), at(15.5, 0), at(13, 1), at(2, 1.3)], C.a3);
    g.line(at(2.5, -0.8), at(13, -0.6), C.a5);
    g.line(at(2.5, 0.8), at(13, 0.6), C.a2);
    g.line(at(3, 0), at(11, 0), C.a1); // vaceo central
    g.line(at(10, -0.6), at(14.5, -0.2), glow ? C.r3 : C.r2);
    g.px(...at(15), C.r2);
    if (glow) { g.px(...at(8, -0.8), C.r2); g.px(...at(12, 1), C.r1); }
    return at;
  }

  // Estela del tajo: arco rojo entre dos ángulos, centrado en el hombro.
  function smear(b, c, r0, r1, a0, a1, k = 1) {
    const cols = [C.r0, C.r1, C.r2, C.r3, C.r4].map((h) => P.col(hex(h)));
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1], d = Math.hypot(dx, dy);
      if (d < r0 || d > r1) continue;
      const a = Math.atan2(dx, -dy); // 0 arriba, + delante
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
      if (a < lo || a > hi) continue;
      const u = (a - a0) / (a1 - a0); // 0 inicio, 1 punta
      const rad = (d - r0) / (r1 - r0);
      const v = (u * 0.85 + rad * 0.4) * k;
      if (v < 0.35) continue;
      b.px[y * b.w + x] = cols[P.ditherIndex(Math.min(0.999, (v - 0.35) / 0.8), cols.length, x, y, 0.4)];
    }
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), S = skeleton(pose);
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;
    if (o.smear) smear(b, ...o.smear);
    // Capa: cae de los hombros por detrás y se va hacia atrás al moverse.
    cloth(g, [[neck[0] - 4, neck[1] + 0.5], [neck[0] - 1, neck[1]], [neck[0] + 2.5, neck[1] + 0.5]], 16 - Math.min(3, trail), 1.5 + trail * 1.0, t, C.cp1, C.cp0, { tatter: 1.5, amp: 0.9 });
    if (o.swordBack) sword(g, o.grip, o.a, o.glow);

    // Brazo lejano.
    g.limb(armF.sh, armF.el, armF.hand, 3, 3, C.a1);
    g.blob(armF.hand[0], armF.hand[1], 1.3, C.a1);

    // Piernas acorazadas.
    for (const [L, base, lite, cap] of [[legF, C.a1, null, C.a2], [legN, C.a2, C.a3, C.a4]]) {
      g.limb(L.hip, L.knee, L.ankle, 3, 3, base, lite);
      g.blob(L.knee[0] + 0.4, L.knee[1], 1.4, cap);
      g.px(L.knee[0] + 1.2, L.knee[1] - 0.3, lite || C.a3);
      g.boot(L, base, lite, C.a0);
    }

    // Torso: peto ancho.
    const up = (u) => [lerp(hip[0], neck[0], u), lerp(hip[1], neck[1], u)];
    const w0 = up(0), w1 = up(1);
    g.poly([[w1[0] - 4.5, w1[1]], [w1[0] + 4, w1[1] + 0.5], [w0[0] + 3.5, w0[1]], [w0[0] - 4, w0[1]]], C.a2);
    g.poly([[w1[0] - 1, w1[1] + 1], [w1[0] + 3.5, w1[1] + 1.5], [w0[0] + 3, w0[1] - 1], [w0[0] + 0.5, w0[1] - 1]], C.a3);
    g.line([w1[0] - 0.5, w1[1] + 1.5], [w0[0] + 0.5, w0[1] - 1.5], C.a1); // quilla del peto
    g.line([w1[0] + 1, w1[1] + 2], [w1[0] + 3, w1[1] + 2], C.a4);
    g.line([w0[0] - 4, w0[1] - 2.5], [w0[0] + 3.5, w0[1] - 2.5], C.a1); // lamas
    g.line([w0[0] - 4, w0[1] - 0.5], [w0[0] + 3.5, w0[1] - 0.5], C.le, 2); // cinturón
    g.px(w0[0] + 1, w0[1] - 0.5, C.gold);
    // Faldón granate entre las piernas y escarcelas.
    cloth(g, [[hip[0] - 1.5, hip[1] + 0.5], [hip[0] + 1, hip[1] + 0.5], [hip[0] + 3, hip[1] + 0.5]], 6, 0.6 + trail * 0.4, t + 2, C.t1, C.t0, { tatter: 1, amp: 0.5 });
    g.line([hip[0] - 0.5, hip[1] + 1], [hip[0] - 0.5 - trail * 0.3, hip[1] + 5], C.t2);
    g.poly([[hip[0] - 4.5, hip[1]], [hip[0] - 1.5, hip[1]], [hip[0] - 2, hip[1] + 3.5], [hip[0] - 4.8, hip[1] + 3]], C.a2);
    g.line([hip[0] - 4.5, hip[1] + 0.5], [hip[0] - 1.5, hip[1] + 0.5], C.a3);

    // Yelmo con cuernos y visera roja.
    const hx = head[0] + 0.3, hy = head[1];
    // Cuernos: salen de los lados del yelmo, se abren y suben curvándose hacia dentro.
    for (const [s, c] of [[1, C.a3], [-1, C.a4]]) {
      const bx = hx + s * 3 + 0.2;
      g.line([bx, hy - 0.5], [bx + s * 1.5, hy - 2], c, 2);
      g.line([bx + s * 1.8, hy - 2.5], [bx + s * 1.6, hy - 4.5], c);
      g.px(bx + s * 1, hy - 5.3, C.a5);
    }
    g.blob(hx, hy, 3.4, C.a2);
    g.poly([[hx - 3.2, hy - 1], [hx + 3.6, hy - 1], [hx + 3.4, hy + 3.5], [hx - 2.6, hy + 3.5]], C.a2);
    g.line([hx - 2.5, hy - 2.6], [hx + 1, hy - 3], C.a4);
    g.line([hx - 3, hy - 1.5], [hx - 3, hy + 2.5], C.a3);
    g.line([hx + 0.5, hy - 3], [hx + 0.5, hy + 3.5], C.a1); // cresta central
    // Visera en V con brillo.
    const vg = o.visor ?? 0.5;
    g.line([hx - 1, hy + 0.2], [hx + 3.5, hy + 0.2], C.a0, 2);
    g.line([hx - 0.5, hy + 0.2], [hx + 1, hy + 1], vg > 0.6 ? C.r3 : C.r2);
    g.line([hx + 1, hy + 1], [hx + 3.4, hy + 0.2], vg > 0.6 ? C.r3 : C.r2);
    if (vg > 0.8) g.px(hx + 1, hy + 1, C.r4);
    g.px(hx + 2, hy + 2.5, C.a1); g.px(hx + 2.8, hy + 2.5, C.a1); // respiraderos
    // Gorjal.
    g.rect(hx - 2.5, hy + 3, hx + 2.5, hy + 4.5, C.a1);

    // Hombrera cercana con pinchos (encima de todo salvo el brazo).
    const sh = armN.sh;
    g.blob(sh[0] - 0.3, sh[1] + 0.5, 2.9, C.a3, 0.85);
    g.line([sh[0] - 2.5, sh[1] - 0.8], [sh[0] + 1.5, sh[1] - 1.6], C.a4);
    g.line([sh[0] - 2.8, sh[1] + 2.2], [sh[0] + 2, sh[1] + 2.4], C.a1);
    g.line([sh[0] - 1, sh[1] - 1.5], [sh[0] - 1.5, sh[1] - 4], C.a4);
    g.px(sh[0] - 1.6, sh[1] - 4.3, C.a5);
    g.line([sh[0] - 3, sh[1]], [sh[0] - 4.5, sh[1] - 1.5], C.a3);
    // Mandoble y brazo cercano.
    if (!o.swordBack) sword(g, o.grip, o.a, o.glow);
    g.limb([sh[0], sh[1] + 2], armN.el, armN.hand, 3, 3, C.a2, C.a3);
    g.blob(armN.el[0], armN.el[1], 1.2, C.a3);
    g.blob(armN.hand[0], armN.hand[1], 1.4, C.a2);
    g.px(armN.hand[0] - 0.5, armN.hand[1] - 0.8, C.a4);
    for (const [x, y, c] of o.embers || []) g.px(x, y, c);
    for (const [x, y, c] of o.dust || []) g.px(x, y, c);
    return b;
  }

  const rel = (S, arm, p) => [p[0] - S[arm].sh[0], p[1] - S[arm].sh[1]];
  const out = { idle: [], walk: [], attack: [], special: [] };

  // Reposo: mandoble con la punta en el suelo, las dos manos en el pomo; la capa ondea, la visera late
  // y suben ascuas.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0, legN: { t: -0.2, k: 0.05 }, legF: { t: 0.22, k: 0.05 }, breath: br };
    const S0 = skeleton(base);
    const grip = [S0.hip[0] + 6, S0.hip[1] - 5 - br * 0.5], a = Math.PI - 0.06;
    const pose = { ...base, handN: rel(S0, 'armN', [grip[0] - 0.5, grip[1] + 0.5]), handF: rel(S0, 'armF', [grip[0] + 0.5, grip[1] - 0.5]), bendN: -1, bendF: -1 };
    const embers = [];
    for (let k = 0; k < 3; k++) {
      const u = ((i / 8) + k / 3) % 1;
      embers.push([S0.hip[0] - 6 + k * 6 + Math.sin(u * 6 + k) * 1.5, H - 5 - u * 18, u < 0.4 ? C.r3 : u < 0.75 ? C.r2 : C.r1]);
    }
    out.idle.push(draw(pose, { t: ph, grip, a, visor: 0.5 + 0.5 * Math.sin(ph), embers, trail: 0 }));
  }

  // Caminar: paso pesado con el mandoble al hombro; la capa se arrastra detrás.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.5, lean: 0.1 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF };
    const S0 = skeleton(base);
    const sw = w.swing;
    const grip = [S0.hip[0] + 3.5 + sw * 1, S0.hip[1] - 1.5], a = 2.05 + sw * 0.1;
    const hf = [S0.armF.sh[0] - sw * 2.5, S0.armF.sh[1] + 6.5];
    const pose = { ...base, handN: rel(S0, 'armN', grip), handF: rel(S0, 'armF', hf), bendN: -1, bendF: -1 };
    out.walk.push(draw(pose, { t: w.phase * 2, grip, a, visor: 0.5, trail: 1.6 + Math.cos(w.phase * 2) * 0.5, swordBack: false }));
  }

  // Tajo: levanta el mandoble por detrás, lo descarga en arco con estela roja y termina abajo y delante.
  const seq = [
    { a: -1.2, g: [0, -6], lean: -0.1, dx: -1, visor: 0.7 },
    { a: -0.6, g: [1, -8], lean: -0.14, dx: -1.2, visor: 1, back: true },
    { a: 1.0, g: [5, -4], lean: 0.18, dx: 1.5, visor: 1, sm: [-0.7, 1.0, 1] },
    { a: 2.1, g: [6, 0], lean: 0.24, dx: 2, visor: 0.9, sm: [-0.2, 2.1, 1.15], dust: true },
    { a: 2.3, g: [5, 1], lean: 0.2, dx: 2, visor: 0.7, sm: [1.7, 2.3, 0.55] },
    { a: 1.6, g: [4, -1], lean: 0.08, dx: 1, visor: 0.5 },
  ];
  seq.forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.42, k: 0.12 }, legF: { t: 0.48, k: 0.3 } };
    const S0 = skeleton(base);
    const grip = [S0.neck[0] + s.g[0], S0.neck[1] + 3 + s.g[1]];
    const pose = { ...base, handN: rel(S0, 'armN', grip), handF: rel(S0, 'armF', [grip[0] + 1, grip[1] - 0.5]), bendN: -1, bendF: -1 };
    const o = { t: i * 1.3, grip, a: s.a, visor: s.visor, glow: s.sm ? 1 : 0, trail: i >= 2 ? 1.5 : 0.5, swordBack: !!s.back };
    if (s.sm) o.smear = [[grip[0], grip[1]], 10, 16, s.sm[0], s.sm[1], s.sm[2]];
    if (s.dust) o.dust = [[grip[0] + 9, H - 4, '#7a6a5a'], [grip[0] + 11, H - 5, '#5a4e44'], [grip[0] + 7, H - 5, '#5a4e44'], [grip[0] + 12, H - 3, '#7a6a5a']];
    out.attack.push(draw(pose, o));
  });

  // Golpe Sediento y Cosecha Roja: mandoble en alto con las dos manos, lo clava delante y la sangre sube por la hoja.
  const plunge = [
    { a: -0.5, g: [1, -6], lean: -0.08, dx: -1, visor: 0.8 },
    { a: -0.15, g: [2, -9], lean: -0.16, dx: -1.5, visor: 1, back: true },
    { a: 0.9, g: [6, -5], lean: 0.2, dx: 1.5, visor: 1, sm: [-0.5, 0.95, 1.1] },
    { a: 2.45, g: [6, 0], lean: 0.32, dx: 2.5, visor: 1, sm: [0, 2.45, 1.3], hit: 1 },
    { a: 2.5, g: [6, 0.5], lean: 0.3, dx: 2.5, visor: 1, sm: [1.6, 2.5, 0.8], hit: 2 },
    { a: 2.4, g: [5.5, 0], lean: 0.22, dx: 2, visor: 0.8, hit: 3 },
    { a: 1.8, g: [4, -1], lean: 0.08, dx: 1, visor: 0.6 },
  ];
  plunge.forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.46, k: 0.14 }, legF: { t: 0.56, k: 0.4 } };
    const S0 = skeleton(base);
    const grip = [S0.neck[0] + s.g[0], S0.neck[1] + 3 + s.g[1]];
    const pose = { ...base, handN: rel(S0, 'armN', grip), handF: rel(S0, 'armF', [grip[0] + 1, grip[1] - 0.5]), bendN: -1, bendF: -1 };
    const o = { t: i * 1.3, grip, a: s.a, visor: s.visor, glow: i >= 2 && i < 6 ? 1 : 0, trail: i >= 2 ? 2 : 0.5, swordBack: !!s.back };
    if (s.sm) o.smear = [[grip[0], grip[1]], 9, 17, s.sm[0], s.sm[1], s.sm[2]];
    // Salpicadura que salta del golpe y vuelve hacia la armadura.
    if (s.hit) {
      const cx = Math.min(W - 6, grip[0] + 10), cy = H - 5;
      o.dust = Array.from({ length: 9 }, (_, k) => {
        const b = -Math.PI * (k + 0.5) / 9, r = [3, 6, 7.5][s.hit - 1] + (k % 3), pull = s.hit === 3 ? 4 : 0;
        return [cx + Math.cos(b) * r - pull, cy + Math.sin(b) * r * 0.9 - pull * 0.6, [C.r2, C.r1, C.r3][k % 3]];
      });
    }
    out.special.push(draw(pose, o));
  });
  return out;
}
