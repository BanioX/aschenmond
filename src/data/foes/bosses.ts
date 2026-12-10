/**
 * Häscher (Zwischenbosse), Mondverderber (Kapitel-Bosse) und Morvath (Endboss).
 * Phasen: phases[i].below = ab diesem Lebensanteil; attacks = erlaubte Angriffe; summon = drei Helfer beim
 * Wechsel; line = Schlüssel in BOSS_LINES (Satz beim Wechsel). `${id}_intro` = Satz zu Kampfbeginn.
 * Muster: jeder schwere Angriff hat eine lange Erholung (rec) als Fenster zum Zurückschlagen.
 */
import type { Txt } from '../../i18n';
import { atk, def, red, P, UNDEAD, type Def } from './kit';

export const BOSSES: Def[] = [
  // ------------------------------------------------------------------ Kapitel 1
  def({
    id: 'ferryman', name: ['Der Fährmann ohne Gesicht', 'The Faceless Ferryman'],
    desc: ['Er setzt die Toten über das Weidenmoor – nur ans falsche Ufer. Seine Laterne zieht Seelen an wie Motten.', 'He ferries the dead across the willow moor – only to the wrong shore. His lantern draws souls like moths.'],
    look: { t: 'human', h: 2.45, skin: '#6a7a7a', torso: '#1c1e22', legs: '#16181c', boots: '#121316', robe: '#1c1e22', robeLen: 1.05, head: 'mask', headC: '#d8d4c8', cape: '#121316', eyes: '#0a0a0a', weaponR: { kind: 'spear', len: 1.8, c: '#6a7a7a', c2: '#4a3a2a' }, weaponL: { kind: 'lantern', glow: '#9fe8ff' } },
    hp: 4200, dmg: 14, armor: 8, speed: 2.2, r: 0.7, rank: 'mini', ai: 'boss',
    attacks: [
      atk('pole', 'melee', 1.1, { anim: 'thrust', reach: 3, arc: 40, tell: 0.6, rec: 0.7, cd: 2 }),
      red(atk('sweep', 'cone', 1.3, { anim: 'spin', reach: 3, arc: 220, tell: 0.95, rec: 1, cd: 6 })),
      atk('lantern', 'cast', 0.9, { anim: 'cast', proj: P.orb({ color: '#9fe8ff', elem: 'shadow', homing: 1.6, count: 3, spread: 60 }), cd: 5 }),
      atk('fogstep', 'leap', 1, { anim: 'roll', radius: 1.6, tell: 0.6, cd: 7 }),
      red(atk('tide', 'nova', 1.4, { anim: 'summon', radius: 3.6, elem: 'ice', status: { id: 'slow', dur: 2.5, pow: 0.5 }, tell: 1.2, rec: 1.2, cd: 9 })),
      atk('call', 'summon', 0, { anim: 'summon', summon: 'drowned', count: 2, cd: 16 }),
    ],
    phases: [
      { below: 1, attacks: ['pole', 'sweep', 'lantern', 'fogstep'] },
      { below: 0.5, attacks: ['pole', 'sweep', 'lantern', 'fogstep', 'tide', 'call'], summon: 'drowned', line: 'ferryman_2' },
    ],
    elem: { ...UNDEAD, light: 1.4, ice: 0.6 }, traits: ['undead'], xp: 320, gold: [60, 90], loot: 'ch1_mini', ch: 1, color: '#9fe8ff',
  }),
  def({
    id: 'sister_lime', name: ['Schwester Kalk', 'Sister Lime'],
    desc: ['Einst Heilerin, jetzt kalkweiß und vielarmig. Ihr Nebel brennt in der Lunge, ihre Jünger schirmen sie ab.', 'Once a healer, now lime-white and many-armed. Her mist burns in the lungs; her disciples shield her.'],
    look: { t: 'human', h: 2.15, skin: '#e8e4d8', torso: '#cfc8b4', legs: '#b8b0a0', boots: '#8a8270', robe: '#d8d2c0', robeLen: 1, head: 'cowl', headC: '#c8c0a8', extraArms: '#e0dccb', eyes: '#a8ff8a', eyeGlow: true, weaponR: { kind: 'wand', glow: '#c8ff9a' }, weaponL: { kind: 'claw', c: '#e8e4d8' } },
    hp: 4000, dmg: 13, armor: 6, speed: 2.4, r: 0.6, rank: 'mini', ai: 'boss',
    attacks: [
      atk('lash', 'melee', 1, { anim: 'side_l', reach: 2.2, arc: 140, tell: 0.5, cd: 2 }),
      atk('mist', 'rain', 0.8, { anim: 'cast', proj: P.spit({ color: '#c8ff9a', elem: 'poison', blast: 1.8, count: 4 }), status: { id: 'poison', dur: 4, pow: 0.35 }, cd: 6 }),
      red(atk('breath', 'cone', 1.2, { anim: 'cast', reach: 4, arc: 60, elem: 'poison', status: { id: 'poison', dur: 5, pow: 0.4 }, tell: 1, rec: 1.1, cd: 7 })),
      atk('disciples', 'summon', 0, { anim: 'summon', summon: 'thorn_cultist', count: 1, cd: 18 }),
      atk('mend', 'heal', 0.08, { anim: 'selfcast', radius: 4, cd: 14 }),
      atk('lime', 'nova', 1, { anim: 'summon', radius: 2.6, elem: 'poison', status: { id: 'blind', dur: 2 }, cd: 9 }),
    ],
    phases: [
      { below: 1, attacks: ['lash', 'mist', 'breath', 'disciples'] },
      { below: 0.5, attacks: ['lash', 'mist', 'breath', 'mend', 'lime', 'disciples'], summon: 'ash_ghoul', line: 'sister_lime_2' },
    ],
    elem: { fire: 1.5, poison: 0.1, wind: 1.3 }, xp: 300, gold: [50, 80], loot: 'ch1_mini', ch: 1, color: '#c8ff9a',
  }),
  def({
    id: 'bell_mother', name: ['Die Glockenmutter', 'The Bell Mother'],
    desc: ['Die letzte Äbtissin der Versunkenen Abtei. Sie wurde eins mit ihrer Glocke, und jeder Schlag ruft die Ertrunkenen. Schall bricht Schilde.', 'The last abbess of the Sunken Abbey. She became one with her bell, and every toll calls the drowned. Sound breaks shields.'],
    look: { t: 'human', h: 3.4, bulk: 1.4, skin: '#b8b0a8', torso: '#3a3438', legs: '#2c2a30', boots: '#221f24', robe: '#6a5430', robeLen: 1.15, head: 'crown', headC: '#8a7040', trim: '#c0a060', pauldrons: '#8a6a3a', spikes: '#6a5a3a', cape: '#2c2a30', eyes: '#d8f0ff', eyeGlow: true, weaponR: { kind: 'mace', len: 1.6, c: '#9a7a3a', c2: '#3a2a1a' }, weaponL: { kind: 'lantern', glow: '#c8e8ff' } },
    hp: 7600, dmg: 17, armor: 15, speed: 1.7, r: 1.1, rank: 'boss', ai: 'boss',
    attacks: [
      atk('toll', 'melee', 1.2, { anim: 'heavy', reach: 3, arc: 120, tell: 0.85, rec: 0.9, cd: 2.2 }),
      atk('chime', 'shot', 1, { anim: 'cast', proj: P.wave({ color: '#c8e8ff', elem: 'shadow', count: 3, spread: 50 }), tell: 0.8, cd: 5, min: 0 }),
      red(atk('knell', 'nova', 1.3, { anim: 'summon', radius: 3.6, elem: 'shadow', status: { id: 'stagger', dur: 0.7 }, tell: 1.15, rec: 1.3, cd: 8 })),
      atk('drowned', 'summon', 0, { anim: 'summon', summon: 'drowned', count: 2, cd: 18 }),
      atk('lunge', 'leap', 1.4, { anim: 'heavy', radius: 2.6, tell: 0.95, rec: 1.2, cd: 8 }),
      red(atk('peal', 'beam', 1.1, { anim: 'cast', reach: 11, elem: 'shadow', tell: 1.3, act: 1.6, rec: 1.4, cd: 12 })),
      atk('bellrain', 'rain', 1, { anim: 'summon', proj: P.orb({ color: '#a08a4a', count: 6, blast: 1.6, speed: 8 }), tell: 1, cd: 10 }),
    ],
    phases: [
      { below: 1, attacks: ['toll', 'chime', 'knell'] },
      { below: 0.65, attacks: ['toll', 'chime', 'knell', 'lunge', 'drowned'], summon: 'drowned', line: 'bell_mother_2' },
      { below: 0.3, attacks: ['toll', 'knell', 'lunge', 'peal', 'bellrain', 'drowned'], summon: 'bell_wraith', line: 'bell_mother_3', speed: 1.2 },
    ],
    elem: { ...UNDEAD, light: 1.3, storm: 1.2 }, traits: ['undead', 'heavy'], xp: 650, gold: [120, 180], loot: 'ch1_boss', ch: 1, scale: 1, color: '#c8e8ff',
  }),

  // ------------------------------------------------------------------ Kapitel 2
  def({
    id: 'raven_lord', name: ['Rabenfürst Vael', 'Raven Lord Vael'],
    desc: ['Herr der Rabenhöhen, mehr Vogel als Mensch. Wird er bedrängt, zerfällt er in einen Krähenschwarm und setzt sich neu zusammen.', 'Lord of the Raven Heights, more bird than man. Pressed hard, he bursts into a flock of crows and gathers himself anew.'],
    look: { t: 'human', h: 2.3, skin: '#a89890', torso: '#1e1e24', legs: '#18181e', boots: '#121216', pauldrons: '#2a2a34', head: 'crown', headC: '#2a2a30', cape: '#0e0e12', wings: '#16161c', eyes: '#ff4a3a', eyeGlow: true, weaponR: { kind: 'runeblade', c: '#3a3a44', glow: '#ff4a3a' } },
    hp: 12000, dmg: 22, armor: 18, speed: 3.2, r: 0.7, rank: 'mini', ai: 'boss',
    attacks: [
      atk('slash', 'melee', 1.1, { anim: 'side_r', reach: 2.2, tell: 0.5, cd: 1.8 }),
      atk('slash2', 'melee', 1.1, { anim: 'side_l', reach: 2.2, tell: 0.45, cd: 2.4 }),
      atk('feathers', 'shot', 0.7, { anim: 'cast', proj: P.feather({ count: 5, spread: 50, color: '#1a1a22' }), cd: 4 }),
      red(atk('dive', 'charge', 1.5, { anim: 'thrust', tell: 0.8, act: 0.5, max: 9, rec: 1.1, cd: 6 })),
      atk('flock', 'summon', 0, { anim: 'summon', summon: 'carrion_crow', count: 3, cd: 14 }),
      red(atk('storm', 'rain', 1.1, { anim: 'summon', proj: P.feather({ count: 8, blast: 1.2, color: '#ff4a3a' }), tell: 1.1, rec: 1.2, cd: 9 })),
    ],
    phases: [
      { below: 1, attacks: ['slash', 'slash2', 'feathers', 'dive'] },
      { below: 0.55, attacks: ['slash', 'feathers', 'dive', 'flock'], summon: 'carrion_crow', line: 'raven_lord_2', speed: 1.2 },
      { below: 0.25, attacks: ['slash', 'slash2', 'dive', 'storm', 'flock'], line: 'raven_lord_3' },
    ],
    elem: { storm: 1.5, fire: 1.2, wind: 0.5 }, traits: ['flying', 'beast'], xp: 800, gold: [120, 200], loot: 'ch2_mini', ch: 2, color: '#ff4a3a',
  }),
  def({
    id: 'salt_widow', name: ['Die Salzwitwe', 'The Salt Widow'],
    desc: ['Sie weinte, bis aus ihren Tränen Salz wurde, und aus dem Salz Diener. In den Minen gräbt sie nach etwas, das der Zirkel vergrub.', 'She wept until her tears became salt, and the salt became servants. In the mines she digs for something the Circle buried.'],
    look: { t: 'human', h: 2.4, skin: '#d0c8bc', torso: '#e0dacb', legs: '#c8c0b0', boots: '#8a8270', robe: '#e0dacb', robeLen: 1.1, head: 'cowl', headC: '#c8c0b0', spikes: '#f0e8d8', eyes: '#fff2c8', eyeGlow: true, weaponR: { kind: 'staff', glow: '#fff2c8', c2: '#6a5a4a' } },
    hp: 11000, dmg: 21, armor: 20, speed: 2, r: 0.65, rank: 'mini', ai: 'boss',
    attacks: [
      atk('shards', 'cast', 1, { anim: 'cast', proj: P.shard({ color: '#f0ebe0', count: 3, spread: 30 }), cd: 3 }),
      atk('staff', 'melee', 1, { anim: 'heavy', reach: 2.2, tell: 0.6, cd: 2.5 }),
      red(atk('saltfall', 'rain', 1.2, { anim: 'summon', proj: P.shard({ color: '#fff8e8', count: 6, blast: 1.5, lob: true }), tell: 1, cd: 8 })),
      red(atk('crystal', 'nova', 1.3, { anim: 'summon', radius: 3.2, elem: 'earth', status: { id: 'root', dur: 1.2 }, tell: 1.1, rec: 1.2, cd: 9 })),
      atk('golem', 'summon', 0, { anim: 'summon', summon: 'salt_golem', count: 1, cd: 22 }),
      atk('tears', 'heal', 0.06, { anim: 'selfcast', radius: 5, cd: 15 }),
    ],
    phases: [
      { below: 1, attacks: ['shards', 'staff', 'saltfall'] },
      { below: 0.5, attacks: ['shards', 'staff', 'saltfall', 'crystal', 'golem', 'tears'], summon: 'mine_crawler', line: 'salt_widow_2' },
    ],
    elem: { storm: 1.4, ice: 1.2, earth: 0.4, poison: 0.5 }, xp: 820, gold: [130, 210], loot: 'ch2_mini', ch: 2, color: '#fff2c8',
  }),
  def({
    id: 'iron_shepherd', name: ['Der Eisenhirte', 'The Iron Shepherd'],
    desc: ['Einst Hauptmann der Silbernen Wacht und Brannocs Freund. Jetzt treibt er die Eisenknechte wie eine Herde, mit Kette und Hirtenhaken.', 'Once a captain of the Silver Watch and Brannoc’s friend. Now he drives the iron thralls like a flock, with chain and crook.'],
    look: { t: 'human', h: 3.5, bulk: 1.8, skin: '#8a7a6a', torso: '#5a5a62', legs: '#44444c', boots: '#2a2a30', arms: '#5a5a62', gloves: '#3a3a40', pauldrons: '#7a7a84', head: 'horned', headC: '#3a3a40', horns: '#5a5a60', cape: '#3a2a22', trim: '#8a6a3a', spikes: '#2e2e34', eyes: '#ffa040', eyeGlow: true, weaponR: { kind: 'scythe', len: 1.5, c: '#a8a8b4', c2: '#3a2a1e' } },
    hp: 34000, dmg: 28, armor: 42, speed: 1.9, r: 1.15, rank: 'boss', ai: 'boss',
    attacks: [
      atk('crook', 'melee', 1.2, { anim: 'side_r', reach: 3.2, arc: 130, tell: 0.75, rec: 0.8, cd: 2.2 }),
      red(atk('reap', 'cone', 1.5, { anim: 'spin', reach: 3.4, arc: 240, tell: 1.05, rec: 1.3, cd: 7 })),
      atk('chain', 'shot', 0.8, { anim: 'shoot', proj: P.bolt({ color: '#7a7a82', net: true, speed: 14, r: 0.25 }), status: { id: 'root', dur: 1.5 }, tell: 0.7, cd: 7, min: 3 }),
      red(atk('stampede', 'charge', 1.6, { anim: 'thrust', tell: 0.9, act: 0.7, max: 10, rec: 1.4, cd: 9 })),
      atk('slam', 'nova', 1.3, { anim: 'heavy', radius: 3, status: { id: 'stagger', dur: 0.6 }, tell: 1, rec: 1.2, cd: 8 }),
      atk('herd', 'summon', 0, { anim: 'summon', summon: 'iron_thrall', count: 1, cd: 22 }),
      red(atk('bellow', 'nova', 1.6, { anim: 'summon', radius: 5, status: { id: 'weaken', dur: 5, pow: 0.3 }, tell: 1.4, rec: 1.6, cd: 14 })),
    ],
    phases: [
      { below: 1, attacks: ['crook', 'reap', 'chain', 'slam'] },
      { below: 0.6, attacks: ['crook', 'reap', 'chain', 'stampede', 'slam', 'herd'], summon: 'iron_thrall', line: 'iron_shepherd_2' },
      { below: 0.25, attacks: ['crook', 'reap', 'stampede', 'bellow', 'herd'], line: 'iron_shepherd_3', speed: 1.25 },
    ],
    elem: { storm: 1.5, fire: 0.8, poison: 0.4 }, traits: ['heavy'], xp: 1600, gold: [250, 380], loot: 'ch2_boss', ch: 2, color: '#ffa040',
  }),

  // ------------------------------------------------------------------ Kapitel 3
  def({
    id: 'star_smith', name: ['Der Sternenschmied', 'The Star Smith'],
    desc: ['Er schmiedet in den Ruinen des Zirkels Waffen aus gefallenem Sternenstaub. Jeder Hammerschlag lässt Funken regnen.', 'In the ruins of the Circle he forges weapons from fallen stardust. Every hammer blow rains sparks.'],
    look: { t: 'human', h: 2.6, bulk: 1.5, skin: '#9a8a80', torso: '#2a2a3a', legs: '#22222e', boots: '#1a1a24', gloves: '#4a4a5a', belt: '#5a4a3a', head: 'mask', headC: '#3a3a4a', spikes: '#8aa0ff', eyes: '#c8d8ff', eyeGlow: true, weaponR: { kind: 'hammer', len: 1.4, c: '#4a4a5a', glow: '#c8d8ff' } },
    hp: 15000, dmg: 34, armor: 38, speed: 2, r: 0.85, rank: 'mini', ai: 'boss',
    attacks: [
      atk('hammer', 'melee', 1.2, { anim: 'heavy', reach: 2.6, tell: 0.8, rec: 0.9, cd: 2 }),
      atk('sparks', 'shot', 0.6, { anim: 'side_r', proj: P.shard({ color: '#c8d8ff', elem: 'storm', count: 5, spread: 70 }), cd: 4 }),
      red(atk('anvil', 'nova', 1.4, { anim: 'summon', radius: 3.4, elem: 'storm', status: { id: 'shock', dur: 2, pow: 0.4 }, tell: 1.1, rec: 1.2, cd: 8 })),
      red(atk('starfall', 'rain', 1.2, { anim: 'summon', proj: P.orb({ color: '#d8e4ff', elem: 'storm', count: 7, blast: 1.6 }), tell: 1.1, cd: 10 })),
      atk('forge', 'summon', 0, { anim: 'summon', summon: 'mirror_knight', count: 1, cd: 24 }),
    ],
    phases: [
      { below: 1, attacks: ['hammer', 'sparks', 'anvil'] },
      { below: 0.5, attacks: ['hammer', 'sparks', 'anvil', 'starfall', 'forge'], line: 'star_smith_2' },
    ],
    elem: { ice: 1.4, poison: 1.2, storm: 0.3, fire: 0.6 }, traits: ['heavy'], xp: 1700, gold: [250, 400], loot: 'ch3_mini', ch: 3, color: '#c8d8ff',
  }),
  def({
    id: 'ash_rider', name: ['Der Aschenreiter', 'The Ash Rider'],
    desc: ['Er reitet auf einer Wolke aus Glut über die Wüste und zieht eine Feuerspur hinter sich her. Wer ihm im Weg steht, verbrennt.', 'He rides a cloud of embers across the desert, dragging a trail of fire behind him. Whoever stands in his way burns.'],
    look: { t: 'human', h: 2.6, bulk: 1.2, skin: '#7a5a4a', torso: '#3a2418', legs: '#3a2418', boots: '#3a2418', floating: '#a8441a', pauldrons: '#5a3a26', cape: '#5a1a10', trim: '#ff7a2a', head: 'horned', headC: '#2a2220', horns: '#d8c8a8', spikes: '#ff9a4a', eyes: '#ff8a3a', eyeGlow: true, weaponR: { kind: 'spear', len: 1.7, c: '#ffb060', c2: '#2a1a12', glow: '#ffb060' } },
    hp: 19000, dmg: 36, armor: 26, speed: 3.6, r: 0.8, rank: 'mini', ai: 'boss',
    attacks: [
      atk('lance', 'melee', 1.2, { anim: 'thrust', reach: 3, arc: 40, tell: 0.6, cd: 2 }),
      red(atk('ride', 'charge', 1.5, { anim: 'thrust', tell: 0.85, act: 0.7, max: 12, rec: 1.2, elem: 'fire', status: { id: 'burn', dur: 3, pow: 0.4 }, cd: 6 })),
      atk('embers', 'rain', 1, { anim: 'cast', proj: P.orb({ color: '#ff7a2a', elem: 'fire', count: 6, blast: 1.5 }), status: { id: 'burn', dur: 3, pow: 0.3 }, cd: 7 }),
      atk('wheel', 'cone', 1.2, { anim: 'spin', reach: 3, arc: 300, tell: 0.8, cd: 6 }),
      atk('pack', 'summon', 0, { anim: 'summon', summon: 'dune_stalker', count: 1, cd: 22 }),
    ],
    phases: [
      { below: 1, attacks: ['lance', 'ride', 'wheel'] },
      { below: 0.5, attacks: ['lance', 'ride', 'embers', 'wheel', 'pack'], summon: 'dune_stalker', line: 'ash_rider_2', speed: 1.2 },
    ],
    elem: { ice: 1.6, fire: 0.1, wind: 1.2 }, traits: ['flying'], xp: 1700, gold: [250, 400], loot: 'ch3_mini', ch: 3, color: '#ff7a2a',
  }),
  def({
    id: 'moon_bride', name: ['Die Mondbraut', 'The Moon Bride'],
    desc: ['Ilyra, Morvaths Schwester, mit dem Mond vermählt, um das Tor im Turm offen zu halten. Licht und Schatten wechseln in ihr wie Ebbe und Flut. Sie kämpft, aber sie hasst nicht.', 'Ilyra, Morvath’s sister, wed to the moon to hold the gate in the tower open. Light and shadow ebb and flow in her. She fights, but she does not hate.'],
    look: { t: 'human', h: 3.2, skin: '#e8e4f0', hair: '#f0f0ff', hairStyle: 'long', torso: '#e8eaf2', legs: '#c8cce0', boots: '#8a8ab0', robe: '#e8eaf2', robeLen: 1.15, head: 'crown', headC: '#c8d0e8', trim: '#8a8ab0', cape: '#2a2840', wings: '#c8d0f0', eyes: '#c8e0ff', eyeGlow: true, weaponR: { kind: 'staff', glow: '#e8f0ff', c2: '#8a8ab0' } },
    hp: 30000, dmg: 38, armor: 25, speed: 2.4, r: 1, rank: 'boss', ai: 'boss',
    attacks: [
      atk('veil', 'melee', 1.1, { anim: 'side_r', reach: 2.8, arc: 140, tell: 0.6, cd: 2 }),
      atk('moonlight', 'cast', 1, { anim: 'cast', proj: P.orb({ color: '#e8f0ff', elem: 'light', count: 3, spread: 40, homing: 0.8 }), cd: 4 }),
      red(atk('lightbeam', 'beam', 1.2, { anim: 'cast', reach: 12, elem: 'light', tell: 1.2, act: 1.6, rec: 1.3, cd: 10 })),
      atk('shadoworbs', 'cast', 1.1, { anim: 'cast', proj: P.orb({ color: '#5a3a8a', elem: 'shadow', count: 5, spread: 90 }), cd: 5 }),
      red(atk('eclipse', 'nova', 1.5, { anim: 'summon', radius: 4.2, elem: 'shadow', status: { id: 'blind', dur: 2.5 }, tell: 1.3, rec: 1.4, cd: 10 })),
      atk('moths', 'summon', 0, { anim: 'summon', summon: 'moon_moth', count: 2, cd: 20 }),
      atk('vow', 'heal', 0.05, { anim: 'selfcast', radius: 3, cd: 20 }),
    ],
    phases: [
      { below: 1, attacks: ['veil', 'moonlight', 'lightbeam'] },
      { below: 0.65, attacks: ['veil', 'shadoworbs', 'eclipse', 'moths'], summon: 'shade', line: 'moon_bride_2' },
      { below: 0.3, attacks: ['veil', 'moonlight', 'lightbeam', 'shadoworbs', 'eclipse', 'vow'], summon: 'moon_moth', line: 'moon_bride_3', speed: 1.15 },
    ],
    elem: { poison: 1.3, earth: 1.2, light: 0.4, shadow: 0.4 }, traits: ['flying'], xp: 3200, gold: [400, 600], loot: 'ch3_boss', ch: 3, color: '#e8f0ff',
  }),

  // ------------------------------------------------------------------ Finale
  def({
    id: 'morvath', name: ['Morvath, der Mondfresser', 'Morvath, the Moon-Eater'],
    desc: ['Letzter Erbe des Silbernen Zirkels. Er will den Dämon im Mond verschlingen und selbst zum Mond werden. Ruhig, höflich, überzeugt – und bereit, Velgrund dafür in Asche zu legen.', 'Last heir of the Silver Circle. He would devour the demon in the moon and become the moon himself. Calm, courteous, certain – and ready to lay Velgrund in ash for it.'],
    look: { t: 'human', h: 3.2, bulk: 0.85, skin: '#9a9490', torso: '#2a2628', legs: '#1a1618', boots: '#141012', arms: '#3a3436', robe: '#5a5458', robeLen: 1.15, cape: '#221e20', pauldrons: '#6a6468', head: 'mask', headC: '#c8d8f0', horns: '#c8d8f0', trim: '#c8d8f0', spikes: '#a8b8d0', extraArms: '#3a3436', eyes: '#e0f0ff', eyeGlow: true, weaponR: { kind: 'staff', glow: '#e0ecff', c2: '#2a2628', len: 1.25 } },
    hp: 52000, dmg: 42, armor: 30, speed: 2.6, r: 0.9, rank: 'final', ai: 'boss',
    attacks: [
      // Gelehrter
      atk('starbolt', 'cast', 1, { anim: 'cast', proj: P.rune({ color: '#c8d8ff', elem: 'storm', count: 3, spread: 30, speed: 12 }), cd: 3 }),
      atk('rebuke', 'counter', 0, { anim: 'block', cd: 5 }),
      atk('staff', 'melee', 1.1, { anim: 'thrust', reach: 2.6, arc: 50, tell: 0.55, cd: 2.2 }),
      red(atk('sigil', 'nova', 1.4, { anim: 'summon', radius: 3.4, elem: 'light', status: { id: 'silence', dur: 3 }, tell: 1.1, rec: 1.2, cd: 9 })),
      // Fresser
      red(atk('moonbeam', 'beam', 1.3, { anim: 'cast', reach: 13, elem: 'light', tell: 1.2, act: 1.8, rec: 1.3, cd: 9 })),
      atk('claw', 'cone', 1.3, { anim: 'side_l', reach: 3, arc: 160, tell: 0.7, cd: 3 }),
      atk('moonfall', 'rain', 1.2, { anim: 'summon', proj: P.orb({ color: '#e0ecff', elem: 'light', count: 8, blast: 1.7 }), tell: 1, cd: 8 }),
      atk('shades', 'summon', 0, { anim: 'summon', summon: 'shade', count: 2, cd: 20 }),
      // Neumond
      red(atk('void', 'nova', 1.8, { anim: 'summon', radius: 5.2, elem: 'shadow', status: { id: 'curse', dur: 6, pow: 0.3 }, tell: 1.5, rec: 1.6, cd: 12 })),
      red(atk('eclipse', 'beam', 1.2, { anim: 'cast', reach: 13, elem: 'shadow', status: { id: 'drain', dur: 0.5, pow: 0.4 }, tell: 1.2, act: 2, rec: 1.3, cd: 10 })),
      atk('devour', 'charge', 1.6, { anim: 'thrust', tell: 0.8, act: 0.6, max: 10, rec: 1.2, elem: 'shadow', cd: 7 }),
      atk('voidlings', 'summon', 0, { anim: 'summon', summon: 'voidling', count: 3, cd: 18 }),
    ],
    phases: [
      { below: 1, attacks: ['starbolt', 'rebuke', 'staff', 'sigil'] },
      { below: 0.66, attacks: ['moonbeam', 'claw', 'moonfall', 'shades', 'staff'], summon: 'shade', line: 'morvath_2', speed: 1.1 },
      { below: 0.33, attacks: ['void', 'eclipse', 'devour', 'claw', 'voidlings'], summon: 'voidling', line: 'morvath_3', speed: 1.25 },
    ],
    elem: { light: 1.2, shadow: 0.6, poison: 0.7 }, traits: ['counterspell'], xp: 6000, gold: [800, 1200], loot: 'final', ch: 4, color: '#c8d8ff',
  }),
];

