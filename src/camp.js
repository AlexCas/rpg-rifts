// El campamento: un mapa pequeño donde el jugador camina hasta el herrero, la encantadora, el joyero y la grieta.
import { activePet } from './mascotas.js';
import { Companion } from './mascotavista.js';
import { drawGate } from './portal.js';
import { SPR, drawSpr, sprName, CLASS_SCALE, ctx2d, makeCanvas } from './sprites.js';

const T = 40;
const N = 5; // filas del claro del norte (el Joyero); todo lo demás queda N baldosas más abajo
const W = 24, H = 16 + N; // baldosas
export const CAMP_W = W * T, CAMP_H = H * T;

// Disposición según la hoja de referencia del campamento: el taller del Herrero a la izquierda, la Grieta
// de Umbra en el centro, el arco del Asalto entre dos estatuas al norte, la Encantadora sobre su plaza de
// piedra a la derecha, tiendas arriba a la derecha y la fogata abajo. Al norte de los arcos, el puesto del Joyero.
const GX = 12 * T, GY = (7.4 + N) * T; // centro del estrado de la Grieta
const PX = 8.4 * T, PY = (4.3 + N) * T; // base del arco del Asalto
const HX = 5 * T, HY = (9.5 + N) * T; // Herrero (con su yunque)
const EX = 17.7 * T, EY = (9.6 + N) * T; // Encantadora
const FX = 13 * T, FY = (12.6 + N) * T; // fogata

const UX = 15.8 * T, UY = (4.3 + N) * T; // Umbral de la Horda
const AX = 5.2 * T, AY = (4.9 + N) * T; // Mesa del Atlas, a la izquierda del arco del Asalto
const NX = 18 * T, NY = (14.1 + N) * T; // Nido de las mascotas, junto a la fogata
const RX = 14 * T, RY = (10.6 + N) * T; // Portal de vuelta a la partida, si hay una esperando
const BX = 5 * T, BY = (13.4 + N) * T; // Baúl, al sur del taller
const JX = 12 * T, JY = 4.3 * T; // Joyero, detrás de su mostrador

// Lugares con los que se puede interactuar.
const SPOTS = [
  { id: 'herrero', name: 'Herrero', hint: 'Mejorar equipo', x: HX + 10, y: HY, r: 85 },
  { id: 'encantador', name: 'Encantadora', hint: 'Cambiar atributos', x: EX + 20, y: EY, r: 85 },
  { id: 'joyero', name: 'Joyero', hint: 'Comprar y engarzar gemas', x: JX, y: JY + 44, r: 85 },
  { id: 'grieta', name: 'Grieta del Velo', hint: 'Elegir profundidad', x: GX, y: GY, r: 95 },
  { id: 'asalto', name: 'Asalto a los antiguos', hint: 'Elegir antiguo', x: PX, y: PY + 10, r: 85 },
  { id: 'horda', name: 'Horda sin fin', hint: 'Sobrevivir a oleadas infinitas', x: UX, y: UY + 10, r: 75 },
  { id: 'nido', name: 'Nido', hint: 'Huevos y mascotas', x: NX, y: NY, r: 80 },
  { id: 'baul', name: 'Baúl', hint: 'Guardar objetos', x: BX, y: BY, r: 70 },
  { id: 'atlas', name: 'Atlas de Umbra', hint: 'Elegir un nodo', x: AX, y: AY + 10, r: 80 },
];

const PORTAL_SPOT = { id: 'portal', name: 'Portal', hint: 'Volver a la partida', x: RX, y: RY, r: 70 };

