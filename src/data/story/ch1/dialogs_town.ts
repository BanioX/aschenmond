/** Kapitel 1: Dialoge im Übungshof und in Grauhafen. */
import type { Dialog } from '../../../core/story';
import { bye, n, o } from './dsl';

export const DIALOGS_TOWN: Dialog[] = [
  // ============================================ Edda ==========================================
  {
    id: 'dlg_edda', nodes: [
      n('fin', 'edda', 'Nicht schlecht, Rekrut. Gar nicht schlecht. Die Puppen haben mehr Löcher als mein alter Mantel.', 'Not bad, recruit. Not bad at all. Those dummies have more holes than my old coat.',
        { entry: true, if: [{ flag: 'yard_done' }, { unset: 'edda_done' }], mood: 'smile', next: 'fin2' }),
      n('fin2', 'edda', 'Das hier gehört jetzt dir. Meine erste Medaille. Ich bekam sie in dem Jahr, als der Mond noch weiß war.', 'This is yours now. My first medal. I earned it in the year the moon was still white.',
        { fx: [{ set: 'edda_done' }], opts: [o('Ich trage sie mit Ehre.', 'I will wear it with honour.', 'fin3', { tone: 'kind' }), o('Ich brauche keine Medaillen.', 'I have no need of medals.', 'fin3b', { tone: 'hard' })] }),
      n('fin3', 'edda', 'Ehre ist ein schweres Wort für einen so jungen Hals. Geh zu Kommandant Joram ins Wachthaus. Er hat Arbeit, die keiner sonst will.', 'Honour is a heavy word for so young a neck. Go to Commander Joram at the watchhouse. He has work nobody else wants.',
        { fx: [{ set: 'edda_proud' }] }),
      n('fin3b', 'edda', 'Dann trag sie für mich. Ich will wissen, dass sie noch läuft, wenn ich es nicht mehr tue. Und jetzt ab zu Joram ins Wachthaus.', 'Then wear it for me. I want to know it still walks when I no longer do. Now off to Joram at the watchhouse.',
        { mood: 'sad' }),

      n('done', 'edda', 'Joram wartet nicht gern, Rekrut. Und die Toten auch nicht.', 'Joram does not like to wait, recruit. Neither do the dead.',
        { entry: true, if: [{ flag: 'edda_done' }], opts: [
          o('Du hast meine Mutter gekannt?', 'You knew my mother?', 'mother1', { tone: 'ask', once: true }),
          o('Ich will die Künste noch einmal hören.', 'I want to hear about the arts again.', 'arts', { tone: 'ask' }),
          o('Lass mich noch einmal an die Puppen.', 'Let me at the dummies again.', undefined, { tone: 'deal', fx: [{ train: true }] }),
          bye(),
        ] }),
      n('train', 'edda', 'Die Puppen warten nicht ewig. Na gut, sie schon. Ich nicht.', 'The dummies won\'t wait forever. Well, they will. I won\'t.',
        { entry: true, if: [{ flag: 'met_edda' }, { unset: 'yard_done' }], opts: [
          o('Zeig mir die nächste Lektion.', 'Show me the next lesson.', undefined, { tone: 'deal', fx: [{ train: true }] }),
          o('Erklär mir die Künste noch einmal.', 'Explain the arts to me again.', 'arts', { tone: 'ask' }),
          bye('Gleich.', 'In a moment.'),
        ] }),

      n('intro', 'edda', 'Da ist er ja. Der Fährmannssohn mit dem Mond in der Hand. Komm her, Taren. Zeig mir den Splitter.', 'There he is. The ferryman\'s son with the moon in his hand. Come here, Taren. Show me the splinter.',
        { entry: true, if: [{ unset: 'met_edda' }], next: 'intro2' }),
      n('intro2', 'edda', 'Mondglas. Unter der Haut, und es leuchtet, wenn du zornig wirst. Man erzählt sich Geschichten über dich in der Kaserne.', 'Moon glass. Under the skin, and it glows when you are angry. They tell stories about you in the barracks.',
        { opts: [
          o('Was bedeutet der Splitter?', 'What does the splinter mean?', 'splinter1', { tone: 'ask' }),
          o('Ich habe ihn mir nicht ausgesucht.', 'I did not choose it.', 'intro_hard', { tone: 'hard' }),
          o('Ich bin bereit.', 'I am ready.', 'intro3', { tone: 'kind' }),
        ] }),
      n('splinter1', 'edda', 'Jeder Wächter lernt eine Kunst, wenn er Glück hat zwei. Das Licht in uns reicht nicht für mehr. Bei dir ist es anders. Der Splitter trinkt für dich mit.', 'Every warden learns one art, two if they are lucky. The light in us is not enough for more. With you it is different. The splinter drinks for you.',
        { next: 'intro3' }),
      n('intro_hard', 'edda', 'Niemand sucht sich aus, was ihm in die Hand fällt. Nur, was er damit tut.', 'Nobody chooses what falls into their hand. Only what they do with it.',
        { next: 'intro3' }),
      n('intro3', 'edda', 'Acht Künste also. Klingen und Schilde. Runenwaffen und Verwandlungen. Bogen und Sonderpfeile. Mondkugeln und Beschwörungen. Ich zeige dir die Griffe, die Puppen zeigen dir den Rest.', 'Eight arts, then. Blades and shields. Rune weapons and shapes. Bows and special arrows. Moon orbs and summonings. I show you the grips, the dummies show you the rest.',
        { fx: [{ set: 'met_edda' }], opts: [
          o('Erklär mir die Künste.', 'Explain the arts to me.', 'arts', { tone: 'ask' }),
          o('Fangen wir an.', 'Let us begin.', undefined, { tone: 'deal', fx: [{ train: true }] }),
        ] }),

      n('arts', 'edda', 'Welche willst du hören?', 'Which do you want to hear?', { opts: [
        o('Klingen und Schilde.', 'Blades and shields.', 'a_blade', { tone: 'ask' }),
        o('Runenwaffen und Verwandlungen.', 'Rune weapons and shapes.', 'a_rune', { tone: 'ask' }),
        o('Bogen und Sonderpfeile.', 'Bows and special arrows.', 'a_ranged', { tone: 'ask' }),
        o('Mondkugeln und Beschwörungen.', 'Moon orbs and summonings.', 'a_orb', { tone: 'ask' }),
        o('Die Parade.', 'The parry.', 'a_parry', { tone: 'ask' }),
        o('Genug geredet.', 'Enough talk.', undefined, { tone: 'leave' }),
      ] }),
      n('a_blade', 'edda', 'Die Klinge folgt deiner Hand: nach vorn mit einem Schritt, zur Seite, hinter dich mit einer Drehung. Die rechte Hälfte schlägt, die linke wehrt ab. Halte links, und du blockst, solange dein Atem reicht. Ein Schild macht dasselbe, nur schwerer – oder schneller, je nach Schild.', 'The blade follows your hand: forward with a step, to the side, behind you with a turn. The right half strikes, the left half guards. Hold on the left and you block for as long as your breath lasts. A shield does the same, only heavier – or quicker, depending on the shield.',
        { next: 'arts' }),
      n('a_rune', 'edda', 'Eine Runenwaffe schlägt wie eine Klinge, aber halte sie, und die Rune lädt sich auf. Lass los, und sie fliegt dorthin, wohin du ziehst. Lass sie gleich nach einem Treffer los, und beides wird eins. Links legst du einen Zauber auf die Schneide. Und wer den Splitter hat, kann sogar die Gestalt wechseln – Wolf, Krähe, Stein, Geist. Aber das kostet Mondkraft, solange du es bleibst.', 'A rune weapon strikes like a blade, but hold it and the rune charges. Release it and it flies wherever you pull. Release right after a hit and both become one. On the left you lay a spell upon the edge. And whoever bears the splinter can even change shape – wolf, crow, stone, spirit. But it costs moon-strength for as long as you stay that way.',
        { next: 'arts' }),
      n('a_ranged', 'edda', 'Den Bogen ziehst du in die Richtung, in die du schießen willst. Tipp, und er sucht sich selbst ein Ziel. Halte, und die Sehne spannt sich: mehr Kraft, engeres Ziel. Links rollst du weg und schießt dabei. Sonderpfeile – Feuer, Netz, Silber – sind knapp. Geh sparsam damit um.', 'You draw the bow in the direction you want to shoot. Tap, and it finds a target by itself. Hold, and the string tightens: more force, narrower aim. On the left you roll away and shoot as you go. Special arrows – fire, net, silver – are scarce. Use them sparingly.',
        { next: 'arts' }),
      n('a_orb', 'edda', 'Mondkugeln. Halte, und das Licht sammelt sich: einmal, zweimal, dreimal. Je länger, desto mehr Kraft kostet es – und desto weniger bleibt vom Gegner übrig. Links wirfst du sie auf andere, rechts auf dich selbst: Schutz, Heilung, Stärke, je nach Element. Beschwörungen setzt du, wohin du ziehst, oder dir zu Füßen.', 'Moon orbs. Hold, and the light gathers: once, twice, three times. The longer, the more it costs – and the less is left of your foe. On the left you throw them at others, on the right upon yourself: shelter, healing, strength, depending on the element. Summonings you place wherever you pull, or at your feet.',
        { next: 'arts' }),
      n('a_parry', 'edda', 'Siehst du, wie die Puppe ausholt und gelb aufleuchtet? Genau in dem Augenblick, in dem sie trifft, hebst du die Deckung. Zu früh, und du blockst nur. Genau richtig, und sie taumelt – und dein nächster Hieb sitzt doppelt. Rotes Leuchten heißt: nicht abwehren. Ausweichen.', 'See how the dummy winds up and glows yellow? At the very moment it strikes, you raise your guard. Too early and you merely block. Just right and it staggers – and your next blow lands twice as hard. A red glow means: do not guard. Get out of the way.',
        { next: 'arts' }),

      n('mother1', 'edda', 'Ilse. Sie fuhr die Fähre über den Grauen Sund. In der Nacht des ersten Ascheregens ist sie hinausgefahren, obwohl niemand übersetzen wollte. Man fand das Boot. Nicht sie.', 'Ilse. She ran the ferry across the Grey Sound. On the night of the first ashfall she rowed out, though no one wanted to cross. They found the boat. Not her.',
        { mood: 'sad', fx: [{ set: 'heard_mother_edda' }], opts: [
          o('Warum ist sie hinausgefahren?', 'Why did she row out?', 'mother2', { tone: 'ask' }),
          o('Danke, dass du es mir sagst.', 'Thank you for telling me.', undefined, { tone: 'kind' }),
        ] }),
      n('mother2', 'edda', 'Sie sagte, jemand rufe vom Wasser her. Eine Glocke. Ich habe es damals für Trauer gehalten. Heute… heute höre ich sie selbst manchmal.', 'She said someone was calling from the water. A bell. I took it for grief back then. Today… today I sometimes hear it myself.',
        { mood: 'fear' }),
    ],
  },
  // ============================================ Nils ==========================================
  {
    id: 'dlg_nils', nodes: [
      n('late', 'nils', 'Du hast die Glocke zum Schweigen gebracht? Ich erzähl’s allen. Sie glauben mir nur nie.', 'You silenced the bell? I\'m telling everyone. They never believe me.',
        { entry: true, if: [{ flag: 'bell_silenced' }], mood: 'smile' }),
      n('after', 'nils', 'Edda hat dir ihre Medaille gegeben? Mir hat sie nur einen Eimer gegeben. Zum Putzen.', 'Edda gave you her medal? She only gave me a bucket. For scrubbing.',
        { entry: true, if: [{ flag: 'edda_done' }], opts: [o('Du kommst auch noch dran.', 'Your turn will come.', 'after2', { tone: 'kind' }), bye()] }),
      n('after2', 'nils', 'Wenn die Asche uns lässt. Pass auf dich auf da draußen, Taren.', 'If the ash lets us. Take care out there, Taren.'),
      n('first', 'nils', 'Du bist der mit dem Splitter, oder? Zeig mal! … Leuchtet der echt, wenn du wütend wirst?', 'You\'re the one with the splinter, right? Let\'s see! … Does it really glow when you get angry?',
        { entry: true, opts: [
          o('Nur wenn man mich fragt, ob er leuchtet.', 'Only when people ask whether it glows.', 'first2', { tone: 'hard' }),
          o('Manchmal. Ich weiß nicht, warum.', 'Sometimes. I don\'t know why.', 'first2', { tone: 'kind' }),
        ] }),
      n('first2', 'nils', 'Ha! Schon gut. Ich bin Nils. Ich stehe seit sechs Wochen hier und hab noch keine Puppe umgehauen.', 'Ha! All right. I\'m Nils. I\'ve stood here six weeks and haven\'t knocked a single dummy over yet.', { mood: 'smile' }),
    ],
  },
  // ============================================ Joram =========================================
  {
    id: 'dlg_joram', nodes: [
      n('report', 'joram', 'Du lebst. Und die Glocke schweigt. Ich habe heute Nacht zum ersten Mal seit Wochen durchgeschlafen – bis ein Bote aus Hohenast kam.', 'You live. And the bell is silent. Tonight I slept through for the first time in weeks – until a messenger came from Hohenast.',
        { entry: true, if: [{ quest: 'mq_bellmother', state: 'active', stage: 3 }], next: 'report2' }),
      n('report2', 'joram', 'Die Glockenmutter war nicht allein. Der Mann mit der Maske hat drei Diener, sagen die Stillen. Einer davon hütet den Pass nach Hohenast. Die Wacht dort schweigt seit zehn Tagen.', 'The Bell Mother was not alone. The masked man has three servants, the Silent say. One of them guards the pass to Hohenast. The Watch there has been silent for ten days.',
        { fx: [{ set: 'ch1_reported' }, { scene: 'ch1_end' }], next: 'travel' }),
      n('travel', 'joram', 'Die Straße nach Hohenast führt durch den Pass. Wenn du gehst, geh vorbereitet.', 'The road to Hohenast runs through the pass. If you go, go prepared.',
        { entry: true, if: [{ flag: 'ch1_reported' }], opts: [
          o('Ich breche nach Hohenast auf.', 'I set out for Hohenast.', undefined, { tone: 'deal', fx: [{ goto: 'hohenast', spawn: 'south' }] }),
          o('Ein Prediger hetzt auf dem Markt für den Aschenhof.', 'A preacher in the market is rousing folk for the Ash Court.', 'preacher', { tone: 'hard', if: [{ quest: 'sq_preacher', state: 'active', stage: 2 }, { unset: 'selm_done' }] }),
          bye('Ich habe hier noch zu tun.', 'I still have things to do here.'),
        ] }),

      n('ash', 'joram', 'Du riechst nach Salz und Grab. Erzähl.', 'You smell of salt and grave. Speak.',
        { entry: true, if: [{ quest: 'mq_ash', state: 'active', stage: 3 }], opts: [
          o('Die Toten steigen aus dem Meer. Ivo hört eine Glocke unter dem Wasser.', 'The dead climb out of the sea. Ivo hears a bell beneath the water.', 'ash2', { tone: 'kind' }),
          o('Ich habe sie zurück ins Meer geschickt. Mehr weiß ich nicht.', 'I sent them back into the sea. I know nothing more.', 'ash2', { tone: 'hard' }),
        ] }),
      n('ash2', 'joram', 'Eine Glocke. Die Glockenschwestern der alten Abtei läuteten früher die Gezeiten. Die Abtei ist vor hundert Jahren versunken. Frag Schwester Aune im Tempel – sie kennt die alten Lieder. Und nimm das: Silberspitzen. Gegen die Toten helfen sie besser als Gebete.', 'A bell. The Bell Sisters of the old abbey used to toll the tides. The abbey sank a hundred years ago. Ask Sister Aune at the temple – she knows the old songs. And take these: silver arrowheads. Against the dead they help more than prayers.',
        { fx: [{ set: 'ash_reported' }, { codex: 'lore_abbey' }] }),

      n('brief', 'joram', 'Eddas Wunderkind. Gut. Ich habe keine Zeit für Begrüßungen. Seit drei Nächten fällt die Asche doppelt so dicht, und an den Sturmklippen sind die Ertrunkenen aufgestanden. Zwei meiner Leute sind nicht zurückgekehrt.', 'Edda\'s prodigy. Good. I have no time for greetings. For three nights the ash has fallen twice as thick, and on the Storm Cliffs the drowned have risen. Two of my people have not come back.',
        { entry: true, if: [{ quest: 'mq_ash', state: 'active' }, { unset: 'joram_briefed' }], opts: [
          o('Was soll ich tun?', 'What shall I do?', 'brief2', { tone: 'ask' }),
          o('Warum schickst du einen Rekruten?', 'Why send a recruit?', 'brief_why', { tone: 'hard' }),
        ] }),
      n('brief_why', 'joram', 'Weil meine Ritter Familien haben und du einen Splitter. Hart, aber wahr.', 'Because my knights have families and you have a splinter. Harsh, but true.', { next: 'brief2' }),
      n('brief2', 'joram', 'Geh durchs Westtor zu den Sturmklippen. Ivo, der Leuchtturmwärter, hält noch aus. Finde heraus, woher die Toten kommen, und dünne sie aus.', 'Go through the west gate to the Storm Cliffs. Ivo, the lighthouse keeper, is still holding out. Find out where the dead are coming from, and thin them out.',
        { fx: [{ set: 'joram_briefed' }, { codex: 'lore_grauhafen' }] }),

      n('early', 'joram', 'Du bist noch nicht durch Eddas Hof gegangen. Komm wieder, wenn sie dich für tauglich hält.', 'You have not been through Edda\'s yard yet. Come back when she deems you fit.',
        { entry: true, if: [{ quest: 'mq_ash', state: 'none' }] }),

      n('main', 'joram', 'Rekrut. Was gibt es?', 'Recruit. What is it?', { entry: true, opts: [
        o('Ein Prediger hetzt auf dem Markt für den Aschenhof.', 'A preacher in the market is rousing folk for the Ash Court.', 'preacher', { tone: 'hard', if: [{ quest: 'sq_preacher', state: 'active', stage: 2 }, { unset: 'selm_done' }] }),
        o('Was ist die Silberne Wacht eigentlich noch?', 'What is the Silver Watch, really, these days?', 'order', { tone: 'ask', once: true }),
        o('Weißt du etwas über meine Mutter?', 'Do you know anything about my mother?', 'mother', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('preacher', 'joram', 'Selm? Ich hatte gehofft, er sei nur ein Narr. Ich lasse ihn holen. Die Zellen sind ohnehin leer – die Gefangenen sind an der Aschenfäule gestorben.', 'Selm? I had hoped he was merely a fool. I\'ll have him fetched. The cells are empty anyway – the prisoners died of the ashrot.',
        { mood: 'angry', fx: [{ set: 'selm_exposed' }, { set: 'selm_done' }, { rep: 'order', v: 1 }, { hide: 'selm' }] }),
      n('order', 'joram', 'Dreihundert Jahre lang schützten wir das Reich vor dem, was aus der Dunkelheit kriecht. Jetzt kriecht es aus dem Mond, und wir haben Schulden bei der Glutgilde für jedes Schwert. Wir halten. Mehr kann ich nicht versprechen.', 'For three hundred years we guarded the realm against what crawls out of the dark. Now it crawls out of the moon, and we owe the Ember Guild for every sword. We hold. I can promise no more.',
        { fx: [{ codex: 'lore_order' }], next: 'main' }),
      n('mother', 'joram', 'Die Fährfrau. Ich habe den Bericht geschrieben. „Verschollen auf See.“ Mehr wusste niemand. Manche sagten, sie sei dem Läuten gefolgt. Ich hielt es für Seemannsgarn.', 'The ferrywoman. I wrote the report. "Lost at sea." Nobody knew more. Some said she followed the tolling. I took it for sailors\' tales.',
        { mood: 'sad', next: 'main' }),
    ],
  },
  // ============================================ Aune ==========================================
  {
    id: 'dlg_aune', nodes: [
      n('bell', 'aune', 'Joram schickt dich wegen der Glocke. Ich habe sie auch gehört, im Traum. Sie läutet das Lied der Glockenschwestern – aber rückwärts.', 'Joram sends you about the bell. I have heard it too, in dreams. It tolls the song of the Bell Sisters – but backwards.',
        { entry: true, if: [{ quest: 'mq_bell', state: 'active' }, { unset: 'aune_bell_told' }], next: 'bell2' }),
      n('bell2', 'aune', 'Hier auf dem Altar liegt ein Stück vom ersten Mondglas. Leg deine Hand mit dem Splitter darauf. Wenn Selume dir etwas zeigen will, dann jetzt.', 'Here on the altar lies a shard of the first moon glass. Lay your hand with the splinter upon it. If Selume wishes to show you something, it will be now.',
        { opts: [
          o('Ich lege die Hand auf das Glas.', 'I lay my hand on the glass.', 'bell3', { tone: 'kind', fx: [{ scene: 'ch1_vision' }] }),
          o('Was, wenn es mir schadet?', 'What if it harms me?', 'bell_fear', { tone: 'ask' }),
        ] }),
      n('bell_fear', 'aune', 'Dann schadet es dir. Licht ist geliehen, Taren. Man zahlt es immer zurück.', 'Then it harms you. Light is borrowed, Taren. One always pays it back.',
        { opts: [o('Ich lege die Hand auf das Glas.', 'I lay my hand on the glass.', 'bell3', { tone: 'kind', fx: [{ scene: 'ch1_vision' }] })] }),
      n('bell3', 'aune', 'Du zitterst. Was hast du gesehen?', 'You are trembling. What did you see?', { opts: [
        o('Einen Mann mit einer Maske aus Mondglas. Er wusste meinen Namen.', 'A man with a mask of moon glass. He knew my name.', 'bell4', { tone: 'kind' }),
        o('Nichts. Nur Licht.', 'Nothing. Only light.', 'bell_lie', { tone: 'lie' }),
      ] }),
      n('bell_lie', 'aune', 'Deine Hand lügt schlechter als dein Mund. Der Splitter brennt noch. Gut – behalte es für dich. Aber hör mir zu.', 'Your hand lies worse than your mouth. The splinter still burns. Very well – keep it to yourself. But listen.',
        { next: 'bell4' }),
      n('bell4', 'aune', 'Morvath. So nennen ihn die Stillen. Wenn er die Glocke läuten lässt, dann liegt die Abtei nicht mehr nur im Meer – sie liegt in seiner Hand. Den Weg hinab kennt nur eine Mondhexe. Im Weidenmoor lebt eine, die man aus dem Dornhain verjagt hat: Mirela. Nimm dies mit – das Licht des Tempels. Es wird dir den Weg leuchten.', 'Morvath. That is what the Silent call him. If he has the bell tolling, then the abbey lies no longer only in the sea – it lies in his hand. Only a moon witch knows the way down. In the Willowmoor lives one who was driven out of the Thornholt: Mirela. Take this with you – the light of the temple. It will light your way.',
        { fx: [{ set: 'aune_bell_told' }, { unlock: 'orb:light' }, { codex: 'lore_selume' }, { toast: ['Mondkugel des Lichts erlernt', 'Learned the moon orb of light'] }] }),

      n('main', 'aune', 'Selume segne dich, Taren. Was führt dich in den Tempel?', 'Selume bless you, Taren. What brings you to the temple?', { entry: true, opts: [
        o('Tobs – gibt es ein Mittel gegen die Aschenfäule?', 'Tobs – is there a remedy for the ashrot?', 'tobs', { tone: 'ask', if: [{ quest: 'sq_tobs', state: 'active' }, { unset: 'tobs_asked_aune' }] }),
        o('Hier sind Silber und Knochen für die Salbe.', 'Here are silver and bones for the salve.', 'salve', { tone: 'deal', if: [{ quest: 'sq_tobs', state: 'active' }, { flag: 'tobs_asked_aune' }, { item: 'silver', n: 2 }, { item: 'bone', n: 2 }, { not: { item: 'q_moon_salve' } }], fx: [{ take: 'silver', n: 2 }, { take: 'bone', n: 2 }, { give: 'q_moon_salve' }] }),
        o('Kann ich dir sonst helfen?', 'Can I help you with anything else?', 'book', { tone: 'ask', if: [{ quest: 'sq_book', state: 'none' }] }),
        o('Hier sind drei Seiten der Chronik.', 'Here are three pages of the chronicle.', 'book_done', { tone: 'deal', if: [{ quest: 'sq_book', state: 'active' }, { item: 'q_abbey_page', n: 3 }], fx: [{ take: 'q_abbey_page', n: 3 }, { set: 'book_done' }] }),
        o('Tobs ist eingeschlafen. Für immer.', 'Tobs has fallen asleep. For good.', 'tobs_gone', { tone: 'kind', once: true, if: [{ flag: 'tobs_mercy' }] }),
        o('Erzähl mir von Selume.', 'Tell me about Selume.', 'moon', { tone: 'ask' }),
        bye(),
      ] }),
      n('tobs', 'aune', 'Heilen kann ich sie nicht. Aber aufhalten, vielleicht. Mondsalbe: zwei Stücke Silber, zwei Knochen, zu Asche gebrannt und mit Tempelöl gerührt. Bring mir die Zutaten, und ich rühre sie an.', 'I cannot cure it. But perhaps halt it. Moon salve: two pieces of silver, two bones, burnt to ash and stirred with temple oil. Bring me the ingredients and I will mix it.',
        { fx: [{ set: 'tobs_asked_aune' }, { codex: 'lore_ashrot' }], next: 'main' }),
      n('salve', 'aune', 'Hier. Sie riecht nach Regen auf heißem Stein. Streich sie ihm auf die Schläfen, nicht auf die Wunden.', 'Here. It smells of rain on hot stone. Rub it on his temples, not on the wounds.', { next: 'main' }),
      n('book', 'aune', 'Die Chronik der Glockenschwestern. Jemand hat sie zerrissen und die Seiten verstreut, an den Klippen, im Wald, im Moor. Ich glaube, darin steht, warum die Abtei wirklich sank. Bring mir drei Seiten.', 'The Chronicle of the Bell Sisters. Someone tore it apart and scattered the pages, on the cliffs, in the wood, in the moor. I believe it tells why the abbey truly sank. Bring me three pages.',
        { fx: [{ quest: 'sq_book' }], next: 'main' }),
      n('book_done', 'aune', '„…und die Mutter Oberin sprach: Lasst das Wasser herein, ehe er uns holt.“ Sie haben die Abtei selbst versenkt, Taren. Um etwas einzuschließen. Nimm das Tor der Abtei als Schild – es hat sie hundert Jahre lang gehalten.', '"…and the Mother Superior said: let the water in, before he takes us." They sank the abbey themselves, Taren. To lock something in. Take the abbey gate as your shield – it held them for a hundred years.',
        { next: 'main' }),
      n('tobs_gone', 'aune', 'Du bist bei ihm geblieben. Das ist mehr, als die meisten bekommen. Ich werde seinen Namen in die Mondrolle schreiben – Tobias Graff. Er hat ihn vergessen, wir nicht.', 'You stayed with him. That is more than most are given. I will write his name in the moon roll – Tobias Graff. He forgot it; we will not.',
        { mood: 'sad', next: 'main' }),
      n('moon', 'aune', 'Selume ist kein Gott, auch wenn die Leute beten. Er ist eine Lampe, an der wir alle trinken. Seit sieben Jahren wird das Licht dünner. Bei Vollmond ist er noch stark – dann brennen Licht, Eis und Sturm heller. Bei Neumond gehört die Nacht den Schatten.', 'Selume is no god, though folk pray. He is a lamp we all drink from. For seven years the light has grown thinner. At full moon he is still strong – then light, ice and storm burn brighter. At new moon the night belongs to the shadows.',
        { fx: [{ codex: 'lore_selume' }], next: 'main' }),
    ],
  },
  // ============================================ Orrin =========================================
  {
    id: 'dlg_orrin', nodes: [
      n('main', 'orrin', 'Hm. Bring mir gutes Metall, und ich mache etwas Besseres daraus. Bring mir Geschwätz, und ich mache Funken.', 'Hm. Bring me good metal and I\'ll make something better of it. Bring me chatter and I\'ll make sparks.', { entry: true, opts: [
        o('Zeig mir deine Arbeit.', 'Show me your work.', undefined, { tone: 'deal', fx: [{ smith: true }] }),
        o('Du siehst aus, als bräuchtest du etwas.', 'You look like you need something.', 'silver', { tone: 'ask', if: [{ quest: 'sq_silver', state: 'none' }] }),
        o('Hier ist dein Silber.', 'Here is your silver.', 'silver_given', { tone: 'kind', if: [{ quest: 'sq_silver', state: 'active' }, { item: 'silver', n: 3 }, { unset: 'silver_done' }], fx: [{ take: 'silver', n: 3 }, { unlock: 'shield:tower' }, { rep: 'order', v: 1 }, { set: 'silver_to_order' }, { set: 'silver_done' }] }),
        o('Verkauf mir das Muster für den Turmschild. (150 Gold)', 'Sell me the tower shield pattern. (150 gold)', 'tower_bought', { tone: 'deal', if: [{ flag: 'silver_sold' }, { unset: 'tower_bought' }, { gold: 150 }], fx: [{ gold: -150 }, { unlock: 'shield:tower' }, { set: 'tower_bought' }] }),
        o('Was hält die Glutgilde von der Wacht?', 'What does the Ember Guild think of the Watch?', 'guild', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('silver', 'orrin', 'Ich soll der Wacht zwanzig Turmschilde schmieden, mit Silberrand, damit die Toten sich daran die Finger verbrennen. Aber das Silber ist weg. Ulmer kauft alles auf. Bring mir drei Brocken, und ich zeig dir, wie man einen Turmschild führt.', 'I\'m to forge the Watch twenty tower shields, silver-rimmed, so the dead burn their fingers on them. But the silver is gone. Ulmer buys up all of it. Bring me three pieces and I\'ll show you how to wield a tower shield.',
        { fx: [{ quest: 'sq_silver' }], next: 'main' }),
      n('silver_given', 'orrin', 'Gutes Silber. Weich wie Butter und hart wie ein Eid. Hier – stell dich hinter das. Ein Turmschild hält alles von vorn. Mit dem Rand stößt du zu, wenn du ihn loslässt.', 'Good silver. Soft as butter and hard as an oath. Here – stand behind this. A tower shield stops everything from the front. You strike with the rim when you let go.',
        { mood: 'smile', fx: [{ toast: ['Turmschild erlernt', 'Learned the tower shield'] }], next: 'main' }),
      n('tower_bought', 'orrin', 'Ulmer hat dein Silber, ich hab dein Gold. So dreht sich die Welt. Hier ist das Muster.', 'Ulmer has your silver, I have your gold. That\'s how the world turns. Here is the pattern.', { next: 'main' }),
      n('guild', 'orrin', 'Die Gilde lebt davon, dass die Wacht kämpft. Die Wacht lebt davon, dass die Gilde schmiedet. Und beide tun so, als könnten sie einander nicht leiden. Ich schmiede nur.', 'The Guild lives off the Watch fighting. The Watch lives off the Guild forging. And both pretend they can\'t stand each other. I just forge.',
        { fx: [{ codex: 'lore_guild' }], next: 'main' }),
    ],
  },
  // ============================================ Bertine =======================================
  {
    id: 'dlg_bertine', nodes: [
      n('main', 'bertine', 'Tränke, Pfeile, Verbände! Alles, was der Wächter braucht, um morgen noch Wächter zu sein.', 'Potions, arrows, bandages! Everything a warden needs to still be a warden tomorrow.', { entry: true, opts: [
        o('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_grauhafen' }] }),
        o('Was erzählt man sich in der Stadt?', 'What are people saying in town?', 'rumor', { tone: 'ask' }),
        bye(),
      ] }),
      n('rumor', 'bertine', 'Lene am Hafen redet mit dem Meer. Der kleine Pim sucht seinen Hund. Und der graue Tobs vergisst jeden Tag ein Wort mehr. Ach – und dieser Selm predigt, die Asche sei ein Segen. Ein Segen! Er soll mal mein Brot essen.', 'Lene at the harbour talks to the sea. Little Pim is looking for his dog. And grey Tobs forgets one more word every day. Oh – and that Selm preaches that the ash is a blessing. A blessing! Let him try my bread.',
        { next: 'main' }),
    ],
  },
  // ============================================ Ulmer =========================================
  {
    id: 'dlg_ulmer', nodes: [
      n('main', 'ulmer', 'Ein Wächter. Ihr kämpft, wir zahlen. Oder umgekehrt? Was kann die Gilde für dich tun?', 'A warden. You fight, we pay. Or is it the other way round? What can the Guild do for you?', { entry: true, opts: [
        o('Ich habe drei Silber. Was zahlst du?', 'I have three silver. What will you pay?', 'silver', { tone: 'deal', if: [{ quest: 'sq_silver', state: 'active' }, { item: 'silver', n: 3 }, { unset: 'silver_done' }] }),
        o('Ich habe eine Laterne voller Irrlichter.', 'I have a lantern full of wisps.', 'lantern', { tone: 'deal', if: [{ quest: 'sq_wisps', state: 'active' }, { item: 'q_wisp_lantern' }, { unset: 'wisps_done' }] }),
        o('Warum kauft die Gilde Mondasche?', 'Why does the Guild buy moon ash?', 'ash', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('silver', 'ulmer', 'Zweihundert Gold. Orrin zahlt dir ein Danke und einen Schild. Ich zahle dir zweihundert Gold.', 'Two hundred gold. Orrin pays you a thank-you and a shield. I pay you two hundred gold.', { opts: [
        o('Abgemacht.', 'Deal.', 'silver_sold', { tone: 'deal', fx: [{ take: 'silver', n: 3 }, { gold: 200 }, { rep: 'guild', v: 1 }, { set: 'silver_sold' }, { set: 'silver_done' }] }),
        o('Das Silber gehört der Wacht.', 'The silver belongs to the Watch.', 'main', { tone: 'hard' }),
      ] }),
      n('silver_sold', 'ulmer', 'Ein vernünftiger Mensch. Selten in Uniform.', 'A reasonable person. Rare in a uniform.', { mood: 'smile', next: 'main' }),
      n('lantern', 'ulmer', 'Gebundenes Mondlicht, das von selbst leuchtet? Die Gildenhalle in Hohenast würde dafür ein Fest geben. Zweihundertfünfzig Gold.', 'Bound moonlight that shines on its own? The guildhall in Hohenast would throw a feast for this. Two hundred and fifty gold.', { opts: [
        o('Nimm sie.', 'Take it.', 'lantern_sold', { tone: 'deal', fx: [{ take: 'q_wisp_lantern' }, { gold: 250 }, { rep: 'guild', v: 1 }, { rep: 'moor', v: -1 }, { set: 'wisps_sold' }, { set: 'wisps_done' }] }),
        o('Die Lichter gehören ins Moor.', 'The lights belong in the moor.', 'main', { tone: 'kind' }),
      ] }),
      n('lantern_sold', 'ulmer', 'Hörst du sie summen? Wie Geld.', 'Do you hear them hum? Like coin.', { next: 'main' }),
      n('ash', 'ulmer', 'Weil sie brennt. Heißer als Kohle, länger als Öl. Eine Handvoll heizt eine Schmiede eine Woche lang. Die Wacht sieht einen Fluch. Die Gilde sieht einen Winter, in dem niemand frieren muss.', 'Because it burns. Hotter than coal, longer than oil. A handful heats a forge for a week. The Watch sees a curse. The Guild sees a winter in which no one has to freeze.',
        { fx: [{ codex: 'lore_guild' }], next: 'main' }),
    ],
  },
  // ============================================ Lene ==========================================
  {
    id: 'dlg_lene', nodes: [
      n('turn', 'lene', 'Hast du sie aufgestellt? Brennt sie?', 'Did you set it? Is it burning?',
        { entry: true, if: [{ quest: 'sq_widow', state: 'active', stage: 1 }], opts: [
          o('Sie brennt. Aber Bram ruht nicht. Er geht mit den Ertrunkenen. Hier ist sein Ring.', 'It burns. But Bram does not rest. He walks with the drowned. Here is his ring.', 'truth', { tone: 'kind', fx: [{ take: 'q_bram_ring' }, { set: 'widow_truth' }, { set: 'widow_told' }, { give: 'art_tidebreaker' }] }),
          o('Sie brennt. Er schläft ruhig. Hier ist sein Ring.', 'It burns. He sleeps peacefully. Here is his ring.', 'lie', { tone: 'lie', fx: [{ take: 'q_bram_ring' }, { set: 'widow_lie' }, { set: 'widow_told' }, { gold: 40 }, { give: 'potion_hp', n: 2 }] }),
        ] }),
      n('truth', 'lene', '… Ich habe es gewusst. Ich höre ihn nachts an der Tür kratzen. Danke, dass du mich nicht anlügst. Nimm seinen Säbel – „Gezeitenbrecher“ hat er ihn genannt. Wenn du ihn triffst… gib ihm Ruhe.', '… I knew it. I hear him scratching at the door at night. Thank you for not lying to me. Take his cutlass – "Tidebreaker" he called it. If you meet him… give him rest.',
        { mood: 'sad' }),
      n('lie', 'lene', 'Er schläft. Gut. Dann kann ich auch schlafen. Hier – das ist alles, was ich habe. Danke, Wächter.', 'He sleeps. Good. Then I can sleep too. Here – it is all I have. Thank you, warden.', { mood: 'smile' }),
      n('after_truth', 'lene', 'Ich schließe nachts die Tür nicht mehr ab. Falls er heimkommt. Dumm, oder?', 'I no longer lock the door at night. In case he comes home. Foolish, isn\'t it?',
        { entry: true, if: [{ flag: 'widow_truth' }], mood: 'sad' }),
      n('after_lie', 'lene', 'Ich träume von ihm. Er lächelt. Das hast du mir geschenkt.', 'I dream of him. He smiles. You gave me that.', { entry: true, if: [{ flag: 'widow_lie' }], mood: 'smile' }),
      n('wait', 'lene', 'Das Wrack der „Möwe“ liegt westlich, unter dem Leuchtturm. Bitte.', 'The wreck of the "Gull" lies to the west, below the lighthouse. Please.',
        { entry: true, if: [{ quest: 'sq_widow', state: 'active' }] }),
      n('start', 'lene', 'Du bist von der Wacht. Ihr geht doch zu den Klippen, oder? Wo die „Möwe“ zerschellt ist?', 'You\'re from the Watch. You\'re going to the cliffs, aren\'t you? Where the "Gull" broke apart?',
        { entry: true, opts: [
          o('Was ist mit der „Möwe“?', 'What about the "Gull"?', 'start2', { tone: 'ask' }),
          bye('Später.', 'Later.'),
        ] }),
      n('start2', 'lene', 'Mein Mann Bram war ihr Bootsmann. Vor einem Monat lief sie bei Sturm auf die Klippen. Niemand holt die Toten dort heraus. Wenn wenigstens seine Laterne dort brennen würde, damit er heimfindet…', 'My husband Bram was her bosun. A month ago she ran onto the cliffs in a storm. No one fetches the dead from there. If only his lantern could burn there, so he finds his way home…',
        { mood: 'sad', opts: [
          o('Gib mir die Laterne. Ich stelle sie auf.', 'Give me the lantern. I\'ll set it there.', 'start3', { tone: 'kind', fx: [{ quest: 'sq_widow' }, { give: 'q_bram_lantern' }] }),
          o('Die Toten finden längst von selbst heim.', 'The dead find their way home well enough already.', undefined, { tone: 'hard' }),
        ] }),
      n('start3', 'lene', 'Danke. Sie ist schwer, weil ich Öl für drei Nächte hineingefüllt habe. Das Wrack liegt unter dem Leuchtturm.', 'Thank you. It\'s heavy – I filled it with oil for three nights. The wreck lies below the lighthouse.'),
    ],
  },
  // ============================================ Gerrit ========================================
  {
    id: 'dlg_gerrit', nodes: [
      n('turn', 'gerrit', 'Die Krebse sind weg? Bei Selume. Dann… dann muss ich dir was sagen, bevor du es von Ulmer hörst.', 'The crabs are gone? By Selume. Then… then I must tell you something before you hear it from Ulmer.',
        { entry: true, if: [{ quest: 'sq_crabs', state: 'active', stage: 1 }], next: 'turn2' }),
      n('turn2', 'gerrit', 'Ich fange keine Fische mehr. Ich fange Asche. Sie sammelt sich in den Netzen wie Schlick, und Ulmer zahlt gut dafür. Die Wacht würde sagen, ich handle mit dem Fluch.', 'I don\'t catch fish anymore. I catch ash. It gathers in the nets like silt, and Ulmer pays well for it. The Watch would say I\'m trading in the curse.',
        { opts: [
          o('Dein Geheimnis ist bei mir sicher.', 'Your secret is safe with me.', 'secret', { tone: 'kind', fx: [{ set: 'gerrit_secret' }, { set: 'crabs_done' }, { rep: 'guild', v: 1 }] }),
          o('Hör damit auf. Das Zeug macht Menschen krank.', 'Stop it. That stuff makes people sick.', 'quit', { tone: 'hard', fx: [{ set: 'gerrit_quits' }, { set: 'crabs_done' }, { rep: 'order', v: 1 }] }),
        ] }),
      n('secret', 'gerrit', 'Du bist in Ordnung, Wächter. Hier, alte Netzschnur, in Pfeile geknüpft. Ein Fang, der nicht entkommt.', 'You\'re all right, warden. Here, old net cord knotted onto arrows. A catch that won\'t get away.', { mood: 'smile' }),
      n('quit', 'gerrit', '… Und wovon soll ich leben? Gut. Gut, ich hör auf. Nimm das hier – Netzpfeile. Vielleicht fängst du damit was Besseres.', '… And what am I supposed to live on? Fine. Fine, I\'ll stop. Take these – net arrows. Maybe you\'ll catch something better with them.', { mood: 'sad' }),
      n('after', 'gerrit', 'Die See ist ruhiger, seit die Glocke schweigt. Aber grau ist sie immer noch.', 'The sea is calmer since the bell went silent. But grey it still is.', { entry: true, if: [{ flag: 'bell_silenced' }] }),
      n('after2', 'gerrit', 'Die Netze halten wieder. Danke noch mal.', 'The nets hold again. Thanks again.', { entry: true, if: [{ quest: 'sq_crabs', state: 'done' }] }),
      n('wait', 'gerrit', 'Fünf Krebse, mindestens. Unten am Strand, wo die Planken liegen.', 'Five crabs, at least. Down on the beach where the planks lie.', { entry: true, if: [{ quest: 'sq_crabs', state: 'active' }] }),
      n('start', 'gerrit', 'Siehst du die Netze? Zerfetzt. Wrackkrebse, groß wie Hunde. Sie sitzen an den Klippen und schneiden alles klein, was ich auslege.', 'See the nets? Shredded. Wreck crabs, big as dogs. They sit on the cliffs and cut up everything I lay out.',
        { entry: true, opts: [
          o('Ich kümmere mich darum.', 'I\'ll deal with it.', 'start2', { tone: 'kind', fx: [{ quest: 'sq_crabs' }] }),
          bye('Viel Glück damit.', 'Good luck with that.'),
        ] }),
      n('start2', 'gerrit', 'Von vorn beißt du dir an denen die Zähne aus. Geh ihnen in die Seite.', 'From the front you\'ll break your teeth on them. Go for the flank.'),
    ],
  },
  // ============================================ Tobs ==========================================
  {
    id: 'dlg_tobs', nodes: [
      n('saved', 'tobs', 'Tobias. Mein Name ist Tobias Graff. Ich habe ihn heute Morgen wiedergefunden, unter dem Kissen. Danke.', 'Tobias. My name is Tobias Graff. I found it again this morning, under the pillow. Thank you.',
        { entry: true, if: [{ flag: 'tobs_saved' }], mood: 'smile' }),
      n('salve', 'tobs', 'Das riecht… nach Regen. Nach früher.', 'That smells… of rain. Of before.',
        { entry: true, if: [{ quest: 'sq_tobs', state: 'active' }, { item: 'q_moon_salve' }], opts: [
          o('Halt still. Es ist Mondsalbe.', 'Hold still. It\'s moon salve.', 'salve2', { tone: 'kind', fx: [{ take: 'q_moon_salve' }, { set: 'tobs_saved' }, { set: 'tobs_done' }, { rep: 'order', v: 1 }] }),
        ] }),
      n('salve2', 'tobs', 'Kalt… und dann warm. Das Grau zieht sich zurück. Ich… ich weiß wieder, wie meine Tochter heißt.', 'Cold… and then warm. The grey is receding. I… I remember my daughter\'s name again.', { mood: 'smile' }),
      n('wait', 'tobs', 'Du kommst wieder? Du kommst doch wieder?', 'You\'re coming back? You are coming back?',
        { entry: true, if: [{ quest: 'sq_tobs', state: 'active' }], opts: [
          o('Ich komme wieder. Mit einem Mittel.', 'I\'ll come back. With a remedy.', undefined, { tone: 'kind' }),
          o('Willst du, dass ich bei dir bleibe, bis es vorbei ist?', 'Do you want me to stay with you until it\'s over?', 'mercy', { tone: 'ask' }),
        ] }),
      n('start', 'tobs', 'Wie hieß ich gleich? Gestern wusste ich es noch. Die Asche nimmt die Wörter zuerst. Dann die Gesichter. Dann…', 'What was my name again? Yesterday I still knew. The ash takes words first. Then faces. Then…',
        { entry: true, opts: [
          o('Ich suche ein Mittel für dich.', 'I\'ll look for a remedy for you.', 'start_help', { tone: 'kind', fx: [{ quest: 'sq_tobs' }] }),
          o('Willst du, dass ich bei dir bleibe, bis es vorbei ist?', 'Do you want me to stay with you until it\'s over?', 'mercy', { tone: 'ask' }),
          bye('Es tut mir leid.', 'I\'m sorry.'),
        ] }),
      n('start_help', 'tobs', 'Die Priesterin… die weiße Frau im Tempel. Sie weiß viel. Frag sie.', 'The priestess… the white woman in the temple. She knows much. Ask her.'),
      n('mercy', 'tobs', 'Ja. Ich habe Angst, allein zu vergessen. Setz dich. Erzähl mir vom Mond, wie er früher war.', 'Yes. I am afraid of forgetting alone. Sit. Tell me of the moon, as it used to be.',
        { mood: 'sad', opts: [
          o('Ich bleibe. Bis zum Morgen.', 'I\'ll stay. Until morning.', 'mercy2', { tone: 'kind', fx: [{ set: 'tobs_mercy' }, { quest: 'sq_tobs', to: 'done' }] }),
          o('Noch nicht. Es gibt vielleicht Hoffnung.', 'Not yet. There may be hope.', undefined, { tone: 'ask' }),
        ] }),
      n('mercy2', '', 'Du erzählst ihm vom weißen Mond, bis seine Atemzüge langsamer werden. Am Morgen ist sein Platz an der Mauer leer, nur ein Häufchen Asche liegt noch dort.', 'You tell him of the white moon until his breaths grow slow. In the morning his place by the wall is empty; only a small heap of ash remains.',
        { fx: [{ hide: 'tobs' }] }),
    ],
  },
  // ============================================ Selm ==========================================
  {
    id: 'dlg_selm', nodes: [
      n('turn', 'selm', 'Du warst bei den Dornen. Ich sehe es an deinen Stiefeln. Nun? Bist du gekommen, um mich zu holen oder um zuzuhören?', 'You were with the thorns. I can see it on your boots. Well? Have you come to take me or to listen?',
        { entry: true, if: [{ quest: 'sq_preacher', state: 'active', stage: 2 }, { unset: 'selm_done' }], opts: [
          o('Ich bin einer von euch. Der Dornvater hat mir sein Zeichen gegeben.', 'I am one of you. The Thornfather gave me his sigil.', 'trust', { tone: 'lie', if: [{ flag: 'cult_feigned' }, { item: 'q_cult_sigil' }], fx: [{ set: 'selm_trusts' }, { set: 'selm_done' }, { give: 'potion_mp', n: 2 }, { codex: 'lore_court_creed' }] }),
          o('Verschwinde aus Grauhafen, bevor die Wacht dich holt.', 'Leave Grauhafen before the Watch comes for you.', 'spared', { tone: 'kind', fx: [{ set: 'selm_spared' }, { set: 'selm_done' }, { rep: 'court', v: 1 }, { codex: 'lore_court_creed' }] }),
          o('Ich melde dich Kommandant Joram.', 'I am reporting you to Commander Joram.', 'threat', { tone: 'hard' }),
        ] }),
      n('trust', 'selm', 'Dann weißt du es schon: Die Glocke ruft die Toten nicht aus Bosheit. Sie ruft sie heim. Der Meister wird den Mond selbst trinken, und dann wird niemand mehr zaubern müssen, niemand mehr Licht stehlen. Nur noch einer. Für alle.', 'Then you already know: the bell does not call the dead out of malice. It calls them home. The Master will drink the moon himself, and then no one will have to work magic anymore, no one will steal light anymore. Only one. For all.',
        { next: 'trust2' }),
      n('trust2', 'selm', 'Nimm das. Für die Nacht, wenn du müde wirst. Und wenn du die Glockenmutter triffst – knie.', 'Take this. For the night, when you grow tired. And when you meet the Bell Mother – kneel.'),
      n('spared', 'selm', 'Gnade. Wie seltsam von einem Wächter. Ich gehe nach Lichtwacht – dort sind die Leute müder als hier. Vielleicht sehen wir uns wieder, Taren.', 'Mercy. How strange from a warden. I\'ll go to Lichtwacht – the people there are wearier than here. Perhaps we\'ll meet again, Taren.',
        { fx: [{ hide: 'selm' }] }),
      n('threat', 'selm', 'Tu, was du musst. Die Wahrheit sitzt gern in Zellen. Sie hat dort Zeit zum Nachdenken.', 'Do what you must. Truth likes sitting in cells. It has time to think there.'),
      n('wait', 'selm', 'Die Dornenlichtung, im Norden des Flüsterwalds. Wenn der Nebel singt, bist du richtig.', 'The thorn clearing, in the north of the Whisperwood. When the mist sings, you are in the right place.',
        { entry: true, if: [{ quest: 'sq_preacher', state: 'active' }, { unset: 'selm_done' }] }),
      n('main', 'selm', 'Hört, ihr Müden! Die Asche ist kein Fluch. Sie ist der Staub eines Gottes, der stirbt, damit ein besserer kommt. Fürchtet euch nicht vor dem grauen Mond!', 'Hear me, you weary! The ash is no curse. It is the dust of a god who dies so that a better one may come. Do not fear the grey moon!',
        { entry: true, opts: [
          o('Wer ist dieser bessere Gott?', 'Who is this better god?', 'sermon', { tone: 'ask' }),
          o('Deine Asche hat Tobs den Namen genommen.', 'Your ash took Tobs\'s name.', 'argue', { tone: 'hard' }),
          bye(),
        ] }),
      n('sermon', 'selm', 'Einer, der den Mond trägt, statt an ihm zu saugen. Mehr darf ich auf dem Markt nicht sagen. Aber wer mehr hören will, kommt zur Dornenlichtung im Flüsterwald.', 'One who bears the moon rather than suckling at it. More I may not say in the market. But whoever wants to hear more comes to the thorn clearing in the Whisperwood.',
        { opts: [
          o('Ich komme.', 'I\'ll come.', 'invite', { tone: 'deal', if: [{ quest: 'sq_preacher', state: 'none' }], fx: [{ quest: 'sq_preacher' }] }),
          bye('Vielleicht.', 'Perhaps.'),
        ] }),
      n('invite', 'selm', 'Wenn der Nebel singt. Komm allein – oder komm ehrlich.', 'When the mist sings. Come alone – or come honest.'),
      n('argue', 'selm', 'Tobs hat vergessen, wie man leidet. Ist das so schlimm? Komm zur Dornenlichtung im Flüsterwald, und ich zeige dir, was die Wacht dir verschweigt.', 'Tobs has forgotten how to suffer. Is that so terrible? Come to the thorn clearing in the Whisperwood and I\'ll show you what the Watch keeps from you.',
        { opts: [
          o('Ich sehe es mir an.', 'I\'ll take a look.', 'invite', { tone: 'deal', if: [{ quest: 'sq_preacher', state: 'none' }], fx: [{ quest: 'sq_preacher' }] }),
          bye(),
        ] }),
    ],
  },
  // ============================================ Pim / Marta ===================================
  {
    id: 'dlg_pim', nodes: [
      n('turn', 'pim', 'Krümel! Krümel ist zurück! Er hat sich vor die Tür gelegt, als wär nichts gewesen! Hast du die Lichter gesehen? Sind sie Feen?', 'Crumb! Crumb is back! He lay down in front of the door as if nothing happened! Did you see the lights? Are they fairies?',
        { entry: true, if: [{ quest: 'sq_pim', state: 'active' }, { flag: 'dog_found' }], mood: 'smile', opts: [
          o('Sie sind gefährlich, Pim. Lauf ihnen nie nach.', 'They are dangerous, Pim. Never follow them.', 'warned', { tone: 'hard', fx: [{ set: 'pim_warned' }, { set: 'pim_done' }] }),
          o('Sie sind wunderschön. Aber nur von Weitem.', 'They are beautiful. But only from afar.', 'brave', { tone: 'kind', fx: [{ set: 'pim_brave' }, { set: 'pim_done' }] }),
        ] }),
      n('warned', 'pim', 'Na gut… Ich bleib hier. Ich pass auf Krümel auf und Krümel auf mich.', 'All right… I\'ll stay here. I\'ll watch Crumb and Crumb will watch me.'),
      n('brave', 'pim', 'Wenn ich groß bin, werd ich Wächter. Mit einem Splitter. Mama sagt, das geht nicht. Wir werden sehen!', 'When I\'m grown, I\'ll be a warden. With a splinter. Mum says you can\'t. We\'ll see!', { mood: 'smile' }),
      n('after', 'pim', 'Krümel kann jetzt Pfötchen geben! Na ja, fast.', 'Crumb can give paw now! Well, almost.', { entry: true, if: [{ quest: 'sq_pim', state: 'done' }], mood: 'smile' }),
      n('wait', 'pim', 'Er ist nach Osten gelaufen, ins Moor, wo die Lichter tanzen. Bitte beeil dich!', 'He ran east, into the moor, where the lights dance. Please hurry!', { entry: true, if: [{ quest: 'sq_pim', state: 'active' }] }),
      n('start', 'pim', 'Bist du ein echter Wächter? Mein Hund Krümel ist weg! Er ist den Lichtern nachgelaufen, durchs Südtor ins Moor!', 'Are you a real warden? My dog Crumb is gone! He ran after the lights, through the south gate into the moor!',
        { entry: true, opts: [
          o('Ich bringe ihn dir zurück.', 'I\'ll bring him back to you.', 'start2', { tone: 'kind', fx: [{ quest: 'sq_pim' }] }),
          o('Hunde finden von selbst heim.', 'Dogs find their own way home.', undefined, { tone: 'hard' }),
        ] }),
      n('start2', 'pim', 'Er ist braun und frech und frisst Stiefel! Du erkennst ihn sofort!', 'He\'s brown and cheeky and eats boots! You\'ll know him straight away!', { mood: 'smile' }),
    ],
  },
  {
    id: 'dlg_marta', nodes: [
      n('after', 'marta', 'Du hast Pims Hund zurückgebracht. Er hat zum ersten Mal seit Wochen gelacht. Hier, ein Heiltrank. Mehr haben wir nicht, aber nimm ihn.', 'You brought Pim\'s dog back. He laughed for the first time in weeks. Here, a healing draught. It\'s all we have, but take it.',
        { entry: true, if: [{ quest: 'sq_pim', state: 'done' }], mood: 'smile' }),
      n('main', 'marta', 'Pim hört nicht. Er will immer raus, auch wenn es aschelt. Sein Vater war genauso. Der ist mit der „Möwe“ gefahren.', 'Pim doesn\'t listen. He always wants to go out, even when it\'s ashing. His father was just the same. He sailed on the "Gull".',
        { entry: true, mood: 'sad' }),
    ],
  },
  // ============================================ Wachen / Wilke ================================
  {
    id: 'dlg_guard', nodes: [
      n('main', '', 'Die Wache mustert dich und nickt knapp.', 'The guard looks you over and gives a curt nod.', { entry: true, opts: [
        o('Wohin führen die Tore?', 'Where do the gates lead?', 'gates', { tone: 'ask' }),
        bye(),
      ] }),
      n('gates', '', '„Westtor: Sturmklippen und der Leuchtturm. Osttor: Flüsterwald. Südtor: das Weidenmoor. Und der Hof der Wacht liegt am Hafen, im Norden.“', '"West gate: the Storm Cliffs and the lighthouse. East gate: the Whisperwood. South gate: the Willowmoor. And the Watch yard lies by the harbour, to the north."',
        { next: 'main' }),
    ],
  },
  {
    id: 'dlg_wilke', nodes: [
      n('main', 'wilke', 'Früher war der Mond weiß wie Milch, Junge. Wir haben bei Vollmond auf den Dächern getanzt. Heute schließen wir die Läden.', 'The moon used to be white as milk, boy. We danced on the rooftops at full moon. Today we shutter the windows.',
        { entry: true, opts: [
          o('Hast du meine Mutter gekannt? Ilse, die Fährfrau?', 'Did you know my mother? Ilse, the ferrywoman?', 'mother', { tone: 'ask', once: true }),
          o('Was ist in der ersten Nacht der Asche geschehen?', 'What happened on the first night of the ash?', 'night', { tone: 'ask', once: true }),
          bye(),
        ] }),
      n('mother', 'wilke', 'Ilse? Natürlich. Sie hat mir jeden Winter Holz übergesetzt und nie Geld genommen. In der letzten Nacht sah ich sie am Kai. Sie sagte: „Die Glocke läutet für mich, Wilke.“ Dann fuhr sie hinaus. Ihr Licht ging nach Westen, zu den Klippen.', 'Ilse? Of course. She ferried firewood for me every winter and never took a coin. On the last night I saw her on the quay. She said: "The bell is tolling for me, Wilke." Then she rowed out. Her light went west, toward the cliffs.',
        { mood: 'sad', fx: [{ set: 'heard_mother_wilke' }], next: 'main' }),
      n('night', 'wilke', 'Es war still. Kein Wind. Dann fing es an zu schneien – nur dass der Schnee warm war und nach Kerzen roch. Am Morgen standen die ersten Toten auf dem Friedhof. Sie wussten nicht, wo sie hinsollten.', 'It was still. No wind. Then it began to snow – only the snow was warm and smelled of candles. In the morning the first dead stood in the graveyard. They didn\'t know where to go.',
        { fx: [{ codex: 'lore_velgrund' }], next: 'main' }),
    ],
  },
];
