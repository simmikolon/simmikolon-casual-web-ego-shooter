# Die klassischen Waffen

Stand: erste Fassung, zum Ausprobieren. Sie liegt neben dem Relikt (`docs/waffensystem.md`), nicht an seiner Stelle: Man wählt in den
Einstellungen, womit man kämpft, und beides teilt sich Arenen, Wellen, Schub, Segen und Gegner.

**In einem Satz:** Man beginnt mit einer Pistole und einer Machete, findet stärkere Waffen am Altar und Munition bei den Toten – Magazin leer,
nachladen, wechseln. In Pistole, Schrotflinte, Doppelflinte und Granatwerfer passt außerdem besondere Munition, und jede Waffe kann mit der zweiten
Taste noch etwas anderes.

## 1 So spielt es sich

| Waffe | Taste | Magazin | Munition | wofür |
| --- | --- | --- | --- | --- |
| **Machete** | `0` | – | braucht keine | drei Hiebe auf Armlänge, der dritte spaltet Schilde; wen sie fällt, der lässt mehr Munition da |
| **Pistole** | `1` | 12 | geht nie aus | genau, auf jede Entfernung; zwei Treffer für einen Ghul |
| **Zwillingspistolen** | `1` | 2 × 12 | geht nie aus | links und rechts abwechselnd, etwas schneller |
| **Schrotflinte** | `2` | 8 | Schrot | neun Kugeln je Schuss: nah reißt sie alles um, ab fünf Schritt lässt sie nach |
| **Uzi** | `3` | 32 | 9 mm | Dauerfeuer mit Leuchtspuren |
| **Doppel-Uzi** | `3` | 2 × 32 | 9 mm | doppelt so viel Blei, doppelt so schnell leer |
| **Plasmakanone** | `4` | 10 | Plasma | schwere Kugeln, die durch alles hindurchbrennen, was sie töten; gegen Reihen und Schilde |
| **Chaingun** | `5` | 90 | Gurt | sechs drehende Läufe: das meiste Blei von allen, sobald sie läuft; wer schießt, geht schwer |
| **Doppelflinte** | `6` | 2 | Schrot | beide Läufe auf einmal: ein Schuss räumt alles weg, was vor einem steht; danach muss er laden |
| **Raketenwerfer** | `7` | 5 | Raketen | eine Rakete, und wo sie einschlägt, steht im Umkreis von drei Schritt kaum noch etwas; Raketen sind rar |
| **Granatwerfer** | `7` | 6 | Granaten | sie fliegen im Bogen, prallen ab und rollen um Ecken; was liegen bleibt, wartet als Mine |
| **Plasmagewehr** | `8` | 40 | Plasma | zehn Bolzen in der Sekunde, die ihr Ziel selbst suchen: gegen alles, was fliegt, rennt oder weit weg ist |
| **Laser** | `9` | 90 | Kristall | ein stehender Strahl durch die ganze Reihe; je länger er brennt, desto tiefer schneidet er |

Dazu die **besondere Munition**. Jede gehört zu einer Waffe, hat ihren eigenen Vorrat und ist knapp:

| Munition | für | Magazin | in den Taschen | wofür |
| --- | --- | --- | --- | --- |
| **Dum-Dum-Geschosse** | Pistole, auch als Paar | 12 | 60 | wen sie treffen, der bleibt stehen und verblutet von selbst |
| **Explosionsgeschosse** | Schrotflinte | 6 | 24 | ein einzelnes Geschoss: Es bleibt stecken, wirft ihn zurück und geht dann hoch, auf jede Entfernung gleich stark |
| **Super Schrot** | Doppelflinte | 2 | 16 | 46 Kugeln, dreimal so breit gestreut: Zwei Schritt weit bleibt nichts stehen, ab fünf Schritt kommt fast nichts mehr an |
| **Gravitationsgranaten** | Granatwerfer | 3 | 6 | sie reißen für zweieinhalb Sekunden ein Loch in den Raum, und alles stürzt hinein |

- **Munition wechseln:** Hat er für die Waffe in der Hand mehr als eine Sorte, stehen sie über dem Magazin in einer Reihe. Die geladene leuchtet und
  ist unterstrichen, an jeder steht, wie viel davon noch da ist. `T` holt die nächste, für die er noch etwas hat, die Ziffer der Waffe auch, am Gamepad
  das Steuerkreuz hoch oder runter, auf dem Touchscreen der Knopf `MUNITION`. Er senkt dazu kurz die Waffe, das dauert so lange wie jeder Wechsel. Das
  Mausrad geht weiter von Waffe zu Waffe und lässt drin, was drin war. Ist die besondere leer, lädt er von selbst die gewöhnliche.
- **Woher sie kommt:** Das erste Mal schwebt sie über dem Altar, danach steckt sie in jeder dritten Schachtel (`JEDE`), solange noch etwas davon in die
  Taschen passt. Der Altar füllt nach jeder Welle auch sie ein wenig auf. Wird sie knapp, warnt nichts: Die gewöhnliche ist ja noch da.
- **Dum-Dum-Geschosse** richten sofort 2,3 Schaden an (die gewöhnliche Kugel 1,6) und reißen eine Wunde, aus der noch einmal 2 herauslaufen, erst schnell,
  dann langsamer. Mehrere Treffer vertiefen sie, bis höchstens 6. Ein Ghul fällt so nach einem Treffer, aber erst nach gut einer Drittelsekunde.
  Wer leicht ist, bleibt unter jedem Treffer kurz stehen, Schwere gehen weiter. Fürsten bluten nicht, und was ein Schild auffängt, reißt keine Wunde.
  Zahlen: `WAFFEN` und oben in `weapons/wunden.ts`.