// Decorado: [sprite, x, y (base), radio de colisión, voltear]. Los sprites de Codixel van a escala 2.
const PROPS = [...[
  ['pared', 4.2 * T, 7.1 * T, 0], ['forja', 7 * T, 7.4 * T, 30], ['banco', 7.6 * T, 10.6 * T, 26],
  ['barril', 2.4 * T, 9.4 * T, 12], ['caja', 2.6 * T, 10.7 * T, 14], ['caja', 3.3 * T, 11.2 * T, 14], ['farol', 2.3 * T, 7.6 * T, 6],
  ['estatua', 10.6 * T, 4.4 * T, 18], ['estatua', 13.4 * T, 4.4 * T, 18],
  ['tienda', 18.4 * T, 3.8 * T, 40], ['tienda', 21.2 * T, 5.4 * T, 40], ['tienda', 8.4 * T, 14.3 * T, 40],
  ['caja', 18.6 * T, 5.9 * T, 14], ['barril', 19.3 * T, 6.5 * T, 12], ['barril', 18.5 * T, 6.9 * T, 12],
  ['mesa', 19.6 * T, 9.9 * T, 30], ['cristal', 21.3 * T, 9.3 * T, 8], ['farol', 15.6 * T, 8 * T, 6],
  ['caja', 21.8 * T, 11.6 * T, 14], ['caja', 22.3 * T, 12.2 * T, 14],
  ['tronco', 11.2 * T, 12.4 * T, 20], ['tronco', 14.4 * T, 13.4 * T, 20], ['olla', 14.9 * T, 12.2 * T, 10], ['barril', 15.8 * T, 12.6 * T, 12],
  ['farol', 9.8 * T, 12.6 * T, 6], ['caja', 6.6 * T, 13.4 * T, 14], ['caja', 7.1 * T, 14.1 * T, 14],
  ['roca', 15.5 * T, 14.4 * T, 10], ['roca', 3.4 * T, 13.4 * T, 10], ['arbusto', 20.6 * T, 13.4 * T, 0], ['arbusto', 2.9 * T, 3.6 * T, 0],
  ['mesa_atlas', 5.2 * T, 4.9 * T, 0],
].map(([k, x, y, r]) => [k, x, y + N * T, r]),
  // Claro del Joyero
  ['toldo', JX, JY - 6, 0], ['mostrador', JX, JY + 26, 0], ['farol', 8.7 * T, 5.6 * T, 6], ['farol', 14.9 * T, 5.6 * T, 6],
  ['caja', 9.2 * T, 3.9 * T, 14], ['barril', 14.9 * T, 4 * T, 12], ['tienda', 4.6 * T, 4.9 * T, 40], ['tienda', 19.6 * T, 4.4 * T, 40],
  ['tronco', 6.6 * T, 6.4 * T, 20], ['roca', 17.2 * T, 6.6 * T, 10], ['roca', 2.6 * T, 6.6 * T, 10], ['arbusto', 7.2 * T, 3.4 * T, 0], ['arbusto', 17.1 * T, 3.5 * T, 0], ['arbusto', 21.6 * T, 7 * T, 0],
];
// Si no carga el arte de Codixel, se usan los sprites viejos.
const OLD = { pared: null, forja: 'forge', banco: 'table', barril: 'crate', caja: 'crate', farol: 'torch', estatua: 'rock', tienda: 'tent', mesa: 'table', cristal: 'candle', tronco: 'logs', olla: 'anvil', roca: 'rock', arbusto: null, pino: 'tree', toldo: null, mostrador: 'table', mesa_atlas: 'table' };
const TREES = [];
for (let x = 0; x < W; x += 1.3) { TREES.push([x * T + 20, 1.3 * T, (x * 7) % 2]); TREES.push([x * T + 10, H * T + 0.2 * T, (x * 3) % 2]); }
for (let y = 2.4; y < H - 1; y += 1.4) { TREES.push([0.5 * T, y * T, (y * 5) % 2]); TREES.push([W * T - 0.5 * T, y * T, (y * 3) % 2]); }

// Suelo: tierra en los caminos y claros, losas en el taller y en la plaza de la Encantadora, hierba en el resto.
function groundAt(tx, ty) {
  if (tx >= 9 && tx <= 14 && ty >= 3 && ty <= 5) return 'losa'; // puesto del Joyero
  if (tx >= 11 && tx <= 12 && ty >= 6 && ty < N + 3) return 'tierra'; // camino al norte
  ty -= N;
  if (tx >= 2 && tx <= 8 && ty >= 7 && ty <= 11) return 'losa'; // taller
  if (tx >= 16 && tx <= 21 && ty >= 8 && ty <= 11) return 'losa'; // plaza de la Encantadora
  const dg = (tx + 0.5 - 12) ** 2 / 9 + (ty + 0.5 - 7.4) ** 2 / 5;
  if (dg < 1.7) return 'tierra'; // claro de la Grieta (el estrado de piedra es parte del sprite)
  if (tx >= 11 && tx <= 12 && ty >= 3 && ty <= 15) return 'tierra'; // camino norte-sur
  if (ty >= 9 && ty <= 10 && tx >= 8 && tx <= 16) return 'tierra'; // taller ↔ plaza
  const df = (tx + 0.5 - 13) ** 2 / 6 + (ty + 0.5 - 12.6) ** 2 / 3;
  if (df < 1) return 'tierra'; // claro de la fogata
  if (ty >= 4 && ty <= 5 && tx >= 7 && tx <= 16) return 'tierra'; // explanada de los arcos
  return 'hierba';
}

