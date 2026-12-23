// Reglas del Atlas de Umbra que no dependen del combate: nodos sin fin, biomas, trazado de la mazmorra de
// cada nodo, mapas y probabilidades del botín.
import { MAP_W, MAP_H } from './config.js';

// ---------- Números del modo ----------
export const ATLAS = {
  revives: 3, // resurrecciones por nodo
  riftMap: 0.3, // mapa T1 al sellar una grieta de profundidad 50 o más
  sameMap: 0.35, nextMap: 0.15, // por tirada: mapa de la misma dificultad o de una más
  bossMapRolls: 1, pillarMapRolls: 1, // tiradas de mapa del jefe y de cada guardián de pilar
  merge: 3, // mapas iguales que se unen en uno de la dificultad siguiente
  maxTablets: 3, // tablas de modificador por nodo; cada una quita una resurrección
};
// Tablas de modificador: las sueltan los guardianes de los pilares y se gastan al abrir un nodo.
// Se pueden repetir, y sus efectos se suman.
export const TABLETS = {
  horda: { name: 'Tabla de la Horda', color: '#ffb060', risk: '+40% de criaturas', reward: '+20% de botín', mods: { mobs: 0.4, loot: 0.2 } },
  coloso: { name: 'Tabla del Coloso', color: '#50e0c8', risk: 'Jefe con +30% de vida', reward: '+25% a la probabilidad de Único', mods: { bossHp: 0.3, unique: 0.25 } },
  sangre: { name: 'Tabla de la Sangre', color: '#ff6070', risk: '+25% de daño enemigo', reward: '+25% a la probabilidad de mapas', mods: { dmg: 0.25, maps: 0.25 } },
  marcados: { name: 'Tabla de los Marcados', color: '#80a8ff', risk: 'Élites con un afijo más', reward: '+30% de Susurros', mods: { affix: 1, orbs: 0.3 } },
  ritual: { name: 'Tabla del Ritual', color: '#c890ff', risk: 'Oleadas de pilar un 40% más grandes', reward: '+25% a la probabilidad de segunda tabla', mods: { waves: 0.4, second: 0.25 } },
};
// Suma de los efectos de las tablas puestas (0 = sin cambio).
export function tabletMods(list) {
  const out = { mobs: 0, loot: 0, bossHp: 0, unique: 0, dmg: 0, maps: 0, affix: 0, orbs: 0, waves: 0, second: 0 };
  for (const id of list) for (const [k, v] of Object.entries(TABLETS[id].mods)) out[k] += v;
  return out;
}
export const revivesWith = (n) => Math.max(0, ATLAS.revives - n);
// Probabilidad de que el guardián suelte una segunda tabla, con n tablas puestas.
export const secondTablet = (t, n = 0, bonus = 0) => Math.min(0.6, (0.1 + 0.03 * (t - 1) + 0.1 * n) * (1 + bonus));
export const rollTablet = (rng = Math.random) => { const k = Object.keys(TABLETS); return k[(rng() * k.length) | 0]; };
// Nivel de las criaturas y del botín de un mapa de dificultad t (T1 = 50, +2 por dificultad, sin tope).
export const mapLevel = (t) => 48 + 2 * t;
// Botín del jefe del nodo. bonus: lo que añaden las tablas.
export const nodeUnique = (t, bonus = 0) => Math.min(0.6, (0.2 + 0.02 * (t - 1)) * (1 + bonus));
export const nodePrimal = (t) => Math.min(0.7, 0.12 + 0.03 * (t - 1));
export function rollMaps(t, rolls, bonus = 0, rng = Math.random) {
  const out = [], next = ATLAS.nextMap * (1 + bonus), same = ATLAS.sameMap * (1 + bonus);
  for (let i = 0; i < rolls; i++) {
    const r = rng();
    if (r < next) out.push(t + 1); else if (r < next + same) out.push(t);
  }
  return out;
}

