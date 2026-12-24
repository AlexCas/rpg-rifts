// El mundo de juguete de Malakar (barra 5): un nivel de plataformas aparte del combate. El jugador es un payasito
// con un martillo y una pelota de color sobre la cabeza: rompe las pelotas de ese color y cruza la puerta del final.
// Tres golpes (de los juguetes o de los pinchos) y muere. No sabe nada del jefe: avisa con `result` ('win' | 'dead').
import { SPR, drawFx } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const TOY = {
  tile: 48, rows: 12, speed: 255, accel: 2200, gravity: 2300, jump: 800, coyote: 0.1, buffer: 0.13,
  lives: 3, hurtInv: 1.5,
  hitTime: 0.34, hitFrom: 0.08, hitTo: 0.24, hitCd: 0.38, reach: 82,
  soldierSee: 270, soldierWalk: 60, soldierRun: 125, soldierReach: 66,
  boxSee: 175, boxReach: 92,
};
const T = TOY.tile;
export const BALLS = {
  azul: { name: 'azul', color: '#58a4ee' }, rojo: { name: 'roja', color: '#f06058' }, verde: { name: 'verde', color: '#74d878' },
};

// Tramos del nivel, de la fila 3 a la 11. # bloque · = tarima (se sube desde abajo) · ^ pinchos · s soldado ·
// c caja sorpresa · 1 2 3 pelotas (una de cada color, barajadas). Un salto sube 2 filas y cruza 3 casillas.
const START = ['........', '........', '........', '........', '........', '........', '........', '########', '########'];
const END = ['............', '............', '............', '............', '............', '............', '........D...', '############', '############'];
export const SEGMENTS = [
  [
    '..................',
    '..................',
    '..................',
    '..................',
    '........2.........',
    '.......===........',
    '..1..s........s.3.',
    '######......######',
    '######^^^^^^######',
  ], [
    '...........2........',
    '..........===.......',
    '...............c....',
    '......===.....===...',
    '....................',
    '..===......===......',
    '1.......s.........3.',
    '####################',
    '####################',
  ], [
    '....................',
    '....................',
    '....................',
    '....................',
    '.......2............',
    '......###...........',
    '..s...###..c...1..3.',
    '####################',
    '####################',
  ], [
    '......................',
    '......................',
    '......................',
    '......................',
    '.........1............',
    '........===...........',
    '.3................s.2.',
    '#####...###...########',
    '#####^^^###^^^########',
  ], [
    '....................',
    '....................',
    '.......s..3.........',
    '......======........',
    '....................',
    '..===......===......',
    '...2..c........1..s.',
    '####################',
    '####################',
  ],
];

export class ToyWorld {
  constructor() {
    this.color = shuffle(Object.keys(BALLS))[0];
    this.t = 0; this.result = null;
    this.balls = []; this.mobs = []; this.fx = []; this.texts = [];
    this.build();
    this.p = { x: T * 2.5, y: T * 10, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, hitT: 0, hitCd: 0, inv: 1, flash: 0, anim: 0, drop: 0, struck: new Set() };
    this.safe = { x: this.p.x, y: this.p.y };
    this.lives = TOY.lives;
    this.camX = 0; this.shake = 0;
  }

