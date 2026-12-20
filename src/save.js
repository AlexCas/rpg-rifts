// Persistencia en localStorage. Cada clase tiene su propio personaje: nivel, Ascensión,
// profundidad desbloqueada, mejores tiempos, equipo e inventario. Nada se comparte.
import { starterGear } from './loot.js';
import { CLASSES } from './config.js';

const KEY = 'rpg-rifts-profile-v1';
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
  };
}

function newRoot() {
  return { version: 2, balance: 4, active: 'arcanista', chars: {} };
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

function readRoot() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.version === 1) {
        // v1 tenía un solo personaje compartido: pasa a la clase con la que se jugó por última vez.
        const cls = p.cls || 'arcanista';
        fixItems([...p.inventory, ...Object.values(p.equipped)], p.balance);
        const ch = { ...newCharacter(cls), ...p, cls };
        delete ch.version; delete ch.balance;
        for (const it of [...ch.inventory, ...Object.values(ch.equipped)]) if (it && it.slot === 'arma' && !it.cls) it.cls = cls;
        return { version: 2, balance: 4, active: cls, chars: { [cls]: ch } };
      }
      if (p && p.version === 2 && p.chars) {
        for (const ch of Object.values(p.chars)) {
          ch.gold = ch.gold || 0; ch.talents = ch.talents || {}; ch.orbs = ch.orbs || {};
          fixItems([...ch.inventory, ...Object.values(ch.equipped)], p.balance);
        }
        p.balance = 4;
        return p;
      }
    }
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
  try { localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) { /* sin almacenamiento */ }
}

// Borra sólo el personaje de la clase activa.
export function resetProfile() {
  root.chars[root.active] = newCharacter(root.active);
  saveProfile();
  return root.chars[root.active];
}

export const xpForLevel = (lvl) => Math.round(120 * Math.pow(1.15, lvl - 1));

// Suma experiencia y devuelve cuántos niveles se ganaron.
export function addXp(p, amount) {
  p.xp += amount;
  let gained = 0;
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    p.unspent++;
    gained++;
  }
  return gained;
}
