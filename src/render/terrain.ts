/**
 * Erhöhtes Gelände in der Szene: je Boden-Stück und Feldreihe (x + y = k) ein Bild mit Oberseiten,
 * Wänden und Treppen der erhöhten Felder dieser Reihe. Eine Reihe teilt sich eine Sortier-Tiefe
 * (1000 + (k + 1) · 10): Figuren dahinter verschwinden hinter der Kante, Figuren davor und darauf
 * (map.depthKey) werden darüber gezeichnet. Die Oberseiten kommen aus dem schon gemalten Boden-Stück.
 */
import type Phaser from 'phaser';
import type { GameMap } from '../core/map';
import type { Theme } from './paint/themes';
import { paintRow, type CliffStyle } from './paint/cliffs';

export interface Strips { imgs: Phaser.GameObjects.Image[]; keys: string[] }

/** Reihen eines Boden-Stücks (Bildschirm-Bereich x0..x0+size, y0..y0+size) malen und als Bilder anlegen */
export function buildStrips(sc: Phaser.Scene, map: GameMap, theme: Theme, style: CliffStyle, x0: number, y0: number, size: number, src: CanvasImageSource, sox: number, soy: number, tag: string): Strips {
  const out: Strips = { imgs: [], keys: [] };
  if (!hasRaised(map)) return out;
  const k0 = Math.ceil(y0 / 16), k1 = Math.ceil((y0 + size) / 16);
  for (let k = Math.max(0, k0); k < k1 && k <= map.w + map.h - 2; k++) {
    const art = paintRow(map, theme, style, k, x0, x0 + size, src, sox, soy);
    if (!art) continue;
    const key = `strip|${tag}|${k}`;
    if (sc.textures.exists(key)) sc.textures.remove(key);
    sc.textures.addCanvas(key, art.c);
    out.imgs.push(sc.add.image(art.x, art.y, key).setOrigin(0).setDepth(1000 + (k + 1) * 10));
    out.keys.push(key);
  }
  return out;
}

const raisedCache = new WeakMap<GameMap, boolean>();
export function hasRaised(map: GameMap): boolean {
  let v = raisedCache.get(map);
  if (v === undefined) { v = map.level.some((l) => l > 0); raisedCache.set(map, v); }
  return v;
}
