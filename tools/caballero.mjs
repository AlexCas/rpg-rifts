// Draventh, el Caballero Negro, pintado en código con Codixel a partir de su hoja de referencia:
// demonio con armadura negra de placas, yelmo con cuernos, visera y gema que arden en azul,
// capa negra hecha jirones y llamas azules. Flota con los brazos cruzados mientras su mandoble
// ataca solo; desde la barra 5 lo empuña.
// caballero(): idle (brazos cruzados), fly (flota al moverse), cast (alza la mano), hold (empuña el
// mandoble) y swing (tajo con el mandoble). mandoble(): la espada flotante, con la punta hacia arriba.
import { shader } from './nyxara.mjs';

const C = {
  a0: '#07080d', a1: '#141722', a2: '#232838', a3: '#363d52', a4: '#525c78', a5: '#7a86a6',
  c0: '#040509', c1: '#0c0e16', c2: '#181b28', c3: '#262a3c',
  B0: '#0a2a5a', B1: '#1a5ad0', B2: '#3aa0ff', B3: '#9ad8ff', B4: '#e8f8ff',
  h0: '#1c1f2c', h1: '#3a4058', h2: '#626c8a', h3: '#9aa6c4',
};

export function caballero(P, hex) {
  const col = (k) => hex(C[k]);

  // Llamas azules: lenguas que suben desde cada punto.
  function flames(b, pts, ph, h = 4) {
    pts.forEach(([x, y], i) => {
      const hh = h * (0.55 + 0.45 * Math.abs(Math.sin(ph + i * 1.9)));
      const sway = Math.sin(ph * 2 + i * 1.3) * 1.3;
      b.line(x, y, x + sway, y - hh, col('B1'), 1);
      b.pset(x + sway * 0.6, y - hh * 0.6, col('B2'));
      if (i % 2) b.pset(x + sway, y - hh, col('B3'));
    });
  }

  // Capa hecha jirones detrás del cuerpo. sway: hacia dónde la lleva el viento.
  function cape(b, cx, ph, sway = 0) {
    const hem = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, x = cx - 17 + t * 34 + sway * (0.4 + Math.abs(t - 0.5));
      const y = 62 - ((i % 3 === 1) ? 5 + ((i * 5) % 3) : i % 3 === 2 ? 2 : 0) - Math.sin(ph + i * 0.9) * 1.2;
      hem.push([x, y]);
    }
    b.poly([[cx - 10, 14], [cx + 10, 14], [cx + 16, 30], ...hem.slice().reverse(), [cx - 16, 30]], col('c1'));
    // Pliegues.
    for (const x of [-11, -6, 0, 6, 11]) b.line(cx + x * 0.6, 20, cx + x * 1.25 + sway * 0.6, 58, col('c0'), 1);
    b.line(cx - 12, 22, cx - 16 + sway * 0.5, 54, col('c2'), 1);
    b.line(cx + 12, 22, cx + 15 + sway * 0.5, 52, col('c2'), 1);
    // Jirones sueltos con llamas azules en el bajo.
    flames(b, hem.filter((_, i) => i % 3 === 0).map(([x, y]) => [x, y - 1]), ph, 4);
  }

  // Grebas colgando (flota: las puntas de los pies apuntan abajo).
  function legs(b, cx, ph) {
    for (const s of [-1, 1]) {
      const sw = Math.sin(ph + (s > 0 ? 1.4 : 0)) * 0.6;
      const hip = [cx + s * 4, 38], knee = [cx + s * 5 + sw * 0.5, 46], foot = [cx + s * 4.5 + sw, 55];
      b.line(hip[0], hip[1], knee[0], knee[1], col('a2'), 4);
      b.line(knee[0], knee[1], foot[0], foot[1], col('a2'), 4);
      b.line(hip[0] - s, hip[1] + 1, knee[0] - s, knee[1], col('a3'), 1);
      b.blob(knee[0], knee[1], 2.2, col('a3'));
      b.pset(knee[0] + s * 2, knee[1] - 1, col('h2')); // pincho de la rodillera
      b.pset(knee[0], knee[1], col('B2'));
      // Escarpe en punta.
      b.poly([[foot[0] - 2, foot[1] - 1], [foot[0] + 2, foot[1] - 1], [foot[0] + 0.5, foot[1] + 3]], col('a1'));
    }
  }

  // Faldar de placas.
  function faulds(b, cx) {
    b.poly([[cx - 9, 33], [cx + 9, 33], [cx + 11, 41], [cx + 4, 43], [cx, 40], [cx - 4, 43], [cx - 11, 41]], col('a2'));
    for (const y of [35, 38]) b.line(cx - 9, y, cx + 9, y, col('a1'), 1);
    b.line(cx, 33, cx, 40, col('a1'), 1);
    b.pset(cx - 6, 36, col('B1')); b.pset(cx + 6, 36, col('B1'));
  }

  function torso(b, cx, glow) {
    // Peto: ancho en los hombros y estrecho en la cintura.
    b.poly([[cx - 10, 15], [cx + 10, 15], [cx + 11, 22], [cx + 8, 33], [cx - 8, 33], [cx - 11, 22]], col('a2'));
    b.blob(cx - 4, 19, 3.6, col('a3')); b.blob(cx + 4, 19, 3.6, col('a3'));
    b.line(cx, 16, cx, 32, col('a1'), 1);
    // Abdominales de placas.
    for (const y of [29, 31]) b.line(cx - 6, y, cx + 6, y, col('a1'), 1);
    // Gema del pecho y vetas azules.
    b.blob(cx + 0.5, 20.5, glow ? 2.6 : 2.1, col('B1'));
    b.pset(cx, 20, col(glow ? 'B4' : 'B3')); b.pset(cx + 1, 21, col('B2'));
    b.line(cx - 3, 22, cx - 6, 26, col('B0'), 1); b.line(cx + 4, 22, cx + 7, 26, col('B0'), 1);
  }

  // Hombrera con pinchos y ribete azul.
  function pauldron(b, cx, s) {
    const x = cx + s * 11, y = 16;
    b.blob(x, y, 4.6, col('a2'), 1, 0, 0.8);
    b.blob(x - s * 1, y - 1, 2.6, col('a3'), 1, 0, 0.8);
    b.line(x - s * 4, y + 3, x + s * 4, y + 3, col('B1'), 1);
    // Pinchos hacia arriba y hacia fuera.
    b.line(x + s * 1, y - 3, x + s * 3, y - 8, col('h1'), 2);
    b.pset(x + s * 3, y - 9, col('h3'));
    b.line(x + s * 4, y - 1, x + s * 8, y - 4, col('h1'), 1);
    b.pset(x + s * 8, y - 5, col('h3'));
  }

  // Cuerno: sale del costado del yelmo, se abre y sube curvándose hacia dentro.
  function horn(b, cx, s, hy) {
    const pts = [[cx + s * 5, hy + 5], [cx + s * 9, hy + 3], [cx + s * 12, hy - 1], [cx + s * 13, hy - 5], [cx + s * 12, hy - 9], [cx + s * 9.5, hy - 11]];
    for (let i = 1; i < pts.length; i++) b.line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], col(i < 2 ? 'h1' : i < 4 ? 'h2' : 'h3'), i < 3 ? 3 : i < 5 ? 2 : 1);
    b.pset(pts[2][0] + s, pts[2][1] + 1, col('h0'));
  }

  function helm(b, cx, hy, glow) {
    for (const s of [-1, 1]) horn(b, cx, s, hy);
    // Casco cerrado con cresta.
    b.blob(cx + 0.5, hy + 6, 5.4, col('a2'), 1, 0, 1.15);
    b.poly([[cx - 4.5, hy + 7], [cx + 5.5, hy + 7], [cx + 4, hy + 13], [cx + 0.5, hy + 15], [cx - 3, hy + 13]], col('a2'));
    b.line(cx + 0.5, hy, cx + 0.5, hy + 6, col('a4'), 1); // cresta
    b.blob(cx - 1.5, hy + 4, 2, col('a3'));
    // Visera con ojos azules.
    b.rect(cx - 4, hy + 7, cx + 5, hy + 8, col('a0'));
    b.rect(cx - 3, hy + 7, cx - 1, hy + 7, col(glow ? 'B4' : 'B3'));
    b.rect(cx + 2, hy + 7, cx + 4, hy + 7, col(glow ? 'B4' : 'B3'));
    b.pset(cx - 2, hy + 8, col('B1')); b.pset(cx + 3, hy + 8, col('B1'));
    // Respiraderos.
    for (const y of [hy + 10, hy + 12]) b.line(cx - 1, y, cx + 2, y, col('a1'), 1);
  }

  // Brazos cruzados sobre el pecho.
  function crossed(b, cx, glow) {
    // Antebrazo de atrás (derecho de quien mira): del codo derecho hacia la izquierda.
    b.line(cx + 11, 19, cx + 12, 27, col('a2'), 4);
    b.line(cx + 12, 27, cx - 7, 25, col('a3'), 4);
    b.line(cx + 11, 25, cx - 6, 23, col('a4'), 1);
    b.line(cx + 11, 29, cx - 6, 27, col('a0'), 1);
    b.blob(cx - 8, 25, 2.4, col('a1')); // guantelete
    // Antebrazo de delante.
    b.line(cx - 11, 19, cx - 12, 28, col('a2'), 4);
    b.line(cx - 12, 29, cx + 7, 29.5, col('a4'), 4);
    b.line(cx - 11, 28, cx + 6, 28, col('a5'), 1);
    b.line(cx - 11, 32, cx + 7, 32, col('a0'), 1);
    b.blob(cx + 8, 29, 2.6, col('a3'));
    b.pset(cx + 9, 27, col('h3'));
    // Codos con pincho y runa azul en el brazal.
    b.pset(cx - 14, 28, col('h2')); b.pset(cx + 14, 27, col('h2'));
    b.pset(cx - 2, 28, col(glow ? 'B3' : 'B2')); b.pset(cx + 2, 24, col('B1'));
  }

  // El mandoble en las manos. (hx, hy): manos en el mango; ang: hacia dónde apunta la hoja.
  function heldBlade(b, hx, hy, ang, glow) {
    const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
    const guard = [hx + ux * 4, hy + uy * 4], tip = [hx + ux * 34, hy + uy * 34], pom = [hx - ux * 7, hy - uy * 7];
    b.line(pom[0], pom[1], guard[0], guard[1], col('a1'), 2);
    b.blob(pom[0], pom[1], 1.6, col('B2'));
    b.line(guard[0] - nx * 6, guard[1] - ny * 6, guard[0] + nx * 6, guard[1] + ny * 6, col('a3'), 2);
    b.pset(guard[0] - nx * 7 + ux, guard[1] - ny * 7 + uy, col('h3')); b.pset(guard[0] + nx * 7 + ux, guard[1] + ny * 7 + uy, col('h3'));
    // Hoja ancha que se afina hacia la punta, con el canal azul.
    b.poly([[guard[0] - nx * 3, guard[1] - ny * 3], [guard[0] + nx * 3, guard[1] + ny * 3], [tip[0] + nx * 0.5, tip[1] + ny * 0.5], [tip[0] + ux * 2, tip[1] + uy * 2], [tip[0] - nx * 0.5, tip[1] - ny * 0.5]], col('h2'));
    b.line(guard[0] + nx * 2, guard[1] + ny * 2, tip[0], tip[1], col('h3'), 1);
    b.line(guard[0] + ux * 2, guard[1] + uy * 2, tip[0] - ux * 4, tip[1] - uy * 4, col(glow ? 'B3' : 'B2'), 1);
    if (glow) b.line(guard[0] - nx, guard[1] - ny, tip[0] - ux * 6 - nx, tip[1] - uy * 6 - ny, col('B1'), 1);
  }

  // Empuña el mandoble: los dos brazos bajan hasta las manos.
  function holding(b, cx, hand, ang, glow) {
    for (const s of [-1, 1]) {
      const sh = [cx + s * 11, 19], el = [(sh[0] + hand[0]) / 2 + s * 3, (sh[1] + hand[1]) / 2 + 2];
      b.line(sh[0], sh[1], el[0], el[1], col('a2'), 4);
      b.line(el[0], el[1], hand[0] + s, hand[1], col(s < 0 ? 'a3' : 'a2'), 3);
      b.pset(el[0] + s * 2, el[1], col('h2'));
    }
    heldBlade(b, hand[0], hand[1], ang, glow);
    b.blob(hand[0], hand[1], 2.2, col('a1'));
    b.blob(hand[0] + Math.cos(ang) * 2, hand[1] + Math.sin(ang) * 2, 1.8, col('a2'));
  }

  function body({ ph = 0, sway = 0, glow = false, pose = 'cross', hand = [44, 34], ang = -1.1, cast = 0 } = {}) {
    const W = 74, H = 70, cx = 37, b = new P.Buf(W, H);
    b.oy = -4;
    cape(b, cx, ph, sway);
    legs(b, cx, ph);
    faulds(b, cx);
    torso(b, cx, glow);
    if (pose === 'cross') crossed(b, cx, glow);
    for (const s of [-1, 1]) pauldron(b, cx, s);
    if (pose === 'cast') {
      // Un brazo cruzado y el otro alzado con una llama azul en la mano.
      b.line(cx - 11, 19, cx - 12, 28, col('a2'), 4);
      b.line(cx - 12, 28, cx + 7, 28.5, col('a3'), 4);
      b.blob(cx + 8, 28, 2.4, col('a2'));
      const hx = cx + 16, hy = 15 - cast * 3;
      b.line(cx + 11, 19, cx + 15, 22 - cast, col('a2'), 4);
      b.line(cx + 15, 22 - cast, hx, hy, col('a2'), 3);
      b.blob(hx, hy, 2.2, col('a1'));
      if (cast > 0.5) { b.blob(hx, hy - 3, 2.6, col('B1')); b.blob(hx, hy - 3, 1.4, col('B3')); flames(b, [[hx, hy - 4], [hx - 2, hy - 3], [hx + 2, hy - 3]], ph, 4 + cast); }
    }
    if (pose === 'hold') holding(b, cx, hand, ang, glow);
    helm(b, cx, 4, glow);
    // Chispas azules sobre la armadura.
    flames(b, [[cx - 13, 12], [cx + 14, 11], [cx - 9, 34], [cx + 10, 33]], ph * 1.3, 3);
    return b;
  }

  const ramps = [['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], ['c0', 'c1', 'c2', 'c3'], ['h0', 'h1', 'h2', 'h3']].map((r) => r.map((k) => P.col(col(k))));
  const shade = shader(P, ramps);

  // El flotar va en el juego; aquí solo se mueven la capa y las llamas, en bucle.
  const cyc = (n, fn) => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2, i));
  const idle = cyc(8, (ph) => body({ ph, sway: Math.sin(ph) * 1.2 }));
  const fly = cyc(8, (ph) => body({ ph, sway: -4 + Math.sin(ph) * 1.5 }));
  const cast = [0, 1, 2, 2.6].map((c, k) => body({ pose: 'cast', cast: c, ph: k * 1.6, glow: k > 1 }));
  // Fase 2: sostiene el mandoble en guardia, en diagonal hacia arriba.
  const hold = cyc(8, (ph) => body({ ph, sway: Math.sin(ph) * 1.2, pose: 'hold', hand: [cx0 + 6, 31 + Math.sin(ph) * 0.6], ang: -1.05 }));
  // Tajo: alza el mandoble por encima del hombro y lo baja barriendo hacia delante.
  const swing = [
    body({ pose: 'hold', hand: [cx0 + 2, 22], ang: -2.3, ph: 1, glow: true }),
    body({ pose: 'hold', hand: [cx0 + 4, 21], ang: -1.6, ph: 1.6, glow: true }),
    body({ pose: 'hold', hand: [cx0 + 8, 26], ang: -0.5, ph: 2.2, glow: true }),
    body({ pose: 'hold', hand: [cx0 + 9, 31], ang: 0.35, ph: 2.8, glow: true }),
    body({ pose: 'hold', hand: [cx0 + 8, 34], ang: 0.8, ph: 3.4 }),
  ];
  return Object.fromEntries(Object.entries({ idle, fly, cast, hold, swing }).map(([k, v]) => [k, v.map(shade)]));
}
const cx0 = 37;

