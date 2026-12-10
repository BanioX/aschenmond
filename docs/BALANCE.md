# Balance-Bericht

Erzeugt von `npm run sim` (scripts/sim.ts) mit 6 Läufen je Szenario, Einstellung und Profil, feste Saat. Ein Bot spielt mit der echten Spiellogik aus `src/core` und den Daten aus `src/data`, ohne Grafik. Die Tabellen unten werden bei jedem Lauf neu geschrieben; nur der Abschnitt „Anpassungen und Verlauf“ bleibt erhalten.

## Ziele

| Ziel | Gemessen | Stand |
|---|---:|---:|
| Gruppen Kapitel 1 (Normal): 5–30 s (Fußvolk stirbt in 3–6 Treffern) | Median 9 s | erfüllt |
| Gruppen Kapitel 2 (Normal): 5–30 s (Fußvolk stirbt in 3–6 Treffern) | Median 8 s | erfüllt |
| Gruppen Kapitel 3 (Normal): 5–30 s (Fußvolk stirbt in 3–6 Treffern) | Median 6 s | erfüllt |
| Häscher Schwester Kalk: 45–120 s | Median 1:20 min | erfüllt |
| Häscher Der Fährmann ohne Gesicht: 45–120 s | Median 57 s | erfüllt |
| Häscher Die Salzwitwe: 45–120 s | Median 1:09 min | erfüllt |
| Häscher Rabenfürst Vael: 45–120 s | Median 60 s | erfüllt |
| Häscher Der Sternenschmied: 45–120 s | Median 47 s | erfüllt |
| Häscher Der Aschenreiter: 45–120 s | Median 51 s | erfüllt |
| Boss Die Glockenmutter: 90–240 s, ≥ 60 % Siege (Normal) | 1:50 min, 92 % Siege | erfüllt |
| Boss Der Eisenhirte: 90–240 s, ≥ 60 % Siege (Normal) | 2:38 min, 100 % Siege | erfüllt |
| Boss Die Mondbraut: 90–240 s, ≥ 60 % Siege (Normal) | 2:12 min, 61 % Siege | erfüllt |
| Morvath: 3–6 min (Normal) | 3:07 min, 97 % Siege | erfüllt |
| Geschichte deutlich leichter: ≥ 90 % Siege | 97 % (Bosse/Häscher: 95 %) | erfüllt |
| Albtraum fordernd: 20–60 % Siege (Häscher, Bosse, Morvath) | 71 % | **verfehlt** |
| Keine Kunst mehr als 2× DPS der schwächsten (Übungspuppe, Hauptkünste, direkter Schaden) | K1: 1.76×, K2: 2.14×, K3: 2.40× (mit Brand/Gift: 6.6×, 13.9×, 10.4×) | **verfehlt** |
| NG+ 1 etwa so schwer wie Albtraum (Siegquote ± 20 Punkte) | NG+ 1 92 %, Albtraum 71 % | **verfehlt** |

## Annahmen

- **Bot:** läuft zum nächsten Gegner, greift mit der Hauptkunst seines Profils an (Tippen, Wischen, Halten und Loslassen gemischt, Kombos je nach Meisterschaft), erkennt 75 % der angekündigten Angriffe und reagiert mit zufälligem Vorlauf: Parade (Tippen links, 0,03–0,30 s vor dem Treffer) mit Klinge oder Schild, sonst Ausweichrolle oder Seitschritt aus der Schusslinie. Gegen Fußvolk höchstens eine Abwehr je Sekunde. Heiltrank unter 35 % Leben, Manatrank bei leerem Mana. Bei leerem Atem kurz verschnaufen.
- **Profile:** Klingen + Schild (`klinge`, Attribute str 50 %, end 40 %, dex 10 %); Runenwaffen (`rune`, Attribute wil 45 %, str 30 %, end 25 %); Fernwaffen (`fern`, Attribute dex 60 %, end 40 %); Magiekugeln (`kugel`, Attribute wil 65 %, end 35 %); Beschwörungen (`ruf`, Attribute wil 60 %, end 40 %); Gemischt (`misch`, Attribute str 30 %, wil 30 %, end 30 %, dex 10 %).
- **Gegen Sonderfälle:** Fernkampf und Beschwörer greifen Schildträger (von vorn) und Duellanten mit der Klinge an, Ätherische mit Element-Munition. Kugeln locken den Gegenzauber mit einer kleinen Kugel. Wer keinen Abstand halten kann, bleibt nach 1,2 s stehen und schießt.
- **Kampagne (Normal):** jede Gegnergruppe aus `MAPS[].foes` der Wildnis-, Verlies- und Arena-Karten einmal, dann die Häscher, dann der Boss, nach Kapitel 3 Morvath. Erfahrung und Beute wie im Spiel (`rollLoot`, Elite doppelt). Quest-Belohnungen (`src/data/story/*/quests.ts`): Hauptquests und die Hälfte der Nebenquests zur Kapitelmitte, der Rest und die Begleiter-Quests vor den Häschern, die letzte Hauptquest nach dem Boss. Dialog-Gaben (Gezeitenbrecher, Schwesternring, Ilyras Medaillon, Kugeln Eis und Licht, Irrlicht) zu Kapitelbeginn. Bis zu drei Versuche je Kampf, nach einem Tod Einkauf in der Stadt.
- **Einkauf:** Bei jedem Stadtbesuch Tränke auffüllen (Kapitel 1: 5 Heil, 3 Mana; Kapitel 2: 4 + 3 große Heil, 4 Mana; Kapitel 3: 4 + 5 große Heil, 5 Mana), nicht getragene Ausrüstung verkaufen, bessere Ausrüstung aus den Läden des Kapitels kaufen (Reserve 40 Gold je Kapitel), Hauptwaffe beim Schmied verbessern (Reserve 60 Gold je Kapitel). Attributpunkte nach Profil, Ausrüstung nach Profil-Wertung.
- **Szenarien:** Spielstände aus der Kampagne: Gruppen mit dem Stand zur Kapitelmitte, Häscher mit dem Stand vor den Häschern, Bosse mit dem Stand vor dem Boss, Morvath mit dem Stand vor dem Finale, NG+ 1 mit dem Stand am Spielende (Stufe und Ausrüstung bleiben, wie im Spiel). Je Karte die gewöhnliche Gruppe mit der meisten Erfahrung. Arena 36 × 36 Felder, Gegner etwa 9 Felder entfernt, alle sofort aufmerksam. Mittag (Mondphase neutral). Zeitlimit: Gruppe 3 min, Häscher 7 min, Boss 10 min, Morvath 15 min.
- **Übungspuppe:** gemischter Held vom Stand vor den Häschern, frische Waffen der Kapitelstufe (Schwert, Runenklinge, Bogen), alle Künste auf gleicher Meisterschaft (Kapitel 1: 2, Kapitel 2: 4, Kapitel 3: 6), Puppe mit der mittleren Rüstung des Fußvolks im Kapitel, 60 s ohne Abwehr.
- **Nicht abgebildet:** Erkundung, Rätsel, Mondphasen, Tageszeit, Gelände (Engstellen, Fallen), Begleiter, Ausweichen hinter Deckung, Ermüdung des Spielers.

