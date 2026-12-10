/** Kapitel 2 – Personen und der Begleiter Brannoc */
import type { CompanionDef, NpcDef } from '../../../core/story';
import { human, T } from './kit';

export const NPCS2: NpcDef[] = [
  {
    id: 'h_guard', name: T('Torwächterin Siv', 'Gatewarden Siv'), title: T('Stadtwache von Hohenast', 'Hohenast town guard'), role: 'quest', dialog: 'd2_guard', voice: 1.1,
    look: human({ skin: '#d6b296', hair: '#c9b48a', hairStyle: 'bun', torso: '#5b6470', legs: '#33363d', boots: '#22252a', head: 'helm', headC: '#8a9098', cape: '#3d4a5c', weaponR: { kind: 'spear', c: '#9aa3ad' } }),
    bark: [T('Pass ist zu. Wie jeden Tag.', 'Pass is closed. Like every day.'), T('Schnee von oben, Asche von oben. Was kommt als Nächstes?', 'Snow from above, ash from above. What next?')],
  },
  {
    id: 'h_captain', name: T('Hauptmann Gerold Haller', 'Captain Gerold Haller'), title: T('Söldnerführer', 'Mercenary captain'), role: 'quest', dialog: 'd2_captain', voice: 0.8, faction: 'order',
    look: human({ h: 1.9, bulk: 1.2, skin: '#b88a6a', hair: '#5a3a24', hairStyle: 'short', torso: '#6a2f2a', legs: '#2f2a26', boots: '#1e1814', pauldrons: '#7a7f88', belt: '#3a2a1a', cape: '#4a1e1a', weaponR: { kind: 'greatsword', c: '#a0a7b0' } }),
    bark: [T('Wer bezahlt, bekommt Klingen. Wer nicht, bekommt Ratschläge.', 'Pay and you get blades. Don’t, and you get advice.')],
  },
  {
    id: 'brannoc', name: T('Brannoc', 'Brannoc'), title: T('Deserteur der Silbernen Wacht', 'Deserter of the Silver Watch'), role: 'companion', dialog: 'd2_brannoc', voice: 0.7, faction: 'order',
    if: [{ not: { companion: 'brannoc', joined: true } }],
    look: human({ h: 1.85, bulk: 1.35, skin: '#c29070', hair: '#9a9590', hairStyle: 'wild', torso: '#585e66', arms: '#4c5158', legs: '#3a3632', boots: '#2a221c', belt: '#5a3c22', pauldrons: '#8c9299', cape: '#2c3a4c', trim: '#c8c8d0', weaponR: { kind: 'hammer', c: '#7c8188' }, shield: { kind: 'tower', c: '#5c6670', c2: '#c8ccd2' } }),
    bark: [T('Noch ein Krug, dann rede ich vielleicht.', 'One more mug, then I might talk.'), T('Ich kenne den Pass. Ich wünschte, ich täte es nicht.', 'I know the pass. I wish I didn’t.')],
  },
  {
    id: 'h_keeper', name: T('Hüterin Maelis', 'Keeper Maelis'), title: T('Stimme der Stillen', 'Voice of the Silent'), role: 'merchant', shop: 'shop_still', dialog: 'd2_keeper', voice: 1.0, faction: 'still',
    look: human({ skin: '#d8c0a8', hairStyle: 'bald', torso: '#7a7468', legs: '#5a564e', boots: '#3a3630', robe: '#8a8478', robeLen: 1, head: 'cowl', headC: '#6e685c', belt: '#3a3020', weaponR: { kind: 'staff', c: '#6a5030' } }),
    bark: [T('Die Stillen sprechen nicht. Ich spreche für sie. Selten.', 'The Silent do not speak. I speak for them. Rarely.')],
  },
  {
    id: 'h_brother', name: T('Bruder Oswin', 'Brother Oswin'), title: T('Ein Stiller, der sprach', 'A Silent One who spoke'), role: 'quest', dialog: 'd2_brother', voice: 1.2, faction: 'still',
    if: [{ unset: 'oswin_handed' }],
    look: human({ h: 1.7, skin: '#e0c8b0', hair: '#7a5a3a', hairStyle: 'short', torso: '#7a7468', legs: '#5a564e', boots: '#3a3630', robe: '#8a8478', robeLen: 0.9, head: 'hood', headC: '#6e685c' }),
    bark: [T('Ich habe gesprochen. Ich bereue es nicht.', 'I spoke. I do not regret it.')],
  },
  {
    id: 'h_merchant', name: T('Lisbet Kohl', 'Lisbet Kohl'), title: T('Händlerin der Glutgilde', 'Trader of the Ember Guild'), role: 'merchant', shop: 'shop_hohenast', dialog: 'd2_merchant', voice: 1.15, faction: 'guild',
    look: human({ skin: '#d4a888', hair: '#8a3a20', hairStyle: 'long', torso: '#8a5a2a', legs: '#4a3a2a', boots: '#2e241a', belt: '#c8a040', trim: '#e0b050', cape: '#5a2a14' }),
    bark: [T('Salz, Silber, Schutz – alles hat seinen Preis.', 'Salt, silver, safety – everything has its price.')],
  },
  {
    id: 'h_smith', name: T('Meister Durgan', 'Master Durgan'), title: T('Schmied der Glutgilde', 'Smith of the Ember Guild'), role: 'smith', dialog: 'd2_smith', voice: 0.75, faction: 'guild',
    look: human({ h: 1.75, bulk: 1.4, skin: '#a87858', hair: '#2a1e18', hairStyle: 'bald', torso: '#5a3a28', arms: '#a87858', legs: '#3a2e24', boots: '#22180e', belt: '#2a1a0e', gloves: '#3a2a1a', weaponR: { kind: 'hammer', c: '#5a5a5a' } }),
    bark: [T('Eisen hört zu. Menschen selten.', 'Iron listens. People rarely do.')],
  },
  {
    id: 'h_widow', name: T('Anwe Kalvin', 'Anwe Kalvin'), title: T('Witwe eines Wachsoldaten', 'Widow of a watchman'), role: 'quest', dialog: 'd2_widow', voice: 1.1,
    look: human({ h: 1.68, skin: '#dcc0a4', hair: '#4a3020', hairStyle: 'long', torso: '#3a3640', legs: '#2a2830', boots: '#1e1c22', head: 'hood', headC: '#2a2834', robe: '#34303c', robeLen: 0.8 }),
    bark: [T('Er hat versprochen, vor dem ersten Schnee zurück zu sein.', 'He promised to be back before the first snow.')],
  },
  {
    id: 'h_foreman', name: T('Vorarbeiter Rutger', 'Foreman Rutger'), title: T('Grubenvogt der Glutgilde', 'Mine overseer of the Ember Guild'), role: 'quest', dialog: 'd2_foreman', voice: 0.85, faction: 'guild',
    look: human({ bulk: 1.25, skin: '#c09070', hair: '#3a3a3a', hairStyle: 'short', torso: '#6a6058', legs: '#3a342e', boots: '#2a2018', head: 'hat', headC: '#4a3a28', belt: '#2a1a0e' }),
    bark: [T('Ohne Salz kein Handel. Ohne Handel keine Stadt.', 'No salt, no trade. No trade, no town.')],
  },
  {
    id: 'h_girl', name: T('Ritta', 'Ritta'), title: T('Botenmädchen', 'Message runner'), role: 'quest', dialog: 'd2_girl', voice: 1.45,
    look: human({ h: 1.35, skin: '#e4c8ae', hair: '#b07040', hairStyle: 'wild', torso: '#5a6a4a', legs: '#4a4034', boots: '#2e2418' }),
    bark: [T('Briefe sind schneller als Schnee!', 'Letters are faster than snow!')],
  },
  {
    id: 'h_hunter', name: T('Jägerin Thea', 'Huntress Thea'), title: T('Wildhüterin', 'Gamekeeper'), role: 'quest', dialog: 'd2_hunter', voice: 1.0, faction: 'moor',
    look: human({ skin: '#c8a080', hair: '#5a4030', hairStyle: 'bun', torso: '#4a5a3a', legs: '#3a3a2a', boots: '#2a2418', cape: '#5a4a30', head: 'hood', headC: '#4a4030', weaponR: { kind: 'bow', c: '#6a4a2a' } }),
    bark: [T('Die Hunde jagen nicht mehr, um zu fressen.', 'The hounds no longer hunt to eat.')],
  },
  {
    id: 'h_coach', name: T('Kutscher Odo', 'Coachman Odo'), title: T('Wagen nach Lichtwacht', 'Wagon to Lichtwacht'), role: 'citizen', dialog: 'd2_coach', voice: 0.9,
    if: [{ ch: 3 }],
    look: human({ skin: '#c09070', hair: '#4a3a2a', hairStyle: 'short', torso: '#5a4a3a', legs: '#3a3020', boots: '#2a2014', cape: '#4a3a2a', head: 'hat', headC: '#3a2a1a' }),
  },
  {
    id: 'f_soldier', name: T('Gefreiter Pell', 'Private Pell'), title: T('Letzter der Streife', 'Last of the patrol'), role: 'quest', dialog: 'd2_soldier', voice: 1.05,
    if: [{ quest: 's2_frozen_patrol', state: 'active' }],
    look: human({ skin: '#b8b8c8', hair: '#5a5050', hairStyle: 'short', torso: '#4a5868', legs: '#30343a', boots: '#22252a', head: 'helm', headC: '#7a8088', cape: '#3a4656' }),
  },
  {
    id: 'm_miners', name: T('Hanne Salzhand', 'Hanne Saltworth'), title: T('Sprecherin der Bergleute', 'Speaker of the miners'), role: 'quest', dialog: 'd2_miners', voice: 1.0,
    look: human({ skin: '#d0b8a0', hair: '#2a2a2a', hairStyle: 'bun', torso: '#8a8478', legs: '#4a4640', boots: '#2a2620', head: 'hat', headC: '#6a6050', gloves: '#5a4a3a', weaponR: { kind: 'axe', c: '#7a7a7a' } }),
    bark: [T('Wir gehen nicht zurück. Nicht für diesen Lohn.', 'We are not going back. Not for those wages.')],
  },
  {
    id: 'r_hermit', name: T('Jorin', 'Jorin'), title: T('Einsiedler der Rabenhöhen', 'Hermit of the Raven Heights'), role: 'quest', dialog: 'd2_hermit', voice: 0.95, faction: 'court',
    look: human({ skin: '#b89878', hair: '#2a2420', hairStyle: 'wild', torso: '#2a2830', legs: '#24222a', boots: '#1a1820', cape: '#1a1a20', trim: '#5a5a6a', head: 'hood', headC: '#1e1e24' }),
    bark: [T('Die Raben bringen Nachrichten. Nicht immer gute.', 'The ravens bring news. Not always good.')],
  },
  {
    id: 'k_archivist', name: T('Vater Ambros', 'Father Ambros'), title: T('Letzter Archivar der Stillen', 'Last archivist of the Silent'), role: 'quest', dialog: 'd2_archivist', voice: 0.8, faction: 'still',
    look: human({ h: 1.65, skin: '#e0d0c0', hair: '#e8e8e8', hairStyle: 'long', torso: '#6e685c', legs: '#4a4640', boots: '#2a2620', robe: '#7a7468', robeLen: 1, head: 'cowl', headC: '#5e584c', weaponR: { kind: 'lantern', c: '#c8a040', glow: '#ffc060' } }),
  },
  {
    id: 'k_oswin', name: T('Bruder Oswin', 'Brother Oswin'), title: T('Hüter des Pfades', 'Keeper of the path'), role: 'quest', dialog: 'd2_oswin_kloster', voice: 1.2, faction: 'still',
    if: [{ flag: 'oswin_protected' }],
    look: human({ h: 1.7, skin: '#e0c8b0', hair: '#7a5a3a', hairStyle: 'short', torso: '#7a7468', legs: '#5a564e', boots: '#3a3630', robe: '#8a8478', robeLen: 0.9, head: 'hood', headC: '#6e685c', weaponR: { kind: 'lantern', c: '#c8a040', glow: '#ffc060' } }),
  },
  {
    id: 'morvath', name: T('Morvath', 'Morvath'), title: T('Der Mondfresser', 'The Moon-Eater'), role: 'villain', voice: 0.65, faction: 'court',
    if: [{ flag: 'never_place_morvath' }],
    look: human({ h: 2.05, bulk: 0.85, skin: '#cfd4dc', hair: '#e0e4ea', hairStyle: 'long', torso: '#3a3a44', legs: '#2a2a32', boots: '#1a1a20', robe: '#4a4a56', robeLen: 1.1, cape: '#5a5a68', trim: '#c8d4ff', head: 'mask', headC: '#d8e0ff', eyes: '#b0c8ff', eyeGlow: true, aura: '#a0b8ff' }),
  },
];

