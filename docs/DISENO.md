# Grietas de Umbra: documento de diseño

ARPG web de descensos contra reloj: entrar a una grieta de la profundidad elegida, llenar una barra de progreso destruyendo criaturas, derrotar al Heraldo y desbloquear profundidades mayores con equipo cada vez mejor. El bucle se inspira en los modos de mazmorra contra reloj de los ARPG clásicos, pero el mundo, los nombres y el arte son propios.

## Mundo

- **El Velo**: la frontera entre el mundo y el Umbra, un plano de sombra. Cuando se desgarra se abren **grietas** que escupen criaturas.
- **Los Velados**: humanos que cruzaron el Velo y volvieron cambiados; pueden entrar en las grietas sin perderse. El personaje jugable es una **arcanista** de este linaje.
- **El campamento**: base de los Velados sobre las grietas.
- **Heraldo de la Grieta**: el coloso que custodia cada grieta (Vorgath, Mirelda, Skarn, Ulvash, Tessmor, Ozzkar).
- **Ascensión**: cada nivel del personaje, hasta el 80, da un punto en Furia, Vitalidad, Precisión o Letalidad. Lo que no tiene fin es el contenido.

## Glosario de nombres propios

| Concepto | Nombre en el juego |
|---|---|
| Modo principal / nivel | Grieta · Profundidad N |
| Jefe final | Heraldo de la Grieta |
| Progresión del personaje | Nivel (máximo 80) y puntos de Ascensión |
| Potenciadores temporales | Altares de Ira, Viento, Égida y Tormenta |
| Rarezas | Común, Encantado, Excepcional, Mítico, Único, Primigenio |
| Sets de Únicos | Colmillo de Umbra, Vigilia de los Velados, Viento del Umbral, Coro de las Grietas |
| Élites | Marcados (grupo de 8, con 2.5 veces la vida normal) y Jefes de manada con nombre y secuaces (5 veces la vida normal) |
| Afijos de élite | Veloz, Pétreo, Ascua, Escarcha, Sanguíneo, Volátil, Égida |
| Criaturas (Osario) | Gnarlo, Larva del pozo, Osario tirador, Cornúpeta |
| Criaturas (Colmena de Ceniza) | Obrera de ceniza, Chispa alada, Escupidor, Mantis carapacho; jefa: Reina de la Colmena |
| Criaturas (Abismo Ahogado) | Ahogado, Sanguijuela, Sirena de la marea, Cangrejo de roca; jefe: Leviatán de la Marea |
| Criaturas (Necrópolis de Ceniza) | Excavador de Tumbas, Ghoul de Ceniza, Espectro de Linterna; jefe: Osgrim |
| Criaturas (Bosque de Espinas y Ánimas) | Reptador de Zarzas, Feral Enraizado, Ánima Corrupta; jefe: Sylvanor |
| Criaturas (Abismo Helado y Ruinas) | Caminante Helado, Acechador Glacial, Gólem de Escarcha; jefe: Yrmir |
| Mascotas | Cuervo de Ceniza, Basilisco de Hueso, Gárgola de Cantera, Escarabajo de Cripta, Wisp de Ánima, Lince de Espinas |
| Habilidades | Saeta de Umbra, Lluvia de Ascuas, Paso del Velo, Anillo Gélido, Frenesí, Tónico |
| Curación en el suelo | Esencias de vida |

## Bestiarios

Cada grieta elige al abrirse uno de tres bestiarios (`BESTIARIES` en `src/config.js`). Es solo variedad: todos usan los mismos papeles y estadísticas de `MONSTERS` y la dificultad sale del escalado por profundidad. Cambian el nombre, el sprite y la forma de atacar.

