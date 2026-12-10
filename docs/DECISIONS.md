# Entscheidungen

Alle offenen Fragen aus dem Auftrag habe ich selbst entschieden. Hier steht, was gilt und warum. Wo etwas nicht ging, steht die Alternative dabei.

## Grundlagen

| Frage | Entscheidung | Grund |
|---|---|---|
| Name | **Moonsworn** (Welt: Velgrund, Mond: Selume), auf Deutsch und Englisch gleich; Leitsatz „Ein Mond stirbt. Ein Schwur bleibt.“ / „A moon dies. An oath remains.“ | Der Arbeitstitel „Aschenmond“ funktioniert für ein englisches Publikum nicht (schwer auszusprechen, ohne Bedeutung). Moonsworn verbindet Mond und Schwur, die beiden Säulen der Geschichte, und ist auf beiden Sprachen lesbar. Ähnliche Titel gibt es („Moonscars“, „Moon Hunters“), der Name selbst war in einer Websuche frei. Im Code bleibt das Kürzel `aschenmond` (Spielstand-Schlüssel, `window.aschenmond`, Repo, Worker `aschenmond` als zweites Ziel neben `moonsworn`), damit Spielstände weiter laden. Kein Bezug zu „Silver“. |
| Held | Fester Held **Taren**, Fährmannssohn mit Mondglas-Splitter | Eine feste Figur erlaubt Story und Porträts. Der Splitter erklärt, warum er alle acht Künste lernen kann, ohne Klasse. |
| Widersacher | **Morvath, der Mondfresser**, mit drei Mondverderbern (Kapitel-Bosse) und sechs Häschern (Zwischenbosse) | Erfüllt „Schurke mit Handlangern“; jeder Häscher hat eigene Kampfidee. |
| Fraktionen | Silberne Wacht, Glutgilde, Freies Volk der Moore, Die Stillen, Aschenhof | Fünf Gruppen mit Ruf-Werten; Entscheidungen verschieben den Ruf. |
| Begleiter | Mirela (Mondhexe, K1), Brannoc (Deserteur, K2), Vesna (Moorjägerin, K3), höchstens zwei aktiv | Je Kapitel einer, jede/r mit persönlicher Quest und Entscheidung. |
| Enden | Drei Enden (Morgenröte, Leerer Himmel, Neuer Mond) plus Epiloge je nach Entscheidungen | Entscheidungen sollen am Ende sichtbar werden. |
| Spielmotor | Phaser 3 nur als Zeichenfläche (WebGL), Eingabe und Oberfläche im DOM | DOM ist für Touch, Barrierefreiheit, Text und Menüs viel einfacher; Phaser zeichnet die Iso-Welt schnell. |
| Perspektive | Iso 2:1 (Kachel 64×32), Figuren als Voxel (Sprite Stacking): jedes Bild wird aus den Teilen des Skeletts in ein Voxelgitter gerastert und beim Laden in 8 Richtungen gebacken; Licht, Umgebungsverdeckung, Randlicht und Kontur in Code | Die ersten Figuren waren gezeichnete Puppen und wirkten flach. Voxel geben Rittern Platten, Helme und Kanten, bleiben aber ohne Sprite-Blätter und ohne 3D-Grafik zur Laufzeit. Waffen und Schilde des Helden werden feiner (1/40 m) eigens gebacken, damit jede Waffe sichtbar ist, ohne die Figur neu zu backen. |
| Wegweiser | Goldene Pfeile auf dem Boden zum Quest-Ziel, dazu ein Randpfeil mit Name und Abstand; Einstellung Auto, Immer, Aus. „Auto“ zeigt ihn nur, wenn man nicht weiterkommt (neue Quest-Stufe, 25 s ohne Fortschritt, deutlich vom Ziel weg), nie im Kampf, in Dialogen und Menüs | Ein ständig sichtbarer Pfad nimmt der Welt das Erkunden; ganz ohne Hilfe verläuft man sich auf großen Karten. |
| Gelände | Höhenstufen 0 bis 3 (je 0,5 m) mit Klippen, Treppen, Bergkämmen an den Rändern und Geröll; Profil je Kartenart (Städte wenige Terrassen, Sumpf, Hof, Arena und Innenräume flach). Kantenfelder sind fest, so arbeiten Wegsuche, Sicht und Geschosse unverändert | Flache Karten wirkten leer. Ein eigener Zufallsgenerator für das Gelände hält Karten und Spielstände gleich; findet sich für ein Ziel keine Treppe, wird die Karte flach erzeugt (passiert derzeit nie, ein Test prüft alle 17 Karten). |
| Licht | Lichtkarte auf Viertel-Auflösung, multipliziert über die Szene | Billig genug für 60 FPS auf dem Handy, sieht nach Fackeln und Mondlicht aus. |

## Steuerung

