# Der Turm: Ideen und Stand

Was für den Corvin Tower umgesetzt, geplant oder verworfen ist. Wer hier weiterbaut, fängt in diesem Dokument an:

- **Regeln und Einzelheiten** der gebauten Mechaniken: [turm-mechaniken.md](turm-mechaniken.md). Die „Regeln für den Spielfluss“ dort gelten auch für alles, was hier noch offen ist.
- **Wie der Turm funktioniert:** [README, „Der Turm“](../README.md#der-turm).

Ist etwas gebaut, wandert es hier in die Tabelle „Umgesetzt“, und die Einzelheiten kommen nach `turm-mechaniken.md`.

## Überblick

| Nr. | Idee | Stand | Aufwand |
| --- | --- | --- | --- |
| 1 | [Hinterhalte](turm-mechaniken.md#hinterhalte) | **fertig** | |
| 2 | [Sprinkleranlage](turm-mechaniken.md#sprinkleranlage) | **fertig** | |
| 3 | [Der Jäger](turm-mechaniken.md#der-jäger) | **fertig**, auf zwei Etagen | |
| 4 | [Kampf auf dem Lastenaufzug](#4-kampf-auf-dem-lastenaufzug) | offen, ein Stück für sich | groß |
| 5 | [Ein Fürst in der Mitte](turm-mechaniken.md#der-fürst-im-becken) | **fertig**, auf `FLOOR 19` | |
| 6 | [Geld und ein Laden im Aufzug](#6-geld-und-ein-laden-im-aufzug) | **für später**, erst nach Absprache | groß |
| 7 | [Durch die Lüftung](#7-durch-die-lüftung) | offen, als Nächstes vorgeschlagen | mittel |

## Phase: Entwicklung

Der Turm wird gerade spielerisch aufgebaut. Solange das so ist, gilt:

- **Nur dieser Turm zählt.** In alten Branches und Repositories liegt ein früherer Turm-Modus. Er wird ignoriert: nicht danach suchen, nichts daraus übernehmen. Maßgeblich ist, was im Hauptbranch steht.
- **Grafik darf einfach sein.** Neue Kacheln, Texturen und Sprites sind willkommen, aber ohne viel Feinarbeit. Man muss erkennen, was es ist, und es muss zum Rest passen. Die Details kommen nach dieser Phase.
- **Gegner nur aus dem Bestand.** Neue werden vorerst nicht erfunden und nicht gezeichnet.
- **Immer das klassische Waffensystem** ([README, „Die klassischen Waffen“](../README.md#die-klassischen-waffen)), nie das Relikt aus den Arenen.

## Was feststeht

- **Abwechslung aus vorhandenen Gegnern:** wer zusammen auftritt, wie und wo.
- **Von einer Etage zur nächsten.** Die Reihe ist fest: keine Abzweige, keine übersprungenen Etagen.
- **Ein Büroturm.** Neues kommt aus dem Alltag eines Hochhauses: Büros, Technik, Server, Heizung, Tresor.
- **Der schnelle Spielfluss geht vor.** Kein Suchen, kein Warten, kein Zurücklaufen.
- **Verteilen und verbinden.** Eine Mechanik gehört auf mehrere Etagen und soll mit anderen zusammenspielen. Kameras kehren ab `FLOOR 09` immer wieder.
- **Nicht rot.** Neue Zeichen und Effekte sind bernstein, cyan, grün, violett oder blau.
- **Horror, nicht gemütlich.**

## Offene Ideen

Die Hinweise unter „Andocken“ sind Vorschläge, wo der vorhandene Code passt, keine Vorgaben.

### 4. Kampf auf dem Lastenaufzug

Ein Kampfplatz innerhalb einer Etage: eine offene Plattform, die langsam durch den Schacht fährt. Von den Stockwerken, an denen sie vorbeikommt, springen Gegner auf. Der gläserne Aufzug zwischen den Etagen bleibt, wie er ist.

- **Warum:** ein Höhepunkt, den es nur in einem Turm geben kann.
- **Fair bleiben:** Wer über den Rand gerät, stürzt ab wie in den offenen Schächten. Man sieht rechtzeitig, an welcher Seite das nächste Stockwerk kommt.
- **Wo:** eine, höchstens zwei Etagen, etwa der Rohbau (`FLOOR 25`) oder der Maschinenraum (`FLOOR 36`).
- **Zu klären:** Fährt die Plattform wirklich, oder ziehen nur die Wände vorbei? Das zweite ist viel einfacher, und die Fahrt zwischen den Etagen macht es schon so (`fahrt.ts`).
- **Passt zu:** dem Auftrag „Durchhalten“, denn die Fahrt hat ein Ende.

### 6. Geld und ein Laden im Aufzug

**Für später, erst nach Absprache.** In den Etagen findet man Geld; im Aufzug zwischen den Etagen steht ein kleiner Laden, in dem man damit Munition oder Waffen kauft.

- **Warum:** Die Fahrt ist ohnehin eine Pause. Lager, Lockdown und Jäger bekommen einen weiteren Lohn.
- **Zu klären:** Preise und was verkauft wird, ohne dass die Waffen zu stark werden; ob die Fahrt mit dem Laden länger dauern darf oder man ihn einfach auslässt; das Geld muss in den Spielstand.
- **Bis dahin:** Belohnungen so anlegen, dass Geld später dazukommen kann.

### 7. Durch die Lüftung

Ein Labyrinth aus Lüftungsschächten, so groß, dass man aufrecht hindurchläuft. Es gibt dort keine Kampfplätze und keine Wellen: Es kommen immer wieder Gegner, und geschafft ist es, wenn man durch ist.

- **Warum:** Es ist der einzige Ort im Turm mit einem anderen Takt. Überall sonst heißt es Flur, Tor zu, Welle, Tor auf; hier heißt es: weiter.
- **Der Unterschied zu den Fluren:** Verwinkelte Zimmer hat jede Etage schon. Dort wartet aber nur, wer von Anfang an da ist. In der Lüftung kommt Nachschub, von hinten und aus den Seiten, und Stehenbleiben lohnt sich nicht.

Vorschläge für die Umsetzung:

- **Nie suchen:** Der Luftzug zeigt den Weg. Staub und Papier fliegen immer zum großen Ventilator am Ausgang. Lieber Schleifen als Sackgassen; eine Sackgasse ist kurz, und an ihrem Ende liegt etwas.
- **Wie sie kommen:** durch Gitter in der Decke (wie der Hinterhalt „Decke“) und aus Seitenschächten. Vorher dröhnt und beult sich das Blech. Nur Gegner aus dem Bestand, und zwar solche, die in die Enge passen.
- **Was sonst im Weg ist:** Ventile, die Dampf blasen, und Ventilatoren quer im Schacht, die man mit einem Schuss anhält. Durch Bodengitter sieht man in die Büros darunter.
- **Ende:** kein letztes Gefecht. Man hält den großen Ventilator an und geht hindurch.
- **Länge:** zwei bis drei Minuten.
- **Wo:** eine eigene kurze Etage, am besten `FLOOR 31`: Nach `THE CHAIRMAN` bleibt der Aufzug stecken, und man muss durch die Lüftung weiter. Die Folge der Etagen bleibt fest.
- **Zu klären:** Der Nachschub braucht eine Grenze, sonst kann man dort endlos Punkte sammeln. Bisher hängen Regie und Tore an Wellen, ein Ort mit Nachschub ohne Welle ist neu. Mit einer Etage mehr verschieben sich die Nummern für `?turm=`; alte Spielstände müssen trotzdem passen.
- **Passt zu:** Hinterhalten, Dampf und der Sprinkleranlage.

### Kleinere Punkte

- **Hinterhalte und Sprinkler beim Spielen beurteilen:** Reicht die Warnzeit, und ist der Stromschlag zu stark? Er nimmt jedem im Nassen gleich viel, und kleine Gegner sterben daran. Stellschrauben: `WARNT` in `hinterhalt.ts`, `BRUT` und `SELBST` in `sprinkler.ts`.
- **Den Jäger beim Spielen beurteilen:** Macht er Druck, ohne zu nerven? Wenn ja, passt er auf ein bis zwei weitere Etagen, nie dorthin, wo ein Fürst wartet. Stellschrauben: `hp` in der Etage, `NAH`, `FERN`, `TRIFFT` und `SANFT` in `jaeger.ts`. Auf der mittleren Schwierigkeit kam der Autopilot auf `FLOOR 36` mit ihm ungefähr so oft durch wie ohne ihn (8 von 12 gegen 6 von 8 Läufen).
- **Den Wärter beim Spielen beurteilen:** Ist die Flut zu dicht, kommt sie zu oft, und merkt man, dass das große Becken bis zuletzt hält? Stellschrauben: `flut` und `mist` in `aquarium.ts`, `fuerst` (seine Stärke) in `etagen/index.ts`. Der Autopilot brauchte auf der mittleren Schwierigkeit 70 bis 110 Sekunden für ihn; beim Archivar sind es gut 20, beim Croupier rund 120.
- **Autopilot:** Er bleibt gelegentlich an einem geschafften Kampfplatz stehen, obwohl das Tor offen ist (`FLOOR 13`; auf `FLOOR 09` stand er in einem von 29 Läufen ohne lebende Gegner still), oder beendet das Gefecht an den offenen Schächten nicht (`FLOOR 36`). Dann den Lauf wiederholen.
- **Alarm beim Spielen beurteilen:** Löst man den dritten Alarm irgendwann absichtlich aus? Wenn nicht: mehr Lohn oder ein kürzerer Lockdown. Gemessen ist er bisher nur grob, mit ein bis zwei Läufen des Autopiloten je Stelle.
- **Ein Gegner, der selbst Alarm gibt:** zurückgestellt. Kameras und Lichtschranken sind vorerst genug Auslöser.

## Umgesetzt

| Was | Wo es steht |
| --- | --- |
| 22 Etagen von der Lobby bis zum Dach, Stadtblick, gläserner Aufzug, Spielstand, Hausherr am Funk | README |
| Umgebung: Glas, Gasflaschen und Fässer, Tanks, Kronleuchter, Spielautomaten, Dampfventile, Schaltkästen, Lichtschranken, Förderbänder, Geschütze, Gegengewichte, offene Schächte | README |
| Aufträge: Halten, Abschalten, Kurier, Durchhalten | `turm-mechaniken.md` |
| Keycards, verschlossene Lager, seltene Kerne | `turm-mechaniken.md` |
| Geiseln | `turm-mechaniken.md` |
| Kameras, Wachräume mit Pult | `turm-mechaniken.md` |
| Mechaniken über alle Etagen verteilt und verbunden | `turm-mechaniken.md`, „Was ineinandergreift“ und „Stand“ |
| Alarm in drei Stufen mit Lockdown, eigener Trupp je Etage | `turm-mechaniken.md`, „Der Alarm“ |
| Hinterhalte aus Decke, Glas und Aufzug auf 13 Etagen | `turm-mechaniken.md`, „Hinterhalte“ |
| Sprinkleranlage, nasser Boden und Strom aus dem Schaltkasten auf 8 Etagen | `turm-mechaniken.md`, „Sprinkleranlage“ |
| Der Jäger auf `FLOOR 20` und `FLOOR 36` | `turm-mechaniken.md`, „Der Jäger“ |
| `THE KEEPER`, der Fürst im Becken auf `FLOOR 19` | `turm-mechaniken.md`, „Der Fürst im Becken“ |

## Verworfen

| Was | Warum |
| --- | --- |
| Schildwache, ein Wachmann mit Panzerschild | vorerst keine neuen Gegner |
| Wahl im Aufzug zwischen zwei Etagen | der Turm führt von einer Etage zur nächsten, und das soll so bleiben |

## Ausprobieren und prüfen

- `?turm=12&station=4` springt an den Ort (Etage 1 bis 22 in der Reihenfolge der Tabelle in `turm-mechaniken.md`), `&stufe=1` macht es leicht.
- `?debug&bot&turm=12&t=900&stufe=1` lässt den Autopiloten 900 Sekunden vorspulen. Steht danach die Fahrt zur nächsten Etage im Bild, ist die Etage zu schaffen. Nach jeder Änderung an einer Etage laufen lassen.
- `npx tsc --noEmit -p .`, `npm run build` und `npm run smoke` (rund fünfeinhalb Minuten), denn vieles ist gemeinsamer Code mit den Arenen.
