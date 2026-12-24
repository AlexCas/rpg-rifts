// Persistencia en localStorage. Cada clase tiene su propio personaje: nivel, Ascensión,
// profundidad desbloqueada, mejores tiempos, equipo e inventario. Nada se comparte.
import { starterGear, validItem, capItem, addPassive, PARAGON } from './loot.js';
import { CLASSES, MAX_LEVEL, scale } from './config.js';
import { FORMS } from './talents.js';
import { parseGemKey, gemGrade, SHOP_GRADE } from './gemas.js';
import { validAtlas } from './atlasmapa.js';
import { validPets } from './mascotas.js';
import { validStash, stashItems } from './baul.js';
import { respaldarPartida } from './nativo.js';

const KEY = 'rpg-rifts-profile-v1';
// Versión del balance de la partida guardada: 5 = nivel máximo 80 (ver capCharacter);
// 6 = pasivas de Únicos y Primigenios (ver addPassives);
// 7 = grados de gemas (ver addGrades).
const BALANCE = 7;
let root = null;

// ¿Es la primera vez que se abre el juego en este navegador? (no hay partida guardada)
export function isFirstRun() {
  try { return !localStorage.getItem(KEY); } catch (e) { return false; }
}

export function newCharacter(cls) {
  return {
    cls,
    maxLevel: 1,
    level: 1,
    xp: 0,
    unspent: 0,
    paragon: { dmg: 0, life: 0, crit: 0, critDmg: 0 },
    equipped: starterGear(cls),
    inventory: [],
    best: {}, // profundidad -> segundos
    runs: 0,
    gold: 0,
    talents: {}, // id de talento -> rango
    orbs: {}, // Susurros: calidad -> cantidad (montones, no ocupan el inventario)
    rough: 0, // gemas en bruto: moneda de la Horda sin fin
    gems: {}, // gemas sin engarzar: '<gema>_<calidad>_<grado>' -> cantidad
    // pets: huevos, mascotas y alforja (ver src/mascotas.js); se crea con el primer huevo.
    // stash: baúl del campamento (ver src/baul.js); se crea al abrirlo por primera vez.
    // atlas: progreso del Atlas de Umbra (ver src/atlasmapa.js); se crea al abrirlo por primera vez.
  };
}

function newRoot() {
  return { version: 2, balance: BALANCE, active: 'arcanista', chars: {} };
}

// Ajustes a objetos guardados por versiones anteriores.
function fixItems(items, balance) {
  const ren = { legendario: 'mitico', ancestral: 'primigenio' };
  for (const it of items) {
    if (!it) continue;
    if (ren[it.rarity]) it.rarity = ren[it.rarity];
    // Los primigenios ganaron una línea sellada de atributos (se abre con un Susurro primigenio).
    if (it.rarity === 'primigenio' && !it.sealed && (it.affixes || []).length < 6) it.sealed = true;
    // La vida por segundo se quitó: pasa a ser probabilidad de orbe de vida.
    // La vida por segundo y luego el orbe de vida se quitaron: pasan a ser probabilidad de esquivar.
    for (const a of it.affixes || []) if (a.id === 'regen' || a.id === 'globe') { a.id = 'dodge'; a.v = Number((2 + Math.random() * 3).toFixed(1)); }
  }
}

const allItems = (ch) => [...ch.inventory, ...Object.values(ch.equipped), ...((ch.pets && ch.pets.bag) || []), ...stashItems(ch.stash)];

// Pasa un personaje de antes del nivel máximo. El equipo caía al nivel de la profundidad y ahora cae al del
// personaje, así que el nivel sube hasta su profundidad máxima (tope MAX_LEVEL) y recibe los puntos que falten.
function capCharacter(ch) {
  const old = ch.level || 1, level = Math.min(MAX_LEVEL, Math.max(old, ch.maxLevel || 1));
  // La experiencia hacia el siguiente nivel conserva su proporción con la curva nueva.
  const part = level === old && level < MAX_LEVEL ? Math.min(0.99, (ch.xp || 0) / Math.round(120 * Math.pow(1.15, old - 1))) : 0;
  ch.level = level;
  ch.xp = Math.floor(part * xpForLevel(level));
  const spent = Object.values(ch.paragon).reduce((a, b) => a + b, 0);
  if (spent > level - 1) { for (const k of Object.keys(ch.paragon)) ch.paragon[k] = 0; ch.unspent = level - 1; } else ch.unspent = level - 1 - spent;
  for (const it of allItems(ch)) capItem(it);
}

