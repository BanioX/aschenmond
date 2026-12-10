/**
 * Die App: hält Einstellungen, Szene, laufende Partie und alle Oberflächen-Teile zusammen und setzt
 * SessionUi um. Ablauf: Titel → Spielstand → Gebiet. Pro Bild: Session (über die Szene), HUD, Touch,
 * Ringmenü, Gespräch, Zwischenszene, Lektion.
 */
import { Session, type SessionUi, catName, ELEM_NAMES, AMMO_NAMES } from '../play/session';
import type { WorldScene } from '../render/scene';
import type { Settings } from '../core/settings';
import { fresh, migrate, type SaveData } from '../core/save';
import type { Actor } from '../core/actor';
import { CATS, ELEMS, type Cat, type Elem } from '../core/types';
import { writeSlot, writeSettings, loadAllSlots } from '../platform/storage';
import { input } from '../input/input';
import { FOES } from '../data/foes';
import { audio } from '../audio/audio';
import { nav } from './nav';
import { h, toast } from './dom';
import { Hud } from './hud';
import { TouchControls } from './touch';
import { RingMenu, type RingItem, type RingPage } from './ring';
import { DialogBox, ScenePlayer } from './dialog';
import { Tutorial } from './tutorial';
import { setLang, tx } from '../i18n';
import { CATEGORIES } from '../data/categories';
import { AMMO, FORMS, SUMMONS } from '../data/arsenal';
import { ELEMENTS } from '../data/elements';
import { ITEMS } from '../data/items';
import { compare, equip, equipKeyFor, isEquipped, itemName, type EquipKey } from '../core/items';
import { t } from '../i18n';
import * as Menus from './menus';

const FORM_ICON: Record<string, string> = { wolf: 'form_wolf', crow: 'form_crow', golem: 'form_golem', spirit: 'form_spirit' };
const FORM_NAMES: Record<string, [string, string]> = { wolf: ['Schattenwolf', 'Shadow Wolf'], crow: ['Aschenkrähe', 'Ash Crow'], golem: ['Steinwächter', 'Stone Warden'], spirit: ['Mondgeist', 'Moon Spirit'] };
const SUMMON_NAMES: Record<string, [string, string]> = { boneguard: ['Knochenwächter', 'Bone Guard'], wisp: ['Irrlicht', 'Wisp'], ward: ['Bannkreis', 'Warding Circle'], thorns: ['Dornenranke', 'Thorn Vine'], mirror: ['Spiegelbild', 'Mirror Image'], gravehand: ['Grabeshand', 'Grave Hand'] };

export class App implements SessionUi {
  session: Session | null = null;
  hud: Hud;
  touch: TouchControls;
  ring = new RingMenu();
  dialog: DialogBox;
  scenes: ScenePlayer;
  tut: Tutorial;
  slot = 0;
  private lastT = performance.now();
  private loadingEl: HTMLElement | null = null;
  private dbgOn = false;
  menuOpen = false;

