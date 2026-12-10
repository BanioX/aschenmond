<!-- Automatisch erzeugt mit npm run wiki – nicht von Hand bearbeiten -->

# Kampfkünste

[Wiki-Start](README.md) · [Steuerung](Steuerung.md) · **Kampfkünste** · [Arsenal](Arsenal.md) · [Gegner](Gegner.md) · [Gegenstände](Gegenstaende.md) · [Welt und Geschichte](Welt-und-Geschichte.md) · [Zustände und Reaktionen](Zustaende-und-Reaktionen.md)

Es gibt keine Klassen. Taren beherrscht acht Kampfkünste, vier innere und ihre vier äußeren Partner. Jede Kunst hat eine eigene Belegung der Gesten und eine eigene **Meisterschaft**: Wer eine Kunst benutzt, wird darin besser, schaltet Kombos und Techniken frei und bekommt bei Verwandlungen und Beschwörungen neue Gestalten und Rufe.

Schaden ist ein Faktor auf den Waffenschaden (×1 = ein normaler Treffer). Zeiten in Sekunden, Reichweite in Metern und Grad (Trefferbogen).

## Meisterschaft

Jede Kunst steigt von Stufe 0 bis 10. Jede Stufe gibt +4 % Schaden und −2 % Kosten (Ausdauer, Mana) in dieser Kunst. Erfahrung gibt es durch Benutzen.

| Stufe | Erfahrung | Summe | Schaden | Kosten |
|---:|---:|---:|---:|---:|
| 1 | 60 | 60 | +4 % | −2 % |
| 2 | 176 | 236 | +8 % | −4 % |
| 3 | 329 | 565 | +12 % | −6 % |
| 4 | 514 | 1079 | +16 % | −8 % |
| 5 | 727 | 1806 | +20 % | −10 % |
| 6 | 964 | 2770 | +24 % | −12 % |
| 7 | 1225 | 3995 | +28 % | −14 % |
| 8 | 1506 | 5501 | +32 % | −16 % |
| 9 | 1808 | 7309 | +36 % | −18 % |
| 10 | 2129 | 9438 | +40 % | −20 % |

## <img src="img/cat_blade.png" alt="Klingen" width="32"> Klingen

Inneres Feld.
Linke Hälfte: Block · Parade, rechte Hälfte: Hieb.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Hieb | Tippen | **Hieb** | ×1,15 | 0,36 s | 3 Ausdauer | 1,55 m · 110° |   |
| rechts: Hieb | Wischen ↑ | **Ausfall** | ×1,5 | 0,48 s | 6 Ausdauer | 2 m · 50° | Schritt 1,1 m |
| rechts: Hieb | Wischen ↓ | **Drehschlag** | ×0,85 (2 Treffer) | 0,6 s | 9 Ausdauer | 1,7 m · 200° |   |
| rechts: Hieb | Wischen ← | **Seitenhieb links** | ×1,2 | 0,44 s | 5 Ausdauer | 1,7 m · 130° | Schritt 0,25 m |
| rechts: Hieb | Wischen → | **Seitenhieb rechts** | ×1,2 | 0,44 s | 5 Ausdauer | 1,7 m · 130° | Schritt 0,25 m |
| rechts: Hieb | Halten (Aufladen), loslassen | **Schwerer Hieb** | ×2,6 | 0,7 s | 13 Ausdauer | 2 m · 100° | Schritt 0,5 m, lässt taumeln 0,8 s |
| links: Block · Parade | Tippen | **Parade** | – | 0,32 s | 3 Ausdauer | – | Parade-Fenster des Schilds |
| links: Block · Parade | Wischen (alle Richtungen) | **Ausweichschritt** | – | 0,36 s | 10 Ausdauer | – | unverwundbar 0,2 s, Schritt 1,6 m |
| links: Block · Parade | Halten (Blocken) | Blocken | – | – | – | – |   |
| links: Block · Parade | Halten, in die andere Hälfte gleiten, loslassen | **Konter** | ×1,9 | 0,5 s | 6 Ausdauer | 2 m · 70° | Schritt 0,7 m, lässt taumeln 0,5 s |

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Kreuzschnitt** | ↑ ← → | 2 | ×1,6 (2 Treffer) | 0,55 s | 10 Ausdauer | 2 m · 140° | Schritt 0,4 m, lässt taumeln 0,6 s |
| **Wirbelklinge** | ↓ ↓ | 3 | ×0,8 (4 Treffer) | 0,8 s | 14 Ausdauer | 2,1 m · 360° |   |
| **Sturmlauf** | ↑ ↑ ↑ | 5 | ×1,4 (2 Treffer) | 0,5 s | 12 Ausdauer | 2,2 m · 60° | unverwundbar 0,25 s, Schritt 3,2 m |
| **Richtstreich** | ← → ◎ | 7 | ×4 | 0,8 s | 18 Ausdauer | 2 m · 70° | Schritt 0,6 m, lässt taumeln 1,2 s |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Kombo: Kreuzschnitt |
| 3 | Kombo: Wirbelklinge |
| 4 | Weite Parade: Parade-Fenster +25 % |
| 5 | Kombo: Sturmlauf |
| 6 | Schnelles Ausholen: schwere Schläge laden schneller |
| 7 | Kombo: Richtstreich |
| 8 | Blutender Konter: Konter lassen bluten |
| 10 | Klingenmeister: +10 % Krit mit Klingen |