// Los Únicos y Primigenios de antes reciben su pasiva según el nivel con el que cayeron.
function addPassives(ch) {
  for (const it of allItems(ch)) if (it && !it.pas) addPassive(it, ch.cls, it.origin || it.ilvl);
}

// Las gemas de antes reciben el grado de la profundidad máxima del personaje, hasta el que vende el Joyero.
function addGrades(ch) {
  const g = Math.min(SHOP_GRADE, gemGrade(ch.maxLevel || 1));
  ch.gems = Object.fromEntries(Object.entries(ch.gems || {}).map(([k, n]) => [k.split('_').length === 2 ? `${k}_${g}` : k, n]));
  for (const it of allItems(ch)) if (it && it.gem && !it.gem.g) it.gem.g = g;
}

// Lleva una partida guardada por cualquier versión al formato actual. Devuelve null si no es una partida.
function migrate(p) {
  if (p && p.version === 1) {
    // v1 tenía un solo personaje compartido: pasa a la clase con la que se jugó por última vez.
    const cls = p.cls || 'arcanista';
    fixItems([...p.inventory, ...Object.values(p.equipped)], p.balance);
    const ch = { ...newCharacter(cls), ...p, cls };
    delete ch.version; delete ch.balance;
    for (const it of [...ch.inventory, ...Object.values(ch.equipped)]) if (it && it.slot === 'arma' && !it.cls) it.cls = cls;
    capCharacter(ch);
    addPassives(ch);
    addGrades(ch);
    return { version: 2, balance: BALANCE, active: cls, chars: { [cls]: ch } };
  }
  if (p && p.version === 2 && p.chars) {
    for (const ch of Object.values(p.chars)) {
      ch.gold = ch.gold || 0; ch.talents = ch.talents || {}; ch.orbs = ch.orbs || {};
      ch.rough = ch.rough || 0; ch.gems = ch.gems || {};
      fixItems(allItems(ch), p.balance);
      if (!(p.balance >= 5)) capCharacter(ch);
      if (!(p.balance >= 6)) addPassives(ch);
      if (!(p.balance >= 7)) addGrades(ch);
    }
    p.balance = BALANCE;
    return p;
  }
  return null;
}

function readRoot() {
  try {
    const raw = localStorage.getItem(KEY);
    const p = raw && migrate(JSON.parse(raw));
    if (p) return p;
  } catch (e) { /* guardado corrupto: empezar de cero */ }
  return newRoot();
}

// Devuelve el personaje de la clase activa (o de la clase pedida, que pasa a ser la activa).
export function loadProfile(cls) {
  if (!root) root = readRoot();
  if (cls) root.active = cls;
  if (!CLASSES[root.active]) root.active = 'arcanista';
  if (!root.chars[root.active]) root.chars[root.active] = newCharacter(root.active);
  return root.chars[root.active];
}

// Resumen de una clase sin crearla (para el selector).
export function peekCharacter(cls) {
  if (!root) root = readRoot();
  return root.chars[cls] || null;
}

export function saveProfile() {
  const raw = JSON.stringify(root);
  try { localStorage.setItem(KEY, raw); } catch (e) { /* sin almacenamiento */ }
  respaldarPartida(KEY, raw);
}

// Borra sólo el personaje de la clase activa.
export function resetProfile() {
  root.chars[root.active] = newCharacter(root.active);
  saveProfile();
  return root.chars[root.active];
}

// ---------- Exportar e importar ----------
// El archivo (o el código para copiar, que es el mismo texto) lleva las partidas de todas las clases.
const EXPORT_ID = 'grietas-de-umbra';

export function exportData() {
  if (!root) root = readRoot();
  return JSON.stringify({ juego: EXPORT_ID, formato: 1, fecha: new Date().toISOString(), datos: root });
}

