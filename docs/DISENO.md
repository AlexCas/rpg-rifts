# Fallas Mayores: documento de exploración

Prototipo web de un ARPG que simula el bucle de las *Greater Rifts* de Diablo 3: entrar a una falla con nivel elegido, llenar una barra de progreso matando monstruos contra reloj, derrotar al Guardián y desbloquear niveles más altos con equipo cada vez mejor.

## Qué hace que las Greater Rifts funcionen

| Pilar | Cómo lo resuelve D3 | Cómo lo resuelve este prototipo |
|---|---|---|
| Dificultad elegida por el jugador | Nivel de GR 1–150, cada nivel sube vida y daño de los monstruos | Selector de nivel en la ciudad. Vida de monstruos `x1.17^(L-1)`, daño `x1.075^(L-1)` (`src/config.js`) |
| Presión de tiempo | 15 minutos | 5 minutos (`RIFT_TIME`), para iterar rápido |
| Barra de progreso | Cada monstruo aporta un % según su tipo; élites aportan más | `progress` por tipo de monstruo; campeones x3, raros 10 puntos; hay ~165% repartido por el mapa |
| Guardián | Jefe que aparece al 100% | Jefe con cuatro patrones (golpe en área, anillo de proyectiles, embestida, invocación) |
| Recompensa por velocidad | Más mejoras de gema cuanto más tiempo sobra | Sobra >50% del tiempo: +3 niveles; >25%: +2; si no, +1 |
| Muerte con coste | El tiempo de reaparición crece con cada muerte | 5 s por muerte, hasta 30 s, y el reloj sigue corriendo |
| Pilones | Poder, velocidad, escudo, canalización | Los cuatro, con duraciones parecidas |
| Élites con afijos | Campeones (azules) y raros (amarillos) con afijos combinables | Rápido, Fortificado, Fundido, Gélido, Vampírico, Explosivo, Escudado. 1 afijo en GR1, 2 desde GR8, 3 desde GR20 |
| Mapa distinto cada vez | Mapas aleatorios de varios tilesets | Cuevas generadas con autómata celular + campo de flujo para que los monstruos naveguen |
| El muro | La vida de los monstruos crece más rápido que el equipo | El equipo escala `x1.12` por nivel frente a `x1.17` de la vida. Se empuja con afijos multiplicativos (crítico, velocidad, daño a élites) y poderes legendarios |
| Progresión infinita | Paragon | Cada nivel de experiencia da un punto Paragon (Daño, Vitalidad, Precisión, Letalidad) |

## Bucle actual

1. **Ciudad**: estadísticas, puntos Paragon, equipo, inventario con comparación de DPS/vida, selector de nivel.
2. **Falla**: cueva procedural, packs normales y élites, pilones, orbes de vida, botín en el suelo con haz para legendarios.
3. **Guardián** al 100%: los monstruos restantes desaparecen y el jefe aparece cerca.
4. **Resultados**: tiempo, muertes, experiencia, objetos y niveles desbloqueados. Todo se guarda en `localStorage`.

## Personaje y combate

Un solo personaje (estilo hechicero) con seis habilidades fijas: proyectil arcano, meteoro, teletransporte, nova gélida, furia y poción. El daño se calcula como en D3: daño del arma × coeficiente de la habilidad × (1 + %daño) × crítico × multiplicadores (élites, furia, pilón de poder).

Poderes legendarios incluidos, que cambian cómo se juega: torrente (3 proyectiles), eco (atraviesa), meteoro doble, paso sombrío, vacío (+60% a élites), caparazón, escarcha, furia eterna.

## Versión para celular

En táctil se quita todo lo que exige precisión con el ratón: el proyectil dispara solo al enemigo visible más cercano, el meteoro cae sobre ese mismo objetivo y el teletransporte sigue al joystick para esquivar. Furia se elimina para dejar solo cuatro botones. El jugador decide únicamente dónde moverse y cuándo usar habilidades, como en los ARPG móviles (Diablo Immortal y similares).

## Balance observado (bot automático, equipo inicial, sin esquivar)

| Nivel | Resultado |
|---|---|
| GR1 | Completada en ~2:45 con 3 muertes |
| GR5 | 100% en ~4:00, el Guardián lo derrota antes del tiempo |
| GR10+ | No pasa del 20%: hace falta equipo y Paragon |

Un jugador humano que esquiva rinde bastante mejor, pero el muro aparece donde debería.

## Ideas para seguir

- **Más clases** o al menos elegir habilidades con runas, que es lo que da identidad a las builds en D3.
- **Gemas legendarias** que se suben al terminar una falla (el sistema de recompensa original), en lugar de desbloquear niveles directamente.
- **Sets** de 2/4/6 piezas con bonificaciones multiplicativas grandes: es lo que de verdad empuja niveles altos en D3.
- **Kadala / Cubo de Kanai**: gastar fragmentos al desechar para comprar objetos o extraer poderes legendarios.
- **Tablas de clasificación** por nivel y tiempo (requiere un backend pequeño).
- **Sprites y audio**: ahora todo se dibuja con formas en canvas.
- **Densidad y tilesets**: varios tipos de mapa con distinta densidad, que en D3 decide si una falla "es buena".
- **Temporadas**: reiniciar el progreso con un bono temático.

## Estructura del código

```
index.html      HUD, ciudad y menús (HTML/CSS)
style.css
src/config.js   constantes, escalado, monstruos, afijos, pilones, habilidades
src/map.js      generación de cuevas
src/loot.js     objetos, afijos, poderes, cálculo de estadísticas
src/rift.js     simulación y render de la falla (jugador, IA, jefe, peligros)
src/save.js     perfil y experiencia en localStorage
src/main.js     entrada, bucle principal, HUD y ciudad
```

Sin dependencias ni build: JavaScript con módulos ES y canvas 2D.
