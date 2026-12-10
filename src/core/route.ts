/**
 * Wegweiser ohne Grafik: Weg über die Karten-Ausgänge zum Ziel einer anderen Karte, Weg über begehbare Felder
 * (Breitensuche, geglättet), Punkte für die Pfeile entlang des Wegs und die Entscheidung, wann der Wegweiser
 * erscheint (Auto: nur, wenn der Spieler nicht weiterzuwissen scheint).
 */

/** Was die Szene zeichnet: Weg ab dem Helden, Ziel, Beschriftung, Weglänge in Metern, Deckkraft 0..1 */
export interface GuideView {
  alpha: number;
  pts: [number, number][];
  tx: number; ty: number;
  label: string;
  dist: number;
}

export type GuideMode = 'auto' | 'always' | 'off';

/** Zeiten und Abstände des Wegweisers (Sekunden, Meter) */
export const GUIDE = {
  /** so lange ohne Fortschritt, dann erscheint er */
  stall: 25,
  /** so lange nach einer neuen Quest-Stufe */
  intro: 6,
  /** so weit weiter weg als der beste Abstand bisher: verlaufen */
  away: 14,
  /** so viel näher als beim Erscheinen: der Spieler folgt, er verschwindet */
  follow: 6,
  /** so nah am Ziel braucht es keinen Wegweiser */
  near: 4,
  /** Fortschritt zählt erst ab diesem Gewinn */
  step: 1.5,
  /** Ein- und Ausblenden (je Sekunde) */
  fade: 4,
  /** Weg neu suchen höchstens alle … Sekunden */
  repath: 0.5,
  /** höchstens so viele Pfeile */
  chevrons: 22,
  /** Abstand der Pfeile */
  spacing: 1.4,
};

// ------------------------------------------------------------------------------------------ Karten
/** Kürzeste Folge von Karten über die Ausgänge (Breitensuche), from und to eingeschlossen; null, wenn unerreichbar */
export function mapRoute(maps: Record<string, { exits: { to: string }[] }>, from: string, to: string): string[] | null {
  if (from === to) return [from];
  if (!maps[from]) return null;
  const prev = new Map<string, string>([[from, '']]);
  const q = [from];
  for (let i = 0; i < q.length; i++) {
    const cur = q[i];
    for (const e of maps[cur]?.exits ?? []) {
      if (prev.has(e.to) || !maps[e.to]) continue;
      prev.set(e.to, cur);
      if (e.to === to) {
        const out = [to];
        for (let c = cur; c; c = prev.get(c)!) out.push(c);
        return out.reverse();
      }
      q.push(e.to);
    }
  }
  return null;
}

// ------------------------------------------------------------------------------------------ Felder
/** Raster der Karte: 0 = begehbar (wie GameMap.solid) */
export interface Grid { w: number; h: number; solid: ArrayLike<number>; }

let bufPrev = new Int32Array(0);
const free = (g: Grid, x: number, y: number): boolean => x >= 0 && y >= 0 && x < g.w && y < g.h && g.solid[y * g.w + x] === 0;

/**
 * Weg über begehbare Felder vom Start zum Ziel (Breitensuche, acht Richtungen, keine Ecken schneiden), geglättet.
 * Ist das Ziel selbst nicht erreichbar (z. B. ein Ausgang im Randgestrüpp), endet der Weg am nächsten erreichbaren Feld.
 * Liefert Weltpunkte ab dem Start; null, wenn der Start eingeschlossen ist.
 */
