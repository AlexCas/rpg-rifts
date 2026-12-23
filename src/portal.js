// Portal de regreso al campamento: sus tiempos y su dibujo, el mismo en las partidas, en el campamento y en el botón.
export const PORTAL = {
  cast: 1.5, // segundos quieto para abrirlo; un golpe o la movilidad lo cortan
  keep: 5 * 60 * 1000, // lo que se conserva la partida mientras se está en el campamento (ms)
  grace: 1.5, // segundos sin recibir daño al volver
};

// Óvalo de píxeles turquesa con los pies en (x, y). k: cuánto se ha abierto, de 0 a 1.
export function drawGate(ctx, x, y, t, k = 1, s = 1) {
  if (k <= 0) return;
  const rx = 24 * s * Math.min(1, k * 1.4), ry = 40 * s * k, cy = y - 42 * s, px = Math.max(2, Math.round(4 * s));
  const dot = (dx, dy, c, z = px) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + dx - z / 2), Math.round(cy + dy - z / 2), z, z); };
  ctx.save();
  ctx.fillStyle = 'rgba(30,200,190,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y, rx * 1.3, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
  // Interior por filas de píxeles, más claro hacia el centro.
  for (const [q, c] of [[1, '#06222e'], [0.74, '#0c4a58'], [0.42, '#1a8a90']]) {
    ctx.fillStyle = c;
    for (let dy = -ry * q; dy <= ry * q; dy += px) {
      const w = Math.round(rx * q * Math.sqrt(Math.max(0, 1 - (dy / (ry * q)) ** 2)) / px) * px;
      if (w > 0) ctx.fillRect(Math.round(x - w), Math.round(cy + dy), w * 2, px);
    }
  }
  for (let i = 0; i < 21; i++) { // tres brazos que caen en espiral
    const u = (i / 21 + t * 0.35) % 1, a = (i % 3) * 2.094 + u * 4 + t * 2;
    dot(Math.cos(a) * rx * (1 - u) * 0.85, Math.sin(a) * ry * (1 - u) * 0.85, u > 0.6 ? '#d8fff4' : '#46d8c8', Math.max(2, px * 0.75));
  }
  for (let i = 0; i < 34; i++) { // borde
    const a = (i / 34) * Math.PI * 2;
    dot(Math.cos(a) * rx, Math.sin(a) * ry, (i + Math.floor(t * 9)) % 5 ? '#2fc4b8' : '#d8fff4', px * 1.25);
  }
  for (let i = 0; i < 6; i++) { // motas que suben
    const ph = (t * 0.6 + i / 6) % 1;
    ctx.globalAlpha = 1 - ph;
    dot(Math.sin(i * 2.1 + t) * rx, ry - ph * ry * 2.5, '#8ffff0', Math.max(2, px * 0.75));
  }
  ctx.restore();
}

// Icono del botón táctil.
export function gateIcon() {
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  drawGate(c.getContext('2d'), 24, 46, 0.4, 1, 0.52);
  return c.toDataURL();
}
