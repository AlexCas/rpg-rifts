// Gunner pintado con Codixel a partir de su hoja de referencia: sombrero de ala ancha, gafas ámbar,
// pañuelo rojizo, guardapolvo largo y gastado, canana con balas de latón, guantes y botas de cuero,
// y un rifle largo de culata de madera con mira.
import { W, H, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  hat0: '#2a221e', hat1: '#3e322b', hat2: '#5a4a3e', band: '#7a4a2e',
  skin0: '#9a6448', skin1: '#c88a64', skin2: '#e2aa80',
  gog0: '#4a3a2c', gog1: '#e09a3a', gog2: '#ffe2a0',
  sc0: '#5a221c', sc1: '#8a3a2a', sc2: '#a85438',
  co0: '#1e1a1a', co1: '#2e2826', co2: '#423a35', co3: '#5a4f47',
  pa0: '#1c181a', pa1: '#2c2628',
  le0: '#3a2216', le1: '#5e3a22', le2: '#80542e',
  kn: '#56565e', br0: '#a06a20', br1: '#e0b050', br2: '#fff0b0',
  wd0: '#4a2a16', wd1: '#7a4a26', wd2: '#a8703a',
  mt0: '#24242c', mt1: '#4a4a56', mt2: '#7e7e8e', mt3: '#b8b8c8',
  fl0: '#ff8a20', fl1: '#ffd060', fl2: '#fff8d0',
};

