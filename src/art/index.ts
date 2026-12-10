/** Alle Grafik-Module an einer Stelle. scripts/build-art.ts sammelt hierüber den Atlas ein. */
import type { Reg } from './pix';
import { ICON_KEYS } from '../data/items';
import { artIcons } from './icons';
import { artLogo } from './logo';
import { artUi } from './ui';

export function allArt(reg: Reg): void {
  artIcons(reg, ICON_KEYS);
  artLogo(reg);
  artUi(reg);
}
