/** Kapitel 1: Zwischensequenzen. Bildschlüssel ch1_* malt der Renderer im Code. */
import type { SceneDef } from '../../../core/story';

export const SCENES_CH1: SceneDef[] = [
  {
    id: 'ch1_open', steps: [
      { music: 'title' },
      { image: 'ch1_ashfall', text: ['Sieben Jahre ist es her, dass Selume zu sterben begann. Jede Nacht wird der Mond ein wenig grauer, und von ihm rieselt Asche auf Velgrund.', 'Seven years have passed since Selume began to die. Every night the moon grows a little greyer, and ash drifts down from it onto Velgrund.'] },
      { image: 'ch1_moon', text: ['Wo die Mondasche liegen bleibt, stehen die Toten auf. Tiere werden wild. Menschen vergessen ihre Namen. Die Silberne Wacht hält die Städte – noch.', 'Where the moon ash settles, the dead rise. Beasts turn wild. People forget their names. The Silver Watch holds the towns – for now.'] },
      { title: ['Kapitel 1', 'Chapter 1'], sub: ['Die Asche fällt', 'The Ash Falls'] },
      { say: 'edda', text: ['Rekrut Taren! Raus auf den Hof. Die Asche wartet nicht, und ich auch nicht.', 'Recruit Taren! Out into the yard. The ash won\'t wait, and neither will I.'] },
      { fx: [{ quest: 'mq_arrival' }, { codex: 'lore_velgrund' }, { codex: 'lore_taren' }] },
    ],
  },
  {
    id: 'ch1_vision', steps: [
      { flash: '#cfe0ff' },
      { image: 'ch1_vision', text: ['Das Glas wird kalt unter deiner Hand. Dann stehst du auf einem Steg aus Licht über dem Nichts. Vor dir wartet ein Mann mit einer Maske aus gesprungenem Mondglas.', 'The glass turns cold beneath your hand. Then you stand on a walkway of light above nothingness. Before you waits a man with a mask of cracked moon glass.'] },
      { say: 'morvath', text: ['Taren. Fährmannssohn. Du trägst ein Stück von dem, was ich retten will, und weißt nicht einmal, wie schwer es ist.', 'Taren. Ferryman\'s son. You carry a piece of what I mean to save, and you do not even know how heavy it is.'], mood: 'calm' },
      { say: 'morvath', text: ['Deine Mutter hat die Glocke auch gehört. Sie war mutiger als du. Sie ist ihr gefolgt.', 'Your mother heard the bell as well. She was braver than you. She followed it.'], mood: 'calm' },
      { say: 'morvath', text: ['Komm zu mir, und ich zeige dir, wo sie ist. Oder bleib klein. Die Asche fällt so oder so.', 'Come to me, and I will show you where she is. Or stay small. The ash falls either way.'], mood: 'smile' },
      { flash: '#ffffff' },
      { shake: 0.4 },
      { fx: [{ codex: 'lore_court' }] },
    ],
  },
  {
    id: 'ch1_ferryman', steps: [
      { cam: [52, 55, 1.4, 1] },
      { say: 'ferryman', text: ['Kein Lohn, keine Fahrt. Kein Gesicht, kein Name. Zahl mit deinem, Wächter.', 'No fare, no crossing. No face, no name. Pay with yours, warden.'], mood: 'angry' },
      { shake: 0.3 },
    ],
  },
  {
    id: 'ch1_seagate', steps: [
      { cam: [14, 58, 1.3, 1.2] },
      { say: 'mirela', text: ['Halt dich irgendwo fest. Und lach nicht, wenn ich singe.', 'Hold on to something. And don\'t laugh when I sing.'] },
      { image: 'ch1_seagate', text: ['Mirela singt das Glockenlied rückwärts. Die See weicht zurück wie ein Vorhang, und im Fels öffnet sich ein Tor, aus dem trockene Stufen in die Tiefe führen.', 'Mirela sings the bell song backwards. The sea draws back like a curtain, and in the rock a gate opens from which dry steps lead into the deep.'] },
      { shake: 0.6 },
      { say: 'mirela', text: ['Da unten läutet sie. Hörst du? Sie weiß, dass wir kommen.', 'She\'s tolling down there. Do you hear? She knows we\'re coming.'], mood: 'fear' },
    ],
  },
  {
    id: 'ch1_boss', steps: [
      { cam: [64, 12, 1.2, 1.5] },
      { music: 'boss' },
      { say: 'bell_mother', text: ['Noch ein Kind, das zu spät zur Messe kommt. Knie nieder. Die Glocke schlägt für alle.', 'Another child late for mass. Kneel. The bell tolls for all.'], mood: 'calm' },
      { say: 'bell_mother', text: ['Ich habe sie gerufen, die Fischer, die Fährleute, die Ertrunkenen. Auch eine Frau mit deinen Augen. Sie hat so schön gesungen.', 'I called them, the fishers, the ferryfolk, the drowned. A woman with your eyes as well. She sang so beautifully.'], mood: 'smile' },
      { shake: 0.8 },
    ],
  },
  {
    id: 'ch1_sister', steps: [
      { cam: [80, 20, 1.3, 1] },
      { say: 'sister_lime', text: ['Die Hexe bringt mir ihre Schwester zurück? Wie aufmerksam. Ich habe noch Platz in der Grube.', 'The witch brings her sister back to me? How thoughtful. I still have room in the pit.'], mood: 'smile' },
      { say: 'mirela', text: ['Ysolde ist da drin. Taren – lass mir nichts von ihr übrig.', 'Ysolde is in there. Taren – leave nothing of her for me.'], mood: 'angry' },
    ],
  },
  {
    id: 'ch1_end', steps: [
      { image: 'ch1_bell', text: ['Die Glocke unter dem Meer ist verstummt. In dieser Nacht stand in Grauhafen niemand aus seinem Grab auf.', 'The bell beneath the sea has fallen silent. That night, no one in Grauhafen rose from their grave.'] },
      { image: 'ch1_dawn', text: ['Aber der Mond ist grau geblieben, und über den Bergen im Osten, wo der Pass nach Hohenast führt, fällt die Asche dichter als je zuvor.', 'But the moon has stayed grey, and over the mountains to the east, where the pass leads to Hohenast, the ash falls thicker than ever.'] },
      { title: ['Ende des ersten Kapitels', 'End of Chapter One'] },
    ],
  },
];
