/**
 * Puppen-Modelle (rein, ohne DOM): Figuren bestehen aus 3D-Teilen (Kapseln, Kugeln, Flächen), die eine
 * Pose bewegt. render/bake.ts projiziert sie in 8 Richtungen (3/4-Ansicht) und bäckt Sprite-Sheets.
 *
 * Koordinaten der Figur: x = vorne, y = rechts, z = oben, Einheit = Meter. Die Pose beschreibt
 * Hand- und Fußziele (Zwei-Knochen-IK), Neigung und Drehung des Oberkörpers und die Richtung der Waffen.
 */
export type V3 = [number, number, number];

/** Zeichen-Grundformen */
export type Drawable =
  | { k: 'cap'; a: V3; b: V3; ra: number; rb: number; c: string; glow?: boolean; z?: number; flat?: boolean }
  | { k: 'ball'; p: V3; r: number; c: string; glow?: boolean; z?: number; sy?: number }
  | { k: 'poly'; pts: V3[]; c: string; glow?: boolean; z?: number; two?: boolean }
  | { k: 'dot'; p: V3; r: number; c: string; glow?: boolean; z?: number; face?: V3 }
  /** Block: Mitte o, halbe Kantenvektoren ax, ay, az (für Voxel-Figuren) */
  | { k: 'box'; o: V3; ax: V3; ay: V3; az: V3; c: string; glow?: boolean; z?: number };

/** Was eine Hand trägt (bei Sprites mit Überlagerung: nur Position und Richtung) */
export interface HeldInfo { hand: V3; dir: V3; }
export interface FrameOut { parts: Drawable[]; held: [HeldInfo | null, HeldInfo | null]; }

// ---------------------------------------------------------------------------------------------
// Vektoren
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const D = Math.PI / 180;
/** Richtung aus Gier (um z, + = nach rechts) und Nick (+ = nach oben), Grad */
export const sph = (yaw: number, pitch: number): V3 => [Math.cos(pitch * D) * Math.cos(yaw * D), Math.cos(pitch * D) * Math.sin(yaw * D), Math.sin(pitch * D)];
/** Um z drehen (Grad) */
const rotZ = (v: V3, deg: number): V3 => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
/** Um y drehen (Neigung nach vorn, Grad) */
const rotY = (v: V3, deg: number): V3 => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };

/** Zwei-Knochen-IK: Gelenk zwischen Wurzel und Ziel, in Richtung pole gebeugt */
export function ik(root: V3, target: V3, a: number, b: number, pole: V3): [V3, V3] {
  let d = sub(target, root);
  let dl = len(d);
  const max = (a + b) * 0.999, min = Math.abs(a - b) + 0.01;
  if (dl > max) { d = mul(d, max / dl); dl = max; }
  if (dl < min) { d = mul(norm(d), min); dl = min; }
  const u = mul(d, 1 / dl);
  let p = sub(pole, mul(u, dot(pole, u)));
  if (len(p) < 1e-4) p = cross(u, [0, 1, 0]);
  p = norm(p);
  const x = (a * a - b * b + dl * dl) / (2 * dl);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  return [add(add(root, mul(u, x)), mul(p, h)), add(root, d)];
}

