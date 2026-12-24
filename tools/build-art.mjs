// Generador de arte con Codixel (https://github.com/mankidev/codixel, MIT, copia en tools/vendor/codixel).
// Lee los sprites de src/sprites.js y produce assets/art.png + assets/art.json:
//  - Contorno selectivo (luz arriba a la izquierda) y luz de bordes en personajes, criaturas y objetos.
//  - Las seis clases pintadas en código desde sus hojas de referencia (tools/<clase>.mjs):
//    reposo y caminar de 8 cuadros y ataque de 6, a doble resolución que los sprites viejos.
//  - Efectos de habilidades hechos en código, cuadro por cuadro (fuego, hielo, acero, humo, polvo).
// Uso: node tools/build-art.mjs [--preview]   (con --preview guarda también assets/preview.png)
import { createRequire } from 'module';
import { writeFileSync, mkdirSync } from 'fs';
import { ART, K, SPRITE_NAMES, VARIANTS } from '../src/sprites.js';
import { azrakhar } from './azrakhar.mjs';
import { nyxara } from './nyxara.mjs';
import { morthis } from './morthis.mjs';
import { caballero, mandoble } from './caballero.mjs';
import { malakar } from './malakar.mjs';
import { juguetes, circo } from './juguetes.mjs';
import { arcanista } from './arcanista.mjs';
import { centinela } from './centinela.mjs';
import { gunner, efectosGunner } from './gunner.mjs';
import { monje } from './monje.mjs';
import { necromancer } from './necromancer.mjs';
import { druida } from './druida.mjs';
import { oso, lobo, bisonte } from './formas.mjs';
import { efectosDruida } from './efectos-druida.mjs';
import { efectosNecro, siluetas } from './efectos-necro.mjs';
import { artUltimates } from './ultimates.mjs';
import { esqueleto } from './mobs/esqueleto.mjs';
import { gnarlo, larva, tirador, cornupeta, heraldo } from './mobs/osario.mjs';
import { obrera, chispa, escupidor, mantis, reina } from './mobs/colmena.mjs';
import { ahogado, sanguijuela, sirena, cangrejo, leviatan } from './mobs/abismo.mjs';
import { herrero, encantadora, joyero } from './mobs/campamento.mjs';
import { excavador, ghoul, espectro, osgrim, RAMPAS_NECROPOLIS } from './mobs/necropolis.mjs';
import { reptador, feral, anima, sylvanor, RAMPAS_BOSQUE } from './mobs/bosque.mjs';
import { caminante, acechador, golem, yrmir, RAMPAS_HELADO } from './mobs/helado.mjs';
import { mascotas, huevos } from './mobs/mascotas.mjs';
import { biomas } from './mobs/biomas.mjs';
import { decor } from './mobs/decor.mjs';
import { horda } from './mobs/horda.mjs';
import { gemas } from './mobs/gemas.mjs';
import { recolor, ELITE } from './mobs/comun.mjs';

const require = createRequire(import.meta.url);
const P = require('./vendor/codixel/pixel.js');
const OUT = new URL('../assets/', import.meta.url);
mkdirSync(OUT, { recursive: true });
mkdirSync('/tmp/cx', { recursive: true });

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const KC = P.col(hex(K));

// ---------- Sprites base ----------
function fromRows(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length, b = new P.Buf(w, h);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && pal[ch]) b.px[y * w + x] = P.col(hex(pal[ch])); }));
  return b;
}
const solid = (b, x, y) => x >= 0 && y >= 0 && x < b.w && y < b.h && (b.px[y * b.w + x] >>> 24) > 0;

// Pone un sprite en un lienzo mayor, centrado en horizontal y apoyado abajo (así no cambia su anclaje en el juego).
function place(src, W, H) {
  const b = new P.Buf(W, H), ox = Math.floor((W - src.w) / 2), oy = H - src.h;
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.px[y * src.w + x]; if (c >>> 24) b.px[(y + oy) * W + x + ox] = c; }
  return b;
}

// Contorno selectivo + luz de bordes (método de Codixel): quita el contorno negro exterior,
// aclara hacia un tono cálido los píxeles que miran a la luz y vuelve a contornear en dos tonos.
const LIGHT = [255, 226, 180];
function polish(src, { lit = [96, 72, 118], rim = 0.3 } = {}) {
  const W = src.w, H = src.h, b = new P.Buf(W, H);
  b.px.set(src.px);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (src.px[i] !== KC) continue;
    if (!solid(src, x - 1, y) || !solid(src, x + 1, y) || !solid(src, x, y - 1) || !solid(src, x, y + 1)) b.px[i] = 0;
  }
  const r = new P.Buf(W, H);
  r.px.set(b.px);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = b.px[i];
    if (!(c >>> 24) || c === KC) continue;
    if (!solid(b, x - 1, y) || !solid(b, x, y - 1)) r.px[i] = P.col(P.mix(P.unpack(c), LIGHT, rim));
  }
  return P.crop(P.selout(r, lit, hex(K)), 1, 1, W, H);
}

const ease = P.ease;

// ---------- Efectos ----------
const ramp = (cols) => cols.map((c) => (typeof c === 'string' ? hex(c) : c));
const FIRE = ramp(['#2a0c10', '#7a1a10', '#c8401a', '#f08a2a', '#ffd060', '#fff4d0']);
const ICE = ramp(['#0e1a3a', '#1f4a8a', '#3a8ad0', '#7ad0f0', '#c8f4ff', '#ffffff']);
const STEEL = ramp(['#2a2638', '#5a5670', '#9a98b0', '#d8d8e8', '#ffffff']);
const DUST = ramp(['#3a2418', '#7a5030', '#b08048', '#e0b878', '#fff0c8']);
const SHADOW = ramp(['#120a1c', '#2e1a48', '#5a3a8a', '#9a70d0', '#e0c8ff']);
const HOLY = ramp(['#3a2408', '#8a5a10', '#d09020', '#ffd060', '#fff0b0', '#ffffff']);
const HEAL = ramp(['#0a3a1a', '#1a8a3a', '#40d060', '#a0ff90', '#f0fff0']);