// ---------- Biomas ----------
// Misma forma que BESTIARIES (mobs por papel y jefe), más los datos del terreno. No están en BESTIARIES para
// que las grietas y la Horda no los elijan.
//  - def: estadísticas propias de la criatura (con el formato de MONSTERS).
//  - packs: grupos posibles, por papel. elites: papeles que pueden ser élite.
const mob = (name, spr, estilo, def, shot) => ({ name, spr, estilo, shot, def: { name, progress: 1, ...def } });
export const BIOMES = {
  necropolis: {
    name: 'Necrópolis de Ceniza', color: '#c9bfa6', rim: '#34343d', glow: '80,240,150',
    mobs: {
      grunt: mob('Excavador de Tumbas', 'excavador', 'fosa', { hp: 42, dmg: 9, speed: 88, radius: 15, color: '#c4b88c', kind: 'melee', range: 36, atkCd: 1.3, xp: 4 }),
      swarm: mob('Ghoul de Ceniza', 'ghoul', 'embestida', { hp: 26, dmg: 7, speed: 128, radius: 15, color: '#8a8a90', kind: 'melee', range: 26, atkCd: 1.5, xp: 3 }),
      archer: mob('Espectro de Linterna', 'espectro', 'espectral', { hp: 32, dmg: 10, speed: 80, radius: 15, color: '#48f09a', kind: 'ranged', range: 330, atkCd: 2, xp: 4 }, '#48f09a'),
    },
    packs: [['grunt', 'grunt', 'grunt', 'archer', 'archer'], ['swarm', 'swarm', 'swarm', 'swarm', 'swarm'], ['grunt', 'grunt', 'swarm', 'swarm', 'archer'], ['archer', 'archer', 'grunt', 'grunt', 'grunt']],
    elites: ['grunt', 'swarm', 'archer'],
    jefe: { spr: 'osgrim', name: 'Osgrim', title: 'el Titán de Hueso y Ceniza', moves: ['fosa', 'ring', 'charge', 'fosa', 'huesos'], phase: 'invocar', color: '#48f09a' },
    props: { wall: ['tumba', 'ataud', 'tumba', 'arbol', 'huesos'], open: ['tumba', 'huesos', 'ataud'], big: ['mausoleo', 'arbol'], light: 'farol', flat: ['huesos'] },
  },
  bosque: {
    name: 'Bosque de Espinas y Ánimas', color: '#7ccf5a', rim: '#2f4a1a', glow: '90,240,120',
    mobs: {
      grunt: mob('Reptador de Zarzas', 'reptador', 'espinas', { hp: 46, dmg: 8, speed: 92, radius: 17, color: '#6c942c', kind: 'melee', range: 28, atkCd: 1.4, xp: 4 }, '#a0c84a'),
      brute: mob('Feral Enraizado', 'feral', 'salto', { hp: 105, dmg: 15, speed: 100, radius: 20, color: '#8e6646', kind: 'melee', range: 90, atkCd: 2.2, xp: 9 }),
      archer: mob('Ánima Corrupta', 'anima', 'acido', { hp: 32, dmg: 10, speed: 78, radius: 16, color: '#58f078', kind: 'ranged', range: 330, atkCd: 2.2, xp: 4 }, '#58f078'),
    },
    packs: [['grunt', 'grunt', 'grunt', 'grunt', 'archer'], ['brute', 'grunt', 'grunt', 'grunt'], ['archer', 'archer', 'grunt', 'grunt', 'grunt'], ['brute', 'brute', 'archer']],
    elites: ['grunt', 'brute', 'archer'],
    jefe: { spr: 'sylvanor', name: 'Sylvanor', title: 'el Coloso de Espinas', moves: ['barrido', 'raices', 'spiral', 'barrido', 'acid'], phase: 'esporas', color: '#70f070' },
    props: { wall: ['totem', 'raiz', 'tronco', 'zarzal', 'altar'], open: ['tronco', 'zarzal', 'totem'], big: ['altar', 'raiz'], light: 'capullo', flat: [] },
  },
  helado: {
    name: 'Abismo Helado y Ruinas', color: '#6cc8ee', rim: '#2f5068', glow: '110,200,255',
    mobs: {
      grunt: mob('Caminante Helado', 'caminante', 'tajo', { hp: 46, dmg: 9, speed: 86, radius: 15, color: '#94aec4', kind: 'melee', range: 34, atkCd: 1.3, xp: 4 }),
      swarm: mob('Acechador Glacial', 'acechador', 'aliento', { hp: 30, dmg: 7, speed: 132, radius: 16, color: '#b0d2e6', kind: 'melee', range: 34, atkCd: 1.4, xp: 3 }),
      brute: mob('Gólem de Escarcha', 'golem', 'pisoton', { hp: 175, dmg: 20, speed: 58, radius: 25, color: '#5e6674', kind: 'slam', range: 74, atkCd: 2.5, xp: 14 }),
    },
    packs: [['grunt', 'grunt', 'grunt', 'grunt', 'swarm', 'swarm'], ['swarm', 'swarm', 'swarm', 'swarm', 'swarm'], ['brute', 'grunt', 'grunt', 'grunt'], ['brute', 'swarm', 'swarm', 'swarm']],
    elites: ['grunt', 'swarm', 'brute'],
    jefe: { spr: 'yrmir', name: 'Yrmir', title: 'el Coloso del Abismo Helado', moves: ['escarcha', 'slam', 'charge', 'escarcha', 'wave'], phase: 'tormenta', color: '#8ae0ff' },
    props: { wall: ['pilar', 'estatua', 'cristales', 'craneo', 'pilar'], open: ['cristales', 'pilar', 'craneo'], big: ['estatua', 'craneo'], light: 'brasero', flat: [] },
  },
};
const BIOME_IDS = Object.keys(BIOMES);

