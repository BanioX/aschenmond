/**
 * Gegenstände: Waffen der drei Waffen-Kategorien, Schilde, Rüstung, Schmuck, Tränke, Materialien,
 * Runen, Startausrüstung und die 14 Artefakte. Dazu Seltenheiten und Zufalls-Affixe.
 *
 * Werte-Maßstab: Faust = 8 Schaden. Rekrutenschwert 10, Stufe 1 (Kapitel 1) um 12–17,
 * Stufe 2 (Kapitel 2) um 24–34, Stufe 3 (Kapitel 3) um 40–56. Gegenstände werden mit der
 * Gegenstandsstufe (ItemInst.lvl) noch etwas stärker als ihre Grundstufe (src/core/items.ts).
 */
import type { Cat, Elem, ItemBase, StatKey } from '../core/types';
import type { Txt } from '../i18n';
import { QUEST_ITEMS } from './story/questitems';

type Look = ItemBase['look'];
const items: ItemBase[] = [];
const add = (b: ItemBase): void => { items.push(b); };

// ------------------------------------------------------------------------------------------------
// Waffen
/** Grundwerte je Waffenart: Schaden-, Tempo-, Reichweiten-Faktor, Krit-Bonus, Icon */
const KIND: Record<string, { cat: Cat; dmg: number; speed: number; reach: number; crit: number; icon: string; stats?: Partial<Record<StatKey, number>> }> = {
  sword: { cat: 'blade', dmg: 1, speed: 1, reach: 1, crit: 0.02, icon: 'ic_sword' },
  greatsword: { cat: 'blade', dmg: 1.45, speed: 0.78, reach: 1.2, crit: 0.02, icon: 'ic_greatsword' },
  axe: { cat: 'blade', dmg: 1.25, speed: 0.88, reach: 0.95, crit: 0.05, icon: 'ic_axe' },
  dagger: { cat: 'blade', dmg: 0.72, speed: 1.35, reach: 0.8, crit: 0.09, icon: 'ic_dagger' },
  mace: { cat: 'blade', dmg: 1.2, speed: 0.9, reach: 0.9, crit: 0.01, icon: 'ic_mace', stats: { armor: 2 } },
  spear: { cat: 'blade', dmg: 1.05, speed: 0.95, reach: 1.35, crit: 0.03, icon: 'ic_spear' },
  runeblade: { cat: 'rune', dmg: 1, speed: 1, reach: 1, crit: 0.03, icon: 'ic_runeblade' },
  staff: { cat: 'rune', dmg: 0.85, speed: 0.95, reach: 1.2, crit: 0.02, icon: 'ic_staff', stats: { mp: 10 } },
  scythe: { cat: 'rune', dmg: 1.3, speed: 0.8, reach: 1.3, crit: 0.04, icon: 'ic_scythe' },
  wand: { cat: 'rune', dmg: 0.6, speed: 1.2, reach: 0.8, crit: 0.03, icon: 'ic_wand', stats: { mregen: 0.3 } },
  bow: { cat: 'ranged', dmg: 1, speed: 1, reach: 1, crit: 0.04, icon: 'ic_bow' },
  crossbow: { cat: 'ranged', dmg: 1.5, speed: 0.7, reach: 1.15, crit: 0.06, icon: 'ic_crossbow' },
};
/** Grundschaden und Grundstufe je Tier */
const TIER = [{ dmg: 10, lvl: 1, price: 20 }, { dmg: 13, lvl: 4, price: 70 }, { dmg: 26, lvl: 15, price: 320 }, { dmg: 42, lvl: 28, price: 950 }];

function weapon(id: string, kind: string, tier: number, name: Txt, desc: Txt, look: Look, extra: Partial<ItemBase> = {}): void {
  const k = KIND[kind], T = TIER[tier];
  const stats = { ...(k.stats ?? {}) };
  for (const s in stats) stats[s as StatKey] = (stats[s as StatKey] ?? 0) * Math.max(1, tier);
  add({
    id, slot: 'weapon', cat: k.cat, kind, tier, name, desc, icon: k.icon, look,
    dmg: Math.round(T.dmg * k.dmg * 10) / 10, speed: k.speed, reach: k.reach, level: T.lvl,
    price: Math.round(T.price * (0.8 + k.dmg * 0.25)), stats: { crit: k.crit, ...stats }, ...extra,
  });
}

// Startausrüstung
weapon('blade_recruit', 'sword', 0, ['Rekrutenschwert', 'Recruit Sword'], ['Stumpfer Stahl der Silbernen Wacht. Für die Übung gedacht, nicht für die Nacht.', 'Dull steel of the Silver Watch. Meant for drills, not for the night.'], { c: '#9aa3ad', c2: '#5a4632' });
weapon('rune_ashwood', 'runeblade', 0, ['Aschholz-Runenklinge', 'Ashwood Runeblade'], ['Eine Klinge aus verkohltem Holz, in die eine einzige Rune gebrannt ist.', 'A blade of charred wood with a single rune burned into it.'], { c: '#5a4a3e', c2: '#3a2e24', glow: '#9a7cff' });
weapon('bow_hunting', 'bow', 0, ['Jagdbogen', 'Hunting Bow'], ['Eibe und Darm. Hat schon Hasen gefangen, bald Schlimmeres.', 'Yew and gut. It has caught hares; soon worse.'], { c: '#7a5a3a', c2: '#c9b98a' });

