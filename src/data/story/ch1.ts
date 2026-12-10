/** Kapitel 1 – „Die Asche fällt“: Grauhafen, Sturmklippen, Flüsterwald, Weidenmoor, Versunkene Abtei. */
import type { Chapter } from './index';
import { MAPS_CH1 } from './ch1/maps';
import { NPCS_CH1 } from './ch1/npcs';
import { DIALOGS_TOWN } from './ch1/dialogs_town';
import { DIALOGS_WILD } from './ch1/dialogs_wild';
import { QUESTS_CH1 } from './ch1/quests';
import { SCENES_CH1 } from './ch1/scenes';
import { LORE_CH1 } from './ch1/lore';
import { MIRELA } from './ch1/mirela';

export const CH1: Chapter = {
  maps: MAPS_CH1,
  npcs: NPCS_CH1,
  dialogs: [...DIALOGS_TOWN, ...DIALOGS_WILD],
  quests: QUESTS_CH1,
  scenes: SCENES_CH1,
  lore: LORE_CH1,
  companions: [MIRELA],
};
