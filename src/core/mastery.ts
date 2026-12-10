/**
 * Meisterschaft je Kampfkategorie: Erfahrung durch Benutzen, Stufen 0..MASTERY_MAX.
 * Jede Stufe: +4 % Schaden, −2 % Kosten (in hero.ts). Dazu Freischaltungen:
 *  - Gesten-Varianten (Perks, MASTERY_PERKS)
 *  - Kombos (COMBOS.mastery)
 *  - Gestalten (FORMS.unlock, über die Verwandlungs-Meisterschaft)
 *  - Beschwörungen (SUMMONS.unlock, über die Beschwörungs-Meisterschaft)
 */
import type { Cat } from './types';
import { CATS } from './types';
import type { MasterySrc } from './hero';
import type { SaveData } from './save';
import { COMBOS, MASTERY_MAX, MASTERY_PERKS, masteryNeed } from '../data/categories';
import { FORMS, SUMMONS } from '../data/arsenal';

export interface Unlocks { perks: string[]; combos: string[]; forms: string[]; summons: string[]; }
export interface MasteryUp extends Unlocks { cat: Cat; lvl: number; }

/** Was Stufe lvl der Kategorie cat freischaltet */
export function unlocksAt(cat: Cat, lvl: number): Unlocks {
  const perks = Object.entries(MASTERY_PERKS[cat] ?? {}).filter(([l]) => Number(l) === lvl).map(([, k]) => k);
  const combos = COMBOS.filter((c) => c.cat === cat && c.mastery === lvl).map((c) => c.id);
  const forms = cat === 'form' ? Object.values(FORMS).filter((f) => f.unlock === lvl).map((f) => f.id) : [];
  const summons = cat === 'summon' ? Object.values(SUMMONS).filter((s) => s.unlock === lvl).map((s) => s.id) : [];
  return { perks, combos, forms, summons };
}

export class Mastery implements MasterySrc {
  private perkSet = new Set<string>();
  constructor(public save: SaveData) { this.refresh(); }

  /** Perks neu einlesen (nach Laden eines Standes) */
  refresh(): void {
    this.perkSet.clear();
    for (const c of CATS) {
      const lv = this.level(c);
      for (const [l, k] of Object.entries(MASTERY_PERKS[c] ?? {})) if (lv >= Number(l)) this.perkSet.add(k);
    }
  }
  level(cat: Cat): number { return this.save.mastery[cat]?.lvl ?? 0; }
  perk(key: string): boolean { return this.perkSet.has(key); }
  /** Erfahrung bis zur nächsten Stufe (0..1) */
  progress(cat: Cat): number {
    const m = this.save.mastery[cat];
    if (!m || m.lvl >= MASTERY_MAX) return 1;
    return Math.min(1, m.xp / masteryNeed(m.lvl + 1));
  }
  /** freigeschaltete Kombos (IDs) */
  combos(): string[] { return COMBOS.filter((c) => this.level(c.cat) >= c.mastery).map((c) => c.id); }

  /** Erfahrung geben; neue Stufen mit Freischaltungen zurück. Gestalten/Beschwörungen landen in save.unlocked, Kombos im Kodex. */
  addXp(cat: Cat, n: number): MasteryUp[] {
    const m = this.save.mastery[cat] ?? (this.save.mastery[cat] = { lvl: 0, xp: 0 });
    const ups: MasteryUp[] = [];
    if (m.lvl >= MASTERY_MAX) return ups;
    m.xp += Math.max(0, n);
    while (m.lvl < MASTERY_MAX && m.xp >= masteryNeed(m.lvl + 1)) {
      m.xp -= masteryNeed(m.lvl + 1);
      m.lvl++;
      const u = unlocksAt(cat, m.lvl);
      for (const k of u.perks) this.perkSet.add(k);
      const U = this.save.unlocked;
      for (const f of u.forms) if (!U.forms.includes(f)) U.forms.push(f);
      for (const z of u.summons) if (!U.summons.includes(z)) U.summons.push(z);
      for (const c of u.combos) if (!this.save.codex.combos.includes(c)) this.save.codex.combos.push(c);
      ups.push({ cat, lvl: m.lvl, ...u });
    }
    if (m.lvl >= MASTERY_MAX) m.xp = 0;
    return ups;
  }
}
