/**
 * Figuren in der Welt: Held, Gegner, Begleiter, Beschwörungen, NPCs. Ein Objekt je Figur, alle Felder
 * vorab angelegt (keine Formänderung zur Laufzeit). Statuseffekte als feste Arrays.
 */
import type { ActionDef, FoeAttack, FoeDef, Team } from './types';
import type { StatusId } from './types';

export type Kind = 'hero' | 'foe' | 'ally' | 'summon' | 'npc';
export const STATUS_IDS: readonly StatusId[] = ['burn', 'chill', 'freeze', 'shock', 'root', 'bleed', 'poison', 'blind', 'curse', 'stagger', 'slow', 'weaken', 'vulnerable', 'silence', 'haste', 'regen', 'ward', 'stoneskin', 'drain'];
export const SI: Record<StatusId, number> = Object.fromEntries(STATUS_IDS.map((s, i) => [s, i])) as Record<StatusId, number>;
export const NST = STATUS_IDS.length;

export type ActorState = 'idle' | 'move' | 'act' | 'block' | 'charge' | 'stagger' | 'dead' | 'attack';

let nextId = 1;
export class Actor {
  id = nextId++;
  kind: Kind = 'foe';
  team: Team = 1;
  def: FoeDef | null = null;
  /** Schlüssel des Sprite-Satzes */
  set = '';
  name = '';
  x = 0; y = 0; z = 0; vx = 0; vy = 0;
  /** Schubkraft (Rückstoß), klingt ab */
  kx = 0; ky = 0;
  face = 0; r = 0.4; mass = 1;
  hp = 100; hpMax = 100; mp = 0; mpMax = 0; sta = 0; staMax = 0;
  armor = 0; dmg = 10; speed = 3; crit = 0.05; critMul = 1.8;
  alive = true; deadT = 0;
  state: ActorState = 'idle';
  // Aktion (Held, Gestalten)
  act: ActionDef | null = null;
  actT = 0; actDur = 0; actAngle = 0; actHit = 0; actShot = false; actMul = 1; actCat = '';
  hitIds: number[] = [];
  /** Angriff (Gegner-KI): 0 Ankündigung, 1 aktiv, 2 Erholung */
  atk: FoeAttack | null = null; atkT = 0; atkPhase = 0; atkDone = false; atkX = 0; atkY = 0;
  cds: Record<string, number> = {};
  blockT = -1; blockKind = '';
  stagger = 0; flash = 0; iframes = 0;
  /** nach einer Parade: nächster Treffer kritisch (Sekunden Restzeit) */
  riposte = 0;
  st = new Float32Array(NST);
  stPow = new Float32Array(NST);
  stTick = 0;
  anim = 'idle'; animT = 0; animLen = 0.6; animLoop = true;
  // KI
  target: Actor | null = null;
  aiT = 0; aiMode = 0; homeX = 0; homeY = 0; aggro = false; strafe = 1; token = false;
  life = -1; owner: Actor | null = null;
  /** Befehl (Begleiter): follow, attack, hold, retreat */
  order = 'follow';
  fly = false; ghost = false;
  /** Gestalt (Held verwandelt) */
  form = '';
  traits = 0;
  /** Elite/Boss-Phase */
  phase = 0;
  hpScale = 1; dmgScale = 1;
  /** gesprochen (NPC) */
  npc = '';
  talkT = 0;
  /** Elite-Variante; Gruppen-Merker (once-ID aus der Karte) */
  elite = false; tag = '';
  /** Lauf-Schaden für Kodex/Treffer-Bilanz */
  lastHitBy = 0;

  has(s: StatusId): boolean { return this.st[SI[s]] > 0; }
  pow(s: StatusId): number { return this.st[SI[s]] > 0 ? this.stPow[SI[s]] : 0; }
  setAnim(a: string, len: number, loop: boolean): void {
    if (this.anim === a && loop && this.animLoop) { this.animLen = len; return; }
    this.anim = a; this.animT = 0; this.animLen = len; this.animLoop = loop;
  }
  /** kann gerade handeln? */
  get free(): boolean { return this.alive && this.stagger <= 0 && !this.has('freeze') && !this.has('stagger'); }
}

export const T_UNDEAD = 1, T_GUARD = 2, T_PARRYONLY = 4, T_COUNTER = 8, T_FLY = 16, T_ETHEREAL = 32, T_BEAST = 64, T_SWARM = 128, T_BOSS = 256, T_HEAVY = 512;
export const TRAIT_BITS: Record<string, number> = { undead: T_UNDEAD, guardFront: T_GUARD, parryOnly: T_PARRYONLY, counterspell: T_COUNTER, flying: T_FLY, ethereal: T_ETHEREAL, beast: T_BEAST, swarm: T_SWARM, boss: T_BOSS, heavy: T_HEAVY };
