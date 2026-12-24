// Pixel art del juego, dibujado en el propio código.
// Cada sprite es una lista de filas; cada letra es un color de su paleta y '.' es transparente.
// Se construyen una vez en canvas pequeños (1 píxel = 1 píxel de arte) y se dibujan escalados sin suavizado.

import { SETS } from './sets.js';
import { GEMS } from './gemas.js';

export const K = '#0d0910'; // contorno común
export const CLASS_SCALE = 2; // escala de las clases con arte de Codixel (el resto de sprites va a 3)
export const MOB_SCALE = 2; // escala de las criaturas, NPC y decorado pintados con Codixel

export const ART = {
  // Arcanista del linaje Velado: capucha, ojos que brillan, báculo con cristal.
  player: {
    pal: { k: K, p: '#33254f', P: '#55408a', q: '#6f58ad', s: '#120d1a', e: '#8ff0ff', g: '#c9a040', w: '#6b4a2a', y: '#7fe8ff', Y: '#e8fdff', h: '#b88a6a', b: '#2a1a14' },
    frames: [
      ['.....kkkk...ky.', '....kpPPPk.kYyk', '...kpPPqPPkkyk.', '...kpkkkkPk.kw.', '..kppkseskk.kw.', '..kppksssk..kw.', '..kpppkkkpk.kw.', '.kppPPPPPpkhkw.', '.kppgPqPPpkhkw.', '.kppgPPPPpk.kw.', '.kpppgPPppk.kw.', '..kppgPPpk..kw.', '..kpppPPppk.kw.', '..kpppppppk.kw.', '...kbbk.kbbk.k.', '...kkk...kkk...'],
      ['.....kkkk...ky.', '....kpPPPk.kYyk', '...kpPPqPPkkyk.', '...kpkkkkPk.kw.', '..kppkseskk.kw.', '..kppksssk..kw.', '..kpppkkkpk.kw.', '.kppPPPPPpkhkw.', '.kppgPqPPpkhkw.', '.kppgPPPPpk.kw.', '.kpppgPPppk.kw.', '..kppgPPpk..kw.', '..kpppPPppk.kw.', '..kpppppppk.kw.', '....kbbkbbk..k.', '....kkkkkk.....'],
      ['.....kkkk...ky.', '....kpPPPk.kYyk', '...kpPPqPPkkyk.', '...kpkkkkPk.kw.', '..kppkseskk.kw.', '..kppksssk..kw.', '..kpppkkkpk.kw.', '.kppPPPPPpkhkw.', '.kppgPqPPpkhkw.', '.kppgPPPPpk.kw.', '.kpppgPPppk.kw.', '..kppgPPpk..kw.', '..kpppPPppk.kw.', '..kpppppppk.kw.', '..kbbk...kbbkk.', '..kkk.....kkk..'],
    ],
  },
  // Centinela: caballero de armadura oscura, tabardo carmesí y mandoble.
  centinela: {
    pal: { k: K, a: '#4a4a5a', A: '#8a8a9e', t: '#6a1820', T: '#9a2830', s: '#d0d0e0', S: '#c9a040', e: '#ffb050', h: '#5a5a6a', b: '#2a2228' },
    frames: [
      ['....kkkkk....k..', '...kAAAAAk..ksk.', '..kAAaaaAAk.ksk.', '..kakkkkkak.ksk.', '..kakekekak.ksk.', '..kaAkkkAak.ksk.', '.kkkaAAAakkkksk.', 'kAAkTTTTTkAkSSS.', 'kaakTTSTTkakhk..', 'kaakTTTTTkk.k...', '.kkkTTTTTk......', '...kaaaaak......', '...kaAkAak......', '..kaak.kaak.....', '..kbbk..kbbk....', '..kkk....kkk....'],
      ['....kkkkk....k..', '...kAAAAAk..ksk.', '..kAAaaaAAk.ksk.', '..kakkkkkak.ksk.', '..kakekekak.ksk.', '..kaAkkkAak.ksk.', '.kkkaAAAakkkksk.', 'kAAkTTTTTkAkSSS.', 'kaakTTSTTkakhk..', 'kaakTTTTTkk.k...', '.kkkTTTTTk......', '...kaaaaak......', '...kaAkAak......', '...kaakaak......', '...kbbkbbk......', '...kkkkkkk......'],
      ['....kkkkk....k..', '...kAAAAAk..ksk.', '..kAAaaaAAk.ksk.', '..kakkkkkak.ksk.', '..kakekekak.ksk.', '..kaAkkkAak.ksk.', '.kkkaAAAakkkksk.', 'kAAkTTTTTkAkSSS.', 'kaakTTSTTkakhk..', 'kaakTTTTTkk.k...', '.kkkTTTTTk......', '...kaaaaak......', '...kaAkAak......', '.kaak...kaak....', '.kbbk....kbbk...', '.kkk......kkk...'],
    ],
  },
  // Pistolero: abrigo largo, sombrero de ala ancha, gafas que brillan y rifle al hombro.
  gunner: {
    pal: { k: K, h: '#2a2226', H: '#4a3a40', s: '#c08a68', g: '#ff9a40', r: '#a02838', c: '#4a3a32', C: '#74604a', m: '#6a6a78', M: '#c8c8d8', b: '#1e1618', w: '#6b4a2a' },
    frames: [
      ['..........kkkkk...........', '.........kHHHHHk..........', '.........khhhhhk..........', '.......kkkkkkkkkkk........', '........ksgggggsk.........', '........ksssssssk.........', '.........krrrrrk..........', '........kcrrCcck..........', '.......kcccCCckkkkkkkkkkk.', '.......kcckCCkwwwwmMMMMMMk', '.......kcckCCcsskwkmkkkkk.', '.......kccccccck.kk.......', '........kccccccck.........', '........kcck.kcck.........', '........kbbk.kbbk.........', '........kkk...kkk.........'],
      ['..........kkkkk...........', '.........kHHHHHk..........', '.........khhhhhk..........', '.......kkkkkkkkkkk........', '........ksgggggsk.........', '........ksssssssk.........', '.........krrrrrk..........', '........kcrrCcck..........', '.......kcccCCckkkkkkkkkkk.', '.......kcckCCkwwwwmMMMMMMk', '.......kcckCCcsskwkmkkkkk.', '.......kccccccck.kk.......', '........kccccccck.........', '.........kcckcck..........', '.........kbbkbbk..........', '.........kkkkkkk..........'],
      ['..........kkkkk...........', '.........kHHHHHk..........', '.........khhhhhk..........', '.......kkkkkkkkkkk........', '........ksgggggsk.........', '........ksssssssk.........', '.........krrrrrk..........', '........kcrrCcck..........', '.......kcccCCckkkkkkkkkkk.', '.......kcckCCkwwwwmMMMMMMk', '.......kcckCCcsskwkmkkkkk.', '.......kccccccck.kk.......', '........kccccccck.........', '.......kcck...kcck........', '.......kbbk....kbbk.......', '.......kkk......kkk.......'],
    ],
  },
  // Monje Sagrado: cabeza rapada, ojos de luz, collar de cuentas, hábito azafrán y puños vendados.
  monje: {
    pal: { k: K, S: '#e0a878', s: '#c08860', e: '#fff0a0', g: '#e0b040', O: '#e07a20', d: '#a04a14', r: '#8a2020', w: '#eee6d6', b: '#3a2418' },
    frames: [
      ['.....kkkkk......', '....kSSSSSk.....', '....kSSSSsk.....', '....ksesesk.....', '....ksssssk.....', '...kgkkkkkgk....', '..kOOgOOOgOOk...', '.kOOOOgOgOOkkkk.', '.kwkOOOgOOOkwwwk', '.kwkOrrrrrOkkkk.', '..kkOOOOOOOk....', '...kOOdOOOOk....', '...kOOdOOOOk....', '...kdOk.kOdk....', '...kbbk.kbbk....', '...kkk...kkk....'],
      ['.....kkkkk......', '....kSSSSSk.....', '....kSSSSsk.....', '....ksesesk.....', '....ksssssk.....', '...kgkkkkkgk....', '..kOOgOOOgOOk...', '.kOOOOgOgOOkkkk.', '.kwkOOOgOOOkwwwk', '.kwkOrrrrrOkkkk.', '..kkOOOOOOOk....', '...kOOdOOOOk....', '...kOOdOOOOk....', '....kdOkOdk.....', '....kbbkbbk.....', '....kkkkkkk.....'],
      ['.....kkkkk......', '....kSSSSSk.....', '....kSSSSsk.....', '....ksesesk.....', '....ksssssk.....', '...kgkkkkkgk....', '..kOOgOOOgOOk...', '.kOOOOgOgOOkkkk.', '.kwkOOOgOOOkwwwk', '.kwkOrrrrrOkkkk.', '..kkOOOOOOOk....', '...kOOdOOOOk....', '...kOOdOOOOk....', '..kdOk...kOdk...', '..kbbk....kbbk..', '..kkk......kkk..'],
    ],
  },
  // Necromancer: capucha violeta con ojos verdes, costillas de hueso y guadaña.
  necromancer: {
    pal: { k: K, p: '#221b32', P: '#4b3f68', q: '#6b5c8c', e: '#7dffc0', g: '#1f7a64', b: '#a89c7c', B: '#d8ceac', w: '#76563a', h: '#46c08c', m: '#35606a', M: '#46c08c', d: '#483238' },
    frames: [
      ['......kkkk..kkkk', '.....kpPPPk.kmmMk', '....kpPPqPkkwkkmM', '....kPkkkkPkwk.km', '....kPkekekkwk..k', '....kpkkkkpkwk...', '...kpgPPPPgkwk...', '..kpPkbBbBkhhk...', '..kpPkBbBbPkwk...', '.khkPkbBbBkkwk...', '.kgkpwbwwbwkwk...', '..k.kpPgPppkwk...', '....kpPgPppkwk...', '...kpp.kg.ppkk...', '...kdk....kdk....', '...kkk....kkk....'],
      ['......kkkk..kkkk', '.....kpPPPk.kmmMk', '....kpPPqPkkwkkmM', '....kPkkkkPkwk.km', '....kPkekekkwk..k', '....kpkkkkpkwk...', '...kpgPPPPgkwk...', '..kpPkbBbBkhhk...', '..kpPkBbBbPkwk...', '.khkPkbBbBkkwk...', '.kgkpwbwwbwkwk...', '..k.kpPgPppkwk...', '....kpPgPppkwk...', '....kpPgPpk.k....', '....kdk.kdk......', '....kkk.kkk......'],
      ['......kkkk..kkkk', '.....kpPPPk.kmmMk', '....kpPPqPkkwkkmM', '....kPkkkkPkwk.km', '....kPkekekkwk..k', '....kpkkkkpkwk...', '...kpgPPPPgkwk...', '..kpPkbBbBkhhk...', '..kpPkBbBbPkwk...', '.khkPkbBbBkkwk...', '.kgkpwbwwbwkwk...', '..k.kpPgPppkwk...', '....kpPgPppkwk...', '..kpp..kg..ppk...', '..kdk......kdk...', '..kkk......kkk...'],
    ],
  },
  // Druida: astas de ciervo, hombreras de hojas y cayado con cristal verde.
  druida: {
    pal: { k: K, a: '#8e6c48', H: '#5a3826', S: '#c88c64', e: '#8dffb0', L: '#66a542', l: '#417a34', b: '#333f55', w: '#735034', g: '#17884e', G: '#8dffb0' },
    frames: [['.a...a....kkk..', '.aa.aa...kgGgk.', '..a.a..a.kgGgk.', '..akkkka..kwk..', '..kHHHHk..kwk..', '..kHeSek..kwk..', '..kHSSSk..kwk..', '.kLLHHLLk.kwk..', 'kLlLbbLlLkkwk..', '.klkbbbklSSwk..', '.kbkwwwkbkkwk..', '..kkllGkk.kwk..', '...kllGk..kwk..', '..kwk.kwk.kwk..', '..kkk.kkk..k...'], ['.a...a....kkk..', '.aa.aa...kgGgk.', '..a.a..a.kgGgk.', '..akkkka..kwk..', '..kHHHHk..kwk..', '..kHeSek..kwk..', '..kHSSSk..kwk..', '.kLLHHLLk.kwk..', 'kLlLbbLlLkkwk..', '.klkbbbklSSwk..', '.kbkwwwkbkkwk..', '..kkllGkk.kwk..', '...kllGk..kwk..', '...kwkwk..kwk..', '...kkkkk...k...'], ['.a...a....kkk..', '.aa.aa...kgGgk.', '..a.a..a.kgGgk.', '..akkkka..kwk..', '..kHHHHk..kwk..', '..kHeSek..kwk..', '..kHSSSk..kwk..', '.kLLHHLLk.kwk..', 'kLlLbbLlLkkwk..', '.klkbbbklSSwk..', '.kbkwwwkbkkwk..', '..kkllGkk.kwk..', '...kllGk..kwk..', '.kwk...kwkkwk..', '.kkk...kkk.k...']],
  },
  // Gnarlo: necrófago encorvado de piel ocre.
  grunt: {
    pal: { k: K, o: '#8a5a32', O: '#b07a44', d: '#4e3020', r: '#ff3a2a', w: '#e8dcc0', c: '#d8d0b8' },
    frames: [
      ['..............', '....kkkk......', '...kdoook.....', '..kdooOOok....', '..kdorOrOk....', '..kdooOOok....', '...kdwdwk.....', '..kdooooddk...', '.kdoooOOoodk..', 'kcdoooOOoodck.', 'kc.kdooooodkc.', '...kdooddok...', '...kdk..kdk...', '...kk....kk...'],
      ['..............', '..............', '....kkkk......', '...kdoook.....', '..kdooOOok....', '..kdorOrOk....', '..kdooOOok....', '...kdwdwk.....', '..kdooooddk...', '.kdoooOOoodk..', 'kcdoooOOoodck.', 'kc.kdooddodkc.', '...kdk..kdk...', '....kk..kk....'],
    ],
  },
  // Larva del pozo: gusano pálido.
  swarm: {
    pal: { k: K, l: '#7a9a4a', L: '#a8c868', d: '#4a6030', r: '#ff4040' },
    frames: [
      ['............', '...kkkkkk...', '..kllLLllk..', '.kllLLLLllkk', 'kllllllllrlk', 'kldldldllllk', '.kkkkkkkkkk.'],
      ['............', '............', '..kkkkkkkk..', '.kllLLLLllkk', 'kllLLLLllrlk', 'kldldldllllk', '.kkkkkkkkkk.'],
    ],
  },
  // Osario tirador: esqueleto con arco y ojos verdes.
  archer: {
    pal: { k: K, b: '#bdb497', B: '#e4dcc0', d: '#6e6650', g: '#6aff9a', w: '#7a5230', s: '#d0c8b0' },
    frames: [
      ['....kkkk....k.', '...kBBBBk..kw.', '..kBkBBkBk.k.w', '..kBgkkgBk.k.s', '...kBddBk..k.s', '....kbbk...k.s', '..kkbBBbkk.k.s', '.kbbkBBkbbbbbs', '.kb.kbbk...k.s', '....kBBk...k.s', '....kbbk...k.w', '...kbkkbk..kw.', '...kb..bk...k.', '..kbk..kbk....', '..kk....kk....'],
      ['..............', '....kkkk....k.', '...kBBBBk..kw.', '..kBkBBkBk.k.w', '..kBgkkgBk.k.s', '...kBddBk..k.s', '....kbbk...k.s', '..kkbBBbkk.k.s', '.kbbkBBkbbbbbs', '.kb.kbbk...k.s', '....kBBk...k.w', '...kbkkbk..kw.', '...kb..bk...k.', '...kbk.kbk....', '...kk...kk....'],
    ],
  },
  // Cornúpeta: bestia cornuda violácea.
  brute: {
    pal: { k: K, m: '#5a3478', M: '#7a4aa0', d: '#2e1a40', h: '#d8ccb0', y: '#ffd040', w: '#e8dcc0' },
    frames: [
      ['....h..........h....', '....hh........hh....', '.....hh.kkkk.hh.....', '......hkmmmmkh......', '.....kdmMMMMmdk.....', '.....kdmyMMymdk.....', '.....kdmMMMMmdk.....', '......kdwkkwdk......', '...kkkdmmmmmmdkkk...', '..kdmmmmMMMMmmmmdk..', '.kdmmmmMMMMMMmmmmdk.', '.kdmmkmMMMMMMmkmmdk.', '.kdmk.kmMMMMmk.kmdk.', '.kddk.kmmmmmmk.kddk.', '..kk..kdmmmmdk..kk..', '......kdmkkmdk......', '.....kdmk..kmdk.....', '.....kdmk..kmdk.....', '.....kkkk..kkkk.....'],
      ['....................', '....h..........h....', '....hh........hh....', '.....hh.kkkk.hh.....', '......hkmmmmkh......', '.....kdmMMMMmdk.....', '.....kdmyMMymdk.....', '.....kdmMMMMmdk.....', '......kdwkkwdk......', '...kkkdmmmmmmdkkk...', '..kdmmmmMMMMmmmmdk..', '.kdmmmmMMMMMMmmmmdk.', '.kdmmkmMMMMMMmkmmdk.', '.kddk.kmMMMMmk.kddk.', '..kk..kmmmmmmk..kk..', '......kdmmmmdk......', '.....kdmk..kmdk.....', '.....kkkk..kkkk.....', '....................'],
    ],
  },
  // Heraldo de la Grieta: coloso acorazado con corona de cuernos.
  guardian: {
    pal: { k: K, a: '#3a3440', A: '#5a5266', c: '#8a1a1a', C: '#c02828', y: '#ffe060', h: '#e8dcc0', g: '#c9a040', d: '#1a1418' },
    frames: [
      ['..h.....h......h.....h..', '..hh....hh....hh....hh..', '...hh...hkkkkkkh...hh...', '....hhkkgAAAAAAgkkhh....', '.....kaAAAAAAAAAAak.....', '.....kaAkkkkkkkkAak.....', '.....kakyykkkkyykak.....', '.....kaAkkkkkkkkAak.....', '......kaAAAAAAAAak......', '..kkkkkkaagaagaakkkkkk..', '.kAAakcccCCCCCCcccakAAk.', 'kAAAakcccCCggCCcccakAAAk', 'kaAAkkccCCCggCCCcckkAAak', 'kaak.kccCCCCCCCCcck.kaak', 'kaak.kcccCCCCCCccck.kaak', '.kk..kcccccccccccck..kk.', '.....kdccccaaccccdk.....', '.....kaaAk.kk.kAaak.....', '.....kaAak....kaAak.....', '....kaaAak....kaAaak....', '....kkkkk......kkkkk....'],
      ['........................', '..h.....h......h.....h..', '..hh....hh....hh....hh..', '...hh...hkkkkkkh...hh...', '....hhkkgAAAAAAgkkhh....', '.....kaAAAAAAAAAAak.....', '.....kaAkkkkkkkkAak.....', '.....kakyykkkkyykak.....', '.....kaAkkkkkkkkAak.....', '......kaAAAAAAAAak......', '..kkkkkkaagaagaakkkkkk..', '.kAAakcccCCCCCCcccakAAk.', 'kAAAakcccCCggCCcccakAAAk', 'kaAAkkccCCCggCCCcckkAAak', 'kaak.kccCCCCCCCCcck.kaak', '.kk..kcccCCCCCCccck..kk.', '.....kdccccccccccdk.....', '.....kaaAk.kk.kAaak.....', '....kaaAak....kaAaak....', '....kkkkk......kkkkk....'],
    ],
  },
  // ----- Colmena de Ceniza (bestiario alternativo) -----
  // Obrera de ceniza: escarabajo de caparazón agrietado con brasas.
  escarabajo: {
    pal: { k: K, C: '#5e3e2c', c: '#3a2620', h: '#9a6a40', e: '#ffd060', E: '#ff7a20', l: '#2a1a14' },
    frames: [
      ['...k......k...', '....k....k....', '....kkkkkk....', '...kCCCCCCk...', '...kCeCCeCk...', '..lkkcccckkl..', '.l.kCChCCCk.l.', '..kCChCECCCk..', '.lkCChCECCCkl.', 'l.kCCCCECCCk.l', '..kcCCCECCck..', '...kccEEcck...', '..l.kkkkkk.l..'],
      ['...k......k...', '....k....k....', '....kkkkkk....', '...kCCCCCCk...', '...kCeCCeCk...', '.l.kkcccckk.l.', '..lkCChCCCkl..', '..kCChCECCCk..', 'l.kCChCECCCk.l', '.lkCCCCECCCkl.', '..kcCCCECCck..', '...kccEEcck...', '.l..kkkkkk..l.'],
    ],
  },
  // Chispa alada: avispa de fuego.
  chispa: {
    pal: { k: K, E: '#ff7a20', F: '#ffd040', C: '#3a2620', e: '#fff0a0', w: '#c8b890', W: '#f0e8c8', l: '#2a1a14' },
    frames: [
      ['....wW.Ww...', '...wWWkWWw..', '.kkkkkkkkkk.', 'kEEkEEkCCekk', 'kFEkFEkCCCk.', '.kkkkkkkkk..', '..l.l..l....'],
      ['............', '............', '.kkkkkkkkkk.', 'kEEkEEkCCekk', 'kFEkFEkCCCk.', '.kkwWWkWWw..', '..lwWw.Ww...'],
    ],
  },
  // Escupidor: insecto hinchado con un saco de ácido ardiente.
  escupidor: {
    pal: { k: K, C: '#5e3e2c', c: '#3a2620', e: '#ffd060', d: '#1a0e0a', E: '#d86a18', F: '#ffb030', l: '#2a1a14' },
    frames: [
      ['..............', '.....kkkk.....', '....kCCCCk....', '...kCeCCeCk...', '...kCCCCCCk...', '....kkddkk....', '..kkkEEEEkk...', '.kEEFFFFEEEk..', '.kEFFFFFFEEk..', '.kEEFFFFEEEk..', '..kkEEEEEkk...', '...kCCCCCk....', '..lkCk.kCkl...', '..l.kk.kk.l...', '..............'],
      ['..............', '..............', '.....kkkk.....', '....kCCCCk....', '...kCeCCeCk...', '...kCCCCCCk...', '...kkkddkkk...', '.kkEEEEEEEEk..', 'kEEFFFFFFFEEk.', 'kEFFFFFFFFEEk.', '.kEEFFFFFEEk..', '..kkkkkkkkk...', '...kCCCCCk....', '..lkCk.kCkl...', '..l.kk.kk.l...'],
    ],
  },
  // Mantis carapacho: depredador de guadañas que embiste.
  mantis: {
    pal: { k: K, C: '#5e3e2c', c: '#3a2620', h: '#9a6a40', e: '#ffd060', d: '#1a0e0a', E: '#ff7a20', H: '#e0d0a0', l: '#2a1a14' },
    frames: [
      ['....................', '........kkkk........', '.......kCCCCk.......', '......kCeCCeCk......', '......kCCCCCCk......', '.......kCddCk.......', '..kk....kCCk....kk..', '.kHk...kCCCCk...kHk.', '.kHHk.kCChCCCk.kHHk.', '..kHHkCCChCCCCkHHk..', '...kHHkCChCCCkHHk...', '....kkkCCECCCkkk....', '......kCCECCCk......', '......kcCECCck......', '......kccEEcck......', '.......kcccck.......', '......lk.kk.kl......', '.....l.l....l.l.....', '....l..l....l..l....'],
      ['....................', '.kk.....kkkk.....kk.', 'kHk....kCCCCk....kHk', 'kHHk..kCeCCeCk..kHHk', '.kHHk.kCCCCCCk.kHHk.', '..kHHk.kCddCk.kHHk..', '...kHHk.kCCk.kHHk...', '....kkkkCCCCkkkk....', '......kCChCCCk......', '......kCChCCCk......', '......kCChCCCk......', '......kCCECCCk......', '......kCCECCCk......', '......kcCECCck......', '......kccEEcck......', '.......kcccck.......', '.......lkkkkl.......', '......l.l..l.l......', '.....l..l..l..l.....'],
    ],
  },
  // Reina de la Colmena: soberana alada con abdomen de brasa.
  reina: {
    pal: { k: K, C: '#5e3e2c', c: '#3a2620', h: '#e0c070', e: '#ffe060', d: '#1a0e0a', E: '#d86a18', F: '#ffc040', w: '#a89878', W: '#e8dcb8', l: '#2a1a14' },
    frames: [
      ['...h......h..h......h...', '...hh....hh..hh....hh...', '....hh..kkkkkkkk..hh....', '.....hkkCCCCCCCCkkh.....', '......kCCeeCCeeCCk......', '......kCCeeCCeeCCk......', '......kcCCCCCCCCck......', '.......kcCddddCck.......', '.ww.....kkCCCCkk.....ww.', 'wWWw..kkCCCCCCCCkk..wWWw', 'wWWWwkCCChCCCChCCCkwWWWw', '.wWWWkCCChCEECChCCkWWWw.', '..wWkkCCCCEFFECCCCkkWw..', '...wk.kCCCEFFECCCk.kw...', '....k.kEEEEFFEEEEk.k....', '......kEFFFFFFFFEk......', '......kEEFFFFFFEEk......', '.......kEEEFFEEEk.......', '......lkkEEEEEEkkl......', '.....l..kkkkkkkk..l.....', '....l..............l....'],
      ['........................', '...h......h..h......h...', '...hh....hh..hh....hh...', '....hh..kkkkkkkk..hh....', '.....hkkCCCCCCCCkkh.....', '......kCCeeCCeeCCk......', '......kCCeeCCeeCCk......', '......kcCCCCCCCCck......', '.......kcCddddCck.......', '......kkkCCCCCCkkk......', '.....kCCCCCCCCCCCCk.....', 'w...kCCChCCCCChCCCCk...w', 'Ww..kCChCCEECCChCCCk..wW', 'WWwwkkCCCCEFFECCCCkkwwWW', 'WWWWk.kCCCEFFECCCk.kWWWW', '.wwwk.kEEEEFFEEEEk.kwww.', '......kEFFFFFFFFEk......', '......kEEFFFFFFEEk......', '.......kEEEFFEEEk.......', '......lkkEEEEEEkkl......', '.....l.lkkkkkkkkl.l.....'],
    ],
  },
  // ----- Abismo Ahogado (bestiario alternativo) -----
  // Ahogado: marinero hundido cubierto de algas.
  ahogado: {
    pal: { k: K, s: '#8ab8a0', e: '#a0fff0', b: '#123030', a: '#1e4a4a', A: '#2f7a6a', W: '#5a8a3a' },
    frames: [
      ['..............', '....kkkkk.....', '...kWssssk....', '..kWWssssk....', '..kWsesesk....', '..kWsssssk....', '...kWsbsk.....', '..kaAAAAaak...', '.kaAAWAAAaak..', 'ksaAAWAAAaask.', 'ks.kaWAAAakssk', '...kaWaaaak...', '...kak..kak...', '...kk....kk...'],
      ['..............', '..............', '....kkkkk.....', '...kWssssk....', '..kWWssssk....', '..kWsesesk....', '..kWsssssk....', '...kWsbsk.....', '..kaAAAAaak...', '.kaAAWAAAaak..', 'ksaAAWAAAaask.', 'ks.kaWaaaakssk', '...kak..kak...', '....kk..kk....'],
    ],
  },
  // Sanguijuela del abismo.
  sanguijuela: {
    pal: { k: K, a: '#2a5a4a', A: '#4a8a6a', b: '#163028', r: '#d04050' },
    frames: [
      ['............', '...kkkkkk...', '..kaaAAaak..', '.kaAAAAAaakk', 'kaaaaaaaarrk', 'kbabababaaak', '.kkkkkkkkkk.'],
      ['............', '............', '..kkkkkkkk..', '.kaAAAAAAakk', 'kaaAAAAaarrk', 'kbabababaaak', '.kkkkkkkkkk.'],
    ],
  },
  // Sirena de la marea: hechicera con báculo de coral.
  sirena: {
    pal: { k: K, s: '#8ab8a0', e: '#a0fff0', a: '#1e4a4a', A: '#2f7a6a', W: '#4a8a5a', C: '#ff7a8a', c: '#c04a5a', p: '#c8b8a0' },
    frames: [
      ['....kkkk...kk.', '...kWWWWk.kCck', '..kWsssWWkkcCk', '..kWesesWk.kk.', '..kWssssWk..p.', '...kWsssk...p.', '..kkAAAAkk..p.', '.ksskAAkssssp.', '.ks.kAAk....p.', '....kAAk....p.', '...kaAAak...p.', '..kaaAAaak..p.', '.kaaAAAAaak.p.', '.kaAaaaaAak...', '..kkkkkkkk....'],
      ['....kkkk...kk.', '...kWWWWk.kCck', '..kWsssWWkkcCk', '..kWesesWk.kk.', '..kWssssWk..p.', '...kWsssk...p.', '..kkAAAAkk..p.', '.ksskAAkssssp.', '.ks.kAAk....p.', '....kAAk....p.', '...kaAAak...p.', '...kaAAaak..p.', '..kaaAAAAak.p.', '..kaaAaaAak...', '..kkkkkkkk....'],
    ],
  },
  // Cangrejo de roca: caparazón con percebes y pinzas enormes.
  cangrejo: {
    pal: { k: K, R: '#2a6a7a', r: '#1a4050', e: '#a0fff0', h: '#c8d8c0' },
    frames: [
      ['.kkk............kkk.', 'kRRRk..........kRRRk', 'kRrkRk........kRkrRk', 'kRRkRk........kRkRRk', '.kRRk..........kRRk.', '..kRk...k..k...kRk..', '...kRk..e..e..kRk...', '....kRkkkkkkkkRk....', '...kkRRRRRRRRRRkk...', '..kRRRRhRRRRhRRRRk..', '.kRRRhRRRRRRRRhRRRk.', '.krRRRRRRRRRRRRRRrk.', '..krrrRRRRRRRRrrrk..', '...kkkrrrrrrrrkkk...', '..kRk.kkkkkkkk.kRk..', '.kRk..kRk..kRk..kRk.', '.kk...kk....kk...kk.'],
      ['....................', '.kkk............kkk.', 'kRRRk..........kRRRk', 'kRrkRk........kRkrRk', 'kRRkRk........kRkRRk', '.kRRk...k..k...kRRk.', '..kRk...e..e...kRk..', '...kRkkkkkkkkkkRk...', '...kkRRRRRRRRRRkk...', '..kRRRRhRRRRhRRRRk..', '.kRRRhRRRRRRRRhRRRk.', '.krRRRRRRRRRRRRRRrk.', '..krrrRRRRRRRRrrrk..', '...kkkrrrrrrrrkkk...', '...kRkkkkkkkkkkRk...', '..kRk.kRk..kRk.kRk..', '..kk..kk....kk..kk..'],
    ],
  },
  // Leviatán de la Marea: serpiente colosal que emerge del agua negra.
  leviatan: {
    pal: { k: K, a: '#1e4a4a', A: '#2f7a6a', s: '#8ab8a0', e: '#a0fff0', h: '#e8dcc0', w: '#f0f0e0', d: '#0a1418', f: '#3a8a7a', F: '#6ac0a0', b: '#123a52', B: '#3a8ab0' },
    frames: [
      ['.......hk......kh.......', '.......hhk....khh.......', '........hkkkkkkh........', '......kkAAAAAAAAkk......', '.....kAAAAAAAAAAAAk.....', '....kAAeeAAAAAAeeAAk....', '....kAAAeAAAAAAeAAAk....', '....kaAAAAAAAAAAAAak....', '....kakwkwkwkwkwkwak....', '....kakddddddddddkak....', '....kakwkwkwkwkwkwak....', '..f..kaAAAAAAAAAAak..f..', '.fFf.kaAAsssssAAAak.fFf.', 'fFFFfkaAssssssssAakfFFFf', '.fFFkkaAssssssssAakkFFf.', '..fk.kaAAssssssAAak.kf..', '.....kaaAAAAAAAAaak.....', '..bbbkkaaaaaaaaaakkbbb..', '.bBBbbbkkkkkkkkkkbbbBBb.', 'bBbbBBbbbBBbbBBbbbBBbbBb', '.bbbbbbbbbbbbbbbbbbbbbb.'],
      ['........................', '.......hk......kh.......', '.......hhk....khh.......', '........hkkkkkkh........', '......kkAAAAAAAAkk......', '.....kAAAAAAAAAAAAk.....', '....kAAeeAAAAAAeeAAk....', '....kAAAeAAAAAAeAAAk....', '....kaAAAAAAAAAAAAak....', '....kakwkwkwkwkwkwak....', '....kakddddddddddkak....', '....kakwkwkwkwkwkwak....', '.f...kaAAAAAAAAAAak...f.', 'fFf..kaAAsssssAAAak..fFf', 'FFFffkaAssssssssAakffFFF', 'fFFkkkaAssssssssAakkkFFf', '.fk..kaAAssssssAAak..kf.', '..bbbkkaaaaaaaaaakkbbb..', '.bbBBbbkkkkkkkkkkbbBBbb.', 'BbbBBbbBBbbbBBbbBBbbbBBb', '.bbbbbbbbbbbbbbbbbbbbbb.'],
    ],
  },
  // ----- Asalto a los antiguos -----
  // Azrakhar, el Ala Carmesí: demonio alado de piel rojo oscuro, cuernos de hueso y ojos de brasa.
  demonio: {
    pal: { k: K, r: '#5a0e12', R: '#8a1a1e', h: '#c0452e', w: '#2e0a14', W: '#5e1424', b: '#e0d0b0', B: '#a8987a', e: '#ffb020', E: '#fff4a0', d: '#2a0608', c: '#e8e0d0' },
    frames: [
      ['k...........b........b...........k', 'kk...........b......b...........kk', 'kWk..........bb....bb..........kWk', 'kWWk.........bBB..BBb.........kWWk', 'kWwWk.......kkbBkkBbkk.......kWwWk', 'kWwwWk......krrRRRRrrk......kWwwWk', 'kWwwwWk.....krRRRRRRrk.....kWwwwWk', 'kWwwwwWk....krEeRReErk....kWwwwwWk', 'kWwwwwwWk...krRRRRRRrk...kWwwwwwWk', 'kWwwwwwwWk...krdccdrk...kWwwwwwwWk', 'kWwwwwwwwWkkkkrrddrrkkkkWwwwwwwwWk', 'kWwwkwwwwkRRhRRrRRrRRhRRkwwwwkwwWk', 'kWwk.kwwwkRhRRRrRRrRRRhRkwwwk.kwWk', 'kWk...kwwkRhRRRrrrrRRRhRkwwk...kWk', 'kk.....kkkRhRRrrrrrrRRhRkkk.....kk', 'k.......kcRRRRrrddrrRRRRck.......k', '.......kcckRRrrddddrrRRkcck.......', '........kk.kRrrddddrrRk.kk........', '..........kRrrkk..kkrrRk..........', '..........kRrrk....krrRk..........', '.........kRrrrk....krrrRk.........', '.........kcckck....kckcck.........'],
      ['..........b............b..........', '...........b..........b...........', '...........bb........bb...........', '............bBB....BBb............', '............kkbBkkBbkk............', '............krrRRRRrrk............', '..kkkk......krRRRRRRrk......kkkk..', '.kWWWWkk....krEeRReErk....kkWWWWk.', 'kWwwwwWWkk..krRRRRRRrk..kkWWwwwwWk', 'kWwwwwwwwWk..krdccdrk..kWwwwwwwwWk', 'kWwwwwwwwwWkkkrrddrrkkkWwwwwwwwwWk', 'kWwwwwwwwwwkRhRRrrRRhRkwwwwwwwwwWk', 'kWwwwwwwwwkRhRRRrrRRRhRkwwwwwwwwWk', 'kWwkwwkwwkRRhRRRrrRRRhRRkwwkwwkwWk', 'kWk.kk.kkkRhRRrrrrrrRRhRkkk.kk.kWk', 'kk......kcRRRRrrddrrRRRRck......kk', '.......kcckRRrrddddrrRRkcck.......', '........kk.kRrrddddrrRk.kk........', '..........kRrrkk..kkrrRk..........', '..........kRrrk....krrRk..........', '.........kRrrrk....krrrRk.........', '.........kcckck....kckcck.........'],
    ],
  },
  // Nyxara, la Súcubo del Velo: humanoide de piel rosada, cuernos de hueso y alas violetas.
  sucubo: {
    pal: { k: K, b: '#e0d0b0', B: '#a8987a', h: '#2a1030', s: '#c87890', S: '#a05070', e: '#ff60c0', m: '#e04070', W: '#5a1a4a', w: '#2e0c2a', d: '#1e0a22', D: '#3a1440', g: '#c9a040', c: '#e8d8e0' },
    frames: [
      ['...........b......b...........', '..........bb......bb..........', '..........bBkkkkkkBb..........', '..........kkhhhhhhkk..........', 'W........khhhhhhhhhhk........W', 'WW......khhhhhhhhhhhhk......WW', 'WwW.....khhsssssssshhk.....WwW', 'WwwW....khseSssssSeshk....WwwW', 'WwwwW...khhsssssssshhk...WwwwW', 'WwwwwW..khhhssmmsshhhk..WwwwwW', 'WwwwwwW.khhkksssskkhhk.WwwwwwW', 'WwwwwwwWkkkdssddssdkkkWwwwwwwW', 'WwwkwwwwkssdddDDdddsskwwwwkwwW', 'Wwk.kwwkssksdgDDgdsksskwwk.kwW', 'Wk...kkss.kdDDDDDDdk.sskk...kW', 'W.......kckddddddddkck.......W', '........kcksDDddDDskck........', '.........kksdDDDDdskk.........', '..........kdddDDdddk..........', '..........kddDDDDddk..........', '..........kddddddddk..........', '..........kssk..kssk..........', '..........kssk..kssk..........', '..........ksk....ksk..........', '..........kSk....kSk..........', '.........kddk....kddk.........'],
      ['...........b......b...........', '..........bb......bb..........', '..........bBkkkkkkBb..........', '..........kkhhhhhhkk..........', '.........khhhhhhhhhhk.........', '........khhhhhhhhhhhhk........', '..kkkk..khhsssssssshhk..kkkk..', '.kWWWWkkkhseSssssSeshkkkWWWWk.', 'kWwwwwwWkhhsssssssshhkWwwwwwWk', 'kWwwwwwwWkhhssmmsshhkWwwwwwwWk', 'kWwwwwwwwkhkksssskkhkwwwwwwwWk', 'kWwwwwwwwwkkdsddsdkkwwwwwwwwWk', 'kWwkwwkwwkssddDDddsskwwkwwkwWk', 'kWk.kk.kkssksdDDdsksskk.kk.kWk', 'kk......kssdgDDDDgdssk......kk', '........kckddddddddkck........', '........kcksDDddDDskck........', '.........kksdDDDDdskk.........', '..........kdddDDdddk..........', '..........kddDDDDddk..........', '..........kddddddddk..........', '..........kssk..kssk..........', '..........kssk..kssk..........', '..........ksk....ksk..........', '..........kSk....kSk..........', '.........kddk....kddk.........'],
    ],
  },
  // Morthis, el Segador Velado: nigromante de capucha negra, ojos verdes y una guadaña enorme.
  necro: {
    pal: { k: K, H: '#2e2c3a', h: '#16141c', d: '#040406', E: '#7dff8a', G: '#3a9a50', w: '#4a3424', S: '#d0d8e0', s: '#7a8490', p: '#b8c0a8' },
    frames: [
      ['...........kkkkkkkkkkkkkk.....', '..........kSSSSSSSSSSSSSS.....', '........kSSssssssssssskkwk....', '.......kSkkkkkkk.......kwk....', '......kSkHHHHHHHk......kwk....', '......kHhhhhhhhhHk.....kwk....', '......kHhkkkkkkhHk.....kwk....', '.....kHhkddddddkhHk....kwk....', '.....kHhkdEddEdkhHk....kwk....', '.....kHhkddddddkhHk....kwk....', '.....kHhhkddddkhhHk....kwk....', '....kHHhhhkkkkhhhHHk...kwk....', '....kHhhhhhhhhhhhhHk...kwk....', '...kHhhhhhhhhhhhhhhHkkppwk....', '...kHhhhhhhhhhhhhhhHkkppwk....', '...kHhhGhhhhhhhhGhhHk..kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhhGhhhhhhGhhhhHk.kwk....', '..kHhhhhGhhhhhhGhhhhHk.kwk....', '..kHhhhhhGhhhhGhhhhhHk.kwk....', '..kkHhhhhGhhhhGhhhhHkk.kwk....', '...kHkhhkGkhhkGkhhkHk..kwk....', '...kk.kk.kk..kk.kk.kk..kwk....'],
      ['...........kkkkkkkkkkkkkk.....', '..........kSSSSSSSSSSSSSS.....', '........kSSssssssssssskkwk....', '.......kSkkkkkkk.......kwk....', '......kSkHHHHHHHk......kwk....', '......kHhhhhhhhhHk.....kwk....', '......kHhkkkkkkhHk.....kwk....', '.....kHhkddddddkhHk....kwk....', '.....kHhkdEddEdkhHk....kwk....', '.....kHhkddddddkhHk....kwk....', '.....kHhhkddddkhhHk....kwk....', '....kHHhhhkkkkhhhHHk...kwk....', '....kHhhhhhhhhhhhhHk...kwk....', '...kHhhhhhhhhhhhhhhHkkppwk....', '...kHhhhhhhhhhhhhhhHkkppwk....', '...kHhhGhhhhhhhhGhhHk..kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhGhhhhhhhhGhhhHk.kwk....', '..kHhhhhGhhhhhhGhhhhHk.kwk....', '..kHhhhhGhhhhhhGhhhhHk.kwk....', '..kHhhhhhGhhhhGhhhhhHk.kwk....', '..kkHhhhhGhhhhGhhhhHkk.kwk....', '...kHhkhhkGkkGkhhkhHk..kwk....', '....kk.kk.kkkk.kk.kk...kwk....'],
    ],
  },
  // Draventh, el Caballero Negro (solo si no carga el arte de Codixel): armadura negra, cuernos y visera azul.
  caballero: {
    pal: { k: K, a: '#232838', A: '#363d52', h: '#7a84a0', b: '#3aa0ff', B: '#c8ecff', c: '#0c0e16' },
    frames: [
      ['..h........h..', '..h........h..', '...h.kkkk.h...', '...hkAAAAkh...', '....kAkkAk....', '....kbkkbk....', '..kkkaAAakkk..', '.kAAaaBbaaAAk.', 'kcAaaabbaaaAck', 'kcakAAAAAAkack', 'kcakaaaaaaakck', 'kccaakaakaacck', 'kccaaa..aaacck', 'kcckak..kakcck', 'kc.kak..kak.ck', 'kb.kk....kk.bk'],
    ],
  },
  // Malakar, el Bufón del Caos (solo si no carga el arte de Codixel): cuernos con cascabeles, cara blanca y rayas.
  malakar: {
    pal: { k: K, r: '#8f1c2a', R: '#b52c36', w: '#ece2cc', o: '#ffb030', g: '#d8a030', p: '#4c3f86' },
    frames: [
      ['..RRR....RRR..', '.RrkRR..RRkrR.', '.Rk.kRkkRk.kR.', '.g..kwwwwk..g.', '....kowwok....', '....kwRRwk....', '....kRkkRk....', '..kwwwwwwwwk..', '.kRwkrggrkwRk.', '.kRkkrrrrkkRk.', '.kwk.kggk.kwk.', '.....pppp.....', '....pRwwRp....', '....Rwk.wRk...', '....kwk.kwk...', '...rrk...krr..'],
    ],
  },
  // Mandoble flotante de Draventh.
  mandoble: {
    pal: { k: K, s: '#626c8a', S: '#9aa6c4', b: '#3aa0ff', a: '#232838' },
    frames: [
      ['..kk..', '.kSbk.', '.kSbk.', '.kSbk.', '.kSbk.', '.kSbk.', '.kSbk.', '.kSbk.', '.kSbk.', 'kkkkkk', 'kaaaak', '..ka..', '..ka..', '..kb..', '..kk..'],
    ],
  },
  // Jaula con un civil dentro (barra 10 de Morthis).
  jaula: {
    pal: { k: K, M: '#6a6a7a', m: '#3a3a48', s: '#d0a080', e: '#1a1010', c: '#7a5a3a' },
    frames: [
      ['..kkkkkkkkkk..', '.kMMMMMMMMMMk.', '.kmkmkkkmkmkk.', '.km.m.ss.m.mk.', '.km.mssssm.mk.', '.km.mseesm.mk.', '.km.mssssm.mk.', '.km.m.cc.m.mk.', '.km.mccccm.mk.', '.kmcmccccmcmk.', '.km.mccccm.mk.', '.km.m.cc.m.mk.', '.km.mc..cm.mk.', '.kMMMMMMMMMMk.', 'kkkkkkkkkkkkkk'],
    ],
  },
  // Mago del culto: encapuchado que canaliza un rayo frío hacia su pilar.
  mago: {
    pal: { k: K, P: '#3a2a6a', p: '#24184a', e: '#7fe8ff', b: '#7fe8ff', B: '#d8fcff', g: '#8a70d0' },
    frames: [
      ['....kkkk....', '...kPPPPk...', '..kPppppPk..', '..kPkkkkPk..', '..kpkeekpk..', '..kPkkkkPk..', '.kkPPppPPkk.', 'kbkPpPPpPkbk', 'kBkpPPPPpkBk', '.kkpPPPPpkk.', '..kpPPgPpk..', '..kpPPgPpk..', '.kppPPgPPpk.', '.kpPPPgPPpk.', 'kppPPPPPPppk', 'kkkkkkkkkkkk'],
      ['....kkkk....', '...kPPPPk...', '..kPppppPk..', '..kPkkkkPk..', '..kpkeekpk..', '..kPkkkkPk..', '.kkPPppPPkk.', 'BkkPpPPpPkkB', 'bBkpPPPPpkBb', '.kkpPPPPpkk.', '..kpPPgPpk..', '..kpPPgPpk..', '.kppPPgPPpk.', '.kpPPPgPPpk.', 'kppPPPPPPppk', 'kkkkkkkkkkkk'],
    ],
  },
  // Pilar de sangre antigua: obelisco con un cristal que cura al jefe mientras su mago vive.
  pilar: {
    pal: { k: K, C: '#9fdcff', c: '#4a7ad0', S: '#4a4a6a', s: '#2e2e48', d: '#1a1a2c', r: '#8a6ad8' },
    frames: [
      ['.....kk.....', '....kCCk....', '...kCcCck...', '...kCcCck...', '....kCck....', '.....kk.....', '..kkkkkkkk..', '..kSSSSSsk..', '...kSrsSk...', '...kSssSk...', '...kSrsSk...', '...kSssdk...', '...kSrsdk...', '...kSssdk...', '...kSrsdk...', '...kSssdk...', '...kSrsdk...', '...kSssdk...', '..kSSsssdk..', '.kSSsssssdk.', 'kSSSsssssddk', 'kkkkkkkkkkkk'],
    ],
  },
  // ----- Campamento -----
  herrero: {
    pal: { k: K, s: '#b07a5a', S: '#d09a78', b: '#8a5a2a', B: '#c08040', a: '#4a3020', A: '#6a4a30', h: '#7a7a8a', H: '#b0b0c0', w: '#5a3a20', e: '#1a1010', p: '#3a2a2a' },
    frames: [
      ['................', '.....kkkkk......', '....kSSSSSk.....', '....kSeSeSk.....', '....ksSSSsk..kk.', '...kbBbbbBbk.khk', '...kbbBBBbbkkHhk', '..kskbbbbbkskwkk', '.kSskaAAAaksskw.', '.ksk.kaAAak.kkw.', '..kk.kaAAak..kw.', '.....kaaaak.....', '.....kpkkpk.....', '.....kpk.kpk....', '....kkk...kkk...', '................'],
      ['................', '................', '.....kkkkk......', '....kSSSSSk..kk.', '....kSeSeSk.khk.', '....ksSSSskkHhk.', '...kbBbbbBbkkwk.', '..kskbBBBbkskw..', '.kSskbbbbbksskw.', '.ksk.kaAAak.kkw.', '..kk.kaAAak..kw.', '.....kaaaak.....', '.....kpkkpk.....', '.....kpk.kpk....', '....kkk...kkk...', '................'],
    ],
  },
  encantadora: {
    pal: { k: K, t: '#1f5a5a', T: '#2f8a80', g: '#c9a040', s: '#c8a088', e: '#a0fff0', o: '#7ff0e0', O: '#e8fffa', w: '#5a3a20', d: '#123838' },
    frames: [
      ['.......k......kk', '......kTk....kOk', '.....kTTk....kok', '....kTTTTk....k.', '...kTTTTTTk...w.', '..kkkkkkkkkk..w.', '....ksesesk...w.', '....ksssssk...w.', '...ktTTgTTtk.kw.', '..ktTTTgTTTtkkw.', '..ktTTTgTTTtk.w.', '..kttTTgTTttk.w.', '..ktTTTTTTTtk.w.', '..kdttttttttdkw.', '..kkkkkkkkkkkk..', '................'],
      ['.......k.....kk.', '......kTk...kOk.', '.....kTTk...kok.', '....kTTTTk...k..', '...kTTTTTTk..w..', '..kkkkkkkkkk.w..', '....ksesesk..w..', '....ksssssk..w..', '...ktTTgTTtkkw..', '..ktTTTgTTTtkw..', '..ktTTTgTTTtkw..', '..kttTTgTTttkw..', '..ktTTTTTTTtkw..', '..kdttttttttdkw.', '..kkkkkkkkkkkk..', '................'],
    ],
  },
  tent: {
    pal: { k: K, c: '#5a4a3a', C: '#7a6648', d: '#2a2018', r: '#6a1820', w: '#4a3020' },
    frames: [['...........kk...........', '..........kCck..........', '.........kCCcck.........', '........kCCCccck........', '.......kCCCCcccck.......', '......kCCCCrccccck......', '.....kCCCCCrcccccck.....', '....kCCCCCkdkcccccck....', '...kCCCCCkdddkcccccck...', '..kCCCCCkdddddkcccccck..', '.kCCCCCkdddddddkcccccck.', 'kCCCCCkdddddddddkcccccck', 'kkkkkkkkkkkkkkkkkkkkkkkk', '.w....................w.']],
  },
  tree: {
    pal: { k: K, g: '#1c3424', G: '#2a4a32', h: '#3a6040', t: '#3a2818' },
    frames: [['......kk......', '.....kGgk.....', '....kGGggk....', '....khGggk....', '...kGGGgggk...', '..kGhGGggggk..', '...kkGGggkk...', '..kGGhGGgggk..', '.kGhGGGgggggk.', 'kGGGGGGggggggk', '.kkGhGGgggkk..', '.kGGGGGGggggk.', 'kGhGGGGgggggggk', 'kkkkkkkkkkkkkk', '.....ktk......', '.....ktk......', '....kkkkk.....']],
  },
  forge: {
    pal: { k: K, s: '#3a3444', S: '#5a5266', f: '#ff7a20', F: '#ffd060', d: '#1a1418' },
    frames: [['..kkkkkkkkkkkk..', '.kSSSSSSSSSSSSk.', '.kSssssssssssSk.', '.kSsskkkkkkssSk.', '.kSskfFFFFfksSk.', '.kSskFFffFFksSk.', '.kSskfffffFksSk.', '.kSskkkkkkkksSk.', '.kSssssssssssSk.', 'kSSSSSSSSSSSSSSk', 'kddddddddddddddk', 'kkkkkkkkkkkkkkkk']],
  },
  anvil: {
    pal: { k: K, m: '#4a4a58', M: '#8a8a9c', d: '#2a2a34', w: '#4a3020' },
    frames: [['kkkkkkkkkkk.', 'kMMMMMMMMMMk', '.kmmmmmmmmk.', '...kmmmmk...', '...kmddmk...', '..kwwwwwwk..', '..kkkkkkkk..']],
  },
  table: {
    pal: { k: K, w: '#4a3020', W: '#6a4a30', o: '#7ff0e0', O: '#e8fffa', c: '#1f5a5a', g: '#c9a040' },
    frames: [['.....kkkk.......', '....kOooOk......', '....koOook......', '....kooook......', '.....kkkk.......', '....kgggg k.....', 'kkkkkkkkkkkkkkkk', 'kWWWWWWWWWWWWWWk', 'kccccccccccccccck', '.kwk........kwk.', '.kwk........kwk.', '.kkk........kkk.']],
  },
  logs: {
    pal: { k: K, w: '#5a3a20', W: '#7a5230', s: '#3a3444' },
    frames: [['.kk......kk.', 'kWWkk..kkWWk', 'kwwWWkkWWwwk', '.kkwwWWwwkk.', 'skkkkkkkkkks', '.ss......ss.']],
  },
  crate: {
    pal: { k: K, w: '#5a3a20', W: '#7a5230' },
    frames: [['kkkkkkkkkk', 'kWWWWWWWWk', 'kWkwwwwkWk', 'kWwkwwkwWk', 'kWwwkkwwWk', 'kWwwkkwwWk', 'kWwkwwkwWk', 'kWkwwwwkWk', 'kWWWWWWWWk', 'kkkkkkkkkk']],
  },
  rock: {
    pal: { k: K, s: '#3a3444', S: '#5a5266' },
    frames: [['..kkkk..', '.kSSssk.', 'kSSsssskk', 'kSsssssk', '.kkkkkk.']],
  },
  altar: {
    pal: { k: K, s: '#3a3444', S: '#5a5266', d: '#221e2a' },
    frames: [['.....kk.....', '....kCck....', '...kCCcck...', '...kCccck...', '....kCck....', '.....kk.....', '............', '..kkkkkkkk..', '..kSSSSSSk..', '...ksSSsk...', '...ksssdk...', '...ksssdk...', '..kSssssdk..', '.kSSsssssdk.', '.kkkkkkkkkk.']],
  },
  globe: {
    pal: { k: K, r: '#b0102a', R: '#ff3050', w: '#ffd0d8' },
    frames: [['..kkk..', '.kRwRk.', 'kRwRRrk', 'kRRRrrk', 'krRrrrk', '.krrrk.', '..kkk..']],
  },
  skull: { pal: { k: K, b: '#8a8270', B: '#b0a890' }, frames: [['.kkkk.', 'kBBBbk', 'kBkkBk', 'kbBBbk', '.kbbk.']] },
  bones: { pal: { k: K, b: '#7a7262', B: '#a09880' }, frames: [['kk....kk', 'kBkkkkBk', 'kbBBBBbk', 'kk....kk']] },
  torch: { pal: { k: K, w: '#5a3a20', f: '#ff8a2a', F: '#ffe080' }, frames: [['.Ff.', 'fFFf', '.ff.', 'kwwk', '.kw.', '.kw.']] },
  gold: { pal: { k: K, g: '#c99a20', G: '#ffe060', w: '#fff8c0' }, frames: [['...kkk...', '..kGwGk..', '.kkGGgkk.', 'kGwGkGGgk', 'kgGgkgGgk', '.kkkkkkk.']] },
  candle: { pal: { k: K, c: '#c8b890', f: '#ffb040', F: '#fff0a0' }, frames: [['.F.', 'ff.', '.k.', 'kck', 'kck', 'kkk']] },
};

