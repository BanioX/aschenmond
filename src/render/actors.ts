/**
 * Figuren-Ebene: je Akteur ein Sprite (gebackene Puppe), Schatten, Waffen/Schild des Helden als Auflage,
 * Treffer-Blitz, Lebensbalken für Gegner, Namen für Personen, Elite-Leuchten.
 */
import Phaser from 'phaser';
import type { Actor } from '../core/actor';
import { T_BOSS } from '../core/actor';
import { dir8, isoX, isoY, PPU } from '../core/math';
import { DIR_SRC, type FrameMeta, type SheetSet } from './bake';
import { shieldArt, weaponArt } from './weapons';
import type { ShieldLook, WeaponLook } from '../art/rig';

export interface Gear { r: WeaponLook | null; l: WeaponLook | null; shield: ShieldLook | null; }

/** Ersatz-Animationen, wenn ein Satz eine Animation nicht hat */
const FALLBACK: Record<string, string[]> = {
  atk: ['tap', 'heavy'], atk2: ['thrust', 'heavy', 'atk'], special: ['spin', 'heavy', 'atk2', 'atk'], cast: ['cast', 'atk2', 'atk'],
  tap: ['atk'], thrust: ['atk2', 'atk'], side_r: ['tap', 'atk'], side_l: ['tap', 'atk'], spin: ['special', 'atk2', 'atk'], heavy: ['atk2', 'atk'],
  counter: ['thrust', 'atk2'], bash: ['tap', 'atk'], shoot: ['cast', 'atk'], draw: ['charge', 'idle'], charge: ['idle'], gather: ['charge', 'idle'],
  selfcast: ['cast', 'idle'], summon: ['cast', 'idle'], block: ['guard', 'idle'], guard: ['idle'], parry: ['block', 'tap', 'idle'],
  roll: ['walk'], hit: ['stagger', 'idle'], stagger: ['hit', 'idle'], die: ['hit'], transform: ['cast', 'idle'], talk: ['idle'], kneel: ['idle'], walk: ['idle'],
};

interface View {
  a: Actor; spr: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Image;
  wr: Phaser.GameObjects.Image | null; wl: Phaser.GameObjects.Image | null; sh: Phaser.GameObjects.Image | null;
  bar: Phaser.GameObjects.Rectangle | null; barBg: Phaser.GameObjects.Rectangle | null;
  glow: Phaser.GameObjects.Image | null; label: Phaser.GameObjects.Text | null;
  set: string; seen: number; gearKey: string; scale: number;
}

export class ActorLayer {
  private views = new Map<number, View>();
  private frame = 0;
  /** Bildschirm-Position des Helden (für Verdecken/Licht) */
  heroSX = 0; heroSY = 0;
  /** Gelände (Bodenhöhe, Sortier-Schlüssel); null = flach */
  ground: { heightAt(x: number, y: number): number; depthKey(x: number, y: number): number; levelAt(x: number, y: number): number } | null = null;
  constructor(private sc: Phaser.Scene, private sets: (key: string) => { set: SheetSet; scale: number } | null) {}

  clear(): void { for (const v of this.views.values()) this.kill(v); this.views.clear(); }
  private kill(v: View): void { v.spr.destroy(); v.shadow.destroy(); v.wr?.destroy(); v.wl?.destroy(); v.sh?.destroy(); v.bar?.destroy(); v.barBg?.destroy(); v.glow?.destroy(); v.label?.destroy(); }

  private make(a: Actor): View {
    const s = this.sc;
    const v: View = {
      a, spr: s.add.sprite(0, 0, '__WHITE').setOrigin(0, 0), shadow: s.add.image(0, 0, 'shadow').setDepth(2),
      wr: null, wl: null, sh: null, bar: null, barBg: null, glow: null, label: null, set: '', seen: 0, gearKey: '', scale: 1,
    };
    if (a.kind === 'foe' && a.def && a.def.rank !== 'minion') {
      v.glow = s.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setTint(Phaser.Display.Color.HexStringToColor(a.def.color ?? (a.def.rank === 'elite' ? '#ffb060' : '#ff5040')).color);
    }
    return v;
  }

