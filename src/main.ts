/**
 * Einstieg: Einstellungen laden, Sprache setzen, Eingabe und Fokus-Navigation starten, Phaser hochfahren,
 * Atlas für die Menü-Symbole laden, dann den Titel zeigen. Audio entsperrt sich bei der ersten Geste.
 */
import './ui/style.css';
import { loadSettings } from './platform/storage';
import { setLang } from './i18n';
import { input } from './input/input';
import { nav } from './ui/nav';
import { audio } from './audio/audio';
import { createGame } from './render/game';
import { App } from './ui/app';
import { setAtlas } from './ui/dom';

const bar = document.querySelector<HTMLElement>('#splash .bar i');
const progress = (p: number): void => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };

async function boot(): Promise<void> {
  progress(0.1);
  const settings = await loadSettings();
  setLang(settings.lang);
  input.init();
  nav.init();
  const unlock = (): void => { audio.unlock(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('gamepadconnected', unlock);
  progress(0.25);
  try {
    const res = await fetch('assets/atlas.json');
    if (res.ok) setAtlas(await res.json(), 'assets/atlas.png');
  } catch { /* ohne Atlas: Symbole bleiben leer */ }
  progress(0.4);
  const scene = await createGame();
  progress(0.8);
  const app = new App(scene, settings);
  (window as unknown as { aschenmond: App }).aschenmond = app;
  await app.boot();
  progress(1);
  document.body.classList.remove('booting');
  const sp = document.getElementById('splash');
  if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 700); }
  if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}

boot().catch((e) => {
  console.error(e);
  const sp = document.getElementById('splash');
  if (sp) sp.insertAdjacentHTML('beforeend', `<p style="color:#d08070;max-width:80vw;text-align:center;font-family:serif">Fehler beim Start: ${String(e?.message ?? e)}</p>`);
});