export function tilePath(g: Grid, sx: number, sy: number, gx: number, gy: number, reach = 1): [number, number][] | null {
  const W = g.w, H = g.h, N = W * H;
  if (bufPrev.length < N) bufPrev = new Int32Array(N);
  const prev = bufPrev;
  prev.fill(-1, 0, N);
  const st = Math.max(0, Math.min(H - 1, sy | 0)) * W + Math.max(0, Math.min(W - 1, sx | 0));
  const q = new Int32Array(N);
  let qh = 0, qt = 0;
  prev[st] = st; q[qt++] = st;
  let best = st, bestD = Infinity, hit = -1;
  while (qh < qt) {
    const c = q[qh++], cx = c % W, cy = (c / W) | 0;
    const d = Math.hypot(cx + 0.5 - gx, cy + 0.5 - gy);
    if (d < bestD) { bestD = d; best = c; }
    if (d <= reach || (cx === (gx | 0) && cy === (gy | 0))) { hit = c; break; }
    for (let k = 0; k < 8; k++) {
      const ox = k < 3 ? k - 1 : k < 5 ? (k === 3 ? -1 : 1) : k - 6, oy = k < 3 ? -1 : k < 5 ? 0 : 1;
      const nx = cx + ox, ny = cy + oy;
      if (!free(g, nx, ny)) continue;
      if (ox && oy && (!free(g, cx + ox, cy) || !free(g, cx, cy + oy))) continue;
      const n = ny * W + nx;
      if (prev[n] !== -1) continue;
      prev[n] = c; q[qt++] = n;
    }
  }
  const end = hit >= 0 ? hit : best;
  const cells: [number, number][] = [];
  for (let c = end; ; c = prev[c]) { cells.push([(c % W) + 0.5, ((c / W) | 0) + 0.5]); if (c === st) break; }
  cells.reverse();
  cells[0] = [sx, sy];
  // Ziel anhängen; liegt es im Gestrüpp (Ausgang am Rand), erst nach dem Glätten
  const inside = free(g, gx | 0, gy | 0);
  if (hit >= 0 && inside) cells.push([gx, gy]);
  const out = smoothPath(g, cells);
  if (hit >= 0 && !inside) out.push([gx, gy]);
  return out;
}

/** Gerade Strecke frei begehbar? (Mittellinie und zwei Ränder im Abstand r) */
export function walkable(g: Grid, ax: number, ay: number, bx: number, by: number, r = 0.3): boolean {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy);
  if (l < 1e-6) return true;
  const nx = -dy / l * r, ny = dx / l * r, n = Math.ceil(l * 4);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + dx * t, y = ay + dy * t;
    if (!free(g, x | 0, y | 0) || !free(g, (x + nx) | 0, (y + ny) | 0) || !free(g, (x - nx) | 0, (y - ny) | 0)) return false;
  }
  return true;
}

/** Treppenweg der Breitensuche glätten: von jedem Punkt zum fernsten, der gerade erreichbar ist */
function smoothPath(g: Grid, p: [number, number][]): [number, number][] {
  if (p.length < 3) return p;
  const out: [number, number][] = [p[0]];
  let i = 0;
  const last = p.length - 1;
  while (i < last) {
    let j = Math.min(last, i + 48);
    while (j > i + 1 && !walkable(g, p[i][0], p[i][1], p[j][0], p[j][1])) j--;
    out.push(p[j]); i = j;
  }
  return out;
}

/** Länge eines Linienzugs */
export function pathLen(p: [number, number][]): number {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  return s;
}

/** Weg ab dem Punkt (x, y) zuschneiden: nächster Punkt auf dem Weg, dann der Rest */
export function trimPath(p: [number, number][], x: number, y: number): [number, number][] {
  if (p.length < 2) return p.slice();
  let bk = 0, bx = p[0][0], by = p[0][1], bd = Infinity;
  for (let k = 0; k < p.length - 1; k++) {
    const [ax, ay] = p[k], [cx, cy] = p[k + 1];
    const dx = cx - ax, dy = cy - ay, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    const qx = ax + dx * t, qy = ay + dy * t, d = (qx - x) ** 2 + (qy - y) ** 2;
    if (d < bd) { bd = d; bk = k; bx = qx; by = qy; }
  }
  return [[x, y], [bx, by], ...p.slice(bk + 1)];
}