// Valor por píxel + ruido que se mueve + corte + bandas de color con trama solo en los bordes (sección 4 de Codixel).
function fieldFrame(W, H, fn, cols, { dither = 0.4, alpha, fade = 1, cut = 0 } = {}) {
  const b = new P.Buf(W, H), pal = cols.map(P.col), n = pal.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = fn(x + 0.5 - W / 2, y + 0.5 - H / 2, x, y);
    if (v <= cut || P.bt(x, y) >= fade) continue;
    const k = P.ditherIndex(P.clamp(v), n, x, y, dither);
    b.px[y * W + x] = alpha ? (((Math.round(alpha[k] * 255) << 24) | (pal[k] & 0xffffff)) >>> 0) : pal[k];
  }
  return b;
}
const fbm = (x, y, oct = 3, seed = 1) => P.fbm(x, y, oct, seed);

// Explosión de fuego vista desde arriba: frente que se expande, núcleo que se apaga y lenguas de fuego.
function burst(R, frames, cols, { seed = 3, tongues = 0.5, hollow = 0.55, smoke = null } = {}) {
  const W = R * 2 + 4, out = [];
  for (let i = 0; i < frames; i++) {
    const u = (i + 1) / frames, r = R * ease.out(Math.min(1, 0.25 + u * 1.5)), heat = 1 - 0.55 * ease.quad(u);
    const fade = 1 - P.clamp((u - 0.45) / 0.55);
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const n = fbm(Math.cos(a) * 2.2 + u * 3, Math.sin(a) * 2.2 + d * 0.08 - u * 2, 3, seed);
      const edge = r * (0.82 + tongues * 0.4 * (n - 0.5) * 2);
      if (d > edge) return 0;
      const front = 1 - Math.abs(d - edge * 0.8) / (edge * 0.5);
      const core = (1 - d / Math.max(1, edge)) * (1 - u * hollow * 1.6);
      let v = Math.max(front * 0.95, core) * heat + (n - 0.5) * 0.5;
      return v;
    }, cols, { fade, cut: 0.12 + 0.25 * u }));
  }
  return out;
}

// Llama pequeña en bucle (suelo ardiendo, criaturas en llamas).
function flameLoop(W, H, frames, cols, opt = {}) {
  const fl = new P.Flame({ height: H * 0.78, width: W * 0.32, cols, swayAmp: 2, bits: 0.6, seed: 4, ...opt });
  const out = [];
  for (let i = 0; i < frames * 3; i++) {
    const b = new P.Buf(W, H);
    fl.draw(b, W / 2, H - 1, i * 0.09);
    if (i >= frames * 2) out.push(b);
  }
  return out;
}

// Meteoro cayendo: roca con cola de fuego hacia arriba.
function meteorFall(frames) {
  const W = 22, H = 40, fl = new P.Flame({ height: 30, width: 7, cols: FIRE, swayAmp: 3, bits: 0.8, seed: 7, speed: 5 }), out = [];
  for (let i = 0; i < frames * 3; i++) {
    const b = new P.Buf(W, H);
    fl.draw(b, W / 2, H - 6, i * 0.1);
    b.blob(W / 2, H - 6, 4.5, hex('#3a1a14'), 1, 0);
    b.blob(W / 2 - 1, H - 7, 3, hex('#7a3a1a'), 1, 0);
    b.pset(W / 2 - 2, H - 8, hex('#ffb060'));
    if (i >= frames * 2) out.push(b);
  }
  return out;
}

// Anillo de escarcha: onda que se expande con cristales que brotan del borde.
function iceNova(R, frames) {
  const W = R * 2 + 4, out = [], spikes = 14;
  for (let i = 0; i < frames; i++) {
    const u = i / (frames - 1), r = R * ease.out(Math.min(1, u * 1.5)), fade = 1 - P.clamp((u - 0.55) / 0.45);
    const b = fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const n = fbm(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + d * 0.05, 3, 11);
      const band = 1 - Math.abs(d - r) / (4 + 6 * (1 - u));
      const frost = d < r && n > 0.55 ? (0.35 + 0.6 * (n - 0.55)) * (d / Math.max(1, r)) : 0;
      return Math.max(band * (0.75 + 0.4 * n), frost);
    }, ICE, { fade, cut: 0.3 });
    // Cristales: rombos que crecen desde el borde hacia afuera.
    const len = 5 + 7 * ease.out(Math.min(1, u * 2)) * fade;
    for (let s = 0; s < spikes; s++) {
      const a = (s / spikes) * Math.PI * 2 + (s % 2) * 0.12, l = len * (s % 3 === 0 ? 1.4 : 1);
      if (fade <= 0.05) break;
      for (let t = 0; t <= l; t += 0.5) {
        const wdt = Math.max(0, 1.6 * (1 - Math.abs(t / l - 0.4) / 0.6));
        const cx = W / 2 + Math.cos(a) * (r - 2 + t), cy = W / 2 + Math.sin(a) * (r - 2 + t);
        const col = t > l * 0.7 ? ICE[5] : t > l * 0.35 ? ICE[4] : ICE[3];
        for (let o = -wdt; o <= wdt; o += 0.5) b.pset(cx - Math.sin(a) * o, cy + Math.cos(a) * o, col);
      }
    }
    out.push(b);
  }
  return out;
}

// Torbellino de acero: dos estelas curvas que giran.
function steelWhirl(R, frames) {
  const W = R * 2 + 4, out = [];
  for (let i = 0; i < frames; i++) {
    const u = i / frames, rot = u * Math.PI * 2;
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy);
      if (d > R || d < R * 0.45) return 0;
      let a = Math.atan2(dy, dx) - rot;
      a = ((a % Math.PI) + Math.PI) % Math.PI; // dos estelas
      const trail = 1 - a / (Math.PI * 0.85);
      if (trail <= 0) return 0;
      const ring = 1 - Math.abs(d - R * 0.8) / (R * 0.28);
      const n = fbm(d * 0.15, a * 2, 2, 5);
      return ring * Math.pow(trail, 1.2) + (n - 0.5) * 0.25;
    }, STEEL, { cut: 0.28 }));
  }
  return out;
}