// Kapitel-Waffen: [id-Stamm, Art, Namen T1..T3, Beschreibungen, Aussehen]
const W: [string, string, [Txt, Txt, Txt], [Txt, Txt, Txt], [Look, Look, Look]][] = [
  ['sword', 'sword',
    [['Wachtschwert', 'Watch Sword'], ['Pass-Langschwert', 'Pass Longsword'], ['Mondstahl-Schwert', 'Moonsteel Sword']],
    [['Ordentlicher Stahl aus den Schmieden von Grauhafen.', 'Honest steel from the forges of Grauhafen.'], ['Lang und schmal, für Kämpfe auf engen Bergpfaden.', 'Long and narrow, made for fights on narrow mountain paths.'], ['Mit Mondasche gehärtet. Die Schneide schimmert kalt.', 'Hardened with moonash. The edge shimmers coldly.']],
    [{ c: '#a8b0ba', c2: '#5a4632' }, { c: '#c0c8d2', c2: '#3a3a48' }, { c: '#d8e4f0', c2: '#2a2a3a', glow: '#a8c8ff' }]],
  ['greatsword', 'greatsword',
    [['Hafen-Zweihänder', 'Harbour Greatsword'], ['Eisenknecht-Klinge', 'Thrall Blade'], ['Sternenfall', 'Starfall']],
    [['Für Hände, die Taue ziehen können.', 'For hands that can haul ropes.'], ['Einem Eisenknecht abgenommen. Er brauchte sie nicht mehr.', 'Taken from an iron thrall. It no longer needed it.'], ['Schwer wie ein Urteil, hell wie ein fallender Stern.', 'Heavy as a verdict, bright as a falling star.']],
    [{ c: '#9aa3ad', c2: '#4a3a2a' }, { c: '#7a8088', c2: '#3a3030' }, { c: '#e0e8f8', c2: '#3a3050', glow: '#c0d8ff' }]],
  ['axe', 'axe',
    [['Holzfälleraxt', 'Woodsman Axe'], ['Rabenhöhen-Beil', 'Raven Heights Hatchet'], ['Aschenspalter', 'Ashcleaver']],
    [['Fällt Bäume und alles, was zwischen ihnen lauert.', 'Fells trees and whatever lurks between them.'], ['Gebogen wie ein Rabenschnabel.', 'Curved like a raven\'s beak.'], ['Die Schneide glüht noch vom Wüstensand.', 'The edge still glows from the desert sand.']],
    [{ c: '#8a9098', c2: '#6a4a2a' }, { c: '#5a5a66', c2: '#2a2228' }, { c: '#c87a4a', c2: '#3a2a20', glow: '#ff9a50' }]],
  ['dagger', 'dagger',
    [['Fischmesser', 'Fishing Knife'], ['Klosterdolch', 'Cloister Dirk'], ['Schemendorn', 'Shade Thorn']],
    [['Schnell, gemein, immer griffbereit.', 'Quick, mean, always at hand.'], ['Die Stillen sprechen nicht. Ihre Dolche schon.', 'The Silent do not speak. Their daggers do.'], ['Schneidet, bevor der Schatten fällt.', 'Cuts before the shadow falls.']],
    [{ c: '#b0b8c0', c2: '#4a3a2a' }, { c: '#c8c0b0', c2: '#2a2a2a' }, { c: '#5a4a7a', c2: '#1a1424', glow: '#9a7cff' }]],
  ['mace', 'mace',
    [['Wachtkolben', 'Watch Mace'], ['Salzbrecher', 'Saltbreaker'], ['Glockenschlag', 'Bellstroke']],
    [['Für Schädel, die nicht liegen bleiben wollen.', 'For skulls that refuse to stay down.'], ['In den Salzminen geschmiedet, um Golems zu zerschlagen.', 'Forged in the salt mines to shatter golems.'], ['Dröhnt bei jedem Treffer wie eine ferne Glocke.', 'Rings like a distant bell with every hit.']],
    [{ c: '#8a8a90', c2: '#4a3a2a' }, { c: '#e0dcd0', c2: '#5a5048' }, { c: '#c8a860', c2: '#3a2a1a', glow: '#ffe0a0' }]],
  ['spear', 'spear',
    [['Wachtspieß', 'Watch Pike'], ['Frostpass-Speer', 'Frostpass Spear'], ['Mondlanze', 'Moon Lance']],
    [['Hält Ghule auf Abstand, meistens.', 'Keeps ghouls at bay, mostly.'], ['Die Spitze bleibt auch im Schneesturm scharf.', 'The point stays sharp even in a blizzard.'], ['Eine Spitze aus Mondglas auf einem Schaft aus Esche.', 'A moonglass point on an ash shaft.']],
    [{ c: '#a0a8b0', c2: '#6a4a2a' }, { c: '#b8d0e0', c2: '#4a3a30' }, { c: '#d8e8ff', c2: '#5a4a3a', glow: '#b0d0ff' }]],
  ['runeblade', 'runeblade',
    [['Gravierte Klinge', 'Engraved Blade'], ['Klinge der Stillen', 'Blade of the Silent'], ['Zirkelklinge', 'Circle Blade']],
    [['Drei Runen, sauber gestochen. Sie summen leise.', 'Three runes, cleanly etched. They hum softly.'], ['Jede Rune ein Gebet, das niemand ausspricht.', 'Each rune a prayer no one speaks aloud.'], ['Waffe der alten Mondmagier. Sie erinnert sich an Sterne.', 'Weapon of the old moon mages. It remembers stars.']],
    [{ c: '#8a90a8', c2: '#3a3048', glow: '#8a7cff' }, { c: '#a8a0c0', c2: '#2a2438', glow: '#b09cff' }, { c: '#d0d8f0', c2: '#2a2040', glow: '#d0c0ff' }]],
  ['staff', 'staff',
    [['Wanderstab', 'Wayfarer Staff'], ['Archivarsstab', 'Archivist Staff'], ['Sternenseher-Stab', 'Starseer Staff']],
    [['Treibholz mit eingeritzten Zeichen.', 'Driftwood carved with signs.'], ['Die Stillen stützen sich darauf, und auf ihr Wissen.', 'The Silent lean on it, and on their knowledge.'], ['Ein Splitter Himmel an der Spitze.', 'A shard of sky at its tip.']],
    [{ c: '#7a5a3a', c2: '#4a3a2a', glow: '#8a9aff' }, { c: '#5a4a3a', c2: '#c8b890', glow: '#a0b0ff' }, { c: '#3a3050', c2: '#c0c8e0', glow: '#e0e8ff' }]],
  ['scythe', 'scythe',
    [['Moorsense', 'Moor Scythe'], ['Gräberschnitter', 'Grave Reaper'], ['Mondsichel', 'Moon Sickle']],
    [['Schnitt Schilf, bis der Sumpf zurückschnitt.', 'It cut reeds until the bog cut back.'], ['Die Totengräber der Pässe tragen sie nicht ohne Grund.', 'The gravediggers of the passes carry it for a reason.'], ['Geformt wie der Mond, als er noch ganz war.', 'Shaped like the moon when it was still whole.']],
    [{ c: '#8a9098', c2: '#5a4a32', glow: '#8a7cff' }, { c: '#6a6a78', c2: '#2a2228', glow: '#9a8cff' }, { c: '#e0e8f8', c2: '#2a2438', glow: '#c8d8ff' }]],
  ['wand', 'wand',
    [['Weidenrute', 'Willow Rod'], ['Knochenrute', 'Bone Rod'], ['Aschenzweig', 'Ash Twig']],
    [['Biegsam, leicht, und gut im Fluss der Zauber.', 'Supple, light, and good at the flow of spells.'], ['Aus dem Schenkel von etwas, das lieber unerwähnt bleibt.', 'From the leg of something better left unnamed.'], ['Wächst nur dort, wo die Asche am dichtesten fiel.', 'Grows only where the ash fell thickest.']],
    [{ c: '#8a7a4a', c2: '#4a3a2a', glow: '#9a9aff' }, { c: '#d8d0bc', c2: '#6a5a4a', glow: '#b0a0ff' }, { c: '#4a4448', c2: '#1a1418', glow: '#ff9ad0' }]],
  ['bow', 'bow',
    [['Moorbogen', 'Moor Bow'], ['Hornbogen', 'Horn Bow'], ['Mondbogen', 'Moon Bow']],
    [['Leicht genug für lange Märsche durchs Schilf.', 'Light enough for long marches through the reeds.'], ['Aus Steinbockhorn, gespannt mit Rabensehne.', 'Ibex horn, strung with raven sinew.'], ['Die Sehne leuchtet, wenn du spannst.', 'The string glows as you draw.']],
    [{ c: '#6a5a3a', c2: '#c9b98a' }, { c: '#c8b890', c2: '#2a2228' }, { c: '#d8e0f0', c2: '#a8c8ff', glow: '#c0d8ff' }]],
  ['crossbow', 'crossbow',
    [['Wachtarmbrust', 'Watch Crossbow'], ['Minenarmbrust', 'Mine Crossbow'], ['Ordensballiste', 'Order Arbalest']],
    [['Langsam, laut, und sie trifft.', 'Slow, loud, and it hits.'], ['Kurz gebaut für Stollen und Gänge.', 'Built short for shafts and tunnels.'], ['Der Orden schießt damit Türme leer.', 'The Order empties towers with it.']],
    [{ c: '#6a5040', c2: '#8a9098' }, { c: '#4a4040', c2: '#a0a0a8' }, { c: '#e0e4ec', c2: '#5a4a3a', glow: '#d0e0ff' }]],
];
for (const [stem, kind, names, descs, looks] of W) for (let t = 1; t <= 3; t++) weapon(`${KIND[kind].cat}_${stem}_${t}`, kind, t, names[t - 1], descs[t - 1], looks[t - 1]);

