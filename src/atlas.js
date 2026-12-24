// Un nodo del Atlas de Umbra: mazmorra de un bioma con inicio, varios caminos y un jefe gigante al final.
// Sin reloj: se completa al derrotar al jefe (se sale con el portal) y se pierde al quedarse sin resurrecciones.
import { TILE, MAP_W, MAP_H, scale, MOB_DENSITY } from './config.js';
import { Rift } from './rift.js';
import { SPR, drawFx, makeGlow } from './sprites.js';
import { SLOTS, makeItem, makeUnique, rollOrbWeighted } from './loot.js';
import { ATLAS, BIOMES, TABLETS, generateDungeon, mapLevel, nodePrimal, nodeUnique, revivesWith, rollMaps, rollTablet, secondTablet, tabletMods } from './atlasmapa.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (l) => l[(Math.random() * l.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const center = (r) => ({ x: (r.x + 0.5) * TILE, y: (r.y + 0.5) * TILE });
const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

const PACKS = 26; // grupos de criaturas por nodo
const BOSS = { hp: 40 * 38 * 2.4, dmg: 20, r: 37, speed: 74, cd: 2.1, xp: 500 };
const SWEEP = { r: 250, arc: 1.15 }; // Barrido de raíces: alcance y medio ángulo
const REVIVE_T = 2.2; // segundos hasta volver a levantarse
const DOT_TICK = 0.4; // cada cuánto golpea el daño continuo
// Preparación de cada golpe propio de los jefes del Atlas, en segundos (los demás son los de las grietas).
const WINDUP = { fosa: 0.95, huesos: 0.5, invocar: 0.8, barrido: 0.95, raices: 0.5, esporas: 0.8, escarcha: 0.7, tormenta: 0.8 };
// Pilares: tiempo junto a él para despertarlo, radio, criaturas de cada oleada y descanso entre ellas.
const PILLAR = { hold: 1, r: 74, waves: [7, 9, 11], rest: 0.9 };
const GUARD = { hp: 1.6, dmg: 1.1, r: 1.25 }; // guardián del pilar, respecto a un élite raro
const glows = {}; // luz de cada bioma

export class AtlasNode extends Rift {
  // tier: dificultad del mapa. biomeId: bioma del nodo. node: 'x,y' en el Atlas. tablets: tablas puestas.
  constructor({ tier, biomeId, node, tablets = [], ...opts }) {
    // Las tablas viajan con el bioma porque el nodo se puebla dentro de super().
    const biome = { ...BIOMES[biomeId], tab: tabletMods(tablets) };
    super({ ...opts, level: mapLevel(tier), biome });
    this.atlas = true;
    this.node = node;
    this.tier = tier;
    this.biome = biome; this.biomeId = biomeId;
    this.used = tablets;
    this.revives = revivesWith(tablets.length);
    this.extra = 0; // bajas que no cuentan para el total (oleadas e invocadas)
    this.state = 'node'; // node | guardian (jefe despierto) | complete
    this.time = Infinity;
    this.total = this.monsters.length - 1; // sin contar al jefe
  }

  result(completed) { return { ...super.result(completed), atlas: { tier: this.tier, biomeId: this.biomeId, node: this.node, used: this.used.length } }; }

  // ---------- Tablas ----------
  get tab() { return this.bestiary.tab; }
  enemyDmgMult() { return super.enemyDmgMult() * (1 + this.tab.dmg); }
  affixCount() { return super.affixCount() + this.tab.affix; }
  dropItem(x, y, bonus) {
    super.dropItem(x, y, bonus);
    if (Math.random() < this.tab.loot) super.dropItem(x + rand(-24, 24), y + rand(-16, 16), bonus);
  }
  dropGold(x, y, mult) { super.dropGold(x, y, mult * (1 + this.tab.loot)); }
  dropOrb(x, y, q) {
    super.dropOrb(x, y, q);
    if (Math.random() < this.tab.orbs) super.dropOrb(x + rand(-24, 24), y + rand(-16, 16), q);
  }
  dropMaps(m, rolls) { for (const t of rollMaps(this.tier, rolls, this.tab.maps)) this.dropMap(m.x, m.y, t); }
  // Criaturas de más en un grupo que ya tiene n.
  crowd(c, types, n) {
    const more = n * this.tab.mobs, k = Math.floor(more) + (Math.random() < more % 1 ? 1 : 0);
    for (let i = 0; i < k; i++) this.packMonster(pick(types), this.scatter(c, TILE * 3));
  }