  constructor(public scene: WorldScene, public settings: Settings) {
    this.hud = new Hud(() => this.session);
    this.hud.onMap = () => this.openMenu('map');
    this.hud.onQuests = () => this.openMenu('quests');
    this.hud.onPause = () => this.openMenu('pause');
    this.hud.onInteract = () => this.session?.interact();
    this.touch = new TouchControls({
      settings,
      cat: () => this.session?.hero?.cat ?? 'blade',
      unlocked: (c) => this.session?.unlockedCat(c) ?? true,
      selectCat: (c) => this.session?.selectCat(c),
      openRing: (c, ptr) => this.openRing(c, ptr),
      gesture: (g) => this.session?.touchGestures.push(g),
      interact: () => this.session?.interact(),
      potion: () => this.session?.quaff(),
      potions: () => this.session ? ['potion_hp', 'potion_big_hp', 'potion_mp', 'elixir'].reduce((n, id) => n + this.session!.count(id), 0) : 0,
      near: () => this.session?.near?.label ?? null,
      active: () => this.session?.mode === 'play',
    });
    this.dialog = new DialogBox(() => this.session!);
    this.scenes = new ScenePlayer(() => this.session!);
    this.tut = new Tutorial(() => this.session);
    this.applySettings();
    window.addEventListener('keydown', (e) => {
      if (this.dialog.open && /^Digit[1-9]$/.test(e.code)) this.dialog.key(Number(e.code.slice(5)) - 1);
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.session?.autosave(); audio.setPaused(true); } else audio.setPaused(false); });
    const loop = () => { this.frame(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  // ================================================================= Einstellungen
  applySettings(): void {
    const S = this.settings;
    setLang(S.lang);
    audio.setVolumes(S.music, S.sfx, S.ambience);
    input.keys = structuredClone(S.keys);
    input.pad = { ...S.pad };
    input.setGestureCfg(S.gesture);
    document.documentElement.style.setProperty('--r-ui', String(S.textSize));
    document.body.classList.toggle('cb', S.cbElem);
    this.ring.vibration = S.vibration;
    const fx = this.scene.fx;
    if (fx) { fx.numbersOn = S.dmgNumbers; fx.reduceFlash = S.reduceFlash; fx.cb = S.cbElem; fx.shakeMul = S.shake; }
    this.touch.layout();
    if (this.session) this.session.settings = S;
  }
  saveSettings(): void { writeSettings(this.settings); this.applySettings(); }

  // ================================================================= Ablauf
  async boot(): Promise<void> {
    if (new URLSearchParams(location.search).has('stress')) { await this.stress(); return; }
    await Menus.title(this);
  }

  /** Stresstest (?stress): 80 Gegner um den Helden, Debug-Anzeige an, ohne Spielstand zu schreiben */
  private async stress(): Promise<void> {
    const n = Number(new URLSearchParams(location.search).get('stress')) || 80;
    const s = fresh('normal');
    Session.newSave(s);
    s.map = 'sturmklippen';
    await this.start(s, -1, false, true);
    const sess = this.session!, w = sess.world!;
    const h = w.hero;
    h.hpMax = h.hp = 1e6;
    const pool = Object.keys(FOES).filter((k) => FOES[k].rank === 'minion' && FOES[k].ch === 1).slice(0, 6);
    for (let i = 0; i < n; i++) {
      const a0 = i * 2.39996, rr = 3 + (i % 10) * 0.9;
      let x = h.x + Math.cos(a0) * rr, y = h.y + Math.sin(a0) * rr;
      if (!w.map.free(x, y, 0.4)) { x = h.x; y = h.y; }
      w.spawn(pool[i % pool.length], x, y).aggro = true;
    }
    await this.scene.bakeAll(pool.map((id) => sess.lookFor(id)).filter((r): r is NonNullable<typeof r> => !!r));
    this.dbgOn = true; sess.debug = true;
  }

  async newGame(slot: number, diff: SaveData['diff']): Promise<void> {
    const s = fresh(diff);
    Session.newSave(s);
    this.slot = slot;
    this.settings.lastSlot = slot; writeSettings(this.settings);
    writeSlot(slot, s);
    await this.start(s, slot, true);
  }
  async loadGame(slot: number, data?: SaveData): Promise<void> {
    const all = await loadAllSlots();
    const s = data ?? all[slot];
    if (!s) return;
    this.slot = slot;
    this.settings.lastSlot = slot; writeSettings(this.settings);
    await this.start(migrate(s), slot, false);
  }

  private async start(s: SaveData, slot: number, isNew: boolean, temp = false): Promise<void> {
    Menus.closeAll();
    this.showLoading(0, '');
    const sess = new Session(s, slot, this.settings, this.scene, this, temp ? () => {} : (d) => writeSlot(slot, d));
    sess.ringReq = (c) => this.openRing(c, null);
    sess.uiReq = (w) => { if (w === 'debug') { this.dbgOn = !this.dbgOn; sess.debug = this.dbgOn; } else this.openMenu(w === 'pause' ? 'pause' : w); };
    this.session = sess;
    this.scene.host = sess;
    await sess.enter(s.map);
    this.hideLoading();
    this.hud.show(true);
    this.hud.changed();
    this.touch.show(true);
    input.inGame = true;
    if (isNew) this.scenes.play('ch1_open');
  }

  /** Zurück zum Titel (vorher speichern) */
  async quitToTitle(): Promise<void> {
    this.session?.autosave();
    this.tut.stop(); this.ring.close(); this.dialog.end();
    this.session = null;
    this.hud.show(false); this.touch.show(false);
    input.inGame = false;
    this.scene.clearMap();
    await Menus.title(this);
  }

  // ================================================================= Bild für Bild
  private frame(): void {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.lastT) / 1000);
    this.lastT = now;
    const s = this.session;
    if (!s) { input.inGame = false; input.poll(); return; }
    input.inGame = s.mode === 'play' && !this.menuOpen;
    this.hud.update();
    this.touch.root.classList.toggle('busy', (s.mode !== 'play' && s.mode !== 'ring') || this.menuOpen);
    this.touch.update();
    this.ring.update();
    this.dialog.tick();
    this.scenes.update(dt);
    this.tut.update();
    if (this.ring.isOpen && s.mode !== 'ring' && s.mode === 'play') s.mode = 'ring';
  }

