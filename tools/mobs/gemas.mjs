// Gemas engarzables del Joyero pintadas con Codixel: cada una con su talla, facetada con la luz arriba a la
// izquierda. Tres cuadros por gema: menor, mayor y radiante (más grande y con destellos).
import { brush, lerp, TAU } from './comun.mjs';

const poly = (n, a0 = 0, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + (i / n) * TAU) * sx, Math.sin(a0 + (i / n) * TAU) * sy]);
// Contorno (radio 1) y paleta de oscuro a claro.
const TALLAS = {
  rubi: [poly(8, TAU / 16), ['#5a0610', '#9a1420', '#d82a30', '#ff6a58', '#ffc0b0']],
  topacio: [poly(6, 0), ['#6a4408', '#b07a10', '#f0b020', '#ffd860', '#fff6c0']],
  zafiro: [[[0, -1.1], [0.55, -0.35], [0.8, 0.3], [0.5, 0.85], [0, 1], [-0.5, 0.85], [-0.8, 0.3], [-0.55, -0.35]], ['#0a1a5a', '#1a3a9a', '#3070e0', '#70b0ff', '#d0f0ff']],
  esmeralda: [[[-0.45, -1], [0.45, -1], [0.75, -0.7], [0.75, 0.7], [0.45, 1], [-0.45, 1], [-0.75, 0.7], [-0.75, -0.7]], ['#04401e', '#0a7038', '#20a858', '#60e090', '#c8ffd8']],
  citrino: [[[-0.55, -0.85], [0.55, -0.85], [1, 0], [0.1, 1], [-0.1, 1], [-1, 0]], ['#6a2a04', '#b0500c', '#f08020', '#ffb050', '#ffe8b8']],
  amatista: [[[0, -1.1], [0.8, -0.3], [0.45, 1], [-0.45, 1], [-0.8, -0.3]], ['#2a0a4a', '#561a90', '#9040d8', '#c080ff', '#f0d8ff']],
  opalo: [poly(12, 0, 0.8, 1), ['#3a6a80', '#70b0b0', '#a8e8d8', '#e0c8f8', '#ffffff']],
  diamante: [[[-0.6, -0.8], [0.6, -0.8], [1, -0.25], [0, 1], [-1, -0.25]], ['#5a7090', '#90b0d0', '#c8e4f8', '#eef8ff', '#ffffff']],
};

export function gemas(P, hex) {
  const out = {};
  for (const [id, [pts, ramp]] of Object.entries(TALLAS)) {
    out[id] = [5.4, 7, 8.4].map((r, q) => {
      const g = brush(P, hex, 22, 22), c = 11;
      const at = ([x, y], k) => [c + x * r * k, c + y * r * k];
      // Facetas: del contorno a la mesa central, más claras cuanto más miran a la luz.
      pts.forEach((p, i) => {
        const n = pts[(i + 1) % pts.length], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2;
        const lum = (-mx * 0.6 - my * 0.8) / (Math.hypot(mx, my) || 1);
        g.poly([at(p, 1), at(n, 1), at(n, 0.5), at(p, 0.5)], ramp[Math.max(0, Math.min(3, Math.round(lerp(0, 3, (lum + 1) / 2))))]);
      });
      g.poly(pts.map((p) => at(p, 0.55)), ramp[2]);
      g.poly([at([-0.35, -0.35], 1), at([0.15, -0.4], 1), at([-0.3, 0.2], 1)], ramp[3]);
      if (id === 'opalo') for (const [x, y, k] of [[2, 1, '#ff9ac0'], [-1, 3, '#90c0ff'], [1, -3, '#fff0a0'], [3, -1, '#90ffb0']]) g.px(c + x, c + y, k);
      g.px(...at([-0.35, -0.4], 1), ramp[4]);
      if (q > 0) g.px(...at([-0.2, -0.5], 1), ramp[4]);
      if (q > 1) for (const [x, y, n] of [[17, 4, 2], [4, 16, 1]]) { g.line([x - n, y], [x + n, y], '#ffffff'); g.line([x, y - n], [x, y + n], '#ffffff'); }
      return g.b;
    });
  }
  return out;
}