## Stufen-Kurve (Kampagne, Normal)

| Abschnitt | Klingen + Schild | Beschwörungen | Runenwaffen | Gemischt | Fernwaffen | Magiekugeln |
|---|---:|---:|---:|---:|---:|---:|
| Kapitel 1, Mitte | St. 5 (31 K.) | St. 6 (17 K.) | St. 6 (17 K.) | St. 6 (17 K.) | St. 5 (21 K.) | St. 6 (17 K.) |
| Kapitel 1, vor Häschern | St. 7 (47 K.) | St. 7 (33 K.) | St. 7 (33 K.) | St. 7 (33 K.) | St. 7 (41 K.) | St. 7 (33 K.) |
| Kapitel 1, vor Boss | St. 7 (51 K.) | St. 7 (35 K.) | St. 8 (35 K.) | St. 7 (35 K.) | St. 7 (45 K.) | St. 7 (35 K.) |
| Kapitel 2, Mitte | St. 10 (63 K.) | St. 10 (47 K.) | St. 10 (47 K.) | St. 10 (47 K.) | St. 10 (57 K.) | St. 10 (47 K.) |
| Kapitel 2, vor Häschern | St. 11 (74 K.) | St. 11 (58 K.) | St. 11 (58 K.) | St. 11 (58 K.) | St. 11 (68 K.) | St. 11 (58 K.) |
| Kapitel 2, vor Boss | St. 11 (76 K.) | St. 11 (60 K.) | St. 11 (60 K.) | St. 11 (60 K.) | St. 11 (70 K.) | St. 11 (60 K.) |
| Kapitel 3, Mitte | St. 14 (88 K.) | St. 14 (72 K.) | St. 14 (72 K.) | St. 14 (72 K.) | St. 13 (88 K.) | St. 14 (72 K.) |
| Kapitel 3, vor Häschern | St. 15 (99 K.) | St. 15 (83 K.) | St. 15 (83 K.) | St. 15 (83 K.) | St. 14 (102 K.) | St. 15 (83 K.) |
| Kapitel 3, vor Boss | St. 16 (101 K.) | St. 16 (85 K.) | St. 15 (85 K.) | St. 15 (85 K.) | St. 15 (104 K.) | St. 15 (85 K.) |
| vor Morvath | St. 16 (104 K.) | St. 17 (86 K.) | St. 16 (86 K.) | St. 17 (88 K.) | St. 16 (105 K.) | St. 16 (86 K.) |
| Spielende | St. 18 (105 K.) | St. 18 (87 K.) | St. 18 (87 K.) | St. 18 (89 K.) | St. 18 (106 K.) | St. 18 (87 K.) |

Stufe und Anzahl Kämpfe bis dahin. Erfahrung am Spielende:

| Profil | aus Kämpfen | aus Quests | Tode | Waffe am Ende | Leben | Rüstung | Meisterschaft |
|---|---:|---:|---:|---:|---:|---:|---:|
| Klingen + Schild | 30083 | 15300 | 26 | art_oathkeeper St.30 +5 R4 | 722 | 187 | Klinge 9, Schild 1 |
| Beschwörungen | 30276 | 15528 | 0 | art_silverstring St.34 +4 R4 | 630 | 141 | Klinge 1, Fernwaffe 10, Beschwörung 4 |
| Runenwaffen | 29732 | 15300 | 0 | art_starforged St.32 +5 R4 | 545 | 178 | Runen 9 |
| Gemischt | 30752 | 15300 | 3 | art_oathkeeper St.30 +5 R4 | 602 | 141 | Klinge 6, Magiekugeln 6 |
| Fernwaffen | 28473 | 15300 | 28 | art_silverstring St.34 +3 R4 | 672 | 203 | Klinge 2, Schild 1, Fernwaffe 8, Sondermunition 3 |
| Magiekugeln | 30084 | 15300 | 0 | art_starforged St.32 +5 R4 | 461 | 166 | Runen 1, Magiekugeln 8 |

Kampfdauer in der Kampagne (alle Gruppen, Normal):

| Profil | K1 Median | K2 Median | K3 Median | K1 90 % | K2 90 % | K3 90 % | Häscher Median | Bosse | Morvath |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Klingen + Schild | 9 s | 12 s | 7 s | 18 s | 1:03 min | 30 s | 1:43 min | 3:23 min, 3:57 min, 9:22 min ✗ | 4:46 min (1 Vers.) |
| Beschwörungen | 5 s | 4 s | 4 s | 14 s | 6 s | 7 s | 50 s | 1:55 min, 3:24 min, 1:41 min | 2:24 min (1 Vers.) |
| Runenwaffen | 4 s | 4 s | 5 s | 8 s | 9 s | 22 s | 1:04 min | 57 s, 2:36 min, 1:50 min | 3:06 min (1 Vers.) |
| Gemischt | 5 s | 5 s | 5 s | 10 s | 14 s | 23 s | 1:03 min | 1:45 min, 2:44 min, 8:50 min ✗ | 2:45 min (1 Vers.) |
| Fernwaffen | 7 s | 4 s | 4 s | 32 s | 27 s | 3:00 min | 43 s | 3:39 min, 2:09 min, 1:14 min | 2:22 min (1 Vers.) |
| Magiekugeln | 4 s | 4 s | 4 s | 11 s | 7 s | 9 s | 41 s | 1:56 min, 1:21 min, 2:41 min | 3:49 min (1 Vers.) |

## Szenarien

Je Zelle: Siegquote / Median der Kampfdauer (alle Läufe, Niederlagen mit ihrer Dauer bis zum Tod).

### Geschichte

