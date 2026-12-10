<!-- Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten -->

# Zustände und Reaktionen

[Wiki-Start](README.md) · [Steuerung](Steuerung.md) · [Kampfkünste](Kampfkuenste.md) · [Arsenal](Arsenal.md) · [Gegner](Gegner.md) · [Gegenstände](Gegenstaende.md) · [Welt und Geschichte](Welt-und-Geschichte.md) · **Zustände und Reaktionen**

Treffer mit Elementen hinterlassen Zustände. Trifft ein zweites Element auf einen passenden Zustand, gibt es eine **Reaktion** mit Extraschaden. Die Stärke eines Zustands steht bei seiner Quelle (Element, Pfeil, Angriff).

## Zustände

### Schädlich

|  | Zustand | Wirkung | Quellen beim Helden | Gegner damit |
|---|---|---|---:|---|
| <img src="img/st_burn.png" alt="Brennt" width="24"> | <a id="brennt"></a>**Brennt** | Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 2 | Feuer, Pfeil Feuer | 3 |
| <img src="img/st_chill.png" alt="Unterkühlt" width="24"> | <a id="unterkühlt"></a>**Unterkühlt** | Bewegung und Angriffe langsamer (um die Stärke) | Eis, Pfeil Frost | 2 |
| <img src="img/st_freeze.png" alt="Gefroren" width="24"> | <a id="gefroren"></a>**Gefroren** | Kann sich nicht bewegen und nicht handeln. Bosse nur 35 % der Dauer | Eis | 1 |
| <img src="img/st_shock.png" alt="Geschockt" width="24"> | <a id="geschockt"></a>**Geschockt** | Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 1 | Blitz, Pfeil Donner | 2 |
| <img src="img/st_root.png" alt="Gefesselt" width="24"> | <a id="gefesselt"></a>**Gefesselt** | Kann sich nicht bewegen. Bosse nur 35 % der Dauer | Pfeil Netz | 3 |
| <img src="img/st_bleed.png" alt="Blutet" width="24"> | <a id="blutet"></a>**Blutet** | Schaden über Zeit: alle 0,5 s 1,2 % des Lebens × (1 + Stärke) + 1 | Biss | – |
| <img src="img/st_poison.png" alt="Vergiftet" width="24"> | <a id="vergiftet"></a>**Vergiftet** | Schaden über Zeit: alle 0,5 s 80 % des Werts von Blutung | Gift, Pfeil Gift | 4 |
| <img src="img/st_blind.png" alt="Geblendet" width="24"> | <a id="geblendet"></a>**Geblendet** | 40 % der Nahkampf-Angriffe gehen daneben; Auslöser für die Reaktion Finsternis | Licht, Hacken | 4 |
| <img src="img/st_curse.png" alt="Verflucht" width="24"> | <a id="verflucht"></a>**Verflucht** | Erlittener Schaden steigt um die Stärke | Schatten | 3 |
| <img src="img/st_stagger.png" alt="Taumelt" width="24"> | <a id="taumelt"></a>**Taumelt** | Unterbricht und hält fest. Bosse nur 35 % der Dauer | Erde | 9 |
| <img src="img/st_slow.png" alt="Verlangsamt" width="24"> | <a id="verlangsamt"></a>**Verlangsamt** | Bewegung langsamer (um die Stärke), Schritte kürzer | Wind | 3 |
| <img src="img/st_weaken.png" alt="Geschwächt" width="24"> | <a id="geschwächt"></a>**Geschwächt** | Verursachter Schaden −30 % | Gift, Schatten, Heulen | 2 |
| <img src="img/st_vulnerable.png" alt="Verwundbar" width="24"> | <a id="verwundbar"></a>**Verwundbar** | Erlittener Schaden +30 %; jeder schwere Treffer macht Gegner 2,5 s verwundbar | – | – |
| <img src="img/st_silence.png" alt="Verstummt" width="24"> | <a id="verstummt"></a>**Verstummt** | Keine Aktionen, die Mana kosten; Gegner zaubern, heilen und rufen nicht | – | 2 |

### Nützlich

|  | Zustand | Wirkung | Quellen beim Helden | Gegner damit |
|---|---|---|---:|---|
| <img src="img/st_haste.png" alt="Eile" width="24"> | <a id="eile"></a>**Eile** | Schneller in Bewegung und Aktionen (um die Stärke) | Feuer, Blitz, Wind, Mondtonikum | – |
| <img src="img/st_regen.png" alt="Heilung" width="24"> | <a id="heilung"></a>**Heilung** | Heilt alle 0,5 s die halbe Stärke als Anteil vom Leben | Gift | – |
| <img src="img/st_ward.png" alt="Bannschutz" width="24"> | <a id="bannschutz"></a>**Bannschutz** | Fängt Schaden bis Stärke × Leben ab, schädliche Zustände halten halb so lang | Eis, Wind, Entrücken | – |
| <img src="img/st_stoneskin.png" alt="Steinhaut" width="24"> | <a id="steinhaut"></a>**Steinhaut** | Erlittener Schaden sinkt um die Stärke | Erde, Steinhaut | – |
| <img src="img/st_drain.png" alt="Entzug" width="24"> | <a id="entzug"></a>**Entzug** | Treffer geben die Stärke als Leben zurück | Schatten | 2 |