// ------------------------------------------------------------------------------------------------
// Schilde (kind = Schildart aus src/data/arsenal.ts)
const SH: Record<string, { block: number; armor: number; icon: string; names: [Txt, Txt, Txt]; descs: [Txt, Txt, Txt]; looks: [Look, Look, Look]; stats?: Partial<Record<StatKey, number>> }> = {
  buckler: {
    block: 0.6, armor: 3, icon: 'ic_buckler', stats: { parry: 0.02 },
    names: [['Faustschild', 'Fist Buckler'], ['Fechterschild', 'Duelist Buckler'], ['Mondscheibe', 'Moon Disc']],
    descs: [['Klein und flink. Wer zuerst pariert, blutet zuletzt.', 'Small and quick. Who parries first bleeds last.'], ['Gekrümmt, um Klingen abgleiten zu lassen.', 'Curved to let blades slide off.'], ['Eine Scheibe aus Mondsilber, leicht wie ein Atemzug.', 'A disc of moonsilver, light as a breath.']],
    looks: [{ c: '#8a7a5a', c2: '#a0a8b0' }, { c: '#a0a8b0', c2: '#3a3040' }, { c: '#e0e8f8', c2: '#8aa0c8', glow: '#c0d8ff' }],
  },
  tower: {
    block: 0.95, armor: 8, icon: 'ic_tower', stats: { end: 1 },
    names: [['Turmschild', 'Tower Shield'], ['Passwächter-Schild', 'Pass Warden Shield'], ['Mauer des Ordens', 'Wall of the Order']],
    descs: [['Eine Tür, die du mit dir trägst.', 'A door you carry with you.'], ['Hat einen Steinschlag überstanden. Der Träger nicht.', 'It survived a rockfall. Its bearer did not.'], ['Der Orden sagt: Hinter ihr endet die Nacht.', 'The Order says: behind it, the night ends.']],
    looks: [{ c: '#6a5040', c2: '#9aa3ad' }, { c: '#7a8088', c2: '#3a3030' }, { c: '#d8e0ec', c2: '#5a6a8a', glow: '#b0c8ff' }],
  },
  ward: {
    block: 0.55, armor: 4, icon: 'ic_ward', stats: { res: 0.05 },
    names: [['Bannschild', 'Ward Shield'], ['Siegelschild der Stillen', 'Sealed Shield of the Silent'], ['Spiegel des Zirkels', 'Mirror of the Circle']],
    descs: [['Runen am Rand fangen Zauber wie Regen.', 'Runes on the rim catch spells like rain.'], ['Die Siegel brechen nur, wenn du aufgibst.', 'The seals break only if you give up.'], ['Wirft jeden Zauber zurück, als wäre er ein Wort.', 'Throws back every spell as if it were a word.']],
    looks: [{ c: '#4a5070', c2: '#a0a8c8', glow: '#8a9aff' }, { c: '#3a3048', c2: '#c8c0e0', glow: '#a090ff' }, { c: '#d0d8f0', c2: '#5a4a8a', glow: '#e0d8ff' }],
  },
};
add({ id: 'shield_buckler_wood', slot: 'shield', kind: 'buckler', tier: 0, level: 1, price: 15, block: 0.5, armor: 2, icon: 'ic_buckler', name: ['Holzfaustschild', 'Wooden Buckler'], desc: ['Eiche mit Eisenrand. Fängt Schläge, wenn du schnell bist.', 'Oak with an iron rim. Catches blows if you are quick.'], look: { c: '#7a5a3a', c2: '#8a9098' } });
for (const k in SH) {
  const s = SH[k];
  for (let t = 1; t <= 3; t++) {
    const stats: Partial<Record<StatKey, number>> = {};
    for (const q in s.stats ?? {}) stats[q as StatKey] = (s.stats![q as StatKey] ?? 0) * t;
    add({ id: `shield_${k}_${t}`, slot: 'shield', kind: k, tier: t, level: TIER[t].lvl, price: Math.round(TIER[t].price * 0.9), block: Math.min(0.98, s.block + (t - 1) * 0.02), armor: Math.round(s.armor * [0, 1, 2.1, 3.4][t]), icon: s.icon, name: s.names[t - 1], desc: s.descs[t - 1], look: s.looks[t - 1], stats });
  }
}