// ---------- Nodos ----------
// El Atlas no tiene fin: cada nodo sale de la semilla del personaje y de su posición (x, y), y solo se guardan
// los visitados. Un árbol con raíz en (0, 0) garantiza que todo nodo es alcanzable; el resto de enlaces es al azar.
export function hash(...a) {
  let x = 2166136261;
  for (const v of a) { x ^= v | 0; x = Math.imul(x, 16777619); x ^= x >>> 13; x = Math.imul(x, 1540483477); x ^= x >>> 15; }
  return (x >>> 0) / 4294967296;
}
const parentOf = (s, x, y) => (!x && !y ? null : x && (!y || hash(s, x, y, 1) < 0.5) ? [x - Math.sign(x), y] : [x, y - Math.sign(y)]);
const same = (a, b) => !!a && a[0] === b[0] && a[1] === b[1];
export function linked(s, a, b) {
  if (same(parentOf(s, ...a), b) || same(parentOf(s, ...b), a)) return true;
  const [m, n] = a[0] + a[1] < b[0] + b[1] ? [a, b] : [b, a];
  return hash(s, m[0], m[1], n[0], n[1], 2) < 0.3;
}
export const neighbors = (s, x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter((b) => linked(s, [x, y], b));
export const biomeAt = (s, x, y) => BIOME_IDS[(hash(s, x, y, 3) * BIOME_IDS.length) | 0];
// Desvío del nodo respecto a su casilla (-0.5 a 0.5), para que el mapa no parezca una cuadrícula.
export const jitter = (s, x, y) => [hash(s, x, y, 6) - 0.5, hash(s, x, y, 7) - 0.5];
export const nodeKey = (x, y) => `${x},${y}`;

// ---------- Progreso guardado: profile.atlas ----------
// { seed, nodes: { 'x,y': dificultad completada, o 0 si se entró sin completarlo }, maps: { dificultad: cantidad },
//   tablets: { tabla: cantidad } } (tablets falta en los Atlas anteriores a los pilares)
export const newAtlas = () => ({ seed: (Math.random() * 1e9) | 0, nodes: {}, maps: { 1: 1 } });
export const isDone = (at, x, y) => at.nodes[nodeKey(x, y)] > 0;
export const isSeen = (at, x, y) => at.nodes[nodeKey(x, y)] !== undefined;
// Un nodo se puede abrir si no está completado y es el primero o está unido a uno completado.
export const isOpen = (at, x, y) => !isDone(at, x, y) && ((!x && !y) || neighbors(at.seed, x, y).some(([a, b]) => isDone(at, a, b)));
export const mapCount = (at, t) => at.maps[t] || 0;
export const ownedMaps = (at) => Object.keys(at.maps).map(Number).filter((t) => at.maps[t] > 0).sort((a, b) => b - a);
export function addMaps(at, list) { for (const t of list) at.maps[t] = (at.maps[t] || 0) + 1; }
export function spendMap(at, t, n = 1) {
  if (mapCount(at, t) < n) return false;
  at.maps[t] -= n;
  if (!at.maps[t]) delete at.maps[t];
  return true;
}
export function mergeMaps(at, t) {
  if (!spendMap(at, t, ATLAS.merge)) return false;
  addMaps(at, [t + 1]);
  return true;
}
export const tabletCount = (at, id) => (at.tablets && at.tablets[id]) || 0;
export function addTablets(at, list) { at.tablets = at.tablets || {}; for (const id of list) at.tablets[id] = (at.tablets[id] || 0) + 1; }
// Deja en la lista solo las tablas que de verdad se tienen.
export const ownedTablets = (at, list) => list.filter((id, i) => list.slice(0, i + 1).filter((o) => o === id).length <= tabletCount(at, id)).slice(0, ATLAS.maxTablets);
export function spendTablets(at, list) { for (const id of list) if (!--at.tablets[id]) delete at.tablets[id]; }
export function validAtlas(at) {
  const int = (v, min) => Number.isInteger(v) && v >= min;
  const obj = (o) => o && typeof o === 'object' && !Array.isArray(o);
  return obj(at) && Number.isInteger(at.seed) && obj(at.nodes) && obj(at.maps)
    && Object.entries(at.nodes).every(([k, v]) => /^-?\d{1,6},-?\d{1,6}$/.test(k) && int(v, 0))
    && Object.entries(at.maps).every(([k, v]) => /^[1-9]\d{0,4}$/.test(k) && int(v, 0))
    && (at.tablets === undefined || (obj(at.tablets) && Object.entries(at.tablets).every(([k, v]) => Object.hasOwn(TABLETS, k) && int(v, 0))));
}

// ---------- Mazmorra de un nodo ----------
// Salas en una rejilla de 5x4: se empieza a la izquierda y el jefe espera a la derecha. Un árbol une todas las
// salas y se añaden pasillos hasta que hay al menos dos caminos que no comparten ningún tramo.
const COLS = 5, ROWS = 4;
export function generateDungeon(biome, rng = Math.random) {
  const W = MAP_W, H = MAP_H, grid = new Uint8Array(W * H).fill(1), rooms = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    rooms.push({ i, j, x: Math.round(11 + i * 22 + (rng() - 0.5) * 8), y: Math.round(14 + j * 27 + (rng() - 0.5) * 10), w: 5 + ((rng() * 3) | 0), h: 4 + ((rng() * 3) | 0) });
  }
  const id = (i, j) => j * COLS + i, edges = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    if (i < COLS - 1) edges.push([id(i, j), id(i + 1, j), rng()]);
    if (j < ROWS - 1) edges.push([id(i, j), id(i, j + 1), rng()]);
  }
  edges.sort((a, b) => a[2] - b[2]);
  const up = rooms.map((_, i) => i), find = (x) => (up[x] === x ? x : (up[x] = find(up[x]))), used = [], rest = [];
  for (const e of edges) { const a = find(e[0]), b = find(e[1]); if (a !== b) { up[a] = b; used.push(e); } else rest.push(e); }
  const start = id(0, (rng() * ROWS) | 0), end = id(COLS - 1, (rng() * ROWS) | 0);
  while ((routes(rooms.length, used, start, end) < 2 || used.length < 24) && rest.length) used.push(rest.shift());
  const boss = rooms[end];
  Object.assign(boss, { w: 10, h: 9, x: Math.min(boss.x, W - 13), y: Math.max(12, Math.min(H - 13, boss.y)) });

  const open = (x, y) => { if (x > 1 && y > 1 && x < W - 2 && y < H - 2) grid[y * W + x] = 0; };
  for (const r of rooms) for (let b = -r.h; b <= r.h; b++) for (let a = -r.w; a <= r.w; a++) if ((a / r.w) ** 2 + (b / r.h) ** 2 < 1.25) open(r.x + a, r.y + b);
  for (const [u, v] of used) {
    let { x, y } = rooms[u];
    const q = rooms[v], w = u === end || v === end || rng() < 0.3 ? 2 : 1;
    while (x !== q.x || y !== q.y) {
      const dx = q.x - x, dy = q.y - y;
      if (rng() < Math.abs(dx) / (Math.abs(dx) + Math.abs(dy))) x += Math.sign(dx); else y += Math.sign(dy);
      for (let b = -w; b <= w; b++) for (let a = -w; a <= w; a++) open(x + a, y + b);
    }
  }

  // Salas apartadas: lejos del inicio y del jefe. Las que tienen pocas salidas guardan cofres.
  const near = rooms.map(() => []);
  for (const [u, v] of used) { near[u].push(v); near[v].push(u); }
  const far = rooms.map((_, i) => i).filter((i) => i !== start && i !== end && !near[start].includes(i) && !near[end].includes(i));
  const chests = far.filter((i) => near[i].length <= 2).sort(() => rng() - 0.5).slice(0, 2);
  // Dos o tres pilares en otras salas apartadas, a ser posible lejos entre sí.
  const pillars = [], want = 2 + ((rng() * 2) | 0), spare = far.filter((i) => !chests.includes(i)).sort(() => rng() - 0.5);
  for (const gap of [3, 2, 1]) for (const i of spare) {
    if (pillars.length < want && pillars.every((k) => Math.abs(rooms[k].i - rooms[i].i) + Math.abs(rooms[k].j - rooms[i].j) >= gap)) pillars.push(i);
  }

  const shade = new Uint8Array(W * H);
  for (let i = 0; i < shade.length; i++) shade[i] = (rng() * 255) | 0;
  const map = { grid, shade, rooms, start, end, chests, pillars, links: used, routes: routes(rooms.length, used, start, end), deco: new Uint8Array(W * H), props: [] };
  if (biome) decorate(map, biome, rng);
  map.floor = [];
  for (let i = 0; i < grid.length; i++) if (!grid[i]) map.floor.push(i);
  return map;
}
// Cuántos caminos sin tramos en común hay entre dos salas (flujo máximo con pasillos de capacidad 1).
function routes(n, edges, s, t) {
  const cap = new Map(), near = Array.from({ length: n }, () => []), k = (u, v) => u * n + v;
  for (const [u, v] of edges) { cap.set(k(u, v), 1); cap.set(k(v, u), 1); near[u].push(v); near[v].push(u); }
  for (let total = 0; ; total++) {
    const from = new Map([[s, -1]]), q = [s];
    while (q.length && !from.has(t)) { const u = q.shift(); for (const v of near[u]) if (!from.has(v) && cap.get(k(u, v)) > 0) { from.set(v, u); q.push(v); } }
    if (!from.has(t)) return total;
    for (let v = t; v !== s; v = from.get(v)) { const u = from.get(v); cap.set(k(u, v), cap.get(k(u, v)) - 1); cap.set(k(v, u), cap.get(k(v, u)) + 1); }
  }
}

