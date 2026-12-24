// Horda sin fin: modo roguelike de oleadas infinitas. Se empieza desde cero (ni el equipo ni los talentos
// cuentan), las armas atacan solas y el jugador solo se mueve y usa su habilidad de movilidad.
// Matar suelta orbes de experiencia y, a veces, gemas en bruto (la moneda del Joyero: aquí no hay oro); al subir de nivel se elige una mejora; los cofres de élites y Heraldos suben armas y,
// si un arma está al máximo y se tiene su pasivo, la evolucionan. No hay final: se juega hasta caer.
// Es una Rift con otro mapa, otra población y otro reloj. main.js dibuja la elección (this.choice).
import { TILE, MAP_W, MAP_H, CLASSES, BESTIARIES, ELITE_AFFIXES, scale } from './config.js';
import { Rift } from './rift.js';
import { computeStats, rollItem, rollOrbWeighted } from './loot.js';
import { SPR, drawFx } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const EDGE = 5; // baldosas de bosque en el borde del claro
const CX = MAP_W * TILE / 2, CY = MAP_H * TILE / 2;

export const MAX_WEAPONS = 5;
export const MAX_PASSIVES = 5;
export const MAX_LV = 5; // el nivel 6 es la evolución, que solo sale de un cofre
const EVO = MAX_LV + 1;
const MOB_CAP = 170; // criaturas vivas a la vez
const XP_CAP = 260; // orbes en el suelo; los que sobran se suman a otro
const REROLLS = 3;

// ---------- Equilibrio ----------
export const HORDE = {
  // Vida y daño de las criaturas según el minuto. Desde el 10 crecen cada vez más rápido, para que toda partida acabe.
  hp: (m) => (0.4 + 0.24 * m) * Math.pow(1.1, m) * Math.pow(1.12, Math.max(0, m - 10)),
  dmg: (m) => (0.42 + 0.065 * m) * Math.pow(1.03, m) * Math.pow(1.1, Math.max(0, m - 12)),
  speed: (m) => Math.min(1.75, 1.1 + 0.035 * m),
  // Criaturas que intenta mantener vivas y cuántas repone por segundo.
  alive: (m) => Math.min(MOB_CAP, 16 + 13 * m),
  rate: (m) => Math.min(30, 3 + 1.8 * m),
  need: (lv) => Math.round(5 + 8 * (lv - 1) + 0.45 * (lv - 1) ** 2),
  role: { archer: 0.6, brute: 0.75 }, // en una horda, flechas y pisotones llegan de todas partes: pegan menos
  bossHp: 26, // vida del Heraldo respecto a un cuerpo a cuerpo del mismo minuto
};
// Experiencia por criatura. Solo una parte suelta orbe (XP_RATE), y ese orbe vale lo de todas: el suelo queda
// más limpio y se sube de nivel al mismo ritmo.
const XP_RATE = 0.4;
const XP = { swarm: 1, grunt: 2, archer: 3, brute: 6 };
// Gemas en bruto: probabilidad de una criatura normal y cuántas sueltan élites, Heraldos y la carta de gemas.
export const ROUGH = { chance: 0.025, elite: 5, herald: 15, card: 4 };
// Qué criaturas salen cada minuto (pesos). Pasada la lista, se repite desde el minuto 5.
const WAVES = [
  { swarm: 6, grunt: 4 }, { grunt: 8, swarm: 3 }, { grunt: 6, archer: 1.5, swarm: 4 }, { swarm: 12, brute: 0.6 }, { grunt: 7, archer: 1.5, brute: 1 },
  { swarm: 8, grunt: 6, brute: 1 }, { grunt: 8, archer: 2 }, { brute: 3, swarm: 8 }, { grunt: 8, archer: 1.5, brute: 1.5 }, { swarm: 10, grunt: 5, archer: 1, brute: 2 },
];
const waveAt = (min) => WAVES[min < WAVES.length ? min : 5 + ((min - 5) % (WAVES.length - 5))];