// ------------------------------------------------------------------------------------------------
// Rüstung: drei Arten (schwer, mittel, leicht) × vier Plätze × drei Stufen
type ArmorSlot = 'head' | 'body' | 'hands' | 'feet';
const ASLOT: Record<ArmorSlot, number> = { body: 1, head: 0.5, hands: 0.35, feet: 0.4 };
const AW: Record<'heavy' | 'medium' | 'light', { armor: number; stats: Partial<Record<StatKey, number>> }> = {
  heavy: { armor: 14, stats: { end: 1, speed: -0.015 } },
  medium: { armor: 9, stats: { dex: 1 } },
  light: { armor: 5, stats: { wil: 1, mp: 6 } },
};
const ICONS: Record<ArmorSlot, Record<'heavy' | 'medium' | 'light', string>> = {
  head: { heavy: 'ic_helm', medium: 'ic_cap', light: 'ic_hood' },
  body: { heavy: 'ic_armor', medium: 'ic_leather', light: 'ic_robe' },
  hands: { heavy: 'ic_gauntlets', medium: 'ic_gloves', light: 'ic_wraps' },
  feet: { heavy: 'ic_greaves', medium: 'ic_boots', light: 'ic_shoes' },
};
const ANAMES: Record<ArmorSlot, Record<'heavy' | 'medium' | 'light', [Txt, Txt, Txt]>> = {
  head: {
    heavy: [['Wachthelm', 'Watch Helm'], ['Passwächter-Helm', 'Pass Warden Helm'], ['Mondstahl-Helm', 'Moonsteel Helm']],
    medium: [['Lederkappe', 'Leather Cap'], ['Rabenhaube', 'Raven Coif'], ['Wüstenturban', 'Desert Wrap']],
    light: [['Wollkapuze', 'Wool Hood'], ['Schweigekapuze', 'Hood of Silence'], ['Sternenschleier', 'Star Veil']],
  },
  body: {
    heavy: [['Kettenhemd', 'Chain Shirt'], ['Schuppenpanzer', 'Scale Armour'], ['Mondstahl-Harnisch', 'Moonsteel Cuirass']],
    medium: [['Jägerwams', 'Hunter Jerkin'], ['Wolfspelz-Mantel', 'Wolfpelt Coat'], ['Aschenseiden-Weste', 'Ashsilk Vest']],
    light: [['Novizenrobe', 'Novice Robe'], ['Archivarsrobe', 'Archivist Robe'], ['Zirkelgewand', 'Circle Vestment']],
  },
  hands: {
    heavy: [['Panzerhandschuhe', 'Plated Gauntlets'], ['Eisenfäuste', 'Iron Fists'], ['Mondstahl-Hände', 'Moonsteel Hands']],
    medium: [['Fechthandschuhe', 'Fencing Gloves'], ['Kletterhandschuhe', 'Climbing Gloves'], ['Dünenhandschuhe', 'Dune Gloves']],
    light: [['Leinenbinden', 'Linen Wraps'], ['Siegelbinden', 'Seal Wraps'], ['Sternenbinden', 'Star Wraps']],
  },
  feet: {
    heavy: [['Beinschienen', 'Greaves'], ['Frostbeinschienen', 'Frost Greaves'], ['Mondstahl-Schienen', 'Moonsteel Greaves']],
    medium: [['Moorstiefel', 'Moor Boots'], ['Bergstiefel', 'Mountain Boots'], ['Sandläufer', 'Sandrunners']],
    light: [['Sandalen', 'Sandals'], ['Filzschuhe', 'Felt Shoes'], ['Schwebeschuhe', 'Drifting Shoes']],
  },
};
const ACOL: Record<'heavy' | 'medium' | 'light', [Look, Look, Look]> = {
  heavy: [{ c: '#8a9098', c2: '#4a3a2a' }, { c: '#7a8a98', c2: '#3a3a48' }, { c: '#d0dcec', c2: '#3a3a5a', glow: '#a8c8ff' }],
  medium: [{ c: '#6a4a32', c2: '#3a2a20' }, { c: '#4a4448', c2: '#7a6a5a' }, { c: '#9a7a5a', c2: '#3a2a2a' }],
  light: [{ c: '#6a6a5a', c2: '#3a3a30' }, { c: '#3a3448', c2: '#c8b890' }, { c: '#2a2a4a', c2: '#c0c8f0', glow: '#c0c8ff' }],
};
const ADESC: Record<'heavy' | 'medium' | 'light', Txt> = {
  heavy: ['Schwer und sicher. Du wirst langsamer, aber du bleibst stehen.', 'Heavy and safe. You slow down, but you stay standing.'],
  medium: ['Leder und Fell. Gut für alle, die schneller sind als ihre Feinde.', 'Leather and fur. For those faster than their foes.'],
  light: ['Stoff, der Zauber atmen lässt.', 'Cloth that lets spells breathe.'],
};
for (const slot of ['head', 'body', 'hands', 'feet'] as ArmorSlot[]) for (const wt of ['heavy', 'medium', 'light'] as const) for (let t = 1; t <= 3; t++) {
  const stats: Partial<Record<StatKey, number>> = {};
  for (const q in AW[wt].stats) stats[q as StatKey] = (AW[wt].stats[q as StatKey] ?? 0) * (q === 'speed' ? ASLOT[slot] : t);
  add({
    id: `${slot}_${wt}_${t}`, slot, weight: wt, tier: t, level: TIER[t].lvl, price: Math.round(TIER[t].price * ASLOT[slot] * 0.8),
    armor: Math.round(AW[wt].armor * ASLOT[slot] * [0, 1, 2.1, 3.4][t]), icon: ICONS[slot][wt], name: ANAMES[slot][wt][t - 1], desc: ADESC[wt], look: ACOL[wt][t - 1], stats,
  });
}
add({ id: 'body_recruit', slot: 'body', weight: 'medium', tier: 0, level: 1, price: 12, armor: 6, icon: 'ic_leather', name: ['Rekrutenwams', 'Recruit Jerkin'], desc: ['Grau, gesteppt, mit dem Silberstern der Wacht auf der Brust.', 'Grey, quilted, with the silver star of the Watch on the chest.'], look: { c: '#5a5a62', c2: '#a8b0ba' } });
add({ id: 'feet_recruit', slot: 'feet', weight: 'medium', tier: 0, level: 1, price: 6, armor: 2, icon: 'ic_boots', name: ['Rekrutenstiefel', 'Recruit Boots'], desc: ['Neu, steif, und schon voller Hafenschlamm.', 'New, stiff, and already full of harbour mud.'], look: { c: '#4a3a2a', c2: '#2a2018' } });

