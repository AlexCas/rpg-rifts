// Constantes y fórmulas de escalado del juego.

export const TILE = 40;
export const MAP_W = 110;
export const MAP_H = 110;

// Duración de una grieta en segundos.
export const RIFT_TIME = 300;
// Profundidad de grieta que hay que desbloquear para entrar al Asalto a los antiguos.
export const ANCIENT_UNLOCK = 50;
// Progreso necesario para invocar al Heraldo.
export const PROGRESS_GOAL = 100;
// Cuánto progreso total se reparte en el mapa (más del 100% para que no haga falta matar todo).
export const PROGRESS_PLACED = 165;
// Cuántas criaturas trae cada grupo de la grieta respecto al diseño original (2 = el doble).
// Cada muerte da progreso / MOB_DENSITY, así la grieta dura lo mismo.
export const MOB_DENSITY = 2;

// Multiplicador global del daño de los enemigos (+10%).
export const ENEMY_DMG = 1.1;
// Daño extra de las criaturas y el Heraldo de las grietas normales (+30%), para que sigan siendo un reto.
// No se aplica en el Asalto a los antiguos, que tiene su propio daño y el Tormento.
export const RIFT_DMG = 1.3;
// Robo de vida: tope de curación por segundo, en fracción de la vida máxima, y cuánto rinde.
// Contra los antiguos rinde la mitad y el tope es más bajo, para que la curación no tape sus golpes.
export const LEECH = {
  rift: { mult: 1, cap: 0.03 },
  assault: { mult: 0.5, cap: 0.01 },
};

// Nivel máximo del personaje y de su equipo. El contenido (grietas, mapas y Tormentos) no tiene tope.
export const MAX_LEVEL = 80;
// El equipo cae al nivel del personaje, pero como mucho estos niveles por encima de la dificultad del contenido.
export const LOOT_AHEAD = 10;
export const lootLevel = (charLevel, difficulty) => Math.min(MAX_LEVEL, charLevel, difficulty + LOOT_AHEAD);

// Crecimiento compuesto: `a` por nivel hasta MAX_LEVEL y `b` por nivel desde ahí, donde el equipo ya no crece.
const grow = (L, a, b) => Math.pow(a, Math.min(L, MAX_LEVEL) - 1) * Math.pow(b, Math.max(0, L - MAX_LEVEL));
export const DMG_STEP = 1.13;
// Escalado por dificultad del contenido (L). La vida crece más rápido que el equipo,
// lo que crea un "muro" natural que el jugador empuja optimizando su build.
export const scale = {
  hp: (L) => grow(L, 1.17, 1.05),
  // El daño crece algo más que la vida y armadura del equipo (12%), porque los atributos, las mejoras y los
  // talentos también suben la defensa. ENEMY_DMG sube el daño de todas las criaturas y jefes por igual.
  dmg: (L) => ENEMY_DMG * grow(L, DMG_STEP, 1.03),
  // Equipo, y con él la armadura y los precios: se detiene en MAX_LEVEL.
  item: (L) => grow(L, 1.12, 1),
  xp: (L) => 1 + 0.25 * (L - 1),
};

export const MONSTERS = {
  grunt: { name: 'Gnarlo', hp: 40, dmg: 8, speed: 95, radius: 14, color: '#c47a45', progress: 1, kind: 'melee', range: 28, atkCd: 1.1, xp: 4 },
  swarm: { name: 'Larva del pozo', hp: 14, dmg: 4, speed: 150, radius: 9, color: '#9bc24a', progress: 0.4, kind: 'melee', range: 22, atkCd: 0.8, xp: 1.5 },
  archer: { name: 'Osario tirador', hp: 30, dmg: 10, speed: 85, radius: 13, color: '#d9d3b0', progress: 1, kind: 'ranged', range: 320, atkCd: 1.8, xp: 4 },
  brute: { name: 'Cornúpeta', hp: 170, dmg: 22, speed: 62, radius: 24, color: '#8a4fb8', progress: 4, kind: 'slam', range: 70, atkCd: 2.4, xp: 14 },
};

