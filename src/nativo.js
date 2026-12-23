// Puente con la app de Android/iOS (Capacitor, ver movil/). En el navegador NATIVO es falso y nada de esto actúa.
// La biblioteca de Capacitor la añade movil/copiar-web.mjs solo a la copia que va dentro de la app.
const Cap = window.Capacitor;
export const NATIVO = !!Cap?.isNativePlatform?.();
const plugin = (nombre) => (NATIVO ? window.capacitorExports.registerPlugin(nombre) : null);
const Preferences = plugin('Preferences'), App = plugin('App'), Filesystem = plugin('Filesystem'), Share = plugin('Share');

// El sistema puede borrar el localStorage de una app si falta espacio. La partida se guarda además en el
// almacenamiento de la app, y movil/arranque.js la recupera de ahí antes de cargar el juego.
export async function recuperarPartida(key) {
  try {
    const { value } = await Preferences.get({ key });
    if (value) localStorage.setItem(key, value);
  } catch (e) { console.error('No se pudo recuperar la partida', e); }
}
export function respaldarPartida(key, value) {
  if (NATIVO) Preferences.set({ key, value }).catch((e) => console.error('No se pudo respaldar la partida', e));
}

// Botón Atrás de Android: atras() devuelve false si no había nada que cerrar, y la app pasa a segundo plano.
export function alPulsarAtras(atras) {
  if (NATIVO) App.addListener('backButton', () => { if (!atras()) App.minimizeApp(); });
}

// Dentro de la app no hay descargas: el archivo se ofrece con el menú de compartir.
export async function compartirArchivo(nombre, texto) {
  const { uri } = await Filesystem.writeFile({ path: nombre, data: texto, directory: 'CACHE', encoding: 'utf8' });
  await Share.share({ title: nombre, files: [uri] });
}
