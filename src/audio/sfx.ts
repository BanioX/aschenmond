/**
 * Klangeffekte von Aschenmond, alle prozedural (keine Samples).
 * Klangwelt: Metall, Holz, Stein, Glas, Glocken, Wind. Jeder Effekt hat eine Mindestpause,
 * ein Limit gleichzeitiger Instanzen und (außer wichtigen Signalen und Oberfläche) einen Platz
 * im globalen Stimmen-Pool. Drosselung wird geprüft, bevor Knoten entstehen, damit 80 Gegner
 * die Ausgabe nicht überlasten.
 */
import type { Sfx, SfxOpts } from './api';
import type { Synth } from './synth';
import { ELEMS, type Elem } from '../core/types';

/** Spielt den Effekt ab Zeit t in den Ausgang o; liefert die Dauer in s */
type Play = (s: Synth, o: AudioNode, t: number, p: number, v: number) => number;

interface Def {
  /** Mindestpause zwischen zwei Starts in ms */
  gap: number;
  /** höchstens so viele gleichzeitig */
  max: number;
  /** wichtig: zählt nicht gegen den globalen Pool */
  vip?: boolean;
  /** zufällige Tonhöhen-Streuung (± Anteil) */
  vr: number;
  play: Play;
}

const GLOBAL_VOICES = 18;
const VR = 0.05;
const VR_SOFT = 0.025;
/** Halbtöne als Frequenzfaktor */
const st = (n: number): number => Math.pow(2, n / 12);
const rnd = (a: number, b: number): number => a + Math.random() * (b - a);

// ------------------------------------------------------------------ Bausteine

/** Metallischer Klang: unharmonische Teiltöne mit unterschiedlichem Abklingen */
function clang(s: Synth, o: AudioNode, t: number, f: number, dur: number, vol: number): void {
  const parts: readonly (readonly [number, number, number])[] = [[1, 1, 1], [2.76, 0.6, 0.7], [5.4, 0.35, 0.45], [8.93, 0.2, 0.3]];
  for (const [r, a, d] of parts) s.tone(o, t, { type: 'sine', f: f * r, dur: dur * d, vol: vol * a, a: 0.001 });
}
/** Kirchenglocke: Brummton, Grundton, kleine Terz (Moll-Charakter), Quinte, Oktave */
function bellTone(s: Synth, o: AudioNode, t: number, f: number, dur: number, vol: number): void {
  const parts: readonly (readonly [number, number, number])[] = [[0.5, 0.55, 1], [1, 1, 0.8], [1.19, 0.5, 0.6], [1.5, 0.35, 0.5], [2, 0.4, 0.45], [2.52, 0.2, 0.3], [3.01, 0.15, 0.25]];
  for (const [r, a, d] of parts) s.tone(o, t, { type: 'sine', f: f * r, dur: dur * d, vol: vol * a, a: 0.002, det: rnd(-4, 4) });
}
/** Luftzug: Bandpass-Rauschen mit Sweep */
function whoosh(s: Synth, o: AudioNode, t: number, dur: number, vol: number, f1: number, f2: number, q = 1.2, rate = 1): void {
  s.noise(o, t, { dur, vol, a: dur * 0.35, fl: 'bandpass', fq: f1, fq2: f2, Q: q, rate });
}
/** Dumpfer Schlag: Sinus nach unten + gefiltertes Rauschen */
function thud(s: Synth, o: AudioNode, t: number, f: number, dur: number, vol: number): void {
  s.tone(o, t, { type: 'sine', f, f2: f * 0.45, dur, vol, a: 0.001 });
  s.noise(o, t, { dur: dur * 0.6, vol: vol * 0.5, fl: 'lowpass', fq: 900, fq2: 120, rate: 0.6 });
}
/** Holz: kurzer Resonanzklick */
function wood(s: Synth, o: AudioNode, t: number, f: number, vol: number): void {
  s.tone(o, t, { type: 'triangle', f, f2: f * 0.8, dur: 0.06, vol, a: 0.001 });
  s.noise(o, t, { dur: 0.03, vol: vol * 0.6, fl: 'bandpass', fq: f * 2.2, Q: 4 });
}
/** Glas-Splitter */
function glass(s: Synth, o: AudioNode, t: number, n: number, f: number, vol: number): void {
  for (let i = 0; i < n; i++) s.tone(o, t + i * rnd(0.012, 0.035), { type: 'sine', f: f * rnd(0.8, 1.6), dur: rnd(0.08, 0.2), vol: vol * rnd(0.5, 1), a: 0.001 });
}
/** Tiefe Stimme (Knurren, Stöhnen): Sägezahn durch Tiefpass mit Wackeln */
function growl(s: Synth, o: AudioNode, t: number, f: number, f2: number, dur: number, vol: number, fq = 700): void {
  s.tone(o, t, { type: 'sawtooth', f, f2, dur, vol, a: dur * 0.2, fl: 'lowpass', fq, Q: 6, vib: 40 });
  s.tone(o, t, { type: 'sawtooth', f: f * 1.01, f2: f2 * 0.99, dur, vol: vol * 0.7, a: dur * 0.25, fl: 'lowpass', fq: fq * 0.8, det: 14 });
  s.noise(o, t, { dur, vol: vol * 0.35, a: dur * 0.3, fl: 'bandpass', fq: fq * 0.7, Q: 2, rate: 0.5 });
}
/** Chorartige Fläche aus Sinus-Stapeln (Licht, Altar, Heilung) */
function halo(s: Synth, o: AudioNode, t: number, f: number, dur: number, vol: number, chord: readonly number[] = [0, 4, 7, 12]): void {
  for (const n of chord) {
    s.tone(o, t, { type: 'sine', f: f * st(n), dur, vol, a: dur * 0.3, det: rnd(-6, 6), vib: 8 });
    s.tone(o, t, { type: 'triangle', f: f * st(n) * 2, dur: dur * 0.8, vol: vol * 0.25, a: dur * 0.35 });
  }
}

