import { describe, expect, it } from 'vitest';
import { Pix } from '../../src/art/pix';
import { allArt } from '../../src/art/index';
import { PALETTE } from '../../src/art/palette';
import { ICON_KEYS } from '../../src/data/items';
import { ELEMENTS, STATUSES } from '../../src/data/elements';
import { CATEGORIES } from '../../src/data/categories';

/** Alle Sprites einmal zeichnen (wie scripts/build-art.ts) */
function draw(): { keys: string[]; dup: string[]; pix: Map<string, Pix> } {
  const keys: string[] = [], dup: string[] = [], pix = new Map<string, Pix>();
  allArt((key, w, h, fn) => {
    if (pix.has(key)) dup.push(key);
    keys.push(key);
    const g = new Pix(w, h); fn(g); pix.set(key, g);
  });
  return { keys, dup, pix };
}
const art = draw();

describe('Grafik', () => {
  it('hat keine doppelten Schlüssel', () => {
    expect(art.dup).toEqual([]);
  });
  it('zeichnet alle Gegenstands-Icons', () => {
    expect(ICON_KEYS.filter((k) => !art.pix.has(k))).toEqual([]);
  });
  it('zeichnet Kategorien, Elemente und Zustände', () => {
    const want = [
      ...Object.keys(CATEGORIES).map((c) => 'cat_' + c),
      ...Object.keys(ELEMENTS).map((e) => 'el_' + e),
      ...Object.keys(STATUSES).map((s) => 'st_' + s),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => 'ui_moon_' + i),
      'logo', 'app_icon', 'frame_panel',
    ];
    expect(want.filter((k) => !art.pix.has(k))).toEqual([]);
  });
  it('jedes Sprite hat sichtbare Pixel und nur Farben der Palette', () => {
    for (const [key, g] of art.pix) {
      let on = 0;
      for (const c of g.data) { if (c) on++; expect(c, key).toBeLessThan(PALETTE.length); }
      expect(on, key).toBeGreaterThan((g.w * g.h) / 20);
    }
  });
  it('zeichnet bei jedem Lauf gleich', () => {
    const again = draw();
    for (const [key, g] of art.pix) expect(Buffer.from(again.pix.get(key)!.data).equals(Buffer.from(g.data)), key).toBe(true);
  });
});
