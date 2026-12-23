// Gemas engarzables: qué hacen, la tienda rotativa del Joyero y los engarces del equipo.
// Se pagan con gemas en bruto (profile.rough), que solo se ganan en la Horda sin fin.
// Cada gema añade un efecto nuevo a la habilidad de una ranura, sea cual sea la clase; los efectos se
// ejecutan en rift.js (gemCast, gemHit y updateGemFx).

export const QUALITY = [null, 'menor', 'mayor', 'radiante'];
export const GEM_PRICE = [0, 40, 100, 220];
export const EXTRACT_COST = 10; // sacar una gema de su engarce la devuelve intacta
const QUALITY_WEIGHT = [0, 60, 30, 10];

// slot: ranura de la habilidad (0 básico, 1 secundaria, 2 movilidad, 3 control, 4 potenciador, 5 tónico).
// v: valor por calidad.
export const GEMS = {
  rubi: { name: 'Rubí ígneo', color: '#ff4a3a', slot: 0, v: [10, 14, 20], text: (v) => `cada golpe tiene un ${v}% de probabilidad de estallar en llamas y dañar alrededor.` },
  topacio: { name: 'Topacio de tormenta', color: '#ffc830', slot: 0, v: [2, 3, 5], text: (v) => `cada quinto uso descarga un rayo que salta entre ${v} criaturas.` },
  zafiro: { name: 'Zafiro gélido', color: '#4a90ff', slot: 1, v: [6, 8, 12], text: (v) => `lanza además ${v} esquirlas de hielo en todas direcciones que ralentizan.` },
  esmeralda: { name: 'Esmeralda venenosa', color: '#30d070', slot: 2, v: [35, 50, 70], text: (v) => `deja a tu paso nubes de veneno que infligen un ${v}% del daño del arma por segundo.` },
  citrino: { name: 'Citrino solar', color: '#ff9a40', slot: 2, v: [15, 20, 30], text: (v) => `durante los 3 s siguientes haces un ${v}% más de daño.` },
  amatista: { name: 'Amatista del vacío', color: '#b060ff', slot: 3, v: [1.5, 2, 2.6], text: (v) => `abre un vórtice que arrastra y daña a las criaturas durante ${v} s.` },
  opalo: { name: 'Ópalo espectral', color: '#9af0e0', slot: 4, v: [2, 3, 5], text: (v, sk) => `${sk.id === 'detonate' ? 'durante 6 s' : sk.id === 'shift' ? 'al convertirte en animal, durante 6 s' : 'mientras dura'}, ${v} espectros giran a tu alrededor y golpean lo que tocan.` },
  diamante: { name: 'Diamante del alba', color: '#e8f4ff', slot: 5, v: [30, 45, 65], text: (v) => `te da un escudo del ${v}% de tu vida durante 6 s y empuja a las criaturas cercanas.` },
};

export const gemValue = (id, q) => GEMS[id].v[q - 1];
export const gemName = (g) => `${GEMS[g.id].name} ${QUALITY[g.q]}`;
export const gemText = (g, skills) => `${skills[GEMS[g.id].slot].name}: ${GEMS[g.id].text(gemValue(g.id, g.q), skills[GEMS[g.id].slot])}`;
export const validGem = (g) => !!g && Object.hasOwn(GEMS, g.id) && [1, 2, 3].includes(g.q);

// ---------- Engarces ----------
// Probabilidad de que un objeto traiga engarce: desde los excepcionales (dorados). Siempre es más raro que sin él.
export const SOCKET_CHANCE = { raro: 0.12, mitico: 0.18, unico: 0.18, primigenio: 0.25 };
export const rollSocket = (rarity) => Math.random() < (SOCKET_CHANCE[rarity] || 0);

// Gemas activas del equipo: { id: calidad }. Las iguales no se acumulan: cuenta la mejor.
export function activeGems(equipped) {
  const out = {};
  for (const it of Object.values(equipped)) if (it && it.gem) out[it.gem.id] = Math.max(out[it.gem.id] || 0, it.gem.q);
  return out;
}

// ---------- Bolsa de gemas: profile.gems = { 'rubi_1': cantidad } ----------
const key = (g) => `${g.id}_${g.q}`;
export function parseGemKey(k) {
  const [id, q] = k.split('_'), g = { id, q: Number(q) };
  return validGem(g) ? g : null;
}
export const ownedGems = (profile) => Object.entries(profile.gems || {}).filter(([, n]) => n > 0).map(([k, n]) => ({ ...parseGemKey(k), n }))
  .sort((a, b) => b.q - a.q || GEMS[a.id].slot - GEMS[b.id].slot);
export function addGem(profile, g) {
  profile.gems = profile.gems || {};
  profile.gems[key(g)] = (profile.gems[key(g)] || 0) + 1;
}
export function socketGem(profile, it, g) {
  if (!it.socket || it.gem || !(profile.gems && profile.gems[key(g)] > 0)) return false;
  if (--profile.gems[key(g)] < 1) delete profile.gems[key(g)];
  it.gem = { id: g.id, q: g.q };
  return true;
}
export function extractGem(profile, it) {
  if (!it.gem || (profile.rough || 0) < EXTRACT_COST) return false;
  profile.rough -= EXTRACT_COST;
  addGem(profile, it.gem);
  delete it.gem;
  return true;
}

// ---------- Tienda del Joyero ----------
export const SHOP_SIZE = 5;
export const SHOP_MS = 30 * 60 * 1000;
export const shopPeriod = (now = Date.now()) => Math.floor(now / SHOP_MS);
export const shopLeft = (now = Date.now()) => SHOP_MS - (now % SHOP_MS);

// Las existencias salen de la media hora del reloj y de la clase: recargar el juego no las cambia.
export function shopStock(profile, now = Date.now()) {
  const p = shopPeriod(now);
  let s = (p ^ [...profile.cls].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)) >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ids = Object.keys(GEMS), sold = profile.gemShop && profile.gemShop.p === p ? profile.gemShop.sold : [];
  const total = QUALITY_WEIGHT.reduce((a, b) => a + b, 0);
  return Array.from({ length: SHOP_SIZE }, (_, i) => {
    const id = ids.splice(Math.floor(rnd() * ids.length), 1)[0];
    let r = rnd() * total, q = 1;
    while (q < 3 && (r -= QUALITY_WEIGHT[q]) >= 0) q++;
    return { id, q, price: GEM_PRICE[q], sold: sold.includes(i) };
  });
}
// period: la media hora que el jugador estaba viendo; si ya rotó, no se compra otra cosa sin querer.
export function buyGem(profile, i, period, now = Date.now()) {
  const g = period === shopPeriod(now) && shopStock(profile, now)[i];
  if (!g || g.sold || (profile.rough || 0) < g.price) return false;
  profile.rough -= g.price;
  if (!profile.gemShop || profile.gemShop.p !== period) profile.gemShop = { p: period, sold: [] };
  profile.gemShop.sold.push(i);
  addGem(profile, g);
  return true;
}
