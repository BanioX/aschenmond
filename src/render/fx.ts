/**
 * Effekte: Partikel (eigener Pool, keine Zuweisungen im Lauf), Schadenszahlen, Kampftexte, Ankündigungen
 * am Boden (gelb parierbar, rot ausweichen), Geschosse, Zonen, Schwungbögen, kurzlebige Lichter.
 * Liest die Effekt-Ereignisse der Welt (FxRing) und spielt dazu die Klänge ab.
 */
import Phaser from 'phaser';
import type { Fx, World } from '../core/world';
import { isoX, isoY, PPU, worldAngleToScreen } from '../core/math';
import { ELEMENTS, STATUSES } from '../data/elements';
import type { Elem } from '../core/types';
import { audio } from '../audio/audio';
import type { Sfx } from '../audio/api';
import { t, tx } from '../i18n';
import { BOSS_LINES } from '../data/foes';

const ELS: readonly string[] = ['fire', 'ice', 'storm', 'earth', 'wind', 'poison', 'light', 'shadow'];
const PHYS = '#f0e6d0';
const hex = (c: string): number => Phaser.Display.Color.HexStringToColor(c).color;
export function colorOf(c: string, cb = false): string {
  if (!c) return PHYS;
  if (c[0] === '#') return c;
  if (ELS.includes(c)) { const e = ELEMENTS[c as Elem]; return cb ? e.cb : e.color; }
  if (c === 'rune') return '#9fb8ff';
  if (c === 'magic') return '#b8a0ff';
  return PHYS;
}

interface P {
  on: boolean; img: Phaser.GameObjects.Image;
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  life: number; max: number; s0: number; s1: number; a0: number; g: number; drag: number; spin: number; screen: boolean;
}
export interface TempLight { x: number; y: number; r: number; c: number; life: number; max: number; i: number; }

export class FxLayer {
  private ps: P[] = [];
  private pi = 0;
  private nums: { t: Phaser.GameObjects.BitmapText; x: number; y: number; z: number; vx: number; life: number }[] = [];
  private texts: { t: Phaser.GameObjects.Text; x: number; y: number; z: number; life: number }[] = [];
  private projImg: Phaser.GameObjects.Image[] = [];
  private projGlow: Phaser.GameObjects.Image[] = [];
  private zoneImg: Phaser.GameObjects.Image[] = [];
  private zoneGlow: Phaser.GameObjects.Image[] = [];
  private tele: Phaser.GameObjects.Graphics;
  private slashes: { img: Phaser.GameObjects.Image; life: number; max: number }[] = [];
  readonly lights: TempLight[] = [];
  shake = 0;
  flash = 0; flashColor = 0xffffff;
  /** Einstellungen */
  numbersOn = true; reduceFlash = false; cb = false; shakeMul = 1;
  /** Gelände (Bodenhöhe, Sortier-Schlüssel); null = flach */
  ground: { heightAt(x: number, y: number): number; depthKey(x: number, y: number): number; levelAt(x: number, y: number): number } | null = null;
  private gz(x: number, y: number): number { return this.ground ? this.ground.heightAt(x, y) : 0; }
  private dk(x: number, y: number): number { return this.ground ? this.ground.depthKey(x, y) : x + y; }
  /** Ankündigungen auf erhöhtem Boden (über dem Gelände) */
  private teleHi: Phaser.GameObjects.Graphics;

  constructor(sc: Phaser.Scene) {
    for (let i = 0; i < 900; i++) {
      const img = sc.add.image(0, 0, 'glow').setVisible(false);
      this.ps.push({ on: false, img, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, s0: 1, s1: 0, a0: 1, g: 0, drag: 0, spin: 0, screen: false });
    }
    for (let i = 0; i < 48; i++) this.nums.push({ t: sc.add.bitmapText(0, 0, 'digits', '', 14).setOrigin(0.5).setVisible(false).setDepth(6000), x: 0, y: 0, z: 0, vx: 0, life: 0 });
    for (let i = 0; i < 10; i++) this.texts.push({ t: sc.add.text(0, 0, '', { fontFamily: 'Georgia, serif', fontSize: '13px', color: '#ffffff', stroke: '#140c0c', strokeThickness: 3, fontStyle: 'bold' }).setOrigin(0.5).setResolution(2).setVisible(false).setDepth(6001), x: 0, y: 0, z: 0, life: 0 });
    for (let i = 0; i < 400; i++) {
      this.projImg.push(sc.add.image(0, 0, 'p_orb').setVisible(false));
      this.projGlow.push(sc.add.image(0, 0, 'glow').setVisible(false).setBlendMode(Phaser.BlendModes.ADD));
    }
    for (let i = 0; i < 64; i++) {
      this.zoneImg.push(sc.add.image(0, 0, 'circle').setVisible(false).setDepth(3).setBlendMode(Phaser.BlendModes.ADD));
      this.zoneGlow.push(sc.add.image(0, 0, 'disc').setVisible(false).setDepth(2.5));
    }
    this.tele = sc.add.graphics().setDepth(2.8);
    this.teleHi = sc.add.graphics().setDepth(4990);
    for (let i = 0; i < 16; i++) this.slashes.push({ img: sc.add.image(0, 0, 'slash').setVisible(false).setBlendMode(Phaser.BlendModes.ADD), life: 0, max: 0.2 });
  }

