// Entrada del juego dentro de la app: recupera la partida guardada y después carga el juego.
import { recuperarPartida } from './src/nativo.js';

await recuperarPartida('rpg-rifts-profile-v1'); // la misma clave que KEY en src/save.js
await import('./src/main.js');
