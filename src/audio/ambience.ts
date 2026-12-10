/**
 * Umgebungsklang: ein dauerhaftes Rausch-Bett je Ort (eigene, wiederverwendete Knoten) plus
 * zufällige Einzelereignisse (Vögel, Grillen, Frösche, Tropfen, Knistern, Hämmern …), die ein
 * Zeitgeber kurz vorausplant. Wechsel blenden weich über.
 */
import type { Ambience } from './api';
import type { Synth } from './synth';

interface Bed { fl: BiquadFilterType; fq: number; Q: number; vol: number; rate: number; /** langsame Filterbewegung (Böen) */ sweep: number; }
interface AmbDef { beds: Bed[]; /** Ereignisse pro Sekunde je Art */ events: [Ev, number][]; }
type Ev = 'bird' | 'cricket' | 'frog' | 'bubble' | 'drip' | 'crackle' | 'murmur' | 'hammer' | 'creak' | 'gust' | 'howl' | 'chime' | 'thunder';

const DEFS: Record<Exclude<Ambience, 'none'>, AmbDef> = {
  wind: { beds: [{ fl: 'bandpass', fq: 500, Q: 0.8, vol: 0.05, rate: 0.6, sweep: 0.6 }], events: [['gust', 0.08], ['creak', 0.02]] },
  rain: { beds: [{ fl: 'highpass', fq: 1800, Q: 0.5, vol: 0.06, rate: 1, sweep: 0.1 }, { fl: 'lowpass', fq: 600, Q: 0.5, vol: 0.04, rate: 0.5, sweep: 0.1 }], events: [['drip', 1.2], ['thunder', 0.012]] },
  forest: { beds: [{ fl: 'bandpass', fq: 900, Q: 0.6, vol: 0.02, rate: 0.7, sweep: 0.4 }], events: [['bird', 0.35], ['cricket', 0.25], ['creak', 0.03]] },
  marsh: { beds: [{ fl: 'lowpass', fq: 500, Q: 0.7, vol: 0.03, rate: 0.5, sweep: 0.3 }], events: [['frog', 0.4], ['bubble', 0.5], ['cricket', 0.15]] },
  cave: { beds: [{ fl: 'lowpass', fq: 220, Q: 1, vol: 0.05, rate: 0.35, sweep: 0.2 }], events: [['drip', 0.6], ['creak', 0.02]] },
  town: { beds: [{ fl: 'bandpass', fq: 700, Q: 0.7, vol: 0.02, rate: 0.6, sweep: 0.2 }], events: [['murmur', 0.5], ['hammer', 0.08], ['bird', 0.08], ['chime', 0.01]] },
  fire: { beds: [{ fl: 'lowpass', fq: 900, Q: 0.6, vol: 0.035, rate: 0.6, sweep: 0.3 }], events: [['crackle', 3]] },
  void: { beds: [{ fl: 'lowpass', fq: 140, Q: 3, vol: 0.06, rate: 0.3, sweep: 0.5 }, { fl: 'bandpass', fq: 2400, Q: 8, vol: 0.012, rate: 0.4, sweep: 0.7 }], events: [['howl', 0.05], ['chime', 0.04]] },
  snow: { beds: [{ fl: 'bandpass', fq: 1100, Q: 1.2, vol: 0.04, rate: 0.5, sweep: 0.7 }], events: [['gust', 0.12], ['howl', 0.02]] },
};

const LOOK = 0.5;
const TICK_MS = 120;
const FADE = 2.5;

interface Live { gain: GainNode; srcs: AudioScheduledSourceNode[]; nodes: AudioNode[]; }

export class Ambient {
  current: Ambience = 'none';
  private live: Live | null = null;
  private evOut: GainNode;
  private timer: ReturnType<typeof setInterval> | null = null;
  private planned = 0;

  constructor(private readonly s: Synth, private readonly out: AudioNode) {
    this.evOut = s.ctx.createGain();
    this.evOut.connect(out);
  }

