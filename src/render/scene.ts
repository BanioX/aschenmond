/**
 * Die Spielszene (Phaser): gemalter Boden in Stücken, Requisiten mit Verdecken, Figuren, Effekte,
 * Lichtkarte (Tag/Nacht, Fackeln, Zauber), Wetter, Nebel, Vignette und Kamera (folgt dem Helden,
 * Wackeln, Zwischensequenzen). Logik kommt über ViewHost; die Szene zeichnet nur.
 */
import Phaser from 'phaser';
import type { World } from '../core/world';
import type { GameMap, PropInst } from '../core/map';
import type { MapDef } from '../core/gen';
import { isoX, isoY, PPU } from '../core/math';
import { Baker, type Look, type SheetSet } from './bake';
import { ActorLayer, type Gear } from './actors';
import { FxLayer } from './fx';
import { GuideLayer } from './guide';
import type { GuideView } from '../core/route';
import { FONT_CHARS, makeDigitFont, makeTextures } from './textures';
import { paintGround } from './paint/ground';
import { paintProp } from './paint/props';
import { cliffStyle, type CliffStyle } from './paint/cliffs';
import { buildStrips } from './terrain';
import { themeOf, type Theme } from './paint/themes';
import { BEAST_ANIMS, HUMAN_ANIMS } from '../art/rig';

export interface LookReq { key: string; look: Look; scale?: number; anims?: string[]; }
export interface LightState { amb: string; dark: number; }
export interface ViewHost {
  /** Logik weiterrechnen (Sekunden seit dem letzten Bild) */
  tick(dt: number): void;
  world: World | null;
  def: MapDef | null;
  heroGear(): Gear;
  /** Umgebungslicht: Farbe und wie stark die Lichtkarte abdunkelt (0 = hell) */
  ambient(theme: Theme): LightState;
  /** Kamera-Ziel überschreiben (Zwischensequenz): Weltpunkt und Zoom-Faktor */
  camOverride: { x: number; y: number; zoom: number } | null;
  showBars: boolean;
  labels(): { id: number; text: string }[];
  /** Laternenlicht des Helden */
  heroLight: number;
  /** Wegweiser zum Quest-Ziel (Weg, Ziel, Deckkraft) */
  guide?(dt: number): GuideView | null;
}

const CH = 512;
/** Rand der Boden-Stücke (für die Oberseiten erhöhter Felder an den Stück-Grenzen) */
const GM = 32;
const humanAll = Object.keys(HUMAN_ANIMS);
const beastAll = Object.keys(BEAST_ANIMS);

export class WorldScene extends Phaser.Scene {
  host!: ViewHost | null;
  private baker!: Baker;
  private sheetsTouched = new Set<string>();
  private setScale = new Map<string, number>();
  actors!: ActorLayer;
  fx!: FxLayer;
  guide!: GuideLayer;
  private chunks = new Map<string, { img: Phaser.GameObjects.Image; key: string; used: number; strips: Phaser.GameObjects.Image[]; skeys: string[]; vis: boolean }>();
  private cliffStyle: CliffStyle = 'rock';
  private chunkQueue: string[] = [];
  private props: { p: PropInst; img: Phaser.GameObjects.Image; occl: boolean; depth: number; alpha: number; hx: number; hy: number; vis: boolean }[] = [];
  private map: GameMap | null = null;
  private theme: Theme = themeOf('forest');
  private lightRT!: Phaser.GameObjects.RenderTexture;
  private lightImg!: Phaser.GameObjects.Image;
  private vignette!: Phaser.GameObjects.Image;
  private flashRect!: Phaser.GameObjects.Rectangle;
  private weather: { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; s: number }[] = [];
  private fog: { img: Phaser.GameObjects.Image; x: number; y: number; vx: number }[] = [];
  private frameN = 0;
  private camX = 0; private camY = 0;
  zoom = 2;
  zoomMul = 1;
  private ready: () => void;
  fps = 60;
  private fpsAcc = 0; private fpsN = 0;
  /** Lichtquellen der Requisiten im Gebiet */
  private staticLights: { x: number; y: number; z: number; r: number; c: number; flick: number; seed: number }[] = [];

  constructor(ready: () => void) { super({ key: 'world' }); this.ready = ready; }

