# Der Turm: Ideen und Stand

Was für den Corvin Tower umgesetzt, geplant oder verworfen ist. Wer hier weiterbaut, fängt in diesem Dokument an:

- **Regeln und Einzelheiten** der gebauten Mechaniken: [turm-mechaniken.md](turm-mechaniken.md). Die „Regeln für den Spielfluss“ dort gelten auch für alles, was hier noch offen ist.
- **Wie der Turm funktioniert:** [README, „Der Turm“](../README.md#der-turm).

Ist etwas gebaut, wandert es hier in die Tabelle „Umgesetzt“, und die Einzelheiten kommen nach `turm-mechaniken.md`.

## Überblick

| Nr. | Idee | Stand | Aufwand |
| --- | --- | --- | --- |
| 1 | [Hinterhalte](#1-hinterhalte) | offen, als Nächstes vorgeschlagen | mittel |
| 2 | [Sprinkleranlage](#2-sprinkleranlage) | offen, zusammen mit 1 | mittel |
| 3 | [Der Jäger](#3-der-jäger) | offen | mittel |
| 4 | [Kampf auf dem Lastenaufzug](#4-kampf-auf-dem-lastenaufzug) | offen, ein Stück für sich | groß |
| 5 | [Ein Fürst in der Mitte](#5-ein-fürst-in-der-mitte) | offen | klein bis mittel |
| 6 | [Geld und ein Laden im Aufzug](#6-geld-und-ein-laden-im-aufzug) | **für später**, erst nach Absprache | groß |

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

### 1. Hinterhalte

Gegner kommen nicht nur aus der Pforte. Sie brechen durch eine Glaswand, fallen aus der Decke oder stürmen aus einem Aufzug, der plötzlich aufgeht.

- **Warum:** Flure sind berechenbar, und auf den Etagen ohne Kameras fehlt ein Gegenstück zum Alarm.
- **Fair bleiben:** Ein kurzes Zeichen warnt vorher: ein Gong am Aufzug, Risse im Glas, Staub, der von der Decke rieselt. Niemand erscheint direkt am Spieler.
- **Maß halten:** ein bis zwei je Etage, kleine Trupps, jeder nur einmal.
- **Wo:** zuerst Etagen ohne Kameras, etwa `FLOOR 02`, `04`, `06`, `08`, `13`, `17`, `25`, `28` und `34`; oben auch zusammen mit Kameras.
- **Andocken:** was in Fluren wartet (`lauer` in `turm.ts`), `Director.spawnPack`, `glas.ts`, `faellt.ts` (der wachsende Schatten als Vorbild für die Warnung).

### 2. Sprinkleranlage

Feuer oder ein Schuss auf einen Sprinklerkopf löst sie aus. Es regnet im Raum, der Boden wird nass, und Feuer geht aus. Trifft man dann einen Schaltkasten, steht die ganze nasse Fläche kurz unter Strom – für die Brut und für den Spieler.

- **Warum:** Sie verbindet, was schon da ist: Feuer, Gasflaschen, Schaltkästen. Und sie gibt dem Spieler eine Falle, die er selbst stellt.
- **Fair bleiben:** Nasser Boden glänzt deutlich, und vor dem Schlag knistert und blitzt er einen Augenblick lang in Cyan.
- **Maß halten:** nach einiger Zeit ist der Boden wieder trocken, und der Strom trifft nur einmal je Kasten.
- **Wo:** Büros und Technik, also Räume mit Schaltkästen. Nicht im Freien und nicht im Rohbau.
- **Verbinden:** Im Lockdown gehen die Sprinkler mit an.
- **Andocken:** `sprengt.ts` (Schaltkasten und seine Reichweite), `dampf.ts` (auslösen, laufen, laden), `alarm.ts`.

### 3. Der Jäger

Auf wenigen Etagen ist von Anfang an ein Koloss oder ein Schinder hinter dem Spieler her, durch Glas und Türen. Man kann ihn bekämpfen oder ihn in einen Schacht, unter ein Gewicht oder vor die Geschütze locken.

- **Warum:** Druck, der über mehrere Räume anhält, und eine Gelegenheit, die Umgebung zu benutzen.
- **Fair bleiben:** Man hört ihn, bevor man ihn sieht, und er steht auf dem Radar. Er ist langsamer als der Spieler.
- **Lohn:** sichere, gute Beute; später auch viel Geld (Idee 6).
- **Wo:** höchstens drei bis vier Etagen, nie dort, wo ein Fürst wartet.
- **Zu klären:** wie er durch die Rolltore zwischen den Stationen kommt, und dass eine Welle nicht auf seinen Tod wartet.
- **Andocken:** `ai/director.ts` (wer zum Ende einer Welle zählt), `glas.ts`, `mechanics/stationen.ts`, `mechanics/leere.ts`, `gewicht.ts`.

### 4. Kampf auf dem Lastenaufzug

Ein Kampfplatz innerhalb einer Etage: eine offene Plattform, die langsam durch den Schacht fährt. Von den Stockwerken, an denen sie vorbeikommt, springen Gegner auf. Der gläserne Aufzug zwischen den Etagen bleibt, wie er ist.

- **Warum:** ein Höhepunkt, den es nur in einem Turm geben kann.
- **Fair bleiben:** Wer über den Rand gerät, stürzt ab wie in den offenen Schächten. Man sieht rechtzeitig, an welcher Seite das nächste Stockwerk kommt.
- **Wo:** eine, höchstens zwei Etagen, etwa der Rohbau (`FLOOR 25`) oder der Maschinenraum (`FLOOR 36`).
- **Zu klären:** Fährt die Plattform wirklich, oder ziehen nur die Wände vorbei? Das zweite ist viel einfacher, und die Fahrt zwischen den Etagen macht es schon so (`fahrt.ts`).
- **Passt zu:** dem Auftrag „Durchhalten“, denn die Fahrt hat ein Ende.

### 5. Ein Fürst in der Mitte

Fürsten warten auf `FLOOR 13`, `23`, `30` und auf dem Dach. Auf den fünf Etagen zwischen `FLOOR 13` und `FLOOR 23` fehlt ein großer Kampf.

- **Was:** einer der vorhandenen Fürsten auf einer Etage dazwischen, mit einem Auftritt, der zu ihr passt. Zum Beispiel in den Laboren (`FLOOR 17`), wo ein großer Tank platzt.
- **Zu prüfen:** Abstand zum Fürsten auf `FLOOR 13`, und ob die Etage nicht zu lang wird. Nie zusammen mit einem Auftrag.
- **Andocken:** `fuersten` in der Etage und `fuerst: true` in `etagen/index.ts`.

### 6. Geld und ein Laden im Aufzug

**Für später, erst nach Absprache.** In den Etagen findet man Geld; im Aufzug zwischen den Etagen steht ein kleiner Laden, in dem man damit Munition oder Waffen kauft.

- **Warum:** Die Fahrt ist ohnehin eine Pause. Lager, Lockdown und Jäger bekommen einen weiteren Lohn.
- **Zu klären:** Preise und was verkauft wird, ohne dass die Waffen zu stark werden; ob die Fahrt mit dem Laden länger dauern darf oder man ihn einfach auslässt; das Geld muss in den Spielstand.
- **Bis dahin:** Belohnungen so anlegen, dass Geld später dazukommen kann.

### Kleinere Punkte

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

## Verworfen

| Was | Warum |
| --- | --- |
| Schildwache, ein Wachmann mit Panzerschild | vorerst keine neuen Gegner |
| Wahl im Aufzug zwischen zwei Etagen | der Turm führt von einer Etage zur nächsten, und das soll so bleiben |

## Ausprobieren und prüfen

- `?turm=12&station=4` springt an den Ort (Etage 1 bis 22 in der Reihenfolge der Tabelle in `turm-mechaniken.md`), `&stufe=1` macht es leicht.
- `?debug&bot&turm=12&t=900&stufe=1` lässt den Autopiloten 900 Sekunden vorspulen. Steht danach die Fahrt zur nächsten Etage im Bild, ist die Etage zu schaffen. Nach jeder Änderung an einer Etage laufen lassen.
- `npx tsc --noEmit -p .`, `npm run build` und `npm run smoke` (rund fünfeinhalb Minuten), denn vieles ist gemeinsamer Code mit den Arenen.