// Humo que sale y se disipa (muerte de criaturas, Paso del Velo).
function puff(R, frames, cols, seed = 2) {
  const W = R * 2 + 2, out = [], alpha = [0.35, 0.55, 0.75, 0.85, 0.9];
  for (let i = 0; i < frames; i++) {
    const u = i / (frames - 1), r = R * (0.45 + 0.55 * ease.out(u)), dens = 1 - u;
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy + u * 3);
      const n = fbm(dx * 0.2 + seed, dy * 0.2 - u * 2.5, 3, seed);
      return ((1 - d / r) * 1.2 + (n - 0.5) * 0.9) * dens;
    }, cols, { alpha }));
  }
  return out;
}

// Destellos de curación que suben.
function healRise(frames) {
  const W = 24, H = 30, out = [];
  for (let i = 0; i < frames; i++) {
    const b = new P.Buf(W, H), u = i / frames;
    for (let k = 0; k < 9; k++) {
      const rr = P.rng(k * 31 + 5), x = 3 + rr() * (W - 6), ph = (u + rr()) % 1, y = H - 2 - ph * (H - 4);
      const c = ph < 0.3 ? HEAL[4] : ph < 0.7 ? HEAL[3] : HEAL[2];
      b.pset(x, y, c); if (ph < 0.6) { b.pset(x - 1, y, HEAL[2]); b.pset(x + 1, y, HEAL[2]); b.pset(x, y - 1, HEAL[2]); b.pset(x, y + 1, HEAL[2]); }
    }
    out.push(b);
  }
  return out;
}

// Saeta: orbe con núcleo blanco y halo en bandas.
function orb(R, frames, cols) {
  const W = R * 2 + 2, out = [];
  for (let i = 0; i < frames; i++) {
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy), n = fbm(dx * 0.4 + i, dy * 0.4 - i * 0.7, 2, 9);
      return 1.05 - d / R + (n - 0.5) * 0.35;
    }, cols));
  }
  return out;
}


// ---------- Efectos de los antiguos (Asalto) ----------
const CRIMSON = ramp(['#1a0608', '#5a0c12', '#a01a1a', '#e0402a', '#ff8a4a', '#ffe0b0']);
const VIOLET = ramp(['#140a24', '#3a1a6a', '#7a30c0', '#c060ff', '#f0b0ff', '#ffffff']);
const PINK = ramp(['#2a0a1c', '#6a1a48', '#c03a8a', '#ff70c0', '#ffc0e8', '#ffffff']);
const VENOM = ramp(['#06140a', '#123a1a', '#1f7a30', '#40c050', '#9dffb0', '#f0fff0']);
const GOLD = ramp(['#2a1a06', '#7a5010', '#d09020', '#ffd060', '#fff0b0', '#ffffff']);
const COLD = ramp(['#0a1a2a', '#1a4a7a', '#3a8ad0', '#7fe8ff', '#d0faff', '#ffffff']);
const BLUE = ramp(['#0a1238', '#1a3a9a', '#3a6aff', '#7aa8ff', '#d0e0ff', '#ffffff']);
const RED = ramp(['#200608', '#6a1010', '#c02020', '#ff4a3a', '#ffb0a0', '#ffffff']);
const GREEN = ramp(['#06200c', '#10601e', '#20b040', '#60ff7a', '#c8ffd0', '#ffffff']);
const WHITE = ramp(['#2a2a3a', '#6a6a8a', '#a8a8c8', '#e0e0f0', '#ffffff']);

// Tajo en media luna que barre el arco (mira a la derecha; el juego lo gira). arc en radianes.
function crescent(R, frames, cols, arc, { thick = 0.32, seed = 6 } = {}) {
  const W = R * 2 + 4, out = [];
  for (let i = 0; i < frames; i++) {
    const u = (i + 1) / frames, head = -arc / 2 + arc * Math.min(1, u * 1.5), fade = 1 - P.clamp((u - 0.55) / 0.45);
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (a < -arc / 2 - 0.05 || a > head) return 0;
      const behind = (head - a) / arc; // 0 en la punta, 1 al principio
      const band = R * thick * (1 - 0.45 * behind);
      const rr = R * (0.86 - 0.08 * behind);
      const t = 1 - Math.abs(d - rr) / Math.max(1, band);
      if (t <= 0) return 0;
      const n = fbm(a * 3 + u * 4, d * 0.12, 2, seed);
      return (Math.sqrt(t) * (1.1 - 0.5 * behind) + (n - 0.5) * 0.3) * (0.45 + 0.55 * fade);
    }, cols, { cut: 0.12 + 0.3 * (1 - fade) }));
  }
  return out;
}

// Onda de choque: anillo que se expande con chispas.
function shock(R, frames, cols, seed = 4) {
  const W = R * 2 + 4, out = [];
  for (let i = 0; i < frames; i++) {
    const u = i / (frames - 1), r = R * (0.35 + 0.65 * ease.out(Math.min(1, u * 1.4))), fade = 1 - P.clamp((u - 0.4) / 0.6);
    const b = fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const n = fbm(Math.cos(a) * 2.5 + seed, Math.sin(a) * 2.5 + u * 2, 3, seed);
      const band = 1 - Math.abs(d - r) / (2 + 4 * (1 - u));
      return band * (0.7 + 0.5 * n) * (0.35 + 0.65 * fade);
    }, cols, { cut: 0.25 });
    const rnd = P.rng(seed * 7 + i);
    for (let k = 0; k < 10 * fade; k++) {
      const a = rnd() * Math.PI * 2, d = r + (rnd() - 0.3) * 5;
      b.pset(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, cols[cols.length - 1]);
    }
    out.push(b);
  }
  return out;
}

