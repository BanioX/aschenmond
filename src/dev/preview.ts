/**
 * Entwickler-Vorschau: backt Figuren und zeigt alle Richtungen.
 *   preview.html?k=hero,witch&a=idle,walk&z=3                 Looks aus src/dev/looks.ts
 *   preview.html?foe=ash_ghoul,bell_mother&a=idle,walk,atk    Gegner aus FOES (atk = alle Angriffs-Animationen)
 *   preview.html?foe=all&a=idle&dirs=1&f=0&z=2                alle Gegner, nur Richtung 1, nur Bild 0
 *   preview.html?npc=edda                                     Personen aus NPCS (Story-Daten)
 * dirs = Richtungen (0..7, Standard alle), f = nur dieses Bild je Animation, bg = Hintergrund (hex ohne #).
 */
import { Baker, DIR_SRC, type Look } from '../render/bake';
import { PREVIEW_LOOKS } from './looks';
import { FOES } from '../data/foes';
import { NPCS } from '../data/story/index';

const q = new URLSearchParams(location.search);
const zoom = Number(q.get('z') ?? 3);
const animsQ = (q.get('a') ?? 'idle').split(',');
const dirs = (q.get('dirs') ?? '0,1,2,3,4,5,6,7').split(',').map(Number);
const onlyF = q.get('f') !== null ? Number(q.get('f')) : -1;
const bg = q.get('bg');
if (bg) document.body.style.background = '#' + bg;

interface Item { key: string; label: string; look: Look; anims: string[]; }
const items: Item[] = [];
if (q.get('foe')) {
  const ids = q.get('foe') === 'all' ? Object.keys(FOES) : q.get('foe')!.split(',');
  for (const id of ids) {
    const d = FOES[id];
    if (!d) continue;
    const atkAnims = [...new Set(d.attacks.map((k) => k.anim!))];
    const anims = [...new Set(animsQ.flatMap((a) => (a === 'atk' ? atkAnims : a === 'all' ? d.anims ?? [] : [a])))];
    items.push({ key: 'foe_' + id, label: `${id} – ${d.name?.[0] ?? ''} (${d.rank}, ${d.hp} LP)`, look: d.look, anims });
  }
}
if (q.get('npc')) {
  const ids = q.get('npc') === 'all' ? Object.keys(NPCS) : q.get('npc')!.split(',');
  for (const id of ids) { const n = NPCS[id]; if (n) items.push({ key: 'npc_' + id, label: `${id} – ${n.name[0]}`, look: n.look, anims: animsQ }); }
}
if (q.get('k') || !items.length) {
  for (const key of (q.get('k') ?? Object.keys(PREVIEW_LOOKS).join(',')).split(',')) {
    const look = PREVIEW_LOOKS[key];
    if (look) items.push({ key, label: key, look, anims: animsQ });
  }
}

const sheets = new Map<string, HTMLCanvasElement>();
const frames = new Map<string, [string, number, number, number, number]>();
const b = new Baker((k, c) => sheets.set(k, c), (s, n, x, y, w, h) => frames.set(n, [s, x, y, w, h]));
const out = document.getElementById('out')!;
for (const it of items) {
  const set = b.bake({ key: it.key, look: it.look, anims: it.anims });
  b.flush();
  // Zellgröße aus den größten Bildern dieser Figur
  let cw = 90, ch = 100;
  for (const an of it.anims) { const a = set.anims[an]; if (!a) continue; for (const m of a.dirs[1]) { cw = Math.max(cw, m.w + 16); ch = Math.max(ch, m.h + 16); } }
  for (const an of it.anims) {
    const a = set.anims[an]; if (!a) continue;
    const fr = onlyF >= 0 ? [Math.min(onlyF, a.n - 1)] : [...Array(a.n).keys()];
    const row = document.createElement('div');
    row.textContent = it.label + ' / ' + an;
    const cv = document.createElement('canvas');
    cv.width = cw * dirs.length * zoom; cv.height = ch * fr.length * zoom;
    const g = cv.getContext('2d')!; g.imageSmoothingEnabled = false;
    g.scale(zoom, zoom);
    dirs.forEach((k, col) => fr.forEach((f, rowI) => {
      const [src, flip] = DIR_SRC[k];
      const m = a.dirs[src][f];
      const [s, x, y, w, h] = frames.get(m.frame)!;
      const cx = col * cw + cw / 2, cy = rowI * ch + ch * 0.88;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(cx, cy, 18, 9, 0, 0, 7); g.fill();
      g.save();
      if (flip) { g.translate(cx, cy); g.scale(-1, 1); g.drawImage(sheets.get(s)!, x, y, w, h, -m.ox, -m.oy, w, h); }
      else g.drawImage(sheets.get(s)!, x, y, w, h, cx - m.ox, cy - m.oy, w, h);
      g.restore();
    }));
    row.appendChild(document.createElement('br')); row.appendChild(cv); out.appendChild(row);
  }
}
(window as unknown as { done: boolean }).done = true;
