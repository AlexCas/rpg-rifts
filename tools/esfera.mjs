// Esfera de vida del celular pintada con Codixel (https://github.com/mankidev/codixel, MIT, copia en tools/vendor/codixel).
// Genera assets/esfera.png con todas las piezas; src/esfera.js las compone y las anima según la vida del jugador.
// Las medidas y el lugar de cada pieza en la hoja están en src/esfera.js (ESF), que comparten los dos archivos.
//  - líquido: 12 cuadros en bucle con remolinos y burbujas
//  - curación: 8 cuadros de chispas que suben por el líquido
//  - rastro, cristal y aro (normal y de peligro): 1 cuadro cada uno
//  - superficie: 12 cuadros en calma y 12 agitada, cada uno con su recorte de aire
//  - salpicadura: 8 cuadros, una sola vez al recibir daño
//  - arcos: vacío, dorado (experiencia), rastro y los de vida: verde, naranja y rojo
// Uso: node tools/esfera.mjs   (con --preview deja una muestra ampliada en /tmp/esfera-preview.png)
import { createRequire } from 'module';
import { writeFileSync } from 'fs';
import { ESF } from '../src/esfera.js';

const require = createRequire(import.meta.url);
const P = require('./vendor/codixel/pixel.js');
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cols = (list) => list.map((h) => P.col(hex(h)));
const TAU = Math.PI * 2;

const { S, R, STRIP, SPLASH, ARC, FRAMES, at } = ESF;
const C = R + 1; // centro de la esfera dentro de su cuadro
const LIQ = cols(['#2a0512', '#430918', '#5e0d20', '#7c1229', '#9a1832', '#b8223c', '#d8384c']);
const SURF = cols(['#a81c36', '#c82c42', '#e24a58', '#f47078']);
const FOAM = cols(['#ff9a9a', '#ffd0c8']);
const GLASS = cols(['#0b060d', '#120911', '#1b0c17', '#28101e']);
const RIM = cols(['#0d0910', '#4a0d1e', '#8a1a30', '#c83a4c', '#f0686e', '#ffb0a8']);
const HOT = cols(['#0d0910', '#8a1020', '#e02838', '#ff5a50', '#ffa080', '#ffe8c8']);
const GOLD = cols(['#7a4a14', '#b87a20', '#e0a832', '#ffd25a', '#fff0b0']);
const GREEN = cols(['#144a22', '#1f7a30', '#38b048', '#78e068', '#d8ffb8']);
const ORANGE = cols(['#6a2408', '#b04410', '#f07020', '#ff9c48', '#ffd8a0']);
const RED = cols(['#5a0c18', '#981a28', '#d03038', '#ff5a50', '#ffb0a0']);
const PALE = cols(['#8a5a58', '#c09088', '#f0d0c0', '#fff0e4', '#ffffff']);
const DARK = cols(['#0d0910', '#17111f', '#241c2e', '#3a2c48']);

const sheet = new P.Buf(ESF.W, ESF.H);
const paste = (b, [x, y]) => sheet.sprite(b, x, y);
// Recorre el interior de la esfera: d es la distancia al centro (0 a 1).
const sphere = (r, fn) => {
  const b = new P.Buf(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const nx = (x + 0.5 - C) / r, ny = (y + 0.5 - C) / r, d = Math.hypot(nx, ny);
    if (d <= 1) { const c = fn(x, y, nx, ny, d); if (c) b.pset(x, y, c); }
  }
  return b;
};

