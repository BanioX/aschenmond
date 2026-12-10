/** Begleiterin Mirela (Kapitel 1). Kampfwerte in src/data/foes.ts unter 'comp_mirela'. */
import type { CompanionDef } from '../../../core/story';

export const MIRELA: CompanionDef = {
  id: 'mirela', npc: 'mirela', foe: 'comp_mirela', quest: 'cq_mirela', elem: 'ice',
  name: ['Mirela', 'Mirela'],
  title: ['Mondhexe aus dem Dornhain', 'Moon witch of the Thornholt'],
  bio: ['Mirela ist um die dreißig und wurde aus dem Dornhain verjagt, weil sie vor dem Rat der Druiden den Mond fragte, warum er stirbt – und keine bequeme Antwort hinnahm. Drei Winter hielt der Fährmann sie im Weidenmoor fest. Sie ist scharfzüngig, stolz und schneller verletzt, als sie zugibt. Ihre jüngere Schwester Ysolde verschwand im Flüsterwald.', 'Mirela is about thirty and was driven out of the Thornholt for asking the moon, before the druids\' council, why it is dying – and refusing any comfortable answer. For three winters the Ferryman kept her trapped in the Willowmoor. She is sharp-tongued, proud and more easily hurt than she admits. Her younger sister Ysolde vanished in the Whisperwood.'],
  style: ['Hält Abstand und wirft Eis- und Lichtkugeln, verlangsamt und friert Gegner ein, heilt Verbündete. Fähigkeit „Mondschleier“: ein Schild aus Mondlicht um die ganze Gruppe.', 'Keeps her distance and hurls ice and light orbs, slowing and freezing foes, healing allies. Ability "Moon Veil": a shield of moonlight around the whole party.'],
  barks: {
    combat: [['Bleib in meinem Licht!', 'Stay in my light!'], ['Friert!', 'Freeze!'], ['Links von dir, du Klotz!', 'On your left, you lump!'], ['Halt sie still, ich ziele.', 'Hold them still, I\'m aiming.']],
    low: [['Ich… brauche einen Moment.', 'I… need a moment.'], ['Mein Licht wird dünn!', 'My light is thinning!']],
    kill: [['Eins weniger.', 'One less.'], ['Schlaf, und bleib liegen.', 'Sleep, and stay down.'], ['Das war für Ysolde.', 'That was for Ysolde.']],
    idle: [['Du gehst wie ein Ochse. Das Moor hört dich eine Meile weit.', 'You walk like an ox. The moor can hear you a mile off.'], ['Riechst du das? Asche und Lilien. Kein gutes Zeichen.', 'Smell that? Ash and lilies. Not a good sign.'], ['Der Mond war früher heller. Ich weiß, jeder sagt das. Aber er war es.', 'The moon used to be brighter. I know, everyone says that. But it was.']],
    ability: ['Unter den Schleier!', 'Under the veil!'],
  },
};
