/** Kapitel 2 – Quests (4 Hauptquests, 6 Nebenquests, Brannocs Quest) */
import type { QuestDef } from '../../../core/story';
import { T } from './kit';

export const QUESTS2: QuestDef[] = [
  // ------------------------------------------------------------------ Hauptquests
  {
    id: 'm2_arrival', ch: 2, main: true, where: 'hohenast', giver: 'h_guard',
    name: T('Am Fuß der Berge', 'At the Foot of the Mountains'),
    desc: T('Hohenast, die Bergstadt vor dem Frostpass. Hier entscheidet sich, ob der Weg nach Osten offen ist.', 'Hohenast, the mountain town before the Frost Pass. Here it is decided whether the road east is open.'),
    stages: [
      { text: T('Melde dich bei der Torwache von Hohenast.', 'Report to the gate guard of Hohenast.'), goal: { flag: 'h_reported' }, map: 'hohenast', x: 25, y: 40 },
      { text: T('Sprich mit Hauptmann Haller im Söldnerlager.', 'Speak with Captain Haller in the mercenary camp.'), goal: { flag: 'h_captain_met' }, map: 'hohenast', x: 42, y: 29 },
    ],
    reward: [{ xp: 150 }, { gold: 40 }, { quest: 'm2_pass', to: 'active' }],
  },
  {
    id: 'm2_pass', ch: 2, main: true, where: 'hohenast', giver: 'h_captain',
    name: T('Der Pass', 'The Pass'),
    desc: T('Der Frostpass ist der einzige Weg zum Schweigenden Kloster. Nur einer kennt ihn wirklich: der Deserteur Brannoc.', 'The Frost Pass is the only road to the Silent Monastery. Only one man truly knows it: the deserter Brannoc.'),
    stages: [
      { text: T('Finde Brannoc in der Schenke „Kalter Herd“ und überrede ihn mitzukommen.', 'Find Brannoc in the “Cold Hearth” tavern and convince him to come along.'), goal: { flag: 'brannoc_met' }, map: 'hohenast', x: 42, y: 38 },
      { text: T('Überquere den Frostpass.', 'Cross the Frost Pass.'), goal: { reach: 'frostpass', x: 24, y: 7, r: 5 }, map: 'frostpass', x: 24, y: 7 },
      { text: T('Erreiche das Schweigende Kloster.', 'Reach the Silent Monastery.'), goal: { reach: 'kloster', x: 30, y: 52, r: 6 }, map: 'kloster', x: 30, y: 52 },
    ],
    reward: [{ xp: 350 }, { unlock: 'orb:storm' }, { toast: T('Der Sturm auf dem Pass hat dich etwas gelehrt: Sturmkugeln.', 'The storm on the pass taught you something: storm orbs.') }, { quest: 'm2_shepherd', to: 'active' }],
  },
  {
    id: 'm2_archive', ch: 2, main: true, where: 'hohenast', giver: 'h_keeper',
    name: T('Das Archiv der Stillen', 'The Archive of the Silent'),
    desc: T('Unter dem Kloster liegen die Schriften des Silbernen Zirkels. Morvath will sie. Die Stillen wollen sie verbergen. Und du?', 'Beneath the monastery lie the scriptures of the Silver Circle. Morvath wants them. The Silent want them hidden. And you?'),
    stages: [
      { text: T('Suche die Salzwitwe in der Tiefe der Salzminen.', 'Seek the Salt Widow in the depths of the salt mines.'), goal: { reach: 'salzminen', x: 44, y: 44, r: 7 }, map: 'salzminen', x: 44, y: 44 },
      { text: T('Besiege die Salzwitwe und nimm ihr das Schweigesiegel ab.', 'Defeat the Salt Widow and take the Seal of Silence from her.'), goal: { kill: 'salt_widow' }, fx: [{ scene: 'sc2_salt_widow' }, { fight: 'boss_salt_widow' }], map: 'salzminen', x: 46, y: 46 },
      { text: T('Bring das Siegel zu Vater Ambros ins Archiv des Klosters.', 'Bring the seal to Father Ambros in the monastery archive.'), goal: { flag: 'archive_found' }, fx: [{ give: 'q_silence_seal' }, { toast: T('Das Schweigesiegel ist kalt wie Schnee.', 'The Seal of Silence is cold as snow.') }], map: 'kloster', x: 11, y: 30 },
      { text: T('Entscheide, was mit dem Archiv geschieht.', 'Decide what becomes of the archive.'), goal: { flag: 'archive_decided' }, map: 'kloster', x: 11, y: 30 },
    ],
    reward: [{ xp: 450 }, { give: 'art_silent_robe' }, { unlock: 'summon:ward' }, { codex: 'l2_archive' }],
  },
  {
    id: 'm2_shepherd', ch: 2, main: true, where: 'kloster',
    name: T('Der Eisenhirte', 'The Iron Shepherd'),
    desc: T('Im Kloster läuten Herdenglocken. Der Eisenhirte treibt seine Knechte – und einst war er ein Freund.', 'Herd bells ring in the monastery. The Iron Shepherd drives his thralls – and once he was a friend.'),
    stages: [
      { text: T('Folge dem Läuten der Herdenglocken in die Tiefe des Klosters.', 'Follow the ringing of the herd bells into the depths of the monastery.'), goal: { reach: 'kloster', x: 30, y: 14, r: 6 }, map: 'kloster', x: 30, y: 14 },
      { text: T('Stelle dich dem Eisenhirten.', 'Face the Iron Shepherd.'), goal: { kill: 'iron_shepherd' }, fx: [{ scene: 'sc2_shepherd' }, { fight: 'boss_shepherd' }], map: 'kloster', x: 30, y: 8 },
      { text: T('Kehre nach Hohenast zurück und berichte Hauptmann Haller.', 'Return to Hohenast and report to Captain Haller.'), goal: { flag: 'shepherd_reported' }, fx: [{ set: 'shepherd_fate' }, { scene: 'sc2_after_shepherd' }], map: 'hohenast', x: 42, y: 29 },
    ],
    reward: [{ xp: 900 }, { give: 'art_shepherd_ward' }, { unlock: 'form:golem' }, { scene: 'sc2_end' }, { ch: 3 }, { goto: 'lichtwacht', spawn: 'south' }],
  },
  // ------------------------------------------------------------------ Brannoc
  {
    id: 'c_brannoc', ch: 2, main: false, companion: 'brannoc', giver: 'brannoc', where: 'hohenast',
    name: T('Der Hirte und sein Hund', 'The Shepherd and His Dog'),
    desc: T('Brannoc will seinen alten Freund Corvin nicht töten, sondern erlösen. Ein geschnitzter Pfiff könnte ihn erreichen.', 'Brannoc does not want to kill his old friend Corvin but to free him. A carved whistle might reach him.'),
    stages: [
      { text: T('Grab im alten Wachtlager auf den Rabenhöhen unter dem Banner nach dem Hirschhornpfiff.', 'Dig for the antler whistle under the banner in the old Watch camp on the Raven Heights.'), goal: { reach: 'rabenhoehen', x: 40, y: 12, r: 4 }, map: 'rabenhoehen', x: 40, y: 12 },
      { text: T('Sprich mit Brannoc über den Pfiff.', 'Talk to Brannoc about the whistle.'), goal: { flag: 'brannoc_whistle' }, fx: [{ give: 'q_shepherd_whistle' }, { toast: T('Ein kleiner Pfiff aus Hirschhorn, voller Kerben.', 'A small antler whistle, full of notches.') }] },
      { text: T('Stelle dich dem Eisenhirten. Wenn er wankt, blase den Pfiff.', 'Face the Iron Shepherd. When he staggers, blow the whistle.'), goal: { flag: 'shepherd_fate' }, map: 'kloster', x: 30, y: 8 },
    ],
    reward: [{ xp: 400 }, { give: 'art_oathkeeper' }, { toast: T('Brannoc gibt dir sein altes Wachtschwert: Schwurhalter.', 'Brannoc gives you his old Watch sword: Oathkeeper.') }],
  },
  // ------------------------------------------------------------------ Nebenquests
  {
    id: 's2_frozen_patrol', ch: 2, main: false, giver: 'h_widow', where: 'hohenast',
    name: T('Die erfrorene Streife', 'The Frozen Patrol'),
    desc: T('Anwe Kalvin wartet auf ihren Mann, der mit einer Streife über den Pass ritt und nie zurückkam.', 'Anwe Kalvin is waiting for her husband, who rode over the pass with a patrol and never came back.'),
    stages: [
      { text: T('Suche das Rastlager an der Krummen Kiefer auf dem Frostpass.', 'Find the resting camp at the Crooked Pine on the Frost Pass.'), goal: { reach: 'frostpass', x: 13, y: 42, r: 5 }, map: 'frostpass', x: 13, y: 42 },
      { text: T('Sprich mit dem Überlebenden.', 'Speak with the survivor.'), goal: { flag: 'pell_heard' }, map: 'frostpass', x: 13, y: 42 },
      { text: T('Erlöse die auferstandene Streife (4 Frostwiedergänger).', 'Release the risen patrol (4 frost wights).'), goal: { kill: 'ice_wight', n: 4 }, map: 'frostpass', x: 12, y: 38 },
      { text: T('Kehre zu Anwe zurück. Was sagst du ihr?', 'Return to Anwe. What will you tell her?'), goal: { flag: 'patrol_told' }, fx: [{ give: 'q_kalvin_ring' }, { toast: T('Ein Ring mit einem Hufeisen.', 'A ring with a horseshoe.') }], map: 'hohenast', x: 13, y: 38 },
    ],
    reward: [{ xp: 250 }, { unlock: 'ammo:frost' }, { give: 'potion_hp', n: 2 }],
  },
  {
    id: 's2_salt_debt', ch: 2, main: false, giver: 'h_foreman', where: 'hohenast',
    name: T('Salzschuld', 'Salt Debt'),
    desc: T('Die Bergleute haben sich in den Salzminen verschanzt. Die Gilde will Salz, die Bergleute wollen ein Leben.', 'The miners have barricaded themselves in the salt mines. The Guild wants salt; the miners want a life.'),
    stages: [
      { text: T('Finde die Bergleute in den Salzminen.', 'Find the miners in the salt mines.'), goal: { flag: 'miners_found' }, map: 'salzminen', x: 26, y: 12 },
      { text: T('Mach die Stollen frei (6 Grubenkriecher).', 'Clear the tunnels (6 pit crawlers).'), goal: { kill: 'mine_crawler', n: 6 }, map: 'salzminen', x: 30, y: 30 },
      { text: T('Entscheide mit Vorarbeiter Rutger über die Schuld.', 'Settle the debt with Foreman Rutger.'), goal: { flag: 'salt_decided' }, map: 'hohenast', x: 47, y: 12 },
    ],
    reward: [{ xp: 300 }, { unlock: 'orb:earth' }],
  },
  {
    id: 's2_raven_letters', ch: 2, main: false, giver: 'h_girl', where: 'hohenast',
    name: T('Briefe für die Raben', 'Letters for the Ravens'),
    desc: T('Ritta schreibt ihrem Bruder Jorin, der bei den Raben lebt und nie antwortet.', 'Ritta writes to her brother Jorin, who lives with the ravens and never answers.'),
    stages: [
      { text: T('Bring Rittas Briefe zu Jorin auf den Rabenhöhen.', 'Bring Ritta’s letters to Jorin on the Raven Heights.'), goal: { flag: 'letter_delivered' }, map: 'rabenhoehen', x: 30, y: 42 },
      { text: T('Suche den Horst des Rabenfürsten im Nordwesten.', 'Find the Raven Lord’s eyrie in the north-west.'), goal: { reach: 'rabenhoehen', x: 14, y: 11, r: 6 }, map: 'rabenhoehen', x: 14, y: 11 },
      { text: T('Besiege Rabenfürst Vael und löse Jorins Eid.', 'Defeat the Raven Lord Vael and break Jorin’s oath.'), goal: { kill: 'raven_lord' }, fx: [{ scene: 'sc2_raven_lord' }, { fight: 'boss_raven_lord' }], map: 'rabenhoehen', x: 12, y: 9 },
      { text: T('Sprich mit Jorin und bring Ritta seine Antwort.', 'Speak with Jorin and bring Ritta his answer.'), goal: { flag: 'letter_answer' }, map: 'hohenast', x: 22, y: 11 },
    ],
    reward: [{ xp: 450 }, { give: 'art_ravenbow' }, { unlock: 'form:crow' }],
  },
  {
    id: 's2_silent_vow', ch: 2, main: false, giver: 'h_brother', where: 'hohenast',
    name: T('Das gebrochene Schweigen', 'The Broken Silence'),
    desc: T('Bruder Oswin hat gesprochen, um ein Dorf zu warnen. Nun verlangt die Regel Buße.', 'Brother Oswin spoke to warn a village. Now the rule demands penance.'),
    stages: [
      { text: T('Sprich mit Hüterin Maelis über Oswins Schicksal.', 'Speak with Keeper Maelis about Oswin’s fate.'), goal: { flag: 'oswin_decided' }, map: 'hohenast', x: 12, y: 11 },
    ],
    reward: [{ xp: 200 }, { unlock: 'shield:ward' }, { toast: T('Die Stillen zeigen dir, wie man einen Bannschild hält.', 'The Silent show you how to hold a ward shield.') }],
  },
  {
    id: 's2_hound', ch: 2, main: false, giver: 'h_hunter', where: 'hohenast',
    name: T('Die Hohlhunde', 'The Hollow Hounds'),
    desc: T('Ein Rudel ausgehöhlter Hirtenhunde reißt Vieh und Menschen.', 'A pack of hollowed herding dogs is tearing livestock and people.'),
    stages: [
      { text: T('Jage die Hohlhunde auf den Rabenhöhen (5).', 'Hunt the hollow hounds on the Raven Heights (5).'), goal: { kill: 'hollow_hound', n: 5 }, map: 'rabenhoehen', x: 44, y: 38 },
      { text: T('Berichte Jägerin Thea.', 'Report to Huntress Thea.'), goal: { flag: 'hound_reported' }, map: 'hohenast', x: 33, y: 38 },
    ],
    reward: [{ xp: 250 }, { unlock: 'summon:thorns' }],
  },
  {
    id: 's2_smith_ore', ch: 2, main: false, giver: 'h_smith', where: 'hohenast',
    name: T('Sternenerz', 'Star Ore'),
    desc: T('Meister Durgan will eine Klinge gegen Eisenknechte schmieden und braucht dafür Sternenerz aus den Salzminen.', 'Master Durgan wants to forge a blade against iron thralls and needs star ore from the salt mines.'),
    stages: [
      { text: T('Finde die blau leuchtende Erzader tief in den Salzminen.', 'Find the blue-glowing ore vein deep in the salt mines.'), goal: { reach: 'salzminen', x: 44, y: 43, r: 4 }, map: 'salzminen', x: 44, y: 43 },
      { text: T('Bring das Sternenerz zu Meister Durgan.', 'Bring the star ore to Master Durgan.'), goal: { flag: 'ore_delivered' }, fx: [{ give: 'q_star_ore' }, { toast: T('Ein Brocken Sternenerz. Er summt.', 'A lump of star ore. It hums.') }], map: 'hohenast', x: 32, y: 20 },
    ],
    reward: [{ xp: 200 }, { unlock: 'ammo:splinter' }, { gold: 60 }],
  },
];