| Papel | Osario | Colmena de Ceniza | Abismo Ahogado |
|---|---|---|---|
| Cuerpo a cuerpo | Gnarlo: golpe corto | Obrera de ceniza: se agacha y salta sobre el jugador | Ahogado: zarpazo en arco, algo más lento y de más alcance |
| Enjambre | Larva del pozo: va recto | Chispa alada: vuela en eses | Sanguijuela: avanza a tirones |
| A distancia | Osario tirador: flecha recta | Escupidor: glóbulo que cae donde estabas y deja ácido un momento | Sirena: tres gotas en abanico, más débiles |
| Bruto | Cornúpeta: pisotón en área | Mantis carapacho: embestida en línea | Cangrejo de roca: ola en cono |
| Jefe | Heraldo: pisotón, anillo, carga, invocar | Reina: lluvia de ácido, espiral, carga, invocar | Leviatán: remolinos, muro de agua con hueco, anillo, invocar |

Comprobado con una simulación (profundidad 10, jugador quieto que no ataca, misma manada): el daño recibido de las manadas y de los jefes queda dentro de un ±10% entre bestiarios. Para probar uno en concreto: `?bestiario=osario`, `?bestiario=colmena` o `?bestiario=abismo`.

## Dirección de arte

Pixel art "chunky" y legible (sprites de 12 a 24 px escalados x3 o x4 sin suavizado), con paleta oscura: piedra violácea, negro azulado, luz cálida de antorchas y acentos saturados solo en lo importante (ojos, cristales, botín, peligros). Contorno casi negro en todos los sprites para que se lean sobre el suelo. Las élites se distinguen por paleta (azul los Marcados, oro los Jefes) además del aura. La interfaz usa la fuente Pixelify Sans, marcos cuadrados con bordes dobles y barras con textura de franjas.

Todo el arte se genera en `src/sprites.js` a partir de filas de caracteres, así que se puede iterar sin herramientas externas o sustituir más adelante por hojas de sprites PNG.

## Bucle actual

1. **Campamento**: estadísticas, puntos de Ascensión, equipo, inventario con comparación de DPS/vida, selector de profundidad.
2. **Grieta**: cueva procedural, packs normales y élites, altares, esencias de vida, botín en el suelo con haz de luz para míticos.
3. **Heraldo** al 100%: los monstruos restantes desaparecen y el jefe aparece cerca.
4. **Resultados**: tiempo, experiencia, oro, objetos y profundidades desbloqueadas. Desde ahí se puede continuar a la siguiente profundidad (o reintentar) sin volver al campamento. Morir expulsa de la grieta con lo recogido hasta ese momento; no hay reaparición. Todo se guarda en `localStorage`.

## Personaje y combate

Un solo personaje (la arcanista) con seis habilidades fijas: Saeta de Umbra, Lluvia de Ascuas, Paso del Velo, Anillo Gélido, Frenesí y Tónico. El daño se calcula así: daño del arma × coeficiente de la habilidad × (1 + %daño) × crítico × multiplicadores (élites, Frenesí, altar de Ira).

Poderes míticos incluidos, que cambian cómo se juega: torrente (3 proyectiles), eco (atraviesa), lluvia doble, paso sombrío, vacío (+60% a élites y al Heraldo), caparazón, escarcha, frenesí eterno.

## Versión para celular

En táctil se quita todo lo que exige precisión con el ratón: la Saeta de Umbra dispara sola a la criatura visible más cercana, la Lluvia de Ascuas cae sobre ese mismo objetivo y el Paso del Velo sigue al joystick para esquivar. Frenesí se elimina para dejar solo cuatro botones. El jugador decide únicamente dónde moverse y cuándo usar habilidades, como en la mayoría de los ARPG móviles.

## Atlas de Umbra

Modo de mapas sin final. Los nodos salen de una semilla por personaje, así que el mapa crece en cualquier dirección sin guardar más que lo visitado. El generador coloca salas entre un inicio y un final y comprueba que haya al menos dos caminos: en 900 mazmorras de prueba ninguna quedó cortada ni con un solo camino.

Los mapas se sostienen con una mezcla de botín y grietas. En una simulación de rachas de hasta 20 nodos que empiezan con un solo mapa T1, haciendo todos los pilares y sin tablas, el 85% llegó a 20 y la media fue de 17.3. Sin hacer pilares, los mapas se acaban enseguida. Un nodo T1 equivale a una grieta de profundidad 50; su jefe tiene 2.4 veces la vida del Heraldo y el mismo daño por golpe. Bajo la mitad de la vida, ataca más rápido.

