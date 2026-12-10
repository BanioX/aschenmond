/**
 * Gegner, Bosse, Übungspuppen, Beschwörungen und Begleiter-Kampfwerte.
 * Inhalte je Kapitel in src/data/foes/*.ts; hier werden sie zusammengeführt und vervollständigt:
 * Jeder Angriff bekommt eine Animation, die zur Bauart passt, und `anims` listet alles, was gebacken wird.
 */
import type { FoeAttack, FoeDef } from '../core/types';
import { HUMAN_ANIMS, BEAST_ANIMS } from '../art/rig';
import { CH1 } from './foes/ch1';
import { CH2 } from './foes/ch2';
import { CH3 } from './foes/ch3';
import { BOSSES, BOSS_LINES } from './foes/bosses';
import { MISC } from './foes/misc';

export { BOSS_LINES };

/** Passende Menschen-Animation je Angriffsart */
const HUMAN_BY_KIND: Record<FoeAttack['kind'], string> = {
  melee: 'side_r', cone: 'spin', shot: 'shoot', cast: 'cast', nova: 'summon', leap: 'heavy', charge: 'thrust',
  beam: 'cast', rain: 'summon', summon: 'summon', heal: 'selfcast', counter: 'block',
};
const BEAST_BY_KIND: Record<FoeAttack['kind'], string> = {
  melee: 'atk', cone: 'atk2', shot: 'atk2', cast: 'cast', nova: 'special', leap: 'atk2', charge: 'atk2',
  beam: 'cast', rain: 'cast', summon: 'special', heal: 'cast', counter: 'cast',
};

function finish(d: FoeDef): FoeDef {
  const human = d.look.t === 'human';
  const valid = human ? HUMAN_ANIMS : BEAST_ANIMS;
  const attacks = d.attacks.map((k) => (k.anim && valid[k.anim] ? k : { ...k, anim: (human ? HUMAN_BY_KIND : BEAST_BY_KIND)[k.kind] }));
  const base = human ? ['idle', 'walk', 'hit', 'stagger', 'die'] : ['idle', 'walk', 'hit', 'die'];
  const anims = [...new Set([...base, ...attacks.map((k) => k.anim!), ...(d.anims ?? [])])].filter((a) => valid[a]);
  return { ...d, attacks, anims };
}

const ALL: FoeDef[] = [...MISC, ...CH1, ...CH2, ...CH3, ...BOSSES];
export const FOES: Record<string, FoeDef> = Object.fromEntries(ALL.map((d) => [d.id, finish(d)]));
