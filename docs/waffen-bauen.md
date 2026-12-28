# Neue Waffen bauen

So entstehen die Waffen, die man im Turmsturm in der Hand hält – und so baut man die nächste. Wie bei den Gegnern
([`gegner-bauen.md`](gegner-bauen.md)) malt niemand Einzelbilder: Eine Waffe ist ein Bausatz aus Flächen, die Hände haben ein
Skelett, und ein Ablauf sagt, wann was wo ist. Der Zeichner macht daraus Pixelbilder.

```
npm run waffe                                   # alle Waffen, ihre Abläufe, Zeit je Bild
npm run waffe -- bogen adler                    # jede Bewegung Bild für Bild
npm run waffe -- bogen adler schuss laden:4-9 --zoom 6
npm run waffe -- gif adler                      # alle Bewegungen in Spielgeschwindigkeit
npm run waffe -- szene                          # im Spiel gefilmt (weitere Schalter: Kopf von scripts/waffe.mjs)
npm run waffe -- szene --doppel                 # ... mit einer Pistole in jeder Hand (--flinte, --mp, --mps: mit den anderen)
```

## 1 Drei Regeln

Daran sind frühere Fassungen gescheitert. Sie gelten für jede Waffe.

**Gleiche Pixel wie der Rest.** Ein Punkt der Zeichnung ist im Spiel `korn` Bildpunkte breit: im Turm zwei, so grob wie ein Gegner,
der vor einem steht, beim Relikt der Arenen einer, so fein wie Schrift und Anzeige (es steht in [`waffensystem.md`](waffensystem.md);
diese Anleitung gilt den Waffen des Turms). Waffe, Hände, Mündungsfeuer, Rauch und Hülsen haben alle dasselbe Korn, und
Abstände rasten darauf ein (`grid` in `hud/hand.ts`). Fein gezeichnet wirkt eine Waffe wie ein Modell, das vor dem Spiel
klebt – egal, wie schön sie für sich aussieht. Deshalb: eine ebene Fläche hat genau einen Ton. Keine Verläufe, keine
Spiegelungen, keine Schrift, keine Muster unter zwei Punkten. Einzelheiten sind Linien von einem Punkt Breite (`strich`).

**Die Waffe zeigt aufs Fadenkreuz.** Die Drehung in Ruhe setzt man nie von Hand. Man wählt nur den Platz, `zielen()` rechnet:

```ts
const P: V3 = [20, -10.5, 40];                  // rechts, unten, vorn (cm)
const R = zielen(P, [0, MUENDUNG[1], 0], 4);    // Laufachse, Neigung
```

Es genügt nicht, dass die Verlängerung des Laufs durch die Bildmitte geht. Das Auge verlängert *alle* Kanten, Oberseite,
Unterseite, Visierlinie, und sieht dorthin, wo sie zusammenlaufen. Steht die Waffe schräg im Raum, um mehr von ihrer Seite zu
zeigen, liegt dieser Punkt weit neben dem Fadenkreuz, und es sieht aus, als schieße man links vorbei. Deshalb steht sie fast
gerade nach vorn. Mehr Seite zeigt man, indem man sie weiter nach außen und nach unten setzt, nicht durch Drehen: Die Mündung
der Pistole liegt 41 Punkte rechts und 20 unter dem Fadenkreuz. `npm run waffe` sagt, wohin eine Waffe zeigt, und warnt.
Die Anzeige hängt sie an die Bildmitte, nicht an den Rand, sonst stimmt es nur auf einem Schirm.

**Hände sind Hände.** Sie haben ein Skelett mit echten Maßen (`hand.ts`): vier Mittelhandknochen, drei Glieder je Finger,
Daumenballen. Eine `Handform` sagt nur, wo das Handgelenk sitzt, wohin die Hand zeigt und wie weit jeder Finger gebeugt ist.
Nie einzelne Glieder frei in den Raum setzen: daraus werden Röhren.

Links ist der gespiegelte Platz für eine zweite Waffe (Abschnitt 6). Die Munition steht deshalb unten in der Mitte: Dort ist im
Stehen, beim Rückstoß und fast das ganze Nachladen über frei. Hält die linke Hand eine lange Waffe vorn, rückt die Anzeige ein Stück
nach links (`single(…, left)` in `hud/rounds.ts`).

