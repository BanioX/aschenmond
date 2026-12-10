/**
 * Kapitel 1 „Die Asche fällt“: Küste, Flüsterwald, Weidenmoor, Versunkene Abtei.
 * Fußvolk stirbt in 3–6 Treffern, schlägt für etwa 8–14 Schaden zu.
 */
import { atk, def, red, P, UNDEAD, BEAST, type Def } from './kit';

export const CH1: Def[] = [
  def({
    id: 'ash_ghoul', name: ['Aschenghul', 'Ash Ghoul'],
    desc: ['Was die Fäule von einem Menschen übrig lässt: graue Haut, glühende Augen, Hunger. Allein harmlos, im Rudel tödlich.', 'What the blight leaves of a person: grey skin, glowing eyes, hunger. Harmless alone, deadly in packs.'],
    look: { t: 'human', h: 1.62, skin: '#7d7f72', hair: '#55554e', hairStyle: 'wild', torso: '#3b3630', legs: '#2e2a26', boots: '#242120', belt: '#3a2a20', head: 'none', bony: true, eyes: '#ffb04a', eyeGlow: true, weaponR: { kind: 'claw', c: '#cfc8b0' }, weaponL: { kind: 'claw', c: '#cfc8b0' } },
    hp: 40, dmg: 8, armor: 0, speed: 2.9, r: 0.38, rank: 'minion', ai: 'swarm',
    attacks: [atk('claw', 'melee', 1, { anim: 'side_r', tell: 0.42, reach: 1.4 }), atk('lunge', 'melee', 1.3, { anim: 'thrust', tell: 0.6, reach: 2, cd: 4 })],
    elem: { ...UNDEAD }, traits: ['undead', 'swarm'], xp: 10, gold: [1, 4], loot: 'ch1_minion', ch: 1, moon: 'new',
  }),
  def({
    id: 'drowned', name: ['Ertrunkener', 'Drowned'],
    desc: ['Die Glocke der Abtei ruft sie aus dem Meer. Sie sind langsam, schwer von Wasser und schlagen hart zu.', 'The abbey bell calls them from the sea. Slow, heavy with water, and they hit hard.'],
    look: { t: 'human', h: 1.88, bulk: 1.25, skin: '#5f7a78', hair: '#2c3a2a', hairStyle: 'long', torso: '#2a3b3a', legs: '#1f2b2a', boots: '#1a2222', belt: '#3a4a3a', head: 'none', eyes: '#9fffe8', eyeGlow: true, weaponR: { kind: 'hammer', c: '#5a5e5a', c2: '#3a3020', len: 1.1 } },
    hp: 72, dmg: 12, armor: 6, speed: 1.6, r: 0.45, rank: 'minion', ai: 'brute',
    attacks: [atk('smash', 'melee', 1.2, { anim: 'heavy', tell: 0.75, reach: 1.8, rec: 0.8 }), red(atk('drag', 'cone', 1.5, { anim: 'spin', tell: 0.9, reach: 2.2, arc: 160, cd: 6 }))],
    elem: { ...UNDEAD, storm: 1.4, ice: 0.8 }, traits: ['undead', 'heavy'], xp: 16, gold: [2, 6], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'wreck_crab', name: ['Wrackkrebs', 'Wreck Crab'],
    desc: ['Ein Panzer so dick wie Schiffsplanken. Von vorne prallt jeder Hieb ab – geh um ihn herum.', 'A shell as thick as ship planks. Blows glance off its front – get around it.'],
    look: { t: 'beast', rig: 'spider', size: 1.15, c: '#6b3a2a', c2: '#4a2a22', c3: '#a5603a', spikes: '#d8c8a0', eyes: '#ffdf80', eyeGlow: true },
    hp: 60, dmg: 10, armor: 25, speed: 1.9, r: 0.55, rank: 'minion', ai: 'shield',
    attacks: [atk('pinch', 'melee', 1, { anim: 'atk', tell: 0.5, reach: 1.5 }), atk('snap', 'melee', 1.6, { anim: 'atk2', tell: 0.8, reach: 1.7, cd: 5 })],
    elem: { storm: 1.5, fire: 1.2, ice: 0.7 }, traits: ['guardFront'], xp: 14, gold: [1, 5], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'moor_wolf', name: ['Moorwolf', 'Moor Wolf'],
    desc: ['Die Asche hat die Wölfe des Weidenmoors nicht getötet, nur hungriger gemacht. Sie jagen im Rudel und umkreisen dich.', 'The ash did not kill the wolves of the willow moor, it only made them hungrier. They hunt in packs and circle you.'],
    look: { t: 'beast', rig: 'quad', size: 0.95, c: '#4a4436', c2: '#2f2b22', c3: '#6a604c', mane: '#2a261e', eyes: '#d0ff60', eyeGlow: true },
    hp: 38, dmg: 9, armor: 0, speed: 3.8, r: 0.42, rank: 'minion', ai: 'skirmish',
    attacks: [atk('bite', 'melee', 1, { anim: 'atk', tell: 0.4, reach: 1.4 }), atk('pounce', 'leap', 1.3, { anim: 'atk2', tell: 0.6, radius: 1.2, cd: 5, min: 2.5, max: 6 })],
    elem: { ...BEAST }, traits: ['beast'], xp: 12, gold: [0, 3], loot: 'ch1_minion', ch: 1, moon: 'full',
  }),
  def({
    id: 'carrion_crow', name: ['Aaskrähe', 'Carrion Crow'],
    desc: ['Sie fressen Asche und werden davon nicht satt. Ein Schwarm hackt nach den Augen und flieht, bevor du triffst.', 'They eat ash and are never sated. A flock pecks at your eyes and flees before you strike.'],
    look: { t: 'beast', rig: 'bird', size: 0.85, c: '#1f1c22', c2: '#121014', c3: '#8a7a5a', eyes: '#ff4a3a', eyeGlow: true },
    hp: 18, dmg: 6, armor: 0, speed: 4.4, r: 0.32, rank: 'minion', ai: 'flyer',
    attacks: [atk('peck', 'melee', 1, { anim: 'atk', tell: 0.35, reach: 1.3, cd: 1.4 }), atk('dive', 'charge', 1.2, { anim: 'atk2', tell: 0.55, act: 0.4, max: 6, cd: 5 })],
    elem: { ...BEAST, wind: 1.6, storm: 1.3 }, traits: ['beast', 'flying', 'swarm'], xp: 7, gold: [0, 2], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'bog_lurker', name: ['Sumpflauerer', 'Bog Lurker'],
    desc: ['Lauert unter dem Wasser der Stege und spuckt Gift aus der Deckung. Feuer treibt ihn heraus.', 'Lurks beneath the water by the walkways and spits venom from cover. Fire drives it out.'],
    look: { t: 'beast', rig: 'serpent', size: 1.25, c: '#3f4a2a', c2: '#2a331c', eyes: '#e8ff60', eyeGlow: true },
    hp: 55, dmg: 10, armor: 4, speed: 2.4, r: 0.45, rank: 'minion', ai: 'ranged',
    attacks: [atk('spit', 'shot', 0.8, { anim: 'atk2', proj: P.spit({ color: '#9acd32', elem: 'poison', blast: 1.2 }), status: { id: 'poison', dur: 4, pow: 0.3 }, max: 9 }), atk('bite', 'melee', 1.2, { anim: 'atk', reach: 1.6, tell: 0.45 })],
    elem: { fire: 1.5, poison: 0.2, ice: 1.2 }, xp: 14, gold: [1, 4], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'will_o', name: ['Irrflamme', 'Will-o’-Flame'],
    desc: ['Kleine Flammen über dem Moor, die nach Wanderern rufen. Wer folgt, brennt. Wasser- und Eiszauber löschen sie.', 'Little flames over the moor that call to travellers. Whoever follows burns. Water and ice snuff them out.'],
    look: { t: 'beast', rig: 'wisp', size: 1.35, c: '#ff8a3a', c3: '#ffd27a', glow: '#fff0c0', eyes: '#ffffff', eyeGlow: true },
    hp: 34, dmg: 9, armor: 0, speed: 2.6, r: 0.3, rank: 'minion', ai: 'caster',
    attacks: [atk('flame', 'cast', 1, { anim: 'cast', proj: P.orb({ color: '#ff8a3a', elem: 'fire', homing: 1.2 }), status: { id: 'burn', dur: 3, pow: 0.3 } }), atk('flare', 'nova', 1, { anim: 'special', radius: 1.8, elem: 'fire', tell: 0.7, cd: 7 })],
    elem: { ice: 1.8, fire: 0, wind: 1.3, earth: 0.8 }, traits: ['flying'], xp: 13, gold: [1, 4], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'thorn_cultist', name: ['Dornenjünger', 'Thorn Disciple'],
    desc: ['Anhänger von Schwester Kalk. Hinter einem dornenbewehrten Schild unangreifbar – schwere Hiebe, Schildstöße oder ein Schritt zur Seite helfen.', 'Followers of Sister Lime. Untouchable behind a thorned shield – heavy blows, shield bashes or a step aside will help.'],
    look: { t: 'human', h: 1.8, skin: '#b8a896', torso: '#4a3a26', legs: '#2e2418', boots: '#221a12', robe: '#3a2a1e', robeLen: 0.7, head: 'hood', headC: '#2a1f16', eyes: '#a0ff60', eyeGlow: true, spikes: '#5a7a2a', belt: '#5a7a2a', weaponR: { kind: 'spear', c: '#8a9a7a', c2: '#3a2a1a' }, shield: { kind: 'tower', c: '#4a3a22', c2: '#6a8a3a' } },
    hp: 66, dmg: 11, armor: 12, speed: 2.1, r: 0.45, rank: 'minion', ai: 'shield',
    attacks: [atk('jab', 'melee', 1, { anim: 'thrust', reach: 2.2, arc: 40, tell: 0.55 }), atk('shove', 'melee', 0.7, { anim: 'bash', reach: 1.5, status: { id: 'stagger', dur: 0.5 }, cd: 5 }), red(atk('thornburst', 'nova', 1.2, { anim: 'summon', radius: 2.2, elem: 'poison', status: { id: 'poison', dur: 3, pow: 0.25 }, tell: 0.85, cd: 9 }))],
    elem: { fire: 1.4, poison: 0.5 }, traits: ['guardFront'], xp: 18, gold: [2, 8], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'ash_archer', name: ['Aschenschütze', 'Ash Archer'],
    desc: ['Ein Wildhüter, den die Asche nicht ganz genommen hat. Er hält Abstand und zielt gut. Lauf auf ihn zu, nicht weg.', 'A gamekeeper the ash did not wholly take. He keeps his distance and aims well. Run at him, not away.'],
    look: { t: 'human', h: 1.76, skin: '#8a8478', torso: '#5a5650', legs: '#3a3632', boots: '#2a2622', head: 'cowl', headC: '#4a4a48', cape: '#3a3836', belt: '#4a3626', eyes: '#ffb04a', eyeGlow: true, weaponL: { kind: 'bow', c2: '#5a4430' } },
    hp: 40, dmg: 10, armor: 2, speed: 2.6, r: 0.4, rank: 'minion', ai: 'ranged',
    attacks: [atk('arrow', 'shot', 1, { anim: 'shoot', tell: 0.65, proj: P.arrow(), max: 12 }), atk('volley', 'shot', 0.7, { anim: 'shoot', tell: 0.9, proj: P.arrow({ count: 3, spread: 28 }), cd: 6, max: 10 }), atk('kick', 'melee', 0.7, { anim: 'bash', reach: 1.3, status: { id: 'stagger', dur: 0.3 }, cd: 3 })],
    elem: { ...UNDEAD, fire: 1.2 }, traits: ['undead'], xp: 14, gold: [2, 6], loot: 'ch1_minion', ch: 1,
  }),
  def({
    id: 'fallen_monk', name: ['Gefallener Mönch', 'Fallen Monk'],
    desc: ['Er betete zur Glocke, bis sie antwortete. Seine Laterne verschluckt Zauber – greife ihn mit Stahl an.', 'He prayed to the bell until it answered. His lantern swallows spells – meet him with steel.'],
    look: { t: 'human', h: 1.78, skin: '#a8a090', torso: '#2a2633', legs: '#221f2a', boots: '#1a1820', robe: '#2a2633', robeLen: 1, head: 'hood', headC: '#221f2a', trim: '#8a7a5a', eyes: '#c0a0ff', eyeGlow: true, weaponR: { kind: 'lantern', glow: '#c0a0ff' } },
    hp: 58, dmg: 10, armor: 4, speed: 2, r: 0.42, rank: 'elite', ai: 'caster',
    attacks: [atk('hex', 'cast', 1, { anim: 'cast', proj: P.rune({ color: '#a080ff', elem: 'shadow' }), status: { id: 'curse', dur: 4, pow: 0.2 } }), atk('ward', 'counter', 0, { anim: 'block', cd: 5 }), atk('toll', 'nova', 0.9, { anim: 'summon', radius: 2.4, elem: 'shadow', status: { id: 'silence', dur: 2 }, cd: 8 })],
    elem: { ...UNDEAD, light: 1.4 }, traits: ['undead', 'counterspell'], xp: 22, gold: [4, 10], loot: 'ch1_elite', ch: 1,
  }),
  def({
    id: 'bell_wraith', name: ['Glockengeist', 'Bell Wraith'],
    desc: ['Ein Echo aus der Abtei, das nicht verklingen will. Stahl gleitet durch ihn hindurch; Licht und Zauber zerreißen ihn.', 'An echo from the abbey that will not fade. Steel slides through it; light and spells tear it apart.'],
    look: { t: 'human', h: 1.85, skin: '#a8bcc8', torso: '#a8bcc8', legs: '#8fa8b8', boots: '#8fa8b8', floating: '#8fa8b8', head: 'skull', headC: '#d8e0e0', eyes: '#e0f8ff', eyeGlow: true, weaponR: { kind: 'mace', c: '#a08a50', c2: '#5a4a3a' } },
    hp: 50, dmg: 11, armor: 0, speed: 2.4, r: 0.4, rank: 'minion', ai: 'melee',
    attacks: [atk('toll', 'melee', 1, { anim: 'heavy', reach: 1.7, elem: 'shadow' }), atk('wail', 'cone', 0.9, { anim: 'cast', reach: 3.2, arc: 60, elem: 'shadow', status: { id: 'slow', dur: 2, pow: 0.4 } })],
    elem: { ...UNDEAD, light: 1.5 }, traits: ['undead', 'ethereal', 'flying'], xp: 16, gold: [2, 6], loot: 'ch1_minion', ch: 1, moon: 'full',
  }),
];
