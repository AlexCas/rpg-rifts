// Azrakhar, el Ala Carmesí, pintado en código con Codixel a partir de la hoja de referencia:
// demonio rojo oscuro con alas membranosas, cuernos curvos de hueso, gema ardiente en el pecho y cola.
// Devuelve las animaciones: idle (reposo), fly (vuelo), cast (brazos en alto) y charge (embestida, de perfil).

const C = {
  d0: '#1c0407', d1: '#3a080d', d2: '#5e0e14', d3: '#86161b', d4: '#b02822', d5: '#d84a32',
  m0: '#240509', m1: '#3e0a12', m2: '#5a1019', m3: '#7a1a22', bone: '#8a2228',
  h0: '#5e5040', h1: '#9a8a6a', h2: '#d0c09a', h3: '#f0e4c4',
  g0: '#ff3a1e', g1: '#ffa020', g2: '#fff0a0',
};

export function azrakhar(P, hex) {
  const col = (k) => hex(C[k]);

  // Ala vista de frente. s = -1 izquierda, 1 derecha; lift < 0 sube la punta.
  function wing(b, cx, s, lift, fold = 0) {
    const J = [cx + s * 7, 17];
    const E = [cx + s * (16 - fold * 3), 6 + lift * 0.8 + fold * 3];
    const T = [cx + s * (28 - fold * 6), 1 + lift * 1.3 + fold * 6];
    const F = [
      [cx + s * (28 - fold * 6), 21 + lift * 0.9],
      [cx + s * (24 - fold * 4), 29 + lift * 0.55],
      [cx + s * (17 - fold * 2), 31 + lift * 0.25],
    ];
    const pull = (a, c, k) => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k];
    const mid = (a, c) => pull([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], E, 0.22);
    const edge = [J, E, T, F[0], mid(F[0], F[1]), F[1], mid(F[1], F[2]), F[2], [cx + s * 9, 25]];
    b.poly(edge, col('m0'));
    // Paneles más claros cerca del brazo del ala.
    b.poly([E, T, pull(F[0], E, 0.35), pull(F[1], E, 0.45)], col('m1'));
    b.poly([E, pull(T, E, 0.5), pull(F[0], E, 0.62)], col('m2'));
    // Huesos de los dedos y brazo del ala.
    for (const f of F) b.line(E[0], E[1], f[0], f[1], col('bone'), 1);
    b.line(J[0], J[1], E[0], E[1], col('d2'), 2);
    b.line(E[0], E[1], T[0], T[1], col('d2'), 2);
    b.line(E[0], E[1], T[0], T[1], col('d3'), 1);
    // Garra de hueso en la punta y en el codo.
    b.pset(T[0] + s, T[1] - 1, col('h2')); b.pset(T[0] + s * 2, T[1] - 2, col('h3')); b.pset(T[0], T[1] - 1, col('h1'));
    b.pset(E[0], E[1] - 1, col('h1')); b.pset(E[0] + s, E[1] - 2, col('h2'));
  }

  // Cuerno curvo: sale del costado de la cabeza, se abre y sube, y la punta se cierra hacia dentro.
  function horn(b, cx, s, hy) {
    const pts = [[cx + s * 3.5, hy + 3], [cx + s * 6.5, hy + 2.5], [cx + s * 9, hy + 1], [cx + s * 10.5, hy - 2], [cx + s * 10.5, hy - 5], [cx + s * 9.5, hy - 7]];
    for (let i = 1; i < pts.length; i++) b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col(i < 2 ? 'h0' : i < 4 ? 'h1' : 'h2'), i < 4 ? 2 : 1);
    for (let i = 2; i < pts.length; i++) b.pset(pts[i][0] - s, pts[i][1], col(i > 3 ? 'h3' : 'h2'));
    // Anillos del cuerno.
    b.pset(pts[1][0], pts[1][1] + 1, col('h0')); b.pset(pts[2][0], pts[2][1] + 1, col('h0'));
  }

  function head(b, cx, hy, glow) {
    for (const s of [-1, 1]) horn(b, cx, s, hy);
    b.blob(cx + 0.5, hy + 5, 5, col('d2'), 1, 0, 1.05);
    b.poly([[cx - 4, hy + 7], [cx + 5, hy + 7], [cx + 3, hy + 11], [cx - 2, hy + 11]], col('d2')); // mandíbula ancha
    b.blob(cx - 0.5, hy + 3, 2.8, col('d3'));
    b.pset(cx - 1, hy + 2, col('d4')); b.pset(cx, hy + 2, col('d4'));
    b.rect(cx - 4, hy + 4, cx + 5, hy + 5, col('d1')); // ceño
    b.pset(cx + 0.5, hy + 3, col('d1')); // cresta
    for (const s of [-1, 1]) {
      const ex = s < 0 ? cx - 3 : cx + 2;
      b.rect(ex, hy + 5, ex + 2, hy + 6, col('g0'));
      b.pset(s < 0 ? ex + 1 : ex, hy + 5, col(glow ? 'g2' : 'g1'));
      b.pset(cx + s * 5.5, hy + 5, col('d3')); b.pset(cx + s * 6.5, hy + 4, col('d2')); // orejas puntiagudas
    }
    b.rect(cx - 2, hy + 8, cx + 3, hy + 10, col('d0')); // boca
    b.pset(cx - 2, hy + 8, col('h3')); b.pset(cx + 2, hy + 8, col('h3')); b.pset(cx - 1, hy + 9, col('h2')); b.pset(cx + 1, hy + 9, col('h2'));
    b.pset(cx, hy + 10, col('g0'));
  }

  function arm(b, cx, s, raised, glow, swing = 0) {
    const S = [cx + s * 10, 17];
    const El = raised ? [cx + s * 15, 13] : [cx + s * 14, 25];
    const H = raised ? [cx + s * 15, 6] : [cx + s * (14 - Math.abs(swing) * 0.5), 31 - swing * 2];
    b.line(S[0], S[1], El[0], El[1], col('d2'), 3);
    b.line(El[0], El[1], H[0], H[1], col('d2'), 3);
    b.line(S[0] + s, S[1], El[0] + s, El[1], col('d3'), 1);
    b.line(S[0] - s, S[1] + 1, El[0] - s, El[1] + 1, col('d2'), 1);
    b.blob(El[0], El[1], 1.6, col('d3'));
    b.blob(H[0], H[1], 2.2, col('d2'));
    // Garras.
    const dy = raised ? -1 : 1;
    for (let k = -1; k <= 1; k++) b.pset(H[0] + k, H[1] + dy * 2.5, col('h2'));
    // Pinchos del antebrazo.
    b.pset(El[0] + s * 2, El[1] - 1, col('h1'));
    if (glow) { b.blob(H[0], H[1] + dy, 1.8, col('g0')); b.pset(H[0], H[1] + dy, col('g2')); }
  }

  function torso(b, cx, breath, glow) {
    b.poly([[cx - 10, 15], [cx + 10, 15], [cx + 11, 20], [cx + 6, 30], [cx + 6, 35], [cx - 6, 35], [cx - 6, 30], [cx - 11, 20]], col('d2'));
    // Pectorales y hombreras.
    b.blob(cx - 4, 19 - breath, 3.4, col('d3')); b.blob(cx + 4, 19 - breath, 3.4, col('d3'));
    b.blob(cx - 5, 18 - breath, 1.8, col('d4')); b.pset(cx - 6, 17 - breath, col('d5'));
    b.blob(cx, 28, 3.5, col('d3'), 1, 0, 1.4);
    for (const s of [-1, 1]) {
      b.blob(cx + s * 10, 16, 2.8, col('d2'));
      b.pset(cx + s * 11, 13, col('h1')); b.pset(cx + s * 11, 12, col('h2')); b.pset(cx + s * 9, 13, col('h1'));
    }
    // Abdomen.
    for (let y = 25; y <= 31; y += 3) { b.rect(cx - 3, y, cx + 4, y + 1, col('d1')); }
    b.rect(cx, 24, cx + 1, 33, col('d1'));
    // Gema ardiente del pecho.
    b.blob(cx + 0.5, 22, glow ? 2.6 : 2, col('g0'));
    b.pset(cx, 21, col('g1')); b.pset(cx, 22, col(glow ? 'g2' : 'g1')); b.pset(cx, 23, col('g1'));
    // Vetas de lava en el cuerpo.
    b.pset(cx - 7, 21, col('g0')); b.pset(cx + 7, 21, col('g0')); b.pset(cx - 3, 29, col('g0')); b.pset(cx + 3, 29, col('g0'));
  }

  // step: cuánto se levanta cada pie (izquierdo, derecho) al caminar.
  function legs(b, cx, tuck, step = [0, 0]) {
    for (const s of [-1, 1]) {
      const up = step[s < 0 ? 0 : 1];
      const hip = [cx + s * 4, 34], knee = [cx + s * (7 - up), 39 - tuck * 3 - up * 2.5], foot = [cx + s * (6 + tuck - up * 0.5), 45 - tuck * 5 - up * 4];
      b.blob(hip[0], hip[1] + 1, 3.8, col('d2'));
      b.blob(hip[0] - s * 0.5, hip[1], 1.8, col('d3'));
      b.line(hip[0], hip[1], knee[0], knee[1], col('d2'), 3);
      b.line(knee[0], knee[1], foot[0], foot[1], col('d1'), 3);
      b.blob(knee[0], knee[1], 1.6, col('d3'));
      b.pset(knee[0] + s * 2, knee[1], col('h1'));
      b.rect(foot[0] - 3, foot[1], foot[0] + 3, foot[1] + 2, col('d2'));
      for (const k of [-3, 0, 2]) b.pset(foot[0] + k, foot[1] + 2, col('h2'));
    }
  }

  function tail(b, cx, sw) {
    const pts = [[cx + 2, 34], [cx - 4, 40], [cx - 10, 44 + sw], [cx - 16, 43 + sw], [cx - 20, 39 + sw * 1.5], [cx - 19, 36 + sw * 1.5]];
    for (let i = 1; i < pts.length; i++) b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col(i < 3 ? 'd2' : 'd1'), i < 2 ? 3 : 2);
    const t = pts[pts.length - 1];
    b.poly([[t[0] - 2, t[1] + 1], [t[0] + 1, t[1] - 3], [t[0] + 3, t[1] + 1], [t[0] + 0.5, t[1] + 2]], col('d3'));
    b.pset(t[0], t[1] - 1, col('d4'));
  }

  function front({ lift = 0, fold = 0, breath = 0, raised = false, glow = false, tuck = 0, sw = 0, hy = 2, step, armSwing = 0 } = {}) {
    const W = 62, H = 54, cx = 31, b = new P.Buf(W, H);
    b.oy = -6; // deja sitio arriba para las alas y los cuernos
    wing(b, cx, -1, lift, fold); wing(b, cx, 1, lift, fold);
    tail(b, cx, sw);
    legs(b, cx, tuck, step);
    torso(b, cx, breath, glow);
    arm(b, cx, -1, raised, glow, armSwing); arm(b, cx, 1, raised, glow, -armSwing);
    head(b, cx, hy + breath * 0.5, glow);
    return b;
  }

  // Perfil para la embestida: mira a la derecha, el cuerpo inclinado hacia delante y las alas hacia atrás.
  function side({ wingUp = 0, reach = 0, legBack = 0 } = {}) {
    const W = 70, H = 48, b = new P.Buf(W, H), oy = 6;
    // Ala lejana (más oscura).
    b.poly([[38, 14 + oy], [26, -4 + oy + wingUp * 2], [8, -2 + oy + wingUp * 3], [16, 10 + oy], [24, 16 + oy]].map(([x, y]) => [x, Math.max(0, y)]), col('m0'));
    // Cola hacia atrás.
    const tp = [[30, 24 + oy], [20, 27 + oy], [10, 26 + oy], [3, 22 + oy]];
    for (let i = 1; i < tp.length; i++) b.line(tp[i - 1][0], tp[i - 1][1], tp[i][0], tp[i][1], col('d2'), i < 2 ? 3 : 2);
    b.poly([[1, 22 + oy], [4, 18 + oy], [6, 22 + oy], [3, 24 + oy]], col('d4'));
    // Piernas empujando.
    b.line(32, 26 + oy, 24 - legBack, 32 + oy, col('d3'), 3); b.line(24 - legBack, 32 + oy, 22 - legBack, 38 + oy, col('d2'), 3);
    b.line(38, 27 + oy, 42, 33 + oy, col('d3'), 3); b.line(42, 33 + oy, 40, 38 + oy, col('d2'), 3);
    for (const fx of [22 - legBack, 40]) { b.rect(fx - 2, 38 + oy, fx + 3, 40 + oy, col('d2')); b.pset(fx + 3, 40 + oy, col('h2')); }
    // Torso inclinado.
    b.poly([[27, 22 + oy], [35, 11 + oy], [48, 11 + oy], [52, 18 + oy], [47, 27 + oy], [33, 29 + oy]], col('d2'));
    b.blob(40, 16 + oy, 4, col('d3'), 1, 0, 0.8);
    b.blob(46, 17 + oy, 3.2, col('d4'));
    b.blob(47, 16 + oy, 1.5, col('d5'));
    b.pset(48, 20 + oy, col('g0')); b.pset(49, 20 + oy, col('g1'));
    b.pset(38, 18 + oy, col('g0')); b.pset(42, 24 + oy, col('g0'));
    // Brazo hacia delante con garras.
    b.line(46, 16 + oy, 54 + reach, 22 + oy, col('d3'), 3);
    b.line(54 + reach, 22 + oy, 60 + reach, 25 + oy, col('d3'), 3);
    b.blob(61 + reach, 25 + oy, 2, col('d2'));
    for (const k of [-1, 0, 1]) b.pset(63 + reach, 25 + oy + k * 1.5, col('h2'));
    // Cabeza adelantada, cuernos hacia atrás.
    b.blob(55, 11 + oy, 5, col('d2'), 1, 0, 0.9);
    b.blob(54, 9 + oy, 2.5, col('d3'));
    b.blob(57, 9 + oy, 2, col('d4'));
    b.rect(56, 13 + oy, 61, 15 + oy, col('d1'));
    b.pset(59, 13 + oy, col('h3')); b.pset(57, 13 + oy, col('h3'));
    b.pset(58, 10 + oy, col('g2')); b.pset(59, 10 + oy, col('g1'));
    const hp = [[53, 8 + oy], [50, 5 + oy], [49, 2 + oy], [50, 0 + oy], [52, -1 + oy]];
    for (let i = 1; i < hp.length; i++) b.line(hp[i - 1][0], hp[i - 1][1], hp[i][0], hp[i][1], col(i < 2 ? 'h0' : 'h1'), i < 3 ? 2 : 1);
    b.pset(52, -1 + oy, col('h3')); b.pset(50, 1 + oy, col('h2'));
    // Ala cercana, barrida hacia atrás y arriba.
    const J = [40, 13 + oy], E = [30, 0 + oy + wingUp * 2], T = [12, -3 + oy + wingUp * 3];
    const F = [[6, 6 + oy + wingUp * 2], [14, 12 + oy + wingUp], [24, 15 + oy]];
    b.poly([J, E, T, F[0], [11, 9 + oy + wingUp], F[1], [20, 13 + oy], F[2], [34, 18 + oy]].map(([x, y]) => [x, Math.max(0, y)]), col('m2'));
    b.poly([E, [Math.max(0, T[0] + 6), Math.max(0, T[1] + 1)], [18, 8 + oy + wingUp]].map(([x, y]) => [x, Math.max(0, y)]), col('m3'));
    for (const f of F) b.line(E[0], Math.max(0, E[1]), f[0], f[1], col('bone'), 1);
    b.line(J[0], J[1], E[0], Math.max(0, E[1]), col('d2'), 2);
    b.line(E[0], Math.max(0, E[1]), T[0], Math.max(0, T[1]), col('d2'), 2);
    b.pset(T[0] - 1, Math.max(0, T[1]), col('h2'));
    return b;
  }

  // Sombreado: luz desde arriba a la izquierda; un tono más claro donde el borde mira a la luz
  // y uno más oscuro en la cara contraria. Las rampas son las familias de la paleta.
  const ramps = [['d0', 'd1', 'd2', 'd3', 'd4', 'd5'], ['m0', 'm1', 'm2', 'm3'], ['h0', 'h1', 'h2', 'h3']].map((r) => r.map((k) => P.col(col(k))));
  const where = new Map();
  ramps.forEach((r, ri) => r.forEach((c, i) => where.set(c, [ri, i])));
  function shade(b) {
    const o = new P.Buf(b.w, b.h); o.px.set(b.px);
    const at = (x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? 0 : b.px[y * b.w + x]);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const c = b.px[y * b.w + x], w = where.get(c);
      if (!w) continue;
      const r = ramps[w[0]];
      if (!(at(x - 1, y - 1) >>> 24) || !(at(x - 2, y) >>> 24) && !(at(x, y - 2) >>> 24)) o.px[y * b.w + x] = r[Math.min(r.length - 1, w[1] + 1)];
      else if (!(at(x + 1, y + 1) >>> 24) || !(at(x + 2, y + 1) >>> 24)) o.px[y * b.w + x] = r[Math.max(0, w[1] - 1)];
    }
    return o;
  }

  // Ciclos con muchos fotogramas y parámetros senoidales: el bucle no tiene saltos.
  const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn(Math.sin((i / n) * Math.PI * 2), Math.cos((i / n) * Math.PI * 2), i));
  const idle = cyc(8, (s, c) => front({ lift: -1.5 - 1.6 * s, breath: 0.4 + 0.4 * s, sw: 0.8 * c }));
  // Caminar: los pies se alternan, el cuerpo sube y baja en el juego, las alas se abren y cierran
  // dos veces por ciclo (una por paso), la cola y los brazos se balancean al contrario que las piernas.
  const walk = cyc(8, (s, c) => front({ step: [Math.max(0, s), Math.max(0, -s)], lift: -0.5 - 3.5 * Math.abs(s), fold: 0.2 * Math.abs(c), sw: 1.5 * s, armSwing: s, breath: 0.3 * Math.abs(c) }));
  const fly = cyc(8, (s, c) => { const l = -2 - 7.5 * c; return front({ lift: l, fold: Math.max(0, l) / 12, tuck: 1, sw: s, hy: 2 }); });
  const cast = [0, 1, 2, 3].map((k) => front({ lift: -2 - k * 0.8, raised: k > 0, glow: k > 1, breath: 0.2 * k }));
  const charge = cyc(6, (s, c) => side({ wingUp: 1 + s, reach: 1 + c, legBack: 1 - c }));
  return Object.fromEntries(Object.entries({ idle, walk, fly, cast, charge }).map(([k, v]) => [k, v.map(shade)]));
}