- **Explosionsgeschosse** stecken eine Fünftelsekunde lang in dem, den sie treffen, und so lange fliegt er. Darum knallt es oft erst bei denen, die hinter
  ihm stehen. Er bekommt 9, wer im Umkreis von knapp zwei Schritt steht, bis zu 3,5. Schilde brechen, liegende Granaten gehen mit hoch, in einer
  Mauer steckt es ebenso. Er drückt langsamer ab als mit Schrot. Zahlen: `WAFFEN` und oben in `weapons/sprengsatz.ts`.
- **Super Schrot** macht aus anderthalb Schritt 37 Schaden an einem Einzelnen (gewöhnliches Schrot aus der Doppelflinte 17), aus vier Schritt noch 11, aus
  sechs keine 2 mehr. Was die Kugeln beim ersten nicht brauchen, trifft den nächsten. Der Rückstoß schiebt ihn einen Schritt zurück, nie in die
  Glut. Fürsten spüren weniger als die Hälfte. Zahlen: `WAFFEN` (`schrot.schwund`, `schrot.fuerst`, `stoss`).

- **Die Machete** hängt von Anfang an am Gürtel. Drei Hiebe folgen aufeinander: von rechts, mit dem Handrücken zurück, dann von oben. Die ersten
  beiden (je 2,5 Schaden) treffen alles, was vor ihm bis gut zwei Schritt weit steht; der dritte (7) trifft nur, was er direkt vor sich hat, reicht
  etwas weiter und bricht Schilde. Die drei Striche unten rechts zeigen, welcher als Nächstes kommt; nach einer halben Sekunde Pause fängt er wieder
  vorn an. Wen sie trifft, der taumelt kurz, Schwere nur unter dem dritten, Fürsten nie. Was sie fällt, zählt für die Munition dreifach (`beute`) und
  steht nicht wieder auf. Klageschreie zerplatzen an ihr. Mit ihr läuft er ein Zehntel schneller. Zahlen: `klinge` in `WAFFEN` und oben in
  `weapons/klinge.ts`.
- **Waffen** schweben über dem Altar: die zweite Pistole mitten in Welle 1, die Flinte nach Welle 1, die Uzi nach Welle 2, die Doppelflinte nach Welle
  3, die Plasmakanone nach Welle 4 – die Beute des ersten Fürsten –, die zweite Uzi mitten in Welle 5, das Plasmagewehr nach Welle 5, der Granatwerfer
  mitten in Welle 6, die Chaingun nach Welle 6, der Laser mitten in Welle 7, der Raketenwerfer nach Welle 7, die Gravitationsgranaten mitten
  in Welle 8 (`GABEN`; eine halbe Zahl heißt: mitten in der nächsten). Die übrige besondere Munition kommt mitten in Welle 2 (Dum-Dum), 3 (Explosionsgeschosse)
  und 4 (Super Schrot). Was man findet, hat man gleich in der Hand. So ist es im Klosterhof.
- **Ab der zweiten Arena** sucht man sich vor der ersten Welle eine **Startwaffe** aus (`STARTWAFFEN`): Schrotflinte, Uzi oder Plasmakanone, zu Pistole und
  Machete dazu. Vorgewählt ist die vom letzten Mal, `Enter` genügt. Der Altar gibt dort jede halbe Welle etwas her, die schweren Waffen zuerst (`FOLGE`):
  die Chaingun nach Welle 2, den Raketenwerfer mitten in Welle 3, die Doppelflinte nach Welle 3, den Laser mitten in Welle 4, das Plasmagewehr mitten in Welle 5, den
  Granatwerfer nach Welle 5. Dafür kommen die zweite Uzi (mitten in Welle 6) und die besondere Munition später als im Klosterhof, nach Welle 7 ist alles da. Was man gewählt hat, fällt
  heraus, und der Rest rückt auf; wer mit der Uzi beginnt, findet die zweite also an derselben Stelle wie jeder andere.
- **Die Plasmakanone** verschießt kein Blei, sondern Kugeln, denen man nachsehen kann (20 Schritt je Sekunde): Auf Entfernung muss man vorhalten.
  Jede trägt eine Ladung von 7 und gibt jedem, den sie trifft, so viel davon, wie er zum Sterben braucht. Was stirbt, hält sie nicht auf: Zwei Ghule
  hintereinander fallen mit einem Schuss. Erst an dem, der stehen bleibt, oder an der Mauer zerplatzt sie; dann trifft knapp ein Drittel der vollen
  Ladung alles im Umkreis von zwei Schritt. Schilde bricht sie. Alle Zahlen dazu stehen oben in `weapons/plasma.ts` und in `WAFFEN`.
- **Die Chaingun** muss erst anlaufen: Nach einer knappen Viertelsekunde kommen die ersten Schüsse, nach zwei Dritteln läuft sie voll, zwanzig in der
  Sekunde. Lässt man los, läuft sie gut eine Sekunde aus; wer in der Zeit wieder abdrückt, wartet nicht noch einmal. Je schneller sie sich dreht,
  desto langsamer geht er, bis zu drei Zehntel (`dreht` in `WAFFEN`). Nach einer Sekunde Dauerfeuer glühen die Läufe; das ist nur Schau.
- **Die Doppelflinte** sitzt als Einzige in der Mitte. Ein Schuss leert beide Läufe: zwanzig Kugeln, breit gestreut, volle Kraft bis vier Schritt. Sie
  lädt von selbst, mit Schuss und Laden braucht sie knapp anderthalb Sekunden. Hat er nur noch eine Patrone, feuert ein Lauf mit zehn Kugeln.
