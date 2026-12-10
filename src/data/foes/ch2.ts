/**
 * Kapitel 2 „Eisen und Schweigen“: Frostpass, Salzminen, Rabenhöhen, Schweigendes Kloster.
 * Etwa doppelt so zäh wie Kapitel 1, Schaden 16–28.
 */
import { atk, def, red, P, UNDEAD, BEAST, type Def } from './kit';

export const CH2: Def[] = [
  def({
    id: 'frost_wolf', name: ['Frostwolf', 'Frost Wolf'],
    desc: ['Bleiche Wölfe des Passes. Ihr Atem friert Stiefel am Boden fest. Feuer scheuen sie.', 'Pale wolves of the pass. Their breath freezes boots to the ground. They shy from fire.'],
    look: { t: 'beast', rig: 'quad', size: 1.12, c: '#b8c4cc', c2: '#8898a4', c3: '#e0e8ee', mane: '#d8e4ec', eyes: '#7ad8ff', eyeGlow: true },
    hp: 84, dmg: 16, armor: 6, speed: 3.9, r: 0.45, rank: 'minion', ai: 'skirmish',
    attacks: [atk('bite', 'melee', 1, { anim: 'atk', tell: 0.4, reach: 1.5 }), atk('breath', 'cone', 0.8, { anim: 'atk2', tell: 0.7, reach: 3, arc: 50, elem: 'ice', status: { id: 'chill', dur: 3, pow: 0.4 }, cd: 6 })],
    elem: { ...BEAST, fire: 1.6, ice: 0.3 }, traits: ['beast'], xp: 30, gold: [2, 6], loot: 'ch2_minion', ch: 2, moon: 'full',
  }),
  def({
    id: 'ice_wight', name: ['Frostwiedergänger', 'Frost Wight'],
    desc: ['Gefallene Passwächter, im Eis erstarrt und wieder aufgestanden. Ihre Klingen lassen das Blut gefrieren.', 'Fallen pass wardens, frozen in the ice and risen again. Their blades make blood freeze.'],
    look: { t: 'human', h: 1.86, skin: '#a8c0cc', torso: '#4a5a6a', legs: '#3a4654', boots: '#2a343e', head: 'helm', headC: '#6a7a8a', cape: '#5a6a7a', bony: true, eyes: '#9fe8ff', eyeGlow: true, weaponR: { kind: 'sword', c: '#bfe8ff', glow: '#9fe8ff' } },
    hp: 140, dmg: 18, armor: 14, speed: 2.4, r: 0.42, rank: 'minion', ai: 'melee',
    attacks: [atk('slash', 'melee', 1, { anim: 'side_r', reach: 1.8, elem: 'ice' }), atk('thrust', 'melee', 1.3, { anim: 'thrust', reach: 2.2, arc: 40, tell: 0.6, status: { id: 'chill', dur: 2, pow: 0.3 } }), red(atk('frostnova', 'nova', 1.2, { anim: 'summon', radius: 2.6, elem: 'ice', status: { id: 'freeze', dur: 1.2 }, tell: 1, cd: 10 }))],
    elem: { ...UNDEAD, fire: 1.6, ice: 0.2 }, traits: ['undead'], xp: 38, gold: [4, 10], loot: 'ch2_minion', ch: 2,
  }),
  def({
    id: 'salt_golem', name: ['Salzgolem', 'Salt Golem'],
    desc: ['Aus den Wänden der Salzminen gebrochen, von der Salzwitwe beseelt. Langsam, aber jeder Schlag erschüttert den Boden. Wasser und Sturm lösen ihn auf.', 'Broken from the walls of the salt mines, given life by the Salt Widow. Slow, but each blow shakes the ground. Water and storm dissolve it.'],
    look: { t: 'beast', rig: 'golem', size: 1.35, c: '#d8d0c0', c2: '#b0a898', c3: '#f0ebe0', glow: '#ffe0a0', spikes: '#e8e0d0', eyes: '#ffe0a0', eyeGlow: true },
    hp: 260, dmg: 24, armor: 30, speed: 1.4, r: 0.7, rank: 'elite', ai: 'brute',
    attacks: [atk('pound', 'melee', 1.1, { anim: 'atk', reach: 2, tell: 0.8, rec: 0.9 }), red(atk('quake', 'nova', 1.3, { anim: 'special', radius: 3, tell: 1.1, cd: 8, status: { id: 'stagger', dur: 0.6 } })), atk('shard', 'shot', 0.8, { anim: 'cast', proj: P.shard({ color: '#f0ebe0', count: 3, spread: 30 }), cd: 6, max: 9 })],
    elem: { storm: 1.5, ice: 1.3, earth: 0.4, poison: 0.2, fire: 0.8 }, traits: ['heavy'], xp: 70, gold: [8, 18], loot: 'ch2_elite', ch: 2,
  }),
  def({
    id: 'mine_crawler', name: ['Grubenkriecher', 'Mine Crawler'],
    desc: ['Spinnen so groß wie Hunde, die in den Stollen nisten. Sie kommen immer zu vielen.', 'Spiders the size of dogs nesting in the tunnels. They always come in numbers.'],
    look: { t: 'beast', rig: 'spider', size: 0.78, c: '#4a3a30', c2: '#2a201a', c3: '#6a5040', eyes: '#ffb040', eyeGlow: true },
    hp: 44, dmg: 13, armor: 4, speed: 3.6, r: 0.38, rank: 'minion', ai: 'swarm',
    attacks: [atk('bite', 'melee', 1, { anim: 'atk', tell: 0.38, reach: 1.3, status: { id: 'poison', dur: 3, pow: 0.2, chance: 0.4 } }), atk('web', 'shot', 0.3, { anim: 'atk2', proj: P.spit({ color: '#e0e0d0', net: true, lob: false, speed: 10 }), status: { id: 'root', dur: 1.2 }, cd: 7, max: 7 })],
    elem: { ...BEAST, fire: 1.6 }, traits: ['beast', 'swarm'], xp: 18, gold: [0, 3], loot: 'ch2_minion', ch: 2,
  }),
  def({
    id: 'raven_knight', name: ['Rabenritter', 'Raven Knight'],
    desc: ['Vaels Leibwache in schwarzem Eisen. Der Turmschild deckt die ganze Front – greif von der Seite oder von hinten an.', 'Vael’s bodyguard in black iron. The tower shield covers his whole front – attack from the side or behind.'],
    look: { t: 'human', h: 1.96, bulk: 1.15, skin: '#b89a88', torso: '#2a2a30', legs: '#22222a', boots: '#18181e', pauldrons: '#3a3a44', head: 'helm', headC: '#2e2e36', cape: '#1a1a20', spikes: '#141418', eyes: '#ff5040', eyeGlow: true, weaponR: { kind: 'axe', c: '#8a8a96' }, shield: { kind: 'tower', c: '#24242c', c2: '#8a8a9a' } },
    hp: 170, dmg: 20, armor: 28, speed: 2.1, r: 0.48, rank: 'elite', ai: 'shield',
    attacks: [atk('chop', 'melee', 1.1, { anim: 'heavy', reach: 1.8, tell: 0.6 }), atk('bash', 'melee', 0.7, { anim: 'bash', reach: 1.5, status: { id: 'stagger', dur: 0.6 }, cd: 4 }), red(atk('cleave', 'cone', 1.4, { anim: 'spin', reach: 2.2, arc: 200, tell: 0.9, cd: 8 }))],
    elem: { storm: 1.3, shadow: 0.7 }, traits: ['guardFront', 'heavy'], xp: 55, gold: [8, 16], loot: 'ch2_elite', ch: 2,
  }),
  def({
    id: 'raven_archer', name: ['Rabenschütze', 'Raven Marksman'],
    desc: ['Armbrustschützen der Rabenhöhen. Sie schießen von Felsvorsprüngen und ziehen sich zurück, wenn du nahe kommst.', 'Crossbowmen of the raven heights. They shoot from ledges and fall back when you close in.'],
    look: { t: 'human', h: 1.8, skin: '#b89a88', torso: '#30303a', legs: '#24242c', boots: '#1a1a20', head: 'hood', headC: '#22222a', cape: '#18181e', belt: '#4a3626', eyes: '#ff5040', eyeGlow: true, weaponR: { kind: 'crossbow', c: '#5a5a62', c2: '#3a2a1e' } },
    hp: 95, dmg: 18, armor: 10, speed: 2.6, r: 0.4, rank: 'minion', ai: 'ranged',
    attacks: [atk('bolt', 'shot', 1, { anim: 'shoot', tell: 0.7, proj: P.bolt(), max: 13 }), atk('pierce', 'shot', 1.6, { anim: 'shoot', tell: 1.1, proj: P.bolt({ pierce: 3, speed: 22, color: '#ff8060' }), cd: 7, max: 14 }), atk('knife', 'melee', 0.8, { anim: 'tap', reach: 1.3, cd: 2.5 })],
    elem: { storm: 1.2 }, xp: 34, gold: [4, 10], loot: 'ch2_minion', ch: 2,
  }),
  def({
    id: 'silent_duelist', name: ['Stiller Fechter', 'Silent Duelist'],
    desc: ['Ein Mönch der Stillen, der das Schweigen brach und dem Hirten folgte. Seine Klinge lenkt alles ab – nur nach einer Parade ist er offen.', 'A monk of the Still who broke his silence to follow the Shepherd. His blade turns everything aside – only after a parry is he open.'],
    look: { t: 'human', h: 1.84, skin: '#c8b8a8', torso: '#cac4b8', legs: '#a8a296', boots: '#3a3430', robe: '#d8d4cc', robeLen: 0.5, head: 'mask', headC: '#f0ece4', trim: '#2a2a2a', belt: '#2a2a2a', weaponR: { kind: 'sword', c: '#e8e8f0', len: 1.15 } },
    hp: 150, dmg: 20, armor: 8, speed: 3, r: 0.42, rank: 'elite', ai: 'melee',
    attacks: [atk('cut', 'melee', 1, { anim: 'side_r', reach: 1.9, tell: 0.45 }), atk('cut2', 'melee', 1, { anim: 'side_l', reach: 1.9, tell: 0.4, cd: 2 }), atk('lunge', 'charge', 1.3, { anim: 'thrust', tell: 0.6, act: 0.3, max: 5, cd: 5 }), red(atk('flurry', 'cone', 1.6, { anim: 'spin', reach: 2.3, arc: 120, tell: 0.85, cd: 9 }))],
    elem: { shadow: 1.3, light: 0.8 }, traits: ['parryOnly'], xp: 60, gold: [6, 14], loot: 'ch2_elite', ch: 2,
  }),
  def({
    id: 'hollow_hound', name: ['Hohlhund', 'Hollow Hound'],
    desc: ['Hunde aus Knochen und Asche, die nichts mehr fühlen. Silber und Feuer brechen sie.', 'Hounds of bone and ash that feel nothing any more. Silver and fire break them.'],
    look: { t: 'beast', rig: 'quad', size: 1.2, c: '#3a2a2a', c2: '#241a1a', c3: '#5a3a34', spikes: '#8a7a6a', horns: '#b0a088', eyes: '#ff3020', eyeGlow: true },
    hp: 110, dmg: 18, armor: 10, speed: 3.6, r: 0.5, rank: 'minion', ai: 'melee',
    attacks: [atk('maul', 'melee', 1.1, { anim: 'atk', reach: 1.6, tell: 0.45 }), red(atk('rend', 'charge', 1.3, { anim: 'atk2', tell: 0.75, act: 0.5, max: 7, cd: 6 })), atk('howl', 'nova', 0.4, { anim: 'special', radius: 3.5, status: { id: 'weaken', dur: 4, pow: 0.3 }, cd: 12 })],
    elem: { ...BEAST, fire: 1.5 }, traits: ['beast'], xp: 36, gold: [2, 6], loot: 'ch2_minion', ch: 2, moon: 'new',
  }),
  def({
    id: 'snow_harpy', name: ['Schneeharpyie', 'Snow Harpy'],
    desc: ['Kreischende Frauengestalten mit Schwingen aus Raureif. Sie stoßen herab und reißen dich um.', 'Shrieking figures with wings of hoarfrost. They swoop down and tear you off your feet.'],
    look: { t: 'human', h: 1.7, skin: '#c8c0b8', hair: '#e8e8f0', hairStyle: 'wild', torso: '#9aa4ae', legs: '#7a848e', boots: '#5a626a', wings: '#c8d0d8', tail: '#aab4be', eyes: '#9fe8ff', eyeGlow: true, weaponR: { kind: 'claw', c: '#e0e8f0' }, weaponL: { kind: 'claw', c: '#e0e8f0' } },
    hp: 70, dmg: 15, armor: 2, speed: 4, r: 0.4, rank: 'minion', ai: 'flyer',
    attacks: [atk('rake', 'melee', 1, { anim: 'side_r', reach: 1.5, tell: 0.4 }), atk('swoop', 'charge', 1.3, { anim: 'thrust', tell: 0.6, act: 0.45, max: 7, cd: 5 }), atk('shriek', 'cone', 0.6, { anim: 'cast', reach: 3.5, arc: 70, elem: 'wind', status: { id: 'stagger', dur: 0.5 }, cd: 8 })],
    elem: { storm: 1.5, fire: 1.3, wind: 0.5, ice: 0.6 }, traits: ['flying'], xp: 30, gold: [2, 8], loot: 'ch2_minion', ch: 2,
  }),
  def({
    id: 'iron_thrall', name: ['Eisenknecht', 'Iron Thrall'],
    desc: ['Soldaten der Wacht, in ihre Rüstungen geschweißt und vom Eisenhirten geführt. Kaum zu verletzen, aber langsam. Blitz springt durch ihr Eisen.', 'Soldiers of the Watch, welded into their armour and led by the Iron Shepherd. Hard to hurt, but slow. Lightning leaps through their iron.'],
    look: { t: 'human', h: 2.1, bulk: 1.6, skin: '#8a7a6a', torso: '#4a4a4e', legs: '#3a3a3e', boots: '#2a2a2e', arms: '#4a4a4e', gloves: '#3a3a40', pauldrons: '#5a5a60', head: 'helm', headC: '#3e3e44', spikes: '#2a2a2e', eyes: '#ff8a3a', eyeGlow: true, weaponR: { kind: 'hammer', c: '#3a3a40', len: 1.2 } },
    hp: 240, dmg: 24, armor: 40, speed: 1.6, r: 0.6, rank: 'elite', ai: 'brute',
    attacks: [atk('slam', 'melee', 1.2, { anim: 'heavy', reach: 1.9, tell: 0.85, rec: 0.9 }), red(atk('sweep', 'cone', 1.3, { anim: 'spin', reach: 2.4, arc: 180, tell: 1, cd: 7 })), atk('stomp', 'nova', 0.8, { anim: 'summon', radius: 2.2, status: { id: 'stagger', dur: 0.5 }, cd: 9 })],
    elem: { storm: 1.7, fire: 0.8, poison: 0.5 }, traits: ['heavy'], xp: 65, gold: [6, 16], loot: 'ch2_elite', ch: 2,
  }),
];
