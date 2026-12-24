// Punto de entrada: entrada, bucle principal, HUD y el campamento (hub).
import { RIFT_TIME, PROGRESS_GOAL, CLASSES, PYLONS, scale, FERVOR_PER_CHARGE, RIFT_DMG, ANCIENT_UNLOCK, MAX_LEVEL, lootLevel } from './config.js';
import { Rift, fmt } from './rift.js';
import { Assault, ANCIENTS, ANCIENT_SLOTS, TORMENT_AFFIXES, tormentMods, tormentUnlocked } from './assault.js';
import { puzzleArt } from './malakar.js';
import { Horde, HORDE, PASSIVES, MAX_LV, hordeWeapons } from './horda.js';
import { AtlasNode } from './atlas.js';
import { PETS, PET_NUM, PET_RAR, PET_RAR_NAME, BONUS, EGG, FUSE, petBonus, parsePet, activePet, newPets, eggChance, eggSpecies, petOdds, warmEggs, hatch, fuse } from './mascotas.js';
import { Companion } from './mascotavista.js';
import { AtlasView } from './atlasvista.js';
import {
  ATLAS, BIOMES, biomeAt, newAtlas, nodeKey, isDone, isOpen, isSeen, ownedMaps, mapCount, addMaps, spendMap, mergeMaps, mapLevel, nodeUnique, nodePrimal, neighbors,
  TABLETS, tabletMods, revivesWith, tabletCount, ownedTablets, spendTablets, addTablets,
} from './atlasmapa.js';
import {
  SLOTS, RARITY, powerText, PARAGON, computeStats, affixLabel, affixRole, isMythic, isPrized, changeSet, changePassive, passiveValue, UNIQUE_CHANCE,
  effAffix, roleFits, roleName, effMin, effMax, effArmor, transferResult, transferCost, transferUpgrade, upgradeCost, salvageValue, upgradeItem, reEnchant, MAX_UPGRADE,
  ORBS, orbCount, addOrbs, spendOrb, unsealPrimal, PRIMAL_ITEM_CHANCE, PRIMAL_SECOND_CHANCE,
} from './loot.js';
import {
  GEMS, EXTRACT_COST, gemName, gemText, gemBoostText, SHOP_GRADE, ownedGems, addGem, socketGem, extractGem, shopStock, shopPeriod, shopLeft, buyGem,
} from './gemas.js';
import { SETS, TIERS, setCounts } from './sets.js';
import { initSprites, loadArt, loadItemArt, itemIcon, itemIconOf, gemIcon, orbIcon, skillIcon, hordeIcon, spriteURL, propURL, petURL, sprName, artLost } from './sprites.js';
import { Camp } from './camp.js';
import { STASH, ensureStash, slotCost, tabCost, buySlots, buyTab, moveItem } from './baul.js';
import { talentPoints, spentPoints, rank, canLearn, learn, respecCost, TALENT_CAP, FORMS, specOf, branchesOf, branchPoints, chooseSpec } from './talents.js';
import { loadProfile, saveProfile, resetProfile, addXp, xpForLevel, maxed, peekCharacter, isFirstRun, exportData, parseImport, applyImport } from './save.js';
import { PORTAL, gateIcon } from './portal.js';
import { LifeOrb } from './esfera.js';
import { NATIVO, alPulsarAtras, compartirArchivo } from './nativo.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const minimap = $('minimap');

let firstRun = isFirstRun(); // primera vez: se pide elegir clase
let profile = loadProfile();
let rift = null;
let parked = null; // partida que espera al otro lado del portal: { run, until }
let paused = false;
let selectedLevel = Math.max(1, profile.maxLevel);
let selected = null; // { from: 'inv'|'eq'|'loot'|'baul', key }
let tab = 'equipo'; // equipo | herrero | encantador | joyero
let camp = null;
let smithTab = 'mejorar'; // mejorar | transferir | tienda
let jewelTab = 'comprar'; // comprar | engarzar
let xferTo = null; // destino de la transferencia: { from: 'inv'|'eq', key }
const sellSel = new Set(); // ids marcados para vender
let panel = null; // panel abierto del campamento
let charTab = 'stats'; // stats | talentos (pestañas del panel Personaje)
let talentBranch = 0;
let stashTab = 0; // pestaña abierta del baúl
const INV_MAX = 40;

// ---------- Entrada ----------
const input = {
  keys: new Set(), pressed: new Set(),
  mouse: { x: 0, y: 0, left: false, right: false },
  world: { x: 0, y: 0 },
  stick: { x: 0, y: 0 },
  auto: false, // ataque y apuntado automáticos (modo celular)
};

// Modo táctil: dispositivos con puntero grueso, o ?touch=1 para probar en escritorio.
const params = new URLSearchParams(location.search);
const touchMode = params.get('touch') === '1' || (params.get('touch') !== '0' && matchMedia('(pointer: coarse)').matches);
input.auto = touchMode;
document.body.classList.toggle('touch', touchMode);
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (e.target.tagName === 'TEXTAREA' && k !== 'escape') return; // escribiendo en un campo de texto
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
  if (rift && rift.choice) { choiceKey(k); return; }
  if (rift && rift.puzzle && !paused && !panel && k !== 'escape' && k !== 'i' && k !== 'p') { if (!e.repeat) rift.puzzleKey(k); return; }
  if (k === 'escape' && panel) { closePanel(); return; }
  if (k === 'escape' && rift && !rift.ended) { togglePause(); return; }
  if (k === 't' && !e.repeat && !panel) { usePortal(); return; }
  if ((k === 'i' || k === 'p') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { togglePanel(k === 'i' ? 'equipo' : 'stats'); return; }
  if (!input.keys.has(k)) input.pressed.add(k);
  input.keys.add(k);
});
addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { input.keys.clear(); input.mouse.left = input.mouse.right = false; });
canvas.addEventListener('mousemove', (e) => { input.mouse.x = e.clientX; input.mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => {
  // Además del estado, se guarda el clic para que uno muy rápido no se pierda entre fotogramas.
  if (e.button === 0) { input.mouse.left = true; input.pressed.add('click0'); }
  if (e.button === 2) { input.mouse.right = true; input.pressed.add('click1'); }
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) input.mouse.left = false;
  if (e.button === 2) input.mouse.right = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// La vista del mundo se aleja en pantallas pequeñas para que se vea lo suficiente alrededor.
let dpr = 1, zoom = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  zoom = Math.max(0.62, Math.min(1, Math.min(innerWidth, innerHeight) / 560));
  // La esfera de vida se encoge en pantallas pequeñas: en el celular deja sitio al joystick y en PC, a la barra de habilidades.
  const k = touchMode ? Math.max(0.82, Math.min(1, innerWidth / 412, innerHeight / 440)) : Math.max(0.6, Math.min(1, Math.max(0.75, innerHeight / 800), (innerWidth / 2 - 230) / 216));
  document.body.style.setProperty('--corner', k.toFixed(3));
}
addEventListener('resize', resize);
resize();

// ---------- Controles táctiles ----------
// Ranuras con botón táctil: secundaria, movilidad, control y tónico (la básica es automática).
let TOUCH_SLOTS = [1, 2, 3, 4, 5, 6]; // ranuras con botón en celular (la 0 es automática)
const skillsOf = () => CLASSES[profile.cls].skills;
function buildTouch() {
  $('touch-btns').innerHTML = TOUCH_SLOTS.map((i) => {
    const s = skillsOf()[i];
    return `<div class="skill tbtn tb-s${i}${i === 6 ? ' ult' : ''}" data-skill="${s.id}" data-act="s${i}">
      <img class="icon icon-img" src="${skillIcon(s.id)}" alt="">
      <div class="cd"></div><div class="cdt"></div><div class="key">${s.name}</div></div>`;
  }).join('');
  for (const b of document.querySelectorAll('[data-act]')) {
    b.addEventListener('touchstart', (e) => { e.preventDefault(); input.pressed.add(b.dataset.act); }, { passive: false });
    b.addEventListener('mousedown', () => input.pressed.add(b.dataset.act));
  }
}
const orb = new LifeOrb($('orb')); // esfera de vida
// En el celular los botones tapan la esfera, así que el número de vida la bordea; en PC va dentro, y el icono de XP pasa al otro lado.
const lifeText = $(touchMode ? 'orb-text' : 'orb-num');
if (!touchMode) $('orb-xp').setAttribute('transform', 'translate(198 0)');
const stick = { id: null, ox: 0, oy: 0 };
const STICK_R = 55;
function stickMove(x, y) {
  let dx = x - stick.ox, dy = y - stick.oy;
  const d = Math.hypot(dx, dy);
  if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
  const m = Math.min(1, d / STICK_R);
  input.stick.x = d > 6 ? (dx / (Math.hypot(dx, dy) || 1)) * m : 0;
  input.stick.y = d > 6 ? (dy / (Math.hypot(dx, dy) || 1)) * m : 0;
  $('stick-knob').style.transform = `translate(${dx}px, ${dy}px)`;
}
function stickEnd() {
  stick.id = null; input.stick.x = input.stick.y = 0;
  $('stick').classList.add('hidden');
}
const zone = $('stick-zone');
zone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (stick.id !== null) return;
  const t = e.changedTouches[0];
  stick.id = t.identifier; stick.ox = t.clientX; stick.oy = t.clientY;
  const el = $('stick');
  el.style.left = t.clientX + 'px'; el.style.top = t.clientY + 'px';
  el.classList.remove('hidden');
  stickMove(t.clientX, t.clientY);
}, { passive: false });
zone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) if (t.identifier === stick.id) stickMove(t.clientX, t.clientY);
}, { passive: false });
const endT = (e) => { for (const t of e.changedTouches) if (t.identifier === stick.id) stickEnd(); };
zone.addEventListener('touchend', endT);
zone.addEventListener('touchcancel', endT);
$('tpause').addEventListener('click', () => { if (rift && !rift.ended && !rift.choice) togglePause(); });
$('tportal').innerHTML = `<img src="${gateIcon()}" alt="">`;
$('tportal').addEventListener('click', () => usePortal());
$('tbag').addEventListener('click', () => togglePanel('equipo'));

// ---------- Grieta ----------
// node: { tier, biomeId, node } al entrar a un nodo del Atlas.
function startRift(level, ancient = null, torment = 0, horde = false, node = null) {
  if (ancient && !ancientsOpen()) return;
  closePanel();
  dropParked(); // una partida nueva cierra el portal de la anterior
  const stats = computeStats(profile);
  const opts = {
    level, charLevel: profile.level, stats, input, cls: profile.cls,
    // ?bestiario=osario|colmena|abismo fuerza un bestiario (para probar); si no, cada grieta elige uno al azar.
    bestiary: params.get('bestiario'),
    ancient, torment,
    onEnd: endRift,
    onWin: winRun,
    onLoot: (it) => lootLine(it),
    onMessage: (t, c) => message(t, c),
  };
  rift = node ? new AtlasNode({ ...opts, ...node }) : horde ? new Horde({ ...opts, rewardLevel: level }) : ancient ? new Assault(opts) : new Rift(opts);
  rift.owner = profile;
  // Desde la profundidad que abre el Atlas, el Heraldo puede soltar un mapa.
  if (!node && !horde && !ancient && level >= ANCIENT_UNLOCK) rift.mapChance = ATLAS.riftMap;
  if (ancient) rift.eggDry = profile.pets ? profile.pets.dry : 0;
  showRun();
  if (node) message(`${rift.biome.name} · Mapa T${node.tier} · Nivel ${rift.L}`, rift.biome.color);
  else if (horde) message('Horda sin fin: sobrevive', '#ff9a60');
  else if (ancient) message(`Asalto a los antiguos · Nivel ${level}${torment ? ` · Tormento ${torment}` : ''}`, '#a8b8ff');
  else message(`Grieta · Profundidad ${level} · ${rift.bestiary.name}`, '#c9a0ff');
}

// Pone en pantalla la partida de `rift`, recién empezada o de vuelta del campamento.
function showRun() {
  const horde = !!rift.horde, ancient = rift.assaultId, used = rift.atlas && rift.used.length;
  $('camp-ui').classList.add('hidden');
  $('touch').classList.remove('in-camp');
  $('results').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('messages').innerHTML = '';
  $('loot-feed').innerHTML = '';
  // En la Horda las armas atacan solas: solo queda el botón de movilidad.
  TOUCH_SLOTS = horde ? [2] : [1, 2, 3, 4, 5, 6];
  document.body.classList.toggle('horde', horde);
  $('horde-build').classList.toggle('hidden', !horde);
  $('choice').classList.add('hidden');
  shownChoice = null; shownBuild = '';
  buildSkillbar(horde);
  $('touch').classList.toggle('hidden', !touchMode);
  stickEnd();
  if (touchMode) buildTouch();
  orb.reset();
  const pet = activePet(profile);
  if (!pet) rift.pet = null;
  else if (!rift.pet || rift.pet.sp !== pet.sp || rift.pet.rar !== pet.rar) rift.pet = new Companion(pet.sp, pet.rar);
  paused = false;
  $('btn-portal').classList.toggle('hidden', horde);
  $('btn-abandon').classList.toggle('hidden', rift.won);
  $('btn-abandon').textContent = rift.atlas ? `Abandonar nodo (pierdes el mapa${used ? ' y las tablas' : ''})` : horde ? 'Terminar partida' : ancient ? 'Abandonar asalto' : 'Abandonar grieta';
  $('hud-progress').classList.toggle('segmented', !!ancient);
  $('hud-progress').classList.remove('pillar');
  $('hud-progress').style.setProperty('--seg', ancient ? `${100 / ANCIENTS[ancient].bars}%` : '');
}

// ---------- Portal al campamento ----------
// La partida se conserva tal como quedó, con el botín del suelo, hasta empezar otra o pasados PORTAL.keep.
function usePortal() {
  if (rift && !paused && !rift.choice) rift.togglePortal();
}
// El portal se abrió: el jugador sale al campamento con lo que recogió.
function leaveByPortal() {
  const run = rift, first = run.won && !run.told;
  const s = bank(run);
  parked = { run, until: Date.now() + PORTAL.keep };
  rift = null;
  input.pressed.clear();
  closePanel();
  camp.cls = profile.cls;
  camp.arrive();
  syncGate();
  saveProfile();
  if (first) { // tras completar un mapa o vencer a un antiguo, primero el resumen
    run.told = true;
    const r = { ...run.result(true), ...s };
    stickEnd();
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    if (run.atlas) endAtlas(r); else endAssault(r);
    return;
  }
  leaveRun();
  toast(`${s.wait ? `Inventario lleno: ${s.wait} objeto${s.wait > 1 ? 's esperan y pasarán solos' : ' espera y pasará solo'} cuando hagas sitio. ` : ''}Tu partida te espera ${PORTAL.keep / 60000} minutos al otro lado del portal.`);
}
function returnByPortal() {
  if (!parked || parked.run.owner !== profile) return;
  const run = parked.run;
  parked = null;
  syncGate();
  closePanel();
  rift = run;
  rift.setStats(computeStats(profile));
  rift.comeBack();
  input.pressed.clear();
  input.mouse.left = input.mouse.right = false;
  showRun();
}
// Cierra el portal: la partida que esperaba y lo que quedó en su suelo se pierden.
function dropParked() {
  if (!parked) return false;
  const { run } = parked;
  parked = null;
  syncGate();
  bank(run, true);
  if (!run.won) run.owner.runs++;
  saveProfile();
  return true;
}
// Cada fotograma en el campamento: tiempo que queda, y a qué personaje pertenece el portal.
function syncGate() {
  if (parked) {
    const mine = parked.run.owner === profile;
    // Vencido, o su personaje ya no existe (progreso borrado o partida importada).
    if (Date.now() >= parked.until || peekCharacter(parked.run.cls) !== parked.run.owner) { dropParked(); if (mine) toast('El portal se cerró.'); return; }
  }
  camp.gate = parked && parked.run.owner === profile ? { label: `Portal · ${clock((parked.until - Date.now()) / 1000)}` } : null;
}
// Lo que no cabía en el inventario pasa en cuanto hay sitio.
function claimWaiting() {
  if (!parked || parked.run.owner !== profile || !parked.run.loot.length || profile.inventory.length >= INV_MAX) return;
  const n = parked.run.loot.length, s = bank(parked.run), got = n - s.wait;
  if (!got) return;
  saveProfile();
  toast(`${got} objeto${got > 1 ? 's pasaron' : ' pasó'} a tu inventario.${s.wait ? ` ${s.wait > 1 ? `Esperan ${s.wait}` : 'Espera 1'} más.` : ''}`);
}

