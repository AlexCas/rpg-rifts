// Sets de los objetos Únicos: qué dan con 2, 4 y 6 piezas y cómo actúan en combate.
// Los efectos se acumulan (con 4 piezas también se tiene el de 2). Los de estadísticas (2 piezas) se suman en
// computeStats (loot.js); los demás se ejecutan aquí. `setFx` se mezcla en la clase Rift (ver el final de
// src/rift.js), así que `this` es la grieta o el asalto. En la Horda no hay sets porque el equipo no cuenta.

const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

// Números de los efectos.
export const SC = {
  critDmg: 40, life: 15, ms: 10, area: 20, // 2 piezas
  wound: { coef: 4, time: 3, tick: 0.5, max: 3, bonus: 0.25 }, // Colmillo: cada herida y el daño extra por herida abierta
  ward: { lost: 0.25, shield: 0.3, time: 5, cd: 8, bonus: 0.8, coef: 8, r: 150 }, // Vigilia
  wind: { time: 3, aspd: 1.5, dr: 0.15, shadow: 4, every: 0.4, coef: 1.2, range: 440 }, // Viento
  choir: { cut: 0.3, cap: 1.5, hits: 8, coef: 1.25, r: 95, range: 440 }, // Coro
};

// de: cómo se une al nombre de la pieza. text: qué dice cada escalón (sk: habilidades de la clase).
export const SETS = {
  colmillo: {
    name: 'Colmillo de Umbra', de: 'del', color: '#ff8a4a',
    text: {
      2: () => `+${SC.critDmg}% daño crítico.`,
      4: () => `Cada crítico abre una herida que hace un ${SC.wound.coef * 100}% del daño del arma en ${SC.wound.time} s. Hasta ${SC.wound.max} por criatura.`,
      6: () => `Haces un ${SC.wound.bonus * 100}% más de daño a la criatura por cada herida abierta.`,
    },
  },
  vigilia: {
    name: 'Vigilia de los Velados', de: 'de la', color: '#6ab4ff',
    text: {
      2: () => `+${SC.life}% vida máxima.`,
      4: () => `Al perder un ${SC.ward.lost * 100}% de tu vida ganas un escudo del ${SC.ward.shield * 100}% durante ${SC.ward.time} s. Recarga: ${SC.ward.cd} s.`,
      6: () => `Con cualquier escudo activo haces un ${SC.ward.bonus * 100}% más de daño. Al acabarse, estalla: ${SC.ward.coef * 100}% del daño del arma alrededor.`,
    },
  },
  viento: {
    name: 'Viento del Umbral', de: 'del', color: '#d4f07a',
    text: {
      2: () => `+${SC.ms}% velocidad de movimiento.`,
      4: (sk) => `Tras usar ${sk[2].name}: +${Math.round((SC.wind.aspd - 1) * 100)}% velocidad de ataque y ${SC.wind.dr * 100}% menos de daño recibido durante ${SC.wind.time} s.`,
      6: (sk) => `${sk[2].name} deja una sombra ${SC.wind.shadow} s que dispara a la criatura más cercana: ${SC.wind.coef * 100}% del daño del arma cada ${SC.wind.every} s.`,
    },
  },
  coro: {
    name: 'Coro de las Grietas', de: 'del', color: '#b79aff',
    text: {
      2: () => `+${SC.area}% daño de habilidades de área.`,
      4: () => `Cada muerte reduce ${SC.choir.cut} s tus enfriamientos (máximo ${SC.choir.cap} s por segundo). Contra jefes, cada ${SC.choir.hits} golpes cuentan como una muerte. No afecta al Tónico.`,
      6: () => `Cada habilidad con enfriamiento lanza una onda sobre la criatura más cercana: ${SC.choir.coef * 100}% del daño del arma en área. El Tónico no cuenta.`,
    },
  },
};
export const TIERS = [2, 4, 6];
export const validSet = (id) => typeof id === 'string' && Object.hasOwn(SETS, id);

// Piezas de cada set en el equipo: { id: cantidad }.
export function setCounts(equipped) {
  const out = {};
  for (const it of Object.values(equipped)) if (it && it.set) out[it.set] = (out[it.set] || 0) + 1;
  return out;
}