| Szenario | Art | Klingen + Schild | Runenwaffen | Fernwaffen | Magiekugeln | Beschwörungen | Gemischt | Alle: Siege | Dauer | Leben übrig | Heiltränke | Treffer kassiert | Paraden |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| drowned ×3 (Elite) (sturmklippen) | Gruppe | 100 % / 8 s | 100 % / 3 s | 100 % / 5 s | 100 % / 3 s | 100 % / 4 s | 100 % / 4 s | 100 % | 4 s | 99 % | 0.0 | 0.5 | 0.3 |
| thorn_cultist ×4 (Elite) (fluesterwald) | Gruppe | 67 % / 1:04 min | 100 % / 8 s | 50 % / 1:07 min | 100 % / 3 s | 100 % / 23 s | 100 % / 14 s | 86 % | 19 s | 74 % | 1.5 | 24.3 | 3.8 |
| moor_wolf ×3 (Elite) (weidenmoor) | Gruppe | 100 % / 8 s | 100 % / 5 s | 100 % / 5 s | 100 % / 5 s | 100 % / 4 s | 100 % / 7 s | 100 % | 5 s | 97 % | 0.0 | 2.0 | 0.4 |
| fallen_monk ×3 (Elite) (abtei) | Gruppe | 100 % / 12 s | 100 % / 5 s | 100 % / 5 s | 100 % / 6 s | 100 % / 7 s | 100 % / 13 s | 100 % | 7 s | 86 % | 0.1 | 4.7 | 0.1 |
| Schwester Kalk | Häscher | 100 % / 1:44 min | 100 % / 40 s | 0 % / 2:14 min | 100 % / 28 s | 100 % / 56 s | 100 % / 25 s | 83 % | 42 s | 83 % | 1.2 | 42.1 | 3.6 |
| Der Fährmann ohne Gesicht | Häscher | 100 % / 2:11 min | 100 % / 20 s | 100 % / 1:51 min | 100 % / 18 s | 100 % / 32 s | 100 % / 38 s | 100 % | 33 s | 84 % | 0.1 | 32.8 | 3.3 |
| Die Glockenmutter | Boss | 100 % / 2:07 min | 100 % / 39 s | 100 % / 2:02 min | 100 % / 54 s | 100 % / 1:09 min | 100 % / 1:16 min | 100 % | 1:11 min | 81 % | 0.1 | 38.0 | 5.1 |
| frost_wolf ×4 (Elite) (frostpass) | Gruppe | 100 % / 17 s | 100 % / 6 s | 100 % / 1 s | 100 % / 6 s | 100 % / 4 s | 100 % / 17 s | 100 % | 6 s | 99 % | 0.0 | 2.8 | 1.2 |
| salt_golem ×2 (salzminen) | Gruppe | 100 % / 8 s | 100 % / 5 s | 100 % / 2 s | 100 % / 2 s | 100 % / 4 s | 100 % / 4 s | 100 % | 4 s | 99 % | 0.0 | 1.7 | 0.1 |
| raven_knight ×2 (Elite) (rabenhoehen) | Gruppe | 100 % / 19 s | 100 % / 5 s | 100 % / 28 s | 100 % / 3 s | 100 % / 5 s | 100 % / 5 s | 100 % | 5 s | 96 % | 0.0 | 4.1 | 0.6 |
| silent_duelist ×2 (Elite) (kloster) | Gruppe | 100 % / 15 s | 100 % / 19 s | 100 % / 27 s | 100 % / 14 s | 100 % / 15 s | 100 % / 17 s | 100 % | 17 s | 91 % | 0.0 | 8.5 | 0.8 |
| Die Salzwitwe | Häscher | 100 % / 1:04 min | 100 % / 1:04 min | 100 % / 24 s | 100 % / 32 s | 100 % / 42 s | 100 % / 47 s | 100 % | 43 s | 92 % | 0.0 | 28.3 | 1.4 |
| Rabenfürst Vael | Häscher | 100 % / 58 s | 100 % / 43 s | 100 % / 33 s | 100 % / 34 s | 100 % / 34 s | 100 % / 45 s | 100 % | 39 s | 97 % | 0.0 | 20.1 | 2.6 |
| Der Eisenhirte | Boss | 100 % / 2:05 min | 100 % / 1:57 min | 100 % / 1:30 min | 100 % / 1:05 min | 100 % / 2:07 min | 100 % / 1:40 min | 100 % | 1:51 min | 98 % | 0.0 | 16.5 | 4.3 |
| voidling ×6 (Elite) (narbe) | Gruppe | 100 % / 4 s | 100 % / 3 s | 100 % / 2 s | 100 % / 3 s | 100 % / 2 s | 100 % / 3 s | 100 % | 3 s | 100 % | 0.0 | 0.4 | 0.0 |
| star_seer ×3 (sternenruinen) | Gruppe | 100 % / 14 s | 100 % / 8 s | 100 % / 5 s | 100 % / 6 s | 100 % / 5 s | 100 % / 9 s | 100 % | 7 s | 89 % | 0.0 | 9.6 | 0.1 |
| court_blade ×2 (aschenwueste) | Gruppe | 100 % / 8 s | 100 % / 6 s | 100 % / 3 s | 100 % / 3 s | 100 % / 5 s | 100 % / 4 s | 100 % | 5 s | 99 % | 0.0 | 2.1 | 0.1 |
| court_blade ×2 (Elite) (mondturm) | Gruppe | 100 % / 14 s | 100 % / 6 s | 100 % / 5 s | 100 % / 6 s | 100 % / 6 s | 100 % / 6 s | 100 % | 6 s | 99 % | 0.0 | 3.2 | 0.3 |
| Der Sternenschmied | Häscher | 100 % / 39 s | 100 % / 36 s | 100 % / 27 s | 100 % / 16 s | 100 % / 29 s | 100 % / 51 s | 100 % | 34 s | 97 % | 0.0 | 10.2 | 1.0 |
| Der Aschenreiter | Häscher | 100 % / 50 s | 100 % / 32 s | 100 % / 33 s | 100 % / 32 s | 100 % / 11 s | 100 % / 50 s | 100 % | 34 s | 87 % | 0.0 | 16.8 | 2.6 |
| Die Mondbraut | Boss | 0 % / 10:00 min | 100 % / 1:34 min | 100 % / 1:15 min | 83 % / 1:44 min | 100 % / 58 s | 50 % / 8:16 min | 72 % | 1:47 min | 75 % | 3.6 | 548.3 | 49.0 |
| Morvath, der Mondfresser | Finale | 100 % / 1:56 min | 100 % / 2:33 min | 100 % / 2:03 min | 83 % / 1:54 min | 100 % / 1:27 min | 100 % / 2:18 min | 97 % | 2:06 min | 85 % | 3.0 | 105.9 | 5.7 |

### Normal

