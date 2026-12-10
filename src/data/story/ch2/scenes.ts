/** Kapitel 2 – Zwischensequenzen und Kodex */
import type { SceneDef } from '../../../core/story';
import type { LoreEntry } from '../index';
import { say, T } from './kit';

export const SCENES2: SceneDef[] = [
  {
    id: 'sc2_title', steps: [
      { music: 'town2' },
      { title: T('Kapitel 2', 'Chapter 2'), sub: T('Eisen und Schweigen', 'Iron and Silence') },
      { image: 'ch2_title', text: T('Der Weg nach Osten führt über das Gebirge. Dort, wo der Schnee grau fällt, steht Hohenast – und dahinter ein Kloster, in dem man seit dreihundert Jahren schweigt.', 'The road east leads over the mountains. Where the snow falls grey stands Hohenast – and beyond it a monastery where no one has spoken for three hundred years.') },
    ],
  },
  {
    id: 'sc2_salt_widow', steps: [
      { cam: [46, 46, 1.4, 1.2] },
      { shake: 0.3 },
      say('salt_widow', 'Hörst du es singen? Das Salz kennt jedes Lied, das in diesen Stollen geweint wurde. Ich lehre es neue.', 'Do you hear it singing? The salt knows every song ever wept in these tunnels. I am teaching it new ones.'),
      say('hero', 'Gib mir das Siegel.', 'Give me the seal.'),
      say('salt_widow', 'Das Schweigesiegel? Komm und hol es aus meiner Brust, Kind des Fährmanns.', 'The Seal of Silence? Come and take it out of my chest, ferryman’s child.', 'angry'),
    ],
  },
  {
    id: 'sc2_raven_lord', steps: [
      { cam: [12, 9, 1.4, 1.2] },
      say('raven_lord', 'Ein Bote ohne Flügel. Wie rührend. Weißt du, was Raben mit Boten tun? Sie fressen zuerst die Augen. Augen sehen zu viel.', 'A messenger without wings. How touching. Do you know what ravens do with messengers? They eat the eyes first. Eyes see too much.'),
      say('raven_lord', 'Ich halte hundert Eide in meinen Krallen. Deiner wäre der hunderterste.', 'I hold a hundred oaths in my claws. Yours would be the hundred and first.', 'angry'),
    ],
  },
  {
    id: 'sc2_shepherd', steps: [
      { music: 'boss' },
      { cam: [30, 9, 1.3, 1.5] },
      { image: 'ch2_shepherd', text: T('Herdenglocken. Hunderte. Zwischen den Säulen stehen Eisenknechte in Reihen, die Köpfe gesenkt. Über ihnen ein Riese in verschweißter Rüstung, einen Hirtenhaken so lang wie ein Mast in der Hand.', 'Herd bells. Hundreds of them. Between the pillars stand iron thralls in rows, heads bowed. Above them a giant in welded armour, a shepherd’s crook as long as a mast in his hand.') },
      say('iron_shepherd', 'Verirrt. Ein verirrtes … Schaf. Komm in die Herde. In der Herde friert keiner.', 'Lost. A lost … sheep. Come into the herd. In the herd, no one freezes.'),
      { shake: 0.6 },
      say('iron_shepherd', 'KOMM IN DIE HERDE!', 'COME INTO THE HERD!', 'angry'),
    ],
  },
  {
    id: 'sc2_morvath', steps: [
      { flash: '#c8d8ff' },
      { cam: [11, 30, 1.6, 1] },
      say('', 'Das Mondglas über der Archivtür leuchtet auf. Darin: ein Gesicht hinter einer gesprungenen Maske.', 'The moon-glass above the archive door lights up. Within: a face behind a cracked mask.'),
      say('morvath', 'Taren. Fährmannssohn. Splitterträger. Ich habe lange darauf gewartet, dass jemand diese Tür öffnet, der nicht schweigt.', 'Taren. Ferryman’s son. Shard-bearer. I have waited a long time for someone who does not keep silent to open this door.'),
      say('hero', 'Du bist Morvath.', 'You are Morvath.'),
      say('morvath', 'Ich bin der einzige Erwachsene in einem Reich voller Kinder, die mit Feuer spielen. Lies die Schriften, wenn du kannst. Dann wirst du verstehen, warum der Mond sterben muss – und wer ihn ersetzen wird.', 'I am the only adult in a realm full of children playing with fire. Read the scriptures if you can. Then you will understand why the moon must die – and who will replace it.'),
      say('morvath', 'Oder verbrenne sie. Auch das wäre eine Antwort. Eine feige.', 'Or burn them. That too would be an answer. A cowardly one.'),
      { flash: '#ffffff' },
    ],
  },
  {
    id: 'sc2_after_shepherd', steps: [
      { cam: [30, 9, 1.2, 1.2] },
      say('', 'Eine nach der anderen verstummen die Herdenglocken. Die Eisenknechte senken ihre Waffen und bleiben stehen, als hätte jemand vergessen, sie weiterzuziehen.', 'One by one the herd bells fall silent. The iron thralls lower their weapons and stand still, as if someone had forgotten to wind them.'),
      say('hero', 'Haller muss es erfahren.', 'Haller has to know.'),
    ],
  },
  {
    id: 'sc2_end', steps: [
      { image: 'ch2_end', text: T('In Hohenast fällt der Schnee wieder weiß. Auf dem Wagen nach Osten liegt Stroh, und zwischen den Säcken schläft Brannoc mit offenem Mund. Am Horizont, unter dem grauen Mond, glimmt die Narbe.', 'In Hohenast the snow falls white again. The wagon east is bedded with straw, and between the sacks Brannoc sleeps with his mouth open. On the horizon, beneath the grey moon, the Scar glows.') },
      { music: 'none' },
    ],
  },
];

