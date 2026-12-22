// Árbol de talentos: 3 ramas por clase. Cada rama es una cadena de 6 nodos; para aprender un
// nodo hace falta al menos 1 punto en el anterior. Los nodos clave (key) cambian cómo funciona una habilidad.

const pct = (n) => (r) => `+${n * r}%`;

export const TALENTS = {
  arcanista: [
    {
      id: 'ascuas', name: 'Ascuas', color: '#ff8a3a', desc: 'Fuego y Lluvia de Ascuas',
      nodes: [
        { id: 'a1', name: 'Brasas vivas', max: 3, desc: (r) => `Lluvia de Ascuas inflige ${pct(8)(r)} de daño.` },
        { id: 'a2', name: 'Saetas ígneas', max: 3, desc: (r) => `Las saetas tienen un ${10 * r}% de probabilidad de quemar (90% del golpe en 3 s).` },
        { id: 'a3', name: 'Suelo calcinado', max: 1, key: true, desc: () => 'Lluvia de Ascuas deja el suelo ardiendo 3 s: quema a las criaturas que lo pisan.' },
        { id: 'a4', name: 'Combustión', max: 3, desc: (r) => `Lluvia de Ascuas cubre un área ${pct(10)(r)} mayor.` },
        { id: 'a5', name: 'Avivar', max: 3, desc: (r) => `Matar a una criatura que arde reduce ${(0.3 * r).toFixed(1)} s el enfriamiento de Lluvia de Ascuas.` },
        { id: 'a6', name: 'Cometas', max: 1, key: true, desc: () => 'Lluvia de Ascuas suelta además 3 cometas pequeños alrededor del objetivo.' },
      ],
    },
    {
      id: 'escarcha', name: 'Escarcha', color: '#8ae0ff', desc: 'Control y congelación',
      nodes: [
        { id: 'e1', name: 'Frío penetrante', max: 3, desc: (r) => `Anillo Gélido inflige ${pct(12)(r)} de daño y congela ${(0.3 * r).toFixed(1)} s más.` },
        { id: 'e2', name: 'Saetas heladas', max: 3, desc: (r) => `Las saetas ralentizan, y haces ${pct(5)(r)} de daño a criaturas ralentizadas o congeladas.` },
        { id: 'e3', name: 'Corazón de hielo', max: 1, key: true, desc: () => 'Anillo Gélido te da un escudo que absorbe daño igual al 25% de tu vida durante 5 s.' },
        { id: 'e4', name: 'Invierno largo', max: 3, desc: (r) => `Anillo Gélido se recarga ${(0.7 * r).toFixed(1)} s antes.` },
        { id: 'e5', name: 'Quebrar', max: 3, desc: (r) => `${pct(6)(r)} de probabilidad de crítico contra criaturas congeladas.` },
        { id: 'e6', name: 'Esquirlas', max: 1, key: true, desc: () => 'Las criaturas que mueren congeladas estallan en 6 esquirlas de hielo.' },
      ],
    },
    {
      id: 'velo', name: 'Velo', color: '#c9a0ff', desc: 'Movilidad y saetas',
      nodes: [
        { id: 'v1', name: 'Manos rápidas', max: 3, desc: (r) => `${pct(5)(r)} de velocidad de ataque.` },
        { id: 'v2', name: 'Paso ligero', max: 3, desc: (r) => `Paso del Velo se recarga ${(0.3 * r).toFixed(1)} s antes.` },
        { id: 'v3', name: 'Doble paso', max: 1, key: true, desc: () => 'Tras usar Paso del Velo puedes volver a usarlo una vez más antes del enfriamiento.' },
        { id: 'v4', name: 'Concentración', max: 3, desc: (r) => `${pct(10)(r)} de daño crítico.` },
        { id: 'v5', name: 'Velo protector', max: 3, desc: (r) => `Recibes un ${5 * r}% menos de daño.` },
        { id: 'v6', name: 'Saetas errantes', max: 1, key: true, desc: () => 'Las saetas rebotan hacia otra criatura cercana después de golpear.' },
      ],
    },
  ],
  centinela: [
    {
      id: 'acero', name: 'Acero', color: '#d0d0e0', desc: 'Tajo y Torbellino',
      nodes: [
        { id: 's1', name: 'Filo templado', max: 3, desc: (r) => `Tajo inflige ${pct(8)(r)} de daño.` },
        { id: 's2', name: 'Ritmo', max: 3, desc: (r) => `${pct(5)(r)} de velocidad de ataque.` },
        { id: 's3', name: 'Tercer golpe', max: 1, key: true, desc: () => 'Cada tercer Tajo lanza una onda de acero que atraviesa a las criaturas.' },
        { id: 's4', name: 'Torbellino afilado', max: 3, desc: (r) => `Torbellino inflige ${pct(12)(r)} de daño.` },
        { id: 's5', name: 'Alcance', max: 3, desc: (r) => `Tajo y Torbellino llegan ${pct(8)(r)} más lejos.` },
        { id: 's6', name: 'Danza de acero', max: 1, key: true, desc: () => 'Torbellino sigue girando: 3 golpes más al 60% de daño.' },
      ],
    },
    {
      id: 'bastion', name: 'Bastión', color: '#f0c060', desc: 'Defensa y castigo',
      nodes: [
        { id: 'b1', name: 'Coraza', max: 3, desc: (r) => `${pct(10)(r)} de armadura.` },
        { id: 'b2', name: 'Aguante', max: 3, desc: (r) => `${pct(6)(r)} de vida.` },
        { id: 'b3', name: 'Espinas', max: 1, key: true, desc: () => 'Las criaturas que te golpean cuerpo a cuerpo reciben el 120% de tu daño de arma.' },
        { id: 'b4', name: 'Clamor férreo', max: 3, desc: (r) => `Clamor aturde ${(0.3 * r).toFixed(1)} s más y se recarga ${(0.8 * r).toFixed(1)} s antes.` },
        { id: 'b5', name: 'Firmeza', max: 3, desc: (r) => `Recibes un ${4 * r}% menos de daño.` },
        { id: 'b6', name: 'Juramento inquebrantable', max: 1, key: true, desc: () => 'Mientras Juramento está activo no puedes morir: tu vida no baja de 1.' },
      ],
    },
    {
      id: 'sangre', name: 'Sangre', color: '#ff4050', desc: 'Agresión y robo de vida',
      nodes: [
        { id: 'r1', name: 'Sed', max: 3, desc: (r) => `Cada golpe de Tajo cura un ${(0.2 * r).toFixed(1)}% más de tu vida máxima.` },
        { id: 'r2', name: 'Al borde', max: 3, desc: (r) => `${pct(6)(r)} de daño cuando tienes menos de la mitad de vida.` },
        { id: 'r3', name: 'Embestida voraz', max: 1, key: true, desc: () => 'Si Embestida mata a una criatura, se recarga al instante.' },
        { id: 'r4', name: 'Zancada', max: 3, desc: (r) => `${pct(4)(r)} de velocidad de movimiento.` },
        { id: 'r5', name: 'Carnicero', max: 3, desc: (r) => `${pct(8)(r)} de daño a élites.` },
        { id: 'r6', name: 'Berserker', max: 1, key: true, desc: () => '−30% de armadura, pero +30% de daño y +20% de velocidad de ataque.' },
      ],
    },
  ],
  gunner: [
    {
      id: 'gatillo', name: 'Gatillo', color: '#ffb040', desc: 'Velocidad de ataque y daño general',
      nodes: [
        { id: 'g1', name: 'Gatillo fácil', max: 3, desc: (r) => `${pct(5)(r)} de velocidad de ataque.` },
        { id: 'g2', name: 'Calibre', max: 3, desc: (r) => `${pct(3)(r)} de daño a todas las habilidades.` },
        { id: 'g3', name: 'Ráfaga', max: 1, key: true, desc: () => 'Cada cuarto Disparo sale en abanico de 3 balas.' },
        { id: 'g4', name: 'Adrenalina', max: 3, desc: (r) => `Sobrecarga dura ${r} s más.` },
        { id: 'g5', name: 'Cadencia', max: 3, desc: (r) => `Sobrecarga da ${pct(10)(r)} más de velocidad de ataque.` },
        { id: 'g6', name: 'Gatillo infinito', max: 1, key: true, desc: () => 'Cada Disparo reduce 0.1 s el enfriamiento de Láser y de Lluvia de balas.' },
      ],
    },
    {
      id: 'laser', name: 'Láser', color: '#ff4060', desc: 'El láser del clic derecho',
      nodes: [
        { id: 'l1', name: 'Foco', max: 3, desc: (r) => `Láser inflige ${pct(12)(r)} de daño.` },
        { id: 'l2', name: 'Lente rápida', max: 3, desc: (r) => `Láser sale más rápido (${Math.max(0.04, 0.22 - 0.05 * r).toFixed(2)} s) y se recarga ${(0.3 * r).toFixed(1)} s antes.` },
        { id: 'l3', name: 'Haz doble', max: 1, key: true, desc: () => 'Disparas 2 láseres en lugar de 1.' },
        { id: 'l4', name: 'Amplitud', max: 3, desc: (r) => `Láser es ${pct(15)(r)} más largo y más ancho.` },
        { id: 'l5', name: 'Prisma', max: 3, desc: (r) => `Láser inflige ${pct(6)(r)} de daño.${r >= 3 ? ' Disparas un láser más.' : ' Con 3 rangos disparas un láser más.'}` },
        { id: 'l6', name: 'Cañón de carga', max: 1, key: true, desc: () => 'Mantén el clic derecho para cargar el láser hasta 1.2 s: al soltar inflige hasta +125% de daño y es más ancho.' },
      ],
    },
    {
      id: 'metralla', name: 'Metralla', color: '#ffd040', desc: 'Lluvia de balas',
      nodes: [
        { id: 'm1', name: 'Saturación', max: 3, desc: (r) => `Lluvia de balas inflige ${pct(12)(r)} de daño.` },
        { id: 'm2', name: 'Área amplia', max: 3, desc: (r) => `Lluvia de balas cubre un área ${pct(10)(r)} mayor.` },
        { id: 'm3', name: 'Plomo', max: 1, key: true, desc: () => 'Las criaturas alcanzadas quedan vulnerables 3 s: reciben un 15% más de daño de todo.' },
        { id: 'm4', name: 'Persistencia', max: 3, desc: (r) => `Lluvia de balas dura ${(0.5 * r).toFixed(1)} s más.` },
        { id: 'm5', name: 'Supresión', max: 3, desc: (r) => `La lluvia ralentiza a las criaturas y les hace ${pct(6)(r)} de daño si ya están ralentizadas.` },
        { id: 'm6', name: 'Detonación final', max: 1, key: true, desc: () => 'Al terminar, la lluvia estalla e inflige un golpe fuerte en toda el área.' },
      ],
    },
  ],
  monje: [
    {
      id: 'punos', name: 'Puños', color: '#ffd070', desc: 'Combo y velocidad',
      nodes: [
        { id: 'p1', name: 'Manos veloces', max: 3, desc: (r) => `${pct(5)(r)} de velocidad de ataque.` },
        { id: 'p2', name: 'Golpe templado', max: 3, desc: (r) => `Puño Radiante inflige ${pct(8)(r)} de daño.` },
        { id: 'p3', name: 'Patada giratoria', max: 1, key: true, desc: () => 'El combo gana un cuarto golpe: una patada giratoria que golpea a todo alrededor.' },
        { id: 'p4', name: 'Fervor ardiente', max: 3, desc: (r) => `Cada golpe de Puño Radiante tiene un ${15 * r}% de probabilidad de dar una carga de Fervor extra.` },
        { id: 'p5', name: 'Llama interior', max: 3, desc: (r) => `Con las 5 cargas de Fervor llenas haces ${pct(5)(r)} de daño.` },
        { id: 'p6', name: 'Combo infinito', max: 1, key: true, desc: () => 'El combo ya no se reinicia si dejas de golpear, y cada quinto Puño Radiante cae un rayo sagrado sobre el enemigo.' },
      ],
    },
    {
      id: 'juicio', name: 'Juicio', color: '#ffe8a0', desc: 'Palma y marcas',
      nodes: [
        { id: 'j1', name: 'Palma pesada', max: 3, desc: (r) => `Palma del Juicio inflige ${pct(12)(r)} de daño.` },
        { id: 'j2', name: 'Alcance sagrado', max: 3, desc: (r) => `Palma del Juicio llega ${pct(12)(r)} más lejos y cubre un cono más ancho.` },
        { id: 'j3', name: 'Marca contagiosa', max: 1, key: true, desc: () => 'Cuando muere una criatura marcada, la marca salta a 3 criaturas cercanas.' },
        { id: 'j4', name: 'Sentencia', max: 3, desc: (r) => `Las criaturas marcadas reciben un ${15 + 5 * r}% más de daño (en vez de 15%).` },
        { id: 'j5', name: 'Juicio firme', max: 3, desc: (r) => `Palma del Juicio aturde ${(0.4 * r).toFixed(1)} s, también a los élites (al Heraldo lo ralentiza).` },
        { id: 'j6', name: 'Detonación', max: 1, key: true, desc: () => 'Palma del Juicio detona las marcas: cada criatura marcada que alcanza estalla en una explosión de luz.' },
      ],
    },
    {
      id: 'serenidad', name: 'Serenidad', color: '#a0e0ff', desc: 'Defensa',
      nodes: [
        { id: 'z1', name: 'Mantra prolongado', max: 3, desc: (r) => `Mantra dura ${r} s más.` },
        { id: 'z2', name: 'Paso sereno', max: 3, desc: (r) => `${pct(3)(r)} de probabilidad de esquivar.` },
        { id: 'z3', name: 'Campana protectora', max: 1, key: true, desc: () => 'Campana Sagrada te da un escudo que absorbe daño igual al 20% de tu vida durante 5 s.' },
        { id: 'z4', name: 'Bloqueo', max: 3, desc: (r) => `${8 * r}% de probabilidad de bloquear un golpe y recibir la mitad de daño.` },
        { id: 'z5', name: 'Cuerpo templado', max: 3, desc: (r) => `Recibes un ${4 * r}% menos de daño.` },
        { id: 'z6', name: 'Iluminación', max: 1, key: true, desc: () => 'Al recibir un golpe mortal quedas con 1 de vida e invulnerable 2 s. Una vez por grieta.' },
      ],
    },
  ],
  necromancer: [
    {
      id: 'guadana', name: 'Guadaña', color: '#5ff0b0', desc: 'Siega y Paso de Sombras',
      nodes: [
        { id: 'n1', name: 'Filo funesto', max: 3, desc: (r) => `Siega inflige ${pct(8)(r)} de daño.` },
        { id: 'n2', name: 'Cosecha ágil', max: 3, desc: (r) => `${pct(5)(r)} de velocidad de ataque.` },
        { id: 'n3', name: 'Marca de la muerte', max: 1, key: true, desc: () => 'Siega remata al instante a las criaturas con menos del 15% de vida (8% si son élites). No afecta a los jefes.' },
        { id: 'n4', name: 'Pies de sombra', max: 3, desc: (r) => `Paso de Sombras se recarga ${(0.4 * r).toFixed(1)} s antes.` },
        { id: 'n5', name: 'Filo sediento', max: 3, desc: (r) => `Cada Siega que acierta cura un ${(0.3 * r).toFixed(1)}% de tu vida máxima.` },
        { id: 'n6', name: 'Emboscada', max: 1, key: true, desc: () => 'Tras usar Paso de Sombras, tu siguiente Siega (3 s) golpea a todo tu alrededor e inflige +150% de daño.' },
      ],
    },
    {
      id: 'osario', name: 'Osario', color: '#e8dcb4', desc: 'Garra del Osario',
      nodes: [
        { id: 'h1', name: 'Huesos afilados', max: 3, desc: (r) => `Garra del Osario inflige ${pct(12)(r)} de daño.` },
        { id: 'h2', name: 'Fosa ancha', max: 3, desc: (r) => `Garra del Osario cubre un área ${pct(10)(r)} mayor.` },
        { id: 'h3', name: 'Presa', max: 1, key: true, desc: () => 'La mano atrapa a las criaturas que golpea y las inmoviliza 1.2 s (a los jefes los ralentiza).' },
        { id: 'h4', name: 'Tumba inquieta', max: 3, desc: (r) => `Garra del Osario se recarga ${(0.4 * r).toFixed(1)} s antes.` },
        { id: 'h5', name: 'Podredumbre', max: 3, desc: (r) => `Las criaturas golpeadas por la mano reciben ${pct(5)(r)} de daño de todo durante 4 s.` },
        { id: 'h6', name: 'Cementerio', max: 1, key: true, desc: () => 'Brotan dos manos más pequeñas a los lados, con el 60% del daño cada una.' },
      ],
    },
    {
      id: 'legion', name: 'Legión', color: '#8af07a', desc: 'Esqueletos y Estallido de Huesos',
      nodes: [
        { id: 'c1', name: 'Huesos recios', max: 3, desc: (r) => `Los esqueletos infligen ${pct(12)(r)} de daño.` },
        { id: 'c2', name: 'Llamada veloz', max: 3, desc: (r) => `Alzar Esqueletos se recarga ${(0.4 * r).toFixed(1)} s antes.` },
        { id: 'c3', name: 'Guardia de hueso', max: 1, key: true, desc: () => 'Recibes un 3% menos de daño por cada esqueleto en pie (hasta un 18%).' },
        { id: 'c4', name: 'Médula volátil', max: 3, desc: (r) => `Estallido de Huesos inflige ${pct(12)(r)} de daño.` },
        { id: 'c5', name: 'Festín', max: 3, desc: (r) => `Estallido de Huesos cura un ${r}% más de tu vida por cada esqueleto (en total, ${5 + r}%).` },
        { id: 'c6', name: 'Sin descanso', max: 1, key: true, desc: () => 'Por cada dos esqueletos que haces estallar, uno vuelve a levantarse.' },
      ],
    },
  ],
};

export const TALENT_CAP = 30;
// 1 punto de talento por cada rango de Ascensión a partir del 2, hasta el tope.
export const talentPoints = (ch) => Math.max(0, Math.min(TALENT_CAP, ch.level - 1));
export const spentPoints = (ch) => Object.values(ch.talents || {}).reduce((a, b) => a + b, 0);
export const rank = (ch, id) => (ch.talents && ch.talents[id]) || 0;

export function canLearn(ch, branch, i) {
  const n = branch.nodes[i];
  if (rank(ch, n.id) >= n.max) return false;
  if (spentPoints(ch) >= talentPoints(ch)) return false;
  return i === 0 || rank(ch, branch.nodes[i - 1].id) > 0;
}
export function learn(ch, branch, i) {
  if (!canLearn(ch, branch, i)) return false;
  ch.talents = ch.talents || {};
  ch.talents[branch.nodes[i].id] = rank(ch, branch.nodes[i].id) + 1;
  return true;
}
export const respecCost = (ch) => Math.round(40 * Math.pow(1.18, ch.level));

// Lee el rango de un talento desde un mapa {id: rango} (para el cálculo de estadísticas y la grieta).
export const tr = (talents, id) => (talents && talents[id]) || 0;
