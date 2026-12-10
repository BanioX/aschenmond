/** Kapitel 1: Personen in Grauhafen, im Übungshof, an der Küste, im Wald und im Moor. */
import type { NpcDef } from '../../../core/story';

/** Farben der Silbernen Wacht */
const ORDER = { blue: '#26304a', silver: '#9aa3b2', dark: '#1c2233' };

export const NPCS_CH1: NpcDef[] = [
  // --- Übungshof ---------------------------------------------------------------------------
  {
    id: 'edda', name: ['Hauptfrau Edda', 'Captain Edda'], title: ['Ausbilderin der Silbernen Wacht', 'Drillmaster of the Silver Watch'],
    role: 'trainer', dialog: 'dlg_edda', faction: 'order', voice: 0.85,
    look: { t: 'human', h: 1.76, skin: '#c99a80', hair: '#b8b4ae', hairStyle: 'bun', torso: ORDER.blue, legs: '#2a2a30', boots: '#1e1a18', gloves: '#3a3028', belt: '#5a4028', pauldrons: ORDER.silver, cape: ORDER.dark, trim: '#c8ccd4', weaponR: { kind: 'sword', c: '#c8ccd4' } },
    bark: [['Füße unter die Schultern!', 'Feet under your shoulders!'], ['Noch einmal. Langsamer.', 'Again. Slower.']],
  },
  {
    id: 'nils', name: ['Rekrut Nils', 'Recruit Nils'], role: 'citizen', dialog: 'dlg_nils', faction: 'order', voice: 1.15,
    look: { t: 'human', h: 1.72, skin: '#e0b896', hair: '#a8683a', hairStyle: 'short', torso: '#6a5038', legs: '#3a3028', boots: '#2a2018', belt: '#4a3020', weaponR: { kind: 'spear', c: '#8a7a60' } },
    bark: [['Ich hab gehört, du hast den Splitter.', 'I heard you have the splinter.'], ['Mir tut alles weh.', 'Everything hurts.']],
  },
  // --- Grauhafen ---------------------------------------------------------------------------
  {
    id: 'joram', name: ['Kommandant Joram Velt', 'Commander Joram Velt'], title: ['Wachthaus von Grauhafen', 'Watchhouse of Grauhafen'],
    role: 'quest', dialog: 'dlg_joram', faction: 'order', voice: 0.75,
    look: { t: 'human', h: 1.86, bulk: 1.1, skin: '#c08c70', hair: '#2a2420', torso: ORDER.blue, legs: '#24242c', boots: '#18161a', gloves: '#2a2a30', belt: '#3a2a1e', pauldrons: ORDER.silver, cape: '#1a2238', head: 'helm', headC: ORDER.silver, trim: '#d8dce4', weaponR: { kind: 'sword', c: '#d0d4dc' } },
    bark: [['Die Wacht hält. Noch.', 'The Watch holds. For now.']],
  },
  {
    id: 'aune', name: ['Schwester Aune', 'Sister Aune'], title: ['Mondpriesterin', 'Moon priestess'],
    role: 'quest', dialog: 'dlg_aune', faction: 'order', voice: 1.05,
    look: { t: 'human', h: 1.7, skin: '#e2c6b0', hair: '#e8e4dc', hairStyle: 'long', torso: '#d8d4cc', legs: '#a8a49c', boots: '#5a5048', robe: '#cfcac0', robeLen: 1, head: 'hood', headC: '#bcb8b0', trim: '#9ab4d8', weaponR: { kind: 'lantern', glow: '#bcd4ff' } },
    bark: [['Selume sieht dich.', 'Selume sees you.'], ['Licht ist geliehen.', 'Light is borrowed.']],
  },
  {
    id: 'orrin', name: ['Orrin', 'Orrin'], title: ['Schmied der Glutgilde', 'Smith of the Ember Guild'],
    role: 'smith', dialog: 'dlg_orrin', faction: 'guild', voice: 0.7,
    look: { t: 'human', h: 1.82, bulk: 1.3, skin: '#b07a5a', hair: '#3a2a20', hairStyle: 'bald', torso: '#5a3a24', legs: '#2e2620', boots: '#201a16', arms: '#b07a5a', gloves: '#3a2a20', belt: '#2a1a10', weaponR: { kind: 'hammer', c: '#6a6a70' } },
    bark: [['Gutes Eisen schweigt.', 'Good iron keeps quiet.'], ['Silber! Wer hat Silber?', 'Silver! Who has silver?']],
  },
  {
    id: 'bertine', name: ['Bertine', 'Bertine'], title: ['Händlerin am Markt', 'Market trader'],
    role: 'merchant', dialog: 'dlg_bertine', shop: 'shop_grauhafen', faction: 'guild', voice: 1.1,
    look: { t: 'human', h: 1.66, bulk: 1.1, skin: '#dcae90', hair: '#6a3a24', hairStyle: 'bun', torso: '#7a3a2a', legs: '#4a2a20', boots: '#2a1a14', robe: '#6a3024', robeLen: 0.9, head: 'hat', headC: '#4a3a2a', belt: '#c8a050' },
    bark: [['Tränke! Frisch und kaum verdünnt!', 'Potions! Fresh and barely watered!'], ['Asche im Brot? Nicht bei mir.', 'Ash in the bread? Not at my stall.']],
  },
  {
    id: 'ulmer', name: ['Faktor Ulmer', 'Factor Ulmer'], title: ['Vertreter der Glutgilde', 'Envoy of the Ember Guild'],
    role: 'quest', dialog: 'dlg_ulmer', faction: 'guild', voice: 0.95,
    look: { t: 'human', h: 1.74, bulk: 1.15, skin: '#e0b8a0', hair: '#1e1a18', hairStyle: 'short', torso: '#5a1a24', legs: '#2a1418', boots: '#1a1010', robe: '#4a1420', robeLen: 1, trim: '#d8b048', head: 'hat', headC: '#2a1418', belt: '#d8b048' },
    bark: [['Alles hat seinen Preis. Auch die Asche.', 'Everything has its price. Even ash.']],
  },
  {
    id: 'lene', name: ['Lene Marsch', 'Lene Marsch'], title: ['Witwe am Hafen', 'Widow at the harbour'],
    role: 'quest', dialog: 'dlg_lene', voice: 1.0,
    look: { t: 'human', h: 1.64, skin: '#d8b49c', hair: '#3a2a24', hairStyle: 'long', torso: '#1e1c22', legs: '#1a181c', boots: '#141214', robe: '#1e1c22', robeLen: 1, head: 'hood', headC: '#141218' },
    bark: [['Das Meer gibt nichts zurück.', 'The sea gives nothing back.']],
  },
  {
    id: 'gerrit', name: ['Gerrit', 'Gerrit'], title: ['Fischer', 'Fisherman'],
    role: 'quest', dialog: 'dlg_gerrit', voice: 0.9,
    look: { t: 'human', h: 1.78, skin: '#c4906c', hair: '#7a6a58', hairStyle: 'wild', torso: '#3a4a58', legs: '#2a3038', boots: '#3a2a20', head: 'hat', headC: '#5a5040', belt: '#5a4028', weaponR: { kind: 'spear', c: '#7a6a50' } },
    bark: [['Die Netze sind schwer. Und grau.', 'The nets are heavy. And grey.']],
  },
  {
    id: 'tobs', name: ['Der graue Tobs', 'Grey Tobs'], title: ['Von der Asche berührt', 'Touched by the ash'],
    role: 'quest', dialog: 'dlg_tobs', voice: 0.8,
    look: { t: 'human', h: 1.7, bulk: 0.85, skin: '#9c9a92', hair: '#7a7872', hairStyle: 'wild', torso: '#4a463e', legs: '#3a3630', boots: '#2a2622', eyes: '#c8d0d8' },
    bark: [['Wie hieß ich gleich…?', 'What was my name again…?'], ['Kalt. So kalt.', 'Cold. So cold.']],
  },
  {
    id: 'selm', name: ['Bruder Selm', 'Brother Selm'], title: ['Prediger', 'Preacher'],
    role: 'quest', dialog: 'dlg_selm', faction: 'court', voice: 0.95,
    look: { t: 'human', h: 1.8, bulk: 0.9, skin: '#d4b8a4', hair: '#c8c4bc', hairStyle: 'short', torso: '#8a8680', legs: '#5a5650', boots: '#2a2622', robe: '#7a7670', robeLen: 1, head: 'cowl', headC: '#6a6660', trim: '#b8b4ac' },
    bark: [['Die Asche ist kein Fluch. Sie ist ein Versprechen.', 'The ash is no curse. It is a promise.'], ['Hört, ihr Müden!', 'Hear me, you weary!']],
  },
  {
    id: 'pim', name: ['Pim', 'Pim'], title: ['Fischerjunge', 'Fisher boy'],
    role: 'quest', dialog: 'dlg_pim', voice: 1.45,
    look: { t: 'human', h: 1.2, bulk: 0.9, skin: '#e8c0a0', hair: '#c88848', hairStyle: 'wild', torso: '#5a6a3a', legs: '#4a3a2a', boots: '#3a2a1a' },
    bark: [['Hast du die Lichter gesehen?', 'Have you seen the lights?']],
  },
  {
    id: 'marta', name: ['Marta', 'Marta'], title: ['Pims Mutter', 'Pim\'s mother'],
    role: 'citizen', dialog: 'dlg_marta', voice: 1.05,
    look: { t: 'human', h: 1.66, skin: '#e0b898', hair: '#8a5a34', hairStyle: 'bun', torso: '#6a5a48', legs: '#4a3e34', boots: '#2a2018', robe: '#5a4a3a', robeLen: 0.95 },
    bark: [['Pim! Komm rein, es aschelt!', 'Pim! Come inside, it\'s ashing!']],
  },
  {
    id: 'wache_west', name: ['Torwache', 'Gate guard'], role: 'citizen', dialog: 'dlg_guard', faction: 'order', voice: 0.85,
    look: { t: 'human', h: 1.8, skin: '#c8987a', torso: ORDER.blue, legs: '#2a2a30', boots: '#1a1818', pauldrons: '#7a8290', head: 'helm', headC: '#7a8290', weaponR: { kind: 'spear', c: '#8a8a90' } },
    bark: [['Westtor. Zu den Sturmklippen.', 'West gate. To the Storm Cliffs.'], ['Halt die Augen offen da draußen.', 'Keep your eyes open out there.']],
  },
  {
    id: 'wache_sued', name: ['Torwache', 'Gate guard'], role: 'citizen', dialog: 'dlg_guard', faction: 'order', voice: 0.9,
    look: { t: 'human', h: 1.78, skin: '#a87458', torso: ORDER.blue, legs: '#2a2a30', boots: '#1a1818', pauldrons: '#7a8290', head: 'helm', headC: '#7a8290', weaponR: { kind: 'spear', c: '#8a8a90' } },
    bark: [['Südtor. Dahinter nur Moor.', 'South gate. Nothing past it but moor.']],
  },
  {
    id: 'wilke', name: ['Mutter Wilke', 'Mother Wilke'], role: 'citizen', dialog: 'dlg_wilke', voice: 1.2,
    look: { t: 'human', h: 1.56, bulk: 0.95, skin: '#d8b8a0', hair: '#e0dcd4', hairStyle: 'bun', torso: '#4a3a4a', legs: '#3a2e3a', boots: '#2a2020', robe: '#3e303e', robeLen: 1, head: 'hood', headC: '#3a2c38' },
    bark: [['Früher war der Mond weiß wie Milch.', 'The moon used to be white as milk.']],
  },
  // --- Sturmklippen ------------------------------------------------------------------------
  {
    id: 'ivo', name: ['Ivo', 'Ivo'], title: ['Leuchtturmwärter', 'Lighthouse keeper'],
    role: 'quest', dialog: 'dlg_ivo', voice: 0.8,
    look: { t: 'human', h: 1.74, skin: '#c4987a', hair: '#d0ccc4', hairStyle: 'wild', torso: '#3a4048', legs: '#2a2e34', boots: '#2a2018', head: 'hat', headC: '#2a2a2a', weaponR: { kind: 'lantern', glow: '#ffc070' } },
    bark: [['Das Licht brennt. Es muss brennen.', 'The light burns. It has to.']],
  },
  // --- Weidenmoor --------------------------------------------------------------------------
  {
    id: 'rauk', name: ['Muhme Rauk', 'Auntie Rauk'], title: ['Händlerin im Moor', 'Moor trader'],
    role: 'merchant', dialog: 'dlg_rauk', shop: 'shop_moor', faction: 'moor', voice: 0.9,
    look: { t: 'human', h: 1.6, bulk: 1.1, skin: '#b8906c', hair: '#5a5a48', hairStyle: 'wild', torso: '#4a5038', legs: '#3a3a2a', boots: '#2a2a1a', robe: '#3e4430', robeLen: 0.85, head: 'hood', headC: '#3a4028', cape: '#5a4a34' },
    bark: [['Städter. Hmpf.', 'Townsfolk. Hmph.'], ['Pelze, Kräuter, Pfeile. Kein Geschwätz.', 'Furs, herbs, arrows. No chatter.']],
  },
  {
    id: 'fenn', name: ['Der alte Fenn', 'Old Fenn'], title: ['Druide des Dornhains', 'Druid of the Thornholt'],
    role: 'quest', dialog: 'dlg_fenn', faction: 'moor', voice: 0.7,
    look: { t: 'human', h: 1.84, bulk: 0.9, skin: '#a8845c', hair: '#c8c8b0', hairStyle: 'long', torso: '#3a4a2a', legs: '#2e3a22', boots: '#2a2418', robe: '#34422a', robeLen: 1, head: 'horned', headC: '#8a7a5a', weaponR: { kind: 'staff', c: '#5a4a30', glow: '#9fe0a0' } },
    bark: [['Das Moor erinnert sich.', 'The moor remembers.']],
  },
  {
    id: 'mirela', name: ['Mirela', 'Mirela'], title: ['Mondhexe', 'Moon witch'],
    role: 'companion', dialog: 'dlg_mirela', faction: 'moor', voice: 1.0,
    look: { t: 'human', h: 1.72, skin: '#e6ccbc', hair: '#dcdce6', hairStyle: 'long', torso: '#24304c', legs: '#1c2236', boots: '#16161e', robe: '#24304c', robeLen: 1, cape: '#1a2238', trim: '#a8d0f0', eyes: '#a8d8ff', weaponR: { kind: 'staff', c: '#3a3a48', glow: '#a8dcff' } },
    bark: [['Du starrst. Hör auf.', 'You\'re staring. Stop.'], ['Kälte hält länger als Zorn.', 'Cold lasts longer than anger.']],
  },
  {
    id: 'pim_dog', name: ['Krümel', 'Crumb'], title: ['Pims Hund', 'Pim\'s dog'],
    role: 'quest', dialog: 'dlg_pim_dog', voice: 1.3, if: [{ quest: 'sq_pim', state: 'active' }, { unset: 'dog_found' }],
    look: { t: 'beast', rig: 'quad', size: 0.5, c: '#8a6a44', c2: '#5a4430', eyes: '#2a1a10' },
  },
  {
    id: 'wolf_cubs', name: ['Wolfswelpen', 'Wolf cubs'], role: 'quest', dialog: 'dlg_wolf_cubs', voice: 1.5,
    if: [{ quest: 'sq_wolves', state: 'active' }, { unset: 'cubs_decided' }],
    look: { t: 'beast', rig: 'quad', size: 0.45, c: '#4a4a52', c2: '#33333a', mane: '#2a2a30', eyes: '#ffd060' },
  },
  // --- Flüsterwald -------------------------------------------------------------------------
  {
    id: 'dornvater', name: ['Der Dornvater', 'The Thornfather'], title: ['Anführer der Dornenjünger', 'Leader of the Thorn Disciples'],
    role: 'quest', dialog: 'dlg_dornvater', faction: 'court', voice: 0.6,
    if: [{ quest: 'sq_preacher', state: 'active' }, { unset: 'cult_resolved' }],
    look: { t: 'human', h: 1.9, bulk: 1.1, skin: '#b4a090', torso: '#2a3424', legs: '#22281c', boots: '#1a1a14', robe: '#26301e', robeLen: 1, head: 'mask', headC: '#c8c0b0', spikes: '#4a5a30', cape: '#1e2418', eyes: '#c0ff80', eyeGlow: true, weaponR: { kind: 'scythe', c: '#5a5a50' } },
  },
  {
    id: 'ysolde', name: ['Ysolde', 'Ysolde'], title: ['Mirelas Schwester', 'Mirela\'s sister'],
    role: 'quest', dialog: 'dlg_ysolde', faction: 'moor', voice: 1.1,
    if: [{ flag: 'ysolde_free' }, { unset: 'ysolde_decided' }],
    look: { t: 'human', h: 1.66, skin: '#e8e6e2', hair: '#f0f0f4', hairStyle: 'long', torso: '#d4d2ce', legs: '#b8b6b2', boots: '#8a8884', robe: '#dcdad6', robeLen: 1, eyes: '#c8e8ff', eyeGlow: true, aura: '#d8e8f8' },
  },
  // --- Visionen ----------------------------------------------------------------------------
  {
    id: 'morvath', name: ['Morvath', 'Morvath'], title: ['Der Mondfresser', 'The Moon-Eater'],
    role: 'villain', faction: 'court', voice: 0.65, if: [{ flag: 'never_present' }],
    look: { t: 'human', h: 2.05, bulk: 0.85, skin: '#c8c0bc', torso: '#a8a49c', legs: '#6a6660', boots: '#2a2826', robe: '#b4b0a8', robeLen: 1.1, cape: '#8a8680', head: 'mask', headC: '#d4dcea', trim: '#e8ecf4', eyes: '#d8e8ff', eyeGlow: true, aura: '#b8c8e8' },
  },
];
