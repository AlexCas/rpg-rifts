// Draventh, el Caballero Negro: patrones y mecánicas propias. Se mezclan en la clase Assault
// (ver el final de src/assault.js), así que `this` es el combate del asalto.
//
// Fase 1 (barras 15 a 6): flota con los brazos cruzados y el mandoble ataca solo.
//   - vortex: viento alrededor y tajos en cono que dan la vuelta entera empezando por su espalda.
//   - drop: si el jugador está lejos, lo marca y a los 2 s le cae el mandoble encima.
//   - throw: lanza el mandoble tres veces hacia el jugador, cada vez avisado con un rectángulo rojo.
// Fase 2 (desde la barra 5): empuña el mandoble.
//   - combo: tres espadazos avanzando hacia el jugador.
//   - spin: gira 5 s con el mandoble persiguiendo al jugador.
//   - grab: aparece a su espalda y golpea; si acierta, lo inmoviliza y le da tres golpes más.
// Mecánicas: barra 10 Simón dice, barra 7 duelo contra el mandoble, barra 5 suelo rojo,
// barra 3 media arena en tinieblas y barra 1 ceguera.
import { SPR, drawFx } from './sprites.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Tamaños y tiempos (las telegrafías usan los mismos valores que los golpes).
export const KN = {
  vortexR: 270, cones: 6, coneGap: 0.42, coneTele: 0.6, vortexChase: 125,
  dropMin: 330, dropR: 95, dropFollow: 1.4, dropLock: 0.6,
  throwLen: 640, throwW: 36, throwTele: 0.65, throwFly: 0.32, throwBack: 0.3,
  comboR: 215, comboArc: 1.7, comboWind: 0.5,
  spinR: 150, spinTime: 5, spinSpeed: 150,
  grabR: 135, grabArc: 2.2, grabWind: 0.55, grabRoot: 1.6,
  safeR: 215, simonShow: 0.75, simonStep: 1.8, // barra 10
  bladeSweepR: 175, bladeThrust: 430, bladePlungeR: 100, // barra 7
  cellN: 7, lightT: 6, holdT: 1.6, // barra 5
  darkWarn: 2, blindR: 165, // barras 3 y 1
};

// Nombre del mecanismo en el mensaje del antiguo.
export const KNIGHT_MSG = {
  franjas: (N) => `${N} clava su mandoble a su alrededor: quédate en el círculo y recuerda qué franjas se iluminan.`,
  espada: (N) => `${N} se desvanece… ¡su mandoble pelea solo!`,
  suelo: (N) => `${N} quiebra el suelo: busca la única losa que no arde.`,
  tinieblas: (N) => `${N} parte la arena en dos: ¡sal de la mitad marcada!`,
  ceguera: (N) => `${N} apaga la luz: apenas ves a tu alrededor.`,
};