// ---------------- Líquido ----------------
const drops = (() => {
  const rnd = P.rng(21);
  return Array.from({ length: 26 }, () => ({ x: 14 + rnd() * (S - 18), y: 22 + rnd() * (S - 24), r: rnd() < 0.3 ? 2.6 : rnd() < 0.6 ? 1.6 : 0.8, o: rnd(), up: 10 + rnd() * 12 }));
})();
function liquid(i) {
  const ph = (i / FRAMES) * TAU, ox = Math.cos(ph) * 0.35, oy = Math.sin(ph) * 0.35;
  const b = sphere(R - 2, (x, y, nx, ny, d) => {
    // El ruido da una vuelta por cuadro para que el bucle no salte.
    const warp = P.fbm(x * 0.03 + ox, y * 0.03 + oy, 3, 5);
    const n = P.fbm(x * 0.022 + warp * 1.8 - oy, y * 0.05 + warp * 1.1 + ox, 4, 11);
    const light = P.clamp(1 - Math.hypot(nx + 0.45, ny + 0.55) * 0.8);
    const v = 0.3 + (n - 0.5) * 0.85 + light * 0.34 - d ** 6 * 0.2;
    return LIQ[P.ditherIndex(P.clamp(v, 0.01), LIQ.length, x, y, 0.4)];
  });
  for (const q of drops) {
    const t = (i / FRAMES + q.o) % 1, y = q.y - t * q.up, x = q.x + Math.sin(t * TAU + q.o * 9) * 1.2;
    const r = q.r * Math.min(1, t * 4);
    if (Math.hypot(x - C, y - C) > R - 6 || (t > 0.92 && q.r > 1)) continue;
    if (r > 1.5) { b.ring(x, y, r - 0.9, 0.9, SURF[2]); b.pset(x - 1.5, y - 1.5, FOAM[0]); } else b.pset(x, y, r > 1 ? SURF[3] : SURF[1]);
  }
  return b;
}
// Curación: chispas claras que suben y se apagan.
function heal(i) {
  const b = new P.Buf(S, S), rnd = P.rng(77);
  for (let k = 0; k < 34; k++) {
    const x0 = 8 + rnd() * (S - 12), y0 = 20 + rnd() * (S - 18), o = rnd(), big = rnd() < 0.35;
    const t = (i / 8 + o) % 1, x = x0 + Math.sin(t * TAU + o * 7) * 2, y = y0 - t * 30;
    if (Math.hypot(x - C, y - C) > R - 5) continue;
    const c = t < 0.6 ? P.col(hex('#fff0c0')) : t < 0.85 ? P.col(hex('#ffb088')) : SURF[3];
    b.pset(x, y, c);
    if (big && t < 0.75) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.pset(x + dx, y + dy, SURF[3]);
    b.pset(x, y + 2, SURF[2]);
  }
  return b;
}
// Rastro: la vida que se acaba de perder, que se escurre detrás del nivel.
const film = () => sphere(R - 2, (x, y, nx, ny, d) => {
  const n = P.fbm(x * 0.12, y * 0.03, 3, 31); // escurre en vertical
  return P.bt(x, y) < 0.35 + (n - 0.4) * 1.4 ? (d > 0.85 ? LIQ[4] : SURF[2]) : LIQ[3];
});

// ---------------- Cristal y aro ----------------
const glass = () => sphere(R - 1, (x, y, nx, ny, d) => {
  const v = 0.12 + d ** 5 * 0.75 + P.clamp(1 - Math.hypot(nx + 0.5, ny + 0.6) * 1.6) * 0.4;
  return GLASS[P.ditherIndex(P.clamp(v), GLASS.length, x, y, 0.5)];
});
function rim(pal, wide) {
  return sphere(R + 1, (x, y, nx, ny) => {
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - C), a = Math.atan2(y - C, x - C);
    // La luz viene de arriba a la izquierda.
    const lit = 0.5 + 0.5 * Math.cos(a + TAU * 0.375);
    if (d > R) return pal[0];
    if (d > R - 2) return pal[lit > 0.9 ? 5 : lit > 0.55 ? 4 : 3];
    if (d > R - 3) return pal[2];
    if (d > R - 5 - wide) return P.bt(x, y) < (wide ? 0.62 : 0.45) ? pal[wide ? 2 : 1] : 0;
    // Reflejo del cristal: media luna rota y un punto.
    const h = d / R, u = a + TAU * 0.375;
    if (h > 0.86 && h < 0.92 && ((u > -0.42 && u < 0.05) || (u > 0.12 && u < 0.2))) return P.bt(x, y) < 0.8 - Math.abs(u + 0.18) * 1.2 ? pal[5] : pal[4];
    if (h > 0.8 && h < 0.83 && u > -0.25 && u < -0.05) return P.bt(x, y) < 0.6 ? pal[4] : 0;
    return 0;
  });
}

