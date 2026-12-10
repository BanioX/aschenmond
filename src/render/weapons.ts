/**
 * Waffen und Schilde des Helden als eigene Bilder (über der Puppe, folgen der Hand): so sieht man jede
 * Waffe sofort, ohne die Figur neu zu backen. Bild zeigt nach rechts, Griff am Ursprung (gx, gy).
 * Maßstab: PPU Pixel je Meter (wie die Puppe bei Maßstab 1).
 */
import { PPU } from '../core/math';
import type { ShieldLook, WeaponLook } from '../art/rig';
import { mixHex, shadeHex } from '../art/rig';

export interface HeldArt { c: HTMLCanvasElement; gx: number; gy: number; }
const cache = new Map<string, HeldArt>();

function make(w: number, h: number, gx: number, gy: number, draw: (g: CanvasRenderingContext2D) => void): HeldArt {
  const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.translate(gx, gy);
  draw(g);
  // Pixel-Look: harte Kante + dunkle Kontur
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height;
  const solid = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (p[i * 4 + 3] >= 100) { solid[i] = 1; p[i * 4 + 3] = 255; } else p[i * 4 + 3] = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (solid[i]) continue;
    if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) { p[i * 4] = 14; p[i * 4 + 1] = 9; p[i * 4 + 2] = 12; p[i * 4 + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  return { c, gx, gy };
}
const lin = (g: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string, c?: string): CanvasGradient => {
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); if (c) gr.addColorStop(0.5, b); gr.addColorStop(1, c ?? b); return gr;
};