// Iconos de objetos (12x12). 't' y 'T' toman el color de la rareza.
const ICONS = {
  guadana: ['...kkkkkkk..', '.kkMMMMMMwk.', 'kMMmkkkkkwk.', 'kMkk...kwwk.', 'kk.....kwk..', '......kwwk..', '......kwk...', '.....kttk...', '.....kwk....', '....kwwk....', '....kwk.....', '....kk......'],
  cayado: ['......k..k..', '.....kwk.kwk', '.....kwktkwk', '.....kwtTtwk', '......kwtwk.', '.....kwwkk..', '....kwwk....', '...kwwk.....', '..kwwk......', '.kwwk.......', 'kwwk........', '.kk.........'],
  nudillera: ['............', '............', '...kkkkkkk..', '..kMkMkMkMk.', '..kmkmkmkmk.', '..kmmmmmmmk.', '...kttttTk..', '...kttttk...', '....ktttk...', '....kttk....', '.....kk.....', '............'],
  rifle: ['............', '............', '............', '.......kkkkk', 'kkkkkkkMMMMk', 'kwwwwkmmmmkk', 'kwwkkmtkkk..', 'kwk..ktk....', 'kk...kk.....', '............', '............', '............'],
  espada: ['..........kk', '.........kmk', '........kmMk', '.......kmMk.', '......kmMk..', '.....kmMk...', '.k..kmMk....', '.kkkmMk.....', '..kttk......', '.kwkkk......', 'kwk..k......', 'kk..........'],
  arma: ['..........kk', '.........kTk', '........kTtk', '.......kwkk.', '......kwk...', '.....kwk....', '....kwk.....', '...kwk......', '..kwk.......', '.kwk........', 'kwk.........', 'kk..........'],
  casco: ['............', '...kkkkkk...', '..kmMMMMmk..', '.kmMttttMmk.', '.kmttttttmk.', '.kmkkkkkkmk.', '.kmk.TT.kmk.', '.kmk....kmk.', '.kmmk..kmmk.', '..kk....kk..'],
  pecho: ['..kk....kk..', '.kmmkkkkmmk.', 'kmMtkttktMmk', 'kmMttTTttMmk', 'kmkttTTttkmk', 'kk.tttttt.kk', '...tTttTt...', '...tttttt...', '...kmmmmk...', '...kkkkkk...'],
  guantes: ['............', '.kkk.kkk....', '.kmk.kmk....', '.kmkkkmkkk..', '.kmmmmmmmk..', '.kmMtttMmk..', '.kmttTttmk..', '..kttttttk..', '..kmmmmmk...', '..kkkkkkk...'],
  botas: ['............', '...kkkk.....', '...kmmk.....', '...kttk.....', '...kTtk.....', '...kttk.....', '...kttkkkk..', '..kttttttmk.', '..kmmmmmmmk.', '..kkkkkkkk..'],
  anillo: ['............', '.....kk.....', '....kTTk....', '...kkttkk...', '..kmk..kmk..', '.kmk....kmk.', '.kmk....kmk.', '..kmk..kmk..', '...kmmmmk...', '....kkkk....'],
  amuleto: ['k..........k', '.k........k.', '..k......k..', '...k....k...', '....kkkk....', '...kTttTk...', '..kTtttttk..', '..kttTTttk..', '...kttttk...', '....kttk....', '.....kk.....'],
};

