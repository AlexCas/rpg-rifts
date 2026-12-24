// Druida: cayado y raíces en forma humana, y un combo y una habilidad propios en cada forma animal (oso, lobo
// ártico o bisonte). La forma la decide la rama de talentos elegida (specOf en talents.js). Se mezcla en la
// clase Rift (ver el final de src/rift.js), así que `this` es la grieta, el asalto o la horda.
import { drawFx } from './sprites.js';
import { FORMS, specOf } from './talents.js';

const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const GREEN = '#4df08c', ICE = '#9fe6ff';

export const DR = {
  // Raíces Voraces: daño por segundo, vida drenada por segundo y criatura (hasta 5), y cuánto sujetan a los élites.
  castRange: 360, rootsR: 95, rootsLife: 2, rootsDelay: 0.25, rootsDps: 1.4, drain: 0.005, drainMax: 5, eliteRoot: 1.2,
  // Pozo del Bosque y sus espíritus.
  groveR: 90, groveLife: 4, wisps: 3, wispLife: 7, wispSight: 420, wispSpeed: 430, wispR: 75, wispCoef: 1.8,
  step: 200, comboReset: 1.4,
  // Formas. aps: ritmo del combo; guard: daño recibido que se evita; combo: daño de cada golpe; stun: lo que
  // para el tercero (la mitad a los élites; a los jefes los ralentiza).
  oso: { aps: 0.8, ms: 0, guard: 0.2, range: 78, arc: 1.8, combo: [1.1, 1.1, 1.5], stun: 0.5, finR: 90, r: 125, coef: 4.2 },
  lobo: { aps: 1.2, ms: 15, guard: 0.05, range: 72, arc: 1.5, combo: [1, 1, 1.15], stun: 0.6, finR: 135, r: 130, coef: 1.7, dot: 1.1 },
  bisonte: { aps: 0.8, ms: 5, guard: 0.1, range: 78, arc: 1.5, combo: [1.4, 1.4, 1.9], stun: 0.5, r: 78, coef: 4 },
};

