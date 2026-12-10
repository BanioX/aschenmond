/**
 * Übungshof: neun Lektionen an den Puppen, eine je Kunst (Klingen zweigeteilt in Angriff und Abwehr).
 * Edda öffnet die nächste Lektion ({train:true}); jede Lektion wählt ihre Kategorie und zählt die Aktionen
 * aus HeroCtl.used mit. Nach der letzten wird der Merker yard_done gesetzt. Texte passen sich dem Gerät an.
 */
import type { Session } from '../play/session';
import type { Cat } from '../core/types';
import { input } from '../input/input';
import { audio } from '../audio/audio';
import { h } from './dom';
import { tx, type Txt } from '../i18n';

interface Step { txt: { touch: Txt; kb: Txt; pad: Txt }; need: number; count: (s: Session, base: Record<string, number>) => number; }
interface Lesson { id: string; cat: Cat; name: Txt; intro: Txt; steps: Step[]; }

const used = (ids: string[]) => (s: Session, base: Record<string, number>): number => ids.reduce((n, id) => n + (s.hero?.used[id] ?? 0) - (base[id] ?? 0), 0);
const stat = (k: 'parries') => (s: Session, base: Record<string, number>): number => s.save.stats[k] - (base['#' + k] ?? 0);
const S = (touch: Txt, kb: Txt, pad: Txt) => ({ touch, kb, pad });

