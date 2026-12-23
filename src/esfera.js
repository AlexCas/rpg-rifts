// Esfera de vida: en el celular ocupa la esquina inferior derecha, detrás de los botones de habilidades; en PC, la izquierda (en espejo).
// El arte (assets/esfera.png) lo pinta tools/esfera.mjs con Codixel; aquí se compone según la vida y se anima:
//  - al perder vida el líquido baja de golpe, se agita, salpica y deja un rastro que se escurre
//  - al curarse sube despacio, con chispas
//  - con poca vida el aro late
// Por fuera van dos arcos: vida (verde, naranja o roja según lo que quede) y experiencia (dorado).

// Medidas en píxeles de arte (en pantalla cada uno mide PX) y lugar de cada pieza en la hoja.
const S = 122, R = 97, STRIP = 20, SPLASH = 40, FRAMES = 12;
const ARC = { S: 142, C: 118, life: [108, 115], xp: [100.5, 104.5], a0: 0.2, a1: 1.5 }; // C: centro; radios; ángulos desde la izquierda
export const ESF = {
  S, R, STRIP, SPLASH, FRAMES, ARC,
  W: S * FRAMES, H: S * 2 + STRIP * 4 + SPLASH + ARC.S,
  at: {
    liquid: (i) => [i * S, 0],
    heal: (i) => [i * S, S],
    film: [8 * S, S], glass: [9 * S, S], rim: [10 * S, S], hot: [11 * S, S],
    air: (rough, i) => [i * S, S * 2 + rough * STRIP * 2],
    top: (rough, i) => [i * S, S * 2 + rough * STRIP * 2 + STRIP],
    splash: (i) => [i * S, S * 2 + STRIP * 4],
    arc: (i) => [i * ARC.S, S * 2 + STRIP * 4 + SPLASH],
  },
};
const PX = 2; // píxeles CSS por píxel de arte
const LOW = 0.3; // por debajo de esta parte de la vida, aviso de peligro y arco rojo
const MID = 0.6; // por debajo de esta, arco naranja
const TOP = 16, BOTTOM = R - 1; // alto del líquido con la vida llena y vacía, dentro del cuadro de la esfera
const O = ARC.C - R - 1; // esquina del cuadro de la esfera dentro del lienzo
const { at } = ESF;
const clamp = (v) => Math.max(0, Math.min(1, v));

export class LifeOrb {
  constructor(canvas, src = 'assets/esfera.png') {
    this.canvas = canvas;
    canvas.width = canvas.height = ARC.S;
    canvas.style.width = canvas.style.height = ARC.S * PX + 'px';
    this.ctx = canvas.getContext('2d');
    this.tank = document.createElement('canvas');
    this.tank.width = this.tank.height = S;
    this.arcs = document.createElement('canvas');
    this.arcs.width = this.arcs.height = ARC.S;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.reset();
    this.img = new Image();
    this.img.onload = () => { this.readArcs(); this.ready = true; };
    this.img.src = src;
  }

  // Partida nueva: el líquido aparece ya en su sitio.
  reset() { this.level = null; this.t = this.rough = this.healT = 0; this.splashT = 1; this.wait = 0; this.arcKey = this.key = ''; }

  // Píxeles de los arcos con su avance (0 a 1), para encenderlos uno a uno sin bordes borrosos.
  readArcs() {
    const c = document.createElement('canvas');
    c.width = ARC.S * 6; c.height = ARC.S;
    const g = c.getContext('2d', { willReadFrequently: true });
    const [sx, sy] = at.arc(0);
    g.drawImage(this.img, sx, sy, c.width, ARC.S, 0, 0, c.width, ARC.S);
    this.arcPx = [0, 1, 2, 3, 4, 5].map((i) => new Uint32Array(g.getImageData(i * ARC.S, 0, ARC.S, ARC.S).data.buffer));
    this.arcOn = [];
    const split = (ARC.life[0] + ARC.xp[1]) / 2;
    for (let y = 0; y < ARC.S; y++) for (let x = 0; x < ARC.S; x++) {
      const i = y * ARC.S + x;
      if (!(this.arcPx[1][i] >>> 24)) continue;
      const dx = ARC.C - x - 0.5, dy = ARC.C - y - 0.5;
      this.arcOn.push({ i, xp: Math.hypot(dx, dy) < split, u: clamp((Math.atan2(dy, dx) - ARC.a0) / (ARC.a1 - ARC.a0)) });
    }
  }

