/** Kapitel 2 – Dialoge (Hohenast, Frostpass, Salzminen, Rabenhöhen, Kloster) */
import type { Dialog } from '../../../core/story';
import { N, O } from './kit';

const active = (quest: string, stage?: number) => (stage === undefined ? { quest, state: 'active' as const } : { quest, state: 'active' as const, stage });

export const DIALOGS2: Dialog[] = [
  // ------------------------------------------------------------------ Torwächterin Siv
  {
    id: 'd2_guard', nodes: [
      N('again', 'h_guard', 'Hauptmann Haller sitzt im Söldnerlager, Ostseite, hinter den Zelten. Folg dem Geruch von nassem Leder.', 'Captain Haller is in the mercenary camp on the east side, behind the tents. Follow the smell of wet leather.', {
        entry: true, if: [{ flag: 'h_reported' }],
        opts: [O('Was gibt es hier sonst?', 'What else is there here?', 'town', { tone: 'ask' }), O('Danke.', 'Thanks.', undefined, { tone: 'leave' })],
      }),
      N('hello', 'h_guard', 'Halt. Noch einer aus dem Süden? Dein Mantel riecht nach Meer und Rauch.', 'Halt. Another one from the south? Your cloak smells of sea and smoke.', {
        entry: true, fx: [{ quest: 'm2_arrival', to: 'active' }],
        opts: [
          O('Ich komme aus Grauhafen. Die Wacht schickt mich.', 'I come from Grauhafen. The Watch sent me.', 'report', { tone: 'kind' }),
          O('Lass mich einfach durch.', 'Just let me through.', 'hard', { tone: 'hard' }),
          O('Was ist hier los?', 'What is going on here?', 'town', { tone: 'ask' }),
        ],
      }),
      N('report', 'h_guard', 'Grauhafen … Wir hörten, dass dort eine Glocke unter dem Meer läutete und dann verstummte. Melde dich bei Hauptmann Haller. Er will über den Pass. Ich will nur, dass das Tor hält.', 'Grauhafen … We heard a bell tolled under the sea there, then fell silent. Report to Captain Haller. He wants to cross the pass. I just want the gate to hold.', {
        fx: [{ set: 'h_reported' }],
        opts: [O('Was gibt es hier sonst?', 'What else is there here?', 'town', { tone: 'ask' }), O('Ich gehe zu ihm.', 'I’ll go to him.', undefined, { tone: 'leave' })],
      }),
      N('hard', 'h_guard', 'Durch kommst du. Aber in Hohenast fragt man zuerst und zieht danach. Hauptmann Haller sucht Leute, die das andersherum halten. Söldnerlager, Ostseite.', 'You’ll get through. But in Hohenast we ask first and draw after. Captain Haller is looking for people who do it the other way round. Mercenary camp, east side.', {
        fx: [{ set: 'h_reported' }], mood: 'angry',
      }),
      N('town', 'h_guard', 'Nach Norden der Pass, nach Osten die Salzminen, nach Westen die Rabenhöhen, wo die Wacht früher lagerte. Und die Stillen in ihrem grauen Haus – die reden nicht, also frag sie nicht.', 'North is the pass, east the salt mines, west the Raven Heights where the Watch used to camp. And the Silent in their grey house – they don’t talk, so don’t ask them.', {
        fx: [{ set: 'h_reported' }],
        opts: [O('Verstanden.', 'Understood.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Hauptmann Gerold Haller
  {
    id: 'd2_captain', nodes: [
      N('rep_spared', 'h_captain', 'Der Eisenhirte lebt und kniet bei den Stillen? Die Knechte stehen still wie Vieh ohne Hund. … Ich hätte ihn getötet. Vielleicht bin ich deshalb nur Hauptmann.', 'The Iron Shepherd lives and kneels with the Silent? The thralls stand still like cattle without a dog. … I would have killed him. Maybe that’s why I’m only a captain.', {
        entry: true, if: [active('m2_shepherd', 2), { flag: 'shepherd_spared' }],
        fx: [{ set: 'shepherd_reported' }, { rep: 'order', v: 1 }],
        opts: [O('Was jetzt?', 'What now?', 'next', { tone: 'ask' })],
      }),
      N('rep_slain', 'h_captain', 'Der Eisenhirte ist tot. Die Knechte fallen um wie Puppen ohne Fäden. Ich habe heute Morgen zwei meiner Leute unter ihnen erkannt. Wir begraben sie, bevor der Schnee es tut.', 'The Iron Shepherd is dead. The thralls drop like puppets without strings. This morning I recognised two of my own among them. We’ll bury them before the snow does.', {
        entry: true, if: [active('m2_shepherd', 2)],
        fx: [{ set: 'shepherd_reported' }, { rep: 'order', v: 1 }],
        opts: [O('Was jetzt?', 'What now?', 'next', { tone: 'ask' })],
      }),
      N('next', 'h_captain', 'Jetzt? Ein Bote kam aus Lichtwacht, der letzten Festung des Ordens. Ordensmeisterin Hadris ruft jeden, der eine Klinge halten kann. Hinter Lichtwacht klafft die Narbe – und in ihr steht Morvaths Turm. Es gibt einen Wagen. Nimm ihn.', 'Now? A messenger came from Lichtwacht, the Order’s last fortress. Grandmaster Hadris is calling everyone who can hold a blade. Beyond Lichtwacht gapes the Scar – and in it stands Morvath’s tower. There is a wagon. Take it.', {
        opts: [O('Ich bin bereit.', 'I am ready.', undefined, { tone: 'kind' })],
      }),
      N('again', 'h_captain', 'Der Pass wartet nicht, und der Winter auch nicht.', 'The pass won’t wait, and neither will winter.', {
        entry: true, if: [{ flag: 'h_captain_met' }],
        opts: [
          O('Erzähl mir noch einmal vom Pass.', 'Tell me about the pass again.', 'pass', { tone: 'ask' }),
          O('Erzähl mir von Brannoc.', 'Tell me about Brannoc.', 'deserter', { tone: 'ask', if: [{ not: { companion: 'brannoc', joined: true } }] }),
          O('Bis später.', 'Later.', undefined, { tone: 'leave' }),
        ],
      }),
      N('hello', 'h_captain', 'Du bist also der Grauhafener. Man sagt, du hast eine Glocke zum Schweigen gebracht. Ich hoffe, du kannst auch zuhören.', 'So you’re the one from Grauhafen. They say you silenced a bell. I hope you can also listen.', {
        entry: true, fx: [{ set: 'h_captain_met' }],
        opts: [
          O('Ich will über den Pass.', 'I want to cross the pass.', 'pass', { tone: 'kind' }),
          O('Wer bezahlt Euch eigentlich?', 'Who pays you, anyway?', 'pay', { tone: 'ask', once: true }),
        ],
      }),
      N('pay', 'h_captain', 'Die Gilde zahlt fürs Salz, die Stillen zahlen fürs Schweigen, und der Orden zahlt nicht, aber er erwartet. Ich nehme, was kommt.', 'The Guild pays for salt, the Silent pay for silence, and the Order doesn’t pay but expects. I take what comes.', {
        opts: [O('Und der Pass?', 'And the pass?', 'pass', { tone: 'ask' })],
      }),
      N('pass', 'h_captain', 'Auf dem Frostpass gehen Wiedergänger um, und hinter ihm marschieren Eisenknechte – Soldaten der Wacht, die die Asche in ihre Rüstung gegossen hat. Sie folgen einem Riesen mit Hirtenhaken. Wir nennen ihn den Eisenhirten. Ich brauche jemanden, der den Weg kennt. Es gibt nur einen: Brannoc. Er sitzt im „Kalten Herd“ und trinkt, seit er hier ist.', 'Wights walk the Frost Pass, and beyond it march iron thralls – Watch soldiers whose armour the ash has cast them into. They follow a giant with a shepherd’s crook. We call him the Iron Shepherd. I need someone who knows the way. There’s only one: Brannoc. He sits in the “Cold Hearth” and has been drinking since he got here.', {
        fx: [{ set: 'h_captain_met' }, { quest: 'm2_pass', to: 'active' }],
        opts: [
          O('Ich hole ihn.', 'I’ll fetch him.', undefined, { tone: 'leave' }),
          O('Ein Deserteur als Führer?', 'A deserter as a guide?', 'deserter', { tone: 'ask' }),
        ],
      }),
      N('deserter', 'h_captain', 'Er hat die Wacht verlassen, als sie ihm Unrecht befahl. Die meisten Deserteure, die ich kenne, hatten schlechtere Gründe. Und er kennt jeden Stein da oben.', 'He left the Watch when it ordered him to do wrong. Most deserters I know had worse reasons. And he knows every stone up there.', {
        opts: [O('Gut.', 'Fine.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Brannoc (vor dem Beitritt und in der Gruppe)
  {
    id: 'd2_brannoc', nodes: [
      N('p_late', 'brannoc', 'Wir sind zu spät. Was auch immer da oben geschehen ist – Corvin hört keinen Pfiff mehr. Behalte ihn. Ich will ihn nicht sehen.', 'We’re too late. Whatever happened up there – Corvin hears no whistle any more. Keep it. I don’t want to see it.', {
        entry: true, if: [active('c_brannoc', 1), { flag: 'shepherd_fate' }], mood: 'sad',
        fx: [{ set: 'brannoc_whistle' }],
      }),
      N('p_mercy', 'brannoc', 'Der Pfiff. Hirschhorn, und meine Kerben sind noch drin. Ich hab ihn geschnitzt, damit sein Hund ihn im Sturm findet. Wenn Corvin den Ton hört … vielleicht findet er sich selbst. Blas ihn, wenn er wankt. Nicht vorher – sonst zerschlägt er dir den Schädel, bevor er zuhört.', 'The whistle. Antler, and my notches are still in it. I carved it so his dog could find him in a storm. If Corvin hears that note … maybe he’ll find himself. Blow it when he staggers. Not before – or he’ll split your skull before he listens.', {
        entry: true, if: [active('c_brannoc', 1)],
        fx: [{ set: 'brannoc_whistle' }, { set: 'shepherd_mercy_ready' }],
        opts: [O('Ich versuche es.', 'I’ll try.', undefined, { tone: 'kind' }), O('Und wenn er nicht zuhört?', 'And if he doesn’t listen?', 'hirte_hard', { tone: 'hard' })],
      }),
      N('p_after', 'brannoc', 'Er lebt. Bei den Stillen lernt er, wieder einen Löffel zu halten. Gestern hat er meinen Namen gesagt. Falsch, aber gesagt. Ich schulde dir mehr, als ich zahlen kann. Nimm wenigstens das hier.', 'He lives. The Silent are teaching him to hold a spoon again. Yesterday he said my name. Wrong, but he said it. I owe you more than I can pay. At least take this.', {
        entry: true, if: [{ quest: 'c_brannoc', state: 'done' }, { flag: 'shepherd_spared' }, { unset: 'brannoc_thanked' }],
        fx: [{ set: 'brannoc_thanked' }, { give: 'potion_hp', n: 3 }],
      }),
      N('p_after2', 'brannoc', 'Er ist frei. Auf die eine oder andere Art. Wenn das hier vorbei ist, trinke ich auf ihn. Einen Krug. Vielleicht zwei.', 'He’s free. One way or another. When this is over, I’ll drink to him. One mug. Maybe two.', {
        entry: true, if: [{ quest: 'c_brannoc', state: 'done' }, { unset: 'brannoc_mourned' }],
        fx: [{ set: 'brannoc_mourned' }], mood: 'sad',
      }),
      N('p_main', 'brannoc', 'Was ist? Ich hab nur kurz die Augen zugemacht.', 'What is it? I only closed my eyes for a moment.', {
        entry: true, if: [{ companion: 'brannoc', joined: true }],
        opts: [
          O('Erzähl mir vom Eisenhirten.', 'Tell me about the Iron Shepherd.', 'hirte', { tone: 'ask', if: [{ quest: 'c_brannoc', state: 'none' }] }),
          O('Was hältst du von Mirela?', 'What do you think of Mirela?', 'b_mirela', { tone: 'ask', if: [{ companion: 'mirela' }], once: true }),
          O('Was hältst du von Vesna?', 'What do you think of Vesna?', 'b_vesna', { tone: 'ask', if: [{ companion: 'vesna' }], once: true }),
          O('Was wirst du tun, wenn das hier vorbei ist?', 'What will you do when this is over?', 'after', { tone: 'ask', if: [{ ch: 3 }], once: true }),
          O('Wie geht es dir?', 'How are you holding up?', 'how', { tone: 'kind' }),
          O('Nichts. Weiter.', 'Nothing. Let’s go.', undefined, { tone: 'leave' }),
        ],
      }),
      N('hello', 'brannoc', 'Wenn du Geld willst: Ich hab keins. Wenn du Schnaps willst: Besorg dir deinen eigenen.', 'If you want money: I have none. If you want liquor: get your own.', {
        entry: true,
        opts: [
          O('Hauptmann Haller schickt mich. Du kennst den Pass.', 'Captain Haller sent me. You know the pass.', 'pass', { tone: 'ask' }),
          O('Du warst bei der Silbernen Wacht.', 'You were in the Silver Watch.', 'watch', { tone: 'ask', once: true }),
          O('Schon gut.', 'Never mind.', undefined, { tone: 'leave' }),
        ],
      }),
      N('watch', 'brannoc', 'War. Dreißig Jahre. Dann hat man mir befohlen, Kinder aus ihren Betten zu jagen, weil Asche auf ihren Dächern lag. Ich hab den Befehl nicht verstanden. Also bin ich gegangen. Das nennen sie Desertion. Ich nenne es Feierabend.', 'Was. Thirty years. Then they ordered me to drag children from their beds because ash lay on their roofs. I didn’t understand the order. So I left. They call it desertion. I call it clocking off.', {
        opts: [O('Haller sagt, du kennst den Pass.', 'Haller says you know the pass.', 'pass', { tone: 'ask' }), O('Ich lass dich in Ruhe.', 'I’ll leave you be.', undefined, { tone: 'leave' })],
      }),
      N('pass', 'brannoc', 'Der Pass. Natürlich. … Da oben ist mehr als Schnee, Junge. Da oben ist Corvin. Der Eisenhirte, wie ihr ihn nennt. Ich nenne ihn „den Mann, der mir zweimal das Leben gerettet hat“.', 'The pass. Of course. … There’s more than snow up there, lad. Up there is Corvin. The Iron Shepherd, as you lot call him. I call him “the man who saved my life twice”.', {
        mood: 'sad',
        opts: [
          O('Dann komm mit. Vielleicht ist noch etwas von ihm übrig.', 'Then come with me. Maybe something of him is left.', 'join', { tone: 'kind' }),
          O('Mir ist egal, wer er war. Ich brauche einen Führer.', 'I don’t care who he was. I need a guide.', 'join_hard', { tone: 'hard' }),
          O('Ich zahle dir den nächsten Krug. Und den danach.', 'I’ll pay for your next mug. And the one after.', 'join_deal', { tone: 'deal', if: [{ gold: 10 }] }),
        ],
      }),
      N('join', 'brannoc', '… Vielleicht. Gut. Ich hol meinen Schild. Der ist schwerer, als ich ihn in Erinnerung hab.', '… Maybe. All right. I’ll fetch my shield. It’s heavier than I remember.', {
        fx: [{ set: 'brannoc_met' }, { join: 'brannoc' }, { set: 'brannoc_hope' }],
      }),
      N('join_hard', 'brannoc', 'Ehrlich. Gefällt mir besser als Mitleid. Ich komme mit. Aber wenn wir ihn finden, redest du nicht über ihn, als wär er Vieh.', 'Honest. I like that better than pity. I’ll come. But when we find him, don’t talk about him like he’s cattle.', {
        fx: [{ set: 'brannoc_met' }, { join: 'brannoc' }, { set: 'brannoc_hard' }],
      }),
      N('join_deal', 'brannoc', 'Das ist die beste Bezahlung, die mir die Wacht je angeboten hat. Gehen wir, bevor ich nüchtern werde.', 'That’s the best pay the Watch ever offered me. Let’s go before I sober up.', {
        fx: [{ set: 'brannoc_met' }, { join: 'brannoc' }, { gold: -10 }],
      }),
      N('hirte', 'brannoc', 'Corvin hatte einen Hund. Bärtig, dumm, treu. Ich hab ihm einen Pfiff geschnitzt, aus Hirschhorn. Als der Hund starb, hat Corvin den Pfiff im alten Wachtlager auf den Rabenhöhen vergraben, unter dem Banner. Wenn er den Ton hört … vielleicht erinnert er sich, wer er war.', 'Corvin had a dog. Bearded, stupid, loyal. I carved him a whistle from antler. When the dog died, Corvin buried the whistle in the old Watch camp on the Raven Heights, under the banner. If he hears that note … maybe he’ll remember who he was.', {
        fx: [{ quest: 'c_brannoc', to: 'active' }],
        opts: [O('Wir holen den Pfiff.', 'We’ll get the whistle.', undefined, { tone: 'kind' }), O('Und wenn er sich nicht erinnert?', 'And if he doesn’t remember?', 'hirte_hard', { tone: 'hard' })],
      }),
      N('hirte_hard', 'brannoc', 'Dann tu, was nötig ist. Ich halt dich nicht auf. Ich schau nur nicht hin.', 'Then do what’s necessary. I won’t stop you. I just won’t watch.', { mood: 'sad' }),
      N('how', 'brannoc', 'Meine Knie sagen Schnee voraus. Mein Gewissen sagt Schlimmeres. Sonst gut.', 'My knees predict snow. My conscience predicts worse. Otherwise fine.', {
        opts: [O('Noch etwas …', 'One more thing …', 'p_main', { tone: 'ask' }), O('Weiter.', 'Let’s go.', undefined, { tone: 'leave' })],
      }),
      N('after', 'brannoc', 'Eine Schenke aufmachen. „Zum Ehrlichen Deserteur“. Erste Runde für jeden, der einen Befehl verweigert hat. Ich wär in einer Woche pleite.', 'Open a tavern. “The Honest Deserter”. First round free for anyone who ever refused an order. I’d be broke in a week.', {
        opts: [O('Ich komme vorbei.', 'I’ll stop by.', undefined, { tone: 'kind' })],
      }),
      N('b_mirela', 'brannoc', 'Die Hexe? Sie hat mir gestern die Hand eingefroren, weil ich ihren Tee probiert hab. Ich mag sie.', 'The witch? She froze my hand yesterday because I tried her tea. I like her.', { next: 'b_mirela2' }),
      N('b_mirela2', 'mirela', 'Er hat ihn nicht probiert. Er hat ihn ausgetrunken. Mitsamt der Kanne.', 'He didn’t try it. He drank it. Pot and all.', { next: 'b_mirela3' }),
      N('b_mirela3', 'brannoc', 'Die Kanne war klein.', 'It was a small pot.'),
      N('b_vesna', 'brannoc', 'Vesna schießt besser als jeder Ordensschütze, den ich kannte. Und sie traut mir nicht. Kluges Mädchen.', 'Vesna shoots better than any Order archer I ever knew. And she doesn’t trust me. Clever girl.', { next: 'b_vesna2' }),
      N('b_vesna2', 'vesna', 'Ich traue niemandem, der so viel lacht. Wer so viel lacht, hat viel zu verstecken.', 'I trust no one who laughs that much. People who laugh that much have a lot to hide.', { next: 'b_vesna3' }),
      N('b_vesna3', 'brannoc', 'Siehst du? Klug.', 'See? Clever.'),
    ],
  },
  // ------------------------------------------------------------------ Hüterin Maelis (Stille, Laden)
  {
    id: 'd2_keeper', nodes: [
      N('vow', 'h_keeper', 'Bruder Oswin hat das Schweigen gebrochen. Die Regel verlangt, dass er dem Kloster übergeben wird und ein Jahr im Dunkeln sitzt. Du hast mit ihm gesprochen. Was rätst du?', 'Brother Oswin has broken the silence. The rule demands that he be handed to the monastery and sit a year in darkness. You spoke with him. What do you advise?', {
        entry: true, if: [{ quest: 's2_silent_vow', state: 'active' }],
        opts: [
          O('Was geschieht mit ihm im Dunkeln?', 'What happens to him in the dark?', 'v_ask', { tone: 'ask', once: true }),
          O('Er sprach, um Leben zu retten. Lasst ihn frei.', 'He spoke to save lives. Let him go.', 'v_protect', { tone: 'kind' }),
          O('Regeln halten euch zusammen. Übergebt ihn.', 'Rules hold you together. Hand him over.', 'v_hand', { tone: 'hard' }),
        ],
      }),
      N('v_ask', 'h_keeper', 'Er schweigt. Er hört. Er lernt, dass Worte Gewicht haben. Die meisten kommen klüger zurück. Manche kommen nicht zurück.', 'He keeps silent. He listens. He learns that words have weight. Most come back wiser. Some don’t come back.', {
        opts: [
          O('Lasst ihn frei.', 'Let him go.', 'v_protect', { tone: 'kind' }),
          O('Übergebt ihn.', 'Hand him over.', 'v_hand', { tone: 'hard' }),
        ],
      }),
      N('v_protect', 'h_keeper', '… Dann soll er dem Kloster auf andere Weise dienen. Er geht voraus und zündet die Lampen am Pfad an. Die Regel wird es mir nicht verzeihen. Vielleicht ich mir schon.', '… Then let him serve the monastery another way. He’ll go ahead and light the lamps along the path. The rule won’t forgive me. Perhaps I will.', {
        fx: [{ set: 'oswin_protected' }, { set: 'oswin_decided' }, { rep: 'still', v: -1 }],
      }),
      N('v_hand', 'h_keeper', 'So sei es. Hier – die Stillen danken nicht mit Worten, sondern mit Silber.', 'So be it. Here – the Silent give thanks not with words but with silver.', {
        fx: [{ set: 'oswin_handed' }, { set: 'oswin_decided' }, { rep: 'still', v: 1 }, { gold: 50 }],
      }),
      N('arch_saved', 'h_keeper', 'Die Schriften sind auf dem Weg nach Lichtwacht. Du hast gegen meinen Rat entschieden. Ich habe drei Nächte nicht geschlafen. Dann habe ich zum ersten Mal seit zwanzig Jahren gelacht. Geh mit Licht, Taren.', 'The scriptures are on their way to Lichtwacht. You decided against my counsel. I did not sleep for three nights. Then I laughed for the first time in twenty years. Go with light, Taren.', {
        entry: true, if: [{ flag: 'archive_saved' }, { unset: 'keeper_arch_talk' }], fx: [{ set: 'keeper_arch_talk' }],
        opts: [O('Zeig mir eure Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_still' }] }), O('Leb wohl.', 'Farewell.', undefined, { tone: 'leave' })],
      }),
      N('arch_burned', 'h_keeper', 'Asche zu Asche. Vielleicht war es richtig. Wir werden es nie wissen – das ist der Preis des Feuers.', 'Ash to ash. Perhaps it was right. We shall never know – that is the price of fire.', {
        entry: true, if: [{ flag: 'archive_burned' }, { unset: 'keeper_arch_talk' }], fx: [{ set: 'keeper_arch_talk' }], mood: 'sad',
        opts: [O('Zeig mir eure Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_still' }] }), O('Leb wohl.', 'Farewell.', undefined, { tone: 'leave' })],
      }),
      N('arch', 'h_keeper', 'Das Schweigesiegel ist in den Salzminen, bei der Witwe. Ohne Siegel bleibt das Archiv verschlossen – für sie und für uns.', 'The Seal of Silence is in the salt mines, with the Widow. Without the seal the archive stays shut – for her and for us.', {
        entry: true, if: [{ quest: 'm2_archive', state: 'active' }],
        opts: [O('Zeig mir eure Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_still' }] }), O('Ich gehe.', 'I’m going.', undefined, { tone: 'leave' })],
      }),
      N('shop_only', 'h_keeper', 'Die Stillen haben Salben, Kerzen und Schriften. Wähle mit Bedacht.', 'The Silent have salves, candles and scriptures. Choose with care.', {
        entry: true, if: [{ quest: 'm2_archive', state: ['done', 'failed'] }],
        opts: [O('Zeig mir eure Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_still' }] }), O('Leb wohl.', 'Farewell.', undefined, { tone: 'leave' })],
      }),
      N('hello', 'h_keeper', 'Du trägst den Mondsplitter in der Hand. Wir haben dich erwartet, Taren aus Grauhafen.', 'You carry the moon-shard in your hand. We have been expecting you, Taren of Grauhafen.', {
        entry: true,
        opts: [
          O('Woher kennst du meinen Namen?', 'How do you know my name?', 'name', { tone: 'ask' }),
          O('Zeig mir eure Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_still' }] }),
          O('Ich habe keine Zeit für Rätsel.', 'I have no time for riddles.', 'archive_ask', { tone: 'hard' }),
        ],
      }),
      N('name', 'h_keeper', 'Die Stillen schreiben auf, was andere vergessen. Vor sieben Jahren schrieben wir den Namen deiner Mutter: Aldra, Frau des Fährmanns. Sie ging in der ersten Aschennacht nach Osten, barfuß, mit offenen Augen. Wohin, schrieben wir nicht.', 'The Silent write down what others forget. Seven years ago we wrote your mother’s name: Aldra, the ferryman’s wife. She walked east on the first night of ash, barefoot, eyes open. Where to, we did not write.', {
        fx: [{ set: 'heard_aldra' }], mood: 'sad',
        opts: [O('Weiter.', 'Go on.', 'archive_ask', { tone: 'ask' })],
      }),
      N('archive_ask', 'h_keeper', 'Hinter dem Pass liegt unser Kloster, darunter das Archiv: die Schriften des Silbernen Zirkels. Morvath will sie. Die Salzwitwe, eine seiner Häscherinnen, hat unser Schweigesiegel gestohlen und sich in die Salzminen zurückgezogen. Ohne Siegel öffnet sich das Archiv nicht. Hol es. Dann entscheiden wir, was mit den Schriften geschieht.', 'Beyond the pass lies our monastery, and beneath it the archive: the scriptures of the Silver Circle. Morvath wants them. The Salt Widow, one of his Hunters, stole our Seal of Silence and withdrew into the salt mines. Without the seal the archive will not open. Bring it back. Then we decide what becomes of the scriptures.', {
        fx: [{ quest: 'm2_archive', to: 'active' }],
        opts: [O('Ich hole das Siegel.', 'I’ll get the seal.', undefined, { tone: 'kind' }), O('Warum vertraut ihr mir?', 'Why do you trust me?', 'trust', { tone: 'ask' })],
      }),
      N('trust', 'h_keeper', 'Wir vertrauen niemandem. Wir haben nur keine Wahl mehr.', 'We trust no one. We simply have no choice left.'),
    ],
  },
  // ------------------------------------------------------------------ Bruder Oswin (Hohenast)
  {
    id: 'd2_brother', nodes: [
      N('thanks', 'h_brother', 'Ich gehe voraus ins Kloster. Jemand muss die Lampen am Pfad anzünden. Danke, dass du für mich gesprochen hast – ich weiß, wie schwer Worte sein können.', 'I’ll go ahead to the monastery. Someone must light the lamps along the path. Thank you for speaking for me – I know how heavy words can be.', { entry: true, if: [{ flag: 'oswin_protected' }] }),
      N('wait', 'h_brother', 'Die Hüterin entscheidet. Ich habe keine Angst. … Doch. Ein wenig.', 'The Keeper decides. I am not afraid. … Well. A little.', { entry: true, if: [{ quest: 's2_silent_vow', state: 'active' }] }),
      N('hello', 'h_brother', 'Du siehst mich an, als hättest du nie einen Mönch sprechen hören. Hast du auch nicht. Wir schweigen seit dreihundert Jahren.', 'You look at me as if you’d never heard a monk speak. You haven’t. We’ve been silent for three hundred years.', {
        entry: true,
        opts: [O('Warum sprichst du dann?', 'Then why do you speak?', 'why', { tone: 'ask' }), O('Ich störe nicht.', 'I won’t disturb you.', undefined, { tone: 'leave' })],
      }),
      N('why', 'h_brother', 'Weil die Eisenknechte im Frühling das Dorf Kahlstein holten und ich es sah und schwieg. Elf Menschen. Beim nächsten Mal schrie ich. Weißbach lebt. Die Regel sagt, ich muss dafür büßen.', 'Because in spring the iron thralls took the village of Kahlstein, and I saw it and kept silent. Eleven people. The next time, I screamed. Weissbach lives. The rule says I must atone for it.', {
        fx: [{ set: 'oswin_heard' }, { quest: 's2_silent_vow', to: 'active' }],
        opts: [
          O('Ich rede mit der Hüterin.', 'I’ll speak with the Keeper.', undefined, { tone: 'kind' }),
          O('Regeln halten eine Ordnung zusammen.', 'Rules hold an order together.', 'rule', { tone: 'hard' }),
        ],
      }),
      N('rule', 'h_brother', 'Ja. Und manchmal halten sie sie zusammen wie ein Sarg.', 'Yes. And sometimes they hold it together like a coffin.'),
    ],
  },
  // ------------------------------------------------------------------ Lisbet Kohl (Händlerin)
  {
    id: 'd2_merchant', nodes: [
      N('ore_offer', 'h_merchant', 'Ist das Sternenerz in deinem Beutel? Ich rieche es – es riecht nach Gewitter. Ich zahle dir hundertzwanzig Silber. Durgan zahlt dir nur mit Dank.', 'Is that star ore in your pouch? I can smell it – it smells like a thunderstorm. I’ll pay you a hundred and twenty silver. Durgan only pays in gratitude.', {
        entry: true, if: [active('s2_smith_ore', 1), { item: 'q_star_ore' }, { unset: 'lisbet_offer_seen' }],
        fx: [{ set: 'lisbet_offer_seen' }],
        opts: [
          O('Abgemacht.', 'Deal.', 'ore_sold', { tone: 'deal' }),
          O('Es gehört dem Schmied.', 'It belongs to the smith.', 'hello', { tone: 'kind' }),
        ],
      }),
      N('ore_sold', 'h_merchant', 'Kluge Wahl. Die Gilde merkt sich, wer klug ist.', 'Smart choice. The Guild remembers who is smart.', {
        fx: [{ take: 'q_star_ore' }, { gold: 120 }, { set: 'ore_sold' }, { rep: 'guild', v: 1 }, { quest: 's2_smith_ore', to: 'failed' }],
      }),
      N('hello', 'h_merchant', 'Willkommen bei der Glutgilde. Wir verkaufen alles, was dich am Leben hält – zu Preisen, die dich daran erinnern, dass Leben teuer ist.', 'Welcome to the Ember Guild. We sell everything that keeps you alive – at prices that remind you life is expensive.', {
        entry: true,
        opts: [
          O('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_hohenast' }] }),
          O('Was weißt du über die Asche?', 'What do you know about the ash?', 'ash', { tone: 'ask', once: true }),
          O('Bis bald.', 'See you.', undefined, { tone: 'leave' }),
        ],
      }),
      N('ash', 'h_merchant', 'Dass sie Geld wert ist. Mondasche härtet Stahl, schärft Runen und heilt Brandwunden, wenn man sie richtig mischt. Die Gilde kauft sie, wo sie fällt. Sag es nicht weiter. Oder doch – es ändert nichts.', 'That it’s worth money. Moon-ash hardens steel, sharpens runes and heals burns if you mix it right. The Guild buys it wherever it falls. Don’t tell anyone. Or do – it changes nothing.', {
        fx: [{ set: 'guild_ash_secret' }, { codex: 'l2_ash_trade' }],
        opts: [O('Zeig mir deine Waren.', 'Show me your wares.', undefined, { tone: 'deal', fx: [{ shop: 'shop_hohenast' }] }), O('Ich gehe.', 'I’m off.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Meister Durgan (Schmied)
  {
    id: 'd2_smith', nodes: [
      N('ore_give', 'h_smith', 'Sternenerz! Spürst du, wie es summt? Gib her – heute Nacht schmiede ich, und morgen zeige ich dir, wie man Splitterpfeile dreht, die in Eisenknechten aufplatzen.', 'Star ore! Feel how it hums? Give it here – tonight I forge, and tomorrow I’ll show you how to twist splinter arrows that burst inside iron thralls.', {
        entry: true, if: [active('s2_smith_ore', 1), { item: 'q_star_ore' }],
        opts: [
          O('Hier, nimm es.', 'Here, take it.', 'ore_thanks', { tone: 'kind', fx: [{ take: 'q_star_ore' }, { set: 'ore_delivered' }] }),
          O('Später.', 'Later.', undefined, { tone: 'leave' }),
        ],
      }),
      N('ore_thanks', 'h_smith', 'Eisen hört zu, sag ich immer. Und manchmal auch ein Mensch.', 'Iron listens, I always say. And sometimes a person does too.', { opts: [O('Lass mich deine Arbeit sehen.', 'Let me see your work.', undefined, { tone: 'deal', fx: [{ smith: true }] }), O('Bis bald.', 'See you.', undefined, { tone: 'leave' })] }),
      N('ore_sold', 'h_smith', 'Lisbet hat einen neuen Klumpen Sternenerz in ihrem Schaufenster. Seltsam, nicht? … Ich schmiede trotzdem für dich. Ich bin nur nicht mehr so gesprächig.', 'Lisbet has a new lump of star ore in her window. Strange, isn’t it? … I’ll still forge for you. I’m just not as chatty any more.', {
        entry: true, if: [{ flag: 'ore_sold' }, { unset: 'durgan_sulk' }], fx: [{ set: 'durgan_sulk' }], mood: 'angry',
        opts: [O('Zeig mir deine Arbeit.', 'Show me your work.', undefined, { tone: 'deal', fx: [{ smith: true }] })],
      }),
      N('hello', 'h_smith', 'Was brauchst du? Schärfe, Gewicht, Feuer im Stahl?', 'What do you need? An edge, weight, fire in the steel?', {
        entry: true,
        opts: [
          O('Zeig mir deine Arbeit.', 'Show me your work.', undefined, { tone: 'deal', fx: [{ smith: true }] }),
          O('Du siehst beschäftigt aus.', 'You look busy.', 'ore_ask', { tone: 'ask', if: [{ quest: 's2_smith_ore', state: 'none' }] }),
          O('Bis bald.', 'See you.', undefined, { tone: 'leave' }),
        ],
      }),
      N('ore_ask', 'h_smith', 'Ich will eine Klinge schmieden, die Eisenknechte schneidet. Dafür brauche ich Sternenerz. Tief in den Salzminen gibt es eine Ader, im Südosten, wo das Salz blau leuchtet. Bring mir einen Brocken.', 'I want to forge a blade that cuts iron thralls. For that I need star ore. Deep in the salt mines there’s a vein, in the south-east, where the salt glows blue. Bring me a lump.', {
        fx: [{ quest: 's2_smith_ore', to: 'active' }],
        opts: [O('Ich bringe es dir.', 'I’ll bring it.', undefined, { tone: 'kind' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Anwe Kalvin (Witwe)
  {
    id: 'd2_widow', nodes: [
      N('ring', 'h_widow', 'Du warst oben. Ich sehe es an deinen Stiefeln. Hast du ihn gefunden?', 'You’ve been up there. I can see it on your boots. Did you find him?', {
        entry: true, if: [active('s2_frozen_patrol', 3)],
        opts: [
          O('Ja. Er ist tot. Hier ist sein Ring.', 'Yes. He’s dead. Here is his ring.', 'r_give', { tone: 'kind', if: [{ item: 'q_kalvin_ring' }] }),
          O('Nein. Ich habe nichts gefunden.', 'No. I found nothing.', 'r_lie', { tone: 'lie' }),
        ],
      }),
      N('r_give', 'h_widow', 'Ein Hufeisen. Er hatte Angst vor Pferden, weißt du, und ritt trotzdem jeden Tag. … Danke. Jetzt weiß ich es. Das ist mehr, als die Wacht mir gegeben hat.', 'A horseshoe. He was afraid of horses, you know, and rode every day anyway. … Thank you. Now I know. That’s more than the Watch ever gave me.', {
        fx: [{ take: 'q_kalvin_ring' }, { set: 'patrol_ring_returned' }, { set: 'patrol_told' }, { rep: 'order', v: 1 }], mood: 'sad',
      }),
      N('r_lie', 'h_widow', 'Dann hoffe ich weiter. Vielleicht ist das grausamer. Vielleicht auch nicht.', 'Then I’ll keep hoping. Maybe that is crueller. Maybe not.', {
        fx: [{ set: 'patrol_ring_kept' }, { set: 'patrol_told' }],
      }),
      N('wait', 'h_widow', 'Die Krumme Kiefer, auf halber Höhe des Passes. Dort halten alle Streifen Rast.', 'The Crooked Pine, halfway up the pass. That’s where every patrol rests.', { entry: true, if: [{ quest: 's2_frozen_patrol', state: 'active' }] }),
      N('done_r', 'h_widow', 'Ich habe den Ring an eine Kette gehängt. Er ist schwer. Gut so.', 'I put the ring on a chain. It’s heavy. That’s good.', { entry: true, if: [{ flag: 'patrol_ring_returned' }] }),
      N('done_k', 'h_widow', 'Jeden Abend stelle ich eine Kerze ins Fenster. Für den Fall.', 'Every evening I put a candle in the window. Just in case.', { entry: true, if: [{ flag: 'patrol_ring_kept' }] }),
      N('hello', 'h_widow', 'Mein Mann Kalvin ritt mit der Streife über den Pass, vor dem ersten Schnee. Die Streife kam nicht zurück. Die Wacht sagt, sie seien desertiert. Kalvin desertiert nicht. Er hat Angst vor Pferden – wie soll er da fliehen?', 'My husband Kalvin rode out with the patrol over the pass, before the first snow. The patrol never came back. The Watch says they deserted. Kalvin doesn’t desert. He’s afraid of horses – how would he flee?', {
        entry: true,
        opts: [
          O('Ich halte nach ihm Ausschau.', 'I’ll look for him.', 'accept', { tone: 'kind' }),
          O('Wo wollte die Streife hin?', 'Where was the patrol headed?', 'where', { tone: 'ask' }),
          O('Tut mir leid.', 'I’m sorry.', undefined, { tone: 'leave' }),
        ],
      }),
      N('where', 'h_widow', 'Zur Krummen Kiefer, auf halber Höhe. Dort halten alle Streifen Rast.', 'To the Crooked Pine, halfway up. Every patrol rests there.', {
        opts: [O('Ich sehe nach.', 'I’ll look.', 'accept', { tone: 'kind' }), O('Tut mir leid.', 'I’m sorry.', undefined, { tone: 'leave' })],
      }),
      N('accept', 'h_widow', 'Er trägt einen Ring mit einem Hufeisen darauf. Ein Witz zwischen uns. Bring mir den Ring. Oder bring mir ihn.', 'He wears a ring with a horseshoe on it. A joke between us. Bring me the ring. Or bring me him.', {
        fx: [{ quest: 's2_frozen_patrol', to: 'active' }],
      }),
    ],
  },
  // ------------------------------------------------------------------ Gefreiter Pell (Frostpass)
  {
    id: 'd2_soldier', nodes: [
      N('after', 'f_soldier', 'Geh zu ihnen. Bitte. Ich kann sie nicht mehr ansehen.', 'Go to them. Please. I can’t look at them any more.', { entry: true, if: [{ flag: 'pell_heard' }] }),
      N('hello', 'f_soldier', 'Nicht … nicht näher. Ich weiß nicht, ob du lebst. Ich weiß nicht, ob ich lebe.', 'Don’t … don’t come closer. I don’t know if you’re alive. I don’t know if I am.', {
        entry: true, mood: 'fear',
        opts: [O('Ich lebe. Was ist passiert?', 'I’m alive. What happened?', 'story', { tone: 'kind' })],
      }),
      N('story', 'f_soldier', 'Wir rasteten an der Krummen Kiefer. Nachts fiel Asche statt Schnee. Am Morgen standen die anderen auf – nur atmeten sie nicht mehr. Kalvin hat mich weggestoßen, bevor er sich umdrehte. Sie sind da drüben bei den Felsen. Erlöse sie.', 'We rested at the Crooked Pine. At night ash fell instead of snow. In the morning the others stood up – only they weren’t breathing. Kalvin shoved me away before he turned. They’re over there by the rocks. Set them free.', {
        fx: [{ set: 'pell_heard' }], mood: 'fear',
        opts: [
          O('Geh nach Hohenast. Ich kümmere mich darum.', 'Go to Hohenast. I’ll take care of it.', undefined, { tone: 'kind' }),
          O('Hast du Kalvins Ring gesehen?', 'Did you see Kalvin’s ring?', 'ringq', { tone: 'ask' }),
        ],
      }),
      N('ringq', 'f_soldier', 'Er trug ihn immer. Er wird ihn noch tragen.', 'He always wore it. He’ll be wearing it still.'),
    ],
  },
  // ------------------------------------------------------------------ Vorarbeiter Rutger
  {
    id: 'd2_foreman', nodes: [
      N('decide', 'h_foreman', 'Die Stollen sind frei? Gut. Dann sollen die Leute zurück an die Arbeit. Mit ihrer Schuld, versteht sich.', 'The tunnels are clear? Good. Then the workers can go back. With their debt, of course.', {
        entry: true, if: [active('s2_salt_debt', 2)],
        opts: [
          O('Erlass ihnen die Schuld, sonst gräbt nächsten Winter niemand mehr für die Gilde.', 'Forgive their debt, or next winter no one digs for the Guild.', 'd_fair', { tone: 'kind', if: [{ attr: 'wil', min: 12 }] }),
          O('Ich zahle ihre Schuld. Hundert Silber.', 'I’ll pay their debt. A hundred silver.', 'd_paid', { tone: 'deal', if: [{ gold: 100 }] }),
          O('Sie gehen zurück. Zu deinen Bedingungen.', 'They go back. On your terms.', 'd_forced', { tone: 'hard' }),
        ],
      }),
      N('d_fair', 'h_foreman', '… Du redest wie ein Ratsherr. Und leider hast du recht. Die Schuld ist erlassen. Sag es ihnen, bevor ich es mir anders überlege.', '… You talk like a councillor. And unfortunately you’re right. The debt is forgiven. Tell them before I change my mind.', {
        fx: [{ set: 'salt_fair' }, { set: 'salt_decided' }],
      }),
      N('d_paid', 'h_foreman', 'Silber ist Silber. Die Bücher sind sauber. Die Gilde ist zufrieden, und du bist ärmer. So läuft die Welt.', 'Silver is silver. The books are clean. The Guild is satisfied, and you are poorer. That’s how the world turns.', {
        fx: [{ gold: -100 }, { set: 'salt_fair' }, { set: 'salt_paid' }, { set: 'salt_decided' }, { rep: 'guild', v: 1 }],
      }),
      N('d_forced', 'h_foreman', 'Endlich jemand mit Verstand. Hier, für deine Mühe.', 'Finally someone with sense. Here, for your trouble.', {
        fx: [{ gold: 80 }, { set: 'salt_forced' }, { set: 'salt_decided' }, { rep: 'guild', v: 1 }],
      }),
      N('wait', 'h_foreman', 'Die Bergleute hocken in den Minen. Krabbler in den Stollen, sagen sie. Ich sage: Ausreden.', 'The miners are squatting in the mines. Crawlers in the tunnels, they say. I say: excuses.', { entry: true, if: [{ quest: 's2_salt_debt', state: 'active' }] }),
      N('done', 'h_foreman', 'Das Salz fließt wieder. Was willst du noch?', 'The salt flows again. What else do you want?', { entry: true, if: [{ quest: 's2_salt_debt', state: 'done' }] }),
      N('hello', 'h_foreman', 'Die Bergleute haben die Arbeit niedergelegt und sich in den Minen verschanzt. Krabbler in den Stollen, sagen sie. Ich sage: Schulden.', 'The miners have downed tools and barricaded themselves in the mines. Crawlers in the tunnels, they say. I say: debts.', {
        entry: true,
        opts: [
          O('Welche Schulden?', 'What debts?', 'debt', { tone: 'ask' }),
          O('Ich sehe nach.', 'I’ll take a look.', 'accept', { tone: 'kind' }),
          O('Nicht mein Problem.', 'Not my problem.', undefined, { tone: 'leave' }),
        ],
      }),
      N('debt', 'h_foreman', 'Die Gilde stellt Hacken, Lampen, Brot. Das kostet. Wer gräbt, zahlt ab. Ein ehrliches Geschäft.', 'The Guild provides picks, lamps, bread. That costs. Whoever digs, pays it off. An honest business.', {
        opts: [O('Ehrlich für wen?', 'Honest for whom?', 'accept', { tone: 'hard' }), O('Ich sehe nach.', 'I’ll take a look.', 'accept', { tone: 'kind' })],
      }),
      N('accept', 'h_foreman', 'Bring sie zurück, und die Gilde vergisst dich nicht.', 'Bring them back, and the Guild won’t forget you.', { fx: [{ quest: 's2_salt_debt', to: 'active' }] }),
    ],
  },
  // ------------------------------------------------------------------ Hanne Salzhand (Bergleute)
  {
    id: 'd2_miners', nodes: [
      N('fair', 'm_miners', 'Erlassen? Wirklich? … Dann gehen wir zurück. Und wir singen wieder, wenn das Salz uns lässt.', 'Forgiven? Really? … Then we’ll go back. And we’ll sing again, if the salt lets us.', { entry: true, if: [{ flag: 'salt_fair' }], mood: 'smile', fx: [{ set: 'miners_thanked' }] }),
      N('forced', 'm_miners', 'Zurück in die Stollen, für dieselbe Schuld. Danke für die freien Gänge. Für den Rest danke ich dir nicht.', 'Back into the tunnels, for the same debt. Thanks for clearing the passages. For the rest, no thanks.', { entry: true, if: [{ flag: 'salt_forced' }], mood: 'angry' }),
      N('stage2', 'm_miners', 'Die Krabbler sind tot. Jetzt rede mit Rutger – oder überlass uns wieder ihm.', 'The crawlers are dead. Now talk to Rutger – or leave us to him again.', { entry: true, if: [active('s2_salt_debt', 2)] }),
      N('hello', 'm_miners', 'Bist du von der Gilde? Dann geh. … Nein? Dann hör zu: Krabbler in den Tiefen, ja. Aber auch eine Schuld, die keiner von uns je abträgt. Mach die Stollen frei. Dann reden wir weiter.', 'Are you from the Guild? Then leave. … No? Then listen: crawlers in the deep, yes. But also a debt none of us will ever pay off. Clear the tunnels. Then we’ll talk.', {
        entry: true, fx: [{ set: 'miners_found' }],
        opts: [
          O('Ich mache die Stollen frei.', 'I’ll clear the tunnels.', undefined, { tone: 'kind', fx: [{ quest: 's2_salt_debt', to: 'active' }] }),
          O('Was singt hier so?', 'What is that singing?', 'salt', { tone: 'ask', once: true }),
        ],
      }),
      N('salt', 'm_miners', 'Das Salz. Wenn man still ist, singt es. Seit die Asche fällt, singt es falsch – und die Witwe da unten singt mit.', 'The salt. When it’s quiet, it sings. Since the ash began to fall, it sings out of tune – and the Widow down there sings along.', {
        opts: [O('Ich mache die Stollen frei.', 'I’ll clear the tunnels.', undefined, { tone: 'kind', fx: [{ quest: 's2_salt_debt', to: 'active' }] })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Ritta (Briefe)
  {
    id: 'd2_girl', nodes: [
      N('ans_home', 'h_girl', 'Er kommt heim? Wirklich heim? Ich muss … ich muss das Bett machen! Und Suppe! Er mag keine Suppe. Egal!', 'He’s coming home? Really home? I have to … I have to make the bed! And soup! He doesn’t like soup. Never mind!', {
        entry: true, if: [active('s2_raven_letters', 3), { flag: 'jorin_home' }], mood: 'smile', fx: [{ set: 'letter_answer' }],
      }),
      N('ans_stay', 'h_girl', 'Er bleibt bei den Raben. … Aber er hat zurückgeschrieben. Das hat er noch nie. Ich lese es jeden Abend.', 'He’s staying with the ravens. … But he wrote back. He never did that before. I read it every evening.', {
        entry: true, if: [active('s2_raven_letters', 3)], mood: 'sad', fx: [{ set: 'letter_answer' }],
      }),
      N('wait', 'h_girl', 'Hast du ihn gefunden? Westlich der Stadt, hinter den alten Wachtürmen!', 'Did you find him? West of town, past the old watchtowers!', { entry: true, if: [{ quest: 's2_raven_letters', state: 'active' }] }),
      N('done', 'h_girl', 'Ich bin jetzt die schnellste Botin von Hohenast. Frag jeden!', 'I’m the fastest messenger in Hohenast now. Ask anyone!', { entry: true, if: [{ quest: 's2_raven_letters', state: 'done' }] }),
      N('hello', 'h_girl', 'Du siehst aus, als gingst du dahin, wo sonst keiner hingeht! Bringst du Briefe zu meinem Bruder Jorin? Er lebt bei den Raben, westlich der Stadt. Er schreibt nie zurück.', 'You look like you go where nobody else goes! Will you take letters to my brother Jorin? He lives with the ravens, west of town. He never writes back.', {
        entry: true,
        opts: [
          O('Gib her.', 'Hand them over.', 'accept', { tone: 'kind' }),
          O('Warum kommt er nicht heim?', 'Why doesn’t he come home?', 'why', { tone: 'ask' }),
          O('Keine Zeit.', 'No time.', undefined, { tone: 'leave' }),
        ],
      }),
      N('why', 'h_girl', 'Er sagt, er hat etwas versprochen. Wem, sagt er nicht. Ich glaube, es sind die Raben. Die sind komisch.', 'He says he promised something. To whom, he won’t say. I think it’s the ravens. They’re weird.', {
        opts: [O('Ich bringe ihm die Briefe.', 'I’ll take him the letters.', 'accept', { tone: 'kind' }), O('Vielleicht später.', 'Maybe later.', undefined, { tone: 'leave' })],
      }),
      N('accept', 'h_girl', 'Hier! Drei Briefe. In einem ist eine gepresste Blume. Nicht knicken!', 'Here! Three letters. One has a pressed flower in it. Don’t fold it!', {
        fx: [{ give: 'q_letters' }, { quest: 's2_raven_letters', to: 'active' }], mood: 'smile',
      }),
    ],
  },
  // ------------------------------------------------------------------ Jorin (Einsiedler)
  {
    id: 'd2_hermit', nodes: [
      N('free', 'r_hermit', 'Vael ist tot. Ich spüre es – der Eid ist von mir abgefallen wie nasser Schnee. Und jetzt? Ritta wartet. Aber was bin ich für ein Bruder, der dem Mondfresser geschworen hat?', 'Vael is dead. I can feel it – the oath fell off me like wet snow. And now? Ritta is waiting. But what kind of brother swears to the Moon-Eater?', {
        entry: true, if: [active('s2_raven_letters', 3), { unset: 'jorin_home' }, { unset: 'jorin_stays' }],
        opts: [
          O('Einer, der es für sie tat. Geh heim.', 'One who did it for her. Go home.', 'go_home', { tone: 'kind', if: [{ attr: 'wil', min: 9 }] }),
          O('Bleib, wenn du musst. Ich bringe ihr eine Antwort.', 'Stay if you must. I’ll take her an answer.', 'stay', { tone: 'ask' }),
          O('Ein Feigling. Aber ein lebender.', 'A coward. But a living one.', 'go_home_hard', { tone: 'hard' }),
        ],
      }),
      N('go_home', 'r_hermit', 'Für sie. Ja. … Ich gehe morgen. Heute schreibe ich ihr, dass ich komme, damit sie Zeit hat, wütend zu sein.', 'For her. Yes. … I’ll go tomorrow. Today I’ll write that I’m coming, so she has time to be angry.', { fx: [{ set: 'jorin_home' }], mood: 'smile' }),
      N('go_home_hard', 'r_hermit', 'Ein lebender Feigling. Das ist mehr, als die meisten hier oben sind. Ich gehe heim.', 'A living coward. That’s more than most up here are. I’m going home.', { fx: [{ set: 'jorin_home' }] }),
      N('stay', 'r_hermit', 'Sag ihr, dass ich sie liebe. Und dass die Raben mir Nachrichten bringen, die Hohenast warnen können. Das ist jetzt mein Eid.', 'Tell her I love her. And that the ravens bring me news that can warn Hohenast. That is my oath now.', { fx: [{ set: 'jorin_stays' }] }),
      N('wait_lord', 'r_hermit', 'Vael haust im alten Horst im Nordwesten. Solange er lebt, bin ich gebunden.', 'Vael nests in the old eyrie in the north-west. As long as he lives, I am bound.', { entry: true, if: [{ quest: 's2_raven_letters', state: 'active' }, { flag: 'letter_delivered' }] }),
      N('letters', 'r_hermit', 'Briefe? Von Ritta? … Mit einer Blume. Natürlich mit einer Blume.', 'Letters? From Ritta? … With a flower. Of course with a flower.', {
        entry: true, if: [{ item: 'q_letters' }], fx: [{ take: 'q_letters' }, { set: 'letter_delivered' }],
        opts: [O('Warum kommst du nicht heim?', 'Why don’t you come home?', 'oath', { tone: 'ask' })],
      }),
      N('oath', 'r_hermit', 'Weil ich dem Aschenhof geschworen habe. Morvath versprach, dass die Asche die verschont, die ihm dienen – und Ritta hustet seit dem Winter grau. Der Rabenfürst Vael hält meinen Eid. Solange er lebt, bin ich gebunden.', 'Because I swore to the Ash Court. Morvath promised the ash would spare those who serve him – and since winter Ritta has been coughing grey. The Raven Lord Vael holds my oath. As long as he lives, I am bound.', {
        mood: 'sad',
        opts: [O('Dann befreie ich dich.', 'Then I’ll free you.', undefined, { tone: 'kind' }), O('Hält Morvath seine Versprechen?', 'Does Morvath keep his promises?', 'promise', { tone: 'ask' })],
      }),
      N('promise', 'r_hermit', 'Bisher ja. Das ist das Schlimmste an ihm.', 'So far, yes. That’s the worst thing about him.'),
      N('done', 'r_hermit', 'Die Raben fliegen tiefer, seit Vael fort ist. Sie haben keine Eile mehr.', 'The ravens fly lower since Vael is gone. They’re in no hurry any more.', { entry: true, if: [{ quest: 's2_raven_letters', state: 'done' }] }),
      N('hello', 'r_hermit', 'Geh weiter, Fremder. Die Raben mögen keine Besucher.', 'Move along, stranger. The ravens don’t like visitors.', { entry: true }),
    ],
  },
  // ------------------------------------------------------------------ Jägerin Thea
  {
    id: 'd2_hunter', nodes: [
      N('report', 'h_hunter', 'Fünf Hohlhunde, sagst du? Dann ist das Rudel zerschlagen. Die Felle sind gutes Geld wert, sogar leer. Oder wir verbrennen sie, wie es das Moorvolk tut, damit nichts zurückkommt.', 'Five hollow hounds, you say? Then the pack is broken. The pelts are worth good money, even hollow. Or we burn them, the way the moor folk do, so nothing comes back.', {
        entry: true, if: [active('s2_hound', 1)],
        opts: [
          O('Verkauf die Felle. Wir teilen.', 'Sell the pelts. We split it.', 'sell', { tone: 'deal' }),
          O('Verbrennt sie.', 'Burn them.', 'burn', { tone: 'kind' }),
        ],
      }),
      N('sell', 'h_hunter', 'Praktisch gedacht. Hier, deine Hälfte.', 'Practical. Here, your half.', { fx: [{ gold: 40 }, { set: 'hound_pelts' }, { set: 'hound_reported' }] }),
      N('burn', 'h_hunter', 'Gut. Die Alten im Moor sagen, Feuer erinnert die Erde daran, was sie war. Ich bringe dir bei, Dornen aus ihr zu rufen.', 'Good. The elders in the moor say fire reminds the earth what it was. I’ll teach you to call thorns out of it.', { fx: [{ set: 'hound_burned' }, { set: 'hound_reported' }, { rep: 'moor', v: 1 }] }),
      N('wait', 'h_hunter', 'Die Hohlhunde jagen in den Rabenhöhen. Fünf, vielleicht mehr.', 'The hollow hounds hunt on the Raven Heights. Five, maybe more.', { entry: true, if: [{ quest: 's2_hound', state: 'active' }] }),
      N('done', 'h_hunter', 'Die Schafe weiden wieder. Die Kinder auch.', 'The sheep are grazing again. So are the children.', { entry: true, if: [{ quest: 's2_hound', state: 'done' }] }),
      N('hello', 'h_hunter', 'Hohlhunde. Früher Hirtenhunde, jetzt leer wie ausgeblasene Eier. Sie reißen Schafe, und letzte Woche ein Kind. Das Rudel jagt in den Rabenhöhen. Hilfst du?', 'Hollow hounds. Once herding dogs, now empty as blown eggs. They tear sheep, and last week a child. The pack hunts on the Raven Heights. Will you help?', {
        entry: true,
        opts: [
          O('Ich jage sie.', 'I’ll hunt them.', undefined, { tone: 'kind', fx: [{ quest: 's2_hound', to: 'active' }] }),
          O('Was zahlst du?', 'What do you pay?', 'pay', { tone: 'deal' }),
          O('Nicht jetzt.', 'Not now.', undefined, { tone: 'leave' }),
        ],
      }),
      N('pay', 'h_hunter', 'Was ich habe: Wissen über Dornen und Erde. Und meinen Dank, falls das bei dir etwas wert ist.', 'What I have: knowledge of thorns and earth. And my thanks, if that’s worth anything to you.', {
        opts: [O('Abgemacht.', 'Deal.', undefined, { tone: 'kind', fx: [{ quest: 's2_hound', to: 'active' }] }), O('Später.', 'Later.', undefined, { tone: 'leave' })],
      }),
    ],
  },
  // ------------------------------------------------------------------ Vater Ambros (Archiv)
  {
    id: 'd2_archivist', nodes: [
      N('saved', 'k_archivist', 'Die Kisten sind gepackt. Die Stillen tragen sie nach Lichtwacht, auf dem Rücken, wie vor dreihundert Jahren. Lies, was der Zirkel getan hat, wenn du dort bist. Und vergib uns, dass wir so lange geschwiegen haben.', 'The chests are packed. The Silent are carrying them to Lichtwacht on their backs, as they did three hundred years ago. Read what the Circle did when you get there. And forgive us for keeping silent so long.', {
        entry: true, if: [{ flag: 'archive_saved' }],
      }),
      N('burned', 'k_archivist', 'Es brennt noch. Dreihundert Jahre Pergament brennen langsam. Morvath bekommt nichts. Wir auch nicht.', 'It is still burning. Three hundred years of parchment burn slowly. Morvath gets nothing. Neither do we.', {
        entry: true, if: [{ flag: 'archive_burned' }], mood: 'sad',
      }),
      N('seal', 'k_archivist', 'Das Schweigesiegel. Ihr habt es wirklich. Halte es an die Tür … so. Hörst du? Das Archiv atmet.', 'The Seal of Silence. You truly have it. Hold it to the door … like that. Do you hear? The archive breathes.', {
        entry: true, if: [{ item: 'q_silence_seal' }],
        fx: [{ take: 'q_silence_seal' }, { set: 'archive_found' }, { scene: 'sc2_morvath' }],
        next: 'choice',
      }),
      N('choice', 'k_archivist', 'Er war hier. Nicht in Fleisch – als Echo im Mondglas. Morvath weiß jetzt, dass das Archiv offen ist. Wir müssen entscheiden: Retten wir die Schriften nach Lichtwacht, wo der Orden sie lesen kann – oder verbrennen wir sie, damit er sie nie bekommt? Die Hüterin wünscht das Feuer.', 'He was here. Not in flesh – as an echo in the moon-glass. Morvath now knows the archive is open. We must decide: do we carry the scriptures to Lichtwacht, where the Order can read them – or burn them so he never gets them? The Keeper wants fire.', {
        opts: [
          O('Was steht darin?', 'What is written in them?', 'what', { tone: 'ask', once: true }),
          O('Rettet sie. Die Wahrheit gehört allen.', 'Save them. The truth belongs to everyone.', 'do_save', { tone: 'kind' }),
          O('Verbrennt sie. Er darf sie nie haben.', 'Burn them. He must never have them.', 'do_burn', { tone: 'hard' }),
        ],
      }),
      N('what', 'k_archivist', 'Wie der Silberne Zirkel das Licht des Mondes trinken lernte. Und zu welchem Preis. Mehr darf ich nicht sagen – nicht weil die Regel es verbietet, sondern weil ich es selbst nicht ganz verstehe.', 'How the Silver Circle learned to drink the light of the moon. And at what price. I may say no more – not because the rule forbids it, but because I do not fully understand it myself.', {
        fx: [{ codex: 'l2_archive' }],
        opts: [O('Rettet sie.', 'Save them.', 'do_save', { tone: 'kind' }), O('Verbrennt sie.', 'Burn them.', 'do_burn', { tone: 'hard' })],
      }),
      N('do_save', 'k_archivist', 'Dann tragen wir sie hinaus. Möge Lichtwacht stärker sein als wir.', 'Then we carry them out. May Lichtwacht be stronger than we were.', {
        fx: [{ set: 'archive_saved' }, { set: 'archive_decided' }, { rep: 'still', v: -1 }, { rep: 'order', v: 1 }],
      }),
      N('do_burn', 'k_archivist', 'Ich hole die Lampe. Es ist seltsam: Ich habe mein ganzes Leben damit verbracht, diese Seiten vor Feuer zu schützen.', 'I’ll fetch the lamp. It’s strange: I spent my whole life protecting these pages from fire.', {
        fx: [{ set: 'archive_burned' }, { set: 'archive_decided' }, { rep: 'still', v: 1 }], mood: 'sad',
      }),
      N('no_seal', 'k_archivist', 'Ohne das Schweigesiegel öffnet sich das Archiv nicht. Die Witwe hat es in die Salzminen getragen, sagt man.', 'Without the Seal of Silence the archive won’t open. The Widow carried it to the salt mines, they say.', {
        entry: true, if: [{ quest: 'm2_archive', state: 'active' }],
      }),
      N('hello', 'k_archivist', 'Ein Lebender. Und er spricht nicht wie ein Eisenknecht. Setz dich, wenn du willst. Stehen ist auch erlaubt.', 'A living one. And he doesn’t talk like an iron thrall. Sit, if you like. Standing is also permitted.', { entry: true }),
    ],
  },
  // ------------------------------------------------------------------ Bruder Oswin im Kloster
  {
    id: 'd2_oswin_kloster', nodes: [
      N('gift', 'k_oswin', 'Ich habe die Lampen angezündet, bis hierher. Nimm diese Salben – Kerzenwachs, Ingwer und ein Gebet. Gegen Kälte und Verzweiflung.', 'I lit the lamps as far as here. Take these salves – candle wax, ginger and a prayer. Against cold and despair.', {
        entry: true, if: [{ unset: 'oswin_gift' }], fx: [{ set: 'oswin_gift' }, { give: 'potion_hp', n: 2 }],
      }),
      N('hello', 'k_oswin', 'Weiter oben läuten Herdenglocken. Geh nicht allein dorthin, wenn du kannst.', 'Further up, herd bells are ringing. Don’t go there alone if you can help it.', { entry: true }),
    ],
  },
  // ------------------------------------------------------------------ Kutscher Odo (ab Kapitel 3)
  {
    id: 'd2_coach', nodes: [
      N('hello', 'h_coach', 'Nach Lichtwacht? Der Wagen fährt, wenn du einsteigst. Die Pferde mögen den Osten nicht, aber sie mögen mich noch weniger, also gehorchen sie.', 'To Lichtwacht? The wagon leaves when you get on. The horses don’t like the east, but they like me even less, so they obey.', {
        entry: true,
        opts: [
          O('Nach Lichtwacht.', 'To Lichtwacht.', undefined, { tone: 'kind', fx: [{ goto: 'lichtwacht', spawn: 'south' }] }),
          O('Nein, danke.', 'No, thanks.', undefined, { tone: 'leave' }),
        ],
      }),
    ],
  },
  // ------------------------------------------------------------------ Gnade für den Eisenhirten (vom Spiel im Bosskampf geöffnet)
  {
    id: 'd2_shepherd_mercy', nodes: [
      N('start', 'iron_shepherd', 'Herde … steh … HERDE. Wo ist … der Hund? Ich höre … keinen Hund.', 'Herd … stand … HERD. Where is … the dog? I hear … no dog.', {
        entry: true,
        opts: [
          O('Blas den Hirschhornpfiff.', 'Blow the antler whistle.', 'whistle', { tone: 'kind', if: [{ item: 'q_shepherd_whistle' }] }),
          O('Brannoc, sprich mit ihm.', 'Brannoc, talk to him.', 'brannoc', { tone: 'ask', if: [{ companion: 'brannoc' }] }),
          O('Kein Zurück. Ende es.', 'No turning back. End it.', 'resume', { tone: 'hard' }),
        ],
      }),
      N('brannoc', 'brannoc', 'Corvin. Ich bin’s. Der Dicke mit dem Schild, den du zweimal aus dem Dreck gezogen hast. Weißt du noch?', 'Corvin. It’s me. The fat one with the shield you pulled out of the mud twice. Remember?', {
        next: 'brannoc2',
      }),
      N('brannoc2', 'iron_shepherd', 'Bran … noc. Dick. Ja. … Zu laut. Alles … zu laut.', 'Bran … noc. Fat. Yes. … Too loud. Everything … too loud.', {
        opts: [
          O('Blas den Hirschhornpfiff.', 'Blow the antler whistle.', 'whistle', { tone: 'kind', if: [{ item: 'q_shepherd_whistle' }] }),
          O('Er ist zu weit fort.', 'He is too far gone.', 'resume', { tone: 'hard' }),
        ],
      }),
      N('whistle', 'iron_shepherd', 'Der Ton … Hirschhorn. Flick. Mein Hund hieß Flick. Er war dumm. Er war … gut. Was habe ich getan? Was habe ich mit meinen Leuten getan?', 'That note … antler. Flick. My dog was called Flick. He was stupid. He was … good. What have I done? What have I done to my people?', {
        mood: 'sad',
        opts: [
          O('Leg den Haken nieder. Die Stillen werden dich aufnehmen.', 'Lay down the crook. The Silent will take you in.', 'spare', { tone: 'kind' }),
          O('Du hast genug getan. Ich erlöse dich.', 'You have done enough. I will release you.', 'release', { tone: 'hard' }),
        ],
      }),
      N('spare', 'iron_shepherd', 'Niederlegen. Ja. … Er ist schwer. Er war immer schwer.', 'Lay it down. Yes. … It’s heavy. It was always heavy.', {
        fx: [{ set: 'shepherd_spared' }, { set: 'shepherd_fate' }, { fight: 'yield:iron_shepherd' }],
      }),
      N('release', 'iron_shepherd', 'Dann … schnell. Wie man es bei Vieh tut. Bitte.', 'Then … quickly. The way you do with cattle. Please.', {
        fx: [{ set: 'shepherd_released' }, { set: 'shepherd_fate' }, { fight: 'resume' }], mood: 'sad',
      }),
      N('resume', 'iron_shepherd', 'HERDE!', 'HERD!', { fx: [{ set: 'shepherd_fate' }, { fight: 'resume' }], mood: 'angry' }),
    ],
  },
];
