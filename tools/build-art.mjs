// Generador de arte con Codixel (https://github.com/mankidev/codixel, MIT, copia en tools/vendor/codixel).
// Lee los sprites de src/sprites.js y produce assets/art.png + assets/art.json:
//  - Contorno selectivo (luz arriba a la izquierda) y luz de bordes en personajes, criaturas y objetos.
//  - Animaciones con huesos para cada clase (reposo, caminar, ataque).
//  - Efectos de habilidades hechos en código, cuadro por cuadro (fuego, hielo, acero, humo, polvo).
// Uso: node tools/build-art.mjs [--preview]   (con --preview guarda también assets/preview.png)
import { createRequire } from 'module';
import { writeFileSync, mkdirSync } from 'fs';
import { ART, K, SPRITE_NAMES, VARIANTS } from '../src/sprites.js';
import { azrakhar } from './azrakhar.mjs';
import { nyxara } from './nyxara.mjs';
import { morthis } from './morthis.mjs';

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

// ---------- Animación con huesos ----------
// Se trabaja a 4x para que los giros no rompan las líneas y se reduce con voto por mayoría.
const S4 = 4;
function rigged(src, bones, paint) {
  const big = src.scaled(S4), rig = new P.Rig(big);
  for (const [name, parent, x, y, ex, ey, z] of bones) rig.bone(name, parent, x * S4, y * S4, ex * S4, ey * S4, z || 0);
  const p4 = {};
  for (const [k, poly] of Object.entries(paint)) p4[k] = poly.map(([x, y]) => [x * S4, y * S4]);
  rig.bind({ joint: 2, paint: p4 });
  return (pose) => {
    const q = {};
    for (const [k, v] of Object.entries(pose)) q[k] = typeof v === 'number' ? v : { a: v.a || 0, dx: (v.dx || 0) * S4, dy: (v.dy || 0) * S4 };
    const out = new P.Buf(big.w, big.h);
    rig.draw(out, 0, 0, q);
    return P.resize(out, src.w, src.h, { mode: true });
  };
}

// Añade píxeles sueltos (destellos) en coordenadas del lienzo.
function sparkle(b, pts, color) {
  const c = P.col(color);
  for (const [x, y] of pts) if (x >= 0 && y >= 0 && x < b.w && y < b.h) b.px[y * b.w + x] = c;
  return b;
}

