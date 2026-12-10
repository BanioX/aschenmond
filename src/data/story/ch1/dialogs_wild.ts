/** Kapitel 1: Dialoge an den Klippen, im Moor und im Flüsterwald. */
import type { Dialog } from '../../../core/story';
import { bye, n, o } from './dsl';

export const DIALOGS_WILD: Dialog[] = [
  // ============================================ Ivo ===========================================
  {
    id: 'dlg_ivo', nodes: [
      n('after', 'ivo', 'Hörst du das? Nichts. Nur das Meer. Zum ersten Mal seit sieben Jahren nur das Meer.', 'Do you hear that? Nothing. Only the sea. For the first time in seven years, only the sea.',
        { entry: true, if: [{ flag: 'bell_silenced' }], mood: 'smile' }),
      n('gate', 'ivo', 'Das Gezeitentor steht offen. Ich habe die Stufen gesehen, die hinabführen. Sie sind trocken, Wächter. Trocken unter dem Meer.', 'The Tide Gate stands open. I saw the steps leading down. They are dry, warden. Dry beneath the sea.',
        { entry: true, if: [{ flag: 'sea_gate_open' }], mood: 'fear' }),
      n('told', 'ivo', 'Wächter! Endlich einer, der nicht wegläuft. Sie kommen jede Nacht aus dem Wasser, wenn die Glocke schlägt. Ertrunkene. Fischer, Matrosen, Leute, die ich gekannt habe.', 'Warden! At last someone who doesn\'t run. They come out of the water every night when the bell strikes. The drowned. Fishermen, sailors, people I knew.',
        { entry: true, if: [{ quest: 'mq_ash', state: 'active' }, { unset: 'ivo_told' }], mood: 'fear', next: 'told2' }),
      n('told2', 'ivo', 'Die Glocke läutet unter dem Wasser, dort, wo früher die Abtei stand. Westlich von hier gibt es ein altes Tor in den Fels, das Gezeitentor. Verschlossen, seit ich denken kann. Und die Toten… die kommen alle von dort.', 'The bell tolls beneath the water, where the abbey used to stand. West of here there\'s an old gate in the rock, the Tide Gate. Sealed for as long as I can remember. And the dead… they all come from there.',
        { fx: [{ set: 'ivo_told' }, { codex: 'lore_abbey' }], opts: [
          o('Ich halte sie auf.', 'I\'ll stop them.', 'told3', { tone: 'kind' }),
          o('Warum bist du noch hier?', 'Why are you still here?', 'told_why', { tone: 'ask' }),
        ] }),
      n('told_why', 'ivo', 'Weil das Licht brennen muss. Solange es brennt, finden die Lebenden heim. Die Toten brauchen kein Licht.', 'Because the light must burn. As long as it burns, the living find their way home. The dead need no light.',
        { next: 'told3' }),
      n('told3', 'ivo', 'Dann geh. Unten am Strand und zwischen den Gräbern sind die meisten. Und Wächter – sieh ihnen nicht ins Gesicht.', 'Then go. Most of them are down on the beach and among the graves. And warden – don\'t look them in the face.'),
      n('main', 'ivo', 'Das Licht brennt. Es muss brennen.', 'The light burns. It has to burn.', { entry: true, opts: [
        o('Erzähl mir vom Gezeitentor.', 'Tell me about the Tide Gate.', 'gatetale', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('gatetale', 'ivo', 'Mein Großvater sagte, die Glockenschwestern hätten es von innen verschlossen. Nur eine Mondhexe könne es öffnen, mit einem Lied, das rückwärts gesungen wird.', 'My grandfather said the Bell Sisters sealed it from the inside. Only a moon witch could open it, with a song sung backwards.',
        { next: 'main' }),
    ],
  },
  // ============================================ Rauk ==========================================
  {
    id: 'dlg_rauk', nodes: [
      n('spared', 'rauk', 'Welpen gelassen, was? Weich wie Moos. Na schön, das Rudel ist zerschlagen, die Ziegen sind sicher. Fürs Erste. Hier, dein Lohn.', 'Left the cubs, did you? Soft as moss. Fine, the pack is broken, the goats are safe. For now. Here, your pay.',
        { entry: true, if: [{ quest: 'sq_wolves', state: 'active', stage: 2 }, { flag: 'cubs_spared' }], fx: [{ gold: 40 }, { set: 'wolves_done' }] }),
      n('taken', 'rauk', 'Drei Welpen! Die richte ich ab. Zahme Moorwölfe bringen in Grauhafen ein Vermögen als Wachhunde. Hier, dein Anteil.', 'Three cubs! I\'ll train them. Tame moor wolves fetch a fortune in Grauhafen as guard dogs. Here, your share.',
        { entry: true, if: [{ quest: 'sq_wolves', state: 'active', stage: 2 }, { flag: 'cubs_taken' }], mood: 'smile', fx: [{ gold: 90 }, { set: 'wolves_done' }] }),
      n('wait', 'rauk', 'Die Wölfe hausen im Westen. Sechs, mindestens. Und dann such den Bau.', 'The wolves lair in the west. Six at least. Then find the den.', { entry: true, if: [{ quest: 'sq_wolves', state: 'active' }] }),
      n('main', 'rauk', 'Städter. Hmpf. Kaufst du was oder starrst du nur?', 'Townsfolk. Hmph. Are you buying or just staring?', { entry: true, opts: [
        o('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_moor' }] }),
        o('Du siehst nicht glücklich aus.', 'You don\'t look happy.', 'wolves', { tone: 'ask', if: [{ quest: 'sq_wolves', state: 'none' }] }),
        o('Ich suche die Mondhexe.', 'I\'m looking for the moon witch.', 'witch', { tone: 'ask', if: [{ unset: 'mirela_met' }] }),
        bye(),
      ] }),
      n('wolves', 'rauk', 'Glücklich? Die Moorwölfe vom Schwarzwasser holen mir jede Woche eine Ziege. Früher waren sie scheu. Jetzt haben sie graue Augen. Mach dem ein Ende, und ich zahle.', 'Happy? The Blackwater wolves take a goat from me every week. They used to be shy. Now they have grey eyes. Put an end to it and I\'ll pay.',
        { opts: [
          o('Ich kümmere mich darum.', 'I\'ll take care of it.', 'main', { tone: 'deal', fx: [{ quest: 'sq_wolves' }] }),
          o('Nicht meine Ziegen.', 'Not my goats.', 'main', { tone: 'hard' }),
        ] }),
      n('witch', 'rauk', 'Mirela? Die wohnt hinterm Steg, im Süden. Aber da steht der Fährmann. Ohne Gesicht. Wer zu ihr will, kommt nicht zurück. Also: kauf vorher was.', 'Mirela? She lives past the walkway, to the south. But the Ferryman stands there. No face. Whoever wants to reach her doesn\'t come back. So: buy something first.',
        { next: 'main' }),
    ],
  },
  // ============================================ Fenn ==========================================
  {
    id: 'dlg_fenn', nodes: [
      n('turn', 'fenn', 'Ich höre sie. Sie weinen in dem Glas. Gib mir die Laterne, Wächter.', 'I hear them. They are weeping in the glass. Give me the lantern, warden.',
        { entry: true, if: [{ quest: 'sq_wisps', state: 'active' }, { item: 'q_wisp_lantern' }, { unset: 'wisps_done' }], opts: [
          o('Hier. Lass sie frei.', 'Here. Set them free.', 'freed', { tone: 'kind', fx: [{ take: 'q_wisp_lantern' }, { unlock: 'summon:wisp' }, { rep: 'moor', v: 2 }, { set: 'wisps_freed' }, { set: 'wisps_done' }] }),
          o('Noch nicht.', 'Not yet.', undefined, { tone: 'leave' }),
        ] }),
      n('freed', '', 'Fenn zerbricht das Glas auf einem Stein. Ein Dutzend Lichter steigt auf und verteilt sich über dem Moor. Eines bleibt. Es kreist um deinen Kopf wie eine Motte.', 'Fenn shatters the glass on a stone. A dozen lights rise and scatter over the moor. One remains. It circles your head like a moth.',
        { next: 'freed2' }),
      n('freed2', 'fenn', 'Es hat dich gewählt. Ruf es, und es kommt. Irrlichter sind treu, wenn man sie nicht einsperrt.', 'It has chosen you. Call it and it will come. Wisps are loyal, as long as one does not cage them.',
        { mood: 'smile', fx: [{ toast: ['Beschwörung erlernt: Irrlicht', 'Summoning learned: Wisp'] }] }),
      n('sold', 'fenn', 'Du hast das Licht verkauft. An die Gilde, die es in Öfen verbrennt. Ich habe mich in dir getäuscht, Wächter.', 'You sold the light. To the Guild, which burns it in furnaces. I was wrong about you, warden.',
        { entry: true, if: [{ flag: 'wisps_sold' }], mood: 'angry', opts: [bye('…', '…')] }),
      n('wait', 'fenn', 'Der Dornenschrein liegt im Südwesten. Sei vorsichtig – die Jünger hüten ihn.', 'The thorn shrine lies to the south-west. Be careful – the disciples guard it.',
        { entry: true, if: [{ quest: 'sq_wisps', state: 'active' }, { unset: 'wisps_done' }] }),
      n('main', 'fenn', 'Das Moor erinnert sich an jeden Fuß, der es betritt. An deinen auch.', 'The moor remembers every foot that treads it. Yours too.', { entry: true, opts: [
        o('Du siehst besorgt aus, Alter.', 'You look troubled, old one.', 'wisps', { tone: 'ask', if: [{ quest: 'sq_wisps', state: 'none' }] }),
        o('Ich habe die Wolfswelpen verschont.', 'I spared the wolf cubs.', 'cubs', { tone: 'kind', once: true, if: [{ flag: 'cubs_spared' }] }),
        o('Wer ist das Freie Volk?', 'Who are the Free Folk?', 'folk', { tone: 'ask', once: true }),
        o('Warum hat man Mirela verjagt?', 'Why was Mirela driven out?', 'mirela', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('wisps', 'fenn', 'Die Dornenjünger haben Irrlichter gefangen und in eine Laterne gesperrt. Sie trinken ihr Licht, um zu zaubern, ohne den Mond zu fragen. Hol mir die Laterne aus ihrem Schrein im Südwesten.', 'The Thorn Disciples have caught wisps and locked them in a lantern. They drink their light to work magic without asking the moon. Fetch me the lantern from their shrine in the south-west.',
        { opts: [
          o('Ich hole sie.', 'I\'ll fetch it.', 'main', { tone: 'deal', fx: [{ quest: 'sq_wisps' }] }),
          bye('Ein andermal.', 'Another time.'),
        ] }),
      n('cubs', 'fenn', 'Dann wird das Moor sich auch daran erinnern. Gut. Wenn du hier je Hilfe brauchst – sag meinen Namen.', 'Then the moor will remember that as well. Good. If you ever need help here – say my name.',
        { mood: 'smile', fx: [{ rep: 'moor', v: 1 }], next: 'main' }),
      n('folk', 'fenn', 'Die, die keinen König brauchen, keinen Orden und keine Gilde. Wir leben mit dem Wasser, nicht gegen es. Im Dornhain liegen unsere Haine, und die alten Rituale, die älter sind als der Silberne Zirkel.', 'Those who need no king, no order and no guild. We live with the water, not against it. Our groves lie in the Thornholt, with the old rites, older than the Silver Circle.',
        { fx: [{ codex: 'lore_moor' }], next: 'main' }),
      n('mirela', 'fenn', 'Weil sie den Mond fragte, warum er stirbt – laut, vor dem Rat. Und weil sie keine Antwort hören wollte, die ihr nicht gefiel. Sie ist scharf wie Eis. Aber Eis schützt auch, was darunter liegt.', 'Because she asked the moon why it was dying – aloud, before the council. And because she would hear no answer she did not like. She is sharp as ice. But ice also shields what lies beneath.',
        { next: 'main' }),
    ],
  },
  // ============================================ Mirela ========================================
  {
    id: 'dlg_mirela', nodes: [
      n('early', 'mirela', 'Noch einer aus der Stadt. Geh heim, Wächter, bevor das Moor dich behält.', 'Another one from town. Go home, warden, before the moor keeps you.',
        { entry: true, if: [{ unset: 'mirela_met' }, { not: { quest: 'mq_bell', stage: 3 } }], mood: 'angry', opts: [
          o('Ich suche den Weg in die Versunkene Abtei.', 'I\'m looking for the way into the Sunken Abbey.', 'early2', { tone: 'ask' }),
          bye(),
        ] }),
      n('early2', 'mirela', 'Natürlich tust du das. Und ich suche einen warmen Winter. Komm wieder, wenn du weißt, was du da fragst.', 'Of course you are. And I\'m looking for a warm winter. Come back when you know what you\'re asking.'),

      n('meet', 'mirela', 'Du hast den Fährmann zum Schweigen gebracht. Drei Winter lang hat er diesen Steg gehalten, damit niemand zu mir kommt – und ich nicht hinaus.', 'You silenced the Ferryman. For three winters he held this walkway so that no one could reach me – and I could not leave.',
        { entry: true, if: [{ unset: 'mirela_met' }], next: 'meet2' }),
      n('meet2', 'mirela', 'Jetzt sieh mich nicht so an. Ja, ich bin die Hexe. Was will die Wacht von mir?', 'Now don\'t look at me like that. Yes, I\'m the witch. What does the Watch want with me?', { opts: [
        o('Die Glocke unter dem Meer. Aune sagt, nur du kennst den Weg zur Abtei.', 'The bell beneath the sea. Aune says only you know the way to the abbey.', 'meet3', { tone: 'kind' }),
        o('Warum sollte eine verjagte Hexe der Wacht helfen?', 'Why would an outcast witch help the Watch?', 'meet_why', { tone: 'ask' }),
      ] }),
      n('meet_why', 'mirela', 'Sollte sie nicht. Aber die Glocke ruft auch meine Toten. Und meine Schwester ist verschwunden, seit die Kalkfrau im Flüsterwald haust.', 'She shouldn\'t. But the bell calls my dead too. And my sister has been missing since the Lime Woman made her lair in the Whisperwood.',
        { mood: 'sad', next: 'meet3' }),
      n('meet3', 'mirela', 'Das Gezeitentor öffnet sich mit dem Glockenlied, rückwärts gesungen. Ich kenne es. Ich komme mit dir – aber nicht umsonst. Hilf mir, Ysolde zu finden. Meine Schwester. Die Kalkfrau hat sie.', 'The Tide Gate opens with the bell song, sung backwards. I know it. I\'ll come with you – but not for nothing. Help me find Ysolde. My sister. The Lime Woman has her.',
        { opts: [
          o('Abgemacht. Wir finden deine Schwester.', 'Agreed. We\'ll find your sister.', 'join', { tone: 'kind' }),
          o('Die Abtei zuerst. Dann deine Schwester.', 'The abbey first. Then your sister.', 'join', { tone: 'hard' }),
        ] }),
      n('join', 'mirela', 'Gut. Und damit du nicht erfrierst, während ich singe: Halte deine Hand so. Fühlst du die Kälte? Das ist Eis. Du kannst es werfen.', 'Good. And so you don\'t freeze while I sing: hold your hand like this. Feel the cold? That is ice. You can throw it.',
        { fx: [{ set: 'mirela_met' }, { join: 'mirela' }, { unlock: 'orb:ice' }, { quest: 'cq_mirela' }, { codex: 'lore_mirela' }, { toast: ['Mirela schließt sich dir an', 'Mirela joins you'] }] }),

      n('freed', 'mirela', 'Ysolde ist im Dornhain. Sie hat mir geschrieben – drei Zeilen, zwei davon Beleidigungen. Sie wird gesund. Ich… danke dir, Taren.', 'Ysolde is in the Thornholt. She wrote to me – three lines, two of them insults. She\'s going to be well. I… thank you, Taren.',
        { entry: true, if: [{ flag: 'mirela_sister_freed' }, { unset: 'mirela_thanked' }], mood: 'smile', fx: [{ set: 'mirela_thanked' }], next: 'party' }),
      n('rest', 'mirela', 'Rede nicht von ihr. Nicht heute.', 'Don\'t speak of her. Not today.', { entry: true, if: [{ flag: 'mirela_sister_rest' }, { unset: 'mirela_grieved' }], mood: 'sad', fx: [{ set: 'mirela_grieved' }], next: 'party' }),
      n('party', 'mirela', 'Was ist, Wächter?', 'What is it, warden?', { entry: true, if: [{ flag: 'mirela_met' }], opts: [
        o('Komm mit mir.', 'Come with me.', undefined, { tone: 'kind', if: [{ not: { companion: 'mirela' } }], fx: [{ join: 'mirela' }] }),
        o('Wo finden wir Ysolde?', 'Where will we find Ysolde?', 'sister', { tone: 'ask', if: [{ quest: 'cq_mirela', state: 'active' }] }),
        o('Was ist eine Mondhexe?', 'What is a moon witch?', 'witch', { tone: 'ask', once: true }),
        o('Was hältst du von meinem Splitter?', 'What do you make of my splinter?', 'splinter', { tone: 'ask', once: true }),
        bye(),
      ] }),
      n('sister', 'mirela', 'In der Kalkgrube, im Nordosten des Flüsterwalds. Die Kalkfrau schließt Menschen in Kalk und Frost ein, bis sie aussehen wie Statuen. Manche leben noch darin.', 'In the lime pit, in the north-east of the Whisperwood. The Lime Woman seals people in lime and frost until they look like statues. Some still live inside.',
        { mood: 'fear', next: 'party' }),
      n('witch', 'mirela', 'Jemand, der dem Mond zuhört, statt nur an ihm zu trinken. Die Ältesten nennen das Hochmut. Ich nenne es Höflichkeit.', 'Someone who listens to the moon instead of only drinking from it. The elders call that arrogance. I call it manners.',
        { next: 'party' }),
      n('splinter', 'mirela', 'Er singt. Leise, aber ich höre ihn. Mondglas singt nur, wenn es sich an etwas erinnert. Die Frage ist, woran.', 'It sings. Quietly, but I hear it. Moon glass only sings when it remembers something. The question is what.',
        { next: 'party' }),
    ],
  },
  // ============================================ Tiere =========================================
  {
    id: 'dlg_pim_dog', nodes: [
      n('main', '', 'Ein brauner Hund steht bellend vor einer Irrflamme. Als er dich sieht, legt er die Ohren an und wedelt unsicher.', 'A brown dog stands barking at a will-o\'-flame. When he sees you, he flattens his ears and wags uncertainly.',
        { entry: true, opts: [
          o('Krümel? Komm, Junge. Nach Hause zu Pim.', 'Crumb? Come, boy. Home to Pim.', 'found', { tone: 'kind', fx: [{ set: 'dog_found' }] }),
          bye('(Später.)', '(Later.)'),
        ] }),
      n('found', '', 'Krümel springt an dir hoch, leckt dir die Hand und rennt dann bellend Richtung Grauhafen davon.', 'Crumb jumps up at you, licks your hand, then runs off barking toward Grauhafen.'),
    ],
  },
  {
    id: 'dlg_wolf_cubs', nodes: [
      n('main', '', 'Im Bau unter den Weidenwurzeln drängen sich drei Welpen aneinander. Ihre Augen sind noch nicht grau.', 'In the den beneath the willow roots three cubs huddle together. Their eyes are not grey yet.',
        { entry: true, opts: [
          o('Lass sie. Sie haben nichts getan.', 'Leave them. They have done nothing.', 'spare', { tone: 'kind', fx: [{ set: 'cubs_spared' }, { set: 'cubs_decided' }, { rep: 'moor', v: 1 }] }),
          o('Nimm sie mit zu Rauk. Sie wird wissen, was zu tun ist.', 'Take them to Rauk. She will know what to do.', 'take', { tone: 'deal', fx: [{ set: 'cubs_taken' }, { set: 'cubs_decided' }, { rep: 'moor', v: -1 }] }),
        ] }),
      n('spare', '', 'Du lässt die Welpen im Bau zurück. Einer knurrt dir hinterher, so laut er kann.', 'You leave the cubs in the den. One growls after you as loud as it can.'),
      n('take', '', 'Du hebst die Welpen in deinen Mantel. Sie sind warm und zappeln.', 'You lift the cubs into your coat. They are warm and wriggling.'),
    ],
  },
  // ============================================ Dornvater =====================================
  {
    id: 'dlg_dornvater', nodes: [
      n('main', 'dornvater', 'Ein Wächter, der durch den singenden Nebel kommt, ohne zu husten. Selm hat dich geschickt. Was suchst du bei den Dornen?', 'A warden who walks through the singing mist without coughing. Selm sent you. What do you seek among the thorns?',
        { entry: true, opts: [
          o('Wer seid ihr?', 'Who are you?', 'who', { tone: 'ask' }),
          o('Ich will dem Meister dienen.', 'I want to serve the Master.', 'feign', { tone: 'lie' }),
          o('Euer Meister frisst den Mond. Und ihr wartet auf die Krümel?', 'Your master devours the moon. And you wait for the crumbs?', 'fight', { tone: 'hard' }),
          bye('Ich sehe mich nur um.', 'I\'m only looking around.'),
        ] }),
      n('who', 'dornvater', 'Die, die genug haben. Genug vom Hunger nach Licht, genug von Orden, die uns schützen und dafür unsere Kinder nehmen. Der Meister – Morvath – wird den Mond in sich tragen. Dann muss niemand mehr Licht stehlen.', 'Those who have had enough. Enough of the hunger for light, enough of orders that protect us and take our children in return. The Master – Morvath – will carry the moon within himself. Then no one will have to steal light anymore.',
        { fx: [{ codex: 'lore_court' }], next: 'main' }),
      n('feign', 'dornvater', 'Dann trag sein Zeichen. Zeig es Selm, und er wird dir sagen, wo die Glocke wartet. Und wenn die Glockenmutter dich ruft – geh.', 'Then bear his sign. Show it to Selm and he will tell you where the bell waits. And when the Bell Mother calls you – go.',
        { fx: [{ give: 'q_cult_sigil' }, { set: 'cult_feigned' }, { set: 'cult_resolved' }] }),
      n('fight', 'dornvater', 'Dann bist du Dünger für die Dornen. Brüder, Schwestern – nehmt ihm das Licht!', 'Then you are fertiliser for the thorns. Brothers, sisters – take his light!',
        { mood: 'angry', fx: [{ set: 'cult_fought' }, { set: 'cult_resolved' }, { fight: 'ev_cult' }] }),
    ],
  },
  // ============================================ Ysolde ========================================
  {
    id: 'dlg_ysolde', nodes: [
      n('main', 'ysolde', 'Mira? Mira, du bist alt geworden.', 'Mira? Mira, you\'ve grown old.', { entry: true, mood: 'sad', next: 'main2' }),
      n('main2', 'mirela', 'Und du bist kalt wie Kalk, du dumme Gans. Kannst du gehen?', 'And you\'re cold as lime, you silly goose. Can you walk?', { mood: 'sad', next: 'main3' }),
      n('main3', 'ysolde', 'Sie hat mich mit Asche gefüttert, jeden Tag einen Löffel. Ich höre ihn jetzt, Mira. In meinem Kopf. Den Mann mit der Maske. Er ist freundlich. Das ist das Schlimmste.', 'She fed me ash, a spoonful every day. I hear him now, Mira. In my head. The man with the mask. He is kind. That is the worst of it.',
        { mood: 'fear', opts: [
          o('Wir bringen dich heim in den Dornhain.', 'We\'ll bring you home to the Thornholt.', 'free', { tone: 'kind' }),
          o('Was willst du, Ysolde?', 'What do you want, Ysolde?', 'want', { tone: 'ask' }),
        ] }),
      n('want', 'ysolde', 'Schlafen. Bevor ich vergesse, wer ich bin, und ihm folge. Mira kann das. Ein Lied, und dann Frost, ganz sanft.', 'To sleep. Before I forget who I am and follow him. Mira can do it. A song, and then frost, very gently.',
        { opts: [
          o('Wenn es dein Wille ist.', 'If it is your will.', 'rest', { tone: 'kind', fx: [{ set: 'mirela_sister_rest' }, { set: 'ysolde_decided' }, { give: 'potion_mp', n: 3 }] }),
          o('Nein. Du lebst. Wir bringen dich heim.', 'No. You live. We\'re bringing you home.', 'free', { tone: 'hard' }),
        ] }),
      n('free', 'mirela', 'Hörst du, Ysolde? Er sagt Nein. Und er hat einen Splitter, er wird wohl recht haben. Die Druiden im Dornhain können die Asche herausziehen, wenn man sie früh genug bringt.', 'You hear that, Ysolde? He says no. And he has a splinter, so he\'s probably right. The druids in the Thornholt can draw out the ash if you bring it to them early enough.',
        { fx: [{ set: 'mirela_sister_freed' }, { set: 'ysolde_decided' }, { give: 'art_sister_ring' }, { rep: 'moor', v: 2 }], next: 'free2' }),
      n('free2', 'ysolde', 'Nimm das, Wächter. Mutters Ring. Er hat mich warm gehalten, als nichts anderes mehr warm war.', 'Take this, warden. Mother\'s ring. It kept me warm when nothing else was warm anymore.', { mood: 'smile' }),
      n('rest', '', 'Mirela legt ihrer Schwester die Hand auf die Stirn und singt, leise und falsch. Frost breitet sich aus, weich wie Schnee. Ysolde lächelt. Dann ist es still. Mirela sagt lange nichts.', 'Mirela lays her hand on her sister\'s brow and sings, softly and off-key. Frost spreads, soft as snow. Ysolde smiles. Then it is still. Mirela says nothing for a long time.'),
    ],
  },
];
