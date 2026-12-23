// Arte de las ultimates (src/ultimates.js) hecho en código con Codixel: astro y su explosión, Espada del Juramento y su onda,
// torreta con su cañón y su cohete, gigante de luz del Monje y árbol ancestral con sus raíces.
import { brush, shader, TAU } from './mobs/comun.mjs';

// monje: cuadros ya pintados del Monje ({ idle, attack }), de los que sale el gigante de luz.
export function artUltimates(P, hex, { ramp, fieldFrame, burst, polish }, monje) {
  const FIRE = ramp(['#2a0c10', '#7a1a10', '#c8401a', '#f08a2a', '#ffd060', '#fff4d0']);
  const fbm = (x, y, o, s) => P.fbm(x, y, o, s), clamp = P.clamp, out = {};

  // Astro: roca al rojo con grietas y cola de fuego hacia arriba a la izquierda (de donde viene).
  out.astro = [0, 1, 2, 3].map((i) => {
    const W = 84, H = 96, cx = 56, cy = 66, R = 20;
    const b = fieldFrame(W, H, (_, __, x, y) => {
      const dx = x - cx, dy = y - cy, ax = -0.42, ay = -0.907, along = dx * ax + dy * ay, side = Math.abs(dx * -ay + dy * ax);
      if (along < -4) return Math.max(0, 1.15 - Math.hypot(dx, dy) / (R + 5)) * 1.4;
      const u = along / 74, w = (R + 5) * (1 - u) ** 0.8;
      if (u > 1 || side > w) return 0;
      return (1 - side / w) * (1.15 - u) + (fbm(side * 0.16 + 3, along * 0.09 - i * 1.4, 3, 61) - 0.5) * 1.1;
    }, FIRE, { cut: 0.16 });
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
      const d = Math.hypot(x - cx, y - cy), n = fbm(x * 0.17, y * 0.17, 3, 8);
      if (d > R * (0.9 + 0.2 * (n - 0.3))) continue;
      const crack = Math.abs(fbm(x * 0.1 + 9, y * 0.1, 2, 15) - 0.5) < 0.035, front = (x - cx) * 0.42 + (y - cy) * 0.907;
      const c = crack ? (i % 2 ? '#ffd060' : '#fff4d0') : d > R * 0.82 && front > 0 ? '#ffd060' : front > R * 0.45 ? '#c8401a' : n > 0.55 ? '#6a3a34' : n > 0.42 ? '#4a2628' : '#2e161c';
      b.pset(x, y, hex(c));
    }
    return b;
  });
  out.astroboom = burst(66, 10, FIRE, { seed: 77, tongues: 1.1, hollow: 0.8 });

  // Espada del Juramento: mandoble clavado con runas doradas que laten.
  out.juramento = [0, 1, 2, 3].map((i) => {
    const g = brush(P, hex, 44, 78), glow = ['#ffd070', '#ffe8a8', '#fffbe0', '#ffe8a8'][i];
    g.poly([[16, 27], [28, 27], [27, 72], [22, 77], [17, 72]], '#7c7c98');
    g.poly([[16, 27], [22, 27], [22, 77], [17, 72]], '#d4d4e8');
    g.line([16, 28], [17, 71], '#ffffff'); g.rect(21, 27, 23, 70, '#5a5a78');
    for (const [y, k] of [[33, 0], [42, 1], [51, 2], [60, 0]]) {
      g.rect(21, y, 23, y + 5, glow);
      g.line(k === 1 ? [19, y] : [24, y + 1], k === 1 ? [21, y + 2] : [26, y + 3], glow);
      if (k === 2) g.line([18, y + 4], [21, y + 2], glow);
    }
    // Guarda con puntas, empuñadura y pomo.
    g.poly([[5, 19], [13, 21], [31, 21], [39, 19], [37, 27], [27, 28], [17, 28], [7, 27]], '#a8781e');
    g.line([7, 21], [37, 21], '#ffe090'); g.line([8, 26], [36, 26], '#6a4810');
    g.blob(22, 24, 3.4, '#8a1a24'); g.blob(21.4, 23.4, 1.8, '#ff6a5a');
    g.rect(20, 8, 24, 21, '#4a2e20'); for (const y of [10, 13, 16, 19]) g.line([20, y], [24, y - 1], '#8a5c3a');
    g.blob(22, 6, 3.8, '#a8781e'); g.blob(21.4, 5.2, 2, '#ffe090');
    return polish(g.b, { rim: 0.12 });
  });

  // Onda de acero de los Tajos dentro del círculo (y de los talentos y poderes que también la sueltan).
  const STEEL = ramp(['#5a4a3a', '#a08a60', '#d8d8e8', '#fff0c8', '#ffffff']);
  out.onda = [0, 1, 2, 3].map((i) => fieldFrame(22, 34, (dx, dy) => {
    const x = dx + 11, d = Math.hypot(x, dy), t = 1 - Math.abs(d - 14.5) / (4.6 * (1 - Math.abs(dy) / 18));
    if (x < 0 || t <= 0 || Math.abs(dy) > 16) return 0;
    return Math.sqrt(t) * (0.75 + 0.5 * fbm(dy * 0.3 + i * 1.3, dx * 0.3 - i, 2, 18)) + (d > 14.5 ? 0.12 : -0.1);
  }, STEEL, { cut: 0.2 }));

  // Torreta: trípode y núcleo de Umbra que late. El cañón va aparte porque gira.
  out.torreta = [0, 1, 2, 3].map((i) => {
    const g = brush(P, hex, 40, 34), c = ['#c03060', '#ff5080', '#ff9ab0', '#ff5080'][i];
    for (const [x, y] of [[5, 32], [35, 32], [20, 33]]) { g.line([20, 18], [x, y], '#34304a', 4); g.line([19, 17], [x - 1, y - 1], '#7a7694', 1); g.rect(x - 3, y - 1, x + 3, y, '#54506c'); }
    g.poly([[11, 9], [29, 9], [32, 15], [28, 22], [12, 22], [8, 15]], '#4a4660');
    g.poly([[11, 9], [29, 9], [30, 12], [10, 12]], '#9a96b4');
    g.rect(11, 19, 29, 21, '#a8781e'); g.line([11, 19], [29, 19], '#ffd070');
    g.blob(20, 15.5, 4, '#241a3c'); g.blob(20, 15.5, 2.8, c); g.px(19, 14, '#ffffff');
    return polish(g.b, { rim: 0.15 });
  });
  out.canon = [0, 1].map((f) => {
    const g = brush(P, hex, 40, 16);
    g.poly([[3, 3], [15, 2], [17, 5], [17, 11], [15, 14], [3, 13]], '#4a4660'); g.line([4, 4], [15, 3], '#a8a4c4');
    for (const y of [4.5, 9]) { g.rect(16, y, 31, y + 2, '#6a6684'); g.line([16, y], [31, y], '#c4c0dc'); g.rect(29, y - 1, 32, y + 3, '#34304a'); }
    g.rect(6, 6, 12, 10, '#a8781e'); g.rect(7, 7, 11, 8, '#ffd070');
    if (f) for (const y of [5.5, 10]) { g.blob(35, y, 3.4, '#ff9a30'); g.blob(34.5, y, 2, '#fff0a0'); }
    return polish(g.b, { rim: 0.12 });
  });
  out.cohete = [0, 1, 2].map((i) => {
    const g = brush(P, hex, 26, 10);
    g.poly([[9, 3], [9, 8], [3 - i, 5.5]], '#ff7a2a'); g.poly([[9, 4], [9, 7], [5 + (i % 2), 5.5]], '#fff0a0');
    g.rect(9, 3, 18, 7, '#c4c0dc'); g.line([9, 7], [18, 7], '#6a6684'); g.poly([[18, 3], [18, 8], [24, 5.5]], '#d03040');
    g.poly([[9, 3], [12, 3], [8, 0]], '#8a1a24'); g.poly([[9, 7], [12, 7], [8, 9]], '#8a1a24');
    return g.b;
  });

  // Gigante de luz: el Monje en oro, claro arriba y deshecho en chispas hacia los pies.
  const GOLD = ['#8a5a10', '#d09020', '#ffc850', '#ffe8a0', '#ffffff'].map(hex);
  const light = (f, i) => {
    const o = new P.Buf(f.w, f.h), at = (x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h && f.px[y * f.w + x] >>> 24;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      if (!at(x, y)) continue;
      const [r, g, b] = P.unpack(f.px[y * f.w + x]), l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, low = clamp((y / f.h - 0.72) / 0.28);
      if (P.bt(x, y + i) < low * 0.8) continue;
      const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1);
      o.pset(x, y, GOLD[edge ? 3 : Math.min(4, Math.floor(l * 5.5))]);
    }
    return o;
  };
  out.avatar = monje.idle.map(light);
  out.avatar_golpe = monje.attack.map(light);

  // Árbol ancestral: tronco retorcido con rostro de savia y copa ancha. 0-3 brota; 4-9 se mece.
  const T = { w0: '#24160e', w1: '#40291a', w2: '#5e4226', w3: '#86653a', l0: '#143a20', l1: '#1f6a2e', l2: '#3f9a3c', l3: '#76cc50', sap: '#4df08c', hot: '#e0ffe8' };
  const shade = shader(P, hex, [[T.w0, T.w1, T.w2, T.w3], [T.l0, T.l1, T.l2, T.l3]]);
  const tree = (k, t) => {
    const W = 112, H = 126, g = brush(P, hex, W, H), cx = 56, gy = 116, rnd = P.rng(29), sway = Math.sin(t) * 1.6;
    const Y = (h) => gy - h * k, X = (x, h) => cx + x * (0.4 + 0.6 * k) + sway * (h / 90) ** 2;
    for (const [x, d] of [[-34, 5], [-22, 9], [24, 9], [36, 4], [-10, 9], [11, 9]]) g.tube([[cx + x * 0.2, gy - 8 * k], [cx + x * 0.6 * k, gy - 2 + d * 0.3], [cx + x * k, gy + d * 0.8]], 4.6 * k + 1, 1, T.w1);
    g.tube([[cx, gy + 2], [X(-3, 20), Y(20)], [X(3, 42), Y(42)], [X(0, 62), Y(62)]], 11 * (0.5 + 0.5 * k), 6.5 * (0.5 + 0.5 * k), T.w2);
    for (const [x, h, r] of [[-28, 72, 4], [27, 74, 4], [-12, 88, 3.4], [13, 90, 3.4]]) g.tube([[X(0, 48), Y(48)], [X(x * 0.5, h - 14), Y(h - 14)], [X(x, h), Y(h)]], 5 * k + 0.5, r * 0.5, T.w1);
    for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; g.line([cx + x * 1.2, gy - 2], [X(x * 0.7, 46), Y(44 - (i % 3) * 6)], i % 2 ? T.w1 : T.w3); }
    // Copa: racimos de hojas de atrás hacia delante.
    if (k > 0.5) {
      const L = [];
      for (let i = 0; i < 34; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()); L.push([Math.cos(a) * 41 * d, 82 + Math.sin(a) * 19 * d, 7 + rnd() * 4.5]); }
      L.sort((p, q) => q[1] - p[1]);
      for (const [x, h, r] of L) {
        const px = X(x, h) + Math.sin(t + x) * 0.8, py = Y(h), s = r * clamp((k - 0.4) / 0.6);
        g.blob(px, py + 1.5, s, T.l0); g.blob(px, py, s - 1, h > 86 ? T.l2 : T.l1); g.blob(px - s * 0.3, py - s * 0.35, s * 0.5, h > 80 ? T.l3 : T.l2);
      }
    }
    const b = shade(g.b), q = brush(P, hex, W, H);
    q.b.px.set(b.px);
    if (k > 0.8) {
      // Ojos y boca de savia, y luciérnagas.
      const e = Math.sin(t) > 0 ? T.hot : T.sap;
      q.poly([[X(-8, 34), Y(37)], [X(-2, 34), Y(33)], [X(-7, 32), Y(32)]], T.sap); q.poly([[X(8, 34), Y(37)], [X(3, 34), Y(33)], [X(8, 32), Y(32)]], T.sap);
      q.px(X(-5, 34), Y(34), e); q.px(X(6, 34), Y(34), e);
      q.line([X(-5, 22), Y(22)], [X(-1, 20), Y(20)], T.w0, 2); q.line([X(-1, 20), Y(20)], [X(5, 23), Y(23)], T.w0, 2); q.line([X(-2, 20), Y(20)], [X(2, 21), Y(21)], T.sap);
      for (let i = 0; i < 12; i++) { const u = (t / TAU + rnd()) % 1; q.px(cx + (rnd() - 0.5) * 92, gy - 4 - u * 84, u < 0.5 ? T.hot : T.sap); }
    }
    return polish(q.b, { lit: [40, 70, 40], rim: 0.12 });
  };
  out.ancestral = [0.25, 0.55, 0.85, 1.06, ...Array(6).fill(1)].map((k, i) => tree(k, i < 4 ? 0 : ((i - 4) / 6) * TAU));

  // Latigazo de raíz: brota del suelo bajo la criatura y se hunde.
  out.latigo = [0.35, 0.8, 1.05, 1, 0.75, 0.35].map((k, i) => {
    const g = brush(P, hex, 46, 46), gy = 40;
    for (const [x, h, s, w] of [[-11, 20, 1, 2.6], [11, 22, -1, 2.6], [0, 34, 1, 3.6]]) {
      const pts = Array.from({ length: 7 }, (_, j) => { const u = j / 6; return [23 + x + s * (u * u * 9 + Math.sin(u * 4 + i * 0.7) * 1.6), gy - h * k * (u - 0.25 * u ** 3) * 1.3]; });
      g.tube(pts, w + 1, 0.8, T.w0); g.tube(pts, w, 0.4, T.w2);
      for (let j = 1; j < 6; j++) g.line([pts[j - 1][0] - 0.8, pts[j - 1][1]], [pts[j][0] - 0.8, pts[j][1]], T.w3);
      if (k > 0.7) { g.px(...pts[4], T.sap); g.px(...pts[3], T.sap); }
    }
    const rnd = P.rng(i + 3);
    for (let j = 0; j < 9; j++) { const x = 23 + (rnd() - 0.5) * 36; g.blob(x, gy + 1 - rnd() * 5 * (i < 3 ? 1.6 : 0.4), 1 + rnd(), j % 2 ? '#40291a' : '#6a4c30'); }
    return g.b;
  });
  return out;
}
