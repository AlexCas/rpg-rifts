// Mascotas: especies, rarezas, huevos, eclosión, fusión y alforja. Reglas sin dibujo ni combate
// (la que sigue al jugador está en mascotavista.js y sus habilidades, en rift.js).

// from: antiguo que suelta su huevo (clave de ANCIENTS). bonus: qué sube. fly: flota en vez de andar.
export const PETS = {
  cuervo: { name: 'Cuervo de Ceniza', from: 'demonio', bonus: 'dmg', fly: true, color: '#b080ff', skill: 'Recoge el oro y las esencias de vida lejanas, y revela más minimapa' },
  basilisco: { name: 'Basilisco de Hueso', from: 'necro', bonus: 'dmg', color: '#70ffa0', skill: 'Señala en el minimapa los altares, cofres y pilares sin descubrir' },
  gargola: { name: 'Gárgola de Cantera', from: 'caballero', bonus: 'life', fly: true, color: '#d090ff', skill: 'Cada 30 s te da un escudo del 8% de tu vida, durante 8 s' },
  escarabajo: { name: 'Escarabajo de Cripta', from: 'caballero', bonus: 'life', color: '#ffb050', skill: 'Si tu inventario se llena, guarda hasta 10 objetos en su alforja' },
  wisp: { name: 'Wisp de Ánima', from: 'necro', bonus: 'ms', fly: true, color: '#70e8ff', skill: 'Las esencias de vida curan un 30% más' },
  lince: { name: 'Lince de Espinas', from: 'sucubo', bonus: 'ms', color: '#70ff90', skill: 'Deja un rastro de huellas hacia el jefe' },
};
export const PET_NUM = { fetch: 420, reveal: 14, shield: 0.08, shieldEvery: 30, shieldTime: 8, globe: 1.3, bag: 10 };
export const BONUS = {
  dmg: { name: 'de daño', v: [2, 4, 6, 9, 12] },
  life: { name: 'de vida', v: [3, 5, 8, 11, 15] },
  ms: { name: 'de velocidad', v: [2, 3, 4, 6, 8] },
};
// Rarezas de menor a mayor, con las claves de RARITY para compartir color.
export const PET_RAR = ['comun', 'magico', 'raro', 'mitico', 'primigenio'];
export const PET_RAR_NAME = { comun: 'Común', magico: 'Encantada', raro: 'Excepcional', mitico: 'Mítica', primigenio: 'Primigenia' };
export const petBonus = (sp, rar) => BONUS[PETS[sp].bonus].v[PET_RAR.indexOf(rar)];

// ---------- Huevos ----------
export const EGG = { base: 0.25, perTorment: 0.02, cap: 0.6, pity: 4, games: 2 };
// dry: victorias seguidas sin huevo. Tras EGG.pity, el siguiente está garantizado.
export const eggChance = (torment, dry = 0) => (dry >= EGG.pity ? 1 : Math.min(EGG.cap, EGG.base + EGG.perTorment * torment));
// Un antiguo sin mascota propia (Malakar) suelta huevos de cualquiera.
export const eggSpecies = (ancient) => {
  const own = Object.keys(PETS).filter((k) => PETS[k].from === ancient);
  return own.length ? own : Object.keys(PETS);
};
// Probabilidad de cada rareza: pasa de la primera fila a la segunda entre Tormento 0 y 15.
const ODDS = [[55, 28, 12, 4.5, 0.5], [30, 32, 24, 11, 3]];
export const petOdds = (t) => { const u = Math.min(1, Math.max(0, t) / 15); return ODDS[0].map((v, i) => v + (ODDS[1][i] - v) * u); };
export function rollEgg(ancient, torment, rng = Math.random) {
  const list = eggSpecies(ancient), odds = petOdds(torment);
  let r = rng() * 100, i = 0;
  while (i < odds.length - 1 && (r -= odds[i]) >= 0) i++;
  return { sp: list[(rng() * list.length) | 0], rar: PET_RAR[i] };
}

// ---------- Guardado: profile.pets ----------
// { eggs: [{ sp, rar, left }], own: { '<especie>_<rareza>': cantidad }, active: clave o null, dry, bag: [objetos] }
export const newPets = () => ({ eggs: [], own: {}, active: null, dry: 0, bag: [] });
export const petKey = (sp, rar) => `${sp}_${rar}`;
export const parsePet = (key) => {
  const [sp, rar] = String(key).split('_');
  return Object.hasOwn(PETS, sp) && PET_RAR.includes(rar) && key === petKey(sp, rar) ? { sp, rar } : null;
};
export const activePet = (profile) => (profile.pets && profile.pets.active ? parsePet(profile.pets.active) : null);
// Una partida terminada acerca la eclosión de todos los huevos. Devuelve cuántos quedaron listos ahora.
export function warmEggs(pets) {
  let ready = 0;
  for (const e of pets.eggs) if (e.left > 0 && --e.left === 0) ready++;
  return ready;
}
export function hatch(pets, i) {
  const e = pets.eggs[i];
  if (!e || e.left > 0) return null;
  pets.eggs.splice(i, 1);
  const key = petKey(e.sp, e.rar);
  pets.own[key] = (pets.own[key] || 0) + 1;
  if (!pets.active) pets.active = key; // la primera te acompaña sola
  return key;
}
export const FUSE = 3;
export function fuse(pets, key) {
  const p = parsePet(key), next = p && PET_RAR[PET_RAR.indexOf(p.rar) + 1];
  if (!next || (pets.own[key] || 0) < FUSE) return null;
  const up = petKey(p.sp, next);
  pets.own[key] -= FUSE;
  if (!pets.own[key]) { delete pets.own[key]; if (pets.active === key) pets.active = up; }
  pets.own[up] = (pets.own[up] || 0) + 1;
  return up;
}
export function validPets(ps, validItem) {
  const int = (v, min = 0) => Number.isInteger(v) && v >= min;
  const obj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  return obj(ps) && Array.isArray(ps.eggs) && ps.eggs.every((e) => obj(e) && parsePet(petKey(e.sp, e.rar)) && int(e.left))
    && obj(ps.own) && Object.entries(ps.own).every(([k, n]) => parsePet(k) && int(n, 1))
    && (ps.active === null || (parsePet(ps.active) && ps.own[ps.active] > 0)) && int(ps.dry)
    && Array.isArray(ps.bag) && ps.bag.length <= PET_NUM.bag && ps.bag.every(validItem);
}