// Iconos de habilidades (12x12).
// Colores de los iconos del Pistolero.
const ARMAS = { k: K, m: '#565664', M: '#d0d0dc', w: '#a8683a', W: '#7e4a24', y: '#ffe080', f: '#ff9a30', r: '#d84030', b: '#7ad8ff', h: '#5e5248', H: '#3c342f' };
const SKILL_ICONS = {
  arma_pistolas: { pal: ARMAS, rows: ['............', '............', '.kkkkkkkkkkk', 'kkMMMMMMMMMk', 'kmmyymmmmkkk', 'kmmyymkkk...', 'kwwkkmk.....', 'kwwk.kk.....', 'kwWk........', 'kwWk........', '.kk.........', '............'] },
  arma_escopeta: { pal: ARMAS, rows: ['............', '...kkkkkkkkk', '.kkwmMMMMMMk', 'kwwwmmmmmmmk', 'kwWkkwwwkkkk', 'kWk..kkk....', 'kk..........', '.....kk.kk.k', '....krrkrrkr', '....krrkrrkr', '....kyykyyky', '.....kk.kk.k'] },
  arma_franco: { pal: ARMAS, rows: ['..........kk', '.........kMk', '..kk....kMk.', '.kbmk..kMk..', '..kmmkkMk...', '...kmwMk....', '....kwwk....', '...kwwkk....', '..kwwkmk....', '.kwWk.k.....', 'kwWk........', '.kkk........'] },
  combo_pistolas: { pal: ARMAS, rows: ['............', 'kkkkk..f....', 'kMMMkffyyyyy', 'kmkkk..f....', 'kwk.........', 'kwk.........', '.kkkkkk..f..', '.kMMMMkffyyy', '.kmmkkk..f..', '.kwwk.......', '.kwWk.......', '..kk........'] },
  combo_escopeta: { pal: ARMAS, rows: ['............', '.........f.y', '......f.y.f.', 'kkkkk.ffy..y', 'kMMMkfyyyff.', 'kmmmkyyyyyyf', 'kMMMkyyyyyyf', 'kkkkkfyyyff.', '.kwwk.ffy..y', '.kkkk.f.y.f.', '.........f.y', '............'] },
  combo_franco: { pal: ARMAS, rows: ['.....kk.....', '...krrrrk...', '..rrkrrkrr..', '.rrk.rr.krr.', '.rk..kk..kr.', 'krrrk.ykrrrk', 'krrrky.krrrk', '.rk..kk..kr.', '.rrk.rr.krr.', '..rrkrrkrr..', '...krrrrk...', '.....kk.....'] },
  grenades: { pal: ARMAS, rows: ['.......kk.y.', '.....kkwwk.f', '....kyykkwfy', '...kkyykk.f.', '..kmMMmmmk..', '.kmMMmmmmmk.', '.kMMmmkmmmk.', '.kmmkkkkkmk.', '.kmmmmkmmmk.', '..kmmmmmmk..', '...kmmmmk...', '....kkkk....'] },
  duelo: { pal: ARMAS, rows: ['.f........f.', '..f.kkkk.f..', '.y.khhhhk.y.', 'f..kHHHHk..f', '..kkwwwwkk..', 'khhhhhhhhhhk', '.kkkkkkkkkk.', '...kykkyk...', '.f.kkkkkk.f.', 'f..kwwwwk..f', '.yfkWWWWkfy.', '..ffkkkkff..'] },
  bolt: { pal: { k: K, a: '#5a3aa0', b: '#9a7aff', c: '#e8dcff' }, rows: ['............', '.......kkk..', '......kbbak.', '.....kbccbk.', '....kbcck...', '...kbcck....', '..kabck.....', '.kaabk......', '.kaak.......', '..kk........', '............'] },
  meteor: { pal: { k: K, a: '#a02a10', b: '#ff7a2a', c: '#ffe080' }, rows: ['k...........', '.k..k.......', '..kk.k......', '...kkkkk....', '...kabbak...', '..kabbcbak..', '..kbbcccbk..', '..kabcccbk..', '..kabbcbak..', '...kaabak...', '....kkkk....'] },
  dash: { pal: { k: K, a: '#5a3a90', b: '#c9a0ff', c: '#ffffff' }, rows: ['............', '...kkkkk....', '..kbbbbbk...', '.kbk...kbk..', '.kb..kk.bk..', '.kb.kck.bk..', '.kb.kbbbk...', '..kbk.......', '...kbbbbbk..', '....kkkkk...', '............'] },
  nova: { pal: { k: K, a: '#2a6a9a', b: '#8ae0ff', c: '#ffffff' }, rows: ['.....kk.....', '..k..bb..k..', '...kbccbk...', '..kbbccbbk..', '.kbcbbbbcbk.', 'kbccbaabccbk', 'kbccbaabccbk', '.kbcbbbbcbk.', '..kbbccbbk..', '...kbccbk...', '..k..bb..k..', '.....kk.....'] },
  fury: { pal: { k: K, a: '#801010', b: '#ff3a3a', c: '#ffc080' }, rows: ['.....k......', '....kbk..k..', '...kbbk.kbk.', '..kbbcbkbbk.', '..kbccbbbk..', '.kbbcccbbk..', '.kbcccccbk..', '.kbccaccbk..', '..kbaaacbk..', '...kbbbbk...', '....kkkk....'] },
  slash: { pal: { k: K, a: '#8a8a9e', b: '#d0d0e0', c: '#ffffff' }, rows: ['............', '.kkk........', 'kbbbkk......', '.kkcbbkk....', '...kkcbbk...', '.....kcbbk..', '......kcbk..', '.......kcbk.', '.......kbbk.', '......kbbk..', '.....kbbk...', '......kk....'] },
  whirl: { pal: { k: K, a: '#a06020', b: '#ffb050', c: '#fff0c0' }, rows: ['....kkkk....', '..kkbbbbkk..', '.kbbk..kcbk.', '.kbk....kbk.', 'kbk..kk..kbk', 'kbk.kcck.kbk', 'kbk.kcck.kbk', 'kbk..kk..kbk', '.kbk....kbk.', '.kbck..kbbk.', '..kkbbbbkk..', '....kkkk....'] },
  charge: { pal: { k: K, a: '#6a1820', b: '#c03040', c: '#ffd0a0' }, rows: ['............', '......kk....', '......kbk...', 'kkkkkkkbbk..', 'kcccccbbbbk.', 'kbbbbbbbbbbk', 'kbbbbbbbbbbk', 'kcccccbbbbk.', 'kkkkkkkbbk..', '......kbk...', '......kk....', '............'] },
  cosecha: { pal: { k: K, a: '#7a1018', b: '#e02a38', c: '#ffb0a0' }, rows: ['.....kk.....', '....kbbk....', '....kbbk....', '...kbbbbk...', '..kbcbbbbk..', '..kbcbbbak..', '..kbbbbbak..', '...kbbaak...', '.kk.kkkk.kk.', 'kbbk....kbbk', '.kabbbbbbak.', '..kkkkkkkk..'] },
  oath: { pal: { k: K, a: '#8a6a20', b: '#c9a040', c: '#fff0a0' }, rows: ['....kkkk....', '...kbccbk...', '..kbcbbcbk..', '..kbbbbbbk..', '..kbbcbbbk..', '..kbccccbk..', '..kbbcbbbk..', '..kbbcbbbk..', '...kbbbbk...', '....kbbk....', '.....kk.....'] },
  fist: { pal: { k: K, a: '#a06a10', b: '#ffc040', c: '#fff4c0' }, rows: ['............', '...kkkkk....', '..kbcbcbk...', '..kbbbbbbk..', '.kkbbbbbbk..', 'kcbkbbbbbk..', 'kbbbbbbbak..', '.kbbbbbaak..', '..kaaaaak...', '...kkkkk.c..', '.......c.c..', '........c...'] },
  palm: { pal: { k: K, a: '#a06a10', b: '#ffd060', c: '#ffffff' }, rows: ['....c..c....', '.c..kkkk..c.', '..kkbkbkbk..', '..kbkbkbkbk.', '..kbbbbbbbk.', 'kkkbbbbbbbk.', 'kbbbbcbbbk..', '.kbbccbbbk..', '..kbbbbbk...', '...kaaak....', '...kaaak....', '...kkkkk....'] },
  windstep: { pal: { k: K, a: '#6a8ab0', b: '#c8e4ff', c: '#ffffff' }, rows: ['............', '.kkkkkkk....', 'kcccccccck..', '.kkkkkkkbbk.', '.........bk.', '.kkkkkk..bk.', 'kbbbbbbk.bk.', '.kkkkkbbbk..', '.....kkkk...', '.kkkkkkkk...', 'kaaaaaaaak..', '.kkkkkkkk...'] },
  bell: { pal: { k: K, a: '#a06a10', b: '#ffc040', c: '#fff4c0' }, rows: ['.....kk.....', '....kbbk....', '...kbccbk...', '..kbbcbbbk..', '..kbbcbbbk..', '..kbbbbbbk..', '.kbbbbbbbbk.', 'kaaaaaaaaaak', '.kkkkkkkkkk.', '.....kk.....', '....kcck....', '.....kk.....'] },
  mantra: { pal: { k: K, a: '#a06a10', b: '#ffc040', c: '#fff4c0' }, rows: ['....kkkk....', '..kkbbbbkk..', '.kbbkkkkbbk.', '.kbk.cc.kbk.', 'kbk.cbbc.kbk', 'kbk.cbbc.kbk', 'kbk..cc..kbk', '.kbk....kbk.', '.kbbkkkkbbk.', '..kkbbbbkk..', '....kkkk....', '............'] },
  reap: { pal: { k: K, a: '#1f7a64', b: '#46c08c', c: '#e0fff0', w: '#76563a' }, rows: ['...kkkkkk...', '.kkbbbbbbkk.', 'kbbccccbbwk.', 'kbcckkkkkwk.', 'kck...kwwk..', 'kk....kwk...', '.....kwwk...', '.....kwk....', '....kwwk....', '....kwk.....', '....kk......', '............'] },
  grasp: { pal: { k: K, a: '#1f7a64', b: '#46c08c', c: '#f2ebce', d: '#a89c7c' }, rows: ['..k.k.k.....', '.kckckckk...', '.kckckckck..', '.kdkdkdkck..', 'kkkccccckk..', 'kckccccck...', '.kdcccck....', '..kkdcdk....', '.kkkdkdkkk..', 'kabbdkdbbak.', '.kaabbbaak..', '..kkkkkkk...'] },
  shadowstep: { pal: { k: K, a: '#241a3c', b: '#5a4684', c: '#7dffc0' }, rows: ['....kkkk....', '...kbbbbk...', '..kbaaaabk..', '..kbacacbk..', '..kbaaaabk..', '.kbbaaaabk..', '.kbaaaaabbk.', 'kbaaaaaaabk.', 'kabakabaaak.', '.kkbk.kbkakk', '...k...k.kbk', '..........k.'] },
  raise: { pal: { k: K, a: '#1f7a64', b: '#46c08c', c: '#f2ebce', d: '#a89c7c' }, rows: ['...kkkkk....', '..kcccccck..', '.kcccccccck.', '.kckkcckkck.', '.kckbcckbck.', '.kcccckcccdk', '..kccccccdk.', '..kkckckckk.', '...kdkdkdk..', '.kkkkkkkkkk.', 'kabbbbbbbbak', '.kkkkkkkkkk.'] },
  detonate: { pal: { k: K, a: '#1f7a64', b: '#46e09c', c: '#f2ebce', d: '#e0fff0' }, rows: ['k....kk....k', 'kck..bb..kck', '.kck.bb.kck.', '..kkbddbkk..', '...bddddb...', '.bbddddddbb.', '.bbddddddbb.', '...bddddb...', '..kkbddbkk..', '.kck.bb.kck.', 'kck..bb..kck', 'k....kk....k'] },
  thorn: { pal: { k: K, a: '#0f5a2e', b: '#4df08c', c: '#f4fff8', w: '#735034' }, rows: ['........kkk.', '.......kbbck', '......kbccbk', '...k..kbcbbk', '..kbk..kbbk.', '...k..kwkk..', '.....kwk....', '.k..kwk.....', 'kbkkwk......', '.kkwk.......', '.kwk........', '..k.........'] },
  roots: { pal: { k: K, a: '#1c120c', w: '#5e4226', v: '#86653a', b: '#4df08c' }, rows: ['..kk.....kk.', '.kvvk...kvwk', '.kwkvk.kvkwk', '..kkwk.kwkk.', 'k..kwk.kwk..', 'bk.kvwkwvk.k', '.kkkwvwvwkkb', 'kvvkkwvwkkk.', 'kwkvwwvwwvvk', '.kkwwkwkwwkk', 'kbbbbbbbbbbk', '.kkkkkkkkkk.'] },
  wildstep: { pal: { k: K, a: '#28542a', b: '#66a542', c: '#a2d45c' }, rows: ['........kkk.', '......kkccck', '....kkccbcbk', '...kccbcbbk.', '..kcbcbbbak.', '..kbcbbbak..', '.kbcbbaak...', '.kcbaakk....', 'kckkkk......', 'kk...kkkkk..', '..kkkcccck..', '.kccckkkk...'] },
  grove: { pal: { k: K, a: '#0f5a2e', b: '#4df08c', c: '#f4fff8' }, rows: ['..k..k......', '.kbkkbk..k..', '.kbkkbk.kbk.', '.kbbbbkkbbk.', 'kbcbcbbbbbk.', 'kbbbbbbbbk..', '.kkbkkkbk...', '..kkk.kkk...', '.kkkkkkkkkk.', 'kabbbccbbbak', '.kaabbbbaak.', '..kkkkkkkk..'] },
  shift: { pal: { k: K, a: '#28542a', b: '#66a542', c: '#f4fff8', g: '#4df08c' }, rows: ['....kkkkk...', '..kkgggggkk.', '.kggkkkkkggk', '.kgk.kk..kgk', 'kgk.kbbk..k.', 'kgkkbcbbkkk.', '.kkkbbcbkkgk', '..k.kbbbk.gk', 'kgk..kakkkgk', 'kggkkkkkggk.', '.kkgggggkk..', '...kkkkk....'] },
  claw: { pal: { k: K, a: '#0f5a2e', b: '#4df08c', c: '#f4fff8' }, rows: ['...kk..kk..k', '..kbk.kbk.kb', '..kck.kck.kc', '.kbk.kbk.kbk', '.kck.kck.kck', 'kbk.kbk.kbk.', 'kck.kck.kck.', 'kck.kck.kck.', 'kbk.kbk.kbk.', 'kak.kak.kak.', '.kk..kk..kk.', '............'] },
  stomp: { pal: { k: K, o: '#5e3a24', O: '#7e5232', c: '#e8e0cc', g: '#4df08c' }, rows: ['...kkkkkk...', '..kOOOOOOk..', '..koOOOOok..', '..koOOOook..', '.kooOOOOook.', '.koooooooook', 'kckckkckkckk', 'kkkkkkkkkkk.', 'g..kg..gk..g', '.gkg.kk.gkg.', 'kg..kg.gk.gk', '............'] },
  bite: { pal: { k: K, b: '#7ad0f0', c: '#ffffff', r: '#8a3a56' }, rows: ['kkkkkkkkkkkk', 'kbbbbbbbbbbk', 'kckbkckbkckk', 'kckkkckkkckr', '.krrkkrrkkrr', '.rrrrrrrrrr.', '.rrrrrrrrrr.', 'rrkkrrkkrrk.', 'rkckkkckkkck', 'kkckbkckbkck', 'kbbbbbbbbbbk', 'kkkkkkkkkkkk'] },
  frostburst: { pal: { k: K, a: '#2f78b8', b: '#8fdcf4', c: '#ffffff' }, rows: ['.....kk.....', 'k...kcbk...k', 'kck.kcbk.kck', '.kbkkcakkbk.', '..kbkcakbk..', 'kkkkbcbkkkkk', 'kccccccccbbk', 'kkkkbcbkkkkk', '..kbkcakbk..', '.kbkkcakkbk.', 'kck.kbak.kck', 'kk...kk...kk'] },
  ram: { pal: { k: K, m: '#2a1a14', o: '#4e3626', h: '#ece4c8', g: '#4df08c', n: '#5a4438' }, rows: ['kk........kk', 'khk......khk', 'khhk.kk.khhk', '.khhkmmkhhk.', '..kkmmmmkk..', '..kmoomook..', '..kogoogok..', '..koooooook.', '...knnnnk...', '...knkknk...', '...kmnnmk...', '....kmmk....'] },
  rock: { pal: { k: K, a: '#4a4a56', b: '#7c7c8a', c: '#d8d8e0', w: '#5a4430', v: '#8a6a48' }, rows: ['.......kk...', '......kck...', '.....kcbk...', '.k...kcak...', 'kck.kcbak...', 'kbk.kcbak.k.', 'kbakkcbakkck', 'kbakcbbakcbk', 'kbakcbaakcak', 'kwvwwvwwvwwk', '.kwwvwwvwwk.', '..kkkkkkkk..'] },
  form_oso: { pal: { k: K, o: '#5e3a24', O: '#7e5232', l: '#c89a66', g: '#4df08c', n: '#120a08' }, rows: ['.kk......kk.', 'kOOk.kk.kOOk', 'kOokkOOkkoOk', '.kkOOggOOkk.', '..kOOggOOk..', '.kOgOOOOgOk.', '.kOOOOOOOOk.', '.kOOllllOOk.', '..kOlnnlOk..', '..kkllllkk..', '....kkkk....', '............'] },
  form_lobo: { pal: { k: K, s: '#94b8d8', S: '#e6f4fc', i: '#3a8ad0', n: '#16202e' }, rows: ['.k........k.', 'kSk......kSk', 'kSsk.kk.ksSk', 'kSsskSSkssSk', 'kSSSSSSSSSSk', 'kSiSSSSSSiSk', 'ksSiSSSSiSsk', '.ksSSSSSSsk.', '..ksSnnSsk..', '...ksSSsk...', '....kSSk....', '.....kk.....'] },
  form_bisonte: { pal: { k: K, m: '#2a1a14', o: '#6c4d32', h: '#ece4c8', g: '#4df08c', n: '#5a4438' }, rows: ['kk........kk', 'khk.kkkk.khk', 'khhkmmmmkhhk', '.khkmmmmkhk.', '..kommmmok..', '..kogmmgok..', '..koommook..', '...konnok...', '...knnnnk...', '...knkknk...', '....kmmk....', '....kmk.....'] },
  astro: { pal: { k: K, a: '#a02a10', b: '#ff7a2a', c: '#ffe080', w: '#ffffff' }, rows: ['bb.....bb...', '.cbb....cb..', '..ccb.kkkkk.', 'b..ckkabbbak', '.bbkabbccbbk', '..ckabccwcbk', '...kbbcwwcbk', 'b..kabccccbk', '.b.kaabbbbak', '....kaaabak.', '.b...kkkkk..', '..b.........'] },
  espada: { pal: { k: K, a: '#8a6a20', b: '#ffd070', c: '#ffffff', m: '#c8c8dc', w: '#6b4a2a' }, rows: ['.....kk.....', '....kwwk....', '....kwwk....', '.kkkkbbkkkk.', '.kbbbccbbbk.', '.kkkkmmkkkk.', '....kcmk....', '....kcmk....', 'b...kcmk...b', '.bb.kcmk.bb.', '...bbccbb...', '.abbbbbbbba.'] },
  avatar: { pal: { k: K, a: '#a06a10', b: '#ffc040', c: '#fff4c0' }, rows: ['....cccc....', '...c.kk.c...', '..c.kcck.c..', '....kcck....', '..kkkbbkkk..', '.kcbbccbbck.', 'kcbkbccbkbck', 'kbk.kbbk.kbk', 'kck.kbbk.kck', '.k.kbkkbk.k.', '...kbk.kbk..', '..aaaaaaaa..'] },
  noche: { pal: { k: K, a: '#1f7a64', b: '#46e09c', c: '#f2ebce', d: '#a89c7c' }, rows: ['..kkkk......', '.kbbkk...b..', 'kbbk........', 'kbbk..kkkk..', 'kbbbkkcccck.', '.kbbkckcckck', '..kkkccccccd', 'b....kckckk.', '..k..kdkdk..', '.kck.kkk.kck', 'kcdck.b.kcdc', 'aabaabbaabaa'] },
  arbol: { pal: { k: K, a: '#1f6a2e', b: '#5cc04a', c: '#c8ffa0', w: '#5e4226', v: '#86653a', g: '#4df08c' }, rows: ['...kkkkkk...', '..kbbcbbbk..', '.kbcbbabcbk.', 'kbbabbbbbabk', 'kabbbcbabbak', '.kaabwbwaak.', '..kkkwwkkk..', '....kwvk....', '....kgvk....', '...kwwvwk...', '.kkwkwvkwkk.', 'kwwk.kk.kwwk'] },
  potion: { pal: { k: K, a: '#900818', b: '#ff3050', c: '#ffc0c8', g: '#a8a0b0', w: '#6b4a2a' }, rows: ['....kkkk....', '....kwwk....', '....kggk....', '...kg..gk...', '..kgbbbbgk..', '.kgbbcbbbgk.', '.kgbcbbbbgk.', '.kgbbbbbagk.', '.kgabbbaagk.', '..kgaaaagk..', '...kkkkkk...'] },
};
// Antes de entrar a una partida, sus habilidades enseñan las pistolas.
Object.assign(SKILL_ICONS, { shot: SKILL_ICONS.arma_pistolas, combo: SKILL_ICONS.combo_pistolas, swap: SKILL_ICONS.arma_escopeta });
export function skillIcon(id) {
  const key = 'skill_' + id;
  if (!iconCache[key]) iconCache[key] = toURL(build(SKILL_ICONS[id].rows, SKILL_ICONS[id].pal));
  return iconCache[key];
}