export const LESSONS: Lesson[] = [
  { id: 'l_blade', cat: 'blade', name: ['Klingen: Angriff', 'Blades: Attack'], intro: ['Die rechte Kreishälfte schlägt. Richtungen gelten von deiner Blickrichtung aus.', 'The right half of the circle strikes. Directions are relative to where you face.'], steps: [
    { txt: S(['Tippe rechts in den Kreis: Hieb (3×)', 'Tap the right half of the circle: strike (3×)'], ['Linke Maustaste: Hieb (3×)', 'Left mouse button: strike (3×)'], ['RT tippen: Hieb (3×)', 'Tap RT: strike (3×)']), need: 3, count: used(['b_tap']) },
    { txt: S(['Wische nach oben: Ausfall nach vorn', 'Swipe up: lunge forward'], ['Rechte Maus gedrückt nach oben ziehen: Ausfall', 'Hold right mouse and drag up: lunge'], ['Rechten Stick nach oben schnippen: Ausfall', 'Flick the right stick up: lunge']), need: 1, count: used(['b_thrust']) },
    { txt: S(['Wische nach links oder rechts: Seitenhieb', 'Swipe left or right: side strike'], ['Rechte Maus nach links oder rechts ziehen: Seitenhieb', 'Drag right mouse left or right: side strike'], ['Stick zur Seite schnippen: Seitenhieb', 'Flick the stick sideways: side strike']), need: 2, count: used(['b_side_l', 'b_side_r']) },
    { txt: S(['Wische nach unten: Drehschlag nach hinten', 'Swipe down: spinning strike behind you'], ['Rechte Maus nach unten ziehen: Drehschlag', 'Drag right mouse down: spinning strike'], ['Stick nach unten schnippen: Drehschlag', 'Flick the stick down: spinning strike']), need: 1, count: used(['b_spin']) },
    { txt: S(['Halte rechts gedrückt, dann loslassen: schwerer Hieb', 'Hold on the right, then release: heavy strike'], ['Linke Maus halten und loslassen: schwerer Hieb', 'Hold left mouse and release: heavy strike'], ['RT halten und loslassen: schwerer Hieb', 'Hold RT and release: heavy strike']), need: 1, count: used(['b_heavy']) },
  ] },
  { id: 'l_guard', cat: 'blade', name: ['Klingen: Block und Parade', 'Blades: Block and Parry'], intro: ['Die linke Hälfte wehrt ab. Die Schlagpuppe greift an – ihr Leuchten verrät den Hieb.', 'The left half guards. The striking dummy attacks – its glow betrays the blow.'], steps: [
    { txt: S(['Tippe links genau beim Treffer: Parade (2×)', 'Tap the left half right as the blow lands: parry (2×)'], ['Umschalt + linke Maus beim Treffer: Parade (2×)', 'Shift + left mouse as the blow lands: parry (2×)'], ['LT tippen beim Treffer: Parade (2×)', 'Tap LT as the blow lands: parry (2×)']), need: 2, count: stat('parries') },
    { txt: S(['Halte links (Block), gleite nach rechts und lass los: Konter', 'Hold left (block), slide right and release: counter'], ['Umschalt + linke Maus halten, nach rechts ziehen, loslassen: Konter', 'Shift + hold left mouse, drag right, release: counter'], ['LT halten, dabei RT: Konter', 'Hold LT, then press RT: counter']), need: 1, count: used(['b_counter']) },
    { txt: S(['Wische links in eine Richtung: Ausweichschritt', 'Swipe on the left in a direction: sidestep'], ['Umschalt + rechte Maus ziehen: Ausweichschritt', 'Shift + drag right mouse: sidestep'], ['LT halten und Stick schnippen: Ausweichschritt', 'Hold LT and flick the stick: sidestep']), need: 1, count: used(['b_step']) },
  ] },
  { id: 'l_shield', cat: 'shield', name: ['Schilde', 'Shields'], intro: ['Äußeres Feld neben den Klingen. Ein Schild blockt mehr, rechts stößt er.', 'Outer field next to blades. A shield blocks more; on the right it bashes.'], steps: [
    { txt: S(['Tippe rechts: Schildstoß (2×)', 'Tap on the right: shield bash (2×)'], ['Linke Maus: Schildstoß (2×)', 'Left mouse: shield bash (2×)'], ['RT: Schildstoß (2×)', 'RT: shield bash (2×)']), need: 2, count: used(['s_bash']) },
    { txt: S(['Wische nach oben: Ansturm', 'Swipe up: charge'], ['Rechte Maus nach oben: Ansturm', 'Right mouse up: charge'], ['Stick nach oben: Ansturm', 'Stick up: charge']), need: 1, count: used(['s_rush']) },
    { txt: S(['Halte und lass los: Schildschlag', 'Hold and release: shield slam'], ['Halten und loslassen: Schildschlag', 'Hold and release: shield slam'], ['RT halten, loslassen: Schildschlag', 'Hold RT, release: shield slam']), need: 1, count: used(['s_slam']) },
  ] },
  { id: 'l_rune', cat: 'rune', name: ['Runenwaffen', 'Rune Weapons'], intro: ['Rechts schlägt der Stab, links verzauberst du ihn mit einem Element je Richtung.', 'On the right the staff strikes; on the left you enchant it, one element per direction.'], steps: [
    { txt: S(['Wische links in eine Richtung: Verzaubern', 'Swipe on the left: enchant'], ['Umschalt + rechte Maus ziehen: Verzaubern', 'Shift + drag right mouse: enchant'], ['LT + Stick: Verzaubern', 'LT + stick: enchant']), need: 1, count: used(['r_enchant']) },
    { txt: S(['Tippe rechts: Runenhieb (3×)', 'Tap on the right: rune strike (3×)'], ['Linke Maus: Runenhieb (3×)', 'Left mouse: rune strike (3×)'], ['RT: Runenhieb (3×)', 'RT: rune strike (3×)']), need: 3, count: used(['r_tap', 'r_thrust', 'r_side_l', 'r_side_r', 'r_spin']) },
    { txt: S(['Halte rechts und lass los: Runenblitz (aufladen)', 'Hold on the right and release: rune bolt (charge)'], ['Linke Maus halten, loslassen: Runenblitz', 'Hold left mouse, release: rune bolt'], ['RT halten, loslassen: Runenblitz', 'Hold RT, release: rune bolt']), need: 1, count: used(['r_bolt', 'r_fusion', 'r_burst']) },
  ] },
  { id: 'l_form', cat: 'form', name: ['Verwandlungen', 'Shapes'], intro: ['Äußeres Feld neben den Runen. Die Gestalt kostet Mana, solange sie hält. Wähle das Feld erneut, um zurückzukehren.', 'Outer field next to runes. A shape drains mana while it lasts. Pick the field again to change back.'], steps: [
    { txt: S(['Tippe auf das Feld Verwandlungen: Schattenwolf', 'Tap the Shapes field: shadow wolf'], ['Umschalt+2: Schattenwolf', 'Shift+2: shadow wolf'], ['LB/RB bis Verwandlungen: Schattenwolf', 'LB/RB to Shapes: shadow wolf']), need: 1, count: used(['transform:wolf']) },
    { txt: S(['Tippe rechts: Biss (3×)', 'Tap on the right: bite (3×)'], ['Linke Maus: Biss (3×)', 'Left mouse: bite (3×)'], ['RT: Biss (3×)', 'RT: bite (3×)']), need: 3, count: used(['w_bite']) },
    { txt: S(['Wische: Sprung', 'Swipe: lunge'], ['Rechte Maus ziehen: Sprung', 'Drag right mouse: lunge'], ['Stick schnippen: Sprung', 'Flick the stick: lunge']), need: 1, count: used(['w_lunge', 'w_dash', 'w_pounce']) },
  ] },
  { id: 'l_ranged', cat: 'ranged', name: ['Fernwaffen', 'Ranged'], intro: ['Rechts schießt du, links rollst du weg. Halten spannt den Bogen.', 'On the right you shoot, on the left you roll away. Holding draws the bow.'], steps: [
    { txt: S(['Tippe rechts: gezielter Schuss (3×)', 'Tap on the right: aimed shot (3×)'], ['Linke Maus: Schuss (3×)', 'Left mouse: shot (3×)'], ['RT: Schuss (3×)', 'RT: shot (3×)']), need: 3, count: used(['f_aimed', 'f_shot']) },
    { txt: S(['Halte und lass los: voll gespannter Schuss', 'Hold and release: full draw'], ['Halten und loslassen: voll gespannt', 'Hold and release: full draw'], ['RT halten, loslassen', 'Hold RT, release']), need: 1, count: used(['f_full']) },
    { txt: S(['Tippe oder wische links: Ausweichrolle', 'Tap or swipe on the left: dodge roll'], ['Umschalt + linke Maus: Rolle', 'Shift + left mouse: roll'], ['LT tippen: Rolle', 'Tap LT: roll']), need: 1, count: used(['f_roll']) },
  ] },
  { id: 'l_ammo', cat: 'ammo', name: ['Geschossarten', 'Ammunition'], intro: ['Äußeres Feld neben dem Bogen: Sonderpfeile mit Wirkung. Lang drücken wählt die Art.', 'Outer field next to the bow: special arrows with effects. Long-press to choose the kind.'], steps: [
    { txt: S(['Tippe rechts: Brandpfeil (2×)', 'Tap on the right: fire arrow (2×)'], ['Linke Maus: Brandpfeil (2×)', 'Left mouse: fire arrow (2×)'], ['RT: Brandpfeil (2×)', 'RT: fire arrow (2×)']), need: 2, count: used(['g_aimed', 'g_shot']) },
    { txt: S(['Halte und lass los: Salve', 'Hold and release: volley'], ['Halten und loslassen: Salve', 'Hold and release: volley'], ['RT halten, loslassen: Salve', 'Hold RT, release: volley']), need: 1, count: used(['g_volley']) },
  ] },
  { id: 'l_orb', cat: 'orb', name: ['Magiekugeln', 'Orbs'], intro: ['Links wirfst du die Kugel auf Feinde, rechts wirkt sie auf dich. Halten lädt sie in drei Stufen.', 'On the left you hurl the orb at foes, on the right it works on you. Holding charges it in three steps.'], steps: [
    { txt: S(['Tippe links: Feuerkugel werfen (2×)', 'Tap on the left: hurl a fire orb (2×)'], ['Umschalt + linke Maus: Kugel werfen (2×)', 'Shift + left mouse: hurl orb (2×)'], ['LT tippen: Kugel werfen (2×)', 'Tap LT: hurl orb (2×)']), need: 2, count: used(['o_fire']) },
    { txt: S(['Tippe rechts: Kugel auf dich (Schutz)', 'Tap on the right: orb on yourself (ward)'], ['Linke Maus: Kugel auf dich', 'Left mouse: orb on yourself'], ['RT: Kugel auf dich', 'RT: orb on yourself']), need: 1, count: used(['o_self']) },
    { txt: S(['Halte links bis zur dritten Marke, dann loslassen', 'Hold on the left until the third mark, then release'], ['Umschalt + linke Maus lange halten, loslassen', 'Shift + hold left mouse long, release'], ['LT lange halten, loslassen', 'Hold LT long, release']), need: 3, count: used(['o_fire']) },
  ] },
  { id: 'l_summon', cat: 'summon', name: ['Beschwörungen', 'Summons'], intro: ['Äußeres Feld neben den Kugeln. Beschworene kämpfen eine Weile für dich. Halten ruft eine stärkere Form.', 'Outer field next to orbs. The summoned fight for you a while. Holding calls a stronger form.'], steps: [
    { txt: S(['Tippe in den Kreis: Knochenwächter rufen', 'Tap the circle: call the bone guard'], ['Linke Maus: Knochenwächter rufen', 'Left mouse: call the bone guard'], ['RT: Knochenwächter rufen', 'RT: call the bone guard']), need: 1, count: used(['z_cast']) },
    { txt: S(['Halte und lass los: starker Ruf', 'Hold and release: strong call'], ['Halten und loslassen: starker Ruf', 'Hold and release: strong call'], ['RT halten, loslassen: starker Ruf', 'Hold RT, release: strong call']), need: 2, count: used(['z_cast']) },
  ] },
];

