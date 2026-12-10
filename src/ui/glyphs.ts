/**
 * Strich-Symbole (SVG, 24×24) für Steuerung, HUD und Ringmenü. Gezeichnet in Code, keine Fremd-Assets.
 */
import type { Cat, Elem } from '../core/types';

const G: Record<string, string> = {
  blade: '<path d="M5 19 L17 7 L19 5 L18 8 L6 20 Z"/><path d="M8 14 L11 17"/><path d="M4 21 L6 19"/>',
  shield: '<path d="M12 3 L19 6 V11 C19 16 15.5 19.5 12 21 C8.5 19.5 5 16 5 11 V6 Z"/><path d="M12 7 V17 M8.5 11 H15.5"/>',
  rune: '<path d="M5 20 L15 7"/><path d="M15 7 L13 3 L19 5 L17 9 Z"/><path d="M8 13 L11 16"/>',
  form: '<path d="M7 15 C7 11 17 11 17 15 C17 18.5 14 20 12 20 C10 20 7 18.5 7 15 Z"/><circle cx="6" cy="9.5" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="18" cy="9.5" r="1.8"/>',
  ranged: '<path d="M8 3 C18 6 18 18 8 21"/><path d="M8 3 V21"/><path d="M4 12 H19"/><path d="M16 9 L19 12 L16 15"/>',
  ammo: '<path d="M4 20 L17 7"/><path d="M13 6 H18 V11"/><path d="M4 20 L5 16 M4 20 L8 19"/><path d="M10 20 L19 11" opacity=".55"/>',
  orb: '<circle cx="12" cy="12" r="7.5"/><path d="M8.5 10.5 C10.5 7.5 15.5 9.5 13.5 13 C12.5 15 9.5 14.5 10 12.5"/>',
  summon: '<circle cx="12" cy="12" r="8.5"/><path d="M12 4 L13.8 10.2 L20 12 L13.8 13.8 L12 20 L10.2 13.8 L4 12 L10.2 10.2 Z"/>',
  potion: '<path d="M10 3 H14 M10.5 3 V8 L6.5 14 C5 17 7 20.5 12 20.5 C17 20.5 19 17 17.5 14 L13.5 8 V3"/><path d="M7.5 14.5 H16.5"/>',
  ring: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5 V7 M12 17 V20.5 M3.5 12 H7 M17 12 H20.5"/>',
  pause: '<path d="M8 5 V19 M16 5 V19"/>',
  map: '<path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z"/><path d="M9 4 V18 M15 6 V20"/>',
  hand: '<path d="M8 13 V6.5 C8 5 10 5 10 6.5 V11 M10 10 V4.5 C10 3 12 3 12 4.5 V10 M12 10 V5.5 C12 4 14 4 14 5.5 V11 M14 11 V8 C14 6.5 16 6.5 16 8 V14 C16 18 14 20.5 11 20.5 C8 20.5 6.5 18.5 5.5 16 L4 12.5 C3.6 11.2 5.3 10.5 6 11.6 L8 14"/>',
  dodge: '<path d="M5 17 C5 10 12 6 19 8"/><path d="M15 5 L19 8 L16 12"/><path d="M5 21 H11"/>',
  quests: '<path d="M6 3 H16 L19 6 V21 H6 Z"/><path d="M9 9 H16 M9 13 H16 M9 17 H13"/>',
  char: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21 C5 15 8.5 13 12 13 C15.5 13 19 15 19 21"/>',
  codex: '<path d="M4 5 C7 4 10 4 12 6 C14 4 17 4 20 5 V19 C17 18 14 18 12 20 C10 18 7 18 4 19 Z"/><path d="M12 6 V20"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3 V6 M12 18 V21 M3 12 H6 M18 12 H21 M5.6 5.6 L7.8 7.8 M16.2 16.2 L18.4 18.4 M5.6 18.4 L7.8 16.2 M16.2 7.8 L18.4 5.6"/>',
  follow: '<path d="M4 12 H16"/><path d="M12 8 L16 12 L12 16"/><circle cx="19.5" cy="12" r="1.5"/>',
  attack: '<path d="M5 19 L15 9 M9 19 L19 9"/><path d="M15 5 L19 5 L19 9"/>',
  hold: '<path d="M12 4 V20 M6 20 H18"/><path d="M8 8 H16"/>',
  retreat: '<path d="M20 12 H8"/><path d="M12 8 L8 12 L12 16"/><path d="M4 6 V18"/>',
  ability: '<path d="M12 3 L14.5 9.5 L21 10 L16 14.5 L17.5 21 L12 17.5 L6.5 21 L8 14.5 L3 10 L9.5 9.5 Z"/>',
  back: '<path d="M15 5 L8 12 L15 19"/>',
  x: '<path d="M6 6 L18 18 M18 6 L6 18"/>',
  wolf: '<path d="M4 9 L7 4 L9 8 H15 L17 4 L20 9 L18 16 L12 20 L6 16 Z"/><path d="M9.5 12 H10.5 M13.5 12 H14.5"/>',
  crow: '<path d="M3 13 C7 9 11 9 13 11 L21 7 L16 13 C15 17 11 19 7 18 L9 15 Z"/>',
  golem: '<path d="M7 5 H17 L19 11 L17 20 H7 L5 11 Z"/><path d="M9.5 10 H10.5 M13.5 10 H14.5 M9 15 H15"/>',
  spirit: '<path d="M6 20 V10 C6 6 9 4 12 4 C15 4 18 6 18 10 V20 L15.5 18 L13.5 20 L12 18 L10.5 20 L8.5 18 Z"/><path d="M9.5 10 H10.5 M13.5 10 H14.5"/>',
  buckler: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
  tower: '<path d="M6 3 H18 V17 L12 21 L6 17 Z"/><path d="M12 3 V21"/>',
  ward: '<path d="M12 3 L19 6 V11 C19 16 15.5 19.5 12 21 C8.5 19.5 5 16 5 11 V6 Z"/><circle cx="12" cy="11.5" r="3"/>',
};
const ELEM_G: Record<Elem, string> = {
  fire: '<path d="M12 21 C7 21 5 17 7 13 C8 11 9 10 9 7 C12 9 12 11 12 12 C13 10 14 8 14 5 C18 8 19 12 18 15 C17 19 15 21 12 21 Z"/>',
  ice: '<path d="M12 3 V21 M4.5 7.5 L19.5 16.5 M19.5 7.5 L4.5 16.5"/><path d="M10 5 L12 7 L14 5 M10 19 L12 17 L14 19"/>',
  storm: '<path d="M13 2 L6 13 H11 L9 22 L18 10 H13 Z"/>',
  earth: '<path d="M3 19 L9 8 L13 14 L16 10 L21 19 Z"/>',
  wind: '<path d="M3 9 H15 C18 9 18 5 15 5"/><path d="M3 14 H19 C22 14 22 18 19 18"/><path d="M3 19 H10"/>',
  poison: '<path d="M12 3 C12 3 6 10 6 14 C6 18 9 21 12 21 C15 21 18 18 18 14 C18 10 12 3 12 3 Z"/><path d="M9.5 15 H10.5 M13.5 15 H14.5"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2 V5 M12 19 V22 M2 12 H5 M19 12 H22 M5 5 L7 7 M17 17 L19 19 M5 19 L7 17 M17 7 L19 5"/>',
  shadow: '<path d="M15 3 C9 4 6 8 6 12 C6 17 10 21 15 21 C11 19 9 16 9 12 C9 8 11 5 15 3 Z"/>',
};

/** SVG-Inhalt eines Symbols */
export function glyph(name: string): string { return G[name] ?? ELEM_G[name as Elem] ?? G.ring; }
export const catGlyph = (c: Cat): string => glyph(c);
/** Fertiges <svg>-Element */
export function svgIcon(name: string, cls = ''): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  if (cls) s.setAttribute('class', cls);
  s.innerHTML = glyph(name);
  s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8');
  s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
  return s;
}