// Lienzo para lo que se dibuja una vez y se reutiliza (sprites, baldosas, luces, viñetas). Cuando el celular
// reinicia la GPU (al cambiar de app o con poca memoria), los <canvas> quedan en blanco y el juego se ve negro.
// Un OffscreenCanvas con willReadFrequently vive en memoria normal y no se borra. En navegadores sin él se usa
// un <canvas>, y main.js vuelve a crear el arte si se perdió (ver artLost).
const OFFSCREEN = (() => { try { return !!new OffscreenCanvas(1, 1).getContext('2d'); } catch (e) { return false; } })();
export function makeCanvas(w, h) {
  if (OFFSCREEN) return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
export const ctx2d = (c) => c.getContext('2d', { willReadFrequently: true });
// PNG de un lienzo como data URL (OffscreenCanvas no tiene toDataURL).
function toURL(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c.toDataURL();
}
// ¿Se borraron los sprites? El centro de la luz nunca es transparente.
export const artLost = () => ctx2d(SPR.glow).getImageData(SPR.glow.width / 2, SPR.glow.height / 2, 1, 1).data[3] === 0;

function build(rows, pal) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  const c = makeCanvas(w, h);
  const x = ctx2d(c);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch === '.' || !pal[ch]) continue;
      x.fillStyle = pal[ch];
      x.fillRect(i, j, 1, 1);
    }
  }
  return c;
}
function variant(src, fn) {
  const c = makeCanvas(src.width, src.height);
  const x = ctx2d(c);
  fn(x, src);
  return c;
}
const flipX = (src) => variant(src, (x) => { x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); });
const tint = (src, color) => variant(src, (x) => { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, src.width, src.height); });

