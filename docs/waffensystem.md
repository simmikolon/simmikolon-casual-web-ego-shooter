# Ein Waffensystem für das ganze Spiel (Plan)

Stand: Schritt 1 ist gebaut und nach zwei Spielproben geändert (jeder Kern gehört in eine bestimmte Waffe, feineres Korn, Waffen so
stark wie die alten); er wartet auf das Urteil des Nutzers. Die Schritte 2 bis 6 sind Plan. Vor dem Umbau hatte das Spiel zwei Waffensysteme, die nichts voneinander wussten: das Arsenal der Gruft
(MG, Uzis, Sonderwaffen, Kerne, Rausch, Entladung) und den Gürtel im Turm (Adler, Keiler, Wespe mit Magazin und Munition). Daraus
wird eines.

**In einem Satz:** Waffe nehmen, ihren Kern rein, töten, bis sie glüht.

## 1 Was gilt

**Waffe = wie geschossen wird.** Der Adler ist die Startwaffe und geht nie aus. Dazu trägt man zwei weitere.

| Waffe | wozu | Munition |
| --- | --- | --- |
| Adler | auf jede Entfernung, durchschlägt | endlos (nur in den Arenen) |
| Keiler | räumt den Nahbereich, wirft zurück | Schrot |
| Wespe | Dauerfeuer, hält Gruppen nieder | 9 mm |
| Blitzwerfer (neu) | Dauerstrahl; je länger er am Ziel bleibt, desto weiter springt er über | Zellen |
| Plasmawerfer | schnelle Bolzen, brechen Schilde | Zellen |
| Raketenwerfer | Krater | Raketen |
| Kettensäge | ganz nah, heilt | Sprit |

MG, alte Uzis, alte Flinte und Granatwerfer fallen weg (der Adler mit Spreng kann fast dasselbe wie der Granatwerfer).

**Rausch = wie heiß die Waffe in der Hand ist.** Vier Stufen statt sechs, die Schwellen sind die von heute, nur die letzte liegt höher:

| Stufe | ab Hitze | heute | Waffe | Punkte |
| --- | --- | --- | --- | --- |
| Kalt | 0 | x1 | wie sie ist | x1 |
| Heiß | 0,12 | x2 | feuert und lädt schneller, dampft | x2 |
| Doppelt | 0,28 | x3, x4 | Adler und Wespe: eine zweite in die linke Hand; lange Waffen: Doppelschuss. Entladung bereit | x4 |
| Überladen | 0,8 | x5, x6 | durchschlägt, summt, pulsiert | x6 |

- Der Rausch gehört dem Spieler, nicht der Waffe: Wer wechselt, bleibt heiß.
- Kühlt er ab, flackert die Waffe erst eine Sekunde, dann fällt genau eine Stufe. Beim Nachladen kühlt nichts ab.
- Die Entladung kostet weiterhin den ganzen Rausch (mit Nachhall den halben).
- Die Glut geht von Gold über Weiß zu Violett. Kein neues Rot.

**Kern = was am Treffer passiert.** Jeder gehört in eine bestimmte Waffe, je zwei in eine. Zuerst wirkte jeder in jeder, und das
ergab Unsinn: Aus einer Pistole fliegt kein Sägeblatt. Die Regel seitdem: Ein Kern ändert, was die Kugel beim Treffer tut, nicht,
was aus dem Lauf kommt.

Jede Waffe behält ihren Kern, seine Zeit läuft nur, solange man sie in der Hand hat. Damit lohnt es sich zu wechseln, und man lädt
mehrere. Der Altar bietet nur Kerne für Waffen, die man trägt. Dauer und Nachladen durch Kills bleiben, wie sie sind.

Damit eine Schrotladung nicht zwölf Explosionen auslöst, zählt die Wirkung **je Schuss, nicht je Kugel**: Jede Waffe hat eine
Kernkraft, die sich mit jedem Schuss füllt; ist sie voll, zündet der nächste Treffer.