// ------------------------------------------------------------------ Elemente

/** Wirkung je Element: Zaubern (cast), Einschlag (impact), Aufladen (charge) */
const ELEM_PLAY: Record<Elem, { cast: Play; impact: Play; charge: Play }> = {
  fire: {
    cast(s, o, t, p, v) { whoosh(s, o, t, 0.45, 0.12 * v, 500 * p, 2600 * p, 0.8, 0.7); s.tone(o, t, { type: 'sawtooth', f: 90 * p, f2: 140 * p, dur: 0.35, vol: 0.05 * v, fl: 'lowpass', fq: 400 }); return 0.45; },
    impact(s, o, t, p, v) { s.noise(o, t, { dur: 0.55, vol: 0.14 * v, a: 0.004, fl: 'lowpass', fq: 4200 * p, fq2: 180, rate: 0.75 }); thud(s, o, t, 110 * p, 0.35, 0.12 * v); return 0.55; },
    charge(s, o, t, p, v) { whoosh(s, o, t, 0.6, 0.09 * v, 300 * p, 1800 * p, 1, 0.6); return 0.6; },
  },
  ice: {
    cast(s, o, t, p, v) { glass(s, o, t, 5, 3200 * p, 0.035 * v); s.noise(o, t, { dur: 0.3, vol: 0.05 * v, fl: 'highpass', fq: 6000 }); s.tone(o, t, { type: 'sine', f: 1400 * p, f2: 2600 * p, dur: 0.3, vol: 0.04 * v }); return 0.35; },
    impact(s, o, t, p, v) { glass(s, o, t, 8, 2800 * p, 0.045 * v); s.noise(o, t, { dur: 0.35, vol: 0.09 * v, fl: 'highpass', fq: 3500, fq2: 7000 }); thud(s, o, t, 160 * p, 0.15, 0.06 * v); return 0.4; },
    charge(s, o, t, p, v) { for (let i = 0; i < 6; i++) s.tone(o, t + i * 0.08, { type: 'sine', f: (1800 + i * 300) * p, dur: 0.14, vol: 0.03 * v }); return 0.6; },
  },
  storm: {
    cast(s, o, t, p, v) { s.noise(o, t, { dur: 0.12, vol: 0.13 * v, fl: 'highpass', fq: 2500 }); s.tone(o, t, { type: 'sawtooth', f: 3000 * p, f2: 120 * p, dur: 0.18, vol: 0.06 * v, fl: 'lowpass', fq: 6000 }); s.tone(o, t + 0.05, { type: 'square', f: 60 * p, dur: 0.2, vol: 0.04 * v, fl: 'lowpass', fq: 800 }); return 0.25; },
    impact(s, o, t, p, v) { for (let i = 0; i < 3; i++) s.noise(o, t + i * 0.035, { dur: 0.05, vol: 0.12 * v, fl: 'highpass', fq: 1800 + i * 900 }); s.noise(o, t + 0.05, { dur: 0.6, vol: 0.09 * v, a: 0.01, fl: 'lowpass', fq: 600 * p, fq2: 80, rate: 0.5 }); return 0.65; },
    charge(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 50 * p, f2: 110 * p, dur: 0.6, vol: 0.05 * v, fl: 'bandpass', fq: 900, Q: 5, vib: 60 }); for (let i = 0; i < 4; i++) s.noise(o, t + rnd(0, 0.5), { dur: 0.025, vol: 0.06 * v, fl: 'highpass', fq: 4000 }); return 0.6; },
  },
  earth: {
    cast(s, o, t, p, v) { s.tone(o, t, { type: 'sine', f: 70 * p, f2: 45 * p, dur: 0.5, vol: 0.15 * v, a: 0.02 }); s.noise(o, t, { dur: 0.5, vol: 0.1 * v, a: 0.05, fl: 'lowpass', fq: 500, fq2: 150, rate: 0.4 }); return 0.5; },
    impact(s, o, t, p, v) { thud(s, o, t, 85 * p, 0.6, 0.2 * v); for (let i = 0; i < 4; i++) wood(s, o, t + 0.04 + i * rnd(0.03, 0.07), rnd(180, 320) * p, 0.04 * v); return 0.65; },
    charge(s, o, t, p, v) { s.noise(o, t, { dur: 0.7, vol: 0.11 * v, a: 0.3, fl: 'lowpass', fq: 220, fq2: 500, rate: 0.35 }); s.tone(o, t, { type: 'sine', f: 40 * p, f2: 60 * p, dur: 0.7, vol: 0.1 * v, a: 0.3 }); return 0.7; },
  },
  wind: {
    cast(s, o, t, p, v) { whoosh(s, o, t, 0.5, 0.12 * v, 400 * p, 2400 * p, 4); whoosh(s, o, t + 0.08, 0.4, 0.07 * v, 900 * p, 3200 * p, 6); return 0.5; },
    impact(s, o, t, p, v) { whoosh(s, o, t, 0.5, 0.13 * v, 2800 * p, 500 * p, 3); return 0.5; },
    charge(s, o, t, p, v) { whoosh(s, o, t, 0.7, 0.08 * v, 300 * p, 1500 * p, 7); return 0.7; },
  },
  poison: {
    cast(s, o, t, p, v) { for (let i = 0; i < 5; i++) s.tone(o, t + i * rnd(0.04, 0.08), { type: 'sine', f: rnd(180, 320) * p, f2: rnd(500, 800) * p, dur: 0.07, vol: 0.05 * v }); s.noise(o, t, { dur: 0.35, vol: 0.05 * v, fl: 'lowpass', fq: 700, rate: 0.5 }); return 0.4; },
    impact(s, o, t, p, v) { s.noise(o, t, { dur: 0.3, vol: 0.1 * v, fl: 'lowpass', fq: 1200, fq2: 300 }); for (let i = 0; i < 7; i++) s.tone(o, t + rnd(0, 0.35), { type: 'sine', f: rnd(150, 400) * p, f2: rnd(450, 900) * p, dur: 0.06, vol: 0.045 * v }); return 0.45; },
    charge(s, o, t, p, v) { for (let i = 0; i < 8; i++) s.tone(o, t + i * 0.075, { type: 'sine', f: (160 + i * 25) * p, f2: (420 + i * 40) * p, dur: 0.06, vol: 0.04 * v }); return 0.65; },
  },
  light: {
    cast(s, o, t, p, v) { halo(s, o, t, 523 * p, 0.6, 0.03 * v); bellTone(s, o, t, 1046 * p, 0.8, 0.025 * v); return 0.8; },
    impact(s, o, t, p, v) { halo(s, o, t, 659 * p, 0.5, 0.035 * v, [0, 7, 12, 19]); s.noise(o, t, { dur: 0.25, vol: 0.05 * v, fl: 'highpass', fq: 5000 }); return 0.55; },
    charge(s, o, t, p, v) { halo(s, o, t, 392 * p, 0.7, 0.025 * v, [0, 4, 7]); return 0.7; },
  },
  shadow: {
    // „umgekehrt“: langer Anstieg, harter Abriss
    cast(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 70 * p, f2: 140 * p, dur: 0.45, vol: 0.09 * v, a: 0.42, fl: 'lowpass', fq: 600, Q: 4 }); s.noise(o, t, { dur: 0.45, vol: 0.08 * v, a: 0.42, fl: 'bandpass', fq: 300, fq2: 1200, Q: 1.5, rate: 0.5 }); return 0.46; },
    impact(s, o, t, p, v) { s.tone(o, t, { type: 'sine', f: 55 * p, f2: 30 * p, dur: 0.7, vol: 0.16 * v }); s.noise(o, t, { dur: 0.4, vol: 0.08 * v, a: 0.3, fl: 'lowpass', fq: 400, rate: 0.4 }); s.tone(o, t, { type: 'sawtooth', f: 220 * p, f2: 55 * p, dur: 0.5, vol: 0.04 * v, fl: 'lowpass', fq: 500 }); return 0.7; },
    charge(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 110 * p, f2: 50 * p, dur: 0.7, vol: 0.07 * v, a: 0.6, fl: 'lowpass', fq: 450, Q: 5 }); return 0.7; },
  },
};