  /** NPC-Namen anzeigen */
  setLabel(a: Actor, text: string): void {
    const v = this.views.get(a.id); if (!v) return;
    if (!v.label) v.label = this.sc.add.text(0, 0, text, { fontFamily: 'Georgia, serif', fontSize: '11px', color: '#f0e0c0', stroke: '#140c0c', strokeThickness: 3 }).setOrigin(0.5, 1).setResolution(2);
    else v.label.setText(text);
  }

  update(actors: Actor[], heroGear: Gear, heroId: number, showBars: boolean): void {
    this.frame++;
    for (const a of actors) {
      let v = this.views.get(a.id);
      if (!v) { v = this.make(a); this.views.set(a.id, v); }
      v.seen = this.frame;
      this.draw(v, a, a.id === heroId ? heroGear : null, showBars);
    }
    for (const [id, v] of this.views) if (v.seen !== this.frame) { this.kill(v); this.views.delete(id); }
  }

  private pickAnim(set: SheetSet, want: string): string {
    if (set.anims[want]) return want;
    for (const f of FALLBACK[want] ?? []) if (set.anims[f]) return f;
    return set.anims.idle ? 'idle' : Object.keys(set.anims)[0];
  }

  private draw(v: View, a: Actor, gear: Gear | null, showBars: boolean): void {
    const key = a.set;
    const entry = this.sets(key);
    const gz = this.ground ? this.ground.heightAt(a.x, a.y) : 0;
    const sx = isoX(a.x, a.y), sy = isoY(a.x, a.y, gz + a.z + (a.fly ? 0.9 + Math.sin(a.animT * 4) * 0.08 : 0));
    const depth = 1000 + (this.ground ? this.ground.depthKey(a.x, a.y) : a.x + a.y) * 10;
    if (a.kind === 'hero') { this.heroSX = sx; this.heroSY = sy; }
    const fade = a.alive ? 1 : Math.max(0, 1 - Math.max(0, a.deadT - 1.4) / 1);
    v.shadow.setPosition(isoX(a.x, a.y), isoY(a.x, a.y, gz)).setDepth(this.ground && this.ground.levelAt(a.x, a.y) > 0 ? depth - 0.03 : 2).setScale(a.r * 2.2 * (entry?.scale ?? 1) * (a.fly ? 0.7 : 1)).setAlpha(0.8 * fade);
    if (!entry) { v.spr.setVisible(false); return; }
    const set = entry.set;
    const an = this.pickAnim(set, a.anim);
    const A = set.anims[an];
    const t = a.animLen > 0 ? a.animT / a.animLen : 0;
    const f = A.loop ? Math.floor(t * A.n) % A.n : Math.min(A.n - 1, Math.floor(t * A.n));
    const k = dir8(a.face);
    const [src, flip] = DIR_SRC[k];
    const m: FrameMeta | undefined = A.dirs[src][Math.max(0, f)];
    if (!m) return;
    v.spr.setVisible(true).setTexture(m.tex, m.frame).setFlipX(flip);
    v.spr.setOrigin(flip ? 1 - m.ox / m.w : m.ox / m.w, m.oy / m.h);
    v.spr.setPosition(sx, sy).setDepth(depth).setAlpha(fade * (a.ghost ? 0.7 : 1) * (a.has('ward') ? 0.95 : 1));
    // Treffer-Blitz, Status-Farben
    if (a.flash > 0) v.spr.setTintFill(0xffffff);
    else if (a.has('freeze')) v.spr.setTint(0x9fd8ff);
    else if (a.has('burn')) v.spr.setTint(0xffc0a0);
    else if (a.has('poison')) v.spr.setTint(0xb0e090);
    else if (a.has('curse') || a.has('vulnerable')) v.spr.setTint(0xd0a0ff);
    else if (a.has('stoneskin')) v.spr.setTint(0xc8b8a0);
    else if (a.iframes > 0 && a.kind === 'hero') v.spr.setTint(0xd0d8ff);
    else v.spr.clearTint();
    if (v.glow) {
      v.glow.setVisible(a.alive).setPosition(sx, sy - 22 * entry.scale).setDepth(depth - 0.02).setScale(entry.scale * (a.def?.rank === 'boss' || a.def?.rank === 'final' ? 1.6 : 0.9) * (1 + Math.sin(a.animT * 3) * 0.06));
    }
    // Waffen-Auflage (Held)
    if (gear) this.drawGear(v, a, m, flip, sx, sy, depth, gear, entry.scale);
    else if (v.wr || v.wl || v.sh) { v.wr?.setVisible(false); v.wl?.setVisible(false); v.sh?.setVisible(false); }
    // Lebensbalken
    const wantBar = showBars && a.alive && a.kind === 'foe' && (a.hp < a.hpMax || a.aggro) && !(a.traits & T_BOSS && (a.def?.rank === 'boss' || a.def?.rank === 'final'));
    if (wantBar) {
      if (!v.bar) { v.barBg = this.sc.add.rectangle(0, 0, 26, 3, 0x140c0c).setOrigin(0, 0.5); v.bar = this.sc.add.rectangle(0, 0, 24, 1.5, 0xc83a32).setOrigin(0, 0.5); }
      const top = sy - m.oy - 4;
      const W = Math.max(18, Math.min(60, a.hpMax / 6));
      v.barBg!.setVisible(true).setPosition(sx - W / 2 - 1, top).setSize(W + 2, 4).setDepth(5000);
      v.bar.setVisible(true).setPosition(sx - W / 2, top).setSize(W * Math.max(0, a.hp / a.hpMax), 2).setDepth(5001).setFillStyle(a.def?.rank === 'elite' || a.def?.rank === 'mini' ? 0xe0a030 : 0xc83a32);
    } else if (v.bar) { v.bar.setVisible(false); v.barBg!.setVisible(false); }
    if (v.label) v.label.setPosition(sx, sy - m.oy - 4).setDepth(5002).setVisible(a.alive);
  }