export const setFx = {
  // ¿Están encendidas las n piezas del set?
  setOn(id, n) { return ((this.st.sets && this.st.sets[id]) || 0) >= n; },

  // Multiplicador del daño del jugador contra m.
  setDamage(m) {
    let k = 1;
    if (m.wounds && m.wounds.length && this.setOn('colmillo', 6)) k *= 1 + SC.wound.bonus * m.wounds.length;
    if (this.player.shield > 0 && this.setOn('vigilia', 6)) k *= 1 + SC.ward.bonus;
    return k;
  },
  // Un golpe del jugador que ha hecho daño. Ni las heridas ni las quemaduras cuentan como golpe.
  setHit(m, crit, kind) {
    if (kind !== 'herida' && kind !== 'quema') {
      if (crit && m.hp > 0 && this.setOn('colmillo', 4)) {
        const W = SC.wound, w = m.wounds || (m.wounds = []);
        if (w.length < W.max) w.push({ t: W.time, tick: W.tick });
        else w.reduce((a, b) => (b.t < a.t ? b : a)).t = W.time; // con el máximo, se renueva la más vieja
      }
      if (m.guardian && m.hp > 0 && this.setOn('coro', 4)) {
        const p = this.player;
        p.choirN = (p.choirN || 0) + 1;
        if (p.choirN >= SC.choir.hits) { p.choirN = 0; this.choirCut(); }
      }
    }
    if (m.hp <= 0 && this.setOn('coro', 4)) this.choirCut();
  },
  // Coro (4): baja los enfriamientos, con un tope por segundo de combate.
  choirCut() {
    const p = this.player, C = SC.choir, sec = Math.floor(this.elapsed);
    if (p.choirSec !== sec) { p.choirSec = sec; p.choirUsed = 0; }
    const v = Math.min(C.cut, C.cap - p.choirUsed);
    if (v <= 0) return;
    p.choirUsed += v;
    this.C.skills.forEach((sk, i) => { if (i > 0 && i < 5) p.cd[sk.id] = Math.max(0, p.cd[sk.id] - v); });
    this.gunCut(v);
    if (p.dashWindow > 0) p.dashCdLeft -= v;
  },
  // El jugador ha perdido vida (Vigilia, 4).
  setHurt(amount) {
    const p = this.player, W = SC.ward;
    if (!this.setOn('vigilia', 4) || p.hp <= 0) return;
    p.wardLost = (p.wardLost || 0) + amount;
    if (p.wardLost < p.maxHp * W.lost || (p.wardCd || 0) > 0) return;
    p.wardLost = 0; p.wardCd = W.cd;
    p.shield = Math.max(p.shield, p.maxHp * W.shield); p.shieldT = Math.max(p.shieldT, W.time);
    this.text(p.x, p.y - 48, 'Vigilia', SETS.vigilia.color, 14);
    this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 50, t: 0.35, max: 0.35, color: SETS.vigilia.color });
  },
  // Al usar la habilidad de la ranura i. from: dónde estaba el jugador antes de usarla.
  setCast(i, from) {
    const p = this.player;
    if (i === 2 && this.setOn('viento', 4)) p.windT = SC.wind.time;
    if (i === 2 && this.setOn('viento', 6)) this.shade = { x: from.x, y: from.y, t: SC.wind.shadow, tick: 0.2, flip: Math.cos(p.facing) < 0 };
    // Cambiar de arma no cuenta: casi no tiene enfriamiento.
    if (i > 0 && i < 5 && !(i === 4 && p.gun) && this.setOn('coro', 6)) {
      const m = this.nearestTarget(SC.choir.range);
      if (m) {
        this.effects.push({ kind: 'zap', x: p.x, y: p.y - 12, x2: m.x, y2: m.y - 8, t: 0.18, color: SETS.coro.color });
        this.playerBlast(m.x, m.y, SC.choir.r, SC.choir.coef, SETS.coro.color, true);
      }
    }
  },
  updateSets(dt) {
    const p = this.player;
    if (this.state === 'complete' || p.dead) { this.shade = null; p.windT = 0; return; }
    p.windT = Math.max(0, (p.windT || 0) - dt);
    p.wardCd = Math.max(0, (p.wardCd || 0) - dt);
    // Vigilia (6): el escudo estalla al acabarse, se rompa o se agote.
    const had = p.hadShield;
    p.hadShield = p.shield > 0;
    if (had && !p.hadShield && this.setOn('vigilia', 6)) this.playerBlast(p.x, p.y, SC.ward.r, SC.ward.coef, SETS.vigilia.color, true);
    // Viento (6): la sombra dispara desde donde quedó.
    const s = this.shade;
    if (s) {
      s.t -= dt; s.tick -= dt;
      if (s.t <= 0) this.shade = null;
      else if (s.tick <= 0) {
        const m = this.nearestFrom(s, SC.wind.range);
        if (m) {
          s.tick += SC.wind.every;
          s.flip = m.x < s.x;
          const a = Math.atan2(m.y - s.y, m.x - s.x);
          this.projectiles.push({ x: s.x, y: s.y - 8, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, r: 7, coef: SC.wind.coef, life: 0.8, owner: 'player', pierce: false, hit: new Set(), color: SETS.viento.color, kind: 'proj' });
        } else s.tick = 0.1;
      }
    }
    // Colmillo (4): las heridas sangran.
    if (!this.setOn('colmillo', 4)) return;
    const W = SC.wound, list = this.monsters;
    for (const m of list) {
      if (!m.wounds || !m.wounds.length || m.hp <= 0) continue;
      let n = 0;
      for (const w of m.wounds) { w.t -= dt; w.tick -= dt; if (w.tick <= 1e-6) { w.tick += W.tick; n++; } }
      m.wounds = m.wounds.filter((w) => w.t > 1e-6);
      if (n) {
        const hit = this.rollDamage(W.coef * W.tick / W.time * n, m, false, 'herida');
        this.text(m.x + (Math.random() - 0.5) * 16, m.y - m.r - 6, String(Math.round(hit.amount)), SETS.colmillo.color, 11);
        this.damageMonster(m, hit, { kb: 0, quiet: true });
      }
      // Esta muerte invocó al Heraldo: las criaturas que quedaban ya no están.
      if (this.monsters !== list) break;
    }
  },
  nearestFrom(o, range) {
    let best = null, bd = range * range;
    for (const m of this.monsters) {
      const d = dist2(m.x, m.y, o.x, o.y);
      if (m.hp > 0 && d < bd && this.targetable(m) && this.lineOfSight(o.x, o.y, m.x, m.y)) { bd = d; best = m; }
    }
    return best;
  },
};