// Rayo que cae: zigzag con ramas, más brillante al principio. Anclado abajo.
function lightning(W, H, frames, cols, seed = 5) {
  const out = [];
  for (let i = 0; i < frames; i++) {
    const b = new P.Buf(W, H), rnd = P.rng(seed + i * 13), k = 1 - i / frames;
    let x = W / 2 + (rnd() - 0.5) * 6, y = 0;
    const pts = [[x, y]];
    while (y < H - 2) { y += 4 + rnd() * 5; x = P.clamp((x + (rnd() - 0.5) * 8 - W / 2) / W + 0.5) * W; x = Math.max(3, Math.min(W - 4, x)); pts.push([x, Math.min(H - 2, y)]); }
    pts[pts.length - 1][0] = W / 2;
    const core = cols[cols.length - 1], mid = cols[cols.length - 2], glow = cols[cols.length - 3];
    for (let j = 1; j < pts.length; j++) {
      const [x0, y0] = pts[j - 1], [x1, y1] = pts[j];
      if (k > 0.3) b.line(x0, y0, x1, y1, glow, 3);
      b.line(x0, y0, x1, y1, k > 0.5 ? mid : glow, 2);
      if (k > 0.4) b.line(x0, y0, x1, y1, core, 1);
      if (rnd() < 0.25 && k > 0.5) { const bx = x1 + (rnd() - 0.5) * 12, by = y1 + 4 + rnd() * 6; b.line(x1, y1, bx, by, mid, 1); }
    }
    // Destello en el suelo.
    b.blob(W / 2, H - 3, 3 + 3 * k, cols[cols.length - 2], 1, 0, 0.5);
    b.blob(W / 2, H - 3, 1.5 + 2 * k, core, 1, 0, 0.5);
    out.push(b);
  }
  return out;
}

// Estela de embestida: llamarada alargada que se afina hacia atrás (mira a la derecha).
function streak(L, H, frames, cols, seed = 12) {
  const out = [];
  for (let i = 0; i < frames; i++) {
    const u = i / (frames - 1), fade = 1 - u;
    out.push(fieldFrame(L, H, (dx, dy, x) => {
      const t = x / L; // 0 atrás, 1 delante
      const half = (H / 2) * (0.25 + 0.75 * Math.pow(t, 0.7)) * (1 - 0.3 * u);
      const n = fbm(x * 0.15 - u * 3, dy * 0.4, 3, seed);
      const v = 1 - Math.abs(dy) / Math.max(0.5, half);
      if (v <= 0) return 0;
      return (v * (0.35 + 0.75 * t) + (n - 0.5) * 0.6) * (0.35 + 0.65 * fade);
    }, cols, { cut: 0.2 + 0.25 * u }));
  }
  return out;
}

// Calavera envuelta en fuego verde (muro de Morthis): llama que sube y calavera delante.
function skullFire(frames) {
  const W = 14, H = 18, out = [];
  const fl = new P.Flame({ height: 15, width: 5, cols: VENOM.slice(1), swayAmp: 1.5, bits: 0.7, seed: 19, speed: 4 });
  for (let i = 0; i < frames * 3; i++) {
    const b = new P.Buf(W, H);
    fl.draw(b, W / 2, H - 2, i * 0.11);
    if (i < frames * 2) continue;
    b.blob(W / 2, H - 6, 3.6, hex('#c8f0c0'), 1, 0);
    b.blob(W / 2, H - 4, 2.4, hex('#a0d8a0'), 1, 0);
    b.pset(W / 2 - 1.5, H - 6, hex('#0a2010')); b.pset(W / 2 + 1.5, H - 6, hex('#0a2010'));
    b.pset(W / 2 - 1.5, H - 7, hex('#3aff6a')); b.pset(W / 2 + 1.5, H - 7, hex('#3aff6a'));
    b.pset(W / 2, H - 3, hex('#0a2010'));
    out.push(b);
  }
  return out;
}

// Charco de veneno que burbujea (bucle). Visto desde arriba, achatado.
function venomPool(R, frames) {
  const W = R * 2 + 2, H = Math.round(R * 1.5) + 2, out = [];
  for (let i = 0; i < frames; i++) {
    const u = i / frames;
    const b = fieldFrame(W, H, (dx, dy) => {
      const d = Math.hypot(dx, dy / 0.75), a = Math.atan2(dy, dx);
      const n = fbm(dx * 0.18 + Math.cos(u * Math.PI * 2) * 0.6, dy * 0.22 + Math.sin(u * Math.PI * 2) * 0.6, 3, 17);
      const edge = R * (0.82 + 0.16 * fbm(Math.cos(a) * 2, Math.sin(a) * 2, 2, 3));
      if (d > edge) return 0;
      const rim = 1 - Math.abs(d - edge * 0.9) / (edge * 0.18);
      return Math.max(0.3 + 0.35 * n, rim * 0.8);
    }, VENOM, { dither: 0.5 });
    const rnd = P.rng(29);
    for (let k = 0; k < 7; k++) {
      const bx = W / 2 + (rnd() - 0.5) * R * 1.2, by = H / 2 + (rnd() - 0.5) * R * 0.8, ph = (u + rnd()) % 1;
      const rr = 0.8 + ph * 2.4;
      if (ph < 0.85) b.ring(bx, by, rr, 1, VENOM[ph < 0.5 ? 4 : 3]);
      else b.blob(bx, by, 1, VENOM[5], 1, 0);
    }
    out.push(b);
  }
  return out;
}