  set(a: Ambience): void {
    if (a === this.current) return;
    const c = this.s.ctx, now = c.currentTime;
    if (this.live) {
      const old = this.live;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0.0001, now + FADE);
      for (const src of old.srcs) { try { src.stop(now + FADE + 0.1); } catch { /* schon gestoppt */ } }
      setTimeout(() => { for (const n of [...old.srcs, ...old.nodes, old.gain]) { try { n.disconnect(); } catch { /* egal */ } } }, (FADE + 0.5) * 1000);
      this.live = null;
    }
    this.current = a;
    if (a === 'none') { if (this.timer !== null) { clearInterval(this.timer); this.timer = null; } return; }
    const def = DEFS[a];
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    gain.connect(this.out);
    const live: Live = { gain, srcs: [], nodes: [] };
    for (const b of def.beds) {
      const src = c.createBufferSource();
      src.buffer = this.s.noiseBuf;
      src.loop = true;
      src.playbackRate.value = b.rate;
      const fl = c.createBiquadFilter();
      fl.type = b.fl; fl.frequency.value = b.fq; fl.Q.value = b.Q;
      const g = c.createGain();
      g.gain.value = b.vol;
      // Böen: langsamer Oszillator bewegt die Filterfrequenz
      if (b.sweep > 0) {
        const lfo = c.createOscillator();
        lfo.frequency.value = 0.05 + Math.random() * 0.08;
        const lg = c.createGain();
        lg.gain.value = b.fq * b.sweep * 0.6;
        lfo.connect(lg); lg.connect(fl.frequency);
        lfo.start(now);
        live.srcs.push(lfo);
        live.nodes.push(lg);
      }
      src.connect(fl); fl.connect(g); g.connect(gain);
      src.start(now, Math.random() * 1.5);
      live.srcs.push(src);
      live.nodes.push(fl, g);
    }
    this.live = live;
    this.planned = now;
    if (this.timer === null) this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  tick(): void {
    const c = this.s.ctx;
    if (c.state !== 'running' || this.current === 'none') return;
    const now = c.currentTime;
    if (this.planned < now) this.planned = now;
    const until = now + LOOK;
    const def = DEFS[this.current as Exclude<Ambience, 'none'>];
    const span = until - this.planned;
    if (span <= 0) return;
    for (const [ev, rate] of def.events) {
      // Poisson-artig: erwartete Anzahl im Zeitfenster
      let n = rate * span;
      while (n > 0) {
        if (Math.random() < Math.min(1, n)) this.event(ev, this.planned + Math.random() * span);
        n -= 1;
      }
    }
    this.planned = until;
  }

  private event(ev: Ev, t: number): void {
    const s = this.s, o = this.evOut, r = Math.random;
    switch (ev) {
      case 'bird': {
        const f = 2200 + r() * 1800, n = 2 + Math.floor(r() * 4);
        for (let i = 0; i < n; i++) s.tone(o, t + i * 0.09, { type: 'sine', f: f * (1 + r() * 0.2), f2: f * (0.8 + r() * 0.5), dur: 0.07, vol: 0.012 });
        break;
      }
      case 'cricket': for (let i = 0; i < 6; i++) s.tone(o, t + i * 0.045, { type: 'square', f: 4300, dur: 0.02, vol: 0.004, fl: 'bandpass', fq: 4300, Q: 10 }); break;
      case 'frog': {
        const f = 120 + r() * 80;
        for (let i = 0; i < 2; i++) s.tone(o, t + i * 0.18, { type: 'sawtooth', f, f2: f * 0.8, dur: 0.12, vol: 0.02, fl: 'bandpass', fq: 600, Q: 4 });
        break;
      }
      case 'bubble': s.tone(o, t, { type: 'sine', f: 200 + r() * 200, f2: 500 + r() * 400, dur: 0.06, vol: 0.012 }); break;
      case 'drip': { const f = 1500 + r() * 1500; s.tone(o, t, { type: 'sine', f, f2: f * 1.7, dur: 0.08, vol: 0.012 }); break; }
      case 'crackle': s.noise(o, t, { dur: 0.015 + r() * 0.03, vol: 0.02 + r() * 0.02, fl: 'highpass', fq: 1500 + r() * 2500 }); break;
      case 'murmur': s.noise(o, t, { dur: 0.6 + r() * 0.8, vol: 0.01, a: 0.2, fl: 'bandpass', fq: 300 + r() * 400, Q: 5, rate: 0.6 }); break;
      case 'hammer': {
        const f = 1000 + r() * 400;
        for (let i = 0; i < 3; i++) { s.tone(o, t + i * 0.55, { type: 'sine', f, dur: 0.25, vol: 0.008 }); s.tone(o, t + i * 0.55, { type: 'sine', f: f * 2.76, dur: 0.12, vol: 0.004 }); }
        break;
      }
      case 'creak': s.tone(o, t, { type: 'sawtooth', f: 90 + r() * 60, f2: 70 + r() * 40, dur: 0.6, vol: 0.008, fl: 'bandpass', fq: 600, Q: 9, vib: 70 }); break;
      case 'gust': s.noise(o, t, { dur: 1.5 + r() * 1.5, vol: 0.035, a: 0.7, fl: 'bandpass', fq: 400 + r() * 500, fq2: 900 + r() * 700, Q: 1.5, rate: 0.6 }); break;
      case 'howl': s.tone(o, t, { type: 'sine', f: 300 + r() * 200, f2: 200 + r() * 100, dur: 2.5, vol: 0.008, a: 0.8, vib: 30 }); break;
      case 'chime': { const f = 1200 + r() * 900; s.tone(o, t, { type: 'sine', f, dur: 2, vol: 0.006 }); s.tone(o, t, { type: 'sine', f: f * 2.76, dur: 0.8, vol: 0.003 }); break; }
      case 'thunder': s.noise(o, t, { dur: 3, vol: 0.07, a: 0.05, fl: 'lowpass', fq: 600, fq2: 60, rate: 0.35 }); break;
    }
  }
}
