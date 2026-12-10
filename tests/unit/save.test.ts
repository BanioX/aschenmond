import { describe, expect, it } from 'vitest';
import { fresh, migrate, newGamePlusData, SAVE_VERSION, slotInfo } from '../../src/core/save';


describe('Spielstand', () => {
  it('neuer Spielstand hat die aktuelle Version und gültige Startwerte', () => {
    const s = fresh('story');
    expect(s.v).toBe(SAVE_VERSION);
    expect(s.diff).toBe('story');
    expect(s.hero.lvl).toBe(1);
    expect(s.pity.dry).toBe(0);
    expect(s.unlocked.forms.length).toBeGreaterThan(0);
  });

  it('übersteht eine Runde JSON', () => {
    const s = fresh();
    s.gold = 321; s.story.flags.test = 2;
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.gold).toBe(321);
    expect(back.story.flags.test).toBe(2);
  });

  it('ergänzt fehlende Felder aus alten Ständen', () => {
    const old = fresh() as unknown as Record<string, unknown>;
    delete old.pity; delete old.v;
    (old.hero as Record<string, unknown>).lvl = 7;
    const m = migrate(old);
    expect(m.v).toBe(SAVE_VERSION);
    expect(m.pity).toEqual({ dry: 0 });
    expect(m.hero.lvl).toBe(7);
  });

  it('verwirft falsche Typen und Unsinn', () => {
    expect(migrate(null).v).toBe(SAVE_VERSION);
    expect(migrate('kaputt').hero.lvl).toBe(1);
    const bad = fresh() as unknown as Record<string, unknown>;
    bad.gold = 'viel';
    expect(migrate(bad).gold).toBe(fresh().gold);
  });

  it('Kurzinfo für die Platzwahl', () => {
    expect(slotInfo(2, null)).toEqual({ slot: 2, empty: true });
    const s = fresh('nightmare');
    expect(slotInfo(0, s)).toMatchObject({ empty: false, lvl: 1, diff: 'nightmare' });
  });

  it('Neues Spiel+ behält Held und Meisterschaft und zählt den Durchgang hoch', () => {
    const s = fresh();
    s.hero.lvl = 30; s.mastery.blade = { lvl: 8, xp: 10 } as never; s.story.flags.ending_dawn = 1;
    const n = newGamePlusData(s, 'grauhafen', 32, 29);
    expect(n.ng).toBe(1);
    expect(n.hero.lvl).toBe(30);
    expect(n.story.flags.ending_dawn ?? 0).toBe(0);
  });
});