// ------------------------------------------------------------------------------------------------
// Schmuck: Ringe und Amulette
const JEWEL: [string, 'ring' | 'amulet', string, Partial<Record<StatKey, number>>, [Txt, Txt, Txt], Txt][] = [
  ['ring_might', 'ring', 'ic_ring', { str: 2 }, [['Eisenring', 'Iron Ring'], ['Hirtenring', 'Shepherd Ring'], ['Titanenring', 'Titan Ring']], ['Wer ihn trägt, schlägt fester zu.', 'Who wears it strikes harder.']],
  ['ring_grace', 'ring', 'ic_ring', { dex: 2 }, [['Kupferring', 'Copper Ring'], ['Federring', 'Feather Ring'], ['Windring', 'Wind Ring']], ['Leicht am Finger, leicht im Schritt.', 'Light on the finger, light on the feet.']],
  ['ring_mind', 'ring', 'ic_ring', { wil: 2 }, [['Silberring', 'Silver Ring'], ['Siegelring', 'Signet Ring'], ['Sternenring', 'Star Ring']], ['Ein kühler Reif, der die Gedanken ordnet.', 'A cool band that sets thoughts in order.']],
  ['amulet_life', 'amulet', 'ic_amulet', { hp: 15, regen: 0.3 }, [['Knochenamulett', 'Bone Amulet'], ['Herzstein', 'Heartstone'], ['Lebensfunke', 'Lifespark']], ['Es schlägt leise mit, wenn dein Herz schlägt.', 'It beats softly along with your heart.']],
  ['amulet_mana', 'amulet', 'ic_amulet', { mp: 12, mregen: 0.3 }, [['Mondsplitter', 'Moon Splinter'], ['Archivschlüssel', 'Archive Key'], ['Zirkelauge', 'Circle Eye']], ['Ein Stück Licht, das nicht ausgehen will.', 'A piece of light that will not go out.']],
  ['amulet_fortune', 'amulet', 'ic_amulet', { gold: 0.08, xp: 0.05 }, [['Glücksmünze', 'Lucky Coin'], ['Krähenfeder', 'Crow Feather'], ['Wüstenauge', 'Desert Eye']], ['Bringt Glück. Sagt jedenfalls der Händler.', 'Brings luck. Or so the merchant says.']],
];
for (const [stem, slot, icon, st, names, desc] of JEWEL) for (let t = 1; t <= 3; t++) {
  const stats: Partial<Record<StatKey, number>> = {};
  for (const q in st) { const v = st[q as StatKey] ?? 0; stats[q as StatKey] = v < 1 ? Math.round(v * (1 + (t - 1) * 0.6) * 100) / 100 : Math.round(v * [0, 1, 2.2, 3.6][t]); }
  add({ id: `${stem}_${t}`, slot, tier: t, level: TIER[t].lvl, price: Math.round(TIER[t].price * 0.7), icon, name: names[t - 1], desc, stats, look: { c: ['#8a8a90', '#c8c8d0', '#e0d8a0'][t - 1], glow: t === 3 ? '#d0e0ff' : undefined } });
}

// ------------------------------------------------------------------------------------------------
// Tränke und Verbrauchsgüter
const P = (id: string, icon: string, price: number, name: Txt, desc: Txt, use: ItemBase['use'], look: Look): void =>
  add({ id, slot: 'potion', level: 1, price, icon, name, desc, use, look, stack: 20 });
P('potion_hp', 'ic_potion_red', 15, ['Heiltrank', 'Healing Draught'], ['Bitter und rot. Schließt Wunden zu einem Drittel.', 'Bitter and red. Closes wounds by a third.'], { hp: 0.35 }, { c: '#c8423a' });
P('potion_mp', 'ic_potion_blue', 15, ['Manatrank', 'Mana Draught'], ['Schmeckt nach Mondlicht und Metall.', 'Tastes of moonlight and metal.'], { mp: 0.4 }, { c: '#3a8fd0' });
P('potion_sta', 'ic_potion_green', 10, ['Ausdauertrank', 'Stamina Draught'], ['Kräuter aus dem Moor. Die Beine werden leicht.', 'Herbs from the moor. Your legs grow light.'], { sta: 0.6 }, { c: '#5aa04a' });
P('potion_big_hp', 'ic_potion_big', 45, ['Großer Heiltrank', 'Greater Healing Draught'], ['Die Glutgilde verlangt viel dafür, und zu Recht.', 'The Ember Guild charges plenty for it, and rightly so.'], { hp: 0.7 }, { c: '#e0402a' });
P('elixir', 'ic_elixir', 90, ['Elixier', 'Elixir'], ['Leben, Mana und Atem auf einmal. Selten und teuer.', 'Life, mana and breath at once. Rare and costly.'], { hp: 0.5, mp: 0.5, sta: 0.5 }, { c: '#e0c050', glow: '#fff0a0' });
P('antidote', 'ic_antidote', 12, ['Gegengift', 'Antidote'], ['Hilft gegen Gift und blutende Wunden.', 'Helps against poison and bleeding wounds.'], { cure: ['poison', 'bleed'] }, { c: '#8ccf3a' });
P('ash_salve', 'ic_salve', 20, ['Aschensalbe', 'Ash Salve'], ['Brennt auf der Haut, aber vertreibt Flüche und Schwäche.', 'Burns on the skin, but drives off curses and weakness.'], { cure: ['curse', 'weaken', 'blind', 'silence'] }, { c: '#a8a0a0' });
P('moon_tonic', 'ic_tonic', 60, ['Mondtonikum', 'Moon Tonic'], ['Für einige Atemzüge fließt Mondkraft durch dich.', 'For a few breaths, moon power flows through you.'], { mp: 0.25, buff: { id: 'haste', dur: 12, pow: 0.2 } }, { c: '#c0d0ff', glow: '#e0e8ff' });

// Materialien
const M = (id: string, price: number, name: Txt, desc: Txt, c: string): void =>
  add({ id, slot: 'material', level: 1, price, icon: 'ic_' + id, name, desc, look: { c }, stack: 99 });
M('ember', 6, ['Glutkern', 'Ember Core'], ['Bleibt warm, auch im Schnee. Für Feuerpfeile und Feuerzauber.', 'Stays warm even in snow. For fire arrows and enchantments.'], '#ff7a2a');
M('hide', 4, ['Tierhaut', 'Hide'], ['Zäh und gegerbt. Für Netze und Leder.', 'Tough and tanned. For nets and leather.'], '#8a6a4a');
M('bone', 3, ['Knochensplitter', 'Bone Shards'], ['Was die Ghule zurücklassen. Für Splitterpfeile.', 'What the ghouls leave behind. For splinter arrows.'], '#d8d0bc');
M('silver', 14, ['Silberbarren', 'Silver Ingot'], ['Das Metall der Wacht. Bestien fürchten es.', 'The metal of the Watch. Beasts fear it.'], '#e8eef8');
M('frostsalt', 8, ['Frostsalz', 'Frost Salt'], ['Aus den Salzminen. Kälter als Eis.', 'From the salt mines. Colder than ice.'], '#8fdcff');
M('venomsac', 7, ['Giftdrüse', 'Venom Sac'], ['Vorsichtig anfassen. Sehr vorsichtig.', 'Handle with care. Great care.'], '#8ccf3a');
M('stormglass', 10, ['Sturmglas', 'Storm Glass'], ['Glas, in dem ein Blitz schläft.', 'Glass in which lightning sleeps.'], '#d9d2ff');
M('moonglass', 30, ['Mondglas', 'Moonglass'], ['Splitter des sterbenden Mondes. Er leuchtet noch.', 'Splinters of the dying moon. It still glows.'], '#c8d8ff');
M('iron', 5, ['Eisenerz', 'Iron Ore'], ['Grob und schwer. Jede Schmiede braucht es.', 'Coarse and heavy. Every forge needs it.'], '#7a7a80');
M('ashsilk', 18, ['Aschenseide', 'Ashsilk'], ['Gewebt aus Mondasche. Der Aschenhof trägt sie.', 'Woven from moonash. The Ash Court wears it.'], '#6a6070');

