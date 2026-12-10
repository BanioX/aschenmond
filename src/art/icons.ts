/**
 * Icons (24×24) für Gegenstände, Kategorien, Elemente, Gestalten, Beschwörungen, Munition, Schilde,
 * Zustände, Befehle, Ringmenü und Dialog-Töne. Pixel-Art mit dunkler Kontur und Licht von oben links.
 * Zeichen sind in 24er-Koordinaten entworfen (Pen), damit sie auch verkleinert in Abzeichen passen.
 */
import { Pix, artRng, type Reg } from './pix';
import { C } from './palette';
import { Diag, Pen } from './pen';

const S = 24;
type Draw = (p: Pen) => void;

/** Abschluss: Licht/Schatten an Kanten, Kontur */
function fin(g: Pix): void { g.shade(); g.outline(C.ink); }

// ------------------------------------------------------------------------------------------------
// Bausteine
const steelBlade = { base: C.steelL, edge: C.silver, dark: C.steel };

function sword(p: Pen, o: { len?: number; w?: number; blade?: number; edge?: number; glow?: number; guard?: number; grip?: number } = {}): void {
  const d = new Diag(p, 3.2, 20.8);
  const len = o.len ?? 23, w = o.w ?? 3.2;
  d.seg(0.5, 4.6, 2.2, 2.2, o.grip ?? C.leather);
  d.ball(0.6, 1.7, C.gold);
  d.cross(5.2, 8.5, 2.1, o.guard ?? C.gold);
  d.seg(6, len - 2.5, w, w * 0.85, o.blade ?? steelBlade.base);
  d.seg(len - 2.6, len, w * 0.85, 0.2, o.blade ?? steelBlade.base);
  d.seg(6.5, len - 3, 0.8, 0.8, o.edge ?? steelBlade.edge);
  if (o.glow !== undefined) for (let t = 8; t < len - 4; t += 3.2) d.px(t, 0.3, o.glow);
}
function haft(d: Diag, t0: number, t1: number, w = 2, c: number = C.wood): void { d.seg(t0, t1, w, w, c); d.seg(t0 + 0.5, t1 - 0.5, 0.6, 0.6, C.leatherL); }
function flask(p: Pen, cx: number, body: number, liquid: number, o: { r?: number; tall?: boolean } = {}): void {
  if (o.tall) {
    p.poly([cx - 4, 21.5, cx + 4, 21.5, cx + 4.5, 11, cx + 1.6, 7.5, cx - 1.6, 7.5, cx - 4.5, 11], body);
    p.poly([cx - 3.2, 20.8, cx + 3.2, 20.8, cx + 3.6, 12.5, cx - 3.6, 12.5], liquid);
    p.rect(cx - 1.6, 4, 3.2, 4, body); p.rect(cx - 2, 2, 4, 2.4, C.woodL);
    p.line(cx - 2.6, 12, cx - 2.6, 19, C.light);
    return;
  }
  const r = o.r ?? 6.5, cy = 22 - r, level = cy - r * 0.2;
  // Bauch aus Glas: Rand in Glasfarbe, darin Flüssigkeit bis zum Pegel, darüber dunkles Glas
  p.fill((x, y) => { const d = Math.hypot(x - cx, y - cy); return d > r ? -1 : d > r - 1.1 ? body : y > level ? liquid : C.slate; });
  p.rect(cx - 1.6, cy - r - 3, 3.2, 3.6, body);
  p.rect(cx - 2.1, cy - r - 5, 4.2, 2.4, C.woodL);
  p.rect(cx - r * 0.55, level + 1.2, 1.4, 1.4, C.light);
  p.px(cx + r * 0.35, cy - r * 0.45, C.ashL);
}