## Mascotas

Un empujón pequeño y una comodidad, no poder obligatorio: el bono crece con la rareza y la habilidad es igual en todas. El daño multiplica al final para que valga lo mismo con cualquier equipo. El escudo de la Gárgola dura 8 s y no los 30 enteros, porque con 6 piezas de Vigilia de los Velados tener escudo da +80% de daño.

## Horda sin fin

Modo aparte de la progresión: aquí el poder se construye en la partida y se pierde al terminar. El bucle es moverse, recoger gemas, elegir mejoras y evolucionar armas mientras la horda crece. Empezar desde cero permite un solo equilibrio para todos los personajes, y el premio (al nivel de la profundidad máxima) lo conecta con el resto del juego.

Reglas para que funcione con las criaturas de las grietas: los golpes cuerpo a cuerpo de criaturas normales se turnan (uno cada 0.15 s), las flechas y los pisotones pegan menos, hay un tope de tiradores a la vez y las criaturas que quedan atrás reaparecen por delante.

Un bot sencillo (huye de lo cercano, no esquiva golpes avisados) dura entre 3 y 15 minutos según las cartas, casi siempre unos 5.

## Balance observado (bot automático, equipo inicial, sin esquivar)

| Nivel | Resultado |
|---|---|
| Profundidad 1 | Completada en ~2:45 con 3 muertes |
| Profundidad 5 | 100% en ~4:00, el Heraldo lo derrota antes del tiempo |
| Profundidad 10+ | No pasa del 20%: hace falta equipo y Ascensión |

Un jugador humano que esquiva rinde bastante mejor, pero el muro aparece donde debería.

## Talentos

Cada clase tiene 3 ramas de 6 nodos encadenados (Personaje → Talentos). Se gana 1 punto por nivel desde el 2, con un máximo de 30, así que no se puede completar todo: hay que elegir. Los nodos 3 y 6 de cada rama (◆) cambian cómo funciona una habilidad. Reiniciar los talentos cuesta oro y el precio sube con el rango.

- Arcanista: Ascuas (Lluvia de Ascuas, quemaduras, suelo ardiendo, cometas), Escarcha (Anillo Gélido, ralentizar, escudo de hielo, esquirlas) y Velo (velocidad de ataque, doble Paso del Velo, saetas que rebotan).
- Centinela: Acero (Tajo y Torbellino, onda en el tercer tajo, danza de acero), Bastión (armadura, vida, espinas, Cosecha Roja, no morir durante Juramento) y Sangre (curación, más Furia de sangre, Embestida que se recarga al matar, berserker).

## Ultimates

Una habilidad por clase con recarga fija de 1 minuto (F). La tabla con lo que hace cada una está en el README. Contra un solo objetivo durante 12 s, cada una añade entre 25 y 57 veces el daño del arma sobre el ataque básico (Centinela 25, Druida 32, Monje 37, Arcanista 38, Necromancer 45, Pistolero 57), medido con equipo inicial y sin críticos. Las que menos dañan protegen o curan.

## Centinela

Segunda clase, cuerpo a cuerpo. Gira en torno a la **Furia de sangre**: +0.5% de daño por cada 1% de vida que le falta (el talento Al borde lo sube hasta 0.65%). El porcentaje actual se ve en el orbe de vida. Tres habilidades gastan un porcentaje de la vida actual, así que nunca matan, y la vida se recupera golpeando. Contra los antiguos esa curación rinde la mitad.

- Tajo (clic izq.): combo de 3 golpes. El tercero, Golpe Sediento, hace un 70% más de daño, llega más lejos y cura un 1.5% extra.
- Torbellino (clic der., 3.5 s): cuesta un 6%. Tres giros seguidos mientras se mueve.
- Embestida (Espacio, 4 s): gratis, para poder escapar. Cura un 1.5% por criatura arrollada, hasta 4.
- Cosecha Roja (Q, 9 s): cuesta un 12%. Daña y aturde 1.6 s alrededor y cura un 2% por criatura, hasta 6 (un jefe cuenta como 3).
- Juramento (E, 18 s): cuesta un 15%. Durante 6 s, +30% de daño, 30% menos de daño recibido y el doble de curación por golpes.

