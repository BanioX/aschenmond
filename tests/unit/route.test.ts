/**
 * Wegweiser: Weg über die Karten-Ausgänge, Weg über Felder (um Wände herum, bis an einen Ausgang im Gestrüpp),
 * Punkte entlang des Wegs und wann der Wegweiser erscheint.
 */
import { describe, expect, it } from 'vitest';
import { along, GuideBrain, GUIDE, mapRoute, pathLen, tilePath, trimPath, walkable, type GuideIn, type Grid } from '../../src/core/route';
import { MAPS, QUESTS } from '../../src/data/story';
import { generate } from '../../src/core/gen';

/** Raster aus Text: # = Wand */
function grid(rows: string[]): Grid {
  const h = rows.length, w = rows[0].length, solid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) solid[y * w + x] = rows[y][x] === '#' ? 1 : 0;
  return { w, h, solid };
}

describe('mapRoute', () => {
  const maps = { a: { exits: [{ to: 'b' }] }, b: { exits: [{ to: 'a' }, { to: 'c' }] }, c: { exits: [{ to: 'b' }, { to: 'd' }] }, d: { exits: [] }, x: { exits: [] } };
  it('findet die kürzeste Folge', () => {
    expect(mapRoute(maps, 'a', 'd')).toEqual(['a', 'b', 'c', 'd']);
    expect(mapRoute(maps, 'c', 'a')).toEqual(['c', 'b', 'a']);
    expect(mapRoute(maps, 'b', 'b')).toEqual(['b']);
  });
  it('null, wenn unerreichbar', () => {
    expect(mapRoute(maps, 'd', 'a')).toBeNull();
    expect(mapRoute(maps, 'a', 'x')).toBeNull();
    expect(mapRoute(maps, 'nirgends', 'a')).toBeNull();
  });
  it('jedes Quest-Ziel ist von jeder Karte seines Kapitels über Ausgänge erreichbar', () => {
    // Karten, in die kein Ausgang führt (nur über Ereignisse, etwa der Thron), bleiben ohne Wegweiser
    const entered = new Set(Object.values(MAPS).flatMap((d) => d.exits.map((e) => e.to)));
    const missing = new Set<string>();
    for (const q of Object.values(QUESTS)) for (const st of q.stages) {
      const m = st.map ?? st.goal?.reach;
      if (!m || !MAPS[m] || !entered.has(m)) continue;
      for (const from of Object.values(MAPS)) if (from.ch === MAPS[m].ch && !mapRoute(MAPS, from.id, m)) missing.add(from.id + ' → ' + m);
    }
    expect([...missing]).toEqual([]);
  });
});

describe('tilePath', () => {
  const g = grid([
    '..........',
    '.########.',
    '.#......#.',
    '.#.####.#.',
    '.#......#.',
    '.######.#.',
    '..........',
  ]);
  it('geht um Wände herum und endet am Ziel', () => {
    const p = tilePath(g, 3.5, 2.5, 0.5, 0.5)!;
    expect(p).not.toBeNull();
    expect(p[0]).toEqual([3.5, 2.5]);
    expect(p[p.length - 1]).toEqual([0.5, 0.5]);
    // jedes Teilstück ist begehbar
    for (let i = 1; i < p.length - 1; i++) expect(walkable(g, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], 0)).toBe(true);
    // der Weg führt durch die Lücke unten rechts (x = 7, y = 5)
    expect(pathLen(p)).toBeGreaterThan(14);
    expect(p.length).toBeLessThan(12);
  });
  it('gerade Strecke ohne Hindernis: zwei Punkte', () => {
    const p = tilePath(g, 0.5, 6.5, 9.5, 6.5)!;
    expect(p).toEqual([[0.5, 6.5], [9.5, 6.5]]);
  });
  it('unerreichbares Ziel: Weg bis zum nächsten erreichbaren Feld', () => {
    const h = grid(['.....#.', '.....#.', '.....#.']);
    const p = tilePath(h, 0.5, 1.5, 6.5, 1.5)!;
    const end = p[p.length - 1];
    expect(end[0]).toBeCloseTo(4.5);
  });
  it('Ausgang am Rand der echten Karte erreichbar (Grauhafen → Übungshof)', () => {
    const def = MAPS.grauhafen, m = generate(def);
    const [sx, sy] = def.spawns.start, ex = def.exits.find((e) => e.to === 'grauhafen_yard')!;
    const p = tilePath(m, sx, sy, ex.x, ex.y)!;
    const end = p[p.length - 1];
    expect(Math.hypot(end[0] - ex.x, end[1] - ex.y)).toBeLessThan(1.5);
  });
});