| Waffe | Kerne | zündet |
| --- | --- | --- |
| Adler | Spreng: Explosion am Einschlag, bricht Schilde · Geister: wer fällt, kehrt als Geist zurück | jeder Schuss |
| Keiler | Brand: ein Feuerstoß, entzündet alles davor · Frost: der ganze Kegel erstarrt, der nächste Schuss zersplittert ihn | jeder Schuss |
| Wespe | Blitz: springt durch die ganze Gruppe · Splitter: jede Kugel teilt sich in drei | jede vierte Kugel (Splitter: jede) |
| Kettensäge (Schritt 3) | Säge: ein Blatt löst sich und springt weiter; ein zweiter Kern ist offen | |
| Plasmawerfer (Schritt 3) | Sog: der Bolzen reißt einen Schlund auf; ein zweiter ist offen | |

Für Blitz- und Raketenwerfer sind Kerne noch offen. Der Blitzwerfer springt von sich aus über, er bekommt nicht den Blitz.

Die schweren Kerne bremsen heute die Feuerrate (`CORES.rate`). Das entfällt: Eine gezeichnete Waffe behält ihren Takt, dafür
zündet nicht jede Kugel.

**Segen = was die drei verbindet.** Neu:

- **Zweite Kammer:** beide Kerne einer Waffe zugleich.
- **Nachglühen:** Nach einem Schub kühlt der Rausch drei Sekunden nicht ab. (Hieß im Gespräch „Schwung halten“; einen Segen Schwung gibt es schon.)
- **Rammladung:** Jeder Gerammte füllt das Magazin ein Stück, ein Gnadenstoß ganz.

**Arenen und Turm** benutzen dieselben Waffen, aber nicht dieselben Regeln:

| | Arenen | Turm |
| --- | --- | --- |
| Munition | Adler endlos, übrige von Gegnern | knapp, wie heute |
| Rausch, Entladung | ja | nein: man schleicht, und Munition ist knapp |
| zweite Waffe | durch den Rausch, auf Zeit | gefunden, für immer, wie heute |
| Kerne | Altar, Kolosse, wie heute | seltene Funde in verschlossenen Räumen |

**Nachladen in den Arenen:** ja, kurz (rund 0,8 s statt 1,2), im Rausch noch kürzer; mit zwei Waffen lädt eine, während die andere
schießt. Gehaltener Abzug schießt so schnell wie geklickter, sonst wäre man mit Auto-Feuer und auf dem Handy langsamer.
Das ist die Annahme mit dem größten Risiko; Schritt 1 ist dazu da, sie zu prüfen.

**Tasten:** `R` lädt überall nach. Die rechte Maustaste bleibt in den Arenen die Entladung und lädt im Turm nach. `Tab`, `X`, Mausrad
und Antippen wechseln, `1` bis `3` greifen direkt.

## 2 Die Schritte

Nach jedem Schritt ist das Spiel spielbar. Nach Schritt 1 entscheidet der Nutzer, ob es so weitergeht.

### Schritt 1: Spielprobe im Klosterhof

Adler, Keiler und Wespe mit Rausch und ihren sechs Kernen, nur im Klosterhof. Die übrigen Arenen behalten das alte Arsenal, bis die
Probe überzeugt; `?waffen=neu` und `?waffen=alt` schalten überall um, damit man vergleichen kann.

1. **Gemeinsames Arsenal** (`game/weapons/arsenal.ts`, neu): Gürtel, Waffen, Munition und Hülsen wandern aus dem Konstruktor von
   `TowerRules` in eine Klasse, die beide Regelwerke benutzen. Was sie unterscheidet (Startwaffe, endloser Vorrat, Schaden,
   Ladezeit, Quelle der zweiten Waffe), gibt das Regelwerk hinein. `hud/pistol.ts`, `shotgun.ts`, `smg.ts`, `belt.ts` und `rounds.ts`
   fragen danach statt nach `towerOf(g)`.
2. **`Rules.crypt` aufteilen:** Heute bedeutet es Rausch, Kerne, Overdrive, Sonderwaffen und Entladung zugleich. Daraus werden
   einzelne Fragen, sonst kann der Turm später keine Kerne ohne Rausch haben.
