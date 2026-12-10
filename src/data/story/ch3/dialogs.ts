/** Kapitel 3 – Dialoge (Lichtwacht, Narbe, Sternenruinen, Aschenwüste, Mondturm) */
import type { Dialog } from '../../../core/story';
import { N, O } from '../ch2/kit';

const active = (quest: string, stage?: number) => (stage === undefined ? { quest, state: 'active' as const } : { quest, state: 'active' as const, stage });

export const DIALOGS3: Dialog[] = [
  // ------------------------------------------------------------------ Ordensmeisterin Hadris
  {
    id: 'd3_hadris', nodes: [
      N('deserter', 'l_hadris', 'Jaro. Desertion vor dem Feind wird mit dem Strang bestraft. So steht es seit dreihundert Jahren in den Büchern des Ordens. Du willst etwas dazu sagen – ich sehe es dir an.', 'Jaro. Desertion before the enemy is punished by the rope. So it has stood in the Order’s books for three hundred years. You want to say something – I can see it in your face.', {
        entry: true, if: [active('s3_deserter', 1)],
        opts: [
          O('Brannoc, sag du etwas.', 'Brannoc, you say something.', 'brannoc', { tone: 'ask', if: [{ companion: 'brannoc' }] }),
          O('Er ist jung. Ein Toter mehr rettet niemanden.', 'He’s young. One more corpse saves no one.', 'pardon', { tone: 'kind', if: [{ any: [{ attr: 'wil', min: 12 }, { rep: 'order', repMin: 2 }] }] }),
          O('Das Gesetz ist das Gesetz.', 'The law is the law.', 'hang', { tone: 'hard' }),
          O('Ich überlasse es Euch.', 'I leave it to you.', 'hang', { tone: 'leave' }),
        ],
      }),
      N('brannoc', 'brannoc', 'Ordensmeisterin. Ich bin auch gelaufen. Vor einem Befehl, der falsch war. Wenn Ihr den Jungen hängt, hängt mich daneben, dann seid Ihr wenigstens gründlich.', 'Grandmaster. I ran too. From an order that was wrong. If you hang the boy, hang me next to him – at least then you’ll be thorough.', { next: 'pardon' }),
      N('pardon', 'l_hadris', '… Die Bücher des Ordens sind alt. Vielleicht zu alt. Jaro ist begnadigt. Er soll den Pilgern in der Wüste Wasser bringen – das ist Strafe genug, glaub mir.', '… The Order’s books are old. Perhaps too old. Jaro is pardoned. He shall carry water to the pilgrims in the desert – that is punishment enough, believe me.', {
        fx: [{ set: 'deserter_pardoned' }, { set: 'deserter_decided' }],
      }),
      N('hang', 'l_hadris', 'Dann geschieht es morgen bei Sonnenaufgang. Ich werde selbst dabei sein. Das schulde ich ihm.', 'Then it happens tomorrow at sunrise. I will be there myself. I owe him that.', {
        fx: [{ set: 'deserter_hanged' }, { set: 'deserter_decided' }, { rep: 'order', v: 1 }], mood: 'sad',
      }),
      N('bride', 'l_hadris', 'Du hast die Narbe gesehen und die Wahrheit des Zirkels gehört. Und du hast den Schlüssel. Dann gibt es nichts mehr zu planen. Geh in den Turm. Oben wartet die Mondbraut – Morvaths Schwester. Sie hält das Tor zum Mond offen. Wenn sie fällt, fällt das Tor. Wenn das Tor fällt, kommst du an Morvath heran.', 'You have seen the Scar and heard the truth of the Circle. And you have the key. Then there is nothing left to plan. Go into the tower. At the top waits the Moon Bride – Morvath’s sister. She holds the gate to the moon open. If she falls, the gate falls. If the gate falls, you can reach Morvath.', {
        entry: true, if: [{ quest: 'm3_scar', state: 'done' }, { quest: 'm3_truth', state: 'done' }, { quest: 'm3_bride', state: 'none' }],
        fx: [{ quest: 'm3_bride', to: 'active' }],
        opts: [
          O('Muss sie fallen?', 'Must she fall?', 'must', { tone: 'ask', once: true }),
          O('Ich gehe.', 'I’m going.', undefined, { tone: 'kind' }),
        ],
      }),
      N('must', 'l_hadris', 'Ich weiß es nicht. Ich bin eine alte Frau mit einem Schwert, Taren, keine Seherin. Wenn du einen anderen Weg findest – nimm ihn.', 'I do not know. I am an old woman with a sword, Taren, not a seer. If you find another way – take it.', {
        opts: [O('Ich gehe.', 'I’m going.', undefined, { tone: 'kind' })],
      }),
      N('archive', 'l_hadris', 'Gestern kamen Mönche durchs Tor. Schweigend, natürlich. Auf ihren Rücken Kisten voller Pergament. Magistra Iven liest Tag und Nacht. Was sie liest, gefällt ihr nicht. Uns allen wird es nicht gefallen.', 'Yesterday monks came through the gate. Silent, of course. On their backs, chests full of parchment. Magistra Iven reads day and night. She does not like what she reads. None of us will.', {
        entry: true, if: [{ flag: 'archive_saved' }, { flag: 'hadris_met' }, { unset: 'hadris_archive' }],
        fx: [{ set: 'hadris_archive' }, { codex: 'l3_circle' }], next: 'again',
      }),
      N('again', 'l_hadris', 'Was brauchst du?', 'What do you need?', {
        entry: true, if: [{ flag: 'hadris_met' }],
        opts: [
          O('Erzählt mir von der Narbe.', 'Tell me about the Scar.', 'scar', { tone: 'ask' }),
          O('Erzählt mir vom Silbernen Zirkel.', 'Tell me about the Silver Circle.', 'circle', { tone: 'ask' }),
          O('Was wisst Ihr über Morvath?', 'What do you know of Morvath?', 'morvath', { tone: 'ask', once: true }),
          O('Nichts. Ich gehe.', 'Nothing. I’m off.', undefined, { tone: 'leave' }),
        ],
      }),
      N('hello', 'l_hadris', 'Taren aus Grauhafen. Haller schrieb, du seiest stur und hättest einen Eisenhirten gestellt. Stur ist gut. Stur hält Mauern.', 'Taren of Grauhafen. Haller wrote that you are stubborn and faced down an Iron Shepherd. Stubborn is good. Stubborn holds walls.', {
        entry: true, fx: [{ set: 'hadris_met' }, { quest: 'm3_arrival', to: 'active' }],
        opts: [O('Was braucht Ihr?', 'What do you need?', 'task', { tone: 'ask' })],
      }),
      N('task', 'l_hadris', 'Zweierlei. Erstens: Morvaths Turm wächst in der Narbe nördlich von hier. Kein Späher, den ich schickte, kam weiter als bis zum Aschenwall. Zweitens: Der Turm ist aus Mondglas, und seine Tür hat kein Schloss, das wir kennen. Die Sternenruinen im Osten waren die Stadt des Silbernen Zirkels. Wenn es einen Schlüssel gibt, liegt er dort.', 'Two things. First: Morvath’s tower is growing in the Scar north of here. No scout I sent got further than the Ash Wall. Second: the tower is made of moon-glass, and its door has no lock we know. The Star Ruins to the east were the city of the Silver Circle. If there is a key, it lies there.', {
        opts: [O('Ich kümmere mich um beides.', 'I’ll see to both.', undefined, { tone: 'kind' }), O('Erzählt mir vom Zirkel.', 'Tell me about the Circle.', 'circle', { tone: 'ask' })],
      }),
      N('scar', 'l_hadris', 'In der ersten Aschennacht fiel ein Stück vom Mond. Es schlug einen Krater, so tief, dass man nachts den Boden glühen sieht. Seitdem kommt die Asche von dort – und von oben.', 'On the first night of ash a piece of the moon fell. It struck a crater so deep that at night you can see its floor glowing. Since then the ash comes from there – and from above.', {
        opts: [O('Noch etwas …', 'One more thing …', 'again', { tone: 'ask' }), O('Danke.', 'Thank you.', undefined, { tone: 'leave' })],
      }),
      N('circle', 'l_hadris', 'Die ersten Mondmagier. Sie lehrten Velgrund das Zaubern, sagt man. Dann verschwanden sie, und ihre Stadt versank in ewiger Nacht. Der Orden hat ihre Namen verehrt, ohne zu wissen, wofür.', 'The first moon-mages. They taught Velgrund to cast spells, they say. Then they vanished, and their city sank into eternal night. The Order revered their names without knowing why.', {
        opts: [O('Noch etwas …', 'One more thing …', 'again', { tone: 'ask' }), O('Danke.', 'Thank you.', undefined, { tone: 'leave' })],
      }),
      N('morvath', 'l_hadris', 'Er war einmal Gast an diesem Tisch. Ein Gelehrter, höflich, bescheiden, mit Tinte an den Fingern. Er bat den Orden, den Mond zu „heilen“. Wir lachten ihn aus. Manchmal frage ich mich, ob das unser Fehler war.', 'He was once a guest at this table. A scholar, polite, modest, ink on his fingers. He asked the Order to “heal” the moon. We laughed at him. Sometimes I wonder whether that was our mistake.', {
        opts: [O('Noch etwas …', 'One more thing …', 'again', { tone: 'ask' }), O('Danke.', 'Thank you.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Ebbo Rauch (Händler)
  {
    id: 'd3_merchant', nodes: [
      N('hello', 'l_merchant', 'Die Welt geht unter, aber erst nach Ladenschluss. Was darf’s sein?', 'The world is ending, but not before closing time. What’ll it be?', {
        entry: true,
        opts: [
          O('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_lichtwacht' }] }),
          O('Du bleibst, obwohl alle fliehen?', 'You stay while everyone flees?', 'stay', { tone: 'ask', once: true }),
          O('Bis bald.', 'See you.', undefined, { tone: 'leave' }),
        ],
      }),
      N('stay', 'l_merchant', 'Wohin soll ich fliehen? Hinter mir ist nur Meer, vor mir nur Asche. Hier gibt es wenigstens Kundschaft mit Schwertern und Silber.', 'Where would I flee? Behind me there’s only sea, before me only ash. Here at least the customers have swords and silver.', {
        opts: [O('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_lichtwacht' }] }), O('Bis bald.', 'See you.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Schmiedin Wenna
  {
    id: 'd3_smith', nodes: [
      N('hello', 'l_smith', 'Silber gegen Asche. Gib mir deine Klinge, und ich mache sie zu etwas, das der Mondfresser fürchtet.', 'Silver against ash. Give me your blade and I’ll make it something the Moon-Eater fears.', {
        entry: true,
        opts: [
          O('Zeig mir deine Arbeit.', 'Show me your work.', undefined, { tone: 'deal', fx: [{ smith: true }] }),
          O('Fürchtet er überhaupt etwas?', 'Does he fear anything at all?', 'fear', { tone: 'ask', once: true }),
          O('Später.', 'Later.', undefined, { tone: 'leave' }),
        ],
      }),
      N('fear', 'l_smith', 'Jeder fürchtet etwas. Wer behauptet, er fürchte nichts, fürchtet meistens, dass man es merkt.', 'Everyone fears something. Whoever claims to fear nothing usually fears being found out.', {
        opts: [O('Zeig mir deine Arbeit.', 'Show me your work.', undefined, { tone: 'deal', fx: [{ smith: true }] }), O('Später.', 'Later.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Mara (Geflohene)
  {
    id: 'd3_refugee', nodes: [
      N('t_paid', 'l_refugee', 'Säcke voller Korn, und der Zeugmeister hat dabei gelächelt. Du hast dafür bezahlt? Aus deiner Tasche? … Das Moor vergisst so etwas nicht. Nimm das – Giftsäcke von Sumpfnattern. Damit kann man Pfeile tränken.', 'Sacks full of grain, and the quartermaster smiled while handing them out. You paid for it? From your own purse? … The moor doesn’t forget such things. Take this – venom sacs from bog adders. You can soak arrows in them.', {
        entry: true, if: [active('s3_refugees', 1), { flag: 'bread_paid' }], mood: 'smile', fx: [{ set: 'bread_told' }, { rep: 'moor', v: 1 }],
      }),
      N('t_forced', 'l_refugee', 'Die Soldaten haben die Speicher geöffnet, als hätte man ihnen ein Messer gezeigt. Hat man ja. Die Kinder essen heute. Morgen werden sie uns hassen, die da oben.', 'The soldiers opened the stores as if someone had shown them a knife. Someone had. The children eat today. Tomorrow the ones up there will hate us.', {
        entry: true, if: [active('s3_refugees', 1), { flag: 'bread_forced' }], fx: [{ set: 'bread_told' }, { rep: 'moor', v: 1 }],
      }),
      N('t_pers', 'l_refugee', 'Die Ordensmeisterin selbst hat befohlen, uns zu speisen. Du hast mit ihr gesprochen? Danke. Ich wusste nicht, dass man hier noch reden kann.', 'The Grandmaster herself ordered that we be fed. You spoke with her? Thank you. I didn’t know one could still talk here.', {
        entry: true, if: [active('s3_refugees', 1), { flag: 'bread_persuaded' }], mood: 'smile', fx: [{ set: 'bread_told' }, { rep: 'moor', v: 1 }],
      }),
      N('t_ref', 'l_refugee', 'Die Soldaten zuerst. Natürlich. Wir sind nur die, für die sie kämpfen. … Geh. Du hast getan, was man von dir erwartet hat.', 'Soldiers first. Of course. We’re only the people they fight for. … Go. You did what was expected of you.', {
        entry: true, if: [active('s3_refugees', 1)], mood: 'angry', fx: [{ set: 'bread_told' }],
      }),
      N('wait', 'l_refugee', 'Der Zeugmeister sitzt im Proviantturm, Ostseite. Er zählt gern.', 'The quartermaster sits in the supply tower, east side. He likes counting.', { entry: true, if: [{ quest: 's3_refugees', state: 'active' }] }),
      N('done', 'l_refugee', 'Wir überleben den Winter. Vielleicht. Mehr verlangt hier niemand.', 'We’ll survive the winter. Maybe. No one here asks for more.', { entry: true, if: [{ quest: 's3_refugees', state: 'done' }] }),
      N('hello', 'l_refugee', 'Die Festung lässt uns vor ihren Toren schlafen, aber sie lässt uns nicht essen. Zeugmeister Ortwin sitzt auf Speichern voller Korn und sagt, es sei für die Soldaten.', 'The fortress lets us sleep before its gates, but it won’t let us eat. Quartermaster Ortwin sits on stores full of grain and says it’s for the soldiers.', {
        entry: true,
        opts: [
          O('Ich rede mit ihm.', 'I’ll talk to him.', undefined, { tone: 'kind', fx: [{ quest: 's3_refugees', to: 'active' }] }),
          O('Die Soldaten halten die Mauern.', 'The soldiers hold the walls.', 'walls', { tone: 'hard' }),
          O('Tut mir leid.', 'I’m sorry.', undefined, { tone: 'leave' }),
        ],
      }),
      N('walls', 'l_refugee', 'Und wir halten die Soldaten. Wer, glaubst du, flickt ihre Mäntel, kocht ihre Suppe, begräbt ihre Toten?', 'And we hold the soldiers. Who do you think mends their cloaks, cooks their soup, buries their dead?', {
        opts: [O('Ich rede mit dem Zeugmeister.', 'I’ll talk to the quartermaster.', undefined, { tone: 'kind', fx: [{ quest: 's3_refugees', to: 'active' }] }), O('Geh mir aus dem Weg.', 'Out of my way.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Zeugmeister Ortwin
  {
    id: 'd3_quartermaster', nodes: [
      N('decide', 'l_quartermaster', 'Die Flüchtlinge? Jede Ration ist gezählt. Jede. Wenn ich ihnen Korn gebe, hungern im Frühjahr meine Wachen. Was willst du?', 'The refugees? Every ration is counted. Every one. If I give them grain, my guards go hungry in spring. What do you want?', {
        entry: true, if: [active('s3_refugees', 0)],
        opts: [
          O('Ich kaufe das Korn. Achtzig Silber.', 'I’ll buy the grain. Eighty silver.', 'paid', { tone: 'deal', if: [{ gold: 80 }] }),
          O('Öffne die Speicher. Jetzt.', 'Open the stores. Now.', 'forced', { tone: 'hard', if: [{ attr: 'str', min: 14 }] }),
          O('Die Ordensmeisterin würde es befehlen. Soll ich sie fragen?', 'The Grandmaster would order it. Shall I ask her?', 'pers', { tone: 'ask', if: [{ flag: 'hadris_met' }, { attr: 'wil', min: 11 }] }),
          O('Du hast recht. Die Soldaten zuerst.', 'You’re right. Soldiers first.', 'refused', { tone: 'leave' }),
        ],
      }),
      N('paid', 'l_quartermaster', 'Achtzig Silber für zwanzig Sack. Das ist … ein fairer Preis. Ungewöhnlich fair. Ich lasse sie verteilen.', 'Eighty silver for twenty sacks. That’s … a fair price. Unusually fair. I’ll have them distributed.', { fx: [{ gold: -80 }, { set: 'bread_paid' }, { set: 'bread_decided' }] }),
      N('forced', 'l_quartermaster', 'Du … du drohst einem Zeugmeister des Ordens? In Ordnung. In Ordnung! Nimm die Hand von meinem Kragen.', 'You … you threaten a quartermaster of the Order? Fine. Fine! Take your hand off my collar.', { fx: [{ set: 'bread_forced' }, { set: 'bread_decided' }, { rep: 'order', v: -1 }], mood: 'fear' }),
      N('pers', 'l_quartermaster', 'Nein, nein, bemüh sie nicht. Sie hätte es befohlen, du hast recht. Sie befiehlt immer das, was mir die Zahlen verdirbt.', 'No, no, don’t trouble her. She would order it, you’re right. She always orders whatever ruins my numbers.', { fx: [{ set: 'bread_persuaded' }, { set: 'bread_decided' }] }),
      N('refused', 'l_quartermaster', 'Endlich jemand, der rechnen kann.', 'Finally someone who can count.', { fx: [{ set: 'bread_refused' }, { set: 'bread_decided' }, { rep: 'order', v: 1 }] }),
      N('hello', 'l_quartermaster', 'Hast du einen Bedarfsschein? Nein? Dann habe ich keinen Bedarf an dir.', 'Do you have a requisition slip? No? Then I have no requisition for you.', { entry: true }),
    ],
  },
  // ------------------------------------------------------------------ Jaro (Deserteur)
  {
    id: 'd3_deserter', nodes: [
      N('wait', 'l_deserter', 'Die Ordensmeisterin hört zu, sagen sie. Selten, aber sie hört zu.', 'The Grandmaster listens, they say. Rarely, but she listens.', { entry: true, if: [active('s3_deserter', 1)] }),
      N('hello', 'l_deserter', 'Schau ruhig. Morgen schaut ganz Lichtwacht. Ich bin der, der am Aschenwall gelaufen ist, als die Titanen kamen.', 'Go on, look. Tomorrow all of Lichtwacht will. I’m the one who ran at the Ash Wall when the titans came.', {
        entry: true,
        opts: [
          O('Warum bist du gelaufen?', 'Why did you run?', 'why', { tone: 'ask' }),
          O('Du hast deine Leute im Stich gelassen.', 'You abandoned your people.', 'hard', { tone: 'hard' }),
        ],
      }),
      N('why', 'l_deserter', 'Weil mein Hauptmann tot war und der Leutnant brüllte, wir sollten den Wall halten, und der Wall war schon weg. Ich habe sechs Leute mitgenommen. Vier leben. Das zählt im Buch des Ordens nicht.', 'Because my captain was dead and the lieutenant was screaming that we should hold the wall, and the wall was already gone. I took six people with me. Four are alive. That doesn’t count in the Order’s book.', {
        fx: [{ set: 'deserter_heard' }, { quest: 's3_deserter', to: 'active' }],
        opts: [O('Ich rede mit Hadris.', 'I’ll speak to Hadris.', undefined, { tone: 'kind' }), O('Das Buch ist das Buch.', 'The book is the book.', undefined, { tone: 'hard' })],
      }),
      N('hard', 'l_deserter', 'Hab ich. Und vier von ihnen leben noch. Frag sie, ob sie lieber gehalten hätten.', 'I did. And four of them are still alive. Ask them whether they’d rather have held.', {
        fx: [{ set: 'deserter_heard' }, { quest: 's3_deserter', to: 'active' }],
      }),
    ],
  },
  // ------------------------------------------------------------------ Magistra Iven (Sternkarte)
  {
    id: 'd3_scholar', nodes: [
      N('plates', 'l_scholar', 'Die Sterntafeln! Drei, vollständig! Mit ihnen kann ich den Lauf des Mondes zurückrechnen, bis zur Nacht, in der der Zirkel ihn … verändert hat. Gibst du sie mir? Oder dem Orden, für seine Kriegskarten?', 'The star plates! Three, complete! With them I can calculate the moon’s course backwards, to the night the Circle … changed it. Will you give them to me? Or to the Order, for its war maps?', {
        entry: true, if: [active('s3_star_map', 1), { item: 'q_star_plates' }],
        opts: [
          O('Sie gehören dir. Rechne.', 'They’re yours. Calculate.', 'given', { tone: 'kind' }),
          O('Der Orden braucht Karten mehr als Wissen.', 'The Order needs maps more than knowledge.', 'order', { tone: 'hard' }),
        ],
      }),
      N('given', 'l_scholar', 'Danke. Hier – ein Ring, den mein Lehrer trug. Er sagte, er zeige den Mond, auch wenn Wolken davor sind. Ich habe das immer für Unsinn gehalten. Heute nicht mehr.', 'Thank you. Here – a ring my teacher wore. He said it shows the moon even when clouds are in front of it. I always thought that was nonsense. Not today.', {
        fx: [{ take: 'q_star_plates' }, { set: 'starmap_given' }, { set: 'starmap_done' }, { codex: 'l3_starruins' }], mood: 'smile',
      }),
      N('order', 'l_scholar', '… Natürlich. Krieg zuerst, Wissen danach. So war es immer. Bring sie zur Ordensmeisterin. Den Ring gebe ich dir trotzdem, der Lehrer hätte es so gewollt.', '… Of course. War first, knowledge after. It was always so. Take them to the Grandmaster. I’ll give you the ring anyway – my teacher would have wanted that.', {
        fx: [{ take: 'q_star_plates' }, { set: 'starmap_order' }, { set: 'starmap_done' }, { rep: 'order', v: 1 }], mood: 'sad',
      }),
      N('wait', 'l_scholar', 'Die Sternenseher in den Ruinen tragen die Tafeln an Ketten um den Hals. Drei brauche ich.', 'The star seers in the ruins wear the plates on chains around their necks. I need three.', { entry: true, if: [{ quest: 's3_star_map', state: 'active' }] }),
      N('archive', 'l_scholar', 'Die Schriften der Stillen … Ich lese, was der Zirkel getan hat, und mir wird kalt. Wenn du die Sternenruinen betrittst, frag nach Magister Calen. Er schrieb die Hälfte davon – und er soll dort noch umgehen.', 'The scriptures of the Silent … I read what the Circle did, and I grow cold. When you enter the Star Ruins, ask for Magister Calen. He wrote half of these – and they say he still walks there.', {
        entry: true, if: [{ flag: 'archive_saved' }, { unset: 'iven_archive' }], fx: [{ set: 'iven_archive' }, { codex: 'l3_circle' }], next: 'hello',
      }),
      N('hello', 'l_scholar', 'Die Sterne lügen nicht. Sie schweigen nur sehr laut. Du kommst aus den Ruinen, oder gehst hinein? Dann tu mir einen Gefallen.', 'The stars do not lie. They are merely very loudly silent. Are you coming from the ruins or heading in? Then do me a favour.', {
        entry: true,
        opts: [
          O('Welchen Gefallen?', 'What favour?', 'ask', { tone: 'ask', if: [{ quest: 's3_star_map', state: 'none' }] }),
          O('Ein andermal.', 'Another time.', undefined, { tone: 'leave' }),
        ],
      }),
      N('ask', 'l_scholar', 'Die Sternenseher – Diener des Hofes – tragen Sterntafeln aus der alten Sternwarte. Drei davon, und ich kann berechnen, was in der Nacht geschah, als der Zirkel den Mond band.', 'The star seers – servants of the Court – wear star plates from the old observatory. Three of them, and I can calculate what happened the night the Circle bound the moon.', {
        fx: [{ quest: 's3_star_map', to: 'active' }],
        opts: [O('Ich bringe sie dir.', 'I’ll bring them.', undefined, { tone: 'kind' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Lotse Hauke (Der letzte Brief)
  {
    id: 'd3_oldman', nodes: [
      N('after_rest', 'l_oldman', 'Sie ruht. Ich habe es im Wind gerochen – Grauhafener Wind, salzig und warm. Danke, Junge.', 'She rests. I smelled it on the wind – Grauhafen wind, salty and warm. Thank you, lad.', { entry: true, if: [{ flag: 'mother_rest' }] }),
      N('after_kept', 'l_oldman', 'Du trägst etwas von ihr bei dir. Ich sehe es an deinen Augen. Pass gut darauf auf.', 'You carry something of hers with you. I can see it in your eyes. Look after it.', { entry: true, if: [{ flag: 'mother_kept' }] }),
      N('wait', 'l_oldman', 'Westlich in der Narbe, wo die Splitter liegen. Dort habe ich sie zuletzt gesehen.', 'West in the Scar, where the shards lie. That’s where I saw her last.', { entry: true, if: [{ quest: 's3_last_letter', state: 'active' }] }),
      N('hello', 'l_oldman', 'Du hast das Gesicht vom alten Fährmann. Und die Augen von Aldra. Bist du ihr Junge? Taren?', 'You have the old ferryman’s face. And Aldra’s eyes. Are you her boy? Taren?', {
        entry: true,
        opts: [
          O('Du kanntest meine Mutter?', 'You knew my mother?', 'mother', { tone: 'ask' }),
          O('Ich habe keine Zeit für Erinnerungen.', 'I have no time for memories.', undefined, { tone: 'leave' }),
        ],
      }),
      N('mother', 'l_oldman', 'Ich bin mit dem Wagen der Geflohenen hierher gekommen, vor sieben Jahren, in der ersten Aschennacht. Auf der Straße ging eine Frau an uns vorbei, barfuß, die Augen offen, und sie sang. Aldra. Ich rief sie. Sie ging weiter, in die Narbe hinein, westwärts, zu den Splittern. Ich habe es nie jemandem erzählt. Wem auch?', 'I came here with the refugees’ wagon seven years ago, on the first night of ash. On the road a woman walked past us, barefoot, eyes open, singing. Aldra. I called to her. She kept walking, into the Scar, westward, towards the shards. I never told anyone. Who would I tell?', {
        mood: 'sad', fx: [{ set: 'bram_told' }, { quest: 's3_last_letter', to: 'active' }],
        opts: [O('Ich werde sie suchen.', 'I’ll look for her.', undefined, { tone: 'kind' }), O('Warum hast du nichts getan?', 'Why didn’t you do anything?', 'why', { tone: 'hard' })],
      }),
      N('why', 'l_oldman', 'Weil ich Angst hatte. Ich bin ein alter Lotse. Ich kenne Untiefen. Die Narbe war die tiefste, die ich je gesehen hab.', 'Because I was afraid. I’m an old pilot. I know shoals. The Scar was the deepest I’ve ever seen.'),
    ],
  },
  // ------------------------------------------------------------------ Kutscherin Ulla
  {
    id: 'd3_coach', nodes: [
      N('hello', 'l_coach', 'Der Wagen fährt nach Hohenast, über den Pass. Zwei Tage, wenn die Achse hält. Steigst du ein?', 'The wagon goes to Hohenast, over the pass. Two days, if the axle holds. Getting on?', {
        entry: true,
        opts: [
          O('Nach Hohenast.', 'To Hohenast.', undefined, { tone: 'kind', fx: [{ goto: 'hohenast', spawn: 'south' }] }),
          O('Nein, danke.', 'No, thanks.', undefined, { tone: 'leave' }),
        ],
      }),
    ],
  },
  // ------------------------------------------------------------------ Vesna
  {
    id: 'd3_vesna', nodes: [
      N('choice', 'vesna', 'Das ist sie. Die Aschenquelle. Die Alten sagen: Wer daraus trinkt, dem fällt die Asche aus dem Blut – und alles andere, was sie gegeben hat. Der Arm wäre wieder ein Arm. Kalt, langsam, meiner. Oder ich lasse es. Und werde, was ich werde. Sag du was. Ich hör ausnahmsweise zu.', 'That’s it. The ash spring. The elders say: whoever drinks from it, the ash falls out of their blood – along with everything else it gave. The arm would be an arm again. Cold, slow, mine. Or I leave it. And become whatever I’m becoming. You say something. For once, I’ll listen.', {
        entry: true, if: [active('c_vesna', 3)],
        opts: [
          O('Trink. Du bist kein Werkzeug der Asche.', 'Drink. You are no tool of the ash.', 'heal', { tone: 'kind' }),
          O('Es ist ein Teil von dir. Behalte es.', 'It’s part of you. Keep it.', 'embrace', { tone: 'ask' }),
          O('Das ist deine Entscheidung, nicht meine.', 'That is your choice, not mine.', 'own', { tone: 'leave' }),
        ],
      }),
      N('own', 'vesna', 'Feigling. … Nein. Du hast recht. Dann … trinke ich nicht. Noch nicht. Vielleicht nie.', 'Coward. … No. You’re right. Then … I won’t drink. Not yet. Maybe never.', { fx: [{ set: 'vesna_embraced' }, { set: 'vesna_chose' }] }),
      N('heal', 'vesna', 'Kalt. Bitter. … Siehst du das? Rosa. Meine Fingernägel sind rosa. Ich hab vergessen, dass sie das sind.', 'Cold. Bitter. … See that? Pink. My fingernails are pink. I forgot they were.', { fx: [{ set: 'vesna_healed' }, { set: 'vesna_chose' }], mood: 'smile' }),
      N('embrace', 'vesna', 'Dann bleib ich, was ich bin. Schnell, grau und unfreundlich. Und wenn ich eines Tages zu weit gehe, versprichst du mir, mich aufzuhalten.', 'Then I stay what I am. Fast, grey and unfriendly. And if one day I go too far, you promise to stop me.', {
        fx: [{ set: 'vesna_embraced' }, { set: 'vesna_chose' }],
        opts: [O('Versprochen.', 'Promised.', undefined, { tone: 'kind', fx: [{ set: 'vesna_promise' }] }), O('Du gehst nicht zu weit.', 'You won’t go too far.', undefined, { tone: 'kind' })],
      }),
      N('after_heal', 'vesna', 'Ich bin langsamer geworden. Und du weißt was? Ich schlafe wieder. Ganze Nächte.', 'I’ve got slower. And you know what? I sleep again. Whole nights.', { entry: true, if: [{ flag: 'vesna_healed' }, { unset: 'vesna_after' }], fx: [{ set: 'vesna_after' }] }),
      N('after_emb', 'vesna', 'Der Arm summt, wenn wir dem Turm näher kommen. Wie ein Hund, der nach Hause will. Ich halte die Leine.', 'The arm hums the closer we get to the tower. Like a dog that wants to go home. I’m holding the leash.', { entry: true, if: [{ flag: 'vesna_embraced' }, { unset: 'vesna_after' }], fx: [{ set: 'vesna_after' }] }),
      N('p_main', 'vesna', 'Was?', 'What?', {
        entry: true, if: [{ companion: 'vesna', joined: true }],
        opts: [
          O('Erzähl mir von deinem Arm.', 'Tell me about your arm.', 'quest', { tone: 'ask', if: [{ quest: 'c_vesna', state: 'none' }] }),
          O('Wie kommst du mit Brannoc aus?', 'How do you get on with Brannoc?', 'b_brannoc', { tone: 'ask', if: [{ companion: 'brannoc' }], once: true }),
          O('Und mit Mirela?', 'And with Mirela?', 'b_mirela', { tone: 'ask', if: [{ companion: 'mirela' }], once: true }),
          O('Warum hilfst du mir?', 'Why are you helping me?', 'why', { tone: 'ask', once: true }),
          O('Nichts.', 'Nothing.', undefined, { tone: 'leave' }),
        ],
      }),
      N('quest', 'vesna', 'Das Moorvolk sagt, in der Wüste gibt es eine Quelle, aus der die Asche selbst entspringt. Wer daraus trinkt, wird geheilt – oder er wird ganz, was er halb ist. Die Dünenschleicher bewachen sie, und dahinter reitet einer von Morvaths Häschern. Ich will hin. Mit dir, wenn du willst.', 'The moor folk say there is a spring in the desert where the ash itself rises. Whoever drinks from it is healed – or becomes wholly what they are halfway. The dune stalkers guard it, and beyond them rides one of Morvath’s Hunters. I want to go. With you, if you like.', {
        fx: [{ quest: 'c_vesna', to: 'active' }],
        opts: [O('Wir gehen zusammen.', 'We go together.', undefined, { tone: 'kind' })],
      }),
      N('b_brannoc', 'vesna', 'Er schnarcht. Er lacht zu viel. Er steht immer zwischen mir und dem, was mich töten will. … Ich komme mit ihm aus.', 'He snores. He laughs too much. He always stands between me and whatever wants to kill me. … I get on with him.', { next: 'b_brannoc2' }),
      N('b_brannoc2', 'brannoc', 'Hab ich gehört!', 'I heard that!'),
      N('b_mirela', 'vesna', 'Die Hexe sieht mich an, als wäre ich ein Rätsel. Ich sehe sie an, als wäre sie Beute. Wir verstehen uns.', 'The witch looks at me like I’m a riddle. I look at her like she’s prey. We understand each other.', { next: 'b_mirela2' }),
      N('b_mirela2', 'mirela', 'Rätsel lassen sich lösen. Beute nicht immer fangen.', 'Riddles can be solved. Prey can’t always be caught.'),
      N('why', 'vesna', 'Weil du nicht weggeschaut hast. Weder beim Arm noch bei mir.', 'Because you didn’t look away. Not at the arm, not at me.'),
      N('hello', 'vesna', 'Wenn du mich anstarrst, starr auf den Arm. Das tun alle.', 'If you’re going to stare, stare at the arm. Everyone does.', {
        entry: true,
        opts: [
          O('Ich starre auf den Bogen. Kannst du damit umgehen?', 'I’m staring at the bow. Can you use it?', 'bow', { tone: 'ask' }),
          O('Was ist mit deinem Arm passiert?', 'What happened to your arm?', 'arm', { tone: 'ask', once: true }),
          O('Schon gut.', 'Never mind.', undefined, { tone: 'leave' }),
        ],
      }),
      N('arm', 'vesna', 'Eine Aschenböe im Dornhain. Seitdem ist er grau, kalt und schneller als der andere. Das Moorvolk hat mich fortgeschickt. Aus Angst. Ich nehm’s ihnen nicht übel. Meistens.', 'A gust of ash in the Thornholt. Since then it’s been grey, cold and faster than the other one. The moor folk sent me away. Out of fear. I don’t hold it against them. Mostly.', {
        opts: [O('Und der Bogen?', 'And the bow?', 'bow', { tone: 'ask' }), O('Schon gut.', 'Never mind.', undefined, { tone: 'leave' })],
      }),
      N('bow', 'vesna', 'Ich treffe eine Krähe auf hundert Schritt. Mit Silberspitze trifft der Pfeil auch das, was in der Krähe wohnt. Warum fragst du?', 'I can hit a crow at a hundred paces. With a silver tip, the arrow also hits whatever lives inside the crow. Why do you ask?', {
        opts: [
          O('Ich gehe dorthin, wo Morvaths Turm steht. Komm mit.', 'I’m going where Morvath’s tower stands. Come with me.', 'join', { tone: 'kind' }),
          O('Bist du eine von ihnen? Halb Asche?', 'Are you one of them? Half ash?', 'hard', { tone: 'hard' }),
        ],
      }),
      N('join', 'vesna', 'Der Turm. Dahin, wo die Asche herkommt. … Gut. Aber ich gehe vorn. Du bist zu laut.', 'The tower. Where the ash comes from. … Fine. But I walk in front. You’re too loud.', { fx: [{ join: 'vesna' }, { set: 'vesna_met' }] }),
      N('hard', 'vesna', 'Halb. Vielleicht mehr. Wenn du das wissen willst, frag den Pfeil, der dir gerade durchs Ohr ginge. Geh.', 'Half. Maybe more. If you want to know, ask the arrow that would just have gone through your ear. Go.', { mood: 'angry', fx: [{ set: 'vesna_offended' }] }),
    ],
  },
  // ------------------------------------------------------------------ Aldra (Echo der Mutter)
  {
    id: 'd3_echo', nodes: [
      N('hello', 'n_echo', 'Taren? … Du bist groß geworden. Wie lange war ich fort? Die Asche singt so schön, man vergisst die Zeit.', 'Taren? … You’ve grown tall. How long was I gone? The ash sings so beautifully, one forgets the time.', {
        entry: true, mood: 'smile',
        opts: [
          O('Sieben Jahre, Mutter.', 'Seven years, Mother.', 'years', { tone: 'kind' }),
          O('Du bist nicht sie. Du bist ein Echo.', 'You aren’t her. You’re an echo.', 'echo', { tone: 'hard' }),
        ],
      }),
      N('years', 'n_echo', 'Sieben. Ich folgte dem Lied, weißt du. Es versprach, dass der Mond mich braucht. Er braucht uns alle, Taren. Er hat solchen Hunger. Ich bin nur noch das, was er nicht gegessen hat.', 'Seven. I followed the song, you know. It promised the moon needed me. It needs all of us, Taren. It is so hungry. I am only what it hasn’t eaten.', {
        mood: 'sad', next: 'choose',
      }),
      N('echo', 'n_echo', 'Ein Echo … ja. Klug, wie dein Vater. Was bleibt, wenn der Ruf verhallt? Nur der Widerhall. Und der will nach Hause.', 'An echo … yes. Clever, like your father. What remains when the call fades? Only the echo. And it wants to go home.', { next: 'choose' }),
      N('choose', 'n_echo', 'Du kannst mich gehen lassen. Dann verweht das Lied, und ich mit ihm. Oder du nimmst mit, was übrig ist – eine Erinnerung, einen Brief, den ich dir nie geschrieben habe. Dann bleibe ich bei dir, ein wenig. Aber Erinnerungen sind schwer, mein Junge.', 'You can let me go. Then the song blows away, and I with it. Or you take what is left – a memory, a letter I never wrote you. Then I stay with you, a little. But memories are heavy, my boy.', {
        opts: [
          O('Ruh dich aus, Mutter.', 'Rest, Mother.', 'rest', { tone: 'kind' }),
          O('Ich nehme dich mit.', 'I’ll take you with me.', 'keep', { tone: 'ask' }),
        ],
      }),
      N('rest', 'n_echo', 'Dann singe ich ein letztes Mal. Das Fährmannslied. Weißt du es noch? … Gute Überfahrt, Taren.', 'Then I’ll sing one last time. The ferryman’s song. Do you remember it? … Safe crossing, Taren.', {
        fx: [{ set: 'mother_rest' }, { set: 'mother_found' }, { hide: 'n_echo' }],
      }),
      N('keep', 'n_echo', 'Hier. Es ist warm, nicht wahr? Wie Brot am Morgen. Wenn du es liest, bin ich da.', 'Here. It’s warm, isn’t it? Like bread in the morning. When you read it, I’m there.', {
        fx: [{ give: 'q_mother_letter' }, { set: 'mother_kept' }, { set: 'mother_found' }, { hide: 'n_echo' }],
      }),
    ],
  },
  // ------------------------------------------------------------------ Magister Calen (Geist des Zirkels)
  {
    id: 'd3_ghost', nodes: [
      N('truth', 'sr_ghost', 'Du hast den Schlüssel aus der Esse des Schmieds. Dann sollst du auch die Wahrheit haben, die er schmieden sollte – damit sie niemand liest.', 'You have the key from the smith’s forge. Then you shall also have the truth he was meant to forge shut – so no one would read it.', {
        entry: true, if: [active('m3_truth', 3)],
        fx: [{ scene: 'sc3_truth' }], next: 'truth2',
      }),
      N('truth2', 'sr_ghost', 'Wir haben ihn gerufen, einen Stern, der denkt. Wir haben ihn in den Mond gebunden, um sein Licht zu trinken. Dreihundert Jahre lang war jeder Zauber in Velgrund ein Schluck aus seinem Gefängnis. Und nun frisst er sich frei. Der Mond stirbt von innen, Taren.', 'We summoned him, a star that thinks. We bound him into the moon to drink his light. For three hundred years every spell in Velgrund was a sip from his prison. And now he is eating his way free. The moon is dying from within, Taren.', {
        fx: [{ set: 'truth_known' }, { codex: 'l3_circle' }],
        opts: [
          O('Und Morvath?', 'And Morvath?', 'morv', { tone: 'ask' }),
          O('Und seine Schwester? Die Mondbraut?', 'And his sister? The Moon Bride?', 'ilyra', { tone: 'ask' }),
          O('Ihr habt das Reich belogen.', 'You lied to the realm.', 'lied', { tone: 'hard' }),
        ],
      }),
      N('morv', 'sr_ghost', 'Der letzte Erbe des Zirkels. Er glaubt, er könne den Gefangenen verschlingen und an seine Stelle treten. Ein neuer Mond, menschlich im Willen, göttlich in der Macht. Velgrund wäre gerettet – und niemand außer ihm dürfte je wieder zaubern.', 'The Circle’s last heir. He believes he can devour the prisoner and take its place. A new moon, human in will, divine in power. Velgrund would be saved – and no one but he would ever cast a spell again.', {
        opts: [O('Und seine Schwester?', 'And his sister?', 'ilyra', { tone: 'ask' }), O('Genug.', 'Enough.', undefined, { tone: 'leave' })],
      }),
      N('ilyra', 'sr_ghost', 'Ilyra. Sie hat sich mit dem Mond vermählt, damit das Tor für ihren Bruder offen bleibt. Sie tut es aus Liebe zu ihm, und aus Mitleid mit dem Gefangenen. Sie weiß als Einzige, wie man ihn wieder versiegeln könnte – mit den Schriften der Stillen und ihrem eigenen Licht. Wenn du sie tötest, stirbt dieses Wissen mit ihr.', 'Ilyra. She wed herself to the moon so the gate stays open for her brother. She does it out of love for him, and out of pity for the prisoner. She alone knows how he might be sealed again – with the scriptures of the Silent and her own light. If you kill her, that knowledge dies with her.', {
        fx: [{ set: 'ilyra_understood' }, { codex: 'l3_ilyra' }],
        opts: [O('Ich werde mich erinnern.', 'I will remember.', undefined, { tone: 'kind' })],
      }),
      N('lied', 'sr_ghost', 'Wir haben das Reich mit Licht beschenkt und den Preis verschwiegen. Ja. Wir nannten es Weisheit. Es war nur Angst, gut gekleidet.', 'We gifted the realm light and kept silent about the price. Yes. We called it wisdom. It was only fear, well dressed.', {
        opts: [O('Und Morvaths Schwester?', 'And Morvath’s sister?', 'ilyra', { tone: 'ask' }), O('Genug.', 'Enough.', undefined, { tone: 'leave' })],
      }),
      N('again', 'sr_ghost', 'Die Sterne summen leiser, seit du die Wahrheit kennst. Was willst du noch wissen?', 'The stars hum more quietly since you learned the truth. What else would you know?', {
        entry: true, if: [{ flag: 'truth_known' }],
        opts: [
          O('Erzähl mir von Ilyra.', 'Tell me about Ilyra.', 'ilyra', { tone: 'ask' }),
          O('Erzähl mir von Morvath.', 'Tell me about Morvath.', 'morv', { tone: 'ask' }),
          O('Nichts mehr.', 'Nothing more.', undefined, { tone: 'leave' }),
        ],
      }),
      N('smith', 'sr_ghost', 'Der Sternenschmied arbeitet in der alten Esse im Nordosten. Er schmiedet Schlüssel, die nichts öffnen, und Klingen, die nichts schneiden außer Wahrheit. Hol den Mondglasschlüssel. Dann komm zurück.', 'The Star Smith works in the old forge to the north-east. He forges keys that open nothing and blades that cut nothing but truth. Fetch the moon-glass key. Then come back.', {
        entry: true, if: [{ flag: 'circle_ghost_met' }],
      }),
      N('hello', 'sr_ghost', 'Ein Lebender in der Stadt der Sterne. Du trägst einen Splitter in der Hand – unser Glas, unser Fehler. Ich bin Calen. Ich war Magister, als der Zirkel noch Hoffnung hieß.', 'A living one in the city of stars. You carry a shard in your hand – our glass, our mistake. I am Calen. I was a magister when the Circle was still called hope.', {
        entry: true, fx: [{ set: 'circle_ghost_met' }],
        opts: [
          O('Ich suche einen Schlüssel zu Morvaths Turm.', 'I seek a key to Morvath’s tower.', 'key', { tone: 'ask' }),
          O('Was ist hier geschehen?', 'What happened here?', 'happened', { tone: 'ask' }),
        ],
      }),
      N('happened', 'sr_ghost', 'Wir haben zu hoch gegriffen und das Gefasste nicht losgelassen. Mehr sage ich erst, wenn du den Schlüssel hast. Wissen ohne Schlüssel ist nur Schmerz.', 'We reached too high and never let go of what we grasped. I will say more only once you hold the key. Knowledge without a key is only pain.', { next: 'key' }),
      N('key', 'sr_ghost', 'Der Turm öffnet sich nur Mondglas, das im Zirkel geschmiedet wurde. Der Sternenschmied, einer von Morvaths Häschern, hat den letzten Schlüssel in seiner Esse im Nordosten. Nimm ihn ihm ab. Dann erzähle ich dir alles.', 'The tower opens only to moon-glass forged in the Circle. The Star Smith, one of Morvath’s Hunters, keeps the last key in his forge to the north-east. Take it from him. Then I will tell you everything.', {
        opts: [O('Ich hole ihn.', 'I’ll get it.', undefined, { tone: 'kind' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Ritterin Brisa (Spiegelgelübde)
  {
    id: 'd3_penitent', nodes: [
      N('done', 'sr_penitent', 'Meine Brüder sind frei. Ihre Spiegel sind blind. Nur meiner zeigt noch, was ich geschworen habe. Nimm ihn – oder ich zerbreche ihn. Ein Spiegelgelübde endet nur, wenn jemand anderes es weiterträgt, oder wenn es zerbricht.', 'My brothers are free. Their mirrors are blind. Only mine still shows what I swore. Take it – or I’ll break it. A mirror vow ends only when someone else carries it on, or when it breaks.', {
        entry: true, if: [active('s3_mirror', 1)],
        opts: [
          O('Ich trage es weiter.', 'I will carry it on.', 'take', { tone: 'kind' }),
          O('Zerbrich ihn. Du hast genug getragen.', 'Break it. You have carried enough.', 'break', { tone: 'ask' }),
        ],
      }),
      N('take', 'sr_penitent', 'Dann sieh hinein, wenn du zweifelst. Er zeigt dir einen, der für dich kämpft – dich selbst, ein wenig besser. Und nimm diesen Bogen. Mein Bruder spannte ihn. Er braucht ihn nicht mehr.', 'Then look into it when you doubt. It shows you someone who fights for you – yourself, a little better. And take this bow. My brother strung it. He needs it no more.', { fx: [{ set: 'mirror_taken' }, { set: 'mirror_done' }] }),
      N('break', 'sr_penitent', 'Klirr. … So leicht. Dreihundert Jahre, und es klingt wie ein Weinglas. Nimm trotzdem den Bogen – und das Wissen, wie man einen Spiegelzwilling ruft. Ich brauche es nicht mehr.', 'Clink. … So easy. Three hundred years, and it sounds like a wine glass. Take the bow anyway – and the knowledge of how to call a mirror twin. I need it no longer.', { fx: [{ set: 'mirror_broken' }, { set: 'mirror_done' }], mood: 'smile' }),
      N('wait', 'sr_penitent', 'Drei meiner Brüder wandeln noch. Sie warten auf dich, wo die Säulen stehen.', 'Three of my brothers still walk. They wait for you where the pillars stand.', { entry: true, if: [{ quest: 's3_mirror', state: 'active' }] }),
      N('after', 'sr_penitent', 'Ich gehe nach Lichtwacht. Vielleicht braucht der Orden eine Ritterin ohne Spiegel.', 'I’m going to Lichtwacht. Perhaps the Order needs a knight without a mirror.', { entry: true, if: [{ quest: 's3_mirror', state: 'done' }] }),
      N('hello', 'sr_penitent', 'Jedes Spiegelbild ist ein Gelübde, das man sich selbst gibt. Meine Brüder schworen, die Stadt des Zirkels zu bewachen, bis der Mond heilt. Der Mond heilt nicht. Sie wachen noch immer – und töten jeden, der kommt.', 'Every reflection is a vow one makes to oneself. My brothers swore to guard the city of the Circle until the moon heals. The moon does not heal. They still keep watch – and kill everyone who comes.', {
        entry: true,
        opts: [
          O('Soll ich sie erlösen?', 'Shall I release them?', 'accept', { tone: 'ask' }),
          O('Nicht mein Kampf.', 'Not my fight.', undefined, { tone: 'leave' }),
        ],
      }),
      N('accept', 'sr_penitent', 'Drei von ihnen. Sie parieren alles, was ungeduldig ist. Warte, bis sie zuschlagen – dann sind sie offen. Ich kann es nicht. Ich habe es versucht.', 'Three of them. They parry anything impatient. Wait until they strike – then they are open. I cannot do it. I have tried.', {
        fx: [{ quest: 's3_mirror', to: 'active' }],
      }),
    ],
  },
  // ------------------------------------------------------------------ Ascheprediger Hennek
  {
    id: 'd3_prophet', nodes: [
      N('decide', 'a_prophet', 'Die Finsternispriester … sie haben das Wasser gesegnet. Mit Gift. Damit wir „leichter“ zum Mond aufsteigen. Ich habe es ihnen geglaubt. Ich habe meinen Leuten den Becher gereicht.', 'The eclipse priests … they blessed the water. With poison. So we would rise “more lightly” to the moon. I believed them. I handed my people the cup.', {
        entry: true, if: [active('s3_pilgrims', 2)], mood: 'sad',
        opts: [
          O('Führ sie nach Lichtwacht. Es gibt Brot und Mauern.', 'Lead them to Lichtwacht. There is bread and walls.', 'home', { tone: 'kind' }),
          O('Du hast geglaubt, weil du Angst hattest. Hab jetzt Mut.', 'You believed because you were afraid. Be brave now.', 'turned', { tone: 'ask', if: [{ attr: 'wil', min: 14 }] }),
          O('Geht, wohin ihr wollt. Ich bin nicht euer Hirte.', 'Go where you will. I am not your shepherd.', 'left', { tone: 'hard' }),
        ],
      }),
      N('home', 'a_prophet', 'Lichtwacht. Die Festung, die uns vor den Toren schlafen lässt. Aber Mauern sind besser als Asche. Wir gehen.', 'Lichtwacht. The fortress that lets us sleep before its gates. But walls are better than ash. We go.', { fx: [{ set: 'pilgrims_saved' }, { set: 'pilgrims_decided' }, { rep: 'order', v: 1 }] }),
      N('turned', 'a_prophet', 'Mut … Ich habe lange keinen gebraucht. Glaube ist bequemer. Gut. Ich predige ab heute etwas anderes: dass man die Asche fegen kann. Komm, hilf mir, die Zelte abzubauen.', 'Courage … I haven’t needed any for a long time. Faith is more comfortable. Very well. From today I preach something else: that ash can be swept. Come, help me take down the tents.', { fx: [{ set: 'pilgrims_saved' }, { set: 'prophet_turned' }, { set: 'pilgrims_decided' }, { rep: 'moor', v: 1 }], mood: 'smile' }),
      N('left', 'a_prophet', 'Dann wandern wir weiter. Irgendwohin. Die Wüste ist groß, und die Asche geduldig.', 'Then we wander on. Somewhere. The desert is wide, and the ash patient.', { fx: [{ set: 'pilgrims_left' }, { set: 'pilgrims_decided' }] }),
      N('priests', 'a_prophet', 'Die Priester? Sie segnen unser Wasser, jeden Abend, im Süden des Lagers. Sie sind gütig. Sind sie nicht gütig?', 'The priests? They bless our water every evening, south of the camp. They are kind. Aren’t they kind?', { entry: true, if: [active('s3_pilgrims', 1)] }),
      N('done', 'a_prophet', 'Die Asche ist kein Segen. Ich hätte das früher wissen müssen. Wer zuhört, hört es im Husten der Kinder.', 'The ash is no blessing. I should have known sooner. Anyone who listens hears it in the children’s coughing.', { entry: true, if: [{ quest: 's3_pilgrims', state: 'done' }] }),
      N('hello', 'a_prophet', 'Seid still und lasst sie fallen, Bruder. Die Asche ist ein Segen. Sie trägt uns hinauf, zum Mond, wo Morvath uns erwartet.', 'Be still and let it fall, brother. The ash is a blessing. It carries us up, to the moon, where Morvath awaits us.', {
        entry: true, fx: [{ set: 'prophet_met' }, { quest: 's3_pilgrims', to: 'active' }],
        opts: [
          O('Eure Kinder husten grau.', 'Your children cough grey.', 'cough', { tone: 'ask' }),
          O('Morvath wartet auf niemanden.', 'Morvath waits for no one.', 'cough', { tone: 'hard' }),
        ],
      }),
      N('cough', 'a_prophet', 'Das ist … die Reinigung. So sagen es die Priester. Sie segnen unser Wasser jeden Abend, im Süden des Lagers. Geh hin und sieh, wie gütig sie sind.', 'That is … the cleansing. So the priests say. They bless our water every evening, south of the camp. Go and see how kind they are.'),
    ],
  },
  // ------------------------------------------------------------------ Jaro in der Wüste
  {
    id: 'd3_jaro', nodes: [
      N('gift', 'a_jaro', 'Wasser für die Pilger, jeden Tag. Es ist die beste Strafe, die man mir je gegeben hat. Hier – Tränke aus dem Ordenslager. Ich hab sie nicht gestohlen. Ganz sicher nicht.', 'Water for the pilgrims, every day. It’s the best punishment anyone ever gave me. Here – potions from the Order camp. I didn’t steal them. Definitely not.', {
        entry: true, if: [{ unset: 'jaro_gift' }], fx: [{ set: 'jaro_gift' }, { give: 'potion_hp', n: 3 }], mood: 'smile',
      }),
      N('hello', 'a_jaro', 'Lauf nicht vor den Titanen davon. Glaub mir, die holen einen trotzdem ein. Nur im Traum, aber trotzdem.', 'Don’t run from the titans. Trust me, they catch you anyway. Only in dreams, but still.', { entry: true }),
    ],
  },
  // ------------------------------------------------------------------ Ilyra (verschont)
  {
    id: 'd3_ilyra', nodes: [
      N('spared', 'ilyra', 'Du hast mich nicht getötet. Morvath hätte es getan, an deiner Stelle. Er hätte es Barmherzigkeit genannt. Nimm das – mein Medaillon. Darin ist ein Bild von uns, als wir Kinder waren. Er hat gelacht damals. Ich will, dass jemand sich daran erinnert.', 'You did not kill me. Morvath would have, in your place. He would have called it mercy. Take this – my locket. Inside is a picture of us as children. He laughed back then. I want someone to remember that.', {
        entry: true, if: [{ unset: 'ilyra_locket_given' }],
        fx: [{ set: 'ilyra_locket_given' }, { give: 'art_ilyra_locket' }, { codex: 'l3_ilyra' }],
        next: 'gate',
      }),
      N('gate', 'ilyra', 'Das Tor zum Mond steht offen – ich halte es nicht mehr, aber es schließt sich langsam. Oben wartet mein Bruder. Wenn du ihn besiegst, rufe mich. Mit den Schriften der Stillen und meinem Licht können wir den Gefangenen wieder versiegeln. Ohne beides … bleibt nur Zerstörung.', 'The gate to the moon stands open – I no longer hold it, but it closes slowly. Above, my brother waits. If you defeat him, call for me. With the scriptures of the Silent and my light, we can seal the prisoner again. Without both … only destruction remains.', {
        entry: true,
        fx: [{ set: 'throne_open' }],
        opts: [
          O('Ich bin bereit. Öffne das Tor.', 'I am ready. Open the gate.', 'go', { tone: 'kind' }),
          O('Noch nicht.', 'Not yet.', undefined, { tone: 'leave' }),
        ],
      }),
      N('go', 'ilyra', 'Dann geh. Und, Taren – wenn er spricht, hör nicht auf seine Stimme. Hör auf das, was er nicht sagt.', 'Then go. And, Taren – when he speaks, do not listen to his voice. Listen to what he doesn’t say.', {
        fx: [{ set: 'throne_enter' }, { goto: 'thron', spawn: 'start' }],
      }),
    ],
  },
  // ------------------------------------------------------------------ Der Herold (Mondbraut gefallen)
  {
    id: 'd3_herald', nodes: [
      N('hello', 'court_herald', 'Die Braut ist tot. Der Hof trauert nicht – der Hof wartet. Mein Herr hat befohlen, dass ich dir das Tor öffne. Er sagt, Gäste empfängt man nicht im Treppenhaus.', 'The Bride is dead. The Court does not mourn – the Court waits. My lord has ordered me to open the gate for you. He says one does not receive guests on the stairs.', {
        entry: true, fx: [{ set: 'throne_open' }],
        opts: [
          O('Öffne es.', 'Open it.', 'go', { tone: 'hard' }),
          O('Was ist mit Ilyra geschehen?', 'What became of Ilyra?', 'ilyra', { tone: 'ask', once: true }),
          O('Noch nicht.', 'Not yet.', undefined, { tone: 'leave' }),
        ],
      }),
      N('ilyra', 'court_herald', 'Sie ist Licht geworden, als sie fiel. Ein wenig davon hängt noch in der Luft. Atme ruhig, es schadet nicht. Es tut nur weh.', 'She became light as she fell. A little of it still hangs in the air. Breathe calmly; it does no harm. It only hurts.', {
        opts: [O('Öffne das Tor.', 'Open the gate.', 'go', { tone: 'hard' }), O('Noch nicht.', 'Not yet.', undefined, { tone: 'leave' })],
      }),
      N('go', 'court_herald', 'Wie du wünschst. Der Mondfresser erwartet dich.', 'As you wish. The Moon-Eater awaits you.', { fx: [{ set: 'throne_enter' }, { goto: 'thron', spawn: 'start' }] }),
    ],
  },
  // ------------------------------------------------------------------ Gnade für die Mondbraut (vom Spiel im Bosskampf geöffnet)
  {
    id: 'd3_bride_mercy', nodes: [
      N('start', 'moon_bride', 'Genug … Mein Licht flackert. Wenn du mich jetzt tötest, schließt sich das Tor nie mehr – es bleibt offen, für ihn, für immer. Wenn du mich leben lässt … weiß ich nicht, was dann geschieht.', 'Enough … my light is flickering. If you kill me now, the gate never closes – it stays open, for him, forever. If you let me live … I do not know what happens then.', {
        entry: true,
        opts: [
          O('Calen sagt, du weißt, wie man den Gefangenen versiegelt.', 'Calen says you know how to seal the prisoner.', 'know', { tone: 'ask', if: [{ flag: 'ilyra_understood' }] }),
          O('Leg die Krone ab, Ilyra. Lebe.', 'Lay down the crown, Ilyra. Live.', 'spare', { tone: 'kind', if: [{ flag: 'ilyra_understood' }] }),
          O('Ich kann dir nicht trauen.', 'I cannot trust you.', 'resume', { tone: 'hard' }),
        ],
      }),
      N('know', 'moon_bride', 'Calen … der alte Narr redet also noch. Ja. Ich weiß es. Mit den Schriften der Stillen und meinem Licht. Aber das Licht gehört dem Mond, solange ich die Krone trage.', 'Calen … so the old fool still talks. Yes. I know it. With the scriptures of the Silent and my light. But the light belongs to the moon as long as I wear the crown.', {
        opts: [
          O('Dann leg sie ab.', 'Then lay it down.', 'spare', { tone: 'kind' }),
          O('Dann zerschlage ich sie.', 'Then I will shatter it.', 'resume', { tone: 'hard' }),
        ],
      }),
      N('spare', 'moon_bride', '… Sie ist so leicht. Ich dachte immer, sie wäre schwer. Morvath wird mir das nie verzeihen. Vielleicht muss er das nicht.', '… It is so light. I always thought it was heavy. Morvath will never forgive me. Perhaps he doesn’t have to.', {
        fx: [{ set: 'ilyra_spared' }, { fight: 'yield:moon_bride' }], mood: 'sad',
      }),
      N('resume', 'moon_bride', 'Dann sei es so. Mein Bruder wird sagen, ich sei tapfer gestorben. Er lügt so schön.', 'Then so be it. My brother will say I died bravely. He lies so beautifully.', { fx: [{ fight: 'resume' }] }),
    ],
  },
];
