/**
 * Finale – „Thron der Asche“: Endkampf gegen Morvath, die Wahl am Herzen des Mondes, drei Enden,
 * Epiloge der Begleiter und Orte (EPILOGUES: nach dem Ende alle abspielen, deren Bedingungen gelten),
 * danach der Abspann (Szene sc4_credits).
 */
import type { Chapter, LoreEntry } from './index';
import type { Dialog, EndingDef, NpcDef, QuestDef, SceneDef } from '../../core/story';
import { human, N, O, say, T, type Epilogue, type StoryMap } from './ch2/kit';

const MAPS4: StoryMap[] = [
  {
    id: 'thron', ch: 3, kind: 'arena', layout: 'arena', w: 40, h: 40, theme: 'throne_void', music: 'final', ambient: 'void', light: 'eternal-night', weather: 'none',
    name: ['Thron der Asche', 'Throne of Ash'],
    desc: ['Ein Steg aus Mondglas über dem Nichts, auf der Oberfläche des sterbenden Mondes. Hier wartet Morvath.', 'A walkway of moon-glass above the void, on the surface of the dying moon. Here Morvath waits.'],
    spawns: { start: [20, 33] },
    exits: [{ x: 20, y: 36, to: 'mondturm', spawn: 'north', label: 'Mondturm' }],
    npcs: [{ id: 'selume_heart', x: 20, y: 17 }],
    foes: [{ id: 'morvath', x: 20, y: 14, n: 1, once: 'boss_morvath' }],
    props: [
      { type: 'throne', x: 20, y: 11 }, { type: 'moonshard', x: 12, y: 14 }, { type: 'moonshard', x: 28, y: 14 },
      { type: 'moonshard', x: 10, y: 26 }, { type: 'moonshard', x: 30, y: 26 }, { type: 'portal', x: 20, y: 35 },
    ],
    clear: [[20, 20, 8]],
    enter: [{ once: 'throne_seen', fx: [{ scene: 'sc4_gate' }] }],
  },
];

const NPCS4: NpcDef[] = [
  {
    id: 'selume_heart', name: T('Das Herz des Mondes', 'The Heart of the Moon'), title: T('Der Gefangene', 'The Prisoner'), role: 'quest', dialog: 'd4_choice', voice: 0.55,
    if: [{ quest: 'm4_throne', state: 'active', stage: 3 }],
    look: human({ h: 2.2, bulk: 0.9, skin: '#e8f0ff', hairStyle: 'bald', torso: '#c8d8ff', legs: '#a0b8f0', boots: '#8098d0', robe: '#d0e0ff', robeLen: 1.2, floating: '#c0d8ff', eyes: '#ffffff', eyeGlow: true, aura: '#e0ecff', horns: '#d8e4ff' }),
  },
];

const QUESTS4: QuestDef[] = [
  {
    id: 'm4_throne', ch: 3, main: true, where: 'mondturm',
    name: T('Thron der Asche', 'Throne of Ash'),
    desc: T('Durch das Tor zum Mond führt der letzte Weg. Oben wartet Morvath – und das, was er verschlingen will.', 'The last road leads through the gate to the moon. Above waits Morvath – and the thing he means to devour.'),
    stages: [
      { text: T('Tritt durch das Tor zum Mond.', 'Step through the gate to the moon.'), goal: { flag: 'throne_enter' }, map: 'mondturm', x: 28, y: 11 },
      { text: T('Folge dem Steg aus Mondglas.', 'Follow the walkway of moon-glass.'), goal: { reach: 'thron', x: 20, y: 22, r: 5 }, map: 'thron', x: 20, y: 22 },
      { text: T('Besiege Morvath, den Mondfresser.', 'Defeat Morvath, the Moon-Eater.'), goal: { kill: 'morvath' }, fx: [{ scene: 'sc4_morvath' }, { fight: 'boss_morvath' }], map: 'thron', x: 20, y: 14 },
      { text: T('Tritt vor das Herz des Mondes und entscheide.', 'Stand before the Heart of the Moon and decide.'), goal: { flag: 'final_choice' }, fx: [{ scene: 'sc4_fall' }], map: 'thron', x: 20, y: 17 },
    ],
    reward: [{ xp: 3000 }],
  },
];