// ------------------------------------------------------------------------------------------------
// Gegenstände
const ITEM: Record<string, Draw> = {
  sword: (p) => sword(p),
  greatsword: (p) => { const d = new Diag(p, 2.6, 21.4); d.seg(0.4, 5.5, 2.4, 2.4, C.wood); d.ball(0.4, 1.8, C.steelL); d.cross(6, 11, 2.2, C.steelL); d.seg(7, 25, 4.4, 3.6, C.steelL); d.seg(24.9, 27.4, 3.6, 0.3, C.steelL); d.seg(7.5, 24, 0.9, 0.9, C.silver); d.seg(7.5, 12, 1, 1, C.steel); },
  dagger: (p) => { const d = new Diag(p, 4.5, 19.5); d.seg(0, 5.5, 2.6, 2.6, C.wood); d.ball(0, 1.8, C.bronze); d.cross(6, 7.5, 2, C.bronze); d.seg(6.6, 15, 3.6, 2, C.steelL); d.seg(15, 18, 2, 0.2, C.steelL); d.seg(7, 14.5, 0.8, 0.5, C.silver); },
  runeblade: (p) => sword(p, { blade: C.violet, edge: C.lilac, glow: C.ice, guard: C.steel, grip: C.shadowM }),
  axe: (p) => { const d = new Diag(p, 3.5, 21); haft(d, 0, 21); d.poly([14, -0.6, 11.5, -6.5, 15, -8.5, 21, -7.5, 20.5, -0.6], C.steelL); d.poly([20.5, -7.6, 21.6, -7.3, 21.3, -0.6, 20.3, -0.6], C.silver); d.seg(15, 21.5, 2.6, 2.6, C.steel); },
  mace: (p) => { const d = new Diag(p, 3.5, 21); haft(d, 0, 15); d.cross(3, 3.6, 1.6, C.steel); d.ball(18, 4.6, C.steel); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.poly([18 + Math.cos(a) * 3.5, Math.sin(a) * 3.5, 18 + Math.cos(a) * 6.5, Math.sin(a) * 6.5, 18 + Math.cos(a + 0.5) * 3.5, Math.sin(a + 0.5) * 3.5], C.steelL); } d.ball(16.8, 1.4, C.steelL, -1.2); },
  spear: (p) => { const d = new Diag(p, 1.8, 22.2); haft(d, 0, 22, 1.8); d.seg(5, 6.5, 2.6, 2.6, C.blood); d.poly([21, -2.4, 25.5, -1.5, 28.6, 0, 25.5, 1.5, 21, 2.4, 22.5, 0], C.steelL); d.seg(22.5, 27.5, 0.6, 0.3, C.silver); },
  staff: (p) => { const d = new Diag(p, 3, 21.5); d.seg(0, 19.5, 2.2, 2.4, C.wood); d.seg(4, 6, 2.8, 2.8, C.woodL); d.seg(12, 13.5, 2.8, 2.8, C.woodL); d.poly([17, -3.4, 21, -4.2, 24, 0, 21, 4.2, 17, 3.4, 19, 0], C.bronze); d.ball(21.6, 3, C.moonL); d.ball(21, 1.2, C.ice, -0.8); },
  scythe: (p) => { p.seg(5, 22.5, 15.5, 3, 2.2, 2.2, C.wood); p.seg(9, 15, 11, 11.4, 2.8, 2.8, C.woodL); p.fill((x, y) => { const a = Math.hypot(x - 13, y - 15.5), b = Math.hypot(x - 12, y - 19.5); return a < 13 && b > 13.2 && x < 16.5 && x > 1 ? (a > 11.4 ? C.silver : C.steelL) : -1; }); p.circ(15.2, 3.6, 1.6, C.steel); },
  wand: (p) => { const d = new Diag(p, 6, 18); d.seg(0, 12, 1.8, 1.4, C.woodD); d.seg(0, 3, 2.2, 2.2, C.gold); d.ball(13.6, 2.6, C.violetL); d.ball(13, 1, C.lilac, -0.6); },
  bow: (p) => { p.arc(2, 12, 13.5, -62, 62, 3, C.wood); p.arc(2, 12, 13.5, -45, 45, 1, C.woodL); p.rect(14, 10, 2.8, 4, C.leather); p.line(8.2, 0.5, 8.2, 23.5, C.pale); },
  crossbow: (p) => { const d = new Diag(p, 4, 20); d.seg(0, 17, 3.2, 2.6, C.wood); d.seg(8, 20, 1.2, 1.2, C.woodL); d.poly([19.5, -1.6, 22, 0, 19.5, 1.6], C.steelL); const a = d.at(15.5, 0), l = d.at(12.5, -9), r = d.at(12.5, 9); p.seg(a[0], a[1], l[0], l[1], 2.6, 1.6, C.steel); p.seg(a[0], a[1], r[0], r[1], 2.6, 1.6, C.steel); const n = d.at(8, 0); p.line(l[0], l[1], n[0], n[1], C.pale); p.line(r[0], r[1], n[0], n[1], C.pale); d.poly([3, 1.4, 5, 1.4, 4.4, 3.6], C.steelM); d.ball(15.5, 1.3, C.steelL); },
  buckler: (p) => { p.circ(12, 12, 10, C.wood); p.ring(12, 12, 9.5, C.steel, 1.6); p.circ(12, 12, 3.2, C.steelL); p.px(11, 10.5, C.silver); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.px(12 + Math.cos(a) * 7.8, 12 + Math.sin(a) * 7.8, C.steelL); } },
  tower: (p) => { p.poly([3.5, 2, 20.5, 2, 20.5, 15, 12, 22.5, 3.5, 15], C.steelM); p.poly([5, 3.5, 19, 3.5, 19, 14.5, 12, 20.8, 5, 14.5], C.blood); p.rect(10.6, 3.5, 2.8, 16.5, C.steel); p.rect(5, 8.2, 14, 2.6, C.steel); p.circ(12, 9.5, 1.8, C.gold); },
  ward: (p) => { const pts: number[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; pts.push(12 + Math.cos(a) * 10.5, 12 + Math.sin(a) * 11); } p.poly(pts, C.moonM); const q: number[] = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; q.push(12 + Math.cos(a) * 8.6, 12 + Math.sin(a) * 9); } p.poly(q, C.moonD); p.ring(12, 12, 4.6, C.moonL, 1); p.line(12, 6, 12, 18, C.ice); p.line(8, 9, 16, 15, C.ice); },
  helm: (p) => { p.poly([4, 21, 4, 11, 6, 6, 10, 3.2, 14, 3.2, 18, 6, 20, 11, 20, 21, 15, 21, 15, 15, 9, 15, 9, 21], C.steel); p.rect(6, 11, 12, 2, C.steelD); p.rect(11.2, 3.6, 1.6, 11, C.steelL); p.rect(6.5, 16, 2, 4, C.steelM); p.rect(15.5, 16, 2, 4, C.steelM); },
  cap: (p) => { p.ell(12, 13, 9, 7, C.leather); p.rect(2.6, 13, 18.8, 6, 0); p.rect(3, 13, 18, 3, C.leatherL); p.rect(3, 15.5, 18, 2, C.wood); p.line(12, 6, 12, 13, C.woodD); },
  hood: (p) => { p.poly([12, 2, 18, 6, 20.5, 14, 19, 21.5, 5, 21.5, 3.5, 14, 6, 6], C.mossM); p.poly([12, 7, 16.5, 11, 16.5, 21.5, 7.5, 21.5, 7.5, 11], C.night); p.line(12, 2.5, 18.5, 7, C.moss); },
  armor: (p) => { p.poly([6, 3, 10, 5, 14, 5, 18, 3, 22, 7, 20, 11, 18, 10, 18, 21, 6, 21, 6, 10, 4, 11, 2, 7], C.steel); p.poly([8, 7, 16, 7, 16.5, 14, 12, 17, 7.5, 14], C.steelL); p.rect(6, 17.5, 12, 1.6, C.steelD); p.circ(12, 11, 1.6, C.gold); },
  leather: (p) => { p.poly([6, 3, 10, 5.5, 14, 5.5, 18, 3, 21.5, 7, 19.5, 11, 18, 10.5, 18, 21, 6, 21, 6, 10.5, 4.5, 11, 2.5, 7], C.leather); p.line(12, 6, 12, 20, C.woodD); for (let y = 8; y < 20; y += 3) { p.px(10.5, y, C.goldL); p.px(13, y, C.goldL); } p.rect(6, 15.5, 12, 2, C.wood); p.rect(11, 15.5, 2, 2, C.gold); },
  robe: (p) => { p.poly([8, 2.5, 16, 2.5, 18, 7, 19, 13, 21.5, 22, 2.5, 22, 5, 13, 6, 7], C.shadowM); p.poly([10.5, 2.5, 13.5, 2.5, 13, 22, 11, 22], C.violet); p.rect(5.5, 11, 13, 1.8, C.gold); p.line(4, 21, 20, 21, C.goldL); },
  wraps: (p) => { p.poly([6, 4, 16, 4, 17, 12, 20.5, 14, 20.5, 19, 15, 21, 6, 21], C.parch); for (let y = 6; y < 20; y += 2.5) p.line(6, y, 17, y + 1.2, C.woodL); p.rect(6, 3, 10, 2, C.leather); },
  gloves: (p) => { p.poly([6, 21, 6, 10, 7, 4, 9, 4, 9.5, 9, 10.5, 3, 12.5, 3, 13, 9, 14, 4, 16, 4, 16, 10, 19, 8, 20.5, 9.5, 17, 16, 17, 21], C.leather); p.rect(5.5, 17, 12, 3.5, C.wood); p.line(9.5, 9, 9.5, 14, C.woodD); p.line(13, 9, 13, 14, C.woodD); },
  gauntlets: (p) => { p.poly([6, 21, 6, 10, 7, 4, 9, 4, 9.5, 9, 10.5, 3, 12.5, 3, 13, 9, 14, 4, 16, 4, 16, 10, 19, 8, 20.5, 9.5, 17, 16, 17, 21], C.steel); p.rect(5, 16.5, 13, 4.5, C.steelL); p.line(6, 18.5, 17, 18.5, C.steelD); for (const x of [8, 11, 15]) p.line(x, 6, x, 9, C.steelD); },
  boots: (p) => { p.poly([6, 3, 13, 3, 13, 15, 20.5, 17, 21, 21.5, 5, 21.5, 5.5, 14], C.leather); p.rect(5.5, 3, 7.5, 3, C.wood); p.rect(5, 19.5, 16, 2, C.woodD); p.line(7, 9, 12, 9, C.woodD); },
  shoes: (p) => { p.poly([5, 11, 12, 11, 13, 14, 20, 15.5, 21, 20, 4, 20], C.leather); p.rect(4, 18.5, 17, 1.6, C.woodD); p.line(7, 13, 11, 13, C.woodL); },
  greaves: (p) => { p.poly([7, 2.5, 15, 2.5, 15.5, 11, 14, 17, 15, 21.5, 7, 21.5, 7.5, 17, 6.5, 11], C.steel); p.ell(11, 10, 3.2, 2.6, C.steelL); p.rect(7, 18, 8, 1.4, C.steelD); },
  ring: (p) => { p.ring(12, 14, 7, C.gold, 2.4); p.circ(12, 6.5, 3.6, C.gold); p.circ(12, 6.5, 2.4, C.red); p.px(11, 5.5, C.flame); },
  amulet: (p) => { p.arc(12, 5, 8, 10, 170, 1, C.gold); for (let a = 20; a < 170; a += 22) { const r = (a * Math.PI) / 180; p.px(12 + Math.cos(r) * 8, 5 + Math.sin(r) * 8, C.goldL); } p.poly([12, 12, 17, 16, 12, 22.5, 7, 16], C.gold); p.poly([12, 14, 15, 16.5, 12, 20, 9, 16.5], C.moon); p.px(11, 15.5, C.ice); },
  potion_red: (p) => flask(p, 12, C.pale, C.red),
  potion_blue: (p) => flask(p, 12, C.pale, C.moon),
  potion_green: (p) => flask(p, 12, C.pale, C.moss),
  potion_big: (p) => flask(p, 12, C.pale, C.red, { r: 8.5 }),
  elixir: (p) => { flask(p, 12, C.pale, C.goldL, { tall: true }); p.rect(9, 12.5, 6, 1, C.gold); p.px(10, 15, C.light); },
  tonic: (p) => { p.poly([9.5, 21.5, 14.5, 21.5, 14.5, 9, 13, 7, 11, 7, 9.5, 9], C.pale); p.rect(10.3, 11.5, 3.4, 9.4, C.moonL); p.rect(10, 4, 4, 3.4, C.steel); p.ring(16.5, 7.5, 2.6, C.ice, 1); },
  antidote: (p) => { flask(p, 11, C.pale, C.venom); p.poly([16, 4, 21.5, 2.5, 20, 8, 15.5, 8.5], C.moss); p.line(15.5, 8.5, 20.5, 3, C.mossM); },
  salve: (p) => { p.ell(12, 18, 8.5, 4, C.bone); p.rect(3.5, 11, 17, 7, C.bone); p.ell(12, 11, 8.5, 3.4, C.ash); p.ell(12, 11, 6.5, 2.2, C.pale); p.rect(3.5, 14, 17, 1.4, C.wine); },
  ember: (p) => { p.poly([4, 18, 7, 9, 13, 5.5, 19, 9, 21, 17, 14, 21, 8, 21], C.wineD); p.poly([7, 16, 9, 10.5, 13, 8, 17, 11, 18.5, 16, 13.5, 18.5], C.ember); p.poly([10, 15, 12, 11, 15, 12.5, 15, 16], C.orange); p.px(12.5, 13, C.flame); },
  hide: (p) => { p.poly([3, 6, 8, 4, 12, 6, 16, 4, 21, 6, 19, 12, 21.5, 19, 15, 18, 12, 21, 9, 18, 2.5, 19, 5, 12], C.leatherL); p.poly([7, 8, 12, 9, 17, 8, 16, 15, 12, 17, 8, 15], C.leather); for (let i = 0; i < 6; i++) p.px(6 + i * 2.4, 10 + (i % 2) * 3, C.woodL); },
  bone: (p) => { const d = new Diag(p, 5, 19); d.seg(1.5, 17, 2.8, 2.8, C.bone); d.ball(0.5, 2.2, C.bone, -1.4); d.ball(0.5, 2.2, C.bone, 1.4); d.ball(18, 2.2, C.bone, -1.4); d.ball(18, 2.2, C.bone, 1.4); },
  silver: (p) => { p.poly([3, 17, 7, 9, 21, 9, 17.5, 17], C.steelL); p.poly([7, 9, 9, 6, 22.5, 6, 21, 9], C.silver); p.poly([17.5, 17, 21, 9, 22.5, 6, 22, 13, 19, 17.5], C.steel); p.line(9, 13, 15, 13, C.silver); },
  iron: (p) => { p.poly([3, 17, 7, 9, 21, 9, 17.5, 17], C.steelM); p.poly([7, 9, 9, 6, 22.5, 6, 21, 9], C.steel); p.poly([17.5, 17, 21, 9, 22.5, 6, 22, 13, 19, 17.5], C.steelD); p.px(10, 12, C.ember); },
  frostsalt: (p) => { p.poly([5, 21, 6.5, 12, 9, 8, 11, 12, 11, 21], C.moonL); p.poly([10, 21, 11.5, 7, 14, 2.5, 16.5, 7, 17, 21], C.ice); p.poly([15.5, 21, 17, 13, 19.5, 10.5, 20.5, 14, 20, 21], C.moonL); p.line(14, 4, 14, 20, C.light); },
  venomsac: (p) => { p.ell(12, 14, 8, 7.5, C.venom); p.ell(10, 12, 3.5, 3, C.venomL); p.poly([10.5, 7.5, 13.5, 7.5, 14, 3.5, 10, 3.5], C.mossM); p.px(15, 17, C.mossM); p.px(8, 17, C.moss); },
  stormglass: (p) => { p.poly([12, 1.5, 18.5, 8, 16, 21.5, 8, 21.5, 5.5, 8], C.violet); p.poly([12, 3, 15, 8, 12, 20, 9, 8], C.violetL); p.poly([13, 6, 10, 12, 12.5, 12, 10.5, 18, 15, 10.5, 12.5, 10.5, 14.5, 6], C.light); },
  moonglass: (p) => { p.poly([6, 20, 4.5, 11, 9, 3, 16, 5, 20, 12, 17, 20.5], C.pale); p.poly([8, 18, 7, 11, 10, 5.5, 15, 7, 17.5, 12, 15.5, 18], C.ice); p.line(10, 6, 14, 16, C.light); p.line(14, 7, 9, 14, C.moonL); },
  ashsilk: (p) => { p.ell(7, 12, 4, 8, C.ash); p.rect(7, 4, 12, 16, C.ash); p.ell(19, 12, 3.6, 8, C.ashL); p.ell(19, 12, 1.6, 3.6, C.smoke); for (let x = 9; x < 17; x += 3) p.line(x, 5, x, 19, C.pale); p.poly([3, 18, 9, 18, 6, 22.5], C.ash); },
  rune: (p) => { p.poly([5, 3, 19, 2, 20.5, 20, 12, 22, 3.5, 19.5], C.ash); p.poly([7, 5, 17, 4.5, 18, 18, 12, 19.5, 6, 17.5], C.ashL); p.line(12, 7, 12, 17, C.moonL); p.line(12, 9, 9, 12, C.moonL); p.line(12, 9, 15, 12, C.moonL); p.line(9, 15, 15, 15, C.moonL); },
  relic: (p) => { p.poly([12, 2, 15, 7, 15, 12, 19, 12, 19, 15, 15, 15, 15, 21.5, 9, 21.5, 9, 15, 5, 15, 5, 12, 9, 12, 9, 7], C.gold); p.circ(12, 13.5, 2.4, C.moonL); p.px(11, 6, C.goldH); },
  key: (p) => { p.ring(7, 8, 4.5, C.bronze, 2.2); const d = new Diag(p, 10, 11, 45); d.seg(0, 15, 2.4, 2.4, C.bronze); d.poly([9, 1.2, 9, 5, 11, 5, 11, 1.2], C.bronze); d.poly([12.5, 1.2, 12.5, 4, 14.5, 4, 14.5, 1.2], C.bronze); },
  letter: (p) => { p.rect(3, 6, 18, 13, C.parch); p.poly([3, 6, 12, 13, 21, 6], C.woodL); p.line(3, 6, 12, 13, C.wood); p.line(21, 6, 12, 13, C.wood); p.circ(12, 13.5, 2.6, C.blood); p.px(11, 12.5, C.red); },
  gold: (p) => { for (const [x, y] of [[8, 17], [15, 17], [11.5, 13], [8, 9.5], [15.5, 10]] as [number, number][]) { p.ell(x, y, 5, 3.2, C.gold); p.ell(x, y - 0.6, 3.8, 2, C.goldL); p.px(x - 1, y - 1, C.goldH); } },
  arrow: (p) => { const d = new Diag(p, 3.5, 20.5); d.seg(0, 20, 1.4, 1.4, C.woodL); d.poly([0, 0, 4, 0, 1, -2.8, -1, -2.8], C.bone); d.poly([0, 0, 4, 0, 1, 2.8, -1, 2.8], C.pale); d.poly([18.5, -2.4, 23.5, 0, 18.5, 2.4, 19.5, 0], C.steelL); },
};
// Quest-Gegenstände (Schlüssel aus src/data/story/questitems.ts)
const QUEST: Record<string, Draw> = {
  q_lantern: (p) => { p.ring(12, 4, 3, C.steel, 1); p.poly([6.5, 7, 17.5, 7, 16, 9, 8, 9], C.steel); p.rect(7, 9, 10, 10, C.slate); p.rect(8, 9, 1.4, 10, C.steelM); p.rect(14.6, 9, 1.4, 10, C.steelM); p.ell(12, 14.5, 2.4, 3.6, C.ember); p.ell(12, 15.2, 1.2, 2, C.flame); p.rect(5.5, 19, 13, 2.6, C.steel); },
  q_ring: (p) => { p.ring(12, 13, 8, C.steelM, 3); p.ring(12, 13, 8, C.steel, 1); p.line(10, 4.5, 10, 7, C.ashL); p.line(10, 7, 12, 7, C.ashL); },
  q_salve: (p) => { ITEM.salve(p); p.ell(12, 11, 6.5, 2.2, C.moonL); p.px(10, 10.5, C.light); p.rect(3.5, 14, 17, 1.4, C.moonM); },
  q_thorn: (p) => { p.ring(12, 12, 8.5, C.smoke, 2.6); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, ox = Math.cos(a), oy = Math.sin(a), tx = -oy, ty = ox, out = i % 2 ? 3.8 : -3.2; const bx = 12 + ox * 8.2, by = 12 + oy * 8.2; p.poly([bx - tx * 1.3, by - ty * 1.3, bx + ox * out + tx * 1.8, by + oy * out + ty * 1.8, bx + tx * 1.3, by + ty * 1.3], C.slate); } p.rect(16.5, 4, 3, 3, C.parch); p.line(16, 3, 20, 7, C.woodL); },
  q_page: (p) => { p.poly([5, 3, 16, 3, 20, 7, 20, 21.5, 5, 21.5], C.parch); p.poly([16, 3, 20, 7, 16, 7], C.woodL); for (let y = 9; y < 20; y += 2.5) p.line(7.5, y, y > 16 ? 13 : 17.5, y, C.wood); p.ell(15, 17, 2.6, 2, C.pale); p.ell(8, 6, 1.6, 1.2, C.pale); p.rect(7.5, 5, 5, 2, C.blood); },
  q_wisps: (p) => { QUEST.q_lantern(p); p.rect(8, 10, 8, 8.5, C.moonD); p.circ(10.5, 12.5, 1.4, C.moonL); p.circ(13.8, 14.5, 1.6, C.ice); p.circ(10.8, 16.6, 1.1, C.moon); p.circ(14, 11.4, 0.9, C.moonL); },
};
/** Waffen-Kurzform: Icon-Schlüssel ohne ic_ */
function itemDraw(k: string): Draw | undefined { return ITEM[k]; }

