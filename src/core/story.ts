/**
 * Geschichte: Formen für Dialoge, Quests, Personen, Begleiter, Zwischensequenzen und die Logik dazu
 * (Bedingungen prüfen, Wirkungen anwenden, Quest-Ziele verfolgen). Ohne Phaser/DOM.
 * Inhalte liegen in src/data/story/… als Datentabellen.
 */
import type { Look } from '../art/rig';
import type { Attr, Elem } from './types';
import type { Txt } from '../i18n';

export type QState = 'none' | 'active' | 'done' | 'failed';
export type Faction = 'order' | 'guild' | 'moor' | 'still' | 'court';

/** Bedingung (alle Felder eines Objekts müssen gelten) */
export interface Cond {
  /** Merker gesetzt (≠ 0) bzw. bestimmter Wert */
  flag?: string; is?: number;
  /** Merker ungesetzt */
  unset?: string;
  quest?: string; state?: QState | QState[];
  /** Quest mindestens in Stufe n (und aktiv oder fertig) */
  stage?: number;
  item?: string; n?: number;
  gold?: number;
  attr?: Attr; min?: number;
  /** Begleiter dabei (in der Gruppe) bzw. beigetreten */
  companion?: string; joined?: boolean;
  ch?: number;
  moon?: 'full' | 'new';
  night?: boolean;
  rep?: Faction; repMin?: number;
  not?: Cond;
  any?: Cond[];
}

/** Wirkung */
export interface Effect {
  set?: string; v?: number;
  add?: string;
  quest?: string; to?: QState; toStage?: number;
  give?: string; n?: number;
  take?: string;
  gold?: number;
  xp?: number;
  join?: string; leave?: string;
  shop?: string; smith?: boolean; rest?: boolean; train?: boolean;
  /** Kampf: Gruppe aus der Karte (foes[].once) auslösen oder Person wird feindlich */
  fight?: string;
  goto?: string; spawn?: string;
  rep?: Faction;
  ending?: string;
  scene?: string;
  /** Gestalt/Beschwörung/Element/Munition freischalten: 'form:wolf', 'summon:wisp', 'orb:ice', 'ammo:silver' */
  unlock?: string;
  codex?: string;
  ch?: number;
  /** Hinweis-Text unten (Toast) */
  toast?: Txt;
  /** Person verschwindet / erscheint */
  hide?: string; show?: string;
}

export interface DlgOpt {
  text: Txt;
  to?: string;
  if?: Cond[];
  fx?: Effect[];
  /** Ton der Antwort (Symbol im Dialog) */
  tone?: 'ask' | 'kind' | 'hard' | 'lie' | 'deal' | 'leave';
  /** Auswahl nach einmaligem Wählen ausblenden */
  once?: boolean;
}
export interface DlgNode {
  id: string;
  /** Sprecher: Personen-ID, 'hero', Begleiter-ID oder '' (Erzähler) */
  who: string;
  text: Txt;
  opts?: DlgOpt[];
  /** ohne Antworten: weiter zu */
  next?: string;
  fx?: Effect[];
  /** Einstieg: Knoten mit entry=true werden der Reihe nach geprüft, der erste passende beginnt */
  entry?: boolean;
  if?: Cond[];
  /** Gesichtsausdruck/Stimmung fürs Porträt */
  mood?: 'calm' | 'angry' | 'sad' | 'fear' | 'smile';
}
export interface Dialog { id: string; nodes: DlgNode[]; }

export interface Goal {
  kill?: string; n?: number;
  talk?: string;
  reach?: string; x?: number; y?: number; r?: number;
  item?: string;
  flag?: string;
}
export interface QuestStage { text: Txt; goal?: Goal; fx?: Effect[]; /** Marker auf der Karte */ map?: string; x?: number; y?: number; }
export interface QuestDef {
  id: string; ch: number; main: boolean;
  name: Txt;
  giver?: string;
  /** Ort, wo sie beginnt (Kodex/Karte) */
  where?: string;
  stages: QuestStage[];
  reward?: Effect[];
  /** Begleiter-Quest von */
  companion?: string;
  /** Kurzbeschreibung fürs Logbuch */
  desc: Txt;
}