describe('trimPath und along', () => {
  const p: [number, number][] = [[0, 0], [10, 0], [10, 10]];
  it('schneidet ab dem nächsten Punkt zu', () => {
    const t = trimPath(p, 4, 1);
    expect(t[0]).toEqual([4, 1]);
    expect(t[1]).toEqual([4, 0]);
    expect(t.slice(2)).toEqual([[10, 0], [10, 10]]);
  });
  it('setzt Punkte im festen Abstand mit Richtung', () => {
    const a = along(p, 1, 2, 30);
    expect(a.length).toBe(10);
    expect(a[0]).toMatchObject({ x: 1, y: 0, a: 0 });
    expect(a[a.length - 1].x).toBe(10);
    expect(a[a.length - 1].a).toBeCloseTo(Math.PI / 2);
    expect(along(p, 1, 0.5, GUIDE.chevrons).length).toBe(GUIDE.chevrons);
  });
});

describe('GuideBrain', () => {
  const base: GuideIn = { mode: 'auto', stage: 'q#0', target: 'npc:a', hops: 0, dist: 40, blocked: false, combat: false };
  const run = (b: GuideBrain, sec: number, i: Partial<GuideIn> | ((t: number) => Partial<GuideIn>)) => {
    for (let t = 0; t < sec; t += 0.1) b.update(0.1, { ...base, ...(typeof i === 'function' ? i(t) : i) });
    return b.alpha;
  };
  it('zeigt sich kurz nach einer neuen Stufe und verschwindet wieder, wenn der Spieler losgeht', () => {
    const b = new GuideBrain();
    expect(run(b, 1, {})).toBeGreaterThan(0.9);
    // geht klar auf das Ziel zu
    expect(run(b, 3, (t) => ({ dist: 40 - t * 5 }))).toBeLessThan(0.1);
  });
  it('erscheint nach langem Stillstand und nicht im Kampf', () => {
    const b = new GuideBrain();
    run(b, GUIDE.intro + 2, {});
    expect(b.alpha).toBeLessThan(0.1);
    run(b, GUIDE.stall - GUIDE.intro, {});
    expect(b.alpha).toBeGreaterThan(0.5);
    expect(run(b, 2, { combat: true })).toBeLessThan(0.05);
    expect(run(b, 2, { blocked: true })).toBeLessThan(0.05);
  });
  it('erscheint, wenn der Spieler sich entfernt; eine Karte näher zählt als Fortschritt', () => {
    const b = new GuideBrain();
    run(b, GUIDE.intro + 2, { dist: 30, hops: 2, target: 'exit:b' });
    expect(b.alpha).toBeLessThan(0.1);
    expect(run(b, 4, (t) => ({ dist: 30 + t * 6, hops: 2, target: 'exit:b' }))).toBeGreaterThan(0.5);
    // durch den richtigen Ausgang: weniger Karten, Wegweiser geht aus
    expect(run(b, 2, { dist: 50, hops: 1, target: 'exit:c' })).toBeLessThan(0.1);
  });
  it('Immer und Aus, und nie direkt am Ziel', () => {
    const a = new GuideBrain(), o = new GuideBrain(), n = new GuideBrain();
    run(a, GUIDE.intro + 2, { mode: 'always' });
    expect(a.alpha).toBeGreaterThan(0.9);
    expect(run(o, 3, { mode: 'off' })).toBe(0);
    expect(run(n, 3, { dist: GUIDE.near - 1 })).toBe(0);
  });
});