  // ================================================================= Ringmenü
  openRing(cat: Cat | null, ptr: { id: number; x: number; y: number } | null): void {
    const s = this.session;
    if (!s || !s.hero || (s.mode !== 'play' && s.mode !== 'ring')) return;
    if (this.ring.isOpen) { this.ring.close(); return; }
    const pages = cat ? this.catPages(cat) : this.mainPages();
    if (!pages.length || !pages.some((p) => p.items.length)) { s.ui.toast(tx(['Nichts zur Auswahl', 'Nothing to choose']), 'info'); return; }
    s.mode = 'ring';
    this.touch.reset();
    this.ring.open(pages, { ptr, onClose: () => { if (s.mode === 'ring') s.mode = 'play'; this.hud.changed(); } });
  }

  private weaponPage(s: Session, key: EquipKey, cat: Cat): RingItem[] {
    const out: RingItem[] = [];
    for (const it of s.save.bag) {
      const b = ITEMS[it.base]; if (!b) continue;
      if (b.slot !== 'weapon' && b.slot !== 'shield') continue;
      const k = equipKeyFor(s.save, b);
      if (k !== key) continue;
      const cur = s.save.equip[key] !== undefined ? s.save.bag.find((q) => q.uid === s.save.equip[key]) ?? null : null;
      out.push({
        id: 'it' + it.uid, label: tx(itemName(it)), icon: b.icon, on: isEquipped(s.save, it.uid), gem: CATEGORIES[cat].gem,
        info: () => {
          const box = h('div.stats');
          if (b.desc) box.appendChild(h('div', { style: 'font-style:italic;margin-bottom:4px' }, tx(b.desc)));
          for (const d of compare(it, cur === it ? null : cur)) {
            const k2 = d.key.startsWith('stat.') ? d.key : d.key;
            const name = t(k2);
            const sign = cur && cur !== it ? (d.d > 0 ? '.up' : d.d < 0 ? '.down' : '') : '';
            box.appendChild(h('div', name + ': ' + fmt(d.a) + (sign ? '' : ''), sign ? h('span' + sign, ` (${d.d > 0 ? '+' : ''}${fmt(d.d)})`) : null));
          }
          return box;
        },
        act: () => { equip(s.save, it.uid, key); s.refreshStats(); s.selectCat(cat); },
      });
    }
    return out;
  }

  private catPages(cat: Cat): RingPage[] {
    const s = this.session!, sv = s.save;
    const title = catName(cat);
    switch (cat) {
      case 'blade': return [{ title, items: this.weaponPage(s, 'blade', 'blade') }];
      case 'shield': return [{ title, items: this.weaponPage(s, 'shield', 'shield') }];
      case 'ranged': return [{ title, items: this.weaponPage(s, 'ranged', 'ranged') }];
      case 'rune': {
        const pages: RingPage[] = [{ title, items: this.weaponPage(s, 'rune', 'rune') }];
        // Verzauberung je Richtung (links: oben, rechts, unten, links)
        const dirs = [tx(['oben', 'up']), tx(['rechts', 'right']), tx(['unten', 'down']), tx(['links', 'left'])];
        const items: RingItem[] = [];
        for (let d = 0; d < 4; d++) {
          const cur = sv.pick.enchants[d];
          items.push({ id: 'en' + d, label: `${dirs[d]}: ${tx(ELEM_NAMES[cur])}`, icon: 'el_' + cur, gem: ELEMENTS[cur].color, info: () => tx(['Wählen, um das Element dieser Richtung zu wechseln', 'Select to change the element of this direction']),
            act: () => { const have = sv.unlocked.orbs.length ? sv.unlocked.orbs : (['fire'] as Elem[]); const i = have.indexOf(cur); sv.pick.enchants[d] = have[(i + 1) % have.length]; s.refreshStats(); this.openRing('rune', null); } });
        }
        pages.push({ title: tx(['Verzauberungen', 'Enchantments']), items });
        return pages;
      }
      case 'form': return [{ title, items: (Object.keys(FORMS) as (keyof typeof FORMS)[]).map((id) => ({
        id, label: tx(FORM_NAMES[id]), icon: FORM_ICON[id], lock: !sv.unlocked.forms.includes(id), on: sv.pick.form === id, gem: CATEGORIES.form.gem,
        info: () => `${tx(['Mana', 'Mana'])} ${FORMS[id].mp} + ${FORMS[id].drain}/s · ${tx(['Tempo', 'Speed'])} ×${FORMS[id].speed}${FORMS[id].fly ? ' · ' + tx(['fliegt', 'flies']) : ''}${FORMS[id].ghost ? ' · ' + tx(['körperlos', 'incorporeal']) : ''}`,
        act: () => { sv.pick.form = id; s.refreshStats(); s.selectCat('form'); },
      })) }];
      case 'ammo': return [{ title, items: Object.keys(AMMO).map((id) => ({
        id, label: tx(AMMO_NAMES[id] ?? [id, id]), icon: 'ammo_' + id, count: String(sv.ammo[id] ?? 0), lock: !sv.unlocked.ammo.includes(id), on: sv.pick.ammo === id, gem: AMMO[id].color,
        info: () => `×${AMMO[id].mult} ${tx(['Schaden', 'damage'])}${AMMO[id].status ? ' · ' + t('st.' + AMMO[id].status!.id) : ''}`,
        act: () => { sv.pick.ammo = id; s.refreshStats(); s.selectCat('ammo'); },
      })) }];
      case 'orb': return [{ title, items: ELEMS.map((e) => ({
        id: e, label: tx(ELEM_NAMES[e]), icon: 'el_' + e, lock: !sv.unlocked.orbs.includes(e), on: sv.pick.orb === e, gem: ELEMENTS[e].color,
        info: () => tx(ELEM_DESC[e]),
        act: () => { sv.pick.orb = e; s.refreshStats(); s.selectCat('orb'); },
      })) }];
      case 'summon': return [{ title, items: Object.keys(SUMMONS).map((id) => ({
        id, label: tx(SUMMON_NAMES[id] ?? [id, id]), icon: 'sum_' + id, lock: !sv.unlocked.summons.includes(id), on: sv.pick.summon === id, gem: SUMMONS[id].color,
        info: () => `${tx(['Mana', 'Mana'])} ${SUMMONS[id].mp} · ${SUMMONS[id].dur} s`,
        act: () => { sv.pick.summon = id; s.refreshStats(); s.selectCat('summon'); },
      })) }];
    }
  }

