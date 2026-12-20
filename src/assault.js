// Asalto a los antiguos: combate contra un jefe antiguo en una arena circular.
// Es una Rift sin reloj, sin criaturas ni altares: solo el antiguo y sus mecánicas por barra de vida.
// Cada antiguo suelta objetos de una sola ranura, de todas las rarezas y con al menos un primigenio.
import { TILE, MAP_W, MAP_H, scale } from './config.js';
import { Rift, fmt } from './rift.js';
import { generateArena } from './map.js';
import { assaultLoot } from './loot.js';
import { SPR } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Radio de la arena en baldosas.
export const ARENA_R = 13;
const CX = (MAP_W * TILE) / 2, CY = (MAP_H * TILE) / 2, R = ARENA_R * TILE;

// Barras de vida del antiguo: cada una vale lo que la vida entera de un Heraldo de su nivel.
export const BARS = 10;
const GUARDIAN_HP = 40 * 38;

// Antiguos. slot: la ranura de los objetos que suelta. Los que no tienen entrada aquí aparecen como "Próximamente".
export const ANCIENTS = {
  demonio: {
    name: 'Azrakhar', title: 'el Ala Carmesí', slot: 'casco', spr: 'demonio',
    desc: 'Demonio alado de sangre antigua. Llama a sus magos, gira con fuego a su alrededor y solo cede ante el color de su resplandor.',
    primalNames: ['Cuernos de Azrakhar', 'Yelmo del Ala Carmesí', 'Corona del Antiguo Alado'],
    mechanics: [
      ['Barra 7', 'Pilares: acaba con los magos y destruye los pilares que lo curan.'],
      ['Barra 5', 'Giro: quédate en el cono verde mientras rota.'],
      ['Barra 3', 'Resplandor: toca el área de su color para poder herirlo.'],
    ],
  },
};
// Orden de las ranuras en el menú del portal.
export const ANCIENT_SLOTS = ['casco', 'arma', 'pecho', 'guantes', 'botas', 'anillo', 'amuleto'];

const COLORS = {
  azul: { name: 'azul', main: '#4a9aff', light: '#a8d4ff', glow: 'rgba(70,150,255,' },
  rojo: { name: 'roja', main: '#ff3a3a', light: '#ffb0a0', glow: 'rgba(255,60,50,' },
};