## 2 Der Weg zum Bild

```
Haltung ──▶ waffe() + hand() ──▶ Bank.zeichne() ──▶ Handwaffe.sprite() ──▶ hud/<waffe>.ts
Werte       Flächen + Fleisch     Pixelbild          Atlas, beim ersten Mal   Ort, Licht, Feuer, Hülsen
```

| Datei in `src/art/waffen/` | Aufgabe | anfassen? |
| --- | --- | --- |
| `bank.ts` | der Zeichner: Flächen, Linien, Fleisch, Licht in Stufen, Schatten, Kontur; `korn`, `zielen` | selten |
| `fleisch.ts` | Hände als Abstandsfeld: Knochen, die weich ineinander übergehen | selten |
| `hand.ts` | Skelett der Hand, Nägel, Arm, Ärmel, Armbanduhr | für andere Hände oder Handschuhe |
| `waffe.ts` | aus Haltungen werden Bewegungen, aus Bewegungen Bilder | nein |
| `vorrat.ts`, `gehilfe.ts` | zeichnen alle Bilder, bevor man sie braucht; im feinen Korn ein Worker | **neue Waffe in `WAFFEN` eintragen** |
| `feuer.ts` | Mündungsfeuer, Rauch, fliegende Hülse | für anderes Feuer |
| `munition.ts` | was man aufhebt: lose Patronen, Magazin, Schachtel, die Waffe selbst, je mit Drehbildern für den Flug | **je Waffe eine Sorte** |
| `adler.ts` | die Teile der Pistole und die Griffe der Hände | **je Waffe eine solche Datei** |
| `adler-ablauf.ts` | ihre Haltungen und Bewegungen | **je Waffe eine solche Datei** |
| `doppel.ts` | was Waffen teilen, die es für jede Hand gibt: spiegeln, Mündung und Auswurf am Platz (`platz`) | nein |
| `adler-doppel.ts`, `wespe-doppel.ts` | eine in jeder Hand | nur, wenn es sie doppelt gibt |
| `keiler.ts`, `keiler-ablauf.ts` | die Flinte: das Vorbild für alles Lange, das beide Hände braucht | |
| `wespe.ts`, `wespe-ablauf.ts` | die Maschinenpistole: das Vorbild für Dauerfeuer | |

Dazu, je Waffe: `game/weapons/<waffe>.ts` (was sie tut), `hud/<waffe>.ts` (im Bild), `klang/<waffe>.ts` (Geräusche, abgespielt mit
`sfx.play`). Für alle gemeinsam: `hud/hand.ts` (Wiegen, Licht, Feuer, Rauch, fliegende Hülsen), `hud/rounds.ts` (Patronen und Vorrat),
`game/weapons/casings.ts` (Hülsen), `game/weapons/blow.ts` (Zuschlagen).

**In den Gürtel.** `game/weapons/belt.ts` weiß, was der Spieler trägt und welche Waffe in der Hand liegt. Eine neue Waffe erfüllt dort
`Weapon` und kommt an drei Stellen dazu: im Konstruktor von `rules/tower.ts` (als letzte in `guns`, ihr Platz ist ihre Ziffer; dazu
eine Zeile in `arrive`), in `VIEW` in `hud/belt.ts` (zeichnen, Munition, Umriss für „die anderen“) und in `testArms` (`dev/switches.ts`)
zum Ausprobieren. `suits` sagt dem Autopiloten, wann sie taugt; er greift zu der mit dem höchsten Wert. Wechseln, Ziffern, Mausrad, Antippen und das Greifen zur anderen, wenn eine leer ist, gehen dann von selbst.

**Viele Patronen.** Ab etwa zehn Schuss passen sie nicht mehr nebeneinander in die Anzeige. `rows: 2` im `Look` stellt sie in zwei Reihen,
dazu ein kleineres Bild je Patrone (`hud/smg.ts`).