export interface NpcDef {
  id: string;
  name: Txt;
  title?: Txt;
  look: Look;
  dialog?: string;
  role?: 'merchant' | 'smith' | 'trainer' | 'quest' | 'citizen' | 'companion' | 'villain';
  shop?: string;
  /** steht nur da, wenn */
  if?: Cond[];
  /** läuft umher (Radius) */
  wander?: number;
  /** Stimmlage für Sprech-Blips (Tonhöhe) */
  voice?: number;
  faction?: Faction;
  /** Kurzzeile über dem Kopf beim Vorbeigehen */
  bark?: Txt[];
}

export interface CompanionDef {
  id: string;
  name: Txt;
  title: Txt;
  /** Kampfwerte/Angriffe als Gegner-Vorlage (team 0), Angriff mit Endung _special = Fähigkeit */
  foe: string;
  npc: string;
  bio: Txt;
  style: Txt;
  quest: string;
  elem?: Elem;
  /** Sätze im Kampf/Erkunden */
  barks: { combat: Txt[]; low: Txt[]; kill: Txt[]; idle: Txt[]; ability: Txt };
}

/** Zwischensequenz: Schritte nacheinander */
export type SceneStep =
  | { cam: [x: number, y: number, zoom: number, dur: number] }
  | { say: string; text: Txt; mood?: DlgNode['mood'] }
  | { image: string; text: Txt }
  | { wait: number }
  | { fx: Effect[] }
  | { move: string; x: number; y: number }
  | { anim: string; a: string }
  | { flash: string }
  | { shake: number }
  | { music: string }
  | { title: Txt; sub?: Txt };
export interface SceneDef { id: string; steps: SceneStep[]; }

export interface EndingDef { id: string; name: Txt; if: Cond[]; steps: SceneStep[]; }

/** Spielstand-Teil der Geschichte */
export interface StoryState {
  flags: Record<string, number>;
  quests: Record<string, { st: QState; stage: number; n: number }>;
  rep: Partial<Record<Faction, number>>;
  /** gewählte Dialogoptionen (once) */
  picked: string[];
  ch: number;
  hidden: string[];
  shown: string[];
}
export const freshStory = (): StoryState => ({ flags: {}, quests: {}, rep: {}, picked: [], ch: 1, hidden: [], shown: [] });

/** Was die Story-Logik vom Spiel wissen muss */
export interface StoryHost {
  st: StoryState;
  count(item: string): number;
  gold(): number;
  attr(a: Attr): number;
  inParty(id: string): boolean;
  joined(id: string): boolean;
  moon(): 'full' | 'new' | 'other';
  night(): boolean;
  /** Wirkungen, die das Spiel ausführt (Gegenstände, Gold, Szenen …) */
  run(e: Effect): void;
}

export function check(c: Cond | undefined, h: StoryHost): boolean {
  if (!c) return true;
  const s = h.st;
  if (c.flag !== undefined) { const v = s.flags[c.flag] ?? 0; if (c.is !== undefined ? v !== c.is : v === 0) return false; }
  if (c.unset !== undefined && (s.flags[c.unset] ?? 0) !== 0) return false;
  if (c.quest !== undefined) {
    const q = s.quests[c.quest] ?? { st: 'none', stage: 0, n: 0 };
    if (c.state !== undefined) { const ok = Array.isArray(c.state) ? c.state.includes(q.st) : q.st === c.state; if (!ok) return false; }
    if (c.stage !== undefined && (q.st === 'none' || q.stage < c.stage)) return false;
  }
  if (c.item !== undefined && h.count(c.item) < (c.n ?? 1)) return false;
  if (c.gold !== undefined && h.gold() < c.gold) return false;
  if (c.attr !== undefined && h.attr(c.attr) < (c.min ?? 0)) return false;
  if (c.companion !== undefined) { if (c.joined ? !h.joined(c.companion) : !h.inParty(c.companion)) return false; }
  if (c.ch !== undefined && s.ch < c.ch) return false;
  if (c.moon !== undefined && h.moon() !== c.moon) return false;
  if (c.night !== undefined && h.night() !== c.night) return false;
  if (c.rep !== undefined && (s.rep[c.rep] ?? 0) < (c.repMin ?? 1)) return false;
  if (c.not !== undefined && check(c.not, h)) return false;
  if (c.any !== undefined && !c.any.some((x) => check(x, h))) return false;
  return true;
}
export const checkAll = (cs: Cond[] | undefined, h: StoryHost): boolean => !cs || cs.every((c) => check(c, h));

