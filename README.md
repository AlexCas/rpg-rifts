# Grietas de Umbra

ARPG de acción en pixel art oscuro para navegador y celular. Eres un arcanista del linaje Velado que desciende a las grietas que se abren bajo el campamento: eliges la profundidad, llenas la barra de progreso destruyendo criaturas antes de que la grieta se cierre, derrotas al Heraldo y bajas más hondo con mejor botín.

## Jugar

No necesita instalación ni build, pero los módulos ES requieren servirse por HTTP:

```bash
python3 -m http.server 8000
# o
npx serve .
```

y abrir <http://localhost:8000>.

## Publicar en GitHub Pages (PWA)

El juego es una PWA: tiene `manifest.webmanifest`, iconos en `assets/` y un service worker (`sw.js`) que lo guarda para jugar sin conexión. Desde el celular se puede instalar con "Agregar a la pantalla de inicio".

1. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
2. Rama `claude/project-thread-q1ur5k`, carpeta `/ (root)`, y **Save**.
3. Queda en `https://alexcas.github.io/rpg-rifts/`.

GitHub Pages en repositorios privados necesita un plan de pago (Pro, Team o Enterprise); con el plan gratuito, el repositorio tiene que ser público.

Al publicar cambios, sube `VERSION` en `sw.js` para que los jugadores reciban los archivos nuevos.

## App de Android