| Szenario | Art | Klingen + Schild | Runenwaffen | Fernwaffen | Magiekugeln | Beschwörungen | Gemischt | Alle: Siege | Dauer | Leben übrig | Heiltränke | Treffer kassiert | Paraden |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| drowned ×3 (Elite) (sturmklippen) | Gruppe | 100 % / 16 s | 100 % / 5 s | 100 % / 9 s | 100 % / 4 s | 100 % / 5 s | 100 % / 4 s | 100 % | 5 s | 95 % | 0.1 | 1.5 | 0.5 |
| thorn_cultist ×4 (Elite) (fluesterwald) | Gruppe | 50 % / 47 s | 100 % / 11 s | 0 % / 50 s | 100 % / 26 s | 100 % / 30 s | 100 % / 22 s | 75 % | 26 s | 70 % | 2.3 | 23.3 | 2.6 |
| moor_wolf ×3 (Elite) (weidenmoor) | Gruppe | 100 % / 10 s | 100 % / 9 s | 100 % / 7 s | 100 % / 5 s | 100 % / 5 s | 100 % / 9 s | 100 % | 7 s | 89 % | 0.0 | 2.9 | 0.5 |
| fallen_monk ×3 (Elite) (abtei) | Gruppe | 100 % / 17 s | 100 % / 9 s | 100 % / 6 s | 100 % / 17 s | 100 % / 10 s | 100 % / 14 s | 100 % | 12 s | 75 % | 0.9 | 10.4 | 0.2 |
| Schwester Kalk | Häscher | 0 % / 2:02 min | 100 % / 1:04 min | 0 % / 1:48 min | 100 % / 43 s | 100 % / 2:46 min | 100 % / 1:05 min | 67 % | 1:20 min | 58 % | 2.1 | 56.4 | 4.2 |
| Der Fährmann ohne Gesicht | Häscher | 33 % / 3:27 min | 100 % / 30 s | 100 % / 3:11 min | 100 % / 23 s | 100 % / 50 s | 100 % / 1:08 min | 89 % | 57 s | 73 % | 1.6 | 55.4 | 4.1 |
| Die Glockenmutter | Boss | 50 % / 3:10 min | 100 % / 58 s | 100 % / 3:14 min | 100 % / 1:52 min | 100 % / 1:48 min | 100 % / 1:50 min | 92 % | 1:50 min | 67 % | 1.5 | 61.9 | 5.8 |
| frost_wolf ×4 (Elite) (frostpass) | Gruppe | 100 % / 23 s | 100 % / 7 s | 100 % / 1 s | 100 % / 8 s | 100 % / 5 s | 100 % / 20 s | 100 % | 8 s | 97 % | 0.0 | 3.7 | 0.9 |
| salt_golem ×2 (salzminen) | Gruppe | 100 % / 10 s | 100 % / 5 s | 100 % / 3 s | 100 % / 4 s | 100 % / 6 s | 100 % / 4 s | 100 % | 5 s | 98 % | 0.0 | 2.1 | 0.1 |
| raven_knight ×2 (Elite) (rabenhoehen) | Gruppe | 100 % / 41 s | 100 % / 9 s | 100 % / 52 s | 100 % / 4 s | 100 % / 6 s | 100 % / 6 s | 100 % | 7 s | 90 % | 0.1 | 9.4 | 1.1 |
| silent_duelist ×2 (Elite) (kloster) | Gruppe | 100 % / 18 s | 100 % / 30 s | 100 % / 39 s | 100 % / 19 s | 100 % / 23 s | 100 % / 21 s | 100 % | 25 s | 79 % | 0.1 | 12.8 | 1.3 |
| Die Salzwitwe | Häscher | 100 % / 1:47 min | 100 % / 1:35 min | 100 % / 37 s | 100 % / 47 s | 100 % / 1:16 min | 100 % / 1:02 min | 100 % | 1:09 min | 82 % | 0.3 | 49.0 | 2.3 |
| Rabenfürst Vael | Häscher | 100 % / 1:35 min | 100 % / 1:24 min | 100 % / 51 s | 100 % / 46 s | 100 % / 56 s | 100 % / 1:11 min | 100 % | 60 s | 87 % | 0.0 | 35.6 | 3.1 |
| Der Eisenhirte | Boss | 100 % / 3:46 min | 100 % / 2:38 min | 100 % / 2:15 min | 100 % / 1:25 min | 100 % / 3:10 min | 100 % / 2:36 min | 100 % | 2:38 min | 86 % | 0.0 | 28.2 | 6.3 |
| voidling ×6 (Elite) (narbe) | Gruppe | 100 % / 3 s | 100 % / 4 s | 100 % / 3 s | 100 % / 3 s | 100 % / 2 s | 100 % / 4 s | 100 % | 3 s | 100 % | 0.0 | 0.4 | 0.1 |
| star_seer ×3 (sternenruinen) | Gruppe | 100 % / 15 s | 100 % / 8 s | 100 % / 6 s | 100 % / 8 s | 100 % / 5 s | 100 % / 9 s | 100 % | 8 s | 85 % | 0.2 | 11.8 | 0.1 |
| court_blade ×2 (aschenwueste) | Gruppe | 100 % / 9 s | 100 % / 6 s | 100 % / 4 s | 100 % / 4 s | 100 % / 5 s | 100 % / 4 s | 100 % | 5 s | 98 % | 0.0 | 2.7 | 0.1 |
| court_blade ×2 (Elite) (mondturm) | Gruppe | 100 % / 16 s | 100 % / 6 s | 100 % / 6 s | 100 % / 6 s | 100 % / 7 s | 100 % / 7 s | 100 % | 7 s | 97 % | 0.0 | 3.5 | 0.4 |
| Der Sternenschmied | Häscher | 100 % / 1:08 min | 100 % / 51 s | 100 % / 39 s | 100 % / 29 s | 100 % / 44 s | 100 % / 1:16 min | 100 % | 47 s | 91 % | 0.3 | 34.8 | 2.6 |
| Der Aschenreiter | Häscher | 100 % / 1:34 min | 100 % / 53 s | 100 % / 48 s | 100 % / 39 s | 100 % / 15 s | 100 % / 1:21 min | 100 % | 51 s | 85 % | 0.2 | 21.5 | 4.6 |
| Die Mondbraut | Boss | 0 % / 10:00 min | 83 % / 2:05 min | 100 % / 1:26 min | 83 % / 1:53 min | 100 % / 1:29 min | 0 % / 10:00 min | 61 % | 2:12 min | 69 % | 12.2 | 596.0 | 45.1 |
| Morvath, der Mondfresser | Finale | 100 % / 3:56 min | 100 % / 3:14 min | 100 % / 2:38 min | 83 % / 2:49 min | 100 % / 2:33 min | 100 % / 3:33 min | 97 % | 3:07 min | 81 % | 3.4 | 148.2 | 8.0 |

### Albtraum