  // ---------- Mazmorra ----------
  makeMap() { return generateDungeon(this.bestiary); }
  startPos() { return center(this.map.rooms[this.map.start]); }
  populate(start) {
    const M = this.map, end = M.rooms[M.end], goal = center(end), packs = [];
    this.props = M.props.map((o) => ({ ...o, x: o.x * TILE, y: o.y * TILE }));
    // state: 0 dormido, 1 oleadas, 2 guardián, 3 apagado.
    this.pillars = this.props.filter((o) => o.prop === 'monolito').map((o) => Object.assign(o, { state: 0, hold: 0, wave: 0, size: 0, down: 0, rest: 0 }));
    this.trial = null; // pilar en curso
    for (let guard = 0; packs.length < PACKS && guard < 4000; guard++) {
      const p = this.randomFloor();
      if (dist2(p.x, p.y, start.x, start.y) < (TILE * 13) ** 2 || dist2(p.x, p.y, goal.x, goal.y) < (TILE * 15) ** 2) continue;
      if (packs.some((q) => dist2(p.x, p.y, q.x, q.y) < (TILE * 7) ** 2) || this.pillars.some((q) => dist2(p.x, p.y, q.x, q.y) < (TILE * 7) ** 2)) continue;
      packs.push(p);
      if (packs.length % 6 === 3) this.spawnElitePack(p, 'rare');
      else if (packs.length % 6 === 0) this.spawnElitePack(p, 'champion');
      else this.spawnPack(p);
    }
    this.chests = M.chests.map((i) => ({ ...center(M.rooms[i]), open: false }));
    // Cada cofre tiene quien lo cuide.
    for (const c of this.chests) if (!packs.some((q) => dist2(q.x, q.y, c.x, c.y) < (TILE * 6) ** 2)) this.spawnPack(c);
    this.spawnBoss(goal);
  }
  spawnPack(c) {
    const comp = pick(this.bestiary.packs);
    for (let k = 0; k < MOB_DENSITY; k++) for (const t of comp) this.packMonster(t, this.scatter(c, TILE * 3));
    this.crowd(c, comp, comp.length * MOB_DENSITY);
    return 0;
  }
  spawnElitePack(c, kind) {
    const n = this.monsters.length;
    super.spawnElitePack(c, kind);
    this.crowd(c, pick(this.bestiary.packs), this.monsters.length - n);
    return 0;
  }
  eliteBases() { return this.bestiary.elites; }
  spawnBoss(pos) {
    const J = this.bestiary.jefe, L = this.L, hp = BOSS.hp * scale.hp(L) * (1 + this.tab.bossHp);
    const g = this.spawnMonster(this.bestiary.elites[0], pos, { guardian: true, name: `${J.name}, ${J.title}` });
    Object.assign(g, {
      spr: J.spr, moves: J.moves, shot: J.color, color: J.color, estilo: 'jefe', atlasBoss: true, asleep: true,
      hp, maxHp: hp, dmg: BOSS.dmg * scale.dmg(L) * this.enemyDmgMult(),
      r: BOSS.r, speed: BOSS.speed, atkCd: BOSS.cd, progress: 0, xp: BOSS.xp, castT: 0,
    });
    this.boss = g;
  }

  // ---------- Bucle ----------
  updateClock(dt) {
    if (this.state !== 'complete') this.elapsed += dt;
    else if (this.endTimer > 0 && (this.endTimer -= dt) <= 0) this.finish(true);
  }
  playerSlow() { return this.chillT > 0 ? 0.62 : 1; }
  update(dt) {
    super.update(dt);
    if (this.state === 'complete' || this.ended) return;
    const p = this.player, g = this.boss;
    this.chillT = Math.max(0, (this.chillT || 0) - dt);
    // Sangrado: daño por segundo que no se acumula.
    if (this.bleedT > 0 && !p.dead) { this.bleedT -= dt; this.damagePlayer(this.bleedDps * dt, null, false, 'dot'); }
    // El daño continuo se junta y llega a golpes, para que no parpadee ni amontone números en cada cuadro.
    this.dotT = Math.max(0, (this.dotT || 0) - dt);
    if (this.dot > 0 && this.dotT <= 0) {
      const d = this.dot;
      this.dot = 0; this.dotT = DOT_TICK;
      super.damagePlayer(d, null, false, 'dot');
    }
    if (this.state === 'complete') return;
    if (g && g.asleep && g.aggro) this.wakeBoss(g);
    for (const c of this.chests) if (!c.open && !p.dead && dist2(p.x, p.y, c.x, c.y) < 46 * 46) this.openChest(c);
    this.updatePillars(dt);
  }
  wakeBoss(g) {
    g.asleep = false; g.atkT = 1.2;
    this.guardian = g;
    this.state = 'guardian';
    this.shake = 14;
    this.onMessage(`¡${g.name}!`, g.shot);
  }
  openChest(c) {
    c.open = true;
    for (let i = 0; i < 2; i++) this.dropItem(c.x + rand(-34, 34), c.y + rand(18, 44), 0.08);
    for (let i = 0; i < 3; i++) this.dropGold(c.x + rand(-30, 30), c.y + rand(14, 40), 6);
    if (Math.random() < 0.35) this.dropOrb(c.x, c.y + 34, rollOrbWeighted());
    this.effects.push({ kind: 'ring', x: c.x, y: c.y, r: 46, t: 0.35, max: 0.35, color: '#ffd060' });
  }

