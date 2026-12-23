// Cayados del Druida (arma de clase): un icono de 32x32 por rareza, pintado con Codixel.
// Salida: tools/ref/cayados.png (cinco casillas en fila), que tools/items.py añade a assets/items.png.
// Uso: node tools/cayados.mjs && python3 tools/items.py
import { createRequire } from 'module';
import { painter } from './clases.mjs';
import { cayado } from './druida.mjs';

const P = createRequire(import.meta.url)('./vendor/codixel/pixel.js');
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const S = 32, OUTLINE = P.col([16, 10, 20]);
// w1-w3: madera; l2-l4: brotes; g1-g4: cristal; b: anillas.
const pal = (w1, w2, w3, l2, l3, l4, g1, g2, g3, g4, b) => ({ w1, w2, w3, l2, l3, l4, g1, g2, g3, g4, b });
const RAREZAS = [
  pal('#4c3322', '#735034', '#9c7348', '#5a5a34', '#7a7a44', '#9a9a5c', '#4e5058', '#80868c', '#b4bac0', '#e8e8e8', '#7a6a50'),
  pal('#3a3040', '#5e5068', '#887898', '#2c5a6a', '#4c8aa0', '#8ad0e0', '#2c5cb0', '#5a9aff', '#b0d8ff', '#ffffff', '#8a94b0'),
  pal('#5a3a1a', '#8a6028', '#c09040', '#417a34', '#66a542', '#a2d45c', '#b88420', '#ffd040', '#fff0a8', '#ffffff', '#e0b040'),
  pal('#2e1a38', '#503060', '#7c5090', '#4a2a7a', '#8a4cc0', '#d090ff', '#8a30c0', '#e070ff', '#ffc8ff', '#ffffff', '#d8ceac'),
  pal('#2a1614', '#5a2a24', '#904438', '#7a1a20', '#c03038', '#ff7a60', '#c01c30', '#ff5a50', '#ffd0a0', '#ffffff', '#f4eed8'),
];
const sheet = new P.Buf(S * 5, S);
RAREZAS.forEach((c, r) => {
  const b = new P.Buf(S, S), g = painter(b, P, hex), grip = [13.6, 18.4], ang = 0.72;
  cayado(g, grip, ang, { up: 5, down: 15, size: 1.15, glow: r > 2 ? 0.8 : 0, cols: c, leaf: r > 0 ? 1 : 0 });
  const at = (a, n) => [grip[0] + Math.sin(ang) * a + Math.cos(ang) * n, grip[1] - Math.cos(ang) * a + Math.sin(ang) * n];
  if (r > 0) for (const a of [-3, 1]) g.line(at(a, -1.4), at(a, 1.6), c.b);
  if (r > 1) g.blob(...at(-14, 0), 1.6, c.b);
  if (r > 2) { g.line(at(-6, 0), at(-7, -4), c.l3, 2); g.px(...at(-7, -4.6), c.l4); g.line(at(-9, 0), at(-9.6, 3.6), c.l3, 2); g.px(...at(-9.6, 4), c.l4); }
  if (r > 3) for (const [a, n] of [[17, -3], [18, 2], [12, -7], [11, 7]]) g.px(...at(a, n), c.g3);
  const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && b.px[y * S + x] >>> 24;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    sheet.px[y * sheet.w + r * S + x] = on(x, y) ? b.px[y * S + x] : on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? OUTLINE : 0;
  }
});
P.save(sheet, new URL('./ref/cayados.png', import.meta.url).pathname);
console.log('tools/ref/cayados.png');