**Eigene Munition.** Eine neue Sorte braucht drei Einträge: ihren Namen in `Sorte` und ihre Bilder in `ART` (`munition.ts`; andere Farbe
der Schachtel, damit man sie von weitem unterscheidet), ihre Zahlen in `AMMO` (`game/weapons/ammo.ts`: Anfangsvorrat, Höchstmaß, was
eine wert ist, wie viel in jedem Fund steckt) und, sobald man die Waffe hat, ihre Sorte im `Bearer` (`rules/tower.ts`; er sagt der
Munition, was der Spieler trägt). Ein Fund der Art `waffe` ist die Waffe selbst: Wer sie noch nicht hat (`wants`), bekommt sie (`arm`),
sonst nur ihre Kugeln; wer sie fallen lässt, steht in `ARMED` – am besten einer, der sie sichtbar trägt. Drops, Depot, Aufheben und Radar
gehen dann von selbst. Die Waffe holt sich mit `store.load(sorte, n)`, was sie braucht.

Jede Sorte hat ihre eigene Kasse. Als sich alle eine teilten, nahm jede Schrotpatrone der Pistole eine Kugel weg, und mit zwei Waffen
stand man schlechter da als mit einer.

## 3 Die Waffe

Raum der Waffe in cm: **x rechts, y oben, z zur Mündung**, Ursprung hinten auf Höhe des Laufs. Echte Maße nehmen.

| Aufruf | Form |
| --- | --- |
| `b.teil(q, stoff, { group, tex })` | neues Teil; liefert die Nummer `k` für alles Weitere |
| `b.platte(k, [[z, y], …], x0, x1)` | Umriss von der Seite, quer durchgezogen. Nur nach außen gewölbt, sonst aufteilen |
| `b.strang(k, [{ z, q: [[x, y], …] }, …])` | Querschnitt, längs durchgezogen (Schlitten, Lauf) |
| `b.quader`, `b.rohr` | Kasten; Röhre oder Kegel |
| `b.strich(k, a, b, stufe)` | Linie auf der Oberfläche, `stufe` heller (+) oder dunkler (−). Rillen, Fugen, Glanzkanten |

- **Stoff**: `ramp` von dunkel nach hell (4–6 Töne), `blank` 0–0,6 = Härte des Lichts, `tief` = dunkler.
- **Gruppen**: gleiche Nummer = keine Trennlinie. Die Waffe hat Nummern unter 100, die rechte Hand 100, die linke 120.
- **Schräge Kanten** oben an Schlitten und Lauf fangen das Licht: Sie machen aus einem Kasten Metall.
- Zwischen Rillen mindestens 1,1 cm lassen, sonst verschmieren sie.

**Ein Lauf wirkt krumm,** sobald etwas seine Kante bricht, denn von hinten sieht man ihn stark verkürzt: Kühlrippen, dicke Reife und ein Trichter an
der Mündung werden zu Gelenken. Also ein glattes Rohr, gleich dick bis vorn, Schmuck längs statt quer, höchstens ein schmaler Reif. Ein Bündel,
das sich dreht, bleibt immer mit einem Lauf oben stehen (`Lead.update`), sonst sieht es verbogen aus.

## 4 Die Hände

Raum der Hand in cm: **x zur Daumenseite, y zu den Fingern, z zum Handrücken**, Ursprung = Handgelenk.

```ts
const AM_GRIFF: Handform = {
  o: [0.3, -5.4, -7.9],              // Handgelenk (Raum der Waffe)
  hin: [0.2, -0.19, 0.96],           // dorthin zeigt die Mittelhand
  ruecken: [0.98, 0.04, -0.2],       // dorthin der Handrücken
  finger: [[4, 22, 34, 0], …],       // Zeige- bis kleiner Finger: Knöchel, Mitte, Ende gebeugt; gespreizt (Grad)
  daumen: [[…], […], […]],           // Richtung seiner drei Glieder (Raum der Hand)
  nagel: [0.8, 0, -0.6],             // wohin der Daumennagel schaut: weg von dem, was er drückt
};
```

- **Ort finden**: Der Knöchel des Mittelfingers liegt 9 cm vor dem Handgelenk. Erst ihn an die Waffe legen, dann zurückrechnen.
- **Umfassen**: Die Beugungen eines Fingers ergeben zusammen gut 180°, dann liegt die Kuppe auf der anderen Seite des Griffs.
- **Griffe** höchstens 2,6 cm breit und gut 5 cm tief, sonst reichen die Finger nicht herum.
- `zwischen(a, b, t)` geht von einer Form in eine andere über.
- `arm(f, handgelenk, ellbogen, uhr)`: Der Ellbogen liegt weit unter dem Bild. Er führt den Arm nach unten hinaus, nicht quer
  durchs Bild.