  private mainPages(): RingPage[] {
    const s = this.session!, sv = s.save;
    const pages: RingPage[] = [];
    pages.push({ title: tx(['Künste', 'Arts']), items: CATS.map((c) => ({ id: c, label: catName(c), icon: 'cat_' + c, gem: CATEGORIES[c].gem, on: s.hero?.cat === c, lock: !s.unlockedCat(c), act: () => s.selectCat(c) })) });
    const pots: RingItem[] = [];
    for (const id of ['potion_hp', 'potion_big_hp', 'potion_mp', 'potion_sta', 'elixir', 'antidote', 'tonic']) {
      const n = s.count(id); const b = ITEMS[id];
      if (!n || !b) continue;
      pots.push({ id, label: tx(b.name ?? [id, id]), icon: b.icon, count: '×' + n, info: () => b.desc ? tx(b.desc) : '', act: () => s.quaff(id) });
    }
    if (pots.length) pages.push({ title: tx(['Tränke', 'Potions']), items: pots });
    for (const a of s.companions()) {
      const id = a.name;
      const ords: [string, [string, string], 'follow' | 'attack' | 'hold' | 'retreat' | 'ability'][] = [['cmd_follow', ['Folgen', 'Follow'], 'follow'], ['cmd_attack', ['Angreifen', 'Attack'], 'attack'], ['cmd_hold', ['Halten', 'Hold'], 'hold'], ['cmd_retreat', ['Rückzug', 'Retreat'], 'retreat'], ['cmd_ability', ['Fähigkeit', 'Ability'], 'ability']];
      pages.push({ title: a.name ? Menus.compName(id) : '', items: ords.map(([ic, nm, o]) => ({ id: o, label: tx(nm), icon: ic, on: sv.party.orders[id] === o, act: () => s.order(id, o) })) });
    }
    pages.push({ title: tx(['Menü', 'Menu']), items: [
      { id: 'map', label: tx(['Karte', 'Map']), icon: 'ui_map', act: () => this.openMenu('map') },
      { id: 'quests', label: tx(['Aufgaben', 'Quests']), icon: 'ui_quests', act: () => this.openMenu('quests') },
      { id: 'char', label: tx(['Held', 'Hero']), icon: 'ui_char', act: () => this.openMenu('char') },
      { id: 'codex', label: tx(['Kodex', 'Codex']), icon: 'ui_codex', act: () => this.openMenu('codex') },
      { id: 'settings', label: tx(['Einstellungen', 'Settings']), icon: 'ui_settings', act: () => this.openMenu('settings') },
    ] });
    return pages;
  }

