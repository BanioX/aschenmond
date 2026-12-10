import { describe, expect, it } from 'vitest';
import { GestureRecognizer, classify, DEFAULT_GESTURE } from '../../src/core/gesture';

const kinds = (r: GestureRecognizer) => r.drain().map((g) => g.kind + (g.dir ? ':' + g.dir : '') + ':' + g.half);

describe('Gesten-Erkennung', () => {
  it('Richtungen nach Achse (y nach unten)', () => {
    expect(classify(0, -1, 40)).toBe('U');
    expect(classify(0, 1, 40)).toBe('D');
    expect(classify(-1, 0, 40)).toBe('L');
    expect(classify(1, 0, 40)).toBe('R');
    expect(classify(1, -1, 40)).toBeNull();
  });

  it('kurzes Tippen rechts ist ein Tippen in der rechten Hälfte', () => {
    const r = new GestureRecognizer();
    r.down(0.4, 0, 0); r.up(0.4, 0, 80);
    expect(kinds(r)).toEqual(['tap:R']);
  });

  it('Tippen links liegt in der linken Hälfte', () => {
    const r = new GestureRecognizer();
    r.down(-0.4, 0, 0); r.up(-0.4, 0, 60);
    expect(kinds(r)).toEqual(['tap:L']);
  });

  it('Wischen nach oben', () => {
    const r = new GestureRecognizer();
    r.down(0.3, 0.3, 0); r.move(0.3, -0.1, 40); r.up(0.3, -0.4, 90);
    expect(kinds(r)).toEqual(['swipe:U:R']);
  });

  it('Halten beginnt ab der Schwelle (180 ms) und endet mit Loslassen', () => {
    const r = new GestureRecognizer();
    r.down(0.4, 0, 0);
    r.update(DEFAULT_GESTURE.holdMs - 1);
    expect(r.isHolding).toBe(false);
    r.update(DEFAULT_GESTURE.holdMs);
    expect(r.isHolding).toBe(true);
    r.up(0.4, 0, 900);
    const g = r.drain();
    expect(g.map((x) => x.kind)).toEqual(['hold', 'release']);
    expect(g[1].held).toBe(900);
  });

  it('Halten und in Richtung loslassen gibt eine Richtung', () => {
    const r = new GestureRecognizer();
    r.down(0.4, 0, 0); r.update(300); r.move(0.4, -0.5, 400); r.up(0.4, -0.5, 420);
    expect(kinds(r)).toEqual(['hold:R', 'release:U:R']);
  });

  it('Zurückziehen in die Mitte bricht ab', () => {
    const r = new GestureRecognizer();
    r.down(0.5, 0, 0); r.update(300); r.move(0.8, 0.2, 350); r.up(0.02, 0.02, 500);
    expect(kinds(r).pop()).toBe('cancel:R');
  });

  it('Halten und Wechsel der Hälfte meldet die neue Hälfte', () => {
    const r = new GestureRecognizer();
    r.down(-0.4, 0, 0); r.update(250); r.move(0.4, 0, 300);
    expect(kinds(r)).toEqual(['hold:L', 'half:R']);
  });

  it('Langdruck im Kreis ist nie ein Menü, sondern Halten', () => {
    const r = new GestureRecognizer();
    r.down(0.2, 0.1, 0); r.update(2000); r.up(0.2, 0.1, 2000);
    expect(r.drain().map((g) => g.kind)).toEqual(['hold', 'release']);
  });
});
