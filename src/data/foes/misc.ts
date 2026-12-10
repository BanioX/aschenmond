/**
 * Übungspuppen (Übungshof), Beschwörungen des Helden und Kampfwerte der Begleiter.
 * Beschwörungen und Begleiter kämpfen für team 0 (werden von Schwierigkeit/NG+ nicht skaliert).
 */
import type { HumanLook } from '../../art/rig';
import { atk, def, P, type Def } from './kit';

/** Strohpuppe auf einem Pfahl */
const straw = (o: Partial<HumanLook> = {}): { t: 'human' } & HumanLook => ({
  t: 'human', h: 1.75, skin: '#b09a6a', torso: '#8a6a3a', legs: '#6a5030', boots: '#4a3a26', arms: '#a08860', gloves: '#b09a6a',
  belt: '#3a2a1a', head: 'none', hairStyle: 'bald', eyes: '#2a1a0a', ...o,
});
const DUMMY_DESC = (de: string, en: string): [string, string] => [de, en];

export const MISC: Def[] = [
  // ------------------------------------------------------------------ Übungshof
  def({
    id: 'dummy', name: ['Übungspuppe', 'Training Dummy'], desc: DUMMY_DESC('Stroh und Sackleinen. Hält alles aus und beschwert sich nie.', 'Straw and sackcloth. Takes everything and never complains.'),
    look: straw(), hp: 9999, dmg: 0, armor: 0, speed: 0, r: 0.42, rank: 'minion', ai: 'dummy', attacks: [], xp: 0, ch: 0,
  }),
  def({
    id: 'dummy_strike', name: ['Schlagpuppe', 'Striking Dummy'], desc: DUMMY_DESC('Ein Holzarm an einer Feder. Schlägt langsam und kündigt es an – übe die Parade.', 'A wooden arm on a spring. Swings slowly and shows it coming – practise your parry.'),
    look: straw({ trim: '#d8c060', weaponR: { kind: 'sword', c: '#9a7a4a', c2: '#5a4028' } }),
    hp: 9999, dmg: 6, armor: 0, speed: 0, r: 0.42, rank: 'minion', ai: 'dummy',
    attacks: [atk('swing', 'melee', 1, { anim: 'side_r', tell: 0.9, act: 0.15, rec: 1.2, reach: 2.2, arc: 120, cd: 2.2 })], xp: 0, ch: 0,
  }),
  def({
    id: 'dummy_shield', name: ['Schildpuppe', 'Shield Dummy'], desc: DUMMY_DESC('Trägt einen Turmschild. Von vorne zwecklos – geh herum oder stoß den Schild weg.', 'Carries a tower shield. Pointless from the front – go around or bash the shield aside.'),
    look: straw({ shield: { kind: 'tower', c: '#7a5a32', c2: '#c8a060' } }),
    hp: 9999, dmg: 0, armor: 0, speed: 0, r: 0.45, rank: 'minion', ai: 'dummy', attacks: [], traits: ['guardFront'], xp: 0, ch: 0,
  }),
  def({
    id: 'dummy_archer', name: ['Schützenpuppe', 'Archer Dummy'], desc: DUMMY_DESC('Eine Armbrust auf einem Drehgestell. Schießt langsame Bolzen – weich aus oder pariere sie mit dem Schild.', 'A crossbow on a swivel. Fires slow bolts – dodge, or parry them with a shield.'),
    look: straw({ weaponR: { kind: 'crossbow', c: '#6a5a4a', c2: '#4a3626' } }),
    hp: 9999, dmg: 5, armor: 0, speed: 0, r: 0.42, rank: 'minion', ai: 'turret',
    attacks: [atk('bolt', 'shot', 1, { anim: 'shoot', tell: 1, rec: 1.2, proj: P.bolt({ speed: 7, color: '#c8a060' }), cd: 3, min: 0, max: 12 })], xp: 0, ch: 0,
  }),
  def({
    id: 'dummy_mage', name: ['Zauberpuppe', 'Mage Dummy'], desc: DUMMY_DESC('Trägt einen spitzen Hut und ein Bannsiegel. Verschluckt Zauber, wenn sie leuchtet – greif dann mit Stahl an.', 'Wears a pointed hat and a warding seal. Swallows spells while it glows – use steel then.'),
    look: straw({ head: 'hat', headC: '#3a2a4a', robe: '#4a3a5a', robeLen: 0.8, weaponR: { kind: 'wand', glow: '#c0a0ff' } }),
    hp: 9999, dmg: 4, armor: 0, speed: 0, r: 0.42, rank: 'minion', ai: 'turret',
    attacks: [atk('ward', 'counter', 0, { anim: 'block', tell: 0.3, act: 2, rec: 0.5, cd: 4, min: 0 }), atk('spark', 'cast', 1, { anim: 'cast', tell: 1, proj: P.orb({ speed: 5, color: '#c0a0ff', elem: 'shadow' }), cd: 5, min: 0 })],
    traits: ['counterspell'], xp: 0, ch: 0,
  }),

  // ------------------------------------------------------------------ Beschwörungen
  def({
    id: 'sum_boneguard', name: ['Knochenwächter', 'Bone Guard'], desc: ['Ein Krieger aus alten Knochen, der für eine Weile an deiner Seite kämpft und Schläge auf sich zieht.', 'A warrior of old bones who fights at your side for a while and draws blows to itself.'],
    look: { t: 'human', h: 1.8, skin: '#d8d0bc', torso: '#cfc6b0', legs: '#cfc6b0', boots: '#a89e88', arms: '#cfc6b0', bony: true, head: 'skull', headC: '#e0d8c4', eyes: '#80d0ff', eyeGlow: true, weaponR: { kind: 'sword', c: '#a8a090' }, shield: { kind: 'buckler', c: '#6a5a44', c2: '#a8a090' } },
    hp: 90, dmg: 15, armor: 15, speed: 2.8, r: 0.4, rank: 'minion', ai: 'melee',
    attacks: [atk('cut', 'melee', 1, { anim: 'side_r', tell: 0.3, rec: 0.35, reach: 1.7, cd: 0.9 }), atk('bash', 'melee', 0.6, { anim: 'bash', tell: 0.3, reach: 1.4, status: { id: 'stagger', dur: 0.5 }, cd: 4 })],
    traits: ['undead'], xp: 0,
  }),
  def({
    id: 'sum_wisp', name: ['Irrlicht', 'Wisp'], desc: ['Ein Funke Mondlicht, der um dich kreist und Feinde mit kleinen Lichtblitzen sticht.', 'A spark of moonlight that circles you and stings foes with little bolts of light.'],
    look: { t: 'beast', rig: 'wisp', size: 1.0, c: '#bfe8ff', c3: '#ffffff', glow: '#ffffff', eyes: '#ffffff', eyeGlow: true },
    hp: 35, dmg: 7, armor: 0, speed: 3.6, r: 0.3, rank: 'minion', ai: 'caster',
    attacks: [atk('mote', 'cast', 1, { anim: 'cast', tell: 0.3, rec: 0.4, proj: P.orb({ r: 0.18, speed: 11, color: '#e8f8ff', elem: 'light', homing: 2 }), cd: 1.2, min: 0, max: 9 })],
    traits: ['flying'], xp: 0,
  }),
  def({
    id: 'sum_mirror', name: ['Spiegelbild', 'Mirror Image'], desc: ['Ein bleiches Abbild von dir, auf das sich die Feinde stürzen, während du dich in Sicherheit bringst.', 'A pale image of you that foes throw themselves upon while you get clear.'],
    look: { t: 'human', h: 1.8, skin: '#c0c8e0', hair: '#d0d8f0', torso: '#a0a8d0', legs: '#8a92b8', boots: '#7078a0', cape: '#b0b8e0', pauldrons: '#c8d0f0', eyes: '#ffffff', eyeGlow: true, weaponR: { kind: 'sword', c: '#e0e8ff' } },
    hp: 70, dmg: 0, armor: 0, speed: 0, r: 0.42, rank: 'minion', ai: 'turret', attacks: [], xp: 0,
  }),

  // ------------------------------------------------------------------ Begleiter
  def({
    id: 'comp_mirela', name: ['Mirela', 'Mirela'], desc: ['Verstoßene Mondhexe aus dem Dornhain. Kämpft auf Abstand mit Eis und Licht und heilt die Gruppe.', 'Outcast moon witch of the Thornwood. Fights from range with ice and light and heals the party.'],
    look: { t: 'human', h: 1.74, skin: '#e2c4b4', hair: '#c8ccd8', hairStyle: 'long', torso: '#2e3c5c', legs: '#24304a', boots: '#1a2234', robe: '#2a3a5a', robeLen: 0.9, cape: '#1a2440', trim: '#c8d8f0', belt: '#c8d8f0', eyes: '#9fd8ff', weaponR: { kind: 'staff', glow: '#bfe8ff', c2: '#3a3a4a' } },
    hp: 120, dmg: 11, armor: 6, speed: 3.1, r: 0.4, rank: 'minion', ai: 'caster',
    attacks: [
      atk('frost', 'cast', 1, { anim: 'cast', tell: 0.35, rec: 0.5, proj: P.orb({ color: '#9fd8ff', elem: 'ice', speed: 10 }), status: { id: 'chill', dur: 2, pow: 0.3 }, cd: 1.6, min: 0, max: 10 }),
      atk('light', 'cast', 1.3, { anim: 'cast', tell: 0.5, rec: 0.6, proj: P.rune({ color: '#fff4d8', elem: 'light', speed: 12 }), cd: 4, min: 0, max: 10 }),
      atk('mend', 'heal', 0.14, { anim: 'selfcast', tell: 0.6, radius: 7, cd: 9 }),
      atk('mirela_special', 'heal', 0.3, { anim: 'selfcast', tell: 0.5, radius: 8, status: { id: 'ward', dur: 8, pow: 0.3 }, cd: 1 }),
    ],
    xp: 0,
  }),
  def({
    id: 'comp_brannoc', name: ['Brannoc', 'Brannoc'], desc: ['Alter Deserteur der Silbernen Wacht mit Turmschild und Kriegshammer. Steht vorne und zieht die Schläge auf sich.', 'Old deserter of the Silver Watch with tower shield and war hammer. Stands in front and draws the blows.'],
    look: { t: 'human', h: 1.86, bulk: 1.35, skin: '#c89a80', hair: '#8a8a88', hairStyle: 'short', torso: '#5a5a60', legs: '#3a3a40', boots: '#2a2420', pauldrons: '#7a7a80', gloves: '#3a3030', belt: '#4a3020', cape: '#4a2a22', eyes: '#3a2a20', weaponR: { kind: 'hammer', c: '#5a5a62', c2: '#3a2a1a' }, shield: { kind: 'tower', c: '#6a6a70', c2: '#b8b8c0' } },
    hp: 230, dmg: 15, armor: 30, speed: 2.7, r: 0.48, rank: 'minion', ai: 'melee',
    attacks: [
      atk('hammer', 'melee', 1.2, { anim: 'heavy', tell: 0.45, rec: 0.5, reach: 1.8, cd: 1.8 }),
      atk('bash', 'melee', 0.6, { anim: 'bash', tell: 0.3, reach: 1.5, status: { id: 'stagger', dur: 0.7 }, cd: 4 }),
      atk('brannoc_special', 'nova', 1, { anim: 'bash', tell: 0.4, radius: 3.2, status: { id: 'stagger', dur: 1.2 }, cd: 1 }),
    ],
    xp: 0,
  }),
  def({
    id: 'comp_vesna', name: ['Vesna', 'Vesna'], desc: ['Moorjägerin mit einem aschegrauen Arm. Schnell mit Bogen und Messer, Silber gegen Bestien.', 'Moor huntress with one ash-grey arm. Quick with bow and knife, silver against beasts.'],
    look: { t: 'human', h: 1.72, skin: '#c8a088', hair: '#4a2e1e', hairStyle: 'wild', torso: '#3a4a2a', legs: '#2e3a22', boots: '#2a2418', arms: '#8a8a8a', gloves: '#6a6a6a', cape: '#2a3420', belt: '#5a3a22', eyes: '#c8b060', weaponL: { kind: 'bow', c2: '#5a3a22' } },
    hp: 150, dmg: 13, armor: 10, speed: 3.4, r: 0.4, rank: 'minion', ai: 'ranged',
    attacks: [
      atk('arrow', 'shot', 1, { anim: 'shoot', tell: 0.4, rec: 0.45, proj: P.arrow({ color: '#e8eef8', speed: 16 }), cd: 1.4, min: 0, max: 12 }),
      atk('knife', 'melee', 0.9, { anim: 'tap', tell: 0.25, rec: 0.3, reach: 1.4, cd: 1.2 }),
      atk('vesna_special', 'rain', 1.1, { anim: 'shoot', tell: 0.5, proj: P.arrow({ color: '#e8eef8', count: 9, blast: 1.2 }), cd: 1, min: 0 }),
    ],
    xp: 0,
  }),
];
