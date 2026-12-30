# NEONGRUFT

Schneller Arena-Shooter für zwischendurch – läuft komplett im Browser.
Düsterer Klosterhof, bunte Neonlichter, Monster als Pixel-Sprites, eine MG,
die mit jedem Kill wächst – und in jeder Welle liegt irgendwo eine Flinte,
eine Kettensäge oder ein Raketenwerfer bereit. Jede Welle ist ein Level mit Anfang,
Ende und Pause danach. Wer acht schafft, schaltet die nächste Arena frei, und wer unter dem Blutmond
den Fürsten stürzt, nimmt einen Segen mit. Nach der letzten – je nach Arena der achten oder zwölften, für geübte Spieler zehn
bis zwanzig Minuten – ist die Arena bezwungen, und ein Tor führt hinaus. Vier Schwierigkeitsgrade vom
gnädigen Novizen bis zum Märtyrer, jeder mit eigener Bestenliste.

Dazu ein zweiter Modus als Probe, was die Engine sonst noch trägt: **Turmsturm** – ein Hochhaus bei
Nacht, Etage für Etage nach oben, jede Etage eine Arena (siehe [Turmsturm](#turmsturm-testmodus)).

## Spielen

Der Titel ist ein kleines Menü: oben die Arena-Auswahl, darunter
`SPIEL STARTEN`, `MODUS`, `SCHWIERIGKEIT` und `EINSTELLUNGEN`. `↑` `↓` (oder `W` `S`,
Steuerkreuz, Mauszeiger) wählen den Eintrag, `←` `→` (oder `A` `D`) die Arena –
auf der Zeile `MODUS` stattdessen den Modus (`ARENEN` oder `TURMSTURM`), auf der Zeile
`SCHWIERIGKEIT` den Schwierigkeitsgrad –, `Enter`,
Leertaste, `A` am Gamepad oder ein Klick führen aus. Ist die Arena noch
gesperrt, steht statt „Spiel starten“ das Schloss.

| Eingabe | Aktion |
| --- | --- |
| `W` `A` `S` `D` | laufen |
| Maus | zielen (nur links/rechts, wie bei Doom) |
| Linksklick halten (oder `J`) | feuern |
| Rechtsklick (oder Leertaste) | Entladung – ab Feuerrate x3 (im Klosterhof ab `GLÜHEND!`) |
| `Shift` (oder mittlere Maustaste, `L`) | Schub: ein Satz in Laufrichtung, der rammt, was im Weg steht |
| `Tab` (oder `R`, `X`, Mausrad) | Sonderwaffe schultern bzw. wieder ziehen (nicht im Klosterhof) |
| `R` | im Klosterhof: nachladen |
| `1` `2` `3` / Maus + Klick | Segen wählen |
| `P` / `Esc` | Pause |
| `A` `D` / `←` `→` / Klick auf `<` `>` | Arena wählen (im Titel und nach dem Tod); im Turmsturm die Etage, auf der man beginnt |
| `←` `→` / `Enter` / Klick auf der Zeile `MODUS` | zwischen den Arenen und dem Turmsturm wechseln (im Titel) |
| `1` – `4` / Klick auf `<` `>` der Zeile | Schwierigkeitsgrad wählen (im Titel und nach dem Tod; nach dem Tod auch `W` `S` / `↑` `↓`) |
| `M` · `C` · `V` · `F` · `+` `-` | Ton · CRT-Wölbung · Helm-Visier · Vollbild · Maus-Empfindlichkeit |
| `O` / Menü im Titel, Knopf in der Pause | Einstellungen |

**Gamepad** (Standardbelegung, wird erkannt, sobald man einen Knopf drückt):
linker Stick läuft, rechter Stick zielt, `RT` (oder `X`) feuert, `A` (oder
`LB`) gibt Schub, `B` (oder `RB`, `LT`) zündet die Entladung, ein Klick auf
einen der Sticks wechselt zwischen Sonderwaffe und MG, `Start` pausiert.
In den Menüs wählen Steuerkreuz oder Stick, `A` bestätigt. Treffer,
Rammstöße und Entladungen rumpeln im Pad, wenn Browser und Pad das können. Die Hinweise im
Bild nennen jeweils das Gerät, das zuletzt benutzt wurde.

**Einstellungen** (`O`, am Gamepad `Y` oder `Select`, der Menüeintrag im
Titel oder der Knopf `EINSTELLUNGEN` in der Pause; aus dem Spiel heraus wird dabei
pausiert): Zeile mit `W` `S` bzw. Maus wählen, mit `A` `D`, den Pfeilen oder
einem Klick ändern, `Esc` führt zurück. Alles wird im Browser gemerkt.

| Einstellung | Wirkung |
| --- | --- |
| Maus-Empfindlichkeit | 0,2 bis 3,0 (auch mit `+` `-`); gilt auch für den rechten Stick |
| Auto-Feuer | die Waffe feuert von selbst, solange das Fadenkreuz auf einem Monster in Reichweite (16 Schritt; mit dem Splitter-Kern oder einer Sonderwaffe deren eigene) liegt und keine Wand dazwischen ist – zwei Klammern neben dem Fadenkreuz leuchten dann auf. Selbst feuern geht weiterhin. |
| Wackeln | wie stark die Kamera bei Treffern, Rückstoß, Rammstößen und Explosionen ruckt und die Taschenlampe schaukelt: aus bis 150 % (Grundeinstellung 100 %). Der rote Bildrand bleibt davon unberührt. |
| Blut | wie viel spritzt, an Boden, Wänden und Decke klebt und von dort heruntertropft: aus bis 200 % (Grundeinstellung 100 % – das ist schon viel). „Aus“ heißt: nur die bunten Funken und die flachen Flecken unter den Toten. Am Spiel selbst ändert es nichts. |
| CRT-Wölbung | (auch mit `C`; zunächst aus) wölbt das Bild wie eine alte Bildröhre, mit runden Ecken. |
| Interlaced | (zunächst an) Bildzeilen und Lochmaske wie auf dem Röhrenfernseher – unabhängig von der Wölbung. |
| Gegnerkontrast | Aus, Normal (zunächst) oder Stark: Monster bekommen einen feinen Saum um den Umriss und von weitem etwas mehr Licht, damit sie sich vom Hintergrund abheben. Stark: Saum und Licht deutlich kräftiger, auch aus der Nähe. Aus: sie stehen nur im Licht der Arena. |
| Helm-Visier | (auch mit `V`; zunächst aus) man schaut durch eine Schutzbrille mit durchgehendem Glas: ihr Rahmen steht im Bild (Bogen über der Stirn, Ausschnitt für die Nase), das Glas wölbt sich nach außen ums Gesicht, verzerrt die Welt zum Rand hin und lässt sie dort verschwimmen, und die Anzeigen sind ins Glas projiziert und folgen seiner Wölbung. Die Brille sitzt nicht bombenfest: Sie hinkt jeder Drehung nach, neigt sich hinein und federt aus – und wer sich schnell dreht oder läuft, sieht die Welt dahinter verwischen. Wer aus der Nähe tötet, bekommt Spritzer ab, die am Glas herunterlaufen und trocknen, und wer unter einer blutigen Decke steht, auch die Tropfen von dort; eigene Treffer stören kurz die Anzeigen, und unter halbem Leben reißt das Glas. Zu Beginn jeder Partie setzt man sie auf. Vorerst nur fürs Auge – am Spiel selbst ändert es nichts. |

**Handy und Tablet:** Erkennt das Spiel ein Mobilgerät (Touchscreen mit
Finger als Zeiger), blendet es im laufenden Spiel eine Touch-Steuerung ein –
auf dem Desktop bleibt sie unsichtbar:

| Fläche | Aktion |
| --- | --- |
| links: Stick | laufen – der Stick springt dorthin, wo der Daumen in der linken Hälfte aufsetzt |
| rechts: Zielfläche | waagerecht wischen zielt, solange der Finger liegt, wird gefeuert – auch sie springt unter den Finger |
| unten, links der Mitte: Munitionsanzeige | antippen schultert die Sonderwaffe bzw. zieht sie wieder |
| rechter Rand, oben | Entladung (leuchtet ab x3) |
| rechter Rand, unten | Schub (ein Ring zeigt, wie weit er wieder bereit ist; mit Doppelschub steht dabei, wie viele geladen sind) |
| oben rechts | Pause und Vollbild (Vollbild hält das Bild, wo der Browser es kann, quer fest) |

In den Menüs tippt man einfach auf die Einträge. Hochkant erinnert ein Hinweis
daran, das Gerät quer zu halten. Wird eine Tastatur, Maus oder ein Gamepad
benutzt, verschwindet die Steuerung bis zur nächsten Berührung. Zum Testen am
Desktop: `?touch` zeigt sie von Anfang an (bis zum ersten Klick oder Tastendruck),
`?touch=0` lässt sie auch auf dem Handy weg, bis man den Bildschirm berührt.

**Schwierigkeitsgrade:** Vier Stufen, vorgewählt ist der Pilger. Die Wahl
wird gemerkt; Bestwert und Bestzeit führt das Spiel je Arena **und** Stufe
getrennt (im Titel und beim Ergebnis steht jeweils der Wert der gewählten
Stufe). Arenen schaltet man auf jeder Stufe frei.

| Stufe | Leben | Lebenslichter | Treffer | Brut | Beute | erster Segen am Altar |
| --- | --- | --- | --- | --- | --- | --- |
| Novize | 150 | 2 (höchstens 3) | 70 % Schaden | 15 % weniger, etwas langsamer | reichlich | 72 Seelen |
| Pilger | 120 | 1 (höchstens 2) | 85 % Schaden | 8 % weniger | etwas mehr | 96 Seelen |
| Templer | 100 | – | voll | wie gehabt | wie gehabt | 150 Seelen |
| Märtyrer | 100 | – | 125 % Schaden | 15 % mehr, schneller, steilerer Anstieg, härterer Zorn | karg | 210 Seelen |

Der Templer ist die Gruft, wie sie vor den Stufen war – Bestwerte aus dieser
Zeit gehören ihm. Auf den leichteren Stufen hat der Fürst außerdem weniger
Leben und der Rausch kühlt langsamer ab, beim Märtyrer ist es umgekehrt.

**Der Kniff:** Die MG schießt anfangs langsam. Jeder Kill füllt die
Feuerraten-Leiste (x1 bis x6) – wer am Stück tötet, feuert immer schneller.
Ohne Kills kühlt sie wieder ab – aber nur, solange ein Gegner in Sicht ist
(freie Sicht, bis 20 Schritt): Gibt es nichts zu schießen, hält sich der Rausch (nur [das Relikt](#das-relikt-probe-im-klosterhof) erkaltet auch dann).
Auch jeder Treffer auf den Fürsten heizt ein wenig.

**Beute:** Die Brut lässt Herzen fallen (öfter, wenn es eng wird) und
gelegentlich eine Kraftgabe – reihum eine der drei:

| Kraftgabe | Wirkung |
| --- | --- |
| Overdrive (gelber Doppelpfeil) | 8 Sekunden volle Feuerrate |
| Raureif (Eiskristall) | die Brut erstarrt für 5 Sekunden fast völlig – sie bewegt sich, schlägt und spuckt in Zeitlupe, ihre Geschosse ebenso. Der Fürst lässt sich nur bremsen. Eine Leiste über dem Leben zeigt, wie lange noch. |
| Schutzsiegel (blauer Schild) | fängt den nächsten Treffer ab; man trägt bis zu drei |

**Lebenslichter:** Novize und Pilger bringen Kerzen mit (im HUD neben dem
Leben). Erlischt das Leben, erlischt stattdessen eine Kerze: man steht mit
halbem Leben wieder auf, und eine Schockwelle verschafft Luft. Selten fällt
ein Lebenslicht als Beute – so trägt man eines mehr als zu Beginn –, und ein
gefallener Fürst zündet ein erloschenes wieder an. Die Gruft gibt je Partie
aber nur begrenzt viele her (Novize 3, Pilger 2). Templer und Märtyrer spielen
ohne Netz.

**Seelenschale:** Jeder Kill füllt die Schale (die schmale Leiste unter den
Kills): Ghul 1 Seele, Irrlicht 0,4, Speier und Blähling 2, Koloss 6, Häscher
1,5, Schemen 2, Unke und Glöckner 3, ein Marodeur 2 und seine Flaschenteufel
je 1, Wiedergänger und Gerippe 1,5, Alb 2, Basilisk und Klageweib 3, Schinder und
Langfinger 5, Wicht 0,2, Feuerteufel 1, Blutschwinge 0,3, Rippenmaul 3 – Gezeichnete doppelt. Ist sie voll, wartet über dem Altar ein Segen – wer ihn
holt, wählt wie nach einem Fürsten einen von dreien. So kommt man auch
zwischen den Blutmonden zu Segen. Jeder weitere kostet mehr, und auf den
härteren Stufen ist die Schale von vornherein tiefer.

*Der Klosterhof ist zur Probe schon anders bewaffnet, siehe [Das Relikt](#das-relikt-probe-im-klosterhof). Was hier über MG, Uzis,
Rotglut und Sonderwaffen steht, gilt für die acht anderen Arenen.*

**Die Waffe wächst mit:** Mit dem Rausch steigt nicht nur die Feuerrate.

| Rausch | Waffe |
| --- | --- |
| x1 – x2 | die MG |
| x3 – x4 | Doppel-Uzis: die MG weicht zwei Uzis, eine in jeder Hand, die abwechselnd feuern |
| x5 – x6 | Rotglut: die Läufe glühen, jeder Schuss durchschlägt ein Monster und trifft das dahinter mit |

Fällt der Rausch unter x3, kommt die MG zurück.

**Munitionskerne:** Nach jeder geschafften Welle und mit jedem neuen Schub
erscheint über dem Altar in der Hofmitte ein Kern; wer an den Altar tritt, lädt
ihn für 10 Sekunden in die Waffe. Jeder Kill lädt den Kern um eine halbe Sekunde
nach (im HUD steht dann ein `+` hinter dem Namen) – solange du tötest, bleibt er.
Sobald am Altar der nächste wartet, lädt der alte nicht mehr nach und läuft aus.
In der Pause zwischen zwei Wellen steht seine Uhr. Kolosse lassen ebenfalls einen
Kern fallen. Ein neuer Kern ersetzt den alten, und Kerne wirken in jeder
Waffenform.

Acht Kerne gibt es, und jeder macht aus der Waffe eine andere. Sie kommen
reihum, nie zweimal derselbe hintereinander: Der erste Kern einer Partie ist
einer der vier einfachen, ab Welle 3 mischen sich die vier anderen dazu. Wer
einen Kern die ersten Male lädt, bekommt in einer Zeile gesagt, was er tut.

| Kern | ab Welle | Wirkung | Kern-Entladung |
| --- | --- | --- | --- |
| Splitter (magenta) | 2 | Fächer aus 5 Projektilen, kurze Reichweite, etwas langsamere Salven | **Splitterkranz:** Splitter nach allen Seiten, weit über die Welle hinaus |
| Blitz (cyan) | 2 | Treffer springt auf bis zu 3 Monster in der Nähe über | **Gewitter:** Blitze schlagen in die Nächsten ein, die noch stehen, und springen weiter |
| Brand (orange) | 2 | Schüsse durchschlagen alles und setzen Monster in Brand | **Feuersturm:** alles ringsum fängt Feuer |
| Frost (eisblau) | 2 | Treffer lassen kurz erstarren. Was erstarrt fällt, zersplittert: Eissplitter treffen die vier Nächsten und lassen sie erstarren – wer dann fällt, zersplittert wieder | **Frostnova:** alles ringsum erstarrt für 2,5 Sekunden, auch jenseits der Welle |
| Spreng (gelb) | 3 | jeder Schuss explodiert am Einschlag: Flächenschaden und Rückstoß, Schilde zerspringen. Deutlich langsamere Salven; dem Schützen selbst tut die Explosion nichts | **Sperrfeuer:** ein Kranz aus Sprengladungen geht reihum hoch |
| Geister (grün) | 3 | was die Waffe erlegt, kehrt als Geist zurück, sucht sich die nächste Brut – durch Mauern hindurch – und schlägt zu | **Geistersturm:** eine Schar Geister fährt aus |
| Säge (rot) | 3 | statt Kugeln fliegen Sägeblätter: langsam geworfen, aber sie durchschlagen alles, prallen dreimal von den Mauern ab und treffen auf dem Rückweg noch einmal; nach sechs Schnitten zerspringt ein Blatt | **Sägenkranz:** Blätter nach allen Seiten |
| Sog (violett) | 3 | der Einschlag reißt einen Schlund auf, der die Brut zu sich zieht, zermalmt und zum Schluss auseinanderwirft – der Fürst hält stand. Weitere Schüsse hinein füttern ihn. Die langsamsten Salven | **Mahlstrom:** drei große Schlünde ringsum |

Die Kerne ergänzen sich mit dem Gelände: Sägeblätter sind in engen Gängen am
stärksten, der Sog macht aus einer verstreuten Welle ein Ziel für die
Entladung, Geister holen die Brut hinter der Deckung hervor.

**Entladung:** Ab x3 lässt sich der Rausch als Schockwelle zünden. Je höher das
Level, desto größer und stärker; für einen Augenblick ist man unverwundbar.
Danach beginnt die Feuerrate wieder bei x1 – die Uzis sind also erst einmal
weg – und die nächste Entladung ist frühestens nach 4 Sekunden bereit.
Kills durch die Welle heizen gleich wieder etwas auf.

**Kern-Entladung:** Ist ein Kern geladen, nimmt die Entladung seine Farbe und
sein Wesen an (rechte Spalte der Tabelle; das Symbol im HUD trägt dann die
Farbe des Kerns). Das kommt zur Schockwelle hinzu – der Kern bleibt geladen,
und die Welle bleibt, was sie ist: der Notausgang.

**Sonderwaffen:** Ganz andere Kaliber als die MG – eigene Waffen mit eigenem
Vorrat, unabhängig von den Kernen. Ab Welle 2
erscheint ein paar Sekunden nach Wellenbeginn irgendwo in der Arena eine, ab
Welle 6 nach dem ersten Schub noch eine zweite
(`FLINTE LIEGT BEREIT!`): eine Lichtsäule in ihrer Farbe zeigt, wo, das Radar
ebenfalls. Sie liegt 45 Sekunden, dann ist sie weg; kommt die nächste, bevor
die alte geholt wurde, ersetzt sie sie. Die erste einer Partie ist immer die
Flinte, danach kommen sie reihum, nie zweimal dieselbe hintereinander.

| Sonderwaffe | ab Welle | Vorrat | Wirkung |
| --- | --- | --- | --- |
| Flinte (bernstein) | 2 | 18 Patronen | zehn Schrote in einem Kegel, kurze Reichweite. Jedes Schrot durchschlägt, was es trifft, und lässt es kurz taumeln – aus nächster Nähe räumt ein Schuss eine ganze Reihe ab. Nach jedem Schuss wird durchgeladen |
| Kettensäge (rot-orange) | 2 | ein Tank (100 %) | Feuer halten und hinein: die Kette schneidet bis zu vier Monster im Bogen direkt vor dir, und was sie erwischt, kommt nicht zum Zug. Jedes Monster, das sie fällt, gibt 4 Leben zurück. Sprit verbraucht sie nur, solange der Abzug gehalten wird |
| Granatwerfer (giftgrün) | 4 | 12 Granaten | wirft im Bogen; Granaten prallen von Mauern und Boden ab und gehen nach gut einer Sekunde hoch – oder sofort, wenn sie ein Monster treffen. Gut um die Ecke, über Kanten und in Rudel hinein |
| Plasmawerfer (türkis) | 4 | 90 Ladungen | Dauerfeuer aus glühenden Bolzen, schnell und genau. Bolzen zerschlagen Schilde |
| Raketenwerfer (orange) | 6 | 6 Raketen | eine Rakete, ein Krater: der größte Knall im Spiel, mit Extraschaden für das, was sie direkt trifft. Dafür wird nach jedem Schuss nachgeladen |

Die Sonderwaffe ersetzt die MG, solange sie in der Hand ist, und bleibt, bis
sie leer ist – unten links der Mitte stehen ihr Bild und ihr Vorrat. `Tab`
(oder `R`, `X`, Mausrad, Stick-Klick) schultert sie und holt MG oder Uzis
zurück, ein zweites Mal zieht sie wieder: Raketen für das Rudel aufsparen,
den Rest mit der MG erledigen. Dieselbe Waffe noch einmal aufzuheben füllt
sie auf (bis zum Anderthalbfachen), eine andere ersetzt sie.

Rausch und Kerne laufen weiter: Kills mit der Sonderwaffe heizen auf wie alle
anderen, und der Rausch lässt auch sie schneller feuern (bis zu 35 %; nur die
Säge sägt immer gleich schnell). Ein geladener Kern ruht, solange die
Sonderwaffe in der Hand ist – seine Zeit läuft erst weiter, wenn die MG
wieder dran ist –, und die Entladung bleibt jederzeit verfügbar. Der Segen
„Schweres Kaliber“ wirkt auch hier: ein Viertel mehr Schaden, etwas
langsamere Schüsse. Die eigenen Granaten und Raketen tun dem Schützen
nichts. Wer eine Sonderwaffe die ersten Male aufhebt, bekommt in einer Zeile
gesagt, was sie kann.

**Schub** (anderswo in diesem Text auch „Sprung“): Ein kurzer Satz in Laufrichtung (ohne Richtung: nach vorn), alle
1,6 Sekunden bereit – die Leiste über dem Leben zeigt es an. Im Schub ist man
unverwundbar: mitten durch ein Rudel, durch einen Fluchfächer hindurch oder
in der Krypta quer über einen Glutgraben.

**Rammen:** Der Schub ist auch eine Waffe. Was im Weg steht, bekommt ihn ab (4 Schaden):

- **Leichte** (Ghul, Speier, Häscher, Wicht, …) **erschlägt** er, sie fliegen davon.
- **Mittlere** (Gerippe, Unke, Gardist, …) **wirft** er **um**: Sie überschlagen sich, bleiben gut eine Sekunde liegen
  und rappeln sich wieder auf. Wer dabei ausholte, zielte oder jemanden am Haken hatte, tut es nicht mehr.
- **Schwere** (Koloss, Brecher, Schinder, Fürst) bleiben stehen und verlieren nur Leben.

Die volle Wucht reicht für drei, jeden weiteren wirft er nur noch um. Kleinvieh zählt dabei nicht mit, und wer hinter
einem steht, bekommt nichts ab: Zum Weglaufen taugt der Schub wie eh und je. Wen man in die Glut rammt, der verbrennt.
Bei jedem Stoß stockt das Bild einen Augenblick, die Kamera ruckt, und jeder weitere klingt höher; ab dem zweiten
zählt eine Zahl am Fadenkreuz mit. Acht Segen bauen den Schub aus (siehe unten).

**Gnadenstoß:** Wer schwer angeschlagen ist, taumelt manchmal: Er leuchtet pulsierend blau, über ihm schwebt ein
blaues Herz, und auf dem Radar blinkt er. Vier Sekunden lang schleppt er sich nur noch dahin (ein Fünftel seines Tempos) und greift nicht
an, danach läuft und kämpft er weiter wie zuvor. Rammt man ihn vorher, zerreißt es ihn, auch einen Koloss, und das lohnt sich:

- **Leben:** Kleine Herzen fliegen einem zu, von Großen zusammen 25, von allen anderen 10; unter 40 % Leben anderthalbmal so viel.
  Im Turm sind es 10 und 4, denn dort kommen die Großen viel öfter. Danach fällt eine Weile kein gewöhnliches Herz.
- **Schub:** Er ist sofort wieder geladen, und eine halbe Sekunde lang trifft einen nichts.

Der Schub zieht zu ihm hin, auch wenn er etwas zu weit weg oder etwas daneben steht; sobald er ihn erreicht, pulsiert der Taumelnde
schneller. In den ersten 0,6 Sekunden prallt alles an ihm ab, damit man ihn nicht versehentlich erschießt. Danach geht das, gibt
aber nichts extra. Das Auto-Feuer lässt ihn aus.

Es trifft nur wenige, und jeden höchstens einmal:

| Gegner | taumelt |
| --- | --- |
| Große (Koloss, Schinder, Rippenmaul, Brecher, Söldner) | immer, sobald ihnen ein Viertel ihres Lebens bleibt |
| Mittlere (Unke, Gerippe, Blähling, Schemen, Gardist, …) | wenn schon der erste Treffer sie unter ein Drittel bringt |
| Leichte und Mittlere, wenn man selbst unter 40 % Leben hat | sobald sie unter ein Drittel fallen |

Zwischen zweien, die nicht zu den Großen gehören, liegen mindestens acht Sekunden. Der Fürst, der Langfinger und Kleinvieh
taumeln nie, ebenso keiner, der mehr als zwölf Schritt entfernt ist. Zwei Segen machen daraus mehr: Henker und Schlachtfest.

**Multikills:** Wer drei oder mehr Monster in einem Atemzug erledigt, bekommt
Bonuspunkte – je mehr, desto steiler (Dreifach, Vierfach, Massaker, Gemetzel,
Apokalypse). Der Rausch multipliziert mit. Irrlichter, Wichte und Blutschwingen zählen halb.
Ab fünfen steht das Wort groß auf der Bühne und tropft, darunter nur im Ticker.

**Was im Bild steht:** Jede Meldung hat ihren Platz, und an jedem Platz spricht nur eine.

| Platz | was dort steht |
| --- | --- |
| Kopfzeile (oben Mitte) | die Welle mit ihrer Leiste, darunter genau eine Zeile: das Dringendste – eine Warnung der Arena, der Countdown, die letzten Gegner, der Pakt |
| Bühne (darunter) | das Große, eins nach dem anderen: `WELLE 3`, `BLUTMOND`, `GESCHAFFT!`, `MASSAKER x6` |
| Fadenkreuz | was einem gerade selbst geschieht (`AM HAKEN!`, `DU BRENNST!`) – sonst dort nichts |
| Ticker (unter dem Radar) | was nebenbei gelingt, herunterfällt oder bereitliegt (`EIGENTOR`, `KERN AM ALTAR`); Gleiches zählt mit, statt sich zu wiederholen |
| Karte (links) | Erklärungen (`NEU: SCHEMEN`); sie wartet, bis man die Bühne gelesen hat |
| Leiste des Rauschs (unten rechts) | eine neue Stufe (`DOPPEL-UZIS!`) |
| Punktestand (oben links) | Extrapunkte; darunter Zeit und Bestwert |

**Blutmond:** Jede vierte Welle (4, 8, 12, …) endet mit dem Fürsten der Arena:
Ist das Kontingent der Welle fast gefallen, färbt sich der Himmel rot, und er
steigt aus dem Boden. Er schreitet auf Abstand um einen herum, schleudert
Fluchfächer und Fluchringe, beschwört Irrlichter und wechselt durch den Raum,
wenn man ihm zu nahe kommt oder sich vor ihm versteckt. Unter 40 % Leben gerät
er in Raserei und lässt jeder Salve eine zweite folgen. Er bringt ein
Gefolge mit, beim ersten Mal ein kleines, und auch das ist abgezählt: ist es
gefallen, steht er allein da und ruft nur noch Irrlichter. Fällt er, zerfällt
seine Brut mit ihm, die Welle ist geschafft, es regnet Herzen und einen Kern –
und man wählt einen von drei Segen; einer davon gehört immer zum Schub, solange dort noch einer offen ist. Jeder weitere Fürst hat
mehr Leben und zaubert schneller.

**Wer er war** (`?zoo=fuerst`): Einmal war er wirklich ein Fürst. Er wollte über alles herrschen, was unter der Erde liegt,
und hat unterschrieben. Der andere hat Wort gehalten – nur stand nirgends, wer dabei wen trägt. Seitdem
geht der Teufel in seinem Mantel umher, doppelt so groß wie die Brut, auf Hufen, mit einem Stierschädel, an dessen Horn schief die
Fürstenkrone hängt. Der Vertrag ist ihm auf die Brust genagelt. Und was vom Fürsten übrig ist, sitzt ihm auf dem Bauch: ein
Gesicht, mit Klammern festgemacht, die Lider zugenäht. Zaubern kann nur das Gesicht.

- **Er zaubert mit fremdem Mund.** In den Mundwinkeln hängen zwei Ketten: Daran reißt der Teufel ihm das Maul auf, und es schreit
  den Fächer hinaus. Für den Ring schlägt er beide Fäuste in den Boden, für die Irrlichter wirft er den Mantel auf, und was vom Himmel
  kommen soll, ruft er mit erhobenen Armen herab. Jeder Fluch ist ein brennender Schädel, und Hörner hat er auch schon.
- **Der Mantel ist mit Gesichtern gefüttert.** Holt er aus, sehen sie her. Die Schleppe tragen ihm die, die unter der
  Erde liegen: Ihre Hände kommen mit.
- **Kommt man ihm zu nah, frisst das Gesicht ihn auf,** Mantel, Hufe, Hörner, zuletzt sich selbst, und anderswo setzt es
  ihn wieder zusammen.
- **In Raserei bricht ihm das Horn ab,** die Krone fliegt davon, die Nähte reißen, und durch die Risse in seiner Haut glüht es.
- **Er stirbt gründlich:** Er kippt um. Oder das Gesicht bekommt den Mund nicht mehr zu und verschlingt ihn. Oder die Hände aus der
  Grube holen ihn, denn so steht es im Vertrag. Trifft man ihn mitten im Zauber, geht der Fluch nach innen los
  und reißt ihn in zwei Hälften. Eine Explosion lässt von ihm Rippen, Gedärm und ein Gesicht übrig, das noch schreit.

Jede Arena hat ihren eigenen:

| Fürst | Arena | woran man ihn erkennt |
| --- | --- | --- |
| Gruftfürst | Klosterhof | aschviolette Haut, Mantel aus Kirchenpurpur, Stierhörner |
| Aschefürst | Glutkrypta | verkohlt, in den Rissen glimmt es; Widderhörner |
| Gebeinfürst | Beinhaus | trägt die Knochen außen, auf jeder Schulter einen Schädel, der sich in ihm verbissen hat |
| Flutfürst | Stufenstadt | ertrunken und wieder aufgetaucht: Hörner aus Koralle, Seepocken, ein Tau um den Leib und vor der Stirn ein Licht wie ein Tiefseefisch |
| Sturmfürst | Sturmfeste | Hörner wie zwei Blitze, Fangstangen auf den Schultern; zaubert er, springt der Funke über |
| Frostfürst | Frostwarte | weißes Fell, ein Geweih aus Eis, der Bart gefroren |
| Höllenfürst | Hölle | rot und der massigste von allen; statt des Mantels hat er Schwingen, statt des Haars eine Mähne aus Feuer |
| Maschinenfürst | Tech-Labor | nachgebaut: Platten statt Haut, ein einziges Auge, das Gesicht schwimmt in Nährlösung hinter Glas |
| Nebelfürst | Klamm | überwachsen: Moos, Pilze, Efeu, und von den Ästen auf seinem Kopf hängen Flechten |
| Salzfürst | Walstatt | im Totenlicht verkrustet, zwischen den Hörnern aus Walrippe eine Tranlampe; im Rücken stecken noch die Harpunen, sein Mantel ist ein Segel |

**Der Aschefürst:** In der Glutkrypta kämpft der Fürst anders. Statt Flüchen
wirft er Glutgeschosse, und statt des Fluchrings lässt er Glutsäulen aus dem
Boden brechen: Glutkreise glimmen auf, ein Ring zieht sich zusammen, einen
Atemzug später schießt dort die Glut empor. Die erste Säule zielt dorthin, wohin man
gerade läuft, die übrigen streuen ringsum – stehen bleiben ist keine gute
Idee. In Raserei (und ab dem dritten Fürsten ohnehin) läuft zusätzlich eine
Glutspur vom Fürsten auf den Spieler zu. Der Sprung trägt unversehrt hindurch;
Bodenmonster, die in einem Glutkreis stehen, fangen Feuer.

| Segen | Wirkung |
| --- | --- |
| Blutdurst (2 Stufen) | Kills heilen – anfangs höchstens 1 Leben je Sekunde und Stufe; mit den Wellen und im späten Zorn wird er wie die Herzen geiziger (Welle 20: alle 2 Sekunden) |
| Eisenherz (3) | +30 maximales Leben und voll geheilt |
| Langer Atem (2) | der Rausch kühlt langsamer ab |
| Kernschmied (2) | Kerne halten 50 % länger |
| Windläufer (2) | schneller laufen, der Schub lädt eher nach |
| Nachhall | nach der Entladung bleibt der halbe Rausch stehen |
| Vergeltung (2) | jeder Treffer, den man einsteckt, schlägt als Druckwelle zurück |
| Schweres Kaliber | +1 Schaden je Schuss, etwas langsamere Salven |
| Schutzsiegel (2) | fängt einen Treffer ab und ist mit jedem Nachschub einer Welle wieder frisch |
| Gier (2) | Punkte x1,5 – dafür 20 maximales Leben weniger |
| Phönix | einmal dem Tod entkommen, mit halbem Leben und einer Schockwelle |
| Seelensog | Beute fliegt aus der Ferne zu, Herzen heilen 10 mehr |
| Steinhaut (2) | Treffer schmerzen je Stufe 15 % weniger |
| Grabräuber (2) | die Brut lässt je Stufe 40 % mehr Beute fallen |
| Frosthauch | was die Entladung trifft, erstarrt für 3 Sekunden |
| **Schub:** Doppelschub (2) | je Stufe eine Ladung mehr: zack, zack. Der zweite Druck darf schon im ersten Schub kommen |
| **Schub:** Rammbock (2) | die volle Wucht trifft jeden, und sie wächst auf 7, dann auf 10 Schaden; auch Schwere taumeln, nur der Fürst nicht |
| **Schub:** Einschlag | ab drei Gerammten endet der Schub mit einer Explosion, die mit jedem weiteren größer wird |
| **Schub:** Domino | wer wegfliegt, reißt um, was er trifft – und der den Nächsten |
| **Schub:** Schwung (2) | jeder Kill mit dem Schub verkürzt die Pause bis zum nächsten, höchstens auf die Hälfte |
| **Schub:** Glutsprung | der Schub setzt in Brand, was er streift, und greift etwas weiter zur Seite |
| **Schub:** Henker (2) | für den Gnadenstoß taumeln mehr Gegner, und zwar länger: Großen darf noch 35, dann 45 % ihres Lebens bleiben, den anderen 45, dann 55 %; bei den Mittleren zählt jeder Treffer, nicht nur der erste. Sie taumeln 5, dann 6 Sekunden, und zwischen zwei Kleineren liegen nur noch 5, dann 3 |
| **Schub:** Schlachtfest | vom Gnadenstoß läuft eine blaue Welle fünfeinhalb Schritt weit und steckt bis zu drei an: Sie taumeln mit (Große nur, wenn ihnen höchstens das halbe Leben geblieben ist). Rammt man einen von ihnen, springt es weiter, aber nur noch auf solche, die schon verletzt sind |

Die Segen des Schubs greifen ineinander: Folgt der zweite Schub gleich auf den ersten, zählen die Gerammten zusammen,
und der Einschlag kommt erst nach dem zweiten. Was Domino umreißt, zählt für ihn mit. Und was der Einschlag tötet, lädt mit Schwung nach.
Beim Gnadenstoß verletzt Domino die Umstehenden: So springt das Schlachtfest auch auf die weiter, die eben noch heil waren.

**Zorn der Gruft:** Geschenkt gibt es die Segen nicht. Mit jedem gefallenen
Fürsten trifft die Brut härter, läuft schneller, kommt zahlreicher (im HUD:
`ZORN` neben der Welle) – und immer mehr Monster sind gezeichnet. Jeder Fürst
wiegt dabei schwerer als der davor: wer sich mit Segen eindeckt, hält trotzdem
nicht ewig durch. Schneller und zahlreicher wird die Brut dabei nur bis zu
einer Grenze (10 % Tempo, die Hälfte mehr Nachschub) – härter trifft sie ohne
Ende, ab dem fünften Fürsten aber nur noch halb so steil. Dafür wird die Gruft
von da an geiziger: Herzen und Blutdurst lassen mit jedem weiteren Fürsten
länger auf sich warten. Wer spät fällt, fällt so am aufgelaufenen Schaden und
nicht an einem einzelnen Treffer.

**Gezeichnete:** Ab dem ersten gefallenen Fürsten trägt manches Monster ein
Mal: Es ist eingefärbt, hat einen Lichthof und sein Zeichen über dem Kopf; auf
dem Radar ist es ein größerer Punkt. Je Zorn sind es 7 % mehr, höchstens
30 %. Wer einen Gezeichneten erlegt, bekommt dreifache Punkte, doppelt so viel
Rausch und öfter ein Herz. Irrlichter, Flaschenteufel, Langfinger und
Fürsten tragen nie ein Mal.

| Mal | Wirkung |
| --- | --- |
| Schild (cyan) | eine Blase fängt Kugeln ab – Entladung, Explosionen (auch die des Spreng-Kerns) und Glutsäulen zerschlagen sie sofort, Brand frisst sich hindurch |
| Hast (rot) | läuft, schlägt und spuckt deutlich schneller |
| Brut (grün) | zerfällt beim Tod in Irrlichter |
| Fluch (magenta) | stirbt mit einem Ring aus Flüchen |

**Vorzeichen:** Jede dritte Welle (3, 6, 9, …) steht unter einem Vorzeichen,
das ihr eine Eigenheit gibt – nie dasselbe zweimal hintereinander. Es gilt für
diese eine Welle und steht so lange neben der Wellenanzeige. Auf Welle 12,
24, … gilt es auch für den Fürsten an ihrem Ende. Die Pause danach ist frei davon.

| Vorzeichen | Wirkung |
| --- | --- |
| Goldrausch | alle Punkte zählen doppelt – und ein Langfinger schleicht herein |
| Schwarm | nur Irrlichter – dafür in Scharen |
| Finsternis | Fackeln und Laternen erlöschen, nur Kristall und Mündungsfeuer leuchten noch – dann klickt es, und die Taschenlampe geht an |
| Morsch | ein Treffer genügt – dafür kommen mehr |
| Fieber (ab Welle 6) | der Rausch kühlt nicht ab – dafür kommen mehr |
| Hetzjagd (ab Welle 6) | die Brut rennt, Kills heizen doppelt |
| Pulverfass (ab Welle 6) | Blählinge in Dreierrotten, so dünnhäutig, dass einer alle mitreißt |
| Kernregen (ab Welle 6) | die Brut lässt Munitionskerne fallen |
| Gezeichnete (ab Welle 6) | jedes dritte Monster trägt ein Mal |

### Das Relikt (Probe im Klosterhof)

Im Klosterhof trägt man statt MG, Uzis und Sonderwaffen eine einzige, eigene Waffe, die mit einem wächst. Überzeugt das, bekommen
es alle Arenen; Plan und Zahlen stehen in [`docs/waffensystem.md`](docs/waffensystem.md). Zum Vergleichen schalten `?waffen=neu` und
`?waffen=alt` in jeder Arena um.

- **Der Rausch lässt sie wachsen:** Jeder Kill heizt sie auf, und je heißer, desto größer, von Stufe I bis IV. Mit jeder bekommt sie eine Mündung
  mehr, und aus jeder fliegt etwas: zwei, dann drei Bolzen, Blitze, Blätter oder Explosionen. Dazu schießt sie mit jedem Kill ein wenig schneller,
  bis zu zweieinhalbmal so schnell. Die vier Felder über der Munition zeigen, wie heiß sie ist. Zum ersten Mal auf einer Stufe glüht sie weiß, und eine
  Druckwelle hält die Brut auf Abstand; danach geht der Wechsel nebenbei, und man schießt weiter.
- **Steht der Kampf still, kühlt sie ab**, auch in der Pause und wenn niemand in Sicht ist. Langsamer wird sie gleich, die Stufe hält sich
  noch fünf Sekunden und fällt dann, immer nur um eine: aus voller Hitze nach gut 8 Sekunden auf III, nach 18 auf I. Wer lädt, kühlt langsamer ab.
- **Nicht jede Stufe ist gleich frei:** anfangs bis II, ab Welle 3 bis III, und IV gibt es erst nach dem ersten Fürsten. Bis dahin hängt in der
  Anzeige ein Schloss davor. Beim Fürsten heizt jeder Treffer.
- **Auf Stufe IV erwacht sie:** Das Glas springt, und davor sitzt der Schädel eines Tiers.
  Größer wird sie dabei nicht. In jedem Kern ruht ein anderes, und jedes kann etwas, das es sonst nicht gibt:
  - `BLITZ`, der **Hirsch**: Seine Blitze bleiben gut zwei Sekunden an den Gegnern hängen, gehen mit ihnen mit und springen weiter, wenn
    einer fällt. Dazu fliegt alle zwei Sekunden ein Kugelblitz aus dem Geweih, schwebt über den Köpfen und zuckt nach allen darunter.
  - `SPRENG`, der **Widder**: Wo der mittlere Schuss einschlägt, rennt er geradeaus weiter und sprengt sich mit vier Tritten durch die Meute.
  - `PLASMA`, die **Kobra**: Alle zwei Sekunden löst sich eine Schlange, sucht sich selbst vier Gegner und beißt jeden einmal.
  - `SÄGE`, der **Wolf**: Die Blätter prallen nicht mehr ab, sondern kehren zu ihm zurück und schneiden unterwegs alle noch einmal.
  - `BRAND`, der **Drache**: Wo seine Flamme hinging, brennt der Boden gut drei Sekunden weiter. Ihm selbst tut das nichts.
  - `BLEI`, der **Stier**: vier Läufe, und jede vierte Kugel stößt durch die ganze Reihe und wirft zurück, wen sie trifft.

  Ohne Kern ruht nichts in ihr, dann bleibt es bei Stufe III, bis man einen nimmt. Wer danach den Kern tauscht, bekommt sofort das andere Tier.
- **Kerne bestimmen, wie sie schießt.** Nach jeder Welle kreisen zwei über dem Altar (die ersten beiden schon in Welle 1), einen darf man nehmen. Er
  bleibt, bis man ihn tauscht. Wer behält, was er hat, bekommt volle Magazine.
- **Segen bestimmen, was sie kann**, und das bleibt die ganze Partie. Bei jeder zweiten Wahl ist einer eigens für sie dabei: zuerst der `ZWILLING`, dann
  der, der ihren Kern vollendet. Der Zwilling legt eine zweite in die linke Hand; nur Plasma fügt beide zu einer
  zusammen. Kein Segen steht zweimal hintereinander zur Wahl. `KERNSCHMIED` gibt es hier nicht, und `SCHWERES KALIBER` bleibt weg, sobald sie
  vollendet ist.
- **Magazin und Vorrat** begrenzen sie. Die Ampullen im Magazin sind die Schüsse; neue lassen Gegner fallen. Das MG hat stattdessen einen Gurt
  aus Patronen, 45 bis 130 Schuss. Ist alles leer, sammelt sie sich langsam selbst ein halbes Magazin.
- **Entladen** kann man ab Stufe III. Das kostet die Hitze, und die Stufe fällt danach wie beim Abkühlen.

| Kern | Schuss | mit diesem Segen vollendet |
| --- | --- | --- |
| `BLITZ` | springt von Gegner zu Gegner | `LANGER ATEM`: Dauerstrahl |
| `SPRENG` | langsam, aber jeder Schuss explodiert | `SCHWERES KALIBER`: Mörser |
| `PLASMA` | Dauerfeuer, das Schilde bricht | `ZWILLING`: Doppelplasma, aus zwei Waffen wird eine schnelle |
| `SÄGE` | Blätter, die alles durchschlagen und abprallen | `BLUTDURST`: Blutsäge, die heilt |
| `BRAND` | Feuerstoß auf kurze Entfernung | `GLUTSPRUNG`: Flammenwerfer |
| `BLEI` | ein MG: schnell, genau, weit. Leuchtspuren, Querschläger und Hülsen; auf Stufe II zwei Läufe, auf III drei, die sich drehen und dafür erst hochfahren | `SCHWERES KALIBER`: Sense, deren Kugeln durch die ganze Reihe gehen |

Beim ersten Altar einer Partie liegt `BLEI` immer unter den beiden Kernen.

**Beim Schub nach vorn** schießt der linke Unterarm quer ins Bild, die Faust geballt; die Waffe weicht zur Seite, und bei jedem Aufprall
ruckt er. Seine Schiene ist aus dem Stoff der Waffe: Glas mit Licht darin, von Rippen gehalten, die in Dornen auslaufen. Was man an Segen
hat, sieht man ihm an: `RAMMBOCK` gibt ihm Hörner und längere Dornen, `GLUTSPRUNG` lässt ihn brennen, und solange ein `SCHUTZSIEGEL` hält,
stößt er es als Fensterrose aus Licht vor sich her.

Die Wellen sind dieselben wie mit dem alten Arsenal, und das Relikt ist darauf abgestimmt. Ohne Kern fällt darum kein Ghul mit einem Schuss.

**Der Fürst** hält gegen diese Waffe mehr aus und kämpft in drei Akten. Am Ende der ersten beiden (Marken auf seiner Leiste) entzieht er sich, und gut
zweieinhalb Sekunden prallt alles an ihm ab: Eine blaue Blase umgibt ihn. Zurück bleiben Ampullen. Im letzten Akt rast er.

### Wellen, Druck und Fährte

Eine Welle ist ein Level. Sie hat ein festes **Kontingent** an Brut und ist
geschafft, wenn es gefallen ist – nicht, wenn eine Uhr abläuft. Kein Monster kommt
in die nächste Welle mit.

| Abschnitt | was geschieht |
| --- | --- |
| Ankunft | nur zu Beginn einer Partie: fünf Sekunden Stille (`DIE BRUT KOMMT IN 5`), im Bild stehen der Name der Arena und was an ihr anders ist. In den ersten drei Partien sind es acht Sekunden, und Hinweise zeigen Steuerung, Sprung und den violetten Dunst der Brutpforten. Bot, Zoo und `?sim` überspringen sie |
| Auftakt | der Titel (`WELLE 3`), zweieinhalb Sekunden Zeit, dann treten die Ersten an |
| Schübe | das Kontingent kommt in zwei oder drei Schüben, dazwischen ein Tal von ein paar Sekunden, in dem nichts nachkommt. Jeder neue Schub bringt einen Kern an den Altar und frische Schutzsiegel |
| Ausklang | der Nachschub ist versiegt. Die letzten drei stehen hell auf dem Radar (`NOCH 2 GEGNER`), verlieren die Fährte nicht und laufen schneller; wer sich trotzdem nicht blicken lässt, tritt nach 14 Sekunden an einer Pforte in der Nähe neu an |
| Fürst | nur in jeder vierten Welle: sein Fall beendet sie |
| Geschafft | `GESCHAFFT!` – vom Altar kommen Herzen geflogen, wenn Leben fehlt, nach jeder zweiten Welle eine Kraftgabe, und am Altar wartet ein Kern |
| Pause | 30 Sekunden, nach einem Fürsten 45. Der Countdown steht oben |
| Ende | nach der letzten Welle statt der Pause: die Arena ist bezwungen, am Altar öffnet sich das Tor |

**In der Pause** ist Ruhe: kein Unwetter, keine Abriegelung, keine Flut. Rausch,
Kern und Kraftgaben halten sich (nur das Relikt erkaltet), und Beute verfällt nicht. Wer nicht warten mag,
bleibt drei Sekunden am Altar stehen und ruft die nächste Welle – für jede
Sekunde, auf die man verzichtet, gibt es Punkte.

**Das Ende:** Eine Arena hat eine feste Zahl von Wellen: der Klosterhof acht, alle anderen zwölf. Oben steht,
wie weit man ist (`WELLE 5/12`), und die letzte wird angekündigt (`LETZTE WELLE`). Sie endet immer mit einem Fürsten.
Wer gut trifft, ist damit im Klosterhof nach gut zehn Minuten durch, sonst nach knapp zwanzig; wer die Wellen langsamer
räumt, braucht bis zur Hälfte länger (gemessen mit dem Autopiloten).

Mit dem Fall des letzten Fürsten ist die Arena **bezwungen**: die Uhr steht, Bestwert und Bestzeit sind sofort gemerkt,
und nichts tut mehr weh. Statt eines Segens, den niemand mehr braucht, gibt es ein Zehntel der Punkte obendrauf. Dann
steigt das **Tor** aus dem Altar: ein goldener Spitzbogen, fest im Raum. Seine Zeichen glühen auf, in ihm reißt der Blick
in ein Wurmloch voller Sterne auf, und vorn wie hinten schiebt sich eine Stufe aus dem Boden. Es wendet sich dem Spieler zu.
Über die Stufe geht man hinauf und hindurch – wann, ist jedem selbst überlassen. Dahinter steht das Ergebnis: Punkte, Zeit,
Kills, Fürsten, Segen und die Bestwerte. Die nächste Arena ist schon gewählt, `WEITER` beginnt sie. Segen
nimmt man nicht mit: jede Arena fängt von vorn an.

**Die Rufserie:** Wer Welle um Welle selbst ruft, sammelt eine Serie. Jede gerufene
Welle macht alle Punkte 5 % mehr wert, bis zu 50 % (gelb neben dem Punktestand). Lässt
man eine Pause ablaufen, ist sie vorbei.

**Der Pakt:** Ab der zweiten Welle fragt der Altar beim Rufen, unter welchem Pakt die
Welle kommen soll. Das Spiel hält dafür an. Zur Wahl stehen: keiner (vorgewählt) und zwei
Lasten, die nur diese eine Welle gelten. Wer sie schafft, bekommt den Lohn, der auf der
Karte steht. Wer die Pause ablaufen lässt, bekommt keinen angeboten.

| Pakt | ab Welle | Last | Lohn |
| --- | --- | --- | --- |
| Eile | 2 | die Brut ist 20 % schneller | volles Leben, zwei Kraftgaben oder viele Seelen |
| Blöße | 2 | Treffer schmerzen 30 % mehr | ebenso |
| Dürre | 2 | die Brut lässt keine Herzen fallen | ebenso |
| Übermacht | 3 | das Kontingent ist doppelt so groß und kommt dichter | ein Segen |
| Kolosse | 5 | jeder Schub bringt drei Kolosse zusätzlich | ein Segen |
| Male | 5 | mindestens jedes zweite Monster ist gezeichnet | ein Segen |

Nach einem erfüllten schweren Pakt (Lohn: ein Segen) stehen drei Wellen lang nur leichte
zur Wahl. Die Höchstzahl an Gegnern gilt auch unter einem Pakt. Für die letzte Welle zahlt der Altar in Punkten:
5 % des Punktestands für einen leichten Pakt, 15 % für einen schweren.

Die Leiste unter `WELLE 3` zeigt, wie viel schon gefallen ist; die Kerben sind die
Schübe. Wellen beginnen kurz und werden länger, und sie sind **verschieden gebaut**:

| Verlauf | Wellen | |
| --- | --- | --- |
| stetig | 1, 2, 4, 9, 13 … | zwei gleiche Schübe |
| anschwellend | 3, 7, 11, 15 … | beginnt sacht, endet im Gedränge |
| in Schüben | 5, 8, 12, 16 … | drei kräftige Schübe mit längeren Tälern |
| kurz und heftig | 6, 10, 14, 18 … | zwei dichte Schübe |

Wie voll es wird, begrenzen zwei Dinge:

- **Höchstzahl:** In der Arena ist Platz für 18 Monster zugleich (Novize 15,
  Pilger 17, Märtyrer 21) – in jeder Welle, gleich wie groß ihr Kontingent ist.
  Je weitläufiger die Arena, desto mehr: in der Hölle sind es 40 % mehr als in
  der engen Frostwarte (bevor deren Tore auftauen), in den ersten drei Arenen 12 bis 17 %. Dort öffnen sich die Pforten auch eher vor einem als im Rücken.
  Kleinvieh (Irrlichter, Wichte, Blutschwingen) braucht nur einen
  halben Platz, ein Marodeur zwei: Er bringt ja zwei mit. Das gilt für alles, auch für Rotten und Beschworenes. Die ersten
  Wellen nutzen davon nur einen Teil: Welle 1 gut ein Viertel, Welle 4 gut die
  Hälfte, erst Welle 8 alles.
- **Druckgrenze:** Der Regisseur zählt, was dem Spieler im Umkreis von zehn
  Schritt auf den Fersen ist (jede Art wiegt, was sie kostet: ein Ghul 1, ein
  Koloss 7). Liegt das über der Grenze der Welle, hält er den Nachschub
  zurück – wer bedrängt ist, bekommt nicht noch mehr auf den Hals. Die Grenze
  wächst mit den Wellen und hat ein Ende. Dasselbe gilt für das, was noch auf dem
  Weg ist: wer davonläuft, zieht kein Heer hinter sich her. Solange ein Fürst
  wütet, liegt die Grenze tiefer (bei 70 %), damit der Kampf lesbar bleibt; ab
  Welle 12 schrumpft diese Schonung.

**Der Nachschub hält mit:** Wer schnell räumt, wartet nicht. Je leerer die Arena
ist, desto rascher kommt die Brut nach (bis zum Fünffachen), und die Welle wächst
dabei um bis zu 60 %, statt nur schneller vorbei zu sein. Wer weniger als ein
Drittel seines Lebens hat, bekommt das gewöhnliche Tempo.

Wo die Brut herkommt und wie sie einen findet:

- **Brutpforten:** Der Nachschub tritt nicht irgendwo ringsum aus dem Licht,
  sondern an wenigen Stellen ein Stück Weg entfernt – in Welle 1 an zweien, ab
  Welle 2 an dreien, ab Welle 12 an vieren. Sie sind **reihum** dran: Schon die
  ersten Gegner einer Welle kommen aus verschiedenen Ecken, nie alle aus einem
  Punkt. Große Rudel (Wichte, Irrlichter) teilen sich auf zwei Pforten auf und
  stehen locker. Violetter Dunst steigt dort auf, und das Radar zeigt jede Pforte
  als kleines violettes Kreuz (am Rand, wenn sie weiter weg liegt). Kommt man
  einer zu nahe, weicht sie sofort; läuft man ihr davon, rückt sie erst nach vier
  Sekunden nach. Mit jedem Schub zieht eine um. Die Pforten liegen als **Fächer**
  um den Spieler: in den ersten Wellen schmal (zwei liegen höchstens 70 Grad
  auseinander), eher vor ihm und möglichst fern – so bleibt Zeit zu zielen und
  ein Rücken, in den man ausweichen kann. Ab Welle 5 weitet er sich mit jeder
  Welle ein Stück, bis die Brut spät von allen Seiten kommt. Rotten ziehen
  geschlossen durch eine Pforte ein. Führt zu Fuß gar kein Weg zum Spieler (etwa
  hinter lauter herabgelassenen Gittern), öffnen sich die Pforten jenseits davon –
  der Nachschub versiegt nie, bloß weil man unerreichbar steht.
- **Fährte:** Die Brut weiß nicht mehr von selbst, wo man steckt. Sie muss
  einen sehen (freie Sicht, bis 15 Schritt) oder aus der Nähe wittern (bis
  neun Schritte Weg). Reißt beides gut zwei Sekunden ab, folgt sie nur noch
  der Fährte – mit halbem Tempo; auf dem Radar verblassen ihre Punkte
  (`ABGEHÄNGT`). Wer getroffen wird, weiß wieder, woher es kam. Was die Fährte
  länger verloren hat, weit zurückliegt und außer Sicht ist, holt die Gruft
  zurück: es verschwindet und tritt später an einer Pforte neu an. Solange ein
  großer Teil der Brut noch sucht, kommt nichts nach – **wer um ein paar Ecken
  davonläuft, hat ein paar Sekunden Ruhe** (höchstens zehn: wer sich bloß
  versteckt und die Verirrten im Kreis führt, bekommt wieder Besuch). Im
  offenen Hof geht das nur über
  die Entfernung, in Gängen schon hinter der zweiten Ecke. Ausgenommen sind
  die Geister: Irrlichter und Schemen verlieren niemanden – ebenso der Fürst,
  Gezeichnete bleiben zumindest in der Arena, und unter dem Vorzeichen
  Hetzjagd verliert keiner die Fährte.

Dazu passt das **Tempo**: Mit den Wellen wird die Brut schneller, aber nur um
gut ein Viertel (ab Welle 17). Das gewöhnliche Fußvolk – Ghul, Speier, Blähling,
Koloss – bleibt damit bei rund zwei Dritteln des eigenen Tempos oder darunter:
Davonlaufen lohnt sich. Schneller sind nur die, deren Art es ist: Irrlichter,
Häscher, Wichte, Blutschwingen, Flaschenteufel – und alles unter Hast,
Glockenschlag oder Hetzjagd.

Weil die Zahl der Monster begrenzt ist, zählt jede Welle mehr als die davor:
alle Punkte sind je Welle 3 % mehr wert (in Welle 34 das Doppelte). Herzen
fallen mit den Wellen seltener (im späten Zorn noch seltener), und der Zorn
wächst mit jedem Fürsten:
irgendwann gewinnt die Gruft – nur eben nicht mehr durch schiere Masse.

Monster: Ghul (Nahkampf, siehe unten), Irrlicht (schneller Schädelschwarm, siehe
unten), Speier (Fernkampf, siehe unten), Blähling (explodiert – reißt andere mit, siehe unten),
Koloss (dicker Brocken, siehe unten)
und der Fürst (im Klosterhof der Gruftfürst, in der Krypta der Aschefürst, im
Beinhaus der Gebeinfürst, in der Stufenstadt der Flutfürst, in der Sturmfeste
der Sturmfürst, in der Frostwarte der Frostfürst, in der Hölle der
Höllenfürst, im Tech-Labor der Maschinenfürst). Dazu kommt mit
den Wellen die übrige Brut der Gruft – jede Art verlangt eine eigene Antwort:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Häscher | 3 | umkreist einen auf Sprungweite (siehe unten), duckt sich (die Augen glühen gelb auf, die Mähne steht, er knurrt) und springt einen dann in gerader Linie an – auch über Glutrinnen hinweg | zur Seite treten, sobald er sich duckt: er fliegt vorbei und braucht einen Moment, um sich zu fangen. Im eigenen Sprung ist man durch ihn hindurch |
| Marodeur | 4 | ein Landsknecht mit Hörnern und Huf (siehe unten). Er hält Abstand, stützt die Muskete auf eine Gabel und zielt eine knappe Sekunde. Dann zischt das Pulver auf der Pfanne: Von da an steht fest, wohin er schießt (16 Leben). Danach muss er laden, und dabei steht er still. Fällt er, zerbricht die Flasche auf seinem Rücken, und zwei Flaschenteufel sind frei: klein, schnell, sie stechen im Sprung (8 Leben) und purzeln wieder weg | beim Zischen einen Haken schlagen, dann hat man gut vier Sekunden. Oder sich hinter die Brut stellen: Seine Kugel trifft auch die. Rückt man ihm auf den Leib, kann er nicht laden, schlägt aber mit dem Kolben zu und tritt. Am besten zündet man ihn an: An seinem Bandelier hängen zwölf Ladungen Pulver |
| Schemen | 5 | ein leeres Harlekinskostüm, das immer noch tanzt; schwebt langsam, aber geradewegs heran – durch jede Mauer und jedes Gitter. Alle paar Sekunden löst er sich auf und erscheint ein Stück näher. Seine Berührung kostet Leben *und* Rausch (`AUSGEZEHRT!`) | früh erledigen. Solange er in einer Mauer steckt oder sich gerade auflöst, ist er nicht zu treffen – dann greift er aber auch nicht an |
| Unke | 6 | eine Brunnenkröte mit angewachsener Krone; hält Abstand und speit Galle im hohen Bogen, auch über Glut, Wasser und Kanten hinweg. Ein Ring am Boden zeigt, wo sie aufschlägt; dort bleibt gut fünf Sekunden eine ätzende Pfütze | aus dem Ring laufen und die Pfütze meiden (rund 8 Leben pro Sekunde). Im Sprung kommt man trocken hinüber; in Glut und Wasser verzischt die Galle |
| Gerippe | 6 | ein Skelett mit Maschinengewehr, schnell und dünn (siehe unten). Es rennt im Bogen, bremst, spannt durch und schießt zehn Kugeln in einem Zug (je 7 Leben, aber mehr als zwei, drei treffen nie). Danach wirft es sich zur Seite, aus dem Fadenkreuz heraus, und rennt weiter | wenn es klackt und die Augen aufglühen: laufen, und zwar weiter in dieselbe Richtung. Der Feuerstoß setzt hinter einem an und holt einen nicht ein – wer umkehrt, läuft hinein. Nach einer Rolle kann es gut vier Sekunden keine zweite: Nach dem nächsten Feuerstoß steht es still, und der Lauf raucht. Dann ist es dran |
| Glöckner | 7 | ein stummer Mönch mit einem halben Glockenturm auf dem Buckel; greift nie selbst an. Er hält sich im Hintergrund und läutet: ein Ring aus Bronze rollt durch den Raum, und alles, was ihn hört, rennt und schlägt für ein paar Sekunden schneller (es flackert bronzen) | zuerst erledigen – ohne Zuhörer läutet er nicht |
| Langfinger | 4 | kein Gegner, sondern eine Gelegenheit: alle paar Wellen schleicht ein Kobold mit einem Sack voll Beute herein (`EIN LANGFINGER!`, auf dem Radar blinkt er golden). Wird er bemerkt, rennt er – immer dorthin, wo man nicht ist – und entwischt nach gut zehn Sekunden | erlegen, bevor er im Boden verschwindet: der Sack gibt einen Kern, ein Herz, oft eine Kraftgabe und reichlich Punkte. Zum Blutmond kommt er nie |

Ab Welle 5 steigt dazu **das Grauen** aus der Gruft – fünf Arten, die weniger
durch Masse drohen als dadurch, dass man sie nicht einfach wegschießen kann:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Wiedergänger | 5 | ein Ritter, der seine letzte Schlacht verloren hat: Knochen in rostiger Rüstung, roter Helmbusch, zwei Pfeile im Schild, kaum zäher als ein Ghul. Fällt er unter Kugeln, zerfällt er nur zu einem Haufen Gebein (noch kein Kill) – und steht nach knapp drei Sekunden wieder auf, ein Mal, ohne Schild und Harnisch und mit dem Kopf in der Hand. Kurz vorher zuckt es grün im Haufen | das Gebein zerschießen, bevor es sich wieder fügt: der Haufen hält zwei Treffer aus (im ersten Augenblick geht die Garbe noch hindurch). Druckwelle und Explosion, Feuer, Frost, Säge und Schrot zerschlagen ihn gleich ganz |
| Alb | 7 | so gut wie unsichtbar: ein Flirren im Raster, zwei glimmende Augen, ein Atmen, aus der Nähe ein tickender Wecker – und auf dem Radar fehlt er. Schaut man in seine Richtung, schlägt er einen Bogen: er will einem in den Rücken. Zum Hieb muss er sich zeigen – er faucht, die Augen glühen auf | hinhören, und beim Fauchen einen Schritt weg: der Hieb braucht eine halbe Sekunde. Jeder Treffer enttarnt ihn für gut eine Sekunde, ebenso Feuer, Frost, Benommenheit und Wasser. Das Fadenkreuz erfasst ihn erst auf drei Schritt |
| Basilisk | 8 | hält Abstand und starrt: eine Linie aus Glut zeigt von seinen Augen auf den Spieler, ein Ton schwillt an, und nach knapp anderthalb Sekunden brennt der Blick (18 Leben) – ohne Geschoss, dem man ausweichen könnte. Steht er außerhalb des Bildes, blinkt ein orangefarbener Pfeil in seine Richtung | die Sicht brechen (eine Drittelsekunde hinter einer Mauer genügt), ihn vorher fällen oder betäuben – oder springen, sobald die Linie flackert. Steht etwas Dickes dazwischen, trifft der Blick das (siehe unten) |
| Klageweib | 9 | schwebt auf Abstand, holt Luft und schreit. Der Schrei – ihr eigenes heulendes Gesicht – folgt dem Spieler gut fünf Sekunden lang, wendet aber träge. Solange er jagt, schweigt sie | den Schrei abschießen (ein Treffer genügt, er fängt die Kugel ab), ihn gegen eine Mauer laufen lassen oder mit einem Haken ins Leere schicken. Explosionen bringen ihn zum Schweigen – und fällt sie, verstummt er |
| Schinder | 10 | ein Abdecker ohne eigene Haut, mit Beil, Haken und einem Balg aus fremden Häuten auf dem Buckel: zäh, langsam, sein Hieb kostet 22 Leben. Aus der Ferne lässt er den Haken an der Kette über dem Kopf kreisen, dreht sich einmal mit ihm herum und wirft ihn dorthin, wo man steht. Sitzt der Haken (`AM HAKEN!`), zieht die Kette einen zu ihm – wer ankommt, bekommt das Beil | dem Haken seitlich ausweichen (er fliegt gerade) oder durch ihn hindurchspringen. Hängt man fest: springen – das reißt die Kette (`LOSGERISSEN!`), und er setzt sich auf den Hosenboden. Um eine Mauerecke hält sie auch nicht. Er lässt ein Herz fallen |

Und zwischen allem wuseln **die Wichte** – das Kanonenfutter der Gruft, und
die, die ihm aus der zweiten Reihe Feuer geben:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Wicht | 2 | ein kniehohes Galgenmännchen, halb Rübe, halb Maul (siehe unten). Kommt nie allein: fünf purzeln nacheinander aus einer Pforte (man hört sie keckern), huschen im Zickzack heran und schnappen zu (6 Leben). Ein Treffer genügt. Wichte tragen weder Beute noch Mal und geben von allem nur einen Bruchteil: Punkte, Rausch, Seelen, Nachladung für den Kern | mähen – dafür sind sie da. Gefährlich werden sie erst, wenn man sie über etwas Größerem vergisst: fünf Bisse kosten 30 Leben |
| Feuerteufel | 4 | ein verkohlter Brandstifter, der den Pfahl vom Scheiterhaufen noch auf dem Rücken trägt (siehe unten), so zäh wie ein Ghul. Er hält Abstand, holt über dem Kopf aus (es faucht, der Feuerball wächst und leuchtet) und wirft – auch über Glut hinweg und von einer Terrasse herab. Der Feuerball kostet 10 Leben, fliegt aber langsamer, als man läuft: mal fast dorthin, wo man steht, mal dorthin, wo man ankäme | den Ball kommen sehen und die Richtung wechseln; hinter seinem Ziel schlägt er auf dem Boden auf. Was von der übrigen Brut in seiner Bahn steht, fängt ihn ab und brennt (siehe unten) – ein Feuerteufel hinter der Meute ist ein halber Verbündeter |

Und über allem kreist **der Schwarm** – die einzige Brut, die wirklich von
oben kommt:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Blutschwinge | 3 | eine ausgehungerte Fledermaus der Hölle mit blutroten Schwingen (siehe unten). Sie kommt zu fünft und aus keiner Pforte – der Schwarm senkt sich flatternd vom Himmel herab, am liebsten vor den eigenen Augen, und kreist dann gut zwei Schritt über dem Boden um den Spieler, jede auf ihrer eigenen Bahn. Reihum bleibt eine in der Luft stehen, reißt die Schwingen auf und schreit (ihr Rachen glüht auf) – eine halbe Sekunde später stößt sie in gerader Linie herab, dorthin, wo man gleich steht (9,5 Schritt je Sekunde; man selbst läuft 5,4). Ihr Biss kostet 8 Leben. Schreit oder stößt eine außerhalb des Bildes oder über dem Bildrand, blinkt ein blutroter Pfeil in ihre Richtung | beim Schrei die Richtung wechseln oder springen: sie schießt vorbei und flattert danach gut eine Sekunde benommen in Kopfhöhe – leichte Beute. Besser noch: sie im Sturz abschießen (`ABGEFANGEN!`, doppelte Punkte). Ein Treffer genügt, auch solange sie kreist |

- **Sie fliegen wirklich.** Blutschwingen ziehen über Mäuerchen, Altar und
  Kisten, über Glut und Wasser hinweg, halten sich über dem Kopf dessen, der
  auf einer Terrasse steht, und ducken sich unter Gewölbe und Laubengänge –
  nur an Mauern, Gittern und Türen kommen sie nicht vorbei. Ihr Schatten am
  Boden verrät, wo sie gerade kreisen.
- **Der Schuss findet sie von selbst** – wie alles, was höher oder tiefer
  steht, und auch über ein Mäuerchen hinweg. Nur steil nach oben reicht er
  nicht: was über dem Bildrand fliegt, ist außer Reichweite. So eng zieht
  deshalb keine ihren Kreis, und wer unter eine läuft, auf den stößt sie von
  dort nicht gleich herab: sie wartet bis zu zwei Sekunden, ob sie wieder ins
  Bild kommt. Jeden Stoß soll man kommen sehen und abfangen können.
- **Sie stoßen nacheinander.** Nach einem Stoß braucht jede drei bis vier
  Sekunden, und bis Welle 8 ist immer nur eine unterwegs; in den ersten Wellen
  lässt der Schwarm danach sogar einen Atemzug vergehen (in Welle 3 gut eine
  Sekunde, mit jeder Welle weniger). Ab Welle 9 dürfen zwei zugleich stoßen,
  ab Welle 17 drei – dann eine gute halbe Sekunde versetzt. Näher als
  zweieinhalb Schritt stößt keine: von dort kreist sie erst wieder hinaus.
- **Der Sprung trägt hindurch**, wie durch den Häscher. Hat sie gebissen,
  zieht sie in ihrer Richtung davon und steigt wieder auf; prallt sie gegen
  eine Mauer, ist der Stoß vorbei.
- **Kleinvieh mit einer Ausnahme:** Blutschwingen tragen kein Mal und geben von
  allem nur einen Bruchteil (6 Punkte, 0,3 Seelen, ein Viertel der Nachladung
  für den Kern). Aber sie haben sich vollgesogen: ab und zu lässt eine ein
  Herz fallen – halb so oft wie ein Ghul.

Achtzehn aus der Brut sind gezeichnet wie die Bande im Turm: Man sieht sie von allen
Seiten, und wer fällt, bleibt liegen. Der erste ist **der Ghul**, das
gewöhnliche Fußvolk ab Welle 1 (`?zoo=ghul`): ein Leichenfresser ohne Haut, mit
blanken Rippen, einem Schädel, dessen Kiefer viel zu weit aufgeht, und Fetzen
vom Leichentuch, die hinter ihm herwehen. Satt wird er nie, denn ihm fehlt der
Bauch: Zwischen Brustkorb und Becken steht nur noch das Rückgrat, und man sieht
hindurch.

- **Er schlägt und beißt im Wechsel:** erst reißt er beide Klauen hoch, beim
  nächsten Mal breitet er die Arme aus und wirft sich mit den Zähnen voran.
  Beides kündigt er mit einem Fauchen an, beides kostet 10 Leben.
- **Ist die Hälfte seines Lebens weg,** reißt es ihm den linken Arm ab. Er kommt
  trotzdem weiter. Unter dem Vorzeichen Morsch steigt er schon einarmig aus dem
  Licht.
- **Er merkt zu spät, dass er tot ist:** Im Lauf schlägt er lang hin und streckt
  noch einmal die Klaue aus, oder der Kopf ist ab, und die Beine laufen drei
  Schritte weiter. Eine Explosion reißt ihn in der Mitte durch: Oben fliegt er
  davon, unten bleiben die Beine kurz stehen. Was am Frost-Kern erstarrt fällt,
  zersplittert ohne Rest.
- **Seine Toten räumen das Feld:** Sie liegen acht Sekunden, und direkt vor den
  Füßen scheinen sie durch, damit sie weder Pfützen noch Warnringe verdecken.

Der zweite ist **der Koloss** (`?zoo=koloss`): ein Riese, den man anständig
begraben hatte, mit Münzen auf den Augen und einer Binde ums Kinn. Es hat nicht
gehalten. Auf seinem Buckel wächst noch das Gras vom Grab, zwei Fassreifen
halten den geblähten Leib zusammen, und den Grabstein hat er mitgebracht.

- **Er schlägt mit dem Stein:** erst wuchtet er ihn über den Kopf und lässt ihn
  auf den Boden krachen, beim nächsten Mal fegt er ihn flach über das Pflaster.
  Beides kündigt er mit einem Brummen durch die Zähne an, beides kostet 28 Leben.
- **Ist die Hälfte seines Lebens weg,** springt ihm ein Reifen und fliegt klirrend
  davon. Der Bauch klafft auf, die Binde reißt, eine Münze fehlt, und vom Stein
  ist eine Ecke ab. Von da an brüllt er, statt zu brummen. Unter dem Vorzeichen
  Morsch kommt er schon so.
- **Der Stein bleibt bei ihm:** Kippt er nach hinten um, landet der Stein aufrecht
  an seinem Kopf. Sonst rammt er ihn neben sich in die Erde, hält sich daran fest
  und rutscht ab. Wer ihn erwischt, während er den Stein über dem Kopf hält, dem
  nimmt der Stein die Arbeit ab: Er kommt auf dem eigenen Schädel herunter. Eine
  Explosion bricht ihn entzwei.

Der dritte ist **der Speier** (`?zoo=speier`), der gewöhnliche Fernkämpfer ab
Welle 3: ein Wasserspeier, vom Kreuzgang abgebrochen, und sein Stück Gesims hat
er gleich mitgenommen. Darauf hockt er wie eh und je, die Krallen um die Kante,
und die Steinflügel halten das alles mühsam in der Luft. Im Maul steckt das alte
Bleirohr. Früher kam Regen heraus, jetzt Galle.

- **Man sieht den Schuss kommen:** Holt er aus, legt er den Kopf zurück und stellt
  die Flügel auf, in seiner Brust reißt es leuchtend auf, und die Galle steigt
  gurgelnd den Hals hinauf. Eine halbe Sekunde später speit er sie aus (12 Leben).
  Sonst umkreist er den Spieler auf Abstand und lässt ihn nicht aus den Augen.
- **Ist die Hälfte seines Lebens weg,** bricht ihm der linke Flügel ab und trudelt
  davon. Der andere schlägt dann für beide, fast doppelt so schnell. Unter dem
  Vorzeichen Morsch kommt er schon so.
- **Fällt er, ist er wieder nur Stein:** Das Leuchten geht aus, er stürzt ab. Mal
  landet er noch einmal aufrecht auf seinem Sims, die Flügel brechen weg, und
  zuletzt kippt der Kopf vornüber. Mal schlägt er rücklings hin und zerschellt.
  Wer ihn beim Ausholen erwischt, dem platzt er: Die Galle sprengt ihm den Kopf
  vom Hals und schießt als Fontäne hinterher. Eine Explosion lässt keinen Stein
  auf dem anderen.

Der vierte ist **der Blähling** (`?zoo=blaehling`), ab Welle 4 dabei. Er war einmal
der Kellermeister des Klosters. Der Wein war längst ausgetrunken, da fand er unter
dem Keller die Glut. Davon ist er aufgegangen wie ein Ballon: Die Kutte ist ihm
vorn geplatzt und hinten grob zugenäht, und die Haut über dem Bauch ist so dünn,
dass er leuchtet wie ein Lampion. Darin schwappt es bei jedem Schritt, und davor
zeichnet sich ab, wen er zuletzt verschluckt hat: ein Schädel, ein paar Rippen,
eine Hand, die herauswill.

- **Er platzt, sobald er nah genug ist:** Er geht auf die Zehenspitzen und bläht
  sich auf, die Glut kocht hoch, es pfeift wie ein Kessel, und der Strick um seinen
  Bauch reißt. Nach 0,7 Sekunden fliegt er in die Luft und kostet, wer danebensteht,
  8 bis 32 Leben. Wer ihn vorher erschießt, löst den Knall ebenso aus, nur eben
  dort, wo er gerade steht: am besten zwischen den anderen.
- **Ist die Hälfte seines Lebens weg,** fliegt ihm der Spund aus der Seite, wie bei
  einem Fass, und aus dem Loch faucht eine Stichflamme. Unter dem Vorzeichen
  Morsch kommt er schon so.
- **Es bleibt etwas übrig:** Mal stehen die Beine noch einen Augenblick da, mit dem
  offenen Bauch wie einem Topf darauf, bis die Knie nachgeben und er überschwappt.
  Mal setzt es ihn auf den Hosenboden. Platzt er im Aufblähen, bleiben nur die
  qualmenden Sandalen stehen, und die leere Kutte segelt hinterher. Reißt ihn eine
  andere Explosion mit, liegt alles verstreut. Der Verschluckte ist jedes Mal wieder
  frei, wenn auch nicht am Stück.

Der fünfte ist **das Irrlicht** (`?zoo=irrlicht`), ab Welle 2 dabei und meist zu
viert. Im Beinhaus stellt man den Toten Kerzen auf den Schädel, und diese hat
keiner mehr ausgeblasen. Das Wachs ist dem Mönch über die Stirn gelaufen und hat
ihm ein Auge verschlossen, im anderen glimmt es blau, und die Flamme weht im
Fahrtwind nach hinten. Unter dem Schädel hängt noch das Rückgrat: Damit schwimmt
er durch die Luft wie eine Kaulquappe.

- **Es kommt in Schlangenlinien** und legt sich dabei in jede Kurve; erst auf den
  letzten zwei Schritten fliegt es geradeaus. Dann reißt es den Rachen auf, und die
  Zähne klappern. Wer es heranlässt, den beißt es (7 Leben), und dabei zerspringt es.
- **Ein Treffer genügt immer.** Mal spaltet er den Schädel, und das Gesicht liegt wie
  eine Maske neben der leeren Schale. Mal überschlägt es sich, verliert Kiefer und
  Kerze und rollt aus. Und mal landet es einfach wieder aufrecht. Dann steht es da,
  wie man es einmal hingestellt hat, das Wachs läuft, und nach zwei Sekunden geht die
  Kerze aus.

Der sechste ist **der Häscher** (`?zoo=haescher`), ab Welle 3 dabei: der Kettenhund,
den man am Tor der Gruft angebunden und dann vergessen hat. Den Maulkorb hat er
durchgebissen, die Stäbe stehen ihm jetzt um das Maul wie ein zweites Gebiss, und
den Rest der Kette schleift er am Stachelhalsband mit. Vorn ist er nur Schultern
und Kiefer, hinten hört er fast auf, und unter der aschfahlen, gestreiften Haut
zählt man die Rippen. Er ist der einzige in der Brut, der auf vier Beinen läuft.

- **Er lässt einen nicht aus den Augen:** Trabt er im Kreis um den Spieler herum,
  dreht er ihm den Kopf nach. Im Takt der Schritte klirrt die Kette, daran hört
  man ihn auch im Rücken.
- **Man sieht den Satz kommen:** Er drückt sich vorn flach auf den Boden, die Mähne
  stellt sich auf, die Rute steht senkrecht, und die Augen werden gelb. Eine knappe
  halbe Sekunde später kommt er geflogen, die Klauen voran. Verfehlt er einen,
  schnappt der Kiefer ins Leere, er rutscht aus und muss sich erst schütteln.
- **Ist die Hälfte seines Lebens weg,** springt der Maulkorb ab und scheppert davon.
  Schöner wird er dadurch nicht. Unter dem Vorzeichen Morsch kommt er schon so.
- **Er fällt so, wie er gerade läuft:** Im Lauf knicken ihm die Vorderbeine weg, und
  er überschlägt sich über den eigenen Kopf. Mitten im Satz krümmt er sich und
  schlägt mit der Seite auf. Sonst reißt es ihn herum, oder er sackt vorn ein, stemmt
  sich noch einmal hoch und heult. Eine Explosion wirft ihn auf den Rücken, bis die
  Beine zur Seite kippen.

Der siebte ist **der Wicht** (`?zoo=wicht`), das Kanonenfutter ab Welle 2: ein
Galgenmännchen. Unter dem Galgen wächst die Alraune, dort, wo etwas in die Erde
getropft ist, und wer sie herauszieht, den beißt sie. Er ist kaum mehr als eine
knorrige Rübe mit einem Maul. Oben hängt ihm das Laub in die Stirn, unten gabelt
sich die Wurzel in zwei krumme Beine, und die Arme sind so lang, dass er sich auf
ihnen voranschwingt wie auf Krücken.

- **Keiner gleicht dem anderen:** Die einen haben zwei Augen und einen grünen
  Schopf, die anderen nur eines, dafür welkes Laub mit Beeren darin. Gleich viel
  halten sie trotzdem aus, nämlich nichts.
- **Man sieht den Biss kommen, wenn auch knapp:** Er duckt sich, reißt die Arme
  hoch, es knarrt, und schon springt er einem mit aufgerissenem Maul ins Gesicht.
- **Innen ist er rot und hat Ringe:** Eine Kugel spaltet ihn der Länge nach wie ein
  Scheit, eine Explosion reißt ihn in Scheiben, und die Blätter segeln hinterher.
  Im Lauf getroffen, kugelt er davon wie eine Rübe, die vom Wagen fällt.
- **Mancher will nach Hause:** Er springt hoch, schraubt sich in den Boden und ist
  wieder eingepflanzt. Eine Hand greift noch einmal ins Leere, dann welkt das Laub.

Der achte ist **der Feuerteufel** (`?zoo=feuerteufel`), der ab Welle 4 aus der
zweiten Reihe wirft. So nannte man ihn schon zu Lebzeiten, denn er hat halbe
Dörfer angezündet. Dafür kam er auf den Scheiterhaufen, und das war das Schönste,
was ihm je passiert ist: Er brennt noch immer. Er ist schwarz wie Kohle, in der
Brust klafft ein glühender Riss, die Hörner sind Flammen, vom Büßerhemd hängen
Fetzen, und weil die Lippen fehlen, grinst er. Den Pfahl, an den man ihn gekettet
hat, trägt er auf dem Rücken, und dessen Spitze lodert wie eine Fackel.

- **Er lässt einen nicht aus den Augen:** Zur Seite geht es im Hopserlauf, der Leib
  in Laufrichtung, nur der Kopf bleibt beim Spieler. Steht der links von ihm, trägt
  er die Flamme vor sich her und winkt mit der anderen Hand; steht er rechts, hält er
  sie ihm hin. Im Dunkeln sieht man ihn von Weitem, denn er ist seine eigene Laterne.
- **Er freut sich:** Wechselt er die Richtung oder hat er gerade geworfen, springt er
  hoch und dreht sich einmal ganz herum, und die Flamme zieht einen Reif um ihn. Hat
  er nichts zu tun, wirft er sie von einer Hand in die andere.
- **Mutig ist er nicht:** Kommt man ihm nah, hüpft er rückwärts und fuchtelt mit der
  Flamme. Kommt man ihm zu nah, nimmt er Reißaus und lacht über die Schulter zurück.
- **Man sieht, woher der Feuerball kommt:** Er greift über die Schulter in die
  lodernde Spitze und holt sich eine Handvoll. Einmal stemmt er sie mit beiden Händen
  über den Kopf, wo sie wächst. Beim nächsten Mal zieht er sie hinter die Hüfte, zeigt
  schon einmal auf den, der sie bekommt, schleudert sie seitlich heraus und verbeugt
  sich. Im Flug zieht der Ball Zungen hinter sich her, von der Seite wie ein Komet.
- **Man sieht ihm an, wie es um ihn steht:** Ist die Hälfte seines Lebens weg,
  bricht der Pfahl ab. Das brennende Ende fällt zu Boden und brennt dort nieder.
- **Er stirbt, wie er gelebt hat:** Mal geht er einfach aus, wird grau und zerfällt
  zu einem Haufen Asche. Mal rammt sich der Pfahl in den Boden, und er hängt wieder
  da, wo man ihn hingestellt hat, bis das Feuer herunterbrennt. Im Lauf schlägt er
  der Länge nach hin. Wer ihn erwischt, während er den Ball über dem Kopf hält, dem
  zeigt er, was damit geschieht: Er lässt ihn fallen, auf sich selbst.

Die neunte ist **die Blutschwinge** (`?zoo=blutschwinge`), ab Welle 3 am Himmel. Unter
dem Dach des Beinhauses hingen sie zu Hunderten und haben auf Gäste gewartet, aber es
kamen nur noch welche ohne Blut. Jetzt sind sie nur Haut und Knochen: ein Rippenkasten
im grauen Pelz, darunter ein leerer Beutel, wo einmal der Bauch war, Ohren wie Segel,
ein Dorn auf der Nase und Fänge, die nicht mehr ins Maul passen. Die Schwingen sind
ledern und eingerissen, und von unten scheint es blutrot hindurch.

- **Man sieht sie so, wie sie fliegt:** von unten, wenn sie über einem kreist, von der
  Seite in der Kurve und von hinten, wenn sie davonzieht. Den Kopf hält sie dabei immer
  zum Spieler gedreht, und kehrt sie um, macht sie eine Rolle.
- **Zweimal derselbe Schrei, zweimal ein anderes Bild:** Einmal reißt sie die Schwingen
  auf, so weit sie kann, legt sie an und kommt mit den Zähnen voran. Beim nächsten Mal
  hüllt sie sich ein wie in einen Umhang, schlägt ihn auseinander und kommt mit den
  Krallen.
- **Man sieht, wer schon gebissen hat:** Der Beutel ist prall und rot, sie leckt sich im
  Davonfliegen das Maul, und von da an tropft sie. Verfehlt sie einen, taumelt sie im
  Kreis und weiß nicht mehr, wo oben ist.
- **Sie fällt vom Himmel, so tief es eben ist:** Mal kippt sie auf den Rücken und klatscht
  auf wie ein nasses Tuch. Mal ist ein Flügel hin, dann kreiselt sie herunter wie ein
  Ahornsamen und kriecht unten noch ein Stück auf den Handgelenken. Mal wickelt sie sich
  ein, wie sie unter dem Dach geschlafen hat, und bleibt mit dem Nasendorn im Boden
  stecken. Im Sturz erwischt, pflügt sie durch den Staub und überschlägt sich. Eine satte
  platzt, und eine Explosion reißt ihr die Flügel ab, die für sich allein heruntersegeln.

Der zehnte ist **der Wiedergänger** (`?zoo=wiedergaenger`), ab Welle 5 und im Beinhaus
noch öfter. Er war Ritter, und die Schlacht, in der er fiel, ging verloren. Das hat ihm
niemand gesagt. Der Topfhelm ist verrostet, der rote Busch steht noch, darunter klappert
ein blanker Kiefer. Über dem Harnisch hängt ein Wappenrock in Petrol und Gold, im
gespaltenen Schild stecken zwei Pfeile, das Schwert ist schartig und vorn abgebrochen.
Durch das Loch in seiner Brust scheint grünes Leichenlicht.

- **Er kommt nicht einfach gerannt:** Von weitem schleift er das Schwert hinter sich her,
  dass die Funken fliegen. Die letzten Schritte geht er hinter dem Schild, mal die eine,
  mal die andere Schulter voran, und zwischendurch wirbelt er einmal um sich selbst.
  Schläge hat er drei, immer der Reihe nach: von oben, mit dem Schild und mit der flachen
  Klinge weit herum. Dauer, Reichweite und Schaden sind bei allen gleich.
- **Er zerfällt wirklich:** Knochen, Helm und Rüstung fallen einzeln zu Boden und bilden
  einen Haufen, in dem die Augen weiterglimmen. Dann regt es sich, grüne Fäden ziehen
  Stück für Stück an seinen Platz, und er steht wieder da.
- **Man sieht ihm an, dass es das letzte Mal ist:** In der Eile setzt er sich falsch
  zusammen. Harnisch, Schild und Umhang bleiben liegen, der linke Arm und ein Bein sind
  blanker Knochen, und den Kopf trägt er am Helmbusch in der Hand. Er hält ihn vor sich
  her wie eine Laterne und schlägt damit auch zu. Wo der Kopf fehlt, brennt es grün aus
  dem Hals. Wer so aussieht, steht nicht noch einmal auf.
- **Er stirbt wie ein Ritter, meistens:** Mal kniet er an seinem Schwert nieder, das Licht
  geht aus, und so bleibt er. Mal fällt er in voller Länge auf den Rücken, mal schlägt er
  im Lauf lang hin. Eine Explosion verstreut ihn, und wer in den Haufen schießt, solange
  er liegt, zerschlägt, was davon übrig ist. Blut hat er schon lange keines mehr, nur
  Knochenmehl und Rost.

Der elfte ist **der Schinder** (`?zoo=schinder`), ab Welle 10 und selten mehr als einer.
Er zieht den Gefallenen die Haut ab, und geübt hat er an sich selbst: Er besteht aus rohem
Fleisch und weißen Sehnen. Gegen die Kälte trägt er einen Balg, aus mehreren Häuten
zusammengenäht, der an vier Fleischerhaken in seinem eigenen Buckel hängt. Die Kapuze war
einmal ein Kopf, das eine Auge hat er zugenäht. Von hinten starrt einen das leere Gesicht
des Nächsten an, und an den Seiten baumeln leere Ärmel mit leeren Händen. Dazu eine
Lederschürze, rechts ein Beil, so breit wie ein Tablett, links die Kette um den Unterarm.

- **Man sieht den Haken kommen:** Er lässt ihn über dem Kopf kreisen, dreht sich wie ein
  Hammerwerfer einmal ganz herum, und wenn er einen wieder ansieht, fliegt das Ding. Dann
  steckt er das Beil zwischen die Zähne und holt die Kette Hand über Hand ein – mühsam,
  wenn jemand daran hängt, flott, wenn nicht.
- **Reißt ihm die Kette,** setzt es ihn auf den Hosenboden. Er schüttelt den Kopf, zieht
  sich einen neuen Haken aus der eigenen Schulter und stemmt sich wieder hoch.
- **Er lässt sich Zeit:** Den Haken schleift er hinter sich her, dass es Funken gibt.
  Unterwegs wetzt er im Gehen das Beil, schiebt sich mit einer Flanke voran und dreht sich
  auch mal um sich selbst. Schläge hat er drei, der Reihe nach: von oben, von der Seite, und
  erst den Haken, dann das Beil. Dauer, Reichweite und Schaden sind bei allen gleich.
- **Bei halbem Leben reißt ihm der Balg ab** und segelt davon. Darunter hat er kein Gesicht
  mehr: zwei weiße Augen ohne Lider, blanke Sehnen, viel zu viele Zähne.
- **Er stirbt an seinem Handwerk:** Trifft man ihn mitten im Schwung, wickelt ihn die
  eigene Kette ein. Mit der Kette in den Händen sackt er zusammen. Sonst kniet er sich hinter
  sein Beil, schlägt rücklings hin oder platzt, und dann stehen die Beine noch
  einen Augenblick allein da, während der Balg herabsinkt.

Der zwölfte ist **der Glöckner** (`?zoo=gloeckner`), ab Welle 7. Er hat Schweigen gelobt
und es ernst gemeint: Der Mund ist zugenäht, die Ohren sind mit Kerzenwachs versiegelt.
Was von seinem Glockenturm noch steht, trägt er auf dem Rücken, zwei Pfosten, ein Balken
und ein bemoostes Schindeldach, und auf dem First sitzt eine Krähe. Darunter schwingt die
Glocke, Bronze mit Grünspan und einem Schriftband, und das Seil läuft ihm über die
Schulter in die Fäuste.

- **Man sieht ihn läuten:** Zweimal zieht er am Seil, dann reißt ihn die Glocke mit in die
  Höhe. Wenn er mit baumelnden Beinen daran hängt und ihr Mund einen glühend anschaut,
  schlägt sie gleich – bis dahin sollte er liegen.
- **Er sieht einen immer an,** aber selten von vorn: Er schlurft seitwärts im Bogen um den
  Spieler herum, und kommt man ihm zu nah, rennt er mit seinem Turm davon und schaut über
  die Schulter. Hört ihm niemand zu, legt er die Hand ans versiegelte Ohr.
- **Bei halbem Leben bricht das Joch:** Dach und Balken krachen hinter ihm zu Boden, die
  Krähe fliegt auf, und die Glocke fällt ihm über den Kopf. Er zerrt daran, sie sitzt fest.
  Aus dem Rand ist ein Stück gebrochen, dahinter glüht ein Auge. Von da an läutet er mit
  dem Klöppel, auf seinem eigenen Kopf. Jeder Treffer klingt jetzt nach Bronze.
- **Er stirbt mit seinem Turm:** Mal reißt ihn die Last herum, mal kniet er sich hin, und
  das Dach begräbt ihn, mal setzt er sich darunter und nickt ein, und die Krähe bleibt.
  Erwischt man ihn mitten im Läuten, kommt die Glocke auf ihm herunter und bleibt stehen,
  und die Krähe setzt sich darauf. Hat er sie schon auf dem Kopf, zerspringt sie dort.

Die dreizehnte ist **das Klageweib** (`?zoo=klageweib`), eine der Seltenen aus dem Grauen. Man
hat sie dafür bezahlt, an fremden Gräbern zu weinen, und sie war die Beste. Als man sie
selbst begrub, hat niemand geweint. Das holt sie nun nach. Sie trägt, womit man sie in die
Erde gelegt hat: das Totenhemd, eine Binde ums Kinn, damit der Mund zubleibt, ein Band um die
Knöchel, einen Kranz aus welken Rosen, und darüber ihren schwarzen Trauerschleier. Am Gürtel
hängen zwei Fläschchen für die Tränen. Sie geht nicht, sie treibt, und Haar und Hemd treiben
um sie her, als stünde sie unter Wasser.

- **Man sieht sie Luft holen:** Der Schleier hebt sich, das Haar steht ihr zu Berge, die Arme
  gehen auf, und hinter den Zähnen wird es blau. Oder sie krümmt sich, die Hände im Haar, und
  schaut von unten herauf. Um den Mund zieht sich ein Hof zusammen: Ist er klein, schreit sie,
  und alles an ihr fliegt nach hinten.
- **Der Schrei ist ihr eigenes Gesicht.** Er kommt mit offenem Mund, und das Haar brennt ihm
  hinterher.
- **Sie sieht einen immer an,** aber selten von vorn: Sie treibt mit der Schulter voran um den
  Spieler herum, das Taschentuch vor dem Mund, und weicht vor ihm zurück, das Gesicht über der
  Schulter. Überlegt sie es sich anders, dreht sie sich einmal ganz herum wie im Tanz. Steht
  sie, ringt sie die Hände.
- **Bei halbem Leben reißen Schleier und Binde.** Der Schleier segelt wie eine Qualle davon und legt
  sich zu Boden. Sie schlägt die Hände vors Gesicht, und wenn sie die wieder wegnimmt, hängt
  der Kiefer offen, und das Haar reicht bis zur Hüfte.
- **Sie vergeht auf ihre Weise:** Mal zerfließt sie von unten herauf in ihren Tränen, mal
  kniet sie nieder, bis das Haar sie zudeckt, mal legt sie sich hin, wie man sie begraben hat,
  oder sie wickelt sich im Drehen in ihr Hemd. Erwischt man sie mitten im Luftholen, zieht es
  sie in ihren eigenen Mund, und übrig sind ein Fläschchen und das Taschentuch.

Der vierzehnte ist **der Basilisk** (`?zoo=basilisk`), ab Welle 8. Wen er ansieht, der wird zu
Stein. Das wussten die, die ihn gefangen haben: Sie haben ihm zwei eiserne Klappen vor die
Augen genietet und ein Halseisen umgelegt. Die Kette ist längst gerissen, und die Klappen hebt
er inzwischen selbst. Er ist eine Schlange, so lang wie drei Männer, blutrot mit dunklen
Sätteln, bleichem Bauch und einer Krone aus Knochen. An seinem Schwanz rasseln drei
versteinerte Köpfe.

- **Man sieht ihn die Augen öffnen:** Er rollt sich zusammen, richtet sich auf und spreizt den
  Nackenschild, die Klappen schwingen hoch, und der Schild glüht durch. Oder er duckt sich
  hinter seine Windungen und stellt den Schwanz auf wie ein Skorpion.
- **Bricht der Blick,** schlagen die Klappen zu, und er schüttelt benommen den Kopf.
- **Er sieht einen immer an,** aber selten nur von vorn: Seitwärts schaut er über die Flanke, auf
  der Flucht über den eigenen Rücken. Kehrt er um, wirft er sich herum. Und dreht er einem doch
  den Rücken zu, sind da noch zwei Augen: auf den Nackenschild gezeichnet.
- **Bei halbem Leben platzt das Eisen ab.** Klappen und Band fliegen davon, er windet sich, und
  von da an sind die Augen offen: Sie haben keine Lider. Der Schild ist zerrissen, von der
  Krone sind zwei Zacken ab.
- **Er fällt, wie es kommt:** im Gleiten lang hin, hintenüber mit dem Bauch nach oben, als Knoten aus
  sich selbst. Oder der Kopf ist ab, und der Leib hat es noch nicht gemerkt. Erwischt man
  ihn mitten im Starren, trifft ihn der eigene Blick: Er wird vom Kopf bis zum Schwanz zu
  Stein und zerspringt.

Der fünfzehnte ist **der Alb** (`?zoo=alb`), ab Welle 7. Nachts setzt er sich den Schlafenden
auf die Brust, bis sie keine Luft mehr bekommen, und von jedem nimmt er etwas mit: Die
Schlafmütze behält er gleich auf, den Wecker hat er sich um den Hals gehängt, damit keiner
aufwacht. Er ist dürr wie eine Spinne und grinst von einem Ohr zum anderen. Sein Mantel ist ein
Stück Nacht, das er sich vom Himmel gezogen hat: außen schwarz und geflickt, innen voller Sterne,
samt Mond. Zieht er ihn zu, ist er so gut wie weg.

- **Man hört ihn, bevor man ihn sieht:** Er atmet, und auf sechs Schritt tickt der Wecker, lauter,
  je näher er kommt.
- **Verborgen schleicht er,** auf Zehenspitzen, eine Schulter voran, den Mantel zwischen sich und dem
  Spieler. Ertappt rennt er los, tief gebückt und mit rudernden Armen. Ist der Schreck vorbei,
  dreht er sich einmal um sich selbst und wickelt sich dabei in die Nacht.
- **Zum Hieb muss er sich zeigen,** und das tut er auf drei Arten: Er richtet sich auf und
  reißt den Mantel hoch, bis der ganze Himmel über einem hängt. Er breitet ihn aus wie einen
  Vorhang, das Gesicht ganz vorn, und schlägt ihn über einem zusammen. Oder er hält ihn sich vors
  Gesicht, dass nur die Augen darüber hinwegsehen, und die Klauen kommen von unten.
- **Bei halbem Leben fliegt die Mütze davon.** Er fasst sich an den kahlen Schädel, und dort sitzen
  noch mehr Augen. Die haben bisher geschlafen.
- **Benommen** hält er sich die Hände vors Gesicht und blinzelt zwischen den Fingern hindurch.
- **Er geht, wie ein Traum aufhört:** Mal legt er sich auf seine Sterne, mal deckt er sich mit ihnen zu.
  Mal fällt der Mantel in sich zusammen, und es steckt keiner mehr darin. Tritt er sich im Schleichen auf den Saum,
  stürzt er in seinen eigenen Himmel, und zwei Hände halten sich noch am Rand fest. Erwischt man ihn
  mitten im Ausholen, klingelt der Wecker, und er löst sich auf. Zuletzt hängt nur noch sein Grinsen
  in der Luft, bis es klappernd herunterfällt.

Der sechzehnte ist **der Schemen** (`?zoo=schemen`), ab Welle 5. So hieß früher auch die Maske.
Er ist auf dem letzten Maskenball gestorben und hat nicht aufgehört zu tanzen, die linke Hand
oben, die rechte um eine Taille, die nicht da ist. In dem Kostüm steckt keiner: Die Handschuhe
schweben, die Schnabelschuhe baumeln, unter den Rautenschößen hängt Nebel, und hinter der Maske
brennt nur ein kaltes Licht. Es scheint durch die Nähte: Ein blauer Saum läuft um ihn herum, daran
sieht man ihn auch im Finstern kommen. Wen er berührt, für den ist Aschermittwoch: Der Rausch ist weg.

- **Er tanzt auf einen zu.** Auf jede Eins dreht er sich um drei Achtel weiter, so sieht man ihn von
  allen Seiten. Nur die Maske dreht sich nicht mit: Er hat ja keinen Hals, und sie sieht einen immer
  an. Ab neun Schritt hört man seine Spieluhr. Sind es drei, tanzen sie im selben Takt.
- **Er hat drei Gesichter:** den Höfling, den Teufel und den Schnabel. Löst er sich auf, geht das Kostüm aus
  den Nähten, und die Rauten wirbeln davon; dann setzt er sich näher wieder zusammen und trägt
  ein anderes. Die beiden übrigen hängen ihm auf dem Rücken.
- **Zum Griff lüftet er die Maske,** und dahinter ist ein Loch mit einem Rand aus Licht. Dafür
  kennt er drei Arten: Er zieht sie beiseite, beugt sich herab und streicht einem über das Gesicht. Oder die
  Handschuhe lösen sich von den Ärmeln, die Maske klappt von selbst hoch, und zwei Hände ohne Arme
  schließen sich um den Hals. Oder er verbeugt sich, wie es sich gehört, und schnellt wieder hoch.
- **Bei halbem Leben springt die Maske.** Er drückt beide Handschuhe darauf, und das Licht quillt
  zwischen den Fingern heraus. Von da an trägt er ein halbes Gesicht und fünf Federn statt sieben, zwei davon geknickt.
- **Benommen** ist sie ihm verrutscht, dreht sich, und er bekommt sie nicht wieder nach vorn.
- **Es bleibt ein Haufen Kleider:** Mal fliegt ihm die Maske davon, und er greift dorthin, wo sie war. Mal nimmt er sie
  ab, und darunter ist noch eine und darunter noch eine. Mal verbeugt er sich ein letztes Mal, oder
  er dreht sich im Walzer, bis nichts mehr von ihm da ist. Erwischt man ihn beim Griff, reißen die Fäden, an denen er hing.
  Von einer Explosion bleibt Konfetti.

Die siebzehnte ist **die Unke** (`?zoo=unke`), ab Welle 6. Sie saß im Brunnen unter dem Schloss, und
was hineinfiel, gehörte ihr: erst die goldene Kugel, dann die Krone, dann die, die danach suchten.
Geküsst hat sie keiner. Die Krone ist ihr angewachsen, und ihre Vorderbeine hören als Menschenhände auf.
Auf dem Rücken trägt sie ihre Brut in Waben, und aus jeder sieht ein kleiner Kopf heraus.
Oben ist sie Schlamm, unten schwarz mit Flecken wie Glut.

- **Sie hüpft heran und kriecht um einen herum,** den Kopf zu einem gedreht. Kommt man ihr zu nah, hüpft sie davon und
  sieht sich nicht um. Das tun die auf ihrem Rücken. Zwischendurch ruft sie, immer denselben hohlen
  Ton, und manchmal antwortet ihr etwas.
- **Sie speit auf drei Arten:** Ihr Kehlsack schwillt an, und in der leuchtenden Galle treibt ein Schädel. Oder
  sie richtet sich auf und reißt sich mit beiden Händen das Maul auf. Oder sie dreht sich gar nicht erst um: Dann glüht der
  Rücken, alle Köpfe kommen heraus und schreien mit, und die Galle fliegt aus den Waben. Der Klumpen hat ein Gesicht.
- **Bei halbem Leben reißt die Krone ab,** mitsamt der Haut darunter, und ein paar von der Brut fallen mit heraus. Ein Auge hängt ihr von
  da an am Nerv.
- **Benommen** biegt sie sich hintenüber, wie es Unken tun, und zeigt einem den Bauch.
- **Sie stirbt nass:** Mal fällt sie auf den Rücken, mal geht ihr die Luft aus, mal schlägt sie mitten im Sprung mit dem Bauch auf.
  Trifft man sie beim Hochholen, platzt ihr der Kehlsack, und die goldene Kugel rollt heraus, hinter ihr der Schädel. Oder die
  Brut hält den Augenblick für gekommen, schlüpft und kriecht davon.

Der achtzehnte ist **der Marodeur** (`?zoo=marodeur`), ab Welle 4. Er war Landsknecht, und sein Krieg ist seit
Jahrhunderten aus. Damit ihn keine Kugel mehr trifft, hat er unterschrieben: Das Papier trägt er auf der Brust,
festgenagelt. Seither wachsen ihm Hörner durch den Helm, und der linke Stiefel passt nicht mehr, denn darin steckt ein Huf.
Wambs und Hosen sind geschlitzt, wie es Mode war, bei den einen rot, bei den anderen blau. Auf dem Rücken trägt er,
was er dafür bekommen hat: eine Korbflasche voll grünem Spiritus, und darin schwimmen zwei
Teufel. Sie lenken ihm die Kugeln.

- **Man hört, wann er schießt:** Er rammt die Gabel in den Boden, legt die Muskete hinein und bläst die Lunte an. Wenn es
  zischt, ist es Zeit. Die Freikugel zieht eine grüne Fahne hinter sich her und biegt ein wenig nach, aber nicht so weit wie ein Haken.
  Trifft er, reckt er die Muskete hoch und lacht.
- **Laden ist Arbeit:** Er beißt die Hülse auf, schüttet, spuckt die Kugel in den Lauf, stopft und bläst. Jeden Griff kann man
  sehen und hören. Vorher läuft er ein Stück davon, und dann sieht man, was er auf dem Rücken trägt.
- **Kommt man ihm nah,** dreht er die Muskete um und schlägt mit dem Kolben zu, oder er tritt mit dem Huf.
- **Bei halbem Leben fliegt der Helm,** und die Flasche bekommt einen Sprung. Von da an tropft es grün hinter ihm her.
- **Fängt sein Bandelier Feuer** – vom Brand-Kern, in der Glut, vom Feuerball eines Feuerteufels, vom Blitz oder von einer Explosion –, zischt es
  eine halbe Sekunde. Dann gehen die zwölf Ladungen hoch, und es zerreißt ihn, die beiden Teufel und
  alles, was neben ihm steht. Steht da noch ein Marodeur, geht es weiter.
- **Er stirbt laut:** Mal kracht er rücklings auf die Flasche, mal kniet er noch einmal an seiner Muskete nieder. Trifft man ihn beim Zielen,
  geht der Schuss noch los, in die Luft. Beim Laden aber ist das Papier fällig: Der Boden reißt auf, Hände holen ihn hinunter, und
  nur der Helm bleibt liegen.

Aus der Flasche kommen **die Flaschenteufel** (`?zoo=flaschenteufel`), noch ganz nass. Einer hat sich den Helm
geschnappt, der andere den Korken und den Ladestock. Im Zickzack rennen sie heran, ducken sich,
kichern und stechen im Sprung zu. Haben sie getroffen, schlagen sie einen Purzelbaum zurück. An der Luft halten sie sich nicht:
Mancher trocknet im Sterben ein wie ein Regenwurm.

Der neunzehnte ist **das Gerippe** (`?zoo=gerippe`), ab Welle 6. Mehr ist nicht dran: Knochen, ein paar nasse Fetzen Fleisch an
Rippen, Becken und Beinen, ein blanker Schädel und ein Maschinengewehr, das es nicht mehr loslässt. Der Brustkorb ist
ein leerer Käfig, durch die Rippen sieht man ins Schwarze und auf das Rückgrat. Hinten im Schädel klafft das
Loch, an dem es gestorben ist, und darin glimmt es. In den Augenhöhlen brennt es rot, und das sieht man noch am anderen
Ende der Arena, auch wenn man sonst nichts sieht.

- **Es rennt** im Bogen, weit vorgebeugt, und klappert dabei. Die Beine laufen, wohin sie wollen, Schädel und Lauf bleiben beim
  Spieler, und unter der Waffe schlenkert der Patronengurt. Kehrt es um, wirft es sich im Lauf herum. Stehen bleibt es nur zum Schießen.
- **Man hört, wann es schießt:** Es rutscht in den Stand, reißt die Waffe herum und spannt durch. Dabei glühen die Augen auf.
  Eine gute halbe Sekunde später rüttelt der Feuerstoß das ganze Skelett durch, und die Hülsen fliegen. Kommen mehrere, legen sie
  nacheinander an, nie zugleich.
- **Wirft es sich zur Seite,** sieht man das Skelett einmal ganz herum: Schulter, Rücken, Fersen, und schon rennt es wieder. Es rollt
  dorthin, wo man gerade nicht hinzielt, aber nicht in Mauern und nicht in die Glut. Treffen kann man es dabei trotzdem.
- **Unter Kugeln splittert es,** und bei halbem Leben fliegt der Unterkiefer davon. Das letzte Fleisch reißt ab, zwei Rippen
  brechen, und über dem linken Auge ist ein Loch. Wer es betäubt, sieht jeden Knochen einzeln schlottern.
- **Es fällt auseinander.** In der Rolle erwischt immer, sonst oft: Die Knochen rutschen einzeln zu einem Haufen zusammen, der Schädel
  obenauf, und das Maschinengewehr liegt daneben. Mal wirft der Treffer es einfach um, mal sinkt es auf die Knie, und der Kopf nickt vornüber und
  fällt. Trifft man es im Feuerstoß, schießt der Rest noch eine Weile weiter – ohne Kopf, in die Luft.

Der zwanzigste ist **das Rippenmaul**:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Rippenmaul | 5 | ein buckliger, petrolblauer Dämon mit Büffelhörnern, langen Armen und einer Knochenmaske ohne Mund: der sitzt in der Brust, und die Rippen sind die Zähne. Auf acht Schritt umkreist es den Spieler, dann bäumt es sich auf, die Rippen knacken auseinander, dahinter glüht es schwefelgelb – knapp eine Sekunde später speit es Schlacke: drei Brocken im Fächer, einen Atemzug danach zwei in die Lücken (10 Leben je Brocken). Aus der Nähe schlägt es mit den Krallen zu, abwechselnd von oben und quer (16 Leben) | hineinschießen, solange die Brust klafft: dort trifft alles doppelt. Drei Kugeln, ehe es speit, und es verschluckt sich (`VERSCHLUCKT!`) – kein Schuss, dafür würgt es anderthalb Sekunden lang mit offener Brust. Fällt es so, zerreißt es sie (`ZERRISSEN!`). Wer nicht hineinschießen kann: erst in eine Lücke des Fächers, dann einen Schritt weiter, oder springen |

- **Man sieht ihm an, wie es um es steht:** Ist die Hälfte seiner 20 Leben weg,
  ist ein Horn abgebrochen und die Maske gesprungen.
- **Betäubt** (zersprengte Rotte, fallender Glöckner, Flinte, Kettensäge, Blitz)
  vergisst es, was es speien wollte, und klappt die Brust wieder zu.
- **Es fällt so, wie es getroffen wurde:** in die Knie, rücklings, herumgerissen,
  von einer Explosion durch die Luft geschleudert – oder mit zerrissener Brust.
  Die Toten verblassen nach gut zwanzig Sekunden, in der Glut sofort.

Von den Besonderen sind nie zu viele zugleich unterwegs (anfangs ein Glöckner,
zwei Unken, zwei Marodeure, drei Schemen oder Häscher; vom Grauen drei
Wiedergänger, zwei Albe und je ein Basilisk, Klageweib und Schinder); mit den
Wellen werden es mehr – ab Welle 14 bis 18 je zwei Basilisken, Klageweiber und
Schinder, bis zu vier Albe und fünf Wiedergänger. Feuerteufel sind es anfangs
drei, ab Welle 10 fünf; Rippenmäuler zunächst eines, ab Welle 9 zwei, ab
Welle 16 drei; Wichte kommen nach, solange weniger als ein Dutzend
unterwegs ist. Ein neuer Schwarm Blutschwingen fällt erst ein, wenn vom
letzten kaum noch welche kreisen: anfangs höchstens zwei, ab Welle 18
höchstens sieben. Unter den Vorzeichen Schwarm und Pulverfass bleiben sie alle
aus.

Taucht eine dieser Arten zum ersten Mal in einer Partie auf, stellt sie sich
mit einer Zeile vor (`NEU: UNKE` und ein Rat darunter). Das geschieht nur die
ersten beiden Male je Art – danach kennt man sich.

### Die Brut steht sich selbst im Weg

Was die Gruft schickt, verträgt sich nicht. Wer das ausnutzt, lässt die
Monster einen Teil der Arbeit tun:

- **Galle ätzt alle.** Die Pfützen der Unken verätzen auch jeden Läufer, der
  hindurchwatet – nur Flieger, die Unken selbst und der Fürst bleiben heil.
  Wer eine Meute durch die Galle lockt, bekommt sie angeschlagen heraus.
- **Der Häscher reißt um.** Was in der Bahn seines Satzes steht, fliegt zur
  Seite. Verfehlt er den Spieler, war der Satz ein Eigentor: alles, was er
  dabei umgerissen hat, steckt bei seiner Landung einen kräftigen Schlag ein –
  ein Ghul überlebt ihn nicht, ein Schild zerspringt stattdessen. Trifft er,
  bleibt die Meute heil. Ausweichen lohnt sich also doppelt, am meisten, wenn
  die Meute zwischen einem und dem geduckten Häscher steht.
- **Die Freikugel fragt nicht.** Was dem Marodeur vor die Muskete läuft, trifft er auch: Ein
  Ghul überlebt das nicht, ein Schild zerspringt daran. Nur seinesgleichen, die Teufel und
  den Fürsten lässt die Kugel aus. Stellt man sich so, dass die Meute dazwischen
  ist, schießt er für einen.
- **Pulver brennt.** Ein brennender Marodeur nimmt mit, was neben ihm steht. Ein
  Feuerteufel, der danebenwirft, ein Blähling, der neben ihm platzt, die Glut, ein Blitz: Alles davon genügt.
- **Der Glöckner verstummt.** Fällt er, bricht sein Bann: wen er aufgepeitscht
  hat, der taumelt knapp zwei Sekunden benommen (Sterne über dem Kopf).
  Erwischt man ihn mitten im Ausholen (`VERSTUMMT!`), bleibt der Schlag aus und
  es taumelt alles, was ihm gerade zuhörte – gut zweieinhalb Sekunden, in denen
  niemand zuschlägt, springt oder platzt.
- **Der Blick trifft, was im Weg steht.** Schiebt sich etwas Dickes zwischen
  den Basilisken und den Spieler – Koloss, Blähling, Unke,
  Schinder oder ein zweiter Basilisk –, fängt es den Blick ab und steckt ihn
  selbst ein (die Linie zeigt dann auf das Monster): ein Schild zerspringt
  daran, ein Blähling platzt.
- **Der Feuerball verbrennt, was ihm in die Bahn läuft.** Feuerteufel werfen
  ohne Rücksicht: steht ein Ghul, ein Koloss oder sonst etwas von der übrigen
  Brut zwischen ihnen und dem Spieler, trifft der Ball das – ein Schild
  zerspringt daran, und was der Treffer nicht gleich erschlägt, brennt
  anderthalb Sekunden. Nur über die Wichte fliegt er hinweg, und die eigene
  Sippe trifft er nicht.

Stirbt ein Monster an der Galle, unter einem Häscher, im Blick eines
Basilisken, am Feuerball eines Feuerteufels oder an der Kugel eines Marodeurs (ebenso am Blitz der
Sturmfeste oder unter einem Glutbrocken der Hölle), ist das ein
`EIGENTOR`: der Kill zählt für den Spieler, mit doppelten Punkten. Geschieht
etwas davon zum ersten Mal vor den eigenen Augen, steht einmal auf der
Karte links, was da gerade passiert ist (`GALLE ÄTZT AUCH DIE BRUT`) – wie
die Ersthinweise nur die ersten beiden Male. Was im Tech-Labor in eine
Laserschranke läuft, ist dagegen kein Eigentor, sondern ein schlichter Kill
(siehe dort).

### Rotten

Ab Welle 5 zieht in jeder Welle eine Rotte ein: ein fester Trupp, der gemeinsam
an einer Stelle aus dem Licht tritt, angekündigt von zwei Hornstößen und einer
Zeile (`ROTTE: LEIBWACHE`). Ab Welle 9 sind es zwei je Welle, ab Welle 14 drei.
Solange ein Fürst wütet und unter den Vorzeichen Schwarm und Pulverfass bleiben
sie aus. Eine Rotte zieht nur ein, wenn sie ganz in die Arena passt, und ihr Preis
geht vom Kontingent der Welle ab – es kommen nicht mehr Monster, sie
kommen nur gebündelt, und nie dieselbe Rotte zweimal hintereinander.

| Rotte | ab Welle | Bannerträger | Tross |
| --- | --- | --- | --- |
| Meute | 5 | Häscher | zwei Häscher |
| Leibwache | 6 | Unke | zwei Häscher |
| Spuk | 6 | – | drei Schemen, jeder von einer anderen Seite |
| Geläut | 7 | Glöckner | vier Ghule |
| Verlorener Haufen | 8 | Marodeur | ein Marodeur und ein Ghul |
| Trommelfeuer | 9 | Gerippe | zwei Gerippe |
| Prozession | 10 | Koloss | ein Glöckner, zwei Ghule |
| Grabwache | 6 | Wiedergänger | drei Wiedergänger |
| Albdruck | 9 | – | drei Albe, jeder von einer anderen Seite |
| Totentanz | 10 | Klageweib | drei Wiedergänger |
| Hochgericht | 13 | Schinder | zwei Basilisken |
| Gewimmel | 5 | – | acht Wichte, jeder von einer anderen Seite |
| Brandstifter | 7 | Feuerteufel | ein Feuerteufel, vier Wichte |
| Höllenschwarm | 6 | – | neun Blutschwingen in drei Grüppchen, jedes von einer anderen Seite – am liebsten dort, wo der Himmel offen ist |
| Schlachtbank | 9 | Rippenmaul | ein Rippenmaul, vier Wichte |

Der Erste jeder Rotte trägt ein Banner in ihrer Farbe über dem Kopf (auf dem
Radar ein größerer Punkt). Sein Tross hält sich dicht bei ihm und greift nicht
an, bis er das Zeichen gibt – und das ist sein erster Angriff: die Unke speit,
der Glöckner läutet, der Koloss holt aus, der Häscher duckt sich, das
Klageweib holt Luft, der Schinder schwingt Haken oder Beil, der Feuerteufel
holt zum Wurf aus, das Rippenmaul klappt die Brust auf. Vorher löst sich der Tross nur, wenn man ihm auf fünf
Schritt nahe kommt, auf die Rotte schießt oder vierzehn Sekunden um sind.

Fällt der Bannerträger als Erster seiner Rotte, ist sie zersprengt (`ROTTE
ZERSPRENGT`): der ganze Tross taumelt gut zweieinhalb Sekunden, und jeder
Taumelnde gibt Punkte. Fällt er erst, nachdem einer aus dem Tross gefallen
ist, erschrecken die Übrigen nur gut eine Sekunde. Wer das Banner zuerst
holt, hat es danach leicht – muss dafür aber an einem Tross vorbei, der beim
ersten Schuss losstürmt. Bei der Grabwache genügt es nicht, den Bannerträger
zu fällen: sackt er nur zusammen, weht das Banner über seinem Gebein weiter –
zersprengt ist die Rotte erst, wenn auch der Haufen zerschlagen ist.

## Arenen

| Arena | Freischaltung |
| --- | --- |
| Der Klosterhof | von Anfang an offen |
| Die Glutkrypta | Welle 8 im Klosterhof schaffen |
| Das Beinhaus | Welle 8 in der Glutkrypta schaffen |
| Die Stufenstadt | Welle 8 im Beinhaus schaffen |
| Die Sturmfeste | Welle 8 in der Stufenstadt schaffen |
| Die Frostwarte | Welle 8 in der Sturmfeste schaffen |
| Die Hölle | Welle 8 in der Frostwarte schaffen |
| Das Tech-Labor | Welle 8 in der Hölle schaffen |
| Die Nebelklamm | Welle 8 im Tech-Labor schaffen |
| Die Walstatt | Welle 8 in der Nebelklamm schaffen |

**Grundschwierigkeit:** Spätere Arenen sind von sich aus härter: Treffer schmerzen mehr, die
Brut ist etwas schneller, und gefährliche Arten kommen ein bis vier Wellen früher. Das gilt
zusätzlich zum Schwierigkeitsgrad. An den Wellen ändert es nichts: Länge, Zahl der Gegner
und Pausen sind überall gleich.

Die nächste Arena öffnet sich noch während der Partie, sobald der zweite Fürst
gefallen und Welle 8 damit geschafft ist (Titel und Fanfare; im Klosterhof ist er damit auch bezwungen); bis dahin steht
das Ziel zu Beginn jeder Welle unter der Wellenanzeige. Nach dem Tod ist die neue Arena gleich
vorgewählt. Bestwert und Bestzeit (der schnellste Sieg) werden je Arena und Schwierigkeitsgrad
gemerkt, Freischaltungen bleiben im Browser gespeichert (`localStorage`).

Seit Arenen ein Ende haben, zählen Bestwert und Zeit neu (Schlüssel `abest`
und `atime`): an die Punkte aus endlosen Partien käme keine mehr heran, und bei der Zeit gewinnt jetzt die kürzeste statt der
längsten. Die alten bleiben unter `wbest` und `wtime` (und, noch älter, `best` und `time`) liegen, und was damit
freigeschaltet war, bleibt offen.

**Der Klosterhof:** Ein Kloster nach dem Regen. In der Mitte der Hof mit dem Altar, vier
Beeten und vier großen Pfeilern, an drei Seiten der Kreuzgang. Im Norden steigt eine breite
Freitreppe auf die Terrasse, dort steht die Klosterkirche mit zwei Türmen, Rosette und
offenem Portal. Hinter dem Kreuzgang liegen im Westen der Friedhof, im Osten der
Brunnenhof, und von beiden führt noch eine Treppe auf die Terrasse.

- So schließt sich auf jeder Seite ein Rundweg: vom Hof durch den Kreuzgang in den
  Friedhof, hinauf auf die Terrasse und die Freitreppe wieder hinunter – drüben genauso.
  Die Kirche hat drei Türen, in keine Ecke läuft man sich tot.
- Von der Terrasse überblickt man den Hof und schießt über die Brüstung hinunter.
- Es spiegelt nur, was nass oder poliert ist: die Pfützen im Hof (vor der Freitreppe
  steht die Kirche darin kopf, samt Mond und Polarlicht), das Becken im Brunnenhof und
  der Marmor in der Kirche. Wer durchs Wasser läuft, zieht Ringe, auch die Brut.
- Auf Mauern, Gräbern und Standbildern hocken Raben. Sie fliegen auf, wenn ihnen jemand zu
  nahe kommt oder neben ihnen etwas zerplatzt. Dem Kampf tun sie nichts.

**Die Glutkrypta:** Die Grablege der Aschekönige, in einen Krater gebaut, auf drei Ebenen.
Unten kocht der Glutsee, darin eine Insel aus Obsidian mit dem Altar. Eine Ebene höher
laufen Gewölbe um den See: die Südhalle, zwei Galerien mit Grabnischen und im Norden der
offene Wandelgang. Von dort steigt eine Freitreppe zum Vorhof, wo die Totenmaske des
ersten Aschekönigs in die Wand gehauen ist, zwölf Schritt breit und zehn hoch: aus ihren
Augen stürzt die Glut und läuft neben der Treppe bis in den See, ihr Mund ist das Tor zur
Halle der Könige mit dem leeren Thron.

- Auf jeder Seite schließt sich ein Rundweg: im Westen durch die Urnenhalle, im Osten durch
  die Zisterne, von beiden führt eine Treppe durch eine Seitentür in die Halle.
- Zur Insel gehen vier Stege: zwei breite aus Stein in der Achse, zwei schmale Roste,
  gegeneinander versetzt. Beide Galerien teilt eine Glutrinne, auch darüber liegt ein Rost.
- Es spiegelt nur der polierte Stein und das Wasser: der Obsidian der Insel (Maske, Mond und
  Feuer stehen darin kopf), das stille Becken der Zisterne und der Boden der Königshalle.
- Am Ufer wärmen sich Glutechsen. Kommt ihnen jemand zu nahe, tauchen sie in die Glut und
  kriechen anderswo wieder heraus. Dem Kampf tun sie nichts.
- Zwischen den Säulen stehen Brüstungen, aber nicht überall: durch die Lücken fliegt auch, was
  man anschießt.
- Wer selbst in den See fällt, kommt die Klippe nicht hinauf: heraus geht es über die Insel, die
  Stege und vier versunkene Treppen, je zwei im Westen und im Osten.
- Glut verbrennt: wer hindurchwatet, verliert rund 13 Leben pro Sekunde –
  als Abkürzung in der Not taugt sie trotzdem.
- Ghule, Wichte, Blählinge, Kolosse, Marodeure und Glöckner meiden die Glut und
  müssen außen herum über die Brücken. Irrlichter, Speier, Schemen und
  Blutschwingen fliegen einfach drüber, Häscher setzen mit einem Satz über die
  Rinnen, Unken speien
  und Feuerteufel werfen von drüben herüber; in der Krypta gibt es etwas mehr
  Irrlichter, Speier, Unken und Feuerteufel.
- Rückstoß (Schüsse, Entladung, platzende Blählinge) schleudert Bodenmonster
  auch hinein – dann brennen sie, bis sie wieder draußen sind.
- Pickups über der Glut lassen sich vom Ufer aus einsammeln.
- Der Sprung trägt über die Gräben, ohne dass man sich verbrennt.

**Das Beinhaus:** Neun Kammern, drei mal drei, auf drei Ebenen – die größte der drei ersten
Arenen. Zwölf Durchgänge verbinden die Nachbarn, und in jedem hängt ein Fallgitter. Vor jeder
Welle und mit jedem Schub wechseln sie: was unten war, wird hochgezogen, dafür fallen andere –
die Wege sind immer wieder neu.

In der Achse liegt der Aufgang: aus der Vorhalle, über deren Tor die Inschrift der Pariser Katakomben
steht, hinab in den Altarhof und über die Freitreppe hinauf zur Schauseite einer eingestürzten Kirche. Dahinter liegt
unter freiem Himmel der Chor mit Knochenorgel und Leuchter. Ringsum hat jede Kammer ihr eigenes Gesicht:

| Kammer | Höhe | |
| --- | --- | --- |
| Kerzengarten (Nordwesten) | oben | Totenlichter auf ansteigenden Stufen, in der Mitte ein Baum aus Knochen |
| Riesengrab (Nordosten) | oben, die Grube eins tiefer | man geht zwischen den Rippen eines Riesen hindurch |
| Mönchsgruft (Westen) | Mitte | Mumien in ihren Nischen, Kisten voller Gebein |
| Schädelarchiv (Osten) | Mitte | enge Gänge zwischen Regalen mit bemalten Schädeln |
| Siederei (Südwesten) | Mitte | Kessel, Feuerstelle, Knochen zum Trocknen |
| Totenwasser (Südosten) | unten | knöcheltief unter Wasser, eine Insel, ein Nachen, treibende Lichter |

- **Die Rose** in der Schauseite zeigt den Stand der Gitter: zwölf Blätter für zwölf Gitter. Von der
  Freitreppe aus gesehen liegen sie wie auf einer Karte, oben ist Norden. Grün heißt frei, rot versperrt, gelb flackernd: es wechselt gleich.
  Zwischen den Scherben sieht man den Himmel, und von Süden her scheint der Mond hindurch.
- **Der Organist** im Chor zieht die Gitter: sobald sich ein Wechsel ankündigt, hebt er den Kopf und
  spielt, bis sie gefallen sind. Man hört es in der ganzen Arena.
- Manche Schädel drehen sich nach einem um, auch der des Riesen. Dem Kampf tun sie nichts.
- Es spiegelt nur der polierte Boden des Chors (Orgel, Leuchter und Mond stehen darin kopf), das
  Totenwasser und die Pfützen im Altarhof, in denen die Rose steht.
- Erst sind zwei Gitter unten, ab der zweiten Welle drei, ab der vierten vier.
  Eingesperrt ist man nie: von jeder Kammer führt immer ein Weg in jede andere
  (auch zum Altar, wo der Kern wartet) – nur nicht unbedingt der kurze.
- Drei Sekunden vor dem Wechsel kündigt er sich an: `GITTERWECHSEL IN 3`, die
  betroffenen Gitter rasseln, und die Augen des Schädels über dem Durchgang
  blinken gelb. Sonst glühen sie rot (versperrt) oder grün (frei). Auf dem
  Radar sind versperrte Durchgänge rote Marken.
- Die neuen Wege gehen kurz vor dem Schlag auf, dann fallen die anderen Gitter –
  schnell. Wer darunter steht, verliert 20 Leben und wird hinausgedrückt;
  Monster ebenso, und was es dabei erwischt, zählt als Kill. Im Sprung rutscht
  man gerade noch unbeschadet durch.
- Gitter halten Läufer und Speier auf, aber keine Kugeln: man schießt durch
  die Stäbe – Speier und der Fürst allerdings auch. Irrlichter schlüpfen
  einfach hindurch, Schemen schweben durch Gitter wie durch Mauern; im
  Beinhaus gibt es von beiden etwas mehr – und mehr Wiedergänger.
- **Der Gebeinfürst** gebietet über die Gitter: jedes Mal, wenn er Irrlichter
  ruft, wechseln sie außer der Reihe – mit kürzerer Vorwarnung.

**Die Stufenstadt:** Eine weitläufige, helle Arena (52 x 47 Felder) – eine
Stadt am Hang unter einem großen weißen Mond, auf drei Ebenen. Oben im Norden
die Terrasse mit dem Wasserfall und seinem Becken; über ein Wehr stürzt das
Wasser auf den Marktplatz hinab, fließt um die Altarinsel und weiter durch die
Gracht der Unterstadt zum Abfluss. Zwei Freitreppen führen vom Platz auf die
Terrasse, Stufen in die erhöhten Laubengänge im Westen und Osten. Dahinter,
zwischen den Fachwerkhäusern, liegt ein verzweigtes Netz finsterer Gassen mit
Torbögen, Hinterhöfen und eigenen Treppen – dort leuchten nur Fenster und
vereinzelte Fackeln.

- Treppen läuft man einfach hinauf. Kanten sind zu hoch zum Steigen, aber
  hinunter geht es überall: von der Terrasse, aus dem Laubengang, von der
  Insel. Der Sprung nimmt eine halbe Etage mit – vom Platz in den Laubengang
  oder übers Wasser auf die Altarinsel.
- Gezielt wird weiter nur seitlich: die Höhe findet der Schuss von selbst,
  solange kein Gelände dazwischenliegt. Wer hinter der Terrassenkante steht,
  ist von unten gedeckt – das gilt für beide Seiten.
- Ghule, Blählinge und Kolosse müssen die Treppen nehmen und schlagen nur zu,
  wenn sie auf derselben Höhe stehen. Speier spucken hinauf und hinab,
  Irrlichter fliegen über alles hinweg; von beiden gibt es hier etwas mehr.
  Unken speien ihre Galle auf die Terrasse hinauf und von ihr herab, der
  Häscher springt eine halbe Etage hoch – und jede Kante hinunter.
- Wasser bremst: den Spieler auf gut drei Viertel seines Tempos, Läufer auf
  60 %, Flieger gar nicht. Becken und Kanal sind also Abkürzung und Falle
  zugleich – am besten lockt man die Brut hinein.
- **Der Flutfürst** lässt statt des Fluchrings das Wasser steigen. Drei
  Sekunden Vorwarnung (`DIE FLUT STEIGT IN 3`, das Pflaster beginnt zu
  schimmern), dann stehen Marktplatz und Unterstadt für ein paar Sekunden
  unter verfluchtem Wasser: wer darin steht, verliert rund 10 Leben pro
  Sekunde und watet nur noch. Trocken bleiben Terrasse, Laubengänge, die
  Gassen im Westen und Osten, die Altarinsel, der erhöhte Hinterhof der
  Unterstadt und die oberen Stufen jeder Treppe. Im Sprung ist man über der
  Flut; fällt der Fürst, läuft sie sofort ab.

**Die Sturmfeste:** Eine weite Arena (60 x 51 Felder) – eine verfallene Festung
auf der Klippe, über die ein Gewitter zieht. Drei Stufen den Fels hinauf: unten
im Süden die Vorburg, ein weites, aufgeweichtes Feld mit Lachen, Mauerresten,
einem Unterstand und zwei Wachstuben. Durch das Torhaus oder eine der beiden
Breschen daneben geht es hinauf in den Burghof mit dem Altar, über zwei
Freitreppen weiter auf die Seeterrasse, hinter deren Zinnen die See liegt; vom
Regenbecken dort oben stürzt das Wasser über ein Wehr in den Hof. Links und
rechts des Hofs liegen unter Dach die Arkaden und dahinter die Kasematten: ein
Gewirr aus Gängen mit Waffenkammer, Lichthof und eigenen Treppen, das Vorburg,
Hof und Terrasse ein zweites Mal verbindet. Wolken jagen über den Himmel, es
regnet in Strömen, Böen legen den Regen schräg, und alle paar Sekunden zuckt
Wetterleuchten – der Donner kommt mit Verzug.

- **Regen** fällt nur unter freiem Himmel. Unter Arkaden, in Kasematten, Hallen
  und im Tor ist es trocken, und das Prasseln klingt gedämpft.
- **Blitze** schlagen nur unter freiem Himmel ein. Jeder kündigt sich an: ein
  gelber Ring zieht sich am Boden zusammen, ein Faden tastet sich vom Himmel
  herab, die Luft knistert – nach gut einer Sekunde schlägt es ein. Wer dann
  im Mal steht, verliert 22 Leben; der Sprung trägt hindurch. Ein Einschlag
  erhellt für einen Augenblick alles, was unter freiem Himmel liegt.
- **Der Blitz trifft auch die Brut.** Kleines Volk erschlägt er (`EIGENTOR!`,
  doppelte Punkte), alles andere taumelt gut eine Sekunde, und Schilde
  zerspringen. Unter Dach sind auch die Monster sicher – wer sie vom Blitz
  erschlagen sehen will, lockt sie ins Freie.
- **Blitzableiter:** Sechs kupferne Fangtürme stehen auf den Freiflächen. In
  ihrem Schutzkreis (ein fahler gelber Ring am Boden) schlägt kein Blitz in den
  Boden – er fährt in die Fangstange, und die Ladung springt auf bis zu vier
  Monster über, die im Umkreis unter freiem Himmel stehen. Der Kreis ist die
  Zuflucht mitten auf dem Platz.
- **Wasser leitet.** Schlägt der Blitz in eine Lache oder ein Becken, zuckt die
  Ladung durch das ganze Wasser: wer darin steht, bekommt seinen Teil ab –
  Spieler wie Brut, nur Flieger und Springende nicht. Die Lache flimmert schon,
  solange das Mal noch glimmt.
- **Die Gewitterfront:** Ab der zweiten Welle zieht alle Dreiviertelminute eine
  Front auf. Fünf Sekunden Vorwarnung (`GEWITTERFRONT IN 5 - UNTER EIN DACH`, es
  wird finsterer, der Wind dreht auf), dann schlägt es gut neun Sekunden lang
  Blitz auf Blitz ein – die Hälfte davon dicht bei dem, der noch im Freien
  steht, und mit kürzerer Vorwarnung. Dann heißt es: unter ein Dach oder in den
  Kreis eines Ableiters. Die Brut drängt hinterher – und muss dafür durchs
  Gewitter.
- Hier gibt es etwas mehr Irrlichter, Häscher und Blutschwingen, und die Marodeure liegen hier in Garnison. Der Blitz
  zündet ihnen das Pulver am Bandelier – in der Lache nicht, da ist es nass.
- **Der Sturmfürst** ruft statt des Fluchrings die Gewitterfront, mit nur drei
  Sekunden Vorwarnung. Steht man unter freiem Himmel, schleudert er statt des
  Rings Blitze: erst ein Kranz von Malen rings um den Spieler (das erste dort,
  wo man gleich steht), als Nachsalve eine Spur von ihm her. Unter Dach und im
  Kreis der Ableiter verpuffen sie – dort bleibt ihm nur der Ring aus
  Kugelblitzen. Fällt er, legt sich die Front sofort.
- Unter dem Blutmond färbt sich das Unwetter mit: die Wolken werden
  dunkelrot, es regnet rot, und rot fahren die Blitze herab – samt ihren
  Malen und dem Schein, den sie werfen. Die Schutzkreise der Ableiter
  werden dabei weiß, damit man sie im roten Licht noch findet.

**Die Frostwarte:** Eine der beiden großen Arenen (84 x 68 Felder) – eine
verlassene Forschungsstation in der Antarktis, eingegraben in den Gletscher.
Polarnacht, Südlicht über dem Gebirge am Horizont, und es schneit. Man beginnt
im **Stationshof**: Altar im Runenring, rote Wohncontainer, ein Funkmast, ein
zugefrorener Tümpel – und vier Tore im Gletschereis, jedes mit einem Pfropf aus
Eis versiegelt. Dahinter liegen sieben weitere Bereiche, die erst nach und nach
aufgehen:

| Siegel | Bereich | Was dort wartet |
| --- | --- | --- |
| 1 | Der gefrorene See (Osten) | die größte Freifläche: blankes Eis, Eisberge und ein eingefrorenes Wrack, auf dessen Deck man über zwei Treppen kommt |
| 2 | Die Gletscherspalte (Westen) | verwinkelte Schluchten zwischen Eiswänden, dazwischen gefrorene Rinnen als Rutschbahn |
| 3 | Das Funkfeld (Norden) | ein Schneefeld, darüber über zwei Treppen eine weite Terrasse mit Sendemasten, Schneewällen und einem Ausguck |
| 4 | Das Depot (Süden) | Lagergänge zwischen Containerstapeln unter Wellblech, in der Mitte der offene Ladehof |
| 5 | Der Kristalldom (hinter der Spalte) | eine Höhle im Gletscher mit Eissäulen; durch das Loch in der Kuppel schneit es auf den Eisspiegel |
| 6 | Die Gruft im Eis (hinter dem See) | was die Station ausgegraben hat: Pfeilerhallen und eingefrorene Sarkophage um einen kleinen Lichthof |
| 7 | Die Nordpassage | zwei Stollen verbinden Dom, Funkfeld und Gruft |
| 8 | Die Südpassage | zwei Stollen verbinden Spalte, Depot und See – damit ist der Ring um den Hof geschlossen |

- **Eissiegel:** Abschüsse laden das nächste Siegel; oben in der Mitte steht,
  welches und wie weit (`EISSIEGEL 9/30 - DIE GLETSCHERSPALTE`). Ist es voll,
  reißt das Eis gut drei Sekunden lang – es knackt immer schneller, Splitter
  rieseln, der Pfropf glüht (`DAS EIS BRICHT`) – und birst dann. Die Splitter
  treffen und schleudern jede Brut, die davorsteht; dem Spieler tun sie nichts.
  Eine Karte nennt den neuen Bereich und die Richtung. Als Templer
  bricht das erste Siegel nach 14 Abschüssen, jedes weitere verlangt mehr (das
  letzte 95); die Zahlen folgen dem Nachschub der Stufe – als Novize sind es
  weniger, als Märtyrer mehr. Was beim Bersten stirbt, zählt schon für das
  nächste Siegel.
- Versiegeltes Eis hält alles auf: Spieler, Läufer, Irrlichter, Kugeln und
  Blicke – nur Schemen schweben hindurch. Die Brut erscheint nur in Bereichen,
  die schon offen sind; mit jedem Siegel wird die Arena größer und die Wege
  länger.
- Auf dem Radar sind geschlossene Siegel fahle Punkte; das Siegel, das gerade
  lädt, leuchtet und bleibt als Richtungsmarke am Radarrand hängen, wenn es
  außer Reichweite liegt.
- **Blankes Eis** (See, Rinnen der Spalte, Eisspiegel im Dom, der Tümpel im
  Hof) ist glatt: man wird etwas schneller, lenkt aber träge und rutscht aus,
  wenn man loslässt – unter den Sohlen stiebt der Reif. Läufer schlittern
  genauso, und Rückstoß trägt sie auf dem Eis weit: Entladung, Flinte und
  platzende Blählinge fegen ganze Rotten über den See. Flieger kümmert das
  Eis nicht. Schnee, Pfade, Höhlenboden und das Wrackdeck sind griffig.
- **Schnee** fällt nur unter freiem Himmel – in Dom, Gruft, Depot und in den
  Containern ist es still, der Wind klingt gedämpft. Der Wind dreht langsam
  und trägt die Flocken mit. Etwa jede Dreiviertelminute zieht für ein paar
  Sekunden eine **Schneebö** durch: dichteres Treiben, kürzere Sicht, sonst
  harmlos.
- Hier gibt es etwas mehr Irrlichter, Häscher, Schemen und Klageweiber.
- **Der Frostfürst** schleudert Reifkugeln: wer getroffen wird, hat
  **Frostbiss** – anderthalb Sekunden lang nur noch gut 60 % Tempo. Statt des
  Fluchrings ruft er den **Whiteout** (`WHITEOUT!`): rund acht Sekunden sieht
  man nur wenige Schritte weit, die Flocken jagen als Striche quer durchs Bild,
  und unter freiem Himmel schiebt der Sturm den Spieler vor sich her – unter
  einem Dach steht man ruhig. Tobt der Whiteout schon, bricht der Fürst
  **Eiszapfen** los: fahle Kreise am Boden, über denen es rieselt, erst ein
  Kranz um den Spieler (der erste dort, wo man gleich steht – auf dem Eis
  rutscht man ihm entgegen), als Nachsalve eine Reihe von ihm her. Nach etwa
  einer Sekunde schlagen sie ein: Schaden und Frostbiss. Brut, die darunter
  steht, wird ebenfalls getroffen und erstarrt. Fällt der Fürst, legt sich der
  Whiteout sofort.
- Unter dem Blutmond schneit es rot, und auch der Whiteout färbt sich.

Die Station ist verlassen, aber nicht leer – jeder Bereich erzählt, was hier
geschah:

| Bereich | Kulisse |
| --- | --- |
| Stationshof | Wimpel säumen die vier Wege, in deren Mitte die Kufenspuren der Schlitten liegen; Stationsflagge, ein Wegweiser (SEE, SPALTE, FUNK, DEPOT), ein Schneemann, ein Zelt, in dem noch Licht brennt, Schlitten und Skier. Vom Funkmast hängen bunte Lichterketten, über dem Hangar steht `FROSTWARTE`, aus einem Container steigt Dampf. Am Tümpel: ein Eisloch samt Angel – und zwei Pinguine. |
| Der gefrorene See | ein Tor aus Walrippen am Ufer, drei Gräber vor dem Tor zur Gruft, ein zweites Eisloch. Das Wrack heißt »SÜDLICHT«: Rettungsringe am Deckshaus, Fässer an Deck, Positionslichter am Mast, am Bug eine zerschlissene Flagge. Im Eis sieht man hier und da einen eingefrorenen Fisch. |
| Die Gletscherspalte | das letzte Lager der Expedition: Zelt, Schlitten – und der Erfrorene, der mit seiner Laterne in einem Eisblock steht. Leitern und Seile an den Wänden, gefrorene Wasserfälle, Wimpel an den Abzweigen, zwei Gräber im Süden. In den Wänden friert die Brut im Eis. |
| Das Funkfeld | auf dem Ausguck steht **die Warte**: ein rot-weiß geringelter Turm, dessen Leuchtfeuer über das Feld kreist – man sieht es vom Hof aus. Am Fuß der Terrasse eine eingeschneite Pistenraupe; die Funkbude raucht noch und sendet Morsezeichen, die niemand mehr hört. Zwischen den Masten blinken Warnlichter. |
| Das Depot | blaue und gelbe Frachtcontainer mit Kennungen und Warnschildern, Fässer in den Gängen, ein Stern aus Lichterketten über dem Ladehof. Eine Lampe hat einen Wackelkontakt und sprüht Funken. Ein Pinguin hat sich in den Hof verirrt. |
| Der Kristalldom | Eiszapfen an der Kuppel, Stalagmiten am Boden; durch das Loch fällt ein Schacht aus Polarlicht auf den Eisspiegel, über dem Frostnebel steht. |
| Die Gruft im Eis | die Grabung: zwei Strahler (einer flackert) beleuchten, was die Station in der Nordwand freigelegt hat – **ein Auge im Eis**. Es ist zu, solange man fern bleibt, blinzelt, wenn man näher kommt, und sieht einen an (`ES SIEHT DICH AN`); unter dem Blutmond ist es rot und weit offen. Ein Sarkophag ist aufgebrochen. |

- **Schneewehen:** an Mauern und mitten im Feld liegt der Schnee eine
  Viertelstufe höher. Man läuft einfach darüber; Wege, Tore und Treppen bleiben
  eben.
- **Pinguine** stehen herum, watscheln ein paar Schritte und rufen. Kommt
  ihnen der Spieler oder die Brut zu nahe, nehmen sie Reißaus – auf blankem
  Eis werfen sie sich auf den Bauch und rutschen. Sie sind reine Kulisse:
  nichts trifft sie, nichts hält an ihnen an.
- **Unter dem Eis des Sees** zieht etwas Großes seine Runden: ein langer
  Schatten mit schimmernden Lichtern an den Flanken. Kommt es nah, ächzt das
  Eis; steht man direkt darüber, stiebt der Reif.
- **Eiskristalle** klingen, wenn man sie streift – jeder in seinem Ton,
  passend zur Musik.
- Im Schnee bleiben die **Fußspuren** des Spielers eine Weile stehen, dicht
  über dem Boden treibt der Wind Schlieren vor sich her (Schneefegen), Wimpel
  und Flaggen flattern mit den Böen.
- Requisiten sind Kulisse: man läuft und schießt durch Wimpel, Schilder und
  Zapfen hindurch. Deckung geben nur Blöcke in der Karte – neu sind Fässer,
  die Pistenraupe, der Turm und der Eisblock des Erfrorenen; Zelt, Schlitten
  und Schneemann stehen auf niedrigen Schneehügeln, um die man herumläuft.

**Die Hölle:** Die größte aller Arenen (104 x 92 Felder) – ein Krater voller
Glut unter einer schwarzen Sonne, deren Flammenkranz durch Aschewolken brennt;
am Horizont speien Vulkane. Man beginnt im Süden in der **Torhalle** vor dem
Höllentor. Davor liegt das **Knochenfeld**: über den Weg nach Norden wölben
sich die Rippen eines Titanen, sein Schädel, Wirbel und Hände liegen daneben in
der Asche. In der
Mitte des Kraters der **Glutsee** mit der Insel, auf der eine
**Stufenpyramide** steht – auf ihrer Spitze der Altar, über dem eine Säule aus
Licht in die Sonne steigt. Drei Stege führen hinüber (Süden, Westen, Osten),
zwei weitere von der Insel nach Norden. Im Westen liegt die
**Seelenschmiede**, im Osten der **Kerker**: zwei Pfeilerhallen im Fels, durch
die je ein Glutfall stürzt (hier werden aus Seelen Waffen, dort wird gefoltert).
Im Norden steigen zwei **Terrassen** den Kraterrand hinauf, mit einem Tempel,
Arkaden unter der Klippe und einer Glutrinne, die über zwei Wehre in den See
stürzt; über die oberste Brüstung krallen sich, zu beiden Seiten der schwarzen
Sonne, die **Hände eines zweiten Titanen**. Sie, acht Obsidiannadeln und die
Pyramide sind von weitem zu sehen – verlaufen kann man sich trotzdem.

- **Funkenflug:** Unter freiem Himmel treiben Funken im heißen Wind, und schon
  bei ruhigem Himmel stürzt alle paar Sekunden ein **Glutbrocken** herab. Er
  kündigt sich an: ein glühendes Mal am Boden, ein Ring zieht sich zusammen,
  in der Mitte wächst sein Schatten – nach anderthalb Sekunden schlägt er ein
  (die letzten Augenblicke sieht man ihn mit seinem Schweif stürzen). Wer dann
  im Mal steht, verliert 20 Leben; der Sprung trägt hindurch. Unter ein Dach
  fällt keiner.
- **Brandherde:** Wo ein Brocken einschlägt, brennt der Boden gut fünf
  Sekunden weiter. Wer hindurchläuft, verliert rund 8 Leben pro Sekunde und
  nimmt Glut mit (siehe unten); im Sprung kommt man heil hinüber. In Glut und
  Wasser bleibt kein Brandherd zurück.
- **Der Glutbrocken trifft auch die Brut.** Kleines Volk erschlägt er
  (`EIGENTOR!`, doppelte Punkte), alles andere brennt und taumelt, Schilde
  zerspringen. Läufer, die durch einen Brandherd rennen, fangen Feuer. Unter
  Dach sind auch die Monster sicher – wer sie erschlagen sehen will, lockt sie
  ins Freie.
- **Der Funkensturm:** Ab der zweiten Welle bricht immer wieder der
  Funkensturm los – dazwischen liegt etwa eine Dreiviertelminute Ruhe. Fünf
  Sekunden Vorwarnung (`FUNKENSTURM IN 5 - UNTER EIN DACH`: der Himmel glüht
  auf, die Vulkane brechen aus, der Wind dreht auf), dann jagen die Funken gut
  neun Sekunden lang (mit den Wellen bis zu vierzehn) als Striche quer durchs
  Bild, Glut fegt über den Boden, und es hagelt Glutbrocken – die Hälfte davon
  dicht bei dem, der noch im Freien steht, und mit kürzerer Vorwarnung.
- **Glut auf der Haut:** Wer im Funkensturm unter freiem Himmel steht, wird
  heiß – die Glut-Anzeige (Flamme, links unten über dem Sprung) füllt sich in
  gut drei Sekunden. Ist sie voll, **brennt man** (`DU BRENNST!`, Flammen
  züngeln vom unteren Bildrand herauf): rund 8 Leben pro Sekunde, bis die
  Anzeige unter ihre Marke gefallen ist. Unter einem Dach kühlt man in einer
  knappen Sekunde ab, im Freien erst, wenn der Sturm vorbei ist. Auch sonst
  bleibt Glut kleben: ein Treffer vom Glutbrocken, ein Brandherd, ein
  Pechschädel des Fürsten und jeder Schritt durch die Lava füllen die Anzeige
  ein Stück – wer schon angesengt in den Sturm gerät, brennt schneller.
- **Dächer:** Schutz bieten die Torhalle, die beiden Hallen, der Tempel und
  die Arkaden der Terrassen, die Kolonnaden am Seeufer, die Torbögen an den
  Stegen und gut zwanzig **Baldachine**, die über den ganzen Krater verteilt
  stehen. Unter Baldachinen, Bögen und Arkaden hängen **Seelenlaternen**: ihr
  kaltes, blaues Licht ist im roten Krater von weitem zu sehen – wer es eilig
  hat, läuft auf das Blau zu. Und das **Radar** hilft: solange der Sturm droht
  oder tobt (oder man brennt) und man im Freien steht, blinkt dort das nächste
  Dach als kleiner Giebel – liegt es außer Reichweite, hängt er als
  Richtungsmarke am Radarrand. Die Brut drängt hinterher; im Sturm schwelt,
  was von ihr im Freien steht – nur Irrlichtern, Schemen und Blutschwingen
  tut er nichts.
- Glut verbrennt wie in der Krypta, und sie liegt hier auf allen Ebenen: im
  See, in der Rinne der oberen Terrasse, in Gruben auf dem Knochenfeld und in
  den Hallen. Läufer müssen über die Stege und Treppen.
- Hier gibt es etwas mehr Irrlichter, Blählinge, Kolosse, Speier, Unken,
  Basilisken und Schinder – und deutlich mehr Wichte, Feuerteufel und
  Blutschwingen, dazu mehr Rippenmäuler: hier sind sie zu Hause.
- **Der Höllenfürst** wirft **Pechschädel**: wer getroffen wird, an dem klebt
  Glut. Statt des Fluchrings ruft er den Funkensturm, mit nur gut drei
  Sekunden Vorwarnung. Tobt der schon, lässt er Glutbrocken regnen: erst ein
  Kranz von Malen rings um den Spieler (das erste dort, wo man gleich steht),
  als Nachsalve eine Spur von ihm her. Wer unter einem Dach steht, unter dem
  brechen stattdessen Glutsäulen aus dem Boden – sicher ist man vor ihm
  nirgends. Fällt er, legt sich der Sturm sofort, und die Male, die noch
  glimmen, erlöschen.
- Unter dem Blutmond brennt der Kranz der schwarzen Sonne blutrot.

Kulisse: Jeder Ort hat sein eigenes Gesicht. Die Terrassen sind die Richtstätte
(im Westen wird gehängt, im Osten gerädert; ihre Pfeiler sind Wirbel), die
Schmiede ist aus Schlacke und genietetem Eisen – Blasebälge, Gussformen,
Löschbottiche, und an Ketten halb geschmiedete Seelen –, der Kerker aus kaltem
Stein mit Zellen, Streckbank, Dornenstuhl und Eiserner Jungfrau. Um die Pyramide
stehen Schädelgerüste, auf ihren Stufen liegt, wer nicht oben ankam. An den Ufern
verkohlte Bäume, Schwefelkristalle an den Kratern (samt Dampf) und Glutechsen wie
in der Krypta. Banner wehen an Torhalle, Torbögen, Tempel und Hallen, Schädel auf
Pfählen säumen die Wege, Knochenhände greifen aus Asche und Glut, Glutketten
spannen sich von den Nadeln der Insel zu den Feuerschalen der Pyramide. Farbe
tragen Knochen, Schwarz, Schwefelgelb und das Blau der Seelen; rot ist nur, was
brennt.

**Das Tech-Labor:** Kein Gemäuer mehr, sondern Stahl, Glas und Neonröhren –
ein verlassenes Forschungslabor (96 x 76 Felder), in dem die Versuche
weiterlaufen. In der Mitte liegt die **Kernhalle** mit vier Reaktorsäulen und
einem Lichthof unter offenem Nachthimmel; dort steht der Altar. Von ihr führen
vier **Hauptkorridore**, vier Felder breit und schnurgerade, zu den großen
Hallen: im Norden die **Brutkammer** (Brutbehälter in der Wand, Seziertische),
im Süden die **Schleuse** vor dem Schott (hier beginnt man), im Westen das
**Rechenzentrum** zwischen Schrankreihen, im Osten die **Generatorhalle** mit
ihren Teslaspulen. Außen herum verbindet ein Ring aus schmaleren
**Ringkorridoren** die Hallen, mit einer Lagernische an jeder Ecke; neben den
Hauptkorridoren nach Norden und Süden liegen vier **Nebenlabore**, jedes mit
einer Tür zum Korridor und einem Durchgang zur Kernhalle. Schilder an den
Mündungen nennen, wohin ein Gang führt (`BRUT`, `TOR`, `NETZ`, `VOLT`), und
jede Halle hat ihre eigene Lichtfarbe.

- **Laserschranken:** 26 Schwellen liegen quer in den Korridoren. Jede läuft
  in ihrem eigenen Takt: gut dreieinhalb Sekunden Pause, eine Sekunde Warnung
  (die Linsen glimmen, dünne Fäden flackern), dann brennen knapp zwei Sekunden
  lang vier Strahlen von Wand zu Wand. Wer hineinläuft, verliert 14 Leben –
  und gleich noch einmal, wenn er darin stehen bleibt. **Der Sprung trägt
  hindurch.** Warnschilder und Streifen am Boden zeigen jede Schwelle; auf dem
  Radar sind brennende Schranken rote Linien (blinkend, solange sie warnen).
- **Der Laser schneidet auch die Brut.** Sie kennt die Schranken nicht und
  läuft hinein: Irrlichter und Ghule überleben das selten, Schilde
  zerspringen. Blutschwingen ziehen über den obersten Strahl hinweg, wo die
  Decke hoch genug ist – im Sturz und danach erwischt er auch sie. Solche Kills zählen für den Spieler (`ZERSCHNITTEN!`) und
  bringen ihre einfachen Punkte – aber weder Rausch noch Beute noch Seelen:
  die Arbeit hat ja das Labor getan. Nur der Langfinger lässt seinen Sack auch
  dort fallen.
- **Versuchstanks:** In Hallen, Nebenlaboren und Nischen stehen zwanzig
  Glaszylinder auf Sockeln. Ein paar Treffer (vier mit der MG) lassen sie
  bersten, ebenso jede Explosion und Druckwelle in der Nähe, die Kettensäge
  oder ein Sägeblatt – und was in ihnen steckt, bricht aus. Dem Spieler tut
  nichts davon etwas: wer die Brut an einen Tank lockt, hat eine Falle. Solange
  das Glas heil ist, fängt es außerdem feindliche Geschosse ab. Nach einer
  knappen halben Minute ist ein geborstener Tank nachgefüllt. Auf dem Radar
  sind heile Tanks kleine Marken in ihrer Farbe.

  | Tank | Wirkung |
  | --- | --- |
  | Kryo (eisblau) | Kältewelle: alles im Umkreis erstarrt für gut vier Sekunden und nimmt etwas Schaden |
  | Tesla (gelb) | Blitze fahren in die sechs Nächsten: kleines Volk fällt, der Rest taumelt |
  | Plasma (orange) | ein Feuerball – was die Explosion überlebt, brennt |
  | Sog (violett) | ein Schlund tut sich auf und reißt die Brut zusammen (wie beim Sog-Kern) |

- **Die Abriegelung:** Ab der zweiten Welle heult immer wieder der Alarm –
  dazwischen liegt etwa eine Dreiviertelminute Ruhe. Fünf Sekunden Vorwarnung
  (`ABRIEGELUNG IN 5 - ALLE SCHRANKEN ZÜNDEN`: Sirene, das Licht kippt ins Rot,
  alle Schranken flackern), dann brennen gut acht Sekunden lang (mit den Wellen
  bis zu zwölf) **alle** Schranken zugleich (`ABGERIEGELT: 8 - SPRING DURCH DIE
  STRAHLEN`). Das Labor ist dann in Sektoren zerschnitten – und der Nachschub
  (auch jede Rotte) tritt so lange im Sektor des Spielers aus dem Licht: man
  ist mit der Brut eingeschlossen. Nur in einem kurzen Gangstück zwischen zwei
  Schranken ist dafür kein Platz – dort muss die Brut durch die Strahlen. Wer
  hinauswill, springt durch einen Strahl. Es lohnt sich
  also, beim Alarm dorthin zu gehen, wo man kämpfen will – am besten neben
  einen vollen Tank.
- Hier gibt es weniger Irrlichter (die holen die Schranken ohnehin aus der
  Luft), dafür mehr Speier, Häscher, Glöckner, Kolosse und Schemen.
- **Der Maschinenfürst** – ein nachgebauter Teufel mit einem einzigen Auge –
  feuert **Plasmabolzen**. Statt des Fluchrings löst er die Abriegelung aus,
  mit nur gut drei Sekunden Vorwarnung (solange er da ist, kommt sie nur von
  ihm). Läuft sie schon oder ist sie eben erst vorbei, zündet er den
  **Schneidstrahl**: zwei Arme aus Licht fahren aus ihm heraus (in Raserei
  drei), glimmen eine Sekunde lang als dünne Fäden und brennen dann knapp drei
  Sekunden, während sie sich um ihn drehen – er selbst steht so lange still.
  Mauern, Säulen und Schränke halten die Arme auf; wer im Freien steht,
  springt hindurch oder läuft mit (16 Leben pro Treffer). Seine eigene Brut
  schont der Strahl nicht, und Tanks, über die er streicht, bersten. Fällt der
  Fürst, erlischt der Strahl, und die Abriegelung ist aufgehoben.

Kulisse: Brutbehälter mit grüner Nährlösung in der Nordwand, Kadaver und
Roboterarme auf den Seziertischen, blubbernde Kolben, Hologramme über den
Schränken des Rechenzentrums, Teslaspulen auf den Generatoren, Fässer und ein
Warnlicht am Schott, Dampf aus den Gitterrosten – und ein paar Leuchten mit
Wackelkontakt.

**Die Nebelklamm:** Zurück ins Gemäuer – Mauerwerk, Kreuzgänge, Neonfackeln und
Fallgitter wie in Klosterhof, Glutkrypta und Beinhaus, nur liegt das alles
diesmal in einer Felsenklamm und ist die größte Arena des Spiels (128 x 104
Felder): ein verwinkeltes Geflecht aus Höfen, Höhlen, Stollen und Grüften, in
dem Wasser und Glut aufeinandertreffen. In der Mitte liegt der **Altarhof**
mit zwei Kreuzgängen. Von Norden fließt der Bach der Klamm durch das Tor in
den Wassergraben, von Süden die Glutrinne der Esse in den Glutgraben – die
Altarinsel liegt genau dazwischen. In den Ecken des Hofs verbergen sich hinter
Steintüren vier kleine Höfe: der **Brunnenhof** (Türkis), der **Kristallhof**
(Violett), der **Pilzgarten** (Gelbgrün) und der **Feuerhof** (Bernstein);
jeder hat einen zweiten Ausgang nach draußen. Um den Altarhof zieht sich ein
Ring aus acht Bereichen, jeder in seiner eigenen Farbe:

| Bereich | Was dort wartet |
| --- | --- |
| Die Quellklamm (Norden) | hohe, zackige Felswände, Moos, Farn und Leuchtpilze, dazwischen steht immer Nebel. Im Fels sitzt der **Wasserkoloss**: ein steinernes Gesicht, aus dessen Maul die Quelle in den Teich stürzt |
| Tropfsteinhöhle und Mondhof (Nordwesten) | die Höhle ist finster. Dahinter der Mondhof aus bleichem Stein: ein Kreuzgang mit Seelenlaternen, in der Mitte der Teich mit dem Mondstein |
| Kristallgrotte und Runenhof (Nordosten) | Drusen tauchen die Grotte in Violett. Im Runenhof steht ein Kreis aus Menhiren um den großen Kristall |
| Die Nebelgräber (Westen) | ein Friedhof, auf dem der Nebel am dichtesten steht: Grabplatten in Reihen, tote Bäume, Beintürme mit Totenlichtern. In der Mitte das **Mausoleum** – innen finster |
| Die Finstergänge (Osten) | Katakomben aus Gebein: ein Ring, ein Kreuz, in der Mitte die Halle mit dem Sarkophag, in den Vierteln vier Kammern hinter Steintüren. Hier brennt kein Licht außer ein paar Kerzen |
| Pilzhof und Quellgrotte (Südwesten) | Riesenpilze in drei Farben, jeder ein Licht, dazu ein Teich; der Weg dorthin führt durch den Wurzelkeller |
| Die Glutesse (Süden) | eine hohe Halle mit acht Obsidiansäulen. Im Süden liegt der Glutsee unter dem offenen Schlot, darüber der **Glutkoloss**, aus dessen Maul die Glut fällt |
| Glutkammer und Aschehof (Südosten) | ein Hof aus Glutfels und Asche mit Glutsee, Glutfall, Feuerschalen und Gebein |

Sechzehn Fallgitter verbinden die Bereiche; sie wechseln wie im Beinhaus, nur
sind es hier mehr (erst drei, dann fünf, zuletzt sechs zugleich unten).

- **Die Taschenlampe:** In Tropfsteinhöhle, Mausoleum und Finstergängen ist es
  stockfinster. Dort geht die Lampe von selbst an (ein Klicken, unten links
  steht `LAMPE`), und nur was sie streift, ist zu sehen. Es sind drei Köpfe: ein
  Strahler, schmal, sehr hell und gut zwanzig Schritt weit, links davon ein kühles, rechts
  ein warmes Seitenlicht. Jeder hängt an seiner eigenen Feder – beim Drehen
  bleiben sie zurück und schwingen nach, im Gehen pendeln sie, Schübe,
  Landungen und Explosionen reißen sie auseinander, und nach einem harten Stoß
  flackert schon mal eine. Sie brennt, solange man im Finstern bleibt, und wird
  nie leer; zurück im Licht erlischt sie nach einem Augenblick. Unter dem
  Vorzeichen »Finsternis« brennt sie in jeder Arena und überall.
- **Steintüren:** Neunzehn Platten mit einer glühenden Rune versperren Weg,
  Schuss und Blick. Sie fahren von selbst in den Sturz, sobald man näher kommt,
  und fallen wieder zu, wenn niemand mehr davorsteht – allerdings öffnen sie
  sich auch der Brut. Die Farbe der Rune verrät, wohin es geht (Geistergrün:
  ins Finstere). Schemen brauchen keine Tür.
- **Nebel:** In der Klamm, über den Gräbern und im Pilzhof steht er immer. Er
  liegt als Bank am Boden, schluckt die Ferne und gibt jedem Licht einen Hof;
  im Finstern zeichnet sich der Lampenkegel in ihm ab.
- **Die Nebelflut:** Ab der ersten Welle steigt er immer wieder – dazwischen
  liegt etwa eine Minute. Vier Sekunden Vorwarnung (`NEBELFLUT IN 4 - AN DER
  GLUT BLEIBT ES KLAR`, ein Horn), dann kriecht er aus Klamm und Grüften durch
  Tore und Türen, bis er die ganze Arena füllt, und steht dort eine
  Viertelminute, ehe er sich zurückzieht. Nur die Hitze hält ihn fern: an
  Glutgraben, Rinne, Esse und Aschehof bleibt die Sicht frei – dort kämpft es
  sich so lange am besten.
- Wasser bremst, Glut verbrennt (wie in Stufenstadt und Glutkrypta); über Bach
  und Rinne führen Stege, und der Sprung trägt hinüber.
- Hier gibt es mehr Schemen, Irrlichter, Häscher und Blutschwingen – was
  durch Mauern schwebt, fliegt oder springt, kommt in dem Gewinkel am besten
  voran –, und mehr Albe: im Finstern verraten sie nur noch ihre Augen.
- **Der Nebelfürst** ruft statt des Fluchrings die Nebelflut, mit nur zwei
  Sekunden Vorwarnung; steht sie schon, bleibt es beim Ring.

Kulisse: steinerne Wächter mit glimmenden Augen an den Toren, Seerosen und
Schilf an den Teichen, Ranken an den Felswänden, Tropfsteine an den
Höhlendecken, Grabsteine (keiner wie der andere), Kerzen auf den Sarkophagen,
Gerippe und Ketten in den Finstergängen, Käfige und Ambosse in der Esse,
Schwefeldampf über der Glut – und durch den Schlot der Esse sieht man den
Himmel.

**Die Walstatt:** Ein schwarzer Strand bei Nacht (96 x 84 Felder). Das Meer hat sich
zurückgezogen, und was es liegen ließ, haben sich die Tranleute geholt: erst den Leviathan,
dann, wen das Licht des Leuchtturms auf den Strand gelockt hat. Es ist die Arena mit dem
meisten freien Himmel – und genau davor muss man sich hüten.

| Bereich | Was dort wartet |
| --- | --- |
| Der Spülsaum (Süden) | hier geht es los: Gezeitentümpel, in denen Schädel und Mond kopfstehen, Buhnen aus Pfählen, ein Stück Vorschiff der *Heimkehr* |
| Der Leviathan (Mitte) | vom Maul bis zur Fluke 65 Schritt lang und von vorn bis hinten begehbar: zwischen den Kiefern hinein, durch den Bauch – ein Dach aus Haut, zwei Löcher in der Decke, zwei in den Flanken – und unter den Rippen wieder ins Freie |
| Die Salzpfanne | in der Mitte der Altar, ringsum fünf aufgestellte Rippen als Pranger. Wer hier zum Turm hinübersah, steht noch da, aus Salz |
| Die Tranburg (Westen) | das Flensdeck mit zwei Dreiböcken, der Speckschuppen, die Siederei mit fünf Kesseln. Nicht alles, was dort an den Haken hängt, war Wal |
| Die Düne der Namenlosen (Nordwesten) | Kreuze aus Planken, Rudern und Rippen, eine Totenglocke, eine Kapelle, deren Dach ein Rumpf kieloben ist |
| Die Wracks (Osten) | die *Barmherzigkeit* und die *Gottvertrauen*, beide durch ihre Lecks begehbar, und ein Schiff, von dem nur die Spanten stehen |
| Der Turmfels (Nordosten) | zwei Stufen aus Granit, vom Priel umflossen; drei Treppen, das Haus des Wärters, obenauf der Leuchtturm |
| Die Grotte (Südwesten) | hier spült es die Ertrunkenen an; Licht geben nur eine Laterne und die Anemonen |

- **Das Totenlicht:** Der Strahl des Leuchtturms kreist über den Strand, eine Runde in 16
  Sekunden. Was er unter freiem Himmel trifft, überzieht er mit Salz. **Die Brut erstarrt**
  für gut zwei Sekunden – wer hinter dem Strahl herläuft, hat leichtes Spiel mit ihr. Den
  Spieler kostet es 5 Leben, und eine Sekunde lang werden ihm die Beine schwer. Ein Schub
  trägt heil hindurch, unter jedem Dach und in jedem Schatten ist man sicher. Den werfen
  Rümpfe, Mauern, Buhnen und Felsen; Masten und Rippen zeichnen nur Streifen in den Sand,
  dahinter passt keiner.
- **Die Jagd:** Ab der dritten Welle heult immer wieder das Nebelhorn (`DAS TOTENLICHT SUCHT DICH IN 4 - IN DECKUNG`,
  vier Sekunden Vorwarnung). Dann bleibt die Lampe stehen und dreht sich dem Spieler nach,
  sieben bis zehn Sekunden lang. Solange sie ihn hat, brennt es immer wieder. Dicht am Turm läuft man ihr
  davon, weiter draußen hilft nur Deckung; der blinkende Punkt auf dem Radar ist die nächste.
- Zwischen den Wellen glimmt die Lampe nur und tut niemandem etwas.
- Wasser bremst; über den Priel führen drei Stege.
- Hier gibt es mehr Unken, Schemen, Blählinge, Albe und Irrlichter.
- **Der Salzfürst** ruft statt des Fluchrings die Jagd, mit drei Sekunden Vorwarnung; sucht
  die Lampe schon, bleibt es beim Ring. Ihm selbst tut das Licht nichts: er ist schon Salz.

Kulisse: Gehenkte an den Masten, Ertrunkene in Netzen, Harpunen, Anker und Boote (in einem
rudern sie noch), Treibholzbäume, Tang und Dünengras, Laternen auf Pfählen aus Wirbeln,
Segelfetzen im Wind, Elmsfeuer auf allem, was in den Himmel ragt, Raben – und in den Augenhöhlen des
Leviathans brennt Tran.

## Turmsturm (Testmodus)

Ein zweiter Modus neben den Arenen – eine Probe, ob die Engine auch ein anderes Spiel trägt als Wellen in einer
Gruft. Der Zenit-Turm, ein Bürohochhaus bei Nacht, ist von einer bewaffneten Bande besetzt; man kommt im Regen
von der Straße, durch die Drehtüren, und kämpft sich Etage für Etage nach oben. **Jede Etage ist eine Arena mit Anfang und Ende**: wer sie
gesichert hat, fährt weiter. Bisher gibt es das Erdgeschoss mit der Großen Halle und vier Etagen: das
Großraumbüro, die Chefetage, die Verwaltung und das Forum.

Im Titel wählt die Zeile `MODUS` zwischen `ARENEN` und `TURMSTURM` (wird gemerkt); die Karte darüber wählt dann
die Etage, auf der man beginnt. `?modus=turm` startet gleich im Turm (im Erdgeschoss, `&etage=0`), `&etage=4` auf der vierten Etage.

So läuft eine Etage:

- **Ankunft.** Die Aufzugtür fährt auf (im Erdgeschoss steht man auf der Straße vor dem Haus). Auf der Etage stehen
  **Posten** (zwölf im Erdgeschoss, elf auf der ersten Etage, fünfzehn auf der zweiten, je zehn im offenen Teil der
  dritten und vierten). Sie ahnen nichts, bis einer den Spieler sieht (bis 13 Schritt, auch über Möbel hinweg), ihn schießen
  hört (bis 15 Schritt), getroffen wird oder ihn auf gut 4 Schritt bei sich hat. Wer aufschreckt, ruft die
  Kameraden im Umkreis von 8,5 Schritt. Unter der Etagennummer steht `UNENTDECKT` bzw. wie viele Posten noch
  nichts ahnen – man kann sich also aussuchen, wo der Kampf beginnt.
- **Alarm.** Mit dem ersten Posten, der etwas merkt, heißt es `ALARM!`. Von da an rückt **Verstärkung** nach, in
  Schüben, bis das Kontingent der Welle erschöpft ist (die Leiste unter der Etagennummer zeigt, wie viel noch
  aussteht). Sie kommt durch die Treppenhäuser (rotes Warnlicht, nach dem Alarm ein Kreuz auf dem Radar) –
  möglichst nicht durch eines, vor dem man gerade steht (näher als 6,5 Schritt oder mit freier Sicht darauf).
- **Wellen.** Eine Etage hat so viele Wellen, wie ihre Nummer sagt: die erste eine, die vierte
  vier (`ETAGE 4 - WELLE 2/4` oben im Bild); das Erdgeschoss hat drei. Ist eine überstanden, fliegen Herzen heran, und nach sechs Sekunden
  rückt die nächste an – sofort mit Alarm (`VERSTÄRKUNG!`), wenn kein neuer Posten mehr auf der Etage steht.
- **Verriegelte Flügel** (im Erdgeschoss und ab Etage 3). Manche Türen sind Sicherheitstüren mit rotem Licht. Wer davor steht,
  erfährt, was ihnen fehlt. Es gibt fünf Arten: sie öffnen **nach einer Welle**, **nach einer Zahl von
  Abschüssen** (der Zähler steht unter der Etagennummer), **mit einer Schlüsselkarte**, die der Letzte einer
  Welle fallen lässt, **wenn der Strom zurück ist** oder **wenn alle Lichtschalter umgelegt sind** (siehe unten). Karte und passende Tür tragen einen Pfeil und blinken auf dem Radar; die nächste Welle
  beginnt erst, wenn die Karte benutzt ist. Hinter einer Tür, die aufgeht, stehen frische Posten – und aus einem
  Flügel, der noch zu ist, kommt weder Verstärkung noch liegt dort Beute.
- **Lichtschalter** (Erdgeschoss). Nach der zweiten Welle blinken drei Schaltkästen auf dem Radar: grün im
  Wintergarten, rosa im Automatenrestaurant, blau in der Wache. Man steht zweieinhalb Sekunden davor, dann leuchtet
  ein Drittel der Strahlen über dem Sonnentor auf – und drei Mann kommen nachsehen. Brennen alle drei, fährt das Tor
  zur Aufzughalle auf.
- **Stromausfall** (Etage 4). Nach der zweiten Welle erlöschen die Leuchten der ganzen Etage: es bleiben die
  Taschenlampe (sie geht von selbst an), das Licht der Stadt und die Notschilder. Im Technikraum hinter der Küche
  hängt der **Sicherungskasten**. Neun Sekunden muss man davor stehen (`SICHERUNGEN 40% - HALTE DIE STELLUNG`);
  wer weggeht, verliert langsam wieder, was er geschafft hat. Der Lärm lockt sechs Mann an, die einer nach dem
  anderen durch die Treppenhäuser kommen. Dann geht das Licht an – und mit ihm die Türen des Tagungsflügels.
- **Gesichert.** Ist nach der letzten Welle niemand mehr übrig, heißt es `ETAGE GESICHERT`, und vom Depot fliegen Herzen heran. Der
  Aufzug nach oben, bis dahin verriegelt (rotes Licht über der Tür), ist jetzt frei: grünes Licht, ein Pfeil vor
  der Tür, ein blinkender Punkt auf dem Radar. Posten, die bis zuletzt nichts gemerkt haben, kommen nach neun
  Sekunden von selbst (`SIE SUCHEN DICH!`) – suchen muss man niemanden.
- **Aufzug.** Wer einsteigt, hinter dem schließt die Tür; die Kabine fährt, und unterwegs wählt man eine von drei
  **Verstärkungen** (die Segen des Grundspiels). Oben geht die Tür zur nächsten Etage auf: Leben, Lebenslichter,
  Punkte, Magazin und Verstärkungen fahren mit. Nach der obersten Etage: `GESCHAFFT!`.

**Waffe.** Man trägt eine schwere Selbstladepistole, die `ADLER .50`: acht Schuss, wer klickt, schießt so schnell, wie er drückt,
wer die Taste hält, schießt ruhig weiter. Eine Kugel wirft einen Schläger oder Schützen um und geht durch ihn hindurch.
Nach dem achten Schuss bleibt der Schlitten offen, und sie lädt von selbst nach; `R` oder die rechte Maustaste
laden früher nach (schneller, weil noch eine Patrone im Lauf steckt). Das Arsenal der Gruft gibt es hier nicht: keine MG, keine Sonderwaffen, keine Kerne, keine
Entladung und keinen Rausch.

**Die Flinte.** Der erste Brecher, der fällt, lässt sie fallen (`HOL DIR SEINE FLINTE!`): die `KEILER 12`, eine Vorderschaft-Flinte mit
sechs Schuss und vier roten Patronen im Halter am Kasten. Sonst liegt sie im ersten verschlossenen Raum. Sie leuchtet, blinkt auf dem
Radar und bleibt liegen, bis man sie holt; danach trägt man sie bei sich.

- **Wechseln:** `Tab`, `X` oder Mausrad, `1` für die Pistole, `2` für die Flinte und `3` für die Maschinenpistole, am Gamepad
  Stick-Klick, auf dem Handy die Anzeige antippen. Welche man noch dabeihat und wie viel Schuss sie haben, steht klein über den
  Patronen. Ist eine ganz leer, greift man von selbst zu einer anderen.
- **Schuss:** Zwölf Körner in einem breiten Kegel, das reicht aus der Nähe für mehrere auf einmal; auf Entfernung verliert es sich. Wen
  der Druck vor der Mündung erfasst, der taumelt, ob getroffen oder nicht. Die Pistole fällt einen nach dem anderen, die Flinte
  schafft Platz.
- **Durchladen** nach jedem Schuss: Der Vorderschaft läuft zurück, die rote Hülse fliegt heraus.
- **Laden** Patrone für Patrone. Wer dabei abdrückt, schiebt noch die eine hinein und schießt mit dem, was drin ist.

**Die Maschinenpistole.** Der erste Gardist, der fällt, lässt eine von seinen beiden fallen (`HOL DIR SEINE MP!`): die `WESPE 9`,
verchromt, mit goldener Naht und Griffschalen aus Perlmutt. Hat man die Flinte schon, liegt sie auch in verschlossenen Räumen. Beim
ersten Griff wirbelt man sie einmal um den Finger, wie ihr alter Besitzer.

- **Dauerfeuer:** 32 Schuss, gut dreizehn in der Sekunde, solange man die Taste hält. Eine Kugel tut halb so viel wie die der Pistole
  und bleibt im ersten stecken, den sie trifft.
- **Niederhalten:** Wen eine trifft, der kommt einen Augenblick lang nicht zum Zielen. Wer die Garbe über eine Gruppe zieht, hält
  sie alle nieder.
- **Auswandern:** Kurze Feuerstöße sitzen; nach einem Dutzend Schüssen am Stück streut sie weit. Ein kurzes Absetzen genügt.
- **Laden:** Das lange Magazin fällt heraus, das neue kommt mit dem Handballen hinein. War sie leer, reißt man noch den goldenen
  Knopf zurück.

**Zwei Pistolen.** Der nächste Brecher oder Söldner, der fällt, hat eine zweite `ADLER` dabei (`EINE ZWEITE ADLER!`), und auch in
verschlossenen Räumen liegt eine neben der Schachtel, wenn man die Flinte schon hat. Danach hat man in
jeder Hand eine (`DOPPEL-ADLER!`), bis zum Ende der Partie, auch auf den nächsten Etagen:

- Sie schießen im Wechsel, fast doppelt so schnell, dafür streuen sie mehr, vor allem im Dauerfeuer.
- Jede hat ihr eigenes Magazin und lädt für sich. Ist eine leer, schießt die andere weiter. Beide Hände sind voll, also lassen sie
  ihre Magazine fallen, tauchen ab und kommen geladen wieder hoch.
- Im Vorrat ist Platz für 80 statt 56 Patronen. Links und rechts unten stehen die Patronen der einen und der anderen, dazwischen
  der Vorrat, darüber das Leben.
- Die Bande merkt es: Ab der nächsten Welle kommen mehr, und sie kommen dichter.

**Zwei Maschinenpistolen.** Wer zwei Pistolen hat, dem lässt der nächste Gardist auch seine zweite da (`HOL DIR DIE ZWEITE WESPE!`),
oder sie liegt in einem verschlossenen Raum. Die linke Hand lässt die erste los, beide wirbeln einmal um den Finger, und ab jetzt
heißt es `DOPPEL-WESPE!`:

- Sie feuern im Wechsel, zusammen gut zwanzig Schuss in der Sekunde, und die Hülsen fliegen nach beiden Seiten. Dafür stützt keine
  Hand mehr: Schon der erste Schuss streut etwas, und es reißt sie höher.
- **Im Feuern laden:** Wer den Abzug hält und dabei `R` drückt, lädt nur die leerere; die andere hält weiter drauf. Danach leeren sie
  sich nicht mehr zugleich, und die Garbe reißt nicht ab, solange Patronen da sind.
- Im Vorrat ist Platz für 144 statt 96 Patronen.
- Die Bande schickt noch einmal mehr Leute als gegen zwei Pistolen.
- Ist eine Welle geschafft und alles still, wirbeln beide zweimal um den Finger. Wer schießt, unterbricht das.

`&doppel` in der Adresse gibt einem gleich zu Beginn zwei Pistolen, `&flinte` die Flinte, `&mp` die Maschinenpistole, `&mp=2` beide.

**Munition.** Jede Waffe hat ihre eigene. Für die `ADLER .50` hat man zu Beginn 24 Patronen im Vorrat und trägt höchstens 56, dazu
die im Magazin; für die `KEILER 12` höchstens 24, für die `WESPE 9` höchstens 96 (mit zweien mehr, siehe oben). Unten in der Mitte stehen Magazin und Vorrat nebeneinander. Nachschub gibt es

- **von Gegnern:** Wer fällt, dem fliegt oft etwas aus der Hand. Schläger haben vier lose Patronen dabei, Schützen, Gardisten und
  Söldner ein volles Magazin (8), Brecher eine Schachtel (16). Wer die Flinte trägt, findet dazu Schrot: zwei lose Patronen, einen
  Halter (4) oder die grüne Schachtel (8); wer die Maschinenpistole trägt, 9 mm: acht lose, ein langes Magazin (20) oder die blaue
  Schachtel (40). Das ist kein Würfelspiel: Jeder Gefallene bringt etwa so viel ein,
  wie er an Kugeln kostet, und wer knapp ist, findet mehr. Jede Sorte zählt für sich. Nach hundert Sekunden ist es weg, kurz davor blinkt es;
- **vom Depot:** Nach jeder Welle fliegt für jede Waffe eine Schachtel oder ein Magazin heran, wenn man es brauchen kann;
- **in verschlossenen Räumen**, neben den Herzen (dort liegt auch eine Waffe, siehe oben).

Auf dem Radar sind Funde messingfarben. Mit acht Schuss oder weniger zeigt es auch einen, der weit weg liegt.
Ist alles verschossen, klickt der Abzug nur noch, und wer jemanden dicht vor sich hat, **schlägt mit ihr zu** (Pistole und
Maschinenpistole machen 3 Schaden, die Flinte 5; alles macht benommen, und niemand hört es). Liegt nirgends mehr etwas, steht am Depot eine Schachtel bereit (`MUNITION AM DEPOT!`).

Die Bande – Menschen statt Brut, mit Schusswaffen statt Zaubern:

| Gegner | Leben | Verhalten |
| --- | --- | --- |
| Schläger | 4 | rennt heran und schlägt mit dem Baseballschläger zu, mal von oben, mal von der Seite (9 Schaden) |
| Schütze | 5 | hält Abstand: rückt ab 9,5 Schritt auf, weicht unter 3,6 zurück, geht dazwischen seitwärts. Er legt an – ein roter Laser zeigt, wohin; den ersten Teil des Zielens folgt er dem Spieler, dann rastet er ein – und gibt einen Feuerstoß von drei Kugeln ab (je 8 Schaden), der nur träge nachwandert. Wer in Bewegung bleibt oder aus der Linie tritt, wird verfehlt |
| Söldner | 14 | geht stur auf einen zu, nicht schnell, aber ohne auszuweichen; ab 7,6 Schritt mit der Flinte an der Schulter und langsamer. Bis 6,4 Schritt legt er knapp eine Sekunde an (man hört ihn die Hähne spannen, an der Mündung glimmt es) und feuert **beide Läufe auf einmal**: zehn Schrote im Fächer, einer davon genügt für 34 Schaden aus der Nähe und 18 auf Reichweite. Danach **steht er rund zwei Sekunden still und lädt nach** – das ist der Augenblick für den Gegenangriff. Wer ihm auf die Pelle rückt, bekommt den Stiefel (10) und fliegt zurück. Solange seine Weste hält (bis zur Hälfte des Lebens), kommt von Kugeln nur die Hälfte durch; Explosionen kümmert sie nicht |
| Gardist | 7 | rennt heran, bis er freie Sicht hat, und tänzelt dann seitwärts um einen herum. Er legt eine halbe Sekunde an und feuert **aus zwei Uzis eine Garbe von 18 Kugeln** (je 7 Schaden), ohne stehen zu bleiben. Sie setzt neben dem Spieler an und wandert ihm nach: wer weiterläuft, ist ihr voraus, wer stehen bleibt, bekommt sie ab. Schießt man auf ihn oder kommt ihm zu nah, **rollt er sich zur Seite ab** – danach fast drei Sekunden lang nicht wieder. Nach jeder Garbe steht er anderthalb Sekunden und lädt nach |
| Brecher | 30 | gepanzert und langsam. Bis 7,5 Schritt feuert er die Schrotflinte ab (fünf Schrote zu je 12 im Fächer, danach lädt er durch); wer ihm zu nahe kommt, bekommt den Kolben (16) |

Ihre Kugeln sind Geschosse wie alle anderen: man sieht die Leuchtspur kommen und kann ausweichen. **Niedrige
Möbel halten keine Kugel auf** – Schreibtische, Tresen, Sofas, Kisten, weder die eigenen noch die der Bande;
**hohe sind Deckung**: Stellwände, Schränke, Kopierer, Automaten und die Säulen.

Alle fünf sind voll durchanimiert, und man sieht sie aus acht Richtungen – also auch von hinten. Der Schritt folgt dem
Weg, den einer zurücklegt: kein Fuß rutscht. Wer Posten steht, geht Streife und sieht sich um. Was sie tragen und tun:

- **Schläger** (`?zoo=schlaeger`): Kapuzenpulli, Sturmhaube mit aufgemalten Zähnen, Lederweste mit dem Doppelwinkel der
  Bande auf dem Rücken, bandagierte Fäuste, zerrissene Jeans, rot-weiße Turnschuhe, Baseballschläger mit Nägeln. Er
  stürmt mit erhobenem Schläger heran und schlägt abwechselnd von oben und von der Seite; ein gerasterter Schweif zeigt
  den Bogen. Tode: es reißt ihm die Beine weg, er dreht sich um sich selbst, eine Explosion überschlägt ihn – und wen es
  im vollen Lauf trifft, der schlägt lang hin und rutscht dem Spieler noch entgegen.
- **Schütze** (`?zoo=schuetze`): Mütze, Nachtsichtgerät, rotes Halstuch, Weste mit Magazinen, Funkgerät, Rucksack,
  Knieschoner, Maschinenpistole. Er weicht seitwärts und rückwärts aus, ohne den Blick vom Spieler zu nehmen, legt in vier
  Bildern an, feuert mit Rückstoß, Hülsen und Mündungslicht auf der eigenen Kleidung und stirbt auf vier Arten.
- **Söldner** (`?zoo=soeldner`): langer Staubmantel aus Leder, dessen Schöße bei jedem Schritt schwingen und beim
  Schuss auffliegen, breitkrempiger Hut mit zwei Patronen im Band, Augenklappe, grauer Bart, glimmende Zigarre, unter
  dem Mantel eine Plattenweste, an der Schulter Stahl, an den Stiefeln Sporen (man hört sie, bevor man ihn sieht). Nach
  dem Schuss klappt er die Doppelflinte auf, zwei rauchende Hülsen springen über die Schulter, zwei neue Patronen kommen
  vom Gürtel in die Läufe, und sie schnappt zu. **Bricht die Weste, fliegt ihm der Hut vom Kopf** und bleibt liegen; er
  kommt barhäuptig weiter, mit Loch in der Platte und Einschüssen im Mantel. Tode: auf ein Knie, auf die Flinte gestützt,
  ein letzter Blick, dann rutscht er daran ab; rücklings auf den Mantel; herumgerissen; oder von einer Explosion überschlagen.
- **Gardist** (`?zoo=gardist`): ein Möchtegern-Soldat in Paradeuniform. Weinrotes Barett mit goldenem Abzeichen,
  Pilotenbrille, gewichster Schnurrbart, blauer Rock mit Silberknöpfen, Schulterstücken und Fangschnur, eine Reihe Orden
  zu viel, weiße Handschuhe, rote Biese, Lackstiefel, Frackschöße mit rotem Futter – und zwei verchromte Uzis mit
  Perlmuttgriff. Auf Posten schreitet er mit den Händen auf dem Rücken auf und ab und salutiert, obwohl keiner da ist. Im Kampf setzt er die
  Füße über Kreuz, breitet die Arme aus, bevor er anlegt, feuert abwechselnd rechts und links und rollt sich über die
  Schulter ab. Zum Nachladen lässt er die Magazine fallen, rammt die Waffen auf die neuen am Gürtel und wirbelt sie um den
  Finger. Tode: **er steht noch einmal stramm, salutiert und kippt um wie ein Baum**; er stürzt rücklings und feuert dabei
  in die Decke; es reißt ihn herum; oder eine Explosion überschlägt ihn.
- **Brecher** (`?zoo=brecher`): Stahlplatten von Kopf bis Fuß, Schweißerhelm mit glühendem Sehschlitz, Atemmaske mit
  Filtern und Schläuchen, ein Gurt roter Schrotpatronen, auf dem Rücken Vorschlaghammer und Sprengladungen. Er stapft
  (man hört ihn kommen), legt an, wird vom Rückstoß herumgerissen und lädt durch, dass die Patrone fliegt; aus der Nähe
  rammt er den Kolben. Unter Kugeln zuckt er kaum, es springen Funken. **Ist die Hälfte seines Lebens weg, sieht man es:**
  das Visier ist halb herausgebrochen, dahinter ein Auge, in den Platten sind Löcher. Tode: auf die Knie, ein Augenblick,
  dann vornüber; rückwärts taumelnd auf sein Werkzeug; oder von einer Explosion umgeworfen.

Welchen Tod einer stirbt, hängt davon ab, was ihn traf, von wo, und was er gerade tat. Tote bleiben 22 Sekunden liegen;
sind es mehr als 24, verblassen die ältesten früher.

Gezeichnet sind sie nicht von Hand, sondern als Gliederpuppen (`src/art/puppe.ts`, Skelett und Haltungen: `figur.ts`):
Posen aus Gelenken, in groben Pixeln schattiert, mit Umriss und Schlagschatten. Das ergibt rund 3000 Bilder, jedes in zwei
Größen. Eins entsteht erst, wenn man es zum ersten Mal sieht (rund 1 ms), und kommt in den freien Teil des Atlas
(`Renderer.addSprite`; beim ersten Mal verdoppelt der seine Höhe) – der Start wird nicht langsamer, und das Grundspiel
merkt davon nichts. **Wie man die nächste Figur baut, steht Schritt für Schritt in
[`docs/gegner-bauen.md`](docs/gegner-bauen.md)**; `npm run figur` ist die Werkstatt dazu (Vorlage, Bilderbögen, GIFs, Szenen
aus dem Spiel, Prüfung). Wie viel Detail ein Gegner mindestens haben muss, steht in
[`.claude/rules/gegner-qualitaet.md`](.claude/rules/gegner-qualitaet.md); Claude Code lädt die Datei von selbst, sobald es an Figuren arbeitet.

Auch die Waffen und die Hände des Spielers sind gebaut, nicht gemalt (`src/art/waffen/`): Flächen und ein Handskelett, in
denselben groben Pixeln. Wie man die nächste Waffe baut, steht in **[`docs/waffen-bauen.md`](docs/waffen-bauen.md)**;
`npm run waffe` ist die Werkstatt dazu.

Statt des Altars hat jede Etage ein **Depot** (ein Stapel Kisten; ab Etage 3 zieht es mit jeder Welle in den
Flügel um, der gerade aufgegangen ist): von dort kommen nach jeder Welle die Herzen. Was es im Turm sonst
nicht gibt: Seelenschale und Altarsegen, Pakte, Vorzeichen, Male, Rotten, Langfinger, Brutpforten und den Fürsten.
Bestwert und Sieg merkt sich das Spiel je Schwierigkeitsgrad, getrennt von den Arenen; freigeschaltet wird im
Turm nichts.

Die Etagen:

- **Erdgeschoss, Große Halle** (Art déco: schwarzer Marmor, Messing, Glas; das größte Geschoss, 64 × 79): Man steht im
  Regen auf der Straße, zwischen Taxi, Lieferwagen und Leuchtreklamen, vor sich das Vordach des Zenit-Turms. Durch die
  Drehtüren kommt man in die Vorhalle und auf eine Empore; von dort führt die Freitreppe zwei Einheiten hinab in die
  Halle, sechseinhalb Einheiten hoch. **Welle 1:** Säulen mit Strahlern, Lichtbrunnen in wandernden Farben, zwei Kioske
  (Presse, Tabak), Warteinseln, in der Mitte die Auskunft mit der Uhr und darüber eine Planetenuhr, die sich dreht;
  im Westen Garderobe und Fernsprecher, dahinter der Wintergarten mit Becken, Kois und Palmen. **Welle 2:** der
  Ostflügel mit Automatenrestaurant, Wartesaal und Wache. **Welle 3** (Lichtschalter): die Aufzughalle hinter dem
  Sonnentor, mit ziselierten Aufzugtüren und einem Schacht, der offen steht. Links und rechts des Tors fahren zwei
  gläserne Aufzüge auf und ab. Nach vierzehn Abschüssen öffnet der Blumenladen an der Empore (zwei
  Herzen, eine Schachtel Munition).

  Die Höhen: Straße, Empore und Wache liegen auf 2, die Aufzughalle auf 1, alles andere auf 0.

- **Etage 1, Großraumbüro** (kühles Licht, Teppich): im Norden die Halle mit Schreibtischreihen und Stellwänden,
  im Süden die Empfangshalle aus Marmor mit dem Depot, dazwischen der Kern mit Aufzügen und Treppenhäusern, links
  und rechts davon Einzelbüros, Teeküche und Kopierraum. Man kommt an der Südseite des Kerns an, der Aufzug nach
  oben liegt an seiner Nordseite – der Weg führt einmal um den Kern herum.
- **Etage 2, Chefetage** (warmes Licht, Holz, Marmor, Parkett): im Norden die Galerie zwischen zwei Eckbüros, rund
  um den Kern ein Marmorgang, im Westen zwei Büros, im Osten Besprechungszimmer und Archiv, im Süden der
  Sitzungssaal mit dem langen Tisch und dem Depot, flankiert von Bibliothek und Bar. Mehr Posten, mehr
  Verstärkung, mehr Brecher. Man kommt dort an, wo der Aufzug der ersten Etage abgefahren ist; weiter nach oben
  geht es im Sitzungssaal.

- **Etage 3, Verwaltung** (ein amerikanisches Büro der späten Achtziger): Tapete in Mandel über Eiche, Teppich in
  Altrosa, beige Terminals, Stellwände, Lamellen vor den Fenstern. Rund um den Kern liegen drei Flügel, die man
  nacheinander aufschließt. **Welle 1:** Empfang mit einem Baum unter der Lichtdecke, Großraumbüro als Irrgarten
  aus Stellwänden, Personalbüro, Pausenraum, Poststelle. **Welle 2:** die Buchhaltung im Osten – Sekretariat,
  Rechenzentrum mit Bandlaufwerken, Kopierraum, zwei Büros, Sitzungszimmer, Archiv. **Welle 3** (Schlüsselkarte):
  der Lichthof, drei Einheiten hoch unter einem Glasdach, mit Bäumen und Palmen, dazu die Direktion; dort fährt
  auch der Aufzug ab. Nach vierzehn Abschüssen öffnet außerdem der Sicherheitsraum hinter dem Personalbüro: darin
  liegen zwei Herzen und eine Schachtel Munition.

  Die **Deckenhöhe** wechselt mit jedem Raum: 1,25 im Flur, 1,5 im Büro, 2 im Großraum und am Empfang, 3 im
  Lichthof und unter der Lichtdecke. Die Bürotüren sind aus Holz oder Glas und schwingen auf. Durch die
  Innenfenster (Brüstung, darüber eine Scheibe) sieht man – und schießt man – in beide Richtungen.

- **Etage 4, Forum** (das Geschoss für Besucher): Aus dem Aufzug tritt man in einen niedrigen Vorraum und von dort
  unter ein Glasdach, vier Einheiten hoch. **Welle 1:** die Lobby aus rosa Granit und Messing mit Wasserbecken,
  Wasserfall, Palmeninsel, Kronleuchter und Empfang; dazu die Waschräume für Damen und Herren – weiße Kacheln,
  Spiegel, Kabinen (manche besetzt), Urinale – und die Umkleide mit Duschen. **Welle 2:** die Cafeteria mit Ausgabe,
  Durchreiche und Küche, dahinter der Technikraum. **Welle 3** (Strom): der Tagungsflügel mit Foyer, zwei
  Sitzungszimmern, Seminarraum und dem Aufenthaltsraum – Bar, Billard, Spielautomaten, Aquarium, Jukebox.
  **Welle 4** (Schlüsselkarte): der Präsentationssaal mit ansteigenden Reihen, Bühne, Leinwand und laufendem
  Projektor, dazu Regie und Hinterbühne; dort fährt der Aufzug ab. Nach zweiundzwanzig Abschüssen öffnet der
  Kühlraum neben der Küche (zwei Herzen, eine Schachtel Munition).

  Hier ist der Boden nicht überall eben: Die Bühne liegt einen halben Schritt hoch, die Ränge steigen in Vierteln
  auf 1,25 an. Hinauf kommt man vorn und über die Treppe in der Mitte, hinunter überall.

Abstimmung (Zeitraffer, nur grob gemessen; das Erdgeschoss kam später dazu und ist nur mit einzelnen Läufen geprüft):
Der Bot schafft die ersten drei Etagen als Templer in jeder von 12 Partien,
in knapp vier Minuten. Als mäßiger Schütze (`&turn=1.2&noise=0.45`) schafft er sie als Pilger in 17 von 18 Partien
(knapp sechs Minuten, im Mittel 238 Schaden eingesteckt); beginnt er gleich auf Etage 3, sind es 10 von 12.
Etage 4 für sich allein: 8 von 8, als Templer in knapp drei Minuten, als mäßiger Pilger in gut vier (dabei rund 420
Schaden eingesteckt).

**Was die Probe gezeigt hat.** Die Engine trägt das andere Spiel: Renderer, Licht, Kacheln und Sprites,
Kollision und Wegfindung, Geschosse, Waffen, Kerne, Segen und der Zeitraffer laufen, wie sie sind. Anzufassen
waren nur die Stellen, an denen „endlose Wellen in einer Arena“ fest verdrahtet war:

- **Regie.** Eine Etage hat für den `Director` eine feste Zahl von Wellen (`FloorDef.waves`), jede mit eigenem
  Umfang (`plan`), eigener Besetzung (`cast`) und Posten, die nicht zum Nachschub zählen; was nach einer Welle
  geschieht, entscheidet `Tower.waveDone()` – nach der letzten `Tower.secure()`.
- **Mehrere Karten in einer Partie.** Bisher war eine Partie eine Arena. Der Wechsel der Etage baut eine neue
  `Game` und übernimmt, was der Spieler mitnimmt (`Game.inherit()`); die App lädt dazu Kacheln und Klang der
  neuen Karte (`App.climb()`).
- **Gegner mit Schusswaffen und Wachposten** (`ai/gang.ts`): ein Zustand „Posten“ vor der Jagd, Zielen mit
  Vorwarnung, Kugeln als neue Geschossart.
- **Türen**: verriegelbar (`Arena.lockDoor()` – eine verriegelte Tür zählt für Wege, Beute und Verstärkung als
  Wand) und als Schiebetür (`ArenaDef.doorSlide`) oder Flügeltür (`ArenaDef.doorLook`) gezeichnet.
- **Kacheln**: Alle Arenen und Etagen zusammen brauchen gut tausend; in die Textur der Grafikkarte kommen mit jeder
  Karte nur noch die, die sie benutzt (`Renderer.setLevel()`). Kacheln, die am Stromnetz hängen (`MAINS` in
  `tiles/index.ts`), tragen ein eigenes Leuchten und gehen mit ihm aus.
- **Innenräume**: Möbel unter einer Decke brauchten eine Angabe, wie hoch die Decke über ihnen hängt
  (`CellType.roofY`), sobald ein Möbel keinen freien Nachbarn hat (der lange Tisch im Sitzungssaal). Dieselbe
  Angabe setzt die Stürze, wo eine hohe Decke über einem Möbel an eine niedrige stößt – und mit `lintel` das
  Gesims über einer Brüstung, die in einer Arkade steht.
- **Festes Licht** (`bake.ts`): Das Erdgeschoss hat weit über hundert Lampen, die immer gleich brennen. Sie werden beim
  Laden einmal mit Schatten in ein grobes 3D-Raster gerechnet (`ArenaDef.fixed`), das der Shader als Textur liest; in
  die Liste der bewegten Lichter kommt nur, was sich regt (Brunnen, Aufzüge, Planeten, Blinklichter).
- **Spiegelnde Böden** (`ArenaDef.mirrors`): Wo der Boden poliert oder nass ist, zeichnet der Renderer die Karte ein
  zweites Mal, an der Bodenhöhe gespiegelt; welche Kachel wie stark spiegelt, steht in `GLOSS` (`tiles/index.ts`).
  Karten ohne Spiegel zeichnen wie zuvor. Klosterhof, Glutkrypta und Beinhaus nutzen das im Freien (siehe [Technik](#technik)).
- **Bot**: In den Arenen kommt jeder Gegner von selbst zu ihm. Im Turm muss er Posten suchen und am Ende zum
  Aufzug gehen – dafür folgt er dem Wegfeld der Karte (`bot.ts`), und der Zeitraffer hängt die Etagen aneinander
  (`dev/sim.ts`).

Was noch nach Gruft klingt, weil es unverändert übernommen ist: die Namen der Segen und Kerne, die Titel der
Schwierigkeitsgrade, die Musik.

Eine neue Etage ist eine Datei in `src/game/tower/` (Vorbild: `etage1.ts`) und ein Eintrag in `FLOORS`
(`tower/index.ts`). Den Grundriss setzt man aus Rechtecken zusammen (`FloorPlan` in `tower/kit.ts`, für die
Große Halle erweitert als `HallPlan` in `tower/halle.ts`: `box()` für
Räume und Wände, `roof()` für Deckenhöhen, `raise()` für höher liegende Böden, `put()`, `stamp()`, `desk()`, `plant()`, `bed()` für Möbel und Beete,
`door()`, `leaf()` und `pane()` für Türen und Innenfenster, `lamp()` und `grid()` für Leuchten); dazu kommt
`tower` (`FloorDef`): Nummer, die Wellen mit Umfang und Besetzung, die Posten, die Treppenhäuser, die Kabinen der
beiden Aufzüge und, wenn es welche gibt, die verriegelten Flügel (`locks`: Türen, Bedingung `wave`, `kills`, `card`,
`fuse` oder `levers`, die Posten dahinter). `checkFloor()` meldet beim Laden, wenn Start, Posten, Treppenhaus, Aufzug, Schloss
oder Depot nicht dort liegen, wo sie sollen. Zum Ansehen eines Raums: `&zoo=leer&at=x,z,Grad`, dazu
`&tueren=auf` für die verriegelten Flügel. Die Kacheln stehen in `src/art/tiles/turm.ts`, `verwaltung.ts`,
`forum.ts` und `erdgeschoss.ts`, die Sprites (Türen, Requisiten) in den gleichnamigen Dateien unter `src/art/`. Sie werden im Sprite-Atlas hinter alle übrigen gepackt
(ein eigener Satz in `buildAtlas()`), damit kein Sprite des Grundspiels seinen Platz wechselt.

## Entwickeln

```bash
npm install
npm run dev      # Dev-Server
npm run build    # Typprüfung + Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
npm run smoke    # Rauchtest: alle Arenen im Zeitraffer und im Bild, gegen eine Grundlinie
npm run balance  # Balance: der Autopilot spielt in jeder Arena viele Partien im Zeitraffer
npm run kampfzeit # Stärke der Waffe im Klosterhof: Zeit je Welle, Schaden und Schuss je Sekunde, Dauer der Fürstenkämpfe
npm run figur    # Werkstatt für gezeichnete Gegner: anlegen, ansehen, filmen, prüfen (docs/gegner-bauen.md)
npm run waffe    # Werkstatt für Waffen in der Hand: ansehen, filmen (docs/waffen-bauen.md)
```

Der Rauchtest braucht Playwright mit Chromium (`npm i -D playwright && npx playwright
install chromium`). Zufall und Uhr sind dabei festgelegt; was er prüft und wie man die
Grundlinie nach einer gewollten Änderung neu schreibt, steht in `scripts/smoke.mjs`.
Für Umbauten gibt es dazu den Differenzlauf (siehe unten).

Ob eine Änderung am Spiel gut ist, sagt der Rauchtest nicht – nach fast jeder weicht er ab. Dafür ist die
**Balance-Messung** da: sie nennt je Arena, wie lange der Bot lebt, wie viele Wellen er schafft, wie oft er sie bezwingt, wie oft er vor dem Ende der achten stirbt und
woran er Leben verliert. `npm run balance -- beinhaus --n=100 --gegen=<commit>` spielt 100 Partien auf dem
Arbeitsstand und auf dem alten und nennt den Unterschied samt Unsicherheit. Weitere Schalter (starker Schütze,
nur ein Kern …) stehen im Kopf von `scripts/balance.mjs`. Rund 100 Partien dauern auf vier Kernen knapp zwei Minuten.
Wie stark die Waffe selbst ist, sagt `npm run kampfzeit`: das Relikt gegen das alte Arsenal, oder mit `-- blast:3 blast:4` ein Kern auf
festgehaltener Stufe. `-- stand` nennt Schuss und Schaden je Sekunde jeder Stufe auf ein einzelnes Ziel, an ihrem Anfang und kurz vor der nächsten.

Deploy auf Vercel: Repo importieren, fertig – `vercel.json` setzt Vite als
Framework und `dist` als Ausgabeordner.

### Zwei Spiele, ein Kern

Arenen und Turmsturm laufen auf demselben Kern: Welt, Bewegung, Schaden, Gegner, Licht, Klang, Menüs. Worin sie sich
unterscheiden, steht an zwei Stellen, je Spiel eine Datei:

| | gemeinsam | Arenen | Turm |
|---|---|---|---|
| **Regeln**: Wellen, Beute, Waffen, Ort der Gaben | `game/rules/rules.ts` (`Rules`, erreichbar als `game.rules`) | `game/rules/arena.ts` | `game/rules/tower.ts` |
| **Gesicht**: Titel, Texte, Anzeigen, Radar, Waffen im Bild | `hud/face.ts` (`Face`, erreichbar als `ui.face`) | `hud/arena.ts` | `hud/tower.ts` |

**Der Kern fragt nie, welches Spiel gerade läuft**, sondern seine Regeln: nicht „bin ich im Turm? dann das Depot, sonst der
Altar“, sondern `game.rules.altar`. Welches Regelwerk gilt, entscheidet allein `rulesFor()` in `game/rules/index.ts` nach
der Karte (hat sie `tower`, ist es der Turm), welches Gesicht, `app/ui.ts`. Was nur ein Spiel hat, hält dessen Regelwerk
selbst: die Arenen Seelenschale, Rufserie und Vorzeichen, der Turm Alarm, Schlösser und Aufzug (`way`, die Klasse in
`mechanics/tower.ts`). Wer von außen daran muss, etwa Anzeige oder Testschalter, holt es mit `arenaOf(game)` bzw. `towerOf(game)`.

Wohin mit etwas Neuem:

- **Beute des Turms**: eine zweite Klasse neben `rules/loot.ts`; `TowerRules.reward()` ruft dann sie statt `loot.falls()`.
- **Waffen**: eigene Klassen in `weapons/` wie `pistol.ts`, zusammengefasst in `weapons/arsenal.ts`. Nur der Turm hat eines
  (`game.rules.arsenal`, sonst `null`); die Anzeige dazu ist `hud/belt.ts`. Im Klosterhof trägt man das Relikt (`game.rules.relic`,
  `weapons/relic.ts`, `hud/relic.ts`), in den übrigen Arenen noch das alte Arsenal (`Game.arsenal()`, `hud/arsenal.ts`).
- **Klänge des Turms**: eine Datei je Sache in `klang/`; gespielt werden sie mit `sfx.play(klang)`, ohne `audio.ts` anzufassen.
- **Ohne die Gruft**: Rausch und Entladung hängen an `Rules.rage`, Kerne an `Rules.cores`; im Turm sind beide `false`.
- **Etwas, das beide Spiele verschieden machen**, bekommt einen Namen in `Rules` bzw. `Face` und dort eine Vorgabe.

Faustregel für die Größe: Neues kommt in eigene Dateien, und wächst eine über rund 1000 Zeilen, wird sie geteilt, bevor
sie weiter wächst (Karten, Kacheln und Sprites ausgenommen). Darüber liegen noch `audio.ts`, `game/arena.ts`, `game/game.ts`,
`gfx/renderer.ts` und `hud.ts`; dort nichts mehr anbauen, was auch daneben stehen kann (Klänge des Turms also in `klang/`).

### Umbauen

Wer Code umzieht, ohne das Spiel zu ändern, hat zwei Netze:

- **Rauchtest** (`npm run smoke`): 54 Fälle (zehn davon für den Turmsturm), die Partien als Zahlen, dazu Bilder. Weicht er nach einem
  reinen Umbau ab, ist der Umbau falsch – die Grundlinie schreibt man nur nach einer gewollten Änderung
  am Spiel neu. Bilder vergleicht er nur auf dem Rechner, von dem die Grundlinie stammt („anderer Rechner“:
  dann zählen die Spielstände). Er nimmt auch Namen von Fällen (`npm run smoke -- sim-gruft bild-gruft`).
- **Differenzlauf** (`node scripts/diff-lauf.mjs <szenario.mjs> <alter Stand>`): spielt ein Szenario auf
  einem alten Git-Stand und auf dem Arbeitsstand und vergleicht jede Messung: Spielstand, Zufallsfolge,
  Töne, jeden Zeichenaufruf und jedes Licht, was im Speicher landet und was die Touch-Ebene bekommt. Die
  Szenarien liegen in `scripts/szenarien/`: je Arena-Mechanik und je Gegner eines, dazu die Waffen, das
  Zeichnen, die Menüs mit Tasten, Klicks und Berührungen (`menues`), jede Etage des Turms (`turm`), der Autopilot (`bot`) und die Schalter
  der Adresse (`pruefhilfen`). Aufbau und Schalter stehen im Kopf der Datei. Alle auf einmal (derweil nichts
  in `src/` und `scripts/` ändern, der Arbeitsstand wird live ausgeliefert):

  ```bash
  ls scripts/szenarien/*.mjs | xargs -P 4 -I{} node scripts/diff-lauf.mjs {} <alter Stand> --seiten=1
  ```

  Jeder Lauf endet mit `n/m gleich – <szenario>`; fehlt die Zeile, ist er abgebrochen („Target crashed“:
  der Speicher war voll; `brut.mjs` darum ohne `--abdeckung` fahren).

Worüber man stolpert:

1. **Reihenfolge des Zufalls.** Code verschieben ist harmlos, ihn in anderer Reihenfolge ausführen nicht:
   jeder `Math.random`-Aufruf mehr, weniger oder früher ändert die ganze Partie danach. Darum entstehen
   beim Start auch zwei Partien nacheinander (`App`).
2. **Zufall beim Laden.** `mechanics/storm.ts`, `snow.ts` und `hell.ts` würfeln Regen, Flocken und Funken
   schon beim Laden, in dieser Reihenfolge. `game.ts` importiert sie als letzte Mechaniken und vor KI,
   Waffen und `draw/`; `main.ts` importiert `game.ts` vor allem aus `app/`, `dev/` und `hud.ts`. Das muss
   so bleiben, und kein anderes Modul darf beim Laden würfeln.
3. **Reihenfolge der Lichter.** Sie werden nach Wichtigkeit gesammelt, und das Limit schneidet hinten ab.
   Wer Lichter an anderer Stelle einsammelt, ändert Bilder.
4. **Grün heißt nicht abgedeckt.** `npm run smoke -- --abdeckung` schreibt nach `smoke-out/abdeckung.txt`,
   welche Zeilen in keinem Fall liefen; der Differenzlauf ergänzt den Bericht mit demselben Schalter. Für
   Zweige, die dort stehen, erst ein Szenario schreiben, dann umziehen.
5. **„gleich“ heißt nur, dass beide Stände dasselbe tun** – auch wenn das Szenario an seinem Zweck
   vorbeiläuft. Neue Szenarien einmal mit `--zeigen` ansehen und die Gegenprobe machen: einen Wert ändern
   oder zwei Schritte vertauschen, der Lauf muss ANDERS melden.
6. **Umbenannte Felder** in den Szenarien vorn ergänzen, die alten stehen lassen (`'flood.phase|floodPhase'`),
   dann laufen sie gegen alte wie neue Stände. Gibt es einen Pfad in `watch` nicht, steht auf beiden Seiten
   `undefined`, und die Messung sagt nichts.
7. **Alte Rümpfe gegen neue vergleichen** (aus git, mit den Umbenennungen, per Skript): das findet auch, was
   kein Lauf erreicht. `tsc --noUnusedLocals` meldet vier bekannte Stellen (`audio.ts`, `art/labor.ts`,
   `mechanics/hell.ts`, `ai/toad.ts`); mehr heißt, dass beim Umzug etwas übrig geblieben ist.

Das Muster im Code: Was eigenen Stand hat, ist eine Klasse und bekommt den Besitzer übergeben (`new Flood(game)`,
`new ChoiceMenu(app)`), der Rest ist eine Funktion `f(app, …)` bzw. `f(g, …)`. Zugegriffen wird direkt auf die
Instanz (`game.flood.level`, `app.settings.visor`), ohne Weiterleitungen.

## Technik

- TypeScript + Vite, keine Laufzeit-Abhängigkeiten, keine Asset-Dateien.
- Eigener WebGL2-Renderer: Szene in 240 Zeilen Höhe, dann Bloom und
  CRT-Shader (Wölbung, Scanlines, Lochmaske, Farbsäume, Vignette).
- Beleuchtung pro Textur-Texel mit bis zu 64 Punktlichtern, gestuft und
  gedithert – dadurch bleibt alles „pixelig“. In weitläufigen Arenen blenden
  ferne Fackeln mit dem Abstand aus.
- Spiegel: Ein Boden spiegelt je Texel. Trägt eines das Alpha `POLISHED` (Marmor) oder `WET` (Wasser, spiegelt
  stärker und auch von oben; beide in `art/tiles/ids.ts`), ist der Boden dort durch ein Raster durchbrochen, und darunter
  liegt die auf den Kopf gestellte Welt. So kann eine Pfütze mitten in einer Kachel enden. Mit `MirrorDef.sky` steht
  auch der Himmel darin, samt Mond und Polarlicht. Ein Vordurchgang legt zuerst nur die Tiefen beider Welten
  fest, danach rechnet der teure Shader jeden Bildpunkt einmal. Es gilt immer nur ein Spiegel: der, in
  dessen Rechteck die Kamera steht.
- Sämtliche Grafiken (Monster, Waffen, Texturen, Schrift) entstehen beim Start
  aus Code (`src/art`), der Sound aus der WebAudio-API (`src/audio.ts`).
- **Was man am eigenen Leib spürt** (`src/game/feel.ts`, nur in den Arenen: `Rules.feel`): Ein Treffer stößt den Kopf von
  der Seite weg, aus der er kam, und er federt in drei Zehntelsekunden zurück – bei 12 Schaden hebt oder neigt sich das Bild um
  5 bis 6 der 240 Zeilen, nie um mehr als 10 (`PITCH_MAX`). Waffen schlagen je nach Gewicht zurück, ein Rammstoß reißt nach
  vorn, nahe Explosionen drücken das Bild kurz nach außen und wirbeln Staub auf. Alle übrigen Erschütterungen setzen wie
  bisher `game.shake`; das Beben folgt diesem Wert. Der Blick hebt und neigt sich nur, er dreht sich nie: Schüsse gehen
  immer dorthin, wo das Fadenkreuz steht, und die Anzeigen bleiben ruhig. Der rote Rand leuchtet dort am stärksten, wo der
  Schlag herkam. Unter 30 % Leben (`LOW_HP`) schlägt er dunkelrot im Takt des Herzens, die Farben werden blass, und man hört
  es klopfen – je weniger Leben, desto schneller. Nichts davon greift in die Partie ein: Es rechnet in der Zeit des Bildes
  und würfelt mit eigenem Zufall, der Zeitraffer spielt darum Zahl für Zahl dasselbe.
- **Was das Spiel sagt** (`src/game/notes.ts`): Wer etwas zu melden hat, ruft `g.notes` und wählt damit den Platz: `stage` (Bühne),
  `shout` (Fadenkreuz), `tick` (Ticker), `hint` (Karte), `level`, `award`. Was wann dran ist, entscheidet nur diese Klasse. Auf der
  Bühne warten Titel aufeinander; Beiläufiges (`slight`: Multikills, Blutrausch) räumt sie sofort und weicht in den Ticker aus, wenn
  sie besetzt ist. Die Zeiten laufen in der Zeit der Partie, auf die nichts davon zurückwirkt. Gezeichnet wird in `src/hud/notes.ts`.
  - *Die Lettern* (`src/art/lettering.ts`) sind aus Balken, Stämmen und Schrägen gebaut, 20 Pixel hoch, in drei Lagen: Kante,
    Gesicht, Glanz. Sie stecken in den Lücken des Atlas. Fehlt eine Letter oder ist ein Wort zu breit, steht es in der gewöhnlichen
    Schrift da.
  - *Ihr Auftritt* (`src/hud/lettering.ts`) folgt allein aus der Zeit, die der Titel schon steht: Die Lettern schlagen eine nach der
    anderen ein, Funken oder Blut spritzen, ein Glanz läuft darüber, am Ende zerläuft das Wort Spalte für Spalte (`blood`) oder
    zerfällt in Streifen.
- **Mündungslicht:** Im Turm werfen enge, helle Flure das Licht vor dem Lauf zurück (`Gun.lights()`), in den offenen, dunklen
  Höfen verpuffte dasselbe Licht. Die Arenen haben darum ein eigenes (`src/game/weapons/flare.ts`): Es steht weiter vor dem
  Lauf, reicht 11 bis 13 Schritt, und jede Waffe hat ihre Stärke, Dauer und Farbe (`FLARES`). Im Rausch glüht es durch,
  statt zu flackern, und dicht vor einer Mauer wird es matter. Wo es ohnehin hell ist, dämpft es die Arena (`flare` in
  `ArenaDef`: Frostwarte, Beinhaus).
- **Blut** (`src/game/gore/`) klebt dort, wo es hinfliegt. Aus jedem Treffer fliegen Tropfen in Schussrichtung, bei Explosionen
  nach allen Seiten; jeder fliegt seine Bahn und klatscht auf die Fläche, die er trifft – flach geflogen als Strich, steil als
  Klecks. An Wänden laufen Rinnsale stockend herunter und sammeln sich am Fuß, von niedrigen Decken tropft es nach, auf den
  Boden und aufs Visier. Wer stirbt, blutet oft noch aus einer Fontäne, wen es zerreißt, der regnet in Brocken herab; manche
  kleben an der Wand und rutschen ab. Unter den Toten wächst eine Lache, und wer hindurchläuft, hinterlässt Abdrücke.
  - *Die Haut der Arena* (`skin.ts`): Jede Fläche ist in Flecken von einem Quadratschritt geteilt, 32 × 32 Texel wie die Kacheln.
    Wird einer getroffen, bekommt er eine von 2048 Seiten; darauf steht je Texel Sorte, Dicke und wann er zuletzt nass war.
    `gfx/stains.ts` schickt die geänderten Seiten zur Grafikkarte (höchstens 72 je Bild), und der Shader der Welt legt sie über
    die Kachel (`stained()`): mit demselben Licht je Texel, dunklem Rand und Glanz auf den Kanten, solange es nass ist. Nach
    gut zwanzig Sekunden ist es dunkel angetrocknet, und so bleibt es. Nur feine Spritzer verblassen, und dickes Blut erst,
    wenn die Seiten knapp werden – das älteste zuerst.
  - *Jeder blutet auf seine Art* (`juice.ts`): Fleisch rot, der Speier grün, der Blähling rot mit Eiter, die Unke Laich, der
    Alb violette Träume, das Klageweib Tränen, der Feuerteufel Glut, der Fürst im Labor Öl; Wiedergänger und Gerippe stauben nur
    und verlieren Knochen. Wer nirgends steht, blutet rot.
  - *Nur fürs Auge*: Es würfelt mit eigenem Zufall und rechnet nur, wenn jemand zusieht – im Zeitraffer und beim Vorspulen gar
    nicht. Mit dem Regler auf „Aus“ zeichnet das Spiel Bildpunkt für Bildpunkt dasselbe wie vor diesem System.
- Das Helm-Visier (Einstellung, `V`) ist ein eigener Durchgang vor Bloom und
  CRT, in der niedrigen Auflösung des Spiels (`VISOR_FS` in
  `src/gfx/shaders.ts`): Die Welt wird dafür rundum breiter gerendert als das
  Bild und durch das gewölbte Glas zurück ins Bild gezogen – die Mitte bleibt
  pixelgenau, zum Rand hin schaut man weiter hinaus, am Rahmen laufen die
  Farben auseinander, und das Bild verschwimmt dort (neun Proben je Pixel,
  deren Streuung mit der Nähe zum Rahmen wächst; dieselben Proben ziehen bei
  Bewegung die Welt in Laufrichtung zur Spur). Das Glas wölbt sich nach außen
  ums Gesicht: an den Seiten ist es dem Auge näher, deshalb ist die Öffnung
  dort höher als in der Mitte, und die Anzeigen fächern zum Rand hin auf.
  Waffen und Anzeigen haben je eine eigene Schicht: die Waffen liegen hinter
  dem Glas, die Anzeigen stehen als Projektion darin (ganze Spalten rutschen,
  so bleibt jede Ziffer heil) und bleiben scharf. Rahmen, Kratzer, Schmutz und
  Sprünge entstehen je Bildformat aus Code (`src/art/visor.ts`), dazu der
  Abstand jedes Pixels zur Glaskante – daraus macht der Shader Randunschärfe
  und Schatten. Was auf dem Glas klebt und herunterläuft, malt
  `src/game/helm.ts` in ein kleines Bild in Spielauflösung; dort hängt die
  Brille auch an einer gedämpften Feder, die aus der gemessenen Bewegung des
  Kopfes Versatz, Neigung und die Länge der Bewegungsspur macht. Das Spiel
  meldet nur, wo es gespritzt hat (`Game.spatter`) – dort lässt sich das
  Visier später ins Spielgeschehen einhängen.
- Die Uzis sind ein kleines Klötzchenmodell (`src/art/uzi.ts`), das beim Start
  mit der Perspektive der Spielwelt zu Sprites gerendert wird – deshalb zeigen
  die Läufe aus den Bildecken wirklich auf das Fadenkreuz.
- Die Sonderwaffen samt Händen sind kleine 3D-Modelle aus Quadern, Zylindern
  und Kugeln (`src/art/arsenal.ts`), die ein winziger Raytracer
  (`src/art/model.ts`) beim Start zu Pixel-Sprites rendert – gestuft
  schattiert und mit Umriss, damit sie zum Rest passen. Was sich bewegt
  (Vorderschaft, Kette, Trommel, Spulen, Rakete im Rohr), sind einfach mehrere
  Bilder desselben Modells; aus der Seitenansicht entsteht das Bildchen fürs
  HUD und für die Waffe am Boden.

```
src/
  main.ts          Einstieg: Aufbau und Hauptschleife
  app/             das Programm um das Spiel herum; app.ts hält den gemeinsamen Stand (Spielzustand,
                   laufende Partie, gewählte Arena und Stufe) und wechselt ihn (starten, pausieren,
                   zurück in den Titel); Eingaben, Menüs, Bild und Klang bekommen die App übergeben
    controls.ts    Eingaben: der Mensch am Steuer, globale Tasten, was sie in den Menüs bedeuten
    play.ts        ein Bild lang spielen
    menus/         die übrigen Zustände, je eine Datei: title.ts, paused.ts, choice.ts (Segenswahl),
                   settings.ts (Einstellungen), dead.ts – gezeichnet werden sie in hud.ts
    picture.ts     ein Bild zeichnen: Kamera, Welt, Helm, HUD (Werte dafür: ui.ts), Nachbearbeitung
    ambience.ts    der Klang der Arena: Wasser, Sturm, Glut, Labor, Nebel
    settings.ts    Einstellungen: Regler und Schalter
    progress.ts    Bestwerte und freigeschaltete Arenen; lore.ts: welche Ersthinweise schon kamen; arrival.ts: die Ankunft
    store.ts       was der Browser sich merkt (localStorage)
  bot.ts           der Autopilot (?bot, ?sim)
  dev/             Hilfen zum Testen: switches.ts (Schalter der Adresse, die an der Partie drehen),
                   sim.ts (?sim), zoo.ts (?zoo), art.ts (?debug=art)
  params.ts        die Schalter in der Adresse
  hud.ts           HUD und Menüs zeichnen, soweit beide Spiele sie teilen
  hud/             was sie unterscheidet: face.ts (die Schnittstelle), arena.ts und tower.ts (je Spiel Titel, Texte,
                   Anzeigen, Radar); arsenal.ts (Waffen in der Hand, Feuerrate, Entladung, Sonderwaffe, Kern);
                   dash.ts (der Schub: Leiste mit den Ladungen, Zähler am Fadenkreuz, Tempolinien);
                   notes.ts (was das Spiel sagt: Bühne, Zuruf, Ticker, Karte), lettering.ts (der Auftritt eines Titels);
                   relic.ts (das Relikt des Klosterhofs und seine Karten am Altar), schubarm.ts (der Arm beim Schub nach vorn), belt.ts (die Waffen des Turms), darunter pistol.ts, shotgun.ts und smg.ts (je eine), hand.ts (was alle gemeinsam
                   haben: Feuer, Rauch, Hülsen), rounds.ts (Patronen und Vorrat); kit.ts (Farben, Kästen, Zeilen, Schriftzug)
  input.ts         Tastatur, Maus, Touch, Gamepad
  touchpad.ts      Touch-Steuerung für Mobilgeräte (Stick, Zielfläche, Knöpfe)
  audio.ts         Effekte + adaptive Musik
  klang/           Klänge, die eine eigene Datei haben: pistole.ts, flinte.ts, mp.ts, munition.ts, ghul.ts, koloss.ts,
                   rippenmaul.ts, speier.ts, blaehling.ts, irrlicht.ts, haescher.ts, wicht.ts, feuerteufel.ts, blutschwinge.ts,
                   wiedergaenger.ts, schinder.ts, gloeckner.ts, klageweib.ts, basilisk.ts, alb.ts, schemen.ts (samt Spieluhr), unke.ts, fuerst.ts,
                   marodeur.ts (Pfanne, Muskete, jeder Handgriff beim Laden, die Flasche), flaschenteufel.ts, gerippe.ts,
                   schub.ts (Rammstoß, Einschlag, wieder geladen), gnade.ts (einer taumelt, einen zerreißt es), herz.ts (der eigene Herzschlag),
                   blut.ts (reißen, klatschen, tropfen), kern.ts (was der Kern zum Schuss dazugibt)
  art/             Pixel-Art-Generatoren (Sprites, Schrift), dazu die Modelle
                   der Uzis und der Sonderwaffen und Rahmen und Glas des Helm-Visiers;
                   kloster.ts: Bauteile und Gerät des Klosterhofs (Fenster, Türme, Glocken, Banner, Brunnen)
                   krypta.ts: ... und der Glutkrypta (Feuerschalen, Maßwerk)
                   portal.ts: die Ansichten des goldenen Tors
                   beinhaus.ts, rose.ts: ... und des Beinhauses (Giebel, Gurte, Schädel des Riesen; die Rose mit ihren Blättern)
                   schaedel.ts: der Schädel – ein Körper, aus jeder Richtung und in jeder Größe gezeichnet
                   relief.ts: der Bildhauer dazu – Figuren aus Kugeln, Walzen und Quadern, beleuchtet wie Stein
                   gore.ts: was beim Treffer fliegt (Schwall in zwei Größen, Brocken, Knochen);
                   lettering.ts: die Lettern der Bühne
                   turm.ts: die Sprites des Turmsturms (Kugeln, Schiebetür, Requisiten)
                   verwaltung.ts: ... die des Achtzigerjahre-Büros (Türen, Bäume, Terminals)
                   forum.ts: ... und die des Forums (Waschräume, Küche, Aufenthaltsraum, Bühne)
                   erdgeschoss.ts: ... und die der Großen Halle (Art déco, Leuchtschriften, Pflanzen, Straße)
                   puppe.ts: Gliederpuppen, aus denen Pixelbilder werden; figur.ts: ihr Skelett, die Haltungen und
                   Bewegungen; schlaeger.ts, schuetze.ts, soeldner.ts, gardist.ts, brecher.ts: Kleidung, Waffe und Posen der Bande;
                   ghul.ts, koloss.ts, speier.ts, blaehling.ts, irrlicht.ts, haescher.ts (vier Beine, eigenes Skelett), wicht.ts,
                   feuerteufel.ts (samt Feuerball), blutschwinge.ts (Flughaut, eigenes Skelett), wiedergaenger.ts (zerfällt in Stücke),
                   schinder.ts (samt Haken und Balg), gloeckner.ts (samt Glocke, Dach und Krähe),
                   klageweib.ts (samt Schleier und Schrei), basilisk.ts (kein Skelett, sondern ein Weg; wird zu Stein),
                   alb.ts (samt Sternenmantel, Wecker und Mütze), schemen.ts (drei Masken, jede Bewegung dreimal), unke.ts (eigenes Skelett: eine Hocke mit Händen; samt Galle und Brut),
                   marodeur.ts (zwei Röcke; Muskete, Gabel, Ladestock, Flasche), flaschenteufel.ts (drei Kopfbedeckungen),
                   gerippe.ts (offener Brustkorb aus einzelnen Rippen, Schädel mit Gebiss, Maschinengewehr mit Gurt; zerfällt in Stücke),
                   fuerst.ts (die zehn Fürsten: ein Leib, zehn Gestalten, jede Bewegung zehnmal; samt Flüchen), tuch.ts (Tücher, die der Leib ausbeult: Klageweib, Alb und Schemen),
                   rippenmaul.ts (samt Schlacke): ... und die aus den Arenen;
                   vorlage.ts: die Vorlage für neue Figuren (nicht im Spiel)
    deko/          die Kulisse in der Feinheit der Gegner: was einen Körper hat, wächst oder verwest – für alle Karten
                   (kloster.ts, krypta.ts, beinhaus.ts, hoelle.ts, klamm.ts, frost.ts, walstatt.ts, turm.ts); index.ts sucht der
                   geladenen Karte ihre Bilder heraus; gebein.ts (Schädel, Rippen, Gerippe), gewaechs.ts (Bäume, Wedel, Laub),
                   hoelle-orte.ts (was in der Hölle Ort für Ort steht), feuer.ts (Fackeln der feinen Karten, Feuer- und Seelenflammen),
                   kerzen.ts (Opferkerzen, Leuchter, Totenlichter, das Lebenslicht), licht.ts (Wachs und Flamme), werkzeug.ts (der Bildhauer: Puppe mit Rissen, Moos und Ruß)
    waffen/        was der Spieler im Turm in Händen hält: bank.ts (Zeichner), fleisch.ts und hand.ts (Hände), waffe.ts
                   (Bewegungen), feuer.ts (Mündungsfeuer, Rauch, Hülse), adler.ts und adler-ablauf.ts (die Pistole),
                   adler-doppel.ts und wespe-doppel.ts (mit einer in jeder Hand; was sie teilen: doppel.ts), munition.ts (was man aufhebt);
                   und im Klosterhof: relikt.ts (das Relikt, in Lagen), relikt-teile.ts, relikt-koepfe.ts, relikt-erweckt.ts (Stufe IV), relikt-vorrat.ts;
                   schubarm.ts (der Arm, mit dem man rammt)
    tiles/         Kacheln (Wände, Böden, Decken): je Arena eine Datei (abtei.ts: der Klosterhof; krypta.ts und koenige.ts: die Glutkrypta; beinhaus.ts und ossuar.ts: das Beinhaus; turm.ts, verwaltung.ts, forum.ts, erdgeschoss.ts: der Büroturm),
                   Geteiltes in common.ts, die Kachelnummern in ids.ts; fein/: Gesichter, Gebein und Kerzen in den Wänden, doppelt so fein
  gfx/             Renderer, Shader, Atlas; stains.ts (bringt, was an den Flächen klebt, zur Grafikkarte)
  game/
    arena.ts       Aufbau einer Arena aus ihrer Karte: Höhen und Treppen, Kollision,
                   Wegfindung, Fallgitter und Eissiegel, Türen, freier Himmel,
                   Blitzableiter, blankes Eis, Finsternis und Nebel, Kulisse
                   (Requisiten, Lichterketten, Leuchtfeuer)
    bake.ts        festes Licht: einmal beim Laden mit Schatten in ein 3D-Raster gerechnet
    arena-def.ts   wie eine Arena beschrieben wird (ArenaDef und ihre Teile)
    formen.ts      Blöcke, die keine Würfel sind (Felsbrocken, Knochenhaufen, Feuerschalen, Obelisken, Basalt), und die Hände des Titanen
    arenas/        die Karten: je Arena eine Datei, ARENAS in index.ts,
                   Lichtfarben und Fackeln in common.ts
    tower/         Turmsturm: die Etagen (etage0.ts bis etage4.ts; FLOORS in index.ts), der Baukasten
                   für Grundrisse (kit.ts; für die Große Halle halle.ts und zeichen.ts) und was die Etagen teilen (common.ts)
    data/          Tabellen: Monster, Fürsten, Male, Rotten (enemies.ts),
                   Rausch-Stufen, Sonderwaffen, Kerne (arms.ts), Segen und
                   Mutatoren (perks.ts), Pakte (pacts.ts), Wellen (waves.ts), Hinweise zum Zusammenspiel der Brut (lessons.ts)
    entities.ts    Datenformen von Monstern, Geschossen, Pickups und Effekten
    difficulty.ts  Schwierigkeitsgrade: je Stufe eine Zeile Zahlen
    dash.ts        der Schub: Ladungen, wen er rammt und wie der fliegt, und seine Segen (Game hält ihn als game.dash)
    mercy.ts       der Gnadenstoß: wer taumelt, wie lange, wohin es den Schub zieht und was es dafür gibt (game.mercy)
    game.ts        Spieler (Segen, Lebenslichter), Rausch und geladener Kern, Schaden und
                   Tod der Monster, Explosionen; ruft Regeln, Waffen, Mechaniken und KI und führt in draw()
                   durch das Bild
    rules/         die Regeln der beiden Spiele (Game hält sie als game.rules): rules.ts (was der Kern sie fragt, und
                   die Vorgaben), arena.ts (Wellen, Vorzeichen, Ruf und Rufserie, Lohn), tower.ts (Wellen einer Etage,
                   Besetzung, Depot), loot.ts (was Gegner fallen lassen), souls.ts (Seelenschale)
    common.ts      Werte, die Game, Waffen, Mechaniken und KI teilen (Farben, Zustände der Monster)
    weapons/       die Waffen, je eine Klasse mit Zustand, Konstanten und Verhalten (Game hält sie
                   als game.gun, game.arms …): gun.ts (MG und Uzis: Abzug, Schuss, Auto-Feuer),
                   arms.ts (Sonderwaffen: Auslegen, Aufnehmen, Flinte, Kettensäge), missiles.ts
                   (Granaten, Plasmabolzen, Raketen), discharge.ts (Entladung und Schockwelle);
                   im Klosterhof relic.ts (das Relikt: Stufen, Kerne, Magazin, Schuss), lead.ts (sein MG: Leuchtspuren, Hülsen), dazu auf Stufe IV orbs.ts und bonds.ts (Kugelblitz, stehende Blitze), rams.ts (Widder), serpents.ts (Schlangen), pyres.ts (Feuer am Boden);
                   im Turm arsenal.ts (alles zusammen), shot.ts (ein Schuss: Kern und Kernkraft, die alle seine Kugeln teilen), pistol.ts, shotgun.ts und smg.ts (je eine Waffe), piece.ts (eine in einer Hand, wenn es zwei gibt), belt.ts (welche in der Hand liegt, Wechsel), blow.ts
                   (Zuschlagen), ammo.ts (Vorrat, was Gegner fallen lassen, was am Boden liegt) und casings.ts (leere
                   Hülsen und Magazine, in der Luft und am Boden)
                   flare.ts (das Mündungslicht der Arenen)
                   Was die Kerne anrichten: cores.ts (Kettenblitz, Eissplitter, Zünder),
                   wisps.ts (Geister), blades.ts (Sägeblätter), vortex.ts (Schlünde)
    mechanics/     die Arena-Mechaniken, je eine Klasse mit Zustand, Konstanten, Update,
                   Lichtern und Zeichnen (Game hält sie als game.flood, game.storm …):
                   flood.ts (Flut und Gischt), gates.ts (Fallgitter), seals.ts (Eissiegel),
                   storm.ts (Unwetter: Regen, Blitze, Gewitterfront), snow.ts (Eis und Schnee:
                   Schneeböen, Whiteout, Eiszapfen), hell.ts (Funkenflug und Funkensturm,
                   Glutbrocken, Brandherde, Glut auf der Haut), lab.ts (Tech-Labor:
                   Laserschranken, Versuchstanks, Abriegelung, Schneidstrahl), torch.ts,
                   doors.ts, mist.ts (Taschenlampe in allen Spielen; Nebelklamm: Steintüren, Nebel und Nebelflut),
                   fanal.ts (Walstatt: das Totenlicht des Leuchtturms und seine Jagd; wohin es nie fällt, rechnet game/fanalkarte.ts),
                   scene.ts (Kulisse: Requisiten, Pinguine, die Gestalt unter dem Eis, Fußspuren),
                   portal.ts (das Tor am Altar, wenn eine Arena bezwungen ist: Ablauf, Bogen, Stufen – das Wurmloch
                   malt `GATE_FS` in gfx/shaders.ts),
                   yard.ts (Klosterhof: Raben; Ringe im Wasser), newts.ts (Glutkrypta und Hölle: Glutechsen),
                   gaffer.ts (Beinhaus: Schädel, die sich umdrehen), orgel.ts (Beinhaus: Organist und Rose),
                   tower.ts (Turmsturm: Posten, Alarm, Schlösser, Lichtschalter, Stromausfall, Treppenhäuser, Aufzug und Fahrt),
                   foyer.ts (Große Halle: Drehtüren, gläserne Aufzüge, Planetenuhr, Lichtbrunnen, Lauflichter,
                   Suchscheinwerfer), rain.ts (Regen über freiem Himmel)
    ai/            die Gegner-KI, je Art eine Klasse mit Zustand, Konstanten und Verhalten
                   (Game hält sie als game.alb, game.lord …): foot.ts (Fußvolk: Ghul, Koloss,
                   Wiedergänger, Wicht, Irrlicht, Speier, Blähling), leaper.ts (Häscher), marauder.ts (Marodeur und Flaschenteufel),
                   rattler.ts (Gerippe: Feuerstoß und Rolle),
                   wraith.ts (Schemen), toad.ts (Unke, ihre Galle und deren Pfützen), ringer.ts
                   (Glöckner), thief.ts (Langfinger), alb.ts, basilisk.ts, banshee.ts (Klageweib),
                   flayer.ts (Schinder und Haken), pyro.ts (Feuerteufel), bat.ts (Blutschwingen), maw.ts (Rippenmaul),
                   lord.ts (Fürst des Blutmonds), gang.ts (die Bande im Turm: Posten, Schütze, Söldner, Gardist, Brecher)
                   Was alle betrifft: brood.ts (die Schleife über die Brut: Erscheinen, Fühlung,
                   Tempo, Gedränge), shots.ts (Geschosse der Brut), squads.ts (Rotten),
                   rifts.ts (Brutpforten), director.ts (Regie: führt durch eine Welle, Nachschub)
    draw/          Zeichnen, was in keine der Klassen oben gehört: brood.ts (die Monster samt Fürst:
                   Haltung, Schein, Mal, Schatten), loot.ts (Beute und Lichtsäulen), lamps.ts (Fackeln,
                   Laternen, Kristalle), effects.ts (flache Flecken, Leuchtspuren, Kettenblitze, Ringe,
                   Feuerbälle), theme.ts (Farbstimmung samt Blutmond und Finsternis),
                   bande.ts (gezeichnete Figuren – die Bande im Turm, Ghul, Koloss, Speier, Blähling, Irrlicht, Häscher, Wicht,
                   Feuerteufel und Rippenmaul: welches Bild einer zeigt, Schritt, Streife, die Toten, der Feuerball im Flug),
                   marodeur.ts (dasselbe für den Marodeur und seine Flaschenteufel), gerippe.ts (... und für das Gerippe, samt seinen Augen)
    gore/          Blut: gore.ts (Tropfen, Rinnsale, Fontänen, Brocken, Lachen, Fußspuren), skin.ts (was wo klebt und wie es
                   trocknet), juice.ts (was aus wem fließt, und seine Farben)
    notes.ts       was dem Spieler gesagt wird, und wo: Bühne, Zuruf, Ticker, Karte
    feel.ts        was der Spieler spürt: Kamera bei Treffern, Rückstoß und Explosionen, roter Rand, Herzschlag
    helm.ts        Helm-Visier: Sitz und Federung der Brille, Bewegungsunschärfe,
                   Sprünge im Glas, Blut, das daran herunterläuft und trocknet
    particles.ts   Partikel
```

Eine neue Arena ist eine weitere Datei in `src/game/arenas/` und ein Eintrag in
`ARENAS` (`src/game/arenas/index.ts`):
ASCII-Karte, Startpunkt, Altar (dort erscheinen die Munitionskerne),
Farbstimmung (Nebel, Himmel, Glutschein) und Lichter. `unlockWave` legt
fest, welche Welle man in der Arena davor schaffen muss. Eigene Zellentypen
(`cells`) dürfen die Karte umdeuten – so kommt die Krypta zu Glut (`lava`),
Brücken, Gewölbedecke und Sarkophagen, das Beinhaus zu seinen Durchgängen
(`gate`), die Stufenstadt zu Treppen (`stair`), Wasser (`water`) und
finsteren Gassen (`shade`), die Sturmfeste zu ihren Blitzableitern (`rod`),
die Frostwarte zu blankem Eis (`ice`) und Eissiegeln (`seal`) und die
Nebelklamm zu Steintüren (`door`), Finsternis (`dark`) und Nebel (`mist`).
Die Walstatt braucht keine neue Zelle, nur ihren Leuchtturm (`fanal`).
Texturen dürfen je Zelle gewählt werden – bei Wänden auch je Blickrichtung
(so hat der Turm seine Tür nur auf einer Seite). Mit `stacked` bekommen hohe
Blöcke auch zu einem niedrigeren Nachbarblock hin eine Wandfläche (Fahrerhaus
hinter der Pritsche), mit `readable` wird keine Wandtextur gespiegelt, damit
Kennungen lesbar bleiben.

Kulisse steht ebenfalls in der Arena: `props` sind Requisiten – Sprites, die
sich zur Kamera drehen, fest an einer Wand hängen (`face`, auf Wunsch mit
eigener Rückseite), von der Decke hängen (`hang`) oder flach am Boden liegen
(`flat`); sie können flattern (`frames`, `wind`), leuchten (`glow`), dampfen
oder tropfen (`emit`) und Geräusche machen (`sound`). `strings` sind Lichterketten zwischen
zwei Punkten, `beacon` ein kreisendes Leuchtfeuer, `critters` Getier ohne
Anteil am Kampf, `ravens` Plätze, auf denen Raben hocken, `wet` sagt, wo man Ringe im Wasser zieht, `deep` die Runde dessen, was unter dem Eis schwimmt. Lichter
kennen neben dem Flackern drei Betriebsarten (`mode`): `blink` (Warnlicht),
`broken` (Wackelkontakt) und `steady`; mit `far` brennen sie auch jenseits von
`lightReach` (nur für Wahrzeichen). Gerät und Bauteile der Frostwarte stehen in
`src/art/frost.ts`, die der Hölle in `src/art/hell.ts`, die des Tech-Labors in
`src/art/labor.ts`.

Alles, was einen Körper hat, wächst oder verwest (Standbilder, Gerippe, Schädel,
Bäume, Farne, Getier), steht in `src/art/deko` und hat dieselbe Feinheit wie die
Gegner: 64 Bildpunkte je Schritt. Für alle Karten zusammen wäre das zu viel für
den Atlas, darum legt `Renderer.setScenery()` beim Laden nur die Bilder der
geladenen Karte hinein, jedes zweimal: voll für die Nähe und halb so groß
(`name~`) für die Ferne, damit es dort nicht flimmert; `prop()` wählt. Ein neues
Bild trägt man in seiner Datei unter dem Namen ein, den die `props` der Karte
nennen; gezeichnet wird es erst, wenn eine Karte es braucht. Passt es nicht mehr
in den Atlas, fehlt es im Spiel, und die Konsole meldet es (der Rauchtest schlägt
dann an). Am meisten braucht das Beinhaus: dort wächst der Atlas noch einmal,
damit den Gegnern genug bleibt.

Kacheln haben 32 × 32 Bildpunkte. Klosterhof, Glutkrypta, Beinhaus, Hölle,
Nebelklamm und Walstatt zeigen sie doppelt so fein, mit 64 × 64 (`fein: true` in der Karte).
Beides steht in `src/art/tiles/fein`:

- *Von Hand gezeichnet* ist, was ein Gesicht hat, aus Knochen ist, brennt oder fließt.
  Es ersetzt die Kachel seiner Nummer (`FEINE` in `index.ts`) in jeder Karte, auch in
  denen ohne `fein` – das trifft nur Wasser und Glut (`fluss.ts`). Die Figuren stehen in
  der groben Datei nicht mehr. Das Mauerwerk um sie herum kommt aus der groben
  Kachel (`grund()`), damit es ohne Bruch an die Nachbarn anschließt.
- *Nur fein* gibt es die Kacheln einiger Orte der Hölle (`hoelle-orte.ts`): Sie haben eine
  Nummer, aber keine grobe Fassung, und taugen darum nur für Karten mit `fein: true`.
- *Alles andere* – Mauern, Böden, Pfeiler, Decken – macht `verfeinern.ts` beim Laden aus
  der groben Kachel: gleiche Steine und Fugen, aber gebrochene Kanten, Haarrisse,
  Abplatzer und Korn. Woraus eine Kachel ist, sagt `stoff.ts` (Stein, Fels, Erde, Holz,
  Zier …); ohne Eintrag ist sie Stein. Wo das nicht reicht, zeichnet `nachtrag.ts` nach
  (Ketten, Kohlen, Flammen).

Wer eine Kachel ändert, ändert also die grobe; eine neue Arena wird mit `fein: true`
fein und braucht höchstens Einträge in `stoff.ts`. Kommt in einer Karte eine feine Kachel
vor, legt `Renderer` alle Lagen in 64 × 64 an, grobe einfach verdoppelt; aus der Ferne
gilt eine Fassung mit 32 × 32, damit nichts flimmert.

Ein fester Block muss kein Würfel sein: Mit `form` bekommt er statt seiner Wände einen
eigenen Körper aus `src/game/formen.ts` (Ringe um eine Achse, dazwischen Vierecke mit
eigener Normale). Weg, Schuss, Deckung und Blick rechnen weiter mit dem Block und seiner
`height` – die Form darf also kaum über ihn hinausragen. Was zu gar keinem Block gehört,
baut `bodies` der Karte ins Netz (die Hände des Titanen in der Hölle, aus `glied()`);
davon weiß das Spiel nichts, es ist nur zum Ansehen. Beides steht am Ende des Netzes
(`Arena.meshFlat` sagt, ab wo), weil die Blutflecken nur auf geraden Flächen haften.

Optional: Monster-Mischung (`mix`),
Tonart der Musik (`musicKey`), ein Hinweis zur ersten Welle (`tip`) sowie Name,
Kampfweise und Gestalt des Fürsten (`boss`, `bossKind`; wie er aussieht, steht in `LOOKS` in
`src/art/fuerst.ts`).

Der Blutmond ist keine zweite Farbstimmung, sondern eine Überblendung:
`Game.theme()` mischt Himmel, Nebel und Mond der Arena je nach Stand des
Kampfes mit einer blutroten Palette. Der Fürst bleibt unter freiem Himmel
bzw. hohen Decken (`Arena.tall`) – unter den niedrigen Kreuzgängen würde er
in der Decke stecken. Ein neuer Segen ist ein Eintrag in `PERKS`
(`src/game/data/perks.ts`) plus ein 9x9-Symbol in `PERK_ICONS` (`src/art/sprites.ts`); gehört er zum Schub, bekommt er dort `dash: true`
(einer von diesen ist bei jeder Wahl dabei), und seine Wirkung steht in `src/game/dash.ts` – dort stehen oben auch alle Zahlen des Rammens (die des Gnadenstoßes in `src/game/mercy.ts`);
Male (`MARKS`, Symbole in `MARK_ICONS`) und Vorzeichen (`MUTATORS`) sind
genauso als Tabellen angelegt.

Ein neuer Pakt ist ein Eintrag in `PACTS` (`src/game/data/pacts.ts`): Name, Farbe, ab welcher Welle, und die Last als
Zahlen. `Pact` (`src/game/ai/pact.ts`) bietet an, schließt ab und zahlt aus; was gerade gilt, steht in `g.pact.load`.

**Alle Werte der Wellen stehen in `src/game/data/waves.ts`**: Umfang und Tempo der ersten acht (`OPENING`) und das
Wachstum danach (`LATE`), die Verläufe (`SHAPES`), die Höchstzahl (`HEADS_MAX`, `HEAD_OF`), der Zuschlag
nach Größe der Arena (`WIDE`), der Nachschub für schnelle Spieler (`EAGER`), die Druckgrenze (`PRESS`), Pausen (`REST_TIME`, `REST_TIME_LORD`), Ruf am Altar (`CALL_*`) und Rufserie (`STREAK_*`), der Fürst und sein Gefolge
(`LORD_*`, `ESCORT`), sein Zorn (`WRATH_PER_LORD`), Belohnung, Sonderwaffen, Rotten, die Freischaltung (`UNLOCK_WAVE`) und das Ende (`WAVES`, `WON_SCORE`; eine einzelne
Arena weicht mit `ArenaDef.waves` davon ab – ein Vielfaches von vier, damit ein Fürst das Finale macht).

Den Ablauf führt die Regie (`Director` in `src/game/ai/director.ts`) in drei Phasen: `herald`, `fight`, `rest`. Was in einer
Welle steckt, wer nachrückt und was in der Pause geschieht, sagen ihr die Regeln (`src/game/rules/arena.ts`: `nextWave()`, `pick()`, `cleared()`, `rest()`).
`supply()` füttert die Arena: der Zufluss (`rate` der Welle mal `pace` des Schubs, mehr bei leerer Arena: `EAGER`)
füllt einen kleinen Vorrat (`STOCK`); ausgegeben wird er nur, solange das Kontingent (`left`) reicht, Platz ist, der Druck unter der Grenze
liegt (`PRESS`: die Kosten aller Monster mit Fühlung im Umkreis `PRESS_R`), nicht zu viel insgesamt unterwegs ist
(`FIELD_PER_PRESS`; `ROUTE_PER_PRESS` für das, was noch auf dem Weg ist) und nicht ein großer Teil der Brut noch
sucht (`LOST_HOLD`, längstens `LOST_HOLD_MAX` Sekunden am Stück). `finale()` führt vom Ausklang über den Fürsten zu
`clear()`. Wer außerhalb der Regie Brut in die Arena setzt (Beschwörung, Mal), fragt vorher `Director.fit()`.
Die Brutpforten führt `Game.rifts`
(`src/game/ai/rifts.ts`: `place()`, `update()`, `entry()`): Stellen, die `RIFT_MIN` bis
`RIFT_MAX` Schritte im Wegfeld vom Spieler entfernt liegen, bevorzugt außer
Sicht und abseits seiner Laufrichtung. Sie bilden einen Fächer (`FAN`: Mindest-
und Höchstwinkel zwischen zwei Pforten), anfangs eher vor ihm (`AHEAD`) und fern
(`FAR` bis Welle `FAR_WAVES`), der sich je Welle weitet. `entry()` nimmt reihum die, die am
längsten geruht hat (`Rift.used`); große Rudel teilt `Director.supply()` auf zwei auf
(`PACK_SPLIT`, nur wo `Rules.splitPacks` gilt – im Turm nicht). Ist der Spieler
zu Fuß nicht zu erreichen, zählt ersatzweise der Weg durch die Luft bzw. durchs
Gitter (`Rift.loose`). Die Fühlung jedes
Monsters steht in `Enemy.track` (Sekunden ohne Sicht und Witterung; negativ,
solange es frisch aus der Pforte kommt): `Brood.update()`
(`src/game/ai/brood.ts`, die Schleife über die Brut) prüft sie viermal je
Sekunde, bremst ab `TRACK_LOST` auf `TRAIL_SPEED` und ruft `recall()`, wenn ein
Monster nach `RECALL_AFTER` Sekunden weiter als `RECALL_STEPS` Schritte
zurückliegt – sein Preis fließt zurück ins Kontingent der Welle.

Eine neue Monsterart ist ein Eintrag in `ENEMIES` (`src/game/data/enemies.ts`: Werte, Bilder, Preis), eine
Zeile in `ArenaRules.pick()` (ab welcher Welle, wie viele zugleich, wie oft) und
– wenn sie mehr kann als heranlaufen und zuschlagen – eine eigene Klasse unter
`src/game/ai/` (Vorbild: `alb.ts`) mit ihrem Fall im `switch` von
`Brood.update()`. Ersthinweis (`INTROS`), Seelen (`SOUL_OF`) und Rotten
(`SQUADS`) sind Tabellen, ebenfalls dort. Das Grauen kommt mit wenig Sonderbau aus: Der
Wiedergänger ist ein Ghul mit einem Leben in Reserve (`Enemy.lives`, Zustand
`S_DOWN`, `collapse()` und `arise()` in `ai/foot.ts`; `damage()` entscheidet, ob ein Treffer
nur fällt oder zerschlägt). Gezeichnet ist er in `src/art/wiedergaenger.ts`: Jedes seiner
Stücke kennt zwei Plätze, den am Leib und den im Haufen, und beim Zerfallen und Aufstehen
wandert es vom einen zum anderen. Der Alb trägt einen Schleier (`Enemy.veil`), den
der Sprite-Shader als gerasterte Deckkraft zeichnet; gezeichnet ist er in `src/art/alb.ts`, und seine
glimmenden Augen sitzen da, wo sie das Bild gerade hat, das zu sehen ist (`drawBrood()`). Der Blick des Basilisken
ist ein Angriff ohne Geschoss (`ai/basilisk.ts`, `coverOf()`; `Game.basilisk.gazes` speist
die Warnpfeile im HUD); seinen Ton führt das Spiel in jedem Bild wie den Motor
der Säge (`Audio.stare()`), damit er abreißt, sobald der Blick bricht. Der
Klageschrei ist ein gewöhnliches Geschoss mit Besitzerin, das die Kugeln des
Spielers über `wailRay()` treffen. Die Haken der Schinder stehen in
`Game.flayer.hooks` (`ai/flayer.ts`); hängt der Spieler an einem (`hooked`),
zieht ihn `drag()`. Die Kettenglieder dazu stehen in
`src/art/grauen.ts`. Gezeichnet ist der Basilisk (`src/art/basilisk.ts`): Der Strahl beginnt zwischen den
Augen des Bilds, das gerade zu sehen ist (`drawBrood()` in `src/game/draw/brood.ts`). Das Klageweib ist gezeichnet (`src/art/klageweib.ts`), ihr Schrei
auch: Er ist ihre Bewegung `ball`, und `drawWail()` malt ihn. Gezeichnet ist auch der
Schinder (`src/art/schinder.ts`); wo die Kette anfängt, sagt `chainHand()` (die Hand auf
dem Bild, das gerade zu sehen ist), und den fliegenden Haken malt `drawHook()`, alle drei
in `src/game/draw/bande.ts`. Die Wichte brauchen noch weniger: Der Wicht ist ein
Ghul mit einem einzigen Leben, der im Rudel kommt (`IMP_PACK` in `spawnPack()`
und beim Preis in der Regie) und im Lauf Haken schlägt. Der Feuerteufel
(`ai/pyro.ts`) wirft ein Geschoss der Art `FIREBALL`; für diese Art prüft
`Shots.update()` auch die Brut in der Bahn und ruft `scorch()`. Beide
sind eine Beigabe und sollen das Spiel voller machen, nicht leichter: ein
Rudel Wichte kostet den Regisseur so viel wie ein Ghul, ein Feuerteufel
ebenso, und entsprechend klein ist ihr Lohn (Seelen, Rausch, Nachladung für
den Kern). Außerdem verbraucht ihr Auftritt nur ein Viertel des Takts, in dem
der Regisseur nachschiebt (`FODDER_BEAT`): sie kommen zum
übrigen Nachschub hinzu, nicht an seiner Stelle. Ohne diese Regel füllt
billiges Kanonenfutter die Reihen langsamer wieder auf, und der Bot hielt als
Templer rund 6 % länger durch. Beide sind gezeichnete Figuren
(`src/art/wicht.ts`, `src/art/feuerteufel.ts`). Der Feuerball ist eine Bewegung
des Feuerteufels (`ball`), in acht Richtungen gemalt wie er selbst; `Shots` holt
sich das Bild über `drawBall()` aus `draw/bande.ts`.

Die Blutschwingen (`ai/bat.ts`) sind die erste Art, die wirklich in der Höhe unterwegs ist:
bei ihnen ist `Enemy.y` die Flughöhe selbst, nicht der Boden darunter.
`soar()` führt sie – über dem Boden bzw. dem Kopf des Spielers, über
Mäuerchen hinweg, unter Gewölben hindurch (`air()` schaut dafür ein Stück
voraus) –, `step()` lässt sie kreisen, schreien und stoßen. Die Arena kennt
dafür ihren Luftraum: `Arena.airBox()` nennt Boden und Decke an einer Stelle,
`airFree()` und `moveAir()` bewegen einen Leib in seiner Höhe, `airLine()`
prüft die freie Flugbahn von Punkt zu Punkt im Raum – gespeist aus zwei
Rastern, `top` (Oberkante niedriger Blöcke bis `FLY_OVER`) und `wall` (was
jeden Schuss aufhält, wie hoch er auch fliegt). `rayHit()` prüft für sie die
Schusslinie im Raum und lässt aus, was steiler über dem Spieler fliegt als der
Bildrand (`aloft()`, `BAT_STEEP`). Damit das kein Versteck wird, hält `step()`
die Bahn weiter außen, und von dort oben stößt keine gleich herab
(`BAT_BLIND`). Wo ein Schwarm einfällt, wählt `swoopIn()` – ohne Pforte, mit
Platz nach oben, freier Flugbahn und möglichst vor den Augen des Spielers;
`Game.bat.stoops` speist die Warnpfeile im HUD. Gezeichnet ist sie in
`src/art/blutschwinge.ts`: Die Flughaut ist ein eigener Körper der Puppe (`skin` in
`puppe.ts`), und weil man sie von unten sieht, hat ihre `Figur` für jede Bewegung einen
eigenen Blickwinkel. Wer sie im Flug trifft, sieht sie wirklich fallen (`air` in
`FALLS`, `draw/bande.ts`). Anders als die Wichte sind die
Blutschwingen keine Beigabe: ein Schwarm kostet den Regisseur so viel wie
zweieinhalb Ghule und verbraucht einen vollen Takt. Damit er dafür nicht auch
deren Herzen kostet, lässt jede Blutschwinge halb so oft eines fallen wie ein
Ghul (`BAT_HEART`) – ohne diese Regel hielt der Bot als Märtyrer rund 5 %
kürzer durch (260 s statt 273 s): nicht die Bisse machten es schwerer, sondern
die fehlende Beute. Mit ihr hält er im Klosterhof etwa so lange durch wie
zuvor: als Märtyrer 274 s gegen 273 s, als Templer 549 s gegen 557 s (je 960
Läufe, beides innerhalb der Streuung), als Pilger 1572 s gegen 1523 s (je
1120 Läufe, +3 % – am Rand der Streuung). Zwei Arenen macht der Schwarm
messbar härter (Templer, je 480 Läufe): die Hölle (391 s gegen 425 s) und die
Frostwarte (452 s gegen 481 s) – beides Arenen, in denen schon die Umgebung
viel austeilt. Seine Bisse, knapp 3 Leben je Minute, kommen dort zum übrigen
Schaden hinzu. In der Krypta (454 s gegen 460 s) und den anderen Arenen
bleibt der Unterschied innerhalb der Streuung. Von rund 33 Stößen je
Templer-Partie trifft ihn jeder vierzehnte, knapp die Hälfte fängt er im
Sturz ab; ohne den Sprung trifft etwa jeder sechste. Ihre Klänge stehen in
`src/audio.ts` (`flutter()`, `screech()`, `stoop()`, `batDie()`) und in
`src/klang/blutschwinge.ts` (schlucken, aufschlagen, platzen).

Der Marodeur macht das Spiel weder schwerer noch leichter als der Gegner, dessen Platz er einnahm: je Stand 624 Partien in
Gruft, Krypta, Beinhaus, Sturmfeste und Hölle, mit dem schwachen und dem starken Schützen von `npm run balance`, und nach dem
Umbau der ersten drei Arenen dort noch einmal je 648 mit dem schwachen. Bei der längsten Messreihe jeder Arena lag der Unterschied
innerhalb der Streuung; kürzere (48 bis 72 Partien) schlugen mal nach oben, mal nach unten aus. Der Bot hört allerdings das
Zischen nicht: Er stößt sich erst zur Seite, wenn die Kugel schon fliegt. Die Werte stehen in `ENEMIES` (`src/game/data/enemies.ts`), die Kugel, das Laden und das Pulver oben in `src/game/ai/marauder.ts`.

Das Gerippe kommt zusätzlich und macht das Spiel trotzdem nicht messbar schwerer. Über alle neun Arenen schaffte der schwache
Schütze 7,8 Wellen ohne und 7,7 mit ihm (je 432 Partien), der starke 11,0 und 10,7 (je 288). Der Anteil der Partien, die vor
dem Ende der achten Welle endeten, stieg von 53 auf 55 % (±3) und von 8 auf 11 % (±2), beides innerhalb der Streuung. Klamm und
Frostwarte, die dabei am weitesten auseinanderlagen, unterschieden sich in einer zweiten Messung gar nicht mehr (je 72 Partien).
Auch hier hört der Bot nicht, wenn es durchspannt. Die Werte stehen in `ENEMIES`, Feuerstoß und Rolle oben in `src/game/ai/rattler.ts`.

Ein Schwierigkeitsgrad ist eine Zeile in `DIFFICULTIES`
(`src/game/difficulty.ts`): Leben und Lebenslichter zu Beginn, dazu Faktoren
für eingesteckten Schaden, Nachschub, Tempo der Brut, Anstieg, Zorn, Leben des
Fürsten, Beute, Preis der Seelenschale und Abkühlen des Rauschs. Das Spiel
kennt keine Sonderfälle je Stufe, es rechnet nur mit diesen Zahlen. Bestwerte
liegen je Arena und Stufe im `localStorage`; der Templer (`DIFF_LEGACY`) behält
die Schlüssel aus der Zeit vor den Stufen.

Dazu kommt die Grundschwierigkeit der Arena, eine Zahl je Arena in `ARENA_GRADE` (dieselbe Datei; `GRADE` sagt, was ein
Punkt ausmacht). `inArena()` verrechnet sie beim Start der Partie mit der Stufe, danach kennt das Spiel nur noch
`g.diff`. Die Zahlen sind nach Bot-Messungen gesetzt und steigen nicht der Reihe nach, weil die Arenen verschieden viel
Auslauf bieten. `&grund=N` probiert eine andere aus, auch mit `npm run balance -- labor --mit='grund=4'`.

Glut ist Teil des Gitters: Läufer bekommen ein eigenes Wegfeld, das sie nie
betritt (`flowWalk`), Flieger nehmen das direkte (`flow`). Den Glutschein
berechnet die Arena einmal als Lichtkarte; der Level-Shader liest sie aus
derselben Textur wie die Deckenverschattung, Sprites bekommen ihn auf der CPU.

Höhen stehen in einer zweiten Karte (`heights`), Zeile für Zeile parallel zur
ersten: je Zelle eine Ziffer in Viertelschritten (`4` = eine Einheit). Eine
Treppenzelle steigt in ihre Richtung um eine halbe Einheit an – gezeichnet in
vier Stufen, begangen als Rampe; alles andere über 0,3 ist eine Kante. Daraus
baut die Arena die Stirnflächen von Stufen, Terrassen und Ufern und eine
gerichtete Wegmaske (`walkMask`): Läufer kommen hinunter überall, hinauf nur
über Treppen, und ihr Wegfeld (`flowWalk`) weiß das. Schüsse und Blicke
prüfen das Gelände in drei Dimensionen (`sight`, `rayLevel`), Körper stehen
auf dem höchsten Boden unter sich (`groundBox`). Arenen ohne Höhenkarte
bleiben eben und rechnen wie zuvor. Spiegelgleiche Karten wie die Stufenstadt
schreibt man nur zur Hälfte (`mirror`).

Wasser ist wie Glut ein abgesenkter Boden, nur harmlos: es bremst, schimmert
über dieselbe Lichtkarte und fließt im Shader texelweise. `shade` regelt je
Zelle das Himmelslicht – 1 unter freiem Himmel, 0 unter Dächern, darunter für
Gassen, in die kaum Mondlicht fällt; die Übergänge weicht die Arena selbst
auf, und Sprites bekommen denselben Wert auf der CPU. Die Flut ist eine
zweite Bodenfläche, die in Arenen des Flutfürsten unsichtbar auf jedem tiefen
Boden liegt: der Vertex-Shader hebt sie auf den Pegel (`uFlood`), der
Fragment-Shader lässt sie am Saum gerastert auslaufen.

Das Unwetter schaltet eine Arena mit `storm: true` ein. Wo es regnet und
einschlägt, muss niemand eintragen: die Arena merkt sich jede begehbare Zelle
ohne Decke (`Arena.sky`) – dort fällt Regen, nur dort kündigt `Storm.call()`
einen Blitz an, und nur wer dort steht, wird getroffen. Zellen mit `rod` sind
Blitzableiter (`Arena.rods`), zusammenhängendes Wasser findet `Arena.pool()`.
Der Regen ist ein Kasten aus Fäden, der mit der Kamera wandert, aber an der
Welt hängt; über überdachten Zellen fällt keiner. Den Schein eines Einschlags
gibt `Game.theme()` als Mondlicht weiter – das lässt der Level-Shader ohnehin
nur auf Flächen unter freiem Himmel, Dächer werfen also von selbst Schatten.
Der Himmel bekommt mit `Theme.storm` eine Wolkendecke (gerastertes Rauschen
auf einer Ebene über der Kamera, vom Wind getrieben), Wetterleuchten aus einer
Richtung und – wo die Karte an eine Klippe grenzt – statt des Gebirgskamms die
See. Die Farben dafür stehen in den Feldern des Nordlichts.

Fallgitter brauchen keine eigene Karte: Zellen mit `gate` sind Durchgänge,
benachbarte bilden ein Gitter, und die Arena findet selbst heraus, welche
Räume es verbindet. `Arena.planGates()` zieht für jeden Wechsel einen
zufälligen Spannbaum über die Räume – dessen Gitter bleiben offen, von den
übrigen fallen so viele wie gewünscht. Ist ein Gitter unten, steht es in
`solid` (hält Spieler, Läufer und Speier auf), aber nie in `shot` (Kugeln und
Blicke gehen durch); `hard` kennt nur die Mauern, und danach richten sich die
Irrlichter (`flowSlip`). Gezeichnet werden die Gitter nicht im Level-Mesh,
sondern jedes Bild neu als senkrechte Sprite-Flächen (`SpriteBatch.wallQuad`).

Eissiegel sind dieselben Durchgänge, nur mit einer Nummer (`seal: 3` an der
Zelle): alle Tore mit derselben Nummer gehören zu einem Siegel und bersten
gemeinsam. Die Reihenfolge, die Namen und die nötigen Abschüsse stehen in
`ArenaDef.seals`; `Seals.charge()` zählt mit, `Seals.burst()` öffnet. Anders
als ein Fallgitter ist ein Siegel massiv – es steht auch in `shot` und `hard`.
Solange Siegel zu sind, flutet die Arena vom Startpunkt aus, was erreichbar
ist (`Arena.reachable`), und nur dort erscheint Brut; mit jedem Siegel wird
neu geflutet. Gezeichnet wird der Pfropf wie ein Gitter als Sprite-Fläche, in
drei Stadien vom glatten bis zum gesprungenen Eis.

Schnee schaltet eine Arena mit `snow: true` ein und nutzt dieselbe Himmelskarte
wie der Regen: ein Kasten aus Flocken, der mit der Kamera wandert, an der Welt
hängt und mit dem Wind driftet; je stärker der Wind, desto mehr werden aus den
Punkten Striche. Schneebö und Whiteout sind ein einziger Wert (`Snow.white`),
den `Game.theme()` in Nebel und Himmel mischt. Blankes Eis ist nur ein
Zellenmerkmal (`ice`): auf solchen Zellen bekommen Spieler und Läufer weniger
Haftung und der Rückstoß klingt langsamer ab – mehr steckt nicht dahinter.
`Theme.sky.peaks` tauscht den gotischen Kamm am Horizont gegen ein
verschneites Gebirge, und `lightReach` lässt in sehr großen Arenen ferne
Lichter früher ausblenden, damit die 64 Lichter für die Umgebung reichen.

Der Funkenflug der Hölle (`embers: true`) nutzt wieder dieselbe Himmelskarte:
ein Kasten aus Funken um die Kamera, die bei ruhigem Himmel träge aufsteigen
und im Sturm als Striche mit dem Wind herabjagen. Der Funkensturm ist ein
einziger Wert (`Hell.fury`), den `Game.theme()` in Nebel, Grundlicht und
Himmel mischt; `Theme.sky.hell` schaltet den Höllenhimmel ein (schwarze Sonne
mit Flammenkranz, Aschewolken, Vulkane am Horizont, Funken) und lässt ihn über
1 hinaus wüten (Ausbrüche, Lavabomben). Glutbrocken (`Hell.call()`)
fallen wie die Blitze nur auf Zellen unter freiem Himmel und treffen nur, wer
dort steht; die Glut auf der Haut ist `Hell.sear`. Anders als in der Krypta
liegt die Lava hier auf mehreren Höhenstufen – ihre Oberfläche kennt
`Arena.surfaceAt()`. Mit `flanks` zeigen hohe Mauern, die auf verschieden
hohen Sockeln nebeneinanderstehen (die Kraterwand über drei Terrassen), ihre
Flanke zur niedrigeren Nachbarin, statt dort durchsichtig zu sein.

Das Tech-Labor tippt seine Karte nicht als ASCII, sondern setzt sie aus
Rechtecken zusammen (`planLab()` in `src/game/arenas/labor.ts`): Hallen, Korridore
und Nebenräume werden als Kästen eingetragen und an beiden Achsen gespiegelt;
dabei fallen die Versuchstanks (`ArenaDef.tanks`), die Laserschranken
(`ArenaDef.lasers`), Deckenleuchten und Sektorschilder gleich mit ab.
`CellType.roofTex` gibt niedrigen Blöcken (Sockel, Tische) eine eigene
Deckfläche. Die Schranken stehen nicht im Gitter: `Lab.update()` schaltet
sie reihum, prüft Spieler und Brut gegen die Strecke von Sender zu Sender und
zeichnet die Strahlen jedes Bild neu als additive Bänder (`FxBatch.beam`) –
ebenso den Schneidstrahl des Fürsten, dessen Arme jedes Bild neu bis zur
nächsten Mauer vermessen werden. Für die Abriegelung flutet das Spiel einmal
alle Zellen, ohne eine Schwelle zu überschreiten (`Lab.sector`): daraus
ergibt sich, in welchem Sektor der Spieler steht und wo sein Nachschub
erscheint. Der Alarm ist wie Whiteout und Funkensturm ein einziger Wert
(`Lab.alarm`), den `Game.theme()` in Nebel und Grundlicht mischt; die
Deckenleuchten färben sich über denselben Wert rot. `Lab.laserNear()` sagt
Bot und Radar, wo es brennt oder gleich brennen wird. In den
Kachelstapel der Grafikkarte kommen mit jeder Karte nur die Kacheln, die sie
benutzt (`Renderer.setLevel()`): zugesichert sind dort nur 256 Lagen.

Auch die Nebelklamm entsteht aus Rechtecken und Ovalen (`planKlamm()`), dazu
bekommt jede Zelle einen Bereich (`KZ`), der Mauerwerk, Boden, Decke und
Mauerhöhe vorgibt. Am Ende rechnet der Plan ein Höhenfeld für alles, worüber
kein Himmel steht – Fels, aber auch Höhlen, Gänge und Arkaden: am Rand eines
Hofs steht das Gebirge so hoch wie dessen Mauer (in der Klamm gezackt),
dahinter steigt es in Stufen an. Damit das von jedem Hof aus lückenlos
aussieht, gibt es `CellType.over` („Fels über dem Dach“): eine überdachte
Zelle zählt für die Flanken (`flanks`) als Mauer dieser Höhe. Jede Mauer zeigt
dem Raum davor dessen Mauerwerk und darüber den Fels – die Textur wird je
Blickrichtung gewählt. Die Sprites der Klamm stehen in `src/art/klamm.ts` und
`src/art/deko/klamm.ts`.

Auch die Walstatt entsteht in Code (`arenas/walstatt.ts`: Boden, Höhen, Bauten;
`walstatt-koerper.ts`: Leviathan, Schiffe und Turm als Flächennetze über den
Zellen, nur zum Ansehen; `walstatt-kulisse.ts`: was herumsteht und hängt). Die
Spitze des Leuchtturms ist eine Lampe mit Schatten (`ArenaDef.fanal`): Weil sie
stillsteht und nur ihr Strahl sich dreht, rechnet `fanalkarte.ts` einmal beim
Laden aus, bis in welche Höhe jeder Punkt der Karte im Schatten liegt – vier
Texel je Zelle, im zweiten Kanal der dünne Schatten von Rippen und Masten
(`rods`). Der Shader fragt diese Karte je Pixel (`fanalAt` in
`src/gfx/shaders.ts`: Wände, Böden, Figuren und der Dunst in der Luft), das Spiel
fragt sie mit `Fanal.lit()`, der Bot und das Radar mit `Fanal.shelter`: Was man
im Licht stehen sieht, steht auch für die Regeln im Licht (nur die dünnen
Schatten aus dem zweiten Kanal schützen niemanden).

Finster ist eine Zelle mit `dark` (`Arena.darkAt()`): dorthin dringt kein
Himmelslicht, und `Torch.update()` schaltet die Lampe ein. Ihre drei Köpfe
(`HEADS` in `mechanics/torch.ts`: Platz, Richtung, Kegel, Farbe, Feder) sind die
einzigen Spotlichter des Renderers (`LightSet.spot`, höchstens `MAX_SPOTS`): Kegel
mit weichem Rand, die wie die Punktlichter je Texel gerechnet werden. Wie weit sie
ausschlagen, regelt auch die Einstellung „Wackeln“. Figuren bekommen sonst einen
Lichtwert fürs ganze Bild (`LightSet.sample`); die Lampe fällt auf sie wie auf die
Wand Pixel für Pixel (`SpriteBatch.lamp`, `lampOn` im Shader). Türen sind
Zellen mit `door`; benachbarte bilden eine Tür (`Arena.doors`). Geschlossen
stehen sie in `solid`, `shot` und `hard` – die Wegfindung rechnet trotzdem
durch sie hindurch, denn sie gehen ja auf (`Doors.update()`). Gezeichnet
werden sie wie die Fallgitter jedes Bild neu als Sprite-Flächen.

Der Nebel ist eine Karte mit einem Texel je Zelle (Dichte, Farbe, Höhe der
Bank, Helligkeit), die der Fragment-Shader vom Auge bis zum Texel abschreitet
(`mistTo` in `src/gfx/shaders.ts`) – deshalb liegt er wirklich im Raum, statt
nur die Ferne einzufärben, und nimmt das Licht der Lampe an. Wo er zu Hause
ist, steht in `CellType.mist`; für die Flut (`ArenaDef.mistTide`,
`Mist.start()`) misst `Arena.buildMist()` einmal aus, in welcher
Reihenfolge er von dort aus jede offene Zelle erreicht und wo die Glut ihn
fernhält. `Theme.mist` gibt ihm seine beiden Farben, `Theme.glow2` lässt das
Wasser türkis schimmern, obwohl die Arena auch Glut hat, und `lightBudget`
sorgt dafür, dass von den gut 130 Lichtern immer nur die nächsten brennen.

Damit die Monster sich auch ohne ihre Glut vom Hintergrund abheben, stimmt `standOut()` (`src/game/draw/kontrast.ts`)
jedes kurz vor dem Zeichnen ab: Von weitem hat das Licht auf ihm eine Untergrenze (`floor`), und der Sprite-Shader
legt einen ein Pixel breiten Saum um den Umriss – im Dunkeln hell, kühl in den heißen Arenen und warm in den
kalten (`rimColor()`), an hellen Orten dunkel; im Glutlicht der Hölle bleibt er hell. Gezeichnet ist dafür nichts neu, es gilt für alle, auch für künftige.
Aus der Nähe nimmt beides ab. Der verborgene Alb, Sterbende und Taumelnde bekommen nichts davon, und in der
Finsternis bleibt nur ein Rest. Wie stark beides ist, steht je Stufe der Einstellung `GEGNERKONTRAST` (gemerkt unter `kontrast`: 0 bis 2) in `LEVELS`.

### Hilfen zum Testen (URL-Parameter)

- `?arena=2` (oder `?arena=krypta`, `?arena=beinhaus`, `?arena=stufenstadt`,
  `?arena=sturmfeste`, `?arena=frostwarte`, `?arena=hoelle`, `?arena=labor`, `?arena=klamm`,
  `?arena=walstatt`) – startet in dieser Arena, auch wenn sie noch gesperrt ist; `?unlock` öffnet für diesen Besuch
  alle Arenen
- `?stufe=1` (oder `?stufe=novize`, `pilger`, `templer`, `maertyrer`) – wählt
  für diesen Besuch den Schwierigkeitsgrad
- `?modus=turm` – startet im Turmsturm (ohne etwas zu merken); `&etage=2` beginnt auf dieser Etage (und wählt
  den Modus gleich mit), `&doppel` gibt einem gleich beide Pistolen, `&flinte` die Flinte, `&mp` die Maschinenpistole (`&mp=2`: beide). `?bot`, `&t=`, `?sim`, `&at=`, `?zoo=leer`, `&nohud` und `&debug` gelten dort wie in den
  Arenen (`game.rules.raise()` löst den Alarm aus); die Schalter für Wellen, Fürst, Vorzeichen, Rotten und Wetter
  sind für die Arenen gedacht
- `?bot` – Autopilot spielt; `?bot&t=60` spult 60 Sekunden vor (was kommen darf –
  `&nur`, `&ohne`, `&kern`, `&waffe` – gilt dabei von Anfang an; Vorzeichen, Male,
  Rotte und Wetter kommen danach)
- `&welle=8` – die Partie beginnt mit dieser Welle; `&pakt=glass` stellt jede Welle, für die der
  Altar ihn anbieten dürfte, unter diesen Pakt, samt Lohn (`haste`, `glass`, `dearth`, `host`, `brutes`, `marks`); `&grund=3` setzt die Grundschwierigkeit der Arena (alle drei nur mit
  `?bot` oder `?sim`)
- `?sieg` – jede Partie beginnt damit, dass die Arena eben bezwungen ist: das Tor öffnet sich (`?sieg=4`: es ist schon vier
  Sekunden her). Geht von Hand – gemerkt wird davon nichts – und mit `?bot`, der dann hindurchgeht
- `?bot&boss` – der Fürst erwacht sofort; `?bot&segen` zeigt die Segenswahl;
  `&perk=vamp,ward` gibt der Partie diese Segen gleich mit
- `?mut=dark` – jede Welle steht unter diesem Vorzeichen, auch wenn man selbst spielt; mit `&t=` erst nach dem Vorspulen (`gold`, `swarm`,
  `dark`, `brittle`, `fever`, `hunt`, `powder`, `cores`, `marked`); `&elite`
  zeichnet alle Monster, die gerade da sind (`&elite=shield` mit einem
  bestimmten Mal); `&taumel` lässt sie alle taumeln, bereit für den Gnadenstoß; `&front` lässt in der Sturmfeste gleich die Gewitterfront
  aufziehen (`&front=20`: sie tobt 20 Sekunden), `&whiteout` in der Frostwarte
  den Whiteout (`&whiteout=20` ebenso); `&siegel=auf` bricht dort alle
  Eissiegel sofort; `&funkensturm` lässt in der Hölle gleich den Funkensturm
  losbrechen (`&funkensturm=20`: er tobt 20 Sekunden); `&alarm` löst im
  Tech-Labor gleich die Abriegelung aus (`&alarm=20`: sie dauert 20 Sekunden),
  `&strahl` lässt den Maschinenfürsten – so einer da ist, etwa mit `?zoo=lord` –
  den Schneidstrahl zünden (`&strahl=heiss`: er brennt schon); `&nebel` lässt
  in der Nebelklamm gleich die Nebelflut steigen (`&nebel=30`: sie steht 30
  Sekunden); `&totenlicht` lässt auf der Walstatt gleich das Horn heulen
  (`&totenlicht=20`: die Lampe sucht 20 Sekunden lang)
- `&nur=toad` – nur diese Art kommt als Nachschub (`leaper` = Häscher,
  `wraith` = Schemen, `toad` = Unke, `ringer` = Glöckner, `marauder` = Marodeur, `rattler` = Gerippe,
  `revenant` = Wiedergänger, `alb`, `basilisk`, `banshee` = Klageweib,
  `flayer` = Schinder, `imp` = Wicht, `pyro` = Feuerteufel, `bat` =
  Blutschwinge, `maw` = Rippenmaul, ebenso `grunt`, `skull`, `spitter`, `bloater`, `brute`);
  `&ohne=wraith,marauder`
  lässt Arten weg (`thief` = kein Langfinger); `&dieb` schickt sofort einen
  Langfinger, `&rotte=wache` eine Rotte (`meute`, `wache`, `spuk`, `gelaeut`,
  `haufen`, `zug`, `grab`, `albdruck`, `tanz`, `gericht`, `gewimmel`, `brand`,
  `schwarm`, `schlachtbank`, `trommel`; ohne Namen irgendeine)
- `&kern=saw` – nur noch dieser Kern (`split`, `arc`, `burn`, `frost`, `blast`,
  `ghost`, `saw`, `pull`); mit `?bot` und `?zoo` ist er gleich geladen
- `&waffe=rocket` – nur noch diese Sonderwaffe (`shotgun`, `chainsaw`,
  `launcher`, `plasma`, `rocket`); mit `?bot` und `?zoo` ist sie gleich in der
  Hand. `&waffe=aus`: es kommen keine Sonderwaffen
- `?waffen=neu` – in jeder Arena [das Relikt](#das-relikt-probe-im-klosterhof), `?waffen=alt` in keiner; ohne den Schalter hat es nur der
  Klosterhof. Ausprobieren lässt es sich auch ohne Bot: `&wuchs=4` (hält es auf dieser Stufe, 1 bis 4), `&kern=arc` (`arc`, `blast`, `plasma`, `saw`, `lead`,
  `burn`) und `&perk=twin,calm`. `&waffe=` gilt nur mit dem alten Arsenal
- `?zoo` – stellt alle Monster und jede Beute nebeneinander auf (`?zoo=neu`: Häscher, Schemen,
  Unke, Glöckner, der Marodeur mit seinen beiden Flaschenteufeln und der Langfinger; `?zoo=grauen`: Wiedergänger – einer
  davon als Haufen Gebein –, Alb (enttarnt), Basilisk, Klageweib und Schinder; `?zoo=wichte`: ein
  Rudel Wichte und zwei Feuerteufel; `?zoo=schwarm`: sechs Blutschwingen – drei im Kreisen,
  eine im Schrei, eine im Sturz, eine benommen; `?zoo=ghul`, `?zoo=koloss`, `?zoo=speier`, `?zoo=blaehling`, `?zoo=irrlicht`, `?zoo=haescher`, `?zoo=wicht`, `?zoo=feuerteufel`, `?zoo=blutschwinge`, `?zoo=wiedergaenger`, `?zoo=schinder`, `?zoo=gloeckner`, `?zoo=klageweib`, `?zoo=basilisk`, `?zoo=alb`, `?zoo=schemen`, `?zoo=unke`, `?zoo=marodeur`, `?zoo=flaschenteufel`, `?zoo=gerippe`, `?zoo=rippenmaul`: einer davon in allen
  Bewegungen; `?zoo=fuerst`: ebenso der Fürst, alle paar Sekunden ein anderer der zehn; `?zoo=lord`: zum Zoo dazu der Fürst,
  `?zoo=male`: jedes mit einem Mal, `?zoo=glut`: Glutsäulen in vier Stadien,
  `?zoo=blitz`: die Male der Blitze in vier Stadien,
  `?zoo=brocken`: Glutbrocken der Hölle in vier Stadien samt zwei Brandherden (ohne Monster),
  `?zoo=waffen`: die fünf Sonderwaffen am Boden, `?zoo=bande`: Schläger, Schütze, Söldner, Gardist und Brecher des
  Turmsturms im Gang und im Angriff, `?zoo=schlaeger`, `?zoo=schuetze`, `?zoo=soeldner`, `?zoo=gardist`, `?zoo=brecher`:
  einer von ihnen in allen Bewegungen (am besten mit `&modus=turm&etage=0`), `?zoo=leer`: nur die Arena)
- `&at=16,27,-90` – stellt den Spieler an diese Stelle (x, z, Blickrichtung in
  Grad); `&gitter=zu` lässt alle Fallgitter herab; `&nohud` blendet das HUD
  aus (für Bilder). In der Nebelklamm laufen nach `&at` noch ein paar
  Schritte Spielzeit, damit die Lampe brennt und Türen offen stehen
- `&visier` – schaltet für diesen Besuch das Helm-Visier ein (`&visier=0`:
  aus), gleich was eingestellt ist
- `?sim=5` – spielt 5 Partien im Zeitraffer, Ergebnis in der Konsole (mit `?modus=turm` den Turm von der
  gewählten Etage an bis oben; dort steht am Ende jeder Zeile `etage=2/oben`: bis hierhin kam der Bot, und der
  Turm ist bezwungen – sonst `gesichert`, wenn nur der Aufzug noch fehlte, oder `besetzt`)
  (`&cores=0` / `&alt=0` / `&dash=0`: der Bot ignoriert Kerne, die Entladung
  bzw. den Schub; `&rammen=0`: er benutzt ihn nur zum Ausweichen; `&arena=2` für die Glutkrypta, `&arena=3` fürs Beinhaus,
  `&arena=4` für die Stufenstadt, `&arena=5` für die Sturmfeste, `&arena=6` für die Frostwarte, `&arena=7` für die Hölle, `&arena=8` für das Tech-Labor, `&arena=9` für die Nebelklamm, `&arena=10` für die Walstatt; `&stufe=...` und `&perk=...` wie oben;
  `&simmax=1800` lässt eine Partie höchstens so viele Sekunden dauern, sonst
  900; `&kern=frost` misst einen Kern allein, `&waffe=plasma` eine Sonderwaffe,
  `&waffe=aus` die Partie ohne; `&turn=1.6&noise=0.3` macht den Bot zu einem
  mäßigen Schützen – Drehtempo in rad/s und Streuung beim Zielen;
  `&flucht=300` ist die Fluchtprobe: ab Sekunde 300 hört er zwölf Sekunden
  lang auf zu schießen und rennt zu einer fernen Stelle, `flucht` nennt dann
  je Sekunde, was ihm im Umkreis von 7 / 12 Schritt folgt und wie viele
  insgesamt leben; `&verlauf` hängt den Verlauf der Partie an, `&verlauf=10`
  in Abschnitten von zehn Sekunden statt einer Minute: `verlauf` nennt je
  Abschnitt eingesteckten Schaden / Kills / mittlere Rausch-Stufe / Anteil der
  Zeit ohne Kill seit über 2,5 s (Leerlauf, in %) / Heilung / Zahl der Treffer /
  schwersten Treffer; `halt`, was den Nachschub aufgehalten hat – Anteile in %
  in der Reihenfolge von `Director.hold`, dann die mittlere Zahl Lebender, der
  Anteil der Zeit mit Fürst und die mittleren Kosten je Monster; `takt` das
  mittlere Gedränge je Sechstel der Welle (nach ihrem Fortschritt, ohne Pausen), vor und
  ab Minute 8; `fürstkampf`
  Dauer, Kills je Minute, Rausch, Leerlauf und Lebende ohne | mit Fürst; `ende`
  das Leben drei Sekunden vor dem Tod, den schwersten Treffer in dieser Zeit,
  die Monster im Umkreis von vier Schritt und das höchste Leben). In der
  Ausgabe stehen u. a.
  `geschafft` (Wellen), `bezwungen` (alle, damit endet die Partie) und `wellen` (je Welle Dauer in Sekunden ohne die Pause : längste Zeit ohne Monster : meiste
  zugleich : wie viele die nächste noch erlebten – das muss 0 sein),
  `gedränge` (je fünf Minuten: Monster im Umkreis von 7 Schritt im Mittel, nach
  dem `^` das 95. Perzentil, nach dem `/` die mittlere Zahl Lebender), `zurück`
  (abgehängte Monster, die die Gruft zurückgeholt hat),
  `kerne` (geladene Kerne je Art), `waffen` (aufgehobene Sonderwaffen je Art), `nova` (Kern-Entladungen), `sprung` (Schübe), `rammen` (Gerammte /
  dabei Getötete / Einschläge / vom Domino Umgerissene), `gnade` (Taumelnde / davon Große /
  Gnadenstöße / Leben dafür / vom Schlachtfest Angesteckte), `altar` (Segen aus der Seelenschale),
  `kraft` (aufgesammelte Kraftgaben), `licht` (gefundene Lebenslichter /
  abgewendete Tode), `dieb` (erlegte / gesichtete Langfinger), `galle`
  (Schläge durch Pfützen der Unken), `eigentor` (Monster, die an Galle,
  unter einem Häscher, am Blitz oder unter einem Glutbrocken starben), `blitz` (vom Blitz erschlagene
  Monster / Treffer am Spieler), `funken` (Funkenstürme / wie oft der Spieler
  Feuer fing), `brocken` (vom Glutbrocken erschlagene Monster / Treffer am
  Spieler), `brand` (Schläge durch Brandherde), `laser` (von Laserschranken
  zerschnittene Monster / Treffer am Spieler), `tanks` (geborstene Versuchstanks /
  was dabei fiel), `alarm` (Abriegelungen), `strahl` (vom Schneidstrahl
  zerschnittene Monster / Treffer am Spieler), `nebel` (Nebelfluten), `lampe` (wie oft die
  Taschenlampe anging), `türen` (wie oft eine Steintür auffuhr), `siegel` (Sekunde, in der jedes Eissiegel
  brach), `rotten` (eingezogene / zersprengte Rotten), `grauen` (aufgestandene
  Wiedergänger / abgeschossene Klageschreie / Hakentreffer / gebrochene Blicke),
  `feuer` (geworfene Feuerbälle / davon in die Brut gegangen / Monster, die
  einer auf der Stelle erschlug), `sturz` (Sturzflüge der Blutschwingen / Bisse
  / im Sturz abgefangene), `marodeur` (Schüsse / Kugeln, die in die Brut gingen / vom eigenen
  Pulver zerrissene / befreite Flaschenteufel), `gerippe` (Feuerstöße / Rollen / wie oft es danach stehen blieb),
  `schaden` (eingesteckter Schaden je Quelle: die Art des Monsters oder des
  Geschosses – `curse` sind die Flüche des Fürsten, `knall` platzende
  Blählinge, `haken` der Haken des Schinders, `wail` der Klageschrei, `fire`
  der Feuerball) und
  `brut` (wie viele von jeder Art angetreten sind). Schaden geteilt durch Köpfe
  zeigt, ob eine Art ihren Preis wert ist. Richtwert für die Abstimmung im
  Klosterhof (mit `&simmax=3600`, aus der Zeit, als Arenen noch kein Ende hatten): der Bot hält als Märtyrer rund 15 Minuten
  durch (9 Wellen), als Templer rund 28 (14), als Pilger über 50 (24). Er zielt besser als
  ein Mensch: mit `&turn=1.6&noise=0.3` schafft er als Templer
  gut 5 Wellen in 12 Minuten, als Pilger rund 15 in gut 30. (Das ist vor dem Rammen gemessen. Seitdem kommt er als
  Templer weiter: schlecht gezielt etwa eine Welle, gut gezielt etwa anderthalb.) Die
  Partien streuen stark – erst ab rund hundert je Stufe ist das Mittel auf
  wenige Prozent genau.
- `&debug` – legt die laufende Partie in der Konsole als `game` offen
  (z. B. `game.flood.start()` in der Stufenstadt, `game.storm.start(3, 10)` oder
  `game.storm.call(x, z, 1)` in der Sturmfeste, `game.snow.start(10)` oder
  `game.seals.openAll()` in der Frostwarte, `game.hell.start(3, 12)` oder
  `game.hell.call(x, z, 1.5)` in der Hölle, `game.lab.startLockdown(3, 10)` oder
  `game.lab.castSweep()` im Tech-Labor, `game.mist.start(3, 15)` in der Nebelklamm,
  `game.fanal.start(4, 8)` auf der Walstatt)
- `?debug=art` – zeigt alle erzeugten Grafiken (`&fein`: jede Kachel in ihrer feinen Fassung); `&ab=163` beginnt bei dieser
  Kachel, `&je=4` setzt vier Kacheln lückenlos in eine Zeile (für Bilder aus
  mehreren Kacheln), `&spr=ping` zeigt nur die Sprites, deren Name so anfängt –
  jedes einzeln; `&zoom=3` vergrößert
