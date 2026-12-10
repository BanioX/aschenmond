/**
 * Audio-Schicht von Aschenmond: reine WebAudio-API, alles prozedural (keine Samples).
 *
 * Mischpult:
 *   Musik-Tracks ─→ music ─→ duck ─┐
 *   Klangeffekte ─→ sfx ───────────┼─→ master ─→ Kompressor ─→ Ausgang
 *   Umgebung ────→ amb ────────────┘
 *   Hall (Faltung, erzeugte Impulsantwort) bekommt Sends aus Musik und Effekten und läuft in
 *   den jeweiligen Bus zurück, damit die Lautstärkeregler auch den Hall regeln.
 *
 * Der AudioContext entsteht erst in unlock() (Autoplay-Regeln). Vorher sind alle Aufrufe
 * No-ops; Einstellungen werden gemerkt und beim Entsperren übernommen. Ohne WebAudio (Node)
 * wirft nichts.
 */
import type { Ambience, AudioApi, Sfx, SfxOpts, Track } from './api';
import { Music } from './music';
import { SfxBank, SFX_NAMES } from './sfx';
import { Ambient } from './ambience';
import { Synth } from './synth';

interface Rig {
  ctx: AudioContext;
  synth: Synth;
  master: GainNode;
  comp: DynamicsCompressorNode;
  music: GainNode;
  duck: GainNode;
  sfx: GainNode;
  amb: GainNode;
  bank: SfxBank;
  seq: Music;
  ambient: Ambient;
  an?: AnalyserNode;
}

let rig: Rig | null = null;
let failed = false;

const st = {
  music: 0.7,
  sfx: 0.8,
  amb: 0.6,
  ducked: false,
  paused: false,
  track: 'none' as Track,
  ambience: 'none' as Ambience,
  combat: 0,
  slow: 1,
};

const DUCK = 0.35;
const noop = (): void => {};
const clamp01 = (x: number): number => (x > 0 ? (x < 1 ? x : 1) : 0);
/** Regler wirken quadratisch (gehörrichtiger als linear) */
const curve = (v: number): number => { const x = clamp01(v); return x * x; };

/** Impulsantwort für den Hall: Stereo-Rauschen mit exponentiellem Abklingen, dunkler werdend */
function impulse(ctx: AudioContext, sec: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * sec);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const x = i / len;
      // einfacher Tiefpass, der mit der Zeit stärker wird (Höhen klingen schneller ab)
      const k = 0.65 + x * 0.3;
      lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
      d[i] = lp * Math.pow(1 - x, 2.4) * 2.2;
    }
  }
  return b;
}

function build(): Rig | null {
  const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const AC = g.AudioContext ?? g.webkitAudioContext;
  if (typeof AC !== 'function') return null;
  let ctx: AudioContext;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return null; } }
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(ctx.destination);
  const master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
  const duck = ctx.createGain(); duck.gain.value = st.ducked ? DUCK : 1; duck.connect(master);
  const music = ctx.createGain(); music.gain.value = curve(st.music); music.connect(duck);
  const sfx = ctx.createGain(); sfx.gain.value = curve(st.sfx); sfx.connect(master);
  const amb = ctx.createGain(); amb.gain.value = curve(st.amb); amb.connect(master);
  // Hall: eine Faltung je Bus wäre teuer; Musik bekommt die große, Effekte eine kurze
  const verbM = ctx.createConvolver(); verbM.buffer = impulse(ctx, 3.2); verbM.connect(music);
  const verbS = ctx.createConvolver(); verbS.buffer = impulse(ctx, 1.4);
  const verbSIn = ctx.createGain(); verbSIn.gain.value = 0.18; verbSIn.connect(verbS); verbS.connect(sfx);
  const sfxIn = ctx.createGain(); sfxIn.connect(sfx); sfxIn.connect(verbSIn);
  const synth = new Synth(ctx);
  const bank = new SfxBank(synth, sfxIn);
  bank.pitch = sfxPitch(st.slow);
  const seq = new Music(synth, music, verbM);
  seq.slow = st.slow;
  const ambient = new Ambient(synth, amb);
  return { ctx, synth, master, comp, music, duck, sfx, amb, bank, seq, ambient };
}

/** Zeitlupe senkt die Effekte nur dezent */
const sfxPitch = (slow: number): number => Math.pow(2, -(1 - slow) * 2 / 12);

/** iOS: ein stiller Puffer innerhalb der Nutzergeste schaltet die Ausgabe frei */
function kick(ctx: AudioContext): void {
  const b = ctx.createBufferSource();
  b.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  b.connect(ctx.destination);
  b.onended = () => b.disconnect();
  b.start(0);
}