// Tramo de haz que se repite a lo largo (láseres de jaulas y magos).
function beamStrip(L, H, frames, cols) {
  const out = [];
  for (let i = 0; i < frames; i++) {
    out.push(fieldFrame(L, H, (dx, dy, x) => {
      const ph = (x / L + i / frames) * Math.PI * 2;
      const wob = Math.sin(ph * 2) * 0.8 + Math.sin(ph * 3 + 1) * 0.5;
      const t = 1 - Math.abs(dy - wob) / (H * 0.5);
      return t * (0.85 + 0.2 * Math.sin(ph * 4));
    }, cols, { cut: 0.15 }));
  }
  return out;
}

// Ojo que se abre (miedo de Morthis).
function eyeOpen(frames) {
  const W = 26, H = 16, out = [];
  for (let i = 0; i < frames; i++) {
    const o = ease.out(Math.min(1, (i + 0.5) / (frames - 1))), b = new P.Buf(W, H);
    b.blob(W / 2, H / 2, 11, VENOM[1], 1, 0, 0.6 * o + 0.06);
    b.ring(W / 2, H / 2, 11, 1, VENOM[3], 1, 0.6 * o + 0.06);
    if (o > 0.3) {
      b.blob(W / 2, H / 2, 4.5 * o, VENOM[4], 1, 0);
      b.blob(W / 2, H / 2, 2.5 * o, VENOM[5], 1, 0);
      b.rect(W / 2 - 0.5, H / 2 - 3 * o, W / 2 + 0.5, H / 2 + 3 * o, hex('#020604'));
    }
    out.push(b);
  }
  return out;
}

// Círculo de runas que gira (áreas de color).
function runeCircle(R, frames, cols) {
  const W = R * 2 + 4, out = [];
  for (let i = 0; i < frames; i++) {
    const rot = (i / frames) * (Math.PI * 2) / 8;
    out.push(fieldFrame(W, W, (dx, dy) => {
      const d = Math.hypot(dx, dy);
      if (d > R) return 0;
      const a = Math.atan2(dy, dx) - rot;
      const outer = 1 - Math.abs(d - R * 0.92) / 1.6;
      const inner = 1 - Math.abs(d - R * 0.62) / 1.2;
      const runes = d > R * 0.68 && d < R * 0.86 && ((a / (Math.PI * 2 / 8)) % 1 + 1) % 1 < 0.35 ? 0.75 : 0;
      const fill = 0.28 + 0.12 * fbm(dx * 0.15 + i * 0.3, dy * 0.15, 2, 8) - 0.1 * (d / R);
      return Math.max(outer, inner * 0.85, runes, fill);
    }, cols, { cut: 0.2, dither: 0.5 }));
  }
  return out;
}

// ---------- Bestiarios, NPC y campamento (tools/mobs) ----------
// Cada criatura pintada desde su hoja de referencia: idle, walk y attack (los jefes, también cast).
// Se guardan como ma_<sprite>_<animación>; los élites (marcado, jefe) son la misma pintura recoloreada.
// rampas: tonos del cuerpo que cambian de color en los élites (los brillos se quedan).
const MOBS = {
  grunt: [gnarlo, [['#170f0b', '#2e1e14', '#4a3020', '#6a4630', '#8e6444', '#b48a60']]],
  swarm: [larva],
  archer: [tirador, [['#4a4436', '#8a8268', '#c4bc98', '#ece6c8'], ['#0e0c10', '#1e1a20', '#302a32', '#463e46']]],
  brute: [cornupeta, [['#140a1c', '#261434', '#3e2254', '#5a3478', '#7a4c9c', '#a070c0']]],
  guardian: [heraldo],
  escarabajo: [obrera, [['#0c0a0c', '#1a1618', '#2a2426', '#3e3634', '#564a44', '#74645a']]],
  chispa: [chispa],
  escupidor: [escupidor, [['#0c0a0c', '#1a1618', '#2a2426', '#3e3634', '#564a44', '#74645a']]],
  mantis: [mantis, [['#0c0a0c', '#1a1618', '#2a2426', '#3e3634', '#564a44', '#74645a']]],
  reina: [reina],
  ahogado: [ahogado, [['#0e1a1a', '#1c3030', '#2c4a46', '#3e6660', '#56847a', '#78a89a']]],
  sanguijuela: [sanguijuela],
  sirena: [sirena, [['#0e1a1a', '#1c3030', '#2c4a46', '#3e6660', '#56847a', '#78a89a']]],
  cangrejo: [cangrejo, [['#16100c', '#3a3024', '#6a5a40', '#9a8660', '#c8b488']]],
  leviatan: [leviatan],
  excavador: [excavador, RAMPAS_NECROPOLIS.excavador],
  ghoul: [ghoul, RAMPAS_NECROPOLIS.ghoul],
  espectro: [espectro, RAMPAS_NECROPOLIS.espectro],
  osgrim: [osgrim],
  reptador: [reptador, RAMPAS_BOSQUE.corteza],
  feral: [feral, RAMPAS_BOSQUE.corteza],
  anima: [anima, RAMPAS_BOSQUE.corteza],
  sylvanor: [sylvanor],
  caminante: [caminante, RAMPAS_HELADO.caminante],
  acechador: [acechador, RAMPAS_HELADO.acechador],
  golem: [golem, RAMPAS_HELADO.golem],
  yrmir: [yrmir],
  herrero: [herrero],
  encantadora: [encantadora],
  joyero: [joyero],
  esqueleto: [esqueleto],
};
const MOB_LIT = [70, 54, 80];
const mobEntries = {};
for (const [spr, [paint, ramps]] of Object.entries(MOBS)) {
  const anims = paint(P, hex), sheet = [];
  const put = (name, k, fr) => { mobEntries[`ma_${name}_${k}`] = fr.map((f) => polish(f, { lit: MOB_LIT, rim: 0.2 })); };
  for (const [k, fr] of Object.entries(anims)) {
    put(spr, k, fr);
    mobEntries[`ma_${spr}_${k}`].forEach((f, i) => sheet.push({ buf: f, label: i ? '' : k.toUpperCase(), scale: 5 }));
    if (ramps) for (const [v, [dk, lt]] of Object.entries(ELITE)) put(`${spr}_${v}`, k, recolor(P, hex, fr, ramps, dk, lt));
  }
  P.save(P.sheet(sheet, { cols: 8, gap: 6 }), `/tmp/cx/prev-${spr}.png`);
}
// Decorado del campamento y de los biomas del Atlas: cp_<nombre>. Las baldosas (t_) no llevan contorno.
const campEntries = {}, biomeArt = { ...biomas(P, hex), ...huevos(P, hex) };
for (const [k, fr] of Object.entries({ ...decor(P, hex), ...biomeArt })) campEntries[`cp_${k}`] = k.startsWith('t_') ? fr : fr.map((f) => polish(f, { lit: MOB_LIT, rim: 0.16 }));
P.save(P.sheet(Object.keys(biomeArt).flatMap((k) => campEntries[`cp_${k}`].map((f, i) => ({ buf: f, label: i ? '' : k, scale: 3 }))), { cols: 12, gap: 6 }), '/tmp/cx/prev-biomas.png');
// Mascotas: pet_<especie>_<animación>.
const petEntries = {}, petSheet = [];
for (const [spr, anims] of Object.entries(mascotas(P, hex))) for (const [k, fr] of Object.entries(anims)) {
  petEntries[`pet_${spr}_${k}`] = fr.map((f) => polish(f, { lit: MOB_LIT, rim: 0.2 }));
  petEntries[`pet_${spr}_${k}`].forEach((f, i) => petSheet.push({ buf: f, label: i ? '' : `${spr} ${k}`, scale: 4 }));
}
P.save(P.sheet(petSheet, { cols: 10, gap: 6 }), '/tmp/cx/prev-mascotas.png');
// Objetos e iconos de la Horda sin fin: hd_<nombre>.
const hordeEntries = {};
for (const [k, fr] of Object.entries(horda(P, hex))) hordeEntries[`hd_${k}`] = fr.map((f) => polish(f, { lit: MOB_LIT, rim: 0.16 }));
// Gemas engarzables del Joyero: hd_gema_<nombre>, con un cuadro por calidad.
for (const [k, fr] of Object.entries(gemas(P, hex))) hordeEntries[`hd_gema_${k}`] = fr.map((f) => polish(f, { lit: MOB_LIT, rim: 0.1 }));
P.save(P.sheet(Object.entries(hordeEntries).flatMap(([k, fr]) => fr.map((f, i) => ({ buf: f, label: i ? '' : k.slice(3), scale: 5 }))), { cols: 6, gap: 6 }), '/tmp/cx/prev-horda.png');

