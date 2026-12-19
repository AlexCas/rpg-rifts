// Generación de objetos, afijos, poderes legendarios y cálculo de estadísticas.
import { scale } from './config.js';

export const SLOTS = {
  arma: 'Arma', casco: 'Casco', pecho: 'Pechera', guantes: 'Guantes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

export const RARITY = {
  comun: { name: 'Común', color: '#cfcfcf', affixes: 0, mult: 0.8 },
  magico: { name: 'Mágico', color: '#6a8cff', affixes: 2, mult: 1 },
  raro: { name: 'Raro', color: '#f2e04a', affixes: 4, mult: 1.1 },
  legendario: { name: 'Legendario', color: '#ff8c1a', affixes: 5, mult: 1.25 },
  ancestral: { name: 'Ancestral', color: '#ff8c1a', affixes: 5, mult: 1.6 },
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
  { id: 'regen', label: (v) => `+${v} vida por segundo`, min: 1, max: 3, scaled: true, dec: 1 },
  { id: 'ms', label: (v) => `+${v}% velocidad de movimiento`, min: 3, max: 7 },
  { id: 'elite', label: (v) => `+${v}% daño a élites`, min: 6, max: 15 },
  { id: 'armor', label: (v) => `+${v} armadura`, min: 8, max: 16, scaled: true },
];

export const POWERS = {
  torrente: 'Proyectil arcano dispara 3 proyectiles en abanico.',
  eco: 'Proyectil arcano atraviesa a todos los enemigos.',
  meteoroDoble: 'Meteoro cae una segunda vez.',
  pasoSombrio: 'Teletransporte deja una explosión arcana en el origen.',
  vacio: 'Inflige un 60% más de daño a élites y al Guardián.',
  caparazon: 'Recibes un 35% menos de daño con menos del 50% de vida.',
  escarcha: 'Los enemigos congelados reciben un 40% más de daño.',
  furiaEterna: 'Furia dura el doble y reduce sus enfriamientos a la mitad.',
};

const LEG_NAMES = {
  arma: ['Báculo del Abismo', 'Orbe de las Mil Grietas', 'Cetro del Nephalem'],
  casco: ['Corona de Cenizas', 'Yelmo del Vigía'],
  pecho: ['Coraza del Tormento', 'Manto de la Falla'],
  guantes: ['Garras del Vacío', 'Manoplas Cautivas'],
  botas: ['Pasos del Errante', 'Grebas del Eco'],
  anillo: ['Anillo del Ojo Abierto', 'Sello del Guardián', 'Círculo Infinito'],
  amuleto: ['Talismán de la Escarcha', 'Colgante del Juramento'],
};
const PREFIX = ['Brutal', 'Sombrío', 'Ardiente', 'Gélido', 'Feroz', 'Arcano', 'Antiguo', 'Maldito'];
const BASE = {
  arma: 'Varita', casco: 'Capucha', pecho: 'Túnica', guantes: 'Guanteletes',
  botas: 'Botas', anillo: 'Anillo', amuleto: 'Amuleto',
};

const pick = (a) => a[(Math.random() * a.length) | 0];
const rnd = (min, max) => min + Math.random() * (max - min);
let uid = Date.now();

export function rollRarity(bonus = 0) {
  const r = Math.random();
  const leg = 0.07 + bonus;
  if (r < leg) return Math.random() < 0.12 ? 'ancestral' : 'legendario';
  if (r < leg + 0.3) return 'raro';
  return 'magico';
}

export function makeItem(slot, ilvl, rarity) {
  const R = RARITY[rarity];
  const s = scale.item(ilvl) * R.mult;
  const item = { id: uid++, slot, ilvl, rarity, affixes: [] };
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
    let v = rnd(a.min, a.max) * (rarity === 'ancestral' ? 1.3 : 1);
    if (a.scaled) v *= s;
    const d = a.dec ?? 0;
    v = Math.max(d ? 0.1 : 1, Number(v.toFixed(d)));
    item.affixes.push({ id: a.id, v });
  }
  if (rarity === 'legendario' || rarity === 'ancestral') {
    item.power = pick(Object.keys(POWERS));
    item.name = pick(LEG_NAMES[slot]);
  } else if (rarity === 'comun') {
    item.name = `${BASE[slot]} gastada`;
  } else {
    item.name = `${BASE[slot]} ${pick(PREFIX).toLowerCase()}`;
  }
  return item;
}

export function rollItem(ilvl, rarityBonus = 0) {
  return makeItem(pick(Object.keys(SLOTS)), ilvl, rollRarity(rarityBonus));
}

export function affixLabel(a) {
  return AFFIXES.find((x) => x.id === a.id).label(a.v);
}

export function starterGear() {
  const w = makeItem('arma', 1, 'comun');
  w.min = 8; w.max = 12;
  return { arma: w };
}

export const PARAGON = {
  dmg: { name: 'Daño', per: 1, desc: '+1% daño' },
  life: { name: 'Vitalidad', per: 2, desc: '+2% vida' },
  crit: { name: 'Precisión', per: 0.2, desc: '+0.2% crítico (máx. 50 puntos)', cap: 50 },
  critDmg: { name: 'Letalidad', per: 1, desc: '+1% daño crítico' },
};

export function computeStats(profile, equipped = profile.equipped) {
  const st = {
    min: 2, max: 3, dmg: 0, life: 0, crit: 5, critDmg: 50, aspd: 0, cdr: 0,
    area: 0, regen: 1, ms: 0, elite: 0, armor: 0, powers: new Set(),
  };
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
  st.maxHp = Math.round((100 + st.life) * (1 + (p.life * PARAGON.life.per) / 100) * (1 + 0.04 * (profile.level - 1)));
  st.crit = Math.min(st.crit, 75);
  st.cdr = Math.min(st.cdr, 50);
  st.attacksPerSec = 2.5 * (1 + st.aspd / 100);
  const avg = (st.min + st.max) / 2;
  st.dps = Math.round(avg * (1 + st.dmg / 100) * (1 + (st.crit / 100) * (st.critDmg / 100)) * st.attacksPerSec);
  return st;
}

// Reducción de daño por armadura frente a monstruos de un nivel dado.
export function armorReduction(armor, L) {
  const k = 60 * scale.item(L);
  return armor / (armor + k);
}
