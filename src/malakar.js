// Malakar, el Bufón del Caos: patrones y mecánicas propias. Se mezclan en la clase Assault (ver el final de
// src/assault.js), así que `this` es el combate del asalto. Su estado va en g.bm (ataque en curso) y this.J.
//
// Ataques normales:
//   - cartas: lluvia de cartas en cono hacia el jugador.
//   - pelotas: caen pelotas de circo por toda la arena.
//   - combo: cuatro bastonazos avanzando; el último es más amplio.
//   - finta: marca una acometida hacia el jugador, pero la hace su sombra; él sale por un costado y vuelve a marcar.
// Mecánicas: barra 7 sarcófago con puzzle, barra 5 nivel de plataformas (src/juguetes.js), barra 3 sierras y
// pelota, barra 1 horda de juguetes explosivos.
import { SPR, drawFx, makeCanvas, ctx2d } from './sprites.js';
import { ToyWorld } from './juguetes.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Tamaños y tiempos (las telegrafías usan los mismos valores que los golpes).
export const MK = {
  cardArc: 1.0, cardLen: 540, cardWind: 0.8, cardWaves: 4, cardGap: 0.17, cardN: 6, cardSpeed: 430,
  ballN: 18, ballR: 64, ballFall: 1.15, ballGap: 112,
  comboR: [175, 175, 175, 225], comboArc: [1.8, 1.8, 1.8, 2.7], comboWind: [0.6, 0.42, 0.42, 0.72], comboDmg: [1.2, 1.2, 1.2, 2.1], comboStep: 80,
  feintLen: 470, feintW: 48, feintWind: 0.75, feintFake: 0.32, feintWind2: 0.55, feintSide: 235, feintSpeed: 1050,
  puzzleTime: 22, puzzleFail: 0.6,
  sawR: 50, sawDist: 0.56, sawRise: 1.3, ridR: 58, rideMin: 165, rideMax: 340, rideRamp: 45, rideAcc: 330, stun: 3,
  toyMax: 7, toyEvery: 1.6, toyHp: 0.035, toyBoomR: 135, toyFuse: 1.15, toyNeed: 4,
};

export const BUFON_MSG = {
  sarcofago: (N) => `${N} te encierra en un sarcófago: ¡rompe el sello!`,
  plataformas: (N) => `${N} abre su caja de juguetes…`,
  sierras: (N) => `${N} se sube a su pelota. ¡Cuidado con las sierras!`,
  juguetes: (N) => `${N} se ríe en el centro y suelta a sus juguetes.`,
};