/** Sätze der Bosse: zu Beginn (`_intro`) und beim Phasenwechsel (phases[].line) */
export const BOSS_LINES: Record<string, Txt> = {
  ferryman_intro: ['Ein Platz ist noch frei in meinem Boot.', 'There is one seat left in my boat.'],
  ferryman_2: ['Das Wasser kennt deinen Namen schon.', 'The water already knows your name.'],
  sister_lime_intro: ['Halt still. Es tut nur einmal weh.', 'Hold still. It only hurts once.'],
  sister_lime_2: ['Kinder! Mutter braucht euch!', 'Children! Mother needs you!'],
  bell_mother_intro: ['Hörst du sie? Alle meine Ertrunkenen. Sie singen für dich.', 'Do you hear them? All my drowned. They sing for you.'],
  bell_mother_2: ['Läutet! Läutet, meine Kinder!', 'Toll! Toll, my children!'],
  bell_mother_3: ['Wenn ich verstumme, verstummt das Meer mit mir!', 'When I fall silent, the sea falls silent with me!'],
  raven_lord_intro: ['Ein Wurm auf meinem Berg. Wie kühn.', 'A worm upon my mountain. How bold.'],
  raven_lord_2: ['Zerreißt ihn!', 'Tear him apart!'],
  raven_lord_3: ['Ich bin tausend Flügel – du nur einer!', 'I am a thousand wings – you are only one!'],
  salt_widow_intro: ['Jede Träne ein Diener. Ich habe viel geweint.', 'Every tear a servant. I have wept a great deal.'],
  salt_widow_2: ['Grabt! Grabt, bis es offen ist!', 'Dig! Dig until it is open!'],
  iron_shepherd_intro: ['Noch ein verlorenes Schaf. Komm zur Herde.', 'Another lost sheep. Come to the flock.'],
  iron_shepherd_2: ['Herde! Zu mir!', 'Flock! To me!'],
  iron_shepherd_3: ['Brannoc … bist du das? Sag ihm … sag ihm, ich habe es versucht.', 'Brannoc … is that you? Tell him … tell him I tried.'],
  star_smith_intro: ['Ein feines Stück Stahl. Ich schmelze es ein.', 'A fine piece of steel. I shall melt it down.'],
  star_smith_2: ['Erhebt euch, meine Werke!', 'Rise, my works!'],
  ash_rider_intro: ['Die Wüste war einmal ein Meer. Ich habe es verbrannt.', 'The desert was a sea once. I burned it.'],
  ash_rider_2: ['Jagt ihn, meine Hunde!', 'Run him down, my hounds!'],
  moon_bride_intro: ['Geh zurück, Junge. Ich will dir nicht wehtun.', 'Go back, boy. I do not want to hurt you.'],
  moon_bride_2: ['Er hört mich nicht mehr. Der Mond hört nur noch ihn.', 'He no longer hears me. The moon hears only him.'],
  moon_bride_3: ['Dann zeig mir, dass es einen anderen Weg gibt!', 'Then show me there is another way!'],
  morvath_intro: ['Du bist weit gekommen, Taren. Setz dich. Lass mich dir erklären, warum du verlieren musst.', 'You have come far, Taren. Sit. Let me explain why you must lose.'],
  morvath_2: ['Sieh hin! So sieht Rettung aus!', 'Look! This is what salvation looks like!'],
  morvath_3: ['Wenn das Licht nicht reicht, dann eben die Dunkelheit.', 'If light is not enough, then darkness will do.'],
};
