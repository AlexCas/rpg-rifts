// Arcanista pintado con Codixel a partir de su hoja de referencia: capucha puntiaguda con la cara en
// sombra y ojos cian, esclavina con ribete de runas y una gema, túnica violeta hasta los tobillos con el
// bajo desgarrado, cinturón de cuero, mano envuelta en fuego arcano y báculo con cristal.
import { W, H, skeleton, walkPose, painter, util } from './clases.mjs';

const C = {
  r0: '#160e24', r1: '#2a1c44', r2: '#3e2a64', r3: '#58408a', r4: '#7a5eb0',
  c0: '#1e6a7a', c1: '#3ec8d4', c2: '#a8fcff', c3: '#ffffff',
  v1: '#a05ae0', v2: '#e0b0ff',
  face: '#07040c', belt: '#4a2e1e', buckle: '#8a8aa0', boot: '#3a2418', boot2: '#5a3a24',
  s0: '#1e1828', s1: '#3a3048', s2: '#5e5274', s3: '#8a80a0',
};

export function arcanista(P, hex) {
  const { lerp } = util;

  // Báculo: base y punta; el cristal va arriba, con garras de metal y brillo según glow.
  function staff(g, b, foot, top, glow = 0, spark = 0) {
    g.line(foot, top, C.s1, 1);
    const d = [top[0] - foot[0], top[1] - foot[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], n = [-u[1], u[0]];
    g.line([foot[0] - n[0] * 0.6, foot[1] - n[1] * 0.6], [top[0] - n[0] * 0.6, top[1] - n[1] * 0.6], C.s2);
    const at = (a, b = 0) => [top[0] + u[0] * a + n[0] * b, top[1] + u[1] * a + n[1] * b];
    // Garras que abrazan el cristal.
    g.line(at(0), at(-2, -2), C.s2); g.line(at(0), at(-2, 2), C.s2);
    g.line(at(-2, -2), at(-4, -1.5), C.s3); g.line(at(-2, 2), at(-4, 1.5), C.s1);
    // Cristal.
    const cc = at(-3);
    if (glow > 0.5) b.blob(cc[0], cc[1], 1.8 + glow, P.col(hex(C.c0)), 0.5);
    g.poly([at(-1.2), at(-3, -1.3), at(-5.2), at(-3, 1.3)], C.c1);
    g.line(at(-1.6), at(-4.4), C.c2);
    g.px(...at(-2.6, -0.4), glow > 0.5 ? C.c3 : C.c2);
    for (const [a, b, c] of spark ? [[-7, -2, C.c2], [-5, 3, C.c1], [-8, 1, C.c3], [-2, -4, C.c1]] : []) g.px(...at(a * (0.8 + spark * 0.4), b * (0.8 + spark * 0.4)), c);
  }

  // Fuego arcano en la mano: lengüetas que suben y cambian con el cuadro.
  function handFire(g, p, t, size = 1) {
    g.blob(p[0], p[1] - 0.5, 1.6 * size + 0.4, C.c0);
    const tips = [[-1, -2.5], [0.5, -3.5], [1.5, -2]];
    tips.forEach(([x, y], k) => {
      const w = Math.sin(t * 2.3 + k * 2) * 0.7;
      g.line([p[0] + x * 0.5, p[1] - 0.5], [p[0] + x + w, p[1] + y * size], k === 1 ? C.c2 : C.c1);
    });
    g.px(p[0], p[1] - 0.5, C.c2);
    g.blob(p[0], p[1], 1, C.c1);
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), S = skeleton(pose);
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;

    // Báculo detrás si va en la mano lejana y no se proyecta al frente.
    if (o.staffBack) staff(g, b, o.staff[0], o.staff[1], o.glow, o.spark);

    // Brazo lejano: manga ancha.
    g.limb(armF.sh, armF.el, armF.hand, 3, 3, C.r1);
    g.blob(armF.hand[0], armF.hand[1], 1.1, C.c0);

    // Botas que asoman bajo la túnica.
    for (const [L, c] of [[legF, C.boot], [legN, C.boot2]]) {
      const a = L.ankle;
      g.line([a[0] - 1, a[1] + 1], [a[0] + 2, a[1] + 1 + Math.max(0, -(L.t - L.k)) * 0.8], c, 2);
    }

    // Túnica: de los hombros a un bajo que sigue a los pies, con jirones y arrastre.
    const fx = [legN.ankle[0], legF.ankle[0]], fy = Math.min(legN.ankle[1], legF.ankle[1]);
    const back = Math.min(...fx) - 2 - trail * 0.5, front = Math.max(...fx) + 2.5;
    const hemY = Math.max(fy, GROUND() - 2);
    const wv = (k) => Math.sin(t + k * 1.7) * 0.6;
    const hem = [];
    for (let k = 0; k <= 6; k++) {
      const u = k / 6, x = lerp(front, back, u), jag = k % 2 ? -1.2 : 0;
      hem.push([x + wv(k) * 0.5, hemY + 0.5 + wv(k) + jag]);
    }
    const sh = [neck[0] - 3.5, neck[1] + 1], sf = [neck[0] + 3, neck[1] + 1];
    const robe = [sh, sf, [hip[0] + 3.2, hip[1]], [front, hemY - 3], ...hem, [back + 0.5, hemY - 4], [hip[0] - 3.8, hip[1]]];
    g.poly(robe, C.r2);
    // Lado en sombra (lejano) y pliegues.
    g.poly([sf, [hip[0] + 3.2, hip[1]], [front, hemY - 3], [front - 1, hemY + 0.5], [hip[0] + 1.8, hip[1] + 1], [neck[0] + 1.5, neck[1] + 2]], C.r1);
    g.line([hip[0] - 2, hip[1] + 1], [lerp(back, front, 0.3), hemY - 0.5], C.r1);
    g.line([hip[0] - 3, hip[1]], [back + 1, hemY - 3], C.r3);
    // Franja central con runas cian.
    const s0 = [hip[0] + 0.6, hip[1] + 1], s1 = [lerp(back, front, 0.62), hemY];
    g.line(s0, s1, C.r3, 2);
    for (let u = 0.2; u < 1; u += 0.3) g.px(lerp(s0[0], s1[0], u), lerp(s0[1], s1[1], u), C.c1);
    g.line([lerp(back, front, 0.1), hemY + 0.5], [front - 0.5, hemY + 0.5], C.c0); // ribete del bajo
    // Cinturón y bolsa.
    g.line([hip[0] - 3.8, hip[1] - 0.5], [hip[0] + 3.2, hip[1] - 0.5], C.belt, 2);
    g.px(hip[0] + 0.5, hip[1] - 0.5, C.buckle);
    g.rect(hip[0] - 3.5, hip[1] + 0.5, hip[0] - 1.5, hip[1] + 2.5, C.belt);

    // Esclavina sobre los hombros, con ribete cian y gema.
    const mz = [[neck[0] - 4.5, neck[1] + 0.5], [neck[0] + 4, neck[1] + 0.5], [neck[0] + 4, neck[1] + 3], [neck[0] + 1, neck[1] + 5], [neck[0] - 2, neck[1] + 4.5], [neck[0] - 4.8 - trail * 0.3, neck[1] + 3.5]];
    g.poly(mz, C.r3);
    g.line([neck[0] - 4.8 - trail * 0.3, neck[1] + 3.5], [neck[0] - 2, neck[1] + 4.5], C.c0);
    g.line([neck[0] - 2, neck[1] + 4.5], [neck[0] + 1, neck[1] + 5], C.c1);
    g.line([neck[0] + 1, neck[1] + 5], [neck[0] + 4, neck[1] + 3], C.c0);
    g.line([neck[0] - 4, neck[1] + 0.5], [neck[0] + 1, neck[1] + 0.5], C.r4);
    g.px(neck[0] + 0.5, neck[1] + 2.5, C.c1); g.px(neck[0] + 0.5, neck[1] + 2, o.glow > 0.3 ? C.c3 : C.c2);

    // Capucha puntiaguda con la punta caída hacia atrás; cara en sombra y ojos cian.
    const hx = head[0], hy = head[1];
    g.poly([[hx - 4, hy + 3.5], [hx - 4.2, hy - 1], [hx - 2.5 - trail * 0.3, hy - 5.5], [hx - 3.8 - trail * 0.6, hy - 6.5], [hx + 0.5, hy - 4.5], [hx + 3.2, hy - 1.5], [hx + 4, hy + 2.5], [hx + 2, hy + 4]], C.r3);
    g.line([hx - 3.8, hy - 1], [hx - 2.2 - trail * 0.3, hy - 5.2], C.r4);
    g.line([hx - 3.6 - trail * 0.6, hy - 6.3], [hx - 0.5, hy - 4.8], C.r4);
    g.line([hx - 3.8, hy + 0], [hx - 3.8, hy + 3], C.r2);
    // Abertura de la cara.
    g.poly([[hx - 1, hy - 2], [hx + 2.5, hy - 1.5], [hx + 3.5, hy + 1], [hx + 2.5, hy + 3.3], [hx - 0.5, hy + 3]], C.face);
    g.line([hx - 1.2, hy - 2], [hx - 1, hy + 3], C.r1);
    const eye = o.blink ? C.c0 : C.c1;
    g.px(hx + 0.5, hy + 0.5, eye); g.px(hx + 2.5, hy + 0.5, eye);
    if (!o.blink) { g.px(hx + 0.5, hy, C.c2); g.px(hx + 2.5, hy, C.c2); }

    // Brazo cercano y mano con fuego arcano (o empuñando el báculo).
    g.limb(armN.sh, armN.el, armN.hand, 3, 2, C.r3, C.r4);
    g.line([armN.el[0], armN.el[1]], [lerp(armN.el[0], armN.hand[0], 0.6), lerp(armN.el[1], armN.hand[1], 0.6)], C.r2, 3);
    g.px(lerp(armN.el[0], armN.hand[0], 0.65), lerp(armN.el[1], armN.hand[1], 0.65), C.c0);
    if (!o.staffBack) staff(g, b, o.staff[0], o.staff[1], o.glow, o.spark);
    if (o.fire) handFire(g, armN.hand, t, o.fire);
    else g.blob(armN.hand[0], armN.hand[1], 1.1, C.c0);
    for (const [x, y, c] of o.motes || []) g.px(x, y, c);
    return b;
  }
  const GROUND = () => H - 4;

  const rel = (S, arm, p) => [p[0] - S[arm].sh[0], p[1] - S[arm].sh[1]];
  const out = { idle: [], walk: [], attack: [] };

  // Reposo: báculo apoyado delante, mano con fuego arcano, motas que suben, parpadeo.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0.02, legN: { t: -0.15, k: 0.05 }, legF: { t: 0.2, k: 0.05 }, breath: br };
    const S0 = skeleton(base);
    const sFoot = [S0.hip[0] + 7, H - 3], sTop = [S0.hip[0] + 6, S0.neck[1] - 8];
    const hf = [lerp(sFoot[0], sTop[0], 0.62), lerp(sFoot[1], sTop[1], 0.62)];
    const hn = [S0.hip[0] - 4, S0.hip[1] - 1 - br * 0.5];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    const motes = [];
    for (let k = 0; k < 3; k++) {
      const u = ((i / 8) + k / 3) % 1;
      motes.push([hn[0] + Math.sin(u * 7 + k * 2) * 1.5, hn[1] - 4 - u * 8, u < 0.5 ? C.c2 : C.c0]);
    }
    out.idle.push(draw(pose, { t: ph, staff: [sFoot, sTop], glow: 0.3 + 0.3 * Math.sin(ph), fire: 1, blink: i === 5, motes, staffBack: false }));
  }

  // Caminar: el báculo acompaña el paso como bastón, la túnica se arrastra y la capucha ondea.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.55, lean: 0.12 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF };
    const S0 = skeleton(base);
    const sw = w.swing; // lado del brazo cercano: va adelante con sw>0
    const hf = [S0.neck[0] + 6.5 - sw * 1, S0.neck[1] + 5.5];
    const sFoot = [hf[0] + 1.5 - sw * 2.5, H - 4], sTop = [hf[0] + 0.5 + sw * 1, hf[1] - 10];
    const hn = [S0.armN.sh[0] + sw * 3, S0.armN.sh[1] + 6.5 - Math.abs(sw) * 0.5];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    out.walk.push(draw(pose, { t: w.phase * 2, staff: [sFoot, sTop], glow: 0.3, fire: 0.7, trail: 1.4 + Math.cos(w.phase * 2) * 0.5 }));
  }

  // Saeta: recoge el báculo atrás cargando, lo proyecta al frente con un destello y vuelve.
  const seq = [
    { a: -1.9, hx: -1, hy: 5, glow: 0.8, lean: -0.08, dx: -0.5 },
    { a: -1.5, hx: -2, hy: 4, glow: 1.3, lean: -0.12, dx: -1 },
    { a: 1.25, hx: 6, hy: 3, glow: 1.5, lean: 0.2, dx: 1, spark: 1 },
    { a: 1.35, hx: 7, hy: 3.5, glow: 1, lean: 0.22, dx: 1.2, spark: 1.6 },
    { a: 0.8, hx: 5, hy: 4, glow: 0.6, lean: 0.12, dx: 0.6 },
    { a: 0.25, hx: 5, hy: 5, glow: 0.4, lean: 0.04, dx: 0.2 },
  ];
  seq.forEach((s, i) => {
    const base = { lean: s.lean, dx: s.dx, legN: { t: -0.35, k: 0.15 }, legF: { t: 0.4, k: 0.25 } };
    const S0 = skeleton(base);
    // El báculo gira alrededor de las manos: a = ángulo respecto a la vertical (+ hacia delante).
    const hf = [S0.neck[0] + s.hx, S0.neck[1] + s.hy];
    const dir = [Math.sin(s.a), -Math.cos(s.a)];
    const sTop = [hf[0] + dir[0] * 7, hf[1] + dir[1] * 7], sFoot = [hf[0] - dir[0] * 8, hf[1] - dir[1] * 8];
    const hn = i < 2 ? [S0.hip[0] + 3, S0.hip[1] - 3] : [hf[0] - dir[0] * 3.5, hf[1] - dir[1] * 3.5];
    const pose = { ...base, handF: rel(S0, 'armF', hf), handN: rel(S0, 'armN', hn), bendN: -1, bendF: 1 };
    out.attack.push(draw(pose, { t: i, staff: [sFoot, sTop], glow: s.glow, spark: s.spark || 0, fire: i < 2 ? 0.8 : 0, trail: i >= 2 ? 1 : 0, staffBack: i < 2 }));
  });
  return out;
}
