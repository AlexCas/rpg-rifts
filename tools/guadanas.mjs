// Guadañas del Necromancer (arma de clase): un icono de 32x32 por rareza, pintado con Codixel.
// Salida: tools/ref/guadanas.png (cinco casillas en fila), que tools/items.py añade a assets/items.png.
// Uso: node tools/guadanas.mjs && python3 tools/items.py
import { createRequire } from 'module';
import { painter } from './clases.mjs';
import { scythe } from './necromancer.mjs';

const P = createRequire(import.meta.url)('./vendor/codixel/pixel.js');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const S = 32, OUTLINE = P.col([16, 10, 20]);
// m0-m2: lomo y hoja; g1-g4: filo y brillo; w1-w2: mango; b1: nudo.
const pal = (m0, m1, m2, g1, g2, g3, g4, w1, w2, b1) => ({ m0, m1, m2, g1, g2, g3, g4, w1, w2, b1 });
const RAREZAS = [
  pal('#2c2c32', '#4e5058', '#7a7c84', '#4e5058', '#a0a4ac', '#c8ccd0', '#e8e8e8', '#3e2c20', '#6a4c34', '#7a6a50'), // comun: hierro mellado
  pal('#182850', '#2c4c8c', '#5a86d0', '#2c5cb0', '#7ab4ff', '#b0d8ff', '#ffffff', '#2a2a40', '#50506e', '#8a94b0'), // magico: acero azul
  pal('#5a3a0c', '#94681c', '#d0a030', '#b88420', '#ffe070', '#fff0a8', '#ffffff', '#3a2416', '#7a5028', '#e0b040'), // raro: hoja dorada
  pal('#34104c', '#6a2494', '#a04cd0', '#8a30c0', '#f090ff', '#ffc8ff', '#ffffff', '#1e1428', '#46325c', '#d8ceac'), // mitico: hueso y violeta
  pal('#4a0814', '#98142a', '#d83040', '#c01c30', '#ff8a70', '#ffd0a0', '#ffffff', '#1a1016', '#4a2830', '#f4eed8'), // primigenio: filo de sangre
];

const sheet = new P.Buf(S * 5, S);
RAREZAS.forEach((c, r) => {
  const b = new P.Buf(S, S), g = painter(b, P, hex);
  const grip = [15.5, 17], ang = -0.55;
  const tip = scythe(g, grip, ang, { up: 13, down: 14, size: 1.12, glow: r > 1 ? 1 : 0, cols: c });
  const at = (a, n) => [grip[0] + Math.sin(ang) * a + Math.cos(ang) * n, grip[1] - Math.cos(ang) * a + Math.sin(ang) * n];
  if (r > 0) for (const a of [-7, -2]) g.line(at(a, -1), at(a, 1.5), c.b1); // anillas
  if (r > 1) g.blob(...at(-14, 0), 1.6, c.b1); // pomo
  if (r > 2) { const k = at(12.5, 0); g.blob(k[0], k[1], 3, c.b1); g.px(k[0] - 1, k[1], c.m0); g.px(k[0] + 1, k[1], c.m0); g.px(k[0], k[1] + 2, c.m0); } // calavera
  if (r > 3) for (const [x, y] of [[1, 3], [-2, 6], [2, 8]]) g.px(tip[0] + x, tip[1] + y, c.g2); // gotas
  // Se voltea (el mango sube hacia la derecha) y se contornea.
  const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && b.px[y * S + x] >>> 24;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = on(x, y) ? b.px[y * S + x] : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? OUTLINE : 0;
    sheet.px[y * sheet.w + r * S + (S - 1 - x)] = v;
  }
});
P.save(sheet, new URL('./ref/guadanas.png', import.meta.url).pathname);
console.log('tools/ref/guadanas.png');
