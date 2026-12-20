// El campamento: un mapa pequeño donde el jugador camina hasta el herrero, la encantadora y la grieta.
import { SPR, drawSpr, sprName, CLASS_SCALE } from './sprites.js';

const T = 40;
const W = 24, H = 16; // baldosas
export const CAMP_W = W * T, CAMP_H = H * T;

// Lugares con los que se puede interactuar.
const SPOTS = [
  { id: 'herrero', name: 'Herrero', hint: 'Mejorar equipo', x: 5.5 * T, y: 8.6 * T, r: 85 },
  { id: 'encantador', name: 'Encantadora', hint: 'Cambiar atributos', x: 18.5 * T, y: 8.6 * T, r: 85 },
  { id: 'grieta', name: 'Grieta del Velo', hint: 'Elegir profundidad', x: 12 * T, y: 7 * T, r: 95 },
  { id: 'asalto', name: 'Asalto a los antiguos', hint: 'Elegir antiguo', x: 17.5 * T, y: 4.6 * T, r: 85 },
];
// Portal del Asalto a los antiguos (base del arco).
const PX = 17.5 * T, PY = 4.6 * T;

// Decorado: [sprite, x, y, escala, colisión (radio)]
const PROPS = [
  ['tent', 3.5 * T, 4 * T, 3, 46], ['tent', 20.5 * T, 4 * T, 3, 46], ['tent', 7 * T, 13.6 * T, 3, 46],
  ['forge', 4 * T, 7.6 * T, 3, 30], ['anvil', 6.6 * T, 9.6 * T, 3, 18],
  ['table', 19.8 * T, 9.4 * T, 3, 26],
  ['crate', 2.6 * T, 10.4 * T, 3, 16], ['crate', 3.4 * T, 10.9 * T, 3, 16], ['crate', 21.3 * T, 12 * T, 3, 16],
  ['rock', 15.5 * T, 13.4 * T, 3, 12], ['rock', 9.2 * T, 3.2 * T, 3, 12],
  ['logs', 12 * T, 12.2 * T, 3, 24],
];
const TREES = [];
for (let x = 0; x < W; x += 1.3) { TREES.push([x * T + 20, 1.1 * T]); TREES.push([x * T + 10, H * T - 0.2 * T]); }
for (let y = 2.2; y < H - 1; y += 1.4) { TREES.push([0.5 * T, y * T]); TREES.push([W * T - 0.5 * T, y * T]); }

// Camino de tierra: la fogata, la grieta y las dos estaciones.
function isDirt(tx, ty) {
  if (tx >= 11 && tx <= 12 && ty >= 6 && ty <= 14) return true; // fogata → grieta
  if (ty >= 8 && ty <= 9 && tx >= 4 && tx <= 20) return true; // herrero ↔ encantadora
  const dx = tx - 11.5, dy = ty - 7;
  return dx * dx + dy * dy < 7; // claro de la grieta
}

export class Camp {
  constructor(cls) {
    this.cls = cls;
    this.p = { x: 12 * T, y: 13.6 * T, r: 12, facing: -Math.PI / 2, animT: 0, moving: false };
    this.camX = this.p.x; this.camY = this.p.y;
    this.near = null;
    this.t = 0;
    this.shade = new Uint8Array(W * H).map((_, i) => (i * 2654435761) >>> 24);
    this.solids = PROPS.filter((p) => p[4]).map((p) => ({ x: p[1], y: p[2] - p[4] * 0.4, r: p[4] }));
    this.solids.push({ x: 12 * T, y: 7 * T, r: 34 }); // centro de la grieta
    this.solids.push({ x: PX - 30, y: PY - 6, r: 14 }, { x: PX + 30, y: PY - 6, r: 14 }, { x: PX, y: PY - 8, r: 20 }); // portal
    this.solids.push({ x: 5.5 * T, y: 8.3 * T, r: 14 }, { x: 18.5 * T, y: 8.3 * T, r: 14 }); // NPC
  }

