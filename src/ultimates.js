// Ultimates: la habilidad de la ranura 6 (F), una por clase, con un enfriamiento fijo de 1 minuto. Se mezcla en la
// clase Rift (ver el final de src/rift.js), así que `this` es la grieta, el asalto o un nodo del Atlas. En la Horda
// no se usan. Lo que queda en el suelo (astro, espada, torreta y árbol) son peligros del jugador con `ult`.
import { SPR, drawFx, CLASS_SCALE } from './sprites.js';

const dist2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;
const TAU = Math.PI * 2;

// coef: daño en veces el daño del arma.
export const UL = {
  astro: { range: 450, r: 300, delay: 1.5, coef: 26, burn: 5, burnCoef: 1.2 },
  espada: { back: 30, delay: 0.35, r: 190, life: 8, coef: 10, stun: 2, guard: 0.4, wave: 1.2 },
  torreta: { range: 160, r: 480, life: 12, every: 0.25, coef: 0.7, rocketEvery: 3, rocketR: 95, rocketCoef: 4 },
  avatar: { life: 10, delay: 0.12, coef: 1.2, reach: 2.2, arc: 2.6 },
  noche: { life: 10, max: 16, every: 1 }, // max: esqueletos de la noche a la vez
  arbol: { range: 200, delay: 0.4, r: 230, life: 10, every: 1, coef: 3, slow: 1.2, heal: 0.03 },
};
// Color de cada una, para el suelo, los mensajes y el aviso de tiempo.
export const ULT_COLOR = { astro: '#ff8a3a', espada: '#ffd070', torreta: '#ffb040', avatar: '#ffe080', noche: '#46e09c', arbol: '#4df08c' };