## <img src="img/cat_shield.png" alt="Schilde" width="32"> Schilde

Äußeres Feld neben Klingen.
Linke Hälfte: Deckung, rechte Hälfte: Stoß.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Stoß | Tippen | **Schildstoß** | ×0,6 | 0,4 s | 7 Ausdauer | 1,4 m · 90° | Schritt 0,4 m, lässt taumeln 0,5 s |
| rechts: Stoß | Wischen ↑ | **Ansturm** | ×0,8 (2 Treffer) | 0,55 s | 14 Ausdauer | 1,5 m · 100° | unverwundbar 0,22 s, Schritt 3 m, lässt taumeln 0,8 s |
| rechts: Stoß | Wischen ↓ | **Schilddrehung** | ×0,5 | 0,55 s | 10 Ausdauer | 1,7 m · 360° | lässt taumeln 0,4 s |
| rechts: Stoß | Wischen ← | **Schildschwung links** | ×0,55 | 0,42 s | 7 Ausdauer | 1,5 m · 140° | lässt taumeln 0,3 s |
| rechts: Stoß | Wischen → | **Schildschwung rechts** | ×0,55 | 0,42 s | 7 Ausdauer | 1,5 m · 140° | lässt taumeln 0,3 s |
| rechts: Stoß | Halten (Blocken), loslassen | **Schildschlag** | ×1,2 | 0,7 s | 16 Ausdauer | 3 m · 360° | lässt taumeln 1 s |
| links: Deckung | Tippen | **Parade** | – | 0,32 s | 3 Ausdauer | – | Parade-Fenster des Schilds |
| links: Deckung | Wischen (alle Richtungen) | **Ausweichschritt** | – | 0,36 s | 10 Ausdauer | – | unverwundbar 0,2 s, Schritt 1,6 m |
| links: Deckung | Halten (Blocken), loslassen | **Schildschlag** | ×1,2 | 0,7 s | 16 Ausdauer | 3 m · 360° | lässt taumeln 1 s |
| links: Deckung | Halten, in die andere Hälfte gleiten, loslassen | **Schildstoß** | ×0,6 | 0,4 s | 7 Ausdauer | 1,4 m · 90° | Schritt 0,4 m, lässt taumeln 0,5 s |