const ease = P.ease;
function characterAnims(name) {
  const art = ART[name], PAD_W = 10, PAD_H = 6;
  const SW = Math.max(...art.frames[0].map((r) => r.length));
  const W = SW + PAD_W, H = 16 + PAD_H;
  const ox = Math.floor((W - SW) / 2), oy = H - 16;
  const T = ([x, y]) => [x + ox, y + oy];
  const poly = (pts) => pts.map(T);
  const frames = art.frames.map((rows) => place(fromRows(rows, art.pal), W, H));
  let bones, paint, weapon;
  if (name === 'player') {
    // Arcanista: cuerpo, cabeza y báculo (con la mano), con la articulación en la mano.
    bones = [
      ['body', null, ...T([6, 14]), ...T([6, 7])],
      ['head', 'body', ...T([6, 7]), ...T([6, 1]), 1],
      ['staff', 'body', ...T([11.5, 8]), ...T([12.5, 0]), 2],
    ];
    paint = {
      head: poly([[1.5, -1], [11, -1], [11, 6.5], [1.5, 6.5]]),
      staff: poly([[10.8, -1], [16, -1], [16, 16], [10.8, 16]]),
    };
    weapon = 'staff';
  } else if (name === 'gunner') {
    // Gunner: cuerpo, cabeza (con sombrero) y pistola con el brazo, con la articulación en el hombro.
    bones = [
      ['body', null, ...T([11, 14]), ...T([11, 7])],
      ['head', 'body', ...T([12, 7]), ...T([12, 1]), 1],
      ['gun', 'body', ...T([14.5, 9]), ...T([25.5, 9]), 2],
    ];
    paint = {
      head: poly([[6.5, -1], [18.5, -1], [18.5, 6.5], [6.5, 6.5]]),
      gun: poly([[13.6, 7.6], [27, 7.6], [27, 11], [13.6, 11]]),
    };
    weapon = 'gun';
  } else if (name === 'monje') {
    // Monje: cuerpo, cabeza y puño adelantado, con la articulación en el hombro.
    bones = [
      ['body', null, ...T([7, 14]), ...T([7, 7])],
      ['head', 'body', ...T([7, 5]), ...T([7, 0]), 1],
      ['fist', 'body', ...T([11, 8]), ...T([15.5, 8]), 2],
    ];
    paint = {
      head: poly([[3.5, -1], [11.5, -1], [11.5, 4.6], [3.5, 4.6]]),
      fist: poly([[10.6, 6.6], [17, 6.6], [17, 10], [10.6, 10]]),
    };
    weapon = 'fist';
  } else {
    // Centinela: cuerpo, cabeza y mandoble (con hombro y mano), con la articulación en la mano.
    bones = [
      ['body', null, ...T([6, 14]), ...T([6, 7])],
      ['head', 'body', ...T([6, 7]), ...T([6, 1]), 1],
      ['sword', 'body', ...T([12.5, 8]), ...T([13.5, 0]), 2],
    ];
    paint = {
      head: poly([[1.5, -1], [11.5, -1], [11.5, 6.5], [1.5, 6.5]]),
      sword: poly([[11.2, -1], [17, -1], [17, 9.5], [11.2, 9.5]]),
    };
    weapon = 'sword';
  }
  const rigs = frames.map((f) => rigged(f, bones, paint));
  const pal = art.pal;
  const out = {};
  // Reposo: respiración (la cabeza baja 1 píxel) y el cristal o la hoja brillan.
  out.idle = [0, 1, 2, 3].map((i) => {
    const dy = i === 2 ? 1 : 0;
    const f = rigs[0]({ head: { dy }, [weapon]: { a: i === 2 ? 0.04 : 0, dy } });
    if (name === 'player' && i % 2) sparkle(f, [T([13, 1]), T([12, 0])], hex(pal.Y));
    if (name === 'gunner' && i % 2) sparkle(f, [T([11, 4]), T([13, 4])], [255, 220, 150]);
    if (name === 'monje' && i % 2) sparkle(f, [T([6, 3]), T([8, 3])], [255, 250, 210]);
    if (name === 'centinela' && i === 1) sparkle(f, [T([13, 2])], [255, 255, 255]);
    return f;
  });
  // Caminar: piernas alternas, rebote y balanceo del arma.
  const legs = [2, 1, 0, 1], bob = [0, -1, 0, -1], sway = [0.08, 0, -0.08, 0];
  out.walk = legs.map((l, i) => rigs[l]({ body: { dy: bob[i] }, head: { dy: i % 2 ? 0 : 1 }, [weapon]: { a: sway[i] } }));
  // Ataque.
  if (name === 'gunner') {
    // Disparo: fogonazo en la boca del cañón y retroceso hacia arriba.
    const a = [0, -0.18, -0.09, -0.03];
    out.attack = a.map((ang, i) => {
      const f = rigs[0]({ body: { dx: i === 1 ? -1 : 0 }, [weapon]: { a: ang, dx: i === 1 ? -1 : 0 } });
      if (i === 0) sparkle(f, [T([26, 9]), T([27, 8]), T([27, 10]), T([28, 9]), T([26, 8]), T([26, 10])], [255, 220, 120]);
      if (i === 0) sparkle(f, [T([27, 9])], [255, 255, 240]);
      return f;
    });
  } else if (name === 'monje') {
    // Puñetazo: el puño se recoge, sale disparado con un destello de luz y vuelve.
    const dx = [-1, 2, 1, 0];
    out.attack = dx.map((d, i) => {
      const f = rigs[i === 1 ? 2 : 0]({ body: { dx: i === 1 ? 1 : 0 }, head: { dx: i === 1 ? 1 : 0 }, [weapon]: { dx: d } });
      if (i === 1) sparkle(f, [T([18, 8]), T([19, 7]), T([19, 9]), T([20, 8]), T([18, 7]), T([18, 9])], [255, 230, 140]);
      if (i === 1) sparkle(f, [T([19, 8])], [255, 255, 240]);
      return f;
    });
  } else if (name === 'player') {
    // Lanzar: el báculo va atrás, luego adelante, el cristal destella.
    const a = [-0.35, 0.35, 0.6, 0.3];
    out.attack = a.map((ang, i) => {
      const f = rigs[0]({ body: { dx: i === 0 ? -1 : i === 2 ? 1 : 0 }, [weapon]: { a: ang } });
      if (i === 2) sparkle(f, [T([16, 1]), T([17, 2]), T([15, 0]), T([18, 0]), T([17, 0])], hex(pal.Y));
      return f;
    });
  } else {
    // Tajo: la espada se levanta atrás y baja en arco hacia adelante.
    const a = [-0.9, 0.5, 1.45, 1.1];
    out.attack = a.map((ang, i) => rigs[i === 0 ? 1 : 2]({ body: { dx: i === 0 ? -1 : i >= 2 ? 1 : 0 }, head: { dx: i >= 2 ? 1 : 0 }, [weapon]: { a: ang } }));
  }
  for (const k of Object.keys(out)) out[k] = out[k].map((f) => polish(f));
  return out;
}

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

// ---------- Atlas ----------
const entries = {}; // nombre -> lista de Buf del mismo tamaño
for (const k of SPRITE_NAMES) entries[k] = ART[k].frames.map((f) => polish(fromRows(f, ART[k].pal), ['player', 'centinela', 'gunner', 'monje'].includes(k) ? {} : { lit: [70, 54, 80], rim: 0.22 }));
for (const [k, [base, pal]] of Object.entries(VARIANTS)) entries[k] = ART[base].frames.map((f) => polish(fromRows(f, { ...ART[base].pal, ...pal }), { lit: [70, 54, 80], rim: 0.22 }));
for (const c of ['player', 'centinela', 'gunner', 'monje']) {
  const a = characterAnims(c);
  for (const [k, fr] of Object.entries(a)) entries[`${c}_${k}`] = fr;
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
// Antiguos
// Azrakhar pintado con Codixel (hoja de referencia): reposo, vuelo, brazos en alto y embestida de perfil.
// Nyxara y Morthis igual, cada uno desde su propia hoja de referencia.
for (const [spr, paint, lit] of [['demonio', azrakhar, [70, 40, 50]], ['sucubo', nyxara, [70, 36, 64]], ['necro', morthis, [40, 60, 50]]]) {
  const anims = paint(P, hex), pol = (f) => polish(f, { lit, rim: 0.18 });
  const sheet = [];
  for (const [k, fr] of Object.entries(anims)) {
    entries[`ba_${spr}_${k}`] = fr.map(pol);
    entries[`ba_${spr}_${k}`].forEach((f, i) => sheet.push({ buf: f, label: i ? '' : k.toUpperCase(), scale: 5 }));
  }
  P.save(P.sheet(sheet, { cols: 4, gap: 6 }), `/tmp/cx/prev-${spr}.png`);
}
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
entries.fx_ember = orb(5, 4, CRIMSON.slice(1));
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

// Empaquetado simple por filas.
const MAXW = 1024;
let x = 0, y = 0, rowH = 0;
const meta = {}, placed = [];
for (const [name, frames] of Object.entries(entries)) {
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