  private drawGear(v: View, a: Actor, m: FrameMeta, flip: boolean, sx: number, sy: number, depth: number, gear: Gear, scale: number): void {
    const s = this.sc;
    const key = `${gear.r?.kind}|${gear.r?.c}|${gear.r?.glow}|${gear.l?.kind}|${gear.l?.c}|${gear.shield?.kind}|${gear.shield?.c}`;
    if (key !== v.gearKey) {
      v.gearKey = key;
      v.wr?.destroy(); v.wl?.destroy(); v.sh?.destroy(); v.wr = v.wl = v.sh = null;
      const tex = (art: { c: HTMLCanvasElement; gx: number; gy: number }, id: string) => {
        if (!s.textures.exists(id)) s.textures.addCanvas(id, art.c);
        return s.add.image(0, 0, id).setOrigin(art.gx / art.c.width, art.gy / art.c.height);
      };
      if (gear.r) v.wr = tex(weaponArt(gear.r), 'wpn|' + key + '|r');
      if (gear.l) v.wl = tex(weaponArt(gear.l), 'wpn|' + key + '|l');
      if (gear.shield) v.sh = tex(shieldArt(gear.shield), 'wpn|' + key + '|s');
    }
    const hv = m.held;
    const place = (img: Phaser.GameObjects.Image | null, i: number, isShield: boolean) => {
      if (!img) return;
      if (!hv || hv[i * 6 + 5] === -1 || !a.alive && a.deadT > 0.5) { img.setVisible(false); return; }
      const fx = flip ? -1 : 1;
      const hx = hv[i * 6] * fx * scale, hy = hv[i * 6 + 1] * scale;
      const dx = hv[i * 6 + 2] * fx, dy = hv[i * 6 + 3], dz = hv[i * 6 + 4];
      const front = hv[i * 6 + 5] > -0.02;
      img.setVisible(true).setPosition(sx + hx, sy + hy).setDepth(depth + (front ? 0.05 : -0.05)).setAlpha(v.spr.alpha);
      if (isShield) {
        // Schild schaut in Blickrichtung: von vorne breit, von der Seite schmal
        const face = Math.abs(Math.cos(a.face - Math.PI / 4 - Math.PI / 2));
        img.setRotation(0).setScale((0.35 + 0.65 * face) * scale, scale).setDepth(depth + (front ? 0.06 : -0.06));
      } else {
        const len = Math.hypot(dx, dy);
        img.setRotation(Math.atan2(dy, dx)).setScale(Math.max(0.15, len / PPU) * scale, scale);
        void dz;
      }
    };
    place(v.wr, 0, false);
    if (gear.shield) { place(v.sh, 1, true); v.wl?.setVisible(false); } else place(v.wl, 1, false);
  }
}
