/** Schnittstelle der Audio-Schicht. Umsetzung in src/audio/audio.ts (WebAudio, alles prozedural, keine Samples). */
import type { Elem } from '../core/types';

/** Klänge. Element-Klänge gibt es je Element: z. B. 'cast_fire', 'impact_ice', 'charge_storm'. */
export type Sfx =
  // Nahkampf
  | 'swing' | 'swing_heavy' | 'hit' | 'hit_heavy' | 'crit' | 'block' | 'parry' | 'guard_break' | 'stagger' | 'bash'
  // Fernkampf
  | 'bow_draw' | 'bow_shot' | 'crossbow' | 'arrow_hit' | 'throw'
  // Magie
  | `cast_${Elem}` | `impact_${Elem}` | `charge_${Elem}` | 'charge_up' | 'rune_charge' | 'rune_release' | 'enchant' | 'reaction'
  | 'summon' | 'unsummon' | 'transform' | 'revert' | 'heal' | 'buff' | 'counterspell'
  // Gestalten
  | 'wolf_bite' | 'wolf_howl' | 'crow_caw' | 'crow_dive' | 'golem_slam' | 'spirit_drain'
  // Held
  | 'step' | 'roll' | 'hurt' | 'death' | 'levelup' | 'mastery' | 'potion' | 'pickup' | 'gold' | 'no_mana' | 'no_stamina'
  // Gegner
  | 'foe_tell' | 'foe_tell_red' | 'foe_die' | 'foe_hurt' | 'foe_shot' | 'beast_growl' | 'undead_moan' | 'boss_roar' | 'boss_phase' | 'boss_die'
  // Welt
  | 'door' | 'chest' | 'altar' | 'save' | 'quest' | 'quest_done' | 'discover' | 'bell' | 'smith_hammer' | 'buy' | 'sell'
  // Oberfläche
  | 'ui_click' | 'ui_back' | 'ui_tick' | 'ui_open' | 'ui_close' | 'ui_error' | 'ui_select' | 'dialog_next' | 'text_blip';

/** Musik. Kampfmusik wird über setCombat() weich dazugemischt, nicht als eigener Track. */
export type Track =
  | 'none' | 'title' | 'yard' | 'town1' | 'town2' | 'town3'
  | 'wild1' | 'wild2' | 'wild3' | 'dungeon1' | 'dungeon2' | 'dungeon3'
  | 'boss' | 'final' | 'ending' | 'death';

/** Umgebungsklang (eigene Lautstärke) */
export type Ambience = 'none' | 'wind' | 'rain' | 'forest' | 'marsh' | 'cave' | 'town' | 'fire' | 'void' | 'snow';

export interface SfxOpts { pitch?: number; vol?: number; /** −1 (links) … 1 (rechts) */ pan?: number; }

export interface AudioApi {
  /** Bei der ersten Nutzergeste aufrufen (AudioContext anlegen/fortsetzen). Mehrfach aufrufbar. */
  unlock(): void;
  sfx(name: Sfx, opts?: SfxOpts): void;
  /** Musik wechseln (weich überblenden). Gleicher Track = nichts tun. */
  music(track: Track): void;
  /** 0..1: Kampf-Intensität; Trommeln/Streicher-Ostinato werden weich zugemischt */
  setCombat(v: number): void;
  ambience(a: Ambience): void;
  /** Lautstärken 0..1 */
  setVolumes(music: number, sfx: number, ambience: number): void;
  setPaused(p: boolean): void;
  setDucked(d: boolean): void;
  /** Zeitlupe (Ringmenü verlangsamt): 0.25..1, senkt Tonhöhe/Tempo dezent */
  setSlow(f: number): void;
}