- **Der Raketenwerfer** hat eine Trommel mit fünf Kammern, und man sieht von hinten, wie viele noch voll sind. Die Rakete kommt langsam aus dem Rohr
  und wird immer schneller. Wen sie trifft, der bekommt 26 ab; wer danebensteht, bis zu 14, zum Rand hin (3,6 Schritt) weniger. Was überlebt, fliegt
  davon, Schilde brechen, ihn selbst trifft sie nicht. Mauern halten die Explosion auf. Zahlen: `WAFFEN` und oben in `weapons/raketen.ts`.
- **Der Granatwerfer** hat eine Trommel mit sechs Kammern. Steht jemand im Fadenkreuz, fliegt die Granate genau so steil, dass sie bei ihm ankommt
  (bis gut 14 Schritt), sonst in einem flachen Bogen. Von Mauern und vom Boden prallt sie ab. Wen sie unterwegs berührt, der bekommt 11 ab, wer
  danebensteht, bis zu 9, zum Rand hin (2,7 Schritt) weniger. Bleibt sie liegen, ist sie nach einer Drittelsekunde scharf und blinkt: Wer ihr auf
  einen Schritt nahe kommt, zündet sie. Jede Explosion in der Nähe zündet sie mit, auch die einer Rakete; liegen mehrere beisammen, reißt eine die
  nächste mit. Höchstens sechs liegen gleichzeitig, bei der siebten geht die älteste hoch, sonst nach 25 Sekunden von selbst. In Lava knallt sie
  sofort. Zahlen: `WAFFEN`, `GRANATEN` und oben in `weapons/granaten.ts`.
- **Die Gravitationsgranaten** kommen aus demselben Werfer, aber es passen nur drei in die Trommel. Eine geht auf, sobald sie jemanden streift, oder
  sie bleibt als Mine liegen und spürt ihn schon auf gut zwei Schritt. Dann reißt der Raum auf. Der Riss zieht alles heran, was er im Umkreis von 5,2
  Schritt sieht, am Rand sacht, zur Mitte hin immer schneller. Wen er hat, der hängt in der Luft und greift nicht mehr an. Wer in die Mitte gerät,
  verliert 14 in der Sekunde, und wen das umbringt, den verschluckt er: Es bleibt keine Leiche, ein Blähling platzt nicht mehr, der Marodeur lässt
  keine Flasche zurück. Punkte, Rausch und Beute gibt es trotzdem. Nach 2,6 Sekunden fällt er zusammen, das kostet alle im Umkreis von 2,4 Schritt noch
  einmal 10,5 und schleudert sie davon. Schwere zieht er langsamer, ein Koloss übersteht ihn manchmal. Fürsten rühren sich nicht und bekommen knapp
  die Hälfte ab. Auch ihre Geschosse biegen ab und verschwinden darin, Leichen und Blut rutschen hinterher, und Splittergranaten, die in der Nähe
  fliegen oder liegen, gehen in seiner Mitte hoch. Ihn selbst zieht er ein wenig, tut ihm aber nichts und zieht ihn nie in die Glut. Hinter Mauern
  wirkt er nicht, höchstens drei stehen zugleich offen. Über der Leere des Sonnengrabs hält er seine Beute fest, bis er zufällt: Dann stürzen alle. Zahlen: `WAFFEN`, `GRANATEN` und oben in `weapons/riss.ts`.
- **Das Plasmagewehr** feuert Bolzen, die einbiegen: Jeder merkt sich beim Abschuss, wer dem Fadenkreuz am nächsten steht (bis gut 17 Grad daneben, 26
  Schritt weit), und fliegt zu ihm. Fällt der vorher, sucht er sich den nächsten auf seinem Weg. Er durchschlägt nichts und sprengt nichts. Es frisst
  dieselben Zellen wie die Plasmakanone: Aus einer Ladung werden vier Bolzen (`je`). Zahlen: `WAFFEN` und oben in `weapons/bolzen.ts`.
- **Der Laser** steht vom Maul bis zur nächsten Mauer, zwanzigmal in der Sekunde bekommt jeder darin seinen Teil, auch der Letzte in der Reihe. Kalt
  macht er gut 8 Schaden in der Sekunde, nach anderthalb Sekunden Dauerfeuer das 2,3fache (`strahl`). Lässt man los, ist er nach knapp einer Sekunde
  wieder kalt. Ein Kristall reicht viereinhalb Sekunden. Mehr dazu: `weapons/laser.ts`.
- **Munition** lassen Gegner fallen, eher die, die gerade fehlt; Große und Fürsten tragen mehr. Nach jeder Welle füllt der Altar etwas auf.
- **Nachladen** (`R`, oder von selbst, wenn sie leer ist): Pistole und Uzi bekommen ein neues Magazin, die Plasmakanone eine neue Zelle in die linke
  Flanke, das Plasmagewehr eine von unten, der Laser einen neuen Kristall, die Chaingun eine Kiste mit einem neuen Gurt (das dauert am längsten). Die
  Doppelflinte klappt er auf, die Hülsen springen heraus, zwei neue hinein. Die Flinte wird Patrone für Patrone gestopft, der Raketenwerfer Rakete für
  Rakete. Beim Granatwerfer schwenkt die Trommel nach links aus, die leeren Hülsen fallen, dann kommt eine Granate nach der anderen hinein. Wer dabei
  kurz abdrückt, hört danach auf und schießt mit dem, was drin ist. Wer eine Waffe in jeder Hand hat, lädt beide zugleich, das dauert länger.
- **Wechseln:** `0` bis `9`, Mausrad; am Gamepad `Y` und Steuerkreuz links oder rechts (dort lädt `X` nach); auf dem Touchscreen ein Knopf. Raketenwerfer
  und Granatwerfer teilen sich die `7`: Der erste Druck holt, was er dort zuletzt hatte, jeder weitere das Nächste, auch die Gravitationsgranaten. Ist
  eine ganz leer und nichts mehr in den Taschen, greift er selbst zur nächsten (`GREIFT_ZU`).