// ---------------------------------------------------------------------------------------------
// Farben
export function shadeHex(hex: string, f: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f >= 1 ? v + (255 - v) * (f - 1) : v * f)));
  return '#' + [ch((n >> 16) & 255), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
export function mixHex(a: string, b: string, t: number): string {
  const na = parseInt(a.slice(1, 7), 16), nb = parseInt(b.slice(1, 7), 16);
  const m = (s: number) => Math.round(((na >> s) & 255) * (1 - t) + ((nb >> s) & 255) * t);
  return '#' + [m(16), m(8), m(0)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------------------------
// Aussehen eines Menschen (Held, Begleiter, NPCs, menschenähnliche Gegner)
export type WeaponKind = 'sword' | 'greatsword' | 'axe' | 'dagger' | 'mace' | 'spear' | 'staff' | 'runeblade' | 'scythe' | 'bow' | 'crossbow' | 'claw' | 'wand' | 'lantern' | 'hammer' | 'none';
export interface WeaponLook { kind: WeaponKind; len?: number; c?: string; c2?: string; glow?: string; }
export interface ShieldLook { kind: 'buckler' | 'tower' | 'ward'; c: string; c2?: string; glow?: string; }
export interface HumanLook {
  h?: number; bulk?: number;
  skin: string; hair?: string; hairStyle?: 'short' | 'long' | 'bun' | 'bald' | 'wild';
  torso: string; legs: string; boots: string; arms?: string; gloves?: string;
  belt?: string; trim?: string;
  head?: 'none' | 'hood' | 'helm' | 'horned' | 'crown' | 'skull' | 'cowl' | 'hat' | 'mask';
  headC?: string;
  robe?: string; robeLen?: number;
  cape?: string;
  pauldrons?: string;
  eyes?: string; eyeGlow?: boolean;
  weaponR?: WeaponLook; weaponL?: WeaponLook; shield?: ShieldLook;
  /** Ohne Beine (schwebend), Schleppe in Farbe */
  floating?: string;
  /** Zusätzliche Teile */
  horns?: string; wings?: string; tail?: string; extraArms?: string; spikes?: string; aura?: string;
  /** Knochig (Untote): dünnere Glieder */
  bony?: boolean;
  /** Waffen nicht zeichnen, nur Position melden (Held: Waffen als eigene Sprites) */
  overlay?: boolean;
}

/** Pose eines Menschen (alles im Figurenraum, Bodenpunkt = Ursprung) */
export interface HPose {
  root: V3; lean: number; twist: number; side: number;
  hr: V3; hl: V3; fr: V3; fl: V3;
  wr: [number, number]; wl: [number, number];
  head: [number, number];
  /** Umhang-Wehen (-1..1) */
  sway: number;
}
export const BASE_POSE: HPose = {
  root: [0, 0, 0], lean: 4, twist: 0, side: 0,
  hr: [0.1, 0.27, 0.86], hl: [0.08, -0.27, 0.86], fr: [0.02, 0.12, 0], fl: [-0.02, -0.12, 0],
  wr: [10, -55], wl: [-10, -55], head: [0, 0], sway: 0,
};
export type PoseKey = Partial<HPose> & { t: number };

function lerpPose(a: HPose, b: HPose, t: number): HPose {
  const l = (x: number, y: number) => x + (y - x) * t;
  const lv = (x: V3, y: V3): V3 => [l(x[0], y[0]), l(x[1], y[1]), l(x[2], y[2])];
  const l2 = (x: [number, number], y: [number, number]): [number, number] => [l(x[0], y[0]), l(x[1], y[1])];
  return {
    root: lv(a.root, b.root), lean: l(a.lean, b.lean), twist: l(a.twist, b.twist), side: l(a.side, b.side),
    hr: lv(a.hr, b.hr), hl: lv(a.hl, b.hl), fr: lv(a.fr, b.fr), fl: lv(a.fl, b.fl),
    wr: l2(a.wr, b.wr), wl: l2(a.wl, b.wl), head: l2(a.head, b.head), sway: l(a.sway, b.sway),
  };
}
/** Pose aus Schlüsselbildern (t in 0..1), weiche Übergänge */
export function samplePose(keys: PoseKey[], t: number, base: HPose = BASE_POSE): HPose {
  const full: HPose[] = [];
  let cur = base;
  for (const k of keys) { cur = { ...cur, ...k }; full.push(cur); }
  if (t <= keys[0].t) return full[0];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t <= keys[i + 1].t) {
      const u = (t - keys[i].t) / Math.max(1e-6, keys[i + 1].t - keys[i].t);
      return lerpPose(full[i], full[i + 1], u * u * (3 - 2 * u));
    }
  }
  return full[full.length - 1];
}

// ---------------------------------------------------------------------------------------------
// Mensch bauen
/** Block aus Mitte, Achsen (Einheitsvektoren) und halben Kantenlängen */
const bx = (o: V3, X: V3, Y: V3, Z: V3, hx: number, hy: number, hz: number, c: string, glow?: boolean): Drawable => ({ k: 'box', o, ax: mul(X, hx), ay: mul(Y, hy), az: mul(Z, hz), c, glow });

export function buildHuman(L: HumanLook, P: HPose, time = 0): FrameOut {
  const s = (L.h ?? 1.8) / 1.8, bk = L.bulk ?? 1;
  const parts: Drawable[] = [];
  const held: [HeldInfo | null, HeldInfo | null] = [null, null];
  const bone = L.bony ? 0.6 : 1;
  const R = P.root;
  const hipZ = 0.95 * s;
  const pelvis: V3 = add(R, [0, P.side * 0.05, hipZ]);
  // Oberkörper: Neigung nach vorn, dann Drehung
  const up = rotZ(rotY([0, 0, 1], P.lean), P.twist);
  const right = rotZ([0, 1, 0], P.twist);
  const fwd = rotZ([1, 0, 0], P.twist);
  const chest = add(pelvis, mul(up, 0.47 * s));
  const neck = add(pelvis, mul(up, 0.58 * s));
  const headC = add(pelvis, mul(up, 0.71 * s));
  const sw = 0.2 * s * Math.min(1.35, bk);
  const shR = add(chest, mul(right, sw)), shL = add(chest, mul(right, -sw));
  const hipW = 0.1 * s * Math.min(1.3, bk);
  const hpR = add(pelvis, [0, hipW, 0]), hpL = add(pelvis, [0, -hipW, 0]);
  const ua = 0.29 * s, fa = 0.27 * s, th = 0.46 * s, sh = 0.46 * s;
  const tgt = (v: V3): V3 => add(R, [v[0] * s, v[1] * s, v[2] * s]);
  const [elR, haR] = ik(shR, tgt(P.hr), ua, fa, add(mul(fwd, -0.5), [0, 0.6, -1]));
  const [elL, haL] = ik(shL, tgt(P.hl), ua, fa, add(mul(fwd, -0.5), [0, -0.6, -1]));
  const [knR, ftR] = ik(hpR, tgt(P.fr), th, sh, [1, 0.1, 0.2]);
  const [knL, ftL] = ik(hpL, tgt(P.fl), th, sh, [1, -0.1, 0.2]);
  const T = L.torso, LG = L.legs, AR = L.arms ?? L.torso, GL = L.gloves ?? L.skin;
  const W = bk;
  const armored = !!L.pauldrons || L.head === 'helm' || L.head === 'horned';
  const fwdT = norm(cross(right, up));

  // Beine
  if (!L.floating) {
    for (const [hp, kn, ft] of [[hpR, knR, ftR], [hpL, knL, ftL]] as [V3, V3, V3][]) {
      parts.push({ k: 'cap', a: hp, b: kn, ra: 0.075 * s * W * bone, rb: 0.058 * s * W * bone, c: LG });
      parts.push({ k: 'cap', a: kn, b: add(ft, [0, 0, 0.05 * s]), ra: 0.058 * s * W * bone, rb: 0.048 * s * W * bone, c: L.boots });
      const fF = norm([fwd[0], fwd[1], 0]), fR: V3 = [-fF[1], fF[0], 0];
      parts.push(bx(add(ft, add(mul(fF, 0.035 * s), [0, 0, 0.04 * s])), fF, fR, [0, 0, 1], 0.085 * s * W, 0.05 * s * W, 0.042 * s, L.boots));
      if (armored) parts.push(bx(add(kn, [0, 0, 0.0]), fF, fR, [0, 0, 1], 0.055 * s * W, 0.05 * s * W, 0.045 * s, shadeHex(L.boots, 1.2)));
    }
  } else {
    // Schleppe: Kette kleiner werdender Kugeln nach hinten unten
    for (let i = 0; i < 5; i++) {
      const k = i / 4;
      const p: V3 = add(pelvis, [-0.1 * s - k * 0.22 * s, Math.sin(time * 6 + i) * 0.04, -0.15 * s - k * 0.6 * s]);
      parts.push({ k: 'ball', p, r: (0.16 - k * 0.11) * s * W, c: shadeHex(L.floating, 1 - k * 0.3), glow: k > 0.5 });
    }
  }
  // Robe: Kegel mit flachen Enden, unten ein Saum
  if (L.robe) {
    const top = add(pelvis, [0, 0, 0.12 * s]), rl = L.robeLen ?? 0.85;
    const fF = norm([fwd[0], fwd[1], 0]);
    const bot = add(add(R, [0, P.side * 0.05, Math.max(0.03, hipZ - rl * s)]), mul(fF, -P.sway * 0.05 * s));
    const r0 = 0.17 * s * W, r1 = (0.27 + rl * 0.12) * s * W;
    parts.push({ k: 'cap', a: top, b: bot, ra: r0, rb: r1, c: L.robe, flat: true });
    parts.push({ k: 'cap', a: add(bot, [0, 0, 0.05 * s]), b: bot, ra: r1 * 1.04, rb: r1 * 1.06, c: L.trim ?? shadeHex(L.robe, 0.78), flat: true });
  }
  // Becken und Rumpf
  const tw = Math.min(1.35, W);
  parts.push(bx(add(pelvis, mul(up, 0.01 * s)), fwdT, right, up, 0.095 * s * tw, (hipW + 0.07 * s) * 1.0, 0.085 * s, L.robe ?? LG));
  // Bauch und Brust als zwei Blöcke, die Brust breiter
  parts.push(bx(add(pelvis, mul(up, 0.17 * s)), fwdT, right, up, 0.1 * s * tw, sw * 0.72, 0.1 * s, T));
  parts.push(bx(add(pelvis, mul(up, 0.38 * s)), fwdT, right, up, 0.118 * s * tw, sw * 0.92, 0.135 * s, T));
  if (armored) {
    // Brustplatte vorn, heller, mit Grat in der Mitte
    parts.push(bx(add(add(pelvis, mul(up, 0.37 * s)), mul(fwdT, 0.1 * s * tw)), fwdT, right, up, 0.03 * s, sw * 0.74, 0.12 * s, shadeHex(T, 1.22)));
    parts.push(bx(add(add(pelvis, mul(up, 0.37 * s)), mul(fwdT, 0.128 * s * tw)), fwdT, right, up, 0.012 * s, 0.014 * s, 0.1 * s, shadeHex(T, 1.45)));
  }
  if (L.belt) {
    parts.push(bx(add(pelvis, mul(up, 0.09 * s)), fwdT, right, up, 0.108 * s * tw, sw * 0.76, 0.03 * s, L.belt));
    parts.push(bx(add(add(pelvis, mul(up, 0.09 * s)), mul(fwdT, 0.11 * s * tw)), fwdT, right, up, 0.012 * s, 0.032 * s, 0.026 * s, '#c8a24a'));
  }
  if (L.trim) {
    if (armored || L.cape) {
      // Wappenrock: Bahn vorn über Brust und Beine
      const sb = P.sway * 0.03 * s;
      parts.push(bx(add(add(pelvis, mul(up, 0.2 * s)), mul(fwdT, 0.122 * s * tw)), fwdT, right, up, 0.012 * s, 0.075 * s, 0.17 * s, L.trim));
      parts.push(bx(add(add(add(pelvis, mul(up, -0.13 * s)), mul(fwdT, (0.11 + Math.abs(P.sway) * 0.02) * s * tw)), [sb, 0, 0]), fwdT, right, up, 0.01 * s, 0.07 * s, 0.13 * s, L.trim));
    } else parts.push(bx(add(add(pelvis, mul(up, 0.3 * s)), mul(fwdT, 0.115 * s * tw)), fwdT, right, up, 0.012 * s, 0.03 * s, 0.17 * s, L.trim));
  }
  parts.push({ k: 'cap', a: chest, b: neck, ra: 0.06 * s, rb: 0.055 * s, c: L.skin });
  // Umhang: Kette flacher Blöcke von den Schultern nach hinten unten
  if (L.cape) {
    const back = mul(fwd, -1);
    const topM = add(chest, mul(back, 0.13 * s));
    const sway = (0.22 + Math.abs(P.sway) * 0.35) * s;
    const botM = add(R, add(mul(back, sway), [0, P.sway * 0.04, 0.16 * s]));
    const N = 5;
    let prev = topM;
    for (let i = 0; i < N; i++) {
      const t = (i + 1) / N;
      const bulge = Math.sin(t * Math.PI) * 0.04 * s;
      const nxt = add(add(topM, mul(sub(botM, topM), t)), mul(back, bulge));
      const dz = norm(sub(prev, nxt));
      const half = (sw * 0.9 + (0.24 * s - sw * 0.9) * (t - 0.5 / N)) * Math.min(1.3, W);
      const nrm = norm(cross(right, dz));
      parts.push(bx(mul(add(prev, nxt), 0.5), nrm, right, dz, 0.018 * s, Math.max(half, 0.12 * s), len(sub(prev, nxt)) * 0.56, i === N - 1 ? shadeHex(L.cape, 0.85) : L.cape));
      prev = nxt;
    }
  }
  // Flügel
  if (L.wings) {
    const back = mul(fwd, -1);
    for (const sd of [1, -1]) {
      const base = add(add(chest, mul(back, 0.12 * s)), mul(right, sd * 0.1 * s));
      const flap = Math.sin(time * 5) * 18;
      const tip = add(base, add(mul(right, sd * 0.95 * s), add(mul(back, 0.35 * s), [0, 0, (0.45 + flap / 90) * s])));
      const low = add(base, add(mul(right, sd * 0.7 * s), add(mul(back, 0.3 * s), [0, 0, -0.5 * s])));
      parts.push({ k: 'poly', c: L.wings, pts: [base, tip, low], two: true, z: -0.1 });
      parts.push({ k: 'cap', a: base, b: tip, ra: 0.03 * s, rb: 0.015 * s, c: shadeHex(L.wings, 0.7) });
    }
  }
  if (L.tail) {
    let p = add(pelvis, mul(fwd, -0.1 * s));
    for (let i = 0; i < 5; i++) {
      const q = add(p, add(mul(fwd, -0.14 * s), [0, Math.sin(time * 4 + i) * 0.05, -0.12 * s + i * 0.01]));
      parts.push({ k: 'cap', a: p, b: q, ra: (0.06 - i * 0.009) * s, rb: (0.05 - i * 0.009) * s, c: L.tail });
      p = q;
    }
  }
  if (L.spikes) for (let i = 0; i < 3; i++) {
    const b = add(chest, add(mul(fwd, -0.14 * s), mul(up, (-0.12 + i * 0.1) * s)));
    parts.push({ k: 'cap', a: b, b: add(b, add(mul(fwd, -0.16 * s), mul(up, 0.06 * s))), ra: 0.035 * s, rb: 0.005, c: L.spikes });
  }
  // Arme
  const armR = 0.052 * s * Math.min(1.5, W) * bone;
  for (const [shp, el, ha, sd] of [[shR, elR, haR, 1], [shL, elL, haL, -1]] as [V3, V3, V3, number][]) {
    parts.push({ k: 'ball', p: shp, r: 0.066 * s * Math.min(1.4, W), c: AR });
    if (L.pauldrons) {
      // zwei Platten übereinander, die untere weiter außen
      const pw = Math.min(1.4, W);
      parts.push(bx(add(shp, add(mul(right, sd * 0.03 * s), mul(up, 0.045 * s))), fwdT, right, up, 0.085 * s * pw, 0.07 * s * pw, 0.035 * s, L.pauldrons));
      parts.push(bx(add(shp, add(mul(right, sd * 0.06 * s), mul(up, 0.0))), fwdT, right, up, 0.075 * s * pw, 0.05 * s * pw, 0.028 * s, shadeHex(L.pauldrons, 0.85)));
      parts.push(bx(add(shp, add(mul(right, sd * 0.02 * s), mul(up, 0.083 * s))), fwdT, right, up, 0.07 * s * pw, 0.045 * s * pw, 0.008 * s, L.trim ?? shadeHex(L.pauldrons, 1.3)));
    }
    parts.push({ k: 'cap', a: shp, b: el, ra: armR, rb: armR * 0.9, c: AR });
    parts.push({ k: 'cap', a: el, b: ha, ra: armR * 0.9, rb: armR * 0.8, c: L.gloves ? GL : AR });
    {
      const hd = norm(sub(ha, el)), hy = norm(cross(hd, [0, 0, 1])), hz = norm(cross(hy, hd));
      const hw = Math.min(1.4, W);
      parts.push(bx(add(ha, mul(hd, 0.01 * s)), hd, hy, hz, 0.05 * s * hw, 0.04 * s * hw, 0.045 * s * hw, GL));
      if (armored && L.gloves) parts.push(bx(add(el, mul(hd, 0.08 * s)), hd, hy, hz, 0.06 * s, 0.05 * s * hw, 0.05 * s * hw, shadeHex(GL, 1.15)));
    }
  }
  if (L.extraArms) for (const sd of [1, -1]) {
    const sp = add(add(chest, mul(up, -0.16 * s)), mul(right, sd * sw * 0.9));
    const hand = add(sp, add(mul(fwd, 0.25 * s), add(mul(right, sd * 0.3 * s), [0, 0, -0.05 * s + Math.sin(time * 3 + sd) * 0.05])));
    const [e2, h2] = ik(sp, hand, ua * 0.9, fa * 0.9, [-0.3, sd, -0.6]);
    parts.push({ k: 'cap', a: sp, b: e2, ra: armR * 0.8, rb: armR * 0.7, c: L.extraArms });
    parts.push({ k: 'cap', a: e2, b: h2, ra: armR * 0.7, rb: armR * 0.5, c: L.extraArms });
    parts.push({ k: 'cap', a: h2, b: add(h2, mul(fwd, 0.1 * s)), ra: 0.02 * s, rb: 0.004, c: '#d8d0c0' });
  }
  // Kopf: Block mit eigenem Blick (hf), Haare, Kapuze oder Helm als Blöcke darüber
  const hf = norm(rotZ(sph(P.head[0], P.head[1]), P.twist));
  const hR = norm(cross([0, 0, 1], hf)), hU = norm(cross(hf, hR));
  const hB = (o: V3, f: number, r: number, u: number, x: number, y: number, z: number, c: string, glow?: boolean) =>
    parts.push(bx(add(headC, add(add(mul(hf, o[0] * s), mul(hR, o[1] * s)), mul(hU, o[2] * s))), hf, hR, hU, f * s * x, r * s * y, u * s * z, c, glow));
  const skull = L.head === 'skull';
  const hairC = L.hair ?? '#2a1e18';
  const hs = L.hairStyle ?? 'short';
  const helmed = L.head === 'helm' || L.head === 'horned' || L.head === 'crown';
  const hc = L.headC ?? (helmed ? '#8a8f99' : T);
  // Gesicht
  hB([0, 0, 0], 0.095, 0.088, 0.105, 1, 1, 1, skull ? '#d9d1bd' : L.skin);
  if (skull) { hB([0.06, 0, -0.07], 0.04, 0.06, 0.03, 1, 1, 1, '#c4bca8'); hB([0.096, 0, -0.01], 0.01, 0.012, 0.022, 1, 1, 1, '#2a2020'); }
  let eyeF = 0.098, eyeU = 0.012, eyeHidden = false;
  if (L.head === 'hood' || L.head === 'cowl') {
    hB([-0.025, 0, 0.02], 0.125, 0.118, 0.135, 1, 1, 1, hc);
    hB([0.1, 0, -0.005], 0.012, 0.072, 0.08, 1, 1, 1, '#120d12');
    if (L.head === 'hood') { hB([-0.13, 0, 0.09], 0.05, 0.05, 0.05, 1, 1, 1, hc); hB([-0.17, 0, 0.12], 0.03, 0.03, 0.03, 1, 1, 1, shadeHex(hc, 0.85)); }
    eyeF = 0.112; eyeHidden = !L.eyeGlow;
  } else if (helmed) {
    // Topfhelm mit Sehschlitz und Atemlöchern
    hB([0, 0, 0.012], 0.118, 0.11, 0.128, 1, 1, 1, hc);
    hB([0.002, 0, 0.13], 0.1, 0.095, 0.012, 1, 1, 1, shadeHex(hc, 1.18));
    hB([0.118, 0, 0.012], 0.006, 0.085, 0.014, 1, 1, 1, '#0b080b');
    hB([0.118, 0, 0.012], 0.006, 0.01, 0.11, 1, 1, 1, shadeHex(hc, 1.3));
    for (const sd of [-1, 1]) hB([0.117, sd * 0.045, -0.06], 0.006, 0.008, 0.008, 1, 1, 1, '#0b080b');
    if (L.head === 'helm') {
      // Federbusch von vorn nach hinten
      const pc = L.trim ?? '#a8303a';
      for (let i = 0; i < 6; i++) hB([0.06 - i * 0.035, 0, 0.16 + Math.sin(i * 0.6) * 0.03 - i * 0.004], 0.02, 0.016, 0.03 + (i < 3 ? 0.01 : 0), 1, 1, 1, i % 2 ? shadeHex(pc, 0.85) : pc);
      for (let i = 0; i < 3; i++) hB([-0.16 - i * 0.03, 0, 0.1 - i * 0.05 + P.sway * 0.02], 0.02, 0.014, 0.03, 1, 1, 1, shadeHex(pc, 0.75));
    }
    if (L.head === 'crown') for (let i = 0; i < 5; i++) { const a2 = (i / 5) * Math.PI * 2; hB([Math.cos(a2) * 0.085, Math.sin(a2) * 0.08, 0.165], 0.016, 0.016, 0.04, 1, 1, 1, L.trim ?? '#e0b85a'); }
    if (L.head === 'horned' && !L.horns) for (const sd of [1, -1]) {
      hB([0, sd * 0.13, 0.07], 0.03, 0.035, 0.03, 1, 1, 1, '#d8ccb0');
      hB([0.02, sd * 0.17, 0.12], 0.025, 0.025, 0.04, 1, 1, 1, '#d8ccb0');
      hB([0.04, sd * 0.18, 0.18], 0.016, 0.016, 0.03, 1, 1, 1, '#efe4c8');
    }
    eyeF = 0.122; eyeU = 0.012; eyeHidden = !L.eyeGlow;
  } else if (L.head === 'mask') {
    hB([0.09, 0, 0.0], 0.02, 0.09, 0.1, 1, 1, 1, hc);
    hB([0.11, 0, 0.012], 0.004, 0.06, 0.008, 1, 1, 1, '#0b080b');
    eyeF = 0.112; eyeHidden = !L.eyeGlow;
    if (hs !== 'bald') hB([-0.02, 0, 0.06], 0.1, 0.095, 0.06, 1, 1, 1, hairC);
  } else if (L.head === 'hat') {
    hB([0, 0, 0.1], 0.2, 0.2, 0.012, 1, 1, 1, hc);
    hB([-0.01, 0, 0.16], 0.09, 0.085, 0.06, 1, 1, 1, hc);
    hB([-0.02, 0, 0.23], 0.05, 0.05, 0.03, 1, 1, 1, shadeHex(hc, 0.9));
  } else if (hs !== 'bald' && !skull) {
    hB([-0.012, 0, 0.065], 0.103, 0.096, 0.05, 1, 1, 1, hairC);
    hB([-0.07, 0, 0.0], 0.04, 0.096, 0.1, 1, 1, 1, hairC);
    for (const sd of [-1, 1]) hB([-0.01, sd * 0.09, 0.02], 0.08, 0.012, 0.06, 1, 1, 1, hairC);
    if (hs === 'long') hB([-0.1, 0, -0.14], 0.03, 0.08, 0.14, 1, 1, 1, hairC);
    if (hs === 'bun') hB([-0.11, 0, 0.1], 0.04, 0.04, 0.04, 1, 1, 1, hairC);
    if (hs === 'wild') for (let i = 0; i < 4; i++) hB([-0.06 + i * 0.03, (i % 2 ? 1 : -1) * 0.05, 0.13 + (i % 2) * 0.02], 0.025, 0.025, 0.035, 1, 1, 1, hairC);
  }
  if (L.horns) for (const sd of [1, -1]) {
    hB([0, sd * 0.12, 0.08], 0.03, 0.035, 0.03, 1, 1, 1, L.horns);
    hB([0.02, sd * 0.16, 0.14], 0.025, 0.025, 0.04, 1, 1, 1, L.horns);
    hB([0.05, sd * 0.17, 0.2], 0.016, 0.016, 0.03, 1, 1, 1, shadeHex(L.horns, 1.25));
  }
  // Augen: auf der Vorderseite des Kopfs (bei Helm im Sehschlitz)
  const eyeC = L.eyes ?? '#1a1210';
  if (!eyeHidden) for (const sd of [1, -1]) {
    const ep = add(headC, add(add(mul(hf, eyeF * s), mul(hR, sd * 0.04 * s)), mul(hU, eyeU * s)));
    parts.push({ k: 'dot', p: ep, r: (L.eyeGlow ? 0.02 : 0.016) * s, c: eyeC, glow: L.eyeGlow, face: hf });
  }
  // Waffen und Schild
  const wdR = norm(rotZ(sph(P.wr[0], P.wr[1]), P.twist));
  const wdL = norm(rotZ(sph(P.wl[0], P.wl[1]), P.twist));
  if (L.overlay) {
    held[0] = { hand: haR, dir: wdR };
    held[1] = { hand: haL, dir: wdL };
  } else {
    if (L.weaponR && L.weaponR.kind !== 'none') weaponParts(parts, L.weaponR, haR, wdR, s);
    if (L.weaponL && L.weaponL.kind !== 'none') weaponParts(parts, L.weaponL, haL, wdL, s);
    if (L.shield) shieldParts(parts, L.shield, haL, wdL, fwd, s);
  }
  if (L.aura) parts.push({ k: 'ball', p: add(pelvis, [0, 0, 0.3 * s]), r: 0.55 * s, c: L.aura, glow: true, z: -1 });
  return { parts, held };
}

/** Waffe als 3D-Teile entlang dir (Griff in der Hand) */
export function weaponParts(parts: Drawable[], w: WeaponLook, hand: V3, dir: V3, s = 1): void {
  const c = w.c ?? '#b8bcc4', c2 = w.c2 ?? '#4a3426';
  const L0 = (w.len ?? 1) * s;
  const perp = norm(cross(dir, [0, 0, 1])[0] === 0 && cross(dir, [0, 0, 1])[1] === 0 ? [0, 1, 0] : cross(dir, [0, 0, 1]));
  const at = (d: number): V3 => add(hand, mul(dir, d));
  const g = w.glow;
  switch (w.kind) {
    case 'sword': case 'greatsword': case 'runeblade': case 'dagger': {
      const bl = (w.kind === 'greatsword' ? 1.1 : w.kind === 'dagger' ? 0.3 : 0.72) * L0;
      const bw = (w.kind === 'greatsword' ? 0.06 : 0.04) * s;
      parts.push({ k: 'cap', a: at(-0.1 * s), b: at(0.05 * s), ra: 0.022 * s, rb: 0.022 * s, c: c2 });
      parts.push({ k: 'cap', a: add(at(0.06 * s), mul(perp, -0.09 * s)), b: add(at(0.06 * s), mul(perp, 0.09 * s)), ra: 0.022 * s, rb: 0.022 * s, c: '#8a6a3a' });
      parts.push({ k: 'poly', c, two: true, glow: !!g && w.kind === 'runeblade', pts: [add(at(0.08 * s), mul(perp, bw)), add(at(0.08 * s + bl * 0.85), mul(perp, bw)), at(0.08 * s + bl), add(at(0.08 * s + bl * 0.85), mul(perp, -bw)), add(at(0.08 * s), mul(perp, -bw))] });
      if (g) parts.push({ k: 'cap', a: at(0.12 * s), b: at(0.08 * s + bl * 0.8), ra: 0.012 * s, rb: 0.008 * s, c: g, glow: true });
      break;
    }
    case 'axe': case 'hammer': case 'mace': {
      parts.push({ k: 'cap', a: at(-0.12 * s), b: at(0.75 * L0), ra: 0.025 * s, rb: 0.025 * s, c: c2 });
      if (w.kind === 'axe') parts.push({ k: 'poly', c, two: true, pts: [add(at(0.55 * L0), mul(perp, 0.02)), add(at(0.5 * L0), mul(perp, 0.2 * s)), add(at(0.8 * L0), mul(perp, 0.22 * s)), add(at(0.72 * L0), mul(perp, 0.02))] });
      else if (w.kind === 'hammer') parts.push({ k: 'cap', a: add(at(0.72 * L0), mul(perp, -0.12 * s)), b: add(at(0.72 * L0), mul(perp, 0.12 * s)), ra: 0.08 * s, rb: 0.08 * s, c });
      else parts.push({ k: 'ball', p: at(0.75 * L0), r: 0.08 * s, c });
      break;
    }
    case 'spear': case 'staff': case 'scythe': case 'wand': case 'lantern': {
      const ln = (w.kind === 'wand' ? 0.4 : w.kind === 'lantern' ? 0.35 : 1.45) * L0;
      parts.push({ k: 'cap', a: at(w.kind === 'wand' || w.kind === 'lantern' ? -0.05 : -0.55 * L0), b: at(ln), ra: 0.024 * s, rb: 0.02 * s, c: c2 });
      if (w.kind === 'spear') parts.push({ k: 'poly', c, two: true, pts: [add(at(ln), mul(perp, 0.04 * s)), at(ln + 0.25 * s), add(at(ln), mul(perp, -0.04 * s))] });
      if (w.kind === 'staff') { parts.push({ k: 'ball', p: at(ln + 0.06 * s), r: 0.07 * s, c: g ?? c, glow: !!g }); parts.push({ k: 'cap', a: at(ln - 0.08 * s), b: at(ln + 0.02 * s), ra: 0.04 * s, rb: 0.05 * s, c }); }
      if (w.kind === 'wand') parts.push({ k: 'ball', p: at(ln), r: 0.04 * s, c: g ?? c, glow: !!g });
      if (w.kind === 'lantern') { parts.push({ k: 'ball', p: add(at(ln), [0, 0, -0.12 * s]), r: 0.07 * s, c: g ?? '#ffb347', glow: true }); }
      if (w.kind === 'scythe') {
        const head = at(ln);
        const bdir = norm(add(mul(perp, 1), mul(dir, -0.25)));
        parts.push({ k: 'poly', c, two: true, glow: !!g, pts: [head, add(head, add(mul(bdir, 0.55 * s), mul(dir, -0.05))), add(head, add(mul(bdir, 0.35 * s), mul(dir, -0.12 * s))), add(head, mul(dir, -0.08 * s))] });
      }
      break;
    }
    case 'bow': {
      // Bogen steht quer zur Schussrichtung (dir = Schussrichtung)
      const upv = norm(cross(perp, dir));
      const a = add(hand, mul(upv, 0.55 * s)), b = add(hand, mul(upv, -0.55 * s));
      const m1 = add(add(hand, mul(upv, 0.3 * s)), mul(dir, 0.1 * s)), m2 = add(add(hand, mul(upv, -0.3 * s)), mul(dir, 0.1 * s));
      parts.push({ k: 'cap', a, b: m1, ra: 0.018 * s, rb: 0.024 * s, c: c2 });
      parts.push({ k: 'cap', a: m1, b: m2, ra: 0.026 * s, rb: 0.026 * s, c: c2 });
      parts.push({ k: 'cap', a: m2, b, ra: 0.024 * s, rb: 0.018 * s, c: c2 });
      parts.push({ k: 'cap', a, b, ra: 0.006, rb: 0.006, c: '#d8d2c4' });
      break;
    }
    case 'crossbow': {
      parts.push({ k: 'cap', a: at(-0.15 * s), b: at(0.45 * s), ra: 0.035 * s, rb: 0.03 * s, c: c2 });
      parts.push({ k: 'cap', a: add(at(0.38 * s), mul(perp, -0.3 * s)), b: add(at(0.38 * s), mul(perp, 0.3 * s)), ra: 0.02 * s, rb: 0.02 * s, c });
      break;
    }
    case 'claw': {
      for (let i = -1; i <= 1; i++) parts.push({ k: 'cap', a: add(hand, mul(perp, i * 0.03)), b: add(at(0.22 * s), mul(perp, i * 0.05)), ra: 0.012 * s, rb: 0.003, c });
      break;
    }
    case 'none': break;
  }
}
/** Schild am linken Unterarm, Vorderseite in Blickrichtung */
export function shieldParts(parts: Drawable[], sh: ShieldLook, hand: V3, _dir: V3, fwd: V3, s = 1): void {
  const n = sh.kind === 'tower' ? 4 : 10;
  const rad = (sh.kind === 'tower' ? 0.34 : sh.kind === 'buckler' ? 0.17 : 0.26) * s;
  const tall = sh.kind === 'tower' ? 1.6 : 1;
  const c0 = add(hand, mul(fwd, 0.08 * s));
  const side = norm(cross([0, 0, 1], fwd));
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (sh.kind === 'tower' ? Math.PI / 4 : 0);
    pts.push(add(c0, add(mul(side, Math.cos(a) * rad), [0, 0, Math.sin(a) * rad * tall])));
  }
  parts.push({ k: 'poly', pts, c: sh.c, two: true, z: 0.05 });
  parts.push({ k: 'ball', p: add(c0, mul(fwd, 0.02)), r: rad * 0.3, c: sh.glow ?? sh.c2 ?? '#c9b26a', glow: !!sh.glow, z: 0.08 });
}