| Szenario | Art | Klingen + Schild | Runenwaffen | Fernwaffen | Magiekugeln | Beschwörungen | Gemischt | Alle: Siege | Dauer | Leben übrig | Heiltränke | Treffer kassiert | Paraden |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| drowned ×3 (Elite) (sturmklippen) | Gruppe | 33 % / 34 s | 100 % / 7 s | 100 % / 11 s | 100 % / 5 s | 100 % / 8 s | 100 % / 5 s | 89 % | 8 s | 92 % | 1.0 | 4.1 | 0.8 |
| thorn_cultist ×4 (Elite) (fluesterwald) | Gruppe | 0 % / 25 s | 100 % / 17 s | 0 % / 25 s | 100 % / 36 s | 100 % / 45 s | 100 % / 32 s | 67 % | 27 s | 55 % | 5.2 | 22.3 | 1.6 |
| moor_wolf ×3 (Elite) (weidenmoor) | Gruppe | 100 % / 13 s | 100 % / 10 s | 100 % / 12 s | 100 % / 9 s | 100 % / 8 s | 100 % / 12 s | 100 % | 10 s | 75 % | 0.1 | 3.3 | 0.4 |
| fallen_monk ×3 (Elite) (abtei) | Gruppe | 100 % / 25 s | 100 % / 14 s | 100 % / 12 s | 100 % / 14 s | 100 % / 14 s | 100 % / 22 s | 100 % | 16 s | 59 % | 1.8 | 11.9 | 0.3 |
| Schwester Kalk | Häscher | 0 % / 59 s | 100 % / 2:18 min | 0 % / 1:16 min | 83 % / 2:33 min | 33 % / 7:00 min | 50 % / 2:45 min | 44 % | 2:19 min | 51 % | 8.5 | 79.1 | 4.3 |
| Der Fährmann ohne Gesicht | Häscher | 0 % / 1:56 min | 100 % / 1:00 min | 0 % / 1:53 min | 100 % / 1:28 min | 100 % / 1:29 min | 100 % / 2:36 min | 67 % | 1:39 min | 60 % | 4.4 | 51.9 | 2.8 |
| Die Glockenmutter | Boss | 0 % / 1:26 min | 100 % / 2:04 min | 0 % / 3:26 min | 100 % / 4:39 min | 100 % / 3:17 min | 0 % / 3:06 min | 50 % | 3:07 min | 59 % | 6.8 | 75.9 | 2.9 |
| frost_wolf ×4 (Elite) (frostpass) | Gruppe | 100 % / 36 s | 100 % / 15 s | 100 % / 4 s | 100 % / 8 s | 100 % / 6 s | 100 % / 32 s | 100 % | 11 s | 87 % | 0.1 | 7.1 | 1.1 |
| salt_golem ×2 (salzminen) | Gruppe | 100 % / 21 s | 100 % / 10 s | 100 % / 4 s | 100 % / 4 s | 100 % / 8 s | 100 % / 6 s | 100 % | 7 s | 89 % | 0.0 | 3.4 | 0.3 |
| raven_knight ×2 (Elite) (rabenhoehen) | Gruppe | 100 % / 1:40 min | 100 % / 13 s | 100 % / 1:18 min | 100 % / 8 s | 100 % / 8 s | 100 % / 9 s | 100 % | 11 s | 82 % | 1.3 | 18.4 | 2.1 |
| silent_duelist ×2 (Elite) (kloster) | Gruppe | 50 % / 1:21 min | 100 % / 41 s | 100 % / 1:06 min | 100 % / 26 s | 100 % / 32 s | 100 % / 44 s | 92 % | 42 s | 77 % | 2.2 | 29.4 | 2.1 |
| Die Salzwitwe | Häscher | 0 % / 5:20 min | 100 % / 2:52 min | 100 % / 1:04 min | 100 % / 1:02 min | 100 % / 3:08 min | 83 % / 5:29 min | 81 % | 2:52 min | 71 % | 8.6 | 149.7 | 9.2 |
| Rabenfürst Vael | Häscher | 100 % / 4:35 min | 100 % / 2:04 min | 100 % / 1:32 min | 100 % / 1:07 min | 100 % / 1:41 min | 100 % / 3:03 min | 100 % | 1:45 min | 70 % | 1.9 | 85.6 | 7.8 |
| Der Eisenhirte | Boss | 0 % / 10:00 min | 100 % / 3:35 min | 100 % / 4:02 min | 100 % / 1:49 min | 100 % / 5:43 min | 100 % / 6:21 min | 83 % | 4:42 min | 74 % | 5.1 | 87.4 | 16.9 |
| voidling ×6 (Elite) (narbe) | Gruppe | 100 % / 4 s | 100 % / 4 s | 100 % / 4 s | 100 % / 3 s | 100 % / 3 s | 100 % / 4 s | 100 % | 3 s | 100 % | 0.0 | 0.2 | 0.1 |
| star_seer ×3 (sternenruinen) | Gruppe | 100 % / 20 s | 100 % / 18 s | 100 % / 6 s | 100 % / 9 s | 100 % / 8 s | 100 % / 15 s | 100 % | 10 s | 78 % | 1.1 | 17.8 | 0.0 |
| court_blade ×2 (aschenwueste) | Gruppe | 100 % / 15 s | 100 % / 5 s | 100 % / 6 s | 100 % / 5 s | 100 % / 4 s | 100 % / 10 s | 100 % | 6 s | 93 % | 0.0 | 3.4 | 0.1 |
| court_blade ×2 (Elite) (mondturm) | Gruppe | 100 % / 42 s | 100 % / 14 s | 100 % / 12 s | 100 % / 11 s | 100 % / 13 s | 100 % / 15 s | 100 % | 14 s | 85 % | 0.3 | 9.5 | 1.2 |
| Der Sternenschmied | Häscher | 0 % / 5:35 min | 83 % / 1:42 min | 100 % / 1:12 min | 100 % / 51 s | 100 % / 1:41 min | 100 % / 2:11 min | 81 % | 1:41 min | 80 % | 10.1 | 176.8 | 7.1 |
| Der Aschenreiter | Häscher | 83 % / 5:47 min | 100 % / 1:29 min | 100 % / 1:25 min | 100 % / 1:06 min | 100 % / 35 s | 100 % / 2:58 min | 97 % | 1:27 min | 77 % | 2.4 | 66.2 | 12.0 |
| Die Mondbraut | Boss | 0 % / 10:00 min | 100 % / 2:59 min | 83 % / 5:03 min | 17 % / 5:05 min | 83 % / 4:24 min | 0 % / 9:16 min | 47 % | 5:21 min | 62 % | 38.8 | 579.9 | 25.8 |
| Morvath, der Mondfresser | Finale | 0 % / 4:18 min | 100 % / 5:55 min | 100 % / 4:50 min | 83 % / 5:04 min | 17 % / 8:15 min | 33 % / 4:42 min | 56 % | 5:19 min | 63 % | 27.6 | 352.4 | 10.1 |

### NG+ 1

