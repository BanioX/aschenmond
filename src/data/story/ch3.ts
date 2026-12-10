/** Kapitel 3 – „Das Licht, das frisst“: Lichtwacht, Narbe, Sternenruinen, Aschenwüste, Mondturm */
import type { Chapter } from './index';
import { MAPS3 } from './ch3/maps';
import { NPCS3, VESNA } from './ch3/people';
import { DIALOGS3 } from './ch3/dialogs';
import { QUESTS3 } from './ch3/quests';
import { SCENES3, LORE3 } from './ch3/scenes';

// Beim ersten Betreten von Lichtwacht: Kapitel-Titel und Einstieg
const lichtwacht = MAPS3.find((m) => m.id === 'lichtwacht');
if (lichtwacht) lichtwacht.enter = [{ once: 'ch3_seen', fx: [{ scene: 'sc3_title' }, { ch: 3 }, { quest: 'm3_arrival', to: 'active' }] }];

export const CH3: Chapter = {
  maps: MAPS3, npcs: NPCS3, dialogs: DIALOGS3, quests: QUESTS3, scenes: SCENES3, lore: LORE3, companions: [VESNA],
};
