/** Kapitel 3 – Quests (4 Hauptquests, 6 Nebenquests, Vesnas Quest) */
import type { QuestDef } from '../../../core/story';
import { T } from '../ch2/kit';

export const QUESTS3: QuestDef[] = [
  // ------------------------------------------------------------------ Hauptquests
  {
    id: 'm3_arrival', ch: 3, main: true, where: 'lichtwacht', giver: 'l_hadris',
    name: T('Die letzte Festung', 'The Last Fortress'),
    desc: T('Lichtwacht hält noch. Ordensmeisterin Hadris ruft jeden, der eine Klinge halten kann.', 'Lichtwacht still holds. Grandmaster Hadris calls everyone who can hold a blade.'),
    stages: [{ text: T('Melde dich bei Ordensmeisterin Hadris.', 'Report to Grandmaster Hadris.'), goal: { flag: 'hadris_met' }, map: 'lichtwacht', x: 22, y: 20 }],
    reward: [{ xp: 200 }, { quest: 'm3_scar', to: 'active' }, { quest: 'm3_truth', to: 'active' }],
  },
  {
    id: 'm3_scar', ch: 3, main: true, where: 'lichtwacht', giver: 'l_hadris',
    name: T('Die Narbe', 'The Scar'),
    desc: T('Nördlich von Lichtwacht klafft der Krater der ersten Aschennacht. Kein Späher kam weiter als bis zum Aschenwall.', 'North of Lichtwacht gapes the crater of the first night of ash. No scout got further than the Ash Wall.'),
    stages: [
      { text: T('Erkunde die Narbe bis zum Aschenwall.', 'Explore the Scar as far as the Ash Wall.'), goal: { reach: 'narbe', x: 32, y: 44, r: 5 }, map: 'narbe', x: 32, y: 44 },
      { text: T('Besiege die Aschentitanen, die den Wall halten (2).', 'Defeat the ash titans holding the wall (2).'), goal: { kill: 'ash_titan', n: 2 }, map: 'narbe', x: 32, y: 36 },
      { text: T('Erreiche den Fuß des Mondturms.', 'Reach the foot of the Moon Tower.'), goal: { reach: 'narbe', x: 32, y: 8, r: 5 }, map: 'narbe', x: 32, y: 8 },
    ],
    reward: [{ xp: 600 }, { toast: T('Der Turm hat keine Tür, die du kennst. Vielleicht weiß Hadris mehr.', 'The tower has no door you know. Perhaps Hadris knows more.') }],
  },
  {
    id: 'm3_truth', ch: 3, main: true, where: 'sternenruinen', giver: 'l_hadris',
    name: T('Die Wahrheit des Zirkels', 'The Truth of the Circle'),
    desc: T('In den Sternenruinen liegt der Schlüssel zu Morvaths Turm – und vielleicht die Antwort, warum der Mond stirbt.', 'In the Star Ruins lies the key to Morvath’s tower – and perhaps the answer to why the moon is dying.'),
    stages: [
      { text: T('Suche in den Sternenruinen nach Spuren des Silbernen Zirkels.', 'Search the Star Ruins for traces of the Silver Circle.'), goal: { flag: 'circle_ghost_met' }, map: 'sternenruinen', x: 40, y: 40 },
      { text: T('Finde die Esse des Sternenschmieds im Nordosten.', 'Find the Star Smith’s forge in the north-east.'), goal: { reach: 'sternenruinen', x: 52, y: 13, r: 6 }, map: 'sternenruinen', x: 52, y: 13 },
      { text: T('Besiege den Sternenschmied.', 'Defeat the Star Smith.'), goal: { kill: 'star_smith' }, fx: [{ scene: 'sc3_star_smith' }, { fight: 'boss_star_smith' }], map: 'sternenruinen', x: 52, y: 12 },
      { text: T('Bring den Mondglasschlüssel zu Magister Calen.', 'Bring the moon-glass key to Magister Calen.'), goal: { flag: 'truth_known' }, fx: [{ give: 'q_moonglass_key' }, { toast: T('Ein Schlüssel aus Mondglas, warm wie eine Hand.', 'A key of moon-glass, warm as a hand.') }], map: 'sternenruinen', x: 40, y: 40 },
    ],
    reward: [{ xp: 700 }, { give: 'art_starforged' }, { unlock: 'orb:shadow' }, { scene: 'sc3_morvath' }],
  },
  {
    id: 'm3_bride', ch: 3, main: true, where: 'lichtwacht', giver: 'l_hadris',
    name: T('Die Mondbraut', 'The Moon Bride'),
    desc: T('Oben im Mondturm hält Morvaths Schwester das Tor zum Mond offen.', 'At the top of the Moon Tower, Morvath’s sister holds the gate to the moon open.'),
    stages: [
      { text: T('Betritt den Mondturm.', 'Enter the Moon Tower.'), goal: { reach: 'mondturm', x: 28, y: 54, r: 6 }, map: 'mondturm', x: 28, y: 54 },
      { text: T('Steig hinauf zur Krone des Turms.', 'Climb to the crown of the tower.'), goal: { reach: 'mondturm', x: 28, y: 16, r: 6 }, fx: [{ take: 'q_moonglass_key' }, { toast: T('Der Schlüssel zerfließt im Glas des Turms. Der Weg nach oben öffnet sich.', 'The key melts into the tower’s glass. The way up opens.') }], map: 'mondturm', x: 28, y: 16 },
      { text: T('Stelle dich der Mondbraut.', 'Face the Moon Bride.'), goal: { kill: 'moon_bride' }, fx: [{ scene: 'sc3_bride' }, { set: 'bride_mercy_ready' }, { fight: 'boss_bride' }], map: 'mondturm', x: 28, y: 10 },
      { text: T('Öffne das Tor zum Mond.', 'Open the gate to the moon.'), goal: { flag: 'throne_open' }, fx: [{ scene: 'sc3_after_bride' }], map: 'mondturm', x: 28, y: 11 },
    ],
    reward: [{ xp: 1200 }, { quest: 'm4_throne', to: 'active' }],
  },
  // ------------------------------------------------------------------ Vesna
  {
    id: 'c_vesna', ch: 3, main: false, companion: 'vesna', giver: 'vesna', where: 'aschenwueste',
    name: T('Asche im Blut', 'Ash in the Blood'),
    desc: T('In der Aschenwüste soll eine Quelle liegen, die heilt – oder vollendet. Vesna will sie finden.', 'In the Ash Desert lies a spring said to heal – or to complete. Vesna wants to find it.'),
    stages: [
      { text: T('Jage die Dünenschleicher, die den Weg zur Quelle bewachen (4).', 'Hunt the dune stalkers guarding the way to the spring (4).'), goal: { kill: 'dune_stalker', n: 4 }, map: 'aschenwueste', x: 40, y: 22 },
      { text: T('Finde die Aschenquelle im Nordwesten der Wüste.', 'Find the ash spring in the north-west of the desert.'), goal: { reach: 'aschenwueste', x: 16, y: 14, r: 5 }, map: 'aschenwueste', x: 16, y: 14 },
      { text: T('Besiege den Aschenreiter.', 'Defeat the Ash Rider.'), goal: { kill: 'ash_rider' }, fx: [{ scene: 'sc3_ash_rider' }, { fight: 'boss_ash_rider' }], map: 'aschenwueste', x: 14, y: 12 },
      { text: T('Sprich mit Vesna an der Quelle.', 'Talk to Vesna at the spring.'), goal: { flag: 'vesna_chose' }, map: 'aschenwueste', x: 16, y: 14 },
    ],
    reward: [{ xp: 600 }, { unlock: 'ammo:thunder' }, { toast: T('Vesna zeigt dir, wie man Donnerpfeile wickelt.', 'Vesna shows you how to bind thunder arrows.') }],
  },
  // ------------------------------------------------------------------ Nebenquests
  {
    id: 's3_refugees', ch: 3, main: false, giver: 'l_refugee', where: 'lichtwacht',
    name: T('Brot für die Geflohenen', 'Bread for the Refugees'),
    desc: T('Vor den Toren von Lichtwacht hungern die Geflohenen, während der Zeugmeister Korn zählt.', 'Before the gates of Lichtwacht the refugees starve while the quartermaster counts grain.'),
    stages: [
      { text: T('Sprich mit Zeugmeister Ortwin über die Speicher.', 'Speak with Quartermaster Ortwin about the stores.'), goal: { flag: 'bread_decided' }, map: 'lichtwacht', x: 41, y: 20 },
      { text: T('Berichte Mara, was du erreicht hast.', 'Tell Mara what you achieved.'), goal: { flag: 'bread_told' }, map: 'lichtwacht', x: 12, y: 38 },
    ],
    reward: [{ xp: 300 }, { unlock: 'ammo:venom' }],
  },
  {
    id: 's3_deserter', ch: 3, main: false, giver: 'l_deserter', where: 'lichtwacht',
    name: T('Der Deserteur am Galgen', 'The Deserter at the Gallows'),
    desc: T('Jaro lief am Aschenwall davon und rettete dabei vier Leben. Morgen soll er hängen.', 'Jaro ran at the Ash Wall and saved four lives doing so. Tomorrow he is to hang.'),
    stages: [
      { text: T('Hör dir Jaros Geschichte an.', 'Hear Jaro’s story.'), goal: { flag: 'deserter_heard' }, map: 'lichtwacht', x: 24, y: 43 },
      { text: T('Sprich mit Ordensmeisterin Hadris über Jaros Urteil.', 'Speak with Grandmaster Hadris about Jaro’s sentence.'), goal: { flag: 'deserter_decided' }, map: 'lichtwacht', x: 22, y: 20 },
    ],
    reward: [{ xp: 250 }, { unlock: 'summon:gravehand' }],
  },
  {
    id: 's3_star_map', ch: 3, main: false, giver: 'l_scholar', where: 'lichtwacht',
    name: T('Die Sterntafeln', 'The Star Plates'),
    desc: T('Magistra Iven will berechnen, was in der Nacht geschah, als der Zirkel den Mond band.', 'Magistra Iven wants to calculate what happened on the night the Circle bound the moon.'),
    stages: [
      { text: T('Nimm den Sternensehern in den Ruinen ihre Tafeln ab (3).', 'Take the star plates from the star seers in the ruins (3).'), goal: { kill: 'star_seer', n: 3 }, map: 'sternenruinen', x: 44, y: 28 },
      { text: T('Bring die Sterntafeln zu Magistra Iven.', 'Bring the star plates to Magistra Iven.'), goal: { flag: 'starmap_done' }, fx: [{ give: 'q_star_plates' }], map: 'lichtwacht', x: 12, y: 20 },
    ],
    reward: [{ xp: 400 }, { unlock: 'orb:wind' }, { give: 'art_moon_ring' }],
  },
  {
    id: 's3_pilgrims', ch: 3, main: false, giver: 'a_prophet', where: 'aschenwueste',
    name: T('Pilger der Asche', 'Pilgrims of the Ash'),
    desc: T('Ein Prediger führt Geflohene in die Wüste, um sie dem Mondfresser zu weihen.', 'A preacher leads refugees into the desert to consecrate them to the Moon-Eater.'),
    stages: [
      { text: T('Sprich mit dem Ascheprediger im Pilgerlager.', 'Speak with the ash preacher in the pilgrim camp.'), goal: { flag: 'prophet_met' }, map: 'aschenwueste', x: 30, y: 44 },
      { text: T('Stell die Finsternispriester, die das Wasser „segnen“ (2).', 'Confront the eclipse priests who “bless” the water (2).'), goal: { kill: 'eclipse_priest', n: 2 }, map: 'aschenwueste', x: 22, y: 48 },
      { text: T('Entscheide mit Hennek über das Schicksal der Pilger.', 'Decide the pilgrims’ fate with Hennek.'), goal: { flag: 'pilgrims_decided' }, map: 'aschenwueste', x: 30, y: 44 },
    ],
    reward: [{ xp: 450 }, { unlock: 'orb:poison' }],
  },
  {
    id: 's3_mirror', ch: 3, main: false, giver: 'sr_penitent', where: 'sternenruinen',
    name: T('Das Spiegelgelübde', 'The Mirror Vow'),
    desc: T('Die Brüder der Ritterin Brisa bewachen die Stadt des Zirkels noch immer – und töten jeden, der kommt.', 'Dame Brisa’s brothers still guard the city of the Circle – and kill everyone who comes.'),
    stages: [
      { text: T('Erlöse die Spiegelritter in den Ruinen (3).', 'Release the mirror knights in the ruins (3).'), goal: { kill: 'mirror_knight', n: 3 }, map: 'sternenruinen', x: 36, y: 16 },
      { text: T('Kehre zu Ritterin Brisa zurück.', 'Return to Dame Brisa.'), goal: { flag: 'mirror_done' }, map: 'sternenruinen', x: 20, y: 44 },
    ],
    reward: [{ xp: 450 }, { unlock: 'summon:mirror' }, { give: 'art_silverstring' }],
  },
  {
    id: 's3_last_letter', ch: 3, main: false, giver: 'l_oldman', where: 'lichtwacht',
    name: T('Der letzte Brief', 'The Last Letter'),
    desc: T('Ein alter Lotse sah Tarens Mutter vor sieben Jahren in die Narbe gehen.', 'An old harbour pilot saw Taren’s mother walk into the Scar seven years ago.'),
    stages: [
      { text: T('Suche im Westen der Narbe, wo die Splitter liegen.', 'Search the west of the Scar, where the shards lie.'), goal: { reach: 'narbe', x: 16, y: 30, r: 4 }, map: 'narbe', x: 16, y: 30 },
      { text: T('Sprich mit dem Echo.', 'Speak with the echo.'), goal: { flag: 'mother_found' }, map: 'narbe', x: 16, y: 30 },
    ],
    reward: [{ xp: 400 }, { unlock: 'form:spirit' }, { toast: T('Etwas von ihr bleibt in dir: die Gestalt des Mondgeists.', 'Something of her stays within you: the form of the moon spirit.') }],
  },
];
