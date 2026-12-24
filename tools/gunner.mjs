// Pistolero pintado con Codixel a partir de su hoja de referencia: sombrero de ala ancha sobre una capucha, cara en
// sombra con ojos ámbar, esclavina y guardapolvo raídos, canana con balas de latón y rodilleras de acero.
// Un juego de animaciones por arma (pistolas, escopeta y francotirador) más la pose de espaldas del Desenfundado Letal.
import { W, H, GROUND, CX, skeleton, walkPose, painter, cloth, util } from './clases.mjs';

const C = {
  hat0: '#241e1c', hat1: '#3c342f', hat2: '#5e5248', band: '#8a5230',
  hd0: '#262324', hd1: '#3e3a39', hd2: '#57524e',
  face: '#0a070c', eye: '#ffa628', eyeHi: '#fff0a0',
  sc0: '#4a2c20', sc1: '#74482f', sc2: '#956444',
  co0: '#1c1919', co1: '#302b29', co2: '#4a433d', co3: '#665c52',
  pa0: '#1c181c', pa1: '#302b31', pa2: '#433d44',
  le0: '#3a2216', le1: '#64401f', le2: '#8a5c30',
  kn0: '#6a6a76', kn1: '#b0b0bc', br1: '#e0b050', br2: '#fff0b0',
  wd0: '#4a2612', wd1: '#7e4a24', wd2: '#b0743a',
  mt0: '#2a2a34', mt1: '#565664', mt2: '#8e8e9e', mt3: '#d0d0dc',
  fl0: '#ff8a20', fl1: '#ffd060', fl2: '#fff8d0', lens: '#7ad8ff',
};