// Runen zum Einsetzen beim Schmied
const R = (id: string, price: number, stats: Partial<Record<StatKey, number>>, name: Txt, desc: Txt, c: string, elem?: Elem): void =>
  add({ id, slot: 'rune', level: 1, price, icon: 'ic_rune', name, desc, stats, elem, look: { c, glow: c }, stack: 20 });
R('rune_power', 60, { dmg: 0.08 }, ['Rune der Kraft', 'Rune of Might'], ['+8 % Schaden.', '+8% damage.'], '#c8423a');
R('rune_edge', 60, { crit: 0.05 }, ['Rune der Schärfe', 'Rune of the Edge'], ['+5 % kritische Treffer.', '+5% critical hits.'], '#e0e0e0');
R('rune_life', 50, { hp: 25 }, ['Rune des Lebens', 'Rune of Life'], ['+25 Leben.', '+25 life.'], '#7ad07a');
R('rune_mana', 50, { mp: 20 }, ['Rune des Mondes', 'Rune of the Moon'], ['+20 Mana.', '+20 mana.'], '#3a8fd0');
R('rune_luck', 70, { gold: 0.1, xp: 0.05 }, ['Rune des Glücks', 'Rune of Fortune'], ['Mehr Gold und Erfahrung.', 'More gold and experience.'], '#e0c050');
R('rune_guard', 50, { armor: 6 }, ['Rune der Wehr', 'Rune of Warding'], ['+6 Rüstung.', '+6 armour.'], '#9aa3ad');
R('rune_thirst', 90, { lifesteal: 0.03 }, ['Rune des Durstes', 'Rune of Thirst'], ['Treffer geben 3 % Leben zurück.', 'Hits return 3% as life.'], '#8a2a3a');
const ER: [Elem, Txt, string][] = [
  ['fire', ['Glutrune', 'Ember Rune'], '#ff7a2a'], ['ice', ['Frostrune', 'Frost Rune'], '#8fdcff'], ['storm', ['Sturmrune', 'Storm Rune'], '#d9d2ff'], ['earth', ['Erdrune', 'Earth Rune'], '#a08050'],
  ['wind', ['Windrune', 'Wind Rune'], '#b0e0c0'], ['poison', ['Giftrune', 'Venom Rune'], '#8ccf3a'], ['light', ['Lichtrune', 'Light Rune'], '#fff0b0'], ['shadow', ['Schattenrune', 'Shadow Rune'], '#7a5aa0'],
];
for (const [e, name, c] of ER) R('rune_' + e, 55, { [e]: 0.12 }, name, ['+12 % Elementschaden dieser Art.', '+12% damage of this element.'], c, e);

// ------------------------------------------------------------------------------------------------
// Die 14 Artefakte: feste Werte, Seltenheit 4
const ART = (b: Omit<ItemBase, 'artifact' | 'tier'> & { tier?: number }): void => add({ tier: 3, ...b, artifact: true });
ART({ id: 'art_tidebreaker', slot: 'weapon', cat: 'blade', kind: 'sword', level: 10, price: 600, dmg: 20, speed: 1.05, reach: 1.05, elem: 'ice', icon: 'ic_sword', stats: { crit: 0.06, str: 3, ice: 0.15 },
  name: ['Gezeitenbrecher', 'Tidebreaker'], desc: ['Das Schwert des ersten Hafenmeisters von Grauhafen. Die Klinge ist immer feucht, und sie friert, wenn sie trifft.', 'The sword of Grauhafen\'s first harbourmaster. The blade is always damp, and it freezes where it strikes.'], look: { c: '#a8d0e0', c2: '#2a3a4a', glow: '#8fdcff' } });
ART({ id: 'art_oathkeeper', slot: 'weapon', cat: 'blade', kind: 'greatsword', level: 30, price: 2400, dmg: 62, speed: 0.82, reach: 1.2, elem: 'light', icon: 'ic_greatsword', stats: { str: 6, end: 4, light: 0.2, lifesteal: 0.03 },
  name: ['Schwurhalter', 'Oathkeeper'], desc: ['Mit dieser Klinge schwor die Silberne Wacht ihren ersten Eid. Sie wird schwerer in Händen, die lügen.', 'The Silver Watch swore its first oath on this blade. It grows heavier in hands that lie.'], look: { c: '#f0f0e0', c2: '#8a7a3a', glow: '#fff0b0' } });
ART({ id: 'art_bellrune', slot: 'weapon', cat: 'rune', kind: 'runeblade', level: 12, price: 700, dmg: 21, speed: 1, reach: 1.05, elem: 'storm', icon: 'ic_runeblade', stats: { wil: 3, storm: 0.15, mp: 15 },
  name: ['Glockenrune', 'Bellrune'], desc: ['Aus dem Klöppel der Glockenmutter geschmiedet. Jeder Zauber hallt nach.', 'Forged from the Bell Mother\'s clapper. Every spell echoes after.'], look: { c: '#c8a860', c2: '#3a2a1a', glow: '#d9d2ff' } });
ART({ id: 'art_starforged', slot: 'weapon', cat: 'rune', kind: 'scythe', level: 32, price: 2600, dmg: 60, speed: 0.85, reach: 1.3, elem: 'shadow', icon: 'ic_scythe', stats: { wil: 6, shadow: 0.2, crit: 0.05, mregen: 0.6 },
  name: ['Sternengeschmiedet', 'Starforged'], desc: ['Der Sternenschmied wollte damit den Mond ernten. Nun erntet sie für dich.', 'The Star Smith meant to reap the moon with it. Now it reaps for you.'], look: { c: '#2a2a4a', c2: '#c0c8f0', glow: '#9a7cff' } });
ART({ id: 'art_ravenbow', slot: 'weapon', cat: 'ranged', kind: 'bow', level: 20, price: 1300, dmg: 38, speed: 1.1, reach: 1.1, elem: 'wind', icon: 'ic_bow', stats: { dex: 5, crit: 0.06, wind: 0.15 },
  name: ['Rabenbogen', 'Ravenbow'], desc: ['Vael schoss damit, bevor er zum Schwarm wurde. Die Pfeile fliegen wie Vögel um Ecken.', 'Vael shot with it before he became the swarm. Its arrows fly like birds around corners.'], look: { c: '#2a2228', c2: '#c8b890', glow: '#b0e0c0' } });
ART({ id: 'art_silverstring', slot: 'weapon', cat: 'ranged', kind: 'crossbow', level: 34, price: 2800, dmg: 76, speed: 0.75, reach: 1.2, elem: 'light', icon: 'ic_crossbow', stats: { dex: 6, light: 0.2, crit: 0.08 },
  name: ['Silbersaite', 'Silverstring'], desc: ['Ihre Sehne ist ein einzelnes Haar aus Mondsilber. Kein Untoter steht danach wieder auf.', 'Its string is a single hair of moonsilver. No undead rises after.'], look: { c: '#e8eef8', c2: '#5a4a3a', glow: '#fff0b0' } });
