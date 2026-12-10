/**
 * Prozedurale, düster-orchestrale Musik.
 *
 * Instrumente aus Code: Chor (Sägezähne durch Vokal-Formantfilter), Streicher (verstimmte
 * Sägezähne mit Vibrato, weichem Anstieg), Glocken (unharmonische Teiltöne), Zupfinstrumente
 * (Laute/Harfe: Dreieck + Sägezahn mit schnell schließendem Filter), Orgel (Sinus-Register),
 * Bordun, Pauken und große Trommeln, Tropfen.
 *
 * Jeder Track wird aus seinem Seed generativ gespielt: Abschnitte von 8 Takten wählen eine
 * Akkordfolge aus dem Vorrat des Tracks, die Melodie wird je Abschnitt neu erfunden, mit
 * wiederkehrendem Motiv (A A' B A). Ein Lookahead-Scheduler plant Schlag für Schlag voraus.
 * Die Kampfschicht (Ostinato + Trommeln) läuft über einen eigenen Bus, dessen Pegel setCombat steuert.
 */
import type { Track } from './api';
import { mtof, type Synth } from './synth';

// ---------------------------------------------------------------- Zufall (deterministisch)
type Rng = () => number;
function rngOf(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mod = (a: number, n: number): number => ((a % n) + n) % n;

// ---------------------------------------------------------------- Tonleitern
const AEOL = [0, 2, 3, 5, 7, 8, 10];
const DOR = [0, 2, 3, 5, 7, 9, 10];
const PHRY = [0, 1, 3, 5, 7, 8, 10];
const HARM = [0, 2, 3, 5, 7, 8, 11];
const ION = [0, 2, 4, 5, 7, 9, 11];
const MIXO = [0, 2, 4, 5, 7, 9, 10];
/** Stufe d der Leiter über root als MIDI */
const dm = (root: number, sc: readonly number[], d: number): number => root + sc[mod(d, sc.length)] + 12 * Math.floor(d / sc.length);

// ---------------------------------------------------------------- Track-Definitionen
type Vowel = 'a' | 'o' | 'u' | 'e';
type Lead = 'strings' | 'choir' | 'pluck' | 'bell' | 'organ' | 'none';
type Drums = 'none' | 'slow' | 'march' | 'drive';
interface TrackDef {
  bpm: number; root: number; scale: readonly number[];
  /** Vorrat an Akkordfolgen (Stufen, je 1 Akkord pro chordBars Takte) */
  progs: readonly (readonly number[])[];
  chordBars: number;
  drone: number; choir: number; strings: number; bells: number; pluck: number; organ: number; drips: number;
  drums: Drums; lead: Lead; vowel: Vowel;
  /** Dichte der Melodie 0..1 (Anteil gespielter Schläge) */
  density: number;
  /** Hall-Anteil */
  verb: number;
  seed: number;
  /** einmal abspielen, dann still (Tod) */
  once?: boolean;
}

const T = (d: Partial<TrackDef> & Pick<TrackDef, 'bpm' | 'root' | 'scale' | 'progs' | 'seed'>): TrackDef => ({
  chordBars: 2, drone: 0, choir: 0, strings: 0, bells: 0, pluck: 0, organ: 0, drips: 0,
  drums: 'none', lead: 'strings', vowel: 'a', density: 0.5, verb: 0.5, ...d,
});

export const TRACKS: Record<Exclude<Track, 'none'>, TrackDef> = {
  title: T({ bpm: 58, root: 50, scale: AEOL, progs: [[0, 5, 3, 4], [0, 3, 6, 4], [0, 5, 6, 4]], drone: 0.8, choir: 1, strings: 0.6, bells: 0.8, lead: 'strings', vowel: 'a', density: 0.45, verb: 0.75, seed: 101 }),
  yard: T({ bpm: 76, root: 55, scale: DOR, progs: [[0, 3, 0, 4], [0, 6, 3, 4]], chordBars: 1, drone: 0.4, strings: 0.35, pluck: 1, lead: 'pluck', density: 0.55, verb: 0.35, seed: 202 }),
  town1: T({ bpm: 84, root: 57, scale: DOR, progs: [[0, 6, 3, 4], [0, 3, 6, 0], [5, 6, 0, 4]], chordBars: 1, drone: 0.3, strings: 0.5, bells: 0.3, pluck: 1, lead: 'pluck', density: 0.6, verb: 0.4, seed: 303 }),
  town2: T({ bpm: 70, root: 52, scale: AEOL, progs: [[0, 5, 2, 6], [0, 3, 4, 0]], choir: 0.4, strings: 0.6, pluck: 0.9, lead: 'strings', vowel: 'o', density: 0.45, verb: 0.5, seed: 404 }),
  town3: T({ bpm: 66, root: 48, scale: MIXO, progs: [[0, 6, 3, 0], [3, 0, 6, 4], [0, 4, 6, 3]], strings: 0.7, bells: 0.6, pluck: 0.6, choir: 0.3, lead: 'bell', density: 0.4, verb: 0.55, seed: 505 }),
  wild1: T({ bpm: 58, root: 50, scale: AEOL, progs: [[0, 5, 0, 6], [0, 3, 5, 4]], drone: 0.9, strings: 0.7, choir: 0.35, bells: 0.25, lead: 'strings', vowel: 'u', density: 0.3, verb: 0.65, seed: 606 }),
  wild2: T({ bpm: 54, root: 47, scale: PHRY, progs: [[0, 1, 0, 6], [0, 5, 1, 0]], drone: 1, choir: 0.6, bells: 0.5, strings: 0.4, lead: 'bell', vowel: 'o', density: 0.25, verb: 0.75, seed: 707 }),
  wild3: T({ bpm: 50, root: 42, scale: HARM, progs: [[0, 5, 4, 0], [0, 3, 1, 4]], drone: 1, choir: 0.7, strings: 0.6, bells: 0.3, lead: 'choir', vowel: 'a', density: 0.3, verb: 0.8, seed: 808 }),
  dungeon1: T({ bpm: 48, root: 49, scale: PHRY, progs: [[0, 1, 0, 1], [0, 6, 1, 0]], drone: 1, choir: 0.5, drips: 1, drums: 'slow', lead: 'none', vowel: 'u', density: 0.2, verb: 0.85, seed: 909 }),
  dungeon2: T({ bpm: 46, root: 45, scale: AEOL, progs: [[0, 5, 1, 0], [0, 3, 5, 4]], drone: 1, organ: 0.6, drips: 0.8, drums: 'slow', lead: 'organ', density: 0.2, verb: 0.85, seed: 1010 }),
  dungeon3: T({ bpm: 44, root: 51, scale: PHRY, progs: [[0, 1, 4, 0], [0, 6, 1, 1]], drone: 1, choir: 0.8, bells: 0.4, drips: 0.5, drums: 'slow', lead: 'choir', vowel: 'o', density: 0.25, verb: 0.9, seed: 1111 }),
  boss: T({ bpm: 112, root: 50, scale: HARM, progs: [[0, 5, 6, 4], [0, 1, 0, 4], [0, 3, 5, 4]], chordBars: 1, drone: 0.7, choir: 1, strings: 0.8, bells: 0.3, drums: 'drive', lead: 'strings', vowel: 'a', density: 0.7, verb: 0.5, seed: 1212 }),
  final: T({ bpm: 96, root: 48, scale: HARM, progs: [[0, 5, 3, 4], [0, 6, 5, 4], [0, 1, 6, 4]], chordBars: 1, drone: 0.8, choir: 1, organ: 0.9, strings: 0.7, bells: 0.5, drums: 'march', lead: 'organ', vowel: 'a', density: 0.65, verb: 0.65, seed: 1313 }),
  ending: T({ bpm: 64, root: 53, scale: ION, progs: [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4]], strings: 0.9, choir: 0.6, bells: 0.5, pluck: 0.4, lead: 'strings', vowel: 'a', density: 0.45, verb: 0.7, seed: 1414 }),
  death: T({ bpm: 52, root: 45, scale: PHRY, progs: [[0, 1, 0]], drone: 0.8, choir: 0.8, bells: 1, lead: 'none', vowel: 'o', density: 0, verb: 0.9, seed: 1515, once: true }),
};