// ---------- Fin de la partida ----------
// Pasa al personaje lo ganado desde la última vez y devuelve los totales de la partida. Lo que no cabe en el
// inventario va a la alforja del Escarabajo si acompaña (en la Horda no); si tampoco cabe, se queda en la partida,
// y con `final` se pierde.
function bank(run, final = false) {
  const who = run.owner, s = run.sum || (run.sum = { xp: 0, gained: 0, gold: 0, loot: [], orbs: [], maps: [], tablets: [], eggs: [], gems: [], bag: 0, ready: 0 });
  if (maxed(who)) run.xp = 0; // en el nivel máximo ya no se gana experiencia
  const xp = Math.round(run.xp);
  s.xp += xp; s.gained += addXp(who, xp); run.xp = 0;
  s.gold += run.gold; who.gold = (who.gold || 0) + run.gold; run.gold = 0;
  addOrbs(who, run.orbs); s.orbs.push(...run.orbs); run.orbs = [];
  if (run.maps.length || run.tablets.length) {
    const at = who.atlas || (who.atlas = newAtlas());
    addMaps(at, run.maps); s.maps.push(...run.maps); run.maps = [];
    addTablets(at, run.tablets); s.tablets.push(...run.tablets); run.tablets = [];
  }
  for (const g of run.gemLoot) addGem(who, g);
  s.gems.push(...run.gemLoot); run.gemLoot = [];
  if (run.eggs.length) { // los huevos van al nido
    const ps = who.pets || (who.pets = newPets());
    for (const e of run.eggs) ps.eggs.push({ ...e, left: EGG.games });
    s.eggs.push(...run.eggs); run.eggs = [];
  }
  const pet = activePet(who), wait = [];
  const room = pet && pet.sp === 'escarabajo' && !run.horde;
  for (const it of run.loot) {
    if (who.inventory.length < INV_MAX) who.inventory.push(it);
    else if (room && who.pets.bag.length < PET_NUM.bag) { who.pets.bag.push(it); s.bag++; } else { wait.push(it); continue; }
    s.loot.push(it);
  }
  if (final) s.loot.push(...wait);
  run.loot = final ? [] : wait;
  return { ...s, wait: final ? 0 : wait.length, lost: final ? wait.length : 0 };
}
// Acerca la eclosión de los huevos: una vez por partida terminada.
function warm(run) { if (run.owner.pets) run.sum.ready = warmEggs(run.owner.pets); }

// Mapa completado o antiguo vencido. El progreso se guarda ya; el jugador sigue dentro y sale con el portal.
function winRun(run) {
  bank(run);
  warm(run);
  if (run.atlas) winAtlas(run); else winAssault(run);
  saveProfile();
  $('btn-abandon').classList.add('hidden');
  message(touchMode ? 'Recoge el botín y sal con el portal' : 'Recoge el botín y pulsa T para abrir el portal', '#8ffff0');
}
// Quita la partida de la pantalla y muestra el campamento.
function leaveRun() {
  rift = null;
  $('results').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('touch').classList.add('hidden');
  showHub();
}
const resultsOpen = () => !$('results').classList.contains('hidden');

function endRift(r) {
  r = { ...r, ...bank(rift, true) };
  // Cuenta la partida terminada, no la abandonada. La Horda no tiene final: vale si duró un minuto.
  if (r.completed || (r.horde && r.elapsed >= 60)) { warm(rift); r.ready = rift.sum.ready; }
  if (r.horde) { endHorde(r); return; }
  if (r.assault) { endAssault(r); return; }
  if (r.atlas) { profile.runs++; endAtlas(r); return; }
  profile.runs++;
  let unlocked = 0;
  const wasOpen = ancientsOpen();
  if (r.completed && !r.failed) {
    const frac = r.timeLeft / RIFT_TIME;
    unlocked = frac > 0.5 ? 3 : frac > 0.25 ? 2 : 1;
    profile.maxLevel = Math.max(profile.maxLevel, r.level + unlocked);
    const best = profile.best[r.level];
    if (!best || r.elapsed < best) profile.best[r.level] = Math.round(r.elapsed);
    selectedLevel = Math.min(profile.maxLevel, r.level + unlocked);
  }
  saveProfile();

  const title = !r.completed ? 'Grieta abandonada' : r.died ? 'Has caído' : r.failed ? 'La grieta se cerró' : '¡Grieta sellada!';
  const legs = r.loot.filter((i) => isMythic(i.rarity)).length;
  $('results-body').innerHTML = `
    <h2>${title}</h2>
    <div class="results-row"><span>Profundidad</span><b>${r.level}</b></div>
    <div class="results-row"><span>Tiempo</span><b>${clock(r.elapsed)}${r.completed && !r.failed ? ` (sobraron ${clock(r.timeLeft)})` : ''}</b></div>
    <div class="results-row"><span>Enemigos eliminados</span><b>${r.kills}</b></div>
    ${xpRow(r)}
    <div class="results-row"><span>Oro</span><b style="color:#ffd23a">+${fmt(r.gold || 0)}</b></div>
    <div class="results-row"><span>Objetos</span><b>${r.loot.length}${legs ? ` (${legs} mítico${legs > 1 ? 's' : ''})` : ''}</b></div>
    ${orbsRow(r.orbs)}
    ${gemsRow(r.gems)}
    ${mapsRow(r.maps)}
    ${unlocked ? `<div style="color:#c9a0ff;font-size:18px;margin-top:6px">Desbloqueada hasta la profundidad ${profile.maxLevel} (+${unlocked})</div>` : ''}
    ${!wasOpen && ancientsOpen() ? `<div style="color:#a8b8ff;font-size:18px;margin-top:6px">¡El portal del Asalto a los antiguos y el Atlas de Umbra se han abierto en el campamento!</div>` : ''}
    ${stashNotes(r)}
    <div class="results-actions">
      <button id="btn-next" class="primary">${unlocked ? `Continuar a profundidad ${selectedLevel}` : `Reintentar profundidad ${r.level}`}</button>
      <button id="btn-town">Volver al campamento</button>
    </div>`;
  $('results').classList.remove('hidden');
  // Seguir directamente: a la profundidad recién desbloqueada o, si no se completó, la misma.
  $('btn-next').onclick = () => { rift = null; startRift(unlocked ? selectedLevel : r.level); };
  $('btn-town').onclick = leaveRun;
}

// Antiguo vencido: racha sin huevos, victorias y récord de Tormento.
function winAssault(run) {
  const id = run.assaultId, ps = profile.pets || (profile.pets = newPets());
  ps.dry = run.drops.some((d) => d.kind === 'egg') ? 0 : ps.dry + 1;
  profile.ancients = { ...(profile.ancients || {}), [id]: (profile.ancients?.[id] || 0) + 1 };
  // Récord de Tormento por antiguo: el más alto vencido.
  const prevBest = profile.tormentBest?.[id] ?? -1, prevUnlocked = tormentUnlocked(profile.tormentBest);
  run.sum.record = run.torment > prevBest && run.torment > 0;
  if (run.torment > prevBest) profile.tormentBest = { ...(profile.tormentBest || {}), [id]: run.torment };
  const unlocked = tormentUnlocked(profile.tormentBest);
  run.sum.unlocked = unlocked > prevUnlocked ? unlocked : 0;
}
// Resumen del Asalto a los antiguos, al caer, al abandonar o al salir por el portal tras vencer. No desbloquea
// profundidades ni da experiencia; solo oro y botín.
function endAssault(r) {
  saveProfile();
  const A = ANCIENTS[r.assault];
  const title = !r.completed ? 'Asalto abandonado' : r.died ? 'Has caído' : `¡${A.name} ha caído!`;
  const primals = r.loot.filter((i) => i.rarity === 'primigenio').length;
  const uniq = r.loot.filter((i) => i.set).length;
  const prized = [primals ? `<span style="color:${RARITY.primigenio.color}">${primals} primigenio${primals > 1 ? 's' : ''}</span>` : '', uniq ? `<span style="color:${RARITY.unico.color}">${uniq} único${uniq > 1 ? 's' : ''}</span>` : ''].filter(Boolean).join(', ');
  $('results-body').innerHTML = `
    <h2>${title}</h2>
    <div class="results-row"><span>Antiguo</span><b>${A.name}, ${A.title}</b></div>
    <div class="results-row"><span>Nivel</span><b>${r.level}${r.torment ? ` · <span class="torment-tag">Tormento ${r.torment}</span>` : ''}</b></div>
    <div class="results-row"><span>Tiempo</span><b>${clock(r.elapsed)}</b></div>
    <div class="results-row"><span>Oro</span><b style="color:#ffd23a">+${fmt(r.gold || 0)}</b></div>
    <div class="results-row"><span>Objetos</span><b>${r.loot.length}${prized ? ` (${prized})` : ''}</b></div>
    ${orbsRow(r.orbs)}
    ${gemsRow(r.gems)}
    ${r.eggs.map((e) => `<div class="results-row"><span>Huevo</span><b class="orb-list" style="color:${PETS[e.sp].color}"><span><img class="icon-img small" src="${propURL(`huevo_${e.sp}`)}" alt="">${PETS[e.sp].name}</span></b></div>`).join('')}
    ${r.record ? `<div class="torment-tag" style="font-size:18px;margin-top:6px">¡Nuevo récord: Tormento ${r.torment}!</div>` : ''}
    ${r.unlocked ? `<div class="torment-tag" style="font-size:16px;margin-top:6px">Tormento ${r.unlocked} desbloqueado</div>` : ''}
    ${stashNotes(r)}
    <div class="results-actions">
      <button id="btn-next" class="primary">Repetir asalto${r.torment ? ` (Tormento ${r.torment})` : ''}</button>
      <button id="btn-town">Volver al campamento</button>
    </div>`;
  $('results').classList.remove('hidden');
  $('btn-next').onclick = () => { rift = null; startRift(assaultLevel(), r.assault, r.torment); };
  $('btn-town').onclick = leaveRun;
}

function stashNotes({ lost, wait, bag, ready }) {
  const left = parked ? parked.run.drops.filter((d) => d.kind !== 'globe' && d.kind !== 'gold').length : 0;
  return `${ready ? `<div style="color:#ffd070;font-size:18px;margin-top:6px">${ready > 1 ? `¡${ready} huevos están listos` : '¡Un huevo está listo'} para abrirse en el nido del campamento!</div>` : ''}
    ${bag ? `<div class="muted">Inventario lleno: tu Escarabajo guardó ${bag} objeto${bag > 1 ? 's' : ''} en su alforja.</div>` : ''}
    ${wait ? `<div class="muted">Inventario lleno: ${wait} objeto${wait > 1 ? 's esperan y pasarán solos' : ' espera y pasará solo'} cuando hagas sitio.</div>` : ''}
    ${left ? `<div style="color:#8ffff0">${left > 1 ? `Quedaron ${left} objetos` : 'Quedó 1 objeto'} en el suelo: puedes volver por el portal.</div>` : ''}
    ${parked ? `<div class="muted">El portal sigue abierto ${PORTAL.keep / 60000} minutos o hasta que empieces otra partida.</div>` : ''}
    ${lost ? `<div class="muted">Inventario lleno: se perdieron ${lost} objetos.</div>` : ''}
    ${profile.inventory.length >= INV_MAX && !wait ? '<div class="muted">Tu inventario está lleno: vende objetos en el herrero antes de seguir o perderás el botín.</div>' : ''}`;
}
// Jefe del nodo derrotado: el nodo queda completado y abre los que están unidos a él.
function winAtlas(run) {
  const at = ensureAtlas(), [x, y] = run.node.split(',').map(Number);
  const open = () => neighbors(at.seed, x, y).filter(([a, b]) => isOpen(at, a, b)).length, before = open();
  profile.runs++;
  at.nodes[run.node] = run.tier;
  run.sum.opened = open() - before;
}
// Resumen de un nodo del Atlas, al caer, al abandonar o al salir por el portal tras completarlo.
function endAtlas(r) {
  const { tier, biomeId, used } = r.atlas, B = BIOMES[biomeId], { opened } = r;
  const won = r.completed && !r.failed;
  saveProfile();
  const primals = r.loot.filter((i) => i.rarity === 'primigenio').length, uniq = r.loot.filter((i) => i.set).length;
  const prized = [primals ? `<span style="color:${RARITY.primigenio.color}">${primals} primigenio${primals > 1 ? 's' : ''}</span>` : '', uniq ? `<span style="color:${RARITY.unico.color}">${uniq} único${uniq > 1 ? 's' : ''}</span>` : ''].filter(Boolean).join(', ');
  $('results-body').innerHTML = `
    <h2>${won ? '¡Nodo completado!' : r.died ? 'Has caído' : 'Nodo abandonado'}</h2>
    <div class="results-row"><span>Bioma</span><b style="color:${B.color}">${B.name}</b></div>
    <div class="results-row"><span>Mapa</span><b>T${tier} · Nivel ${r.level}${used ? ` · ${used} tabla${used > 1 ? 's' : ''}` : ''}</b></div>
    <div class="results-row"><span>Tiempo</span><b>${clock(r.elapsed)}</b></div>
    <div class="results-row"><span>Enemigos eliminados</span><b>${r.kills}</b></div>
    ${xpRow(r)}
    <div class="results-row"><span>Oro</span><b style="color:#ffd23a">+${fmt(r.gold || 0)}</b></div>
    <div class="results-row"><span>Objetos</span><b>${r.loot.length}${prized ? ` (${prized})` : ''}</b></div>
    ${orbsRow(r.orbs)}
    ${gemsRow(r.gems)}
    ${mapsRow(r.maps)}
    ${tabletsRow(r.tablets)}
    ${opened > 0 ? `<div style="color:#c9a0ff;font-size:18px;margin-top:6px">${opened} nodo${opened > 1 ? 's nuevos' : ' nuevo'} en el Atlas</div>` : ''}
    ${won ? '' : `<div class="muted">El nodo sigue pendiente. ${used ? 'El mapa y las tablas se perdieron' : 'El mapa se perdió'}, pero conservas lo que recogiste.</div>`}
    ${stashNotes(r)}
    <div class="results-actions">
      <button id="btn-next" class="primary">Volver al Atlas</button>
      <button id="btn-town">Volver al campamento</button>
    </div>`;
  $('results').classList.remove('hidden');
  $('btn-town').onclick = leaveRun;
  $('btn-next').onclick = () => { leaveRun(); openPanel('atlas'); };
}
// Experiencia ganada y niveles subidos, o que ya no quedan más.
function xpRow({ xp, gained }) {
  const up = gained ? ` · ¡${gained} nivel${gained > 1 ? 'es' : ''}!` : '', top = maxed(profile);
  return `<div class="results-row"><span>Experiencia</span><b>${top && !xp ? '' : `+${fmt(xp)}${up}`}${top ? `${xp ? ' · ' : ''}Nivel máximo (${MAX_LEVEL})` : ''}</b></div>`;
}
// Mapas recogidos en una partida.
function mapsRow(list) {
  if (!list || !list.length) return '';
  const n = {};
  for (const t of list) n[t] = (n[t] || 0) + 1;
  return `<div class="results-row"><span>Mapas del Atlas</span><b class="orb-list" style="color:#e0b8ff">${Object.keys(n).map((t) => `<span><img class="icon-img small" src="${propURL('mapa')}" alt="">T${t}${n[t] > 1 ? ` ×${n[t]}` : ''}</span>`).join(' ')}</b></div>`;
}
// Tablas de modificador recogidas en un nodo.
function tabletsRow(list) {
  if (!list.length) return '';
  return `<div class="results-row"><span>Tablas</span><b class="orb-list">${Object.keys(TABLETS).filter((id) => list.includes(id)).map((id) => {
    const n = list.filter((o) => o === id).length;
    return `<span style="color:${TABLETS[id].color}"><img class="icon-img small" src="${propURL(`tabla_${id}`)}" alt="">${TABLETS[id].name.replace(/^Tabla (de |del )(la |los )?/, '')}${n > 1 ? ` ×${n}` : ''}</span>`;
  }).join(' ')}</b></div>`;
}
// Final de la Horda: siempre se cobra lo ganado y se guarda el récord de la clase.
function endHorde(r) {
  profile.rough = (profile.rough || 0) + r.rough;
  const old = profile.horde || { time: 0, kills: 0, runs: 0 }, time = Math.floor(r.elapsed);
  const record = time > old.time;
  profile.horde = { time: Math.max(old.time, time), kills: Math.max(old.kills, r.kills), runs: old.runs + 1 };
  saveProfile();
  $('results-body').innerHTML = `
    <h2>${r.died ? 'La horda te sepultó' : 'Partida terminada'}</h2>
    <div class="big-time">${clock(time)}</div>
    ${record ? '<div style="color:#ffd23a;font-size:18px">¡Nuevo récord!</div>' : `<div class="muted">Tu récord: ${clock(old.time)}</div>`}
    <div class="horde-build">${buildIcons(r.horde.build)}</div>
    <div class="results-row"><span>Nivel alcanzado</span><b>${r.horde.level}</b></div>
    <div class="results-row"><span>Enemigos eliminados</span><b>${r.kills}</b></div>
    ${xpRow(r)}
    <div class="results-row"><span>Gemas en bruto</span><b class="rough">+${r.rough}${roughIcon()}</b></div>
    <div class="results-row"><span>Objetos</span><b>${r.loot.length}</b></div>
    ${orbsRow(r.orbs)}
    ${stashNotes(r)}
    <div class="results-actions">
      <button id="btn-next" class="primary">Otra partida</button>
      <button id="btn-town">Volver al campamento</button>
    </div>`;
  $('results').classList.remove('hidden');
  $('btn-next').onclick = () => { rift = null; startHorde(); };
  $('btn-town').onclick = leaveRun;
}
const startHorde = () => startRift(Math.max(1, profile.maxLevel), null, 0, true);

// ---------- Horda: mejoras ----------
let shownChoice = null, choiceAt = 0, shownBuild = '';
const upgradeIcon = (c) => {
  if (c.kind === 'pasivo') return itemIcon(PASSIVES[c.id].slot, 'raro', profile.cls);
  if (c.kind === 'arma') return c.id === 'basico' ? skillIcon(skillsOf()[0].id) : c.id === 'clase' ? skillIcon(hordeWeapons(profile.cls).clase.icon) : hordeIcon(c.id);
  return c.kind === 'vida' ? skillIcon('potion') : hordeIcon('gema');
};
// Iconos de armas y pasivos con su nivel; las evolucionadas llevan estrella.
const buildIcons = (list) => ['arma', 'pasivo'].map((k) => `<div class="hb-row">${list.filter((b) => b.kind === k).map((b) => `
  <span class="hb ${k} ${b.evo ? 'evo' : b.ready ? 'ready' : b.max ? 'max' : ''}" title="${b.name}"><img class="icon-img" src="${upgradeIcon(b)}" alt="${b.name}"><i>${b.evo ? '★' : b.lv}</i></span>`).join('')}</div>`).join('');

