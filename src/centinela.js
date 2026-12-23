// Centinela: Furia de sangre. Sus habilidades gastan vida, la vida que le falta le da daño y la recupera golpeando.
// Se mezcla en la clase Rift (ver el final de src/rift.js), así que `this` es la grieta, el asalto o la horda.
import { drawFx } from './sprites.js';
import { UL } from './ultimates.js';

const RED = '#ff3a4a';

export const CE = {
  fury: 0.5, furyTal: 0.05, // % de daño por cada 1% de vida que falta (y lo que suma cada punto de Al borde)
  // Tajo: combo de 3; el tercero es Golpe Sediento.
  combo: [1, 1, 1.7], comboReset: 1.4, finRange: 1.2, finArc: 2.4, heal: 0.003, healMax: 0.01, finHeal: 0.015,
  // En la Horda sin fin hay un solo equilibrio para todas las clases: la Furia y el Golpe Sediento dan menos daño.
  horde: { fury: 0.4, fin: 1.2 },
  // Habilidades que gastan vida (fracción de la vida actual, así que nunca matan).
  whirl: { cost: 0.06, coef: 1.15, horde: 0.85, r: 115, hits: 3, extra: 4, every: 0.17 }, // horde: daño en la Horda sin fin
  harvest: { cost: 0.12, coef: 2.2, r: 170, stun: 1.6, heal: 0.02, max: 6, boss: 3 }, // boss: por cuántas criaturas cura un jefe
  oath: { cost: 0.15, time: 6, heal: 2 },
  charge: { heal: 0.015, max: 4 },
};

