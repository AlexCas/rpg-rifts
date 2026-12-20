// Morthis, el Segador Velado, pintado en código con Codixel a partir de su hoja de referencia:
// túnica rasgada negra y violeta con llamas verdes, capucha en punta con máscara de calavera y ojos verdes,
// y una guadaña enorme con una calavera en el mango y hoja verde brillante.
// Devuelve las animaciones: idle (reposo), fly (flota al moverse), reap (guadañazo) y cast (conjuro).
import { shader } from './nyxara.mjs';

const C = {
  r0: '#08060c', r1: '#16101e', r2: '#261c34', r3: '#3a2c4e', r4: '#56446e',
  G0: '#0a2a12', G1: '#167a30', G2: '#34c050', G3: '#7dff8a', G4: '#d0ffd8',
  t0: '#1e140e', t1: '#3a2a1c', t2: '#5e4630',
  k0: '#5a5448', k1: '#9a9280', k2: '#d0c8b0', k3: '#f0ead8',
};

export function morthis(P, hex) {
  const col = (k) => hex(C[k]);

  // Llamas verdes pequeñas (bajo de la túnica, alrededor de la guadaña).
  function flames(b, pts, ph, h = 4) {
    pts.forEach(([x, y], i) => {
      const hh = h * (0.6 + 0.4 * Math.abs(Math.sin(ph + i * 1.7)));
      const sway = Math.sin(ph * 2 + i) * 1.2;
      b.line(x, y, x + sway, y - hh, col('G2'), 1);
      b.pset(x + sway * 0.5, y - hh * 0.5, col('G3'));
      if (i % 2) b.pset(x, y, col('G1'));
    });
  }

  // Guadaña girada alrededor del agarre (gx, gy). ang: dirección del mango hacia arriba.
  function scythe(b, gx, gy, ang, ph, glow = false) {
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const top = [gx + ux * 26, gy + uy * 26], bot = [gx - ux * 20, gy - uy * 20];
    b.line(bot[0], bot[1], top[0], top[1], col('t1'), 2);
    b.line(bot[0] + 0.5, bot[1], top[0] + 0.5, top[1], col('t2'), 1);
    // Hoja curva: nace en la punta del mango y se curva hacia un lado y hacia abajo.
    const nx = uy, ny = -ux; // perpendicular, hacia fuera del cuerpo
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      // Media luna: sale hacia fuera del mango y se curva hacia abajo.
      const t = i / 16, a = t * Math.PI * 0.8, out = Math.sin(a) * 17, down = (1 - Math.cos(a)) * 9 - 2;
      pts.push([top[0] + nx * out - ux * down, top[1] + ny * out - uy * down]);
    }
    for (let i = 1; i < pts.length; i++) {
      const w = i < 12 ? 3 : i < 15 ? 2 : 1;
      b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col(glow ? 'G3' : 'G2'), w);
    }
    for (let i = 1; i < pts.length - 2; i++) b.pset(pts[i][0] - ux, pts[i][1] - uy, col(glow ? 'G4' : 'G3'));
    // Calavera en la cabeza del mango.
    b.blob(top[0], top[1], 2.4, col('k2'));
    b.pset(top[0] - 1, top[1], col('r0')); b.pset(top[0] + 1, top[1], col('r0'));
    b.pset(top[0], top[1] - 1, col('k3'));
    if (glow) b.blob(top[0], top[1], 1, col('G3'));
    flames(b, [[top[0] + nx * 4, top[1] + ny * 4], [top[0] + nx * 10, top[1] + ny * 10 + 2]], ph, 3);
  }

  function robe(b, cx, ph, sway = 0) {
    // Túnica: de los hombros a un bajo rasgado y ancho.
    const hem = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, x = cx - 15 + t * 30 + sway * (1 - Math.abs(t - 0.5) * 2);
      const y = 59 - ((i % 2) ? 3 + ((i * 7) % 3) : 0) - Math.sin(ph + i) * 0.8;
      hem.push([x, y]);
    }
    b.poly([[cx - 8, 20], [cx + 8, 20], [cx + 11, 34], ...hem.slice().reverse(), [cx - 11, 34]], col('r2'));
    // Pliegues y franja central oscura.
    b.poly([[cx - 2, 24], [cx + 2, 24], [cx + 4, 58], [cx - 4, 58]], col('r1'));
    for (const x of [-8, -5, 5, 8]) b.line(cx + x * 0.7, 26, cx + x * 1.4 + sway * 0.5, 56, col('r1'), 1);
    b.line(cx - 7, 24, cx - 11 + sway, 52, col('r3'), 1);
    // Ribete verde en el bajo.
    for (let i = 1; i < hem.length; i++) b.line(hem[i - 1][0], hem[i - 1][1], hem[i][0], hem[i][1], col('G1'), 1);
    flames(b, hem.filter((_, i) => i % 2 === 0).map(([x, y]) => [x, y - 1]), ph, 5);
    // Manto sobre los hombros.
    b.poly([[cx - 6, 17], [cx + 6, 17], [cx + 11, 23], [cx + 9, 28], [cx, 25], [cx - 9, 28], [cx - 11, 23]], col('r3'));
    b.line(cx - 10, 23, cx - 8, 27, col('r4'), 1);
    // Cinturón de hueso.
    b.rect(cx - 6, 33, cx + 7, 34, col('k0'));
    b.pset(cx, 33, col('k2')); b.pset(cx - 3, 33, col('k1')); b.pset(cx + 3, 33, col('k1'));
  }

  function hood(b, cx, hy, glow) {
    b.poly([[cx, hy - 2], [cx + 3, hy + 2], [cx + 7, hy + 8], [cx + 7, hy + 14], [cx - 7, hy + 14], [cx - 7, hy + 8], [cx - 3, hy + 2]], col('r3'));
    b.line(cx, hy - 2, cx - 6, hy + 10, col('r4'), 1);
    // Hueco de la capucha con máscara de calavera.
    b.blob(cx, hy + 9, 4, col('r0'), 1, 0, 1.2);
    b.poly([[cx - 2.5, hy + 7], [cx + 3.5, hy + 7], [cx + 2.5, hy + 12], [cx - 1.5, hy + 12]], col('k0'));
    b.rect(cx - 2, hy + 8, cx, hy + 9, col(glow ? 'G4' : 'G3')); b.rect(cx + 1, hy + 8, cx + 3, hy + 9, col(glow ? 'G4' : 'G3'));
    b.pset(cx, hy + 11, col('G2')); b.pset(cx + 1, hy + 11, col('r0'));
  }

  function hand(b, x, y, glow) {
    b.blob(x, y, 1.6, col('k1'));
    b.pset(x - 1, y + 1.5, col('k2')); b.pset(x + 1, y + 1.5, col('k2'));
    if (glow) { b.blob(x, y - 3, 2.4, col('G2')); b.blob(x, y - 3, 1.2, col('G4')); }
  }

  function front({ ang = -Math.PI / 2 + 0.12, grip = [24, 32], ph = 0, cast = 0, bob = 0, sway = 0, glow = false } = {}) {
    const W = 70, H = 66, cx = 38, b = new P.Buf(W, H);
    b.oy = -2 - Math.round(bob);
    robe(b, cx, ph, sway);
    hood(b, cx, 6, glow);
    // Brazo izquierdo (de quien mira): sostiene la guadaña.
    const sh = [cx - 8, 22];
    b.line(sh[0], sh[1], grip[0], grip[1], col('r3'), 3);
    b.line(sh[0] + 1, sh[1], grip[0] + 1, grip[1], col('r2'), 1);
    hand(b, grip[0], grip[1], false);
    // Brazo derecho: reposa o se alza para conjurar.
    const sh2 = [cx + 8, 22], h2 = cast ? [cx + 15, 22 - cast * 4] : [cx + 9, 32];
    b.line(sh2[0], sh2[1], h2[0], h2[1], col('r3'), 3);
    hand(b, h2[0], h2[1], cast > 0);
    scythe(b, grip[0], grip[1], ang, ph, glow);
    return b;
  }

  const ramps = [['r0', 'r1', 'r2', 'r3', 'r4'], ['t0', 't1', 't2'], ['k0', 'k1', 'k2', 'k3']].map((r) => r.map((k) => P.col(col(k))));
  const shade = shader(P, ramps);

  // El flotar va en el juego (sin saltos de píxel); aquí solo se mueven llamas y túnica, en bucle.
  const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));
  const idle = cyc(8, (ph) => front({ ph, sway: Math.sin(ph) * 1.2 }));
  const fly = cyc(8, (ph) => front({ ph, sway: -3 + Math.sin(ph) * 1.2 }));
  // Guadañazo: la alza por detrás de la cabeza y la baja barriendo hacia delante.
  const reap = [
    front({ ang: -Math.PI / 2 - 0.9, grip: [cx0(), 18], ph: 1, glow: true }),
    front({ ang: -Math.PI / 2 - 0.2, grip: [cx0() + 2, 22], ph: 1.8, glow: true }),
    front({ ang: -0.6, grip: [cx0() + 4, 28], ph: 2.6, glow: true }),
    front({ ang: 0.2, grip: [cx0() + 5, 34], ph: 3.4, glow: true }),
    front({ ang: 0.45, grip: [cx0() + 6, 36], ph: 4.2 }),
  ];
  const cast = [0.5, 1.3, 2, 2.5].map((c, k) => front({ cast: c, ph: k * 1.6, glow: k > 1 }));
  return Object.fromEntries(Object.entries({ idle, fly, reap, cast }).map(([k, v]) => [k, v.map(shade)]));
}
const cx0 = () => 26;
