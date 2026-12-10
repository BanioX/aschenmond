/**
 * Läden: Sortiment je Kapitel, Preisfaktor, Ankauf. Ausrüstung im Laden ist Gewöhnlich oder Magisch
 * und wird beim Kauf erzeugt (src/core/items.ts: buy). Munition gibt es in Bündeln.
 */
import type { Txt } from '../i18n';

export interface ShopEntry {
  /** Gegenstand oder Munition (ammo:<id>) */
  id: string;
  /** ab Kapitel */
  ch?: number;
  /** Seltenheit beim Erzeugen (Ausrüstung) */
  rarity?: 0 | 1;
  /** Bündelgröße (Munition, Tränke) */
  n?: number;
}
export interface ShopDef {
  id: string;
  name: Txt;
  /** Faktor auf den Grundpreis beim Kauf */
  buy: number;
  /** Faktor auf den Grundpreis beim Verkauf an den Laden */
  sell: number;
  stock: ShopEntry[];
  /** Kann Munition herstellen (aus Materialien) */
  craft?: boolean;
}

const POTS: ShopEntry[] = [{ id: 'potion_hp' }, { id: 'potion_mp' }, { id: 'potion_sta' }, { id: 'antidote' }, { id: 'ash_salve' }, { id: 'potion_big_hp', ch: 2 }, { id: 'elixir', ch: 3 }];
const ARROWS: ShopEntry[] = [{ id: 'ammo:fire', n: 10 }, { id: 'ammo:net', n: 10 }, { id: 'ammo:splinter', n: 10 }];

export const SHOPS: Record<string, ShopDef> = {
  shop_grauhafen: {
    id: 'shop_grauhafen', name: ['Markt von Grauhafen', 'Grauhafen Market'], buy: 1, sell: 0.3, craft: true,
    stock: [...POTS, ...ARROWS, { id: 'ammo:silver', n: 10 },
      { id: 'blade_sword_1' }, { id: 'blade_axe_1' }, { id: 'blade_spear_1' }, { id: 'blade_dagger_1' }, { id: 'rune_runeblade_1' }, { id: 'rune_staff_1' }, { id: 'ranged_bow_1' }, { id: 'ranged_crossbow_1' },
      { id: 'shield_buckler_1' }, { id: 'shield_tower_1' }, { id: 'head_heavy_1' }, { id: 'body_heavy_1' }, { id: 'body_medium_1' }, { id: 'body_light_1' }, { id: 'feet_medium_1' }, { id: 'hands_medium_1' },
      { id: 'ring_might_1' }, { id: 'amulet_life_1' }, { id: 'iron' }, { id: 'hide' }, { id: 'ember' }],
  },
  shop_moor: {
    id: 'shop_moor', name: ['Krämerin im Weidenmoor', 'Willowmoor Peddler'], buy: 1.1, sell: 0.35, craft: true,
    stock: [...POTS, { id: 'ammo:net', n: 10 }, { id: 'ammo:venom', n: 10 }, { id: 'venomsac' }, { id: 'hide' },
      { id: 'rune_scythe_1' }, { id: 'rune_wand_1' }, { id: 'ranged_bow_1', rarity: 1 }, { id: 'head_light_1' }, { id: 'hands_light_1' }, { id: 'feet_light_1' }, { id: 'amulet_mana_1' }, { id: 'ring_grace_1' }, { id: 'rune_poison' }],
  },
  shop_hohenast: {
    id: 'shop_hohenast', name: ['Handelshaus Hohenast', 'Hohenast Trading House'], buy: 1, sell: 0.3, craft: true,
    stock: [...POTS, ...ARROWS, { id: 'ammo:frost', n: 10 }, { id: 'ammo:silver', n: 10 }, { id: 'frostsalt' }, { id: 'iron' }, { id: 'silver' },
      { id: 'blade_sword_2' }, { id: 'blade_greatsword_2' }, { id: 'blade_mace_2' }, { id: 'blade_axe_2' }, { id: 'ranged_bow_2' }, { id: 'ranged_crossbow_2' }, { id: 'shield_buckler_2' }, { id: 'shield_tower_2' },
      { id: 'head_heavy_2' }, { id: 'body_heavy_2' }, { id: 'body_medium_2' }, { id: 'hands_heavy_2' }, { id: 'feet_heavy_2' }, { id: 'feet_medium_2' }, { id: 'ring_might_2' }, { id: 'ring_grace_2' }, { id: 'amulet_life_2' },
      { id: 'rune_guard' }, { id: 'rune_ice' }],
  },
  shop_still: {
    id: 'shop_still', name: ['Klosterladen der Stillen', 'Cloister Store of the Silent'], buy: 1.05, sell: 0.3,
    stock: [{ id: 'potion_mp' }, { id: 'potion_hp' }, { id: 'ash_salve' }, { id: 'moon_tonic' }, { id: 'stormglass' },
      { id: 'rune_runeblade_2' }, { id: 'rune_staff_2' }, { id: 'rune_wand_2' }, { id: 'blade_dagger_2' }, { id: 'shield_ward_2' }, { id: 'head_light_2' }, { id: 'body_light_2' }, { id: 'hands_light_2' }, { id: 'feet_light_2' },
      { id: 'ring_mind_2' }, { id: 'amulet_mana_2' }, { id: 'rune_mana' }, { id: 'rune_light' }, { id: 'rune_storm' }],
  },
  shop_lichtwacht: {
    id: 'shop_lichtwacht', name: ['Quartiermeister von Lichtwacht', 'Lichtwacht Quartermaster'], buy: 1.15, sell: 0.25, craft: true,
    stock: [...POTS, ...ARROWS, { id: 'ammo:silver', n: 10 }, { id: 'ammo:thunder', n: 10 }, { id: 'ammo:frost', n: 10 }, { id: 'silver' }, { id: 'moonglass' },
      { id: 'blade_sword_3' }, { id: 'blade_spear_3' }, { id: 'blade_greatsword_3' }, { id: 'rune_runeblade_3' }, { id: 'rune_staff_3' }, { id: 'ranged_bow_3' }, { id: 'ranged_crossbow_3' },
      { id: 'shield_tower_3' }, { id: 'shield_ward_3' }, { id: 'head_heavy_3' }, { id: 'body_heavy_3' }, { id: 'body_medium_3' }, { id: 'body_light_3' }, { id: 'feet_medium_3' }, { id: 'hands_medium_3' },
      { id: 'ring_mind_3' }, { id: 'amulet_life_3' }, { id: 'amulet_fortune_2' }, { id: 'rune_power' }, { id: 'rune_life' }],
  },
};

/** Preis eines Munitions-Bündels: Stückpreis × Anzahl (Stückpreis in AMMO) */
export const AMMO_BUNDLE = 10;