// ---------- Mejoras ----------
// slot: objeto cuyo icono representa al pasivo.
export const PASSIVES = {
  furia: { name: 'Furia', slot: 'arma', desc: '+15% de daño' },
  celeridad: { name: 'Celeridad', slot: 'guantes', desc: '+8% de velocidad de ataque de todas las armas' },
  expansion: { name: 'Expansión', slot: 'casco', desc: '+12% de área' },
  vigor: { name: 'Vigor', slot: 'pecho', desc: '+15% de vida y +10 de armadura' },
  zancada: { name: 'Zancada', slot: 'botas', desc: '+8% de velocidad de movimiento' },
  precision: { name: 'Precisión', slot: 'anillo', desc: '+7% de crítico y +15% de daño crítico' },
  codicia: { name: 'Codicia', slot: 'amuleto', desc: '+35% de alcance para recoger y +8% de experiencia' },
};
// Armas comunes a todas las clases. lv: qué da cada nivel. evo: evolución y el pasivo que pide.
const WEAPONS = {
  runas: {
    name: 'Runas orbitantes', passive: 'celeridad',
    lv: ['Dos runas giran a tu alrededor y golpean lo que tocan.', 'Una runa más.', '+30% de daño y giran más lejos.', 'Una runa más.', 'Una runa más y +30% de daño.'],
    evo: ['Corona de runas', 'Dos anillos de runas que giran en sentidos opuestos.'],
  },
  aura: {
    name: 'Halo de Umbra', passive: 'vigor',
    lv: ['Un halo daña sin parar a las criaturas cercanas.', '+30% de daño.', 'Área mayor y ralentiza.', '+30% de daño.', 'Área mayor y +30% de daño.'],
    evo: ['Halo devorador', 'El doble de daño, y te cura con cada criatura que muere dentro.'],
  },
  rayo: {
    name: 'Tormenta', passive: 'precision',
    lv: ['Un rayo cae sobre una criatura al azar.', 'Un rayo más.', '+35% de daño y área.', 'Un rayo más.', 'Dos rayos más.'],
    evo: ['Tempestad', 'Cada rayo salta a tres criaturas cercanas.'],
  },
  esquirlas: {
    name: 'Esquirlas de hielo', passive: 'expansion',
    lv: ['Lanza 5 esquirlas en todas direcciones.', '2 esquirlas más.', '+35% de daño y ralentizan.', '3 esquirlas más.', 'Atraviesan a las criaturas.'],
    evo: ['Ventisca', 'Doble andanada, y un anillo gélido congela a tu alrededor.'],
  },
  brasas: {
    name: 'Brasas', passive: 'furia',
    lv: ['Prende el suelo bajo una criatura cercana.', 'Un fuego más.', '+35% de daño y duran más.', 'Un fuego más.', 'Área mayor y +35% de daño.'],
    evo: ['Lluvia ígnea', 'Un meteoro cae sobre cada fuego.'],
  },
  guadana: {
    name: 'Guadaña errante', passive: 'zancada',
    lv: ['Una guadaña sale girando, atraviesa todo y vuelve a ti.', '+30% de daño.', 'Una guadaña más.', '+30% de daño y tamaño.', 'Una guadaña más.'],
    evo: ['Siega eterna', 'Seis guadañas gigantes en todas direcciones.'],
  },
  almas: {
    name: 'Almas en pena', passive: 'codicia',
    lv: ['Una calavera persigue a una criatura y estalla.', 'Una calavera más.', '+35% de daño y estallido mayor.', 'Una calavera más.', 'Dos calaveras más.'],
    evo: ['Legión', 'El doble de calaveras, y cada estallido suelta una más.'],
  },
};
// Armas de clase: el ataque básico (con el que se empieza) y la habilidad secundaria, que se lanza sola.
const BASIC_LV = {
  arcanista: { three: 'Dispara 3 saetas en abanico.', five: 'Las saetas atraviesan a las criaturas.', evo: ['Saeta del Eclipse', 'Mucho más daño y velocidad, y las saetas queman.'] },
  centinela: { three: 'Un arco mucho más amplio y largo.', five: 'Cada Tajo lanza una onda de acero.', evo: ['Tajo del Coloso', 'Mucho más daño y velocidad, y mayor alcance.'] },
  gunner: { three: 'Dispara 3 balas en abanico.', five: 'Las balas atraviesan a las criaturas.', evo: ['Plomo infinito', 'Mucho más daño y velocidad de disparo.'] },
  monje: { three: 'Un arco mucho más amplio.', five: 'Cada golpe suelta una onda de luz.', evo: ['Puño del Alba', 'Mucho más daño y velocidad, y cada quinto golpe cae un rayo.'] },
  necromancer: { three: 'Un arco mucho más amplio y largo.', five: 'Cada Siega lanza una medialuna espectral.', evo: ['Siega del Fin', 'Mucho más daño y velocidad, y remata a las criaturas malheridas.'] },
  druida: { three: 'Dispara 3 espinas en abanico.', five: 'Las espinas atraviesan a las criaturas.', evo: ['Espina Ancestral', 'Mucho más daño y velocidad de ataque.'] },
};
const SIG = {
  arcanista: { three: 'Deja el suelo ardiendo.', five: 'Suelta además 3 cometas.', evo: ['Cielo en llamas', 'Cae dos veces y cubre un área enorme.'], reach: 460, cd: 4,
    tal: (l) => ({ a1: 3 * (l - 1), a3: l >= 3 ? 1 : 0, a6: l >= 5 ? 1 : 0, a4: l >= EVO ? 4 : 0 }) },
  centinela: { three: 'Llega más lejos.', five: 'Sigue girando: 4 golpes más.', evo: ['Huracán de acero', 'Gira el doble y llega aún más lejos.'], reach: 130, cd: 3.2,
    tal: (l) => ({ s4: 2 * (l - 1), s5: l >= EVO ? 5 : l >= 3 ? 2 : 0, s6: l >= 5 ? 1 : 0 }) },
  gunner: { three: 'Dispara dos balas.', five: 'Dispara tres balas.', evo: ['Bala de Umbra', 'Tiros cargados: más anchos y con más del doble de daño.'], reach: 480, cd: 3.2, name: 'Tiro perforante', icon: 'combo_franco',
    tal: (l) => ({ hDmg: 24 * (l - 1) + (l >= 5 ? 18 : 0), hBeams: l >= 5 ? 3 : l >= 3 ? 2 : 1, hLen: l >= EVO ? 3 : 0 }) },
  monje: { three: 'Más alcance y las marcas saltan al morir.', five: 'Hace estallar las marcas.', evo: ['Juicio final', 'Golpea en las cuatro direcciones.'], reach: 140, cd: 2.8,
    tal: (l) => ({ j1: 2 * (l - 1), j2: l >= 3 ? 3 : 0, j3: l >= 3 ? 1 : 0, j6: l >= 5 ? 1 : 0 }) },
  necromancer: { three: 'Cada mano deja un esqueleto que pelea a tu lado.', five: 'Brotan dos manos más a los lados.', evo: ['Necrópolis', 'La mano brota dos veces, cubre más y atrapa a las criaturas.'], reach: 380, cd: 3.2,
    tal: (l) => ({ h1: 2 * (l - 1), hordeBones: l >= 3 ? 1 : 0, h6: l >= 5 ? 1 : 0, h2: l >= EVO ? 3 : 0, h3: l >= EVO ? 1 : 0 }) },
  druida: { three: 'Cada vez sueltan un espíritu del bosque.', five: 'Al terminar estallan en espinas.', evo: ['Bosque Devorador', 'Brotan dos veces, cubren más y curan el doble.'], reach: 360, cd: 3.2,
    tal: (l) => ({ k2: 2 * (l - 1), hordeWisp: l >= 3 ? 1 : 0, k3: l >= 5 ? 1 : 0, k4: l >= EVO ? 3 : 0, k5: l >= EVO ? 5 : 0 }) },
};

// Todas las armas que puede llevar una clase: { id: definición }.
export function hordeWeapons(cls) {
  const [b, s] = CLASSES[cls].skills, B = BASIC_LV[cls], S = SIG[cls];
  return {
    basico: { name: b.name, skill: b.id, passive: 'furia', lv: ['Tu ataque básico.', '+30% de daño.', B.three, '+30% de daño y +15% de velocidad.', B.five], evo: B.evo },
    clase: { name: S.name || s.name, skill: s.id, icon: S.icon || s.id, passive: 'expansion', lv: ['Tu habilidad de clase se lanza sola.', '+25% de daño y se lanza antes.', S.three, '+25% de daño y se lanza antes.', S.five], evo: S.evo },
    ...WEAPONS,
  };
}

// Estadísticas de partida: la clase a rango 1 con un arma sencilla, igual para todos.
function baseStats(cls) {
  return computeStats({ cls, level: 1, talents: {}, paragon: { dmg: 0, life: 0, crit: 0, critDmg: 0 }, equipped: { arma: { slot: 'arma', min: 8, max: 12, affixes: [], cls } } });
}