Ohne Schild blockt die Klinge selbst. Die Schildarten unterscheiden sich stark: [Schildarten](Arsenal.md#schildarten).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Bollwerk** | ↑ ↓ | 3 | – | 2,2 s | 12 Ausdauer | – | Block rundum |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Fester Stand: Blocken kostet weniger Ausdauer |
| 3 | Kombo: Bollwerk |
| 5 | Rückwurf: Schilde werfen Geschosse zurück |
| 8 | Betäubender Stoß: Schildstöße betäuben |
| 10 | Aegis: Meister des Schilds |

## <img src="img/cat_rune.png" alt="Runenwaffen" width="32"> Runenwaffen

Inneres Feld.
Linke Hälfte: Verzaubern, rechte Hälfte: Runenwaffe.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Runenwaffe | Tippen | **Runenhieb** | ×0,95 | 0,4 s | 4 Ausdauer | 1,9 m · 110° |   |
| rechts: Runenwaffe | Wischen ↑ | **Runenstich** | ×1,2 | 0,5 s | 8 Ausdauer | 2,4 m · 45° | Schritt 1 m |
| rechts: Runenwaffe | Wischen ↓ | **Runendrehung** | ×1 | 0,62 s | 9 Ausdauer | 2,1 m · 220° |   |
| rechts: Runenwaffe | Wischen ← | **Runenschwung links** | ×1 | 0,46 s | 6 Ausdauer | 2,1 m · 140° |   |
| rechts: Runenwaffe | Wischen → | **Runenschwung rechts** | ×1 | 0,46 s | 6 Ausdauer | 2,1 m · 140° |   |
| rechts: Runenwaffe | Halten (Aufladen), loslassen | **Runenblitz** | ×1,1 | 0,45 s | 9 Mana | Geschoss 11 m | durchschlägt 1 |
| links: Verzaubern | Tippen, Wischen (alle Richtungen) | **Verzaubern** | – | 0,5 s | 12 Mana | – | Waffe nimmt das Element der Richtung an |
| links: Verzaubern | Halten (Aufladen), loslassen | **Runenstoß** | ×1,6 | 0,6 s | 8 Mana | 3,2 m · 360° |   |

Verzaubern: Jede Wischrichtung links legt ein anderes Element auf die Waffe (zu Beginn ↑ Feuer, ← Eis, → Blitz, ↓ Licht). Ein Runenblitz direkt nach einem Treffer wird zum **Runenverbund** (Schaden ×1,2, Fläche 2,6 m).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Runenlanze** | ↑ • ↑ | 3 | ×1,4 (3 Geschosse) | 0,55 s | 14 Mana | Geschoss 13 m | durchschlägt alle |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Lange Glut: Waffenzauber halten länger |
| 3 | Kombo: Runenlanze |
| 5 | Weiter Verbund: Verbundangriffe treffen weiter |
| 8 | Runenecho: Runenzauber hallen nach |
| 10 | Runenmeister |

## <img src="img/cat_form.png" alt="Verwandlungen" width="32"> Verwandlungen

Äußeres Feld neben Runenwaffen.
Linke Hälfte: Gabe, rechte Hälfte: Angriff.

Ein Tippen auf das Feld verwandelt dich in die gewählte Gestalt, ein zweites Tippen verwandelt zurück. Die Gestalt kostet Mana beim Verwandeln und solange sie hält. Jede Gestalt hat eigene Gesten, siehe [Arsenal](Arsenal.md#gestalten).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Blutrausch** | • • ↑ | 3 | ×2,2 | 0,6 s | – | 1,9 m · 360° | nur als Schattenwolf, unverwundbar 0,33 s, Schritt 4,5 m, lässt taumeln 0,6 s |
| **Federsturm** | ← → | 3 | ×0,4 | 0,5 s | 6 Mana | 3,2 m · 360° | nur als Aschenkrähe |
| **Beben** | ↓ ↓ | 3 | ×2,4 | 0,9 s | – | 4 m · 360° | nur als Steinwächter, lässt taumeln 1,2 s |
| **Seelenmahl** | ↑ ↓ | 3 | ×1,8 | 0,7 s | 10 Mana | 3,5 m · 360° | nur als Mondgeist, Schatten, Lebensentzug |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 1 | Gestalt: Schattenwolf |
| 2 | Leichte Wandlung: Gestalten kosten weniger Mana |
| 3 | Gestalt: Aschenkrähe |
| 3 | Kombo: Blutrausch |
| 3 | Kombo: Federsturm |
| 3 | Kombo: Beben |
| 3 | Kombo: Seelenmahl |
| 5 | Wilde Hast: Gestalten sind schneller |
| 5 | Gestalt: Steinwächter |
| 7 | Gestalt: Mondgeist |
| 8 | Tierblut: Verwandeln heilt |
| 10 | Meister der Gestalten |

## <img src="img/cat_ranged.png" alt="Fernwaffen" width="32"> Fernwaffen

Inneres Feld.
Linke Hälfte: Rolle, rechte Hälfte: Schuss.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Schuss | Tippen | **Gezielter Schuss** | ×1 | 0,38 s | 2 Ausdauer | Geschoss 13 m | zielt selbst |
| rechts: Schuss | Wischen (alle Richtungen) | **Schuss** | ×1 | 0,4 s | 2 Ausdauer | Geschoss 13 m |   |
| rechts: Schuss | Halten (Spannen), loslassen | **Voll gespannt** | ×2,2 | 0,42 s | 6 Ausdauer | Geschoss 18 m | durchschlägt 2 |
| links: Rolle | Tippen, Wischen (alle Richtungen) | **Rolle mit Schuss** | ×0,8 | 0,5 s | 12 Ausdauer | Geschoss 12 m | unverwundbar 0,27 s, Schritt 2,2 m, zielt selbst |
| links: Rolle | Halten (Spannen), loslassen | **Voll gespannt** | ×2,2 | 0,42 s | 6 Ausdauer | Geschoss 18 m | durchschlägt 2 |

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Fächerschuss** | ← → | 2 | ×0,8 (5 Geschosse) | 0,45 s | 8 Ausdauer | Geschoss 11 m |   |
| **Durchschuss** | ↑ ↑ | 4 | ×2,4 | 0,5 s | 10 Ausdauer | Geschoss 20 m | durchschlägt alle |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Kombo: Fächerschuss |
| 3 | Schnelle Sehne: schneller spannen |
| 4 | Kombo: Durchschuss |
| 5 | Kopfschuss: voll gespannte Schüsse treffen kritisch |
| 8 | Zwillingspfeil: manchmal zwei Pfeile |
| 10 | Adlerauge |

## <img src="img/cat_ammo.png" alt="Geschossarten" width="32"> Geschossarten

Äußeres Feld neben Fernwaffen.
Linke Hälfte: Rolle, rechte Hälfte: Schuss.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Schuss | Tippen | **Gezielter Sonderpfeil** | ×1,1 | 0,4 s | 2 Ausdauer | Geschoss 13 m | zielt selbst |
| rechts: Schuss | Wischen (alle Richtungen) | **Sonderpfeil** | ×1,1 | 0,42 s | 2 Ausdauer | Geschoss 13 m |   |
| rechts: Schuss | Halten (Spannen), loslassen | **Salve** | ×1,4 (3 Geschosse) | 0,55 s | 8 Ausdauer | Geschoss 16 m |   |
| links: Rolle | Tippen, Wischen (alle Richtungen) | **Rolle mit Sonderpfeil** | ×1 | 0,5 s | 12 Ausdauer | Geschoss 12 m | unverwundbar 0,27 s, Schritt 2,2 m, zielt selbst |
| links: Rolle | Halten (Spannen), loslassen | **Salve** | ×1,4 (3 Geschosse) | 0,55 s | 8 Ausdauer | Geschoss 16 m |   |

Sonderpfeile sind begrenzt und werden gekauft, gefunden oder beim Händler hergestellt. Die Pfeilsorte wählst du im Ringmenü: [Pfeilsorten](Arsenal.md#pfeilsorten).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Pfeilregen** | ↓ ↑ | 3 | ×1 (7 Geschosse) | 0,6 s | 12 Ausdauer | Geschoss 7 m | Bogenwurf |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Sparsam: Pfeile manchmal zurück |
| 3 | Kombo: Pfeilregen |
| 5 | Große Glut: Feuerpfeile explodieren weiter |
| 8 | Volle Köcher: mehr Sonderpfeile |
| 10 | Meister der Geschosse |

## <img src="img/cat_orb.png" alt="Magiekugeln" width="32"> Magiekugeln

Inneres Feld.
Linke Hälfte: Werfen, rechte Hälfte: Auf dich.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Auf dich | Tippen | **Kugel auf dich** | – | 0,5 s | – | – | [Wirkung je Element](Arsenal.md#magiekugeln) |
| rechts: Auf dich | Wischen (alle Richtungen) | **Schritt mit Kugel** | – | 0,4 s | 8 Ausdauer | – | unverwundbar 0,2 s, Schritt 1,8 m, [Wirkung je Element](Arsenal.md#magiekugeln) |
| rechts: Auf dich | Halten (Sammeln (3 Stufen)), loslassen | **Kugel auf dich** | – | 0,5 s | – | – | [Wirkung je Element](Arsenal.md#magiekugeln) |
| links: Werfen | Tippen, Wischen (alle Richtungen) | **Kugel werfen** | – | 0,42 s | – | – | [Wirkung je Element](Arsenal.md#magiekugeln) |
| links: Werfen | Halten (Sammeln (3 Stufen)), loslassen | **Kugel werfen** | – | 0,42 s | – | – | [Wirkung je Element](Arsenal.md#magiekugeln) |

Halten lädt die Kugel in drei Stufen (ab 0 s, 0,6 s, 1,3 s). Wirkung und Kosten hängen vom Element ab: [Magiekugeln](Arsenal.md#magiekugeln).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Zwillingskugel** | • • • | 4 | – | 0,42 s | – | – | wirft eine Kugel der Stufe 2, [Wirkung je Element](Arsenal.md#magiekugeln) |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 2 | Rasches Sammeln: Kugeln laden schneller |
| 4 | Kombo: Zwillingskugel |
| 5 | Manasparer: Kugeln kosten weniger |
| 7 | Überladung: Stufe 3 trifft härter |
| 10 | Erzmagier |

## <img src="img/cat_summon.png" alt="Beschwörungen" width="32"> Beschwörungen

Äußeres Feld neben Magiekugeln.
Linke Hälfte: Rufen, rechte Hälfte: Rufen.

| Hälfte | Geste | Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|---|---|
| rechts: Rufen | Tippen, Wischen (alle Richtungen) | **Rufen** | – | 0,6 s | – | – | [Wirkung je Beschwörung](Arsenal.md#beschwörungen) |
| rechts: Rufen | Halten (Sammeln (3 Stufen)), loslassen | **Rufen** | – | 0,6 s | – | – | [Wirkung je Beschwörung](Arsenal.md#beschwörungen) |
| links: Rufen | Tippen, Wischen (alle Richtungen) | **Rufen** | – | 0,6 s | – | – | [Wirkung je Beschwörung](Arsenal.md#beschwörungen) |
| links: Rufen | Halten (Sammeln (3 Stufen)), loslassen | **Rufen** | – | 0,6 s | – | – | [Wirkung je Beschwörung](Arsenal.md#beschwörungen) |

Tippen ruft die gewählte Beschwörung, Halten und Loslassen ruft eine stärkere Form. Werte: [Beschwörungen](Arsenal.md#beschwörungen).

**Kombos**

| Kombo | Folge | ab Stufe | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---:|---|---|---|---|---|
| **Echo-Ruf** | • • | 4 | – | 0,6 s | – | – | starker Ruf ohne Halten, [Wirkung je Beschwörung](Arsenal.md#beschwörungen) |

**Meisterschaft**

| Stufe | Freischaltung |
|---:|---|
| 1 | Beschwörung: Knochenwächter |
| 1 | Beschwörung: Irrlicht |
| 2 | Langer Ruf: Beschwörungen halten länger |
| 2 | Beschwörung: Bannkreis |
| 3 | Beschwörung: Dornenranke |
| 4 | Kombo: Echo-Ruf |
| 5 | Doppelruf: zwei Beschwörungen zugleich |
| 5 | Beschwörung: Spiegelbild |
| 7 | Beschwörung: Grabeshand |
| 8 | Starker Ruf: Beschwörungen stärker |
| 10 | Meister der Beschwörung |

## Kombos im Überblick

• = Tippen, ◎ = Halten, Pfeile = Wischen. Die Kreishälfte ist egal.

| Kombo | Kunst | Folge | Meisterschaft |
|---|---|---|---:|
| **Kreuzschnitt** | Klingen | ↑ ← → | 2 |
| **Wirbelklinge** | Klingen | ↓ ↓ | 3 |
| **Sturmlauf** | Klingen | ↑ ↑ ↑ | 5 |
| **Richtstreich** | Klingen | ← → ◎ | 7 |
| **Bollwerk** | Schilde | ↑ ↓ | 3 |
| **Runenlanze** | Runenwaffen | ↑ • ↑ | 3 |
| **Fächerschuss** | Fernwaffen | ← → | 2 |
| **Durchschuss** | Fernwaffen | ↑ ↑ | 4 |
| **Pfeilregen** | Geschossarten | ↓ ↑ | 3 |
| **Blutrausch** | Verwandlungen (Schattenwolf) | • • ↑ | 3 |
| **Federsturm** | Verwandlungen (Aschenkrähe) | ← → | 3 |
| **Beben** | Verwandlungen (Steinwächter) | ↓ ↓ | 3 |
| **Seelenmahl** | Verwandlungen (Mondgeist) | ↑ ↓ | 3 |
| **Zwillingskugel** | Magiekugeln | • • • | 4 |
| **Echo-Ruf** | Beschwörungen | • • | 4 |

## Allgemeine Aktionen

| Aktion | Schaden | Dauer | Kosten | Reichweite | Besonderes |
|---|---|---|---|---|---|
| **Ausweichen** | – | 0,42 s | 14 Ausdauer | – | unverwundbar 0,25 s, Schritt 2,2 m |
| **Trank** | – | 0,5 s | – | – |   |
| **Verwandeln** | – | 0,55 s | – | – | unverwundbar 0,55 s |
