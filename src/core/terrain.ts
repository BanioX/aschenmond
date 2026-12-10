/**
 * Gelände nach dem Karten-Generator: Höhenstufen (Plateaus, Terrassen), Treppen zwischen den Stufen,
 * Bergkämme am Kartenrand, Felsnasen und Geröll. Gleiche Karten-ID = gleiches Gelände.
 *
 * Regeln: Ein begehbares Feld, neben dem (4er-Nachbarschaft) ein tieferes liegt, ist eine Kante und
 * wird fest (solid 1). Treppen sind die Ausnahme: Sie liegen auf der oberen Stufe, steigen von der
 * unteren Seite zur oberen an, und ihre Seiten-Nachbarn sind fest (Wangen). Damit gilt für Wegfeld,
 * Kollision, Sichtlinie und Geschosse weiter allein `solid`. Danach müssen Start, Ausgänge, Personen,
 * Altäre, Truhen und Gegnergruppen vom Start aus erreichbar sein; Treppen werden dafür gesucht und
 * gesetzt. Gelingt das nicht, bleibt die Karte flach (nur Berge und Felsen, die ohnehin fest sind).
 */
import { GameMap, Ter, STAIR_DIR, type PropInst } from './map';
import { Rng, hashStr } from './rng';
import type { MapDef } from './gen';

interface Prof {
  /** höchste begehbare Stufe */
  max: number;
  /** Rauschen: Maßstab und Schwellen je Stufe */
  scale: number; th: number[];
  /** Anzahl rechteckiger Terrassen/Fundamente je 1000 Felder */
  rects: number;
  /** Bergkamm am Rand */
  ridge: boolean;
  /** Felsnasen im Inneren (0 = keine) */
  crags: number;
  /** Geröll-Dichte */
  rubble: number;
}

function profileOf(def: MapDef): Prof | null {
  switch (def.layout) {
    case 'town': return { max: 1, scale: 0, th: [], rects: 1.6, ridge: false, crags: 0, rubble: 0.15 };
    case 'forest': return { max: 1, scale: 0.05, th: [0.34], rects: 0, ridge: false, crags: 0.35, rubble: 0.35 };
    case 'mountain': return { max: 2, scale: 0.06, th: [0.02, 0.38], rects: 0, ridge: true, crags: 1, rubble: 1 };
    case 'ruins': return { max: 2, scale: 0.07, th: [0.28, 0.62], rects: 2.2, ridge: def.edge === 'cliff' || def.edge === 'rocks', crags: 0.3, rubble: 1.6 };
    case 'crater': return { max: 2, scale: 0.065, th: [0.12, 0.48], rects: 0, ridge: def.edge === 'rocks' || def.edge === 'cliff', crags: 0.8, rubble: 1 };
    case 'cave': return { max: 2, scale: 0.075, th: [0.04, 0.42], rects: 0, ridge: false, crags: 0, rubble: 1.1 };
    case 'crypt': return { max: 1, scale: 0.09, th: [0.42], rects: 0, ridge: false, crags: 0, rubble: 0.5 };
    case 'marsh': return { max: 0, scale: 0, th: [], rects: 0, ridge: false, crags: 0, rubble: 0.2 };
    default: return null;
  }
}

const DEBUG = typeof process !== 'undefined' && !!process.env?.TERRAIN_DEBUG;
const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
/** Treppen-Code für eine Richtung nach oben */
const codeOf = (dx: number, dy: number): number => (dx === 1 ? 1 : dx === -1 ? 2 : dy === 1 ? 3 : 4);
/** Requisiten, die auf Bergen, Felsnasen und Treppen nichts zu suchen haben (alles außer Lichtern/Benutzbarem) */
const keepProp = (p: PropInst): boolean => !!p.use || !!p.id || p.type === 'waystone' || p.type === 'altar' || p.type === 'stairs';

export interface Fixed { x: number; y: number; r: number; hard: boolean }

