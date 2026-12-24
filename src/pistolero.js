// Pistolero (clase `gunner`): lleva pistolas, escopeta y francotirador, y cambia con E. El arma decide el Disparo y el
// combo del clic derecho; cada combo tiene su propio enfriamiento, que corre aunque lleve otra arma en la mano.
// Se mezcla en la clase Rift (ver el final de src/rift.js), así que `this` es la grieta, el asalto o la horda.
// En la Horda solo usa las pistolas, y el combo es un tiro que atraviesa y se lanza solo.
import { drawFx } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2, FIRE = '#ffb040';

// coef: daño en veces el daño del arma. rate: velocidad del Disparo respecto a la velocidad de ataque de la clase.
export const GU = {
  order: ['pistolas', 'escopeta', 'franco'],
  arms: {
    pistolas: { name: 'Pistolas', combo: 'Plomo a dos manos', rate: 1, reach: 440, coef: 1, time: 5, fire: 3.4, comboCoef: 0.46 },
    // steps: disparos del combo. wait: segundos desde el anterior.
    escopeta: { name: 'Escopeta', combo: 'Tres cartuchos', rate: 0.45, reach: 250, coef: 0.44, uses: 2, pellets: 6, spread: 0.5,
      steps: [{ wait: 0, coef: 0.4 }, { wait: 0.2, coef: 0.4 }, { wait: 0.6, coef: 0.7, heavy: true }] },
    franco: { name: 'Francotirador', short: 'Rifle', combo: 'Tiro cargado', rate: 0.28, reach: 560, coef: 3.7,
      steps: [{ wait: 0.12, coef: 3.5 }, { wait: 0.3, coef: 3.5 }, { wait: 0.9, coef: 10, heavy: true }] },
  },
  minCd: 0.2, // soltar pronto el combo de pistolas gasta solo parte del enfriamiento, y como mínimo esto
  nade: { range: 420, r: 85, coef: 2.2, delay: 0.42, gap: 0.11, spread: 50 },
  fury: 6, furyEvery: 12, // potenciador al cambiar de arma (poder mítico y Ópalo) y cada cuánto puede volver
  duel: { delay: 1.5, range: 620, coef: 60, elite: 30, guard: 0.5 },
};

