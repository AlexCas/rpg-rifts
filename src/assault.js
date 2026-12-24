// Asalto a los antiguos: combate contra un jefe antiguo en una arena circular.
// Es una Rift sin reloj, sin criaturas ni altares: solo el antiguo y sus mecánicas por barra de vida.
// Cada antiguo suelta objetos de una sola ranura, de todas las rarezas, con probabilidad de primigenio.
import { TILE, MAP_W, MAP_H, scale, LEECH, MAX_LEVEL, DMG_STEP } from './config.js';
import { Rift, fmt } from './rift.js';
import { generateArena } from './map.js';
import { assaultLoot, assaultOrbs, makeUnique, UNIQUE_CHANCE, UNIQUE_ORB_CHANCE } from './loot.js';
import { SPR, drawFx } from './sprites.js';
import { eggChance, rollEgg } from './mascotas.js';
import { GEM_DROP } from './gemas.js';
import { knight } from './caballero.js';
import { bufon } from './malakar.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Radio de la arena en baldosas.
export const ARENA_R = 13;
const CX = (MAP_W * TILE) / 2, CY = (MAP_H * TILE) / 2, R = ARENA_R * TILE;

// Cada barra de vida de un antiguo vale un tercio de la vida entera de un Heraldo de su nivel
// (pensado para que el combate dure unos 5 minutos).
const GUARDIAN_HP = 40 * 38 / 3;

// Antiguos. slot: la ranura de los objetos que suelta. Los que no tienen entrada aquí aparecen como "Próximamente".
//  - bars: barras de vida. thresholds: [mecánica, barra a la que se activa].
//  - moves: patrones normales; anchoredMoves: los que usa quieto en el centro (si tiene mecánicas así).
export const ANCIENTS = {
  demonio: {
    name: 'Azrakhar', title: 'el Ala Carmesí', slot: 'casco', spr: 'demonio', r: 46, speed: 85, color: '#a01818',
    bars: 10, thresholds: [['pilares', 7], ['giro', 5], ['colores', 3]],
    moves: ['blast', 'nova', 'volley', 'charge'], anchoredMoves: ['blast', 'nova', 'volley'],
    desc: 'Demonio alado de sangre antigua, señor de un culto olvidado. Sus cuernos coronaron a reyes muertos hace siglos.',
    primalNames: ['Cuernos de Azrakhar', 'Yelmo del Ala Carmesí', 'Corona del Antiguo Alado'],
  },
  sucubo: {
    name: 'Nyxara', title: 'la Súcubo del Velo', slot: 'botas', spr: 'sucubo', r: 40, speed: 105, color: '#a05070',
    bars: 12, thresholds: [['patron', 10], ['guia', 7], ['simon', 5], ['frenesi', 2]],
    moves: ['charge', 'claws', 'blink', 'bolts'],
    desc: 'Súcubo de alas violetas que habita entre los pliegues del Velo. Nadie que haya oído su voz recuerda cómo volvió.',
    primalNames: ['Pasos de Nyxara', 'Botas del Ala Violeta', 'Sandalias del Deseo Velado'],
  },
  necro: {
    name: 'Morthis', title: 'el Segador Velado', slot: 'pecho', spr: 'necro', floats: true, sprScaleArt: 2.75, r: 42, speed: 80, color: '#2a3a2a', teleport: true,
    bars: 12, thresholds: [['jaulas', 10], ['faros', 7], ['luz', 5], ['oscuridad', 1]],
    moves: ['reap', 'pools', 'wall', 'fear'],
    desc: 'Nigromante encapuchado que cosecha las almas perdidas en el Velo. Su guadaña es más antigua que el propio campamento.',
    primalNames: ['Manto del Segador', 'Coraza de Morthis', 'Sudario Verde'],
  },
  // Su código está en src/caballero.js. barHp: vida por barra respecto a los demás (unos 6 min de combate).
  caballero: {
    name: 'Draventh', title: 'el Caballero Negro', slot: 'guantes', spr: 'caballero', floats: true, sprScaleArt: 2.6, r: 44, speed: 80, color: '#1a2a5a',
    bars: 15, barHp: 0.8, knight: true,
    thresholds: [['franjas', 10], ['espada', 7], ['suelo', 5], ['tinieblas', 3], ['ceguera', 1]],
    moves: [],
    desc: 'Demonio encerrado en una armadura negra que arde en azul. Su mandoble lucha solo mientras él espera con los brazos cruzados.',
    primalNames: ['Guanteletes de Draventh', 'Puños del Caballero Negro', 'Manoplas del Mandoble Azul'],
  },
  // Su código está en src/malakar.js, y el nivel de plataformas en src/juguetes.js.
  malakar: {
    name: 'Malakar', title: 'el Bufón del Caos', slot: 'arma', spr: 'malakar', sprScaleArt: 2.4, r: 42, speed: 95, color: '#8f1c2a',
    bars: 10, bufon: true,
    thresholds: [['sarcofago', 7], ['plataformas', 5], ['sierras', 3], ['juguetes', 1]],
    moves: [],
    desc: 'Demonio del caos con cara de payaso. Su circo no cierra nunca, porque el público no puede irse.',
    primalNames: {
      arcanista: ['Cetro del Bufón', 'Varita de la Última Función'],
      centinela: ['Mandoble de la Carcajada', 'Partepistas de Malakar'],
      gunner: ['Rifle de Feria', 'Trueno de la Gran Carpa'],
      monje: ['Puños del Saltimbanqui', 'Nudilleras de Cascabel'],
      necromancer: ['Guadaña del Telón Rojo', 'Segadora de Risas'],
      druida: ['Cayado del Circo Marchito', 'Rama del Titiritero'],
    },
  },
};
// ---------- Tormento ----------
// Capas de dificultad que el jugador elige antes de desafiar a un antiguo, para que siga siendo un reto
// cuando su equipo ya supera el nivel del asalto. Cada Tormento sube la vida y el daño del antiguo,
// le da afijos al azar y mejora el botín (ver tormentMods y assaultLoot/assaultOrbs en loot.js).
// No hay tope: cada Tormento cuenta como TORMENT_LEVELS niveles de dificultad y sube la vida del antiguo un 10%
// compuesto (x2.6 en T10, x6.7 en T20) y su daño un 6% (x1.8 en T10, x3.2 en T20), lo mismo que crece el resto
// del contenido en esos niveles desde la dificultad MAX_LEVEL (ver scale en config.js).
export const TORMENT_LEVELS = 2;
export const TORMENT_HP_STEP = 1.1;
export const TORMENT_DMG_STEP = 1.06;
// Tormento más alto disponible: como la profundidad de las grietas, vencer a cualquier antiguo
// en un Tormento abre el siguiente. best: récord por antiguo (profile.tormentBest).
export function tormentUnlocked(best = {}) {
  return Math.max(-1, ...Object.values(best)) + 1;
}
export function tormentMods(t) {
  return {
    hp: Math.pow(TORMENT_HP_STEP, t), // vida del antiguo
    dmg: Math.pow(TORMENT_DMG_STEP, t), // daño del antiguo
    affixes: t <= 0 ? 0 : t <= 2 ? 1 : t <= 5 ? 2 : 3, // afijos al azar en cada combate
    levels: TORMENT_LEVELS * t, // dificultad por encima del nivel del asalto
    reward: 1 + 0.2 * t, // oro (los antiguos no dan experiencia)
  };
}
// Afijos de Tormento: se eligen al azar al empezar cada combate.
export const TORMENT_AFFIXES = {
  ardiente: { name: 'Suelo ardiente', color: '#ff7a2a', desc: 'brotan charcos de fuego por la arena (resistencia a efectos)' },
  andanada: { name: 'Andanada', color: '#c890ff', desc: 'ráfagas de proyectiles desde el borde de la arena (defensa contra proyectiles)' },
  escolta: { name: 'Escolta', color: '#8aa8ff', desc: 'invoca élites marcados que luchan a su lado' },
  escudado: { name: 'Égida', color: '#f0f0a0', desc: 'se vuelve inmune unos segundos cada poco' },
  gelido: { name: 'Escarcha', color: '#8ad4ff', desc: 'hiela el suelo bajo tus pies' },
  furioso: { name: 'Furioso', color: '#ff5050', desc: 'ataca más a menudo y se mueve más rápido' },
};

// Orden de las ranuras en el menú del portal.
export const ANCIENT_SLOTS = ['casco', 'arma', 'pecho', 'guantes', 'botas', 'anillo', 'amuleto'];