export function gunner(P, hex) {
  const { lerp, TAU } = util;
  const axis = (o, a) => {
    const d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
    return (u, v = 0) => [o[0] + d[0] * u + n[0] * v, o[1] + d[1] * u + n[1] * v];
  };
  function blaze(g, at, u, v, k) {
    g.blob(...at(u + 1.6 * k, v), 2.2 * k, C.fl0);
    g.blob(...at(u + 1.2 * k, v), 1.4 * k, C.fl1);
    g.line(at(u, v), at(u + 4.4 * k, v), C.fl2);
    g.px(...at(u + 2 * k, v - 2.2 * k), C.fl1); g.px(...at(u + 2 * k, v + 2.2 * k), C.fl1);
  }

  // ---------- Armas: o = empuñadura, a = ángulo ----------
  const guns = {
    revolver(g, o, a, flash) {
      const at = axis(o, a);
      g.line(at(-1, 0.4), at(-1.6, 2.4), C.wd1, 2);
      g.line(at(0, -0.4), at(3, -0.4), C.mt1, 2);
      g.px(...at(1.5, 0.4), C.mt0);
      g.line(at(3, -0.8), at(8, -0.8), C.mt2); g.line(at(3, 0), at(6, 0), C.mt1);
      g.line(at(1, -1.4), at(7, -1.4), C.mt3);
      if (flash) blaze(g, at, 9, -0.8, flash * 0.85);
    },
    escopeta(g, o, a, flash, pump = 0) {
      const at = axis(o, a);
      g.poly([at(-5.5, 0), at(0, -1), at(0, 1.2), at(-5, 3)], C.wd1);
      g.line(at(-5, 0), at(-0.5, -0.8), C.wd2);
      g.line(at(0, -0.4), at(4, -0.4), C.mt1, 3);
      g.line(at(4, -1.4), at(13, -1.4), C.mt3); g.line(at(4, -0.6), at(13, -0.6), C.mt1); g.line(at(4, 0.4), at(13, 0.4), C.mt2);
      g.line(at(6 - pump, 1.2), at(9 - pump, 1.2), C.wd1, 2); g.line(at(6 - pump, 0.8), at(9 - pump, 0.8), C.wd2);
      g.px(...at(1, 1.6), C.mt0); g.px(...at(4, -0.4), C.br1);
      if (flash) { blaze(g, at, 14, -0.6, flash * 1.25); g.line(at(15, -2.4), at(18, -4 * flash), C.fl1); g.line(at(15, 1.4), at(18, 3.4 * flash), C.fl1); }
    },
    franco(g, o, a, flash) {
      const at = axis(o, a);
      g.poly([at(-6, -0.4), at(0, -0.8), at(0, 1.2), at(-4, 2), at(-6, 2)], C.wd1);
      g.line(at(-5.6, -0.4), at(-0.5, -0.7), C.wd2);
      g.line(at(0, 0), at(9, 0), C.wd1, 2); g.line(at(1, -0.6), at(9, -0.6), C.wd2);
      g.line(at(4, -1.2), at(18, -1.2), C.mt2); g.line(at(9, -0.4), at(17, -0.4), C.mt1);
      g.px(...at(18, -1.2), C.mt3); g.px(...at(17, -2), C.mt1);
      g.line(at(0, -3.2), at(6, -3.2), C.mt0, 2); g.line(at(0, -3.8), at(6, -3.8), C.mt2);
      g.px(...at(6.6, -3.2), C.lens); g.px(...at(2, -2), C.mt1); g.px(...at(5, -2), C.mt1);
      g.px(...at(1.5, 1.5), C.mt0); g.px(...at(9.5, -0.2), C.br1);
      if (flash) blaze(g, at, 19, -1.2, flash);
    },
  };

  // Arma larga colgada a la espalda: la culata asoma sobre el hombro.
  function slung(g, neck, hip) {
    const a = [neck[0] - 7.5, neck[1] - 4.5], b = [hip[0] + 3, hip[1] + 4];
    g.line(a, [lerp(a[0], b[0], 0.35), lerp(a[1], b[1], 0.35)], C.wd1, 3);
    g.line([a[0], a[1] - 1], [lerp(a[0], b[0], 0.3), lerp(a[1], b[1], 0.3) - 1], C.wd2);
    g.line([lerp(a[0], b[0], 0.35), lerp(a[1], b[1], 0.35)], b, C.mt1, 2);
  }

  // o: { w, near, far, t, trail, glint, shell, smoke }. near y far: { grip, aim, flash } de lo que lleva cada mano.
  function draw(pose, o) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), S = skeleton(pose);
    const { hip, neck, head, legN, legF, armN, armF, lean } = S;
    const t = o.t || 0, trail = o.trail || 0, long = o.w !== 'pistolas';

    if (o.w !== 'franco') slung(g, neck, hip);
    // Guardapolvo por detrás de las piernas, con el bajo roto.
    cloth(g, [[hip[0] - 4, hip[1] - 2], [hip[0] - 2.4, hip[1] - 1], [hip[0] - 0.6, hip[1] - 1], [hip[0] + 1.6, hip[1] - 1]], 8, 1.2 + trail * 1.4, t, C.co0, null, { tatter: 2, amp: 0.8 });

    // Brazo lejano; con pistolas lleva la suya.
    if (!long && o.far) guns.revolver(g, o.far.grip, o.far.aim, o.far.flash);
    g.limb(armF.sh, armF.el, armF.hand, 2, 2, C.co0);
    g.blob(armF.hand[0], armF.hand[1], 1.2, C.le0);

    // Piernas: pantalón oscuro, rodillera de acero y bota alta.
    g.limb(legF.hip, legF.knee, legF.ankle, 3, 2, C.pa0);
    g.line([legF.knee[0], legF.knee[1] + 1.5], legF.ankle, C.le0, 2);
    g.blob(legF.knee[0] + 0.4, legF.knee[1], 1.2, C.kn0);
    g.boot(legF, C.le0, '#4e301a', '#120c0a');
    g.limb(legN.hip, legN.knee, legN.ankle, 3, 2, C.pa1, C.pa2);
    g.line([legN.knee[0], legN.knee[1] + 1.5], legN.ankle, C.le1, 2);
    g.blob(legN.knee[0] + 0.4, legN.knee[1], 1.6, C.kn0); g.px(legN.knee[0], legN.knee[1] - 0.6, C.kn1);
    g.boot(legN, C.le1, C.le2, '#120c0a');

    // Torso: chaleco, cinturón con hebilla y cartuchera.
    const up = (u) => [lerp(hip[0], neck[0], u), lerp(hip[1], neck[1], u)], w0 = up(0), w1 = up(1);
    g.poly([[w1[0] - 3.5, w1[1]], [w1[0] + 3, w1[1] + 0.5], [w0[0] + 3, w0[1]], [w0[0] - 3.5, w0[1]]], C.co1);
    g.poly([[w1[0], w1[1] + 1], [w1[0] + 2.6, w1[1] + 1], [w0[0] + 2.6, w0[1] - 0.5], [w0[0] + 0.5, w0[1] - 0.5]], C.pa1);
    g.line([w0[0] - 3.5, w0[1] - 0.5], [w0[0] + 3, w0[1] - 0.5], C.le1, 2);
    g.px(w0[0] + 1, w0[1] - 0.5, C.kn1);
    // Faldón cercano, sobre el muslo.
    cloth(g, [[hip[0] - 4, hip[1] - 0.5], [hip[0] - 2.8, hip[1] - 0.5], [hip[0] - 1.4, hip[1] - 0.5]], 7, 0.8 + trail, t + 1, C.co1, null, { tatter: 1.5, amp: 0.7 });
    g.line([hip[0] - 3.8, hip[1]], [hip[0] - 4.2 - trail * 0.7, hip[1] + 5], C.co2);
    g.rect(w0[0] - 1.5, w0[1] + 0.5, w0[0], w0[1] + 3, C.le0); g.px(w0[0] - 1, w0[1] + 0.5, C.le2);

    // Esclavina raída sobre los hombros y canana cruzada.
    const fl = trail * 0.6 + Math.sin(t) * 0.4;
    g.poly([[neck[0] - 3, neck[1] - 1], [neck[0] + 3, neck[1] - 0.5], [neck[0] + 4, neck[1] + 2.5], [neck[0] + 1.5, neck[1] + 3.5], [neck[0] - 1, neck[1] + 3], [neck[0] - 3, neck[1] + 5], [neck[0] - 5 - fl, neck[1] + 4]], C.co2);
    g.line([neck[0] - 3, neck[1]], [neck[0] - 5 - fl, neck[1] + 3.5], C.co3);
    const bA = [neck[0] - 3, neck[1] + 1], bB = [w0[0] + 2.5, w0[1] - 1.5];
    g.line(bA, bB, C.le0, 2);
    for (let u = 0.05; u < 1; u += 0.2) g.px(lerp(bA[0], bB[0], u), lerp(bA[1], bB[1], u) - 0.5, C.br1);

    // Embozo y punta suelta de la bufanda.
    g.poly([[neck[0] - 3, neck[1] - 1], [neck[0] + 3, neck[1] - 1], [neck[0] + 2.5, neck[1] + 1.4], [neck[0] - 2.5, neck[1] + 1.4]], C.sc1);
    g.line([neck[0] - 2, neck[1] - 0.8], [neck[0] + 2, neck[1] - 0.8], C.sc2);
    g.line([neck[0] - 3, neck[1]], [neck[0] - 5 - trail * 1.2, neck[1] + 1 + Math.sin(t + 1) * 0.8], C.sc0);

    // Cabeza: capucha, cara en sombra y ojos encendidos bajo el ala.
    const hx = head[0], hy = head[1];
    g.blob(hx - 0.2, hy + 0.4, 3.7, C.hd1);
    g.line([hx - 3.4, hy - 1], [hx - 3.4, hy + 2.5], C.hd2);
    g.rect(hx - 0.8, hy - 1.5, hx + 3, hy + 2.6, C.face);
    g.line([hx - 1.4, hy - 1], [hx - 1, hy + 3], C.hd0);
    g.rect(hx - 1, hy + 2.6, hx + 2.8, hy + 3.6, C.sc0);
    g.line([hx + 0.2, hy + 0.2], [hx + 1, hy + 0.4], o.glint ? C.eyeHi : C.eye); g.px(hx + 2.8, hy + 0.3, o.glint ? C.eyeHi : C.eye);
    // Sombrero de copa abollada y ala muy ancha, con las puntas caídas.
    const ht = hy - 2.6;
    g.poly([[hx - 3.2, ht - 4], [hx - 1, ht - 4.8], [hx + 0.6, ht - 4], [hx + 2.4, ht - 4.8], [hx + 3.6, ht + 0.5], [hx - 3.8, ht + 0.5]], C.hat1);
    g.line([hx - 3, ht - 3.8], [hx - 1, ht - 4.6], C.hat2); g.line([hx - 3, ht - 3], [hx - 3.2, ht - 1], C.hat2);
    g.line([hx + 0.6, ht - 3.8], [hx + 0.6, ht - 2], C.hat0);
    g.line([hx - 3.6, ht - 0.6], [hx + 3.5, ht - 0.6], C.band);
    g.poly([[hx - 8, ht + 1.6], [hx - 5, ht], [hx + 5.4, ht], [hx + 8.4, ht + 1.8], [hx + 5, ht + 1.6], [hx - 5, ht + 1.6]], C.hat1);
    g.line([hx - 7, ht + 0.8], [hx - 4.5, ht], C.hat2); g.line([hx - 4.5, ht], [hx + 5, ht], C.hat2);
    g.line([hx - 5, ht + 1.6], [hx + 5, ht + 1.6], C.hat0);

    // Arma y brazo cercano.
    if (o.near) guns[long ? o.w : 'revolver'](g, o.near.grip, o.near.aim, o.near.flash, o.near.pump);
    g.limb(armN.sh, armN.el, armN.hand, 2, 2, C.co1, C.co3);
    g.line([lerp(armN.el[0], armN.hand[0], 0.4), lerp(armN.el[1], armN.hand[1], 0.4)], armN.hand, C.le1, 2);
    g.blob(armN.hand[0], armN.hand[1], 1.2, C.le1); g.px(armN.hand[0] - 0.5, armN.hand[1] - 0.7, C.le2);
    if (o.nade) { g.blob(o.nade[0], o.nade[1], 1.8, C.mt1); g.px(o.nade[0] - 0.6, o.nade[1] - 0.6, C.mt3); g.px(o.nade[0] + 0.6, o.nade[1] - 2, C.fl1); }
    for (const [x, y, c] of o.smoke || []) g.px(x, y, c);
    return b;
  }

  // Lleva las manos a las empuñaduras. fore: dónde sujeta la mano lejana un arma larga.
  function hold(base, near, far, fore) {
    const S = skeleton(base), pose = { ...base, bendN: -1, bendF: -1 };
    const f = far || [near.grip[0] + Math.cos(near.aim) * fore, near.grip[1] + Math.sin(near.aim) * fore];
    if (near) pose.handN = [near.grip[0] - S.armN.sh[0], near.grip[1] - S.armN.sh[1]];
    pose.handF = [f[0] - S.armF.sh[0], f[1] - S.armF.sh[1]];
    return pose;
  }
  const smokeAt = (m, u) => {
    const x = m[0] + u * 0.8, y = m[1] - 1 - u * 1.6, a = u < 2 ? '#a49eaa' : '#6a6672', c = u < 2 ? '#6a6672' : '#46424e';
    return [[x, y, a], [x + 1, y, c], [x, y + 1, c], [x - 1.5, y + 2, c]];
  };

  function weaponSet(w) {
    const out = { idle: [], walk: [], attack: [], special: [] }, two = w === 'pistolas', fore = w === 'franco' ? 8 : 6.5;
    const put = (list, base, near, far, o) => {
      const pose = hold(base, near, far && far.grip, fore);
      list.push(draw(pose, { w, near, far, ...o }));
    };
    // Reposo: pistolas bajas a los lados o arma larga cruzada; respira y la ropa ondea.
    for (let i = 0; i < 8; i++) {
      const t = (i / 8) * TAU, br = Math.sin(t) > 0.3 ? 1 : 0, dy = -br * 0.5;
      const base = { lean: 0.03, legN: { t: -0.26, k: 0.1 }, legF: { t: 0.3, k: 0.12 }, breath: br }, { hip } = skeleton(base), o = { t, glint: i === 2 || i === 3 };
      if (two) put(out.idle, base, { grip: [hip[0] - 4.5, hip[1] + dy], aim: 1.15 }, { grip: [hip[0] + 6, hip[1] - 1 + dy], aim: 0.75 }, o);
      else put(out.idle, base, { grip: [hip[0] + 0.5, hip[1] - 2 + dy], aim: w === 'franco' ? 0.36 : 0.45 }, null, o);
    }
    // Trote con la ropa hacia atrás.
    for (let i = 0; i < 8; i++) {
      const k = walkPose(i, { A: 0.64, lean: 0.16 }), base = { lean: k.lean, legN: k.legN, legF: k.legF }, { hip } = skeleton(base), s = Math.sin(k.phase), dy = Math.sin(k.phase * 2) * 0.4;
      const o = { t: k.phase * 2, trail: 1.5 + Math.cos(k.phase * 2) * 0.5 };
      if (two) put(out.walk, base, { grip: [hip[0] - 1 - s * 2.6, hip[1] - 1 + dy], aim: 0.6 + s * 0.2 }, { grip: [hip[0] + 5 + s * 1.6, hip[1] - 3 + dy], aim: 0.3 - s * 0.2 }, o);
      else put(out.walk, base, { grip: [hip[0] + 1 + s * 0.3, hip[1] - 3 + dy], aim: 0.2 + k.swing * 0.04 }, null, o);
    }
    // Disparo.
    if (two) {
      // Las dos al frente: fogonazo de la cercana y luego de la lejana.
      [[0, 0], [1, 0], [0.5, 0], [0, 1], [0, 0.5], [0, 0]].forEach(([fn, ff], i) => {
        const base = { lean: 0.1, legN: { t: -0.42, k: 0.12 }, legF: { t: 0.5, k: 0.35 } }, { hip } = skeleton(base);
        const kn = i === 2 ? 1.4 : 0, kf = i === 4 ? 1.4 : 0;
        put(out.attack, base, { grip: [hip[0] + 6 - kn, hip[1] - 4.5 - kn * 0.4], aim: -0.02 - kn * 0.14, flash: fn }, { grip: [hip[0] + 8.5 - kf, hip[1] - 8 - kf * 0.4], aim: -0.04 - kf * 0.14, flash: ff }, { t: i, trail: 0.8, glint: true });
      });
    } else {
      const kneel = w === 'franco', L = kneel ? 19 : 14;
      [[0, 0, 0], [0, 1, 0], [-1.6, 0.6, 0], [-1.1, 0, 1], [-0.5, 0, 2.5], [0, 0, 0]].forEach(([back, flash, pump], i) => {
        const base = kneel ? { lean: 0.06 + back * 0.03, dx: back * 0.5, legN: { t: 0.05, k: 1.5 }, legF: { t: 1.25, k: 1.25 } }
          : { lean: 0.1 + back * 0.06, dx: back, legN: { t: -0.42, k: 0.15 }, legF: { t: 0.46, k: 0.28 } }, { hip } = skeleton(base);
        const near = { grip: [hip[0] + 2 + back * 0.6, hip[1] - 5.8], aim: back * (kneel ? 0.04 : 0.11), flash, pump };
        const m = [near.grip[0] + Math.cos(near.aim) * L, near.grip[1] + Math.sin(near.aim) * L - 1];
        put(out.attack, base, near, null, { t: i, trail: 0.4, glint: i < 3, smoke: i >= 2 && i < 5 ? smokeAt(m, i - 2) : [] });
      });
    }
    // Lanzar granadas: el brazo cercano va de atrás hacia delante; el arma queda en la otra mano.
    [[-5, -5, 1], [-3, -8, 1], [3, -9, 1], [7, -5, 0], [6, -1, 0]].forEach(([x, y, has], i) => {
      const base = { lean: -0.08 + i * 0.07, legN: { t: -0.4, k: 0.12 }, legF: { t: 0.45, k: 0.25 } }, S = skeleton(base), n = S.armN.sh;
      const hand = [n[0] + x, n[1] + y], far = { grip: [S.hip[0] + 6, S.hip[1] - 1], aim: 0.6 };
      const pose = { ...base, handN: [x, y], bendN: x < 0 ? 1 : -1, handF: [far.grip[0] - S.armF.sh[0], far.grip[1] - S.armF.sh[1]] };
      const b = draw(pose, { w, far, t: i, trail: 0.6, nade: has && [hand[0] * 0.95 + n[0] * 0.05, hand[1] - 1.5] });
      if (!two) { const g = painter(b, P, hex); guns[w](g, [S.hip[0] + 3, S.hip[1] - 1], 0.5, 0); g.blob(S.hip[0] + 6, S.hip[1] + 0.5, 1.2, C.le0); }
      out.special.push(b);
    });
    return out;
  }

  // De espaldas: abrigo largo, arma cruzada y las pistolas apuntando al suelo.
  function back(i) {
    const b = new P.Buf(W, H), g = painter(b, P, hex), t = (i / 8) * TAU, s = Math.sin(t), y0 = GROUND, x = CX;
    for (const k of [-1, 1]) {
      g.line([x + k * 2.4, y0 - 8], [x + k * 3, y0 - 1], C.le0, 3); g.line([x + k * 3 - 1, y0], [x + k * 3 + 1, y0], '#120c0a', 2);
      // Brazos caídos con un revólver en cada mano.
      g.limb([x + k * 4.6, y0 - 17], [x + k * 6.6, y0 - 13], [x + k * 7.2, y0 - 9.5], 2, 2, k < 0 ? C.co2 : C.co1, k < 0 ? C.co3 : null);
      g.line([x + k * 7.2, y0 - 9], [x + k * 8.2, y0 - 7], C.mt1, 2); g.line([x + k * 8.2, y0 - 7], [x + k * 9.4, y0 - 2.5], C.mt3);
      g.blob(x + k * 7.2, y0 - 9.4, 1.2, C.le1);
    }
    cloth(g, [-4.5, -3, -1, 1, 3, 4.5].map((u) => [x + u, y0 - 18]), 15.5, 0, t, C.co1, C.co0, { tatter: 2, amp: 1 });
    cloth(g, [[x - 4.5, y0 - 10], [x - 3, y0 - 10], [x - 1, y0 - 10]], 7.5, 1 + s * 0.6, t, C.co2, null, { tatter: 1.5, amp: 0.8 });
    cloth(g, [[x + 1, y0 - 10], [x + 3, y0 - 10], [x + 4.5, y0 - 10]], 7.5, -1.2 + s * 0.6, t + 2, C.co2, C.co1, { tatter: 1.5, amp: 0.8 });
    g.line([x, y0 - 9], [x, y0 - 3], C.co0);
    g.line([x - 4.5, y0 - 10.5], [x + 4.5, y0 - 10.5], C.le1, 2); g.px(x, y0 - 10.5, C.br1);
    // Esclavina.
    g.poly([[x - 3, y0 - 20], [x + 3, y0 - 20], [x + 6, y0 - 15], [x + 3, y0 - 13.5], [x + 1, y0 - 15], [x - 2, y0 - 13], [x - 6, y0 - 15]], C.co2);
    g.line([x - 3, y0 - 19.5], [x - 6, y0 - 15.5], C.co3);
    // Rifle cruzado.
    g.line([x + 6.5, y0 - 22], [x + 2.5, y0 - 17], C.wd1, 3); g.line([x + 6, y0 - 22.6], [x + 2, y0 - 17.6], C.wd2);
    g.line([x + 2.5, y0 - 17], [x - 6, y0 - 6], C.mt1, 2); g.line([x + 2, y0 - 17.4], [x - 6, y0 - 7], C.mt2);
    g.line([x - 4, y0 - 17], [x + 4, y0 - 12], C.le0);
    // Capucha y sombrero desde atrás.
    const hy = y0 - 23 + (s > 0.3 ? -0.5 : 0);
    g.blob(x, hy + 0.6, 3.9, C.hd1); g.line([x - 3, hy - 0.5], [x - 2.6, hy + 2.6], C.hd2); g.line([x, hy], [x, hy + 3.5], C.hd0);
    g.rect(x - 3, hy + 3, x + 3, hy + 4, C.sc1);
    const ht = hy - 2;
    g.poly([[x - 3.2, ht - 4.4], [x, ht - 3.8], [x + 3.2, ht - 4.4], [x + 3.8, ht + 0.4], [x - 3.8, ht + 0.4]], C.hat1);
    g.line([x - 3, ht - 4.2], [x - 3.2, ht - 1], C.hat2); g.line([x - 3.6, ht - 0.6], [x + 3.6, ht - 0.6], C.band);
    g.poly([[x - 8.4, ht + 1.8], [x - 5, ht], [x + 5, ht], [x + 8.4, ht + 1.8], [x + 5, ht + 1.6], [x - 5, ht + 1.6]], C.hat1);
    g.line([x - 7, ht + 0.8], [x - 4.5, ht], C.hat2); g.line([x - 4.5, ht], [x + 5, ht], C.hat2); g.line([x - 5, ht + 1.6], [x + 5, ht + 1.6], C.hat0);
    return b;
  }

  const out = { ...weaponSet('pistolas'), back: Array.from({ length: 8 }, (_, i) => back(i)) };
  for (const w of ['escopeta', 'franco']) for (const [k, fr] of Object.entries(weaponSet(w))) out[`${w}_${k}`] = fr;
  return out;
}