- **Rausch:** Er macht hier nicht stärker. Kills füllen ihn, er vervielfacht die Punkte und treibt die Musik an. So fällt
  auch nichts zurück, wenn es einmal still ist. **Overdrive** heißt: acht Sekunden kostet kein Schuss etwas, und alles geht schneller.
- **Eine Entladung** gibt es hier nicht, die gehört dem Relikt. Wird es eng, bleiben der Schub und, was die Waffe in der Hand hergibt.
  Dafür schützt der Schub hier länger: Man ist danach noch eine halbe Sekunde unverwundbar, so lange wie sonst nach der
  Entladung (`AFTER_ARSENAL` in `game/dash.ts`; mit dem Relikt ist es eine Achtelsekunde). Gemessen mit dem Autopiloten ist es damit etwa so schwer wie vorher.
- **Segen** gelten wie sonst, nur drei gibt es nicht zu wählen: den Zwilling, denn die zweite Waffe findet man, und Nachhall und Frosthauch, die nur
  die Entladung verändern (`Rules.perks`).
- **Raum der Brut:** Unter `FIGHT` hängt alles am Gürtel, und nichts geht aus – ein Schießstand.
- **Bestwerte** stehen auf einer eigenen Tafel, Arenen schaltet man mit beidem frei.

**Am Sonnengrab** gähnt zwischen den Inseln die Leere. Kein Rückstoß und kein Riss bringt den Spieler dort über den Rand, Munition und Waffen treiben ans
nächste Ufer. Granaten, die hineinfallen, sind fort.

### Die zweite Taste

Links schießt, rechts tut die Waffe in der Hand ihr Zweites: Rechtsklick (oder Leertaste), am Gamepad `LT` (oder `RB`, `B`), auf dem Touchscreen ein
Knopf, der sagt, was er tut. Unten rechts neben den Tasten leuchtet eine kleine Maus, solange es gerade ginge.

| Waffe | rechts | wofür |
| --- | --- | --- |
| **Machete** | wirft sie | Sie überschlägt sich, fährt durch alles, was davon fällt, und bleibt im Ersten stecken, der stehen bleibt (5 Schaden, er taumelt, Schilde brechen). Dann kommt sie zurück und schneidet unterwegs noch einmal (1,5). Zehn Schritt weit, und so lange ist die Hand leer. Mehr Munition als sonst lässt nur fallen, wen sie in der Hand fällt |
| **Plasmakanone** | lässt die fliegende Kugel platzen | mitten in einer Gruppe, die sie sonst nur streifte: 65 % dessen, was sie noch trägt, am Rand (2,4 Schritt) 35 % |
| **Chaingun** | dreht die Läufe schon an, solange man hält | Der erste Schuss kommt sofort, dafür geht man langsam. Ein kurzer Druck reicht für gut eine Sekunde |
| **Doppelflinte** | feuert nur einen Lauf | Einer genügt für einen Kleinen, der andere bleibt für den Nächsten. Auch mit Super Schrot |
| **Pistole** | halten zielt, loslassen schießt | Der Blick rückt heran, er geht langsamer, und nach 0,6 s sitzt es: ein Schuss, gut dreimal so schwer, der genau dorthin geht, wo das Fadenkreuz steht, und den Getroffenen taumeln lässt. Mit einer in jeder Hand feuern beide. Dum-Dum reißt dabei doppelt so tief. Wer nur antippt, schießt wie mit links |
| **Schrotflinte** | halten leert das ganze Rohr | wenn man umringt ist: zweieinhalbmal so schnell, dafür dreimal so breit gestreut und jede Kugel schwächer. Explosionsgeschosse schlagen reihum links und rechts vom Fadenkreuz ein. Danach ist das Rohr leer, und Laden dauert |
| **Uzi** | schwenkt einmal quer durchs Bild | 14 Kugeln je Hand in gut einer Drittelsekunde, 35 Grad nach jeder Seite. Wen es trifft, der bleibt eine halbe Sekunde stehen, wenn er nicht zu schwer ist. Zwei Uzis schwenken einander entgegen |
| **Raketenwerfer** | drei Raketen als Fächer | ein ganzer Haufen auf einmal, 12 Grad auseinander. Danach dauert es fast doppelt so lange bis zum nächsten Schuss. Sind nur noch zwei da, fächern die zwei |
| **Plasmagewehr** | halten merkt sich Ziele, loslassen feuert | Man fährt mit dem Fadenkreuz über sie hinweg, um jeden schließen sich vier Ecken, bis zu acht. Beim Loslassen bekommt jeder drei Bolzen, auch wer inzwischen am Rand des Bildes steht |
| **Laser** | gibt die ganze Hitze auf einmal ab | eine breite Bahn statt eines Strahls: Alle darin bekommen bis zu 14 Schaden und fliegen zur Seite. Es geht ab einem Drittel der Hitze, je heißer, desto stärker (und teurer, bis zu zwölf Schuss). Danach ist er kalt und schweigt eine halbe Sekunde |
| **Granatwerfer** | zündet alles, was draußen ist | auch im Flug, das Nächste zuerst. Neben der kleinen Maus steht, wie viele es sind. Sind Gravitationsgranaten dabei, reißen erst die Risse auf, und die anderen gehen gut eine halbe Sekunde später darin hoch |