// Conjunto de cuadros de un sprite. Las variantes (volteado, blanco al recibir daño y congelado) se crean la
// primera vez que se usan: hacerlas todas al cargar son miles de canvas y gasta mucha memoria en el celular.
function setFromFrames(frames) {
  const lazy = (fn) => { let v; return () => v || (v = frames.map(fn)); };
  const flipped = lazy(flipX), white = lazy((f) => tint(f, '#ffffff')), ice = lazy((f) => tint(f, '#9fe0ff'));
  return {
    w: frames[0].width, h: frames[0].height, frames,
    get flipped() { return flipped(); }, get white() { return white(); }, get ice() { return ice(); },
  };
}

function makeSet(art, palOverride = {}) {
  const pal = { ...art.pal, ...palOverride };
  return setFromFrames(art.frames.map((f) => build(f, pal)));
}

export const SPR = {};
// Nombre del sprite de cada clase.
export const sprName = (cls) => (cls === 'arcanista' || !cls ? 'player' : cls);
const iconCache = {};

// Sprites base y variantes de color (élites y altares). El generador de arte (tools/build-art.mjs) usa la misma lista.
export const SPRITE_NAMES = ['player', 'centinela', 'gunner', 'monje', 'necromancer', 'druida', 'grunt', 'swarm', 'archer', 'brute', 'guardian', 'escarabajo', 'chispa', 'escupidor', 'mantis', 'reina', 'ahogado', 'sanguijuela', 'sirena', 'cangrejo', 'leviatan', 'demonio', 'sucubo', 'necro', 'caballero', 'mandoble', 'malakar', 'jaula', 'mago', 'pilar', 'globe', 'skull', 'bones', 'torch', 'candle', 'gold', 'herrero', 'encantadora', 'tent', 'tree', 'forge', 'anvil', 'table', 'logs', 'crate', 'rock'];
export const VARIANTS = {
  grunt_marcado: ['grunt', { o: '#3c5a9a', O: '#5a80c8', d: '#20304e' }],
  archer_marcado: ['archer', { b: '#8aa0d8', B: '#b8c8f0', d: '#4a5a88' }],
  brute_marcado: ['brute', { m: '#2c4a8a', M: '#4a6cba', d: '#16264a' }],
  grunt_jefe: ['grunt', { o: '#9a7a20', O: '#d0a830', d: '#5a4210' }],
  archer_jefe: ['archer', { b: '#d0b850', B: '#f0e080', d: '#806a20' }],
  brute_jefe: ['brute', { m: '#7a5a10', M: '#b08a20', d: '#40300a' }],
  escarabajo_marcado: ['escarabajo', { c: '#20304e', C: '#3c5a9a', h: '#5a80c8' }],
  escupidor_marcado: ['escupidor', { c: '#20304e', C: '#3c5a9a' }],
  mantis_marcado: ['mantis', { c: '#20304e', C: '#3c5a9a', h: '#5a80c8' }],
  escarabajo_jefe: ['escarabajo', { c: '#5a4210', C: '#9a7a20', h: '#d0a830' }],
  escupidor_jefe: ['escupidor', { c: '#5a4210', C: '#9a7a20' }],
  mantis_jefe: ['mantis', { c: '#5a4210', C: '#9a7a20', h: '#d0a830' }],
  ahogado_marcado: ['ahogado', { a: '#20304e', A: '#3c5a9a' }],
  sirena_marcado: ['sirena', { a: '#20304e', A: '#3c5a9a' }],
  cangrejo_marcado: ['cangrejo', { r: '#20304e', R: '#3c5a9a' }],
  ahogado_jefe: ['ahogado', { a: '#5a4210', A: '#9a7a20' }],
  sirena_jefe: ['sirena', { a: '#5a4210', A: '#9a7a20' }],
  cangrejo_jefe: ['cangrejo', { r: '#5a4210', R: '#9a7a20' }],
  pilar_azul: ['pilar', { C: '#a8d4ff', c: '#3a7aff', r: '#4a9aff' }],
  pilar_verde: ['pilar', { C: '#b0ffc0', c: '#30c050', r: '#50e070' }],
  pilar_faro: ['pilar', { C: '#fff4b0', c: '#e0b030', r: '#ffd060' }],
  pilar_rojo: ['pilar', { C: '#ffb0a0', c: '#e03030', r: '#ff5040' }],
  altar_ira: ['altar', { c: '#ff4040', C: '#ffa0a0' }],
  altar_viento: ['altar', { c: '#40d0ff', C: '#b0f0ff' }],
  altar_egida: ['altar', { c: '#f0e060', C: '#fff8c0' }],
  altar_tormenta: ['altar', { c: '#b070ff', C: '#e0c8ff' }],
};

