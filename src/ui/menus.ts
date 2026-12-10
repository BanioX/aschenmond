/**
 * Bildschirme in DOM: Titel, Spielstände, Einstellungen, Pause, Held (Werte, Ausrüstung, Meisterschaft),
 * Aufgaben, Karte, Kodex, Händler, Schmied, Tod, Ende/Neues Spiel+, Mitwirkende.
 * Alle mit Maus, Touch, Tastatur und Gamepad bedienbar (Fokus-Navigation über nav.ts).
 */
import type { App } from './app';
import type { Session } from '../play/session';
import { AMMO_NAMES, catName, ELEM_NAMES } from '../play/session';
import { nav } from './nav';
import { loadStoryArt } from './dialog';
import { h, icon, iconFit, fmtTime } from './dom';
import { glyph } from './glyphs';
import { input } from '../input/input';
import { audio } from '../audio/audio';
import { tx, t, getLang } from '../i18n';
import { slotInfo, migrate, newGamePlusData, type SaveData } from '../core/save';
import { loadAllSlots, deleteSlot, exportSave, importSave, writeSlot, SLOTS, platformName } from '../platform/storage';
import { DEFAULT_KEYS, DEFAULT_PAD, DEFAULT_SETTINGS, type Action } from '../core/settings';
import { DEFAULT_GESTURE } from '../core/gesture';
import { ATTRS, CATS, ELEMS, type Attr, type Elem } from '../core/types';
import { POINTS_PER_LEVEL, spendPoint, xpNeed } from '../core/stats';
import { COMBOS, MASTERY_MAX, MASTERY_PERKS, CATEGORIES, masteryNeed } from '../data/categories';
import { COMPANIONS, ENDINGS, LORE, MAPS, QUESTS, SCENES } from '../data/story';
import { EPILOGUES } from '../data/story/final';
import { FOES } from '../data/foes';
import { ITEMS, RARITIES } from '../data/items';
import { SHOPS } from '../data/shops';
import { AMMO } from '../data/arsenal';
import { ELEMENTS } from '../data/elements';
import { Ter } from '../core/map';
import { checkAll, type SceneStep } from '../core/story';
import { Rng } from '../core/rng';
import {
  buy, compare, craftAmmo, enchant, enchantInfo, equip, EQUIP_KEYS, equipKeyFor, findItem, isEquipped, isGear, itemName, itemPower,
  salvage, sell, shopList, sellPrice, unequip, upgrade, upgradeInfo, type EquipKey,
} from '../core/items';

const ui = (): HTMLElement => document.getElementById('ui')!;
const open: { el: HTMLElement; scope: { root: HTMLElement; onBack?: () => void } }[] = [];

/** Bildschirm zeigen und in die Fokus-Navigation hängen */
function show(el: HTMLElement, onBack?: () => void): () => void {
  ui().appendChild(el);
  const scope = { root: el, onBack };
  nav.push(scope);
  open.push({ el, scope });
  return () => {
    el.remove();
    nav.pop(scope);
    const i = open.findIndex((o) => o.el === el);
    if (i >= 0) open.splice(i, 1);
  };
}
export function closeAll(): void { for (const o of [...open]) { o.el.remove(); nav.pop(o.scope); } open.length = 0; }

