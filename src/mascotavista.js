// La mascota que acompaña al jugador, en el campamento y en las partidas: sigue sus pasos y se dibuja.
import { SPR, drawSpr } from './sprites.js';
import { PETS } from './mascotas.js';
import { RARITY } from './loot.js';

const BEHIND = 54, SCALE = 1.5, FLY = 20; // distancia al jugador, tamaño y altura de vuelo

export class Companion {
  constructor(sp, rar) {
    this.sp = sp; this.rar = rar; this.fly = !!PETS[sp].fly;
    this.isPet = true;
    this.steps = []; // últimos pasos del jugador: por ellos siempre se puede andar
    this.t = Math.random() * 6; this.flip = false; this.moving = false;
    this.x = null;
  }
  // goal: sitio al que ir a buscar algo (solo las que vuelan, porque no miran las paredes).
  update(dt, p, goal = null) {
    this.t += dt;
    const S = this.steps, end = S[S.length - 1];
    if (this.x === null || Math.hypot(p.x - this.x, p.y - this.y) > 900) { this.x = p.x - 24; this.y = p.y + 4; S.length = 0; }
    if (!end || Math.hypot(p.x - end.x, p.y - end.y) > 10) { S.push({ x: p.x, y: p.y }); if (S.length > 40) S.shift(); }
    let to = goal, sp = 640;
    if (!to) {
      // El paso que queda a la distancia de seguimiento, contando hacia atrás.
      let left = BEHIND, at = p;
      to = null;
      for (let i = S.length - 1; i >= 0 && !to; i--) { left -= Math.hypot(S[i].x - at.x, S[i].y - at.y); at = S[i]; if (left <= 0) to = at; }
      // Con el jugador quieto, vuelve a su lado si se había alejado.
      if (!to && Math.hypot(p.x - this.x, p.y - this.y) > BEHIND) to = p;
      if (!to) { this.moving = false; return; }
      sp = Math.max(60, Math.hypot(to.x - this.x, to.y - this.y) * 7);
    }
    const dx = to.x - this.x, dy = to.y - this.y, d = Math.hypot(dx, dy), step = Math.min(d, sp * dt);
    this.moving = d > 3;
    if (!this.moving) return;
    this.x += (dx / d) * step; this.y += (dy / d) * step;
    if (Math.abs(dx) > 2) this.flip = dx < 0;
  }
  render(ctx) {
    const A = SPR.pets && SPR.pets[this.sp];
    if (!A || this.x === null) return;
    const set = this.moving ? A.walk : A.idle, up = this.fly ? FLY + Math.sin(this.t * 3) * 3 : 0;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(this.x, this.y + 9, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (this.rar !== 'comun') { ctx.globalAlpha = 0.55; ctx.strokeStyle = RARITY[this.rar].color; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y + 9, 18, 6.5, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    drawSpr(ctx, set, Math.floor(this.t * (this.fly || this.moving ? 11 : 5)) % set.frames.length, this.x, this.y + 12 - up, SCALE, this.flip);
  }
}