// El archivo puede venir de otra persona y sus textos se pintan como HTML: se les quita todo lo que
// pueda formar etiquetas o cerrar atributos.
function clean(v) {
  if (typeof v === 'string') return v.replace(/[<>&"'`]/g, '');
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('número inválido');
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').map(([k, x]) => [clean(k), clean(x)]));
  }
  return v;
}

function validCharacter(ch, cls) {
  const num = (v, min = 0) => Number.isFinite(v) && v >= min;
  const nums = (o) => o === undefined || (o && typeof o === 'object' && !Array.isArray(o) && Object.values(o).every((v) => num(v)));
  return ch.cls === cls && num(ch.level, 1) && ch.level <= MAX_LEVEL && num(ch.maxLevel, 1) && num(ch.xp) && num(ch.unspent) && num(ch.gold) && num(ch.runs)
    && ch.paragon && Object.keys(PARAGON).every((k) => num(ch.paragon[k]))
    && ch.best && [ch.paragon, ch.best, ch.talents, ch.orbs, ch.ancients, ch.tormentBest, ch.gems].every(nums)
    && (ch.torment === undefined || num(ch.torment)) && (ch.spec === undefined || Object.hasOwn(FORMS, ch.spec)) && nums(ch.horde)
    && num(ch.rough) && Object.keys(ch.gems).every(parseGemKey)
    && (ch.gemShop === undefined || (num(ch.gemShop.p) && Array.isArray(ch.gemShop.sold) && ch.gemShop.sold.every((i) => num(i))))
    && (ch.atlas === undefined || validAtlas(ch.atlas))
    && (ch.pets === undefined || validPets(ch.pets, validItem))
    && (ch.stash === undefined || validStash(ch.stash, validItem))
    && ch.inventory.every(validItem)
    && Object.entries(ch.equipped).every(([slot, it]) => !it || (validItem(it) && it.slot === slot));
}

// Lee un texto exportado y devuelve la partida lista para applyImport. No cambia nada todavía.
// Lanza un Error con un mensaje para el jugador si el texto no sirve.
export function parseImport(text) {
  let p;
  try { p = JSON.parse(text.trim()); } catch (e) { throw new Error('No se pudo leer: el archivo o el código está incompleto o no es una partida.'); }
  if (!p || p.juego !== EXPORT_ID) throw new Error('Esto no es una partida exportada de Grietas de Umbra.');
  if (p.formato !== 1) throw new Error('La partida viene de una versión más nueva del juego. Actualiza el juego y vuelve a intentarlo.');
  let r = null;
  try {
    r = migrate(clean(p.datos));
    const chars = Object.entries(r.chars);
    if (!chars.length || !chars.every(([cls, ch]) => Object.hasOwn(CLASSES, cls) && validCharacter(ch, cls))) r = null;
  } catch (e) { r = null; }
  if (!r) throw new Error('La partida está dañada y no se puede importar. Tu progreso no cambió.');
  if (!r.chars[r.active]) r.active = Object.keys(r.chars)[0];
  return r;
}

// Reemplaza todas las partidas de este navegador. Si no se puede guardar, lanza y todo queda como estaba.
export function applyImport(next) {
  const raw = JSON.stringify(next);
  localStorage.setItem(KEY, raw);
  respaldarPartida(KEY, raw);
  root = next;
}

// Experiencia para pasar de lvl al siguiente: lo que da una grieta a esa profundidad (unos 650 puntos por
// scale.xp) por las grietas que cuesta ese nivel, de 0.4 al principio a 3.2 al final. Jugando siempre a la
// profundidad de tu nivel, son unas 144 grietas hasta MAX_LEVEL.
export const xpForLevel = (lvl) => Math.round(650 * scale.xp(lvl) * (0.4 + 0.035 * lvl));
export const maxed = (p) => p.level >= MAX_LEVEL;

// Suma experiencia y devuelve cuántos niveles se ganaron. En MAX_LEVEL ya no se gana.
export function addXp(p, amount) {
  if (maxed(p)) return 0;
  p.xp += amount;
  let gained = 0;
  while (!maxed(p) && p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    p.unspent++;
    gained++;
  }
  if (maxed(p)) p.xp = 0;
  return gained;
}