// ------------------------------------------------------------------------------------------------
// Element-Zeichen (24er-Raum, auch verkleinert nutzbar)
const ELEM: Record<string, Draw> = {
  wind: (p) => { p.seg(2.5, 8, 15, 8, 2.2, 2.2, C.venomL); p.arc(15, 5, 3, 90, -160, 2.2, C.venomL); p.seg(5, 13.5, 18.5, 13.5, 2.2, 2.2, C.venom); p.arc(18.5, 10.5, 3, 90, -160, 2.2, C.venom); p.seg(2.5, 19, 12, 19, 2.2, 2.2, C.moss); p.arc(12, 16, 3, 90, -160, 2.2, C.moss); },
  fire: (p) => { p.poly([12, 1.5, 16, 7, 19, 5.5, 19.5, 13, 17.5, 19.5, 12, 22.5, 6.5, 19.5, 4.5, 13, 6, 8, 8.5, 10, 9.5, 5], C.ember); p.poly([12, 8, 15, 12.5, 15.5, 17, 12, 20.5, 8.5, 17, 9.5, 12.5, 11, 13.5], C.orange); p.poly([12, 13, 13.8, 16, 12, 19, 10.2, 16], C.flame); },
  ice: (p) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; const dx = Math.cos(a) * 10, dy = Math.sin(a) * 10; p.seg(12 - dx, 12 - dy, 12 + dx, 12 + dy, 2.4, 2.4, C.moonL); for (const s of [-1, 1]) { const bx = 12 + dx * 0.6 * s, by = 12 + dy * 0.6 * s, na = a + Math.PI / 2; for (const t of [-1, 1]) p.seg(bx, by, bx + (Math.cos(na) * t * 3 + dx * 0.3 * s), by + (Math.sin(na) * t * 3 + dy * 0.3 * s), 1.4, 1, C.ice); } } p.circ(12, 12, 2.2, C.light); },
  storm: (p) => { p.poly([14.5, 1.5, 6, 13, 11, 13, 8, 22.5, 18.5, 9.5, 13, 9.5, 16.5, 1.5], C.violetL); p.poly([14, 4, 9, 11.5, 13, 11.5, 11, 17.5, 15.5, 11, 11.5, 11, 14.5, 4], C.lilac); },
  earth: (p) => { p.poly([3, 20, 5, 12, 9, 7, 14, 6, 19, 9, 21.5, 15, 20, 20.5], C.leather); p.poly([6, 13, 9.5, 9, 14, 8.5, 12, 13, 8, 15], C.leatherL); p.line(14, 9, 12, 15, C.woodD); p.line(12, 15, 17, 18, C.woodD); p.poly([3, 20.5, 21, 20.5, 21, 22, 3, 22], C.moss); },
  poison: (p) => { p.poly([12, 2, 18, 12, 18.5, 16, 16, 20, 12, 21.5, 8, 20, 5.5, 16, 6, 12], C.venom); p.ell(10, 15, 2.2, 3, C.venomL); p.circ(17.5, 5, 2, C.moss); p.circ(20, 9, 1.2, C.venom); },
  light: (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.seg(12 + Math.cos(a) * 6, 12 + Math.sin(a) * 6, 12 + Math.cos(a) * (i % 2 ? 9 : 11), 12 + Math.sin(a) * (i % 2 ? 9 : 11), 2.2, 0.8, C.goldL); } p.circ(12, 12, 5.5, C.goldH); p.circ(11, 11, 3, C.light); },
  shadow: (p) => { p.circ(12, 12, 10, C.shadowM); p.circ(15.5, 9.5, 8.5, 0); p.circ(12, 12, 10, 0); p.poly([12, 2, 7, 5, 3.5, 10, 3.5, 15, 7, 20, 12, 22, 17, 20.5, 20.5, 17, 15, 18, 10, 16, 8, 12, 9, 7], C.shadowM); p.poly([11, 5, 7.5, 8, 6, 12, 7.5, 16.5, 11, 19, 9, 14, 8.5, 10], C.violet); p.circ(16, 8, 1.4, C.lilac); },
};