// Objetos del bioma dentro de las salas. Los que tienen volumen ocupan su casilla (deco = 1: se pinta suelo
// debajo) y solo se ponen si no cortan el paso.
function decorate(map, biome, rng) {
  const { grid, deco, props, rooms } = map, W = MAP_W, P = biome.props, pickOf = (l) => l[(rng() * l.length) | 0];
  const ring = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  // Quitar la casilla no separa el suelo si sus vecinas transitables forman un solo tramo seguido.
  const free = (x, y) => {
    if (grid[y * W + x]) return false;
    const f = ring.map(([a, b]) => !grid[(y + b) * W + x + a]);
    let runs = 0;
    for (let i = 0; i < 8; i++) if (f[i] && !f[(i + 7) % 8]) runs++;
    return runs === 1 || f.every(Boolean);
  };
  const put = (kind, x, y, width = 1) => {
    if (P.flat.includes(kind)) { if (grid[y * W + x] || deco[y * W + x]) return false; deco[y * W + x] = 2; } else {
      const cells = [];
      for (let k = 0; k < width; k++) cells.push(x - ((width - 1) >> 1) + k);
      if (!cells.every((c) => !grid[y * W + c] && !deco[y * W + c])) return false;
      const taken = [];
      for (const c of cells) { if (!free(c, y)) { for (const o of taken) { grid[y * W + o] = 0; deco[y * W + o] = 0; } return false; } grid[y * W + c] = 1; deco[y * W + c] = 1; taken.push(c); }
    }
    props.push({ prop: kind, x: x + 0.5, y: y + 0.85, v: (rng() * 8) | 0, light: kind === P.light });
    return true;
  };
  for (const i of map.pillars) put('monolito', rooms[i].x, rooms[i].y);
  rooms.forEach((r, i) => {
    const inside = (x, y) => ((x - r.x) / r.w) ** 2 + ((y - r.y) / r.h) ** 2 < 1.25, cells = [];
    for (let y = r.y - r.h; y <= r.y + r.h; y++) for (let x = r.x - r.w; x <= r.x + r.w; x++) if (x > 2 && y > 2 && x < W - 3 && y < MAP_H - 3 && inside(x, y) && !grid[y * W + x]) cells.push([x, y]);
    cells.sort(() => rng() - 0.5);
    const north = cells.filter(([x, y]) => grid[(y - 1) * W + x] && !(map.pillars.includes(i) && Math.hypot(x - r.x, y - r.y) < 3));
    const boss = i === map.end, clear = (x, y, d) => Math.hypot(x - r.x, y - r.y) > d;
    let n = 0;
    if (i !== map.start) for (const [x, y] of north) if (put(pickOf(P.big), x, y, 3)) break;
    for (const [x, y] of north) { if (n >= (boss ? 5 : 3)) break; if (put(n % 2 ? pickOf(P.wall) : P.light, x, y)) n++; }
    n = 0;
    if (!boss) for (const [x, y] of cells) { if (n >= 2) break; if (clear(x, y, 2.5) && put(pickOf(P.open), x, y)) n++; }
  });
}