  // ================================================================= Menüs im Spiel
  openMenu(w: 'pause' | 'map' | 'quests' | 'char' | 'codex' | 'settings'): void {
    const s = this.session;
    if (!s || this.menuOpen || (s.mode !== 'play' && s.mode !== 'ring')) return;
    if (this.ring.isOpen) this.ring.close();
    this.menuOpen = true;
    s.mode = 'menu';
    this.touch.reset();
    audio.sfx('ui_open');
    const done = () => { this.menuOpen = false; if (s.mode === 'menu') s.mode = 'play'; this.hud.changed(); };
    Menus.inGame(this, w, done);
  }

  // ================================================================= SessionUi
  toast(text: string, kind?: 'quest' | 'loot' | 'info' | 'warn' | 'level'): void {
    const ic = kind === 'quest' ? 'ui_quest_mark' : kind === 'loot' ? 'ui_items' : kind === 'level' ? 'ui_char' : undefined;
    toast(text, ic);
    const last = document.querySelector('.toasts .toast:last-child');
    if (last && kind) last.classList.add(kind);
  }
  talk(npc: string, id: string): void { this.touch.reset(); this.dialog.start(npc, id); }
  cutscene(id: string): void { this.touch.reset(); this.scenes.play(id); }
  shop(id: string): void { this.whenFree(() => Menus.shop(this, id)); }
  smith(): void { this.whenFree(() => Menus.smith(this)); }
  rest(): void { /* Altar: Toast und Heilung macht die Session */ }
  dead(): void { Menus.dead(this); }
  boss(a: Actor | null, name: string): void { this.hud.setBoss(a, name); }
  ending(id: string): void { this.whenFree(() => Menus.ending(this, id)); }
  loading(p: number, label: string): void { this.showLoading(p, label); }
  areaTitle(name: string, sub: string): void { this.hud.areaTitle(name, sub); this.hideLoading(); }
  changed(): void { this.hud.changed(); }
  train(): void { setTimeout(() => this.tut.next(), 60); }

  /** Nach Gespräch/Szene ausführen */
  private whenFree(fn: () => void): void {
    const go = () => { if (this.dialog.open || this.scenes.open) { setTimeout(go, 120); return; } fn(); };
    setTimeout(go, 30);
  }

  showLoading(p: number, label: string): void {
    if (!this.loadingEl) {
      this.loadingEl = h('div.screen.opaque', { style: 'z-index:60' }, h('div', { style: 'text-align:center' }, h('h2', { style: 'font-weight:normal;letter-spacing:.12em;color:var(--silver-hi);margin:0 0 12px' }, ''), h('div.bar', { style: 'width:min(60vw,320px);height:6px;margin:auto' }, h('i.v', { style: 'background:linear-gradient(90deg,#6a5d4a,#d8b25a);transform-origin:left;transform:scaleX(0)' }))));
      document.getElementById('ui')!.appendChild(this.loadingEl);
    }
    (this.loadingEl.querySelector('h2') as HTMLElement).textContent = label;
    (this.loadingEl.querySelector('i.v') as HTMLElement).style.transform = `scaleX(${Math.max(0.02, p)})`;
  }
  hideLoading(): void { this.loadingEl?.remove(); this.loadingEl = null; }
}

const ELEM_DESC: Record<Elem, [string, string]> = {
  fire: ['Brennt. Mit Wind ein Feuersturm, auf Eis Zersplittern.', 'Burns. With wind a firestorm, on ice it shatters.'],
  ice: ['Kühlt und friert ein. Gefrorene zersplittern unter Schlägen.', 'Chills and freezes. The frozen shatter under blows.'],
  storm: ['Schockt und springt über. Nass oder vergiftet: Überladung.', 'Shocks and arcs. Wet or poisoned: overload.'],
  earth: ['Wirft um und schützt mit Steinhaut.', 'Knocks down and shields with stoneskin.'],
  wind: ['Stößt weg, macht schnell. Facht Feuer an.', 'Pushes away, grants haste. Fans fire.'],
  poison: ['Vergiftet über Zeit, schwächt. Mit Feuer: Explosion.', 'Poisons over time, weakens. With fire: explosion.'],
  light: ['Blendet, heilt. Doppelter Schaden an Untoten.', 'Blinds, heals. Double damage to the undead.'],
  shadow: ['Verflucht und entzieht Leben. Stärker bei Neumond.', 'Curses and drains life. Stronger at new moon.'],
};
function fmt(v: number): string { return Math.abs(v) < 1 && v !== 0 ? Math.round(v * 100) + '%' : String(Math.round(v * 10) / 10); }
void nav; void ELEM_NAMES;