// ---------------- Superficie ----------------
// back es el borde lejano y front el cercano; entre los dos se ve la superficie. El aire recorta el líquido.
const waves = (x, i, amp) => {
  const ph = (i / FRAMES) * TAU, m = STRIP / 2;
  const f = Math.sin(x * 0.075 + ph) * 1.3 + Math.sin(x * 0.17 - ph * 2) * 0.7, g = Math.sin(x * 0.06 - ph + 1) * 1.1 + Math.sin(x * 0.14 + ph) * 0.6;
  return { front: Math.round(m + 2 + f * amp), back: Math.round(m - 2 + g * amp) };
};
function surface(i, amp) {
  const air = new P.Buf(S, STRIP), top = new P.Buf(S, STRIP);
  for (let x = 0; x < S; x++) {
    const w = waves(x, i, amp), back = Math.min(w.back, w.front - 1);
    for (let y = 0; y < back; y++) air.pset(x, y, DARK[0]);
    for (let y = back; y < w.front; y++) {
      const n = P.fbm(x * 0.09 + Math.cos((i / FRAMES) * TAU) * 0.5, y * 0.5 + Math.sin((i / FRAMES) * TAU) * 0.5, 3, 41);
      top.pset(x, y, y === back ? SURF[1] : SURF[P.ditherIndex(P.clamp(0.25 + n * 0.7), SURF.length, x, y, 0.4)]);
    }
    top.pset(x, w.front, amp > 2 && P.hash(x >> 1, i, 3) < 0.4 ? FOAM[1] : P.hash(x >> 2, i >> 1, 4) < 0.3 ? FOAM[0] : SURF[3]);
    top.pset(x, w.front + 1, LIQ[5]);
    if (amp > 2 && P.hash(x, i, 6) < 0.12) top.pset(x, w.front + 2 + Math.floor(P.hash(x, i, 8) * 3), SURF[2]);
  }
  return [air, top];
}
function splash(i) {
  const b = new P.Buf(S, SPLASH), rnd = P.rng(5), t = (i + 0.6) / 8;
  for (let k = 0; k < 30; k++) {
    const x0 = 16 + rnd() * (S - 22), vx = (rnd() - 0.5) * 34, vy = 40 + rnd() * 78, big = rnd() < 0.4;
    const x = x0 + vx * t, y = SPLASH - 3 - vy * t + 118 * t * t;
    if (y > SPLASH - 1) continue;
    if (big && t < 0.6) { b.blob(x, y, 1.6, SURF[1]); b.pset(x - 1, y - 1, FOAM[0]); } else b.pset(x, y, SURF[2]);
    b.pset(x - vx * 0.02, y + (t < 0.35 ? 2 : -2), LIQ[5]); // cola de la gota
  }
  return b;
}

// ---------------- Arcos ----------------
// Dos arcos con las puntas redondeadas; el juego enciende los píxeles por ángulo.
function arcs(pal) {
  const b = new P.Buf(ARC.S, ARC.S);
  for (let y = 0; y < ARC.C; y++) for (let x = 0; x < ARC.S; x++) {
    const dx = ARC.C - x - 0.5, dy = ARC.C - y - 0.5, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
    for (const [r0, r1] of [ARC.life, ARC.xp]) {
      const mid = (r0 + r1) / 2, half = (r1 - r0) / 2;
      const ca = P.clamp(a, ARC.a0, ARC.a1), e = Math.hypot(dx - Math.cos(ca) * mid, dy - Math.sin(ca) * mid) - half;
      if (!pal) { // carcasa vacía
        if (e <= 2) b.pset(x, y, e > 1 ? DARK[0] : e > 0 ? DARK[3] : DARK[P.bt(x, y) < 0.25 ? 2 : 1]);
      } else if (e <= 0) {
        const u = (d - r0) / (r1 - r0); // 1 = borde de fuera, iluminado
        b.pset(x, y, pal[P.ditherIndex(P.clamp(0.1 + u * 0.72 + (P.noise(a * 26, u * 2, 3) - 0.5) * 0.25), 4, x, y, 0.4)]);
        if (u > 0.62 && u < 0.8 && P.hash(Math.floor(a * 40), 1, 9) < 0.55) b.pset(x, y, pal[4]);
      }
    }
  }
  return b;
}

for (let i = 0; i < FRAMES; i++) {
  paste(liquid(i), at.liquid(i));
  const calm = surface(i, 1), rough = surface(i, 2.6);
  paste(calm[0], at.air(0, i)); paste(calm[1], at.top(0, i));
  paste(rough[0], at.air(1, i)); paste(rough[1], at.top(1, i));
}
for (let i = 0; i < 8; i++) { paste(heal(i), at.heal(i)); paste(splash(i), at.splash(i)); }
paste(film(), at.film); paste(glass(), at.glass); paste(rim(RIM, 0), at.rim); paste(rim(HOT, 5), at.hot);
[null, GOLD, PALE, GREEN, ORANGE, RED].forEach((pal, i) => paste(arcs(pal), at.arc(i)));
writeFileSync(new URL('../assets/esfera.png', import.meta.url), P.png(sheet));
if (process.argv.includes('--preview')) writeFileSync('/tmp/esfera-preview.png', P.png(sheet));
console.log(`esfera.png listo (${ESF.W}x${ESF.H})`);
