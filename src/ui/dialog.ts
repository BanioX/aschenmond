/**
 * Gespräche (Porträt, Text mit Schreibmaschinen-Effekt und Sprech-Blips, Antworten mit Ton-Symbol)
 * und Zwischenszenen (Kamera, Sprecher, Bilder, Titel, Effekte), überspringbar.
 */
import type { Session } from '../play/session';
import { heroLook } from '../play/look';
import { entryNode, nodeById, optionsOf, pickOption, type Dialog, type DlgNode, type DlgOpt, type SceneStep } from '../core/story';
import { COMPANIONS, DIALOGS, NPCS, QUESTS, SCENES } from '../data/story';
import { FOES } from '../data/foes';
import { renderStill, type Look } from '../render/bake';
import { audio } from '../audio/audio';
import type { Track } from '../audio/api';
import { input, type NavEvent } from '../input/input';
import { nav } from './nav';
import { h, icon } from './dom';
import { tx } from '../i18n';
// Story-Bilder werden nachgeladen (eigener Teil des Bundles)
type StoryArt = { paintStory: (id: string, c: HTMLCanvasElement) => void; paintTitle: (c: HTMLCanvasElement, t: number) => void };
const storyMods = import.meta.glob<StoryArt>('../art/story.ts');
let storyArt: StoryArt | null = null;
export async function loadStoryArt(): Promise<StoryArt | null> {
  if (storyArt) return storyArt;
  const f = storyMods['../art/story.ts'];
  if (!f) return null;
  try { storyArt = await f(); } catch { storyArt = null; }
  return storyArt;
}
function paintStory(id: string, c: HTMLCanvasElement): void {
  if (storyArt) { storyArt.paintStory(id, c); return; }
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#1a1620'); gr.addColorStop(1, '#070506');
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#c8ccd8'; g.beginPath(); g.arc(c.width * 0.7, c.height * 0.3, c.height * 0.12, 0, Math.PI * 2); g.fill();
  void loadStoryArt().then((a) => { if (a && c.isConnected) a.paintStory(id, c); });
}

/** Wer spricht: Name, Titel, Aussehen, Stimme */
export function speaker(s: Session, who: string): { name: string; title: string; look: Look | null; voice: number } {
  if (!who) return { name: '', title: '', look: null, voice: 1 };
  if (who === 'hero') return { name: 'Taren', title: '', look: heroLook(s.save), voice: 1 };
  const comp = COMPANIONS[who];
  const n = NPCS[who] ?? (comp ? NPCS[comp.npc] : undefined);
  if (n) return { name: tx(n.name), title: n.title ? tx(n.title) : '', look: n.look, voice: n.voice ?? 1 };
  const f = FOES[who];
  if (f) return { name: f.name ? tx(f.name) : who, title: '', look: f.look, voice: 0.7 };
  return { name: who, title: '', look: null, voice: 1 };
}

const portraitCache = new Map<string, HTMLCanvasElement>();
/** Brustbild aus dem Figuren-Rig: groß gerendert, oberer Teil ausgeschnitten */
export function portrait(look: Look, key: string, mood = 'calm'): HTMLCanvasElement {
  const ck = key + '|' + mood;
  const hit = portraitCache.get(ck);
  if (hit) { const c = document.createElement('canvas'); c.width = hit.width; c.height = hit.height; c.getContext('2d')!.drawImage(hit, 0, 0); return c; }
  const tmp = document.createElement('canvas'); tmp.width = 220; tmp.height = 300;
  try { renderStill(look, mood === 'angry' ? 'block' : 'idle', 0.1, 1, 2.6, tmp); } catch { /* leeres Porträt */ }
  const g = tmp.getContext('2d', { willReadFrequently: true })!;
  const d = g.getImageData(0, 0, tmp.width, tmp.height).data;
  let top = tmp.height, l = tmp.width, r = 0, bot = 0;
  for (let y = 0; y < tmp.height; y++) for (let x = 0; x < tmp.width; x++) if (d[(y * tmp.width + x) * 4 + 3] > 20) { if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; }
  const out = document.createElement('canvas'); out.width = 96; out.height = 120;
  const o = out.getContext('2d')!;
  o.imageSmoothingEnabled = false;
  if (bot > top) {
    const fh = bot - top, cut = Math.max(40, Math.round(fh * 0.5));
    const cx = (l + r) / 2, cw = cut * 0.8;
    o.drawImage(tmp, cx - cw / 2, top - 4, cw, cut, 0, 0, 96, 120);
  }
  portraitCache.set(ck, out);
  const c = document.createElement('canvas'); c.width = 96; c.height = 120; c.getContext('2d')!.drawImage(out, 0, 0);
  return c;
}

