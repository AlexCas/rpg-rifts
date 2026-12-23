// Copia el juego web a movil/www, que es lo que va dentro de la app, y le añade la biblioteca de Capacitor.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url), www = new URL('./www/', import.meta.url);
rmSync(www, { recursive: true, force: true });
mkdirSync(www);
for (const f of ['style.css', 'src', 'assets']) cpSync(new URL(f, raiz), new URL(f, www), { recursive: true });
cpSync(new URL('./arranque.js', import.meta.url), new URL('arranque.js', www));
cpSync(new URL('./node_modules/@capacitor/core/dist/capacitor.js', import.meta.url), new URL('capacitor.js', www));

const juego = '<script type="module" src="src/main.js"></script>';
const html = readFileSync(new URL('index.html', raiz), 'utf8');
if (!html.includes(juego)) throw new Error('index.html ya no carga src/main.js como se esperaba: revisa movil/copiar-web.mjs');
writeFileSync(new URL('index.html', www), html
  .replace(/<link rel="manifest"[^>]*>\n/, '')
  .replace(juego, '<script src="capacitor.js"></script>\n<script type="module" src="arranque.js"></script>'));
