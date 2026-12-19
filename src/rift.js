// Simulación y renderizado de una Falla Mayor.
import {
  TILE, MAP_W, MAP_H, RIFT_TIME, PROGRESS_GOAL, PROGRESS_PLACED,
  scale, MONSTERS, ELITE_AFFIXES, PYLONS,
} from './config.js';
import { generateMap } from './map.js';
import { rollItem, armorReduction, RARITY } from './loot.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Rift {
  constructor({ level, stats, input, onEnd, onLoot, onMessage }) {
    this.L = level;
    this.st = stats;
    this.input = input;
    this.onEnd = onEnd;
    this.onLoot = onLoot;
    this.onMessage = onMessage;

    this.map = generateMap();
    this.time = RIFT_TIME;
    this.elapsed = 0;
    this.progress = 0;
    this.state = 'running'; // running | guardian | complete
    this.failed = false;
    this.kills = 0;
    this.xp = 0;
    this.loot = [];
    this.monsters = [];
    this.projectiles = [];
    this.hazards = [];
    this.texts = [];
    this.drops = [];
    this.pylons = [];
    this.effects = [];
    this.shake = 0;
    this.guardian = null;
    this.endTimer = -1;

    this.flow = new Int16Array(MAP_W * MAP_H);
    this.flowT = 0;
    this.explored = new Uint8Array(MAP_W * MAP_H);
    this.minimapBase = null;

    // Jugador
    const start = this.randomFloor();
    this.player = {
      x: start.x, y: start.y, r: 14, hp: stats.maxHp, maxHp: stats.maxHp,
      cd: { bolt: 0, meteor: 0, dash: 0, nova: 0, fury: 0, potion: 0 },
      buffs: { poder: 0, velocidad: 0, escudo: 0, canalizacion: 0, fury: 0 },
      invuln: 0, dead: false, respawn: 0, deaths: 0, flash: 0, conduitT: 0,
      facing: 0,
    };
    this.populate(start);
    this.computeFlow();
  }

  // ---------- Mapa ----------
  isWall(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
    return this.map.grid[ty * MAP_W + tx] === 1;
  }
  wallAt(x, y) { return this.isWall(Math.floor(x / TILE), Math.floor(y / TILE)); }
  randomFloor() {
    const i = pick(this.map.floor);
    return { x: (i % MAP_W) * TILE + TILE / 2, y: Math.floor(i / MAP_W) * TILE + TILE / 2, i };
  }
  // Empuja un círculo fuera de los muros.
  collide(e) {
    const r = e.r;
    const x0 = Math.floor((e.x - r) / TILE), x1 = Math.floor((e.x + r) / TILE);
    const y0 = Math.floor((e.y - r) / TILE), y1 = Math.floor((e.y + r) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!this.isWall(tx, ty)) continue;
        const nx = clamp(e.x, tx * TILE, tx * TILE + TILE);
        const ny = clamp(e.y, ty * TILE, ty * TILE + TILE);
        const dx = e.x - nx, dy = e.y - ny;
        const d2 = dx * dx + dy * dy;
        if (d2 < r * r) {
          if (d2 === 0) { e.x += r; continue; }
          const d = Math.sqrt(d2);
          e.x += (dx / d) * (r - d);
          e.y += (dy / d) * (r - d);
        }
      }
    }
  }
  move(e, dx, dy) {
    e.x += dx; e.y += dy;
    this.collide(e);
  }
  lineOfSight(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    const steps = Math.ceil(d / (TILE / 3));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.wallAt(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    }
    return true;
  }
  // Campo de flujo (BFS) hacia el jugador para que los monstruos naveguen la cueva.
  computeFlow() {
    const f = this.flow;
    f.fill(-1);
    const ptx = Math.floor(this.player.x / TILE), pty = Math.floor(this.player.y / TILE);
    const q = new Int32Array(MAP_W * MAP_H);
    let h = 0, t = 0;
    const s = pty * MAP_W + ptx;
    f[s] = 0; q[t++] = s;
    const g = this.map.grid;
    while (h < t) {
      const c = q[h++];
      const d = f[c];
      if (d > 40) continue;
      const nb = [c - 1, c + 1, c - MAP_W, c + MAP_W];
      for (const n of nb) {
        if (n >= 0 && n < g.length && !g[n] && f[n] === -1) { f[n] = d + 1; q[t++] = n; }
      }
    }
  }
  flowDir(e) {
    const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
    const here = this.flow[ty * MAP_W + tx];
    if (here <= 1) return null;
    let best = here, bx = 0, by = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = tx + dx, ny = ty + dy;
      if (this.isWall(nx, ny)) continue;
      if (dx && dy && (this.isWall(tx + dx, ty) || this.isWall(tx, ty + dy))) continue;
      const v = this.flow[ny * MAP_W + nx];
      if (v >= 0 && v < best) { best = v; bx = dx; by = dy; }
    }
    if (best === here) return null;
    const cx = (tx + bx) * TILE + TILE / 2, cy = (ty + by) * TILE + TILE / 2;
    const d = Math.hypot(cx - e.x, cy - e.y) || 1;
    return { x: (cx - e.x) / d, y: (cy - e.y) / d };
  }

  // ---------- Población ----------
  populate(start) {
    const packs = [];
    let placed = 0, guard = 0;
    const minFromStart = (TILE * 14) ** 2;
    while (placed < PROGRESS_PLACED && guard++ < 3000) {
      const p = this.randomFloor();
      if (dist2(p.x, p.y, start.x, start.y) < minFromStart) continue;
      if (packs.some((q) => dist2(p.x, p.y, q.x, q.y) < (TILE * 7) ** 2)) continue;
      packs.push(p);
      const n = packs.length;
      if (n % 7 === 3) placed += this.spawnElitePack(p, 'rare');
      else if (n % 7 === 6) placed += this.spawnElitePack(p, 'champion');
      else placed += this.spawnPack(p);
    }
    // Pilones
    const types = Object.keys(PYLONS);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 200; k++) {
        const p = this.randomFloor();
        if (dist2(p.x, p.y, start.x, start.y) < (TILE * 12) ** 2) continue;
        if (this.pylons.some((q) => dist2(p.x, p.y, q.x, q.y) < (TILE * 20) ** 2)) continue;
        this.pylons.push({ x: p.x, y: p.y, type: types[i % types.length], used: false });
        break;
      }
    }
  }
  scatter(c, spread) {
    for (let k = 0; k < 12; k++) {
      const x = c.x + rand(-spread, spread), y = c.y + rand(-spread, spread);
      if (!this.wallAt(x, y)) return { x, y };
    }
    return { x: c.x, y: c.y };
  }
  spawnPack(c) {
    const roll = Math.random();
    let comp;
    if (roll < 0.3) comp = ['grunt', 'grunt', 'grunt', 'grunt', 'archer', 'archer'];
    else if (roll < 0.5) comp = Array(9).fill('swarm');
    else if (roll < 0.7) comp = ['brute', 'grunt', 'grunt', 'grunt'];
    else if (roll < 0.85) comp = ['archer', 'archer', 'archer', 'grunt', 'grunt'];
    else comp = ['brute', 'brute', 'swarm', 'swarm', 'swarm', 'swarm'];
    let prog = 0;
    for (const t of comp) {
      const m = this.spawnMonster(t, this.scatter(c, TILE * 2.5));
      prog += m.progress;
    }
    return prog;
  }
  spawnElitePack(c, kind) {
    const nAff = this.L >= 20 ? 3 : this.L >= 8 ? 2 : 1;
    const aff = Object.keys(ELITE_AFFIXES).sort(() => Math.random() - 0.5).slice(0, nAff);
    const base = pick(['grunt', 'archer', 'brute']);
    let prog = 0;
    if (kind === 'champion') {
      for (let i = 0; i < 4; i++) {
        const m = this.spawnMonster(base, this.scatter(c, TILE * 1.5), { elite: 'champion', affixes: aff });
        prog += m.progress;
      }
    } else {
      const m = this.spawnMonster(base, c, { elite: 'rare', affixes: aff });
      prog += m.progress;
      for (let i = 0; i < 5; i++) {
        const mm = this.spawnMonster(base === 'brute' ? 'grunt' : base, this.scatter(c, TILE * 2), { elite: 'minion' });
        prog += mm.progress;
      }
    }
    return prog;
  }
  spawnMonster(type, pos, opts = {}) {
    const d = MONSTERS[type];
    const L = this.L;
    let hp = d.hp * scale.hp(L), dmg = d.dmg * scale.dmg(L), speed = d.speed, r = d.radius;
    let progress = d.progress, xp = d.xp, atkCd = d.atkCd;
    const affixes = opts.affixes || [];
    if (opts.elite === 'champion') { hp *= 4; dmg *= 1.3; progress *= 3; xp *= 4; r *= 1.15; }
    if (opts.elite === 'rare') { hp *= 7; dmg *= 1.5; progress = 10; xp *= 8; r *= 1.3; }
    if (opts.elite === 'minion') { hp *= 1.6; progress *= 1.2; xp *= 1.5; }
    if (affixes.includes('rapido')) { speed *= 1.5; atkCd *= 0.7; }
    if (affixes.includes('fortificado')) hp *= 1.5;
    const m = {
      type, def: d, x: pos.x, y: pos.y, r, hp, maxHp: hp, dmg, speed, progress, xp, atkCd,
      elite: opts.elite || null, affixes, aggro: false, atkT: rand(0, atkCd), windup: 0,
      slow: 0, frozen: 0, flash: 0, shieldT: 0, shieldCd: rand(3, 6), affT: rand(1, 4), trailT: 0,
      name: opts.name || d.name, color: d.color, guardian: !!opts.guardian, phase: 0,
    };
    if (opts.elite === 'rare') m.name = `${pick(['Gorth', 'Vex', 'Moloch', 'Ulgar', 'Sarnak'])} el ${pick(['Profano', 'Hambriento', 'Eterno', 'Cruel'])}`;
    this.monsters.push(m);
    return m;
  }
  spawnGuardian() {
    this.state = 'guardian';
    // Los monstruos restantes huyen de la falla.
    for (const m of this.monsters) this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.5, color: '#555' });
    this.monsters = [];
    this.hazards = this.hazards.filter((h) => h.owner === 'player');
    let pos = null;
    for (let k = 0; k < 300; k++) {
      const p = this.randomFloor();
      const d = Math.sqrt(dist2(p.x, p.y, this.player.x, this.player.y));
      if (d > TILE * 5 && d < TILE * 9 && this.flow[p.i] > 0) { pos = p; break; }
    }
    pos = pos || this.scatter(this.player, TILE * 3);
    const L = this.L;
    const name = pick(['Orlash', 'Saxtris', 'Perendi', 'Ember', 'Voracity', 'Rime']);
    const g = this.spawnMonster('brute', pos, { guardian: true, name: `${name}, Guardián de la Falla` });
    g.hp = g.maxHp = 40 * 38 * scale.hp(L);
    g.dmg = 14 * scale.dmg(L);
    g.r = 40; g.speed = 70; g.color = '#d9302a'; g.progress = 0; g.xp = 200; g.atkCd = 2.2;
    g.aggro = true;
    this.guardian = g;
    this.shake = 12;
    this.onMessage('¡Ha aparecido el Guardián de la Falla!', '#ff5040');
  }

  // ---------- Bucle ----------
  update(dt) {
    if (this.state !== 'complete') {
      this.time -= dt;
      this.elapsed += dt;
      if (this.time <= 0 && !this.failed) {
        this.failed = true;
        this.onMessage('Se acabó el tiempo. La falla ha fracasado.', '#ff5040');
      }
    } else if (this.endTimer > 0) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finish(true);
    }
    this.flowT -= dt;
    if (this.flowT <= 0) { this.computeFlow(); this.flowT = 0.35; }
    this.updatePlayer(dt);
    this.updateMonsters(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateDrops(dt);
    for (const t of this.texts) { t.life -= dt; t.y += t.vy * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const e of this.effects) e.t -= dt;
    this.effects = this.effects.filter((e) => e.t > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
    this.reveal();
  }

  updatePlayer(dt) {
    const p = this.player, st = this.st, inp = this.input;
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
    for (const k in p.buffs) p.buffs[k] = Math.max(0, p.buffs[k] - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    if (p.dead) {
      p.respawn -= dt;
      if (p.respawn <= 0) {
        p.dead = false; p.hp = p.maxHp; p.invuln = 2.5;
        this.onMessage('Has revivido', '#9fd0ff');
      }
      return;
    }
    if (this.state === 'complete') return;
    p.hp = Math.min(p.maxHp, p.hp + st.regen * dt);

    let mx = 0, my = 0;
    if (inp.keys.has('w') || inp.keys.has('arrowup')) my -= 1;
    if (inp.keys.has('s') || inp.keys.has('arrowdown')) my += 1;
    if (inp.keys.has('a') || inp.keys.has('arrowleft')) mx -= 1;
    if (inp.keys.has('d') || inp.keys.has('arrowright')) mx += 1;
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    // Joystick analógico (táctil): su magnitud va de 0 a 1.
    if (inp.stick && (inp.stick.x || inp.stick.y)) { mx = inp.stick.x; my = inp.stick.y; }
    if (mx || my) {
      const speed = 230 * (1 + st.ms / 100) * (p.buffs.velocidad > 0 ? 1.8 : 1);
      this.move(p, mx * speed * dt, my * speed * dt);
      p.moveDir = Math.atan2(my, mx);
    }
    // Modo automático (celular): apunta solo al enemigo visible más cercano.
    let target = null;
    if (inp.auto) {
      target = this.nearestTarget(480);
      if (target) p.facing = Math.atan2(target.y - p.y, target.x - p.x);
      else if (mx || my) p.facing = p.moveDir;
    } else {
      p.facing = Math.atan2(inp.world.y - p.y, inp.world.x - p.x);
    }
    const w = inp.auto
      ? (target ? { x: target.x, y: target.y } : { x: p.x + Math.cos(p.facing) * 220, y: p.y + Math.sin(p.facing) * 220 })
      : inp.world;
    const cdr = 1 - st.cdr / 100;
    const furyCdr = p.buffs.fury > 0 && st.powers.has('furiaEterna') ? 0.5 : 1;
    const aspd = st.attacksPerSec * (p.buffs.velocidad > 0 ? 1.4 : 1);

    if ((inp.mouse.left || (inp.auto && target)) && p.cd.bolt <= 0) {
      p.cd.bolt = 1 / aspd;
      const spread = st.powers.has('torrente') ? [-0.18, 0, 0.18] : [0];
      for (const s of spread) {
        const a = p.facing + s;
        this.projectiles.push({
          x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640,
          r: 6, coef: 1, life: 0.9, owner: 'player', pierce: st.powers.has('eco'), hit: new Set(), color: '#9fd0ff',
        });
      }
    }
    if ((inp.mouse.right || inp.pressed.has('meteor')) && p.cd.meteor <= 0) {
      p.cd.meteor = 4 * cdr * furyCdr;
      const d = Math.min(450, Math.hypot(w.x - p.x, w.y - p.y));
      const a = p.facing;
      const tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
      this.castMeteor(tx, ty, 0.6);
      if (st.powers.has('meteoroDoble')) this.castMeteor(tx + rand(-40, 40), ty + rand(-40, 40), 1.0);
    }
    if ((inp.pressed.has(' ') || inp.pressed.has('dash')) && p.cd.dash <= 0) {
      p.cd.dash = 3 * cdr * furyCdr;
      const ox = p.x, oy = p.y;
      // En modo automático el teletransporte sigue al joystick (sirve para esquivar).
      const a = inp.auto && (mx || my) ? p.moveDir : p.facing;
      let best = 0;
      for (let d = 10; d <= 200; d += 10) {
        if (this.wallAt(ox + Math.cos(a) * d, oy + Math.sin(a) * d)) break;
        best = d;
      }
      p.x = ox + Math.cos(a) * best; p.y = oy + Math.sin(a) * best;
      this.collide(p);
      p.invuln = Math.max(p.invuln, 0.25);
      this.effects.push({ kind: 'trail', x: ox, y: oy, x2: p.x, y2: p.y, t: 0.3, color: '#c9a0ff' });
      if (st.powers.has('pasoSombrio')) this.playerBlast(ox, oy, 110, 2.5, '#c9a0ff', true);
    }
    if ((inp.pressed.has('q') || inp.pressed.has('nova')) && p.cd.nova <= 0) {
      p.cd.nova = 8 * cdr * furyCdr;
      this.playerBlast(p.x, p.y, 150, 1.6, '#8ae0ff', true, 2.0);
    }
    if ((inp.pressed.has('e') || inp.pressed.has('fury')) && p.cd.fury <= 0) {
      p.cd.fury = 20 * cdr;
      p.buffs.fury = st.powers.has('furiaEterna') ? 12 : 6;
      this.onMessage('¡Furia!', '#ff5050');
    }
    if ((inp.pressed.has('r') || inp.pressed.has('potion')) && p.cd.potion <= 0) {
      p.cd.potion = 30;
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.6);
      this.text(p.x, p.y - 30, `+${Math.round(p.maxHp * 0.6)}`, '#50ff70', 18);
    }

    // Pilones
    for (const py of this.pylons) {
      if (py.used || dist2(p.x, p.y, py.x, py.y) > 40 * 40) continue;
      py.used = true;
      const P = PYLONS[py.type];
      p.buffs[py.type] = P.duration;
      this.onMessage(`Pilón de ${P.name}: ${P.desc}`, P.color);
      this.effects.push({ kind: 'ring', x: py.x, y: py.y, r: 120, t: 0.6, max: 0.6, color: P.color });
    }
    // Canalización
    if (p.buffs.canalizacion > 0) {
      p.conduitT -= dt;
      if (p.conduitT <= 0) {
        p.conduitT = 0.35;
        const targets = this.monsters.filter((m) => dist2(m.x, m.y, p.x, p.y) < 280 * 280).slice(0, 6);
        for (const m of targets) {
          this.damageMonster(m, this.rollDamage(2.2, m, false));
          this.effects.push({ kind: 'zap', x: p.x, y: p.y, x2: m.x, y2: m.y, t: 0.15, color: '#d0a0ff' });
        }
      }
    }
  }

  nearestTarget(range) {
    const p = this.player;
    let best = null, bd = range * range;
    for (const m of this.monsters) {
      const d = dist2(m.x, m.y, p.x, p.y);
      if (d < bd && this.lineOfSight(p.x, p.y, m.x, m.y)) { bd = d; best = m; }
    }
    return best;
  }

  castMeteor(x, y, delay) {
    this.hazards.push({ owner: 'player', x, y, r: 95, t: delay, max: delay, coef: 4, area: true, color: '#ff8a3a', kind: 'meteor' });
  }
  playerBlast(x, y, r, coef, color, area, freeze = 0) {
    for (const m of this.monsters) {
      if (dist2(m.x, m.y, x, y) < (r + m.r) ** 2) {
        this.damageMonster(m, this.rollDamage(coef, m, area));
        if (freeze && !m.guardian) m.frozen = Math.max(m.frozen, freeze);
        if (freeze && m.guardian) m.slow = Math.max(m.slow, freeze);
      }
    }
    this.effects.push({ kind: 'ring', x, y, r, t: 0.35, max: 0.35, color });
  }
  rollDamage(coef, m, area) {
    const st = this.st, p = this.player;
    let d = rand(st.min, st.max) * coef * (1 + st.dmg / 100);
    if (area) d *= 1 + st.area / 100;
    if (m.elite === 'champion' || m.elite === 'rare' || m.guardian) {
      d *= 1 + st.elite / 100;
      if (st.powers.has('vacio')) d *= 1.6;
    }
    if (st.powers.has('escarcha') && m.frozen > 0) d *= 1.4;
    if (p.buffs.fury > 0) d *= 1.5;
    if (p.buffs.poder > 0) d *= 5;
    const crit = Math.random() < st.crit / 100;
    if (crit) d *= 1 + st.critDmg / 100;
    return { amount: d, crit };
  }

  damageMonster(m, { amount, crit }) {
    if (m.hp <= 0) return;
    if (m.shieldT > 0) { this.text(m.x, m.y - m.r, 'Inmune', '#f0f0a0', 12); return; }
    m.hp -= amount;
    m.flash = 0.08;
    m.aggro = true;
    this.text(m.x + rand(-8, 8), m.y - m.r - 6, fmt(amount), crit ? '#ffd23a' : '#ffffff', crit ? 17 : 13);
    if (m.hp <= 0) this.killMonster(m);
  }

  killMonster(m) {
    this.kills++;
    const xp = m.xp * scale.xp(this.L);
    this.xp += xp;
    this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.4, color: m.color });
    if (this.state === 'running') {
      this.progress += m.progress;
      if (this.progress >= PROGRESS_GOAL) { this.progress = PROGRESS_GOAL; this.spawnGuardian(); return; }
    }
    if (m.affixes.includes('explosivo')) {
      this.hazards.push({ owner: 'enemy', x: m.x, y: m.y, r: 75, t: 1.0, max: 1.0, dmg: m.dmg * 2.5, color: '#ffb020', kind: 'blast' });
    }
    // Botín
    if (m.guardian) {
      for (let i = 0; i < 6; i++) this.dropItem(m.x + rand(-60, 60), m.y + rand(-60, 60), 0.15);
      this.completeRift();
      return;
    }
    if (m.elite === 'rare') { this.dropItem(m.x, m.y, 0.05); this.dropItem(m.x + 20, m.y, 0.05); }
    else if (m.elite === 'champion') { if (Math.random() < 0.6) this.dropItem(m.x, m.y, 0.03); }
    else if (Math.random() < 0.035) this.dropItem(m.x, m.y, 0);
    if (Math.random() < (m.elite ? 0.4 : 0.08)) this.drops.push({ kind: 'globe', x: m.x + rand(-15, 15), y: m.y + rand(-15, 15), bob: Math.random() * 6 });
  }
  dropItem(x, y, bonus) {
    const it = rollItem(this.L, bonus);
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'item', item: it, x, y, bob: Math.random() * 6 });
  }
  completeRift() {
    this.state = 'complete';
    this.guardian = null;
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.shake = 15;
    this.onMessage(this.failed ? 'Guardián derrotado (fuera de tiempo)' : '¡Falla completada!', this.failed ? '#ffb070' : '#ffd23a');
    this.endTimer = 3.0;
  }
  finish(completed) {
    if (this.ended) return;
    this.ended = true;
    // Recoger todo el botín que quede en el suelo.
    for (const d of this.drops) if (d.kind === 'item') this.loot.push(d.item);
    this.drops = [];
    this.onEnd({
      completed, failed: this.failed, level: this.L, elapsed: this.elapsed, timeLeft: Math.max(0, this.time),
      kills: this.kills, deaths: this.player.deaths, xp: Math.round(this.xp), loot: this.loot,
    });
  }

  damagePlayer(amount, source) {
    const p = this.player;
    if (p.dead || p.invuln > 0 || p.buffs.escudo > 0 || this.state === 'complete') return;
    let d = amount * (1 - armorReduction(this.st.armor, this.L));
    if (this.st.powers.has('caparazon') && p.hp < p.maxHp * 0.5) d *= 0.65;
    p.hp -= d;
    p.flash = 0.12;
    if (source && source.affixes && source.affixes.includes('vampirico')) {
      source.hp = Math.min(source.maxHp, source.hp + d * 3);
    }
    if (d >= 1) this.text(p.x + rand(-6, 6), p.y - 26, `-${fmt(d)}`, '#ff4a4a', 13);
    if (p.hp <= 0) {
      p.hp = 0; p.dead = true; p.deaths++;
      p.respawn = Math.min(30, 5 * p.deaths);
      this.onMessage(`Has muerto. Reapareces en ${p.respawn}s`, '#ff4040');
      this.shake = 8;
    }
  }

  updateMonsters(dt) {
    const p = this.player;
    const active = [];
    for (const m of this.monsters) {
      const d2p = dist2(m.x, m.y, p.x, p.y);
      if (d2p > 1500 * 1500) continue;
      active.push(m);
      m.flash = Math.max(0, m.flash - dt);
      m.slow = Math.max(0, m.slow - dt);
      if (m.frozen > 0) { m.frozen -= dt; continue; }
      if (!m.aggro && d2p < (TILE * 10) ** 2 && this.lineOfSight(m.x, m.y, p.x, p.y)) {
        m.aggro = true;
        for (const o of this.monsters) if (!o.aggro && dist2(o.x, o.y, m.x, m.y) < (TILE * 4) ** 2) o.aggro = true;
      }
      if (!m.aggro) continue;
      this.updateAffixes(m, dt);
      const d = Math.sqrt(d2p);
      m.atkT -= dt;
      const spd = m.speed * (m.slow > 0 ? 0.5 : 1);
      if (m.guardian) { this.updateGuardian(m, dt, d); continue; }
      if (m.windup > 0) {
        m.windup -= dt;
        if (m.windup <= 0) this.monsterStrike(m);
        continue;
      }
      if (p.dead) continue;
      const los = d < 600 && this.lineOfSight(m.x, m.y, p.x, p.y);
      if (m.def.kind === 'ranged') {
        if (los && d < m.def.range) {
          if (d < 140) this.move(m, ((m.x - p.x) / d) * spd * 0.7 * dt, ((m.y - p.y) / d) * spd * 0.7 * dt);
          if (m.atkT <= 0) {
            m.atkT = m.atkCd;
            const a = Math.atan2(p.y - m.y, p.x - m.x);
            this.projectiles.push({ x: m.x, y: m.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 6, dmg: m.dmg, life: 2, owner: 'enemy', src: m, color: '#e8e0a0' });
          }
          continue;
        }
      } else if (d < m.def.range + m.r + p.r && m.atkT <= 0) {
        m.atkT = m.atkCd;
        m.windup = m.def.kind === 'slam' ? 0.7 : 0.3;
        if (m.def.kind === 'slam') m.slamX = p.x, m.slamY = p.y;
        continue;
      } else if (d < m.def.range + m.r + p.r) {
        continue;
      }
      // Moverse hacia el jugador
      let dir = null;
      if (los) dir = { x: (p.x - m.x) / d, y: (p.y - m.y) / d };
      else dir = this.flowDir(m);
      if (dir) this.move(m, dir.x * spd * dt, dir.y * spd * dt);
    }
    // Separación entre monstruos
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const rr = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0 && d2 < rr * rr) {
          const d = Math.sqrt(d2), push = (rr - d) / 2;
          const ux = dx / d, uy = dy / d;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
        }
      }
    }
    for (const m of active) this.collide(m);
  }

  monsterStrike(m) {
    const p = this.player;
    if (m.def.kind === 'slam') {
      const r = 80;
      this.effects.push({ kind: 'ring', x: m.slamX, y: m.slamY, r, t: 0.3, max: 0.3, color: '#b070ff' });
      if (dist2(p.x, p.y, m.slamX, m.slamY) < (r + p.r) ** 2) this.damagePlayer(m.dmg, m);
      this.shake = Math.max(this.shake, 4);
    } else {
      const d = Math.sqrt(dist2(p.x, p.y, m.x, m.y));
      if (d < m.def.range + m.r + p.r + 12) this.damagePlayer(m.dmg, m);
    }
  }

  updateAffixes(m, dt) {
    if (!m.affixes.length) return;
    const p = this.player;
    if (m.affixes.includes('escudado')) {
      if (m.shieldT > 0) m.shieldT -= dt;
      else if ((m.shieldCd -= dt) <= 0) { m.shieldT = 1.6; m.shieldCd = rand(5, 8); }
    }
    if (m.affixes.includes('fundido')) {
      m.trailT -= dt;
      if (m.trailT <= 0) {
        m.trailT = 0.6;
        this.hazards.push({ owner: 'enemy', x: m.x, y: m.y, r: 24, t: 0, life: 4, dps: m.dmg * 0.9, color: '#ff6a2a', kind: 'fire' });
      }
    }
    if (m.affixes.includes('gelido')) {
      m.affT -= dt;
      if (m.affT <= 0 && !p.dead) {
        m.affT = rand(4, 6);
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * Math.PI * 2, r = rand(0, 70);
          this.hazards.push({ owner: 'enemy', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r: 55, t: 1.3, max: 1.3, dmg: m.dmg * 1.6, color: '#8ad4ff', kind: 'frost' });
        }
      }
    }
  }

  updateGuardian(g, dt, d) {
    const p = this.player;
    if (g.windup > 0) {
      g.windup -= dt;
      if (g.windup <= 0) this.guardianStrike(g);
      return;
    }
    if (g.charging > 0) {
      g.charging -= dt;
      this.move(g, g.cvx * dt, g.cvy * dt);
      if (dist2(g.x, g.y, p.x, p.y) < (g.r + p.r) ** 2 && !g.chargeHit) { g.chargeHit = true; this.damagePlayer(g.dmg * 1.5, g); }
      return;
    }
    const spd = g.speed * (g.slow > 0 ? 0.6 : 1);
    if (g.atkT <= 0 && !p.dead) {
      g.atkT = g.atkCd * (g.hp < g.maxHp * 0.5 ? 0.75 : 1);
      const moves = ['slam', 'ring', 'charge', 'summon', 'slam'];
      g.move = moves[g.phase++ % moves.length];
      if (g.move === 'slam') { g.windup = 0.9; g.slamX = p.x; g.slamY = p.y; }
      else if (g.move === 'ring') { g.windup = 0.5; }
      else if (g.move === 'charge') { g.windup = 0.6; }
      else { g.windup = 0.4; }
      return;
    }
    const los = this.lineOfSight(g.x, g.y, p.x, p.y);
    if (d > g.r + p.r + 10) {
      const dir = los ? { x: (p.x - g.x) / d, y: (p.y - g.y) / d } : this.flowDir(g);
      if (dir) this.move(g, dir.x * spd * dt, dir.y * spd * dt);
    }
  }
  guardianStrike(g) {
    const p = this.player;
    if (g.move === 'slam') {
      const r = 120;
      this.effects.push({ kind: 'ring', x: g.slamX, y: g.slamY, r, t: 0.4, max: 0.4, color: '#ff4030' });
      if (dist2(p.x, p.y, g.slamX, g.slamY) < (r + p.r) ** 2) this.damagePlayer(g.dmg * 2.2, g);
      this.shake = 10;
    } else if (g.move === 'ring') {
      const n = 18, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2;
        this.projectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 9, dmg: g.dmg, life: 3, owner: 'enemy', src: g, color: '#ff6040' });
      }
    } else if (g.move === 'charge') {
      const a = Math.atan2(p.y - g.y, p.x - g.x);
      g.cvx = Math.cos(a) * 620; g.cvy = Math.sin(a) * 620; g.charging = 0.55; g.chargeHit = false;
    } else {
      for (let i = 0; i < 5; i++) {
        const m = this.spawnMonster('swarm', this.scatter(g, TILE * 2));
        m.aggro = true; m.progress = 0; m.xp = 0;
      }
    }
  }

  updateProjectiles(dt) {
    const p = this.player;
    for (const pr of this.projectiles) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (this.wallAt(pr.x, pr.y)) { pr.life = 0; continue; }
      if (pr.owner === 'player') {
        for (const m of this.monsters) {
          if (m.hp <= 0 || pr.hit.has(m)) continue;
          if (dist2(pr.x, pr.y, m.x, m.y) < (pr.r + m.r) ** 2) {
            pr.hit.add(m);
            this.damageMonster(m, this.rollDamage(pr.coef, m, false));
            if (!pr.pierce) { pr.life = 0; break; }
          }
        }
      } else if (!p.dead && dist2(pr.x, pr.y, p.x, p.y) < (pr.r + p.r) ** 2) {
        this.damagePlayer(pr.dmg, pr.src);
        pr.life = 0;
      }
    }
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  }

  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) {
      if (h.t > 0) {
        h.t -= dt;
        if (h.t <= 0) {
          if (h.owner === 'player') {
            for (const m of this.monsters) {
              if (dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.damageMonster(m, this.rollDamage(h.coef, m, h.area));
            }
            this.shake = Math.max(this.shake, 5);
          } else if (h.dmg && dist2(p.x, p.y, h.x, h.y) < (h.r + p.r) ** 2) {
            this.damagePlayer(h.dmg, null);
          }
          this.effects.push({ kind: 'ring', x: h.x, y: h.y, r: h.r, t: 0.3, max: 0.3, color: h.color });
          if (!h.life) h.dead = true;
        }
        continue;
      }
      if (h.life) {
        h.life -= dt;
        if (h.life <= 0) h.dead = true;
        else if (h.dps && dist2(p.x, p.y, h.x, h.y) < (h.r + p.r * 0.5) ** 2) this.damagePlayer(h.dps * dt, null);
      }
    }
    this.hazards = this.hazards.filter((h) => !h.dead);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  }

  updateDrops(dt) {
    const p = this.player;
    if (p.dead) return;
    for (const d of this.drops) {
      d.bob += dt * 4;
      const r = d.kind === 'globe' ? 55 : 45;
      if (dist2(p.x, p.y, d.x, d.y) < r * r) {
        d.taken = true;
        if (d.kind === 'globe') {
          const heal = p.maxHp * 0.25;
          p.hp = Math.min(p.maxHp, p.hp + heal);
          this.text(p.x, p.y - 30, `+${fmt(heal)}`, '#50ff70', 15);
        } else {
          this.loot.push(d.item);
          this.onLoot(d.item);
        }
      }
    }
    this.drops = this.drops.filter((d) => !d.taken);
  }

  text(x, y, text, color, size) {
    if (this.texts.length > 120) this.texts.shift();
    this.texts.push({ x, y, text, color, size, life: 0.8, vy: -45 });
  }

  reveal() {
    const p = this.player;
    const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE), R = 9;
    for (let y = ty - R; y <= ty + R; y++) for (let x = tx - R; x <= tx + R; x++) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) continue;
      if ((x - tx) ** 2 + (y - ty) ** 2 > R * R) continue;
      const i = y * MAP_W + x;
      if (!this.explored[i]) {
        this.explored[i] = 1;
        this.newlyExplored = this.newlyExplored || [];
        this.newlyExplored.push(i);
      }
    }
  }

  // ---------- Render ----------
  render(ctx, W, H, minimap, zoom = 1) {
    const p = this.player;
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    const camX = Math.round(p.x - W / 2 + sx), camY = Math.round(p.y - H / 2 + sy);
    this.cam = { x: camX, y: camY };
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-camX, -camY);

    // Baldosas
    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE)), ty1 = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE));
    const g = this.map.grid, sh = this.map.shade;
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const i = ty * MAP_W + tx;
        const s = sh[i];
        if (g[i]) {
          const floorBelow = ty + 1 < MAP_H && !g[i + MAP_W];
          ctx.fillStyle = `rgb(${16 + (s & 7)},${13 + (s & 7)},${20 + (s & 7)})`;
          ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
          if (floorBelow) {
            ctx.fillStyle = '#2c2433';
            ctx.fillRect(tx * TILE, ty * TILE + TILE - 10, TILE, 10);
            ctx.fillStyle = '#3d3247';
            ctx.fillRect(tx * TILE, ty * TILE + TILE - 10, TILE, 2);
          }
        } else {
          const v = 50 + (s % 5);
          ctx.fillStyle = `rgb(${v},${v - 8},${v + 2})`;
          ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
          if (s > 235) { ctx.fillStyle = 'rgba(120,60,160,0.12)'; ctx.fillRect(tx * TILE + 8, ty * TILE + 10, 14, 10); }
        }
      }
    }

    // Peligros en el suelo
    for (const h of this.hazards) {
      ctx.save();
      if (h.t > 0) {
        const k = 1 - h.t / h.max;
        ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 0.25; ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * k, 0, Math.PI * 2); ctx.fill();
        if (h.kind === 'meteor') {
          ctx.globalAlpha = 1; ctx.fillStyle = '#ffd080';
          ctx.beginPath(); ctx.arc(h.x - 80 * (1 - k), h.y - 240 * (1 - k), 12, 0, Math.PI * 2); ctx.fill();
        }
      } else if (h.life) {
        ctx.globalAlpha = Math.min(0.55, h.life * 0.4); ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // Pilones
    const now = performance.now() / 1000;
    for (const py of this.pylons) {
      const P = PYLONS[py.type];
      ctx.save();
      ctx.globalAlpha = py.used ? 0.25 : 1;
      ctx.fillStyle = '#2a2530';
      ctx.fillRect(py.x - 12, py.y - 10, 24, 22);
      ctx.fillStyle = P.color;
      ctx.shadowColor = P.color; ctx.shadowBlur = py.used ? 0 : 20;
      ctx.beginPath();
      ctx.moveTo(py.x, py.y - 34 - Math.sin(now * 3) * 3); ctx.lineTo(py.x + 9, py.y - 16); ctx.lineTo(py.x, py.y - 4); ctx.lineTo(py.x - 9, py.y - 16);
      ctx.fill();
      ctx.restore();
    }

    // Botín en el suelo
    for (const d of this.drops) {
      if (d.kind === 'globe') {
        ctx.fillStyle = '#e02040'; ctx.shadowColor = '#ff2050'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(d.x, d.y - Math.sin(d.bob) * 2, 7, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        const R = RARITY[d.item.rarity];
        if (d.item.rarity === 'legendario' || d.item.rarity === 'ancestral') {
          const grd = ctx.createLinearGradient(d.x, d.y - 160, d.x, d.y);
          grd.addColorStop(0, 'rgba(255,140,26,0)'); grd.addColorStop(1, 'rgba(255,140,26,0.55)');
          ctx.fillStyle = grd; ctx.fillRect(d.x - 7, d.y - 160, 14, 160);
        }
        ctx.fillStyle = R.color;
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.PI / 4);
        ctx.fillRect(-6, -6, 12, 12); ctx.restore();
        ctx.font = '11px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = R.color;
        ctx.fillText(d.item.name, d.x, d.y - 12);
      }
    }

    // Monstruos
    for (const m of this.monsters) {
      if (m.x < camX - 80 || m.x > camX + W + 80 || m.y < camY - 80 || m.y > camY + H + 80) continue;
      ctx.save();
      if (m.elite === 'champion' || m.elite === 'rare' || m.guardian) {
        const c = m.guardian ? '#ff3020' : m.elite === 'rare' ? '#f2e04a' : '#6a8cff';
        ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * 0.6, m.r * 1.2, m.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (m.windup > 0 && (m.def.kind === 'slam' || m.guardian)) {
        ctx.fillStyle = 'rgba(255,60,40,0.18)';
        ctx.strokeStyle = 'rgba(255,80,50,0.7)';
        let r = 80, x = m.slamX, y = m.slamY;
        if (m.guardian) {
          if (m.move === 'slam') r = 120;
          else if (m.move === 'ring') { r = 60; x = m.x; y = m.y; }
          else { r = 0; }
        }
        if (r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      }
      ctx.fillStyle = m.flash > 0 ? '#ffffff' : m.frozen > 0 ? '#a8e4ff' : m.color;
      if (m.guardian) { ctx.shadowColor = '#ff2010'; ctx.shadowBlur = 25; }
      ctx.beginPath();
      if (m.def.kind === 'ranged' && !m.guardian) {
        ctx.moveTo(m.x, m.y - m.r); ctx.lineTo(m.x + m.r, m.y + m.r * 0.8); ctx.lineTo(m.x - m.r, m.y + m.r * 0.8); ctx.closePath();
      } else if (m.type === 'swarm') {
        ctx.ellipse(m.x, m.y, m.r * 1.2, m.r * 0.8, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      // Ojos
      const a = Math.atan2(p.y - m.y, p.x - m.x);
      ctx.fillStyle = m.guardian ? '#ffee80' : '#1a0a0a';
      ctx.beginPath();
      ctx.arc(m.x + Math.cos(a - 0.4) * m.r * 0.55, m.y + Math.sin(a - 0.4) * m.r * 0.55, Math.max(2, m.r * 0.12), 0, Math.PI * 2);
      ctx.arc(m.x + Math.cos(a + 0.4) * m.r * 0.55, m.y + Math.sin(a + 0.4) * m.r * 0.55, Math.max(2, m.r * 0.12), 0, Math.PI * 2);
      ctx.fill();
      if (m.shieldT > 0) {
        ctx.strokeStyle = '#f0f0a0'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r + 6, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      if (m.hp < m.maxHp && !m.guardian) {
        const w = m.r * 2.2;
        ctx.fillStyle = '#000'; ctx.fillRect(m.x - w / 2, m.y - m.r - 10, w, 4);
        ctx.fillStyle = m.elite ? '#f2c84a' : '#d03030'; ctx.fillRect(m.x - w / 2, m.y - m.r - 10, w * (m.hp / m.maxHp), 4);
      }
      if (m.elite === 'rare' || m.elite === 'champion') {
        ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = m.elite === 'rare' ? '#f2e04a' : '#8aa8ff';
        const label = m.elite === 'rare' ? m.name : 'Campeón';
        ctx.fillText(label, m.x, m.y - m.r - 26);
        ctx.font = '10px system-ui'; ctx.fillStyle = '#ccc';
        ctx.fillText(m.affixes.map((k) => ELITE_AFFIXES[k].name).join(' · '), m.x, m.y - m.r - 14);
      }
      ctx.restore();
    }

    // Jugador
    if (!p.dead) {
      ctx.save();
      if (p.buffs.escudo > 0) {
        ctx.strokeStyle = '#f0e060'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 8, 0, Math.PI * 2); ctx.stroke();
      }
      if (p.buffs.poder > 0 || p.buffs.fury > 0) { ctx.shadowColor = '#ff3030'; ctx.shadowBlur = 25; }
      else { ctx.shadowColor = '#7fb0ff'; ctx.shadowBlur = 18; }
      ctx.globalAlpha = p.invuln > 0 ? 0.6 + Math.sin(now * 30) * 0.3 : 1;
      ctx.fillStyle = p.flash > 0 ? '#ff8080' : '#d9e6ff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#4a6cff';
      ctx.beginPath(); ctx.arc(p.x + Math.cos(p.facing) * 10, p.y + Math.sin(p.facing) * 10, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(200,40,40,0.5)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }

    // Proyectiles
    for (const pr of this.projectiles) {
      ctx.fillStyle = pr.color;
      ctx.shadowColor = pr.color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Efectos
    for (const e of this.effects) {
      ctx.save();
      if (e.kind === 'ring') {
        const k = 1 - e.t / e.max;
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.6 + 0.4 * k), 0, Math.PI * 2); ctx.stroke();
      } else if (e.kind === 'poof') {
        ctx.globalAlpha = e.t / 0.4; ctx.fillStyle = e.color;
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26, r = (1 - e.t / 0.4) * 22;
          ctx.fillRect(e.x + Math.cos(a) * r - 2, e.y + Math.sin(a) * r - 2, 4, 4);
        }
      } else if (e.kind === 'zap' || e.kind === 'trail') {
        ctx.globalAlpha = Math.min(1, e.t * 5); ctx.strokeStyle = e.color; ctx.lineWidth = e.kind === 'zap' ? 2 : 6;
        ctx.beginPath(); ctx.moveTo(e.x, e.y);
        if (e.kind === 'zap') {
          for (let i = 1; i < 5; i++) ctx.lineTo(e.x + (e.x2 - e.x) * i / 5 + rand(-8, 8), e.y + (e.y2 - e.y) * i / 5 + rand(-8, 8));
        }
        ctx.lineTo(e.x2, e.y2); ctx.stroke();
      }
      ctx.restore();
    }

    // Textos flotantes
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2.5);
      ctx.font = `bold ${t.size}px system-ui`;
      ctx.fillStyle = '#000'; ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Viñeta
    if (!this.vignette || this.vignette.width !== W || this.vignette.height !== H) {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const vctx = c.getContext('2d');
      const grd = vctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.7);
      grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.85)');
      vctx.fillStyle = grd; vctx.fillRect(0, 0, W, H);
      this.vignette = c;
    }
    ctx.drawImage(this.vignette, 0, 0);
    if (p.dead) { ctx.fillStyle = 'rgba(80,0,0,0.35)'; ctx.fillRect(0, 0, W, H); }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.renderMinimap(minimap);
  }

  renderMinimap(mm) {
    const ctx = mm.getContext('2d');
    const s = mm.width / MAP_W;
    if (!this.minimapBase) {
      this.minimapBase = document.createElement('canvas');
      this.minimapBase.width = mm.width; this.minimapBase.height = mm.height;
    }
    if (this.newlyExplored) {
      const b = this.minimapBase.getContext('2d');
      for (const i of this.newlyExplored) {
        b.fillStyle = this.map.grid[i] ? 'rgba(40,30,50,0.9)' : 'rgba(140,120,170,0.55)';
        b.fillRect((i % MAP_W) * s, Math.floor(i / MAP_W) * s, Math.ceil(s), Math.ceil(s));
      }
      this.newlyExplored = null;
    }
    ctx.clearRect(0, 0, mm.width, mm.height);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, mm.width, mm.height);
    ctx.drawImage(this.minimapBase, 0, 0);
    const k = s / TILE;
    for (const py of this.pylons) {
      if (!this.explored[Math.floor(py.y / TILE) * MAP_W + Math.floor(py.x / TILE)] || py.used) continue;
      ctx.fillStyle = PYLONS[py.type].color; ctx.fillRect(py.x * k - 2, py.y * k - 2, 5, 5);
    }
    for (const m of this.monsters) {
      if (!m.elite && !m.guardian) continue;
      if (m.elite === 'minion') continue;
      if (!this.explored[Math.floor(m.y / TILE) * MAP_W + Math.floor(m.x / TILE)] && !m.guardian) continue;
      ctx.fillStyle = m.guardian ? '#ff3020' : m.elite === 'rare' ? '#f2e04a' : '#6a8cff';
      ctx.beginPath(); ctx.arc(m.x * k, m.y * k, m.guardian ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(this.player.x * k, this.player.y * k, 3, 0, Math.PI * 2); ctx.fill();
  }
}

export function fmt(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}
