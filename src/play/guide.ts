/**
 * Wegweiser: sucht das Ziel der verfolgten Quest (auf einer anderen Karte den Ausgang in Richtung des Ziels),
 * den Weg dorthin (höchstens alle 0,5 s neu) und fragt GuideBrain, ob er gerade sichtbar sein soll.
 */
import { GuideBrain, GUIDE, mapRoute, pathLen, tilePath, trimPath, type GuideView } from '../core/route';
import { MAPS, NPCS, QUESTS } from '../data/story';
import { tx } from '../i18n';
import type { Session } from './session';

export class GuideCtl {
  private brain = new GuideBrain();
  private routes = new Map<string, string[] | null>();
  private path: [number, number][] = [];
  private pathKey = '';
  private t = 0;
  private view: GuideView = { alpha: 0, pts: [], tx: 0, ty: 0, label: '', dist: 0 };

  constructor(private s: Session) {}

  private route(from: string, to: string): string[] | null {
    const k = from + '>' + to;
    if (!this.routes.has(k)) this.routes.set(k, mapRoute(MAPS, from, to));
    return this.routes.get(k)!;
  }

  frame(dt: number): GuideView | null {
    const s = this.s, w = s.world, def = s.def, map = s.map;
    if (!w || !def || !map || !w.hero) return null;
    const h = w.hero, mode = s.settings.guide ?? 'auto';
    const qt = mode === 'off' ? null : s.questTarget();
    // Ziel auf dieser Karte bestimmen
    let tx0 = 0, ty0 = 0, label = '', key = '', hops = 0;
    if (qt) {
      if (qt.map === def.id) {
        tx0 = qt.x; ty0 = qt.y; key = qt.map + ':' + qt.x + ',' + qt.y;
        // Person am Ziel (Gesprächsziel oder wer dort zu Hause ist): ihr folgen, ihren Namen zeigen
        let npc = qt.talk ? w.actors.find((a) => a.kind === 'npc' && a.alive && a.npc === qt.talk) : undefined;
        if (!npc) {
          let bd = 2.5;
          for (const a of w.actors) {
            if (a.kind !== 'npc' || !a.alive) continue;
            const d = Math.hypot(a.homeX - qt.x, a.homeY - qt.y);
            if (d < bd) { bd = d; npc = a; }
          }
        }
        if (npc) { tx0 = npc.x; ty0 = npc.y; key = 'npc:' + npc.npc; }
        label = npc && NPCS[npc.npc] ? tx(NPCS[npc.npc].name) : QUESTS[qt.quest] ? tx(QUESTS[qt.quest].name) : '';
      } else {
        const r = this.route(def.id, qt.map);
        const next = r && r.length > 1 ? r[1] : null;
        let bd = Infinity;
        if (next) for (const ex of map.exits) {
          if (ex.to !== next) continue;
          const d = Math.hypot(ex.x - h.x, ex.y - h.y);
          if (d < bd) { bd = d; tx0 = ex.x; ty0 = ex.y; }
        }
        if (next && bd < Infinity) { key = 'exit:' + next; hops = r!.length - 1; label = MAPS[next] ? tx(MAPS[next].name) : next; }
      }
    }
    if (!key) { this.brain.update(dt, null); this.path = []; this.pathKey = ''; return null; }
    // Weg höchstens alle 0,5 s neu suchen (oder sofort bei neuem Ziel)
    this.t -= dt;
    if (this.t <= 0 || key !== this.pathKey) {
      this.t = GUIDE.repath; this.pathKey = key;
      this.path = tilePath(map, h.x, h.y, tx0, ty0) ?? [];
    }
    const pts = trimPath(this.path, h.x, h.y);
    const dist = pts.length > 1 ? pathLen(pts) : Math.hypot(tx0 - h.x, ty0 - h.y);
    // Kampf: angreifende Gegner in der Nähe (Übungspuppen zählen nicht)
    let combat = false;
    for (const a of w.actors) if (a.alive && a.team === 1 && a.aggro && a.def?.ai !== 'dummy' && Math.abs(a.x - h.x) < 12 && Math.abs(a.y - h.y) < 12) { combat = true; break; }
    const blocked = s.mode !== 'play' || !!s.camOverride || !h.alive;
    const alpha = this.brain.update(dt, { mode, stage: qt!.quest + '#' + qt!.stage, target: key, hops, dist, blocked, combat });
    const v = this.view;
    v.alpha = alpha; v.pts = pts; v.tx = tx0; v.ty = ty0; v.label = label; v.dist = dist;
    return v;
  }
}
