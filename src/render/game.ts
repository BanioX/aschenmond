/** Phaser starten: WebGL, Pixel-Art, in Gerätepixeln (scharf), Größe folgt dem Fenster. */
import Phaser from 'phaser';
import { WorldScene } from './scene';

export const dpr = (): number => Math.min(3, Math.max(1, window.devicePixelRatio || 1));

export function createGame(): Promise<WorldScene> {
  return new Promise((resolve) => {
    const scene = new WorldScene(() => resolve(scene));
    const game = new Phaser.Game({
      type: Phaser.WEBGL,
      parent: 'game',
      backgroundColor: '#0a0809',
      pixelArt: true,
      roundPixels: false,
      antialias: false,
      powerPreference: 'high-performance',
      fps: { target: 60, smoothStep: true },
      scale: { mode: Phaser.Scale.NONE, width: Math.round(window.innerWidth * dpr()), height: Math.round(window.innerHeight * dpr()), zoom: 1 / dpr() },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      audio: { noAudio: true },
      banner: false,
      scene: [scene],
    });
    const fit = () => {
      const d = dpr();
      game.scale.resize(Math.round(window.innerWidth * d), Math.round(window.innerHeight * d));
      game.scale.setZoom(1 / d);
    };
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    (window as unknown as { __game: Phaser.Game }).__game = game;
  });
}