const DIALOGS4: Dialog[] = [
  {
    id: 'd4_choice', nodes: [
      N('hello', 'selume_heart', 'Splitterträger. Du hast den bezwungen, der mich fressen wollte. Wie seltsam: Er wollte Mond werden, und nun liegt er im Staub des Mondes.', 'Shard-bearer. You have defeated the one who wished to devour me. How strange: he wished to become the moon, and now he lies in the moon’s dust.', {
        entry: true,
        opts: [
          O('Wer bist du?', 'Who are you?', 'who', { tone: 'ask', once: true }),
          O('Was geschieht jetzt mit dem Mond?', 'What happens to the moon now?', 'what', { tone: 'ask', once: true }),
          O('Ilyra, was sagst du?', 'Ilyra, what do you say?', 'ilyra', { tone: 'ask', if: [{ flag: 'ilyra_spared' }], once: true }),
          O('Ich habe mich entschieden.', 'I have made my choice.', 'choose', { tone: 'kind' }),
        ],
      }),
      N('who', 'selume_heart', 'Ein Stern, der dachte. Sie riefen mich, weil sie Licht wollten, und ich kam, weil ich neugierig war. Dreihundert Jahre Ketten machen aus Neugier Hunger. Ich bin nicht böse, Kind. Ich bin nur sehr, sehr hungrig.', 'A star that thought. They called me because they wanted light, and I came because I was curious. Three hundred years of chains turn curiosity into hunger. I am not evil, child. I am only very, very hungry.', {
        opts: [O('Weiter.', 'Go on.', 'hello', { tone: 'ask' })],
      }),
      N('what', 'selume_heart', 'Drei Wege. Versiegeln: neue Ketten, sanfter als die alten, wenn jemand weiß, wie. Der Mond bleibt grau, aber er stirbt nicht, und eure Magie bleibt – gezügelt. Zerbrechen: Dein Splitter kann den Mond spalten. Ich wäre frei, die Asche hörte auf, und mit mir ginge jedes Licht, das ihr gestohlen habt. Oder du tust, was er tun wollte, und nimmst seinen Platz ein.', 'Three paths. Seal: new chains, gentler than the old, if someone knows how. The moon stays grey, but it does not die, and your magic remains – bridled. Shatter: your shard can split the moon. I would be free, the ash would stop, and with me would go every light you ever stole. Or you do what he wished to do, and take his place.', {
        opts: [O('Weiter.', 'Go on.', 'hello', { tone: 'ask' })],
      }),
      N('ilyra', 'ilyra', 'Ich kenne die Formel. Die Stillen haben die eine Hälfte bewahrt, ich trage die andere. Wenn ihre Schriften nicht verbrannt sind, können wir ihn versiegeln. Sanft. So, dass niemand mehr trinkt, ohne zu fragen.', 'I know the formula. The Silent preserved one half; I carry the other. If their scriptures were not burned, we can seal him. Gently. So that no one drinks again without asking.', {
        opts: [O('Weiter.', 'Go on.', 'hello', { tone: 'ask' })],
      }),
      N('choose', 'selume_heart', 'Dann sprich. Der Mond hört zu. Zum ersten Mal seit dreihundert Jahren hört er wirklich zu.', 'Then speak. The moon is listening. For the first time in three hundred years it truly listens.', {
        opts: [
          O('Versiegeln. Mit Ilyras Licht und den Schriften der Stillen.', 'Seal it. With Ilyra’s light and the scriptures of the Silent.', 'seal', { tone: 'kind', if: [{ flag: 'ilyra_spared' }, { flag: 'archive_saved' }] }),
          O('Ich zerbreche den Mond. Sei frei – und nimm die Asche mit.', 'I shatter the moon. Be free – and take the ash with you.', 'shatter', { tone: 'hard' }),
          O('Ich werde, was Morvath werden wollte. Aber ich werde besser sein.', 'I become what Morvath wished to become. But I will be better.', 'become', { tone: 'deal' }),
        ],
      }),
      N('seal', 'ilyra', 'Dann halt meine Hand, Taren. Und sprich die Worte der Stillen nach – leise. Die Stillen wussten, warum.', 'Then hold my hand, Taren. And repeat the words of the Silent – quietly. The Silent knew why.', {
        fx: [{ set: 'final_choice', v: 1 }, { ending: 'dawn' }],
      }),
      N('shatter', 'selume_heart', 'Frei. Ich hatte vergessen, wie sich das Wort anfühlt. Leb wohl, Splitterträger. Es wird dunkel werden bei euch. Lernt, im Dunkeln zu sehen.', 'Free. I had forgotten how that word feels. Farewell, shard-bearer. It will grow dark among you. Learn to see in the dark.', {
        fx: [{ set: 'final_choice', v: 2 }, { ending: 'empty_sky' }],
      }),
      N('become', 'selume_heart', 'Du auch? … Nein. Nicht wie er. Er wollte herrschen. Du willst wachen. Komm her, Splitterträger. Es tut nur am Anfang weh. Danach tut nichts mehr weh, und das ist das Schlimmste.', 'You too? … No. Not like him. He wished to rule. You wish to watch. Come here, shard-bearer. It only hurts at first. After that nothing hurts any more, and that is the worst of it.', {
        fx: [{ set: 'final_choice', v: 3 }, { ending: 'new_moon' }],
      }),
    ],
  },
];