  update(dt, input) {
    this.t += dt;
    const p = this.p;
    let mx = 0, my = 0;
    const k = input.keys;
    if (k.has('w') || k.has('arrowup')) my -= 1;
    if (k.has('s') || k.has('arrowdown')) my += 1;
    if (k.has('a') || k.has('arrowleft')) mx -= 1;
    if (k.has('d') || k.has('arrowright')) mx += 1;
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    if (input.stick.x || input.stick.y) { mx = input.stick.x; my = input.stick.y; }
    p.moving = !!(mx || my);
    if (p.moving) {
      const sp = 210;
      p.x += mx * sp * dt; p.y += my * sp * dt;
      p.facing = Math.atan2(my, mx);
      p.animT += dt * Math.hypot(mx, my);
      // Límites y obstáculos
      p.x = Math.max(1.4 * T, Math.min(W * T - 1.4 * T, p.x));
      p.y = Math.max(2.2 * T, Math.min(H * T - 1.2 * T, p.y));
      for (const s of this.solids) {
        const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), m = s.r + p.r;
        if (d < m && d > 0) { p.x = s.x + (dx / d) * m; p.y = s.y + (dy / d) * m; }
      }
    }
    let best = null, bd = Infinity;
    for (const s of SPOTS) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < s.r && d < bd) { bd = d; best = s; }
    }
    this.near = best;
    const f = 1 - Math.exp(-dt * 6);
    this.camX += (p.x - this.camX) * f; this.camY += (p.y - this.camY) * f;
  }

  // Lugar bajo un punto del mundo (para tocar o hacer clic sobre un NPC).
  spotAt(wx, wy) {
    return SPOTS.find((s) => Math.hypot(wx - s.x, wy - s.y) < 60) || null;
  }

  render(ctx, VW, VH, zoom) {
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // Cámara: centrada en el jugador, sin salirse del mapa (o el mapa centrado si cabe entero).
    const cx = CAMP_W <= VW ? CAMP_W / 2 : Math.max(VW / 2, Math.min(CAMP_W - VW / 2, this.camX));
    const cy = CAMP_H <= VH ? CAMP_H / 2 : Math.max(VH / 2, Math.min(CAMP_H - VH / 2, this.camY));
    const ox = Math.round(cx - VW / 2), oy = Math.round(cy - VH / 2);
    this.cam = { x: ox, y: oy };
    ctx.fillStyle = '#05070a'; ctx.fillRect(0, 0, VW, VH);
    ctx.save();
    ctx.translate(-ox, -oy);
    const t = this.t;

    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const s = this.shade[ty * W + tx];
        ctx.drawImage((isDirt(tx, ty) ? SPR.camp.dirt : SPR.camp.grass)[s % 6], tx * T, ty * T, T, T);
      }
    }

    // Grieta del Velo (centro): anillos de píxeles que giran sobre un núcleo oscuro.
    const gx = 12 * T, gy = 7 * T;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(gx, gy + 18, 54, 16, 0, 0, Math.PI * 2); ctx.fill();
    for (let ring = 0; ring < 3; ring++) {
      const n = 22 + ring * 6, R = 44 - ring * 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * (ring % 2 ? -1.2 : 0.9);
        const px = gx + Math.cos(a) * R, py = gy + Math.sin(a) * R * 0.75;
        ctx.fillStyle = ring === 0 ? (i % 3 ? '#7a4ae0' : '#c9a0ff') : ring === 1 ? '#5a2ab0' : '#2a104a';
        const sz = ring === 0 ? 6 : 5;
        ctx.fillRect(Math.round(px) - sz / 2, Math.round(py) - sz / 2, sz, sz);
      }
    }
    ctx.fillStyle = '#0a0414';
    ctx.beginPath(); ctx.ellipse(gx, gy, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) { // motas que suben
      const ph = (t * 0.6 + i / 8) % 1;
      ctx.fillStyle = `rgba(200,160,255,${1 - ph})`;
      ctx.fillRect(Math.round(gx + Math.sin(i * 2.3 + t) * 30), Math.round(gy - ph * 70), 3, 3);
    }

    // Objetos ordenados por profundidad, con el jugador y los NPC.
    const draw = [];
    for (const [k, x, y, sc] of PROPS) draw.push({ y, f: () => { this.shadow(ctx, x, y, SPR[k].w * sc * 0.4); drawSpr(ctx, SPR[k], 0, x, y, sc); } });
    for (const [x, y] of TREES) draw.push({ y, f: () => drawSpr(ctx, SPR.tree, 0, x, y, 3) });
    const bob = (ph) => Math.floor(t * 2 + ph) % 2;
    draw.push({ y: 8.6 * T, f: () => { this.shadow(ctx, 5.5 * T, 8.6 * T, 14); drawSpr(ctx, SPR.herrero, bob(0), 5.5 * T, 8.6 * T, 3, false); } });
    draw.push({ y: 8.6 * T, f: () => { this.shadow(ctx, 18.5 * T, 8.6 * T, 14); drawSpr(ctx, SPR.encantadora, bob(0.5), 18.5 * T, 8.6 * T, 3, true); } });
    const p = this.p;
    draw.push({ y: PY, f: () => this.renderPortal(ctx) });
    draw.push({ y: p.y, f: () => this.renderPlayer(ctx) });
    draw.sort((a, b) => a.y - b.y);
    for (const d of draw) d.f();

    // Fuego de la fogata y de la forja
    this.flame(ctx, 12 * T, 12.2 * T - 14, 1);
    this.flame(ctx, 4 * T, 7.6 * T - 18, 0.55);

    // Luces
    ctx.globalCompositeOperation = 'lighter';
    const G = SPR.glow;
    const light = (x, y, s, a) => { ctx.globalAlpha = a; ctx.drawImage(G, x - G.width * s / 2, y - G.height * s / 2, G.width * s, G.height * s); };
    light(12 * T, 12 * T - 20, 2.6, 0.75 + Math.sin(t * 11) * 0.08);
    light(4 * T, 7.6 * T - 20, 1.4, 0.7 + Math.sin(t * 13) * 0.1);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // Brillo violeta de la grieta y turquesa del cristal (tintes con 'lighter' sobre un círculo)
    ctx.globalCompositeOperation = 'lighter';
    const tint = (x, y, r, c) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    tint(gx, gy, 150 + Math.sin(t * 2) * 10, 'rgba(110,60,200,0.35)');
    tint(19.6 * T, 9.4 * T - 36, 70, 'rgba(80,220,200,0.35)');
    tint(PX, PY - 44, 110 + Math.sin(t * 2.4) * 8, 'rgba(70,110,255,0.32)');
    ctx.globalCompositeOperation = 'source-over';

    // Indicador sobre el lugar cercano
    if (this.near) {
      const s = this.near;
      const label = `${s.name}`;
      ctx.font = '15px "Pixelify Sans", system-ui';
      ctx.textAlign = 'center';
      const y = s.id === 'grieta' ? gy - 70 : s.id === 'asalto' ? s.y - 112 : s.y - 70 - Math.abs(Math.sin(t * 4)) * 4;
      const w = ctx.measureText(label).width + 18;
      ctx.fillStyle = 'rgba(10,6,14,0.85)'; ctx.fillRect(Math.round(s.x - w / 2), Math.round(y - 16), Math.round(w), 22);
      ctx.strokeStyle = '#e0b050'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(s.x - w / 2), Math.round(y - 16), Math.round(w), 22);
      ctx.fillStyle = '#ffe8b0'; ctx.fillText(label, s.x, y);
    }
    ctx.restore();

    // Viñeta nocturna
    if (!this.vig || this.vig.width !== Math.round(VW) || this.vig.height !== Math.round(VH)) {
      const c = document.createElement('canvas'); c.width = Math.round(VW); c.height = Math.round(VH);
      const v = c.getContext('2d');
      const g = v.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.3, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
      g.addColorStop(0, 'rgba(0,0,10,0)'); g.addColorStop(1, 'rgba(0,0,10,0.8)');
      v.fillStyle = g; v.fillRect(0, 0, VW, VH);
      this.vig = c;
    }
    ctx.drawImage(this.vig, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Portal del Asalto: arco de piedra fría con un velo azul y violeta que gira.
  renderPortal(ctx) {
    const t = this.t, x = PX, y = PY;
    this.shadow(ctx, x, y, 48);
    const H = 84, Wd = 32; // semiejes del arco
    // Velo interior
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y - H / 2 - 4, Wd - 6, H / 2 - 4, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#0a0a24'; ctx.fillRect(x - Wd, y - H - 8, Wd * 2, H + 8);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + t * (i % 2 ? 1.4 : -1);
      const rr = 6 + ((i * 7) % 22);
      const px = x + Math.cos(a) * rr * 0.8, py = y - H / 2 - 4 + Math.sin(a) * rr * 1.6;
      ctx.fillStyle = i % 3 ? '#3a5ae0' : i % 2 ? '#9a70ff' : '#b8d8ff';
      ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
    }
    ctx.restore();
    // Arco de piedra en píxeles
    const n = 30;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI; // de la base izquierda, por arriba, a la base derecha
      const px = x + Math.cos(a) * Wd, py = y - H / 2 - 4 + Math.sin(a) * (H / 2);
      ctx.fillStyle = '#0d0910'; ctx.fillRect(Math.round(px) - 6, Math.round(py) - 6, 12, 12);
      ctx.fillStyle = i % 4 === 0 ? '#5a5a8a' : '#3a3a5e'; ctx.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 8);
    }
    for (const sx of [-1, 1]) { // pilares de la base
      ctx.fillStyle = '#0d0910'; ctx.fillRect(Math.round(x + sx * Wd) - 7, y - H / 2 - 6, 14, H / 2 + 8);
      ctx.fillStyle = '#3a3a5e'; ctx.fillRect(Math.round(x + sx * Wd) - 5, y - H / 2 - 4, 10, H / 2 + 4);
    }
    // Runas que brillan en la clave del arco
    ctx.fillStyle = `rgba(160,190,255,${0.6 + Math.sin(t * 3) * 0.3})`;
    ctx.fillRect(x - 3, y - H - 6, 6, 6);
    for (let i = 0; i < 6; i++) { // motas frías que suben
      const ph = (t * 0.5 + i / 6) % 1;
      ctx.fillStyle = `rgba(150,180,255,${1 - ph})`;
      ctx.fillRect(Math.round(x + Math.sin(i * 2.1 + t) * 22), Math.round(y - 20 - ph * 90), 3, 3);
    }
  }

  shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  }

  flame(ctx, x, y, s) {
    const t = this.t;
    for (let i = 0; i < 7; i++) {
      const ph = (t * 1.8 + i / 7) % 1;
      const fx = x + Math.sin(i * 1.7 + t * 6) * 8 * s, fy = y - ph * 34 * s;
      const sz = Math.max(2, Math.round((1 - ph) * 9 * s));
      ctx.fillStyle = ph < 0.3 ? '#fff0a0' : ph < 0.6 ? '#ffa030' : '#c03010';
      ctx.fillRect(Math.round(fx - sz / 2), Math.round(fy - sz / 2), sz, sz);
    }
  }

  renderPlayer(ctx) {
    const p = this.p;
    const A = SPR.anim && SPR.anim[sprName(this.cls)];
    this.shadow(ctx, p.x, p.y + 9, 14);
    const flip = Math.cos(p.facing) < -0.01;
    if (A) {
      // Animaciones con huesos generadas con Codixel.
      if (p.moving) drawSpr(ctx, A.walk, Math.floor(p.animT * 14) % A.walk.frames.length, p.x, p.y + 15, CLASS_SCALE, flip);
      else drawSpr(ctx, A.idle, Math.floor(this.t * 6) % A.idle.frames.length, p.x, p.y + 15, CLASS_SCALE, flip);
      return;
    }
    const set = SPR[sprName(this.cls)];
    const frame = p.moving ? [0, 1, 2, 1][Math.floor(p.animT * 9) % 4] : 1;
    let y = p.y + 12, sx = 1, sy = 1;
    if (p.moving) y -= Math.abs(Math.sin(p.animT * 9 * Math.PI / 2)) * 3;
    else { sy = 1 + Math.sin(this.t * 2.5) * 0.025; sx = 2 - sy; }
    drawSpr(ctx, set, frame, p.x, y, 3, flip, sx, sy);
  }
}
