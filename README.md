# Moonsworn

*Ein Mond stirbt. Ein Schwur bleibt.*

Ein Dark-Fantasy-Action-RPG mit Gesten-Kampf in Iso-Ansicht. Du spielst Taren, einen Fährmannssohn aus Grauhafen, unter einem Mond, der zu Asche zerfällt. Es gibt keine Klassen: Taren beherrscht acht Kampfkünste und wird in jeder besser, je öfter er sie nutzt. Statt einem Inventar-Raster gibt es ein Ringmenü.

- Spielen im Browser: https://moonsworn.hyseni-alban.workers.dev (nach dem ersten `npm run deploy`, bis dahin https://aschenmond.hyseni-alban.workers.dev; offline-fähige PWA, lässt sich installieren)
- Arbeitstitel war „Aschenmond“: So heisst das Repo, und das Kürzel `aschenmond` bleibt im Code (Spielstand-Schlüssel, `window.aschenmond`, Worker-Name).
- Werte und Inhalte: [`docs/DESIGN.md`](docs/DESIGN.md) (aus den Daten erzeugt)
- Wiki: [`wiki/`](wiki/README.md) auf Deutsch, [`wiki/en/`](wiki/en/README.md) auf Englisch
- Welt und Personen: [`docs/STORY.md`](docs/STORY.md)
- Getroffene Entscheidungen und Grenzen: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Balance: [`docs/BALANCE.md`](docs/BALANCE.md), Dauertest: [`docs/SOAK.md`](docs/SOAK.md)

## Inhalt in Zahlen

| | |
|---|---|
| Kapitel | 3, jedes mit Stadt, 3 bis 4 Gebieten, Verlies und Boss, dazu der Endkampf auf dem Mondthron |
| Karten | 17 |
| Aufgaben | 13 Hauptaufgaben, 24 Nebenaufgaben (davon 3 Begleiter-Aufgaben), Entscheidungen mit Folgen, mehrere Enden |
| Begleiter | 3 (Mirela, Brannoc, Vesna), höchstens 2 zugleich |
| Gegner | 32 Arten Fußvolk, 10 Elite, 6 Wächter, 3 Kapitel-Bosse, ein Endgegner mit mehreren Phasen |
| Aktionen | 48 Gesten-Aktionen in 8 Künsten, Kombos durch Meisterschaft |
| Schwierigkeit | Geschichte, Normal, Albtraum, dazu Neues Spiel+ |
| Sprachen | Deutsch (Standard), Englisch |

## Steuerung

| | Touch | PC | Gamepad |
|---|---|---|---|
| Laufen | Stick erscheint, wo der Daumen links aufsetzt | WASD | linker Stick |
| Kunst wählen | Feld im Gesten-Kreis antippen | 1–4 (innen), Umschalt+1–4 (außen) | Schultertasten |
| Gesten | im Kreis tippen, wischen, halten und loslassen, linke oder rechte Hälfte | rechte Maustaste ziehen, linke Maustaste tippen | rechter Stick, RT tippen |
| Ringmenü | Feld lange drücken | Mausrad oder Tab | Y |
| Blocken | mit Klingen im Kreis halten | Maustaste halten | LT |

Die Richtung einer Geste zählt relativ zur Blickrichtung. Langes Drücken im Kreis ist immer Halten und öffnet nie das Menü. Wer zur Mitte zurückzieht und loslässt, bricht ab. Alle Tasten lassen sich in den Einstellungen umbelegen. Der Übungshof am Anfang führt durch alle acht Künste.

## Aufbau

Logik und Darstellung sind getrennt: `src/core` rechnet die Welt ohne Phaser und ohne DOM, `src/render` zeichnet sie, `src/ui` ist reines DOM. Inhalte stehen als Daten in `src/data`.