/** Aussehen einer Figur: Mensch oder Tier/Wesen */
export type Look = ({ t: 'human' } & HumanLook) | ({ t: 'beast' } & BeastLook);

// ---------------------------------------------------------------------------------------------
// Bewegungen für Menschen. Jede Animation: Schlüsselbilder über t = 0..1 und Bildzahl.
export interface AnimDef { frames: number; loop?: boolean; keys?: PoseKey[]; fn?: (t: number) => Partial<HPose>; }

const walk = (t: number): Partial<HPose> => {
  const a = t * Math.PI * 2, sw = Math.sin(a), cw = Math.cos(a);
  return {
    root: [0, 0, Math.abs(cw) * 0.03 - 0.02], lean: 8, sway: -0.6 + Math.abs(sw) * 0.2,
    fr: [sw * 0.26, 0.12, Math.max(0, cw) * 0.12], fl: [-sw * 0.26, -0.12, Math.max(0, -cw) * 0.12],
    hr: [0.05 - sw * 0.2, 0.28, 0.88 + Math.abs(sw) * 0.03], hl: [0.05 + sw * 0.2, -0.28, 0.88],
    wr: [10, -40 - sw * 15], twist: sw * 6,
  };
};
const idle = (t: number): Partial<HPose> => {
  const b = Math.sin(t * Math.PI * 2);
  return { root: [0, 0, b * 0.008 - 0.01], hr: [0.12, 0.27, 0.86 + b * 0.01], hl: [0.1, -0.27, 0.86 + b * 0.01], sway: b * 0.15, fr: [0.06, 0.15, 0], fl: [-0.08, -0.13, 0] };
};
/** Kampfhaltung als Basis für Angriffe */
const guard: Partial<HPose> = { fr: [0.16, 0.15, 0], fl: [-0.14, -0.14, 0], root: [0, 0, -0.04], lean: 10, hr: [0.3, 0.22, 1.02], hl: [0.25, -0.22, 0.98], wr: [5, 35], wl: [-15, 20] };