const SCENES4: SceneDef[] = [
  {
    id: 'sc4_gate', steps: [
      { music: 'final' },
      { image: 'ch4_throne', text: T('Hinter dem Tor gibt es keinen Himmel. Nur grauen Staub, ein schwarzes Nichts darüber und einen Steg aus Glas, der zu einem Thron führt. Weit unten, sehr klein, liegt Velgrund.', 'Beyond the gate there is no sky. Only grey dust, a black void above it and a walkway of glass leading to a throne. Far below, very small, lies Velgrund.') },
    ],
  },
  {
    id: 'sc4_morvath', steps: [
      { cam: [20, 13, 1.3, 1.5] },
      say('morvath', 'Du bist gekommen. Ich wusste es. Weißt du, wie viele Menschen mir zugehört haben, ohne mich zu verstehen? Alle. Du wirst der Erste sein, der versteht – und mich trotzdem aufhalten will.', 'You have come. I knew it. Do you know how many people have listened to me without understanding? All of them. You will be the first to understand – and still try to stop me.'),
      say('morvath', 'Ilyra?', 'Ilyra?'),
      say('hero', 'Sie hat ihre Wahl getroffen.', 'She made her choice.'),
      say('morvath', 'Dann treffe ich meine. Der Gefangene schläft unter diesem Thron. Wenn ich ihn verschlinge, endet die Asche. Wenn du mich aufhältst, endet Velgrund. Wähle gut, Fährmannssohn.', 'Then I make mine. The prisoner sleeps beneath this throne. When I devour him, the ash ends. If you stop me, Velgrund ends. Choose well, ferryman’s son.', 'angry'),
      { shake: 0.8 },
      { flash: '#d0e0ff' },
    ],
  },
  {
    id: 'sc4_fall', steps: [
      { music: 'none' },
      { image: 'ch4_fall', text: T('Morvaths Maske springt entzwei. Darunter ist kein Ungeheuer – nur ein müder Mann mit Tinte an den Fingern.', 'Morvath’s mask splits in two. Beneath it there is no monster – only a tired man with ink on his fingers.') },
      say('morvath', 'Ich wollte … nur, dass jemand wacht. Dass jemand … aufpasst.', 'I only wanted … someone to keep watch. Someone … to take care.', 'sad'),
      say('morvath', 'Pass du auf, Taren.', 'You take care, Taren.', 'sad'),
      say('', 'Unter dem Thron schlägt etwas. Langsam. Wie ein Herz, das seit dreihundert Jahren wartet.', 'Beneath the throne something beats. Slowly. Like a heart that has waited three hundred years.'),
    ],
  },
  {
    id: 'sc4_credits', steps: [
      { music: 'ending' },
      { title: T('Aschenmond', 'Aschenmond'), sub: T('Ein Mond stirbt. Ein Schwur bleibt.', 'A moon is dying. An oath remains.') },
      { image: 'credits', text: T('Ein Spiel über Asche, Licht und die Frage, was man schuldet. Danke fürs Spielen.', 'A game about ash, light and the question of what we owe. Thank you for playing.') },
    ],
  },
];