// ---------------------------------------------------------------- Instrumente
const FORMANTS: Record<Vowel, readonly [number, number, number]> = { a: [800, 1150, 2900], o: [450, 800, 2830], u: [325, 700, 2530], e: [400, 1700, 2600] };

export class Instruments {
  constructor(private readonly s: Synth) {}
  private get ctx(): BaseAudioContext { return this.s.ctx; }

  /** Chorstimme: zwei verstimmte Sägezähne durch drei Formantfilter, weicher Anstieg */
  choir(dest: AudioNode, t: number, m: number, dur: number, vol: number, vowel: Vowel): void {
    const c = this.ctx;
    const f = mtof(m);
    const env = c.createGain();
    const v = Math.max(0.0001, vol);
    const a = Math.min(0.8, dur * 0.35), r = Math.min(1.2, dur * 0.4);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(v, t + a);
    env.gain.setValueAtTime(v, t + dur - r);
    env.gain.linearRampToValueAtTime(0.0001, t + dur);
    const filters: BiquadFilterNode[] = [];
    const fm = FORMANTS[vowel];
    for (let i = 0; i < 3; i++) {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = fm[i]; bp.Q.value = 7 + i * 2;
      bp.connect(env);
      filters.push(bp);
    }
    const oscs: OscillatorNode[] = [];
    for (const det of [-9, 9]) {
      const o = c.createOscillator();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(det, t);
      for (const bp of filters) o.connect(bp);
      o.start(t); o.stop(t + dur + 0.05);
      oscs.push(o);
    }
    env.connect(dest);
    this.s.own(oscs[0]);
    this.s.own(oscs[1], ...filters, env);
  }