export const HUMAN_ANIMS: Record<string, AnimDef> = {
  idle: { frames: 4, loop: true, fn: idle },
  walk: { frames: 8, loop: true, fn: walk },
  guard: { frames: 1, keys: [{ t: 0, ...guard }] },
  // Tippen: kurzer Hieb nach vorne unten
  tap: { frames: 5, keys: [
    { t: 0, ...guard },
    { t: 0.3, hr: [0.15, 0.35, 1.3], wr: [40, 80], twist: 15, lean: 6 },
    { t: 0.6, hr: [0.5, -0.05, 0.85], wr: [-25, -20], twist: -15, lean: 18 },
    { t: 1, ...guard },
  ] },
  // Ausfall nach vorne
  thrust: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.3, hr: [0.0, 0.3, 1.0], wr: [0, 5], twist: 25, fr: [-0.1, 0.15, 0], lean: 2 },
    { t: 0.55, hr: [0.75, 0.05, 1.1], wr: [0, 0], twist: -20, lean: 28, fr: [0.45, 0.14, 0], fl: [-0.35, -0.14, 0], root: [0.1, 0, -0.1], sway: -0.8 },
    { t: 1, ...guard },
  ] },
  // Hieb nach rechts (Klinge fegt über die rechte Seite)
  side_r: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.3, hr: [0.25, -0.25, 1.2], wr: [-50, 15], twist: -35, lean: 8 },
    { t: 0.6, hr: [0.1, 0.62, 1.0], wr: [110, -5], twist: 45, lean: 14, fr: [0.1, 0.35, 0] },
    { t: 1, ...guard },
  ] },
  side_l: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.3, hr: [0.25, 0.4, 1.2], wr: [60, 15], twist: 35, lean: 8 },
    { t: 0.6, hr: [0.05, -0.45, 1.0], wr: [-115, -5], twist: -50, lean: 14, fl: [0.1, -0.35, 0] },
    { t: 1, ...guard },
  ] },
  // Drehung mit Hieb nach hinten
  spin: { frames: 7, keys: [
    { t: 0, ...guard },
    { t: 0.25, hr: [0.3, -0.2, 1.15], wr: [-40, 10], twist: -40 },
    { t: 0.55, hr: [-0.2, 0.55, 1.05], wr: [150, 0], twist: 120, lean: 12, fr: [-0.2, 0.2, 0], sway: 0.9 },
    { t: 0.8, hr: [-0.55, -0.1, 1.0], wr: [-170, -10], twist: 175, lean: 12, sway: 0.8 },
    { t: 1, ...guard },
  ] },
  // Schwerer Hieb von oben (Halten + Loslassen)
  heavy: { frames: 7, keys: [
    { t: 0, ...guard },
    { t: 0.4, hr: [-0.05, 0.1, 1.55], wr: [0, 120], twist: 10, lean: -8, root: [-0.05, 0, 0] },
    { t: 0.65, hr: [0.6, 0.05, 0.6], wr: [0, -40], twist: -5, lean: 34, fr: [0.4, 0.15, 0], root: [0.12, 0, -0.14] },
    { t: 1, ...guard },
  ] },
  // Aufladen (gehalten): Klinge zurück, Körper gespannt
  charge: { frames: 3, loop: true, fn: (t) => ({ ...guard, hr: [-0.1, 0.25, 1.35 + Math.sin(t * 6.28) * 0.02], wr: [10, 110], twist: 20, lean: -2 }) },
  block: { frames: 1, keys: [{ t: 0, ...guard, hr: [0.35, 0.05, 1.25], wr: [-80, 40], hl: [0.38, -0.12, 1.05], wl: [0, 10], lean: 4, root: [0, 0, -0.08] }] },
  parry: { frames: 5, keys: [
    { t: 0, ...guard, hr: [0.35, 0.05, 1.25], wr: [-80, 40] },
    { t: 0.4, hr: [0.4, 0.45, 1.4], wr: [70, 60], twist: 20 },
    { t: 1, ...guard },
  ] },
  counter: { frames: 6, keys: [
    { t: 0, ...guard, hr: [0.35, 0.05, 1.25], wr: [-80, 40] },
    { t: 0.45, hr: [0.85, 0.0, 1.15], wr: [0, 5], twist: -25, lean: 30, fr: [0.5, 0.14, 0], root: [0.15, 0, -0.1] },
    { t: 1, ...guard },
  ] },
  bash: { frames: 5, keys: [
    { t: 0, ...guard, hl: [0.38, -0.12, 1.05] },
    { t: 0.45, hl: [0.65, -0.05, 1.05], lean: 25, twist: 25, fl: [0.4, -0.14, 0], root: [0.15, 0, -0.08] },
    { t: 1, ...guard },
  ] },
  // Zauber nach vorne (Kugel, Rune)
  cast: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.35, hr: [0.0, 0.35, 1.2], hl: [0.0, -0.35, 1.2], twist: 20, lean: 0 },
    { t: 0.6, hr: [0.7, 0.08, 1.25], hl: [0.7, -0.08, 1.25], wr: [0, 0], wl: [0, 0], twist: -5, lean: 22, fr: [0.3, 0.15, 0] },
    { t: 1, ...guard },
  ] },
  // Aufladen eines Zaubers: Hände sammeln vor der Brust
  gather: { frames: 4, loop: true, fn: (t) => ({ ...guard, hr: [0.32, 0.08 + Math.sin(t * 6.28) * 0.02, 1.15], hl: [0.32, -0.08, 1.15 + Math.cos(t * 6.28) * 0.02], wr: [30, 60], wl: [-30, 60], lean: 2 }) },
  selfcast: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.45, hr: [0.1, 0.25, 1.9], hl: [0.1, -0.25, 1.9], wr: [0, 90], wl: [0, 90], lean: -10, root: [0, 0, 0.02] },
    { t: 1, hr: [0.25, 0.4, 0.9], hl: [0.25, -0.4, 0.9], lean: 6 },
  ] },
  summon: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.35, hr: [0.1, 0.3, 1.6], hl: [0.1, -0.3, 1.6], wr: [0, 80], lean: -6 },
    { t: 0.7, hr: [0.55, 0.15, 0.35], hl: [0.55, -0.15, 0.35], wr: [0, -80], lean: 45, root: [0, 0, -0.25], fr: [0.3, 0.2, 0] },
    { t: 1, ...guard },
  ] },
  draw: { frames: 3, loop: true, fn: (t) => ({ ...guard, hl: [0.62, -0.05, 1.3], wl: [0, 0], hr: [0.0, 0.18, 1.38 + Math.sin(t * 6.28) * 0.01], wr: [0, 0], twist: -35, lean: 2 }) },
  shoot: { frames: 5, keys: [
    { t: 0, ...guard, hl: [0.62, -0.05, 1.3], wl: [0, 0], hr: [0.0, 0.18, 1.38], wr: [0, 0], twist: -35 },
    { t: 0.3, hr: [-0.15, 0.3, 1.38], twist: -35 },
    { t: 1, ...guard },
  ] },
  roll: { frames: 7, keys: [
    { t: 0, lean: 20, root: [0, 0, -0.1] },
    { t: 0.3, lean: 80, root: [0.3, 0, -0.55], hr: [0.4, 0.2, 0.5], hl: [0.4, -0.2, 0.5], fr: [0.0, 0.15, 0.2], fl: [-0.1, -0.15, 0.25] },
    { t: 0.6, lean: 60, root: [0.6, 0, -0.5] },
    { t: 1, lean: 8, root: [0.1, 0, -0.04] },
  ] },
  hit: { frames: 4, keys: [
    { t: 0, ...guard },
    { t: 0.3, lean: -18, root: [-0.12, 0, -0.03], hr: [0.0, 0.4, 0.9], hl: [0.0, -0.4, 0.95], head: [0, 20], sway: 0.6 },
    { t: 1, ...guard },
  ] },
  stagger: { frames: 4, loop: true, fn: (t) => ({ lean: -14 + Math.sin(t * 6.28) * 6, root: [-0.05, Math.sin(t * 6.28) * 0.05, -0.06], hr: [0.0, 0.45, 0.8], hl: [0.0, -0.45, 0.8], head: [Math.sin(t * 6.28) * 20, -15] }) },
  die: { frames: 8, keys: [
    { t: 0, lean: 0 },
    { t: 0.3, lean: -30, root: [-0.1, 0, -0.2], hr: [0.1, 0.5, 1.2], hl: [0.1, -0.5, 1.2], head: [0, 25] },
    { t: 0.75, lean: -85, root: [-0.5, 0, -0.85], hr: [-0.3, 0.6, 0.25], hl: [-0.3, -0.6, 0.25], fr: [0.4, 0.15, 0.05], fl: [0.35, -0.2, 0.05] },
    { t: 1, lean: -90, root: [-0.55, 0, -0.9], hr: [-0.4, 0.65, 0.1], hl: [-0.4, -0.65, 0.1], fr: [0.4, 0.15, 0.05], fl: [0.35, -0.2, 0.05], head: [20, 0] },
  ] },
  transform: { frames: 6, keys: [
    { t: 0, ...guard },
    { t: 0.5, lean: 40, root: [0, 0, -0.3], hr: [0.25, 0.1, 0.9], hl: [0.25, -0.1, 0.9], head: [0, -30] },
    { t: 1, lean: -15, root: [0, 0, 0.05], hr: [0.1, 0.6, 1.6], hl: [0.1, -0.6, 1.6], head: [0, 30] },
  ] },
  talk: { frames: 6, loop: true, fn: (t) => ({ hr: [0.3, 0.3, 1.0 + Math.sin(t * 6.28) * 0.06], wr: [40, 20], hl: [0.1, -0.27, 0.86], head: [Math.sin(t * 6.28) * 8, 0] }) },
  kneel: { frames: 1, keys: [{ t: 0, root: [0, 0, -0.42], lean: 25, fr: [0.3, 0.14, 0], fl: [-0.35, -0.12, 0.0], hr: [0.25, 0.2, 0.55], hl: [0.25, -0.2, 0.55], head: [0, -20] }] },
};