const COLORS = {
  azul: { name: 'azul', main: '#4a9aff', light: '#a8d4ff', glow: 'rgba(70,150,255,' },
  rojo: { name: 'roja', main: '#ff3a3a', light: '#ffb0a0', glow: 'rgba(255,60,50,' },
  verde: { name: 'verde', main: '#40e070', light: '#b0ffc0', glow: 'rgba(60,220,110,' },
};
// Mecánicas en las que el jefe sigue atacando (las demás lo dejan quieto e invulnerable).
const FAM = { azul: 'blue', rojo: 'red', verde: 'green' }; // color de mecánica -> familia de efectos
const FIGHTING = { colores: true, frenesi: true };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class Assault extends Rift {
  constructor(opts) {
    super({ ...opts, bestiary: 'osario' });
    this.assaultId = opts.ancient in ANCIENTS ? opts.ancient : 'demonio';
    this.A = ANCIENTS[this.assaultId];
    this.torment = Math.max(0, opts.torment | 0);
    this.tMods = tormentMods(this.torment);
    this.tAffixes = shuffle(Object.keys(TORMENT_AFFIXES)).slice(0, this.tMods.affixes);
    this.tTimers = { ardiente: 4, andanada: 6, escolta: 12 };
    this.tVolleys = []; // andanadas avisadas que aún no se han disparado
    this.arena = { x: CX, y: CY, r: R };
    this.state = 'guardian';
    this.time = Infinity;
    // Toda la arena se ve en el minimapa desde el principio.
    this.explored.fill(1);
    this.newlyExplored = this.map.floor.slice();
    this.pools = []; // áreas de color de la barra 3 de Azrakhar
    this.horbs = []; this.mageSpot = null; this.gorb = null; this.cpillars = []; // mecánicas de Nyxara
    this.marks = []; this.poisons = []; // pozos de veneno de Morthis
    this.bowls = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
      this.bowls.push([CX + Math.cos(a) * (R - 26), CY + Math.sin(a) * (R - 26)]);
    }
    this.spawnBoss();
  }

  // El antiguo y su escolta no llevan el extra de las grietas, pero su daño crece un 12% por nivel
  // (como la vida y la armadura del equipo) en vez del 13% de scale.dmg.
  enemyDmgMult() { return Math.pow(1.12 / DMG_STEP, Math.min(this.L, MAX_LEVEL) - 1); }
  difficulty() { return this.L + this.tMods.levels; }
  leechRule() { return LEECH.assault; }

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
    const T = this.tMods;
    g.bar = GUARDIAN_HP * scale.hp(L) * T.hp * (A.barHp || 1);
    g.hp = g.maxHp = g.bar * A.bars;
    g.dmg = g.baseDmg = 20 * scale.dmg(L) * this.enemyDmgMult() * T.dmg;
    g.r = A.r; g.speed = A.speed; g.color = A.color; g.progress = 0; g.xp = 0; g.atkCd = 1.9;
    // Afijos de Tormento: Escarcha usa la lógica de los élites; los demás se llevan en updateTorment.
    g.affixes = this.tAffixes.filter((k) => k === 'gelido');
    if (this.tAffixes.includes('furioso')) { g.atkCd *= 0.8; g.speed *= 1.25; }
    g.shieldCd = 6;
    g.aggro = true; g.atkT = 2.5; g.fearCd = 8; g.mech = null; g.done = {}; g.lastMove = null;
    this.guardian = g;
    this.boss = g;
    if (A.knight) this.knightInit(g);
    if (A.bufon) this.bufonInit(g);
    this.shake = 12;
    this.onMessage(`¡${g.name} despierta!`, '#ff5040');
    if (this.torment) {
      const names = this.tAffixes.map((k) => TORMENT_AFFIXES[k].name).join(' · ');
      this.onMessage(`Tormento ${this.torment}${names ? ` · ${names}` : ''}`, '#ff8a5a');
    }
  }
  // Mecánicas en las que el antiguo no pelea: los afijos de Tormento se detienen para no estorbarlas.
  calm(g) { return !!g.mech && !FIGHTING[g.mech.kind]; }
  updateAffixes(m, dt) {
    if (m === this.boss && this.calm(m)) return;
    super.updateAffixes(m, dt);
  }
  updateTorment(g, dt) {
    const p = this.player, has = (k) => this.tAffixes.includes(k), tm = this.tTimers;
    // Las andanadas avisadas se disparan aunque empiece una mecánica.
    for (const v of this.tVolleys) {
      if ((v.t -= dt) > 0) continue;
      v.dead = true;
      const base = Math.atan2(p.y - v.y, p.x - v.x), life = (2 * R) / 250;
      for (let i = -3; i <= 3; i++) {
        const a = base + i * 0.11;
        this.projectiles.push({ x: v.x, y: v.y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 8, dmg: g.dmg * 0.7, life, owner: 'enemy', src: g, color: '#c890ff', fx: 'ember' });
      }
    }
    this.tVolleys = this.tVolleys.filter((v) => !v.dead);
    if (this.calm(g)) { g.shieldT = 0; return; }
    if (has('escudado')) {
      if (g.shieldT > 0) g.shieldT -= dt;
      else if ((g.shieldCd -= dt) <= 0) {
        g.shieldT = 2; g.shieldCd = rand(8, 11);
        this.text(g.x, g.y - g.r - 20, 'Égida', TORMENT_AFFIXES.escudado.color, 15);
      }
    }
    if (has('ardiente') && (tm.ardiente -= dt) <= 0) {
      tm.ardiente = 5;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, r = i ? rand(120, 260) : 0;
        const pos = this.clampIn(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 50);
        this.hazards.push({ owner: 'enemy', x: pos.x, y: pos.y, r: 55, t: 1.1, max: 1.1, dmg: g.dmg * 0.8, life: 6, dps: g.dmg * 0.45, color: '#ff6a2a', kind: 'fire' });
      }
    }
    if (has('andanada') && (tm.andanada -= dt) <= 0) {
      tm.andanada = 6.5;
      const a = Math.random() * Math.PI * 2, x = CX + Math.cos(a) * (R - 30), y = CY + Math.sin(a) * (R - 30);
      this.tVolleys.push({ x, y, t: 0.8 });
      this.shockAt(x, y, 60, 'pink', 0.8);
    }
    if (has('escolta') && (tm.escolta -= dt) <= 0) {
      tm.escolta = 22;
      if (this.monsters.filter((m) => m.role === 'escolta').length < 4) {
        const a0 = Math.random() * Math.PI * 2;
        for (let i = 0; i < 2; i++) {
          const a = a0 + i * Math.PI, aff = [pick(['rapido', 'fortificado', 'vampirico'])];
          const m = this.spawnMonster(i ? 'brute' : 'grunt', { x: CX + Math.cos(a) * R * 0.85, y: CY + Math.sin(a) * R * 0.85 }, { elite: 'champion', affixes: aff });
          Object.assign(m, { role: 'escolta', xp: 0, progress: 0, aggro: true });
          m.hp = m.maxHp = m.maxHp * this.tMods.hp;
          m.dmg *= this.tMods.dmg;
          this.puffAt(m.x, m.y, 'violet');
        }
        this.onMessage(`${this.A.name} llama a su escolta`, TORMENT_AFFIXES.escolta.color);
      }
    }
  }
  barsLeft() { const g = this.boss; return g ? Math.max(0, Math.ceil(g.hp / g.bar - 1e-6)) : 0; }

  // Umbral de la siguiente mecánica (al bajar a ciertas barras).
  nextThreshold(g) {
    for (const [k, bars] of this.A.thresholds) if (!g.done[k]) return { k, hp: bars * g.bar };
    return null;
  }
  targetable(m) {
    if (m.invuln || m.hidden) return false;
    if (m.role === 'faro') return !m.locked;
    if (m.shieldT > 0) return false;
    const g = this.boss;
    if (m === g && g.mech && g.mech.kind === 'colores' && this.player.colorBuff !== g.tint) return false;
    return true;
  }
  damageMonster(m, hit, opts = {}) {
    const g = this.boss;
    // Faros (barra 7 de Morthis): cada golpe los gira un poco; no reciben daño.
    if (m.role === 'faro') {
      if (m.locked || m.rotCd > 0) return;
      m.rotCd = 0.3;
      m.beamA += FARO_STEP;
      const want = Math.atan2(g.y - m.y, g.x - m.x);
      if (Math.abs(angDiff(m.beamA, want)) < FARO_LOCK) {
        m.beamA = want; m.locked = true;
        this.shockAt(m.x, m.y - 40, 70, 'gold');
        if (this.monsters.filter((q) => q.role === 'faro').every((q) => q.locked)) this.lightsDone(g);
      }
      return;
    }
    if (m === g && m.hp > 0) {
      if (g.hidden) return;
      if (g.shieldT > 0) { super.damageMonster(m, hit, opts); return; } // Égida: el golpe no cuenta
      if (g.mech && g.mech.kind === 'colores' && !g.invuln && this.player.colorBuff !== g.tint) {
        if (Math.random() < 0.3) this.text(m.x, m.y - m.r - 10, this.player.colorBuff ? 'Color equivocado' : 'Sin efecto', COLORS[g.tint].light, 12);
        return;
      }
      // Ningún golpe se salta una mecánica: la vida se detiene en el umbral.
      const th = !g.mech && this.nextThreshold(g);
      if (th && m.hp - hit.amount <= th.hp + g.bar * 1e-6) {
        super.damageMonster(m, { ...hit, amount: Math.max(0, m.hp - th.hp) }, opts);
        this.startMech(g, th.k);
        return;
      }
      super.damageMonster(m, hit, opts);
      if (g.mech && g.mech.kind === 'colores' && g.hp <= 2 * g.bar && g.hp > 0) this.endMech(g);
      return;
    }
    super.damageMonster(m, hit, opts);
  }

  startMech(g, kind) {
    g.done[kind] = true;
    g.shieldT = 0;
    if (this.A.bufon) {
      for (const m of this.monsters) if (m.role === 'escolta') { m.hp = 0; this.puffAt(m.x, m.y, 'violet'); }
      this.startBufonMech(g, kind);
      return;
    }
    if (this.A.knight) {
      // Tinieblas y ceguera no detienen el combate: no son mecánicas en las que se retire.
      if (kind !== 'tinieblas' && kind !== 'ceguera') {
        for (const m of this.monsters) if (m.role === 'escolta') { m.hp = 0; this.puffAt(m.x, m.y, 'violet'); }
      }
      this.startKnightMech(g, kind);
      return;
    }
    // La escolta de Tormento se retira durante las mecánicas en las que el antiguo no pelea.
    if (!FIGHTING[kind]) {
      for (const m of this.monsters) if (m.role === 'escolta') { m.hp = 0; this.puffAt(m.x, m.y, 'violet'); }
    }
    g.mech = { kind, phase: 'move', t: 0 };
    g.invuln = true;
    g.windup = 0; g.charging = 0; g.volley = null; g.move = null; g.hidden = false;
    this.shake = 8;
    const N = this.A.name;
    const msg = {
      pilares: `${N} llama a sus magos: ¡acaba con ellos y destruye los pilares!`,
      giro: `${N} va a girar: ¡quédate en el cono verde!`,
      colores: `${N} resplandece: ¡toca el área de su color para poder herirlo!`,
      patron: `${N} estalla en colores: memoriza el orden y atrapa los orbes del mago en ese orden.`,
      guia: `${N} invoca tres pilares: lleva cada orbe al pilar de su color sin que te toque.`,
      simon: `${N} divide la arena: recuerda los conos que se iluminan y párate en ellos en orden.`,
      frenesi: `¡${N} entra en frenesí! Haz que sus embestidas rompan los pilares.`,
      jaulas: `${N} encadena a tres civiles: ¡rompe la jaula que arrastra antes de que llegue a él!`,
      faros: `${N} se envuelve en sombras: golpea los faros hasta que lo alumbren.`,
      luz: `${N} alza su linterna: ¡escóndete de la luz!`,
      oscuridad: `${N} te arrastra a la oscuridad…`,
    }[kind];
    if (kind === 'frenesi') {
      // El frenesí no la lleva al centro ni la hace invulnerable.
      g.invuln = false; g.mech.phase = 'run';
      g.frenzy = true; g.dmg = g.baseDmg * 1.2;
      this.spawnColorPillars();
    }
    this.onMessage(msg, '#d0b0ff');
  }
  endMech(g) {
    if (this.A.knight) { this.knightEndMech(g); return; }
    const kind = g.mech && g.mech.kind;
    g.mech = null; g.invuln = false; g.tint = null; g.atkT = 1.2; g.flashColor = null;
    g.frenzy = false; g.dmg = g.baseDmg;
    this.player.colorBuff = null;
    this.pools = [];
    this.horbs = []; this.mageSpot = null; this.gorb = null; this.cpillars = [];
    this.monsters = this.monsters.filter((m) => !(m.role === 'jaula' || m.role === 'faro'));
    if (kind === 'colores') this.onMessage(`${this.A.name} pierde su resplandor`, '#ffd23a');
    else if (kind === 'frenesi') this.onMessage(`${this.A.name} sale del frenesí`, '#ffd23a');
    else this.onMessage(`${this.A.name} vuelve a ser vulnerable`, '#ffd23a');
  }

  updateGuardian(g, dt, d) {
    if (this.A.knight) { this.updateKnight(g, dt, d); return; }
    if (this.A.bufon) { this.updateBufon(g, dt, d); return; }
    const p = this.player;
    if (g.fearCd > 0) g.fearCd -= dt;
    if (g.mech) { this.updateMech(g, dt); if (g.mech && (!FIGHTING[g.mech.kind] || g.mech.phase === 'move')) return; }
    const anchored = !!g.mech && g.mech.kind === 'colores'; // en la barra 3 de Azrakhar se queda en el centro
    if (g.volley) { this.updateVolley(g, dt); return; }
    if (g.windup > 0) {
      g.windup -= dt;
      if (g.windup <= 0) this.bossStrike(g);
      return;
    }
    if (g.charging > 0) {
      g.charging -= dt;
      this.move(g, g.cvx * dt, g.cvy * dt);
      // Frenesí: la embestida rompe los pilares que toca.
      for (const pl of this.cpillars || []) {
        if (!pl.alive || dist2(g.x, g.y, pl.x, pl.y) > (g.r + pl.r) ** 2) continue;
        pl.alive = false;
        this.puffAt(pl.x, pl.y, FAM[pl.color]);
        this.shockAt(pl.x, pl.y, 90, FAM[pl.color]);
        this.shake = Math.max(this.shake, 10);
        const left = this.cpillars.filter((q) => q.alive).length;
        if (left) this.onMessage(`Pilar roto: quedan ${left}`, '#d0b0ff');
        else if (g.mech && g.mech.kind === 'frenesi') { g.charging = 0; this.endMech(g); return; }
      }
      if (!g.chargeHit && dist2(g.x, g.y, p.x, p.y) < (g.r + p.r) ** 2) { g.chargeHit = true; this.damagePlayer(g.dmg * 1.6, g, true); }
      if (Math.random() < 0.6) if (!this.fx(this.A.spr === 'sucubo' ? 'streak_pink' : 'streak_red', g.x - g.cvx * 0.1, g.y - 10 - g.cvy * 0.1, g.r * 1.3, 0.3, { a: Math.atan2(g.cvy, g.cvx), add: true, alpha: 0.75 })) this.puffAt(g.x, g.y + 20, 'red', 0.3);
      return;
    }
    if (g.atkT <= 0 && !p.dead) {
      const enraged = this.barsLeft() <= 2;
      g.atkT = g.atkCd * (anchored ? 1.3 : g.frenzy ? 0.75 : enraged ? 0.8 : 1);
      const moves = anchored ? this.A.anchoredMoves : this.A.moves;
      let mv = pick(moves);
      if (mv === g.lastMove) mv = pick(moves);
      // El miedo (Morthis) tiene su propio enfriamiento para no encadenarlo contra las clases a melee.
      if (mv === 'fear' && g.fearCd > 0) mv = pick(moves.filter((m) => m !== 'fear' && m !== g.lastMove));
      if (mv === 'fear') g.fearCd = FEAR_CD;
      // En frenesí embiste mucho más a menudo.
      if (g.frenzy && Math.random() < 0.6) mv = 'charge';
      g.move = g.lastMove = mv;
      g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      g.windup = { blast: 0.35, nova: 0.9, volley: 0.9, charge: 0.85, claws: 0.6, blink: 0.4, bolts: 0.45, reap: 0.6, pools: 0.4, wall: 0.8, fear: 1.3 }[mv];
      if (mv === 'blink') { g.hidden = true; this.puffAt(g.x, g.y, 'pink'); }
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
        this.hazards.push({ owner: 'enemy', x: pos.x, y: pos.y, r: 85, t: 1.1, max: 1.1, dmg: g.dmg * 2.2, color: '#ff3030', kind: 'blast', fx: 'hellfire' });
      }
    } else if (g.move === 'nova') {
      // Anillo de proyectiles que recorre el área marcada alrededor del jefe.
      const n = 26, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = ((i + off) / n) * Math.PI * 2;
        this.projectiles.push({ x: g.x, y: g.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, r: 9, dmg: g.dmg, life: NOVA_R / 340, owner: 'enemy', src: g, color: '#ff5040', fx: 'ember' });
      }
      this.shake = Math.max(this.shake, 5);
    } else if (g.move === 'volley') {
      g.volley = { a: g.aimA, n: 4, t: 0 };
    } else if (g.move === 'charge') {
      g.cvx = Math.cos(g.aimA) * 930; g.cvy = Math.sin(g.aimA) * 930; g.charging = this.chargeLen(g) / 930; g.chargeHit = false;
      this.shake = Math.max(this.shake, 6);
    } else if (g.move === 'claws' || g.move === 'claws2') {
      // Doble zarpazo en cono hacia el jugador; el segundo repite la dirección del primero.
      g.swingAt = this.elapsed; this.slashFx('claw', g, CLAW_R, g.move === 'claws' ? 1 : -1, 0.26, { kind: 'slash', x: g.x, y: g.y - 20, a: g.aimA, arc: CLAW_ARC, r: CLAW_R, t: 0.22, max: 0.22, dir: g.move === 'claws' ? 1 : -1, color: '#ff70c0' });
      if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (CLAW_R + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < CLAW_ARC / 2) this.damagePlayer(g.dmg * 1.4, g, true);
      this.shake = Math.max(this.shake, 4);
      if (g.move === 'claws') { g.move = 'claws2'; g.windup = 0.45; }
    } else if (g.move === 'blink') {
      // Reaparece a la espalda del jugador y golpea en un área.
      const back = p.facing + Math.PI, pos = this.clampIn(p.x + Math.cos(back) * 90, p.y + Math.sin(back) * 90, g.r);
      g.x = pos.x; g.y = pos.y; g.hidden = false;
      this.puffAt(g.x, g.y, 'pink');
      g.move = 'blinkHit'; g.windup = 0.7;
    } else if (g.move === 'blinkHit') {
      this.shockAt(g.x, g.y, BLINK_R, 'pink', 0.4); this.fx('vburst', g.x, g.y, BLINK_R * 0.8, 0.45);
      if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (BLINK_R + p.r) ** 2) this.damagePlayer(g.dmg * 2, g, true);
      this.shake = Math.max(this.shake, 7);
    } else if (g.move === 'bolts') {
      // Rayos que caen en varias áreas: una sobre el jugador y el resto por la arena.
      const cols = [[9, '#d01a4a'], [4, '#ff80a0'], [2, '#ffffff']];
      for (let i = 0; i < 7; i++) {
        let x, y;
        if (i === 0) { x = p.x; y = p.y; } else {
          const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (R - 60);
          x = CX + Math.cos(a) * d; y = CY + Math.sin(a) * d;
        }
        const t = 1.0 + i * 0.09;
        this.hazards.push({ owner: 'enemy', x, y, r: 70, t, max: t, dmg: g.dmg * 1.8, color: '#ff3a6a', kind: 'blast', bolt: cols, fx: 'vburst', boltFx: 'vbolt' });
      }
    } else if (g.move === 'reap' || g.move === 'reap2') {
      // Dos guadañazos avanzando hacia el jugador.
      g.swingAt = this.elapsed; this.slashFx('reap', g, REAP_R, g.move === 'reap' ? 1 : -1, 0.3, { kind: 'slash', x: g.x, y: g.y - 20, a: g.aimA, arc: REAP_ARC, r: REAP_R, t: 0.25, max: 0.25, dir: g.move === 'reap' ? 1 : -1, color: '#9dffb0' });
      if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (REAP_R + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < REAP_ARC / 2) this.damagePlayer(g.dmg * 1.5, g, true);
      this.move(g, Math.cos(g.aimA) * 70, Math.sin(g.aimA) * 70);
      this.shake = Math.max(this.shake, 5);
      // El segundo guadañazo repite la dirección del primero aunque el jugador se mueva.
      if (g.move === 'reap') { g.move = 'reap2'; g.windup = 0.45; }
    } else if (g.move === 'pools') {
      this.markPlayer();
    } else if (g.move === 'wall') {
      // Muro de proyectiles hacia donde estaba el jugador.
      const n = 13, a = g.aimA, nx = -Math.sin(a), ny = Math.cos(a);
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * (WALL_W * 2 / (n - 1));
        this.projectiles.push({ x: g.x + nx * o, y: g.y + ny * o, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, r: 10, dmg: g.dmg * 1.1, life: WALL_LEN / 300, owner: 'enemy', src: g, color: '#70ff90', fx: 'soul' });
      }
    } else if (g.move === 'fear') {
      // El ojo: quien esté dentro del área huye sin control.
      this.shockAt(g.x, g.y, FEAR_R, 'green', 0.5);
      if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (FEAR_R + p.r) ** 2) {
        p.fear = 2.2; p.fearX = g.x; p.fearY = g.y;
        this.text(p.x, p.y - 40, 'Miedo', '#9dffb0', 15);
      }
    }
  }
  chargeLen(g) { return g.frenzy ? CHARGE_LEN * 1.25 : CHARGE_LEN; }

  // ---------- Morthis: veneno, jaulas, faros, luz y oscuridad ----------
  // Encerrado en el sarcófago de Malakar o en su mundo de juguete.
  canPortal() { return super.canPortal() && !this.captive(); }
  updatePlayer(dt) {
    if (this.captive() && !this.player.dead) {
      const p = this.player;
      for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
      p.flash = Math.max(0, p.flash - dt); p.atkAnim = p.swingT = p.castT = 0;
      p.invuln = 0.1; p.moving = false;
      return;
    }
    super.updatePlayer(dt);
  }
  render(ctx, W, H, minimap, zoom = 1) {
    if (!this.toy) { super.render(ctx, W, H, minimap, zoom); return; }
    ctx.setTransform(zoom, 0, 0, zoom, 0, 0);
    ctx.imageSmoothingEnabled = false;
    this.toy.render(ctx, W, H, this, this.input.auto, performance.now() / 1000);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  markPlayer() { this.marks.push({ x: this.player.x, y: this.player.y, t: MARK_TIME }); }
  update(dt) {
    // En el mundo de juguete la arena se queda como estaba.
    if (this.toy) { this.updateClock(dt); this.updateToy(dt); return; }
    super.update(dt);
    if (this.state === 'complete') return;
    const p = this.player, g = this.boss;
    if (this.torment && g && g.hp > 0 && !p.dead) this.updateTorment(g, dt);
    // Marcas rojas que siguen al jugador y dejan un pozo de veneno.
    for (const mk of this.marks) {
      mk.t -= dt;
      const f = 1 - Math.exp(-dt * 6);
      mk.x += (p.x - mk.x) * f; mk.y += (p.y - mk.y) * f;
      if (mk.t <= 0) { mk.dead = true; this.poisons.push({ x: mk.x, y: mk.y, r: POISON_R, life: POISON_LIFE, tick: 0 }); }
    }
    this.marks = this.marks.filter((mk) => !mk.dead);
    for (const po of this.poisons) {
      po.life -= dt; po.tick -= dt;
      if (po.tick <= 0) {
        po.tick = 0.5;
        if (!p.dead && g && dist2(p.x, p.y, po.x, po.y) < (po.r + p.r * 0.5) ** 2) this.damagePlayer(g.dmg * 0.5, null, false, 'dot');
      }
    }
    this.poisons = this.poisons.filter((po) => po.life > 0);
    for (const m of this.monsters) if (m.rotCd > 0) m.rotCd -= dt;
  }
  lightsDone(g) {
    for (const m of this.monsters) if (m.role === 'faro') this.puffAt(m.x, m.y, 'gold');
    this.endMech(g);
  }
  spawnCages(g) {
    const a0 = Math.random() * Math.PI * 2;
    const cages = [];
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i * Math.PI * 2) / 3;
      const c = this.spawnMonster('grunt', { x: CX + Math.cos(a) * R * 0.8, y: CY + Math.sin(a) * R * 0.8 }, { name: 'Jaula' });
      Object.assign(c, { role: 'jaula', fixed: true, spr: 'jaula', sprScale: 3, r: 22, color: '#6a6a7a', xp: 0, progress: 0, aggro: true });
      c.hp = c.maxHp = g.bar * 0.1;
      c.shieldT = Infinity; // solo se puede romper la que está siendo arrastrada
      this.puffAt(c.x, c.y, 'green');
      cages.push(c);
    }
    return cages;
  }
  spawnBeacons(g) {
    const a0 = Math.random() * Math.PI * 2;
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i * Math.PI * 2) / 3;
      const f = this.spawnMonster('grunt', { x: CX + Math.cos(a) * R * 0.62, y: CY + Math.sin(a) * R * 0.62 }, { name: 'Faro' });
      Object.assign(f, { role: 'faro', fixed: true, spr: 'pilar_faro', sprScale: 4, r: 24, color: '#e0b030', xp: 0, progress: 0, aggro: true, locked: false, rotCd: 0 });
      f.hp = f.maxHp = 1e30;
      // Ningún faro empieza apuntando al jefe.
      const toBoss = Math.atan2(g.y - f.y, g.x - f.x);
      f.beamA = toBoss + (Math.random() < 0.5 ? 1 : -1) * rand(0.9, Math.PI);
    }
  }
  inLight(g, M) {
    const p = this.player;
    return Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), M.a)) < LIGHT_ARC / 2;
  }
  updateNecro(g, M, dt) {
    const p = this.player;
    if (M.kind === 'jaulas') {
      const c = M.cages[M.cur];
      if (!c) { this.endMech(g); return; }
      if (c.hp <= 0) return; // ya liberado (killMonster avanza)
      c.shieldT = 0;
      const dx = g.x - c.x, dy = g.y - c.y, d = Math.hypot(dx, dy);
      c.x += (dx / d) * CAGE_PULL * dt; c.y += (dy / d) * CAGE_PULL * dt;
      if (d < g.r + 26) {
        // El civil muere: el jefe se cura un cuarto de barra.
        c.hp = 0; c.dead = true;
        this.puffAt(c.x, c.y, 'green');
        const before = g.hp;
        g.hp = Math.min((this.thresholdBars('jaulas') + 1) * g.bar, g.hp + g.bar * 0.25);
        if (g.hp > before) this.text(g.x, g.y - 80, `+${fmt(g.hp - before)}`, '#60ff90', 15);
        this.onMessage('Un civil ha muerto', '#ff6060');
        this.nextCage(g, M);
      }
    } else if (M.kind === 'faros') {
      M.markT -= dt;
      if (M.markT <= 0 && !p.dead) { M.markT = 5; this.markPlayer(); }
    } else if (M.kind === 'luz') {
      M.step_t -= dt;
      const lethal = M.step === 'turn' || M.step === 'hold';
      if (M.step === 'turn') M.a += M.dir * (LIGHT_TURN / LIGHT_TURN_T) * dt;
      if (lethal && !p.dead && this.inLight(g, M)) { this.killPlayer('La luz te ha petrificado'); return; }
      if (M.step_t > 0) return;
      if (M.step === 'warn' || M.step === 'hold') {
        if (M.turns >= 3) { this.endMech(g); return; }
        M.step = 'ind'; M.step_t = 1; M.dir = Math.random() < 0.5 ? 1 : -1;
      } else if (M.step === 'ind') { M.step = 'turn'; M.step_t = LIGHT_TURN_T; }
      else if (M.step === 'turn') { M.step = 'hold'; M.step_t = 0.8; M.turns++; }
    } else if (M.kind === 'oscuridad') {
      // Ataques en cono cada 2 s y esbirros que no dejan de llegar (máximo 10).
      if (g.windup > 0) {
        g.windup -= dt;
        if (g.windup <= 0) {
          g.swingAt = this.elapsed; this.slashFx('darkreap', g, DARK_R, 1, 0.32, { kind: 'slash', x: g.x, y: g.y - 20, a: g.aimA, arc: DARK_ARC, r: DARK_R, t: 0.3, max: 0.3, dir: 1, color: '#9dffb0' });
          if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (DARK_R + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < DARK_ARC / 2) this.damagePlayer(g.dmg * 2, g, true);
          this.shake = Math.max(this.shake, 6);
        }
      }
      M.coneT -= dt;
      if (M.coneT <= 0 && !p.dead) { M.coneT = 2; g.move = 'darkcone'; g.aimA = Math.atan2(p.y - g.y, p.x - g.x); g.windup = 0.9; }
      M.spawnT -= dt;
      if (M.spawnT <= 0) {
        M.spawnT = 1.1;
        if (this.monsters.filter((m) => m.role === 'esbirro').length < 10) {
          const a = Math.random() * Math.PI * 2;
          const m = this.spawnMonster('grunt', { x: CX + Math.cos(a) * R * 0.92, y: CY + Math.sin(a) * R * 0.92 }, { name: 'Esbirro' });
          Object.assign(m, { role: 'esbirro', xp: 0, progress: 0, aggro: true, speed: 125 });
          m.hp = m.maxHp = g.bar * 0.015;
          m.dmg = g.dmg * 0.35;
        }
      }
    }
  }
  nextCage(g, M) {
    M.cur++;
    if (M.cur >= M.cages.length) this.endMech(g);
  }

  // Animaciones propias de cada antiguo (pintadas con Codixel): reposo, vuelo, conjuro, golpe y embestida.
  // Encima va un movimiento continuo hecho en el juego: flota, respira y se inclina hacia donde se mueve.
  spriteFor(m, now = 0, moving = false) {
    if (m.role === 'espada') return this.bladeLook(m);
    if (m.role === 'juguete' && SPR.banim && SPR.banim[m.spr]) return this.mobAnim(m, SPR.banim[m.spr], now, moving, m.r);
    if (this.A.bufon && m === this.boss && SPR.banim && SPR.banim.malakar) return this.bufonLook(m, now, moving);
    if (this.A.knight && m === this.boss && SPR.banim && SPR.banim.caballero) return this.knightLook(m, now, moving);
    const g = this.boss, A = m === g && SPR.banim && SPR.banim[this.A.spr];
    if (!A) return super.spriteFor(m, now, moving);
    const M = g.mech, t = this.elapsed, sc = this.A.sprScaleArt || BOSS_SCALE, fl = this.A.floats;
    // Inclinación suave según la velocidad horizontal.
    const an = g.anim || (g.anim = { t, x: g.x, lean: 0 });
    const dt = Math.max(1e-3, t - an.t);
    if (t > an.t) {
      const vx = (g.x - an.x) / dt, want = Math.max(-1, Math.min(1, vx / 450)) * 0.14;
      an.lean += (want - an.lean) * Math.min(1, dt * 6);
      an.t = t; an.x = g.x;
    }
    const pick = (set, fps, extra = {}) => ({ set, scale: sc, frame: Math.floor(t * fps) % set.frames.length, ...extra });
    const breathe = 1 + Math.sin(t * 2.6) * 0.018;
    // Embestida de perfil, mirando hacia donde va.
    if (A.charge && (g.charging > 0 || (g.windup > 0 && g.move === 'charge'))) {
      const a = g.charging > 0 ? Math.atan2(g.cvy, g.cvx) : g.aimA, left = Math.cos(a) < 0;
      const tilt = Math.max(-0.25, Math.min(0.25, Math.sin(a) * 0.3)) * (left ? -1 : 1);
      return pick(A.charge, g.charging > 0 ? 18 : 6, { flip: left, rot: g.charging > 0 ? tilt : tilt * 0.4, hover: g.charging > 0 ? 8 : 2 + Math.sin(t * 8) * 2, sy: g.charging > 0 ? 0.96 : breathe });
    }
    // Golpe cuerpo a cuerpo (garras de Nyxara, guadaña de Morthis): preparar y soltar.
    const melee = A.claw || A.reap;
    const winding = g.windup > 0 && MELEE[g.move];
    const swinging = !winding && g.swingAt !== undefined && t - g.swingAt < 0.4;
    if (melee && (winding || swinging)) {
      const n = melee.frames.length, left = Math.cos(g.aimA) < 0;
      const k = swinging ? (t - g.swingAt) / 0.4 : 0;
      const frame = swinging ? Math.min(n - 1, 1 + Math.floor(k * (n - 1))) : 0;
      const rot = (swinging ? 0.12 * Math.sin(k * Math.PI) : -0.06) * (left ? -1 : 1);
      return { set: melee, scale: sc, frame, flip: left, rot, hover: fl ? 6 + Math.sin(t * 2) * 3 : 0, sy: winding ? 0.97 : 1.02 };
    }
    const casting = (g.windup > 0 && CAST[g.move]) || g.volley || g.windupMech > 0 || (M && M.phase === 'run' && CAST_MECH[M.kind]);
    if (A.cast && casting) {
      // Sube los brazos y luego mantiene el brillo en bucle.
      const n = A.cast.frames.length, since = g.castAt === undefined ? 0 : t - g.castAt;
      if (!g.wasCasting) { g.castAt = t; g.wasCasting = true; }
      const frame = since < 0.2 ? Math.min(n - 1, Math.floor((since / 0.2) * (n - 2))) : n - 2 + (Math.floor(t * 8) % 2);
      return { set: A.cast, scale: sc, frame, hover: (fl ? 8 : 3) + Math.sin(t * 3) * 3, rot: an.lean * 0.5 + Math.sin(t * 1.7) * 0.02, sy: 1 + Math.sin(t * 10) * 0.012 };
    }
    g.wasCasting = false;
    // Se considera que camina un rato después de moverse, para no alternar paso y reposo a saltos.
    if (moving) an.moveT = t;
    const walking = an.moveT !== undefined && t - an.moveT < 0.25;
    const flying = (M && M.phase === 'move') || (M && M.kind === 'giro' && M.phase === 'run');
    if (A.walk && walking && !flying) {
      // Paso: el cuerpo sube a mitad de cada paso y baja al apoyar el pie, al ritmo de los fotogramas.
      const fps = 10, w = (fps / A.walk.frames.length) * Math.PI * 2;
      return pick(A.walk, fps, { hover: 1 + Math.abs(Math.sin(t * w)) * 3, rot: an.lean * 0.6 + Math.sin(t * w) * 0.03, sy: 1 - Math.abs(Math.cos(t * w)) * 0.02 });
    }
    if (A.fly && (flying || walking)) {
      // El vaivén va al ritmo del aleteo (8 fotogramas a 14 por segundo).
      const w = (14 / A.fly.frames.length) * Math.PI * 2;
      return pick(A.fly, 14, { hover: (fl ? 8 : 12) + Math.cos(t * w) * (fl ? 3 : 5), rot: an.lean + Math.sin(t * w * 0.5) * 0.02, sy: 1 + Math.cos(t * w) * 0.02 });
    }
    return pick(A.idle, 8, { hover: fl ? 7 + Math.sin(t * 2) * 4 : 1 + Math.sin(t * 2.6) * 1.5, rot: an.lean + Math.sin(t * 1.3) * 0.015, sy: breathe });
  }

  // ---------- Efectos (sprites de Codixel; si no cargan, formas simples) ----------
  puffAt(x, y, fam, life = 0.5) {
    const name = fam && fam !== 'violet' ? 'puff_' + fam : null;
    this.effects.push({ kind: 'poof', x, y, t: name ? life : 0.4, max: life, puff: name, color: '#8a6ad8' });
  }
  shockAt(x, y, r, fam, life = 0.5) {
    if (!this.fx('shock_' + fam, x, y, r, life, { add: true })) this.effects.push({ kind: 'ring', x, y, r, t: life, max: life, color: '#ffffff' });
  }
  slashFx(name, g, r, dir, life, fallback) {
    if (!this.fx(name, g.x, g.y - 20, r, life, { a: g.aimA, flip: dir < 0, add: true })) this.effects.push(fallback);
  }

  // Daño que ignora armadura, esquiva y escudos (mecánicas que castigan errores).
  trueDamage(amount, why) {
    const p = this.player;
    if (p.dead || this.state === 'complete') return;
    p.hp -= amount; p.flash = 0.2;
    this.text(p.x, p.y - 30, `-${fmt(amount)}`, '#ff3030', 16);
    this.shake = Math.max(this.shake, 8);
    if (p.hp <= 0.5) { if (why) this.onMessage(why, '#ff4040'); this.playerDies(); } else this.setHurt(amount);
  }
  killPlayer(why) { this.trueDamage(this.player.hp + 1, why); }

  // Pilares de colores de Nyxara (barras 7 y 2).
  spawnColorPillars() {
    this.cpillars = ['azul', 'verde', 'rojo'].map((color, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      const x = CX + Math.cos(a) * R * 0.62, y = CY + Math.sin(a) * R * 0.62;
      this.puffAt(x, y, FAM[color]);
      return { x, y, color, r: 26, alive: true };
    });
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
      this.projectiles.push({ x: g.x + nx * o, y: g.y + ny * o, vx: Math.cos(v.a) * 460, vy: Math.sin(v.a) * 460, r: 9, dmg: g.dmg * 0.8, life: VOLLEY_LEN / 460, owner: 'enemy', src: g, color: '#ff6a40', fx: 'ember' });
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
      if (this.A.teleport && d > step) {
        // Morthis no vuela: se desvanece y reaparece en el centro.
        this.puffAt(g.x, g.y, 'green');
        g.x = CX; g.y = CY;
        this.puffAt(g.x, g.y, 'green');
      } else if (d > step) { g.x += (dx / d) * step; g.y += (dy / d) * step; return; }
      g.x = CX; g.y = CY;
      M.phase = 'run'; M.t = 0;
      this.shake = 10;
      this.shockAt(g.x, g.y, 160, 'violet');
      if (M.kind === 'pilares') this.spawnPillars(g);
      else if (M.kind === 'giro') {
        M.dir = Math.random() < 0.5 ? 1 : -1; // 1: derecha (horario), -1: izquierda
        M.a = Math.atan2(p.y - g.y, p.x - g.x); // el cono empieza donde está el jugador
        M.lap = 0; M.wait = 2.6; M.tick = 0;
      } else if (M.kind === 'colores') {
        g.invuln = false;
        M.cycle = 0;
        this.colorCycle(g);
      } else if (M.kind === 'patron') {
        // Tres estallidos de color que hay que memorizar.
        M.seq = [0, 1, 2].map(() => (Math.random() < 0.5 ? 'azul' : 'rojo'));
        M.flashI = 0; M.flashT = 0.9; M.step = 'show';
      } else if (M.kind === 'guia') {
        this.spawnColorPillars();
        M.order = shuffle(['azul', 'verde', 'rojo']); M.idx = 0; M.pause = 1.6;
      } else if (M.kind === 'simon') {
        M.n = 6; M.rot = Math.random() * Math.PI * 2;
        M.seq = [];
        while (M.seq.length < 3) { const c = (Math.random() * M.n) | 0; if (c !== M.seq[M.seq.length - 1]) M.seq.push(c); }
        M.showI = 0; M.showT = 1.0; M.step = 'show'; M.lit = -1;
      } else if (M.kind === 'jaulas') {
        M.cages = this.spawnCages(g); M.cur = 0;
      } else if (M.kind === 'faros') {
        this.spawnBeacons(g); M.markT = 2;
      } else if (M.kind === 'luz') {
        M.a = Math.random() * Math.PI * 2; M.step = 'warn'; M.step_t = 1.5; M.turns = 0;
      } else if (M.kind === 'oscuridad') {
        // Se lleva al jugador al centro con él; ya puede recibir daño.
        g.invuln = false;
        this.puffAt(p.x, p.y, 'green');
        p.x = CX; p.y = CY + 170; p.fear = 0;
        this.puffAt(p.x, p.y, 'green');
        M.coneT = 1; M.spawnT = 0.5;
      }
      return;
    }
    if (M.kind === 'jaulas' || M.kind === 'faros' || M.kind === 'luz' || M.kind === 'oscuridad') { this.updateNecro(g, M, dt); return; }
    if (M.kind === 'patron') this.updatePattern(g, M, dt);
    else if (M.kind === 'guia') this.updateGuide(g, M, dt);
    else if (M.kind === 'simon') this.updateSimon(g, M, dt);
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
          this.puffAt(p.x, p.y, 'red', 0.3);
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
          this.shockAt(p.x, p.y, 40, FAM[pool.color], 0.4);
        }
      }
    }
  }
  // Barra 10 de Nyxara: patrón de estallidos y orbes del mago.
  updatePattern(g, M, dt) {
    const p = this.player;
    if (M.step === 'show') {
      M.flashT -= dt;
      if (g.flashColor && M.flashT < 0.45) g.flashColor = null;
      if (M.flashT > 0) return;
      if (M.flashI < 3) {
        const c = M.seq[M.flashI++];
        g.flashColor = c;
        this.shockAt(g.x, g.y - 30, 170, FAM[c], 0.6);
        this.shockAt(g.x, g.y - 30, 110, FAM[c], 0.45);
        this.shake = Math.max(this.shake, 6);
        M.flashT = 1.0;
        return;
      }
      // Aparece el mago (no se le puede atacar) y empieza a lanzar orbes cada 2 s.
      const a = Math.random() * Math.PI * 2;
      this.mageSpot = { x: CX + Math.cos(a) * R * 0.82, y: CY + Math.sin(a) * R * 0.82 };
      this.puffAt(this.mageSpot.x, this.mageSpot.y, 'cold');
      this.horbs = []; M.batch = []; M.throwT = 1.0; M.got = 0; M.wrong = 0; M.step = 'orbs';
      return;
    }
    M.throwT -= dt;
    if (M.throwT <= 0) {
      M.throwT = 2;
      // Tandas de 5 orbes: siempre traen los colores del patrón, mezclados con otros dos.
      if (!M.batch.length) M.batch = shuffle([...M.seq, Math.random() < 0.5 ? 'azul' : 'rojo', Math.random() < 0.5 ? 'azul' : 'rojo']);
      const m = this.mageSpot;
      this.horbs.push({ x: m.x, y: m.y - 30, color: M.batch.shift() });
    }
    const cap = (this.thresholdBars('patron') + 1) * g.bar;
    for (const o of this.horbs) {
      const dx = g.x - o.x, dy = g.y - 40 - o.y, d = Math.hypot(dx, dy);
      o.x += (dx / d) * HEAL_ORB_SPEED * dt; o.y += (dy / d) * HEAL_ORB_SPEED * dt;
      if (!p.dead && dist2(o.x, o.y, p.x, p.y - 10) < (14 + p.r) ** 2) {
        o.dead = true;
        if (o.color === M.seq[M.got]) {
          M.got++;
          this.shockAt(p.x, p.y, 46, 'white', 0.4);
          if (M.got >= 3) { this.puffAt(this.mageSpot.x, this.mageSpot.y, 'cold'); this.endMech(g); return; }
        } else {
          M.wrong++;
          if (M.wrong >= 2) this.killPlayer('Dos orbes en el orden equivocado…');
          else this.trueDamage(p.hp * 0.5);
          if (p.dead) return;
        }
      } else if (d < 26) {
        o.dead = true;
        const before = g.hp;
        g.hp = Math.min(cap, Math.max(g.hp, g.hp + g.bar * HEAL_ORB));
        if (g.hp > before) this.text(g.x + rand(-20, 20), g.y - 80, `+${fmt(g.hp - before)}`, '#60ff90', 14);
        this.shockAt(g.x, g.y - 40, 50, 'green', 0.35);
      }
    }
    this.horbs = this.horbs.filter((o) => !o.dead);
  }
  thresholdBars(k) { const t = this.A.thresholds.find((x) => x[0] === k); return t ? t[1] : 0; }

  // Barra 7 de Nyxara: orbe que persigue al jugador y hay que llevar al pilar de su color.
  updateGuide(g, M, dt) {
    const p = this.player;
    if (!this.gorb) {
      M.pause -= dt;
      if (M.pause > 0) return;
      this.gorb = { x: g.x, y: g.y - 50, color: M.order[M.idx], t: GUIDE_TIME };
      this.shockAt(g.x, g.y - 50, 60, FAM[this.gorb.color], 0.4);
      return;
    }
    const o = this.gorb;
    o.t -= dt;
    const dx = p.x - o.x, dy = p.y - 10 - o.y, d = Math.hypot(dx, dy) || 1;
    o.x += (dx / d) * GUIDE_SPEED * dt; o.y += (dy / d) * GUIDE_SPEED * dt;
    if (!p.dead && d < 16 + p.r) { this.gorb = null; this.killPlayer('El orbe te ha consumido'); return; }
    for (const pl of this.cpillars) {
      if (dist2(o.x, o.y, pl.x, pl.y - 30) > (pl.r + 18) ** 2) continue;
      this.gorb = null;
      if (pl.color !== o.color) { this.killPlayer(`${this.A.name} castiga el error`); return; }
      this.shockAt(pl.x, pl.y - 30, 80, FAM[pl.color]);
      M.idx++; M.pause = 1.4;
      if (M.idx >= 3) this.endMech(g);
      return;
    }
    if (o.t <= 0) { this.gorb = null; this.killPlayer('Se acabó el tiempo del orbe'); }
  }

  // Barra 5 de Nyxara: Simón dice con conos alrededor del jefe.
  coneOf(g, M, x, y) {
    const a = Math.atan2(y - g.y, x - g.x) - M.rot, w = (Math.PI * 2) / M.n;
    return ((Math.floor(a / w) % M.n) + M.n) % M.n;
  }
  updateSimon(g, M, dt) {
    const p = this.player;
    if (M.boomT > 0) M.boomT -= dt;
    if (M.step === 'show') {
      M.showT -= dt;
      if (M.showT > 0.35) return;
      if (M.showT > 0) { M.lit = -1; return; }
      if (M.showI < 3) { M.lit = M.seq[M.showI++]; M.showT = 1.15; return; }
      M.step = 'play'; M.i = 0; M.left = SIMON_TIME; M.lit = -1;
      return;
    }
    M.left -= dt;
    if (M.left > 0) return;
    const want = M.seq[M.i];
    M.boomT = 0.6; M.boomSafe = want;
    this.shake = 12;
    if (!p.dead && this.coneOf(g, M, p.x, p.y) !== want) { this.killPlayer('No estabas en el cono correcto'); return; }
    M.i++; M.left = SIMON_TIME;
    if (M.i >= 3) this.endMech(g);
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
      this.puffAt(px, py, 'violet');
      this.puffAt(mx, my, 'cold');
    }
  }

  colorCycle(g) {
    const M = g.mech;
    M.cycle++;
    M.cycleT = COLOR_CYCLE;
    g.tint = Math.random() < 0.5 ? 'azul' : 'rojo';
    this.shockAt(g.x, g.y, 140, FAM[g.tint], 0.6);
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
      this.puffAt(m.x, m.y, 'cold');
      if (m.pillar) m.pillar.shieldT = 0;
      this.onMessage('Mago abatido: su pilar ya se puede destruir', '#a8d4ff');
      return;
    }
    if (m.role === 'pilar') {
      // Al romperse, el pilar estalla alrededor: hay que alejarse.
      this.puffAt(m.x, m.y, 'violet');
      const g = this.boss;
      this.hazards.push({ owner: 'enemy', x: m.x, y: m.y, r: 140, t: 1.3, max: 1.3, dmg: (g ? g.dmg : 20) * 3, color: '#ff3030', kind: 'blast', fx: 'hellfire' });
      this.shake = Math.max(this.shake, 6);
      return;
    }
    if (m.role === 'jaula') {
      // Civil liberado: Morthis pasa a la siguiente jaula.
      this.puffAt(m.x, m.y, 'gold');
      this.text(m.x, m.y - 50, 'Civil liberado', '#9dffb0', 15);
      const g = this.boss;
      if (g && g.mech && g.mech.kind === 'jaulas') this.nextCage(g, g.mech);
      return;
    }
    if (m.role === 'escolta') {
      this.kills++;
      this.puffAt(m.x, m.y, 'violet');
      this.dropGold(m.x, m.y, 4);
      if (Math.random() < 0.3) this.drops.push({ kind: 'globe', x: m.x, y: m.y, bob: 0 });
      return;
    }
    if (m.role === 'espada') {
      this.kills++;
      this.bladeDefeated(m);
      return;
    }
    if (m.role === 'juguete') {
      this.kills++;
      this.toyDown(m);
      return;
    }
    if (m.role === 'esbirro') {
      this.kills++;
      this.puffAt(m.x, m.y, 'green', 0.4);
      return;
    }
    if (m === this.boss) {
      this.kills++;
      const look = this.spriteFor(m);
      this.effects.push({ kind: 'corpse', set: look.set, scale: look.scale, x: m.x, y: m.y + m.r * 0.6, flip: this.player.x < m.x, t: 1.2, max: 1.2 });
      const items = assaultLoot(this.A.slot, this.itemLevel(), this.cls, this.A.primalNames, this.torment, this.difficulty());
      if (Math.random() < UNIQUE_CHANCE(this.torment)) items.push(makeUnique(this.itemLevel(), this.cls, this.difficulty()));
      items.forEach((it, i) => {
        const a = (i / items.length) * Math.PI * 2, pos = this.clampIn(m.x + Math.cos(a) * 80, m.y + Math.sin(a) * 60, 30);
        this.drops.push({ kind: 'item', item: it, x: pos.x, y: pos.y, bob: Math.random() * 6 });
      });
      // Huevo de mascota. eggDry: victorias seguidas sin ninguno (lo pone main.js).
      if (Math.random() < eggChance(this.torment, this.eggDry)) {
        const pos = this.clampIn(m.x, m.y + 30, 30);
        this.drops.push({ kind: 'egg', egg: rollEgg(this.assaultId, this.torment), x: pos.x, y: pos.y, bob: 0 });
      }
      for (let i = 0; i < 6; i++) this.dropGold(m.x + rand(-60, 60), m.y + rand(-50, 50), 12 * this.tMods.reward);
      if (Math.random() < GEM_DROP.assault) this.dropGem(m.x, m.y);
      // Susurros: los primigenios y los únicos solo caen de los antiguos.
      const orbs = assaultOrbs(this.torment);
      if (Math.random() < UNIQUE_ORB_CHANCE) orbs.push('unico');
      for (const q of orbs) { const pos = this.clampIn(m.x + rand(-60, 60), m.y + rand(-50, 50), 30); this.dropOrb(pos.x, pos.y, q); }
      this.completeRift();
      return;
    }
    super.killMonster(m);
  }
  playerDies() {
    super.playerDies();
    this.player.fear = 0;
    this.knightReset();
    this.bufonReset();
    this.marks = []; this.poisons = [];
    this.pools = []; this.horbs = []; this.mageSpot = null; this.gorb = null; this.cpillars = [];
  }
  completeRift() {
    this.state = 'complete';
    this.guardian = null;
    this.monsters = [];
    this.hazards = [];
    this.projectiles = [];
    this.pools = []; this.marks = []; this.poisons = [];
    this.horbs = []; this.mageSpot = null; this.gorb = null; this.cpillars = [];
    this.player.colorBuff = null;
    this.knightReset();
    this.bufonReset();
    if (this.K) { this.K.blind = false; this.K.dark = null; } // para poder recoger el botín
    this.shake = 15;
    this.onMessage(`¡${this.A.name} ha caído!`, '#ffd23a');
    this.stay();
  }

  // ---------- Render ----------
  renderFloor(ctx, camX, camY, W, H, now) {
    if (this.J) return this.renderCircus(ctx, camX, camY, W, H);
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
    grd.addColorStop(0, this.J ? 'rgba(200,90,50,0.2)' : 'rgba(90,50,180,0.16)'); grd.addColorStop(1, 'rgba(20,30,90,0)');
    ctx.fillStyle = grd; ctx.fillRect(CX - R, CY - R, R * 2, R * 2);
    ctx.globalCompositeOperation = 'source-over';
    if (this.K) this.renderKnightUnder(ctx, g, now);
    if (this.J) this.renderBufonUnder(ctx, g, now);
    // Áreas de color (barra 3).
    for (const pl of this.pools) {
      const C = COLORS[pl.color], fade = Math.min(1, pl.life / 0.6), pulse = 0.5 + 0.5 * Math.sin(now * 6);
      const rs = SPR.fx && SPR.fx['rune_' + pl.color];
      if (rs) {
        ctx.globalAlpha = (0.55 + 0.15 * pulse) * fade;
        drawFx(ctx, 'rune_' + pl.color, Math.floor(now * 8) % rs.frames.length, pl.x, pl.y, (pl.r * 2) / (rs.w - 4));
        ctx.globalAlpha = 0.9 * fade; ctx.strokeStyle = C.light; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (pl.life / pl.max)); ctx.stroke();
        continue;
      }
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
    // Pozos de veneno y marcas rojas que siguen al jugador (Morthis).
    const vs = SPR.fx && SPR.fx.venom;
    for (const po of this.poisons) {
      const fade = Math.min(1, po.life / 0.8);
      if (vs) {
        ctx.globalAlpha = 0.9 * fade;
        drawFx(ctx, 'venom', Math.floor(now * 7 + po.x) % vs.frames.length, po.x, po.y, (po.r * 2) / (vs.w - 2) * 1.08);
        continue;
      }
      ctx.globalAlpha = 0.42 * fade; ctx.fillStyle = '#2f9a3a';
      ctx.beginPath(); ctx.ellipse(po.x, po.y, po.r, po.r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.8 * fade; ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(po.x, po.y, po.r, po.r * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#b8ffb0';
      for (let k = 0; k < 5; k++) {
        const ph = (now * 0.8 + k * 0.37 + po.x * 0.01) % 1;
        const bx = po.x + Math.cos(k * 2.4 + po.y) * po.r * 0.55, by = po.y + Math.sin(k * 1.7 + po.x) * po.r * 0.4 - ph * 14;
        ctx.globalAlpha = (1 - ph) * 0.9 * fade;
        ctx.beginPath(); ctx.arc(bx, by, 2 + 3 * ph, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const mk of this.marks) {
      const k = 1 - mk.t / MARK_TIME;
      ctx.globalAlpha = 0.18 + 0.2 * k; ctx.fillStyle = '#ff2020';
      ctx.beginPath(); ctx.ellipse(mk.x, mk.y, POISON_R, POISON_R * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(mk.x, mk.y, POISON_R * k, POISON_R * 0.75 * k, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (g && g.hp > 0) {
      const M = g.mech;
      if (M && M.phase === 'run' && (M.kind === 'faros' || M.kind === 'luz')) this.renderLights(ctx, g, M, now);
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
          const len = tele === 'volley' ? VOLLEY_LEN : this.chargeLen(g) + g.r, w = tele === 'volley' ? VOLLEY_W : g.r;
          ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.aimA);
          ctx.beginPath(); ctx.rect(0, -w, len, w * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        } else if (tele === 'claws' || tele === 'claws2') {
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, CLAW_R, g.aimA - CLAW_ARC / 2, g.aimA + CLAW_ARC / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (tele === 'blinkHit') {
          ctx.beginPath(); ctx.arc(g.x, g.y, BLINK_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (tele === 'reap' || tele === 'reap2' || tele === 'darkcone') {
          const r = tele === 'darkcone' ? DARK_R : REAP_R, arc = tele === 'darkcone' ? DARK_ARC : REAP_ARC;
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, r, g.aimA - arc / 2, g.aimA + arc / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        } else if (tele === 'wall') {
          ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.aimA);
          ctx.beginPath(); ctx.rect(0, -WALL_W, WALL_LEN, WALL_W * 2); ctx.fill(); ctx.stroke();
          ctx.restore();
        } else if (tele === 'fear') {
          ctx.beginPath(); ctx.arc(g.x, g.y, FEAR_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // Conos de Nyxara (barra 5).
      if (M && M.kind === 'simon' && M.phase === 'run') this.renderSimon(ctx, g, M, now);
      // Frenesí: aura roja.
      if (g.frenzy) {
        ctx.strokeStyle = '#ff3040'; ctx.lineWidth = 4; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(now * 14);
        ctx.beginPath(); ctx.ellipse(g.x, g.y + g.r * 0.55, g.r * 1.5, g.r * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Resplandor del color del jefe (barra 3 de Azrakhar, estallidos de Nyxara).
      if (g.tint || g.flashColor) {
        const C = COLORS[g.tint || g.flashColor];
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

  // Haces de los faros (barra 7) y cono de luz de Morthis (barra 5).
  renderLights(ctx, g, M, now) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cone = (x, y, a, arc, r, col, al) => {
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, col + al + ')'); gr.addColorStop(1, col + '0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, a - arc / 2, a + arc / 2); ctx.closePath(); ctx.fill();
    };
    if (M.kind === 'faros') {
      for (const f of this.monsters) {
        if (f.role !== 'faro') continue;
        cone(f.x, f.y - 40, f.beamA, 0.32, f.locked ? Math.hypot(g.x - f.x, g.y - f.y) + 40 : R * 1.3, 'rgba(255,230,140,', f.locked ? 0.55 : 0.35);
      }
    } else {
      const lethal = M.step === 'turn' || M.step === 'hold';
      cone(g.x, g.y, M.a, LIGHT_ARC, R * 2.1, 'rgba(255,245,190,', lethal ? 0.75 : 0.22 + 0.1 * Math.sin(now * 10));
      if (M.step === 'ind') {
        // Indicador de 1 s con el sentido del giro.
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fff6c0'; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now * 16);
        for (let k = 0; k < 3; k++) {
          const rr = R * (0.3 + 0.2 * k), ah = M.a + M.dir * (LIGHT_ARC / 2 + 0.1);
          const x = g.x + Math.cos(ah) * rr, y = g.y + Math.sin(ah) * rr, t = ah + (M.dir * Math.PI) / 2;
          ctx.save(); ctx.translate(x, y); ctx.rotate(t);
          ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -13); ctx.lineTo(-10, 13); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
  // Oscuridad (última barra de Morthis): solo se ve alrededor del jefe.
  renderTop(ctx, now) {
    const g = this.boss;
    if (this.K) this.renderKnightTop(ctx, now);
    if (!g || g.hp <= 0 || !g.mech || g.mech.kind !== 'oscuridad' || g.mech.phase !== 'run') return;
    const hole = 280 + 12 * Math.sin(now * 2), big = 2400;
    const gr = ctx.createRadialGradient(g.x, g.y, hole * 0.55, g.x, g.y, hole);
    gr.addColorStop(0, 'rgba(2,4,6,0)'); gr.addColorStop(1, 'rgba(2,4,6,0.97)');
    ctx.fillStyle = gr;
    ctx.fillRect(g.x - big, g.y - big, big * 2, big * 2);
  }
  // Haz con sprite de Codixel repetido a lo largo de la línea.
  beamFx(ctx, name, x1, y1, x2, y2, sc, now) {
    const bs = SPR.fx && SPR.fx[name];
    if (!bs) return false;
    const L = Math.hypot(x2 - x1, y2 - y1), seg = bs.w * sc, f = bs.frames[Math.floor(now * 12) % bs.frames.length];
    ctx.save();
    ctx.translate(x1, y1); ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    for (let d = 0; d < L; d += seg) {
      const w = Math.min(seg, L - d);
      ctx.drawImage(f, 0, 0, (w / seg) * bs.w, bs.h, Math.round(d), Math.round(-(bs.h * sc) / 2), Math.ceil(w), Math.round(bs.h * sc));
    }
    ctx.restore();
    return true;
  }
  renderSimon(ctx, g, M, now) {
    const w = (Math.PI * 2) / M.n, RR = R + 4;
    for (let i = 0; i < M.n; i++) {
      const a0 = M.rot + i * w, a1 = a0 + w;
      let fill = null, alpha = 0;
      if (M.lit === i) { fill = '#e8d0ff'; alpha = 0.45; }
      else if (M.boomT > 0) { fill = i === M.boomSafe ? '#40ff70' : '#ff2020'; alpha = 0.45 * (M.boomT / 0.6); }
      if (fill) {
        ctx.globalAlpha = alpha; ctx.fillStyle = fill;
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, RR, a0, a1); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#b080ff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + Math.cos(a0) * RR, g.y + Math.sin(a0) * RR); ctx.stroke();
    }
    // Cuenta atrás hasta la próxima explosión.
    if (M.step === 'play') {
      const k = Math.max(0, M.left / SIMON_TIME);
      ctx.globalAlpha = 0.9; ctx.strokeStyle = k < 0.3 ? '#ff5050' : '#e0c8ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(g.x, g.y - 30, 105, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = i < M.i ? 0.35 : 1; ctx.fillRect(Math.round(g.x - 22 + i * 18) - 5, Math.round(g.y - 150), 10, 10); }
    }
    ctx.globalAlpha = 1;
  }

  // Orbes de colores con brillo.
  drawOrb(ctx, x, y, color, r, now) {
    const C = COLORS[color];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    gg.addColorStop(0, C.glow + '0.7)'); gg.addColorStop(1, C.glow + '0)');
    ctx.fillStyle = gg; ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
    ctx.restore();
    const os = SPR.fx && SPR.fx['orb_' + color];
    if (os) { drawFx(ctx, 'orb_' + color, Math.floor(now * 10) % os.frames.length, x, y, ((r + 2) * 2) / (os.w - 2) * 1.3); return; }
    ctx.fillStyle = '#0d0910'; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.main; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.light; ctx.fillRect(Math.round(x - r * 0.45), Math.round(y - r * 0.55), Math.max(2, Math.round(r * 0.4)), Math.max(2, Math.round(r * 0.4)));
  }

  renderOver(ctx, now) {
    const g = this.boss;
    if (!g || g.hp <= 0) return;
    if (this.K) this.renderKnightOver(ctx, g, now);
    if (this.J) this.renderBufonOver(ctx, g, now);
    // Pilares de colores (barras 7 y 2 de Nyxara).
    for (const pl of this.cpillars || []) {
      if (!pl.alive) continue;
      const set = SPR['pilar_' + pl.color];
      if (set) this.drawSprite(ctx, set, 0, pl.x, pl.y + 6, 4, false);
    }
    // Mago y orbes de curación (barra 10).
    if (this.mageSpot) {
      const m = this.mageSpot;
      this.shadow(ctx, m.x, m.y + 2, 16);
      this.drawSprite(ctx, SPR.mago, Math.floor(now * 3) % 2, m.x, m.y + 4, 3, m.x > g.x);
    }
    for (const o of this.horbs || []) this.drawOrb(ctx, o.x, o.y, o.color, 9, now);
    const M = g.mech;
    if (M && M.kind === 'patron' && M.step === 'orbs') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = i < M.got ? 1 : 0.3;
        ctx.fillRect(Math.round(g.x - 22 + i * 18) - 5, Math.round(g.y - 150), 10, 10);
      }
      ctx.globalAlpha = 1;
    }
    // Orbe que persigue (barra 7) con su tiempo restante.
    if (this.gorb) {
      const o = this.gorb;
      this.drawOrb(ctx, o.x, o.y, o.color, 13, now);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(o.x, o.y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, o.t / GUIDE_TIME)); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (M && M.kind === 'guia' && M.phase === 'run' && M.idx < 3 && M.pause < 1) {
      this.drawOrb(ctx, g.x, g.y - 50, M.order[M.idx], 4 + 9 * (1 - Math.max(0, M.pause)), now);
    }
    // Ojo sobre Morthis antes del miedo.
    if (g.windup > 0 && g.move === 'fear' && SPR.fx && SPR.fx.eye) {
      const es = SPR.fx.eye, open = Math.min(1, (1.3 - g.windup) / 0.5);
      drawFx(ctx, 'eye', Math.round(open * (es.frames.length - 1)), g.x, g.y - 175, 3);
    } else if (g.windup > 0 && g.move === 'fear') {
      const ey = g.y - 175, open = Math.min(1, (1.3 - g.windup) / 0.5);
      ctx.fillStyle = '#0a140c'; ctx.beginPath(); ctx.ellipse(g.x, ey, 30, 16 * open + 1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#c8ffb0'; ctx.beginPath(); ctx.arc(g.x, ey, 8 * open, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(g.x, ey, 2.5, 7 * open, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Láser verde de Morthis a cada jaula.
    if (M && M.kind === 'jaulas') {
      for (const c of M.cages || []) {
        if (c.hp <= 0) continue;
        const pulled = c === M.cages[M.cur];
        if (this.beamFx(ctx, 'beam_green', g.x, g.y - 60, c.x, c.y - 30, pulled ? 3.5 : 2.2, now)) continue;
        for (const [w, col, al] of [[pulled ? 12 : 7, '#30c050', 0.3], [pulled ? 5 : 3, '#70ff90', 0.8], [2, '#e8ffe8', 1]]) {
          ctx.globalAlpha = al * (0.75 + 0.25 * Math.sin(now * 25 + c.x)); ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(g.x, g.y - 60); ctx.lineTo(c.x, c.y - 30); ctx.stroke();
        }
      }
    }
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
      if (this.beamFx(ctx, 'beam_cold', m.x, m.y - 30, px, py, 3, now) && this.beamFx(ctx, 'beam_green', px, py, g.x, g.y - 50, 2.6, now)) continue;
      beam(m.x, m.y - 30, px, py, '#4a9aff', '#e0f4ff', 6);
      beam(px, py, g.x, g.y - 50, '#60ff90', '#e8ffe8', 5);
    }
    ctx.restore();
  }
}

// Tamaños de las telegrafías (deben coincidir con los ataques).
const NOVA_R = 270;
const BOSS_SCALE = 3; // escala de los jefes con animaciones de Codixel
const MELEE = { claws: true, claws2: true, reap: true, reap2: true, darkcone: true };
const CAST = { blast: true, nova: true, volley: true, bolts: true, pools: true, wall: true, fear: true, blink: false };
const CAST_MECH = { colores: true, pilares: true, patron: true, guia: true, simon: true, jaulas: true, faros: true, luz: true };
const VOLLEY_LEN = 470, VOLLEY_W = 78;
const CHARGE_LEN = 420;
const SPIN_LAP = 8; // segundos por vuelta del cono
const SPIN_ARC = 0.95; // ancho del cono seguro (radianes, unos 54°)
const COLOR_CYCLE = 10;
const CLAW_R = 165, CLAW_ARC = 1.7; // doble zarpazo
const BLINK_R = 125; // golpe al reaparecer a la espalda
const HEAL_ORB_SPEED = 120, HEAL_ORB = 0.3; // orbes del mago (barra 10): velocidad y curación en barras
const GUIDE_SPEED = 160, GUIDE_TIME = 5; // orbe que persigue (barra 7)
const SIMON_TIME = 5; // segundos entre explosiones de los conos (barra 5)
// Morthis
const REAP_R = 200, REAP_ARC = 1.9; // guadañazos
const WALL_W = 170, WALL_LEN = 520; // muro de proyectiles (medio ancho, alcance)
const FEAR_R = 280; // área del ojo
const FEAR_CD = 14; // segundos mínimos entre dos miedos de Morthis
const MARK_TIME = 2, POISON_R = 70, POISON_LIFE = 10; // marca roja y pozo de veneno
const FARO_STEP = Math.PI / 9, FARO_LOCK = 0.21; // giro por golpe (20°) y tolerancia para fijarse
const CAGE_PULL = 45; // velocidad con la que arrastra cada jaula
const LIGHT_ARC = (Math.PI * 2) / 3, LIGHT_TURN = Math.PI, LIGHT_TURN_T = 2.2; // cono de luz (barra 5)
const DARK_R = 320, DARK_ARC = 1.2; // conos en la oscuridad (barra 1)
// Curación por mago vivo, en fracción de una barra por segundo. Con un juego limpio (unos 20 s para
// los 4 magos y pilares) el jefe recupera alrededor de media barra.
const MAGE_HEAL = 0.01;
// Draventh (src/caballero.js) y Malakar (src/malakar.js) se mezclan en la clase.
Object.assign(Assault.prototype, knight, bufon);