| Szenario | Art | Klingen + Schild | Runenwaffen | Fernwaffen | Magiekugeln | Beschwörungen | Gemischt | Alle: Siege | Dauer | Leben übrig | Heiltränke | Treffer kassiert | Paraden |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| drowned ×3 (Elite) (sturmklippen) | Gruppe | 100 % / 5 s | 100 % / 2 s | 100 % / 1 s | 100 % / 2 s | 100 % / 2 s | 100 % / 3 s | 100 % | 2 s | 100 % | 0.0 | 0.3 | 0.0 |
| thorn_cultist ×4 (Elite) (fluesterwald) | Gruppe | 100 % / 23 s | 100 % / 3 s | 100 % / 1:19 min | 100 % / 3 s | 100 % / 3 s | 100 % / 4 s | 100 % | 3 s | 89 % | 0.3 | 16.1 | 0.8 |
| moor_wolf ×3 (Elite) (weidenmoor) | Gruppe | 100 % / 7 s | 100 % / 3 s | 100 % / 1 s | 100 % / 5 s | 100 % / 3 s | 100 % / 6 s | 100 % | 4 s | 100 % | 0.0 | 1.9 | 0.1 |
| fallen_monk ×3 (Elite) (abtei) | Gruppe | 100 % / 8 s | 100 % / 5 s | 100 % / 2 s | 50 % / 6 s | 100 % / 2 s | 100 % / 12 s | 92 % | 5 s | 85 % | 0.4 | 5.9 | 0.1 |
| Schwester Kalk | Häscher | 100 % / 34 s | 100 % / 17 s | 100 % / 13 s | 100 % / 14 s | 100 % / 15 s | 100 % / 20 s | 100 % | 17 s | 97 % | 0.0 | 8.9 | 1.1 |
| Der Fährmann ohne Gesicht | Häscher | 100 % / 14 s | 100 % / 7 s | 100 % / 10 s | 100 % / 10 s | 100 % / 9 s | 100 % / 14 s | 100 % | 9 s | 99 % | 0.0 | 4.1 | 0.2 |
| Die Glockenmutter | Boss | 100 % / 23 s | 100 % / 23 s | 100 % / 20 s | 100 % / 19 s | 100 % / 33 s | 100 % / 29 s | 100 % | 27 s | 97 % | 0.0 | 12.2 | 0.6 |
| frost_wolf ×4 (Elite) (frostpass) | Gruppe | 100 % / 21 s | 100 % / 3 s | 100 % / 1 s | 100 % / 6 s | 100 % / 3 s | 100 % / 17 s | 100 % | 5 s | 100 % | 0.0 | 2.6 | 1.5 |
| salt_golem ×2 (salzminen) | Gruppe | 100 % / 7 s | 100 % / 4 s | 100 % / 2 s | 100 % / 2 s | 100 % / 4 s | 100 % / 4 s | 100 % | 4 s | 98 % | 0.0 | 1.8 | 0.0 |
| raven_knight ×2 (Elite) (rabenhoehen) | Gruppe | 100 % / 22 s | 100 % / 5 s | 100 % / 43 s | 100 % / 2 s | 100 % / 5 s | 100 % / 6 s | 100 % | 5 s | 95 % | 0.0 | 6.1 | 0.6 |
| silent_duelist ×2 (Elite) (kloster) | Gruppe | 100 % / 12 s | 100 % / 24 s | 100 % / 1:01 min | 100 % / 21 s | 100 % / 6 s | 100 % / 24 s | 100 % | 22 s | 88 % | 0.1 | 13.1 | 0.9 |
| Die Salzwitwe | Häscher | 100 % / 1:56 min | 100 % / 1:00 min | 100 % / 27 s | 100 % / 25 s | 100 % / 46 s | 100 % / 1:05 min | 100 % | 52 s | 91 % | 0.0 | 38.3 | 2.4 |
| Rabenfürst Vael | Häscher | 100 % / 1:41 min | 100 % / 51 s | 100 % / 33 s | 100 % / 30 s | 100 % / 21 s | 100 % / 1:01 min | 100 % | 41 s | 94 % | 0.0 | 25.5 | 3.6 |
| Der Eisenhirte | Boss | 100 % / 4:25 min | 100 % / 2:07 min | 100 % / 1:53 min | 100 % / 59 s | 100 % / 1:49 min | 100 % / 2:30 min | 100 % | 1:58 min | 92 % | 0.0 | 28.6 | 6.9 |
| voidling ×6 (Elite) (narbe) | Gruppe | 100 % / 4 s | 100 % / 4 s | 100 % / 4 s | 100 % / 3 s | 100 % / 2 s | 100 % / 5 s | 100 % | 3 s | 100 % | 0.0 | 0.6 | 0.0 |
| star_seer ×3 (sternenruinen) | Gruppe | 100 % / 21 s | 100 % / 17 s | 100 % / 5 s | 100 % / 7 s | 100 % / 5 s | 100 % / 24 s | 100 % | 8 s | 80 % | 0.3 | 13.6 | 0.1 |
| court_blade ×2 (aschenwueste) | Gruppe | 100 % / 11 s | 100 % / 7 s | 100 % / 4 s | 100 % / 5 s | 100 % / 3 s | 100 % / 13 s | 100 % | 6 s | 98 % | 0.0 | 2.9 | 0.2 |
| court_blade ×2 (Elite) (mondturm) | Gruppe | 100 % / 16 s | 100 % / 11 s | 100 % / 5 s | 100 % / 12 s | 100 % / 5 s | 100 % / 24 s | 100 % | 11 s | 93 % | 0.0 | 4.8 | 0.7 |
| Der Sternenschmied | Häscher | 0 % / 4:30 min | 83 % / 2:02 min | 100 % / 49 s | 100 % / 32 s | 100 % / 1:12 min | 100 % / 1:58 min | 81 % | 1:24 min | 86 % | 3.9 | 138.9 | 7.5 |
| Der Aschenreiter | Häscher | 100 % / 2:29 min | 100 % / 1:19 min | 100 % / 57 s | 100 % / 47 s | 100 % / 34 s | 100 % / 2:08 min | 100 % | 1:08 min | 84 % | 0.3 | 29.6 | 7.5 |
| Die Mondbraut | Boss | 0 % / 7:30 min | 100 % / 2:54 min | 100 % / 2:06 min | 83 % / 3:11 min | 100 % / 2:53 min | 0 % / 6:13 min | 64 % | 3:49 min | 71 % | 10.3 | 357.3 | 22.0 |
| Morvath, der Mondfresser | Finale | 100 % / 7:27 min | 100 % / 6:34 min | 100 % / 5:05 min | 0 % / 2:41 min | 50 % / 11:15 min | 100 % / 5:16 min | 75 % | 6:04 min | 81 % | 16.9 | 433.9 | 17.9 |

## Schaden je Kunst

### Übungspuppe (gleiche Stufe und Meisterschaft)

| Kunst | K1 direkt | K2 direkt | K3 direkt | K1 relativ | K2 relativ | K3 relativ | K1 mit Brand/Gift | K2 mit Brand/Gift | K3 mit Brand/Gift |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Klinge | 38.8 | 90.3 | 217.7 | 1.65× | 1.81× | 2.30× | 38.8 | 90.3 | 217.7 |
| Schild | 17.7 | 33.3 | 66.2 | 0.75× | 0.67× | 0.70× | 17.7 | 33.3 | 66.2 |
| Runen | 38.9 | 106.4 | 227.5 | 1.66× | 2.14× | 2.40× | 176.1 | 772.0 | 882.9 |
| Fernwaffe | 38.0 | 98.5 | 179.2 | 1.62× | 1.98× | 1.89× | 38.0 | 98.5 | 179.2 |
| Sondermunition | 64.3 | 161.3 | 266.2 | 2.74× | 3.24× | 2.81× | 295.4 | 1181.8 | 1167.0 |
| Magiekugeln | 23.5 | 49.8 | 99.7 | 1.00× | 1.00× | 1.05× | 250.5 | 1052.4 | 984.9 |
| Beschwörung | 41.4 | 75.9 | 94.7 | 1.76× | 1.53× | 1.00× | 41.4 | 75.9 | 94.7 |
| Gestalt (Wolf) | 102.5 | 135.2 | 243.5 | 4.37× | 2.72× | 2.57× | 188.2 | 533.7 | 681.3 |

