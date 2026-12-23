// Baúl del campamento: guarda objetos fuera del inventario. Cada personaje tiene el suyo.
// Se amplía con oro: más ranuras en una pestaña o pestañas nuevas.

export const STASH = {
  slots: 10, // ranuras con las que empieza cada pestaña
  step: 5, // ranuras que añade cada compra
  maxSlots: 40, maxTabs: 5,
  slotCost: 200, slotGrow: 1.35, // el precio sube con cada compra de ranuras, en cualquier pestaña
  tabCost: 1000, tabGrow: 5,
};

// ---------- Guardado: profile.stash ----------
// { tabs: [{ slots, items: [objetos] }] }
const newTab = () => ({ slots: STASH.slots, items: [] });
export const newStash = () => ({ tabs: [newTab()] });
export const ensureStash = (profile) => profile.stash || (profile.stash = newStash());
export const stashItems = (stash) => (stash ? stash.tabs.flatMap((t) => t.items) : []);

export function slotCost(stash) {
  const bought = stash.tabs.reduce((n, t) => n + (t.slots - STASH.slots) / STASH.step, 0);
  return Math.round(STASH.slotCost * STASH.slotGrow ** bought / 10) * 10;
}
export const tabCost = (stash) => STASH.tabCost * STASH.tabGrow ** (stash.tabs.length - 1);

export function buySlots(profile, i) {
  const stash = ensureStash(profile), tab = stash.tabs[i], cost = slotCost(stash);
  if (!tab || tab.slots >= STASH.maxSlots || profile.gold < cost) return false;
  profile.gold -= cost;
  tab.slots += STASH.step;
  return true;
}
export function buyTab(profile) {
  const stash = ensureStash(profile), cost = tabCost(stash);
  if (stash.tabs.length >= STASH.maxTabs || profile.gold < cost) return false;
  profile.gold -= cost;
  stash.tabs.push(newTab());
  return true;
}

// Pasa un objeto de una lista a otra si queda sitio.
export function moveItem(from, to, max, id) {
  const i = from.findIndex((it) => it.id === id);
  if (i < 0 || to.length >= max) return false;
  to.push(...from.splice(i, 1));
  return true;
}

export function validStash(s, validItem) {
  return !!s && Array.isArray(s.tabs) && s.tabs.length >= 1 && s.tabs.length <= STASH.maxTabs
    && s.tabs.every((t) => t && Number.isInteger(t.slots) && t.slots >= STASH.slots && t.slots <= STASH.maxSlots
      && (t.slots - STASH.slots) % STASH.step === 0 && Array.isArray(t.items) && t.items.length <= t.slots && t.items.every(validItem));
}