  /** Streicher: zwei Sägezähne, Tiefpass, Vibrato */
  strings(dest: AudioNode, t: number, m: number, dur: number, vol: number, bright = 1800): void {
    const f = mtof(m), a = Math.min(0.35, dur * 0.3);
    this.s.tone(dest, t, { type: 'sawtooth', f, dur, vol, a, sus: 0.85, rel: Math.min(0.5, dur * 0.3), fl: 'lowpass', fq: bright, Q: 0.7, vib: 14, det: -6 });
    this.s.tone(dest, t, { type: 'sawtooth', f, dur, vol: vol * 0.8, a: a * 1.2, sus: 0.85, rel: Math.min(0.5, dur * 0.3), fl: 'lowpass', fq: bright * 0.9, Q: 0.7, vib: 10, det: 7 });
  }

  /** Kurzer Streicher-Strich (Ostinato) */
  spiccato(dest: AudioNode, t: number, m: number, vol: number): void {
    this.s.tone(dest, t, { type: 'sawtooth', f: mtof(m), dur: 0.16, vol, a: 0.008, fl: 'lowpass', fq: 2200, fq2: 700, Q: 1 });
  }

  /** Glocke: Brummton, Grundton, Moll-Terz, Quinte, Oktave … */
  bell(dest: AudioNode, t: number, m: number, dur: number, vol: number): void {
    const f = mtof(m);
    const parts: readonly (readonly [number, number, number])[] = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.45, 0.6], [1.5, 0.3, 0.5], [2, 0.35, 0.4], [2.52, 0.15, 0.25], [3.01, 0.12, 0.2]];
    for (const [r, a, d] of parts) this.s.tone(dest, t, { type: 'sine', f: f * r, dur: dur * d, vol: vol * a, a: 0.003 });
  }

  /** Zupfinstrument (Laute/Harfe) */
  pluck(dest: AudioNode, t: number, m: number, vol: number, dur = 1.2): void {
    const f = mtof(m);
    this.s.tone(dest, t, { type: 'triangle', f, dur, vol, a: 0.003 });
    this.s.tone(dest, t, { type: 'sawtooth', f, dur: dur * 0.5, vol: vol * 0.45, a: 0.002, fl: 'lowpass', fq: 3200, fq2: 350, Q: 2 });
  }

  /** Orgel: Sinus-Register 8', 4', 2 2/3' */
  organ(dest: AudioNode, t: number, m: number, dur: number, vol: number): void {
    const f = mtof(m);
    this.s.tone(dest, t, { type: 'sine', f, dur, vol, a: 0.05, sus: 0.95, rel: 0.25 });
    this.s.tone(dest, t, { type: 'sine', f: f * 2, dur, vol: vol * 0.5, a: 0.05, sus: 0.95, rel: 0.25 });
    this.s.tone(dest, t, { type: 'triangle', f: f * 3, dur, vol: vol * 0.18, a: 0.06, sus: 0.9, rel: 0.25 });
  }

  /** Bordun: tiefer, dunkler Sägezahn mit leisem Sinus */
  drone(dest: AudioNode, t: number, m: number, dur: number, vol: number): void {
    const f = mtof(m);
    this.s.tone(dest, t, { type: 'sawtooth', f, dur, vol, a: dur * 0.3, sus: 0.9, rel: dur * 0.3, fl: 'lowpass', fq: 260, Q: 1.5, det: -4 });
    this.s.tone(dest, t, { type: 'sine', f: f / 2, dur, vol: vol * 1.2, a: dur * 0.3, sus: 0.9, rel: dur * 0.3 });
  }

  /** Pauke */
  timpani(dest: AudioNode, t: number, m: number, vol: number): void {
    const f = mtof(m);
    this.s.tone(dest, t, { type: 'sine', f: f * 1.5, f2: f, glide: 0.05, dur: 1.2, vol, a: 0.003 });
    this.s.noise(dest, t, { dur: 0.25, vol: vol * 0.35, fl: 'lowpass', fq: 500, fq2: 120, rate: 0.5 });
  }

  /** Große Trommel (Kampf) */
  bigDrum(dest: AudioNode, t: number, vol: number): void {
    this.s.tone(dest, t, { type: 'sine', f: 75, f2: 38, dur: 0.6, vol, a: 0.002 });
    this.s.noise(dest, t, { dur: 0.15, vol: vol * 0.4, fl: 'lowpass', fq: 900, fq2: 150, rate: 0.6 });
  }

  /** Rahmentrommel/Schlag auf Fell (Nebenschlag) */
  frame(dest: AudioNode, t: number, vol: number): void {
    this.s.noise(dest, t, { dur: 0.12, vol, fl: 'bandpass', fq: 420, Q: 1.5, rate: 0.7 });
    this.s.tone(dest, t, { type: 'sine', f: 180, f2: 120, dur: 0.12, vol: vol * 0.5 });
  }

  /** Wassertropfen in der Höhle */
  drip(dest: AudioNode, t: number, vol: number, rnd: number): void {
    const f = 1400 + rnd * 1400;
    this.s.tone(dest, t, { type: 'sine', f, f2: f * 1.8, dur: 0.09, vol, a: 0.001 });
  }
}

