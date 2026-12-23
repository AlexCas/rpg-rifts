// Vista del Atlas en el campamento: lienzo que se arrastra y se acerca, con los nodos completados, los que se
// pueden abrir y los que asoman más allá. Un nodo sin explorar no dice su bioma ni su jefe.
import { BIOMES, biomeAt, isDone, isOpen, isSeen, jitter, neighbors, nodeKey, hash } from './atlasmapa.js';

const CELL = 92, R = 20, FOG = 3; // separación entre nodos, radio y cuántos nodos se ven más allá de lo abierto
const FONT = '"Pixelify Sans", system-ui';
const STEP = 1.25, MIN = 0.45, MAX = 1.7;

export class AtlasView {
  constructor(canvas, atlas, onSelect, state = {}) {
    this.c = canvas; this.at = atlas; this.onSelect = onSelect;
    this.sel = state.sel || null; // [x, y]
    this.zoom = state.zoom || 1;
    const p = this.pos(...(this.sel || [0, 0]));
    this.x = state.x ?? p.x; this.y = state.y ?? p.y; // centro de la vista
    this.scan();
    this.bind();
    // El lienzo toma su tamaño cuando el panel se ve, y lo ajusta si la pantalla gira.
    new ResizeObserver(() => this.resize()).observe(canvas);
  }
  // Lo que hay que recordar al volver a abrir el panel.
  state() { return { sel: this.sel, zoom: this.zoom, x: this.x, y: this.y }; }
  pos(x, y) { const [a, b] = jitter(this.at.seed, x, y); return { x: (x + a * 0.5) * CELL, y: (y + b * 0.5) * CELL }; }

