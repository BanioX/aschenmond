<!-- Automatisch erzeugt mit npm run docs (scripts/design-doc.ts) – nicht von Hand bearbeiten -->

# Aschenmond – Design-Dokument

Alle Zahlen stammen aus `src/data` und `src/core`. Wer Werte ändern will, ändert die Daten und erzeugt dieses Dokument neu.
Schaden von Aktionen ist ein Faktor auf den Waffenschaden (Klinge, Runenwaffe, Bogen) bzw. auf den Zauberschaden (Kugeln, Beschwörungen). Zeiten in Sekunden, Strecken in Metern.

**Inhalt:** [Kampfkünste](#kampfkünste) · [Kombos](#kombos) · [Meisterschaft](#meisterschaft) · [Arsenal](#arsenal) · [Elemente](#elemente) · [Zustände und Reaktionen](#zustände-und-reaktionen) · [Held](#held) · [Schwierigkeit und Neues Spiel+](#schwierigkeit-und-neues-spiel) · [Gegner](#gegner) · [Gegenstände](#gegenstände) · [Beute](#beute) · [Läden](#läden) · [Schmied](#schmied) · [Mond](#mond)

## Kampfkünste

Treffer bei, Abbruch ab und unverwundbar sind Anteile der Dauer (0–1). Abbruch ab: ab hier lässt sich die Aktion durch eine neue abbrechen.

### Klingen (`blade`)

Inneres Feld. Linke Hälfte: Block · Parade, rechte Hälfte: Hieb.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Parade | `b_parry` |   |   | 0,32 |   | 0,9 | 3 |   |   |   |   |   |   |   |   |   | parry |
| Ausweichschritt | `b_step` |   |   | 0,36 |   | 0,7 | 10 |   |   |   | 1,6 |   |   |   | 0,05–0,6 |   | dodge |
| Konter | `b_counter` | 1,9 | 1 | 0,5 | 0,45 | 0,75 | 6 |   | 2 | 70° | 0,7 | 0,5 | 1 | 0,1 |   |   | counter |
| Hieb | `b_tap` | 1 | 1 | 0,36 | 0,5 | 0,62 | 4 |   | 1,55 | 110° |   |   | 0,3 | 0,05 |   |   |   |
| Ausfall | `b_thrust` | 1,3 | 1 | 0,48 | 0,55 | 0,7 | 8 |   | 2 | 50° | 1,1 |   | 0,6 | 0,06 |   |   |   |
| Drehschlag | `b_spin` | 0,85 | 2 | 0,6 | 0,55/0,78 | 0,8 | 9 |   | 1,7 | 200° |   |   | 0,5 | 0,05 |   |   |   |
| Seitenhieb links | `b_side_l` | 1,05 | 1 | 0,44 | 0,58 | 0,72 | 6 |   | 1,7 | 130° | 0,25 |   | 0,5 | 0,05 |   |   |   |
| Seitenhieb rechts | `b_side_r` | 1,05 | 1 | 0,44 | 0,58 | 0,72 | 6 |   | 1,7 | 130° | 0,25 |   | 0,5 | 0,05 |   |   |   |
| Schwerer Hieb | `b_heavy` | 2,3 | 1 | 0,7 | 0,62 | 0,85 | 16 |   | 2 | 100° | 0,5 | 0,8 | 1,4 | 0,12 |   |   | heavy |
| Kreuzschnitt | `b_cross` | 1,6 | 2 | 0,55 | 0,45/0,65 | 0,8 | 10 |   | 2 | 140° | 0,4 | 0,6 | 1 | 0,1 |   |   | combo |
| Wirbelklinge | `b_whirl` | 0,8 | 4 | 0,8 | 0,3/0,5/0,7/0,9 | 0,9 | 14 |   | 2,1 | 360° |   |   | 0,8 | 0,04 |   |   | combo |
| Sturmlauf | `b_rush` | 1,4 | 2 | 0,5 | 0,4/0,6 | 0,75 | 12 |   | 2,2 | 60° | 3,2 |   | 1,2 | 0,08 | 0–0,5 |   | combo |
| Richtstreich | `b_execute` | 4 | 1 | 0,8 | 0,62 | 0,9 | 18 |   | 2 | 70° | 0,6 | 1,2 | 2 | 0,18 |   |   | combo heavy |

### Schilde (`shield`)

Äußeres Feld. Linke Hälfte: Deckung, rechte Hälfte: Stoß.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Parade | `b_parry` |   |   | 0,32 |   | 0,9 | 3 |   |   |   |   |   |   |   |   |   | parry |
| Ausweichschritt | `b_step` |   |   | 0,36 |   | 0,7 | 10 |   |   |   | 1,6 |   |   |   | 0,05–0,6 |   | dodge |
| Schildschlag | `s_slam` | 1,2 | 1 | 0,7 | 0,68 | 0,85 | 16 |   | 3 | 360° |   | 1 | 2,5 | 0,1 |   |   | bash heavy |
| Schildstoß | `s_bash` | 0,6 | 1 | 0,4 | 0,45 | 0,7 | 7 |   | 1,4 | 90° | 0,4 | 0,5 | 1,4 | 0,07 |   |   | bash |
| Ansturm | `s_rush` | 0,8 | 2 | 0,55 | 0,35/0,6 | 0,8 | 14 |   | 1,5 | 100° | 3 | 0,8 | 2,2 | 0,08 | 0,1–0,5 |   | bash |
| Schilddrehung | `s_turn` | 0,5 | 1 | 0,55 | 0,6 | 0,8 | 10 |   | 1,7 | 360° |   | 0,4 | 2 |   |   |   | bash |
| Schildschwung links | `s_sweep_l` | 0,55 | 1 | 0,42 | 0,55 | 0,7 | 7 |   | 1,5 | 140° |   | 0,3 | 1,6 |   |   |   | bash |
| Schildschwung rechts | `s_sweep_r` | 0,55 | 1 | 0,42 | 0,55 | 0,7 | 7 |   | 1,5 | 140° |   | 0,3 | 1,6 |   |   |   | bash |
| Bollwerk | `s_bulwark` |   |   | 2,2 |   | 1 | 12 |   |   |   |   |   |   |   |   |   | combo bulwark |

### Runenwaffen (`rune`)

Inneres Feld. Linke Hälfte: Verzaubern, rechte Hälfte: Runenwaffe.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Verzaubern | `r_enchant` |   |   | 0,5 |   | 0,8 |   | 12 |   |   |   |   |   |   |   |   | enchant |
| Runenstoß | `r_burst` | 1,6 | 1 | 0,6 | 0,68 | 0,85 |   | 8 | 3,2 | 360° |   |   | 1,6 |   |   |   | rune burst |
| Runenhieb | `r_tap` | 0,95 | 1 | 0,4 | 0,5 | 0,65 | 4 |   | 1,9 | 110° |   |   | 0,3 | 0,05 |   |   | rune |
| Runenstich | `r_thrust` | 1,2 | 1 | 0,5 | 0,55 | 0,72 | 8 |   | 2,4 | 45° | 1 |   | 0,6 | 0,06 |   |   | rune |
| Runendrehung | `r_spin` | 1 | 1 | 0,62 | 0,6 | 0,8 | 9 |   | 2,1 | 220° |   |   | 0,7 |   |   |   | rune |
| Runenschwung links | `r_side_l` | 1 | 1 | 0,46 | 0,58 | 0,72 | 6 |   | 2,1 | 140° |   |   | 0,6 |   |   |   | rune |
| Runenschwung rechts | `r_side_r` | 1 | 1 | 0,46 | 0,58 | 0,72 | 6 |   | 2,1 | 140° |   |   | 0,6 |   |   |   | rune |
| Runenblitz | `r_bolt` | 1,3 |   | 0,45 | 0,5 | 0,7 |   | 6 |   |   |   |   |   |   |   | 1× 13 m/s, 11 m, durchschlägt 1 | rune spell |
| Runenlanze | `r_lance` | 1,4 |   | 0,55 | 0,5 | 0,75 |   | 14 |   |   |   |   |   |   |   | 3× 16 m/s, 13 m, durchschlägt alle, Streuung 18° | rune spell combo |

### Verwandlungen (`form`)

Äußeres Feld. Linke Hälfte: Gabe, rechte Hälfte: Angriff.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Anspringen | `w_pounce` | 2,2 | 1 | 0,6 | 0,7 | 0,85 |   |   | 1,9 | 360° | 4,5 | 0,6 | 1,2 | 0,1 | 0,1–0,65 |   | heavy |
| Windstoß | `c_gust` | 0,4 | 1 | 0,5 | 0,5 | 0,8 |   | 6 | 3,2 | 360° |   |   | 3 |   |   |   |   |
| Erdbeben | `g_quake` | 2,4 | 1 | 0,9 | 0,62 | 0,9 |   |   | 4 | 360° |   | 1,2 | 2,5 | 0,16 |   |   | heavy |
| Seelennova | `m_nova` | 1,8 | 1 | 0,7 | 0,6 | 0,85 |   | 10 | 3,5 | 360° |   |   |   | 0,08 |   |   | Schatten, drain |

### Fernwaffen (`ranged`)

Inneres Feld. Linke Hälfte: Rolle, rechte Hälfte: Schuss.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Rolle mit Schuss | `f_roll` | 0,8 |   | 0,5 | 0,75 | 0,85 | 12 |   |   |   | 2,2 |   |   |   | 0,05–0,6 | 1× 20 m/s, 12 m | dodge auto |
| Voll gespannt | `f_full` | 2,2 |   | 0,42 | 0,15 | 0,6 | 6 |   |   |   |   |   |   |   |   | 1× 28 m/s, 18 m, durchschlägt 2 | charged |
| Gezielter Schuss | `f_aimed` | 1 |   | 0,38 | 0,2 | 0,6 | 2 |   |   |   |   |   |   |   |   | 1× 20 m/s, 13 m | auto |
| Schuss | `f_shot` | 1 |   | 0,4 | 0,25 | 0,6 | 2 |   |   |   |   |   |   |   |   | 1× 20 m/s, 13 m |   |
| Fächerschuss | `f_fan` | 0,8 |   | 0,45 | 0,25 | 0,7 | 8 |   |   |   |   |   |   |   |   | 5× 20 m/s, 11 m, Streuung 50° | combo |
| Durchschuss | `f_pierce` | 2,4 |   | 0,5 | 0,3 | 0,7 | 10 |   |   |   |   |   |   |   |   | 1× 32 m/s, 20 m, durchschlägt alle | combo |

### Geschossarten (`ammo`)

Äußeres Feld. Linke Hälfte: Rolle, rechte Hälfte: Schuss.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Rolle mit Sonderpfeil | `g_roll` | 1 |   | 0,5 | 0,75 | 0,85 | 12 |   |   |   | 2,2 |   |   |   | 0,05–0,6 | 1× 20 m/s, 12 m | ammo dodge auto |
| Salve | `g_volley` | 1,4 |   | 0,55 | 0,2 | 0,75 | 8 |   |   |   |   |   |   |   |   | 3× 24 m/s, 16 m, Streuung 14° | ammo charged |
| Gezielter Sonderpfeil | `g_aimed` | 1,1 |   | 0,4 | 0,2 | 0,6 | 2 |   |   |   |   |   |   |   |   | 1× 20 m/s, 13 m | ammo auto |
| Sonderpfeil | `g_shot` | 1,1 |   | 0,42 | 0,25 | 0,6 | 2 |   |   |   |   |   |   |   |   | 1× 20 m/s, 13 m | ammo |
| Pfeilregen | `g_rain` | 1 |   | 0,6 | 0,45 | 0,8 | 12 |   |   |   |   |   |   |   |   | 7× 9 m/s, 7 m, Bogenwurf, Streuung 360° | ammo combo |

### Magiekugeln (`orb`)

Inneres Feld. Linke Hälfte: Werfen, rechte Hälfte: Auf dich.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Kugel werfen | `o_fire` |   |   | 0,42 | 0,5 | 0,7 |   |   |   |   |   |   |   |   |   |   | orb spell |
| Kugel auf dich | `o_self` |   |   | 0,5 | 0,5 | 0,75 |   |   |   |   |   |   |   |   |   |   | orb self |
| Schritt mit Kugel | `o_step` |   |   | 0,4 | 0,3 | 0,75 | 8 |   |   |   | 1,8 |   |   |   | 0,05–0,55 |   | orb self dodge |

### Beschwörungen (`summon`)

Äußeres Feld. Linke Hälfte: Rufen, rechte Hälfte: Rufen.

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Rufen | `z_cast` |   |   | 0,6 | 0,68 | 0,8 |   |   |   |   |   |   |   |   |   |   | summon |

### Gestalten (eigene Aktionen)

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Biss | `w_bite` | 0,9 | 1 | 0,3 | 0,5 | 0,6 |   |   | 1,5 | 90° | 0,4 |   | 0,3 | 0,04 |   |   | Blutet 3 s (30 %) |
| Sprung | `w_lunge` | 1,15 | 1 | 0,38 | 0,55 | 0,65 |   |   | 1,6 | 80° | 2 |   | 0,6 | 0,05 |   |   |   |
| Heulen | `w_howl` |   | 1 | 0,6 | 0,5 | 0,85 |   | 8 | 5 | 360° |   | 0,3 |   |   |   |   | Geschwächt 6 s |
| Hetzen | `w_dash` |   |   | 0,3 |   | 0,7 |   |   |   |   | 3 |   |   |   | 0–0,8 |   | dodge |
| Hacken | `c_peck` | 0,7 | 1 | 0,32 | 0,5 | 0,6 |   |   | 1,4 | 80° | 0,5 |   |   |   |   |   | Geblendet 2 s (25 %) |
| Federwurf | `c_feathers` | 0,6 |   | 0,42 | 0,5 | 0,65 |   | 3 |   |   |   |   |   |   |   | 3× 16 m/s, 9 m, Streuung 24° |   |
| Sturzflug | `c_dive` | 2 | 1 | 0,75 | 0,75 | 0,9 |   |   | 2,4 | 360° | 5 | 0,7 | 1,6 | 0,1 | 0–0,7 |   | heavy |
| Gleiten | `c_glide` |   |   | 0,4 |   | 0,7 |   |   |   |   | 4 |   |   |   | 0–0,8 |   | dodge |
| Faustschlag | `g_punch` | 1,5 | 1 | 0,55 | 0,55 | 0,75 |   |   | 1,9 | 90° |   | 0,5 | 1,5 | 0,09 |   |   |   |
| Hammerschlag | `g_slam` | 1,7 | 1 | 0,7 | 0,6 | 0,85 |   |   | 2,4 | 140° |   | 0,6 | 1,6 | 0,1 |   |   | heavy |
| Steinhaut | `g_skin` |   |   | 0,5 |   | 0,8 |   | 8 |   |   |   |   |   |   |   |   | Steinhaut 3 s |
| Felswurf | `g_rock` | 1,6 |   | 0,6 | 0,55 | 0,8 |   | 5 |   |   |   |   |   |   |   | 1× 12 m/s, 10 m, Explosion 1,4 m | Erde |
| Geisterhand | `m_touch` | 0,8 | 1 | 0,34 | 0,5 | 0,6 |   |   | 1,5 | 100° | 0,5 |   |   |   |   |   | drain |
| Zerreißen | `m_rend` | 1,1 | 1 | 0,42 | 0,55 | 0,65 |   |   | 1,8 | 120° | 1,5 |   |   |   |   |   | drain |
| Entrücken | `m_phase` |   |   | 0,4 |   | 0,75 |   | 6 |   |   |   |   |   |   | 0–1 |   | Bannschutz 1,2 s |
| Entgleiten | `m_blink` |   |   | 0,25 |   | 0,7 |   |   |   |   | 4,5 |   |   |   | 0–1 |   | dodge |

### Weitere Aktionen

| Aktion | id | Schaden | Treffer | Dauer | Treffer bei | Abbruch ab | Ausdauer | Mana | Reichweite | Bogen | Schritt | Taumeln | Rückstoß | Trefferstopp | unverwundbar | Geschoss | Besonderes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| Runenverbund | `r_fusion` | 2,2 | 1 | 0,6 | 0,55 | 0,85 |   | 10 | 2,6 | 360° |   | 0,8 | 1,8 | 0,14 |   |   | Fläche 2,6 m, rune fusion |
| Ausweichen | `dodge` |   |   | 0,42 |   | 0,75 | 14 |   |   |   | 2,2 |   |   |   | 0,05–0,65 |   | dodge |
| Trank | `potion` |   |   | 0,5 |   | 0,8 |   |   |   |   |   |   |   |   |   |   |   |
| Verwandeln | `transform` |   |   | 0,55 |   | 0,95 |   |   |   |   |   |   |   |   | 0–1 |   | transform |

## Kombos

Höchster Abstand zwischen zwei Gesten: 650 ms (ComboTracker). Folge: U/D/L/R = Wischen, T = Tippen, H = Halten.

| Kombo | id | Kunst | Folge | Meisterschaft | Aktion | Gestalt |
|---|---|---|---|---|---:|---|
| Kreuzschnitt | `cross` | Klingen | U L R | 2 | `b_cross` |   |
| Wirbelklinge | `whirl` | Klingen | D D | 3 | `b_whirl` |   |
| Sturmlauf | `rush` | Klingen | U U U | 5 | `b_rush` |   |
| Richtstreich | `execute` | Klingen | L R H | 7 | `b_execute` |   |
| Bollwerk | `bulwark` | Schilde | U D | 3 | `s_bulwark` |   |
| Runenlanze | `lance` | Runenwaffen | U T U | 3 | `r_lance` |   |
| Fächerschuss | `fan` | Fernwaffen | L R | 2 | `f_fan` |   |
| Durchschuss | `pierce` | Fernwaffen | U U | 4 | `f_pierce` |   |
| Pfeilregen | `rain` | Geschossarten | D U | 3 | `g_rain` |   |
| Blutrausch | `frenzy` | Verwandlungen | T T U | 3 | `w_pounce` | Schattenwolf |
| Federsturm | `storm` | Verwandlungen | L R | 3 | `c_gust` | Aschenkrähe |
| Beben | `tremor` | Verwandlungen | D D | 3 | `g_quake` | Steinwächter |
| Seelenmahl | `feast` | Verwandlungen | U D | 3 | `m_nova` | Mondgeist |
| Zwillingskugel | `twin` | Magiekugeln | T T T | 4 | `o_twin` |   |
| Echo-Ruf | `echo` | Beschwörungen | T T | 4 | `z_echo` |   |

## Meisterschaft

Stufen 0–10, Erfahrung je Stufe `round(60 · l^1,55)`. Je Stufe +4 % Schaden und −2 % Kosten in der Kunst.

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

| Kunst | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Klingen |   | Kombo Kreuzschnitt | Kombo Wirbelklinge | Weite Parade | Kombo Sturmlauf | Schnelles Ausholen | Kombo Richtstreich | Blutender Konter |   | Klingenmeister |
| Schilde |   | Fester Stand | Kombo Bollwerk |   | Rückwurf |   |   | Betäubender Stoß |   | Aegis |
| Runenwaffen |   | Lange Glut | Kombo Runenlanze |   | Weiter Verbund |   |   | Runenecho |   | Runenmeister |
| Verwandlungen | Schattenwolf | Leichte Wandlung | Kombo Blutrausch<br>Kombo Federsturm<br>Kombo Beben<br>Kombo Seelenmahl<br>Aschenkrähe |   | Wilde Hast<br>Steinwächter |   | Mondgeist | Tierblut |   | Meister der Gestalten |
| Fernwaffen |   | Kombo Fächerschuss | Schnelle Sehne | Kombo Durchschuss | Kopfschuss |   |   | Zwillingspfeil |   | Adlerauge |
| Geschossarten |   | Sparsam | Kombo Pfeilregen |   | Große Glut |   |   | Volle Köcher |   | Meister der Geschosse |
| Magiekugeln |   | Rasches Sammeln |   | Kombo Zwillingskugel | Manasparer |   | Überladung |   |   | Erzmagier |
| Beschwörungen | Knochenwächter<br>Irrlicht | Langer Ruf<br>Bannkreis | Dornenranke | Kombo Echo-Ruf | Doppelruf<br>Spiegelbild |   | Grabeshand | Starker Ruf |   | Meister der Beschwörung |

## Arsenal

### Gestalten

| Gestalt | id | Mana | Mana/s | Tempo | Rüstung | fliegt | geisterhaft | Meisterschaft |
|---|---|---:|---:|---:|---:|---|---|---:|
| Schattenwolf | `wolf` | 12 | 2,2 | ×1,55 | 0 |   |   | 1 |
| Aschenkrähe | `crow` | 14 | 2,6 | ×1,3 | −20 % | ja |   | 3 |
| Steinwächter | `golem` | 18 | 2,8 | ×0,72 | +60 % |   |   | 5 |
| Mondgeist | `spirit` | 16 | 3 | ×1,15 | 0 |   | ja | 7 |

### Beschwörungen

| Beschwörung | id | Mana | Dauer | stark × | Verbündeter | Leben | Schaden | Rüstung | Fläche | Meisterschaft |
|---|---|---:|---:|---:|---|---:|---:|---:|---|---:|
| Knochenwächter | `boneguard` | 20 | 20 s | 1,7 | `sum_boneguard` | 90 | 9 | 15 |   | 1 |
| Irrlicht | `wisp` | 16 | 18 s | 1,6 | `sum_wisp` | 35 | 7 | 0 |   | 1 |
| Bannkreis | `ward` | 18 | 10 s | 1,5 |   |   |   |   | r 2,8 m, 10 s, 0,3/s, langsam 40 %, Heilung 1,5 %/s | 2 |
| Dornenranke | `thorns` | 16 | 8 s | 1,6 |   |   |   |   | r 2,4 m, 8 s, 0,5/s, Gefesselt | 3 |
| Spiegelbild | `mirror` | 14 | 10 s | 1,6 | `sum_mirror` | 70 | 0 | 0 |   | 5 |
| Grabeshand | `gravehand` | 22 | 3 s | 1,7 |   |   |   |   | r 1,6 m, 3 s, 1,4/s, Zug 2, Gefesselt | 7 |

### Pfeilsorten

| Pfeil | id | Faktor | Element | Zustand | Explosion | Netz | Preis je Pfeil | Bündel | Herstellung |
|---|---|---:|---|---|---:|---|---:|---:|---|
| Feuer | `fire` | 1,1 | Feuer | Brennt 3 s | 1,6 m |   | 4 | 40 | 1× Glutkern + 5 Gold → 10 |
| Netz | `net` | 0,4 |   | Gefesselt 2,5 s |   | ja | 3 | 30 | 1× Tierhaut + 5 Gold → 10 |
| Splitter | `splinter` | 0,7 |   |   |   |   | 3 | 30 | 1× Knochensplitter + 5 Gold → 10 |
| Silber | `silver` | 1,4 |   |   |   |   | 7 | 70 | 1× Silberbarren + 5 Gold → 10 |
| Frost | `frost` | 1 | Eis | Unterkühlt 3 s |   |   | 4 | 40 | 1× Frostsalz + 5 Gold → 10 |
| Gift | `venom` | 0,9 | Gift | Vergiftet 5 s |   |   | 4 | 40 | 1× Giftdrüse + 5 Gold → 10 |
| Donner | `thunder` | 1 | Blitz | Geschockt 2 s |   |   | 5 | 50 | 1× Sturmglas + 5 Gold → 10 |

Silberpfeile gegen Bestien und Untote: ×1,8.

### Schildarten

| Art | id | Parade-Fenster | Block | Bogen | Magie | Rückwurf | Tempo beim Blocken | Ausdauer beim Blocken |
|---|---|---:|---:|---:|---:|---|---:|---:|
| Faustschild | `buckler` | 0,24 s | 60 % | 120° | 30 % |   | ×0,75 | ×1 |
| Turmschild | `tower` | 0,12 s | 95 % | 150° | 50 % |   | ×0,45 | ×0,6 |
| Bannschild | `ward` | 0,17 s | 55 % | 130° | 100 % | ja | ×0,65 | ×0,9 |
| Klinge (ohne Schild) | `buckler` | 0,16 s | 45 % | 110° | 0 % |   | ×0,6 | ×1,3 |

## Elemente

Ladestufen der Kugeln ab 0 s, 0,6 s, 1,3 s Halten. Mondfaktoren gelten nur nachts (siehe [Mond](#mond)). Licht gegen Untote zusätzlich ×2.

| Element | id | Zustand | Dauer | Stärke | Vollmond | Neumond |
|---|---|---|---:|---:|---:|---:|
| Feuer | `fire` | Brennt | 3 s | 0,25 | ×1 | ×1 |
| Eis | `ice` | Unterkühlt | 3 s | 0,35 | ×1,1 | ×0,95 |
| Blitz | `storm` | Geschockt | 2 s | 0,2 | ×1 | ×1 |
| Erde | `earth` | Taumelt | 0,5 s |   | ×1 | ×1 |
| Wind | `wind` | Verlangsamt | 2 s | 0,3 | ×1 | ×1 |
| Gift | `poison` | Vergiftet | 5 s | 0,2 | ×0,95 | ×1,1 |
| Licht | `light` | Geblendet | 2 s |   | ×1,25 | ×0,85 |
| Schatten | `shadow` | Geschwächt | 4 s |   | ×0,8 | ×1,5 |

### Werfen

| Element | Stufe | Mana | Schaden | Tempo | Reichweite | Anzahl | Durchschlag | Explosion | zielsuchend | Kette | Zustand | Fläche |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|---|
| Feuer | 1 | 8 | 1,2 | 14 | 11 | 1 |   |   |   |   | Brennt 3 s ×0,25 |   |
|   | 2 | 18 | 2,2 | 12 | 11 | 1 |   | 1,8 |   |   | Brennt 4 s ×0,3 |   |
|   | 3 | 34 | 3,8 | 10 | 11 | 1 |   | 3,2 |   |   | Brennt 5 s ×0,35 | r 2,6, 4 s, 0,5/s, Brennt |
| Eis | 1 | 8 | 1 | 17 | 12 | 1 |   |   |   |   | Unterkühlt 3 s ×0,35 |   |
|   | 2 | 18 | 1,8 | 13 | 11 | 1 |   | 1,8 |   |   | Gefroren 1,4 s |   |
|   | 3 | 34 | 2,8 | 11 | 11 | 1 |   | 3,2 |   |   | Gefroren 2,6 s | r 3, 5 s, 0,2/s, langsam 50 %, Unterkühlt |
| Blitz | 1 | 8 | 1 | 24 | 12 | 1 |   |   |   | 1 | Geschockt 2 s ×0,2 |   |
|   | 2 | 18 | 1,6 | 26 | 13 | 1 |   |   |   | 4 | Geschockt 2,5 s ×0,25 |   |
|   | 3 | 34 | 1,8 | 22 | 13 | 1 |   | 2 |   | 3 | Geschockt 3 s ×0,3 | r 5, 4 s, 1,4/s, 3 Blitze/s, Geschockt |
| Erde | 1 | 8 | 1,3 | 13 | 10 | 1 |   |   |   |   |   |   |
|   | 2 | 18 | 2 | 9 | 12 | 1 | 99 |   |   |   | Taumelt 0,6 s |   |
|   | 3 | 34 | 3,2 | 9 | 9 | 1 |   | 3,6 |   |   | Taumelt 1,2 s | r 3,6, 2,5 s, 0,6/s, langsam 40 % |
| Wind | 1 | 8 | 0,9 | 18 | 10 | 1 | 3 |   |   |   |   |   |
|   | 2 | 18 | 1,5 | 8 | 12 | 1 | 99 |   |   |   |   | r 1,6, 1,5 s, 0,4/s, Zug 3 |
|   | 3 | 34 | 2,2 | 10 | 9 | 1 |   | 2 |   |   |   | r 3,4, 4 s, 0,8/s, Zug 6, Verlangsamt |
| Gift | 1 | 8 | 0,7 | 15 | 11 | 1 |   |   |   |   | Vergiftet 5 s ×0,2 |   |
|   | 2 | 18 | 1 | 11 | 10 | 1 |   | 1,5 |   |   |   | r 2,4, 5 s, 0,35/s, Vergiftet |
|   | 3 | 34 | 1,5 | 10 | 10 | 1 |   | 2,4 |   |   | Geschwächt 6 s | r 3,6, 7 s, 0,5/s, Vergiftet |
| Licht | 1 | 8 | 1 | 22 | 12 | 1 |   |   |   |   |   |   |
|   | 2 | 18 | 1,7 | 16 | 11 | 1 |   | 2 |   |   | Geblendet 2,5 s |   |
|   | 3 | 34 | 3 | 14 | 11 | 1 |   | 3 |   |   | Geblendet 3,5 s | r 3, 4 s, 0,4/s |
| Schatten | 1 | 8 | 1,1 | 15 | 11 | 1 |   |   | ja |   | Geschwächt 3 s |   |
|   | 2 | 18 | 1,8 | 12 | 11 | 1 |   | 1,8 | ja |   | Entzug 3 s ×0,2 |   |
|   | 3 | 34 | 2,6 | 9 | 10 | 1 |   | 2,8 |   |   | Verflucht 6 s ×0,3 | r 3, 3,5 s, 0,7/s, Zug 4 |

### Auf sich selbst

| Element | Stufe | Mana | Heilung | Zustand | Reinigt | Begleiter | Fläche |
|---|---:|---:|---:|---|---|---|---|
| Feuer | 1 | 8 |   | Eile 5 s ×0,15 |   |   |   |
|   | 2 | 18 |   | Eile 8 s ×0,25 |   |   | r 1,6, 6 s, 0,35/s, trifft foe |
|   | 3 | 34 |   | Eile 10 s ×0,35 |   | ja | r 2,4, 8 s, 0,5/s, trifft foe |
| Eis | 1 | 8 |   | Bannschutz 4 s ×0,15 |   |   |   |
|   | 2 | 18 |   | Bannschutz 6 s ×0,3 |   |   |   |
|   | 3 | 34 |   | Bannschutz 8 s ×0,45 |   | ja | r 2,5, 5 s, langsam 50 %, trifft foe |
| Blitz | 1 | 8 |   | Eile 4 s ×0,3 |   |   |   |
|   | 2 | 18 |   | Eile 6 s ×0,45 | ja |   |   |
|   | 3 | 34 |   | Eile 8 s ×0,6 |   | ja | r 3, 6 s, 0,8/s, trifft foe |
| Erde | 1 | 8 |   | Steinhaut 4 s ×0,25 |   |   |   |
|   | 2 | 18 |   | Steinhaut 6 s ×0,4 |   |   |   |
|   | 3 | 34 |   | Steinhaut 8 s ×0,55 |   | ja |   |
| Wind | 1 | 8 |   | Eile 4 s ×0,2 |   |   |   |
|   | 2 | 18 |   | Bannschutz 5 s ×0,2 |   |   | r 2, 3 s, Zug -4, trifft foe |
|   | 3 | 34 |   | Eile 8 s ×0,4 |   | ja | r 3, 3 s, Zug -6, trifft foe |
| Gift | 1 | 8 |   | Heilung 4 s ×0,01 | ja |   |   |
|   | 2 | 18 |   | Heilung 6 s ×0,02 | ja |   | r 1,8, 5 s, 0,3/s, trifft foe |
|   | 3 | 34 |   | Heilung 8 s ×0,02 | ja | ja | r 2,8, 6 s, 0,45/s, trifft foe |
| Licht | 1 | 8 | 18 % |   |   |   |   |
|   | 2 | 18 | 32 % |   | ja |   |   |
|   | 3 | 34 | 45 % |   | ja | ja | r 3, 5 s, Heilung 3 %/s, trifft ally |
| Schatten | 1 | 8 |   | Entzug 5 s ×0,08 |   |   |   |
|   | 2 | 18 |   | Entzug 7 s ×0,12 |   |   |   |
|   | 3 | 34 |   | Entzug 9 s ×0,18 |   | ja |   |

## Zustände und Reaktionen

| Zustand | id | schädlich | Takt | Verlangsamung | Farbe |
|---|---|---|---|---:|---|
| Brennt | `burn` | ja | 0,5 s |   | `#ff7a2a` |
| Unterkühlt | `chill` | ja |   | 35 % | `#8fdcff` |
| Gefroren | `freeze` | ja |   |   | `#c8f0ff` |
| Geschockt | `shock` | ja | 0,5 s |   | `#d9d2ff` |
| Gefesselt | `root` | ja |   |   | `#7a9a3a` |
| Blutet | `bleed` | ja | 0,5 s |   | `#b01e2a` |
| Vergiftet | `poison` | ja | 0,5 s |   | `#8ccf3a` |
| Geblendet | `blind` | ja |   |   | `#fff1b0` |
| Verflucht | `curse` | ja |   |   | `#8a5ad6` |
| Taumelt | `stagger` | ja |   |   | `#e0d0a0` |
| Verlangsamt | `slow` | ja |   | 30 % | `#a8e6c0` |
| Geschwächt | `weaken` | ja |   |   | `#6a5080` |
| Verwundbar | `vulnerable` | ja |   |   | `#ff4060` |
| Verstummt | `silence` | ja |   |   | `#9090a0` |
| Eile | `haste` |   |   |   | `#ffd060` |
| Heilung | `regen` |   | 0,5 s |   | `#7fe07f` |
| Bannschutz | `ward` |   |   |   | `#8fdcff` |
| Steinhaut | `stoneskin` |   |   |   | `#b08a55` |
| Entzug | `drain` |   |   |   | `#8a5ad6` |

| Reaktion | id | Ziel hat | Treffer mit | Faktor | Element | Radius | verbraucht | Fläche danach |
|---|---|---|---|---:|---|---:|---|---|
| Zersplittern | `shatter` | Gefroren, Unterkühlt | Blitz, Erde | 2,2 | Eis | 2 | ja |   |
| Feuersturm | `firestorm` | Brennt | Wind | 1,6 | Feuer | 3 |   | r 2,6, 3 s, 0,6/s |
| Explosion | `explosion` | Vergiftet | Feuer | 2 | Feuer | 2,6 | ja |   |
| Morgengrauen | `dawnbreak` | Verflucht, Geschwächt | Licht | 1,8 | Licht | 2 | ja |   |
| Finsternis | `eclipse` | Geblendet | Schatten | 1,7 | Schatten | 1,5 | ja |   |
| Überladung | `overload` | Geschockt | Eis, Wind | 1,5 | Blitz | 2,4 | ja |   |
| Versteinert | `petrify` | Gefesselt | Erde, Eis | 1,4 | Erde | 1,2 |   |   |

## Held

Höchste Stufe 40, je Stufe 3 Attributpunkte. Erfahrung für die nächste Stufe: `round(80 · Stufe^1,5)`. Alle Attribute beginnen bei 5. Leben steigt außerdem um 1 je Meisterschaftsstufe (Summe aller Künste).

| Stufe | Erfahrung | Summe |
|---|---:|---:|
| 1 → 2 | 80 | 80 |
| 2 → 3 | 226 | 306 |
| 3 → 4 | 416 | 722 |
| 4 → 5 | 640 | 1362 |
| 5 → 6 | 894 | 2256 |
| 6 → 7 | 1176 | 3432 |
| 7 → 8 | 1482 | 4914 |
| 8 → 9 | 1810 | 6724 |
| 9 → 10 | 2160 | 8884 |
| 10 → 11 | 2530 | 11414 |
| 15 → 16 | 4648 | 30248 |
| 20 → 21 | 7155 | 60865 |
| 25 → 26 | 10000 | 105049 |
| 30 → 31 | 13145 | 164371 |
| 35 → 36 | 16565 | 240252 |
| 39 → 40 | 19484 | 313761 |

### Attribute

Abgeleitete Werte ohne Ausrüstung (Stufe 1, alle Attribute 5) und die Änderung durch +10 Punkte in einem Attribut. Schaden: +3 % je Punkt über 5 in den Künsten des Attributs (Runenwaffen: 60 % Wille, 40 % Kraft).

| Wert | Grundwert | +10 Kraft | +10 Geschick | +10 Wille | +10 Ausdauer |
|---|---:|---:|---:|---:|---:|
| Leben | 106 | +20 |   |   | +60 |
| Mana | 57 |   |   | +50 |   |
| Ausdauer | 81 |   | +20 |   | +40 |
| Rüstung | 4 |   |   |   | +8 |
| Tempo (m/s) | 3,16 |   | +0,12 |   |   |
| Krit (%) | 7 |   | +4 |   |   |
| Krit-Faktor | 1,725 |   | +0,05 |   |   |
| Ausdauer/s | 17 |   | +6 |   |   |
| Mana/s | 1,4 |   |   | +1,2 |   |
| Leben/s | 0,1 |   |   |   | +0,2 |
| Zauberschaden | 10,6 |   |   | +8 |   |

Stufenaufstieg allein (ohne Punkte):

| Wert | Stufe 1 | Stufe 10 | Stufe 20 | Stufe 30 | Stufe 40 |
|---|---:|---:|---:|---:|---:|
| Leben | 106 | 160 | 220 | 280 | 340 |
| Mana | 57 | 75 | 95 | 115 | 135 |
| Ausdauer | 81 | 90 | 100 | 110 | 120 |
| Rüstung | 4 | 4 | 4 | 4 | 4 |
| Zauberschaden | 10,6 | 16 | 22 | 28 | 34 |

Grenzen: Krit höchstens 60 %, Lebensentzug höchstens 25 %, Widerstand höchstens 60 %, Abklingzeit höchstens −40 %.

## Schwierigkeit und Neues Spiel+

| Schwierigkeit | Leben der Gegner | Schaden der Gegner | Schaden des Helden | Parade-Fenster |
|---|---:|---:|---:|---:|
| Geschichte | ×0,75 | ×0,55 | ×1,15 | ×1,5 |
| Normal | ×1 | ×1 | ×1 | ×1 |
| Albtraum | ×1,4 | ×1,5 | ×0,95 | ×0,8 |

| Durchgang | Leben der Gegner | Schaden der Gegner | Gegenstandsstufe | Gold |
|---|---:|---:|---:|---:|
| erstes Spiel | ×1 | ×1 | ±0 | ×1 |
| NG+1 | ×1,6 | ×1,35 | +3 | ×1,5 |
| NG+2 | ×2,2 | ×1,7 | +6 | ×2 |
| NG+3 | ×2,8 | ×2,05 | +9 | ×2,5 |
| NG+4 | ×3,4 | ×2,4 | +12 | ×3 |

Rüstung zieht `Rüstung / (Rüstung + 60)` vom Schaden ab, höchstens 75 %:

| Rüstung | 0 | 5 | 10 | 20 | 30 | 45 | 60 | 90 | 120 | 180 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Abzug | 0 % | 8 % | 14 % | 25 % | 33 % | 43 % | 50 % | 60 % | 67 % | 75 % |

## Gegner

Schaden der Angriffe = Grundschaden × Faktor (auf Normal). Gold kommt aus der Beutetabelle (Spalte Beute).

| Gegner | id | Kap. | Rang | KI | Leben | Schaden | Rüstung | Tempo | Radius | EP | Beute | Elemente | Eigenschaften | Mond |
|---|---|---:|---|---|---:|---:|---:|---:|---:|---:|---|---|---|---|
| Übungspuppe | `dummy` | 0 | Fußvolk | Puppe | 9999 | 0 | 0 | 0 | 0,42 | 0 | `ch1_minion` |   |   |   |
| Schlagpuppe | `dummy_strike` | 0 | Fußvolk | Puppe | 9999 | 6 | 0 | 0 | 0,42 | 0 | `ch1_minion` |   |   |   |
| Schildpuppe | `dummy_shield` | 0 | Fußvolk | Puppe | 9999 | 0 | 0 | 0 | 0,45 | 0 | `ch1_minion` |   | guardFront |   |
| Schützenpuppe | `dummy_archer` | 0 | Fußvolk | Standgeschütz | 9999 | 5 | 0 | 0 | 0,42 | 0 | `ch1_minion` |   |   |   |
| Zauberpuppe | `dummy_mage` | 0 | Fußvolk | Standgeschütz | 9999 | 4 | 0 | 0 | 0,42 | 0 | `ch1_minion` |   | counterspell |   |
| Knochenwächter | `sum_boneguard` | Verb. | Fußvolk | Nahkämpfer | 90 | 9 | 15 | 2,8 | 0,4 | 0 |   |   | undead |   |
| Irrlicht | `sum_wisp` | Verb. | Fußvolk | Zauberer | 35 | 7 | 0 | 3,6 | 0,3 | 0 |   |   | flying |   |
| Spiegelbild | `sum_mirror` | Verb. | Fußvolk | Standgeschütz | 70 | 0 | 0 | 0 | 0,42 | 0 |   |   |   |   |
| Mirela | `comp_mirela` | Verb. | Fußvolk | Zauberer | 120 | 11 | 6 | 3,1 | 0,4 | 0 |   |   |   |   |
| Brannoc | `comp_brannoc` | Verb. | Fußvolk | Nahkämpfer | 230 | 15 | 30 | 2,7 | 0,48 | 0 |   |   |   |   |
| Vesna | `comp_vesna` | Verb. | Fußvolk | Schütze | 150 | 13 | 10 | 3,4 | 0,4 | 0 |   |   |   |   |
| Aschenghul | `ash_ghoul` | 1 | Fußvolk | Schwarm | 40 | 8 | 0 | 2,9 | 0,38 | 10 | `ch1_minion` | Feuer 1,25, Gift 0,4, Schatten 0,6 | undead, swarm | new |
| Ertrunkener | `drowned` | 1 | Fußvolk | Wüterich | 72 | 12 | 6 | 1,6 | 0,45 | 16 | `ch1_minion` | Feuer 1,25, Gift 0,4, Schatten 0,6, Blitz 1,4, Eis 0,8 | undead, heavy |   |
| Wrackkrebs | `wreck_crab` | 1 | Fußvolk | Schildträger | 60 | 10 | 25 | 1,9 | 0,55 | 14 | `ch1_minion` | Blitz 1,5, Feuer 1,2, Eis 0,7 | guardFront |   |
| Moorwolf | `moor_wolf` | 1 | Fußvolk | Plänkler | 38 | 9 | 0 | 3,8 | 0,42 | 12 | `ch1_minion` | Feuer 1,3, Gift 1,2 | beast | full |
| Aaskrähe | `carrion_crow` | 1 | Fußvolk | Flieger | 18 | 6 | 0 | 4,4 | 0,32 | 7 | `ch1_minion` | Feuer 1,3, Gift 1,2, Wind 1,6, Blitz 1,3 | beast, flying, swarm |   |
| Sumpflauerer | `bog_lurker` | 1 | Fußvolk | Schütze | 55 | 10 | 4 | 2,4 | 0,45 | 14 | `ch1_minion` | Feuer 1,5, Gift 0,2, Eis 1,2 |   |   |
| Irrflamme | `will_o` | 1 | Fußvolk | Zauberer | 34 | 9 | 0 | 2,6 | 0,3 | 13 | `ch1_minion` | Eis 1,8, Feuer 0, Wind 1,3, Erde 0,8 | flying |   |
| Dornenjünger | `thorn_cultist` | 1 | Fußvolk | Schildträger | 66 | 11 | 12 | 2,1 | 0,45 | 18 | `ch1_minion` | Feuer 1,4, Gift 0,5 | guardFront |   |
| Aschenschütze | `ash_archer` | 1 | Fußvolk | Schütze | 40 | 10 | 2 | 2,6 | 0,4 | 14 | `ch1_minion` | Feuer 1,2, Gift 0,4, Schatten 0,6 | undead |   |
| Gefallener Mönch | `fallen_monk` | 1 | Elite | Zauberer | 58 | 10 | 4 | 2 | 0,42 | 22 | `ch1_elite` | Feuer 1,25, Gift 0,4, Schatten 0,6, Licht 1,4 | undead, counterspell |   |
| Glockengeist | `bell_wraith` | 1 | Fußvolk | Nahkämpfer | 50 | 11 | 0 | 2,4 | 0,4 | 16 | `ch1_minion` | Feuer 1,25, Gift 0,4, Schatten 0,6, Licht 1,5 | undead, ethereal, flying | full |
| Frostwolf | `frost_wolf` | 2 | Fußvolk | Plänkler | 84 | 16 | 6 | 3,9 | 0,45 | 30 | `ch2_minion` | Feuer 1,6, Gift 1,2, Eis 0,3 | beast | full |
| Frostwiedergänger | `ice_wight` | 2 | Fußvolk | Nahkämpfer | 140 | 18 | 14 | 2,4 | 0,42 | 38 | `ch2_minion` | Feuer 1,6, Gift 0,4, Schatten 0,6, Eis 0,2 | undead |   |
| Salzgolem | `salt_golem` | 2 | Elite | Wüterich | 260 | 24 | 30 | 1,4 | 0,7 | 70 | `ch2_elite` | Blitz 1,5, Eis 1,3, Erde 0,4, Gift 0,2, Feuer 0,8 | heavy |   |
| Grubenkriecher | `mine_crawler` | 2 | Fußvolk | Schwarm | 44 | 13 | 4 | 3,6 | 0,38 | 18 | `ch2_minion` | Feuer 1,6, Gift 1,2 | beast, swarm |   |
| Rabenritter | `raven_knight` | 2 | Elite | Schildträger | 170 | 20 | 28 | 2,1 | 0,48 | 55 | `ch2_elite` | Blitz 1,3, Schatten 0,7 | guardFront, heavy |   |
| Rabenschütze | `raven_archer` | 2 | Fußvolk | Schütze | 95 | 18 | 10 | 2,6 | 0,4 | 34 | `ch2_minion` | Blitz 1,2 |   |   |
| Stiller Fechter | `silent_duelist` | 2 | Elite | Nahkämpfer | 150 | 20 | 8 | 3 | 0,42 | 60 | `ch2_elite` | Schatten 1,3, Licht 0,8 | parryOnly |   |
| Hohlhund | `hollow_hound` | 2 | Fußvolk | Nahkämpfer | 110 | 18 | 10 | 3,6 | 0,5 | 36 | `ch2_minion` | Feuer 1,5, Gift 1,2 | beast | new |
| Schneeharpyie | `snow_harpy` | 2 | Fußvolk | Flieger | 70 | 15 | 2 | 4 | 0,4 | 30 | `ch2_minion` | Blitz 1,5, Feuer 1,3, Wind 0,5, Eis 0,6 | flying |   |
| Eisenknecht | `iron_thrall` | 2 | Elite | Wüterich | 240 | 24 | 40 | 1,6 | 0,6 | 65 | `ch2_elite` | Blitz 1,7, Feuer 0,8, Gift 0,5 | heavy |   |
| Leerling | `voidling` | 3 | Fußvolk | Schwarm | 70 | 22 | 0 | 3,2 | 0,38 | 40 | `ch3_minion` | Licht 1,8, Schatten 0,2, Feuer 1,2 | swarm | new |
| Aschentitan | `ash_titan` | 3 | Elite | Wüterich | 560 | 40 | 45 | 1,4 | 0,85 | 220 | `ch3_elite` | Eis 1,7, Feuer 0,1, Erde 0,5, Blitz 1,2 | heavy |   |
| Mondmotte | `moon_moth` | 3 | Fußvolk | Flieger | 110 | 24 | 0 | 3,8 | 0,45 | 50 | `ch3_minion` | Feuer 1,8, Wind 1,4, Licht 0,3, Schatten 1,3 | flying, beast | full |
| Dünenschleicher | `dune_stalker` | 3 | Fußvolk | Plänkler | 230 | 30 | 14 | 4 | 0,6 | 70 | `ch3_minion` | Feuer 1,3, Gift 1,2, Eis 1,4, Erde 0,7 | beast |   |
| Sternenseher | `star_seer` | 3 | Elite | Zauberer | 200 | 30 | 10 | 2,4 | 0,42 | 85 | `ch3_elite` | Gift 1,4, Schatten 1,3, Blitz 0,3 | counterspell |   |
| Spiegelritter | `mirror_knight` | 3 | Elite | Nahkämpfer | 320 | 34 | 30 | 2,4 | 0,48 | 110 | `ch3_elite` | Erde 1,4, Blitz 1,3, Licht 0,2 | parryOnly, heavy |   |
| Finsternispriester | `eclipse_priest` | 3 | Elite | Beschwörer | 240 | 28 | 8 | 2,2 | 0,42 | 90 | `ch3_elite` | Licht 1,6, Schatten 0,3 |   | new |
| Schemen | `shade` | 3 | Fußvolk | Nahkämpfer | 180 | 28 | 0 | 3 | 0,4 | 60 | `ch3_minion` | Licht 2, Schatten 0,1 | ethereal, flying | new |
| Klinge des Hofes | `court_blade` | 3 | Elite | Plänkler | 380 | 36 | 18 | 3,4 | 0,42 | 140 | `ch3_elite` | Blitz 1,2, Gift 1,3 |   |   |
| Narbenschlange | `scar_serpent` | 3 | Fußvolk | Nahkämpfer | 300 | 32 | 24 | 2,8 | 0,6 | 80 | `ch3_minion` | Wind 1,5, Eis 1,3, Erde 0,3 | beast |   |
| Der Fährmann ohne Gesicht | `ferryman` | 1 | Häscher | Boss | 720 | 14 | 8 | 2,2 | 0,7 | 320 | `ch1_mini` | Feuer 1,25, Gift 0,4, Schatten 0,6, Licht 1,4, Eis 0,6 | undead |   |
| Schwester Kalk | `sister_lime` | 1 | Häscher | Boss | 660 | 13 | 6 | 2,4 | 0,6 | 300 | `ch1_mini` | Feuer 1,5, Gift 0,1, Wind 1,3 |   |   |
| Die Glockenmutter | `bell_mother` | 1 | Mondverderber | Boss | 1900 | 17 | 15 | 1,7 | 1,1 | 650 | `ch1_boss` | Feuer 1,25, Gift 0,4, Schatten 0,6, Licht 1,3, Blitz 1,2 | undead, heavy |   |
| Rabenfürst Vael | `raven_lord` | 2 | Häscher | Boss | 1500 | 22 | 18 | 3,2 | 0,7 | 800 | `ch2_mini` | Blitz 1,5, Feuer 1,2, Wind 0,5 | flying, beast |   |
| Die Salzwitwe | `salt_widow` | 2 | Häscher | Boss | 1700 | 21 | 20 | 2 | 0,65 | 820 | `ch2_mini` | Blitz 1,4, Eis 1,2, Erde 0,4, Gift 0,5 |   |   |
| Der Eisenhirte | `iron_shepherd` | 2 | Mondverderber | Boss | 3900 | 28 | 42 | 1,9 | 1,15 | 1600 | `ch2_boss` | Blitz 1,5, Feuer 0,8, Gift 0,4 | heavy |   |
| Der Sternenschmied | `star_smith` | 3 | Häscher | Boss | 2900 | 34 | 38 | 2 | 0,85 | 1700 | `ch3_mini` | Eis 1,4, Gift 1,2, Blitz 0,3, Feuer 0,6 | heavy |   |
| Der Aschenreiter | `ash_rider` | 3 | Häscher | Boss | 2700 | 36 | 26 | 3,6 | 0,8 | 1700 | `ch3_mini` | Eis 1,6, Feuer 0,1, Wind 1,2 | flying |   |
| Die Mondbraut | `moon_bride` | 3 | Mondverderber | Boss | 6200 | 38 | 25 | 2,4 | 1 | 3200 | `ch3_boss` | Gift 1,3, Erde 1,2, Licht 0,4, Schatten 0,4 | flying |   |
| Morvath, der Mondfresser | `morvath` | 4 | Endgegner | Boss | 10500 | 42 | 30 | 2,6 | 0,9 | 6000 | `final` | Licht 1,2, Schatten 0,6, Gift 0,7 | counterspell |   |

### Angriffe

| Gegner | Angriff | Art | Faktor | Schaden | Ankündigung | aktiv | Erholung | Abklingzeit | Reichweite | Bogen | Radius | Abstand | rot | Element | Zustand | Geschoss | Ruft |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|
| Schlagpuppe | `swing` | Nahkampf | 1 | 6 | 0,9 | 0,15 | 1,2 | 2,2 | 2,2 | 120° |   |   |   |   |   |   |   |
| Schützenpuppe | `bolt` | Schuss | 1 | 5 | 1 | 0,1 | 1,2 | 3 |   |   |   | 0–12 |   |   |   | 1× 7 m/s, 14 m |   |
| Zauberpuppe | `ward` | Bannhaltung |   |   | 0,3 | 2 | 0,5 | 4 |   |   |   | 0–∞ |   |   |   |   |   |
|   | `spark` | Zauber | 1 | 4 | 1 | 0,1 | 0,7 | 5 |   |   |   | 0–∞ |   | Schatten |   | 1× 5 m/s, 11 m |   |
| Knochenwächter | `cut` | Nahkampf | 1 | 9 | 0,3 | 0,15 | 0,35 | 1,1 | 1,7 | 90° |   |   |   |   |   |   |   |
|   | `bash` | Nahkampf | 0,6 | 5 | 0,3 | 0,15 | 0,55 | 4 | 1,4 | 90° |   |   |   |   | Taumelt 0,5 s |   |   |
| Irrlicht | `mote` | Zauber | 1 | 7 | 0,3 | 0,1 | 0,4 | 1,2 |   |   |   | 0–9 |   | Licht |   | 1× 11 m/s, 11 m, zielsuchend |   |
| Mirela | `frost` | Zauber | 1 | 11 | 0,35 | 0,1 | 0,5 | 1,6 |   |   |   | 0–10 |   | Eis | Unterkühlt 2 s ×0,3 | 1× 10 m/s, 11 m |   |
|   | `light` | Zauber | 1,3 | 14 | 0,5 | 0,1 | 0,6 | 4 |   |   |   | 0–10 |   | Licht |   | 1× 12 m/s, 11 m |   |
|   | `mend` | Heilung | 0,14 |   | 0,6 | 0,1 | 0,6 | 9 |   |   | 7 |   |   |   |   |   |   |
|   | `mirela_special` | Heilung | 0,3 |   | 0,5 | 0,1 | 0,6 | 1 |   |   | 8 |   |   |   | Bannschutz 8 s ×0,3 |   |   |
| Brannoc | `hammer` | Nahkampf | 1,2 | 18 | 0,45 | 0,15 | 0,5 | 1,8 | 1,8 | 90° |   |   |   |   |   |   |   |
|   | `bash` | Nahkampf | 0,6 | 9 | 0,3 | 0,15 | 0,55 | 4 | 1,5 | 90° |   |   |   |   | Taumelt 0,7 s |   |   |
|   | `brannoc_special` | Nova | 1 | 15 | 0,4 | 0,15 | 0,9 | 1 |   |   | 3,2 |   |   |   | Taumelt 1,2 s |   |   |
| Vesna | `arrow` | Schuss | 1 | 13 | 0,4 | 0,1 | 0,45 | 1,4 |   |   |   | 0–12 |   |   |   | 1× 16 m/s, 13 m |   |
|   | `knife` | Nahkampf | 0,9 | 12 | 0,25 | 0,15 | 0,3 | 1,2 | 1,4 | 90° |   |   |   |   |   |   |   |
|   | `vesna_special` | Regen von oben | 1,1 | 14 | 0,5 | 0,2 | 0,8 | 1 |   |   |   | 0–∞ |   |   |   | 9× 13 m/s, 13 m, Explosion 1,2 |   |
| Aschenghul | `claw` | Nahkampf | 1 | 8 | 0,42 | 0,15 | 0,55 | 1,8 | 1,4 | 90° |   |   |   |   |   |   |   |
|   | `lunge` | Nahkampf | 1,3 | 10 | 0,6 | 0,15 | 0,55 | 4 | 2 | 90° |   |   |   |   |   |   |   |
| Ertrunkener | `smash` | Nahkampf | 1,2 | 14 | 0,75 | 0,15 | 0,8 | 1,8 | 1,8 | 90° |   |   |   |   |   |   |   |
|   | `drag` | Fächerhieb | 1,5 | 18 | 0,9 | 0,2 | 0,6 | 6 | 2,2 | 160° |   |   | ja |   |   |   |   |
| Wrackkrebs | `pinch` | Nahkampf | 1 | 10 | 0,5 | 0,15 | 0,55 | 1,8 | 1,5 | 90° |   |   |   |   |   |   |   |
|   | `snap` | Nahkampf | 1,6 | 16 | 0,8 | 0,15 | 0,55 | 5 | 1,7 | 90° |   |   |   |   |   |   |   |
| Moorwolf | `bite` | Nahkampf | 1 | 9 | 0,4 | 0,15 | 0,55 | 1,8 | 1,4 | 90° |   |   |   |   |   |   |   |
|   | `pounce` | Sprung | 1,3 | 12 | 0,6 | 0,2 | 0,9 | 5 |   |   | 1,2 | 2,5–6 |   |   |   |   |   |
| Aaskrähe | `peck` | Nahkampf | 1 | 6 | 0,35 | 0,15 | 0,55 | 1,4 | 1,3 | 90° |   |   |   |   |   |   |   |
|   | `dive` | Ansturm | 1,2 | 7 | 0,55 | 0,4 | 0,9 | 5 |   |   |   | 3–6 |   |   |   |   |   |
| Sumpflauerer | `spit` | Schuss | 0,8 | 8 | 0,55 | 0,1 | 0,6 | 2,4 |   |   |   | 2–9 |   | Gift | Vergiftet 4 s ×0,3 | 1× 8 m/s, 8 m, Explosion 1,2 |   |
|   | `bite` | Nahkampf | 1,2 | 12 | 0,45 | 0,15 | 0,55 | 1,8 | 1,6 | 90° |   |   |   |   |   |   |   |
| Irrflamme | `flame` | Zauber | 1 | 9 | 0,8 | 0,1 | 0,7 | 3,6 |   |   |   |   |   | Feuer | Brennt 3 s ×0,3 | 1× 7,5 m/s, 11 m, zielsuchend |   |
|   | `flare` | Nova | 1 | 9 | 0,7 | 0,15 | 0,9 | 7 |   |   | 1,8 |   |   | Feuer |   |   |   |
| Dornenjünger | `jab` | Nahkampf | 1 | 11 | 0,55 | 0,15 | 0,55 | 1,8 | 2,2 | 40° |   |   |   |   |   |   |   |
|   | `shove` | Nahkampf | 0,7 | 8 | 0,5 | 0,15 | 0,55 | 5 | 1,5 | 90° |   |   |   |   | Taumelt 0,5 s |   |   |
|   | `thornburst` | Nova | 1,2 | 13 | 0,85 | 0,15 | 0,9 | 9 |   |   | 2,2 |   | ja | Gift | Vergiftet 3 s ×0,25 |   |   |
| Aschenschütze | `arrow` | Schuss | 1 | 10 | 0,65 | 0,1 | 0,6 | 2,4 |   |   |   | 2–12 |   |   |   | 1× 13 m/s, 13 m |   |
|   | `volley` | Schuss | 0,7 | 7 | 0,9 | 0,1 | 0,6 | 6 |   |   |   | 2–10 |   |   |   | 3× 13 m/s, 13 m |   |
|   | `kick` | Nahkampf | 0,7 | 7 | 0,5 | 0,15 | 0,55 | 3 | 1,3 | 90° |   |   |   |   | Taumelt 0,3 s |   |   |
| Gefallener Mönch | `hex` | Zauber | 1 | 10 | 0,8 | 0,1 | 0,7 | 3,6 |   |   |   |   |   | Schatten | Verflucht 4 s ×0,2 | 1× 9 m/s, 11 m |   |
|   | `ward` | Bannhaltung |   |   | 0,2 | 1,2 | 0,3 | 5 |   |   |   |   |   |   |   |   |   |
|   | `toll` | Nova | 0,9 | 9 | 0,8 | 0,15 | 0,9 | 8 |   |   | 2,4 |   |   | Schatten | Verstummt 2 s |   |   |
| Glockengeist | `toll` | Nahkampf | 1 | 11 | 0,5 | 0,15 | 0,55 | 1,8 | 1,7 | 90° |   |   |   | Schatten |   |   |   |
|   | `wail` | Fächerhieb | 0,9 | 10 | 0,6 | 0,2 | 0,6 | 3,2 | 3,2 | 60° |   |   |   | Schatten | Verlangsamt 2 s ×0,4 |   |   |
| Frostwolf | `bite` | Nahkampf | 1 | 16 | 0,4 | 0,15 | 0,55 | 1,8 | 1,5 | 90° |   |   |   |   |   |   |   |
|   | `breath` | Fächerhieb | 0,8 | 13 | 0,7 | 0,2 | 0,6 | 6 | 3 | 50° |   |   |   | Eis | Unterkühlt 3 s ×0,4 |   |   |
| Frostwiedergänger | `slash` | Nahkampf | 1 | 18 | 0,5 | 0,15 | 0,55 | 1,8 | 1,8 | 90° |   |   |   | Eis |   |   |   |
|   | `thrust` | Nahkampf | 1,3 | 23 | 0,6 | 0,15 | 0,55 | 1,8 | 2,2 | 40° |   |   |   |   | Unterkühlt 2 s ×0,3 |   |   |
|   | `frostnova` | Nova | 1,2 | 22 | 1 | 0,15 | 0,9 | 10 |   |   | 2,6 |   | ja | Eis | Gefroren 1,2 s |   |   |
| Salzgolem | `pound` | Nahkampf | 1,1 | 26 | 0,8 | 0,15 | 0,9 | 1,8 | 2 | 90° |   |   |   |   |   |   |   |
|   | `quake` | Nova | 1,3 | 31 | 1,1 | 0,15 | 0,9 | 8 |   |   | 3 |   | ja |   | Taumelt 0,6 s |   |   |
|   | `shard` | Schuss | 0,8 | 19 | 0,55 | 0,1 | 0,6 | 6 |   |   |   | 2–9 |   |   |   | 3× 12 m/s, 11 m |   |
| Grubenkriecher | `bite` | Nahkampf | 1 | 13 | 0,38 | 0,15 | 0,55 | 1,8 | 1,3 | 90° |   |   |   |   | Vergiftet 3 s ×0,2 (40 %) |   |   |
|   | `web` | Schuss | 0,3 | 4 | 0,55 | 0,1 | 0,6 | 7 |   |   |   | 2–7 |   |   | Gefesselt 1,2 s | 1× 10 m/s, 8 m, Netz |   |
| Rabenritter | `chop` | Nahkampf | 1,1 | 22 | 0,6 | 0,15 | 0,55 | 1,8 | 1,8 | 90° |   |   |   |   |   |   |   |
|   | `bash` | Nahkampf | 0,7 | 14 | 0,5 | 0,15 | 0,55 | 4 | 1,5 | 90° |   |   |   |   | Taumelt 0,6 s |   |   |
|   | `cleave` | Fächerhieb | 1,4 | 28 | 0,9 | 0,2 | 0,6 | 8 | 2,2 | 200° |   |   | ja |   |   |   |   |
| Rabenschütze | `bolt` | Schuss | 1 | 18 | 0,7 | 0,1 | 0,6 | 2,4 |   |   |   | 2–13 |   |   |   | 1× 16 m/s, 14 m |   |
|   | `pierce` | Schuss | 1,6 | 29 | 1,1 | 0,1 | 0,6 | 7 |   |   |   | 2–14 |   |   |   | 1× 22 m/s, 14 m |   |
|   | `knife` | Nahkampf | 0,8 | 14 | 0,5 | 0,15 | 0,55 | 2,5 | 1,3 | 90° |   |   |   |   |   |   |   |
| Stiller Fechter | `cut` | Nahkampf | 1 | 20 | 0,45 | 0,15 | 0,55 | 1,8 | 1,9 | 90° |   |   |   |   |   |   |   |
|   | `cut2` | Nahkampf | 1 | 20 | 0,4 | 0,15 | 0,55 | 2 | 1,9 | 90° |   |   |   |   |   |   |   |
|   | `lunge` | Ansturm | 1,3 | 26 | 0,6 | 0,3 | 0,9 | 5 |   |   |   | 3–5 |   |   |   |   |   |
|   | `flurry` | Fächerhieb | 1,6 | 32 | 0,85 | 0,2 | 0,6 | 9 | 2,3 | 120° |   |   | ja |   |   |   |   |
| Hohlhund | `maul` | Nahkampf | 1,1 | 20 | 0,45 | 0,15 | 0,55 | 1,8 | 1,6 | 90° |   |   |   |   |   |   |   |
|   | `rend` | Ansturm | 1,3 | 23 | 0,75 | 0,5 | 0,9 | 6 |   |   |   | 3–7 | ja |   |   |   |   |
|   | `howl` | Nova | 0,4 | 7 | 0,8 | 0,15 | 0,9 | 12 |   |   | 3,5 |   |   |   | Geschwächt 4 s ×0,3 |   |   |
| Schneeharpyie | `rake` | Nahkampf | 1 | 15 | 0,4 | 0,15 | 0,55 | 1,8 | 1,5 | 90° |   |   |   |   |   |   |   |
|   | `swoop` | Ansturm | 1,3 | 20 | 0,6 | 0,45 | 0,9 | 5 |   |   |   | 3–7 |   |   |   |   |   |
|   | `shriek` | Fächerhieb | 0,6 | 9 | 0,6 | 0,2 | 0,6 | 8 | 3,5 | 70° |   |   |   | Wind | Taumelt 0,5 s |   |   |
| Eisenknecht | `slam` | Nahkampf | 1,2 | 29 | 0,85 | 0,15 | 0,9 | 1,8 | 1,9 | 90° |   |   |   |   |   |   |   |
|   | `sweep` | Fächerhieb | 1,3 | 31 | 1 | 0,2 | 0,6 | 7 | 2,4 | 180° |   |   | ja |   |   |   |   |
|   | `stomp` | Nova | 0,8 | 19 | 0,8 | 0,15 | 0,9 | 9 |   |   | 2,2 |   |   |   | Taumelt 0,5 s |   |   |
| Leerling | `engulf` | Nahkampf | 1 | 22 | 0,4 | 0,15 | 0,55 | 1,8 | 1,3 | 90° |   |   |   | Schatten |   |   |   |
|   | `burst` | Nova | 1,4 | 31 | 0,9 | 0,15 | 0,9 | 10 |   |   | 1,8 |   | ja | Schatten |   |   |   |
| Aschentitan | `crush` | Nahkampf | 1,1 | 44 | 0,9 | 0,15 | 1 | 1,8 | 2,3 | 90° |   |   |   |   |   |   |   |
|   | `boulder` | Schuss | 1 | 40 | 1 | 0,1 | 0,6 | 6 |   |   |   | 4–11 |   |   |   | 1× 9 m/s, 11 m, Explosion 2 |   |
|   | `eruption` | Nova | 1,5 | 60 | 1,2 | 0,15 | 0,9 | 10 |   |   | 3,4 |   | ja | Feuer | Brennt 3 s ×0,4 |   |   |
| Mondmotte | `flutter` | Nahkampf | 1 | 24 | 0,4 | 0,15 | 0,55 | 1,8 | 1,5 | 90° |   |   |   |   |   |   |   |
|   | `dust` | Fächerhieb | 0,6 | 14 | 0,7 | 0,2 | 0,6 | 7 | 3 | 70° |   |   |   | Licht | Geblendet 3 s |   |   |
|   | `glare` | Zauber | 0,9 | 22 | 0,8 | 0,1 | 0,7 | 4 |   |   |   |   |   | Licht |   | 1× 7,5 m/s, 11 m |   |
| Dünenschleicher | `gore` | Nahkampf | 1,1 | 33 | 0,5 | 0,15 | 0,55 | 1,8 | 1,8 | 90° |   |   |   |   |   |   |   |
|   | `rush` | Ansturm | 1,5 | 45 | 0,8 | 0,6 | 0,9 | 6 |   |   |   | 4–10 | ja |   |   |   |   |
|   | `kick` | Nahkampf | 0,9 | 27 | 0,5 | 0,15 | 0,55 | 4 | 1,6 | 120° |   |   |   |   | Taumelt 0,4 s |   |   |
| Sternenseher | `spark` | Zauber | 1 | 30 | 0,8 | 0,1 | 0,7 | 3,6 |   |   |   |   |   | Blitz | Geschockt 2 s ×0,3 | 1× 12 m/s, 11 m |   |
|   | `starfall` | Regen von oben | 1,2 | 36 | 1,1 | 0,2 | 0,8 | 9 |   |   |   | 3–∞ | ja | Blitz |   | 5× 9 m/s, 11 m, Explosion 1,4 |   |
|   | `null` | Bannhaltung |   |   | 0,2 | 1,2 | 0,3 | 4 |   |   |   |   |   |   |   |   |   |
| Spiegelritter | `cut` | Nahkampf | 1 | 34 | 0,5 | 0,15 | 0,55 | 1,8 | 1,9 | 90° |   |   |   |   |   |   |   |
|   | `thrust` | Nahkampf | 1,3 | 44 | 0,6 | 0,15 | 0,55 | 1,8 | 2,3 | 40° |   |   |   |   |   |   |   |
|   | `flash` | Nova | 0,6 | 20 | 0,8 | 0,15 | 0,9 | 9 |   |   | 2,4 |   |   | Licht | Geblendet 2 s |   |   |
|   | `reflect` | Strahl | 1 | 34 | 1 | 0,8 | 1 | 11 | 7 |   |   | 2–∞ | ja | Licht |   |   |   |
| Finsternispriester | `call` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 11 |   |   |   |   |   |   |   |   | 2× Leerling |
|   | `drain` | Strahl | 0,8 | 22 | 1 | 1,4 | 1 | 7 | 7 |   |   | 2–∞ |   | Schatten | Entzug 0,5 s ×0,3 |   |   |
|   | `mend` | Heilung | 0,18 |   | 0,8 | 0,1 | 0,6 | 9 |   |   | 6 |   |   |   |   |   |   |
|   | `curse` | Zauber | 0,7 | 20 | 0,8 | 0,1 | 0,7 | 3,6 |   |   |   |   |   | Schatten | Verflucht 5 s ×0,25 | 1× 9 m/s, 11 m |   |
| Schemen | `rend` | Nahkampf | 1 | 28 | 0,45 | 0,15 | 0,55 | 1,8 | 1,6 | 90° |   |   |   | Schatten |   |   |   |
|   | `grasp` | Ansturm | 1,1 | 31 | 0,6 | 0,35 | 0,9 | 6 |   |   |   | 3–6 |   | Schatten | Verlangsamt 2 s ×0,4 |   |   |
| Klinge des Hofes | `feint` | Nahkampf | 0,8 | 29 | 0,35 | 0,15 | 0,55 | 1,6 | 1,7 | 90° |   |   |   |   |   |   |   |
|   | `cut` | Nahkampf | 1,2 | 43 | 0,55 | 0,15 | 0,55 | 1,8 | 1,9 | 90° |   |   |   |   |   |   |   |
|   | `dash` | Ansturm | 1,3 | 47 | 0,5 | 0,3 | 0,9 | 4 |   |   |   | 3–6 |   |   |   |   |   |
|   | `knives` | Schuss | 0,7 | 25 | 0,55 | 0,1 | 0,6 | 6 |   |   |   | 2–9 |   |   |   | 3× 15 m/s, 9 m |   |
|   | `execute` | Nahkampf | 2 | 72 | 0,9 | 0,15 | 0,55 | 10 | 2 | 90° |   |   | ja |   |   |   |   |
| Narbenschlange | `strike` | Nahkampf | 1,1 | 35 | 0,5 | 0,15 | 0,55 | 1,8 | 2,2 | 50° |   |   |   |   |   |   |   |
|   | `burrow` | Sprung | 1,4 | 45 | 0,9 | 0,2 | 0,9 | 7 |   |   | 2,2 | 3–7 | ja | Erde |   |   |   |
|   | `spit` | Schuss | 0,8 | 26 | 0,55 | 0,1 | 0,6 | 5 |   |   |   | 2–9 |   | Erde |   | 1× 8 m/s, 8 m, Explosion 1,5 |   |
| Der Fährmann ohne Gesicht | `pole` | Nahkampf | 1,1 | 15 | 0,6 | 0,15 | 0,7 | 2 | 3 | 40° |   |   |   |   |   |   |   |
|   | `sweep` | Fächerhieb | 1,3 | 18 | 0,95 | 0,2 | 1 | 6 | 3 | 220° |   |   | ja |   |   |   |   |
|   | `lantern` | Zauber | 0,9 | 13 | 0,8 | 0,1 | 0,7 | 5 |   |   |   |   |   | Schatten |   | 3× 7,5 m/s, 11 m, zielsuchend |   |
|   | `fogstep` | Sprung | 1 | 14 | 0,6 | 0,2 | 0,9 | 7 |   |   | 1,6 | 3–7 |   |   |   |   |   |
|   | `tide` | Nova | 1,4 | 20 | 1,2 | 0,15 | 1,2 | 9 |   |   | 3,6 |   | ja | Eis | Verlangsamt 2,5 s ×0,5 |   |   |
|   | `call` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 16 |   |   |   |   |   |   |   |   | 2× Ertrunkener |
| Schwester Kalk | `lash` | Nahkampf | 1 | 13 | 0,5 | 0,15 | 0,55 | 2 | 2,2 | 140° |   |   |   |   |   |   |   |
|   | `mist` | Regen von oben | 0,8 | 10 | 0,9 | 0,2 | 0,8 | 6 |   |   |   | 3–∞ |   | Gift | Vergiftet 4 s ×0,35 | 4× 8 m/s, 8 m, Explosion 1,8 |   |
|   | `breath` | Fächerhieb | 1,2 | 16 | 1 | 0,2 | 1,1 | 7 | 4 | 60° |   |   | ja | Gift | Vergiftet 5 s ×0,4 |   |   |
|   | `disciples` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 18 |   |   |   |   |   |   |   |   | 1× Dornenjünger |
|   | `mend` | Heilung | 0,08 |   | 0,8 | 0,1 | 0,6 | 14 |   |   | 4 |   |   |   |   |   |   |
|   | `lime` | Nova | 1 | 13 | 0,8 | 0,15 | 0,9 | 9 |   |   | 2,6 |   |   | Gift | Geblendet 2 s |   |   |
| Die Glockenmutter | `toll` | Nahkampf | 1,2 | 20 | 0,85 | 0,15 | 0,9 | 2,2 | 3 | 120° |   |   |   |   |   |   |   |
|   | `chime` | Schuss | 1 | 17 | 0,8 | 0,1 | 0,6 | 5 |   |   |   | 0–∞ |   | Schatten |   | 3× 8 m/s, 9 m |   |
|   | `knell` | Nova | 1,3 | 22 | 1,15 | 0,15 | 1,3 | 8 |   |   | 3,6 |   | ja | Schatten | Taumelt 0,7 s |   |   |
|   | `drowned` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 18 |   |   |   |   |   |   |   |   | 2× Ertrunkener |
|   | `lunge` | Sprung | 1,4 | 24 | 0,95 | 0,2 | 1,2 | 8 |   |   | 2,6 | 3–7 |   |   |   |   |   |
|   | `peal` | Strahl | 1,1 | 19 | 1,3 | 1,6 | 1,4 | 12 | 11 |   |   | 2–∞ | ja | Schatten |   |   |   |
|   | `bellrain` | Regen von oben | 1 | 17 | 1 | 0,2 | 0,8 | 10 |   |   |   | 3–∞ |   |   |   | 6× 8 m/s, 11 m, Explosion 1,6 |   |
| Rabenfürst Vael | `slash` | Nahkampf | 1,1 | 24 | 0,5 | 0,15 | 0,55 | 1,8 | 2,2 | 90° |   |   |   |   |   |   |   |
|   | `slash2` | Nahkampf | 1,1 | 24 | 0,45 | 0,15 | 0,55 | 2,4 | 2,2 | 90° |   |   |   |   |   |   |   |
|   | `feathers` | Schuss | 0,7 | 15 | 0,55 | 0,1 | 0,6 | 4 |   |   |   | 2–∞ |   |   |   | 5× 12 m/s, 10 m |   |
|   | `dive` | Ansturm | 1,5 | 33 | 0,8 | 0,5 | 1,1 | 6 |   |   |   | 3–9 | ja |   |   |   |   |
|   | `flock` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 14 |   |   |   |   |   |   |   |   | 3× Aaskrähe |
|   | `storm` | Regen von oben | 1,1 | 24 | 1,1 | 0,2 | 1,2 | 9 |   |   |   | 3–∞ | ja |   |   | 8× 12 m/s, 10 m, Explosion 1,2 |   |
| Die Salzwitwe | `shards` | Zauber | 1 | 21 | 0,8 | 0,1 | 0,7 | 3 |   |   |   |   |   |   |   | 3× 12 m/s, 11 m |   |
|   | `staff` | Nahkampf | 1 | 21 | 0,6 | 0,15 | 0,55 | 2,5 | 2,2 | 90° |   |   |   |   |   |   |   |
|   | `saltfall` | Regen von oben | 1,2 | 25 | 1 | 0,2 | 0,8 | 8 |   |   |   | 3–∞ | ja |   |   | 6× 12 m/s, 11 m, Explosion 1,5 |   |
|   | `crystal` | Nova | 1,3 | 27 | 1,1 | 0,15 | 1,2 | 9 |   |   | 3,2 |   | ja | Erde | Gefesselt 1,2 s |   |   |
|   | `golem` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 22 |   |   |   |   |   |   |   |   | 1× Salzgolem |
|   | `tears` | Heilung | 0,06 |   | 0,8 | 0,1 | 0,6 | 15 |   |   | 5 |   |   |   |   |   |   |
| Der Eisenhirte | `crook` | Nahkampf | 1,2 | 34 | 0,75 | 0,15 | 0,8 | 2,2 | 3,2 | 130° |   |   |   |   |   |   |   |
|   | `reap` | Fächerhieb | 1,5 | 42 | 1,05 | 0,2 | 1,3 | 7 | 3,4 | 240° |   |   | ja |   |   |   |   |
|   | `chain` | Schuss | 0,8 | 22 | 0,7 | 0,1 | 0,6 | 7 |   |   |   | 3–∞ |   |   | Gefesselt 1,5 s | 1× 14 m/s, 14 m, Netz |   |
|   | `stampede` | Ansturm | 1,6 | 45 | 0,9 | 0,7 | 1,4 | 9 |   |   |   | 3–10 | ja |   |   |   |   |
|   | `slam` | Nova | 1,3 | 36 | 1 | 0,15 | 1,2 | 8 |   |   | 3 |   |   |   | Taumelt 0,6 s |   |   |
|   | `herd` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 22 |   |   |   |   |   |   |   |   | 1× Eisenknecht |
|   | `bellow` | Nova | 1,6 | 45 | 1,4 | 0,15 | 1,6 | 14 |   |   | 5 |   | ja |   | Geschwächt 5 s ×0,3 |   |   |
| Der Sternenschmied | `hammer` | Nahkampf | 1,2 | 41 | 0,8 | 0,15 | 0,9 | 2 | 2,6 | 90° |   |   |   |   |   |   |   |
|   | `sparks` | Schuss | 0,6 | 20 | 0,55 | 0,1 | 0,6 | 4 |   |   |   | 2–∞ |   | Blitz |   | 5× 12 m/s, 11 m |   |
|   | `anvil` | Nova | 1,4 | 48 | 1,1 | 0,15 | 1,2 | 8 |   |   | 3,4 |   | ja | Blitz | Geschockt 2 s ×0,4 |   |   |
|   | `starfall` | Regen von oben | 1,2 | 41 | 1,1 | 0,2 | 0,8 | 10 |   |   |   | 3–∞ | ja | Blitz |   | 7× 7,5 m/s, 11 m, Explosion 1,6 |   |
|   | `forge` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 24 |   |   |   |   |   |   |   |   | 1× Spiegelritter |
| Der Aschenreiter | `lance` | Nahkampf | 1,2 | 43 | 0,6 | 0,15 | 0,55 | 2 | 3 | 40° |   |   |   |   |   |   |   |
|   | `ride` | Ansturm | 1,5 | 54 | 0,85 | 0,7 | 1,2 | 6 |   |   |   | 3–12 | ja | Feuer | Brennt 3 s ×0,4 |   |   |
|   | `embers` | Regen von oben | 1 | 36 | 0,9 | 0,2 | 0,8 | 7 |   |   |   | 3–∞ |   | Feuer | Brennt 3 s ×0,3 | 6× 7,5 m/s, 11 m, Explosion 1,5 |   |
|   | `wheel` | Fächerhieb | 1,2 | 43 | 0,8 | 0,2 | 0,6 | 6 | 3 | 300° |   |   |   |   |   |   |   |
|   | `pack` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 22 |   |   |   |   |   |   |   |   | 1× Dünenschleicher |
| Die Mondbraut | `veil` | Nahkampf | 1,1 | 42 | 0,6 | 0,15 | 0,55 | 2 | 2,8 | 140° |   |   |   |   |   |   |   |
|   | `moonlight` | Zauber | 1 | 38 | 0,8 | 0,1 | 0,7 | 4 |   |   |   |   |   | Licht |   | 3× 7,5 m/s, 11 m, zielsuchend |   |
|   | `lightbeam` | Strahl | 1,2 | 46 | 1,2 | 1,6 | 1,3 | 10 | 12 |   |   | 2–∞ | ja | Licht |   |   |   |
|   | `shadoworbs` | Zauber | 1,1 | 42 | 0,8 | 0,1 | 0,7 | 5 |   |   |   |   |   | Schatten |   | 5× 7,5 m/s, 11 m |   |
|   | `eclipse` | Nova | 1,5 | 57 | 1,3 | 0,15 | 1,4 | 10 |   |   | 4,2 |   | ja | Schatten | Geblendet 2,5 s |   |   |
|   | `moths` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 20 |   |   |   |   |   |   |   |   | 2× Mondmotte |
|   | `vow` | Heilung | 0,05 |   | 0,8 | 0,1 | 0,6 | 20 |   |   | 3 |   |   |   |   |   |   |
| Morvath, der Mondfresser | `starbolt` | Zauber | 1 | 42 | 0,8 | 0,1 | 0,7 | 3 |   |   |   |   |   | Blitz |   | 3× 12 m/s, 11 m |   |
|   | `rebuke` | Bannhaltung |   |   | 0,2 | 1,2 | 0,3 | 5 |   |   |   |   |   |   |   |   |   |
|   | `staff` | Nahkampf | 1,1 | 46 | 0,55 | 0,15 | 0,55 | 2,2 | 2,6 | 50° |   |   |   |   |   |   |   |
|   | `sigil` | Nova | 1,4 | 59 | 1,1 | 0,15 | 1,2 | 9 |   |   | 3,4 |   | ja | Licht | Verstummt 3 s |   |   |
|   | `moonbeam` | Strahl | 1,3 | 55 | 1,2 | 1,8 | 1,3 | 9 | 13 |   |   | 2–∞ | ja | Licht |   |   |   |
|   | `claw` | Fächerhieb | 1,3 | 55 | 0,7 | 0,2 | 0,6 | 3 | 3 | 160° |   |   |   |   |   |   |   |
|   | `moonfall` | Regen von oben | 1,2 | 50 | 1 | 0,2 | 0,8 | 8 |   |   |   | 3–∞ |   | Licht |   | 8× 7,5 m/s, 11 m, Explosion 1,7 |   |
|   | `shades` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 20 |   |   |   |   |   |   |   |   | 2× Schemen |
|   | `void` | Nova | 1,8 | 76 | 1,5 | 0,15 | 1,6 | 12 |   |   | 5,2 |   | ja | Schatten | Verflucht 6 s ×0,3 |   |   |
|   | `eclipse` | Strahl | 1,2 | 50 | 1,2 | 2 | 1,3 | 10 | 13 |   |   | 2–∞ | ja | Schatten | Entzug 0,5 s ×0,4 |   |   |
|   | `devour` | Ansturm | 1,6 | 67 | 0,8 | 0,6 | 1,2 | 7 |   |   |   | 3–10 |   | Schatten |   |   |   |
|   | `voidlings` | Ruft Hilfe |   |   | 1 | 0,2 | 0,8 | 18 |   |   |   |   |   |   |   |   | 3× Leerling |

### Phasen der Bosse

| Boss | ab Leben | Angriffe | Tempo | ruft |
|---|---:|---|---:|---|
| Der Fährmann ohne Gesicht | 100 % | pole, sweep, lantern, fogstep |   |   |
|   | 50 % | pole, sweep, lantern, fogstep, tide, call |   | Ertrunkener |
| Schwester Kalk | 100 % | lash, mist, breath, disciples |   |   |
|   | 50 % | lash, mist, breath, mend, lime, disciples |   | Aschenghul |
| Die Glockenmutter | 100 % | toll, chime, knell |   |   |
|   | 65 % | toll, chime, knell, lunge, drowned |   | Ertrunkener |
|   | 30 % | toll, knell, lunge, peal, bellrain, drowned | ×1,2 | Glockengeist |
| Rabenfürst Vael | 100 % | slash, slash2, feathers, dive |   |   |
|   | 55 % | slash, feathers, dive, flock | ×1,2 | Aaskrähe |
|   | 25 % | slash, slash2, dive, storm, flock |   |   |
| Die Salzwitwe | 100 % | shards, staff, saltfall |   |   |
|   | 50 % | shards, staff, saltfall, crystal, golem, tears |   | Grubenkriecher |
| Der Eisenhirte | 100 % | crook, reap, chain, slam |   |   |
|   | 60 % | crook, reap, chain, stampede, slam, herd |   | Eisenknecht |
|   | 25 % | crook, reap, stampede, bellow, herd | ×1,25 |   |
| Der Sternenschmied | 100 % | hammer, sparks, anvil |   |   |
|   | 50 % | hammer, sparks, anvil, starfall, forge |   |   |
| Der Aschenreiter | 100 % | lance, ride, wheel |   |   |
|   | 50 % | lance, ride, embers, wheel, pack | ×1,2 | Dünenschleicher |
| Die Mondbraut | 100 % | veil, moonlight, lightbeam |   |   |
|   | 65 % | veil, shadoworbs, eclipse, moths |   | Schemen |
|   | 30 % | veil, moonlight, lightbeam, shadoworbs, eclipse, vow | ×1,15 | Mondmotte |
| Morvath, der Mondfresser | 100 % | starbolt, rebuke, staff, sigil |   |   |
|   | 66 % | moonbeam, claw, moonfall, shades, staff | ×1,1 | Schemen |
|   | 33 % | void, eclipse, devour, claw, voidlings | ×1,25 | Leerling |

## Gegenstände

### Seltenheiten

| Seltenheit | Stufe | Zeichen | Eigenschaften | Grundwerte | Preis |
|---|---:|---|---:|---:|---:|
| Gewöhnlich | 0 |   | 0 | ×1 | ×1 |
| Magisch | 1 | ◇ | 1 | ×1,05 | ×1,6 |
| Selten | 2 | ◆ | 2 | ×1,1 | ×2,5 |
| Episch | 3 | ✦ | 3 | ×1,18 | ×4 |
| Artefakt | 4 | ★ | 0 | ×1 | ×1 |

Gegenstandsstufe über der Grundstufe: +3 % je Stufe auf die Grundwerte (Artefakte +1,5 %, auch nach unten). Preis = Grundpreis × Seltenheit × Stufenfaktor × (1 + 15 % je Aufwertung) + 5 je Eigenschaft. Verkauf: Ankauf-Anteil des Ladens (Standard 30 %).

### Zufällige Eigenschaften

| Wert | Vorsilbe | Nachsatz | min | max | je Stufe | Gewicht | Plätze |
|---|---|---|---:|---:|---:|---:|---|
| Kraft | Kräftiger | der Kraft | 1 | 2 | +12 % | 10 | weapon, shield, head, body, hands, feet, ring, amulet |
| Geschick | Flinker | des Geschicks | 1 | 2 | +12 % | 10 | weapon, shield, head, body, hands, feet, ring, amulet |
| Wille | Willensstarker | des Willens | 1 | 2 | +12 % | 10 | weapon, shield, head, body, hands, feet, ring, amulet |
| Ausdauer | Zäher | der Ausdauer | 1 | 2 | +12 % | 10 | weapon, shield, head, body, hands, feet, ring, amulet |
| Leben | Lebendiger | des Lebens | 6 | 12 | +12 % | 9 | shield, head, body, hands, feet, ring, amulet |
| Mana | Mondheller | des Mondes | 5 | 10 | +10 % | 7 | shield, head, body, hands, feet, ring, amulet, weapon |
| Ausdauer-Vorrat | Unermüdlicher | des Atems | 5 | 10 | +10 % | 6 | shield, head, body, hands, feet, ring, amulet |
| Rüstung | Gehärteter | der Wehr | 2 | 5 | +12 % | 9 | shield, head, body, hands, feet |
| Schaden | Grausamer | der Wut | 3 % | 7 % | +2 % | 8 | weapon, ring, amulet, hands |
| Kritische Treffer | Scharfer | der Schärfe | 1 % | 3 % | +2 % | 7 | weapon, hands, ring, head |
| Lebensraub | Durstiger | des Blutes | 1 % | 2 % | +1 % | 3 | weapon, ring, amulet |
| Lebens-Erholung | Heilender | der Heilung | 0,2 | 0,5 | +5 % | 5 | body, amulet, ring |
| Mana-Erholung | Sinnender | der Einkehr | 0,2 | 0,5 | +5 % | 5 | head, amulet, ring, weapon |
| Lauftempo | Eiliger | der Eile | 2 % | 5 % | +1 % | 6 | feet |
| Blockkraft | Standhafter | des Bollwerks | 2 % | 5 % | +1 % | 5 | shield, hands |
| Parade-Fenster | Wachsamer | der Parade | 0,01 | 0,03 | +1 % | 4 | shield, weapon, hands |
| Elementwiderstand | Gebannter | des Banns | 3 % | 7 % | +2 % | 5 | shield, head, body, hands, feet, ring, amulet |
| Abklingzeit | Fließender | des Flusses | 2 % | 5 % | +1 % | 3 | head, amulet, weapon |
| Erfahrung | Lehrreicher | der Lehre | 3 % | 7 % | +1 % | 3 | ring, amulet |
| Gold-Fund | Glücklicher | des Glücks | 5 % | 12 % | +1 % | 3 | ring, amulet |
| Feuerschaden | Glühender | der Glut | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Eisschaden | Frostiger | des Frostes | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Blitzschaden | Knisternder | des Sturms | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Erdschaden | Steinerner | der Erde | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Windschaden | Wehender | des Windes | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Giftschaden | Giftiger | des Giftes | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Lichtschaden | Lichter | des Lichts | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |
| Schattenschaden | Finsterer | der Schatten | 5 % | 10 % | +2 % | 3 | weapon, ring, amulet, hands |

### Ausrüstung

| Gegenstand | id | Platz | Art | Stufe | ab Stufe | Schaden | Tempo | Reichweite | Block | Rüstung | Element | Werte | Preis |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---|---:|
| Rekrutenschwert | `blade_recruit` | weapon | sword | 0 | 1 | 10 | 1 | 1 |   |   |   | crit 2 % | 21 |
| Aschholz-Runenklinge | `rune_ashwood` | weapon | runeblade | 0 | 1 | 10 | 1 | 1 |   |   |   | crit 3 % | 21 |
| Jagdbogen | `bow_hunting` | weapon | bow | 0 | 1 | 10 | 1 | 1 |   |   |   | crit 4 % | 21 |
| Wachtschwert | `blade_sword_1` | weapon | sword | 1 | 4 | 13 | 1 | 1 |   |   |   | crit 2 % | 74 |
| Pass-Langschwert | `blade_sword_2` | weapon | sword | 2 | 15 | 26 | 1 | 1 |   |   |   | crit 2 % | 336 |
| Mondstahl-Schwert | `blade_sword_3` | weapon | sword | 3 | 28 | 42 | 1 | 1 |   |   |   | crit 2 % | 998 |
| Hafen-Zweihänder | `blade_greatsword_1` | weapon | greatsword | 1 | 4 | 18,8 | 0,78 | 1,2 |   |   |   | crit 2 % | 81 |
| Eisenknecht-Klinge | `blade_greatsword_2` | weapon | greatsword | 2 | 15 | 37,7 | 0,78 | 1,2 |   |   |   | crit 2 % | 372 |
| Sternenfall | `blade_greatsword_3` | weapon | greatsword | 3 | 28 | 60,9 | 0,78 | 1,2 |   |   |   | crit 2 % | 1104 |
| Holzfälleraxt | `blade_axe_1` | weapon | axe | 1 | 4 | 16,3 | 0,88 | 0,95 |   |   |   | crit 5 % | 78 |
| Rabenhöhen-Beil | `blade_axe_2` | weapon | axe | 2 | 15 | 32,5 | 0,88 | 0,95 |   |   |   | crit 5 % | 356 |
| Aschenspalter | `blade_axe_3` | weapon | axe | 3 | 28 | 52,5 | 0,88 | 0,95 |   |   |   | crit 5 % | 1057 |
| Fischmesser | `blade_dagger_1` | weapon | dagger | 1 | 4 | 9,4 | 1,35 | 0,8 |   |   |   | crit 9 % | 69 |
| Klosterdolch | `blade_dagger_2` | weapon | dagger | 2 | 15 | 18,7 | 1,35 | 0,8 |   |   |   | crit 9 % | 314 |
| Schemendorn | `blade_dagger_3` | weapon | dagger | 3 | 28 | 30,2 | 1,35 | 0,8 |   |   |   | crit 9 % | 931 |
| Wachtkolben | `blade_mace_1` | weapon | mace | 1 | 4 | 15,6 | 0,9 | 0,9 |   |   |   | crit 1 %, armor 2 | 77 |
| Salzbrecher | `blade_mace_2` | weapon | mace | 2 | 15 | 31,2 | 0,9 | 0,9 |   |   |   | crit 1 %, armor 4 | 352 |
| Glockenschlag | `blade_mace_3` | weapon | mace | 3 | 28 | 50,4 | 0,9 | 0,9 |   |   |   | crit 1 %, armor 6 | 1045 |
| Wachtspieß | `blade_spear_1` | weapon | spear | 1 | 4 | 13,7 | 0,95 | 1,35 |   |   |   | crit 3 % | 74 |
| Frostpass-Speer | `blade_spear_2` | weapon | spear | 2 | 15 | 27,3 | 0,95 | 1,35 |   |   |   | crit 3 % | 340 |
| Mondlanze | `blade_spear_3` | weapon | spear | 3 | 28 | 44,1 | 0,95 | 1,35 |   |   |   | crit 3 % | 1009 |
| Gravierte Klinge | `rune_runeblade_1` | weapon | runeblade | 1 | 4 | 13 | 1 | 1 |   |   |   | crit 3 % | 74 |
| Klinge der Stillen | `rune_runeblade_2` | weapon | runeblade | 2 | 15 | 26 | 1 | 1 |   |   |   | crit 3 % | 336 |
| Zirkelklinge | `rune_runeblade_3` | weapon | runeblade | 3 | 28 | 42 | 1 | 1 |   |   |   | crit 3 % | 998 |
| Wanderstab | `rune_staff_1` | weapon | staff | 1 | 4 | 11 | 0,95 | 1,2 |   |   |   | crit 2 %, mp 10 | 71 |
| Archivarsstab | `rune_staff_2` | weapon | staff | 2 | 15 | 22,1 | 0,95 | 1,2 |   |   |   | crit 2 %, mp 20 | 324 |
| Sternenseher-Stab | `rune_staff_3` | weapon | staff | 3 | 28 | 35,7 | 0,95 | 1,2 |   |   |   | crit 2 %, mp 30 | 962 |
| Moorsense | `rune_scythe_1` | weapon | scythe | 1 | 4 | 16,9 | 0,8 | 1,3 |   |   |   | crit 4 % | 79 |
| Gräberschnitter | `rune_scythe_2` | weapon | scythe | 2 | 15 | 33,8 | 0,8 | 1,3 |   |   |   | crit 4 % | 360 |
| Mondsichel | `rune_scythe_3` | weapon | scythe | 3 | 28 | 54,6 | 0,8 | 1,3 |   |   |   | crit 4 % | 1069 |
| Weidenrute | `rune_wand_1` | weapon | wand | 1 | 4 | 7,8 | 1,2 | 0,8 |   |   |   | crit 3 %, mregen 0,3 | 67 |
| Knochenrute | `rune_wand_2` | weapon | wand | 2 | 15 | 15,6 | 1,2 | 0,8 |   |   |   | crit 3 %, mregen 0,6 | 304 |
| Aschenzweig | `rune_wand_3` | weapon | wand | 3 | 28 | 25,2 | 1,2 | 0,8 |   |   |   | crit 3 %, mregen 0,9 | 903 |
| Moorbogen | `ranged_bow_1` | weapon | bow | 1 | 4 | 13 | 1 | 1 |   |   |   | crit 4 % | 74 |
| Hornbogen | `ranged_bow_2` | weapon | bow | 2 | 15 | 26 | 1 | 1 |   |   |   | crit 4 % | 336 |
| Mondbogen | `ranged_bow_3` | weapon | bow | 3 | 28 | 42 | 1 | 1 |   |   |   | crit 4 % | 998 |
| Wachtarmbrust | `ranged_crossbow_1` | weapon | crossbow | 1 | 4 | 19,5 | 0,7 | 1,15 |   |   |   | crit 6 % | 82 |
| Minenarmbrust | `ranged_crossbow_2` | weapon | crossbow | 2 | 15 | 39 | 0,7 | 1,15 |   |   |   | crit 6 % | 376 |
| Ordensballiste | `ranged_crossbow_3` | weapon | crossbow | 3 | 28 | 63 | 0,7 | 1,15 |   |   |   | crit 6 % | 1116 |
| Holzfaustschild | `shield_buckler_wood` | shield | buckler | 0 | 1 |   |   |   | 50 % | 2 |   |   | 15 |
| Faustschild | `shield_buckler_1` | shield | buckler | 1 | 4 |   |   |   | 60 % | 3 |   | parry 0,02 | 63 |
| Fechterschild | `shield_buckler_2` | shield | buckler | 2 | 15 |   |   |   | 62 % | 6 |   | parry 0,04 | 288 |
| Mondscheibe | `shield_buckler_3` | shield | buckler | 3 | 28 |   |   |   | 64 % | 10 |   | parry 0,06 | 855 |
| Turmschild | `shield_tower_1` | shield | tower | 1 | 4 |   |   |   | 95 % | 8 |   | end 1 | 63 |
| Passwächter-Schild | `shield_tower_2` | shield | tower | 2 | 15 |   |   |   | 97 % | 17 |   | end 2 | 288 |
| Mauer des Ordens | `shield_tower_3` | shield | tower | 3 | 28 |   |   |   | 98 % | 27 |   | end 3 | 855 |
| Bannschild | `shield_ward_1` | shield | ward | 1 | 4 |   |   |   | 55 % | 4 |   | res 5 % | 63 |
| Siegelschild der Stillen | `shield_ward_2` | shield | ward | 2 | 15 |   |   |   | 57 % | 8 |   | res 10 % | 288 |
| Spiegel des Zirkels | `shield_ward_3` | shield | ward | 3 | 28 |   |   |   | 59 % | 14 |   | res 15 % | 855 |
| Wachthelm | `head_heavy_1` | head | heavy | 1 | 4 |   |   |   |   | 7 |   | end 1, speed -0,7 % | 28 |
| Passwächter-Helm | `head_heavy_2` | head | heavy | 2 | 15 |   |   |   |   | 15 |   | end 2, speed -0,7 % | 128 |
| Mondstahl-Helm | `head_heavy_3` | head | heavy | 3 | 28 |   |   |   |   | 24 |   | end 3, speed -0,7 % | 380 |
| Lederkappe | `head_medium_1` | head | medium | 1 | 4 |   |   |   |   | 5 |   | dex 1 | 28 |
| Rabenhaube | `head_medium_2` | head | medium | 2 | 15 |   |   |   |   | 9 |   | dex 2 | 128 |
| Wüstenturban | `head_medium_3` | head | medium | 3 | 28 |   |   |   |   | 15 |   | dex 3 | 380 |
| Wollkapuze | `head_light_1` | head | light | 1 | 4 |   |   |   |   | 3 |   | wil 1, mp 6 | 28 |
| Schweigekapuze | `head_light_2` | head | light | 2 | 15 |   |   |   |   | 5 |   | wil 2, mp 12 | 128 |
| Sternenschleier | `head_light_3` | head | light | 3 | 28 |   |   |   |   | 9 |   | wil 3, mp 18 | 380 |
| Kettenhemd | `body_heavy_1` | body | heavy | 1 | 4 |   |   |   |   | 14 |   | end 1, speed -1,5 % | 56 |
| Schuppenpanzer | `body_heavy_2` | body | heavy | 2 | 15 |   |   |   |   | 29 |   | end 2, speed -1,5 % | 256 |
| Mondstahl-Harnisch | `body_heavy_3` | body | heavy | 3 | 28 |   |   |   |   | 48 |   | end 3, speed -1,5 % | 760 |
| Jägerwams | `body_medium_1` | body | medium | 1 | 4 |   |   |   |   | 9 |   | dex 1 | 56 |
| Wolfspelz-Mantel | `body_medium_2` | body | medium | 2 | 15 |   |   |   |   | 19 |   | dex 2 | 256 |
| Aschenseiden-Weste | `body_medium_3` | body | medium | 3 | 28 |   |   |   |   | 31 |   | dex 3 | 760 |
| Novizenrobe | `body_light_1` | body | light | 1 | 4 |   |   |   |   | 5 |   | wil 1, mp 6 | 56 |
| Archivarsrobe | `body_light_2` | body | light | 2 | 15 |   |   |   |   | 11 |   | wil 2, mp 12 | 256 |
| Zirkelgewand | `body_light_3` | body | light | 3 | 28 |   |   |   |   | 17 |   | wil 3, mp 18 | 760 |
| Panzerhandschuhe | `hands_heavy_1` | hands | heavy | 1 | 4 |   |   |   |   | 5 |   | end 1, speed -0,5 % | 20 |
| Eisenfäuste | `hands_heavy_2` | hands | heavy | 2 | 15 |   |   |   |   | 10 |   | end 2, speed -0,5 % | 90 |
| Mondstahl-Hände | `hands_heavy_3` | hands | heavy | 3 | 28 |   |   |   |   | 17 |   | end 3, speed -0,5 % | 266 |
| Fechthandschuhe | `hands_medium_1` | hands | medium | 1 | 4 |   |   |   |   | 3 |   | dex 1 | 20 |
| Kletterhandschuhe | `hands_medium_2` | hands | medium | 2 | 15 |   |   |   |   | 7 |   | dex 2 | 90 |
| Dünenhandschuhe | `hands_medium_3` | hands | medium | 3 | 28 |   |   |   |   | 11 |   | dex 3 | 266 |
| Leinenbinden | `hands_light_1` | hands | light | 1 | 4 |   |   |   |   | 2 |   | wil 1, mp 6 | 20 |
| Siegelbinden | `hands_light_2` | hands | light | 2 | 15 |   |   |   |   | 4 |   | wil 2, mp 12 | 90 |
| Sternenbinden | `hands_light_3` | hands | light | 3 | 28 |   |   |   |   | 6 |   | wil 3, mp 18 | 266 |
| Beinschienen | `feet_heavy_1` | feet | heavy | 1 | 4 |   |   |   |   | 6 |   | end 1, speed -0,6 % | 22 |
| Frostbeinschienen | `feet_heavy_2` | feet | heavy | 2 | 15 |   |   |   |   | 12 |   | end 2, speed -0,6 % | 102 |
| Mondstahl-Schienen | `feet_heavy_3` | feet | heavy | 3 | 28 |   |   |   |   | 19 |   | end 3, speed -0,6 % | 304 |
| Moorstiefel | `feet_medium_1` | feet | medium | 1 | 4 |   |   |   |   | 4 |   | dex 1 | 22 |
| Bergstiefel | `feet_medium_2` | feet | medium | 2 | 15 |   |   |   |   | 8 |   | dex 2 | 102 |
| Sandläufer | `feet_medium_3` | feet | medium | 3 | 28 |   |   |   |   | 12 |   | dex 3 | 304 |
| Sandalen | `feet_light_1` | feet | light | 1 | 4 |   |   |   |   | 2 |   | wil 1, mp 6 | 22 |
| Filzschuhe | `feet_light_2` | feet | light | 2 | 15 |   |   |   |   | 4 |   | wil 2, mp 12 | 102 |
| Schwebeschuhe | `feet_light_3` | feet | light | 3 | 28 |   |   |   |   | 7 |   | wil 3, mp 18 | 304 |
| Rekrutenwams | `body_recruit` | body | medium | 0 | 1 |   |   |   |   | 6 |   |   | 12 |
| Rekrutenstiefel | `feet_recruit` | feet | medium | 0 | 1 |   |   |   |   | 2 |   |   | 6 |
| Eisenring | `ring_might_1` | ring |   | 1 | 4 |   |   |   |   |   |   | str 2 | 49 |
| Hirtenring | `ring_might_2` | ring |   | 2 | 15 |   |   |   |   |   |   | str 4 | 224 |
| Titanenring | `ring_might_3` | ring |   | 3 | 28 |   |   |   |   |   |   | str 7 | 665 |
| Kupferring | `ring_grace_1` | ring |   | 1 | 4 |   |   |   |   |   |   | dex 2 | 49 |
| Federring | `ring_grace_2` | ring |   | 2 | 15 |   |   |   |   |   |   | dex 4 | 224 |
| Windring | `ring_grace_3` | ring |   | 3 | 28 |   |   |   |   |   |   | dex 7 | 665 |
| Silberring | `ring_mind_1` | ring |   | 1 | 4 |   |   |   |   |   |   | wil 2 | 49 |
| Siegelring | `ring_mind_2` | ring |   | 2 | 15 |   |   |   |   |   |   | wil 4 | 224 |
| Sternenring | `ring_mind_3` | ring |   | 3 | 28 |   |   |   |   |   |   | wil 7 | 665 |
| Knochenamulett | `amulet_life_1` | amulet |   | 1 | 4 |   |   |   |   |   |   | hp 15, regen 0,3 | 49 |
| Herzstein | `amulet_life_2` | amulet |   | 2 | 15 |   |   |   |   |   |   | hp 33, regen 0,48 | 224 |
| Lebensfunke | `amulet_life_3` | amulet |   | 3 | 28 |   |   |   |   |   |   | hp 54, regen 0,66 | 665 |
| Mondsplitter | `amulet_mana_1` | amulet |   | 1 | 4 |   |   |   |   |   |   | mp 12, mregen 0,3 | 49 |
| Archivschlüssel | `amulet_mana_2` | amulet |   | 2 | 15 |   |   |   |   |   |   | mp 26, mregen 0,48 | 224 |
| Zirkelauge | `amulet_mana_3` | amulet |   | 3 | 28 |   |   |   |   |   |   | mp 43, mregen 0,66 | 665 |
| Glücksmünze | `amulet_fortune_1` | amulet |   | 1 | 4 |   |   |   |   |   |   | gold 8 %, xp 5 % | 49 |
| Krähenfeder | `amulet_fortune_2` | amulet |   | 2 | 15 |   |   |   |   |   |   | gold 13 %, xp 8 % | 224 |
| Wüstenauge | `amulet_fortune_3` | amulet |   | 3 | 28 |   |   |   |   |   |   | gold 18 %, xp 11 % | 665 |
| Gezeitenbrecher (Artefakt) | `art_tidebreaker` | weapon | sword | 3 | 10 | 20 | 1,05 | 1,05 |   |   | Eis | crit 6 %, str 3, ice 15 % | 600 |
| Schwurhalter (Artefakt) | `art_oathkeeper` | weapon | greatsword | 3 | 30 | 62 | 0,82 | 1,2 |   |   | Licht | str 6, end 4, light 20 %, lifesteal 3 % | 2400 |
| Glockenrune (Artefakt) | `art_bellrune` | weapon | runeblade | 3 | 12 | 21 | 1 | 1,05 |   |   | Blitz | wil 3, storm 15 %, mp 15 | 700 |
| Sternengeschmiedet (Artefakt) | `art_starforged` | weapon | scythe | 3 | 32 | 60 | 0,85 | 1,3 |   |   | Schatten | wil 6, shadow 20 %, crit 5 %, mregen 0,6 | 2600 |
| Rabenbogen (Artefakt) | `art_ravenbow` | weapon | bow | 3 | 20 | 38 | 1,1 | 1,1 |   |   | Wind | dex 5, crit 6 %, wind 15 % | 1300 |
| Silbersaite (Artefakt) | `art_silverstring` | weapon | crossbow | 3 | 34 | 76 | 0,75 | 1,2 |   |   | Licht | dex 6, light 20 %, crit 8 % | 2800 |
| Abteitor (Artefakt) | `art_abbey_door` | shield | tower | 3 | 12 |   |   |   | 97 % | 22 |   | end 3, hp 30, res 5 % | 650 |
| Hirtenwehr (Artefakt) | `art_shepherd_ward` | shield | ward | 3 | 24 |   |   |   | 65 % | 20 |   | wil 4, res 12 %, parry 0,04 | 1500 |
| Mantel des Fährmanns (Artefakt) | `art_ferry_cloak` | body | medium | 3 | 8 |   |   |   |   | 14 |   | dex 3, speed 5 %, shadow 10 % | 500 |
| Robe der Stillen (Artefakt) | `art_silent_robe` | body | light | 3 | 22 |   |   |   |   | 20 |   | wil 5, mp 30, mregen 0,8, cd 6 % | 1400 |
| Ring der Schwester (Artefakt) | `art_sister_ring` | ring |   | 3 | 9 |   |   |   |   |   |   | wil 2, ice 12 %, light 12 %, regen 0,4 | 520 |
| Mondring (Artefakt) | `art_moon_ring` | ring |   | 3 | 35 |   |   |   |   |   |   | str 3, dex 3, wil 3, end 3, mp 20 | 3000 |
| Eddas Medaille (Artefakt) | `art_edda_medal` | amulet |   | 3 | 3 |   |   |   |   |   |   | end 2, hp 20, block 5 % | 300 |
| Ilyras Medaillon (Artefakt) | `art_ilyra_locket` | amulet |   | 3 | 36 |   |   |   |   |   |   | wil 6, light 15 %, shadow 15 %, lifesteal 3 %, res 10 % | 3200 |

### Verbrauchsgüter, Materialien, Runen

| Gegenstand | id | Platz | Wirkung | Preis |
|---|---|---|---:|---|
| Heiltrank | `potion_hp` | potion | Leben 35 % | 15 |
| Manatrank | `potion_mp` | potion | Mana 40 % | 15 |
| Ausdauertrank | `potion_sta` | potion | Ausdauer 60 % | 10 |
| Großer Heiltrank | `potion_big_hp` | potion | Leben 70 % | 45 |
| Elixier | `elixir` | potion | Leben 50 %, Mana 50 %, Ausdauer 50 % | 90 |
| Gegengift | `antidote` | potion | heilt poison, bleed | 12 |
| Aschensalbe | `ash_salve` | potion | heilt curse, weaken, blind, silence | 20 |
| Mondtonikum | `moon_tonic` | potion | Mana 25 %, haste 12 s | 60 |
| Glutkern | `ember` | material |   | 6 |
| Tierhaut | `hide` | material |   | 4 |
| Knochensplitter | `bone` | material |   | 3 |
| Silberbarren | `silver` | material |   | 14 |
| Frostsalz | `frostsalt` | material |   | 8 |
| Giftdrüse | `venomsac` | material |   | 7 |
| Sturmglas | `stormglass` | material |   | 10 |
| Mondglas | `moonglass` | material |   | 30 |
| Eisenerz | `iron` | material |   | 5 |
| Aschenseide | `ashsilk` | material |   | 18 |
| Rune der Kraft | `rune_power` | rune | dmg 8 % | 60 |
| Rune der Schärfe | `rune_edge` | rune | crit 5 % | 60 |
| Rune des Lebens | `rune_life` | rune | hp 25 | 50 |
| Rune des Mondes | `rune_mana` | rune | mp 20 | 50 |
| Rune des Glücks | `rune_luck` | rune | gold 10 %, xp 5 % | 70 |
| Rune der Wehr | `rune_guard` | rune | armor 6 | 50 |
| Rune des Durstes | `rune_thirst` | rune | lifesteal 3 % | 90 |
| Glutrune | `rune_fire` | rune | fire 12 % | 55 |
| Frostrune | `rune_ice` | rune | ice 12 % | 55 |
| Sturmrune | `rune_storm` | rune | storm 12 % | 55 |
| Erdrune | `rune_earth` | rune | earth 12 % | 55 |
| Windrune | `rune_wind` | rune | wind 12 % | 55 |
| Giftrune | `rune_poison` | rune | poison 12 % | 55 |
| Lichtrune | `rune_light` | rune | light 12 % | 55 |
| Schattenrune | `rune_shadow` | rune | shadow 12 % | 55 |

## Beute

Gegenstandsstufen je Kapitel: 1: 1–12, 2: 13–25, 3: 26–38, NG+: 38–40. Pity: nach 8 Ausrüstungs-Würfen ohne Seltenes +6 % je Wurf, höchstens 60 %. Gold × (1 + Glück) × (1 + 50 % je NG+).

| Tabelle | Gold | Chance | Ziehungen | Ausrüstung | Versuche | Gewöhnlich | Magisch | Selten | Episch | Stufe (Anteil) | sicher |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `ch1_minion` | 2–6 | 45 % | 1 | 5 % | 1 | 70 % | 24 % | 5 % | 1 % | 0,5 |   |
| `ch1_elite` | 6–18 | 100 % | 2 | 30 % | 1 | 45 % | 38 % | 14 % | 3 % | 0,6 |   |
| `ch1_mini` | 24–72 | 100 % | 4 | 100 % | 2 | 0 % | 45 % | 40 % | 15 % | 0,75 |   |
| `ch1_boss` | 60–180 | 100 % | 6 | 100 % | 3 | 0 % | 20 % | 50 % | 30 % | 1 | 2× Mondglas |
| `ch2_minion` | 6–14 | 45 % | 1 | 5 % | 1 | 70 % | 24 % | 5 % | 1 % | 0,5 |   |
| `ch2_elite` | 18–42 | 100 % | 2 | 30 % | 1 | 45 % | 38 % | 14 % | 3 % | 0,6 |   |
| `ch2_mini` | 72–168 | 100 % | 4 | 100 % | 2 | 0 % | 45 % | 40 % | 15 % | 0,75 |   |
| `ch2_boss` | 180–420 | 100 % | 6 | 100 % | 3 | 0 % | 20 % | 50 % | 30 % | 1 | 2× Mondglas |
| `ch3_minion` | 12–26 | 45 % | 1 | 5 % | 1 | 70 % | 24 % | 5 % | 1 % | 0,5 |   |
| `ch3_elite` | 36–78 | 100 % | 2 | 30 % | 1 | 45 % | 38 % | 14 % | 3 % | 0,6 |   |
| `ch3_mini` | 144–312 | 100 % | 4 | 100 % | 2 | 0 % | 45 % | 40 % | 15 % | 0,75 |   |
| `ch3_boss` | 360–780 | 100 % | 6 | 100 % | 3 | 0 % | 20 % | 50 % | 30 % | 1 | 2× Mondglas |
| `final` | 800–1200 | 100 % | 8 | 100 % | 4 | 0 % | 0 % | 40 % | 60 % | 1 | 5× Mondglas, 2× Elixier |
| `chest_ch1` | 15–40 | 100 % | 3 | 75 % | 1 | 30 % | 45 % | 20 % | 5 % | 0,7 |   |
| `chest_ch2` | 40–100 | 100 % | 3 | 75 % | 1 | 30 % | 45 % | 20 % | 5 % | 0,7 |   |
| `chest_ch3` | 80–200 | 100 % | 3 | 75 % | 1 | 30 % | 45 % | 20 % | 5 % | 0,7 |   |
| `chest_rare` | 60–160 | 100 % | 4 | 100 % | 2 | 0 % | 30 % | 50 % | 20 % | 0,9 |   |

### Ziehungen

| Tabelle | Pool (Chance je Ziehung) |
|---|---|
| `ch1_minion` | nichts 55 %, Heiltrank 10 %, Manatrank 6 %, Ausdauertrank 4 %, Knochensplitter 1–3 6 %, Tierhaut 1–2 5 %, Glutkern 1–2 4 %, Eisenerz 1–2 4 %, Giftdrüse 2 %, Silberbarren 1 %, Pfeile (beliebig) 3–6 3 % |
| `ch1_elite` | nichts 22,5 %, Heiltrank 22,5 %, Manatrank 13,5 %, Ausdauertrank 9 %, Knochensplitter 1–3 6,7 %, Tierhaut 1–2 5,6 %, Glutkern 1–2 4,5 %, Eisenerz 1–2 4,5 %, Giftdrüse 2,2 %, Silberbarren 1,1 %, Pfeile (beliebig) 3–6 3,4 %, Gegengift 2,2 %, Aschensalbe 2,2 % |
| `ch1_mini` | nichts 20,8 %, Heiltrank 20,8 %, Manatrank 12,5 %, Ausdauertrank 8,3 %, Knochensplitter 1–3 6,3 %, Tierhaut 1–2 5,2 %, Glutkern 1–2 4,2 %, Eisenerz 1–2 4,2 %, Giftdrüse 2,1 %, Silberbarren 1 %, Pfeile (beliebig) 3–6 3,1 %, Gegengift 2,1 %, Aschensalbe 2,1 %, Elixier 2,1 %, Mondglas 2,1 %, Rune der Kraft 3,1 % |
| `ch1_boss` | nichts 20,8 %, Heiltrank 20,8 %, Manatrank 12,5 %, Ausdauertrank 8,3 %, Knochensplitter 1–3 6,3 %, Tierhaut 1–2 5,2 %, Glutkern 1–2 4,2 %, Eisenerz 1–2 4,2 %, Giftdrüse 2,1 %, Silberbarren 1 %, Pfeile (beliebig) 3–6 3,1 %, Gegengift 2,1 %, Aschensalbe 2,1 %, Elixier 2,1 %, Mondglas 2,1 %, Rune der Kraft 3,1 % |
| `ch2_minion` | nichts 55 %, Heiltrank 10 %, Manatrank 6 %, Ausdauertrank 4 %, Frostsalz 1–2 5 %, Eisenerz 1–3 5 %, Sturmglas 3 %, Silberbarren 3 %, Tierhaut 1–2 3 %, Knochensplitter 1–3 2 %, Pfeile (beliebig) 3–6 3 %, Großer Heiltrank 1 % |
| `ch2_elite` | nichts 22 %, Heiltrank 22 %, Manatrank 13,2 %, Ausdauertrank 8,8 %, Frostsalz 1–2 5,5 %, Eisenerz 1–3 5,5 %, Sturmglas 3,3 %, Silberbarren 3,3 %, Tierhaut 1–2 3,3 %, Knochensplitter 1–3 2,2 %, Pfeile (beliebig) 3–6 3,3 %, Großer Heiltrank 3,3 %, Gegengift 2,2 %, Aschensalbe 2,2 % |
| `ch2_mini` | nichts 20,4 %, Heiltrank 20,4 %, Manatrank 12,2 %, Ausdauertrank 8,2 %, Frostsalz 1–2 5,1 %, Eisenerz 1–3 5,1 %, Sturmglas 3,1 %, Silberbarren 3,1 %, Tierhaut 1–2 3,1 %, Knochensplitter 1–3 2 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 3,1 %, Gegengift 2 %, Aschensalbe 2 %, Elixier 2 %, Mondglas 2 %, Rune der Schärfe 3,1 % |
| `ch2_boss` | nichts 20,4 %, Heiltrank 20,4 %, Manatrank 12,2 %, Ausdauertrank 8,2 %, Frostsalz 1–2 5,1 %, Eisenerz 1–3 5,1 %, Sturmglas 3,1 %, Silberbarren 3,1 %, Tierhaut 1–2 3,1 %, Knochensplitter 1–3 2 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 3,1 %, Gegengift 2 %, Aschensalbe 2 %, Elixier 2 %, Mondglas 2 %, Rune der Schärfe 3,1 % |
| `ch3_minion` | nichts 56,1 %, Heiltrank 10,2 %, Manatrank 6,1 %, Ausdauertrank 4,1 %, Aschenseide 4,1 %, Sturmglas 1–2 4,1 %, Giftdrüse 1–2 3,1 %, Silberbarren 1–2 3,1 %, Mondglas 2 %, Glutkern 1–3 3,1 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 1 % |
| `ch3_elite` | nichts 22,5 %, Heiltrank 22,5 %, Manatrank 13,5 %, Ausdauertrank 9 %, Aschenseide 4,5 %, Sturmglas 1–2 4,5 %, Giftdrüse 1–2 3,4 %, Silberbarren 1–2 3,4 %, Mondglas 2,2 %, Glutkern 1–3 3,4 %, Pfeile (beliebig) 3–6 3,4 %, Großer Heiltrank 3,4 %, Gegengift 2,2 %, Aschensalbe 2,2 % |
| `ch3_mini` | nichts 20,8 %, Heiltrank 20,8 %, Manatrank 12,5 %, Ausdauertrank 8,3 %, Aschenseide 4,2 %, Sturmglas 1–2 4,2 %, Giftdrüse 1–2 3,1 %, Silberbarren 1–2 3,1 %, Mondglas 2,1 %, Glutkern 1–3 3,1 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 3,1 %, Gegengift 2,1 %, Aschensalbe 2,1 %, Elixier 2,1 %, Mondglas 2,1 %, Rune des Durstes 3,1 % |
| `ch3_boss` | nichts 20,8 %, Heiltrank 20,8 %, Manatrank 12,5 %, Ausdauertrank 8,3 %, Aschenseide 4,2 %, Sturmglas 1–2 4,2 %, Giftdrüse 1–2 3,1 %, Silberbarren 1–2 3,1 %, Mondglas 2,1 %, Glutkern 1–3 3,1 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 3,1 %, Gegengift 2,1 %, Aschensalbe 2,1 %, Elixier 2,1 %, Mondglas 2,1 %, Rune des Durstes 3,1 % |
| `final` | nichts 20,8 %, Heiltrank 20,8 %, Manatrank 12,5 %, Ausdauertrank 8,3 %, Aschenseide 4,2 %, Sturmglas 1–2 4,2 %, Giftdrüse 1–2 3,1 %, Silberbarren 1–2 3,1 %, Mondglas 2,1 %, Glutkern 1–3 3,1 %, Pfeile (beliebig) 3–6 3,1 %, Großer Heiltrank 3,1 %, Gegengift 2,1 %, Aschensalbe 2,1 %, Elixier 2,1 %, Mondglas 2,1 %, Rune des Durstes 3,1 % |
| `chest_ch1` | Heiltrank 29 %, Manatrank 17,4 %, Ausdauertrank 11,6 %, Knochensplitter 1–3 8,7 %, Tierhaut 1–2 7,2 %, Glutkern 1–2 5,8 %, Eisenerz 1–2 5,8 %, Giftdrüse 2,9 %, Silberbarren 1,4 %, Pfeile (beliebig) 5–10 5,8 %, Gegengift 2,9 %, Elixier 1,4 % |
| `chest_ch2` | Heiltrank 29,4 %, Manatrank 17,6 %, Ausdauertrank 11,8 %, Frostsalz 1–2 7,4 %, Eisenerz 1–3 7,4 %, Sturmglas 4,4 %, Silberbarren 4,4 %, Tierhaut 1–2 4,4 %, Knochensplitter 1–3 2,9 %, Pfeile (beliebig) 5–10 5,9 %, Gegengift 2,9 %, Elixier 1,5 % |
| `chest_ch3` | Heiltrank 30,3 %, Manatrank 18,2 %, Ausdauertrank 12,1 %, Aschenseide 6,1 %, Sturmglas 1–2 6,1 %, Giftdrüse 1–2 4,5 %, Silberbarren 1–2 4,5 %, Mondglas 3 %, Glutkern 1–3 4,5 %, Pfeile (beliebig) 5–10 6,1 %, Gegengift 3 %, Elixier 1,5 % |
| `chest_rare` | Heiltrank 26,3 %, Manatrank 15,8 %, Ausdauertrank 10,5 %, Frostsalz 1–2 6,6 %, Eisenerz 1–3 6,6 %, Sturmglas 3,9 %, Silberbarren 3,9 %, Tierhaut 1–2 3,9 %, Knochensplitter 1–3 2,6 %, Pfeile (beliebig) 5–10 5,3 %, Gegengift 2,6 %, Elixier 1,3 %, Mondglas 3,9 %, Rune des Glücks 3,9 %, Rune des Lebens 2,6 % |

## Läden

### Markt von Grauhafen (`shop_grauhafen`)

Preisfaktor ×1, Ankauf 30 %, stellt Pfeile her.

| Ware | ab Kapitel | Seltenheit | Preis |
|---|---:|---|---:|
| Heiltrank | 1 | Gewöhnlich | 15 |
| Manatrank | 1 | Gewöhnlich | 15 |
| Ausdauertrank | 1 | Gewöhnlich | 10 |
| Gegengift | 1 | Gewöhnlich | 12 |
| Aschensalbe | 1 | Gewöhnlich | 20 |
| Großer Heiltrank | 2 | Gewöhnlich | 45 |
| Elixier | 3 | Gewöhnlich | 90 |
| 10× Feuer | 1 |   | 40 |
| 10× Netz | 1 |   | 30 |
| 10× Splitter | 1 |   | 30 |
| 10× Silber | 1 |   | 70 |
| Wachtschwert | 1 | Gewöhnlich | 74 |
| Holzfälleraxt | 1 | Gewöhnlich | 78 |
| Wachtspieß | 1 | Gewöhnlich | 74 |
| Fischmesser | 1 | Gewöhnlich | 69 |
| Gravierte Klinge | 1 | Gewöhnlich | 74 |
| Wanderstab | 1 | Gewöhnlich | 71 |
| Moorbogen | 1 | Gewöhnlich | 74 |
| Wachtarmbrust | 1 | Gewöhnlich | 82 |
| Faustschild | 1 | Gewöhnlich | 63 |
| Turmschild | 1 | Gewöhnlich | 63 |
| Wachthelm | 1 | Gewöhnlich | 28 |
| Kettenhemd | 1 | Gewöhnlich | 56 |
| Jägerwams | 1 | Gewöhnlich | 56 |
| Novizenrobe | 1 | Gewöhnlich | 56 |
| Moorstiefel | 1 | Gewöhnlich | 22 |
| Fechthandschuhe | 1 | Gewöhnlich | 20 |
| Eisenring | 1 | Gewöhnlich | 49 |
| Knochenamulett | 1 | Gewöhnlich | 49 |
| Eisenerz | 1 | Gewöhnlich | 5 |
| Tierhaut | 1 | Gewöhnlich | 4 |
| Glutkern | 1 | Gewöhnlich | 6 |

### Krämerin im Weidenmoor (`shop_moor`)

Preisfaktor ×1,1, Ankauf 35 %, stellt Pfeile her.

| Ware | ab Kapitel | Seltenheit | Preis |
|---|---:|---|---:|
| Heiltrank | 1 | Gewöhnlich | 17 |
| Manatrank | 1 | Gewöhnlich | 17 |
| Ausdauertrank | 1 | Gewöhnlich | 11 |
| Gegengift | 1 | Gewöhnlich | 13 |
| Aschensalbe | 1 | Gewöhnlich | 22 |
| Großer Heiltrank | 2 | Gewöhnlich | 50 |
| Elixier | 3 | Gewöhnlich | 99 |
| 10× Netz | 1 |   | 33 |
| 10× Gift | 1 |   | 44 |
| Giftdrüse | 1 | Gewöhnlich | 8 |
| Tierhaut | 1 | Gewöhnlich | 4 |
| Moorsense | 1 | Gewöhnlich | 87 |
| Weidenrute | 1 | Gewöhnlich | 74 |
| Moorbogen | 1 | Magisch | 130 |
| Wollkapuze | 1 | Gewöhnlich | 31 |
| Leinenbinden | 1 | Gewöhnlich | 22 |
| Sandalen | 1 | Gewöhnlich | 24 |
| Mondsplitter | 1 | Gewöhnlich | 54 |
| Kupferring | 1 | Gewöhnlich | 54 |
| Giftrune | 1 | Gewöhnlich | 61 |

### Handelshaus Hohenast (`shop_hohenast`)

Preisfaktor ×1, Ankauf 30 %, stellt Pfeile her.

| Ware | ab Kapitel | Seltenheit | Preis |
|---|---:|---|---:|
| Heiltrank | 1 | Gewöhnlich | 15 |
| Manatrank | 1 | Gewöhnlich | 15 |
| Ausdauertrank | 1 | Gewöhnlich | 10 |
| Gegengift | 1 | Gewöhnlich | 12 |
| Aschensalbe | 1 | Gewöhnlich | 20 |
| Großer Heiltrank | 2 | Gewöhnlich | 45 |
| Elixier | 3 | Gewöhnlich | 90 |
| 10× Feuer | 1 |   | 40 |
| 10× Netz | 1 |   | 30 |
| 10× Splitter | 1 |   | 30 |
| 10× Frost | 1 |   | 40 |
| 10× Silber | 1 |   | 70 |
| Frostsalz | 1 | Gewöhnlich | 8 |
| Eisenerz | 1 | Gewöhnlich | 5 |
| Silberbarren | 1 | Gewöhnlich | 14 |
| Pass-Langschwert | 1 | Gewöhnlich | 336 |
| Eisenknecht-Klinge | 1 | Gewöhnlich | 372 |
| Salzbrecher | 1 | Gewöhnlich | 352 |
| Rabenhöhen-Beil | 1 | Gewöhnlich | 356 |
| Hornbogen | 1 | Gewöhnlich | 336 |
| Minenarmbrust | 1 | Gewöhnlich | 376 |
| Fechterschild | 1 | Gewöhnlich | 288 |
| Passwächter-Schild | 1 | Gewöhnlich | 288 |
| Passwächter-Helm | 1 | Gewöhnlich | 128 |
| Schuppenpanzer | 1 | Gewöhnlich | 256 |
| Wolfspelz-Mantel | 1 | Gewöhnlich | 256 |
| Eisenfäuste | 1 | Gewöhnlich | 90 |
| Frostbeinschienen | 1 | Gewöhnlich | 102 |
| Bergstiefel | 1 | Gewöhnlich | 102 |
| Hirtenring | 1 | Gewöhnlich | 224 |
| Federring | 1 | Gewöhnlich | 224 |
| Herzstein | 1 | Gewöhnlich | 224 |
| Rune der Wehr | 1 | Gewöhnlich | 50 |
| Frostrune | 1 | Gewöhnlich | 55 |

### Klosterladen der Stillen (`shop_still`)

Preisfaktor ×1,05, Ankauf 30 %.

| Ware | ab Kapitel | Seltenheit | Preis |
|---|---:|---|---:|
| Manatrank | 1 | Gewöhnlich | 16 |
| Heiltrank | 1 | Gewöhnlich | 16 |
| Aschensalbe | 1 | Gewöhnlich | 21 |
| Mondtonikum | 1 | Gewöhnlich | 63 |
| Sturmglas | 1 | Gewöhnlich | 11 |
| Klinge der Stillen | 1 | Gewöhnlich | 353 |
| Archivarsstab | 1 | Gewöhnlich | 340 |
| Knochenrute | 1 | Gewöhnlich | 319 |
| Klosterdolch | 1 | Gewöhnlich | 330 |
| Siegelschild der Stillen | 1 | Gewöhnlich | 302 |
| Schweigekapuze | 1 | Gewöhnlich | 134 |
| Archivarsrobe | 1 | Gewöhnlich | 269 |
| Siegelbinden | 1 | Gewöhnlich | 95 |
| Filzschuhe | 1 | Gewöhnlich | 107 |
| Siegelring | 1 | Gewöhnlich | 235 |
| Archivschlüssel | 1 | Gewöhnlich | 235 |
| Rune des Mondes | 1 | Gewöhnlich | 53 |
| Lichtrune | 1 | Gewöhnlich | 58 |
| Sturmrune | 1 | Gewöhnlich | 58 |

### Quartiermeister von Lichtwacht (`shop_lichtwacht`)

Preisfaktor ×1,15, Ankauf 25 %, stellt Pfeile her.

| Ware | ab Kapitel | Seltenheit | Preis |
|---|---:|---|---:|
| Heiltrank | 1 | Gewöhnlich | 17 |
| Manatrank | 1 | Gewöhnlich | 17 |
| Ausdauertrank | 1 | Gewöhnlich | 12 |
| Gegengift | 1 | Gewöhnlich | 14 |
| Aschensalbe | 1 | Gewöhnlich | 23 |
| Großer Heiltrank | 2 | Gewöhnlich | 52 |
| Elixier | 3 | Gewöhnlich | 103 |
| 10× Feuer | 1 |   | 46 |
| 10× Netz | 1 |   | 35 |
| 10× Splitter | 1 |   | 35 |
| 10× Silber | 1 |   | 81 |
| 10× Donner | 1 |   | 57 |
| 10× Frost | 1 |   | 46 |
| Silberbarren | 1 | Gewöhnlich | 16 |
| Mondglas | 1 | Gewöhnlich | 35 |
| Mondstahl-Schwert | 1 | Gewöhnlich | 1148 |
| Mondlanze | 1 | Gewöhnlich | 1160 |
| Sternenfall | 1 | Gewöhnlich | 1270 |
| Zirkelklinge | 1 | Gewöhnlich | 1148 |
| Sternenseher-Stab | 1 | Gewöhnlich | 1106 |
| Mondbogen | 1 | Gewöhnlich | 1148 |
| Ordensballiste | 1 | Gewöhnlich | 1283 |
| Mauer des Ordens | 1 | Gewöhnlich | 983 |
| Spiegel des Zirkels | 1 | Gewöhnlich | 983 |
| Mondstahl-Helm | 1 | Gewöhnlich | 437 |
| Mondstahl-Harnisch | 1 | Gewöhnlich | 874 |
| Aschenseiden-Weste | 1 | Gewöhnlich | 874 |
| Zirkelgewand | 1 | Gewöhnlich | 874 |
| Sandläufer | 1 | Gewöhnlich | 350 |
| Dünenhandschuhe | 1 | Gewöhnlich | 306 |
| Sternenring | 1 | Gewöhnlich | 765 |
| Lebensfunke | 1 | Gewöhnlich | 765 |
| Krähenfeder | 1 | Gewöhnlich | 258 |
| Rune der Kraft | 1 | Gewöhnlich | 69 |
| Rune des Lebens | 1 | Gewöhnlich | 57 |

## Schmied

Aufwerten bis +10, jede Stufe +8 % Schaden/Rüstung und +1 % Block (Faktor auf den Block). Gold = (20 + 6 · Gegenstandsstufe) · Schritt^1,45, Artefakte ×1,5. Gelingt immer.

| Schritt | Stufe 1 | Stufe 10 | Stufe 20 | Stufe 30 | Stufe 40 | Materialien (Waffe/Schild/schwer) |
|---|---:|---:|---:|---:|---:|---|
| +0 → +1 | 26 | 80 | 140 | 200 | 260 | 1× Eisenerz |
| +1 → +2 | 71 | 219 | 382 | 546 | 710 | 2× Eisenerz |
| +2 → +3 | 128 | 393 | 689 | 984 | 1279 | 2× Eisenerz |
| +3 → +4 | 194 | 597 | 1045 | 1493 | 1941 | 3× Eisenerz, 1× Silberbarren |
| +4 → +5 | 268 | 825 | 1444 | 2063 | 2682 | 3× Eisenerz, 1× Silberbarren |
| +5 → +6 | 349 | 1075 | 1881 | 2688 | 3494 | 4× Eisenerz, 2× Silberbarren |
| +6 → +7 | 437 | 1344 | 2352 | 3361 | 4369 | 4× Eisenerz, 2× Silberbarren, 1× Mondglas |
| +7 → +8 | 530 | 1631 | 2855 | 4079 | 5302 | 5× Eisenerz, 3× Silberbarren, 2× Mondglas |
| +8 → +9 | 629 | 1935 | 3387 | 4838 | 6290 | 5× Eisenerz, 3× Silberbarren, 3× Mondglas |
| +9 → +10 | 733 | 2255 | 3946 | 5637 | 7328 | 6× Eisenerz, 4× Silberbarren, 4× Mondglas |

Summe +0 → +10: Stufe 1: 3365 Gold, Stufe 10: 10354 Gold, Stufe 20: 18121 Gold, Stufe 30: 25889 Gold, Stufe 40: 33655 Gold. Mittlere Rüstung braucht Tierhaut, leichte Aschenseide statt Eisenerz.

| Gegenstandsstufe | 1 | 10 | 20 | 30 | 40 |
|---|---:|---:|---:|---:|---:|
| Verzaubern (Gold) | 48 | 120 | 200 | 280 | 360 |
| Verzaubern (Material) | 2 | 2 | 3 | 4 | 5 |
| Rune einsetzen (Gold) | 29 | 65 | 105 | 145 | 185 |

| Element | Material zum Verzaubern |
|---|---|
| Feuer | Glutkern |
| Eis | Frostsalz |
| Blitz | Sturmglas |
| Erde | Eisenerz |
| Wind | Aschenseide |
| Gift | Giftdrüse |
| Licht | Mondglas |
| Schatten | Knochensplitter |

Zerlegen (Beispiele):

| Gegenstand | Seltenheit | Aufwertung | Ertrag |
|---|---|---:|---|
| Wachtschwert | Gewöhnlich | +0 | 2× Eisenerz |
| Wachtschwert | Selten | +3 | 4× Eisenerz, 1× Silberbarren |
| Schuppenpanzer | Magisch | +0 | 2× Eisenerz |
| Wolfspelz-Mantel | Episch | +6 | 5× Tierhaut, 2× Silberbarren, 1× Mondglas |
| Zirkelgewand | Episch | +9 | 5× Aschenseide, 2× Silberbarren, 1× Mondglas |

## Mond

Ein Tag dauert 720 s; jede Nacht rückt der Mond eine Phase weiter (8 Phasen, 0 = Neumond, 4 = Vollmond). Die Faktoren gelten nur nachts (Tageslicht unter 35 %). Element-Faktor = Neumond + (Vollmond − Neumond) · Mondlicht. Gegner mit Mondbindung: bis +35 %.

| Phase | Mondlicht | Feuer | Eis | Blitz | Erde | Wind | Gift | Licht | Schatten | Vollmond-Gegner | Neumond-Gegner |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0 % | 1 | 0,95 | 1 | 1 | 1 | 1,1 | 0,85 | 1,5 | 1 | 1,35 |
| 1 | 25 % | 1 | 0,99 | 1 | 1 | 1 | 1,06 | 0,95 | 1,33 | 1,09 | 1,26 |
| 2 | 50 % | 1 | 1,02 | 1 | 1 | 1 | 1,02 | 1,05 | 1,15 | 1,18 | 1,18 |
| 3 | 75 % | 1 | 1,06 | 1 | 1 | 1 | 0,99 | 1,15 | 0,98 | 1,26 | 1,09 |
| 4 | 100 % | 1 | 1,1 | 1 | 1 | 1 | 0,95 | 1,25 | 0,8 | 1,35 | 1 |
| 5 | 75 % | 1 | 1,06 | 1 | 1 | 1 | 0,99 | 1,15 | 0,98 | 1,26 | 1,09 |
| 6 | 50 % | 1 | 1,02 | 1 | 1 | 1 | 1,02 | 1,05 | 1,15 | 1,18 | 1,18 |
| 7 | 25 % | 1 | 0,99 | 1 | 1 | 1 | 1,06 | 0,95 | 1,33 | 1,09 | 1,26 |

| Gegner | Bindung |
|---|---|
| Aschenghul | Neumond |
| Moorwolf | Vollmond |
| Glockengeist | Vollmond |
| Frostwolf | Vollmond |
| Hohlhund | Neumond |
| Leerling | Neumond |
| Mondmotte | Vollmond |
| Finsternispriester | Neumond |
| Schemen | Neumond |
