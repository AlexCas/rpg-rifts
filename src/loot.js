// Generación de objetos, afijos, poderes legendarios y cálculo de estadísticas.
import { scale, CLASSES } from './config.js';

export const SLOTS = {
  arma: 'Arma', casco: 'Casco', pecho: 'Pechera', guantes: 'Guantes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

export const RARITY = {
  comun: { name: 'Común', color: '#cfcfcf', affixes: 0, mult: 0.8 },
  magico: { name: 'Encantado', color: '#6a8cff', affixes: 2, mult: 1 },
  raro: { name: 'Excepcional', color: '#f2e04a', affixes: 4, mult: 1.1 },
  mitico: { name: 'Mítico', color: '#e05cff', affixes: 5, mult: 1.25 },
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
  { id: 'regen', label: (v) => `+${v} vida por segundo`, min: 0.4, max: 1.2, scaled: true, dec: 1 },
  { id: 'ms', label: (v) => `+${v}% velocidad de movimiento`, min: 3, max: 7 },
  { id: 'elite', label: (v) => `+${v}% daño a élites`, min: 6, max: 15 },
  { id: 'armor', label: (v) => `+${v} armadura`, min: 8, max: 16, scaled: true },
];

// Poderes míticos: cada uno tiene una versión para cada clase.
export const POWERS = {
  torrente: { arcanista: 'Saeta de Umbra dispara 3 saetas en abanico.', centinela: 'Tajo cubre un arco mucho más amplio y llega más lejos.' },
  eco: { arcanista: 'Saeta de Umbra atraviesa a todos los enemigos.', centinela: 'Tajo lanza una onda de acero que atraviesa enemigos.' },
  meteoroDoble: { arcanista: 'Lluvia de Ascuas cae una segunda vez.', centinela: 'Torbellino gira una segunda vez.' },
  pasoSombrio: { arcanista: 'Paso del Velo deja una explosión de sombra en el origen.', centinela: 'Embestida termina con una explosión.' },
  vacio: 'Inflige un 60% más de daño a élites y al Heraldo.',
  caparazon: 'Recibes un 35% menos de daño con menos del 50% de vida.',
  escarcha: 'Los enemigos congelados o aturdidos reciben un 40% más de daño.',
  furiaEterna: { arcanista: 'Frenesí dura el doble y reduce los enfriamientos a la mitad.', centinela: 'Juramento dura el doble y reduce los enfriamientos a la mitad.' },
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
const LEG_SWORDS = ['Mandoble del Juramento', 'Hoja del Último Umbral', 'Rompeyelmos de Skarn'];
const PREFIX = ['Brutal', 'Sombrío', 'Ardiente', 'Gélido', 'Feroz', 'Arcano', 'Antiguo', 'Maldito'];
const BASE = {
  arma: 'Varita', casco: 'Capucha', pecho: 'Túnica', guantes: 'Guanteletes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (min, max) => min + Math.random() * (max - min);
let uid = Date.now();

export const isMythic = (r) => r === 'mitico' || r === 'primigenio';

export function rollRarity(bonus = 0) {
  const r = Math.random();
  const leg = 0.07 + bonus;
  if (r < leg) return Math.random() < 0.12 ? 'primigenio' : 'mitico';
  if (r < leg + 0.3) return 'raro';
  return 'magico';
}

export function makeItem(slot, ilvl, rarity, cls = 'arcanista') {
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
    let v = rnd(a.min, a.max) * (rarity === 'primigenio' ? 1.3 : 1);
    if (a.scaled) v *= s;
    const d = a.dec ?? 0;
    v = Math.max(d ? 0.1 : 1, Number(v.toFixed(d)));
    item.affixes.push({ id: a.id, v });
  }
  if (isMythic(rarity)) {
    item.power = pick(Object.keys(POWERS));
    item.name = pick(slot === 'arma' && cls === 'centinela' ? LEG_SWORDS : LEG_NAMES[slot]);
  } else if (rarity === 'comun') {
    item.name = slot === 'arma' && cls === 'centinela' ? 'Mandoble mellado' : `${BASE[slot]} gastada`;
  } else {
    item.name = `${slot === 'arma' && cls === 'centinela' ? 'Mandoble' : BASE[slot]} ${pick(PREFIX).toLowerCase()}`;
  }
  return item;
}

export function rollItem(ilvl, rarityBonus = 0, cls = 'arcanista') {
  return makeItem(pick(Object.keys(SLOTS)), ilvl, rollRarity(rarityBonus), cls);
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
    area: 0, regen: 1, ms: 0, elite: 0, armor: 0, powers: new Set(),
  };
  const C = CLASSES[profile.cls || 'arcanista'];
  for (const slot of Object.keys(SLOTS)) {
    const it = equipped[slot];
    if (!it) continue;
    if (slot === 'arma') { st.min = it.min; st.max = it.max; }
    if (it.baseArmor) st.armor += it.baseArmor;
    for (const a of it.affixes) st[a.id] += a.v;
    if (it.power) st.powers.add(it.power);
  }
  const p = profile.paragon;
  st.dmg += p.dmg * PARAGON.dmg.per;
  st.crit += Math.min(p.crit, PARAGON.crit.cap) * PARAGON.crit.per;
  st.critDmg += p.critDmg * PARAGON.critDmg.per;
  st.maxHp = Math.round(C.lifeMult * (100 + st.life) * (1 + (p.life * PARAGON.life.per) / 100) * (1 + 0.04 * (profile.level - 1)));
  st.crit = Math.min(st.crit, 75);
  st.cdr = Math.min(st.cdr, 50);
  st.armor = Math.round(st.armor * C.armorMult + (C.armorMult > 1 ? 15 : 0));
  st.attacksPerSec = C.baseAps * (1 + st.aspd / 100);
  const avg = (st.min + st.max) / 2;
  st.dps = Math.round(avg * C.basicCoef * (1 + st.dmg / 100) * (1 + (st.crit / 100) * (st.critDmg / 100)) * st.attacksPerSec);
  return st;
}

// Reducción de daño por armadura frente a monstruos de un nivel dado.
export function armorReduction(armor, L) {
  const k = 60 * scale.item(L);
  return armor / (armor + k);
}
