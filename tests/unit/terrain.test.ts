import { describe, expect, it } from 'vitest';
import { generate } from '../../src/core/gen';
import { LV, STAIR_DIR, type GameMap } from '../../src/core/map';
import { MAPS, QUESTS } from '../../src/data/story';

/** Breitensuche über begehbare Felder (wie das Wegfeld der KI): 4er-Nachbarschaft, solid 0 */
function reach(m: GameMap, sx: number, sy: number): Uint8Array {
  const W = m.w, seen = new Uint8Array(W * m.h), q: number[] = [];
  const s = Math.floor(sy) * W + Math.floor(sx);
  if (m.solid[s] !== 0) return seen;
  seen[s] = 1; q.push(s);
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % W, y = (c / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!m.inside(nx, ny)) continue;
      const n = ny * W + nx;
      if (seen[n] || m.solid[n] !== 0) continue;
      // nur gleiche Stufe oder über eine Treppe (Kanten sind fest, das prüft den Generator mit)
      if (m.level[n] !== m.level[c] && !m.stair[n] && !m.stair[c]) throw new Error(`${m.id}: Stufensprung ohne Treppe bei ${nx},${ny}`);
      seen[n] = 1; q.push(n);
    }
  }
  return seen;
}
/** Punkt erreichbar: das Feld selbst oder (für Dinge, die man benutzt) ein Feld im Umkreis r */
function near(m: GameMap, seen: Uint8Array, x: number, y: number, r = 0): boolean {
  const R = Math.ceil(r);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    if (i * i + j * j > r * r + 0.01) continue;
    const tx = Math.floor(x) + i, ty = Math.floor(y) + j;
    if (m.inside(tx, ty) && seen[ty * m.w + tx]) return true;
  }
  return false;
}

/** Quest-Ziele je Karte (Stufen mit Ort, „erreiche …“) */
function questSpots(map: string): [number, number][] {
  const out: [number, number][] = [];
  for (const q of Object.values(QUESTS)) for (const st of q.stages) {
    if (st.map === map && st.x !== undefined && st.y !== undefined) out.push([st.x, st.y]);
    const g = st.goal;
    if (g?.reach === map && g.x !== undefined && g.y !== undefined) out.push([g.x, g.y]);
  }
  return out;
}

describe('Gelände: Höhen, Treppen, Erreichbarkeit', () => {
  const ids = Object.keys(MAPS);
  it('alle 17 Karten sind dabei', () => { expect(ids.length).toBe(17); });

  for (const id of ids) {
    it(`${id}: alles Wichtige ist vom Start aus erreichbar`, () => {
      const def = MAPS[id];
      const m = generate(def);
      const start = def.spawns.start ?? Object.values(def.spawns)[0];
      const seen = reach(m, start[0], start[1]);
      const miss: string[] = [];
      for (const [k, s] of Object.entries(def.spawns)) if (!near(m, seen, s[0], s[1])) miss.push(`spawn ${k}`);
      for (const e of def.exits) if (!near(m, seen, e.x, e.y)) miss.push(`exit ${e.to}`);
      for (const n of def.npcs ?? []) if (!near(m, seen, n.x, n.y)) miss.push(`npc ${n.id}`);
      for (const f of def.foes ?? []) if (!near(m, seen, f.x, f.y)) miss.push(`foes ${f.id}@${f.x},${f.y}`);
      for (const a of def.altars ?? []) if (!near(m, seen, a[0], a[1])) miss.push(`altar ${a}`);
      for (const c of def.chests ?? []) if (!near(m, seen, c.x, c.y)) miss.push(`chest ${c.id}`);
      for (const p of def.props ?? []) if (p.use && !near(m, seen, p.x, p.y, 1.6)) miss.push(`prop ${p.type} ${p.use}`);
      for (const [x, y] of questSpots(id)) if (!near(m, seen, x, y, 1.6)) miss.push(`quest ${x},${y}`);
      expect(miss).toEqual([]);
    });
  }

  it('Treppen verbinden genau eine Stufe, Kanten sind fest', () => {
    for (const id of ids) {
      const m = generate(MAPS[id]);
      for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) {
        const i = y * m.w + x, s = m.stair[i];
        if (!s) continue;
        const [dx, dy] = STAIR_DIR[s];
        const lo = (y - dy) * m.w + x - dx, hi = (y + dy) * m.w + x + dx;
        expect(m.solid[i], `${id} ${x},${y}`).toBe(0);
        expect(m.level[lo], `${id} unten ${x},${y}`).toBe(m.level[i] - 1);
        expect(m.level[hi], `${id} oben ${x},${y}`).toBe(m.level[i]);
        // stufenlos: unten = Stufe darunter, oben = eigene Stufe
        expect(m.heightAt(x + 0.5 - dx * 0.5, y + 0.5 - dy * 0.5)).toBeCloseTo((m.level[i] - 1) * LV, 5);
        expect(m.heightAt(x + 0.5 + dx * 0.499, y + 0.5 + dy * 0.499)).toBeCloseTo(m.level[i] * LV, 2);
      }
    }
  });

  it('gleiche Saat, gleiches Gelände', () => {
    for (const id of ['sturmklippen', 'salzminen', 'grauhafen', 'sternenruinen']) {
      const a = generate(MAPS[id]), b = generate(MAPS[id]);
      expect(Buffer.from(a.level).equals(Buffer.from(b.level))).toBe(true);
      expect(Buffer.from(a.stair).equals(Buffer.from(b.stair))).toBe(true);
      expect(Buffer.from(a.solid).equals(Buffer.from(b.solid))).toBe(true);
      expect(a.props.length).toBe(b.props.length);
    }
  });

  it('Karten mit Gelände haben Stufen und Treppen, flache bleiben flach', () => {
    const stats: Record<string, { up: number; stairs: number; rock: number }> = {};
    for (const id of ids) {
      const m = generate(MAPS[id]);
      let up = 0, stairs = 0, rock = 0;
      for (let i = 0; i < m.level.length; i++) { if (m.level[i] && m.solid[i] === 0) up++; if (m.stair[i]) stairs++; if (m.level[i] >= 3) rock++; }
      stats[id] = { up, stairs, rock };
    }
    for (const id of ['sturmklippen', 'frostpass', 'salzminen', 'sternenruinen', 'rabenhoehen', 'narbe', 'aschenwueste']) {
      expect(stats[id].up, id).toBeGreaterThan(40);
      expect(stats[id].stairs, id).toBeGreaterThan(1);
    }
    for (const id of ['grauhafen_yard', 'thron', 'weidenmoor']) expect(stats[id].up + stats[id].stairs, id).toBe(0);
  });
});