export const ultimates = {
  castUltimate(id, aim) {
    const p = this.player, U = UL[id];
    p.castT = 0.25; p.atkMax = p.atkAnim = 0.3; p.special = false;
    this.onMessage(`¡${this.C.skills[6].name}!`, ULT_COLOR[id]);
    const put = (x, y, delay, life) => this.hazards.push({ owner: 'player', ult: id, x, y, r: U.r, t: delay, max: delay, life, full: life, tick: 0, color: ULT_COLOR[id] });
    if (id === 'astro') { const q = this.aimPoint(aim, U.range); put(q.x, q.y, U.delay, U.burn); }
    else if (id === 'espada') { put(p.x, this.wallAt(p.x, p.y - U.back) ? p.y : p.y - U.back, U.delay, U.life); } // detrás, para no taparlo
    else if (id === 'arbol') { const q = this.aimPoint(aim, U.range, true); put(q.x, q.y, U.delay, U.life); }
    else if (id === 'torreta') {
      const q = this.aimPoint(aim, U.range, true);
      put(q.x, q.y, 0, U.life);
      Object.assign(this.hazards[this.hazards.length - 1], { a: p.facing, rocketT: 0.8, recoil: 0 });
      this.fx('dust', q.x, q.y + 4, 44, 0.4);
    } else if (id === 'avatar') {
      p.avatarT = U.life; p.avatarHits = [];
      this.fx('holy', p.x, p.y, 110, 0.6);
      this.shake = Math.max(this.shake, 6);
    } else if (id === 'noche') {
      p.nightT = U.life; p.nightTick = 0.4;
      this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 260, t: 0.6, max: 0.6, color: ULT_COLOR.noche });
      this.shake = Math.max(this.shake, 6);
    }
  },

  // Ultimate en curso, para el aviso de tiempo: { name, t, color } o null.
  ultActive() {
    const p = this.player, h = this.hazards.find((o) => o.ult && o.t <= 0), t = h ? h.life : Math.max(p.avatarT || 0, p.nightT || 0);
    return t > 0 && !p.dead ? { name: this.C.skills[6].name, t, color: ULT_COLOR[h ? h.ult : p.avatarT > 0 ? 'avatar' : 'noche'] } : null;
  },

  // La zona empieza: cae el astro, se clava la espada o brota el árbol.
  ultErupt(h) {
    const U = UL[h.ult];
    if (h.ult === 'astro') {
      this.playerBlast(h.x, h.y, h.r, U.coef, h.color, true);
      this.fx('astroboom', h.x, h.y, h.r * 1.1, 0.75);
      this.fx('dust', h.x, h.y, h.r * 1.25, 0.9, { alpha: 0.35 });
      this.shake = Math.max(this.shake, 18);
    } else if (h.ult === 'espada') {
      this.areaHit(h.x, h.y, h.r, U.coef, 220, (m) => this.daze(m, U.stun));
      this.fx('dust', h.x, h.y, h.r, 0.6, { alpha: 0.5 });
      this.fx('holy', h.x, h.y, h.r * 0.7, 0.5);
      this.shake = Math.max(this.shake, 12);
    } else if (h.ult === 'arbol') {
      this.fx('hojas', h.x, h.y - 40, 110, 0.7);
      this.groundFx('grieta', h.x, h.y, 2.4, 1);
      this.shake = Math.max(this.shake, 8);
    }
  },

  // Cada fotograma mientras dura.
  ultHazard(h, dt) {
    const p = this.player, U = UL[h.ult];
    h.tick -= dt;
    if (h.ult === 'astro') {
      if (h.tick > 0) return;
      h.tick += 0.5;
      for (const m of this.monsters) if (dist2(m.x, m.y, h.x, h.y) < (h.r + m.r) ** 2) this.burn(m, this.rollDamage(U.burnCoef, m, true).amount, 1);
    } else if (h.ult === 'torreta') {
      h.recoil = Math.max(0, h.recoil - dt); h.rocketT -= dt;
      const m = this.nearestFrom(h, U.r);
      if (!m) { h.tick = Math.max(h.tick, 0); return; }
      h.a = Math.atan2(m.y - h.y, m.x - h.x);
      const shot = (o) => this.projectiles.push({ x: h.x + Math.cos(h.a) * 30, y: h.y - 20 + Math.sin(h.a) * 24, owner: 'player', pierce: false, hit: new Set(), kind: 'proj', ...o });
      // La boca queda por encima del suelo: apunta desde ahí para no pasar por encima de la criatura.
      const a = Math.atan2(m.y - (h.y - 20 + Math.sin(h.a) * 24), m.x - (h.x + Math.cos(h.a) * 30));
      if (h.rocketT <= 0) {
        h.rocketT = U.rocketEvery; h.recoil = 0.12;
        shot({ vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, r: 9, coef: 0, life: 1.3, color: '#ff8a3a', rocket: true });
      }
      if (h.tick <= 0) {
        h.tick = U.every; h.recoil = 0.12;
        shot({ vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, r: 5, coef: U.coef, life: 0.65, color: '#ffd040', fx: 'bullet' });
      }
    } else if (h.ult === 'arbol') {
      // Cura mientras el Druida está cerca.
      if (!p.dead && dist2(p.x, p.y, h.x, h.y) < h.r * h.r) {
        this.necroHeal(U.heal * dt);
        h.moteT = (h.moteT || 0) - dt;
        if (h.moteT <= 0 && p.hp < p.maxHp) { h.moteT = 0.5; this.effects.push({ kind: 'lifemote', x: h.x, y: h.y - 60, t: 0.6, max: 0.6, bend: Math.random() * 80 - 40 }); }
      }
      if (h.tick > 0) return;
      h.tick += U.every;
      let n = 0;
      for (const m of this.monsters) {
        if (m.hp <= 0 || dist2(m.x, m.y, h.x, h.y) > (h.r + m.r) ** 2) continue;
        if (n++ < 10) this.fx('latigo', m.x, m.y + m.r * 0.6, 42, 0.5, { dy: -36 });
        this.damageMonster(m, this.rollDamage(U.coef, m, true), { kb: 30, from: h });
        m.slow = Math.max(m.slow, U.slow);
      }
      if (n) this.shake = Math.max(this.shake, 3);
    }
  },
  ultHazardEnd(h) {
    if (h.ult === 'espada') this.fx('holy', h.x, h.y - 20, 60, 0.4);
    else if (h.ult === 'torreta') this.fx('fire', h.x, h.y - 10, 40, 0.4);
    else if (h.ult === 'arbol') this.fx('hojas', h.x, h.y - 60, 110, 0.6);
  },
  // Cohete de la torreta: estalla al chocar o al acabar su vuelo.
  rocketBoom(pr) {
    const U = UL.torreta;
    this.playerBlast(pr.x, pr.y, U.rocketR, U.rocketCoef, '#ff8a3a', true, 0, 'fire');
    this.shake = Math.max(this.shake, 4);
  },

  // Dentro del círculo de la Espada del Juramento.
  inOath() {
    const p = this.player;
    return this.cls === 'centinela' && this.hazards.some((h) => h.ult === 'espada' && h.t <= 0 && h.life > 0 && dist2(p.x, p.y, h.x, h.y) < h.r * h.r);
  },

  // Avatar de Luz: repite el puño un instante después, con más alcance.
  avatarFist(a, coef) {
    const p = this.player;
    if (p.avatarT > 0) p.avatarHits.push({ t: UL.avatar.delay, a, coef });
  },
  updateUltimate(dt) {
    const p = this.player;
    if (this.state === 'complete' || p.dead) { p.avatarT = p.nightT = 0; return; }
    if (p.avatarT > 0) {
      p.avatarT -= dt; p.avatarAtk = Math.max(0, (p.avatarAtk || 0) - dt);
      const U = UL.avatar, due = [];
      p.avatarHits = p.avatarHits.filter((q) => (q.t -= dt) > 0 || !due.push(q));
      for (const q of due) {
        const range = this.fistRange() * U.reach;
        p.avatarAtk = 0.26;
        this.effects.push({ kind: 'slash', x: p.x, y: p.y - 8, a: q.a, arc: U.arc * 0.85, r: range, t: 0.2, max: 0.2, dir: 1, color: '#ffe6a0' });
        this.fx('holy', p.x + Math.cos(q.a) * range * 0.65, p.y - 8 + Math.sin(q.a) * range * 0.65, 46, 0.3);
        this.using(6, () => { for (const m of this.inCone(range, U.arc, q.a)) this.damageMonster(m, this.rollDamage(q.coef * U.coef, m, true, 'melee'), { kb: 150, from: p }); });
        this.shake = Math.max(this.shake, 3);
      }
      if (p.avatarT <= 0) this.fx('holy', p.x, p.y - 30, 80, 0.5);
    }
    if (p.nightT > 0) {
      p.nightT -= dt; p.nightTick -= dt;
      // Contra un jefe no hay muertes que aprovechar: brota un esqueleto por segundo.
      if (p.nightTick <= 0) {
        p.nightTick += UL.noche.every;
        if (this.guardian && this.guardian.hp > 0) { const q = this.scatter(p, 70); this.nightBone(q.x, q.y); }
      }
    }
    this.monsters = this.monsters.filter((m) => m.hp > 0);
  },
  // Noche de los Muertos: lo que muere se levanta. Estos esqueletos no ocupan sitio en el grupo de 6.
  nightKill(m) { if (this.player.nightT > 0 && !m.fixed && !m.guardian) this.nightBone(m.x, m.y); },
  nightBone(x, y) {
    if (this.minions.filter((s) => s.night).length < UL.noche.max) this.addBone(x, y, { night: true });
  },

  // ---------- Dibujo ----------
  renderUltGround(ctx, h, now) {
    const c = h.color;
    if (h.t > 0) {
      // Aviso: círculo que se llena.
      const k = 1 - h.t / h.max;
      ctx.globalAlpha = 0.85; ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -now * 40;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.22; ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * k, 0, TAU); ctx.fill();
      return;
    }
    const fade = Math.min(1, h.life / 0.5);
    if (h.ult === 'astro') {
      ctx.globalAlpha = 0.45 * fade; ctx.fillStyle = '#2a0c08';
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.95, 0, TAU); ctx.fill();
      ctx.globalAlpha = (0.2 + 0.05 * Math.sin(now * 7)) * fade; ctx.fillStyle = '#ff5a20';
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.9, 0, TAU); ctx.fill();
      ctx.globalAlpha = fade;
      for (let i = 0; i < 34; i++) {
        const a = i * 2.39996, d = h.r * 0.9 * Math.sqrt((i + 0.5) / 34);
        drawFx(ctx, 'flame', Math.floor(now * 12 + i * 2) % 6, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d - 16, 2.5);
      }
      return;
    }
    if (h.ult === 'torreta') { this.shadow(ctx, h.x, h.y + 6, 26); return; }
    // Espada y árbol: círculo de runas del tamaño real de la zona.
    const oath = h.ult === 'espada', n = oath ? 16 : 20;
    ctx.globalAlpha = 0.13 * fade; ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.75 * fade; ctx.strokeStyle = c; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.84, 0, TAU); ctx.stroke();
    ctx.fillStyle = oath ? '#fff0b0' : '#b8ffd0';
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + now * (oath ? 0.4 : -0.25), x = Math.round(h.x + Math.cos(a) * h.r * 0.92), y = Math.round(h.y + Math.sin(a) * h.r * 0.92);
      if (k % 2) { ctx.fillRect(x - 2, y - 6, 4, 12); ctx.fillRect(x - 5, y - 2, 10, 3); } else ctx.fillRect(x - 3, y - 3, 6, 6);
    }
  },
  // Astro cayendo: por encima de todo. La sombra crece debajo mientras baja.
  renderUltSky(ctx, now) {
    for (const h of this.hazards) {
      if (h.ult !== 'astro' || h.t <= 0) continue;
      const k = (1 - h.t / h.max) ** 2, s = 4;
      if (!drawFx(ctx, 'astro', Math.floor(now * 14) % 4, h.x - 300 * (1 - k), h.y - 60 - 760 * (1 - k), s)) {
        ctx.fillStyle = '#ff8a2a'; ctx.beginPath(); ctx.arc(h.x - 300 * (1 - k), h.y - 60 - 760 * (1 - k), 70, 0, TAU); ctx.fill();
      }
    }
  },
  // Espada, torreta y árbol: se ordenan por profundidad con las criaturas.
  renderUltBody(ctx, h, now) {
    ctx.save();
    const put = (name, frame, x, y, s, flip = false) => { const set = SPR.fx && SPR.fx[name]; if (set) this.drawSprite(ctx, set, Math.min(set.frames.length - 1, frame), x, y, s, flip); return !!set; };
    if (h.ult === 'espada') {
      const up = h.t > 0 ? (h.t / h.max) ** 2 * 420 : 0;
      ctx.globalAlpha = h.t > 0 ? 1 : Math.min(1, h.life / 0.4);
      if (!put('juramento', h.t > 0 ? 0 : Math.floor(now * 7) % 4, h.x, h.y + 10 - up, 2)) { ctx.fillStyle = '#e8e0c0'; ctx.fillRect(h.x - 7, h.y - 110 - up, 14, 116); }
    } else if (h.ult === 'arbol') {
      const age = h.full - h.life;
      // 0-3 brota, 4-9 se mece; al acabar se recoge al revés.
      const fr = h.t > 0 ? 0 : age < 0.36 ? Math.floor(age / 0.09) : h.life < 0.32 ? Math.max(0, Math.floor(h.life / 0.08)) : 4 + Math.floor(now * 7) % 6;
      // Se transparenta si el jugador queda detrás.
      if (this.player.y < h.y && this.player.y > h.y - 230 && Math.abs(this.player.x - h.x) < 100) ctx.globalAlpha = 0.55;
      if (h.t <= 0 && !put('ancestral', fr, h.x, h.y + 16, 2)) { ctx.fillStyle = '#5e4226'; ctx.fillRect(h.x - 14, h.y - 150, 28, 160); }
    } else if (h.ult === 'torreta') {
      const blink = h.life < 2 && Math.sin(now * 24) < 0, k = Math.min(1, (h.full - h.life) / 0.25);
      ctx.globalAlpha = blink ? 0.6 : 1;
      if (!put('torreta', Math.floor(now * 6) % 4, h.x, h.y + 12 - (1 - k) * 90, 2)) { ctx.fillStyle = '#5a5670'; ctx.fillRect(h.x - 16, h.y - 26, 32, 36); }
      // Cañón: gira hacia el objetivo y retrocede al disparar.
      const flip = Math.cos(h.a) < 0, back = h.recoil > 0 ? 5 : 0;
      ctx.translate(Math.round(h.x), Math.round(h.y - 24 - (1 - k) * 90));
      ctx.rotate(h.a); if (flip) ctx.scale(1, -1);
      drawFx(ctx, 'canon', h.recoil > 0.05 ? 1 : 0, 14 - back, 0, 2);
    }
    ctx.restore();
  },
  // Cohete en vuelo.
  renderRocket(ctx, pr, now) {
    ctx.save();
    ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
    if (!drawFx(ctx, 'cohete', Math.floor(now * 16) % 3, 0, 0, 2)) { ctx.fillStyle = pr.color; ctx.fillRect(-9, -4, 18, 8); }
    ctx.restore();
  },
  // Gigante de luz detrás del Monje.
  renderAvatar(ctx, now) {
    const p = this.player, F = SPR.fx;
    if (!(p.avatarT > 0) || !F || !F.avatar) return;
    const hit = p.avatarAtk > 0, set = hit ? F.avatar_golpe : F.avatar, n = set.frames.length;
    const fr = hit ? Math.floor((1 - p.avatarAtk / 0.26) * n) : Math.floor(now * 6) % n;
    ctx.save();
    ctx.globalAlpha = 0.2; ctx.fillStyle = '#ffd060';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 62, 24, 0, 0, TAU); ctx.fill();
    const life = Math.min(1, p.avatarT / 0.6, (UL.avatar.life - p.avatarT) / 0.3 + 0.2);
    ctx.globalAlpha = (0.55 + 0.07 * Math.sin(now * 5)) * life * (p.avatarT < 2 ? 0.75 + 0.25 * Math.sin(now * 18) : 1);
    this.drawSprite(ctx, set, Math.max(0, Math.min(n - 1, fr)), p.x + (hit ? Math.cos(p.facing) * 14 : 0), p.y + 22, CLASS_SCALE * 2.5, Math.cos(p.facing) < 0);
    ctx.restore();
  },
  // Noche de los Muertos: niebla verde y ánimas que suben alrededor del Necromancer.
  renderNight(ctx, now) {
    const p = this.player;
    if (!(p.nightT > 0)) return;
    const k = Math.min(1, p.nightT / 0.8, (UL.noche.life - p.nightT) / 0.5);
    ctx.save();
    const g = ctx.createRadialGradient(p.x, p.y, 60, p.x, p.y, 420);
    g.addColorStop(0, 'rgba(70,224,156,0.20)'); g.addColorStop(0.55, 'rgba(16,80,64,0.30)'); g.addColorStop(1, 'rgba(4,24,20,0)');
    ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(p.x - 420, p.y - 420, 840, 840);
    for (let i = 0; i < 26; i++) {
      const u = (now * 0.45 + i * 0.381) % 1, a = i * 2.39996, d = 60 + 300 * Math.sqrt(((i * 0.618) % 1));
      ctx.globalAlpha = k * Math.sin(u * Math.PI) * 0.9; ctx.fillStyle = i % 3 ? '#46e09c' : '#d0ffe8';
      const s = i % 4 ? 3 : 5;
      ctx.fillRect(Math.round(p.x + Math.cos(a) * d + Math.sin(now * 2 + i) * 6), Math.round(p.y + Math.sin(a) * d * 0.8 - u * 70), s, s * 2);
    }
    ctx.restore();
  },
};