  // ---------- Nivel ----------
  build() {
    const parts = [START, ...shuffle(SEGMENTS.slice()), END], rows = Array.from({ length: TOY.rows }, () => '');
    let at = 0;
    for (const seg of parts) {
      const colors = shuffle(Object.keys(BALLS));
      for (let r = 0; r < TOY.rows; r++) rows[r] += r < 3 ? '.'.repeat(seg[0].length) : seg[r - 3];
      seg.forEach((row, r) => [...row].forEach((ch, c) => {
        const x = (at + c + 0.5) * T, y = (r + 4) * T; // centro de la casilla y su suelo
        if (ch >= '1' && ch <= '3') this.balls.push({ x, y, color: colors[ch - 1], bump: 0, seed: Math.random() * 6 });
        else if (ch === 's') this.mobs.push({ kind: 'soldado', x, y, face: -1, st: 'walk', t: 0, anim: Math.random() * 8, w: 15, h: 66 });
        else if (ch === 'c') this.mobs.push({ kind: 'caja', x, y, face: -1, st: 'idle', t: 0, anim: Math.random() * 8, w: 24, h: 48 });
        else if (ch === 'D') this.door = { x, y };
      }));
      at += seg[0].length;
    }
    this.rows = rows.map((r) => r.replace(/[^#=^]/g, '.'));
    this.cols = at; this.w = at * T; this.h = TOY.rows * T;
  }
  cell(cx, cy) { return cx < 0 || cx >= this.cols ? '#' : cy < 0 || cy >= TOY.rows ? '.' : this.rows[cy][cx]; }
  solid(x, y) { return this.cell(Math.floor(x / T), Math.floor(y / T)) === '#'; }
  // ¿Hay dónde pisar justo debajo?
  floorAt(x, y) { const c = this.cell(Math.floor(x / T), Math.floor((y + 2) / T)); return c === '#' || c === '='; }
  left() { return this.balls.filter((b) => b.color === this.color).length; }
  get total() { return SEGMENTS.length; }

  // ---------- Bucle ----------
  update(dt, input) {
    if (this.result) return;
    const on = (...ks) => ks.some((k) => input.pressed.has(k)), held = (...ks) => ks.some((k) => input.keys.has(k));
    // Los toques se leen una vez; la física va en pasos cortos para que nunca atraviese el suelo.
    if (on(' ', 'w', 'arrowup', 'salto')) this.p.buffer = TOY.buffer;
    const jumpHeld = held(' ', 'w', 'arrowup', 'salto');
    let dir = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
    if (input.stick && Math.abs(input.stick.x) > 0.25) dir = Math.sign(input.stick.x) * Math.min(1, Math.abs(input.stick.x) * 1.4);
    const down = held('s', 'arrowdown') || (input.stick && input.stick.y > 0.75);
    if ((on('click0', 'golpe', 'q', 'e', 'f', 'j', 'k') || input.mouse.left) && this.p.hitCd <= 0) this.swing();
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < n && !this.result; i++) this.step(dt / n, dir, jumpHeld, down);
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const f of this.fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1100 * dt; } }
    this.fx = this.fx.filter((f) => f.t > 0);
    for (const t of this.texts) { t.t -= dt; t.y -= 45 * dt; }
    this.texts = this.texts.filter((t) => t.t > 0);
  }
  swing() {
    const p = this.p;
    p.hitT = TOY.hitTime; p.hitCd = TOY.hitCd; p.struck.clear();
  }
  step(dt, dir, jumpHeld, down) {
    const p = this.p;
    p.inv = Math.max(0, p.inv - dt); p.flash = Math.max(0, p.flash - dt);
    p.hitCd = Math.max(0, p.hitCd - dt); p.hitT = Math.max(0, p.hitT - dt);
    p.buffer = Math.max(0, p.buffer - dt); p.coyote = Math.max(0, p.coyote - dt); p.drop = Math.max(0, p.drop - dt);
    // Movimiento horizontal.
    const want = dir * TOY.speed, a = TOY.accel * (p.ground ? 1 : 0.7) * dt;
    p.vx += Math.max(-a, Math.min(a, want - p.vx));
    if (dir && p.hitT <= 0) p.face = Math.sign(dir);
    const HW = 14, HH = 60;
    let nx = p.x + p.vx * dt;
    const edge = nx + Math.sign(p.vx) * HW;
    if (p.vx && [2, HH / 2, HH].some((o) => this.solid(edge, p.y - o))) { nx = p.vx > 0 ? Math.floor(edge / T) * T - HW - 0.01 : (Math.floor(edge / T) + 1) * T + HW + 0.01; p.vx = 0; }
    p.x = nx;
    // Salto: con un margen al dejar el borde y al pulsar antes de caer. Abajo, atraviesa la tarima.
    if (p.buffer > 0 && p.coyote > 0) {
      if (down && this.cell(Math.floor(p.x / T), Math.floor((p.y + 2) / T)) === '=') p.drop = 0.2;
      else { p.vy = -TOY.jump; }
      p.buffer = p.coyote = 0; p.ground = false;
    }
    p.vy = Math.min(900, p.vy + TOY.gravity * (p.vy < 0 && !jumpHeld ? 2 : 1) * dt);
    const y0 = p.y; let y1 = p.y + p.vy * dt;
    p.ground = false;
    if (p.vy >= 0) {
      const r = Math.floor(y1 / T);
      for (const o of [-HW + 3, 0, HW - 3]) {
        const c = this.cell(Math.floor((p.x + o) / T), r), top = r * T;
        if (c === '#' || (c === '=' && y0 <= top + 0.5 && p.drop <= 0)) { y1 = top; p.vy = 0; p.ground = true; p.coyote = TOY.coyote; break; }
      }
    } else if (this.solid(p.x - HW + 3, y1 - HH) || this.solid(p.x + HW - 3, y1 - HH)) { p.vy = 0; y1 = y0; }
    p.y = y1;
    if (p.ground) {
      p.anim += Math.abs(p.vx) * dt;
      // Último sitio firme: lejos del borde, para no reaparecer cayendo.
      if ([-T * 0.8, T * 0.8].every((o) => this.floorAt(p.x + o, p.y))) this.safe = { x: p.x, y: p.y };
    }
    // Pinchos: duelen como un golpe y devuelven al último sitio firme.
    if (p.y > (TOY.rows - 0.45) * T) {
      this.hurt(0, true);
      if (this.result) return;
      p.x = this.safe.x; p.y = this.safe.y; p.vx = p.vy = 0;
    }
    if (p.hitT > 0) this.hammer();
    for (const m of this.mobs) this.updateMob(m, dt);
    this.mobs = this.mobs.filter((m) => !m.dead);
    for (const b of this.balls) b.bump = Math.max(0, b.bump - dt);
    if (Math.abs(p.x - this.door.x) < 30 && p.ground && Math.abs(p.y - this.door.y) < 10) {
      if (!this.left()) this.result = 'win';
      else if (this.t > (this.nagT || 0)) { this.nagT = this.t + 1.6; this.say(this.door.x, this.door.y - 200, `Faltan ${this.left()}`, BALLS[this.color].color); }
    }
  }
  say(x, y, text, color) { this.texts.push({ x, y, text, color, t: 1.1 }); }
  burst(x, y, color, n = 12) {
    for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0), v = rand(120, 420), t = rand(0.4, 0.8); this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, max: t, color, s: rand(4, 10) }); }
  }
  hammer() {
    const p = this.p, k = TOY.hitTime - p.hitT;
    if (k < TOY.hitFrom || k > TOY.hitTo) return;
    const inReach = (x, y, r, h) => { const d = (x - p.x) * p.face; return d > -18 - r && d < TOY.reach + r - 14 && y - h < p.y + 6 && y > p.y - 84; };
    for (const m of this.mobs) {
      if (m.dead || !inReach(m.x, m.y, m.w, m.h)) continue;
      m.dead = true; this.shake = 6;
      this.burst(m.x, m.y - 30, '#e0ac38', 8); this.burst(m.x, m.y - 30, m.kind === 'caja' ? '#b02a32' : '#1f478c', 8);
      this.fx.push({ puff: true, x: m.x, y: m.y - 26, t: 0.4, max: 0.4 });
    }
    for (const b of this.balls) {
      if (b.dead || p.struck.has(b) || !inReach(b.x, b.y, 22, 48)) continue;
      p.struck.add(b);
      if (b.color !== this.color) {
        // No es la suya: el martillo rebota.
        b.bump = 0.35; this.shake = 3; p.vx = -p.face * 240;
        this.say(b.x, b.y - 60, '¡Clonc!', '#ccd4e4');
        continue;
      }
      b.dead = true; this.shake = 9;
      this.burst(b.x, b.y - 24, BALLS[b.color].color, 18);
      this.say(b.x, b.y - 60, '¡Martillazo!', '#ffffff');
      this.fx.push({ puff: true, x: b.x, y: b.y - 24, t: 0.4, max: 0.4 });
    }
    const had = this.left();
    this.balls = this.balls.filter((b) => !b.dead);
    if (had && !this.left()) this.say(p.x, p.y - 110, 'La puerta se abre', '#e8c8ff');
  }
  hurt(from, spikes = false) {
    const p = this.p;
    if (this.result || (p.inv > 0 && !spikes)) return;
    this.lives--; this.shake = 10;
    p.inv = TOY.hurtInv; p.flash = 0.15; p.hitT = 0;
    this.burst(p.x, p.y - 30, '#d84440', 10);
    if (!spikes) { p.vx = Math.sign(p.x - from || 1) * 330; p.vy = -330; }
    if (this.lives <= 0) this.result = 'dead';
  }
  updateMob(m, dt) {
    if (m.dead) return;
    const p = this.p, dx = p.x - m.x, ad = Math.abs(dx), level = Math.abs(p.y - m.y) < 70;
    m.anim += dt; m.t -= dt;
    if (m.kind === 'soldado') {
      if (m.st === 'walk') {
        const sees = level && ad < TOY.soldierSee;
        if (sees) m.face = Math.sign(dx) || 1;
        if (sees && ad < TOY.soldierReach - 8) { m.st = 'wind'; m.t = 0.45; return; }
        const v = sees ? TOY.soldierRun : TOY.soldierWalk, nx = m.x + m.face * v * dt, front = nx + m.face * 20;
        m.moving = this.floorAt(front, m.y) && !this.solid(front, m.y - 20);
        if (m.moving) m.x = nx; else if (!sees) m.face *= -1;
      } else if (m.st === 'wind') { if (m.t <= 0) { m.st = 'slash'; m.t = 0.22; } }
      else if (m.st === 'slash') {
        if (level && dx * m.face > -14 && dx * m.face < TOY.soldierReach) this.hurt(m.x);
        if (m.t <= 0) { m.st = 'rest'; m.t = 0.6; }
      } else if (m.t <= 0) m.st = 'walk';
      if (m.st !== 'rest' && ad < 24 && p.y > m.y - 60 && p.y < m.y + 20) this.hurt(m.x);
    } else {
      // Caja sorpresa: tiembla y dispara al muñeco hacia el jugador.
      const near = ad < TOY.boxSee && p.y > m.y - 130 && p.y < m.y + 40;
      if (m.st === 'idle') { if (near && m.t <= 0) { m.st = 'wind'; m.t = 0.55; m.face = Math.sign(dx) || 1; } }
      else if (m.st === 'wind') { if (m.t <= 0) { m.st = 'out'; m.t = 0.5; } }
      else if (m.st === 'out') {
        const d = dx * m.face;
        if (d > -22 && d < TOY.boxReach - 34 && p.y > m.y - 110 && p.y - 60 < m.y - 24) this.hurt(m.x);
        if (m.t <= 0) { m.st = 'idle'; m.t = 1.2; }
      }
    }
  }

  // ---------- Dibujo ----------
  // W y H, en unidades de la vista. host: la partida (para dibujar sprites). touch: sin ayuda de teclado.
  render(ctx, W, H, host, touch, now) {
    const S = Math.min(1.6, H / this.h, W / (T * 11)), vw = W / S, vh = H / S;
    // En pantallas altas el nivel queda sobre los pulgares; lo que sobra es cielo arriba y bloques abajo.
    const extra = Math.max(0, vh - this.h), oy = extra * 0.55;
    // En un celular apaisado los botones tapan la derecha: el payasito va más a la izquierda y el final deja sitio.
    const side = touch && W > H ? vw * 0.18 : 0, end = Math.max(0, this.w + side * 2 - vw);
    const target = Math.max(0, Math.min(end, this.p.x + this.p.face * 60 + side - vw / 2));
    this.camX += (target - this.camX) * (this.seen ? 0.12 : 1); this.seen = true;
    const cam = Math.round(Math.max(0, Math.min(end, this.camX)) + (Math.random() - 0.5) * this.shake);
    ctx.save();
    ctx.scale(S, S);
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, '#0d0a1a'); sky.addColorStop(0.55, '#2a1a3e'); sky.addColorStop(1, '#4a2440');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, vw + 1, vh + 1);
    ctx.translate(0, Math.round(oy + (Math.random() - 0.5) * this.shake));
    const groundY = 10 * T;
    // Carpas del fondo en dos planos y banderines.
    for (const [par, sc, fr, al, gap] of [[0.2, 3, 1, 0.8, 430], [0.45, 4, 0, 0.34, 760]]) {
      ctx.globalAlpha = al;
      const off = cam * par, i0 = Math.floor((off - 300) / gap);
      for (let i = i0; i * gap < off + vw + 300; i++) drawFx(ctx, 'carpa', fr, i * gap - off + 120, groundY - 52 * sc + 6 + ((i * 7) % 3) * 12, sc);
    }
    ctx.globalAlpha = 0.85;
    const flags = ['#b02a32', '#2f70c8', '#34a050', '#e0ac38'];
    for (let i = Math.floor((cam * 0.6) / 360) - 1; i * 360 < cam * 0.6 + vw; i++) for (let k = 0; k < 10; k++) {
      const u = (k + 0.5) / 10, x = i * 360 - cam * 0.6 + u * 360, y = 30 + Math.sin(u * Math.PI) * 46 + Math.sin(now * 2 + i + k) * 2;
      ctx.fillStyle = flags[(((i * 10 + k) % 4) + 4) % 4];
      ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 26); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.translate(-cam, 0);
    this.renderTiles(ctx, cam, vw, vh - oy, now);
    // Puerta.
    const open = !this.left();
    if (!drawFx(ctx, 'puerta', open ? 1 : 0, this.door.x, this.door.y - 96, 2)) { ctx.fillStyle = open ? '#a868f0' : '#7e1a26'; ctx.fillRect(this.door.x - 40, this.door.y - 150, 80, 150); }
    if (!open) { drawFx(ctx, 'candado', 0, this.door.x, this.door.y - 78, 3); }
    else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.1 * Math.sin(now * 5); ctx.fillStyle = '#a868f0'; ctx.beginPath(); ctx.ellipse(this.door.x, this.door.y - 60, 60, 90, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    for (const b of this.balls) {
      const mine = b.color === this.color, x = b.x + (b.bump > 0 ? Math.sin(b.bump * 60) * 5 : 0), y = b.y - 25;
      if (mine) { ctx.globalAlpha = 0.28 + 0.14 * Math.sin(now * 5 + b.seed); ctx.fillStyle = BALLS[b.color].color; ctx.beginPath(); ctx.arc(x, y, 36, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
      this.ball(ctx, b.color, x, y, 2);
      if (!mine) drawFx(ctx, 'candado', 0, x, y, 1.6);
    }
    for (const m of this.mobs) this.renderMob(ctx, m, host);
    this.renderHero(ctx, host, now);
    for (const f of this.fx) {
      if (f.puff) { drawFx(ctx, 'puff', Math.min(6, Math.floor((1 - f.t / f.max) * 7)), f.x, f.y, 4); continue; }
      ctx.globalAlpha = Math.min(1, (f.t / f.max) * 2); ctx.fillStyle = f.color; ctx.fillRect(Math.round(f.x - f.s / 2), Math.round(f.y - f.s / 2), f.s, f.s);
    }
    ctx.textAlign = 'center'; ctx.font = '20px "Pixelify Sans", system-ui';
    for (const t of this.texts) { ctx.globalAlpha = Math.min(1, t.t * 3); ctx.fillStyle = '#000'; ctx.fillText(t.text, t.x + 2, t.y + 2); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); }
    ctx.restore();
    ctx.globalAlpha = 1;
    this.renderHud(ctx, W, H, cam, vw, S, touch, now);
  }
  ball(ctx, color, x, y, sc) {
    if (!drawFx(ctx, 'bola_' + color, 0, x, y, sc)) { ctx.fillStyle = BALLS[color].color; ctx.beginPath(); ctx.arc(x, y, 12 * sc, 0, Math.PI * 2); ctx.fill(); }
  }
  renderTiles(ctx, cam, vw, bottom, now) {
    const c0 = Math.max(0, Math.floor(cam / T)), c1 = Math.floor((cam + vw) / T); // pasado el final, el suelo sigue de adorno
    const B = SPR.fx && SPR.fx.bloque, flat = ['#7e1a26', '#1f478c', '#a87420', '#1c6a38'], rEnd = Math.ceil(bottom / T);
    for (let r = 0; r < Math.max(TOY.rows, rEnd); r++) for (let c = c0; c <= c1; c++) {
      const at = Math.min(c, this.cols - 1), ch = r < TOY.rows ? this.rows[r][at] : '#', x = c * T, y = r * T;
      if (ch === '#') {
        const k = (c * 7 + r * 5 + ((c * r) % 3)) % 4;
        if (B) ctx.drawImage(B.frames[k], x, y, T, T); else { ctx.fillStyle = flat[k]; ctx.fillRect(x, y, T, T); }
        if (r >= TOY.rows) { ctx.fillStyle = `rgba(13,9,16,${Math.min(0.85, 0.35 + (r - TOY.rows) * 0.14)})`; ctx.fillRect(x, y, T, T); }
      }
      if (ch === '^') {
        ctx.fillStyle = 'rgba(8,5,12,0.75)'; ctx.fillRect(x, y - T, T, T * 2);
        drawFx(ctx, 'pinchos', 0, x + T / 2, y + T - 16, 2);
      }
      if (ch === '=' || (ch === '#' && r < TOY.rows && (r === 0 || this.rows[r - 1][at] !== '#'))) {
        if (!drawFx(ctx, 'tarima', 0, x + T / 2, y + 14, 2)) { ctx.fillStyle = '#d84440'; ctx.fillRect(x, y, T, 14); }
      }
    }
  }
  renderMob(ctx, m, host) {
    const A = SPR.banim && SPR.banim[m.kind];
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(m.x, m.y + 1, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
    if (!A) { ctx.fillStyle = m.kind === 'caja' ? '#b02a32' : '#1f478c'; ctx.fillRect(m.x - m.w, m.y - m.h, m.w * 2, m.h); return; }
    let set = A.idle, f = Math.floor(m.anim * 5) % A.idle.frames.length;
    if (m.st === 'wind') { set = A.attack; f = m.kind === 'caja' ? 0 : m.t > 0.2 ? 0 : 1; }
    else if (m.st === 'slash') { set = A.attack; f = m.t > 0.11 ? 2 : 3; }
    else if (m.st === 'out') { set = A.attack; f = m.t > 0.42 || m.t < 0.08 ? 1 : m.t > 0.2 ? 2 : 3; }
    else if (m.st === 'walk' && m.moving) { set = A.walk; f = Math.floor(m.anim * 10) % A.walk.frames.length; }
    const jit = m.st === 'wind' ? Math.sin(m.anim * 70) * 2 : 0;
    host.drawSprite(ctx, set, f, m.x + jit, m.y + 4, 2, m.face < 0);
    if (m.st === 'wind') { ctx.globalAlpha = 0.35; host.drawSprite(ctx, set, f, m.x + jit, m.y + 4, 2, m.face < 0, 'white'); ctx.globalAlpha = 1; }
  }
  renderHero(ctx, host, now) {
    const p = this.p, A = SPR.banim && SPR.banim.payasito;
    ctx.globalAlpha = p.inv > 0 ? 0.6 + 0.35 * Math.sin(now * 30) : 1;
    if (!A) { ctx.fillStyle = '#d84440'; ctx.fillRect(p.x - 14, p.y - 60, 28, 60); }
    else {
      let set = A.idle, f = Math.floor(now * 7) % A.idle.frames.length;
      if (p.hitT > 0) { set = A.hit; f = Math.min(4, Math.floor((1 - p.hitT / TOY.hitTime) * 5)); }
      else if (!p.ground) { set = A.jump; f = p.vy < 0 ? 0 : 1; }
      else if (Math.abs(p.vx) > 25) { set = A.walk; f = Math.floor(p.anim / 17) % A.walk.frames.length; }
      host.drawSprite(ctx, set, f, p.x, p.y + 4, 2, p.face < 0, p.flash > 0 ? 'white' : null);
    }
    ctx.globalAlpha = 1;
    // La pelota que dice qué color romper.
    const bx = p.x, by = p.y - 146 + Math.sin(now * 3) * 4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; ctx.fillStyle = BALLS[this.color].color;
    ctx.beginPath(); ctx.arc(bx, by, 24, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    this.ball(ctx, this.color, bx, by, 1.25);
  }
  renderHud(ctx, W, H, cam, vw, S, touch, now) {
    const y = 92, left = this.left(), cx = W / 2;
    ctx.fillStyle = 'rgba(13,9,16,0.78)'; ctx.fillRect(cx - 132, y - 24, 264, 48);
    ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 2; ctx.strokeRect(cx - 132, y - 24, 264, 48);
    for (let i = 0; i < TOY.lives; i++) if (!drawFx(ctx, 'corazon', i < this.lives ? 0 : 1, cx - 106 + i * 36, y, 2)) { ctx.fillStyle = i < this.lives ? '#d84440' : '#332'; ctx.fillRect(cx - 118 + i * 36, y - 10, 24, 22); }
    this.ball(ctx, this.color, cx + 36, y, 1.3);
    ctx.textAlign = 'left'; ctx.font = '22px "Pixelify Sans", system-ui'; ctx.fillStyle = '#fff';
    ctx.fillText(`${this.total - left} / ${this.total}`, cx + 62, y + 8);
    ctx.textAlign = 'center';
    // Flecha hacia la pelota que falta más cercana (o la puerta) cuando queda fuera de la vista.
    const goals = left ? this.balls.filter((b) => b.color === this.color) : [this.door], near = goals.sort((a, b) => Math.abs(a.x - this.p.x) - Math.abs(b.x - this.p.x))[0];
    if (near && (near.x < cam || near.x > cam + vw)) {
      const s = near.x < cam ? -1 : 1, ax = s < 0 ? 26 : W - 26, ay = H * 0.42, k = Math.sin(now * 6) * 4;
      ctx.fillStyle = left ? BALLS[this.color].color : '#a868f0'; ctx.strokeStyle = '#0d0910'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ax + s * (14 + k), ay); ctx.lineTo(ax - s * (8 - k), ay - 16); ctx.lineTo(ax - s * (8 - k), ay + 16); ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    if (!touch && this.t < 9) {
      ctx.globalAlpha = Math.min(1, 9 - this.t); ctx.font = '17px "Pixelify Sans", system-ui';
      const text = 'A y D: moverte · W o Espacio: saltar · Clic o E: martillo';
      ctx.fillStyle = '#000'; ctx.fillText(text, cx + 2, y + 52); ctx.fillStyle = '#ffe8b0'; ctx.fillText(text, cx, y + 50); ctx.globalAlpha = 1;
    }
  }
}
