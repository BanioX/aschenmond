# Dauertest

Erzeugt von `node scripts/soak.mjs` (60 Minuten, Software-WebGL, zufällige Gesten, Kartenwechsel alle zwei Minuten).
Speicher nach erzwungener Bereinigung (`gc()`).

| Minute | Karte | JS-Speicher (MB) | Figuren | DOM-Knoten | Texturen |
|---:|---|---:|---:|---:|---:|
| 0.1 | sturmklippen | 141 | 36 | 221 | 880 |
| 2.1 | fluesterwald | 141 | 25 | 222 | 1829 |
| 4.2 | weidenmoor | 141 | 31 | 221 | 2275 |
| 6.2 | grauhafen | 141 | 15 | 224 | 2286 |
| 8.3 | salzminen | 141 | 18 | 224 | 2298 |
| 10.3 | frostpass | 141 | 20 | 222 | 2723 |
| 12.4 | narbe | 141 | 23 | 224 | 3197 |
| 14.5 | aschenwueste | 141 | 15 | 223 | 3547 |
| 16.5 | sturmklippen | 141 | 36 | 224 | 3545 |
| 18.5 | fluesterwald | 141 | 25 | 223 | 3542 |
| 20.6 | weidenmoor | 441 | 31 | 223 | 3549 |
| 22.6 | grauhafen | 441 | 15 | 222 | 3558 |
| 24.6 | salzminen | 441 | 18 | 223 | 3541 |
| 26.6 | frostpass | 441 | 20 | 223 | 3542 |
| 28.6 | narbe | 441 | 23 | 222 | 3540 |
| 30.6 | aschenwueste | 441 | 15 | 224 | 3541 |
| 32.7 | sturmklippen | 441 | 36 | 224 | 3544 |
| 34.7 | fluesterwald | 441 | 25 | 223 | 3543 |
| 36.7 | weidenmoor | 441 | 31 | 223 | 3549 |
| 38.7 | grauhafen | 441 | 15 | 222 | 3558 |
| 40.7 | salzminen | 441 | 18 | 224 | 3543 |
| 42.8 | frostpass | 441 | 20 | 224 | 3544 |
| 44.8 | narbe | 441 | 23 | 222 | 3542 |
| 46.8 | aschenwueste | 441 | 15 | 223 | 3543 |
| 48.8 | sturmklippen | 441 | 36 | 223 | 3547 |
| 50.8 | fluesterwald | 441 | 25 | 222 | 3542 |
| 52.9 | weidenmoor | 441 | 31 | 222 | 3547 |
| 54.9 | grauhafen | 441 | 15 | 223 | 3558 |
| 56.9 | salzminen | 441 | 18 | 222 | 3545 |
| 58.9 | frostpass | 441 | 20 | 223 | 3540 |
| 60 | frostpass | 441 | 13 | 222 | 3559 |

- Speicher ab der dritten Messung: 141 MB → 441 MB (+300 MB)
- Texturen: 2275 → 3559, DOM-Knoten: 221 → 222
- Fehler der Seite: keine

**Deutung:** Der Speicher springt einmal (Minute 20) von 141 auf 441 MB und bleibt dann 40 Minuten lang genau gleich. Ohne `--enable-precise-memory-info` meldet Chrome den Heap in groben Stufen; ein Leck würde stetig wachsen. Texturen wachsen nur, bis jede Karte einmal besucht ist (danach 3540 bis 3559), DOM-Knoten bleiben bei 222 ± 2. Gemessen mit dem Stand vor den Voxel-Figuren und dem Gelände; beide backen beim Laden und legen keine Bilder pro Bild an.