// Se llama en cada fotograma: abre o cierra la ventana según lo que pida la partida.
function syncChoice() {
  const c = rift && !rift.ended ? rift.choice : null;
  if (c === shownChoice) return;
  shownChoice = c; choiceAt = performance.now();
  $('choice').classList.toggle('hidden', !c);
  if (!c) return;
  if (touchMode) stickEnd();
  input.mouse.left = false;
  const chest = c.type === 'cofre';
  $('choice-body').innerHTML = `
    <h2 id="choice-title">${chest ? '¡Cofre!' : `¡Nivel ${rift.lv - rift.pending}!`}</h2>
    <div class="up-list">${c.cards.map((u, i) => {
      const d = rift.describe(u), evo = u.lv > MAX_LV;
      return `<${chest ? 'div' : 'button'} class="up-card ${u.kind} ${evo ? 'evo' : ''}" ${chest ? '' : `data-up="${i}"`}>
        <img class="icon-img" src="${upgradeIcon(u)}" alt="">
        <span class="up-main"><b>${d.name}</b> <em class="${u.lv === 1 ? 'new' : ''}">${d.tag}</em><span class="up-text">${d.text}</span>${d.pair && !chest ? `<span class="up-pair">${d.pair}</span>` : ''}</span>
        ${chest || touchMode ? '' : `<kbd>${i + 1}</kbd>`}</${chest ? 'div' : 'button'}>`;
    }).join('')}</div>
    <div class="results-actions">${chest ? '<button class="primary" data-up="0">Seguir</button>'
      : `<button id="up-reroll" ${rift.rerolls ? '' : 'disabled'}>Cambiar cartas (${rift.rerolls})</button>`}</div>
    <div class="horde-build">${buildIcons(rift.build())}</div>`;
  for (const b of document.querySelectorAll('[data-up]')) b.onclick = () => pickUpgrade(+b.dataset.up);
  const rr = $('up-reroll');
  if (rr) rr.onclick = () => { rift.reroll(); };
}
// Un instante sin responder evita elegir sin querer al estar moviéndose.
function pickUpgrade(i) {
  if (!rift || !rift.choice || performance.now() - choiceAt < 350) return;
  rift.choose(i);
  syncChoice();
}
function choiceKey(k) {
  if (k >= '1' && k <= '3') pickUpgrade(k - 1);
  else if (rift.choice.type === 'cofre' && (k === 'enter' || k === ' ')) pickUpgrade(0);
}

// ---------- Malakar: puzzle del sarcófago y mundo de juguete ----------
let shownPuzzle = false;
function syncBufon() {
  const toy = !!(rift && rift.toy), P = rift && !rift.ended && !paused && !panel ? rift.puzzle : null;
  if (document.body.classList.contains('toy') !== toy) { document.body.classList.toggle('toy', toy); input.keys.delete('salto'); }
  if (shownPuzzle !== !!P) {
    shownPuzzle = !!P;
    $('puzzle').classList.toggle('hidden', !P);
    if (P) {
      if (touchMode) stickEnd();
      input.mouse.left = input.mouse.right = false;
      const art = puzzleArt();
      $('puzzle-grid').innerHTML = P.turns.map((t, i) => `<button data-piece="${i}" aria-label="Girar pieza ${i + 1}"><i style="background-image:url(${art});background-position:${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%"></i></button>`).join('');
      for (const b of $('puzzle-grid').children) b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (rift && rift.puzzle) rift.turnPiece(+b.dataset.piece); });
      P.shown = null;
    }
  }
  if (!P) return;
  $('puzzle-fill').style.width = Math.max(0, P.t / P.max) * 100 + '%';
  $('puzzle').classList.toggle('low', P.t < 6);
  $('puzzle').classList.toggle('done', !!P.done);
  const sig = P.turns.join('') + P.sel;
  if (P.shown === sig) return;
  // spin: vueltas acumuladas, para que la pieza siempre gire hacia el mismo lado.
  P.spin = P.spin ? P.spin.map((s, i) => s + ((P.turns[i] - s) % 4 + 4) % 4) : P.turns.slice();
  P.shown = sig;
  [...$('puzzle-grid').children].forEach((b, i) => { b.firstChild.style.transform = `rotate(${P.spin[i] * 90}deg)`; b.classList.toggle('sel', !touchMode && i === P.sel); });
}
for (const b of document.querySelectorAll('[data-toy]')) {
  const k = b.dataset.toy, off = () => input.keys.delete(k);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); input.pressed.add(k); input.keys.add(k); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, off);
}

// El Asalto a los antiguos se abre al desbloquear la profundidad ANCIENT_UNLOCK de la grieta.
const ancientsOpen = () => (profile.maxLevel || 1) >= ANCIENT_UNLOCK;
// TEMPORAL, para pruebas: lo activa movil/arranque.js en el APK. Abre el Atlas a cualquier profundidad y deja
// entrar a los nodos sin tener ni gastar mapas, en estas dificultades y en las de los mapas que se tengan.
const MAPAS_LIBRES = window.UMBRA_MAPAS_LIBRES ? [1, 5, 10, 15, 20] : null;
const atlasOpen = () => !!MAPAS_LIBRES || ancientsOpen();

// El Atlas se abre a la vez que el Asalto. La primera vez trae un mapa T1 de regalo.
const ensureAtlas = () => profile.atlas || (profile.atlas = newAtlas());

// Nivel de los antiguos: 3 por encima de la mayor profundidad que el personaje ha sellado, hasta MAX_LEVEL.
// Desde ahí la dificultad sube solo con el Tormento.
function assaultLevel() {
  const sealed = Object.keys(profile.best || {}).map(Number).filter((n) => n > 0);
  return Math.min(MAX_LEVEL, Math.max(0, ...sealed) + 3);
}

function togglePause() {
  paused = !paused;
  $('pause').classList.toggle('hidden', !paused);
  input.mouse.left = input.mouse.right = false;
}
$('btn-resume').onclick = togglePause;
$('btn-portal').onclick = () => { togglePause(); if (!rift.gate) usePortal(); };

// App de Android: Atrás cierra el panel o pausa, y al salir de la app la partida queda en pausa.
const canPause = () => rift && !rift.ended && !rift.choice;
alPulsarAtras(() => {
  if (panel) closePanel();
  else if (canPause()) togglePause();
  else return !!rift || resultsOpen(); // en los resultados o eligiendo carta no hace nada; en el campamento sale
  return true;
});
if (NATIVO) document.addEventListener('visibilitychange', () => { if (document.hidden && !paused && canPause()) togglePause(); });
$('btn-abandon').onclick = () => {
  paused = false;
  $('pause').classList.add('hidden');
  rift.finish(false);
};