- **Kleines in der Hand** (Patrone, Magazin) muss man sehen: Handfläche zum Spieler, das Ding quer auf den Fingern. Zeigt der
  Handrücken zu ihm, verschwindet es dahinter (`AN_PATRONE` in `keiler.ts`).
- **Der Daumen der stützenden Hand** drückt seitlich an die Waffe. Zeigt er nach oben oder nach vorn, sieht es aus wie „alles klar“ oder
  wie ein Fingerzeig (`AM_SCHUTZ` in `wespe.ts`).

## 5 Die Bewegung

Eine `Haltung` ist ein Satz Werte (Ort, Drehung, Schlitten, Abzug, linke Hand …). Ein `Ablauf` hat je Wert eine eigene Spur und
sagt, zu welchen Zeiten es ein Bild gibt:

```ts
schlitten: [[0, 0, 'gleich'], [0.03, 1], [0.075, 1, 'an'], [0.14, 0]],   // Zeit (s), Wert, wie es weitergeht
```

`weich` schwingt, `gleich` läuft gerade, `an` fällt, `ab` schnellt los, `halt` springt. Schnelle Augenblicke brauchen dichte
Bilder (alle 0,035 s), ruhige alle 0,05–0,06 s. Haltungen neben der Ruhe schreibt man mit `neben(P, …)`: So wandert alles mit,
wenn die Waffe einen anderen Platz bekommt.

**Dauerfeuer** ist ein kurzer `schuss`, der immer wieder von vorn beginnt: Man sieht nur seine ersten zwei, drei Bilder. Immer dieselben
sehen aus, als hinge das Bild. Die Maschinenpistole hat deshalb drei, die in verschiedene Richtungen rucken und reihum drankommen
(`SCHUESSE`), dazu steigt sie langsam hoch (`heat` in `hud/smg.ts`). Der Klang bleibt je Schuss kurz und trocken, sonst wird aus der
Garbe ein Rauschen; der Hall kommt einmal, wenn der Abzug los ist (`tail`).

**Hand und Waffe getrennt.** Beim Wirbeln um den Finger bleibt die Hand stehen, und die Waffe dreht sich um einen Zapfen im Abzugsbügel
(`wirbel`, `locker`, `ZAPFEN` in `wespe*.ts`).

Was in Schussrichtung läuft, sieht man in Ruhe kaum: Der Vorderschaft der Flinte bewegt sich vom Auge weg und wieder zurück. Dafür
kippt sie beim Durchladen um 15° zur Seite (`RP`, `RR` in `keiler-ablauf.ts`). In Bewegung darf eine Waffe schräg stehen, nur in Ruhe nicht.

Pflicht: `ruhe`, `leer`, `ziehen`, `schuss`, `letzter` (Verschluss bleibt offen), `laden`, `ladenLeer`, dazu `klick` und `hieb` (ohne
Munition klickt sie nur, und man schlägt mit ihr zu), `weg` und `her` (Wechsel). Lädt sie Patrone für Patrone, wird aus `laden` eine
Schleife: `laden` (in Stellung), `patrone` (so oft wie nötig), `fertig` bzw. `fertigLeer` – so kann man jederzeit abbrechen. Was dabei im Spiel
geschieht (Klick, Hülse, Magazin fällt, Patronen sind drin), steht mit Zeiten in `BEATS` der Waffenklasse. Die Hülse fliegt erst, wenn
der Verschluss offen ist.

Bilder kosten rund 10 ms. Sie entstehen auf Vorrat im Titel (`Face.prepare`), der Rest nebenbei im Spiel.

## 6 Eine in jeder Hand

- **Nicht spiegeln, neu zeichnen.** `LINKE` zeichnet dieselben Teile an der anderen Stelle, mit der linken Hand daran. Man sieht dann
  ihre rechte Seite: Alles, was dort liegt (Auswurf) oder auf beiden Seiten sein soll (Rillen, Fugen, Schaulöcher), muss auch dort
  gezeichnet sein. Gespiegelt sind nur die Bewegungen (`gespiegelt`), so wandern sie mit.