  clear(): void {
    for (const p of this.ps) { p.on = false; p.img.setVisible(false); }
    for (const n of this.nums) { n.life = 0; n.t.setVisible(false); }
    for (const x of this.texts) { x.life = 0; x.t.setVisible(false); }
    this.lights.length = 0;
  }

  // ---------------------------------------------------------------- Partikel
  emit(tex: string, x: number, y: number, z: number, o: { vx?: number; vy?: number; vz?: number; life?: number; s0?: number; s1?: number; a?: number; g?: number; drag?: number; c?: number; add?: boolean; spin?: number; rot?: number }): void {
    let p: P | null = null;
    for (let k = 0; k < 16; k++) { const q = this.ps[this.pi]; this.pi = (this.pi + 1) % this.ps.length; if (!q.on) { p = q; break; } }
    if (!p) { p = this.ps[this.pi]; this.pi = (this.pi + 1) % this.ps.length; }
    p.on = true; p.x = x; p.y = y; p.z = z; p.vx = o.vx ?? 0; p.vy = o.vy ?? 0; p.vz = o.vz ?? 0;
    p.life = p.max = o.life ?? 0.6; p.s0 = o.s0 ?? 1; p.s1 = o.s1 ?? 0; p.a0 = o.a ?? 1; p.g = o.g ?? 0; p.drag = o.drag ?? 0; p.spin = o.spin ?? 0; p.screen = false;
    p.img.setTexture(tex).setVisible(true).setTint(o.c ?? 0xffffff).setBlendMode(o.add === false ? Phaser.BlendModes.NORMAL : Phaser.BlendModes.ADD).setRotation(o.rot ?? Math.random() * 6.28);
  }
  burst(tex: string, x: number, y: number, z: number, n: number, speed: number, o: Parameters<FxLayer['emit']>[4] & { up?: number; spread?: number; dir?: number } = {}): void {
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + (Math.random() - 0.5) * (o.spread ?? 1.2) : Math.random() * 6.28;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.emit(tex, x, y, z, { ...o, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (o.up ?? 0) * (0.5 + Math.random()), life: (o.life ?? 0.5) * (0.6 + Math.random() * 0.7) });
    }
  }
  light(x: number, y: number, r: number, c: string | number, life: number, i = 1): void {
    if (this.lights.length > 40) this.lights.shift();
    this.lights.push({ x, y, r, c: typeof c === 'number' ? c : hex(c), life, max: life, i });
  }
  private kick(s: number): void { this.shake = Math.min(1.2, Math.max(this.shake, s * this.shakeMul)); }

  // ---------------------------------------------------------------- Effekt-Ereignisse der Welt
  handle(f: Fx, w: World, heroId: number): void {
    const c = colorOf(f.c, this.cb), ci = hex(c);
    const near = Math.hypot(f.x - w.hero.x, f.y - w.hero.y);
    const vol = Math.max(0.15, 1 - near / 18);
    const pan = Math.max(-1, Math.min(1, (isoX(f.x, f.y) - isoX(w.hero.x, w.hero.y)) / 300));
    const sfx = (n: Sfx, o: { pitch?: number; vol?: number } = {}) => { if (vol > 0.16) audio.sfx(n, { pan, ...o, vol: (o.vol ?? 1) * vol }); };
    switch (f.type) {
      case 'hit': case 'crit': {
        const big = f.type === 'crit';
        const dirA = f.a;
        this.burst('spark', f.x, f.y, f.z, big ? 14 : 7, big ? 7 : 4.5, { c: ci, life: 0.25, s0: big ? 1.2 : 0.9, dir: dirA, spread: 1.6, up: 2 });
        if (f.c && ELS.includes(f.c)) this.elemPuff(f.c as Elem, f.x, f.y, f.z, big ? 1.2 : 0.7);
        this.emit('glow', f.x, f.y, f.z, { life: 0.12, s0: big ? 0.9 : 0.5, s1: 0.1, c: ci, a: 0.9 });
        if (this.numbersOn && f.v > 0 && f.s !== 'dot') this.number(f.x, f.y, f.z + 0.6, Math.round(f.v), f.s === 'hero' ? '#ff6050' : big ? '#ffd040' : f.c && ELS.includes(f.c) ? c : '#ffffff', big);
        else if (this.numbersOn && f.s === 'dot' && f.v > 0) this.number(f.x, f.y, f.z + 0.4, Math.round(f.v), c, false, 0.75);
        if (f.s !== 'dot') {
          if (f.s === 'hero') { sfx('hurt'); this.kick(0.25); }
          else { sfx(big ? 'crit' : f.v > 40 ? 'hit_heavy' : 'hit', { pitch: 0.9 + Math.random() * 0.2 }); if (big) this.kick(0.22); }
        }
        break;
      }
      case 'block':
        this.burst('spark', f.x, f.y, f.z, 10, 5, { c: 0xcfd8ff, life: 0.22, dir: f.a + Math.PI, spread: 1.8, up: 2 });
        this.emit('glow', f.x, f.y, f.z, { life: 0.15, s0: 0.6, s1: 0.2, c: 0xb0c0ff });
        sfx('block', { pitch: 0.9 + Math.random() * 0.15 });
        break;
      case 'parry':
        this.burst('spark', f.x, f.y, f.z, 22, 8, { c: 0xfff0b0, life: 0.35, up: 3, s0: 1.2 });
        this.emit('ring', f.x, f.y, f.z, { life: 0.3, s0: 0.1, s1: 0.9, c: 0xfff0b0, a: 0.9 });
        this.emit('glow', f.x, f.y, f.z, { life: 0.25, s0: 1.4, s1: 0.2, c: 0xfff4c0 });
        this.light(f.x, f.y, 6, '#fff0c0', 0.3, 1.4);
        sfx('parry'); this.kick(0.3);
        if (!this.reduceFlash) { this.flash = 0.25; this.flashColor = 0xfff4c0; }
        break;
      case 'guardbreak': this.burst('shard', f.x, f.y, f.z, 10, 5, { c: 0xc0c8d8, life: 0.5, g: -12, up: 4, add: false }); sfx('guard_break'); this.kick(0.35); break;
      case 'die': {
        const big = f.v >= 3;
        this.burst('smoke', f.x, f.y, 0.6, big ? 40 : 14, big ? 3 : 1.8, { c: 0x6a6470, life: big ? 1.8 : 1, s0: 0.9, s1: 1.8, a: 0.55, add: false, up: 1 });
        this.burst('ember', f.x, f.y, 0.8, big ? 50 : 16, big ? 4 : 2, { c: hex(c === PHYS ? '#c0b8d0' : c), life: 1.2, up: 2.5, g: -1, s0: 0.9 });
        if (big) { this.light(f.x, f.y, 10, c === PHYS ? '#ffe0b0' : c, 1.4, 1.6); this.kick(0.9); sfx('boss_die'); if (!this.reduceFlash) { this.flash = 0.6; this.flashColor = 0xffffff; } }
        else sfx('foe_die', { pitch: 0.85 + Math.random() * 0.3 });
        break;
      }
      case 'shoot': {
        const kind = f.s;
        if (kind === 'arrow' || kind === 'bolt') sfx(kind === 'bolt' ? 'crossbow' : 'bow_shot', { pitch: 0.9 + Math.random() * 0.2 });
        else if (kind === 'knife' || kind === 'feather') sfx('throw');
        else if (f.id === heroId && ELS.includes(f.c)) sfx(('cast_' + f.c) as Sfx);
        else sfx('foe_shot');
        this.burst('ember', f.x, f.y, f.z, 4, 2, { c: ci, life: 0.2, dir: f.a, spread: 0.8 });
        break;
      }
      case 'cast': {
        const lvl = f.v | 0;
        const [what, el] = f.s.split(':');
        if (what === 'orb' || what === 'self') {
          const e = el as Elem;
          this.light(f.x, f.y, 4 + lvl * 2.5, c, 0.4 + lvl * 0.15, 1 + lvl * 0.2);
          this.burst('glow', f.x, f.y, f.z, 6 + lvl * 8, 1.5 + lvl, { c: ci, life: 0.4, s0: 0.25 + lvl * 0.1, up: 1 });
          if (lvl >= 2) this.emit('ring', f.x, f.y, 0.1, { life: 0.4, s0: 0.2, s1: 0.8 + lvl * 0.3, c: ci, a: 0.8 });
          if (lvl >= 3) { this.burst('spark', f.x, f.y, f.z, 24, 7, { c: ci, life: 0.5, up: 3 }); this.emit('glow', f.x, f.y, f.z, { life: 0.4, s0: 3, s1: 0.4, c: ci, a: 0.7 }); }
          if (what === 'self') { this.burst(e === 'ice' || e === 'earth' ? 'shard' : 'ember', f.x, f.y, 0.2, 16 + lvl * 8, 1.6, { c: ci, life: 0.9, up: 3, g: -2 }); sfx(e === 'light' || e === 'earth' ? 'heal' : 'buff'); }
          sfx(('cast_' + e) as Sfx, { pitch: 1.1 - lvl * 0.08, vol: 0.8 + lvl * 0.15 });
        } else if (f.s === 'beam') {
          this.light(f.x, f.y, 5, c, 0.4);
          const sa = f.a;
          for (let i = 0; i < 24; i++) { const d = (i / 24) * f.v; this.emit('glow', f.x + Math.cos(sa) * d, f.y + Math.sin(sa) * d, 1, { life: 0.35, s0: 0.5, s1: 0.1, c: ci, a: 0.8 }); }
          sfx('cast_shadow');
        } else { this.burst('glow', f.x, f.y, f.z, 8, 1.2, { c: ci, life: 0.4, s0: 0.3, up: 1 }); this.light(f.x, f.y, 4, c, 0.35); sfx('foe_shot'); }
        break;
      }
      case 'blast': {
        const r = f.v;
        const el = f.c as string;
        const lvl = f.id || (r > 3 ? 3 : r > 2 ? 2 : 1);
        this.emit('ring', f.x, f.y, 0.1, { life: 0.35, s0: 0.2, s1: r * 0.75, c: ci, a: 0.9 });
        this.emit('glow', f.x, f.y, 0.4, { life: 0.3, s0: r * 0.9, s1: r * 0.3, c: ci, a: 0.9 });
        this.light(f.x, f.y, r * 2.4 + 2, c, 0.5, 1.4);
        if (ELS.includes(el)) this.elemPuff(el as Elem, f.x, f.y, 0.5, r * (0.6 + lvl * 0.25));
        else this.burst('smoke', f.x, f.y, 0.3, 10 + r * 4, r * 1.5, { c: 0x8a8078, life: 0.9, add: false, a: 0.5, s0: 0.7, s1: 1.4 });
        if (r >= 2) this.kick(Math.min(0.8, r * 0.12));
        sfx(ELS.includes(el) ? (('impact_' + el) as Sfx) : 'hit_heavy', { vol: Math.min(1.3, 0.6 + r * 0.15) });
        break;
      }
      case 'react': this.burst('spark', f.x, f.y, 1, 30, 7, { c: ci, life: 0.6, up: 3 }); this.emit('ring', f.x, f.y, 0.2, { life: 0.4, s0: 0.2, s1: f.v, c: ci }); this.light(f.x, f.y, 8, c, 0.6, 1.6); this.text(f.x, f.y, 2.6, t('react.' + f.s), c); sfx('reaction'); break;
      case 'heal': this.burst('glow', f.x, f.y, 0.4, 10, 0.8, { c: 0x9fef8f, life: 0.8, up: 2, s0: 0.25, g: -1 }); if (this.numbersOn && f.v) this.number(f.x, f.y, f.z + 0.5, Math.round(f.v), '#8fef7f', false, 0.9, '+'); sfx('heal', { vol: 0.6 }); break;
      case 'text': this.text(f.x, f.y, f.z, this.textOf(f.s), c); if (f.s.startsWith('combo.')) sfx('reaction', { pitch: 1.3 }); if (f.s === 'nomana' || f.s === 'silenced') sfx('no_mana'); if (f.s === 'nostamina') sfx('no_stamina'); break;
      case 'shake': this.kick(f.v); break;
      case 'flash': if (!this.reduceFlash) { this.flash = Math.max(this.flash, f.v); this.flashColor = ci; } break;
      case 'tell': sfx(f.c === '#ff3030' ? 'foe_tell_red' : 'foe_tell', { vol: 0.7 }); break;
      case 'swing': {
        const s = this.slashes.find((x) => x.life <= 0); if (!s) break;
        const sa = worldAngleToScreen(f.a);
        s.life = s.max = 0.16;
        s.img.setVisible(true).setPosition(isoX(f.x, f.y), isoY(f.x, f.y, 1 + this.gz(f.x, f.y))).setRotation(sa).setScale(Math.min(1.6, 0.6 + f.v / 180), 0.8).setTint(f.c ? hex(colorOf(f.c)) : 0xffffff).setDepth(1000 + this.dk(f.x, f.y) * 10 + 0.5).setAlpha(0.85);
        if (f.s === '' || f.c === '') sfx('swing', { pitch: 0.9 + Math.random() * 0.25, vol: 0.6 });
        else sfx(f.v > 200 ? 'swing_heavy' : 'swing', { pitch: 0.9 + Math.random() * 0.25, vol: 0.7 });
        break;
      }
      case 'charge': {
        const lvl = f.v;
        this.emit('ring', f.x, f.y, 0.1, { life: 0.4, s0: 0.2 + lvl * 0.2, s1: 0.1, c: ci, a: 0.9 });
        this.burst('glow', f.x, f.y, 1, 6 + lvl * 6, 2 + lvl, { c: ci, life: 0.35, s0: 0.2, up: 1 });
        this.light(f.x, f.y, 3 + lvl * 2, c, 0.4);
        if (lvl >= 3) this.kick(0.15);
        sfx(f.s === 'orb' ? 'charge_up' : 'rune_charge', { pitch: 0.8 + lvl * 0.25 });
        break;
      }
      case 'transform': this.burst('smoke', f.x, f.y, 0.8, 24, 2.5, { c: ci, life: 0.9, s0: 0.8, s1: 1.6, a: 0.6 }); this.burst('spark', f.x, f.y, 1, 20, 5, { c: ci, life: 0.5 }); this.light(f.x, f.y, 6, c, 0.6); sfx(f.s === 'revert' ? 'revert' : f.s === 'enchant' ? 'enchant' : 'transform'); break;
      case 'summon': this.emit('circle', f.x, f.y, 0.05, { life: 1.2, s0: 0.6, s1: 0.9, c: ci, a: 0.9, rot: 0 }); this.burst('ember', f.x, f.y, 0.2, 26, 1.5, { c: ci, life: 1, up: 3, g: -1 }); this.light(f.x, f.y, 5, c, 1); sfx('summon'); break;
      case 'chain': {
        const tgt = w.actors.find((a) => a.id === f.id2);
        const x1 = tgt ? tgt.x : f.x, y1 = tgt ? tgt.y : f.y, z1 = tgt ? 1 : f.z + 4;
        for (let i = 0; i <= 10; i++) { const k = i / 10; this.emit('glow', f.x + (x1 - f.x) * k + (Math.random() - 0.5) * 0.3, f.y + (y1 - f.y) * k + (Math.random() - 0.5) * 0.3, 1 + (z1 - 1) * k, { life: 0.18, s0: 0.35, s1: 0.1, c: 0xe0e0ff }); }
        this.light(x1, y1, 5, '#d0d8ff', 0.25, 1.3); sfx('impact_storm', { vol: 0.7 });
        break;
      }
      case 'reflect': this.burst('spark', f.x, f.y, f.z, 12, 5, { c: ci, life: 0.3 }); sfx('counterspell'); break;
      case 'miss': this.burst('ember', f.x, f.y, f.z, 4, 1.5, { c: ci, life: 0.25 }); break;
      case 'status': { const st = STATUSES[f.s as keyof typeof STATUSES]; this.text(f.x, f.y, f.z + 0.8, st ? t('st.' + f.s) : this.textOf(f.s), st?.color ?? c, 0.8); break; }
      case 'dodge': this.text(f.x, f.y, f.z, t('fx.miss'), '#d0d0e0', 0.8); break;
      case 'immune': this.text(f.x, f.y, f.z, t('fx.immune'), '#a0a0b0', 0.8); sfx('block', { vol: 0.5, pitch: 1.3 }); break;
      case 'dust': this.emit('smoke', f.x, f.y, 0.1, { life: 0.6, s0: 0.4, s1: 0.9, c: 0x8a7a68, a: 0.4, add: false, vz: 0.5 }); break;
      case 'levelup': this.burst('glow', f.x, f.y, 0.2, 40, 1, { c: 0xffe0a0, life: 1.4, up: 3, g: -1.5, s0: 0.3 }); this.emit('ring', f.x, f.y, 0.1, { life: 0.8, s0: 0.2, s1: 1.6, c: 0xffe0a0 }); this.light(f.x, f.y, 7, '#ffe0a0', 1.4); sfx('levelup'); break;
      case 'pickup': this.burst('glow', f.x, f.y, 0.5, 6, 1, { c: ci, life: 0.5, up: 2, s0: 0.2 }); sfx(f.s === 'gold' ? 'gold' : 'pickup'); break;
      case 'sfx': if (f.s === 'whoosh') sfx('swing', { vol: 0.5 }); else sfx(f.s as Sfx); break;
    }
  }
  private textOf(s: string): string {
    if (s.startsWith('line:')) { const l = BOSS_LINES[s.slice(5)]; return l ? tx(l) : ''; }
    if (s.startsWith('combo.')) return t(s);
    return t('fx.' + s);
  }
  /** Element-typische Partikel */
  elemPuff(e: Elem, x: number, y: number, z: number, k: number): void {
    const c = hex(this.cb ? ELEMENTS[e].cb : ELEMENTS[e].color), n = Math.round(8 + k * 10);
    switch (e) {
      case 'fire': this.burst('ember', x, y, z, n, 2 * k + 1, { c, life: 0.8, up: 2.5, g: -2, s0: 1.2 }); this.burst('smoke', x, y, z, n / 3, 1, { c: 0x3a2a24, life: 1.1, add: false, a: 0.5, up: 1.5, s0: 0.5, s1: 1.2 }); break;
      case 'ice': this.burst('shard', x, y, z, n, 3 * k + 1, { c, life: 0.7, up: 2, g: 6, s0: 1.1, add: false }); this.burst('flake', x, y, z, n / 2, 1.2, { c: 0xe8f8ff, life: 1, up: 1, g: 1 }); break;
      case 'storm': this.burst('spark', x, y, z, n, 6 * k + 2, { c, life: 0.25, up: 2 }); break;
      case 'earth': this.burst('rock', x, y, z, n, 3 * k + 1, { c: 0x8a7a60, life: 0.8, up: 4, g: 12, add: false, spin: 6 }); this.burst('smoke', x, y, 0.2, n / 2, 1.5, { c: 0x7a6a58, life: 0.9, add: false, a: 0.5, s0: 0.6, s1: 1.4 }); break;
      case 'wind': for (let i = 0; i < n; i++) { const a = (i / n) * 6.28; this.emit('leaf', x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z, { vx: -Math.sin(a) * 4 * k, vy: Math.cos(a) * 4 * k, vz: 1.5, life: 0.7, c, spin: 8 }); } break;
      case 'poison': this.burst('soft', x, y, z, n, 1.2 * k + 0.5, { c, life: 1.2, up: 1, s0: 0.5, s1: 1, a: 0.7 }); break;
      case 'light': this.burst('glow', x, y, z, n, 2.5 * k + 1, { c, life: 0.6, up: 2, s0: 0.35 }); this.emit('ring', x, y, 0.1, { life: 0.35, s0: 0.2, s1: k * 0.8, c: 0xfff8d0 }); break;
      case 'shadow': this.burst('smoke', x, y, z, n, 1.6 * k + 0.6, { c: 0x2a1a3a, life: 1, add: false, a: 0.8, s0: 0.5, s1: 1.3, up: 1 }); this.burst('ember', x, y, z, n / 2, 2, { c, life: 0.8, up: 1 }); break;
    }
  }
  number(x: number, y: number, z: number, v: number, color: string, big: boolean, scale = 1, prefix = ''): void {
    const n = this.nums.find((q) => q.life <= 0) ?? this.nums[0];
    n.x = x; n.y = y; n.z = z; n.vx = (Math.random() - 0.5) * 0.8; n.life = 0.9;
    n.t.setText(prefix + v + (big ? '!' : '')).setVisible(true).setTint(hex(color)).setScale((big ? 1.35 : 1) * scale).setAlpha(1);
  }
  text(x: number, y: number, z: number, s: string, color: string, scale = 1): void {
    const n = this.texts.find((q) => q.life <= 0) ?? this.texts[0];
    n.x = x; n.y = y; n.z = z; n.life = 1.3;
    n.t.setText(s).setVisible(true).setColor(color).setScale(scale).setAlpha(1);
  }

  // ---------------------------------------------------------------- Jedes Bild
  update(dt: number, w: World, zoom: number): void {
    // Partikel
    for (const p of this.ps) {
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; p.img.setVisible(false); continue; }
      const dr = p.drag ? Math.exp(-p.drag * dt) : 1;
      p.vx *= dr; p.vy *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= p.g * dt; p.z += p.vz * dt;
      if (p.z < 0 && p.g > 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.6; p.vy *= 0.6; }
      const k = 1 - p.life / p.max;
      p.img.setPosition(isoX(p.x, p.y), isoY(p.x, p.y, p.z + this.gz(p.x, p.y))).setScale(p.s0 + (p.s1 - p.s0) * k).setAlpha(p.a0 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85)).setDepth(1000 + this.dk(p.x, p.y) * 10 + 3);
      if (p.spin) p.img.rotation += p.spin * dt;
    }
    for (const n of this.nums) {
      if (n.life <= 0) continue;
      n.life -= dt; n.z += dt * (0.6 + n.life); n.x += n.vx * dt;
      n.t.setPosition(isoX(n.x, n.y), isoY(n.x, n.y, n.z + this.gz(n.x, n.y))).setAlpha(Math.min(1, n.life * 3)).setScale(n.t.scale);
      if (n.life <= 0) n.t.setVisible(false);
      void zoom;
    }
    for (const n of this.texts) {
      if (n.life <= 0) continue;
      n.life -= dt; n.z += dt * 0.5;
      n.t.setPosition(isoX(n.x, n.y), isoY(n.x, n.y, n.z + this.gz(n.x, n.y))).setAlpha(Math.min(1, n.life * 2.5));
      if (n.life <= 0) n.t.setVisible(false);
    }
    for (const s of this.slashes) { if (s.life <= 0) continue; s.life -= dt; s.img.setAlpha(Math.max(0, s.life / s.max) * 0.85); if (s.life <= 0) s.img.setVisible(false); }
    for (let i = this.lights.length - 1; i >= 0; i--) { const l = this.lights[i]; l.life -= dt; if (l.life <= 0) this.lights.splice(i, 1); }
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.drawProj(w, dt);
    this.drawZones(w);
    this.drawTells(w);
  }

  private drawProj(w: World, dt: number): void {
    for (let i = 0; i < w.proj.length; i++) {
      const p = w.proj[i], img = this.projImg[i], gl = this.projGlow[i];
      if (!p.on) { if (img.visible) { img.setVisible(false); gl.setVisible(false); } continue; }
      const kind = p.kind || 'orb';
      const tex = kind === 'arrow' ? 'p_arrow' : kind === 'bolt' ? 'p_bolt' : kind === 'knife' ? 'p_knife' : kind === 'feather' ? 'p_feather' : kind === 'spit' ? 'p_spit' : kind === 'wave' ? 'p_wave' : kind === 'rune' ? 'rune' : kind === 'shard' ? 'shard' : 'p_orb';
      const c = colorOf(p.elem || p.color || '');
      const ci = hex(c);
      const sx = isoX(p.x, p.y), sy = isoY(p.x, p.y, p.z + this.gz(p.x, p.y)), pd = 1000 + this.dk(p.x, p.y) * 10;
      const sa = Math.atan2((p.vx + p.vy) * 16, (p.vx - p.vy) * 32);
      const glowy = tex === 'p_orb' || tex === 'rune' || tex === 'p_spit' || tex === 'p_wave' || tex === 'shard';
      img.setVisible(true).setTexture(tex).setPosition(sx, sy).setRotation(tex === 'rune' ? w.t * 8 : sa).setDepth(pd + 2);
      const lvl = Math.max(1, p.lvl);
      if (glowy) img.setTint(ci).setBlendMode(Phaser.BlendModes.ADD).setScale(tex === 'p_orb' ? (0.5 + p.r * 2.2) * (0.8 + lvl * 0.2) : 0.6 + p.r);
      else img.setTint(p.elem ? ci : 0xffffff).setBlendMode(Phaser.BlendModes.NORMAL).setScale(1);
      gl.setVisible(glowy || !!p.elem).setPosition(sx, sy).setTint(ci).setScale((0.3 + p.r * 1.6) * (0.8 + lvl * 0.35)).setAlpha(0.6).setDepth(pd + 1.9);
      // Spur
      if (glowy && Math.random() < 0.6 + lvl * 0.15) this.emit(p.elem === 'fire' ? 'ember' : 'glow', p.x, p.y, p.z, { life: 0.25 + lvl * 0.08, s0: 0.25 + p.r * (0.5 + lvl * 0.3), s1: 0.05, c: ci, a: 0.7 });
      if (lvl >= 3 && Math.random() < 0.5) this.elemPuff((p.elem || 'fire') as Elem, p.x, p.y, p.z, 0.15);
      if (glowy && i % 3 === 0) this.light(p.x, p.y, 2.5 + lvl, c, dt * 1.5, 1);
    }
  }
  private drawZones(w: World): void {
    for (let i = 0; i < w.zones.length; i++) {
      const z = w.zones[i], img = this.zoneImg[i], gl = this.zoneGlow[i];
      if (!z.on || !z.spec) { if (img.visible) { img.setVisible(false); gl.setVisible(false); } continue; }
      const c = this.zoneColor(z.spec.kind, z.elem);
      const ci = hex(c);
      const sc = (z.r * PPU) / 88;
      const k = z.dur > 0 ? z.t / z.dur : 0;
      const a = Math.min(1, z.t * 4) * Math.min(1, (z.dur - z.t) * 2);
      // auf erhöhtem Boden: angehoben und über die Reihen der eigenen Fläche gelegt
      const zz = this.gz(z.x, z.y), up = !!this.ground && this.ground.levelAt(z.x, z.y) > 0;
      img.setVisible(true).setPosition(isoX(z.x, z.y), isoY(z.x, z.y, zz)).setScale(sc).setTint(ci).setAlpha(0.65 * a).setRotation(0).setDepth(up ? 1000 + (z.x + z.y + z.r * 2 + 1) * 10 : 3);
      gl.setVisible(true).setPosition(isoX(z.x, z.y), isoY(z.x, z.y, zz)).setScale((z.r * PPU * 2) / 64, (z.r * PPU) / 64).setTint(ci).setAlpha(0.35 * a).setDepth(up ? 1000 + (z.x + z.y + z.r * 2 + 1) * 10 - 0.01 : 2.5);
      void k;
      if (Math.random() < 0.5) {
        const ang = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * z.r;
        const px = z.x + Math.cos(ang) * rr, py = z.y + Math.sin(ang) * rr;
        const kind = z.spec.kind;
        if (kind === 'burn') this.emit('ember', px, py, 0.1, { vz: 1.5, life: 0.8, c: ci, s0: 1 });
        else if (kind === 'frost') this.emit('flake', px, py, 0.6, { vz: -0.3, life: 1, c: 0xe8f8ff });
        else if (kind === 'storm') this.emit('spark', px, py, 0.5, { vz: 2, life: 0.15, c: ci });
        else if (kind === 'thorns') this.emit('shard', px, py, 0, { vz: 1.5, life: 0.4, c: 0x5a8a3a, add: false, g: 4 });
        else if (kind === 'miasma') this.emit('soft', px, py, 0.4, { vz: 0.3, life: 1.2, c: ci, s0: 0.6, s1: 1, a: 0.5 });
        else if (kind === 'void') this.emit('smoke', px, py, 0.3, { vx: (z.x - px) * 1.5, vy: (z.y - py) * 1.5, life: 0.6, c: 0x2a1a3a, add: false, a: 0.6 });
        else this.emit('glow', px, py, 0.2, { vz: 1, life: 0.8, c: ci, s0: 0.2 });
      }
      this.light(z.x, z.y, z.r * 1.6, c, 0.05, 0.7);
    }
  }
  private zoneColor(kind: string, elem: string): string {
    const m: Record<string, string> = { burn: '#ff7a2a', frost: '#9fd8ff', storm: '#c8c0ff', quake: '#b09060', cyclone: '#c0f0d8', miasma: '#8fd04a', radiance: '#fff0b0', void: '#8a5ad6', ward: '#e0d090', thorns: '#7aa04a', heal: '#9fef8f' };
    return elem ? colorOf(elem, this.cb) : m[kind] ?? '#ffffff';
  }
  /** Ankündigungen am Boden */
  private drawTells(w: World): void {
    this.tele.clear(); this.teleHi.clear();
    for (const a of w.actors) {
      if (!a.alive || !a.atk || a.atkPhase !== 0 || a.team !== 1) continue;
      const atk = a.atk;
      // Ankündigung auf erhöhtem Boden: angehoben, über dem Gelände gezeichnet
      const az = this.gz(a.x, a.y), g = this.ground && this.ground.levelAt(a.x, a.y) > 0 ? this.teleHi : this.tele;
      const red = !!atk.unblockable;
      const col = red ? 0xff3030 : 0xffd040;
      const prog = Math.min(1, a.atkT / Math.max(0.05, atk.tell));
      const alpha = 0.18 + prog * 0.32;
      const fa = Math.atan2(a.atkY - a.y, a.atkX - a.x);
      const pts: { x: number; y: number }[] = [];
      const P = (x: number, y: number) => pts.push({ x: isoX(x, y), y: isoY(x, y, az) });
      if (atk.kind === 'nova' || atk.kind === 'rain' || atk.kind === 'leap' || atk.kind === 'summon') {
        const cx = atk.kind === 'nova' ? a.x : a.atkX, cy = atk.kind === 'nova' ? a.y : a.atkY, r = atk.radius ?? atk.reach ?? 2.5;
        if (atk.kind === 'summon') continue;
        for (let i = 0; i <= 28; i++) { const t = (i / 28) * Math.PI * 2; P(cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
        g.fillStyle(col, alpha * 0.6); g.fillPoints(pts, true);
        pts.length = 0; for (let i = 0; i <= 28; i++) { const t = (i / 28) * Math.PI * 2; P(cx + Math.cos(t) * r * prog, cy + Math.sin(t) * r * prog); }
        g.fillStyle(col, alpha * 0.5); g.fillPoints(pts, true);
      } else if (atk.kind === 'charge' || atk.kind === 'beam' || atk.kind === 'shot') {
        if (atk.kind === 'shot' && !red) continue;
        const len = atk.kind === 'shot' ? 9 : atk.kind === 'beam' ? (atk.reach ?? 10) : Math.max(2, Math.hypot(a.atkX - a.x, a.atkY - a.y) + 1), wdt = atk.kind === 'beam' ? 0.6 : a.r + 0.3;
        const cx = Math.cos(fa), cy = Math.sin(fa), nx = -cy, ny = cx;
        P(a.x + nx * wdt, a.y + ny * wdt); P(a.x + cx * len + nx * wdt, a.y + cy * len + ny * wdt); P(a.x + cx * len - nx * wdt, a.y + cy * len - ny * wdt); P(a.x - nx * wdt, a.y - ny * wdt);
        g.fillStyle(col, alpha * 0.55); g.fillPoints(pts, true);
      } else {
        const reach = atk.reach ?? 1.6, arc = ((atk.arc ?? 90) * Math.PI) / 180;
        P(a.x, a.y);
        for (let i = 0; i <= 14; i++) { const t = fa - arc / 2 + (arc * i) / 14; P(a.x + Math.cos(t) * reach, a.y + Math.sin(t) * reach); }
        g.fillStyle(col, alpha * 0.6); g.fillPoints(pts, true);
        g.lineStyle(1.5, col, alpha + 0.2); g.strokePoints(pts, true);
      }
    }
  }
}