// ---------- HUD ----------
function buildSkillbar(horde = false) {
  $('skillbar').innerHTML = skillsOf().filter((s, i) => !horde || i === 2).map((s) => `
    <div class="skill${s.text ? ' ult' : ''}" data-skill="${s.id}" title="${s.name}">
      <img class="icon icon-img" src="${skillIcon(s.id)}" alt="">
      <div class="cd"></div><div class="cdt"></div><div class="key">${s.key}</div>
    </div>`).join('');
}
function message(text, color = '#fff') {
  const el = document.createElement('div');
  el.className = 'msg'; el.textContent = text; el.style.color = color;
  $('messages').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
// Aviso breve sobre el campamento.
function toast(text) {
  for (const old of document.querySelectorAll('.toast')) old.remove(); // solo el último, para que no se tapen
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}
function lootLine(it) {
  const el = document.createElement('div');
  el.className = 'loot-line';
  el.style.color = RARITY[it.rarity].color;
  el.textContent = `${RARITY[it.rarity].name}: ${it.name}`;
  $('loot-feed').appendChild(el);
  setTimeout(() => el.remove(), 5000);
}
const clock = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// En PC, la tecla para salir se queda a la vista tras ganar.
const exitHint = touchMode ? '' : ' · T: portal';
function updateHud() {
  const r = rift, p = r.player;
  const t = $('hud-timer');
  const bb = $('boss-bar');
  if (r.horde) {
    $('hud-level').textContent = `Horda sin fin · ${r.kills} eliminados · ${r.rough} gemas`;
    t.textContent = `${Math.floor(r.elapsed / 60)}:${String(Math.floor(r.elapsed) % 60).padStart(2, '0')}`;
    t.classList.remove('low');
    $('hud-progress-fill').style.width = Math.min(100, r.exp / HORDE.need(r.lv) * 100) + '%';
    $('hud-progress-text').textContent = `Nivel ${r.lv}`;
    bb.classList.toggle('hidden', !r.guardian);
    if (r.guardian) {
      $('boss-fill').style.width = Math.max(0, r.guardian.hp) / r.guardian.maxHp * 100 + '%';
      $('boss-name').textContent = r.guardian.name;
    }
    const html = buildIcons(r.build());
    if (html !== shownBuild) { shownBuild = html; $('horde-build').innerHTML = html; }
  } else if (r.atlas) {
    // Nodo del Atlas: tiempo hacia arriba y, en la barra, las criaturas eliminadas.
    $('hud-level').textContent = `${r.biome.name} · T${r.tier}`;
    t.textContent = clock(r.elapsed);
    t.classList.remove('low');
    // Con un pilar en curso, la barra es la suya: un tercio por oleada y luego la vida del guardián.
    const o = r.state === 'complete' ? null : r.trial, m = o && o.keeper;
    const k = m ? Math.max(0, m.hp) / m.maxHp : o ? r.pillarProgress(o) : Math.min(1, (r.kills - r.extra) / Math.max(1, r.total));
    const bar = $('hud-progress');
    if (bar.classList.contains('pillar') !== !!o) { bar.classList.toggle('pillar', !!o); bar.style.setProperty('--seg', `${100 / 3}%`); }
    bar.classList.toggle('segmented', !!o && !m);
    $('hud-progress-fill').style.width = k * 100 + '%';
    $('hud-progress-text').textContent = o ? `${m ? 'Guardián del pilar' : `Pilar · Oleada ${Math.min(3, o.wave + 1)} de 3`} · ♥ ${r.revives}` : r.state === 'complete' ? (r.died ? 'Derrota' : `Nodo completado${exitHint}`) : `${r.guardian ? 'Derrota al jefe' : 'Encuentra al jefe'} · ♥ ${r.revives}`;
    bb.classList.toggle('hidden', !r.guardian);
    if (r.guardian) {
      $('boss-fill').style.width = Math.max(0, r.guardian.hp) / r.guardian.maxHp * 100 + '%';
      $('boss-name').textContent = r.guardian.name;
    }
  } else if (r.assaultId) {
    // Asalto: sin reloj; la barra de progreso muestra la vida total del antiguo en 10 barras.
    const g = r.boss;
    $('hud-level').textContent = `Asalto a los antiguos · Nivel ${r.L}${r.torment ? ` · Tormento ${r.torment}` : ''}`;
    t.textContent = clock(r.elapsed);
    t.classList.remove('low');
    const left = r.barsLeft();
    $('hud-progress-fill').style.width = (g ? Math.max(0, g.hp) / g.maxHp * 100 : 0) + '%';
    const mech = g && g.mech ? { pilares: 'Pilares', giro: 'Giro', colores: 'Resplandor', patron: 'Patrón', guia: 'Orbes', simon: 'Conos', frenesi: 'Frenesí', jaulas: 'Jaulas', faros: 'Faros', luz: 'Luz', oscuridad: 'Oscuridad', franjas: 'Franjas', espada: 'Mandoble', suelo: 'Losas', sarcofago: 'Sarcófago', plataformas: 'Mundo de juguete', sierras: 'Sierras', juguetes: 'Juguetes' }[g.mech.kind] : '';
    $('hud-progress-text').textContent = r.state === 'complete' ? (r.died ? 'Derrota' : `Victoria${exitHint}`) : `Barra ${left} de ${r.A.bars}${mech ? ` · ${mech}` : ''}`;
    if (r.guardian && g) {
      bb.classList.remove('hidden');
      const cur = Math.max(0, g.hp - (left - 1) * g.bar);
      $('boss-fill').style.width = (left ? cur / g.bar : 0) * 100 + '%';
      const aff = r.tAffixes.map((k) => TORMENT_AFFIXES[k].name).join(' · ');
      $('boss-name').textContent = `${g.name}${aff ? ` · ${aff}` : ''} · ×${left}`;
    } else bb.classList.add('hidden');
  } else {
  $('hud-level').textContent = `Grieta · Profundidad ${r.L}`;
  t.textContent = r.failed ? 'CERRADA' : clock(r.time);
  t.classList.toggle('low', r.time < 60);
  const pct = Math.min(100, (r.progress / PROGRESS_GOAL) * 100);
  $('hud-progress-fill').style.width = pct + '%';
  $('hud-progress-text').textContent = r.state === 'running' ? `${pct.toFixed(1)}%` : r.state === 'guardian' ? `Derrota a ${r.guardian ? r.guardian.name.split(',')[0] : 'el jefe'}` : 'Sellada';
  if (r.guardian) {
    bb.classList.remove('hidden');
    $('boss-fill').style.width = (Math.max(0, r.guardian.hp) / r.guardian.maxHp) * 100 + '%';
    $('boss-name').textContent = r.guardian.name;
  } else bb.classList.add('hidden');
  }
  const st = r.st;
  const maxCd = {}, look = r.cls === 'druida' ? r.druidSkills() : p.gun ? r.gunSkills() : null;
  r.C.skills.forEach((sk, i) => { maxCd[sk.id] = r.skillCd(i); });
  for (const el of document.querySelectorAll('[data-skill]')) {
    const id = el.dataset.skill;
    const left = p.cd[id] || 0, max = maxCd[id];
    el.querySelector('.cd').style.height = max && left > 0 ? Math.min(100, (left / max) * 100) + '%' : '0%';
    el.querySelector('.cdt').textContent = max && left > 0.05 ? (left < 1 ? left.toFixed(1) : Math.ceil(left)) : '';
    // Druida y Pistolero: icono y nombre según la forma o el arma.
    if (look && look[id] && el.dataset.look !== look[id][0]) {
      el.dataset.look = look[id][0];
      el.querySelector('.icon').src = skillIcon(look[id][0]);
      if (el.classList.contains('tbtn')) el.querySelector('.key').textContent = look[id][1]; else el.title = look[id][1];
    }
    // Necromancer: cuántos esqueletos hay en pie; sin ellos, Estallido de Huesos se ve apagado.
    if (id === 'raise') { if (el.dataset.n !== String(r.minions.length)) el.dataset.n = r.minions.length; }
    // Pistolero: usos que le quedan al combo de la escopeta.
    if (id === 'combo') { if (p.gun.w === 'escopeta') el.dataset.n = p.gun.arms.escopeta.n; else delete el.dataset.n; }
    if (max >= 60) el.classList.toggle('ready', !(left > 0) && !p.dead);
    if (id === 'detonate') el.classList.toggle('idle', !r.minions.length);
  }
  const buffs = [];
  for (const k of Object.keys(PYLONS)) if (p.buffs[k] > 0) buffs.push(`<div class="buff" style="border-color:${PYLONS[k].color}">Altar de ${PYLONS[k].name} ${Math.ceil(p.buffs[k])}s</div>`);
  if (p.fear > 0) buffs.push(`<div class="buff" style="border-color:#7dff8a">Miedo ${Math.ceil(p.fear)}s</div>`);
  if (p.colorBuff) buffs.push(`<div class="buff" style="border-color:${p.colorBuff === 'azul' ? '#4a9aff' : '#ff3a3a'}">Marca ${p.colorBuff === 'azul' ? 'azul' : 'roja'}</div>`);
  if (p.sunT > 0) buffs.push(`<div class="buff" style="border-color:${GEMS.citrino.color}">${GEMS.citrino.name} ${Math.ceil(p.sunT)}s</div>`);
  if (p.windT > 0) buffs.push(`<div class="buff" style="border-color:${SETS.viento.color}">${SETS.viento.name} ${Math.ceil(p.windT)}s</div>`);
  if (p.buffs.fury > 0) buffs.push(`<div class="buff" style="border-color:#ff5050">${r.C.skills[4].name} ${Math.ceil(p.buffs.fury)}s</div>`);
  const ult = r.ultActive();
  if (ult) buffs.push(`<div class="buff" style="border-color:${ult.color}">${ult.name} ${Math.ceil(ult.t)}s</div>`);
  if (r.gate) buffs.push(`<div class="buff" style="border-color:#46d8c8">Abriendo portal ${Math.max(0, PORTAL.cast - r.gate.t).toFixed(1)}s</div>`);
  $('tportal').classList.toggle('on', !!r.gate);
  $('buffs').innerHTML = buffs.join('');
}

// Vida y experiencia en la esfera de la esquina.
function updateOrb(dt) {
  const r = rift, p = r.player, hp = p.dead ? 0 : p.hp;
  orb.update(dt, hp / p.maxHp, r.horde ? r.exp / HORDE.need(r.lv) : maxed(profile) ? 1 : (profile.xp + r.xp) / xpForLevel(profile.level));
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  put(lifeText, `${touchMode ? '♥\uFE0E ' : ''}${fmt(hp)} / ${fmt(p.maxHp)}`);
  // Centinela: el daño que da ahora mismo la Furia de sangre, sobre la esfera.
  const blood = p.dead ? 0 : Math.round(r.bloodFury() * 100);
  put($('orb-fury'), blood >= 1 ? `+${blood}%` : '');
}

// ---------- Campamento ----------
function showHub() {
  if (!camp) camp = new Camp(profile.cls, () => profile);
  camp.cls = profile.cls;
  $('camp-ui').classList.remove('hidden');
  if (touchMode) { $('touch').classList.remove('hidden'); $('touch').classList.add('in-camp'); stickEnd(); }
  updateCampUI();
}

const PANEL_TITLES = {
  equipo: 'Inventario y equipo', stats: 'Personaje', clase: 'Clase', opciones: 'Opciones',
  herrero: 'Herrero', encantador: 'Encantadora', joyero: 'Joyero', grieta: 'Grieta del Velo', asalto: 'Asalto a los antiguos', horda: 'Horda sin fin', atlas: 'Atlas de Umbra', nido: 'Nido y mascotas', baul: 'Baúl',
};
// Partida en curso: los paneles la detienen mientras están abiertos.
const inRun = () => !!rift && !rift.ended;
// El equipo, los talentos y la Ascensión se pueden cambiar durante la partida.
const refreshRun = () => { if (inRun()) rift.setStats(computeStats(profile)); };
// Teclas I y P, y botón de inventario del celular: abren el panel desde el campamento o la partida, y lo cierran si ya estaba.
function togglePanel(mode) {
  if (firstRun || !(rift || camp) || (rift && rift.choice)) return;
  if (panel === mode) closePanel(); else openPanel(mode);
}
function openPanel(mode) {
  panel = mode;
  if (mode === 'equipo' || mode === 'herrero' || mode === 'encantador' || mode === 'joyero') tab = mode;
  if (mode === 'joyero') jewelTab = 'comprar';
  if (mode === 'herrero') smithTab = 'mejorar';
  selected = null;
  importState = {}; born = null;
  sellSel.clear();
  input.keys.clear(); input.mouse.left = input.mouse.right = false; stickEnd();
  $('hub').classList.remove('hidden');
  renderHub();
  $('hub').scrollTop = document.querySelector('#hub .modal').scrollTop = 0;
}
function closePanel() {
  // La primera vez, cerrar el selector deja la clase marcada y guarda la partida.
  if (firstRun && panel === 'clase') { firstRun = false; saveProfile(); renderHub(); }
  // Sin clase elegida todavía, salir de Opciones vuelve al selector.
  if (firstRun && panel === 'opciones') { openPanel('clase'); return; }
  panel = null;
  $('hub').classList.add('hidden');
  claimWaiting();
  if (camp) updateCampUI();
}
$('panel-close').onclick = closePanel;
$('hub').addEventListener('click', (e) => { if (e.target === $('hub')) closePanel(); });
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => openPanel(b.dataset.open);
// Entrar a un lugar del campamento: abre su panel, o cruza el portal.
const enterSpot = (id) => { if (id === 'portal') returnByPortal(); else openPanel(id); };
$('camp-act').addEventListener('click', () => { if (camp && camp.near) enterSpot(camp.near.id); });

let lastHint = '', lastPurse = '';
function updateCampUI() {
  const purse = `${fmt(profile.gold || 0)} oro <span class="rough" title="Gemas en bruto">${fmt(profile.rough || 0)}${roughIcon()}</span>`;
  if (purse !== lastPurse) { $('camp-gold').innerHTML = purse; lastPurse = purse; }
  $('btn-stats').classList.toggle('badge', profile.unspent > 0 || freeTalents() > 0);
  const n = camp && camp.near;
  const nHint = n && ((n.id === 'asalto' && !ancientsOpen()) || (n.id === 'atlas' && !atlasOpen())) ? `Sellado hasta la profundidad ${ANCIENT_UNLOCK}` : n && n.hint;
  const hint = n ? (touchMode ? '' : `<kbd>E</kbd> ${n.name}: ${nHint}`) : (touchMode ? 'Usa el joystick para caminar hasta un personaje o la grieta' : '<kbd>W A S D</kbd> para caminar · acércate a un personaje o a la grieta');
  if (hint !== lastHint) { $('camp-hint').innerHTML = hint; lastHint = hint; }
  const act = $('camp-act');
  act.classList.toggle('hidden', !(touchMode && n));
  if (n) act.textContent = n.id === 'asalto' && !ancientsOpen() ? 'Ver portal' : n.id === 'atlas' ? 'Ver Atlas' : n.id === 'nido' ? 'Ver nido' : n.id === 'baul' ? 'Abrir baúl' : n.id === 'portal' ? 'Volver a la partida' : n.id === 'grieta' || n.id === 'asalto' || n.id === 'horda' ? 'Entrar' : `Hablar: ${n.name}`;
}

// Icono de la gema en bruto, la moneda del Joyero.
const roughIcon = () => (hordeIcon('gema') ? ` <img class="icon-img rough-img" src="${hordeIcon('gema')}" alt="gemas en bruto">` : ' gemas');
const freeTalents = () => talentPoints(profile) - spentPoints(profile);

function renderTalents() {
  const branches = branchesOf(profile);
  const free = freeTalents(), total = talentPoints(profile);
  const b = branches[talentBranch] || branches[0];
  const perBranch = (br) => branchPoints(profile, br);
  const cost = respecCost(profile);
  const fb = branches.find((br) => br.form); // Druida: la rama de su forma animal
  return `
    <div class="tal-head">
      <span>Puntos de talento: <b>${spentPoints(profile)}/${total}</b>${free ? ` <span style="color:#ffd23a">(${free} libres)</span>` : ''}</span>
      <button id="tal-reset" ${inRun() || !spentPoints(profile) || profile.gold < cost ? 'disabled' : ''}>Reiniciar (${fmt(cost)} oro)</button>
    </div>
    <div class="muted" style="margin-bottom:8px">Ganas 1 punto por nivel (desde el 2, máximo ${TALENT_CAP}). Cada nodo pide al menos 1 punto en el anterior.${inRun() ? ' Reiniciar los talentos y cambiar de forma animal solo se puede en el campamento.' : ''}</div>
    ${fb ? `<div class="forms">${Object.entries(FORMS).map(([k, f]) => `<button class="${k === fb.id ? 'on' : ''}" data-form="${k}" ${k !== fb.id && (inRun() || perBranch(fb)) ? 'disabled' : ''} style="--bc:${f.color}"><img class="icon-img" src="${skillIcon(`form_${k}`)}" alt=""><b>${f.name}</b></button>`).join('')}</div>
    <div class="muted" style="margin-bottom:8px">${FORMS[fb.id].text}<br>${perBranch(fb) ? 'Para cambiar de forma, reinicia los talentos.' : 'Elige tu forma animal: solo puedes tener una. Cambiarla es gratis mientras no tengas puntos en su rama.'}</div>` : ''}
    <div class="tabs tal-branches">${branches.map((br, i) => `<button class="tab ${br === b ? 'on' : ''}" data-branch="${i}" style="--bc:${br.color}">${br.name} <span class="muted">${perBranch(br)}</span></button>`).join('')}</div>
    <div class="muted" style="margin:4px 0 8px;color:${b.color}">${b.desc}</div>
    <div class="tal-chain">${b.nodes.map((n, i) => {
      const r = rank(profile, n.id);
      const locked = i > 0 && rank(profile, b.nodes[i - 1].id) === 0;
      const can = canLearn(profile, b, i);
      return `<div class="tal-node ${n.key ? 'key' : ''} ${r ? 'got' : ''} ${locked ? 'locked' : ''}" style="--bc:${b.color}">
        <div class="tal-top"><b>${n.key ? '◆ ' : ''}${n.name}</b><span class="tal-rank">${r}/${n.max}</span></div>
        <div class="tal-desc">${n.desc(Math.max(1, r))}${r && r < n.max ? ` <span class="muted">→ siguiente: ${n.desc(r + 1)}</span>` : ''}</div>
        <button data-learn="${i}" ${can ? '' : 'disabled'}>${r >= n.max ? 'Completo' : locked ? 'Bloqueado' : 'Aprender'}</button>
      </div>`;
    }).join('<div class="tal-link"></div>')}</div>`;
}

function statRow(label, value) {
  return `<div class="stat-row"><span>${label}</span><b>${value}</b></div>`;
}

function renderHub() {
  const st = computeStats(profile);
  // Columna izquierda: personaje
  const pts = profile.unspent;
  const charTabs = `<div class="tabs"><button class="tab ${charTab === 'stats' ? 'on' : ''}" data-ctab="stats">Estadísticas${pts ? ' •' : ''}</button><button class="tab ${charTab === 'talentos' ? 'on' : ''}" data-ctab="talentos">Talentos${freeTalents() > 0 ? ' •' : ''}</button></div>`;
  $('hub-left').innerHTML = charTabs + (charTab === 'talentos' ? renderTalents() : `
    <div class="muted">${CLASSES[profile.cls].name} · Nivel ${profile.level}${maxed(profile) ? ' (máximo)' : ` · XP ${fmt(profile.xp)}/${fmt(xpForLevel(profile.level))}`}</div>
    <div class="char-cols"><div>
    <h3>Daño por segundo (${skillsOf()[0].name})</h3>
    <div class="big-dps">${fmt(st.dps)}</div>
    <h3>Estadísticas</h3>
    ${statRow('Daño del arma', `${st.min}–${st.max}`)}
    ${statRow('Daño adicional', `+${st.dmg.toFixed(0)}%`)}
    ${statRow('Prob. de crítico', `${st.crit.toFixed(1)}%`)}
    ${statRow('Daño crítico', `+${st.critDmg.toFixed(0)}%`)}
    ${statRow('Ataques por segundo', st.attacksPerSec.toFixed(2))}
    ${statRow('Reducción de enfriamiento', `${st.cdr.toFixed(0)}%`)}
    ${statRow('Daño de área', `+${st.area.toFixed(0)}%`)}
    ${statRow('Daño a élites', `+${st.elite.toFixed(0)}%`)}
    ${statRow('Vida', fmt(st.maxHp))}
    ${statRow('Armadura', fmt(st.armor))}
    ${statRow('Prob. de esquivar', `${st.dodge.toFixed(1)}%`)}
    ${statRow('Velocidad de movimiento', `+${st.ms.toFixed(0)}%`)}
    ${statRow('Daño de proyectiles', `+${st.proj.toFixed(0)}%`)}
    ${statRow('Robo de vida cuerpo a cuerpo', `${st.leech.toFixed(1)}%`)}
    ${statRow('Resistencia a efectos', `${st.res.toFixed(0)}%`)}
    ${statRow('Defensa contra proyectiles', `${st.projDef.toFixed(0)}%`)}
    ${statRow(`Enfriamiento de ${skillsOf()[2].name}`, `-${st.dashCd.toFixed(0)}%`)}
    ${profile.cls === 'monje' ? statRow('Daño por carga de Fervor', `+${FERVOR_PER_CHARGE + st.fervor}%`) : ''}
    ${profile.cls === 'necromancer' ? statRow('Daño de los esqueletos', `+${st.legion}%`) : ''}
    ${profile.cls === 'druida' ? statRow('Forma animal', FORMS[specOf(profile)].name) + statRow('Daño en forma animal', `+${st.salvaje}%`) : ''}
    ${st.dr ? statRow('Reducción de daño (talentos)', `${st.dr}%`) : ''}
    </div><div>
    <h3>Puntos de Ascensión ${pts ? `<span style="color:#ffd23a">(${pts} sin asignar)</span>` : ''}</h3>
    ${Object.entries(PARAGON).map(([k, d]) => `
      <div class="paragon-row" title="${d.desc}">
        <span class="n">${d.name} <span class="muted">${d.desc}</span></span>
        <b>${profile.paragon[k]}</b>
        <button data-para="${k}" ${!pts || (d.cap && profile.paragon[k] >= d.cap) ? 'disabled' : ''}>+</button>
      </div>`).join('')}
    ${Object.keys(st.skill).length ? `<h3>Daño por habilidad</h3>${skillsOf().map((sk, i) => (st.skill[i] ? statRow(sk.name, `x${st.skill[i].toFixed(2)}`) : '')).join('')}` : ''}
    ${st.powers.size ? `<h3>Poderes míticos activos</h3>${[...st.powers].map((p) => `<div class="muted" style="color:#e05cff">• ${powerText(p, profile.cls)}</div>`).join('')}` : ''}
    ${Object.keys(st.sets).length ? `<h3>Sets</h3>${Object.keys(st.sets).map((k) => setBox(k, st.sets)).join('')}` : ''}
    </div></div>
  `);
  for (const el of document.querySelectorAll('[data-ctab]')) el.onclick = () => { charTab = el.dataset.ctab; renderHub(); };
  for (const el of document.querySelectorAll('[data-branch]')) el.onclick = () => { talentBranch = +el.dataset.branch; renderHub(); };
  for (const el of document.querySelectorAll('[data-learn]')) {
    el.onclick = () => { if (learn(profile, branchesOf(profile)[talentBranch] || branchesOf(profile)[0], +el.dataset.learn)) { saveProfile(); refreshRun(); renderHub(); updateCampUI(); } };
  }
  for (const el of document.querySelectorAll('[data-form]')) el.onclick = () => { if (chooseSpec(profile, el.dataset.form)) { saveProfile(); renderHub(); } };
  const tr = $('tal-reset');
  if (tr) tr.onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.armed) {
      const cost = respecCost(profile);
      if (profile.gold < cost) return;
      profile.gold -= cost; profile.talents = {}; saveProfile(); renderHub(); updateCampUI(); return;
    }
    b.dataset.armed = '1';
    b.textContent = '¿Seguro? Clic otra vez';
    setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = `Reiniciar (${fmt(respecCost(profile))} oro)`; } }, 3000);
  };
  $('hub-class').innerHTML = firstRun ? `
    <div class="gr-info center" style="margin-bottom:10px">Bienvenido al campamento. Antes de descender a las grietas, elige quién eres. Cada clase tiene su propio equipo y progreso, y puedes cambiar cuando quieras desde el botón Clase.</div>
    <div class="center" style="margin-bottom:12px"><button id="btn-first-import">Ya tengo una partida: importar</button></div>
    <div class="class-pick first">${Object.entries(CLASSES).map(([k, c]) => `
      <button class="class-card on" data-cls="${k}">
        <img class="icon-img" src="${spriteURL(sprName(k))}" alt="">
        <b>${c.name}</b><span>${c.role}</span>
        <span class="muted cdesc">${c.desc}</span>
        <span class="pick">Elegir</span>
      </button>`).join('')}</div>` : `
    <div class="class-pick">${Object.entries(CLASSES).map(([k, c]) => `
      <button class="class-card ${profile.cls === k ? 'on' : ''}" data-cls="${k}">
        <img class="icon-img" src="${spriteURL(sprName(k))}" alt="">
        <b>${c.name}</b><span>${c.role}</span>
        <span class="muted cdesc">${c.desc}</span>
        <span>${(() => { const ch = peekCharacter(k); return ch ? `Nivel ${ch.level} · Prof. ${ch.maxLevel}` : 'Nueva'; })()}</span>
      </button>`).join('')}</div>
    <div style="margin-bottom:10px"></div>
    <h3></h3><button id="btn-reset" class="danger" style="font-size:12px;padding:4px 10px">Borrar progreso de esta clase</button>
  `;
  for (const b of document.querySelectorAll('[data-cls]')) {
    b.onclick = () => {
      profile = loadProfile(b.dataset.cls);
      selectedLevel = profile.maxLevel; selected = null;
      if (camp) camp.cls = profile.cls;
      saveProfile(); if (touchMode) buildTouch();
      if (firstRun) { firstRun = false; closePanel(); toast(`Has elegido ${CLASSES[profile.cls].name}. Camina hasta la grieta del centro para empezar.`); return; }
      renderHub();
    };
  }
  for (const b of document.querySelectorAll('[data-para]')) {
    b.onclick = () => { profile.paragon[b.dataset.para]++; profile.unspent--; saveProfile(); refreshRun(); renderHub(); };
  }
  if ($('btn-first-import')) $('btn-first-import').onclick = () => openPanel('opciones');
  // Confirmación en dos clics (confirm() no está disponible en todos los entornos).
  if ($('btn-reset')) $('btn-reset').onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.armed) { profile = resetProfile(); selectedLevel = 1; selected = null; renderHub(); return; }
    b.dataset.armed = '1';
    b.textContent = `¿Seguro? Clic otra vez para borrar ${CLASSES[profile.cls].name}`;
    setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Borrar progreso de esta clase'; } }, 3000);
  };

  // Centro: selección de profundidad
  const L = selectedLevel;
  const sk = skillsOf();
  const best = profile.best[L];
  $('hub-center').innerHTML = `
    <div class="gr-info center">Las grietas del Velo se abren bajo el campamento. Elige la profundidad, llena la barra de progreso destruyendo a las criaturas, derrota al Heraldo antes de que la grieta se cierre y desciende más hondo.</div>
    <div class="gr-select">
      <button id="gr-down" ${L <= 1 ? 'disabled' : ''}>−</button>
      <div class="lvl">${L}</div>
      <button id="gr-up" ${L >= profile.maxLevel ? 'disabled' : ''}>+</button>
    </div>
    <div class="gr-info center">
      Vida de criaturas: <b>x${scale.hp(L).toFixed(1)}</b> · Daño de criaturas: <b>x${(scale.dmg(L) * RIFT_DMG).toFixed(1)}</b><br>
      Profundidad máxima: <b>${profile.maxLevel}</b>${best ? ` · Mejor tiempo: <b>${clock(best)}</b>` : ''}<br>
      Botín de nivel <b>${lootLevel(profile.level, L)}</b> · Tiempo límite: <b>${clock(RIFT_TIME)}</b>
    </div>
    <div class="center" style="margin-top:18px"><button id="btn-start" class="primary">Abrir la grieta</button></div>
    <div class="keys">
      ${touchMode ? `
      <b>Joystick</b> (mitad izquierda de la pantalla) para moverte. El ataque es automático contra el enemigo más cercano.<br>
      Botones: <b>${sk[1].name}</b>, <b>${sk[2].name}</b> (en la dirección del joystick), <b>${sk[3].name}</b>, <b>${sk[4].name}</b>, <b>${sk[5].name}</b> y <b>${sk[6].name}</b>.<br>` : `
      <kbd>W A S D</kbd> moverse · ${sk.map((x) => `<kbd>${x.key}</kbd> ${x.name}`).join(' · ')} · <kbd>I</kbd> inventario · <kbd>P</kbd> personaje · <kbd>T</kbd> portal al campamento · <kbd>Esc</kbd> pausa<br>`}
      Ultimate, una vez por minuto: <b style="color:#ffd070">${sk[6].name}</b>. ${sk[6].text}<br>
      Los <b style="color:#b070ff">altares</b> dan potenciadores temporales. Las esencias rojas curan. Completar con más del 50% de tiempo sobrante desbloquea +3 niveles; con más del 25%, +2.
    </div>`;
  $('gr-down').onclick = () => { selectedLevel = Math.max(1, L - 1); renderHub(); };
  $('gr-up').onclick = () => { selectedLevel = Math.min(profile.maxLevel, L + 1); renderHub(); };
  $('btn-start').onclick = () => startRift(selectedLevel);
  if (panel === 'asalto') renderAssault();
  if (panel === 'horda') renderHorde();
  if (panel === 'atlas') renderAtlas();
  if (panel === 'nido') renderNest();
  if (panel === 'baul') renderStash(st);
  if (panel === 'opciones') renderOptions();

  // Derecha: equipo e inventario
  const gemming = tab === 'joyero' && jewelTab === 'engarzar';
  const eqCells = Object.entries(SLOTS).map(([slot, label]) => {
    const it = profile.equipped[slot];
    const sel = selected && selected.from === 'eq' && selected.key === slot;
    const dim = gemming && !(it && it.socket) ? 'dim' : '';
    const dst = xferTo && xferTo.from === 'eq' && xferTo.key === slot;
    if (!it) return `<div class="slot ${sel ? 'selected' : ''} ${dim}" data-eq="${slot}">${label}</div>`;
    const c = RARITY[it.rarity].color;
    return `<div class="slot filled ${sel ? 'selected' : ''} ${dst ? 'marked' : ''} ${dim}" data-eq="${slot}" style="border-color:${c}" title="${it.name}"><img class="icon-img" src="${itemIconOf(it)}" alt="">${it.up ? `<span class="upb">+${it.up}</span>` : ''}${dst ? '<span class="check">→</span>' : ''}<span class="lbl">${label}</span></div>`;
  }).join('');
  // Lo recogido en la partida en curso pasa al inventario al terminarla, pero ya se puede ver y equipar.
  const found = tab === 'equipo' && inRun() ? rift.loot : [];
  const invCells = [];
  for (let i = 0; i < INV_MAX; i++) {
    const it = profile.inventory[i];
    if (!it) { invCells.push('<div class="slot"></div>'); continue; }
    const c = RARITY[it.rarity].color;
    const shop = tab === 'herrero' && smithTab === 'tienda';
    const sel = shop ? sellSel.has(it.id) : selected && selected.from === 'inv' && selected.key === it.id;
    const dst = xferTo && xferTo.from === 'inv' && xferTo.key === it.id;
    invCells.push(`<div class="slot filled ${sel ? (shop ? 'marked' : 'selected') : ''} ${dst ? 'marked' : ''} ${gemming && !it.socket ? 'dim' : ''}" data-inv="${it.id}" style="border-color:${c}" title="${it.name}"><img class="icon-img" src="${itemIconOf(it)}" alt="">${it.up ? `<span class="upb">+${it.up}</span>` : ''}${shop && sel ? '<span class="check">✓</span>' : ''}${dst ? '<span class="check">→</span>' : ''}</div>`);
  }
  const shop = tab === 'herrero' && smithTab === 'tienda';
  const sellItems = profile.inventory.filter((i) => sellSel.has(i.id));
  const sellTotal = sellItems.reduce((t, i) => t + salvageValue(i), 0);
  $('hub-right').innerHTML = `
    <div class="tabs">
      ${tab === 'herrero' ? [['mejorar', 'Mejorar'], ['transferir', 'Transferir'], ['tienda', 'Tienda']].map(([k, n]) => `<button class="tab ${smithTab === k ? 'on' : ''}" data-stab="${k}">${n}</button>`).join('') : ''}
      ${tab === 'joyero' ? [['comprar', 'Comprar'], ['engarzar', 'Engarzar']].map(([k, n]) => `<button class="tab ${jewelTab === k ? 'on' : ''}" data-jtab="${k}">${n}</button>`).join('') : ''}
      ${tab === 'joyero' ? `<span class="gold rough">${fmt(profile.rough || 0)}${roughIcon()}</span>` : `<span class="gold">${fmt(profile.gold || 0)} oro</span>`}</div>
    ${tab === 'joyero' && jewelTab === 'comprar' ? jewelShop() : `
    ${tab === 'herrero' && smithTab === 'transferir' ? '<div class="muted tab-help">Pasa las mejoras de un objeto a otro del mismo tipo. El origen queda en +0. Se pierde 1 nivel por cada 2 niveles de objeto que el destino esté por encima, y 1 más por cada 5 mejoras transferidas.</div>' : ''}
    ${tab === 'herrero' && smithTab === 'mejorar' ? '<div class="muted tab-help">El herrero mejora un objeto hasta +10: cada nivel da +10% al daño del arma y a la armadura, y +5% a sus atributos.</div>' : ''}
    ${shop ? '<div class="muted tab-help">Marca los objetos del inventario que quieras vender y el herrero te los compra. El precio depende de la rareza, el nivel y las mejoras.</div>' : ''}
    ${gemming ? `<div class="muted tab-help">Toca un objeto con engarce para ponerle una gema. Engarzar es gratis; sacar una gema cuesta ${EXTRACT_COST} gemas en bruto y no se rompe. Los engarces aparecen en equipo dorado o mejor.</div>` : ''}
    ${tab === 'encantador' ? '<div class="muted tab-help">La encantadora cambia un atributo del objeto por otro al azar que no tenga. Cada cambio gasta un Susurro de la misma calidad que el objeto. Los Susurros caen en las grietas; los únicos y los primigenios, solo de los antiguos. El primigenio abre la línea sellada de los objetos primigenios. El único también cambia el set de un Único por otro al azar, y los dos pueden pasar su pasiva a otra habilidad.</div>' : ''}
    <div class="inv-layout"><div class="inv-main">
    ${shop ? '' : `<h3>Equipado</h3>
    <div class="equip-grid">${eqCells}</div>`}
    <h3>Inventario (${profile.inventory.length}/${INV_MAX})</h3>
    ${shop ? `<div class="shop-bar">
      <button id="sell-pick">Marcar todo menos míticos y únicos</button>
      <button id="sell-clear" ${sellSel.size ? '' : 'disabled'}>Desmarcar</button></div>` : ''}
    <div class="inv-grid">${invCells.join('')}</div>
    ${found.length ? `<h3>Recogido en esta partida (${found.length})</h3>
    <div class="inv-grid">${found.map((it) => itemSlot(it, 'loot')).join('')}</div>` : ''}
    ${shop || gemming ? '' : `<h3>Susurros</h3>${orbStrip()}`}
    ${tab === 'equipo' && inRun() && rift.horde ? '<div class="muted" style="margin-top:8px">En la Horda tu equipo no cuenta: lo que cambies valdrá en los demás modos.</div>' : ''}
    ${gemming || (tab === 'equipo' && ownedGems(profile).length) ? `<h3>Gemas sin engarzar</h3>${gemStrip()}` : ''}
    </div><div class="inv-side">
    ${shop ? `<div class="sell-box">
      <div>${sellItems.length ? `${sellItems.length} objeto${sellItems.length > 1 ? 's' : ''} marcado${sellItems.length > 1 ? 's' : ''}${sellItems.some((i) => isPrized(i.rarity)) ? ' <span style="color:#e05cff">(incluye míticos o únicos)</span>' : ''}` : 'Toca objetos para marcarlos.'}</div>
      <button id="btn-sell" class="smith" ${sellItems.length ? '' : 'disabled'}>Vender · ${fmt(sellTotal)} oro</button></div>`
    : `<div id="item-detail">${renderSelected(st)}</div>`}
    </div></div>`}`;
  for (const el of document.querySelectorAll('[data-jtab]')) el.onclick = () => { jewelTab = el.dataset.jtab; selected = null; renderHub(); };
  for (const el of document.querySelectorAll('[data-buy]')) {
    el.onclick = () => { if (buyGem(profile, +el.dataset.buy, +el.dataset.period)) saveProfile(); renderHub(); };
  }
  for (const el of document.querySelectorAll('[data-gem]')) {
    el.onclick = () => { const g = ownedGems(profile)[+el.dataset.gem], it = selectedItem(); if (g && it && socketGem(profile, it, g)) saveProfile(); renderHub(); };
  }
  const bex = $('btn-extract'); if (bex) bex.onclick = () => { const it = selectedItem(); if (it && extractGem(profile, it)) saveProfile(); renderHub(); };
  for (const el of document.querySelectorAll('[data-stab]')) el.onclick = () => { smithTab = el.dataset.stab; selected = null; xferTo = null; sellSel.clear(); renderHub(); };
  // Transferir: el primer toque elige el origen; luego, un objeto del mismo tipo es el destino.
  const pickXfer = (ref) => {
    const it = ref.from === 'eq' ? profile.equipped[ref.key] : profile.inventory.find((i) => i.id === ref.key);
    if (!it) return;
    const src = selectedItem();
    if (src && src !== it && src.slot === it.slot && (src.up || 0) > 0) xferTo = ref;
    else { selected = ref; xferTo = null; }
    renderHub();
  };
  const sp = $('sell-pick'); if (sp) sp.onclick = () => { for (const i of profile.inventory) if (!isPrized(i.rarity)) sellSel.add(i.id); renderHub(); };
  const sc = $('sell-clear'); if (sc) sc.onclick = () => { sellSel.clear(); renderHub(); };
  const bsl = $('btn-sell'); if (bsl) bsl.onclick = () => {
    const out = profile.inventory.filter((i) => sellSel.has(i.id));
    const gain = out.reduce((t, i) => t + salvageValue(i), 0);
    profile.gold += gain;
    for (const i of out) if (i.gem) addGem(profile, i.gem); // la gema no se vende con el objeto
    profile.inventory = profile.inventory.filter((i) => !sellSel.has(i.id));
    sellSel.clear(); saveProfile(); renderHub();
    if (gain) flashGold(gain);
  };
  for (const el of document.querySelectorAll('[data-tab]')) el.onclick = () => { tab = el.dataset.tab; renderHub(); };
  for (const el of document.querySelectorAll('[data-eq]')) {
    el.onclick = () => {
      if (tab === 'herrero' && smithTab === 'transferir') return pickXfer({ from: 'eq', key: el.dataset.eq });
      selected = profile.equipped[el.dataset.eq] ? { from: 'eq', key: el.dataset.eq } : null; renderHub();
    };
  }
  for (const el of $('hub-right').querySelectorAll('[data-inv]')) {
    el.onclick = () => {
      const id = Number(el.dataset.inv);
      if (tab === 'herrero' && smithTab === 'transferir') return pickXfer({ from: 'inv', key: id });
      if (tab === 'herrero' && smithTab === 'tienda') { if (sellSel.has(id)) sellSel.delete(id); else sellSel.add(id); }
      else selected = { from: 'inv', key: id };
      renderHub();
    };
    el.ondblclick = () => { if (tab === 'equipo') equip(Number(el.dataset.inv)); };
  }
  for (const el of document.querySelectorAll('[data-loot]')) {
    el.onclick = () => { selected = { from: 'loot', key: Number(el.dataset.loot) }; renderHub(); };
    el.ondblclick = () => equip(Number(el.dataset.loot));
  }
  const bx = $('btn-xfer'); if (bx) bx.onclick = () => {
    const src = selectedItem(), dst = xferItem(); if (!src || !dst) return;
    const cost = transferCost(src, dst);
    if (profile.gold < cost || !transferUpgrade(src, dst)) return;
    profile.gold -= cost; selected = xferTo; xferTo = null; saveProfile(); renderHub();
  };
  const be = $('btn-equip'); if (be) be.onclick = () => equip(selected.key);
  const bu = $('btn-upgrade'); if (bu) bu.onclick = () => {
    const it = selectedItem(); const cost = upgradeCost(it);
    if (profile.gold < cost || !upgradeItem(it)) return;
    profile.gold -= cost; saveProfile(); renderHub();
  };
  for (const b of document.querySelectorAll('[data-ench]')) {
    b.onclick = () => {
      const it = selectedItem();
      if (!it || !spendOrb(profile, it.rarity)) return;
      reEnchant(it, Number(b.dataset.ench));
      lastEnch = { id: it.id, i: Number(b.dataset.ench) };
      saveProfile(); renderHub();
    };
  }
  const bcs = $('btn-set'); if (bcs) bcs.onclick = () => {
    const it = selectedItem();
    if (!it || !it.set || !spendOrb(profile, 'unico')) return;
    changeSet(it); lastEnch = null;
    saveProfile(); renderHub();
  };
  const bpa = $('btn-pas'); if (bpa) bpa.onclick = () => {
    const it = selectedItem();
    if (!it || !it.pas || !spendOrb(profile, it.rarity)) return;
    changePassive(it, profile.cls); lastEnch = null;
    saveProfile(); renderHub();
  };
  const bun = $('btn-unseal'); if (bun) bun.onclick = () => {
    const it = selectedItem();
    if (!it || !it.sealed || !spendOrb(profile, 'primigenio')) return;
    lastEnch = { id: it.id, i: unsealPrimal(it) };
    saveProfile(); renderHub();
  };
  $('portal-note').classList.toggle('hidden', !(parked && ['grieta', 'asalto', 'horda', 'atlas'].includes(panel)));
  // Mostrar sólo la sección del panel abierto.
  const show = { stats: 'hub-left', clase: 'hub-class', grieta: 'hub-center', asalto: 'hub-center', horda: 'hub-center', atlas: 'hub-center', nido: 'hub-center', baul: 'hub-center', opciones: 'hub-options' }[panel] || 'hub-right';
  for (const id of ['hub-left', 'hub-class', 'hub-center', 'hub-right', 'hub-options']) $(id).classList.toggle('hidden', id !== show);
  document.querySelector('#hub .modal').dataset.panel = panel || '';
  $('panel-title').textContent = panel === 'clase' && firstRun ? 'Elige tu clase' : PANEL_TITLES[panel] || '';
  updateCampUI();
}
let lastEnch = null;