  // Nodos visibles: los completados y los que están a pocos pasos de ellos.
  scan() {
    const at = this.at, seen = new Map([['0,0', { x: 0, y: 0, d: isDone(at, 0, 0) ? 0 : 1 }]]);
    for (const k in at.nodes) if (at.nodes[k] > 0) { const [x, y] = k.split(',').map(Number); seen.set(k, { x, y, d: 0 }); }
    let edge = [...seen.values()];
    for (let d = 1; d <= FOG; d++) {
      const next = [];
      for (const n of edge) for (const [x, y] of neighbors(at.seed, n.x, n.y)) {
        const k = nodeKey(x, y);
        if (!seen.has(k)) { const m = { x, y, d: n.d + 1 }; seen.set(k, m); next.push(m); }
      }
      edge = next;
    }
    for (const [k, n] of seen) seen.set(k, { ...n, p: this.pos(n.x, n.y), done: isDone(at, n.x, n.y), open: isOpen(at, n.x, n.y), seen: isSeen(at, n.x, n.y), biome: BIOMES[biomeAt(at.seed, n.x, n.y)] });
    this.nodes = [...seen.values()];
    this.links = [];
    // Cada enlace se mira una sola vez, desde el nodo de la izquierda o de arriba.
    for (const n of this.nodes) for (const [x, y] of neighbors(at.seed, n.x, n.y)) {
      const m = x >= n.x && y >= n.y && seen.get(nodeKey(x, y));
      if (m) this.links.push([n, m]);
    }
  }
  resize() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.draw();
  }
  zoomBy(k) { this.zoom = Math.max(MIN, Math.min(MAX, this.zoom * k)); this.draw(); }
  // Centra la vista en el nodo elegido o en el último sitio por abrir.
  select(x, y, center = false) {
    this.sel = [x, y];
    if (center) Object.assign(this, this.pos(x, y));
    this.draw();
    this.onSelect(x, y);
  }
  at2(px, py) { return { x: (px - this.w / 2) / this.zoom + this.x, y: (py - this.h / 2) / this.zoom + this.y }; }
  tap(px, py) {
    const q = this.at2(px, py), reach = Math.max(R + 6, 24 / this.zoom);
    let best = null, bd = reach * reach;
    for (const n of this.nodes) { const d = (n.p.x - q.x) ** 2 + (n.p.y - q.y) ** 2; if (d < bd) { bd = d; best = n; } }
    if (best) this.select(best.x, best.y);
  }
  bind() {
    const c = this.c, pts = new Map();
    let moved = 0, gap = 0;
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) moved = 0; if (pts.size === 2) { gap = spread(); moved = 99; } };
    c.onpointermove = (e) => {
      const q = pts.get(e.pointerId);
      if (!q) return;
      const dx = e.clientX - q.x, dy = e.clientY - q.y;
      q.x = e.clientX; q.y = e.clientY;
      if (pts.size === 2) { const g = spread(); if (gap > 0) this.zoomBy(g / gap); gap = g; return; }
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 6) return;
      this.x -= dx / this.zoom; this.y -= dy / this.zoom;
      this.draw();
    };
    c.onpointerup = (e) => {
      const one = pts.size === 1;
      if (pts.delete(e.pointerId) && one && moved < 6) { const r = c.getBoundingClientRect(); this.tap(e.clientX - r.left, e.clientY - r.top); }
    };
    c.onpointercancel = (e) => pts.delete(e.pointerId);
    c.onwheel = (e) => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? STEP : 1 / STEP); };
  }

  draw() {
    if (!this.w) return;
    const x = this.c.getContext('2d'), z = this.zoom * this.dpr;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#0a0710'; x.fillRect(0, 0, this.c.width, this.c.height);
    x.setTransform(z, 0, 0, z, this.c.width / 2 - this.x * z, this.c.height / 2 - this.y * z);
    // Fondo: motas y losas sueltas que se mueven con el mapa.
    const hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom, G = 46;
    for (let j = Math.floor((this.y - hh) / G) - 1; j <= (this.y + hh) / G; j++) for (let i = Math.floor((this.x - hw) / G) - 1; i <= (this.x + hw) / G; i++) {
      const v = hash(7, i, j);
      if (v > 0.55) continue;
      x.fillStyle = v < 0.06 ? '#2c1f4a' : v < 0.3 ? '#150f20' : '#110c1a';
      const s = v < 0.06 ? 4 : 18;
      x.fillRect(Math.round((i + hash(8, i, j)) * G), Math.round((j + hash(9, i, j)) * G), s, s * 0.6);
    }
    x.lineCap = 'round';
    for (const [a, b] of this.links) {
      const both = a.done && b.done, one = a.done || b.done, far = Math.max(a.d, b.d);
      x.strokeStyle = both ? '#c89cff' : one ? '#7a55b0' : '#3a2d54'; x.lineWidth = both ? 5 : 4;
      x.globalAlpha = one ? 1 : far >= FOG ? 0.35 : 0.8;
      x.setLineDash(one ? [] : [7, 9]);
      x.beginPath(); x.moveTo(a.p.x, a.p.y); x.lineTo(b.p.x, b.p.y); x.stroke();
    }
    x.setLineDash([]);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const n of this.nodes) {
      if (Math.abs(n.p.x - this.x) > hw + 40 || Math.abs(n.p.y - this.y) > hh + 40) continue;
      const on = this.sel && this.sel[0] === n.x && this.sel[1] === n.y;
      const known = n.done || n.seen, r = n.done ? R - 2 : n.open ? R : R - 6;
      const col = known ? n.biome.color : n.open ? '#c89cff' : '#4a3c66';
      x.globalAlpha = n.done || n.open ? 1 : n.d >= FOG ? 0.45 : 0.85;
      if (n.open) { x.fillStyle = 'rgba(160,90,255,0.18)'; x.beginPath(); x.arc(n.p.x, n.p.y, r + 9, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#0a0710'; x.beginPath(); x.arc(n.p.x, n.p.y, r + 3, 0, Math.PI * 2); x.fill();
      x.fillStyle = n.done ? '#241c30' : '#1a1524'; x.beginPath(); x.arc(n.p.x, n.p.y, r, 0, Math.PI * 2); x.fill();
      x.strokeStyle = on ? '#ffd23a' : col; x.lineWidth = on ? 5 : 4; x.stroke();
      if (n.done) {
        x.strokeStyle = col; x.lineWidth = 4;
        x.beginPath(); x.moveTo(n.p.x - 7, n.p.y); x.lineTo(n.p.x - 2, n.p.y + 6); x.lineTo(n.p.x + 8, n.p.y - 6); x.stroke();
      } else {
        x.fillStyle = on ? '#ffd23a' : col; x.font = `600 ${n.open ? 24 : 16}px ${FONT}`;
        x.fillText(n.seen ? '!' : '?', n.p.x, n.p.y + 1);
      }
    }
    x.globalAlpha = 1;
  }
}