// ------------------------------------------------------------------------------------------------
// Gestalten, Beschwörungen, Befehle, Allgemeines
const MISC: Record<string, Draw> = {
  form_wolf: (p) => { p.poly([4, 4, 9, 9, 15, 9, 20, 4, 20, 12, 17, 18, 13, 22, 11, 22, 7, 18, 4, 12], C.ash); p.poly([5.5, 6, 8, 9, 6, 11], C.smoke); p.poly([18.5, 6, 16, 9, 18, 11], C.smoke); p.poly([9, 18, 12, 16, 15, 18, 13, 22, 11, 22], C.pale); p.rect(8, 12, 2.4, 1.6, C.flame); p.rect(13.6, 12, 2.4, 1.6, C.flame); p.rect(11, 18.5, 2, 1.5, C.ink); },
  form_crow: (p) => { p.poly([2, 12, 8, 9, 12, 5, 16, 5, 18.5, 7, 22.5, 8.5, 18.5, 10, 17, 13, 21, 19, 13, 16, 9, 21, 9, 15], C.shadowM); p.poly([18.5, 7, 22.5, 8.5, 18.5, 10], C.gold); p.px(16, 7, C.red); p.line(4, 12, 11, 12, C.violet); },
  form_golem: (p) => { p.poly([5, 4, 19, 4, 21, 9, 20, 21, 4, 21, 3, 9], C.ash); p.poly([5, 4, 19, 4, 18, 7, 6, 7], C.ashL); p.rect(7, 10, 3.5, 2.5, C.ember); p.rect(13.5, 10, 3.5, 2.5, C.ember); p.rect(8, 16, 8, 2, C.slate); p.line(12, 4, 10, 9, C.slate); p.px(5, 14, C.moss); p.px(18, 17, C.moss); },
  form_spirit: (p) => { p.poly([12, 2, 17, 4, 19.5, 10, 19.5, 18, 21.5, 22, 17, 20, 14, 22.5, 11, 20, 8, 22.5, 5.5, 19.5, 2.5, 21.5, 4.5, 16, 4.5, 10, 7, 4], C.moonL); p.poly([7, 6, 11, 4, 10, 12, 7, 14], C.ice); p.ell(9.5, 10, 1.6, 2.4, C.moonD); p.ell(14.5, 10, 1.6, 2.4, C.moonD); p.ell(12, 15.5, 1.6, 1.8, C.moonD); },
  sum_boneguard: (p) => { p.poly([6, 5, 9, 2.5, 15, 2.5, 18, 5, 18, 11, 16, 13, 8, 13, 6, 11], C.bone); p.ell(9.5, 7.5, 2, 2.2, C.ink); p.ell(14.5, 7.5, 2, 2.2, C.ink); p.px(9.5, 7.5, C.moonL); p.px(14.5, 7.5, C.moonL); p.rect(9, 13, 6, 2.4, C.pale); for (const x of [10, 12, 14]) p.px(x, 14, C.ink); p.poly([3, 14, 9, 16, 9, 22, 6, 23, 3, 21], C.steel); p.poly([21, 14, 15, 16, 15, 22, 18, 23, 21, 21], C.steel); },
  sum_wisp: (p) => { p.circ(12, 11, 6, C.moonL); p.circ(11, 10, 3.4, C.light); p.poly([8, 15, 12, 22.5, 16, 15], C.moon); p.circ(5, 5, 1.3, C.ice); p.circ(19.5, 6, 1, C.ice); p.circ(18, 18.5, 1, C.moonL); },
  sum_ward: (p) => { p.ell(12, 16, 10.5, 5.5, C.goldL); p.ell(12, 16, 8.5, 4, 0); p.ell(12, 16, 6.5, 3, C.gold); p.ell(12, 16, 5, 2, 0); p.seg(12, 3, 12, 15, 2.2, 2.2, C.goldL); p.poly([8, 6, 12, 3, 16, 6, 12, 9], C.goldH); },
  sum_thorns: (p) => { p.seg(5, 22, 9, 8, 2.4, 1.4, C.moss); p.seg(12, 22, 13, 4, 2.6, 1.2, C.mossM); p.seg(19, 22, 16, 9, 2.4, 1.4, C.moss); for (const [x, y, s] of [[7.5, 14, -1], [10.5, 11, 1], [13, 15, 1], [12.5, 8, -1], [17, 13, 1], [7, 18, 1]] as [number, number, number][]) p.poly([x, y, x + s * 3.5, y - 1.2, x, y + 1.6], C.venomL); },
  sum_mirror: (p) => { p.ell(12, 10.5, 7, 8.5, C.steel); p.ell(12, 10.5, 5.4, 6.9, C.moonL); p.poly([8.5, 7, 11, 4.6, 10, 9, 8, 12], C.ice); p.rect(10.5, 18.5, 3, 3.4, C.steel); p.rect(7.5, 21, 9, 1.6, C.steelM); },
  sum_gravehand: (p) => { p.ell(12, 20, 10, 3, C.shadowM); p.poly([7, 20, 7, 11, 8.5, 6, 10, 6, 10.5, 11, 11, 4, 12.8, 4, 13, 11, 14, 5, 15.6, 5, 15.6, 12, 18, 9, 19, 10.5, 16.5, 16, 16.5, 20], C.bone); p.line(9, 14, 15, 14, C.ash); },
  cmd_follow: (p) => { p.seg(6, 22.5, 6, 2.5, 2, 2, C.wood); p.poly([7, 3.5, 20, 5, 16.5, 8.5, 20, 12, 7, 11.5], C.blood); p.line(8, 7.5, 15, 8, C.red); p.circ(6, 2.4, 1.6, C.gold); p.ell(6, 22, 3.5, 1.2, C.slate); },
  cmd_attack: (p) => { for (const [x, a] of [[3.5, -45], [20.5, -135]] as [number, number][]) { const d = new Diag(p, x, 20.5, a); d.seg(0, 4, 2, 2, C.leather); d.ball(0, 1.4, C.gold); d.cross(4.6, 7, 1.8, C.gold); d.seg(5.5, 18, 3.2, 2.2, C.steelL); d.seg(18, 20.5, 2.2, 0.2, C.steelL); } },
  cmd_hold: (p) => { p.poly([4, 3, 20, 3, 20, 12, 12, 21.5, 4, 12], C.steel); p.poly([6, 5, 18, 5, 18, 11.5, 12, 19, 6, 11.5], C.moon); p.rect(7, 10, 10, 2.4, C.light); },
  cmd_retreat: (p) => { p.poly([2.5, 12, 10, 4, 10, 8.5, 21, 8.5, 21, 15.5, 10, 15.5, 10, 20], C.moonL); p.poly([4.5, 12, 9, 7.2, 9, 10, 19.5, 10, 19.5, 12], C.ice); },
  cmd_ability: (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 5 : 10.5; p.seg(12, 12, 12 + Math.cos(a) * r, 12 + Math.sin(a) * r, 3.2, 0.4, C.goldL); } p.circ(12, 12, 3.4, C.goldH); p.px(11, 11, C.light); },
  ui_items: (p) => { p.poly([5, 9, 19, 9, 21, 21.5, 3, 21.5], C.leather); p.poly([7, 9, 9, 4.5, 15, 4.5, 17, 9], C.leatherL); p.rect(9.5, 4.5, 5, 2, C.wood); p.rect(10.5, 12, 3, 3, C.gold); p.line(5, 15, 19, 15, C.wood); },
  ui_party: (p) => { p.circ(8, 7.5, 3.4, C.pale); p.poly([2.5, 21, 3.5, 13, 8, 11.5, 12.5, 13, 13, 21], C.moon); p.circ(16, 8.5, 3.2, C.parch); p.poly([11, 21.5, 12, 14.5, 16, 13, 20.5, 14.5, 21.5, 21.5], C.blood); },
  ui_map: (p) => { p.poly([2.5, 5, 8.5, 3, 15.5, 5, 21.5, 3, 21.5, 19, 15.5, 21, 8.5, 19, 2.5, 21], C.parch); p.line(8.5, 3.5, 8.5, 19, C.woodL); p.line(15.5, 5.5, 15.5, 20.5, C.woodL); p.line(4, 15, 8, 12, C.blood); p.line(8, 12, 12, 13, C.blood); p.line(12, 13, 17, 9, C.blood); p.rect(17, 8, 2, 2, C.red); p.px(5, 7, C.moss); p.px(19, 16, C.moss); },
  ui_quests: (p) => { p.rect(4, 3, 15, 18, C.parch); p.ell(4, 12, 2, 9, C.woodL); p.rect(17.5, 3, 3, 18, C.wood); for (let y = 7; y < 19; y += 3) p.line(7, y, 15, y, C.woodL); p.rect(9.5, 5, 3, 9, C.blood); p.rect(9.5, 15.5, 3, 3, C.blood); },
  ui_char: (p) => { p.poly([6, 22, 6, 17, 9, 14.5, 15, 14.5, 18, 17, 18, 22], C.steel); p.poly([6.5, 12, 6.5, 6, 9, 3, 15, 3, 17.5, 6, 17.5, 12, 15, 14, 9, 14], C.steelL); p.rect(8, 7.5, 8, 2, C.ink); p.rect(11.2, 3, 1.6, 4.5, C.silver); p.poly([3, 18, 6, 17, 6, 22, 3, 22], C.blood); p.poly([21, 18, 18, 17, 18, 22, 21, 22], C.blood); },
  ui_codex: (p) => { p.poly([3, 4, 11, 5.5, 11, 21, 3, 19.5], C.wine); p.poly([21, 4, 13, 5.5, 13, 21, 21, 19.5], C.wine); p.poly([4.5, 5.5, 11, 6.8, 11, 19.5, 4.5, 18.3], C.parch); p.poly([19.5, 5.5, 13, 6.8, 13, 19.5, 19.5, 18.3], C.parch); p.rect(11, 5, 2, 16.5, C.gold); for (let y = 9; y < 17; y += 2.5) { p.line(6, y, 9.5, y + 0.4, C.woodL); p.line(14.5, y + 0.4, 18, y, C.woodL); } },
  ui_settings: (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.seg(12 + Math.cos(a) * 6, 12 + Math.sin(a) * 6, 12 + Math.cos(a) * 10.5, 12 + Math.sin(a) * 10.5, 3.6, 3, C.steel); } p.circ(12, 12, 7.5, C.steel); p.circ(12, 12, 3, 0); p.ring(12, 12, 5.5, C.steelL, 1); },
  ui_save: (p) => { p.rect(3, 13, 15, 8, C.parch); p.ell(3, 17, 1.6, 4, C.woodL); p.ell(18, 17, 1.6, 4, C.woodL); for (const y of [15, 17.5]) p.line(6, y, 15, y, C.wood); const d = new Diag(p, 8, 20, -55); d.seg(0, 3, 0.8, 1, C.ink); d.poly([3, 0, 8, -3, 18, -2.8, 21, 0, 18, 1.8, 8, 1.8], C.pale); d.seg(3, 20.5, 0.6, 0.6, C.ashL); },
  ui_back: (p) => { p.poly([3, 12, 11, 4, 11, 9, 20, 9, 20, 15, 11, 15, 11, 20], C.parch); },
  ui_altar: (p) => { p.poly([4, 22, 6, 14, 18, 14, 20, 22], C.ash); p.rect(3, 12.5, 18, 2.4, C.pale); p.rect(8, 16, 8, 6, C.smoke); p.fill((x, y) => (Math.hypot(x - 12, y - 6.5) < 5 && Math.hypot(x - 14.4, y - 5) > 4.2 ? C.moonL : -1)); p.px(12, 18, C.moonL); },
  ui_chest: (p) => { p.rect(3, 11, 18, 10, C.wood); p.poly([3, 11, 4, 6, 8, 4, 16, 4, 20, 6, 21, 11], C.leatherL); for (const x of [6, 17]) p.rect(x, 4.5, 1.6, 16, C.steel); p.rect(3, 11, 18, 1.6, C.steel); p.rect(10.5, 10, 3, 4, C.gold); p.px(12, 12, C.ink); },
  ui_quest_mark: (p) => { p.poly([9, 2, 15, 2, 14, 15, 10, 15], C.goldL); p.circ(12, 19.5, 2.8, C.goldL); p.line(10.5, 3, 11, 13, C.goldH); },
  ui_exit: (p) => { p.poly([4, 22, 4, 8, 7, 3.5, 13, 3.5, 16, 8, 16, 22], C.ash); p.poly([6.5, 22, 6.5, 9, 8.5, 6, 11.5, 6, 13.5, 9, 13.5, 22], C.night); p.poly([10, 14, 16, 9, 16, 12, 22, 12, 22, 16, 16, 16, 16, 19], C.goldL); },
  ui_talk: (p) => { p.ell(12, 10, 9.5, 7, C.parch); p.poly([6, 15, 5, 21.5, 11, 16], C.parch); for (const x of [8, 12, 16]) p.rect(x - 1, 9, 2, 2, C.woodD); },
  ui_shop: (p) => { p.poly([6, 10, 18, 10, 20.5, 21.5, 3.5, 21.5], C.leather); p.poly([8, 10, 9.5, 6, 14.5, 6, 16, 10], C.leatherL); p.line(9.5, 6, 14.5, 6, C.gold); p.ell(12, 15.5, 3.4, 3.4, C.gold); p.ell(12, 15, 2, 2, C.goldL); p.rect(11.5, 13.5, 1, 3, C.bronze); },
  ui_smith: (p) => { p.poly([3, 15, 21, 15, 18, 18, 15, 18, 16, 22, 8, 22, 9, 18, 6, 18], C.steelM); p.rect(3, 14, 18, 2, C.steel); const d = new Diag(p, 7, 13, -60); d.seg(0, 10, 2, 2, C.wood); d.poly([8.5, -3.5, 12.5, -3.5, 12.5, 3.5, 8.5, 3.5], C.steelL); p.px(18, 12, C.flame); p.px(20, 10, C.orange); },
  tone_ask: (p) => { p.arc(12, 8, 5, 180, 405, 3, C.moonL); p.seg(15.5, 11.5, 12, 14.5, 3, 3, C.moonL); p.rect(10.5, 14, 3, 3, C.moonL); p.rect(10.5, 18.5, 3, 3, C.moonL); },
  tone_kind: (p) => { p.circ(8, 9, 5, C.red); p.circ(16, 9, 5, C.red); p.poly([3.2, 10.5, 20.8, 10.5, 12, 21], C.red); p.px(7, 7, C.flame); },
  tone_hard: (p) => { p.poly([5, 10, 7, 7, 17, 7, 19, 10, 19, 17, 16, 21, 8, 21, 5, 17], C.parch); for (const x of [9.5, 12.5, 15.5]) p.line(x, 7, x, 12, C.woodL); p.poly([3.5, 11, 8, 10, 9, 14, 5, 15], C.parch); p.line(5, 15, 9, 14, C.woodL); },
  tone_lie: (p) => { p.poly([3, 6, 12, 8, 21, 6, 20, 14, 15, 18, 12, 16, 9, 18, 4, 14], C.pale); p.ell(8, 11, 2.2, 1.5, C.ink); p.ell(16, 11, 2.2, 1.5, C.ink); p.seg(12, 18, 12, 22.5, 1, 1, C.violetL); p.arc(9, 15, 3, 20, 160, 1, C.ash); },
  tone_deal: (p) => { p.ell(7, 16, 5, 3.2, C.gold); p.ell(7, 15.4, 3.8, 2, C.goldL); p.ell(16, 12, 5, 3.2, C.gold); p.ell(16, 11.4, 3.8, 2, C.goldL); p.ell(12, 7, 5, 3.2, C.gold); p.ell(12, 6.4, 3.8, 2, C.goldL); },
  tone_leave: (p) => { p.poly([3, 22, 3, 3, 13, 3, 13, 22], C.wood); p.rect(5, 5, 6, 15, C.night); p.poly([9, 12.5, 15, 7, 15, 10.5, 21.5, 10.5, 21.5, 14.5, 15, 14.5, 15, 18], C.parch); },
};

