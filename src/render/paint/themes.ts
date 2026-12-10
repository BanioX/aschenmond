/**
 * Themen (Farbwelten) der Gebiete: Bodenfarben je Bodenart, Umgebungslicht Tag/Nacht, Nebel,
 * Laub-, Stein- und Holztöne. Gemalt wird bei „neutralem“ Licht; die Lichtkarte der Szene färbt nach.
 */
import { Ter } from '../../core/map';

export interface Theme {
  id: string;
  /** je Ter-Wert: dunkel, mittel, hell */
  ground: Record<number, [string, string, string]>;
  /** Umgebungslicht-Farben für die Lichtkarte */
  day: string; night: string;
  fog: string; fogA: number;
  accent: string;
  foliage: [string, string, string];
  stone: [string, string, string];
  wood: [string, string, string];
}

type Tri = [string, string, string];
const BASE_GROUND: Record<number, Tri> = {
  [Ter.Grass]: ['#26301a', '#3d4a26', '#5d6b35'],
  [Ter.Path]: ['#3a2f24', '#5a4a38', '#7a6650'],
  [Ter.Stone]: ['#34322f', '#55514b', '#77716a'],
  [Ter.Mud]: ['#231c15', '#3a2e22', '#54432f'],
  [Ter.Water]: ['#0b1418', '#15262c', '#2b4650'],
  [Ter.Snow]: ['#8d97a6', '#c3ccd6', '#eef2f6'],
  [Ter.Floor]: ['#2a2826', '#43403b', '#5f5a52'],
  [Ter.Ash]: ['#38373a', '#59585c', '#86848a'],
  [Ter.Wood]: ['#3a2716', '#5c3f22', '#80603a'],
  [Ter.Moss]: ['#1d2a17', '#30421f', '#4d6230'],
  [Ter.Crystal]: ['#2c3a58', '#4f6a9a', '#a6c4ec'],
  [Ter.Void]: ['#030308', '#07070f', '#12101e'],
};

function mk(id: string, o: Partial<Omit<Theme, 'id' | 'ground'>> & { ground?: Partial<Record<number, Tri>> }): Theme {
  return {
    id,
    ground: { ...BASE_GROUND, ...(o.ground ?? {}) } as Record<number, Tri>,
    day: o.day ?? '#d8d4c8', night: o.night ?? '#33405e',
    fog: o.fog ?? '#7d8794', fogA: o.fogA ?? 0.12,
    accent: o.accent ?? '#9a2a2a',
    foliage: o.foliage ?? ['#1e2e17', '#33502a', '#5f7f3c'],
    stone: o.stone ?? ['#3c3a38', '#67625b', '#968f84'],
    wood: o.wood ?? ['#3a2717', '#5e4027', '#87613d'],
  };
}