const TONES: Record<string, string> = { ask: '?', kind: '♥', hard: '!', lie: '~', deal: '◈', leave: '›' };

export class DialogBox {
  private root: HTMLElement | null = null;
  private d: Dialog | null = null;
  private node: DlgNode | null = null;
  private typing = 0; private full = ''; private shown = 0; private txtEl: HTMLElement | null = null;
  private blipT = 0;
  private voice = 1;
  private offNav: (() => void) | null = null;
  private scope: { root: HTMLElement; onBack: () => void } | null = null;
  onClose: (() => void) | null = null;

  constructor(private s: () => Session) {}
  get open(): boolean { return !!this.root; }

  start(npc: string, id: string): void {
    const d = DIALOGS[id];
    if (!d) return;
    const s = this.s();
    this.d = d;
    s.mode = 'dialog';
    input.inGame = false;
    const n = entryNode(d, s);
    if (!n) { this.end(); return; }
    void npc;
    this.show(n);
    this.offNav = input.onNav((e) => this.navKey(e));
  }

  private show(n: DlgNode): void {
    const s = this.s();
    this.node = n;
    s.applyFx(n.fx);
    const sp = speaker(s, n.who);
    this.voice = sp.voice;
    if (this.root) { if (this.scope) nav.pop(this.scope as never); this.root.remove(); }
    const por = h('div.por');
    if (sp.look) por.appendChild(portrait(sp.look, n.who, n.mood));
    this.txtEl = h('div.txt');
    this.full = tx(n.text);
    this.shown = 0;
    this.typing = 1;
    const opts = optionsOf(this.d!, n, s);
    const optBox = h('div.opts');
    const body = h('div.body', sp.name ? h('div.who', sp.name, sp.title ? h('small', sp.title) : null) : null, this.txtEl, optBox);
    const root = h('div.dlg.frame' + (sp.look ? '' : '.narr'), { onclick: (e: Event) => { if ((e.target as HTMLElement).closest('.opt')) return; this.advance(); } }, por, body);
    document.getElementById('ui')!.appendChild(root);
    this.root = root;
    const finishOpts = () => {
      optBox.innerHTML = '';
      if (opts.length) {
        opts.forEach((o, i) => {
          const b = h('button.btn.opt' + (o.once ? '' : ''), { onclick: (e: Event) => { e.stopPropagation(); this.pick(o); } }, h('span.tone', o.tone ? TONES[o.tone] ?? '' : '›'), h('span', `${i + 1}. ${tx(o.text)}`));
          if (o.tone && TONES[o.tone]) b.title = o.tone;
          optBox.appendChild(b);
        });
        this.scope = { root: optBox, onBack: () => { /* Gespräch nicht per Zurück verlassen, wenn Antworten offen */ } };
        nav.push(this.scope as never);
      } else {
        optBox.appendChild(h('div.more', '▼'));
      }
    };
    (root as unknown as { _fin: () => void })._fin = finishOpts;
    if (s.settings.textSize >= 0 && this.full.length < 2) { this.shown = this.full.length; }
    this.tick();
  }

  /** Text tippen (vom Spiel-Takt aufgerufen) */
  tick(): void {
    if (!this.root || !this.txtEl || !this.typing) return;
    this.shown = Math.min(this.full.length, this.shown + 1.6);
    const n = Math.floor(this.shown);
    this.txtEl.textContent = this.full.slice(0, n);
    const now = performance.now();
    if (now - this.blipT > 70 && /\S/.test(this.full[n - 1] ?? '')) { this.blipT = now; audio.sfx('text_blip', { pitch: this.voice * (0.95 + Math.random() * 0.1), vol: 0.35 }); }
    if (n >= this.full.length) { this.typing = 0; (this.root as unknown as { _fin: () => void })._fin(); }
  }

