/** Kapitel 2 – „Eisen und Schweigen“: Hohenast, Frostpass, Salzminen, Rabenhöhen, Schweigendes Kloster */
import type { Chapter } from './index';
import { MAPS2 } from './ch2/maps';
import { NPCS2, BRANNOC } from './ch2/people';
import { DIALOGS2 } from './ch2/dialogs';
import { QUESTS2 } from './ch2/quests';
import { SCENES2, LORE2 } from './ch2/scenes';

// Beim ersten Betreten von Hohenast: Kapitel-Titel und Einstieg
const hohenast = MAPS2.find((m) => m.id === 'hohenast');
if (hohenast) hohenast.enter = [{ once: 'ch2_seen', fx: [{ scene: 'sc2_title' }, { quest: 'm2_arrival', to: 'active' }] }];

export const CH2: Chapter = {
  maps: MAPS2, npcs: NPCS2, dialogs: DIALOGS2, quests: QUESTS2, scenes: SCENES2, lore: LORE2, companions: [BRANNOC],
};
