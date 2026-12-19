// Constantes y fórmulas de escalado del juego.

export const TILE = 40;
export const MAP_W = 110;
export const MAP_H = 110;

// Duración de la falla en segundos (Diablo 3 usa 15 min; aquí es más corta para iterar rápido).
export const RIFT_TIME = 300;
// Progreso necesario para invocar al Guardián.
export const PROGRESS_GOAL = 100;
// Cuánto progreso total se reparte en el mapa (más del 100% para que no haga falta matar todo).
export const PROGRESS_PLACED = 165;

// Escalado por nivel de falla mayor (L). La vida crece más rápido que el equipo,
// lo que crea un "muro" natural que el jugador empuja optimizando su build.
export const scale = {
  hp: (L) => Math.pow(1.17, L - 1),
  dmg: (L) => Math.pow(1.075, L - 1),
  item: (L) => Math.pow(1.12, L - 1),
  xp: (L) => 1 + 0.25 * (L - 1),
};

export const MONSTERS = {
  grunt: { name: 'Caído', hp: 40, dmg: 6, speed: 95, radius: 14, color: '#c47a45', progress: 1, kind: 'melee', range: 28, atkCd: 1.1, xp: 4 },
  swarm: { name: 'Larva', hp: 14, dmg: 3, speed: 150, radius: 9, color: '#9bc24a', progress: 0.4, kind: 'melee', range: 22, atkCd: 0.8, xp: 1.5 },
  archer: { name: 'Arquero esqueleto', hp: 30, dmg: 7, speed: 85, radius: 13, color: '#d9d3b0', progress: 1, kind: 'ranged', range: 320, atkCd: 1.8, xp: 4 },
  brute: { name: 'Bruto', hp: 170, dmg: 16, speed: 62, radius: 24, color: '#8a4fb8', progress: 4, kind: 'slam', range: 70, atkCd: 2.4, xp: 14 },
};

export const ELITE_AFFIXES = {
  rapido: { name: 'Rápido', color: '#7fe3ff' },
  fortificado: { name: 'Fortificado', color: '#c9c9c9' },
  fundido: { name: 'Fundido', color: '#ff6a2a' },
  gelido: { name: 'Gélido', color: '#8ad4ff' },
  vampirico: { name: 'Vampírico', color: '#d03050' },
  explosivo: { name: 'Explosivo', color: '#ffb020' },
  escudado: { name: 'Escudado', color: '#f0f0a0' },
};

export const PYLONS = {
  poder: { name: 'Poder', color: '#ff4040', duration: 30, desc: 'Daño x5' },
  velocidad: { name: 'Velocidad', color: '#40d0ff', duration: 30, desc: '+80% movimiento, +40% ataque' },
  escudo: { name: 'Escudo', color: '#f0e060', duration: 15, desc: 'Invulnerable' },
  canalizacion: { name: 'Canalización', color: '#b070ff', duration: 20, desc: 'Rayos sobre enemigos cercanos' },
};

export const SKILLS = [
  { id: 'bolt', key: 'Clic izq.', name: 'Proyectil arcano', baseCd: 0, color: '#9fd0ff' },
  { id: 'meteor', key: 'Clic der.', name: 'Meteoro', baseCd: 4, color: '#ff8a3a' },
  { id: 'dash', key: 'Espacio', name: 'Teletransporte', baseCd: 3, color: '#c9a0ff' },
  { id: 'nova', key: 'Q', name: 'Nova gélida', baseCd: 8, color: '#8ae0ff' },
  { id: 'fury', key: 'E', name: 'Furia', baseCd: 20, color: '#ff5050' },
  { id: 'potion', key: 'R', name: 'Poción', baseCd: 30, color: '#ff3060' },
];