/** Punkte im festen Abstand entlang des Wegs, ab start Metern, mit Richtung (Weltwinkel) */
export function along(p: [number, number][], start: number, step: number, max: number): { x: number; y: number; a: number }[] {
  const out: { x: number; y: number; a: number }[] = [];
  let want = start, acc = 0;
  for (let k = 1; k < p.length && out.length < max; k++) {
    const [ax, ay] = p[k - 1], [bx, by] = p[k];
    const l = Math.hypot(bx - ax, by - ay);
    if (l < 1e-6) continue;
    const a = Math.atan2(by - ay, bx - ax);
    while (want <= acc + l && out.length < max) {
      const t = (want - acc) / l;
      out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, a });
      want += step;
    }
    acc += l;
  }
  return out;
}

// ------------------------------------------------------------------------------------------ Wann zeigen
export interface GuideIn {
  mode: GuideMode;
  /** Quest und Stufe: Wechsel = neue Stufe */
  stage: string;
  /** aktuelles Ziel (Karte, Ausgang oder Person) */
  target: string;
  /** Karten bis zum Ziel (0 = auf dieser Karte) */
  hops: number;
  /** Weglänge zum Ziel in Metern */
  dist: number;
  /** Dialog, Menü, Zwischensequenz, Ringmenü */
  blocked: boolean;
  /** Gegner in der Nähe greifen an */
  combat: boolean;
}

/** Entscheidet je Bild, wie sichtbar der Wegweiser ist (weich ein- und ausgeblendet) */
export class GuideBrain {
  alpha = 0;
  /** gerade als „verlaufen“ eingestuft */
  lost = false;
  /** Restzeit der Einblendung nach einer neuen Stufe */
  intro = 0;
  /** Sekunden ohne Fortschritt */
  stall = 0;
  private stage = '';
  private target = '';
  private hops = 0;
  private best = Infinity;
  /** Abstand, ab dem „folgt dem Weg“ gemessen wird */
  private ref = 0;

  update(dt: number, i: GuideIn | null): number {
    let want = 0;
    if (!i) { this.stage = ''; this.lost = false; this.intro = 0; this.stall = 0; }
    else {
      if (i.stage !== this.stage) {
        this.stage = i.stage; this.target = i.target; this.hops = i.hops;
        this.intro = GUIDE.intro; this.lost = false; this.stall = 0; this.best = i.dist; this.ref = i.dist;
      } else if (i.target !== this.target) {
        // anderes Teilziel: eine Karte näher ist Fortschritt, eine Karte weiter heißt verlaufen
        if (i.hops < this.hops) { this.stall = 0; this.lost = false; }
        else if (i.hops > this.hops) { this.lost = true; this.ref = i.dist; }
        this.target = i.target; this.hops = i.hops; this.best = i.dist;
        if (!this.lost) this.ref = i.dist;
      }
      const near = i.dist < GUIDE.near;
      if (!i.blocked && !i.combat) {
        this.intro = Math.max(0, this.intro - dt);
        if (near || i.dist < this.best - GUIDE.step) { this.best = Math.min(this.best, i.dist); this.stall = 0; } else this.stall += dt;
        if (this.lost || this.intro > 0) {
          this.ref = Math.max(this.ref, i.dist);
          // klar auf das Ziel zu: ausblenden
          if (i.dist < this.ref - GUIDE.follow) { this.lost = false; this.intro = 0; this.stall = 0; this.best = i.dist; }
        } else if (this.stall > GUIDE.stall || i.dist > this.best + GUIDE.away) { this.lost = true; this.ref = i.dist; }
        if (!this.lost && this.intro <= 0) this.ref = i.dist;
      }
      if (i.mode !== 'off' && !i.blocked && !near) want = i.mode === 'always' ? 1 : !i.combat && (this.lost || this.intro > 0) ? 1 : 0;
    }
    this.alpha += (want - this.alpha) * Math.min(1, dt * GUIDE.fade);
    if (this.alpha < 0.004) this.alpha = 0;
    return this.alpha;
  }
}