3. **Kerne je Schuss** (`game/weapons/shot.ts`, neu): Ein Schuss trägt Kern und Kernkraft, alle seine Kugeln teilen sie sich.
   `Gun.ray` nimmt den Kern schon heute entgegen.
4. **Rausch in vier Stufen**, dazu die zweite Waffe auf Zeit (kommt und geht, der Turm behält seine) und der Doppelschuss der Keiler.
5. **Beute:** Keiler ab Welle 2, Wespe ab Welle 4; Gegner der Gruft lassen Munition für das fallen, was man trägt.
6. **Anzeige:** Munition unten in der Mitte wie im Turm, darüber Rausch und Kern. Unten rechts verdeckt die Waffe sonst die Leiste.
7. **Startwerte:** so stark wie das alte Arsenal, siehe unten.

**Beim Bauen anders als geplant:**

- „Überladen“ beginnt bei 0,8, zwischen den alten Schwellen von x5 (0,66) und x6 (0,86). So ist man etwa so oft ganz oben wie vorher.
- Das Mündungsfeuer trägt schon jetzt die Farbe des Kerns. Ohne sie war der Kern bei Keiler und Wespe kaum zu erkennen.

**Nach der ersten Spielprobe geändert:**

- Kerne je Waffe statt für alle (`game/weapons/charges.ts`): Säge aus der Pistole ergab keinen Sinn. Säge und Sog ruhen, bis ihre
  Waffen da sind.
- Feineres Korn: ein Punkt der Zeichnung ist im Klosterhof ein Bildpunkt breit statt zwei, so fein wie Schrift und Anzeige. Gewählt hat es
  der Nutzer im Vergleich dreier Bilder. Der Turm behält sein Korn, bis die Probe entschieden ist.
- Ein Bild im feinen Korn braucht viermal so viel Platz und rund dreimal so viel Zeit. Darum zeichnet sie ein Worker vor
  (`art/waffen/vorrat.ts`), und im Atlas haben sie einen eigenen Streifen, sonst verdrängten sie die Gegner.

**Nach der zweiten Spielprobe geändert: die Stärke.** Der erste Startwert, „ein Schuss des Adlers fällt einen Ghul“, war falsch. Kalt machte
der Adler damit 12 Schaden in der Sekunde, die MG vorher 3,6. Alles fiel sofort um, also merkte man weder den Rausch noch die Kerne, und
mehr Gegner (Kontingent x1,25, Nachschub x1,5) halfen nicht. Jetzt gilt:

- **Maß ist das alte Arsenal.** Wellen, Nachschub und Hitze je Kill sind wieder die ursprünglichen, die Waffen richten sich danach
  (`POWER` in `weapons/rage.ts`), nicht umgekehrt.
- Ein Ghul braucht in jeder Stufe zwei Schüsse des Adlers. Mit einem fällt er nur durch einen Kern.
- Zwei Pistolen feuern 4-mal in der Sekunde statt 9- bis 10-mal. Ab „doppelt“ steigt die Wucht, nicht der Takt.
- Der Adler durchschlägt erst überladen, wie früher die glühenden Läufe.
- Gegner lassen mehr Munition fallen, weil eine Kugel weniger ausrichtet, und ein Kern hält 15 statt 10 s, weil er nur in eine Waffe passt.

| Klosterhof, Autopilot | alt | neu |
| --- | --- | --- |
| schwacher Schütze: Zeit je Welle, Schaden je Minute | 126–131 s, 48–55 | 122–129 s, 45–46 |
| starker Schütze: Zeit je Welle, Schaden je Minute | 87–89 s, 13–20 | 87–90 s, 13–15 |
| Zeit mit geladenem Kern in der Hand, schwach und stark | 52–56 %, 86 % | 45 %, 75 % |

Mit Kernen von 10 s starb der schwache Schütze häufiger als vorher (12 von 45 Partien gegen 3 von 47), mit 15 s nicht mehr auffällig (2 von
15). Ihm fehlt die Kettensäge, die im alten Arsenal heilt; kommt sie dazu (Schritt 3), ist das neu zu messen.