En la Horda sin fin las habilidades no cuestan vida, la Furia rinde un 40% y no hay curación extra, para mantener el equilibrio con las demás clases.

Daño por segundo contra un objetivo, en veces el daño del arma, con equipo neutro: antes 4.2; ahora 5.3 con la vida llena y 6.6 a la mitad (Monje 7.0). Contra diez: antes 19.5; ahora 25.6 y 31.8 (Monje 24.3). Los números están en `CE`, en `src/centinela.js`.

## Pistolero

Tercera clase, a distancia (`gunner` en el código). Lleva tres armas y cambia entre ellas con E. El arma decide el Disparo y el combo del clic derecho (la tabla está en el README). Cada combo tiene su propio enfriamiento, que corre aunque lleve otra arma: rotar las tres es la forma de hacer más daño. Q lanza 3 granadas donde apunta y Espacio rueda. Cambiar de arma corta el combo en curso.

Daño por segundo contra un objetivo, en veces el daño del arma, con equipo neutro y granadas: solo pistolas 4.7 (igual que la clase anterior), solo escopeta 6.2 a quemarropa y 3.5 a media distancia, solo francotirador 6.1 y rotando las tres 7.0 (Monje 7.0). Contra diez: antes 13; ahora 11 con pistolas y 17 con escopeta o rotando.

Talentos: Pistolas (velocidad de ataque y daño general, combo más largo y rápido, ◆ abanico cada cuarto Disparo y ◆ cada Disparo acorta los enfriamientos), Francotirador (daño, tiro cargado más rápido, ◆ que atraviesa, daño a lo lejano y a élites y ◆ se recarga si mata) y Metralla (daño y alcance de la escopeta, daño y área de las granadas, ◆ vulnerabilidad y ◆ tercer uso del combo de escopeta). Usan los mismos identificadores que los anteriores, así que los puntos repartidos se conservan.

En la Horda pelea solo con las pistolas, y su habilidad de clase es Tiro perforante, con el mismo daño que tenía el láser.

## Monje Sagrado

Cuarta clase, cuerpo a cuerpo con defensa propia. Puño Radiante (clic izq., combo de 3 golpes; el tercero suelta una onda de luz), Palma del Juicio (clic der., cono que empuja y marca: las criaturas marcadas reciben +15% de daño durante 5 s), Paso del Viento (Espacio, dash que atraviesa y golpea), Campana Sagrada (Q, salta al punto y deja suelo consagrado 3 s que daña y ralentiza) y Mantra (E, 6 s con +50% de armadura y 30% menos de daño recibido).

Recurso: **Fervor**, hasta 5 cargas. Cada Puño que acierta da 1 (y cada criatura que atraviesa Paso del Viento); tras 4 s sin golpear se pierde una por segundo. Palma y Campana gastan todas las cargas: +30% de daño por carga, más el atributo de rol. Las cargas se ven como cuentas sobre la cabeza del Monje.

Talentos: Puños (velocidad de ataque, daño del combo, patada giratoria como cuarto golpe, Fervor extra, bono con Fervor lleno y Combo infinito: el combo no se reinicia y cada quinto golpe cae un rayo), Juicio (daño y alcance de la Palma, marcas que saltan al morir, marcas más fuertes, aturdir también a élites y Detonación: la Palma hace estallar las marcas) y Serenidad (Mantra más largo, esquiva, escudo de la Campana, bloqueo, reducción de daño e Iluminación: un golpe mortal te deja con 1 de vida e invulnerable 2 s, una vez por grieta).

## Necromancer

