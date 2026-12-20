// Nyxara, la Súcubo del Velo, pintada en código con Codixel a partir de su hoja de referencia:
// cabello largo oscuro, cuernos curvos, piel rosada, traje y botas altas de color ciruela, alas grandes y cola.
// Devuelve las animaciones: idle (reposo), fly (vuelo), claw (garras), cast (rayos) y charge (embestida, de perfil).

const C = {
  s0: '#5a2a3a', s1: '#8a4a5a', s2: '#c07a88', s3: '#e8a8b0', s4: '#fcd0d0',
  b0: '#14060f', b1: '#2a0c22', b2: '#46163c', b3: '#6a2258', b4: '#94307a',
  w0: '#1a0618', w1: '#36102e', w2: '#561a48', w3: '#7a2a66', wb: '#9a3a7a',
  hr0: '#0c0610', hr1: '#1e0e24', hr2: '#341840', hr3: '#4e2a5e',
  h0: '#5a3a44', h1: '#9a7480', h2: '#d0b0b8', h3: '#f0dce0',
  g0: '#c01a5a', g1: '#ff3a7a', g2: '#ffb0d0', e0: '#ff40a0',
};

export function nyxara(P, hex) {
  const col = (k) => hex(C[k]);

  function wing(b, cx, s, lift, fold = 0) {
    const J = [cx + s * 5, 19];
    const E = [cx + s * (15 - fold * 3), 7 + lift * 0.8 + fold * 3];
    const T = [cx + s * (28 - fold * 7), 2 + lift * 1.3 + fold * 7];
    const F = [[cx + s * (28 - fold * 6), 24 + lift * 0.9], [cx + s * (23 - fold * 4), 32 + lift * 0.55], [cx + s * (14 - fold * 2), 34 + lift * 0.25]];
    const pull = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k];
    const mid = (a, c) => pull([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], E, 0.25);
    b.poly([J, E, T, F[0], mid(F[0], F[1]), F[1], mid(F[1], F[2]), F[2], [cx + s * 7, 27]], col('w0'));
    b.poly([E, T, pull(F[0], E, 0.35), pull(F[1], E, 0.45)], col('w1'));
    b.poly([E, pull(T, E, 0.5), pull(F[0], E, 0.6)], col('w2'));
    for (const f of F) b.line(E[0], E[1], f[0], f[1], col('w3'), 1);
    b.line(J[0], J[1], E[0], E[1], col('w2'), 2);
    b.line(E[0], E[1], T[0], T[1], col('wb'), 1);
    b.pset(T[0] + s, T[1] - 1, col('h2')); b.pset(E[0] + s, E[1] - 1, col('h1'));
  }

  function horn(b, cx, s, hy) {
    const pts = [[cx + s * 2.5, hy + 2], [cx + s * 4.5, hy], [cx + s * 6, hy - 3], [cx + s * 5.5, hy - 6], [cx + s * 4, hy - 7]];
    for (let i = 1; i < pts.length; i++) b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col(i < 2 ? 'h0' : i < 3 ? 'h1' : 'h2'), i < 3 ? 2 : 1);
    b.pset(pts[4][0], pts[4][1], col('h3'));
  }

  // Cabello: masa oscura detrás de la cabeza que cae hasta la cintura.
  function hairBack(b, cx, hy, sway, stream = 0) {
    b.blob(cx, hy + 4, 5.4, col('hr1'));
    b.poly([[cx - 6, hy + 4], [cx + 6, hy + 4], [cx + 8 + sway - stream, hy + 22], [cx + 4 + sway - stream, hy + 25], [cx - 4 + sway - stream, hy + 25], [cx - 8 + sway - stream, hy + 22]], col('hr1'));
    b.line(cx - 5, hy + 6, cx - 6 + sway, hy + 22, col('hr2'), 1);
    b.line(cx + 5, hy + 6, cx + 6 + sway, hy + 22, col('hr2'), 1);
  }

  function head(b, cx, hy, glow) {
    for (const s of [-1, 1]) horn(b, cx, s, hy);
    b.blob(cx, hy + 5, 4, col('s2'), 1, 0, 1.15);
    b.blob(cx - 1, hy + 4, 1.6, col('s3'));
    // Flequillo y mechones a los lados de la cara.
    b.poly([[cx - 4.5, hy + 1], [cx + 4.5, hy + 1], [cx + 4, hy + 4], [cx + 1, hy + 3], [cx - 1, hy + 4], [cx - 4, hy + 3]], col('hr2'));
    b.line(cx - 4, hy + 3, cx - 4, hy + 9, col('hr1'), 1); b.line(cx + 4, hy + 3, cx + 4, hy + 9, col('hr1'), 1);
    b.pset(cx - 2, hy + 3, col('hr3'));
    // Ojos y labios.
    b.pset(cx - 1.5, hy + 5, col(glow ? 'g2' : 'e0')); b.pset(cx + 1.5, hy + 5, col(glow ? 'g2' : 'e0'));
    b.pset(cx, hy + 7.5, col('g0'));
  }

  function body(b, cx, breath) {
    // Cuello y hombros de piel.
    b.rect(cx - 1, 15, cx + 2, 18, col('s2'));
    b.poly([[cx - 5, 18], [cx + 5, 18], [cx + 4, 21], [cx - 4, 21]], col('s2'));
    // Traje: corsé en V, cintura estrecha y caderas.
    b.poly([[cx - 4.5, 20 - breath], [cx - 1, 22], [cx, 24], [cx + 1, 22], [cx + 4.5, 20 - breath], [cx + 4, 25], [cx + 3, 29], [cx + 5, 34], [cx - 5, 34], [cx - 3, 29], [cx - 4, 25]], col('b2'));
    b.blob(cx - 2, 22 - breath, 1.6, col('b3')); b.blob(cx + 2, 22 - breath, 1.6, col('b3'));
    b.pset(cx - 2.5, 21 - breath, col('b4'));
    b.rect(cx - 3, 29, cx + 4, 30, col('g0')); // cinturón
    b.pset(cx, 29, col('g2'));
    b.line(cx, 24, cx, 28, col('b1'), 1);
    // Piel en las caderas (corte alto del traje).
    b.pset(cx - 4, 32, col('s1')); b.pset(cx + 4, 32, col('s1'));
  }

  function legs(b, cx, tuck, stance = 0, step = [0, 0]) {
    for (const s of [-1, 1]) {
      const up = step[s < 0 ? 0 : 1];
      const hip = [cx + s * 3, 33], knee = [cx + s * (3.5 + (s > 0 ? stance : 0) - up * 0.5), 42 - tuck * 3 - up * 2.5], foot = [cx + s * (3 + (s > 0 ? stance * 1.5 : 0) - up * 0.5) + tuck * s, 53 - tuck * 6 - up * 4];
      b.line(hip[0], hip[1], knee[0], knee[1], col('s2'), 3);
      b.line(hip[0], hip[1] + 1, knee[0] - s, knee[1], col('s1'), 1);
      // Bota alta hasta el muslo.
      const top = [hip[0] + (knee[0] - hip[0]) * 0.55, hip[1] + (knee[1] - hip[1]) * 0.55];
      b.line(top[0], top[1], knee[0], knee[1], col('b2'), 3);
      b.line(knee[0], knee[1], foot[0], foot[1], col('b2'), 2);
      b.line(knee[0] - s * 0.5, knee[1], foot[0] - s * 0.5, foot[1] - 2, col('b3'), 1);
      b.rect(top[0] - 1.5, top[1], top[0] + 2, top[1] + 1, col('b4'));
      b.pset(foot[0], foot[1] + 1, col('b1')); b.pset(foot[0] + s, foot[1] + 1, col('b1')); b.pset(foot[0] - s, foot[1] + 2, col('b0')); // tacón
    }
  }

  function tail(b, cx, sw) {
    const pts = [[cx + 1, 33], [cx + 6, 40], [cx + 9, 47 + sw], [cx + 13, 50 + sw], [cx + 16, 47 + sw]];
    for (let i = 1; i < pts.length; i++) b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col('w2'), i < 2 ? 2 : 1);
    const t = pts[pts.length - 1];
    b.poly([[t[0] - 2, t[1] + 1], [t[0] + 1, t[1] - 3], [t[0] + 3, t[1] + 1], [t[0] + 0.5, t[1] + 2]], col('w3'));
  }

  // Brazo: hombro -> codo (piel) -> mano (guante). pose: 'rest', 'up', 'claw'.
  function arm(b, cx, s, pose, glow, swing = 0) {
    const S = [cx + s * 5, 19];
    const El = pose === 'up' ? [cx + s * 9, 13] : pose === 'claw' ? [cx + s * 10, 22] : [cx + s * 7, 26];
    const H = pose === 'up' ? [cx + s * 10, 7] : pose === 'claw' ? [cx + s * 16, 21] : [cx + s * (8 - Math.abs(swing) * 0.5), 32 - swing * 2];
    b.line(S[0], S[1], El[0], El[1], col('s2'), 2);
    b.line(El[0], El[1], H[0], H[1], col('b2'), 2);
    b.pset(El[0], El[1], col('b4'));
    b.blob(H[0], H[1], 1.3, col('b1'));
    if (glow || pose === 'claw') {
      b.blob(H[0] + s, H[1], 2, col('g1'));
      b.pset(H[0] + s * 2, H[1] - 1, col('g2')); b.pset(H[0] + s * 2, H[1] + 1, col('g2')); b.pset(H[0] + s * 3, H[1], col('g2'));
    }
  }

  function front({ lift = 0, fold = 0, breath = 0, pose = ['rest', 'rest'], glow = false, tuck = 0, sw = 0, sway = 0, stance = 0, hy = 6, step, armSwing = 0 } = {}) {
    const W = 60, H = 60, cx = 30, b = new P.Buf(W, H);
    b.oy = -4;
    wing(b, cx, -1, lift, fold); wing(b, cx, 1, lift, fold);
    hairBack(b, cx, hy, sway);
    tail(b, cx, sw);
    legs(b, cx, tuck, stance, step);
    body(b, cx, breath);
    arm(b, cx, -1, pose[0], glow, armSwing); arm(b, cx, 1, pose[1], glow, -armSwing);
    head(b, cx, hy + breath * 0.5, glow);
    return b;
  }

  // Perfil de la embestida: mira a la derecha, inclinada, el pelo y las alas hacia atrás.
  function side({ wingUp = 0, reach = 0, legBack = 0 } = {}) {
    const W = 66, H = 50, b = new P.Buf(W, H), oy = 6;
    // Ala lejana.
    b.poly([[34, 16 + oy], [24, Math.max(0, -2 + oy + wingUp * 2)], [8, Math.max(0, 0 + oy + wingUp * 3)], [16, 12 + oy], [24, 18 + oy]], col('w0'));
    // Pelo al viento.
    b.poly([[42, 6 + oy], [46, 4 + oy], [40, 14 + oy], [26, 18 + oy + wingUp], [18, 16 + oy + wingUp], [30, 10 + oy]], col('hr1'));
    b.line(42, 8 + oy, 22, 16 + oy + wingUp, col('hr2'), 1);
    // Cola.
    b.line(30, 26 + oy, 18, 30 + oy, col('w2'), 2); b.line(18, 30 + oy, 8, 28 + oy, col('w2'), 1);
    b.poly([[5, 28 + oy], [8, 25 + oy], [10, 28 + oy], [7, 30 + oy]], col('w3'));
    // Piernas: una empuja atrás, otra delante.
    b.line(32, 26 + oy, 24 - legBack, 32 + oy, col('s2'), 3); b.line(27 - legBack * 0.6, 30 + oy, 24 - legBack, 32 + oy, col('b2'), 3);
    b.line(24 - legBack, 32 + oy, 18 - legBack, 38 + oy, col('b2'), 2);
    b.line(34, 27 + oy, 40, 33 + oy, col('s2'), 3); b.line(38, 31 + oy, 40, 33 + oy, col('b2'), 3);
    b.line(40, 33 + oy, 38, 41 + oy, col('b2'), 2);
    // Torso inclinado con el traje.
    b.poly([[30, 26 + oy], [36, 14 + oy], [42, 13 + oy], [44, 18 + oy], [38, 27 + oy]], col('b2'));
    b.blob(41, 18 + oy, 1.8, col('b3'));
    b.rect(32, 23 + oy, 39, 24 + oy, col('g0'));
    b.line(38, 14 + oy, 42, 13 + oy, col('s2'), 2);
    // Brazo adelantado con garras encendidas.
    b.line(40, 15 + oy, 48 + reach, 18 + oy, col('s2'), 2);
    b.line(48 + reach, 18 + oy, 55 + reach, 18 + oy, col('b2'), 2);
    b.blob(57 + reach, 18 + oy, 2, col('g1'));
    for (const k of [-1, 0, 1]) b.pset(59 + reach, 18 + oy + k * 1.5, col('g2'));
    // Cabeza de perfil.
    b.blob(46, 9 + oy, 3.4, col('s2'));
    b.blob(45, 7 + oy, 3, col('hr2'));
    b.pset(48, 9 + oy, col('e0')); b.pset(49, 11 + oy, col('g0'));
    const hp = [[46, 5 + oy], [44, 2 + oy], [42, 1 + oy], [40, 2 + oy]];
    for (let i = 1; i < hp.length; i++) b.line(hp[i - 1][0], hp[i - 1][1], hp[i][0], hp[i][1], col(i < 2 ? 'h1' : 'h2'), i < 2 ? 2 : 1);
    // Ala cercana barrida hacia atrás.
    const J = [37, 15 + oy], E = [28, Math.max(0, 1 + oy + wingUp * 2)], T = [10, Math.max(0, -2 + oy + wingUp * 3)];
    const F = [[4, 8 + oy + wingUp * 2], [12, 14 + oy + wingUp], [22, 17 + oy]];
    b.poly([J, E, T, F[0], [10, 11 + oy + wingUp], F[1], [18, 15 + oy], F[2], [32, 20 + oy]], col('w1'));
    b.poly([E, [T[0] + 6, T[1] + 1], [16, 10 + oy + wingUp]], col('w2'));
    for (const f of F) b.line(E[0], E[1], f[0], f[1], col('w3'), 1);
    b.line(J[0], J[1], E[0], E[1], col('w2'), 2); b.line(E[0], E[1], T[0], T[1], col('wb'), 1);
    return b;
  }

  const ramps = [['s0', 's1', 's2', 's3', 's4'], ['b0', 'b1', 'b2', 'b3', 'b4'], ['w0', 'w1', 'w2', 'w3', 'wb'], ['hr0', 'hr1', 'hr2', 'hr3'], ['h0', 'h1', 'h2', 'h3']].map((r) => r.map((k) => P.col(col(k))));
  const shade = shader(P, ramps);

  const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn(Math.sin((i / n) * Math.PI * 2), Math.cos((i / n) * Math.PI * 2), i));
  const idle = cyc(8, (s, c) => front({ lift: -1.2 - 1.4 * s, breath: 0.3 + 0.3 * s, sw: 0.8 * c, sway: 0.8 * c }));
  // Caminar: pasos alternos, caderas y cabello que se mecen, alas que acompañan cada paso.
  const walk = cyc(8, (s, c) => front({ step: [Math.max(0, s), Math.max(0, -s)], lift: -0.5 - 3.5 * Math.abs(s), fold: 0.2 * Math.abs(c), sw: 1.5 * s, sway: 1.2 * s, stance: 0.5 * s, armSwing: s, breath: 0.25 * Math.abs(c) }));
  const fly = cyc(8, (s, c) => { const l = -1.5 - 6.5 * c; return front({ lift: l, fold: Math.max(0, l) / 12, tuck: 1, sw: s, sway: 1 + 0.6 * s }); });
  // Garras: carga el brazo, zarpazo derecho, zarpazo izquierdo y remate con las dos.
  const claw = [['rest', 'rest', true], ['rest', 'claw'], ['claw', 'rest'], ['claw', 'claw']].map(([a, b, g], i) => front({ lift: -3 - (i % 2), pose: [a, b], glow: !!g, stance: 1, sway: i - 1.5 }));
  const cast = [0, 1, 2, 3].map((k) => front({ lift: -3 - k, pose: k ? ['up', 'up'] : ['rest', 'rest'], glow: k > 1, breath: 0.15 * k }));
  const charge = cyc(6, (s, c) => side({ wingUp: 1 + s, reach: 1 + c, legBack: 1 - c }));
  return Object.fromEntries(Object.entries({ idle, walk, fly, claw, cast, charge }).map(([k, v]) => [k, v.map(shade)]));
}

// Sombreado común: luz desde arriba a la izquierda dentro de cada rampa de color.
export function shader(P, ramps) {
  const where = new Map();
  ramps.forEach((r, ri) => r.forEach((c, i) => where.set(c, [ri, i])));
  return (b) => {
    const o = new P.Buf(b.w, b.h); o.px.set(b.px);
    const at = (x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? 0 : b.px[y * b.w + x]);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const c = b.px[y * b.w + x], w = where.get(c);
      if (!w) continue;
      const r = ramps[w[0]];
      if (!(at(x - 1, y - 1) >>> 24) || (!(at(x - 2, y) >>> 24) && !(at(x, y - 2) >>> 24))) o.px[y * b.w + x] = r[Math.min(r.length - 1, w[1] + 1)];
      else if (!(at(x + 1, y + 1) >>> 24) || !(at(x + 2, y + 1) >>> 24)) o.px[y * b.w + x] = r[Math.max(0, w[1] - 1)];
    }
    return o;
  };
}
