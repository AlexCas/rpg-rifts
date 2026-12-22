// Efectos del Necromancer hechos en código con Codixel: pozo de almas, mano esquelética, estallido de huesos,
// medialuna espectral, sombras del teletransporte y destello de vida. fx trae las herramientas de build-art.mjs.
import { brush, ik, lerp, TAU } from './mobs/comun.mjs';

const B = { b0: '#5e543e', b1: '#988c6a', b2: '#cfc49c', b3: '#f2ebce', k: '#0c0a10' };

export function efectosNecro(P, hex, { ramp, fieldFrame, burst, crescent, polish }) {
  const NECRO = ramp(['#04120f', '#0c3a32', '#1c7a60', '#40d090', '#a0ffd0', '#f0fff8']);
  const UMBRA = ramp(['#06040c', '#120c20', '#241a3c', '#40305e', '#6a5490']);
  const fbm = (x, y, o, s) => P.fbm(x, y, o, s), ease = P.ease, clamp = P.clamp;
  const out = {};

  // Pozo visto en 3/4: fondo negro, espiral de almas que gira y borde de luz irregular.
  // Cuadros 0-3: se abre; 4-9: bucle.
  function pit(R) {
    const W = R * 2 + 6, H = Math.round(R * 1.16) + 10, fr = [];
    for (let i = 0; i < 10; i++) {
      const open = i < 4 ? ease.out((i + 1) / 4) : 1, rot = (i < 4 ? 0 : ((i - 4) / 6)) * TAU / 3, r = R * open;
      const b = fieldFrame(W, H, (dx, dy) => {
        const y = dy / 0.54, d = Math.hypot(dx, y), a = Math.atan2(y, dx);
        const edge = r * (0.86 + 0.13 * fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + 4, 2, 41));
        if (d > edge + 1) return 0;
        const rim = 1 - Math.abs(d - edge * 0.93) / (2.2 + edge * 0.05);
        const arm = ((a * 3 + d * 0.32 + rot * 3) / TAU % 1 + 1) % 1; // tres brazos en espiral
        const swirl = Math.pow(1 - Math.abs(arm - 0.5) * 2, 3) * 0.62 * clamp(d / edge * 1.3);
        return Math.max(rim * 0.92, swirl, 0.05);
      }, NECRO, { dither: 0.35 });
      // Gotas y llamitas que suben del borde.
      const rnd = P.rng(77);
      for (let k = 0; k < 12; k++) {
        const a = rnd() * TAU, u = ((i < 4 ? i / 6 : (i - 4) / 6) + rnd()) % 1, x = W / 2 + Math.cos(a) * r * 0.86, y = H / 2 + Math.sin(a) * r * 0.46 - u * 7;
        b.line(x, y, x, y - 2 * (1 - u), NECRO[u < 0.5 ? 4 : 3], 1);
      }
      fr.push(b);
    }
    return fr;
  }
  out.pit = pit(30);

  // Mano esquelética: brota del pozo, abre los dedos, se cierra de golpe y se hunde.
  // rise: cuánto asoma (0..1); curl: cierre de los dedos (0 abiertos, 1 puño).
  function hand(rise, curl, tilt = 0) {
    const W = 48, H = 62, g = brush(P, hex, W, H), G = H - 5, y0 = (1 - rise) * 52;
    const wrist = [24 + tilt * 3, G - 24 + y0], elbow = [22, G + 6 + y0];
    // Cúbito y radio.
    g.line([elbow[0] - 2.5, elbow[1]], [wrist[0] - 3, wrist[1]], B.b1, 3); g.line([elbow[0] + 3.5, elbow[1]], [wrist[0] + 3, wrist[1]], B.b2, 3);
    g.line([elbow[0] - 3, elbow[1]], [wrist[0] - 3.5, wrist[1]], B.b2); g.line([elbow[0] + 0.6, elbow[1]], [wrist[0] - 0.2, wrist[1] + 2], B.k, 2);
    g.blob(wrist[0], wrist[1], 4.6, B.b1, 0.7); g.blob(wrist[0] - 1, wrist[1] - 0.8, 3.4, B.b2, 0.6);
    // Metacarpos y dedos de tres falanges; el pulgar va aparte.
    const palm = [wrist[0] + tilt, wrist[1] - 9];
    [[-0.62, 12.5, 0], [-0.22, 15.5, 1], [0.16, 15, 2], [0.52, 12, 3]].forEach(([an, len, k]) => {
      const base = [palm[0] + (k - 1.5) * 3.9, palm[1] + Math.abs(k - 1.4) * 1.2];
      g.line([wrist[0] + (k - 1.5) * 1.8, wrist[1] - 1], base, k % 2 ? B.b1 : B.b2, 3);
      let p = base, a = an * (1 - curl * 0.6) + tilt * 0.3;
      for (let s = 0; s < 3; s++) {
        const l = len * [0.42, 0.33, 0.25][s], q = [p[0] + Math.sin(a) * l, p[1] - Math.cos(a) * l * (s ? 1 : 1 - curl * 0.35)];
        g.line(p, q, s === 1 ? B.b2 : B.b1, s < 2 ? 2 : 1);
        g.line([p[0] - 0.6, p[1]], [q[0] - 0.6, q[1]], B.b3);
        g.blob(p[0], p[1], 1.7, B.b3);
        p = q; a += curl * 1.25 + 0.12;
      }
      g.px(p[0], p[1], B.b3);
    });
    const th = [wrist[0] - 4, wrist[1] - 2], ta = -1.15 + curl * 1.5, t1 = [th[0] + Math.sin(ta) * 7, th[1] - Math.cos(ta) * 7], t2 = [t1[0] + Math.sin(ta + 0.5 + curl) * 6, t1[1] - Math.cos(ta + 0.5 + curl) * 6];
    g.line(th, t1, B.b2, 2); g.line(t1, t2, B.b1, 2); g.blob(t1[0], t1[1], 1.6, B.b3);
    // Lo que queda bajo el suelo no se ve; luz verde del pozo desde abajo.
    const b = g.b;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!(b.px[i] >>> 24)) continue;
      if (y > G - Math.abs(x - 24) * 0.12) b.px[i] = 0;
      else if (y > G - 13 && P.bt(x, y) < (y - G + 13) / 15) b.px[i] = P.col(P.mix(P.unpack(b.px[i]), NECRO[3], 0.6));
    }
    const o = polish(b, { lit: [40, 80, 70], rim: 0.15 });
    return o;
  }
  // Salpicadura del pozo alrededor de la muñeca.
  function splash(b, u, seed = 5) {
    const rnd = P.rng(seed), cx = 24, cy = b.h - 6;
    for (let k = 0; k < 22; k++) {
      const a = -Math.PI * (0.12 + 0.76 * rnd()), v = 14 + rnd() * 20, x = cx + Math.cos(a) * v * u * 1.1, y = cy + Math.sin(a) * v * u * 1.6 + 34 * u * u;
      if (y < cy + 3 && u < 1) b.line(x, y, x - Math.cos(a) * 2, y - Math.sin(a) * 2, NECRO[u < 0.4 ? 5 : u < 0.7 ? 4 : 3], u < 0.35 ? 2 : 1);
    }
    return b;
  }
  out.bonehand = [[0.42, 0.5, 0.15], [0.86, 0.12, 0.3], [1, 0, 0.42], [1, 0.05, 0.6], [1, 0.42, 0.85], [0.97, 0.85, 0], [0.9, 1, 0], [0.62, 1, 0], [0.3, 1, 0]]
    .map(([r, c, s], i) => { const h = hand(r, c, [0, 0.2, 0.3, 0.2, 0, -0.2, -0.1, 0, 0][i]); return s ? splash(h, s) : h; });

  // Estallido de huesos: fogonazo verde y huesos que salen girando.
  const bone = (b, x, y, a, l, c) => {
    const d = [Math.cos(a) * l, Math.sin(a) * l], n = [-Math.sin(a) * 1.1, Math.cos(a) * 1.1];
    b.line(x - d[0], y - d[1], x + d[0], y + d[1], hex(B.k), 3); b.line(x - d[0], y - d[1], x + d[0], y + d[1], hex(c), 1);
    for (const s of [-1, 1]) for (const k of [-1, 1]) b.pset(x + d[0] * s + n[0] * k, y + d[1] * s + n[1] * k, hex(B.b3));
  };
  out.boneburst = burst(36, 9, NECRO, { seed: 61, tongues: 1, hollow: 0.8 }).map((b, i) => {
    const u = (i + 1) / 9, rnd = P.rng(19), c = b.w / 2;
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * TAU + rnd() * 0.5, d = (10 + rnd() * 26) * ease.out(u), s = rnd() * 6;
      if (u < 0.75 + rnd() * 0.25) bone(b, c + Math.cos(a) * d, c + Math.sin(a) * d * 0.85 + 7 * u * u, s + u * 7, k % 3 ? 2.4 : 3.4, k % 2 ? B.b2 : B.b3);
    }
    return b;
  });

  // Siega: medialuna ancha del tajo y la que sale volando.
  out.nreap = crescent(42, 7, NECRO, 2.1, { thick: 0.3, seed: 15 });
  out.nreap_wide = crescent(42, 7, NECRO, 2.9, { thick: 0.3, seed: 15 });
  out.nspin = crescent(46, 8, NECRO, 6.1, { thick: 0.3, seed: 16 });
  out.nwave = [0, 1, 2, 3].map((i) => fieldFrame(22, 34, (dx, dy) => {
    const x = dx + 11, d = Math.hypot(x, dy), t = 1 - Math.abs(d - 14.5) / (4.6 * (1 - Math.abs(dy) / 18));
    if (x < 0 || t <= 0 || Math.abs(dy) > 16) return 0;
    return Math.sqrt(t) * (0.75 + 0.5 * fbm(dy * 0.3 + i * 1.3, dx * 0.3 - i, 2, 8)) + (d > 14.5 ? 0.12 : -0.1);
  }, NECRO, { cut: 0.2 }));

  // Teletransporte: columna de sombra que se traga al Necromancer, con jirones y dos ojos que se apagan.
  // El juego la usa al derecho en el origen (se hunde) y al revés en el destino (brota).
  out.shade = Array.from({ length: 8 }, (_, i) => {
    const u = i / 7, W = 40, H = 44;
    const b = fieldFrame(W, H, (dx, dy, x, y) => {
      const h = (H - 5 - y) / (H - 8); // 0 en el suelo, 1 arriba
      if (h < 0) { const d = Math.hypot(dx / 17, (y - H + 5) / 5); return d < 1 - u * 0.5 ? 0.5 * (1 - d) + 0.1 : 0; }
      const top = 1 - 0.95 * ease.quad(u), wob = Math.sin(h * 7 + u * 9) * (1 + u * 3);
      const wide = (9 - 4 * h) * (1 + 0.5 * u) + (h < 0.15 ? 7 * (1 - h / 0.15) : 0);
      const n = fbm(x * 0.2 + u, y * 0.16 + u * 4, 3, 27);
      if (h > top * (0.75 + 0.5 * n)) return 0;
      return (1 - Math.abs(dx + wob) / wide) * 0.9 + (n - 0.5) * 1.1;
    }, UMBRA, { cut: 0.08, fade: 1 - 0.55 * u });
    if (u < 0.6) for (const x of [1, 5]) { const y = 12 + u * 26; b.rect(W / 2 + x, y, W / 2 + x + 2, y + 1.5, NECRO[u < 0.35 ? 4 : 3]); }
    return b;
  });

  // Vida robada: cruz verde que vuela hacia el jugador.
  out.lifemote = [0, 1, 2, 1].map((k) => {
    const g = brush(P, hex, 11, 11);
    g.blob(5.5, 5.5, 3.4 + k * 0.6, '#0c3a32');
    g.rect(4, 2, 7, 9, '#40d090'); g.rect(2, 4, 9, 7, '#40d090');
    g.rect(5, 3, 6, 8, k ? '#f0fff8' : '#a0ffd0'); g.rect(3, 5, 8, 6, k ? '#f0fff8' : '#a0ffd0');
    return g.b;
  });
  return out;
}

// Siluetas del paso por las sombras: el cuadro de carrera en violeta casi negro que se deshace; los ojos quedan.
export function siluetas(P, hex, frame) {
  const eye = new Set(['#7dffc0', '#e0fff0'].map((c) => P.col(hex(c))));
  return [0, 1, 2, 3].map((i) => {
    const o = new P.Buf(frame.w, frame.h);
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const c = frame.px[y * o.w + x];
      if (!(c >>> 24)) continue;
      const n = P.fbm(x * 0.28 + i * 0.7, y * 0.2, 3, 5);
      if (n < 0.28 + i * 0.1) continue;
      const head = y < o.h * 0.5 && x > o.w * 0.42;
      o.px[y * o.w + x] = head && eye.has(c) ? P.col(hex('#7dffc0')) : P.col(hex(n > 0.62 ? '#40305e' : n > 0.48 ? '#241a3c' : '#120c20'));
    }
    return o;
  });
}