// ---------------------------------------------------------------- Abspieler eines Tracks

interface Note { beat: number; len: number; deg: number; }

class Player {
  private beat = 0;
  private nextT: number;
  private rng: Rng;
  private prog: readonly number[] = [];
  private melody: Note[] = [];
  private motif: Note[] = [];
  private section = 0;
  stopped = false;
  private finished = false;

  constructor(
    readonly name: Exclude<Track, 'none'>,
    readonly def: TrackDef,
    private readonly ins: Instruments,
    /** trockene und hallige Spur; beide werden beim Wechsel ausgeblendet */
    private readonly dry: GainNode,
    private readonly wet: GainNode,
    private readonly combat: AudioNode,
    start: number,
  ) {
    this.rng = rngOf(def.seed);
    this.nextT = start;
    this.newSection();
  }

  private get barBeats(): number { return 4; }

  /** Abschnitt (8 Takte): Akkordfolge wählen, Melodie mit Motiv erfinden */
  private newSection(): void {
    const d = this.def, r = this.rng;
    this.prog = d.progs[Math.floor(r() * d.progs.length)];
    // Motiv: 2 Takte, Schritte in der Leiter, beginnt auf Akkordton
    if (this.section % 2 === 0 || !this.motif.length) {
      const m: Note[] = [];
      let deg = [0, 2, 4][Math.floor(r() * 3)] + 7;
      let b = 0;
      while (b < 8) {
        const len = [1, 1, 2, 2, 0.5, 3][Math.floor(r() * 6)];
        if (r() < d.density + 0.25) m.push({ beat: b, len: Math.min(len, 8 - b), deg });
        b += len;
        deg += [-2, -1, -1, 1, 1, 2, 0, 3, -3][Math.floor(r() * 9)];
        deg = Math.max(4, Math.min(12, deg));
      }
      this.motif = m;
    }
    // Melodie über 8 Takte: A A' B A
    const mel: Note[] = [];
    const vary = (n: Note): Note => ({ ...n, deg: n.deg + (r() < 0.3 ? [-1, 1, 2][Math.floor(r() * 3)] : 0) });
    for (const n of this.motif) mel.push(n);
    for (const n of this.motif) mel.push({ ...vary(n), beat: n.beat + 8 });
    for (const n of this.motif) mel.push({ ...n, beat: n.beat + 16, deg: n.deg + 2 + (r() < 0.5 ? 1 : -1) });
    for (const n of this.motif) mel.push({ ...n, beat: n.beat + 24 });
    // ausdünnen nach Dichte
    this.melody = mel.filter(() => r() < Math.max(0.15, d.density + 0.3));
    this.section++;
  }