const ENDINGS4: EndingDef[] = [
  {
    id: 'dawn', name: T('Neuer Morgen', 'New Dawn'), if: [{ flag: 'final_choice', is: 1 }],
    steps: [
      { music: 'ending' },
      { image: 'end_dawn', text: T('Ilyra und Taren sprechen die Worte der Stillen. Neue Ketten legen sich um den Gefangenen, aus Licht, das nicht mehr gestohlen ist, sondern geliehen. Der Mond bleibt grau. Aber er stirbt nicht.', 'Ilyra and Taren speak the words of the Silent. New chains settle around the prisoner, of light no longer stolen but borrowed. The moon stays grey. But it does not die.') },
      { image: 'end_dawn2', text: T('Die Asche fällt noch ein Jahr, dann nur noch in manchen Nächten, dann nie mehr. In Velgrund zaubert man weiter – seltener, leiser, und jeder Zauber beginnt mit einer Bitte.', 'The ash falls for another year, then only on some nights, then never again. In Velgrund people still cast spells – more rarely, more quietly, and every spell begins with a request.') },
      say('', 'Ilyra bleibt in den Sternenruinen, um die Ketten zu hüten. Sie schreibt Taren jeden Monat einen Brief. Er beantwortet jeden.', 'Ilyra stays in the Star Ruins to tend the chains. She writes Taren a letter every month. He answers every one.'),
    ],
  },
  {
    id: 'empty_sky', name: T('Der leere Himmel', 'The Empty Sky'), if: [{ flag: 'final_choice', is: 2 }],
    steps: [
      { music: 'ending' },
      { image: 'end_empty', text: T('Taren stößt den Splitter in das Herz des Mondes. Selume bricht auseinander, lautlos, wie Eis auf einem See. Ein Licht steigt auf, größer als jeder Stern, und verschwindet zwischen den anderen.', 'Taren drives the shard into the heart of the moon. Selume breaks apart, soundlessly, like ice on a lake. A light rises, larger than any star, and vanishes among the others.') },
      { image: 'end_empty2', text: T('In Velgrund erlöschen in derselben Nacht alle Zauberlichter. Die Asche hört auf zu fallen. Die Nächte werden dunkel, wirklich dunkel, und die Menschen lernen, Fackeln zu tragen und einander an der Hand zu halten.', 'That same night, every magic light in Velgrund goes out. The ash stops falling. The nights grow dark, truly dark, and people learn to carry torches and to hold one another’s hands.') },
      say('', 'Am Himmel über Grauhafen hängen seither zwei Ringe aus Staub. Die Kinder nennen sie „Selumes Mantel“ und wissen nicht mehr, dass dort einmal ein Mond war.', 'Since then two rings of dust hang in the sky over Grauhafen. The children call them “Selume’s Cloak” and no longer know there was once a moon there.'),
    ],
  },
  {
    id: 'new_moon', name: T('Der neue Mond', 'The New Moon'), if: [{ flag: 'final_choice', is: 3 }],
    steps: [
      { music: 'ending' },
      { image: 'end_newmoon', text: T('Der Splitter in Tarens Hand wird warm, dann heiß, dann hell. Er verschlingt den Gefangenen nicht – er nimmt ihn auf, wie man einen Fremden ins Haus lässt. Und dann ist da kein Taren mehr, nur noch ein Licht, das hinunterschaut.', 'The shard in Taren’s hand grows warm, then hot, then bright. He does not devour the prisoner – he takes it in, the way one lets a stranger into one’s house. And then there is no more Taren, only a light looking down.') },
      { image: 'end_newmoon2', text: T('Selume leuchtet wieder silbern. Die Asche hört auf. Die Magie kehrt zurück, stärker als je zuvor. Nur manchmal, in klaren Nächten, sehen die Fischer von Grauhafen hinauf und meinen, der Mond sehe traurig aus.', 'Selume shines silver again. The ash stops. Magic returns, stronger than ever. Only sometimes, on clear nights, the fishermen of Grauhafen look up and think the moon looks sad.') },
      say('', 'Auf dem Mond wacht einer, der früher Fährmannssohn war. Er hat versprochen, besser zu sein. Er hält sein Versprechen. Das ist das Schwerste daran.', 'On the moon keeps watch one who used to be a ferryman’s son. He promised to be better. He keeps his promise. That is the hardest part.'),
    ],
  },
];