// ---------- Atlas ----------
const entries = {}; // nombre -> lista de Buf del mismo tamaño
for (const k of SPRITE_NAMES) entries[k] = ART[k].frames.map((f) => polish(fromRows(f, ART[k].pal), ['player', 'centinela', 'gunner', 'monje', 'necromancer', 'druida'].includes(k) ? {} : { lit: [70, 54, 80], rim: 0.22 }));
for (const [k, [base, pal]] of Object.entries(VARIANTS)) entries[k] = ART[base].frames.map((f) => polish(fromRows(f, { ...ART[base].pal, ...pal }), { lit: [70, 54, 80], rim: 0.22 }));
// Clases: cada una con su propio pintor. Se dibujan a escala 2 en el juego (los sprites viejos van a 3).
for (const [c, paint] of [['player', arcanista], ['centinela', centinela], ['gunner', gunner], ['monje', monje], ['necromancer', necromancer],
  ['druida', druida], ['oso', oso], ['lobo', lobo], ['bisonte', bisonte]]) { // el Druida y sus formas animales
  const anims = paint(P, hex), sheet = [];
  for (const [k, fr] of Object.entries(anims)) {
    entries[`${c}_${k}`] = fr.map((f) => polish(f, { rim: 0.22 }));
    entries[`${c}_${k}`].forEach((f, i) => sheet.push({ buf: f, label: i ? '' : k.toUpperCase(), scale: 5 }));
  }
  P.save(P.sheet(sheet, { cols: 8, gap: 6 }), `/tmp/cx/prev-${c}.png`);
}
entries.fx_fire = burst(34, 9, FIRE, { seed: 3 });
entries.fx_comet = burst(16, 7, FIRE, { seed: 8 });
entries.fx_meteor = meteorFall(4);
entries.fx_flame = flameLoop(12, 20, 6, FIRE);
entries.fx_ice = iceNova(52, 9);
entries.fx_whirl = steelWhirl(40, 8);
entries.fx_dust = burst(58, 8, DUST, { seed: 5, tongues: 0.8, hollow: 0.9 });
entries.fx_puff = puff(11, 7, SHADOW);
entries.fx_dash = puff(9, 6, SHADOW, 6);
entries.fx_heal = healRise(8);
entries.fx_bolt = orb(5, 4, ramp(['#1a3a6a', '#3a7ad0', '#8fd8ff', '#e8fdff']));
entries.fx_bolt_ice = orb(5, 4, ICE.slice(2));
entries.fx_shard = orb(3, 2, ICE.slice(3));
entries.fx_bullet = orb(3, 3, ramp(['#8a5a10', '#ffb030', '#fff0a0', '#ffffff']));
entries.fx_muzzle = burst(7, 4, ramp(['#7a3a10', '#ff9a30', '#ffe080', '#ffffff']), { seed: 12, tongues: 0.9, hollow: 0.2 });
entries.fx_holy = burst(40, 8, HOLY, { seed: 21, tongues: 0.6, hollow: 0.85 });
entries.fx_spark = burst(8, 4, HOLY, { seed: 23, tongues: 0.9, hollow: 0.4 });
entries.fx_impact = burst(8, 5, DUST, { seed: 14, tongues: 0.9, hollow: 0.7 });
// Necromancer: pozo, mano esquelética, estallido de huesos, medialunas, sombras y vida robada.
for (const [k, fr] of Object.entries(efectosNecro(P, hex, { ramp, fieldFrame, burst, crescent, polish }))) entries[`fx_${k}`] = fr;
entries.fx_sombra = siluetas(P, hex, entries.necromancer_walk[2]);
P.save(P.sheet(['pit', 'bonehand', 'boneburst', 'nreap', 'nspin', 'nwave', 'shade', 'sombra', 'lifemote'].flatMap((k) => entries[`fx_${k}`].map((f, i) => ({ buf: f, label: i ? '' : k, scale: 3 }))), { cols: 10, gap: 4 }), '/tmp/cx/prev-necrofx.png');
// Pistolero: fogonazo de la escopeta y granada.
for (const [k, fr] of Object.entries(efectosGunner(P, hex, { ramp, fieldFrame, polish }))) entries[`fx_${k}`] = fr;
// Druida: raíces, pozo, espíritus del bosque y los golpes de cada animal.
const druidFx = efectosDruida(P, hex, { ramp, fieldFrame, burst, crescent, orb, polish });
for (const [k, fr] of Object.entries(druidFx)) entries[`fx_${k}`] = fr;
P.save(P.sheet(Object.entries(druidFx).flatMap(([k, fr]) => fr.map((f, i) => ({ buf: f, label: i ? '' : k, scale: 2 }))), { cols: 10, gap: 4 }), '/tmp/cx/prev-druidafx.png');
// Ultimates de las seis clases.
const ultFx = artUltimates(P, hex, { ramp, fieldFrame, burst, polish }, { idle: entries.monje_idle, attack: entries.monje_attack });
for (const [k, fr] of Object.entries(ultFx)) entries[`fx_${k}`] = fr;
P.save(P.sheet(Object.entries(ultFx).flatMap(([k, fr]) => fr.map((f, i) => ({ buf: f, label: i ? '' : k, scale: 2 }))), { cols: 10, gap: 4 }), '/tmp/cx/prev-ultimates.png');
// Antiguos
// Azrakhar pintado con Codixel (hoja de referencia): reposo, vuelo, brazos en alto y embestida de perfil.
// Nyxara, Morthis, Draventh (con su mandoble flotante) y Malakar igual, cada uno desde su propia hoja de referencia.
for (const [spr, paint, lit] of [['demonio', azrakhar, [70, 40, 50]], ['sucubo', nyxara, [70, 36, 64]], ['necro', morthis, [40, 60, 50]], ['caballero', caballero, [50, 60, 90]], ['mandoble', mandoble, [50, 60, 90]], ['malakar', malakar, [80, 36, 44]]]) {
  const anims = paint(P, hex), pol = (f) => polish(f, { lit, rim: 0.18 });
  const sheet = [];
  for (const [k, fr] of Object.entries(anims)) {
    entries[`ba_${spr}_${k}`] = fr.map(pol);
    entries[`ba_${spr}_${k}`].forEach((f, i) => sheet.push({ buf: f, label: i ? '' : k.toUpperCase(), scale: 5 }));
  }
  P.save(P.sheet(sheet, { cols: 4, gap: 6 }), `/tmp/cx/prev-${spr}.png`);
}
// Mundo de juguete de Malakar: personajes (animados como los antiguos) y piezas del circo.
const toys = [];
for (const [spr, anims] of Object.entries(juguetes(P, hex))) for (const [k, fr] of Object.entries(anims)) {
  entries[`ba_${spr}_${k}`] = fr.map((f) => polish(f, { lit: [70, 44, 60], rim: 0.14 }));
  entries[`ba_${spr}_${k}`].forEach((f, i) => toys.push({ buf: f, label: i ? '' : `${spr} ${k}`, scale: 3 }));
}
for (const [k, fr] of Object.entries(circo(P, hex))) { entries[`fx_${k}`] = fr; fr.forEach((f, i) => toys.push({ buf: f, label: i ? '' : k, scale: 3 })); }
P.save(P.sheet(toys, { cols: 8, gap: 4 }), '/tmp/cx/prev-juguetes.png');
entries.fx_hellfire = burst(30, 9, CRIMSON, { seed: 31, tongues: 1.15, hollow: 0.75 });
entries.fx_streak_red = streak(40, 14, 5, CRIMSON.slice(1));
entries.fx_streak_pink = streak(40, 14, 5, PINK.slice(1), 13);
// Rayos de Nyxara en carmesí rosado, como en su hoja de referencia.
const BLOODPINK = ramp(['#1a0410', '#5a0a2a', '#b01a4a', '#ff3a6a', '#ffa0c0', '#ffffff']);
entries.fx_vburst = burst(24, 8, BLOODPINK, { seed: 33, tongues: 1.1, hollow: 0.8 });
entries.fx_vbolt = lightning(22, 80, 5, BLOODPINK);
entries.fx_claw = crescent(30, 6, PINK, 1.7, { thick: 0.26, seed: 7 });
entries.fx_reap = crescent(36, 7, VENOM, 1.9, { thick: 0.3, seed: 9 });
entries.fx_darkreap = crescent(40, 7, VENOM, 1.2, { thick: 0.34, seed: 10 });
// Draventh: tajos y estela azules del mandoble.
entries.fx_bslash = crescent(40, 7, COLD, 1.1, { thick: 0.3, seed: 11 });
entries.fx_bcleave = crescent(36, 7, BLUE, 1.7, { thick: 0.3, seed: 12 });
entries.fx_streak_blue = streak(40, 14, 5, COLD.slice(1), 17);
// Malakar: bastonazos del combo.
entries.fx_jslash = crescent(38, 7, CRIMSON, 1.9, { thick: 0.3, seed: 19 });
entries.fx_ember = orb(5, 4, CRIMSON.slice(1));
// Centinela: tajo de Golpe Sediento, estallido de Cosecha Roja y gota de vida que vuelve a él.
const SANGRE = ramp(['#1a0408', '#5a0814', '#a81424', '#e8303c', '#ff8a7a', '#fff0e0']);
entries.fx_tajo_sangre = crescent(44, 7, SANGRE, 2.4, { thick: 0.3, seed: 15 });
entries.fx_cosecha = burst(58, 9, SANGRE, { seed: 41, tongues: 1, hollow: 0.95 });
entries.fx_gota = orb(4, 4, SANGRE.slice(1));
entries.fx_soul = skullFire(4);
entries.fx_orb_azul = orb(6, 4, BLUE.slice(1));
entries.fx_orb_rojo = orb(6, 4, RED.slice(1));
entries.fx_orb_verde = orb(6, 4, GREEN.slice(1));
entries.fx_venom = venomPool(18, 6);
entries.fx_beam_green = beamStrip(24, 7, 4, VENOM.slice(2));
entries.fx_beam_cold = beamStrip(24, 7, 4, COLD.slice(2));
entries.fx_eye = eyeOpen(5);
entries.fx_rune_azul = runeCircle(22, 6, BLUE.slice(1));
entries.fx_rune_rojo = runeCircle(22, 6, RED.slice(1));
entries.fx_rune_verde = runeCircle(22, 6, GREEN.slice(1));
const FAM = { red: RED, pink: PINK, violet: VIOLET, green: VENOM, gold: GOLD, cold: COLD, blue: BLUE, white: WHITE };
for (const [k, c] of Object.entries(FAM)) {
  entries['fx_shock_' + k] = shock(24, 7, c, k.length * 3);
  if (k !== 'violet') entries['fx_puff_' + k] = puff(11, 7, c.slice(0, 5), k.length + 2);
}