Fertig, wenn:
- der Turm und die acht anderen Arenen sich im Rauchtest **nicht verändert** haben,
- jeder Kern in seiner Waffe im Bild zu erkennen ist,
- der schwache Bot in den ersten zwei Minuten höchstens die Hälfte der Kampfzeit kalt ist,
- der Klosterhof sich spielen lässt. Dann ist der Nutzer dran.

### Schritt 2: Die Waffe eskaliert

Dampf, Glut in Lauf und Schlitten, der Kern leuchtet in der Kammer, Flackern vor dem Abkühlen. Dazu Klang: Summen, das mit der Stufe steigt, und kräftigere Schüsse. Alles als Überlagerung für jede Waffe, nicht als
eigene Bilder je Stufe, sonst vervierfachen sich die Zeichnungen.

Fertig, wenn man Stufe und Kern mit ausgeblendeter Anzeige (`&nohud`) erkennt.

### Schritt 3: Neue Waffen

Eine nach der anderen, jede für sich spielbar: **Blitzwerfer**, Plasmawerfer, Raketenwerfer, Kettensäge. Gezeichnet nach
[`waffen-bauen.md`](waffen-bauen.md): echte Hände, die Waffe zeigt aufs Fadenkreuz. Formen massiv und mechanisch, mit
Rohren, Kühlrippen und Energiezellen, und jede mit eigenem Umriss. Plasma, Raketen und Säge gehen nicht durch `Gun.ray` und
brauchen die Kerne in `missiles.ts` bzw. im Schnitt der Säge.

Ab hier gilt die Grenze von zwei Waffen neben dem Adler: Wer schon zwei hat, tauscht, indem er kurz auf dem Fund stehen bleibt; die
alte bleibt liegen. Im Vorbeilaufen tauscht man nie.

### Schritt 4: Alle Arenen

Umstellen, abstimmen (`npm run balance`, schwacher und starker Schütze, gegen den Stand vor Schritt 1), dann das Alte löschen: MG,
Uzis, Granatwerfer, `art/arsenal.ts`, `art/uzi.ts`, die alten Teile von `arms.ts` und `hud/arsenal.ts`, der Schalter `?waffen`.
Szenarien und Grundlinie des Rauchtests, README und Hinweise im Spiel nachziehen.

Fertig, wenn beide Schützen in jeder Arena ungefähr so weit kommen wie vorher. Kommen sie weiter, werden die Waffen
schwächer, nicht die Wellen voller.

### Schritt 5: Segen

Die drei neuen, dazu die vorhandenen anpassen, die am alten Arsenal hängen: Schweres Kaliber, Langer Atem, Kernschmied, Nachhall,
Frosthauch.

### Schritt 6: Turm

Kerne als seltene Funde und die neuen Waffen. Neu abstimmen.

### Später

Hell Cannon als Lohn für einen gefallenen Fürsten.

## 3 Was schiefgehen kann

| Risiko | Antwort |
| --- | --- |
| Nachladen bremst die Horde aus | Schritt 1 zeigt es. Ausweg: Der Adler lädt in den Arenen gar nicht, die übrigen behalten ihr Magazin |
| Rausch mal Kern mal zweite Waffe wird zu stark | Kernkraft je Schuss begrenzt die Kerne; und die Waffen sind auf das alte Arsenal geeicht. Mehr Nachschub ist kein Ausweg, das hat die zweite Probe gezeigt |
| Der Bildschirm wird zu voll | Je Schuss nur eine Wirkung; Schritt 2 legt Licht darüber, keine weiteren Funken |
| Alte Bestwerte passen nicht mehr | Der höchste Faktor bleibt x6. Ob sie trotzdem zurückgesetzt werden, entscheidet sich nach Schritt 4 |
| Zwei Systeme nebeneinander während des Umbaus | Nur bis Schritt 4, und der Rauchtest hält das alte fest |