// Bestiarios: cada grieta elige uno al abrirse. Todos comparten los papeles y estadísticas de MONSTERS
// (la dificultad sale solo del escalado por profundidad); cambian el nombre, el sprite y la forma de atacar.
//  - estilo: variante del ataque de ese papel (ver Rift.updateMonsters / monsterStrike).
//  - jefe.moves: rotación de golpes del Heraldo de ese bestiario.
export const BESTIARIES = {
  osario: {
    name: 'Osario',
    mobs: {
      grunt: { name: 'Gnarlo', spr: 'grunt', estilo: 'basico' },
      swarm: { name: 'Larva del pozo', spr: 'swarm', estilo: 'basico' },
      archer: { name: 'Osario tirador', spr: 'archer', estilo: 'flecha', shot: '#e8e0a0' },
      brute: { name: 'Cornúpeta', spr: 'brute', estilo: 'golpe' },
    },
    jefe: { spr: 'guardian', title: 'Heraldo de la Grieta', names: ['Vorgath', 'Mirelda', 'Skarn', 'Ulvash', 'Tessmor', 'Ozzkar'], moves: ['slam', 'ring', 'charge', 'summon', 'slam'], color: '#ff6040' },
  },
  colmena: {
    name: 'Colmena de Ceniza',
    mobs: {
      grunt: { name: 'Obrera de ceniza', spr: 'escarabajo', estilo: 'salto' },
      swarm: { name: 'Chispa alada', spr: 'chispa', estilo: 'zigzag' },
      archer: { name: 'Escupidor', spr: 'escupidor', estilo: 'acido', shot: '#ff9a30' },
      brute: { name: 'Mantis carapacho', spr: 'mantis', estilo: 'embestida' },
    },
    jefe: { spr: 'reina', title: 'Reina de la Colmena', names: ['Zyrrha', 'Ashkara', 'Vesspa', 'Kethrix', 'Ombrela', 'Thraxa'], moves: ['acid', 'spiral', 'charge', 'summon', 'acid'], color: '#ffa030' },
  },
  abismo: {
    name: 'Abismo Ahogado',
    mobs: {
      grunt: { name: 'Ahogado', spr: 'ahogado', estilo: 'barrido' },
      swarm: { name: 'Sanguijuela', spr: 'sanguijuela', estilo: 'impulsos' },
      archer: { name: 'Sirena de la marea', spr: 'sirena', estilo: 'abanico', shot: '#7ff0e0' },
      brute: { name: 'Cangrejo de roca', spr: 'cangrejo', estilo: 'oleada' },
    },
    jefe: { spr: 'leviatan', title: 'Leviatán de la Marea', names: ['Thalassor', 'Nhyrra', 'Brakkul', 'Ysmeria', 'Qorvath', 'Undine'], moves: ['whirl', 'wave', 'ring', 'summon', 'whirl'], color: '#60e0d0' },
  },
};

// Vida de las élites respecto a una criatura normal de su papel.
//  - ELITE_HP: valor general (Horda, guardianes de pilar y escolta de los antiguos).
//  - PACK_ELITE_HP: Marcados y Jefes de manada de los grupos del mapa (grietas y Atlas). Es menor porque
//    los Marcados vienen de a 8 (MOB_DENSITY) y un grupo de los grandes llegaba a 3.6 veces la vida del Heraldo.
export const ELITE_HP = { champion: 4, rare: 7, minion: 1.6 };
export const PACK_ELITE_HP = { champion: 2.5, rare: 5 };

export const ELITE_AFFIXES = {
  rapido: { name: 'Veloz', color: '#7fe3ff' },
  fortificado: { name: 'Pétreo', color: '#c9c9c9' },
  fundido: { name: 'Ascua', color: '#ff6a2a' },
  gelido: { name: 'Escarcha', color: '#8ad4ff' },
  vampirico: { name: 'Sanguíneo', color: '#d03050' },
  explosivo: { name: 'Volátil', color: '#ffb020' },
  escudado: { name: 'Égida', color: '#f0f0a0' },
};