export class Horde extends Rift {
  // rewardLevel: profundidad del personaje; decide la experiencia y el límite del botín, no la dificultad.
  constructor({ rewardLevel, input, onEnd, ...opts }) {
    // Entrada propia: siempre automática y solo con el movimiento y la movilidad.
    const wrapped = { keys: input.keys, stick: input.stick, pressed: new Set(), mouse: { left: false, right: false }, world: input.world, auto: true };
    super({
      ...opts, level: 1, stats: { ...baseStats(opts.cls), powers: new Set(), talents: {} }, input: wrapped,
      onEnd: (r) => onEnd({ ...r, level: rewardLevel, rough: this.rough, horde: { level: this.lv, build: this.build() } }),
    });
    this.rawInput = input;
    this.horde = true;
    this.rough = 0; // gemas en bruto recogidas
    this.rewardL = rewardLevel;
    this.C = { ...CLASSES[this.cls] };
    this.base = baseStats(this.cls);
    this.W = hordeWeapons(this.cls);
    this.weapons = { basico: 1 }; // id -> nivel (EVO = evolucionada)
    this.passives = {}; // id -> nivel
    this.lv = 1; this.exp = 0; this.pending = 0;
    this.choice = null; // { type: 'nivel'|'cofre', cards } mientras espera al jugador
    this.rerolls = REROLLS;
    this.xpOrbs = []; this.finds = []; // finds: cofres e imanes
    this.blades = []; this.skulls = []; this.queue = [];
    this.wt = {}; this.wAng = 0; this.spawnAcc = 0;
    this.minute = 0; this.halfDone = -1; this.bosses = 0;
    this.time = Infinity;
    this.acts = shuffle(Object.keys(BESTIARIES));
    if (BESTIARIES[opts.bestiary]) this.acts = [opts.bestiary, ...this.acts.filter((k) => k !== opts.bestiary)];
    this.setAct(0);
    this.view = this.view || { w: 1280, h: 720 };
    this.explored.fill(1);
    this.newlyExplored = this.map.floor.slice();
    this.recalc();
    this.player.hp = this.player.maxHp;
  }

