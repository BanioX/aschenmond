/** Kapitel 1: Haupt-, Neben- und Begleiterquests. Stufen-Wirkungen (fx) greifen, wenn die Stufe beginnt. */
import type { QuestDef } from '../../../core/story';

export const QUESTS_CH1: QuestDef[] = [
  // ===================================== Hauptquests =========================================
  {
    id: 'mq_arrival', ch: 1, main: true, giver: 'edda', where: 'grauhafen_yard',
    name: ['Die Prüfung', 'The Trial'],
    desc: ['Hauptfrau Edda will sehen, ob der Splitter in deiner Hand mehr ist als ein Gerücht.', 'Captain Edda wants to see whether the splinter in your hand is more than a rumour.'],
    stages: [
      { text: ['Sprich mit Hauptfrau Edda im Übungshof.', 'Speak with Captain Edda in the training yard.'], goal: { flag: 'met_edda' }, map: 'grauhafen_yard', x: 15, y: 14 },
      { text: ['Lerne die acht Künste an den Übungspuppen.', 'Learn the eight arts on the training dummies.'], goal: { flag: 'yard_done' }, map: 'grauhafen_yard', x: 15, y: 10 },
      { text: ['Melde dich bei Edda.', 'Report to Edda.'], goal: { flag: 'edda_done' }, map: 'grauhafen_yard', x: 15, y: 14 },
    ],
    reward: [{ xp: 100 }, { give: 'potion_hp', n: 3 }, { give: 'art_edda_medal' }, { codex: 'lore_order' }, { quest: 'mq_ash' }],
  },
  {
    id: 'mq_ash', ch: 1, main: true, giver: 'joram', where: 'grauhafen',
    name: ['Asche über Grauhafen', 'Ash over Grauhafen'],
    desc: ['Seit drei Nächten fällt die Asche dichter. An den Klippen steigen die Ertrunkenen aus dem Meer.', 'For three nights the ash has fallen thicker. At the cliffs the drowned climb out of the sea.'],
    stages: [
      { text: ['Melde dich bei Kommandant Joram im Wachthaus.', 'Report to Commander Joram at the watchhouse.'], goal: { flag: 'joram_briefed' }, map: 'grauhafen', x: 52, y: 30 },
      { text: ['Sprich mit Ivo, dem Leuchtturmwärter auf den Sturmklippen.', 'Speak with Ivo, the lighthouse keeper on the Storm Cliffs.'], goal: { flag: 'ivo_told' }, map: 'sturmklippen', x: 60, y: 11 },
      { text: ['Erschlage sechs Ertrunkene an den Klippen.', 'Slay six of the drowned on the cliffs.'], goal: { kill: 'drowned', n: 6 }, map: 'sturmklippen', x: 45, y: 40 },
      { text: ['Berichte Kommandant Joram, was an der Küste geschieht.', 'Tell Commander Joram what is happening on the coast.'], goal: { flag: 'ash_reported' }, map: 'grauhafen', x: 52, y: 30 },
    ],
    reward: [{ xp: 220 }, { gold: 60 }, { give: 'potion_hp', n: 2 }, { unlock: 'ammo:silver' }, { rep: 'order', v: 1 }, { quest: 'mq_bell' }],
  },
  {
    id: 'mq_bell', ch: 1, main: true, giver: 'joram', where: 'grauhafen',
    name: ['Das Läuten unter dem Meer', 'The Tolling beneath the Sea'],
    desc: ['Unter den Wellen läutet eine Glocke, und mit jedem Schlag stehen mehr Tote auf. Jemand muss wissen, wie man zu ihr gelangt.', 'Beneath the waves a bell is tolling, and with every stroke more dead rise. Someone must know how to reach it.'],
    stages: [
      { text: ['Schwester Aune im Mondtempel weiß von den Glocken der Abtei.', 'Sister Aune in the moon temple knows of the abbey bells.'], goal: { flag: 'aune_bell_told' }, map: 'grauhafen', x: 24, y: 30 },
      { text: ['Finde die Mondhexe im Weidenmoor. Der Steg ins innere Moor liegt im Süden.', 'Find the moon witch in the Willowmoor. The walkway into the inner moor lies to the south.'], goal: { reach: 'weidenmoor', x: 52, y: 53, r: 5 }, map: 'weidenmoor', x: 52, y: 53 },
      { text: ['Der Fährmann ohne Gesicht versperrt den Steg. Besiege ihn.', 'The Faceless Ferryman bars the walkway. Defeat him.'], goal: { kill: 'ferryman' }, fx: [{ scene: 'ch1_ferryman' }, { fight: 'ev_ferryman' }], map: 'weidenmoor', x: 52, y: 55 },
      { text: ['Sprich mit der Mondhexe hinter dem Steg.', 'Speak with the moon witch beyond the walkway.'], goal: { flag: 'mirela_met' }, fx: [{ give: 'art_ferry_cloak' }, { codex: 'lore_ferryman' }], map: 'weidenmoor', x: 52, y: 72 },
      { text: ['Bring Mirela zum Gezeitentor an den Sturmklippen.', 'Bring Mirela to the Tide Gate on the Storm Cliffs.'], goal: { reach: 'sturmklippen', x: 14, y: 58, r: 4 }, map: 'sturmklippen', x: 14, y: 58 },
    ],
    reward: [{ xp: 350 }, { set: 'sea_gate_open' }, { scene: 'ch1_seagate' }, { quest: 'mq_bellmother' }],
  },
  {
    id: 'mq_bellmother', ch: 1, main: true, giver: 'mirela', where: 'abtei',
    name: ['Die Glockenmutter', 'The Bell Mother'],
    desc: ['Das Gezeitentor ist offen. Unten in der Versunkenen Abtei läutet die Glockenmutter für den Mondfresser.', 'The Tide Gate stands open. Down in the Sunken Abbey the Bell Mother tolls for the Moon-Eater.'],
    stages: [
      { text: ['Steig durch das Gezeitentor hinab in die Versunkene Abtei.', 'Descend through the Tide Gate into the Sunken Abbey.'], goal: { reach: 'abtei', x: 8, y: 72, r: 6 }, map: 'sturmklippen', x: 9, y: 64 },
      { text: ['Folge dem Läuten bis zum Glockenstuhl.', 'Follow the tolling to the bell tower.'], goal: { reach: 'abtei', x: 64, y: 14, r: 6 }, map: 'abtei', x: 64, y: 14 },
      { text: ['Bring die Glockenmutter zum Schweigen.', 'Silence the Bell Mother.'], goal: { kill: 'bell_mother' }, fx: [{ scene: 'ch1_boss' }, { fight: 'ev_bell_mother' }], map: 'abtei', x: 64, y: 12 },
      { text: ['Kehre zu Kommandant Joram nach Grauhafen zurück.', 'Return to Commander Joram in Grauhafen.'], goal: { flag: 'ch1_reported' }, fx: [{ give: 'art_bellrune' }, { set: 'bell_silenced' }, { codex: 'lore_bell_mother' }], map: 'grauhafen', x: 52, y: 30 },
    ],
    reward: [{ xp: 600 }, { gold: 150 }, { rep: 'order', v: 2 }, { ch: 2 }],
  },
  // ===================================== Nebenquests =========================================
  {
    id: 'sq_widow', ch: 1, main: false, giver: 'lene', where: 'grauhafen',
    name: ['Lenes Laterne', 'Lene\'s Lantern'],
    desc: ['Lenes Mann Bram ging mit der „Möwe“ an den Klippen unter. Sie will, dass seine Laterne dort brennt.', 'Lene\'s husband Bram went down with the "Gull" at the cliffs. She wants his lantern to burn there.'],
    stages: [
      { text: ['Stell Brams Laterne am Wrack der „Möwe“ an den Sturmklippen auf.', 'Set Bram\'s lantern at the wreck of the "Gull" on the Storm Cliffs.'], goal: { reach: 'sturmklippen', x: 30, y: 22, r: 4 }, map: 'sturmklippen', x: 30, y: 22 },
      { text: ['Am Wrack lag Brams Ring – und nasse Fußspuren führten aus dem Meer. Bring Lene den Ring.', 'Bram\'s ring lay at the wreck – and wet footprints led out of the sea. Bring Lene the ring.'], goal: { flag: 'widow_told' }, fx: [{ take: 'q_bram_lantern' }, { give: 'q_bram_ring' }, { toast: ['Brams Ring gefunden', 'Found Bram\'s ring'] }], map: 'grauhafen', x: 31, y: 13 },
    ],
    reward: [{ xp: 120 }],
  },
  {
    id: 'sq_tobs', ch: 1, main: false, giver: 'tobs', where: 'grauhafen',
    name: ['Der graue Tobs', 'Grey Tobs'],
    desc: ['Die Aschenfäule nimmt Tobs Stück für Stück. Er weiß seinen Namen nur noch an guten Tagen.', 'The ashrot takes Tobs piece by piece. He only remembers his name on good days.'],
    stages: [
      { text: ['Frag Schwester Aune, ob es ein Mittel gegen die Aschenfäule gibt.', 'Ask Sister Aune whether there is a remedy for the ashrot.'], goal: { flag: 'tobs_asked_aune' }, map: 'grauhafen', x: 24, y: 30 },
      { text: ['Bring Aune zwei Silber und zwei Knochen für eine Mondsalbe.', 'Bring Aune two silver and two bones for a moon salve.'], goal: { item: 'q_moon_salve' }, map: 'grauhafen', x: 24, y: 30 },
      { text: ['Bring Tobs die Mondsalbe.', 'Bring Tobs the moon salve.'], goal: { flag: 'tobs_done' }, map: 'grauhafen', x: 33, y: 36 },
    ],
    reward: [{ xp: 110 }],
  },
  {
    id: 'sq_preacher', ch: 1, main: false, giver: 'selm', where: 'grauhafen',
    name: ['Die süße Asche', 'The Sweet Ash'],
    desc: ['Bruder Selm predigt auf dem Markt, die Asche sei ein Versprechen. Er lädt Zuhörer in den Flüsterwald ein.', 'Brother Selm preaches in the market that the ash is a promise. He invites listeners into the Whisperwood.'],
    stages: [
      { text: ['Geh zur Dornenlichtung im Norden des Flüsterwalds.', 'Go to the thorn clearing in the north of the Whisperwood.'], goal: { reach: 'fluesterwald', x: 30, y: 16, r: 5 }, map: 'fluesterwald', x: 30, y: 16 },
      { text: ['Sprich mit dem Dornvater.', 'Speak with the Thornfather.'], goal: { flag: 'cult_resolved' }, map: 'fluesterwald', x: 30, y: 14 },
      { text: ['Entscheide, was mit Bruder Selm geschieht: Melde ihn Joram oder stell ihn selbst zur Rede.', 'Decide Brother Selm\'s fate: report him to Joram or confront him yourself.'], goal: { flag: 'selm_done' }, map: 'grauhafen', x: 31, y: 41 },
    ],
    reward: [{ xp: 200 }, { codex: 'lore_court' }],
  },
  {
    id: 'sq_pim', ch: 1, main: false, giver: 'pim', where: 'grauhafen',
    name: ['Lichter im Moor', 'Lights in the Moor'],
    desc: ['Pims Hund Krümel ist den Lichtern ins Weidenmoor nachgelaufen.', 'Pim\'s dog Crumb ran after the lights into the Willowmoor.'],
    stages: [
      { text: ['Such Krümel im Osten des Weidenmoors, wo die Irrflammen tanzen.', 'Look for Crumb in the east of the Willowmoor, where the will-o\'-flames dance.'], goal: { flag: 'dog_found' }, map: 'weidenmoor', x: 82, y: 70 },
      { text: ['Bring Pim die gute Nachricht.', 'Bring Pim the good news.'], goal: { flag: 'pim_done' }, map: 'grauhafen', x: 33, y: 45 },
    ],
    reward: [{ xp: 90 }, { gold: 20 }, { give: 'potion_hp' }],
  },
  {
    id: 'sq_silver', ch: 1, main: false, giver: 'orrin', where: 'grauhafen',
    name: ['Silber für die Wacht', 'Silver for the Watch'],
    desc: ['Orrin soll Turmschilde für die Wacht schmieden, doch ihm fehlt Silber. Faktor Ulmer zahlt für Silber das Doppelte.', 'Orrin is to forge tower shields for the Watch, but he lacks silver. Factor Ulmer pays double for silver.'],
    stages: [
      { text: ['Sammle drei Silber. Es liegt in Wracks, Truhen und bei manchen Gegnern.', 'Gather three silver. It is found in wrecks, chests and on some foes.'], goal: { item: 'silver', n: 3 } },
      { text: ['Bring das Silber Orrin – oder verkauf es Faktor Ulmer.', 'Bring the silver to Orrin – or sell it to Factor Ulmer.'], goal: { flag: 'silver_done' }, map: 'grauhafen', x: 42, y: 28 },
    ],
    reward: [{ xp: 120 }],
  },
  {
    id: 'sq_crabs', ch: 1, main: false, giver: 'gerrit', where: 'grauhafen',
    name: ['Der stumme Fang', 'The Silent Catch'],
    desc: ['Wrackkrebse zerschneiden Gerrits Netze, und was er noch fängt, ist grau.', 'Wreck crabs shred Gerrit\'s nets, and what he still catches is grey.'],
    stages: [
      { text: ['Erschlage fünf Wrackkrebse an den Sturmklippen.', 'Slay five wreck crabs on the Storm Cliffs.'], goal: { kill: 'wreck_crab', n: 5 }, map: 'sturmklippen', x: 45, y: 35 },
      { text: ['Sag Gerrit Bescheid.', 'Tell Gerrit.'], goal: { flag: 'crabs_done' }, map: 'grauhafen', x: 33, y: 10 },
    ],
    reward: [{ xp: 110 }, { unlock: 'ammo:net' }, { give: 'potion_sta', n: 2 }],
  },
  {
    id: 'sq_wolves', ch: 1, main: false, giver: 'rauk', where: 'weidenmoor',
    name: ['Das Rudel vom Schwarzwasser', 'The Blackwater Pack'],
    desc: ['Moorwölfe reißen Rauks Ziegen. Sie will, dass das aufhört – wie, ist ihr gleich.', 'Moor wolves are killing Rauk\'s goats. She wants it to stop – how, she does not care.'],
    stages: [
      { text: ['Erlege sechs Moorwölfe im Westen des Moores.', 'Kill six moor wolves in the west of the moor.'], goal: { kill: 'moor_wolf', n: 6 }, map: 'weidenmoor', x: 28, y: 52 },
      { text: ['Finde den Bau des Rudels im Westmoor.', 'Find the pack\'s den in the western moor.'], goal: { flag: 'cubs_decided' }, map: 'weidenmoor', x: 20, y: 60 },
      { text: ['Kehre zu Muhme Rauk zurück.', 'Return to Auntie Rauk.'], goal: { flag: 'wolves_done' }, map: 'weidenmoor', x: 36, y: 20 },
    ],
    reward: [{ xp: 150 }],
  },
  {
    id: 'sq_wisps', ch: 1, main: false, giver: 'fenn', where: 'weidenmoor',
    name: ['Gebundenes Licht', 'Bound Light'],
    desc: ['Dornenjünger haben Irrlichter in eine Laterne gesperrt, um ihr Licht zu trinken.', 'Thorn Disciples have trapped wisps in a lantern to drink their light.'],
    stages: [
      { text: ['Hol die Laterne aus dem Dornenschrein im Südwesten des Moores.', 'Take the lantern from the thorn shrine in the south-west of the moor.'], goal: { item: 'q_wisp_lantern' }, map: 'weidenmoor', x: 16, y: 81 },
      { text: ['Bring Fenn die Laterne – oder jemandem, der dafür bezahlt.', 'Bring Fenn the lantern – or someone who will pay for it.'], goal: { flag: 'wisps_done' }, map: 'weidenmoor', x: 72, y: 28 },
    ],
    reward: [{ xp: 160 }],
  },
  {
    id: 'sq_book', ch: 1, main: false, giver: 'aune', where: 'grauhafen',
    name: ['Die Chronik der Glockenschwestern', 'Chronicle of the Bell Sisters'],
    desc: ['Die Chronik der Versunkenen Abtei wurde zerrissen. Aune glaubt, darin stehe, warum die Abtei sank.', 'The chronicle of the Sunken Abbey was torn apart. Aune believes it tells why the abbey sank.'],
    stages: [
      { text: ['Finde drei Seiten der Chronik: an den Klippen, im Wald, im Moor oder in der Abtei.', 'Find three pages of the chronicle: on the cliffs, in the wood, in the moor or in the abbey.'], goal: { item: 'q_abbey_page', n: 3 } },
      { text: ['Bring Aune die Seiten.', 'Bring Aune the pages.'], goal: { flag: 'book_done' }, map: 'grauhafen', x: 24, y: 30 },
    ],
    reward: [{ xp: 200 }, { give: 'art_abbey_door' }, { codex: 'lore_abbey_chronicle' }, { rep: 'order', v: 1 }],
  },
  // ===================================== Begleiterin =========================================
  {
    id: 'cq_mirela', ch: 1, main: false, giver: 'mirela', where: 'weidenmoor', companion: 'mirela',
    name: ['Die Schwester im Eis', 'The Sister in the Ice'],
    desc: ['Mirelas Schwester Ysolde verschwand im Flüsterwald, wo Schwester Kalk Menschen in Kalk und Frost einschließt.', 'Mirela\'s sister Ysolde vanished in the Whisperwood, where Sister Lime seals people in lime and frost.'],
    stages: [
      { text: ['Geh mit Mirela zur Kalkgrube im Nordosten des Flüsterwalds.', 'Go with Mirela to the lime pit in the north-east of the Whisperwood.'], goal: { reach: 'fluesterwald', x: 81, y: 21, r: 5 }, map: 'fluesterwald', x: 81, y: 21 },
      { text: ['Besiege Schwester Kalk.', 'Defeat Sister Lime.'], goal: { kill: 'sister_lime' }, fx: [{ scene: 'ch1_sister' }, { fight: 'ev_sister_lime' }], map: 'fluesterwald', x: 80, y: 20 },
      { text: ['Sprich mit Ysolde.', 'Speak with Ysolde.'], goal: { flag: 'ysolde_decided' }, fx: [{ set: 'ysolde_free' }, { codex: 'lore_sister_lime' }], map: 'fluesterwald', x: 83, y: 19 },
    ],
    reward: [{ xp: 320 }],
  },
];