export class Tutorial {
  private root: HTMLElement | null = null;
  private lesson: Lesson | null = null;
  private step = 0;
  private base: Record<string, number> = {};
  private lastTxt = '';
  private doneT = 0;

  constructor(private s: () => Session | null) {}
  get active(): boolean { return !!this.lesson; }

  /** Nächste offene Lektion starten */
  next(): void {
    const s = this.s(); if (!s) return;
    const fl = s.save.story.flags;
    const all = fl.yard_done;
    let L = LESSONS.find((l) => !fl[l.id]);
    if (!L || all) {
      // Wiederholen: alle der Reihe nach
      const k = ((fl.yard_repeat ?? 0) % LESSONS.length);
      fl.yard_repeat = (fl.yard_repeat ?? 0) + 1;
      L = LESSONS[k];
    }
    this.start(L);
  }

  start(L: Lesson): void {
    const s = this.s(); if (!s) return;
    this.lesson = L; this.step = 0;
    this.base = { ...(s.hero?.used ?? {}), '#parries': s.save.stats.parries };
    if (L.cat !== 'form' && s.hero?.transformed) s.hero.revert();
    if (L.cat !== 'form') s.selectCat(L.cat);
    this.render();
    audio.sfx('quest', { vol: 0.6 });
  }

  stop(): void { this.lesson = null; this.root?.remove(); this.root = null; this.lastTxt = ''; }