const L = (de: string, en: string): string => tx([de, en]);
const btn = (label: string | Node, fn: () => void, cls = ''): HTMLButtonElement => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { onclick: fn }, label) as unknown as HTMLButtonElement;
const svg = (name: string, size = 20): string => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${glyph(name)}</svg>`;
export const compName = (id: string): string => COMPANIONS[id] ? tx(COMPANIONS[id].name) : id;
const mapName = (id: string): string => MAPS[id] ? tx(MAPS[id].name) : id;
const diffName = (d: SaveData['diff']): string => d === 'story' ? L('Geschichte', 'Story') : d === 'nightmare' ? L('Albtraum', 'Nightmare') : L('Normal', 'Normal');
const fmtV = (v: number, pct = false): string => pct ? Math.round(v * 100) + '%' : String(Math.round(v * 10) / 10);

// =================================================================================== Titel
let titleAnim = 0;
export async function title(app: App): Promise<void> {
  closeAll();
  audio.music('title');
  const slots = await loadAllSlots();
  const any = slots.some(Boolean);
  const last = slots[app.settings.lastSlot] ? app.settings.lastSlot : slots.findIndex(Boolean);
  const bg = document.createElement('canvas');
  bg.className = 'moonbg';
  const logo = h('img', { src: 'assets/logo.png', alt: t('game.name') });
  logo.onerror = () => logo.replaceWith(h('h1', t('game.name')));
  const menu = h('div.menu-list',
    any ? btn(h('span', L('Weiter', 'Continue'), h('small', { style: 'color:var(--dim);margin-left:10px;font-size:.8em' }, slots[last] ? `${mapName(slots[last]!.map)} · ${L('Stufe', 'Level')} ${slots[last]!.hero.lvl}` : '')), () => void app.loadGame(last), 'primary') : null,
    btn(L('Neues Spiel', 'New Game'), () => slotsScreen(app, 'new'), any ? '' : 'primary'),
    any ? btn(L('Laden', 'Load'), () => slotsScreen(app, 'load')) : null,
    btn(L('Einstellungen', 'Settings'), () => settings(app)),
    btn(L('Mitwirkende', 'Credits'), () => credits(app)),
  );
  (menu.firstElementChild as HTMLElement | null)?.setAttribute('data-autofocus', '');
  const el = h('div.screen.title.clear', bg, h('div.logo', logo, h('p', L('Ein Dark-Fantasy-Abenteuer mit Gesten-Kampf', 'A dark fantasy adventure of gesture combat'))), menu,
    h('div.foot', `v${__VERSION__} · ${platformName()} · ${L('Steuerung', 'Controls')}: ${input.device === 'touch' ? 'Touch' : input.device === 'pad' ? 'Gamepad' : L('Tastatur und Maus', 'Keyboard and mouse')}`));
  show(el);
  // Hintergrund
  const draw = (await loadStoryArt())?.paintTitle;
  const fit = () => { bg.width = Math.min(960, window.innerWidth); bg.height = Math.round(bg.width * window.innerHeight / window.innerWidth); bg.style.width = '100%'; bg.style.height = '100%'; };
  fit();
  cancelAnimationFrame(titleAnim);
  const t0 = performance.now();
  const loop = () => {
    if (!el.isConnected) return;
    if (draw) draw(bg, (performance.now() - t0) / 1000);
    else { const g = bg.getContext('2d')!; const gr = g.createRadialGradient(bg.width * 0.5, bg.height * 0.3, 10, bg.width * 0.5, bg.height * 0.3, bg.width * 0.7); gr.addColorStop(0, '#2a2228'); gr.addColorStop(1, '#0a0809'); g.fillStyle = gr; g.fillRect(0, 0, bg.width, bg.height); }
    titleAnim = requestAnimationFrame(loop);
  };
  loop();
}

// =================================================================================== Spielstände
async function slotsScreen(app: App, mode: 'new' | 'load'): Promise<void> {
  const slots = await loadAllSlots();
  let close = (): void => undefined;
  const list = h('div.slots');
  for (let i = 0; i < SLOTS; i++) {
    const s = slots[i];
    const inf = slotInfo(i, s);
    const card = h('button.btn.slot' + (inf.empty ? '.empty' : ''), {
      onclick: () => {
        if (mode === 'load') { if (s) { close(); void app.loadGame(i); } return; }
        if (s) confirm(L('Diesen Spielstand überschreiben?', 'Overwrite this save?'), () => { close(); diffPick(app, i); });
        else { close(); diffPick(app, i); }
      },
    },
      h('b', inf.empty ? L('Leerer Platz', 'Empty slot') + ` ${i + 1}` : `${i + 1}. ${mapName(inf.map!)}`),
      inf.empty ? null : h('small', `${L('Kapitel', 'Chapter')} ${inf.ch} · ${L('Stufe', 'Level')} ${inf.lvl} · ${diffName(inf.diff!)}${inf.ng ? ' · NG+' + inf.ng : ''}`),
      inf.empty ? null : h('small', `${fmtTime(inf.playTime!)} ${L('Spielzeit', 'played')} · ${new Date(inf.saved!).toLocaleString(getLang())}`),
    );
    const tools = inf.empty ? h('div.row', btn(L('Importieren', 'Import'), async () => { const d = await importSave(); if (d) { writeSlot(i, migrate(d)); close(); void slotsScreen(app, mode); } }, 'small')) :
      h('div.row', btn(L('Exportieren', 'Export'), () => void exportSave(s!), 'small'), btn(L('Löschen', 'Delete'), () => confirm(L('Spielstand löschen?', 'Delete save?'), () => { deleteSlot(i); close(); void slotsScreen(app, mode); }), 'small danger'));
    list.appendChild(h('div', { style: 'display:flex;flex-direction:column;gap:4px' }, card, tools));
  }
  const panel = h('div.panel.frame', h('h2', mode === 'new' ? L('Neues Spiel', 'New Game') : L('Spiel laden', 'Load Game')), h('div.sub', L('Wähle einen Platz', 'Choose a slot')), h('div.rune-line'), h('div.scroll', list),
    h('div.row.end', { style: 'margin-top:10px' }, btn(L('Zurück', 'Back'), () => close(), 'back')));
  close = show(h('div.screen', panel), () => close());
}

function diffPick(app: App, slot: number): void {
  let close = (): void => undefined;
  const opt = (d: SaveData['diff'], desc: [string, string]) => btn(h('div', { style: 'text-align:left' }, h('div', { style: 'font-size:1.1em' }, diffName(d)), h('small', { style: 'color:var(--dim)' }, tx(desc))), () => { close(); app.settings.diff = d; void app.newGame(slot, d); }, d === 'normal' ? 'primary' : '');
  const panel = h('div.panel.frame', { style: 'width:min(96vw,520px)' }, h('h2', L('Schwierigkeit', 'Difficulty')), h('div.rune-line'),
    h('div.menu-list', { style: 'min-width:0' },
      opt('story', ['Für die Geschichte: Gegner schwächer, Parade großzügig.', 'For the story: weaker foes, generous parry.']),
      opt('normal', ['Wie gedacht. Fordernd, aber fair.', 'As intended. Demanding but fair.']),
      opt('nightmare', ['Gegner stärker und schneller. Kaum Fehler erlaubt.', 'Stronger, faster foes. Little room for error.'])),
    h('div.sub', { style: 'margin-top:8px' }, L('Später in den Einstellungen änderbar.', 'Can be changed later in the settings.')),
    h('div.row.end', { style: 'margin-top:10px' }, btn(L('Zurück', 'Back'), () => close(), 'back')));
  close = show(h('div.screen', panel), () => close());
}

function confirm(text: string, yes: () => void): void {
  let close = (): void => undefined;
  const y = btn(L('Ja', 'Yes'), () => { close(); yes(); }, 'danger');
  const panel = h('div.panel.frame', { style: 'width:min(90vw,420px);text-align:center' }, h('p', text), h('div.row.center', y, btn(L('Nein', 'No'), () => close(), 'back')));
  close = show(h('div.screen', { style: 'z-index:50' }, panel), () => close());
}

function credits(app: App): void {
  let close = (): void => undefined;
  const panel = h('div.panel.frame', { style: 'text-align:center' }, h('h2', t('game.name')), h('div.rune-line'),
    h('div.scroll', { style: 'line-height:1.7' },
      h('p', L('Ein Dark-Fantasy-Action-Rollenspiel mit Gesten-Kampf.', 'A dark fantasy action RPG of gesture combat.')),
      h('p', L('Spielidee, Welt und Gestaltung: BanioX', 'Concept, world and design: BanioX')),
      h('p', L('Programmierung, Grafik, Musik und Klang: vollständig in Code erzeugt, entstanden mit Claude.', 'Code, art, music and sound: entirely generated in code, made with Claude.')),
      h('p', L('Technik: Phaser 3, TypeScript, Vite, Electron, Capacitor. Schrift: Systemschriften.', 'Technology: Phaser 3, TypeScript, Vite, Electron, Capacitor. Fonts: system fonts.')),
      h('p', { style: 'color:var(--dim)' }, L('Keine fremden Bilder, Klänge oder Figuren. Alle Namen und Orte sind frei erfunden.', 'No third-party images, sounds or characters. All names and places are fictional.'))),
    h('div.row.center', btn(L('Zurück', 'Back'), () => close(), 'back')));
  close = show(h('div.screen', panel), () => close());
  void app;
}

// =================================================================================== Einstellungen
export function settings(app: App, onDone?: () => void): void {
  const S = app.settings;
  let tab = 'sound';
  let close = (): void => undefined;
  const body = h('div.scroll');
  const tabs = h('div.tabs');
  const T: [string, [string, string]][] = [['sound', ['Ton', 'Sound']], ['ctl', ['Steuerung', 'Controls']], ['gest', ['Gesten', 'Gestures']], ['view', ['Anzeige', 'Display']], ['keys', ['Tasten', 'Keys']], ['game', ['Spiel', 'Game']]];
  const save = () => app.saveSettings();
  const slider = (label: string, sub: string, get: () => number, set: (v: number) => void, min: number, max: number, step: number, fmt: (v: number) => string = (v) => Math.round(v * 100) + '%') => {
    const val = h('span.val', fmt(get()));
    const r = h('input', { type: 'range', min, max, step, value: get() }) as HTMLInputElement;
    r.addEventListener('input', () => { set(Number(r.value)); val.textContent = fmt(Number(r.value)); save(); });
    return h('div.set-row', h('label', label, sub ? h('small', sub) : null), r, val);
  };
  const seg = <T extends string | number | boolean>(label: string, sub: string, opts: [T, string][], get: () => T, set: (v: T) => void) => {
    const box = h('div.seg');
    const paint = () => box.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', opts[i][0] === get()));
    for (const [v, l] of opts) box.appendChild(h('button', { onclick: () => { set(v); save(); paint(); } }, l));
    paint();
    return h('div.set-row', h('label', label, sub ? h('small', sub) : null), box);
  };
  const onoff = (label: string, sub: string, get: () => boolean, set: (v: boolean) => void) => seg(label, sub, [[true, L('An', 'On')], [false, L('Aus', 'Off')]], get, set);
  const render = () => {
    tabs.innerHTML = '';
    for (const [id, nm] of T) tabs.appendChild(btn(tx(nm), () => { tab = id; render(); }, id === tab ? 'on' : ''));
    body.innerHTML = '';
    const add = (...els: Node[]) => body.append(...els);
    if (tab === 'sound') add(
      slider(L('Musik', 'Music'), '', () => S.music, (v) => (S.music = v), 0, 1, 0.05),
      slider(L('Effekte', 'Effects'), '', () => S.sfx, (v) => (S.sfx = v), 0, 1, 0.05),
      slider(L('Umgebung', 'Ambience'), L('Wind, Regen, Stadt', 'Wind, rain, town'), () => S.ambience, (v) => (S.ambience = v), 0, 1, 0.05),
    );
    if (tab === 'ctl') add(
      seg(L('Ringmenü', 'Ring menu'), L('Was das Spiel tut, solange das Rad offen ist', 'What the game does while the wheel is open'), [['pause', L('Pause', 'Pause')], ['slow', L('Zeitlupe', 'Slow')], ['run', L('Weiter', 'Run')]], () => S.ringPause, (v) => (S.ringPause = v)),
      onoff(L('Linkshänder', 'Left-handed'), L('Stick rechts, Gesten-Kreis links', 'Stick right, gesture circle left'), () => S.leftHand, (v) => (S.leftHand = v)),
      slider(L('Größe der Steuerung', 'Control size'), '', () => S.ctlSize, (v) => (S.ctlSize = v), 0.7, 1.4, 0.05),
      slider(L('Abstand', 'Spacing'), L('zum Rand und zwischen den Feldern', 'to the edge and between fields'), () => S.ctlGap, (v) => (S.ctlGap = v), 0.7, 1.6, 0.05),
      slider(L('Deckkraft', 'Opacity'), '', () => S.ctlAlpha, (v) => (S.ctlAlpha = v), 0.2, 1, 0.05),
      onoff(L('Vibration', 'Vibration'), L('Beim Einrasten im Ringmenü und bei Gesten', 'On ring snaps and gestures'), () => S.vibration, (v) => (S.vibration = v)),
    );
    if (tab === 'gest') add(
      slider(L('Haltezeit', 'Hold time'), L('ab wann Drücken als Halten gilt', 'when a press counts as holding'), () => S.gesture.holdMs, (v) => (S.gesture.holdMs = v, S.gesture.tapMaxMs = v), 100, 400, 10, (v) => v + ' ms'),
      slider(L('Wischweg', 'Swipe distance'), L('Anteil des Kreisradius', 'share of the circle radius'), () => S.gesture.swipeMin, (v) => (S.gesture.swipeMin = v), 0.15, 0.6, 0.05),
      slider(L('Winkel-Toleranz', 'Angle tolerance'), L('wie schräg ein Wischen sein darf', 'how slanted a swipe may be'), () => S.gesture.angleTol, (v) => (S.gesture.angleTol = v), 25, 45, 1, (v) => v + '°'),
      slider(L('Abbruch-Zone', 'Cancel zone'), L('zurück zur Mitte und loslassen bricht ab', 'back to the centre and release cancels'), () => S.gesture.cancelR, (v) => (S.gesture.cancelR = v), 0.1, 0.35, 0.01),
      h('div.row.end', { style: 'margin-top:8px' }, btn(L('Standard', 'Defaults'), () => { S.gesture = { ...DEFAULT_GESTURE }; save(); render(); }, 'small')),
    );
    if (tab === 'view') add(
      seg(L('Sprache', 'Language'), '', [['auto', 'Auto'], ['de', 'Deutsch'], ['en', 'English']], () => S.lang, (v) => { S.lang = v; save(); app.hud.changed(); render(); }),
      slider(L('Textgröße', 'Text size'), '', () => S.textSize, (v) => (S.textSize = v), 0.85, 1.35, 0.05),
      onoff(L('Schadenszahlen', 'Damage numbers'), '', () => S.dmgNumbers, (v) => (S.dmgNumbers = v)),
      seg(L('Wegweiser', 'Waypoints'), L('Pfeile zum Quest-Ziel. Auto: nur, wenn du nicht weiterzuwissen scheinst', 'Arrows to the quest goal. Auto: only when you seem lost'), [['auto', 'Auto'], ['always', L('Immer', 'Always')], ['off', L('Aus', 'Off')]], () => S.guide, (v) => (S.guide = v)),
      slider(L('Wackeln', 'Screen shake'), '', () => S.shake, (v) => (S.shake = v), 0, 1.5, 0.1),
      onoff(L('Weniger Blitze', 'Reduce flashes'), L('dämpft Lichtblitze und Aufleuchten', 'dims flashes and bright bursts'), () => S.reduceFlash, (v) => (S.reduceFlash = v)),
      onoff(L('Farbenblind-Farben', 'Colour-blind colours'), L('Elemente, Seltenheiten und Edelsteine mit eigenen Farben und Zeichen', 'Elements, rarities and gems with distinct colours and marks'), () => S.cbElem, (v) => (S.cbElem = v)),
      onoff(L('Bildrate anzeigen', 'Show frame rate'), '', () => S.showFps, (v) => (S.showFps = v)),
    );
    if (tab === 'keys') renderKeys(body, app, render);
    if (tab === 'game') {
      add(seg(L('Schwierigkeit', 'Difficulty'), app.session ? L('gilt für diesen Spielstand', 'applies to this save') : L('für neue Spiele', 'for new games'),
        [['story', diffName('story')], ['normal', diffName('normal')], ['nightmare', diffName('nightmare')]],
        () => app.session?.save.diff ?? S.diff, (v) => { S.diff = v; if (app.session) { app.session.save.diff = v; if (app.session.world) app.session.world.diff = v; } }));
      add(h('div.set-row', h('label', L('Alles zurücksetzen', 'Reset everything'), h('small', L('Einstellungen auf Standard (Spielstände bleiben)', 'Settings to default (saves stay)'))),
        btn(L('Zurücksetzen', 'Reset'), () => confirm(L('Alle Einstellungen zurücksetzen?', 'Reset all settings?'), () => { Object.assign(S, JSON.parse(JSON.stringify(DEFAULT_SETTINGS))); save(); render(); }), 'small danger')));
    }
    requestAnimationFrame(() => nav.focusFirst());
  };
  const panel = h('div.panel.frame', h('h2', L('Einstellungen', 'Settings')), tabs, h('div.rune-line'), body,
    h('div.row.end', { style: 'margin-top:10px' }, btn(L('Fertig', 'Done'), () => { close(); onDone?.(); }, 'back')));
  close = show(h('div.screen', panel), () => { close(); onDone?.(); });
  render();
}

const ACTION_NAMES: Record<Action, [string, string]> = {
  up: ['Hoch', 'Up'], down: ['Runter', 'Down'], left: ['Links', 'Left'], right: ['Rechts', 'Right'], confirm: ['Bestätigen', 'Confirm'], back: ['Zurück', 'Back'],
  pause: ['Pause', 'Pause'], ring: ['Ringmenü', 'Ring menu'], interact: ['Benutzen', 'Interact'], dodge: ['Ausweichen', 'Dodge'], map: ['Karte', 'Map'], quests: ['Aufgaben', 'Quests'],
  debug: ['Diagnose', 'Debug'], cat1: ['Klingen / Schilde', 'Blades / Shields'], cat2: ['Runen / Gestalten', 'Runes / Shapes'], cat3: ['Fernwaffen / Pfeile', 'Ranged / Arrows'], cat4: ['Kugeln / Beschwörung', 'Orbs / Summons'], potion: ['Trank', 'Potion'],
};
const PAD_NAMES: Record<string, [string, string]> = { tap: ['Tippen / Halten (RT)', 'Tap / Hold (RT)'], block: ['Linke Hälfte (LT)', 'Left half (LT)'], dodge: ['Ausweichen', 'Dodge'], interact: ['Benutzen', 'Interact'], ring: ['Ringmenü', 'Ring menu'], prev: ['Kategorie zurück', 'Previous art'], next: ['Kategorie vor', 'Next art'], pause: ['Pause', 'Pause'], map: ['Karte', 'Map'], potion: ['Trank', 'Potion'] };
const keyLabel = (c: string): string => c.replace(/^Key/, '').replace(/^Digit/, '').replace('Arrow', '↑').replace('Escape', 'Esc').replace('Backquote', '^');

function renderKeys(body: HTMLElement, app: App, rerender: () => void): void {
  const S = app.settings;
  body.appendChild(h('div.sub', { style: 'text-align:left;margin:4px 0 8px' }, L('Maus: linke Taste tippen/halten, rechte Taste ziehen = Wischen, Umschalt = linke Kreishälfte, Rad = Ringmenü.', 'Mouse: left button tap/hold, drag with right button = swipe, Shift = left half of the circle, wheel = ring menu.')));
  for (const a of Object.keys(ACTION_NAMES) as Action[]) {
    const keys = h('span', ...S.keys[a].map((k) => h('span.key', { style: 'margin-right:4px' }, keyLabel(k))));
    const b = btn(L('Ändern', 'Change'), () => {
      b.textContent = L('Taste drücken …', 'Press a key …');
      input.captureKey((code) => { if (code !== 'Escape') { S.keys[a] = [code, ...S.keys[a].filter((k) => k !== code)].slice(0, 2); app.saveSettings(); } rerender(); });
    }, 'small');
    body.appendChild(h('div.set-row', h('label', tx(ACTION_NAMES[a])), keys, b));
  }
  body.appendChild(h('div.rune-line'));
  body.appendChild(h('div.sub', { style: 'text-align:left' }, L('Gamepad (Tastennummer nach Standard-Belegung)', 'Gamepad (button number in standard mapping)')));
  for (const k of Object.keys(PAD_NAMES)) {
    const b = btn(L('Ändern', 'Change'), () => {
      b.textContent = L('Knopf drücken …', 'Press a button …');
      const prev = (navigator.getGamepads?.()[0]?.buttons ?? []).map((x) => x.pressed);
      const t0 = performance.now();
      const poll = () => {
        const gp = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
        const idx = gp ? gp.buttons.findIndex((x, i) => x.pressed && !prev[i]) : -1;
        if (idx >= 0) { S.pad[k] = idx; app.saveSettings(); rerender(); return; }
        if (performance.now() - t0 < 6000) requestAnimationFrame(poll); else rerender();
      };
      requestAnimationFrame(poll);
    }, 'small');
    body.appendChild(h('div.set-row', h('label', tx(PAD_NAMES[k])), h('span.key', String(S.pad[k])), b));
  }
  body.appendChild(h('div.row.end', { style: 'margin-top:8px' }, btn(L('Standard', 'Defaults'), () => { S.keys = structuredClone(DEFAULT_KEYS); S.pad = { ...DEFAULT_PAD }; app.saveSettings(); rerender(); }, 'small')));
}

// =================================================================================== Im Spiel
export function inGame(app: App, w: 'pause' | 'map' | 'quests' | 'char' | 'codex' | 'settings', done: () => void): void {
  if (w === 'settings') { settings(app, done); return; }
  if (w === 'pause') { pause(app, done); return; }
  tabbed(app, w, done);
}

function pause(app: App, done: () => void): void {
  let close = (): void => undefined;
  const s = app.session!;
  const go = (w: 'map' | 'quests' | 'char' | 'codex' | 'settings') => () => { close(); if (w === 'settings') settings(app, done); else tabbed(app, w, done); };
  const resume = btn(L('Fortsetzen', 'Resume'), () => { close(); done(); }, 'primary');
  resume.setAttribute('data-autofocus', '');
  const pts = s.save.hero.points;
  const panel = h('div.panel.frame', { style: 'width:min(94vw,420px)' }, h('h2', L('Pause', 'Paused')),
    h('div.sub', `${mapName(s.def?.id ?? '')} · ${fmtTime(s.save.playTime)}`), h('div.rune-line'),
    h('div.menu-list', resume,
      btn(L('Held', 'Hero') + (pts ? ` (${pts} ${L('Punkte', 'points')})` : ''), go('char')),
      btn(L('Aufgaben', 'Quests'), go('quests')),
      btn(L('Karte', 'Map'), go('map')),
      btn(L('Kodex', 'Codex'), go('codex')),
      btn(L('Einstellungen', 'Settings'), go('settings')),
      btn(L('Speichern und zum Titel', 'Save and quit to title'), () => { close(); done(); void app.quitToTitle(); }),
    ),
    h('div.sub', { style: 'margin-top:8px' }, L('Gespeichert wird an Mondaltären und automatisch beim Gebietswechsel.', 'The game saves at moon altars and automatically when changing areas.')));
  close = show(h('div.screen', panel), () => { close(); done(); });
}

type Tab = 'char' | 'quests' | 'map' | 'codex';
function tabbed(app: App, first: Tab, done: () => void): void {
  let tab: Tab = first;
  let close = (): void => undefined;
  const tabs = h('div.tabs');
  const body = h('div', { style: 'display:flex;flex-direction:column;min-height:0;flex:1 1 auto' });
  const names: [Tab, [string, string], string][] = [['char', ['Held', 'Hero'], 'char'], ['quests', ['Aufgaben', 'Quests'], 'quests'], ['map', ['Karte', 'Map'], 'map'], ['codex', ['Kodex', 'Codex'], 'codex']];
  const render = () => {
    tabs.innerHTML = '';
    for (const [id, nm, ic] of names) { const b = btn(h('span', { html: svg(ic, 16) + ' ' + tx(nm) }), () => { tab = id; render(); }, id === tab ? 'on' : ''); tabs.appendChild(b); }
    body.innerHTML = '';
    const s = app.session!;
    if (tab === 'char') charTab(s, body, render);
    if (tab === 'quests') questTab(s, body);
    if (tab === 'map') mapTab(s, body);
    if (tab === 'codex') codexTab(s, body);
    requestAnimationFrame(() => nav.focusFirst());
  };
  const panel = h('div.panel.wide.frame', { style: 'height:min(96vh,720px)' }, tabs, body, h('div.row.end', { style: 'margin-top:8px' }, btn(L('Zurück', 'Back'), () => { close(); done(); }, 'back')));
  close = show(h('div.screen', panel), () => { close(); done(); });
  // Q/E bzw. LB/RB blättern
  const off = input.onNav((e) => { if (!panel.isConnected) { off(); return; } const i = names.findIndex((n) => n[0] === tab); if (e === 'tabL') { tab = names[(i + 3) % 4][0]; render(); } if (e === 'tabR') { tab = names[(i + 1) % 4][0]; render(); } });
  render();
}

// ------------------------------------------------------------------------------------- Held
const ATTR_NAMES: Record<Attr, [string, string, string, string]> = {
  str: ['Kraft', 'Strength', 'Klingen, Schilde, Gestalten; Leben', 'Blades, shields, shapes; health'],
  dex: ['Geschick', 'Dexterity', 'Fernwaffen, Pfeile, Kritisch; Tempo', 'Ranged, arrows, criticals; speed'],
  wil: ['Wille', 'Will', 'Magiekugeln, Beschwörungen, Runen; Mana', 'Orbs, summons, runes; mana'],
  end: ['Ausdauer', 'Endurance', 'Leben, Ausdauer, Rüstung', 'Health, stamina, armour'],
};
function charTab(s: Session, body: HTMLElement, rerender: () => void): void {
  let sub = (body.dataset.sub as 'stats' | 'gear' | 'mastery') || 'stats';
  const subTabs = h('div.tabs');
  for (const [id, nm] of [['stats', ['Werte', 'Attributes']], ['gear', ['Ausrüstung', 'Equipment']], ['mastery', ['Meisterschaft', 'Mastery']]] as const) subTabs.appendChild(btn(tx(nm), () => { body.dataset.sub = id; rerender(); }, sub === id ? 'on small' : 'small'));
  body.appendChild(subTabs);
  const box = h('div.scroll');
  body.appendChild(box);
  const sv = s.save, d = s.derived;
  if (sub === 'stats') {
    const lv = sv.hero.lvl;
    box.appendChild(h('div', { style: 'margin-bottom:8px' }, `Taren · ${L('Stufe', 'Level')} ${lv} · ${L('Erfahrung', 'Experience')} ${sv.hero.xp} / ${xpNeed(lv)} · ${sv.gold} ◈`));
    if (sv.hero.points) box.appendChild(h('div', { style: 'color:var(--gold);margin-bottom:6px' }, `${sv.hero.points} ${L('Punkte zu verteilen', 'points to spend')} (${POINTS_PER_LEVEL} ${L('je Stufe', 'per level')})`));
    const grid = h('div.statgrid');
    for (const a of ATTRS) {
      const n = ATTR_NAMES[a];
      grid.append(h('span', h('b', { style: 'font-weight:normal;color:var(--silver-hi)' }, getLang() === 'de' ? n[0] : n[1]), h('small', { style: 'display:block;color:var(--dim)' }, getLang() === 'de' ? n[2] : n[3])),
        h('span', { style: 'text-align:right;font-size:1.2em' }, String(d.extra.attr[a])),
        sv.hero.points ? btn('+', () => { if (spendPoint(sv, a)) { audio.sfx('ui_select'); s.refreshStats(); rerender(); } }, 'small') : h('span'));
    }
    box.appendChild(grid);
    box.appendChild(h('div.rune-line'));
    const st = d.stats;
    const g2 = h('div.statgrid');
    const row = (k: string, v: string) => g2.append(h('span.k', k), h('span', v), h('span'));
    row(L('Leben', 'Health'), String(st.hpMax)); row(L('Mana', 'Mana'), String(st.mpMax)); row(L('Ausdauer', 'Stamina'), String(st.staMax));
    row(L('Rüstung', 'Armour'), String(st.armor)); row(L('Kritisch', 'Critical'), fmtV(st.crit, true) + ' ×' + fmtV(st.critMul)); row(L('Tempo', 'Speed'), fmtV(st.speed) + ' m/s');
    row(L('Zauberkraft', 'Spell power'), fmtV(st.spell)); row(L('Widerstand', 'Resistance'), fmtV(d.extra.res, true)); row(L('Lebensraub', 'Life steal'), fmtV(st.lifesteal, true));
    for (const c of CATS) row(catName(c), (st.bonus[c] >= 0 ? '+' : '') + fmtV(st.bonus[c], true));
    box.appendChild(g2);
  }
  if (sub === 'gear') {
    const two = h('div.two');
    const slots = h('div.list');
    const bag = h('div.list');
    two.append(h('div', h('div.sub', { style: 'text-align:left' }, L('Angelegt', 'Equipped')), slots), h('div', h('div.sub', { style: 'text-align:left' }, L('Beutel', 'Bag') + ` · ${sv.gold} ◈`), bag));
    box.appendChild(two);
    const SLOT_N: Record<EquipKey, [string, string]> = { blade: ['Klinge', 'Blade'], rune: ['Runenwaffe', 'Rune weapon'], ranged: ['Fernwaffe', 'Ranged'], shield: ['Schild', 'Shield'], head: ['Kopf', 'Head'], body: ['Körper', 'Body'], hands: ['Hände', 'Hands'], feet: ['Füße', 'Feet'], ring: ['Ring', 'Ring'], ring2: ['Ring', 'Ring'], amulet: ['Amulett', 'Amulet'] };
    for (const k of EQUIP_KEYS) {
      const it = sv.equip[k] !== undefined ? findItem(sv, sv.equip[k]!) : undefined;
      slots.appendChild(h('button.item', { onclick: () => { if (it) { unequip(sv, k); s.refreshStats(); rerender(); } } }, it ? iconFit(ITEMS[it.base]?.icon ?? 'ic_relic', 32) : h('span', { style: 'width:32px' }),
        h('span.nm', h('small', tx(SLOT_N[k])), it ? h('span.r' + it.rarity, tx(itemName(it))) : h('span', { style: 'color:var(--dim)' }, '—'))));
    }
    const items = sv.bag.filter((it) => !isEquipped(sv, it.uid));
    items.sort((a, b) => (ITEMS[a.base]?.slot ?? '').localeCompare(ITEMS[b.base]?.slot ?? '') || b.rarity - a.rarity);
    for (const it of items) {
      const b = ITEMS[it.base]; if (!b) continue;
      const gear = isGear(b);
      const k = gear ? equipKeyFor(sv, b) : null;
      const cur = k && sv.equip[k] !== undefined ? findItem(sv, sv.equip[k]!) ?? null : null;
      const diffs = gear ? compare(it, cur).filter((x) => x.d !== 0).slice(0, 3) : [];
      bag.appendChild(h('button.item', {
        onclick: () => {
          if (k) { equip(sv, it.uid, k); s.refreshStats(); audio.sfx('ui_select'); rerender(); }
          else if (b.use) { s.quaff(it.base); rerender(); }
        },
      }, iconFit(b.icon, 32), h('span.nm', h('span.r' + it.rarity, tx(itemName(it)) + (it.n && it.n > 1 ? ' ×' + it.n : '')),
        h('small', ...diffs.map((x) => h('span.' + (x.d > 0 ? 'up' : 'down'), { style: `margin-right:8px;color:${x.d > 0 ? '#8fd88f' : '#e08070'}` }, `${t(x.key)} ${x.d > 0 ? '+' : ''}${fmtV(x.d)}`)),
          !gear && b.desc ? tx(b.desc) : '')), gear ? h('span.pr', `${L('St.', 'Lv')} ${it.lvl}`) : null));
    }
    if (!items.length) bag.appendChild(h('div.sub', L('Leer', 'Empty')));
  }
  if (sub === 'mastery') {
    for (const c of CATS) {
      const m = sv.mastery[c];
      const need = m.lvl >= MASTERY_MAX ? 1 : masteryNeed(m.lvl + 1);
      const bar = h('div.bar', h('i.v', { style: `transform:scaleX(${m.lvl >= MASTERY_MAX ? 1 : Math.min(1, m.xp / need)})` }));
      const perks = Object.entries(MASTERY_PERKS[c] ?? {}).map(([l, k]) => h('span', { style: `margin-right:10px;color:${m.lvl >= Number(l) ? 'var(--gold)' : 'var(--dim)'}` }, `${l}: ${t('perk.' + k)}`));
      const combos = COMBOS.filter((x) => x.cat === c).map((x) => h('span', { style: `margin-right:10px;color:${m.lvl >= x.mastery ? '#ddd5c8' : 'var(--dim)'}` }, `${x.mastery}: ${t('combo.' + x.id)} [${x.seq.map((q) => q === 'T' ? '•' : q === 'H' ? '◎' : ({ U: '↑', D: '↓', L: '←', R: '→' } as Record<string, string>)[q]).join(' ')}]`));
      box.appendChild(h('div.codex-entry', h('div.mastery', h('span', { html: svg(c, 22), style: `color:${CATEGORIES[c].gem}` }), h('div', h('div', `${catName(c)} · ${L('Stufe', 'Level')} ${m.lvl}/${MASTERY_MAX}`), bar), h('span.pr', m.lvl >= MASTERY_MAX ? '★' : `${m.xp}/${need}`)),
        h('p', ...perks), h('p', ...combos)));
    }
  }
}

// ------------------------------------------------------------------------------------- Aufgaben
function questTab(s: Session, body: HTMLElement): void {
  const box = h('div.scroll');
  body.appendChild(box);
  const qs = s.save.story.quests;
  const ids = Object.keys(qs).filter((id) => QUESTS[id] && qs[id].st !== 'none');
  const order = (st: string) => st === 'active' ? 0 : st === 'done' ? 1 : 2;
  ids.sort((a, b) => order(qs[a].st) - order(qs[b].st) || Number(QUESTS[b].main) - Number(QUESTS[a].main) || QUESTS[a].ch - QUESTS[b].ch);
  if (!ids.length) box.appendChild(h('div.sub', L('Noch keine Aufgaben.', 'No quests yet.')));
  let head = '';
  for (const id of ids) {
    const q = QUESTS[id], st = qs[id];
    const grp = st.st === 'active' ? (q.main ? L('Hauptaufgaben', 'Main quests') : L('Nebenaufgaben', 'Side quests')) : st.st === 'done' ? L('Erledigt', 'Completed') : L('Gescheitert', 'Failed');
    if (grp !== head) { head = grp; box.appendChild(h('h3', { style: 'font-weight:normal;color:var(--silver);margin:12px 0 6px;letter-spacing:.06em' }, grp)); }
    const stage = q.stages[Math.min(st.stage, q.stages.length - 1)];
    const g = stage?.goal;
    const cnt = g?.kill && (g.n ?? 1) > 1 && st.st === 'active' ? ` (${st.n}/${g.n})` : '';
    const steps = q.stages.slice(0, st.st === 'done' ? q.stages.length : st.stage).map((x) => h('div', { style: 'color:var(--dim);font-size:.85em;text-decoration:line-through' }, tx(x.text)));
    box.appendChild(h('div.quest' + (q.main ? '.main' : '') + (st.st !== 'active' ? '.done' : ''), h('h4', tx(q.name), q.companion ? h('small', { style: 'color:var(--dim);margin-left:8px' }, compName(q.companion)) : null),
      h('p', tx(q.desc)), ...steps, st.st === 'active' && stage ? h('div', { style: 'margin-top:4px' }, '▸ ' + tx(stage.text) + cnt, stage.map ? h('small', { style: 'color:var(--dim);margin-left:6px' }, '· ' + mapName(stage.map)) : null) : null));
  }
}

// ------------------------------------------------------------------------------------- Karte
const TER_C: Record<number, string> = { [Ter.Grass]: '#3b4a2e', [Ter.Path]: '#6b5d45', [Ter.Stone]: '#59565a', [Ter.Mud]: '#3d3426', [Ter.Water]: '#1f3448', [Ter.Snow]: '#a7afb8', [Ter.Floor]: '#4a4044', [Ter.Ash]: '#4a4542', [Ter.Wood]: '#5a4430', [Ter.Moss]: '#34442c', [Ter.Crystal]: '#5a6a8a', [Ter.Void]: '#08060a' };
function mapTab(s: Session, body: HTMLElement): void {
  const m = s.map, w = s.world;
  if (!m || !w) return;
  const wrap = h('div.mapview');
  const c = document.createElement('canvas');
  const k = 6;
  c.width = (m.w + m.h) * k; c.height = Math.ceil((m.w + m.h) * k / 2) + 8;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b090a'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, k / 2, -k, k / 2, m.h * k, 4);
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const i = y * m.w + x;
    if (!m.fog[i]) continue;
    g.fillStyle = m.solid[i] === 1 ? '#1a1618' : TER_C[m.terrain[i]] ?? '#404040';
    g.fillRect(x, y, 1.05, 1.05);
  }
  const mark = (x: number, y: number, col: string, r = 0.9) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r, 0, 0, Math.PI * 2); g.fill(); };
  for (const p of m.props) if (p.use === 'altar' && m.fog[Math.floor(p.y) * m.w + Math.floor(p.x)]) mark(p.x, p.y, '#a8c8ff', 1.2);
  for (const ex of m.exits) if (m.fog[Math.floor(ex.y) * m.w + Math.floor(ex.x)]) { g.fillStyle = '#e8e2d8'; g.fillRect(ex.x - 1, ex.y - 1, 2, 2); }
  for (const a of w.actors) if (a.kind === 'npc' && m.fog[Math.floor(a.y) * m.w + Math.floor(a.x)]) mark(a.x, a.y, '#d8b25a', 0.8);
  const mk = s.questMarker();
  if (mk && mk.map === m.id) mark(mk.x, mk.y, '#ffd36a', 1.4);
  mark(w.hero.x, w.hero.y, '#ffffff', 1.3);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // Auf den erkundeten Teil zuschneiden und vergrößern, damit eine frische Karte nicht winzig wirkt
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    if (!m.fog[y * m.w + x]) continue;
    const sx = (x - y) * k + m.h * k, sy = (x + y) * k / 2 + 4;
    if (sx - k < x0) x0 = sx - k; if (sx + k > x1) x1 = sx + k; if (sy < y0) y0 = sy; if (sy + k > y1) y1 = sy + k;
  }
  let view = c, ox = 0, oy = 0, zz = 1;
  if (x1 > x0) {
    const pad = 24, minW = 260, minH = 150;
    let cw = x1 - x0 + pad * 2, ch = y1 - y0 + pad * 2;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    cw = Math.max(cw, minW); ch = Math.max(ch, minH);
    const z = Math.max(1, Math.min(3, Math.min(720 / cw, 360 / ch)));
    view = document.createElement('canvas');
    view.width = Math.round(cw * z); view.height = Math.round(ch * z);
    const vg = view.getContext('2d')!;
    vg.fillStyle = '#0b090a'; vg.fillRect(0, 0, view.width, view.height);
    vg.imageSmoothingEnabled = false;
    vg.drawImage(c, cx - cw / 2, cy - ch / 2, cw, ch, 0, 0, view.width, view.height);
    ox = cx - cw / 2; oy = cy - ch / 2; zz = z;
  }
  // Beschriftungen der Ausgänge, scharf auf der fertigen Ansicht
  const lg = view.getContext('2d')!;
  lg.font = '12px Georgia, serif'; lg.textAlign = 'center';
  for (const ex of m.exits) {
    if (!m.fog[Math.floor(ex.y) * m.w + Math.floor(ex.x)]) continue;
    const sx = ((ex.x - ex.y) * k + m.h * k - ox) * zz, sy = ((ex.x + ex.y) * k / 2 + 4 - oy) * zz;
    const tx0 = Math.max(60, Math.min(view.width - 60, sx)), ty0 = Math.max(14, sy - 6);
    lg.fillStyle = '#000'; lg.fillText('→ ' + mapName(ex.to), tx0 + 1, ty0 + 1); lg.fillStyle = '#e8e2d8'; lg.fillText('→ ' + mapName(ex.to), tx0, ty0);
  }
  view.style.width = 'min(100%, ' + view.width + 'px)';
  wrap.appendChild(view);
  const legend = h('div.row.center', { style: 'gap:14px;font-size:.85em;color:var(--dim);flex-wrap:wrap' },
    h('span', h('span', { style: 'color:#fff' }, '●'), ' Taren'), h('span', h('span', { style: 'color:#a8c8ff' }, '●'), ' ' + L('Mondaltar', 'Moon altar')),
    h('span', h('span', { style: 'color:#d8b25a' }, '●'), ' ' + L('Personen', 'People')), h('span', h('span', { style: 'color:#ffd36a' }, '◆'), ' ' + L('Ziel', 'Objective')), h('span', '■ ' + L('Ausgang', 'Exit')));
  const known = h('div.sub', L('Bekannte Orte: ', 'Known places: ') + s.save.codex.places.map(mapName).join(' · '));
  body.append(h('div', { style: 'text-align:center;color:var(--silver-hi);letter-spacing:.08em' }, mapName(m.id)), wrap, legend, known);
}

// ------------------------------------------------------------------------------------- Kodex
function codexTab(s: Session, body: HTMLElement): void {
  let sub = (body.dataset.csub as 'foes' | 'lore' | 'combos' | 'places') || 'lore';
  const tabs = h('div.tabs');
  for (const [id, nm] of [['lore', ['Wissen', 'Lore']], ['foes', ['Gegner', 'Foes']], ['combos', ['Kombos', 'Combos']], ['places', ['Orte', 'Places']]] as const) tabs.appendChild(btn(tx(nm), () => { body.dataset.csub = id; sub = id; body.innerHTML = ''; codexTab(s, body); requestAnimationFrame(() => nav.focusFirst()); }, sub === id ? 'on small' : 'small'));
  const box = h('div.scroll');
  body.append(tabs, box);
  const cx = s.save.codex;
  if (sub === 'lore') {
    const ids = cx.lore.filter((id) => LORE[id]);
    if (!ids.length) box.appendChild(h('div.sub', L('Noch nichts entdeckt.', 'Nothing discovered yet.')));
    for (const id of ids) box.appendChild(h('div.codex-entry', h('h4', tx(LORE[id].title)), h('p', tx(LORE[id].text))));
  }
  if (sub === 'foes') {
    const ids = cx.foes.filter((id) => FOES[id] && !id.startsWith('dummy') && !id.startsWith('sum_'));
    if (!ids.length) box.appendChild(h('div.sub', L('Noch keine Gegner besiegt.', 'No foes defeated yet.')));
    for (const id of ids) {
      const f = FOES[id];
      const ev = Object.entries(f.elem ?? {}) as [Elem, number][];
      const weak = ev.filter(([, v]) => v > 1).map(([e]) => tx(ELEM_NAMES[e])).join(', ');
      const res = ev.filter(([, v]) => v < 1).map(([e]) => tx(ELEM_NAMES[e])).join(', ');
      box.appendChild(h('div.codex-entry', h('h4', f.name ? tx(f.name) : id, h('small', { style: 'color:var(--dim);margin-left:8px' }, `× ${cx.kills[id] ?? 0}`)),
        f.desc ? h('p', tx(f.desc)) : null,
        h('p', `${L('Leben', 'Health')} ${f.hp} · ${weak ? L('Schwach gegen ', 'Weak to ') + weak : ''}${weak && res ? ' · ' : ''}${res ? L('Widersteht ', 'Resists ') + res : ''}`)));
    }
  }
  if (sub === 'combos') {
    for (const c of COMBOS) {
      const lv = s.save.mastery[c.cat]?.lvl ?? 0;
      const ok = lv >= c.mastery;
      box.appendChild(h('div.codex-entry', { style: ok ? '' : 'opacity:.5' }, h('h4', t('combo.' + c.id), h('small', { style: 'color:var(--dim);margin-left:8px' }, catName(c.cat))),
        h('p', `${c.seq.map((q) => q === 'T' ? L('Tippen', 'Tap') : q === 'H' ? L('Halten', 'Hold') : ({ U: '↑', D: '↓', L: '←', R: '→' } as Record<string, string>)[q]).join(' · ')} — ${ok ? L('beherrscht', 'mastered') : L('ab Meisterschaft ', 'from mastery ') + c.mastery}`)));
    }
  }
  if (sub === 'places') for (const id of cx.places) if (MAPS[id]) box.appendChild(h('div.codex-entry', h('h4', tx(MAPS[id].name)), MAPS[id].desc ? h('p', tx(MAPS[id].desc!)) : null));
}

// =================================================================================== Händler
export function shop(app: App, id: string): void {
  const s = app.session!;
  const def = SHOPS[id];
  if (!def) return;
  s.mode = 'menu'; app.menuOpen = true;
  let close = (): void => undefined;
  let tab: 'buy' | 'sell' | 'craft' = 'buy';
  const rng = new Rng((Date.now() >>> 0) ^ 0x9e3779b9);
  const head = h('div.sub');
  const tabs = h('div.tabs');
  const box = h('div.scroll');
  const msg = (r: { ok: boolean; msg: string }) => { if (!r.ok) { audio.sfx('ui_error'); s.ui.toast(t(r.msg), 'warn'); } };
  const render = () => {
    head.textContent = `${tx(def.name)} · ${s.save.gold} ◈`;
    tabs.innerHTML = '';
    const tl: [typeof tab, [string, string]][] = [['buy', ['Kaufen', 'Buy']], ['sell', ['Verkaufen', 'Sell']]];
    if (def.craft) tl.push(['craft', ['Pfeile fertigen', 'Craft arrows']]);
    for (const [k, nm] of tl) tabs.appendChild(btn(tx(nm), () => { tab = k; render(); }, tab === k ? 'on small' : 'small'));
    box.innerHTML = '';
    const list = h('div.list');
    box.appendChild(list);
    if (tab === 'buy') for (const ln of shopList(id, s.save.story.ch)) {
      const b = ln.base;
      const name = b ? tx(b.name ?? [ln.entry.id, ln.entry.id]) : ln.ammo ? tx(['Pfeile: ', 'Arrows: ']) + tx(AMMO_NAMES[ln.ammo] ?? [ln.ammo, ln.ammo]) : ln.entry.id;
      list.appendChild(h('button.item', { onclick: () => { const r = buy(s.save, id, ln.idx, rng); msg(r); if (r.ok) { audio.sfx('buy'); s.refreshStats(); s.storyEvent(null); } render(); }, disabled: s.save.gold < ln.price },
        iconFit(b?.icon ?? (ln.ammo ? 'ammo_' + ln.ammo : 'ic_relic'), 32), h('span.nm', name + (ln.n > 1 ? ` ×${ln.n}` : ''), b?.desc ? h('small', tx(b.desc)) : null), h('span.pr', ln.price + ' ◈')));
    }
    if (tab === 'sell') {
      const items = s.save.bag.filter((it) => !isEquipped(s.save, it.uid) && ITEMS[it.base] && ITEMS[it.base].slot !== 'key');
      if (!items.length) list.appendChild(h('div.sub', L('Nichts zu verkaufen.', 'Nothing to sell.')));
      for (const it of items) {
        const b = ITEMS[it.base]!;
        list.appendChild(h('button.item', { onclick: () => { const r = sell(s.save, it.uid, id); msg(r); if (r.ok) audio.sfx('sell'); render(); } },
          iconFit(b.icon, 32), h('span.nm', h('span.r' + it.rarity, tx(itemName(it)) + (it.n && it.n > 1 ? ' ×' + it.n : ''))), h('span.pr', '+' + sellPrice(it, def.sell) + ' ◈')));
      }
    }
    if (tab === 'craft') for (const [aid, a] of Object.entries(AMMO)) {
      if (!a.craft) continue;
      const need = a.craft.map(([m, n]) => `${tx(ITEMS[m]?.name ?? [m, m])} ×${n} (${s.count(m)})`).join(', ');
      list.appendChild(h('button.item', { onclick: () => { const r = craftAmmo(s.save, aid, 1); msg(r); if (r.ok) { audio.sfx('smith_hammer'); if (!s.save.unlocked.ammo.includes(aid)) s.save.unlocked.ammo.push(aid); } render(); } },
        iconFit('ammo_' + aid, 32), h('span.nm', tx(['Pfeile: ', 'Arrows: ']) + tx(AMMO_NAMES[aid] ?? [aid, aid]) + ' ×10', h('small', need)), h('span.pr', `${s.save.ammo[aid] ?? 0}`)));
    }
    requestAnimationFrame(() => nav.focusFirst());
  };
  const finish = () => { close(); app.menuOpen = false; if (s.mode === 'menu') s.mode = 'play'; s.refreshStats(); app.hud.changed(); };
  const panel = h('div.panel.frame', { style: 'height:min(94vh,640px)' }, h('h2', L('Handel', 'Trade')), head, tabs, h('div.rune-line'), box, h('div.row.end', { style: 'margin-top:8px' }, btn(L('Fertig', 'Done'), finish, 'back')));
  close = show(h('div.screen', panel), finish);
  render();
}

// =================================================================================== Schmied
export function smith(app: App): void {
  const s = app.session!;
  s.mode = 'menu'; app.menuOpen = true;
  let close = (): void => undefined;
  let sel: number | null = null;
  const left = h('div.list'), right = h('div');
  const head = h('div.sub');
  const msg = (r: { ok: boolean; msg: string }) => { s.ui.toast(t(r.msg), r.ok ? 'info' : 'warn'); audio.sfx(r.ok ? 'smith_hammer' : 'ui_error'); };
  const render = () => {
    head.textContent = `${s.save.gold} ◈`;
    left.innerHTML = ''; right.innerHTML = '';
    const gear = s.save.bag.filter((it) => ITEMS[it.base] && isGear(ITEMS[it.base]!));
    for (const it of gear) {
      left.appendChild(h('button.item' + (sel === it.uid ? '.on' : ''), { onclick: () => { sel = it.uid; render(); } }, iconFit(ITEMS[it.base]!.icon, 32),
        h('span.nm', h('span.r' + it.rarity, tx(itemName(it))), h('small', isEquipped(s.save, it.uid) ? L('angelegt', 'equipped') : '')), h('span.pr', `${L('St.', 'Lv')} ${it.lvl}`)));
    }
    const it = sel !== null ? findItem(s.save, sel) : undefined;
    if (!it) { right.appendChild(h('div.sub', L('Wähle ein Stück aus dem Beutel.', 'Choose a piece from your bag.'))); return; }
    const p = itemPower(it);
    right.appendChild(h('h3', { style: 'font-weight:normal;margin:0 0 6px' }, h('span.r' + it.rarity, tx(itemName(it))), h('small', { style: 'color:var(--dim);margin-left:8px' }, tx(RARITIES[it.rarity].name))));
    const st = h('div.statgrid');
    if (p.dmg) st.append(h('span.k', t('dmg')), h('span', fmtV(p.dmg)), h('span'));
    if (p.armor) st.append(h('span.k', t('stat.armor')), h('span', fmtV(p.armor)), h('span'));
    for (const [k, v] of Object.entries(p.stats)) st.append(h('span.k', t('stat.' + k)), h('span', fmtV(v as number)), h('span'));
    right.appendChild(st);
    right.appendChild(h('div.rune-line'));
    const up = upgradeInfo(s.save, it.uid);
    if (up) right.appendChild(h('div.set-row', h('label', `${L('Verstärken', 'Reinforce')} +${it.plus + 1}`, h('small', up.max ? L('Höchststufe erreicht', 'Maximum reached') : `${up.gold} ◈ · ` + up.mats.map(([m, n]) => `${tx(ITEMS[m]?.name ?? [m, m])} ×${n} (${s.count(m)})`).join(', '))),
      btn(L('Schmieden', 'Forge'), () => { msg(upgrade(s.save, it.uid)); s.refreshStats(); render(); }, up.max ? 'small' : 'small primary')));
    const b = ITEMS[it.base]!;
    if (b.slot === 'weapon') {
      const row = h('div.row', { style: 'flex-wrap:wrap;gap:4px' });
      for (const e of ELEMS) {
        const inf = enchantInfo(s.save, it.uid, e);
        if (!inf) continue;
        row.appendChild(btn(h('span', icon('el_' + e, 1), ' ' + tx(ELEM_NAMES[e])), () => { msg(enchant(s.save, it.uid, e)); s.refreshStats(); render(); }, 'small'));
      }
      const inf0 = enchantInfo(s.save, it.uid, 'fire');
      right.appendChild(h('div.set-row', h('label', L('Verzaubern', 'Enchant'), h('small', inf0 ? `${inf0.gold} ◈ · ${L('Material je Element', 'material per element')}` : '')), row));
    }
    if (!isEquipped(s.save, it.uid)) right.appendChild(h('div.set-row', h('label', L('Zerlegen', 'Salvage'), h('small', L('gibt Material zurück', 'returns materials'))), btn(L('Zerlegen', 'Salvage'), () => confirm(L('Wirklich zerlegen?', 'Really salvage?'), () => { msg(salvage(s.save, it.uid)); sel = null; render(); }), 'small danger')));
    requestAnimationFrame(() => nav.focusFirst());
  };
  const finish = () => { close(); app.menuOpen = false; if (s.mode === 'menu') s.mode = 'play'; s.refreshStats(); app.hud.changed(); };
  const panel = h('div.panel.wide.frame', { style: 'height:min(94vh,640px)' }, h('h2', L('Schmiede', 'Smithy')), head, h('div.rune-line'), h('div.two', h('div.scroll', left), h('div.scroll', right)),
    h('div.row.end', { style: 'margin-top:8px' }, btn(L('Fertig', 'Done'), finish, 'back')));
  close = show(h('div.screen', panel), finish);
  render();
}

// =================================================================================== Tod
export function dead(app: App): void {
  const s = app.session!;
  app.touch.reset();
  let close = (): void => undefined;
  const again = btn(L('Am Mondaltar erwachen', 'Wake at the moon altar'), () => { close(); void s.respawn(); }, 'primary');
  again.setAttribute('data-autofocus', '');
  const el = h('div.screen.clear.dead', h('div.dead-veil'), h('div', { style: 'position:relative;text-align:center' }, h('h2', L('Gefallen', 'Fallen')),
    h('p', { style: 'color:var(--dim);font-style:italic;margin:0 0 18px' }, L('Die Asche legt sich auf dich. Doch der Splitter in deiner Hand glimmt noch.', 'The ash settles upon you. Yet the shard in your hand still glows.')),
    h('div.menu-list', { style: 'margin:auto' }, again, btn(L('Letzten Stand laden', 'Load last save'), () => { close(); void app.loadGame(app.slot); }), btn(L('Zum Titel', 'Quit to title'), () => { close(); void app.quitToTitle(); }))));
  close = show(el);
}

// =================================================================================== Ende
export function ending(app: App, id: string): void {
  const s = app.session!;
  const def = ENDINGS.find((e) => e.id === id);
  if (!s.save.endings.includes(id)) s.save.endings.push(id);
  const epis = EPILOGUES.filter((e) => checkAll(e.if, s));
  const steps: SceneStep[] = [...(def?.steps ?? []), ...epis.flatMap((e) => e.steps)];
  // Szene aus den Schritten bauen und abspielen
  const tmpId = '__ending_' + id;
  (SCENES as Record<string, { id: string; steps: SceneStep[] }>)[tmpId] = { id: tmpId, steps };
  s.autosave();
  app.scenes.play(tmpId, () => {
    const after = () => ngPlus(app);
    if (SCENES.sc4_credits) app.scenes.play('sc4_credits', after); else after();
  });
}

function ngPlus(app: App): void {
  const s = app.session!;
  let close = (): void => undefined;
  const el = h('div.screen.opaque', h('div.panel.frame', { style: 'text-align:center;width:min(94vw,520px)' }, h('h2', L('Das Ende', 'The End')), h('div.rune-line'),
    h('p', L('Du hast Velgrund ein Ende geschenkt. Willst du noch einmal beginnen – mit allem, was du gelernt hast? Gegner werden stärker, die Beute besser.', 'You have given Velgrund an ending. Begin again – with all you have learned? Foes grow stronger, the spoils richer.')),
    h('div.menu-list', { style: 'margin:auto' },
      btn(L('Neues Spiel+ beginnen', 'Begin New Game+'), () => { close(); const ns = newGamePlus(s.save); writeSlot(app.slot, ns); void app.loadGame(app.slot, ns); }, 'primary'),
      btn(L('Zum Titel', 'Quit to title'), () => { close(); void app.quitToTitle(); }))));
  close = show(el);
}

/** Neues Spiel+: Stufe, Werte, Ausrüstung, Meisterschaft, Kodex und Freischaltungen bleiben; Welt und Geschichte von vorn */
export function newGamePlus(old: SaveData): SaveData {
  const sp = MAPS.grauhafen?.spawns.start ?? [32, 29];
  return newGamePlusData(old, 'grauhafen', sp[0], sp[1]);
}

void QUESTS; void ELEMENTS; void sellPrice;
