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

## Diseño

Ver [docs/DISENO.md](docs/DISENO.md).