// ------------------------------------------------------------------ Effekt-Tabelle

const base: Partial<Record<Sfx, Def>> = {
  // ---------- Nahkampf ----------
  swing: { gap: 40, max: 3, vr: VR, play(s, o, t, p, v) { whoosh(s, o, t, 0.16, 0.09 * v, 900 * p, 2600 * p, 1.4); return 0.16; } },
  swing_heavy: { gap: 60, max: 2, vr: VR, play(s, o, t, p, v) { whoosh(s, o, t, 0.3, 0.12 * v, 350 * p, 1400 * p, 1.2, 0.7); return 0.3; } },
  hit: { gap: 30, max: 5, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 160 * p, 0.12, 0.13 * v); s.noise(o, t, { dur: 0.04, vol: 0.08 * v, fl: 'bandpass', fq: 2200 * p, Q: 1 }); return 0.13; } },
  hit_heavy: { gap: 45, max: 3, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 110 * p, 0.28, 0.2 * v); s.noise(o, t, { dur: 0.08, vol: 0.1 * v, fl: 'bandpass', fq: 1500 * p, Q: 0.8 }); clang(s, o, t, 320 * p, 0.25, 0.025 * v); return 0.3; } },
  crit: { gap: 45, max: 3, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 140 * p, 0.2, 0.16 * v); clang(s, o, t, 880 * p, 0.5, 0.05 * v); s.noise(o, t, { dur: 0.06, vol: 0.09 * v, fl: 'highpass', fq: 3500 }); return 0.5; } },
  block: { gap: 50, max: 3, vr: VR_SOFT, play(s, o, t, p, v) { thud(s, o, t, 95 * p, 0.18, 0.16 * v); wood(s, o, t, 210 * p, 0.07 * v); clang(s, o, t, 260 * p, 0.2, 0.02 * v); return 0.2; } },
  parry: { gap: 60, max: 2, vip: true, vr: VR_SOFT, play(s, o, t, p, v) {
    clang(s, o, t, 1240 * p, 1.1, 0.09 * v); clang(s, o, t + 0.01, 1860 * p, 0.7, 0.045 * v);
    s.noise(o, t, { dur: 0.05, vol: 0.12 * v, fl: 'highpass', fq: 4500 });
    s.tone(o, t + 0.02, { type: 'sine', f: 2480 * p, f2: 2600 * p, dur: 0.6, vol: 0.035 * v }); return 1.1; } },
  guard_break: { gap: 120, max: 1, vip: true, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 80 * p, 0.4, 0.2 * v); glass(s, o, t + 0.02, 6, 900 * p, 0.04 * v); clang(s, o, t, 180 * p, 0.5, 0.05 * v); return 0.5; } },
  stagger: { gap: 80, max: 2, vr: VR, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 420 * p, f2: 210 * p, dur: 0.25, vol: 0.06 * v, vib: 80 }); thud(s, o, t, 120 * p, 0.15, 0.08 * v); return 0.25; } },
  bash: { gap: 60, max: 2, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 75 * p, 0.35, 0.2 * v); wood(s, o, t, 160 * p, 0.09 * v); return 0.35; } },
  // ---------- Fernkampf ----------
  bow_draw: { gap: 120, max: 1, vr: VR_SOFT, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.45, vol: 0.05 * v, a: 0.3, fl: 'bandpass', fq: 600 * p, fq2: 1500 * p, Q: 8 }); s.tone(o, t, { type: 'triangle', f: 90 * p, f2: 130 * p, dur: 0.45, vol: 0.03 * v, a: 0.3 }); return 0.45; } },
  bow_shot: { gap: 40, max: 3, vr: VR, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 180 * p, f2: 90 * p, dur: 0.12, vol: 0.09 * v, vib: 0 }); whoosh(s, o, t + 0.01, 0.18, 0.07 * v, 2500 * p, 1200 * p, 2); return 0.2; } },
  crossbow: { gap: 50, max: 2, vr: VR, play(s, o, t, p, v) { wood(s, o, t, 320 * p, 0.1 * v); clang(s, o, t, 520 * p, 0.15, 0.03 * v); whoosh(s, o, t + 0.01, 0.15, 0.07 * v, 3000 * p, 1600 * p, 2); return 0.18; } },
  arrow_hit: { gap: 30, max: 4, vr: VR, play(s, o, t, p, v) { wood(s, o, t, 260 * p, 0.09 * v); s.noise(o, t, { dur: 0.05, vol: 0.05 * v, fl: 'bandpass', fq: 1800, Q: 2 }); return 0.08; } },
  throw: { gap: 40, max: 3, vr: VR, play(s, o, t, p, v) { whoosh(s, o, t, 0.14, 0.07 * v, 1800 * p, 3600 * p, 2.5); return 0.14; } },
  // ---------- Magie ----------
  charge_up: { gap: 90, max: 2, vip: true, vr: 0, play(s, o, t, p, v) {
    // Aufsteigende Moll-Figur; Stufe über pitch (1, 1.26, 1.5)
    [0, 3, 7].forEach((n, i) => s.tone(o, t + i * 0.05, { type: 'triangle', f: 440 * p * st(n), dur: 0.22, vol: 0.05 * v }));
    bellTone(s, o, t + 0.15, 880 * p, 0.6, 0.02 * v); return 0.6; } },
  rune_charge: { gap: 150, max: 1, vr: VR_SOFT, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 110 * p, f2: 330 * p, dur: 0.6, vol: 0.04 * v, a: 0.2, fl: 'bandpass', fq: 1200, Q: 6, vib: 30 }); halo(s, o, t, 330 * p, 0.6, 0.015 * v, [0, 7]); return 0.6; } },
  rune_release: { gap: 60, max: 2, vr: VR, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 660 * p, f2: 160 * p, dur: 0.3, vol: 0.06 * v, fl: 'lowpass', fq: 3000 }); clang(s, o, t, 740 * p, 0.4, 0.035 * v); return 0.4; } },
  enchant: { gap: 200, max: 1, vr: VR_SOFT, play(s, o, t, p, v) { whoosh(s, o, t, 0.5, 0.06 * v, 400 * p, 2400 * p, 3); clang(s, o, t + 0.2, 990 * p, 0.6, 0.04 * v); return 0.8; } },
  reaction: { gap: 80, max: 2, vip: true, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 70 * p, 0.6, 0.2 * v); s.noise(o, t, { dur: 0.7, vol: 0.12 * v, fl: 'lowpass', fq: 5000, fq2: 200, rate: 0.8 }); bellTone(s, o, t, 311 * p, 1, 0.04 * v); return 1; } },
  summon: { gap: 150, max: 2, vr: VR_SOFT, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.8, vol: 0.08 * v, a: 0.5, fl: 'bandpass', fq: 200, fq2: 900, Q: 3, rate: 0.5 }); s.tone(o, t, { type: 'sawtooth', f: 55 * p, f2: 110 * p, dur: 0.8, vol: 0.06 * v, a: 0.5, fl: 'lowpass', fq: 500 }); bellTone(s, o, t + 0.6, 196 * p, 1.2, 0.04 * v); return 1.2; } },
  unsummon: { gap: 100, max: 2, vr: VR, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.4, vol: 0.06 * v, fl: 'bandpass', fq: 1200 * p, fq2: 200 * p, Q: 2 }); return 0.4; } },
  transform: { gap: 300, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { growl(s, o, t, 70 * p, 140 * p, 0.7, 0.07 * v, 900); s.noise(o, t, { dur: 0.8, vol: 0.1 * v, a: 0.3, fl: 'lowpass', fq: 300, fq2: 3000, rate: 0.6 }); halo(s, o, t + 0.4, 220 * p, 0.6, 0.02 * v, [0, 3, 7]); return 1; } },
  revert: { gap: 300, max: 1, vr: 0, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.5, vol: 0.08 * v, fl: 'lowpass', fq: 3000, fq2: 300, rate: 0.6 }); s.tone(o, t, { type: 'sine', f: 440 * p, f2: 220 * p, dur: 0.5, vol: 0.05 * v }); return 0.5; } },
  heal: { gap: 150, max: 2, vr: VR_SOFT, play(s, o, t, p, v) { halo(s, o, t, 440 * p, 0.8, 0.03 * v, [0, 4, 7, 12]); return 0.8; } },
  buff: { gap: 150, max: 2, vr: VR_SOFT, play(s, o, t, p, v) { [0, 5, 7, 12].forEach((n, i) => s.tone(o, t + i * 0.06, { type: 'triangle', f: 330 * p * st(n), dur: 0.3, vol: 0.04 * v })); return 0.5; } },
  counterspell: { gap: 100, max: 2, vip: true, vr: VR_SOFT, play(s, o, t, p, v) { glass(s, o, t, 6, 1800 * p, 0.05 * v); s.tone(o, t, { type: 'square', f: 880 * p, f2: 110 * p, dur: 0.35, vol: 0.05 * v, fl: 'lowpass', fq: 2500 }); return 0.4; } },
  // ---------- Gestalten ----------
  wolf_bite: { gap: 50, max: 2, vr: VR, play(s, o, t, p, v) { growl(s, o, t, 150 * p, 90 * p, 0.15, 0.06 * v, 1200); wood(s, o, t + 0.06, 500 * p, 0.08 * v); return 0.2; } },
  wolf_howl: { gap: 600, max: 1, vr: VR_SOFT, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 300 * p, f2: 560 * p, glide: 0.5, dur: 1.4, vol: 0.06 * v, a: 0.2, sus: 0.8, rel: 0.5, fl: 'bandpass', fq: 900, Q: 4, vib: 25 }); s.tone(o, t, { type: 'sine', f: 600 * p, f2: 1120 * p, glide: 0.5, dur: 1.4, vol: 0.03 * v, a: 0.2, sus: 0.8, rel: 0.5 }); return 1.4; } },
  crow_caw: { gap: 200, max: 2, vr: VR, play(s, o, t, p, v) { for (let i = 0; i < 2; i++) s.tone(o, t + i * 0.22, { type: 'sawtooth', f: 900 * p, f2: 650 * p, dur: 0.15, vol: 0.05 * v, fl: 'bandpass', fq: 1400, Q: 3 }); return 0.4; } },
  crow_dive: { gap: 150, max: 1, vr: VR, play(s, o, t, p, v) { whoosh(s, o, t, 0.4, 0.12 * v, 3000 * p, 500 * p, 3); return 0.4; } },
  golem_slam: { gap: 120, max: 2, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 60 * p, 0.8, 0.24 * v); for (let i = 0; i < 5; i++) wood(s, o, t + 0.05 + i * 0.05, rnd(120, 240), 0.05 * v); return 0.8; } },
  spirit_drain: { gap: 120, max: 2, vr: VR_SOFT, play(s, o, t, p, v) { s.tone(o, t, { type: 'sine', f: 880 * p, f2: 330 * p, dur: 0.5, vol: 0.05 * v, a: 0.1, vib: 40 }); s.noise(o, t, { dur: 0.5, vol: 0.05 * v, a: 0.2, fl: 'bandpass', fq: 1600, fq2: 400, Q: 5 }); return 0.5; } },
  // ---------- Held ----------
  step: { gap: 180, max: 1, vr: 0.1, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.05, vol: 0.03 * v, fl: 'lowpass', fq: 700 * p }); return 0.05; } },
  roll: { gap: 150, max: 1, vr: VR, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.3, vol: 0.06 * v, a: 0.05, fl: 'lowpass', fq: 900 * p, fq2: 400 }); whoosh(s, o, t, 0.25, 0.04 * v, 600, 1400); return 0.3; } },
  hurt: { gap: 110, max: 1, vip: true, vr: VR, play(s, o, t, p, v) { thud(s, o, t, 130 * p, 0.2, 0.15 * v); s.tone(o, t, { type: 'sawtooth', f: 220 * p, f2: 150 * p, dur: 0.18, vol: 0.05 * v, fl: 'lowpass', fq: 900, Q: 3 }); return 0.2; } },
  death: { gap: 500, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { thud(s, o, t, 90 * p, 0.8, 0.2 * v); bellTone(s, o, t + 0.1, 147 * p, 3, 0.06 * v); return 3; } },
  levelup: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { [0, 3, 7, 12, 15].forEach((n, i) => bellTone(s, o, t + i * 0.12, 392 * p * st(n), 1.4, 0.025 * v)); halo(s, o, t + 0.5, 196 * p, 1.4, 0.02 * v, [0, 7, 12]); return 2; } },
  mastery: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { clang(s, o, t, 660 * p, 1, 0.05 * v); [0, 7, 12].forEach((n, i) => s.tone(o, t + 0.1 + i * 0.1, { type: 'triangle', f: 330 * p * st(n), dur: 0.5, vol: 0.05 * v })); return 1; } },
  potion: { gap: 200, max: 1, vr: VR, play(s, o, t, p, v) { for (let i = 0; i < 4; i++) s.tone(o, t + i * 0.08, { type: 'sine', f: (300 + i * 60) * p, f2: (500 + i * 80) * p, dur: 0.07, vol: 0.05 * v }); halo(s, o, t + 0.3, 523 * p, 0.4, 0.015 * v, [0, 7]); return 0.7; } },
  pickup: { gap: 50, max: 2, vr: VR, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 660 * p, f2: 990 * p, dur: 0.1, vol: 0.05 * v }); return 0.1; } },
  gold: { gap: 50, max: 2, vr: VR, play(s, o, t, p, v) { clang(s, o, t, 2100 * p, 0.25, 0.03 * v); clang(s, o, t + 0.06, 2600 * p, 0.25, 0.025 * v); return 0.3; } },
  no_mana: { gap: 300, max: 1, vr: 0, play(s, o, t, p, v) { s.tone(o, t, { type: 'sine', f: 330 * p, f2: 220 * p, dur: 0.25, vol: 0.05 * v, vib: 50 }); return 0.25; } },
  no_stamina: { gap: 300, max: 1, vr: 0, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.3, vol: 0.05 * v, a: 0.05, fl: 'bandpass', fq: 900 * p, Q: 3 }); return 0.3; } },
  // ---------- Gegner ----------
  foe_tell: { gap: 60, max: 3, vr: VR_SOFT, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 740 * p, f2: 900 * p, dur: 0.18, vol: 0.04 * v }); s.noise(o, t, { dur: 0.15, vol: 0.03 * v, a: 0.1, fl: 'highpass', fq: 3000 }); return 0.18; } },
  foe_tell_red: { gap: 80, max: 2, vip: true, vr: 0, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 160 * p, f2: 320 * p, dur: 0.35, vol: 0.06 * v, a: 0.1, fl: 'lowpass', fq: 1400, Q: 6 }); clang(s, o, t + 0.2, 220 * p, 0.4, 0.03 * v); return 0.4; } },
  foe_die: { gap: 40, max: 4, vr: VR, play(s, o, t, p, v) { s.noise(o, t, { dur: 0.35, vol: 0.08 * v, fl: 'lowpass', fq: 1500, fq2: 150, rate: 0.6 }); s.tone(o, t, { type: 'sawtooth', f: 180 * p, f2: 60 * p, dur: 0.3, vol: 0.04 * v, fl: 'lowpass', fq: 600 }); return 0.35; } },
  foe_hurt: { gap: 40, max: 3, vr: 0.08, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 200 * p, f2: 140 * p, dur: 0.1, vol: 0.035 * v, fl: 'lowpass', fq: 800, Q: 4 }); return 0.1; } },
  foe_shot: { gap: 50, max: 3, vr: VR, play(s, o, t, p, v) { whoosh(s, o, t, 0.2, 0.06 * v, 1600 * p, 700 * p, 2); s.tone(o, t, { type: 'triangle', f: 150 * p, f2: 80 * p, dur: 0.1, vol: 0.05 * v }); return 0.2; } },
  beast_growl: { gap: 300, max: 2, vr: 0.08, play(s, o, t, p, v) { growl(s, o, t, 80 * p, 65 * p, 0.6, 0.06 * v, 600); return 0.6; } },
  undead_moan: { gap: 500, max: 2, vr: 0.08, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 140 * p, f2: 110 * p, dur: 1.1, vol: 0.04 * v, a: 0.3, fl: 'bandpass', fq: 600, Q: 5, vib: 30 }); s.noise(o, t, { dur: 1.1, vol: 0.03 * v, a: 0.4, fl: 'bandpass', fq: 500, Q: 3, rate: 0.4 }); return 1.1; } },
  boss_roar: { gap: 800, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { growl(s, o, t, 55 * p, 40 * p, 1.6, 0.1 * v, 500); s.tone(o, t, { type: 'sine', f: 40 * p, dur: 1.6, vol: 0.12 * v, a: 0.2 }); return 1.6; } },
  boss_phase: { gap: 800, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { bellTone(s, o, t, 110 * p, 3, 0.08 * v); thud(s, o, t, 50 * p, 1, 0.2 * v); s.noise(o, t, { dur: 1.5, vol: 0.06 * v, a: 0.6, fl: 'bandpass', fq: 300, fq2: 2000, Q: 2 }); return 3; } },
  boss_die: { gap: 1000, max: 1, vip: true, vr: 0, play(s, o, t, p, v) {
    growl(s, o, t, 70 * p, 30 * p, 2, 0.08 * v, 500);
    s.noise(o, t, { dur: 2.5, vol: 0.12 * v, a: 0.01, fl: 'lowpass', fq: 3000, fq2: 80, rate: 0.6 });
    [0, 3, 7, 12].forEach((n, i) => bellTone(s, o, t + 1 + i * 0.25, 220 * p * st(n), 3, 0.035 * v)); return 4; } },
  // ---------- Welt ----------
  door: { gap: 300, max: 1, vr: VR, play(s, o, t, p, v) { s.tone(o, t, { type: 'sawtooth', f: 120 * p, f2: 90 * p, dur: 0.6, vol: 0.04 * v, fl: 'bandpass', fq: 500, Q: 8, vib: 60 }); thud(s, o, t + 0.55, 90 * p, 0.3, 0.12 * v); return 0.9; } },
  chest: { gap: 300, max: 1, vr: VR, play(s, o, t, p, v) { wood(s, o, t, 180 * p, 0.1 * v); clang(s, o, t + 0.12, 600 * p, 0.3, 0.03 * v); halo(s, o, t + 0.25, 392 * p, 0.6, 0.02 * v, [0, 4, 7]); return 0.85; } },
  altar: { gap: 500, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { halo(s, o, t, 262 * p, 1.6, 0.03 * v, [0, 7, 12, 15, 19]); bellTone(s, o, t, 524 * p, 2, 0.03 * v); return 2; } },
  save: { gap: 500, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { bellTone(s, o, t, 392 * p, 1.6, 0.04 * v); bellTone(s, o, t + 0.25, 587 * p, 1.6, 0.03 * v); return 1.8; } },
  quest: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { [0, 7, 10].forEach((n, i) => s.tone(o, t + i * 0.1, { type: 'triangle', f: 294 * p * st(n), dur: 0.45, vol: 0.05 * v })); bellTone(s, o, t + 0.3, 588 * p, 1, 0.025 * v); return 1.2; } },
  quest_done: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { [0, 4, 7, 12].forEach((n, i) => bellTone(s, o, t + i * 0.13, 330 * p * st(n), 1.2, 0.03 * v)); halo(s, o, t + 0.4, 165 * p, 1.2, 0.02 * v, [0, 7, 12]); return 1.8; } },
  discover: { gap: 400, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { halo(s, o, t, 294 * p, 1.4, 0.025 * v, [0, 5, 10, 15]); return 1.4; } },
  bell: { gap: 300, max: 2, vr: 0, play(s, o, t, p, v) { bellTone(s, o, t, 196 * p, 4, 0.08 * v); return 4; } },
  smith_hammer: { gap: 120, max: 2, vr: VR, play(s, o, t, p, v) { clang(s, o, t, 1100 * p, 0.6, 0.07 * v); thud(s, o, t, 200 * p, 0.1, 0.06 * v); return 0.6; } },
  buy: { gap: 100, max: 1, vr: 0, play(s, o, t, p, v) { clang(s, o, t, 1800 * p, 0.3, 0.035 * v); clang(s, o, t + 0.07, 2400 * p, 0.3, 0.03 * v); clang(s, o, t + 0.14, 2100 * p, 0.3, 0.025 * v); return 0.45; } },
  sell: { gap: 100, max: 1, vr: 0, play(s, o, t, p, v) { clang(s, o, t, 2400 * p, 0.3, 0.03 * v); clang(s, o, t + 0.08, 1800 * p, 0.3, 0.03 * v); return 0.4; } },
  // ---------- Oberfläche ----------
  ui_click: { gap: 25, max: 2, vip: true, vr: 0, play(s, o, t, p, v) { wood(s, o, t, 900 * p, 0.05 * v); return 0.06; } },
  ui_back: { gap: 40, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { wood(s, o, t, 600 * p, 0.05 * v); wood(s, o, t + 0.05, 450 * p, 0.04 * v); return 0.1; } },
  // Ringmenü-Raster: kurzes, trockenes Klicken (soll bei schnellem Drehen nicht verschmieren)
  ui_tick: { gap: 15, max: 3, vip: true, vr: 0.02, play(s, o, t, p, v) { s.tone(o, t, { type: 'square', f: 2400 * p, dur: 0.012, vol: 0.025 * v, fl: 'bandpass', fq: 3000, Q: 2 }); s.noise(o, t, { dur: 0.01, vol: 0.03 * v, fl: 'highpass', fq: 5000 }); return 0.02; } },
  ui_open: { gap: 100, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { whoosh(s, o, t, 0.2, 0.04 * v, 500 * p, 2000 * p, 2); clang(s, o, t + 0.08, 1320 * p, 0.35, 0.02 * v); return 0.4; } },
  ui_close: { gap: 100, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { whoosh(s, o, t, 0.18, 0.035 * v, 2000 * p, 500 * p, 2); return 0.2; } },
  ui_error: { gap: 150, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { s.tone(o, t, { type: 'square', f: 140 * p, dur: 0.12, vol: 0.04 * v, fl: 'lowpass', fq: 900 }); s.tone(o, t + 0.13, { type: 'square', f: 110 * p, dur: 0.15, vol: 0.04 * v, fl: 'lowpass', fq: 900 }); return 0.3; } },
  ui_select: { gap: 40, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { clang(s, o, t, 1500 * p, 0.3, 0.03 * v); wood(s, o, t, 700 * p, 0.04 * v); return 0.3; } },
  dialog_next: { gap: 60, max: 1, vip: true, vr: 0, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 520 * p, f2: 600 * p, dur: 0.06, vol: 0.03 * v }); return 0.06; } },
  // Sprech-Blips: Stimmlage über pitch (NpcDef.voice)
  text_blip: { gap: 45, max: 1, vip: true, vr: 0.06, play(s, o, t, p, v) { s.tone(o, t, { type: 'triangle', f: 260 * p, dur: 0.035, vol: 0.022 * v, fl: 'lowpass', fq: 1500 }); return 0.04; } },
};

