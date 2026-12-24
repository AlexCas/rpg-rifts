// Generación de objetos, afijos, poderes legendarios y cálculo de estadísticas.
import { scale, CLASSES, MAX_LEVEL } from './config.js';
import { tr, specOf } from './talents.js';
import { rollSocket, activeGems, activeGrades, boostSkills, validGem } from './gemas.js';
import { activePet, petBonus, PETS } from './mascotas.js';
import { SETS, SC, setCounts, validSet } from './sets.js';

export const SLOTS = {
  arma: 'Arma', casco: 'Casco', pecho: 'Pechera', guantes: 'Guantes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

export const RARITY = {
  comun: { name: 'Común', color: '#cfcfcf', affixes: 1, mult: 0.8 },
  magico: { name: 'Encantado', color: '#6a8cff', affixes: 2, mult: 1 },
  raro: { name: 'Excepcional', color: '#f2e04a', affixes: 4, mult: 1.1 },
  mitico: { name: 'Mítico', color: '#e05cff', affixes: 5, mult: 1.25 },
  // Los Únicos no llevan poder mítico: pertenecen a un set (ver sets.js).
  unico: { name: 'Único', color: '#3fe0a0', affixes: 5, mult: 1.4 },
  primigenio: { name: 'Primigenio', color: '#ff4d5e', affixes: 5, mult: 1.6 },
};

// scaled: el valor crece con el nivel del objeto.
const AFFIXES = [
  { id: 'dmg', label: (v) => `+${v}% daño`, min: 4, max: 10 },
  { id: 'life', label: (v) => `+${v} vida`, min: 15, max: 30, scaled: true },
  { id: 'crit', label: (v) => `+${v}% probabilidad de crítico`, min: 2, max: 6, dec: 1 },
  { id: 'critDmg', label: (v) => `+${v}% daño crítico`, min: 15, max: 40 },
  { id: 'aspd', label: (v) => `+${v}% velocidad de ataque`, min: 3, max: 8 },
  { id: 'cdr', label: (v) => `+${v}% reducción de enfriamiento`, min: 3, max: 8 },
  { id: 'area', label: (v) => `+${v}% daño de habilidades de área`, min: 6, max: 16 },
  { id: 'dodge', label: (v) => `+${v}% probabilidad de esquivar`, min: 2, max: 5, dec: 1 },
  { id: 'ms', label: (v) => `+${v}% velocidad de movimiento`, min: 3, max: 7 },
  { id: 'elite', label: (v) => `+${v}% daño a élites`, min: 6, max: 15 },
  { id: 'armor', label: (v) => `+${v} armadura`, min: 8, max: 16, scaled: true },
  { id: 'res', label: (v) => `+${v}% resistencia a efectos (quemaduras y venenos)`, min: 4, max: 10 },
  { id: 'projDef', label: (v) => `+${v}% defensa contra proyectiles`, min: 4, max: 10 },
  { id: 'dashCd', label: (v) => `+${v}% reducción de enfriamiento del dash`, min: 5, max: 12 },
  // Atributos de rol: valen mucho para una clase y poco para la otra.
  { id: 'proj', label: (v) => `+${v}% daño de proyectiles`, min: 5, max: 12, role: 'ranged' },
  { id: 'leech', label: (v) => `${v}% del daño cuerpo a cuerpo se convierte en vida`, min: 0.5, max: 1.5, dec: 1, role: 'melee' },
  { id: 'fervor', label: (v) => `+${v}% daño por carga de Fervor gastada`, min: 3, max: 8, role: 'monje' },
  { id: 'legion', label: (v) => `+${v}% daño de los esqueletos y de su estallido`, min: 8, max: 18, role: 'necromancer' },
  { id: 'salvaje', label: (v) => `+${v}% daño en forma animal`, min: 5, max: 12, role: 'druida' },
];
// A quién favorece un atributo: 'ranged' (a distancia), 'melee' (cuerpo a cuerpo), una clase concreta o null.
export const affixRole = (a) => AFFIXES.find((x) => x.id === a.id).role || null;
// Si un atributo de rol le sirve a la clase, y cómo se muestra.
export const roleFits = (role, cls) => role === cls || (CLASSES[cls].hybrid ? role === 'melee' || role === 'ranged' : role === (CLASSES[cls].melee ? 'melee' : 'ranged'));
export const roleName = (role) => (role === 'melee' ? 'Cuerpo a cuerpo' : role === 'ranged' ? 'A distancia' : CLASSES[role].name);

// Poderes míticos: cada uno tiene una versión para cada clase.
export const POWERS = {
  torrente: { arcanista: 'Saeta de Umbra dispara 3 saetas en abanico.', centinela: 'Tajo cubre un arco mucho más amplio y llega más lejos.', gunner: 'Disparo sale siempre en abanico de 3 balas; con la escopeta lanza 4 perdigones más.', monje: 'Puño Radiante golpea en un arco mucho más amplio y llega más lejos.', necromancer: 'Siega cubre un arco mucho más amplio y llega más lejos.', druida: 'Espina Viva dispara 3 espinas; en forma animal, el combo cubre más y llega más lejos.' },
  eco: { arcanista: 'Saeta de Umbra atraviesa a todos los enemigos.', centinela: 'Tajo lanza una onda de acero que atraviesa enemigos.', gunner: 'Las balas de Disparo atraviesan a todos los enemigos.', monje: 'Cada Puño Radiante suelta una onda de luz que atraviesa enemigos.', necromancer: 'Cada Siega lanza una medialuna espectral que atraviesa enemigos.', druida: 'Espina Viva atraviesa a todos los enemigos; en forma animal, cada golpe lanza una onda que atraviesa.' },
  meteoroDoble: { arcanista: 'Lluvia de Ascuas cae una segunda vez.', centinela: 'Torbellino gira una segunda vez.', gunner: 'Granadas lanza otras 3 un instante después.', monje: 'Campana Sagrada repica una segunda vez.', necromancer: 'La mano de Garra del Osario brota una segunda vez.', druida: 'Raíces Voraces y la habilidad de tu forma animal se repiten una segunda vez.' },
  pasoSombrio: { arcanista: 'Paso del Velo deja una explosión de sombra en el origen.', centinela: 'Embestida termina con una explosión.', gunner: 'Rodada deja una explosión de sombra en el origen.', monje: 'Paso del Viento termina con una explosión.', necromancer: 'Paso de Sombras deja una explosión de sombra en el origen.', druida: 'Paso Silvestre deja una explosión en el origen (en forma animal, al llegar).' },
  vacio: 'Inflige un 60% más de daño a élites y al Heraldo.',
  caparazon: 'Recibes un 35% menos de daño con menos del 50% de vida.',
  escarcha: 'Los enemigos congelados o aturdidos reciben un 40% más de daño.',
  furiaEterna: { arcanista: 'Frenesí dura el doble y reduce los enfriamientos a la mitad.', centinela: 'Juramento dura el doble y reduce los enfriamientos a la mitad.', gunner: 'Al cambiar de arma, durante 6 s reduces los enfriamientos a la mitad (una vez cada 12 s).', monje: 'Mantra dura el doble y reduce los enfriamientos a la mitad.', necromancer: 'Estallido de Huesos cura el doble y durante 6 s reduce los enfriamientos a la mitad.', druida: 'Al convertirte en animal, durante 6 s reduces los enfriamientos a la mitad.' },
};
export function powerText(id, cls = 'arcanista') {
  const v = POWERS[id];
  return typeof v === 'string' ? v : v[cls];
}

const LEG_NAMES = {
  arma: ['Báculo del Abismo', 'Orbe de las Mil Grietas', 'Cetro de Umbra'],
  casco: ['Corona de Cenizas', 'Yelmo del Vigía'],
  pecho: ['Coraza del Tormento', 'Manto del Velo'],
  guantes: ['Garras del Vacío', 'Manoplas Cautivas'],
  botas: ['Pasos del Errante', 'Grebas del Eco'],
  anillo: ['Anillo del Ojo Abierto', 'Sello del Heraldo', 'Círculo Infinito'],
  amuleto: ['Talismán de la Escarcha', 'Colgante del Juramento'],
};
// Nombres de arma por clase (el Arcanista usa los genéricos de BASE y LEG_NAMES).
const WEAPONS = {
  centinela: { base: 'Mandoble', worn: 'Mandoble mellado', leg: ['Mandoble del Juramento', 'Hoja del Último Umbral', 'Rompeyelmos de Skarn'] },
  gunner: { base: 'Rifle', worn: 'Rifle oxidado', leg: ['Trueno de Ozzkar', 'Rifle del Último Disparo', 'Largo Alcance del Velo'] },
  monje: { base: 'Nudillera', worn: 'Nudillera gastada', leg: ['Puños del Alba', 'Rosario del Último Mantra', 'Nudilleras del Sol Velado'] },
  necromancer: { base: 'Guadaña', worn: 'Guadaña mellada', leg: ['Segadora de Almas', 'Guadaña del Último Aliento', 'Luna del Osario'] },
  druida: { base: 'Cayado', worn: 'Cayado astillado', leg: ['Raíz del Primer Bosque', 'Cayado del Último Invierno', 'Asta del Padre Ciervo'] },
};
const PREFIX = ['Brutal', 'Sombrío', 'Ardiente', 'Gélido', 'Feroz', 'Arcano', 'Antiguo', 'Maldito'];
const BASE = {
  arma: 'Varita', casco: 'Capucha', pecho: 'Túnica', guantes: 'Guanteletes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (min, max) => min + Math.random() * (max - min);
let uid = Date.now();

export const isMythic = (r) => r === 'mitico' || r === 'primigenio';
// Botín valioso: con haz de luz en el suelo y fuera del «marcar todo» de la tienda.
export const isPrized = (r) => isMythic(r) || r === 'unico';

export function rollRarity(bonus = 0) {
  const r = Math.random();
  const leg = 0.07 + bonus;
  // Los primigenios ya no caen en las grietas: solo en el Asalto a los antiguos (ver assaultLoot).
  if (r < leg) return 'mitico';
  if (r < leg + 0.3) return 'raro';
  return 'magico';
}

function rollAffixValue(a, item) {
  const s = scale.item(item.ilvl) * RARITY[item.rarity].mult;
  let v = rnd(a.min, a.max) * (item.rarity === 'primigenio' ? 1.3 : 1);
  if (a.scaled) v *= s;
  const d = a.dec ?? 0;
  return Math.max(d ? 0.1 : 1, Number(v.toFixed(d)));
}

// ---------- Pasivas de Únicos y Primigenios ----------
// Cada uno multiplica el daño de una habilidad: item.pas = { s: ranura de la habilidad, d: dificultad donde cayó }.
// El porcentaje crece sin tope con esa dificultad; las piezas de la misma habilidad se suman (ver passives).
export const PASSIVE_STEP = { unico: 0.4, primigenio: 0.5 }; // % por punto de dificultad
// Habilidades que hacen daño por sí mismas: básica, secundaria, control y ultimate, y el Estallido del Necromancer.
export const passiveSlots = (cls) => (cls === 'necromancer' ? [0, 1, 3, 4, 6] : [0, 1, 3, 6]);
export const passiveValue = (it) => Math.round(PASSIVE_STEP[it.rarity] * it.pas.d * 10) / 10;
export function addPassive(it, cls, difficulty) {
  if (PASSIVE_STEP[it.rarity]) it.pas = { s: pick(passiveSlots(cls)), d: Math.round(difficulty) };
}
// La encantadora la pasa a otra habilidad al azar; el porcentaje no cambia.
export function changePassive(it, cls) { it.pas.s = pick(passiveSlots(cls).filter((s) => s !== it.pas.s)); }
// Multiplicador de daño de cada ranura con ese equipo: { ranura: x }.
export function passives(equipped) {
  const out = {};
  for (const it of Object.values(equipped)) if (it && it.pas) out[it.pas.s] = (out[it.pas.s] || 1) + passiveValue(it) / 100;
  return out;
}

// difficulty: la del contenido donde cae; solo cuenta para la pasiva.
export function makeItem(slot, ilvl, rarity, cls = 'arcanista', difficulty = ilvl) {
  const R = RARITY[rarity];
  const s = scale.item(ilvl) * R.mult;
  const item = { id: uid++, slot, ilvl, rarity, affixes: [] };
  if (slot === 'arma') item.cls = cls;
  if (slot === 'arma') {
    const avg = 11 * s * rnd(0.85, 1.15);
    item.min = Math.round(avg * 0.8);
    item.max = Math.round(avg * 1.2);
  } else if (slot !== 'anillo' && slot !== 'amuleto') {
    item.baseArmor = Math.round(10 * s * rnd(0.85, 1.15));
  }
  const pool = AFFIXES.slice();
  for (let i = 0; i < R.affixes && pool.length; i++) {
    const a = pool.splice((Math.random() * pool.length) | 0, 1)[0];
    item.affixes.push({ id: a.id, v: rollAffixValue(a, item) });
  }
  // Los primigenios traen una línea más, sellada: solo un Susurro primigenio la abre.
  if (rarity === 'primigenio') item.sealed = true;
  addPassive(item, cls, difficulty);
  // Desde los excepcionales (dorados), algunos traen un engarce para una gema.
  if (rollSocket(rarity)) item.socket = true;
  const W = slot === 'arma' && WEAPONS[cls];
  if (isMythic(rarity)) {
    item.power = pick(Object.keys(POWERS));
    item.name = pick(W ? W.leg : LEG_NAMES[slot]);
  } else if (rarity === 'unico') {
    putSet(item, pick(Object.keys(SETS)));
  } else if (rarity === 'comun') {
    item.name = W ? W.worn : `${BASE[slot]} gastada`;
  } else {
    item.name = `${W ? W.base : BASE[slot]} ${pick(PREFIX).toLowerCase()}`;
  }
  return item;
}

// ---------- Únicos ----------
// Pone la pieza en un set y le da su nombre («Capucha del Viento del Umbral»).
export function putSet(it, set) {
  const W = it.slot === 'arma' && WEAPONS[it.cls];
  it.set = set;
  it.name = `${W ? W.base : BASE[it.slot]} ${SETS[set].de} ${SETS[set].name}`;
}
// Caen de los antiguos, de los jefes del Atlas y de los Heraldos, en cualquier ranura para que se puedan reunir 6 piezas.
export const UNIQUE_CHANCE = (t) => Math.min(1, 0.12 + 0.02 * t); // 12% sin Tormento, +2% por nivel
export const UNIQUE_ORB_CHANCE = 0.3; // Susurro único, también de los antiguos
export const HERALD_UNIQUE = 0.08; // del Heraldo, desde la profundidad ANCIENT_UNLOCK
export const makeUnique = (ilvl, cls, difficulty) => makeItem(pick(Object.keys(SLOTS)), ilvl, 'unico', cls, difficulty);
// La encantadora cambia el set de la pieza por otro al azar.
export function changeSet(it) {
  putSet(it, pick(Object.keys(SETS).filter((k) => k !== it.set)));
}

export function rollItem(ilvl, rarityBonus = 0, cls = 'arcanista') {
  return makeItem(pick(Object.keys(SLOTS)), ilvl, rollRarity(rarityBonus), cls);
}

// Botín del Asalto a los antiguos: solo objetos de la ranura del antiguo, de todas las rarezas.
// El primigenio no está garantizado: cae con PRIMAL_ITEM_CHANCE(torment) y, si cae, puede caer
// un segundo con PRIMAL_SECOND_CHANCE(torment).
// primalNames: lista de nombres, o un objeto { clase: lista } para las armas.
// torment: nivel de Tormento. Sube la probabilidad de primigenios y de míticos.
export const PRIMAL_ITEM_CHANCE = (t) => Math.min(0.7, 0.08 + 0.031 * t); // 8% en T0, tope 70% en T20
export const PRIMAL_SECOND_CHANCE = (t) => Math.min(0.25, 0.0125 * t); // 0% en T0, tope 25% en T20
export function assaultLoot(slot, ilvl, cls = 'arcanista', primalNames = null, torment = 0, difficulty = ilvl) {
  const bonus = 0.15 + 0.03 * torment;
  const rarities = ['comun', 'magico', 'raro', 'mitico', rollRarity(bonus), rollRarity(bonus)];
  if (Math.random() < PRIMAL_ITEM_CHANCE(torment)) {
    rarities.unshift('primigenio');
    if (Math.random() < PRIMAL_SECOND_CHANCE(torment)) rarities.push('primigenio');
  }
  return rarities.map((r) => {
    const it = makeItem(slot, ilvl, r, cls, difficulty);
    const names = Array.isArray(primalNames) ? primalNames : primalNames && primalNames[cls];
    if (r === 'primigenio' && names) it.name = pick(names);
    return it;
  });
}

// ---------- Susurros (orbes del encantador) ----------
// Una calidad por rareza de objeto: encantar un objeto gasta un Susurro de su misma calidad.
// Se guardan como montones en profile.orbs ({ calidad: cantidad }), fuera del inventario.
export const ORBS = {
  comun: { name: 'Susurro común', color: RARITY.comun.color },
  magico: { name: 'Susurro encantado', color: RARITY.magico.color },
  raro: { name: 'Susurro exaltado', color: RARITY.raro.color },
  mitico: { name: 'Susurro mítico', color: RARITY.mitico.color },
  unico: { name: 'Susurro único', color: RARITY.unico.color },
  primigenio: { name: 'Susurro primigenio', color: RARITY.primigenio.color },
};
// Probabilidad de que una criatura normal de la grieta suelte cada Susurro (los primigenios no caen aquí).
// Los élites multiplican la probabilidad (ver Rift.killMonster).
export const ORB_DROP = { comun: 0.012, magico: 0.005, raro: 0.002, mitico: 0.0006 };
// Peso de cada calidad en los Susurros garantizados (Heraldo y antiguos).
const ORB_WEIGHT = { comun: 40, magico: 32, raro: 20, mitico: 8 };
// Probabilidad de Susurro primigenio al derrotar a un antiguo.
export const PRIMAL_ORB_CHANCE = 0.5;

export function rollOrbDrop(mult = 1) {
  for (const q of ['mitico', 'raro', 'magico', 'comun']) if (Math.random() < ORB_DROP[q] * mult) return q;
  return null;
}
export function rollOrbWeighted() {
  const total = Object.values(ORB_WEIGHT).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const [q, w] of Object.entries(ORB_WEIGHT)) { if ((r -= w) < 0) return q; }
  return 'comun';
}
// Susurros que suelta un antiguo: dos de calidad al azar y, con suerte, uno primigenio.
// Con Tormento: uno más de calidad cada dos niveles (hasta el Tormento 20) y más probabilidad de
// primigenio; desde el Tormento 6 el primigenio está garantizado y puede caer un segundo.
export function assaultOrbs(torment = 0) {
  const out = [];
  for (let i = 0; i < 2 + Math.floor(Math.min(torment, 20) / 2); i++) out.push(rollOrbWeighted());
  if (torment >= 6) {
    out.push('primigenio');
    if (Math.random() < 0.1 * (torment - 5)) out.push('primigenio');
  } else if (Math.random() < PRIMAL_ORB_CHANCE + 0.05 * torment) out.push('primigenio');
  return out;
}
export const orbCount = (profile, q) => (profile.orbs && profile.orbs[q]) || 0;
export function addOrbs(profile, list) {
  profile.orbs = profile.orbs || {};
  for (const q of list) profile.orbs[q] = (profile.orbs[q] || 0) + 1;
}
export function spendOrb(profile, q) {
  if (orbCount(profile, q) < 1) return false;
  profile.orbs[q]--;
  return true;
}

// ---------- Herrero, encantador y oro ----------
export const MAX_UPGRADE = 10;
// Cada mejora del herrero suma +10% al daño del arma y a la armadura base, y +5% a los atributos.
export const baseMult = (it) => 1 + 0.1 * (it.up || 0);
export const affixMult = (it) => 1 + 0.05 * (it.up || 0);
export function effAffix(it, a) {
  const def = AFFIXES.find((x) => x.id === a.id);
  const d = def.dec ?? 0;
  return { id: a.id, v: Number((a.v * affixMult(it)).toFixed(d)) };
}
export const effMin = (it) => Math.round(it.min * baseMult(it));
export const effMax = (it) => Math.round(it.max * baseMult(it));
export const effArmor = (it) => Math.round((it.baseArmor || 0) * baseMult(it));

const RARITY_COST = { comun: 0.6, magico: 1, raro: 1.6, mitico: 3, unico: 3.5, primigenio: 4.5 };
// Desde MAX_LEVEL los precios del equipo se detienen, así que el oro pasa a crecer un 2% lineal.
export const goldScale = (L) => Math.pow(1.15, Math.min(L, MAX_LEVEL) - 1) * (1 + 0.02 * Math.max(0, L - MAX_LEVEL));
export function upgradeCost(it) {
  const n = (it.up || 0) + 1;
  return Math.round(40 * Math.pow(n, 1.7) * RARITY_COST[it.rarity] * scale.item(it.ilvl));
}
export function salvageValue(it) {
  return Math.round(8 * RARITY_COST[it.rarity] * RARITY_COST[it.rarity] * scale.item(it.ilvl) * (1 + 0.3 * (it.up || 0)) * (it.socket ? 1.5 : 1));
}
export function upgradeItem(it) {
  if ((it.up || 0) >= MAX_UPGRADE) return false;
  it.up = (it.up || 0) + 1;
  return true;
}
// Transferencia de mejoras: el destino recibe las mejoras del origen, que queda en +0.
// Se pierde 1 nivel por cada 2 niveles de objeto que el destino esté por encima del origen,
// y 1 más por cada 5 mejoras que se transfieran.
export function transferResult(src, dst) {
  const up = src.up || 0, diff = Math.max(0, dst.ilvl - src.ilvl);
  const lvl = Math.max(0, Math.min(MAX_UPGRADE, up - Math.floor(diff / 2) - Math.floor(up / 5)));
  return { lvl, loss: up - lvl, diff };
}
export function transferCost(src, dst) {
  const n = transferResult(src, dst).lvl;
  return n ? Math.round(25 * Math.pow(n, 1.5) * RARITY_COST[dst.rarity] * scale.item(dst.ilvl)) : 0;
}
export function transferUpgrade(src, dst) {
  const { lvl } = transferResult(src, dst);
  if (lvl <= (dst.up || 0)) return false;
  dst.up = lvl;
  src.up = 0;
  return true;
}

// Cambia el atributo i por otro al azar que el objeto no tenga.
export function reEnchant(it, i) {
  const have = new Set(it.affixes.map((a) => a.id));
  const pool = AFFIXES.filter((a) => !have.has(a.id));
  const a = pick(pool);
  it.affixes[i] = { id: a.id, v: rollAffixValue(a, it) };
  it.ench = (it.ench || 0) + 1;
  return it.affixes[i];
}

// Abre la línea sellada de un primigenio con un atributo al azar que el objeto no tenga.
export function unsealPrimal(it) {
  if (!it.sealed) return null;
  const have = new Set(it.affixes.map((a) => a.id));
  const a = pick(AFFIXES.filter((x) => !have.has(x.id)));
  it.affixes.push({ id: a.id, v: rollAffixValue(a, it) });
  delete it.sealed;
  return it.affixes.length - 1;
}

// Baja a MAX_LEVEL un objeto guardado de cuando el equipo no tenía tope: su daño, armadura y atributos que
// crecen con el nivel quedan como si hubiera caído a ese nivel. origin recuerda el nivel con el que cayó.
export function capItem(it) {
  if (!it || it.ilvl <= MAX_LEVEL) return;
  const k = Math.pow(1.12, MAX_LEVEL - it.ilvl);
  it.origin = it.ilvl;
  it.ilvl = MAX_LEVEL;
  for (const key of ['min', 'max', 'baseArmor']) if (it[key]) it[key] = Math.max(1, Math.round(it[key] * k));
  for (const a of it.affixes || []) if (AFFIXES.find((x) => x.id === a.id)?.scaled) a.v = Math.max(1, Math.round(a.v * k));
}

// ¿El objeto está bien formado? Se usa al importar una partida: un objeto roto dejaría el juego sin abrir.
export function validItem(it) {
  const num = (v) => Number.isFinite(v) && v >= 0;
  const opt = (v) => v === undefined || num(v);
  if (!it || typeof it !== 'object' || !num(it.id) || !num(it.ilvl) || typeof it.name !== 'string') return false;
  if (!Object.hasOwn(SLOTS, it.slot) || !Object.hasOwn(RARITY, it.rarity) || !opt(it.up) || !opt(it.baseArmor) || !opt(it.origin)) return false;
  if (it.slot === 'arma' && !((it.cls === undefined || Object.hasOwn(CLASSES, it.cls)) && num(it.min) && num(it.max))) return false;
  if ((it.rarity === 'unico') !== (it.set !== undefined) || (it.set !== undefined && !validSet(it.set))) return false;
  if (it.pas !== undefined && !(PASSIVE_STEP[it.rarity] && it.pas && [0, 1, 3, 4, 6].includes(it.pas.s) && num(it.pas.d))) return false;
  if (it.power && !Object.hasOwn(POWERS, it.power)) return false;
  if (it.gem !== undefined && !(it.socket && validGem(it.gem))) return false;
  return Array.isArray(it.affixes) && it.affixes.every((a) => a && num(a.v) && AFFIXES.some((x) => x.id === a.id));
}

export function affixLabel(a) {
  return AFFIXES.find((x) => x.id === a.id).label(a.v);
}

export function starterGear(cls = 'arcanista') {
  const w = makeItem('arma', 1, 'comun', cls);
  w.min = 8; w.max = 12;
  return { arma: w };
}

export const PARAGON = {
  dmg: { name: 'Furia', per: 1, desc: '+1% daño' },
  life: { name: 'Vitalidad', per: 2, desc: '+2% vida' },
  crit: { name: 'Precisión', per: 0.2, desc: '+0.2% crítico (máx. 50 puntos)', cap: 50 },
  critDmg: { name: 'Letalidad', per: 1, desc: '+1% daño crítico' },
};

export function computeStats(profile, equipped = profile.equipped) {
  const st = {
    min: 2, max: 3, dmg: 0, life: 0, crit: 5, critDmg: 50, aspd: 0, cdr: 0,
    area: 0, dodge: 0, ms: 0, elite: 0, armor: 0, proj: 0, leech: 0, fervor: 0, legion: 0, salvaje: 0, dr: 0,
    res: 0, projDef: 0, dashCd: 0, powers: new Set(),
  };
  const T = profile.talents || {};
  st.talents = T;
  if (profile.cls === 'druida') st.spec = specOf(profile);
  st.gems = activeGems(equipped);
  st.sets = setCounts(equipped);
  st.grades = activeGrades(equipped);
  st.skill = boostSkills(passives(equipped), st.grades);
  const C = CLASSES[profile.cls || 'arcanista'];
  for (const slot of Object.keys(SLOTS)) {
    const it = equipped[slot];
    if (!it) continue;
    if (slot === 'arma') { st.min = effMin(it); st.max = effMax(it); }
    if (it.baseArmor) st.armor += effArmor(it);
    for (const a of it.affixes) st[a.id] += effAffix(it, a).v;
    if (it.power) st.powers.add(it.power);
  }
  // Sets: los efectos de 2 piezas.
  const pair = (id) => (st.sets[id] || 0) >= 2;
  if (pair('colmillo')) st.critDmg += SC.critDmg;
  if (pair('viento')) st.ms += SC.ms;
  if (pair('coro')) st.area += SC.area;
  const p = profile.paragon;
  // Talentos pasivos que cambian estadísticas.
  st.aspd += 5 * tr(T, 'v1') + 5 * tr(T, 's2') + 20 * tr(T, 'r6') + 5 * tr(T, 'g1') + 5 * tr(T, 'p1') + 5 * tr(T, 'n2');
  st.dmg += 3 * tr(T, 'g2');
  st.critDmg += 10 * tr(T, 'v4');
  st.ms += 4 * tr(T, 'r4');
  st.elite += 8 * tr(T, 'r5');
  st.dr = 5 * tr(T, 'v5') + 4 * tr(T, 'b5') + 4 * tr(T, 'z5') + 4 * tr(T, 'q4');
  st.dodge += 3 * tr(T, 'z2');
  st.dmgMult = tr(T, 'r6') ? 1.3 : 1;
  st.dmg += p.dmg * PARAGON.dmg.per;
  st.crit += Math.min(p.crit, PARAGON.crit.cap) * PARAGON.crit.per;
  st.critDmg += p.critDmg * PARAGON.critDmg.per;
  st.maxHp = Math.round(C.lifeMult * (100 + st.life) * (1 + (p.life * PARAGON.life.per + 6 * tr(T, 'b2')) / 100) * (pair('vigilia') ? 1 + SC.life / 100 : 1) * (1 + 0.04 * (profile.level - 1)));
  // Mascota activa: el daño multiplica, para que valga lo mismo con cualquier equipo.
  const pet = activePet(profile);
  if (pet) {
    const v = petBonus(pet.sp, pet.rar), k = PETS[pet.sp].bonus;
    if (k === 'dmg') st.dmgMult *= 1 + v / 100; else if (k === 'ms') st.ms += v; else st.maxHp = Math.round(st.maxHp * (1 + v / 100));
  }
  st.crit = Math.min(st.crit, 75);
  st.cdr = Math.min(st.cdr, 50);
  st.dodge = Math.min(st.dodge, 30);
  st.res = Math.min(st.res, 60);
  st.projDef = Math.min(st.projDef, 50);
  st.dashCd = Math.min(st.dashCd, 50);
  st.armor = Math.round((st.armor * C.armorMult + (C.armorMult > 1 ? 15 : 0)) * (1 + 0.1 * tr(T, 'b1')) * (tr(T, 'r6') ? 0.7 : 1));
  st.attacksPerSec = C.baseAps * (1 + st.aspd / 100);
  const avg = (st.min + st.max) / 2;
  // El ataque básico de las clases a distancia es un proyectil; el de las cuerpo a cuerpo, no.
  const projMult = C.melee ? 1 : 1 + st.proj / 100;
  st.dps = Math.round(avg * C.basicCoef * (st.skill[0] || 1) * st.dmgMult * projMult * (1 + st.dmg / 100) * (1 + (st.crit / 100) * (st.critDmg / 100)) * st.attacksPerSec);
  return st;
}

// Reducción de daño por armadura frente a monstruos de un nivel dado.
export function armorReduction(armor, L) {
  const k = 60 * scale.item(L);
  return armor / (armor + k);
}