Drei Regeln gelten für jeden Zweitschuss, auch für die, die noch kommen: Er braucht **keinen eigenen Balken**, er kostet Munition oder Zeit. Er macht
**etwas anderes, nicht mehr Schaden**. Und `T` entscheidet, was fliegt, die zweite Taste nur, wie: Mit anderer Munition gilt, was bei der Waffe steht.
Hat man eine Waffe zum ersten Mal oben, steht ein paar Sekunden lang über dem Fadenkreuz, was sie kann.

Wo man hält, wartet solange die linke Taste. Wer dabei wechselt oder nachlädt, hat es sich anders überlegt: Es geschieht nichts, und die neue Waffe
wartet, bis man die Taste neu drückt. Auf dem Touchscreen zieht der Finger auf dem Knopf den Blick mit, sonst könnte man beim Halten nicht zielen.

Gemessen auf 3 und 6 Schritt gegen einen, der stehen bleibt (Koloss und Fürst, mit Nachladen): Die Pistole macht rechts etwa so viel Schaden je Sekunde
wie links (allein bis zu 9 % mehr), der Laser 4 % weniger, das Plasmagewehr 20 % weniger, der Raketenwerfer 10 bis 30 % weniger, die Schrotflinte aus der
Nähe 15 %, weiter weg 40 bis 50 % weniger, die Uzi nur noch die Hälfte bis ein Sechstel.

Zahlen: oben in `weapons/zweitschuss.ts` (Pistole, Uzi, Raketenwerfer, Plasmagewehr), `wurf.ts`, `plasma.ts`, `granaten.ts`, `laser.ts` und `arsenal.ts`
(`EIN_LAUF`, `VORLAUF`, `HAST`, `STOSS_KOSTET`), Namen und Hinweise: `zweit` in `WAFFEN`.

## 2 Warum so

- **Pistole rechts, nicht in der Mitte.** So bleibt die Mitte frei für das, worauf man zielt, und die zweite kommt links einfach dazu. Ein Paar
  sitzt noch weiter außen als eine allein.
- **Der Lauf zeigt aufs Fadenkreuz, und zwar gerechnet.** Jede Waffe ist ein Körper aus Zentimetern; `stehe` (`art/waffen/arsenal/teile.ts`) dreht sie
  so, dass die Laufachse durch die Bildmitte geht. Darum darf man sie im Bild verschieben, aber nie drehen oder verzerren: Kippt sie (beim Laden), ist
  das eine eigene gezeichnete Haltung.
- **Die Pistole geht nie leer.** Wer sich verschätzt, steht nicht wehrlos da, und Munition bleibt trotzdem etwas wert.
- **Eine Waffe je Aufgabe** statt einer Leiter, in der die neue die alte ersetzt: nah, mittel, überall.
- **Die Plasmakanone sprengt nicht.** Ein Knall, der alles umwirft, gehört dem Raketenwerfer. Sie bekam darum die andere
  Hälfte: Es lohnt sich, zu warten, bis die Brut in einer Reihe steht.
- **Sie leuchtet türkis.** Rot ist im Spiel vergeben, das Plasma des Relikts ist rosa, Flüche sind lila. Jede Waffe hat ihre Farbe, an Anzeige, Beute
  und Altar.
- **Sie kommt erst nach dem Fürsten.** Gegen ihn soll man sich noch mühen, und nach Welle 4 gibt es so wieder etwas zu holen.
- **Die Chaingun kostet Zeit und Beine, nicht Genauigkeit.** Sie ist die stärkste gegen einen einzelnen, darum kann sie nichts sofort: Wer überrascht
  wird, greift besser zur Flinte. Und wer steht und mäht, wird eingeholt. Ihr Gurt ist knapp: Was ein Toter fallen lässt, reicht gut eine Sekunde. Wer
  nur sie benutzt, steht bald ohne da und muss wechseln.
- **Der Schädel zeigt, dass sie läuft.** Solange sie sich dreht, glühen seine Augen – in der Hand sieht man so auch ohne Balken, ob gleich etwas kommt.
- **Die Doppelflinte kommt aus der Mitte.** Man blickt an beiden Läufen entlang aufs Fadenkreuz, und sie fühlt sich darum anders an als alle anderen.
  Das geht nur, weil sie kurz ist: Die Mündung bleibt ein gutes Stück unter dem Fadenkreuz. Zum Laden dreht er sie zur Seite, sonst verdeckte der
  Kasten die Kammern.
- **Zwei Flinten, ein Schrot.** Auf Dauer macht die Doppelflinte aus nächster Nähe knapp doppelt so viel Schaden wie die Flinte, je Patrone kaum mehr,
  und nach jedem Schuss steht er über eine Sekunde ohne Schuss da. Die Flinte trifft weiter und hat acht Schuss.
- **Der Raketenwerfer ist die stärkste von allen, und das darf er sein:** Er kommt als letzte Waffe, erst nach Welle 7, und hat die knappste Munition
  (zwanzig höchstens, zwei je Schachtel). Die ersten Fürsten bekommen ihn nie zu sehen, und beim letzten muss man entscheiden, wem die Raketen gelten.
- **Der eigene Knall tut nicht weh.** So ist es bei jeder Explosion, die von ihm kommt, auch beim Relikt. Wer dicht umringt ist, darf also abdrücken.
- **Die Trommel statt eines Magazins.** Man sieht der Waffe an, was noch in ihr steckt, und wer mitten im Laden bedrängt wird, schießt mit dem, was
  schon drin ist. Beim Laden hält er sie tief, denn fünf Raketen dauern gut drei Sekunden.
- **Der Granatwerfer plant voraus.** Eine Rakete sprengt, was da ist; eine Granate auch das, was gleich kommt. Wer zurückweicht und den Gang vor sich
  vermint, hat Ruhe zum Laden. Eine einzelne ist schwächer als eine Rakete, dafür passen mehr in die Taschen.
