// Prueba del APK en un dispositivo o emulador conectado por adb: carga, partida, botón Atrás, pausa y guardado.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const APP = 'io.github.alexcas.umbra.prueba', KEY = 'rpg-rifts-profile-v1';
const adb = (...a) => execFileSync('adb', a, { maxBuffer: 1 << 26, timeout: 60000 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('prueba', { recursive: true });
const foto = (n) => writeFileSync(`prueba/${n}.png`, adb('exec-out', 'screencap', '-p'));
let fallos = 0;
const comprobar = (texto, ok, extra = '') => { console.log(ok ? 'BIEN ' : 'FALLA', texto, extra); if (!ok) fallos++; };

let ws, id = 0;
async function abrir() {
  adb('shell', 'am', 'start', '-W', '-n', `${APP}/io.github.alexcas.umbra.MainActivity`);
  for (let i = 0; i < 60; i++) {
    await sleep(1000);
    try {
      const pid = adb('shell', 'pidof', APP).toString().trim();
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
      const p = (await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(5000) })).json()).find((x) => x.type === 'page');
      ws = new WebSocket(p.webSocketDebuggerUrl);
      await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
      if (await js('!!window.__game && !!window.__game.camp')) return;
    } catch (e) { /* aún arrancando */ }
  }
  foto('no-abre');
  throw new Error('El juego no llegó al campamento');
}
function js(expression) {
  const n = ++id;
  return new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('sin respuesta')), 20000);
    const oir = (m) => {
      const d = JSON.parse(m.data);
      if (d.id !== n) return;
      clearTimeout(t); ws.removeEventListener('message', oir);
      if (d.result.exceptionDetails) mal(new Error(JSON.stringify(d.result.exceptionDetails))); else ok(d.result.result.value);
    };
    ws.addEventListener('message', oir);
    ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
  });
}
const atras = async () => { adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); await sleep(1500); };
const enPausa = () => js(`!document.getElementById('pause').classList.contains('hidden')`);

await abrir();
await sleep(3000); foto('1-inicio');
comprobar('modo táctil', await js(`document.body.classList.contains('touch')`));
comprobar('fuente propia', await js(`document.fonts.load('16px "Pixelify Sans"').then((f) => f.length > 0)`));
await atras();
comprobar('Atrás cierra el panel', await js(`document.getElementById('hub').classList.contains('hidden')`)); foto('2-campamento');

await js('__game.startRift(3); 1');
await sleep(4000); foto('3-grieta');
comprobar('entra a una grieta', await js('!!__game.rift'));
console.log('fps en el emulador (sin GPU):', await js(`new Promise((r) => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 4000 ? requestAnimationFrame(f) : r(Math.round(n / 4)); }; f(); })`));
await atras(); comprobar('Atrás pausa', await enPausa()); foto('4-pausa');
await atras(); comprobar('Atrás reanuda', !(await enPausa()));
adb('shell', 'input', 'keyevent', 'KEYCODE_HOME'); await sleep(3000);
adb('shell', 'am', 'start', '-W', '-n', `${APP}/io.github.alexcas.umbra.MainActivity`); await sleep(3000);
comprobar('salir de la app deja la partida en pausa', await enPausa()); foto('5-al-volver');

// El sistema borra el localStorage: al abrir de nuevo, la partida vuelve desde el almacenamiento de la app.
await js(`__game.profile.gold = 4321; import('./src/save.js').then((m) => { m.saveProfile(); return new Promise((r) => setTimeout(r, 1500)); }).then(() => { localStorage.clear(); return new Promise((r) => setTimeout(r, 6000)); })`);
comprobar('localStorage vacío antes de cerrar', await js(`localStorage.getItem('${KEY}') === null`));
adb('shell', 'am', 'force-stop', APP);
await abrir();
comprobar('recupera la partida sin localStorage', (await js('__game.profile.gold')) === 4321, `oro ${await js('__game.profile.gold')}`);
foto('6-recuperada');
await js(`import('./src/nativo.js').then((m) => { m.compartirArchivo('umbra-progreso.json', '{}'); })`);
await sleep(4000); foto('7-compartir');
comprobar('abre el menú de compartir', /ChooserActivity|ResolverActivity/.test(adb('shell', 'dumpsys', 'activity', 'activities').toString()));
process.exit(fallos ? 1 : 0);