  // ---------- Pilares ----------
  updatePillars(dt) {
    const p = this.player, t = this.trial;
    if (!t) {
      for (const o of this.pillars) {
        if (o.state) continue;
        const near = !p.dead && dist2(p.x, p.y, o.x, o.y) < PILLAR.r * PILLAR.r;
        if (near && !o.hold && !this.told) { this.told = true; this.onMessage('Quédate junto al pilar para despertarlo', this.biome.color); }
        o.hold = Math.max(0, o.hold + (near ? dt : -dt * 2));
        if (o.hold >= PILLAR.hold) { this.startPillar(o); return; }
      }
      return;
    }
    if (t.rest > 0 && (t.rest -= dt) <= 0) { if (t.wave < PILLAR.waves.length) this.spawnWave(t); else this.spawnKeeper(t); }
  }
  startPillar(o) {
    Object.assign(o, { state: 1, wave: 0, down: 0, size: 0, rest: 0.4 });
    this.trial = o;
    this.shake = 8;
    this.effects.push({ kind: 'ring', x: o.x, y: o.y, r: 150, t: 0.5, max: 0.5, color: this.biome.jefe.color });
    this.onMessage('El pilar despierta: resiste tres oleadas', this.biome.jefe.color);
  }
  // Lo que llena la barra, de 0 a 1: un tercio por oleada.
  pillarProgress(o) { return Math.min(1, (o.wave + (o.size ? Math.min(1, o.down / o.size) : 0)) / PILLAR.waves.length); }
  // Un sitio libre alrededor del pilar, sin caer encima del jugador.
  aroundPillar(o) {
    const p = this.player;
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * Math.PI * 2, r = rand(TILE * 2, TILE * 5.5), x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r;
      if (!this.wallAt(x, y) && dist2(x, y, p.x, p.y) > 90 * 90) return { x, y };
    }
    return { x: o.x, y: o.y + TILE * 1.5 };
  }
  spawnWave(o) {
    const comp = pick(this.bestiary.packs);
    o.size = Math.round(PILLAR.waves[o.wave] * (1 + this.tab.waves)); o.down = 0;
    for (let i = 0; i < o.size; i++) {
      const m = this.packMonster(comp[i % comp.length], this.aroundPillar(o));
      Object.assign(m, { aggro: true, pillar: o, atkT: rand(0.6, 1.4) });
      this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.4, color: this.biome.jefe.color });
    }
  }
  // Guardián: una criatura del bioma, más grande y con afijos.
  spawnKeeper(o) {
    o.state = 2;
    const m = this.spawnMonster(pick(this.bestiary.elites), this.aroundPillar(o), { elite: 'rare', affixes: this.rollAffixes() });
    Object.assign(m, { aggro: true, pillar: o, keeper: true, hp: m.hp * GUARD.hp, maxHp: m.maxHp * GUARD.hp, dmg: m.dmg * GUARD.dmg, r: m.r * GUARD.r, atkT: 1, name: `Guardián del Pilar: ${m.def.name}` });
    o.keeper = m;
    this.shake = 12;
    this.effects.push({ kind: 'ring', x: m.x, y: m.y, r: 90, t: 0.5, max: 0.5, color: this.biome.jefe.color });
    this.onMessage('¡El guardián del pilar!', '#ff7050');
  }
  pillarKill(m) {
    const o = m.pillar;
    if (!m.keeper) {
      if (o.state !== 1 || ++o.down < o.size) return;
      o.wave++; o.down = o.size = 0; o.rest = PILLAR.rest;
      return;
    }
    o.state = 3; o.keeper = null;
    this.trial = null;
    const n = 1 + (Math.random() < secondTablet(this.tier, this.used.length, this.tab.second) ? 1 : 0);
    for (let i = 0; i < n; i++) this.dropTablet(m.x, m.y, rollTablet());
    this.dropMaps(m, ATLAS.pillarMapRolls);
  }
  dropTablet(x, y, id) {
    x += rand(-50, 50); y += rand(-50, 50);
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'tablet', id, name: TABLETS[id].name, color: TABLETS[id].color, x, y, bob: Math.random() * 6 });
  }

  // ---------- Muerte y final ----------
  deathText() { return this.used.length ? 'Has caído sin resurrecciones. Pierdes el mapa y las tablas…' : 'Has caído sin resurrecciones. El mapa se pierde…'; }
  playerDies() {
    if (this.revives <= 0) { super.playerDies(); return; }
    const p = this.player;
    this.revives--;
    p.hp = 0; p.dead = true; p.deaths++; p.respawn = REVIVE_T;
    p.charge = p.leap = null;
    this.bleedT = this.chillT = this.dot = 0;
    this.hazards = this.hazards.filter((h) => h.owner === 'player');
    this.projectiles = this.projectiles.filter((pr) => pr.owner === 'player');
    this.shake = 8;
    this.onMessage(this.revives ? `Has caído · te quedan ${this.revives} resurrecci${this.revives > 1 ? 'ones' : 'ón'}` : 'Has caído · era tu última resurrección', '#ff6050');
  }
  killMonster(m) {
    if (m.pillar || m.called) this.extra++;
    if (m.pillar) this.pillarKill(m);
    if (m.atlasBoss) {
      const at = () => [m.x + rand(-70, 70), m.y + rand(-60, 60)], drop = (item) => { let [x, y] = at(); if (this.wallAt(x, y)) { x = m.x; y = m.y; } this.drops.push({ kind: 'item', item, x, y, bob: Math.random() * 6 }); };
      if (Math.random() < nodeUnique(this.tier, this.tab.unique)) drop(makeUnique(this.itemLevel(), this.cls, this.difficulty()));
      if (Math.random() < nodePrimal(this.tier)) drop(makeItem(pick(Object.keys(SLOTS)), this.itemLevel(), 'primigenio', this.cls, this.difficulty()));
      this.dropMaps(m, ATLAS.bossMapRolls);
    }
    super.killMonster(m);
  }
  winText() { return '¡Nodo completado!'; }
  completeRift() {
    super.completeRift();
    this.stay();
  }

  // ---------- Golpes de las criaturas ----------
  chill(t) {
    if (this.player.dead || this.player.invuln > 0) return;
    this.chillT = Math.max(this.chillT || 0, t);
  }
  bleed(dps, t) {
    if (this.player.dead || this.player.invuln > 0) return;
    this.bleedDps = this.bleedT > 0 ? Math.max(this.bleedDps, dps) : dps;
    this.bleedT = t;
  }
  pool(x, y, r, dps, life, color, extra = {}) { this.hazards.push({ owner: 'enemy', x, y, r, t: 0, life, max: life, dps, color, pool: true, ...extra }); }
  blast(x, y, r, t, dmg, color, extra = {}) { this.hazards.push({ owner: 'enemy', x, y, r, t, max: t, dmg, color, kind: 'blast', ...extra }); }
  shot(m, a, speed, dmg, o = {}) {
    this.projectiles.push({ x: m.x, y: m.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 7, dmg, life: 2.4, owner: 'enemy', src: m, color: m.shot, ...o });
  }
  rangedAttack(m, p) {
    if (m.estilo !== 'espectral') { super.rangedAttack(m, p); return; }
    // Fuego espectral: bola lenta que deja una llama verde donde estaba el jugador.
    this.shot(m, Math.atan2(p.y - m.y, p.x - m.x), 260, m.dmg, { r: 8, soul: true });
    m.shots = (m.shots || 0) + 1;
    if (m.shots % 3 === 0) this.blast(p.x, p.y, 40, 0.9, m.dmg * 0.8, m.shot, { life: 1.6, dps: m.dmg * 0.3, pool: true });
  }
  // ¿Está el jugador al alcance del golpe cuerpo a cuerpo?
  reach(m, extra) { return Math.sqrt(dist2(m.x, m.y, this.player.x, this.player.y)) < m.def.range + m.r + this.player.r + extra; }
  monsterStrike(m) {
    const p = this.player, a = m.chargeA;
    m.hits = (m.hits || 0) + 1;
    if (m.estilo === 'fosa') {
      // Excavador: palazo y, cada tres, tierra que cae sobre el jugador.
      m.strikeT = 0.15;
      this.slashFx(m, a, 1.6, m.def.range + m.r + 10, '#d8c8a0');
      if (this.reach(m, 14)) this.damagePlayer(m.dmg, m, true);
      if (m.hits % 3 === 0) this.blast(p.x, p.y, 44, 0.8, m.dmg, '#a87a48');
    } else if (m.estilo === 'espinas') {
      // Reptador: mordisco que hace sangrar y abanico de espinas.
      m.strikeT = 0.15;
      if (this.reach(m, 12)) { this.damagePlayer(m.dmg, m, true); this.bleed(m.dmg * 0.25, 3); }
      if (m.hits % 2 === 0) for (const o of [-0.35, 0, 0.35]) this.shot(m, a + o, 280, m.dmg * 0.4, { r: 4, life: 0.9 });
    } else if (m.estilo === 'tajo') {
      // Caminante Helado: tajo amplio que ralentiza.
      m.strikeT = 0.15;
      this.slashFx(m, a, 1.9, m.def.range + m.r + 16, '#a8e8ff');
      if (this.reach(m, 18)) { this.damagePlayer(m.dmg, m, true); this.chill(1.6); }
    } else if (m.estilo === 'aliento') {
      // Acechador: muerde y, cada tres golpes, sopla un cono de frío.
      m.strikeT = 0.15;
      if (m.hits % 3 === 0) {
        this.slashFx(m, a, 1.3, 130, '#c8f4ff');
        if (Math.sqrt(dist2(m.x, m.y, p.x, p.y)) < 130 + p.r && angDiff(Math.atan2(p.y - m.y, p.x - m.x), a) < 0.75) { this.damagePlayer(m.dmg * 1.3, m); this.chill(2); }
      } else if (this.reach(m, 12)) this.damagePlayer(m.dmg, m, true);
    } else if (m.estilo === 'pisoton') {
      // Gólem: pisotón que deja hielo en el suelo.
      super.monsterStrike(m);
      this.fx('ice', m.slamX, m.slamY, 80, 0.4);
      this.pool(m.slamX, m.slamY, 66, m.dmg * 0.18, 2.5, '#8ad4ff', { cold: true });
    } else {
      super.monsterStrike(m);
      if (m.estilo === 'salto') this.blast(p.x, p.y, 62, 0.3, m.dmg * 0.8, '#90d050'); // Feral: aplasta al caer
    }
  }
  slashFx(m, a, arc, r, color) { this.effects.push({ kind: 'slash', x: m.x, y: m.y - 6, a, arc, r, t: 0.2, max: 0.2, dir: 1, color }); }

  // ---------- Jefes ----------
  updateGuardian(g, dt, d) {
    if (g.asleep) return;
    // Tormenta y brotes en curso.
    if (g.rainT > 0) {
      g.rainT -= dt; g.rainTick -= dt;
      if (g.rainTick <= 0) { g.rainTick = g.rainGap; this.rainDrop(g); }
    }
    const was = g.windup;
    // Al bajar de la mitad de la vida, y luego cada cuatro golpes, usa la fase de su bioma.
    const half = g.hp < g.maxHp * 0.5;
    if (half && !g.enraged && g.windup <= 0 && !(g.charging > 0) && !(g.spiralT > 0)) {
      g.enraged = true; g.atkT = 0; g.nextPhase = true;
      this.onMessage(`${g.name.split(',')[0]} se enfurece`, '#ff7050');
    }
    if (g.nextPhase && g.atkT <= 0 && g.windup <= 0 && !this.player.dead) {
      g.nextPhase = false;
      g.move = this.biome.jefe.phase; g.windup = WINDUP[g.move]; g.atkT = g.atkCd;
      return;
    }
    super.updateGuardian(g, dt, d);
    if (was <= 0 && g.windup > 0) {
      const p = this.player;
      if (WINDUP[g.move]) g.windup = WINDUP[g.move];
      if (g.enraged && g.phase % 5 === 0) g.nextPhase = true;
      g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      if (g.move === 'fosa') this.blast(p.x, p.y, 125, g.windup, g.dmg * 2.2, '#70ff9a', { life: 3.5, dps: g.dmg * 0.35, pool: true });
      if (g.move === 'escarcha') this.blast(g.x, g.y, 110, g.windup, g.dmg * 1.4, '#a8e8ff', { fx: 'ice' });
    }
  }
  guardianStrike(g) {
    const p = this.player, mv = g.move;
    if (!WINDUP[mv]) { super.guardianStrike(g); return; }
    g.strikeT = 0.15;
    if (mv === 'fosa') {
      // Aplastamiento de fosa: el golpe marcado cae y la tierra se abre en línea más allá.
      this.shake = 12;
      for (let i = 1; i <= 5; i++) this.blast(g.x + Math.cos(g.aimA) * (90 + i * 85), g.y + Math.sin(g.aimA) * (90 + i * 85), 48, 0.25 + i * 0.13, g.dmg * 1.4, '#c0a070');
    } else if (mv === 'huesos') {
      for (let i = -3; i <= 3; i++) this.shot(g, g.aimA + i * 0.2, 300 - Math.abs(i) * 14, g.dmg, { r: 9, life: 3, color: '#efe6c0' });
    } else if (mv === 'invocar') {
      this.summon(g, ['grunt', 'grunt', 'grunt', 'swarm', 'swarm']);
    } else if (mv === 'barrido') {
      this.slashFx(g, g.aimA, SWEEP.arc * 2, SWEEP.r, '#8ae060');
      this.shake = 9;
      if (Math.sqrt(dist2(g.x, g.y, p.x, p.y)) < SWEEP.r + p.r && angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA) < SWEEP.arc) { this.damagePlayer(g.dmg * 2, g, true); this.bleed(g.dmg * 0.25, 4); }
    } else if (mv === 'raices') {
      // Tres hileras de raíces que brotan alejándose del jefe.
      for (const o of [-0.5, 0, 0.5]) for (let i = 1; i <= 7; i++) this.blast(g.x + Math.cos(g.aimA + o) * (50 + i * 62), g.y + Math.sin(g.aimA + o) * (50 + i * 62), 38, 0.3 + i * 0.12, g.dmg * 1.3, '#90d050');
    } else if (mv === 'esporas') {
      this.rain(g, 3.6, 0.22);
      this.summon(g, ['archer', 'archer']);
    } else if (mv === 'escarcha') {
      // Onda de escarcha: dos anillos de hielo con huecos por donde pasar.
      this.shake = 9;
      for (const [k, sp] of [[0, 250], [1, 180]]) {
        const n = 30, gap = (Math.random() * n) | 0;
        for (let i = 0; i < n; i++) if ((i - gap + n) % 10 > 2) this.shot(g, ((i + k * 0.5) / n) * Math.PI * 2, sp, g.dmg * 1.1, { r: 9, life: 4, cold: true });
      }
    } else if (mv === 'tormenta') this.rain(g, 4.2, 0.2);
  }
  rain(g, t, gap) { g.rainT = t; g.rainGap = gap; g.rainTick = 0; }
  rainDrop(g) {
    const p = this.player, a = Math.random() * Math.PI * 2, near = Math.random() < 0.35, r = near ? rand(0, 40) : rand(60, 330);
    const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
    if (p.dead || this.wallAt(x, y)) return;
    if (this.biomeId === 'helado') this.blast(x, y, 52, 1, g.dmg * 1.5, '#a8e8ff', { fx: 'ice', cold: true });
    else this.blast(x, y, 46, 1, g.dmg * 1.2, '#70f070', { life: 2.5, dps: g.dmg * 0.3, pool: true });
  }
  summon(g, types) {
    if (this.monsters.filter((m) => m.called).length > 14) return;
    for (const t of types) {
      const m = this.spawnMonster(t, this.scatter(g, TILE * 4));
      Object.assign(m, { aggro: true, xp: 0, progress: 0, called: true });
      this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.4, color: g.shot });
    }
  }
  // El hielo ralentiza a quien lo toca, además de su daño.
  damagePlayer(amount, source, melee = false, kind = null) {
    if (kind === 'dot') { // se cobra en update
      if (!this.player.dead && this.player.invuln <= 0) this.dot = (this.dot || 0) + amount;
      return;
    }
    const p = this.player, open = !p.dead && p.invuln <= 0;
    super.damagePlayer(amount, source, melee, kind);
    if (open && this.biomeId === 'helado' && source && source.guardian) this.chill(1.2);
  }
  updateHazards(dt) {
    const p = this.player;
    for (const h of this.hazards) if (h.cold && !p.dead && (h.t <= 0 ? h.life > 0 : h.t <= dt) && dist2(p.x, p.y, h.x, h.y) < (h.r + p.r) ** 2) this.chill(1);
    super.updateHazards(dt);
  }

  // ---------- Dibujo ----------
  tile(kind) { const C = SPR.cp && SPR.cp[`t_${this.biomeId}_${kind}`]; return C ? C.frames : SPR.tiles[{ suelo: 'floor', muro: 'face', techo: 'top' }[kind]]; }
  // Variante del suelo: manchas suaves de musgo, hielo o ceniza en vez de baldosas al azar.
  floorKind(x, y, s) {
    const n = Math.sin(x * 0.41 + Math.sin(y * 0.27) * 2.1) + Math.sin(y * 0.38 + x * 0.13);
    if (this.biomeId === 'bosque') return n > 0.5 ? (s % 2 ? 1 : 4) : s % 9 === 0 ? 2 : s % 7 === 0 ? 3 : s % 2 ? 0 : 5;
    if (this.biomeId === 'helado') return n > 1 ? 3 : n < -1.2 ? 2 : n < -0.7 ? 4 : s % 5 === 0 ? 1 : s % 4 === 0 ? 0 : 5;
    return n > 1.1 ? 2 : s % 13 === 0 ? 5 : s % 11 === 0 ? 4 : s % 6 === 0 ? 1 : s % 2 ? 0 : 3;
  }
  renderFloor(ctx, camX, camY, W, H) {
    const F = this.tile('suelo'), M = this.tile('muro'), T = this.tile('techo');
    const { grid, shade, deco } = this.map, rim = this.biome.rim;
    const wall = (x, y) => x < 0 || y < 0 || x >= MAP_W || y >= MAP_H || (grid[y * MAP_W + x] && deco[y * MAP_W + x] !== 1);
    const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE));
    const x1 = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE)), y1 = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE));
    const special = this.biomeId === 'bosque' ? 4 : 5; // variante de muro con adorno: solo de vez en cuando
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = shade[y * MAP_W + x], X = x * TILE, Y = y * TILE;
      if (!wall(x, y)) {
        ctx.drawImage(F[this.floorKind(x, y, s)], X, Y, TILE, TILE);
        if (wall(x, y - 1)) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(X, Y, TILE, 8); }
      } else if (!wall(x, y + 1)) ctx.drawImage(M[s % 6 === special && s % 4 ? 0 : s % 6], X, Y, TILE, TILE);
      else {
        ctx.drawImage(T[s % 6], X, Y, TILE, TILE);
        ctx.fillStyle = rim;
        if (!wall(x, y - 1)) ctx.fillRect(X, Y, TILE, 5);
        if (!wall(x - 1, y)) ctx.fillRect(X, Y, 5, TILE);
        if (!wall(x + 1, y)) ctx.fillRect(X + TILE - 5, Y, 5, TILE);
      }
    }
    return [];
  }
  renderUnder(ctx, now) {
    // Sello de entrada.
    const s = this.start || (this.start = this.startPos());
    ctx.save();
    ctx.strokeStyle = '#a050ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.45 + 0.15 * Math.sin(now * 2);
    for (const r of [30, 44]) { ctx.beginPath(); ctx.ellipse(s.x, s.y, r, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    // Círculo de los pilares dormidos (se llena al quedarse dentro) y del que está en curso.
    for (const o of this.pillars) {
      if (o.state === 3 || (this.trial && this.trial !== o)) continue;
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = this.biome.jefe.color; ctx.lineWidth = 3;
      ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.ellipse(o.x, o.y, PILLAR.r, PILLAR.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.4 + 0.15 * Math.sin(now * 3); ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now * (o.state ? 40 : 10); ctx.stroke();
      if (!o.state && o.hold) { ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(o.x, o.y, PILLAR.r, PILLAR.r * 0.6, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, o.hold / PILLAR.hold)); ctx.stroke(); }
      ctx.restore();
    }
    const C = SPR.cp && SPR.cp[`${this.biomeId}_cofre`];
    for (const c of this.chests) {
      this.shadow(ctx, c.x, c.y + 8, 26);
      if (C) this.drawSprite(ctx, C, c.open ? 1 : 0, c.x, c.y + 14, 2, false);
      else { ctx.fillStyle = c.open ? '#3a2818' : '#8a5426'; ctx.fillRect(c.x - 18, c.y - 10, 36, 24); }
    }
    // Barrido de raíces: abanico que se va a barrer.
    const g = this.guardian;
    if (g && g.windup > 0 && g.move === 'barrido') {
      const k = 1 - g.windup / WINDUP.barrido;
      ctx.save();
      ctx.fillStyle = '#ff3c28'; ctx.strokeStyle = 'rgba(255,80,50,0.8)'; ctx.lineWidth = 3;
      for (const [r, al] of [[SWEEP.r, 0.14], [SWEEP.r * k, 0.2]]) { ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, r, g.aimA - SWEEP.arc, g.aimA + SWEEP.arc); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 0.9; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, SWEEP.r, g.aimA - SWEEP.arc, g.aimA + SWEEP.arc); ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
  }
  // Charco del suelo (fuego espectral, esporas, hielo): mancha de color con burbujas o cristales.
  renderPool(ctx, h, now) {
    const a = Math.min(1, h.life * 1.5);
    ctx.globalAlpha = 0.3 * a; ctx.fillStyle = h.color;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = h.color; ctx.lineWidth = 2; ctx.stroke();
    for (let k = 0; k < 9; k++) {
      const b = k * 2.4, d = h.r * 0.8 * Math.sqrt((k + 0.5) / 9), u = (now * 0.9 + k * 0.31) % 1, x = Math.round(h.x + Math.cos(b) * d), y = Math.round(h.y + Math.sin(b) * d * 0.75);
      ctx.globalAlpha = a * (h.cold ? 0.8 : 1 - u); ctx.fillStyle = k % 3 ? h.color : '#ffffff';
      if (h.cold) { ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x, y - 12 - (k % 3) * 4); ctx.lineTo(x + 4, y); ctx.fill(); } else ctx.fillRect(x - 2, Math.round(y - u * 22) - 2, 4, 4);
    }
  }
  renderProp(ctx, o) {
    const set = SPR.cp && SPR.cp[`${this.biomeId}_${o.prop}`];
    if (!set) { this.drawSprite(ctx, SPR.rock, 0, o.x, o.y, 3, false); return; }
    this.shadow(ctx, o.x, o.y - 3, set.w * 0.8);
    if (o.prop === 'monolito') { this.drawSprite(ctx, set, o.state === 3 ? 5 : o.state ? 1 + Math.floor(performance.now() / 150) % 4 : 0, o.x, o.y, 2, false); return; }
    // Los objetos con dos dibujos son variantes; los de cuatro o más, una animación.
    const n = set.frames.length, f = n > 2 ? Math.floor(performance.now() / 130 + o.v) % n : o.v % n;
    this.drawSprite(ctx, set, f, o.x, o.y, 2, n <= 2 && o.v % 3 === 0);
  }
  renderTop(ctx) {
    const G = glows[this.biomeId] || (glows[this.biomeId] = makeGlow(110, this.biome.glow)), c = this.cam, now = performance.now() / 1000;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const o of this.props) {
      if (!(o.light || o.state === 1 || o.state === 2) || Math.abs(o.x - this.camX) > 1100 || Math.abs(o.y - this.camY) > 900 || !c) continue;
      ctx.globalAlpha = 0.6 + Math.sin(now * 5 + o.x) * 0.08;
      ctx.drawImage(G, o.x - G.width / 2, o.y - 34 - G.height / 2);
    }
    if (this.boss && this.boss.hp > 0 && this.state !== 'complete') { ctx.globalAlpha = 0.4; ctx.drawImage(G, this.boss.x - G.width, this.boss.y - 60 - G.height, G.width * 2, G.height * 2); }
    for (const pr of this.projectiles) if (pr.soul) { ctx.globalAlpha = 1; drawFx(ctx, 'soul', Math.floor(now * 12) % 4, pr.x, pr.y, 2); }
    ctx.restore();
    // Escarcha en los bordes de quien está helado.
    const p = this.player;
    if (this.chillT > 0 && !p.dead) { ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#a8e8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 20, 9, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  }
  // Cofres y pilares en el minimapa cuando ya se vio su sala.
  renderMinimap(mm) {
    super.renderMinimap(mm);
    const ctx = mm.getContext('2d'), k = mm.width / MAP_W / TILE;
    const seen = (c) => this.petIs('basilisco') || this.explored[Math.floor(c.y / TILE) * MAP_W + Math.floor(c.x / TILE)];
    ctx.fillStyle = '#e070ff';
    for (const o of this.pillars) if (o.state < 3 && seen(o)) ctx.fillRect(o.x * k - 2, o.y * k - 5, 5, 9);
    ctx.fillStyle = '#ffd060';
    for (const c of this.chests) if (!c.open && seen(c)) ctx.fillRect(c.x * k - 2, c.y * k - 2, 5, 5);
  }
}
