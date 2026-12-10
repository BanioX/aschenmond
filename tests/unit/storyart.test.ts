/**
 * Story-Bilder: Jede image-ID aus den Story-Daten hat ein eigenes gemaltes Bild in src/art/story.ts.
 * (Die Testumgebung hat kein Canvas, darum werden nur die IDs geprüft.)
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { STORY_IMAGE_IDS } from '../../src/art/story';

const dir = join(__dirname, '..', '..', 'src', 'data', 'story');
function files(d: string): string[] {
  return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
}
const used = new Set(files(dir).flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/image:\s*'([a-z0-9_]+)'/g)].map((m) => m[1])));

describe('Story-Bilder', () => {
  it('findet Bild-IDs in den Daten', () => { expect(used.size).toBeGreaterThan(20); });
  it('jede Bild-ID aus den Daten hat ein Bild', () => {
    expect([...used].filter((id) => !STORY_IMAGE_IDS.includes(id))).toEqual([]);
  });
  it('keine doppelten IDs', () => { expect(new Set(STORY_IMAGE_IDS).size).toBe(STORY_IMAGE_IDS.length); });
});
