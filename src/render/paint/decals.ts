/**
 * Bodenzeichen (weiche, flache Bilder für Treffer, Zauber, Spuren): Asche-Fleck, Brandspur, Reif, Rune,
 * Riss, Laub. Mittelpunkt = Bildmitte, flach in Iso (2:1). Gecacht je Art und Variante.
 */
import { R, rgba } from './lib';

export type DecalKind = 'blood' | 'scorch' | 'frost' | 'rune' | 'crack' | 'leaves';
const cache = new Map<string, HTMLCanvasElement>();

export function paintDecal(kind: DecalKind, v = 0): HTMLCanvasElement {
  const key = kind + v;
  const hit = cache.get(key);
  if (hit) return hit;
  const W = 96, H = 48, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!, r = new R(key.length * 7919 + v * 31 + kind.charCodeAt(0));
  const cx = W / 2, cy = H / 2;
  const splot = (x: number, y: number, rx: number, col: string, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
    g.save(); g.translate(x, y); g.scale(1, 0.5); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 6.3); g.fill(); g.restore();
  };
  switch (kind) {
    case 'blood': // dunkle Asche, kein Blut
      splot(cx, cy, 30, '#1a1614', 0.7);
      for (let i = 0; i < 14; i++) { const a = r.next() * 6.28, d = 10 + r.next() * 24; splot(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5, 3 + r.next() * 6, '#2a2624', 0.6); }
      for (let i = 0; i < 20; i++) { g.fillStyle = rgba('#8a8680', 0.6); g.fillRect(Math.round(cx + (r.next() - 0.5) * 50), Math.round(cy + (r.next() - 0.5) * 22), 1, 1); }
      break;
    case 'scorch':
      splot(cx, cy, 40, '#0a0604', 0.8); splot(cx, cy, 22, '#1a0c06', 0.6);
      for (let i = 0; i < 10; i++) { g.fillStyle = r.next() < 0.5 ? '#ff6a20' : '#ffb040'; g.fillRect(Math.round(cx + (r.next() - 0.5) * 40), Math.round(cy + (r.next() - 0.5) * 18), 1, 1); }
      break;
    case 'frost':
      splot(cx, cy, 40, '#bfe4ff', 0.55);
      g.strokeStyle = rgba('#f0fbff', 0.8); g.lineWidth = 1;
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r.next() * 0.3; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(a + (r.next() - 0.5)) * 8; y += Math.sin(a + (r.next() - 0.5)) * 4; g.lineTo(x, y); } g.stroke(); }
      break;
    case 'rune': {
      g.save(); g.translate(cx, cy); g.scale(1, 0.5);
      g.strokeStyle = rgba('#a8d0ff', 0.9); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 40, 0, 6.3); g.stroke();
      g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 33, 0, 6.3); g.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; g.save(); g.rotate(a); g.beginPath(); g.moveTo(34, -3); g.lineTo(39, 0); g.lineTo(34, 3); g.moveTo(36, -4); g.lineTo(36, 4); g.stroke(); g.restore(); }
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 - Math.PI / 2, b = ((i + 2) / 6) * 6.28 - Math.PI / 2; g.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); g.lineTo(Math.cos(b) * 28, Math.sin(b) * 28); } g.stroke();
      g.restore();
      break;
    }
    case 'crack':
      g.strokeStyle = 'rgba(8,6,6,0.85)'; g.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const a = r.next() * 6.28; let x = cx, y = cy; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += Math.cos(a + (r.next() - 0.5) * 0.8) * 8; y += Math.sin(a + (r.next() - 0.5) * 0.8) * 4; g.lineTo(x, y); } g.stroke(); }
      splot(cx, cy, 14, '#0a0808', 0.5);
      break;
    case 'leaves':
      for (let i = 0; i < 18; i++) { const x = cx + (r.next() - 0.5) * 70, y = cy + (r.next() - 0.5) * 30; g.fillStyle = r.pick(['#6a4a1e', '#8a5a22', '#5a3a1a', '#7a6a2a']); g.beginPath(); g.ellipse(x, y, 3, 1.5, r.next() * 3, 0, 6.3); g.fill(); }
      break;
  }
  cache.set(key, c);
  return c;
}