// Element-Klänge einsetzen
for (const e of ELEMS) {
  const ep = ELEM_PLAY[e];
  base[`cast_${e}`] = { gap: 50, max: 3, vr: VR, play: ep.cast };
  base[`impact_${e}`] = { gap: 40, max: 4, vr: VR, play: ep.impact };
  base[`charge_${e}`] = { gap: 120, max: 2, vr: VR_SOFT, play: ep.charge };
}

const DEFS = base as Record<Sfx, Def>;
export const SFX_NAMES: readonly Sfx[] = Object.keys(DEFS) as Sfx[];

/** Abspiel-Verwaltung mit Drosselung, Pool und festen Stereo-Positionen (keine Knoten pro Aufruf) */
export class SfxBank {
  private last = new Map<Sfx, number>();
  private ends = new Map<Sfx, number[]>();
  private pool: number[] = [];
  private pans: { pos: number; node: AudioNode }[] = [];
  /** Tonhöhen-Faktor (Zeitlupe) */
  pitch = 1;

  constructor(private readonly synth: Synth, private readonly out: AudioNode) {
    const ctx = synth.ctx;
    if (typeof ctx.createStereoPanner === 'function') {
      for (const pos of [-0.8, -0.4, 0.4, 0.8]) {
        const n = ctx.createStereoPanner();
        n.pan.value = pos;
        n.connect(out);
        this.pans.push({ pos, node: n });
      }
    }
  }

