/** Kampf-Texte: Zustände, Element-Reaktionen, Kombos, Kreishälften, Schwebetexte */
import type { Table } from './index';

export const COMBAT: Table = {
  // Schwebetexte
  'fx.miss': ['Verfehlt', 'Miss'],
  'fx.immune': ['Immun', 'Immune'],
  'fx.cancel': ['Abgebrochen', 'Cancelled'],
  'fx.noammo': ['Keine Pfeile', 'No arrows'],
  'fx.nomana': ['Kein Mana', 'No mana'],
  'fx.silenced': ['Verstummt', 'Silenced'],
  'fx.nostamina': ['Erschöpft', 'Exhausted'],
  'fx.net': ['Gefangen', 'Netted'],
  'fx.parry': ['Pariert!', 'Parried!'],
  'fx.block': ['Geblockt', 'Blocked'],
  'fx.guardbreak': ['Deckung gebrochen', 'Guard broken'],
  'fx.levelup': ['Stufe aufgestiegen', 'Level up'],
  // Zustände
  'st.burn': ['Brennt', 'Burning'], 'st.chill': ['Unterkühlt', 'Chilled'], 'st.freeze': ['Gefroren', 'Frozen'],
  'st.shock': ['Geschockt', 'Shocked'], 'st.root': ['Gefesselt', 'Rooted'], 'st.bleed': ['Blutet', 'Bleeding'],
  'st.poison': ['Vergiftet', 'Poisoned'], 'st.blind': ['Geblendet', 'Blinded'], 'st.curse': ['Verflucht', 'Cursed'],
  'st.stagger': ['Taumelt', 'Staggered'], 'st.slow': ['Verlangsamt', 'Slowed'], 'st.weaken': ['Geschwächt', 'Weakened'],
  'st.haste': ['Eile', 'Haste'], 'st.regen': ['Heilung', 'Regeneration'], 'st.ward': ['Bannschutz', 'Ward'],
  'st.stoneskin': ['Steinhaut', 'Stoneskin'], 'st.drain': ['Entzug', 'Drain'], 'st.vulnerable': ['Verwundbar', 'Vulnerable'],
  'st.silence': ['Verstummt', 'Silenced'],
  // Reaktionen
  'react.shatter': ['Zersplittern!', 'Shatter!'], 'react.firestorm': ['Feuersturm!', 'Firestorm!'], 'react.burn': ['Entflammt!', 'Ignite!'],
  'react.explosion': ['Explosion!', 'Explosion!'], 'react.dawnbreak': ['Morgengrauen!', 'Dawnbreak!'], 'react.eclipse': ['Finsternis!', 'Eclipse!'],
  'react.overload': ['Überladung!', 'Overload!'], 'react.petrify': ['Versteinert!', 'Petrified!'],
  // Kombos
  'combo.cross': ['Kreuzschnitt', 'Cross Cut'], 'combo.whirl': ['Wirbelklinge', 'Whirling Blade'], 'combo.rush': ['Sturmlauf', 'Onrush'],
  'combo.execute': ['Richtstreich', 'Execution'], 'combo.bulwark': ['Bollwerk', 'Bulwark'], 'combo.lance': ['Runenlanze', 'Rune Lance'],
  'combo.fan': ['Fächerschuss', 'Fan Shot'], 'combo.pierce': ['Durchschuss', 'Piercing Shot'], 'combo.rain': ['Pfeilregen', 'Arrow Rain'],
  'combo.frenzy': ['Blutrausch', 'Frenzy'], 'combo.storm': ['Federsturm', 'Feather Storm'], 'combo.tremor': ['Beben', 'Tremor'],
  'combo.feast': ['Seelenmahl', 'Soul Feast'], 'combo.twin': ['Zwillingskugel', 'Twin Orb'], 'combo.echo': ['Echo-Ruf', 'Echo Call'],
  // Kreishälften
  'half.block': ['Block · Parade', 'Block · Parry'], 'half.strike': ['Hieb', 'Strike'], 'half.guard': ['Deckung', 'Guard'], 'half.bash': ['Stoß', 'Bash'],
  'half.enchant': ['Verzaubern', 'Enchant'], 'half.weapon': ['Runenwaffe', 'Rune weapon'], 'half.special': ['Gabe', 'Gift'], 'half.attack': ['Angriff', 'Attack'],
  'half.roll': ['Rolle', 'Roll'], 'half.shoot': ['Schuss', 'Shoot'], 'half.cast': ['Werfen', 'Cast'], 'half.self': ['Auf dich', 'Self'],
  'half.place': ['Rufen', 'Call'],
  // Kategorien
  'cat.blade': ['Klingen', 'Blades'], 'cat.shield': ['Schilde', 'Shields'], 'cat.rune': ['Runenwaffen', 'Rune Weapons'], 'cat.form': ['Verwandlungen', 'Shapes'],
  'cat.ranged': ['Fernwaffen', 'Ranged'], 'cat.ammo': ['Geschossarten', 'Ammunition'], 'cat.orb': ['Magiekugeln', 'Orbs'], 'cat.summon': ['Beschwörungen', 'Summons'],
};
