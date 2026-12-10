/** Kapitel 3 – Zwischensequenzen und Kodex */
import type { SceneDef } from '../../../core/story';
import type { LoreEntry } from '../index';
import { say, T } from '../ch2/kit';

export const SCENES3: SceneDef[] = [
  {
    id: 'sc3_title', steps: [
      { music: 'town3' },
      { title: T('Kapitel 3', 'Chapter 3'), sub: T('Das Licht, das frisst', 'The Light That Devours') },
      { image: 'ch3_title', text: T('Lichtwacht. Weiße Mauern unter einem grauen Mond. Vor den Toren ein Meer aus Zelten, und im Norden, wo der Himmel glüht, wächst ein Turm aus Glas.', 'Lichtwacht. White walls beneath a grey moon. Before the gates a sea of tents, and to the north, where the sky glows, a tower of glass is growing.') },
    ],
  },
  {
    id: 'sc3_star_smith', steps: [
      { cam: [52, 12, 1.4, 1.2] },
      say('', 'Hammerschläge, die wie fallende Sterne klingen. An der Esse steht eine Gestalt, deren Haut von innen leuchtet.', 'Hammer blows that sound like falling stars. At the forge stands a figure whose skin glows from within.'),
      say('star_smith', 'Ich schmiede Schlüssel, die nichts öffnen sollen. Du kommst, um einen zu stehlen? Dann prüfe ich zuerst, ob du härter bist als Sternenstaub.', 'I forge keys that are meant to open nothing. You come to steal one? Then first I test whether you are harder than stardust.', 'angry'),
    ],
  },
  {
    id: 'sc3_ash_rider', steps: [
      { cam: [14, 12, 1.4, 1.2] },
      { shake: 0.4 },
      say('', 'Aus der Asche erhebt sich ein Reiter. Sein Pferd ist eine Flamme mit Hufen.', 'A rider rises from the ash. His horse is a flame with hooves.'),
      say('ash_rider', 'Die Quelle gehört dem Hof. Wer trinkt, trinkt auf Morvaths Gnade. Wer nicht trinkt, brennt.', 'The spring belongs to the Court. Whoever drinks, drinks to Morvath’s grace. Whoever does not, burns.', 'angry'),
    ],
  },
  {
    id: 'sc3_truth', steps: [
      { image: 'ch3_circle', text: T('Dreihundert Jahre zuvor: Zwölf Magier in silbernen Roben stehen im Kreis unter einem fremden Stern. Sie rufen ihn herab. Er kommt – und er denkt. Sie binden ihn in den Mond, Kette um Kette aus Licht. Und dann trinken sie.', 'Three hundred years earlier: twelve mages in silver robes stand in a circle beneath a strange star. They call it down. It comes – and it thinks. They bind it into the moon, chain upon chain of light. And then they drink.') },
      { image: 'ch3_circle2', text: T('Jeder Zauber in Velgrund, jede Heilung, jedes Licht in jeder Laterne: ein Schluck aus einem Gefängnis. Und tief im Mond wird der Gefangene hungrig.', 'Every spell in Velgrund, every healing, every light in every lantern: a sip from a prison. And deep within the moon, the prisoner grows hungry.') },
    ],
  },
  {
    id: 'sc3_morvath', steps: [
      { flash: '#c8d8ff' },
      say('', 'Die Sterne über den Ruinen erlöschen einer nach dem anderen. Dann stehen sie wieder da – zu einem Gesicht geordnet.', 'The stars above the ruins go out one by one. Then they are back – arranged into a face.'),
      say('morvath', 'Jetzt weißt du es. Jede Flamme, die du je gezaubert hast, war Diebstahl. Wir alle sind Diebe, Taren. Ich bin nur der Einzige, der die Rechnung bezahlen will.', 'Now you know. Every flame you ever conjured was theft. We are all thieves, Taren. I am only the one willing to pay the bill.'),
      say('hero', 'Indem du das Reich in Asche legst?', 'By burying the realm in ash?'),
      say('morvath', 'Indem ich den Gefangenen esse, bevor er uns isst. Ein Mond, der denkt wie ein Mensch – wie ich. Keine Zauberei mehr für Kinder. Keine Asche mehr. Nur ich, über euch, für immer wachend. Ist das so schrecklich?', 'By eating the prisoner before he eats us. A moon that thinks like a man – like me. No more sorcery for children. No more ash. Only me, above you, watching forever. Is that so terrible?'),
      say('morvath', 'Komm in meinen Turm. Meine Schwester wird dich empfangen. Sei freundlich zu ihr. Sie ist die Einzige von uns, die noch weint.', 'Come to my tower. My sister will receive you. Be kind to her. She is the only one of us who still weeps.'),
    ],
  },
  {
    id: 'sc3_bride', steps: [
      { music: 'boss' },
      { cam: [28, 10, 1.3, 1.5] },
      { image: 'ch3_bride', text: T('Auf der Krone des Turms steht eine Frau in einem Schleier aus Mondlicht. Hinter ihr hängt ein Tor im Nichts, und durch das Tor sieht man die graue Oberfläche des Mondes.', 'On the crown of the tower stands a woman in a veil of moonlight. Behind her hangs a gate in the void, and through the gate one sees the grey surface of the moon.') },
      say('moon_bride', 'Du bist also der, den er fürchtet. Du siehst nicht furchterregend aus. Du siehst müde aus. Wie ich.', 'So you are the one he fears. You don’t look fearsome. You look tired. Like me.', 'sad'),
      say('moon_bride', 'Ich kann dich nicht vorbeilassen. Er ist mein Bruder. Verzeih mir.', 'I cannot let you pass. He is my brother. Forgive me.'),
    ],
  },
  {
    id: 'sc3_after_bride', steps: [
      { cam: [28, 8, 1.2, 1.2] },
      say('', 'Das Tor zum Mond flackert, aber es steht. Ein kalter Wind weht hindurch und riecht nach Staub, der nie Regen kannte.', 'The gate to the moon flickers, but it stands. A cold wind blows through, smelling of dust that never knew rain.'),
    ],
  },
];