export class Camp {
  // getProfile: personaje activo, para dibujar su mascota y sus huevos.
  constructor(cls, getProfile) {
    this.cls = cls;
    this.getProfile = getProfile;
    this.pet = null;
    this.p = { x: 11.5 * T, y: (14 + N) * T, r: 12, facing: -Math.PI / 2, animT: 0, moving: false };
    this.camX = this.p.x; this.camY = this.p.y;
    this.near = null;
    this.gate = null; // partida que espera al otro lado del portal: { label } o null
    this.t = 0;
    this.shade = new Uint8Array(W * H).map((_, i) => (i * 2654435761) >>> 24);
    this.solids = PROPS.filter((p) => p[3]).map((p) => ({ x: p[1], y: p[2] - p[3] * 0.4, r: p[3] }));
    for (let x = 1.6; x <= 6.8; x += 0.8) this.solids.push({ x: x * T, y: (6.9 + N) * T, r: 14 }); // pared del taller
    this.solids.push({ x: GX, y: GY - 10, r: 34 }); // vórtice de la grieta
    this.solids.push({ x: PX - 36, y: PY - 6, r: 14 }, { x: PX + 36, y: PY - 6, r: 14 }); // pilares del arco
    this.solids.push({ x: UX - 36, y: UY - 6, r: 14 }, { x: UX + 36, y: UY - 6, r: 14 }); // pilares del Umbral
    for (const dx of [-44, -22, 0, 22, 44]) this.solids.push({ x: JX + dx, y: JY + 14, r: 16 }); // mostrador
    for (const dx of [-36, -12, 12, 36]) this.solids.push({ x: AX + dx, y: AY - 12, r: 15 }); // mesa del Atlas
    for (const dx of [-66, 66]) this.solids.push({ x: JX + dx, y: JY - 10, r: 10 }); // postes del toldo
    for (const dx of [-28, 0, 28]) this.solids.push({ x: NX + dx, y: NY - 12, r: 15 }); // nido
    for (const dx of [-14, 14]) this.solids.push({ x: BX + dx, y: BY - 10, r: 15 }); // baúl
    this.solids.push({ x: HX - 14, y: HY - 6, r: 14 }, { x: HX + 34, y: HY - 6, r: 16 }, { x: EX, y: EY - 6, r: 14 }); // NPC y yunque
  }

