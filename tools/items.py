# Iconos de objetos y de los Susurros a partir de las hojas de referencia (tools/ref/*.jpg).
# Por cada casilla de la hoja: quita el fondo (relleno desde el borde por color parecido al del fondo),
# cierra huecos, reduce a 32x32 promediando, cuantiza la paleta, quita motas sueltas y pone un
# contorno oscuro de 1 px como el resto del arte del juego.
# Salida: assets/items.png + assets/items.json ({ nombre: [x, y] }, todas las casillas de 32x32).
# Uso: python3 tools/items.py [--preview]   (necesita Pillow y numpy)
import json, sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / 'tools' / 'ref'
OUT = ROOT / 'assets'
SIZE = 32          # casilla final
INNER = 30         # tamaño del objeto dentro de la casilla (deja sitio al contorno)
OUTLINE = (16, 10, 20, 255)
RARITIES = ['comun', 'magico', 'raro', 'mitico', 'primigenio']
S = 2688 / 2000    # las coordenadas de abajo están medidas sobre la hoja a 2000 px de ancho


def flood_bg(bgmask):
    h, w = bgmask.shape
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bgmask[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bgmask[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and bgmask[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen


def components(m):
    h, w = m.shape
    lab = np.zeros((h, w), int)
    sizes = [0]
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n = len(sizes); lab[y, x] = n; q = [(y, x)]; c = 0
                while q:
                    cy, cx = q.pop(); c += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n; q.append((ny, nx))
                sizes.append(c)
    return lab, sizes


def extract(img, box, dist=40, dark=35, close=9, athr=100, colors=16, minpart=4):
    box = tuple(int(v * S) for v in box)
    a = np.asarray(img.crop(box)).astype(int)
    lum = a.max(axis=2)
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bgc = np.median(border, axis=0)
    d = np.sqrt(((a - bgc) ** 2).sum(2))
    fg = ~flood_bg((d < dist) | (lum < dark))
    mk = Image.fromarray((fg * 255).astype(np.uint8))
    if close:
        mk = mk.filter(ImageFilter.MaxFilter(close)).filter(ImageFilter.MinFilter(close))
    mk = mk.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    fg = np.asarray(mk) > 127
    ys, xs = np.nonzero(fg)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    s = max(y1 - y0, x1 - x0) + 1
    cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
    h, w = fg.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = a; rgba[..., 3] = fg * 255
    sq = Image.fromarray(rgba).crop((cx - s // 2, cy - s // 2, cx - s // 2 + s, cy - s // 2 + s))
    # Reducción con alfa premultiplicado, para que el fondo no ensucie los bordes.
    arr = np.asarray(sq).astype(float)
    al = arr[..., 3:4] / 255
    pm = Image.fromarray(np.concatenate([arr[..., :3] * al, arr[..., 3:4]], 2).astype(np.uint8))
    sm = np.asarray(pm.resize((INNER, INNER), Image.BOX)).astype(float)
    A = sm[..., 3]
    rgb = np.where(A[..., None] > 0, sm[..., :3] / np.maximum(A[..., None], 1) * 255, 0)
    m = A > athr
    lab, sizes = components(m)
    big = max(sizes) if len(sizes) > 1 else 0
    for i, c in enumerate(sizes):
        if i and c < max(minpart, big * 0.03): m[lab == i] = False
    q = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).quantize(colors, method=Image.MEDIANCUT).convert('RGB')
    o = np.zeros((SIZE, SIZE, 4), np.uint8)
    pad = (SIZE - INNER) // 2
    mm = np.zeros((SIZE, SIZE), bool)
    mm[pad:pad + INNER, pad:pad + INNER] = m
    o[pad:pad + INNER, pad:pad + INNER, :3] = np.asarray(q)
    o[..., 3] = mm * 255
    ol = np.zeros_like(mm)
    ol[1:] |= mm[:-1]; ol[:-1] |= mm[1:]; ol[:, 1:] |= mm[:, :-1]; ol[:, :-1] |= mm[:, 1:]
    ol &= ~mm
    o[ol] = OUTLINE
    return Image.fromarray(o)


def main():
    armas = Image.open(REF / 'armas.jpg').convert('RGB')
    equipo = Image.open(REF / 'equipo.jpg').convert('RGB')
    susurro = Image.open(REF / 'susurro.jpg').convert('RGB')
    tiles = {}
    # Armas de clase: cuatro bloques de cinco cartas (común → primigenio).
    for art, (x0, row) in {'arma': (105, 314), 'espada': (1053, 314), 'rifle': (105, 772), 'nudillera': (1053, 772)}.items():
        for i, r in enumerate(RARITIES):
            x = x0 + 173 * i
            tiles[f'{art}_{r}'] = extract(armas, (x + 12, row + 10, x + 140, row + 226))
    # Equipo y accesorios: seis bloques de cinco piezas sobre el suelo.
    for art, (x0, y) in {'casco': (90, 325), 'pecho': (715, 325), 'guantes': (1340, 325),
                         'botas': (90, 780), 'anillo': (715, 780), 'amuleto': (1340, 780)}.items():
        for i, r in enumerate(RARITIES):
            x = x0 + 115 * i - (1 if i == 4 else 0)
            tiles[f'{art}_{r}'] = extract(equipo, (x, y, x + 112, y + 148))
    # Susurros: el orbe grande de cada columna.
    for i, r in enumerate(RARITIES):
        x = 60 + 383 * i
        tiles[f'orbe_{r}'] = extract(susurro, (x + 30, 205, x + 330, 545), dist=34, close=11)

    # Guadañas del Necromancer: ya vienen pintadas a 32x32 con Codixel (tools/guadanas.mjs).
    guadanas = Image.open(REF / 'guadanas.png').convert('RGBA')
    for i, r in enumerate(RARITIES):
        tiles[f'guadana_{r}'] = guadanas.crop((i * SIZE, 0, (i + 1) * SIZE, SIZE))

    # Cayados del Druida: igual, con tools/cayados.mjs.
    cayados = Image.open(REF / 'cayados.png').convert('RGBA')
    for i, r in enumerate(RARITIES):
        tiles[f'cayado_{r}'] = cayados.crop((i * SIZE, 0, (i + 1) * SIZE, SIZE))

    names = list(tiles)
    cols = 10
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * SIZE, rows * SIZE), (0, 0, 0, 0))
    meta = {}
    for k, n in enumerate(names):
        x, y = (k % cols) * SIZE, (k // cols) * SIZE
        sheet.alpha_composite(tiles[n], (x, y))
        meta[n] = [x, y]
    OUT.mkdir(exist_ok=True)
    sheet.save(OUT / 'items.png')
    (OUT / 'items.json').write_text(json.dumps({'size': SIZE, 'tiles': meta}, separators=(',', ':')))
    print(f'{len(names)} iconos en assets/items.png')
    if '--preview' in sys.argv:
        bg = Image.new('RGBA', sheet.size, (28, 22, 36, 255))
        bg.alpha_composite(sheet)
        bg.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save('/tmp/items-preview.png')
        print('vista previa en /tmp/items-preview.png')


if __name__ == '__main__':
    main()
