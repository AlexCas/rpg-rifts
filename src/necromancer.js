// Necromancer: Siega, Garra del Osario, Alzar Esqueletos, Estallido de Huesos y Paso de Sombras, y los
// esqueletos que pelean a su lado. Se mezcla en la clase Rift (ver el final de src/rift.js), así que `this`
// es la grieta, el asalto o la horda.
import { SPR, drawFx, sprName, CLASS_SCALE, MOB_SCALE } from './sprites.js';

const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

export const NC = {
  max: 6, life: 10, perCast: 2, // esqueletos a la vez, segundos que duran y cuántos salen por pozo
  coef: 0.6, atkCd: 0.9, swing: 0.36, speed: 225, sight: 380, leash: 520,
  castRange: 380, graspR: 95, graspCoef: 3.4, graspDelay: 0.4,
  burstR: 105, burstCoef: 1.5, heal: 0.05, // estallido de cada esqueleto y vida que devuelve
  step: 220,
};
const GREEN = '#46c08c';

export const necromancer = {
  reapRange() { return this.st.powers.has('torrente') ? 100 : 78; },

  // Punto apuntado, a un máximo de `range`. floor: retrocede hasta suelo libre y a la vista.
  aimPoint(aim, range, floor = false) {
    const p = this.player, a = p.facing;
    let d = Math.min(range, Math.hypot(aim.x - p.x, aim.y - p.y));
    const at = (k) => ({ x: p.x + Math.cos(a) * k, y: p.y + Math.sin(a) * k });
    if (floor) while (d > 0 && (this.wallAt(at(d).x, at(d).y) || !this.lineOfSight(p.x, p.y, at(d).x, at(d).y))) d = Math.max(0, d - 10);
    return at(d);
  },
  // Curación propia de la clase: contra los antiguos rinde la mitad, como el robo de vida.
  necroHeal(frac) {
    const p = this.player, v = p.maxHp * frac * this.leechRule().mult;
    p.hp = Math.min(p.maxHp, p.hp + v);
    return v;
  },

  // Siega (básico): arco amplio delante. Emboscada (n6) la convierte en un giro completo tras Paso de Sombras.
  necroReap() {
    const p = this.player, st = this.st, a = p.facing;
    const wide = st.powers.has('torrente'), ambush = p.ambushT > 0, range = this.reapRange();
    p.ambushT = 0;
    p.swingT = 0.2; p.atkAnim = 0.24;
    p.swingDir = p.swingDir === 1 ? -1 : 1;
    const name = ambush ? 'nspin' : wide ? 'nreap_wide' : 'nreap';
    this.effects.push({ kind: 'fx', name, x: p.x, y: p.y - 6, a, flip: p.swingDir < 0, scale: range / (ambush ? 44 : 40), t: 0.22, max: 0.22 });
    const hits = this.inCone(range, ambush ? Math.PI * 2 : wide ? 2.9 : 2.2);
    const coef = this.C.basicCoef * (1 + 0.08 * this.tal('n1')) * (ambush ? 2.5 : 1);
    for (const m of hits) {
      this.damageMonster(m, this.rollDamage(coef, m, false, 'melee'), { kb: 110, from: p });
      this.gemHit(m);
      // Marca de la muerte (n3): remata a las criaturas malheridas. Ni jefes ni piezas de los antiguos.
      if (this.tal('n3') && m.hp > 0 && !m.guardian && !m.role && this.targetable(m) && !(m.shieldT > 0) && m.hp < m.maxHp * (m.elite === 'rare' || m.elite === 'champion' ? 0.08 : 0.15)) {
        this.text(m.x, m.y - m.r - 20, 'Segado', '#7dffc0', 14);
        this.damageMonster(m, { amount: m.hp, crit: false }, { kb: 60, from: p, quiet: true });
      }
    }
    if (hits.length) {
      this.shake = Math.max(this.shake, ambush ? 5 : 2);
      if (this.tal('n5')) this.necroHeal(0.003 * this.tal('n5'));
    }
    if (st.powers.has('eco')) {
      this.projectiles.push({ x: p.x + Math.cos(a) * 24, y: p.y - 6 + Math.sin(a) * 24, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
        r: 20, coef: 0.8, life: 0.55, owner: 'player', pierce: true, hit: new Set(), color: '#a0ffd0', spectral: true, kind: 'melee' });
    }
  },

  // Garra del Osario (secundaria): se abre un pozo y brota una mano que golpea el área.
  necroGrasp(aim) {
    const p = this.player, q = this.aimPoint(aim, NC.castRange);
    p.castT = 0.2; p.atkAnim = 0.24;
    this.castGrasp(q.x, q.y);
    if (this.st.powers.has('meteoroDoble')) this.castGrasp(q.x, q.y, 1, NC.graspDelay + 0.75);
    // Cementerio (h6): dos manos menores a los lados.
    if (this.tal('h6')) for (const s of [-1, 1]) {
      const a = p.facing + s * Math.PI / 2, d = 85 * (1 + 0.1 * this.tal('h2'));
      this.castGrasp(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 0.7, NC.graspDelay + 0.2, 0.6);
    }
  },
  castGrasp(x, y, size = 1, delay = NC.graspDelay, dmg = 1) {
    this.hazards.push({ owner: 'player', kind: 'grasp', pit: true, x, y, r: NC.graspR * (1 + 0.1 * this.tal('h2')) * size, t: delay, max: delay, life: 0.8, size,
      coef: NC.graspCoef * (1 + 0.12 * this.tal('h1')) * dmg, color: GREEN });
  },
  graspErupt(h) {
    for (const m of this.monsters) {
      if (m.hp <= 0 || dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
      this.damageMonster(m, this.rollDamage(h.coef, m, true), { kb: 50, from: h });
      if (m.hp <= 0) continue;
      // Presa (h3) y Podredumbre (h5).
      if (this.tal('h3')) { if (m.guardian) m.slow = Math.max(m.slow, 1.2); else m.frozen = Math.max(m.frozen, 1.2); }
      if (this.tal('h5')) m.rotT = 4;
    }
    this.shake = Math.max(this.shake, 5 * h.size);
    // En la Horda, la mano deja un esqueleto (nivel 3 del arma de clase).
    if (this.tal('hordeBones') && h.size === 1) this.summonBones(h.x, h.y, 1);
  },

  // Alzar Esqueletos (control): un pozo en el punto elegido del que salen dos.
  necroRaise(aim) {
    const p = this.player, q = this.aimPoint(aim, NC.castRange, true);
    p.castT = 0.2; p.atkAnim = 0.24;
    p.castPos = q; // dónde cae, para la Amatista
    this.hazards.push({ owner: 'player', kind: 'grave', pit: true, x: q.x, y: q.y, r: 56, t: 0.3, max: 0.3, life: 0.8, color: GREEN });
  },
  summonBones(x, y, n = NC.perCast) {
    for (let k = 0; k < n; k++) {
      // Con el grupo completo, el más viejo se deshace y deja su sitio.
      const own = this.minions.filter((s) => !s.night);
      if (own.length >= NC.max) { this.crumble(own[0]); this.minions.splice(this.minions.indexOf(own[0]), 1); }
      this.addBone(x + (n > 1 ? (k ? 20 : -20) : 0), y + (k % 2) * 6, { flip: k % 2 === 1 });
    }
  },
  // extra.night: esqueleto de la Noche de los Muertos (ultimates.js).
  addBone(x, y, extra = {}) {
    const s = { minion: true, x, y, r: 11, t: NC.life, rise: 0.45, swing: 0, atkT: 0, think: 0, target: null, flip: false, seed: Math.random() * 10, slot: this.boneN = ((this.boneN || 0) + 1) % NC.max, ...extra };
    this.collide(s);
    this.minions.push(s);
  },
  crumble(s) { this.effects.push({ kind: 'poof', puff: 'puff_green', x: s.x, y: s.y, t: 0.4, max: 0.4, color: GREEN }); },

  // Estallido de Huesos (potenciador): cada esqueleto explota y devuelve vida.
  necroDetonate() {
    const p = this.player, st = this.st, list = this.minions, n = list.length;
    this.minions = [];
    const eternal = st.powers.has('furiaEterna');
    const coef = NC.burstCoef * (1 + 0.12 * this.tal('c4')) * (1 + (st.legion || 0) / 100);
    for (const s of list) {
      this.playerBlast(s.x, s.y, NC.burstR, coef, GREEN, true, 0, 'boneburst', { alpha: 0.7 });
      for (let k = 0; k < 3; k++) this.effects.push({ kind: 'lifemote', x: s.x + (k - 1) * 12, y: s.y - 14, t: 0.5 + k * 0.08, max: 0.5 + k * 0.08, bend: (k - 1) * 50 });
    }
    const healed = this.necroHeal((NC.heal + 0.01 * this.tal('c5')) * Math.min(NC.max, n) * (eternal ? 2 : 1));
    this.text(p.x, p.y - 34, `+${Math.round(healed)}`, '#50ff70', 18);
    this.shake = Math.max(this.shake, 4 + n);
    // Sin duración propia: solo cuenta tiempo para el poder mítico y para los espectros del Ópalo.
    if (eternal || this.gem('opalo')) p.buffs.fury = 6;
    // No hay descanso (c6): por cada dos que explotan, uno vuelve a levantarse.
    if (this.tal('c6')) for (const s of list.slice(0, Math.floor(n / 2))) this.summonBones(s.x, s.y, 1);
  },

  // Paso de Sombras (movilidad): se hunde en su sombra y brota más adelante.
  necroStep(mx, my) {
    const p = this.player, ox = p.x, oy = p.y;
    const a = this.input.auto && (mx || my) ? p.moveDir : p.facing;
    let best = 0;
    for (let d = 10; d <= NC.step; d += 10) {
      if (this.wallAt(ox + Math.cos(a) * d, oy + Math.sin(a) * d)) break;
      best = d;
    }
    p.x = ox + Math.cos(a) * best; p.y = oy + Math.sin(a) * best;
    this.collide(p);
    p.invuln = Math.max(p.invuln, 0.35);
    p.vanish = 0.16;
    const flip = Math.cos(a) < 0;
    for (let i = 1; i < 5; i++) this.effects.push({ kind: 'sombra', x: ox + (p.x - ox) * i / 5, y: oy + (p.y - oy) * i / 5, t: 0.16 + i * 0.06, max: 0.4, flip });
    this.effects.push({ kind: 'fx', name: 'shade', x: ox, y: oy, dy: -22, scale: 2, t: 0.4, max: 0.4 });
    this.effects.push({ kind: 'fx', name: 'shade', x: p.x, y: p.y, dy: -22, scale: 2, t: 0.3, max: 0.3, rev: true });
    if (this.st.powers.has('pasoSombrio')) this.playerBlast(ox, oy, 110, 2.5, '#6a5490', true);
    if (this.tal('n6')) p.ambushT = 3;
  },

  // ---------- Esqueletos ----------
  // Buscan a la criatura más cercana (repartiéndose), la golpean y, si no hay ninguna, siguen al jugador.
  // Las criaturas no los atacan: solo se acaban con el tiempo o con el Estallido.
  updateMinions(dt) {
    const p = this.player;
    p.vanish = Math.max(0, (p.vanish || 0) - dt);
    p.ambushT = Math.max(0, (p.ambushT || 0) - dt);
    if (!this.minions.length) return;
    const over = this.state === 'complete' || p.dead;
    for (const s of this.minions) {
      s.t -= dt;
      if (s.t <= 0 || over) { s.dead = true; this.crumble(s); continue; }
      s.moving = false;
      if (s.rise > 0) { s.rise -= dt; continue; }
      s.atkT -= dt; s.think -= dt;
      const dp = Math.hypot(p.x - s.x, p.y - s.y);
      if (dp > NC.leash) {
        // Se quedó muy atrás: vuelve a brotar junto al jugador.
        this.crumble(s);
        const q = this.scatter(p, 50);
        s.x = q.x; s.y = q.y; s.rise = 0.45; s.target = null; s.swing = 0;
        continue;
      }
      if (s.swing > 0) {
        const before = s.swing;
        s.swing -= dt;
        const m = s.target;
        if (before > NC.swing / 2 && s.swing <= NC.swing / 2 && m && m.hp > 0 && this.monsters.includes(m)) {
          const coef = NC.coef * (1 + 0.12 * this.tal('c1')) * (1 + (this.st.legion || 0) / 100);
          this.using(s.night ? 6 : 3, () => this.damageMonster(m, this.rollDamage(coef, m, false, 'minion'), { kb: 30, from: s }));
        }
        continue;
      }
      if (s.think <= 0 || !s.target || s.target.hp <= 0 || !this.targetable(s.target)) { s.think = 0.4; s.target = this.boneTarget(s); }
      const m = s.target;
      let dir = null, speed = NC.speed;
      if (m) {
        const d = Math.hypot(m.x - s.x, m.y - s.y) || 1;
        s.flip = m.x < s.x;
        if (d < m.r + s.r + 18) { if (s.atkT <= 0) { s.atkT = NC.atkCd; s.swing = NC.swing; } continue; }
        dir = { x: (m.x - s.x) / d, y: (m.y - s.y) / d };
      } else {
        // Formación: cada uno guarda su sitio alrededor del jugador.
        const a = (s.slot / NC.max) * Math.PI * 2, tx = p.x + Math.cos(a) * 58, ty = p.y + Math.sin(a) * 46, d = Math.hypot(tx - s.x, ty - s.y);
        if (d < 14) { s.flip = Math.cos(p.facing) < 0; continue; }
        speed = Math.min(300, 120 + d * 2);
        dir = this.lineOfSight(s.x, s.y, p.x, p.y) ? { x: (tx - s.x) / d, y: (ty - s.y) / d } : this.flowDir(s);
        if (dir && Math.abs(dir.x) > 0.2) s.flip = dir.x < 0;
      }
      if (!dir) continue;
      this.move(s, dir.x * speed * dt, dir.y * speed * dt);
      s.moving = true;
    }
    this.minions = this.minions.filter((s) => !s.dead);
    // Que no se amontonen unos sobre otros.
    for (let i = 0; i < this.minions.length; i++) for (let j = i + 1; j < this.minions.length; j++) {
      const a = this.minions[i], b = this.minions[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 24 || a.rise > 0 || b.rise > 0) continue;
      const k = (24 - d) / 2 * Math.min(1, dt * 12), ux = d ? dx / d : 1, uy = d ? dy / d : 0;
      this.move(a, -ux * k, -uy * k); this.move(b, ux * k, uy * k);
    }
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  },
  boneTarget(s) {
    const p = this.player;
    let best = null, bd = Infinity;
    for (const m of this.monsters) {
      if (m.hp <= 0 || !this.targetable(m)) continue;
      const d = Math.hypot(m.x - s.x, m.y - s.y), dp = Math.hypot(m.x - p.x, m.y - p.y);
      // No despiertan a los grupos lejanos que el jugador aún no ha provocado.
      if (d > NC.sight || dp > NC.leash - 40 || (!m.aggro && dp > 280)) continue;
      const score = d + 45 * this.minions.filter((o) => o !== s && o.target === m).length;
      if (score < bd && this.lineOfSight(s.x, s.y, m.x, m.y)) { bd = score; best = m; }
    }
    return best;
  },

  // ---------- Dibujo ----------
  // Pozo en el suelo: se abre mientras h.t > 0, gira y al final se cierra. El círculo fino marca el alcance real.
  renderPit(ctx, h, now) {
    const open = h.t > 0 ? 1 - h.t / h.max : 1, close = h.t > 0 ? 1 : Math.min(1, h.life / 0.25);
    if (h.kind === 'grasp' && h.t > 0) {
      ctx.globalAlpha = 0.6; ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.globalAlpha = close;
    const fr = h.t > 0 ? Math.min(3, Math.floor(open * 4)) : 4 + Math.floor(now * 10) % 6;
    if (!drawFx(ctx, 'pit', fr, h.x, h.y, (h.r * 0.8 / 27) * (0.4 + 0.6 * close))) {
      ctx.fillStyle = '#04120f'; ctx.strokeStyle = h.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.8 * open * close, h.r * 0.43 * open * close, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  },
  // Mano que brota del pozo (se ordena por profundidad con las criaturas).
  renderHand(ctx, h) {
    const set = SPR.fx && SPR.fx.bonehand;
    if (!set) return;
    const k = 1 - h.life / 0.8;
    this.drawSprite(ctx, set, Math.min(set.frames.length - 1, Math.floor(k * set.frames.length)), h.x, h.y + 12, Math.max(1.5, Math.round(h.r / 95 * 4) / 2), Math.cos(this.player.facing) < 0);
  },
  renderMinion(ctx, s, now) {
    const A = SPR.manim && SPR.manim.esqueleto;
    let set = SPR.archer, frame = 0, scale = 3;
    if (A) {
      scale = MOB_SCALE; set = A.idle; frame = Math.floor(now * 6 + s.seed) % 4;
      if (s.rise > 0) { set = A.rise; frame = Math.max(0, Math.min(4, Math.floor((1 - s.rise / 0.45) * 5))); }
      else if (s.swing > 0) { set = A.attack; frame = Math.min(3, Math.floor((1 - s.swing / NC.swing) * 4)); }
      else if (s.moving) { set = A.walk; frame = Math.floor(now * 12 + s.seed) % 6; }
    }
    ctx.save();
    if (s.rise <= 0) {
      // Aro verde para distinguirlos de los esqueletos enemigos; se vacía según el tiempo que les queda.
      ctx.globalAlpha = 0.28; ctx.fillStyle = '#1c7a60';
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 7, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#40d090'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 7, 15, 6, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, s.t / NC.life)); ctx.stroke();
    }
    ctx.globalAlpha = s.t < 1.5 && s.rise <= 0 ? 0.6 + 0.4 * Math.sin(now * 22) : 1;
    this.drawSprite(ctx, set, frame, s.x, s.y + 11, scale, s.flip);
    ctx.restore();
  },
  // Efectos propios. Devuelve false si no es uno de ellos.
  renderNecroFx(ctx, e, now) {
    const p = this.player;
    if (e.kind === 'sombra') {
      const set = SPR.fx && SPR.fx.sombra, k = 1 - e.t / e.max;
      if (set) this.drawSprite(ctx, set, Math.min(3, Math.floor(k * 4)), e.x, e.y + 15, CLASS_SCALE, e.flip);
      else { ctx.globalAlpha = 0.4; this.drawSprite(ctx, SPR[sprName(this.cls)], 1, e.x, e.y + 12, 3, e.flip); }
      return true;
    }
    if (e.kind === 'lifemote') {
      // Vuela en curva desde el esqueleto que explotó hasta el jugador.
      const k = 1 - e.t / e.max, u = k * k, lift = Math.sin(Math.PI * u);
      const x = e.x + (p.x - e.x) * u + lift * e.bend * 0.5, y = e.y + (p.y - 14 - e.y) * u - lift * 46;
      if (e.blood) { this.renderBloodMote(ctx, x, y, now); return true; }
      if (!drawFx(ctx, 'lifemote', Math.floor(now * 12) % 4, x, y, 2)) { ctx.fillStyle = '#50ff70'; ctx.fillRect(x - 3, y - 3, 6, 6); }
      return true;
    }
    return false;
  },
  renderSpectral(ctx, pr, now) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pr.life * 5);
    ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
    if (!drawFx(ctx, pr.wfx || 'nwave', Math.floor(now * 14) % 4, 0, 0, pr.r / 10)) { ctx.fillStyle = pr.color; ctx.fillRect(-4, -pr.r, 8, pr.r * 2); }
    ctx.restore();
  },
};
