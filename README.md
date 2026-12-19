# Fallas Mayores

Prototipo de ARPG en el navegador inspirado en las *Greater Rifts* de Diablo 3: elige un nivel, llena la barra de progreso antes de que acabe el reloj, derrota al Guardián, consigue botín y sube de nivel.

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
| Clic izquierdo (mantener) | Proyectil arcano |
| Clic derecho | Meteoro |
| Espacio | Teletransporte |
| Q | Nova gélida (congela) |
| E | Furia (+50% daño) |
| R | Poción |
| Esc | Pausa / abandonar |

### Celular

En pantallas táctiles el juego cambia solo a un modo simplificado: joystick virtual en la mitad izquierda, ataque y apuntado automáticos contra el enemigo visible más cercano, y cuatro botones grandes (meteoro, teletransporte en la dirección del joystick, nova gélida y poción). La cámara se aleja un poco y la ciudad se apila en una columna. Para probar este modo en escritorio, abre `?touch=1`.

En la ciudad: clic en un objeto para ver detalles y compararlo, doble clic para equiparlo.

## Diseño

Ver [docs/DISENO.md](docs/DISENO.md) para cómo se traducen las mecánicas de las Greater Rifts, el balance observado y las ideas para seguir.