// ------------------------------------------------------------------------------------------------
// Abzeichen: farbige Scheibe mit Zeichen (Zustände)
type Glyph = (p: Pen) => void;
const GLYPH: Record<string, Glyph> = {
  flame: ELEM.fire, flake: ELEM.ice, bolt: ELEM.storm, drop: (p) => { p.poly([12, 2, 18.5, 12.5, 18, 17, 15, 21, 12, 22, 9, 21, 6, 17, 5.5, 12.5], C.red); p.ell(9.5, 15, 1.8, 2.6, C.flame); },
  pdrop: ELEM.poison, vine: (p) => { p.seg(4, 20, 20, 4, 2.4, 2.4, C.moss); p.arc(12, 12, 7, 0, 300, 2, C.mossM); p.poly([15, 6, 20, 5, 17, 10], C.venomL); },
  block: (p) => { p.poly([4, 8, 12, 3.5, 20, 8, 20, 17, 12, 21.5, 4, 17], C.moonL); p.poly([4, 8, 12, 12, 20, 8, 12, 3.5], C.ice); p.line(12, 12, 12, 21, C.moon); },
  eye: (p) => { p.ell(12, 12, 10, 5, C.pale); p.circ(12, 12, 3.6, C.moon); p.circ(12, 12, 1.6, C.ink); p.seg(3, 21, 21, 3, 2.2, 2.2, C.red); },
  skull: (p) => { p.poly([5, 6, 8, 2.5, 16, 2.5, 19, 6, 19, 13, 16, 15.5, 16, 19.5, 8, 19.5, 8, 15.5, 5, 13], C.lilac); p.ell(9, 9.5, 2.4, 2.6, C.shadow); p.ell(15, 9.5, 2.4, 2.6, C.shadow); for (const x of [10, 12, 14]) p.rect(x - 0.5, 16, 1, 3.4, C.shadow); },
  stars: (p) => { for (const [x, y, r] of [[6, 7, 4], [17, 6, 3.5], [12, 16, 4.5]] as [number, number, number][]) { p.poly([x, y - r, x + r * 0.3, y - r * 0.3, x + r, y, x + r * 0.3, y + r * 0.3, x, y + r, x - r * 0.3, y + r * 0.3, x - r, y, x - r * 0.3, y - r * 0.3], C.goldL); } },
  hourglass: (p) => { p.rect(5, 2.5, 14, 2.4, C.wood); p.rect(5, 19, 14, 2.4, C.wood); p.poly([6.5, 5, 17.5, 5, 12.8, 12, 17.5, 19, 6.5, 19, 11.2, 12], C.pale); p.poly([9, 15.5, 15, 15.5, 16, 18.5, 8, 18.5], C.goldL); p.poly([8.6, 6, 15.4, 6, 12, 10], C.goldL); },
  broken: (p) => { const d = new Diag(p, 4, 20); d.seg(0, 4, 2, 2, C.leather); d.cross(4.4, 7, 1.8, C.steel); d.seg(5, 12, 3, 3, C.steelL); d.poly([12, -1.5, 13.5, 1.5, 12, 1.5], C.steelL); d.poly([15, -1.5, 21, -1.2, 23, 0, 21, 1.2, 16, 1.5, 14.5, 0], C.steelL); },
  crack: (p) => { p.poly([4, 3, 20, 3, 20, 12, 12, 21.5, 4, 12], C.ash); p.line(12, 3, 10, 8, C.ink); p.line(10, 8, 14, 12, C.ink); p.line(14, 12, 11, 18, C.ink); },
  hush: (p) => { p.ell(12, 13, 8, 5, C.red); p.ell(12, 13, 5.5, 1.4, C.wineD); p.seg(3, 21, 21, 5, 2.4, 2.4, C.pale); },
  wing: (p) => { p.poly([3, 18, 7, 8, 13, 3, 21, 2.5, 17, 6, 20.5, 7, 15.5, 10, 18.5, 12, 13, 14, 15, 16, 9, 18], C.pale); p.line(5, 17, 15, 6, C.ash); },
  heart: (p) => { p.circ(8, 9, 5, C.moss); p.circ(16, 9, 5, C.moss); p.poly([3.2, 10.5, 20.8, 10.5, 12, 21], C.moss); p.rect(10.5, 6.5, 3, 9, C.light); p.rect(7.5, 9.5, 9, 3, C.light); },
  shield: (p) => { p.poly([4, 3, 20, 3, 20, 12, 12, 21.5, 4, 12], C.goldL); p.poly([6.5, 5, 17.5, 5, 17.5, 11.5, 12, 18.5, 6.5, 11.5], C.light); },
  stone: (p) => { p.poly([4, 3, 20, 3, 20, 12, 12, 21.5, 4, 12], C.leatherL); p.poly([6, 5, 11, 5, 9.5, 10, 6, 10.5], C.woodL); p.poly([13, 5, 18, 5, 18, 10, 14, 11], C.leather); p.poly([7, 13, 12, 12.5, 16, 13, 12, 19], C.wood); },
  fang: (p) => { p.poly([3, 4, 21, 4, 19, 9, 5, 9], C.wine); p.poly([7, 9, 10, 9, 8.5, 18], C.bone); p.poly([14, 9, 17, 9, 15.5, 18], C.bone); p.circ(12, 20, 2, C.red); },
};
const STATUS: Record<string, [number, number, string]> = {
  burn: [C.wineD, C.ember, 'flame'], chill: [C.moonD, C.moon, 'flake'], freeze: [C.moonM, C.moonL, 'block'], shock: [C.shadow, C.violet, 'bolt'],
  root: [C.mossD, C.moss, 'vine'], bleed: [C.wineD, C.blood, 'drop'], poison: [C.mossD, C.venom, 'pdrop'], blind: [C.night, C.slate, 'eye'],
  curse: [C.shadow, C.violet, 'skull'], stagger: [C.bronzeD, C.gold, 'stars'], slow: [C.woodD, C.leather, 'hourglass'], weaken: [C.steelD, C.steel, 'broken'],
  vulnerable: [C.wineD, C.wine, 'crack'], silence: [C.night, C.slate, 'hush'], haste: [C.moonD, C.moon, 'wing'], regen: [C.mossD, C.mossM, 'heart'],
  ward: [C.bronzeD, C.bronze, 'shield'], stoneskin: [C.woodD, C.wood, 'stone'], drain: [C.wineD, C.blood, 'fang'],
};
function badge(g: Pix, dark: number, mid: number, glyph: Glyph): void {
  const p = new Pen(g);
  p.circ(12, 12, 11, mid); p.circ(12, 12, 9.2, dark);
  g.shade();
  const t = new Pix(S, S);
  glyph(new Pen(t).sub(12, 12, 0.76)); t.outline(C.ink); g.blit(t, 0, 0);
  g.outline(C.ink);
}