| Ordner | Inhalt |
|---|---|
| `src/core` | Gesten-Erkennung (`gesture.ts`), Held, Kampf und Schaden (`combat.ts`), Gegner-KI (`ai.ts`), Status, Meisterschaft, Mond und Tageszeit (`moon.ts`), Karten-Generator (`gen.ts`), Story-Motor (`story.ts`), Spielstand mit Versionen (`save.ts`), Einstellungen |
| `src/data` | Künste und Aktionen (`categories.ts`, `actions.ts`), Waffen (`arsenal.ts`), Elemente, Gegner (`foes/` je Kapitel, Bosse), Gegenstände, Beute, Läden, Schmied |
| `src/data/story` | Je Kapitel: Karten, Personen, Dialoge, Aufgaben, Szenen, Kodex. `final.ts` für den Mondthron und die Enden |
| `src/play` | `Session`: verbindet Welt, Story, Szene und Oberfläche, Kartenwechsel, Kämpfe auf Auslöser |
| `src/render` | Phaser-Szene, Iso-Projektion, Figuren aus Teilen in 8 Richtungen (`bake.ts`), Effekte, Licht, Nebel, Wetter, Kulissen (`paint/`) |
| `src/art` | Logo, Icon-Atlas, 30 Story-Bilder, Porträts, App-Icons |
| `src/audio` | Synthesizer, Geräusche, Musik je Ort und Lage, Klangteppich; Musik, Effekte und Umgebung mit eigener Lautstärke |
| `src/ui` | HUD, Touch-Steuerung, Ringmenü, Dialoge, Szenen, Tutorial, alle Menüs, Stil |
| `src/input` | Tastatur, Maus, Gamepad, Belegung |
| `src/i18n` | Sprachtabellen Deutsch und Englisch |
| `electron/` | Desktop-Hülle |
| `scripts/` | Kunst bauen, Wiki, Design-Dokument, Balance-Simulation, Dauertest, Worker-Paket |
| `tests/unit`, `tests/e2e` | Vitest (Logik, Daten, Spielstand), Playwright (im Browser) |

## Inhalte hinzufügen

Alle Texte stehen als Paar `['Deutsch', 'English']` direkt in den Daten. Nach jeder Änderung an Daten: `npm run wiki && npm run docs` und beides mitcommitten, die CI prüft das.

**Gegner.** Einen Eintrag mit `def({...})` in `src/data/foes/ch1.ts` (oder `ch2`, `ch3`, `bosses.ts`) anlegen: `id`, Name, Beschreibung, Aussehen (`look`: Mensch oder Tier, Farben, Waffen), Werte (`hp`, `dmg`, `armor`, `speed`), Rang, KI-Art (`ai`), Angriffe mit `atk(name, form, faktor, { anim, tell, reach, cd })`, Elemente, Beute. Die Figur entsteht beim Laden aus `look`, Bilder braucht es keine. Danach `npm run sim`, um zu sehen, ob der Gegner in sein Kapitel passt.

**Aktion oder Kombo.** In `src/data/actions.ts`: zu welcher Kunst sie gehört, welche Geste sie auslöst (`tap`, `swipe_u`, `hold`, …, linke oder rechte Hälfte), Kosten, Schaden, Form und ab welcher Meisterschaft sie freigeschaltet wird.

**Waffe, Rüstung, Artefakt.** Grundtypen in `src/data/arsenal.ts` und `src/data/items.ts`, Zusatzwerte und Seltenheiten in `src/data/loot.ts`, Angebote der Händler in `src/data/shops.ts`.

**Karte.** In `src/data/story/chN/maps.ts`: Größe, Bauplan (`layout`), Thema, Licht, Wetter, Musik, Eingänge (`spawns`), Ausgänge, Personen und Gegnergruppen. Das Gelände erzeugt `src/core/gen.ts` aus dem Bauplan und einem festen Startwert, die Karte sieht also bei jedem Laden gleich aus.

**Aufgabe.** In `src/data/story/chN/quests.ts`: Stufen mit Text, Ziel (`flag`, `kill`, `talk`, `reach`, `item`) und Markierung auf der Karte, Belohnungen als Wirkungen (`xp`, `give`, `codex`, `quest`, `set`). Dialoge in `dialogs_*.ts` setzen die Merker und können über Bedingungen verzweigen. Ein Test in `tests/unit/story*.test.ts` prüft, dass jede Aufgabe erreichbar ist und jeder Verweis existiert.