/** Epiloge nach jedem Ende (in dieser Reihenfolge, nur die passenden), danach Szene sc4_credits */
export const EPILOGUES: Epilogue[] = [
  { id: 'ep_brannoc_spared', if: [{ companion: 'brannoc', joined: true }, { flag: 'shepherd_spared' }], steps: [{ image: 'ep_brannoc', text: T('Brannoc eröffnet in Hohenast die Schenke „Zum Ehrlichen Deserteur“. Hinter dem Tresen hilft ein schweigsamer Riese, der Teller trägt, als wären es Lämmer.', 'Brannoc opens the tavern “The Honest Deserter” in Hohenast. Behind the counter helps a silent giant who carries plates as if they were lambs.') }] },
  { id: 'ep_brannoc_alone', if: [{ companion: 'brannoc', joined: true }, { unset: 'shepherd_spared' }], steps: [{ image: 'ep_brannoc', text: T('Brannoc eröffnet in Hohenast die Schenke „Zum Ehrlichen Deserteur“. Jeden Abend stellt er einen zweiten Krug auf den Tisch und trinkt ihn nicht.', 'Brannoc opens the tavern “The Honest Deserter” in Hohenast. Every evening he sets a second mug on the table and does not drink it.') }] },
  { id: 'ep_vesna_healed', if: [{ companion: 'vesna', joined: true }, { flag: 'vesna_healed' }], steps: [{ image: 'ep_vesna', text: T('Vesna kehrt in den Dornhain zurück. Das Moorvolk nimmt sie auf, als wäre sie nie fort gewesen. Sie jagt langsamer als früher und lacht öfter.', 'Vesna returns to the Thornholt. The moor folk take her in as if she had never been gone. She hunts more slowly than before and laughs more often.') }] },
  { id: 'ep_vesna_embraced', if: [{ companion: 'vesna', joined: true }, { flag: 'vesna_embraced' }], steps: [{ image: 'ep_vesna', text: T('Vesna bleibt, was sie ist. Sie jagt die letzten Aschenwesen in den Wüsten, schneller als alles, was dort lebt. Wer ihr begegnet, erzählt von einer grauen Jägerin, die nie danebenschießt.', 'Vesna stays what she is. She hunts the last ash creatures in the deserts, faster than anything that lives there. Whoever meets her tells of a grey huntress who never misses.') }] },
  { id: 'ep_mirela', if: [{ companion: 'mirela', joined: true }], steps: [{ image: 'ep_mirela', text: T('Mirela lehrt im Dornhain wieder Hexen. Ihr erster Satz an jede Schülerin: „Licht ist geliehen. Gib es pünktlich zurück.“', 'Mirela teaches witches in the Thornholt again. Her first sentence to every apprentice: “Light is borrowed. Return it on time.”') }] },
  { id: 'ep_archive_saved', if: [{ flag: 'archive_saved' }], steps: [{ image: 'ep_archive', text: T('In Lichtwacht werden die Schriften des Zirkels abgeschrieben und in jede Stadt gebracht. Niemand soll mehr sagen können, er habe es nicht gewusst.', 'In Lichtwacht the scriptures of the Circle are copied and carried to every town. No one shall ever again be able to say they did not know.') }] },
  { id: 'ep_archive_burned', if: [{ flag: 'archive_burned' }], steps: [{ image: 'ep_archive', text: T('Die Stillen bauen ihr Kloster neu, ohne Archiv. Zum ersten Mal seit dreihundert Jahren sprechen sie – über das, was sie verbrannt haben.', 'The Silent rebuild their monastery, without an archive. For the first time in three hundred years they speak – about what they burned.') }] },
  { id: 'ep_pilgrims', if: [{ flag: 'pilgrims_saved' }], steps: [{ image: 'ep_pilgrims', text: T('Die Aschenpilger fegen die Straßen von Lichtwacht. Hennek predigt jetzt, dass man Asche fegen kann. Er hat erstaunlich viele Zuhörer.', 'The ash pilgrims sweep the streets of Lichtwacht. Hennek now preaches that ash can be swept. He has a surprising number of listeners.') }] },
  { id: 'ep_jaro', if: [{ flag: 'deserter_pardoned' }], steps: [{ image: 'ep_jaro', text: T('Jaro wird Wasserträger, dann Brunnenbauer, dann Ratsherr von Lichtwacht. Seine erste Verordnung streicht den Strang für Deserteure.', 'Jaro becomes a water carrier, then a well builder, then a councillor of Lichtwacht. His first decree abolishes the rope for deserters.') }] },
  { id: 'ep_jorin', if: [{ flag: 'jorin_home' }], steps: [{ image: 'ep_jorin', text: T('In Hohenast trägt jetzt ein junger Mann Briefe aus, zusammen mit seiner Schwester. Die Raben folgen ihnen, aber nur aus Freundschaft.', 'In Hohenast a young man now delivers letters, together with his sister. The ravens follow them, but only out of friendship.') }] },
  { id: 'ep_mother', if: [{ flag: 'mother_kept' }], steps: [{ image: 'ep_mother', text: T('Taren trägt einen Brief bei sich, den es nicht gibt. Wenn er ihn liest, riecht es nach Brot und Meer.', 'Taren carries a letter that does not exist. When he reads it, it smells of bread and sea.') }] },
  { id: 'ep_mother_rest', if: [{ flag: 'mother_rest' }], steps: [{ image: 'ep_mother', text: T('In Grauhafen singt man wieder das Fährmannslied. Niemand weiß, wer es zuerst wieder angestimmt hat.', 'In Grauhafen people sing the ferryman’s song again. No one knows who first struck it up again.') }] },
];