/** Mond in Phase i (0 = Neumond, 4 = Vollmond) */
function moon(g: Pix, i: number): void {
  const p = new Pen(g);
  p.circ(12, 12, 10, C.moonD);
  const k = Math.cos((i / 8) * Math.PI * 2); // 1 neu, -1 voll
  const wax = i <= 4;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + 0.5 - 12) / 10, dy = (y + 0.5 - 12) / 10;
    if (dx * dx + dy * dy > 1) continue;
    const half = Math.sqrt(Math.max(0, 1 - dy * dy));
    const term = k * half;
    const lit = wax ? dx > term : dx < -term;
    if (lit) g.px(x, y, dx * dx + dy * dy > 0.7 ? C.ashL : C.pale);
  }
  if (i !== 0) { p.circ(9, 9, 1.6, C.ash); p.circ(14, 15, 1.2, C.ash); p.circ(15.5, 7.5, 0.8, C.ash); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (g.get(x, y) === C.ash) { const dx = (x + 0.5 - 12) / 10, dy = (y + 0.5 - 12) / 10; const half = Math.sqrt(Math.max(0, 1 - dy * dy)); const lit = wax ? dx > k * half : dx < -k * half; if (!lit) g.px(x, y, C.moonD); } }
  g.outline(C.ink);
}