function ramp(p: AudioParam, ctx: AudioContext, v: number, tc = 0.06): void {
  const now = ctx.currentTime;
  p.cancelScheduledValues(now);
  p.setTargetAtTime(v, now, tc);
}

export const audio: AudioApi = {
  unlock(): void {
    try {
      if (!rig) {
        if (failed) return;
        rig = build();
        if (!rig) { failed = true; return; }
        if (st.combat > 0) rig.seq.setCombat(st.combat);
        if (st.track !== 'none') rig.seq.play(st.track);
        if (st.ambience !== 'none') rig.ambient.set(st.ambience);
        if (st.paused) { rig.ctx.suspend().catch(noop); return; }
      }
      if (st.paused) return;
      if (rig.ctx.state !== 'running') { kick(rig.ctx); rig.ctx.resume().catch(noop); }
    } catch { /* nie werfen */ }
  },

  sfx(name: Sfx, opts?: SfxOpts): void {
    const r = rig;
    if (r === null || st.paused) return;
    try { r.bank.play(name, opts); } catch { /* nie werfen */ }
  },

  music(track: Track): void {
    st.track = track;
    const r = rig;
    if (r === null) return;
    try { r.seq.play(track); } catch { /* nie werfen */ }
  },

  setCombat(v: number): void {
    const x = clamp01(Number.isFinite(v) ? v : 0);
    // nur merkliche Änderungen weitergeben (wird ggf. jedes Bild aufgerufen)
    if (Math.abs(x - st.combat) < 0.02 && !(x === 0 && st.combat !== 0)) return;
    st.combat = x;
    const r = rig;
    if (r === null) return;
    try { r.seq.setCombat(x); } catch { /* nie werfen */ }
  },

  ambience(a: Ambience): void {
    st.ambience = a;
    const r = rig;
    if (r === null) return;
    try { r.ambient.set(a); } catch { /* nie werfen */ }
  },

  setVolumes(music: number, sfx: number, ambience: number): void {
    if (Number.isFinite(music)) st.music = clamp01(music);
    if (Number.isFinite(sfx)) st.sfx = clamp01(sfx);
    if (Number.isFinite(ambience)) st.amb = clamp01(ambience);
    const r = rig;
    if (r === null) return;
    try {
      ramp(r.music.gain, r.ctx, curve(st.music), 0.03);
      ramp(r.sfx.gain, r.ctx, curve(st.sfx), 0.03);
      ramp(r.amb.gain, r.ctx, curve(st.amb), 0.03);
    } catch { /* nie werfen */ }
  },

  setPaused(p: boolean): void {
    if (st.paused === p) return;
    st.paused = p;
    const r = rig;
    if (r === null) return;
    try { if (p) r.ctx.suspend().catch(noop); else r.ctx.resume().catch(noop); } catch { /* nie werfen */ }
  },

  setDucked(d: boolean): void {
    if (st.ducked === d) return;
    st.ducked = d;
    const r = rig;
    if (r === null) return;
    try { ramp(r.duck.gain, r.ctx, d ? DUCK : 1, 0.15); } catch { /* nie werfen */ }
  },

  setSlow(f: number): void {
    const x = Number.isFinite(f) ? Math.max(0.25, Math.min(1, f)) : 1;
    st.slow = x;
    const r = rig;
    if (r === null) return;
    try { r.seq.slow = x; r.bank.pitch = sfxPitch(x); } catch { /* nie werfen */ }
  },
};

/** Nur für Tests und Debug-Overlays, nicht Teil der AudioApi. */
export const audioDebug = {
  /** Zustand: Context, laufende Quellen, Tracks, belegter SFX-Pool */
  state(): { ctx: AudioContextState | 'none'; live: number; made: number; players: number; pool: number; track: Track; ambience: Ambience; combat: number; time: number } {
    const r = rig;
    if (!r) return { ctx: 'none', live: 0, made: 0, players: 0, pool: 0, track: st.track, ambience: st.ambience, combat: st.combat, time: 0 };
    return {
      ctx: r.ctx.state, live: r.synth.live, made: r.synth.made, players: r.seq.players(), pool: r.bank.busy(),
      track: r.seq.current, ambience: r.ambient.current, combat: st.combat, time: r.ctx.currentTime,
    };
  },
  /** Spitzenpegel (0..1) am Ausgang hinter dem Kompressor */
  level(): number {
    const r = rig;
    if (!r) return 0;
    if (!r.an) { r.an = r.ctx.createAnalyser(); r.an.fftSize = 2048; r.comp.connect(r.an); }
    const buf = new Float32Array(r.an.fftSize);
    r.an.getFloatTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
    return peak;
  },
  /** Planer sofort laufen lassen (Tests) */
  tick(): void { if (rig) { rig.seq.tick(); rig.ambient.tick(); } },
  names: SFX_NAMES,
};