  private advance(): void {
    if (!this.node) return;
    if (this.typing) { this.shown = this.full.length; this.tick(); return; }
    const s = this.s();
    const opts = optionsOf(this.d!, this.node, s);
    if (opts.length) return;
    audio.sfx('dialog_next', { vol: 0.5 });
    const nx = this.node.next ? nodeById(this.d!, this.node.next) : null;
    if (nx) this.show(nx); else this.end();
  }
  private pick(o: DlgOpt): void {
    const s = this.s();
    audio.sfx('ui_click');
    const nx = pickOption(this.d!, this.node!, o, s, QUESTS);
    s.storyEvent(null);
    if (!this.root) return; // Wirkung hat das Gespräch beendet (z. B. Szene)
    if (nx) this.show(nx); else this.end();
  }
  private navKey(e: NavEvent): void {
    if (!this.root) return;
    if (e === 'confirm' && (this.typing || !optionsOf(this.d!, this.node!, this.s()).length)) this.advance();
    if (e === 'back' && !this.typing && !optionsOf(this.d!, this.node!, this.s()).length) this.end();
  }
  /** Zahlentasten wählen Antworten */
  key(n: number): void {
    if (!this.root || this.typing) return;
    const opts = optionsOf(this.d!, this.node!, this.s());
    if (opts[n]) this.pick(opts[n]);
  }

  end(): void {
    if (this.scope) { nav.pop(this.scope as never); this.scope = null; }
    this.root?.remove(); this.root = null;
    this.offNav?.(); this.offNav = null;
    this.d = null; this.node = null;
    const s = this.s();
    if (s.mode === 'dialog') s.mode = 'play';
    input.inGame = s.mode === 'play';
    s.storyEvent(null);
    s.ui.changed();
    this.onClose?.();
  }
}

/** Zwischenszene: Schritte nacheinander, Tippen/Bestätigen geht weiter, „Überspringen“ wendet nur noch die Effekte an */
export class ScenePlayer {
  private root: HTMLElement | null = null;
  private steps: SceneStep[] = [];
  private i = 0;
  private wait = 0;
  private waitTap = false;
  private cap: HTMLElement | null = null;
  private imgBox: HTMLElement | null = null;
  private dlg: HTMLElement | null = null;
  private ttl: HTMLElement | null = null;
  private offNav: (() => void) | null = null;
  private done: (() => void) | null = null;
  private prevMode: Session['mode'] = 'play';

  constructor(private s: () => Session) {}
  get open(): boolean { return !!this.root; }

  play(id: string, done?: () => void): void {
    const def = SCENES[id];
    if (!def) { done?.(); return; }
    const s = this.s();
    this.steps = def.steps; this.i = 0; this.wait = 0; this.waitTap = false;
    this.done = done ?? null;
    this.prevMode = s.mode === 'scene' ? 'play' : s.mode === 'loading' ? 'play' : s.mode;
    s.mode = 'scene';
    input.inGame = false;
    this.root = h('div.scene-veil', { onclick: () => this.tap() }, h('div.bars-top'), h('div.bars-bot'),
      h('button.btn.small.skip', { onclick: (e: Event) => { e.stopPropagation(); this.skip(); } }, tx(['Überspringen', 'Skip'])));
    document.getElementById('ui')!.appendChild(this.root);
    this.offNav = input.onNav((e) => { if (e === 'confirm') this.tap(); if (e === 'back' || e === 'pause') this.skip(); });
    this.next();
  }

  private clearLayers(): void {
    this.cap?.remove(); this.cap = null;
    this.dlg?.remove(); this.dlg = null;
    this.ttl?.remove(); this.ttl = null;
  }