// ------------------------------------------------------------------------------------------------
// Kategorie-Icons (auf Edelstein-Grund)
const CAT: Record<string, [Draw, number]> = {
  blade: [ITEM.sword, C.blood], shield: [ITEM.buckler, C.steel], rune: [ITEM.runeblade, C.violet], form: [MISC.form_wolf, C.moss],
  ranged: [ITEM.bow, C.gold], ammo: [(p) => { for (const o of [-3, 0, 3]) { const d = new Diag(p, 4 + o, 20 + o); d.seg(0, 16, 1.2, 1.2, C.woodL); d.poly([14.5, -2.2, 19, 0, 14.5, 2.2, 15.5, 0], C.steelL); d.poly([0, 0, 3, 0, 1, -2, -1, -2], C.pale); } }, C.ember],
  orb: [(p) => { p.circ(12, 12, 9, C.moon); p.circ(10.5, 10, 5.5, C.moonL); p.circ(9, 8.5, 2.4, C.light); p.ring(12, 12, 10.5, C.ice, 1); }, C.moon],
  summon: [(p) => { p.ell(12, 18, 10, 4, C.goldL); p.ell(12, 18, 8, 2.8, 0); p.poly([7, 7, 9.5, 3.5, 14.5, 3.5, 17, 7, 17, 12, 15, 14, 9, 14, 7, 12], C.bone); p.ell(10, 8.5, 1.6, 1.8, C.ink); p.ell(14, 8.5, 1.6, 1.8, C.ink); p.rect(10, 14, 4, 2, C.pale); }, C.gold],
};

