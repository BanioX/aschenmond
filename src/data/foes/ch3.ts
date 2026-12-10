/**
 * Kapitel 3 „Das Licht, das frisst“: Narbe, Sternenruinen, Aschenwüste, Mondturm.
 * Etwa viermal so zäh wie Kapitel 1, Schaden 28–45. Elite deutlich zäher.
 */
import { atk, def, red, P, BEAST, type Def } from './kit';

export const CH3: Def[] = [
  def({
    id: 'voidling', name: ['Leerling', 'Voidling'],
    desc: ['Klumpen aus dem Nichts hinter dem Mond, die aus der Narbe quellen. Bei Neumond teilen sie sich schneller, als man sie zertritt.', 'Clots of the nothing behind the moon, welling out of the Scar. At new moon they divide faster than you can crush them.'],
    look: { t: 'beast', rig: 'blob', size: 1.0, c: '#1a1426', c3: '#2a1f3c', glow: '#8a5aff', eyes: '#d0b0ff', eyeGlow: true },
    hp: 70, dmg: 22, armor: 0, speed: 3.2, r: 0.38, rank: 'minion', ai: 'swarm',
    attacks: [atk('engulf', 'melee', 1, { anim: 'atk', reach: 1.3, tell: 0.4, elem: 'shadow' }), red(atk('burst', 'nova', 1.4, { anim: 'special', radius: 1.8, elem: 'shadow', tell: 0.9, cd: 10 }))],
    elem: { light: 1.8, shadow: 0.2, fire: 1.2 }, traits: ['swarm'], xp: 40, gold: [1, 5], loot: 'ch3_minion', ch: 3, moon: 'new',
  }),
  def({
    id: 'ash_titan', name: ['Aschentitan', 'Ash Titan'],
    desc: ['Ein Riese aus verbackener Asche und Glut. Er reißt Brocken aus dem Boden und wirft sie. Eis lässt seine Kruste springen.', 'A giant of baked ash and embers. It tears chunks from the ground and hurls them. Ice cracks its crust.'],
    look: { t: 'beast', rig: 'golem', size: 1.65, c: '#3a3430', c2: '#26221f', c3: '#5a504a', glow: '#ff6a2a', spikes: '#1e1a18', horns: '#4a403a', eyes: '#ff8a3a', eyeGlow: true },
    hp: 560, dmg: 40, armor: 45, speed: 1.4, r: 0.85, rank: 'elite', ai: 'brute',
    attacks: [atk('crush', 'melee', 1.1, { anim: 'atk', reach: 2.3, tell: 0.9, rec: 1 }), atk('boulder', 'shot', 1, { anim: 'cast', proj: P.shard({ color: '#5a504a', r: 0.5, speed: 9, blast: 2, lob: true }), tell: 1, cd: 6, min: 4, max: 11 }), red(atk('eruption', 'nova', 1.5, { anim: 'special', radius: 3.4, elem: 'fire', status: { id: 'burn', dur: 3, pow: 0.4 }, tell: 1.2, cd: 10 }))],
    elem: { ice: 1.7, fire: 0.1, earth: 0.5, storm: 1.2 }, traits: ['heavy'], xp: 220, gold: [15, 35], loot: 'ch3_elite', ch: 3,
  }),
  def({
    id: 'moon_moth', name: ['Mondmotte', 'Moon Moth'],
    desc: ['Riesige bleiche Falter, die vom Mondlicht trunken sind. Ihr Staub blendet. Bei Vollmond sind sie unruhig.', 'Huge pale moths drunk on moonlight. Their dust blinds. At full moon they grow restless.'],
    look: { t: 'beast', rig: 'bird', size: 1.15, c: '#c8d0e8', c2: '#9aa4c8', c3: '#f0f0ff', eyes: '#ffffff', eyeGlow: true },
    hp: 110, dmg: 24, armor: 0, speed: 3.8, r: 0.45, rank: 'minion', ai: 'flyer',
    attacks: [atk('flutter', 'melee', 1, { anim: 'atk', reach: 1.5, tell: 0.4 }), atk('dust', 'cone', 0.6, { anim: 'atk2', reach: 3, arc: 70, elem: 'light', status: { id: 'blind', dur: 3 }, tell: 0.7, cd: 7 }), atk('glare', 'cast', 0.9, { anim: 'cast', proj: P.orb({ color: '#e8ecff', elem: 'light' }), cd: 4 })],
    elem: { fire: 1.8, wind: 1.4, light: 0.3, shadow: 1.3 }, traits: ['flying', 'beast'], xp: 50, gold: [3, 9], loot: 'ch3_minion', ch: 3, moon: 'full',
  }),
  def({
    id: 'dune_stalker', name: ['Dünenschleicher', 'Dune Stalker'],
    desc: ['Langbeinige Jäger der Aschenwüste. Sie nehmen Anlauf aus großer Entfernung – weich zur Seite aus.', 'Long-legged hunters of the ash desert. They charge from far away – sidestep.'],
    look: { t: 'beast', rig: 'quad', size: 1.32, c: '#a8885a', c2: '#7a6040', c3: '#c8a878', spikes: '#5a4430', horns: '#e8dcc0', eyes: '#ffd040', eyeGlow: true },
    hp: 230, dmg: 30, armor: 14, speed: 4, r: 0.6, rank: 'minion', ai: 'skirmish',
    attacks: [atk('gore', 'melee', 1.1, { anim: 'atk', reach: 1.8, tell: 0.5 }), red(atk('rush', 'charge', 1.5, { anim: 'atk2', tell: 0.8, act: 0.6, max: 10, min: 4, cd: 6 })), atk('kick', 'melee', 0.9, { anim: 'atk2', reach: 1.6, arc: 120, status: { id: 'stagger', dur: 0.4 }, cd: 4 })],
    elem: { ...BEAST, ice: 1.4, earth: 0.7 }, traits: ['beast'], xp: 70, gold: [4, 12], loot: 'ch3_minion', ch: 3,
  }),
  def({
    id: 'star_seer', name: ['Sternenseher', 'Star Seer'],
    desc: ['Gelehrte des Aschenhofs, die in den Ruinen des Zirkels lesen. Sie lenken Blitze aus dem Himmel und löschen deine Zauber.', 'Scholars of the Ash Court reading in the ruins of the Circle. They draw lightning from the sky and snuff out your spells.'],
    look: { t: 'human', h: 1.82, skin: '#c8b8a8', torso: '#1a2040', legs: '#141a34', boots: '#10142a', robe: '#1a2040', robeLen: 1, head: 'hat', headC: '#141a34', trim: '#c8b060', eyes: '#e0e8ff', eyeGlow: true, weaponR: { kind: 'staff', glow: '#c8d8ff', c2: '#2a2440' } },
    hp: 200, dmg: 30, armor: 10, speed: 2.4, r: 0.42, rank: 'elite', ai: 'caster',
    attacks: [atk('spark', 'cast', 1, { anim: 'cast', proj: P.rune({ color: '#c8d8ff', elem: 'storm', speed: 12 }), status: { id: 'shock', dur: 2, pow: 0.3 } }), red(atk('starfall', 'rain', 1.2, { anim: 'summon', proj: P.orb({ color: '#d8e4ff', elem: 'storm', count: 5, blast: 1.4, speed: 9 }), tell: 1.1, cd: 9 })), atk('null', 'counter', 0, { anim: 'block', cd: 4 })],
    elem: { poison: 1.4, shadow: 1.3, storm: 0.3 }, traits: ['counterspell'], xp: 85, gold: [8, 20], loot: 'ch3_elite', ch: 3,
  }),
  def({
    id: 'mirror_knight', name: ['Spiegelritter', 'Mirror Knight'],
    desc: ['Rüstungen aus poliertem Mondglas, in denen niemand mehr steckt. Sie werfen jeden Hieb zurück – pariere, dann schlag zu.', 'Armour of polished moonglass with no one left inside. They turn every blow back – parry, then strike.'],
    look: { t: 'human', h: 1.98, skin: '#c8d0dc', torso: '#b8c0d0', legs: '#9aa4b4', boots: '#7a8494', arms: '#b8c0d0', gloves: '#d8e0ec', pauldrons: '#d8e0ec', head: 'helm', headC: '#c8d0dc', cape: '#5a6a8a', eyes: '#80c0ff', eyeGlow: true, weaponR: { kind: 'sword', c: '#e8f0ff', glow: '#bfe0ff' }, shield: { kind: 'ward', c: '#c8d4e8', glow: '#e8f4ff' } },
    hp: 320, dmg: 34, armor: 30, speed: 2.4, r: 0.48, rank: 'elite', ai: 'melee',
    attacks: [atk('cut', 'melee', 1, { anim: 'side_r', reach: 1.9, tell: 0.5 }), atk('thrust', 'melee', 1.3, { anim: 'thrust', reach: 2.3, arc: 40, tell: 0.6 }), atk('flash', 'nova', 0.6, { anim: 'block', radius: 2.4, elem: 'light', status: { id: 'blind', dur: 2 }, cd: 9 }), red(atk('reflect', 'beam', 1, { anim: 'cast', reach: 7, elem: 'light', tell: 1, act: 0.8, cd: 11 }))],
    elem: { earth: 1.4, storm: 1.3, light: 0.2 }, traits: ['parryOnly', 'heavy'], xp: 110, gold: [10, 24], loot: 'ch3_elite', ch: 3,
  }),
  def({
    id: 'eclipse_priest', name: ['Finsternispriester', 'Eclipse Priest'],
    desc: ['Priester Morvaths, die den Neumond anbeten. Sie rufen Schemen und Leerlinge – töte sie zuerst.', 'Priests of Morvath who worship the new moon. They call shades and voidlings – kill them first.'],
    look: { t: 'human', h: 1.84, skin: '#b0a098', torso: '#1a1218', legs: '#120c10', boots: '#0e0a0c', robe: '#1a1218', robeLen: 1, head: 'cowl', headC: '#120c10', trim: '#a83a4a', eyes: '#ff4a6a', eyeGlow: true, weaponR: { kind: 'staff', glow: '#ff4a6a', c2: '#2a1a1e' } },
    hp: 240, dmg: 28, armor: 8, speed: 2.2, r: 0.42, rank: 'elite', ai: 'summoner',
    attacks: [atk('call', 'summon', 0, { anim: 'summon', summon: 'voidling', count: 2, cd: 11 }), atk('drain', 'beam', 0.8, { anim: 'cast', reach: 7, elem: 'shadow', status: { id: 'drain', dur: 0.5, pow: 0.3 }, cd: 7 }), atk('mend', 'heal', 0.18, { anim: 'selfcast', radius: 6, cd: 9 }), atk('curse', 'cast', 0.7, { anim: 'cast', proj: P.rune({ color: '#ff4a6a', elem: 'shadow' }), status: { id: 'curse', dur: 5, pow: 0.25 } })],
    elem: { light: 1.6, shadow: 0.3 }, xp: 90, gold: [8, 22], loot: 'ch3_elite', ch: 3, moon: 'new',
  }),
  def({
    id: 'shade', name: ['Schemen', 'Shade'],
    desc: ['Schatten von Menschen, die die Asche ganz vergessen hat. Waffen fahren durch sie hindurch – nur Zauber und Licht treffen.', 'Shadows of people the ash has utterly forgotten. Weapons pass through them – only spells and light land.'],
    look: { t: 'human', h: 1.86, skin: '#2a2a3a', torso: '#22222e', legs: '#1a1a26', boots: '#1a1a26', floating: '#1a1a26', head: 'hood', headC: '#14141c', eyes: '#b080ff', eyeGlow: true, weaponR: { kind: 'claw', c: '#5a4a7a' }, weaponL: { kind: 'claw', c: '#5a4a7a' } },
    hp: 180, dmg: 28, armor: 0, speed: 3, r: 0.4, rank: 'minion', ai: 'melee',
    attacks: [atk('rend', 'melee', 1, { anim: 'side_l', reach: 1.6, elem: 'shadow', tell: 0.45 }), atk('grasp', 'charge', 1.1, { anim: 'thrust', tell: 0.6, act: 0.35, max: 6, elem: 'shadow', status: { id: 'slow', dur: 2, pow: 0.4 }, cd: 6 })],
    elem: { light: 2, shadow: 0.1 }, traits: ['ethereal', 'flying'], xp: 60, gold: [2, 8], loot: 'ch3_minion', ch: 3, moon: 'new',
  }),
  def({
    id: 'court_blade', name: ['Klinge des Hofes', 'Court Blade'],
    desc: ['Morvaths Fechtmeister mit Masken aus Mondglas. Schnell, gefährlich, sie täuschen und lesen deine Paraden.', 'Morvath’s swordmasters in moonglass masks. Fast, deadly, they feint and read your parries.'],
    look: { t: 'human', h: 1.9, skin: '#c8b0a0', torso: '#2a2228', legs: '#1e181c', boots: '#141014', pauldrons: '#3a3036', cape: '#4a1a22', head: 'mask', headC: '#c8c0b0', trim: '#a08a5a', eyes: '#d0e0ff', eyeGlow: true, weaponR: { kind: 'sword', c: '#c8d0e0' }, weaponL: { kind: 'dagger', c: '#c8d0e0' } },
    hp: 380, dmg: 36, armor: 18, speed: 3.4, r: 0.42, rank: 'elite', ai: 'skirmish',
    attacks: [atk('feint', 'melee', 0.8, { anim: 'tap', reach: 1.7, tell: 0.35, cd: 1.6 }), atk('cut', 'melee', 1.2, { anim: 'side_r', reach: 1.9, tell: 0.55 }), atk('dash', 'charge', 1.3, { anim: 'thrust', tell: 0.5, act: 0.3, max: 6, cd: 4 }), atk('knives', 'shot', 0.7, { anim: 'tap', proj: P.knife({ count: 3, spread: 24 }), cd: 6, max: 9 }), red(atk('execute', 'melee', 2, { anim: 'heavy', reach: 2, tell: 0.9, cd: 10 }))],
    elem: { storm: 1.2, poison: 1.3 }, xp: 140, gold: [12, 30], loot: 'ch3_elite', ch: 3,
  }),
  def({
    id: 'scar_serpent', name: ['Narbenschlange', 'Scar Serpent'],
    desc: ['Sie wühlt sich durch den Kraterboden und bricht unter den Füßen hervor. Ihr Leib ist aus Stein und Glut.', 'It burrows through the crater floor and bursts up underfoot. Its body is stone and ember.'],
    look: { t: 'beast', rig: 'serpent', size: 1.65, c: '#5a4a3a', c2: '#3a2e24', eyes: '#ffb040', eyeGlow: true },
    hp: 300, dmg: 32, armor: 24, speed: 2.8, r: 0.6, rank: 'minion', ai: 'melee',
    attacks: [atk('strike', 'melee', 1.1, { anim: 'atk', reach: 2.2, tell: 0.5, arc: 50 }), red(atk('burrow', 'leap', 1.4, { anim: 'special', radius: 2.2, elem: 'earth', tell: 0.9, cd: 7 })), atk('spit', 'shot', 0.8, { anim: 'atk2', proj: P.spit({ color: '#a86a3a', elem: 'earth', blast: 1.5 }), cd: 5, max: 9 })],
    elem: { wind: 1.5, ice: 1.3, earth: 0.3 }, traits: ['beast'], xp: 80, gold: [4, 12], loot: 'ch3_minion', ch: 3,
  }),
];