export const bufon = {
  // ---------- Estado ----------
  bufonInit(g) {
    g.bm = null; g.stunT = 0;
    this.J = { saws: [], booms: [], ghosts: [], trap: null, ride: null, art: null };
    this.puzzle = null; this.toy = null;
  },
  bufonReset() {
    if (!this.J) return;
    if (this.J.trap) this.player.vanish = 0;
    this.J.trap = null; this.J.ride = null; this.J.booms = []; this.J.saws = []; this.J.ghosts = [];
    this.puzzle = null; this.toy = null; this.props = [];
  },
  // Encerrado o convertido en juguete: ni camina, ni ataca, ni abre el portal.
  captive() { return !!(this.toy || (this.J && this.J.trap)); },

  // ---------- Bucle del jefe ----------
  updateBufon(g, dt, d) {
    const p = this.player, J = this.J;
    for (const s of J.ghosts) s.t -= dt;
    J.ghosts = J.ghosts.filter((s) => s.t > 0);
    if (g.mech) { this.updateBufonMech(g, dt); return; }
    this.updateSaws(g, dt);
    if (g.stunT > 0) { g.stunT -= dt; return; }
    if (g.bm) { this.updateBufonMove(g, dt); if (!g.bm) g.atkT = g.atkCd * (this.barsLeft() <= 3 ? 0.62 : 0.8); return; }
    if (g.atkT <= 0 && !p.dead) {
      // De lejos prefiere las cartas y la finta; de cerca, el combo.
      const moves = d > 260 ? ['cartas', 'cartas', 'pelotas', 'finta', 'finta'] : ['combo', 'combo', 'cartas', 'pelotas', 'finta'];
      let mv = pick(moves);
      if (mv === g.lastMove) mv = pick(moves.filter((m) => m !== mv));
      g.lastMove = mv;
      this.startBufonMove(g, mv);
      return;
    }
    const want = g.r + p.r + 45;
    if (d > want) {
      const spd = g.speed * (g.slow > 0 ? 0.6 : 1);
      this.move(g, ((p.x - g.x) / d) * spd * dt, ((p.y - g.y) / d) * spd * dt);
    }
  },
  startBufonMove(g, mv) {
    const p = this.player;
    g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
    if (mv === 'cartas') g.bm = { kind: mv, step: 'wind', t: MK.cardWind, n: MK.cardWaves };
    else if (mv === 'pelotas') g.bm = { kind: mv, step: 'wind', t: 0.7 };
    else if (mv === 'combo') g.bm = { kind: mv, step: 'wind', i: 0, t: MK.comboWind[0] };
    else if (mv === 'finta') g.bm = { kind: mv, step: 'mark', t: MK.feintWind };
  },
  updateBufonMove(g, dt) {
    const p = this.player, M = g.bm;
    M.t -= dt;
    if (M.kind === 'cartas') {
      if (M.step === 'wind') {
        if (M.t > 0.35) g.aimA = Math.atan2(p.y - g.y, p.x - g.x); // sigue al jugador y luego fija el cono
        if (M.t <= 0) { M.step = 'throw'; M.t = 0; g.swingAt = this.elapsed; }
      } else if (M.step === 'throw' && M.t <= 0) {
        M.t = MK.cardGap; M.n--;
        for (let i = 0; i < MK.cardN; i++) {
          const a = g.aimA + ((i + (M.n % 2 ? 0.5 : 0) + rand(-0.2, 0.2)) / (MK.cardN - 0.5) - 0.5) * MK.cardArc * 0.94, sp = MK.cardSpeed * rand(0.92, 1.08);
          this.projectiles.push({ x: g.x + Math.cos(a) * 40, y: g.y - 16 + Math.sin(a) * 40, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 10, dmg: g.dmg * 0.8, life: (MK.cardLen - 40) / sp, owner: 'enemy', src: g, color: '#f6ecd8', fx: 'carta' });
        }
        this.shake = Math.max(this.shake, 2);
        if (M.n <= 0) { M.step = 'end'; M.t = 0.35; }
      } else if (M.step === 'end' && M.t <= 0) g.bm = null;
    } else if (M.kind === 'pelotas') {
      if (M.t > 0) return;
      if (M.step === 'wind') { this.dropBalls(g); M.step = 'end'; M.t = 0.8; } else g.bm = null;
    } else if (M.kind === 'combo') {
      if (M.step === 'wind') {
        if (M.t > MK.comboWind[M.i] * 0.45) g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
        if (M.t > 0) return;
        const r = MK.comboR[M.i], arc = MK.comboArc[M.i];
        g.swingAt = this.elapsed; M.back = M.i % 2 === 1;
        this.fx('jslash', g.x, g.y - 20, r, 0.3, { a: g.aimA, flip: M.back, add: true });
        if (!p.dead && dist2(p.x, p.y, g.x, g.y) < (r + p.r) ** 2 && Math.abs(angDiff(Math.atan2(p.y - g.y, p.x - g.x), g.aimA)) < arc / 2) this.damagePlayer(g.dmg * MK.comboDmg[M.i], g, true);
        this.shake = Math.max(this.shake, M.i === 3 ? 9 : 4);
        if (M.i === 3) { this.shockAt(g.x + Math.cos(g.aimA) * 90, g.y + Math.sin(g.aimA) * 90, 90, 'red', 0.4); M.step = 'end'; M.t = 0.55; return; }
        // Avanza sin pasar de largo.
        const step = Math.min(MK.comboStep, Math.max(0, Math.hypot(p.x - g.x, p.y - g.y) - 75));
        this.move(g, Math.cos(g.aimA) * step, Math.sin(g.aimA) * step);
        M.i++; M.t = MK.comboWind[M.i];
      } else if (M.t <= 0) g.bm = null;
    } else if (M.kind === 'finta') this.updateFeint(g, M, dt);
  },
  // La primera marca es mentira: por ella corre su sombra. Él reaparece a un costado y marca la de verdad.
  updateFeint(g, M, dt) {
    const p = this.player;
    if (M.step === 'mark') {
      if (M.t > 0.3) g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      if (M.t > 0) return;
      this.J.ghosts.push({ x: g.x, y: g.y, a: g.aimA, t: MK.feintFake, max: MK.feintFake, len: MK.feintLen });
      this.puffAt(g.x, g.y - 20, 'red');
      g.hidden = true; M.step = 'fake'; M.t = MK.feintFake;
    } else if (M.step === 'fake') {
      if (M.t > 0) return;
      const s = Math.random() < 0.5 ? 1 : -1, at = (k) => this.clampIn(p.x + Math.cos(g.aimA + (k * Math.PI) / 2) * MK.feintSide, p.y + Math.sin(g.aimA + (k * Math.PI) / 2) * MK.feintSide, g.r);
      // Si ese costado cae contra el borde, sale por el otro.
      let q = at(s); const q2 = at(-s);
      if (dist2(q.x, q.y, p.x, p.y) < 150 ** 2 && dist2(q2.x, q2.y, p.x, p.y) > dist2(q.x, q.y, p.x, p.y)) q = q2;
      g.x = q.x; g.y = q.y; g.hidden = false;
      this.puffAt(g.x, g.y - 20, 'red');
      this.text(g.x, g.y - 190, '¡Ja, ja!', '#ff8a7a', 18);
      g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      M.step = 'mark2'; M.t = MK.feintWind2;
    } else if (M.step === 'mark2') {
      if (M.t > 0.25) g.aimA = Math.atan2(p.y - g.y, p.x - g.x);
      if (M.t > 0) return;
      M.step = 'dash'; M.t = MK.feintLen / MK.feintSpeed; M.hit = false;
      this.shake = Math.max(this.shake, 5);
    } else if (M.step === 'dash') {
      this.move(g, Math.cos(g.aimA) * MK.feintSpeed * dt, Math.sin(g.aimA) * MK.feintSpeed * dt);
      if (Math.random() < 0.7) this.fx('streak_red', g.x - Math.cos(g.aimA) * 60, g.y - 16 - Math.sin(g.aimA) * 60, 70, 0.28, { a: g.aimA, add: true, alpha: 0.8 });
      if (!M.hit && !p.dead && dist2(p.x, p.y, g.x, g.y) < (MK.feintW + p.r) ** 2) { M.hit = true; this.damagePlayer(g.dmg * 2, g, true); }
      if (M.t <= 0) { M.step = 'end'; M.t = 0.55; }
    } else if (M.t <= 0) g.bm = null;
  },
  dropBalls(g) {
    const p = this.player, A = this.arena, spots = [{ x: p.x, y: p.y }];
    for (let k = 0; k < 400 && spots.length < MK.ballN; k++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (A.r - 40), q = { x: A.x + Math.cos(a) * d, y: A.y + Math.sin(a) * d };
      if (spots.every((s) => dist2(s.x, s.y, q.x, q.y) > MK.ballGap ** 2)) spots.push(q);
    }
    spots.forEach((s, i) => {
      const t = MK.ballFall + (i % 6) * 0.13;
      this.hazards.push({ owner: 'enemy', x: s.x, y: s.y, r: MK.ballR, t, max: t, dmg: g.dmg * 1.8, color: '#ff6a2a', kind: 'blast', fx: 'hellfire', ball: true });
    });
  },

  // ---------- Mecánicas ----------
  startBufonMech(g, kind) {
    const p = this.player, A = this.arena;
    g.mech = { kind, phase: 'move', t: 0 };
    g.invuln = true; g.windup = 0; g.bm = null; g.hidden = false; g.stunT = 0;
    this.gate = null; this.shake = 8;
    this.hazards = this.hazards.filter((h) => h.owner === 'player');
    this.projectiles = this.projectiles.filter((pr) => pr.owner === 'player');
    this.onMessage(BUFON_MSG[kind](this.A.name), '#ff9a8a');
    if (kind === 'sierras') {
      // La pelota sale debajo de él, esté donde esté.
      g.mech.phase = 'run';
      this.J.ride = { t: 0, vx: 0, vy: 0, roll: 0, hitT: 0 };
      this.raiseSaws(g);
      return;
    }
    // Las demás empiezan en el centro.
    this.puffAt(g.x, g.y - 20, 'red');
    g.x = A.x; g.y = A.y;
    this.puffAt(g.x, g.y - 20, 'red');
    this.shockAt(g.x, g.y, 160, 'red');
    g.mech.phase = 'run';
    if (kind === 'sarcofago' || kind === 'plataformas') { p.charge = null; p.leap = null; p.laserCast = null; p.laserCharge = 0; p.spins = null; p.rooted = 0; p.fear = 0; p.moving = false; }
    if (kind === 'sarcofago') {
      this.J.trap = { t: 0 };
      this.puffAt(p.x, p.y, 'violet');
      this.newPuzzle();
    } else if (kind === 'plataformas') {
      this.J.trap = { t: 0, box: true }; // la caja lo atrapa un momento antes de cambiar de mundo
      this.puffAt(p.x, p.y, 'violet');
    } else if (kind === 'juguetes') { g.mech.spawnT = 0.6; g.mech.hits = 0; g.mech.n = 0; }
  },
  bufonEndMech(g) {
    const kind = g.mech && g.mech.kind;
    g.mech = null; g.invuln = false; g.hidden = false; g.atkT = 1.4;
    if (kind === 'sierras') {
      // Cae de la pelota: un rato en el suelo, a merced del jugador.
      this.J.ride = null; g.stunT = MK.stun;
      this.onMessage(`¡${this.A.name} cae de su pelota!`, '#ffd23a');
    } else this.onMessage(`${this.A.name} vuelve a ser vulnerable`, '#ffd23a');
  },
  updateBufonMech(g, dt) {
    const M = g.mech;
    M.t += dt;
    if (M.kind === 'sarcofago') this.updatePuzzle(g, dt);
    else if (M.kind === 'plataformas') {
      if (M.t > 1.5 && this.J.trap) this.enterToy();
    } else if (M.kind === 'sierras') this.updateRide(g, dt);
    else if (M.kind === 'juguetes') this.updateToys(g, M, dt);
  },
  releasePlayer() {
    const p = this.player;
    this.J.trap = null; this.puzzle = null;
    p.vanish = 0; p.invuln = 1.5;
    this.puffAt(p.x, p.y, 'violet');
    this.shockAt(p.x, p.y, 70, 'violet', 0.4);
  },

  // ---------- Barra 7: puzzle del sarcófago ----------
  // Una carta partida en 9 piezas giradas. turns: cuartos de vuelta de cada una; resuelta con todas en 0.
  newPuzzle() {
    const turns = Array.from({ length: 9 }, () => 1 + ((Math.random() * 3) | 0));
    // Dos o tres piezas ya están bien, para que sea rápido.
    for (let k = 0; k < 3; k++) turns[(Math.random() * 9) | 0] = 0;
    this.puzzle = { turns, sel: 4, t: MK.puzzleTime, max: MK.puzzleTime, done: 0 };
  },
  turnPiece(i) {
    const P = this.puzzle;
    if (!P || P.done || !(i >= 0 && i < 9)) return;
    P.sel = i; P.turns[i] = (P.turns[i] + 1) % 4;
    if (P.turns.every((t) => t === 0)) P.done = 0.55;
  },
  // Teclado: flechas o WASD eligen pieza; Espacio, E o Intro la giran.
  puzzleKey(k) {
    const P = this.puzzle;
    if (!P) return;
    const dx = k === 'a' || k === 'arrowleft' ? -1 : k === 'd' || k === 'arrowright' ? 1 : 0, dy = k === 'w' || k === 'arrowup' ? -1 : k === 's' || k === 'arrowdown' ? 1 : 0;
    if (dx || dy) P.sel = ((P.sel % 3) + dx + 3) % 3 + 3 * (((Math.floor(P.sel / 3) + dy) + 3) % 3);
    else if (k === ' ' || k === 'e' || k === 'enter') this.turnPiece(P.sel);
  },
  updatePuzzle(g, dt) {
    const P = this.puzzle, p = this.player;
    if (!P || p.dead) return;
    if (P.done) {
      P.done -= dt;
      if (P.done <= 0) { this.releasePlayer(); this.bufonEndMech(g); }
      return;
    }
    P.t -= dt;
    if (P.t > 0) return;
    // Se acabó el tiempo: el sarcófago aprieta y hay que empezar otro sello.
    this.fx('hellfire', p.x, p.y - 10, 70, 0.5);
    this.trueDamage(p.maxHp * MK.puzzleFail, 'El sarcófago se ha cerrado para siempre');
    if (!p.dead) { this.newPuzzle(); this.onMessage('El sarcófago aprieta: ¡otro sello!', '#ff6a5a'); }
  },

  // ---------- Barra 5: mundo de juguete ----------
  enterToy() {
    this.J.trap = null; this.player.vanish = 0;
    this.toy = new ToyWorld();
  },
  updateToy(dt) {
    const toy = this.toy, g = this.boss, p = this.player, A = this.arena;
    toy.update(dt, this.input);
    if (!toy.result) return;
    this.toy = null;
    const q = this.clampIn(A.x, A.y + 230, 30);
    p.x = q.x; p.y = q.y; this.camX = p.x; this.camY = p.y;
    if (toy.result === 'dead') { this.killPlayer('Los juguetes te han hecho pedazos'); return; }
    this.releasePlayer();
    this.bufonEndMech(g);
  },

  // ---------- Barra 3: sierras y pelota ----------
  raiseSaws(g) {
    const A = this.arena, p = this.player;
    // De varios giros posibles, el que deja las sierras más lejos de los dos.
    let best = null, bd = -1;
    for (let k = 0; k < 24; k++) {
      const a0 = Math.random() * Math.PI * 2, pts = [0, 1, 2].map((i) => ({ x: A.x + Math.cos(a0 + (i * Math.PI * 2) / 3) * A.r * MK.sawDist, y: A.y + Math.sin(a0 + (i * Math.PI * 2) / 3) * A.r * MK.sawDist }));
      const d = Math.min(...pts.map((s) => Math.min(dist2(s.x, s.y, p.x, p.y), dist2(s.x, s.y, g.x, g.y))));
      if (d > bd) { bd = d; best = pts; }
    }
    this.J.saws = best.map((s) => ({ ...s, r: MK.sawR, t: 0, tick: 0, out: 0 }));
  },
  updateSaws(g, dt) {
    const p = this.player;
    for (const s of this.J.saws) {
      s.t += dt; s.tick -= dt;
      if (s.out) { s.out += dt; continue; } // se hunden al terminar
      if (s.t < MK.sawRise || p.dead || s.tick > 0 || dist2(p.x, p.y, s.x, s.y) > (s.r + p.r) ** 2) continue;
      s.tick = 0.5;
      this.damagePlayer(g.dmg * 1.5, null);
      this.puffAt(p.x, p.y, 'red', 0.3);
    }
    this.J.saws = this.J.saws.filter((s) => s.out < 0.6);
  },
  updateRide(g, dt) {
    const p = this.player, R = this.J.ride;
    this.updateSaws(g, dt);
    if (p.dead) return;
    R.t += dt; R.hitT -= dt;
    if (R.t < MK.sawRise) return; // se monta mientras salen las sierras
    // Rueda hacia el jugador con inercia, cada vez más deprisa.
    const dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1, top = Math.min(MK.rideMax, MK.rideMin + ((MK.rideMax - MK.rideMin) * R.t) / MK.rideRamp);
    const ax = (dx / d) * top - R.vx, ay = (dy / d) * top - R.vy, al = Math.hypot(ax, ay) || 1, st = Math.min(al, MK.rideAcc * dt);
    R.vx += (ax / al) * st; R.vy += (ay / al) * st;
    const x0 = g.x, y0 = g.y;
    this.move(g, R.vx * dt, R.vy * dt);
    // Contra el borde pierde el impulso que no pudo usar.
    if (dt > 0) { R.vx = R.vx * 0.5 + ((g.x - x0) / dt) * 0.5; R.vy = R.vy * 0.5 + ((g.y - y0) / dt) * 0.5; }
    R.roll += (g.x - x0) / MK.ridR + Math.abs(g.y - y0) / MK.ridR;
    if (R.hitT <= 0 && d < MK.ridR + p.r) {
      R.hitT = 0.7;
      this.damagePlayer(g.dmg * 1.9, g, true);
      this.shake = Math.max(this.shake, 6);
    }
    const saw = this.J.saws.find((s) => !s.out && s.t >= MK.sawRise && dist2(s.x, s.y, g.x, g.y) < (s.r + MK.ridR * 0.7) ** 2);
    if (!saw) return;
    this.shake = 14;
    this.fx('hellfire', g.x, g.y, 110, 0.6); this.shockAt(g.x, g.y, 150, 'red', 0.5);
    this.text(g.x, g.y - 120, '¡Pum!', '#ffe0a0', 26);
    // Sale despedido lejos de la sierra para que no la tape.
    const a = Math.atan2(g.y - saw.y, g.x - saw.x), q = this.clampIn(saw.x + Math.cos(a) * 140, saw.y + Math.sin(a) * 140, g.r);
    g.x = q.x; g.y = q.y;
    for (const s of this.J.saws) s.out = 0.01;
    this.bufonEndMech(g);
  },

  // ---------- Barra 1: horda de juguetes ----------
  updateToys(g, M, dt) {
    const A = this.arena, p = this.player;
    M.spawnT -= dt;
    if (M.spawnT <= 0 && !p.dead) {
      M.spawnT = M.n < 3 ? 0.4 : MK.toyEvery;
      if (this.monsters.filter((m) => m.role === 'juguete').length < MK.toyMax) {
        const a = Math.random() * Math.PI * 2, box = M.n++ % 3 === 2;
        const m = this.spawnMonster('grunt', { x: A.x + Math.cos(a) * A.r * 0.93, y: A.y + Math.sin(a) * A.r * 0.93 }, { name: box ? 'Caja sorpresa' : 'Soldado de plomo' });
        Object.assign(m, { role: 'juguete', spr: box ? 'caja' : 'soldado', estilo: null, r: 18, xp: 0, progress: 0, aggro: true, speed: box ? 165 : 190, color: '#d84440' });
        m.hp = m.maxHp = g.bar * MK.toyHp;
        m.dmg = g.dmg * 0.5;
        this.puffAt(m.x, m.y, 'red', 0.4);
      }
    }
    for (const b of this.J.booms) {
      b.t -= dt;
      if (b.t > 0) continue;
      b.dead = true;
      this.fx('hellfire', b.x, b.y, b.r, 0.55); this.shake = Math.max(this.shake, 9);
      if (!p.dead && dist2(p.x, p.y, b.x, b.y) < (b.r + p.r * 0.5) ** 2) this.damagePlayer(g.dmg * 2.2, null);
      if (dist2(g.x, g.y, b.x, b.y) >= (b.r + g.r) ** 2 || p.dead) continue;
      M.hits++;
      g.flash = 0.12; g.hitT = 0.15;
      const dmg = g.bar / MK.toyNeed;
      this.text(g.x, g.y - 150, `-${Math.round(dmg).toLocaleString('es')}`, '#ffd23a', 20);
      g.hp = g.bar * Math.max(0, 1 - M.hits / MK.toyNeed);
      if (M.hits >= MK.toyNeed) { g.hp = 0; g.mech = null; g.invuln = false; this.J.booms = []; this.killMonster(g); return; }
      this.onMessage(`${this.A.name} se tambalea (${M.hits} de ${MK.toyNeed})`, '#ffd23a');
    }
    this.J.booms = this.J.booms.filter((b) => !b.dead);
  },
  toyDown(m) {
    this.J.booms.push({ x: m.x, y: m.y, r: MK.toyBoomR, t: MK.toyFuse, spr: m.spr, flip: this.player.x < m.x });
  },

  // ---------- Animación ----------
  bufonLook(g, now, moving) {
    const A = SPR.banim.malakar, t = this.elapsed, sc = this.A.sprScaleArt, M = g.bm, kind = g.mech && g.mech.kind;
    const base = { scale: sc, flip: this.player.x < g.x, rot: Math.sin(t * 1.3) * 0.012, sy: 1 + Math.sin(t * 2.6) * 0.014 };
    const loop = (set, fps, extra = {}) => ({ ...base, set, frame: Math.floor(t * fps) % set.frames.length, ...extra });
    if (this.J.ride) {
      const up = Math.min(1, this.J.ride.t / 0.5);
      return loop(A.ball, 12, { hover: up * (MK.ridR * 2 - 22) + Math.sin(t * 9) * 2, rot: Math.max(-0.2, Math.min(0.2, this.J.ride.vx / 1500)) });
    }
    if (g.stunT > 0) return loop(A.fall, 5, { rot: 0 });
    const face = { flip: Math.cos(g.aimA || 0) < 0 };
    if (M && M.kind === 'combo') {
      const set = M.i % 2 ? A.swing2 : A.swing, since = t - (g.swingAt ?? -9);
      if (since < 0.2) return { ...base, ...face, set: M.back ? A.swing2 : A.swing, frame: Math.min(4, 1 + Math.floor((since / 0.2) * 3)) };
      if (M.step === 'end') return { ...base, ...face, set: A.swing2, frame: 4 };
      return { ...base, ...face, set, frame: 0 };
    }
    if (M && M.kind === 'finta') return M.step === 'end' ? loop(A.idle, 8, face) : loop(A.charge, M.step === 'dash' ? 18 : 7, { ...face, rot: M.step === 'dash' ? 0.06 * (face.flip ? -1 : 1) : 0 });
    if (M && M.kind === 'cartas' && M.step === 'throw') return { ...base, ...face, set: A.swing, frame: 2 + (Math.floor(t * 12) % 2) };
    if ((M && M.step === 'wind') || (kind && kind !== 'sierras')) return { ...base, set: A.cast, frame: 2 + (Math.floor(t * 8) % 2), sy: 1 + Math.sin(t * 11) * 0.02, hover: kind ? Math.abs(Math.sin(t * 5)) * 8 : 0 };
    if (moving) g.walkAt = t;
    if (g.walkAt !== undefined && t - g.walkAt < 0.25) return loop(A.walk, 10);
    return loop(A.idle, 8);
  },

  // ---------- Render ----------
  // Pista de circo: suelo a cuadros, barrera a rayas y público en sombra. Se pinta una vez a 4 px por punto.
  circusFloor() {
    if (this.J.art) return this.J.art;
    const A = this.arena, K = 4, R = A.r / K, n = Math.ceil(R + 34) * 2, c = makeCanvas(n, n), g = ctx2d(c), im = g.createImageData(n, n), m = n / 2;
    const h = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - m, dy = y + 0.5 - m, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + Math.PI, i = (y * n + x) * 4, z = h(x, y);
      let q;
      if (d < R) {
        const tx = Math.floor((dx + 500) / 11), ty = Math.floor((dy + 500) / 11), dark = (tx + ty) % 2, ex = (dx + 500) % 11, ey = (dy + 500) % 11;
        q = dark ? [34, 26, 42] : [66, 54, 72];
        const s = (h(tx, ty) - 0.5) * 9 + (z > 0.93 ? -9 : 0) + (ex < 1 || ey < 1 ? -10 : ex > 9.9 || ey > 9.9 ? 4 : 0);
        q = q.map((v) => v + s);
        // Aro rojo y estrella dorada gastados en el centro.
        if (Math.abs(d - R * 0.62) < 1.6 || Math.abs(d - R * 0.3) < 1) q = q.map((v, k) => v * 0.55 + [150, 40, 46][k] * 0.45);
        const pt = Math.abs(((((a + Math.PI / 2) / (Math.PI * 2)) * 5) % 1) - 0.5) * 2, star = R * 0.28 * (0.42 + 0.58 * pt ** 1.6);
        if (d < star) q = q.map((v, k) => v * 0.6 + [190, 140, 50][k] * 0.4);
        if (d > R - 14) q = q.map((v) => v * (1 - ((d - R + 14) / 14) * 0.5));
      } else if (d < R + 6) {
        const s = Math.floor((a / (Math.PI * 2)) * 72) % 2;
        q = d < R + 1 ? [13, 9, 16] : d < R + 2 ? [224, 172, 56] : d > R + 5 ? [70, 40, 16] : s ? [150, 34, 44] : [206, 192, 168];
      } else {
        // Gradas: cabezas en sombra por filas, cada vez más oscuras.
        const row = Math.floor((d - R - 6) / 7), f = Math.max(0, 1 - (d - R - 6) / 26), cols = Math.floor(((R + 8 + row * 7) * Math.PI * 2) / 7), u = (a / (Math.PI * 2)) * cols + row * 0.5, id = Math.floor(u), ux = (u - id - 0.5) * 7, uy = (d - R - 6) % 7 - 3.2;
        q = [26, 14, 24];
        if (ux * ux + uy * uy < 6.5) { const tone = h(id, row + 9); q = tone < 0.33 ? [78, 34, 44] : tone < 0.66 ? [52, 40, 66] : [84, 62, 58]; }
        q = q.map((v) => v * f);
      }
      im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return (this.J.art = { c, n, K });
  },
  renderCircus(ctx, camX, camY, W, H) {
    const A = this.arena, F = this.circusFloor(), s = F.n * F.K;
    ctx.fillStyle = '#060409'; ctx.fillRect(camX - 10, camY - 10, W + 20, H + 20);
    ctx.drawImage(F.c, A.x - s / 2, A.y - s / 2, s, s);
    return [];
  },
  renderBufonUnder(ctx, g, now) {
    const J = this.J, p = this.player;
    // Lo que tiene volumen se ordena con las criaturas (ver renderProp).
    this.props = [];
    for (const s of J.saws) this.props.push({ prop: 'sierra', x: s.x, y: s.y, s });
    if (J.trap && !p.dead) { p.vanish = 0.2; this.props.push({ prop: J.trap.box ? 'caja' : 'sarcofago', x: p.x, y: p.y + 1 }); }
    if (J.ride && g) this.props.push({ prop: 'pelota', x: g.x, y: g.y - 0.5, ride: J.ride });
    ctx.save();
    for (const s of J.saws) {
      if (s.t >= MK.sawRise) continue;
      const k = s.t / MK.sawRise;
      ctx.fillStyle = `rgba(255,40,30,${0.15 + 0.2 * k})`; ctx.strokeStyle = 'rgba(255,70,50,0.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }
    // Juguetes a punto de estallar: el área que dañará a los dos.
    for (const b of J.booms) {
      const k = 1 - b.t / MK.toyFuse;
      ctx.fillStyle = 'rgba(255,120,30,0.16)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,60,30,0.24)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * k, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffb040'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      this.props.push({ prop: 'bomba', x: b.x, y: b.y, b });
    }
    const M = g && g.hp > 0 && g.bm;
    if (M) {
      ctx.fillStyle = 'rgba(255,40,30,0.2)'; ctx.strokeStyle = 'rgba(255,70,50,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      const cone = (r, arc) => { ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, r, g.aimA - arc / 2, g.aimA + arc / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); };
      if (M.kind === 'cartas' && M.step !== 'end') cone(MK.cardLen, MK.cardArc);
      else if (M.kind === 'combo' && M.step === 'wind') cone(MK.comboR[M.i], MK.comboArc[M.i]);
      else if (M.kind === 'finta' && (M.step === 'mark' || M.step === 'mark2')) {
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.aimA);
        const L = MK.feintLen + 20, w = MK.feintW;
        ctx.beginPath(); ctx.rect(0, -w, L, w * 2); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,90,60,0.8)';
        ctx.beginPath(); ctx.moveTo(L + 26, 0); ctx.lineTo(L - 4, -w); ctx.lineTo(L - 4, w); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  },
  renderProp(ctx, o) {
    const now = this.elapsed;
    if (o.prop === 'sierra') {
      const s = o.s, k = s.out ? Math.max(0, 1 - s.out / 0.5) : Math.max(0, Math.min(1, (s.t - MK.sawRise + 0.35) / 0.35));
      if (k <= 0) return;
      // Ranura en el suelo y disco vertical, hundido un tercio.
      this.shadow(ctx, s.x, s.y + 6, s.r * 1.05);
      const h = s.r * 1.75 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(s.x - 90, s.y - 160, 180, 170); ctx.clip();
      if (!drawFx(ctx, 'sierra', Math.floor(now * 40) % 4, s.x, s.y + 8 + s.r - h, (s.r * 2.2) / 60)) { ctx.fillStyle = '#ccd4e4'; ctx.beginPath(); ctx.arc(s.x, s.y + 8 + s.r - h, s.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = '#ffd070'; for (let i = 0; i < 4; i++) { const u = (now * 4 + i * 0.27) % 1; ctx.fillRect(s.x + (i % 2 ? 1 : -1) * (s.r * 0.8 + u * 26), s.y + 4 - Math.sin(u * 3) * 26, 4, 4); }
    } else if (o.prop === 'pelota') {
      const up = Math.min(1, o.ride.t / 0.4), r = MK.ridR * up;
      this.shadow(ctx, o.x, o.y + 22, r * 1.05);
      const fr = (((Math.floor((o.ride.roll / (Math.PI / 2)) * 8) % 8) + 8) % 8);
      if (!drawFx(ctx, 'pelotaza', fr, o.x, o.y + 26 - r, (r * 2) / 48)) { ctx.fillStyle = '#d84440'; ctx.beginPath(); ctx.arc(o.x, o.y + 26 - r, r, 0, Math.PI * 2); ctx.fill(); }
    } else if (o.prop === 'sarcofago') {
      this.shadow(ctx, o.x, o.y + 14, 40);
      const P = this.puzzle, j = P && P.t < 6 ? Math.sin(now * 45) * 3 : Math.sin(now * 20) * (now % 1 < 0.25 ? 2 : 0);
      if (!drawFx(ctx, 'sarcofago', Math.floor(now * 4) % 2, o.x + j, o.y - 62, 2)) { ctx.fillStyle = '#7e1a26'; ctx.fillRect(o.x - 40, o.y - 140, 80, 155); }
    } else if (o.prop === 'caja') {
      this.shadow(ctx, o.x, o.y + 14, 34);
      const A = SPR.banim && SPR.banim.caja;
      if (A) this.drawSprite(ctx, A.idle, Math.floor(now * 14) % A.idle.frames.length, o.x, o.y + 18, 3, false); else { ctx.fillStyle = '#b02a32'; ctx.fillRect(o.x - 34, o.y - 50, 68, 66); }
    } else if (o.prop === 'bomba') {
      const b = o.b, A = SPR.banim && SPR.banim[b.spr], on = Math.floor(b.t * 14) % 2;
      this.shadow(ctx, b.x, b.y + 8, 20);
      if (A) this.drawSprite(ctx, A.idle, 0, b.x, b.y + 14, 2, b.flip, on ? 'white' : null, 1, 0.8);
    }
  },
  renderBufonOver(ctx, g, now) {
    const J = this.J;
    // Pelotas que caen sobre las marcas.
    for (const h of this.hazards) {
      if (!h.ball || h.t <= 0) continue;
      const k = Math.min(1, h.t / 0.55), y = h.y - 20 - k * 620;
      if (k >= 1) continue;
      if (SPR.fx && SPR.fx.flame) for (let i = 1; i < 4; i++) drawFx(ctx, 'flame', Math.floor(now * 14 + i) % SPR.fx.flame.frames.length, h.x, y - 16 - i * 18, 4 - i * 0.7);
      if (!drawFx(ctx, 'pelota', Math.floor(now * 14 + h.x) % 6, h.x, y, 2.4)) { ctx.fillStyle = '#d84440'; ctx.beginPath(); ctx.arc(h.x, y, 24, 0, Math.PI * 2); ctx.fill(); }
    }
    // Sombra de la finta: corre por la marca falsa y se deshace.
    const A = SPR.banim && SPR.banim.malakar;
    if (A) for (const s of J.ghosts) {
      const k = 1 - s.t / s.max;
      ctx.save(); ctx.globalAlpha = 0.55 * (1 - k * 0.7);
      this.drawSprite(ctx, A.charge, Math.floor(now * 18) % A.charge.frames.length, s.x + Math.cos(s.a) * s.len * k, s.y + Math.sin(s.a) * s.len * k + 26, this.A.sprScaleArt, Math.cos(s.a) < 0, 'ice');
      ctx.restore();
    }
    // Estrellas al caer de la pelota.
    if (g.stunT > 0) for (let i = 0; i < 4; i++) {
      const a = now * 4 + (i * Math.PI) / 2, x = g.x + Math.cos(a) * 46, y = g.y - 150 + Math.sin(a) * 14;
      ctx.fillStyle = '#0d0910'; ctx.fillRect(x - 6, y - 3, 12, 6); ctx.fillRect(x - 3, y - 6, 6, 12); ctx.fillStyle = '#ffe07a'; ctx.fillRect(x - 4, y - 2, 8, 4); ctx.fillRect(x - 2, y - 4, 4, 8);
    }
  },
};

// Carta del puzzle (60x60): marco con palos en las esquinas y la cara de Malakar. Cada pieza mide 20.
let cardURL = null;
export function puzzleArt() {
  if (cardURL) return cardURL;
  const n = 60, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = n;
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  box(0, 0, n, n, '#0d0910'); box(1, 1, n - 2, n - 2, '#d8a030'); box(3, 3, n - 6, n - 6, '#0d0910'); box(4, 4, n - 8, n - 8, '#e0d2ba');
  // Rayos del fondo.
  for (let y = 4; y < n - 4; y++) for (let x = 4; x < n - 4; x++) if (Math.floor(((Math.atan2(y - 32, x - 30) + Math.PI) / (Math.PI * 2)) * 16) % 2) box(x, y, 1, 1, '#c8a890');
  const A = SPR.banim && SPR.banim.malakar;
  if (A) g.drawImage(A.idle.frames[0], 40, 8, 50, 46, 6, 8, 50, 46);
  else { box(16, 16, 28, 30, '#ece2cc'); box(20, 24, 7, 5, '#b52c36'); box(33, 24, 7, 5, '#b52c36'); box(27, 30, 6, 6, '#d8504c'); box(20, 39, 20, 4, '#651220'); }
  // Un rombo en cada esquina, de dos colores para que también orienten la pieza.
  for (const [x, y, col] of [[9, 9, '#b52c36'], [50, 9, '#33295c'], [9, 50, '#33295c'], [50, 50, '#b52c36']]) for (let k = -4; k <= 4; k++) box(x + k, y - (4 - Math.abs(k)), 1, 2 * (4 - Math.abs(k)) + 1, col);
  const url = c.toDataURL();
  if (A) cardURL = url;
  return url;
}