- **Er sieht aus wie einer, den es gibt:** ein Revolver für 40-mm-Granaten, mit Rahmen, Schiene und Visier. Die Hölle steckt nur in Kleinigkeiten: ein
  Totenkopf aus Bein auf dem Schloss, eine geritzte Zeile um die Achse, Zähne im Rand der Mündung, ein Dorn als Korn. Der erste Entwurf (eine Glocke
  mit einem Brustkorb voller Schädel) war zu viel davon.
- **Man sieht, was als Nächstes kommt.** In der Wand jeder Kammer ist ein Schlitz, dahinter steht die farbige Spitze der Granate. Wie bei echter
  Munition nennt die Farbe die Sorte: Gelb zerspringt, Violett reißt den Raum auf.
- **Zwei Werfer, eine Taste.** Mehr Ziffern gibt es nicht, und die beiden braucht man für dasselbe. In der Liste stehen sie nebeneinander, dahinter
  eine einzelne Granate für die Gravitation.
- **Andere Munition, dieselbe Waffe.** Für die Regeln ist jede Sorte ein eigener Eintrag in `WAFFEN`, der mit `statt` sagt, in welche Waffe sie gehört. Im Bild
  ändert sich an der Waffe nichts, kein Pixel: Was geladen ist, sagt die Anzeige. Nur die Patrone, die er beim Laden in den Fingern hat, die leeren
  Hülsen und die Farbe des Magazins sind andere.
- **Jede Sorte dreht um, was die Waffe sonst kann.** Die Pistole tippt an, statt auf jeden zweimal zu schießen; die Flinte reicht auf einmal weit; die
  Doppelflinte gibt ihre Reichweite ganz her und bekommt dafür die Breite. Keine ist einfach nur stärker, und zurückschalten lohnt sich.
- **Gegen Fürsten hilft keine besonders.** Super Schrot ist gegen sie schwächer als gewöhnliches, Dum-Dum nur um das besser, was der Treffer selbst mehr hat. Sie sollen lange stehen.
- **Dum-Dum gibt es in echt, und es ist geächtet.** Das passt hierher: Die Spitze ist über Kreuz eingesägt, man sieht es an der Patrone.
- **Der Riss räumt nicht auf, er sammelt.** Splitter und Raketen treffen, wo die Brut gerade steht. Er holt sie dorthin, wo man sie haben will, und
  hält ihr so lange die Hände fest: Man wirft ihn in die Menge und schießt dann mit etwas anderem hinein, oder man wirft ihn vor sich und lädt nach.
  Darum ist er fürs Spiel eine Waffe für sich, mit eigener Munition, und sie ist die knappste von allen (sechs in den Taschen, eine je Schachtel).
- **Er ist violett, nicht rot**, und er ist kein hübscher Strudel: ein gezackter Spalt, dahinter Schwärze, und ein Auge, das zurückschaut. Es blinzelt,
  und mit jedem, den er verschluckt, reißt es sich auf.
- **Das Bild biegt sich mit.** Rund um ihn läuft die fertige Welt durch `SOG_FS`, das sie hineinzieht und verdreht. Waffe und Anzeigen kommen erst
  danach, sie bleiben gerade. Steht eine Mauer davor, biegt sich nichts.
- **Das Plasmagewehr zielt mit, dafür kann es sonst nichts.** Es soll sich nicht wie eine blaue Uzi anfühlen. Wer es nimmt, schaut auf das Ganze statt
  auf einen Kopf und bleibt in Bewegung. Gegen Reihen, Schilde und Fürsten ist jede andere besser.
- **Der Laser belohnt, wer stehen bleibt und durchzieht.** Tippen lohnt sich nicht, denn er muss heiß werden. Und er lohnt sich erst richtig, wenn
  mehrere hintereinander stehen. Darum gibt er seinen Schaden jedem ganz, statt ihn aufzuteilen.
- **Das Gewehr ist blau, der Laser grün.** Türkis gehört der Plasmakanone, Lila den Flüchen, und Rot gibt es im Spiel schon genug, auch wenn man bei
  einem Laser zuerst daran denkt.
- **Futuristisch heißt hier nicht sauber.** Das Gewehr hat eine Schale aus heller Keramik, aber sie ist verrußt und von Krallen aufgerissen, und sein
  Schirm sitzt in einem Maul voller Zähne. Der Laser ist der Schädel eines Drachen auf einem Kasten aus Panzerstahl.
- **Beide zeigen an sich selbst, wie es steht.** Auf dem Schirm des Gewehrs steht, wie viel noch drin ist. Der Schädel reißt mit der Hitze das Maul
  auf, und die Lampen hinten gehen von Grün nach Weiß: So sieht man ohne Balken, wann der Laser am tiefsten schneidet.
- **Manche Waffen kommen mitten in einer Welle.** Der Klosterhof hat nur acht, und nach jeder nur eine zu geben, reichte nicht mehr. So fällt außerdem
  auch dann etwas ab, wenn es gerade eng wird.
- **Beim Wechseln steht die Liste am Rand.** Nebeneinander lagen fünf Waffen quer über der, die er in der Hand hält; übereinander ist Platz für alle
  zehn Tasten, ohne dass sie in den Radar ragt.
- **Die Machete ist keine Notlösung, sondern eine Wette.** Allein ist sie etwa so stark wie die Pistole, aber wer sie nimmt, steckt mehr ein. Dafür
  füllt sie die Taschen: Wem die Munition ausgeht, der holt sie sich mit der Klinge zurück, statt auf eine Schachtel zu warten.
