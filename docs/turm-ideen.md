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
| 4 | [Kampf auf dem Lastenaufzug](#4-kampf-auf-dem-lastenaufzug) | offen, als Nächstes vorgeschlagen | groß |
| 5 | [Ein Fürst in der Mitte](turm-mechaniken.md#der-fürst-im-becken) | **fertig**, auf `FLOOR 19` | |
| 6 | [Geld](turm-mechaniken.md#geld) und ein [Laden im Aufzug](turm-mechaniken.md#der-laden-im-aufzug) | **fertig** | |
| 7 | [Durch die Lüftung](turm-mechaniken.md#durch-die-lüftung) | **fertig**, als `FLOOR 31` | |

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

### Kleinere Punkte

- **Der Turm ist zum Testen absichtlich leerer:** Ausgewogen ist er noch nicht, und auf der zweiten Stufe war er viel zu schwer. Bis zum eigentlichen Balancing senkt `src/game/turm/probe.ts` je Stufe, wie viele kommen und wie hart sie treffen: 40 % der Menge auf der ersten, 50 % auf der zweiten, 70 % auf der dritten, die vierte bleibt, wie die Etagen gedacht waren. Das gilt für Wellen und feste Trupps. Kuriere, Jäger und Fürsten kommen weiter einzeln, ihr Leben bleibt gleich. `?andrang=0.3` probiert eine andere Menge aus. Auf acht Etagen schaffte ein absichtlich ungeschickter Autopilot auf der zweiten Stufe vorher 15 von 24 Läufen, jetzt 24 von 24. Am Ende der Etagen mit Fürsten, auf `FLOOR 36` und auf dem Dach fällt er noch öfter. Die übrigen Zahlen in dieser Liste stammen aus der Zeit davor und vom normalen Autopiloten, der viel besser zielt als ein Mensch.
- **Hinterhalte und Sprinkler beim Spielen beurteilen:** Reicht die Warnzeit, und ist der Stromschlag zu stark? Er nimmt jedem im Nassen gleich viel, und kleine Gegner sterben daran. Stellschrauben: `WARNT` in `hinterhalt.ts`, `BRUT` und `SELBST` in `sprinkler.ts`.
- **Den Jäger beim Spielen beurteilen:** Macht er Druck, ohne zu nerven? Wenn ja, passt er auf ein bis zwei weitere Etagen, nie dorthin, wo ein Fürst wartet. Stellschrauben: `hp` in der Etage, `NAH`, `FERN`, `TRIFFT` und `SANFT` in `jaeger.ts`. Auf der mittleren Schwierigkeit kam der Autopilot auf `FLOOR 36` mit ihm ungefähr so oft durch wie ohne ihn (8 von 12 gegen 6 von 8 Läufen).
- **Den Wärter beim Spielen beurteilen:** Ist die Flut zu dicht, kommt sie zu oft, und merkt man, dass das große Becken bis zuletzt hält? Stellschrauben: `flut` und `mist` in `aquarium.ts`, `fuerst` (seine Stärke) in `etagen/index.ts`. Der Autopilot brauchte auf der mittleren Schwierigkeit 70 bis 110 Sekunden für ihn; beim Archivar sind es gut 20, beim Croupier rund 120.
- **Die Lüftung beim Spielen beurteilen:** Findet man mit dem Luftzug allein hindurch, kommt genug nach, und stören die kleinen Ventilatoren mehr, als sie Spaß machen? Stellschrauben: `TAKT`, `DRAENGT` und `VOLL` in `lueftung.ts`, der Vorrat an Trupps in `kanal.ts`, `STEHT` und `HAELT` in `propeller.ts`. Der Autopilot kennt den Weg und brauchte 43 bis 119 Sekunden, auf allen drei Stufen kam er durch (14 von 14 Läufen). Wer den Weg sucht, braucht länger und bekommt mehr Trupps. Ist es zu leicht oder zu kurz, dann zuerst `TAKT` senken.
- **Preise im Laden beim Spielen beurteilen:** Kommt man auf zwei bis drei Dinge pro Fahrt, und fällt die Wahl schwer? Stellschrauben: `JE` und `LOHN` in `kasse.ts`, `WAFFEN_PREIS`, `KISTE` und `segenPreis` in `laden.ts`. Gemessen mit einem ungeschickten Autopiloten, der selbst einkauft, aber nicht überlegt:
  - Eine Etage bringt auf allen Stufen fast gleich viel: rund 400 $ in der Lobby, 300 bis 1250 $ bis `FLOOR 11`, 900 bis 2900 $ bis `FLOOR 28`, oben bis 3700 $. Davon kauft er bis `FLOOR 21` im Schnitt gut zwei Waffen oder Segen pro Fahrt (1 bis 3,5), unten dazu oft eine Kiste Munition.
  - **So schwer wie vorher:** Auf der dritten Stufe fiel er mit dem Laden 16-mal in zwölf Aufstiegen, mit dem früheren Gratis-Segen je Etage 8-mal in sechs, also gleich oft. Ganz ohne Segen und Einkauf waren es 23 Tode in sechs, und einer kam nicht oben an. Gestorben wird fast nur auf den ersten vier Etagen.
  - Um `FLOOR 23` hat er alle Segen, mit dem Gratis-Segen war es um `FLOOR 27`. Danach gibt es nur noch Höchstleben und Lebenslichter, und es bleiben am Ende rund 8000 $ liegen. Das liegt auch an der **Seelenschale am Waffenschrank**: Sie verschenkt weiter ein bis zwei Segen je Etage. Soll man länger sparen müssen, dann zuerst dort ansetzen.
- **Autopilot:** Er bleibt gelegentlich an einem geschafften Kampfplatz stehen, obwohl das Tor offen ist (`FLOOR 13`; auf `FLOOR 09` stand er in einem von 29 Läufen ohne lebende Gegner still), oder beendet das Gefecht an den offenen Schächten nicht (`FLOOR 36`). Dann den Lauf wiederholen. Eine Ursache ist seit `FLOOR 31` behoben: Er suchte Munition nach Luftlinie, auch durch Wände, und pendelte. Im letzten Durchgang schaffte er alle 23 Etagen auf Anhieb.
- **Alarm beim Spielen beurteilen:** Löst man den dritten Alarm irgendwann absichtlich aus? Wenn nicht: mehr Lohn oder ein kürzerer Lockdown. Gemessen ist er bisher nur grob, mit ein bis zwei Läufen des Autopiloten je Stelle.
- **Schrotflinten im Turm:** Schrot- und Doppelflinte trafen bis dahin nur Gegner, aber keine Scheiben, Kameras, Ventile und Anlagen. Jetzt zählt jedes Korn. Beim Spielen prüfen, ob sie Aufträge wie „Abschalten“ zu schnell machen.
- **Ein Gegner, der selbst Alarm gibt:** zurückgestellt. Kameras und Lichtschranken sind vorerst genug Auslöser.

## Umgesetzt

| Was | Wo es steht |
| --- | --- |
| 23 Etagen von der Lobby bis zum Dach, Stadtblick, gläserner Aufzug, Spielstand, Hausherr am Funk | README |
| Umgebung: Glas, Gasflaschen und Fässer, Tanks, Kronleuchter, Spielautomaten, Dampfventile, Schaltkästen, Lichtschranken, Förderbänder, Geschütze, Gegengewichte, offene Schächte | README |
| Aufträge: Halten, Abschalten, Kurier, Durchhalten | `turm-mechaniken.md` |
| Keycards, verschlossene Lager, seltene Kerne | `turm-mechaniken.md` |
| Geiseln | `turm-mechaniken.md` |
| Kameras, Wachräume mit Pult | `turm-mechaniken.md` |
| Mechaniken über alle Etagen verteilt und verbunden | `turm-mechaniken.md`, „Was ineinandergreift“ und „Stand“ |
| Alarm in drei Stufen mit Lockdown, eigener Trupp je Etage | `turm-mechaniken.md`, „Der Alarm“ |
| Hinterhalte aus Decke, Glas und Aufzug auf 13 Etagen | `turm-mechaniken.md`, „Hinterhalte“ |
| Sprinkleranlage, nasser Boden und Strom aus dem Schaltkasten auf 9 Etagen | `turm-mechaniken.md`, „Sprinkleranlage“ |
| Der Jäger auf `FLOOR 20` und `FLOOR 36` | `turm-mechaniken.md`, „Der Jäger“ |
| `THE KEEPER`, der Fürst im Becken auf `FLOOR 19` | `turm-mechaniken.md`, „Der Fürst im Becken“ |
| Geld für Gegner, Etagen und Geiseln, der Laden im Aufzug mit Waffen, Munition und Segen | `turm-mechaniken.md`, „Geld“ und „Der Laden im Aufzug“ |
| `FLOOR 31`, durch die Lüftung: Labyrinth mit Nachschub statt Wellen, Ventilatoren, steckengebliebener Aufzug | `turm-mechaniken.md`, „Durch die Lüftung“ |

## Verworfen

| Was | Warum |
| --- | --- |
| Schildwache, ein Wachmann mit Panzerschild | vorerst keine neuen Gegner |
| Wahl im Aufzug zwischen zwei Etagen | der Turm führt von einer Etage zur nächsten, und das soll so bleiben |

## Ausprobieren und prüfen

- `?turm=12&station=4` springt an den Ort (Etage 1 bis 23 in der Reihenfolge der Tabelle in `turm-mechaniken.md`), `&stufe=1` macht es leicht.
- `?debug&bot&turm=12&t=900&stufe=1` lässt den Autopiloten 900 Sekunden vorspulen. Steht danach die Fahrt zur nächsten Etage im Bild, ist die Etage zu schaffen. Nach jeder Änderung an einer Etage laufen lassen.
- `?turm=5&fahrt&geld=800` beginnt im Aufzug mit offenem Laden. `?sim=3&turm=1&bis=23&turn=2&noise=0.3&rammen=0&stufe=3` lässt einen ungeschickten Autopiloten dreimal durch den ganzen Turm steigen und einkaufen und nennt je Etage Geld, Käufe, Segen und Tode (rund eine Minute). `&laden=0` und `&laden=segen` zeigen zum Vergleich, wie es ohne Laden ist.
- `npx tsc --noEmit -p .`, `npm run build` und `npm run smoke` (rund fünfeinhalb Minuten), denn vieles ist gemeinsamer Code mit den Arenen.
