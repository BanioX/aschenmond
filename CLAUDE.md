# Moonsworn: Regeln für die Arbeit an diesem Repo

Arbeitstitel war Aschenmond: So heisst das Repo, und das Kürzel `aschenmond` bleibt im Code (Spielstand-Schlüssel `aschenmond-slot-N`, `window.aschenmond`, Worker-Name). Das Spiel heisst „Moonsworn“, auf Deutsch und Englisch gleich.

Dark-Fantasy-Action-RPG mit Gesten-Kampf in Iso-Ansicht: Phaser 3, TypeScript strict, Vite, PWA, Electron, Capacitor. Ein Held (Taren), acht Kampfkünste ohne Klassen, Meisterschaft durch Gebrauch, Ringmenü statt Inventar-Raster. Überblick, Aufbau und Veröffentlichung stehen in `README.md`, alle Werte in `docs/DESIGN.md`, Welt und Personen in `docs/STORY.md`, getroffene Entscheidungen in `docs/DECISIONS.md`.

## Immer

- Vor jedem Commit: `npm run typecheck && npm test && npm run build`. Nur committen, wenn alles fehlerfrei durchläuft.
- Nach Änderungen an Spieldaten (`src/data/*`, Texte in `src/i18n/*`): `npm run wiki` und `npm run docs`, `wiki/` und `docs/DESIGN.md` mitcommitten. Die CI prüft beides.
- Nach Änderungen an Kampf- oder Beute-Werten: `npm run sim` und die Ziele in `docs/BALANCE.md` prüfen.
- Texte in der Anzeige nur über `t('schlüssel')` (Tabellen in `src/i18n/*.ts`, je Eintrag `[de, en]`) oder als Paar `tx(['…', '…'])` in den Daten. Deutsch ist Standard, Englisch immer mitpflegen.
- Spielstand nie brechen: neue Felder mit Standardwert in `fresh()`, Umzüge in `migrate()` (`src/core/save.ts`), `SAVE_VERSION` hochzählen, Test in `tests/unit/save.test.ts`.
- Logik in `src/core` kennt weder Phaser noch DOM. Inhalte (Waffen, Gegner, Karten, Quests, Dialoge) stehen als Daten in `src/data`.
- Grafik, Musik und Geräusche entstehen aus Code (`src/art`, `src/render/paint`, `src/audio`). Keine fremden Assets, Namen oder Figuren, auch nichts aus dem Vorbild „Silver“: Stil darf an späte 90er-Iso-RPGs erinnern, kopiert wird nichts.
- Jedes Menü muss mit Touch, Maus, Tastatur und Gamepad bedienbar sein (`src/ui/nav.ts`).
- Antworten an den Nutzer auf Deutsch, mit „du“.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/core` | Spielwelt ohne Grafik: Gesten-Erkennung (`gesture.ts`), Held, Kampf, KI, Status, Meisterschaft, Mond und Tageszeit, Karten, Story-Motor (`story.ts`), Spielstand |
| `src/data` | Kategorien und Aktionen, Arsenal, Elemente, Gegner (`foes/`), Gegenstände, Beute, Läden, Schmied, Story je Kapitel (`story/ch1…ch3`, `final.ts`) |
| `src/play` | `Session`: verbindet Welt, Story, Szene und Oberfläche |
| `src/render` | Phaser-Szene, Iso-Projektion, Figuren-Puppen (`bake.ts`), Effekte, Licht, Wetter, Kulissen (`paint/`) |
| `src/art` | Icon-Atlas, Logo, Story-Bilder, App-Icons (`npm run art`) |
| `src/audio` | Synthesizer, Geräusche, Musik, Klangteppich |
| `src/ui` | DOM-Oberfläche: HUD, Touch-Steuerung (Stick und Gesten-Kreis), Ringmenü, Dialoge, Szenen, Tutorial, Menüs, Stil |
| `src/input` | Tastatur, Maus, Gamepad, Belegung |
| `src/i18n` | Sprachtabellen |
| `scripts` | Kunst, Wiki, Design-Dokument, Balance-Simulation, Worker-Paket |
| `tests/unit`, `tests/e2e` | Vitest und Playwright |

## Testen

- `npm run dev` (Port 5176) oder `npm run build && npm run preview` (Port 4176).
- Browser-Tests: `npm run build && npm run test:e2e`. Debug-Anzeige F3, Stresstest mit `?stress`.
- Im Browser: `window.aschenmond` (App), `window.aschenmond.session` (Welt, Held, Story).
- Eigener Spielstand für Tests: `VITE_SAVE_KEY=<name> npm run dev`.

## Veröffentlichen

- Web: `npm run deploy` (Cloudflare Worker `moonsworn`, https://moonsworn.hyseni-alban.workers.dev), `npm run deploy:aschenmond` für den alten Worker `aschenmond` (https://aschenmond.hyseni-alban.workers.dev). Vorher die Cache-Version in `public/sw.js` hochzählen.
- Desktop: `npm run dist:linux`, `npm run dist:win`, `npm run dist:mac` (Ausgabe in `release/`, nicht im Repo).
- Mobil: `npm run cap:android`, `npm run cap:ios` (braucht Android Studio bzw. Xcode).