Object.assign(entries, mobEntries, campEntries, hordeEntries, petEntries);

// Empaquetado por filas, de más alto a más bajo para no dejar huecos: la hoja debe quedar por debajo de 4096 px
// de alto, que es el máximo de imagen de algunos celulares.
const MAXW = 2048;
let x = 0, y = 0, rowH = 0;
const meta = {}, placed = [];
for (const name of Object.keys(entries)) meta[name] = null; // conserva el orden de siempre en art.json
for (const [name, frames] of Object.entries(entries).sort((a, b) => b[1][0].h - a[1][0].h)) {
  const fw = frames[0].w, fh = frames[0].h;
  const list = [];
  for (const f of frames) {
    if (x + fw > MAXW) { x = 0; y += rowH + 1; rowH = 0; }
    list.push([x, y]); placed.push([f, x, y]);
    x += fw + 1; rowH = Math.max(rowH, fh);
  }
  meta[name] = { w: fw, h: fh, f: list };
}
const atlas = new P.Buf(MAXW, y + rowH);
for (const [f, fx, fy] of placed) for (let j = 0; j < f.h; j++) atlas.px.set(f.px.subarray(j * f.w, (j + 1) * f.w), (fy + j) * MAXW + fx);
P.save(atlas, new URL('art.png', OUT).pathname);
writeFileSync(new URL('art.json', OUT), JSON.stringify(meta));
console.log(`assets/art.png ${atlas.w}x${atlas.h}, ${Object.keys(meta).length} sprites`);