  private render(): void {
    const L = this.lesson!;
    const dev = input.device;
    const st = L.steps[this.step];
    const key = L.id + this.step + dev;
    if (key === this.lastTxt) return;
    this.lastTxt = key;
    this.root?.remove();
    const steps = h('div.steps', ...L.steps.map((_, i) => h('i' + (i < this.step ? '.done' : ''))));
    this.root = h('div.tut.frame', h('h4', tx(L.name)), h('div.intro', { style: 'color:var(--dim);font-size:.9em;margin-bottom:4px' }, tx(L.intro)),
      st ? h('div', h('span.gest', '▶'), ' ', tx(st.txt[dev])) : h('div', tx(['Lektion bestanden. Sprich mit Edda.', 'Lesson passed. Speak to Edda.'])), steps,
      h('div.row.end', { style: 'margin-top:6px' }, h('button.btn.small', { onclick: () => this.stop() }, tx(['Ausblenden', 'Hide']))));
    document.getElementById('ui')!.appendChild(this.root);
  }

  /** Jedes Bild */
  update(): void {
    const s = this.s(); const L = this.lesson;
    if (!s || !L) return;
    if (s.def?.id !== 'grauhafen_yard' && s.def?.kind !== 'yard') { this.stop(); return; }
    const st = L.steps[this.step];
    if (st) {
      const n = st.count(s, this.base);
      if (n >= st.need) {
        this.step++;
        this.base = { ...(s.hero?.used ?? {}), '#parries': s.save.stats.parries };
        audio.sfx('quest');
        if (this.step >= L.steps.length) this.finish(L);
      }
    }
    this.render();
    if (this.doneT && performance.now() - this.doneT > 3500) { this.doneT = 0; this.stop(); }
  }

  private finish(L: Lesson): void {
    const s = this.s()!;
    const fl = s.save.story.flags;
    fl[L.id] = 1;
    s.addMasteryXp(L.cat, 25);
    const left = LESSONS.filter((l) => !fl[l.id]).length;
    if (!left && !fl.yard_done) {
      s.applyFx([{ set: 'yard_done' }]);
      s.ui.toast(tx(['Alle Künste geübt. Sprich mit Edda.', 'All arts practised. Speak to Edda.']), 'quest');
      audio.sfx('quest_done');
    } else if (left) s.ui.toast(tx(['Lektion bestanden', 'Lesson passed']) + ` (${LESSONS.length - left}/${LESSONS.length})`, 'quest');
    s.storyEvent(null);
    this.doneT = performance.now();
    // nächste Lektion gleich anschließen, solange noch welche offen sind
    if (left) setTimeout(() => { if (this.lesson === L) this.next(); }, 1600);
  }
}