export function initSprites() {
  for (const k of SPRITE_NAMES) SPR[k] = makeSet(ART[k]);
  for (const [k, [base, pal]] of Object.entries(VARIANTS)) SPR[k] = makeSet(ART[base], pal);
  SPR.altars = { ira: SPR.altar_ira, viento: SPR.altar_viento, egida: SPR.altar_egida, tormenta: SPR.altar_tormenta };
  SPR.tiles = makeTiles();
  SPR.camp = makeCampTiles();
  SPR.glow = makeGlow(110, '255,150,60');
  SPR.arena = makeArenaTiles();
  SPR.glowCold = makeGlow(110, '110,140,255');
}

// Arte generado con Codixel (tools/build-art.mjs): contorno selectivo, animaciones con huesos y efectos.
// Si no se puede cargar, el juego sigue con los sprites dibujados en código.
export async function loadArt(base = 'assets/') {
  try {
    const [meta, img] = await Promise.all([
      fetch(base + 'art.json').then((r) => { if (!r.ok) throw new Error('art.json'); return r.json(); }),
      new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + 'art.png'; }),
    ]);
    const cut = (m) => m.f.map(([x, y]) => variant({ width: m.w, height: m.h }, (c) => c.drawImage(img, x, y, m.w, m.h, 0, 0, m.w, m.h)));
    SPR.anim = {}; SPR.fx = {}; SPR.banim = {}; SPR.manim = {}; SPR.cp = {}; SPR.hd = {}; SPR.pets = {};
    for (const [name, m] of Object.entries(meta)) {
      if (name.startsWith('fx_')) { SPR.fx[name.slice(3)] = setFromFrames(cut(m)); continue; }
      // Criaturas y NPC pintados con Codixel: ma_<sprite>_<animación> (el sprite puede llevar _marcado o _jefe).
      const ma = name.match(/^ma_([a-z_]+)_([a-z]+)$/);
      if (ma) { ((SPR.manim[ma[1]] = SPR.manim[ma[1]] || {}))[ma[2]] = setFromFrames(cut(m)); continue; }
      // Decorado y baldosas del campamento.
      if (name.startsWith('cp_')) { SPR.cp[name.slice(3)] = setFromFrames(cut(m)); continue; }
      // Mascotas: pet_<especie>_<animación>.
      const pet = name.match(/^pet_([a-z]+)_([a-z]+)$/);
      if (pet) { (SPR.pets[pet[1]] = SPR.pets[pet[1]] || {})[pet[2]] = setFromFrames(cut(m)); continue; }
      // Objetos e iconos de la Horda sin fin.
      if (name.startsWith('hd_')) { SPR.hd[name.slice(3)] = setFromFrames(cut(m)); continue; }
      // Animaciones de jefes: ba_<sprite>_<animación> (por ejemplo ba_demonio_fly).
      const ba = name.match(/^ba_([a-z]+)_([a-z0-9]+)$/);
      if (ba) { ((SPR.banim[ba[1]] = SPR.banim[ba[1]] || {}))[ba[2]] = setFromFrames(cut(m)); continue; }
      const mm = name.match(/^(player|centinela|gunner(?:_escopeta|_franco)?|monje|necromancer|druida|oso|lobo|bisonte)_(idle|walk|attack|special|back)$/);
      if (mm) { (SPR.anim[mm[1]] = SPR.anim[mm[1]] || {})[mm[2]] = setFromFrames(cut(m)); continue; }
      if (SPR[name]) SPR[name] = setFromFrames(cut(m));
    }
    SPR.altars = { ira: SPR.altar_ira, viento: SPR.altar_viento, egida: SPR.altar_egida, tormenta: SPR.altar_tormenta };
    return true;
  } catch (e) {
    return false;
  }
}