export function gunner(P, hex) {
  const { lerp } = util;

  // Rifle: g = mano de la empuñadura, a = ángulo (0 horizontal, - hacia arriba).
  function rifle(g, grip, a, flash = 0) {
    const d = [Math.cos(a), Math.sin(a)], nrm = [-d[1], d[0]];
    const at = (u, v = 0) => [grip[0] + d[0] * u + nrm[0] * v, grip[1] + d[1] * u + nrm[1] * v];
    // Culata de madera.
    g.poly([at(-5, -0.6), at(0, -0.8), at(0, 1.4), at(-4, 2.2), at(-5.2, 1.6)], C.wd1);
    g.line(at(-5, -0.4), at(-0.5, -0.6), C.wd2);
    g.px(...at(-5.2, 1.6), C.wd0);
    // Cajón y gatillo.
    g.line(at(0, 0), at(4, 0), C.mt1, 2);
    g.line(at(0, -0.6), at(4, -0.6), C.mt2);
    g.px(...at(1.5, 1.5), C.mt0);
    // Guardamanos de madera y cañón largo.
    g.line(at(4, 0.3), at(9, 0.3), C.wd1, 2);
    g.line(at(4, -0.3), at(9, -0.3), C.wd2);
    g.line(at(4, -1), at(15, -1), C.mt1);
    g.line(at(9, -0.2), at(15, -0.2), C.mt1);
    g.line(at(5, -1.5), at(14, -1.5), C.mt2);
    g.px(...at(15.5, -0.6), C.mt3);
    // Anillas de latón y mira.
    g.px(...at(6, 0.2), C.br1); g.px(...at(10, -0.6), C.br1);
    g.line(at(1, -2.2), at(4, -2.2), C.mt0, 2);
    g.px(...at(4.4, -2.6), C.gog1); g.px(...at(0.8, -2.6), C.mt2);
    if (flash) {
      const m = at(16.5, -0.6);
      g.blob(m[0] + d[0] * 1.5, m[1] + d[1] * 1.5, 2.4 * flash, C.fl0);
      g.blob(m[0] + d[0] * 1, m[1] + d[1] * 1, 1.5 * flash, C.fl1);
      g.line(m, at(16.5 + 4 * flash, -0.6), C.fl2);
      g.px(...at(18 + 2 * flash, -2.6), C.fl1); g.px(...at(18 + 2 * flash, 1.4), C.fl1);
    }
    return { at };
  }

  function draw(pose, o = {}) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), S = skeleton(pose);
    const { hip, neck, head, legN, legF, armN, armF } = S;
    const t = o.t || 0, trail = o.trail || 0;
    const lean = S.lean;

    // Faldón trasero del guardapolvo (detrás de las piernas), va hacia atrás al caminar.
    cloth(g, [[hip[0] - 3.5, hip[1] - 1], [hip[0] - 1, hip[1] - 1], [hip[0] + 1.5, hip[1] - 1]], 7, 0.8 + trail, t, C.co0, null, { tatter: 1, amp: 0.7 });

    // Brazo lejano (sujeta el guardamanos).
    g.limb(armF.sh, armF.el, armF.hand, 2, 2, C.co0);
    g.blob(armF.hand[0], armF.hand[1], 1.2, C.le0);

    // Pierna lejana.
    g.limb(legF.hip, legF.knee, legF.ankle, 3, 2, '#262022');
    g.line([legF.knee[0], legF.knee[1] + 1.5], legF.ankle, C.le0, 2);
    g.boot(legF, C.le0, '#4a2c1a', '#120c0a');

    // Pierna cercana: pantalón, rodillera, bota alta.
    g.limb(legN.hip, legN.knee, legN.ankle, 3, 2, '#3a3236', '#4a4246');
    g.line([legN.knee[0], legN.knee[1] + 1.5], legN.ankle, C.le1, 2);
    g.blob(legN.knee[0] + 0.3, legN.knee[1], 1.3, C.kn);
    g.px(legN.knee[0], legN.knee[1] - 0.6, '#8a8a92');
    g.boot(legN, C.le1, C.le2, '#120c0a');

    // Torso: abrigo con solapas abiertas, chaleco oscuro.
    const sx = Math.sin(lean), up = (u) => [lerp(hip[0], neck[0], u), lerp(hip[1], neck[1], u)];
    const w0 = up(0), w1 = up(1);
    g.poly([[w1[0] - 3.5, w1[1]], [w1[0] + 3, w1[1] + 0.5], [w0[0] + 3, w0[1]], [w0[0] - 3.5, w0[1]]], C.co1);
    g.poly([[w1[0] - 0.5, w1[1] + 1], [w1[0] + 2.5, w1[1] + 1], [w0[0] + 2.5, w0[1] - 0.5], [w0[0] + 0.5, w0[1] - 0.5]], C.pa1); // chaleco
    g.line([w1[0] - 1, w1[1] + 1], [w0[0] + 0, w0[1] - 1], C.co2); // solapa
    g.line([w1[0] - 3, w1[1] + 1], [w0[0] - 3, w0[1] - 1], C.co2);
    // Canana cruzada con balas de latón.
    const bA = [w1[0] - 3, w1[1] + 0.5], bB = [w0[0] + 2.5, w0[1] - 0.5];
    g.line(bA, bB, C.le0, 2);
    for (let u = 0.15; u < 0.95; u += 0.22) g.px(lerp(bA[0], bB[0], u), lerp(bA[1], bB[1], u) - 0.5, C.br1);
    // Cinturón con hebilla y cartuchera.
    g.line([w0[0] - 3.5, w0[1] - 0.5], [w0[0] + 3, w0[1] - 0.5], C.le0, 2);
    g.px(w0[0] + 0.5, w0[1] - 0.5, C.br1);
    g.rect(w0[0] - 3, w0[1] + 0.5, w0[0] - 1.5, w0[1] + 1.5, C.le0);

    // Faldón delantero (lado cercano), por encima del muslo.
    cloth(g, [[hip[0] - 3.6, hip[1] - 0.5], [hip[0] - 2, hip[1] - 0.5]], 6, 0.6 + trail * 0.7, t + 1, C.co1, null, { amp: 0.6 });
    g.line([hip[0] - 3.6, hip[1]], [hip[0] - 3.8 - trail * 0.5, hip[1] + 5], C.co2);

    // Pañuelo y cuello del abrigo.
    g.poly([[neck[0] - 2.5, neck[1] - 0.5], [neck[0] + 2.5, neck[1] - 0.5], [neck[0] + 2, neck[1] + 2], [neck[0] - 2, neck[1] + 2]], C.sc1);
    g.line([neck[0] - 2, neck[1] - 0.5], [neck[0] + 1, neck[1] - 0.5], C.sc2);
    g.px(neck[0] - 2.5 - trail * 0.4, neck[1] + 2.5, C.sc0); // punta del pañuelo
    g.line([neck[0] - 3.5, neck[1] - 1], [neck[0] - 3.5, neck[1] + 1.5], C.co2); // cuello alzado

    // Cabeza: cara en 3/4 a la derecha, gafas ámbar bajo el ala y pañuelo hasta la barbilla.
    const hx = head[0], hy = head[1];
    g.blob(hx + 0.3, hy + 0.3, 3.3, C.skin1);
    g.rect(hx - 3, hy - 2, hx - 0.5, hy + 3, C.skin0); // lado de la cara en sombra (pelo y oreja)
    g.rect(hx - 3, hy - 2, hx - 1, hy + 1, C.hat0); // pelo oscuro en la nuca
    g.px(hx - 1, hy + 0.5, C.skin0);
    g.rect(hx + 0, hy + 0.5, hx + 3, hy + 1.5, C.skin2); // pómulo iluminado
    g.px(hx + 3.5, hy + 1, C.skin1); // nariz
    g.rect(hx - 2.5, hy + 2, hx + 3.2, hy + 4, C.sc1); // pañuelo sube a la barbilla
    g.line([hx - 1.5, hy + 2], [hx + 3, hy + 2], C.sc2);
    // Gafas: montura y dos cristales ámbar.
    g.line([hx - 2.5, hy - 0.5], [hx + 3.5, hy - 0.5], C.gog0);
    g.rect(hx + 0, hy - 1, hx + 2, hy + 0.5, C.gog0);
    g.px(hx + 0.5, hy - 0.5, o.glint ? C.gog2 : C.gog1); g.px(hx + 1.5, hy - 0.5, C.gog1);
    g.px(hx + 3, hy - 0.5, C.gog1);
    // Sombrero: copa con abolladura y ala ancha que cae un poco hacia delante.
    const ht = hy - 3;
    g.poly([[hx - 3, ht - 4], [hx + 2.5, ht - 4.3], [hx + 3.3, ht + 0.5], [hx - 3.5, ht + 0.5]], C.hat1);
    g.line([hx - 2.5, ht - 4.1], [hx + 2, ht - 4.4], C.hat2);
    g.px(hx - 0.5, ht - 4, C.hat0);
    g.line([hx - 2.5, ht - 3], [hx - 2.5, ht - 1], C.hat2);
    g.line([hx - 3.4, ht - 0.6], [hx + 3.3, ht - 0.6], C.band);
    g.poly([[hx - 7, ht + 0.4], [hx + 6.5, ht], [hx + 7.5, ht + 1.6], [hx - 6.5, ht + 1.6]], C.hat1);
    g.line([hx - 6.5, ht + 0.4], [hx + 5.5, ht], C.hat2);
    g.line([hx - 6.5, ht + 1.6], [hx + 7.5, ht + 1.6], C.hat0);

    // Rifle y brazo cercano (empuñadura).
    const rf = rifle(g, o.grip, o.aim, o.flash || 0);
    g.limb(armN.sh, armN.el, armN.hand, 2, 2, C.co1, C.co2);
    g.blob(armN.hand[0], armN.hand[1], 1.2, C.le1);
    g.px(armN.hand[0] - 0.5, armN.hand[1] - 0.7, C.le2);
    if (o.shell) g.px(o.shell[0], o.shell[1], C.br1);
    // Humo del cañón.
    for (const [x, y, c] of o.smoke || []) g.px(x, y, c);
    return b;
  }

  // Calcula manos relativas al hombro para sujetar el rifle por grip con ángulo aim.
  function holding(pose, grip, aim, fore = 8) {
    const S = skeleton(pose);
    const fg = [grip[0] + Math.cos(aim) * fore, grip[1] + Math.sin(aim) * fore];
    return { ...pose, handN: [grip[0] - S.armN.sh[0], grip[1] - S.armN.sh[1]], handF: [fg[0] - S.armF.sh[0], fg[1] - S.armF.sh[1]], bendN: -1, bendF: -1 };
  }
  const gripAt = (S, dx, dy) => [S.hip[0] + dx, S.hip[1] + dy];

  const out = { idle: [], walk: [], attack: [] };

  // Reposo: piernas abiertas, rifle cruzado hacia abajo, respira y el abrigo ondea.
  for (let i = 0; i < 8; i++) {
    const ph = (i / 8) * Math.PI * 2, br = Math.sin(ph) > 0.3 ? 1 : 0;
    const base = { lean: 0.03, legN: { t: -0.22, k: 0.1 }, legF: { t: 0.28, k: 0.12 }, breath: br, dy: br ? 0 : 0 };
    const S = skeleton(base);
    const grip = gripAt(S, 0.5, -2 - br * 0.5), aim = 0.42;
    const pose = holding(base, grip, aim, 7);
    out.idle.push(draw(pose, { t: ph, grip, aim, trail: 0, glint: i === 2 || i === 3 }));
  }

  // Caminar: trote con el rifle cruzado al pecho, apuntando al frente y un poco abajo.
  for (let i = 0; i < 8; i++) {
    const w = walkPose(i, { A: 0.62, lean: 0.14 });
    const base = { lean: w.lean, legN: w.legN, legF: w.legF };
    const S = skeleton(base);
    const sway = Math.sin(w.phase * 2) * 0.4;
    const grip = gripAt(S, 1 + Math.sin(w.phase) * 0.3, -3 + sway), aim = 0.18 + w.swing * 0.04;
    const pose = holding(base, grip, aim, 7);
    out.walk.push(draw(pose, { t: w.phase * 2, grip, aim, trail: 1.3 + Math.cos(w.phase * 2) * 0.5, glint: false }));
  }

  // Disparo: sube el rifle al hombro, dispara con fogonazo y retroceso, cae el casquillo y vuelve.
  const seq = [
    { aim: -0.02, gy: -5.5, back: 0, flash: 0 },
    { aim: -0.05, gy: -6, back: 0, flash: 1 },
    { aim: -0.2, gy: -6.5, back: -1.2, flash: 0.6, shell: [1, -4] },
    { aim: -0.12, gy: -6, back: -0.8, flash: 0, shell: [-1, -6] },
    { aim: -0.05, gy: -6, back: -0.3, flash: 0, shell: [-3, -3] },
    { aim: 0, gy: -5.5, back: 0, flash: 0 },
  ];
  seq.forEach((s, i) => {
    const base = { lean: 0.05 + s.back * 0.04, dx: s.back, legN: { t: -0.3, k: 0.15 }, legF: { t: 0.35, k: 0.2 } };
    const S = skeleton(base);
    const grip = gripAt(S, 1.5 + s.back * 0.5, s.gy), aim = s.aim;
    const pose = holding(base, grip, aim, 8);
    const smoke = [];
    if (i >= 2) {
      const m = [grip[0] + 16, grip[1] - 1];
      const u = i - 2, sx = m[0] + u * 0.8, sy = m[1] - 1 - u * 1.6;
      const c1 = u < 2 ? '#a49eaa' : '#6a6672', c2 = u < 2 ? '#6a6672' : '#46424e';
      smoke.push([sx, sy, c1], [sx + 1, sy, c2], [sx, sy + 1, c2]);
      if (u > 0) smoke.push([sx - 1.5, sy + 2, c2]);
    }
    out.attack.push(draw(pose, { t: i, grip, aim, flash: s.flash, trail: 0.3, shell: s.shell && [grip[0] + s.shell[0], grip[1] + s.shell[1]], smoke }));
  });
  return out;
}
