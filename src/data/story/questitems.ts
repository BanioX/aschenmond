/** Quest-Gegenstände (Schlüssel, Briefe, Relikte). Werden in ITEMS (src/data/items.ts) eingemischt. */
import type { ItemBase } from '../../core/types';

// ------------------------------------------ Kapitel 1 ------------------------------------------
const CH1_ITEMS: ItemBase[] = [
  { id: 'q_bram_lantern', slot: 'key', level: 1, price: 0, icon: 'q_lantern', name: ['Brams Laterne', 'Bram\'s Lantern'],
    desc: ['Eine Sturmlaterne, randvoll mit Öl für drei Nächte. Lene will, dass sie am Wrack der „Möwe“ brennt.', 'A storm lantern, brimming with oil for three nights. Lene wants it burning at the wreck of the "Gull".'] },
  { id: 'q_bram_ring', slot: 'key', level: 1, price: 0, icon: 'q_ring', name: ['Brams Ring', 'Bram\'s Ring'],
    desc: ['Ein einfacher Eisenring mit eingeritztem „L“. Er lag nass am Wrack, neben Fußspuren aus dem Meer.', 'A plain iron ring scratched with an "L". It lay wet at the wreck, beside footprints out of the sea.'] },
  { id: 'q_moon_salve', slot: 'key', level: 1, price: 0, icon: 'q_salve', name: ['Mondsalbe', 'Moon Salve'],
    desc: ['Riecht nach Regen auf heißem Stein. Hält die Aschenfäule auf – für eine Weile.', 'Smells of rain on hot stone. Holds back the ashrot – for a while.'] },
  { id: 'q_cult_sigil', slot: 'key', level: 1, price: 0, icon: 'q_thorn', name: ['Dornenzeichen', 'Thorn Sigil'],
    desc: ['Ein Zweig aus schwarzem Dorn, zu einem Kreis gebunden. Das Zeichen der Dornenjünger.', 'A twig of black thorn bound into a circle. The sign of the Thorn Disciples.'] },
  { id: 'q_abbey_page', slot: 'key', level: 1, price: 0, icon: 'q_page', stack: 9, name: ['Seite der Abtei-Chronik', 'Abbey Chronicle Page'],
    desc: ['Eine salzfleckige Seite aus der Chronik der Glockenschwestern.', 'A salt-stained page from the Chronicle of the Bell Sisters.'] },
  { id: 'q_wisp_lantern', slot: 'key', level: 1, price: 0, icon: 'q_wisps', name: ['Laterne der Irrlichter', 'Lantern of Wisps'],
    desc: ['Hinter dem Glas drängen sich ein Dutzend Irrlichter. Es summt, als würde jemand weinen.', 'A dozen wisps crowd behind the glass. It hums as if someone were weeping.'] },
];

// ------------------------------------- Kapitel 2, 3, Finale -------------------------------------
const CH23_ITEMS: ItemBase[] = [
  { id: 'q_kalvin_ring', slot: 'key', level: 8, price: 0, icon: 'q_ring', name: ['Kalvins Ehering', 'Kalvin\'s Wedding Ring'],
    desc: ['Ein Eisenring mit einem eingeritzten Hufeisen, kalt vom Pass. Anwe Kalvin in Hohenast wartet noch auf ihren Mann.', 'An iron ring scratched with a horseshoe, cold from the pass. Anwe Kalvin in Hohenast is still waiting for her husband.'] },
  { id: 'q_silence_seal', slot: 'key', level: 9, price: 0, icon: 'q_seal', name: ['Siegel des Schweigens', 'Seal of Silence'],
    desc: ['Ein Siegel aus grauem Wachs mit einem geschlossenen Mund. Es öffnet das Archiv der Stillen.', 'A seal of grey wax showing a closed mouth. It opens the archive of the Silent.'] },
  { id: 'q_letters', slot: 'key', level: 9, price: 0, icon: 'q_letter', name: ['Bündel Briefe', 'Bundle of Letters'],
    desc: ['Briefe aus dem Rabennest, nie zugestellt. Auf dem obersten steht „Für Ritta“.', 'Letters from the raven roost, never delivered. The top one reads “For Ritta”.'] },
  { id: 'q_star_ore', slot: 'key', level: 10, price: 0, icon: 'q_ore', name: ['Sternerz', 'Star Ore'],
    desc: ['Ein Brocken Erz, der im Dunkeln schwach leuchtet. Durgan will daraus Pfeilspitzen schmieden.', 'A lump of ore that glows faintly in the dark. Durgan wants to forge arrowheads from it.'] },
  { id: 'q_shepherd_whistle', slot: 'key', level: 10, price: 0, icon: 'q_whistle', name: ['Hirschhornpfiff', 'Antler Whistle'],
    desc: ['Ein kleiner Pfiff aus Hirschhorn, voller Kerben. Brannoc und Corvin riefen sich damit früher über den Pass.', 'A small antler whistle, full of notches. Brannoc and Corvin once called to each other across the pass with it.'] },
  { id: 'q_moonglass_key', slot: 'key', level: 14, price: 0, icon: 'q_key', name: ['Schlüssel aus Mondglas', 'Moon-Glass Key'],
    desc: ['Warm wie eine Hand. Er öffnet den Weg zur Krone des Mondturms.', 'Warm as a hand. It opens the way to the crown of the Moon Tower.'] },
  { id: 'q_star_plates', slot: 'key', level: 13, price: 0, icon: 'q_plates', name: ['Sterntafeln', 'Star Plates'],
    desc: ['Drei Tafeln aus Silberblech, übersät mit Sternbildern, die es nicht mehr gibt.', 'Three plates of silver sheet, strewn with constellations that no longer exist.'] },
  { id: 'q_mother_letter', slot: 'key', level: 13, price: 0, icon: 'q_letter', name: ['Brief der Mutter', 'Mother\'s Letter'],
    desc: ['Ein Brief in einer Handschrift, die Taren kennt. Er ist warm wie Brot am Morgen und riecht nach Meer.', 'A letter in a hand Taren knows. It is warm as bread in the morning and smells of the sea.'] },
];

export const QUEST_ITEMS: Record<string, ItemBase> = Object.fromEntries([...CH1_ITEMS, ...CH23_ITEMS].map((i) => [i.id, i]));