| Frage | Entscheidung | Grund |
|---|---|---|
| Lage des Gesten-Kreises | Unten rechts, Felder als Fächer links und oben um den Kreis; Linkshänder-Modus spiegelt alles | Der Daumen erreicht Fächer und Kreis ohne Umgreifen. |
| Innere und äußere Felder | Innen: Klingen, Runenwaffen, Fernwaffen, Magiekugeln. Außen jeweils dahinter das Gegenstück: Schilde, Verwandlungen, Geschossarten, Beschwörungen | So wie gefordert; das Gegenstück liegt direkt neben seiner Waffe. |
| Langdruck | Langdruck **auf ein Feld** (420 ms) öffnet das Ringmenü der Kategorie; Langdruck **im Kreis** ist immer Halten (Aufladen), nie ein Menü | Wie gefordert, damit Aufladen nie versehentlich ein Menü öffnet. |
| Schwellen | Halten ab 180 ms, Eingabe-Puffer 150 ms, Abbruch durch Zurückziehen in die Mitte (Radius 20 % des Kreises) | Werte aus dem Auftrag; alle in den Einstellungen unter „Gesten“ änderbar. |
| Kreishälften | Links Verteidigung bzw. Neben-Aktion (Block, Parade, Verzaubern …), rechts Angriff | Eine feste Regel für alle acht Künste ist leichter zu lernen. |
| Richtungen | Relativ zur Blickrichtung des Helden | Wie gefordert; „nach oben wischen“ heißt immer „nach vorn“. |
| PC | WASD, linke Maus = Tippen, rechte Maus ziehen = Geste, 1–4 und Umschalt+1–4 = Felder, Mausrad oder Tab = Ringmenü, Esc = Pause | Wie gefordert. |
| Gamepad | Linker Stick = Laufen, rechter Stick = Geste, RT = Tippen/Halten, LT = Block, LB/RB = Kategorie, Y = Ringmenü, X = Handeln, A = Ausweichen, B = Trank, Start = Pause, Back = Karte | Gleiche Logik wie der Gesten-Kreis: rechter Stick ersetzt den Daumen. Alles umbelegbar. |
| Ringmenü offen | Standard: Zeitlupe. Einstellbar auf „Pause“ oder „läuft weiter“ | Zeitlupe hält die Spannung, lässt aber Zeit zum Wählen. |
| Hochformat | Spiel ist für Querformat gebaut; im Hochformat erscheint ein Hinweis zum Drehen | Der Gesten-Kreis braucht Breite. |

## Kampf und Werte

| Frage | Entscheidung | Grund |
|---|---|---|
| Klassen | Keine. Vier Attribute (Kraft, Geschick, Wille, Ausdauer), 3 Punkte je Stufe | Wie gefordert. |
| Meisterschaft | Je Kunst Stufe 1–10 durch Gebrauch; Stufen schalten Kombos und Vorteile frei | Wer eine Kunst nutzt, wird darin besser. |
| Ressourcen | Leben, Ausdauer (Nahkampf, Ausweichen, Block), Mana (Runen, Kugeln, Beschwörungen) | Zwei Ressourcen verhindern, dass eine Kunst alles kann. |
| Elemente | Feuer, Eis, Blitz, Gift, Licht, Schatten, Erde, Silber, mit Reaktionen (z. B. Eis + Feuer = Zerspringen) | Gibt den Kugeln und Runen Tiefe; Silber ist die Waffe gegen Aschenwesen. |
| Schwierigkeit | Geschichte (Gegner 45 % weniger Schaden, 25 % weniger Leben, Parade-Fenster ×1,5), Normal, Albtraum (Gegner +50 % Schaden, +40 % Leben, Parade-Fenster ×0,8) | Wie gefordert; Werte in `DIFF` (`src/core/combat.ts`). |

## Speichern

| Frage | Entscheidung | Grund |
|---|---|---|
| Plätze | 4 Spielstände im `localStorage`, je Platz eigener Schlüssel; Export und Import als Datei | Mindestens 3 waren gefordert. |
| Wann | An Mondaltären (heilt, setzt Rückkehrpunkt) und automatisch bei jedem Kartenwechsel | Wie gefordert. |
| NG+ | Nach dem Abspann: Held, Meisterschaft, Ausrüstung, Kodex bleiben; Gegner stärker | Wie gefordert. |

## Grenzen und Alternativen

| Gefordert | Was geht nicht | Alternative |
|---|---|---|
| Steam-Veröffentlichung | Steam braucht ein Partner-Konto und eine App-ID des Nutzers | Electron-Builds sind fertig vorbereitet (`npm run dist:*`); Steam-Upload beschreibt die README. |
| iOS-/Android-Store | Braucht Konten, Xcode bzw. Android Studio auf einem eigenen Rechner | Capacitor ist eingerichtet; die Schritte stehen in der README. |
| Mac-Build | Ein signierter Mac-Build braucht einen Mac | Linux und Windows werden hier gebaut; Mac baut der Workflow `release` auf einem macOS-Runner von GitHub (unsigniert) oder `npm run dist:mac` auf einem Mac. |
| Windows-Installer | Der NSIS-Installer und die portable .exe brauchen beim Bauen unter Linux Wine | Hier entsteht ein zip mit `Moonsworn.exe`; Installer und portable .exe baut der Workflow `release` auf Windows. |
| 60 FPS mit 80 Gegnern nachweisen | Der Container hat keine GPU, WebGL läuft in Software (SwiftShader) mit 10 bis 14 Bildern je Sekunde, davon über 90 % im Grafiktreiber | Gemessen wird die Rechenzeit im Spiel: mit 114 Figuren braucht ein Schritt der Welt 0,4 bis 0,9 ms und ein ganzes Bild an Logik 1,1 bis 1,8 ms, also weit unter den 16,7 ms für 60 FPS. Auf echter Hardware mit `?stress` und F3 nachprüfen. |
| Eine Stunde ohne Fehler und Lecks | Läuft in Software-WebGL nur langsam | `scripts/soak.mjs` spielt eine Stunde mit zufälligen Gesten und Kartenwechseln und misst den Speicher nach erzwungener Bereinigung; Ergebnis in `docs/SOAK.md`. |