- **Das Licht kommt immer aus der Bildmitte** (`new Bank(-1)`): sonst liegt die Seite, die man von der linken sieht, im Dunkeln.
- **Keine Hand ist frei.** Was die Linke beim Laden tut, geht nicht mehr. Dafür gibt es `wechsel` und `wechselLeer` (Magazin fallen
  lassen, abtauchen, voll wieder hoch) und `heben` für den Augenblick, in dem man sie bekommt. Solange die Linke noch an der ersten
  Waffe zu tun hat, wartet die zweite (`settle` in `pistol.ts` und `smg.ts`).
- **Stützt die Linke sonst mit**, braucht auch die rechte eine einhändige Fassung (`RECHTE` in `wespe-doppel.ts`) und eine Bewegung,
  in der die Linke loslässt (`frei`). Was an jedem Platz gleich geht (Schuss, Klick, Schlag, weg, her), macht `einfach(P, R, EL)`.
- **Jede für sich:** Magazin, Bewegung und Pausen stehen je Waffe in `Piece` (`game/weapons/piece.ts`), Mündung und Auswurf in
  `HAND` bzw. `griffVon`. Beide zugleich zu laden sieht man besser, wenn die zweite einen Augenblick später folgt.
- **Die Anzeige rückt zusammen:** Wo sonst das Leben steht, ist jetzt eine Waffe. `Face.vitals` sagt, wohin es weicht, `duo` in
  `hud/rounds.ts` zeichnet die Patronen links und rechts.
- **Hülsen der linken** springen gerade hoch statt nach rechts, sonst fliegen sie im Dauerfeuer quer durchs Fadenkreuz.
- **Zwei sind viel stärker als eine.** Schwächer machen nimmt den Spaß; stattdessen schickt die Bande mehr (`FORCE` in
  `rules/tower.ts`: je Paar eine Stufe). Und zwei müssen etwas können, das eine nicht kann: Die Maschinenpistolen laden abwechselnd,
  ohne dass die Garbe abreißt.

## 7 Was sie kann

Eine Waffe braucht etwas, das keine andere kann, sonst bleibt sie stecken. Die Pistole fällt Schläger und Schützen mit einer Kugel, auf jede
Entfernung; eine Flinte, die aus der Nähe nur mehr Schaden macht, ist dagegen einfach langsamer. Erst der breite Kegel (mehrere auf
einmal) und der Druck, der alle davor taumeln lässt, haben ihr einen Platz gegeben. Die Maschinenpistole hält nieder: Wen sie trifft, der
kommt nicht zum Zielen, und sie trifft viele nacheinander. Erst überlegen, wann man zu ihr greifen soll, dann die
Zahlen setzen – und mit dem Autopiloten messen, ob er mit ihr mindestens so weit kommt wie ohne.

## 8 Fertig?

- `bogen` in jeder Bewegung angesehen, groß (`--zoom 6`): Finger am Griff, keine Lücken, keine Einzelpunkte
- `szene` neben einem Gegner angesehen: gleiches Korn, Licht passt, Hand und Munition überdecken sich nicht – auch im Helm
  (`&visier=1`, da ragt unten in der Mitte ein Bügel ins Bild) und im schmalen 4:3
- `npm run waffe` meldet „gut“, und im Spiel sieht man es: Alle Kanten laufen aufs Fadenkreuz zu
- Hülsen und Magazin fliegen heraus und liegen am Boden; Handy quer
- Balance: `?modus=turm&sim=4&stufe=pilger&turn=1.2&noise=0.45` (ein schwacher Schütze) gegen den Stand davor. `munition=` in
  jeder Zeile: Schüsse, gefunden, am Ende übrig, Sekunden ganz ohne, Hilfen vom Depot; `flinte=` und `mp=`: Kills, bis man sie
  hat, ihre Schüsse, Patronen am Ende (bei `mp=` zuletzt: Kills bis zur zweiten). Richtwert: ein genauer Schütze steht nie trocken da, ein wilder ein paar Mal je Durchgang. Mit `&simmax=1500`, sonst enden die Läufe nach 15 Minuten
- `npm run smoke`: die Arenen unverändert, für den Turm die Grundlinie erneuert; README