Quinta clase, cuerpo a cuerpo con esqueletos. Siega (clic izq., arco de guadaña), Garra del Osario (clic der., un pozo del que sale una mano que daña el área), Paso de Sombras (Espacio, teletransporte), Alzar Esqueletos (Q, 2 esqueletos durante 10 s, máximo 6) y Estallido de Huesos (E, explota a los esqueletos y cura un 5% de la vida máxima por cada uno). La decisión central es cuánto dejar pelear a los esqueletos antes de explotarlos.

Talentos:

- Guadaña: daño de Siega, velocidad de ataque, ◆ Marca de la muerte (remata a criaturas con menos del 15% de vida, 8% si son élites, sin efecto en jefes), recarga de Paso de Sombras, curación por Siega y ◆ Emboscada (tras el paso, la siguiente Siega gira en círculo con +150% de daño).
- Osario: daño y área de la Garra, ◆ Presa (inmoviliza 1.2 s; a los jefes los ralentiza), recarga, Podredumbre (daño recibido) y ◆ Cementerio (dos manos más al 60%).
- Legión: daño de los esqueletos, recarga de Alzar Esqueletos, ◆ Guardia de hueso (3% menos de daño por esqueleto, hasta 18%), daño del Estallido, más curación por esqueleto y ◆ Sin descanso (por cada dos que explotan, uno vuelve a levantarse).

## Druida

Sexta clase, cambiaformas. En forma humana pelea a media distancia con Espina Viva (clic izq.) y Raíces Voraces (clic der., atrapan 2 s y drenan 0.5% de la vida por segundo y criatura, hasta 5; la mitad contra antiguos). Cambio de Forma (E, 5 s de recarga, sin duración) lo vuelve animal o humano, y en forma animal cambian el ataque básico y el clic derecho. Pozo del Bosque (Q) y Paso Silvestre (Espacio) sirven en todas. El clic derecho comparte recarga entre formas.

- Oso: 20% menos de daño recibido; el pisotón del combo aturde alrededor.
- Lobo ártico: 15% más de movimiento y 5% menos de daño recibido; el aliento congela.
- Bisonte: 5% más de movimiento y 10% menos de daño recibido; la embestida avanza y aturde.

Los aturdimientos duran la mitad en élites y a los jefes solo los ralentizan.

Talentos: dos ramas comunes y la de la forma elegida. Solo se puede tener una forma: cambiarla es gratis mientras su rama no tenga puntos; si los tiene, hay que reiniciar los talentos. Sin elegir, es el oso.

- Bosque: daño de Espina Viva, daño de las raíces, ◆ Espinas (las raíces estallan al terminar), área, curación y ◆ Bosque errante (al volverse animal brotan raíces).
- Espíritus: daño, recarga del Pozo, ◆ Manada espiritual (5 espíritus en vez de 3), menos daño recibido, curación dentro del pozo y ◆ Renacer (el espíritu que mata vuelve a brotar una vez).
- Oso: daño, resistencia, ◆ Terremoto (segunda onda más amplia al 60%), aturdir más, curación y ◆ Corteza ancestral (escudo del 25% de la vida durante 6 s al transformarse).
- Lobo ártico: daño, velocidad de ataque, ◆ Escarcha contagiosa, daño de frío, daño a criaturas ralentizadas o heladas y ◆ Ventisca (Explosión Gélida también congela 1.2 s).
- Bisonte: daño, distancia de la embestida, ◆ Falla (dos piedras más al 60%), daño de la piedra, recarga por golpe y ◆ Imparable (25% menos de daño recibido y 15% más de daño durante 2.5 s).

## Sets de objetos Únicos

Los Únicos cambian el poder mítico por la pertenencia a un set, con efectos a 2, 4 y 6 piezas. Cada set existe en las 7 ranuras: caben 6, 4+2 o 2+2+2, y siempre queda una ranura para un Mítico o Primigenio. Los números y textos están en `src/sets.js`; el README tiene la tabla.

