/**
 * Waffen und Schilde des Helden als eigene Bilder (über der Figur, folgen der Hand): so sieht man jede
 * Waffe sofort, ohne die Figur neu zu backen. Gebaut wie die Figuren aus Voxeln (src/render/voxel.ts),
 * nur feiner gerastert. Bild zeigt nach rechts, Griff am Ursprung (gx, gy).
 * Maßstab: PPU Pixel je Meter (wie die Figur bei Maßstab 1).
 */
import { PPU } from '../core/math';
import type { Drawable, ShieldLook, V3, WeaponLook } from '../art/rig';
import { mixHex, shadeHex } from '../art/rig';
import { prep, renderVox, voxelize } from './voxel';

export interface HeldArt { c: HTMLCanvasElement; gx: number; gy: number; }
const cache = new Map<string, HeldArt>();

/** Feinere Voxel als bei Figuren: Klingen sind schmal */
const WV = 1 / 40;

/**
 * Ebene der Waffe: x entlang der Waffe (im Bild nach rechts), u im Bild nach oben,
 * t zur Kamera hin. So liegt die Breitseite einer Klinge flach vor dem Betrachter.
 */
const U: V3 = [0, -0.5, 0.866], T: V3 = [0, 0.866, 0.5];
const W = (x: number, u: number, t = 0): V3 => [x, U[1] * u + T[1] * t, U[2] * u + T[2] * t];
const box = (x: number, u: number, hx: number, hu: number, ht: number, c: string, glow = false, t = 0): Drawable =>
  ({ k: 'box', o: W(x, u, t), ax: [hx, 0, 0], ay: [0, U[1] * hu, U[2] * hu], az: [0, T[1] * ht, T[2] * ht], c, glow });
const cap = (x0: number, u0: number, x1: number, u1: number, ra: number, rb: number, c: string, glow = false, t = 0): Drawable =>
  ({ k: 'cap', a: W(x0, u0, t), b: W(x1, u1, t), ra, rb, c, glow });
const ball = (x: number, u: number, r: number, c: string, glow = false, t = 0): Drawable => ({ k: 'ball', p: W(x, u, t), r, c, glow });
const plate = (pts: [number, number][], c: string, glow = false, t = 0): Drawable => ({ k: 'poly', two: true, c, glow, pts: pts.map(([x, u]) => W(x, u, t)) });

function render(parts: Drawable[]): HeldArt {
  const g = voxelize(parts, WV);
  const r = renderVox(g, prep(g), 0, PPU);
  const c = document.createElement('canvas'); c.width = r.img.width; c.height = r.img.height;
  c.getContext('2d')!.putImageData(r.img, 0, 0);
  return { c, gx: r.ox, gy: r.oy };
}

const GOLD = '#c8a050';

