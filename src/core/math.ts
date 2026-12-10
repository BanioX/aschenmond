/** Kleine Mathe-Helfer und die Iso-Projektion. Welt-Einheit = 1 Feld (~1 m). */
export const TAU = Math.PI * 2;
/** Breite/Höhe einer Bodenraute in Pixeln (2:1-Isometrie) */
export const TW = 64, TH = 32;
/** Pixel je Welt-Einheit im Puppen-Raum (passt zur Raute: Einheit entlang Welt-X = (32,16) px) */
export const PPU = Math.hypot(TW / 2, TH / 2) / Math.hypot(Math.SQRT1_2, 0.5 * Math.SQRT1_2);

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => t * t * (3 - 2 * t);
/** Winkel auf (-PI, PI] */
export function wrap(a: number): number { while (a > Math.PI) a -= TAU; while (a <= -Math.PI) a += TAU; return a; }
export const angDiff = (a: number, b: number): number => Math.abs(wrap(a - b));
/** Winkel weich nachführen (max rate rad/s) */
export function turnTo(a: number, target: number, maxStep: number): number {
  const d = wrap(target - a);
  return Math.abs(d) <= maxStep ? target : a + Math.sign(d) * maxStep;
}

/** Welt → Bildschirm (Pixel, Ursprung beliebig) */
export const isoX = (x: number, y: number): number => (x - y) * (TW / 2);
export const isoY = (x: number, y: number, z = 0): number => (x + y) * (TH / 2) - z * PPU * 0.866;
/** Bildschirm-Richtung (z. B. Joystick) → Welt-Richtung, normiert */
export function screenToWorldDir(sx: number, sy: number, out: { x: number; y: number }): void {
  const wx = sx / TW + sy / TH, wy = sy / TH - sx / TW;
  const l = Math.hypot(wx, wy);
  if (l < 1e-6) { out.x = 0; out.y = 0; return; }
  out.x = wx / l; out.y = wy / l;
}
/** Welt-Winkel → Winkel im Bildschirm (für Pfeile, Effekte) */
export function worldAngleToScreen(a: number): number {
  const x = Math.cos(a), y = Math.sin(a);
  return Math.atan2((x + y) * (TH / 2), (x - y) * (TW / 2));
}
/** Welt-Blickwinkel → Puppen-Richtung 0..7 (0 = Osten auf dem Bildschirm, im Uhrzeigersinn) */
export function dir8(worldAngle: number): number {
  const phi = worldAngle + Math.PI / 4;
  return ((Math.round(phi / (Math.PI / 4)) % 8) + 8) % 8;
}