export const pistolero = {
  gunInit() {
    const arms = {};
    for (const w of GU.order) arms[w] = { n: this.gunUses(w), t: 0 };
    this.player.gun = { w: 'pistolas', arms, combo: null, side: 1, furyCd: 0 };
  },
  gunUses(w) { return (GU.arms[w].uses || 1) + (w === 'escopeta' ? this.tal('m6') : 0); },
  // Enfriamiento del combo de un arma.
  gunCd(w = this.player.gun.w) {
    const p = this.player, base = this.C.skills[1].cd - (w === 'franco' ? 0.4 * this.tal('l2') : 0);
    return Math.max(0.3, base) * (1 - this.st.cdr / 100) * (p.buffs.fury > 0 && this.st.powers.has('furiaEterna') ? 0.5 : 1);
  },
  // Cuánto más rápido dispara que la clase sin mejoras.
  gunHaste() { return this.st.attacksPerSec * this.aspdMult() / this.C.baseAps; },
  // Los enfriamientos de las tres armas corren a la vez. El de pistolas y francotirador empieza al terminar el combo.
  gunTick(dt) {
    const p = this.player, G = p.gun;
    G.furyCd = Math.max(0, G.furyCd - dt);
    for (const w of GU.order) {
      const A = G.arms[w], max = this.gunUses(w);
      A.n = Math.min(A.n, max);
      if (A.n >= max || (G.combo && G.combo.w === w && w !== 'escopeta')) continue;
      A.t -= dt;
      if (A.t <= 0) { A.n++; A.t = A.n < max ? this.gunCd(w) : 0; }
    }
    this.gunSync();
  },
  gunSync() {
    const p = this.player, G = p.gun, A = G.arms[G.w];
    p.cd.combo = A.n > 0 || G.combo ? 0 : A.t;
  },
  // Adelanta los enfriamientos de los tres combos.
  gunCut(v) {
    if (!this.player.gun) return;
    for (const A of Object.values(this.player.gun.arms)) A.t = Math.max(0, A.t - v);
  },

  // ---------- Qué puede hacer mientras dispara un combo ----------
  gunInput(want, inp) {
    const p = this.player, c = p.gun.combo;
    if (p.duel) { want.forEach((_, i) => { if (i !== 2) want[i] = false; }); return; }
    if (!c) { if (p.gun.arms[p.gun.w].n < 1) want[1] = false; return; }
    // Pistolas: se corta al soltar el clic. Con botones táctiles, un toque dispara todo el combo y otro lo corta.
    if (c.w === 'pistolas' && (inp.auto ? want[1] : !inp.mouse.right && c.used > 0.3)) this.endCombo();
    want[0] = want[1] = false;
  },
  startCombo() {
    const p = this.player, G = p.gun, A = G.arms[G.w], D = GU.arms[G.w];
    A.n--;
    if (G.w === 'escopeta' && A.t <= 0) A.t = this.gunCd();
    G.combo = { w: G.w, i: 0, t: D.steps ? D.steps[0].wait : 0, used: 0 };
    this.gunSync();
  },
  endCombo() {
    const G = this.player.gun, c = G.combo;
    if (!c) return;
    G.combo = null;
    const A = G.arms[c.w];
    if (c.w === 'pistolas') A.t = this.gunCd(c.w) * Math.max(GU.minCd, Math.min(1, c.used / this.burstTime()));
    else if (c.w === 'franco') A.t = this.gunCd(c.w);
    // Tiro de gracia (l6)
    if (c.refund) { A.n = this.gunUses(c.w); A.t = 0; }
    this.gunSync();
  },
  burstTime() { return GU.arms.pistolas.time + 0.5 * this.tal('g4'); },
  updateCombo(dt) {
    const p = this.player, c = p.gun.combo;
    if (!c) return;
    if (this.gate || p.duel) { this.endCombo(); return; }
    const D = GU.arms[c.w], haste = this.gunHaste();
    c.t -= dt; c.used += dt;
    if (c.w === 'pistolas') {
      const every = 1 / (this.C.baseAps * D.fire * haste * (1 + 0.08 * this.tal('g5')));
      while (c.t <= 0) { c.t += every; this.pistolShot(D.comboCoef, false); }
      if (c.used >= this.burstTime()) this.endCombo();
      return;
    }
    while (c.t <= 0) {
      const s = D.steps[c.i++];
      if (c.w === 'escopeta') this.shotgun(s.coef, s.heavy, false);
      else if (this.snipe(s.coef, { heavy: s.heavy, pierce: s.heavy && this.tal('l3') }) && s.heavy && this.tal('l6')) c.refund = true;
      const next = D.steps[c.i];
      if (!next) { this.endCombo(); return; }
      c.wait = Math.max(0.08, next.wait - (c.w === 'franco' && next.heavy ? 0.15 * this.tal('l2') : 0)) / haste;
      c.t += c.wait;
    }
  },

  // ---------- Disparos ----------
  gunBasic() {
    const p = this.player, w = p.gun.w, coef = this.C.basicCoef * GU.arms[w].coef;
    if (w === 'pistolas') this.pistolShot(coef, true);
    else if (w === 'escopeta') this.shotgun(coef, false, true);
    else {
      const eco = this.st.powers.has('eco');
      for (const o of this.st.powers.has('torrente') ? [-0.12, 0, 0.12] : [0]) this.snipe(coef, { basic: true, pierce: eco, off: o });
    }
    // Gatillo infinito (g6): lo que tarda el arma en disparar decide cuánto recorta.
    if (this.tal('g6')) {
      const v = { pistolas: 0.1, escopeta: 0.2, franco: 0.3 }[w];
      this.gunCut(v); p.cd.grenades = Math.max(0, p.cd.grenades - v);
    }
  },
  // Boca del arma, para los efectos. side: a un lado del cañón (pistolas).
  gunMuzzle(a, d = 38, side = 0) {
    const p = this.player;
    return { x: p.x + Math.cos(a) * d - Math.sin(a) * side, y: p.y - 9 + Math.sin(a) * d + Math.cos(a) * side };
  },
  gunKick(t, shake = 0) {
    const p = this.player;
    p.castT = 0.08; p.special = false; p.atkAnim = p.atkMax = t;
    if (shake) this.shake = Math.max(this.shake, shake);
  },
  casing(a, x, y, big = false) {
    const s = Math.cos(a) < 0 ? 1 : -1;
    this.effects.push({ kind: 'casing', x, y, vx: s * rand(40, 100), vy: -rand(110, 180), big, spin: rand(0, 6), t: 0.45, max: 0.45 });
  },
  // Pistolas: disparan una y luego la otra.
  pistolShot(coef, basic) {
    const p = this.player, st = this.st, G = p.gun, a = p.facing;
    if (basic) p.shotN = (p.shotN || 0) + 1;
    G.side = -G.side;
    const fan = basic && (st.powers.has('torrente') || (this.tal('g3') && p.shotN % 4 === 0));
    const m = this.gunMuzzle(a, 34, G.side * 6);
    for (const sp of fan ? [-0.16, 0, 0.16] : [0]) {
      const b = a + sp + (basic ? rand(-0.03, 0.03) : rand(-0.07, 0.07));
      this.projectiles.push({
        x: m.x, y: m.y, vx: Math.cos(b) * 900, vy: Math.sin(b) * 900, r: 4, coef, life: 0.6,
        owner: 'player', pierce: basic && st.powers.has('eco'), hit: new Set(), color: '#ffd040', kind: 'proj', bullet: true, gem: basic,
      });
    }
    this.fx('muzzle', m.x, m.y, basic ? 10 : 13, 0.1);
    if (!basic || p.shotN % 2) this.casing(a, p.x + Math.cos(a) * 14, p.y - 12);
    this.gunKick(0.2, basic ? 0 : 1.5);
  },
  // Escopeta: perdigones de corto alcance; cada uno atraviesa a una criatura.
  shotgun(coef, heavy, basic) {
    const p = this.player, st = this.st, D = GU.arms.escopeta, a = p.facing;
    const n = D.pellets + (heavy ? 3 : 0) + (basic && st.powers.has('torrente') ? 4 : 0), arc = D.spread + (heavy ? 0.12 : 0);
    const reach = this.shotReach(), k = 1 + 0.08 * this.tal('m1');
    for (let i = 0; i < n; i++) {
      const b = a + (i / (n - 1) - 0.5) * arc + rand(-0.03, 0.03), v = rand(850, 980);
      // Salen del cuerpo y no de la boca del cañón, para acertar también a lo que está pegado.
      this.projectiles.push({
        x: p.x + Math.cos(b) * 10, y: p.y - 9 + Math.sin(b) * 10, vx: Math.cos(b) * v, vy: Math.sin(b) * v, r: 4, coef: coef * k, life: reach / v,
        owner: 'player', pierce: basic && st.powers.has('eco'), through: 1, hit: new Set(), color: '#ffb040', kind: 'proj', bullet: true, gem: basic,
      });
    }
    const m = this.gunMuzzle(a, heavy ? 74 : 64);
    this.fx('escopetazo', m.x, m.y, heavy ? 52 : 38, heavy ? 0.26 : 0.18, { a });
    this.casing(a, p.x, p.y - 12, true);
    this.gunKick(heavy ? 0.42 : 0.24, heavy ? 8 : 3);
  },
  shotReach() { return (GU.arms.escopeta.reach + 20) * (1 + 0.1 * this.tal('m2')); },
  // Francotirador: la bala llega al instante a la primera criatura de la línea (o a todas, si atraviesa).
  // Devuelve true si mató a alguna.
  snipe(coef, { basic = false, heavy = false, pierce = false, off = 0, len = 640, w = heavy ? 24 : 16, bonus = true } = {}) {
    const p = this.player, a = p.facing + off, cx = Math.cos(a), cy = Math.sin(a), sx = p.x, sy = p.y - 9;
    let L = 0;
    while (L < len && !this.wallAt(sx + cx * (L + 8), sy + cy * (L + 8))) L += 8;
    const line = [];
    for (const m of this.monsters) {
      if (m.hp <= 0 || m.hidden) continue;
      const d = Math.max(0, Math.min(L, (m.x - sx) * cx + (m.y - sy) * cy));
      if (Math.hypot(m.x - sx - cx * d, m.y - sy - cy * d) < w / 2 + m.r) line.push([d, m]);
    }
    line.sort((u, v) => u[0] - v[0]);
    const hits = pierce ? line : line.slice(0, 1);
    let kill = false;
    for (const [d, m] of hits) {
      let k = 1;
      if (bonus) {
        k += 0.1 * this.tal('l1');
        if (d > 250) k += 0.06 * this.tal('l4');
        if (m.guardian || m.elite === 'champion' || m.elite === 'rare') k += 0.08 * this.tal('l5');
      }
      this.damageMonster(m, this.rollDamage(coef * k, m, false, 'proj'), { kb: heavy ? 260 : 120, from: p });
      if (basic) this.gemHit(m);
      if (m.hp <= 0) kill = true;
      this.fx('impact', m.x, m.y - 6, heavy ? 30 : 18, 0.25);
    }
    const end = pierce || !hits.length ? L : hits[0][0], m = this.gunMuzzle(a, 44);
    this.effects.push({ kind: 'tracer', x: m.x, y: m.y, a, len: Math.max(6, end - 44), heavy, t: heavy ? 0.4 : 0.22, max: heavy ? 0.4 : 0.22 });
    this.fx('muzzle', m.x, m.y, heavy ? 24 : 15, 0.12);
    this.casing(a, p.x, p.y - 12, true);
    this.gunKick(heavy ? 0.5 : 0.3, heavy ? 9 : 3);
    return kill;
  },
  // Combo en la Horda: uno o varios tiros que atraviesan a toda la fila.
  hordeSnipe(charge) {
    const n = this.tal('hBeams') || 1, size = 1 + 0.15 * this.tal('hLen');
    for (const off of n === 1 ? [0] : n === 2 ? [-0.09, 0.09] : [-0.14, 0, 0.14]) {
      this.snipe(3 * (1 + this.tal('hDmg') / 100) * (charge ? 2.25 : 1), { heavy: !!charge, pierce: true, off, len: 556 * size, w: 16 * size * (charge ? 1.8 : 1), bonus: false });
    }
  },

  // ---------- Cambio de arma ----------
  gunSwap() {
    const p = this.player, G = p.gun;
    this.endCombo();
    G.w = GU.order[(GU.order.indexOf(G.w) + 1) % GU.order.length];
    p.atkAnim = 0;
    this.gunSync();
    this.text(p.x, p.y - 48, GU.arms[G.w].name, '#ffd070', 14);
    this.effects.push({ kind: 'ring', x: p.x, y: p.y - 4, r: 34, t: 0.25, max: 0.25, color: '#ffd070' });
    // Sin duración propia: el potenciador solo cuenta para el poder mítico y los espectros del Ópalo.
    if (G.furyCd <= 0 && (this.st.powers.has('furiaEterna') || this.gem('opalo'))) { p.buffs.fury = GU.fury; G.furyCd = GU.furyEvery; }
  },

  // ---------- Granadas ----------
  throwGrenades(aim) {
    const p = this.player, N = GU.nade, q = this.aimPoint(aim, N.range, true), size = 1 + 0.1 * this.tal('m5'), a = p.facing;
    p.castT = 0.15; p.special = true; p.atkAnim = p.atkMax = 0.32;
    for (let k = 0; k < 3; k++) {
      const b = a + (k / 3) * TAU;
      let x = q.x + Math.cos(b) * N.spread * size, y = q.y + Math.sin(b) * N.spread * size;
      if (this.wallAt(x, y)) { x = q.x; y = q.y; }
      const t = N.delay + k * N.gap;
      this.hazards.push({ owner: 'player', nade: true, sx: p.x, sy: p.y - 16, x, y, r: N.r * size, t, max: t, coef: N.coef * (1 + 0.12 * this.tal('m4')), color: '#ff9a40', spin: k * 2 });
    }
  },
  nadeBoom(h) {
    h.dead = true;
    for (const m of this.monsters) {
      if (m.hp <= 0 || (m.x - h.x) ** 2 + (m.y - h.y) ** 2 > (h.r + m.r) ** 2) continue;
      this.damageMonster(m, this.rollDamage(h.coef, m, true), { kb: 180, from: h });
      if (this.tal('m3')) m.vuln = 3;
    }
    this.fx('fire', h.x, h.y, h.r, 0.45);
    this.shake = Math.max(this.shake, 5);
  },

  // ---------- Desenfundado Letal ----------
  startDuel() {
    const p = this.player;
    this.endCombo();
    p.duel = { t: GU.duel.delay };
    p.atkAnim = 0;
  },
  updateDuel(dt) {
    const p = this.player, U = GU.duel;
    p.duelT = Math.max(0, (p.duelT || 0) - dt);
    if (p.duel && (p.duel.t -= dt) <= 0) {
      p.duel = null;
      // Media vuelta: un disparo a cada criatura de frente, de la más cercana a la más lejana, y cinco a los jefes.
      const list = this.inCone(U.range, Math.PI).filter((m) => m.hp > 0 && !m.hidden && this.targetable(m) && this.lineOfSight(p.x, p.y, m.x, m.y))
        .sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y) - Math.hypot(v.x - p.x, v.y - p.y)).flatMap((m) => Array(m.guardian ? 5 : 1).fill(m));
      const gap = Math.min(0.06, 0.7 / Math.max(1, list.length));
      p.duelShots = list.map((m, i) => ({ m, t: i * gap }));
      p.duelT = Math.max(0.4, list.length * gap + 0.2);
      this.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a: p.facing + Math.PI, arc: 4.4, r: 44, t: 0.25, max: 0.25, dir: 1, color: '#ffe0b0' });
      this.shake = Math.max(this.shake, 14);
      if (!list.length) this.gunKick(0.3);
    }
    if (!p.duelShots || !p.duelShots.length) return;
    const due = [];
    p.duelShots = p.duelShots.filter((q) => (q.t -= dt) > 0 || !due.push(q));
    for (const { m } of due) {
      if (m.hp <= 0) continue;
      const a = Math.atan2(m.y - p.y, m.x - p.x), side = (p.gun.side = -p.gun.side) * 6, o = this.gunMuzzle(a, 34, side);
      p.facing = a;
      this.effects.push({ kind: 'tracer', x: o.x, y: o.y, a: Math.atan2(m.y - 6 - o.y, m.x - o.x), len: Math.hypot(m.x - o.x, m.y - 6 - o.y), heavy: true, t: 0.35, max: 0.35 });
      this.fx('muzzle', o.x, o.y, 20, 0.12);
      this.fx('fire', m.x, m.y - 6, m.guardian ? 46 : 26, 0.35);
      this.casing(a, p.x, p.y - 12);
      this.gunKick(0.2, m.guardian ? 9 : 5);
      this.using(6, () => {
        const tough = m.guardian || m.fixed || m.elite === 'champion' || m.elite === 'rare';
        const hit = this.rollDamage(m.guardian ? U.coef / 5 : U.elite, m, false, 'proj');
        // Letal: lo que no es élite ni jefe muere, aunque lleve escudo.
        if (!tough) { m.shieldT = 0; hit.amount = Math.max(hit.amount, m.hp); }
        this.damageMonster(m, hit, { kb: 260, from: p });
      });
    }
  },

  // ---------- Interfaz ----------
  // Icono y nombre de las habilidades según el arma; Cambio de arma enseña la siguiente.
  gunSkills() {
    const w = this.player.gun.w, next = GU.order[(GU.order.indexOf(w) + 1) % GU.order.length];
    return { shot: [`arma_${w}`, `Disparo: ${GU.arms[w].name}`], combo: [`combo_${w}`, GU.arms[w].combo], swap: [`arma_${next}`, GU.arms[next].short || GU.arms[next].name] };
  },

  // ---------- Dibujo ----------
  // Sprite según el arma. El desenfundado siempre es con las pistolas.
  gunSprite() {
    const p = this.player, w = p.gun && p.gun.w;
    return !w || w === 'pistolas' || p.duel || p.duelT > 0 ? null : `gunner_${w}`;
  },
  gunSlow() {
    const c = this.player.gun && this.player.gun.combo;
    return !c ? 1 : c.w === 'franco' ? 0.55 : c.w === 'escopeta' ? 0.85 : 0.9;
  },
  renderGunAura(ctx, now) {
    const p = this.player;
    if (!p.duel) return;
    // De espaldas: la calma antes del disparo, con brasas que suben cada vez más rápido.
    const k = 1 - p.duel.t / GU.duel.delay;
    ctx.save();
    ctx.globalAlpha = 0.2 + 0.25 * k; ctx.fillStyle = '#ff7a20';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 26 + 26 * k, 11 + 10 * k, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39996, r = 24 + (i % 3) * 5;
      ctx.globalAlpha = 0.35 + 0.5 * k;
      drawFx(ctx, 'flame', Math.floor(now * 14 + i * 2) % 6, p.x + Math.cos(a) * r, p.y - 6 + Math.sin(a) * r * 0.4, 1.6 + k);
    }
    for (let i = 0; i < 14; i++) {
      const u = (now * (0.6 + k) + i * 0.381) % 1, a = i * 2.39996;
      ctx.globalAlpha = Math.sin(u * Math.PI); ctx.fillStyle = i % 3 ? '#ff9a30' : '#fff0a0';
      ctx.fillRect(Math.round(p.x + Math.cos(a) * 34), Math.round(p.y + 8 - u * 80), 3, 3);
    }
    ctx.restore();
  },
  // Mira láser del tiro cargado y barra sobre la cabeza (combo de pistolas, tiro cargado y desenfundado).
  renderGunHud(ctx, now) {
    const p = this.player, c = p.gun && p.gun.combo;
    let k = -1, color = FIRE;
    if (p.duel) k = 1 - p.duel.t / GU.duel.delay;
    else if (c && c.w === 'pistolas') k = 1 - c.used / this.burstTime();
    else if (c && c.w === 'franco' && c.i === 2) {
      k = 1 - c.t / c.wait; color = '#ff5a4a';
      const m = this.gunMuzzle(p.facing, 44), cx = Math.cos(p.facing), cy = Math.sin(p.facing);
      let L = 0;
      while (L < 596 && !this.wallAt(m.x + cx * L, m.y + cy * L)) L += 8;
      ctx.save();
      ctx.translate(m.x, m.y); ctx.rotate(p.facing);
      ctx.globalAlpha = 0.25 + 0.5 * k; ctx.fillStyle = '#ff3a2a'; ctx.fillRect(0, -1, L, 2);
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 30); ctx.fillStyle = '#ffd060';
      const r = 2 + k * 6; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    if (k < 0) return;
    const w = 46, x = Math.round(p.x - w / 2), y = Math.round(p.y - 66);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0910'; ctx.fillRect(x - 2, y - 2, w + 4, 8);
    ctx.fillStyle = '#3a2a20'; ctx.fillRect(x, y, w, 4);
    ctx.fillStyle = color; ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, k))), 4);
  },
  // Granadas en el aire.
  renderGrenades(ctx, now) {
    for (const h of this.hazards) {
      if (!h.nade || h.t <= 0) continue;
      const k = 1 - h.t / h.max, x = h.sx + (h.x - h.sx) * k, y = h.sy + (h.y - h.sy) * k - Math.sin(Math.PI * k) * 90;
      this.shadow(ctx, x, h.sy + 16 + (h.y - h.sy - 16) * k, 7);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(now * 12 + h.spin);
      if (!drawFx(ctx, 'granada', Math.floor(now * 12) % 2, 0, 0, 2)) { ctx.fillStyle = '#4a4a56'; ctx.fillRect(-6, -6, 12, 12); }
      ctx.restore();
    }
  },
  // Trazadora del francotirador y casquillos. Devuelve true si dibujó el efecto.
  renderGunFx(ctx, e) {
    const k = e.t / e.max;
    if (e.kind === 'casing') {
      const u = e.max - e.t, x = Math.round(e.x + e.vx * u), y = Math.round(e.y + e.vy * u + 380 * u * u);
      ctx.globalAlpha = Math.min(1, k * 3);
      ctx.translate(x, y); ctx.rotate(e.spin + u * 18);
      const s = e.big ? 4 : 3;
      ctx.fillStyle = e.big ? '#a83828' : '#c08a30'; ctx.fillRect(-s, -1.5, s * 2, 3);
      ctx.fillStyle = '#ffe090'; ctx.fillRect(-s, -1.5, 2, 3);
      return true;
    }
    if (e.kind !== 'tracer') return false;
    ctx.translate(e.x, e.y); ctx.rotate(e.a);
    const w = (e.heavy ? 13 : 7) * (0.35 + 0.65 * k);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.4 * k; ctx.fillStyle = '#ff6a20'; ctx.fillRect(0, -w * 0.8, e.len, w * 1.6);
    ctx.globalAlpha = 0.9 * k; ctx.fillStyle = '#ffb850'; ctx.fillRect(0, -w * 0.4, e.len, w * 0.8);
    ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -Math.max(1, w * 0.15), e.len, Math.max(2, w * 0.3));
    if (e.heavy) {
      // Anillos de aire que deja la bala.
      ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = '#d8d0dc'; ctx.lineWidth = 3;
      for (const d of [60, 130]) {
        if (d > e.len) break;
        ctx.globalAlpha = 0.7 * k;
        ctx.beginPath(); ctx.ellipse(d + (1 - k) * 12, 0, 5 + (1 - k) * 5, 13 + (1 - k) * 16, 0, 0, TAU); ctx.stroke();
      }
    }
    return true;
  },
};