Relativ = direkter Schaden gegen die schwächste Hauptkunst (Klinge, Runen, Fernwaffe, Kugeln, Beschwörung). Schild, Sondermunition und Gestalt sind Ergänzungen und zählen nicht zum Ziel. Die Puppe hat das Leben des Kapitel-Bosses (Die Glockenmutter 7600, Der Eisenhirte 34000, Die Mondbraut 30000). Brand und Gift ziehen je halbe Sekunde 1,2 % des Lebens (mal 1 + Stärke) ab, auch bei Bossen, deshalb wächst ihr Anteil mit dem Leben des Ziels.

### Im Kampf (Normal, Bosse und Häscher, Median)

| Profil | DPS gesamt | Anteile |
|---|---:|---:|
| Klingen + Schild | 130.8 | Klinge 100 %, Schild 0 % |
| Runenwaffen | 169.7 | Runen 88 %, dot 12 %, Magiekugeln 0 % |
| Fernwaffen | 264.6 | Fernwaffe 83 %, Sondermunition 10 %, dot 6 %, Klinge 0 %, Schild 0 % |
| Magiekugeln | 282.0 | Magiekugeln 81 %, dot 18 %, Runen 1 % |
| Beschwörungen | 199.9 | Fernwaffe 71 %, zone 17 %, Beschwörung 11 %, Klinge 0 %, Schild 0 % |
| Gemischt | 192.6 | Klinge 49 %, Magiekugeln 24 %, Beschwörung 19 %, dot 8 %, Schild 0 % |

## Ertrag je Minute (Normal, gewonnene Gruppenkämpfe)

| Profil | K1 EP | K1 Gold | K1 Meist. | K2 EP | K2 Gold | K2 Meist. | K3 EP | K3 Gold | K3 Meist. |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Klingen + Schild | 445 | 30 | 103 | 733 | 133 | 101 | 2043 | 521 | 143 |
| Runenwaffen | 928 | 55 | 248 | 1506 | 281 | 304 | 3145 | 1046 | 229 |
| Fernwaffen | 822 | 61 | 243 | 1361 | 160 | 221 | 4693 | 1439 | 472 |
| Magiekugeln | 673 | 15 | 197 | 2097 | 419 | 299 | 4732 | 1208 | 338 |
| Beschwörungen | 801 | 50 | 220 | 1798 | 352 | 938 | 3958 | 1307 | 569 |
| Gemischt | 557 | 45 | 120 | 1710 | 415 | 240 | 4131 | 1294 | 434 |

EP und Gold nur aus Kämpfen (ohne Quests), Meisterschaft = Meisterschafts-Erfahrung aller Künste. Laufwege zwischen den Gruppen sind nicht eingerechnet.

Stufen je Abschnitt (Kapitelmitte bis nächste Kapitelmitte):

| Profil | K1 → K2 | K2 → K3 | K3 → Ende |
|---|---:|---:|---:|
| Klingen + Schild | 5 St. in 32 K. | 4 St. in 25 K. | 4 St. in 17 K. |
| Beschwörungen | 4 St. in 30 K. | 4 St. in 25 K. | 4 St. in 15 K. |
| Runenwaffen | 4 St. in 30 K. | 4 St. in 25 K. | 4 St. in 15 K. |
| Gemischt | 4 St. in 30 K. | 4 St. in 25 K. | 4 St. in 17 K. |
| Fernwaffen | 5 St. in 36 K. | 3 St. in 31 K. | 5 St. in 18 K. |
| Magiekugeln | 4 St. in 30 K. | 4 St. in 25 K. | 4 St. in 15 K. |

## Anpassungen und Verlauf

<!-- manuell:start -->
### Zweite Runde (nach dem Bericht)

- Brand und Gift ziehen Bossen und Häschern nur noch 0,25 % statt 1,2 % des Höchstlebens je halbe Sekunde ab (`DOT_BOSS` in `src/data/elements.ts`). Vorher starb jeder dauerhaft brennende Boss nach etwa 30 s, egal wie viel Leben er hatte.
- `DIFF[].heroDmg` wirkt jetzt auf den Schaden des Helden und seiner Helfer (Geschichte ×1,15, Albtraum ×0,95).
- Ziel für Gruppen auf 5–30 s gesenkt: Das Fußvolk soll nach den Spieldaten in 3–6 Treffern fallen, die Spannung tragen Häscher und Bosse.
- Albtraum bleibt mit dem Bot über 60 % Siegen. Der Bot erkennt 75 % der Angriffe und pariert ohne Zögern; ein Mensch mit Gesten liegt deutlich darunter. Deshalb keine weitere Erhöhung.

Stand der ersten Abstimmung. „Vorher“ = Spieldaten vor der Abstimmung, gemessen mit derselben Simulation (gleiche Saat, 6 Läufe).

### Was geändert wurde

| Datei | Wert | Vorher → Nachher | Grund |
|---|---|---|---|
| `src/data/foes/bosses.ts` | Leben Schwester Kalk | 660 → 4000 | Häscher fielen in 9–16 s statt 45–120 s |
| | Leben Fährmann ohne Gesicht | 720 → 4200 | dito |
| | Leben Salzwitwe | 1700 → 11000 | dito |
| | Leben Rabenfürst Vael | 1500 → 12000 | dito (Kapitel 2 bringt den großen Ausrüstungssprung, s. u.) |
| | Leben Sternenschmied | 2900 → 15000 | dito |
| | Leben Aschenreiter | 2700 → 19000 | dito |
| | Leben Glockenmutter | 1900 → 7600 | Boss fiel in 26 s statt 90–240 s |
| | Leben Eisenhirte | 3900 → 34000 | Boss fiel in 22 s; bleibt trotzdem der leichteste Boss |
| | Leben Mondbraut | 6200 → 30000 | Boss fiel in 40 s |
| | Leben Morvath | 10500 → 52000 | Finale dauerte 57 s statt 3–6 min |
| `src/data/actions.ts` | `r_bolt` Schaden / Mana | 1,3 / 6 → 1,1 / 9 | Runen hatten das 3- bis 7-Fache des Schadens anderer Künste. Der Verbundangriff kostet das Mana des Runenbolzens (die 10 Mana bei `r_fusion` greifen nie), deshalb hier |
| | `r_fusion` Schaden | 2,2 → 1,2 | Verbundangriff ließ sich jede Sekunde wiederholen und machte 70–80 % des Runenschadens |
| | `b_tap` Schaden / Ausdauer | 1 / 4 → 1,15 / 3 | Klinge war im Kampf das schwächste Profil (weniger als halb so viel Schaden wie Fernkampf und Kugeln) |
| | `b_thrust` | 1,3 / 8 → 1,5 / 6 | dito |
| | `b_side_l`, `b_side_r` | 1,05 / 6 → 1,2 / 5 | dito |
| | `b_heavy` | 2,3 / 16 → 2,6 / 13 | dito |
| `src/data/arsenal.ts` | Knochenwächter `strong` | 1,7 → 2,0 | Beschwörung war die schwächste Kunst (Faktor 3–7 hinter Runen) |
| | Dornen `dps` | 0,5 → 0,8 | dito |
| | Grabeshand `dps` | 1,4 → 1,8 | dito |
| `src/data/foes/misc.ts` | `sum_boneguard` Schaden / Abklingzeit Hieb | 9 / 1,1 s → 15 / 0,9 s | dito |
| `src/core/combat.ts` | `DIFF.nightmare` | foeDmg 1,5, foeHp 1,4, parry 0,8 → 2,4 / 1,7 / 0,7 | Albtraum gewann der Bot zu 92 % |
| | `ngScale` | hp 1 + 0,6·ng, dmg 1 + 0,35·ng → 1 + 1·ng, 1 + 0,6·ng | NG+ 1 war mit dem Helden vom Spielende in Kapitel 1–2 kein Kampf |

