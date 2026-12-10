/**
 * Karten-Generator: baut aus einer Gebietsbeschreibung (MapDef, src/data/maps.ts) eine GameMap.
 * Bauarten: Hof, Stadt, Wald, Moor, Gebirge, Höhle/Gruft (Räume + Gänge), Ruinen, Krater, Arena.
 * Gleiche Saat = gleiche Karte. Feste Punkte (Ausgänge, NPCs, Altäre, Landmarken) werden immer
 * miteinander verbunden (Wege werden freigeschlagen).
 */
import { GameMap, Ter, type PropInst } from './map';
import { Rng, hashStr } from './rng';
import { shapeTerrain, type Fixed } from './terrain';
import type { Txt } from '../i18n';
import type { Cond, Effect } from './story';

export type Layout = 'yard' | 'town' | 'forest' | 'marsh' | 'mountain' | 'cave' | 'crypt' | 'ruins' | 'crater' | 'arena' | 'interior';
export interface MapDef {
  id: string;
  /** Anzeigename [Deutsch, Englisch] und kurze Beschreibung (Karte, Kodex) */
  name: Txt; desc?: Txt;
  ch: number;
  kind: 'town' | 'wild' | 'dungeon' | 'arena' | 'yard';
  layout: Layout;
  w: number; h: number;
  theme: string;
  music: string;
  ambient?: string;
  /** Licht: Tag/Nacht folgt der Uhr (outdoor), drinnen immer dunkel mit Fackeln */
  light: 'outdoor' | 'indoor' | 'eternal-night';
  weather?: 'rain' | 'ash' | 'snow' | 'fog' | 'embers' | 'none';
  spawns: Record<string, [number, number]>;
  exits: { x: number; y: number; to: string; spawn: string; label: string }[];
  /** Personen: id, Position */
  npcs?: { id: string; x: number; y: number }[];
  /** Gegnergruppen: Art, Mitte, Anzahl, Streuung; once = nur einmal (Quest/Boss) */
  foes?: { id: string; x: number; y: number; n?: number; r?: number; once?: string; elite?: boolean }[];
  /** feste Requisiten */
  props?: { type: string; x: number; y: number; v?: number; s?: number; use?: string; id?: string }[];
  /** Mondaltäre (Speichern) */
  altars?: [number, number][];
  chests?: { x: number; y: number; id: string; loot: string }[];
  /** freie Flächen (Plätze, Lichtungen): x, y, Radius */
  clear?: [number, number, number][];
  /** Wegpunkte, die per Weg verbunden werden */
  paths?: [number, number][][];
  boss?: string;
  /** Einmal beim Betreten (Kapitel-Titel, Szenen): once = Merker, if = Bedingungen */
  enter?: { once: string; if?: Cond[]; fx: Effect[] }[];
  /** Dichte der Füllung 0..1 */
  density?: number;
  /** Rand: was die Karte umschließt */
  edge?: 'trees' | 'cliff' | 'wall' | 'water' | 'rocks';
}