if (process.argv.includes('--preview')) {
  const pick = ['monje', 'monje_idle', 'monje_walk', 'monje_attack', 'gunner', 'gunner_idle', 'gunner_attack', 'player', 'player_attack', 'centinela', 'centinela_walk', 'centinela_attack', 'grunt', 'brute', 'archer', 'guardian', 'escarabajo', 'chispa', 'escupidor', 'mantis', 'reina', 'escarabajo_jefe', 'ahogado', 'sanguijuela', 'sirena', 'cangrejo', 'leviatan', 'cangrejo_marcado'];
  const items = [];
  for (const k of pick) entries[k].forEach((f, i) => items.push({ buf: f, label: i ? '' : k.replace('_', ' ').toUpperCase().slice(0, 14), scale: 5 }));
  P.save(P.sheet(items, { cols: 12, gap: 4 }), '/tmp/cx/prev-chars.png');
  const fx = [];
  for (const k of Object.keys(entries).filter((n) => n.startsWith('fx_'))) entries[k].forEach((f, i) => fx.push({ buf: f, label: i ? '' : k.toUpperCase(), scale: k === 'fx_ice' || k === 'fx_dust' ? 1 : 2 }));
  P.save(P.sheet(fx, { cols: 9, gap: 4 }), '/tmp/cx/prev-fx.png');
}

// ---------- Iconos de la app (PWA) ----------
// El Arcanista con su contorno nuevo, ampliado sin suavizado sobre el fondo del juego, con un halo violeta.
function appIcon(size, pad) {
  const spr = entries.player_idle[1];
  const b = new P.Buf(size, size);
  b.clear(hex('#07060a'));
  const C = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot(x + 0.5 - C, y + 0.5 - C) / (size * 0.48);
    const k = P.ditherIndex(P.clamp(1 - d), 4, x >> 2, y >> 2, 0.35);
    if (k > 0) b.px[y * size + x] = P.col([[7, 6, 10], [26, 14, 40], [48, 24, 78], [72, 38, 116]][k]);
  }
  const t = P.trim(spr, 0), s = Math.floor((size - pad * 2) / Math.max(t.w, t.h));
  const ox = Math.floor((size - t.w * s) / 2), oy = Math.floor((size - t.h * s) / 2);
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    const c = t.px[y * t.w + x];
    if (c >>> 24) b.rect(ox + x * s, oy + y * s, ox + (x + 1) * s, oy + (y + 1) * s, c);
  }
  return b;
}
P.save(appIcon(192, 18), new URL('icon-192.png', OUT).pathname);
P.save(appIcon(512, 48), new URL('icon-512.png', OUT).pathname);
P.save(appIcon(512, 110), new URL('icon-maskable-512.png', OUT).pathname);
P.save(appIcon(180, 18), new URL('apple-touch-icon.png', OUT).pathname);
console.log('iconos de la app en assets/');
