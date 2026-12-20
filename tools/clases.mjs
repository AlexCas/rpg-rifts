// Las cuatro clases jugables pintadas en código con Codixel a partir de sus hojas de referencia.
// Vista 3/4 mirando a la derecha (el juego las voltea). Cada clase tiene:
//  idle (8 cuadros: respiración, ropa que ondea, brillos), walk (8 cuadros: ciclo de paso completo,
//  con rebote que sale de la propia pierna, brazos en contrapeso y ropa que va detrás) y attack (6 cuadros).
// Todo se calcula desde un esqueleto sencillo: caderas, rodillas, pies, hombros, codos y manos (IK de dos huesos).

export const W = 48, H = 46, GROUND = H - 3, CX = 24;

const TAU = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const polar = (p, len, a) => [p[0] + Math.sin(a) * len, p[1] + Math.cos(a) * len]; // a=0 hacia abajo, a>0 hacia delante

// IK de dos huesos: codo (o rodilla) para llevar la mano de S a T. bend=1 dobla hacia abajo-atrás.
export function ik(S, T, l1, l2, bend = 1) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.01;
  if (d > max) { T = [S[0] + (dx / d) * max, S[1] + (dy / d) * max]; dx = T[0] - S[0]; dy = T[1] - S[1]; d = max; }
  d = Math.max(d, 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = S[0] + (dx * a) / d, my = S[1] + (dy * a) / d;
  return [[mx - (dy / d) * h * bend, my + (dx / d) * h * bend], T];
}

// ---------- Esqueleto ----------
// pose: { lean, dx, dy, legN:{t,k}, legF:{t,k}, handN, handF (relativas al hombro), head:{dx,dy}, breath }
// t = ángulo del muslo (0 abajo, + adelante), k = cuánto se dobla la rodilla.
export const DIM = { thigh: 5, shin: 5, torso: 7, upper: 4, fore: 4 };
export function skeleton(pose) {
  const lean = pose.lean || 0;
  const leg = (L, hipX) => {
    const hip = [hipX, 0];
    const knee = polar(hip, DIM.thigh, L.t);
    const ankle = polar(knee, DIM.shin, L.t - (L.k || 0));
    return { hip, knee, ankle, t: L.t, k: L.k || 0, lift: L.lift || 0 };
  };
  const n = leg(pose.legN, -1), f = leg(pose.legF, 1.2);
  n.ankle[1] -= n.lift; f.ankle[1] -= f.lift;
  // La cadera baja hasta que el pie más bajo toca el suelo: así el rebote del paso sale solo.
  const low = Math.max(n.ankle[1], f.ankle[1]);
  const hipY = GROUND - 1 - low + (pose.dy || 0), hipX = CX + (pose.dx || 0);
  for (const L of [n, f]) for (const k of ['hip', 'knee', 'ankle']) L[k] = [L[k][0] + hipX, L[k][1] + hipY];
  const hip = [hipX, hipY];
  const neck = [hipX + Math.sin(lean) * DIM.torso, hipY - Math.cos(lean) * DIM.torso + (pose.breath ? -0.5 : 0)];
  const shN = [neck[0] - 2, neck[1] + 1], shF = [neck[0] + 2, neck[1] + 0.5];
  const head = [neck[0] + 0.5 + (pose.head?.dx || 0), neck[1] - 4 + (pose.head?.dy || 0)];
  const arm = (S, hand, bend) => {
    const T = hand ? [S[0] + hand[0], S[1] + hand[1]] : polar(S, DIM.upper + DIM.fore, 0);
    const [el, h] = ik(S, T, DIM.upper, DIM.fore, bend);
    return { sh: S, el, hand: h };
  };
  return {
    lean, hip, neck, head,
    legN: n, legF: f,
    armN: arm(shN, pose.handN, pose.bendN ?? -1),
    armF: arm(shF, pose.handF, pose.bendF ?? -1),
  };
}