// El mandoble flotante: hoja ancha de acero oscuro con un canal de luz azul, guarda con cuernos
// y pomo con una gema. Apunta hacia arriba; el juego lo gira. Cuatro cuadros: el canal late.
export function mandoble(P, hex) {
  const col = (k) => hex(C[k]);
  const ramps = [['a0', 'a1', 'a2', 'a3', 'a4', 'a5'], ['h0', 'h1', 'h2', 'h3']].map((r) => r.map((k) => P.col(col(k))));
  const shade = shader(P, ramps);
  const frame = (k) => {
    const W = 20, H = 62, cx = 10, b = new P.Buf(W, H);
    const tip = 2, guard = 42;
    // Hoja.
    b.poly([[cx - 4, guard], [cx + 4, guard], [cx + 3.5, 12], [cx + 0.5, tip], [cx - 2.5, 12]], col('h2'));
    b.line(cx + 2.5, guard - 1, cx + 2.5, 12, col('h3'), 1);
    b.line(cx - 3, guard - 1, cx - 2, 12, col('h1'), 1);
    // Canal de luz azul que late.
    const glow = 0.5 + 0.5 * Math.sin((k / 4) * Math.PI * 2);
    b.line(cx, guard - 2, cx, 9, col('B1'), 2);
    b.line(cx, guard - 3, cx, 11, col(glow > 0.5 ? 'B3' : 'B2'), 1);
    for (let y = 14 + (k % 2) * 3; y < guard - 3; y += 6) b.pset(cx, y, col('B4'));
    // Guarda con cuernos.
    b.rect(cx - 8, guard, cx + 8, guard + 2, col('a2'));
    b.line(cx - 8, guard, cx - 10, guard - 4, col('h1'), 2); b.line(cx + 8, guard, cx + 10, guard - 4, col('h1'), 2);
    b.pset(cx - 10, guard - 5, col('h3')); b.pset(cx + 10, guard - 5, col('h3'));
    b.blob(cx, guard + 1, 2.2, col('B1')); b.pset(cx, guard + 1, col(glow > 0.5 ? 'B4' : 'B3'));
    // Mango y pomo.
    b.rect(cx - 1, guard + 3, cx + 1, guard + 13, col('a1'));
    for (let y = guard + 4; y < guard + 13; y += 2) b.line(cx - 1, y, cx + 1, y + 1, col('a3'), 1);
    b.blob(cx, guard + 16, 2.6, col('a2'));
    b.blob(cx, guard + 16, 1.4, col('B2')); b.pset(cx, guard + 15, col('B4'));
    // Brasas azules alrededor de la hoja.
    for (let i = 0; i < 3; i++) {
      const y = 8 + ((i * 11 + k * 5) % 30), x = cx + (i % 2 ? 5 : -5) + Math.sin(k + i) * 1;
      b.pset(x, y, col(i === k % 3 ? 'B3' : 'B1'));
    }
    return b;
  };
  return { idle: [0, 1, 2, 3].map((k) => shade(frame(k))) };
}