export function generate(def: MapDef): GameMap {
  const m = new GameMap(def.id, def.w, def.h);
  const rng = new Rng(hashStr(def.id) ^ 0x5eed);
  const W = def.w, H = def.h;
  const T = (x: number, y: number, t: Ter) => { if (m.inside(x, y)) m.terrain[y * W + x] = t; };
  const S = (x: number, y: number, s: number) => { if (m.inside(x, y)) m.solid[y * W + x] = s; };
  const solidAt = (x: number, y: number) => !m.inside(x, y) || m.solid[y * W + x] !== 0;
  const prop = (p: Partial<PropInst> & { type: string; x: number; y: number }): PropInst => {
    const q: PropInst = { s: 1, v: rng.int(0, 3), rot: 0, solid: 0, occl: false, ...p };
    m.props.push(q); return q;
  };
  /** Kreis/Rechteck auf festen Boden prüfen (für Requisiten) */
  const reserved = new Uint8Array(W * H);
  const reserve = (x: number, y: number, r: number) => { for (let j = -Math.ceil(r); j <= Math.ceil(r); j++) for (let i = -Math.ceil(r); i <= Math.ceil(r); i++) if (i * i + j * j <= r * r + 0.5 && m.inside((x | 0) + i, (y | 0) + j)) reserved[((y | 0) + j) * W + (x | 0) + i] = 1; };
  const isRes = (x: number, y: number) => m.inside(x | 0, y | 0) ? reserved[(y | 0) * W + (x | 0)] === 1 : true;

  // Grundboden je Thema
  const base: Ter = def.theme.includes('snow') ? Ter.Snow : def.layout === 'cave' || def.layout === 'crypt' || def.layout === 'interior' ? Ter.Floor : def.layout === 'crater' ? Ter.Ash : def.layout === 'marsh' ? Ter.Mud : def.layout === 'town' ? Ter.Grass : Ter.Grass;
  m.terrain.fill(base);
  // Rauschen für Bodenwechsel
  const noise = makeNoise(rng);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = noise(x * 0.09, y * 0.09), n2 = noise(x * 0.21 + 40, y * 0.21);
    if (base === Ter.Grass && n > 0.35) T(x, y, Ter.Moss);
    if (base === Ter.Grass && n < -0.45) T(x, y, Ter.Ash);
    if (base === Ter.Mud && n2 > 0.2) T(x, y, Ter.Moss);
    if (base === Ter.Snow && n < -0.3) T(x, y, Ter.Stone);
    if (base === Ter.Ash && n > 0.4) T(x, y, Ter.Stone);
    if (base === Ter.Floor && n2 > 0.45) T(x, y, Ter.Moss);
  }

  // Feste Punkte reservieren
  const pts: [number, number][] = [];
  for (const k in def.spawns) pts.push(def.spawns[k]);
  for (const e of def.exits) pts.push([e.x, e.y]);
  for (const n of def.npcs ?? []) pts.push([n.x, n.y]);
  for (const a of def.altars ?? []) pts.push(a);
  for (const c of def.chests ?? []) pts.push([c.x, c.y]);
  for (const f of def.foes ?? []) pts.push([f.x, f.y]);
  for (const p of pts) reserve(p[0], p[1], 2.2);
  for (const c of def.clear ?? []) reserve(c[0], c[1], c[2]);

  // Bauart
  switch (def.layout) {
    case 'yard': layoutYard(); break;
    case 'town': layoutTown(); break;
    case 'forest': case 'mountain': case 'ruins': case 'crater': case 'marsh': layoutWild(); break;
    case 'cave': case 'crypt': case 'interior': layoutDungeon(); break;
    case 'arena': layoutArena(); break;
  }
  // Rand
  for (let x = 0; x < W; x++) { S(x, 0, 1); S(x, H - 1, 1); }
  for (let y = 0; y < H; y++) { S(0, y, 1); S(W - 1, y, 1); }

  // Wege zwischen festen Punkten (und Wegpunkt-Listen) freischlagen
  const carve = (ax: number, ay: number, bx: number, by: number, wide: number, ter: Ter | null) => {
    let x = ax, y = ay;
    let guard = 0;
    while ((Math.abs(x - bx) > 0.5 || Math.abs(y - by) > 0.5) && guard++ < 2000) {
      const dx = bx - x, dy = by - y, d = Math.hypot(dx, dy);
      x += (dx / d) * 0.5 + (rng.next() - 0.5) * 0.35; y += (dy / d) * 0.5 + (rng.next() - 0.5) * 0.35;
      for (let j = -wide; j <= wide; j++) for (let i = -wide; i <= wide; i++) {
        const tx = Math.round(x) + i, ty = Math.round(y) + j;
        if (tx <= 0 || ty <= 0 || tx >= W - 1 || ty >= H - 1) continue;
        if (m.solid[ty * W + tx] === 1 || m.solid[ty * W + tx] === 2 && def.layout !== 'marsh') m.solid[ty * W + tx] = 0;
        if (m.solid[ty * W + tx] === 2 && def.layout === 'marsh') { m.solid[ty * W + tx] = 0; T(tx, ty, Ter.Wood); }
        if (ter !== null && Math.abs(i) + Math.abs(j) <= wide && m.terrain[ty * W + tx] !== Ter.Wood) T(tx, ty, ter);
        reserved[ty * W + tx] = 1;
      }
    }
  };
  const hub = def.spawns.start ?? def.spawns[Object.keys(def.spawns)[0]] ?? [W / 2, H / 2];
  const pathTer = def.layout === 'cave' || def.layout === 'crypt' || def.layout === 'interior' ? null : def.layout === 'town' ? Ter.Stone : Ter.Path;
  for (const p of pts) carve(hub[0], hub[1], p[0], p[1], def.layout === 'town' ? 1 : 1, pathTer);
  for (const line of def.paths ?? []) for (let i = 0; i + 1 < line.length; i++) carve(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1], 1, pathTer);
  for (const c of def.clear ?? []) for (let j = -c[2]; j <= c[2]; j++) for (let i = -c[2]; i <= c[2]; i++) if (i * i + j * j <= c[2] * c[2]) { const tx = c[0] + i, ty = c[1] + j; if (tx > 0 && ty > 0 && tx < W - 1 && ty < H - 1 && m.solid[ty * W + tx] === 1) m.solid[ty * W + tx] = 0; }
  // Requisiten auf jetzt freien Wegen entfernen
  m.props = m.props.filter((p) => p.solid === 0 || !(reserved[(p.y | 0) * W + (p.x | 0)] && m.solid[(p.y | 0) * W + (p.x | 0)] === 0 && p.type !== 'wall' && p.type !== 'house'));

  // Wände/Felsen als Requisiten entlang der Kanten (für Höhlen, Grüfte, Klippen)
  if (def.layout === 'cave' || def.layout === 'crypt' || def.layout === 'interior' || def.layout === 'mountain' || def.layout === 'arena') {
    const wallType = def.layout === 'crypt' || def.layout === 'interior' ? 'wall' : 'cliff';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (m.solid[y * W + x] !== 1) continue;
      let edge = false;
      for (let j = -1; j <= 1 && !edge; j++) for (let i = -1; i <= 1; i++) if (m.inside(x + i, y + j) && m.solid[(y + j) * W + x + i] === 0) { edge = true; break; }
      if (edge) prop({ type: wallType, x: x + 0.5, y: y + 0.5, v: (x * 7 + y * 13) % 4, solid: 0, occl: true });
    }
  }
  // Fackeln an Wänden in Höhlen/Grüften
  if (def.layout === 'cave' || def.layout === 'crypt' || def.layout === 'interior') {
    for (let i = 0; i < W * H / 60; i++) {
      const x = rng.int(2, W - 3), y = rng.int(2, H - 3);
      if (m.solid[y * W + x] !== 0) continue;
      if (solidAt(x, y - 1) || solidAt(x - 1, y)) prop({ type: def.layout === 'cave' ? 'brazier' : 'torch', x: x + 0.5, y: y + 0.5, solid: 0.3, light: { c: '#ffa040', r: 6, flick: 1 } });
    }
  }

  // Feste Requisiten, Altäre, Truhen, Ausgänge
  for (const p of def.props ?? []) {
    const info = PROP_INFO[p.type] ?? { solid: 0.4, occl: false };
    prop({ type: p.type, x: p.x, y: p.y, v: p.v ?? 0, s: p.s ?? 1, solid: info.solid, occl: info.occl, use: p.use, id: p.id, light: info.light ? { ...info.light } : undefined });
  }
  for (const a of def.altars ?? []) prop({ type: 'altar', x: a[0], y: a[1], solid: 0.6, use: 'altar', light: { c: '#a8c8ff', r: 5, flick: 0.2 } });
  for (const c of def.chests ?? []) prop({ type: 'chest', x: c.x, y: c.y, solid: 0.4, use: 'chest:' + c.id + ':' + c.loot, id: c.id });
  for (const e of def.exits) {
    m.exits.push({ x: e.x, y: e.y, r: 1.4, to: e.to, spawn: e.spawn, label: e.label });
    prop({ type: def.layout === 'cave' || def.layout === 'crypt' || def.layout === 'interior' ? 'stairs' : 'waystone', x: e.x, y: e.y, solid: 0, light: { c: '#9fc0ff', r: 3.5, flick: 0.1 } });
  }
  m.spawns = { ...def.spawns };
  // Kollisionsradien der Requisiten ins Raster übernehmen
  for (const p of m.props) {
    if (!p.solid || p.type === 'wall' || p.type === 'cliff') continue;
    const r = p.solid;
    for (let y = Math.floor(p.y - r); y <= Math.floor(p.y + r); y++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) {
      if (!m.inside(x, y)) continue;
      const cx = Math.max(x, Math.min(p.x, x + 1)), cy = Math.max(y, Math.min(p.y, y + 1));
      if ((cx - p.x) ** 2 + (cy - p.y) ** 2 < r * r * 0.7) m.solid[y * W + x] = 1;
    }
  }
  // Spawn-/Ausgangsfelder sicher frei halten
  for (const p of pts) { const x = p[0] | 0, y = p[1] | 0; if (m.inside(x, y) && m.solid[y * W + x] === 1) m.solid[y * W + x] = 0; }
  // Gelände: Höhenstufen, Treppen, Berge, Felsen, Geröll (src/core/terrain.ts)
  const fixed: Fixed[] = pts.map((p) => ({ x: p[0], y: p[1], r: 2, hard: true }));
  for (const c of def.clear ?? []) fixed.push({ x: c[0], y: c[1], r: c[2], hard: false });
  for (const p of def.props ?? []) fixed.push({ x: p.x, y: p.y, r: p.use ? 1.5 : 1.2, hard: !!p.use });
  shapeTerrain(def, m, reserved, fixed, hub);
  return m;

  // -------------------------------------------------------------------------------------------
  function layoutYard(): void {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.max(Math.abs(x - W / 2) / (W / 2), Math.abs(y - H / 2) / (H / 2)); if (d < 0.75) T(x, y, Ter.Path); }
    for (let x = 2; x < W - 2; x++) { if (Math.abs(x - W / 2) > 1.5) { prop({ type: 'fence', x: x + 0.5, y: 2, rot: 0, solid: 0.45 }); prop({ type: 'fence', x: x + 0.5, y: H - 2, rot: 0, solid: 0.45 }); } }
    for (let y = 3; y < H - 2; y++) { prop({ type: 'fence', x: 2, y: y + 0.5, rot: 1, solid: 0.45 }); prop({ type: 'fence', x: W - 2, y: y + 0.5, rot: 1, solid: 0.45 }); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; const x = W / 2 + Math.cos(a) * (W / 2 + 1), y = H / 2 + Math.sin(a) * (H / 2 + 1); if (m.inside(x | 0, y | 0)) prop({ type: rng.chance(0.7) ? 'tree' : 'deadtree', x, y, s: rng.range(0.9, 1.3), solid: 0.5, occl: true }); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 2 || y < 2 || x > W - 3 || y > H - 3) S(x, y, 1);
  }
  function layoutTown(): void {
    // Stadtmauer, Straßenraster, Häuser in Blöcken
    const blocks: [number, number, number, number][] = [];
    for (let by = 4; by < H - 8; by += 9) for (let bx = 4; bx < W - 8; bx += 10) blocks.push([bx, by, 7, 6]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((x - 4) % 10 >= 7 || (y - 4) % 9 >= 6) T(x, y, Ter.Stone); }
    for (const [bx, by, bw, bh] of blocks) {
      let free = true;
      for (let y = by; y < by + bh && free; y++) for (let x = bx; x < bx + bw; x++) if (isRes(x, y)) { free = false; break; }
      if (!free) { if (rng.chance(0.5)) prop({ type: rng.pick(['well', 'stall', 'statue', 'cart']), x: bx + bw / 2, y: by + bh / 2, solid: 0.8, occl: true, light: rng.chance(0.4) ? { c: '#ffb060', r: 5, flick: 0.8 } : undefined }); continue; }
      const hw = rng.int(4, bw - 1), hh = rng.int(3, bh - 1);
      const hx = bx + rng.int(0, bw - hw), hy = by + rng.int(0, bh - hh);
      for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) S(x, y, 1);
      prop({ type: 'house', x: hx + hw / 2, y: hy + hh / 2, s: 1, v: rng.int(0, 3), rot: hw * 10 + hh, solid: 0, occl: true });
      if (rng.chance(0.7)) prop({ type: 'lamp', x: hx + hw + 0.6, y: hy + hh + 0.6, solid: 0.25, light: { c: '#ffb060', r: 6, flick: 0.6 } });
      if (rng.chance(0.5)) prop({ type: rng.pick(['barrel', 'crate', 'crate']), x: hx - 0.6, y: hy + rng.range(0.5, hh - 0.5), solid: 0.35 });
    }
    for (let x = 0; x < W; x++) for (const y of [1, H - 2]) { S(x, y, 1); if (x % 2 === 0) prop({ type: 'citywall', x: x + 0.5, y: y + 0.5, solid: 0, occl: true }); }
    for (let y = 0; y < H; y++) for (const x of [1, W - 2]) { S(x, y, 1); if (y % 2 === 0) prop({ type: 'citywall', x: x + 0.5, y: y + 0.5, rot: 1, solid: 0, occl: true }); }
  }
  function layoutWild(): void {
    const dens = def.density ?? 0.5;
    const L = def.layout;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (isRes(x, y)) continue;
      const n = noise(x * 0.12 + 7, y * 0.12 + 3);
      const edgeD = Math.min(x, y, W - 1 - x, H - 1 - y);
      const r = rng.next();
      if (L === 'marsh' && n > 0.15) { S(x, y, 2); T(x, y, Ter.Water); continue; }
      if (L === 'crater' && n > 0.5) { S(x, y, 2); T(x, y, Ter.Void); continue; }
      const thick = n > 0.25 - dens * 0.3 || edgeD < 3;
      if (!thick) { if (r < 0.015 * (1 + dens)) prop(decor(x + rng.next(), y + rng.next())); continue; }
      if (r < (edgeD < 3 ? 0.55 : 0.22 * (0.5 + dens))) {
        const pr = obstacle(x + 0.5 + rng.range(-0.3, 0.3), y + 0.5 + rng.range(-0.3, 0.3));
        prop(pr);
      }
    }
  }
  function obstacle(x: number, y: number): PropInst {
    const th = def.theme, L = def.layout;
    const pick = L === 'mountain' || th.includes('snow') ? rng.pick(['pine', 'pine', 'rock', 'boulder', 'deadtree'])
      : L === 'ruins' ? rng.pick(['pillar', 'ruinwall', 'rock', 'deadtree', 'tree', 'statue'])
      : L === 'crater' ? rng.pick(['crystal', 'rock', 'boulder', 'crystal', 'spire'])
      : L === 'marsh' ? rng.pick(['willow', 'deadtree', 'reeds', 'rock'])
      : th.includes('ash') ? rng.pick(['deadtree', 'deadtree', 'tree', 'rock'])
      : rng.pick(['tree', 'tree', 'tree', 'pine', 'rock', 'bush']);
    const info = PROP_INFO[pick] ?? { solid: 0.5, occl: false };
    return { type: pick, x, y, s: rng.range(0.85, 1.3), v: rng.int(0, 3), rot: 0, solid: info.solid, occl: info.occl, light: info.light ? { ...info.light } : undefined };
  }
  function decor(x: number, y: number): PropInst {
    const L = def.layout;
    const pick = L === 'crater' ? rng.pick(['bones', 'shard', 'shard']) : L === 'marsh' ? rng.pick(['reeds', 'mushroom', 'bones']) : L === 'mountain' ? rng.pick(['stones', 'bush']) : rng.pick(['bush', 'flowers', 'mushroom', 'stones', 'bones']);
    return { type: pick, x, y, s: rng.range(0.8, 1.2), v: rng.int(0, 3), rot: 0, solid: 0, occl: false, light: pick === 'mushroom' && rng.chance(0.5) ? { c: '#80ffd0', r: 2.2, flick: 0.1 } : undefined };
  }
  function layoutDungeon(): void {
    m.solid.fill(1);
    const rooms: [number, number, number, number][] = [];
    // feste Punkte bekommen Räume
    for (const p of pts) rooms.push([Math.max(2, (p[0] | 0) - 3), Math.max(2, (p[1] | 0) - 3), 7, 7]);
    for (let i = 0; i < (W * H) / 140; i++) {
      const w = rng.int(5, 11), h = rng.int(5, 9), x = rng.int(2, W - w - 2), y = rng.int(2, H - h - 2);
      rooms.push([x, y, w, h]);
    }
    for (const [x, y, w, h] of rooms) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (m.inside(x + i, y + j) && x + i > 0 && y + j > 0 && x + i < W - 1 && y + j < H - 1) S(x + i, y + j, 0); }
    // Räume verbinden (Gänge)
    for (let i = 1; i < rooms.length; i++) {
      const a = rooms[i - 1], b = rooms[i];
      const ax = a[0] + (a[2] >> 1), ay = a[1] + (a[3] >> 1), bx = b[0] + (b[2] >> 1), by = b[1] + (b[3] >> 1);
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) for (let k = 0; k < 2; k++) S(x, ay + k, 0);
      for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) for (let k = 0; k < 2; k++) S(bx + k, y, 0);
    }
    // Säulen und Dekor in großen Räumen
    for (const [x, y, w, h] of rooms) {
      if (w >= 8 && h >= 7 && rng.chance(0.6)) for (const [i, j] of [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]]) { if (!isRes(x + i, y + j)) prop({ type: def.layout === 'cave' ? 'stalagmite' : 'pillar', x: x + i + 0.5, y: y + j + 0.5, solid: 0.45, occl: true }); }
      if (rng.chance(0.5)) { const dx = x + rng.int(1, w - 2), dy = y + rng.int(1, h - 2); if (!isRes(dx, dy)) prop({ type: rng.pick(def.layout === 'cave' ? ['mushroom', 'bones', 'stones', 'crystal'] : ['bones', 'coffin', 'urn', 'candles']), x: dx + 0.5, y: dy + 0.5, solid: 0, light: rng.chance(0.4) ? { c: def.layout === 'cave' ? '#80ffd0' : '#ffc080', r: 3, flick: 0.4 } : undefined }); }
    }
  }
  function layoutArena(): void {
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 3;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (d > R) S(x, y, 1); else T(x, y, d > R - 2 ? Ter.Stone : base === Ter.Grass ? Ter.Stone : base);
    }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; prop({ type: 'brazier', x: cx + Math.cos(a) * (R - 1.2), y: cy + Math.sin(a) * (R - 1.2), solid: 0.35, light: { c: '#ff9040', r: 6, flick: 1 } }); }
  }
}