  // ---------- Reglas distintas de una grieta ----------
  enemyDmgMult() { return HORDE.dmg(this.elapsed / 60); }
  startPos() { return { x: CX, y: CY }; }
  // Claro de bosque abierto con rocas y estatuas sueltas que estorban el paso.
  makeMap() {
    const grid = new Uint8Array(MAP_W * MAP_H), floor = [], shade = new Uint8Array(MAP_W * MAP_H);
    this.props = [];
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const i = y * MAP_W + x;
      shade[i] = (Math.random() * 255) | 0;
      if (x < EDGE || y < EDGE || x >= MAP_W - EDGE || y >= MAP_H - EDGE) grid[i] = 1;
    }
    for (let k = 0; k < 110; k++) {
      const x = EDGE + 2 + ((Math.random() * (MAP_W - EDGE * 2 - 4)) | 0), y = EDGE + 2 + ((Math.random() * (MAP_H - EDGE * 2 - 4)) | 0);
      if (dist2(x, y, MAP_W / 2, MAP_H / 2) < 36 || this.props.some((p) => dist2(p.tx, p.ty, x, y) < 16)) continue;
      grid[y * MAP_W + x] = 1;
      this.props.push({ prop: pick(['estatua', 'roca', 'roca', 'pino', 'pino', 'tronco']), v: k % 2, tx: x, ty: y, x: (x + 0.5) * TILE, y: (y + 0.85) * TILE });
    }
    // Pinos del borde, en las dos filas que se ven desde el claro.
    for (let t = EDGE - 3; t < MAP_W - EDGE + 3; t++) for (let r = 0; r < 3; r++) {
      if ((t + r) % 2) continue;
      const a = (EDGE - 1 - r + 0.5) * TILE, b = (MAP_W - EDGE + r + 0.5) * TILE, c = (t + 0.5) * TILE + ((t * 37) % 13) - 6;
      for (const [x, y] of [[c, a], [c, b + TILE * 0.4], [a, c], [b, c]]) this.props.push({ prop: 'pino', v: (t * 7 + r) % 3 ? 0 : 1, tx: -99, ty: -99, x, y });
    }
    for (let i = 0; i < grid.length; i++) if (!grid[i]) floor.push(i);
    return { grid, floor, shade };
  }
  populate() {}
  updateClock(dt) {
    if (this.state !== 'complete') this.elapsed += dt;
    else if (this.endTimer > 0) { this.endTimer -= dt; if (this.endTimer <= 0) this.finish(true); }
  }

  // ---------- Bucle ----------
  setStats() {} // las estadísticas salen de las cartas, no del equipo
  update(dt) {
    if (this.choice) return; // en pausa hasta que se elija
    this.input.pressed.clear();
    for (const k of [' ', 's2']) if (this.rawInput.pressed.has(k)) this.input.pressed.add(k);
    super.update(dt);
    if (this.state === 'complete' || this.ended) return;
    this.hitCd = Math.max(0, (this.hitCd || 0) - dt);
    this.updateWaves(dt);
    this.updateArms(dt);
    this.updateXp(dt);
    this.monsters = this.monsters.filter((m) => m.hp > 0);
    if (this.pending > 0 && !this.player.dead) { this.pending--; this.choice = { type: 'nivel', cards: this.rollCards() }; }
  }

  // ---------- Oleadas ----------
  setAct(n) {
    this.act = n;
    this.bestiaryId = this.acts[n % this.acts.length];
    this.bestiary = BESTIARIES[this.bestiaryId];
  }
  // Punto justo fuera de la pantalla, en suelo libre.
  edgePoint(dist = Math.min(1000, Math.hypot(this.view.w, this.view.h) / 2 + 50), a0 = null) {
    const p = this.player;
    for (let k = 0; k < 20; k++) {
      const a = a0 !== null && k === 0 ? a0 : Math.random() * Math.PI * 2;
      const x = p.x + Math.cos(a) * dist, y = p.y + Math.sin(a) * dist;
      if (!this.wallAt(x, y)) return { x, y };
    }
    return this.scatter(p, dist * 0.7);
  }
  spawnMonster(type, pos, opts) {
    const m = super.spawnMonster(type, pos, opts), min = this.elapsed / 60;
    m.hp *= HORDE.hp(min); m.maxHp = m.hp;
    m.dmg *= HORDE.role[type] || 1;
    m.speed *= HORDE.speed(min);
    m.aggro = true;
    return m;
  }
  updateWaves(dt) {
    const min = this.elapsed / 60, n = Math.floor(min);
    if (n > this.minute) {
      this.minute = n;
      if (n % 5 === 0) this.spawnHerald(); else this.spawnElite();
    }
    // A mitad de cada minuto, un cerco: un anillo de criaturas se cierra sobre el jugador.
    if (min >= 1.5 && min - n >= 0.5 && this.halfDone < n) { this.halfDone = n; this.encircle(); }

    const w = waveAt(n), total = Object.values(w).reduce((a, b) => a + b, 0);
    const missing = HORDE.alive(min) - this.monsters.length;
    this.spawnAcc = missing > 0 ? Math.min(missing, this.spawnAcc + HORDE.rate(min) * dt) : 0;
    let archers = this.monsters.filter((m) => m.type === 'archer').length;
    while (this.spawnAcc >= 1) {
      this.spawnAcc--;
      let r = Math.random() * total, type = 'grunt';
      for (const [k, v] of Object.entries(w)) if ((r -= v) < 0) { type = k; break; }
      if (type === 'archer' && ++archers > Math.min(12, 2 + min)) type = 'grunt'; // que no llenen la pantalla de proyectiles
      this.spawnMonster(type, this.edgePoint());
    }
    // Las criaturas que quedan muy atrás reaparecen por delante, para que huir en línea recta no sirva.
    const far = Math.min(1500, Math.hypot(this.view.w, this.view.h) / 2 + 380);
    for (const m of this.monsters) if (dist2(m.x, m.y, this.player.x, this.player.y) > far * far) { const q = this.edgePoint(); m.x = q.x; m.y = q.y; m.windup = 0; m.dashT = 0; }
  }
  spawnElite() {
    const min = this.minute, aff = shuffle(Object.keys(ELITE_AFFIXES)).slice(0, min >= 12 ? 3 : min >= 6 ? 2 : 1);
    const m = this.spawnMonster(min < 3 ? 'grunt' : pick(['grunt', 'brute']), this.edgePoint(), { elite: 'rare', affixes: aff });
    m.chest = true;
    this.onMessage(`Minuto ${min}: ${m.name} trae un cofre`, '#f2e04a');
  }
  spawnHerald() {
    // Llega el Heraldo del bestiario actual y las criaturas pasan al siguiente.
    const J = this.bestiary.jefe, min = this.minute;
    const g = this.spawnMonster('brute', this.edgePoint(520), { guardian: true, name: `${pick(J.names)}, ${J.title}` });
    g.spr = J.spr; g.moves = J.moves; g.shot = J.color;
    g.hp = g.maxHp = 40 * HORDE.bossHp * HORDE.hp(min) * (1 + 0.15 * this.bosses);
    g.dmg = 13 * scale.dmg(1) * this.enemyDmgMult();
    g.r = 40; g.speed = 95; g.color = '#d9302a'; g.atkCd = 2.2; g.chest = true;
    this.guardian = g; this.bosses++;
    this.shake = 12;
    this.onMessage(`¡${g.name} ha despertado!`, '#ff5040');
    this.setAct(min / 5);
  }
  encircle() {
    const n = Math.min(44, 18 + this.minute * 2), type = this.minute % 3 === 2 ? 'grunt' : 'swarm', d = Math.min(560, this.view.w * 0.5 + 40);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = this.player.x + Math.cos(a) * d, y = this.player.y + Math.sin(a) * d;
      if (!this.wallAt(x, y)) this.spawnMonster(type, { x, y });
    }
    this.onMessage('¡Te rodean!', '#ff9a60');
  }

  // ---------- Daño, muertes y botín ----------
  // Rodeado por decenas de criaturas, los golpes cuerpo a cuerpo se turnan: uno cada 0.15 s como mucho.
  damagePlayer(amount, source, melee = false, kind = null) {
    if (melee && source && !source.guardian && !source.elite) { if (this.hitCd > 0) return; this.hitCd = 0.15; }
    super.damagePlayer(amount, source, melee, kind);
  }
  killMonster(m) {
    this.kills++;
    const look = this.spriteFor(m), p = this.player;
    this.effects.push({ kind: 'corpse', set: look.set, scale: look.scale, x: m.x, y: m.y + m.r * 0.6, flip: p.x < m.x, t: 0.5, max: 0.5 });
    if (this.effects.length < 160) this.effects.push({ kind: 'poof', x: m.x, y: m.y, t: 0.4, color: m.color });
    if (m.affixes.includes('explosivo')) this.hazards.push({ owner: 'enemy', x: m.x, y: m.y, r: 75, t: 1, max: 1, dmg: m.dmg * 2, color: '#ffb020', kind: 'blast' });
    // Marca contagiosa (Palma del Juicio de nivel 3).
    if (m.mark > 0 && this.tal('j3')) {
      const near = this.monsters.filter((o) => o !== m && o.hp > 0 && dist2(o.x, o.y, m.x, m.y) < 180 * 180).slice(0, 3);
      for (const o of near) this.markMonster(o);
    }
    if (this.weapons.aura === EVO && dist2(m.x, m.y, p.x, p.y) < (this.auraR() + m.r) ** 2) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.004);
    // Experiencia para el personaje: por minuto rinde parecido a una grieta de su profundidad.
    this.xp += (m.guardian ? 60 : m.elite ? 15 : 0.18 * XP[m.type]) * scale.xp(this.rewardL);
    if (m.guardian) {
      if (this.guardian === m) this.guardian = this.monsters.find((o) => o.guardian && o !== m && o.hp > 0) || null;
      this.finds.push({ kind: 'cofre', big: true, x: m.x, y: m.y });
      for (let i = 0; i < 12; i++) this.dropXp(m.x + rand(-70, 70), m.y + rand(-70, 70), 10);
      for (let i = 0; i < 3; i++) this.dropItem(m.x + rand(-60, 60), m.y + rand(-60, 60), 0.03);
      for (let i = 0; i < 5; i++) this.dropRough(m.x + rand(-50, 50), m.y + rand(-50, 50), ROUGH.herald / 5);
      this.dropOrb(m.x + 30, m.y + 30, rollOrbWeighted());
      this.drops.push({ kind: 'globe', x: m.x - 30, y: m.y + 20, bob: 0 });
      this.shake = 12;
      return;
    }
    if (m.elite) {
      if (m.chest) this.finds.push({ kind: 'cofre', x: m.x, y: m.y });
      this.dropXp(m.x + 14, m.y + 10, 20);
      this.dropRough(m.x - 14, m.y + 10, ROUGH.elite);
      if (Math.random() < 0.35) this.dropItem(m.x, m.y + 24, 0);
      return;
    }
    if (Math.random() < XP_RATE) this.dropXp(m.x, m.y, XP[m.type] / XP_RATE);
    const r = Math.random();
    if (r < 0.015) this.drops.push({ kind: 'globe', x: m.x, y: m.y, bob: Math.random() * 6 });
    else if (r < 0.015 + ROUGH.chance) this.dropRough(m.x, m.y, 1);
    else if (r < 0.0165 + ROUGH.chance) this.finds.push({ kind: 'iman', x: m.x, y: m.y });
  }
  playerDies() {
    const say = this.onMessage;
    this.onMessage = () => {};
    super.playerDies();
    this.onMessage = say;
    say('La horda te ha sepultado…', '#ff4040');
  }
  dropRough(x, y, n) {
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'rough', amount: n, x, y, bob: Math.random() * 6 });
  }
  // Mismos objetos que en la grieta, pero al nivel del personaje.
  difficulty() { return this.rewardL; }
  dropItem(x, y, bonus) {
    if (this.wallAt(x, y)) { x = this.player.x; y = this.player.y; }
    this.drops.push({ kind: 'item', item: rollItem(this.itemLevel(), bonus, this.cls), x, y, bob: Math.random() * 6 });
  }

  // ---------- Orbes de experiencia y niveles ----------
  dropXp(x, y, v) {
    if (this.xpOrbs.length >= XP_CAP) { this.xpOrbs[(Math.random() * this.xpOrbs.length) | 0].v += v; return; }
    this.xpOrbs.push({ x, y, v, pull: 0 });
  }
  updateXp(dt) {
    const p = this.player, reach = 85 * (1 + 0.35 * (this.passives.codicia || 0));
    for (const g of this.xpOrbs) {
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (!g.pull && d < reach) g.pull = 160;
      if (!g.pull) continue;
      g.pull += 1100 * dt;
      const step = g.pull * dt;
      if (d < step + 14) { g.taken = true; this.gainExp(g.v); } else { g.x += (p.x - g.x) / d * step; g.y += (p.y - g.y) / d * step; }
    }
    this.xpOrbs = this.xpOrbs.filter((g) => !g.taken);
    for (const f of this.finds) {
      if (this.choice || dist2(p.x, p.y, f.x, f.y) > 42 * 42) continue;
      f.taken = true;
      if (f.kind === 'iman') { for (const g of this.xpOrbs) g.pull = g.pull || 160; this.onMessage('Todos los orbes vienen a ti', '#ff9aa0'); } else this.openChest(f.big);
    }
    this.finds = this.finds.filter((f) => !f.taken);
  }
  gainExp(v) {
    this.exp += v * (1 + 0.08 * (this.passives.codicia || 0));
    while (this.exp >= HORDE.need(this.lv)) { this.exp -= HORDE.need(this.lv); this.lv++; this.pending++; }
  }

  // ---------- Mejoras ----------
  // Cartas posibles: subir lo que se tiene y, si queda espacio, algo nuevo.
  pool() {
    const out = [], add = (kind, defs, own, max) => {
      const full = Object.keys(own).length >= max;
      for (const id of Object.keys(defs)) {
        const l = own[id] || 0;
        if (l >= MAX_LV || (!l && full)) continue;
        out.push({ kind, id, lv: l + 1, w: l ? 1.5 : 1 });
      }
    };
    add('arma', this.W, this.weapons, MAX_WEAPONS);
    add('pasivo', PASSIVES, this.passives, MAX_PASSIVES);
    return out;
  }
  rollCards() {
    const pool = this.pool(), cards = [];
    while (cards.length < 3 && pool.length) {
      let r = Math.random() * pool.reduce((a, c) => a + c.w, 0), i = 0;
      while (i < pool.length - 1 && (r -= pool[i].w) >= 0) i++;
      cards.push(pool.splice(i, 1)[0]);
    }
    // Con todo al máximo quedan vida y gemas.
    if (cards.length < 3) cards.push({ kind: 'vida' });
    if (cards.length < 3) cards.push({ kind: 'gemas' });
    return cards;
  }
  reroll() {
    if (!this.choice || this.choice.type !== 'nivel' || this.rerolls < 1) return;
    this.rerolls--;
    this.choice = { type: 'nivel', cards: this.rollCards() };
  }
  // Elige una carta (o cierra el cofre) y sigue la partida.
  choose(i) {
    const c = this.choice;
    if (!c) return;
    if (c.type === 'nivel') { if (!c.cards[i]) return; this.apply(c.cards[i]); }
    this.choice = null;
    this.player.invuln = Math.max(this.player.invuln, 0.6); // un respiro para volver a orientarse
  }
  apply(c) {
    const p = this.player;
    if (c.kind === 'vida') p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
    else if (c.kind === 'gemas') this.rough += ROUGH.card;
    else { (c.kind === 'arma' ? this.weapons : this.passives)[c.id] = c.lv; this.recalc(); }
  }
  // Cofre: evoluciona un arma lista; si no, sube al azar algo que ya se tiene (hasta 3 veces con suerte).
  openChest(big) {
    const n = big ? 3 : Math.random() < 0.15 ? 3 : 1, got = [];
    for (let k = 0; k < n; k++) {
      const evo = Object.keys(this.weapons).find((id) => this.canEvolve(id));
      const own = this.pool().filter((c) => c.lv > 1);
      const c = evo ? { kind: 'arma', id: evo, lv: EVO } : own.length ? pick(own) : { kind: 'gemas' };
      this.apply(c); got.push(c);
      if (c.kind === 'gemas') break;
    }
    this.choice = { type: 'cofre', cards: got };
  }
  canEvolve(id) { return this.weapons[id] === MAX_LV && !!this.passives[this.W[id].passive]; }
  // Textos de una carta para la interfaz.
  describe(c) {
    if (c.kind === 'vida') return { name: 'Esencia de vida', tag: 'Curación', text: 'Recupera el 30% de la vida.' };
    if (c.kind === 'gemas') return { name: 'Bolsa de gemas', tag: 'Gemas', text: `+${ROUGH.card} gemas en bruto para el Joyero.` };
    const D = c.kind === 'arma' ? this.W[c.id] : PASSIVES[c.id];
    const tag = c.lv === 1 ? 'Nuevo' : c.lv === EVO ? 'Evolución' : `Nivel ${c.lv}`;
    if (c.kind === 'pasivo') {
      const pair = Object.keys(this.weapons).filter((id) => this.W[id].passive === c.id && this.weapons[id] < EVO).map((id) => this.W[id].name);
      return { name: D.name, tag, text: `${D.desc}.`, pair: pair.length ? `Evoluciona: ${pair.join(', ')}` : '' };
    }
    if (c.lv === EVO) return { name: D.evo[0], tag, text: D.evo[1] };
    return { name: D.name, tag, text: D.lv[c.lv - 1], pair: `Evoluciona con ${PASSIVES[D.passive].name}` };
  }
  build() {
    return [...Object.entries(this.weapons).map(([id, lv]) => ({ kind: 'arma', id, lv, name: lv === EVO ? this.W[id].evo[0] : this.W[id].name, skill: this.W[id].skill, max: lv >= MAX_LV, evo: lv === EVO, ready: this.canEvolve(id) })),
      ...Object.entries(this.passives).map(([id, lv]) => ({ kind: 'pasivo', id, lv, name: PASSIVES[id].name, slot: PASSIVES[id].slot, max: lv >= MAX_LV }))];
  }
  // Vuelve a calcular las estadísticas con los pasivos y los niveles de las armas de clase.
  recalc() {
    const P = (id) => this.passives[id] || 0, st = this.st, B = this.base, b = this.weapons.basico, s = this.weapons.clase || 0;
    st.dmg = 15 * P('furia');
    st.crit = B.crit + 7 * P('precision'); st.critDmg = B.critDmg + 15 * P('precision');
    st.ms = 8 * P('zancada');
    st.armor = B.armor + 10 * P('vigor');
    const evo = b === EVO;
    st.attacksPerSec = B.attacksPerSec * (1 + 0.08 * P('celeridad')) * (b >= 4 ? 1.15 : 1) * (evo ? 1.35 : 1);
    this.C.basicCoef = CLASSES[this.cls].basicCoef * (b >= 4 ? 1.6 : b >= 2 ? 1.3 : 1) * (evo ? 1.7 : 1);
    st.powers.clear();
    if (b >= 3) st.powers.add('torrente');
    if (b >= 5) st.powers.add('eco');
    st.talents = { ...(s ? SIG[this.cls].tal(s) : {}) };
    if (evo) Object.assign(st.talents, { arcanista: { a2: 4 }, centinela: { s5: Math.max(4, st.talents.s5 || 0) }, monje: { p6: 1 }, necromancer: { n3: 1 } }[this.cls]);
    // Expansión también agranda la habilidad de clase.
    const reach = { arcanista: 'a4', centinela: 's5', gunner: 'hLen', monje: 'j2', necromancer: 'h2', druida: 'k4' }[this.cls];
    st.talents[reach] = (st.talents[reach] || 0) + P('expansion');
    const max = Math.round(B.maxHp * (1 + 0.15 * P('vigor'))), p = this.player;
    p.hp += Math.max(0, max - p.maxHp); p.maxHp = st.maxHp = max;
    this.areaM = 1 + 0.12 * P('expansion');
    this.cdM = 1 / (1 + 0.08 * P('celeridad'));
  }

  // ---------- Armas ----------
  // Repite fn cada cd segundos mientras se tenga el arma. fn devuelve false si no había objetivo.
  every(id, cd, dt, fn) {
    this.wt[id] = (this.wt[id] ?? 0.3) - dt;
    if (this.wt[id] > 0) return;
    this.wt[id] = fn() === false ? 0.15 : cd * this.cdM;
  }
  near(range, n) {
    const p = this.player;
    return shuffle(this.monsters.filter((m) => m.hp > 0 && dist2(m.x, m.y, p.x, p.y) < range * range)).slice(0, n);
  }
  hit(m, coef, opts) { this.damageMonster(m, this.rollDamage(coef, m, true), opts); }
  auraR() { const l = this.weapons.aura; return (l >= 5 ? 125 : l >= 3 ? 105 : 85) * this.areaM; }
  later(t, fn) { this.queue.push({ t, fn }); }

  updateArms(dt) {
    const p = this.player, W = this.weapons, A = this.areaM;
    for (const q of this.queue) { q.t -= dt; if (q.t <= 0) q.fn(); }
    this.queue = this.queue.filter((q) => q.t > 0);

    const S = SIG[this.cls];
    if (W.clase) this.every('clase', S.cd * (W.clase >= 4 ? 0.7 : W.clase >= 2 ? 0.85 : 1), dt, () => this.castSig(S));

    if (W.runas) {
      this.wAng += dt * 2.6 / this.cdM;
      const coef = W.runas >= 5 ? 1.6 : W.runas >= 3 ? 1.2 : 0.9;
      for (const o of this.runes()) for (const m of this.monsters) {
        if (m.hp <= 0 || (m.runeT || 0) > this.elapsed || dist2(m.x, m.y, o.x, o.y) > (m.r + 15) ** 2) continue;
        m.runeT = this.elapsed + 0.4;
        this.hit(m, coef, { kb: 110, from: p });
      }
    }
    if (W.aura) this.every('aura', 0.5, dt, () => {
      const l = W.aura, r = this.auraR(), coef = 0.32 * [1, 1.3, 1.3, 1.6, 1.9, 3.8][l - 1];
      for (const m of this.monsters) {
        if (m.hp <= 0 || dist2(m.x, m.y, p.x, p.y) > (r + m.r) ** 2) continue;
        this.hit(m, coef, { kb: 12, quiet: true });
        if (l >= 3) m.slow = Math.max(m.slow, 0.6);
      }
    });
    if (W.rayo) this.every('rayo', 2, dt, () => {
      const l = W.rayo, ts = this.near(430, l >= 5 ? 5 : l >= 4 ? 3 : l >= 2 ? 2 : 1), r = (l >= 3 ? 60 : 42) * A, coef = l >= 3 ? 3 : 2.2;
      if (!ts.length) return false;
      for (const t of ts) {
        this.effects.push({ kind: 'bolt', x: t.x, y: t.y, t: 0.3, max: 0.3, cols: [[8, '#6a4ae0'], [4, '#c0b0ff'], [2, '#ffffff']] });
        for (const m of this.monsters) if (m.hp > 0 && dist2(m.x, m.y, t.x, t.y) < (r + m.r) ** 2) this.hit(m, coef, { kb: 60, from: t });
        if (l === EVO) {
          for (const o of this.monsters.filter((m) => m !== t && m.hp > 0 && dist2(m.x, m.y, t.x, t.y) < 200 * 200).slice(0, 3)) {
            this.effects.push({ kind: 'zap', x: t.x, y: t.y - 10, x2: o.x, y2: o.y - 10, t: 0.2, color: '#c0b0ff' });
            this.hit(o, coef * 0.8, { kb: 40, from: t });
          }
        }
      }
    });
    if (W.esquirlas) this.every('esquirlas', 1.7, dt, () => {
      if (!this.near(420, 1).length) return false;
      const l = W.esquirlas;
      this.shards(l);
      if (l === EVO) { this.later(0.25, () => this.shards(l)); this.playerBlast(p.x, p.y, 130 * A, 1.2, '#8ae0ff', true, 0.9, 'ice'); }
    });
    if (W.brasas) this.every('brasas', 2.6, dt, () => {
      const l = W.brasas, ts = this.near(330, l >= 4 ? 3 : l >= 2 ? 2 : 1), r = (l >= 5 ? 78 : 58) * A;
      if (!ts.length) return false;
      for (const t of ts) {
        this.hazards.push({ owner: 'player', x: t.x, y: t.y, r, t: 0, max: 1, life: l >= 3 ? 4 : 2.8, ground: true, coef: l >= 5 ? 1.7 : l >= 3 ? 1.25 : 0.9, tick: 0, color: '#ff5a20' });
        if (l === EVO) this.hazards.push({ owner: 'player', x: t.x, y: t.y, r: r * 1.1, t: 0.6, max: 0.6, coef: 4, area: true, color: '#ff8a3a', kind: 'meteor' });
      }
    });
    if (W.guadana) this.every('guadana', 2.4, dt, () => {
      const l = W.guadana, n = l === EVO ? 6 : l >= 5 ? 3 : l >= 3 ? 2 : 1, t = this.nearestTarget(420);
      if (!t) return false;
      const a0 = Math.atan2(t.y - p.y, t.x - p.x);
      for (let k = 0; k < n; k++) {
        const a = a0 + (k / n) * Math.PI * 2;
        this.blades.push({ x: p.x, y: p.y, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, t: 0, r: (l === EVO ? 40 : l >= 4 ? 28 : 21) * A, coef: l === EVO ? 3 : l >= 4 ? 2.2 : l >= 2 ? 1.8 : 1.4, hit: new Map() });
      }
    });
    if (W.almas) this.every('almas', 2.1, dt, () => {
      const l = W.almas, n = [1, 2, 2, 3, 5, 10][l - 1];
      if (!this.near(450, 1).length) return false;
      for (let k = 0; k < n; k++) this.skull(p.x, p.y - 10, l === EVO);
    });
    this.updateBlades(dt);
    this.updateSkulls(dt);
  }
  castSig(S) {
    const p = this.player, t = this.nearestTarget(S.reach);
    if (!t || p.charge || p.leap || p.dead) return false;
    const evo = this.weapons.clase === EVO, id = this.W.clase.skill, face = p.facing;
    p.facing = Math.atan2(t.y - p.y, t.x - p.x);
    // «Dos veces» (Lluvia de Ascuas y Torbellino) usa el mismo poder que los objetos míticos.
    if (evo) this.st.powers.add('meteoroDoble');
    const n = evo && this.cls === 'monje' ? 4 : 1;
    for (let k = 0; k < n; k++) {
      this.useSkill(id, { aim: { x: t.x, y: t.y }, mx: 0, my: 0, charge: evo ? 1.2 : 0 });
      p.facing += Math.PI / 2;
    }
    p.facing = face;
    return true;
  }
  runes() {
    const l = this.weapons.runas, p = this.player, out = [], R = (l >= 3 ? 100 : 80) * this.areaM;
    const ring = (n, r, dir) => { for (let k = 0; k < n; k++) { const a = this.wAng * dir + (k / n) * Math.PI * 2; out.push({ x: p.x + Math.cos(a) * r, y: p.y - 6 + Math.sin(a) * r }); } };
    ring([2, 3, 3, 4, 5, 6][l - 1], R, 1);
    if (l === EVO) ring(8, R * 1.7, -0.7);
    return out;
  }
  shards(l) {
    const p = this.player, n = l >= 4 ? 10 : l >= 2 ? 7 : 5, a0 = Math.random() * 6.3;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * Math.PI * 2;
      this.projectiles.push({ x: p.x, y: p.y - 8, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 7 * this.areaM, coef: l >= 3 ? 1.6 : 1.15, life: 0.9, owner: 'player', pierce: l >= 5, hit: new Set(), color: '#c8f4ff', kind: 'proj', chill: l >= 3 });
    }
  }
  damageMonster(m, dmg, opts) {
    super.damageMonster(m, dmg, opts);
    if (m.hp <= 0 || dmg.kind !== 'proj' || !(this.weapons.esquirlas >= 3)) return;
    // Las esquirlas que acaban de golpearla la ralentizan.
    for (const pr of this.projectiles) if (pr.chill && pr.hit.has(m)) { m.slow = Math.max(m.slow, 1.2); break; }
  }
  updateBlades(dt) {
    const p = this.player;
    for (const b of this.blades) {
      b.t += dt;
      if (b.t < 0.55) { b.x += b.vx * dt * (1 - b.t); b.y += b.vy * dt * (1 - b.t); } else {
        const d = Math.hypot(p.x - b.x, p.y - b.y) || 1, sp = 260 + (b.t - 0.55) * 900;
        b.x += (p.x - b.x) / d * sp * dt; b.y += (p.y - b.y) / d * sp * dt;
        if (d < 24 || b.t > 4) b.dead = true;
      }
      for (const m of this.monsters) {
        if (m.hp <= 0 || (b.hit.get(m) || 0) > b.t || dist2(m.x, m.y, b.x, b.y) > (b.r + m.r) ** 2) continue;
        b.hit.set(m, b.t + 0.45);
        this.hit(m, b.coef, { kb: 60, from: b });
      }
    }
    this.blades = this.blades.filter((b) => !b.dead);
  }
  skull(x, y, split) {
    if (this.skulls.length > 40) return;
    const a = Math.random() * Math.PI * 2;
    this.skulls.push({ x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, t: 0, split, target: null });
  }
  updateSkulls(dt) {
    const l = this.weapons.almas;
    for (const s of this.skulls) {
      s.t += dt;
      if (!s.target || s.target.hp <= 0) s.target = this.near(480, 1)[0] || null;
      if (s.target) {
        const a = Math.atan2(s.target.y - s.y, s.target.x - s.x), k = Math.min(1, dt * 7);
        s.vx += (Math.cos(a) * 400 - s.vx) * k; s.vy += (Math.sin(a) * 400 - s.vy) * k;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.target && dist2(s.x, s.y, s.target.x, s.target.y) < (s.target.r + 12) ** 2) {
        const r = (l >= 3 ? 72 : 54) * this.areaM;
        for (const m of this.monsters) if (m.hp > 0 && dist2(m.x, m.y, s.x, s.y) < (r + m.r) ** 2) this.hit(m, l >= 3 ? 2.1 : 1.6, { kb: 70, from: s });
        this.fx('shock_green', s.x, s.y, r, 0.35);
        s.dead = true;
        if (s.split) this.skull(s.x, s.y, false);
      } else if (s.t > 4) s.dead = true;
    }
    this.skulls = this.skulls.filter((s) => !s.dead);
  }

  // ---------- Dibujo ----------
  render(ctx, W, H, minimap, zoom) {
    this.view = { w: W, h: H };
    super.render(ctx, W, H, minimap, zoom);
  }
  renderFloor(ctx, camX, camY, W, H) {
    const C = SPR.cp, T = SPR.tiles, sh = this.map.shade;
    const x0 = Math.max(0, Math.floor(camX / TILE)), y0 = Math.max(0, Math.floor(camY / TILE));
    const x1 = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE)), y1 = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = sh[y * MAP_W + x];
      // Manchas de tierra entre la hierba.
      const dirt = Math.sin(x * 0.37 + Math.sin(y * 0.21) * 2) + Math.sin(y * 0.43 + x * 0.11) > 1.15;
      ctx.drawImage(C && C.t_hierba ? C[dirt ? 't_tierra' : 't_hierba'].frames[s % 6] : T.floor[s % 6], x * TILE, y * TILE, TILE, TILE);
    }
    return [];
  }
  renderProp(ctx, o) {
    const set = SPR.cp && SPR.cp[o.prop];
    if (!set) { if (o.tx >= 0) this.drawSprite(ctx, SPR.rock, 0, o.x, o.y, 3, false); return; }
    this.shadow(ctx, o.x, o.y - 3, set.w * 0.7);
    this.drawSprite(ctx, set, o.v % set.frames.length, o.x, o.y, 2, false);
  }
  renderUnder(ctx, now) {
    const p = this.player, H = SPR.hd || {};
    if (this.weapons.aura && !p.dead) {
      const r = this.auraR(), evo = this.weapons.aura === EVO;
      ctx.save();
      ctx.globalAlpha = 0.16 + 0.04 * Math.sin(now * 5); ctx.fillStyle = evo ? '#ff3a6a' : '#9a5aff';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.55; ctx.strokeStyle = evo ? '#ff8aa0' : '#c890ff'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now * 30;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (const g of this.xpOrbs) {
      if (Math.abs(g.x - this.camX) > this.view.w / 2 + 20 || Math.abs(g.y - this.camY) > this.view.h / 2 + 20) continue;
      const k = g.v >= 20 ? 3 : g.v >= 10 ? 2 : g.v >= 5 ? 1 : 0;
      if (H.orbe) this.drawSprite(ctx, H.orbe, k, g.x, g.y + 8 + Math.round(Math.sin(now * 4 + g.x)) * 2, 2, false);
      else { ctx.fillStyle = ['#50e0a0', '#40c0e0', '#b060ff', '#ffd040'][k]; ctx.fillRect(Math.round(g.x) - 4, Math.round(g.y) - 4, 8, 8); }
    }
    for (const f of this.finds) {
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(now * 4); ctx.fillStyle = '#ffd040';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, f.big ? 40 : 28, f.big ? 16 : 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (H[f.kind]) this.drawSprite(ctx, H[f.kind], 0, f.x, f.y + 10, f.big ? 3 : 2, false);
      else { ctx.fillStyle = '#e0a030'; ctx.fillRect(f.x - 10, f.y - 8, 20, 16); }
    }
  }
  renderOver(ctx, now) {
    if (this.weapons.runas && !this.player.dead) for (const o of this.runes()) drawFx(ctx, 'orb_azul', Math.floor(now * 12) % 4, o.x, o.y, 2.4);
    const G = SPR.hd && SPR.hd.guadana;
    for (const b of this.blades) {
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(-b.t * 16);
      if (G) { const s = b.r * 2.4; ctx.drawImage(G.frames[0], -s / 2, -s / 2, s, s); } else { ctx.fillStyle = '#c0c4d8'; ctx.fillRect(-b.r, -3, b.r * 2, 6); }
      ctx.restore();
    }
    for (const s of this.skulls) drawFx(ctx, 'soul', Math.floor(now * 12 + s.t) % 4, s.x, s.y, 2);
  }
  // Flechas en el borde de la pantalla hacia los cofres y los élites que no se ven.
  renderTop(ctx, now) {
    const hw = this.view.w / 2 - 34, hh = this.view.h / 2 - 34;
    const marks = [...this.finds.map((f) => [f, '#ffd040']), ...this.monsters.filter((m) => m.chest).map((m) => [m, m.guardian ? '#ff4030' : '#f2e04a'])];
    for (const [o, color] of marks) {
      const dx = o.x - this.camX, dy = o.y - this.camY;
      if (Math.abs(dx) < hw && Math.abs(dy) < hh) continue;
      const k = Math.min(hw / Math.abs(dx || 1), hh / Math.abs(dy || 1));
      ctx.save();
      ctx.translate(this.camX + dx * k, this.camY + dy * k); ctx.rotate(Math.atan2(dy, dx));
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(now * 6);
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -10); ctx.lineTo(-3, 0); ctx.lineTo(-8, 10); ctx.closePath();
      ctx.fillStyle = color; ctx.strokeStyle = '#0d0910'; ctx.lineWidth = 3; ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  }
}
