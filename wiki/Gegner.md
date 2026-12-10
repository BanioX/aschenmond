<!-- Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten -->

# Gegner

[Wiki-Start](README.md) · [Steuerung](Steuerung.md) · [Kampfkünste](Kampfkuenste.md) · [Arsenal](Arsenal.md) · **Gegner** · [Gegenstände](Gegenstaende.md) · [Welt und Geschichte](Welt-und-Geschichte.md) · [Zustände und Reaktionen](Zustaende-und-Reaktionen.md)

Jeder Angriff wird angekündigt. **Gelbe** Angriffe kannst du parieren oder blocken, **rote** nur ausweichen. Nach schweren Angriffen bleibt ein Fenster zum Zurückschlagen. Schaden ist der Wert auf Normal; die Schwierigkeit ändert Leben und Schaden (Geschichte ×0,75/×0,55, Albtraum ×1,7/×2,4), Neues Spiel+ je Durchgang Leben ×2 und Schaden ×1,6.

Schwächen und Resistenzen sind Faktoren auf den Schaden des Elements (×0 = immun). **Häscher** sind Zwischenbosse, **Mondverderber** die Bosse der Kapitel.

## Übersicht

**Übungshof:** [Übungspuppe](#übungspuppe) · [Schlagpuppe](#schlagpuppe) · [Schildpuppe](#schildpuppe) · [Schützenpuppe](#schützenpuppe) · [Zauberpuppe](#zauberpuppe)

**Kapitel 1: Die Asche fällt:** [Aschenghul](#aschenghul) · [Ertrunkener](#ertrunkener) · [Wrackkrebs](#wrackkrebs) · [Moorwolf](#moorwolf) · [Aaskrähe](#aaskrähe) · [Sumpflauerer](#sumpflauerer) · [Irrflamme](#irrflamme) · [Dornenjünger](#dornenjünger) · [Aschenschütze](#aschenschütze) · [Gefallener Mönch](#gefallener-mönch) · [Glockengeist](#glockengeist) · **[Der Fährmann ohne Gesicht](#der-fährmann-ohne-gesicht)** · **[Schwester Kalk](#schwester-kalk)** · **[Die Glockenmutter](#die-glockenmutter)**

**Kapitel 2: Eisen und Schweigen:** [Frostwolf](#frostwolf) · [Frostwiedergänger](#frostwiedergänger) · [Salzgolem](#salzgolem) · [Grubenkriecher](#grubenkriecher) · [Rabenritter](#rabenritter) · [Rabenschütze](#rabenschütze) · [Stiller Fechter](#stiller-fechter) · [Hohlhund](#hohlhund) · [Schneeharpyie](#schneeharpyie) · [Eisenknecht](#eisenknecht) · **[Rabenfürst Vael](#rabenfürst-vael)** · **[Die Salzwitwe](#die-salzwitwe)** · **[Der Eisenhirte](#der-eisenhirte)**

**Kapitel 3: Das Licht, das frisst:** [Leerling](#leerling) · [Aschentitan](#aschentitan) · [Mondmotte](#mondmotte) · [Dünenschleicher](#dünenschleicher) · [Sternenseher](#sternenseher) · [Spiegelritter](#spiegelritter) · [Finsternispriester](#finsternispriester) · [Schemen](#schemen) · [Klinge des Hofes](#klinge-des-hofes) · [Narbenschlange](#narbenschlange) · **[Der Sternenschmied](#der-sternenschmied)** · **[Der Aschenreiter](#der-aschenreiter)** · **[Die Mondbraut](#die-mondbraut)**

**Finale:** **[Morvath, der Mondfresser](#morvath-der-mondfresser)**

## Bosse und Häscher

### Der Fährmann ohne Gesicht

> **Häscher** · Kapitel 1: Die Asche fällt

<img src="img/foe_ferryman.png" alt="Der Fährmann ohne Gesicht" width="160">

Er setzt die Toten über das Weidenmoor – nur ans falsche Ufer. Seine Laterne zieht Seelen an wie Motten.

> *„Ein Platz ist noch frei in meinem Boot.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 4200 |
| Schaden | 14 |
| Rüstung | 8 |
| Tempo | 2,2 |
| Schwächen | Feuer ×1,25, Licht ×1,4, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6, Eis ×0,6 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4) |
| Erfahrung, Gold | 320, 24–72 |
| Wo | [Weidenmoor](Welt-und-Geschichte.md#weidenmoor) |

**Angriffe**

- `pole` **Nahkampf**: Schaden 15, gelb: parierbar, Ankündigung 0,6 s, 3 m · 40°, frühestens alle 2 s
- `sweep` **Fächerhieb**: Schaden 18, **rot: nur ausweichen**, Ankündigung 0,95 s, 3 m · 220°, frühestens alle 6 s
- `lantern` **Zauber**: Schaden 13, gelb: parierbar, Ankündigung 0,8 s, 3 Geschosse, zielsuchend, Schatten, frühestens alle 5 s
- `fogstep` **Sprung**: Schaden 14, gelb: parierbar, Ankündigung 0,6 s, Radius 1,6 m, frühestens alle 7 s
- `tide` **Nova**: Schaden 20, **rot: nur ausweichen**, Ankündigung 1,2 s, Radius 3,6 m, Eis, [Verlangsamt](Zustaende-und-Reaktionen.md#verlangsamt) (2,5 s, Stärke 0,5), frühestens alle 9 s
- `call` **Ruft Hilfe**: ruft 2× Ertrunkener, Ankündigung 1 s, frühestens alle 16 s

**Phasen**

- zu Beginn: `pole`, `sweep`, `lantern`, `fogstep`
- ab 50 % Leben: `pole`, `sweep`, `lantern`, `fogstep`, `tide`, `call`; ruft 3× Ertrunkener

### Schwester Kalk

> **Häscher** · Kapitel 1: Die Asche fällt

<img src="img/foe_sister_lime.png" alt="Schwester Kalk" width="160">

Einst Heilerin, jetzt kalkweiß und vielarmig. Ihr Nebel brennt in der Lunge, ihre Jünger schirmen sie ab.

> *„Halt still. Es tut nur einmal weh.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 4000 |
| Schaden | 13 |
| Rüstung | 6 |
| Tempo | 2,4 |
| Schwächen | Feuer ×1,5, Wind ×1,3 |
| Resistenzen | Gift ×0,1 |
| Erfahrung, Gold | 300, 24–72 |
| Wo | [Flüsterwald](Welt-und-Geschichte.md#flüsterwald) |

**Angriffe**

- `lash` **Nahkampf**: Schaden 13, gelb: parierbar, Ankündigung 0,5 s, 2,2 m · 140°, frühestens alle 2 s
- `mist` **Regen von oben**: Schaden 10, gelb: parierbar, Ankündigung 0,9 s, 4 Geschosse, Explosion 1,8 m, Gift, [Vergiftet](Zustaende-und-Reaktionen.md#vergiftet) (4 s, Stärke 0,35), frühestens alle 6 s
- `breath` **Fächerhieb**: Schaden 16, **rot: nur ausweichen**, Ankündigung 1 s, 4 m · 60°, Gift, [Vergiftet](Zustaende-und-Reaktionen.md#vergiftet) (5 s, Stärke 0,4), frühestens alle 7 s
- `disciples` **Ruft Hilfe**: ruft 1× Dornenjünger, Ankündigung 1 s, frühestens alle 18 s
- `mend` **Heilung**: heilt 8 % des Lebens im Umkreis 4 m, Ankündigung 0,8 s, frühestens alle 14 s
- `lime` **Nova**: Schaden 13, gelb: parierbar, Ankündigung 0,8 s, Radius 2,6 m, Gift, [Geblendet](Zustaende-und-Reaktionen.md#geblendet) (2 s), frühestens alle 9 s

**Phasen**

- zu Beginn: `lash`, `mist`, `breath`, `disciples`
- ab 50 % Leben: `lash`, `mist`, `breath`, `mend`, `lime`, `disciples`; ruft 3× Aschenghul

### Die Glockenmutter

> **Mondverderber** · Kapitel 1: Die Asche fällt

<img src="img/foe_bell_mother.png" alt="Die Glockenmutter" width="160">

Die letzte Äbtissin der Versunkenen Abtei. Sie wurde eins mit ihrer Glocke, und jeder Schlag ruft die Ertrunkenen. Schall bricht Schilde.

> *„Hörst du sie? Alle meine Ertrunkenen. Sie singen für dich.“*

|  |  |
|---|---|
| Rang | Mondverderber · Boss |
| Leben | 7600 |
| Schaden | 17 |
| Rüstung | 15 |
| Tempo | 1,7 |
| Schwächen | Feuer ×1,25, Licht ×1,3, Blitz ×1,2, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4), Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 650, 60–180 |
| Wo | [Versunkene Abtei](Welt-und-Geschichte.md#versunkene-abtei) |

**Angriffe**

- `toll` **Nahkampf**: Schaden 20, gelb: parierbar, Ankündigung 0,85 s, 3 m · 120°, frühestens alle 2,2 s
- `chime` **Schuss**: Schaden 17, gelb: parierbar, Ankündigung 0,8 s, 3 Geschosse, Schatten, frühestens alle 5 s
- `knell` **Nova**: Schaden 22, **rot: nur ausweichen**, Ankündigung 1,15 s, Radius 3,6 m, Schatten, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,7 s), frühestens alle 8 s
- `drowned` **Ruft Hilfe**: ruft 2× Ertrunkener, Ankündigung 1 s, frühestens alle 18 s
- `lunge` **Sprung**: Schaden 24, gelb: parierbar, Ankündigung 0,95 s, Radius 2,6 m, frühestens alle 8 s
- `peal` **Strahl**: Schaden 19, **rot: nur ausweichen**, Ankündigung 1,3 s, Länge 11 m, Schatten, frühestens alle 12 s
- `bellrain` **Regen von oben**: Schaden 17, gelb: parierbar, Ankündigung 1 s, 6 Geschosse, Explosion 1,6 m, frühestens alle 10 s

**Phasen**

- zu Beginn: `toll`, `chime`, `knell`
- ab 65 % Leben: `toll`, `chime`, `knell`, `lunge`, `drowned`; ruft 3× Ertrunkener
- ab 30 % Leben: `toll`, `knell`, `lunge`, `peal`, `bellrain`, `drowned`; Tempo ×1,2; ruft 3× Glockengeist

### Rabenfürst Vael

> **Häscher** · Kapitel 2: Eisen und Schweigen

<img src="img/foe_raven_lord.png" alt="Rabenfürst Vael" width="160">

Herr der Rabenhöhen, mehr Vogel als Mensch. Wird er bedrängt, zerfällt er in einen Krähenschwarm und setzt sich neu zusammen.

> *„Ein Wurm auf meinem Berg. Wie kühn.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 12000 |
| Schaden | 22 |
| Rüstung | 18 |
| Tempo | 3,2 |
| Schwächen | Blitz ×1,5, Feuer ×1,2, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | Wind ×0,5 |
| Eigenschaften | Fliegt (fliegt über Hindernisse), Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag) |
| Erfahrung, Gold | 800, 72–168 |
| Wo | [Rabenhöhen](Welt-und-Geschichte.md#rabenhöhen) |

**Angriffe**

- `slash` **Nahkampf**: Schaden 24, gelb: parierbar, Ankündigung 0,5 s, 2,2 m · 90°, frühestens alle 1,8 s
- `slash2` **Nahkampf**: Schaden 24, gelb: parierbar, Ankündigung 0,45 s, 2,2 m · 90°, frühestens alle 2,4 s
- `feathers` **Schuss**: Schaden 15, gelb: parierbar, Ankündigung 0,55 s, 5 Geschosse, frühestens alle 4 s
- `dive` **Ansturm**: Schaden 33, **rot: nur ausweichen**, Ankündigung 0,8 s, frühestens alle 6 s
- `flock` **Ruft Hilfe**: ruft 3× Aaskrähe, Ankündigung 1 s, frühestens alle 14 s
- `storm` **Regen von oben**: Schaden 24, **rot: nur ausweichen**, Ankündigung 1,1 s, 8 Geschosse, Explosion 1,2 m, frühestens alle 9 s

**Phasen**

- zu Beginn: `slash`, `slash2`, `feathers`, `dive`
- ab 55 % Leben: `slash`, `feathers`, `dive`, `flock`; Tempo ×1,2; ruft 3× Aaskrähe
- ab 25 % Leben: `slash`, `slash2`, `dive`, `storm`, `flock`

### Die Salzwitwe

> **Häscher** · Kapitel 2: Eisen und Schweigen

<img src="img/foe_salt_widow.png" alt="Die Salzwitwe" width="160">

Sie weinte, bis aus ihren Tränen Salz wurde, und aus dem Salz Diener. In den Minen gräbt sie nach etwas, das der Zirkel vergrub.

> *„Jede Träne ein Diener. Ich habe viel geweint.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 11000 |
| Schaden | 21 |
| Rüstung | 20 |
| Tempo | 2 |
| Schwächen | Blitz ×1,4, Eis ×1,2 |
| Resistenzen | Erde ×0,4, Gift ×0,5 |
| Erfahrung, Gold | 820, 72–168 |
| Wo | [Salzminen](Welt-und-Geschichte.md#salzminen) |

**Angriffe**

- `shards` **Zauber**: Schaden 21, gelb: parierbar, Ankündigung 0,8 s, 3 Geschosse, frühestens alle 3 s
- `staff` **Nahkampf**: Schaden 21, gelb: parierbar, Ankündigung 0,6 s, 2,2 m · 90°, frühestens alle 2,5 s
- `saltfall` **Regen von oben**: Schaden 25, **rot: nur ausweichen**, Ankündigung 1 s, 6 Geschosse, Explosion 1,5 m, frühestens alle 8 s
- `crystal` **Nova**: Schaden 27, **rot: nur ausweichen**, Ankündigung 1,1 s, Radius 3,2 m, Erde, [Gefesselt](Zustaende-und-Reaktionen.md#gefesselt) (1,2 s), frühestens alle 9 s
- `golem` **Ruft Hilfe**: ruft 1× Salzgolem, Ankündigung 1 s, frühestens alle 22 s
- `tears` **Heilung**: heilt 6 % des Lebens im Umkreis 5 m, Ankündigung 0,8 s, frühestens alle 15 s

**Phasen**

- zu Beginn: `shards`, `staff`, `saltfall`
- ab 50 % Leben: `shards`, `staff`, `saltfall`, `crystal`, `golem`, `tears`; ruft 3× Grubenkriecher

### Der Eisenhirte

> **Mondverderber** · Kapitel 2: Eisen und Schweigen

<img src="img/foe_iron_shepherd.png" alt="Der Eisenhirte" width="160">

Einst Hauptmann der Silbernen Wacht und Brannocs Freund. Jetzt treibt er die Eisenknechte wie eine Herde, mit Kette und Hirtenhaken.

> *„Noch ein verlorenes Schaf. Komm zur Herde.“*

|  |  |
|---|---|
| Rang | Mondverderber · Boss |
| Leben | 34000 |
| Schaden | 28 |
| Rüstung | 42 |
| Tempo | 1,9 |
| Schwächen | Blitz ×1,5 |
| Resistenzen | Feuer ×0,8, Gift ×0,4 |
| Eigenschaften | Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 1600, 180–420 |
| Wo | [Schweigendes Kloster](Welt-und-Geschichte.md#schweigendes-kloster) |

**Angriffe**

- `crook` **Nahkampf**: Schaden 34, gelb: parierbar, Ankündigung 0,75 s, 3,2 m · 130°, frühestens alle 2,2 s
- `reap` **Fächerhieb**: Schaden 42, **rot: nur ausweichen**, Ankündigung 1,05 s, 3,4 m · 240°, frühestens alle 7 s
- `chain` **Schuss**: Schaden 22, gelb: parierbar, Ankündigung 0,7 s, Netz, [Gefesselt](Zustaende-und-Reaktionen.md#gefesselt) (1,5 s), frühestens alle 7 s
- `stampede` **Ansturm**: Schaden 45, **rot: nur ausweichen**, Ankündigung 0,9 s, frühestens alle 9 s
- `slam` **Nova**: Schaden 36, gelb: parierbar, Ankündigung 1 s, Radius 3 m, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,6 s), frühestens alle 8 s
- `herd` **Ruft Hilfe**: ruft 1× Eisenknecht, Ankündigung 1 s, frühestens alle 22 s
- `bellow` **Nova**: Schaden 45, **rot: nur ausweichen**, Ankündigung 1,4 s, Radius 5 m, [Geschwächt](Zustaende-und-Reaktionen.md#geschwächt) (5 s, Stärke 0,3), frühestens alle 14 s

**Phasen**

- zu Beginn: `crook`, `reap`, `chain`, `slam`
- ab 60 % Leben: `crook`, `reap`, `chain`, `stampede`, `slam`, `herd`; ruft 3× Eisenknecht
- ab 25 % Leben: `crook`, `reap`, `stampede`, `bellow`, `herd`; Tempo ×1,25

### Der Sternenschmied

> **Häscher** · Kapitel 3: Das Licht, das frisst

<img src="img/foe_star_smith.png" alt="Der Sternenschmied" width="160">

Er schmiedet in den Ruinen des Zirkels Waffen aus gefallenem Sternenstaub. Jeder Hammerschlag lässt Funken regnen.

> *„Ein feines Stück Stahl. Ich schmelze es ein.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 15000 |
| Schaden | 34 |
| Rüstung | 38 |
| Tempo | 2 |
| Schwächen | Eis ×1,4, Gift ×1,2 |
| Resistenzen | Blitz ×0,3, Feuer ×0,6 |
| Eigenschaften | Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 1700, 144–312 |
| Wo | [Sternenruinen](Welt-und-Geschichte.md#sternenruinen) |

**Angriffe**

- `hammer` **Nahkampf**: Schaden 41, gelb: parierbar, Ankündigung 0,8 s, 2,6 m · 90°, frühestens alle 2 s
- `sparks` **Schuss**: Schaden 20, gelb: parierbar, Ankündigung 0,55 s, 5 Geschosse, Blitz, frühestens alle 4 s
- `anvil` **Nova**: Schaden 48, **rot: nur ausweichen**, Ankündigung 1,1 s, Radius 3,4 m, Blitz, [Geschockt](Zustaende-und-Reaktionen.md#geschockt) (2 s, Stärke 0,4), frühestens alle 8 s
- `starfall` **Regen von oben**: Schaden 41, **rot: nur ausweichen**, Ankündigung 1,1 s, 7 Geschosse, Explosion 1,6 m, Blitz, frühestens alle 10 s
- `forge` **Ruft Hilfe**: ruft 1× Spiegelritter, Ankündigung 1 s, frühestens alle 24 s

**Phasen**

- zu Beginn: `hammer`, `sparks`, `anvil`
- ab 50 % Leben: `hammer`, `sparks`, `anvil`, `starfall`, `forge`

### Der Aschenreiter

> **Häscher** · Kapitel 3: Das Licht, das frisst

<img src="img/foe_ash_rider.png" alt="Der Aschenreiter" width="160">

Er reitet auf einer Wolke aus Glut über die Wüste und zieht eine Feuerspur hinter sich her. Wer ihm im Weg steht, verbrennt.

> *„Die Wüste war einmal ein Meer. Ich habe es verbrannt.“*

|  |  |
|---|---|
| Rang | Häscher · Boss |
| Leben | 19000 |
| Schaden | 36 |
| Rüstung | 26 |
| Tempo | 3,6 |
| Schwächen | Eis ×1,6, Wind ×1,2 |
| Resistenzen | Feuer ×0,1 |
| Eigenschaften | Fliegt (fliegt über Hindernisse) |
| Erfahrung, Gold | 1700, 144–312 |
| Wo | [Aschenwüste](Welt-und-Geschichte.md#aschenwüste) |

**Angriffe**

- `lance` **Nahkampf**: Schaden 43, gelb: parierbar, Ankündigung 0,6 s, 3 m · 40°, frühestens alle 2 s
- `ride` **Ansturm**: Schaden 54, **rot: nur ausweichen**, Ankündigung 0,85 s, Feuer, [Brennt](Zustaende-und-Reaktionen.md#brennt) (3 s, Stärke 0,4), frühestens alle 6 s
- `embers` **Regen von oben**: Schaden 36, gelb: parierbar, Ankündigung 0,9 s, 6 Geschosse, Explosion 1,5 m, Feuer, [Brennt](Zustaende-und-Reaktionen.md#brennt) (3 s, Stärke 0,3), frühestens alle 7 s
- `wheel` **Fächerhieb**: Schaden 43, gelb: parierbar, Ankündigung 0,8 s, 3 m · 300°, frühestens alle 6 s
- `pack` **Ruft Hilfe**: ruft 1× Dünenschleicher, Ankündigung 1 s, frühestens alle 22 s

**Phasen**

- zu Beginn: `lance`, `ride`, `wheel`
- ab 50 % Leben: `lance`, `ride`, `embers`, `wheel`, `pack`; Tempo ×1,2; ruft 3× Dünenschleicher

### Die Mondbraut

> **Mondverderber** · Kapitel 3: Das Licht, das frisst

<img src="img/foe_moon_bride.png" alt="Die Mondbraut" width="160">

Ilyra, Morvaths Schwester, mit dem Mond vermählt, um das Tor im Turm offen zu halten. Licht und Schatten wechseln in ihr wie Ebbe und Flut. Sie kämpft, aber sie hasst nicht.

> *„Geh zurück, Junge. Ich will dir nicht wehtun.“*

|  |  |
|---|---|
| Rang | Mondverderber · Boss |
| Leben | 30000 |
| Schaden | 38 |
| Rüstung | 25 |
| Tempo | 2,4 |
| Schwächen | Gift ×1,3, Erde ×1,2 |
| Resistenzen | Licht ×0,4, Schatten ×0,4 |
| Eigenschaften | Fliegt (fliegt über Hindernisse) |
| Erfahrung, Gold | 3200, 360–780 |
| Wo | [Mondturm](Welt-und-Geschichte.md#mondturm) |

**Angriffe**

- `veil` **Nahkampf**: Schaden 42, gelb: parierbar, Ankündigung 0,6 s, 2,8 m · 140°, frühestens alle 2 s
- `moonlight` **Zauber**: Schaden 38, gelb: parierbar, Ankündigung 0,8 s, 3 Geschosse, zielsuchend, Licht, frühestens alle 4 s
- `lightbeam` **Strahl**: Schaden 46, **rot: nur ausweichen**, Ankündigung 1,2 s, Länge 12 m, Licht, frühestens alle 10 s
- `shadoworbs` **Zauber**: Schaden 42, gelb: parierbar, Ankündigung 0,8 s, 5 Geschosse, Schatten, frühestens alle 5 s
- `eclipse` **Nova**: Schaden 57, **rot: nur ausweichen**, Ankündigung 1,3 s, Radius 4,2 m, Schatten, [Geblendet](Zustaende-und-Reaktionen.md#geblendet) (2,5 s), frühestens alle 10 s
- `moths` **Ruft Hilfe**: ruft 2× Mondmotte, Ankündigung 1 s, frühestens alle 20 s
- `vow` **Heilung**: heilt 5 % des Lebens im Umkreis 3 m, Ankündigung 0,8 s, frühestens alle 20 s

**Phasen**

- zu Beginn: `veil`, `moonlight`, `lightbeam`
- ab 65 % Leben: `veil`, `shadoworbs`, `eclipse`, `moths`; ruft 3× Schemen
- ab 30 % Leben: `veil`, `moonlight`, `lightbeam`, `shadoworbs`, `eclipse`, `vow`; Tempo ×1,15; ruft 3× Mondmotte

### Morvath, der Mondfresser

> **Endgegner** · Finale

<img src="img/foe_morvath.png" alt="Morvath, der Mondfresser" width="160">

Letzter Erbe des Silbernen Zirkels. Er will den Dämon im Mond verschlingen und selbst zum Mond werden. Ruhig, höflich, überzeugt – und bereit, Velgrund dafür in Asche zu legen.

> *„Du bist weit gekommen, Taren. Setz dich. Lass mich dir erklären, warum du verlieren musst.“*

|  |  |
|---|---|
| Rang | Endgegner · Boss |
| Leben | 52000 |
| Schaden | 42 |
| Rüstung | 30 |
| Tempo | 2,6 |
| Schwächen | Licht ×1,2 |
| Resistenzen | Schatten ×0,6, Gift ×0,7 |
| Eigenschaften | Zauberbann (wirft Zauber des Helden in der Nähe zurück) |
| Erfahrung, Gold | 6000, 800–1200 |
| Wo | [Thron der Asche](Welt-und-Geschichte.md#thron-der-asche) |

**Angriffe**

- `starbolt` **Zauber**: Schaden 42, gelb: parierbar, Ankündigung 0,8 s, 3 Geschosse, Blitz, frühestens alle 3 s
- `rebuke` **Bannhaltung**: hält 1,2 s einen Bann, der Zauber zurückwirft, Ankündigung 0,2 s, frühestens alle 5 s
- `staff` **Nahkampf**: Schaden 46, gelb: parierbar, Ankündigung 0,55 s, 2,6 m · 50°, frühestens alle 2,2 s
- `sigil` **Nova**: Schaden 59, **rot: nur ausweichen**, Ankündigung 1,1 s, Radius 3,4 m, Licht, [Verstummt](Zustaende-und-Reaktionen.md#verstummt) (3 s), frühestens alle 9 s
- `moonbeam` **Strahl**: Schaden 55, **rot: nur ausweichen**, Ankündigung 1,2 s, Länge 13 m, Licht, frühestens alle 9 s
- `claw` **Fächerhieb**: Schaden 55, gelb: parierbar, Ankündigung 0,7 s, 3 m · 160°, frühestens alle 3 s
- `moonfall` **Regen von oben**: Schaden 50, gelb: parierbar, Ankündigung 1 s, 8 Geschosse, Explosion 1,7 m, Licht, frühestens alle 8 s
- `shades` **Ruft Hilfe**: ruft 2× Schemen, Ankündigung 1 s, frühestens alle 20 s
- `void` **Nova**: Schaden 76, **rot: nur ausweichen**, Ankündigung 1,5 s, Radius 5,2 m, Schatten, [Verflucht](Zustaende-und-Reaktionen.md#verflucht) (6 s, Stärke 0,3), frühestens alle 12 s
- `eclipse` **Strahl**: Schaden 50, **rot: nur ausweichen**, Ankündigung 1,2 s, Länge 13 m, Schatten, [Entzug](Zustaende-und-Reaktionen.md#entzug) (0,5 s, Stärke 0,4), frühestens alle 10 s
- `devour` **Ansturm**: Schaden 67, gelb: parierbar, Ankündigung 0,8 s, Schatten, frühestens alle 7 s
- `voidlings` **Ruft Hilfe**: ruft 3× Leerling, Ankündigung 1 s, frühestens alle 18 s

**Phasen**

- zu Beginn: `starbolt`, `rebuke`, `staff`, `sigil`
- ab 66 % Leben: `moonbeam`, `claw`, `moonfall`, `shades`, `staff`; Tempo ×1,1; ruft 3× Schemen
- ab 33 % Leben: `void`, `eclipse`, `devour`, `claw`, `voidlings`; Tempo ×1,25; ruft 3× Leerling

## Übungshof

### Übungspuppe

<img src="img/foe_dummy.png" alt="Übungspuppe" width="96">

Stroh und Sackleinen. Hält alles aus und beschwert sich nie.

|  |  |
|---|---|
| Rang | Fußvolk · Puppe |
| Leben | 9999 |
| Schaden | 0 |
| Rüstung | 0 |
| Tempo | 0 |
| Schwächen | – |
| Resistenzen | – |
| Erfahrung, Gold | 0, 2–6 (Chance 45 %) |
| Wo | [Übungshof der Wacht](Welt-und-Geschichte.md#übungshof-der-wacht) |

### Schlagpuppe

<img src="img/foe_dummy_strike.png" alt="Schlagpuppe" width="96">

Ein Holzarm an einer Feder. Schlägt langsam und kündigt es an – übe die Parade.

|  |  |
|---|---|
| Rang | Fußvolk · Puppe |
| Leben | 9999 |
| Schaden | 6 |
| Rüstung | 0 |
| Tempo | 0 |
| Schwächen | – |
| Resistenzen | – |
| Erfahrung, Gold | 0, 2–6 (Chance 45 %) |
| Wo | [Übungshof der Wacht](Welt-und-Geschichte.md#übungshof-der-wacht) |

**Angriffe**

- `swing` **Nahkampf**: Schaden 6, gelb: parierbar, Ankündigung 0,9 s, 2,2 m · 120°, frühestens alle 2,2 s

### Schildpuppe

<img src="img/foe_dummy_shield.png" alt="Schildpuppe" width="96">

Trägt einen Turmschild. Von vorne zwecklos – geh herum oder stoß den Schild weg.

|  |  |
|---|---|
| Rang | Fußvolk · Puppe |
| Leben | 9999 |
| Schaden | 0 |
| Rüstung | 0 |
| Tempo | 0 |
| Schwächen | – |
| Resistenzen | – |
| Eigenschaften | Deckung vorn (von vorn nur mit schweren Hieben, Schildstößen oder Zaubern zu treffen) |
| Erfahrung, Gold | 0, 2–6 (Chance 45 %) |
| Wo | [Übungshof der Wacht](Welt-und-Geschichte.md#übungshof-der-wacht) |

### Schützenpuppe

<img src="img/foe_dummy_archer.png" alt="Schützenpuppe" width="96">

Eine Armbrust auf einem Drehgestell. Schießt langsame Bolzen – weich aus oder pariere sie mit dem Schild.

|  |  |
|---|---|
| Rang | Fußvolk · Standgeschütz |
| Leben | 9999 |
| Schaden | 5 |
| Rüstung | 0 |
| Tempo | 0 |
| Schwächen | – |
| Resistenzen | – |
| Erfahrung, Gold | 0, 2–6 (Chance 45 %) |
| Wo | [Übungshof der Wacht](Welt-und-Geschichte.md#übungshof-der-wacht) |

**Angriffe**

- `bolt` **Schuss**: Schaden 5, gelb: parierbar, Ankündigung 1 s, frühestens alle 3 s

### Zauberpuppe

<img src="img/foe_dummy_mage.png" alt="Zauberpuppe" width="96">

Trägt einen spitzen Hut und ein Bannsiegel. Verschluckt Zauber, wenn sie leuchtet – greif dann mit Stahl an.

|  |  |
|---|---|
| Rang | Fußvolk · Standgeschütz |
| Leben | 9999 |
| Schaden | 4 |
| Rüstung | 0 |
| Tempo | 0 |
| Schwächen | – |
| Resistenzen | – |
| Eigenschaften | Zauberbann (wirft Zauber des Helden in der Nähe zurück) |
| Erfahrung, Gold | 0, 2–6 (Chance 45 %) |
| Wo | [Übungshof der Wacht](Welt-und-Geschichte.md#übungshof-der-wacht) |

**Angriffe**

- `ward` **Bannhaltung**: hält 2 s einen Bann, der Zauber zurückwirft, Ankündigung 0,3 s, frühestens alle 4 s
- `spark` **Zauber**: Schaden 4, gelb: parierbar, Ankündigung 1 s, Schatten, frühestens alle 5 s

## Kapitel 1: Die Asche fällt

### Aschenghul

<img src="img/foe_ash_ghoul.png" alt="Aschenghul" width="96">

Was die Fäule von einem Menschen übrig lässt: graue Haut, glühende Augen, Hunger. Allein harmlos, im Rudel tödlich.

|  |  |
|---|---|
| Rang | Fußvolk · Schwarm |
| Leben | 40 |
| Schaden | 8 |
| Rüstung | 0 |
| Tempo | 2,9 |
| Schwächen | Feuer ×1,25, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4), Schwarm (+10 % Schaden je weiterem Schwarm-Gegner in der Nähe (bis +30 %)), stärker bei Neumond |
| Erfahrung, Gold | 10, 2–6 (Chance 45 %) |
| Wo | [Sturmklippen](Welt-und-Geschichte.md#sturmklippen), [Flüsterwald](Welt-und-Geschichte.md#flüsterwald), [Weidenmoor](Welt-und-Geschichte.md#weidenmoor), [Versunkene Abtei](Welt-und-Geschichte.md#versunkene-abtei), gerufen von Schwester Kalk |

**Angriffe**

- `claw` **Nahkampf**: Schaden 8, gelb: parierbar, Ankündigung 0,42 s, 1,4 m · 90°, frühestens alle 1,8 s
- `lunge` **Nahkampf**: Schaden 10, gelb: parierbar, Ankündigung 0,6 s, 2 m · 90°, frühestens alle 4 s

### Ertrunkener

<img src="img/foe_drowned.png" alt="Ertrunkener" width="96">

Die Glocke der Abtei ruft sie aus dem Meer. Sie sind langsam, schwer von Wasser und schlagen hart zu.

|  |  |
|---|---|
| Rang | Fußvolk · Wüterich |
| Leben | 72 |
| Schaden | 12 |
| Rüstung | 6 |
| Tempo | 1,6 |
| Schwächen | Feuer ×1,25, Blitz ×1,4, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6, Eis ×0,8 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4), Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 16, 2–6 (Chance 45 %) |
| Wo | [Sturmklippen](Welt-und-Geschichte.md#sturmklippen), [Versunkene Abtei](Welt-und-Geschichte.md#versunkene-abtei), gerufen von Der Fährmann ohne Gesicht, Die Glockenmutter |

**Angriffe**

- `smash` **Nahkampf**: Schaden 14, gelb: parierbar, Ankündigung 0,75 s, 1,8 m · 90°, frühestens alle 1,8 s
- `drag` **Fächerhieb**: Schaden 18, **rot: nur ausweichen**, Ankündigung 0,9 s, 2,2 m · 160°, frühestens alle 6 s

### Wrackkrebs

<img src="img/foe_wreck_crab.png" alt="Wrackkrebs" width="96">

Ein Panzer so dick wie Schiffsplanken. Von vorne prallt jeder Hieb ab – geh um ihn herum.

|  |  |
|---|---|
| Rang | Fußvolk · Schildträger |
| Leben | 60 |
| Schaden | 10 |
| Rüstung | 25 |
| Tempo | 1,9 |
| Schwächen | Blitz ×1,5, Feuer ×1,2 |
| Resistenzen | Eis ×0,7 |
| Eigenschaften | Deckung vorn (von vorn nur mit schweren Hieben, Schildstößen oder Zaubern zu treffen) |
| Erfahrung, Gold | 14, 2–6 (Chance 45 %) |
| Wo | [Sturmklippen](Welt-und-Geschichte.md#sturmklippen) |

**Angriffe**

- `pinch` **Nahkampf**: Schaden 10, gelb: parierbar, Ankündigung 0,5 s, 1,5 m · 90°, frühestens alle 1,8 s
- `snap` **Nahkampf**: Schaden 16, gelb: parierbar, Ankündigung 0,8 s, 1,7 m · 90°, frühestens alle 5 s

### Moorwolf

<img src="img/foe_moor_wolf.png" alt="Moorwolf" width="96">

Die Asche hat die Wölfe des Weidenmoors nicht getötet, nur hungriger gemacht. Sie jagen im Rudel und umkreisen dich.

|  |  |
|---|---|
| Rang | Fußvolk · Plänkler |
| Leben | 38 |
| Schaden | 9 |
| Rüstung | 0 |
| Tempo | 3,8 |
| Schwächen | Feuer ×1,3, Gift ×1,2, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | – |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), stärker bei Vollmond |
| Erfahrung, Gold | 12, 2–6 (Chance 45 %) |
| Wo | [Flüsterwald](Welt-und-Geschichte.md#flüsterwald), [Weidenmoor](Welt-und-Geschichte.md#weidenmoor) |

**Angriffe**

- `bite` **Nahkampf**: Schaden 9, gelb: parierbar, Ankündigung 0,4 s, 1,4 m · 90°, frühestens alle 1,8 s
- `pounce` **Sprung**: Schaden 12, gelb: parierbar, Ankündigung 0,6 s, Radius 1,2 m, frühestens alle 5 s

### Aaskrähe

<img src="img/foe_carrion_crow.png" alt="Aaskrähe" width="96">

Sie fressen Asche und werden davon nicht satt. Ein Schwarm hackt nach den Augen und flieht, bevor du triffst.

|  |  |
|---|---|
| Rang | Fußvolk · Flieger |
| Leben | 18 |
| Schaden | 6 |
| Rüstung | 0 |
| Tempo | 4,4 |
| Schwächen | Feuer ×1,3, Gift ×1,2, Wind ×1,6, Blitz ×1,3, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | – |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), Fliegt (fliegt über Hindernisse), Schwarm (+10 % Schaden je weiterem Schwarm-Gegner in der Nähe (bis +30 %)) |
| Erfahrung, Gold | 7, 2–6 (Chance 45 %) |
| Wo | [Sturmklippen](Welt-und-Geschichte.md#sturmklippen), [Flüsterwald](Welt-und-Geschichte.md#flüsterwald), [Weidenmoor](Welt-und-Geschichte.md#weidenmoor), [Rabenhöhen](Welt-und-Geschichte.md#rabenhöhen), gerufen von Rabenfürst Vael |

**Angriffe**

- `peck` **Nahkampf**: Schaden 6, gelb: parierbar, Ankündigung 0,35 s, 1,3 m · 90°, frühestens alle 1,4 s
- `dive` **Ansturm**: Schaden 7, gelb: parierbar, Ankündigung 0,55 s, frühestens alle 5 s

### Sumpflauerer

<img src="img/foe_bog_lurker.png" alt="Sumpflauerer" width="96">

Lauert unter dem Wasser der Stege und spuckt Gift aus der Deckung. Feuer treibt ihn heraus.

|  |  |
|---|---|
| Rang | Fußvolk · Schütze |
| Leben | 55 |
| Schaden | 10 |
| Rüstung | 4 |
| Tempo | 2,4 |
| Schwächen | Feuer ×1,5, Eis ×1,2 |
| Resistenzen | Gift ×0,2 |
| Erfahrung, Gold | 14, 2–6 (Chance 45 %) |
| Wo | [Weidenmoor](Welt-und-Geschichte.md#weidenmoor) |

**Angriffe**

- `spit` **Schuss**: Schaden 8, gelb: parierbar, Ankündigung 0,55 s, Explosion 1,2 m, Gift, [Vergiftet](Zustaende-und-Reaktionen.md#vergiftet) (4 s, Stärke 0,3), frühestens alle 2,4 s
- `bite` **Nahkampf**: Schaden 12, gelb: parierbar, Ankündigung 0,45 s, 1,6 m · 90°, frühestens alle 1,8 s

### Irrflamme

<img src="img/foe_will_o.png" alt="Irrflamme" width="96">

Kleine Flammen über dem Moor, die nach Wanderern rufen. Wer folgt, brennt. Wasser- und Eiszauber löschen sie.

|  |  |
|---|---|
| Rang | Fußvolk · Zauberer |
| Leben | 34 |
| Schaden | 9 |
| Rüstung | 0 |
| Tempo | 2,6 |
| Schwächen | Eis ×1,8, Wind ×1,3 |
| Resistenzen | Feuer immun, Erde ×0,8 |
| Eigenschaften | Fliegt (fliegt über Hindernisse) |
| Erfahrung, Gold | 13, 2–6 (Chance 45 %) |
| Wo | [Flüsterwald](Welt-und-Geschichte.md#flüsterwald), [Weidenmoor](Welt-und-Geschichte.md#weidenmoor) |

**Angriffe**

- `flame` **Zauber**: Schaden 9, gelb: parierbar, Ankündigung 0,8 s, zielsuchend, Feuer, [Brennt](Zustaende-und-Reaktionen.md#brennt) (3 s, Stärke 0,3), frühestens alle 3,6 s
- `flare` **Nova**: Schaden 9, gelb: parierbar, Ankündigung 0,7 s, Radius 1,8 m, Feuer, frühestens alle 7 s

### Dornenjünger

<img src="img/foe_thorn_cultist.png" alt="Dornenjünger" width="96">

Anhänger von Schwester Kalk. Hinter einem dornenbewehrten Schild unangreifbar – schwere Hiebe, Schildstöße oder ein Schritt zur Seite helfen.

|  |  |
|---|---|
| Rang | Fußvolk · Schildträger |
| Leben | 66 |
| Schaden | 11 |
| Rüstung | 12 |
| Tempo | 2,1 |
| Schwächen | Feuer ×1,4 |
| Resistenzen | Gift ×0,5 |
| Eigenschaften | Deckung vorn (von vorn nur mit schweren Hieben, Schildstößen oder Zaubern zu treffen) |
| Erfahrung, Gold | 18, 2–6 (Chance 45 %) |
| Wo | [Flüsterwald](Welt-und-Geschichte.md#flüsterwald), [Weidenmoor](Welt-und-Geschichte.md#weidenmoor), gerufen von Schwester Kalk |

**Angriffe**

- `jab` **Nahkampf**: Schaden 11, gelb: parierbar, Ankündigung 0,55 s, 2,2 m · 40°, frühestens alle 1,8 s
- `shove` **Nahkampf**: Schaden 8, gelb: parierbar, Ankündigung 0,5 s, 1,5 m · 90°, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,5 s), frühestens alle 5 s
- `thornburst` **Nova**: Schaden 13, **rot: nur ausweichen**, Ankündigung 0,85 s, Radius 2,2 m, Gift, [Vergiftet](Zustaende-und-Reaktionen.md#vergiftet) (3 s, Stärke 0,25), frühestens alle 9 s

### Aschenschütze

<img src="img/foe_ash_archer.png" alt="Aschenschütze" width="96">

Ein Wildhüter, den die Asche nicht ganz genommen hat. Er hält Abstand und zielt gut. Lauf auf ihn zu, nicht weg.

|  |  |
|---|---|
| Rang | Fußvolk · Schütze |
| Leben | 40 |
| Schaden | 10 |
| Rüstung | 2 |
| Tempo | 2,6 |
| Schwächen | Feuer ×1,2, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4) |
| Erfahrung, Gold | 14, 2–6 (Chance 45 %) |
| Wo | [Sturmklippen](Welt-und-Geschichte.md#sturmklippen), [Flüsterwald](Welt-und-Geschichte.md#flüsterwald) |

**Angriffe**

- `arrow` **Schuss**: Schaden 10, gelb: parierbar, Ankündigung 0,65 s, frühestens alle 2,4 s
- `volley` **Schuss**: Schaden 7, gelb: parierbar, Ankündigung 0,9 s, 3 Geschosse, frühestens alle 6 s
- `kick` **Nahkampf**: Schaden 7, gelb: parierbar, Ankündigung 0,5 s, 1,3 m · 90°, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,3 s), frühestens alle 3 s

### Gefallener Mönch

<img src="img/foe_fallen_monk.png" alt="Gefallener Mönch" width="96">

Er betete zur Glocke, bis sie antwortete. Seine Laterne verschluckt Zauber – greife ihn mit Stahl an.

|  |  |
|---|---|
| Rang | Elite · Zauberer |
| Leben | 58 |
| Schaden | 10 |
| Rüstung | 4 |
| Tempo | 2 |
| Schwächen | Feuer ×1,25, Licht ×1,4, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4), Zauberbann (wirft Zauber des Helden in der Nähe zurück) |
| Erfahrung, Gold | 22, 6–18 |
| Wo | [Versunkene Abtei](Welt-und-Geschichte.md#versunkene-abtei) |

**Angriffe**

- `hex` **Zauber**: Schaden 10, gelb: parierbar, Ankündigung 0,8 s, Schatten, [Verflucht](Zustaende-und-Reaktionen.md#verflucht) (4 s, Stärke 0,2), frühestens alle 3,6 s
- `ward` **Bannhaltung**: hält 1,2 s einen Bann, der Zauber zurückwirft, Ankündigung 0,2 s, frühestens alle 5 s
- `toll` **Nova**: Schaden 9, gelb: parierbar, Ankündigung 0,8 s, Radius 2,4 m, Schatten, [Verstummt](Zustaende-und-Reaktionen.md#verstummt) (2 s), frühestens alle 8 s

### Glockengeist

<img src="img/foe_bell_wraith.png" alt="Glockengeist" width="96">

Ein Echo aus der Abtei, das nicht verklingen will. Stahl gleitet durch ihn hindurch; Licht und Zauber zerreißen ihn.

|  |  |
|---|---|
| Rang | Fußvolk · Nahkämpfer |
| Leben | 50 |
| Schaden | 11 |
| Rüstung | 0 |
| Tempo | 2,4 |
| Schwächen | Feuer ×1,25, Licht ×1,5, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6, Stahl ohne Element ×0,35 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4), Geisterhaft (Stahl ohne Element macht nur 35 % Schaden), Fliegt (fliegt über Hindernisse), stärker bei Vollmond |
| Erfahrung, Gold | 16, 2–6 (Chance 45 %) |
| Wo | [Versunkene Abtei](Welt-und-Geschichte.md#versunkene-abtei), gerufen von Die Glockenmutter |

**Angriffe**

- `toll` **Nahkampf**: Schaden 11, gelb: parierbar, Ankündigung 0,5 s, 1,7 m · 90°, Schatten, frühestens alle 1,8 s
- `wail` **Fächerhieb**: Schaden 10, gelb: parierbar, Ankündigung 0,6 s, 3,2 m · 60°, Schatten, [Verlangsamt](Zustaende-und-Reaktionen.md#verlangsamt) (2 s, Stärke 0,4), frühestens alle 3,2 s

## Kapitel 2: Eisen und Schweigen

### Frostwolf

<img src="img/foe_frost_wolf.png" alt="Frostwolf" width="96">

Bleiche Wölfe des Passes. Ihr Atem friert Stiefel am Boden fest. Feuer scheuen sie.

|  |  |
|---|---|
| Rang | Fußvolk · Plänkler |
| Leben | 84 |
| Schaden | 16 |
| Rüstung | 6 |
| Tempo | 3,9 |
| Schwächen | Feuer ×1,6, Gift ×1,2, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | Eis ×0,3 |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), stärker bei Vollmond |
| Erfahrung, Gold | 30, 6–14 (Chance 45 %) |
| Wo | [Frostpass](Welt-und-Geschichte.md#frostpass) |

**Angriffe**

- `bite` **Nahkampf**: Schaden 16, gelb: parierbar, Ankündigung 0,4 s, 1,5 m · 90°, frühestens alle 1,8 s
- `breath` **Fächerhieb**: Schaden 13, gelb: parierbar, Ankündigung 0,7 s, 3 m · 50°, Eis, [Unterkühlt](Zustaende-und-Reaktionen.md#unterkühlt) (3 s, Stärke 0,4), frühestens alle 6 s

### Frostwiedergänger

<img src="img/foe_ice_wight.png" alt="Frostwiedergänger" width="96">

Gefallene Passwächter, im Eis erstarrt und wieder aufgestanden. Ihre Klingen lassen das Blut gefrieren.

|  |  |
|---|---|
| Rang | Fußvolk · Nahkämpfer |
| Leben | 140 |
| Schaden | 18 |
| Rüstung | 14 |
| Tempo | 2,4 |
| Schwächen | Feuer ×1,6, Licht zusätzlich ×2, Silberpfeile ×1,4 |
| Resistenzen | Gift ×0,4, Schatten ×0,6, Eis ×0,2 |
| Eigenschaften | Untot (Licht trifft doppelt, Silber ×1,4) |
| Erfahrung, Gold | 38, 6–14 (Chance 45 %) |
| Wo | [Frostpass](Welt-und-Geschichte.md#frostpass), [Schweigendes Kloster](Welt-und-Geschichte.md#schweigendes-kloster) |

**Angriffe**

- `slash` **Nahkampf**: Schaden 18, gelb: parierbar, Ankündigung 0,5 s, 1,8 m · 90°, Eis, frühestens alle 1,8 s
- `thrust` **Nahkampf**: Schaden 23, gelb: parierbar, Ankündigung 0,6 s, 2,2 m · 40°, [Unterkühlt](Zustaende-und-Reaktionen.md#unterkühlt) (2 s, Stärke 0,3), frühestens alle 1,8 s
- `frostnova` **Nova**: Schaden 22, **rot: nur ausweichen**, Ankündigung 1 s, Radius 2,6 m, Eis, [Gefroren](Zustaende-und-Reaktionen.md#gefroren) (1,2 s), frühestens alle 10 s

### Salzgolem

<img src="img/foe_salt_golem.png" alt="Salzgolem" width="96">

Aus den Wänden der Salzminen gebrochen, von der Salzwitwe beseelt. Langsam, aber jeder Schlag erschüttert den Boden. Wasser und Sturm lösen ihn auf.

|  |  |
|---|---|
| Rang | Elite · Wüterich |
| Leben | 260 |
| Schaden | 24 |
| Rüstung | 30 |
| Tempo | 1,4 |
| Schwächen | Blitz ×1,5, Eis ×1,3 |
| Resistenzen | Erde ×0,4, Gift ×0,2, Feuer ×0,8 |
| Eigenschaften | Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 70, 18–42 |
| Wo | [Salzminen](Welt-und-Geschichte.md#salzminen), gerufen von Die Salzwitwe |

**Angriffe**

- `pound` **Nahkampf**: Schaden 26, gelb: parierbar, Ankündigung 0,8 s, 2 m · 90°, frühestens alle 1,8 s
- `quake` **Nova**: Schaden 31, **rot: nur ausweichen**, Ankündigung 1,1 s, Radius 3 m, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,6 s), frühestens alle 8 s
- `shard` **Schuss**: Schaden 19, gelb: parierbar, Ankündigung 0,55 s, 3 Geschosse, frühestens alle 6 s

### Grubenkriecher

<img src="img/foe_mine_crawler.png" alt="Grubenkriecher" width="96">

Spinnen so groß wie Hunde, die in den Stollen nisten. Sie kommen immer zu vielen.

|  |  |
|---|---|
| Rang | Fußvolk · Schwarm |
| Leben | 44 |
| Schaden | 13 |
| Rüstung | 4 |
| Tempo | 3,6 |
| Schwächen | Feuer ×1,6, Gift ×1,2, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | – |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), Schwarm (+10 % Schaden je weiterem Schwarm-Gegner in der Nähe (bis +30 %)) |
| Erfahrung, Gold | 18, 6–14 (Chance 45 %) |
| Wo | [Salzminen](Welt-und-Geschichte.md#salzminen), gerufen von Die Salzwitwe |

**Angriffe**

- `bite` **Nahkampf**: Schaden 13, gelb: parierbar, Ankündigung 0,38 s, 1,3 m · 90°, [Vergiftet](Zustaende-und-Reaktionen.md#vergiftet) (3 s, Stärke 0,2, Chance 40 %), frühestens alle 1,8 s
- `web` **Schuss**: Schaden 4, gelb: parierbar, Ankündigung 0,55 s, Netz, [Gefesselt](Zustaende-und-Reaktionen.md#gefesselt) (1,2 s), frühestens alle 7 s

### Rabenritter

<img src="img/foe_raven_knight.png" alt="Rabenritter" width="96">

Vaels Leibwache in schwarzem Eisen. Der Turmschild deckt die ganze Front – greif von der Seite oder von hinten an.

|  |  |
|---|---|
| Rang | Elite · Schildträger |
| Leben | 170 |
| Schaden | 20 |
| Rüstung | 28 |
| Tempo | 2,1 |
| Schwächen | Blitz ×1,3 |
| Resistenzen | Schatten ×0,7 |
| Eigenschaften | Deckung vorn (von vorn nur mit schweren Hieben, Schildstößen oder Zaubern zu treffen), Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 55, 18–42 |
| Wo | [Rabenhöhen](Welt-und-Geschichte.md#rabenhöhen) |

**Angriffe**

- `chop` **Nahkampf**: Schaden 22, gelb: parierbar, Ankündigung 0,6 s, 1,8 m · 90°, frühestens alle 1,8 s
- `bash` **Nahkampf**: Schaden 14, gelb: parierbar, Ankündigung 0,5 s, 1,5 m · 90°, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,6 s), frühestens alle 4 s
- `cleave` **Fächerhieb**: Schaden 28, **rot: nur ausweichen**, Ankündigung 0,9 s, 2,2 m · 200°, frühestens alle 8 s

### Rabenschütze

<img src="img/foe_raven_archer.png" alt="Rabenschütze" width="96">

Armbrustschützen der Rabenhöhen. Sie schießen von Felsvorsprüngen und ziehen sich zurück, wenn du nahe kommst.

|  |  |
|---|---|
| Rang | Fußvolk · Schütze |
| Leben | 95 |
| Schaden | 18 |
| Rüstung | 10 |
| Tempo | 2,6 |
| Schwächen | Blitz ×1,2 |
| Resistenzen | – |
| Erfahrung, Gold | 34, 6–14 (Chance 45 %) |
| Wo | [Rabenhöhen](Welt-und-Geschichte.md#rabenhöhen) |

**Angriffe**

- `bolt` **Schuss**: Schaden 18, gelb: parierbar, Ankündigung 0,7 s, frühestens alle 2,4 s
- `pierce` **Schuss**: Schaden 29, gelb: parierbar, Ankündigung 1,1 s, frühestens alle 7 s
- `knife` **Nahkampf**: Schaden 14, gelb: parierbar, Ankündigung 0,5 s, 1,3 m · 90°, frühestens alle 2,5 s

### Stiller Fechter

<img src="img/foe_silent_duelist.png" alt="Stiller Fechter" width="96">

Ein Mönch der Stillen, der das Schweigen brach und dem Hirten folgte. Seine Klinge lenkt alles ab – nur nach einer Parade ist er offen.

|  |  |
|---|---|
| Rang | Elite · Nahkämpfer |
| Leben | 150 |
| Schaden | 20 |
| Rüstung | 8 |
| Tempo | 3 |
| Schwächen | Schatten ×1,3 |
| Resistenzen | Licht ×0,8 |
| Eigenschaften | Nur nach Parade verwundbar (nur nach einer Parade verwundbar) |
| Erfahrung, Gold | 60, 18–42 |
| Wo | [Schweigendes Kloster](Welt-und-Geschichte.md#schweigendes-kloster) |

**Angriffe**

- `cut` **Nahkampf**: Schaden 20, gelb: parierbar, Ankündigung 0,45 s, 1,9 m · 90°, frühestens alle 1,8 s
- `cut2` **Nahkampf**: Schaden 20, gelb: parierbar, Ankündigung 0,4 s, 1,9 m · 90°, frühestens alle 2 s
- `lunge` **Ansturm**: Schaden 26, gelb: parierbar, Ankündigung 0,6 s, frühestens alle 5 s
- `flurry` **Fächerhieb**: Schaden 32, **rot: nur ausweichen**, Ankündigung 0,85 s, 2,3 m · 120°, frühestens alle 9 s

### Hohlhund

<img src="img/foe_hollow_hound.png" alt="Hohlhund" width="96">

Hunde aus Knochen und Asche, die nichts mehr fühlen. Silber und Feuer brechen sie.

|  |  |
|---|---|
| Rang | Fußvolk · Nahkämpfer |
| Leben | 110 |
| Schaden | 18 |
| Rüstung | 10 |
| Tempo | 3,6 |
| Schwächen | Feuer ×1,5, Gift ×1,2, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | – |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), stärker bei Neumond |
| Erfahrung, Gold | 36, 6–14 (Chance 45 %) |
| Wo | [Rabenhöhen](Welt-und-Geschichte.md#rabenhöhen) |

**Angriffe**

- `maul` **Nahkampf**: Schaden 20, gelb: parierbar, Ankündigung 0,45 s, 1,6 m · 90°, frühestens alle 1,8 s
- `rend` **Ansturm**: Schaden 23, **rot: nur ausweichen**, Ankündigung 0,75 s, frühestens alle 6 s
- `howl` **Nova**: Schaden 7, gelb: parierbar, Ankündigung 0,8 s, Radius 3,5 m, [Geschwächt](Zustaende-und-Reaktionen.md#geschwächt) (4 s, Stärke 0,3), frühestens alle 12 s

### Schneeharpyie

<img src="img/foe_snow_harpy.png" alt="Schneeharpyie" width="96">

Kreischende Frauengestalten mit Schwingen aus Raureif. Sie stoßen herab und reißen dich um.

|  |  |
|---|---|
| Rang | Fußvolk · Flieger |
| Leben | 70 |
| Schaden | 15 |
| Rüstung | 2 |
| Tempo | 4 |
| Schwächen | Blitz ×1,5, Feuer ×1,3 |
| Resistenzen | Wind ×0,5, Eis ×0,6 |
| Eigenschaften | Fliegt (fliegt über Hindernisse) |
| Erfahrung, Gold | 30, 6–14 (Chance 45 %) |
| Wo | [Frostpass](Welt-und-Geschichte.md#frostpass) |

**Angriffe**

- `rake` **Nahkampf**: Schaden 15, gelb: parierbar, Ankündigung 0,4 s, 1,5 m · 90°, frühestens alle 1,8 s
- `swoop` **Ansturm**: Schaden 20, gelb: parierbar, Ankündigung 0,6 s, frühestens alle 5 s
- `shriek` **Fächerhieb**: Schaden 9, gelb: parierbar, Ankündigung 0,6 s, 3,5 m · 70°, Wind, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,5 s), frühestens alle 8 s

### Eisenknecht

<img src="img/foe_iron_thrall.png" alt="Eisenknecht" width="96">

Soldaten der Wacht, in ihre Rüstungen geschweißt und vom Eisenhirten geführt. Kaum zu verletzen, aber langsam. Blitz springt durch ihr Eisen.

|  |  |
|---|---|
| Rang | Elite · Wüterich |
| Leben | 240 |
| Schaden | 24 |
| Rüstung | 40 |
| Tempo | 1,6 |
| Schwächen | Blitz ×1,7 |
| Resistenzen | Feuer ×0,8, Gift ×0,5 |
| Eigenschaften | Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 65, 18–42 |
| Wo | [Frostpass](Welt-und-Geschichte.md#frostpass), [Schweigendes Kloster](Welt-und-Geschichte.md#schweigendes-kloster), gerufen von Der Eisenhirte |

**Angriffe**

- `slam` **Nahkampf**: Schaden 29, gelb: parierbar, Ankündigung 0,85 s, 1,9 m · 90°, frühestens alle 1,8 s
- `sweep` **Fächerhieb**: Schaden 31, **rot: nur ausweichen**, Ankündigung 1 s, 2,4 m · 180°, frühestens alle 7 s
- `stomp` **Nova**: Schaden 19, gelb: parierbar, Ankündigung 0,8 s, Radius 2,2 m, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,5 s), frühestens alle 9 s

## Kapitel 3: Das Licht, das frisst

### Leerling

<img src="img/foe_voidling.png" alt="Leerling" width="96">

Klumpen aus dem Nichts hinter dem Mond, die aus der Narbe quellen. Bei Neumond teilen sie sich schneller, als man sie zertritt.

|  |  |
|---|---|
| Rang | Fußvolk · Schwarm |
| Leben | 70 |
| Schaden | 22 |
| Rüstung | 0 |
| Tempo | 3,2 |
| Schwächen | Licht ×1,8, Feuer ×1,2 |
| Resistenzen | Schatten ×0,2 |
| Eigenschaften | Schwarm (+10 % Schaden je weiterem Schwarm-Gegner in der Nähe (bis +30 %)), stärker bei Neumond |
| Erfahrung, Gold | 40, 12–26 (Chance 45 %) |
| Wo | [Die Narbe](Welt-und-Geschichte.md#die-narbe), gerufen von Finsternispriester, Morvath, der Mondfresser |

**Angriffe**

- `engulf` **Nahkampf**: Schaden 22, gelb: parierbar, Ankündigung 0,4 s, 1,3 m · 90°, Schatten, frühestens alle 1,8 s
- `burst` **Nova**: Schaden 31, **rot: nur ausweichen**, Ankündigung 0,9 s, Radius 1,8 m, Schatten, frühestens alle 10 s

### Aschentitan

<img src="img/foe_ash_titan.png" alt="Aschentitan" width="96">

Ein Riese aus verbackener Asche und Glut. Er reißt Brocken aus dem Boden und wirft sie. Eis lässt seine Kruste springen.

|  |  |
|---|---|
| Rang | Elite · Wüterich |
| Leben | 560 |
| Schaden | 40 |
| Rüstung | 45 |
| Tempo | 1,4 |
| Schwächen | Eis ×1,7, Blitz ×1,2 |
| Resistenzen | Feuer ×0,1, Erde ×0,5 |
| Eigenschaften | Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 220, 36–78 |
| Wo | [Die Narbe](Welt-und-Geschichte.md#die-narbe) |

**Angriffe**

- `crush` **Nahkampf**: Schaden 44, gelb: parierbar, Ankündigung 0,9 s, 2,3 m · 90°, frühestens alle 1,8 s
- `boulder` **Schuss**: Schaden 40, gelb: parierbar, Ankündigung 1 s, Explosion 2 m, frühestens alle 6 s
- `eruption` **Nova**: Schaden 60, **rot: nur ausweichen**, Ankündigung 1,2 s, Radius 3,4 m, Feuer, [Brennt](Zustaende-und-Reaktionen.md#brennt) (3 s, Stärke 0,4), frühestens alle 10 s

### Mondmotte

<img src="img/foe_moon_moth.png" alt="Mondmotte" width="96">

Riesige bleiche Falter, die vom Mondlicht trunken sind. Ihr Staub blendet. Bei Vollmond sind sie unruhig.

|  |  |
|---|---|
| Rang | Fußvolk · Flieger |
| Leben | 110 |
| Schaden | 24 |
| Rüstung | 0 |
| Tempo | 3,8 |
| Schwächen | Feuer ×1,8, Wind ×1,4, Schatten ×1,3, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | Licht ×0,3 |
| Eigenschaften | Fliegt (fliegt über Hindernisse), Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag), stärker bei Vollmond |
| Erfahrung, Gold | 50, 12–26 (Chance 45 %) |
| Wo | [Die Narbe](Welt-und-Geschichte.md#die-narbe), [Aschenwüste](Welt-und-Geschichte.md#aschenwüste), gerufen von Die Mondbraut |

**Angriffe**

- `flutter` **Nahkampf**: Schaden 24, gelb: parierbar, Ankündigung 0,4 s, 1,5 m · 90°, frühestens alle 1,8 s
- `dust` **Fächerhieb**: Schaden 14, gelb: parierbar, Ankündigung 0,7 s, 3 m · 70°, Licht, [Geblendet](Zustaende-und-Reaktionen.md#geblendet) (3 s), frühestens alle 7 s
- `glare` **Zauber**: Schaden 22, gelb: parierbar, Ankündigung 0,8 s, Licht, frühestens alle 4 s

### Dünenschleicher

<img src="img/foe_dune_stalker.png" alt="Dünenschleicher" width="96">

Langbeinige Jäger der Aschenwüste. Sie nehmen Anlauf aus großer Entfernung – weich zur Seite aus.

|  |  |
|---|---|
| Rang | Fußvolk · Plänkler |
| Leben | 230 |
| Schaden | 30 |
| Rüstung | 14 |
| Tempo | 4 |
| Schwächen | Feuer ×1,3, Gift ×1,2, Eis ×1,4, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | Erde ×0,7 |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag) |
| Erfahrung, Gold | 70, 12–26 (Chance 45 %) |
| Wo | [Aschenwüste](Welt-und-Geschichte.md#aschenwüste), gerufen von Der Aschenreiter |

**Angriffe**

- `gore` **Nahkampf**: Schaden 33, gelb: parierbar, Ankündigung 0,5 s, 1,8 m · 90°, frühestens alle 1,8 s
- `rush` **Ansturm**: Schaden 45, **rot: nur ausweichen**, Ankündigung 0,8 s, frühestens alle 6 s
- `kick` **Nahkampf**: Schaden 27, gelb: parierbar, Ankündigung 0,5 s, 1,6 m · 120°, [Taumelt](Zustaende-und-Reaktionen.md#taumelt) (0,4 s), frühestens alle 4 s

### Sternenseher

<img src="img/foe_star_seer.png" alt="Sternenseher" width="96">

Gelehrte des Aschenhofs, die in den Ruinen des Zirkels lesen. Sie lenken Blitze aus dem Himmel und löschen deine Zauber.

|  |  |
|---|---|
| Rang | Elite · Zauberer |
| Leben | 200 |
| Schaden | 30 |
| Rüstung | 10 |
| Tempo | 2,4 |
| Schwächen | Gift ×1,4, Schatten ×1,3 |
| Resistenzen | Blitz ×0,3 |
| Eigenschaften | Zauberbann (wirft Zauber des Helden in der Nähe zurück) |
| Erfahrung, Gold | 85, 36–78 |
| Wo | [Sternenruinen](Welt-und-Geschichte.md#sternenruinen) |

**Angriffe**

- `spark` **Zauber**: Schaden 30, gelb: parierbar, Ankündigung 0,8 s, Blitz, [Geschockt](Zustaende-und-Reaktionen.md#geschockt) (2 s, Stärke 0,3), frühestens alle 3,6 s
- `starfall` **Regen von oben**: Schaden 36, **rot: nur ausweichen**, Ankündigung 1,1 s, 5 Geschosse, Explosion 1,4 m, Blitz, frühestens alle 9 s
- `null` **Bannhaltung**: hält 1,2 s einen Bann, der Zauber zurückwirft, Ankündigung 0,2 s, frühestens alle 4 s

### Spiegelritter

<img src="img/foe_mirror_knight.png" alt="Spiegelritter" width="96">

Rüstungen aus poliertem Mondglas, in denen niemand mehr steckt. Sie werfen jeden Hieb zurück – pariere, dann schlag zu.

|  |  |
|---|---|
| Rang | Elite · Nahkämpfer |
| Leben | 320 |
| Schaden | 34 |
| Rüstung | 30 |
| Tempo | 2,4 |
| Schwächen | Erde ×1,4, Blitz ×1,3 |
| Resistenzen | Licht ×0,2 |
| Eigenschaften | Nur nach Parade verwundbar (nur nach einer Parade verwundbar), Schwer (Rückstoß nur 30 %, Taumeln halb so lang) |
| Erfahrung, Gold | 110, 36–78 |
| Wo | [Sternenruinen](Welt-und-Geschichte.md#sternenruinen), [Mondturm](Welt-und-Geschichte.md#mondturm), gerufen von Der Sternenschmied |

**Angriffe**

- `cut` **Nahkampf**: Schaden 34, gelb: parierbar, Ankündigung 0,5 s, 1,9 m · 90°, frühestens alle 1,8 s
- `thrust` **Nahkampf**: Schaden 44, gelb: parierbar, Ankündigung 0,6 s, 2,3 m · 40°, frühestens alle 1,8 s
- `flash` **Nova**: Schaden 20, gelb: parierbar, Ankündigung 0,8 s, Radius 2,4 m, Licht, [Geblendet](Zustaende-und-Reaktionen.md#geblendet) (2 s), frühestens alle 9 s
- `reflect` **Strahl**: Schaden 34, **rot: nur ausweichen**, Ankündigung 1 s, Länge 7 m, Licht, frühestens alle 11 s

### Finsternispriester

<img src="img/foe_eclipse_priest.png" alt="Finsternispriester" width="96">

Priester Morvaths, die den Neumond anbeten. Sie rufen Schemen und Leerlinge – töte sie zuerst.

|  |  |
|---|---|
| Rang | Elite · Beschwörer |
| Leben | 240 |
| Schaden | 28 |
| Rüstung | 8 |
| Tempo | 2,2 |
| Schwächen | Licht ×1,6 |
| Resistenzen | Schatten ×0,3 |
| Eigenschaften | stärker bei Neumond |
| Erfahrung, Gold | 90, 36–78 |
| Wo | [Aschenwüste](Welt-und-Geschichte.md#aschenwüste), [Mondturm](Welt-und-Geschichte.md#mondturm) |

**Angriffe**

- `call` **Ruft Hilfe**: ruft 2× Leerling, Ankündigung 1 s, frühestens alle 11 s
- `drain` **Strahl**: Schaden 22, gelb: parierbar, Ankündigung 1 s, Länge 7 m, Schatten, [Entzug](Zustaende-und-Reaktionen.md#entzug) (0,5 s, Stärke 0,3), frühestens alle 7 s
- `mend` **Heilung**: heilt 18 % des Lebens im Umkreis 6 m, Ankündigung 0,8 s, frühestens alle 9 s
- `curse` **Zauber**: Schaden 20, gelb: parierbar, Ankündigung 0,8 s, Schatten, [Verflucht](Zustaende-und-Reaktionen.md#verflucht) (5 s, Stärke 0,25), frühestens alle 3,6 s

### Schemen

<img src="img/foe_shade.png" alt="Schemen" width="96">

Schatten von Menschen, die die Asche ganz vergessen hat. Waffen fahren durch sie hindurch – nur Zauber und Licht treffen.

|  |  |
|---|---|
| Rang | Fußvolk · Nahkämpfer |
| Leben | 180 |
| Schaden | 28 |
| Rüstung | 0 |
| Tempo | 3 |
| Schwächen | Licht ×2 |
| Resistenzen | Schatten ×0,1, Stahl ohne Element ×0,35 |
| Eigenschaften | Geisterhaft (Stahl ohne Element macht nur 35 % Schaden), Fliegt (fliegt über Hindernisse), stärker bei Neumond |
| Erfahrung, Gold | 60, 12–26 (Chance 45 %) |
| Wo | [Die Narbe](Welt-und-Geschichte.md#die-narbe), [Sternenruinen](Welt-und-Geschichte.md#sternenruinen), [Mondturm](Welt-und-Geschichte.md#mondturm), gerufen von Die Mondbraut, Morvath, der Mondfresser |

**Angriffe**

- `rend` **Nahkampf**: Schaden 28, gelb: parierbar, Ankündigung 0,45 s, 1,6 m · 90°, Schatten, frühestens alle 1,8 s
- `grasp` **Ansturm**: Schaden 31, gelb: parierbar, Ankündigung 0,6 s, Schatten, [Verlangsamt](Zustaende-und-Reaktionen.md#verlangsamt) (2 s, Stärke 0,4), frühestens alle 6 s

### Klinge des Hofes

<img src="img/foe_court_blade.png" alt="Klinge des Hofes" width="96">

Morvaths Fechtmeister mit Masken aus Mondglas. Schnell, gefährlich, sie täuschen und lesen deine Paraden.

|  |  |
|---|---|
| Rang | Elite · Plänkler |
| Leben | 380 |
| Schaden | 36 |
| Rüstung | 18 |
| Tempo | 3,4 |
| Schwächen | Blitz ×1,2, Gift ×1,3 |
| Resistenzen | – |
| Erfahrung, Gold | 140, 36–78 |
| Wo | [Aschenwüste](Welt-und-Geschichte.md#aschenwüste), [Mondturm](Welt-und-Geschichte.md#mondturm) |

**Angriffe**

- `feint` **Nahkampf**: Schaden 29, gelb: parierbar, Ankündigung 0,35 s, 1,7 m · 90°, frühestens alle 1,6 s
- `cut` **Nahkampf**: Schaden 43, gelb: parierbar, Ankündigung 0,55 s, 1,9 m · 90°, frühestens alle 1,8 s
- `dash` **Ansturm**: Schaden 47, gelb: parierbar, Ankündigung 0,5 s, frühestens alle 4 s
- `knives` **Schuss**: Schaden 25, gelb: parierbar, Ankündigung 0,55 s, 3 Geschosse, frühestens alle 6 s
- `execute` **Nahkampf**: Schaden 72, **rot: nur ausweichen**, Ankündigung 0,9 s, 2 m · 90°, frühestens alle 10 s

### Narbenschlange

<img src="img/foe_scar_serpent.png" alt="Narbenschlange" width="96">

Sie wühlt sich durch den Kraterboden und bricht unter den Füßen hervor. Ihr Leib ist aus Stein und Glut.

|  |  |
|---|---|
| Rang | Fußvolk · Nahkämpfer |
| Leben | 300 |
| Schaden | 32 |
| Rüstung | 24 |
| Tempo | 2,8 |
| Schwächen | Wind ×1,5, Eis ×1,3, Silberpfeile ×1,8 bei Nacht |
| Resistenzen | Erde ×0,3 |
| Eigenschaften | Bestie (Silber ×1,8 bei Nacht, ×1,4 am Tag) |
| Erfahrung, Gold | 80, 12–26 (Chance 45 %) |
| Wo | [Die Narbe](Welt-und-Geschichte.md#die-narbe) |

**Angriffe**

- `strike` **Nahkampf**: Schaden 35, gelb: parierbar, Ankündigung 0,5 s, 2,2 m · 50°, frühestens alle 1,8 s
- `burrow` **Sprung**: Schaden 45, **rot: nur ausweichen**, Ankündigung 0,9 s, Radius 2,2 m, Erde, frühestens alle 7 s
- `spit` **Schuss**: Schaden 26, gelb: parierbar, Ankündigung 0,55 s, Explosion 1,5 m, Erde, frühestens alle 5 s