/** Kollision, Verdecken, Licht je Requisiten-Art */
export const PROP_INFO: Record<string, { solid: number; occl: boolean; light?: { c: string; r: number; flick: number } }> = {
  tree: { solid: 0.5, occl: true }, pine: { solid: 0.45, occl: true }, deadtree: { solid: 0.4, occl: true }, willow: { solid: 0.5, occl: true },
  rock: { solid: 0.5, occl: false }, boulder: { solid: 0.8, occl: true }, bush: { solid: 0, occl: false }, reeds: { solid: 0, occl: false },
  pillar: { solid: 0.45, occl: true }, ruinwall: { solid: 0.6, occl: true }, statue: { solid: 0.6, occl: true }, crystal: { solid: 0.4, occl: false, light: { c: '#a0c8ff', r: 3, flick: 0.2 } }, spire: { solid: 0.6, occl: true },
  torch: { solid: 0.25, occl: false, light: { c: '#ffa040', r: 6, flick: 1 } }, brazier: { solid: 0.35, occl: false, light: { c: '#ff9040', r: 6, flick: 1 } }, lamp: { solid: 0.25, occl: false, light: { c: '#ffb060', r: 6, flick: 0.6 } },
  campfire: { solid: 0.4, occl: false, light: { c: '#ff9a40', r: 7, flick: 1 } }, well: { solid: 0.8, occl: true }, stall: { solid: 0.9, occl: true }, cart: { solid: 0.8, occl: true }, tent: { solid: 1.2, occl: true },
  barrel: { solid: 0.35, occl: false }, crate: { solid: 0.4, occl: false }, coffin: { solid: 0.5, occl: false }, urn: { solid: 0.3, occl: false }, candles: { solid: 0, occl: false, light: { c: '#ffc080', r: 3, flick: 0.6 } },
  gravestone: { solid: 0.3, occl: false }, banner: { solid: 0.2, occl: true }, dummy: { solid: 0.4, occl: false }, altar: { solid: 0.6, occl: false, light: { c: '#a8c8ff', r: 5, flick: 0.2 } },
  bell: { solid: 1.2, occl: true }, throne: { solid: 1, occl: true }, portal: { solid: 0, occl: false, light: { c: '#c080ff', r: 7, flick: 0.3 } }, moonshard: { solid: 1.4, occl: true, light: { c: '#d0e0ff', r: 9, flick: 0.2 } },
  bookshelf: { solid: 0.5, occl: true }, table: { solid: 0.6, occl: false }, anvil: { solid: 0.5, occl: false }, forge: { solid: 0.9, occl: true, light: { c: '#ff7020', r: 7, flick: 1 } },
  bridge: { solid: 0, occl: false }, boat: { solid: 1, occl: true }, mushroom: { solid: 0, occl: false }, bones: { solid: 0, occl: false }, stones: { solid: 0, occl: false }, flowers: { solid: 0, occl: false },
  shard: { solid: 0, occl: false }, stalagmite: { solid: 0.45, occl: true }, cage: { solid: 0.6, occl: true }, gallows: { solid: 0.6, occl: true }, signpost: { solid: 0.2, occl: false },
};

/** Glattes Wertrauschen (−1..1) */
function makeNoise(rng: Rng): (x: number, y: number) => number {
  const P = new Float32Array(256 * 256);
  for (let i = 0; i < P.length; i++) P[i] = rng.next() * 2 - 1;
  const at = (x: number, y: number) => P[((y & 255) << 8) | (x & 255)];
  const one = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  return (x, y) => one(x, y) * 0.65 + one(x * 2.1 + 17, y * 2.1 + 5) * 0.35;
}