export const LORE2: LoreEntry[] = [
  { id: 'l2_hohenast', ch: 2, kind: 'place', title: T('Hohenast', 'Hohenast'), text: T('Die Stadt am Pass lebt vom Salz und vom Durchzug. Ihre Mauern sind dicker als ihre Gastfreundschaft, aber wer den Winter übersteht, gehört dazu.', 'The town at the pass lives on salt and on travellers. Its walls are thicker than its hospitality, but whoever survives a winter belongs.') },
  { id: 'l2_still', ch: 2, kind: 'faction', title: T('Die Stillen', 'The Silent'), text: T('Mönche, die seit dreihundert Jahren schweigen. Sie bewahren das Archiv des Silbernen Zirkels – und das Wissen, warum es verschlossen bleiben sollte. Nur ihre Hüterin spricht, und auch das ungern.', 'Monks who have been silent for three hundred years. They guard the archive of the Silver Circle – and the knowledge of why it should stay shut. Only their Keeper speaks, and reluctantly.') },
  { id: 'l2_thralls', ch: 2, kind: 'world', title: T('Eisenknechte', 'Iron Thralls'), text: T('Soldaten der Silbernen Wacht, in deren Rüstung die Mondasche eingedrungen ist. Das Metall ist mit ihnen verwachsen. Sie gehorchen dem, der am lautesten ruft.', 'Soldiers of the Silver Watch whose armour the moon-ash seeped into. The metal has grown into them. They obey whoever calls the loudest.') },
  { id: 'l2_shepherd', ch: 2, kind: 'person', title: T('Corvin, der Eisenhirte', 'Corvin, the Iron Shepherd'), text: T('Einst Hauptmann der Wacht und Brannocs Freund. Er blieb, als Brannoc ging, und hielt den Befehl aus, den der andere nicht ertrug. Die Asche machte aus seinem Pflichtgefühl einen Hirtenhaken.', 'Once a captain of the Watch and Brannoc’s friend. He stayed when Brannoc left and endured the order the other could not bear. The ash turned his sense of duty into a shepherd’s crook.') },
  { id: 'l2_widow', ch: 2, kind: 'person', title: T('Die Salzwitwe', 'The Salt Widow'), text: T('Eine Häscherin Morvaths. Sie verlor ihren Mann in einem Stolleneinsturz, den die Gilde vertuschte, und sang so lange zum Salz, bis es antwortete.', 'One of Morvath’s Hunters. She lost her husband in a tunnel collapse the Guild covered up, and sang to the salt until it answered.') },
  { id: 'l2_raven', ch: 2, kind: 'person', title: T('Rabenfürst Vael', 'Raven Lord Vael'), text: T('Ein Häscher, der Eide sammelt wie andere Münzen. Wer ihm schwört, dem nimmt die Asche nichts – solange Vael lebt.', 'A Hunter who collects oaths the way others collect coins. Whoever swears to him loses nothing to the ash – as long as Vael lives.') },
  { id: 'l2_archive', ch: 2, kind: 'book', title: T('Das Archiv des Zirkels', 'The Archive of the Circle'), text: T('Pergamente über das Trinken des Mondlichts. Zwischen den Formeln immer wieder dasselbe Zeichen: ein Kreis, darin ein Stern, darin ein Auge.', 'Parchments on the drinking of moonlight. Between the formulae, again and again, the same sign: a circle, within it a star, within it an eye.') },
  { id: 'l2_ash_trade', ch: 2, kind: 'world', title: T('Der Aschenhandel', 'The Ash Trade'), text: T('Die Glutgilde kauft Mondasche, wo sie fällt. Gemischt härtet sie Stahl und schärft Runen. Dass ein Reich an seiner eigenen Krankheit verdient, sagt man nicht laut.', 'The Ember Guild buys moon-ash wherever it falls. Mixed, it hardens steel and sharpens runes. That a realm profits from its own sickness is not said aloud.') },
];
