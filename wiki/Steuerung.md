<!-- Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten -->

# Steuerung

[Wiki-Start](README.md) · **Steuerung** · [Kampfkünste](Kampfkuenste.md) · [Arsenal](Arsenal.md) · [Gegner](Gegner.md) · [Gegenstände](Gegenstaende.md) · [Welt und Geschichte](Welt-und-Geschichte.md) · [Zustände und Reaktionen](Zustaende-und-Reaktionen.md)

Aschenmond lässt sich mit Touch, Maus und Tastatur oder Gamepad spielen. Alle drei füttern dieselben Gesten: Was auf dem Handy ein Wischen im Kreis ist, ist am PC ein Ziehen mit der rechten Maustaste und am Gamepad ein Schnippen des rechten Sticks. Das Spiel erkennt selbst, womit du gerade spielst.

## Gesten-Kreis (Touch)

Der linke Daumen steuert einen Stick, der dort entsteht, wo du hinfasst. Unter dem rechten Daumen liegt der **Gesten-Kreis**. Um ihn liegt ein Fächer mit acht Feldern: innen die vier Hauptkünste, außen daneben ihre Partner. Ein Feld antippen wählt die Kunst, lange drücken öffnet ihr Ringmenü (ziehen und loslassen wählt). Langes Drücken im Kreis ist immer Halten und öffnet nie ein Menü. Der Linkshänder-Modus spiegelt alles.

| Geste | So geht es | Erkennung |
|---|---|---|
| Tippen | kurz antippen | höchstens 180 ms, kaum bewegt |
| Wischen ↑ ↓ ← → | aufsetzen, in eine Richtung ziehen, loslassen. ↑ ist vorwärts in Blickrichtung, ↓ nach hinten | mindestens 30 % des Radius, höchstens 40° neben der Achse |
| Halten | liegen lassen: lädt, blockt, spannt oder sammelt | ab 180 ms |
| Loslassen | nach dem Halten loslassen: die geladene Aktion |   |
| Gleiten | halten, in die andere Kreishälfte gleiten, loslassen (zum Beispiel Block → Konter) |   |
| Abbrechen | zurück in die Mitte ziehen und loslassen | Mitte = 20 % des Radius |

### Felder und Kreishälften

Jede Kunst gibt den beiden Kreishälften eine eigene Bedeutung. Die Hälfte zählt ab dem Aufsetzen.

|  | Kunst | Feld | linke Hälfte | rechte Hälfte |
|---|---|---|---|---|
| <img src="img/cat_blade.png" alt="Klingen" width="24"> | **[Klingen](Kampfkuenste.md#klingen)** | innen | Block · Parade | Hieb |
| <img src="img/cat_shield.png" alt="Schilde" width="24"> | **[Schilde](Kampfkuenste.md#schilde)** | außen, neben Klingen | Deckung | Stoß |
| <img src="img/cat_rune.png" alt="Runenwaffen" width="24"> | **[Runenwaffen](Kampfkuenste.md#runenwaffen)** | innen | Verzaubern | Runenwaffe |
| <img src="img/cat_form.png" alt="Verwandlungen" width="24"> | **[Verwandlungen](Kampfkuenste.md#verwandlungen)** | außen, neben Runenwaffen | Gabe | Angriff |
| <img src="img/cat_ranged.png" alt="Fernwaffen" width="24"> | **[Fernwaffen](Kampfkuenste.md#fernwaffen)** | innen | Rolle | Schuss |
| <img src="img/cat_ammo.png" alt="Geschossarten" width="24"> | **[Geschossarten](Kampfkuenste.md#geschossarten)** | außen, neben Fernwaffen | Rolle | Schuss |
| <img src="img/cat_orb.png" alt="Magiekugeln" width="24"> | **[Magiekugeln](Kampfkuenste.md#magiekugeln)** | innen | Werfen | Auf dich |
| <img src="img/cat_summon.png" alt="Beschwörungen" width="24"> | **[Beschwörungen](Kampfkuenste.md#beschwörungen)** | außen, neben Magiekugeln | Rufen | Rufen |

Was jede Geste in jeder Kunst auslöst, steht unter [Kampfkünste](Kampfkuenste.md). **Kombos** sind Gestenfolgen (die Kreishälfte ist egal), die du schnell hintereinander machst: höchstens 650 ms zwischen zwei Gesten.

## PC: Maus und Tastatur

| Maus | Wirkung |
|---|---|
| Maus bewegen | Blickrichtung |
| linke Maustaste | Tippen in der rechten Hälfte; gedrückt halten = Halten, beim Loslassen ziehen = Richtung |
| rechte Maustaste halten und ziehen | Wischen |
| Umschalt + Maus | dieselben Gesten in der linken Hälfte (Block, Parade, Werfen …) |
| Mausrad oder Tab halten | Ringmenü |

| Befehl | Tasten |
|---|---|
| Laufen nach oben | `W` / `↑` |
| Laufen nach unten | `S` / `↓` |
| Laufen nach links | `A` / `←` |
| Laufen nach rechts | `D` / `→` |
| Bestätigen | `Enter` / `E` |
| Zurück | `Esc` / `Rücktaste` |
| Pause | `Esc` / `P` |
| Ringmenü (halten) | `Tab` |
| Sprechen, benutzen | `E` / `F` |
| Ausweichen | `Leertaste` |
| Karte | `M` |
| Aufträge | `J` / `L` |
| Debug-Anzeige | `F3` / `^` |
| Klingen (mit Umschalt: Schilde) | `1` |
| Runenwaffen (mit Umschalt: Verwandlungen) | `2` |
| Fernwaffen (mit Umschalt: Geschossarten) | `3` |
| Magiekugeln (mit Umschalt: Beschwörungen) | `4` |
| Heiltrank | `Q` |

Alle Tasten lassen sich in den Einstellungen neu belegen.

## Gamepad

Linker Stick: laufen. Rechter Stick: kurz schnippen = Wischen, sonst Blickrichtung. Belegung nach Xbox-Bezeichnung:

| Knopf | Wirkung |
|---|---|
| **A** | Ausweichen; im Menü bestätigen |
| **B** | Heiltrank; im Menü zurück |
| **X** | Sprechen, benutzen |
| **Y** | Ringmenü (halten) |
| **LB** | Vorige Kategorie |
| **RB** | Nächste Kategorie |
| **LT** | Linke Kreishälfte (Block), dazu RT = Konter |
| **RT** | Tippen (halten = Halten) |
| **Back** | Karte |
| **Start** | Pause |

Im Ringmenü wählt der Stick, A bestätigt, B bricht ab, LB/RB blättern.

## Einstellungen

| Einstellung | Standard |
|---|---|
| Ringmenü hält das Spiel an | verlangsamt |
| Größe, Abstand, Deckkraft der Steuerung | 1 / 1 / 0,75 |
| Linkshänder-Modus | aus |
| Farbenblind-Farben für Elemente | aus |
| Schadenszahlen | an |
| Vibration | an |
| Schwierigkeit | Normal |
