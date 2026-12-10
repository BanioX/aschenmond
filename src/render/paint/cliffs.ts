/**
 * Erhöhtes Gelände malen, Reihe für Reihe (alle Felder mit gleichem x + y liegen auf dem Bildschirm
 * nebeneinander und teilen sich eine Sortier-Tiefe): Oberseite (der Boden des Feldes, um die Höhe
 * nach oben versetzt), sichtbare Wände nach vorn links (+y, im Licht) und vorn rechts (+x, im Schatten)
 * bis hinunter zum Nachbarn, Treppen als Stufen. Wände als gewachsener Fels mit Schichten und Brocken,
 * in Städten und Bauten als Mauerwerk, in Ruinen als große Quader; oben Moos, Schnee oder Sand.
 */
import { LV, STAIR_DIR, Ter, type GameMap } from '../../core/map';
import { PPU } from '../../core/math';
import type { Theme } from './themes';
import { R, bricks, hash3, mix, rgba, shade, type Pt } from './lib';

/** Bildpunkte je Geländestufe */
export const HP = LV * PPU * 0.866;
export type CliffStyle = 'rock' | 'masonry' | 'ashlar';

export function cliffStyle(layout: string, themeId: string): CliffStyle {
  if (layout === 'town' || layout === 'yard' || layout === 'interior' || layout === 'crypt' || ['fortress', 'monastery', 'tower', 'throne'].includes(themeId)) return 'masonry';
  if (layout === 'ruins') return 'ashlar';
  return 'rock';
}

export interface RowArt { c: HTMLCanvasElement; x: number; y: number }

const MOSSY = new Set(['forest', 'coast', 'marsh', 'ruins', 'abbey', 'yard', 'town']);

/**
 * Reihe k (Felder i + j = k) im Bildschirm-Bereich x0..x1 (Feldmitten) malen.
 * src: gemalter Boden mit Ursprung (sox, soy), der die unversetzten Rauten der Reihe abdeckt.
 */