export function weaponArt(w: WeaponLook): HeldArt {
  const key = `${w.kind}|${w.len ?? 1}|${w.c}|${w.c2}|${w.glow}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const P = PPU * (w.len ?? 1);
  const metal = w.c ?? '#b8bcc8', grip = w.c2 ?? '#4a3020', glow = w.glow;
  const hiM = shadeHex(metal, 1.35), loM = shadeHex(metal, 0.6);
  let art: HeldArt;
  switch (w.kind) {
    case 'sword': case 'greatsword': case 'runeblade': case 'dagger': {
      const bl = (w.kind === 'greatsword' ? 1.15 : w.kind === 'dagger' ? 0.32 : 0.78) * P;
      const bw = (w.kind === 'greatsword' ? 4 : w.kind === 'dagger' ? 2.6 : 3) ;
      const gl = (w.kind === 'greatsword' ? 0.26 : 0.14) * P;
      art = make(gl + bl + 8, 22, gl + 2, 11, (g) => {
        // Griff, Knauf, Parierstange
        g.fillStyle = grip; g.fillRect(-gl, -1.6, gl, 3.2);
        g.fillStyle = shadeHex(grip, 1.4); g.fillRect(-gl, -1.6, gl, 1);
        g.fillStyle = mixHex(metal, '#c8a050', 0.5); g.beginPath(); g.arc(-gl, 0, 2.6, 0, 7); g.fill();
        g.fillStyle = mixHex(metal, '#c8a050', 0.4); g.fillRect(0, -6, 3, 12);
        g.fillStyle = hiM; g.fillRect(0, -6, 3, 2);
        // Klinge
        g.fillStyle = lin(g, -bw, bw, hiM, metal, loM);
        g.beginPath(); g.moveTo(3, -bw); g.lineTo(3 + bl * 0.86, -bw * 0.9); g.lineTo(3 + bl, 0); g.lineTo(3 + bl * 0.86, bw * 0.9); g.lineTo(3, bw); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(4, -bw * 0.35, bl * 0.8, 0.9);
        if (w.kind === 'runeblade' || glow) {
          g.fillStyle = glow ?? '#7fd0ff';
          for (let i = 0; i < 5; i++) { const x = 8 + i * (bl * 0.15); g.fillRect(x, -1, 2, 2); g.fillRect(x + 1, -2, 1, 4); }
        }
      });
      break;
    }
    case 'axe': case 'hammer': case 'mace': {
      const L = 0.85 * P;
      art = make(L + 18, 34, 8, 17, (g) => {
        g.fillStyle = lin(g, -2, 2, shadeHex(grip, 1.3), grip, shadeHex(grip, 0.7)); g.fillRect(-6, -2, L + 4, 4);
        g.fillStyle = shadeHex(grip, 0.6); for (let x = -6; x < 6; x += 3) g.fillRect(x, -2, 1, 4);
        const hx = L * 0.86;
        if (w.kind === 'axe') {
          g.fillStyle = lin(g, -14, 2, hiM, metal, loM);
          g.beginPath(); g.moveTo(hx - 7, -2); g.quadraticCurveTo(hx - 12, -10, hx - 4, -15); g.quadraticCurveTo(hx + 8, -9, hx + 6, 2); g.closePath(); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.moveTo(hx - 4, -15); g.quadraticCurveTo(hx + 8, -9, hx + 6, 2); g.lineTo(hx + 4, 2); g.quadraticCurveTo(hx + 5, -8, hx - 4, -13); g.fill();
          g.fillStyle = loM; g.fillRect(hx - 2, 1, 6, 4);
        } else if (w.kind === 'hammer') {
          g.fillStyle = lin(g, -9, 9, hiM, metal, loM); g.fillRect(hx - 6, -9, 13, 18);
          g.fillStyle = loM; g.fillRect(hx - 6, -9, 2, 18); g.fillStyle = hiM; g.fillRect(hx + 5, -9, 2, 18);
        } else {
          g.fillStyle = lin(g, -8, 8, hiM, metal, loM); g.beginPath(); g.arc(hx, 0, 7, 0, 7); g.fill();
          g.fillStyle = loM; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; g.beginPath(); g.moveTo(hx + Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(hx + Math.cos(a) * 10, Math.sin(a) * 10); g.lineTo(hx + Math.cos(a + 0.4) * 6, Math.sin(a + 0.4) * 6); g.fill(); }
        }
      });
      break;
    }
    case 'spear': case 'staff': case 'scythe': case 'wand': case 'lantern': {
      const ln = (w.kind === 'wand' ? 0.42 : w.kind === 'lantern' ? 0.36 : 1.45) * P;
      const back = w.kind === 'wand' || w.kind === 'lantern' ? 3 : 0.5 * P;
      art = make(back + ln + 26, 40, back + 2, 20, (g) => {
        g.fillStyle = lin(g, -1.6, 1.6, shadeHex(grip, 1.3), grip, shadeHex(grip, 0.7)); g.fillRect(-back, -1.6, back + ln, 3.2);
        if (w.kind === 'spear') { g.fillStyle = lin(g, -4, 4, hiM, metal, loM); g.beginPath(); g.moveTo(ln - 2, -4); g.lineTo(ln + 15, 0); g.lineTo(ln - 2, 4); g.closePath(); g.fill(); g.fillStyle = '#8a2222'; g.fillRect(ln - 6, -2.5, 3, 5); }
        if (w.kind === 'staff') {
          g.fillStyle = metal; g.fillRect(ln - 5, -3, 6, 6);
          const gl = glow ?? '#ffd27a';
          const gr = g.createRadialGradient(ln + 5, 0, 0, ln + 5, 0, 6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, gl); gr.addColorStop(1, shadeHex(gl, 0.5));
          g.fillStyle = gr; g.beginPath(); g.arc(ln + 5, 0, 5, 0, 7); g.fill();
          g.strokeStyle = metal; g.lineWidth = 1.5; g.beginPath(); g.arc(ln + 5, 0, 6.5, -2.2, 2.2); g.stroke();
        }
        if (w.kind === 'wand') { const gl = glow ?? '#c0a0ff'; g.fillStyle = gl; g.beginPath(); g.arc(ln + 2, 0, 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(ln + 1, -1, 2, 2); }
        if (w.kind === 'lantern') { g.fillStyle = metal; g.fillRect(ln - 1, -1, 2, 8); g.fillStyle = '#2a2420'; g.fillRect(ln - 5, 6, 10, 11); g.fillStyle = glow ?? '#ffb347'; g.fillRect(ln - 3, 8, 6, 7); g.fillStyle = '#fff3c0'; g.fillRect(ln - 1, 10, 2, 3); }
        if (w.kind === 'scythe') {
          g.fillStyle = lin(g, -18, 0, hiM, metal, loM);
          g.beginPath(); g.moveTo(ln, -2); g.quadraticCurveTo(ln - 4, -16, ln - 24, -17); g.quadraticCurveTo(ln - 8, -11, ln - 3, 1); g.closePath(); g.fill();
          if (glow) { g.fillStyle = glow; g.fillRect(ln - 14, -14, 6, 1.5); }
        }
      });
      break;
    }
    case 'bow': case 'crossbow': {
      if (w.kind === 'crossbow') {
        art = make(0.6 * P + 10, 40, 8, 20, (g) => {
          g.fillStyle = lin(g, -2.5, 2.5, shadeHex(grip, 1.3), grip, shadeHex(grip, 0.6)); g.fillRect(-6, -2.5, 0.6 * P, 5);
          const x = 0.45 * P;
          g.strokeStyle = metal; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 5, -15); g.quadraticCurveTo(x + 4, 0, x - 5, 15); g.stroke();
          g.strokeStyle = '#d8d0c0'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 5, -15); g.lineTo(x - 9, 0); g.lineTo(x - 5, 15); g.stroke();
        });
      } else {
        const L = 0.75 * P;
        art = make(16, L + 8, 6, L / 2 + 4, (g) => {
          const wood = grip;
          g.strokeStyle = shadeHex(wood, 0.6); g.lineWidth = 4.2; g.beginPath(); g.moveTo(-2, -L / 2); g.quadraticCurveTo(10, 0, -2, L / 2); g.stroke();
          g.strokeStyle = wood; g.lineWidth = 3; g.beginPath(); g.moveTo(-2, -L / 2); g.quadraticCurveTo(10, 0, -2, L / 2); g.stroke();
          g.strokeStyle = shadeHex(wood, 1.4); g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -L / 2 + 2); g.quadraticCurveTo(9, 0, -1, L / 2 - 2); g.stroke();
          g.fillStyle = metal; g.fillRect(2, -3, 3, 6);
          g.strokeStyle = 'rgba(230,225,210,0.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, -L / 2); g.lineTo(-2, L / 2); g.stroke();
          if (glow) { g.fillStyle = glow; g.fillRect(3, -L / 4, 1.5, 2); g.fillRect(3, L / 4, 1.5, 2); }
        });
      }
      break;
    }
    case 'claw': {
      art = make(24, 20, 4, 10, (g) => { g.fillStyle = metal; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(0, i * 4 - 1); g.lineTo(18, i * 5); g.lineTo(0, i * 4 + 1.5); g.fill(); } });
      break;
    }
    default: art = make(2, 2, 1, 1, () => undefined);
  }
  cache.set(key, art);
  return art;
}

/** Schild von vorne gesehen (wird je Blickwinkel schmaler gezogen) */
export function shieldArt(s: ShieldLook): HeldArt {
  const key = `shield|${s.kind}|${s.c}|${s.c2}|${s.glow}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = s.c, c2 = s.c2 ?? '#a8a8b0';
  let art: HeldArt;
  if (s.kind === 'buckler') {
    art = make(26, 26, 13, 13, (g) => {
      const gr = g.createRadialGradient(-3, -4, 1, 0, 0, 11); gr.addColorStop(0, shadeHex(c, 1.4)); gr.addColorStop(1, shadeHex(c, 0.6));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill();
      g.strokeStyle = c2; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 10, 0, 7); g.stroke();
      g.fillStyle = shadeHex(c2, 1.2); g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-1.5, -2, 1.5, 1.5);
    });
  } else if (s.kind === 'tower') {
    art = make(30, 50, 15, 25, (g) => {
      g.fillStyle = lin(g, -22, 22, shadeHex(c, 1.25), c, shadeHex(c, 0.6));
      g.beginPath(); g.moveTo(-12, -22); g.lineTo(12, -22); g.lineTo(12, 12); g.quadraticCurveTo(0, 24, -12, 12); g.closePath(); g.fill();
      g.strokeStyle = c2; g.lineWidth = 2.2; g.stroke();
      g.fillStyle = c2; g.fillRect(-1.5, -20, 3, 36); g.fillRect(-10, -6, 20, 3);
      if (s.glow) { g.fillStyle = s.glow; g.fillRect(-2, -8, 4, 4); }
    });
  } else {
    art = make(30, 34, 15, 17, (g) => {
      g.fillStyle = lin(g, -15, 15, shadeHex(c, 1.3), c, shadeHex(c, 0.6));
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; const x = Math.cos(a) * 12, y = Math.sin(a) * 14; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fill();
      g.strokeStyle = c2; g.lineWidth = 2; g.stroke();
      const gl = s.glow ?? '#a8d0ff';
      g.strokeStyle = gl; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 6); g.moveTo(-5, -3); g.lineTo(5, 3); g.stroke();
    });
  }
  cache.set(key, art);
  return art;
}
