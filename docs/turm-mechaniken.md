# Der Turm: neue Mechaniken

Was im Corvin Tower spielerisch dazukommt, in welcher Reihenfolge und nach welchen Regeln. Wie der Turm heute funktioniert, steht in der
[README](../README.md#der-turm); hier steht, wohin er soll.

## Warum

22 Etagen, rund 60 Kampfplätze, und auf jedem dasselbe: Rolltor zu, alles töten, Rolltor auf. Die Etagen sehen verschieden aus und haben ihre eigenen
Gefahren, aber das **Ziel** wechselt nie. Mehr Etagen machen das nicht besser. Es braucht wechselnde Aufgaben und Abzweige, die sich lohnen.

## Regeln für den Spielfluss

Der Turm ist ein schneller Shooter. Jede neue Mechanik muss sich daran messen lassen:

1. **Nie suchen.** Was man braucht, steht auf dem Radar und leuchtet im Raum. Keycards ja, minutenlanges Suchen nach Keycards nein.
2. **Nie zurücklaufen.** Karte, Tür und Belohnung liegen auf demselben Kampfplatz.
3. **Keine Extrataste.** Man geht hin, bleibt kurz stehen oder schießt darauf.
4. **Nie warten.** Kein Auftrag hat Leerlauf: Solange er läuft, kommt Brut. Nach höchstens einer Minute ist er vorbei.
5. **Optional heißt optional.** Wer Lager, Geiseln und Wachräume auslässt, kommt trotzdem nach oben, nur schwächer.
6. **Nicht überall.** Gut jeder vierte Kampfplatz hat einen Auftrag. Das reine Gefecht bleibt der Normalfall.
7. **Stärker wird man durch Auswahl, nicht durch Masse.** Keine stärkeren Waffen, keine größeren Wellen zum Ausgleich.
8. **Zeichen sind bernstein, cyan, grün oder violett**, nicht rot. Rot ist schon das Blut.

## Die Mechaniken

### Aufträge

Ein Kampfplatz hat statt der gewöhnlichen Welle eine Aufgabe. Ist sie erfüllt, versiegt der Nachschub.

| Auftrag | Was man tut | Was er vom Spieler will |
| --- | --- | --- |
| **Halten** (`HOLD THE ZONE`) | in der markierten Zone bleiben, bis die Übertragung durch ist; draußen steht der Balken | Stellung halten |
| **Abschalten** (`SHUT IT DOWN`) | drei Anlagen zerstören, eine nach der anderen; die nächste steht immer weit weg | vorstoßen |
| **Kurier** (`THE COURIER`) | einer trägt die Karte für das Rolltor und rennt davon | jagen |
| **Durchhalten** (`SURVIVE`) | der Aufzug braucht seine Zeit; ist er da, geht die Tür auf, auch wenn noch alles lebt | ausweichen, dann rennen |

- `Durchhalten` gibt es nur vor einem Aufzug, denn nur dort darf man die Brut hinter sich lassen.
- Nie zusammen mit einem Fürsten.
- Der Nachschub ist begrenzt. Wer den Auftrag liegen lässt, kann dort nicht endlos Punkte sammeln: Es liegt knapp die Hälfte mehr bereit als in einer gewöhnlichen Welle.

### Keycards und Lager

- In der Welle trägt **einer** die Karte: Er leuchtet, steht auf dem Radar, und fällt er, fliegt einem die Karte zu.
- Auf demselben Kampfplatz liegt ein **verschlossenes Lager**. Mit der Karte geht es auf, sobald man davorsteht.
- Darin liegt, was es sonst nirgends gibt: ein **seltener Kern**, dazu Munition und Leben.

**Seltene Kerne** sind das Gegenstück zu den Kernen des Relikts für die klassischen Waffen. Jeden gibt es einmal, er bleibt bis aufs Dach:

| Kern | Wirkung |
| --- | --- |
| `LIGHTNING` | jeder sechste Kill schlägt als Blitz in die drei Nächsten ein |
| `BLAST` | jeder achte Kill explodiert |
| `HELLFIRE` | jeder siebte Kill steckt an, was danebensteht |
| `PLASMA` | nachladen geht ein Viertel schneller |
| `LEAD` | die Toten lassen ein Drittel mehr Munition fallen |
| `SAW` | die Machete schneidet um die Hälfte tiefer |

### Geiseln

- In manchen Fluren kniet jemand, der noch lebt, und um ihn stehen die, die ihn fressen wollen.
- Sobald man ihn sieht, läuft eine Uhr. Sie steht, solange niemand mehr bei ihm ist. Läuft sie ab, ist er tot – brutal, aber ohne Strafe.
- Hingehen genügt. Lohn: ein **Segen**, **Leben** (ein Lebenslicht, sonst volle Heilung und mehr Höchstleben) oder ein **seltener Kern**.
- Die eigenen Kugeln tun ihm nichts. Aufpassen zu müssen, würde bremsen.

### Sicherheitssysteme

- **Kameras** schwenken durch Flure. Wer zu lange in ihrem Kegel steht, löst Alarm aus, und der Wachdienst kommt. Ein Schuss genügt, und sie ist hin.
- **Wachräume** liegen in den Fluren mancher Etagen. Zwei Sekunden am Pult: Kameras und Lichtschranken gehen aus, die Geschütze wechseln die Seite.
- Wer durchrennt, kämpft gegen mehr. Wer abbiegt, hat es danach leichter.

### Die Schildwache (Etappe 2)

Ein Gegner, den es nur im Turm gibt: ein Wachmann mit Panzerschild. Von vorn prallt fast alles ab. Man umgeht ihn, trifft ihn in den Rücken, wirft ihn mit dem
Schub um oder lässt die Umgebung arbeiten: Gasflasche, Schacht, Geschütz. Er kommt einzeln und führt andere hinter seinem Schild. Ab `FLOOR 20`.

### Die Wahl im Aufzug (Etappe 3)

In der Kabine zwei Knöpfe: die nächste Etage oder eine Abkürzung. Zum Beispiel eine ruhigere mit wenig Beute gegen eine härtere mit sicherem Lager. Mit 22
Etagen ist genug da, dass jeder Aufstieg anders verläuft. Etagen mit einem Fürsten kann man nicht überspringen. Der Spielstand muss sich dafür den Weg merken.

## Plan

### Etappe 1: Aufgaben und Abzweige

1. Aufträge: Regie (`ai/director.ts`) hält die Welle offen, `turm/auftrag.ts` führt sie, dazu Anzeige, Radar und Autopilot.
2. Keycards, Lager, seltene Kerne; die Kerne kommen in den Spielstand.
3. Geiseln.
4. Kameras und Wachräume.
5. Jede geänderte Etage einmal vom Autopiloten durchspielen lassen.

### Etappe 2: die Schildwache

Figur zeichnen (`docs/gegner-bauen.md`), Verhalten, Einsatz ab `FLOOR 20`. Dazu ein Endgegner zwischen `FLOOR 13` und `FLOOR 23` prüfen.

### Etappe 3: die Wahl im Aufzug

Knöpfe in der Kabine, Regeln für die Auswahl, Spielstand mit Weg.

## Stand

Etappe 1 ist gebaut. Zum Ausprobieren: `?turm=N&station=k` springt an den Ort, `&stufe=1` macht es leicht.

| Etage | `?turm=` | Auftrag | Optional |
| --- | --- | --- | --- |
| `FLOOR 02` | 2 | Kurier | |
| `FLOOR 04` | 3 | Durchhalten | Geisel (Leben) |
| `FLOOR 06` | 4 | | Lager (Kern) |
| `FLOOR 08` | 5 | | Geisel (Segen) |
| `FLOOR 09` | 6 | Abschalten | |
| `FLOOR 11` | 7 | Durchhalten | Lager (Segen, Waffe) |
| `FLOOR 13` | 8 | Halten | Geisel (Leben) |
| `FLOOR 15` | 9 | Abschalten | |
| `FLOOR 17` | 10 | Durchhalten | Lager (Kern) |
| `FLOOR 19` | 11 | | Geisel (Kern) |
| `FLOOR 20` | 12 | | Lager (Kern), Kameras, Wachraum |
| `FLOOR 21` | 13 | Abschalten, Halten | Geisel (Leben), Kameras, Wachraum |
| `FLOOR 23` | 14 | Kurier | |
| `FLOOR 25` | 15 | Durchhalten | Lager (Segen, Waffe) |
| `FLOOR 27` | 16 | Kurier | Kameras, Wachraum |
| `FLOOR 28` | 17 | Halten | Geisel (Segen) |
| `FLOOR 30` | 18 | Kurier | Lager (Kern), Kameras, Wachraum |
| `FLOOR 32` | 19 | Abschalten | Geisel (Kern) |
| `FLOOR 34` | 20 | Halten | Geisel (Leben) |
| `FLOOR 36` | 21 | Durchhalten | |

Die Lobby und das Dach bleiben, wie sie sind. In eine Etage kommt das alles mit `auftrag`, `lagerraum`, `geisel`, `kamera` und `pult` (`src/game/turm/bau.ts`).

Etappe 2 und 3 stehen noch aus.
