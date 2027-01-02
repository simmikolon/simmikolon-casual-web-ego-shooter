# Der Turm: neue Mechaniken

Was im Corvin Tower spielerisch dazugekommen ist und nach welchen Regeln. Wie der Turm sonst funktioniert, steht in der
[README](../README.md#der-turm); was noch offen, umgesetzt oder verworfen ist, in [turm-ideen.md](turm-ideen.md).

## Warum

23 Etagen, rund 60 Kampfplätze, und anfangs auf jedem dasselbe: Rolltor zu, alles töten, Rolltor auf. Die Etagen sehen verschieden aus und haben ihre eigenen
Gefahren, aber das **Ziel** wechselte nie. Mehr Etagen machen das nicht besser. Es brauchte wechselnde Aufgaben und Abzweige, die sich lohnen.

## Regeln für den Spielfluss

Der Turm ist ein schneller Shooter. Jede neue Mechanik muss sich daran messen lassen:

1. **Nie suchen.** Was man braucht, steht auf dem Radar und leuchtet im Raum. Keycards ja, minutenlanges Suchen nach Keycards nein.
2. **Nie zurücklaufen.** Karte, Tür und Belohnung liegen auf demselben Kampfplatz.
3. **Keine Extrataste.** Man geht hin, bleibt kurz stehen oder schießt darauf.
4. **Nie warten.** Kein Auftrag hat Leerlauf: Solange er läuft, kommt Brut. Nach höchstens einer Minute ist er vorbei.
5. **Optional heißt optional.** Wer Lager, Geiseln und Wachräume auslässt, kommt trotzdem nach oben, nur schwächer.
6. **Nicht überall.** Etwa jeder dritte Kampfplatz hat einen Auftrag, jede Etage ab der zweiten genau einen (`FLOOR 21` zwei, `FLOOR 31` keinen). Das reine Gefecht bleibt der Normalfall.
7. **Stärker wird man durch Auswahl, nicht durch Masse.** Das gilt auch im Laden: Für alles reicht das Geld lange nicht. Keine stärkeren Waffen, keine größeren Wellen zum Ausgleich.
8. **Eine Kombination gibt Druck oder eine Gelegenheit, nie einen weiteren Pflichtschritt.** An einem Ort treffen sich höchstens drei Dinge.
9. **Zeichen sind bernstein, cyan, grün oder violett**, nicht rot. Rot ist schon das Blut.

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
- Hingehen genügt. Lohn: ein **großer Batzen Geld**, ungefähr so viel, wie dort ein Segen kostet – oder **Leben** (ein Lebenslicht, sonst volle Heilung und mehr Höchstleben) oder ein **seltener Kern**, und dazu halb so viel Geld.
- Die eigenen Kugeln tun ihm nichts. Aufpassen zu müssen, würde bremsen.

### Sicherheitssysteme

- **Kameras** schwenken durch Flure. Wer zu lange in ihrem Kegel steht, löst Alarm aus (siehe unten). Ein Schuss genügt, und sie ist hin.
- **Wachräume** liegen in den Fluren mancher Etagen. Zwei Sekunden am Pult: Kameras und Lichtschranken gehen aus, der Alarm ist vorbei, die Geschütze wechseln die Seite.
- Wer durchrennt, kämpft gegen mehr. Wer abbiegt, hat es danach leichter.

### Hinterhalte

Die Brut kommt auch von dort, wo man nicht hinsieht. Jeder Hinterhalt kündigt sich an, mit einem Geräusch, einem Zeichen im Raum und einer kurzen Zeile, und jeder kommt nur einmal.

| Woher | Warnung | Was man tun kann |
| --- | --- | --- |
| **Decke** | Staub rieselt, am Boden wächst ein Schatten mit bernsteinfarbenem Rand (1,3 s) | Abstand nehmen und hinzielen. Steht man darunter, hält die Decke noch bis zu anderthalb Sekunden, danach landen sie auf der anderen Seite |
| **Glas** | hinter einer Scheibe stehen welche, und sie bekommt Risse (gut 1 s) | sie vorher zerschießen: Ist die Scheibe schon hin, ehe sie kommen, fällt der Hinterhalt aus |
| **Aufzug** | der Gong, das Licht über einer Aufzugtür blinkt (1,1 s), dann fährt sie auf | auf die Tür halten. In der Kabine liegt danach Munition |

- Ein bis zwei je Etage, kleine Trupps, im Aufzug am Ende höchstens fünf oder sechs.
- Im **Flur** löst man ihn aus, wenn man nahe genug ist und hinsieht. Am **Kampfplatz** kommt er mitten in der Welle, frühestens nach sieben Sekunden und nie näher als gut drei Schritte.
- In der Lobby und auf dem Dach gibt es keine, auch nicht dort, wo schon genug los ist (`FLOOR 09`, `11`, `15`, `19`, `20`, `23`, `27`). In der Lüftung auf `FLOOR 31` sind Gitter und Klappen der gewöhnliche Weg der Brut; dort dürfen sie mehrmals kommen.

### Sprinkleranlage

- An den Wänden sitzen Köpfe mit einem leuchtenden, cyanfarbenen Fässchen. Auslöser: ein **Schuss** darauf, eine **Explosion** im Raum, **Feuer** (wer brennt, und jeder Feuerball) oder der **Lockdown**.
- Es regnet neun Sekunden. Wer brennt, geht aus, und Feuerbälle verzischen. Der Boden wird nass und **spiegelt**, erst in Pfützen, dann ganz. Rund zehn Sekunden nach dem Regen ist er trocken; bis zum nächsten Mal füllt sich der Tank.
- Solange er nass ist, leuchten die **Schaltkästen** im Raum. Zerstört man einen, kriecht der Strom knisternd durchs Wasser, knapp eine Sekunde lang. Dann trifft der Schlag **alle im Nassen**, auch den Spieler. Wer fliegt oder gerade im Schub ist, bleibt verschont, und wer aus dem Raum ist, auch.
- Jeder Kasten schlägt nur einmal. Auf trockenem Boden entlädt er sich wie bisher in das, was in der Nähe steht.
- Niemand muss das benutzen: Es ist eine Falle, die man selbst stellt.

### Der Jäger

Auf `FLOOR 20` und `FLOOR 36` ist von der ersten Minute an einer hinter dem Spieler her, und er hört nicht auf.

- **Wer:** `THE WARDEN`, ein Schinder mit seinem Haken, in der Sicherheitszentrale; `THE FOREMAN`, ein Koloss, im Maschinenraum. Ein violetter Schein verrät sie, auf dem Radar stehen sie immer, und man hört ihre Schritte, bevor man sie sieht.
- **Langsamer als der Spieler**, auch wenn er weit zurückliegt und aufholt. Welle und Zorn machen ihn nicht schneller. Er schlägt dafür schwächer zu als seinesgleichen.
- **Rolltore halten ihn nur auf.** Fällt eines zwischen ihm und dem Spieler, kommt er davor an, schlägt dreimal dagegen, stemmt es hoch und schlüpft hindurch. Oben steht dann `HE IS AT THE SHUTTER`. Für den Spieler bleibt das Tor zu.
- **Der Koloss stürmt:** Er duckt sich, ein bernsteinfarbener Streifen zeigt, wohin, dann rennt er geradeaus und kann nicht anhalten. Eine Wand macht ihn gut zwei Sekunden benommen. Glas zerbricht, und wer von der Brut im Weg steht, wird umgerannt.
- **Ein Schacht** kostet ihn beim ersten Mal das halbe Leben, und er muss wieder heraufklettern. Beim zweiten Mal bleibt er unten.
- **Die Etage hilft:** Geschütze treffen ihn anderthalbmal so hart, Gegengewichte und Strom fünfmal, herabfallendes Eisen viermal. Man kann ihn aber auch einfach niederschießen.
- **Keine Welle wartet auf ihn.** Ist er nah, schickt die Regie dafür weniger nach.
- **Lohn:** ein Segen (`FLOOR 20`) oder ein seltener Kern (`FLOOR 36`), dazu zwei Herzen und Munition. Wer ihn nicht erlegt, lässt ihn beim Aufzug einfach stehen.

### Der Fürst im Becken

Fünf Fürsten warten im Turm: auf `FLOOR 13`, `19`, `23`, `30` und auf dem Dach. Der auf `FLOOR 19` ist der einzige, den man schon sieht, bevor er kommt.

- **Warum dort:** Das Aquarium liegt genau zwischen `FLOOR 13` und `FLOOR 23`, seine letzte Welle hatte keinen Auftrag, und die Etage kündigt von Anfang an etwas an, das im Wasser lebt.
- **Das Becken:** Am Ende des Saals steht ein großes Becken zwischen vier Pfosten. Darin treibt `THE KEEPER`, der Wärter, und sieht einem nach. Das Glas hält jeden Schuss aus.
- **Er klopft:** dreimal im Lauf der Welle, und jedes Mal werden die Risse größer. Ist die Welle fast geschafft, spritzt Wasser heraus, dann platzt das Becken. Der Schwall wirft die Brut um und spült den Spieler ein Stück weg, ohne ihn zu verletzen. Danach ist der Boden zwischen den Pfosten frei, und die Pfosten sind Deckung.
- **Die Flut:** Er ist der Nebelfürst aus den Arenen. Statt des Fluchrings ruft er hin und wieder die Flut: Türkisfarbener Nebel füllt den Saal, und man sieht nur noch ein paar Schritte weit. Auf dem Radar steht er weiter.
- **Seine Stärke** liegt zwischen der des Archivars und der des Croupiers. Die Fürsten und die Brut darüber sind dadurch nicht stärker geworden: Wie viel ein Fürst zählt, steht je Etage in `etagen/index.ts` (`fuerst`).
- **Lohn** wie bei jedem Fürsten: ein Segen, Herzen, Munition.

### Durch die Lüftung

`FLOOR 31` ist die einzige Etage ohne Kampfplatz und ohne Welle. Nach `THE CHAIRMAN` ruckt der Aufzug und bleibt stecken, und weiter geht es nur durch die Schächte. Sie sind so groß, dass man aufrecht hindurchläuft.

- **Immer weiter:** Überall sonst heißt es Flur, Tor zu, Welle, Tor auf. Hier gibt es kein Tor, das auf Tote wartet. Man ist durch, wenn man durch ist, gedacht sind zwei bis drei Minuten.
- **Der Luftzug zeigt den Weg:** Staub und Papier fliegen immer zum großen Ventilator am Ausgang. Der Balken oben zeigt, wie weit es noch ist. Die Schächte bilden Schleifen; die wenigen Sackgassen sind kurz, und an ihrem Ende liegt etwas.
- **Nachschub:** Alle paar Sekunden kommt ein Trupp durch ein Gitter in der Decke oder eine Klappe in der Wand, zwei von dreien von hinten. Vorher dröhnt und scheppert das Blech. Je weiter man ist, desto härter werden die Trupps; wer stehen bleibt, bekommt sie schneller.
- **Er geht aus:** 36 Trupps stecken in den Schächten, mehr nicht. Sind sechzehn aus der Brut auf einmal da, wartet der nächste Trupp. Endlos Punkte sammeln kann man nicht.
- **Kleine Ventilatoren** laufen quer im Schacht. Ein Schuss, egal aus welcher Waffe, hält einen für neun Sekunden an. Wer in einen laufenden gerät, wird verletzt und zurückgeworfen, die Brut wird zerhackt. Im Schub kommt man hindurch.
- **Der große Ventilator** am Ausgang saugt. Er braucht gut zwanzig Treffer oder ein paar Sprengungen, dann steht er für immer, und man geht zwischen den Flügeln hindurch zum Aufzug. Ein letztes Gefecht gibt es nicht.
- **Unterwegs:** Dampfventile, Bodengitter mit Blick in die Büros darunter, eine Filterkammer, der Luftwäscher mit Sprinklern und Schaltkästen, ein offener Schacht und eine Geisel (Leben).

### Geld

Wer fällt, bezahlt. Die Scheine fliegen einem zu, niemand muss sie einsammeln. Der Kontostand steht grün oben links neben der Zeit. Mit den Punkten hat er nichts zu tun.

| Wofür | Wie viel |
| --- | --- |
| **Gegner** | je gefährlicher, desto mehr: 2 $ je Punkt Gefährlichkeit (`cost`). Auf Stufen, auf denen weniger kommen, ist jeder entsprechend mehr wert |
| **Fürst, Jäger, Kurier** | 300, 200 und 40 $, auf jeder Stufe gleich, denn sie kommen immer einzeln |
| **Geschaffte Etage** | 150 $ in der Lobby, 10 $ mehr je Etage |
| **Volle Seelenschale** | 100 $ und 10 $ mehr je Etage (`KILL BONUS - $140`). Jeder Tote füllt die grüne Leiste unter dem Kontostand, meist ist sie ein- bis zweimal je Etage voll. In den Arenen gibt die Schale weiter Segen |
| **Geisel** | 400 $ und 50 $ mehr je Etage, wo es nur Geld gibt (`FLOOR 08`, `28`, `36`); 200 $ und 25 $ mehr je Etage zu Leben oder Kern |
| **Doppelter Fund** | Munition. Ist davon genug da, 40 % des Ladenpreises (`SHOTGUN SOLD - $60`) |

- Was man nicht ausgibt, bleibt. Wer stirbt, beginnt die Etage mit dem Geld, mit dem er sie betreten hat.
- `GREED` bringt im Turm zusätzlich ein Viertel mehr Geld je Gegner.

### Der Laden im Aufzug

Auf jeder Fahrt geht im gläsernen Aufzug der `COMPANY STORE` von selbst auf. Er ist aus dunklem Glas: Die Stadt zieht dahinter weiter vorbei, so lange man will. Erst wenn man ihn verlässt, fährt der Aufzug zu Ende, und der Hausherr spricht.

| Bereich | Was es gibt |
| --- | --- |
| **Waffen** | die fünf neuesten, die man noch nicht hat, auch das Paar für beide Hände und besondere Munition für eine Waffe, die man trägt. Die meisten gibt es, bevor sie irgendwo auf den Etagen liegen. 150 bis 700 $ |
| **Munition** | alles auffüllen, oder kistenweise, was am leersten ist. 40 bis 80 $ je Kiste |
| **Segen** | vier zur Wahl, einer davon immer zum Schub, jeder einmal je Fahrt. Der erste kostet 150 $, der zehnte rund 350, der zwanzigste rund 720. Gehen sie aus, gibt es mehr Höchstleben und ein Lebenslicht |

- **Überspringen:** `CONTINUE` ist vorgewählt, ein Druck genügt. `Esc`, `Q`, Rechtsklick und `B` tun dasselbe.
- **Bedienen:** links/rechts wechselt den Bereich, hoch/runter bewegt die Marke, Enter kauft. Maus und Finger tippen direkt an, was sie wollen.
- **Kein Segen mehr umsonst** nach jeder Etage. Was Fürsten, Lager, Jäger und Lockdown geben, bleibt geschenkt. Die Seelenschale gibt im Turm Geld.
- **Gespeichert** wird nach jedem Kauf. Wer im Laden aufhört, steht beim Weiterspielen wieder im Laden.
- **Vor `FLOOR 31`** fährt der Aufzug genauso lange weiter und bleibt erst stecken, wenn man den Laden verlassen hat.

### Was ineinandergreift

Nebeneinander allein macht noch keine Abwechslung. Interessant wird es, wo eines das andere verändert:

| Zusammen | Was passiert | Wo |
| --- | --- | --- |
| **Wachraum + Lager** | wer das Pult übernommen hat, braucht für das Lager keine Karte | 20, 30 |
| **Kurier + Lager** | der Kurier trägt beide Karten: das Rolltor und das Lager | 30 |
| **Anlagen + Kameras** | an den Anlagen hängen auch die Kameras desselben Saals; sind sie zerstört, gehen die aus | 09, 15, 21, 32 |
| **Kamera + Geisel** | über der Geisel wandert der Fleck einer Kamera: erst sie herunterholen oder im richtigen Augenblick hin | 19, 21, 32, 36 |
| **Kamera + Haltezone** | sie sieht dem Kreis zu: Wer sie hängen lässt, hält ihn auch gegen den Wachdienst | 21 |
| **Durchhalten + Lager** | der Aufzug kommt gleich, die Karte läuft herum: holen oder überleben? | 17, 25 |
| **Gefecht + Geisel** | sie kniet auf dem Kampfplatz selbst; im Treibhaus lässt man sie allein, solange man den Kreis hält | Lobby, 34 |
| **Alles + Laden** | Lager, Geiseln, Jäger und Lockdown lohnen sich doppelt: Wer abbiegt, kauft auf der nächsten Fahrt mehr | überall |
| **Lockdown + Auftrag** | die Welle geht weiter, und der Lockdown kommt obendrauf: am besten hebt man ihn sich für einen Flur auf | alle mit Kameras |
| **Sprinkler + Schaltkasten** | der Strom trifft den ganzen nassen Raum statt nur die Nächsten | 04, 09, 15, 17, 20, 21, 31, 32, 36 |
| **Gasflasche oder Feuerteufel + Sprinkler** | die Explosion und jeder Feuerball lösen den Regen aus, und der löscht sie | wie oben |
| **Lockdown + Sprinkler** | der Alarm stellt die Falle selbst: nasser Boden, und zwanzig Sekunden lang strömt die Brut hinein | 09, 15, 20, 21, 32, 36 |
| **Hinterhalt + Glas** | wer Scheiben vorher zerschießt, entschärft ihn | 04, 08, 17, 30 |
| **Jäger + Geschütze** | wer das Pult übernimmt, hetzt ihm die Geschütze auf den Hals | 20 |
| **Jäger + Schacht, Gegengewichte** | er rennt blind geradeaus: Man stellt sich so hin, dass der Schacht dazwischenliegt, oder lockt ihn unter das Eisen | 36 |
| **Jäger + Sprinkler** | der Strom im nassen Boden trifft ihn besonders hart | 20, 36 |
| **Ventilator + Brut** | läuft einer zwischen dem Spieler und der Brut, rennt sie hinein und wird zerhackt | 31 |
| **Geschütze + alles** | mit dem Pult schießen sie auf die Brut, auch auf den Kurier | 20 |

### Der Bogen nach oben

1. **Lobby bis `FLOOR 08`: kennenlernen.** Jede Etage zeigt höchstens einen Auftrag und eine Sache nebenbei. Keine Kameras.
2. **`FLOOR 09` bis `FLOOR 19`: das Haus sieht zu.** Kameras kommen dazu und bleiben. Zwei Dinge treffen sich.
3. **`FLOOR 20` bis `FLOOR 36`: alles greift ineinander.** Mehreres auf einer Etage, und eines hilft gegen das andere.
4. **Dach:** ein letztes Mal halten, damit jemand das Signal hört. Dann kommt der Hausherr.

Wo niemand eine Kamera hinhängen würde, hängt keine: im vergessenen Archiv, im Rohbau, in der Kapelle und im Garten. Das sind die Atempausen. Die Lüftung auf `FLOOR 31` ist das Gegenteil: kein Auftrag, kein Gefecht, aber auch keine Ruhe. Nachbarn haben nie denselben Auftrag.

### Der Alarm

Kameras und Lichtschranken melden, wen sie erwischen, und das Haus merkt es sich die ganze Etage lang. Drei Lampen unter dem Radar zeigen, wie weit es ist.

| Stufe | Was passiert |
| --- | --- |
| **1** | ein Trupp kommt nachsehen |
| **2** | zwei Trupps von zwei Seiten, die Leuchten werden bernsteinfarben |
| **3: LOCKDOWN** | das Licht geht halb aus, die Sirene läuft, Ventile blasen, Geschütze feuern doppelt so oft, und zwanzig Sekunden lang strömt nach, was das Haus hat |

- Es ist eine **Wette**: Wer den Lockdown übersteht, bekommt einen Segen, ein Herz und Punkte, und auf dieser Etage kommt danach niemand mehr. Wer aus dem Wachdienst fällt, hat doppelt so viel Munition dabei.
- Die Stufe **bleibt**, auch wenn der Trupp tot ist. Jede heruntergeschossene Kamera senkt sie um eins. Das Pult im Wachraum beendet alles sofort, aber ohne Lohn.
- Höchstens **ein** Lockdown je Etage, und nie mehr als rund ein Dutzend auf einmal. Es soll eng werden, keine Strafe sein.
- Keine neuen Gegner: Jede Etage schickt **ihren eigenen Trupp** aus denen, die es schon gibt (`wachdienst`).

## Stand

Alles oben ist gebaut. Zum Ausprobieren: `?turm=N&station=k` springt an den Ort, `&stufe=1` macht es leicht, `?turm=N&fahrt&geld=500` beginnt im Laden auf der Fahrt dorthin. Hinterhalte ohne „(Flur)“ kommen mitten in einer Welle.

| Etage | `?turm=` | Auftrag | Optional | Kameras | Hinterhalte | Sprinkler |
| --- | --- | --- | --- | --- | --- | --- |
| Lobby | 1 | | Geisel (Leben), im Gefecht | | | |
| `FLOOR 02` | 2 | Kurier | | | Aufzug (Flur), Decke | |
| `FLOOR 04` | 3 | Durchhalten | Geisel (Leben) | | Glas (Flur), Glas | Großraum |
| `FLOOR 06` | 4 | Halten | Lager (Kern) | | Aufzug (Flur), Decke | |
| `FLOOR 08` | 5 | Kurier | Geisel (Geld) | | Decke (Flur), Glas | |
| `FLOOR 09` | 6 | Abschalten | Wachraum | ja | | Saal |
| `FLOOR 11` | 7 | Durchhalten | Lager (Segen, Waffe) | ja | | |
| `FLOOR 13` | 8 | Halten | Geisel (Leben) | | Decke (Flur), Aufzug (Flur) | |
| `FLOOR 15` | 9 | Abschalten | Wachraum | ja | | Schaltraum, Pumpenhalle |
| `FLOOR 17` | 10 | Durchhalten | Lager (Kern), zugleich | | Glas (Flur), Decke | Halle der Tanks |
| `FLOOR 19` | 11 | Halten, am Ende ein Fürst | Geisel (Kern), bewacht | ja | | |
| `FLOOR 20` | 12 | Kurier | Lager (Kern), Wachraum, Jäger (Segen) | ja, und Geschütze | | Leitstand |
| `FLOOR 21` | 13 | Abschalten, Halten | Geisel (Leben), bewacht, Wachraum | ja | Decke (Flur) | Kaltgang |
| `FLOOR 23` | 14 | Kurier | Wachraum | ja | | |
| `FLOOR 25` | 15 | Durchhalten | Lager (Segen, Waffe), zugleich | | Decke (Flur), Decke | |
| `FLOOR 27` | 16 | Kurier | Wachraum | ja, und Lichtschranken | | |
| `FLOOR 28` | 17 | Halten | Geisel (Geld) | | Decke (Flur), Decke | |
| `FLOOR 30` | 18 | Kurier | Lager (Kern), zugleich, Wachraum | ja | Glas (Flur) | |
| `FLOOR 31` | 19 | keiner, hindurchkommen | Geisel (Leben) | | überall, als Nachschub | Luftwäscher |
| `FLOOR 32` | 20 | Abschalten | Geisel (Kern), bewacht | ja | Aufzug (Flur) | Stromversorgung |
| `FLOOR 34` | 21 | Halten | Geisel (Leben), zugleich | | Aufzug (Flur) | |
| `FLOOR 36` | 22 | Durchhalten | Geisel (Geld), bewacht, Jäger (Kern) | ja | Decke | Gegengewichte |
| Dach | 23 | Halten | | | | |

Das erste Gefecht in der Lobby hat keinen Auftrag: Dort lernt man erst einmal schießen. In eine Etage kommt das alles mit `auftrag`, `lagerraum`, `geisel`, `kamera`, `pult`, `hinterhalt`, `falscherAufzug`, `sprinkler`, `jaeger`, `grossbecken`, `lueftung`, `propeller`, `gitter` und `klappe` (`src/game/turm/bau.ts`).

Diese Trupps schickt der Alarm, abwechselnd:

| Etage | Wachdienst |
| --- | --- |
| `FLOOR 09` | Irrlichter und Ghule; Häscher |
| `FLOOR 11` | Schemen und Ghule; Häscher und Irrlichter |
| `FLOOR 15` | Feuerteufel und Wichte; Gerippe und Wichte |
| `FLOOR 19` | Unke und Häscher; Blählinge und Irrlichter |
| `FLOOR 20` | Häscher; Marodeur und Häscher |
| `FLOOR 21` | Gerippe und Irrlichter; Alb und Ghule |
| `FLOOR 23` | Marodeur und Wichte; Feuerteufel und Häscher |
| `FLOOR 27` | Marodeure; Gerippe und Wichte |
| `FLOOR 30` | Häscher und Glöckner; Marodeure und Wichte |
| `FLOOR 32` | Gerippe und Wichte; Schinder und Irrlichter |
| `FLOOR 36` | Gerippe und Wichte; Häscher; Koloss |