// Efectos: fogonazo de escopeta (sale hacia la derecha y el juego lo gira) y granada.
export function efectosGunner(P, hex, { ramp, fieldFrame, polish }) {
  const FIRE = ramp(['#3a1410', '#8a2a10', '#e0621a', '#ffa83a', '#ffe080', '#fffbe8']);
  const N = 6, blast = Array.from({ length: N }, (_, i) => fieldFrame(76, 56, (dx, dy) => {
    const u = (dx + 36) / 70, k = i / (N - 1);
    if (u < 0 || u > 1) return 0;
    const half = 3 + u * 25, v = Math.abs(dy) / half;
    if (v > 1) return 0;
    const ray = 0.55 + 0.75 * P.fbm(Math.atan2(dy, dx + 40) * 9 + 5, u * 2 - i * 0.7, 3, 44);
    const front = 1 - Math.max(0, u - (0.45 + k * 0.6)) * 5, tail = 1 - Math.max(0, k * 1.15 - u) * 2.4;
    return Math.max(0, (1.25 - v * 0.8) * ray * front * tail * (1.15 - k * 0.75) - u * 0.2);
  }, FIRE, { cut: 0.2 }));
  const granada = [0, 1].map((f) => {
    const b = new P.Buf(13, 15), g = painter(b, P, hex);
    g.blob(6, 9, 4.2, '#4a4a56'); g.blob(5, 8, 2, '#8a8a98'); g.line([2, 9], [10, 9], '#2a2a34'); g.line([6, 5], [6, 13], '#2a2a34');
    g.rect(5, 3, 7, 4, '#c08a30'); g.line([7, 3], [9, 2], '#8a5c30'); g.blob(10, 1.6, f ? 1.4 : 0.8, '#ff9a30'); g.px(10, 1, '#fff0a0');
    return polish(b, { rim: 0.1 });
  });
  return { escopetazo: blast, granada };
}