// ---------- Opciones: exportar e importar el progreso ----------
let importState = {}; // { next: partida leída y a la espera de confirmar, error: mensaje }

function renderOptions() {
  const { next, error } = importState;
  const sum = (ch) => (ch ? `Nivel ${ch.level} · Prof. ${ch.maxLevel} · ${fmt(ch.gold)} oro` : '—');
  $('hub-options').innerHTML = next ? `
    <h3>Importar progreso</h3>
    <div class="gr-info">${firstRun ? 'Se cargará esta partida:' : 'Esto reemplaza el progreso de <b>todas</b> las clases de este dispositivo y no se puede deshacer.'}</div>
    <div class="import-list">${Object.entries(CLASSES).map(([k, c]) => `
      <div class="import-row"><b>${c.name}</b>
        ${firstRun ? '' : `<span class="muted">Ahora: ${sum(peekCharacter(k))}</span>`}
        <span>${firstRun ? '' : 'Importada: '}${sum(next.chars[k])}</span></div>`).join('')}</div>
    ${error ? `<div class="opt-error" role="alert">${error}</div>` : ''}
    <div class="opt-actions">
      <button id="imp-apply" class="${firstRun ? '' : 'danger'}">${firstRun ? 'Cargar partida' : 'Reemplazar mi progreso'}</button>
      <button id="imp-cancel">Cancelar</button></div>` : `
    ${firstRun ? '' : `<h3>Exportar progreso</h3>
    <div class="gr-info">Guarda una copia de todas tus clases (nivel, equipo, inventario, oro, gemas, talentos y récords) para llevarla a otro dispositivo o navegador.</div>
    <div class="opt-actions"><button id="exp-file">Guardar archivo</button><button id="exp-copy">Copiar código</button></div>`}
    <h3>Importar progreso</h3>
    <div class="gr-info">Elige el archivo exportado o pega el código. Antes de cambiar nada verás qué contiene.</div>
    <div class="opt-actions"><button id="imp-file">Elegir archivo</button><input id="imp-input" type="file" hidden></div>
    <textarea id="imp-text" rows="3" placeholder="Pega aquí el código" aria-label="Código de la partida" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
    <div class="opt-actions"><button id="imp-code">Leer código</button></div>
    ${error ? `<div class="opt-error" role="alert">${error}</div>` : ''}`;
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  on('exp-file', exportFile);
  on('exp-copy', exportCopy);
  on('imp-file', () => $('imp-input').click());
  on('imp-code', () => readImport($('imp-text').value));
  on('imp-cancel', () => { importState = {}; renderOptions(); });
  on('imp-apply', confirmImport);
  const inp = $('imp-input');
  if (inp) inp.onchange = async () => {
    const f = inp.files[0];
    if (f) readImport(await f.text().catch(() => ''));
  };
}

