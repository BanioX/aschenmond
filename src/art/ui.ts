/**
 * Teile der Oberfläche: Rahmen aus geschwärztem Silber für 9-Slice (Ecken je 8 px, Mitte dehnbar)
 * und Edelsteine je Waffenkategorie (Farben wie in src/data/categories.ts).
 */
import type { Pix, Reg } from './pix';
import { C, darker, lighter } from './palette';

/**
 * Rahmen 24×24, Einsatz 8 px. Kante: Kontur, geschwärztes Silber mit Licht oben links, feine Gravurlinie.
 * Ecken: kantiger Beschlag mit Niete. Füllung: fill.
 */
function frame(g: Pix, fill: number, rim: number, stud: number, notch = true): void {
  const W = g.w, H = g.h;
  g.rect(0, 0, W, H, C.ink);
  g.rect(1, 1, W - 2, H - 2, rim);
  // Licht oben links, Schatten unten rechts
  for (let i = 1; i < W - 1; i++) { g.px(i, 1, lighter(rim)); g.px(i, H - 2, darker(rim)); }
  for (let j = 1; j < H - 1; j++) { g.px(1, j, lighter(rim)); g.px(W - 2, j, darker(rim)); }
  g.rect(3, 3, W - 6, H - 6, C.ink);
  g.rect(4, 4, W - 8, H - 8, fill);
  // Gravur: eingeschlagene Linie mitten in der Kante
  for (let i = 3; i < W - 3; i++) { g.px(i, 2, darker(rim)); g.px(i, H - 3, darker(darker(rim))); }
  for (let j = 3; j < H - 3; j++) { g.px(2, j, darker(rim)); g.px(W - 3, j, darker(darker(rim))); }
  // Eckbeschläge (6×6) mit Niete
  const corner = (x: number, y: number, fx: number, fy: number) => {
    const P = (i: number, j: number, c: number) => g.px(x + i * fx, y + j * fy, c);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if (i + j < 8) P(i, j, i + j === 7 ? C.ink : rim);
    for (let i = 0; i < 6; i++) { P(i, 0, C.ink); P(0, i, C.ink); }
    for (let i = 1; i < 6; i++) if (i < 7) { P(i, 1, lighter(rim)); P(1, i, lighter(rim)); }
    P(2, 2, stud); P(3, 2, darker(stud)); P(2, 3, darker(stud)); P(3, 3, darker(darker(stud)));
    if (notch) { P(5, 1, C.ink); P(1, 5, C.ink); }
  };
  corner(0, 0, 1, 1); corner(W - 1, 0, -1, 1); corner(0, H - 1, 1, -1); corner(W - 1, H - 1, -1, -1);
}

/** Facettierter Edelstein 10×10 (Raute mit Tafel und Glanz) */
function gem(g: Pix, base: number): void {
  const d = darker(base), dd = darker(d), l = lighter(base), ll = lighter(l);
  const pts: [number, number, number][] = [];
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const ax = Math.abs(x + 0.5 - 5), ay = Math.abs(y + 0.5 - 5);
    if (ax + ay > 4.4) continue;
    const top = y < 5, left = x < 5;
    pts.push([x, y, ax + ay < 2.2 ? l : top && left ? l : top ? base : left ? d : dd]);
  }
  for (const [x, y, c] of pts) g.px(x, y, c);
  g.px(4, 3, ll); g.px(3, 4, ll); g.px(4, 4, C.light);
  g.outline(C.ink);
}

export const GEM_COLORS: Record<string, number> = {
  blade: C.red, shield: C.steelL, rune: C.violet, form: C.moss, ranged: C.gold, ammo: C.orange, orb: C.moon, summon: C.parch,
};

export function artUi(reg: Reg): void {
  reg('frame_panel', 24, 24, (g) => frame(g, C.night, C.steelM, C.silver));
  reg('frame_button', 24, 24, (g) => frame(g, C.dusk, C.steel, C.goldL, false));
  reg('frame_slot', 24, 24, (g) => { frame(g, C.night, C.steelD, C.steel, false); g.rect(4, 4, 16, 1, C.ink); g.rect(4, 4, 1, 16, C.ink); });
  reg('frame_gold', 24, 24, (g) => frame(g, C.night, C.bronze, C.goldH));
  for (const [id, c] of Object.entries(GEM_COLORS)) reg('gem_' + id, 10, 10, (g) => gem(g, c));
}
