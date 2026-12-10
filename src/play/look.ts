/**
 * Aussehen des Helden aus der Ausrüstung (Rüstungsfarben, Kopfbedeckung) und die Waffen in der Hand
 * je Kategorie. Waffen sind Auflagen (siehe src/render/actors.ts), die Rüstung ist Teil der Puppe.
 */
import type { HumanLook, Look, ShieldLook, WeaponKind, WeaponLook } from '../art/rig';
import { mixHex, shadeHex } from '../art/rig';
import type { SaveData } from '../core/save';
import type { Cat, ItemInst } from '../core/types';
import { equipped } from '../core/items';
import { ITEMS } from '../data/items';
import { ELEMENTS } from '../data/elements';
import { FORMS } from '../data/arsenal';

const BASE: HumanLook = {
  skin: '#d4a586', hair: '#2e211b', hairStyle: 'short', torso: '#4a4652', legs: '#3a3330', boots: '#2b2220', belt: '#5a3e26',
  cape: '#4a1c24', gloves: '#4a3a30', eyes: '#2a1a14',
};
const HEAD: Record<string, HumanLook['head']> = { ic_helm: 'helm', ic_hood: 'hood', ic_cap: 'hat' };

export function heroLook(s: SaveData): Look {
  const L: HumanLook = { ...BASE, overlay: true };
  const body = equipped(s, 'body'), head = equipped(s, 'head'), hands = equipped(s, 'hands'), feet = equipped(s, 'feet');
  const lk = (i: ItemInst | undefined) => (i ? ITEMS[i.base]?.look : undefined);
  const b = lk(body);
  if (b?.c) {
    L.torso = b.c; L.trim = b.c2; L.arms = shadeHex(b.c, 0.9);
    const bb = body ? ITEMS[body.base] : undefined;
    if (bb?.icon === 'ic_robe') { L.robe = shadeHex(b.c, 0.85); L.robeLen = 0.9; }
    if (bb?.weight === 'heavy') { L.pauldrons = b.c2 ?? '#8a8f99'; L.bulk = 1.08; }
    if (bb?.icon === 'ic_armor') L.pauldrons = b.c2 ?? '#8a8f99';
    L.legs = mixHex(b.c, '#2a2420', 0.55);
  }
  const hd = lk(head);
  if (head && hd) { L.head = HEAD[ITEMS[head.base].icon] ?? 'helm'; L.headC = hd.c; }
  const hn = lk(hands); if (hn?.c) L.gloves = hn.c;
  const ft = lk(feet); if (ft?.c) L.boots = ft.c;
  if (body?.base === 'art_ferry_cloak') { L.cape = '#1e2430'; }
  return { t: 'human', ...L };
}
/** Schlüssel des Satzes (ändert sich nur, wenn sich das Aussehen ändert) */
export function heroLookKey(s: SaveData): string {
  const parts = (['body', 'head', 'hands', 'feet'] as const).map((k) => equipped(s, k)?.base ?? '-');
  return 'hero|' + parts.join('|');
}

function weaponLook(i: ItemInst | undefined, fallback: WeaponKind): WeaponLook | null {
  if (!i) return fallback === 'none' ? null : { kind: fallback };
  const b = ITEMS[i.base];
  if (!b) return null;
  const glow = i.ench ? ELEMENTS[i.ench].color : b.look?.glow;
  return { kind: (b.kind as WeaponKind) ?? fallback, c: b.look?.c, c2: b.look?.c2, glow, len: 1 };
}
function shieldLook(i: ItemInst | undefined): ShieldLook | null {
  if (!i) return null;
  const b = ITEMS[i.base];
  return { kind: (b?.kind as ShieldLook['kind']) ?? 'buckler', c: b?.look?.c ?? '#6a5a4a', c2: b?.look?.c2, glow: b?.look?.glow };
}

/** Was der Held in der aktuellen Kategorie in Händen hält */
export function heroGear(s: SaveData, cat: Cat, enchantColor?: string): { r: WeaponLook | null; l: WeaponLook | null; shield: ShieldLook | null } {
  const blade = equipped(s, 'blade'), rune = equipped(s, 'rune'), ranged = equipped(s, 'ranged'), shield = equipped(s, 'shield');
  switch (cat) {
    case 'blade': return { r: weaponLook(blade, 'sword'), l: null, shield: shieldLook(shield) };
    case 'shield': return { r: weaponLook(blade, 'sword'), l: null, shield: shieldLook(shield) ?? { kind: 'buckler', c: '#6a5a4a' } };
    case 'rune': { const w = weaponLook(rune, 'runeblade'); if (w && enchantColor) w.glow = enchantColor; return { r: w, l: null, shield: null }; }
    case 'ranged': case 'ammo': { const w = weaponLook(ranged, 'bow'); return w?.kind === 'crossbow' ? { r: w, l: null, shield: null } : { r: null, l: w, shield: null }; }
    case 'orb': return { r: null, l: null, shield: null };
    case 'summon': return { r: { kind: 'wand', c: '#6a5a4a', glow: '#c8b0ff' }, l: null, shield: null };
    case 'form': return { r: null, l: null, shield: null };
  }
}

/** Satz-Schlüssel einer Gestalt */
export const formKey = (id: string): string => 'form|' + id;
export const formLook = (id: string): Look | null => ((FORMS as Record<string, { look?: unknown }>)[id]?.look as Look | undefined) ?? null;