ART({ id: 'art_abbey_door', slot: 'shield', kind: 'tower', level: 12, price: 650, block: 0.97, armor: 22, icon: 'ic_tower', stats: { end: 3, hp: 30, res: 0.05 },
  name: ['Abteitor', 'Abbey Door'], desc: ['Ein Flügel des Portals der Versunkenen Abtei. Die Gebete darauf halten noch.', 'One wing of the Sunken Abbey\'s portal. The prayers carved into it still hold.'], look: { c: '#5a4a3a', c2: '#c8a860', glow: '#ffe0a0' } });
ART({ id: 'art_shepherd_ward', slot: 'shield', kind: 'ward', level: 24, price: 1500, block: 0.65, armor: 20, icon: 'ic_ward', stats: { wil: 4, res: 0.12, parry: 0.04 },
  name: ['Hirtenwehr', 'Shepherd\'s Ward'], desc: ['Der Eisenhirte trug ihn, als er noch Hauptmann war. Er schützte seine Leute.', 'The Iron Shepherd carried it when he was still a captain. It protected his people.'], look: { c: '#7a8088', c2: '#c8c0e0', glow: '#a8c8ff' } });
ART({ id: 'art_ferry_cloak', slot: 'body', weight: 'medium', level: 8, price: 500, armor: 14, icon: 'ic_leather', stats: { dex: 3, speed: 0.05, shadow: 0.1 },
  name: ['Mantel des Fährmanns', 'Ferryman\'s Cloak'], desc: ['Nass vom Moor, das niemals trocknet. Wer ihn trägt, geht leiser.', 'Wet from a moor that never dries. Who wears it walks more quietly.'], look: { c: '#2a3a3a', c2: '#5a6a5a', glow: '#80ffd0' } });
ART({ id: 'art_silent_robe', slot: 'body', weight: 'light', level: 22, price: 1400, armor: 20, icon: 'ic_robe', stats: { wil: 5, mp: 30, mregen: 0.8, cd: 0.06 },
  name: ['Robe der Stillen', 'Robe of the Silent'], desc: ['Gewebt in hundert Jahren Schweigen. Zauber fließen ohne Hast.', 'Woven in a hundred years of silence. Spells flow without haste.'], look: { c: '#3a3448', c2: '#c8b890', glow: '#c0b0ff' } });
ART({ id: 'art_sister_ring', slot: 'ring', level: 9, price: 520, icon: 'ic_ring', stats: { wil: 2, ice: 0.12, light: 0.12, regen: 0.4 },
  name: ['Ring der Schwester', 'Sister\'s Ring'], desc: ['Mirelas Schwester trug ihn. Er ist kalt, aber er wärmt das Herz.', 'Mirela\'s sister wore it. It is cold, yet it warms the heart.'], look: { c: '#c8d8f0', glow: '#8fdcff' } });
ART({ id: 'art_moon_ring', slot: 'ring', level: 35, price: 3000, icon: 'ic_ring', stats: { str: 3, dex: 3, wil: 3, end: 3, mp: 20 },
  name: ['Mondring', 'Moon Ring'], desc: ['Ein Ring aus dem Herzen von Selume. Er pulsiert im Takt des sterbenden Mondes.', 'A ring from the heart of Selume. It pulses with the dying moon.'], look: { c: '#e0e8ff', glow: '#ffffff' } });
ART({ id: 'art_edda_medal', slot: 'amulet', level: 3, price: 300, icon: 'ic_amulet', stats: { end: 2, hp: 20, block: 0.05 },
  name: ['Eddas Medaille', 'Edda\'s Medal'], desc: ['Verliehen für zwanzig Jahre Dienst an der Mauer. Edda gibt sie nur einem, dem sie traut.', 'Awarded for twenty years of service on the wall. Edda gives it only to someone she trusts.'], look: { c: '#c8c8d0', glow: '#e0e8ff' } });
ART({ id: 'art_ilyra_locket', slot: 'amulet', level: 36, price: 3200, icon: 'ic_amulet', stats: { wil: 6, light: 0.15, shadow: 0.15, lifesteal: 0.03, res: 0.1 },
  name: ['Ilyras Medaillon', 'Ilyra\'s Locket'], desc: ['Darin ein Bild zweier Kinder unter einem ganzen Mond. Morvath und Ilyra, bevor alles begann.', 'Inside, a picture of two children beneath a whole moon. Morvath and Ilyra, before it all began.'], look: { c: '#e0d8a0', glow: '#fff0d0' } });

// ------------------------------------------------------------------------------------------------
export const ITEMS: Record<string, ItemBase> = { ...Object.fromEntries(items.map((b) => [b.id, b])), ...QUEST_ITEMS };

/** Alle Icon-Schlüssel, die Gegenstände benutzen, plus Gold und Pfeile (für den Atlas) */
export const ICON_KEYS: string[] = [...new Set([...Object.values(ITEMS).map((b) => b.icon), 'ic_gold', 'ic_arrow', 'ic_key', 'ic_letter', 'ic_relic'])].sort();

/** Startausrüstung für ein neues Spiel */
export const STARTER = {
  equip: { blade: 'blade_recruit', rune: 'rune_ashwood', ranged: 'bow_hunting', shield: 'shield_buckler_wood', body: 'body_recruit', feet: 'feet_recruit' } as Record<string, string>,
  bag: [['potion_hp', 3], ['potion_mp', 2], ['potion_sta', 1]] as [string, number][],
};

// ------------------------------------------------------------------------------------------------
// Seltenheiten
export interface RarityDef { id: 0 | 1 | 2 | 3 | 4; name: Txt; color: string; /** Form-Zeichen für Farbenblinde */ mark: string; affixes: number; mul: number; }
/** Farben aus der Okabe-Ito-Palette abgeleitet: auch bei Farbschwäche über Helligkeit und Zeichen unterscheidbar */
export const RARITIES: RarityDef[] = [
  { id: 0, name: ['Gewöhnlich', 'Common'], color: '#c8c4bc', mark: '', affixes: 0, mul: 1 },
  { id: 1, name: ['Magisch', 'Magic'], color: '#56b4e9', mark: '◇', affixes: 1, mul: 1.05 },
  { id: 2, name: ['Selten', 'Rare'], color: '#f0e442', mark: '◆', affixes: 2, mul: 1.1 },
  { id: 3, name: ['Episch', 'Epic'], color: '#cc79a7', mark: '✦', affixes: 3, mul: 1.18 },
  { id: 4, name: ['Artefakt', 'Artifact'], color: '#e69f00', mark: '★', affixes: 0, mul: 1 },
];