function weaponModel(w: WeaponLook): Drawable[] {
  const p: Drawable[] = [];
  const L = w.len ?? 1;
  const metal = w.c ?? '#b8bcc8', grip = w.c2 ?? '#4a3020', glow = w.glow;
  const brass = mixHex(metal, GOLD, 0.55), dark = shadeHex(metal, 0.62), edge = shadeHex(metal, 1.3);
  switch (w.kind) {
    case 'sword': case 'greatsword': case 'runeblade': case 'dagger': {
      const big = w.kind === 'greatsword', small = w.kind === 'dagger';
      const bl = (big ? 1.1 : small ? 0.3 : 0.74) * L;
      const bw = big ? 0.05 : small ? 0.03 : 0.036;
      const gl = big ? 0.24 : 0.12;
      p.push(cap(-gl, 0, 0, 0, 0.02, 0.02, grip));
      const wr = big ? 5 : 3;
      for (let i = 1; i < wr; i++) p.push(box(-gl * (i / wr), 0, 0.006, 0.023, 0.023, shadeHex(grip, 0.7)));
      p.push(ball(-gl - 0.02, 0, 0.032, brass));
      // Parierstange mit Enden
      const gw = big ? 0.16 : small ? 0.06 : 0.11;
      p.push(box(0.015, 0, 0.018, gw, 0.022, brass));
      p.push(ball(0.015, gw, 0.026, brass)); p.push(ball(0.015, -gw, 0.026, brass));
      // Klinge: Mitte, Schneide, Spitze, Hohlkehle oder Runen
      const x0 = 0.035, x1 = x0 + bl * 0.84;
      p.push(box((x0 + x1) / 2, 0, (x1 - x0) / 2, bw, 0.012, metal));
      p.push(box((x0 + x1) / 2, bw * 0.85, (x1 - x0) / 2, bw * 0.2, 0.008, edge, false, 0.004));
      p.push(plate([[x1, bw * 1.05], [x0 + bl, 0], [x1, -bw * 1.05]], metal));
      const rune = w.kind === 'runeblade' || !!glow;
      p.push(box(x0 + (x1 - x0) * 0.42, 0, (x1 - x0) * 0.36, bw * 0.22, 0.013, rune ? (glow ?? '#7fd0ff') : dark, rune));
      break;
    }
    case 'axe': case 'hammer': case 'mace': {
      const hl = 0.78 * L;
      p.push(cap(-0.12, 0, hl, 0, 0.024, 0.024, grip));
      p.push(box(-0.08, 0, 0.04, 0.03, 0.03, shadeHex(grip, 0.7)));
      if (w.kind === 'axe') {
        const x = hl * 0.72;
        p.push(box(x, 0, 0.05, 0.04, 0.035, dark));
        p.push(plate([[x - 0.05, 0.03], [x - 0.12, 0.2], [x - 0.07, 0.27], [x + 0.13, 0.27], [x + 0.17, 0.2], [x + 0.05, 0.03]], metal));
        p.push(box(x + 0.02, 0.25, 0.14, 0.018, 0.012, edge, false, 0.005));
        p.push(plate([[x - 0.03, -0.03], [x - 0.06, -0.1], [x + 0.04, -0.1], [x + 0.03, -0.03]], dark));
      } else if (w.kind === 'hammer') {
        const x = hl * 0.86;
        p.push(box(x, 0, 0.07, 0.15, 0.07, metal));
        p.push(box(x, 0.15, 0.08, 0.02, 0.08, edge)); p.push(box(x, -0.15, 0.08, 0.02, 0.08, edge));
        p.push(box(x, 0, 0.075, 0.03, 0.075, brass));
        if (glow) p.push(box(x, 0.07, 0.02, 0.04, 0.02, glow, true, 0.07));
      } else {
        const x = hl * 0.9;
        p.push(ball(x, 0, 0.08, metal));
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push(cap(x, 0, x + Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.03, 0.006, edge)); }
        p.push(box(x - 0.1, 0, 0.02, 0.035, 0.035, brass));
        if (glow) p.push(ball(x, 0, 0.03, glow, true, 0.07));
      }
      break;
    }
    case 'spear': case 'staff': case 'scythe': case 'wand': case 'lantern': {
      const short = w.kind === 'wand' || w.kind === 'lantern';
      const ln = (w.kind === 'wand' ? 0.42 : w.kind === 'lantern' ? 0.3 : 1.45) * L;
      p.push(cap(short ? -0.05 : -0.55 * L, 0, ln, 0, 0.02, 0.018, grip));
      if (!short) for (const f of [-0.4, 0.2]) p.push(box(f * L, 0, 0.03, 0.024, 0.024, brass));
      if (w.kind === 'spear') {
        p.push(box(ln, 0, 0.04, 0.028, 0.028, brass));
        p.push(plate([[ln + 0.03, 0.055], [ln + 0.16, 0.035], [ln + 0.3, 0], [ln + 0.16, -0.035], [ln + 0.03, -0.055]], metal));
        p.push(box(ln + 0.14, 0, 0.1, 0.008, 0.01, edge));
      }
      if (w.kind === 'staff') {
        const gc = glow ?? '#8fd4ff';
        for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; p.push(cap(ln - 0.04, 0, ln + 0.08 + Math.cos(a) * 0.03, Math.sin(a) * 0.09, 0.018, 0.01, metal)); }
        p.push(ball(ln + 0.08, 0, 0.055, gc, !!glow));
        p.push(box(ln - 0.05, 0, 0.03, 0.03, 0.03, brass));
      }
      if (w.kind === 'wand') { p.push(ball(ln + 0.02, 0, 0.035, glow ?? metal, !!glow)); p.push(box(ln - 0.03, 0, 0.02, 0.025, 0.025, brass)); }
      if (w.kind === 'lantern') {
        const x = ln, u = -0.14;
        p.push(cap(x, 0, x, u + 0.08, 0.008, 0.008, dark));
        p.push(box(x, u + 0.08, 0.06, 0.012, 0.06, dark));
        p.push(box(x, u - 0.08, 0.06, 0.012, 0.06, dark));
        for (const sx of [-1, 1]) for (const st of [-1, 1]) p.push(box(x + sx * 0.05, u, 0.008, 0.08, 0.008, dark, false, st * 0.05));
        p.push(ball(x, u, 0.05, glow ?? '#ffb347', true));
      }
      if (w.kind === 'scythe') {
        p.push(box(ln, 0, 0.035, 0.035, 0.03, dark));
        p.push(plate([[ln, 0.03], [ln - 0.1, 0.2], [ln - 0.3, 0.36], [ln - 0.5, 0.42], [ln - 0.34, 0.3], [ln - 0.14, 0.12], [ln - 0.04, -0.02]], metal, !!glow));
        p.push(cap(ln - 0.1, 0.2, ln - 0.48, 0.41, 0.01, 0.006, glow ?? edge, !!glow, 0.005));
      }
      break;
    }
    case 'bow': {
      // Bogen quer zur Schussrichtung: Wurfarme im Bild nach oben und unten
      const arm: [number, number][] = [[0.02, 0], [0.07, 0.15], [0.08, 0.32], [0.05, 0.48], [-0.02, 0.58]];
      for (const sg of [1, -1]) for (let i = 0; i < arm.length - 1; i++) {
        const [xa, ua] = arm[i], [xb, ub] = arm[i + 1];
        p.push(cap(xa, ua * sg, xb, ub * sg, 0.026 - i * 0.004, 0.022 - i * 0.004, grip));
      }
      p.push(box(0.02, 0, 0.025, 0.06, 0.028, shadeHex(grip, 0.65)));
      p.push(ball(-0.02, 0.58, 0.016, brass)); p.push(ball(-0.02, -0.58, 0.016, brass));
      p.push(cap(-0.02, 0.58, -0.02, -0.58, 0.005, 0.005, '#d8d2c4'));
      if (glow) p.push(box(0.05, 0.25, 0.01, 0.06, 0.01, glow, true, 0.02));
      break;
    }
    case 'crossbow': {
      p.push(box(0.12, 0, 0.27, 0.035, 0.03, grip));
      p.push(box(-0.12, -0.02, 0.05, 0.05, 0.03, shadeHex(grip, 0.75)));
      p.push(box(0.36, 0, 0.025, 0.05, 0.035, brass));
      p.push(cap(0.36, 0, 0.3, 0.3, 0.02, 0.012, metal)); p.push(cap(0.36, 0, 0.3, -0.3, 0.02, 0.012, metal));
      p.push(cap(0.3, 0.3, 0.12, 0, 0.004, 0.004, '#d8d2c4')); p.push(cap(0.3, -0.3, 0.12, 0, 0.004, 0.004, '#d8d2c4'));
      p.push(cap(0.12, 0, 0.42, 0, 0.008, 0.008, dark, false, 0.035));
      break;
    }
    case 'claw': {
      p.push(box(0.02, 0, 0.04, 0.05, 0.03, dark));
      for (let i = -1; i <= 1; i++) p.push(cap(0.04, i * 0.035, 0.24, i * 0.055 + 0.02, 0.014, 0.003, glow ?? metal, !!glow));
      break;
    }
    case 'none': break;
  }
  return p;
}