**Spielstand.** Neue Felder bekommen einen Standardwert in `fresh()` und einen Umzug in `migrate()` (`src/core/save.ts`). `SAVE_VERSION` hochzählen und einen Test ergänzen.

## Bauen und testen

Voraussetzung: Node.js 22.

```bash
npm install
npm run dev            # Entwicklung, http://localhost:5176
npm run typecheck      # TypeScript strict
npm test               # Unit-Tests (Vitest)
npm run build          # Kunst bauen, Typen prüfen, nach dist/
npm run preview        # gebauten Stand ansehen, http://localhost:4176
npm run test:e2e       # Browser-Tests gegen den Build (Playwright)
npm run sim            # Balance-Simulation, schreibt docs/BALANCE.md
npm run wiki           # Wiki Deutsch und Englisch aus den Daten
npm run wiki:img       # Bilder fürs Wiki (startet eine eigene Vorschau)
npm run docs           # docs/DESIGN.md aus den Daten
node scripts/soak.mjs  # Dauertest, eine Stunde, schreibt docs/SOAK.md (braucht npm run preview)
```

Im Spiel: F3 zeigt die Debug-Anzeige (Bildrate, Figuren, Geschosse). `?stress` an der Adresse startet einen Lasttest mit 80 Gegnern, der nichts speichert. In der Konsole liegt die App unter `window.aschenmond`.

## Veröffentlichen

**Web (Cloudflare Worker).** Vorher die Cache-Version in `public/sw.js` hochzählen, dann:

```bash
npm run deploy
```

Das baut, packt `dist/` mit `scripts/cf-embed.mjs` in einen einzigen Worker `moonsworn` (`.cf/`) und lädt ihn mit Wrangler hoch. `npm run deploy:aschenmond` bedient den alten Worker `aschenmond` unter der bisherigen Adresse. Wrangler braucht einen Cloudflare-Zugang (`npx wrangler login` oder `CLOUDFLARE_API_TOKEN`).

**Desktop (Electron).**

```bash
npm run dist:linux     # AppImage und tar.gz in release/
npm run dist:win       # portable .exe und zip (unter Linux mit Wine)
npm run dist:mac       # .dmg und zip, nur auf einem Mac
```

Für Steam: den Ordner aus `release/*-unpacked` als Depot hochladen. Eine Steamworks-Anbindung (Erfolge, Cloud-Speicher) ist nicht eingebaut, weil sie das SDK, ein Partner-Konto und eine App-ID braucht (siehe `docs/DECISIONS.md`).

**Mobil (Capacitor).**

```bash
npm run cap:android    # öffnet Android Studio, dort signieren und bauen
npm run cap:ios        # öffnet Xcode, nur auf einem Mac
```

## Was du brauchst und was es kostet

| Was | Wofür | Kosten |
|---|---|---|
| Node.js 22, Git | Entwickeln, bauen, testen | kostenlos |
| Cloudflare-Konto, Worker-Gratisplan | Browser-Version | kostenlos bis 100 000 Aufrufe am Tag; danach Workers Paid für 5 US-Dollar im Monat |
| GitHub | Code und CI | kostenlos (Actions-Minuten im Gratisplan reichen) |
| Steamworks | Steam-Veröffentlichung | einmalig 100 US-Dollar je Spiel |
| Google Play Console | Android | einmalig 25 US-Dollar |
| Apple Developer Program | iOS und signierte Mac-Builds | 99 US-Dollar im Jahr, dazu ein Mac mit Xcode |
| Code-Signatur Windows | ohne Warnung von SmartScreen | etwa 200 bis 400 US-Dollar im Jahr für ein Zertifikat (optional) |

Grafik, Musik und Geräusche entstehen vollständig im Code, es fallen also keine Lizenzkosten für Assets an.

## Lizenz und Herkunft

Alles in diesem Repo ist eigens für Moonsworn geschrieben. Das Vorbild „Silver“ (Infogrames, 1999) diente nur als Anregung für Genre und Steuerungsidee. Namen, Welt, Figuren, Grafik und Musik sind eigenständig.