  // Lugares activos: el portal solo existe mientras hay una partida esperando.
  spots() { return this.gate ? [...SPOTS, PORTAL_SPOT] : SPOTS; }
  // El jugador sale del portal.
  arrive() {
    Object.assign(this.p, { x: RX, y: RY + 26, facing: Math.PI / 2, moving: false });
    this.camX = this.p.x; this.camY = this.p.y;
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
    this.syncPet();
    if (this.pet) this.pet.update(dt, p);
    let best = null, bd = Infinity;
    for (const s of this.spots()) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < s.r && d < bd) { bd = d; best = s; }
    }
    this.near = best;
    const f = 1 - Math.exp(-dt * 6);
    this.camX += (p.x - this.camX) * f; this.camY += (p.y - this.camY) * f;
  }

  syncPet() {
    const a = activePet(this.getProfile());
    if (!a) this.pet = null;
    else if (!this.pet || this.pet.sp !== a.sp || this.pet.rar !== a.rar) { this.pet = new Companion(a.sp, a.rar); this.pet.update(0, this.p); }
  }
  // Lugar bajo un punto del mundo (para tocar o hacer clic sobre un NPC).
  spotAt(wx, wy) {
    return this.spots().find((s) => Math.hypot(wx - s.x, wy - s.y) < 60) || null;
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

    const C = SPR.cp;
    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const s = this.shade[ty * W + tx], k = groundAt(tx, ty);
        if (C) ctx.drawImage(C['t_' + k].frames[s % 6], tx * T, ty * T, T, T);
        else ctx.drawImage((k === 'hierba' ? SPR.camp.grass : SPR.camp.dirt)[s % 6], tx * T, ty * T, T, T);
      }
    }

    // Objetos ordenados por profundidad, con el jugador y los NPC.
    const draw = [];
    const fr = (set, fps, ph = 0) => Math.floor(t * fps + ph) % set.frames.length;
    const prop = (k, x, y, flip = false, ph = 0) => {
      if (C && C[k]) { const set = C[k]; this.shadow(ctx, x, y, set.w * 0.75); drawSpr(ctx, set, fr(set, 8, ph), x, y, 2, flip); return; }
      const o = OLD[k];
      if (o && SPR[o]) { this.shadow(ctx, x, y, SPR[o].w * 1.2); drawSpr(ctx, SPR[o], 0, x, y, 3, flip); }
    };
    PROPS.forEach(([k, x, y], i) => draw.push({ y, f: () => prop(k, x, y, false, i * 1.7) }));
    // Pinos del borde: dos variantes (la segunda más alta), alternando el lado al que miran.
    TREES.forEach(([x, y, v], i) => draw.push({ y, f: () => (C ? drawSpr(ctx, C.pino, v > 0.5 ? 1 : 0, x, y, 2, i % 2 === 1) : drawSpr(ctx, SPR.tree, 0, x, y, 3)) }));
    // Fogata.
    draw.push({ y: FY, f: () => (C ? drawSpr(ctx, C.fogata, fr(C.fogata, 10), FX, FY + 8, 2) : drawSpr(ctx, SPR.logs, 0, FX, FY, 3)) });
    // NPC: el Herrero martilla en su yunque; la Encantadora conjura mirando a su mesa.
    const M = SPR.manim;
    draw.push({ y: HY, f: () => {
      this.shadow(ctx, HX + 10, HY, 34);
      if (M && M.herrero) drawSpr(ctx, M.herrero.idle, fr(M.herrero.idle, 7), HX + 10, HY + 4, 2, false);
      else drawSpr(ctx, SPR.herrero, Math.floor(t * 2) % 2, HX, HY, 3, false);
    } });
    draw.push({ y: EY, f: () => {
      this.shadow(ctx, EX, EY, 16);
      if (M && M.encantadora) drawSpr(ctx, M.encantadora.idle, fr(M.encantadora.idle, 6), EX, EY + 4, 2, false);
      else drawSpr(ctx, SPR.encantadora, Math.floor(t * 2 + 0.5) % 2, EX, EY, 3, true);
    } });
    draw.push({ y: JY, f: () => {
      if (M && M.joyero) drawSpr(ctx, M.joyero.idle, fr(M.joyero.idle, 5), JX, JY + 6, 2, false);
      else drawSpr(ctx, SPR.herrero, Math.floor(t * 2) % 2, JX, JY, 3, false);
    } });
    // Pergaminos que flotan alrededor de la mesa.
    if (C) for (let i = 0; i < 4; i++) {
      const a = t * 0.6 + i * (Math.PI / 2), x = 19.6 * T + Math.cos(a) * 46, y = (8.4 + N) * T + Math.sin(a) * 16 + Math.sin(t * 2 + i) * 5;
      draw.push({ y: (9.9 + N) * T + Math.sin(a) * 4, f: () => drawSpr(ctx, C.pergamino, 0, x, y, 2, i % 2 === 1, 1, 1, Math.sin(t * 1.5 + i) * 0.15) });
    }
    draw.push({ y: GY + 20, f: () => this.renderRift(ctx, GX, GY) });
    draw.push({ y: PY, f: () => this.renderPortal(ctx) });
    draw.push({ y: UY, f: () => this.renderUmbral(ctx) });
    if (this.gate) draw.push({ y: RY, f: () => drawGate(ctx, RX, RY, t) });
    draw.push({ y: BY, f: () => this.renderChest(ctx) });
    draw.push({ y: NY - 4, f: () => this.renderNest(ctx) });
    this.syncPet();
    if (this.pet) draw.push({ y: this.pet.y, f: () => this.pet.render(ctx) });
    const p = this.p;
    draw.push({ y: p.y, f: () => this.renderPlayer(ctx) });
    draw.sort((a, b) => a.y - b.y);
    for (const d of draw) d.f();
    if (!C) { this.flame(ctx, FX, FY - 14, 1); this.flame(ctx, 7 * T, (7.4 + N) * T - 18, 0.55); }

    // Luces cálidas de la fogata, la forja y los faroles.
    ctx.globalCompositeOperation = 'lighter';
    const G = SPR.glow;
    const light = (x, y, s, a) => { ctx.globalAlpha = a; ctx.drawImage(G, x - G.width * s / 2, y - G.height * s / 2, G.width * s, G.height * s); };
    light(FX, FY - 20, 2.6, 0.75 + Math.sin(t * 11) * 0.08);
    light(7 * T, (7.4 + N) * T - 26, 1.5, 0.7 + Math.sin(t * 13) * 0.1);
    light(HX + 34, HY - 18, 0.8, 0.45 + Math.sin(t * 9) * 0.1);
    for (const [k, x, y] of PROPS) if (k === 'farol') light(x + 14, y - 58, 0.7, 0.55 + Math.sin(t * 7 + x) * 0.06);
    light(4.2 * T + 2, (7.1 + N) * T - 46, 0.5, 0.5);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // Brillo violeta de la grieta, turquesa de la mesa y azul del arco (tintes con 'lighter' sobre un círculo)
    ctx.globalCompositeOperation = 'lighter';
    const tint = (x, y, r, c) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    tint(GX, GY - 40, 160 + Math.sin(t * 2) * 10, 'rgba(120,60,210,0.38)');
    tint(19.6 * T, (9.9 + N) * T - 30, 80, 'rgba(70,220,200,0.32)');
    tint(21.3 * T, (9.3 + N) * T - 62, 40, 'rgba(80,240,230,0.35)');
    tint(EX + 10, EY - 34, 40, 'rgba(70,230,210,0.3)');
    tint(JX, JY - 20, 120, 'rgba(255,160,70,0.14)');
    tint(PX, PY - 64, 110 + Math.sin(t * 2.4) * 8, 'rgba(70,110,255,0.32)');
    tint(AX, AY - 70, 70 + Math.sin(t * 2.2) * 6, 'rgba(150,80,255,0.3)');
    tint(UX, UY - 64, 110 + Math.sin(t * 2.9) * 8, 'rgba(255,70,40,0.3)');
    ctx.globalCompositeOperation = 'source-over';
    if (this.gate) tint(RX, RY - 42, 90 + Math.sin(t * 2.6) * 6, 'rgba(50,220,205,0.3)');
    const gx = GX, gy = GY - 20;

    // Indicador sobre el lugar cercano, y siempre sobre el portal con el tiempo que le queda
    const sign = (label, x, y) => {
      ctx.font = '15px "Pixelify Sans", system-ui';
      ctx.textRendering = 'optimizeSpeed'; // sin ligaduras: «fi» se lee como una A
      ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 18;
      ctx.fillStyle = 'rgba(10,6,14,0.85)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - 16), Math.round(w), 22);
      ctx.strokeStyle = '#e0b050'; ctx.lineWidth = 2; ctx.strokeRect(Math.round(x - w / 2), Math.round(y - 16), Math.round(w), 22);
      ctx.fillStyle = '#ffe8b0'; ctx.fillText(label, x, y);
    };
    if (this.gate) sign(this.gate.label, RX, RY - 100);
    if (this.near && this.near.id !== 'portal') {
      const s = this.near;
      const y = s.id === 'grieta' ? gy - 80 : s.id === 'asalto' || s.id === 'horda' || s.id === 'joyero' ? s.y - 160 : s.id === 'atlas' ? s.y - 116 : s.y - 100 - Math.abs(Math.sin(t * 4)) * 4;
      sign(s.name, s.x, y);
    }
    ctx.restore();

    // Viñeta nocturna
    if (!this.vig || this.vig.width !== Math.round(VW) || this.vig.height !== Math.round(VH)) {
      const c = makeCanvas(Math.round(VW), Math.round(VH));
      const v = ctx2d(c);
      const g = v.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.3, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
      g.addColorStop(0, 'rgba(0,0,10,0)'); g.addColorStop(1, 'rgba(0,0,10,0.8)');
      v.fillStyle = g; v.fillRect(0, 0, VW, VH);
      this.vig = c;
    }
    ctx.drawImage(this.vig, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // Grieta de Umbra: vórtice violeta sobre su estrado (Codixel) o anillos de píxeles si no cargó el arte.
  renderRift(ctx, gx, gy) {
    const t = this.t;
    if (SPR.cp && SPR.cp.portal) {
      const S = SPR.cp.portal;
      drawSpr(ctx, S, Math.floor(t * 10) % S.frames.length, gx, gy + 20, 2);
      for (let i = 0; i < 8; i++) { // motas que suben
        const ph = (t * 0.6 + i / 8) % 1;
        ctx.fillStyle = `rgba(200,160,255,${1 - ph})`;
        ctx.fillRect(Math.round(gx + Math.sin(i * 2.3 + t) * 30), Math.round(gy - 40 - ph * 70), 3, 3);
      }
      return;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath(); ctx.ellipse(gx, gy + 18, 54, 16, 0, 0, Math.PI * 2); ctx.fill();
    for (let ring = 0; ring < 3; ring++) {
      const n = 22 + ring * 6, R = 44 - ring * 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * (ring % 2 ? -1.2 : 0.9);
        ctx.fillStyle = ring === 0 ? (i % 3 ? '#7a4ae0' : '#c9a0ff') : ring === 1 ? '#5a2ab0' : '#2a104a';
        const sz = ring === 0 ? 6 : 5;
        ctx.fillRect(Math.round(gx + Math.cos(a) * R) - sz / 2, Math.round(gy + Math.sin(a) * R * 0.75) - sz / 2, sz, sz);
      }
    }
  }

  // Nido con hasta tres huevos. Los que ya se pueden abrir tiemblan y brillan.
  renderNest(ctx) {
    const C = SPR.cp, pets = this.getProfile().pets, eggs = pets ? [...pets.eggs].sort((a, b) => a.left - b.left).slice(0, 3) : [];
    if (!C || !C.nido) { ctx.fillStyle = '#5a3a1c'; ctx.fillRect(NX - 40, NY - 20, 80, 22); return; }
    this.shadow(ctx, NX, NY - 4, 60);
    drawSpr(ctx, C.nido, 0, NX, NY + 4, 2);
    eggs.forEach((e, i) => {
      const x = NX + (i - (eggs.length - 1) / 2) * 38, ready = !e.left, a = ready ? Math.sin(this.t * 18 + i) * 0.09 * Math.max(0, Math.sin(this.t * 2.5 + i)) : 0;
      if (ready) { ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(this.t * 4); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glow, x - 45, NY - 75, 90, 90); ctx.restore(); }
      drawSpr(ctx, C[`huevo_${e.sp}`], 0, x, NY - 12, 1.5, false, 1, 1, a);
    });
  }

  // Umbral de la Horda: el mismo arco con un velo carmesí y brasas que suben.
  renderUmbral(ctx) {
    const t = this.t, A = SPR.cp && SPR.cp.umbral;
    this.shadow(ctx, UX, UY, 56);
    if (A) drawSpr(ctx, A, Math.floor(t * 9) % A.frames.length, UX, UY + 4, 2);
    else { ctx.fillStyle = '#3a3a5e'; ctx.fillRect(UX - 38, UY - 90, 76, 92); ctx.fillStyle = '#8a1420'; ctx.fillRect(UX - 26, UY - 78, 52, 80); }
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.7 + i / 6) % 1;
      ctx.fillStyle = `rgba(255,${120 + i * 20},60,${1 - ph})`;
      ctx.fillRect(Math.round(UX + Math.sin(i * 2.1 + t) * 22), Math.round(UY - 30 - ph * 100), 3, 3);
    }
  }

  // Portal del Asalto: arco de piedra fría con un velo azul y violeta que gira.
  renderPortal(ctx) {
    const t = this.t, x = PX, y = PY;
    if (SPR.cp && SPR.cp.arco) {
      const A = SPR.cp.arco;
      this.shadow(ctx, x, y, 56);
      drawSpr(ctx, A, Math.floor(t * 8) % A.frames.length, x, y + 4, 2);
      for (let i = 0; i < 6; i++) { // motas frías que suben
        const ph = (t * 0.5 + i / 6) % 1;
        ctx.fillStyle = `rgba(150,180,255,${1 - ph})`;
        ctx.fillRect(Math.round(x + Math.sin(i * 2.1 + t) * 22), Math.round(y - 30 - ph * 100), 3, 3);
      }
      return;
    }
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

  // Baúl: se abre cuando el jugador está cerca.
  renderChest(ctx) {
    const A = SPR.cp && SPR.cp.necropolis_cofre;
    this.shadow(ctx, BX, BY, 30);
    if (A) drawSpr(ctx, A, this.near && this.near.id === 'baul' ? 1 : 0, BX, BY + 4, 2);
    else drawSpr(ctx, SPR.crate, 0, BX, BY, 3);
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
