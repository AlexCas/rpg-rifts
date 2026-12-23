// Entrada del juego dentro de la app: recupera la partida guardada y después carga el juego.
import { recuperarPartida } from './src/nativo.js';

// TEMPORAL, para pruebas: Atlas abierto a cualquier profundidad y sin gastar mapas. Quita esta línea para volver a lo normal.
window.UMBRA_MAPAS_LIBRES = true;

await recuperarPartida('rpg-rifts-profile-v1'); // la misma clave que KEY en src/save.js
await import('./src/main.js');