- **Drei Hiebe statt eines.** Mit einem allein wäre sie ein Knopf, den man hält. So lohnt es sich, den schweren für den Richtigen aufzuheben.
- **Ihre Spur ist aus Knochen, nicht rot**, und das Blut an ihr ist dunkel. Es trocknet nicht sofort: Nach drei, vier Treffern trieft sie, nach zwanzig
  Sekunden ist sie wieder sauber. Ohne Blut (Einstellung) bleibt sie blank.
- **Er schlägt mit der Schneide voran.** Jeder Hieb hat fünf gezeichnete Lagen, und in jeder zeigt die Schneide dorthin, wohin sie fährt. Getroffen
  wird im dritten Bild, wenn sie mitten im Blick ist; dort stockt das Bild einen Augenblick, damit man es spürt.
- **Die zweite Taste hängt an der Waffe, nicht an einem Balken.** Die Entladung passte zum Relikt, das sich aufheizt. Mit elf Waffen war sie überall
  dieselbe Druckwelle, gleich, was man in der Hand hielt. Jetzt fragt jede Waffe etwas anderes: warten oder zünden, beide Läufe oder einer, werfen oder
  behalten.
- **Breiter statt stärker.** Bei Uzi, Schrotflinte, Raketenwerfer und Laser verteilt die zweite Taste, was die erste auf einen richtet. Gegen einen
  einzelnen ist links darum immer mindestens so gut, und Fürsten fallen nicht schneller. Bei Uzi und Schrotflinte wäre schneller allein nur mehr vom
  Gleichen gewesen: Darum hält der Schwenk auf, und das Leeren streut.
- **Die Pistole ist die Ausnahme:** Sie trifft rechts nur einen, aber weit weg und mit allem auf einmal. Auf Dauer kommt dasselbe heraus, nur steht er
  dabei fast still und darf nicht verfehlen.
- **Geworfen ist die Machete nicht stärker als in der Hand.** Nah dran machen drei Hiebe mehr Schaden, auf Entfernung ist sie etwas langsamer als die Pistole,
  und nur in der Hand bringt sie dreimal so viel Munition ein.
- **Das Relikt bleibt, wie es war.** Keine seiner Zahlen und kein Würfel hat sich geändert; der Rauchtest hält das fest.

## 3 Wo was steht

| | |
| --- | --- |
| `game/data/arsenal.ts` | alle Zahlen: Werte je Waffe, Kaliber, Beute, wann der Altar was hergibt |
| `game/weapons/arsenal.ts` | tragen, wechseln, schießen, laden, Munition, die zweite Taste (`zweitens`) (`Rules.arsenal`, `null` beim Relikt) |
| `game/weapons/plasma.ts` | die Kugeln der Plasmakanone: Flug, Durchschlag, Zerplatzen |
| `game/weapons/raketen.ts` | die Raketen: Schub, Einschlag, Druckwelle; `flug.ts`: was sie mit den Plasmakugeln gemeinsam haben |
| `game/weapons/granaten.ts` | die Granaten: Bogen, Abprallen, Minen, Kettenreaktion – und was jede Sorte tut (`WIRKUNG`) |
| `game/weapons/riss.ts` | der Riss der Gravitationsgranate: Sog, Verschlucken, Zusammenfallen; sein Bild: `RISS_FS` und `SOG_FS` in `gfx/shaders.ts`, wie es einen hineinzieht: `gesogen` in `game/draw/brood.ts` |
| `game/weapons/wunden.ts` | Dum-Dum: der Treffer und die Wunde, die weiterblutet (`Enemy.wunde`) |
| `game/weapons/sprengsatz.ts` | die Explosionsgeschosse: stecken, zischen, hochgehen |
| `game/weapons/bolzen.ts` | die Bolzen des Plasmagewehrs: wen sie sich aussuchen, wie sie einbiegen |
| `game/weapons/klinge.ts` | die Hiebe der Machete: ihre Folge, wen sie erreichen, wie blutig sie ist |
| `game/weapons/wurf.ts` | die Machete, geworfen: Flug, Steckenbleiben, Rückweg |
| `game/weapons/laser.ts` | der Strahl: Hitze, wen er trifft, wo er endet, wie er aussieht; `stoesst`: alle Hitze auf einmal |
| `game/weapons/zweitschuss.ts` | die zweite Taste, wo man sie hält oder mehrere Schüsse folgen: zielen, merken, schwenken, fächern |
| `game/weapons/laeufe.ts` | die drehenden Läufe der Chaingun: Fahrt, Drehung, Hitze |
| `game/weapons/gun.ts` | `volley`: die Schrotgarbe; `game/weapons/casings.ts`: Hülsen, leere Magazine und Kisten |
| `art/waffen/arsenal/` | die Zeichnung: `teile.ts` (Werkstoffe, Stand, Hände), je Waffe eine Datei, `munition.ts` (die Patronen der besonderen Munition), `arsenal.ts` (Haltungen und Plätze), `fund.ts` (Fundstücke, Zeichen am Gürtel, Schachteln), `vorrat.ts` und `gehilfe.ts` (im Voraus gezeichnet, auf einem anderen Kern) |
| `hud/arsenal.ts` | welche Haltung wann zu sehen ist, Mündungsfeuer, Anzeige; `sorten`: die Reihe der Munition, `PATRONE_BILD`: ihre Zeichen |
| `klang/arsenal.ts` | Knall, Magazin, Pumpe, Patrone, Zelle, Motor, Gurt, Scharnier, Trommel, Rakete, Granate, Riss, Bolzen, Strahl, Kristall, Klinge |
| `scripts/waffe.mjs` | Werkstatt: `node scripts/waffe.mjs uzi` legt alle Haltungen mit Fadenkreuz nach `figur-out/` |