export function paintRow(map: GameMap, theme: Theme, style: CliffStyle, k: number, x0: number, x1: number, src: CanvasImageSource, sox: number, soy: number): RowArt | null {
  const W = map.w, H = map.h, lv = map.level, st = map.stair;
  const tiles: number[] = [];
  let minX = 1e9, maxX = -1e9, maxL = 0;
  for (let i = Math.max(0, k - H + 1); i <= Math.min(W - 1, k); i++) {
    const j = k - i, cx = (i - j) * 32;
    if (cx < x0 || cx >= x1) continue;
    const t = j * W + i;
    if (!lv[t]) continue;
    tiles.push(t); minX = Math.min(minX, cx); maxX = Math.max(maxX, cx); maxL = Math.max(maxL, lv[t]);
  }
  if (!tiles.length) return null;
  const ox = minX - 36, oy = Math.floor(k * 16 - maxL * HP - 34);
  const cw = maxX - minX + 72, ch = Math.ceil(k * 16 + 34 - oy);
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const X = (wx: number, wy: number) => (wx - wy) * 32 - ox;
  const Y = (wx: number, wy: number, z: number) => (wx + wy) * 16 - z * HP - oy;
  const lvAt = (i: number, j: number) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : lv[j * W + i]);
  /** niedrigste Höhe eines Nachbarn an der gemeinsamen Kante (Treppen: ihr Fuß) */
  const edgeLow = (i: number, j: number) => { if (i < 0 || j < 0 || i >= W || j >= H) return 0; const t = j * W + i; return st[t] ? lv[t] - 1 : lv[t]; };
  const seed = map.id.length * 131;
  const snow = theme.id === 'snow';
  const sandy = theme.id === 'desert';
  const mossy = MOSSY.has(theme.id) && !snow;
  const rockBase = style === 'rock' ? (sandy ? mix(theme.stone[1], theme.ground[Ter.Ash][1], 0.35) : snow ? theme.stone[1] : mix(theme.stone[1], theme.ground[Ter.Mud][0], 0.3)) : theme.stone[1];

  // ---- Oberseiten: begehbarer Boden aus dem gemalten Boden-Stück (gleiche Stufe in einem Zug), Fels gemalt ----
  const byLevel = new Map<number, number[]>();
  for (const t of tiles) { if (st[t] || map.rock[t]) continue; const L = lv[t]; let a = byLevel.get(L); if (!a) byLevel.set(L, (a = [])); a.push(t); }
  for (const [L, ts] of byLevel) {
    const path = new Path2D();
    for (const t of ts) {
      const i = t % W, j = (t / W) | 0;
      path.moveTo(X(i, j), Y(i, j, L)); path.lineTo(X(i + 1, j), Y(i + 1, j, L)); path.lineTo(X(i + 1, j + 1), Y(i + 1, j + 1, L)); path.lineTo(X(i, j + 1), Y(i, j + 1, L)); path.closePath();
    }
    g.save(); g.clip(path);
    g.drawImage(src, sox - ox, soy - oy - L * HP);
    // höher = etwas heller (Luft-Perspektive)
    g.fillStyle = `rgba(255,244,226,${Math.min(0.16, 0.07 * L)})`; g.fill(path);
    g.restore();
  }
  for (const t of tiles) if (map.rock[t]) rockTop(g, t % W, (t / W) | 0, lv[t]);

  // ---- Wände und Treppen ----
  for (const t of tiles) {
    const i = t % W, j = (t / W) | 0, L = lv[t];
    const top = st[t] ? L - 1 : L;
    const r = new R(hash3(i, j, seed + 7));
    // rechte Wand (+x): Kante (i+1, j) → (i+1, j+1)
    const zr = edgeLow(i + 1, j);
    if (zr < top) wall(g, r, [X(i + 1, j), Y(i + 1, j, 0)], [X(i + 1, j + 1), Y(i + 1, j + 1, 0)], zr, top, false, earthy(t, top - zr));
    // linke Wand (+y): Kante (i, j+1) → (i+1, j+1)
    const zl = edgeLow(i, j + 1);
    if (zl < top) wall(g, r, [X(i, j + 1), Y(i, j + 1, 0)], [X(i + 1, j + 1), Y(i + 1, j + 1, 0)], zl, top, true, earthy(t, top - zl));
    if (st[t]) steps(g, i, j, L, st[t]);
    else lip(g, r, i, j, L, zr < L, zl < L);
  }
  return { c, x: ox, y: oy };

  /** niedrige Kante unter Gras/Erde: Erdböschung statt Fels */
  function earthy(t: number, hgt: number): boolean {
    if (style !== 'rock' || snow || sandy || map.rock[t] || hgt > 1) return false;
    const tt = map.terrain[t];
    return tt === Ter.Grass || tt === Ter.Moss || tt === Ter.Mud || tt === Ter.Path;
  }

  // ------------------------------------------------------------------------------------------------
  /** Wand zwischen den Bodenpunkten a und b, von Stufe z0 bis z1; lit = linke (helle) Seite */
  function wall(gg: CanvasRenderingContext2D, r: R, a: Pt, b: Pt, z0: number, z1: number, lit: boolean, earth: boolean): void {
    const F = (u: number, z: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - z * HP];
    const quad: Pt[] = [F(0, z0), F(1, z0), F(1, z1), F(0, z1)];
    const base = lit ? rockBase : shade(rockBase, -0.36);
    gg.save();
    gg.beginPath(); gg.moveTo(quad[0][0], quad[0][1]); for (const p of quad.slice(1)) gg.lineTo(p[0], p[1]); gg.closePath();
    gg.fillStyle = shade(base, -0.25); gg.fill();
    gg.clip();
    if (style === 'masonry') {
      // Stützmauer: Steinreihen je Stufe, Deckplatten oben
      const f = (u: number, w: number): Pt => F(u, z0 + (z1 - z0) * w);
      bricks(gg, f, Math.max(2, Math.round((z1 - z0) * 3)), 2, base, r, 0);
    } else if (style === 'ashlar') {
      const f = (u: number, w: number): Pt => F(u, z0 + (z1 - z0) * w);
      bricks(gg, f, Math.max(1, Math.round((z1 - z0) * 2)), 1, mix(base, theme.stone[2], 0.12), r, 0, 0.07);
      // Ausbrüche: dunkle Löcher, Risse
      if (r.next() < 0.5) { const p = F(r.range(0.2, 0.8), r.range(z0 + 0.2, z1 - 0.2)); gg.fillStyle = rgba(shade(base, -0.65), 0.8); gg.beginPath(); gg.ellipse(p[0], p[1], 4 + r.next() * 4, 2.5 + r.next() * 2, 0, 0, 6.3); gg.fill(); }
    } else if (earth) {
      // Erdböschung: dunkle Erde mit Schichten, eingebackene Steine, Wurzeln, oben überhängende Grasnarbe
      const e = shade(mix(theme.ground[Ter.Mud][0], rockBase, 0.3), lit ? -0.05 : -0.35);
      polyF(gg, quad, e);
      for (let q = 0; q < 3; q++) { const zz = z0 + (z1 - z0) * (0.25 + q * 0.25 + (r.next() - 0.5) * 0.1); const p0 = F(0, zz), p1 = F(1, zz + (r.next() - 0.5) * 0.08); gg.strokeStyle = rgba(shade(e, q % 2 ? 0.12 : -0.25), 0.6); gg.beginPath(); gg.moveTo(p0[0], p0[1]); gg.lineTo(p1[0], p1[1]); gg.stroke(); }
      for (let q = 0; q < 2 + r.int(0, 2); q++) {
        const p0 = F(0.1 + r.next() * 0.8, z0 + (z1 - z0) * (0.15 + r.next() * 0.5)), w = 3 + r.next() * 4, h = 2 + r.next() * 2.5;
        const tone = shade(rockBase, lit ? 0 : -0.3);
        polyF(gg, [[p0[0] - w, p0[1] + h * 0.6], [p0[0] - w * 0.7, p0[1] - h], [p0[0] + w * 0.6, p0[1] - h * 0.9], [p0[0] + w, p0[1] + h * 0.5]], tone);
        gg.fillStyle = rgba(shade(tone, 0.3), 0.8); gg.fillRect(Math.round(p0[0] - w * 0.6), Math.round(p0[1] - h), Math.max(2, Math.round(w)), 1);
      }
      for (let q = 0; q < 2; q++) { const p0 = F(r.next(), z1 - 0.1); gg.strokeStyle = rgba(shade(theme.ground[Ter.Mud][1], -0.1), 0.7); gg.beginPath(); gg.moveTo(p0[0], p0[1]); gg.quadraticCurveTo(p0[0] + 3, p0[1] + 4, p0[0] + 1, p0[1] + 6 + r.next() * 5); gg.stroke(); }
      const t0 = F(0, z1), t1 = F(1, z1);
      gg.strokeStyle = 'rgba(6,5,10,0.3)'; gg.lineWidth = 3; gg.beginPath(); gg.moveTo(t0[0], t0[1] + 2); gg.lineTo(t1[0], t1[1] + 2); gg.stroke(); gg.lineWidth = 1;
    } else {
      // gewachsener Fels: unregelmäßige Brocken in versetzten Säulen (oben heller Grat, unten/rechts dunkle Fuge),
      // dazwischen dunkle Klüfte; Körnung, Bewuchs, Schnee auf Absätzen
      const hgt = z1 - z0;
      let u = -0.05 - r.next() * 0.15;
      while (u < 1) {
        const du = 0.2 + r.next() * 0.28;
        let z = z0 - r.next() * 0.25;
        while (z < z1) {
          const dz = Math.min(z1 + 0.2 - z, 0.3 + r.next() * 0.55);
          const j = () => (r.next() - 0.5) * 0.06, jz = () => (r.next() - 0.5) * 0.1;
          const ua = u + 0.015, ub = u + du - 0.015, za = z + 0.02, zb = z + dz - 0.02;
          const ch = 0.04 + r.next() * 0.05;
          const pts: Pt[] = [F(ua + j(), za + jz()), F(ub + j(), za + jz()), F(ub + j(), zb - ch * 2), F(ub - ch, zb + jz() * 0.5), F(ua + ch, zb + jz() * 0.5), F(ua + j(), zb - ch * 2)];
          const tone = shade(base, (r.next() - 0.5) * 0.22 + (z - z0) / Math.max(1, hgt) * 0.06);
          polyF(gg, pts, tone);
          // heller Grat oben, dunkle Unterseite
          gg.strokeStyle = rgba(shade(tone, 0.32), 0.8); gg.lineWidth = 1;
          gg.beginPath(); gg.moveTo(pts[5][0], pts[5][1]); gg.lineTo(pts[4][0], pts[4][1]); gg.lineTo(pts[3][0], pts[3][1]); gg.stroke();
          gg.strokeStyle = rgba(shade(tone, -0.55), 0.8);
          gg.beginPath(); gg.moveTo(pts[0][0], pts[0][1] - 1); gg.lineTo(pts[1][0], pts[1][1] - 1); gg.lineTo(pts[2][0], pts[2][1]); gg.stroke();
          if (r.next() < 0.35) { const p0 = F(ua + (ub - ua) * r.next(), za + (zb - za) * (0.3 + r.next() * 0.4)); gg.fillStyle = rgba(shade(tone, -0.6), 0.75); gg.fillRect(Math.round(p0[0]), Math.round(p0[1]), 1, 2 + (r.next() * 4 | 0)); }
          if (snow && zb < z1 - 0.1 && r.next() < 0.5) { const p0 = F((ua + ub) / 2, zb); gg.fillStyle = '#e6ecf2'; gg.fillRect(Math.round(p0[0]) - 3, Math.round(p0[1]), 6, 2); }
          z += dz;
        }
        u += du;
      }
      for (let q = 0; q < 8 * hgt; q++) { const p = F(r.next(), z0 + r.next() * hgt); gg.fillStyle = r.next() < 0.5 ? rgba(shade(base, 0.35), 0.45) : rgba(shade(base, -0.6), 0.55); gg.fillRect(Math.round(p[0]), Math.round(p[1]), 1, 1); }
      // Schatten unter der Oberkante (Überhang)
      const t0 = F(0, z1), t1 = F(1, z1);
      gg.strokeStyle = 'rgba(6,5,10,0.35)'; gg.lineWidth = 3; gg.beginPath(); gg.moveTo(t0[0], t0[1] + 2); gg.lineTo(t1[0], t1[1] + 2); gg.stroke(); gg.lineWidth = 1;
      if (mossy) for (let n = 0; n < 4 + hgt * 2; n++) { const p = F(r.next(), z1 - r.next() * Math.min(1, hgt) * 0.8); gg.fillStyle = rgba(r.next() < 0.5 ? theme.foliage[1] : theme.foliage[0], 0.8); gg.fillRect(Math.round(p[0]), Math.round(p[1]), 2 + (r.next() * 2 | 0), 1); gg.fillRect(Math.round(p[0]) + 1, Math.round(p[1]) + 1, 1, 1 + (r.next() * 3 | 0)); }
    }
    // Licht und Fuß: oben heller Saum, nach unten dunkler, unten Schatten auf dem Boden
    const yTop = Math.min(quad[2][1], quad[3][1]), yBot = Math.max(quad[0][1], quad[1][1]);
    const grd = gg.createLinearGradient(0, yTop, 0, yBot);
    grd.addColorStop(0, 'rgba(255,240,220,0.06)'); grd.addColorStop(0.55, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(4,3,8,0.42)');
    gg.fillStyle = grd; gg.fillRect(Math.min(a[0], b[0]) - 1, yTop - 1, Math.abs(b[0] - a[0]) + 2, yBot - yTop + 2);
    gg.restore();
    // harte Kontur unten (Pixel-Look) und Kante oben
    gg.strokeStyle = 'rgba(10,7,10,0.65)'; gg.lineWidth = 1; gg.beginPath(); gg.moveTo(quad[0][0], quad[0][1] - 0.5); gg.lineTo(quad[1][0], quad[1][1] - 0.5); gg.stroke();
    // Außenkante der Ecke (vorne) dunkel, damit sich Vorsprünge abheben
    const vx = lit ? quad[1] : quad[0], vt = lit ? quad[2] : quad[3];
    gg.strokeStyle = lit ? 'rgba(10,7,12,0.35)' : 'rgba(255,240,220,0.08)'; gg.beginPath(); gg.moveTo(vx[0], vx[1]); gg.lineTo(vt[0], vt[1]); gg.stroke();
  }

  /** Felskuppe: zerklüftete Fläche aus Dreiecken über gemeinsamen Eckhöhen (also ohne Raster), Licht aus der Flächen-Neigung,
   *  Schnee/Moos/Sand in Flecken, vereinzelt aufragende Brocken */
  function rockTop(gg: CanvasRenderingContext2D, i: number, j: number, L: number): void {
    const r = new R(hash3(i, j, seed + 3));
    const vz = (vi: number, vj: number) => L + ((hash3(vi, vj, seed + 11) % 1000) / 1000) * 0.55;
    const c0 = snow ? '#ccd5e0' : sandy ? mix(theme.stone[1], theme.ground[Ter.Ash][2], 0.35) : mix(theme.stone[1], theme.stone[2], 0.15);
    const v: [number, number, number][] = [[i, j, vz(i, j)], [i + 1, j, vz(i + 1, j)], [i + 1, j + 1, vz(i + 1, j + 1)], [i, j + 1, vz(i, j + 1)]];
    const m: [number, number, number] = [i + 0.3 + r.next() * 0.4, j + 0.3 + r.next() * 0.4, (v[0][2] + v[1][2] + v[2][2] + v[3][2]) / 4 + (r.next() - 0.4) * 0.45];
    const S = (p: [number, number, number]): Pt => [X(p[0], p[1]), Y(p[0], p[1], p[2])];
    // Rand der Raute bleibt auf Stufenhöhe (Wände schließen dort an): Füllung darunter
    polyF(gg, [S([i, j, L]), S([i + 1, j, L]), S([i + 1, j + 1, L]), S([i, j + 1, L])], shade(c0, -0.35));
    for (let q = 0; q < 4; q++) {
      const a = v[q], b2 = v[(q + 1) % 4];
      // Normale (Welt: z in Feldern, eine Stufe = LV)
      const ax = a[0] - m[0], ay = a[1] - m[1], az = (a[2] - m[2]) * LV * 1.6, bx = b2[0] - m[0], by = b2[1] - m[1], bz = (b2[2] - m[2]) * LV * 1.6;
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const nl = Math.hypot(nx, ny, nz) || 1;
      const lit = (nx * -0.25 + ny * 0.55 + nz * 0.8) / nl;
      polyF(gg, [S(a), S(b2), S(m)], shade(c0, (lit - 0.8) * 1.4 + (r.next() - 0.5) * 0.06));
    }
    gg.strokeStyle = rgba(shade(c0, -0.55), 0.5); gg.lineWidth = 1;
    if (r.next() < 0.6) { const a = S(v[r.int(0, 3)]); gg.beginPath(); gg.moveTo(a[0], a[1]); const mm = S(m); gg.lineTo(mm[0], mm[1]); gg.stroke(); }
    const patch = snow ? '#eef2f6' : sandy ? theme.ground[Ter.Ash][2] : mossy ? theme.foliage[1] : null;
    if (patch) for (let q = 0; q < (snow ? 5 : 3); q++) { const u = r.next(), w2 = r.next(); const p = S([i + u, j + w2, L + 0.25]); gg.fillStyle = rgba(patch, snow ? 0.85 : 0.6); gg.beginPath(); gg.ellipse(p[0], p[1], 3 + r.next() * 5, 1.5 + r.next() * 2, 0, 0, 6.3); gg.fill(); }
    if (lvAt(i - 1, j) <= L && lvAt(i, j - 1) <= L && r.next() < 0.3) {
      const p = S([i + 0.3 + r.next() * 0.4, j + 0.3 + r.next() * 0.4, L + 0.25]), w = 6 + r.next() * 7, h = 6 + r.next() * 8;
      const tone = shade(c0, (r.next() - 0.5) * 0.15);
      polyF(gg, [[p[0] - w, p[1] + 2], [p[0] - w * 0.6, p[1] - h * 0.7], [p[0] - w * 0.1, p[1] - h], [p[0] + w * 0.5, p[1] - h * 0.6], [p[0] + w, p[1] + 1], [p[0], p[1] + 4]], shade(tone, -0.3));
      polyF(gg, [[p[0] - w, p[1] + 2], [p[0] - w * 0.6, p[1] - h * 0.7], [p[0] - w * 0.1, p[1] - h], [p[0] - w * 0.05, p[1] + 3]], shade(tone, 0.12));
      if (snow) polyF(gg, [[p[0] - w * 0.6, p[1] - h * 0.7], [p[0] - w * 0.1, p[1] - h], [p[0] + w * 0.4, p[1] - h * 0.62], [p[0] - w * 0.1, p[1] - h * 0.55]], '#eef2f6');
    }
  }

  /** Lippe an der Oberkante: heller Saum, Moos/Gras hängt über, Schnee- oder Sandkappe */
  function lip(gg: CanvasRenderingContext2D, r: R, i: number, j: number, L: number, right: boolean, left: boolean): void {
    const edges: [Pt, Pt][] = [];
    if (right) edges.push([[X(i + 1, j), Y(i + 1, j, L)], [X(i + 1, j + 1), Y(i + 1, j + 1, L)]]);
    if (left) edges.push([[X(i, j + 1), Y(i, j + 1, L)], [X(i + 1, j + 1), Y(i + 1, j + 1, L)]]);
    const tt = map.terrain[j * W + i];
    for (const [p, q] of edges) {
      gg.strokeStyle = rgba(shade(theme.stone[2], 0.2), 0.55); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(p[0], p[1] + 0.5); gg.lineTo(q[0], q[1] + 0.5); gg.stroke();
      const n = 5;
      for (let s = 0; s < n; s++) {
        const u = (s + r.next()) / n, x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u;
        if (snow || tt === Ter.Snow) { gg.fillStyle = r.next() < 0.5 ? '#eef2f6' : '#cfd8e2'; gg.beginPath(); gg.ellipse(x, y + 1, 3 + r.next() * 2.5, 1.6 + r.next() * 1.4, 0, 0, 6.3); gg.fill(); }
        else if (sandy || tt === Ter.Ash) { gg.fillStyle = rgba(theme.ground[Ter.Ash][2], 0.6); gg.fillRect(Math.round(x - 2), Math.round(y), 4, 1); }
        else if ((tt === Ter.Grass || tt === Ter.Moss) && style !== 'masonry') {
          const len = 2 + r.next() * 6;
          gg.strokeStyle = r.next() < 0.5 ? theme.foliage[1] : theme.foliage[0]; gg.lineWidth = 1;
          gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x + (r.next() - 0.5) * 2, y + len); gg.stroke();
        }
      }
    }
  }

  /** Treppe auf Feld (i, j): Stufen von Stufe L−1 bis L in Richtung `code` */
  function steps(gg: CanvasRenderingContext2D, i: number, j: number, L: number, code: number): void {
    const [dx, dy] = STAIR_DIR[code];
    const n = 4, z0 = L - 1;
    const wood = style === 'masonry' && (map.terrain[j * W + i] === Ter.Wood || theme.id === 'town' || theme.id === 'yard');
    const top = wood ? theme.wood[2] : mix(theme.stone[1], theme.stone[2], 0.45);
    const leftC = wood ? theme.wood[1] : theme.stone[1], rightC = wood ? shade(theme.wood[1], -0.35) : shade(theme.stone[1], -0.35);
    // Stufenkörper übereinander: Stufe s reicht vom Fuß bis ans hohe Ende, Höhe z0+s/n .. z0+(s+1)/n
    for (let s = 0; s < n; s++) {
      const a = s / n, zb = z0 + a, zt = z0 + (s + 1) / n;
      let x0 = i, x1 = i + 1, y0 = j, y1 = j + 1;
      if (dx === 1) x0 = i + a; else if (dx === -1) x1 = i + 1 - a; else if (dy === 1) y0 = j + a; else y1 = j + 1 - a;
      const P = (x: number, y: number, z: number): Pt => [X(x, y), Y(x, y, z)];
      polyF(gg, [P(x0, y1, zb), P(x1, y1, zb), P(x1, y1, zt), P(x0, y1, zt)], shade(leftC, -0.05));
      polyF(gg, [P(x1, y0, zb), P(x1, y1, zb), P(x1, y1, zt), P(x1, y0, zt)], rightC);
      polyF(gg, [P(x0, y0, zt), P(x1, y0, zt), P(x1, y1, zt), P(x0, y1, zt)], top);
      // Stufenkante (Nase) hell
      const nose: [Pt, Pt] = dx === 1 ? [P(x0, y0, zt), P(x0, y1, zt)] : dx === -1 ? [P(x1, y0, zt), P(x1, y1, zt)] : dy === 1 ? [P(x0, y0, zt), P(x1, y0, zt)] : [P(x0, y1, zt), P(x1, y1, zt)];
      gg.strokeStyle = rgba(shade(top, 0.35), 0.8); gg.lineWidth = 1; gg.beginPath(); gg.moveTo(nose[0][0], nose[0][1]); gg.lineTo(nose[1][0], nose[1][1]); gg.stroke();
      // Holz: Brettfuge längs der Stufe
      if (wood) {
        const m0 = dx ? P((x0 + x1) / 2, y0, zt) : P(x0, (y0 + y1) / 2, zt), m1 = dx ? P((x0 + x1) / 2, y1, zt) : P(x1, (y0 + y1) / 2, zt);
        gg.strokeStyle = 'rgba(20,10,4,0.45)'; gg.beginPath(); gg.moveTo(m0[0], m0[1]); gg.lineTo(m1[0], m1[1]); gg.stroke();
      }
    }
    // Abnutzung: dunkle Tritt-Mitte
    const c0: Pt = [X(i + 0.5, j + 0.5), Y(i + 0.5, j + 0.5, L - 0.5)];
    gg.fillStyle = 'rgba(10,8,8,0.12)'; gg.beginPath(); gg.ellipse(c0[0], c0[1], 10, 5, 0, 0, 6.3); gg.fill();
  }
}

function polyF(g: CanvasRenderingContext2D, pts: Pt[], c: string): void {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = c; g.fill();
}