  /** Belegte Plätze im globalen Pool */
  busy(): number {
    const now = this.synth.ctx.currentTime;
    this.pool = this.pool.filter((e) => e > now);
    return this.pool.length;
  }

  play(name: Sfx, opts?: SfxOpts): boolean {
    const d = DEFS[name];
    if (!d) return false;
    const ctx = this.synth.ctx;
    const now = ctx.currentTime;
    const ms = now * 1000;
    const l = this.last.get(name);
    if (l !== undefined && ms - l < d.gap) return false;
    const ends = (this.ends.get(name) ?? []).filter((e) => e > now);
    if (ends.length >= d.max) { this.ends.set(name, ends); return false; }
    if (!d.vip && this.busy() >= GLOBAL_VOICES) return false;
    this.last.set(name, ms);
    const p = (opts?.pitch ?? 1) * this.pitch * (1 + (Math.random() * 2 - 1) * d.vr);
    const v = Math.max(0, Math.min(2, opts?.vol ?? 1));
    const dest = this.dest(opts?.pan);
    const dur = d.play(this.synth, dest, now + 0.005, p, v);
    ends.push(now + dur);
    this.ends.set(name, ends);
    if (!d.vip) this.pool.push(now + dur);
    return true;
  }

  private dest(pan: number | undefined): AudioNode {
    if (pan === undefined || !this.pans.length || Math.abs(pan) < 0.2) return this.out;
    let best = this.pans[0];
    for (const p of this.pans) if (Math.abs(p.pos - pan) < Math.abs(best.pos - pan)) best = p;
    return best.node;
  }
}