**Eine neue Munition** ist eine Zeile in `WAFFEN` mit `statt` und demselben `platz` wie ihre Waffe, dazu ihr Vorrat in `KALIBER` (`selten`) und ihr Platz in
`GABEN`. Sie braucht außerdem einen Zweig in `Arsenal.schuss`, einen Knall, ihr Zeichen (`PATRONE_BILD`), ihr Fundstück und ihre Schachtel
(`fund.ts`) und in `BAU` (`hud/arsenal.ts`), als welche Waffe sie gezeichnet wird. Wechseln, Vorrat, Paar, Reihe und Knopf kommen von selbst mit.

**Ein neuer Zweitschuss** ist eine Zeile `zweit` in `WAFFEN` (was, wie der Touch-Knopf heißt, was am Fadenkreuz steht) und ein neues Wort in `Zweit`. Was
sofort geschieht, gehört in `Arsenal.zweitens`; was ein Schuss ist, kommt in `update` an die Reihe, sobald die Waffe so weit ist (`solo`, `stoss`, `wirft`). Was
man hält oder was mehrere Schüsse nacheinander abgibt, steht in `Zweitschuss`; wie einer davon vom gewöhnlichen abweicht, sagt `Schuss`. Wann er
bereit ist, sagt `zweitBereit`, danach richten sich Zeichen, Knopf und Autopilot – der braucht noch eine Zeile in `zuendet`, `zielt` oder `haelt`
(`bot.ts`).

**Eine neue Granate** ist für das Spiel eine Waffe wie jede andere, nur dass die Zeichnung schon da ist. Sie braucht: wie weit sie wirkt, wie nah ihr
einer kommen darf und in welcher Farbe sie blinkt (`GRANATEN` in `data/arsenal.ts`), ihre Spitze (`SORTEN` in `art/waffen/arsenal/granatwerfer.ts`),
was sie tut (`WIRKUNG` in `weapons/granaten.ts`), dazu eine Zeile in `WAFFEN` mit `granate` und Platz 7 und ihre Munition in `KALIBER`. Fliegen,
abprallen, liegen und warten kann sie dann schon. Wo sonst noch etwas fehlt, meldet `tsc`.

**Eine neue Waffe** (ein Flammenwerfer etwa) braucht: eine Zeile in `WAFFEN` und, wenn sie etwas anderes verschießt, in
`KALIBER`; ihren Platz in `GABEN`; eine Zeichnung mit ihren Haltungen in `arsenal.ts`; einen Knall; und in `Arsenal.schuss` einen Zweig dafür, was
aus dem Lauf kommt. Gürtel, Munition, Altar, Radar, Tasten und Autopilot kommen dann von selbst mit – der Autopilot wählt sie erst, wenn `wunsch` in
`bot.ts` sie kennt. Bilder, die nur sie braucht (ihr Geschoss, ihr Fundstück), kommen erst in den Atlas, wenn sie zu sehen sind (`addSprite`):
Stehen sie unter den festen (`art/deko/`), rücken dort alle anderen, und der Rauchtest meldet jedes Bild des Relikts als verändert.

## 4 Ausprobieren

- `?waffen=klassisch` spielt sie für diesen Besuch, `?waffen=relikt` das Relikt, gleich, was eingestellt ist.
- `?arsenal=alle` hängt alles an den Gürtel, und nichts geht aus. `?arsenal=flinte` (`uzi`, `uzi2`, `pistole2`, `plasma`, `chaingun`, `doppelflinte`,
  `raketenwerfer`, `plasmagewehr`, `laser`, `machete`, `granatwerfer`, `gravitation`, `dumdum`, `dumdum2`, `spreng`, `superschrot`) legt nur diese in
  die Hand; mit der `2` als Paar.
- `?sim=…` rechnet damit genauso; die Zeile nennt dann, womit geschossen und wie viel Munition gefunden wurde.

## 5 Offen

- **Ab der zweiten Arena sind die Gegner leichter als mit dem Relikt** (`KLASSISCH_LEICHTER` in `difficulty.ts`, 4,5 Punkte Grundschwierigkeit): Treffer schmerzen
  weniger, die Brut ist etwas langsamer, gefährliche Arten kommen später. An Waffen und Wellen ändert das nichts. Gemessen am 2. Januar 2027, schwacher
  Schütze, 12 bis 24 Partien, geschaffte Wellen klassisch | Relikt (Standardfehler 0,3 bis 0,9): Glutkrypta 10,2 | 10,3, Beinhaus 10,3 | 10,2, Rabenstein 9,8 | 10,6,
  Hölle 8,9 | 10,4, Nebelklamm 9,7 | 10,2, Sonnengrab 9,9 | 7,6, Abstieg 10,8 | 10,4, Zwingburg 10,8 | 10,0, Katakomben 9,4 | 8,6. Ohne das waren es in der
  Glutkrypta 6,5 und im Beinhaus 5,6. Der starke Schütze schafft 7,8 | 7,8 und 7,0 | 9,2. Die Partien dauern hier länger, und bezwungen werden die
  Arenen seltener: Die letzten Wellen sind zäher. Wie sich die Waffen in der Hand eines Menschen anfühlen, zeigt erst das Spielen.
- Munition ist eher reichlich. Wird sie nie knapp, ist `BOX_HP` die Schraube dafür.
- Nach Welle 8 (ab der zweiten Arena: 7) kommt nichts Neues mehr. Alle zehn Zifferntasten sind vergeben; jede weitere Waffe teilt sich eine mit einer anderen (gleicher `platz`).
- **Weitere Sorten** sind schnell gebaut, für Uzi und Chaingun gibt es noch keine. Ab vier Sorten für eine Waffe wird die Reihe über dem Magazin breit.