`movil/` mete este mismo juego en una app con [Capacitor](https://capacitorjs.com). El código del juego es uno solo: lo que cambia dentro de la app está en `src/nativo.js` (guardado en el almacenamiento de la app, botón Atrás, pausa al salir y exportar con el menú de compartir), que en el navegador no hace nada.

- **APK de prueba**: el flujo `APK de prueba` de GitHub Actions (`.github/workflows/apk.yml`) lo compila y lo deja como artefacto `umbra-prueba`. Se ejecuta al cambiar `movil/` o a mano desde la pestaña Actions.
- **En local**: con Node 24, JDK 21 y Android Studio, `cd movil && npm ci && npm run android` y después `cd android && ./gradlew assembleDebug`.
- El APK de prueba se instala como `io.github.alexcas.umbra.prueba` y se firma con una clave pública (`movil/android/app/pruebas.keystore`). La versión para la tienda necesita su propia clave, que no debe subirse al repositorio.

## Controles

| Tecla | Acción |
|---|---|
| W A S D | Moverse |
| Clic izquierdo (mantener) | Saeta de Umbra |
| Clic derecho | Lluvia de Ascuas |
| Espacio | Paso del Velo |
| Q | Anillo Gélido (congela) |
| E | Frenesí (+50% daño) |
| R | Tónico |
| F | Ultimate: Caída del Astro |
| I | Inventario (en el campamento o durante la partida, que se detiene) |
| P | Personaje: estadísticas, Ascensión y talentos |
| T | Portal al campamento |
| Esc | Pausa / abandonar |

La tabla muestra las habilidades del Arcanista; las demás clases (Centinela, Pistolero, Monje Sagrado, Necromancer y Druida) usan las mismas teclas con las suyas, descritas en [docs/DISENO.md](docs/DISENO.md).

### Ultimates

Una por clase, con F o el botón dorado en el celular. Se recargan en 1 minuto fijo: ni la reducción de enfriamiento ni los sets lo acortan. En la Horda no se usan. El código y los números (`UL`) están en `src/ultimates.js`; el arte, en `tools/ultimates.mjs`.

| Clase | Ultimate | Qué hace |
|---|---|---|
| Arcanista | **Caída del Astro** | Tras 1.5 s cae un astro donde apuntas: daño enorme en área y suelo ardiendo 5 s |
| Centinela | **Espada del Juramento** | Un mandoble gigante daña y aturde 2 s. Durante 8 s, dentro del círculo recibes un 40% menos de daño y cada Tajo suelta una onda de acero |
| Pistolero | **Desenfundado Letal** | Da la espalda 1.5 s (quieto y con la mitad del daño recibido) y dispara a todo lo que tiene de frente: las criaturas mueren, los élites y jefes reciben 30 y 60 veces el daño del arma |
| Monje Sagrado | **Avatar de Luz** | 10 s: un gigante repite cada Puño Radiante con más alcance y el Fervor no se gasta |
| Necromancer | **Noche de los Muertos** | 10 s: lo que muere se levanta como esqueleto, sin contar para el máximo de 6 (hasta 16 más). Contra un jefe brota uno por segundo |
| Druida | **Ira del Bosque** | 10 s: un árbol golpea y ralentiza a su alrededor y cura un 3% de la vida por segundo a su lado |

A los jefes les hacen el daño completo, pero solo los ralentizan. Estallido de Huesos cura como máximo por 6 esqueletos.

### Pistolero

Su código está en `src/pistolero.js`, con los números en `GU`; el arte, en `tools/gunner.mjs`. En las partidas guardadas la clase se sigue llamando `gunner`.

| Arma (cambia con E) | Disparo (clic izq.) | Combo (clic der.) |
|---|---|---|
| Pistolas | Rápido | Mantén el clic: 5 s de fuego rápido y 5 s de enfriamiento. Si lo sueltas antes, el enfriamiento es más corto. En celular, un toque lo empieza y otro lo corta |
| Escopeta | 6 perdigones de corto alcance; cada uno atraviesa a una criatura | Dos disparos rápidos y uno lento más fuerte. Dos usos, cada uno se recarga en 5 s |
| Francotirador | Lento, al instante y a un solo objetivo | Dos disparos rápidos y uno cargado. 5 s de enfriamiento |

### Necromancer

Su código está en `src/necromancer.js`, con los números en `NC`.

| Tecla | Habilidad |
|---|---|
| Clic izquierdo | **Siega**: tajo de guadaña en arco |
| Clic derecho | **Garra del Osario**: abre un pozo y una mano esquelética daña el área |
| Espacio | **Paso de Sombras**: teletransporte corto |
| Q | **Alzar Esqueletos**: un pozo en el punto elegido levanta 2 esqueletos (duran 10 s, máximo 6; al pasarse, el más viejo se deshace) |
| E | **Estallido de Huesos**: explota a todos los esqueletos, daña el área y cura un 5% de la vida máxima por cada uno; sin esqueletos no se gasta |

Las criaturas no atacan a los esqueletos. Contra los antiguos la curación vale la mitad, como el robo de vida. En la Horda sin fin, Siega es el arma inicial y Garra del Osario el arma de clase, que desde el nivel 3 también levanta esqueletos.

### Druida

Su código está en `src/druida.js`, con los números en `DR`. Cambia de forma con E; el animal (oso, lobo ártico o bisonte) se elige en Personaje → Talentos y solo puede ser uno.

| Tecla | Humano | Oso | Lobo ártico | Bisonte |
|---|---|---|---|---|
| Clic izquierdo | **Espina Viva**: proyectil a media distancia | Garra, garra y pisotón que aturde | Mordida, mordida y aliento que congela | Testarazo, testarazo y embestida que aturde |
| Clic derecho | **Raíces Voraces**: atrapan 2 s, dañan y drenan vida | Pisotón de gran daño | Explosión Gélida: daño de frío durante 2 s | Piedra Filosa en línea |

En cualquier forma: Espacio es **Paso Silvestre** (salto en humano, carga que golpea en animal), Q es **Pozo del Bosque** (3 espíritus que buscan criaturas y explotan) y E es **Cambio de Forma**. En la Horda sin fin se queda en forma humana: Espina Viva es el arma inicial y Raíces Voraces el arma de clase.

### Celular

En pantallas táctiles el juego cambia solo a un modo simplificado: joystick virtual en la mitad izquierda, ataque y apuntado automáticos contra la criatura visible más cercana, y seis botones (las cinco habilidades, con la movilidad en la dirección del joystick, y la ultimate). Para probar este modo en escritorio, abre `?touch=1`.

La vida va en una esfera grande en la esquina inferior derecha, detrás de los botones, para que el dedo del joystick no la tape. Por fuera lleva el arco dorado de la experiencia. El líquido se agita, salpica y deja un rastro al perder vida, y sube con chispas al curarse; por debajo del 30% el aro late. Todo está en `src/esfera.js` y el arte se genera con `node tools/esfera.mjs` (Codixel). En PC es la misma esfera, en espejo, en la esquina inferior izquierda.

En el inventario: toca un objeto para ver detalles y compararlo; doble clic para equiparlo.

### Inventario durante la partida

Se abre con I, con el botón de la bolsa en el celular o desde la pausa. La partida se detiene mientras está abierto. Lo que se equipe, los talentos y los puntos de Ascensión valen al momento (`setStats` en `src/rift.js`) y se conserva el porcentaje de vida. Los objetos recogidos aparecen en «Recogido en esta partida» y ya se pueden equipar. Reiniciar talentos y cambiar de forma animal solo se puede en el campamento. En la Horda el equipo no cuenta, y en el celular se abre solo desde la pausa.

### Baúl

Está al sur del taller del Herrero y cada clase tiene el suyo (`profile.stash`). Empieza con una pestaña de 10 ranuras. Con oro se añaden 5 ranuras por compra (hasta 40 por pestaña; 200 de oro la primera y un 35% más cada vez) y pestañas (hasta 5; cuestan 1.000, 5.000, 25.000 y 125.000). Las reglas y los precios están en `src/baul.js` (`STASH`).

## Exportar e importar el progreso

La partida se guarda solo en el navegador (`localStorage`). En el campamento, **Opciones** permite pasarla a otro dispositivo: guarda un archivo `.json` o copia el mismo contenido como código, y en el otro lado se elige el archivo o se pega el código. Incluye todas las clases. Al importar se muestra lo que hay ahora y lo que trae la copia, y al confirmar se reemplaza todo. La primera vez que se abre el juego también se puede importar desde el selector de clase.

El formato y las validaciones están en `src/save.js` (`exportData`, `parseImport`, `applyImport`). Si cambia la forma de los datos guardados, actualiza `migrate`, que también se usa con las copias antiguas, y `validCharacter`.

## Portal al campamento

Con T, el botón turquesa del celular o el menú de pausa se abre un portal: tarda 1.5 s, durante los que el jugador no se mueve ni ataca; recibir un golpe o usar la movilidad lo corta. En la Horda no hay portal. Los tiempos y el dibujo están en `src/portal.js` (`PORTAL`); el resto, en `src/main.js` (`parked`, `leaveByPortal`, `returnByPortal`).

- **Al salir**, lo recogido pasa al personaje (`bank`). Lo que no cabe en el inventario espera y pasa solo cuando hay sitio.
- **La partida se detiene** tal como quedó, reloj incluido, con el botín del suelo. Se vuelve por el portal del campamento, con el equipo y los talentos que se lleven entonces.
- **Se pierde** a los 5 minutos o al empezar otra partida, y también al cerrar o recargar el juego, porque solo vive en memoria. Lo que ya se recogió está guardado.
- El portal es del personaje que lo abrió: con otra clase no se ve, pero el tiempo sigue corriendo.
- **Al completar un nodo del Atlas o vencer a un antiguo no hay salida automática.** El progreso se guarda en el momento (`winRun`), se puede recoger el botín con calma y se sale por el portal, que muestra el resumen la primera vez. Las grietas y la Horda siguen terminando solas, y morir sigue expulsando.

## Nivel máximo y dificultad

El personaje sube solo con experiencia hasta el nivel **80** (`MAX_LEVEL` en `src/config.js`); ahí deja de ganarla. Las grietas, los mapas y los Tormentos no tienen tope.

- **Dificultad**: una misma escala para todo (`difficulty()` en `src/rift.js`). Una grieta vale su profundidad; un mapa, 48 + 2 por nivel; un antiguo, su nivel + 2 por Tormento.
- **Equipo**: cae al nivel del personaje, máximo 80, y como mucho 10 niveles por encima de la dificultad (`lootLevel`).
- **Experiencia**: unas 144 grietas hasta el 80 jugando a la profundidad de tu nivel (`xpForLevel`).
- **Criaturas**: hasta la dificultad 80, +17% de vida y +13% de daño por nivel (los antiguos, +12% de daño). Desde ahí, +5% y +3%.
- **Partidas anteriores**: al cargarlas, cada personaje sube hasta su profundidad máxima (tope 80) con los puntos que falten, y el equipo de más de 80 baja a 80 (`capCharacter` y `capItem`).

## Pasivas de Únicos y Primigenios

Cada Único y Primigenio multiplica el daño de una habilidad al azar de la clase: básica, secundaria, control o ultimate (en el Necromancer, también Estallido de Huesos). El porcentaje es 0.4% por punto de dificultad donde cayó en los Únicos y 0.5% en los Primigenios, sin tope: un Único de dificultad 80 da +32% y uno de 130, +52%. Las piezas de la misma habilidad se suman. Las mejoras del herrero no la suben; la encantadora la pasa a otra habilidad con un Susurro de la misma calidad.

Los datos están en `src/loot.js` (`addPassive`, `passives`). En combate, `Rift.using(ranura, fn)` marca el daño, los proyectiles y las zonas con la habilidad que los causó; todo efecto nuevo que golpee más tarde debe pasar por ahí. Los efectos de set y las habilidades de movilidad no llevan multiplicador.

## Asalto a los antiguos

Segundo portal del campamento (arriba a la derecha). Abre un menú para elegir antiguo (la descripción no explica las mecánicas: se descubren peleando): jefes más grandes que los Heraldos, en una arena circular sombría, sin límite de tiempo. Cada antiguo suelta objetos de una sola ranura, de todas las rarezas y con probabilidad de un **primigenio** (8% sin Tormento; sube un 3,1% por Tormento hasta un tope del 70% en el Tormento 20, y si cae hay una probabilidad de un segundo de 1,25% por Tormento, con tope del 25%): los primigenios solo caen aquí, ya no en las grietas.

El nivel de los antiguos es la mayor profundidad que el personaje ha sellado, más 3, con un máximo de 80. Tienen 10, 12 o 15 barras de vida, cada una igual a un tercio de la vida de un Heraldo de ese nivel, y una mecánica al bajar a ciertas barras. El código está en `src/assault.js`.

**Tormento** (sin tope; se abre de uno en uno). Se elige en el menú del portal antes de desafiar y vale para todos los antiguos. Cada nivel sube la vida del antiguo un 10% compuesto (x2.6 en el 10) y su daño un 6% (x1.8 en el 10), cuenta como dos niveles de dificultad, y le da afijos al azar en cada combate (1 en Tormento 1-2, 2 en 3-5, 3 desde el 6): *Suelo ardiente* (charcos de fuego: resistencia a efectos), *Andanada* (ráfagas de proyectiles desde el borde, avisadas con un destello: defensa contra proyectiles), *Escolta* (dos élites marcados cada 22 s, máximo 4), *Égida* (2 s de inmunidad cada 8-11 s), *Escarcha* y *Furioso* (+25% de ritmo de ataque y velocidad). Los afijos se detienen durante las mecánicas en las que el antiguo no pelea, y la escolta se retira. El botín mejora: +20% de oro por nivel, más míticos, más probabilidad de primigenio (ver arriba), un Susurro de calidad más cada dos niveles y más probabilidad de Susurro primigenio (garantizado desde el 6). Cada antiguo guarda el récord del Tormento más alto vencido.

**Azrakhar, el Ala Carmesí** (suelta cascos). Demonio alado. Su sprite y sus animaciones (reposo, vuelo, brazos en alto al lanzar y embestida de perfil) están pintados en código con Codixel en `tools/azrakhar.mjs`, a partir de la hoja de referencia; la embestida deja una estela de fuego. Ataques normales: áreas rojas que estallan, anillo de proyectiles alrededor suyo, rectángulo rojo que dispara hacia el jugador y embestida.

- **Barra 7, pilares**: vuela al centro, invulnerable. Aparecen 4 pilares con un mago cada uno; mientras un mago vive, su pilar es inmune y cura al jefe un 1% de barra por segundo (sin pasar de la barra 8); jugando bien, el jefe recupera alrededor de media barra. Al morir el mago, el pilar se puede romper, y al romperse estalla alrededor. Termina al caer los 4 pilares.
- **Barra 5, giro**: vuela al centro, invulnerable. Toda la arena se vuelve roja salvo un cono verde que da dos vueltas completas hacia el mismo lado (derecha o izquierda, al azar al empezar; ningún texto lo dice: se ve en las flechas del cono). Fuera del cono se recibe mucho daño.
- **Barra 3, resplandor**: se queda en el centro y brilla en azul o rojo. Durante 5 segundos aparecen áreas de los dos colores; tocar una da la marca de ese color, y solo con la marca del color del jefe se le hace daño. Cada 10 segundos cambia de resplandor (puede repetir color) y borra la marca: hay que tomar una nueva cada vez. Termina al bajarle la tercera barra.

**Nyxara, la Súcubo del Velo** (suelta botas). Pintada con Codixel en `tools/nyxara.mjs` desde su hoja de referencia: reposo, vuelo, garras, conjuro de rayos y embestida de perfil; sus rayos son carmesí. 12 barras. Ataques normales: embestida, doble zarpazo en cono hacia el jugador, desaparece y reaparece a su espalda golpeando en un área, y rayos que caen en varias áreas.

- **Barra 10, patrón**: se teletransporta al centro, invulnerable, y estalla tres veces en azul o rojo (el orden hay que memorizarlo: ningún texto lo dice). Aparece un mago, que no se puede atacar, y lanza un orbe hacia ella cada 2 s, en tandas de 5 que siempre traen los colores del patrón, desordenados. Cada orbe que la alcanza la cura (0.3 barras, sin pasar de la barra 11). Hay que atrapar los orbes en el orden del patrón: uno fuera de orden quita la mitad de la vida actual, y el segundo mata. Al completar el patrón el mago desaparece.
- **Barra 7, orbes**: centro, invulnerable. Aparecen tres pilares (azul, verde y rojo). Lanza, uno tras otro, un orbe de cada color que persigue al jugador durante 5 s: hay que llevarlo hasta el pilar de su color. Si el orbe toca al jugador, si llega a otro pilar o si se acaba el tiempo, el jugador muere.
- **Barra 5, conos**: centro, invulnerable. La arena se divide en 6 conos; se iluminan tres, uno tras otro. Luego, cada 5 s, el área explota y mata a quien no esté en el cono que toca, en el mismo orden (3 explosiones).
- **Barra 2, frenesí**: ataca más rápido, pega un 20% más y embiste mucho más seguido (con embestidas más largas). Vuelven los tres pilares: hay que hacer que sus embestidas los rompan. Al romper los tres sale del frenesí.

**Morthis, el Segador Velado** (suelta pecheras). Pintado con Codixel en `tools/morthis.mjs` desde su hoja de referencia: flota con llamas verdes en el bajo de la túnica, alza y baja la guadaña al golpear y levanta la mano al conjurar; el muro dispara calaveras en llamas. Nigromante encapuchado con guadaña. 12 barras. No vuela al centro: se desvanece y reaparece allí. Ataques normales: dos guadañazos en cono avanzando hacia el jugador, una marca roja que sigue al jugador y a los 2 s deja un pozo de veneno que dura 10 s, un muro de proyectiles hacia el jugador, y un ojo sobre él con un área grande que da **Miedo** (el jugador huye sin control unos 2 s).

- **Barra 10, jaulas**: centro, invulnerable. Tres civiles enjaulados alrededor de la arena, unidos a él por un láser verde. Arrastra una jaula a la vez; solo la arrastrada se puede romper. Si llega a él, el civil muere y se cura 1/4 de barra (sin pasar de la barra 11). Termina tras las tres jaulas.
- **Barra 7, faros**: centro, invulnerable. Tres faros apuntan a sitios al azar (nunca al jefe); cada golpe gira un faro 20° y se fija al apuntar al jefe. Cada 5 s marca al jugador con un pozo de veneno (hay que dejarlos lejos de los faros). Con los tres fijos, los faros se rompen y vuelve a ser vulnerable.
- **Barra 5, luz**: centro, invulnerable. Ilumina un cono de 120° y gira media vuelta, tres veces; cada giro va a un lado al azar, avisado 1 s antes con flechas. Tocar la luz mata (ignora la vida).
- **Barra 1, oscuridad**: lleva al jugador con él al centro y deja de ser invulnerable. Solo se ve un círculo alrededor del jefe; ataca en cono cada 2 s y llegan esbirros cuerpo a cuerpo con poca vida (máximo 10 a la vez) hasta que muere.

**Draventh, el Caballero Negro** (suelta guantes). Demonio en armadura negra de placas con yelmo de cuernos, visera y gema que arden en azul, y capa hecha jirones. Pintado con Codixel en `tools/caballero.mjs`: flota con los brazos cruzados (reposo, vuelo y conjuro) y desde la barra 5 empuña el mandoble (guardia y tajo); el mandoble flotante tiene su propio sprite. 15 barras, cada una al 80% de las de los demás antiguos (unos 6 minutos de combate). Su código está en `src/caballero.js`.

- **Fase 1** (brazos cruzados, el mandoble ataca solo): viento giratorio alrededor suyo mientras el mandoble da tajos en cono empezando por su espalda hasta dar la vuelta entera (hacia la izquierda o la derecha; si sales del círculo te persigue); si estás lejos, una marca roja te sigue y a los 2 s le cae el mandoble encima; y lanza el mandoble tres veces hacia ti, cada una avisada con un rectángulo rojo.
- **Fase 2** (desde la barra 5, empuña el mandoble): tres espadazos avanzando hacia ti, 5 s girando con el mandoble mientras te persigue, y aparece a tu espalda con un golpe que, si acierta, te inmoviliza y te da tres golpes más.
- **Barra 10, franjas**: centro, invulnerable. El mandoble gira alrededor dejando un círculo seguro pequeño (fuera corta el viento) dividido en 3 franjas, verticales u horizontales. Se iluminan franjas en un orden al azar y luego hay que pararse en ellas en ese orden; cada error quita casi toda la vida (88%). Tres rondas.
- **Barra 7, mandoble**: desaparece y su mandoble cae al centro y pelea solo (giro en área, estocada en línea y caída en picado). Tiene la vida de una barra, pero no cuenta como barra del jefe; al romperlo, Draventh vuelve.
- **Barra 5, losas**: te lleva al centro y desaparece. El suelo se parte en losas que se iluminan de rojo, de lejos hacia cerca de la única segura, y luego estallan: quedarse en una roja mata. Después empuña el mandoble (fase 2).
- **Barra 3, tinieblas**: marca media arena (cualquiera de las cuatro mitades) y a los 2 s la cubre de tinieblas hasta el final: estar ahí mata. Él sigue peleando en la otra mitad.
- **Barra 1, ceguera**: solo ves un círculo pequeño a tu alrededor hasta que muere.

**Malakar, el Bufón del Caos** (suelta armas). Demonio del caos con aspecto de payaso de circo, rojo sangre y blanco, con cuernos de cascabeles y un bastón rematado en calavera. Pintado con Codixel en `tools/malakar.mjs`; los juguetes, el circo y el mundo de plataformas, en `tools/juguetes.mjs`. Pelea en una pista de circo. 10 barras. Su código está en `src/malakar.js` y el nivel de plataformas en `src/juguetes.js`.

- **Ataques**: cartas en cono hacia el jugador, pelotas de circo que caen por toda la arena, combo de cuatro bastonazos (el último más amplio) y una finta: marca una acometida que hace su sombra, reaparece a un costado y marca la verdadera.
- **Barra 7, sarcófago**: va al centro y encierra al jugador. Se sale completando una carta de 9 piezas giradas en 22 s (clic o toque; con teclado, flechas y Espacio). Si se acaba el tiempo quita el 60% de la vida máxima y empieza otra carta.
- **Barra 5, mundo de juguete**: el jugador es un payasito con un martillo en un nivel de plataformas. Tiene sobre la cabeza una pelota azul, roja o verde y debe romper las 5 de ese color; entonces se abre la puerta del final. Romper otra solo hace rebotar el martillo. Tres golpes (de los juguetes o de los pinchos) matan. Los tramos y los colores se barajan en cada partida.
- **Barra 3, sierras**: salen tres sierras fijas que dañan al tocarlas, y Malakar persigue al jugador sobre una pelota, cada vez más rápido. Es invulnerable hasta que la pelota choca con una sierra: entonces cae y queda aturdido 3 s.
- **Barra 1, juguetes**: vuelve al centro, invulnerable, y manda soldados y cajas sorpresa. Al morir marcan un área y estallan, con daño para el jugador y para él. Cuatro explosiones que lo alcancen lo matan.

Para probar desde la consola: `__game.startAssault('demonio' | 'sucubo' | 'necro' | 'caballero' | 'malakar', nivel)`.

Todos los efectos de los antiguos (explosiones, tajos, rayos, proyectiles, ondas, humo, veneno, runas de color, láseres y el ojo del miedo) son sprites animados generados con Codixel en `tools/build-art.mjs` (los `fx_` de la sección «Efectos de los antiguos»). Los avisos de las áreas (zonas rojas punteadas, conos y la luz) siguen siendo formas, para que se lean bien.

## Atlas de Umbra

Mesa del campamento con un mapa de nodos que no se acaba. Se abre en la profundidad 50 y regala el primer mapa T1. Cada personaje tiene el suyo (`profile.atlas`: semilla, nodos, mapas y tablas).

- **Nodos**: se elige uno unido a otro ya completado y se gasta un mapa. El bioma y el jefe no se muestran hasta entrar por primera vez. Salen de la semilla, así que solo se guardan los nodos visitados.
- **Mazmorra**: un inicio, un final y al menos dos caminos distintos entre ambos, con cofres. No hay límite de tiempo; el nodo se completa al derrotar al jefe gigante del bioma, y se sale con el portal.
- **Dificultad**: T1, T2, T3… sin tope. El nivel es 48 + 2 por dificultad (`mapLevel`).
- **Pilares**: 2 o 3 por nodo, opcionales. Se despiertan quedándose un segundo a su lado: tres oleadas pequeñas llenan una barra dividida en 3 y después sale el guardián, una criatura del bioma más grande y con afijos. Suelta una tabla de modificador, y una segunda con un 10%, +3% por dificultad y +10% por tabla puesta (máximo 60%).
- **Muerte**: 3 resurrecciones por nodo, una menos por cada tabla puesta. Al agotarlas o al abandonar se pierden el mapa y las tablas, se conserva lo recogido y el nodo sigue pendiente.
- **Mapas**: el jefe de una grieta sellada a tiempo desde la profundidad 50 suelta un T1 con un 30%. El jefe de un nodo y cada guardián de pilar hacen una tirada: 35% de un mapa de la misma dificultad y 15% de uno de la siguiente. Tres mapas iguales se unen en uno de la siguiente.
- **Botín del jefe**: Único 20%, +2% por dificultad (máximo 60%); Primigenio 12%, +3% por dificultad (máximo 70%).

**Tablas de modificador.** Se ponen hasta 3 al abrir un nodo y se gastan. Se pueden repetir y sus efectos se suman (`TABLETS` en `src/atlasmapa.js`).

| Tabla | Riesgo | Premio |
|---|---|---|
| de la Horda | +40% de criaturas | +20% de botín |
| del Coloso | Jefe con +30% de vida | +25% a la probabilidad de Único |
| de la Sangre | +25% de daño enemigo | +25% a la probabilidad de mapas |
| de los Marcados | Élites con un afijo más | +30% de Susurros |
| del Ritual | Oleadas de pilar un 40% más grandes | +25% a la probabilidad de segunda tabla |

Los premios multiplican la probabilidad: en T4 el Único pasa de 26% a 33% con una Tabla del Coloso.

| Bioma | Criaturas | Jefe |
|---|---|---|
| Necrópolis de Ceniza | Excavador de Tumbas, Ghoul de Ceniza, Espectro de Linterna | Osgrim, el Titán de Hueso y Ceniza |
| Bosque de Espinas y Ánimas | Reptador de Zarzas, Feral Enraizado, Ánima Corrupta | Sylvanor, el Coloso de Espinas |
| Abismo Helado y Ruinas | Caminante Helado, Acechador Glacial, Gólem de Escarcha | Yrmir, el Coloso del Abismo Helado |

Las reglas, los biomas y el generador están en `src/atlasmapa.js`; el combate, en `src/atlas.js`; el mapa del campamento, en `src/atlasvista.js`. El arte se pinta con Codixel en `tools/mobs/` (`necropolis`, `bosque`, `helado` y `biomas`). Para probar desde la consola: `__game.startNode('necropolis' | 'bosque' | 'helado', dificultad, ['horda'])`.

## Mascotas

Los antiguos sueltan huevos en el Asalto. Las reglas están en `src/mascotas.js`, la que sigue al jugador en `src/mascotavista.js`, sus habilidades en `src/rift.js` (`updatePet`) y el arte en `tools/mobs/mascotas.mjs`.

- **Huevos**: Malakar no tiene mascota propia, así que los suyos pueden ser de cualquier especie. 25% por antiguo vencido, +2% por Tormento (máximo 60%). Tras 4 victorias seguidas sin huevo, la quinta lo garantiza. Se ve en el panel del portal.
- **Nido**: junto a la fogata del campamento. Cada huevo se puede abrir tras terminar 2 partidas de cualquier modo; las abandonadas no cuentan, y una de la Horda vale si duró un minuto. La rareza se descubre al abrirlo.
- **Compañía**: una a la vez, no pelea ni la atacan. Cada personaje tiene su colección (`profile.pets`). Tres de la misma especie y rareza se fusionan en una de la siguiente. En la Horda no da bono ni habilidad.

| Mascota | La suelta | Bono | Habilidad |
|---|---|---|---|
| Cuervo de Ceniza | Azrakhar | Daño | Recoge oro y esencias de vida lejanas; revela más minimapa |
| Basilisco de Hueso | Morthis | Daño | Señala altares, cofres y pilares en el minimapa |
| Gárgola de Cantera | Draventh | Vida | Escudo del 8% de la vida cada 30 s, durante 8 s |
| Escarabajo de Cripta | Draventh | Vida | Guarda hasta 10 objetos si el inventario se llena |
| Wisp de Ánima | Morthis | Velocidad | Las esencias de vida curan un 30% más |
| Lince de Espinas | Nyxara | Velocidad | Rastro de huellas hacia el jefe |

| | Común | Encantada | Excepcional | Mítica | Primigenia |
|---|---|---|---|---|---|
| Daño | +2% | +4% | +6% | +9% | +12% |
| Vida | +3% | +5% | +8% | +11% | +15% |
| Velocidad | +2% | +3% | +4% | +6% | +8% |
| Sin Tormento | 55% | 28% | 12% | 4.5% | 0.5% |
| Tormento 15 o más | 30% | 32% | 24% | 11% | 3% |

## Horda sin fin

Tercer portal del campamento (arco carmesí, arriba a la derecha): un modo roguelike de oleadas infinitas al estilo de los *survivors*. Su código está en `src/horda.js`.

- **Desde cero**: el equipo, los talentos y la Ascensión no cuentan. Todas las partidas empiezan con la clase a nivel 1 y su ataque básico.
- **Las armas atacan solas**: el jugador se mueve y usa la habilidad de movilidad de su clase (Espacio o el botón).
- **Orbes y niveles**: 4 de cada 10 criaturas sueltan un orbe de experiencia, que vale por las que no lo sueltan (`XP_RATE`). Al subir de nivel la partida se detiene y se elige una de 3 cartas (teclas 1, 2 y 3); hay 3 cambios de cartas por partida. Caben 5 armas y 5 pasivos, con 5 niveles cada uno.
- **Armas**: el ataque básico, la habilidad secundaria de la clase y siete comunes (Runas orbitantes, Halo de Umbra, Tormenta, Esquirlas de hielo, Brasas, Guadaña errante y Almas en pena).
- **Evoluciones**: un arma de nivel 5 evoluciona al abrir un cofre si se tiene su pasivo. La carta de cada arma dice cuál es.
- **Oleadas**: las criaturas cambian cada minuto y crecen en número, vida y daño. Cada minuto llega un élite con un cofre; a mitad de minuto, un cerco; y cada cinco, el Heraldo del bestiario, tras el que se pasa al siguiente. Desde el minuto 10 la vida crece más rápido, y desde el 12 también el daño.
- **Premio**: experiencia, objetos y Susurros para el personaje, con la experiencia de su profundidad máxima y el botín a su nivel, y **gemas en bruto** en lugar de oro (`ROUGH`): la moneda del Joyero. El récord (tiempo y eliminados) se guarda por clase en `profile.horde`.

El equilibrio está en `HORDE` y las oleadas en `WAVES`. Para probar desde la consola: `__game.startHorde()`.

## Joyero, gemas y engarces

El **Joyero** está al norte del campamento. Su código está en `src/gemas.js` y los efectos en combate, en `src/rift.js` (`gemCast`, `gemHit`, `updateGemFx`).

- **Gemas en bruto** (`profile.rough`): moneda que solo se gana en la Horda sin fin. Cada clase tiene las suyas.
- **Tienda**: 5 gemas distintas que cambian cada 30 minutos de reloj, también con el juego cerrado; recargar no las cambia. Calidades menor (40), mayor (100) y radiante (220).
- **Engarces**: desde los objetos excepcionales (dorados), algunos caen con un engarce: 12% de los excepcionales, 18% de los míticos y de los únicos y 25% de los primigenios (`SOCKET_CHANCE`). El icono lleva una montura dorada en la esquina, vacía o con el color de su gema.
- **Grado**: además de su calidad, cada gema tiene un grado, uno por cada 10 puntos de dificultad donde cae y sin tope. Cada grado da +3% de daño a una habilidad: básica (Rubí, Topacio), secundaria (Zafiro), control (Amatista) o ultimate (Diamante); Esmeralda, Citrino y Ópalo potencian su propio efecto. Multiplica lo que sumen las pasivas de los Únicos y Primigenios, y en una misma habilidad cuenta solo la gema de mayor grado.
- **Dónde salen**: Heraldos 10%, jefes del Atlas 25% y antiguos 35% (`GEM_DROP`). El Joyero vende el grado de la profundidad máxima del personaje, hasta el 8.
- **Engarzar** es gratis; sacar una gema cuesta 10 gemas en bruto y no se rompe. Al vender un objeto, su gema vuelve a la bolsa. Las gemas iguales no se acumulan: cuentan la mejor calidad y el mejor grado.

| Gema | Habilidad | Efecto nuevo |
|---|---|---|
| Rubí ígneo | Ataque básico | Los golpes pueden estallar en llamas |
| Topacio de tormenta | Ataque básico | Cada quinto uso, un rayo que salta entre criaturas |
| Zafiro gélido | Secundaria | Esquirlas de hielo que ralentizan |
| Esmeralda venenosa | Movilidad | Nubes de veneno por el camino |
| Citrino solar | Movilidad | Más daño durante 3 s |
| Amatista del vacío | Control | Vórtice que arrastra y daña |
| Ópalo espectral | Potenciador | Espectros que giran alrededor |
| Diamante del alba | Tónico | Escudo y empujón |

Los efectos valen en las grietas y contra los antiguos; en la Horda no, porque allí el equipo no cuenta.

## Objetos Únicos y sets

Calidad entre el Mítico y el Primigenio: 5 atributos, sin poder mítico, y cada pieza pertenece a uno de 4 sets. Los efectos se encienden con 2, 4 y 6 piezas y se acumulan. El código y los números (`SC`) están en `src/sets.js`.

| Set | 2 piezas | 4 piezas | 6 piezas |
|---|---|---|---|
| **Colmillo de Umbra** | +40% daño crítico | Cada crítico abre una herida: 400% del daño del arma en 3 s, hasta 3 por criatura | +25% de daño a la criatura por cada herida abierta |
| **Vigilia de los Velados** | +15% vida máxima | Al perder un 25% de la vida, escudo del 30% durante 5 s (recarga 8 s) | Con escudo, +80% de daño; al acabarse estalla: 800% del daño del arma |
| **Viento del Umbral** | +10% velocidad de movimiento | Tras la habilidad de movilidad: +50% velocidad de ataque y 15% menos de daño recibido, 3 s | La movilidad deja una sombra 4 s que dispara: 120% del daño del arma cada 0.4 s |
| **Coro de las Grietas** | +20% daño de área | Cada muerte reduce 0.3 s los enfriamientos (máximo 1.5 s por segundo); contra jefes, cada 8 golpes | Cada habilidad con enfriamiento lanza una onda sobre la criatura más cercana: 125% del daño del arma |

- **Dónde caen**: de los jefes del Atlas, de los antiguos y, con un 8%, de los Heraldos desde la profundidad 50, en cualquier ranura y al nivel del resto de su botín. Cada victoria sobre un antiguo da uno con un 12% de probabilidad, +2% por nivel de Tormento (`UNIQUE_CHANCE`).
- **Susurro único**: 30% de cada antiguo vencido, con cualquier Tormento. La encantadora lo gasta para cambiar un atributo de un Único o para cambiar su set por otro al azar.
- En la Horda sin fin los sets no cuentan. Los iconos son los de los míticos con el color del set (`recolor` en `src/sprites.js`).

## Susurros y encantadora

Los **Susurros** son orbes con seis calidades, una por rareza de objeto: común, encantado, exaltado, mítico, único y primigenio. Se apilan aparte del inventario (fila «Susurros» bajo el inventario) y no ocupan casillas.

- **Grietas**: cada criatura tiene una probabilidad baja de soltar uno, menor cuanto mejor la calidad (común 1.2%, encantado 0.5%, exaltado 0.2%, mítico 0.06%); los élites la multiplican (campeón x5, raro x10) y el Heraldo suelta 2 garantizados.
- **Antiguos**: sueltan 2 de calidad al azar y, con un 50%, uno **primigenio**: los primigenios solo caen aquí.
- **Encantadora**: cambiar un atributo ya no cuesta oro; gasta un Susurro de la misma calidad que el objeto. Los objetos comunes ahora traen 1 atributo para que el Susurro común tenga uso.
- **Línea sellada**: los objetos primigenios traen una sexta línea de atributos sellada; solo un Susurro primigenio la abre (con un atributo al azar que el objeto no tenga). Los primigenios guardados antes de este cambio también la reciben.

Las probabilidades están en `ORB_DROP`, `ORB_WEIGHT` y `PRIMAL_ORB_CHANCE` de `src/loot.js`.

Tres atributos nuevos de objeto: **resistencia a efectos** (reduce el daño de quemaduras y venenos: suelos de fuego y ácido de las grietas y pozos de veneno de Morthis; máx. 60%), **defensa contra proyectiles** (máx. 50%) y **reducción de enfriamiento del dash** (Paso del Velo, Embestida, Rodada o Paso del Viento; se suma a la reducción general; máx. 50%).

## Arte

Todo el pixel art (personaje, criaturas, Heraldo, altares, iconos y texturas de la cueva) está dibujado en el código, en `src/sprites.js`, como filas de caracteres con su paleta. Para cambiar un sprite basta con editar sus filas.


### Arte generado con Codixel

`tools/build-art.mjs` usa [Codixel](https://github.com/mankidev/codixel) (MIT, copia en `tools/vendor/codixel`) para generar `assets/art.png` y `assets/art.json` a partir de los sprites de `src/sprites.js`:

- Contorno selectivo de dos tonos y luz de bordes cálida (luz desde arriba a la izquierda).
- Animaciones con huesos del Arcanista y el Centinela: reposo (4 cuadros), caminar (4) y ataque (4).
- Efectos de habilidades hechos en código, cuadro por cuadro: explosión de fuego, cometas, meteoro con cola, llamas, anillo de escarcha, torbellino de acero, onda de polvo, humo, curación y saetas.

- Los tres bestiarios de las grietas (Osario, Colmena de Ceniza y Abismo Ahogado), con sus jefes, pintados en código desde sus hojas de referencia en `tools/mobs/osario.mjs`, `colmena.mjs` y `abismo.mjs`: reposo (4 cuadros), caminar (6) y ataque (4: los dos primeros al preparar el golpe, los dos últimos al soltarlo); los jefes tienen además un conjuro (4) para los ataques a distancia. Los élites (azul «marcado» y dorado «jefe») son la misma pintura recoloreada. El juego los dibuja a escala 2 (`MOB_SCALE`).
- El Necromancer según su imagen de referencia (`tools/necromancer.mjs`), sus esqueletos (`tools/mobs/esqueleto.mjs`) y sus efectos (`tools/efectos-necro.mjs`): pozo, mano esquelética, estallido de huesos, tajos de guadaña y sombra del teletransporte.
- El Druida según su hoja de referencia (`tools/druida.mjs`), sus formas de oso, lobo ártico y bisonte (`tools/formas.mjs`) y sus efectos (`tools/efectos-druida.mjs`): savia, raíces, pozo, espíritus, zarpazos, mordida, aliento de hielo, púas, grietas y piedra filosa.
- El campamento según su hoja de referencia: el Herrero martillando en su yunque, la Encantadora con su remolino de runas y el Joyero examinando una gema (`tools/mobs/campamento.mjs`), y el decorado en `tools/mobs/decor.mjs`: la Grieta de Umbra con sus piedras rúnicas, el arco del Asalto, la forja, la pared de herramientas, el banco, la mesa rúnica, el cristal, la fogata, tiendas, pinos, estatuas, faroles, cajas, barriles y las baldosas de hierba, tierra y losa.

La pantalla de carga también está pintada con Codixel en `tools/loading.mjs` (`node tools/loading.mjs`, después de `build-art.mjs`): una Grieta de Umbra abierta en el cielo, ruinas, pinos y el Arcanista en silueta. Genera `assets/loading-bg.png`, `loading-rift.png` (12 cuadros) y `loading-hero.png` (8 cuadros), que `index.html` anima solo con CSS para que se vea antes de que cargue el juego; la barra avanza a medida que llegan `art.png` e `items.png`, y abajo rotan consejos.

Los iconos de armas, equipo y Susurros salen de las hojas de referencia en `tools/ref/` con `python3 tools/items.py` (necesita Pillow y numpy): quita el fondo, reduce cada pieza a 32x32, cuantiza la paleta y pone contorno; genera `assets/items.png` y `assets/items.json`. Cada rareza tiene su propio dibujo, y el arma depende de la clase (báculo, espada, rifle, nudillera, guadaña o cayado). Las guadañas y los cayados no vienen de una hoja de referencia: se pintan con `node tools/guadanas.mjs` y `node tools/cayados.mjs`, que generan `tools/ref/guadanas.png` y `tools/ref/cayados.png` y se ejecutan antes que `items.py`. Se ven en el inventario y también en el suelo de la grieta.

Para regenerarlos: `node tools/build-art.mjs` (con `--preview` guarda hojas de vista previa en `/tmp/cx`). Si `assets/` no carga, el juego usa los sprites dibujados en código.

## Diseño

Ver [docs/DISENO.md](docs/DISENO.md).
