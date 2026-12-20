// Persistencia del perfil en localStorage.
import { starterGear } from './loot.js';

const KEY = 'rpg-rifts-profile-v1';

export function newProfile() {
  return {
    version: 1,
    cls: 'arcanista',
    balance: 2,
    maxLevel: 1,
    level: 1,
    xp: 0,
    unspent: 0,
    paragon: { dmg: 0, life: 0, crit: 0, critDmg: 0 },
    equipped: starterGear(),
    inventory: [],
    best: {}, // nivel -> segundos
    runs: 0,
  };
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (p && p.version === 1) {
        // Migrar nombres de rareza de versiones anteriores.
        const ren = { legendario: 'mitico', ancestral: 'primigenio' };
        for (const it of [...p.inventory, ...Object.values(p.equipped)]) if (it && ren[it.rarity]) it.rarity = ren[it.rarity];
        p.cls = p.cls || 'arcanista';
        // Ajuste de balance 2: la regeneración de vida de los objetos se redujo a 0.4x.
        if (!p.balance) {
          for (const it of [...p.inventory, ...Object.values(p.equipped)]) {
            for (const a of it?.affixes || []) if (a.id === 'regen') a.v = Math.max(0.1, Number((a.v * 0.4).toFixed(1)));
          }
          p.balance = 2;
        }
        return p;
      }
    }
  } catch (e) { /* perfil corrupto: empezar de cero */ }
  return newProfile();
}

export function saveProfile(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ }
}

export function resetProfile() {
  try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
  return newProfile();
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