export const PYLONS = {
  ira: { name: 'Ira', color: '#ff4040', duration: 30, desc: 'Daño x5' },
  viento: { name: 'Viento', color: '#40d0ff', duration: 30, desc: '+80% movimiento, +40% ataque' },
  egida: { name: 'Égida', color: '#f0e060', duration: 15, desc: 'Invulnerable' },
  tormenta: { name: 'Tormenta', color: '#b070ff', duration: 20, desc: 'Rayos sobre enemigos cercanos' },
};

// Clases jugables. Las habilidades van por ranuras:
// 0 básica (clic izq. / automática), 1 secundaria (clic der.), 2 movilidad (Espacio),
// 3 control (Q), 4 potenciador (E), 5 tónico (R), 6 ultimate (F, ver ultimates.js).
export const CLASSES = {
  arcanista: {
    name: 'Arcanista', role: 'A distancia',
    desc: 'Lanza saetas y lluvias de ascuas desde lejos. Frágil, pero castiga a distancia.',
    lifeMult: 1, armorMult: 1, baseAps: 2.5, basicCoef: 1, autoRange: 480,
    skills: [
      { id: 'bolt', key: 'Clic izq.', name: 'Saeta de Umbra', cd: 0 },
      { id: 'meteor', key: 'Clic der.', name: 'Lluvia de Ascuas', cd: 4 },
      { id: 'dash', key: 'Espacio', name: 'Paso del Velo', cd: 3 },
      { id: 'nova', key: 'Q', name: 'Anillo Gélido', cd: 8 },
      { id: 'fury', key: 'E', name: 'Frenesí', cd: 20 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'astro', key: 'F', name: 'Caída del Astro', cd: 60, text: 'Un astro enorme cae donde apuntas tras 1.5 s: gran daño en casi toda la pantalla y suelo ardiendo 5 s.' },
    ],
  },
  centinela: {
    name: 'Centinela', role: 'Cuerpo a cuerpo', melee: true,
    desc: 'Mandoble, armadura pesada y Furia de sangre: cuanto más herido está, más daño hace. Torbellino, Cosecha Roja y Juramento gastan parte de su vida, y la recupera golpeando.',
    lifeMult: 1.6, armorMult: 1.6, baseAps: 1.8, basicCoef: 1.6, autoRange: 360,
    skills: [
      { id: 'slash', key: 'Clic izq.', name: 'Tajo', cd: 0 },
      { id: 'whirl', key: 'Clic der.', name: 'Torbellino', cd: 3.5 },
      { id: 'charge', key: 'Espacio', name: 'Embestida', cd: 4 },
      { id: 'cosecha', key: 'Q', name: 'Cosecha Roja', cd: 9 },
      { id: 'oath', key: 'E', name: 'Juramento', cd: 18 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'espada', key: 'F', name: 'Espada del Juramento', cd: 60, text: 'Clavas un mandoble gigante que daña y aturde. Durante 8 s, dentro de su círculo recibes un 40% menos de daño y cada Tajo lanza una onda de acero.' },
    ],
  },
  gunner: {
    name: 'Pistolero', role: 'A distancia',
    desc: 'Pistolas, escopeta y francotirador: cambia de arma con E y encadena sus combos, cada uno con su propio enfriamiento. Rápido, versátil y letal cuando desenfunda.',
    lifeMult: 1.15, armorMult: 1.1, baseAps: 3.2, basicCoef: 0.8, autoRange: 440,
    skills: [
      { id: 'shot', key: 'Clic izq.', name: 'Disparo', cd: 0 },
      { id: 'combo', key: 'Clic der.', name: 'Combo de arma', cd: 5 },
      { id: 'dash', key: 'Espacio', name: 'Rodada', cd: 3 },
      { id: 'grenades', key: 'Q', name: 'Granadas', cd: 8 },
      { id: 'swap', key: 'E', name: 'Cambio de arma', cd: 0.6 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'duelo', key: 'F', name: 'Desenfundado Letal', cd: 60, text: 'Le das la espalda a tus enemigos y, tras 1.5 s, giras y disparas a todos los que tengas de frente: las criaturas mueren, y los élites y jefes reciben un daño enorme.' },
    ],
  },
  monje: {
    name: 'Monje Sagrado', role: 'Cuerpo a cuerpo', melee: true,
    desc: 'Puños consagrados y pasos de viento. Encadena combos que acumulan Fervor y lo descarga en golpes de luz; se protege con mantras.',
    lifeMult: 1.35, armorMult: 1.3, baseAps: 2.4, basicCoef: 1.15, autoRange: 360,
    skills: [
      { id: 'fist', key: 'Clic izq.', name: 'Puño Radiante', cd: 0 },
      { id: 'palm', key: 'Clic der.', name: 'Palma del Juicio', cd: 3 },
      { id: 'windstep', key: 'Espacio', name: 'Paso del Viento', cd: 4 },
      { id: 'bell', key: 'Q', name: 'Campana Sagrada', cd: 8 },
      { id: 'mantra', key: 'E', name: 'Mantra', cd: 18 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'avatar', key: 'F', name: 'Avatar de Luz', cd: 60, text: 'Durante 10 s un gigante de luz repite cada Puño Radiante con más alcance y tu Fervor no se gasta.' },
    ],
  },
  necromancer: {
    name: 'Necromancer', role: 'Cuerpo a cuerpo', melee: true,
    desc: 'Siega de cerca con la guadaña mientras los muertos pelean a su lado. Alza hasta 6 esqueletos y los hace estallar para dañar alrededor y recuperar vida.',
    lifeMult: 1.3, armorMult: 1.25, baseAps: 1.9, basicCoef: 1.35, autoRange: 360,
    skills: [
      { id: 'reap', key: 'Clic izq.', name: 'Siega', cd: 0 },
      { id: 'grasp', key: 'Clic der.', name: 'Garra del Osario', cd: 4 },
      { id: 'shadowstep', key: 'Espacio', name: 'Paso de Sombras', cd: 3.5 },
      { id: 'raise', key: 'Q', name: 'Alzar Esqueletos', cd: 4.5 },
      { id: 'detonate', key: 'E', name: 'Estallido de Huesos', cd: 9 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'noche', key: 'F', name: 'Noche de los Muertos', cd: 60, text: 'Durante 10 s cada criatura que muere se levanta como esqueleto, sin contar para el máximo de 6. Contra un jefe brota uno por segundo.' },
    ],
  },
  // El Druida pelea a distancia como humano y cuerpo a cuerpo como animal (ver druida.js y FORMS en talents.js).
  druida: {
    name: 'Druida', role: 'Cambiaformas', hybrid: true,
    desc: 'Lanza espinas y atrapa con raíces a media distancia, y se transforma en oso, lobo ártico o bisonte según la rama de talentos que elija. Cada animal tiene su propio combo.',
    lifeMult: 1.3, armorMult: 1.25, baseAps: 2.2, basicCoef: 1.05, autoRange: 360,
    skills: [
      { id: 'thorn', key: 'Clic izq.', name: 'Espina Viva', cd: 0 },
      { id: 'roots', key: 'Clic der.', name: 'Raíces Voraces', cd: 4 },
      { id: 'wildstep', key: 'Espacio', name: 'Paso Silvestre', cd: 3.2 },
      { id: 'grove', key: 'Q', name: 'Pozo del Bosque', cd: 8 },
      { id: 'shift', key: 'E', name: 'Cambio de Forma', cd: 5 },
      { id: 'potion', key: 'R', name: 'Tónico', cd: 30 },
      { id: 'arbol', key: 'F', name: 'Ira del Bosque', cd: 60, text: 'Un árbol ancestral brota 10 s: golpea con sus raíces a lo que tiene cerca y te cura si estás a su lado.' },
    ],
  },
};

// Fervor del Monje: cargas que da cada golpe de Puño Radiante y que gastan Palma y Campana.
export const FERVOR_MAX = 5;
export const FERVOR_PER_CHARGE = 30; // % de daño por carga gastada (más el atributo de rol)