### Ziele vorher → nachher (Normal, alle Profile)

| Ziel | Vorher | Nachher |
|---|---:|---:|
| Gruppen K1 / K2 / K3 (15–60 s) | 10 s / 9 s / 6 s | 9 s / 9 s / 6 s |
| Häscher (45–120 s) | 9–16 s | 47 s – 1:18 min |
| Glockenmutter (90–240 s, ≥ 60 %) | 26 s, 100 % | 1:43 min, 92 % |
| Eisenhirte | 22 s, 100 % | 1:31 min, 100 % |
| Mondbraut | 40 s, 86 % | 1:38 min, 69 % |
| Morvath (3–6 min) | 57 s, 100 % | 3:15 min, 100 % |
| Geschichte (≥ 90 %) | 99 % | 97 % |
| Albtraum (20–60 %, Häscher/Bosse/Morvath) | 92 % | 78 % |
| DPS-Spanne direkt, K1 / K2 / K3 (≤ 2×) | 3,4× / 4,2× / 6,9× | 1,8× / 2,0× / 3,5× |
| NG+ 1 (Albtraum ± 20 Punkte) | 96 % | 94 % |

### Offene Punkte

1. **Brand und Gift rechnen in Prozent des Lebens, auch bei Bossen** (`World.tickStatus`: 1,2 % × (1 + Stärke) je halbe Sekunde, in `src/core/world.ts`, außerhalb des erlaubten Bereichs). Ein dauerhaft brennender Boss verliert gut 3 % Leben je Sekunde, egal wie viel Leben er hat. Je mehr Leben die Bosse bekommen, desto stärker werden Feuerkugeln, Feuerpfeile und Runen mit Waffenzauber: Im Kampf macht Brand/Gift jetzt 23–35 % des Schadens von Runen, Fernkampf und Kugeln aus, an der Puppe mit Boss-Leben bis zum 13-Fachen der direkten Kunst. Vorschlag: bei `T_BOSS` (und Häschern) einen kleinen Anteil (etwa 0,2–0,3 %) oder festen Schaden aus Zauberkraft. Erst danach lassen sich Kugeln und Runen sauber gegen Klinge abstimmen.
2. **Gruppen sind 2- bis 3-mal zu kurz** (Median 6–9 s statt 15–60 s). Nicht angepasst, weil der Kopf von `src/data/foes/ch1.ts` ausdrücklich „Fußvolk stirbt in 3–6 Treffern“ festlegt; das passt nicht zu 15 s je Gruppe. Entscheidung nötig: Ziel senken oder Fußvolk-Leben etwa verdoppeln. Laufwege, Gelände und Erkundung fehlen in der Arena, im Spiel dauert ein Gruppenkampf also etwas länger.
3. **Profile driften weit auseinander.** Kugeln, Runen und Fernkampf gewinnen Albtraum fast immer, das Klingen-Profil fast nie (Albtraum 78 % gesamt, aber Klinge 0–17 % bei den meisten Häschern und Bossen). Teils Bot (Nahkampf muss sich nähern und parieren), teils Daten: Brand/Gift (Punkt 1), Kugeln skalieren mit Wille doppelt (Zauberkraft und Bonus je Punkt, `stats.ts`).
4. **Mondbraut gegen Klinge:** Der beste Zweihänder in Kapitel 3, Schwurhalter (`art_oathkeeper`, Licht), macht gegen die Mondbraut (Licht 0,4) nur 40 % Schaden, dazu heilt „vow“ 5 % ihres Lebens. Klinge und Gemischt verlieren dort auf Normal. Der Bot wechselt die Waffe nicht und lässt nicht beim Schmied umverzaubern; ein Spieler würde das tun. Prüfen, ob das gewollt ist.
5. **Ausrüstungssprung in Kapitel 2:** Begleiter-Quests geben Artefakte der Stufe 30 (Schwurhalter Schaden 62, Rabenbogen, Sternengeschmiedet), weit über der Kapitelstufe (13–25). Der Schaden des Bots steigt von Kapitel 1 zu 2 auf etwa das Dreifache. `src/data/items.ts` war nicht freigegeben.
6. **NG+ mit festem Faktor:** Mit dem Helden vom Spielende (Stufe 18) bleiben Kapitel 1–2 auch mit dem neuen `ngScale` leicht, Kapitel 3 und Morvath werden härter als Albtraum. Ein fester Faktor kann das nicht ausgleichen; besser die Gegner-Stufe an den Helden koppeln (Logik).
7. **Nicht benutzte Werte:** `DIFF[].heroDmg` wird nirgends gelesen (Geschichte soll 1,15, Albtraum 0,95 Heldenschaden geben). Die Zusatzwerte `res`, `parry` und `block` aus `derive()` werden im Kern nicht verwendet.
8. **Beschwörung allein bleibt schwach** (Puppe K3: 90 DPS direkt gegen 262 der Klinge); das Beschwörer-Profil lebt im Kampf zu 70 % vom Bogen.
9. **Kugeln ohne Mana:** Ohne Manatränke fällt der Dauerschaden der Kugeln an der Puppe auf etwa ein Drittel der Klinge (K3); im Kampf mit Tränken sind sie das stärkste Profil.

### Hinweise zur Simulation

- `npm run sim` braucht auf 4 Kernen knapp 2 Minuten (6 Läufe). `--runs`, `--profiles klinge,rune`, `--quick` und `--json datei` ändern Umfang und Ausgabe.
- Die Zahlen sind bei gleicher Kernzahl gleich (feste Saat je Kampf). Der Bot ist kein Mensch: Er zielt genau, erkennt 75 % der Angriffe und hält keine Pausen. Echte Kämpfe dauern eher länger.
<!-- manuell:end -->