/** Wirkungen anwenden: Story-eigene sofort, den Rest reicht host.run() ans Spiel */
export function apply(fx: Effect[] | undefined, h: StoryHost, quests: Record<string, QuestDef>): void {
  if (!fx) return;
  const s = h.st;
  for (const e of fx) {
    if (e.set !== undefined) s.flags[e.set] = e.v ?? 1;
    if (e.add !== undefined) s.flags[e.add] = (s.flags[e.add] ?? 0) + (e.v ?? 1);
    if (e.quest !== undefined) setQuest(h, quests, e.quest, e.to ?? 'active', e.toStage);
    if (e.rep !== undefined) s.rep[e.rep] = (s.rep[e.rep] ?? 0) + (e.v ?? 1);
    if (e.ch !== undefined) s.ch = Math.max(s.ch, e.ch);
    if (e.hide !== undefined && !s.hidden.includes(e.hide)) { s.hidden.push(e.hide); s.shown = s.shown.filter((x) => x !== e.hide); }
    if (e.show !== undefined) { s.hidden = s.hidden.filter((x) => x !== e.show); if (!s.shown.includes(e.show)) s.shown.push(e.show); }
    h.run(e);
  }
}

export function setQuest(h: StoryHost, quests: Record<string, QuestDef>, id: string, to: QState, stage?: number): void {
  const s = h.st, def = quests[id];
  const q = s.quests[id] ?? (s.quests[id] = { st: 'none', stage: 0, n: 0 });
  if (q.st === 'done' || q.st === 'failed') return;
  const was = q.st;
  q.st = to;
  if (stage !== undefined && stage > q.stage) { q.stage = stage; q.n = 0; }
  if (to === 'active' && was === 'none') h.run({ toast: def?.name, quest: id, to: 'active' });
  if (to === 'active' && def && stage !== undefined) apply(def.stages[stage]?.fx, h, quests);
  if (to === 'done' && def) { apply(def.reward, h, quests); h.run({ quest: id, to: 'done' }); }
  if (to === 'active') progress(h, quests, null);
}

/** Ereignis aus dem Spiel: Ziel-Fortschritt prüfen. ev = null prüft nur Merker/Gegenstände. */
export function progress(h: StoryHost, quests: Record<string, QuestDef>, ev: { kill?: string; talk?: string; reach?: string; x?: number; y?: number } | null): boolean {
  let changed = false;
  for (const id in h.st.quests) {
    const q = h.st.quests[id];
    if (q.st !== 'active') continue;
    const def = quests[id];
    if (!def) continue;
    let guard = 0;
    while (guard++ < 20) {
      const stg = def.stages[q.stage];
      const g = stg?.goal;
      if (!g) break;
      let met = false;
      if (g.kill && ev?.kill === g.kill) { q.n++; if (q.n >= (g.n ?? 1)) met = true; }
      else if (g.talk && ev?.talk === g.talk) met = true;
      else if (g.reach && ev?.reach === g.reach && (g.x === undefined || Math.hypot((ev.x ?? 0) - g.x, (ev.y ?? 0) - (g.y ?? 0)) <= (g.r ?? 3))) met = true;
      else if (g.item && h.count(g.item) >= (g.n ?? 1)) met = true;
      else if (g.flag && (h.st.flags[g.flag] ?? 0) !== 0) met = true;
      if (!met) break;
      changed = true;
      ev = null;
      q.stage++; q.n = 0;
      if (q.stage >= def.stages.length) { setQuest(h, quests, id, 'done'); break; }
      apply(def.stages[q.stage].fx, h, quests);
      h.run({ quest: id, toStage: q.stage });
    }
  }
  return changed;
}

/** Dialog-Einstieg wählen */
export function entryNode(d: Dialog, h: StoryHost): DlgNode | null {
  for (const n of d.nodes) if (n.entry && checkAll(n.if, h)) return n;
  return d.nodes[0] ?? null;
}
export function nodeById(d: Dialog, id: string): DlgNode | null { return d.nodes.find((n) => n.id === id) ?? null; }
export function optionsOf(d: Dialog, n: DlgNode, h: StoryHost): DlgOpt[] {
  return (n.opts ?? []).filter((o, i) => checkAll(o.if, h) && !(o.once && h.st.picked.includes(d.id + ':' + n.id + ':' + i)));
}
export function pickOption(d: Dialog, n: DlgNode, o: DlgOpt, h: StoryHost, quests: Record<string, QuestDef>): DlgNode | null {
  const i = (n.opts ?? []).indexOf(o);
  if (o.once) h.st.picked.push(d.id + ':' + n.id + ':' + i);
  apply(o.fx, h, quests);
  return o.to ? nodeById(d, o.to) : null;
}