export const druida = {
  spec() { return this.st.spec || specOf({}); },
  // Aspecto del Druida ahora mismo: su forma animal o nada.
  isForm(f) { return this.cls === 'druida' && this.player.form === f; },
  meleeNow() { return this.cls === 'druida' ? !!this.player.form : !!this.C.melee; },
  formRange() { return DR[this.player.form].range * (this.st.powers.has('torrente') ? 1.25 : 1); },
  formAps() { const f = this.player.form; return f ? DR[f].aps * (f === 'lobo' ? 1 + 0.05 * this.tal('w2') : 1) : 1; },
  formSpeed() { const f = this.player.form; return f ? 1 + DR[f].ms / 100 : 1; },
  // Multiplicador del daño recibido.
  formGuard() {
    const p = this.player, f = p.form;
    if (!f) return 1;
    let k = 1 - DR[f].guard;
    if (f === 'oso') k *= 1 - 0.04 * this.tal('o2');
    if (p.rushT > 0) k *= 0.75;
    return k;
  },
  // Multiplicador del daño que hace en forma animal.
  formDamage(m) {
    const p = this.player, f = p.form;
    if (!f) return 1;
    let k = 1 + (this.st.salvaje || 0) / 100;
    if (f === 'lobo' && (m.frozen > 0 || m.slow > 0 || m.coldT > 0)) k *= 1 + 0.06 * this.tal('w5');
    if (p.rushT > 0) k *= 1.15;
    return k;
  },
  // Para a una criatura: del todo a las normales, la mitad a los élites y solo ralentiza a los jefes.
  daze(m, t) {
    if (m.hp <= 0) return;
    if (m.guardian) m.slow = Math.max(m.slow, t * 1.5);
    else m.frozen = Math.max(m.frozen, m.elite === 'rare' || m.elite === 'champion' ? t / 2 : t);
  },
  chill(m, dps, t) {
    if (m.hp <= 0) return;
    m.coldDps = m.coldT > 0 ? Math.max(m.coldDps, dps) : dps;
    m.coldT = Math.max(m.coldT || 0, t);
    m.slow = Math.max(m.slow, t);
  },

  // ---------- Ataque básico ----------
  druidBasic() {
    const p = this.player, st = this.st, a = p.facing, f = p.form;
    if (!f) {
      p.castT = 0.12; p.atkAnim = 0.24; p.atkMax = 0.24; p.special = false;
      for (const s of st.powers.has('torrente') ? [-0.17, 0, 0.17] : [0]) {
        const b = a + s;
        this.projectiles.push({ x: p.x + Math.cos(b) * 24, y: p.y - 14 + Math.sin(b) * 20, vx: Math.cos(b) * 580, vy: Math.sin(b) * 580, r: 7,
          coef: this.C.basicCoef * (1 + 0.08 * this.tal('k1')), life: 0.58, owner: 'player', pierce: st.powers.has('eco'), hit: new Set(), color: GREEN, kind: 'proj', fx: 'savia', bolt: true });
      }
      return;
    }
    const F = DR[f];
    if (p.comboT > DR.comboReset) p.combo = 0;
    const step = p.combo % 3;
    p.combo = step + 1; p.comboT = 0;
    p.atkMax = p.atkAnim = step === 2 ? 0.34 : 0.28; p.special = step === 2; p.swingT = 0.16;
    const range = this.formRange(), arc = st.powers.has('torrente') ? F.arc + 0.8 : F.arc;
    const coef = F.combo[step] * this.C.basicCoef * (1 + 0.08 * (this.tal('o1') + this.tal('w1') + this.tal('x1')));
    const front = (d) => [p.x + Math.cos(a) * d, p.y - 6 + Math.sin(a) * d];
    let hits;
    if (step < 2) {
      hits = this.inCone(range, arc);
      if (f === 'oso') this.effects.push({ kind: 'fx', name: 'zarpa', x: p.x, y: p.y - 8, a, flip: step === 1, scale: range / 41, t: 0.24, max: 0.24 });
      else if (f === 'lobo') this.effects.push({ kind: 'fx', name: 'mordida', x: front(50)[0], y: front(50)[1], a, flip: step === 1, scale: 1.7 * range / 72, t: 0.24, max: 0.24 });
      else this.fx('impact', ...front(56), 24, 0.25);
    } else if (f === 'oso') {
      // Pisotón: golpea alrededor y aturde.
      hits = this.inCone(F.finR * (range / F.range), Math.PI * 2);
      this.stompFx(p.x + Math.cos(a) * 14, p.y + 8, F.finR * (range / F.range), 0.45);
      if (hits.length && this.tal('o5')) this.necroHeal(0.01 * this.tal('o5'));
    } else if (f === 'lobo') {
      // Aliento de hielo: cono más largo que congela.
      const r = F.finR * (range / F.range);
      hits = this.inCone(r, arc * 0.8);
      const k = r / 90;
      this.effects.push({ kind: 'fx', name: 'aliento', x: p.x + Math.cos(a) * (24 + 46 * k), y: p.y - 8 + Math.sin(a) * (24 + 46 * k), a, scale: k, t: 0.42, max: 0.42 });
    } else {
      // Embestida corta: avanza y arrolla lo que toca (el daño lo hace la carga, en updatePlayer).
      const t = 0.17 * (1 + 0.15 * this.tal('x2')), stun = F.stun + 0.2 * this.tal('x2');
      if (p.rooted > 0) hits = this.inCone(range, arc);
      else {
        p.atkMax = p.atkAnim = t + 0.12;
        p.charge = { vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, t, hit: new Set(), coef, kb: 200, stun, combo: true };
      }
      if (this.tal('x6')) p.rushT = 2.5;
      this.fx('dust', p.x, p.y + 4, 34, 0.35);
    }
    if (hits) {
      const stun = step < 2 ? 0 : F.stun + (f === 'oso' ? 0.2 * this.tal('o4') : f === 'bisonte' ? 0.2 * this.tal('x2') : 0);
      for (const m of hits) {
        this.damageMonster(m, this.rollDamage(coef, m, step === 2, 'melee'), { kb: step === 2 ? 170 : f === 'bisonte' ? 190 : 80, from: p });
        if (stun) this.daze(m, stun);
        this.gemHit(m);
      }
      if (hits.length) { this.shake = Math.max(this.shake, step === 2 ? (f === 'lobo' ? 3 : 5) : 2); this.ramHit(); }
    }
    if (st.powers.has('eco')) {
      this.projectiles.push({ x: p.x + Math.cos(a) * 24, y: p.y - 6 + Math.sin(a) * 24, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480,
        r: 18, coef: 0.7, life: 0.5, owner: 'player', pierce: true, hit: new Set(), color: GREEN, spectral: true, wfx: 'dwave', kind: 'melee' });
    }
  },
  // Inercia (x5): cada testarazo que acierta acelera Piedra Filosa.
  ramHit() { const p = this.player; if (p.form === 'bisonte' && this.tal('x5')) p.cd.roots = Math.max(0, (p.cd.roots || 0) - 0.15 * this.tal('x5')); },
  stompFx(x, y, r, life) {
    this.fx('dust', x, y, r, life, { alpha: 0.32 });
    this.groundFx('grieta', x, y, r / 56, life + 0.35);
  },
  // Efecto pegado al suelo: se dibuja debajo de las criaturas y no hace daño.
  groundFx(name, x, y, scale, life) { this.hazards.push({ owner: 'player', druid: 'suelo', name, x, y, scale, r: 0, t: 0, max: life, life }); },

  // ---------- Clic derecho ----------
  druidSecondary(aim) {
    const p = this.player, st = this.st, f = p.form, twice = st.powers.has('meteoroDoble');
    p.special = true;
    p.castT = 0.2; p.atkMax = p.atkAnim = f ? 0.36 : 0.24;
    if (!f) {
      const q = this.aimPoint(aim, DR.castRange);
      this.castRoots(q.x, q.y);
      if (twice) this.castRoots(q.x, q.y, 1, DR.rootsDelay + DR.rootsLife);
      return;
    }
    // El golpe repetido (poder mítico o Terremoto) sale desde donde esté el Druida, si sigue vivo.
    const again = (delay, fn) => setTimeout(() => { if (!this.ended && this.state !== 'complete' && !p.dead) this.using(1, fn); }, delay);
    if (f === 'oso') {
      const F = DR.oso, coef = F.coef * (1 + 0.08 * this.tal('o1'));
      const hit = (k, r) => { this.areaHit(p.x, p.y, r, coef * k, 260); this.stompFx(p.x, p.y + 8, r, 0.5); this.shake = Math.max(this.shake, 8 * k + 2); };
      hit(1, F.r);
      if (this.tal('o3')) again(320, () => hit(0.6, F.r * 1.35));
      if (twice) again(600, () => hit(1, F.r));
    } else if (f === 'lobo') {
      const F = DR.lobo, k = 1 + 0.12 * this.tal('w4');
      const hit = () => {
        this.areaHit(p.x, p.y, F.r, F.coef * k, 120, (m) => {
          this.chill(m, this.rollDamage(F.dot * k, m, true, 'melee').amount, 2);
          if (this.tal('w6')) this.daze(m, 1.2);
        });
        this.groundFx('puas', p.x, p.y - 12, F.r / 56, 0.6);
        if (!this.fx('ice', p.x, p.y, F.r, 0.45, { alpha: 0.6 })) this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: F.r, t: 0.35, max: 0.35, color: ICE });
        this.shake = Math.max(this.shake, 6);
      };
      hit();
      if (twice) again(600, hit);
    } else {
      // Pisotón y piedra: brota delante. Falla (x3) saca dos más en línea.
      const a = p.facing, n = this.tal('x3') ? 3 : 1;
      this.stompFx(p.x + Math.cos(a) * 20, p.y + 8, 46, 0.3);
      for (let w = 0; w < (twice ? 2 : 1); w++) for (let k = 0; k < n; k++) {
        const d = 74 + k * 88, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (this.wallAt(x, y)) break;
        this.castRock(x, y, 0.1 + k * 0.13 + w * 0.6, k ? 0.6 : 1);
      }
      this.shake = Math.max(this.shake, 5);
    }
  },
  areaHit(x, y, r, coef, kb, then) {
    for (const m of this.monsters) {
      if (m.hp <= 0 || dist2(m.x, m.y, x, y) > (r + m.r) ** 2) continue;
      this.damageMonster(m, this.rollDamage(coef, m, true, 'melee'), { kb, from: { x, y } });
      if (then && m.hp > 0) then(m);
    }
  },
  castRoots(x, y, size = 1, delay = DR.rootsDelay) {
    this.hazards.push({ owner: 'player', druid: 'roots', x, y, r: DR.rootsR * (1 + 0.1 * this.tal('k4')) * size, t: delay, max: delay, life: DR.rootsLife, tick: 0, color: GREEN });
  },
  castRock(x, y, delay, k) {
    this.hazards.push({ owner: 'player', druid: 'rock', x, y, r: DR.bisonte.r * (k < 1 ? 0.85 : 1), t: delay, max: delay, life: 0.7, coef: DR.bisonte.coef * (1 + 0.12 * this.tal('x4')) * k, color: '#b8b8c4' });
  },
  // La zona empieza a hacer efecto.
  druidErupt(h) {
    if (h.druid === 'rock') { this.areaHit(h.x, h.y, h.r, h.coef, 150); this.shake = Math.max(this.shake, 6); return; }
    if (h.druid !== 'roots') return;
    for (const m of this.monsters) if (m.hp > 0 && dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.rootMonster(m, h.life);
    // En la Horda, las raíces sueltan un espíritu (nivel 3 del arma de clase).
    if (this.tal('hordeWisp')) this.spawnWisps(1, h.x, h.y);
  },
  rootMonster(m, t) {
    if (m.fixed || m.invuln) return;
    if (m.guardian) { m.slow = Math.max(m.slow, t); return; }
    const k = m.elite === 'rare' || m.elite === 'champion' ? Math.min(t, DR.eliteRoot) : t;
    m.frozen = Math.max(m.frozen, k); m.rootT = Math.max(m.rootT || 0, k);
  },
  druidHazard(h, dt) {
    const p = this.player;
    if (h.druid === 'grove') {
      // Pozo sagrado (q5): cura mientras se está dentro.
      if (this.tal('q5') && !p.dead && dist2(p.x, p.y, h.x, h.y) < h.r * h.r) this.necroHeal(0.006 * this.tal('q5') * dt);
      return;
    }
    if (h.druid !== 'roots') return;
    h.tick -= dt;
    if (h.tick > 0) return;
    h.tick += 0.5;
    let n = 0;
    for (const m of this.monsters) {
      if (m.hp <= 0 || dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
      if (this.targetable(m) && !(m.shieldT > 0)) n++;
      this.damageMonster(m, this.rollDamage(DR.rootsDps * 0.5 * (1 + 0.12 * this.tal('k2')), m, true), { kb: 0, from: h });
    }
    if (!n || p.dead) return;
    const v = this.necroHeal(DR.drain * 0.5 * Math.min(DR.drainMax, n) * (1 + 0.2 * this.tal('k5')));
    this.text(p.x, p.y - 34, `+${Math.max(1, Math.round(v))}`, '#50ff70', 13);
    for (let k = 0; k < Math.min(3, n); k++) this.effects.push({ kind: 'lifemote', x: h.x + (k - 1) * 26, y: h.y - 10, t: 0.45, max: 0.45, bend: (k - 1) * 40 });
  },
  // Espinas (k3): al terminar, las raíces estallan.
  druidHazardEnd(h) {
    if (h.druid === 'roots' && this.tal('k3')) this.playerBlast(h.x, h.y, h.r, 2.2, GREEN, true, 0, 'wispburst');
  },

  // ---------- Paso Silvestre ----------
  druidStep(mx, my) {
    const p = this.player, a = this.input.auto && (mx || my) ? p.moveDir : p.facing;
    this.fx('hojas', p.x, p.y - 10, 40, 0.4);
    if (p.form) {
      // En forma animal corre y arrolla.
      p.facing = a;
      p.charge = { vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, t: 0.22, hit: new Set(), coef: 1.3, kb: 150, stun: 0 };
      p.invuln = Math.max(p.invuln, 0.28);
      return;
    }
    const ox = p.x, oy = p.y;
    let best = 0;
    for (let d = 10; d <= DR.step; d += 10) {
      if (this.wallAt(ox + Math.cos(a) * d, oy + Math.sin(a) * d)) break;
      best = d;
    }
    p.x = ox + Math.cos(a) * best; p.y = oy + Math.sin(a) * best;
    this.collide(p);
    p.invuln = Math.max(p.invuln, 0.28);
    for (let i = 0; i < 4; i++) this.effects.push({ kind: 'after', x: ox + (p.x - ox) * i / 4, y: oy + (p.y - oy) * i / 4, t: 0.15 + i * 0.06, max: 0.4, flip: Math.cos(a) < 0 });
    this.fx('hojas', p.x, p.y - 10, 34, 0.35);
    if (this.st.powers.has('pasoSombrio')) this.playerBlast(ox, oy, 110, 2.5, GREEN, true);
  },

  // ---------- Pozo del Bosque ----------
  druidGrove() {
    const p = this.player;
    p.castT = 0.2;
    if (!p.form) { p.atkMax = p.atkAnim = 0.24; p.special = false; }
    this.hazards.push({ owner: 'player', druid: 'grove', x: p.x, y: p.y + 6, r: DR.groveR, t: 0, max: DR.groveLife, life: DR.groveLife, color: GREEN });
    const n = DR.wisps + (this.tal('q3') ? 2 : 0);
    this.spawnWisps(n, p.x, p.y);
  },
  spawnWisps(n, x, y, reborn = false) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 - Math.PI / 2;
      this.wisps.push({ x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 24, vx: Math.cos(a) * 160, vy: Math.sin(a) * 100, t: DR.wispLife, wait: 0.3 + k * 0.08, a, target: null, think: 0, reborn, seed: Math.random() * 10 });
    }
  },
  updateDruid(dt) {
    if (this.cls !== 'druida') return;
    const p = this.player;
    p.rushT = Math.max(0, (p.rushT || 0) - dt);
    if (!this.wisps.length) return;
    if (this.state === 'complete' || p.dead) { this.wisps = []; return; }
    const born = [];
    for (const s of this.wisps) {
      s.t -= dt; s.wait -= dt; s.think -= dt;
      if (s.think <= 0 || !s.target || s.target.hp <= 0 || !this.targetable(s.target)) { s.think = 0.25; s.target = s.wait > 0 ? null : this.wispTarget(s); }
      const m = s.target;
      let tx, ty, sp = DR.wispSpeed;
      if (m) { tx = m.x; ty = m.y; } else { s.a += dt * 2.6; tx = p.x + Math.cos(s.a) * 62; ty = p.y - 4 + Math.sin(s.a) * 38; sp = 300; }
      const d = Math.hypot(tx - s.x, ty - s.y) || 1, k = 1 - Math.exp(-dt * 9), v = Math.min(sp, d * 9);
      s.vx += ((tx - s.x) / d * v - s.vx) * k; s.vy += ((ty - s.y) / d * v - s.vy) * k;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (m && d < m.r + 14) {
        s.t = 0;
        const before = this.kills;
        this.using(3, () => this.playerBlast(m.x, m.y, DR.wispR, DR.wispCoef * (1 + 0.12 * this.tal('q1')), GREEN, true, 0, 'wispburst', { alpha: 0.75 }));
        // Renacer (q6): si mata, brota otro (una sola vez).
        if (this.tal('q6') && !s.reborn && this.kills > before) born.push(s);
        if (this.state === 'complete') break;
      } else if (s.t <= 0) this.fx('saviahit', s.x, s.y, 16, 0.3);
    }
    this.wisps = this.wisps.filter((s) => s.t > 0);
    for (const s of born) this.spawnWisps(1, s.x, s.y, true);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  },
  wispTarget(s) {
    const p = this.player;
    let best = null, bd = Infinity;
    for (const m of this.monsters) {
      if (m.hp <= 0 || !this.targetable(m) || dist2(m.x, m.y, p.x, p.y) > DR.wispSight ** 2) continue;
      // Se reparten entre las criaturas cercanas.
      const d = Math.hypot(m.x - s.x, m.y - s.y) + 90 * this.wisps.filter((o) => o !== s && o.target === m).length;
      if (d < bd && this.lineOfSight(s.x, s.y, m.x, m.y)) { bd = d; best = m; }
    }
    return best;
  },

  // ---------- Cambio de Forma ----------
  druidShift() {
    const p = this.player, st = this.st;
    p.form = p.form ? null : this.spec();
    p.combo = 0; p.atkAnim = 0; p.swingT = 0;
    this.fx('hojas', p.x, p.y - 14, 62, 0.55);
    if (!p.form) return;
    this.onMessage(`¡${FORMS[p.form].name}!`, FORMS[p.form].color);
    // Sin duración propia: el potenciador solo cuenta para el poder mítico y los espectros del Ópalo.
    if (st.powers.has('furiaEterna') || this.gem('opalo')) p.buffs.fury = 6;
    if (this.tal('k6')) this.using(1, () => this.castRoots(p.x, p.y));
    if (p.form === 'oso' && this.tal('o6')) { p.shield = Math.max(p.shield, p.maxHp * 0.25); p.shieldT = 6; this.text(p.x, p.y - 48, 'Corteza', '#a0e890', 14); }
  },

  // Frío con el tiempo y raíces sobre una criatura. Devuelve true si murió.
  updateCold(m, dt) {
    if (m.rootT > 0) m.rootT -= dt;
    if (!(m.coldT > 0)) return false;
    m.coldT -= dt; m.coldTick = (m.coldTick || 0) - dt;
    if (m.coldTick > 0) return false;
    m.coldTick = 0.5;
    this.damageMonster(m, { amount: m.coldDps * 0.5, crit: false }, { kb: 0, quiet: true });
    this.text(m.x, m.y - m.r - 6, String(Math.max(1, Math.round(m.coldDps * 0.5))), ICE, 11);
    return m.hp <= 0;
  },
  // Escarcha contagiosa (w3): las criaturas heladas estallan al morir. No encadena sin fin: cada una estalla una vez.
  druidKill(m) {
    if (!this.isForm('lobo') || !this.tal('w3') || !(m.frozen > 0 || m.coldT > 0)) return;
    this.fx('ice', m.x, m.y, 75, 0.35);
    for (const o of this.monsters) {
      if (o === m || o.hp <= 0 || dist2(o.x, o.y, m.x, m.y) > (75 + o.r) ** 2) continue;
      this.chill(o, this.rollDamage(1, o, true, 'melee').amount, 2);
    }
  },

  // ---------- Interfaz ----------
  // Icono y nombre de cada habilidad según la forma.
  druidSkills() {
    const f = this.player.form, F = f && FORMS[f].skills;
    return {
      thorn: F ? F[0] : ['thorn', 'Espina Viva'], roots: F ? F[1] : ['roots', 'Raíces Voraces'],
      shift: f ? ['shift', 'Forma humana'] : [`form_${this.spec()}`, FORMS[this.spec()].name],
    };
  },

  // ---------- Dibujo ----------
  // Raíces y pozo, en el suelo.
  renderDruidGround(ctx, h, now) {
    if (h.druid === 'rock') {
      if (h.t > 0) { ctx.globalAlpha = 0.5; ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
      return;
    }
    if (h.druid === 'suelo') { drawFx(ctx, h.name, Math.floor((1 - h.life / h.max) * 8), h.x, h.y, h.scale); return; }
    const roots = h.druid === 'roots', life = roots ? DR.rootsLife : DR.groveLife, age = life - h.life;
    if (h.t > 0) {
      if (h.t > DR.rootsDelay) return;
      ctx.globalAlpha = 0.6; ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    // Brotan (0-3), bucle (4-9) y se recogen al revés.
    const fr = age < 0.24 ? Math.floor(age / 0.06) : h.life < 0.2 ? Math.max(0, Math.floor(h.life / 0.05)) : 4 + Math.floor(now * 9) % 6;
    const scale = h.r / 47;
    if (roots) { ctx.globalAlpha = 0.35; ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.globalAlpha = roots ? 1 : Math.min(0.85, h.life * 1.5);
    if (!drawFx(ctx, roots ? 'raices' : 'pozo', fr, h.x, h.y - (roots ? 12 * scale : 0), scale)) {
      ctx.globalAlpha = 0.3; ctx.fillStyle = h.color; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * (roots ? 1 : 0.55), 0, 0, Math.PI * 2); ctx.fill();
    }
  },
  // Piedra filosa: se ordena por profundidad con las criaturas.
  renderRock(ctx, h) {
    const k = 1 - h.life / 0.7, s = h.r / 78 * 2;
    ctx.save();
    if (!drawFx(ctx, 'piedra', Math.min(7, Math.floor(k * 8)), h.x, h.y + 14 - 33 * s, s)) { ctx.fillStyle = '#7c7c8a'; ctx.beginPath(); ctx.moveTo(h.x - 20, h.y + 8); ctx.lineTo(h.x + 8, h.y - 80); ctx.lineTo(h.x + 24, h.y + 8); ctx.fill(); }
    ctx.restore();
  },
  renderWisps(ctx, now) {
    for (const s of this.wisps) {
      ctx.save();
      ctx.globalAlpha = s.t < 1 ? 0.5 + 0.5 * Math.sin(now * 24) : 0.92;
      ctx.translate(Math.round(s.x), Math.round(s.y - 12)); if (s.vx < 0) ctx.scale(-1, 1);
      if (!drawFx(ctx, 'wisp', Math.floor(now * 12 + s.seed) % 4, 0, 0, 1.5)) { ctx.fillStyle = GREEN; ctx.fillRect(-7, -5, 14, 10); }
      ctx.restore();
    }
  },
};
