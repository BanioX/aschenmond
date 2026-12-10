/**
 * Feste Palette von Aschenmond (48 Farben + transparent). Alle Atlas-Sprites zeichnen nur mit diesen Indizes.
 * Stil: schwarzbraune Konturen, geschwärztes Silber, warmes Gold und Leder, kaltes Mondblau, Asche.
 * Rampen laufen dunkel → hell; shade() in pix.ts nutzt sie für Licht von oben links.
 */
export const PALETTE: readonly string[] = [
  '#00000000', // 0  transparent
  '#0e090c', // 1  Kontur (Schwarzbraun)
  '#17121c', // 2  Nacht
  '#241c2a', // 3
  '#342a3a', // 4  Dämmerung
  '#4a4050', // 5
  '#6a6070', // 6  Asche
  '#948a94', // 7
  '#c2b8bc', // 8  Asche hell
  '#ece4dc', // 9  Knochenweiß
  '#1e2328', // 10 Stahl dunkel (geschwärztes Silber)
  '#353d45', // 11
  '#56616b', // 12 Stahl
  '#8692a0', // 13
  '#c3ccd6', // 14 Silber hell
  '#3a2410', // 15 Bronze dunkel
  '#6e4818', // 16
  '#a8742a', // 17 Gold
  '#d6a84a', // 18
  '#f4dc8a', // 19 Gold hell
  '#2a170e', // 20 Holz dunkel
  '#4a2a18', // 21
  '#6e4428', // 22 Leder
  '#966640', // 23
  '#c09060', // 24 Holz hell
  '#dcc49a', // 25 Pergament
  '#2e0c10', // 26 Weinrot dunkel
  '#5a141c', // 27
  '#8e2228', // 28 Blutrot
  '#c43a34', // 29
  '#e0682a', // 30 Glut
  '#ffa040', // 31 Orange
  '#ffd878', // 32 Flammengelb
  '#0e1a30', // 33 Mondblau dunkel
  '#1e3a66', // 34
  '#3a6aa8', // 35 Mondblau
  '#6aa8e0', // 36
  '#b0e0ff', // 37 Eis
  '#142616', // 38 Moos dunkel
  '#2a4a22', // 39
  '#4a7a32', // 40 Moos
  '#84b844', // 41 Giftgrün
  '#c4e870', // 42
  '#1e1030', // 43 Schatten
  '#3a1e5a', // 44
  '#6a3a96', // 45 Violett
  '#a070d0', // 46
  '#d8b0ff', // 47
  '#fff6dc', // 48 Licht
];

/** Benannte Indizes */
export const C = {
  _: 0, ink: 1, night: 2, dusk: 3, slate: 4, smoke: 5, ash: 6, ashL: 7, pale: 8, bone: 9,
  steelD: 10, steelM: 11, steel: 12, steelL: 13, silver: 14,
  bronzeD: 15, bronze: 16, gold: 17, goldL: 18, goldH: 19,
  woodD: 20, wood: 21, leather: 22, leatherL: 23, woodL: 24, parch: 25,
  wineD: 26, wine: 27, blood: 28, red: 29, ember: 30, orange: 31, flame: 32,
  moonD: 33, moonM: 34, moon: 35, moonL: 36, ice: 37,
  mossD: 38, mossM: 39, moss: 40, venom: 41, venomL: 42,
  shadow: 43, shadowM: 44, violet: 45, violetL: 46, lilac: 47, light: 48,
} as const;

export function rgba(i: number): [number, number, number, number] {
  const h = PALETTE[i];
  if (!h || i === 0) return [0, 0, 0, 0];
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
}

/** Farbrampen (dunkel → hell) für Schattierung */
export const RAMPS: Record<string, number[]> = {
  grey: [2, 3, 4, 5, 6, 7, 8, 9],
  steel: [10, 11, 12, 13, 14],
  gold: [15, 16, 17, 18, 19],
  wood: [20, 21, 22, 23, 24, 25],
  blood: [26, 27, 28, 29, 30, 31, 32, 48],
  moon: [33, 34, 35, 36, 37],
  moss: [38, 39, 40, 41, 42],
  shadow: [43, 44, 45, 46, 47],
};

/** Ein Ton dunkler / heller innerhalb seiner Rampe */
export function darker(c: number): number {
  for (const r of Object.values(RAMPS)) { const i = r.indexOf(c); if (i > 0) return r[i - 1]; if (i === 0) return c; }
  return c <= 2 ? 1 : c;
}
export function lighter(c: number): number {
  for (const r of Object.values(RAMPS)) { const i = r.indexOf(c); if (i >= 0 && i < r.length - 1) return r[i + 1]; if (i >= 0) return c; }
  return c === 1 ? 2 : c;
}
