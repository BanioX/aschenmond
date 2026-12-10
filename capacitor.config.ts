import type { CapacitorConfig } from '@capacitor/cli';

/** Android/iOS: die Web-Version aus dist/ läuft in einer nativen Hülle. Spielstand zusätzlich in Preferences, Vibration über Haptics. */
const config: CapacitorConfig = {
  appId: 'de.aschenmond.game',
  appName: 'Aschenmond',
  webDir: 'dist',
  backgroundColor: '#0a0809',
  android: { allowMixedContent: false, captureInput: true, webContentsDebuggingEnabled: false },
  ios: { contentInset: 'never', scrollEnabled: false },
};
export default config;