// Dibuja un fotograma de efecto centrado en (x, y), escalado para cubrir un radio dado (o con escala fija).
export function drawFx(ctx, name, frame, x, y, scale) {
  const set = SPR.fx && SPR.fx[name];
  if (!set) return false;
  const f = set.frames[Math.max(0, Math.min(set.frames.length - 1, frame))];
  const w = set.w * scale, h = set.h * scale;
  ctx.drawImage(f, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
  return true;
}

// Icono de un arma de la Horda como data URL (cadena vacía si no cargó el arte).
export function hordeIcon(name) {
  const set = SPR.hd && SPR.hd[name];
  if (!set) return '';
  return set.url || (set.url = toURL(set.frames[0]));
}

// Icono de una gema engarzable según su calidad (1 a 3).
export const gemTile = (g) => { const set = SPR.hd && SPR.hd[`gema_${g.id}`]; return set ? set.frames[g.q - 1] : null; };
export function gemIcon(g) {
  const f = gemTile(g);
  return f ? f.url || (f.url = toURL(f)) : '';
}

// Primer cuadro de un objeto pintado con Codixel (cp_) como data URL; '' si el arte no cargó.
export const propURL = (name) => (SPR.cp && SPR.cp[name] ? iconCache[`cp_${name}`] || (iconCache[`cp_${name}`] = toURL(SPR.cp[name].frames[0])) : '');
export const petURL = (sp) => (SPR.pets && SPR.pets[sp] ? iconCache[`pet_${sp}`] || (iconCache[`pet_${sp}`] = toURL(SPR.pets[sp].idle.frames[0])) : '');
// Primer fotograma de un sprite como data URL (vista previa de clase).
// Las clases, los jefes y los antiguos con arte de Codixel usan su primer cuadro de reposo, recortado al personaje.
export function spriteURL(name) {
  const A = (SPR.manim && SPR.manim[name]) || (SPR.anim && SPR.anim[name]) || (SPR.banim && SPR.banim[name]);
  if (A) {
    const f = A.idle.frames[0], d = f.getContext('2d').getImageData(0, 0, f.width, f.height).data;
    let x0 = f.width, y0 = f.height, x1 = -1, y1 = -1;
    for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) {
      if (d[(y * f.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    if (x1 >= 0) {
      const s = Math.max(x1 - x0, y1 - y0) + 1, c = makeCanvas(s, s);
      ctx2d(c).drawImage(f, x0, y0, x1 - x0 + 1, y1 - y0 + 1, Math.floor((s - (x1 - x0 + 1)) / 2), s - (y1 - y0 + 1), x1 - x0 + 1, y1 - y0 + 1);
      return toURL(c);
    }
  }
  return toURL(SPR[name].frames[1 % SPR[name].frames.length]);
}

// Iconos de objetos y Susurros sacados de las hojas de referencia (tools/items.py → assets/items.png).
// SPR.items[nombre] es un lienzo de 32x32; nombre = <arte>_<rareza> u orbe_<calidad>.
export async function loadItemArt(base = 'assets/') {
  try {
    const [meta, img] = await Promise.all([
      fetch(base + 'items.json').then((r) => { if (!r.ok) throw new Error('items.json'); return r.json(); }),
      new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + 'items.png'; }),
    ]);
    const n = meta.size;
    SPR.items = {};
    for (const k in socketTiles) delete socketTiles[k];
    for (const [name, [x, y]] of Object.entries(meta.tiles)) {
      SPR.items[name] = variant({ width: n, height: n }, (c) => c.drawImage(img, x, y, n, n, 0, 0, n, n));
    }
    // Los Únicos usan el arte de los míticos con el color de su set; el Susurro único, con el de la calidad.
    for (const name of Object.keys(SPR.items)) {
      if (!name.endsWith('_mitico')) continue;
      const art = name.slice(0, -7);
      if (art === 'orbe') SPR.items.orbe_unico = recolor(SPR.items[name], RARITY_TINT.unico);
      else for (const k in SETS) SPR.items[`${art}_unico_${k}`] = recolor(SPR.items[name], SETS[k].color);
    }
    return true;
  } catch (e) {
    return false;
  }
}
// Pasa un icono a los tonos de un color, conservando sus luces y sombras.
function recolor(src, color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return variant(src, (x) => {
    x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, src.width, src.height), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      const hi = Math.max(d[i], d[i + 1], d[i + 2]), lo = Math.min(d[i], d[i + 1], d[i + 2]);
      if (hi - lo < 40) continue; // el metal, la tela gris y el contorno se quedan como están
      // Oscuro → color → blanco, según el brillo del píxel.
      const l = (hi + lo) / 510, k = Math.min(1, l * 1.9), w = Math.max(0, (l - 0.62) * 2);
      d[i] = r * k + (255 - r * k) * w; d[i + 1] = g * k + (255 - g * k) * w; d[i + 2] = b * k + (255 - b * k) * w;
    }
    x.putImageData(im, 0, 0);
  });
}
const RARITY_TINT = { comun: '#cfcfcf', magico: '#6a8cff', raro: '#f2e04a', mitico: '#e05cff', unico: '#3fe0a0', primigenio: '#ff4d5e' };
const itemArt = (slot, cls) => (slot === 'arma' ? ({ centinela: 'espada', gunner: 'rifle', monje: 'nudillera', necromancer: 'guadana', druida: 'cayado' }[cls] || slot) : slot);
// Lienzo del icono de un objeto (o null si el arte no cargó).
// set: solo en los Únicos.
export function itemTile(slot, rarity, cls, set) {
  return (SPR.items && SPR.items[`${itemArt(slot, cls)}_${rarity}${set ? `_${set}` : ''}`]) || null;
}
// Lienzo del icono de un objeto concreto: si tiene engarce, lleva una montura dorada en la esquina, vacía o con su gema.
export function itemTileOf(it) {
  const tile = itemTile(it.slot, it.rarity, it.cls, it.set);
  if (!tile || !it.socket) return tile;
  const key = `${itemArt(it.slot, it.cls)}_${it.rarity}${it.set || ''}_${it.gem ? it.gem.id : 'vacio'}`;
  return socketTiles[key] || (socketTiles[key] = variant(tile, (c) => {
    c.drawImage(tile, 0, 0);
    const col = { k: K, o: '#ffd860', d: '#a86a18', v: '#1a1420', g: it.gem ? GEMS[it.gem.id].color : '#1a1420', w: it.gem ? '#ffffff' : '#3a3046' };
    SOCKET.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = col[ch]; c.fillRect(21 + x, 21 + y, 1, 1); } }));
  }));
}
export function itemIconOf(it) {
  const t = (it.socket || it.set) && itemTileOf(it);
  return t ? t.url || (t.url = toURL(t)) : itemIcon(it.slot, it.rarity, it.cls);
}
const socketTiles = {};
const SOCKET = ['...kkkkk...', '..kooookk..', '.koogggook.', 'kooggggggdk', 'kogwwggggdk', 'kogwggggvdk', 'koggggggvdk', 'kodgggggvdk', '.koddvvddk.', '..kkdddkk..', '....kkk....'];
export function orbTile(q) {
  return (SPR.items && SPR.items[`orbe_${q}`]) || null;
}
export function orbIcon(q) {
  const t = orbTile(q), key = 'orbe_' + q + (t ? '' : '_x');
  if (!iconCache[key]) iconCache[key] = t ? toURL(t) : toURL(build(ICONS.anillo, { k: K, t: RARITY_TINT[q], T: '#ffffff', m: '#6a6070', M: '#9a90a0', w: '#6b4a2a' }));
  return iconCache[key];
}

