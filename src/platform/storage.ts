/**
 * Speichern: drei (und mehr) Plätze plus Einstellungen. Im Browser localStorage, in den nativen Apps
 * (Capacitor) zusätzlich Preferences, damit das System den Stand nicht beim Aufräumen des WebView-Speichers
 * verliert. Electron nutzt localStorage im eigenen Profilordner. Export/Import als JSON-Datei.
 */
import { Capacitor } from '@capacitor/core';
import { migrate, type SaveData } from '../core/save';
import { fixSettings, type Settings } from '../core/settings';

export const SLOTS = 4;
const PREFIX = (import.meta.env?.VITE_SAVE_KEY as string | undefined) ?? 'aschenmond';
const slotKey = (i: number) => `${PREFIX}-slot-${i}`;
const SETTINGS_KEY = `${PREFIX}-settings`;
const native = (): boolean => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

async function readRaw(key: string): Promise<string | null> {
  let raw: string | null = null;
  if (native()) {
    try { const { Preferences } = await import('@capacitor/preferences'); raw = (await Preferences.get({ key })).value; } catch { /* weiter */ }
  }
  if (!raw) { try { raw = localStorage.getItem(key); } catch { raw = null; } }
  return raw;
}
const timers: Record<string, ReturnType<typeof setTimeout>> = {};
function writeRaw(key: string, json: string | null): void {
  try { if (json === null) localStorage.removeItem(key); else localStorage.setItem(key, json); } catch { /* voll oder gesperrt */ }
  if (native()) {
    clearTimeout(timers[key]);
    timers[key] = setTimeout(() => {
      void import('@capacitor/preferences').then(({ Preferences }) => json === null ? Preferences.remove({ key }) : Preferences.set({ key, value: json }));
    }, 200);
  }
}

export async function loadSlot(i: number): Promise<SaveData | null> {
  const raw = await readRaw(slotKey(i));
  if (!raw) return null;
  try { return migrate(JSON.parse(raw)); } catch { return null; }
}
export async function loadAllSlots(): Promise<(SaveData | null)[]> {
  const out: (SaveData | null)[] = [];
  for (let i = 0; i < SLOTS; i++) out.push(await loadSlot(i));
  return out;
}
export function writeSlot(i: number, s: SaveData): void { s.saved = Date.now(); writeRaw(slotKey(i), JSON.stringify(s)); }
export function deleteSlot(i: number): void { writeRaw(slotKey(i), null); }

export async function loadSettings(): Promise<Settings> {
  const raw = await readRaw(SETTINGS_KEY);
  try { return fixSettings(raw ? JSON.parse(raw) : null); } catch { return fixSettings(null); }
}
export function writeSettings(s: Settings): void { writeRaw(SETTINGS_KEY, JSON.stringify(s)); }

/** Spielstand als Datei herunterladen (zusätzlich in die Zwischenablage, falls Downloads gesperrt sind) */
export function exportSave(s: SaveData): Promise<boolean> {
  const json = JSON.stringify(s, null, 1);
  const copied = navigator.clipboard?.writeText(json).then(() => true, () => false) ?? Promise.resolve(false);
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `aschenmond-stand-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return copied;
}
/** Datei wählen und als Spielstand lesen (migriert) */
export function importSave(): Promise<SaveData | null> {
  return new Promise((res) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return res(null);
      try { const data = JSON.parse(await f.text()); if (typeof data !== 'object' || !data || !('hero' in data)) return res(null); res(migrate(data)); } catch { res(null); }
    };
    inp.click();
  });
}
export const platformName = (): string => {
  if (native()) return Capacitor.getPlatform();
  if (typeof navigator !== 'undefined' && /Electron/i.test(navigator.userAgent)) return 'desktop';
  return 'web';
};

/** Kurzes Vibrieren (Ringmenü-Raster, Parade). Capacitor Haptics nativ, sonst navigator.vibrate. */
let hapticsMod: typeof import('@capacitor/haptics') | null = null;
if (native()) void import('@capacitor/haptics').then((m) => { hapticsMod = m; }).catch(() => undefined);
export function vibrate(kind: 'tick' | 'light' | 'heavy'): void {
  try {
    if (hapticsMod) {
      const { Haptics, ImpactStyle } = hapticsMod;
      if (kind === 'tick') void Haptics.selectionChanged();
      else void Haptics.impact({ style: kind === 'heavy' ? ImpactStyle.Heavy : ImpactStyle.Light });
      return;
    }
    navigator.vibrate?.(kind === 'tick' ? 6 : kind === 'light' ? 14 : 35);
  } catch { /* egal */ }
}