// ------------------------------------------------------------------------------------------------
// Zufalls-Affixe: Wert = Spanne × (1 + Stufe × scale); Präfix ODER Suffix im Namen
export interface AffixDef { stat: StatKey; min: number; max: number; scale: number; pre: Txt; suf: Txt; slots: string[]; weight: number; }
const ALL = ['weapon', 'shield', 'head', 'body', 'hands', 'feet', 'ring', 'amulet'];
const ARM = ['shield', 'head', 'body', 'hands', 'feet'];
const JEW = ['ring', 'amulet'];
export const AFFIXES: AffixDef[] = [
  { stat: 'str', min: 1, max: 2, scale: 0.12, pre: ['Kräftiger', 'Mighty'], suf: ['der Kraft', 'of Might'], slots: ALL, weight: 10 },
  { stat: 'dex', min: 1, max: 2, scale: 0.12, pre: ['Flinker', 'Nimble'], suf: ['des Geschicks', 'of Grace'], slots: ALL, weight: 10 },
  { stat: 'wil', min: 1, max: 2, scale: 0.12, pre: ['Willensstarker', 'Willful'], suf: ['des Willens', 'of Will'], slots: ALL, weight: 10 },
  { stat: 'end', min: 1, max: 2, scale: 0.12, pre: ['Zäher', 'Hardy'], suf: ['der Ausdauer', 'of Endurance'], slots: ALL, weight: 10 },
  { stat: 'hp', min: 6, max: 12, scale: 0.12, pre: ['Lebendiger', 'Vital'], suf: ['des Lebens', 'of Life'], slots: [...ARM, ...JEW], weight: 9 },
  { stat: 'mp', min: 5, max: 10, scale: 0.1, pre: ['Mondheller', 'Moonlit'], suf: ['des Mondes', 'of the Moon'], slots: [...ARM, ...JEW, 'weapon'], weight: 7 },
  { stat: 'sta', min: 5, max: 10, scale: 0.1, pre: ['Unermüdlicher', 'Tireless'], suf: ['des Atems', 'of Breath'], slots: [...ARM, ...JEW], weight: 6 },
  { stat: 'armor', min: 2, max: 5, scale: 0.12, pre: ['Gehärteter', 'Hardened'], suf: ['der Wehr', 'of Warding'], slots: ARM, weight: 9 },
  { stat: 'dmg', min: 0.03, max: 0.07, scale: 0.02, pre: ['Grausamer', 'Cruel'], suf: ['der Wut', 'of Wrath'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 8 },
  { stat: 'crit', min: 0.01, max: 0.03, scale: 0.02, pre: ['Scharfer', 'Keen'], suf: ['der Schärfe', 'of Keenness'], slots: ['weapon', 'hands', 'ring', 'head'], weight: 7 },
  { stat: 'lifesteal', min: 0.01, max: 0.02, scale: 0.01, pre: ['Durstiger', 'Thirsting'], suf: ['des Blutes', 'of Blood'], slots: ['weapon', 'ring', 'amulet'], weight: 3 },
  { stat: 'regen', min: 0.2, max: 0.5, scale: 0.05, pre: ['Heilender', 'Mending'], suf: ['der Heilung', 'of Mending'], slots: ['body', 'amulet', 'ring'], weight: 5 },
  { stat: 'mregen', min: 0.2, max: 0.5, scale: 0.05, pre: ['Sinnender', 'Pondering'], suf: ['der Einkehr', 'of Reflection'], slots: ['head', 'amulet', 'ring', 'weapon'], weight: 5 },
  { stat: 'speed', min: 0.02, max: 0.05, scale: 0.01, pre: ['Eiliger', 'Swift'], suf: ['der Eile', 'of Haste'], slots: ['feet'], weight: 6 },
  { stat: 'block', min: 0.02, max: 0.05, scale: 0.01, pre: ['Standhafter', 'Steadfast'], suf: ['des Bollwerks', 'of the Bulwark'], slots: ['shield', 'hands'], weight: 5 },
  { stat: 'parry', min: 0.01, max: 0.03, scale: 0.01, pre: ['Wachsamer', 'Watchful'], suf: ['der Parade', 'of Parrying'], slots: ['shield', 'weapon', 'hands'], weight: 4 },
  { stat: 'res', min: 0.03, max: 0.07, scale: 0.02, pre: ['Gebannter', 'Warded'], suf: ['des Banns', 'of Banishing'], slots: [...ARM, ...JEW], weight: 5 },
  { stat: 'cd', min: 0.02, max: 0.05, scale: 0.01, pre: ['Fließender', 'Flowing'], suf: ['des Flusses', 'of Flow'], slots: ['head', 'amulet', 'weapon'], weight: 3 },
  { stat: 'xp', min: 0.03, max: 0.07, scale: 0.01, pre: ['Lehrreicher', 'Teaching'], suf: ['der Lehre', 'of Learning'], slots: JEW, weight: 3 },
  { stat: 'gold', min: 0.05, max: 0.12, scale: 0.01, pre: ['Glücklicher', 'Lucky'], suf: ['des Glücks', 'of Fortune'], slots: JEW, weight: 3 },
  { stat: 'fire', min: 0.05, max: 0.1, scale: 0.02, pre: ['Glühender', 'Glowing'], suf: ['der Glut', 'of Embers'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'ice', min: 0.05, max: 0.1, scale: 0.02, pre: ['Frostiger', 'Frosted'], suf: ['des Frostes', 'of Frost'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'storm', min: 0.05, max: 0.1, scale: 0.02, pre: ['Knisternder', 'Crackling'], suf: ['des Sturms', 'of the Storm'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'earth', min: 0.05, max: 0.1, scale: 0.02, pre: ['Steinerner', 'Stony'], suf: ['der Erde', 'of the Earth'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'wind', min: 0.05, max: 0.1, scale: 0.02, pre: ['Wehender', 'Gusting'], suf: ['des Windes', 'of the Wind'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'poison', min: 0.05, max: 0.1, scale: 0.02, pre: ['Giftiger', 'Venomous'], suf: ['des Giftes', 'of Venom'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'light', min: 0.05, max: 0.1, scale: 0.02, pre: ['Lichter', 'Radiant'], suf: ['des Lichts', 'of Light'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
  { stat: 'shadow', min: 0.05, max: 0.1, scale: 0.02, pre: ['Finsterer', 'Gloomy'], suf: ['der Schatten', 'of Shadows'], slots: ['weapon', 'ring', 'amulet', 'hands'], weight: 3 },
];
/** Prozent-Werte (Anzeige als %) */
export const PCT_STATS: ReadonlySet<StatKey> = new Set<StatKey>(['dmg', 'crit', 'lifesteal', 'speed', 'block', 'res', 'cd', 'xp', 'gold', 'fire', 'ice', 'storm', 'earth', 'wind', 'poison', 'light', 'shadow']);
/** parry wird in Sekunden angezeigt (Fenster), regen/mregen je Sekunde */