  /** Plant alles bis zum Zeitpunkt `until` */
  schedule(now: number, until: number, combat: number, slow: number): void {
    const d = this.def;
    if (this.finished) return;
    const pitch = Math.pow(2, -(1 - slow) / 12);
    const beatLen = 60 / (d.bpm * (0.75 + 0.25 * slow));
    // Zeitgeber hing (Hintergrund-Tab): verpasste Schläge überspringen statt nachzuholen
    while (this.nextT < now - 0.1) {
      this.beat++;
      this.nextT += beatLen;
      if (this.beat % 32 === 0) { if (d.once) { this.finished = true; return; } this.newSection(); }
    }
    while (this.nextT < until) {
      this.beatAt(this.beat, this.nextT, beatLen, combat, pitch);
      this.beat++;
      this.nextT += beatLen;
      if (this.beat % 32 === 0) {
        if (d.once) { this.finished = true; return; }
        this.newSection();
      }
    }
  }

  private beatAt(beat: number, t: number, B: number, combat: number, pitch: number): void {
    const d = this.def, r = this.rng, ins = this.ins;
    const bar = Math.floor(beat / this.barBeats), inBar = beat % this.barBeats, inSec = beat % 32;
    const cb = d.chordBars;
    const chordIdx = Math.floor(bar / cb) % this.prog.length;
    const chord = this.prog[chordIdx];
    const P = (m: number): number => m + 12 * Math.log2(pitch);
    const deg = (x: number, oct = 0): number => P(dm(d.root, d.scale, x) + 12 * oct);
    const chordStart = inBar === 0 && bar % cb === 0;
    const chordLen = B * this.barBeats * cb;
    const once = d.once;
    // Tod: kurze absteigende Figur und Glocke, danach Stille
    if (once) {
      if (beat === 0) {
        ins.bell(this.wet, t, deg(0, 0), 6, 0.05 * d.bells);
        ins.drone(this.dry, t, deg(0, -1), B * 12, 0.05 * d.drone);
        [4, 3, 1, 0].forEach((x, i) => ins.choir(this.wet, t + i * B * 1.5, deg(chord + x, 0), B * 2.2, 0.035 * d.choir, d.vowel));
      }
      return;
    }
    // Bordun alle 4 Takte
    if (d.drone && inBar === 0 && bar % 4 === 0) ins.drone(this.dry, t, deg(0, -2), B * 16 + 0.5, 0.045 * d.drone);
    // Akkordflächen
    if (chordStart) {
      const tones = [chord, chord + 2, chord + 4];
      if (d.choir) for (const x of tones) ins.choir(this.wet, t, deg(x, 0), chordLen + 0.3, 0.022 * d.choir, d.vowel);
      if (d.strings && d.lead !== 'strings') for (const x of tones) ins.strings(this.dry, t, deg(x, -1), chordLen + 0.2, 0.016 * d.strings);
      else if (d.strings) ins.strings(this.dry, t, deg(chord, -1), chordLen + 0.2, 0.02 * d.strings, 900);
      if (d.organ && d.lead !== 'organ') for (const x of tones) ins.organ(this.dry, t, deg(x, -1), chordLen, 0.018 * d.organ);
      else if (d.organ) ins.organ(this.dry, t, deg(chord, -2), chordLen, 0.025 * d.organ);
    }
    // Zupf-Arpeggio in Achteln
    if (d.pluck) {
      const pat = [0, 2, 4, 7, 4, 2, 4, 7];
      for (let h = 0; h < 2; h++) {
        const i = inBar * 2 + h;
        if (r() < 0.82) ins.pluck(this.dry, t + h * B / 2, deg(chord + pat[i % pat.length], -1), 0.03 * d.pluck * (h === 0 ? 1 : 0.7));
      }
    }
    // Glocken: auf Akkordwechsel, zufällig
    if (d.bells && chordStart && r() < 0.35 + d.bells * 0.3) ins.bell(this.wet, t + (r() < 0.5 ? 0 : B * 2), deg(chord + [0, 2, 4][Math.floor(r() * 3)], 1), 4, 0.022 * d.bells);
    // Tropfen
    if (d.drips && r() < 0.3 * d.drips) ins.drip(this.wet, t + r() * B, 0.02 * d.drips, r());
    // Trommeln
    if (d.drums === 'slow' && inBar === 0 && bar % 2 === 0) ins.timpani(this.dry, t, deg(0, -2), 0.12);
    if (d.drums === 'march') {
      if (inBar === 0 || inBar === 2) ins.timpani(this.dry, t, deg(inBar === 0 ? 0 : 4, -2), 0.11);
      if (inBar === 1 || inBar === 3) ins.frame(this.dry, t, 0.05);
    }
    if (d.drums === 'drive') {
      ins.bigDrum(this.dry, t, inBar === 0 ? 0.16 : 0.1);
      if (inBar === 1 || inBar === 3) ins.frame(this.dry, t + B / 2, 0.06);
      if (inBar === 3) ins.frame(this.dry, t + B * 0.75, 0.05);
    }
    // Melodie
    if (d.lead !== 'none') {
      for (const n of this.melody) {
        if (Math.floor(n.beat) !== inSec) continue;
        const nt = t + (n.beat - Math.floor(n.beat)) * B;
        const len = n.len * B;
        const m = deg(n.deg, -1);
        switch (d.lead) {
          case 'strings': ins.strings(this.dry, nt, m, len + 0.1, 0.03, 2400); break;
          case 'choir': ins.choir(this.wet, nt, m, len + 0.3, 0.03, d.vowel); break;
          case 'pluck': ins.pluck(this.dry, nt, m + 12, 0.04, Math.max(0.6, len)); break;
          case 'bell': ins.bell(this.wet, nt, m + 12, 3, 0.025); break;
          case 'organ': ins.organ(this.dry, nt, m, len, 0.028); break;
        }
      }
    }
    // Kampfschicht: Ostinato (Achtel) und Trommeln, eigener Bus
    if (combat > 0.02) {
      const root = deg(chord, -1), fifth = deg(chord + 4, -1);
      for (let h = 0; h < 2; h++) ins.spiccato(this.combat, t + h * B / 2, (inBar * 2 + h) % 4 === 3 ? fifth : root, 0.035);
      if (inBar === 0 || inBar === 2) ins.bigDrum(this.combat, t, 0.13);
      if (inBar === 2) ins.bigDrum(this.combat, t + B / 2, 0.09);
      if (combat > 0.6 && (inBar === 1 || inBar === 3)) ins.frame(this.combat, t, 0.07);
    }
  }

