import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ELEMS } from '../../src/core/types';

/** Namen der Sfx-Vereinigung direkt aus api.ts lesen (Vorlagen mit Elementen ausgerollt) */
function apiSfxNames(): string[] {
  const src = readFileSync(join(__dirname, '../../src/audio/api.ts'), 'utf8');
  const body = src.slice(src.indexOf('export type Sfx ='), src.indexOf(';', src.indexOf('export type Sfx =')));
  const out: string[] = [];
  for (const m of body.matchAll(/'([a-z0-9_]+)'/g)) out.push(m[1]);
  for (const m of body.matchAll(/`([a-z_]+)\$\{Elem\}`/g)) for (const e of ELEMS) out.push(m[1] + e);
  return out;
}

const TRACKS = ['none', 'title', 'yard', 'town1', 'town2', 'town3', 'wild1', 'wild2', 'wild3', 'dungeon1', 'dungeon2', 'dungeon3', 'boss', 'final', 'ending', 'death'] as const;
const AMB = ['none', 'wind', 'rain', 'forest', 'marsh', 'cave', 'town', 'fire', 'void', 'snow'] as const;

/**
 * Attrappe eines AudioContext: jedes Feld ist ein Proxy, der sich aufrufen, lesen und setzen
 * lässt. Zählt erzeugte Knoten. Zeit läuft mit den (gefälschten) Zeitgebern.
 */
let nodes = 0;
function anyObj(): unknown {
  const store: Record<string | symbol, unknown> = {};
  const fn = function () { /* Attrappe */ };
  return new Proxy(fn, {
    get(_t, p) {
      if (p === 'then') return undefined;
      if (p in store) return store[p];
      if (p === 'value') return 0;
      const v = anyObj(); store[p] = v; return v;
    },
    set(_t, p, v) { store[p] = v; return true; },
    apply() { return anyObj(); },
  });
}
class FakeCtx {
  t0 = Date.now();
  sampleRate = 8000;
  state = 'running';
  destination = anyObj();
  get currentTime(): number { return (Date.now() - this.t0) / 1000; }
  createBuffer(ch: number, len: number, sr: number) { return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: () => new Float32Array(len) }; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  constructor() {
    return new Proxy(this, {
      get(t, p) {
        if (p in t) return (t as unknown as Record<string | symbol, unknown>)[p];
        if (typeof p === 'string' && p.startsWith('create')) return () => { nodes++; return anyObj(); };
        return anyObj();
      },
    });
  }
}

afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as Record<string, unknown>).AudioContext;
  vi.resetModules();
});

describe('Audio', () => {
  it('alle Sfx aus api.ts sind umgesetzt (inkl. aller Elemente)', async () => {
    const { SFX_NAMES } = await import('../../src/audio/sfx');
    const want = apiSfxNames();
    expect(want.length).toBeGreaterThan(80);
    expect([...SFX_NAMES].sort()).toEqual([...new Set(want)].sort());
    for (const e of ELEMS) for (const k of ['cast_', 'impact_', 'charge_']) expect(SFX_NAMES).toContain(k + e);
  });

  it('wirft in Node ohne WebAudio nie', async () => {
    const { audio, audioDebug } = await import('../../src/audio/audio');
    expect(() => {
      audio.unlock();
      for (const n of audioDebug.names) audio.sfx(n, { pitch: 1.2, vol: 0.5, pan: -1 });
      for (const t of TRACKS) audio.music(t);
      for (const a of AMB) audio.ambience(a);
      audio.setCombat(1); audio.setCombat(0);
      audio.setVolumes(0.5, 0.5, 0.5); audio.setVolumes(NaN, 2, -1);
      audio.setPaused(true); audio.setPaused(false); audio.setDucked(true); audio.setSlow(0.25); audio.setSlow(1);
      audioDebug.tick();
    }).not.toThrow();
    expect(audioDebug.state().ctx).toBe('none');
    expect(audioDebug.level()).toBe(0);
  });

  it('spielt mit einer AudioContext-Attrappe alles ohne Ausnahme und plant Musik voraus', async () => {
    vi.useFakeTimers();
    (globalThis as Record<string, unknown>).AudioContext = FakeCtx;
    const { audio, audioDebug } = await import('../../src/audio/audio');
    audio.setVolumes(0.6, 0.8, 0.5);
    audio.music('title');
    audio.ambience('forest');
    audio.unlock();
    expect(audioDebug.state().ctx).toBe('running');
    const before = nodes;
    expect(() => {
      for (const n of audioDebug.names) { audio.sfx(n, { pan: 0.7 }); vi.advanceTimersByTime(5); }
    }).not.toThrow();
    expect(nodes).toBeGreaterThan(before);
    // Musik und Umgebung über mehrere Minuten laufen lassen, Tracks und Kampf wechseln
    expect(() => {
      for (const t of TRACKS) {
        audio.music(t);
        audio.setCombat(t === 'boss' ? 1 : 0.3);
        audio.setSlow(t === 'yard' ? 0.4 : 1);
        vi.advanceTimersByTime(20000);
      }
      for (const a of AMB) { audio.ambience(a); vi.advanceTimersByTime(8000); }
    }).not.toThrow();
    const s = audioDebug.state();
    expect(s.track).toBe('death');
    expect(s.ambience).toBe('snow');
    expect(s.players).toBeLessThanOrEqual(2);
  });

  it('drosselt gleiche Klänge in schneller Folge', async () => {
    vi.useFakeTimers();
    (globalThis as Record<string, unknown>).AudioContext = FakeCtx;
    const { audio, audioDebug } = await import('../../src/audio/audio');
    audio.unlock();
    const n0 = audioDebug.state().made;
    for (let i = 0; i < 200; i++) audio.sfx('hit');
    const n1 = audioDebug.state().made;
    audio.sfx('parry');
    // 200 gleichzeitige Treffer erzeugen höchstens einen einzigen Klang (Mindestpause)
    expect(n1 - n0).toBeLessThanOrEqual(4);
    expect(audioDebug.state().made).toBeGreaterThan(n1);
  });
});