export const BRANNOC: CompanionDef = {
  id: 'brannoc', npc: 'brannoc', foe: 'comp_brannoc', quest: 'c_brannoc', elem: 'earth',
  name: T('Brannoc', 'Brannoc'),
  title: T('Deserteur mit Turmschild', 'Deserter with a tower shield'),
  bio: T(
    'Dreißig Jahre trug Brannoc das Silber der Wacht. Dann befahl man ihm, ein Flüchtlingsdorf am Pass zu räumen, weil die Asche dort lag. Er ging stattdessen. Sein bester Freund Hauptmann Corvin blieb – und wurde zum Eisenhirten.',
    'For thirty years Brannoc wore the Watch’s silver. Then he was ordered to clear a refugee village on the pass because the ash had settled there. He walked away instead. His best friend, Captain Corvin, stayed – and became the Iron Shepherd.',
  ),
  style: T('Hält vorne die Linie: Turmschild, Kriegshammer, Erdstöße. Zieht Angriffe auf sich.', 'Holds the front line: tower shield, war hammer, earth tremors. Draws attacks onto himself.'),
  barks: {
    combat: [T('Hinter mich!', 'Behind me!'), T('Komm schon, ich bin alt, nicht tot.', 'Come on, I’m old, not dead.'), T('Schild hoch, Kopf runter.', 'Shield up, head down.')],
    low: [T('Hab schon schlimmer geblutet. Glaube ich.', 'I’ve bled worse. I think.'), T('Ein Trank wäre jetzt freundlich.', 'A potion would be kind right about now.')],
    kill: [T('Ruh dich aus.', 'Rest now.'), T('Einer weniger.', 'One fewer.'), T('Der war mal jemand.', 'That one used to be someone.')],
    idle: [T('Weißt du, was ich vermisse? Warme Füße.', 'Know what I miss? Warm feet.'), T('Die Wacht hat mir das Kämpfen beigebracht. Das Aufhören musste ich selbst lernen.', 'The Watch taught me to fight. Stopping I had to learn myself.')],
    ability: T('Schildwall! Zu mir!', 'Shield wall! To me!'),
  },
};
