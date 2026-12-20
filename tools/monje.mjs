// Monje Sagrado pintado con Codixel a partir de su hoja de referencia: capucha oscura con ojos de luz,
// collar de cuentas grandes, pañuelo y faja color azafrán con colas que ondean, brazos desnudos con
// antebrazos vendados, puños envueltos en fuego sagrado, pantalón holgado y espinillas vendadas.
import { W, H, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  h0: '#140c16', h1: '#241828', h2: '#382640', h3: '#4e3858',
  sk0: '#7a4a30', sk1: '#a86c46', sk2: '#d0905e',
  g0: '#5a3a0c', g1: '#9a6a18', g2: '#d09a2a', g3: '#f0c850',
  bd0: '#3a2010', bd1: '#6a4020', bd2: '#9a6838',
  pa0: '#201824', pa1: '#33283a', pa2: '#4a3c52',
  wr0: '#8a7a62', wr1: '#c4b494', wr2: '#e8dcc0',
  f0: '#c87818', f1: '#ffb030', f2: '#ffe080', f3: '#fffbe0',
  eye: '#fff0a0',
};

export function monje(P, hex) {
  const { lerp } = util;

  // Fuego sagrado alrededor del puño: lenguas que suben y se mueven con t.
  function fistFire(g, p, t, size = 1, burst = 0) {
    if (burst) {
      g.blob(p[0] + 1, p[1], 2.6 + burst, C.f0);
      g.blob(p[0] + 1.5, p[1], 1.8 + burst * 0.6, C.f1);
      g.blob(p[0] + 2, p[1], 1 + burst * 0.4, C.f2);
      for (const [dx, dy] of [[4, -2], [5, 0], [4, 2], [2, -3], [2, 3]]) g.px(p[0] + dx * (1 + burst * 0.3), p[1] + dy * (1 + burst * 0.2), C.f2);
    }
    for (let k = 0; k < 3; k++) {
      const x = p[0] - 1 + k, w = Math.sin(t * 2.1 + k * 2.4);
      const h = (1.5 + (k === 1 ? 1.2 : 0.4) + w * 0.6) * size;
      g.line([x, p[1] - 0.5], [x + w * 0.5, p[1] - 0.5 - h], k === 1 ? C.f2 : C.f1);
    }
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), S = skeleton(pose);
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;

    // Colas de la faja: dos tiras que salen de la cintura hacia atrás y ondean.
    for (const [k, c, len] of [[0, C.g1, 8], [1, C.g0, 6]]) {
      let p = [hip[0] - 3, hip[1] - 0.5 + k];
      for (let s = 1; s <= len; s++) {
        const q = [p[0] - 0.6 - trail * 0.25, p[1] + 0.9 - trail * 0.1 + Math.sin(t + s * 0.9 + k * 2) * 0.6];
        g.line(p, q, c, s < 3 ? 2 : 1); p = q;
      }
    }
    // Colas del pañuelo, desde el cuello.
    {
      let p = [neck[0] - 2.5, neck[1] + 1];
      for (let s = 1; s <= 6; s++) {
        const q = [p[0] - 0.9 - trail * 0.25, p[1] + 0.5 - trail * 0.15 + Math.sin(t * 1.2 + s * 1.1) * 0.7];
        g.line(p, q, s < 3 ? C.g2 : C.g1, s < 2 ? 2 : 1); p = q;
      }
    }

    // Brazo lejano: piel, antebrazo vendado y puño encendido.
    g.line(armF.sh, armF.el, C.sk0, 2);
    g.line(armF.el, armF.hand, C.wr0, 2);
    g.blob(armF.hand[0], armF.hand[1], 1.3, C.sk0);
    if (o.fireF) fistFire(g, armF.hand, t + 1, 0.8, o.burstF || 0);

    // Piernas: pantalón holgado, espinillas vendadas y sandalias.
    for (const [L, base, lite, wrap] of [[legF, C.pa0, null, C.wr0], [legN, C.pa1, C.pa2, C.wr1]]) {
      g.line(L.hip, L.knee, base, 4);
      if (lite) g.line([L.hip[0] - 1, L.hip[1]], [L.knee[0] - 1, L.knee[1]], lite);
      g.line(L.knee, L.ankle, base, 3);
      const mid = [lerp(L.knee[0], L.ankle[0], 0.45), lerp(L.knee[1], L.ankle[1], 0.45)];
      g.line(mid, L.ankle, wrap, 2);
      g.px(mid[0], mid[1] + 1.2, C.wr0);
      const a = L.ankle, tilt = Math.max(0, -(L.t - L.k)) * 1.2;
      g.line([a[0] - 0.5, a[1] + 1], [a[0] + 2, a[1] + 1 + tilt * 0.5], lite ? C.sk1 : C.sk0, 2);
      g.line([a[0] - 0.5, a[1] + 2], [a[0] + 2, a[1] + 2 + tilt * 0.5], C.bd0);
    }

    // Torso: blusón oscuro sin mangas y faja diagonal.
    const up = (u) => [lerp(hip[0], neck[0], u), lerp(hip[1], neck[1], u)];
    const w0 = up(0), w1 = up(1);
    g.poly([[w1[0] - 3.5, w1[1]], [w1[0] + 3, w1[1] + 0.5], [w0[0] + 3, w0[1]], [w0[0] - 3.5, w0[1]]], C.h2);
    g.poly([[w1[0] + 0.5, w1[1] + 1], [w1[0] + 3, w1[1] + 1], [w0[0] + 3, w0[1] - 1], [w0[0] + 1, w0[1] - 1]], C.h1);
    g.line([w1[0] + 2, w1[1] + 1], [w0[0] - 2.5, w0[1] - 1], C.g2, 2); // faja cruzada
    g.line([w1[0] + 2.5, w1[1] + 0.5], [w0[0] - 2, w0[1] - 1.5], C.g3);
    // Faja de la cintura con nudo y paño delantero.
    g.line([w0[0] - 3.5, w0[1] - 0.5], [w0[0] + 3, w0[1] - 0.5], C.g2, 2);
    g.line([w0[0] - 3.5, w0[1] - 1], [w0[0] + 2, w0[1] - 1], C.g3);
    g.blob(w0[0] - 2.5, w0[1] - 0.5, 1.2, C.g1);
    cloth(g, [[hip[0] + 0.5, hip[1] + 0.5], [hip[0] + 2.5, hip[1] + 0.5]], 5, 0.4 + trail * 0.5, t + 1, C.g1, C.g0, { tatter: 1, amp: 0.5 });
    g.line([hip[0] + 1, hip[1] + 1], [hip[0] + 0.5 - trail * 0.3, hip[1] + 4], C.g2);

    // Cabeza bajo la capucha: cara en 3/4 con ojos de luz.
    const hx = head[0] + 0.3, hy = head[1];
    g.blob(hx, hy, 3.6, C.h2);
    g.poly([[hx - 3.8, hy], [hx - 2.5, hy - 3.6], [hx + 1, hy - 4], [hx + 3.4, hy - 2], [hx + 3.8, hy + 1], [hx + 2, hy + 4], [hx - 3.5, hy + 4]], C.h2);
    g.line([hx - 2.5, hy - 3.3], [hx + 1, hy - 3.7], C.h3);
    g.line([hx - 3.6, hy - 1], [hx - 3.6, hy + 3], C.h1);
    // Cara.
    g.poly([[hx - 0.5, hy - 1.5], [hx + 3, hy - 1.2], [hx + 3.4, hy + 1.5], [hx + 2, hy + 3.5], [hx, hy + 3.3]], C.sk1);
    g.line([hx - 0.5, hy - 1.5], [hx - 0.2, hy + 3.2], C.sk0);
    g.line([hx + 1, hy + 1.5], [hx + 3, hy + 1.5], C.sk2);
    g.line([hx - 0.5, hy - 1.6], [hx + 3, hy - 1.4], C.h1); // sombra del borde
    const eye = o.eyes ?? 1;
    g.px(hx + 0.8, hy - 0.3, eye > 0.5 ? C.eye : C.g2); g.px(hx + 2.6, hy - 0.3, eye > 0.5 ? C.eye : C.g2);
    g.px(hx + 3.6, hy + 0.8, C.sk1); // nariz
    g.px(hx + 2.2, hy + 2.6, C.sk0); // boca
    // Pañuelo al cuello y collar de cuentas grandes.
    g.poly([[neck[0] - 3, neck[1] - 0.5], [neck[0] + 3, neck[1] - 0.5], [neck[0] + 2.5, neck[1] + 1.5], [neck[0] - 2.5, neck[1] + 1.5]], C.g2);
    g.line([neck[0] - 2.5, neck[1] - 0.5], [neck[0] + 2, neck[1] - 0.5], C.g3);
    const beads = [[-3.5, 1.5], [-2, 3], [0, 3.8], [2, 3.4], [3.5, 2]];
    beads.forEach(([x, y], k) => {
      g.blob(neck[0] + x, neck[1] + y, 0.9, C.bd1);
      g.px(neck[0] + x - 0.3, neck[1] + y - 0.4, k === 2 ? C.bd2 : C.bd2);
      g.px(neck[0] + x + 0.4, neck[1] + y + 0.5, C.bd0);
    });

    // Brazo cercano: hombro y bíceps desnudos, antebrazo vendado y puño encendido.
    g.blob(armN.sh[0], armN.sh[1] + 0.5, 1.6, C.sk1);
    g.line(armN.sh, armN.el, C.sk1, 2);
    g.line([armN.sh[0] - 0.5, armN.sh[1]], [armN.el[0] - 0.5, armN.el[1]], C.sk2);
    g.line(armN.el, armN.hand, C.wr1, 2);
    g.px(lerp(armN.el[0], armN.hand[0], 0.5), lerp(armN.el[1], armN.hand[1], 0.5), C.wr2);
    g.blob(armN.hand[0], armN.hand[1], 1.4, C.sk1);
    g.px(armN.hand[0] - 0.5, armN.hand[1] - 0.6, C.sk2);
    if (o.fireN) fistFire(g, armN.hand, t, 1, o.burstN || 0);
    for (const [x, y, c] of o.motes || []) g.px(x, y, c);
    return b;
  }

  const rel = (S, arm, p) => [p[0] - S[arm].sh[0], p[1] - S[arm].sh[1]];
  const out = { idle: [], walk: [], attack: [] };

  // Reposo: guardia baja con las rodillas flexionadas, respira hondo, los puños arden y la faja ondea.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0.05, legN: { t: -0.42, k: -0.18 }, legF: { t: 0.42, k: 0.3 }, breath: br, dy: 0 };
    const S0 = skeleton(base);
    const hn = [S0.neck[0] + 1, S0.neck[1] + 6 - br * 0.5], hf = [S0.neck[0] + 5.5, S0.neck[1] + 3.5 - br * 0.5];
    const pose = { ...base, handN: rel(S0, 'armN', hn), handF: rel(S0, 'armF', hf), bendN: -1, bendF: -1 };
    const motes = [];
    for (let k = 0; k < 2; k++) {
      const u = ((i / 8) + k / 2) % 1, p = k ? hf : hn;
      motes.push([p[0] + Math.sin(u * 5 + k) * 1.2, p[1] - 4 - u * 6, u < 0.5 ? C.f2 : C.f0]);
    }
    out.idle.push(draw(pose, { t: ph * 1.5, fireN: 1, fireF: 1, eyes: i === 6 ? 0 : 1, motes }));
  }

  // Caminar: carrera ligera, brazos que bombean al revés que las piernas, faja y pañuelo al viento.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.7, lean: 0.18 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF };
    const S0 = skeleton(base);
    const sw = w.swing;
    const hn = [S0.armN.sh[0] + 1 + sw * 3.5, S0.armN.sh[1] + 5 - Math.max(0, sw) * 2];
    const hf = [S0.armF.sh[0] + 1 - sw * 3.5, S0.armF.sh[1] + 5 - Math.max(0, -sw) * 2];
    const pose = { ...base, handN: rel(S0, 'armN', hn), handF: rel(S0, 'armF', hf), bendN: 1, bendF: 1 };
    out.walk.push(draw(pose, { t: w.phase * 2, fireN: 0.6, fireF: 0.6, trail: 2.2 + Math.cos(w.phase * 2) * 0.6 }));
  }

  // Combo: recoge el puño, directo con estallido de luz, recoge, cruzado con el otro puño y vuelve a guardia.
  const seq = [
    { n: [-1, 6.5], f: [5, 3], lean: -0.02, dx: -0.5 },
    { n: [9, 2.5], f: [3, 5], lean: 0.22, dx: 1.5, bn: 1 },
    { n: [5, 4], f: [4, 4], lean: 0.12, dx: 1 },
    { n: [0, 6], f: [9.5, 2], lean: 0.24, dx: 2, bf: 1.3 },
    { n: [1, 5.5], f: [6, 3.5], lean: 0.14, dx: 1.2 },
    { n: [1, 6], f: [5.5, 3.5], lean: 0.06, dx: 0.4 },
  ];
  seq.forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.5, k: -0.1 }, legF: { t: 0.5, k: 0.35 } };
    const S0 = skeleton(base);
    const hn = [S0.neck[0] + s.n[0], S0.neck[1] + s.n[1]], hf = [S0.neck[0] + s.f[0], S0.neck[1] + s.f[1]];
    const pose = { ...base, handN: rel(S0, 'armN', hn), handF: rel(S0, 'armF', hf), bendN: -1, bendF: -1 };
    out.attack.push(draw(pose, { t: i * 1.7, fireN: 1, fireF: 1, burstN: s.bn || 0, burstF: s.bf || 0, trail: 0.8 + s.dx * 0.4 }));
  });
  return out;
}