// ---------------------------------------------------------------------------------------------
// Vierbeiner (Wolf, Eber, Hund), Vögel, Kriecher, Schleim, Geister: eigene Bauarten
export interface BeastLook {
  rig: 'quad' | 'bird' | 'spider' | 'blob' | 'wisp' | 'serpent' | 'golem';
  size: number;
  c: string; c2?: string; c3?: string; eyes?: string; eyeGlow?: boolean;
  horns?: string; spikes?: string; mane?: string; glow?: string; legs?: number;
}
export const BEAST_ANIMS: Record<string, AnimDef> = {
  idle: { frames: 4, loop: true }, walk: { frames: 8, loop: true }, atk: { frames: 6 }, atk2: { frames: 6 },
  cast: { frames: 6 }, hit: { frames: 3 }, die: { frames: 7 }, special: { frames: 6 },
};

export function buildBeast(B: BeastLook, anim: string, t: number, time = 0): FrameOut {
  const parts: Drawable[] = [];
  const s = B.size;
  const c2 = B.c2 ?? shadeHex(B.c, 0.7), c3 = B.c3 ?? shadeHex(B.c, 1.25);
  const eyes = B.eyes ?? '#ffcf5a';
  const ph = t * Math.PI * 2;
  const atk = anim === 'atk' || anim === 'atk2' || anim === 'special' || anim === 'cast' ? Math.sin(Math.min(1, t * 1.6) * Math.PI) : 0;
  const dieK = anim === 'die' ? t : 0;
  const hitK = anim === 'hit' ? Math.sin(t * Math.PI) : 0;
  const mv = anim === 'walk' ? 1 : 0;
  switch (B.rig) {
    case 'quad': case 'spider': {
      const legsN = B.rig === 'spider' ? 8 : 4;
      const bodyZ = (B.rig === 'spider' ? 0.35 : 0.55) * s * (1 - dieK * 0.7) + Math.sin(ph * 2) * 0.02 * s * mv;
      const lunge = atk * 0.25 * s - hitK * 0.12 * s;
      const back: V3 = [-0.35 * s + lunge, 0, bodyZ + 0.02 * s], front: V3 = [0.3 * s + lunge, 0, bodyZ + 0.05 * s + atk * 0.05];
      const roll = dieK * 80;
      const rot = (v: V3): V3 => { const c = Math.cos(roll * D), sn = Math.sin(roll * D); return [v[0], v[1] * c - v[2] * sn * 0.3, v[2] * (1 - dieK * 0.6) + v[1] * sn * 0.2]; };
      if (B.rig === 'spider') {
        parts.push({ k: 'ball', p: rot(add(back, [-0.15 * s, 0, 0.05 * s])), r: 0.32 * s, c: B.c, sy: 0.85 });
        parts.push({ k: 'ball', p: rot(front), r: 0.18 * s, c: c2 });
      } else {
        parts.push({ k: 'cap', a: rot(back), b: rot(front), ra: 0.2 * s, rb: 0.23 * s, c: B.c });
        if (B.mane) parts.push({ k: 'cap', a: rot(add(front, [-0.15 * s, 0, 0.12 * s])), b: rot(add(front, [0.1 * s, 0, 0.1 * s])), ra: 0.2 * s, rb: 0.2 * s, c: B.mane });
      }
      for (let i = 0; i < legsN; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const row = B.rig === 'spider' ? Math.floor(i / 2) / 3 : i < 2 ? 1 : 0;
        const hx = B.rig === 'spider' ? (0.15 - row * 0.3) * s + lunge : row ? front[0] - 0.05 * s : back[0] + 0.05 * s;
        const hip: V3 = [hx, side * (B.rig === 'spider' ? 0.15 : 0.13) * s, bodyZ];
        const phase = ph + (i % 2) * Math.PI + row * Math.PI;
        const step = Math.sin(phase) * 0.18 * s * mv;
        const lift = Math.max(0, Math.cos(phase)) * 0.12 * s * mv;
        const foot: V3 = B.rig === 'spider' ? [hx + step + (0.3 - row * 0.6) * s * 0.6, side * 0.55 * s, lift + dieK * 0.3 * s] : [hx + step, side * 0.15 * s, lift];
        const [kn] = ik(hip, foot, (B.rig === 'spider' ? 0.38 : 0.3) * s, (B.rig === 'spider' ? 0.5 : 0.3) * s, B.rig === 'spider' ? [0, side, 1] : row ? [1, 0, 0] : [-1, 0, 0]);
        parts.push({ k: 'cap', a: rot(hip), b: rot(kn), ra: 0.07 * s * (B.rig === 'spider' ? 0.5 : 1), rb: 0.05 * s * (B.rig === 'spider' ? 0.5 : 1), c: c2 });
        parts.push({ k: 'cap', a: rot(kn), b: rot(foot), ra: 0.05 * s * (B.rig === 'spider' ? 0.5 : 1), rb: 0.035 * s, c: c2 });
      }
      // Kopf
      const head: V3 = add(front, [0.22 * s + atk * 0.12 * s, 0, 0.1 * s + (B.rig === 'spider' ? 0 : 0.05 * s) - atk * 0.08 * s]);
      if (B.rig === 'quad') {
        parts.push({ k: 'cap', a: rot(front), b: rot(head), ra: 0.15 * s, rb: 0.13 * s, c: B.c });
        parts.push({ k: 'cap', a: rot(head), b: rot(add(head, [0.2 * s, 0, -0.04 * s - atk * 0.03])), ra: 0.1 * s, rb: 0.06 * s, c: c3 });
        if (atk > 0.3) parts.push({ k: 'cap', a: rot(add(head, [0.05 * s, 0, -0.07 * s])), b: rot(add(head, [0.2 * s, 0, -0.12 * s])), ra: 0.05 * s, rb: 0.03 * s, c: '#5a1f22' });
        for (const sd of [1, -1]) parts.push({ k: 'cap', a: rot(add(head, [-0.03 * s, sd * 0.07 * s, 0.08 * s])), b: rot(add(head, [-0.08 * s, sd * 0.09 * s, 0.2 * s])), ra: 0.04 * s, rb: 0.01, c: c2 });
        // Schwanz
        let p = rot(back);
        for (let i = 0; i < 3; i++) { const q: V3 = add(p, [-0.15 * s, Math.sin(time * 5 + i) * 0.04, 0.05 * s - i * 0.06 * s]); parts.push({ k: 'cap', a: p, b: q, ra: 0.06 * s, rb: 0.045 * s, c: B.c }); p = q; }
      }
      if (B.horns) for (const sd of [1, -1]) parts.push({ k: 'cap', a: rot(add(head, [0, sd * 0.08 * s, 0.05 * s])), b: rot(add(head, [0.12 * s, sd * 0.2 * s, 0.22 * s])), ra: 0.04 * s, rb: 0.008, c: B.horns });
      if (B.spikes) for (let i = 0; i < 4; i++) { const b0: V3 = rot([back[0] + i * 0.18 * s, 0, bodyZ + 0.2 * s]); parts.push({ k: 'cap', a: b0, b: add(b0, [-0.05 * s, 0, 0.18 * s]), ra: 0.04 * s, rb: 0.005, c: B.spikes }); }
      for (const sd of [1, -1]) parts.push({ k: 'dot', p: rot(add(head, [0.09 * s, sd * 0.06 * s, 0.04 * s])), r: 0.025 * s, c: eyes, glow: B.eyeGlow, face: [1, 0, 0] });
      break;
    }
    case 'bird': {
      const flap = Math.sin(ph * (anim === 'idle' ? 1 : 2)) ;
      const z = (0.9 - dieK * 0.85) * s + flap * 0.06 * s - atk * 0.4 * s;
      const body: V3 = [atk * 0.3 * s, 0, z];
      parts.push({ k: 'ball', p: body, r: 0.2 * s, c: B.c, sy: 0.8 });
      const head = add(body, [0.2 * s, 0, 0.1 * s]);
      parts.push({ k: 'ball', p: head, r: 0.12 * s, c: c2 });
      parts.push({ k: 'poly', c: B.c3 ?? '#c9a24a', pts: [add(head, [0.08 * s, -0.04 * s, 0]), add(head, [0.08 * s, 0.04 * s, 0]), add(head, [0.25 * s, 0, -0.04 * s])] });
      parts.push({ k: 'poly', c: c2, two: true, pts: [add(body, [-0.12 * s, -0.08 * s, 0]), add(body, [-0.12 * s, 0.08 * s, 0]), add(body, [-0.42 * s, 0.16 * s, -0.05 * s]), add(body, [-0.42 * s, -0.16 * s, -0.05 * s])] });
      for (const sd of [1, -1]) {
        const tip = add(body, [-0.15 * s, sd * 0.75 * s, flap * 0.45 * s * (1 - dieK)]);
        const mid = add(body, [0.05 * s, sd * 0.4 * s, flap * 0.25 * s]);
        parts.push({ k: 'poly', c: B.c, two: true, pts: [add(body, [0.08 * s, sd * 0.1 * s, 0.02 * s]), mid, tip, add(body, [-0.25 * s, sd * 0.35 * s, flap * 0.1 * s]), add(body, [-0.12 * s, sd * 0.1 * s, 0])] });
      }
      for (const sd of [1, -1]) parts.push({ k: 'dot', p: add(head, [0.08 * s, sd * 0.06 * s, 0.03 * s]), r: 0.022 * s, c: eyes, glow: B.eyeGlow, face: [1, 0, 0] });
      parts.push({ k: 'ball', p: [0, 0, 0.02], r: 0.2 * s * (1 - z / (2 * s)), c: '#000000', z: -5, sy: 0.4 });
      break;
    }
    case 'blob': case 'wisp': {
      const wob = Math.sin(ph) * 0.05;
      const sq = 1 - dieK * 0.8;
      const baseZ = B.rig === 'wisp' ? 0.6 * s + Math.sin(ph) * 0.08 * s : 0;
      const n = B.rig === 'wisp' ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28 + time;
        const r = (B.rig === 'wisp' ? 0.12 : 0.22) * s;
        const p: V3 = [Math.cos(a) * r * 0.6 + atk * 0.15 * s, Math.sin(a) * r * 0.6, baseZ + (0.25 + wob) * s * sq + (B.rig === 'wisp' ? i * 0.04 * s : 0)];
        parts.push({ k: 'ball', p, r: (0.26 - i * 0.02) * s * (B.rig === 'wisp' ? 0.6 : 1) * (1 + atk * 0.2), c: i % 2 ? B.c : c3, glow: B.rig === 'wisp' || !!B.glow });
      }
      parts.push({ k: 'ball', p: [atk * 0.15 * s, 0, baseZ + 0.35 * s * sq], r: 0.3 * s * (B.rig === 'wisp' ? 0.6 : 1), c: B.c, glow: B.rig === 'wisp' });
      if (B.glow) parts.push({ k: 'ball', p: [0, 0, baseZ + 0.35 * s * sq], r: 0.14 * s, c: B.glow, glow: true, z: 0.2 });
      for (const sd of [1, -1]) parts.push({ k: 'dot', p: [0.27 * s * (B.rig === 'wisp' ? 0.6 : 1), sd * 0.08 * s, baseZ + 0.42 * s * sq], r: 0.03 * s, c: eyes, glow: B.eyeGlow, face: [1, 0, 0] });
      break;
    }
    case 'serpent': {
      const segs = 9;
      for (let i = 0; i < segs; i++) {
        const k = i / segs;
        const x = (0.4 - k * 1.1) * s + atk * 0.3 * s * (1 - k);
        const y = Math.sin(ph + k * 5) * 0.18 * s * (1 - k * 0.3);
        const z = (i < 3 ? (0.55 - i * 0.18) * s * (1 - dieK) + atk * 0.2 * s : 0.1 * s);
        parts.push({ k: 'ball', p: [x, y, z], r: (0.17 - k * 0.1) * s, c: i % 2 ? B.c : c2 });
      }
      for (const sd of [1, -1]) parts.push({ k: 'dot', p: [0.52 * s + atk * 0.3 * s, sd * 0.06 * s, 0.6 * s * (1 - dieK) + atk * 0.2 * s], r: 0.025 * s, c: eyes, glow: B.eyeGlow, face: [1, 0, 0] });
      break;
    }
    case 'golem': {
      // grob gebauter Riese aus Brocken: nutzt Menschen-Posen
      const P = samplePose(HUMAN_ANIMS[anim === 'atk' ? 'heavy' : anim === 'atk2' ? 'thrust' : anim === 'special' || anim === 'cast' ? 'summon' : anim === 'hit' ? 'hit' : anim === 'die' ? 'die' : 'guard']?.keys ?? [{ t: 0 }], t);
      if (anim === 'walk') Object.assign(P, walk(t));
      if (anim === 'idle') Object.assign(P, idle(t));
      const out = buildHuman({ h: 1.8 * s, bulk: 1.9, skin: c3, torso: B.c, legs: c2, boots: c2, arms: B.c, gloves: c3, head: 'none', hairStyle: 'bald', eyes, eyeGlow: true, spikes: B.spikes, horns: B.horns }, P, time);
      for (const p of out.parts) if (p.k === 'ball' && !p.glow) p.sy = 0.9;
      if (B.glow) out.parts.push({ k: 'ball', p: [0.1 * s, 0, 1.35 * s], r: 0.1 * s, c: B.glow, glow: true, z: 0.3 });
      return out;
    }
  }
  return { parts, held: [null, null] };
}