export const LORE3: LoreEntry[] = [
  { id: 'l3_lichtwacht', ch: 3, kind: 'place', title: T('Lichtwacht', 'Lichtwacht'), text: T('Gegründet auf den Fundamenten eines Observatoriums des Zirkels. Der Orden glaubt, das weiße Gestein halte die Asche ab. Das tut es nicht, aber es sieht beruhigend aus.', 'Founded on the foundations of a Circle observatory. The Order believes the white stone keeps out the ash. It doesn’t, but it looks reassuring.') },
  { id: 'l3_scar', ch: 3, kind: 'place', title: T('Die Narbe', 'The Scar'), text: T('Der Krater, den ein Stück des Mondes in der ersten Aschennacht schlug. Sein Boden ist Glas, und das Glas wächst. Morvaths Turm ist der höchste Splitter.', 'The crater struck by a piece of the moon on the first night of ash. Its floor is glass, and the glass grows. Morvath’s tower is the tallest shard.') },
  { id: 'l3_starruins', ch: 3, kind: 'place', title: T('Die Sternenruinen', 'The Star Ruins'), text: T('Die Stadt des Silbernen Zirkels. Als die Magier verschwanden, blieb über ihr die Nacht stehen, als hätte jemand vergessen, sie abzuholen.', 'The city of the Silver Circle. When the mages vanished, night stayed standing over it, as if someone had forgotten to fetch it.') },
  { id: 'l3_circle', ch: 3, kind: 'book', title: T('Die Wahrheit des Zirkels', 'The Truth of the Circle'), text: T('Der Silberne Zirkel rief einen denkenden Stern herab und band ihn in den Mond, um sein Licht zu trinken. Alle Magie Velgrunds stammt aus diesem Gefängnis. Nun frisst der Gefangene den Mond von innen.', 'The Silver Circle called down a thinking star and bound it into the moon to drink its light. All of Velgrund’s magic comes from that prison. Now the prisoner is devouring the moon from within.') },
  { id: 'l3_ilyra', ch: 3, kind: 'person', title: T('Ilyra, die Mondbraut', 'Ilyra, the Moon Bride'), text: T('Morvaths jüngere Schwester. Sie vermählte sich mit dem Mond, um das Tor für ihren Bruder offen zu halten. Sie kennt als Einzige das Ritual, mit dem man den Gefangenen erneut versiegeln könnte.', 'Morvath’s younger sister. She wed herself to the moon to keep the gate open for her brother. She alone knows the ritual by which the prisoner might be sealed again.') },
  { id: 'l3_hadris', ch: 3, kind: 'person', title: T('Ordensmeisterin Hadris', 'Grandmaster Hadris'), text: T('Seit dreißig Jahren Herrin von Lichtwacht. Sie hat den Orden durch zwei Kriege und eine Seuche geführt und glaubt, dass Mauern länger halten als Gebete.', 'Mistress of Lichtwacht for thirty years. She led the Order through two wars and a plague and believes walls outlast prayers.') },
  { id: 'l3_pilgrims', ch: 3, kind: 'faction', title: T('Die Aschenpilger', 'The Ash Pilgrims'), text: T('Geflohene, die glauben, die Asche sei ein Segen und Morvath ein Erlöser. Sie ziehen singend durch die Wüste. Ihre Priester gehören dem Hof.', 'Refugees who believe the ash is a blessing and Morvath a saviour. They wander singing through the desert. Their priests belong to the Court.') },
  { id: 'l3_star_smith', ch: 3, kind: 'person', title: T('Der Sternenschmied', 'The Star Smith'), text: T('Ein Häscher, der einst Waffenschmied des Ordens war. Morvath gab ihm Sternenstaub statt Eisen, und er vergaß, wie Eisen sich anfühlt.', 'A Hunter who was once the Order’s weaponsmith. Morvath gave him stardust instead of iron, and he forgot how iron feels.') },
  { id: 'l3_ash_rider', ch: 3, kind: 'person', title: T('Der Aschenreiter', 'The Ash Rider'), text: T('Der schnellste Häscher des Hofes. Wo er reitet, bleibt eine Feuerspur, die Tage braucht, um zu erlöschen.', 'The Court’s fastest Hunter. Where he rides, a trail of fire remains that takes days to die.') },
];
