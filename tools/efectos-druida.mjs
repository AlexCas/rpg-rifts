// Efectos del Druida hechos en código con Codixel: espina de savia, raíces, pozo del bosque y sus espíritus,
// zarpazos, mordida, aliento y púas de hielo, grieta del pisotón, piedra filosa y hojas de la transformación.
// fx trae las herramientas de build-art.mjs.
import { brush, lerp, TAU } from './mobs/comun.mjs';

export function efectosDruida(P, hex, { ramp, fieldFrame, burst, crescent, orb, polish }) {
  const SAP = ramp(['#06200f', '#0f5a2e', '#1fa858', '#4df08c', '#b8ffd0', '#f4fff8']);
  const FROST = ramp(['#0e1a3a', '#1f4a8a', '#3a8ad0', '#7ad0f0', '#c8f4ff', '#ffffff']);
  const fbm = (x, y, o, s) => P.fbm(x, y, o, s), ease = P.ease, clamp = P.clamp, out = {};

  out.savia = orb(5, 4, SAP.slice(1));
  out.saviahit = burst(12, 5, SAP, { seed: 71, tongues: 1, hollow: 0.6 });
  out.wispburst = burst(34, 8, SAP, { seed: 73, tongues: 1.1, hollow: 0.85 });

  // Raíces: zarcillos que brotan en un anillo aplastado, se enroscan hacia dentro y se hunden.
  // Cuadros 0-3: brotan; 4-9: bucle.
  const RT = { r0: '#1c120c', r1: '#3a2617', r2: '#5e4226', r3: '#86653a', l1: '#2c7a34', l2: '#5cc04a', l3: '#b0f070' };
  const roots = (grow, t) => {
    const W = 104, H = 84, g = brush(P, hex, W, H), cx = W / 2, cy = 54, rnd = P.rng(91), list = [];
    const glow = fieldFrame(W, H, (dx, dy) => {
      const d = Math.hypot(dx / 48, (dy - 12) / 27);
      return d > 1 ? 0 : (1 - d) * 0.35 + 0.28 * Math.max(0, fbm(dx * 0.08 + t * 0.2, dy * 0.12, 2, 44) - 0.35);
    }, SAP.slice(0, 3), { cut: 0.12, alpha: [0.35, 0.45, 0.5] });
    g.b.px.set(glow.px);
    for (let k = 0; k < 17; k++) {
      const a = (k / 17) * TAU + rnd() * 0.3, d = 0.35 + 0.6 * rnd(), h = (13 + rnd() * 17) * grow;
      list.push({ x: cx + Math.cos(a) * 44 * d, y: cy + Math.sin(a) * 23 * d, h, s: Math.cos(a) > 0 ? -1 : 1, ph: rnd() * TAU, w: 2.1 + rnd() * 1.2 });
    }
    list.sort((p, q) => p.y - q.y);
    for (const r of list) {
      // Raíz rastrera hacia el centro.
      g.tube([[r.x, r.y], [lerp(r.x, cx, 0.35 * grow), lerp(r.y, cy, 0.35 * grow) + 2], [lerp(r.x, cx, 0.7 * grow), lerp(r.y, cy, 0.7 * grow)]], 1.4, 0.6, RT.r1);
      const sw = Math.sin(t + r.ph) * 1.8, pts = [[r.x, r.y]];
      for (let i = 1; i <= 6; i++) { const u = i / 6, c = u * u * 7 * r.s; pts.push([r.x + c + Math.sin(u * 5 + r.ph) * 1.6 + sw * u, r.y - r.h * (u - 0.35 * u * u * u)]); }
      g.tube(pts, r.w + 0.8, 0.9, RT.r0); g.tube(pts, r.w, 0.5, RT.r2);
      for (let i = 1; i < 6; i++) g.line([pts[i - 1][0] - 0.8, pts[i - 1][1]], [pts[i][0] - 0.8, pts[i][1]], RT.r3);
      if (grow > 0.6) for (const i of [2, 4]) {
        const p = pts[i], e = i % 4 ? 1 : -1;
        g.poly([[p[0], p[1]], [p[0] + 3 * e, p[1] - 2.6], [p[0] + 5 * e, p[1] - 1.4], [p[0] + 2.6 * e, p[1] + 0.6]], RT.l1);
        g.line(p, [p[0] + 4 * e, p[1] - 1.6], i === 2 ? RT.l2 : RT.l3);
      }
    }
    for (let k = 0; k < 9; k++) { const u = (t / TAU + rnd()) % 1, x = cx + (rnd() - 0.5) * 80; g.px(x, cy + 8 - u * 38, u < 0.5 ? '#b8ffd0' : '#4df08c'); }
    return g.b;
  };
  out.raices = [0.25, 0.6, 1.1, 1.05, ...Array(6).fill(1)].map((gr, i) => roots(gr, (i < 4 ? 0 : (i - 4) / 6) * TAU));

  // Pozo del bosque: agua verde con ondas y runas en el borde, visto en 3/4. 0-3 se abre, 4-9 bucle.
  out.pozo = Array.from({ length: 10 }, (_, i) => {
    const open = i < 4 ? ease.out((i + 1) / 4) : 1, p = i < 4 ? 0 : (i - 4) / 6, R = 46 * open;
    const b = fieldFrame(104, 66, (dx, dy) => {
      const y = dy / 0.54, d = Math.hypot(dx, y), a = Math.atan2(y, dx);
      const edge = R * (0.95 + 0.05 * fbm(Math.cos(a) * 3 + 4, Math.sin(a) * 3 + 4, 2, 47));
      if (d > edge) return 0;
      const rim = 1 - Math.abs(d - edge * 0.94) / 3.4, rim2 = 1 - Math.abs(d - edge * 0.7) / 1.7;
      const wave = Math.pow(0.5 + 0.5 * Math.cos((d / 13 - p) * TAU), 6) * 0.45 * (1 - d / edge);
      const rune = d > edge * 0.76 && d < edge * 0.87 && (((a / TAU + 1 + p / 12) * 12) % 1) < 0.42 ? 0.62 : 0;
      return Math.max(rim, rim2 * 0.6, wave + 0.12, rune);
    }, SAP, { dither: 0.35, alpha: [0.45, 0.6, 0.8, 1, 1, 1] });
    const rnd = P.rng(17);
    for (let k = 0; k < 14; k++) {
      const a = rnd() * TAU, u = (p + rnd()) % 1, x = 52 + Math.cos(a) * R * 0.9, y = 33 + Math.sin(a) * R * 0.48 - u * 12;
      b.line(x, y, x, y - 3 * (1 - u), SAP[u < 0.5 ? 4 : 3], 1);
    }
    return b;
  });

  // Espíritu del bosque: liebre-zorro de luz que corre a saltos, con cola de llama.
  out.wisp = [0, 1, 2, 3].map((i) => {
    const g = brush(P, hex, 38, 26), p = (i / 4) * TAU, s = Math.sin(p), y = 13 - s * 1.6;
    g.tube([[12, y + 1], [6, y + Math.cos(p) * 2], [1, y - 1 + Math.cos(p + 1) * 3]], 3.6, 0.5, '#0f5a2e');
    for (const [x, k] of [[13, 1], [23, -1]]) { g.line([x, y + 2], [x - 4 * s * k, y + 8], '#1fa858', 2); g.line([x + 2, y + 2], [x + 2 + 5 * s * k, y + 7], '#1fa858', 2); }
    g.tube([[12, y], [18, y - 1.4], [24, y - 1]], 5.2, 5, '#1fa858'); g.tube([[12, y - 0.6], [18, y - 2], [24, y - 1.6]], 3.8, 3.6, '#4df08c');
    g.tube([[9, y], [4, y + Math.cos(p) * 2]], 1.8, 0.6, '#4df08c');
    g.poly([[27, y - 4], [22, y - 11 + s], [24, y - 4]], '#4df08c'); g.poly([[29, y - 4], [26, y - 12 + s], [27, y - 4]], '#b8ffd0');
    g.blob(28.5, y - 2.4, 3.8, '#4df08c'); g.blob(29, y - 3, 2.6, '#b8ffd0'); g.line([30, y - 1.6], [33.4, y - 1], '#b8ffd0', 2);
    g.px(30, y - 3, '#06200f'); g.line([13, y - 3], [22, y - 4], '#f4fff8');
    return g.b;
  });

  // Zarpazo: tres garras paralelas que barren el arco.
  out.zarpa = Array.from({ length: 6 }, (_, i) => {
    const u = (i + 1) / 6, arc = 1.7, head = -arc / 2 + arc * Math.min(1, u * 1.6), fade = 1 - clamp((u - 0.5) / 0.5);
    return fieldFrame(88, 88, (dx, dy) => {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (a < -arc / 2 || a > head) return 0;
      const behind = (head - a) / arc;
      let v = 0;
      for (const r of [22, 31, 40]) v = Math.max(v, 1 - Math.abs(d - r + behind * 3) / (3.4 * (1 - behind * 0.7)));
      return v <= 0 ? 0 : (Math.sqrt(v) * (1.15 - behind * 0.6)) * (0.4 + 0.6 * fade);
    }, SAP, { cut: 0.15 + 0.35 * (1 - fade) });
  });

  // Mordida: dos filas de colmillos de hielo que se cierran hacia el centro.
  out.mordida = [1, 0.75, 0.25, 0, 0, 0].map((o, i) => {
    const g = brush(P, hex, 44, 44), col = i > 3 ? ['#3a8ad0', '#7ad0f0'] : ['#7ad0f0', '#ffffff'];
    if (i === 3) g.b.px.set(burst(20, 1, FROST, { seed: 5, tongues: 1, hollow: 0.2 })[0].px);
    for (const s of [-1, 1]) {
      const y0 = 22 + s * (6 + o * 11);
      g.line([10, y0 + s * 3], [22, y0 + s * 5], col[0], 2); g.line([22, y0 + s * 5], [36, y0 + s * 2], col[0], 2);
      for (const [x, l] of [[12, 6], [18, 5], [24, 5], [30, 8], [35, 6]]) {
        if (i > 3 && (x + i) % 4 === 0) continue;
        g.poly([[x - 2.4, y0 + s * 4], [x + 2.4, y0 + s * 4], [x + 0.4, y0 + s * 4 - s * l * (i > 4 ? 0.6 : 1.1)]], col[0]);
        g.line([x - 0.6, y0 + s * 3], [x + 0.2, y0 + s * 4 - s * l * 0.8], col[1]);
      }
    }
    return g.b;
  });

  // Aliento de hielo: cono hacia la derecha desde el borde izquierdo.
  out.aliento = Array.from({ length: 8 }, (_, i) => {
    const u = (i + 1) / 8, W = 92, H = 68, reach = 90 * ease.out(Math.min(1, u * 1.8)), fade = 1 - clamp((u - 0.55) / 0.45);
    const b = fieldFrame(W, H, (dx, dy) => {
      const x = dx + W / 2, half = 4 + x * 0.36;
      if (x > reach || Math.abs(dy) > half) return 0;
      const n = fbm(x * 0.07 - u * 5, dy * 0.13 + 3, 3, 81);
      return (1 - Math.abs(dy) / half) * 0.55 + (n - 0.42) * 1.25 + 0.2 * (1 - x / W) - 1.1 * Math.pow(Math.max(0, x / W - 0.55) / 0.45, 2);
    }, FROST, { cut: 0.16 + 0.3 * (1 - fade), fade: 0.35 + 0.65 * fade });
    const rnd = P.rng(33);
    for (let k = 0; k < 16; k++) { const x = rnd() * reach, y = H / 2 + (rnd() - 0.5) * 2 * (3 + x * 0.33); b.line(x, y, x + 3, y, FROST[k % 2 ? 5 : 4], 1); if (k % 4 === 0) b.line(x + 1, y - 2, x + 1, y + 2, FROST[5], 1); }
    return b;
  });

  // Explosión gélida: púas de hielo que brotan hacia fuera y se deshacen.
  const spike = (g, x, y, a, l, w, c) => {
    const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]], tip = [x + d[0] * l, y + d[1] * l];
    g.poly([[x + n[0] * w, y + n[1] * w], [x + d[0] * l * 0.5 + n[0] * w * 0.8, y + d[1] * l * 0.5 + n[1] * w * 0.8], tip, [x - n[0] * w, y - n[1] * w]], c[1]);
    g.poly([[x, y], [x + d[0] * l * 0.5 - n[0] * w * 0.8, y + d[1] * l * 0.5 - n[1] * w * 0.8], tip], c[0]);
    g.line([x + n[0] * w * 0.4, y + n[1] * w * 0.4], tip, c[2]);
  };
  out.puas = [0.35, 0.8, 1.08, 1, 1, 0.98, 0.9, 0.7].map((k, i) => {
    const W = 124, H = 104, g = brush(P, hex, W, H), rnd = P.rng(53), list = [];
    for (let q = 0; q < 20; q++) { const a = (q / 20) * TAU + rnd() * 0.2, r = 14 + rnd() * 26; list.push([W / 2 + Math.cos(a) * r, 64 + Math.sin(a) * r * 0.55, a, 13 + rnd() * 12, 2.4 + rnd() * 1.6]); }
    list.sort((p, q) => p[1] - q[1]);
    for (const [x, y, a, l, w] of list) spike(g, x, y, Math.atan2(Math.sin(a) * 0.45 - 0.85, Math.cos(a) * 0.95), l * k, w, ['#2f78b8', '#8fdcf4', '#ffffff']);
    const b = polish(g.b, { lit: [60, 120, 190], rim: 0.1 });
    if (i > 4) for (let j = 0; j < b.px.length; j++) if (P.bt(j % W, (j / W) | 0) < (i - 4) * 0.28) b.px[j] = 0;
    return b;
  });

  // Grieta del pisotón: fisuras en 3/4 que se abren desde el centro con brillo de savia.
  out.grieta = Array.from({ length: 8 }, (_, i) => {
    const u = (i + 1) / 8, W = 120, H = 72, g = brush(P, hex, W, H), rnd = P.rng(67), grow = ease.out(Math.min(1, u * 2.2));
    for (let k = 0; k < 11; k++) {
      let a = (k / 11) * TAU + rnd() * 0.4, x = W / 2, y = H / 2;
      const n = 6, len = (40 + rnd() * 16) / n;
      for (let s = 0; s < n; s++) {
        a += (rnd() - 0.5) * 0.9;
        const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len * 0.55;
        if (s / n < grow) { g.line([x, y], [nx, ny], '#120c0a', s < 2 ? 4 : s < 4 ? 3 : 2); g.line([x, y], [nx, ny], u < 0.4 ? '#b8ffd0' : u < 0.7 ? '#4df08c' : '#0f5a2e'); }
        x = nx; y = ny;
      }
    }
    for (let k = 0; k < 16; k++) { const a = rnd() * TAU, v = 16 + rnd() * 34; if (u < 0.85) g.blob(W / 2 + Math.cos(a) * v * u * 1.4, H / 2 + Math.sin(a) * v * u * 0.7 - 26 * u * (1 - u) * 2, 1 + rnd() * 1.4, k % 2 ? '#7a6248' : '#4e3e30'); }
    if (u > 0.7) for (let j = 0; j < g.b.px.length; j++) if (P.bt(j % W, (j / W) | 0) < (u - 0.7) * 2.6) g.b.px[j] = 0;
    return g.b;
  });

  // Piedra filosa: tres lajas que brotan inclinadas, con tierra a los pies. El suelo es el borde de abajo.
  out.piedra = [0.3, 0.8, 1.08, 1, 1, 1, 0.8, 0.4].map((k, i) => {
    const W = 60, H = 66, g = brush(P, hex, W, H), G = H - 8, slab = (x, w, h, lean) => {
      const t = [x + lean, G - h * k + 0], l = [x - w, G + 1], r = [x + w, G + 2], m = [x + lean * 0.45 - 1, G - h * k * 0.45];
      g.poly([l, [x - w * 0.8 + lean * 0.4, G - h * k * 0.5], t, [x + w * 0.9 + lean * 0.5, G - h * k * 0.42], r], '#4a4a56');
      g.poly([l, [x - w * 0.8 + lean * 0.4, G - h * k * 0.5], t, m, [x - 1, G + 2]], '#7c7c8a');
      g.line([x - w * 0.8 + lean * 0.4, G - h * k * 0.5], t, '#b8b8c4'); g.line(m, t, '#d8d8e0'); g.line(m, [x, G], '#5e5e6c');
      g.line([x + w * 0.3, G - h * k * 0.2], [x + w * 0.7 + lean * 0.3, G - h * k * 0.34], '#2e2e38');
    };
    slab(17, 6, 24, -3); slab(44, 6, 29, 7); slab(29, 9.5, 53, 9);
    const rnd = P.rng(29);
    for (let q = 0; q < 12; q++) g.blob(8 + q * 4 + rnd() * 2, G + 2 + rnd() * 3, 2 + rnd() * 1.8, q % 3 ? '#5a4430' : '#8a6a48');
    if (i < 4) for (let q = 0; q < 12; q++) { const a = -Math.PI * rnd(), v = 10 + rnd() * 24, u = (i + 1) / 4; g.blob(30 + Math.cos(a) * v * u, G + Math.sin(a) * v * u, 1.3, q % 2 ? '#a08058' : '#7c7c8a'); }
    return polish(g.b, { lit: [70, 60, 70], rim: 0.12 });
  });

  // Hojas y luz que envuelven al Druida al cambiar de forma.
  out.hojas = Array.from({ length: 9 }, (_, i) => {
    const u = (i + 1) / 9, W = 84, H = 84;
    const b = fieldFrame(W, H, (dx, dy) => {
      const d = Math.hypot(dx, dy * 1.05), a = Math.atan2(dy, dx), r = 10 + 28 * ease.out(u), arm = (((a * 2 + d * 0.14 - u * 9) / TAU) % 1 + 1) % 1;
      if (d > r + 4) return 0;
      return Math.pow(1 - Math.abs(arm - 0.5) * 2, 2) * 0.75 * (1 - u * 0.6) + (1 - Math.abs(d - r) / 5) * 0.5 + (u < 0.35 ? (1 - d / 24) * 1.2 : 0);
    }, SAP, { cut: 0.2 + 0.35 * u, fade: 1 - clamp((u - 0.5) / 0.5) });
    const rnd = P.rng(83), g = brush(P, hex, 1, 1);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + u * 4.4, d = (12 + rnd() * 26) * (0.35 + 0.65 * ease.out(u)), x = W / 2 + Math.cos(a) * d, y = H / 2 + Math.sin(a) * d * 0.9 - u * 6, s = a * 2 + k;
      if (u > 0.6 + rnd() * 0.4) continue;
      const c = hex(['#417a34', '#66a542', '#a2d45c'][k % 3]);
      b.poly([[x - Math.cos(s) * 3.4, y - Math.sin(s) * 3.4], [x - Math.sin(s) * 1.6, y + Math.cos(s) * 1.6], [x + Math.cos(s) * 3.4, y + Math.sin(s) * 3.4], [x + Math.sin(s) * 1.6, y - Math.cos(s) * 1.6]], c);
    }
    return b;
  });
  // Onda de choque de los animales cuando el equipo trae el poder Eco.
  out.dwave = [0, 1, 2, 3].map((i) => fieldFrame(22, 34, (dx, dy) => {
    const x = dx + 11, d = Math.hypot(x, dy), t = 1 - Math.abs(d - 14.5) / (4.6 * (1 - Math.abs(dy) / 18));
    if (x < 0 || t <= 0 || Math.abs(dy) > 16) return 0;
    return Math.sqrt(t) * (0.75 + 0.5 * fbm(dy * 0.3 + i * 1.3, dx * 0.3 - i, 2, 8)) + (d > 14.5 ? 0.12 : -0.1);
  }, SAP, { cut: 0.2 }));
  return out;
}
