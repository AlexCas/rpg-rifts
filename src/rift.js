// Simulación y renderizado de una grieta.
import {
  TILE, MAP_W, MAP_H, RIFT_TIME, PROGRESS_GOAL, PROGRESS_PLACED, MOB_DENSITY,
  scale, MONSTERS, BESTIARIES, ELITE_AFFIXES, ELITE_HP, PACK_ELITE_HP, PYLONS, CLASSES, FERVOR_MAX, FERVOR_PER_CHARGE, RIFT_DMG, LEECH, MAX_LEVEL, ANCIENT_UNLOCK, lootLevel,
} from './config.js';
import { generateMap } from './map.js';
import { rollItem, makeUnique, HERALD_UNIQUE, armorReduction, RARITY, isPrized, goldScale, ORBS, rollOrbDrop, rollOrbWeighted } from './loot.js';
import { SPR, drawFx, sprName, CLASS_SCALE, MOB_SCALE, itemTileOf, orbTile, gemTile, ctx2d, makeCanvas } from './sprites.js';
import { GEMS, gemValue, gemName, gradeMult, rollGem, GEM_DROP } from './gemas.js';
import { necromancer } from './necromancer.js';
import { druida } from './druida.js';
import { centinela } from './centinela.js';
import { setFx, SC, SETS } from './sets.js';
import { ultimates, UL } from './ultimates.js';
import { PETS, PET_NUM } from './mascotas.js';
import { PORTAL, drawGate } from './portal.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Golpes de jefe con el cuerpo: usan la animación de ataque; los demás, la de conjurar.
const STRIKES = new Set(['slam', 'charge', 'fosa', 'barrido', 'escarcha']);

export class Rift {
  constructor({ level, charLevel = MAX_LEVEL, stats, cls = 'arcanista', bestiary, biome = null, input, onEnd, onWin, onLoot, onMessage }) {
    this.L = level;
    this.charLevel = charLevel; // nivel del personaje: decide el del botín
    // Bestiario de esta grieta: solo cambia el aspecto y la forma de atacar, no la dificultad.
    this.bestiaryId = BESTIARIES[bestiary] ? bestiary : pick(Object.keys(BESTIARIES));
    this.bestiary = biome || BESTIARIES[this.bestiaryId]; // biome: bioma del Atlas, con la misma forma
    this.cls = cls;
    this.C = CLASSES[cls];
    this.st = stats;
    this.input = input;
    this.onEnd = onEnd;
    this.onWin = onWin;
    this.onLoot = onLoot;
    this.onMessage = onMessage;

    this.map = this.makeMap();
    this.time = RIFT_TIME;
    this.elapsed = 0;
    this.progress = 0;
    this.state = 'running'; // running | guardian | complete
    this.failed = false;
    this.kills = 0;
    this.xp = 0;
    this.gold = 0;
    this.loot = [];
    this.orbs = []; // Susurros recogidos (calidades)
    this.maps = []; // mapas del Atlas recogidos (dificultades)
    this.gemLoot = []; // gemas engarzables recogidas: { id, q, g }
    this.eggs = []; // huevos de mascota recogidos: { sp, rar }
    this.pet = null; // mascota que acompaña (Companion)
    this.petT = 3; // hasta la próxima vez que actúa su habilidad
    this.tablets = []; // tablas de modificador recogidas
    this.mapChance = 0; // probabilidad de que el Heraldo suelte un mapa T1
    this.monsters = [];
    this.projectiles = [];
    this.hazards = [];
    this.texts = [];
    this.drops = [];
    this.pylons = [];
    this.effects = [];
    this.minions = []; // esqueletos del Necromancer
    this.wisps = []; // espíritus del bosque del Druida
    this.shake = 0;
    this.guardian = null;
    this.endTimer = -1;
    this.won = false; // mapa o antiguo terminado: el jugador sigue dentro hasta que abra el portal
    this.gate = null; // portal al campamento abriéndose: { x, y, t }
    this.gateOpen = false; // ya se abrió: main.js saca al jugador

    this.flow = new Int16Array(MAP_W * MAP_H);
    this.flowT = 0;
    this.explored = new Uint8Array(MAP_W * MAP_H);
    this.minimapBase = null;

    // Jugador
    const start = this.startPos();
    this.player = {
      x: start.x, y: start.y, r: 14, hp: stats.maxHp, maxHp: stats.maxHp,
      cd: Object.fromEntries(CLASSES[cls].skills.map((k) => [k.id, 0])),
      castT: 0, swingT: 0, charge: null, animT: 0,
      buffs: { ira: 0, viento: 0, egida: 0, tormenta: 0, fury: 0 },
      invuln: 0, dead: false, respawn: 0, deaths: 0, flash: 0, conduitT: 0,
      facing: 0, atkAnim: 0, shield: 0, shieldT: 0, spins: null, dashWindow: 0, dashCdLeft: 0,
      fervor: 0, fervorT: 0, combo: 0, comboT: 0, fistN: 0, leap: null, enlightened: false,
    };
    this.camX = start.x; this.camY = start.y;
    this.populate(start);
    this.computeFlow();
  }

  // Cambio de equipo, talentos o Ascensión a mitad de la partida. Conserva el porcentaje de vida: cambiar no cura.
  setStats(stats) {
    const p = this.player;
    p.hp *= stats.maxHp / p.maxHp;
    p.maxHp = stats.maxHp;
    this.st = stats;
  }

  // Puntos de extensión (el Asalto a los antiguos los sustituye).
  // Multiplicador de daño de las criaturas y el Heraldo de esta grieta.
  enemyDmgMult() { return RIFT_DMG; }
  // Dificultad del contenido, en una misma escala para grietas, mapas y antiguos.
  difficulty() { return this.L; }
  // Nivel del equipo que cae aquí.
  itemLevel() { return lootLevel(this.charLevel, this.difficulty()); }
  // Robo de vida: cuánto rinde y tope por segundo (fracción de la vida máxima).
  leechRule() { return LEECH.rift; }
  makeMap() { return generateMap(); }
  startPos() { return this.randomFloor(); }
  // Reloj de la grieta: cuenta atrás y, al terminar, salida tras unos segundos.
  updateClock(dt) {
    if (this.state !== 'complete') {
      this.time -= dt;
      this.elapsed += dt;
      if (this.time <= 0 && !this.failed) this.closeRift();
    } else if (this.endTimer > 0) {
      this.endTimer -= dt;
      if (this.endTimer <= 0) this.finish(true);
    }
  }
  // Si el jugador puede dañar a la criatura (el apuntado automático ignora las que no).
  targetable(m) { return !m.invuln; }
  // Freno al movimiento del jugador (frío, raíces); 1 = sin freno.
  playerSlow() { return 1; }
  renderPool() {}
  renderUnder() {}
  renderOver() {}
  renderTop() {}