/**
 * Höhen setzen. `reserved`: Wege, Plätze und feste Punkte des Generators; `fixed`: Punkte, die eben und
 * erreichbar bleiben müssen (hard) oder nur eben liegen sollen; `hub`: Startpunkt der Erreichbarkeit.
 */
export function shapeTerrain(def: MapDef, m: GameMap, reserved: Uint8Array, fixed: Fixed[], hub: [number, number]): void {
  const prof = profileOf(def);
  if (!prof) return;
  const W = m.w, H = m.h, N = W * H;
  const rng = new Rng(hashStr(def.id) ^ 0x7e11a1);
  const noise = makeNoise(rng), noise2 = makeNoise(rng);
  const lv = m.level, st = m.stair, ter = m.terrain;
  const base = Uint8Array.from(m.solid);
  const wet = (i: number) => base[i] === 2 || ter[i] === Ter.Water || ter[i] === Ter.Void;
  const edgeD = (x: number, y: number) => Math.min(x, y, W - 1 - x, H - 1 - y);
  const isRes = (i: number) => reserved[i] === 1;
  /** Felder, die nie fest werden dürfen (Mitte der festen Punkte) */
  const protect = new Uint8Array(N);
  for (const f of fixed) {
    if (!f.hard) continue;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const x = Math.floor(f.x) + i, y = Math.floor(f.y) + j; if (m.inside(x, y)) protect[y * W + x] = 1; }
  }

  // ---- 1. Stufen aus Rauschen und Rechtecken ----
  if (prof.max > 0) {
    if (prof.th.length) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const n = noise(x * prof.scale + 11, y * prof.scale + 5);
      let l = 0;
      for (const t of prof.th) if (n > t) l++;
      lv[y * W + x] = Math.min(prof.max, l);
    }
    const nr = Math.round((prof.rects * N) / 1000);
    for (let k = 0, made = 0; k < nr * 6 && made < nr; k++) {
      const rw = rng.int(4, def.layout === 'town' ? 9 : 10), rh = rng.int(4, def.layout === 'town' ? 7 : 8);
      const rx = rng.int(3, Math.max(3, W - rw - 4)), ry = rng.int(3, Math.max(3, H - rh - 4));
      if (def.layout === 'town' && !townRectOk(rx, ry, rw, rh)) continue;
      made++;
      let top = 0;
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) top = Math.max(top, lv[y * W + x]);
      const L = Math.min(prof.max, top + 1);
      for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) lv[y * W + x] = L;
    }
    // Glätten: Mehrheit der 3x3-Nachbarn, dann kleine Inseln einebnen
    for (let pass = 0; pass < 2; pass++) majority();
    dropSmall(14);
  }

  // ---- 2. Bergkamm am Rand, Felsnasen im Inneren (fest, hoch) ----
  const rock = new Uint8Array(N);
  if (prof.ridge) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = edgeD(x, y);
      if (d > 6 || isRes(i) || wet(i)) continue;
      const n = noise2(x * 0.13 + 3, y * 0.13 + 9);
      const far = Math.min(x, y) <= Math.min(W - 1 - x, H - 1 - y);
      const bw = far ? 3 + Math.round((n + 1) * 1.4) : 2 + Math.round((n + 1) * 0.8);
      if (d >= bw) continue;
      // zerklüftet: je Feld etwas Zufall, nach außen höher; vorne (unten im Bild) niedrig, damit nichts verdeckt
      const jit = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      rock[i] = far ? Math.min(6, 3 + (bw - d) + (n > 0.25 ? 1 : 0) + (jit % 10 < 3 ? 1 : 0)) : Math.min(3, 2 + (d === 0 ? 1 : 0) - (jit % 10 < 2 && d > 0 ? 1 : 0));
    }
  }
  if (prof.crags > 0) {
    const t = 0.62 - prof.crags * 0.1;
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = y * W + x;
      if (edgeD(x, y) < 6 || wet(i) || rock[i]) continue;
      const n = noise2(x * 0.16 + 40, y * 0.16 + 17);
      if (n <= t) continue;
      // Abstand zu Wegen und Plätzen: ein Feld
      let near = false;
      for (let j = -1; j <= 1 && !near; j++) for (let k = -1; k <= 1; k++) if (isRes((y + j) * W + x + k)) { near = true; break; }
      if (near) continue;
      rock[i] = Math.min(5, lv[i] + 2 + Math.floor((n - t) * 9));
    }
    // einzelne Felsfelder weg (wirken wie Kisten)
    for (let i = 0; i < N; i++) if (rock[i] && !isRes(i)) {
      const x = i % W, y = (i / W) | 0;
      let c = 0;
      for (let k = 0; k < 4; k++) { const nx = x + DX[k], ny = y + DY[k]; if (m.inside(nx, ny) && rock[ny * W + nx]) c++; }
      if (c === 0 && edgeD(x, y) >= 6) rock[i] = 0;
    }
  }

  // ---- 3. Wasser und Abgrund bleiben unten, ihre Ufer auch ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!wet(y * W + x)) continue;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const nx = x + i, ny = y + j; if (m.inside(nx, ny)) { const n = ny * W + nx; lv[n] = 0; rock[n] = 0; } }
  }
  // ---- 4. feste Punkte, Plätze und Sonder-Requisiten liegen eben ----
  // erst die weichen (Plätze, Deko), dann die harten; überlappen harte Scheiben, gilt die Stufe der ersten
  const locked = new Int16Array(N).fill(-1);
  for (const f of [...fixed.filter((q) => !q.hard), ...fixed.filter((q) => q.hard)]) {
    const cx = Math.floor(f.x), cy = Math.floor(f.y);
    if (!m.inside(cx, cy)) continue;
    const R = Math.ceil(f.r), cells: number[] = [];
    let L = lv[cy * W + cx];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      if (i * i + j * j > f.r * f.r + 0.5) continue;
      const x = cx + i, y = cy + j;
      if (!m.inside(x, y)) continue;
      const n = y * W + x;
      if (wet(n)) continue;
      if (f.hard && locked[n] >= 0) { L = locked[n]; continue; }
      cells.push(n);
    }
    for (const n of cells) { lv[n] = L; rock[n] = 0; if (f.hard) locked[n] = L; }
  }

  // Berge und Felsen übernehmen: fest, Fels oben (Schnee bleibt)
  for (let i = 0; i < N; i++) if (rock[i]) {
    base[i] = 1;
    lv[i] = Math.max(lv[i], rock[i]);
    m.rock[i] = 1;
    if (ter[i] !== Ter.Snow) ter[i] = def.layout === 'crater' ? Ter.Stone : ter[i] === Ter.Moss && def.layout === 'forest' ? Ter.Moss : Ter.Stone;
  }

  // ---- 5. Treppen, bis alles Wichtige erreichbar ist ----
  const sol = new Uint8Array(N);
  const seen = new Uint8Array(N);
  const queue = new Int32Array(N);
  const hubI = Math.floor(hub[1]) * W + Math.floor(hub[0]);
  let ok = connectAll();
  if (!ok) {
    // flach: alle begehbaren Felder auf 0, nur Berge/Felsen behalten ihre Höhe
    for (let i = 0; i < N; i++) if (!rock[i]) lv[i] = 0;
    st.fill(0);
    ok = connectAll();
  }
  m.solid.set(sol);
  // feste Kanten-Felder direkt am Fels sehen aus wie Fels (nur Optik: sie sind ohnehin nicht begehbar)
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (!lv[i] || rock[i] || st[i] || !sol[i]) continue;
    if (rock[i - 1] || rock[i + 1] || rock[i - W] || rock[i + W]) m.rock[i] = 1;
  }

  // ---- 6. Requisiten: nichts auf Bergen, Felsen und Treppen ----
  m.props = m.props.filter((p) => {
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    if (!m.inside(tx, ty)) return true;
    const i = ty * W + tx;
    if ((rock[i] || st[i]) && !keepProp(p)) return false;
    return true;
  });
  // ---- 7. Geröll ----
  rubble();

  // ===================================================================================== Hilfen
  function townRectOk(rx: number, ry: number, rw: number, rh: number): boolean {
    for (let y = ry - 1; y <= ry + rh; y++) for (let x = rx - 1; x <= rx + rw; x++) if (!m.inside(x, y) || base[y * W + x] === 1) return false;
    for (const p of m.props) if (p.solid >= 0.6 && p.x > rx - 1.5 && p.x < rx + rw + 1.5 && p.y > ry - 1.5 && p.y < ry + rh + 1.5) return false;
    return true;
  }
  function majority(): void {
    const out = Uint8Array.from(lv);
    const cnt = new Int32Array(8);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      cnt.fill(0);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) cnt[lv[(y + j) * W + x + i]]++;
      let best = lv[y * W + x], bc = cnt[best];
      for (let l = 0; l < 8; l++) if (cnt[l] > bc) { best = l; bc = cnt[l]; }
      if (bc >= 5) out[y * W + x] = best;
    }
    lv.set(out);
  }
  /** zusammenhängende Flächen einer Stufe unter `min` Feldern auf die Stufe darunter senken */
  function dropSmall(min: number): void {
    const mark = new Int32Array(N).fill(-1), list: number[] = [];
    for (let s = 0; s < N; s++) {
      if (mark[s] !== -1 || lv[s] === 0) continue;
      list.length = 0; list.push(s); mark[s] = s;
      for (let q = 0; q < list.length; q++) {
        const c = list[q], cx = c % W, cy = (c / W) | 0;
        for (let k = 0; k < 4; k++) {
          const nx = cx + DX[k], ny = cy + DY[k];
          if (!m.inside(nx, ny)) continue;
          const n = ny * W + nx;
          if (mark[n] === -1 && lv[n] === lv[s]) { mark[n] = s; list.push(n); }
        }
      }
      if (list.length < min) { const L = lv[s] - 1; for (const c of list) lv[c] = L; }
    }
  }
  /** Kanten und Wangen fest machen */
  function solidify(): void {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (base[i]) { sol[i] = base[i]; continue; }
      if (st[i]) { sol[i] = 0; continue; }
      let s = 0;
      for (let k = 0; k < 4 && !s; k++) {
        const nx = x + DX[k], ny = y + DY[k];
        if (!m.inside(nx, ny)) continue;
        const n = ny * W + nx;
        if (lv[n] < lv[i]) s = 1;
        else if (st[n]) { const d = STAIR_DIR[st[n]]; if (d[0] * DX[k] + d[1] * DY[k] === 0) s = 1; }
      }
      sol[i] = s;
    }
  }
  function flood(): void {
    seen.fill(0);
    if (sol[hubI] !== 0) return;
    let qh = 0, qt = 0;
    seen[hubI] = 1; queue[qt++] = hubI;
    while (qh < qt) {
      const c = queue[qh++], cx = c % W, cy = (c / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = cx + DX[k], ny = cy + DY[k];
        if (!m.inside(nx, ny)) continue;
        const n = ny * W + nx;
        if (seen[n] || sol[n] !== 0) continue;
        seen[n] = 1; queue[qt++] = n;
      }
    }
  }
  function connectAll(): boolean {
    solidify(); flood();
    if (sol[hubI] !== 0) return false;
    const hard = hardTargets();
    for (let guard = 0; guard < 80; guard++) {
      const miss = hard.find((i) => !seen[i]);
      if (miss === undefined) break;
      if (sol[miss] !== 0 || !link(miss)) { if (DEBUG) console.log(def.id, 'fail', miss % W, (miss / W) | 0, 'sol', sol[miss], 'lv', lv[miss]); return false; }
      solidify(); flood();
    }
    if (hard.some((i) => !seen[i])) return false;
    // größere unerreichte Flächen (Plateaus) bekommen nach Möglichkeit auch eine Treppe
    for (let tries = 0; tries < 16; tries++) {
      const t = biggestUnreached(18);
      if (t < 0) break;
      const save = Uint8Array.from(st);
      if (!link(t)) { blockArea(t); continue; }
      solidify(); flood();
      if (hard.some((i) => !seen[i])) { st.set(save); solidify(); flood(); blockArea(t); }
    }
    return true;
  }
  /** Zielfelder der harten Punkte; liegt der Punkt auf einem Hindernis (Regal, Tisch), ein freies Nachbarfeld */
  function hardTargets(): number[] {
    const out: number[] = [];
    for (const f of fixed) {
      if (!f.hard) continue;
      const cx = Math.floor(f.x), cy = Math.floor(f.y);
      if (!m.inside(cx, cy)) continue;
      let t = cy * W + cx;
      if (base[t] !== 0) {
        t = -1;
        for (let r = 1; r <= 2 && t < 0; r++) for (let j = -r; j <= r && t < 0; j++) for (let i = -r; i <= r; i++) {
          const x = cx + i, y = cy + j;
          if (m.inside(x, y) && base[y * W + x] === 0 && sol[y * W + x] === 0) { t = y * W + x; break; }
        }
      }
      if (t >= 0) out.push(t);
    }
    return out;
  }
  /** Fläche um t als erledigt merken (nicht wieder versuchen) */
  function blockArea(t: number): void {
    let qh = 0, qt = 0;
    queue[qt++] = t; seen[t] = 2;
    while (qh < qt) {
      const c = queue[qh++], cx = c % W, cy = (c / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = cx + DX[k], ny = cy + DY[k];
        if (!m.inside(nx, ny)) continue;
        const n = ny * W + nx;
        if (seen[n] || sol[n] !== 0) continue;
        seen[n] = 2; queue[qt++] = n;
      }
    }
  }
  function biggestUnreached(min: number): number {
    const mark = new Uint8Array(N);
    let best = -1, bestN = min - 1;
    for (let s = 0; s < N; s++) {
      if (seen[s] || mark[s] || sol[s] !== 0) continue;
      let qh = 0, qt = 0, sx = 0, sy = 0;
      queue[qt++] = s; mark[s] = 1;
      while (qh < qt) {
        const c = queue[qh++], cx = c % W, cy = (c / W) | 0;
        sx += cx; sy += cy;
        for (let k = 0; k < 4; k++) {
          const nx = cx + DX[k], ny = cy + DY[k];
          if (!m.inside(nx, ny)) continue;
          const n = ny * W + nx;
          if (mark[n] || seen[n] || sol[n] !== 0) continue;
          mark[n] = 1; queue[qt++] = n;
        }
      }
      if (qt > bestN) {
        // Feld nahe der Mitte der Fläche
        const mx = sx / qt, my = sy / qt;
        let bi = s, bd = 1e9;
        for (let q = 0; q < qt; q++) { const c = queue[q], d = (c % W - mx) ** 2 + (((c / W) | 0) - my) ** 2; if (d < bd) { bd = d; bi = c; } }
        bestN = qt; best = bi;
      }
    }
    return best;
  }
  /** kürzeste Verbindung (mit neuen Treppen) von t zur erreichten Fläche suchen und Treppen setzen */
  function link(t: number): boolean {
    const dist = new Float32Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1), via = new Int32Array(N).fill(-1), code = new Uint8Array(N);
    const heap = new Heap(N);
    dist[t] = 0; heap.push(t, 0);
    let goal = -1;
    while (heap.size) {
      const u = heap.pop(), du = dist[u];
      if (seen[u] === 1) { goal = u; break; }
      const ux = u % W, uy = (u / W) | 0, lu = lv[u];
      for (let k = 0; k < 4; k++) {
        const ex = DX[k], ey = DY[k];
        const bx = ux + ex, by = uy + ey;
        if (!m.inside(bx, by)) continue;
        const b = by * W + bx;
        // ebener Schritt
        if (base[b] === 0 && !st[b] && lv[b] === lu && sol[b] === 0) {
          const nd = du + (isRes(b) ? 6 : 10);
          if (nd < dist[b]) { dist[b] = nd; prev[b] = u; via[b] = -1; heap.push(b, nd); }
          continue;
        }
        // Treppe über b nach c
        const cx = bx + ex, cy = by + ey;
        if (!m.inside(cx, cy) || base[b] !== 0 || base[cx + cy * W] !== 0) continue;
        const c = cy * W + cx;
        let need = 0;
        if (lv[b] === lu + 1 && lv[c] === lv[b]) need = codeOf(ex, ey);
        else if (lv[b] === lu && lv[c] === lu - 1) need = codeOf(-ex, -ey);
        if (!need) continue;
        let cost = 60;
        if (st[b]) { if (st[b] !== need) continue; cost = 20; }
        else if (!stairOk(b, need)) continue;
        if (sol[c] !== 0 || st[c]) continue;
        const nd = du + cost;
        if (nd < dist[c]) { dist[c] = nd; prev[c] = u; via[c] = b; code[c] = need; heap.push(c, nd); }
      }
    }
    if (goal < 0) return false;
    for (let v = goal; v !== t && v >= 0; v = prev[v]) {
      if (via[v] >= 0 && !st[via[v]]) { st[via[v]] = code[v]; widen(via[v], code[v]); }
    }
    return true;
  }
  /** darf auf b eine Treppe mit Richtung `code` liegen? (Wangen dürfen keine festen Punkte zudecken) */
  function stairOk(b: number, code: number): boolean {
    if (protect[b]) return false;
    const bx = b % W, by = (b / W) | 0, d = STAIR_DIR[code];
    for (const s of [1, -1]) {
      const sx = bx + d[1] * s, sy = by + d[0] * s;
      if (!m.inside(sx, sy)) continue;
      const n = sy * W + sx;
      if (st[n] || (protect[n] && sol[n] === 0)) return false;
    }
    // unteres Ende muss begehbar sein
    const lx = bx - d[0], ly = by - d[1];
    if (!m.inside(lx, ly) || sol[ly * W + lx] !== 0 || st[ly * W + lx]) return false;
    return true;
  }
  /** Treppe auf bis zu drei Felder verbreitern */
  function widen(b: number, code: number): void {
    const bx = b % W, by = (b / W) | 0, d = STAIR_DIR[code];
    for (const s of [1, -1]) {
      const x = bx + d[1] * s, y = by + d[0] * s;
      if (!m.inside(x, y)) continue;
      const n = y * W + x;
      const lo = [x - d[0], y - d[1]], hi = [x + d[0], y + d[1]];
      if (!m.inside(lo[0], lo[1]) || !m.inside(hi[0], hi[1])) continue;
      const li = lo[1] * W + lo[0], hiI = hi[1] * W + hi[0];
      if (base[n] || st[n] || lv[n] !== lv[b] || protect[n]) continue;
      if (base[li] || st[li] || sol[li] || lv[li] !== lv[b] - 1 || base[hiI] || st[hiI] || sol[hiI] || lv[hiI] !== lv[b]) continue;
      const ox = x + d[1] * s, oy = y + d[0] * s;
      if (m.inside(ox, oy) && (st[oy * W + ox] || protect[oy * W + ox])) continue;
      st[n] = code;
    }
  }

  function rubble(): void {
    const n = Math.round((prof!.rubble * N) / 140);
    const L = def.layout;
    const kinds = L === 'ruins' ? ['rubble', 'rubble', 'debris', 'collapsed', 'debris', 'pillar']
      : L === 'cave' ? ['rubble', 'debris', 'debris', 'rubble']
      : L === 'crypt' ? ['debris', 'rubble', 'collapsed']
      : L === 'town' ? ['debris']
      : L === 'marsh' ? ['debris']
      : ['rubble', 'debris', 'rubble', 'debris'];
    for (let k = 0; k < n; k++) {
      const x = rng.int(2, W - 3), y = rng.int(2, H - 3), i = y * W + x;
      if (m.solid[i] !== 0 || st[i] || wet(i) || protect[i]) continue;
      const type = rng.pick(kinds);
      if (type === 'pillar') {
        // umgestürzte/abgebrochene Säule: fest, nur abseits der Wege
        if (isRes(i)) continue;
        m.props.push({ type: 'pillar', x: x + 0.5, y: y + 0.5, s: 1, v: 1 + 2 * rng.int(0, 1), rot: 0, solid: 0.45, occl: true });
        m.solid[i] = 1;
        flood2(i);
        continue;
      }
      // eingestürzte Mauern sind begehbar (nicht im Raster), werden aber wie Körper sortiert (solid > 0)
      m.props.push({ type, x: x + rng.range(0.25, 0.75), y: y + rng.range(0.25, 0.75), s: rng.range(0.8, 1.25), v: rng.int(0, 3), rot: 0, solid: type === 'collapsed' ? 0.3 : 0, occl: false });
    }
    // Geröll am Fuß der Kanten (vor sichtbaren Wänden)
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (m.solid[i] !== 0 || st[i] || wet(i)) continue;
      const back = Math.max(lv[i - 1] - lv[i], lv[i - W] - lv[i]);
      if (back <= 0 || st[i - 1] || st[i - W]) continue;
      const h = ((x * 73856093) ^ (y * 19349663) ^ hashStr(def.id)) >>> 0;
      // Kerben (beide hinteren Nachbarn höher) bekommen immer einen Schutthaufen: bricht die Zacken diagonaler Kanten
      const notch = lv[i - 1] > lv[i] && lv[i - W] > lv[i];
      if (!notch && (h % 1000) / 1000 > 0.16 * prof!.rubble + 0.06 * back) continue;
      const o = notch ? 0.22 : 0.3;
      m.props.push({ type: 'rubble', x: x + o + ((h >>> 10) % 40) / 100, y: y + o + ((h >>> 16) % 40) / 100, s: notch ? 1.15 + ((h >>> 20) % 3) / 10 : 0.9 + ((h >>> 20) % 4) / 10, v: h % 4, rot: 0, solid: 0, occl: false });
    }
  }
  /** nach einer festen Säule prüfen, ob noch alles erreichbar ist (sonst Säule wieder weg) */
  function flood2(i: number): void {
    const keep = Uint8Array.from(seen);
    sol.set(m.solid); flood();
    const hard = hardTargets();
    if (hard.some((h) => !seen[h])) { m.solid[i] = 0; m.props.pop(); }
    seen.set(keep);
  }
}

/** kleiner Min-Heap für die Wegsuche */
class Heap {
  private k: Int32Array; private p: Float32Array; size = 0;
  constructor(n: number) { this.k = new Int32Array(n * 8 + 16); this.p = new Float32Array(n * 8 + 16); }
  push(key: number, pri: number): void {
    if (this.size >= this.k.length) return;
    let i = this.size++;
    while (i > 0) { const pa = (i - 1) >> 1; if (this.p[pa] <= pri) break; this.k[i] = this.k[pa]; this.p[i] = this.p[pa]; i = pa; }
    this.k[i] = key; this.p[i] = pri;
  }
  pop(): number {
    const top = this.k[0], lk = this.k[--this.size], lp = this.p[this.size];
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= this.size) break;
      if (c + 1 < this.size && this.p[c + 1] < this.p[c]) c++;
      if (this.p[c] >= lp) break;
      this.k[i] = this.k[c]; this.p[i] = this.p[c]; i = c;
    }
    this.k[i] = lk; this.p[i] = lp;
    return top;
  }
}

/** Glattes Wertrauschen (−1..1), eigene Saat (verändert den Zufall des Generators nicht) */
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