// Icono de objeto como data URL según la rareza: el de la hoja de referencia o, si no cargó, uno teñido.
export function itemIcon(slot, rarity, cls, light = '#ffffff') {
  const tile = itemTile(slot, rarity, cls);
  if (tile) {
    const k = `${itemArt(slot, cls)}_${rarity}`;
    if (!iconCache[k]) iconCache[k] = toURL(tile);
    return iconCache[k];
  }
  const art = itemArt(slot, cls), color = RARITY_TINT[rarity] || rarity;
  const key = art + color;
  if (!iconCache[key]) {
    const c = build(ICONS[art], { k: K, t: color, T: light, m: '#6a6070', M: '#9a90a0', w: '#6b4a2a' });
    iconCache[key] = toURL(c);
  }
  return iconCache[key];
}

// ---------- Texturas de la cueva (20x20, se dibujan a 2x) ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function makeTiles() {
  const floor = [], face = [], top = [];
  for (let v = 0; v < 6; v++) {
    const r = rng(1000 + v * 77);
    floor.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#17121c'; x.fillRect(0, 0, 20, 20);
      // Losas irregulares
      const cuts = [0, 6 + ((r() * 4) | 0), 20];
      for (let a = 0; a < 2; a++) {
        const y0 = cuts[a], y1 = cuts[a + 1];
        let xx = -((r() * 8) | 0);
        while (xx < 20) {
          const w = 7 + ((r() * 7) | 0);
          const base = 50 + ((r() * 10) | 0);
          x.fillStyle = `rgb(${base},${base - 9},${base + 4})`;
          x.fillRect(xx + 1, y0 + 1, w - 1, y1 - y0 - 1);
          x.fillStyle = `rgb(${base + 9},${base},${base + 13})`;
          x.fillRect(xx + 1, y0 + 1, w - 1, 1);
          xx += w;
        }
      }
      for (let i = 0; i < 10; i++) {
        x.fillStyle = r() < 0.5 ? 'rgba(10,6,14,0.55)' : 'rgba(90,70,110,0.25)';
        x.fillRect((r() * 20) | 0, (r() * 20) | 0, 1, 1);
      }
      if (v % 3 === 0) { // grieta
        x.fillStyle = '#120d16';
        let cx = 4 + ((r() * 10) | 0), cy = 3 + ((r() * 10) | 0);
        for (let i = 0; i < 6; i++) { x.fillRect(cx, cy, 1, 1); cx += r() < 0.5 ? 1 : 0; cy += 1; }
      }
    }));
    face.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#0c090f'; x.fillRect(0, 0, 20, 20);
      for (let row = 0; row < 4; row++) {
        const off = row % 2 ? -5 : 0;
        for (let bx = off; bx < 20; bx += 10) {
          const base = 34 + ((r() * 12) | 0) - row * 3;
          x.fillStyle = `rgb(${base},${base - 8},${base + 6})`;
          x.fillRect(bx + 1, row * 5 + 1, 9, 4);
          x.fillStyle = `rgb(${base + 12},${base + 3},${base + 18})`;
          x.fillRect(bx + 1, row * 5 + 1, 9, 1);
        }
      }
      if (r() < 0.4) { x.fillStyle = 'rgba(60,90,50,0.5)'; x.fillRect((r() * 16) | 0, 12 + ((r() * 6) | 0), 3, 1); }
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 17, 20, 3);
    }));
    top.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#0b080d'; x.fillRect(0, 0, 20, 20);
      for (let i = 0; i < 14; i++) {
        x.fillStyle = r() < 0.6 ? '#14101a' : '#1c1622';
        x.fillRect((r() * 19) | 0, (r() * 19) | 0, 2, 1);
      }
    }));
  }
  return { floor, face, top };
}
export function makeGlow(r, rgb) {
  const c = makeCanvas(r * 2, r * 2);
  const x = ctx2d(c);
  const g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${rgb},0.55)`); g.addColorStop(0.4, `rgba(${rgb},0.18)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2);
  return c;
}

// Arena del Asalto a los antiguos: losas frías de piedra azulada con vetas violetas.
function makeArenaTiles() {
  const floor = [], face = [], top = [];
  for (let v = 0; v < 6; v++) {
    const r = rng(3000 + v * 53);
    floor.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#0d0e1c'; x.fillRect(0, 0, 20, 20);
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          const base = 34 + ((r() * 9) | 0);
          x.fillStyle = `rgb(${base - 6},${base - 2},${base + 18})`;
          x.fillRect(a * 10 + 1, b * 10 + 1, 9, 9);
          x.fillStyle = `rgb(${base + 4},${base + 8},${base + 30})`;
          x.fillRect(a * 10 + 1, b * 10 + 1, 9, 1);
        }
      }
      for (let i = 0; i < 9; i++) {
        x.fillStyle = r() < 0.5 ? 'rgba(6,6,16,0.6)' : 'rgba(110,90,200,0.22)';
        x.fillRect((r() * 20) | 0, (r() * 20) | 0, 1, 1);
      }
      if (v % 2 === 0) { // veta violeta
        x.fillStyle = 'rgba(140,90,230,0.35)';
        let cx = 3 + ((r() * 12) | 0), cy = 2 + ((r() * 8) | 0);
        for (let i = 0; i < 7; i++) { x.fillRect(cx, cy, 1, 1); cx += r() < 0.5 ? 1 : -1; cy += 1; }
      }
    }));
    face.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#07080f'; x.fillRect(0, 0, 20, 20);
      for (let row = 0; row < 4; row++) {
        const off = row % 2 ? -5 : 0;
        for (let bx = off; bx < 20; bx += 10) {
          const base = 22 + ((r() * 10) | 0) - row * 2;
          x.fillStyle = `rgb(${base},${base + 2},${base + 20})`;
          x.fillRect(bx + 1, row * 5 + 1, 9, 4);
          x.fillStyle = `rgb(${base + 10},${base + 12},${base + 34})`;
          x.fillRect(bx + 1, row * 5 + 1, 9, 1);
        }
      }
      x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(0, 17, 20, 3);
    }));
    top.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#05050b'; x.fillRect(0, 0, 20, 20);
      for (let i = 0; i < 12; i++) {
        x.fillStyle = r() < 0.6 ? '#0b0b18' : '#121226';
        x.fillRect((r() * 19) | 0, (r() * 19) | 0, 2, 1);
      }
    }));
  }
  return { floor, face, top };
}

// Suelo del campamento: hierba nocturna y caminos de tierra.
function makeCampTiles() {
  const grass = [], dirt = [];
  for (let v = 0; v < 6; v++) {
    const r = rng(500 + v * 31);
    grass.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#16241c'; x.fillRect(0, 0, 20, 20);
      for (let i = 0; i < 26; i++) {
        x.fillStyle = r() < 0.5 ? '#1e3226' : r() < 0.5 ? '#24402c' : '#101a14';
        const px = (r() * 20) | 0, py = (r() * 20) | 0;
        x.fillRect(px, py, 1, 2);
      }
      if (r() < 0.25) { x.fillStyle = '#6a6a9a'; x.fillRect((r() * 18) | 0, (r() * 18) | 0, 1, 1); }
    }));
    dirt.push(variant({ width: 20, height: 20 }, (x) => {
      x.fillStyle = '#3a2c22'; x.fillRect(0, 0, 20, 20);
      for (let i = 0; i < 18; i++) {
        x.fillStyle = r() < 0.5 ? '#4a382a' : '#2a2018';
        x.fillRect((r() * 20) | 0, (r() * 20) | 0, 2, 1);
      }
      if (r() < 0.5) { x.fillStyle = '#5a5060'; x.fillRect((r() * 18) | 0, (r() * 18) | 0, 2, 2); }
    }));
  }
  return { grass, dirt };
}

// Dibujo común de sprites: anclado por los pies en (x, y), con escala, giro y volteo.
export function drawSpr(ctx, set, frame, x, y, scale, flip = false, sx = 1, sy = 1, rot = 0, white = false) {
  const f = (white ? set.white : flip ? set.flipped : set.frames)[frame % set.frames.length];
  const w = set.w * scale, h = set.h * scale;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (rot) ctx.rotate(rot);
  ctx.scale(sx * (white && flip ? -1 : 1), sy);
  ctx.drawImage(f, -w / 2, -h, w, h);
  ctx.restore();
}
export function glowSprite() { return SPR.glow; }