// ---------- Ciclos ----------
// Paso: 8 cuadros. Contacto (0 y 4), bajada, paso, subida. A = amplitud del muslo.
export function walkPose(i, { A = 0.62, lean = 0.12, n = 8 } = {}) {
  const ph = (i / n) * TAU;
  const s = Math.sin(ph), c = Math.cos(ph);
  // Pierna cercana: muslo adelante con sin>0. La rodilla se dobla al pasar por debajo (pierna en el aire)
  // y apenas al apoyar.
  const legAt = (s, c) => {
    const swing = c > 0; // va hacia delante = en el aire
    const k = swing ? 0.15 + 0.85 * Math.sin(Math.acos(Math.max(-1, Math.min(1, s)))) * c : 0.12 + 0.25 * Math.max(0, -s);
    return { t: A * s, k, lift: swing ? 1.2 * c * (1 - Math.abs(s)) : 0 };
  };
  return {
    lean, legN: legAt(s, c), legF: legAt(-s, -c),
    swing: -s, // brazos al revés que las piernas
    phase: ph,
  };
}

// ---------- Pintura de partes ----------
export function painter(b, P, hex) {
  const C = (c) => (typeof c === 'string' ? hex(c) : c);
  const api = {
    px: (x, y, c) => b.pset(x, y, C(c)),
    line: (p, q, c, w = 1) => b.line(p[0], p[1], q[0], q[1], C(c), w),
    poly: (pts, c) => b.poly(pts, C(c)),
    rect: (x0, y0, x1, y1, c) => b.rect(x0, y0, x1, y1, C(c)),
    blob: (x, y, r, c, sy = 1) => b.blob(x, y, r, C(c), 1, 0, sy),
    // Miembro grueso: dos segmentos con su color de luz arriba a la izquierda.
    limb: (a, j, e, w1, w2, base, lite) => {
      b.line(a[0], a[1], j[0], j[1], C(base), w1);
      b.line(j[0], j[1], e[0], e[1], C(base), w2);
      if (lite) { b.line(a[0] - 0.5, a[1], j[0] - 0.5, j[1], C(lite), 1); }
    },
    // Bota: talón y punta según la inclinación de la espinilla.
    boot: (L, base, lite, sole) => {
      const a = L.ankle, tilt = Math.max(-1, Math.min(2.2, -(L.t - L.k) * 2.2));
      const toe = [a[0] + 2.6, a[1] + 1 + Math.max(0, tilt) * 0.6], heel = [a[0] - 1, a[1] + 1 - Math.max(0, tilt) * 0.4];
      b.line(a[0], a[1] - 1, a[0], a[1], C(base), 2);
      b.line(heel[0], heel[1], toe[0], toe[1], C(base), 2);
      if (lite) b.pset(a[0], a[1] - 1, C(lite));
      if (sole) b.line(heel[0], heel[1] + 1, toe[0], toe[1] + 0.6, C(sole), 1);
    },
  };
  return api;
}

// Tela que cuelga de una línea (capa, faldón, abrigo): bajo ondulado y arrastre hacia atrás.
// top: [[x,y],...] de izquierda a derecha; len: largo; trail: cuánto se va hacia atrás (izq.) el bajo; t: fase de ondeo.
export function cloth(g, top, len, trail, t, base, shade, { tatter = 0, amp = 0.8, seed = 1 } = {}) {
  const n = top.length, pts = [...top];
  const hem = [];
  for (let i = n - 1; i >= 0; i--) {
    const u = n > 1 ? i / (n - 1) : 0; // 0 izq, 1 der
    const [x, y] = top[i];
    const w = Math.sin(t + u * 3.1 + seed) * amp;
    const tat = tatter && i % 2 === 1 ? -tatter : 0;
    hem.push([x - trail * (0.6 + 0.4 * (1 - u)) + w * 0.6, y + len + w * 0.5 + tat]);
  }
  g.poly([...pts, ...hem], base);
  if (shade) {
    // Pliegues: líneas oscuras del borde superior al bajo.
    for (let i = 1; i < n - 1; i += 2) {
      const a = top[i], h = hem[n - 1 - i];
      g.line([a[0], a[1] + 2], [h[0], h[1] - 1], shade);
    }
  }
  return hem;
}

export const util = { TAU, lerp, add, polar };
