/** Kapitel 3 – Personen und die Begleiterin Vesna */
import type { CompanionDef, NpcDef } from '../../../core/story';
import { human, T } from '../ch2/kit';

const silver = { torso: '#c8ccd4', arms: '#aab0ba', legs: '#5a606a', boots: '#2a2e36', pauldrons: '#d8dce4', trim: '#e8d890' };

export const NPCS3: NpcDef[] = [
  {
    id: 'l_hadris', name: T('Ordensmeisterin Hadris', 'Grandmaster Hadris'), title: T('Herrin von Lichtwacht', 'Mistress of Lichtwacht'), role: 'quest', dialog: 'd3_hadris', voice: 0.9, faction: 'order',
    look: human({ h: 1.82, skin: '#c8a48a', hair: '#d8d8d8', hairStyle: 'bun', ...silver, cape: '#e8e8f0', belt: '#6a5030', weaponR: { kind: 'sword', c: '#e0e4ec', glow: '#fff0c0' } }),
    bark: [T('Haltet die Mauern. Mehr verlange ich nicht. Mehr kann ich nicht verlangen.', 'Hold the walls. I ask no more. I cannot ask more.')],
  },
  {
    id: 'l_merchant', name: T('Ebbo Rauch', 'Ebbo Smoke'), title: T('Händler der Glutgilde', 'Ember Guild trader'), role: 'merchant', shop: 'shop_lichtwacht', dialog: 'd3_merchant', voice: 1.05, faction: 'guild',
    look: human({ bulk: 1.3, skin: '#d0a080', hair: '#5a4030', hairStyle: 'short', torso: '#7a4a2a', legs: '#3a2a1a', boots: '#2a1a10', belt: '#c8a040', head: 'hat', headC: '#5a3a1a' }),
    bark: [T('Die Welt geht unter, aber erst nach Ladenschluss.', 'The world is ending, but not before closing time.')],
  },
  {
    id: 'l_smith', name: T('Schmiedin Wenna', 'Smith Wenna'), title: T('Waffenmeisterin des Ordens', 'Weaponmistress of the Order'), role: 'smith', dialog: 'd3_smith', voice: 0.95, faction: 'order',
    look: human({ bulk: 1.25, skin: '#b88060', hair: '#2a1a10', hairStyle: 'bun', torso: '#4a3a30', arms: '#b88060', legs: '#3a2e24', boots: '#22180e', gloves: '#3a2a1a', belt: '#2a1a0e', weaponR: { kind: 'hammer', c: '#6a6a6a' } }),
    bark: [T('Silber gegen Asche. Mehr Philosophie brauche ich nicht.', 'Silver against ash. I need no more philosophy than that.')],
  },
  {
    id: 'l_refugee', name: T('Mara aus dem Moor', 'Mara of the Moor'), title: T('Sprecherin der Geflohenen', 'Speaker of the refugees'), role: 'quest', dialog: 'd3_refugee', voice: 1.1, faction: 'moor',
    look: human({ h: 1.68, skin: '#c89878', hair: '#3a2a1a', hairStyle: 'long', torso: '#5a5a3a', legs: '#3a3a2a', boots: '#2a2418', head: 'hood', headC: '#4a4a30', robe: '#4e4e34', robeLen: 0.8 }),
    bark: [T('Wir haben Kinder, keine Waffen.', 'We have children, not weapons.')],
  },
  {
    id: 'l_quartermaster', name: T('Zeugmeister Ortwin', 'Quartermaster Ortwin'), title: T('Hüter der Vorräte', 'Keeper of the stores'), role: 'quest', dialog: 'd3_quartermaster', voice: 0.85, faction: 'order',
    look: human({ bulk: 1.15, skin: '#d0b090', hair: '#8a7a6a', hairStyle: 'bald', ...silver, cape: undefined, belt: '#4a3a20' }),
    bark: [T('Jede Ration ist gezählt. Jede.', 'Every ration is counted. Every one.')],
  },
  {
    id: 'l_deserter', name: T('Jaro', 'Jaro'), title: T('Verurteilter Deserteur', 'Condemned deserter'), role: 'quest', dialog: 'd3_deserter', voice: 1.2, faction: 'order',
    if: [{ unset: 'deserter_decided' }],
    look: human({ h: 1.72, skin: '#d4b496', hair: '#a07040', hairStyle: 'wild', torso: '#6a6a70', legs: '#3a3a40', boots: '#22222a' }),
    bark: [T('Ich bin gelaufen. Ich würde wieder laufen.', 'I ran. I would run again.')],
  },
  {
    id: 'l_scholar', name: T('Magistra Iven', 'Magistra Iven'), title: T('Sternkundige', 'Astronomer'), role: 'quest', dialog: 'd3_scholar', voice: 1.15,
    look: human({ h: 1.7, skin: '#e0c8b0', hair: '#2a2a3a', hairStyle: 'long', torso: '#2a3a6a', legs: '#2a2a40', boots: '#1a1a28', robe: '#2e3e70', robeLen: 1, trim: '#e8d890', head: 'hat', headC: '#24345e' }),
    bark: [T('Die Sterne lügen nicht. Sie schweigen nur sehr laut.', 'The stars do not lie. They are merely very loudly silent.')],
  },
  {
    id: 'l_oldman', name: T('Lotse Hauke', 'Pilot Hauke'), title: T('Alter Lotse aus Grauhafen', 'Old harbour pilot from Grauhafen'), role: 'quest', dialog: 'd3_oldman', voice: 0.8,
    look: human({ h: 1.7, skin: '#b08868', hair: '#e0e0e0', hairStyle: 'wild', torso: '#2a3a4a', legs: '#2a2a2a', boots: '#1a1a1a', cape: '#3a4a5a', head: 'hat', headC: '#2a2a3a' }),
    bark: [T('Grauhafener Wind, hier oben? Seltsam.', 'Grauhafen wind, all the way up here? Strange.')],
  },
  {
    id: 'l_coach', name: T('Kutscherin Ulla', 'Coachwoman Ulla'), title: T('Wagen nach Hohenast', 'Wagon to Hohenast'), role: 'citizen', dialog: 'd3_coach', voice: 1.0,
    look: human({ skin: '#c8a080', hair: '#6a4a2a', hairStyle: 'bun', torso: '#5a4a3a', legs: '#3a3020', boots: '#2a2014', cape: '#4a3a2a', head: 'hat', headC: '#3a2a1a' }),
  },
  {
    id: 'vesna', name: T('Vesna', 'Vesna'), title: T('Jägerin aus dem Moor', 'Huntress of the moor'), role: 'companion', dialog: 'd3_vesna', voice: 1.05, faction: 'moor',
    if: [{ not: { companion: 'vesna', joined: true } }],
    look: human({ h: 1.74, bulk: 0.9, skin: '#c89474', hair: '#1a1410', hairStyle: 'long', torso: '#3a4a2a', arms: '#8a8a90', legs: '#3a3a28', boots: '#2a2018', belt: '#5a3a1a', cape: '#2a3020', head: 'hood', headC: '#2e3a22', weaponR: { kind: 'bow', c: '#5a3a1a', c2: '#c0c8d0' }, weaponL: { kind: 'dagger', c: '#c0c8d0' } }),
    bark: [T('Wenn du mich anstarrst, starr auf den Arm. Das tun alle.', 'If you’re going to stare, stare at the arm. Everyone does.')],
  },
  {
    id: 'n_echo', name: T('Aldra', 'Aldra'), title: T('Ein Echo in der Asche', 'An echo in the ash'), role: 'quest', dialog: 'd3_echo', voice: 1.05,
    if: [{ quest: 's3_last_letter', state: 'active' }],
    look: human({ h: 1.68, skin: '#d8dce8', hair: '#c8ccd8', hairStyle: 'long', torso: '#9aa0b0', legs: '#7a8090', boots: '#5a6070', robe: '#a8b0c4', robeLen: 1, floating: '#b8c4e0', eyes: '#d0e0ff', eyeGlow: true, aura: '#c0d0ff' }),
  },
  {
    id: 'sr_ghost', name: T('Magister Calen', 'Magister Calen'), title: T('Geist des Silbernen Zirkels', 'Ghost of the Silver Circle'), role: 'quest', dialog: 'd3_ghost', voice: 0.75,
    look: human({ h: 1.86, skin: '#c0d0e8', hair: '#e0e8f8', hairStyle: 'long', torso: '#8090b0', legs: '#6070a0', boots: '#405070', robe: '#90a0c8', robeLen: 1.1, floating: '#a0b8e8', head: 'crown', headC: '#d0d8f0', eyes: '#e0f0ff', eyeGlow: true, aura: '#b0c8ff' }),
  },
  {
    id: 'sr_penitent', name: T('Ritterin Brisa', 'Dame Brisa'), title: T('Vom Spiegelgelübde', 'Of the Mirror Vow'), role: 'quest', dialog: 'd3_penitent', voice: 1.0, faction: 'order',
    look: human({ skin: '#d8b8a0', hair: '#d8c070', hairStyle: 'short', torso: '#b8c4d4', arms: '#a8b4c4', legs: '#5a6070', boots: '#2a3040', pauldrons: '#e0e8f4', cape: '#4a5a7a', weaponR: { kind: 'sword', c: '#e8f0ff', glow: '#c0d8ff' }, shield: { kind: 'ward', c: '#c0d0e8', glow: '#e0f0ff' } }),
    bark: [T('Jedes Spiegelbild ist ein Gelübde, das man sich selbst gibt.', 'Every reflection is a vow one makes to oneself.')],
  },
  {
    id: 'a_prophet', name: T('Ascheprediger Hennek', 'Ash Preacher Hennek'), title: T('Führer der Aschenpilger', 'Leader of the ash pilgrims'), role: 'quest', dialog: 'd3_prophet', voice: 0.9, faction: 'court',
    look: human({ h: 1.88, bulk: 0.85, skin: '#a8a8a8', hair: '#5a5a5a', hairStyle: 'bald', torso: '#6a6a6a', legs: '#4a4a4a', boots: '#2a2a2a', robe: '#7a7a7a', robeLen: 1.1, trim: '#c8c8d8', weaponR: { kind: 'staff', c: '#4a4a4a', glow: '#c0c8ff' } }),
    bark: [T('Seid still und lasst sie fallen. Die Asche ist ein Segen.', 'Be still and let it fall. The ash is a blessing.')],
  },
  {
    id: 'a_jaro', name: T('Jaro', 'Jaro'), title: T('Begnadigter Deserteur', 'Pardoned deserter'), role: 'citizen', dialog: 'd3_jaro', voice: 1.2,
    if: [{ flag: 'deserter_pardoned' }],
    look: human({ h: 1.72, skin: '#d4b496', hair: '#a07040', hairStyle: 'wild', torso: '#6a6a70', legs: '#3a3a40', boots: '#22222a', cape: '#5a4a3a', weaponR: { kind: 'spear', c: '#9aa3ad' } }),
  },
  {
    id: 'ilyra', name: T('Ilyra', 'Ilyra'), title: T('Die Mondbraut', 'The Moon Bride'), role: 'quest', dialog: 'd3_ilyra', voice: 1.25, faction: 'court',
    if: [{ flag: 'ilyra_spared' }],
    look: human({ h: 1.78, bulk: 0.85, skin: '#e8e4f0', hair: '#f0f0ff', hairStyle: 'long', torso: '#d8dcf0', legs: '#b8c0e0', boots: '#9098c0', robe: '#e0e4f8', robeLen: 1.2, cape: '#c8d0f0', head: 'crown', headC: '#f0f4ff', eyes: '#c0d0ff', eyeGlow: true, aura: '#d0e0ff' }),
  },
  {
    id: 'court_herald', name: T('Der Herold', 'The Herald'), title: T('Stimme des Aschenhofs', 'Voice of the Ash Court'), role: 'villain', dialog: 'd3_herald', voice: 0.7, faction: 'court',
    if: [{ quest: 'm3_bride', state: ['active', 'done'], stage: 3 }, { unset: 'ilyra_spared' }],
    look: human({ h: 1.9, bulk: 0.8, skin: '#9a9aa8', hairStyle: 'bald', torso: '#2a2a34', legs: '#20202a', boots: '#18181e', robe: '#2e2e3a', robeLen: 1.1, head: 'mask', headC: '#c8ccd8', eyes: '#b0c0ff', eyeGlow: true }),
  },
];

