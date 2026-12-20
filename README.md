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
| Esc | Pausa / abandonar |

### Celular

En pantallas táctiles el juego cambia solo a un modo simplificado: joystick virtual en la mitad izquierda, ataque y apuntado automáticos contra la criatura visible más cercana, y cuatro botones grandes (Lluvia de Ascuas, Paso del Velo en la dirección del joystick, Anillo Gélido y Tónico). Para probar este modo en escritorio, abre `?touch=1`.

En el campamento: toca un objeto para ver detalles y compararlo; doble clic para equiparlo.

## Arte

Todo el pixel art (personaje, criaturas, Heraldo, altares, iconos y texturas de la cueva) está dibujado en el código, en `src/sprites.js`, como filas de caracteres con su paleta. Para cambiar un sprite basta con editar sus filas.


### Arte generado con Codixel

`tools/build-art.mjs` usa [Codixel](https://github.com/mankidev/codixel) (MIT, copia en `tools/vendor/codixel`) para generar `assets/art.png` y `assets/art.json` a partir de los sprites de `src/sprites.js`:

- Contorno selectivo de dos tonos y luz de bordes cálida (luz desde arriba a la izquierda).
- Animaciones con huesos del Arcanista y el Centinela: reposo (4 cuadros), caminar (4) y ataque (4).
- Efectos de habilidades hechos en código, cuadro por cuadro: explosión de fuego, cometas, meteoro con cola, llamas, anillo de escarcha, torbellino de acero, onda de polvo, humo, curación y saetas.

Para regenerarlos: `node tools/build-art.mjs` (con `--preview` guarda hojas de vista previa en `/tmp/cx`). Si `assets/` no carga, el juego usa los sprites dibujados en código.

## Diseño

Ver [docs/DISENO.md](docs/DISENO.md).