export const knight = {
  // ---------- Estado ----------
  knightInit(g) {
    g.phase2 = false; g.km = null;
    this.K = { blade: { x: g.x + 70, y: g.y - 70, a: -Math.PI / 2, show: true }, dark: null, blind: false, cells: null, simon: null, mark: null };
  },
  knightReset() {
    if (!this.K) return;
    this.K.mark = null; this.K.cells = null; this.K.simon = null; this.K.grab = null;
    if (this.player) this.player.rooted = 0;
  },
  // Posición válida para el jefe: dentro de la arena y fuera de las tinieblas.
  clampSafe(x, y, margin) {
    let q = this.clampIn(x, y, margin);
    const D = this.K && this.K.dark;
    if (D) {
      const A = this.arena, nx = Math.cos(D.a), ny = Math.sin(D.a);
      const s = (q.x - A.x) * nx + (q.y - A.y) * ny;
      if (s > -margin) q = { x: q.x - nx * (s + margin), y: q.y - ny * (s + margin) };
    }
    return q;
  },
  inDark(x, y) {
    const D = this.K && this.K.dark;
    if (!D || !D.on) return false;
    return (x - this.arena.x) * Math.cos(D.a) + (y - this.arena.y) * Math.sin(D.a) > 0;
  },

  // ---------- Bucle del jefe ----------
  updateKnight(g, dt, d) {
    const p = this.player, K = this.K, B = K.blade;
    this.updateKnightWorld(g, dt);
    if (g.mech) { this.updateKnightMech(g, dt); this.bladeHome(g, dt); return; }
    if (g.km) { this.updateKnightMove(g, dt); if (!g.km) g.atkT = g.atkCd * (g.phase2 ? 0.75 : 0.85); return; }
    this.bladeHome(g, dt);
    if (g.atkT <= 0 && !p.dead) {
      const far = d > KN.dropMin;
      const moves = g.phase2 ? ['combo', 'spin', 'grab'] : ['vortex', 'throw', ...(far ? ['drop', 'drop'] : [])];
      let mv = pick(moves);
      if (mv === g.lastMove) mv = pick(moves);
      g.lastMove = mv;
      this.startKnightMove(g, mv);
      return;
    }
    // Se acerca: de lejos con los brazos cruzados, cuerpo a cuerpo con el mandoble.
    const want = g.phase2 ? g.r + p.r + 40 : 230;
    if (d > want) {
      const spd = g.speed * (g.slow > 0 ? 0.6 : 1) * (g.phase2 ? 1.15 : 1);
      this.move(g, ((p.x - g.x) / d) * spd * dt, ((p.y - g.y) / d) * spd * dt);
    }
    B.show = !g.phase2;
  },
  // Lo que sigue aunque el jefe esté ocupado: tinieblas, inmovilizado y marcas.
  updateKnightWorld(g, dt) {
    const p = this.player, K = this.K;
    const D = K.dark;
    if (D && !D.on) {
      D.t -= dt;
      if (D.t <= 0) {
        D.on = true; this.shake = Math.max(this.shake, 12);
        this.onMessage('Las tinieblas cubren media arena', '#8aa8ff');
      }
    }
    if (D && D.on && !p.dead && this.inDark(p.x, p.y)) { this.killPlayer('Las tinieblas te han consumido'); return; }
    // El jefe nunca entra en las tinieblas.
    if (D) { const q = this.clampSafe(g.x, g.y, g.r * 0.6); g.x = q.x; g.y = q.y; }
    // Agarre: el jugador no se mueve y recibe tres golpes.
    const G = K.grab;
    if (G) {
      G.t -= dt;
      if (p.dead) { K.grab = null; return; }
      p.rooted = Math.max(p.rooted || 0, 0.1);
      if (G.t <= 0) {
        G.t = 0.42; G.hits--;
        this.damagePlayer(g.dmg * 0.7, g, true);
        this.fx('bslash', p.x, p.y - 14, 70, 0.25, { a: Math.random() * Math.PI * 2, add: true });
        this.shake = Math.max(this.shake, 5);
        if (G.hits <= 0) { K.grab = null; p.rooted = 0; this.puffAt(p.x, p.y, 'blue', 0.4); }
      }
    }
  },
  // El mandoble flota a su lado, con la punta hacia arriba.
  bladeHome(g, dt) {
    const B = this.K.blade, t = this.elapsed;
    const side = this.player.x < g.x ? -1 : 1;
    const tx = g.x + side * 78, ty = g.y - 80 + Math.sin(t * 2.2) * 8;
    const f = 1 - Math.exp(-dt * 8);
    B.x += (tx - B.x) * f; B.y += (ty - B.y) * f;
    B.a += angDiff(-Math.PI / 2 + Math.sin(t * 1.7) * 0.12, B.a) * f;
  },

  startKnightMove(g, mv) {
    const p = this.player, K = this.K;
    const aim = Math.atan2(p.y - g.y, p.x - g.x);
    if (mv === 'vortex') {
      // Los tajos empiezan por la espalda del jefe y dan la vuelta entera.
      g.km = { kind: mv, t: 0, dir: Math.random() < 0.5 ? 1 : -1, a0: aim + Math.PI, start: 0.9, done: 0, tick: 0 };
      this.text(g.x, g.y - 150, g.km.dir > 0 ? '⟳' : '⟲', '#9ad8ff', 22);
    } else if (mv === 'drop') {
      K.mark = { x: p.x, y: p.y, t: 0 };
      g.km = { kind: mv, t: 0 };
    } else if (mv === 'throw') {
      g.km = { kind: mv, n: 3, step: 'tele', t: KN.throwTele, a: aim, ox: g.x, oy: g.y - 40 };
    } else if (mv === 'combo') {
      g.km = { kind: mv, n: 3, step: 'wind', t: KN.comboWind };
      g.aimA = aim;
    } else if (mv === 'spin') {
      g.km = { kind: mv, step: 'wind', t: 0.75, tick: 0 };
    } else if (mv === 'grab') {
      g.hidden = true; this.puffAt(g.x, g.y, 'blue');
      g.km = { kind: mv, step: 'gone', t: 0.35 };
    }
  },

  updateKnightMove(g, dt) {
    const p = this.player, K = this.K, B = K.blade, M = g.km;
    if (M.kind === 'vortex') {
      M.t += dt;
      // Persigue al jugador si sale del círculo de viento.
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (d > KN.vortexR - 10 && d > 1) this.move(g, ((p.x - g.x) / d) * KN.vortexChase * dt, ((p.y - g.y) / d) * KN.vortexChase * dt);
      const w = (Math.PI * 2) / KN.cones, k = M.t - M.start;
      // El mandoble se adelanta al cono que va a golpear.
      const cur = Math.min(KN.cones - 1, Math.max(0, Math.floor(k / KN.coneGap + 1)));
      const ca = M.a0 + M.dir * (cur + 0.5) * w;
      const f = 1 - Math.exp(-dt * 14);
      B.x += (g.x + Math.cos(ca) * KN.vortexR * 0.55 - B.x) * f; B.y += (g.y - 30 + Math.sin(ca) * KN.vortexR * 0.55 - B.y) * f;
      B.a += angDiff(ca, B.a) * f;
      while (M.done < KN.cones && k >= M.done * KN.coneGap + KN.coneGap) {
        const a = M.a0 + M.dir * (M.done + 0.5) * w;
        M.done++;
        this.fx('bslash', g.x, g.y - 20, KN.vortexR, 0.3, { a, flip: M.dir < 0, add: true });
        if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (KN.vortexR + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), a)) < w / 2) this.damagePlayer(g.dmg * 1.6, g, true);
        this.shake = Math.max(this.shake, 3);
      }
      if (M.done >= KN.cones && k > KN.cones * KN.coneGap + 0.35) g.km = null;
    } else if (M.kind === 'drop') {
      const mk = K.mark;
      M.t += dt;
      if (M.t < KN.dropFollow) {
        const f = 1 - Math.exp(-dt * 7);
        mk.x += (p.x - mk.x) * f; mk.y += (p.y - mk.y) * f;
      }
      // El mandoble sube sobre la marca y cae al final.
      const fall = KN.dropFollow + KN.dropLock;
      const hy = M.t < fall - 0.15 ? 280 : 280 * Math.max(0, (fall - M.t) / 0.15);
      const f = 1 - Math.exp(-dt * 10);
      B.x += (mk.x - B.x) * f; B.y += (mk.y - 40 - hy - B.y) * (M.t < fall - 0.15 ? f : 1);
      B.a += angDiff(Math.PI / 2, B.a) * f;
      if (M.t >= fall && !M.hit) {
        M.hit = true;
        this.shockAt(mk.x, mk.y, KN.dropR + 20, 'blue', 0.5);
        this.fx('bslash', mk.x, mk.y - 10, KN.dropR, 0.3, { a: -Math.PI / 2, add: true });
        this.shake = Math.max(this.shake, 9);
        if (!p.dead && dist2(p.x, p.y, mk.x, mk.y) < (KN.dropR + p.r * 0.5) ** 2) this.damagePlayer(g.dmg * 2.4, g, true);
      }
      if (M.t >= fall + 0.45) { K.mark = null; g.km = null; }
    } else if (M.kind === 'throw') {
      M.t -= dt;
      const ux = Math.cos(M.a), uy = Math.sin(M.a);
      if (M.step === 'tele') {
        // El mandoble apunta hacia el jugador junto al jefe; el rectángulo rojo marca su camino.
        M.ox = g.x; M.oy = g.y - 40;
        const f = 1 - Math.exp(-dt * 12);
        B.x += (M.ox + ux * 40 - B.x) * f; B.y += (M.oy + uy * 40 - B.y) * f;
        B.a += angDiff(M.a, B.a) * f;
        if (M.t <= 0) { M.step = 'fly'; M.t = KN.throwFly; M.hit = false; this.shake = Math.max(this.shake, 3); }
      } else if (M.step === 'fly') {
        const k = 1 - Math.max(0, M.t) / KN.throwFly;
        B.x = M.ox + ux * KN.throwLen * k; B.y = M.oy + uy * KN.throwLen * k; B.a = M.a;
        if (Math.random() < 0.7) this.fx('streak_blue', B.x - ux * 30, B.y - uy * 30, 60, 0.25, { a: M.a, add: true, alpha: 0.8 });
        if (!M.hit && !p.dead && dist2(p.x, p.y - 10, B.x, B.y) < (KN.throwW + p.r) ** 2) { M.hit = true; this.damagePlayer(g.dmg * 1.5, g, false, 'proj'); }
        if (M.t <= 0) { M.step = 'back'; M.t = KN.throwBack; M.ex = B.x; M.ey = B.y; }
      } else {
        const k = 1 - Math.max(0, M.t) / KN.throwBack;
        B.x = M.ex + (g.x - M.ex) * k; B.y = M.ey + (g.y - 40 - M.ey) * k; B.a += 18 * dt;
        if (M.t <= 0) {
          M.n--;
          if (M.n <= 0) { g.km = null; return; }
          M.step = 'tele'; M.t = KN.throwTele; M.a = Math.atan2(p.y - g.y, p.x - g.x);
        }
      }
    } else if (M.kind === 'combo') {
      M.t -= dt;
      if (M.step === 'wind') {
        if (M.t > KN.comboWind * 0.45) g.aimA = Math.atan2(p.y - g.y, p.x - g.x); // apunta y fija la dirección
        if (M.t > 0) return;
        g.swingAt = this.elapsed;
        this.fx('bcleave', g.x, g.y - 20, KN.comboR, 0.3, { a: g.aimA, flip: M.n % 2 === 0, add: true });
        if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (KN.comboR + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < KN.comboArc / 2) this.damagePlayer(g.dmg * 1.5, g, true);
        this.move(g, Math.cos(g.aimA) * 85, Math.sin(g.aimA) * 85);
        this.shake = Math.max(this.shake, 5);
        M.n--;
        if (M.n <= 0) { M.step = 'end'; M.t = 0.35; } else { M.step = 'wind'; M.t = KN.comboWind * 0.85; }
      } else if (M.t <= 0) g.km = null;
    } else if (M.kind === 'spin') {
      M.t -= dt;
      if (M.step === 'wind') { if (M.t <= 0) { M.step = 'spin'; M.t = KN.spinTime; } return; }
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (d > 20) this.move(g, ((p.x - g.x) / d) * KN.spinSpeed * dt, ((p.y - g.y) / d) * KN.spinSpeed * dt);
      M.tick -= dt; M.fxT = (M.fxT || 0) - dt;
      if (M.fxT <= 0) { M.fxT = 0.18; this.fx('whirl', g.x, g.y - 20, KN.spinR, 0.25, { add: true, alpha: 0.85 }); }
      if (M.tick <= 0) {
        M.tick = 0.35;
        if (!p.dead && d < KN.spinR + p.r) this.damagePlayer(g.dmg * 0.55, g, true);
      }
      if (M.t <= 0) g.km = null;
    } else if (M.kind === 'grab') {
      M.t -= dt;
      if (M.step === 'gone') {
        if (M.t > 0) return;
        // Reaparece a la espalda del jugador.
        const back = (p.moving ? p.moveDir : p.facing) + Math.PI;
        const q = this.clampSafe(p.x + Math.cos(back) * 95, p.y + Math.sin(back) * 95, g.r);
        g.x = q.x; g.y = q.y; g.hidden = false;
        this.puffAt(g.x, g.y, 'blue');
        g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
        M.step = 'wind'; M.t = KN.grabWind;
      } else if (M.step === 'wind') {
        if (M.t > 0) return;
        g.swingAt = this.elapsed;
        this.fx('bcleave', g.x, g.y - 20, KN.grabR, 0.3, { a: g.aimA, add: true });
        if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (KN.grabR + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < KN.grabArc / 2) {
          this.damagePlayer(g.dmg, g, true);
          if (!p.dead && !p.invuln) {
            K.grab = { hits: 3, t: 0.4 };
            p.rooted = KN.grabRoot; p.charge = null;
            this.text(p.x, p.y - 44, 'Inmovilizado', '#9ad8ff', 15);
          }
        }
        M.step = 'end'; M.t = 1.2;
      } else if (M.t <= 0 && !K.grab) g.km = null;
    }
  },

  // ---------- Mecánicas ----------
  startKnightMech(g, kind) {
    const N = this.A.name, p = this.player, K = this.K;
    this.onMessage(KNIGHT_MSG[kind](N), '#9ad8ff');
    g.km = null; K.mark = null;
    if (K.grab) { K.grab = null; p.rooted = 0; }
    if (kind === 'tinieblas') {
      // Una mitad al azar (izquierda, derecha, arriba o abajo); 2 s para salir.
      K.dark = { a: pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), t: KN.darkWarn, on: false };
      return false;
    }
    if (kind === 'ceguera') { K.blind = true; this.shake = 8; return false; }
    g.mech = { kind, phase: 'move', t: 0 };
    g.invuln = true; g.windup = 0;
    this.shake = 8;
    if (kind === 'espada' || kind === 'suelo') {
      // Desaparece; el mandoble cae al centro o el jugador es llevado allí.
      this.puffAt(g.x, g.y, 'blue');
      g.hidden = true; g.x = this.arena.x; g.y = this.arena.y;
      g.mech.phase = 'run';
      if (kind === 'espada') {
        const B = K.blade;
        g.mech.fall = 0.6; g.mech.fx0 = B.x; g.mech.fy0 = B.y;
      } else this.startFloor(g);
    }
    return true;
  },
  knightEndMech(g) {
    const kind = g.mech && g.mech.kind;
    g.mech = null; g.invuln = false; g.hidden = false; g.atkT = 1.4;
    this.K.simon = null; this.K.cells = null;
    if (kind === 'espada') {
      this.puffAt(g.x, g.y, 'blue');
      this.onMessage(`${this.A.name} reaparece`, '#ffd23a');
    } else if (kind === 'suelo') {
      g.phase2 = true;
      this.puffAt(g.x, g.y, 'blue');
      this.shockAt(g.x, g.y, 160, 'blue');
      this.onMessage(`${this.A.name} empuña su mandoble`, '#ffd23a');
    } else this.onMessage(`${this.A.name} vuelve a ser vulnerable`, '#ffd23a');
  },

  updateKnightMech(g, dt) {
    const M = g.mech, p = this.player, A = this.arena;
    M.t += dt;
    if (M.phase === 'move') {
      const dx = A.x - g.x, dy = A.y - g.y, d = Math.hypot(dx, dy), step = 420 * dt;
      if (d > step) { g.x += (dx / d) * step; g.y += (dy / d) * step; return; }
      g.x = A.x; g.y = A.y; M.phase = 'run'; M.t = 0;
      this.shockAt(g.x, g.y, 160, 'blue');
      if (M.kind === 'franjas') this.startSimon(g);
      return;
    }
    if (M.kind === 'franjas') this.updateSimonK(g, M, dt);
    else if (M.kind === 'espada') this.updateBladeFight(g, M, dt);
    else if (M.kind === 'suelo') this.updateFloor(g, M, dt);
  },

  // Barra 10: el mandoble gira alrededor; zona segura pequeña dividida en 3 franjas.
  startSimon(g) {
    this.K.simon = { round: 0, step: 'grace', t: 3, outT: 0, ang: 0 };
    this.onMessage('¡Entra en el círculo del mandoble!', '#9ad8ff');
  },
  simonSector(S, x, y) {
    const A = this.arena, v = S.orient === 'v' ? x - A.x : y - A.y;
    if (dist2(x, y, A.x, A.y) > KN.safeR ** 2) return -1;
    return Math.max(0, Math.min(2, Math.floor((v + KN.safeR) / ((KN.safeR * 2) / 3))));
  },
  newSimonRound(S) {
    S.orient = Math.random() < 0.5 ? 'v' : 'h';
    const n = [3, 3, 4][S.round];
    S.seq = [];
    while (S.seq.length < n) { const c = (Math.random() * 3) | 0; if (c !== S.seq[S.seq.length - 1]) S.seq.push(c); }
    S.step = 'show'; S.i = 0; S.t = 0.8; S.lit = -1; S.flash = null;
  },
  updateSimonK(g, M, dt) {
    const S = this.K.simon, p = this.player;
    S.ang += dt * 4.2;
    // El mandoble gira en el borde de la zona segura.
    const B = this.K.blade;
    B.x = g.x + Math.cos(S.ang) * (KN.safeR + 20); B.y = g.y + Math.sin(S.ang) * (KN.safeR + 20) - 30; B.a = S.ang + Math.PI / 2;
    if (S.flash) { S.flash.t -= dt; if (S.flash.t <= 0) S.flash = null; }
    // Fuera del círculo el viento del mandoble corta.
    if (!p.dead && S.step !== 'grace' && dist2(p.x, p.y, g.x, g.y) > (KN.safeR + p.r * 0.5) ** 2) {
      S.outT -= dt;
      if (S.outT <= 0) { S.outT = 0.5; this.trueDamage(p.maxHp * 0.12, 'El viento del mandoble te ha despedazado'); this.puffAt(p.x, p.y, 'blue', 0.3); }
    }
    if (p.dead) return;
    S.t -= dt;
    if (S.step === 'grace') { if (S.t <= 0) this.newSimonRound(S); return; }
    if (S.step === 'show') {
      if (S.t > 0) { if (S.t < 0.22) S.lit = -1; return; }
      if (S.i < S.seq.length) { S.lit = S.seq[S.i++]; S.t = KN.simonShow + 0.22; this.shake = Math.max(this.shake, 2); return; }
      S.step = 'play'; S.i = 0; S.t = KN.simonStep; S.lit = -1;
      return;
    }
    if (S.step === 'pause') {
      if (S.t > 0) return;
      S.round++;
      if (S.round >= 3) { this.knightEndMech(g); return; }
      this.newSimonRound(S);
      return;
    }
    if (S.t > 0) return;
    // Comprueba la franja del paso actual.
    const want = S.seq[S.i], at = this.simonSector(S, p.x, p.y);
    if (at === want) {
      S.flash = { sec: want, ok: true, t: 0.45 };
      this.shockAt(p.x, p.y, 46, 'white', 0.35);
    } else {
      S.flash = { sec: want, ok: false, t: 0.55 };
      this.shake = 12;
      this.trueDamage(p.maxHp * 0.88, 'Pisaste la franja equivocada');
      if (p.dead) return;
    }
    S.i++;
    if (S.i >= S.seq.length) { S.step = 'pause'; S.t = 1.3; } else S.t = KN.simonStep;
  },

  // Barra 7: el boss desaparece y el mandoble pelea solo; su vida equivale a una barra.
  updateBladeFight(g, M, dt) {
    const p = this.player, A = this.arena, B = this.K.blade;
    if (M.fall > 0) {
      M.fall -= dt;
      const k = 1 - Math.max(0, M.fall) / 0.6;
      B.x = M.fx0 + (A.x - M.fx0) * k; B.y = M.fy0 + (A.y - 40 - M.fy0) * k - Math.sin(k * Math.PI) * 120; B.a += angDiff(Math.PI / 2, B.a) * Math.min(1, dt * 10);
      if (M.fall <= 0) {
        this.shockAt(A.x, A.y, 150, 'blue'); this.shake = 12;
        const s = this.spawnMonster('grunt', { x: A.x, y: A.y }, { name: 'Mandoble del Abismo' });
        Object.assign(s, { role: 'espada', fixed: true, spr: 'mandoble', r: 26, color: '#3aa0ff', xp: 0, progress: 0, aggro: true, st: 'float', stT: 1.2, rot: 0 });
        s.hp = s.maxHp = g.bar;
        s.dmg = g.dmg;
        M.blade = s;
        B.show = false;
      }
      return;
    }
    const s = M.blade;
    if (!s || s.hp <= 0) return;
    s.stT -= dt;
    const d = Math.hypot(p.x - s.x, p.y - s.y) || 1;
    if (s.st === 'float') {
      s.rot = Math.sin(this.elapsed * 2) * 0.15;
      if (d > 150) this.move(s, ((p.x - s.x) / d) * 150 * dt, ((p.y - s.y) / d) * 150 * dt);
      if (s.stT <= 0 && !p.dead) {
        s.st = pick(d > 260 ? ['thrust', 'plunge'] : ['sweep', 'thrust', 'plunge']);
        s.aimA = Math.atan2(p.y - s.y, p.x - s.x);
        s.stT = { sweep: 0.7, thrust: 0.65, plunge: 1.0 }[s.st];
        if (s.st === 'plunge') s.tx = p.x, s.ty = p.y;
      }
    } else if (s.st === 'sweep') {
      s.rot += dt * (s.stT > 0 ? 3 : 0);
      if (s.stT <= 0) {
        this.fx('whirl', s.x, s.y - 20, KN.bladeSweepR, 0.35, { add: true });
        if (!p.dead && d < KN.bladeSweepR + p.r) this.damagePlayer(s.dmg * 1.6, s, true);
        this.shake = Math.max(this.shake, 5);
        s.st = 'float'; s.stT = rand(1.1, 1.6);
      }
    } else if (s.st === 'thrust') {
      s.rot += angDiff(s.aimA + Math.PI / 2, s.rot) * Math.min(1, dt * 10);
      if (s.stT <= 0) {
        // Estocada en línea recta.
        const sp = 1150, t = KN.bladeThrust / sp;
        s.st = 'dashing'; s.stT = t; s.hit = false;
        s.vx = Math.cos(s.aimA) * sp; s.vy = Math.sin(s.aimA) * sp;
      }
    } else if (s.st === 'dashing') {
      this.move(s, s.vx * dt, s.vy * dt);
      if (Math.random() < 0.7) this.fx('streak_blue', s.x, s.y - 30, 60, 0.25, { a: s.aimA, add: true, alpha: 0.8 });
      if (!s.hit && !p.dead && dist2(p.x, p.y, s.x, s.y) < (s.r + p.r + 16) ** 2) { s.hit = true; this.damagePlayer(s.dmg * 1.5, s, true); }
      if (s.stT <= 0) { s.st = 'float'; s.stT = rand(0.9, 1.4); }
    } else if (s.st === 'plunge') {
      // Salta y cae de punta sobre donde estaba el jugador.
      s.rot += angDiff(Math.PI, s.rot) * Math.min(1, dt * 8);
      if (s.stT <= 0) {
        s.x = s.tx; s.y = s.ty; this.collide(s);
        this.shockAt(s.x, s.y, KN.bladePlungeR + 20, 'blue', 0.5); this.shake = Math.max(this.shake, 8);
        if (!p.dead && dist2(p.x, p.y, s.x, s.y) < (KN.bladePlungeR + p.r * 0.5) ** 2) this.damagePlayer(s.dmg * 2, s, true);
        s.st = 'float'; s.stT = rand(1, 1.5); s.rot = 0;
      }
    }
  },
  bladeDefeated(s) {
    const g = this.boss;
    this.puffAt(s.x, s.y, 'blue');
    this.shockAt(s.x, s.y, 120, 'blue');
    const B = this.K.blade;
    B.x = s.x; B.y = s.y - 40; B.show = true;
    if (g && g.mech && g.mech.kind === 'espada') this.knightEndMech(g);
  },

  // Barra 5: suelo en losas; se iluminan de rojo todas menos una y luego estallan.
  startFloor(g) {
    const p = this.player, A = this.arena, R = A.r, n = KN.cellN, size = (R * 2) / n;
    this.puffAt(p.x, p.y, 'blue');
    p.x = A.x; p.y = A.y + size * 0.5; p.fear = 0;
    this.puffAt(p.x, p.y, 'blue');
    const cells = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = A.x - R + (i + 0.5) * size, y = A.y - R + (j + 0.5) * size;
      if (dist2(x, y, A.x, A.y) < (R - size * 0.2) ** 2) cells.push({ i, j, x, y, lit: false });
    }
    const near = cells.filter((c) => dist2(c.x, c.y, A.x, A.y) < (R * 0.62) ** 2 && !(c.i === (n >> 1) && c.j === (n >> 1)));
    const safe = pick(near);
    // Se iluminan primero las más lejanas a la segura: la zona libre se va cerrando sobre ella.
    const order = cells.filter((c) => c !== safe).map((c) => ({ c, k: Math.hypot(c.x - safe.x, c.y - safe.y) + rand(0, size * 1.6) })).sort((a, b) => b.k - a.k).map((o) => o.c);
    this.K.cells = { list: cells, safe, order, size, n, i: 0, t: 0, step: 'light', boom: 0 };
  },
  cellAt(x, y) {
    const C = this.K.cells, A = this.arena, R = A.r;
    const i = Math.floor((x - (A.x - R)) / C.size), j = Math.floor((y - (A.y - R)) / C.size);
    return C.list.find((c) => c.i === i && c.j === j) || null;
  },
  updateFloor(g, M, dt) {
    const C = this.K.cells, p = this.player;
    if (!C) return;
    C.t += dt;
    if (C.step === 'light') {
      const want = Math.floor((C.t / KN.lightT) * C.order.length);
      while (C.i < Math.min(want, C.order.length)) C.order[C.i++].lit = true;
      if (C.t >= KN.lightT) { C.step = 'hold'; C.t = 0; }
    } else if (C.step === 'hold') {
      if (C.t >= KN.holdT) {
        C.step = 'boom'; C.t = 0;
        this.shake = 16;
        for (const c of C.order) if (Math.random() < 0.5) this.fx('hellfire', c.x, c.y, C.size * 0.5, 0.6);
        const at = this.cellAt(p.x, p.y);
        if (!p.dead && at !== C.safe) this.killPlayer('El suelo ha estallado bajo tus pies');
      }
    } else if (C.t >= 0.9) this.knightEndMech(g);
  },

  // ---------- Animación ----------
  knightLook(g, now, moving) {
    const A = SPR.banim.caballero, t = this.elapsed, sc = this.A.sprScaleArt;
    const p = this.player, left = p.x < g.x;
    const M = g.km, base = { scale: sc, flip: left, hover: 9 + Math.sin(t * 2.1) * 4, rot: Math.sin(t * 1.3) * 0.015, sy: 1 + Math.sin(t * 2.6) * 0.015 };
    const loop = (set, fps) => ({ ...base, set, frame: Math.floor(t * fps) % set.frames.length });
    if (g.phase2 && A.hold) {
      if (M && M.kind === 'spin' && M.step === 'spin') return { ...loop(A.swing, 18), flip: Math.floor(t * 9) % 2 === 0, rot: 0 };
      const swing = g.swingAt !== undefined && t - g.swingAt < 0.35;
      const winding = M && (M.kind === 'combo' || M.kind === 'grab') && M.step === 'wind';
      if (swing || winding) {
        const n = A.swing.frames.length, k = swing ? (t - g.swingAt) / 0.35 : 0;
        return { ...base, set: A.swing, frame: swing ? Math.min(n - 1, 1 + Math.floor(k * (n - 1))) : 0, flip: Math.cos(g.aimA) < 0 };
      }
      if (M && M.kind === 'spin') return { ...base, set: A.swing, frame: 0 };
      return loop(A.hold, 8);
    }
    const casting = (M && (M.kind === 'drop' || M.kind === 'throw')) || (g.mech && g.mech.phase === 'run');
    if (casting && A.cast) {
      const n = A.cast.frames.length;
      return { ...base, set: A.cast, frame: n - 2 + (Math.floor(t * 8) % 2) };
    }
    if (moving || (g.mech && g.mech.phase === 'move')) return { ...loop(A.fly, 10), rot: (left ? -1 : 1) * 0.04 };
    return loop(A.idle, 8);
  },
  bladeLook(m) {
    const set = SPR.banim && SPR.banim.mandoble ? SPR.banim.mandoble.idle : SPR.mandoble;
    const sc = SPR.banim && SPR.banim.mandoble ? 3 : 6, t = this.elapsed;
    return { set, scale: sc, frame: Math.floor(t * 8) % set.frames.length, flip: false, hover: 30 + Math.sin(t * 3) * 6, rot: m.rot || 0, sy: 1 };
  },

  // ---------- Render ----------
  // Mandoble flotante (fuera del duelo de la barra 7). a: hacia dónde apunta la punta.
  drawBlade(ctx, x, y, a, now, alpha = 1) {
    const set = SPR.banim && SPR.banim.mandoble && SPR.banim.mandoble.idle;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Halo azul.
    ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(x, y, 0, x, y, 90);
    gg.addColorStop(0, 'rgba(60,150,255,0.32)'); gg.addColorStop(1, 'rgba(60,150,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(x - 90, y - 90, 180, 180);
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
    if (set) {
      const f = set.frames[Math.floor(now * 8) % set.frames.length], s = 3;
      ctx.drawImage(f, Math.round(-set.w * s / 2), Math.round(-set.h * s / 2), set.w * s, set.h * s);
    } else {
      ctx.fillStyle = '#9aa6c4'; ctx.fillRect(-6, -80, 12, 110);
      ctx.fillStyle = '#3aa0ff'; ctx.fillRect(-2, -76, 4, 100);
      ctx.fillStyle = '#232838'; ctx.fillRect(-20, 30, 40, 6); ctx.fillRect(-3, 36, 6, 30);
    }
    ctx.restore();
  },
  renderKnightUnder(ctx, g, now) {
    const p = this.player, K = this.K, A = this.arena;
    ctx.save();
    // Tinieblas: aviso de 2 s y luego oscuridad total en esa mitad.
    const D = K.dark;
    if (D) {
      ctx.save();
      ctx.beginPath(); ctx.arc(A.x, A.y, A.r + 16, 0, Math.PI * 2); ctx.clip();
      ctx.translate(A.x, A.y); ctx.rotate(D.a);
      if (!D.on) {
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(now * 12); ctx.fillStyle = '#ff2020';
        ctx.fillRect(0, -A.r - 20, A.r + 20, A.r * 2 + 40);
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5040'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(0, -A.r); ctx.lineTo(0, A.r); ctx.stroke(); ctx.setLineDash([]);
        // Cuenta atrás.
        ctx.globalAlpha = 1; ctx.strokeStyle = '#ffb0a0'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(A.r * 0.5, 0, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, D.t / KN.darkWarn)); ctx.stroke();
      }
      ctx.restore();
    }
    // Suelo en losas (barra 5).
    const C = K.cells;
    if (C) {
      ctx.save();
      ctx.beginPath(); ctx.arc(A.x, A.y, A.r + 4, 0, Math.PI * 2); ctx.clip();
      for (const c of C.list) {
        const x0 = c.x - C.size / 2, y0 = c.y - C.size / 2;
        if (C.step === 'boom') {
          ctx.globalAlpha = Math.max(0, 0.7 - C.t * 0.7); ctx.fillStyle = c === C.safe ? '#40ff70' : '#ff3020';
          ctx.fillRect(x0, y0, C.size, C.size);
        } else if (c.lit) {
          ctx.globalAlpha = (C.step === 'hold' ? 0.42 : 0.3) + 0.12 * Math.sin(now * (C.step === 'hold' ? 16 : 7) + c.i + c.j);
          ctx.fillStyle = '#ff2a20'; ctx.fillRect(x0 + 3, y0 + 3, C.size - 6, C.size - 6);
        }
        ctx.globalAlpha = 0.75; ctx.strokeStyle = '#05050c'; ctx.lineWidth = 5; ctx.strokeRect(x0, y0, C.size, C.size);
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#5a7ad0'; ctx.lineWidth = 1.5; ctx.strokeRect(x0 + 3, y0 + 3, C.size - 6, C.size - 6);
      }
      ctx.restore();
      if (C.step === 'hold') {
        const k = 1 - C.t / KN.holdT;
        ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5050'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(p.x, p.y - 70, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (g && g.hp > 0) {
      // Simón dice (barra 10): círculo seguro dividido en 3 franjas.
      const S = K.simon, M = g.mech;
      if (S && M && M.kind === 'franjas' && M.phase === 'run') this.renderSimonK(ctx, g, S, now);
      const km = g.km;
      ctx.fillStyle = 'rgba(255,40,30,0.2)'; ctx.strokeStyle = 'rgba(255,70,50,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      if (km && km.kind === 'vortex') {
        // Viento giratorio y el cono que va a golpear.
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(150,210,255,0.55)'; ctx.lineWidth = 3;
        for (let k = 0; k < 5; k++) {
          const a = now * 5 * km.dir + k * 1.26, rr = KN.vortexR * (0.45 + 0.11 * k);
          ctx.beginPath(); ctx.arc(g.x, g.y, rr, a, a + 0.9 * km.dir, km.dir < 0); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,70,50,0.6)'; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(g.x, g.y, KN.vortexR, 0, Math.PI * 2); ctx.stroke();
        const w = (Math.PI * 2) / KN.cones, k = km.t - km.start;
        for (let i = km.done; i < KN.cones; i++) {
          const hitAt = (i + 1) * KN.coneGap, left = hitAt - k;
          if (left > KN.coneTele) break;
          const a = km.a0 + km.dir * (i + 0.5) * w;
          ctx.globalAlpha = 0.5 + 0.5 * (1 - left / KN.coneTele);
          ctx.fillStyle = 'rgba(255,40,30,0.3)';
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, KN.vortexR, a - w / 2, a + w / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (km && km.kind === 'throw' && km.step === 'tele') {
        ctx.save(); ctx.translate(km.ox, km.oy + 40); ctx.rotate(km.a);
        ctx.fillStyle = 'rgba(255,40,30,0.28)';
        ctx.beginPath(); ctx.rect(0, -KN.throwW, KN.throwLen, KN.throwW * 2); ctx.fill(); ctx.stroke();
        // Flecha en la punta.
        ctx.fillStyle = 'rgba(255,90,60,0.8)';
        ctx.beginPath(); ctx.moveTo(KN.throwLen + 24, 0); ctx.lineTo(KN.throwLen - 6, -KN.throwW); ctx.lineTo(KN.throwLen - 6, KN.throwW); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (km && km.kind === 'combo' && km.step === 'wind') {
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, KN.comboR, g.aimA - KN.comboArc / 2, g.aimA + KN.comboArc / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (km && km.kind === 'grab' && km.step === 'wind') {
        ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, KN.grabR, g.aimA - KN.grabArc / 2, g.aimA + KN.grabArc / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (km && km.kind === 'spin') {
        ctx.globalAlpha = km.step === 'wind' ? 1 : 0.6;
        ctx.beginPath(); ctx.arc(g.x, g.y, KN.spinR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.setLineDash([]);
      // Marca de la caída del mandoble.
      const mk = K.mark;
      if (mk && km && km.kind === 'drop') {
        const tot = KN.dropFollow + KN.dropLock, k = Math.min(1, km.t / tot), locked = km.t >= KN.dropFollow;
        ctx.globalAlpha = 0.2 + 0.25 * k; ctx.fillStyle = '#ff2020';
        ctx.beginPath(); ctx.ellipse(mk.x, mk.y, KN.dropR, KN.dropR * 0.75, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.strokeStyle = locked ? '#ffd0c0' : '#ff5040'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(mk.x, mk.y, KN.dropR, KN.dropR * 0.75, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(mk.x, mk.y, KN.dropR * k, KN.dropR * 0.75 * k, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Telegrafías del mandoble en el duelo (barra 7).
      const s = g.mech && g.mech.kind === 'espada' && g.mech.blade;
      if (s && s.hp > 0) {
        ctx.fillStyle = 'rgba(255,40,30,0.2)'; ctx.strokeStyle = 'rgba(255,70,50,0.85)'; ctx.setLineDash([8, 6]);
        if (s.st === 'sweep') { ctx.beginPath(); ctx.arc(s.x, s.y, KN.bladeSweepR, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        else if (s.st === 'thrust') {
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.aimA);
          ctx.beginPath(); ctx.rect(0, -s.r - 16, KN.bladeThrust + s.r, (s.r + 16) * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        } else if (s.st === 'plunge') { ctx.beginPath(); ctx.ellipse(s.tx, s.ty, KN.bladePlungeR, KN.bladePlungeR * 0.75, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        ctx.setLineDash([]);
      }
    }
    // Inmovilizado: cadenas azules alrededor del jugador.
    if (K.grab && !p.dead) {
      ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(now * 20);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(p.x, p.y - 14 - k * 12, 22, 8, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },
  renderSimonK(ctx, g, S, now) {
    const A = this.arena, R0 = KN.safeR, w = (R0 * 2) / 3;
    ctx.save();
    // Fuera del círculo: viento cortante.
    ctx.globalAlpha = S.step === 'grace' ? 0.14 + 0.08 * Math.sin(now * 10) : 0.22;
    ctx.fillStyle = '#ff2020';
    ctx.beginPath(); ctx.rect(A.x - A.r - 20, A.y - A.r - 20, A.r * 2 + 40, A.r * 2 + 40); ctx.arc(A.x, A.y, R0, 0, Math.PI * 2, true); ctx.fill('evenodd');
    ctx.beginPath(); ctx.arc(A.x, A.y, R0, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#3a6aff'; ctx.fillRect(A.x - R0, A.y - R0, R0 * 2, R0 * 2);
    if (S.orient) {
      const rect = (i) => S.orient === 'v' ? [A.x - R0 + i * w, A.y - R0, w, R0 * 2] : [A.x - R0, A.y - R0 + i * w, R0 * 2, w];
      if (S.lit >= 0) { ctx.globalAlpha = 0.6; ctx.fillStyle = '#d8ecff'; ctx.fillRect(...rect(S.lit)); }
      if (S.flash) { ctx.globalAlpha = 0.55 * Math.min(1, S.flash.t / 0.3); ctx.fillStyle = S.flash.ok ? '#40ff70' : '#ff2020'; ctx.fillRect(...rect(S.flash.sec)); }
      ctx.globalAlpha = 0.85; ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 3;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath();
        if (S.orient === 'v') { ctx.moveTo(A.x - R0 + i * w, A.y - R0); ctx.lineTo(A.x - R0 + i * w, A.y + R0); }
        else { ctx.moveTo(A.x - R0, A.y - R0 + i * w); ctx.lineTo(A.x + R0, A.y - R0 + i * w); }
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#9ad8ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(A.x, A.y, R0, 0, Math.PI * 2); ctx.stroke();
    // Cuenta atrás del paso y pasos que faltan.
    if (S.step === 'play') {
      const k = Math.max(0, S.t / KN.simonStep);
      ctx.strokeStyle = k < 0.3 ? '#ff5050' : '#e0f0ff'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(A.x, A.y, R0 + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
    if (S.seq) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < S.seq.length; i++) {
        ctx.globalAlpha = S.step === 'play' && i < S.i ? 0.3 : S.step === 'show' && i >= S.i ? 0.3 : 1;
        ctx.fillRect(Math.round(A.x - (S.seq.length - 1) * 9 + i * 18) - 5, Math.round(A.y - R0 - 40), 10, 10);
      }
    }
    ctx.restore();
  },
  renderKnightOver(ctx, g, now) {
    const B = this.K.blade, M = g.mech;
    const duel = M && M.kind === 'espada' && M.fall <= 0;
    const hiddenFloor = M && M.kind === 'suelo';
    if (B.show && !g.phase2 && !duel && !hiddenFloor) this.drawBlade(ctx, B.x, B.y, B.a, now);
    else if (g.phase2 && g.km && g.km.kind === 'spin' && g.km.step === 'spin') {
      // Mandoble girando alrededor del jefe.
      for (let k = 0; k < 2; k++) {
        const a = now * 14 + k * Math.PI;
        this.drawBlade(ctx, g.x + Math.cos(a) * KN.spinR * 0.55, g.y - 30 + Math.sin(a) * KN.spinR * 0.4, a, now, k ? 0.45 : 1);
      }
    }
  },
  // Ceguera (barra 1): solo se ve un círculo pequeño alrededor del jugador. Las tinieblas tapan su mitad.
  renderKnightTop(ctx, now) {
    const K = this.K, A = this.arena, p = this.player;
    if (K.dark && K.dark.on) {
      ctx.save();
      ctx.beginPath(); ctx.arc(A.x, A.y, A.r + 30, 0, Math.PI * 2); ctx.clip();
      ctx.translate(A.x, A.y); ctx.rotate(K.dark.a);
      const gr = ctx.createLinearGradient(-20, 0, 60, 0);
      gr.addColorStop(0, 'rgba(2,3,8,0)'); gr.addColorStop(1, 'rgba(2,3,8,0.97)');
      ctx.fillStyle = gr; ctx.fillRect(-20, -A.r - 40, A.r + 80, A.r * 2 + 80);
      // Jirones de sombra en el borde.
      ctx.fillStyle = 'rgba(40,60,140,0.35)';
      for (let k = 0; k < 14; k++) {
        const y = -A.r + ((k * 97 + now * 30) % (A.r * 2)), x = 6 + Math.sin(now * 2 + k) * 10;
        ctx.fillRect(Math.round(x), Math.round(y), 10, 4);
      }
      ctx.restore();
    }
    if (K.blind && !p.dead) {
      const hole = KN.blindR + 8 * Math.sin(now * 2), big = 2400;
      const gr = ctx.createRadialGradient(p.x, p.y - 10, hole * 0.5, p.x, p.y - 10, hole);
      gr.addColorStop(0, 'rgba(2,3,8,0)'); gr.addColorStop(1, 'rgba(2,3,8,0.985)');
      ctx.fillStyle = gr;
      ctx.fillRect(p.x - big, p.y - big, big * 2, big * 2);
    }
  },
};
