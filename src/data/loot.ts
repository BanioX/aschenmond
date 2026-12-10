/**
 * Beutetabellen: je Kapitel und Gegner-Rang, dazu Truhen. Logik in src/core/items.ts (rollLoot).
 *
 * Eine Tabelle würfelt: Gold (Chance, Spanne), `rolls` Ziehungen aus `pool` (gewichtet),
 * Ausrüstung mit Chance `gear` und Seltenheits-Gewichten `rar` (Gewöhnlich..Episch), Artefakt nie zufällig.
 * Pity: Bleibt Seltenes (≥ Selten) zu lange aus, steigt die Chance (PITY).
 */
export type LootEntry =
  | { w: number; item: string; n?: [number, number] }
  | { w: number; ammo: string | 'any'; n: [number, number] }
  | { w: number; nothing: true };
export interface LootTable {
  gold: [number, number]; goldChance: number;
  rolls: number;
  pool: LootEntry[];
  /** Chance auf ein Ausrüstungsstück, Anzahl Versuche */
  gear: number; gearRolls?: number;
  rar: [number, number, number, number];
  /** Gegenstandsstufe relativ zur Kapitel-Spanne (0 = Anfang, 1 = Ende) */
  ilvl: number;
  /** sicher dabei */
  always?: { item: string; n?: number }[];
}

/** Gegenstandsstufen je Kapitel (4 = Neues Spiel+ obenauf) */
export const CH_LVL: Record<number, [number, number]> = { 1: [1, 12], 2: [13, 25], 3: [26, 38], 4: [38, 40] };
/** Pity: Zahl der Ausrüstungs-Würfe ohne Seltenes, ab der die Chance steigt, und Zuwachs je Wurf */
export const PITY = { after: 8, step: 0.06, max: 0.6 };

const pots = (k: number): LootEntry[] => [
  { w: 10 * k, item: 'potion_hp' }, { w: 6 * k, item: 'potion_mp' }, { w: 4 * k, item: 'potion_sta' },
];
const MATS: Record<number, LootEntry[]> = {
  1: [{ w: 6, item: 'bone', n: [1, 3] }, { w: 5, item: 'hide', n: [1, 2] }, { w: 4, item: 'ember', n: [1, 2] }, { w: 4, item: 'iron', n: [1, 2] }, { w: 2, item: 'venomsac' }, { w: 1, item: 'silver' }],
  2: [{ w: 5, item: 'frostsalt', n: [1, 2] }, { w: 5, item: 'iron', n: [1, 3] }, { w: 3, item: 'stormglass' }, { w: 3, item: 'silver' }, { w: 3, item: 'hide', n: [1, 2] }, { w: 2, item: 'bone', n: [1, 3] }],
  3: [{ w: 4, item: 'ashsilk' }, { w: 4, item: 'stormglass', n: [1, 2] }, { w: 3, item: 'venomsac', n: [1, 2] }, { w: 3, item: 'silver', n: [1, 2] }, { w: 2, item: 'moonglass' }, { w: 3, item: 'ember', n: [1, 3] }],
};

function table(ch: number, rank: 'minion' | 'elite' | 'mini' | 'boss'): LootTable {
  const g = { 1: [2, 6], 2: [6, 14], 3: [12, 26] }[ch] as [number, number];
  const m = { minion: 1, elite: 3, mini: 12, boss: 30 }[rank];
  const pool: LootEntry[] = [
    { w: rank === 'minion' ? 55 : 20, nothing: true },
    ...pots(rank === 'minion' ? 1 : 2), ...MATS[ch],
    { w: 3, ammo: 'any', n: [3, 6] },
  ];
  if (ch >= 2) pool.push({ w: rank === 'minion' ? 1 : 3, item: 'potion_big_hp' });
  if (rank !== 'minion') pool.push({ w: 2, item: 'antidote' }, { w: 2, item: 'ash_salve' });
  if (rank === 'mini' || rank === 'boss') pool.push({ w: 2, item: 'elixir' }, { w: 2, item: 'moonglass' }, { w: 3, item: ch === 1 ? 'rune_power' : ch === 2 ? 'rune_edge' : 'rune_thirst' });
  return {
    gold: [g[0] * m, g[1] * m], goldChance: rank === 'minion' ? 0.45 : 1,
    rolls: { minion: 1, elite: 2, mini: 4, boss: 6 }[rank], pool,
    gear: { minion: 0.05, elite: 0.3, mini: 1, boss: 1 }[rank], gearRolls: { minion: 1, elite: 1, mini: 2, boss: 3 }[rank],
    rar: { minion: [70, 24, 5, 1], elite: [45, 38, 14, 3], mini: [0, 45, 40, 15], boss: [0, 20, 50, 30] }[rank] as LootTable['rar'],
    ilvl: { minion: 0.5, elite: 0.6, mini: 0.75, boss: 1 }[rank],
    always: rank === 'boss' ? [{ item: 'moonglass', n: 2 }] : undefined,
  };
}

export const LOOT: Record<string, LootTable> = {};
for (const ch of [1, 2, 3]) for (const r of ['minion', 'elite', 'mini', 'boss'] as const) LOOT[`ch${ch}_${r}`] = table(ch, r);
LOOT.final = { ...table(3, 'boss'), gold: [800, 1200], rolls: 8, gearRolls: 4, rar: [0, 0, 40, 60], ilvl: 1, always: [{ item: 'moonglass', n: 5 }, { item: 'elixir', n: 2 }] };
const chest = (ch: number): LootTable => ({
  gold: [[0, 15, 40, 80][ch], [0, 40, 100, 200][ch]], goldChance: 1, rolls: 3,
  pool: [...pots(2), ...MATS[ch], { w: 4, ammo: 'any', n: [5, 10] }, { w: 2, item: 'antidote' }, { w: 1, item: 'elixir' }],
  gear: 0.75, gearRolls: 1, rar: [30, 45, 20, 5], ilvl: 0.7,
});
LOOT.chest_ch1 = chest(1); LOOT.chest_ch2 = chest(2); LOOT.chest_ch3 = chest(3);
LOOT.chest_rare = { ...chest(2), gold: [60, 160], rolls: 4, gear: 1, gearRolls: 2, rar: [0, 30, 50, 20], ilvl: 0.9, pool: [...chest(2).pool, { w: 3, item: 'moonglass' }, { w: 3, item: 'rune_luck' }, { w: 2, item: 'rune_life' }] };

/** Tabelle für einen Gegner aus Rang und Kapitel (Elite = minion mit elite-Flag) */
export function lootTableFor(rank: 'minion' | 'elite' | 'mini' | 'boss' | 'final', ch: number, elite = false): string {
  if (rank === 'final') return 'final';
  const c = Math.max(1, Math.min(3, ch));
  return `ch${c}_${rank === 'minion' && elite ? 'elite' : rank}`;
}