Balance: una simulación (objetos de nivel 30, sin talentos, contra el Heraldo y contra una manada de 14) comparó 6 Únicos de un set y 1 Mítico con 7 Míticos de poder al azar. Entre clases, Colmillo queda en 0.7–1.1 del daño contra el jefe; Viento, en 0.7–1.2; Coro, en 0.6–1.1 contra el jefe y 1.2–1.4 contra la manada; Vigilia hace menos daño (0.5–0.7 y 0.8–0.9) a cambio de aguante. Los números de la primera propuesta quedaban muy por debajo de los poderes míticos y se subieron.

## Atributos de rol

Dos atributos de objeto valen mucho para una clase y poco para la otra, para que el encantamiento tenga decisiones de rol. En la ficha del objeto llevan la etiqueta de la clase a la que favorecen.

- Daño de proyectiles (5–12%): saetas del Arcanista, balas del Pistolero, esquirlas y ondas de acero.
- Robo de vida cuerpo a cuerpo (0.5–1.5%): Tajo, Torbellino y Embestida del Centinela, y los golpes del Monje.
- Daño por carga de Fervor (3–8%): solo para el Monje Sagrado; se suma al 30% por carga que gastan Palma y Campana.
- Daño de los esqueletos y de su estallido (8–18%): solo para el Necromancer.
- Daño en forma animal (5–12%): solo para el Druida.

## Curación

No hay regeneración pasiva en combate: la vida se recupera con la poción, los orbes de vida que sueltan las criaturas (5% las normales, 25% las élites) y el robo de vida. Tampoco se recupera fuera de combate: la regla que curaba un 4% por segundo tras 3 s sin recibir daño se quitó. El atributo de objeto "vida por segundo" (y después "orbe de vida") se cambió por "probabilidad de esquivar" (2–5%, máximo 30%); los objetos guardados se convierten solos.

## Herrero: transferir mejoras

La pestaña Transferir pasa las mejoras (+N) de un objeto a otro del mismo tipo, cobrando oro. El origen queda en +0. Se pierde 1 nivel por cada 2 niveles de objeto que el destino esté por encima del origen, y 1 más por cada 5 mejoras transferidas. Solo se puede si el destino termina más alto de lo que estaba.

## Ideas para seguir

- **Más clases** y variantes de cada habilidad (glifos) para dar identidad a las builds.
- **Fragmentos de Umbra** que se mejoran al sellar una grieta, como recompensa alternativa a desbloquear profundidades.
- **Forja del Velo**: desechar objetos da materiales para comprar objetos al azar o extraer poderes míticos.
- **Tablas de clasificación** por nivel y tiempo (requiere un backend pequeño).
- **Audio** y animaciones de ataque y muerte para cada criatura.
- **Densidad y tilesets**: varios tipos de mapa con distinta densidad,.
- **Temporadas**: reiniciar el progreso con un bono temático.

## Estructura del código

```
index.html      HUD, campamento y menús (HTML/CSS)
style.css
src/config.js   constantes, escalado, monstruos, afijos, altares, habilidades
src/map.js      generación de cuevas
src/loot.js     objetos, afijos, poderes, cálculo de estadísticas
src/rift.js     simulación y render de la grieta (jugador, IA, Heraldo, peligros)
src/atlasmapa.js  Atlas: reglas, biomas, nodos sin fin y generador de mazmorras
src/atlas.js    Atlas: combate en los nodos, jefes de bioma y render
src/atlasvista.js  Atlas: mapa de nodos del campamento
src/malakar.js   antiguo Malakar: patrones, puzzle, sierras y juguetes
src/juguetes.js  nivel de plataformas de Malakar (independiente del combate)
src/mascotas.js  mascotas: especies, huevos, rarezas y fusión
src/mascotavista.js  la mascota que sigue al jugador
src/baul.js     baúl del campamento: ranuras, pestañas y precios
src/centinela.js  Centinela: Furia de sangre y sus habilidades
src/ultimates.js  ultimates de cada clase: efectos y dibujo
src/sets.js     sets de los objetos Únicos y sus efectos en combate
src/sprites.js  pixel art: sprites, iconos y texturas
src/save.js     perfil y experiencia en localStorage
src/main.js     entrada, bucle principal, HUD y ciudad
```

Sin dependencias ni build: JavaScript con módulos ES y canvas 2D.