export const centinela = {
  // ---------- Furia de sangre ----------
  // Daño extra (en tanto por uno) por la vida que falta.
  bloodFury() {
    if (this.cls !== 'centinela') return 0;
    const p = this.player;
    return (CE.fury + CE.furyTal * this.tal('r2')) * Math.max(0, 1 - p.hp / p.maxHp) * (this.horde ? CE.horde.fury : 1);
  },
  // Gasta vida. En la Horda las habilidades se lanzan solas y no cuestan nada.
  spendBlood(frac) {
    const p = this.player;
    if (this.horde) return;
    const v = p.hp * frac;
    p.hp -= v;
    this.text(p.x, p.y - 40, `-${Math.max(1, Math.round(v))}`, '#c02838', 13);
  },
  // Cura por golpear; Juramento la duplica. Contra los antiguos rinde la mitad, como el robo de vida.
  drinkBlood(frac) { return this.necroHeal(frac * (this.player.buffs.fury > 0 ? CE.oath.heal : 1)); },
  bloodMotes(list) {
    list.slice(0, 5).forEach((m, k) => this.effects.push({ kind: 'lifemote', blood: true, x: m.x, y: m.y - 10, t: 0.45 + k * 0.04, max: 0.45 + k * 0.04, bend: (k % 2 ? 1 : -1) * 36 }));
  },

  // ---------- Tajo ----------
  sentinelSlash() {
    const p = this.player, st = this.st, a = p.facing;
    if (p.comboT > CE.comboReset) p.combo = 0;
    const step = p.combo % 3, fin = step === 2;
    p.combo = step + 1; p.comboT = 0;
    p.swingT = 0.22; p.special = fin;
    p.atkAnim = p.atkMax = fin ? 0.34 : 0.24;
    const wide = st.powers.has('torrente') ? 2.6 : 1.9;
    const arc = fin ? Math.max(CE.finArc, wide) : wide, range = this.slashRange() * (fin ? CE.finRange : 1);
    p.swingDir = p.swingDir === 1 ? -1 : 1;
    if (!fin || !this.fx('tajo_sangre', p.x, p.y - 6, range, 0.3, { a, flip: p.swingDir < 0 })) {
      this.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a, arc, r: range, t: 0.18, max: 0.18, dir: p.swingDir, color: fin ? RED : '#f0e8ff' });
    }
    const coef = this.C.basicCoef * (1 + 0.08 * this.tal('s1')) * (fin && this.horde ? CE.horde.fin : CE.combo[step]);
    const hits = this.inCone(range, arc);
    for (const m of hits) {
      this.damageMonster(m, this.rollDamage(coef, m, false, 'melee'), { kb: fin ? 200 : 140, from: p });
      this.gemHit(m);
    }
    if (hits.length) {
      this.shake = Math.max(this.shake, fin ? 5 : 2);
      // Cada Tajo que acierta cura un poco; Sed (r1) cura más por golpe, hasta 3 golpes; Golpe Sediento, mucho más.
      const thirst = fin && !this.horde;
      this.drinkBlood(Math.min(CE.healMax, CE.heal * hits.length) + 0.002 * this.tal('r1') * Math.min(3, hits.length) + (thirst ? CE.finHeal : 0));
      if (thirst) this.bloodMotes(hits.slice(0, 3));
    }
    // Onda de acero: Tercer golpe (s3), el poder mítico y la Espada del Juramento.
    const third = fin && this.tal('s3'), oath = this.inOath();
    if (st.powers.has('eco') || third || oath) {
      this.projectiles.push({ x: p.x + Math.cos(a) * 20, y: p.y - 6 + Math.sin(a) * 20, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
        r: third ? 16 : 12, coef: Math.max(third ? 1.4 : 0.8, oath ? UL.espada.wave : 0), life: 0.6, owner: 'player', pierce: true, hit: new Set(), color: third ? '#ffe8b0' : '#f0e8ff', wave: true, spectral: true, wfx: 'onda', kind: 'proj' });
    }
  },

  // ---------- Torbellino ----------
  sentinelWhirl() {
    const p = this.player, W = CE.whirl;
    this.spendBlood(W.cost);
    const n = W.hits * (this.st.powers.has('meteoroDoble') ? 2 : 1) + (this.tal('s6') ? W.extra : 0);
    p.spins = { n, t: 0 };
    p.swingT = n * W.every;
    this.updateSpins(0);
  },
  updateSpins(dt) {
    const p = this.player, S = p.spins, W = CE.whirl;
    if (!S) return;
    S.t -= dt;
    if (S.t > 0) return;
    S.t += W.every;
    if (--S.n <= 0) p.spins = null;
    const r = W.r * (1 + 0.08 * this.tal('s5')), coef = (this.horde ? W.horde : W.coef) * (1 + 0.12 * this.tal('s4'));
    if (!this.fx('whirl', p.x, p.y - 6, r, 0.24, { follow: true })) this.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a: p.facing, arc: Math.PI * 2, r, t: 0.24, max: 0.24, dir: 1, color: '#ffd0a0' });
    for (const m of this.inCone(r, Math.PI * 2)) this.damageMonster(m, this.rollDamage(coef, m, true, 'melee'), { kb: 70, from: p });
    this.shake = Math.max(this.shake, 3);
  },

  // ---------- Embestida ----------
  sentinelCharge(mx, my) {
    const p = this.player, a = this.input.auto && (mx || my) ? p.moveDir : p.facing;
    p.facing = a;
    p.charge = { vx: Math.cos(a) * 1100, vy: Math.sin(a) * 1100, t: 0.22, hit: new Set(), blood: true };
    p.invuln = Math.max(p.invuln, 0.3);
  },
  // Cada criatura arrollada (hasta 4) devuelve vida.
  chargeBlood(c, m) {
    if (this.horde || c.hit.size > CE.charge.max) return;
    this.drinkBlood(CE.charge.heal);
    this.bloodMotes([m]);
  },

  // ---------- Cosecha Roja ----------
  sentinelHarvest() {
    const p = this.player, H = CE.harvest;
    this.spendBlood(H.cost);
    p.castT = 0.25; p.special = true; p.atkAnim = p.atkMax = 0.4;
    const hits = this.inCone(H.r, Math.PI * 2);
    this.playerBlast(p.x, p.y, H.r, H.coef, RED, true, H.stun + 0.3 * this.tal('b4'), 'cosecha', { alpha: 0.6 });
    const n = Math.min(H.max, hits.reduce((s, m) => s + (m.guardian ? H.boss : 1), 0));
    if (n) {
      const v = this.drinkBlood(H.heal * n);
      this.bloodMotes(hits);
      this.text(p.x, p.y - 30, `+${Math.round(v)}`, '#50ff70', 16);
    }
    this.shake = Math.max(this.shake, 7);
  },

  // ---------- Juramento ----------
  sentinelOath() {
    const p = this.player;
    this.spendBlood(CE.oath.cost);
    p.buffs.fury = CE.oath.time * (this.st.powers.has('furiaEterna') ? 2 : 1);
    this.onMessage('¡Juramento!', RED);
    this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 60, t: 0.4, max: 0.4, color: RED });
  },

  // ---------- Dibujo ----------
  // Aura de sangre a los pies y gotas que suben: más cuanta más Furia.
  renderBlood(ctx, now) {
    const p = this.player, k = Math.min(1, this.bloodFury() / CE.fury);
    if (k < 0.12) return;
    ctx.save();
    ctx.globalAlpha = 0.12 + 0.3 * k; ctx.fillStyle = '#d01828';
    const r = 20 + 12 * k + Math.sin(now * 6) * 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    const n = Math.round(3 + 9 * k);
    for (let i = 0; i < n; i++) {
      const u = (now * (0.7 + 0.5 * k) + i * 0.381) % 1, a = i * 2.39996;
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9; ctx.fillStyle = i % 3 ? '#d82a38' : '#ff8a80';
      const s = i % 3 ? 3 : 2;
      ctx.fillRect(Math.round(p.x + Math.cos(a) * r * 0.9), Math.round(p.y + 10 + Math.sin(a) * r * 0.35 - u * 46), s, s + 1);
    }
    ctx.restore();
  },
  renderBloodMote(ctx, x, y, now) {
    if (!drawFx(ctx, 'gota', Math.floor(now * 12) % 4, x, y, 2)) { ctx.fillStyle = RED; ctx.fillRect(x - 3, y - 3, 6, 6); }
  },
};