const THEMES: Record<string, Theme> = {
  yard: mk('yard', { accent: '#7d2a26', day: '#e0d8c6' }),
  town: mk('town', {
    accent: '#8c2e2a', day: '#d6d2c6', night: '#2f3c5c',
    ground: { [Ter.Stone]: ['#2f2e2c', '#4f4c47', '#726d65'], [Ter.Grass]: ['#283119', '#3f4b28', '#5c6837'] },
  }),
  coast: mk('coast', {
    accent: '#3d5d72', day: '#c9cfd2', night: '#26364f', fog: '#8a98a4', fogA: 0.2,
    ground: { [Ter.Grass]: ['#2c3320', '#48502f', '#6b7046'], [Ter.Path]: ['#4a4334', '#6e644f', '#958a6e'], [Ter.Stone]: ['#363a3c', '#5a6064', '#82898c'] },
    foliage: ['#1f2b1d', '#384a2f', '#5a6c45'], stone: ['#3a3f42', '#63696d', '#8f969a'],
  }),
  forest: mk('forest', {
    accent: '#6a3a1e', day: '#c8cbb2', night: '#1f2d3e', fog: '#6d7d6a', fogA: 0.18,
    ground: { [Ter.Grass]: ['#1b2614', '#2e3f1e', '#4a5e2c'], [Ter.Moss]: ['#16220f', '#27391a', '#3f562a'] },
    foliage: ['#16240f', '#2c4a1d', '#58803a'],
  }),
  marsh: mk('marsh', {
    accent: '#5b6d2a', day: '#bcc2a6', night: '#1d2a33', fog: '#7c8a74', fogA: 0.28,
    ground: { [Ter.Mud]: ['#1e1a12', '#332c1d', '#4c432c'], [Ter.Water]: ['#0b1412', '#1a2a28', '#3c524c'], [Ter.Grass]: ['#232a17', '#3a4423', '#586233'] },
    foliage: ['#1b2414', '#36442a', '#5f6b3e'], wood: ['#2e2418', '#4a3a27', '#6b5739'],
  }),
  abbey: mk('abbey', {
    accent: '#3f6a78', day: '#a8b4bc', night: '#18223a', fog: '#566a78', fogA: 0.22,
    ground: { [Ter.Floor]: ['#252a2c', '#3d4447', '#5b6467'], [Ter.Moss]: ['#17261d', '#284032', '#3e5a45'], [Ter.Water]: ['#081216', '#112228', '#2a454e'] },
    stone: ['#323a3d', '#566166', '#7f8b90'],
  }),
  snow: mk('snow', {
    accent: '#365c86', day: '#dfe6ee', night: '#2c3a5e', fog: '#c6d0dc', fogA: 0.2,
    ground: { [Ter.Stone]: ['#3b4048', '#5d636e', '#868d99'], [Ter.Path]: ['#6d6f73', '#8e9196', '#b1b5bb'] },
    foliage: ['#14241f', '#25392f', '#41594a'], stone: ['#3e434b', '#686f7a', '#9aa1ad'],
  }),
  mine: mk('mine', {
    accent: '#b0a48a', day: '#a49c90', night: '#1e1c22', fog: '#8a8478', fogA: 0.15,
    ground: { [Ter.Floor]: ['#3a352f', '#5a5249', '#7e766a'], [Ter.Crystal]: ['#7c7a76', '#c9c6be', '#f4f1ea'], [Ter.Stone]: ['#3d3832', '#5f584e', '#857c70'] },
    stone: ['#40392f', '#6a6152', '#958a78'], wood: ['#3a2a1a', '#5d452c', '#85673f'],
  }),
  ravens: mk('ravens', {
    accent: '#2b2b3a', day: '#bfc2c6', night: '#1d2233', fog: '#9097a0', fogA: 0.2,
    ground: { [Ter.Grass]: ['#262a1e', '#3d4330', '#5b6249'], [Ter.Stone]: ['#2f3135', '#4d5056', '#72767d'] },
    foliage: ['#1a2219', '#2f3c2b', '#4d5c45'], stone: ['#34363b', '#585c63', '#868a92'],
  }),
  monastery: mk('monastery', {
    accent: '#a08a4a', day: '#c8c0ae', night: '#252338', fog: '#8a8270', fogA: 0.14,
    ground: { [Ter.Floor]: ['#3a342b', '#5a5144', '#807461'], [Ter.Snow]: ['#8d97a6', '#c3ccd6', '#eef2f6'] },
    stone: ['#4a4237', '#72685a', '#a09483'],
  }),
  fortress: mk('fortress', {
    accent: '#c0c8d8', day: '#d4d2ca', night: '#2a3554', fog: '#8f8f96', fogA: 0.12,
    ground: { [Ter.Stone]: ['#38383a', '#5a5a5e', '#84848a'] },
    stone: ['#454549', '#707078', '#a3a3ac'],
  }),
  scar: mk('scar', {
    accent: '#8cb4ff', day: '#b6b2b8', night: '#20203a', fog: '#7a7690', fogA: 0.22,
    ground: { [Ter.Ash]: ['#2e2c31', '#4b484f', '#77737c'], [Ter.Stone]: ['#2b2a2f', '#47454d', '#6c6974'] },
    foliage: ['#25221f', '#3b3733', '#5a554e'], stone: ['#2e2c33', '#4e4b56', '#7a7684'],
  }),
  ruins: mk('ruins', {
    accent: '#7aa0e0', day: '#b0bccc', night: '#1a2446', fog: '#7088b0', fogA: 0.2,
    ground: { [Ter.Grass]: ['#1e2a24', '#33443a', '#526454'], [Ter.Stone]: ['#2e3646', '#4a5568', '#74819a'], [Ter.Floor]: ['#2c3444', '#475266', '#6c7a94'] },
    foliage: ['#172420', '#2a4038', '#4a6658'], stone: ['#363f52', '#5b677e', '#8b98b2'],
  }),
  desert: mk('desert', {
    accent: '#c0582a', day: '#d6c2a8', night: '#2e2a40', fog: '#a69888', fogA: 0.24,
    ground: { [Ter.Ash]: ['#4a4038', '#6e6257', '#978a7c'], [Ter.Path]: ['#55483a', '#7a6a56', '#a39078'], [Ter.Stone]: ['#4a4038', '#6b5f52', '#958676'] },
    foliage: ['#2b241c', '#463b2c', '#685a43'], stone: ['#4e4337', '#776857', '#a3917b'], wood: ['#3a2b1e', '#5a4430', '#7f6247'],
  }),
  tower: mk('tower', {
    accent: '#b8c8ff', day: '#aab0c8', night: '#141a38', fog: '#5c6490', fogA: 0.2,
    ground: { [Ter.Floor]: ['#232838', '#3a4058', '#5c6684'], [Ter.Crystal]: ['#3a4a78', '#7890c8', '#d8e4ff'] },
    stone: ['#2c3246', '#4c5672', '#7c88a8'],
  }),
  throne: mk('throne', {
    accent: '#e0e8ff', day: '#9aa0c0', night: '#0c0e24', fog: '#40446c', fogA: 0.25,
    ground: { [Ter.Stone]: ['#3c4462', '#6a76a0', '#b8c6ec'], [Ter.Crystal]: ['#46568a', '#8ea6dc', '#eef4ff'], [Ter.Floor]: ['#30364e', '#525a7c', '#8590b8'] },
    stone: ['#3a4060', '#68729c', '#aab6de'],
  }),
};
/** Stichwörter → Thema (erste Übereinstimmung gewinnt) */
const KEYS: [string, string][] = [
  ['throne', 'throne'], ['thron', 'throne'], ['tower', 'tower'], ['turm', 'tower'], ['moon', 'tower'],
  ['snow', 'snow'], ['frost', 'snow'], ['ice', 'snow'], ['pass', 'snow'],
  ['salt', 'mine'], ['mine', 'mine'], ['cave', 'mine'],
  ['raven', 'ravens'], ['rabe', 'ravens'], ['monast', 'monastery'], ['kloster', 'monastery'], ['still', 'monastery'],
  ['fort', 'fortress'], ['licht', 'fortress'], ['scar', 'scar'], ['narbe', 'scar'], ['crater', 'scar'],
  ['star', 'ruins'], ['ruin', 'ruins'], ['stern', 'ruins'],
  ['desert', 'desert'], ['ash', 'desert'], ['wuest', 'desert'], ['dune', 'desert'],
  ['abbey', 'abbey'], ['abtei', 'abbey'], ['crypt', 'abbey'], ['gruft', 'abbey'],
  ['marsh', 'marsh'], ['moor', 'marsh'], ['bog', 'marsh'], ['sumpf', 'marsh'],
  ['coast', 'coast'], ['cliff', 'coast'], ['klippe', 'coast'], ['sea', 'coast'], ['harbor', 'town'],
  ['yard', 'yard'], ['hof', 'yard'], ['town', 'town'], ['city', 'town'], ['stadt', 'town'], ['hafen', 'town'], ['ast', 'town'],
  ['forest', 'forest'], ['wald', 'forest'], ['wood', 'forest'],
];

export function themeOf(name: string): Theme {
  const n = (name || '').toLowerCase();
  if (THEMES[n]) return THEMES[n];
  for (const [k, id] of KEYS) if (n.includes(k)) return THEMES[id];
  return THEMES.forest;
}
export const THEME_IDS = Object.keys(THEMES);