  private next(): void {
    const s = this.s();
    while (this.root && this.i < this.steps.length) {
      const st = this.steps[this.i++];
      if ('cam' in st) { const [x, y, z, d] = st.cam; s.camOverride = { x, y, zoom: z }; if (d > 0) { this.wait = d; return; } }
      else if ('say' in st) {
        this.clearLayers();
        const sp = speaker(s, st.say);
        const txt = h('div.txt', tx(st.text));
        const por = h('div.por');
        if (sp.look) por.appendChild(portrait(sp.look, st.say, st.mood));
        this.dlg = h('div.dlg.frame' + (sp.look ? '' : '.narr'), por, h('div.body', sp.name ? h('div.who', sp.name) : null, txt, h('div.more', '▼')));
        this.dlg.style.bottom = 'calc(9vh + 8px)';
        this.root.appendChild(this.dlg);
        audio.sfx('text_blip', { pitch: sp.voice, vol: 0.4 });
        this.waitTap = true; return;
      } else if ('image' in st) {
        this.clearLayers();
        if (!this.imgBox) { this.imgBox = h('div.img'); this.root.insertBefore(this.imgBox, this.root.firstChild); }
        this.imgBox.innerHTML = '';
        const c = document.createElement('canvas'); c.width = 480; c.height = 270;
        paintStory(st.image, c);
        c.style.width = 'min(100vw, calc(82vh * 16 / 9))';
        this.imgBox.appendChild(c);
        this.cap = h('div.cap', tx(st.text));
        this.root.appendChild(this.cap);
        this.waitTap = true; return;
      } else if ('wait' in st) { this.wait = st.wait; return; }
      else if ('fx' in st) { s.applyFx(st.fx); s.storyEvent(null); }
      else if ('move' in st) { const a = s.world?.actors.find((q) => q.npc === st.move || q.name === st.move); if (a) { a.x = st.x; a.y = st.y; } }
      else if ('anim' in st) { /* kurze Gesten der Figuren: werden von der KI-Animation übernommen */ }
      else if ('flash' in st) { s.scene.fx.flash = s.settings.reduceFlash ? 0.25 : 0.8; s.scene.fx.flashColor = parseInt(st.flash.slice(1), 16); }
      else if ('shake' in st) { s.scene.fx.shake = Math.max(s.scene.fx.shake, st.shake * s.settings.shake * 20); }
      else if ('music' in st) audio.music(st.music as Track);
      else if ('title' in st) {
        this.clearLayers();
        if (this.imgBox) { this.imgBox.remove(); this.imgBox = null; }
        this.ttl = h('div.ttl', h('div', h('h2', tx(st.title)), st.sub ? h('div.rune-line') : null, st.sub ? h('p', { style: 'font-style:italic;color:#b9b4ae;margin:6px 0 0' }, tx(st.sub)) : null));
        this.root.appendChild(this.ttl);
        this.wait = 2.6; this.waitTap = true; return;
      }
    }
    if (this.root && this.i >= this.steps.length) this.end();
  }

  /** Jedes Bild */
  update(dt: number): void {
    if (!this.root) return;
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; this.waitTap = false; this.next(); } }
  }
  private tap(): void {
    if (!this.root) return;
    if (this.wait > 0 && !this.waitTap) return;
    this.wait = 0; this.waitTap = false;
    audio.sfx('dialog_next', { vol: 0.4 });
    this.next();
  }
  private skip(): void {
    const s = this.s();
    while (this.i < this.steps.length) { const st = this.steps[this.i++]; if ('fx' in st) { s.applyFx(st.fx); } if ('music' in st && this.i === this.steps.length) audio.music(st.music as Track); }
    s.storyEvent(null);
    this.end();
  }
  private end(): void {
    const s = this.s();
    this.clearLayers();
    this.root?.remove(); this.root = null; this.imgBox = null;
    this.offNav?.(); this.offNav = null;
    s.camOverride = null;
    if (s.mode === 'scene') s.mode = this.prevMode === 'dialog' ? 'play' : this.prevMode;
    input.inGame = s.mode === 'play';
    if (s.def) audio.music((s.def.music as Track) ?? 'none');
    s.ui.changed();
    const d = this.done; this.done = null; d?.();
  }
}
void icon;