export function weaponArt(w: WeaponLook): HeldArt {
  const key = `${w.kind}|${w.len ?? 1}|${w.c}|${w.c2}|${w.glow}`;
  let art = cache.get(key);
  if (!art) { art = render(weaponModel(w)); cache.set(key, art); }
  return art;
}

/** Schild von vorne gesehen (wird je Blickwinkel schmaler gezogen), Mitte am Ursprung */
function shieldModel(s: ShieldLook): Drawable[] {
  const p: Drawable[] = [];
  const c = s.c, c2 = s.c2 ?? '#a8a8b0', rim = shadeHex(c2, 0.9), gl = s.glow;
  const ring = (pts: [number, number][], r: number): void => {
    for (let i = 0; i < pts.length; i++) { const [xa, ua] = pts[i], [xb, ub] = pts[(i + 1) % pts.length]; p.push(cap(xa, ua, xb, ub, r, r, rim, false, 0.01)); }
  };
  if (s.kind === 'buckler') {
    const pts: [number, number][] = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17]); }
    p.push(plate(pts, c)); ring(pts, 0.018);
    p.push(ball(0, 0, 0.06, c2, false, 0.02));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push(ball(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.012, c2, false, 0.01)); }
  } else if (s.kind === 'tower') {
    const pts: [number, number][] = [[-0.24, 0.42], [0.24, 0.42], [0.25, -0.12], [0.16, -0.32], [0, -0.42], [-0.16, -0.32], [-0.25, -0.12]];
    p.push(plate(pts, c)); ring(pts, 0.022);
    p.push(box(0, 0, 0.025, 0.38, 0.012, c2, false, 0.015));
    p.push(box(0, 0.12, 0.2, 0.025, 0.012, c2, false, 0.015));
    for (const [x, u] of [[-0.18, 0.34], [0.18, 0.34], [-0.18, -0.12], [0.18, -0.12]]) p.push(ball(x, u, 0.014, c2, false, 0.015));
    if (gl) p.push(box(0, 0.12, 0.035, 0.035, 0.01, gl, true, 0.03));
  } else {
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 2; pts.push([Math.cos(a) * 0.24, Math.sin(a) * 0.28]); }
    p.push(plate(pts, c)); ring(pts, 0.02);
    const g = gl ?? '#a8d0ff';
    const rn: [number, number][] = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; rn.push([Math.cos(a) * 0.11, Math.sin(a) * 0.11]); }
    for (let i = 0; i < rn.length; i++) { const [xa, ua] = rn[i], [xb, ub] = rn[(i + 1) % rn.length]; p.push(cap(xa, ua, xb, ub, 0.008, 0.008, g, true, 0.012)); }
    p.push(cap(0, 0.11, 0, -0.11, 0.008, 0.008, g, true, 0.012));
    p.push(cap(-0.095, -0.055, 0.095, 0.055, 0.008, 0.008, g, true, 0.012));
  }
  return p;
}

export function shieldArt(s: ShieldLook): HeldArt {
  const key = `shield|${s.kind}|${s.c}|${s.c2}|${s.glow}`;
  let art = cache.get(key);
  if (!art) { art = render(shieldModel(s)); cache.set(key, art); }
  return art;
}