function readImport(text) {
  if (panel !== 'opciones') return;
  try { importState = { next: parseImport(text) }; } catch (e) { importState = { error: e.message }; }
  renderOptions();
}

function confirmImport() {
  try { applyImport(importState.next); } catch (e) {
    importState.error = 'El navegador no dejó guardar la partida. Tu progreso no cambió.';
    renderOptions();
    return;
  }
  firstRun = false;
  profile = loadProfile();
  selectedLevel = Math.max(1, profile.maxLevel);
  xferTo = null; lastEnch = null; talentBranch = 0;
  if (camp) camp.cls = profile.cls;
  if (touchMode) buildTouch();
  closePanel();
  toast(`Progreso importado. Juegas con ${CLASSES[profile.cls].name}, nivel ${profile.level}.`);
}

// En el celular se abre el menú de compartir si acepta el archivo; si no, se descarga.
async function exportFile() {
  const d = new Date(), two = (n) => String(n).padStart(2, '0');
  const name = `umbra-progreso-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
  if (NATIVO) {
    try { await compartirArchivo(name, exportData()); } catch (e) {
      if (!/cancel/i.test(e.message)) toast('No se pudo compartir el archivo. Usa «Copiar código».');
    }
    return;
  }
  const file = new File([exportData()], name, { type: 'application/json' });
  if (touchMode && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast(`Descargando ${name}. Si no aparece, usa «Copiar código».`);
}

async function exportCopy() {
  const text = exportData();
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch (e) {
    // Sin permiso para el portapapeles (por ejemplo, dentro de un iframe): copia a la antigua.
    const ta = document.createElement('textarea');
    ta.value = text; ta.readOnly = true; ta.className = 'copy-src';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
    ta.remove();
  }
  toast(ok ? 'Código copiado. Pégalo en Opciones, en el otro dispositivo.' : 'No se pudo copiar. Usa «Guardar archivo».');
}

// Umbral de la Horda: qué es el modo y el récord de la clase.
function renderHorde() {
  const h = profile.horde, dash = skillsOf()[2];
  $('hub-center').innerHTML = `
    <div class="gr-info center">Al otro lado del umbral la horda no termina nunca. Entras <b>desde cero</b>: tu equipo y tus talentos no cuentan, solo las mejoras que elijas en esa partida.</div>
    <div class="horde-record">${h ? `<span>Tu récord</span><b>${clock(h.time)}</b><span class="muted">${h.kills} eliminados · ${h.runs} partida${h.runs > 1 ? 's' : ''}</span>` : `<span>${CLASSES[profile.cls].name}</span><b>Sin récord</b>`}</div>
    <div class="center"><button id="btn-horde" class="primary">Cruzar el umbral</button></div>
    <div class="keys">
      Tus armas atacan solas. ${touchMode ? `Muévete con el <b>joystick</b> y esquiva con <b>${dash.name}</b>.` : `<kbd>W A S D</kbd> moverse · <kbd>${dash.key}</kbd> ${dash.name} · <kbd>Esc</kbd> pausa`}<br>
      Recoge <b style="color:#7dffb0">orbes</b> para subir de nivel y elegir mejoras: hasta 5 armas y 5 pasivos.<br>
      Cada minuto llega un élite con un <b style="color:#ffd040">cofre</b>, y cada cinco, un Heraldo.<br>
      Un arma de nivel 5 <b style="color:#ffd040">evoluciona</b> al abrir un cofre si tienes el pasivo que pide.<br>
      Aquí no hay oro: ganas <b style="color:#90d0ff">gemas en bruto</b>${roughIcon()} para comprar gemas al Joyero, al norte del campamento.<br>
      La experiencia es la de tu profundidad máxima (${profile.maxLevel}) y el botín cae a nivel ${lootLevel(profile.level, profile.maxLevel)}.
    </div>`;
  $('btn-horde').onclick = startHorde;
}

// ---------- Atlas de Umbra ----------
let atlasView = null, atlasState = null, atlasTier = 0, atlasTabs = []; // atlasTabs: tablas elegidas para el próximo nodo
function renderAtlas() {
  atlasView = null;
  if (!atlasOpen()) {
    const D = profile.maxLevel || 1;
    $('hub-center').innerHTML = `
      <div class="gr-info center">Las líneas del mapa están en blanco. El Atlas se dibuja para quien ha descendido hasta la <b>profundidad ${ANCIENT_UNLOCK}</b> de la Grieta del Velo.</div>
      <div class="ancient-lock">
        <div class="gr-info center">Profundidad desbloqueada: <b>${D}</b> / ${ANCIENT_UNLOCK}</div>
        <div class="ancient-lock-bar"><span style="width:${Math.min(100, Math.round((D / ANCIENT_UNLOCK) * 100))}%"></span></div>
        <div class="gr-info center muted">Al abrirse recibirás tu primer mapa.</div>
      </div>`;
    return;
  }
  const fresh = !profile.atlas, at = ensureAtlas();
  if (fresh) saveProfile();
  // Al cambiar de clase, el Atlas es otro.
  if (!atlasState || atlasState.seed !== at.seed) atlasState = { seed: at.seed, sel: [0, 0] };
  const done = Object.values(at.nodes).filter((t) => t > 0);
  $('hub-center').innerHTML = `<div class="atlas">
    <div class="atlas-map">
      <canvas id="atlas-canvas" aria-label="Mapa del Atlas. Arrastra para moverte y toca un nodo para elegirlo."></canvas>
      <div class="atlas-count">${done.length ? `${done.length} nodo${done.length > 1 ? 's' : ''} · Récord T${done.reduce((a, b) => Math.max(a, b), 0)}` : 'Tu primer nodo te espera'}</div>
      <div class="atlas-zoom"><button id="atlas-in" aria-label="Acercar">+</button><button id="atlas-out" aria-label="Alejar">−</button><button id="atlas-next" aria-label="Ir a un nodo disponible">◎</button></div>
      <div class="atlas-legend">${Object.values(BIOMES).map((b) => `<span style="--c:${b.color}">${b.name.split(' ')[0]}</span>`).join('')}<span style="--c:#c89cff">Disponible</span></div>
    </div>
    <div id="atlas-side"></div></div>`;
  atlasView = new AtlasView($('atlas-canvas'), at, atlasSide, atlasState);
  const keep = (fn) => () => { fn(); Object.assign(atlasState, atlasView.state()); };
  $('atlas-in').onclick = keep(() => atlasView.zoomBy(1.25));
  $('atlas-out').onclick = keep(() => atlasView.zoomBy(0.8));
  // Salta de un nodo disponible a otro, del más cercano al centro en adelante.
  $('atlas-next').onclick = keep(() => {
    const list = atlasView.nodes.filter((n) => n.open).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    if (!list.length) return;
    const i = list.findIndex((n) => atlasView.sel && n.x === atlasView.sel[0] && n.y === atlasView.sel[1]), n = list[(i + 1) % list.length];
    atlasView.select(n.x, n.y, true);
  });
  atlasSide(...atlasView.sel);
}
// Ficha del nodo elegido: qué se sabe de él, qué mapa se gasta y qué puede dar el jefe.
function atlasSide(x, y) {
  const at = profile.atlas, done = isDone(at, x, y), open = isOpen(at, x, y), seen = isSeen(at, x, y), B = BIOMES[biomeAt(at.seed, x, y)];
  if (atlasView) Object.assign(atlasState, atlasView.state(), { sel: [x, y] });
  const own = ownedMaps(at), maps = MAPAS_LIBRES ? [...new Set([...own, ...MAPAS_LIBRES])].sort((a, b) => b - a) : own;
  if (!maps.includes(atlasTier)) atlasTier = MAPAS_LIBRES ? 1 : maps[0] || 0;
  atlasTabs = ownedTablets(at, atlasTabs);
  const mods = tabletMods(atlasTabs), revives = revivesWith(atlasTabs.length);
  const T = atlasTier, known = done || seen, pct = (v) => `${Math.round(v * 100)}%`;
  const head = known
    ? `<h3 style="color:${B.color}">${B.name}</h3><div class="atlas-boss"><img src="${spriteURL(B.jefe.spr)}" alt=""><div><b>${B.jefe.name}</b><span>${B.jefe.title}</span></div></div>
       <div class="muted">${done ? `Completado con un mapa T${at.nodes[nodeKey(x, y)]}` : 'Ya entraste aquí, pero el jefe sigue en pie'}</div>`
    : '<h3>Nodo sin explorar</h3><div class="muted">El bioma y el jefe se descubren al entrar.</div>';
  $('atlas-side').innerHTML = `${head}
    ${done ? '' : !open ? '<div class="atlas-note">Completa un nodo unido a este para poder abrirlo.</div>' : `
      ${T ? `<div class="atlas-box">Jefe final<br><b style="color:${RARITY.unico.color}">Único ${pct(nodeUnique(T, mods.unique))}</b> · <b style="color:${RARITY.primigenio.color}">Primigenio ${pct(nodePrimal(T))}</b></div>
      <div class="muted">Sin límite de tiempo · ♥ ${revives ? `${revives} resurrecci${revives > 1 ? 'ones' : 'ón'}` : 'sin resurrecciones'}</div>
      ${tabletSlots()}
      <button id="atlas-go" class="primary">Abrir con mapa T${T}</button>` : `<div class="atlas-note">No te quedan mapas. Al sellar una grieta de profundidad ${ANCIENT_UNLOCK} o más tienes un ${pct(ATLAS.riftMap)} de encontrar uno T1.</div>`}`}
    <h3>Tus mapas</h3>
    ${maps.length ? `<div class="atlas-maps">${maps.map((t) => `<div class="atlas-row"><button class="atlas-tier ${t === T ? 'on' : ''}" data-tier="${t}"><img class="icon-img" src="${propURL('mapa')}" alt=""><b>T${t}</b><span>nivel ${mapLevel(t)}</span><i>${MAPAS_LIBRES ? '∞' : `×${mapCount(at, t)}`}</i></button>
      <button data-merge="${t}" ${mapCount(at, t) < ATLAS.merge ? 'disabled' : ''} title="${ATLAS.merge} mapas T${t} se unen en uno T${t + 1}">Unir ${ATLAS.merge}</button></div>`).join('')}</div>
      <div class="muted">${MAPAS_LIBRES ? 'Modo de prueba: entrar no gasta mapas.' : `${ATLAS.merge} mapas iguales se unen en uno de la dificultad siguiente.`}</div>` : '<div class="muted">Ninguno por ahora.</div>'}
    ${tabletList(at, open && T)}`;
  for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { if (atlasTabs.length < ATLAS.maxTablets) atlasTabs.push(b.dataset.tab); atlasSide(x, y); };
  for (const b of document.querySelectorAll('[data-slot]')) b.onclick = () => { atlasTabs.splice(+b.dataset.slot, 1); atlasSide(x, y); };
  for (const b of document.querySelectorAll('[data-tier]')) b.onclick = () => { atlasTier = +b.dataset.tier; atlasSide(x, y); };
  for (const b of document.querySelectorAll('[data-merge]')) b.onclick = () => { if (mergeMaps(at, +b.dataset.merge)) { saveProfile(); atlasSide(x, y); } };
  const go = $('atlas-go');
  if (go) go.onclick = () => openNode(x, y, T);
}
// Huecos de las tablas puestas: tocar una la quita.
function tabletSlots() {
  return `<div class="atlas-slots">${Array.from({ length: ATLAS.maxTablets }, (_, i) => {
    const t = TABLETS[atlasTabs[i]];
    return t ? `<button data-slot="${i}" style="--c:${t.color}" title="${t.name}: ${t.risk}, ${t.reward}. Toca para quitarla." aria-label="Quitar ${t.name}"><img class="icon-img" src="${propURL(`tabla_${atlasTabs[i]}`)}" alt=""></button>` : '<span aria-hidden="true">+</span>';
  }).join('')}<div class="muted">${atlasTabs.length ? 'Se gastan al entrar. Toca una para quitarla.' : 'Añade hasta 3 tablas. Cada una quita una resurrección.'}</div></div>`;
}
function tabletList(at, usable) {
  const ids = Object.keys(TABLETS).filter((id) => tabletCount(at, id));
  if (!ids.length) return '<h3>Tus tablas</h3><div class="muted">Las sueltan los guardianes de los pilares, dentro de los nodos.</div>';
  return `<h3>Tus tablas</h3><div class="atlas-maps">${ids.map((id) => {
    const t = TABLETS[id], left = tabletCount(at, id) - atlasTabs.filter((o) => o === id).length;
    return `<button class="atlas-tablet" data-tab="${id}" ${!usable || !left || atlasTabs.length >= ATLAS.maxTablets ? 'disabled' : ''}><img class="icon-img" src="${propURL(`tabla_${id}`)}" alt=""><span><b style="color:${t.color}">${t.name}</b><small>${t.risk}<br>${t.reward}</small></span><i>×${left}</i></button>`;
  }).join('')}</div>`;
}
// Entrar gasta el mapa y las tablas, y descubre el bioma, se complete o no.
function openNode(x, y, tier) {
  const at = ensureAtlas(), node = nodeKey(x, y);
  if (!atlasOpen() || !isOpen(at, x, y) || !(MAPAS_LIBRES || spendMap(at, tier))) return;
  const tablets = ownedTablets(at, atlasTabs);
  spendTablets(at, tablets);
  atlasTabs = [];
  if (!isSeen(at, x, y)) at.nodes[node] = 0;
  saveProfile();
  startRift(mapLevel(tier), null, 0, false, { tier, biomeId: biomeAt(at.seed, x, y), node, tablets });
}

// ---------- Nido y mascotas ----------
let born = null; // clave de la mascota que acaba de salir del huevo o de una fusión
function renderNest() {
  const ps = profile.pets || newPets(), T = Math.max(0, profile.torment | 0);
  const rarTag = (rar) => `<b style="color:${RARITY[rar].color}">${PET_RAR_NAME[rar]}</b>`;
  const bonusText = (sp, rar) => `+${petBonus(sp, rar)}% ${BONUS[PETS[sp].bonus].name}`;
  const eggs = ps.eggs.map((e, i) => ({ e, i })).sort((a, b) => a.e.left - b.e.left);
  const own = Object.keys(ps.own).map((k) => ({ k, ...parsePet(k), n: ps.own[k] }))
    .sort((a, b) => (b.k === ps.active) - (a.k === ps.active) || PET_RAR.indexOf(b.rar) - PET_RAR.indexOf(a.rar) || a.sp.localeCompare(b.sp));
  const missing = Object.keys(PETS).filter((sp) => !own.some((o) => o.sp === sp));
  const card = ({ k, sp, rar, n }) => {
    const on = ps.active === k, last = rar === 'primigenio';
    return `<div class="pet-card ${on ? 'on' : ''}" style="--c:${RARITY[rar].color}">
      <div class="pet-pic"><img src="${petURL(sp)}" alt="">${n > 1 ? `<i>×${n}</i>` : ''}</div>
      <div><b>${PETS[sp].name}</b><div>${rarTag(rar)} · ${bonusText(sp, rar)}</div><div class="muted">${PETS[sp].skill}.</div>
        <div class="pet-actions"><button data-pet="${k}" ${on ? '' : 'class="primary"'}>${on ? 'Dejar en el nido' : 'Llevar conmigo'}</button>
        ${n >= FUSE && !last ? `<button data-fuse="${k}">Fusionar ${FUSE}</button>` : ''}</div></div></div>`;
  };
  const b = born && parsePet(born);
  $('hub-center').innerHTML = `
    ${b ? `<div class="pet-born" style="--c:${RARITY[b.rar].color}"><img src="${petURL(b.sp)}" alt=""><div><b>¡${PETS[b.sp].name}!</b><div>${rarTag(b.rar)} · ${bonusText(b.sp, b.rar)}</div></div></div>` : ''}
    <h3>Huevos${ps.eggs.length ? ` (${ps.eggs.length})` : ''}</h3>
    ${eggs.length ? `<div class="egg-list">${eggs.map(({ e, i }) => `<div class="egg-card ${e.left ? '' : 'ready'}"><img src="${propURL(`huevo_${e.sp}`)}" alt=""><b style="color:${PETS[e.sp].color}">${PETS[e.sp].name}</b>
      ${e.left ? `<span class="muted">Falta${e.left > 1 ? 'n' : ''} ${e.left} partida${e.left > 1 ? 's' : ''}</span>` : `<button class="primary" data-hatch="${i}">Abrir</button>`}</div>`).join('')}</div>
      <div class="muted">Termina partidas de cualquier modo para que se abran. La rareza se descubre al abrirlos.</div>`
    : `<div class="gr-info">El nido está vacío. Los antiguos sueltan huevos en el Asalto, desde la profundidad ${ANCIENT_UNLOCK}.</div>`}
    ${ps.bag.length ? `<div class="pet-bag"><span>Alforja del Escarabajo: <b>${ps.bag.length}/${PET_NUM.bag}</b> objetos</span><button id="pet-bag" ${profile.inventory.length >= INV_MAX ? 'disabled' : ''}>${profile.inventory.length >= INV_MAX ? 'Inventario lleno' : 'Pasar al inventario'}</button></div>` : ''}
    <h3>Mascotas</h3>
    ${own.length ? `<div class="pet-list">${own.map(card).join('')}</div><div class="muted">Te acompaña una a la vez. ${FUSE} de la misma especie y rareza se fusionan en una de la rareza siguiente. En la Horda no dan bono ni habilidad.</div>` : ''}
    ${missing.length ? `<h3>Por descubrir</h3><div class="pet-list">${missing.map((sp) => `<div class="pet-card soon"><div class="pet-pic"><img src="${petURL(sp)}" alt=""></div><div><b>${PETS[sp].name}</b><div>La suelta ${ANCIENTS[PETS[sp].from].name}</div><div class="muted">${PETS[sp].skill}.</div></div></div>`).join('')}</div>` : ''}
    <div class="muted pet-odds">Rareza de los huevos con Tormento ${T}: ${petOdds(T).map((v, i) => `<span style="color:${RARITY[PET_RAR[i]].color}">${PET_RAR_NAME[PET_RAR[i]]} ${Number(v.toFixed(1))}%</span>`).join(' · ')}</div>`;
  const act = (sel, fn) => { for (const el of document.querySelectorAll(sel)) el.onclick = () => { fn(el.dataset); saveProfile(); renderNest(); }; };
  act('[data-hatch]', (d) => { born = hatch(ps, +d.hatch); });
  act('[data-pet]', (d) => { born = null; ps.active = ps.active === d.pet ? null : d.pet; });
  act('[data-fuse]', (d) => { born = fuse(ps, d.fuse); });
  act('#pet-bag', () => { while (ps.bag.length && profile.inventory.length < INV_MAX) profile.inventory.push(ps.bag.shift()); });
  if (b) $('hub').scrollTop = document.querySelector('#hub .modal').scrollTop = 0;
}

// Baúl del campamento: pestañas con ranuras a un lado, inventario debajo. Doble clic o botón para mover un objeto.
function renderStash(st) {
  const stash = ensureStash(profile);
  stashTab = Math.min(stashTab, stash.tabs.length - 1);
  const t = stash.tabs[stashTab], inv = profile.inventory, gold = profile.gold || 0;
  const cells = (list, max, from) => list.map((it) => itemSlot(it, from)).join('') + '<div class="slot"></div>'.repeat(Math.max(0, max - list.length));
  const sel = selectedItem(), stored = sel && selected.from === 'baul';
  const full = stored ? inv.length >= INV_MAX : t.items.length >= t.slots;
  const more = t.slots < STASH.maxSlots, cost = slotCost(stash), tCost = tabCost(stash);
  $('hub-center').innerHTML = `
    <div class="tabs">
      ${stash.tabs.map((x, i) => `<button class="tab ${i === stashTab ? 'on' : ''}" data-stash="${i}">${i + 1} <span class="muted">${x.items.length}/${x.slots}</span></button>`).join('')}
      ${stash.tabs.length < STASH.maxTabs ? `<button id="stash-tab" class="smith" ${gold < tCost ? 'disabled' : ''}>+ Pestaña · ${fmt(tCost)} oro</button>` : ''}
      <span class="gold">${fmt(gold)} oro</span></div>
    <div class="inv-layout"><div class="inv-main">
    <div class="stash-head"><h3>Baúl (${t.items.length}/${t.slots})</h3>
      ${more ? `<button id="stash-slots" class="smith" ${gold < cost ? 'disabled' : ''}>+${STASH.step} ranuras · ${fmt(cost)} oro</button>` : '<span class="muted">Pestaña al máximo</span>'}</div>
    <div class="inv-grid">${cells(t.items, t.slots, 'baul')}</div>
    <div class="stash-head"><h3>Inventario (${inv.length}/${INV_MAX})</h3>
      <button id="stash-all" ${inv.length && t.items.length < t.slots ? '' : 'disabled'}>Guardar todo</button></div>
    <div class="inv-grid">${cells(inv, INV_MAX, 'inv')}</div>
    </div><div class="inv-side">${sel ? compareCard(sel, st, `<div class="actions"><button id="stash-move" ${full ? 'disabled' : ''}>${full ? (stored ? 'Inventario lleno' : 'Pestaña llena') : stored ? 'Pasar al inventario' : 'Guardar en el baúl'}</button></div>`)
    : `<div class="muted" style="margin-top:10px">Toca un objeto para ver detalles. ${touchMode ? 'Tócalo dos veces' : 'Haz doble clic'} para pasarlo de un lado a otro.</div>`}</div></div>`;
  const move = (from, id) => {
    const ok = from === 'baul' ? moveItem(t.items, inv, INV_MAX, id) : moveItem(inv, t.items, t.slots, id);
    if (!ok) return;
    selected = null; saveProfile(); renderHub();
  };
  for (const from of ['baul', 'inv']) for (const el of $('hub-center').querySelectorAll(`[data-${from}]`)) {
    const id = Number(el.dataset[from]);
    el.onclick = () => { selected = { from, key: id }; renderHub(); };
    el.ondblclick = () => move(from, id);
  }
  for (const el of document.querySelectorAll('[data-stash]')) el.onclick = () => { stashTab = +el.dataset.stash; selected = null; renderHub(); };
  if ($('stash-move')) $('stash-move').onclick = () => move(selected.from, selected.key);
  $('stash-all').onclick = () => { while (inv.length && moveItem(inv, t.items, t.slots, inv[0].id)); selected = null; saveProfile(); renderHub(); };
  if ($('stash-slots')) $('stash-slots').onclick = () => { if (buySlots(profile, stashTab)) saveProfile(); renderHub(); };
  if ($('stash-tab')) $('stash-tab').onclick = () => { if (buyTab(profile)) { stashTab = stash.tabs.length - 1; selected = null; saveProfile(); } renderHub(); };
}

// Portal del Asalto a los antiguos: elegir antiguo. Cada uno suelta una ranura; los que faltan, "Próximamente".
function renderAssault() {
  if (!ancientsOpen()) { renderAssaultLocked(); return; }
  const L = assaultLevel();
  const kills = profile.ancients || {};
  const best = profile.tormentBest || {};
  const maxT = tormentUnlocked(best);
  const T = Math.max(0, Math.min(maxT, profile.torment | 0));
  const M = tormentMods(T);
  const dry = profile.pets ? profile.pets.dry : 0, eggPct = dry >= EGG.pity ? 'garantizado' : `${Math.round(eggChance(T) * 100)}%`;
  const cards = ANCIENT_SLOTS.map((slot) => {
    const id = Object.keys(ANCIENTS).find((k) => ANCIENTS[k].slot === slot);
    if (!id) {
      return `<div class="ancient-card soon">
        <div class="anc-pic"><img class="icon-img" src="${itemIcon(slot, 'primigenio', profile.cls)}" alt=""></div>
        <div><b>???</b><div class="muted">Suelta: ${SLOTS[slot]} · Próximamente</div></div></div>`;
    }
    const A = ANCIENTS[id];
    return `<div class="ancient-card">
      <div class="anc-pic"><img src="${spriteURL(A.spr)}" alt=""></div>
      <div>
        <b>${A.name}, ${A.title}</b>
        <div class="anc-drop"><img class="icon-img small" src="${itemIcon(slot, 'primigenio', profile.cls)}" alt=""> Suelta: <b style="color:${RARITY.primigenio.color}">${SLOTS[slot]}</b> de todas las rarezas, con probabilidad de primigenio</div>
        <div class="anc-egg"><img class="icon-img small" src="${propURL(`huevo_${eggSpecies(id)[0]}`)}" alt=""> Huevo ${eggPct}: ${eggSpecies(id).length > 2 ? '<b>cualquier mascota</b>' : eggSpecies(id).map((k) => `<b style="color:${PETS[k].color}">${PETS[k].name}</b>`).join(' o ')}</div>
        <div class="muted">${A.desc}</div>
        <div class="muted">${A.bars} barras de vida${kills[id] ? ` · Derrotado ${kills[id]} ${kills[id] > 1 ? 'veces' : 'vez'}` : ''}${best[id] > 0 ? ` · Récord: <span class="torment-tag">Tormento ${best[id]}</span>` : ''}</div>
        <button class="primary" data-ancient="${id}">Desafiar${T ? ` · Tormento ${T}` : ''}</button>
      </div></div>`;
  }).join('');
  $('hub-center').innerHTML = `
    <div class="gr-info center">Tras el portal esperan los antiguos, más grandes y más crueles que los Heraldos. Ellos guardan los objetos <b style="color:${RARITY.primigenio.color}">primigenios</b> y los <b style="color:${RARITY.unico.color}">únicos</b>, que también se encuentran en el Atlas. Cuanto mayor es la dificultad, más fuerte es su pasiva.</div>
    <div class="gr-info center" style="margin:6px 0 10px">Nivel de los antiguos: <b>${L}</b> <span class="muted">(tu mayor profundidad sellada +3, máximo ${MAX_LEVEL})</span> · Sin límite de tiempo</div>
    <div class="gr-info center">Botín de nivel <b>${lootLevel(profile.level, L + M.levels)}</b></div>
    ${tormentPanel(T, M, maxT)}
    <div class="ancient-list">${cards}</div>`;
  for (const b of document.querySelectorAll('[data-ancient]')) b.onclick = () => startRift(L, b.dataset.ancient, T);
  for (const b of document.querySelectorAll('[data-torment]')) {
    b.onclick = () => {
      profile.torment = Math.max(0, Math.min(maxT, T + Number(b.dataset.torment)));
      saveProfile();
      renderAssault();
    };
  }
}

// Portal sellado: los antiguos se ven, pero no se pueden desafiar hasta la profundidad ANCIENT_UNLOCK.
function renderAssaultLocked() {
  const D = profile.maxLevel || 1;
  const pct = Math.min(100, Math.round((D / ANCIENT_UNLOCK) * 100));
  const cards = ANCIENT_SLOTS.map((slot) => {
    const id = Object.keys(ANCIENTS).find((k) => ANCIENTS[k].slot === slot);
    if (!id) return '';
    const A = ANCIENTS[id];
    return `<div class="ancient-card locked">
      <div class="anc-pic"><img src="${spriteURL(A.spr)}" alt=""></div>
      <div>
        <b>${A.name}, ${A.title}</b>
        <div class="anc-drop"><img class="icon-img small" src="${itemIcon(slot, 'primigenio', profile.cls)}" alt=""> Suelta: <b style="color:${RARITY.primigenio.color}">${SLOTS[slot]}</b></div>
        <button class="primary" disabled>Sellado · profundidad ${ANCIENT_UNLOCK}</button>
      </div></div>`;
  }).join('');
  $('hub-center').innerHTML = `
    <div class="gr-info center">El portal está sellado. Los antiguos solo aceptan a quien ha descendido hasta la <b>profundidad ${ANCIENT_UNLOCK}</b> de la Grieta del Velo.</div>
    <div class="ancient-lock">
      <div class="gr-info center">Profundidad desbloqueada: <b>${D}</b> / ${ANCIENT_UNLOCK}</div>
      <div class="ancient-lock-bar"><span style="width:${pct}%"></span></div>
      <div class="gr-info center muted">Sella grietas para desbloquear más profundidad. Al llegar a la ${ANCIENT_UNLOCK} el portal se abrirá.</div>
    </div>
    <div class="ancient-list">${cards}</div>`;
}

// Selector de Tormento del portal: qué cambia en el combate y en el botín.
// maxT: Tormento más alto desbloqueado.
function tormentPanel(T, M, maxT) {
  const pct = (x) => `+${Math.round((x - 1) * 100)}%`;
  const extras = [];
  extras.push(`primigenio ${Math.round(PRIMAL_ITEM_CHANCE(T) * 100)}%${PRIMAL_SECOND_CHANCE(T) ? ` (segundo ${Math.round(PRIMAL_SECOND_CHANCE(T) * 1000) / 10}%)` : ''}`);
  if (T >= 6) extras.push('Susurro primigenio garantizado');
  const aff = Object.values(TORMENT_AFFIXES).map((a) => `<span style="color:${a.color}" title="${a.desc}">${a.name}</span>`).join(' · ');
  return `<div class="torment-panel">
    <div class="torment-pick">
      <button data-torment="-1" ${T <= 0 ? 'disabled' : ''} aria-label="Bajar Tormento">−</button>
      <b class="${T ? 'torment-tag' : ''}">${T ? `Tormento ${T}` : 'Sin Tormento'}</b>
      <button data-torment="1" ${T >= maxT ? 'disabled' : ''} aria-label="Subir Tormento">+</button>
    </div>
    <div class="gr-info center muted">${maxT ? `Desbloqueado hasta Tormento ${maxT} · vence a un antiguo en Tormento ${maxT} para abrir el Tormento ${maxT + 1}` : 'Vence a un antiguo para desbloquear el Tormento 1'}</div>
    <div class="gr-info center">Objeto <b style="color:${RARITY.unico.color}">Único</b> de cualquier ranura: <b>${Math.round(UNIQUE_CHANCE(T) * 100)}%</b></div>
    ${T ? `<div class="gr-info center">Antiguo: <b>x${M.hp.toFixed(1)}</b> vida · <b>x${M.dmg.toFixed(1)}</b> daño · <b>${M.affixes}</b> afijo${M.affixes > 1 ? 's' : ''} al azar</div>
    <div class="gr-info center">Dificultad <b>${assaultLevel() + M.levels}</b> · Botín: más primigenios y Susurros · <b>${pct(M.reward)}</b> oro${extras.length ? ` · <b style="color:${RARITY.primigenio.color}">${extras.join(', ')}</b>` : ''}</div>
    <div class="gr-info center muted">Afijos posibles: ${aff}</div>`
    : '<div class="gr-info center muted">Sube el Tormento cuando tu equipo supere a los antiguos: más vida, más daño y afijos al azar, a cambio de mejor botín.</div>'}
  </div>`;
}

// Susurros recogidos en una partida, agrupados por calidad.
function orbsRow(list) {
  if (!list || !list.length) return '';
  const n = {};
  for (const q of list) n[q] = (n[q] || 0) + 1;
  return `<div class="results-row"><span>Susurros</span><b class="orb-list">${Object.keys(ORBS).filter((q) => n[q]).map((q) => `<span title="${ORBS[q].name}"><img class="icon-img small" src="${orbIcon(q)}" alt="">×${n[q]}</span>`).join(' ')}</b></div>`;
}
// Gemas engarzables recogidas en una partida.
function gemsRow(list) {
  return list && list.length ? `<div class="results-row"><span>Gemas</span><b class="orb-list">${list.map((g) => `<span style="color:${GEMS[g.id].color}">${gemImg(g, 'small')}${gemName(g)}</span>`).join(' ')}</b></div>` : '';
}
// ---------- Joyero ----------
const gemImg = (g, cls = '') => `<img class="icon-img ${cls}" src="${gemIcon(g)}" alt="">`;
// Existencias de esta media hora: 5 gemas distintas que cambian solas.
function jewelShop() {
  const now = Date.now(), have = profile.rough || 0;
  return `<div class="muted tab-help">Cada gema da un efecto nuevo a una habilidad cuando la engarzas en tu equipo. Se pagan con gemas en bruto, que se ganan en la Horda sin fin. El grado multiplica el daño: aquí es el de tu profundidad máxima, hasta ${SHOP_GRADE}. Los mayores solo caen de Heraldos, jefes del Atlas y antiguos.</div>
    <div class="gem-timer">Nuevas gemas en <b id="gem-left">${clock(shopLeft(now) / 1000)}</b></div>
    <div class="gem-list">${shopStock(profile, now).map((g, i) => `
      <div class="gem-card ${g.sold ? 'sold' : ''}" style="--gc:${GEMS[g.id].color}">${gemImg(g)}
        <div><b>${gemName(g)}</b><span>${gemText(g, skillsOf())}</span><span class="boost">${gemBoostText(g, skillsOf())}</span></div>
        <button class="smith" data-buy="${i}" data-period="${shopPeriod(now)}" ${g.sold || have < g.price ? 'disabled' : ''}>${g.sold ? 'Vendida' : `${g.price}${roughIcon()}`}</button></div>`).join('')}</div>
    ${ownedGems(profile).length ? `<h3>Gemas sin engarzar</h3>${gemStrip()}` : ''}`;
}
function gemStrip() {
  const list = ownedGems(profile);
  return list.length ? `<div class="orb-strip">${list.map((g) => `<div class="orb-stack" title="${gemName(g)}. ${gemText(g, skillsOf())} ${gemBoostText(g, skillsOf())}" style="border-color:${GEMS[g.id].color}">${gemImg(g)}<span class="cnt">${g.n}</span></div>`).join('')}</div>`
    : '<div class="muted">No tienes gemas sin engarzar.</div>';
}
// Lo que el Joyero puede hacer con el objeto elegido.
function gemBox(it) {
  if (!it.socket) return '<div class="muted" style="margin-top:8px">Este objeto no tiene engarce.</div>';
  if (it.gem) return `<div class="upgrade-box"><button id="btn-extract" class="smith" ${(profile.rough || 0) < EXTRACT_COST ? 'disabled' : ''}>Sacar la gema · ${EXTRACT_COST}${roughIcon()}</button></div>`;
  const list = ownedGems(profile);
  if (!list.length) return '<div class="muted" style="margin-top:8px">No tienes gemas. Compra una en la otra pestaña.</div>';
  const worn = Object.values(profile.equipped).filter((x) => x && x.gem).map((x) => x.gem.id);
  return `<div class="gem-list">${list.map((g, i) => `<div class="gem-card" style="--gc:${GEMS[g.id].color}">${gemImg(g)}
    <div><b>${gemName(g)}${g.n > 1 ? ` ×${g.n}` : ''}</b><span>${gemText(g, skillsOf())}</span><span class="boost">${gemBoostText(g, skillsOf())}</span>${worn.includes(g.id) ? '<span class="warn">Ya llevas una igual: solo cuentan la mejor calidad y el mejor grado.</span>' : ''}</div>
    <button class="smith" data-gem="${i}">Engarzar</button></div>`).join('')}</div>`;
}
// Cuenta atrás de la tienda; al llegar a cero se muestran las gemas nuevas.
let shownPeriod = shopPeriod();
setInterval(() => {
  const p = shopPeriod(), el = $('gem-left');
  if (panel === 'joyero' && jewelTab === 'comprar') { if (p !== shownPeriod) renderHub(); else if (el) el.textContent = clock(shopLeft() / 1000); }
  shownPeriod = p;
}, 1000);

// Montones de Susurros del personaje (no ocupan casillas del inventario).
function orbStrip() {
  return `<div class="orb-strip">${Object.entries(ORBS).map(([q, o]) => `<div class="orb-stack ${orbCount(profile, q) ? '' : 'empty'}" title="${o.name}" style="border-color:${o.color}"><img class="icon-img" src="${orbIcon(q)}" alt=""><span class="cnt">${orbCount(profile, q)}</span></div>`).join('')}</div>`;
}

function flashGold(n) {
  const el = document.createElement('div');
  el.className = 'gold-pop'; el.textContent = `+${fmt(n)} oro`;
  $('hub').appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function xferItem() {
  if (!xferTo) return null;
  return xferTo.from === 'eq' ? profile.equipped[xferTo.key] : profile.inventory.find((i) => i.id === xferTo.key);
}

function selectedItem() {
  if (!selected) return null;
  if (selected.from === 'eq') return profile.equipped[selected.key];
  const list = selected.from === 'loot' ? (inRun() ? rift.loot : []) : selected.from === 'baul' ? ensureStash(profile).tabs[stashTab].items : profile.inventory;
  return list.find((i) => i.id === selected.key);
}
// Casilla de un objeto que se puede tocar; from: 'inv', 'loot' o 'baul'.
function itemSlot(it, from) {
  const on = selected && selected.from === from && selected.key === it.id;
  return `<div class="slot filled ${on ? 'selected' : ''}" data-${from}="${it.id}" style="border-color:${RARITY[it.rarity].color}" title="${it.name}"><img class="icon-img" src="${itemIconOf(it)}" alt="">${it.up ? `<span class="upb">+${it.up}</span>` : ''}</div>`;
}

// Un set con sus tres escalones: encendidos los que ya se tienen con `counts`.
function setBox(id, counts) {
  const S = SETS[id], n = counts[id] || 0;
  return `<div class="set-box" style="--sc:${S.color}"><b>${S.name}</b> <span class="muted">${n} pieza${n === 1 ? '' : 's'} equipada${n === 1 ? '' : 's'}</span>
    ${TIERS.map((t) => `<div class="tier ${n >= t ? 'on' : ''}"><span>${t}</span>${S.text[t](skillsOf())}</div>`).join('')}</div>`;
}
// Efectos de set que se ganan o se pierden al cambiar de equipo.
function setDelta(a, b) {
  return Object.keys(SETS).flatMap((k) => TIERS.filter((t) => ((a[k] || 0) >= t) !== ((b[k] || 0) >= t))
    .map((t) => ((b[k] || 0) >= t ? `<div class="delta-up">▲ Activa ${SETS[k].name} (${t})</div>` : `<div class="delta-down">▼ Pierdes ${SETS[k].name} (${t})</div>`))).join('');
}

// Multiplicadores de daño por habilidad que cambian al cambiar de equipo.
function skillDelta(a, b) {
  return skillsOf().map((sk, i) => {
    const d = Math.round(((b[i] || 1) - (a[i] || 1)) * 1000) / 10;
    return d ? `<div class="${d > 0 ? 'delta-up' : 'delta-down'}">${d > 0 ? '▲ +' : '▼ '}${d}% ${sk.name}</div>` : '';
  }).join('');
}

function itemCard(it, extra = '', opts = {}) {
  const R = RARITY[it.rarity];
  let main = '';
  if (it.slot === 'arma') main = `<div class="main">${effMin(it)}–${effMax(it)} daño</div>`;
  else if (it.baseArmor) main = `<div class="main">${effArmor(it)} armadura</div>`;
  return `<div class="item-card">
    <div class="name" style="color:${R.color}"><img class="icon-img small" src="${itemIconOf(it)}" alt=""> ${it.name}${it.up ? ` <span class="up">+${it.up}</span>` : ''}</div>
    <div class="sub">${R.name} · ${SLOTS[it.slot]} · Nivel de objeto ${it.ilvl}</div>
    ${main}
    ${it.affixes.map((a, i) => `<div class="aff ${opts.ench ? 'ench-row' : ''} ${lastEnch && lastEnch.id === it.id && lastEnch.i === i ? 'fresh' : ''}"><span>${affixLabel(effAffix(it, a))}${(() => { const r = affixRole(a); return r ? ` <span class="role ${roleFits(r, profile.cls) ? 'mine' : ''}">${roleName(r)}</span>` : ''; })()}</span>${opts.ench ? `<button data-ench="${i}" ${opts.orbs < 1 ? 'disabled' : ''}>Cambiar</button>` : ''}</div>`).join('')}
    ${it.sealed ? `<div class="aff sealed ${opts.ench ? 'ench-row' : ''}"><span>Línea sellada · se abre con un ${ORBS.primigenio.name}</span>${opts.ench ? `<button id="btn-unseal" ${orbCount(profile, 'primigenio') < 1 ? 'disabled' : ''}>Abrir</button>` : ''}</div>` : ''}
    ${it.gem ? `<div class="socket" style="color:${GEMS[it.gem.id].color}">${gemImg(it.gem, 'small')} <b>${gemName(it.gem)}</b><br>${gemText(it.gem, skillsOf())}<br>${gemBoostText(it.gem, skillsOf())}</div>` : it.socket ? '<div class="socket">◇ Engarce vacío</div>' : ''}
    ${it.pas ? `<div class="passive">◆ ${skillsOf()[it.pas.s].name} hace un ${passiveValue(it)}% más de daño <span class="muted">(dificultad ${it.pas.d})</span></div>` : ''}
    ${it.power ? `<div class="power">${powerText(it.power, profile.cls)}</div>` : ''}
    ${it.set ? setBox(it.set, setCounts(profile.equipped)) : ''}
    ${extra}
  </div>`;
}

function renderSelected(st) {
  if (!selected) return `<div class="muted" style="margin-top:10px">${tab === 'equipo' ? 'Toca un objeto para ver detalles y compararlo.' : tab === 'herrero' ? (smithTab === 'transferir' ? 'Toca el objeto mejorado que quieres usar como origen.' : 'Toca un objeto para mejorarlo.') : tab === 'joyero' ? 'Toca un objeto con engarce.' : 'Toca un objeto para encantarlo.'}</div>`;
  const sel = selectedItem();
  if (!sel) return '';
  if (tab === 'herrero' && smithTab === 'transferir') {
    if (!sel.up) return itemCard(sel, '<div class="muted" style="margin-top:8px">Este objeto no tiene mejoras. Elige uno con +1 o más como origen.</div>');
    const dst = xferItem();
    if (!dst) return itemCard(sel, `<div class="muted" style="margin-top:8px">Origen elegido (+${sel.up}). Ahora toca otro objeto de tipo <b>${SLOTS[sel.slot]}</b> como destino.</div>`);
    const r = transferResult(sel, dst), cost = transferCost(sel, dst), ok = r.lvl > (dst.up || 0);
    const why = [];
    if (r.diff >= 2) why.push(`${Math.floor(r.diff / 2)} por estar ${r.diff} niveles de objeto más alto`);
    if (Math.floor((sel.up || 0) / 5)) why.push(`${Math.floor((sel.up || 0) / 5)} por transferir +${sel.up}`);
    return itemCard(sel, '<div class="muted" style="margin-top:6px">Origen</div>') + itemCard(dst, `
      <div class="upgrade-box"><div>Destino: <b class="up">+${dst.up || 0}</b> → <b class="up">+${r.lvl}</b>${r.loss ? ` <span class="muted">(pierde ${r.loss}: ${why.join(' y ')})</span>` : ''}. El origen queda en +0.</div>
      <button id="btn-xfer" class="smith" ${ok && profile.gold >= cost ? '' : 'disabled'}>${ok ? `Transferir · ${fmt(cost)} oro` : `El destino ya tiene +${dst.up || 0} o más`}</button></div>`);
  }
  if (tab === 'herrero') {
    const up = sel.up || 0, cost = upgradeCost(sel);
    let preview = '';
    if (up < MAX_UPGRADE) {
      const next = { ...sel, up: up + 1 };
      if (sel.slot === 'arma') preview = `${effMin(sel)}–${effMax(sel)} → <b>${effMin(next)}–${effMax(next)}</b> daño`;
      else if (sel.baseArmor) preview = `${effArmor(sel)} → <b>${effArmor(next)}</b> armadura`;
      else preview = 'Atributos +5%';
    }
    return itemCard(sel, up >= MAX_UPGRADE ? '<div class="muted" style="margin-top:8px">Mejora máxima alcanzada.</div>'
      : `<div class="upgrade-box"><div>Mejorar a <b class="up">+${up + 1}</b>: ${preview}</div>
         <button id="btn-upgrade" class="smith" ${profile.gold < cost ? 'disabled' : ''}>Mejorar · ${fmt(cost)} oro</button></div>`);
  }
  if (tab === 'joyero') return itemCard(sel, gemBox(sel));
  if (tab === 'encantador') {
    const O = ORBS[sel.rarity], have = orbCount(profile, sel.rarity);
    const none = !sel.affixes.length ? '<div class="muted" style="margin-top:8px">Este objeto no tiene atributos que cambiar.</div>' : '';
    return itemCard(sel, none || `<div class="muted" style="margin-top:8px">Cambiar un atributo gasta un <b style="color:${O.color}"><img class="icon-img small" src="${orbIcon(sel.rarity)}" alt=""> ${O.name}</b> (tienes ${have})${sel.ench ? ` · encantado ${sel.ench} ${sel.ench > 1 ? 'veces' : 'vez'}` : ''}.</div>${sel.set ? `<div class="upgrade-box"><div>Cambiar su set por otro al azar (los atributos se quedan). Gasta un ${O.name}.</div><button id="btn-set" class="smith" ${have < 1 ? 'disabled' : ''}>Cambiar set</button></div>` : ''}${sel.pas ? `<div class="upgrade-box"><div>Pasar su pasiva a otra habilidad al azar, con el mismo porcentaje. Gasta un ${O.name}.</div><button id="btn-pas" class="smith" ${have < 1 ? 'disabled' : ''}>Cambiar habilidad</button></div>` : ''}`, { ench: true, orbs: have });
  }
  if (selected.from === 'eq') {
    const it = profile.equipped[selected.key];
    return it ? itemCard(it, '<div class="muted">Equipado</div>') : '';
  }
  const full = selected.from === 'loot' && !canEquipFound(sel);
  return compareCard(sel, st, `<div class="actions"><button id="btn-equip" ${full ? 'disabled' : ''}>Equipar</button></div>
    <div class="muted" style="margin-top:6px">${full ? 'Tu inventario está lleno: no hay sitio para lo que llevas puesto.' : 'Para vender objetos, visita la tienda del herrero.'}</div>`);
}
// Un objeto sin equipar, comparado con el que se lleva puesto en su ranura.
function compareCard(it, st, extra) {
  const eq = { ...profile.equipped, [it.slot]: it };
  const st2 = computeStats(profile, eq);
  const delta = (a, b, label) => {
    const d = b - a;
    if (Math.abs(d) < 0.5) return '';
    return `<div class="${d > 0 ? 'delta-up' : 'delta-down'}">${d > 0 ? '▲ +' : '▼ '}${fmt(Math.abs(d)) === '0' ? d.toFixed(1) : (d > 0 ? '' : '-') + fmt(Math.abs(d))} ${label}</div>`;
  };
  const cmp = `<div style="margin-top:8px">${delta(st.dps, st2.dps, 'daño por segundo')}${delta(st.maxHp, st2.maxHp, 'vida')}${delta(st.armor, st2.armor, 'armadura')}${skillDelta(st.skill, st2.skill)}${setDelta(st.sets, st2.sets)}</div>`;
  const cur = profile.equipped[it.slot];
  return itemCard(it, cmp + extra)
    + (cur ? `<div class="muted" style="margin-top:8px">Equipado actualmente:</div>${itemCard(cur)}` : '');
}

// Al equipar algo recogido en la partida, lo que se lleva puesto va al inventario (que ya está guardado) y no al
// botín pendiente: si se cierra el juego a mitad de la partida, ese botín se pierde.
const canEquipFound = (it) => !profile.equipped[it.slot] || profile.inventory.length < INV_MAX;
function equip(id) {
  const inv = profile.inventory, has = (i) => i.id === id;
  const list = inv.some(has) ? inv : inRun() ? rift.loot : [];
  const idx = list.findIndex(has);
  if (idx < 0) return;
  const it = list[idx], cur = profile.equipped[it.slot];
  if (list !== inv && !canEquipFound(it)) return;
  profile.equipped[it.slot] = it;
  list.splice(idx, 1);
  if (cur) inv.splice(list === inv ? idx : inv.length, 0, cur);
  selected = { from: 'eq', key: it.slot };
  saveProfile();
  refreshRun();
  renderHub();
}

// ---------- Bucle ----------
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (rift) {
    if (rift.cam) {
      input.world.x = input.mouse.x / zoom + rift.cam.x;
      input.world.y = input.mouse.y / zoom + rift.cam.y;
    }
    if (!paused && !panel && !rift.ended) rift.update(dt);
    if (rift.gateOpen) leaveByPortal();
  }
  syncBufon();
  if (rift) {
    syncChoice();
    const k = dpr * zoom;
    rift.render(ctx, canvas.width / k, canvas.height / k, minimap, k);
    updateHud();
    updateOrb(paused || panel || rift.choice ? 0 : dt);
  } else if (camp) {
    syncGate();
    if (!panel && !resultsOpen()) {
      camp.update(dt, input);
      const n = camp.near;
      if (n && (input.pressed.has('e') || input.pressed.has('enter') || input.pressed.has(' '))) enterSpot(n.id);
      else if (input.pressed.has('click0') && camp.cam) {
        const s = camp.spotAt(input.mouse.x / (zoom) + camp.cam.x, input.mouse.y / (zoom) + camp.cam.y);
        if (s && n && s.id === n.id) enterSpot(s.id);
      }
      updateCampUI();
    }
    const k = dpr * zoom;
    camp.render(ctx, canvas.width / k, canvas.height / k, k);
  } else {
    drawTitleBackdrop(now / 1000);
  }
  input.pressed.clear();
  requestAnimationFrame(frame);
}

function drawTitleBackdrop(t) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = innerWidth, H = innerHeight;
  ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2;
  for (let i = 0; i < 6; i++) {
    const r = 120 + i * 70 + Math.sin(t + i) * 10;
    ctx.strokeStyle = `rgba(150,90,255,${0.12 - i * 0.015})`;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.6, t * 0.1 * (i % 2 ? 1 : -1), 0, Math.PI * 2); ctx.stroke();
  }
}

// Acceso de depuración desde la consola.
window.__game = {
  get parked() { return parked; }, usePortal, returnByPortal,
  get rift() { return rift; }, get profile() { return profile; }, get camp() { return camp; }, startRift, renderHub, openPanel, closePanel, startHorde,
  // Entra a un nodo del Atlas sin gastar mapa; si se gana, cuenta para el nodo inicial: startNode('bosque', 3, ['horda']).
  startNode: (biomeId = 'necropolis', tier = 1, tablets = []) => startRift(mapLevel(tier), null, 0, false, { tier, biomeId, node: '0,0', tablets }),
  startAssault: (id = 'demonio', level = assaultLevel(), torment = 0) => startRift(level, id, torment),
};

initSprites();
if (touchMode) buildTouch();
requestAnimationFrame(frame);
// El celular reinició la GPU: si también se borraron los sprites, se vuelven a crear sin cortar la partida.
canvas.addEventListener('contextrestored', () => {
  if (!artLost()) return;
  initSprites();
  loadArt(); loadItemArt();
  if (camp) camp.vig = null;
  for (const r of [rift, parked && parked.run]) if (r) {
    r.vignette = r.minimapBase = null;
    if (r.J) r.J.art = null;
    r.newlyExplored = [...r.explored.keys()].filter((i) => r.explored[i]);
  }
});
// El campamento espera al arte generado para no mostrar un instante los sprites dibujados en código.
// Si tarda demasiado (red lenta), se entra igual y el arte se aplica al llegar.
// La pantalla de carga (index.html) muestra el avance: cada parte que llega suma a la barra.
const loader = window.__loader;
loader?.set(0.35, 'Despertando a las criaturas…');
let loaded = 0;
const part = (p) => p.then((v) => { loaded++; loader?.set(0.35 + loaded * 0.3, loaded < 2 ? 'Forjando el botín…' : 'Encendiendo la fogata…'); return v; });
const artReady = Promise.all([part(loadArt()), part(loadItemArt())]);
Promise.race([artReady, new Promise((res) => setTimeout(res, 8000))]).then(() => {
  showHub();
  loader?.done();
  if (firstRun) openPanel('clase');
  artReady.then(() => { if (panel) renderHub(); });
});

// PWA: guarda el juego para jugar sin conexión e instalarlo como app (solo fuera de un iframe y con https o localhost).
if (!NATIVO && 'serviceWorker' in navigator && window.top === window && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