export class Assault extends Rift {
  constructor(opts) {
    super({ ...opts, bestiary: 'osario' });
    this.assaultId = opts.ancient in ANCIENTS ? opts.ancient : 'demonio';
    this.A = ANCIENTS[this.assaultId];
    this.arena = { x: CX, y: CY, r: R };
    this.state = 'guardian';
    this.time = Infinity;
    // Toda la arena se ve en el minimapa desde el principio.
    this.explored.fill(1);
    this.newlyExplored = this.map.floor.slice();
    this.pools = []; // áreas de color de la barra 3
    this.bowls = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
      this.bowls.push([CX + Math.cos(a) * (R - 26), CY + Math.sin(a) * (R - 26)]);
    }
    this.spawnBoss();
  }

  // ---------- Arena ----------
  makeMap() { return generateArena(ARENA_R); }
  startPos() { return { x: CX, y: CY + R * 0.72 }; }
  populate() {}
  wallAt(x, y) {
    if ((x - CX) ** 2 + (y - CY) ** 2 > R * R) return true;
    return super.wallAt(x, y);
  }
  // El borde de la arena es un círculo liso.
  collide(e) {
    super.collide(e);
    const dx = e.x - CX, dy = e.y - CY, d = Math.hypot(dx, dy), max = R - e.r;
    if (d > max && d > 0) { e.x = CX + (dx / d) * max; e.y = CY + (dy / d) * max; }
  }
  // Sin reloj: el tiempo solo se mide.
  updateClock(dt) {
    if (this.state !== 'complete') this.elapsed += dt;
    else if (this.endTimer > 0) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finish(true);
    }
  }

  // ---------- Jefe ----------
  spawnBoss() {
    const L = this.L, A = this.A;
    const g = this.spawnMonster('brute', { x: CX, y: CY - R * 0.3 }, { guardian: true, name: `${A.name}, ${A.title}` });
    g.spr = A.spr; g.sprScale = 5; g.shot = '#ff5040';
    g.bar = GUARDIAN_HP * scale.hp(L);
    g.hp = g.maxHp = g.bar * BARS;
    g.dmg = 20 * scale.dmg(L);
    g.r = 46; g.speed = 85; g.color = '#a01818'; g.progress = 0; g.xp = 600; g.atkCd = 1.9;
    g.aggro = true; g.atkT = 2.5; g.mech = null; g.done = {}; g.lastMove = null;
    this.guardian = g;
    this.boss = g;
    this.shake = 12;
    this.onMessage(`¡${g.name} despierta!`, '#ff5040');
  }
  barsLeft() { const g = this.boss; return g ? Math.max(0, Math.ceil(g.hp / g.bar - 1e-6)) : 0; }

  // Umbral de la siguiente mecánica: al bajar a 7, 5 y 3 barras.
  nextThreshold(g) {
    for (const [k, frac] of [['pilares', 0.7], ['giro', 0.5], ['colores', 0.3]]) if (!g.done[k]) return { k, hp: frac * g.maxHp };
    return null;
  }
  targetable(m) {
    if (m.invuln) return false;
    if (m.shieldT > 0) return false;
    const g = this.boss;
    if (m === g && g.mech && g.mech.kind === 'colores' && this.player.colorBuff !== g.tint) return false;
    return true;
  }
  damageMonster(m, hit, opts = {}) {
    const g = this.boss;
    if (m === g && m.hp > 0) {
      if (g.mech && g.mech.kind === 'colores' && !g.invuln && this.player.colorBuff !== g.tint) {
        if (Math.random() < 0.3) this.text(m.x, m.y - m.r - 10, this.player.colorBuff ? 'Color equivocado' : 'Sin efecto', COLORS[g.tint].light, 12);
        return;
      }
      // Ningún golpe se salta una mecánica: la vida se detiene en el umbral.
      const th = !g.mech && this.nextThreshold(g);
      if (th && m.hp - hit.amount <= th.hp) {
        super.damageMonster(m, { ...hit, amount: Math.max(0, m.hp - th.hp) }, opts);
        this.startMech(g, th.k);
        return;
      }
      super.damageMonster(m, hit, opts);
      if (g.mech && g.mech.kind === 'colores' && g.hp <= 0.2 * g.maxHp && g.hp > 0) this.endMech(g);
      return;
    }
    super.damageMonster(m, hit, opts);
  }

  startMech(g, kind) {
    g.done[kind] = true;
    g.mech = { kind, phase: 'move', t: 0 };
    g.invuln = true;
    g.windup = 0; g.charging = 0; g.volley = null; g.move = null;
    this.shake = 8;
    const msg = {
      pilares: `${this.A.name} llama a sus magos: ¡acaba con ellos y destruye los pilares!`,
      giro: `${this.A.name} va a girar: ¡quédate en el cono verde!`,
      colores: `${this.A.name} resplandece: ¡toca el área de su color para poder herirlo!`,
    }[kind];
    this.onMessage(msg, '#d0b0ff');
  }
  endMech(g) {
    const kind = g.mech && g.mech.kind;
    g.mech = null; g.invuln = false; g.tint = null; g.atkT = 1.2;
    this.player.colorBuff = null;
    this.pools = [];
    if (kind === 'colores') this.onMessage(`${this.A.name} pierde su resplandor`, '#ffd23a');
    else this.onMessage(`${this.A.name} vuelve a ser vulnerable`, '#ffd23a');
  }

  updateGuardian(g, dt, d) {
    const p = this.player;
    if (g.mech) { this.updateMech(g, dt); if (g.mech && (g.mech.kind !== 'colores' || g.mech.phase === 'move')) return; }
    const anchored = !!g.mech; // en la barra 3 se queda en el centro
    if (g.volley) { this.updateVolley(g, dt); return; }
    if (g.windup > 0) {
      g.windup -= dt;
      if (g.windup <= 0) this.bossStrike(g);
      return;
    }
    if (g.charging > 0) {
      g.charging -= dt;
      this.move(g, g.cvx * dt, g.cvy * dt);
      if (!g.chargeHit && dist2(g.x, g.y, p.x, p.y) < (g.r + p.r) ** 2) { g.chargeHit = true; this.damagePlayer(g.dmg * 1.6, g, true); }
      if (Math.random() < 0.6) this.effects.push({ kind: 'poof', x: g.x, y: g.y + 20, t: 0.3, color: '#5a1418' });
      return;
    }
    if (g.atkT <= 0 && !p.dead) {
      const enraged = this.barsLeft() <= 2;
      g.atkT = g.atkCd * (anchored ? 1.3 : enraged ? 0.8 : 1);
      const moves = anchored ? ['blast', 'nova', 'volley'] : ['blast', 'nova', 'volley', 'charge'];
      let mv = pick(moves);
      if (mv === g.lastMove) mv = pick(moves);
      g.move = g.lastMove = mv;
      g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      g.windup = { blast: 0.35, nova: 0.9, volley: 0.9, charge: 0.85 }[mv];
      return;
    }
    if (anchored) return;
    if (d > g.r + p.r + 30) {
      const spd = g.speed * (g.slow > 0 ? 0.6 : 1);
      this.move(g, ((p.x - g.x) / d) * spd * dt, ((p.y - g.y) / d) * spd * dt);
    }
  }

  // Patrones normales, parecidos a los de los Heraldos de las grietas.
  bossStrike(g) {
    const p = this.player;
    g.strikeT = 0.15;
    if (g.move === 'blast') {
      // Áreas rojas que estallan: una sobre el jugador y dos cerca.
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = i ? rand(90, 170) : 0;
        const pos = this.clampIn(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 40);
        this.hazards.push({ owner: 'enemy', x: pos.x, y: pos.y, r: 85, t: 1.1, max: 1.1, dmg: g.dmg * 2.2, color: '#ff3030', kind: 'blast' });
      }
    } else if (g.move === 'nova') {
      // Anillo de proyectiles que recorre el área marcada alrededor del jefe.
      const n = 26, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2;
        this.projectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 9, dmg: g.dmg, life: NOVA_R / 340, owner: 'enemy', src: g, color: '#ff5040' });
      }
      this.shake = Math.max(this.shake, 5);
    } else if (g.move === 'volley') {
      g.volley = { a: g.aimA, n: 4, t: 0 };
    } else if (g.move === 'charge') {
      g.cvx = Math.cos(g.aimA) * 930; g.cvy = Math.sin(g.aimA) * 930; g.charging = CHARGE_LEN / 930; g.chargeHit = false;
      this.shake = Math.max(this.shake, 6);
    }
  }
  // Ráfaga dentro del rectángulo rojo: filas de proyectiles hacia donde estaba el jugador.
  updateVolley(g, dt) {
    const v = g.volley;
    v.t -= dt;
    if (v.t > 0) return;
    v.t = 0.16; v.n--;
    const nx = -Math.sin(v.a), ny = Math.cos(v.a), lanes = 6;
    for (let i = 0; i < lanes; i++) {
      const o = ((i + 0.5) / lanes - 0.5) * VOLLEY_W * 2 + rand(-6, 6);
      this.projectiles.push({ x: g.x + nx * o, y: g.y + ny * o, vx: Math.cos(v.a) * 460, vy: Math.sin(v.a) * 460, r: 9, dmg: g.dmg * 0.8, life: VOLLEY_LEN / 460, owner: 'enemy', src: g, color: '#ff6a40' });
    }
    if (v.n <= 0) g.volley = null;
  }
  clampIn(x, y, margin) {
    const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy), max = R - margin;
    return d > max ? { x: CX + (dx / d) * max, y: CY + (dy / d) * max } : { x, y };
  }

  // ---------- Mecánicas ----------
  updateMech(g, dt) {
    const M = g.mech, p = this.player;
    M.t += dt;
    if (M.phase === 'move') {
      // Vuela al centro, invulnerable.
      const dx = CX - g.x, dy = CY - g.y, d = Math.hypot(dx, dy), step = 420 * dt;
      if (d > step) { g.x += (dx / d) * step; g.y += (dy / d) * step; return; }
      g.x = CX; g.y = CY;
      M.phase = 'run'; M.t = 0;
      this.shake = 10;
      this.effects.push({ kind: 'ring', x: g.x, y: g.y, r: 160, t: 0.5, max: 0.5, color: '#b070ff' });
      if (M.kind === 'pilares') this.spawnPillars(g);
      else if (M.kind === 'giro') {
        M.dir = Math.random() < 0.5 ? 1 : -1; // 1: derecha (horario), -1: izquierda
        M.a = Math.atan2(p.y - g.y, p.x - g.x); // el cono empieza donde está el jugador
        M.lap = 0; M.wait = 2.6; M.tick = 0;
      } else if (M.kind === 'colores') {
        g.invuln = false;
        M.cycle = 0;
        this.colorCycle(g);
      }
      return;
    }
    if (M.kind === 'pilares') {
      // Cada mago vivo cura al jefe a través de su pilar (sin pasar de la barra 8).
      const mages = this.monsters.filter((m) => m.role === 'mago' && m.hp > 0);
      if (mages.length) {
        const cap = 0.8 * g.maxHp;
        const before = g.hp;
        g.hp = Math.min(cap, Math.max(g.hp, g.hp + g.bar * MAGE_HEAL * mages.length * dt));
        M.healAcc = (M.healAcc || 0) + (g.hp - before);
        if (M.healAcc > g.bar * 0.02) { this.text(g.x + rand(-20, 20), g.y - 80, `+${fmt(M.healAcc)}`, '#60ff90', 13); M.healAcc = 0; }
      }
      // Mientras tanto lanza su anillo de proyectiles de vez en cuando.
      M.novaT = (M.novaT ?? 3) - dt;
      if (M.novaT <= 0 && !p.dead) { M.novaT = 5; g.move = 'nova'; g.windupMech = 0.9; }
      if (g.windupMech > 0) { g.windupMech -= dt; if (g.windupMech <= 0) this.bossStrike(g); }
      if (!this.monsters.some((m) => m.role === 'pilar' && m.hp > 0)) this.endMech(g);
    } else if (M.kind === 'giro') {
      if (M.wait > 0) {
        M.wait -= dt;
        return;
      }
      const speed = (Math.PI * 2) / SPIN_LAP;
      M.a += M.dir * speed * dt;
      M.swept = (M.swept || 0) + speed * dt;
      // El área roja daña a menudo a quien esté fuera del cono.
      M.tick -= dt;
      if (M.tick <= 0) {
        M.tick = 0.25;
        if (!p.dead && !this.inSafeCone(g, M)) {
          this.damagePlayer(g.dmg * 1.1, null);
          this.effects.push({ kind: 'poof', x: p.x, y: p.y, t: 0.3, color: '#ff3030' });
        }
      }
      if (M.swept >= Math.PI * 2) {
        M.swept = 0; M.lap++;
        if (M.lap >= 2) { this.endMech(g); return; }
        M.wait = 1.2;
        this.onMessage('¡Otra vuelta!', '#7dff8a');
      }
    } else if (M.kind === 'colores') {
      M.cycleT -= dt;
      if (M.cycleT <= 0) this.colorCycle(g);
      for (const pool of this.pools) pool.life -= dt;
      this.pools = this.pools.filter((pl) => pl.life > 0);
      for (const pool of this.pools) {
        if (!p.dead && dist2(p.x, p.y, pool.x, pool.y) < (pool.r + p.r * 0.5) ** 2 && p.colorBuff !== pool.color) {
          p.colorBuff = pool.color;
          this.text(p.x, p.y - 36, `Marca ${COLORS[pool.color].name}`, COLORS[pool.color].light, 14);
          this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 40, t: 0.4, max: 0.4, color: COLORS[pool.color].main });
        }
      }
    }
  }
  inSafeCone(g, M) {
    const p = this.player;
    return Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), M.a)) < SPIN_ARC / 2;
  }

  spawnPillars(g) {
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const px = CX + Math.cos(a) * R * 0.68, py = CY + Math.sin(a) * R * 0.68;
      const pil = this.spawnMonster('grunt', { x: px, y: py }, { name: 'Pilar antiguo' });
      Object.assign(pil, { role: 'pilar', fixed: true, spr: 'pilar', sprScale: 4, r: 22, color: '#4a4a6a', xp: 0, progress: 0, aggro: true });
      pil.hp = pil.maxHp = g.bar * 0.06;
      pil.shieldT = Infinity; // protegido mientras su mago viva
      const mx = CX + Math.cos(a) * (R * 0.68 + 70), my = CY + Math.sin(a) * (R * 0.68 + 70);
      const mage = this.spawnMonster('grunt', { x: mx, y: my }, { name: 'Mago del culto' });
      Object.assign(mage, { role: 'mago', fixed: true, spr: 'mago', sprScale: 3, r: 16, color: '#3a2a6a', xp: 0, progress: 0, aggro: true, pillar: pil });
      mage.hp = mage.maxHp = g.bar * 0.04;
      this.effects.push({ kind: 'poof', x: px, y: py, t: 0.5, color: '#8a6ad8' });
      this.effects.push({ kind: 'poof', x: mx, y: my, t: 0.5, color: '#7fe8ff' });
    }
  }

  colorCycle(g) {
    const M = g.mech;
    M.cycle++;
    M.cycleT = COLOR_CYCLE;
    g.tint = Math.random() < 0.5 ? 'azul' : 'rojo';
    this.effects.push({ kind: 'ring', x: g.x, y: g.y, r: 140, t: 0.6, max: 0.6, color: COLORS[g.tint].main });
    // Cada resplandor borra la marca anterior: hay que tomar una nueva aunque el color se repita.
    this.player.colorBuff = null;
    this.onMessage(`${this.A.name} cambia su resplandor`, '#d0b0ff');
    // Tres áreas de cada color durante 5 segundos.
    const spots = [];
    for (const color of ['azul', 'rojo', 'azul', 'rojo', 'azul', 'rojo']) {
      let pos = null;
      for (let k = 0; k < 60 && !pos; k++) {
        const a = Math.random() * Math.PI * 2, d = rand(150, R - 60);
        const q = { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d };
        if (spots.every((s) => dist2(s.x, s.y, q.x, q.y) > 120 * 120)) pos = q;
      }
      if (!pos) continue;
      spots.push(pos);
      this.pools.push({ ...pos, r: 42, color, life: 5, max: 5 });
    }
  }

  // ---------- Muertes y final ----------
  killMonster(m) {
    if (m.role === 'mago') {
      this.kills++;
      this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.5, color: '#7fe8ff' });
      if (m.pillar) m.pillar.shieldT = 0;
      this.onMessage('Mago abatido: su pilar ya se puede destruir', '#a8d4ff');
      return;
    }
    if (m.role === 'pilar') {
      // Al romperse, el pilar estalla alrededor: hay que alejarse.
      this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.5, color: '#8a6ad8' });
      const g = this.boss;
      this.hazards.push({ owner: 'enemy', x: m.x, y: m.y, r: 140, t: 1.3, max: 1.3, dmg: (g ? g.dmg : 20) * 3, color: '#ff3030', kind: 'blast' });
      this.shake = Math.max(this.shake, 6);
      return;
    }
    if (m === this.boss) {
      this.kills++;
      this.xp += m.xp * scale.xp(this.L);
      const look = this.spriteFor(m);
      this.effects.push({ kind: 'corpse', set: look.set, scale: look.scale, x: m.x, y: m.y + m.r * 0.6, flip: this.player.x < m.x, t: 1.2, max: 1.2 });
      const items = assaultLoot(this.A.slot, this.L, this.cls, this.A.primalNames);
      items.forEach((it, i) => {
        const a = (i / items.length) * Math.PI * 2, pos = this.clampIn(m.x + Math.cos(a) * 80, m.y + Math.sin(a) * 60, 30);
        this.drops.push({ kind: 'item', item: it, x: pos.x, y: pos.y, bob: Math.random() * 6 });
      });
      for (let i = 0; i < 6; i++) this.dropGold(m.x + rand(-60, 60), m.y + rand(-50, 50), 12);
      this.completeRift();
      return;
    }
    super.killMonster(m);
  }
  completeRift() {
    this.state = 'complete';
    this.guardian = null;
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.pools = [];
    this.player.colorBuff = null;
    this.shake = 15;
    this.onMessage(`¡${this.A.name} ha caído!`, '#ffd23a');
    this.endTimer = 4;
  }

  // ---------- Render ----------
  renderFloor(ctx, camX, camY, W, H, now) {
    const T = SPR.arena || SPR.tiles;
    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE)), ty1 = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE));
    const g = this.map.grid, sh = this.map.shade;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const i = ty * MAP_W + tx, s = sh[i];
        ctx.drawImage((g[i] ? T.top : T.floor)[s % 6], tx * TILE, ty * TILE, TILE, TILE);
      }
    }
    // Fuera del círculo: oscuridad.
    ctx.save();
    ctx.fillStyle = '#04040a';
    ctx.beginPath();
    ctx.rect(camX - 10, camY - 10, W + 20, H + 20);
    ctx.arc(CX, CY, R + 14, 0, Math.PI * 2, true);
    ctx.fill();
    // Círculo ritual grabado en el suelo.
    ctx.strokeStyle = 'rgba(140,100,240,0.22)'; ctx.lineWidth = 3;
    for (const rr of [R * 0.33, R * 0.62]) { ctx.beginPath(); ctx.arc(CX, CY, rr, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k * 4 * Math.PI) / 5, x = CX + Math.cos(a) * R * 0.62, y = CY + Math.sin(a) * R * 0.62;
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(160,120,255,0.3)';
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2 + now * 0.05, x = CX + Math.cos(a) * R * 0.475, y = CY + Math.sin(a) * R * 0.475;
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - (k % 2 ? 6 : 3), 6, k % 2 ? 12 : 6);
    }
    // Borde de piedra.
    ctx.strokeStyle = '#05050c'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.arc(CX, CY, R + 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#22233e'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(CX, CY, R + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#4a4a7a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(CX, CY, R + 1, 0, Math.PI * 2); ctx.stroke();
    // Braseros de fuego frío alrededor.
    for (const [x, y] of this.bowls) {
      ctx.fillStyle = '#0d0910'; ctx.fillRect(Math.round(x) - 9, Math.round(y) - 4, 18, 10);
      ctx.fillStyle = '#3a3a5e'; ctx.fillRect(Math.round(x) - 8, Math.round(y) - 3, 16, 4);
      for (let i = 0; i < 5; i++) {
        const ph = (now * 1.6 + i / 5 + x * 0.01) % 1;
        const fx = x + Math.sin(i * 1.7 + now * 5) * 4, fy = y - 4 - ph * 26;
        const sz = Math.max(2, Math.round((1 - ph) * 7));
        ctx.fillStyle = ph < 0.3 ? '#e8f4ff' : ph < 0.6 ? '#7ab0ff' : '#5a3ad0';
        ctx.fillRect(Math.round(fx - sz / 2), Math.round(fy - sz / 2), sz, sz);
      }
    }
    ctx.restore();
    return this.bowls;
  }

  renderUnder(ctx, now) {
    const g = this.boss, p = this.player;
    ctx.save();
    // Bruma violeta en el centro.
    ctx.globalCompositeOperation = 'lighter';
    const grd = ctx.createRadialGradient(CX, CY, 0, CX, CY, R);
    grd.addColorStop(0, 'rgba(90,50,180,0.16)'); grd.addColorStop(1, 'rgba(20,30,90,0)');
    ctx.fillStyle = grd; ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
    ctx.globalCompositeOperation = 'source-over';
    // Áreas de color (barra 3).
    for (const pl of this.pools) {
      const C = COLORS[pl.color], fade = Math.min(1, pl.life / 0.6), pulse = 0.5 + 0.5 * Math.sin(now * 6);
      ctx.globalAlpha = (0.3 + 0.1 * pulse) * fade; ctx.fillStyle = C.main;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = C.light; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pl.life / pl.max)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Marca de color del jugador.
    if (p.colorBuff && !p.dead) {
      const C = COLORS[p.colorBuff];
      ctx.strokeStyle = C.main; ctx.lineWidth = 3; ctx.globalAlpha = 0.8 + 0.2 * Math.sin(now * 8);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 22, 9, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (g && g.hp > 0) {
      const M = g.mech;
      // Giro: todo rojo salvo el cono verde.
      if (M && M.kind === 'giro' && M.phase === 'run') {
        const a0 = M.a - SPIN_ARC / 2, a1 = M.a + SPIN_ARC / 2, warn = M.wait > 0;
        ctx.globalAlpha = warn ? 0.16 + 0.08 * Math.sin(now * 10) : 0.28;
        ctx.fillStyle = '#ff2020';
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, R + 4, a1, a0 + Math.PI * 2); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.32; ctx.fillStyle = '#40ff70';
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, R + 4, a0, a1); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, R + 4, a0, a1); ctx.closePath(); ctx.stroke();
        // Flechas que indican el sentido del giro.
        ctx.fillStyle = '#c8ffd8'; ctx.globalAlpha = warn ? 0.65 + 0.35 * Math.sin(now * 12) : 0.9;
        for (let k = 0; k < 3; k++) {
          const rr = R * (0.35 + 0.22 * k), ah = M.a + M.dir * (SPIN_ARC / 2 + 0.12);
          const x = g.x + Math.cos(ah) * rr, y = g.y + Math.sin(ah) * rr, t = ah + (M.dir * Math.PI) / 2;
          ctx.save(); ctx.translate(x, y); ctx.rotate(t);
          ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      // Telegrafía de los patrones normales.
      const tele = (g.windup > 0 && g.move) ? g.move : g.windupMech > 0 ? 'nova' : null;
      if (tele) {
        ctx.fillStyle = 'rgba(255,40,30,0.2)';
        ctx.strokeStyle = 'rgba(255,70,50,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        if (tele === 'nova') {
          ctx.beginPath(); ctx.arc(g.x, g.y, NOVA_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (tele === 'volley' || tele === 'charge') {
          const len = tele === 'volley' ? VOLLEY_LEN : CHARGE_LEN + g.r, w = tele === 'volley' ? VOLLEY_W : g.r;
          ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.aimA);
          ctx.beginPath(); ctx.rect(0, -w, len, w * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.setLineDash([]);
      }
      // Resplandor del color del jefe (barra 3).
      if (g.tint) {
        const C = COLORS[g.tint];
        ctx.globalCompositeOperation = 'lighter';
        const gg = ctx.createRadialGradient(g.x, g.y - 40, 0, g.x, g.y - 40, 150);
        gg.addColorStop(0, C.glow + (0.45 + 0.15 * Math.sin(now * 5)) + ')'); gg.addColorStop(1, C.glow + '0)');
        ctx.fillStyle = gg; ctx.fillRect(g.x - 150, g.y - 190, 300, 300);
        ctx.globalCompositeOperation = 'source-over';
      }
      // Escudo violeta mientras es invulnerable.
      if (g.invuln) {
        ctx.strokeStyle = '#b090ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 6);
        ctx.beginPath(); ctx.ellipse(g.x, g.y - 30, 95, 80, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  renderOver(ctx, now) {
    const g = this.boss;
    if (!g || g.hp <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Rayos: mago → pilar (frío) y pilar → jefe (cura).
    for (const m of this.monsters) {
      if (m.role !== 'mago' || m.hp <= 0 || !m.pillar || m.pillar.hp <= 0) continue;
      const pl = m.pillar, px = pl.x, py = pl.y - 80;
      const beam = (x1, y1, x2, y2, c1, c2, w) => {
        for (const [ww, col, al] of [[w * 2.2, c1, 0.25], [w, c1, 0.7], [Math.max(2, w * 0.35), c2, 1]]) {
          ctx.globalAlpha = al * (0.8 + 0.2 * Math.sin(now * 30 + m.seed)); ctx.strokeStyle = col; ctx.lineWidth = ww;
          ctx.beginPath(); ctx.moveTo(x1, y1);
          for (let i = 1; i < 6; i++) { const k = i / 6; ctx.lineTo(x1 + (x2 - x1) * k + Math.sin(now * 20 + i * 2 + m.seed) * 4, y1 + (y2 - y1) * k + Math.cos(now * 17 + i) * 4); }
          ctx.lineTo(x2, y2); ctx.stroke();
        }
      };
      beam(m.x, m.y - 30, px, py, '#4a9aff', '#e0f4ff', 6);
      beam(px, py, g.x, g.y - 50, '#60ff90', '#e8ffe8', 5);
    }
    ctx.restore();
  }
}

// Tamaños de las telegrafías (deben coincidir con los ataques).
const NOVA_R = 270;
const VOLLEY_LEN = 470, VOLLEY_W = 78;
const CHARGE_LEN = 420;
const SPIN_LAP = 8; // segundos por vuelta del cono
const SPIN_ARC = 0.95; // ancho del cono seguro (radianes, unos 54°)
const COLOR_CYCLE = 10;
// Curación por mago vivo, en fracción de una barra por segundo. Con un juego limpio (unos 20 s para
// los 4 magos y pilares) el jefe recupera alrededor de media barra.
const MAGE_HEAL = 0.01; // segundos entre resplandores de la barra 3