const AMMO: Record<string, [number, number, Draw | null]> = {
  fire: [C.ember, C.orange, (p) => { p.poly([16, 2, 20, 6, 22, 3, 21.5, 9, 18, 12, 14.5, 9], C.orange); p.poly([17.5, 6, 19.5, 9, 17.5, 10.5, 16, 8.5], C.flame); }],
  net: [C.woodL, C.parch, (p) => { for (let i = 0; i < 4; i++) { p.line(12 + i * 3, 2, 12 + i * 3, 12, C.parch); p.line(12, 2 + i * 3, 22, 2 + i * 3, C.parch); } }],
  splinter: [C.steelL, C.steelL, (p) => { p.poly([18, 6, 22, 2, 20, 8], C.steelL); p.poly([16, 4, 17, 0.5, 19, 4.5], C.steelL); p.poly([19, 9, 23, 8, 20, 11], C.steelL); }],
  silver: [C.silver, C.silver, null],
  frost: [C.moonL, C.ice, (p) => { p.circ(19, 5, 2.8, C.ice); p.px(18, 4, C.light); }],
  venom: [C.venom, C.venom, (p) => { p.circ(20, 9, 1.8, C.venom); p.circ(21.5, 13, 1.2, C.venomL); }],
  thunder: [C.violetL, C.lilac, (p) => { p.poly([20, 1, 16, 7, 19, 7, 16.5, 12, 22, 5.5, 19, 5.5, 21.5, 1], C.lilac); }],
};
function ammoArrow(p: Pen, head: number, fletch: number, extra: Draw | null): void {
  const d = new Diag(p, 3.5, 20.5);
  d.seg(0, 19, 1.5, 1.5, C.woodL);
  d.poly([0, 0, 4.5, 0, 1.2, -3, -1, -3], fletch === C.silver ? C.pale : C.bone);
  d.poly([0, 0, 4.5, 0, 1.2, 3, -1, 3], C.pale);
  d.poly([17, -2.8, 23.5, 0, 17, 2.8, 18.4, 0], head);
  if (extra) extra(p);
}

// ------------------------------------------------------------------------------------------------
export function artIcons(reg: Reg, iconKeys: readonly string[], questIcons: readonly string[] = []): void {
  const one = (key: string, draw: Draw, finish = true) => reg(key, S, S, (g) => { draw(new Pen(g)); if (finish) fin(g); });
  const done = new Set<string>();
  for (const k of iconKeys) {
    const id = k.replace(/^ic_/, '');
    done.add(k);
    one(k, QUEST[k] ?? itemDraw(id) ?? questFallback(k));
  }
  for (const k of questIcons) if (!done.has(k)) { done.add(k); one(k, QUEST[k] ?? itemDraw(k.replace(/^ic_/, '')) ?? questFallback(k)); }
  for (const [id, [draw, gem]] of Object.entries(CAT)) reg('cat_' + id, S, S, (g) => {
    const p = new Pen(g);
    p.circ(12, 12, 11, C.steelD); p.circ(12, 12, 9.8, gem); g.shade(); p.circ(12, 12, 7.5, darkOf(gem));
    const q = p.sub(12, 12, 0.78);
    const tmp = new Pix(S, S); draw(new Pen(tmp, q.ox, q.oy, q.s)); tmp.shade(); tmp.outline(C.ink); g.blit(tmp, 0, 0);
    p.ring(12, 12, 10.6, C.steelL, 1); g.outline(C.ink);
  });
  for (const [id, draw] of Object.entries(ELEM)) one('el_' + id, draw);
  for (const id of ['wolf', 'crow', 'golem', 'spirit']) one('form_' + id, MISC['form_' + id]);
  for (const id of ['boneguard', 'wisp', 'ward', 'thorns', 'mirror', 'gravehand']) one('sum_' + id, MISC['sum_' + id]);
  for (const [id, [head, fl, ex]] of Object.entries(AMMO)) one('ammo_' + id, (p) => ammoArrow(p, head, fl, ex));
  one('sh_buckler', ITEM.buckler); one('sh_tower', ITEM.tower); one('sh_ward', ITEM.ward);
  for (const [id, [dark, mid, gl]] of Object.entries(STATUS)) reg('st_' + id, S, S, (g) => badge(g, dark, mid, GLYPH[gl]));
  for (const id of ['follow', 'attack', 'hold', 'retreat', 'ability']) one('cmd_' + id, MISC['cmd_' + id]);
  one('ui_potions', ITEM.potion_red); one('ui_items', MISC.ui_items); one('ui_party', MISC.ui_party); one('ui_map', MISC.ui_map);
  one('ui_quests', MISC.ui_quests); one('ui_char', MISC.ui_char); one('ui_codex', MISC.ui_codex); one('ui_settings', MISC.ui_settings);
  one('ui_save', MISC.ui_save); one('ui_back', MISC.ui_back); one('ui_gold', ITEM.gold);
  for (let i = 0; i < 8; i++) reg('ui_moon_' + i, S, S, (g) => moon(g, i));
  for (const id of ['altar', 'chest', 'quest_mark', 'exit', 'talk', 'shop', 'smith']) one('ui_' + id, MISC['ui_' + id]);
  for (const id of ['ask', 'kind', 'hard', 'lie', 'deal', 'leave']) one('tone_' + id, MISC['tone_' + id]);
}
const darkOf = (c: number): number => (c === C.steel ? C.steelM : c === C.gold ? C.bronze : c === C.moss ? C.mossM : c === C.moon ? C.moonM : c === C.violet ? C.shadowM : c === C.ember ? C.wine : c === C.blood ? C.wine : C.night);

/** Unbekannte Quest-Icons: nach Stichwort passend wählen, sonst versiegeltes Relikt mit Saat aus dem Namen */
function questFallback(key: string): Draw {
  const k = key.toLowerCase();
  const pick: [string, Draw][] = [
    ['key', ITEM.key], ['letter', ITEM.letter], ['note', ITEM.letter], ['scroll', ITEM.letter], ['book', MISC.ui_codex], ['map', MISC.ui_map],
    ['bell', (p) => { p.poly([12, 2.5, 16, 5, 17, 14, 20.5, 19, 3.5, 19, 7, 14, 8, 5], C.bronze); p.rect(3, 18.5, 18, 2, C.gold); p.circ(12, 21.5, 2, C.goldL); p.line(9, 6, 8.5, 15, C.goldL); }],
    ['lantern', (p) => QUEST.q_lantern(p)], ['thorn', (p) => QUEST.q_thorn(p)], ['page', (p) => QUEST.q_page(p)], ['salve', ITEM.salve], ['wisp', (p) => QUEST.q_wisps(p)], ['ring', ITEM.ring], ['amulet', ITEM.amulet], ['locket', ITEM.amulet], ['bone', ITEM.bone], ['skull', MISC.sum_boneguard], ['shard', ITEM.moonglass], ['moon', ITEM.moonglass],
    ['flower', (p) => { p.seg(12, 22, 12, 11, 1.6, 1.6, C.moss); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.circ(12 + Math.cos(a) * 3.6, 8 + Math.sin(a) * 3.6, 2.6, C.lilac); } p.circ(12, 8, 2, C.goldL); p.poly([12, 16, 17, 13, 15, 17], C.mossM); }],
    ['herb', ITEM.antidote], ['potion', ITEM.potion_green], ['vial', ITEM.tonic], ['coin', ITEM.gold], ['gold', ITEM.gold], ['seal', ITEM.letter], ['rune', ITEM.rune], ['stone', ITEM.rune], ['salt', ITEM.frostsalt],
    ['feather', (p) => { const d = new Diag(p, 4, 20); d.seg(0, 19, 1, 0.6, C.pale); d.poly([3, 0, 9, -4, 19, -2.5, 20, 0], C.shadowM); d.poly([3, 0, 9, 3.5, 19, 2.5, 20, 0], C.violet); }],
    ['iron', ITEM.iron], ['silver', ITEM.silver], ['cloth', ITEM.ashsilk], ['silk', ITEM.ashsilk], ['hide', ITEM.hide], ['relic', ITEM.relic], ['idol', ITEM.relic], ['crown', (p) => { p.poly([3, 19, 3, 8, 7.5, 13, 12, 5, 16.5, 13, 21, 8, 21, 19], C.gold); p.rect(3, 16, 18, 3, C.goldL); p.circ(12, 11, 1.8, C.red); }],
  ];
  for (const [w, d] of pick) if (k.includes(w)) return d;
  const r = artRng(Array.from(key).reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const col = [C.gold, C.moonL, C.violetL, C.venom, C.red][Math.floor(r() * 5)];
  return (p) => { ITEM.relic(p); p.circ(12, 13.5, 2.4, col); };
}
