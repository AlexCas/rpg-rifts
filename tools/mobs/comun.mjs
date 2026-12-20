// Herramientas comunes para pintar criaturas, NPC y decorado con Codixel.
// Todas las criaturas miran a la derecha (el juego las voltea) y apoyan los pies en el borde de abajo.
import { ik } from '../clases.mjs';

export const TAU = Math.PI * 2;
export const lerp = (a, b, u) => a + (b - a) * u;
export { ik };

// Ciclo de n fotogramas con parámetros senoidales: el bucle no tiene saltos.
export const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn(Math.sin((i / n) * TAU), Math.cos((i / n) * TAU), i, (i / n) * TAU));

// Pincel sobre un Buf con colores en hex.
export function brush(P, hex, w, h) {
  const b = new P.Buf(w, h), C = (c) => (typeof c === 'string' ? hex(c) : c);
  const g = {
    b, w, h,
    px: (x, y, c) => b.pset(x, y, C(c)),
    line: (p, q, c, wd = 1) => b.line(p[0], p[1], q[0], q[1], C(c), wd),
    poly: (pts, c) => b.poly(pts, C(c)),
    rect: (x0, y0, x1, y1, c) => b.rect(x0, y0, x1, y1, C(c)),
    blob: (x, y, r, c, sy = 1) => b.blob(x, y, r, C(c), 1, 0, sy),
    ring: (x, y, r, wd, c, sy = 1) => b.ring(x, y, r, wd, C(c), 1, sy),
    // Trazo grueso que cambia de grosor por una lista de puntos (gusanos, colas, miembros).
    tube: (pts, r0, r1, c, sy = 1) => {
      let tot = 0;
      const seg = [];
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
      let acc = 0;
      for (let i = 1; i < pts.length; i++) {
        const [a, q] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(seg[i - 1] * 2));
        for (let k = 0; k <= n; k++) {
          const u = k / n, s = tot ? (acc + seg[i - 1] * u) / tot : 0;
          b.blob(lerp(a[0], q[0], u), lerp(a[1], q[1], u), lerp(r0, r1, s), C(c), 1, 0, sy);
        }
        acc += seg[i - 1];
      }
    },
    // Miembro de dos tramos con luz en el borde de arriba.
    limb: (a, j, e, wd, c, lite) => {
      b.line(a[0], a[1], j[0], j[1], C(c), wd);
      b.line(j[0], j[1], e[0], e[1], C(c), wd);
      if (lite) b.line(a[0] - 0.5, a[1] - 0.5, j[0] - 0.5, j[1] - 0.5, C(lite), 1);
    },
  };
  return g;
}

// Sombreado por rampas: luz desde arriba a la izquierda. Un tono más claro donde el borde mira a la luz
// y uno más oscuro en la cara contraria. ramps: listas de hex de oscuro a claro.
export function shader(P, hex, ramps) {
  const R = ramps.map((r) => r.map((h) => P.col(hex(h))));
  const where = new Map();
  R.forEach((r, ri) => r.forEach((c, i) => { if (!where.has(c)) where.set(c, [ri, i]); }));
  return (b) => {
    const o = new P.Buf(b.w, b.h); o.px.set(b.px);
    const at = (x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h ? 0 : b.px[y * b.w + x]);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const c = b.px[y * b.w + x], w = where.get(c);
      if (!w) continue;
      const r = R[w[0]];
      if (!(at(x - 1, y - 1) >>> 24) || (!(at(x - 2, y) >>> 24) && !(at(x, y - 2) >>> 24))) o.px[y * b.w + x] = r[Math.min(r.length - 1, w[1] + 1)];
      else if (!(at(x + 1, y + 1) >>> 24) || !(at(x + 2, y + 1) >>> 24)) o.px[y * b.w + x] = r[Math.max(0, w[1] - 1)];
    }
    return o;
  };
}

// Variante de color (élites): los tonos de las rampas dadas pasan a otra rampa conservando su luz.
// Los brillos (ojos, fuego) no cambian.
export function recolor(P, hex, frames, ramps, dark, light) {
  const lum = (c) => { const [r, g, b] = P.unpack(c); return 0.3 * r + 0.59 * g + 0.11 * b; };
  const D = hex(dark), L = hex(light), map = new Map();
  for (const r of ramps) {
    const cs = r.map((h) => P.col(hex(h))), ls = cs.map(lum), lo = Math.min(...ls), hi = Math.max(...ls);
    cs.forEach((c, i) => map.set(c, P.col(P.mix(D, L, hi > lo ? 0.15 + 0.85 * (ls[i] - lo) / (hi - lo) : 0.5))));
  }
  return frames.map((f) => { const o = new P.Buf(f.w, f.h); for (let i = 0; i < f.px.length; i++) o.px[i] = map.get(f.px[i]) ?? f.px[i]; return o; });
}
export const ELITE = { marcado: ['#101c3a', '#9ac0ff'], jefe: ['#3a2808', '#ffe080'] };

// Pierna que camina: el pie recorre una elipse (apoyado atrás, levantado al volver) y la rodilla sale por IK.
// ph: fase, stride: largo del paso, lift: altura del pie, bend: lado al que dobla la rodilla.
export function stepLeg(hip, ground, ph, { stride = 3, lift = 2, l1 = 5, l2 = 5, bend = -1, dx = 0 } = {}) {
  const s = Math.sin(ph), c = Math.cos(ph);
  const foot = [hip[0] + dx + s * stride, ground - Math.max(0, c) * lift];
  const [knee, f] = ik(hip, foot, l1, l2, bend);
  return { hip, knee, foot: f };
}
