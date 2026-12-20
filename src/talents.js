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
