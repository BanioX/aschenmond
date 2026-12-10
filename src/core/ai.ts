/**
 * KI für Gegner, Begleiter und Beschwörungen. Bauarten (FoeDef.ai): Nahkampf, Fernkampf, Zauberer, Schwarm,
 * Schildträger, Koloss, Plänkler, Beschwörer, Flieger, Turm, Übungspuppe, Boss (mit Phasen).
 * Höchstens FOE_TOKENS Gegner greifen den Helden gleichzeitig im Nahkampf an; die anderen kreisen.
 */
import type { Actor } from './actor';
import { T_BOSS } from './actor';
import { angDiff, turnTo } from './math';
import { FOE_TOKENS, type Brain, type World } from './world';
import type { FoeAttack } from './types';

const tmp = { x: 0, y: 0 };

export class AiBrain implements Brain {
  think(w: World, a: Actor, dt: number): void {
    if (a.kind === 'npc' || !a.def) return;
    a.aiT -= dt;
    if (a.team === 0) return this.ally(w, a, dt);
    this.foe(w, a, dt);
  }

  // ---------------------------------------------------------------------------------------------
  private foe(w: World, a: Actor, dt: number): void {
    const def = a.def!;
    const hero = w.hero;
    // Ziel: Held oder nächster Verbündeter (Begleiter, Beschwörung), wenn der näher ist
    let t: Actor | null = hero && hero.alive ? hero : null;
    if (a.aiT <= 0) {
      a.aiT = 0.4 + w.rng.next() * 0.3;
      let best = t ? Math.hypot(t.x - a.x, t.y - a.y) : 1e9;
      for (const o of w.actors) {
        if (!o.alive || o.team !== 0 || o.kind === 'hero' || o.kind === 'npc') continue;
        const d = Math.hypot(o.x - a.x, o.y - a.y) + (o.kind === 'summon' && o.def?.id === 'sum_mirror' ? -6 : 1.5);
        if (d < best) { best = d; t = o; }
      }
      a.target = t;
      if (!a.aggro && t && best < (def.rank === 'minion' ? 9 : 11) && w.map.los(a.x, a.y, t.x, t.y)) a.aggro = true;
      if (!a.aggro && a.hp < a.hpMax) a.aggro = true;
    }
    t = a.target && a.target.alive ? a.target : t;
    if (w.peaceful || !t) { a.vx = a.vy = 0; this.idleAnim(a); return; }
    if (def.ai === 'dummy') { a.vx = a.vy = 0; if (a.free && !a.atk && def.attacks.length && Math.hypot(t.x - a.x, t.y - a.y) < 3) this.tryAttack(w, a, t, true); if (!a.atk) this.idleAnim(a); a.face = turnTo(a.face, Math.atan2(t.y - a.y, t.x - a.x), 3 * dt); return; }
    if (!a.aggro) { a.vx = a.vy = 0; this.idleAnim(a); return; }
    if (!a.free) { a.vx = a.vy = 0; return; }
    // Boss-Phasen
    if (def.phases) {
      const ratio = a.hp / a.hpMax;
      let ph = 0;
      for (let i = 0; i < def.phases.length; i++) if (ratio <= def.phases[i].below) ph = i;
      if (ph !== a.phase) {
        a.phase = ph;
        const P = def.phases[ph];
        w.events.push({ type: 'bossPhase', id: def.id, n: ph, x: a.x, y: a.y });
        w.fx.push('flash', a.x, a.y, 0, 0, 0.5, def.color ?? '#ffffff');
        w.fx.push('shake', a.x, a.y, 0, 0, 0.6);
        if (P.line) w.fx.push('text', a.x, a.y, 3, 0, 0, '#ffd0a0', 'line:' + P.line);
        if (P.summon) for (let i = 0; i < 3; i++) { const ang = i * 2.1; const s = w.spawn(P.summon, a.x + Math.cos(ang) * 2, a.y + Math.sin(ang) * 2); s.aggro = true; }
        a.atk = null; a.stagger = 0.6; a.state = 'stagger';
        return;
      }
    }
    const dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy);
    const toT = Math.atan2(dy, dx);
    if (a.atk) {
      // während der Ankündigung dem Ziel nachdrehen, danach festgelegt
      a.vx = a.vy = 0;
      if (a.atkPhase === 0) { a.face = turnTo(a.face, toT, (a.traits & T_BOSS ? 2.2 : 4) * dt); a.atkX = a.x + Math.cos(a.face) * Math.max(1, d); a.atkY = a.y + Math.sin(a.face) * Math.max(1, d); if (a.atk.kind === 'leap' || a.atk.kind === 'rain' || a.atk.kind === 'nova') { a.atkX = t.x; a.atkY = t.y; } }
      return;
    }
    const ai = def.ai;
    const ranged = ai === 'ranged' || ai === 'caster' || ai === 'summoner' || ai === 'turret';
    // Angriff wählen
    if (this.tryAttack(w, a, t, false)) return;
    // Bewegung
    let want = 0; // 0 = hin, 1 = weg, 2 = kreisen, 3 = stehen
    const reach = this.meleeReach(def.attacks);
    if (ai === 'turret') want = 3;
    else if (ranged) want = d < 4 ? 1 : d > 8 ? 0 : 2;
    else if (ai === 'skirmish' || ai === 'flyer') want = a.aiMode > 0 ? 1 : 0;
    else {
      const busy = this.attackersOn(w, t);
      if (d < 3.6 && busy >= FOE_TOKENS && !(a.traits & T_BOSS) && def.ai !== 'swarm') want = 2;
      else want = d > reach * 0.85 ? 0 : 3;
    }
    if (a.aiMode > 0) a.aiMode -= dt;
    let mx = 0, my = 0;
    if (want === 0) {
      if (w.map.los(a.x, a.y, t.x, t.y) || a.fly) { mx = dx / d; my = dy / d; }
      else if (t === w.hero && w.map.flowDir(a.x, a.y, tmp)) { mx = tmp.x; my = tmp.y; }
      else { mx = dx / d; my = dy / d; }
    } else if (want === 1) { mx = -dx / d; my = -dy / d; mx += (-dy / d) * 0.5 * a.strafe; my += (dx / d) * 0.5 * a.strafe; }
    else if (want === 2) {
      const ring = ranged ? 6 : 3;
      const radial = (d - ring) * 0.6;
      mx = (-dy / d) * a.strafe + (dx / d) * radial; my = (dx / d) * a.strafe + (dy / d) * radial;
      if (w.rng.next() < dt * 0.4) a.strafe *= -1;
    }
    const l = Math.hypot(mx, my);
    const sp = a.speed * (want === 2 ? 0.55 : want === 1 ? 0.8 : 1);
    if (l > 0.01) { a.vx = (mx / l) * sp; a.vy = (my / l) * sp; a.face = turnTo(a.face, want === 0 ? Math.atan2(my, mx) : toT, 6 * dt); a.setAnim('walk', Math.max(0.4, 2.4 / Math.max(1, a.speed)), true); }
    else { a.vx = a.vy = 0; a.face = turnTo(a.face, toT, (def.traits?.includes('guardFront') ? 1.4 : 5) * dt); this.idleAnim(a); }
  }
  private idleAnim(a: Actor): void { if (!a.atk && !a.act) a.setAnim('idle', 1.4, true); }
  private meleeReach(atks: FoeAttack[]): number {
    let r = 0;
    for (const k of atks) if (k.kind === 'melee' || k.kind === 'cone') r = Math.max(r, k.reach ?? 1.6);
    return r || 1.6;
  }
  private attackersOn(w: World, t: Actor): number {
    let n = 0;
    for (const o of w.actors) if (o.alive && o.team === 1 && o.atk && (o.atk.kind === 'melee' || o.atk.kind === 'cone') && o.target === t) n++;
    return n;
  }
  /** Passenden Angriff wählen und beginnen */
  private tryAttack(w: World, a: Actor, t: Actor, dummy: boolean): boolean {
    const def = a.def!;
    const d = Math.hypot(t.x - a.x, t.y - a.y);
    let list = def.attacks;
    if (def.phases) { const ph = def.phases[Math.min(a.phase, def.phases.length - 1)]; list = def.attacks.filter((k) => ph.attacks.includes(k.id)); }
    let total = 0;
    const ok: FoeAttack[] = [];
    for (const k of list) {
      if ((a.cds[k.id] ?? 0) > 0) continue;
      if (a.has('silence') && (k.kind === 'cast' || k.kind === 'beam' || k.kind === 'heal' || k.kind === 'summon' || k.kind === 'counter')) continue;
      const mn = k.min ?? 0;
      const mx = k.max ?? (k.kind === 'melee' || k.kind === 'cone' ? (k.reach ?? 1.6) + t.r : k.kind === 'charge' ? 9 : k.kind === 'leap' ? 7 : k.kind === 'nova' ? (k.radius ?? 2.5) * 0.9 : 11);
      if (d < mn || d > mx) continue;
      if ((k.kind === 'shot' || k.kind === 'cast' || k.kind === 'beam') && !w.map.los(a.x, a.y, t.x, t.y)) continue;
      if (k.kind === 'heal' && !w.actors.some((o) => o.alive && o.team === a.team && o.hp < o.hpMax * 0.6 && Math.hypot(o.x - a.x, o.y - a.y) < (k.radius ?? 5))) continue;
      if (k.kind === 'counter' && !w.proj.some((p) => p.on && p.team === 0 && p.magic && Math.hypot(p.x - a.x, p.y - a.y) < 5)) continue;
      ok.push(k); total += k.weight ?? 1;
    }
    if (!ok.length) return false;
    // Nahkampf-Plätze begrenzen
    if (!(a.traits & T_BOSS) && !dummy && def.ai !== 'swarm' && t === w.hero && ok.every((k) => k.kind === 'melee' || k.kind === 'cone') && this.attackersOn(w, t) >= FOE_TOKENS) return false;
    // nicht sofort nach dem Aggro zuschlagen
    if (a.aiMode < -50) return false;
    let r = w.rng.next() * total;
    let pick = ok[0];
    for (const k of ok) { r -= k.weight ?? 1; if (r <= 0) { pick = k; break; } }
    a.face = Math.atan2(t.y - a.y, t.x - a.x);
    w.startAttack(a, pick, t.x, t.y);
    a.vx = a.vy = 0;
    if (def.ai === 'skirmish' || def.ai === 'flyer') a.aiMode = 1.4;
    if (angDiff(a.face, Math.atan2(t.y - a.y, t.x - a.x)) > 3) a.face += 0;
    return true;
  }

  // ---------------------------------------------------------------------------------------------
  /** Begleiter und Beschwörungen: Befehle folgen/angreifen/halten/zurückziehen/Fähigkeit */
  private ally(w: World, a: Actor, dt: number): void {
    const def = a.def!;
    const hero = w.hero;
    const lead = a.owner && a.owner.alive ? a.owner : hero;
    if (!a.free) { a.vx = a.vy = 0; return; }
    if (a.atk) { a.vx = a.vy = 0; return; }
    const order = a.kind === 'summon' ? 'attack' : a.order;
    // Ziel suchen
    if (a.aiT <= 0) {
      a.aiT = 0.35;
      const range = order === 'attack' ? 12 : order === 'hold' ? 4 : 7;
      const cx = order === 'hold' ? a.homeX : lead.x, cy = order === 'hold' ? a.homeY : lead.y;
      let best: Actor | null = null, bd = 1e9;
      const ht = (w.heroCtl as unknown as { autoTarget?: Actor | null })?.autoTarget;
      for (const o of w.actors) {
        if (!o.alive || o.team !== 1 || o.kind === 'npc') continue;
        const dl = Math.hypot(o.x - cx, o.y - cy);
        if (dl > range) continue;
        const d = Math.hypot(o.x - a.x, o.y - a.y) - (o === ht ? 3 : 0);
        if (d < bd) { bd = d; best = o; }
      }
      a.target = order === 'retreat' ? null : best;
    }
    const t = a.target && a.target.alive ? a.target : null;
    // Fähigkeit auf Befehl
    if (a.aiMode >= 9 && def.attacks.length) {
      const sp = def.attacks.find((k) => k.id.endsWith('_special')) ?? def.attacks[def.attacks.length - 1];
      const tg = t ?? lead;
      a.aiMode = 0;
      w.startAttack(a, sp, tg.x, tg.y);
      return;
    }
    if (t && order !== 'retreat') {
      if (this.tryAttackAlly(w, a, t)) return;
      const d = Math.hypot(t.x - a.x, t.y - a.y);
      const ranged = def.ai === 'ranged' || def.ai === 'caster' || def.ai === 'turret';
      const want = ranged ? (d < 3.5 ? -1 : d > 7 ? 1 : 0) : d > this.meleeReach(def.attacks) * 0.85 ? 1 : 0;
      if (def.ai === 'turret' || order === 'hold' && Math.hypot(a.x - a.homeX, a.y - a.homeY) > 1.5) { this.moveTo(w, a, a.homeX, a.homeY, dt); return; }
      if (want !== 0) { const dx = (t.x - a.x) * want, dy = (t.y - a.y) * want, l = Math.hypot(dx, dy) || 1; a.vx = (dx / l) * a.speed; a.vy = (dy / l) * a.speed; a.face = turnTo(a.face, Math.atan2(t.y - a.y, t.x - a.x), 8 * dt); a.setAnim('walk', 2.4 / a.speed, true); }
      else { a.vx = a.vy = 0; a.face = turnTo(a.face, Math.atan2(t.y - a.y, t.x - a.x), 8 * dt); this.idleAnim(a); }
      return;
    }
    // folgen / zurückziehen / halten
    if (order === 'hold') { this.moveTo(w, a, a.homeX, a.homeY, dt); return; }
    const behind = order === 'retreat' ? 3.5 : 2.2;
    const tx = lead.x - Math.cos(lead.face) * behind + Math.cos(lead.face + 1.57) * (a.id % 2 ? 1.2 : -1.2);
    const ty = lead.y - Math.sin(lead.face) * behind + Math.sin(lead.face + 1.57) * (a.id % 2 ? 1.2 : -1.2);
    this.moveTo(w, a, tx, ty, dt);
    // weit weg: aufholen (Teleport außerhalb der Sicht)
    if (Math.hypot(lead.x - a.x, lead.y - a.y) > 18 && a.kind === 'ally') { a.x = lead.x - Math.cos(lead.face) * 2; a.y = lead.y - Math.sin(lead.face) * 2; if (!w.map.free(a.x, a.y, a.r)) { a.x = lead.x; a.y = lead.y; } }
  }
  private moveTo(w: World, a: Actor, x: number, y: number, dt: number): void {
    const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
    if (d < 0.6) { a.vx = a.vy = 0; this.idleAnim(a); return; }
    const sp = a.speed * (d > 4 ? 1.25 : 1);
    a.vx = (dx / d) * sp; a.vy = (dy / d) * sp;
    a.face = turnTo(a.face, Math.atan2(dy, dx), 8 * dt);
    a.setAnim('walk', 2.4 / a.speed, true);
    void w;
  }
  private tryAttackAlly(w: World, a: Actor, t: Actor): boolean {
    const d = Math.hypot(t.x - a.x, t.y - a.y);
    for (const k of a.def!.attacks) {
      if ((a.cds[k.id] ?? 0) > 0 || k.id.endsWith('_special')) continue;
      const mx = k.max ?? (k.kind === 'melee' || k.kind === 'cone' ? (k.reach ?? 1.6) + t.r : k.kind === 'nova' ? (k.radius ?? 2) : 10);
      if (d < (k.min ?? 0) || d > mx) continue;
      if (k.kind === 'heal' && !w.actors.some((o) => o.alive && o.team === 0 && o.hp < o.hpMax * 0.55 && Math.hypot(o.x - a.x, o.y - a.y) < (k.radius ?? 5))) continue;
      if ((k.kind === 'shot' || k.kind === 'cast') && !w.map.los(a.x, a.y, t.x, t.y)) continue;
      a.face = Math.atan2(t.y - a.y, t.x - a.x);
      w.startAttack(a, k, t.x, t.y);
      return true;
    }
    return false;
  }
}