  // life y xp van de 0 a 1. dt en segundos (0 con la partida detenida).
  update(dt, life, xp) {
    if (!this.ready) return;
    life = clamp(life); xp = clamp(xp);
    if (this.level === null) this.level = this.trail = this.last = life;
    const d = life - this.last;
    if (d < -0.004) {
      this.rough = Math.min(1, Math.max(this.rough, 0.35 - d * 3));
      this.wait = 0.35; this.healT = 0;
      if (d < -0.03 && this.splashT >= 0.4) this.splashT = 0;
    } else if (d > 0.004) { this.healT = 0.9; this.rough = Math.max(this.rough, 0.5); }
    this.last = life;
    this.t += dt;
    this.rough = Math.max(0, this.rough - dt * 0.9);
    this.healT = Math.max(0, this.healT - dt);
    this.splashT += dt;
    // Baja rápido y sube más despacio; el rastro espera un momento y luego se escurre.
    this.level += (life - this.level) * Math.min(1, dt * (life < this.level ? 14 : 5));
    if (Math.abs(life - this.level) < 0.002) this.level = life;
    this.wait -= dt;
    if (this.trail < this.level) this.trail = this.level;
    else if (this.wait <= 0) this.trail = Math.max(this.level, this.trail - dt * 0.55);
    this.draw(life, xp);
  }

  draw(life, xp) {
    const still = this.still.matches;
    const f = still ? 0 : Math.floor(this.t * 10) % FRAMES, hf = Math.floor(this.t * 12) % 8;
    const rough = !still && this.rough > 0.3 ? 1 : 0;
    const yOf = (v) => Math.round(BOTTOM - v * (BOTTOM - TOP));
    // Vacía del todo solo sin vida; con un resto de vida siempre se ve algo de líquido.
    const y = this.level <= 0 ? S + STRIP : yOf(Math.max(0.04, this.level)), ty = yOf(this.trail);
    const sp = !still && this.splashT < 0.55 ? Math.min(7, Math.floor(this.splashT / 0.07)) : -1;
    const low = life > 0 && life < LOW, beat = low && (still || (this.t * 1.6) % 1 < 0.45);
    const tone = low ? 5 : life < MID ? 4 : 3; // color del arco de vida en la hoja
    // Solo se repinta si algo cambió.
    const key = [f, rough, y, ty, sp, beat, this.healT > 0 ? hf : -1, Math.round(this.trail * 400), Math.round(this.level * 400), Math.round(xp * 400), tone].join();
    if (key === this.key) return;
    this.key = key;

    const img = this.img, g = this.tank.getContext('2d');
    const blit = (c, [sx, sy], w, h, dx, dy) => c.drawImage(img, sx, sy, w, h, dx, dy, w, h);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, S, S);
    // Líquido con la superficie recortada por las olas; todo queda dentro de la esfera (source-atop).
    const y0 = Math.max(0, y - STRIP / 2);
    if (y0 < S) {
      const [lx, ly] = at.liquid(f);
      g.drawImage(img, lx, ly + y0, S, S - y0, 0, y0, S, S - y0);
      if (this.healT > 0 && !still) { g.globalCompositeOperation = 'source-atop'; blit(g, at.heal(hf), S, S, 0, 0); }
      g.globalCompositeOperation = 'destination-out'; blit(g, at.air(rough, f), S, STRIP, 0, y - STRIP / 2);
      g.globalCompositeOperation = 'source-atop'; blit(g, at.top(rough, f), S, STRIP, 0, y - STRIP / 2);
    }

    const c = this.ctx;
    c.globalCompositeOperation = 'source-over';
    c.clearRect(0, 0, ARC.S, ARC.S);
    c.globalAlpha = 0.85; blit(c, at.glass, S, S, O, O); c.globalAlpha = 1;
    const end = Math.min(S, y);
    if (end > ty) {
      const [sx, sy] = at.film;
      c.globalAlpha = 0.6; c.drawImage(img, sx, sy + ty, S, end - ty, O, O + ty, S, end - ty); c.globalAlpha = 1;
    }
    c.drawImage(this.tank, O, O);
    if (sp >= 0 && y < S) { c.globalCompositeOperation = 'source-atop'; blit(c, at.splash(sp), S, SPLASH, O, O + y - SPLASH + 2); c.globalCompositeOperation = 'source-over'; }
    blit(c, beat ? at.hot : at.rim, S, S, O, O);
    this.drawArcs(tone, xp);
    c.drawImage(this.arcs, 0, 0);
  }

  drawArcs(tone, xp) {
    const key = [Math.round(this.level * 400), Math.round(this.trail * 400), Math.round(xp * 400), tone].join();
    if (key === this.arcKey) return;
    this.arcKey = key;
    const [empty, gold, pale] = this.arcPx, bar = this.arcPx[tone], out = new Uint32Array(empty);
    for (const p of this.arcOn) {
      if (p.xp) { if (xp > 0 && p.u <= xp) out[p.i] = gold[p.i]; } else if (this.level > 0 && p.u <= this.level) out[p.i] = bar[p.i];
      else if (p.u <= this.trail && this.trail > this.level) out[p.i] = pale[p.i];
    }
    this.arcs.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out.buffer), ARC.S, ARC.S), 0, 0);
  }
}