Bosse, Häscher und der Endgegner werden nur 35 % der Dauer eingefroren, gefesselt oder ins Taumeln gebracht. Tränke und manche Zauber (Gift, Licht, Sturm auf dich) lösen schädliche Zustände.

## Reaktionen

| Reaktion | Ziel hat | Treffer mit | Schaden | Radius | Zustand danach | Folge |
|---|---|---|---:|---:|---|---|
| **Zersplittern** | Gefroren oder Unterkühlt | Blitz oder Erde | ×2,2 (Eis) | 2 m | verbraucht | – |
| **Feuersturm** | Brennt | Wind | ×1,6 (Feuer) | 3 m | bleibt | Fläche: Radius 2,6 m, 3 s, Schaden ×0,6/s, [Brennt](Zustaende-und-Reaktionen.md#brennt) (3 s, Stärke 0,3) |
| **Explosion** | Vergiftet | Feuer | ×2 (Feuer) | 2,6 m | verbraucht | – |
| **Morgengrauen** | Verflucht oder Geschwächt | Licht | ×1,8 (Licht) | 2 m | verbraucht | – |
| **Finsternis** | Geblendet | Schatten | ×1,7 (Schatten) | 1,5 m | verbraucht | – |
| **Überladung** | Geschockt | Eis oder Wind | ×1,5 (Blitz) | 2,4 m | verbraucht | – |
| **Versteinert** | Gefesselt | Erde oder Eis | ×1,4 (Erde) | 1,2 m | bleibt | – |

## Besondere Treffer

- **Licht gegen Untote:** ×2 zusätzlich zu den Schwächen.
- **Silberpfeile** gegen Bestien bei Nacht: ×1,8; am Tag und gegen Untote die Hälfte des Bonus.
- **Geisterhafte** Gegner nehmen von Stahl ohne Element nur 35 % Schaden.

## Mond und Tageszeit

Ein Spieltag dauert 12 Minuten. Jede Nacht rückt der Mond eine Phase weiter, ein Umlauf hat 8 Phasen. Nur nachts zählt der Mond: Er stärkt oder schwächt Elemente, und an den Mond gebundene Gegner werden bis zu 35 % stärker (Bestien bei Vollmond, Schatten und Untote bei Neumond).

|  | Phase | Mondlicht | Eis | Gift | Licht | Schatten | Bestien | Untote, Schatten |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| <img src="img/ui_moon_0.png" alt="" width="20"> | Neumond | 0 % | ×0,95 | ×1,1 | ×0,85 | ×1,5 | ×1 | ×1,35 |
| <img src="img/ui_moon_1.png" alt="" width="20"> | 1 | 25 % | ×0,99 | ×1,06 | ×0,95 | ×1,33 | ×1,09 | ×1,26 |
| <img src="img/ui_moon_2.png" alt="" width="20"> | 2 | 50 % | ×1,02 | ×1,02 | ×1,05 | ×1,15 | ×1,18 | ×1,18 |
| <img src="img/ui_moon_3.png" alt="" width="20"> | 3 | 75 % | ×1,06 | ×0,99 | ×1,15 | ×0,98 | ×1,26 | ×1,09 |
| <img src="img/ui_moon_4.png" alt="" width="20"> | Vollmond | 100 % | ×1,1 | ×0,95 | ×1,25 | ×0,8 | ×1,35 | ×1 |
| <img src="img/ui_moon_5.png" alt="" width="20"> | 5 | 75 % | ×1,06 | ×0,99 | ×1,15 | ×0,98 | ×1,26 | ×1,09 |
| <img src="img/ui_moon_6.png" alt="" width="20"> | 6 | 50 % | ×1,02 | ×1,02 | ×1,05 | ×1,15 | ×1,18 | ×1,18 |
| <img src="img/ui_moon_7.png" alt="" width="20"> | 7 | 25 % | ×0,99 | ×1,06 | ×0,95 | ×1,33 | ×1,09 | ×1,26 |

Gegner mit Mondbindung: [Aschenghul](Gegner.md#aschenghul) (Neumond), [Moorwolf](Gegner.md#moorwolf) (Vollmond), [Glockengeist](Gegner.md#glockengeist) (Vollmond), [Frostwolf](Gegner.md#frostwolf) (Vollmond), [Hohlhund](Gegner.md#hohlhund) (Neumond), [Leerling](Gegner.md#leerling) (Neumond), [Mondmotte](Gegner.md#mondmotte) (Vollmond), [Finsternispriester](Gegner.md#finsternispriester) (Neumond), [Schemen](Gegner.md#schemen) (Neumond)