const LORE4: LoreEntry[] = [
  { id: 'l4_morvath', ch: 3, kind: 'person', title: T('Morvath, der Mondfresser', 'Morvath, the Moon-Eater'), text: T('Letzter Erbe des Silbernen Zirkels. Ein Gelehrter, der den Orden um Hilfe bat und ausgelacht wurde. Er wollte den Gefangenen verschlingen und selbst zum Mond werden – nicht aus Gier, sondern weil er niemandem sonst zutraute, zu wachen.', 'Last heir of the Silver Circle. A scholar who asked the Order for help and was laughed at. He meant to devour the prisoner and become the moon himself – not out of greed, but because he trusted no one else to keep watch.') },
  { id: 'l4_prisoner', ch: 3, kind: 'world', title: T('Der Gefangene im Mond', 'The Prisoner in the Moon'), text: T('Ein Stern, der dachte. Gerufen aus Neugier, gebunden aus Gier, hungrig aus Not. Ob er böse ist, kann niemand sagen. Er selbst weiß es auch nicht.', 'A star that thought. Summoned from curiosity, bound from greed, hungry from need. Whether it is evil, no one can say. It does not know either.') },
  { id: 'l4_throne', ch: 3, kind: 'place', title: T('Der Thron der Asche', 'The Throne of Ash'), text: T('Ein Thron aus Mondglas auf der Oberfläche Selumes. Der Zirkel baute ihn, um seinen Gefangenen zu bewachen. Morvath setzte sich darauf und nannte es Pflicht.', 'A throne of moon-glass on the surface of Selume. The Circle built it to guard its prisoner. Morvath sat upon it and called it duty.') },
];

export const FINAL: Chapter = { maps: MAPS4, npcs: NPCS4, dialogs: DIALOGS4, quests: QUESTS4, scenes: SCENES4, lore: LORE4, endings: ENDINGS4 };