export const VESNA: CompanionDef = {
  id: 'vesna', npc: 'vesna', foe: 'comp_vesna', quest: 'c_vesna', elem: 'wind',
  name: T('Vesna', 'Vesna'),
  title: T('Moorjägerin, von der Asche berührt', 'Moor huntress, touched by ash'),
  bio: T(
    'Vesna jagte im Dornhain, bis eine Aschenböe ihren linken Arm traf. Seitdem ist er grau bis zur Schulter, kalt wie Stein und schneller als der andere. Das Moorvolk hat sie fortgeschickt, aus Angst. Sie jagt jetzt allein – meistens die Dinge, die sie selbst werden könnte.',
    'Vesna hunted in the Thornholt until a gust of ash struck her left arm. Since then it has been grey to the shoulder, cold as stone and faster than the other. The moor folk sent her away out of fear. She hunts alone now – mostly the things she might become herself.',
  ),
  style: T('Flink auf Abstand: Bogen mit Silberpfeilen, Messer im Nahkampf, Ausweichrollen. Stark gegen Bestien.', 'Quick at range: bow with silver arrows, knife up close, dodge rolls. Strong against beasts.'),
  barks: {
    combat: [T('Links von dir!', 'On your left!'), T('Halt still, ich ziele.', 'Hold still, I’m aiming.'), T('Der Arm will mehr. Ich geb ihm mehr.', 'The arm wants more. I’ll give it more.')],
    low: [T('Mir wird kalt. Kälter als sonst.', 'I’m getting cold. Colder than usual.'), T('Deck mich einen Atemzug lang!', 'Cover me for one breath!')],
    kill: [T('Sauber.', 'Clean.'), T('Der jagt nicht mehr.', 'That one hunts no more.'), T('Zu langsam.', 'Too slow.')],
    idle: [T('Du läufst wie ein Städter. Laut.', 'You walk like a townsman. Loud.'), T('Hörst du das? … Nein. Nichts. Gut.', 'Hear that? … No. Nothing. Good.')],
    ability: T('Silbersalve!', 'Silver volley!'),
  },
};