  create(): void {
    const T = makeTextures();
    for (const k in T) this.textures.addCanvas(k, T[k]);
    // Ziffern als Bitmap-Schrift
    this.textures.addCanvas('digitsImg', makeDigitFont());
    const fontCfg = { image: 'digitsImg', width: 10, height: 14, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length, spacing: { x: 0, y: 0 } };
    this.cache.bitmapFont.add('digits', Phaser.GameObjects.RetroFont.Parse(this, fontCfg as unknown as Phaser.Types.GameObjects.BitmapText.RetroFontConfig));
    this.baker = new Baker(
      (key, c) => { this.textures.addCanvas(key, c); this.sheetsTouched.add(key); },
      (sheet, name, x, y, w, h) => { this.textures.get(sheet).add(name, 0, x, y, w, h); this.sheetsTouched.add(sheet); },
    );
    this.actors = new ActorLayer(this, (k) => { const kk = this.aliases.get(k) ?? k; const s = this.baker.sets.get(kk); return s ? { set: s, scale: this.setScale.get(kk) ?? 1 } : null; });
    this.fx = new FxLayer(this);
    this.guide = new GuideLayer(this);
    // Lichtkarte (niedrige Auflösung, weich), multiplikativ über allem
    const W = this.scale.width, H = this.scale.height;
    this.lightRT = this.add.renderTexture(0, 0, Math.ceil(W / 4), Math.ceil(H / 4)).setOrigin(0).setDepth(8000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lightRT.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.lightImg = this.make.image({ key: 'light', add: false }).setBlendMode(Phaser.BlendModes.ADD);
    this.vignette = this.add.image(0, 0, this.makeVignette()).setOrigin(0).setDepth(8100);
    this.flashRect = this.add.rectangle(0, 0, W, H, 0xffffff, 0).setOrigin(0).setDepth(8200);
    for (let i = 0; i < 160; i++) this.weather.push({ img: this.add.image(0, 0, 'drop').setDepth(8050).setVisible(false), x: 0, y: 0, vx: 0, vy: 0, s: 1 });
    for (let i = 0; i < 7; i++) this.fog.push({ img: this.add.image(0, 0, 'smoke').setDepth(7900).setVisible(false).setBlendMode(Phaser.BlendModes.SCREEN), x: Math.random(), y: Math.random(), vx: 0.004 + Math.random() * 0.006 });
    this.scale.on('resize', () => this.onResize());
    this.onResize();
    this.ready();
  }

  private makeVignette(): string {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(128, 128, 70, 128, 128, 182);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(6,3,8,0.75)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    this.textures.addCanvas('vignette', c);
    return 'vignette';
  }

  private onResize(): void {
    const W = this.scale.width, H = this.scale.height;
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const cssH = H / dpr, cssW = W / dpr;
    const cssZoom = Math.max(1, Math.min(3, Math.min(cssH / 560, cssW / 900))) * this.zoomMul;
    this.zoom = Math.max(1, Math.round(cssZoom * dpr));
    this.cameras.main.setZoom(this.zoom);
    this.lightRT.resize(Math.ceil(W / 4), Math.ceil(H / 4));
  }
  /** Bildschirmfüllende Ebenen in Weltkoordinaten über die Sicht legen */
  private placeOverlays(): void {
    const v = this.cameras.main.worldView;
    this.lightRT.setPosition(v.x, v.y).setDisplaySize(v.width, v.height);
    this.vignette.setPosition(v.x, v.y).setDisplaySize(v.width, v.height);
    this.flashRect.setPosition(v.x, v.y).setSize(v.width, v.height);
  }

  // ---------------------------------------------------------------- Figuren backen
  /** Figuren-Sätze backen (verteilt über mehrere Bilder, mit Fortschritt) */
  async bakeAll(reqs: LookReq[], progress?: (p: number) => void): Promise<void> {
    const todo = reqs.filter((r) => !this.baker.has(r.key));
    let i = 0;
    for (const r of todo) {
      const anims = r.anims ?? (r.look.t === 'human' ? humanAll : beastAll);
      // Animationen in Häppchen backen, damit das Bild nicht stockt
      for (let k = 0; k < anims.length; k += 3) {
        this.baker.bake({ key: r.key, look: r.look, anims: anims.slice(k, k + 3), scale: r.scale });
        await new Promise((res) => setTimeout(res, 0));
      }
      this.setScale.set(r.key, r.scale ?? 1);
      i++; progress?.(i / Math.max(1, todo.length));
    }
    this.flushBaker();
  }
  /** Sofort backen (klein, z. B. eine neue Beschwörung) */
  bakeNow(r: LookReq): void {
    if (this.baker.has(r.key)) return;
    this.baker.bake({ key: r.key, look: r.look, anims: r.anims ?? (r.look.t === 'human' ? humanAll : beastAll), scale: r.scale });
    this.setScale.set(r.key, r.scale ?? 1);
    this.flushBaker();
  }
  hasSet(key: string): boolean { return this.baker.has(key); }
  private aliases = new Map<string, string>();
  /** Satz-Namen umleiten (z. B. 'hero' → aktueller Rüstungs-Satz) */
  alias(from: string, to: string): void { this.aliases.set(from, to); }
  dropSet(key: string): void { this.baker.sets.delete(key); }
  setOf(key: string): SheetSet | undefined { return this.baker.sets.get(key); }
  private flushBaker(): void {
    this.baker.flush();
    for (const k of this.sheetsTouched) { const t = this.textures.get(k) as Phaser.Textures.CanvasTexture; t.refresh?.(); }
    this.sheetsTouched.clear();
  }

  // ---------------------------------------------------------------- Gebiet laden
  setMap(map: GameMap, def: MapDef): void {
    for (const c of this.chunks.values()) this.dropChunk(c);
    this.chunks.clear(); this.chunkQueue.length = 0;
    for (const p of this.props) p.img.destroy();
    this.props = [];
    this.actors.clear();
    this.fx.clear();
    this.guide.clear();
    this.map = map;
    this.theme = themeOf(def.theme);
    this.cliffStyle = cliffStyle(def.layout, this.theme.id);
    this.actors.ground = map; this.fx.ground = map; this.guide.ground = map;
    this.staticLights = [];
    for (const p of map.props) {
      const art = paintProp(p.type, p.v, p.s, p.rot, this.theme);
      const key = `prop|${p.type}|${p.v}|${p.s}|${p.rot}|${this.theme.id}`;
      if (!this.textures.exists(key)) this.textures.addCanvas(key, art.c);
      // auf erhöhtem Boden: um die Bodenhöhe angehoben und vor der eigenen Feldreihe sortiert
      const gz = map.heightAt(p.x, p.y), up = map.level[Math.floor(p.y) * map.w + Math.floor(p.x)] > 0;
      const img = this.add.image(isoX(p.x, p.y), isoY(p.x, p.y, gz), key).setOrigin(art.ox / art.c.width, art.oy / art.c.height);
      const flat = p.solid === 0 && !p.occl && !p.light && p.type !== 'altar' && p.type !== 'waystone';
      const depth = flat ? (up ? 1000 + (Math.floor(p.x) + Math.floor(p.y) + 1.01) * 10 : 4) : 1000 + map.depthKey(p.x, p.y) * 10 + (p.type === 'wall' || p.type === 'cliff' ? 0.2 : 0);
      img.setDepth(depth);
      this.props.push({ p, img, occl: p.occl, depth, alpha: 1, hx: art.c.width, hy: art.c.height, vis: true });
      if (p.light) this.staticLights.push({ x: p.x, y: p.y, z: gz, r: p.light.r, c: Phaser.Display.Color.HexStringToColor(p.light.c).color, flick: p.light.flick, seed: Math.random() * 100 });
    }
    // Sichtbare Stücke sofort malen
    this.updateChunks(true);
    this.setupWeather(def.weather ?? 'none');
  }
  /** Gebiet verlassen (zurück zum Titel) */
  clearMap(): void {
    for (const c of this.chunks.values()) this.dropChunk(c);
    this.chunks.clear(); this.chunkQueue.length = 0;
    for (const p of this.props) p.img.destroy();
    this.props = [];
    this.actors.clear(); this.fx.clear(); this.guide.clear();
    this.map = null; this.staticLights = [];
    for (const w of this.weather) w.img.setVisible(false);
    for (const f of this.fog) f.img.setVisible(false);
    (this as unknown as { host: ViewHost | null }).host = null;
  }
  /** Requisit nachträglich ändern (Truhe offen) */
  refreshProp(p: PropInst): void {
    const v = this.props.find((q) => q.p === p);
    if (!v) return;
    const art = paintProp(p.type, p.v, p.s, p.rot, this.theme);
    const key = `prop|${p.type}|${p.v}|${p.s}|${p.rot}|${this.theme.id}`;
    if (!this.textures.exists(key)) this.textures.addCanvas(key, art.c);
    v.img.setTexture(key).setOrigin(art.ox / art.c.width, art.oy / art.c.height);
  }

  private setupWeather(kind: string): void {
    const tex = kind === 'rain' ? 'drop' : kind === 'snow' ? 'flake' : kind === 'embers' ? 'ember' : kind === 'ash' ? 'flake' : '';
    for (const w of this.weather) {
      w.img.setVisible(!!tex);
      if (!tex) continue;
      w.img.setTexture(tex).setTint(kind === 'ash' ? 0xb0aab8 : kind === 'embers' ? 0xff8a40 : kind === 'rain' ? 0xa0b0d0 : 0xffffff).setAlpha(kind === 'rain' ? 0.45 : 0.75).setBlendMode(kind === 'embers' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL);
      w.x = Math.random(); w.y = Math.random();
      w.s = 0.5 + Math.random();
      w.vx = kind === 'rain' ? -0.15 : kind === 'snow' ? 0.02 : kind === 'ash' ? 0.03 : 0.01;
      w.vy = kind === 'rain' ? 1.6 * w.s : kind === 'embers' ? -0.08 * w.s : 0.06 * w.s;
    }
    const fogOn = kind === 'fog' || this.theme.fogA > 0;
    for (const f of this.fog) { f.img.setVisible(fogOn); f.img.setTint(Phaser.Display.Color.HexStringToColor(this.theme.fog).color); }
  }

  // ---------------------------------------------------------------- Boden-Stücke
  private updateChunks(all: boolean): void {
    const map = this.map;
    if (!map) return;
    const cam = this.cameras.main;
    const vw = cam.width / cam.zoom, vh = cam.height / cam.zoom;
    const x0 = Math.floor((this.camX - vw / 2 - 64) / CH), x1 = Math.floor((this.camX + vw / 2 + 64) / CH);
    // unten mehr Rand: erhöhtes Gelände (Berge) ragt aus tieferen Stücken nach oben ins Bild
    const y0 = Math.floor((this.camY - vh / 2 - 64) / CH), y1 = Math.floor((this.camY + vh / 2 + 190) / CH);
    const minX = Math.floor(isoX(0, map.h) / CH), maxX = Math.floor(isoX(map.w, 0) / CH), maxY = Math.floor(isoY(map.w, map.h) / CH);
    let made = 0;
    for (let cy = Math.max(-1, y0); cy <= Math.min(maxY, y1); cy++) for (let cx = Math.max(minX, x0); cx <= Math.min(maxX, x1); cx++) {
      const id = cx + ',' + cy;
      const ex = this.chunks.get(id);
      if (ex) { ex.used = this.frameN; continue; }
      if (!all && made >= 2) continue;
      // mit Rand (links/rechts/unten GM): daraus nehmen die erhöhten Reihen ihre Oberseiten
      const c = document.createElement('canvas'); c.width = CH + GM * 2; c.height = CH + GM;
      const g = c.getContext('2d')!;
      paintGround(g, map, this.theme, cx * CH - GM, cy * CH, CH + GM * 2, CH + GM);
      const tag = `${map.id}|${id}|${Math.random().toString(36).slice(2, 7)}`;
      const key = `gchunk|${tag}`;
      this.textures.addCanvas(key, c);
      const img = this.add.image(cx * CH - GM, cy * CH, key).setOrigin(0).setDepth(0);
      const st = buildStrips(this, map, this.theme, this.cliffStyle, cx * CH, cy * CH, CH, c, cx * CH - GM, cy * CH, tag);
      this.chunks.set(id, { img, key, used: this.frameN, strips: st.imgs, skeys: st.keys, vis: true });
      made++;
    }
    // nur sichtbare Stücke zeichnen
    for (const ch of this.chunks.values()) {
      const vis = ch.used === this.frameN;
      if (vis !== ch.vis) { ch.vis = vis; ch.img.setVisible(vis); for (const s of ch.strips) s.setVisible(vis); }
    }
    // Alte Stücke entsorgen
    if (this.chunks.size > 40) {
      const old = [...this.chunks.entries()].sort((a, b) => a[1].used - b[1].used);
      for (let i = 0; i < old.length - 36; i++) { this.dropChunk(old[i][1]); this.chunks.delete(old[i][0]); }
    }
  }
  private dropChunk(c: { img: Phaser.GameObjects.Image; key: string; strips: Phaser.GameObjects.Image[]; skeys: string[] }): void {
    c.img.destroy(); this.textures.remove(c.key);
    for (const s of c.strips) s.destroy();
    for (const k of c.skeys) this.textures.remove(k);
  }

  // ---------------------------------------------------------------- Jedes Bild
  update(time: number, deltaMs: number): void {
    const dt = Math.min(0.1, deltaMs / 1000);
    this.fpsAcc += deltaMs; this.fpsN++;
    if (this.fpsAcc > 500) { this.fps = (this.fpsN * 1000) / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    this.frameN++;
    this.host?.tick(dt);
    const host = this.host;
    const w = host?.world;
    if (!host || !w || !this.map || !w.hero) { this.lightRT.setVisible(false); this.guide.clear(); return; }
    this.lightRT.setVisible(true);
    // Effekte der Welt abholen
    const heroId = w.hero.id;
    w.fx.drain((f) => this.fx.handle(f, w, heroId));
    this.actors.update(w.actors, host.heroGear(), heroId, host.showBars);
    for (const l of host.labels()) { const a = w.actors.find((q) => q.id === l.id); if (a) this.actors.setLabel(a, l.text); }
    this.fx.update(dt, w, this.zoom);
    // Kamera
    const o = host.camOverride;
    const tx = o ? isoX(o.x, o.y) : this.actors.heroSX;
    const ty = o ? isoY(o.x, o.y, this.map.heightAt(o.x, o.y)) - 20 : this.actors.heroSY - 26;
    const k = 1 - Math.exp(-dt * (o ? 2.5 : 9));
    this.camX += (tx - this.camX) * k; this.camY += (ty - this.camY) * k;
    if (Math.abs(tx - this.camX) > 600 || this.frameN < 3) { this.camX = tx; this.camY = ty; }
    const cam = this.cameras.main;
    const sh = this.fx.shake;
    const ox = sh > 0 ? (Math.random() - 0.5) * sh * 10 : 0, oy = sh > 0 ? (Math.random() - 0.5) * sh * 8 : 0;
    const zoomWant = this.zoom * (o ? o.zoom : 1);
    if (Math.abs(cam.zoom - zoomWant) > 0.01) cam.setZoom(cam.zoom + (zoomWant - cam.zoom) * Math.min(1, dt * 3));
    cam.centerOn(Math.round((this.camX + ox) * cam.zoom) / cam.zoom, Math.round((this.camY + oy) * cam.zoom) / cam.zoom);
    if (this.frameN % 4 === 0) this.updateChunks(false);
    if (this.frameN % 6 === 0) this.cullProps();
    this.occlusion(w);
    this.placeOverlays();
    this.guide.update(host.guide?.(dt) ?? null, time, cam, w.hero.x, w.hero.y);
    this.drawLight(w, time);
    this.drawWeather(dt);
    this.flashRect.setFillStyle(this.fx.flashColor, Math.min(0.6, this.fx.flash));
  }

  private cullProps(): void {
    const cam = this.cameras.main;
    const vw = cam.width / cam.zoom / 2 + 260, vh = cam.height / cam.zoom / 2 + 300;
    for (const p of this.props) {
      const v = Math.abs(p.img.x - this.camX) < vw && Math.abs(p.img.y - this.camY) < vh;
      if (v !== p.vis) { p.vis = v; p.img.setVisible(v); }
    }
  }
  /** Requisiten vor dem Helden durchsichtig machen */
  private occlusion(w: World): void {
    const h = w.hero, hs = h.x + h.y;
    const hx = this.actors.heroSX, hy = this.actors.heroSY - 24;
    for (const p of this.props) {
      if (!p.occl || !p.vis) continue;
      let want = 1;
      if (p.p.x + p.p.y > hs - 0.2) {
        const b = p.img.getBounds();
        if (hx > b.x + 4 && hx < b.right - 4 && hy > b.y && hy < b.bottom - 6) want = 0.35;
        // auch Gegner in der Nähe hinter Bäumen zeigen? (nur Held)
      }
      if (Math.abs(p.alpha - want) > 0.01) { p.alpha += (want - p.alpha) * 0.2; p.img.setAlpha(p.alpha); }
    }
  }

  private drawLight(w: World, time: number): void {
    const cam = this.cameras.main;
    const host = this.host!;
    const amb = host.ambient(this.theme);
    const rt = this.lightRT;
    const W = rt.width, H = rt.height;
    const scale = (cam.zoom / 4);
    const vx0 = cam.worldView.x, vy0 = cam.worldView.y;
    rt.clear();
    const ambC = Phaser.Display.Color.HexStringToColor(amb.amb);
    rt.fill(ambC.color, 1);
    rt.beginDraw();
    const L = this.lightImg;
    const put = (x: number, y: number, z: number, r: number, c: number, a: number) => {
      const sx = (isoX(x, y) - vx0) * scale, sy = (isoY(x, y, z) - vy0) * scale;
      const rad = r * PPU * scale;
      if (sx < -rad || sy < -rad || sx > W + rad || sy > H + rad) return;
      L.setScale((rad * 2) / 256, (rad * 1.4) / 256).setTint(c).setAlpha(a);
      rt.batchDraw(L, sx, sy, a, c);
    };
    // Held trägt Licht (nachts stärker)
    const h = w.hero;
    const gz = (x: number, y: number) => this.map!.heightAt(x, y);
    put(h.x, h.y, 0.8 + gz(h.x, h.y), 4.5 + host.heroLight * 3, 0xffd8a0, 0.35 + host.heroLight * 0.5);
    const tt = time / 1000;
    for (const l of this.staticLights) {
      const fl = 1 - l.flick * 0.12 * (Math.sin(tt * 9 + l.seed) * 0.5 + Math.sin(tt * 23 + l.seed * 3) * 0.5);
      put(l.x, l.y, 0.6 + l.z, l.r * fl, l.c, 0.9);
    }
    for (const l of this.fx.lights) put(l.x, l.y, 0.8 + gz(l.x, l.y), l.r, l.c, Math.min(1, (l.life / l.max) * l.i));
    // Wegweiser glimmt nachts
    for (const l of this.guide.lights) put(l.x, l.y, 0.1 + gz(l.x, l.y), 1.3, 0xffd98a, l.a);
    // Leuchtende Gegner (Irrlichter, Geister)
    for (const a of w.actors) if (a.alive && a.def?.color && (a.ghost || a.def.rank === 'boss' || a.def.rank === 'final')) put(a.x, a.y, 1 + gz(a.x, a.y), 3 + a.r * 2, Phaser.Display.Color.HexStringToColor(a.def.color).color, 0.5);
    rt.endDraw();
    rt.setAlpha(amb.dark > 0.02 ? 1 : 0);
  }

  private drawWeather(dt: number): void {
    const v = this.cameras.main.worldView;
    const W = v.width, H = v.height;
    for (const w of this.weather) {
      if (!w.img.visible) continue;
      w.x += w.vx * dt + Math.sin(this.frameN * 0.01 + w.s * 9) * 0.0004; w.y += w.vy * dt * 0.5;
      if (w.y > 1.05) { w.y = -0.05; w.x = Math.random(); } if (w.y < -0.05) { w.y = 1.05; w.x = Math.random(); }
      if (w.x < -0.05) w.x += 1.1; if (w.x > 1.05) w.x -= 1.1;
      w.img.setPosition(v.x + w.x * W, v.y + w.y * H).setScale(w.s);
    }
    for (const f of this.fog) {
      if (!f.img.visible) continue;
      f.x += f.vx * dt; if (f.x > 1.3) f.x = -0.3;
      f.img.setPosition(v.x + f.x * W, v.y + f.y * H).setScale(W / 48 * 0.5, H / 48 * 0.35).setAlpha(Math.max(0.08, this.theme.fogA));
    }
  }

  /** Bildschirm (CSS-Pixel) → Welt (für Maus-Zielen) */
  screenToWorld(cssX: number, cssY: number): { x: number; y: number } {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const p = this.cameras.main.getWorldPoint(cssX * dpr, cssY * dpr);
    // Iso zurückrechnen: X=(x−y)*32, Y=(x+y)*16
    // auf erhöhtem Boden: zweimal mit der Bodenhöhe am Schätzpunkt nachrechnen
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) {
      const a = p.x / 32, b = (p.y + z * PPU * 0.866) / 16;
      x = (a + b) / 2; y = (b - a) / 2;
      z = this.map ? this.map.heightAt(x, y) : 0;
    }
    return { x, y };
  }
  /** Welt → Bildschirm (CSS-Pixel) */
  worldToScreen(x: number, y: number, z = 0): { x: number; y: number } {
    const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const cam = this.cameras.main;
    const gz = this.map ? this.map.heightAt(x, y) : 0;
    const sx = (isoX(x, y) - cam.worldView.x) * cam.zoom, sy = (isoY(x, y, z + gz) - cam.worldView.y) * cam.zoom;
    return { x: sx / dpr, y: sy / dpr };
  }
}