  /** Ausblenden und nach dem Ausklingen abbauen */
  fadeOut(now: number, dur: number): void {
    this.stopped = true;
    for (const bus of [this.dry, this.wet]) {
      const g = bus.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(0.0001, now + dur);
    }
    // Nach dem Ausklingen (Hall, lange Glocken) abbauen
    setTimeout(() => { try { this.dry.disconnect(); this.wet.disconnect(); } catch { /* schon getrennt */ } }, (dur + 6) * 1000);
  }
}

// ---------------------------------------------------------------- Sequencer

const LOOKAHEAD = 0.35;
const TICK_MS = 60;
const FADE = 2.2;

export class Music {
  current: Track = 'none';
  private player: Player | null = null;
  /** ausklingende Tracks: Endzeit */
  private old: number[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly ins: Instruments;
  private readonly combatBus: GainNode;
  private combat = 0;
  slow = 1;

  constructor(private readonly synth: Synth, private readonly out: AudioNode, private readonly verb: AudioNode) {
    this.ins = new Instruments(synth);
    const c = synth.ctx;
    this.combatBus = c.createGain();
    this.combatBus.gain.value = 0;
    this.combatBus.connect(out);
  }

  players(): number {
    const now = this.synth.ctx.currentTime;
    this.old = this.old.filter((e) => e > now);
    return (this.player ? 1 : 0) + this.old.length;
  }

  play(track: Track): void {
    if (track === this.current) return;
    const c = this.synth.ctx;
    const now = c.currentTime;
    if (this.player) { this.player.fadeOut(now, FADE); this.old.push(now + FADE); this.player = null; }
    this.current = track;
    if (track !== 'none') {
      const def = TRACKS[track];
      // je Spur: Fade-Gain → Ausgang und Hall-Send (hallige Spur stärker)
      const mk = (send: number): GainNode => {
        const bus = c.createGain();
        bus.gain.setValueAtTime(0.0001, now);
        bus.gain.linearRampToValueAtTime(1, now + 1.5);
        bus.connect(this.out);
        const s = c.createGain();
        s.gain.value = send;
        bus.connect(s);
        s.connect(this.verb);
        return bus;
      };
      this.player = new Player(track, def, this.ins, mk(def.verb * 0.35), mk(def.verb), this.combatBus, now + 0.1);
    }
    this.ensureTimer();
    this.tick();
  }

  /** Kampf-Intensität 0..1 */
  setCombat(v: number): void {
    this.combat = v;
    const c = this.synth.ctx;
    const g = this.combatBus.gain;
    g.cancelScheduledValues(c.currentTime);
    g.setTargetAtTime(v * 0.9, c.currentTime, v > g.value ? 0.6 : 1.8);
  }

  private ensureTimer(): void {
    if (this.timer !== null) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  tick(): void {
    const c = this.synth.ctx;
    if (c.state === 'closed') { this.stop(); return; }
    // angehalten: nichts planen (die Zeit steht ohnehin)
    if (c.state !== 'running') return;
    const now = c.currentTime;
    if (this.player) this.player.schedule(now, now + LOOKAHEAD, this.combat, this.slow);
    else if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
  }

  stop(): void {
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null; }
    this.player = null;
  }
}