  // Rango de un talento del personaje.
  tal(id) { return (this.st.talents && this.st.talents[id]) || 0; }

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
    for (let rep = 0; rep < MOB_DENSITY; rep++) {
      for (const t of comp) {
        const m = this.packMonster(t, this.scatter(c, TILE * 3));
        prog += m.progress;
      }
    }
    return prog;
  }
  // Papeles que pueden ser élite.
  eliteBases() { return ['grunt', 'archer', 'brute']; }
  affixCount() { return this.L >= 20 ? 3 : this.L >= 8 ? 2 : 1; }
  rollAffixes() { return Object.keys(ELITE_AFFIXES).sort(() => Math.random() - 0.5).slice(0, this.affixCount()); }
  spawnElitePack(c, kind) {
    const aff = this.rollAffixes();
    const base = pick(this.eliteBases());
    let prog = 0;
    if (kind === 'champion') {
      for (let i = 0; i < 4 * MOB_DENSITY; i++) {
        const m = this.packMonster(base, this.scatter(c, TILE * 2), { elite: 'champion', affixes: aff, eliteHp: PACK_ELITE_HP.champion });
        prog += m.progress;
      }
    } else {
      const m = this.packMonster(base, c, { elite: 'rare', affixes: aff, eliteHp: PACK_ELITE_HP.rare });
      prog += m.progress;
      for (let i = 0; i < 5 * MOB_DENSITY; i++) {
        const mm = this.packMonster(base === 'brute' ? 'grunt' : base, this.scatter(c, TILE * 2), { elite: 'minion' });
        prog += mm.progress;
      }
    }
    return prog;
  }
  // Criatura de un grupo del mapa: con MOB_DENSITY hay más, y cada una da menos progreso y XP
  // para que la grieta dure y rinda lo mismo.
  packMonster(type, pos, opts) {
    const m = this.spawnMonster(type, pos, opts);
    m.progress /= MOB_DENSITY;
    m.xp /= MOB_DENSITY;
    return m;
  }
  spawnMonster(type, pos, opts = {}) {
    const look = this.bestiary.mobs[type];
    const d = look.def || MONSTERS[type]; // las criaturas del Atlas traen sus propias estadísticas
    const L = this.L;
    let hp = d.hp * scale.hp(L), dmg = d.dmg * scale.dmg(L) * this.enemyDmgMult(), speed = d.speed, r = d.radius;
    let progress = d.progress, xp = d.xp, atkCd = d.atkCd;
    const affixes = opts.affixes || [];
    if (opts.elite) hp *= opts.eliteHp ?? ELITE_HP[opts.elite];
    if (opts.elite === 'champion') { dmg *= 1.3; progress *= 3; xp *= 4; r *= 1.15; }
    if (opts.elite === 'rare') { dmg *= 1.5; progress = 10; xp *= 8; r *= 1.3; }
    if (opts.elite === 'minion') { progress *= 1.2; xp *= 1.5; }
    if (affixes.includes('rapido')) { speed *= 1.5; atkCd *= 0.7; }
    if (affixes.includes('fortificado')) hp *= 1.5;
    const m = {
      type, def: d, x: pos.x, y: pos.y, r, hp, maxHp: hp, dmg, speed, progress, xp, atkCd,
      elite: opts.elite || null, affixes, aggro: false, atkT: rand(0, atkCd), windup: 0,
      slow: 0, frozen: 0, flash: 0, shieldT: 0, shieldCd: rand(3, 6), affT: rand(1, 4), trailT: 0,
      name: opts.name || look.name, color: d.color, guardian: !!opts.guardian, phase: 0, seed: Math.random() * 10,
      spr: look.spr, estilo: look.estilo, shot: look.shot, dashT: 0,
    };
    if (opts.elite === 'rare') m.name = `${pick(['Gorth', 'Vex', 'Moloch', 'Ulgar', 'Sarnak'])} el ${pick(['Profano', 'Hambriento', 'Eterno', 'Cruel'])}`;
    this.monsters.push(m);
    return m;
  }
  spawnGuardian() {
    this.state = 'guardian';
    // Los monstruos restantes huyen de la grieta.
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
    const J = this.bestiary.jefe;
    const g = this.spawnMonster('brute', pos, { guardian: true, name: `${pick(J.names)}, ${J.title}` });
    g.spr = J.spr; g.moves = J.moves; g.shot = J.color;
    g.hp = g.maxHp = 40 * 38 * scale.hp(L);
    g.dmg = 20 * scale.dmg(L) * this.enemyDmgMult();
    g.r = 40; g.speed = 70; g.color = '#d9302a'; g.progress = 0; g.xp = 200; g.atkCd = 2.2;
    g.aggro = true;
    this.guardian = g;
    this.shake = 12;
    this.onMessage(`¡${g.name} ha despertado!`, '#ff5040');
  }

  // ---------- Bucle ----------
  update(dt) {
    this.updateClock(dt);
    this.flowT -= dt;
    if (this.flowT <= 0) { this.computeFlow(); this.flowT = 0.35; }
    this.updatePlayer(dt);
    this.updateGemFx(dt);
    this.updateSets(dt);
    this.updateMinions(dt);
    this.updateDruid(dt);
    this.updateUltimate(dt);
    this.updateMonsters(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateDrops(dt);
    if (this.pet) this.updatePet(dt);
    this.updateGate(dt);
    for (const t of this.texts) { t.life -= dt; t.y += t.vy * dt; t.x += t.vx * dt; t.vy += 90 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const e of this.effects) e.t -= dt;
    this.effects = this.effects.filter((e) => e.t > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
    // Cámara que sigue al jugador con suavidad y se adelanta un poco hacia donde mira.
    const p = this.player, look = this.input.auto ? 30 : 50;
    let tx = p.x + Math.cos(p.facing) * look, ty = p.y + Math.sin(p.facing) * look * 0.6;
    // En la arena del Asalto la cámara se inclina hacia el centro para ver al jefe y sus mecánicas.
    if (this.arena) { tx += (this.arena.x - tx) * 0.35; ty += (this.arena.y - ty) * 0.35; }
    const k = 1 - Math.exp(-dt * 7);
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
    this.reveal();
  }

  // ---------- Portal al campamento ----------
  canPortal() { return !this.horde && !this.ended && !this.player.dead && (this.state !== 'complete' || this.won); }
  // Empieza a abrirlo; si ya se estaba abriendo, lo cancela.
  togglePortal() {
    if (this.gate) { this.gate = null; return; }
    if (this.canPortal()) this.gate = { x: this.player.x, y: this.player.y + 6, t: 0 };
  }
  breakPortal() {
    if (!this.gate) return;
    this.gate = null;
    this.onMessage('Portal interrumpido', '#8ffff0');
  }
  updateGate(dt) {
    const g = this.gate;
    if (!g) return;
    if (!this.canPortal()) { this.gate = null; return; }
    g.t += dt;
    if (g.t >= PORTAL.cast) { this.gate = null; this.gateOpen = true; }
  }
  // De vuelta desde el campamento.
  comeBack() {
    const p = this.player;
    this.gateOpen = false;
    if (p.form) p.form = this.spec(); // el Druida pudo elegir otro animal
    p.invuln = Math.max(p.invuln, PORTAL.grace);
    this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 80, t: 0.5, max: 0.5, color: '#46d8c8' });
  }

  // Enfriamiento real de la ranura i, con reducción y Frenesí/Juramento eterno.
  skillCd(i) {
    const p = this.player, st = this.st, sk = this.C.skills[i];
    if (i === 0) return 0;
    if (i >= 5) return sk.cd; // el Tónico y la ultimate no se acortan
    const cdr = 1 - st.cdr / 100;
    const talCd = { nova: 0.7 * this.tal('e4'), dash: 0.3 * this.tal('v2'), cosecha: 0.8 * this.tal('b4'), laser: 0.3 * this.tal('l2'), shadowstep: 0.4 * this.tal('n4'), grasp: 0.4 * this.tal('h4'), raise: 0.4 * this.tal('c2'), grove: 0.6 * this.tal('q2') }[sk.id] || 0;
    const eternal = i !== 4 && p.buffs.fury > 0 && st.powers.has('furiaEterna') ? 0.5 : 1;
    // Enfriamiento del dash (ranura 2): atributo propio, se suma a la reducción general.
    const dash = i === 2 ? 1 - (st.dashCd || 0) / 100 : 1;
    return Math.max(0.3, sk.cd - talCd) * cdr * eternal * dash;
  }

  updatePlayer(dt) {
    const p = this.player, st = this.st, inp = this.input;
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
    for (const k in p.buffs) p.buffs[k] = Math.max(0, p.buffs[k] - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.castT = Math.max(0, p.castT - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.atkAnim = Math.max(0, p.atkAnim - dt);
    if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) p.shield = 0; }
    // Doble paso (v3): si no se usa el segundo paso a tiempo, vuelve el enfriamiento que quedaba.
    if (p.dashWindow > 0) {
      p.dashWindow -= dt; p.dashCdLeft -= dt;
      if (p.dashWindow <= 0) p.cd.dash = Math.max(p.cd.dash, p.dashCdLeft);
    }
    if (p.dead) {
      p.respawn -= dt;
      if (p.respawn <= 0) {
        p.dead = false; p.hp = p.maxHp; p.invuln = 2.5;
        this.onMessage('Has revivido', '#9fd0ff');
      }
      return;
    }
    if (this.state === 'complete' && !this.won) return;
    // Sin regeneración pasiva: la vida solo se recupera con el Tónico, los orbes de vida y el robo de vida.

    // Fervor (Monje): tras 4 s sin golpear se pierde una carga por segundo.
    if (p.fervor > 0 && !(p.avatarT > 0)) {
      p.fervorT += dt;
      if (p.fervorT > 4) { p.fervor = Math.max(0, p.fervor - dt); }
    }
    p.comboT += dt;
    this.using(1, () => this.updateSpins(dt)); // Torbellino en curso
    // Salto de Campana Sagrada: vuela en arco hasta el punto y cae con el golpe.
    if (p.leap) {
      const L = p.leap;
      L.t += dt;
      const k = Math.min(1, L.t / L.max);
      p.x = L.sx + (L.tx - L.sx) * k; p.y = L.sy + (L.ty - L.sy) * k;
      p.invuln = Math.max(p.invuln, 0.05);
      if (k >= 1) { p.leap = null; this.collide(p); this.using(3, () => this.landBell(p.x, p.y, L.fervor)); }
      return;
    }
    // Embestida en curso: el movimiento lo controla la habilidad.
    if (p.charge) {
      const c = p.charge;
      c.t -= dt;
      const ox = p.x, oy = p.y;
      this.move(p, c.vx * dt, c.vy * dt);
      for (const m of this.monsters) {
        if (c.hit.has(m) || dist2(m.x, m.y, p.x, p.y) > (m.r + p.r + 26) ** 2) continue;
        c.hit.add(m);
        // La embestida del combo del bisonte es ataque básico; las demás, movilidad.
        this.using(c.combo ? 0 : 2, () => { this.damageMonster(m, this.rollDamage(c.coef ?? 2.4, m, true, 'melee'), { kb: c.kb ?? 260, from: p }); if (c.combo) this.gemHit(m); });
        if (m.hp <= 0 && this.tal('r3')) p.cd.charge = 0;
        if (c.combo) { this.daze(m, c.stun); if (c.hit.size === 1) this.ramHit(); }
        else if (!m.guardian && c.stun !== 0) m.frozen = Math.max(m.frozen, c.stun ?? 0.6);
        if (c.blood) this.chargeBlood(c, m);
        if (c.wind) { this.fx('spark', m.x, m.y - 8, 14, 0.25); this.gainFervor(1); }
      }
      if (c.wind) { if (Math.random() < 0.7) this.effects.push({ kind: 'wind', x: ox, y: oy, a: Math.atan2(c.vy, c.vx), t: 0.3, max: 0.3 }); }
      else if (Math.random() < (p.form ? 0.35 : 0.8)) this.effects.push({ kind: 'after', x: ox, y: oy, t: 0.25, max: 0.25, flip: Math.cos(p.facing) < 0 });
      if (c.t <= 0 || (Math.abs(p.x - ox) + Math.abs(p.y - oy) < 1)) {
        p.charge = null;
        if (st.powers.has('pasoSombrio') && !c.combo) this.playerBlast(p.x, p.y, 120, 2.5, '#ff9a5a', true);
      }
      return;
    }

    let mx = 0, my = 0;
    if (inp.keys.has('w') || inp.keys.has('arrowup')) my -= 1;
    if (inp.keys.has('s') || inp.keys.has('arrowdown')) my += 1;
    if (inp.keys.has('a') || inp.keys.has('arrowleft')) mx -= 1;
    if (inp.keys.has('d') || inp.keys.has('arrowright')) mx += 1;
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    // Joystick analógico (táctil): su magnitud va de 0 a 1.
    if (inp.stick && (inp.stick.x || inp.stick.y)) { mx = inp.stick.x; my = inp.stick.y; }
    // Miedo (Asalto): el jugador huye sin control, alejándose de quien lo asustó.
    if (p.fear > 0) {
      p.fear -= dt;
      const fa = Math.atan2(p.y - p.fearY, p.x - p.fearX);
      mx = Math.cos(fa); my = Math.sin(fa);
    }
    // Inmovilizado (agarre de Draventh): no puede moverse ni usar habilidades que lo desplacen.
    if (p.rooted > 0) { p.rooted -= dt; mx = my = 0; }
    if (this.gate) mx = my = 0; // quieto mientras abre el portal
    p.moving = !!(mx || my);
    if (p.moving) {
      const slow = this.cls === 'centinela' && p.swingT > 0 ? 0.75 : 1;
      const speed = 230 * (1 + st.ms / 100) * (p.buffs.viento > 0 ? 1.8 : 1) * slow * this.formSpeed() * this.playerSlow();
      this.move(p, mx * speed * dt, my * speed * dt);
      p.moveDir = Math.atan2(my, mx);
      p.animT += dt * Math.hypot(mx, my);
    }
    // Modo automático (celular): apunta solo al enemigo visible más cercano.
    let target = null;
    if (inp.auto) {
      target = this.nearestTarget(this.C.autoRange);
      if (target) p.facing = Math.atan2(target.y - p.y, target.x - p.x);
      else if (p.moving) p.facing = p.moveDir;
    } else {
      p.facing = Math.atan2(inp.world.y - p.y, inp.world.x - p.x);
    }
    const aim = inp.auto
      ? (target ? { x: target.x, y: target.y } : { x: p.x + Math.cos(p.facing) * 220, y: p.y + Math.sin(p.facing) * 220 })
      : inp.world;

    // Qué ranuras se activan este fotograma.
    let basic = inp.mouse.left || inp.pressed.has('click0');
    if (inp.auto && target) {
      const reach = this.cls === 'monje' ? this.fistRange() : this.cls === 'necromancer' ? this.reapRange() : p.form ? this.formRange() : this.slashRange();
      basic = !this.meleeNow() || dist2(target.x, target.y, p.x, p.y) < (reach + target.r + 10) ** 2;
    }
    const want = [
      basic,
      inp.mouse.right || inp.pressed.has('click1') || inp.pressed.has('s1'),
      inp.pressed.has(' ') || inp.pressed.has('s2'),
      inp.pressed.has('q') || inp.pressed.has('s3'),
      inp.pressed.has('e') || inp.pressed.has('s4'),
      inp.pressed.has('r') || inp.pressed.has('s5'),
      inp.pressed.has('f') || inp.pressed.has('s6'),
    ];
    const ctx = { aim, mx, my, target, charge: 0 };
    // Cañón de carga (l6): mantener el clic derecho carga el láser; se dispara al soltar.
    if (this.cls === 'gunner' && this.tal('l6')) {
      if (inp.mouse.right && p.cd.laser <= 0 && !p.laserCast) { p.laserCharge = Math.min(1.2, (p.laserCharge || 0) + dt); want[1] = false; }
      else if (p.laserCharge > 0) { if (!inp.mouse.right) { want[1] = true; ctx.charge = p.laserCharge; } p.laserCharge = 0; }
    }
    // Abriendo el portal no se ataca, y la movilidad lo cancela. Sin enemigos, la ultimate no se gasta.
    if (this.gate) { if (want[2]) this.gate = null; else want.fill(false); }
    if (this.won) want[6] = false;
    const aspdMult = (p.buffs.viento > 0 ? 1.4 : 1) * (this.cls === 'gunner' && p.buffs.fury > 0 ? 1.6 + 0.1 * this.tal('g5') : 1) * (p.windT > 0 ? SC.wind.aspd : 1) * this.formAps();
    this.C.skills.forEach((sk, i) => {
      if (!want[i] || p.cd[sk.id] > 0 || p.leap || p.charge) return;
      if (p.rooted > 0 && (i === 2 || sk.id === 'bell')) return;
      // Estallido de Huesos sin esqueletos: no se gasta.
      if (sk.id === 'detonate' && !this.minions.length) { this.text(p.x, p.y - 34, 'Sin esqueletos', '#a0ffd0', 13); return; }
      p.cd[sk.id] = i === 0 ? 1 / (st.attacksPerSec * aspdMult) : this.skillCd(i);
      const from = { x: p.x, y: p.y };
      this.using(i, () => { this.useSkill(sk.id, ctx); this.gemCast(i, sk.id, aim, from); });
      this.setCast(i, from);
    });
    // Láser en preparación: se dispara al terminar el tiempo de lanzamiento.
    if (p.laserCast) {
      p.laserCast.t -= dt;
      if (p.laserCast.t <= 0) { const c = p.laserCast.charge; p.laserCast = null; this.using(1, () => this.fireLaser(c)); }
    }

    // Altares
    for (const py of this.pylons) {
      if (py.used || dist2(p.x, p.y, py.x, py.y) > 40 * 40) continue;
      py.used = true;
      const P = PYLONS[py.type];
      p.buffs[py.type] = P.duration;
      this.onMessage(`Altar de ${P.name}: ${P.desc}`, P.color);
      this.effects.push({ kind: 'ring', x: py.x, y: py.y, r: 120, t: 0.6, max: 0.6, color: P.color });
    }
    // Tormenta
    if (p.buffs.tormenta > 0) {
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

  slashRange() { return (this.st.powers.has('torrente') ? 95 : 72) * (1 + 0.08 * this.tal('s5')); }
  fistRange() { return this.st.powers.has('torrente') ? 88 : 66; }

  // ----- Fervor del Monje -----
  gainFervor(n) {
    const p = this.player;
    p.fervor = Math.min(FERVOR_MAX, Math.floor(p.fervor) + n);
    p.fervorT = 0;
  }
  // Gasta todas las cargas y devuelve el multiplicador de daño que dan.
  spendFervor() {
    const p = this.player, n = Math.floor(p.fervor);
    if (!(p.avatarT > 0)) p.fervor = 0; // con el Avatar de Luz no se gasta
    if (n > 0) this.effects.push({ kind: 'ring', x: p.x, y: p.y - 6, r: 26 + n * 6, t: 0.3, max: 0.3, color: '#ffe080' });
    return { n, mult: 1 + n * (FERVOR_PER_CHARGE + (this.st.fervor || 0)) / 100 };
  }
  // Monstruos dentro de un cono (o círculo, si arc >= 2π) frente al jugador.
  inCone(range, arc, a = this.player.facing) {
    const p = this.player, out = [];
    for (const m of this.monsters) {
      const d = Math.sqrt(dist2(m.x, m.y, p.x, p.y));
      if (d > range + m.r) continue;
      let da = Math.atan2(m.y - p.y, m.x - p.x) - a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (arc < Math.PI * 2 && Math.abs(da) > arc / 2 && d > m.r + p.r) continue;
      out.push(m);
    }
    return out;
  }
  markMonster(m) { m.mark = 5; }
  // Puño Radiante: combo de 3 golpes (4 con Patada giratoria); el tercero suelta una onda de luz.
  monkFist() {
    const p = this.player, st = this.st, a = p.facing;
    if (!this.tal('p6') && p.comboT > 1.2) p.combo = 0;
    const steps = this.tal('p3') ? 4 : 3;
    const step = p.combo % steps;
    p.combo = step + 1; p.comboT = 0;
    p.swingT = 0.16; p.atkAnim = 0.24;
    const spin = step === 3;
    const range = this.fistRange() * (spin ? 1.25 : 1), arc = spin ? Math.PI * 2 : st.powers.has('torrente') ? 2.4 : 1.5;
    const coef = this.C.basicCoef * (1 + 0.08 * this.tal('p2')) * [1, 1, 1.5, 1.6][step];
    const hx = p.x + Math.cos(a) * 30, hy = p.y - 8 + Math.sin(a) * 30;
    if (spin) this.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a, arc: Math.PI * 2, r: range, t: 0.22, max: 0.22, dir: 1, color: '#ffe6a0' });
    else {
      this.effects.push({ kind: 'slash', x: p.x, y: p.y - 6, a, arc: arc * 0.8, r: range, t: 0.12, max: 0.12, dir: step % 2 ? -1 : 1, color: step === 2 ? '#fff0b0' : '#ffe6a0' });
      this.fx('spark', hx, hy, step === 2 ? 16 : 11, 0.2);
    }
    const hits = this.inCone(range, arc);
    for (const m of hits) this.damageMonster(m, this.rollDamage(coef, m, spin, 'melee'), { kb: step >= 2 ? 170 : 70, from: p });
    for (const m of hits) this.gemHit(m);
    this.avatarFist(a, coef);
    if (hits.length) {
      this.gainFervor(1 + (Math.random() < 0.15 * this.tal('p4') ? 1 : 0));
      this.shake = Math.max(this.shake, step >= 2 ? 3 : 1);
    }
    if (step === 2 || st.powers.has('eco')) {
      const big = step === 2;
      this.projectiles.push({ x: p.x + Math.cos(a) * 20, y: p.y - 6 + Math.sin(a) * 20, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520,
        r: big ? 15 : 11, coef: big ? 0.8 : 0.5, life: big ? 0.38 : 0.3, owner: 'player', pierce: true, hit: new Set(), color: '#ffe8a0', wave: true, holy: true, kind: 'melee' });
    }
    // Combo infinito (p6): cada quinto golpe cae un rayo sobre el enemigo más cercano por delante.
    p.fistN++;
    if (this.tal('p6') && p.fistN % 5 === 0) {
      const t = this.inCone(300, 2.2).sort((u, v) => dist2(u.x, u.y, p.x, p.y) - dist2(v.x, v.y, p.x, p.y))[0];
      const tx = t ? t.x : p.x + Math.cos(a) * 120, ty = t ? t.y : p.y + Math.sin(a) * 120;
      for (const m of this.monsters) if (dist2(m.x, m.y, tx, ty) < (70 + m.r) ** 2) this.damageMonster(m, this.rollDamage(3, m, true, 'melee'), { kb: 120, from: { x: tx, y: ty } });
      this.effects.push({ kind: 'bolt', x: tx, y: ty, t: 0.3, max: 0.3 });
      this.fx('holy', tx, ty, 70, 0.4);
      this.shake = Math.max(this.shake, 5);
    }
  }
  // Palma del Juicio: cono que empuja, marca y gasta el Fervor.
  monkPalm() {
    const p = this.player, a = p.facing;
    const range = 135 * (1 + 0.12 * this.tal('j2')), arc = 1.6 * (1 + 0.08 * this.tal('j2'));
    const { n, mult } = this.spendFervor();
    const coef = 2.2 * (1 + 0.12 * this.tal('j1')) * mult;
    p.castT = 0.2; p.atkAnim = 0.24; p.swingT = 0.22;
    this.effects.push({ kind: 'cone', x: p.x, y: p.y - 8, a, arc, r: range, t: 0.3, max: 0.3, power: n });
    const stun = 0.4 * this.tal('j5');
    for (const m of this.inCone(range, arc)) {
      // Detonación (j6): las marcas que ya tenía estallan.
      if (this.tal('j6') && m.mark > 0) {
        m.mark = 0;
        this.playerBlast(m.x, m.y, 80, 1.8 * mult, '#ffe080', true, 0, 'holy');
      }
      this.damageMonster(m, this.rollDamage(coef, m, true, 'melee'), { kb: 300, from: p });
      if (m.hp <= 0) continue;
      this.markMonster(m);
      if (stun) { if (m.guardian) m.slow = Math.max(m.slow, stun * 2); else m.frozen = Math.max(m.frozen, stun); }
    }
    this.shake = Math.max(this.shake, 3 + n);
  }
  // Campana Sagrada: salta al punto y, al caer, golpea y consagra el suelo.
  monkBell(aim) {
    const p = this.player, a = p.facing;
    const d = Math.min(330, Math.hypot(aim.x - p.x, aim.y - p.y));
    let tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
    // No caer dentro de un muro: retrocede hasta suelo libre.
    let k = d;
    while (k > 0 && (this.wallAt(tx, ty) || !this.lineOfSight(p.x, p.y, tx, ty))) { k -= 10; tx = p.x + Math.cos(a) * k; ty = p.y + Math.sin(a) * k; }
    p.leap = { sx: p.x, sy: p.y, tx, ty, t: 0, max: 0.32, fervor: this.spendFervor().mult };
  }
  landBell(x, y, mult) {
    const r = 115, coef = 2 * mult;
    this.playerBlast(x, y, r, coef, '#ffe080', true, 0, 'holy');
    this.hazards.push({ owner: 'player', holy: true, x, y, r, t: 0, max: 3, life: 3, tick: 0.5, coef: 0.45 });
    this.shake = Math.max(this.shake, 7);
    // Campana protectora (z3)
    if (this.tal('z3')) { const p = this.player; p.shield = Math.max(p.shield, p.maxHp * 0.2); p.shieldT = 5; }
    if (this.st.powers.has('meteoroDoble')) setTimeout(() => {
      if (this.ended || this.state === 'complete') return;
      this.using(3, () => this.playerBlast(x, y, r, 2, '#ffe080', true, 0, 'holy'));
      this.shake = Math.max(this.shake, 5);
    }, 600);
  }

  useSkill(id, { aim, mx, my, charge = 0 }) {
    const p = this.player, st = this.st;
    const a = p.facing;
    switch (id) {
      // ----- Arcanista -----
      case 'bolt': {
        p.castT = 0.12; p.atkAnim = 0.24;
        const spread = st.powers.has('torrente') ? [-0.18, 0, 0.18] : [0];
        for (const s of spread) {
          const b = a + s;
          this.projectiles.push({
            x: p.x + Math.cos(b) * 16, y: p.y - 10 + Math.sin(b) * 16, vx: Math.cos(b) * 640, vy: Math.sin(b) * 640,
            r: 6, coef: this.C.basicCoef, life: 0.9, owner: 'player', pierce: st.powers.has('eco'), hit: new Set(),
            color: this.tal('e2') ? '#c0f0ff' : '#9fd0ff', kind: 'proj', bolt: true, bounce: this.tal('v6') ? 1 : 0,
          });
        }
        break;
      }
      case 'meteor': {
        p.castT = 0.2; p.atkAnim = 0.24;
        const d = Math.min(450, Math.hypot(aim.x - p.x, aim.y - p.y));
        const tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
        this.castMeteor(tx, ty, 0.6);
        if (st.powers.has('meteoroDoble')) this.castMeteor(tx + rand(-40, 40), ty + rand(-40, 40), 1.0);
        if (this.tal('a6')) {
          for (let k = 0; k < 3; k++) {
            const ca = Math.random() * Math.PI * 2, cd = rand(70, 130);
            this.castMeteor(tx + Math.cos(ca) * cd, ty + Math.sin(ca) * cd, 0.85 + k * 0.15, 0.45);
          }
        }
        break;
      }
      case 'dash': {
        const ox = p.x, oy = p.y;
        // En modo automático sigue al joystick (sirve para esquivar).
        const da = this.input.auto && (mx || my) ? p.moveDir : a;
        let best = 0;
        for (let d = 10; d <= 200; d += 10) {
          if (this.wallAt(ox + Math.cos(da) * d, oy + Math.sin(da) * d)) break;
          best = d;
        }
        p.x = ox + Math.cos(da) * best; p.y = oy + Math.sin(da) * best;
        this.collide(p);
        p.invuln = Math.max(p.invuln, 0.25);
        this.fx('dash', ox, oy - 8, 26, 0.4);
        for (let i = 0; i < 4; i++) this.effects.push({ kind: 'after', x: ox + (p.x - ox) * i / 4, y: oy + (p.y - oy) * i / 4, t: 0.15 + i * 0.06, max: 0.4, flip: Math.cos(da) < 0 });
        if (st.powers.has('pasoSombrio')) this.playerBlast(ox, oy, 110, 2.5, '#c9a0ff', true);
        if (this.tal('v3')) {
          if (p.dashWindow > 0) { p.dashWindow = 0; p.cd.dash = Math.max(0, p.dashCdLeft); }
          else { p.dashWindow = 1.5; p.dashCdLeft = p.cd.dash; p.cd.dash = 0.2; }
        }
        break;
      }
      case 'nova':
        p.castT = 0.2;
        this.playerBlast(p.x, p.y, 150, 1.6 * (1 + 0.12 * this.tal('e1')), '#8ae0ff', true, 2.0 + 0.3 * this.tal('e1'), 'ice');
        if (this.tal('e3')) {
          p.shield = p.maxHp * 0.25; p.shieldT = 5;
          this.text(p.x, p.y - 34, 'Escudo', '#8ae0ff', 14);
        }
        break;
      case 'fury':
        p.buffs.fury = st.powers.has('furiaEterna') ? 12 : 6;
        this.onMessage('¡Frenesí!', '#ff5050');
        break;
      // ----- Gunner -----
      case 'shot': {
        p.castT = 0.08; p.atkAnim = 0.2;
        p.shotN = (p.shotN || 0) + 1;
        const fan = st.powers.has('torrente') || (this.tal('g3') && p.shotN % 4 === 0);
        const gx = p.x + Math.cos(a) * 38, gy = p.y - 9 + Math.sin(a) * 38; // boca del rifle
        for (const sp of fan ? [-0.16, 0, 0.16] : [0]) {
          const b = a + sp + rand(-0.03, 0.03);
          this.projectiles.push({
            x: gx, y: gy, vx: Math.cos(b) * 900, vy: Math.sin(b) * 900, r: 4, coef: this.C.basicCoef, life: 0.6,
            owner: 'player', pierce: st.powers.has('eco'), hit: new Set(), color: '#ffd040', kind: 'proj', bullet: true,
          });
        }
        this.fx('muzzle', gx, gy, 10, 0.1);
        // Gatillo infinito (g6)
        if (this.tal('g6')) { p.cd.laser = Math.max(0, p.cd.laser - 0.1); p.cd.barrage = Math.max(0, p.cd.barrage - 0.1); }
        break;
      }
      case 'laser':
        // Tiempo de lanzamiento corto (Lente rápida lo acorta); con carga sale al instante.
        p.castT = 0.25;
        if (charge > 0) this.fireLaser(charge);
        else p.laserCast = { t: Math.max(0.04, 0.22 - 0.05 * this.tal('l2')), charge: 0 };
        break;
      case 'barrage': {
        p.castT = 0.2; p.atkAnim = 0.2;
        const d = Math.min(450, Math.hypot(aim.x - p.x, aim.y - p.y));
        const tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
        this.castBarrage(tx, ty);
        if (st.powers.has('meteoroDoble')) setTimeout(() => { if (!this.ended && this.state !== 'complete') this.using(3, () => this.castBarrage(tx + rand(-50, 50), ty + rand(-50, 50))); }, 700);
        break;
      }
      case 'overdrive':
        p.buffs.fury = (st.powers.has('furiaEterna') ? 2 : 1) * (5 + this.tal('g4'));
        this.onMessage('¡Sobrecarga!', '#ffb040');
        this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 50, t: 0.35, max: 0.35, color: '#ffb040' });
        break;
      // ----- Monje Sagrado -----
      case 'fist': this.monkFist(); break;
      case 'palm': this.monkPalm(); break;
      case 'bell': this.monkBell(aim); break;
      case 'windstep': {
        const wa = this.input.auto && (mx || my) ? p.moveDir : a;
        p.facing = wa;
        p.charge = { vx: Math.cos(wa) * 1050, vy: Math.sin(wa) * 1050, t: 0.24, hit: new Set(), coef: 1.6, kb: 120, stun: 0, wind: true };
        p.invuln = Math.max(p.invuln, 0.3);
        break;
      }
      case 'mantra':
        p.buffs.fury = (st.powers.has('furiaEterna') ? 2 : 1) * (6 + this.tal('z1'));
        this.onMessage('¡Mantra!', '#ffe080');
        this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 60, t: 0.45, max: 0.45, color: '#ffe080' });
        break;
      // ----- Necromancer (necromancer.js) -----
      case 'reap': this.necroReap(); break;
      case 'grasp': this.necroGrasp(aim); break;
      case 'shadowstep': this.necroStep(mx, my); break;
      case 'raise': this.necroRaise(aim); break;
      case 'detonate': this.necroDetonate(); break;
      // ----- Druida (druida.js) -----
      case 'thorn': this.druidBasic(); break;
      case 'roots': this.druidSecondary(aim); break;
      case 'wildstep': this.druidStep(mx, my); break;
      case 'grove': this.druidGrove(); break;
      case 'shift': this.druidShift(); break;
      // ----- Ultimates (ultimates.js) -----
      case 'astro': case 'espada': case 'torreta': case 'avatar': case 'noche': case 'arbol': this.castUltimate(id, aim); break;
      // ----- Centinela (centinela.js) -----
      case 'slash': this.sentinelSlash(); break;
      case 'whirl': this.sentinelWhirl(); break;
      case 'charge': this.sentinelCharge(mx, my); break;
      case 'cosecha': this.sentinelHarvest(); break;
      case 'oath': this.sentinelOath(); break;
      case 'potion':
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.6);
        this.text(p.x, p.y - 30, `+${Math.round(p.maxHp * 0.6)}`, '#50ff70', 18);
        if (!this.fx('heal', p.x, p.y - 14, 34, 0.9, { follow: true, loop: 3 })) this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 40, t: 0.4, max: 0.4, color: '#50ff70' });
        break;
    }
  }

  // ---------- Gemas engarzadas (gemas.js) ----------
  // Valor de una gema del equipo, o 0 si no se lleva.
  gem(id) { const q = this.st.gems && this.st.gems[id]; return q ? gemValue(id, q) : 0; }
  // Multiplicador por el grado, para las gemas que potencian su propio efecto.
  gemPower(id) { return gradeMult(this.st.grades && this.st.grades[id]); }
  // Efectos al usar la habilidad de la ranura i. from: dónde estaba el jugador antes de usarla.
  gemCast(i, id, aim, from) {
    const p = this.player;
    let v;
    if (i === 0 && (v = this.gem('topacio'))) {
      p.stormN = (p.stormN || 0) + 1;
      if (p.stormN >= 5 && this.gemChain(v)) p.stormN = 0;
    }
    if (i === 1 && (v = this.gem('zafiro'))) {
      for (let k = 0, a0 = Math.random() * 6.3; k < v; k++) {
        const b = a0 + (k / v) * Math.PI * 2;
        this.projectiles.push({ x: p.x, y: p.y - 8, vx: Math.cos(b) * 460, vy: Math.sin(b) * 460, r: 7, coef: 0.9, life: 0.7, owner: 'player', pierce: false, hit: new Set(), color: '#c8f4ff', kind: 'proj', frost: true });
      }
    }
    if (i === 2 && this.gem('esmeralda')) { p.trailT = 0.4; p.trail = from; this.venomCloud(from.x, from.y); }
    if (i === 2 && this.gem('citrino')) {
      p.sunT = 3;
      this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 46, t: 0.35, max: 0.35, color: '#ff9a40' });
    }
    if (i === 3 && (v = this.gem('amatista'))) {
      // Donde cae la habilidad: a distancia si se apunta, bajo el salto de la Campana o alrededor del jugador.
      let x = p.x, y = p.y;
      if (p.leap) { x = p.leap.tx; y = p.leap.ty; } else if (id === 'raise') { x = p.castPos.x; y = p.castPos.y; } else if (id === 'barrage') {
        const d = Math.min(450, Math.hypot(aim.x - p.x, aim.y - p.y));
        x += Math.cos(p.facing) * d; y += Math.sin(p.facing) * d;
      }
      this.hazards.push({ owner: 'player', vortex: true, x, y, r: 190, t: 0, max: v, life: v, tick: 0.3, color: '#b060ff' });
    }
    if (i === 5 && (v = this.gem('diamante'))) {
      p.shield = Math.max(p.shield, p.maxHp * v / 100); p.shieldT = 6;
      this.playerBlast(p.x, p.y, 140, 1, '#e8f4ff', true, 0, 'dust');
      this.text(p.x, p.y - 48, 'Escudo', '#e8f4ff', 14);
    }
  }
  // Rubí: un golpe del ataque básico puede estallar en llamas.
  gemHit(m) {
    const v = this.gem('rubi'), p = this.player;
    if (!v || (p.rubyT || 0) > this.elapsed || Math.random() * 100 >= v) return;
    p.rubyT = this.elapsed + 0.25;
    this.playerBlast(m.x, m.y, 80, 1.5, '#ff6a3a', true, 0, 'comet');
  }
  // Topacio: rayo que salta de criatura en criatura. Devuelve false si no hay a quién.
  gemChain(n) {
    const hit = new Set();
    let from = this.player, m = this.nearestTarget(420);
    if (!m) return false;
    while (m && hit.size < n) {
      hit.add(m);
      this.effects.push({ kind: 'zap', x: from.x, y: from.y - 10, x2: m.x, y2: m.y - 10, t: 0.22, color: '#ffe070' });
      const at = { x: m.x, y: m.y };
      this.damageMonster(m, this.rollDamage(1.8, m, false), { kb: 40, from });
      from = at; m = null;
      let bd = 240 * 240;
      for (const o of this.monsters) {
        const d = dist2(o.x, o.y, at.x, at.y);
        if (o.hp > 0 && !hit.has(o) && d < bd && this.targetable(o)) { bd = d; m = o; }
      }
    }
    return true;
  }
  venomCloud(x, y) {
    this.hazards.push({ owner: 'player', venom: true, x, y, r: 46, t: 0, max: 3, life: 3, coef: this.gem('esmeralda') / 100 * this.gemPower('esmeralda'), color: '#30d070' });
  }
  // Espectros del Ópalo: giran alrededor del jugador mientras dura el potenciador de la ranura 4.
  spirits() {
    const p = this.player, n = p.buffs.fury > 0 && !p.dead ? this.gem('opalo') : 0;
    return Array.from({ length: n }, (_, k) => { const a = this.elapsed * 3.2 + (k / n) * Math.PI * 2; return { x: p.x + Math.cos(a) * 82, y: p.y - 6 + Math.sin(a) * 82 }; });
  }
  updateGemFx(dt) {
    const p = this.player;
    if (this.state === 'complete' || p.dead) return;
    p.sunT = Math.max(0, (p.sunT || 0) - dt);
    // Esmeralda: una nube cada 40 px recorridos durante el desplazamiento.
    if (p.trailT > 0) {
      p.trailT -= dt;
      for (let d; (d = Math.hypot(p.x - p.trail.x, p.y - p.trail.y)) >= 40;) {
        p.trail = { x: p.trail.x + (p.x - p.trail.x) / d * 40, y: p.trail.y + (p.y - p.trail.y) / d * 40 };
        this.venomCloud(p.trail.x, p.trail.y);
      }
    }
    for (const s of this.spirits()) for (const m of this.monsters) {
      if (m.hp <= 0 || (m.spiritT || 0) > this.elapsed || dist2(m.x, m.y, s.x, s.y) > (m.r + 18) ** 2) continue;
      m.spiritT = this.elapsed + 0.45;
      this.damageMonster(m, this.rollDamage(this.gemPower('opalo'), m, true), { kb: 90, from: p });
    }
  }

  nearestTarget(range) {
    const p = this.player;
    let best = null, bd = range * range;
    for (const m of this.monsters) {
      const d = dist2(m.x, m.y, p.x, p.y);
      if (d < bd && this.targetable(m) && this.lineOfSight(p.x, p.y, m.x, m.y)) { bd = d; best = m; }
    }
    return best;
  }

  castBarrage(x, y) {
    const r = 120 * (1 + 0.1 * this.tal('m2')), life = 2.5 + 0.5 * this.tal('m4');
    this.hazards.push({ owner: 'player', barrage: true, x, y, r, t: 0, max: life, life, tick: 0.05, coef: 0.55 * (1 + 0.12 * this.tal('m1')), color: '#ffd040' });
  }
  // Láser del Gunner: uno o varios haces que atraviesan a todas las criaturas hasta chocar con un muro.
  fireLaser(charge = 0) {
    const p = this.player, a = p.facing;
    const beams = 1 + (this.tal('l3') ? 1 : 0) + (this.tal('l5') >= 3 ? 1 : 0);
    const spread = beams === 1 ? [0] : beams === 2 ? [-0.09, 0.09] : [-0.14, 0, 0.14];
    const cmul = 1 + 1.25 * (charge / 1.2);
    const len = 520 * (1 + 0.15 * this.tal('l4')), w = 16 * (1 + 0.15 * this.tal('l4')) * (1 + 0.8 * charge / 1.2);
    const coef = 3 * (1 + 0.12 * this.tal('l1') + 0.06 * this.tal('l5')) * cmul;
    const sx = p.x + Math.cos(a) * 36, sy = p.y - 9 + Math.sin(a) * 36;
    for (const off of spread) {
      const b = a + off, cx = Math.cos(b), cy = Math.sin(b);
      let L = 0;
      while (L < len && !this.wallAt(sx + cx * (L + 8), sy + cy * (L + 8))) L += 8;
      const ex = sx + cx * L, ey = sy + cy * L;
      for (const m of this.monsters) {
        const t = clamp(((m.x - sx) * cx + (m.y - sy) * cy) / Math.max(1, L), 0, 1);
        const qx = sx + cx * L * t, qy = sy + cy * L * t;
        if (dist2(m.x, m.y, qx, qy) < (w / 2 + m.r) ** 2) this.damageMonster(m, this.rollDamage(coef, m, false, 'proj'), { kb: 90, from: p });
      }
      this.effects.push({ kind: 'beam', x: sx, y: sy, x2: ex, y2: ey, w, t: 0.24, max: 0.24, charged: charge > 0.3 });
      this.fx('impact', ex, ey, 18 + w * 0.4, 0.25);
    }
    this.shake = Math.max(this.shake, 3 + charge * 4);
  }
  castMeteor(x, y, delay, size = 1) {
    const r = 95 * (1 + 0.1 * this.tal('a4')) * size;
    const coef = 4 * (1 + 0.08 * this.tal('a1')) * size;
    this.hazards.push({ owner: 'player', x, y, r, t: delay, max: delay, coef, area: true, color: '#ff8a3a', kind: 'meteor', small: size < 1 });
  }
  // Quemadura: daño por segundo durante un tiempo (se queda con la más fuerte).
  burn(m, dps, t) {
    if (m.hp <= 0) return;
    m.burnDps = m.burnT > 0 ? Math.max(m.burnDps, dps) : dps;
    m.burnT = Math.max(m.burnT || 0, t);
  }
  playerBlast(x, y, r, coef, color, area, freeze = 0, fx = null, fxOpts = {}) {
    for (const m of this.monsters) {
      if (dist2(m.x, m.y, x, y) < (r + m.r) ** 2) {
        this.damageMonster(m, this.rollDamage(coef, m, area), { kb: 180, from: { x, y } });
        if (freeze && !m.guardian) m.frozen = Math.max(m.frozen, freeze);
        if (freeze && m.guardian) m.slow = Math.max(m.slow, freeze);
      }
    }
    if (fx && SPR.fx && SPR.fx[fx]) this.fx(fx, x, y, r, 0.5, fxOpts);
    else this.effects.push({ kind: 'ring', x, y, r, t: 0.35, max: 0.35, color });
  }
  // Efecto animado de Codixel que cubre un radio r durante 'life' segundos.
  fx(name, x, y, r, life, opts = {}) {
    const set = SPR.fx && SPR.fx[name];
    if (!set) return false;
    this.effects.push({ kind: 'fx', name, x, y, scale: (r * 2) / (set.w - 4), t: life, max: life, ...opts });
    return true;
  }
  // Ejecuta fn como parte de la habilidad de la ranura `slot`: el daño que haga y los proyectiles y zonas que
  // deje llevan su multiplicador (ver passives en loot.js), aunque golpeen más tarde.
  using(slot, fn) {
    const prev = this.slot, P = this.projectiles, H = this.hazards, np = P.length, nh = H.length;
    this.slot = slot;
    fn();
    this.slot = prev;
    if (slot === undefined) return;
    for (let i = np; i < P.length; i++) P[i].slot ??= slot;
    for (let i = nh; i < H.length; i++) H[i].slot ??= slot;
  }
  // kind: 'proj' (proyectil) o 'melee' (cuerpo a cuerpo), para los atributos de rol; 'herida' (set Colmillo) no hace críticos.
  rollDamage(coef, m, area, kind) {
    const st = this.st, p = this.player;
    let d = rand(st.min, st.max) * coef * (1 + st.dmg / 100) * (st.dmgMult || 1);
    if (st.skill) d *= st.skill[this.slot] || 1;
    if (area) d *= 1 + st.area / 100;
    if (kind === 'proj') d *= 1 + (st.proj || 0) / 100;
    if (kind === 'melee' && p.form) d *= this.formDamage(m);
    if (this.tal('e2') && (m.slow > 0 || m.frozen > 0)) d *= 1 + 0.05 * this.tal('e2');
    d *= 1 + this.bloodFury();
    if (m.elite === 'champion' || m.elite === 'rare' || m.guardian) {
      d *= 1 + st.elite / 100;
      if (st.powers.has('vacio')) d *= 1.6;
    }
    if (st.powers.has('escarcha') && m.frozen > 0) d *= 1.4;
    if (p.buffs.fury > 0) d *= this.cls === 'centinela' ? 1.3 : this.cls === 'arcanista' ? 1.5 : 1;
    if (m.vuln > 0) d *= 1.15;
    if (m.rotT > 0) d *= 1 + 0.05 * this.tal('h5');
    if (m.mark > 0) d *= 1.15 + 0.05 * this.tal('j4');
    if (this.tal('p5') && p.fervor >= FERVOR_MAX) d *= 1 + 0.05 * this.tal('p5');
    if (p.sunT > 0) d *= 1 + this.gem('citrino') / 100 * this.gemPower('citrino');
    d *= this.setDamage(m);
    if (p.buffs.ira > 0) d *= 5;
    const critChance = st.crit + (m.frozen > 0 ? 6 * this.tal('e5') : 0);
    const crit = kind !== 'herida' && Math.random() < critChance / 100;
    if (crit) d *= 1 + st.critDmg / 100;
    return { amount: d, crit, kind };
  }

  damageMonster(m, { amount, crit, kind }, opts = {}) {
    if (m.hp <= 0) return;
    if (m.shieldT > 0) { this.text(m.x, m.y - m.r, 'Inmune', '#f0f0a0', 12); return; }
    if (m.invuln) { if (Math.random() < 0.3) this.text(m.x, m.y - m.r, 'Invulnerable', '#c0b0ff', 12); return; }
    m.hp -= amount;
    // Robo de vida cuerpo a cuerpo.
    if (kind === 'melee' && this.st.leech > 0 && !this.player.dead) {
      const p = this.player, rule = this.leechRule();
      // El tope se reparte por segundos de combate.
      const sec = Math.floor(this.elapsed);
      if (p.leechSec !== sec) { p.leechSec = sec; p.leechUsed = 0; }
      const heal = Math.min(amount * this.st.leech / 100 * rule.mult, p.maxHp * rule.cap - p.leechUsed);
      if (heal > 0) { p.leechUsed += heal; p.hp = Math.min(p.maxHp, p.hp + heal); }
    }
    m.flash = 0.1;
    m.hitT = 0.15;
    // Retroceso: empuje que se frena solo, menor para élites y casi nulo para el Heraldo.
    const kb = (opts.kb ?? 60) * (m.guardian ? 0.1 : m.elite === 'rare' ? 0.4 : m.elite ? 0.6 : 1);
    const from = opts.from || this.player;
    const d = Math.hypot(m.x - from.x, m.y - from.y) || 1;
    m.kx = (m.kx || 0) + ((m.x - from.x) / d) * kb;
    m.ky = (m.ky || 0) + ((m.y - from.y) / d) * kb;
    m.aggro = true;
    if (!opts.quiet) this.text(m.x + rand(-8, 8), m.y - m.r - 6, fmt(amount), crit ? '#ffd23a' : '#ffffff', crit ? 17 : 13);
    if (m.hp <= 0) this.killMonster(m);
    this.setHit(m, crit, kind);
  }

  killMonster(m) {
    this.kills++;
    const p = this.player;
    // Avivar (a5): matar a una criatura en llamas acelera Lluvia de Ascuas.
    if (m.burnT > 0 && this.tal('a5') && p.cd.meteor !== undefined) p.cd.meteor = Math.max(0, p.cd.meteor - 0.3 * this.tal('a5'));
    // Esquirlas (e6): las criaturas congeladas estallan en hielo.
    if (m.frozen > 0 && this.tal('e6')) {
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * Math.PI * 2 + Math.random() * 0.3;
        this.projectiles.push({ x: m.x, y: m.y, vx: Math.cos(b) * 420, vy: Math.sin(b) * 420, r: 5, coef: 0.7, life: 0.5,
          owner: 'player', pierce: false, hit: new Set([m]), color: '#c8f4ff', kind: 'proj' });
      }
    }
    this.druidKill(m);
    this.nightKill(m);
    // Marca contagiosa (j3): la marca salta a 3 criaturas cercanas.
    if (m.mark > 0 && this.tal('j3')) {
      const near = this.monsters.filter((o) => o !== m && o.hp > 0 && dist2(o.x, o.y, m.x, m.y) < 180 * 180)
        .sort((u, v) => dist2(u.x, u.y, m.x, m.y) - dist2(v.x, v.y, m.x, m.y)).slice(0, 3);
      for (const o of near) { this.markMonster(o); this.effects.push({ kind: 'zap', x: m.x, y: m.y - 10, x2: o.x, y2: o.y - 10, t: 0.18, color: '#ffe080' }); }
    }
    const xp = m.xp * scale.xp(this.L);
    this.xp += xp;
    const look = this.spriteFor(m);
    this.effects.push({ kind: 'corpse', set: look.set, scale: look.scale, x: m.x, y: m.y + m.r * 0.6, flip: this.player.x < m.x, t: 0.7, max: 0.7 });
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
      if (!this.atlas && this.L >= ANCIENT_UNLOCK && Math.random() < HERALD_UNIQUE) this.dropMade(m.x, m.y, makeUnique(this.itemLevel(), this.cls, this.difficulty()));
      for (let i = 0; i < 5; i++) this.dropGold(m.x + rand(-50, 50), m.y + rand(-50, 50), 8);
      for (let i = 0; i < 2; i++) this.dropOrb(m.x + rand(-50, 50), m.y + rand(-50, 50), rollOrbWeighted());
      if (Math.random() < (this.atlas ? GEM_DROP.atlas : GEM_DROP.rift)) this.dropGem(m.x, m.y);
      if (!this.failed && Math.random() < this.mapChance) this.dropMap(m.x, m.y, 1);
      this.completeRift();
      return;
    }
    if (m.elite === 'rare') { this.dropItem(m.x, m.y, 0.05); this.dropItem(m.x + 20, m.y, 0.05); }
    else if (m.elite === 'champion') { if (Math.random() < 0.6) this.dropItem(m.x, m.y, 0.03); }
    else if (Math.random() < 0.035) this.dropItem(m.x, m.y, 0);
    // Susurros: probabilidad baja y menor cuanto mejor la calidad; los élites la multiplican.
    const oq = rollOrbDrop(m.elite === 'rare' ? 10 : m.elite === 'champion' ? 5 : m.elite === 'minion' ? 1.5 : 1);
    if (oq) this.dropOrb(m.x + rand(-12, 12), m.y + rand(-12, 12), oq);
    if (m.elite === 'rare') this.dropGold(m.x, m.y, 12);
    else if (m.elite === 'champion') this.dropGold(m.x, m.y, 4);
    else if (Math.random() < 0.3) this.dropGold(m.x, m.y, m.elite === 'minion' ? 1.5 : 1);
    if (Math.random() < (m.elite ? 0.25 : 0.05)) this.drops.push({ kind: 'globe', x: m.x + rand(-15, 15), y: m.y + rand(-15, 15), bob: Math.random() * 6 });
  }
  dropGold(x, y, mult) {
    const amount = Math.max(1, Math.round(rand(2, 6) * mult * goldScale(this.L)));
    const dx = x + rand(-14, 14), dy = y + rand(-14, 14);
    this.drops.push({ kind: 'gold', amount, x: this.wallAt(dx, dy) ? x : dx, y: this.wallAt(dx, dy) ? y : dy, bob: Math.random() * 6 });
  }
  dropOrb(x, y, q) {
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'orb', q, x, y, bob: Math.random() * 6 });
  }
  // Gema engarzable, con el grado de esta dificultad.
  dropGem(x, y) {
    x += rand(-50, 50); y += rand(-50, 50);
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'gem', gem: rollGem(this.difficulty()), x, y, bob: Math.random() * 6 });
  }
  // Mapa del Atlas de dificultad t.
  dropMap(x, y, t) {
    x += rand(-50, 50); y += rand(-50, 50);
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'map', t, x, y, bob: Math.random() * 6 });
  }
  dropItem(x, y, bonus) {
    this.dropMade(x, y, rollItem(this.itemLevel(), bonus, this.cls));
  }
  dropMade(x, y, it) {
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'item', item: it, x, y, bob: Math.random() * 6 });
  }
  winText() { return '¡Grieta sellada!'; }
  completeRift() {
    this.state = 'complete';
    this.guardian = null;
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.shake = 15;
    this.onMessage(this.failed ? 'Jefe derrotado (fuera de tiempo)' : this.winText(), this.failed ? '#ffb070' : '#ffd23a');
    this.endTimer = 3.0;
  }
  // Mapa o antiguo terminado: no hay salida automática, se sale con el portal.
  stay() {
    this.won = true;
    this.endTimer = -1;
    this.onWin(this);
  }
  // Se acabó el tiempo: la grieta se cierra, las criaturas desaparecen y el jugador sale con lo recogido.
  closeRift() {
    this.failed = true;
    this.state = 'complete';
    this.time = 0;
    for (const m of this.monsters) this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.5, color: '#555' });
    this.guardian = null;
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.shake = 10;
    this.onMessage('Se acabó el tiempo. La grieta se cierra…', '#ff5040');
    this.endTimer = 2.5;
  }

  finish(completed) {
    if (this.ended) return;
    this.ended = true;
    // Recoger todo el botín que quede en el suelo.
    for (const d of this.drops) {
      if (d.kind === 'item') this.loot.push(d.item);
      else if (d.kind === 'gold') this.gold += d.amount;
      else if (d.kind === 'rough') this.rough += d.amount;
      else if (d.kind === 'orb') this.orbs.push(d.q);
      else if (d.kind === 'map') this.maps.push(d.t);
      else if (d.kind === 'tablet') this.tablets.push(d.id);
      else if (d.kind === 'egg') this.eggs.push(d.egg);
      else if (d.kind === 'gem') this.gemLoot.push(d.gem);
    }
    this.drops = [];
    this.onEnd(this.result(completed));
  }
  result(completed) {
    return {
      completed, failed: this.failed, died: !!this.died, level: this.L, elapsed: this.elapsed, timeLeft: Math.max(0, this.time),
      kills: this.kills, deaths: this.player.deaths, xp: Math.round(this.xp), loot: this.loot, gold: this.gold, orbs: this.orbs, maps: this.maps, tablets: this.tablets, eggs: this.eggs, gems: this.gemLoot,
      assault: this.assaultId || null, torment: this.torment || 0,
    };
  }

  // melee: el golpe viene de una criatura en contacto (para Espinas).
  // kind: 'proj' (proyectil: lo reduce la defensa contra proyectiles) o 'dot' (quemadura o veneno:
  // lo reduce la resistencia a efectos).
  damagePlayer(amount, source, melee = false, kind = null) {
    const p = this.player;
    if (p.dead || p.invuln > 0 || p.buffs.egida > 0 || this.state === 'complete') return;
    if (this.st.dodge && Math.random() < this.st.dodge / 100) {
      this.text(p.x + rand(-6, 6), p.y - 26, 'Esquivado', '#c0e0ff', 12);
      return;
    }
    // Mantra (Monje): +50% de armadura y 30% menos de daño mientras dura.
    const mantra = this.cls === 'monje' && p.buffs.fury > 0;
    let d = amount * (1 - armorReduction(this.st.armor * (mantra ? 1.5 : 1), this.L));
    if (this.st.powers.has('caparazon') && p.hp < p.maxHp * 0.5) d *= 0.65;
    if ((this.cls === 'centinela' || mantra) && p.buffs.fury > 0) d *= 0.7;
    // Bloqueo (z4)
    if (this.tal('z4') && Math.random() < 0.08 * this.tal('z4')) {
      d *= 0.5;
      this.text(p.x + rand(-6, 6), p.y - 40, 'Bloqueado', '#ffe8a0', 12);
    }
    d *= 1 - (this.st.dr || 0) / 100;
    if (p.windT > 0) d *= 1 - SC.wind.dr;
    if (p.form) d *= this.formGuard();
    // Guardia de hueso (c3): cada esqueleto en pie amortigua los golpes.
    if (this.tal('c3')) d *= 1 - 0.03 * Math.min(6, this.minions.length);
    if (this.inOath()) d *= 1 - UL.espada.guard;
    if (kind === 'proj') d *= 1 - (this.st.projDef || 0) / 100;
    else if (kind === 'dot') d *= 1 - (this.st.res || 0) / 100;
    // Espinas (b3)
    if (melee && source && source.hp > 0 && this.tal('b3')) {
      const st = this.st;
      this.damageMonster(source, { amount: ((st.min + st.max) / 2) * 1.2 * (1 + st.dmg / 100) * (st.dmgMult || 1), crit: false }, { kb: 40, from: p });
    }
    // Corazón de hielo (e3): el escudo absorbe primero.
    if (p.shield > 0) {
      const a = Math.min(p.shield, d);
      p.shield -= a; d -= a;
      if (p.shield <= 0) { p.shield = 0; p.shieldT = 0; }
    }
    if (d <= 0) return;
    p.hp -= d;
    this.breakPortal();
    // Juramento inquebrantable (b6)
    if (p.hp <= 0 && this.cls === 'centinela' && p.buffs.fury > 0 && this.tal('b6')) p.hp = 1;
    // Iluminación (z6): una vez por grieta, un golpe mortal te deja con 1 de vida e invulnerable.
    if (p.hp <= 0 && this.tal('z6') && !p.enlightened) {
      p.enlightened = true; p.hp = 1; p.invuln = 2;
      this.onMessage('¡Iluminación!', '#fff0b0');
      this.fx('holy', p.x, p.y - 8, 60, 0.5);
    }
    p.flash = 0.12;
    if (source && source.affixes && source.affixes.includes('vampirico')) {
      source.hp = Math.min(source.maxHp, source.hp + d * 3);
    }
    if (d >= 1) this.text(p.x + rand(-6, 6), p.y - 26, `-${fmt(d)}`, '#ff4a4a', 13);
    if (p.hp <= 0) this.playerDies();
    else this.setHurt(d);
  }

  // Morir expulsa de la grieta: se sale con lo recogido hasta ahora.
  deathText() { return 'Has caído. La grieta te expulsa…'; }
  playerDies() {
    const p = this.player;
    p.hp = 0; p.dead = true; p.deaths++;
    p.respawn = Infinity;
    this.died = true;
    this.failed = true;
    this.state = 'complete';
    this.guardian = null;
    for (const m of this.monsters) this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.4, color: '#555' });
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.onMessage(this.deathText(), '#ff4040');
    this.shake = 8;
    this.endTimer = 2.5;
  }

  updateMonsters(dt) {
    const p = this.player;
    const active = [];
    for (const m of this.monsters) {
      const d2p = dist2(m.x, m.y, p.x, p.y);
      if (d2p > 1500 * 1500) continue;
      active.push(m);
      m.flash = Math.max(0, m.flash - dt);
      m.hitT = Math.max(0, (m.hitT || 0) - dt);
      m.strikeT = Math.max(0, (m.strikeT || 0) - dt);
      m.slow = Math.max(0, m.slow - dt);
      if (m.vuln > 0) m.vuln -= dt;
      if (m.rotT > 0) m.rotT -= dt;
      if (m.mark > 0) m.mark -= dt;
      if ((m.coldT > 0 || m.rootT > 0) && this.updateCold(m, dt)) continue;
      if (m.burnT > 0) {
        m.burnT -= dt;
        m.burnTick = (m.burnTick || 0) - dt;
        if (m.burnTick <= 0) {
          m.burnTick = 0.5;
          this.damageMonster(m, { amount: m.burnDps * 0.5, crit: false, kind: 'quema' }, { kb: 0, quiet: true });
          this.text(m.x + rand(-8, 8), m.y - m.r - 6, fmt(m.burnDps * 0.5), '#ff9a40', 11);
          if (m.hp <= 0) continue;
        }
      }
      // Pilares y magos del Asalto: no se mueven ni atacan por su cuenta.
      if (m.fixed) { m.kx = m.ky = 0; continue; }
      if (m.kx || m.ky) {
        this.move(m, m.kx * dt, m.ky * dt);
        const f = Math.exp(-dt * 12);
        m.kx *= f; m.ky *= f;
        if (Math.abs(m.kx) + Math.abs(m.ky) < 4) m.kx = m.ky = 0;
      }
      if (m.frozen > 0) { m.frozen -= dt; m.dashT = 0; continue; }
      // Saltos y embestidas en curso: avanzan y golpean una sola vez al tocar al jugador.
      if (m.dashT > 0) {
        m.dashT -= dt;
        this.move(m, m.dvx * dt, m.dvy * dt);
        if (m.dashHit && !p.dead && dist2(m.x, m.y, p.x, p.y) < (m.r + p.r + 10) ** 2) { m.dashHit = false; this.damagePlayer(m.dmg, m, true); }
        if (m.dashT <= 0) m.dashHit = false;
        continue;
      }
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
            m.strikeT = 0.15;
            this.rangedAttack(m, p);
          }
          continue;
        }
      } else if (m.estilo === 'embestida' && m.atkT <= 0 && los && d < 230) {
        // Mantis: carga en línea recta hacia donde estaba el jugador.
        m.atkT = m.atkCd;
        m.windup = 0.7;
        m.chargeA = Math.atan2(p.y - m.y, p.x - m.x);
        continue;
      } else if (m.estilo === 'salto' && m.atkT <= 0 && los && d < m.def.range + m.r + p.r + 60) {
        // Obrera de ceniza: se agacha y salta sobre el jugador.
        m.atkT = m.atkCd;
        m.windup = 0.35;
        m.chargeA = Math.atan2(p.y - m.y, p.x - m.x);
        m.leapD = Math.max(0, d - m.r - p.r);
        continue;
      } else if (m.estilo !== 'embestida' && d < m.def.range + m.r + p.r && m.atkT <= 0) {
        m.atkT = m.atkCd;
        m.windup = m.def.kind === 'slam' ? 0.7 : m.estilo === 'barrido' ? 0.4 : 0.3;
        if (m.def.kind === 'slam') m.slamX = p.x, m.slamY = p.y;
        m.chargeA = Math.atan2(p.y - m.y, p.x - m.x);
        continue;
      } else if (d < m.def.range + m.r + p.r) {
        continue;
      }
      // Moverse hacia el jugador
      let dir = null;
      if (los) dir = { x: (p.x - m.x) / d, y: (p.y - m.y) / d };
      else dir = this.flowDir(m);
      if (!dir) continue;
      let k = 1;
      if (m.estilo === 'zigzag') {
        // Chispa alada: vuela en eses (un poco más rápida para llegar al mismo tiempo).
        const w = Math.sin(this.elapsed * 7 + m.seed * 3) * 0.75, c = Math.cos(w), s = Math.sin(w);
        dir = { x: dir.x * c - dir.y * s, y: dir.x * s + dir.y * c };
        k = 1.12;
      } else if (m.estilo === 'impulsos') {
        // Sanguijuela: avanza a tirones (misma velocidad media).
        k = ((this.elapsed + m.seed) % 0.8) < 0.35 ? 1.8 : 0.33;
      }
      this.move(m, dir.x * spd * k * dt, dir.y * spd * k * dt);
    }
    // Separación entre monstruos
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      for (let j = i + 1; j < active.length; j++) {
        const b = active[j];
        if (a.fixed || b.fixed) continue;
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

  // Disparo de las criaturas a distancia según su bestiario.
  rangedAttack(m, p) {
    const a = Math.atan2(p.y - m.y, p.x - m.x);
    if (m.estilo === 'acido') {
      // Escupidor: glóbulo que cae donde estaba el jugador y deja ácido ardiendo un momento.
      this.hazards.push({ owner: 'enemy', x: p.x + rand(-12, 12), y: p.y + rand(-12, 12), r: 34, t: 0.8, max: 0.8, dmg: m.dmg * 0.8, life: 1.2, dps: m.dmg * 0.35, color: m.shot, kind: 'acid' });
    } else if (m.estilo === 'abanico') {
      // Sirena: tres gotas en abanico, más lentas y débiles.
      for (const off of [-0.26, 0, 0.26]) {
        this.projectiles.push({ x: m.x, y: m.y, vx: Math.cos(a + off) * 250, vy: Math.sin(a + off) * 250, r: 5, dmg: m.dmg * 0.45, life: 2.2, owner: 'enemy', src: m, color: m.shot });
      }
    } else {
      this.projectiles.push({ x: m.x, y: m.y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 6, dmg: m.dmg, life: 2, owner: 'enemy', src: m, color: m.shot || '#e8e0a0' });
    }
  }

  monsterStrike(m) {
    const p = this.player;
    m.strikeT = 0.15;
    if (m.estilo === 'embestida') {
      m.dashT = 0.32; m.dashHit = true;
      m.dvx = Math.cos(m.chargeA) * 560; m.dvy = Math.sin(m.chargeA) * 560;
      this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.3, color: '#6a4a32' });
      this.shake = Math.max(this.shake, 3);
      return;
    }
    if (m.estilo === 'salto') {
      const t = 0.16, dist = Math.min(80, (m.leapD || 0) + 10);
      m.dashT = t; m.dashHit = true;
      m.dvx = Math.cos(m.chargeA) * dist / t; m.dvy = Math.sin(m.chargeA) * dist / t;
      return;
    }
    if (m.estilo === 'oleada') {
      // Cangrejo: ola en cono hacia delante.
      const reach = 150, arc = 1.2;
      this.effects.push({ kind: 'slash', x: m.x, y: m.y, a: m.chargeA, arc: arc * 2, r: reach, t: 0.3, max: 0.3, dir: 1, color: '#7ff0e0' });
      const d = Math.sqrt(dist2(p.x, p.y, m.x, m.y));
      let da = Math.atan2(p.y - m.y, p.x - m.x) - m.chargeA;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      if (d < reach + p.r && Math.abs(da) < arc) this.damagePlayer(m.dmg, m, true);
      this.shake = Math.max(this.shake, 4);
      return;
    }
    if (m.estilo === 'barrido') {
      // Ahogado: zarpazo en arco, algo más lento pero de mayor alcance.
      this.effects.push({ kind: 'slash', x: m.x, y: m.y - 6, a: m.chargeA, arc: 1.8, r: m.def.range + m.r + 14, t: 0.18, max: 0.18, dir: 1, color: '#a0fff0' });
      const d = Math.sqrt(dist2(p.x, p.y, m.x, m.y));
      if (d < m.def.range + m.r + p.r + 22) this.damagePlayer(m.dmg, m, true);
      return;
    }
    if (m.def.kind === 'slam') {
      const r = 80;
      this.effects.push({ kind: 'ring', x: m.slamX, y: m.slamY, r, t: 0.3, max: 0.3, color: '#b070ff' });
      if (dist2(p.x, p.y, m.slamX, m.slamY) < (r + p.r) ** 2) this.damagePlayer(m.dmg, m, true);
      this.shake = Math.max(this.shake, 4);
    } else {
      const d = Math.sqrt(dist2(p.x, p.y, m.x, m.y));
      if (d < m.def.range + m.r + p.r + 12) this.damagePlayer(m.dmg, m, true);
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
    if (g.spiralT > 0) {
      // Espiral de la Reina: dos chorros que giran.
      g.spiralT -= dt; g.spiralTick -= dt;
      while (g.spiralTick <= 0) {
        g.spiralTick += 0.07; g.spiralA += 0.32;
        for (const o of [0, Math.PI]) {
          const a = g.spiralA + o;
          this.projectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 8, dmg: g.dmg * 0.5, life: 3, owner: 'enemy', src: g, color: g.shot });
        }
      }
      return;
    }
    if (g.charging > 0) {
      g.charging -= dt;
      this.move(g, g.cvx * dt, g.cvy * dt);
      if (dist2(g.x, g.y, p.x, p.y) < (g.r + p.r) ** 2 && !g.chargeHit) { g.chargeHit = true; this.damagePlayer(g.dmg * 1.5, g, true); }
      return;
    }
    const spd = g.speed * (g.slow > 0 ? 0.6 : 1);
    if (g.atkT <= 0 && !p.dead) {
      g.atkT = g.atkCd * (g.hp < g.maxHp * 0.5 ? 0.75 : 1);
      const moves = g.moves;
      g.move = moves[g.phase++ % moves.length];
      if (g.move === 'slam') { g.windup = 0.9; g.slamX = p.x; g.slamY = p.y; }
      else if (g.move === 'ring' || g.move === 'spiral' || g.move === 'acid' || g.move === 'whirl') { g.windup = 0.5; }
      else if (g.move === 'wave') { g.windup = 0.7; g.waveA = Math.atan2(p.y - g.y, p.x - g.x); }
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
    g.strikeT = 0.15;
    if (g.move === 'slam') {
      const r = 120;
      this.effects.push({ kind: 'ring', x: g.slamX, y: g.slamY, r, t: 0.4, max: 0.4, color: '#ff4030' });
      if (dist2(p.x, p.y, g.slamX, g.slamY) < (r + p.r) ** 2) this.damagePlayer(g.dmg * 2.2, g, true);
      this.shake = 10;
    } else if (g.move === 'ring') {
      const n = 18, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2;
        this.projectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 9, dmg: g.dmg, life: 3, owner: 'enemy', src: g, color: g.shot });
      }
    } else if (g.move === 'spiral') {
      g.spiralT = 1.4; g.spiralTick = 0; g.spiralA = Math.random() * Math.PI * 2;
    } else if (g.move === 'acid') {
      // Lluvia de ácido: uno sobre el jugador y cuatro alrededor.
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2, r = i ? rand(60, 130) : 0;
        this.hazards.push({ owner: 'enemy', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r: 55, t: 1.0, max: 1.0, dmg: g.dmg * 1.6, life: 2, dps: g.dmg * 0.3, color: g.shot, kind: 'acid' });
      }
    } else if (g.move === 'whirl') {
      // Remolinos: uno sobre el jugador y tres cerca.
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2, r = i ? rand(70, 140) : 0;
        this.hazards.push({ owner: 'enemy', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r: 60, t: 1.2, max: 1.2, dmg: g.dmg * 2, color: g.shot, kind: 'whirl' });
      }
    } else if (g.move === 'wave') {
      // Muro de agua hacia el jugador con un hueco para esquivar.
      const n = 13, gap = 2 + ((Math.random() * (n - 5)) | 0), a = g.waveA, nx = -Math.sin(a), ny = Math.cos(a);
      for (let i = 0; i < n; i++) {
        if (i === gap || i === gap + 1) continue;
        const o = (i - (n - 1) / 2) * 26;
        this.projectiles.push({ x: g.x + nx * o, y: g.y + ny * o, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 10, dmg: g.dmg * 1.2, life: 3.2, owner: 'enemy', src: g, color: g.shot });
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
    for (const pr of this.projectiles) this.using(pr.slot, () => this.stepProjectile(pr, dt));
    for (const pr of this.projectiles) if (pr.rocket && pr.life <= 0) this.using(pr.slot, () => this.rocketBoom(pr));
    this.projectiles = this.projectiles.filter((pr) => pr.life > 0);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  }

  stepProjectile(pr, dt) {
    const p = this.player;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    if (this.wallAt(pr.x, pr.y)) { pr.life = 0; return; }
    if (pr.owner === 'player') {
      for (const m of this.monsters) {
        if (m.hp <= 0 || pr.hit.has(m)) continue;
        if (dist2(pr.x, pr.y, m.x, m.y) < (pr.r + m.r) ** 2) {
          if (pr.rocket) { pr.life = 0; break; } // estalla (rocketBoom)
          pr.hit.add(m);
          const hit = this.rollDamage(pr.coef, m, false, pr.kind);
          this.damageMonster(m, hit, { kb: 70, from: { x: pr.x - pr.vx, y: pr.y - pr.vy } });
          if (pr.bolt || pr.bullet) this.gemHit(m);
          if (pr.frost) m.slow = Math.max(m.slow, 1.5);
          if (pr.bolt) {
            if (this.tal('a2') && Math.random() < 0.1 * this.tal('a2')) this.burn(m, hit.amount * 0.3, 3);
            if (this.tal('e2') && !m.guardian) m.slow = Math.max(m.slow, 1.5);
            if (this.tal('e2') && m.guardian) m.slow = Math.max(m.slow, 0.6);
          }
          // Saetas errantes (v6): rebota hacia otra criatura cercana.
          if (pr.bounce > 0 && !pr.pierce) {
            let nb = null, bd = 260 * 260;
            for (const o of this.monsters) {
              if (o.hp <= 0 || pr.hit.has(o)) continue;
              const dd = dist2(o.x, o.y, pr.x, pr.y);
              if (dd < bd) { bd = dd; nb = o; }
            }
            if (nb) {
              pr.bounce--;
              const sp = Math.hypot(pr.vx, pr.vy), ba = Math.atan2(nb.y - pr.y, nb.x - pr.x);
              pr.vx = Math.cos(ba) * sp; pr.vy = Math.sin(ba) * sp; pr.life = 0.6;
              break;
            }
          }
          if (!pr.pierce) { pr.life = 0; break; }
        }
      }
    } else if (!p.dead && dist2(pr.x, pr.y, p.x, p.y) < (pr.r + p.r) ** 2) {
      this.damagePlayer(pr.dmg, pr.src, false, 'proj');
      pr.life = 0;
    }
  }

  updateHazards(dt) {
    for (const h of this.hazards) this.using(h.slot, () => this.stepHazard(h, dt));
    this.hazards = this.hazards.filter((h) => !h.dead);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  }

  stepHazard(h, dt) {
    const p = this.player;
    if (h.t > 0) {
      h.t -= dt;
      if (h.t <= 0) {
        if (h.druid) { this.druidErupt(h); return; }
        if (h.ult) { this.ultErupt(h); return; }
        if (h.pit) { if (h.kind === 'grasp') this.graspErupt(h); else this.summonBones(h.x, h.y); return; }
        if (h.owner === 'player') {
          for (const m of this.monsters) {
            if (dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.damageMonster(m, this.rollDamage(h.coef, m, h.area), { kb: 200, from: h });
          }
          this.shake = Math.max(this.shake, 5);
          if (h.kind === 'meteor') h.fxDone = this.fx(h.small ? 'comet' : 'fire', h.x, h.y, h.r, 0.55);
          // Suelo calcinado (a3)
          if (h.kind === 'meteor' && this.tal('a3')) {
            this.hazards.push({ owner: 'player', x: h.x, y: h.y, r: h.r * 0.8, t: 0, max: 1, life: 3, ground: true, coef: h.coef * 0.15, tick: 0, color: '#ff5a20' });
          }
        } else if (h.dmg && dist2(p.x, p.y, h.x, h.y) < (h.r + p.r) ** 2) {
          this.damagePlayer(h.dmg, null);
        }
        if (h.fx) h.fxDone = this.fx(h.fx, h.x, h.y, h.r, 0.5);
        if (!h.fxDone) this.effects.push({ kind: 'ring', x: h.x, y: h.y, r: h.r, t: 0.3, max: 0.3, color: h.color });
        // Rayo con sprite (anclado abajo) o dibujado.
        const bs = h.boltFx && SPR.fx && SPR.fx[h.boltFx];
        if (bs) this.effects.push({ kind: 'fx', name: h.boltFx, x: h.x, y: h.y, scale: 3.5, dy: -(bs.h * 3.5) / 2 + 6, t: 0.35, max: 0.35, add: true });
        else if (h.bolt) this.effects.push({ kind: 'bolt', x: h.x, y: h.y, t: 0.3, max: 0.3, cols: h.bolt });
        if (!h.life) h.dead = true;
      }
      return;
    }
    if (h.life) {
      h.life -= dt;
      if (h.life <= 0) {
        h.dead = true;
        if (h.druid) this.druidHazardEnd(h);
        if (h.ult) this.ultHazardEnd(h);
        // Detonación final (m6)
        if (h.barrage && this.tal('m6')) {
          for (const m of this.monsters) if (dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.damageMonster(m, this.rollDamage(3, m, true), { kb: 160, from: h });
          this.fx('fire', h.x, h.y, h.r, 0.45);
          this.shake = Math.max(this.shake, 6);
        }
      } else if (h.druid) this.druidHazard(h, dt);
      else if (h.ult) this.ultHazard(h, dt);
      else if (h.venom) {
        // Nube de veneno (Esmeralda): las nubes que se pisan entre sí no suman daño.
        for (const m of this.monsters) {
          if (m.hp <= 0 || (m.venomT || 0) > this.elapsed || dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
          m.venomT = this.elapsed + 0.5;
          this.damageMonster(m, this.rollDamage(h.coef * 0.5, m, true), { kb: 0, from: h });
        }
      } else if (h.vortex) {
        // Vórtice (Amatista): arrastra hacia el centro y daña cada 0.5 s. Los jefes y lo que está fijo no se mueven.
        h.tick -= dt;
        const hurt = h.tick <= 0;
        if (hurt) h.tick = 0.5;
        for (const m of this.monsters) {
          const d = Math.hypot(h.x - m.x, h.y - m.y);
          if (m.hp <= 0 || d > h.r + m.r) continue;
          if (!m.guardian && !m.fixed && !m.invuln && d > 12) {
            const s = Math.min(d, (m.elite === 'rare' ? 110 : 230) * dt) / d;
            this.move(m, (h.x - m.x) * s, (h.y - m.y) * s);
          }
          if (hurt) this.damageMonster(m, this.rollDamage(0.5, m, true), { kb: 0, from: h });
        }
      } else if (h.holy) {
        // Suelo consagrado: daña y ralentiza cada 0.5 s.
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.5;
          for (const m of this.monsters) {
            if (dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
            this.damageMonster(m, this.rollDamage(h.coef, m, true, 'melee'), { kb: 0, from: h, quiet: Math.random() < 0.5 });
            m.slow = Math.max(m.slow, 0.7);
          }
        }
      } else if (h.barrage) {
        // Lluvia de balas: golpea todo el círculo cada 0.25 s.
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.25;
          for (const m of this.monsters) {
            if (dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
            const slowBonus = m.slow > 0 ? 1 + 0.06 * this.tal('m5') : 1;
            this.damageMonster(m, this.rollDamage(h.coef * slowBonus, m, true), { kb: 20, from: h, quiet: Math.random() < 0.5 });
            if (this.tal('m3')) m.vuln = 3;
            if (this.tal('m5')) m.slow = Math.max(m.slow, 0.6);
          }
          for (let k = 0; k < 3; k++) {
            const ia = Math.random() * Math.PI * 2, id = Math.sqrt(Math.random()) * h.r * 0.9;
            this.fx('impact', h.x + Math.cos(ia) * id, h.y + Math.sin(ia) * id, 12, 0.25);
          }
        }
      } else if (h.ground) {
        h.tick -= dt;
        if (h.tick <= 0) {
          h.tick = 0.5;
          for (const m of this.monsters) {
            if (dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.burn(m, this.rollDamage(h.coef, m, true).amount, 1);
          }
        }
      } else if (h.dps && dist2(p.x, p.y, h.x, h.y) < (h.r + p.r * 0.5) ** 2) this.damagePlayer(h.dps * dt, null, false, 'dot');
    }
  }

  updateDrops(dt) {
    const p = this.player;
    if (p.dead) return;
    for (const d of this.drops) {
      d.bob += dt * 4;
      const r = d.kind === 'item' ? 45 : d.kind === 'gold' || d.kind === 'orb' || d.kind === 'rough' || d.kind === 'map' || d.kind === 'tablet' || d.kind === 'egg' || d.kind === 'gem' ? 80 : 55;
      if (dist2(p.x, p.y, d.x, d.y) < r * r) this.collect(d);
    }
    this.drops = this.drops.filter((d) => !d.taken);
  }
  collect(d) {
    const p = this.player;
    d.taken = true;
    if (d.kind === 'gold') {
      this.gold += d.amount;
      this.text(p.x + rand(-10, 10), p.y - 34, `+${fmt(d.amount)} oro`, '#ffd23a', 12);
    } else if (d.kind === 'rough') {
      this.rough += d.amount;
      this.text(p.x + rand(-10, 10), p.y - 34, `+${d.amount} gema${d.amount > 1 ? 's' : ''}`, '#90d0ff', 13);
    } else if (d.kind === 'orb') {
      this.orbs.push(d.q);
      this.text(p.x + rand(-10, 10), p.y - 40, `+1 ${ORBS[d.q].name}`, ORBS[d.q].color, 13);
    } else if (d.kind === 'map') {
      this.maps.push(d.t);
      this.onMessage(`Mapa del Atlas · T${d.t}`, '#e0b8ff');
    } else if (d.kind === 'egg') {
      this.eggs.push(d.egg);
      this.onMessage(`¡Huevo de ${PETS[d.egg.sp].name}!`, PETS[d.egg.sp].color);
    } else if (d.kind === 'gem') {
      this.gemLoot.push(d.gem);
      this.onMessage(gemName(d.gem), GEMS[d.gem.id].color);
    } else if (d.kind === 'tablet') {
      this.tablets.push(d.id);
      this.onMessage(d.name, d.color);
    } else if (d.kind === 'globe') {
      const heal = p.maxHp * 0.25 * (this.petIs('wisp') ? PET_NUM.globe : 1);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.text(p.x, p.y - 30, `+${fmt(heal)}`, '#50ff70', 15);
    } else {
      this.loot.push(d.item);
      this.onLoot(d.item);
    }
  }

  // ---------- Mascota ----------
  // ¿Acompaña esta especie con su habilidad? En la Horda solo hace compañía.
  petIs(sp) { return !!this.pet && this.pet.sp === sp && !this.horde; }
  updatePet(dt) {
    const p = this.player, P = PET_NUM;
    let goal = null;
    this.petT -= dt;
    if (this.petIs('cuervo') && !p.dead && this.pet.x !== null) {
      // El Cuervo vuela al oro o a la esencia más cercana (esencias, solo si falta vida).
      let bd = P.fetch * P.fetch;
      for (const d of this.drops) {
        if (d.kind !== 'gold' && !(d.kind === 'globe' && p.hp < p.maxHp * 0.95)) continue;
        if (dist2(d.x, d.y, p.x, p.y) > P.fetch * P.fetch) continue;
        const q = dist2(d.x, d.y, this.pet.x, this.pet.y);
        if (q < bd) { bd = q; goal = d; }
      }
      if (goal && bd < 30 * 30) { this.collect(goal); this.drops = this.drops.filter((d) => !d.taken); goal = null; }
    } else if (this.petIs('gargola') && !p.dead && this.petT <= 0 && this.state !== 'complete') {
      this.petT = P.shieldEvery;
      p.shield = Math.max(p.shield, p.maxHp * P.shield); p.shieldT = Math.max(p.shieldT, P.shieldTime);
      this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 46, t: 0.4, max: 0.4, color: PETS.gargola.color });
    } else if (this.petIs('lince') && this.petT <= 0) { this.petT = 0.6; this.trail = this.trailTo(this.guardian || this.boss); }
    this.pet.update(dt, p, goal);
  }
  // Primeras casillas del camino más corto del jugador a un jefe.
  trailTo(g) {
    const p = this.player;
    if (!g || g.hp <= 0 || p.dead || dist2(g.x, g.y, p.x, p.y) < (TILE * 6) ** 2) return [];
    const at = (o) => Math.floor(o.y / TILE) * MAP_W + Math.floor(o.x / TILE), from = at(p), G = this.map.grid;
    const d = new Int32Array(G.length).fill(-1), q = [at(g)];
    d[q[0]] = 0;
    for (let h = 0; h < q.length && d[from] < 0; h++) for (const n of [q[h] - 1, q[h] + 1, q[h] - MAP_W, q[h] + MAP_W]) if (n >= 0 && n < G.length && !G[n] && d[n] < 0) { d[n] = d[q[h]] + 1; q.push(n); }
    if (d[from] < 0) return [];
    const out = [];
    for (let c = from; out.length < 12 && d[c] > 0;) {
      // En diagonal si las dos casillas de al lado están libres; si no, recto.
      let best = c;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const n = c + dx + dy * MAP_W;
        if (d[n] >= 0 && d[n] < d[best] && !G[c + dx] && !G[c + dy * MAP_W]) best = n;
      }
      if (best === c) break;
      c = best;
      out.push({ x: (c % MAP_W + 0.5) * TILE, y: (Math.floor(c / MAP_W) + 0.5) * TILE });
    }
    return out;
  }
  // Huellas de luz del Lince: se encienden una tras otra hacia el jefe.
  renderTrail(ctx, now) {
    if (!this.trail || !this.petIs('lince') || this.state === 'complete') return;
    ctx.save();
    ctx.fillStyle = PETS.lince.color;
    this.trail.forEach((o, i) => {
      const q = this.trail[i + 1] || o, r = this.trail[i - 1] || this.player, a = Math.atan2(q.y - r.y, q.x - r.x), s = i % 2 ? 6 : -6;
      if (!i) return;
      ctx.globalAlpha = (0.25 + 0.55 * Math.max(0, Math.sin(now * 5 - i * 0.8))) * (1 - i / 14);
      ctx.save();
      ctx.translate(Math.round(o.x - Math.sin(a) * s), Math.round(o.y + Math.cos(a) * s)); ctx.rotate(a);
      ctx.fillRect(-6, -4, 8, 8);
      for (const y of [-7, -2, 3]) ctx.fillRect(4, y, 4, 4);
      ctx.restore();
    });
    ctx.restore();
  }

  text(x, y, text, color, size) {
    if (this.texts.length > 120) this.texts.shift();
    this.texts.push({ x, y, text, color, size, life: 0.9, max: 0.9, vy: -70, vx: rand(-25, 25) });
  }

  reveal() {
    const p = this.player;
    const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE), R = this.petIs('cuervo') ? PET_NUM.reveal : 9;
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
  // Dibuja un sprite escalado, anclado por los pies en (x, y).
  drawSprite(ctx, set, frame, x, y, scale, flip, mode, sx = 1, sy = 1, rot = 0) {
    const src = mode === 'white' ? set.white : mode === 'ice' ? set.ice : flip ? set.flipped : set.frames;
    const f = src[frame];
    const w = set.w * scale, h = set.h * scale;
    if (sx === 1 && sy === 1 && !rot) {
      if ((mode === 'white' || mode === 'ice') && flip) {
        ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1);
        ctx.drawImage(f, Math.round(-w / 2), Math.round(y - h), w, h); ctx.restore();
      } else ctx.drawImage(f, Math.round(x - w / 2), Math.round(y - h), w, h);
      return;
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    ctx.scale(sx * ((mode === 'white' || mode === 'ice') && flip ? -1 : 1), sy);
    ctx.drawImage(f, -w / 2, -h, w, h);
    ctx.restore();
  }
  spriteFor(m, now, moving = false) {
    if (m.sprScale) return { set: SPR[m.spr], scale: m.sprScale };
    const base = m.spr;
    let name = base;
    if (!m.guardian) {
      if (m.elite === 'champion') name = base + '_marcado';
      else if (m.elite === 'rare') name = base + '_jefe';
    }
    const defR = m.guardian ? 24 : m.def.radius;
    const A = SPR.manim && (SPR.manim[name] || SPR.manim[base]);
    if (A) return this.mobAnim(m, A, now, moving, defR);
    const set = SPR[name] || SPR[base];
    const scale = Math.max(2, Math.round((m.guardian ? 4 : 3) * (m.r / defR) * 2) / 2);
    return { set, scale };
  }
  // Criaturas pintadas con Codixel (tools/mobs): reposo, paso y golpe dibujados cuadro a cuadro.
  // Preparar el golpe recorre los dos primeros cuadros del ataque; al golpear, los dos últimos.
  // Los jefes conjuran (cast) en los golpes a distancia.
  mobAnim(m, A, now, moving, defR) {
    const scale = Math.max(1.5, Math.round(MOB_SCALE * (m.r / defR) * 4) / 4);
    if (now === undefined) return { set: A.idle, scale, frame: 0 };
    const t = now + (m.seed || 0) * 3.1;
    const cast = m.guardian && A.cast && m.windup > 0 && !STRIKES.has(m.move);
    if (cast) return { set: A.cast, scale, frame: Math.floor(t * 8) % A.cast.frames.length };
    if (m.strikeT > 0) return { set: A.attack, scale, frame: m.strikeT > 0.075 ? 2 : 3 };
    if (m.windup > 0) {
      const tot = m.windTot && m.windTot >= m.windup ? m.windTot : (m.windTot = m.windup);
      return { set: A.attack, scale, frame: m.windup > tot * 0.5 ? 0 : 1 };
    }
    m.windTot = 0;
    if (m.frozen > 0) return { set: A.idle, scale, frame: 0 };
    // Se considera que camina un rato después de moverse, para no alternar paso y reposo a saltos.
    if (moving) m.walkT = now;
    if (m.walkT !== undefined && now - m.walkT < 0.2) {
      const fps = Math.max(6, Math.min(14, m.speed / 9));
      return { set: A.walk, scale, frame: Math.floor(t * fps) % A.walk.frames.length, sy: 1 };
    }
    return { set: A.idle, scale, frame: Math.floor(t * 5) % A.idle.frames.length, sy: 1 + Math.sin(now * 3 + (m.seed || 0)) * 0.015 };
  }
  shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Baldosas visibles; devuelve las posiciones de las antorchas.
  renderFloor(ctx, camX, camY, W, H, now) {
    const T = SPR.tiles;
    // Suelo de losas, cara de ladrillo en muros con suelo debajo, roca oscura en el resto.
    const tx0 = Math.max(0, Math.floor(camX / TILE)), ty0 = Math.max(0, Math.floor(camY / TILE));
    const tx1 = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE)), ty1 = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE));
    const g = this.map.grid, sh = this.map.shade;
    const torches = [];
    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const i = ty * MAP_W + tx;
        const s = sh[i];
        const X = tx * TILE, Y = ty * TILE;
        if (g[i]) {
          const floorBelow = ty + 1 < MAP_H && !g[i + MAP_W];
          if (floorBelow) {
            ctx.drawImage(T.face[s % 6], X, Y, TILE, TILE);
            if (s % 11 === 0) torches.push([X + TILE / 2, Y + TILE / 2]);
          } else ctx.drawImage(T.top[s % 6], X, Y, TILE, TILE);
        } else {
          ctx.drawImage(T.floor[s % 6], X, Y, TILE, TILE);
          if (ty > 0 && g[i - MAP_W]) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(X, Y, TILE, 8); }
          if (s === 255) this.drawSprite(ctx, SPR.skull, 0, X + 20, Y + 28, 3, s & 1);
          else if (s > 251) this.drawSprite(ctx, SPR.bones, 0, X + 20, Y + 26, 3, s & 1);
          else if (s === 0) this.drawSprite(ctx, SPR.candle, 0, X + 20, Y + 30, 3, false);
        }
      }
    }
    return torches;
  }

  render(ctx, W, H, minimap, zoom = 1) {
    const p = this.player;
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    const camX = Math.round(this.camX - W / 2 + sx), camY = Math.round(this.camY - H / 2 + sy);
    this.cam = { x: camX, y: camY };
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(-camX, -camY);
    const now = performance.now() / 1000;

    const torches = this.renderFloor(ctx, camX, camY, W, H, now);
    this.renderUnder(ctx, now);
    this.renderTrail(ctx, now);
    if (!this.arena) for (const [x, y] of torches) this.drawSprite(ctx, SPR.torch, 0, x, y + 6, 3, false);

    // Peligros en el suelo
    for (const h of this.hazards) {
      ctx.save();
      if (h.druid) this.renderDruidGround(ctx, h, now);
      else if (h.ult) this.renderUltGround(ctx, h, now);
      else if (h.pit) this.renderPit(ctx, h, now);
      else if (h.t > 0) {
        const k = 1 - h.t / h.max;
        ctx.strokeStyle = h.color; ctx.lineWidth = 3; ctx.globalAlpha = 0.85;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.25; ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * k, 0, Math.PI * 2); ctx.fill();
        if (h.kind === 'meteor') {
          ctx.globalAlpha = 1;
          const mx = h.x - 80 * (1 - k), my = h.y - 240 * (1 - k);
          const ms = SPR.fx && SPR.fx.meteor;
          if (ms) {
            const sc = h.small ? 2 : 3, f = ms.frames[Math.floor(now * 14) % ms.frames.length];
            ctx.drawImage(f, Math.round(mx - ms.w * sc / 2), Math.round(my - (ms.h - 6) * sc), ms.w * sc, ms.h * sc);
          } else {
            ctx.fillStyle = '#ff8a2a'; ctx.fillRect(Math.round(mx) - 9, Math.round(my) - 9, 18, 18);
            ctx.fillStyle = '#ffe080'; ctx.fillRect(Math.round(mx) - 5, Math.round(my) - 5, 10, 10);
          }
        }
      } else if (h.pool) {
        this.renderPool(ctx, h, now);
      } else if (h.venom) {
        ctx.globalAlpha = Math.min(0.8, h.life * 0.8);
        if (!drawFx(ctx, 'venom', Math.floor(now * 9 + h.x) % 6, h.x, h.y, h.r / 18)) { ctx.fillStyle = h.color; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.8, 0, Math.PI * 2); ctx.fill(); }
      } else if (h.vortex) {
        // Vórtice: disco oscuro y tres brazos de píxeles que caen en espiral hacia el centro.
        const fade = Math.min(1, h.life / 0.35, (h.max - h.life) / 0.2 + 0.2);
        ctx.globalAlpha = 0.4 * fade; ctx.fillStyle = '#1a0830';
        ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.8, h.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 48; k++) {
          const u = (k / 48 + now * 0.55) % 1, a = (k % 3) * 2.094 + u * 5 + now * 3, d = h.r * (1 - u), s = 3 + Math.round((1 - u) * 5);
          ctx.globalAlpha = fade * Math.min(1, u * 3); ctx.fillStyle = k % 4 ? '#a050ff' : '#e0b0ff';
          ctx.fillRect(Math.round(h.x + Math.cos(a) * d) - s / 2, Math.round(h.y + Math.sin(a) * d * 0.75) - s / 2, s, s);
        }
        ctx.globalAlpha = fade; ctx.fillStyle = '#08020f';
        ctx.beginPath(); ctx.ellipse(h.x, h.y, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      } else if (h.holy) {
        // Suelo consagrado: círculo dorado con un anillo de runas que gira.
        const fade = Math.min(1, h.life / 0.5);
        ctx.globalAlpha = 0.16 * fade; ctx.fillStyle = '#ffd060';
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.75 * fade; ctx.strokeStyle = '#ffe080'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.62, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff0b0';
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * Math.PI * 2 + now * 0.8, rx = h.x + Math.cos(a) * h.r * 0.81, ry = h.y + Math.sin(a) * h.r * 0.81;
          ctx.fillRect(Math.round(rx) - 2, Math.round(ry) - (k % 2 ? 4 : 2), 4, k % 2 ? 8 : 4);
        }
        for (let k = 0; k < 6; k++) {
          const ph = (now * 0.9 + k / 6) % 1, a = k * 2.1, d = h.r * (0.2 + 0.6 * ((k * 0.37) % 1));
          ctx.globalAlpha = (1 - ph) * 0.9 * fade;
          ctx.fillRect(Math.round(h.x + Math.cos(a) * d) - 1, Math.round(h.y + Math.sin(a) * d - ph * 40) - 1, 3, 3);
        }
        ctx.globalAlpha = 1;
      } else if (h.barrage) {
        // Círculo de la lluvia y balas que caen.
        ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffd040';
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffd040'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -now * 40;
        ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        for (let k = 0; k < 10; k++) {
          const ph = (now * 3.2 + k * 0.37) % 1, ia = k * 2.39996 + Math.floor(now * 3.2 + k * 0.37) * 1.7, id = Math.sqrt(((k * 0.618) % 1)) * h.r * 0.9;
          const bx = Math.round(h.x + Math.cos(ia) * id), by = Math.round(h.y + Math.sin(ia) * id - (1 - ph) * 90);
          ctx.fillStyle = '#fff0a0'; ctx.fillRect(bx - 1, by - 9, 3, 9);
          ctx.fillStyle = '#ffb030'; ctx.fillRect(bx - 1, by - 15, 3, 6);
        }
      } else if (h.life && SPR.fx && SPR.fx.flame) {
        // Suelo ardiendo: brasas y llamas de Codixel repartidas por el área.
        const fs = SPR.fx.flame, n = Math.max(3, Math.round(h.r / 18));
        ctx.globalAlpha = Math.min(0.35, h.life * 0.3); ctx.fillStyle = h.color;
        ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.85, h.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.min(1, h.life * 1.5);
        for (let i = 0; i < n; i++) {
          const a = i * 2.39996 + (h.x % 7), d = h.r * 0.62 * Math.sqrt((i + 0.5) / n);
          const fxp = h.x + Math.cos(a) * d, fyp = h.y + Math.sin(a) * d * 0.7;
          const f = fs.frames[Math.floor(now * 12 + i * 2) % fs.frames.length];
          ctx.drawImage(f, Math.round(fxp - fs.w * 1.25), Math.round(fyp - fs.h * 2.5), fs.w * 2.5, fs.h * 2.5);
        }
      } else if (h.life) {
        ctx.globalAlpha = Math.min(0.6, h.life * 0.4); ctx.fillStyle = h.color;
        const r = h.r;
        ctx.fillRect(Math.round(h.x - r * 0.7), Math.round(h.y - r * 0.5), Math.round(r * 1.4), Math.round(r));
        ctx.fillStyle = '#ffd060'; ctx.globalAlpha *= 0.6;
        ctx.fillRect(Math.round(h.x - 3 + Math.sin(now * 9 + h.x) * 4), Math.round(h.y - 3), 6, 6);
      }
      ctx.restore();
    }

    this.renderNight(ctx, now);

    // Altares
    for (const py of this.pylons) {
      const set = SPR.altars[py.type];
      ctx.save();
      ctx.globalAlpha = py.used ? 0.35 : 1;
      this.shadow(ctx, py.x, py.y + 2, 18);
      this.drawSprite(ctx, set, 0, py.x, py.y + 4 - (py.used ? 0 : Math.round(Math.sin(now * 3) * 1) * 3), 4, false);
      ctx.restore();
    }

    // Botín en el suelo
    for (const d of this.drops) {
      if (d.kind === 'gold') {
        this.drawSprite(ctx, SPR.gold, 0, d.x, d.y, 3, false);
        if (Math.sin(d.bob * 1.5) > 0.9) { ctx.fillStyle = '#fff8c0'; ctx.fillRect(Math.round(d.x) + 3, Math.round(d.y) - 14, 3, 3); }
      } else if (d.kind === 'rough') {
        // Gema en bruto (Horda): flota sobre un halo azul.
        const y = d.y + 6 + Math.round(Math.sin(d.bob) * 3), big = d.amount > 1;
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.15 * Math.sin(d.bob * 1.7); ctx.fillStyle = '#3a7ae0';
        ctx.beginPath(); ctx.ellipse(d.x, d.y + 8, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (SPR.hd && SPR.hd.gema) this.drawSprite(ctx, SPR.hd.gema, 0, d.x, y, big ? 4 : 3, false);
        else { ctx.fillStyle = '#3a7ae0'; ctx.fillRect(d.x - 6, y - 12, 12, 12); }
      } else if (d.kind === 'map' || d.kind === 'tablet' || d.kind === 'egg' || d.kind === 'gem') {
        // Mapa o tabla del Atlas, huevo o gema: flota bajo un haz de su color.
        const isMap = d.kind === 'map', egg = d.kind === 'egg' && PETS[d.egg.sp], gem = d.kind === 'gem' && d.gem, col = isMap ? '#a050ff' : egg ? egg.color : gem ? GEMS[gem.id].color : d.color;
        const tag = isMap ? `Mapa T${d.t}` : egg ? `Huevo de ${egg.name}` : gem ? gemName(gem) : d.name, tile = gem && gemTile(gem), art = SPR.cp && SPR.cp[isMap ? 'mapa' : egg ? `huevo_${d.egg.sp}` : `tabla_${d.id}`];
        const grd = ctx.createLinearGradient(d.x, d.y - 160, d.x, d.y);
        grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, `${col}aa`);
        ctx.fillStyle = grd; ctx.fillRect(d.x - 6, d.y - 160, 12, 160);
        if (tile) ctx.drawImage(tile, Math.round(d.x - 18), Math.round(d.y - 22 + Math.sin(d.bob) * 3), 36, 36);
        else if (art) this.drawSprite(ctx, art, 0, d.x, d.y + 12 + Math.round(Math.sin(d.bob) * 3), 2, false);
        else { ctx.fillStyle = '#e6d2a2'; ctx.fillRect(d.x - 10, d.y - 10, 20, 20); }
        ctx.font = '12px "Pixelify Sans", system-ui'; ctx.textAlign = 'center';
        ctx.fillStyle = '#000'; ctx.fillText(tag, d.x + 1, d.y - 35);
        ctx.fillStyle = isMap ? '#e0b8ff' : col; ctx.fillText(tag, d.x, d.y - 36);
      } else if (d.kind === 'globe') {
        this.drawSprite(ctx, SPR.globe, 0, d.x, d.y - Math.round(Math.sin(d.bob)) * 3, 3, false);
      } else if (d.kind === 'orb') {
        // Susurro: flota, late y deja un halo de su color.
        const O = ORBS[d.q], t = orbTile(d.q), y = Math.round(d.y - 14 - Math.sin(d.bob) * 4);
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.15 * Math.sin(d.bob * 1.7);
        ctx.fillStyle = O.color;
        ctx.beginPath(); ctx.ellipse(d.x, d.y + 4, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (t) {
          const s = 40 + Math.round(Math.sin(d.bob * 1.7) * 2);
          ctx.drawImage(t, Math.round(d.x - s / 2), Math.round(y - s / 2), s, s);
        } else {
          ctx.fillStyle = O.color; ctx.beginPath(); ctx.arc(d.x, y, 8, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        const R = RARITY[d.item.rarity];
        if (isPrized(d.item.rarity)) {
          const grd = ctx.createLinearGradient(d.x, d.y - 160, d.x, d.y);
          grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, R.color + 'aa');
          ctx.fillStyle = grd; ctx.fillRect(d.x - 6, d.y - 160, 12, 160);
        }
        const tile = itemTileOf(d.item);
        if (tile) ctx.drawImage(tile, Math.round(d.x - 20), Math.round(d.y - 20), 40, 40);
        else {
          ctx.fillStyle = '#000'; ctx.fillRect(d.x - 7, d.y - 7, 14, 14);
          ctx.fillStyle = R.color; ctx.fillRect(d.x - 5, d.y - 5, 10, 10);
          ctx.fillStyle = '#fff'; ctx.fillRect(d.x - 5, d.y - 5, 3, 3);
        }
        ctx.font = '12px "Pixelify Sans", system-ui'; ctx.textAlign = 'center';
        const ny = tile ? d.y - 24 : d.y - 12;
        ctx.fillStyle = '#000'; ctx.fillText(d.item.name, d.x + 1, ny + 1);
        ctx.fillStyle = R.color; ctx.fillText(d.item.name, d.x, ny);
      }
    }

    // Sombra del set Viento: silueta quieta que se apaga en su último segundo.
    if (this.shade) {
      const s = this.shade, A = SPR.anim && SPR.anim[sprName(this.cls)];
      ctx.save();
      ctx.globalAlpha = 0.25; ctx.fillStyle = SETS.viento.color;
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 9, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = Math.min(1, s.t) * (0.55 + 0.1 * Math.sin(now * 6));
      if (A) this.drawSprite(ctx, A.idle, 0, s.x, s.y + 15, CLASS_SCALE, s.flip, 'ice');
      else this.drawSprite(ctx, SPR[sprName(this.cls)], 1, s.x, s.y + 12, 3, s.flip, 'ice');
      ctx.restore();
    }

    // Entidades ordenadas por profundidad (y)
    const ents = [];
    for (const m of this.monsters) {
      if (m.hidden || m.x < camX - 100 || m.x > camX + W + 100 || m.y < camY - 140 || m.y > camY + H + 100) continue;
      ents.push(m);
    }
    // Decorado con volumen (Horda): se ordena con las criaturas para poder pasar por detrás.
    for (const o of this.props || []) if (o.x > camX - 80 && o.x < camX + W + 80 && o.y > camY - 20 && o.y < camY + H + 120) ents.push(o);
    for (const s of this.minions) ents.push(s);
    for (const h of this.hazards) if ((h.kind === 'grasp' || h.druid === 'rock') && h.t <= 0 || (h.ult && h.ult !== 'astro')) ents.push(h);
    ents.push(p);
    if (this.pet && this.pet.x !== null) ents.push(this.pet);
    ents.sort((a, b) => a.y - b.y);

    // Cadáveres debajo de los vivos
    for (const e of this.effects) {
      if (e.kind !== 'corpse') continue;
      const k = 1 - e.t / e.max;
      const fall = Math.min(1, k / 0.35);
      ctx.save();
      ctx.globalAlpha = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
      this.drawSprite(ctx, e.set, 0, e.x, e.y + k * 6, e.scale, e.flip, null, 1, 1, (e.flip ? -1 : 1) * fall * fall * (Math.PI / 2));
      ctx.restore();
    }

    for (const e of ents) {
      if (e === p) { if (this.gate) drawGate(ctx, this.gate.x, this.gate.y, now, this.gate.t / PORTAL.cast); this.renderPlayer(ctx, now); continue; }
      if (e.isPet) { e.render(ctx); continue; }
      if (e.prop) { this.renderProp(ctx, e); continue; }
      if (e.minion) { this.renderMinion(ctx, e, now); continue; }
      if (e.kind === 'grasp') { this.renderHand(ctx, e); continue; }
      if (e.ult) { this.renderUltBody(ctx, e, now); continue; }
      if (e.druid) { this.renderRock(ctx, e); continue; }
      const m = e;
      ctx.save();
      // Telegrafía de golpes
      if (m.windup > 0 && (m.estilo === 'embestida' || m.estilo === 'oleada' || (m.guardian && m.move === 'wave'))) {
        // Embestida (línea), oleada (cono) y muro de agua (franja).
        ctx.fillStyle = 'rgba(255,60,40,0.18)';
        ctx.strokeStyle = 'rgba(255,80,50,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        const a = m.guardian ? m.waveA : m.chargeA;
        ctx.save();
        ctx.translate(m.x, m.y); ctx.rotate(a);
        if (m.estilo === 'oleada' && !m.guardian) {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 150, -1.2, 1.2); ctx.closePath();
        } else {
          const len = m.guardian ? 260 : 180, w = m.guardian ? 170 : m.r + 14;
          ctx.beginPath(); ctx.rect(0, -w, len, w * 2);
        }
        ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      } else if (m.windup > 0 && (m.def.kind === 'slam' || m.guardian)) {
        ctx.fillStyle = 'rgba(255,60,40,0.18)';
        ctx.strokeStyle = 'rgba(255,80,50,0.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        let r = 80, x = m.slamX, y = m.slamY;
        if (m.guardian) {
          if (m.move === 'slam') r = 120;
          else if (m.move === 'ring') { r = 60; x = m.x; y = m.y; }
          else { r = 0; }
        }
        if (r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      // Aura de élite
      if (m.elite === 'champion' || m.elite === 'rare' || m.guardian) {
        const c = m.guardian ? '#ff3020' : m.elite === 'rare' ? '#f2e04a' : '#6a8cff';
        ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.globalAlpha = 0.6 + Math.sin(now * 5) * 0.2;
        ctx.beginPath(); ctx.ellipse(m.x, m.y + m.r * 0.55, m.r * 1.25, m.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      this.shadow(ctx, m.x, m.y + m.r * 0.55, m.r * 1.05);
      // Sprite con animación procedimental: rebote al caminar, respiración, agacharse antes de golpear,
      // estocada al golpear y aplastamiento al recibir daño.
      const moving = m.px !== undefined && (Math.abs(m.px - m.x) + Math.abs(m.py - m.y)) > 0.15 && !(m.kx || m.ky);
      const look = this.spriteFor(m, now, moving), { set, scale } = look;
      m.px = m.x; m.py = m.y;
      const ph = now * (m.speed / 9) + m.seed;
      // Un jefe con animaciones propias elige su fotograma y su orientación.
      const frame = look.frame !== undefined ? look.frame : moving && m.frozen <= 0 ? Math.floor(ph / 1.6) % set.frames.length : 0;
      const flip = look.flip !== undefined ? look.flip : p.x < m.x;
      let fx = m.x, feet = m.y + m.r * 0.6, sx = 1, sy = 1, rot = 0;
      if (m.frozen <= 0) {
        if (look.frame !== undefined) {
          // Movimiento continuo del jefe (flotar, respirar, inclinarse), sin saltos de píxel.
          if (look.hover) feet -= look.hover;
          if (look.rot) rot = look.rot;
          if (look.sy) { sy = look.sy; sx = 2 - look.sy; }
        }
        else if (moving) { feet -= Math.abs(Math.sin(ph)) * scale * 1.2; rot = Math.sin(ph) * 0.06; }
        else { sy = 1 + Math.sin(now * 3 + m.seed) * 0.03; sx = 2 - sy; }
        if (m.windup > 0 && look.frame === undefined) { sx *= 1.08; sy *= 0.9; rot = (flip ? 0.12 : -0.12); }
        if (m.strikeT > 0) {
          const k = m.strikeT / 0.15, ang = Math.atan2(p.y - m.y, p.x - m.x);
          fx += Math.cos(ang) * 10 * k; feet += Math.sin(ang) * 10 * k; rot = (flip ? -0.15 : 0.15) * k;
        }
      }
      if (m.hitT > 0) { const k = m.hitT / 0.15; sx *= 1 + 0.16 * k; sy *= 1 - 0.14 * k; }
      this.drawSprite(ctx, set, frame, fx, feet, scale, flip, null, sx, sy, rot);
      if (m.flash > 0) { ctx.globalAlpha = Math.min(1, m.flash * 9); this.drawSprite(ctx, set, frame, fx, feet, scale, flip, 'white', sx, sy, rot); ctx.globalAlpha = 1; }
      else if (m.frozen > 0 && !(m.rootT > 0)) { ctx.globalAlpha = 0.55; this.drawSprite(ctx, set, frame, fx, feet, scale, flip, 'ice', sx, sy, rot); ctx.globalAlpha = 1; }
      else if (m.windup > 0) { ctx.globalAlpha = 0.25 + Math.sin(now * 30) * 0.15; ctx.globalCompositeOperation = 'lighter'; this.drawSprite(ctx, set, frame, fx, feet, scale, flip, 'white', sx, sy, rot); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      const top = feet - set.h * scale;
      if (m.burnT > 0 && SPR.fx && SPR.fx.flame) {
        const fs = SPR.fx.flame, f = fs.frames[Math.floor(now * 12 + m.seed) % fs.frames.length];
        ctx.drawImage(f, Math.round(m.x - fs.w), Math.round(feet - (feet - top) * 0.35 - fs.h * 2), fs.w * 2, fs.h * 2);
      } else if (m.burnT > 0) {
        ctx.fillStyle = (Math.floor(now * 10 + m.seed) % 2) ? '#ff9a30' : '#ffd060';
        for (let k = 0; k < 3; k++) {
          const fxp = m.x + Math.sin(now * 7 + k * 2.1 + m.seed) * m.r * 0.6;
          const fyp = top + (feet - top) * (0.3 + 0.2 * k) - ((now * 40 + k * 13) % 14);
          ctx.fillRect(Math.round(fxp) - 2, Math.round(fyp) - 2, 4, 4);
        }
      }
      if (m.wounds && m.wounds.length) {
        // Heridas del set Colmillo: un tajo por herida abierta.
        for (let k = 0; k < m.wounds.length; k++) {
          const wx = Math.round(m.x) + (k - 1) * 8, wy = Math.round(top + (feet - top) * 0.5) - 6;
          for (let j = 0; j < 4; j++) {
            ctx.fillStyle = '#2a0808'; ctx.fillRect(wx - j * 2 - 1, wy + j * 4 - 1, 5, 6);
            ctx.fillStyle = SETS.colmillo.color; ctx.fillRect(wx - j * 2, wy + j * 4, 3, 4);
          }
        }
      }
      if (m.mark > 0) {
        // Marca del Juicio: rombo dorado sobre la cabeza que parpadea al apagarse.
        const mx = Math.round(m.x), my = Math.round(top - 14 + Math.sin(now * 4 + m.seed) * 2);
        ctx.globalAlpha = m.mark < 1 ? 0.5 + 0.5 * Math.sin(now * 20) : 1;
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(mx, my - 7); ctx.lineTo(mx + 6, my); ctx.lineTo(mx, my + 7); ctx.lineTo(mx - 6, my); ctx.fill();
        ctx.fillStyle = '#ffd060'; ctx.beginPath(); ctx.moveTo(mx, my - 5); ctx.lineTo(mx + 4, my); ctx.lineTo(mx, my + 5); ctx.lineTo(mx - 4, my); ctx.fill();
        ctx.fillStyle = '#fff8d0'; ctx.fillRect(mx - 1, my - 2, 2, 3);
        ctx.globalAlpha = 1;
      }
      if (m.shieldT > 0) {
        ctx.strokeStyle = '#f0f0a0'; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(m.x, (feet + top) / 2, (set.h * scale) / 2 + 4, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      }
      if (m.hp < m.maxHp && !m.guardian) {
        const w = Math.max(24, m.r * 2.2);
        ctx.fillStyle = '#000'; ctx.fillRect(Math.round(m.x - w / 2) - 1, Math.round(top - 8) - 1, w + 2, 6);
        ctx.fillStyle = m.elite ? '#f2c84a' : '#d03030'; ctx.fillRect(Math.round(m.x - w / 2), Math.round(top - 8), Math.round(w * (m.hp / m.maxHp)), 4);
      }
      if (m.elite === 'rare' || m.elite === 'champion') {
        ctx.textAlign = 'center';
        ctx.font = '13px "Pixelify Sans", system-ui';
        const label = m.elite === 'rare' ? m.name : 'Marcado';
        ctx.fillStyle = '#000'; ctx.fillText(label, m.x + 1, top - 23);
        ctx.fillStyle = m.elite === 'rare' ? '#f2e04a' : '#8aa8ff'; ctx.fillText(label, m.x, top - 24);
        ctx.font = '11px "Pixelify Sans", system-ui';
        const aff = m.affixes.map((k) => ELITE_AFFIXES[k].name).join(' · ');
        ctx.fillStyle = '#000'; ctx.fillText(aff, m.x + 1, top - 11);
        ctx.fillStyle = '#d8d0c0'; ctx.fillText(aff, m.x, top - 12);
      }
      ctx.restore();
    }

    // Proyectiles (cuadrados con brillo)
    for (const pr of this.projectiles) {
      const orbName = pr.fx && SPR.fx ? pr.fx : pr.owner === 'player' && SPR.fx ? (pr.bolt ? (this.tal('e2') ? 'bolt_ice' : 'bolt') : pr.bullet ? 'bullet' : pr.color === '#c8f4ff' ? 'shard' : null) : null;
      if (orbName && SPR.fx[orbName]) {
        const os = SPR.fx[orbName], sc = (pr.r * 2.6) / os.w * 1.6;
        ctx.globalAlpha = 0.45;
        drawFx(ctx, orbName, Math.floor(now * 16) % os.frames.length, pr.x - pr.vx * 0.018, pr.y - pr.vy * 0.018, sc * 0.8);
        ctx.globalAlpha = 1;
        drawFx(ctx, orbName, Math.floor(now * 16) % os.frames.length, pr.x, pr.y, sc);
        continue;
      }
      if (pr.rocket) { this.renderRocket(ctx, pr, now); continue; }
      if (pr.spectral) { this.renderSpectral(ctx, pr, now); continue; }
      if (pr.holy) {
        // Onda de luz del Monje: media luna dorada con núcleo blanco.
        const a = Math.atan2(pr.vy, pr.vx);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (const [w, col, al, off] of [[8, '#ffb040', 0.35, 6], [5, '#ffe080', 0.9, 0], [2, '#ffffff', 1, -2]]) {
          ctx.globalAlpha = al * Math.min(1, pr.life * 6); ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.arc(pr.x - Math.cos(a) * (pr.r + off), pr.y - Math.sin(a) * (pr.r + off), pr.r * 1.3, a - 1.1, a + 1.1); ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      const r = Math.round(pr.r);
      ctx.globalAlpha = 0.35; ctx.fillStyle = pr.color;
      ctx.fillRect(Math.round(pr.x - pr.vx * 0.02) - r, Math.round(pr.y - pr.vy * 0.02) - r, r * 2, r * 2);
      ctx.globalAlpha = 1;
      ctx.fillRect(Math.round(pr.x) - r, Math.round(pr.y) - r, r * 2, r * 2);
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(pr.x) - 2, Math.round(pr.y) - 2, 4, 4);
    }

    // Efectos
    for (const e of this.effects) {
      ctx.save();
      if (this.renderNecroFx(ctx, e, now)) { /* dibujado */ } else if (e.kind === 'ring') {
        const k = 1 - e.t / e.max;
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = e.color; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (0.6 + 0.4 * k), 0, Math.PI * 2); ctx.stroke();
      } else if (e.kind === 'fx') {
        const set = SPR.fx[e.name], n = set.frames.length;
        const k = 1 - e.t / e.max;
        const fr = e.loop ? Math.floor(k * n * e.loop) % n : Math.min(n - 1, Math.floor((e.rev ? 1 - k : k) * n));
        if (e.follow) { e.x = p.x; e.y = p.y - (e.name === 'heal' ? 14 : 6); }
        if (e.name === 'whirl' || e.name === 'ice' || e.name === 'heal' || e.add) ctx.globalCompositeOperation = 'lighter';
        if (e.name === 'dust') ctx.globalAlpha = 0.55;
        if (e.alpha) ctx.globalAlpha = e.alpha;
        if (e.a !== undefined) {
          // Efecto orientado (tajos de los antiguos): se gira y, si hace falta, se refleja.
          ctx.translate(e.x, e.y); ctx.rotate(e.a); if (e.flip) ctx.scale(1, -1);
          drawFx(ctx, e.name, fr, 0, 0, e.scale);
        } else drawFx(ctx, e.name, fr, e.x, e.y + (e.dy || 0), e.scale);
      } else if (e.kind === 'poof' && SPR.fx && SPR.fx.puff) {
        const pn = e.puff && SPR.fx[e.puff] ? e.puff : 'puff', pm = e.puff ? e.max || 0.5 : 0.4;
        drawFx(ctx, pn, Math.min(6, Math.floor((1 - e.t / pm) * 7)), e.x, e.y - 6, e.puff ? 3.5 : 3);
      } else if (e.kind === 'poof') {
        ctx.globalAlpha = e.t / 0.4; ctx.fillStyle = e.color;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05, r = (1 - e.t / 0.4) * 26;
          ctx.fillRect(Math.round(e.x + Math.cos(a) * r) - 3, Math.round(e.y + Math.sin(a) * r) - 3, 6, 6);
        }
      } else if (e.kind === 'after') {
        const A = SPR.anim && SPR.anim[p.form || sprName(this.cls)];
        ctx.globalAlpha = (e.t / e.max) * (p.form ? 0.22 : 0.5);
        ctx.globalCompositeOperation = 'lighter';
        if (A) this.drawSprite(ctx, A.walk, 2, e.x, e.y + 15, CLASS_SCALE, e.flip, 'ice');
        else this.drawSprite(ctx, SPR[sprName(this.cls)], 1, e.x, e.y + 12, 3, e.flip, 'ice');
      } else if (e.kind === 'slash') {
        // Arco de corte que barre de un lado al otro.
        const k = 1 - e.t / e.max;
        const sweep = Math.min(1, k * 1.6);
        const a0 = e.a - (e.arc / 2) * e.dir, a1 = a0 + e.arc * sweep * e.dir;
        ctx.globalAlpha = 1 - k * 0.8;
        ctx.strokeStyle = e.color; ctx.lineCap = 'butt';
        for (let i = 0; i < 3; i++) {
          ctx.lineWidth = 10 - i * 3;
          ctx.globalAlpha = (1 - k * 0.8) * (0.35 + i * 0.3);
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r - i * 6, Math.min(a0, a1), Math.max(a0, a1));
          ctx.stroke();
        }
      } else if (e.kind === 'beam') {
        // Haz en bandas: halo, cuerpo y núcleo blanco, que se adelgaza al apagarse.
        const k = e.t / e.max, ang = Math.atan2(e.y2 - e.y, e.x2 - e.x), L = Math.hypot(e.x2 - e.x, e.y2 - e.y);
        ctx.translate(e.x, e.y); ctx.rotate(ang);
        const w = e.w * (0.4 + 0.6 * k) * (1 + Math.sin(now * 60) * 0.06);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 * k; ctx.fillStyle = e.charged ? '#ff9a30' : '#ff3050'; ctx.fillRect(0, -w * 0.9, L, w * 1.8);
        ctx.globalAlpha = 0.9 * k; ctx.fillStyle = e.charged ? '#ffc060' : '#ff6080'; ctx.fillRect(0, -w / 2, L, w);
        ctx.globalAlpha = k; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, -w * 0.18, L, Math.max(2, w * 0.36));
        for (let i = 0; i < L; i += 24) { ctx.fillStyle = '#fff0f0'; ctx.fillRect(i + ((now * 900) % 24), -w * 0.6 + ((i * 7) % Math.max(1, w * 1.2)), 3, 3); }
      } else if (e.kind === 'cone') {
        // Palma del Juicio: abanico de luz que se abre y se apaga; más brillante con más Fervor.
        const k = 1 - e.t / e.max, R = e.r * (0.55 + 0.45 * Math.min(1, k * 2.5));
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - k) * (0.35 + 0.08 * e.power); ctx.fillStyle = '#ffd060';
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, R, e.a - e.arc / 2, e.a + e.arc / 2); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(e.x, e.y, R, e.a - e.arc / 2, e.a + e.arc / 2); ctx.stroke();
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          const b = e.a + (i / 2) * e.arc * 0.42;
          ctx.beginPath(); ctx.moveTo(e.x + Math.cos(b) * 18, e.y + Math.sin(b) * 18); ctx.lineTo(e.x + Math.cos(b) * R * 0.9, e.y + Math.sin(b) * R * 0.9); ctx.stroke();
        }
      } else if (e.kind === 'wind') {
        // Paso del Viento: rachas blancas detrás del Monje.
        const k = e.t / e.max;
        ctx.translate(e.x, e.y - 6); ctx.rotate(e.a);
        ctx.globalAlpha = k * 0.8; ctx.fillStyle = '#e8f4ff';
        for (const [oy, len] of [[-12, 34], [0, 48], [12, 30]]) ctx.fillRect(Math.round(-len * (1.2 - k)), oy, Math.round(len * k), 3);
      } else if (e.kind === 'bolt') {
        // Rayo sagrado (Combo infinito): cae desde arriba en zigzag.
        const k = e.t / e.max;
        ctx.globalCompositeOperation = 'lighter';
        let x = e.x, y = e.y - 260;
        const pts = [[x, y]];
        for (let i = 1; i <= 7; i++) pts.push([e.x + ((i * 37) % 23 - 11) * (i < 7 ? 1 : 0), e.y - 260 + (260 * i) / 7]);
        for (const [w, col] of e.cols || [[9, '#ffb040'], [4, '#fff0a0'], [2, '#ffffff']]) {
          ctx.globalAlpha = k; ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.stroke();
        }
      } else if (e.kind === 'zap' || e.kind === 'trail') {
        ctx.globalAlpha = Math.min(1, e.t * 5); ctx.strokeStyle = e.color; ctx.lineWidth = e.kind === 'zap' ? 3 : 8;
        ctx.beginPath(); ctx.moveTo(e.x, e.y);
        if (e.kind === 'zap') {
          for (let i = 1; i < 5; i++) ctx.lineTo(e.x + (e.x2 - e.x) * i / 5 + rand(-8, 8), e.y + (e.y2 - e.y) * i / 5 + rand(-8, 8));
        }
        ctx.lineTo(e.x2, e.y2); ctx.stroke();
      }
      ctx.restore();
    }

    for (const s of this.spirits()) if (!drawFx(ctx, 'soul', Math.floor(now * 12) % 4, s.x, s.y, 2)) { ctx.fillStyle = '#9af0e0'; ctx.fillRect(s.x - 6, s.y - 6, 12, 12); }
    this.renderWisps(ctx, now);
    this.renderUltSky(ctx, now);
    this.renderOver(ctx, now);

    // Luz: antorchas, jugador, proyectiles
    ctx.globalCompositeOperation = 'lighter';
    const G = (this.arena && SPR.glowCold) || SPR.glow;
    for (const [x, y] of torches) {
      ctx.globalAlpha = 0.75 + Math.sin(now * 13 + x) * 0.12;
      ctx.drawImage(G, x - G.width / 2, y - G.height / 2);
    }
    ctx.globalAlpha = 0.5;
    ctx.drawImage(G, p.x - G.width, p.y - G.height, G.width * 2, G.height * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.renderTop(ctx, now);

    // Textos flotantes
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2.5);
      const age = t.max - t.life;
      const pop = age < 0.1 ? 1 + (0.1 - age) * 6 : 1;
      ctx.font = `${Math.round((t.size + 2) * pop)}px "Pixelify Sans", system-ui`;
      ctx.fillStyle = '#000'; ctx.fillText(t.text, t.x + 2, t.y + 2);
      ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Viñeta
    if (!this.vignette || this.vignette.width !== Math.round(W) || this.vignette.height !== Math.round(H)) {
      const c = makeCanvas(Math.round(W), Math.round(H));
      const vctx = ctx2d(c);
      const grd = vctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.68);
      grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.9)');
      vctx.fillStyle = grd; vctx.fillRect(0, 0, W, H);
      this.vignette = c;
    }
    ctx.drawImage(this.vignette, 0, 0);
    if (p.dead) { ctx.fillStyle = 'rgba(80,0,0,0.35)'; ctx.fillRect(0, 0, W, H); }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.renderMinimap(minimap);
  }

  renderPlayer(ctx, now) {
    const p = this.player;
    const A = SPR.anim && SPR.anim[p.form || sprName(this.cls)];
    let set = SPR[sprName(this.cls)];
    const flip = Math.cos(p.facing) < 0;
    if (p.dead) {
      ctx.save(); ctx.globalAlpha = 0.5;
      if (A) this.drawSprite(ctx, A.idle, 0, p.x, p.y + 15, CLASS_SCALE, flip, null, 1, 1, flip ? -1.5 : 1.5);
      else this.drawSprite(ctx, set, 1, p.x, p.y + 12, 3, flip, null, 1, 1, flip ? -1.5 : 1.5);
      ctx.restore();
      return;
    }
    if (p.vanish > 0) return; // bajo las sombras (Paso de Sombras)
    ctx.save();
    if (p.shield > 0) {
      ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.3 * Math.min(1, p.shield / (p.maxHp * 0.25));
      ctx.beginPath(); ctx.arc(p.x, p.y - (p.form ? 14 : 10), p.form ? 46 : 28, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (p.buffs.egida > 0) {
      ctx.strokeStyle = '#f0e060'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -now * 30;
      ctx.beginPath(); ctx.arc(p.x, p.y - 10, 32, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (this.cls === 'monje' && p.buffs.fury > 0) {
      // Mantra: anillo de cuentas doradas que gira alrededor del Monje.
      ctx.fillStyle = 'rgba(255,220,120,0.18)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 9, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2 + now * 2, bx = p.x + Math.cos(a) * 30, by = p.y - 6 + Math.sin(a) * 12;
        ctx.fillStyle = '#000'; ctx.fillRect(Math.round(bx) - 3, Math.round(by) - 3, 6, 6);
        ctx.fillStyle = k % 2 ? '#ffe080' : '#ffb040'; ctx.fillRect(Math.round(bx) - 2, Math.round(by) - 2, 4, 4);
      }
    }
    if (p.buffs.ira > 0 || (p.buffs.fury > 0 && !['monje', 'necromancer', 'druida'].includes(this.cls))) {
      ctx.fillStyle = this.cls !== 'arcanista' && p.buffs.fury > 0 ? 'rgba(255,170,60,0.28)' : 'rgba(255,40,40,0.25)';
      const pr = 22 + Math.sin(now * 8) * 3;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 9, pr, pr * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    this.renderAvatar(ctx, now);
    this.renderBlood(ctx, now);
    this.shadow(ctx, p.x, p.y + (p.form ? 11 : 9), p.form ? 36 : 14);
    // Animación: 4 pasos al caminar, rebote, respiración en reposo, retroceso al lanzar, estocada al tajar.
    let frame = p.moving ? [0, 1, 2, 1][Math.floor(p.animT * 9) % 4] : 1;
    let x = p.x, y = p.y + 12, sx = 1, sy = 1, rot = 0, scale = 3;
    if (A) {
      // Arte de Codixel (tools/<clase>.mjs): el paso, el rebote y la respiración ya vienen en los cuadros.
      scale = CLASS_SCALE; y = p.y + 15;
      if (p.atkAnim > 0) { set = (p.special && A.special) || A.attack; frame = Math.max(0, Math.min(set.frames.length - 1, Math.floor((1 - p.atkAnim / (p.atkMax || 0.24)) * set.frames.length))); }
      else if (p.moving) { set = A.walk; frame = Math.floor(p.animT * 14) % set.frames.length; }
      else { set = A.idle; frame = Math.floor(now * 6) % set.frames.length; }
    } else if (p.moving) { y -= Math.abs(Math.sin(p.animT * 9 * Math.PI / 2)) * 3; rot = Math.sin(p.animT * 9 * Math.PI / 2) * 0.04; }
    else { sy = 1 + Math.sin(now * 2.5) * 0.025; sx = 2 - sy; }
    if (p.castT > 0) { const k = p.castT / 0.2; x -= Math.cos(p.facing) * 4 * k; sy *= 1 + 0.06 * k; }
    if (p.swingT > 0) {
      const k = Math.min(1, p.swingT / 0.22);
      x += Math.cos(p.facing) * 7 * k; y += Math.sin(p.facing) * 4 * k;
      if (!A) rot += (flip ? -1 : 1) * 0.18 * k;
    }
    if (p.charge && !p.form) { rot = (flip ? -1 : 1) * 0.25; sx = 1.1; sy = 0.92; }
    if (p.leap) { const k = p.leap.t / p.leap.max; y -= Math.sin(Math.PI * k) * 46; rot = (flip ? -1 : 1) * Math.PI * 2 * k; }
    ctx.globalAlpha = p.invuln > 0 && !p.charge && !p.leap ? 0.55 + Math.sin(now * 30) * 0.3 : 1;
    this.drawSprite(ctx, set, frame, x, y, scale, flip, null, sx, sy, rot);
    if (p.flash > 0) this.drawSprite(ctx, set, frame, x, y, scale, flip, 'white', sx, sy, rot);
    // Fervor: hasta 5 cuentas sobre la cabeza del Monje.
    if (this.cls === 'monje') {
      const n = Math.floor(p.fervor), full = n >= 5;
      for (let k = 0; k < 5; k++) {
        const bx = Math.round(p.x - 20 + k * 10), by = Math.round(p.y - 50 + (full ? Math.sin(now * 8 + k) * 1.5 : 0));
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#000'; ctx.fillRect(bx - 4, by - 4, 8, 8);
        ctx.fillStyle = k < n ? (full ? '#fff0a0' : '#ffc040') : '#3a2a20'; ctx.fillRect(bx - 3, by - 3, 6, 6);
        if (k < n) { ctx.fillStyle = '#fffbe8'; ctx.fillRect(bx - 2, by - 2, 2, 2); }
      }
    }
    // Carga del láser: una chispa que crece en la boca del cañón.
    if (p.laserCharge > 0) {
      const k = p.laserCharge / 1.2, gx = p.x + Math.cos(p.facing) * 38, gy = p.y - 9 + Math.sin(p.facing) * 38;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now * 30);
      ctx.fillStyle = k >= 1 ? '#ffffff' : '#ff9a30';
      const r = 3 + k * 9; ctx.fillRect(Math.round(gx - r), Math.round(gy - r), Math.round(r * 2), Math.round(r * 2));
      ctx.fillStyle = '#fff0c0'; ctx.fillRect(Math.round(gx - r / 2), Math.round(gy - r / 2), Math.round(r), Math.round(r));
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  renderMinimap(mm) {
    const ctx = mm.getContext('2d');
    const s = mm.width / MAP_W;
    if (!this.minimapBase) {
      this.minimapBase = makeCanvas(mm.width, mm.height);
    }
    if (this.newlyExplored) {
      const b = ctx2d(this.minimapBase);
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
      if (py.used || !(this.petIs('basilisco') || this.explored[Math.floor(py.y / TILE) * MAP_W + Math.floor(py.x / TILE)])) continue;
      ctx.fillStyle = PYLONS[py.type].color; ctx.fillRect(py.x * k - 2, py.y * k - 2, 5, 5);
    }
    for (const m of this.monsters) {
      if (!m.elite && !m.guardian) continue;
      if (m.elite === 'minion') continue;
      if (!this.explored[Math.floor(m.y / TILE) * MAP_W + Math.floor(m.x / TILE)] && (!m.guardian || m.asleep)) continue;
      ctx.fillStyle = m.guardian ? '#ff3020' : m.elite === 'rare' ? '#f2e04a' : '#6a8cff';
      ctx.beginPath(); ctx.arc(m.x * k, m.y * k, m.guardian ? 4 : 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(this.player.x * k, this.player.y * k, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// Las habilidades del Necromancer y sus esqueletos (src/necromancer.js) se mezclan en la clase.
Object.assign(Rift.prototype, necromancer);
// Y las del Druida y sus formas (src/druida.js).
Object.assign(Rift.prototype, druida);
// Y las del Centinela (src/centinela.js).
Object.assign(Rift.prototype, centinela);
// Y los efectos de los sets de objetos Únicos (src/sets.js).
Object.assign(Rift.prototype, setFx);
// Y las ultimates de cada clase (src/ultimates.js).
Object.assign(Rift.prototype, ultimates);

export function fmt(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(Math.round(n));
}
