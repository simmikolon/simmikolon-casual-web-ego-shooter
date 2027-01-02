# HELLSPAM

![HELLSPAM: gemeißelter Schriftzug mit gehörntem Schädel, von dem Blut tropft](docs/logo/hellspam-logo.gif)

Schneller Arena-Shooter für zwischendurch – läuft komplett im Browser.
Düsterer Klosterhof, bunte Neonlichter, Monster als Pixel-Sprites und eine einzige Waffe,
das [Relikt](#das-relikt), die mit jedem Kill wächst. Jede Welle ist ein Level mit Anfang,
Ende und Pause danach. Wer acht schafft, schaltet die nächste Arena frei, und wer unter dem Blutmond
den Fürsten stürzt, nimmt einen Segen mit. Nach der letzten – je nach Arena der achten oder zwölften, für geübte Spieler zehn
bis zwanzig Minuten – ist die Arena bezwungen, und ein Tor führt hinaus. Zehn Arenen, vier Schwierigkeitsgrade vom
gnädigen Novizen bis zum Märtyrer, jeder mit eigener Bestenliste.

## Spielen

Beim ersten Besuch steht man vor einem verriegelten Tor: Das Spiel ist erst **ab 18** (siehe [Altersabfrage](#altersabfrage)).

Dann wird das Logo geschmiedet: Zwei Augen glimmen im Dunkeln auf, danach schlägt Letter um Letter glühend ein. Jede
Taste und jeder Klick überspringt das. (Töne darf ein Browser erst nach einem Klick oder Tastendruck spielen. Wer gerade am Tor
geantwortet hat, hört den Vorspann also, bei späteren Besuchen bleibt er stumm.) Danach steht die **Startseite** da, mit nur vier
Einträgen: `START GAME`, `THE TOWER`, `DEATHMATCH`, `THE HORDE` und `SETTINGS` (`↑` `↓`, `W` `S`, Steuerkreuz oder Mauszeiger wählen, `Enter`, Leertaste, `A` am
Gamepad oder ein Klick führen aus).

`START GAME` führt zu den **Arenen**: `←` `→` (oder `A` `D`, ein Klick auf die Pfeile oder einen Grabstein) wählt die Arena,
`↑` `↓` (oder `W` `S`, ein Klick auf die Zeile) den Schwierigkeitsgrad. In der Tafel steht zu jeder Stufe, welchen Bestwert und
welche Bestzeit man dort hat. Ein Grabstein in Ketten heißt: noch gesperrt (dann steht unter dem Namen, was fehlt); auf dem einer
bezwungenen Arena liegt ein Schädel. `Enter`, Leertaste, `A` oder `FIGHT` beginnt die Partie, `Esc`, `Q`, `B` oder `BACK` führt
zurück zur Startseite.

`THE TOWER` führt in den Corvin Tower, Etage um Etage nach oben (mehr unter [Der Turm](#der-turm)).

`DEATHMATCH` führt zur Aufstellung für einen Kampf gegen Bots (mehr unter [Deathmatch](#deathmatch)).

`THE HORDE` führt in einen schwarzen Raum ohne Ende. Dort steht auf blankem Obsidian einer der Gegner, daneben eine Tafel mit seinem
Namen, seinen Werten und einem Rat (mehr unter [Der Raum der Brut](#der-raum-der-brut)).

| Eingabe | Aktion |
| --- | --- |
| `W` `A` `S` `D` | laufen |
| Maus | zielen (nur links/rechts, wie bei Doom) |
| Linksklick halten (oder `J`) | feuern |
| Rechtsklick (oder Leertaste) | Entladung – ab Stufe III des Relikts; mit den [klassischen Waffen](#die-klassischen-waffen) der Zweitschuss der Waffe in der Hand |
| `Shift` (oder mittlere Maustaste, `L`) | Schub: ein Satz in Laufrichtung, der rammt, was im Weg steht |
| `R` | nachladen |
| `0` bis `9` / Mausrad | Waffe wechseln, wenn man mit den [klassischen Waffen](#die-klassischen-waffen) spielt |
| `T` | andere Munition in dieselbe Waffe (ebenso) |
| `1` `2` `3` / Maus + Klick | Segen wählen |
| `P` / `Esc` | Pause |
| `A` `D` / `←` `→` / Klick auf die Pfeile | Arena wählen (auf der Seite der Arenen) |
| `W` `S` / `↑` `↓` / `1` – `4` / Klick auf die Zeile | Schwierigkeitsgrad wählen (ebenso) |
| `W` `S`, dann `A` `D` | nach dem Tod: Zeile wählen, dann Arena oder Schwierigkeitsgrad ändern – wie in den Einstellungen; `Enter` führt die Zeile aus, `R` beginnt sofort noch einmal, `Q` führt ins Hauptmenü |
| `M` · `C` · `V` · `F` · `+` `-` | Ton · CRT-Wölbung · Helm-Visier · Vollbild · Maus-Empfindlichkeit |
| `O` / Eintrag der Startseite, Knopf in der Pause | Einstellungen (auf der Seite `GAME` steht auch, welche Taste was tut) |

**Gamepad** (Standardbelegung, wird erkannt, sobald man einen Knopf drückt):
linker Stick läuft, rechter Stick zielt, `RT` (oder `X`) feuert, `A` (oder
`LB`) gibt Schub, `B` (oder `RB`, `LT`) zündet die Entladung oder den Zweitschuss, `Start` pausiert.
In den Menüs wählen Steuerkreuz oder Stick, `A` bestätigt, `B` führt zurück. Treffer,
Rammstöße und Entladungen rumpeln im Pad, wenn Browser und Pad das können. Unter den Menüs steht nirgends, welche Taste
was tut; solange man ein Gamepad benutzt, tragen die Schaltflächen aber dessen Knöpfe. Die Seite `CONTROLLER` der
Einstellungen zeigt ihn gezeichnet und beschriftet: Was man drückt, glüht auf, und die Sticks bewegen sich mit. Darum führt
dort nur `B` zurück, und durch die Zeilen kommt man mit dem Steuerkreuz.

**Einstellungen** (`O`, am Gamepad `Y` oder `Select`, der Eintrag der
Startseite oder der Knopf `SETTINGS` in der Pause; aus dem Spiel heraus wird dabei
pausiert): Zeile mit `W` `S` bzw. Maus wählen, mit `A` `D`, den Pfeilen oder
einem Klick ändern, `Esc` führt zurück. Vier Seiten: `GAME` (Ton, [Waffen](#die-klassischen-waffen), Auto-Feuer, Empfindlichkeit für das Gerät, das man gerade
benutzt), `CONTROLLER`, `VIDEO` und `SHADERS`. Alles bis auf das Vollbild wird im Browser gemerkt.

| Einstellung | Wirkung |
| --- | --- |
| Ton | (auch mit `M`) Effekte und Musik an oder aus |
| Vollbild | (auch mit `F`) Der Browser erlaubt es nur nach einem Klick oder Tastendruck, mit dem Gamepad allein geht es nicht: Dann gilt der Wunsch noch gut eine Sekunde lang für die nächste Taste. Wo der Browser kein Vollbild kennt, fehlt die Zeile. |
| Maus-Empfindlichkeit | 0,2 bis 3,0 (auch mit `+` `-`); gilt auch für den rechten Stick |
| Auto-Feuer | die Waffe feuert von selbst, solange das Fadenkreuz auf einem Monster in Reichweite (16 Schritt; mit dem Kern Brand weniger) liegt und keine Wand dazwischen ist – zwei Klammern neben dem Fadenkreuz leuchten dann auf. Selbst feuern geht weiterhin. |
| Wackeln | wie stark die Kamera bei Treffern, Rückstoß, Rammstößen und Explosionen ruckt und die Taschenlampe schaukelt: aus bis 150 % (Grundeinstellung 100 %). Der rote Bildrand bleibt davon unberührt. |
| Blut | wie viel spritzt, an Boden, Wänden und Decke klebt und von dort heruntertropft: aus bis 200 % (Grundeinstellung 100 % – das ist schon viel). „Aus“ heißt: nur die bunten Funken und die flachen Flecken unter den Toten. Gilt auch für das Logo im Titel. Am Spiel selbst ändert es nichts. |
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
| rechter Rand, oben | Entladung (leuchtet ab Stufe III); mit den klassischen Waffen der Zweitschuss, auf dem Knopf steht, was er tut. Hält man ihn, zieht der Finger den Blick mit |
| rechter Rand, unten | Schub (ein Ring zeigt, wie weit er wieder bereit ist; mit Doppelschub steht dabei, wie viele geladen sind) |
| oben rechts | Pause und Vollbild (Vollbild hält das Bild, wo der Browser es kann, quer fest) |

In den Menüs tippt man einfach auf die Einträge. Hochkant erinnert ein Hinweis
daran, das Gerät quer zu halten. Wird eine Tastatur, Maus oder ein Gamepad
benutzt, verschwindet die Steuerung bis zur nächsten Berührung. Zum Testen am
Desktop: `?touch` zeigt sie von Anfang an (bis zum ersten Klick oder Tastendruck),
`?touch=0` lässt sie auch auf dem Handy weg, bis man den Bildschirm berührt.

### Deathmatch

Jeder gegen jeden, gegen einen bis sieben Bots, nur mit den [klassischen Waffen](#die-klassischen-waffen) – gleich, was in den Einstellungen steht. Auf der
Startseite führt `DEATHMATCH` zur Aufstellung; `↑` `↓` bewegt die Marke, `←` `→` ändert die Zeile. Was man wählt, merkt sich der Browser.

| Zeile | Auswahl |
| --- | --- |
| `ARENA` | die sieben einzelnen Arenen, alle von Anfang an offen (die Level Abstieg und Zwingburg nicht: Sie führen von Station zu Station) |
| `ENEMIES` | 1 bis 7 |
| `SKILL` | `CANNON FODDER`, `MERCENARY`, `VETERAN`, `EXECUTIONER` |
| `ENDS` | `BY KILLS` oder `BY TIME` |
| `LIMIT` | 5, 10, 15, 20, 30, 50 oder 100 Kills, oder 3, 5, 10, 15, 20 oder 30 Minuten |

- **Beute:** Jeder beginnt mit Pistole und Machete. Waffen, Munition und Herzen liegen an festen Plätzen und kommen dort wieder, die schweren seltener. Wer fällt, lässt seine
  Waffe liegen und steht nach rund drei Sekunden anderswo wieder auf, kurz geschützt.
- **Gleiche Regeln für alle:** Ein Söldner hält so viel aus wie man selbst, läuft gleich schnell (auf der Flucht ein wenig schneller) und trägt dieselben Waffen.
- **Die Stufe** ändert, wie gut er zielt, ausweicht, Beute holt und sich versteckt. Dazu zwei Dinge, die gegen jeden gelten, nicht nur gegen den Spieler: wie viel Schaden ihre Treffer machen (65, 70, 75
  und 85 % von dem, was dieselbe Waffe beim Spieler anrichtet) und wie viele zugleich auf denselben schießen (auf den beiden unteren Stufen einer, auf den oberen zwei). Die übrigen
  suchen sich einen anderen oder halten sich zurück – bis er sie selbst trifft.
- **Sie schummeln nicht:** Ein Bot verfolgt nur, wen er sieht – im Blickfeld und ohne Wand dazwischen – oder hört. Verliert er einen aus den Augen, läuft er
  dorthin, wo er ihn zuletzt gesehen hat, sucht dann die Winkel ab, in die man gelaufen sein könnte, und gibt nach einer Weile auf.
- **Sie zielen wie Menschen:** Wen ein Bot neu entdeckt, den verfehlt er erst und findet dann hin. Ganz ruhig wird seine Hand nie: Sie wandert, unter Dauerfeuer und im Laufen mehr, und ein
  Treffer reißt sie weg. Sein Auge hinkt nach, er zielt also dorthin, wo man eben noch war – **wer läuft und Haken schlägt, wird seltener getroffen**. So oft treffen sie einen, der läuft, auf 3 bis 13 Schritt (gemessen, auf ein paar Punkte genau):

  | | Pistole | Uzi | Chaingun | Laser | Plasmagewehr |
  | --- | --- | --- | --- | --- | --- |
  | Kanonenfutter | 20 % | 18 % | 18 % | 13 % | 19 % |
  | Söldner | 15 % | 18 % | 20 % | 18 % | 19 % |
  | Veteran | 39 % | 23 % | 19 % | 20 % | 28 % |
  | Henker | 28 % | 29 % | 24 % | 31 % | 45 % |
- **Sie haben Angst:** Jeder Treffer jagt ihnen welche ein, und je weniger Leben sie noch haben, desto weniger legt sie sich. Wird sie zu groß, rennt er außer Sicht, sucht sich einen
  Winkel, den keiner einsieht, lädt dort nach, holt sich ein Herz und wagt sich erst dann wieder heraus. Schwer verwundet zieht er eine Blutspur hinter sich her: Man kann
  ihm folgen. Die sieben sind verschieden schreckhaft.
- **Das Radar** zeigt nur, wen man gerade sieht oder wer eben geschossen hat.
- **Zählung:** Ein Kill ist ein Punkt. Wer jemanden in die Glut oder in den Abgrund treibt, bekommt ihn gutgeschrieben; wer von selbst hineinfällt, verliert einen. Wellen, Fürsten,
  Segen, Rausch und die Stürme der Arenen gibt es hier nicht, und Bestwerte bleiben, wie sie sind.

### Der Turm

Ein Versuch: Heiligabend im Corvin Tower, ganz unten in der Lobby, und der einzige Weg führt nach oben. Gespielt wird mit den
[klassischen Waffen](#die-klassischen-waffen), anfangs nur mit Pistole und Machete; alles andere liegt auf den Etagen oder ist im Aufzug zu kaufen. Wer fällt, beginnt die Etage noch einmal mit dem, womit er sie betreten hat, auch mit dem Geld.
Und wer aufhört, macht später dort weiter: Mit jeder Fahrt im Aufzug merkt sich der Browser die nächste Etage samt Waffen, Leben, Segen, Geld und Punkten, und nach jedem Kauf im Laden noch einmal. Auf der Seite des Turms steht
dieser Aufstieg dann als erste Wahl (`YOUR CLIMB`); die Schwierigkeit lässt sich dabei ändern.

| Etage | Kampfplätze | Wellen | |
| --- | --- | --- | --- |
| `LOBBY` | Halle | 1 | Marmor, Säulen, Christbaum |
| `FLOOR 02` | Sortierhalle, Zustellung | 2 | die Poststelle: Packpapier und Postblau, Wände aus Fächern, und die Förderbänder laufen noch |
| `FLOOR 04` | Großraumbüro, Kantine | 2 | Neonlicht, Kojen, Büros aus Glas |
| `FLOOR 06` | Wartesaal, Personalakten, Schulungsraum | 3 | die Personalabteilung: Creme und Petrol, Wände aus Schubladen, und die Bewerber sitzen noch da |
| `FLOOR 08` | Becken, Sauna, Ruheraum | 3 | das Bad: Türkis und Rosa, Wasser, Dampf |
| `FLOOR 09` | Saal, Qualitätssicherung | 3 | das Callcenter: ein Saal voller Kojen, jedes Telefon blinkt, und eine Tafel zählt, wer noch in der Leitung ist |
| `FLOOR 11` | Ballsaal, Suite, Speisesaal | 3 | das Hotel: endlose Flure mit Nummern an den Türen, Kronleuchter, ein Ball an Drähten |
| `FLOOR 13` | gelbe Halle, Archiv, Lesesaal | 3 | flackerndes und gar kein Licht, keine Fenster; am Ende `THE ARCHIVIST` |
| `FLOOR 15` | Pumpenhalle, Schaltraum, Kesselhaus | 3 | die Haustechnik: Rohre, Gitterroste, drei glühende Kessel; aus den Ventilen schießt Dampf |
| `FLOOR 17` | Halle der Tanks, Operationssaal, Quarantäne | 3 | die Labore: weiß und giftgrün, die Flure fast nur aus Glas |
| `FLOOR 19` | Walhalle, Quallen, Fütterung | 3 | das Aquarium: Hinter den Fenstern liegt die Tiefsee, und etwas schwimmt um den Turm; am Ende `THE KEEPER` |
| `FLOOR 20` | Zellentrakt, Leitstand, Waffenkammer | 3 | die Sicherheitszentrale: Gitter, Wände aus Schirmen, Geschütze unter der Decke |
| `FLOOR 21` | Kaltgang, Kühlung, Leitstand | 4 | Dunst; in der zweiten Welle fällt der Strom aus |
| `FLOOR 23` | Spielsaal, Tresor, das große Rad | 3 | das Casino: Violett und Gold, dreißig Automaten, keine Fenster; am Ende `THE CROUPIER` |
| `FLOOR 25` | offenes Geschoss, Kran, hinter den Planen | 3 | Rohbau: Baustrahler, Schnee, und wo die Fassade hinsollte, ist nichts |
| `FLOOR 27` | Schalterhalle, Schleuse, Haupttresor | 4 | das Schatzamt: grüner Marmor, Lichtschranken, und hinter der runden Tür Gold bis unter die Decke |
| `FLOOR 28` | Kirchenschiff, Beichte, Orgelempore | 3 | die Kapelle: schwarzer Marmor, Kerzen, farbiges Glas, Glocken an dünnen Ketten |
| `FLOOR 30` | Atrium, Bar, Sammlung, Sitzungssaal | 5 | am Ende `THE CHAIRMAN` |
| `FLOOR 31` | keine | keine | die Lüftung: Nach `THE CHAIRMAN` bleibt der Aufzug stecken, und weiter geht es nur durch die Schächte |
| `FLOOR 32` | Bändersaal, Stromversorgung, `CORVAC` | 3 | der Großrechner: Schwarz und Phosphorgrün, laufende Bänder, und in der Mitte das, was hier denkt |
| `FLOOR 34` | alter Baum, Treibhaus, Hof des Gründers | 3 | der verwilderte Dachgarten unter Glas, davor ein Irrgarten aus Hecken |
| `FLOOR 36` | offene Schächte, Gegengewichte, die großen Räder | 3 | der Maschinenraum der Aufzüge: Ziegel, Fett und Messing, Löcher im Boden und Eisen über dem Kopf |
| `THE ROOF` | Landeplatz | 3 | am Ende `THE LANDLORD` |

- **Flure:** Zwischen den Kampfplätzen liegen verwinkelte Zimmer. Dort kommt keine Welle, aber es wartet etwas darin – und dort liegen Waffen, Munition und Herzen.
- **Kampfplätze:** Hinter dem Spieler fällt das Rolltor; sind die Wellen überstanden, öffnet sich das nächste, zuletzt der Aufzug. Er bringt die Hälfte des fehlenden Lebens zurück.
- **Glas:** Viele Räume trennen nur Scheiben. Man sieht hindurch und schießt hindurch – dann zerspringen sie, und der Weg ist frei, auch für die Brut, die sich
  ihrerseits dagegen wirft. Ein Schub, die Machete und jede Explosion schaffen es auch. Panzerglas zwischen zwei Kampfplätzen und die Fenster nach draußen halten
  (`src/game/turm/glas.ts`).
- **Was hochgeht:** Auf jedem Kampfplatz stehen Gasflaschen, im Labor auch Giftfässer. Ein Treffer genügt, es zischt kurz, dann reißt die Ladung alles im Umkreis mit: die Brut, den
  Spieler, das nächste Fass. Fässer hinterlassen eine ätzende Lache. Die Tanks im Labor bekommen erst Sprünge, dann platzen sie – in jedem dritten lebt es noch, in manchem liegt ein
  Herz (`src/game/turm/sprengt.ts`).
- **Was herunterkommt:** Kronleuchter und Glocken halten ein paar Schüsse aus, die an ihnen enden oder unter ihnen hindurchgehen; dann reißt die Kette. Ein Schatten mit
  glühendem Rand zeigt, wo es einschlägt: Was darunter steht, trifft es schwer, auch den Spieler, und ihr Licht geht mit ihnen aus (`src/game/turm/faellt.ts`).
- **Hinterhalte:** Sie fallen aus der Decke, brechen durch eine Glaswand oder stürmen aus einem Aufzug, den niemand gerufen hat. Vorher warnt etwas: rieselnder Staub und ein wachsender
  Schatten, Risse im Glas, ein Gong. Jeder kommt nur einmal (`src/game/turm/hinterhalt.ts`).
- **Sprinkler:** Ein Schuss auf einen der Köpfe an der Wand, eine Explosion, Feuer oder der Lockdown, und es regnet im ganzen Raum. Feuer geht aus, der Boden wird nass und spiegelt. Wer dann einen
  Schaltkasten zerstört, setzt ihn unter Strom: Es knistert knapp eine Sekunde, dann trifft der Schlag alle, die im Nassen stehen, auch den Spieler – außer im Schub (`src/game/turm/sprinkler.ts`).
- **Der Jäger:** Auf `FLOOR 20` und `FLOOR 36` ist von Anfang an einer hinter dem Spieler her, langsamer als er, aber auch ein Rolltor hält ihn nicht lange auf. Man schießt ihn nieder oder
  lässt Geschütze, Gewichte und offene Schächte die Arbeit tun (`src/game/turm/jaeger.ts`).
- **Durch die Lüftung:** `FLOOR 31` hat weder Kampfplätze noch Wellen. Staub und Papier fliegen zum Ausgang, und solange man unterwegs ist, kommt Brut durch Gitter und Klappen nach, meist von
  hinten (`src/game/turm/lueftung.ts`). Quer im Schacht laufen Ventilatoren: Ein Schuss hält einen kleinen neun Sekunden lang an, den großen am Ausgang muss man kaputtschießen (`propeller.ts`).
- **Das große Becken:** Auf `FLOOR 19` schwimmt der Fürst von Anfang an sichtbar hinter Glas und klopft. Hält es nicht mehr, kommt er mit dem Wasser heraus
  (`src/game/turm/auftritt.ts`).
- **Spielautomaten:** Im Casino ist ein Schuss der Einsatz. Die Walzen laufen, dann kommt Munition, ein Herz oder ein Siegel heraus – oder drei Totenköpfe (die Brut klettert aus der
  Schale) oder drei Bomben. Jeder Automat zahlt einmal, was, ist jedes Mal neu gemischt (`src/game/turm/automaten.ts`).
- **Schaubecken:** Im Aquarium platzen die Becken wie die Tanks im Labor, nur kommt das Wasser mit und wirft um, was davorsteht.
- **Ventile:** In der Haustechnik sitzen Ventile an den Wänden. Ein Treffer, und gut drei Sekunden lang schießt Dampf quer durch den Raum: Er brüht und drückt weg, was im Strahl steht, auch den
  Spieler. Dann braucht der Kessel neun Sekunden, bis das Auge im Ventil wieder leuchtet (`src/game/turm/dampf.ts`).
- **Schaltkästen:** Nach drei Treffern entlädt sich ein Kasten in die nächsten sieben, die er sehen kann – und in den Spieler, wenn er danebensteht.
- **Lichtschranken:** In der Schleuse vor dem Haupttresor gehen sie an und aus. Wer eine berührt, verbrennt sich und löst Alarm aus; ein Schuss auf den
  Sender legt sie still (`src/game/turm/strahlen.ts`). Die runde Tür rollt erst zur Seite, wenn die Schleuse frei ist.
- **Förderbänder:** In der Poststelle trägt das Band, was darauf steht: Pakete, die Brut und den Spieler. Wer fliegt, merkt davon nichts (`src/game/turm/band.ts`).
- **Geschütze:** In der Sicherheitszentrale sucht erst ein Strahl, dann kommt ein kurzer Feuerstoß. Vier Treffer holen ein Geschütz herunter. Oder man bleibt im Leitstand oder im Wachraum kurz am
  Pult stehen: Dann wechseln alle die Seite und halten auf die Brut (`src/game/turm/geschuetz.ts`). Der Lageplan über dem Pult zeigt die ganze Etage und jeden darin (`schirm.ts`).
- **Gegengewichte:** Im Maschinenraum rasselt erst die Kette, und die Platte blinkt, dann kracht das Gewicht herunter: Was darunter steht, trifft es schwer, auch den Spieler
  (`src/game/turm/gewicht.ts`).
- **Offene Schächte:** Wer hineingerät, stürzt ab. Der Spieler kommt wieder, es kostet ihn Leben; die Brut kommt nicht wieder (`src/game/mechanics/leere.ts`, gezeichnet in
  `src/game/turm/schacht.ts`).
- **Aufträge:** Auf etwa jedem dritten Kampfplatz genügt es nicht, alles zu töten. Mal gilt es, in einer Zone zu bleiben (`HOLD THE ZONE`), mal drei Anlagen zu zerstören, die nacheinander
  aufgehen (`SHUT IT DOWN`), mal einen Kurier zu jagen, der mit der Karte für das Rolltor davonrennt (`THE COURIER`), mal auszuhalten, bis der Aufzug da ist (`SURVIVE`). So lange
  rückt Brut nach; das Ziel leuchtet und blinkt auf dem Radar (`src/game/turm/auftrag.ts`).
- **Keycards und Lager:** Auf sechs Etagen liegt neben einem Kampfplatz ein verschlossenes Lager. Einer von denen, die kommen, trägt die Karte; fällt er, fliegt sie einem zu, und die Tür
  geht auf, sobald man davorsteht (`src/game/turm/lager.ts`). Darin liegen ein Segen und eine Waffe oder ein **seltener Kern** für die klassischen Waffen, der bis aufs Dach bleibt:
  Kettenblitz, Explosion oder Feuer bei jedem sechsten bis achten Kill, schnelleres Nachladen, mehr Munition, eine schärfere Machete (`src/game/weapons/kerne.ts`).
- **Geiseln:** In manchen Fluren kniet jemand, der noch lebt. Wer hingeht, ehe die Uhr abläuft, bekommt viel Geld – oder Leben oder einen seltenen Kern und dazu etwas weniger Geld (`src/game/turm/geisel.ts`).
- **Geld:** Wer fällt, bezahlt. Scheine fliegen einem zu, niemand muss sie einsammeln. Dazu gibt es Geld für jede geschaffte Etage, für jede volle Seelenschale und besonders viel für Geiseln. Der Kontostand steht grün
  neben der Zeit; mit den Punkten hat er nichts zu tun (`src/game/turm/kasse.ts`).
- **Der Laden:** Auf jeder Fahrt geht im Aufzug der `COMPANY STORE` auf: Waffen, die man noch nicht hat, Munition und vier Segen zur Wahl. Die Stadt zieht dahinter weiter vorbei, und man hat so viel
  Zeit, wie man will. Wer nichts braucht, drückt einmal auf `CONTINUE` (`src/game/turm/laden.ts`, gezeichnet in `src/hud/laden.ts`).
- **Kameras und Wachräume:** Ab `FLOOR 09` sind Kameras auf den meisten Etagen zu Hause. Wer zu lange im hellen Fleck einer Kamera steht, löst Alarm aus; ein Schuss holt sie herunter
  (`src/game/turm/kamera.ts`). Oder man biegt in den Wachraum ab und bleibt kurz am Pult: Dann gehen Kameras und Lichtschranken aus, und die Geschütze wechseln die Seite (`pult.ts`).
- **Alarm:** Er hat drei Stufen und bleibt die ganze Etage lang bestehen; drei Lampen unter dem Radar zeigen ihn. Erst kommt ein Trupp, dann zwei, beim dritten Mal heißt es `LOCKDOWN`:
  Das Licht geht halb aus, und zwanzig Sekunden lang strömen sie nach. Wer das übersteht, bekommt einen Segen und ein Herz, und danach hat das Haus niemanden mehr. Jede zerschossene
  Kamera senkt die Stufe, das Pult beendet den Alarm ohne Lohn. Jede Etage schickt ihren eigenen Trupp (`src/game/turm/alarm.ts`, `wachdienst` in der Etage).
- **Ineinander:** Je höher, desto mehr davon auf einmal, und es hängt zusammen. Kameras bewachen Geiseln und Haltezonen, und mit den Anlagen eines Saals gehen auch seine Kameras aus. Wer das Pult hat,
  braucht für das Lager keine Karte; läuft dort ein Kurier, trägt er sie. Und manches Lager liegt dort, wo man auf den Aufzug wartet.
- **Wohin es damit geht**, steht in [docs/turm-ideen.md](docs/turm-ideen.md), nach welchen Regeln, in [docs/turm-mechaniken.md](docs/turm-mechaniken.md).
- **Der Hausherr:** Aus den Lautsprechern spricht `MR CORVIN`, auf jeder Etage und im Aufzug, und einmal, wenn man sein Eigentum beschädigt (`src/game/turm/funk.ts`). Dazu hat jede Etage
  ihren eigenen Raumton, und hin und wieder klingelt, tropft oder schreit etwas (`src/klang/raum.ts`).
- **Aufzug:** Zwischen zwei Etagen fährt man neun Sekunden lang (und solange der Laden offen ist) außen am Turm hinauf, in einer Kabine aus Glas, und die Stadt sinkt weg (`src/game/turm/etagen/kabine.ts`, `fahrt.ts`).
- **Aussicht:** Hinter den Fenstern liegt ringsum die Stadt, aus der Höhe der jeweiligen Etage gesehen: unten steht man zwischen den Fassaden, oben darüber, mit Verkehr, Blaulicht
  am Fuß des Turms und Schnee. Ausgerechnet wird sie in `src/art/himmel/hochhaus.ts`, gezeichnet in `src/gfx/himmel/stadt.ts`.
  Nur im Aquarium ist es die Tiefsee (`src/art/himmel/tiefsee.ts`, `src/gfx/himmel/tiefsee.ts`): Lichtschächte, Schwärme, eine versunkene Stadt und das Tier, das in knapp
  anderthalb Minuten einmal herumschwimmt.
- **Bauen:** Eine Etage steht in `src/game/turm/etagen/`, gebaut aus Räumen mit `src/game/turm/bau.ts`; wie sie aussehen, sagt `stile.ts`, den Ablauf führt `turm.ts`. Die Reihe der
  Etagen steht in `etagen/index.ts`; der Spielstand merkt sich das Stockwerk, darum dürfen neue dazwischenkommen.

### Der Raum der Brut

Vom Titel aus sieht man sich an, was einem unten begegnet: alle 22 Arten in der Reihenfolge, in der sie dazukommen, und zuletzt
die sieben Fürsten. Der Himmel ist schwarz, der Boden ist der blanke Obsidian aus der Glutkrypta und spiegelt alles. Wer dran ist,
geht, rennt, holt aus und schlägt zu und dreht sich dabei einmal um sich selbst. Auf der Tafel daneben stehen Leben, Tempo und
Schaden, ab welcher Welle er kommt, wie viele man in Partien schon erlegt hat und wie man ihn übersteht.

`←` `→` (oder `A` `D`, ein Klick auf die Pfeile) blättert, `↑` `↓` bewegt die Marke:

- **`KILL`** ist vorgewählt: Leertaste, `Enter`, `RT` oder ein Klick auf ihn selbst schießt, gehalten feuert man weiter. Er blutet,
  verliert unterwegs Teile, fällt jedes Mal anders, und jeden dritten zerreißt es. Dann steht der nächste auf.
- **`FIGHT`** macht ihn lebendig. Man steht ihm im selben Raum mit dem Relikt gegenüber; ist er gefallen, kommt einer mehr. Sterben
  kann man dort nicht. `Esc` und `BACK TO THE HORDE` führen zurück.
- **`BACK`** (auch `Esc`, `Q`, `B`) führt auf die Startseite.

Was hier fällt, zählt nirgends mit. Der Zähler `SLAIN IN BATTLE` steigt nur in echten Partien (gemerkt je Art unter `erlegt.…`).

### Altersabfrage

Das Spiel zeigt viel Blut und Gewalt, Horror und Lichtblitze. Darum steht vor allem anderen ein eisernes Tor mit einer großen
18 und zwei Antworten:

- `I AM 18` öffnet es. Der Browser merkt sich das (`neongruft.alter`), beim nächsten Mal geht es gleich mit dem Vorspann los.
- `NOT YET` legt Ketten davor. Das gilt, bis der Reiter geschlossen wird, auch nach dem Neuladen.

Beim Entwickeln (`npm run dev`) entfällt das Tor mit den Schaltern zum Testen (`?arena`, `?bot`, `?sim`, `?zoo`, `?debug`,
`?nohud`), im fertig gebauten Spiel nie. `?pforte` stellt es auch dann hin, wenn man schon geantwortet hat. Gezeichnet wird es in
`hud/pforte.ts`, die Regeln stehen in `app/pforte.ts`.

Am Tor und auf der Startseite führen Links zu `public/legal-notice.html` und `public/privacy.html`. **Beide sind Entwürfe:** Was
gelb markiert ist (Name, Anschrift, Hosting-Anbieter …), muss vor der Veröffentlichung eingetragen werden, danach den Kasten
„Entwurf“ und die Zeile mit `noindex` entfernen. Eine solche Abfrage ist eine Selbstauskunft und keine Altersprüfung. Ob sie
reicht und welche Einstufung stimmt, sollte vorher jemand vom Fach ansehen. Eine Kennzeichnung für Jugendschutzprogramme
(`age-de.xml`) fehlt noch: Mit ihr erklärt der Betreiber die Altersstufe für seine Adresse, darum muss sie von ihm kommen.
[Jugendschutzprogramm.de](https://www.jugendschutzprogramm.de/) bietet dafür einen Label-Generator an; die Datei gehört nach
`public/`, damit sie im obersten Verzeichnis der Seite liegt.

**Schwierigkeitsgrade:** Vier Stufen, vorgewählt ist der Pilger. Die Wahl
wird gemerkt; Bestwert und Bestzeit führt das Spiel je Arena **und** Stufe
getrennt (auf der Seite der Arenen stehen alle vier untereinander, beim Ergebnis
der Wert der gespielten Stufe). Arenen schaltet man auf jeder Stufe frei.

| Stufe | Leben | Lebenslichter | Treffer | Brut | Beute | erster Segen am Altar |
| --- | --- | --- | --- | --- | --- | --- |
| Novize | 150 | 2 (höchstens 3) | 70 % Schaden | 15 % weniger, etwas langsamer | reichlich | 72 Seelen |
| Pilger | 120 | 1 (höchstens 2) | 85 % Schaden | 8 % weniger | etwas mehr | 96 Seelen |
| Templer | 100 | – | voll | wie gehabt | wie gehabt | 150 Seelen |
| Märtyrer | 100 | – | 125 % Schaden | 15 % mehr, schneller, steilerer Anstieg, härterer Zorn | karg | 210 Seelen |

Der Templer ist die Gruft, wie sie vor den Stufen war – Bestwerte aus dieser
Zeit gehören ihm. Auf den leichteren Stufen hat der Fürst außerdem weniger
Leben und der Rausch kühlt langsamer ab, beim Märtyrer ist es umgekehrt.

**Der Kniff:** Man trägt eine einzige Waffe, [das Relikt](#das-relikt). Kalt schießt es langsam. Jeder Kill
heizt es auf (der Rausch), und je heißer, desto schneller schießt es und desto größer wird es: Wer am Stück
tötet, trägt bald eine andere Waffe. Ohne Kills kühlt es wieder ab, auch wenn niemand in Sicht ist.
Auch jeder Treffer auf den Fürsten heizt ein wenig.

**Beute:** Die Brut lässt Herzen fallen (öfter, wenn es eng wird) und
gelegentlich eine Kraftgabe – reihum eine der drei:

| Kraftgabe | Wirkung |
| --- | --- |
| Overdrive (gelber Doppelpfeil) | 8 Sekunden voller Rausch |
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
härteren Stufen ist die Schale von vornherein tiefer. Im Turm gibt sie Geld statt
Segen, denn die kauft man dort im Aufzug.

**Kerne:** Nach jeder geschafften Welle kreisen zwei Kerne über dem Altar (die ersten beiden schon in Welle 1); wer an
den Altar tritt, nimmt einen davon. Er bestimmt, wie das Relikt schießt, und bleibt, bis man ihn tauscht. Wer einen
Kern die ersten Male lädt, bekommt in einer Zeile gesagt, was er tut.

**Entladung:** Ab Stufe III lässt sich der Rausch als Schockwelle zünden. Auf Stufe IV ist sie größer und stärker; für
einen Augenblick ist man unverwundbar. Danach ist die Hitze weg, die Stufe fällt nach und nach, und die nächste
Entladung ist frühestens nach 4 Sekunden bereit. Kills durch die Welle heizen gleich wieder etwas auf.

**Kern-Entladung:** Mit einem Kern nimmt die Entladung seine Farbe und sein Wesen an. Das kommt zur Schockwelle
hinzu: Die bleibt, was sie ist, der Notausgang.

| Kern | Kern-Entladung |
| --- | --- |
| `LIGHTNING` (cyan) | **Gewitter:** Blitze schlagen in die Nächsten ein, die noch stehen, und springen weiter |
| `BLAST` (gelb) | **Sperrfeuer:** ein Kranz aus Sprengladungen geht reihum hoch |
| `PLASMA` (rosa) | **Plasmasturm:** Bolzen nach allen Seiten |
| `SAW` (rot) | **Sägenkranz:** Blätter nach allen Seiten |
| `HELLFIRE` (orange) | **Feuersturm:** alles ringsum fängt Feuer |
| `LEAD` (grün) | **Kugelhagel:** Leuchtspuren nach allen Seiten, jede durch alles hindurch |

**Schub** (anderswo in diesem Text auch „Sprung“): Ein kurzer Satz in Laufrichtung (ohne Richtung: nach vorn), alle
1,6 Sekunden bereit – die Leiste über dem Leben zeigt es an. Im Schub ist man
unverwundbar: mitten durch ein Rudel, durch einen Fluchfächer hindurch oder
in der Krypta quer über einen Glutgraben.

**Rammen:** Der Schub ist auch eine Waffe. Was im Weg steht, bekommt ihn ab (4 Schaden):

- **Leichte** (Ghul, Speier, Häscher, Wicht, …) **erschlägt** er, sie fliegen davon.
- **Mittlere** (Gerippe, Unke, …) **wirft** er **um**: Sie überschlagen sich, bleiben gut eine Sekunde liegen
  und rappeln sich wieder auf. Wer dabei ausholte, zielte oder jemanden am Haken hatte, tut es nicht mehr.
- **Schwere** (Koloss, Schinder, Fürst) bleiben stehen und verlieren nur Leben.

Die volle Wucht reicht für drei, jeden weiteren wirft er nur noch um. Kleinvieh zählt dabei nicht mit, und wer hinter
einem steht, bekommt nichts ab: Zum Weglaufen taugt der Schub wie eh und je. Wen man in die Glut rammt, der verbrennt.
Bei jedem Stoß stockt das Bild einen Augenblick, die Kamera ruckt, und jeder weitere klingt höher; ab dem zweiten
zählt eine Zahl am Fadenkreuz mit. Acht Segen bauen den Schub aus (siehe unten).

**Gnadenstoß:** Wer schwer angeschlagen ist, taumelt manchmal: Er leuchtet pulsierend blau, über ihm schwebt ein
blaues Herz, und auf dem Radar blinkt er. Vier Sekunden lang schleppt er sich nur noch dahin (ein Fünftel seines Tempos) und greift nicht
an, danach läuft und kämpft er weiter wie zuvor. Rammt man ihn vorher, zerreißt es ihn, auch einen Koloss, und das lohnt sich:

- **Leben:** Kleine Herzen fliegen einem zu, von Großen zusammen 25, von allen anderen 10; unter 40 % Leben anderthalbmal so viel.
  Danach fällt eine Weile kein gewöhnliches Herz.
- **Schub:** Er ist sofort wieder geladen, und eine halbe Sekunde lang trifft einen nichts.

Der Schub zieht zu ihm hin, auch wenn er etwas zu weit weg oder etwas daneben steht; sobald er ihn erreicht, pulsiert der Taumelnde
schneller. In den ersten 0,6 Sekunden prallt alles an ihm ab, damit man ihn nicht versehentlich erschießt. Danach geht das, gibt
aber nichts extra. Das Auto-Feuer lässt ihn aus.

Es trifft nur wenige, und jeden höchstens einmal:

| Gegner | taumelt |
| --- | --- |
| Große (Koloss, Schinder, Rippenmaul) | immer, sobald ihnen ein Viertel ihres Lebens bleibt |
| Mittlere (Unke, Gerippe, Blähling, Schemen, …) | wenn schon der erste Treffer sie unter ein Drittel bringt |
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
| Bühne (darunter) | das Große, eins nach dem anderen: `WAVE 3`, `BLOOD MOON`, `CRUSHED!`, `MASSACRE x6` |
| Fadenkreuz | was einem gerade selbst geschieht (`HOOKED!`, `YOU'RE BURNING!`) – sonst dort nichts |
| Ticker (unter dem Radar) | was nebenbei gelingt, herunterfällt oder bereitliegt (`FRIENDLY FIRE`, `TWO CORES AT THE ALTAR`); Gleiches zählt mit, statt sich zu wiederholen |
| Karte (links) | Erklärungen (`NEW: WRAITH`); sie wartet, bis man die Bühne gelesen hat |
| Leiste des Rauschs (unten rechts) | eine neue Stufe (`TIER III`) |
| Punktestand (oben links) | Extrapunkte; darunter Zeit und Bestwert |

**Blutmond:** Jede vierte Welle (4, 8, 12, …) endet mit dem Fürsten der Arena (in einem Level aus mehreren Orten ist es jedes Mal ein anderer):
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
| Rabenfürst | Rabenstein | blauschwarz, ein Kragen aus Rabenfedern, gezackte Hörner; das Rad, auf das man ihn geflochten hat, trägt er noch auf dem Rücken |
| Höllenfürst | Hölle | rot und der massigste von allen; statt des Mantels hat er Schwingen, statt des Haars eine Mähne aus Feuer |
| Nebelfürst | Klamm | überwachsen: Moos, Pilze, Efeu, und von den Ästen auf seinem Kopf hängen Flechten |
| Sonnenfresser | Sonnengrab | nachtschwarz, in der Haut stehen Sterne; hinter den Sichelhörnern trägt er sein eigenes Schwarzes Loch als Krone |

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
| Langer Atem (2) | das Relikt kühlt langsamer ab |
| Windläufer (2) | schneller laufen, der Schub lädt eher nach |
| Nachhall | nach der Entladung bleibt der halbe Rausch stehen |
| Vergeltung (2) | jeder Treffer, den man einsteckt, schlägt als Druckwelle zurück |
| Schweres Kaliber | 35 % mehr Schaden, etwas langsamere Schüsse |
| Schutzsiegel (2) | fängt einen Treffer ab und ist mit jedem Nachschub einer Welle wieder frisch |
| Gier (2) | Punkte x1,5 – dafür 20 maximales Leben weniger |
| Phönix | einmal dem Tod entkommen, mit halbem Leben und einer Schockwelle |
| Zwilling | ein zweites Relikt in der linken Hand |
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
`WRATH` neben der Welle) – und immer mehr Monster sind gezeichnet. Jeder Fürst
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
| Gezeichnete (ab Welle 6) | jedes dritte Monster trägt ein Mal |

### Das Relikt

In jeder Arena trägt man eine einzige, eigene Waffe, die mit einem wächst. Warum sie so ist, wie sie ist, und alle Zahlen
stehen in [`docs/waffensystem.md`](docs/waffensystem.md).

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
  - `LIGHTNING`, der **Hirsch**: Seine Blitze bleiben gut zwei Sekunden an den Gegnern hängen, gehen mit ihnen mit und springen weiter, wenn
    einer fällt. Dazu fliegt alle zwei Sekunden ein Kugelblitz aus dem Geweih, schwebt über den Köpfen und zuckt nach allen darunter.
  - `BLAST`, der **Widder**: Wo der mittlere Schuss einschlägt, rennt er geradeaus weiter und sprengt sich mit vier Tritten durch die Meute.
  - `PLASMA`, die **Kobra**: Alle zwei Sekunden löst sich eine Schlange, sucht sich selbst vier Gegner und beißt jeden einmal.
  - `SAW`, der **Wolf**: Die Blätter prallen nicht mehr ab, sondern kehren zu ihm zurück und schneiden unterwegs alle noch einmal.
  - `HELLFIRE`, der **Drache**: Wo seine Flamme hinging, brennt der Boden gut drei Sekunden weiter. Ihm selbst tut das nichts.
  - `LEAD`, der **Stier**: vier Läufe, und jede vierte Kugel stößt durch die ganze Reihe und wirft zurück, wen sie trifft.

  Ohne Kern ruht nichts in ihr, dann bleibt es bei Stufe III, bis man einen nimmt. Wer danach den Kern tauscht, bekommt sofort das andere Tier.
- **Kerne bestimmen, wie sie schießt.** Nach jeder Welle kreisen zwei über dem Altar (die ersten beiden schon in Welle 1), einen darf man nehmen. Er
  bleibt, bis man ihn tauscht. Wer behält, was er hat, bekommt volle Magazine.
- **Segen bestimmen, was sie kann**, und das bleibt die ganze Partie. Bei jeder zweiten Wahl ist einer eigens für sie dabei: zuerst der `EVIL TWIN`, dann
  der, der ihren Kern vollendet. Der Zwilling legt eine zweite in die linke Hand; nur Plasma fügt beide zu einer
  zusammen. Kein Segen steht zweimal hintereinander zur Wahl. `HEAVY METAL` bleibt weg, sobald sie
  vollendet ist.
- **Magazin und Vorrat** begrenzen sie. Die Ampullen im Magazin sind die Schüsse; neue lassen Gegner fallen. `LEAD` hat stattdessen einen Gurt
  aus Patronen, 45 bis 130 Schuss. Ist alles leer, sammelt sie sich langsam selbst ein halbes Magazin.
- **Entladen** kann man ab Stufe III. Das kostet die Hitze, und die Stufe fällt danach wie beim Abkühlen.

| Kern | Schuss | mit diesem Segen vollendet |
| --- | --- | --- |
| `LIGHTNING` | springt von Gegner zu Gegner | `SLOW BURN`: Dauerstrahl |
| `BLAST` | langsam, aber jeder Schuss explodiert | `HEAVY METAL`: Mörser |
| `PLASMA` | Dauerfeuer, das Schilde bricht | `EVIL TWIN`: Doppelplasma, aus zwei Waffen wird eine schnelle |
| `SAW` | Blätter, die alles durchschlagen und abprallen | `BLOODTHIRST`: Blutsäge, die heilt |
| `HELLFIRE` | Feuerstoß auf kurze Entfernung | `SCORCHED EARTH`: Flammenwerfer |
| `LEAD` | ein MG: schnell, genau, weit. Leuchtspuren, Querschläger und Hülsen; auf Stufe II zwei Läufe, auf III drei, die sich drehen und dafür erst hochfahren | `HEAVY METAL`: Sense, deren Kugeln durch die ganze Reihe gehen |

Beim ersten Altar einer Partie liegt `LEAD` immer unter den beiden Kernen.

**Man sieht ihr an, was sie kann.** Auf Stufe III sitzt ein Schädel auf dem Lauf, und der Kern hat ihn zugerichtet: vom Blitz gezeichnet,
aufgesprengt, halb geschmolzen, durchgesägt und geklammert, verkohlt oder durchschossen. Ist die Waffe vollendet, liegt ihr Glas in Messing, und
das Tier der Stufe IV trägt eine Stirnplatte mit einem brennenden Stein. Alt ist alles daran: Ruß und Rost auf dem Eisen, eine Strichliste im
Magazin, an den Händen Narben und Dreck.

**Beim Schub nach vorn** schießt der linke Unterarm quer ins Bild, die Faust geballt; die Waffe weicht zur Seite, und bei jedem Aufprall
ruckt er. Seine Schiene ist aus dem Stoff der Waffe: Glas mit Licht darin, von Rippen gehalten, die in Dornen auslaufen. Was man an Segen
hat, sieht man ihm an: `BATTERING RAM` gibt ihm Hörner und längere Dornen, `SCORCHED EARTH` lässt ihn brennen, und solange ein `WARDING SEAL` hält,
stößt er es als Fensterrose aus Licht vor sich her.

Ohne Kern fällt kein Ghul mit einem Schuss.

**Der Fürst** hält gegen diese Waffe mehr aus und kämpft in drei Akten. Am Ende der ersten beiden (Marken auf seiner Leiste) entzieht er sich, und gut
zweieinhalb Sekunden prallt alles an ihm ab: Eine blaue Blase umgibt ihn. Zurück bleiben Ampullen. Im letzten Akt rast er.

### Die klassischen Waffen

Statt des Relikts kann man auch mit Pistole, Schrotflinte, Uzi, Plasmakanone, Chaingun, Doppelflinte, Raketenwerfer, Granatwerfer, Plasmagewehr, Laser
und Machete spielen, mit Magazin, Munition und Nachladen: `SETTINGS`, Seite `GAME`, Zeile `WEAPONS`, dort `CLASSIC` (gilt ab der nächsten
Partie). Man beginnt mit einer Pistole, deren Munition nie ausgeht, und einer Machete (Taste `0`). Sie schlägt dreimal: zweimal quer durch alles, was
vor einem steht, dann von oben, auch durch Schilde. Wen sie fällt, der lässt dreimal so viel Munition da. Die zweite Pistole schwebt mitten in Welle 1
über dem Altar, nach Welle 1 die Schrotflinte, nach Welle 2 eine Uzi, nach Welle 3 die Doppelflinte, nach dem ersten Fürsten (Welle 4) die
Plasmakanone, mitten in Welle 5 die zweite Uzi, danach das Plasmagewehr, mitten in Welle 6 der Granatwerfer, danach die Chaingun, mitten in Welle 7
der Laser, danach der Raketenwerfer, mitten in Welle 8 die Gravitationsgranaten: Von Pistole und Uzi trägt man dann eine in jeder Hand. Die Kugeln der
Plasmakanone brennen durch alles hindurch, was sie töten. Die Chaingun muss erst anlaufen und bremst ihn, dafür schießt sie am dichtesten. Die Doppelflinte feuert beide Läufe auf einmal und
kommt als Einzige aus der Bildmitte. Der Raketenwerfer sprengt ganze Gruppen weg. Die Granaten des Granatwerfers prallen ab und rollen um Ecken, und
was liegen bleibt, wartet als Mine. Seine Gravitationsgranaten reißen für zweieinhalb Sekunden ein Loch in den Raum: Gegner, ihre Geschosse, Leichen und
liegende Granaten stürzen hinein, und was es verschluckt, kommt nicht wieder. Die Bolzen des Plasmagewehrs suchen sich ihr Ziel selbst. Der Laser schneidet durch die ganze Reihe, je länger er
brennt, desto tiefer. Schrot, 9 mm, Plasma, Gurte, Raketen, beide Sorten Granaten und Kristalle lassen die Toten fallen, und nach jeder Welle füllt der Altar etwas
auf.

Das gilt im Klosterhof. Ab der zweiten Arena sucht man sich vor der ersten Welle eine Startwaffe aus, Schrotflinte, Uzi oder Plasmakanone, und der Altar
gibt alles früher her: die Chaingun nach Welle 2, den Raketenwerfer mitten in Welle 3, den Laser mitten in Welle 4.

In drei weitere Waffen passt besondere Munition; auch sie schwebt das erste Mal über dem Altar und ist danach rar. **Dum-Dum-Geschosse** für die Pistole
(mitten in Welle 2) halten auf, wen sie treffen, und er verblutet von selbst. **Explosionsgeschosse** für die Schrotflinte (mitten in Welle 3) bleiben
stecken, werfen den Getroffenen zu den anderen und gehen dann hoch, auf jede Entfernung. **Super Schrot** für die Doppelflinte (mitten in Welle 4) räumt
zwei Schritt weit alles ab, dreimal so breit gestreut wie sonst, und dahinter kommt fast nichts mehr an. Welche Munition in der Waffe steckt und wie viel von den
anderen noch da ist, steht über dem Magazin.

Jede Waffe kann mit der zweiten Taste noch etwas anderes, ohne eigenen Balken: Es kostet Munition oder Zeit.

| Waffe | zweite Taste |
| --- | --- |
| Machete | wirft sie, und sie kommt zurück |
| Pistole | halten zielt, loslassen gibt einen schweren Schuss ab |
| Schrotflinte | halten leert das ganze Rohr, schnell und breit gestreut |
| Uzi | schwenkt quer durchs Bild und hält alle Kleinen auf, die sie trifft |
| Plasmakanone | lässt die fliegende Kugel platzen |
| Chaingun | halten dreht die Läufe schon an |
| Doppelflinte | feuert nur einen Lauf |
| Raketenwerfer | drei Raketen als Fächer |
| Granatwerfer | zündet alle Granaten, die draußen liegen |
| Plasmagewehr | halten merkt sich jeden, über den das Fadenkreuz fährt, loslassen schickt jedem eine Salve |
| Laser | gibt die ganze Hitze auf einmal ab, als breite Bahn |

Besondere Munition gilt auch dafür. Die Entladung des Relikts gibt es hier nicht, dafür bleibt man nach dem Schub noch eine halbe Sekunde unverwundbar.

| Eingabe | Aktion |
| --- | --- |
| `0` bis `9`, Mausrad / Gamepad: `Y`, Steuerkreuz links, rechts / Touch: `WEAPON` | Waffe wechseln (`7` noch einmal: Raketenwerfer, Granatwerfer, Gravitationsgranaten) |
| `T`, die Ziffer der Waffe noch einmal / Gamepad: Steuerkreuz hoch, runter / Touch: `AMMO` | Munition wechseln |
| Rechtsklick, Leertaste / Gamepad: `LT`, `RB`, `B` / Touch: der rosa Knopf | Zweitschuss der Waffe in der Hand (Tabelle oben) |
| `R` / Gamepad: `X` / Touch: `RELOAD` | nachladen (leer lädt sie von selbst); die Flinte Patrone für Patrone, die beiden Werfer Schuss für Schuss: Wer abdrückt, hört auf |

Der Rausch macht dabei nicht stärker, er gibt Punkte und treibt die Musik an. Bestwerte stehen auf einer eigenen Tafel. Alles Weitere, auch wie eine neue
Waffe hineinkommt, steht in `docs/arsenal.md`.

### Wellen, Druck und Fährte

Eine Welle ist ein Level. Sie hat ein festes **Kontingent** an Brut und ist
geschafft, wenn es gefallen ist – nicht, wenn eine Uhr abläuft. Kein Monster kommt
in die nächste Welle mit.

| Abschnitt | was geschieht |
| --- | --- |
| Ankunft | nur zu Beginn einer Partie: fünf Sekunden Stille (`THE HORDE COMES IN 5`), im Bild stehen der Name der Arena und was an ihr anders ist. In den ersten drei Partien sind es acht Sekunden, und Hinweise zeigen Steuerung, Sprung und den violetten Dunst der Brutpforten. Bot, Zoo und `?sim` überspringen sie |
| Auftakt | der Titel (`WAVE 3`), zweieinhalb Sekunden Zeit, dann treten die Ersten an |
| Schübe | das Kontingent kommt in zwei oder drei Schüben, dazwischen ein Tal von ein paar Sekunden, in dem nichts nachkommt. Jeder neue Schub bringt frische Schutzsiegel, und eine der Pforten zieht um; der erste der ersten Welle bringt die ersten beiden Kerne an den Altar |
| Ausklang | der Nachschub ist versiegt. Die letzten drei stehen hell auf dem Radar (`2 ENEMIES LEFT`), verlieren die Fährte nicht und laufen schneller; wer sich trotzdem nicht blicken lässt, tritt nach 14 Sekunden an einer Pforte in der Nähe neu an |
| Fürst | nur in jeder vierten Welle: sein Fall beendet sie |
| Geschafft | `CRUSHED!` – vom Altar kommen Herzen geflogen, wenn Leben fehlt, nach jeder zweiten Welle eine Kraftgabe, und am Altar kreisen zwei Kerne |
| Pause | 30 Sekunden, nach einem Fürsten 45. Der Countdown steht oben |
| Ende | nach der letzten Welle statt der Pause: die Arena ist bezwungen, am Altar öffnet sich das Tor |

**In der Pause** ist Ruhe: kein Funkensturm, keine Nebelflut. Die Kerne
und die Kraftgaben halten sich (nur das Relikt erkaltet), und Beute verfällt nicht. Wer nicht warten mag,
bleibt drei Sekunden am Altar stehen und ruft die nächste Welle – für jede
Sekunde, auf die man verzichtet, gibt es Punkte.

**Das Ende:** Eine Arena hat eine feste Zahl von Wellen: der Klosterhof acht, alle anderen zwölf. Oben steht,
wie weit man ist (`WAVE 5/12`), und die letzte wird angekündigt (`FINAL WAVE`). Sie endet immer mit einem Fürsten.
Wer gut trifft, ist damit im Klosterhof nach gut zehn Minuten durch, sonst nach knapp zwanzig; wer die Wellen langsamer
räumt, braucht bis zur Hälfte länger (gemessen mit dem Autopiloten).

Mit dem Fall des letzten Fürsten ist die Arena **bezwungen**: die Uhr steht, Bestwert und Bestzeit sind sofort gemerkt,
und nichts tut mehr weh. Statt eines Segens, den niemand mehr braucht, gibt es ein Zehntel der Punkte obendrauf. Dann
steigt das **Tor** aus dem Altar: ein goldener Spitzbogen, fest im Raum. Seine Zeichen glühen auf, in ihm reißt der Blick
in ein Wurmloch voller Sterne auf, und vorn wie hinten schiebt sich eine Stufe aus dem Boden. Es wendet sich dem Spieler zu.
Über die Stufe geht man hinauf und hindurch – wann, ist jedem selbst überlassen. Dahinter steht das Ergebnis: Punkte, Zeit,
Kills, Fürsten, Segen und die Bestwerte. Die nächste Arena ist schon gewählt, `ONWARD` beginnt sie. Segen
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

Die Leiste unter `WAVE 3` zeigt, wie viel schon gefallen ist; die Kerben sind die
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
  einer engen, in den ersten drei Arenen 12 bis 17 %. Dort öffnen sich die Pforten auch eher vor einem als im Rücken.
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
  (`SHAKEN OFF`). Wer getroffen wird, weiß wieder, woher es kam. Was die Fährte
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
Beinhaus der Gebeinfürst, am Rabenstein der Rabenfürst, in der Hölle der Höllenfürst, in der Klamm der
Nebelfürst, im Sonnengrab der Sonnenfresser). Dazu kommt mit
den Wellen die übrige Brut der Gruft – jede Art verlangt eine eigene Antwort:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Häscher | 3 | umkreist einen auf Sprungweite (siehe unten), duckt sich (die Augen glühen gelb auf, die Mähne steht, er knurrt) und springt einen dann in gerader Linie an – auch über Glutrinnen hinweg | zur Seite treten, sobald er sich duckt: er fliegt vorbei und braucht einen Moment, um sich zu fangen. Im eigenen Sprung ist man durch ihn hindurch |
| Marodeur | 4 | ein Landsknecht mit Hörnern und Huf (siehe unten). Er hält Abstand, stützt die Muskete auf eine Gabel und zielt eine knappe Sekunde. Dann zischt das Pulver auf der Pfanne: Von da an steht fest, wohin er schießt (16 Leben). Danach muss er laden, und dabei steht er still. Fällt er, zerbricht die Flasche auf seinem Rücken, und zwei Flaschenteufel sind frei: klein, schnell, sie stechen im Sprung (8 Leben) und purzeln wieder weg | beim Zischen einen Haken schlagen, dann hat man gut vier Sekunden. Oder sich hinter die Brut stellen: Seine Kugel trifft auch die. Rückt man ihm auf den Leib, kann er nicht laden, schlägt aber mit dem Kolben zu und tritt. Am besten zündet man ihn an: An seinem Bandelier hängen zwölf Ladungen Pulver |
| Schemen | 5 | ein leeres Harlekinskostüm, das immer noch tanzt; schwebt langsam, aber geradewegs heran – durch jede Mauer und jedes Gitter. Alle paar Sekunden löst er sich auf und erscheint ein Stück näher. Seine Berührung kostet Leben *und* Rausch (`DRAINED!`) | früh erledigen. Solange er in einer Mauer steckt oder sich gerade auflöst, ist er nicht zu treffen – dann greift er aber auch nicht an |
| Unke | 6 | eine Brunnenkröte mit angewachsener Krone; hält Abstand und speit Galle im hohen Bogen, auch über Glut, Wasser und Kanten hinweg. Ein Ring am Boden zeigt, wo sie aufschlägt; dort bleibt gut fünf Sekunden eine ätzende Pfütze | aus dem Ring laufen und die Pfütze meiden (rund 8 Leben pro Sekunde). Im Sprung kommt man trocken hinüber; in Glut und Wasser verzischt die Galle |
| Gerippe | 6 | ein Skelett mit Maschinengewehr, schnell und dünn (siehe unten). Es rennt im Bogen, bremst, spannt durch und schießt zehn Kugeln in einem Zug (je 7 Leben, aber mehr als zwei, drei treffen nie). Danach wirft es sich zur Seite, aus dem Fadenkreuz heraus, und rennt weiter | wenn es klackt und die Augen aufglühen: laufen, und zwar weiter in dieselbe Richtung. Der Feuerstoß setzt hinter einem an und holt einen nicht ein – wer umkehrt, läuft hinein. Nach einer Rolle kann es gut vier Sekunden keine zweite: Nach dem nächsten Feuerstoß steht es still, und der Lauf raucht. Dann ist es dran |
| Glöckner | 7 | ein stummer Mönch mit einem halben Glockenturm auf dem Buckel; greift nie selbst an. Er hält sich im Hintergrund und läutet: ein Ring aus Bronze rollt durch den Raum, und alles, was ihn hört, rennt und schlägt für ein paar Sekunden schneller (es flackert bronzen) | zuerst erledigen – ohne Zuhörer läutet er nicht |
| Langfinger | 4 | kein Gegner, sondern eine Gelegenheit: alle paar Wellen schleicht ein Kobold mit einem Sack voll Beute herein (`A CUTPURSE!`, auf dem Radar blinkt er golden). Wird er bemerkt, rennt er – immer dorthin, wo man nicht ist – und entwischt nach gut zehn Sekunden | erlegen, bevor er im Boden verschwindet: der Sack gibt einen Kern, ein Herz, oft eine Kraftgabe und reichlich Punkte. Zum Blutmond kommt er nie |

Ab Welle 5 steigt dazu **das Grauen** aus der Gruft – fünf Arten, die weniger
durch Masse drohen als dadurch, dass man sie nicht einfach wegschießen kann:

| Monster | ab Welle | Eigenheit | Antwort |
| --- | --- | --- | --- |
| Wiedergänger | 5 | ein Ritter, der seine letzte Schlacht verloren hat: Knochen in rostiger Rüstung, roter Helmbusch, zwei Pfeile im Schild, kaum zäher als ein Ghul. Fällt er unter Kugeln, zerfällt er nur zu einem Haufen Gebein (noch kein Kill) – und steht nach knapp drei Sekunden wieder auf, ein Mal, ohne Schild und Harnisch und mit dem Kopf in der Hand. Kurz vorher zuckt es grün im Haufen | das Gebein zerschießen, bevor es sich wieder fügt: der Haufen hält zwei Treffer aus (im ersten Augenblick geht die Garbe noch hindurch). Druckwelle und Explosion, Feuer, Frost, Säge und Schrot zerschlagen ihn gleich ganz |
| Alb | 7 | so gut wie unsichtbar: ein Flirren im Raster, zwei glimmende Augen, ein Atmen, aus der Nähe ein tickender Wecker – und auf dem Radar fehlt er. Schaut man in seine Richtung, schlägt er einen Bogen: er will einem in den Rücken. Zum Hieb muss er sich zeigen – er faucht, die Augen glühen auf | hinhören, und beim Fauchen einen Schritt weg: der Hieb braucht eine halbe Sekunde. Jeder Treffer enttarnt ihn für gut eine Sekunde, ebenso Feuer, Frost, Benommenheit und Wasser. Das Fadenkreuz erfasst ihn erst auf drei Schritt |
| Basilisk | 8 | hält Abstand und starrt: eine Linie aus Glut zeigt von seinen Augen auf den Spieler, ein Ton schwillt an, und nach knapp anderthalb Sekunden brennt der Blick (18 Leben) – ohne Geschoss, dem man ausweichen könnte. Steht er außerhalb des Bildes, blinkt ein orangefarbener Pfeil in seine Richtung | die Sicht brechen (eine Drittelsekunde hinter einer Mauer genügt), ihn vorher fällen oder betäuben – oder springen, sobald die Linie flackert. Steht etwas Dickes dazwischen, trifft der Blick das (siehe unten) |
| Klageweib | 9 | schwebt auf Abstand, holt Luft und schreit. Der Schrei – ihr eigenes heulendes Gesicht – folgt dem Spieler gut fünf Sekunden lang, wendet aber träge. Solange er jagt, schweigt sie | den Schrei abschießen (ein Treffer genügt, er fängt die Kugel ab), ihn gegen eine Mauer laufen lassen oder mit einem Haken ins Leere schicken. Explosionen bringen ihn zum Schweigen – und fällt sie, verstummt er |
| Schinder | 10 | ein Abdecker ohne eigene Haut, mit Beil, Haken und einem Balg aus fremden Häuten auf dem Buckel: zäh, langsam, sein Hieb kostet 22 Leben. Aus der Ferne lässt er den Haken an der Kette über dem Kopf kreisen, dreht sich einmal mit ihm herum und wirft ihn dorthin, wo man steht. Sitzt der Haken (`HOOKED!`), zieht die Kette einen zu ihm – wer ankommt, bekommt das Beil | dem Haken seitlich ausweichen (er fliegt gerade) oder durch ihn hindurchspringen. Hängt man fest: springen – das reißt die Kette (`TORN FREE!`), und er setzt sich auf den Hosenboden. Um eine Mauerecke hält sie auch nicht. Er lässt ein Herz fallen |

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
| Blutschwinge | 3 | eine ausgehungerte Fledermaus der Hölle mit blutroten Schwingen (siehe unten). Sie kommt zu fünft und aus keiner Pforte – der Schwarm senkt sich flatternd vom Himmel herab, am liebsten vor den eigenen Augen, und kreist dann gut zwei Schritt über dem Boden um den Spieler, jede auf ihrer eigenen Bahn. Reihum bleibt eine in der Luft stehen, reißt die Schwingen auf und schreit (ihr Rachen glüht auf) – eine halbe Sekunde später stößt sie in gerader Linie herab, dorthin, wo man gleich steht (9,5 Schritt je Sekunde; man selbst läuft 5,4). Ihr Biss kostet 8 Leben. Schreit oder stößt eine außerhalb des Bildes oder über dem Bildrand, blinkt ein blutroter Pfeil in ihre Richtung | beim Schrei die Richtung wechseln oder springen: sie schießt vorbei und flattert danach gut eine Sekunde benommen in Kopfhöhe – leichte Beute. Besser noch: sie im Sturz abschießen (`SHOT DOWN!`, doppelte Punkte). Ein Treffer genügt, auch solange sie kreist |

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

Achtzehn aus der Brut sind gezeichnete Figuren: Man sieht sie von allen
Seiten, und wer fällt, bleibt liegen. Der erste ist **der Ghul**, das
gewöhnliche Fußvolk ab Welle 1 (`?zoo=ghul`): ein Leichenfresser ohne Haut, mit
blanken Rippen, einem Schädel, dessen Kiefer viel zu weit aufgeht, und Fetzen
vom Leichentuch, die hinter ihm herwehen. Satt wird er nie, denn ihm fehlt der
Bauch: Zwischen Brustkorb und Becken steht nur noch das Rückgrat, und man sieht
hindurch.

- **Er schlägt und beißt im Wechsel:** erst reißt er beide Klauen hoch, beim
  nächsten Mal breitet er die Arme aus und wirft sich mit den Zähnen voran.
  Beides kündigt er mit einem Fauchen an, beides kostet 10 Leben.
- **Aus der Nähe ist er doppelt so fein gezeichnet** wie die meisten anderen (128 statt 64 Bildpunkte je Schritt):
  Muskelstränge, Sehnen, Schädelnähte, einzelne Zähne. Weiter weg sieht man das einfachere Bild.
- **Ist die Hälfte seines Lebens weg,** reißt es ihm den linken Arm ab. Er kommt
  trotzdem weiter. Unter dem Vorzeichen Morsch steigt er schon einarmig aus dem
  Licht.
- **Er merkt zu spät, dass er tot ist:** Im Lauf schlägt er lang hin und streckt
  noch einmal die Klaue aus, oder der Kopf ist ab, und die Beine laufen drei
  Schritte weiter. Eine Explosion reißt ihn in der Mitte durch: Oben fliegt er
  davon, unten bleiben die Beine kurz stehen.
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
- **Aus der Nähe ist auch er doppelt so fein gezeichnet** wie die meisten anderen: Runzeln und Knoten
  im Holz, Adern im Laub, jeder Zahn einzeln, und in der Schnittfläche Ring um Ring.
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
| Rippenmaul | 5 | ein buckliger, petrolblauer Dämon mit Büffelhörnern, langen Armen und einer Knochenmaske ohne Mund: der sitzt in der Brust, und die Rippen sind die Zähne. Auf acht Schritt umkreist es den Spieler, dann bäumt es sich auf, die Rippen knacken auseinander, dahinter glüht es schwefelgelb – knapp eine Sekunde später speit es Schlacke: drei Brocken im Fächer, einen Atemzug danach zwei in die Lücken (10 Leben je Brocken). Aus der Nähe schlägt es mit den Krallen zu, abwechselnd von oben und quer (16 Leben) | hineinschießen, solange die Brust klafft: dort trifft alles doppelt. Drei Kugeln, ehe es speit, und es verschluckt sich (`CHOKED!`) – kein Schuss, dafür würgt es anderthalb Sekunden lang mit offener Brust. Fällt es so, zerreißt es sie (`TORN APART!`). Wer nicht hineinschießen kann: erst in eine Lücke des Fächers, dann einen Schritt weiter, oder springen |

- **Man sieht ihm an, wie es um es steht:** Ist die Hälfte seiner 20 Leben weg,
  ist ein Horn abgebrochen und die Maske gesprungen.
- **Betäubt** (zersprengte Rotte, fallender Glöckner, Druckwelle)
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
mit einer Zeile vor (`NEW: PLAGUE TOAD` und ein Rat darunter). Das geschieht nur die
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
  Erwischt man ihn mitten im Ausholen (`SILENCED!`), bleibt der Schlag aus und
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
Basilisken, am Feuerball eines Feuerteufels oder an der Kugel eines Marodeurs (ebenso unter
einem Glutbrocken der Hölle), ist das ein
`FRIENDLY FIRE`: der Kill zählt für den Spieler, mit doppelten Punkten. Geschieht
etwas davon zum ersten Mal vor den eigenen Augen, steht einmal auf der
Karte links, was da gerade passiert ist (`BILE EATS THE HORDE TOO`) – wie
die Ersthinweise nur die ersten beiden Male.

### Rotten

Ab Welle 5 zieht in jeder Welle eine Rotte ein: ein fester Trupp, der gemeinsam
an einer Stelle aus dem Licht tritt, angekündigt von zwei Hornstößen und einer
Zeile (`WARBAND: DEATH GUARD`). Ab Welle 9 sind es zwei je Welle, ab Welle 14 drei.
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

## Sprache

**Alles, was man im Spiel liest, ist Englisch**, eine andere Sprache gibt es nicht. Kommentare, Kennungen und diese Seiten bleiben Deutsch und
benutzen die deutschen Arbeitsnamen. Wie etwas auf dem Bildschirm heißt, steht hier. Neue Texte sollen kurz und hart klingen, wie auf einer
Plattenhülle; die Schriften kennen nur Großbuchstaben und wenige Zeichen (`art/font.ts`, `art/lettering.ts` – die großen Lettern haben weder Apostroph noch Komma).

| | deutscher Arbeitsname = Text im Spiel |
| --- | --- |
| Grundbegriffe | Brut = `THE HORDE`, Fürst = `LORD`, Relikt = `RELIC`, Stufe = `TIER`, Rausch = `FRENZY`, Kern = `CORE`, Entladung = `NOVA`, Zweitschuss = `ALT-FIRE`, Schub = `DASH`, Segen = `BOON`, Seelenschale = `SOUL CHALICE`, Pakt = `PACT`, Lebenslicht = `LIFELIGHT`, Ampullen = `VIALS`, Rotte = `WARBAND`, Gnadenstoß = `MERCY KILL`, Eigentor = `FRIENDLY FIRE`, Zorn = `WRATH`, Blutmond = `BLOOD MOON` |
| Gefahren | Glut = `LAVA`, Funkensturm = `CINDERSTORM`, Nebelflut = `MIST TIDE`, Sog = `THE PULL` |
| Kerne | Blitz = `LIGHTNING`, Spreng = `BLAST`, Plasma = `PLASMA`, Säge = `SAW`, Brand = `HELLFIRE`, Blei = `LEAD` |
| Arenen | Der Klosterhof = `THE CLOISTER`, Die Glutkrypta = `THE EMBER CRYPT`, Das Beinhaus = `THE OSSUARY`, Der Rabenstein = `THE RAVENSTONE`, Die Hölle = `HELL`, Die Nebelklamm = `THE MIST GORGE`, Das Sonnengrab = `THE SUNGRAVE`, Der Abstieg = `THE DESCENT`, Die Zwingburg = `THE DREADKEEP`, Die Katakomben = `THE CATACOMBS` |
| Stufen | Novize = `NOVICE`, Pilger = `PILGRIM`, Templer = `TEMPLAR`, Märtyrer = `MARTYR`; im Deathmatch Kanonenfutter = `CANNON FODDER`, Söldner = `MERCENARY`, Veteran = `VETERAN`, Henker = `EXECUTIONER` |
| Gegner | Ghul = `GHOUL`, Irrlicht = `CORPSE CANDLE`, Wicht = `IMP`, Speier = `GARGOYLE`, Häscher = `HELLHOUND`, Blutschwinge = `BLOODWING`, Blähling = `BLOATER`, Marodeur = `MARAUDER`, Flaschenteufel = `BOTTLE FIEND`, Feuerteufel = `PYREFIEND`, Langfinger = `CUTPURSE`, Schemen = `WRAITH`, Wiedergänger = `REVENANT`, Rippenmaul = `RIBMAW`, Koloss = `COLOSSUS`, Unke = `PLAGUE TOAD`, Gerippe = `RATTLEBONES`, Glöckner = `BELLRINGER`, Alb = `NIGHTMARE`, Basilisk = `BASILISK`, Klageweib = `BANSHEE`, Schinder = `FLAYER`, Gruftfürst = `CRYPT LORD`, Aschefürst = `ASH LORD`, Gebeinfürst = `BONE LORD`, Rabenfürst = `RAVEN LORD`, Höllenfürst = `HELL LORD`, Nebelfürst = `MIST LORD`, Sonnenfresser = `SUN EATER` |
| Segen, Vorzeichen | Blutdurst = `BLOODTHIRST`, Eisenherz = `IRON HEART`, Langer Atem = `SLOW BURN`, Windläufer = `WIND RUNNER`, Nachhall = `FEEDBACK`, Vergeltung = `VENGEANCE`, Schweres Kaliber = `HEAVY METAL`, Schutzsiegel = `WARDING SEAL`, Gier = `GREED`, Phönix = `PHOENIX`, Seelensog = `SOUL MAGNET`, Glutsprung = `SCORCHED EARTH`, Steinhaut = `STONESKIN`, Grabräuber = `GRAVE ROBBER`, Frosthauch = `FROSTBITE`, Doppelschub = `DOUBLE DASH`, Rammbock = `BATTERING RAM`, Einschlag = `IMPACT`, Domino = `DOMINO`, Schwung = `MOMENTUM`, Henker = `EXECUTIONER`, Schlachtfest = `BLOOD FEAST`, Zwilling = `EVIL TWIN`, Goldrausch = `BLOOD MONEY`, Schwarm = `SWARM`, Finsternis = `PITCH BLACK`, Morsch = `BRITTLE BONES`, Fieber = `FEVER`, Hetzjagd = `WILD HUNT`, Pulverfass = `POWDER KEG`, Gezeichnete = `THE MARKED` |

## Arenen

| Arena | Freischaltung |
| --- | --- |
| Der Klosterhof | von Anfang an offen |
| Die Glutkrypta | Welle 8 im Klosterhof schaffen |
| Das Beinhaus | Welle 8 in der Glutkrypta schaffen |
| Der Rabenstein | Welle 8 im Beinhaus schaffen (oder die Hölle schon offen haben) |
| Die Hölle | Welle 8 am Rabenstein schaffen |
| Die Nebelklamm | Welle 8 in der Hölle schaffen |
| Das Sonnengrab | Welle 8 in der Nebelklamm schaffen |
| Der Abstieg | Welle 8 im Sonnengrab schaffen |
| Die Zwingburg | Welle 8 im Abstieg schaffen |
| Die Katakomben | Welle 8 in der Zwingburg schaffen |

**Grundschwierigkeit:** Spätere Arenen sind von sich aus härter: Treffer schmerzen mehr, die
Brut ist etwas schneller, und gefährliche Arten kommen ein bis vier Wellen früher. Das gilt
zusätzlich zum Schwierigkeitsgrad. An den Wellen ändert es nichts: Länge, Zahl der Gegner
und Pausen sind überall gleich. Mit den klassischen Waffen fällt dieser Aufschlag ab der zweiten Arena kleiner aus.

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
- Ringsum am Horizont liegt eine tote Stadt: Türme, ausgebrannte Kirchen, Galgen, an denen
  noch wer hängt, Räder, kahle Bäume, hier und da ein fahles Fenster. Darüber wehen Schleier
  aus Polarlicht; ab und zu schreit darin für ein paar Atemzüge ein Gesicht. Über der Kirche
  steht der Mond, und wer länger hinsieht, erkennt in seinen Kratern einen Schädel. Im Blutmond
  reißt er auf, und in den Augenhöhlen glüht es. Auch das ist nur Kulisse.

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
- Am Rand des Kraters sitzt ringsum das Totenreich der Aschekönige: im Süden thronen drei Riesen aus Stein (einer
  ganz, einer ohne Kopf, einer zerbrochen), dazwischen Kapuzenwächter mit Lanzen, Gepfählte, Käfige und Scheiterhaufen,
  im Westen liegt ein gestürztes Königshaupt vor einem Stufengrab, auf dem es brennt. Dahinter steht das Land in
  Flammen, und die Asche zieht in Wolken darüber hin. Über der Totenmaske hängt der geborstene Mond: Von der
  Südhalle aus sieht ein Schädel über ihre Krone. Im Blutmond läuft auch ihm die Glut aus den Augen, und die
  Steinkönige ringsum schlagen die ihren auf.
- Am Ufer wärmen sich Glutechsen. Kommt ihnen jemand zu nahe, tauchen sie in die Glut und
  kriechen anderswo wieder heraus. Dem Kampf tun sie nichts.
- Zwischen den Säulen stehen Brüstungen, aber nicht überall: durch die Lücken fliegt auch, was
  man anschießt.
- Wer selbst in den See fällt, kommt die Klippe nicht hinauf: heraus geht es über die Insel, die
  Stege und vier versunkene Treppen, je zwei im Westen und im Osten.
- Glut verbrennt: wer hindurchwatet, verliert rund 13 Leben pro Sekunde –
  als Abkürzung in der Not taugt sie trotzdem.
- Die Glut lebt, hier wie in der Hölle und der Klamm: Blasen wölben sich auf und platzen, Flammen
  schlagen aus den Rissen, Schlacke und Gebein treiben vorbei – und ab und zu kommt eine verbrannte
  Seele hoch, schreit und versinkt wieder. Das alles ist Kulisse: es trifft niemanden und warnt vor nichts.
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
- Drei Sekunden vor dem Wechsel kündigt er sich an: `GATES SHIFT IN 3`, die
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

**Der Rabenstein:** Die Richtstätte vor der Stadt, 68 x 63 Felder in einer Gewitternacht – nach Hölle und
Klamm die größte Arena. Stahlblauer Stein, schwefelgelber Horizont, und es regnet ohne Pause. In der Mitte liegt ein weiter Platz, darin auf drei Stufen
der Altar. Im Westen, Osten und Süden zieht sich ein Laubengang darum, im Norden führt eine Freitreppe auf die Terrasse und
in die Halle des Blutgerichts. Was dahinter liegt, hängt in zwei Ringen zusammen: Eine Sackgasse gibt es nicht.

| Ort | Höhe | |
| --- | --- | --- |
| Richtplatz | Mitte | vier Räder in großen Lachen, zwei Schandtürme mit Käfigen |
| Laubengang | Mitte, überdacht | Pfeiler auf drei Seiten: Deckung mit Blick auf den Platz |
| Blutgericht (Norden) | oben | polierter Marmor, Leuchter, der steinerne Richter; davor die Terrasse über dem Platz |
| Armesünderacker (Nordwesten), Henkerstube (Nordosten) | oben | Gräber unter freiem Himmel; Beile, Zangen, der Block |
| Galgenberg (Westen) | steigt von der Mitte nach oben | Galgen, Räder auf Pfählen, ein kahler Baum |
| Pestgrube (Südwesten) | Mitte, das Wasser tiefer | schwarzes Wasser, aus dem Hände ragen |
| Schädelkeller (Süden) | Mitte, überdacht | breite Pfeilerhalle, Kerzen auf Gebein |
| Kerker (Osten) | unten | zwei Gänge zwischen Zellen, im Süden die Folterkammer, im Norden die Treppe hinauf zur Terrasse |

- **Der Blitz** schlägt in die vier Räder. Erst lädt sich eines auf: Es knistert, und die Lache leuchtet bis an ihren
  Rand. Nach zweieinhalb Sekunden (`LIGHTNING IN 2 - AWAY FROM THE WHEELS`) schlägt er ein, und das Wasser gibt ihn weiter. Wer
  darin steht, verliert 18 Leben (vor dem Schwierigkeitsgrad); im Schub kommt man heil hindurch.
- **Die Brut trifft er auch:** 6 Schaden für alles, was am Boden in der Lache steht, Schilde zerspringen, und was es überlebt,
  taumelt knapp zwei Sekunden. Wer sie hineinlockt, spart sich die Schüsse. Wer fliegt, bleibt trocken.
- In den ersten drei Wellen lädt sich ein Rad auf, ab der vierten zwei, ab der achten drei, dazwischen liegen
  20 bis 29 Sekunden Ruhe. Es trifft eher die Räder in der Nähe des Spielers.
- **Der Himmel** sieht zu: Im Norden dreht sich der Sturm um den Mond wie Lider um ein Auge, und die Pupille wandert. Im Süden steht
  hinter dem Hügel der Henker. Blitzt es, hat er das Beil gehoben.
- **Der Rabenfürst** ruft statt des Fluchrings den Blitz: alle vier Räder auf einmal, und mit weniger Vorwarnung.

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
  (`FRIENDLY FIRE!`, doppelte Punkte), alles andere brennt und taumelt, Schilde
  zerspringen. Läufer, die durch einen Brandherd rennen, fangen Feuer. Unter
  Dach sind auch die Monster sicher – wer sie erschlagen sehen will, lockt sie
  ins Freie.
- **Der Funkensturm:** Ab der zweiten Welle bricht immer wieder der
  Funkensturm los – dazwischen liegt etwa eine Dreiviertelminute Ruhe. Fünf
  Sekunden Vorwarnung (`CINDERSTORM IN 5 - GET UNDER A ROOF`: der Himmel glüht
  auf, die Vulkane brechen aus, der Wind dreht auf), dann jagen die Funken gut
  neun Sekunden lang (mit den Wellen bis zu vierzehn) als Striche quer durchs
  Bild, Glut fegt über den Boden, und es hagelt Glutbrocken – die Hälfte davon
  dicht bei dem, der noch im Freien steht, und mit kürzerer Vorwarnung.
- **Glut auf der Haut:** Wer im Funkensturm unter freiem Himmel steht, wird
  heiß – die Glut-Anzeige (Flamme, links unten über dem Sprung) füllt sich in
  gut drei Sekunden. Ist sie voll, **brennt man** (`YOU'RE BURNING!`, Flammen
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
  steht `LAMP`), und nur was sie streift, ist zu sehen. Es sind drei Köpfe: ein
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
- Wasser bremst, Glut verbrennt (wie in der Glutkrypta); über Bach
  und Rinne führen Stege, und der Sprung trägt hinüber.
- Hier gibt es mehr Schemen, Irrlichter, Häscher und Blutschwingen – was
  durch Mauern schwebt, fliegt oder springt, kommt in dem Gewinkel am besten
  voran –, und mehr Albe: im Finstern verraten sie nur noch ihre Augen.
- **Der Nebelfürst** ruft statt des Fluchrings die Nebelflut, mit nur zwei
  Sekunden Vorwarnung; steht sie schon, bleibt es beim Ring.

**Das Sonnengrab:** Eine Hölle ohne Boden – neun Trümmer schweben im Weltall (100 x 100 Felder), und im Norden steht das Schwarze
Loch, das ihre Sonne gefressen hat: eine glühende Scheibe, vom eigenen Licht um das Loch gebogen, daneben Galaxien, Nebel und ein
sterbender Stern, dem es das Gas abzieht. In der Mitte liegt die Altarinsel. Ihr Boden ist fast ganz poliert, und das Loch, die
Galaxien und alle Lichter stehen darin kopf. Acht Obelisken in acht Farben stehen um den Altar, dazwischen wandern Irrsterne.

| Insel | Was dort wartet |
| --- | --- |
| Altarinsel (Mitte) | der große Platz: spiegelnder Boden, acht Obelisken, Mauerreste als Deckung |
| Grabmal (Norden) | überdachte Halle, deren Rückwand offen steht: dahinter hängt das Loch |
| Beinkloster (Westen) | Kreuzgang aus Knochen: Deckung auf allen Seiten |
| Totengarten (Osten) | kahle Bäume, Gräber, ein Wasserfall, der ins Nichts stürzt |
| Kirchenschiff (Süden) | hier beginnt man: ein langes, aufgerissenes Schiff zwischen Pfeilern |
| Folterhof (Südwesten), Glutinsel (Südosten) | Galgen, Räder und Käfige; Glut, die über den Rand rinnt |
| Titaneninsel (Nordwesten), Kristallinsel (Nordosten) | die höchsten Inseln: Rippen und die Hand eines Titanen; Drusen, in deren Licht der Boden spiegelt |

- **Die Leere:** Wer über den Rand tritt, stürzt. Nach sieben Schritt Tiefe speit sie einen dort wieder aus, wo man zuletzt fest
  stand; das kostet 16 Leben (vor dem Schwierigkeitsgrad). Die Brut behält sie: Was man hinabstößt, zählt als erlegt. Wer
  fliegt, schwebt darüber hinweg.
- **Die Wurfkreise:** Sechzehn Runenringe an den Rändern schleudern einen in hohem Bogen auf die nächste Insel, je zwei
  gehören zusammen. Im Flug zielt und schießt man weiter, und wo man aufschlägt, stößt es die Brut zurück. Sie nimmt die Kreise auch,
  wenn der Weg zu einem dadurch kürzer wird. Zu Fuß kommt man über Brücken ebenfalls überallhin.
- **Der Sog:** Ab und zu atmet das Loch ein (`THE PULL IN 3 - BEHIND A WALL, AWAY FROM THE EDGE`), etwa alle halbe Minute. Dann zieht es fünf Sekunden lang alles
  nach Norden, was im Freien steht, den Spieler wie die Brut, und auch über den Rand. Schutz bieten ein Dach oder eine Mauer im Norden. Wer die
  Brut an den Nordrand lockt, lässt ziehen. Einen Sturz verursacht ein Sog höchstens: Danach lässt er einen los, bis er vorbei ist.
- **Der Sonnenfresser** ruft statt des Fluchrings den Sog, mit weniger Vorwarnung, und er hält länger an.

**Der Abstieg:** Kein großer Platz, sondern ein Level (72 x 102 Felder): sechs Orte hintereinander, jeder etwa so groß wie der
Klosterhof, jeder mit eigenem Altar, eigener Farbstimmung und eigenem Himmel. An jedem muss man zwei Wellen überstehen. Erst dann
geht das Fallgitter zum nächsten auf (`THE GATE IS OPEN`), es leuchtet golden und steht auf dem Radar. Die Uhr bleibt so lange
stehen: Man kann in Ruhe Segen und Kerne holen und geht, wann man will. Ist man drüben, fällt das Gitter hinter einem, und nach
sieben Sekunden kommt die nächste Welle. Zurück geht es nicht mehr, und wer stirbt, beginnt wieder oben.

| Station | Was dort wartet |
| --- | --- |
| 1 Der Totenacker | Friedhof vor der geschändeten Kirche: Galgen, offene Gräber, Pfützen; der Ausgang ist das Portal |
| 2 Die Klosterkirche | das Schiff mit eingestürztem Gewölbe, Säulen und Seitenschiffe als Deckung – **der Gruftfürst** |
| 3 Das Totenwasser | ein Hof im Gebein: trockener Damm, Wasser links und rechts, ringsum Arkaden |
| 4 Die Glutgruft | eine Insel aus Obsidian im Glutsee, vier Stege; hinaus geht es durch den Mund der Totenmaske – **der Aschefürst** |
| 5 Der Marterkeller | der einzige Ort ohne Himmel: Halle mit Pfeilern, Zellen an den Seiten, Glut in den Ecken |
| 6 Das Höllentor | offener Krater mit Funkenflug und Funkensturm, Schutz unter der Torhalle und zwei Baldachinen – **der Höllenfürst** |

Oben im Bild steht, wo man ist (`STATION 2/6 - WAVE 1/2`). Gebaut ist der Abstieg ganz aus Kacheln und Bildern der übrigen Arenen.

**Die Zwingburg:** Das zweite Level (82 x 77 Felder), nach denselben Regeln wie der Abstieg, aber mit mehr und kleineren Orten: neun
Stationen, jede nur etwa halb so groß wie dort, und die meisten nach einer einzigen Welle überstanden. So geht es rasch weiter. Jeder
dritte Ort ist etwas größer, hat zwei Wellen und am Ende einen Fürsten; zusammen sind es zwölf Wellen. Diesmal führt der Weg hinauf.

| Station | Was dort wartet |
| --- | --- |
| 1 Das Galgenmoor | Wasserlöcher, Galgen und tote Bäume unter der Burgmauer; das Gitter sitzt im Torhaus |
| 2 Die Pilzgrotte | Höhle mit leuchtenden Riesenpilzen und Wasser, kein Himmel |
| 3 Die Kolossschlucht | Wasserfälle, stehender Nebel, Mondsteine; hinaus geht es durch das Maul des Kolosses – **der Nebelfürst** |
| 4 Die Hexenküche | niedrige Balkendecke, zwei Herde, Bottiche mit grünem Sud als Deckung |
| 5 Die Seelenschmiede | der Glutkoloss speit zwei Glutseen, Ambosse und Seelen in Laternen |
| 6 Der Orgelsaal | Pfeiler und Seitenschiffe; das Gitter sitzt im Fuß der Knochenorgel – **der Gebeinfürst** |
| 7 Der Thronsaal | schwarzer Spiegelboden, kaltes Feuer, steinerne Könige; der Ausgang liegt hinter dem Thron |
| 8 Der Mondgarten | Hof mit Kristallbeeten und Becken am Fuß des letzten Turms |
| 9 Der Rabenturm | das Dach im Gewitter: vier Räder, in die der Blitz schlägt, wie am Rabenstein – **der Rabenfürst** |

**Die Katakomben:** Das dritte Level (95 x 83 Felder): acht Stationen, zwölf Wellen, drei Fürsten. Es führt Stollen um Stollen hinab,
bis nichts mehr darunter ist. Die Orte sind so klein wie in der Zwingburg, aber jeder hat einen anderen Grundriss und will anders
gespielt werden. Um jeden Altar liegt blanker Stein, und überall steht Wasser: in den Gängen, unter Fackeln, am Fuß der Treppen. Darin
sieht man den Raum ein zweites Mal. Wo Wasser herabläuft oder Licht hereinfällt, wächst etwas: Moos und Ranken an den Mauern und auf
den Platten, Wurzeln, die durch die Gewölbe brechen. Bei den Lichtlosen glimmen nur Sporen, in der Aschekammer lebt nichts mehr.
Gezeichnet ist das in `src/art/deko/gruftgruen.ts`, gesetzt mit `src/game/arenas/katakomben/bewuchs.ts`.

| Station | Was dort wartet |
| --- | --- |
| 1 Die Leichengrube | ein runder Schacht unter offenem Himmel; über dem Gitter steht, was dahinter beginnt |
| 2 Die Grabgänge | fünf enge Gänge zwischen Wänden aus Gräbern, nur an den Enden und am Altar verbunden |
| 3 Der Beinbaum | eine Rundkirche mit Umgang um den Baum aus Knochen, der Boden spiegelt – **der Gruftfürst** |
| 4 Die Zisterne | ein Säulenwald in flachem Wasser, im Osten stürzt das Wasser aus der Wand, links und rechts davon Lava; der Altar steht auf blanken Platten mitten darin |
| 5 Die Lichtlosen | finstere Kammern: hier brennt nur die Taschenlampe, und ihr Kegel steht in den Pfützen |
| 6 Das Riesengrab | eine Grube unter den Rippen eines Riesen, die sich im Wasser zu Ringen schließen; ringsum eine Galerie – **der Gebeinfürst** |
| 7 Die Aschekammer | eine Halle voller Öfen zwischen zwei hohen Lavafällen, deren Glut in Rinnen mit Brücken darüber abläuft, in der Mitte der Boden zu schwarzem Glas geschmolzen |
| 8 Der Abgrund | das geborstene Schiff der untersten Kirche über dem Nichts. Wie im Sonnengrab kann man stürzen, und das Schwarze Loch atmet ein – **der Sonnenfresser** |

Kulisse: steinerne Wächter mit glimmenden Augen an den Toren, Seerosen und
Schilf an den Teichen, Ranken an den Felswänden, Tropfsteine an den
Höhlendecken, Grabsteine (keiner wie der andere), Kerzen auf den Sarkophagen,
Gerippe und Ketten in den Finstergängen, Käfige und Ambosse in der Esse,
Schwefeldampf über der Glut – und durch den Schlot der Esse sieht man den
Himmel.

## Entwickeln

```bash
npm install
npm run dev      # Dev-Server
npm run build    # Typprüfung + Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
npm run smoke    # Rauchtest: alle Arenen im Zeitraffer und im Bild, gegen eine Grundlinie
npm run balance  # Balance: der Autopilot spielt in jeder Arena viele Partien im Zeitraffer
npm run kampfzeit # Stärke des Relikts: Zeit je Welle, Schaden und Schuss je Sekunde, Dauer der Fürstenkämpfe
npm run figur    # Werkstatt für gezeichnete Gegner: anlegen, ansehen, filmen, prüfen (docs/gegner-bauen.md)
npm run logo     # schreibt das Logo als Bilddateien nach docs/logo/ und das Zeichen als Symbol in index.html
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
Wie stark die Waffe selbst ist, sagt `npm run kampfzeit`: schwacher und starker Schütze, oder mit `-- blast:3 blast:4` ein Kern auf
festgehaltener Stufe. `-- stand` nennt Schuss und Schaden je Sekunde jeder Stufe auf ein einzelnes Ziel, an ihrem Anfang und kurz vor der nächsten.

Deploy auf Vercel: Repo importieren, fertig – `vercel.json` setzt Vite als
Framework und `dist` als Ausgabeordner.

### Wohin mit etwas Neuem

- **Regeln** (Wellen, Beute, Ort der Gaben, Lohn) stehen in `game/rules/rules.ts` (`Rules`, erreichbar als `game.rules`), die
  Beute in `rules/loot.ts`, die Seelenschale in `rules/souls.ts`.
- **Seiten des Titels** zeichnet `hud/titel.ts`, bedient werden sie in `app/menus/title.ts`; Platten, Zeiger und Lettern für jedes
  Menü kommen aus `hud/eisen.ts`.
- **Ein neuer Gegner** gehört auch in den Raum der Brut: eine Zeile in `BROOD` (`game/data/brut.ts`), dazu seine Größe in `SIZES`
  (`game/schau.ts`).
- **Texte und Anzeigen** der Partie und die Kniffe auf der Startseite stehen in `hud/arena.ts`, die Waffe im Bild in `hud/relic.ts`.
- **Die klassischen Waffen** stehen in `weapons/arsenal.ts`, ihre Zahlen in `data/arsenal.ts`, ihr Bild in `art/waffen/arsenal/` und
  `hud/arsenal.ts` (`docs/arsenal.md`).
- **Was das Relikt kann**, steht in `weapons/relic.ts`; ein Kern oder ein Tier der Stufe IV bekommt eine eigene Klasse daneben.
- **Klänge**: eine Datei je Sache in `klang/`; gespielt werden sie mit `sfx.play(klang)`, ohne `audio.ts` anzufassen.

Faustregel für die Größe: Neues kommt in eigene Dateien, und wächst eine über rund 1000 Zeilen, wird sie geteilt, bevor
sie weiter wächst (Karten, Kacheln und Sprites ausgenommen). Darüber liegen noch `audio.ts`, `game/arena.ts`, `game/game.ts`,
`gfx/renderer.ts` und `hud.ts`; dort nichts mehr anbauen, was auch daneben stehen kann.
### Umbauen

Wer Code umzieht, ohne das Spiel zu ändern, hat zwei Netze:

- **Rauchtest** (`npm run smoke`): 64 Fälle, die Partien als Zahlen, dazu Bilder. Weicht er nach einem
  reinen Umbau ab, ist der Umbau falsch – die Grundlinie schreibt man nur nach einer gewollten Änderung
  am Spiel neu. Bilder vergleicht er nur auf dem Rechner, von dem die Grundlinie stammt („anderer Rechner“:
  dann zählen die Spielstände). Er nimmt auch Namen von Fällen (`npm run smoke -- sim-gruft bild-gruft`).
- **Differenzlauf** (`node scripts/diff-lauf.mjs <szenario.mjs> <alter Stand>`): spielt ein Szenario auf
  einem alten Git-Stand und auf dem Arbeitsstand und vergleicht jede Messung: Spielstand, Zufallsfolge,
  Töne, jeden Zeichenaufruf und jedes Licht, was im Speicher landet und was die Touch-Ebene bekommt. Die
  Szenarien liegen in `scripts/szenarien/`: je Arena-Mechanik und je Gegner eines, dazu die Waffen, das
  Zeichnen, die Menüs mit Tasten, Klicks und Berührungen (`menues`), der Autopilot (`bot`) und die Schalter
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
2. **Zufall beim Laden.** `mechanics/hell.ts` würfelt die Funken schon beim Laden. `game.ts` importiert es als letzte
   Mechanik und vor KI, Waffen und `draw/`; `main.ts` importiert `game.ts` vor allem aus `app/`, `dev/` und `hud.ts`. Das muss
   so bleiben, und kein anderes Modul darf beim Laden würfeln.
3. **Reihenfolge der Lichter.** Sie werden nach Wichtigkeit gesammelt, und das Limit schneidet hinten ab.
   Wer Lichter an anderer Stelle einsammelt, ändert Bilder.
4. **Grün heißt nicht abgedeckt.** `npm run smoke -- --abdeckung` schreibt nach `smoke-out/abdeckung.txt`,
   welche Zeilen in keinem Fall liefen; der Differenzlauf ergänzt den Bericht mit demselben Schalter. Für
   Zweige, die dort stehen, erst ein Szenario schreiben, dann umziehen.
5. **„gleich“ heißt nur, dass beide Stände dasselbe tun** – auch wenn das Szenario an seinem Zweck
   vorbeiläuft. Neue Szenarien einmal mit `--zeigen` ansehen und die Gegenprobe machen: einen Wert ändern
   oder zwei Schritte vertauschen, der Lauf muss ANDERS melden.
6. **Umbenannte Felder** in den Szenarien vorn ergänzen, die alten stehen lassen (`'shots.wailsShot|wailsShot'`),
   dann laufen sie gegen alte wie neue Stände. Gibt es einen Pfad in `watch` nicht, steht auf beiden Seiten
   `undefined`, und die Messung sagt nichts.
7. **Alte Rümpfe gegen neue vergleichen** (aus git, mit den Umbenennungen, per Skript): das findet auch, was
   kein Lauf erreicht. `tsc --noUnusedLocals` meldet 18 bekannte, harmlose Stellen
   (Importe und Zwischenwerte); mehr heißt, dass beim Umzug etwas übrig geblieben ist.

Das Muster im Code: Was eigenen Stand hat, ist eine Klasse und bekommt den Besitzer übergeben (`new Mist(game)`,
`new ChoiceMenu(app)`), der Rest ist eine Funktion `f(app, …)` bzw. `f(g, …)`. Zugegriffen wird direkt auf die
Instanz (`game.mist.fog`, `app.settings.visor`), ohne Weiterleitungen.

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
- **Was man am eigenen Leib spürt** (`src/game/feel.ts`): Ein Treffer stößt den Kopf von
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
- **Mündungslicht** (`src/game/weapons/flare.ts`): Es steht ein Stück vor dem
  Lauf und reicht 11 bis 13 Schritt; jede Gestalt des Relikts hat ihre Stärke, Dauer und Farbe. Im Rausch glüht es durch,
  statt zu flackern, und dicht vor einer Mauer wird es matter. Wo es ohnehin hell ist, dämpft es die Arena (`flare` in
  `ArenaDef`: Beinhaus). Ein Sägeblatt, das eben erst die Mündung verlässt, wird in diesem Licht dunkler gezeichnet
  (`glare`), sonst wäre es nur ein weißer Fleck.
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
    Alb violette Träume, das Klageweib Tränen, der Feuerteufel Glut; Wiedergänger und Gerippe stauben nur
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

```
src/
  main.ts          Einstieg: Aufbau und Hauptschleife
  app/             das Programm um das Spiel herum; app.ts hält den gemeinsamen Stand (Spielzustand,
                   laufende Partie, gewählte Arena und Stufe) und wechselt ihn (starten, pausieren,
                   zurück in den Titel); Eingaben, Menüs, Bild und Klang bekommen die App übergeben
    controls.ts    Eingaben: der Mensch am Steuer, globale Tasten, was sie in den Menüs bedeuten
    play.ts        ein Bild lang spielen
    menus/         die übrigen Zustände, je eine Datei: title.ts, brut.ts (Raum der Brut), paused.ts, choice.ts (Segenswahl), laden.ts (der Laden im Turm),
                   settings.ts (Einstellungen), dead.ts – gezeichnet werden sie in hud.ts und hud/
    pforte.ts      das Tor vor allem anderen (ab 18); recht.ts: die Links zu Impressum und Datenschutz
    picture.ts     ein Bild zeichnen: Kamera, Welt, Helm, HUD (Werte dafür: ui.ts), Nachbearbeitung
    ambience.ts    der Klang der Arena: Wasser, Wind, Glut, Nebel
    settings.ts    Einstellungen: Regler und Schalter; vollbild.ts: Vollbild, sobald der Browser es erlaubt
    duell.ts       die Aufstellung fürs Deathmatch (menus/duell.ts: die Seite davor und die Tafel danach)
    strecke.ts     wie viele man von jeder Art erlegt hat (steht im Raum der Brut)
    progress.ts    Bestwerte und freigeschaltete Arenen; lore.ts: welche Ersthinweise schon kamen; arrival.ts: die Ankunft
    store.ts       was der Browser sich merkt (localStorage)
  bot.ts           der Autopilot (?bot, ?sim)
  dev/             Hilfen zum Testen: switches.ts (Schalter der Adresse, die an der Partie drehen),
                   sim.ts (?sim), aufstieg.ts (?sim mit &turm: Aufstiege im Turm), zoo.ts (?zoo), art.ts (?debug=art)
  params.ts        die Schalter in der Adresse
  hud.ts           HUD und Menüs zeichnen
  hud/             pforte.ts (das Tor: ab 18), titel.ts (der Titel: Startseite und Arenen), brut.ts (die Tafel im Raum der Brut), einstellungen.ts (ihre vier Seiten),
                   knoepfe.ts (Knöpfe auf den Schaltflächen, der gezeichnete Controller), eisen.ts (womit alle Menüs zeichnen: Eisenplatten, Glut, Lettern,
                   Schädel als Zeiger); arena.ts (Texte, Anzeigen, Radar);
                   duell.ts (Deathmatch: Aufstellung, Anzeige im Kampf, Tafeln); laden.ts (der Laden im Aufzug des Turms);
                   dash.ts (der Schub: Leiste mit den Ladungen, Zähler am Fadenkreuz, Tempolinien);
                   notes.ts (was das Spiel sagt: Bühne, Zuruf, Ticker, Karte), lettering.ts (der Auftritt eines Titels);
                   relic.ts (das Relikt, seine Anzeige und seine Karten am Altar), arsenal.ts (die klassischen Waffen und ihre Anzeige), hand.ts (Wiegen, Licht und Feuer der Waffe),
                   logo.ts (das Logo im Titel und der Vorspann, in dem es geschmiedet wird), logoblut.ts (das Blut daran: quillt, läuft, tropft, trocknet);
                   schubarm.ts (der Arm beim Schub nach vorn), frame.ts (was ein Bild ausmacht); kit.ts (Farben, Kästen, Zeilen, Schriftzug)
  input.ts         Tastatur, Maus, Touch, Gamepad
  touchpad.ts      Touch-Steuerung für Mobilgeräte (Stick, Zielfläche, Knöpfe)
  audio.ts         Effekte + adaptive Musik
  klang/           Klänge, die eine eigene Datei haben: relikt.ts (Schuss, Laden, Wechsel), arsenal.ts (die klassischen Waffen), ghul.ts, koloss.ts,
                   rippenmaul.ts, speier.ts, blaehling.ts, irrlicht.ts, haescher.ts, wicht.ts, feuerteufel.ts, blutschwinge.ts,
                   wiedergaenger.ts, schinder.ts, gloeckner.ts, klageweib.ts, basilisk.ts, alb.ts, schemen.ts (samt Spieluhr), unke.ts, fuerst.ts,
                   marodeur.ts (Pfanne, Muskete, jeder Handgriff beim Laden, die Flasche), flaschenteufel.ts, gerippe.ts,
                   schub.ts (Rammstoß, Einschlag, wieder geladen), gnade.ts (einer taumelt, einen zerreißt es), herz.ts (der eigene Herzschlag),
                   blut.ts (reißen, klatschen, tropfen), pforte.ts (Riegel, Flügel, Ketten), vorspann.ts (Augen, Schädel, Hammerschläge)
  art/             Pixel-Art-Generatoren (Sprites, Schrift), dazu Rahmen und Glas des Helm-Visiers;
                   kloster.ts: die Farben des Klosterhofs (gezeichnet wird er in deko/ und tiles/)
                   portal.ts: die Maße des goldenen Tors (gezeichnet wird es in deko/tor.ts)
                   rose.ts: aus dem Beinhaus die Rose mit ihren Blättern
                   himmel/: die gemalten Himmel, je Karte ein Ordner (kloster/: Mond, tote Stadt, Wolken, Sterne; krypta/: geborstener
                   Mond, Steinkönige, Asche und Feuer; rabenstein/: das Auge des Sturms, Regenschleier, Henker, Galgenhügel, Stadt;
                   sonnengrab/: das Schwarze Loch samt gebogenem Licht, Nebel, Galaxien, treibende Trümmer); feld.ts: Maße und Rauschen, riss.ts: der Stift für den Horizont
                   schaedel.ts: der Schädel – ein Körper, aus jeder Richtung und in jeder Größe gezeichnet
                   relief.ts: der Bildhauer dazu – Figuren aus Kugeln, Walzen und Quadern, beleuchtet wie Stein
                   lettering.ts: die Lettern der Bühne, dazu kleine für die Zeilen der Startseite
                   logo.ts: das Logo (Lettern, Schädel, Hörner; das Blut fließt in hud/logoblut.ts) und das Zeichen; als Bilddateien schreibt es `npm run logo` nach docs/logo/
                   menue.ts: die Bilder der Menüs (Platten, Nieten, Zeiger, Grabsteine); pforte.ts: Ziffern und Ketten des Tors;
                   knoepfe.ts: Knöpfe und Tasten, der Controller; schraege.ts: aus einer Form eine Platte mit Schrägen
                   puppe.ts: Gliederpuppen, aus denen Pixelbilder werden; figur.ts: ihr Skelett, die Haltungen und
                   Bewegungen, dazu die Größen: klein, groß und bei Ghul und Wicht noch einmal
                   doppelt so fein (fein.ts: das Werkzeug dafür);
                   ghul.ts, koloss.ts, speier.ts, blaehling.ts, irrlicht.ts, haescher.ts (vier Beine, eigenes Skelett), wicht.ts,
                   feuerteufel.ts (samt Feuerball), blutschwinge.ts (Flughaut, eigenes Skelett), wiedergaenger.ts (zerfällt in Stücke),
                   schinder.ts (samt Haken und Balg), gloeckner.ts (samt Glocke, Dach und Krähe),
                   klageweib.ts (samt Schleier und Schrei), basilisk.ts (kein Skelett, sondern ein Weg; wird zu Stein),
                   alb.ts (samt Sternenmantel, Wecker und Mütze), schemen.ts (drei Masken, jede Bewegung dreimal), unke.ts (eigenes Skelett: eine Hocke mit Händen; samt Galle und Brut),
                   marodeur.ts (zwei Röcke; Muskete, Gabel, Ladestock, Flasche), flaschenteufel.ts (drei Kopfbedeckungen),
                   gerippe.ts (offener Brustkorb aus einzelnen Rippen, Schädel mit Gebiss, Maschinengewehr mit Gurt; zerfällt in Stücke),
                   fuerst.ts (die sieben Fürsten: ein Leib, sieben Gestalten, jede Bewegung siebenmal; samt Flüchen), tuch.ts (Tücher, die der Leib ausbeult: Klageweib, Alb und Schemen),
                   rippenmaul.ts, soeldner.ts (der Kämpfer im Deathmatch; seine elf Waffen in soeldner-waffen.ts);
                   vorlage.ts: die Vorlage für neue Figuren (nicht im Spiel)
    deko/          die Kulisse in der Feinheit der Gegner: was einen Körper hat, wächst oder verwest – für alle Karten
                   (kloster.ts, krypta.ts, beinhaus.ts, hoelle.ts, klamm.ts); index.ts sucht der
                   geladenen Karte ihre Bilder heraus; gebein.ts (Schädel, Rippen, Gerippe), gewaechs.ts (Bäume, Wedel, Laub),
                   krypta-feuer.ts und krypta-zier.ts (was in der Glutkrypta brennt; Banner, Maßwerk, Zackenkranz, dazu der Kristall über jedem Altar),
                   kloster-glas.ts und kloster-bau.ts (Fenster und Maßwerk des Klosterhofs; Turmhelme, Glocken, Tor, Brunnen, Banner, dazu die Laternen),
                   beinhaus-front.ts (Giebel, Gurte, Rose), klamm-stein.ts (Kristalle und Tropfsteine), masswerk.ts (das Profil um jede Öffnung in durchbrochenem Stein),
                   hoelle-orte.ts (was in der Hölle Ort für Ort steht), fackel.ts (Wandfackeln: Platte, Arm, Korb, Feuer), feuer.ts (Feuer- und Seelenflammen,
                   dazu lodern(): Feuer, dessen Umlauf sich schließt), riese.ts (der Schädel des Riesen im Beinhaus, der sich umdreht), gitter.ts (das Fallgitter),
                   gruftgruen.ts (Moos, Ranken und Wurzeln der Katakomben, flach auf Wand und Boden),
                   kerzen.ts (Opferkerzen, Leuchter, Totenlichter, das Lebenslicht), licht.ts (Wachs und Flamme),
                   beute.ts (Herz, Rausch, Schutzsiegel, Eisstern, Segen, Kerne, Ampullen), tor.ts (das Tor am Altar: Bogen, Zeichen, Sockel, Stufe),
                   geschosse.ts (Speichel, Fluch, Schlacke, Kugeln, Plasma, Sägeblatt, Kettenglieder), flecken.ts (Lachen, Brandstellen, Unkengalle: grau, das Spiel färbt sie),
                   gore.ts (was beim Treffer fliegt: Schwall in zwei Größen, Brocken, Knochen), schuss.ts (Feuer, Rauch, Explosion, Einschlag, Splitter),
                   geister.ts (die Geistertiere der Stufe IV: Kugelblitz, Schlange, Widder), werkzeug.ts (der Bildhauer: Puppe mit Rissen, Moos und Ruß)
    waffen/        was der Spieler in Händen hält: bank.ts (Zeichner), alter.ts (Ruß, Rost, Risse, Schrammen, Nieten), fleisch.ts und faust.ts (Hände),
                   feuer.ts (Mündungsfeuer); relikt.ts (das Relikt, in Lagen), relikt-teile.ts, relikt-koepfe.ts, relikt-schaedel.ts (Stufe III),
                   relikt-erweckt.ts (Stufe IV), relikt-gurt.ts (Kasten und Patronen beim Blei), relikt-vorrat.ts;
                   arsenal/ (die klassischen Waffen: je eine Datei, dazu Haltungen, Fundstücke und ihr Vorrat);
                   schubarm.ts (der Arm, mit dem man rammt)
    tiles/         Kacheln (Wände, Böden, Decken): je Arena eine Datei (abtei.ts: der Klosterhof; krypta.ts und koenige.ts: die Glutkrypta; beinhaus.ts und ossuar.ts: das Beinhaus; stadt.ts: Pflaster, Wasser und Mauerwerk der Klamm),
                   Geteiltes in common.ts, die Kachelnummern in ids.ts; fein/: Gesichter, Gebein und Kerzen in den Wänden, dazu Klosterhof, Glutkrypta, Beinhaus und Nebelklamm ganz, doppelt so fein
  gfx/             Renderer, Shader, Atlas; stains.ts (bringt, was an den Flächen klebt, zur Grafikkarte), glut.ts (malt Glut und Glutfälle), himmel/ (malt die gemalten Himmel, je Karte ein Shader; kopf.ts: was sie teilen)
  game/
    arena.ts       Aufbau einer Arena aus ihrer Karte: Höhen und Treppen, Kollision,
                   Wegfindung, Fallgitter, Türen, freier Himmel,
                   Finsternis und Nebel, Kulisse (Requisiten, Lichterketten)
    match/         Deathmatch: match.ts (Ablauf, Zählung, Wiederkehr), rivale.ts (wie ein Bot sieht, hört, kämpft, sucht, flieht und lauert), zielen.ts (wie er zielt und warum er danebenschießt), gehen.ts (damit er nicht gegen Wände läuft), waffen.ts und geschosse.ts (womit),
                   plaetze.ts (wo Beute liegt und wer wo aufsteht), data.ts (alle Zahlen, auch die der vier Stufen), kaempfer.ts (was Spieler und Bot gemeinsam haben)
    bake.ts        festes Licht: einmal beim Laden mit Schatten in ein 3D-Raster gerechnet
    arena-def.ts   wie eine Arena beschrieben wird (ArenaDef und ihre Teile)
    formen.ts      Blöcke, die keine Würfel sind (Felsbrocken, Knochenhaufen, Feuerschalen, Obelisken, Basalt), und die Hände des Titanen
    arenas/        die Karten: je Arena eine Datei, ARENAS in index.ts,
                   Lichtfarben und Fackeln in common.ts; abstieg/, zwingburg/ und katakomben/: die Orte der drei Level, je eine
                   Datei, dazu ihre Wege; level/: was sich die Level teilen (werk.ts setzt Teilkarten zu einer Karte zusammen); schau.ts: der Raum der Brut (steht nicht in ARENAS)
    schau.ts       der Raum der Brut: Vorführung (Show) und Kampf (Trial)
    data/          Tabellen: Monster, Fürsten, Male, Rotten (enemies.ts),
                   Rausch-Stufen, Kerne (arms.ts), Segen und
                   Mutatoren (perks.ts), Pakte (pacts.ts), Wellen (waves.ts), Hinweise zum Zusammenspiel der Brut (lessons.ts),
                   die Tafeln im Raum der Brut (brut.ts)
    entities.ts    Datenformen von Monstern, Geschossen, Pickups und Effekten
    difficulty.ts  Schwierigkeitsgrade: je Stufe eine Zeile Zahlen
    dash.ts        der Schub: Ladungen, wen er rammt und wie der fliegt, und seine Segen (Game hält ihn als game.dash)
    mercy.ts       der Gnadenstoß: wer taumelt, wie lange, wohin es den Schub zieht und was es dafür gibt (game.mercy)
    game.ts        Spieler (Segen, Lebenslichter), Rausch und Kern, Schaden und
                   Tod der Monster, Explosionen; ruft Regeln, Waffen, Mechaniken und KI und führt in draw()
                   durch das Bild
    rules/         die Regeln (Game hält sie als game.rules): rules.ts (Wellen, Vorzeichen, Ruf und Rufserie, Lohn),
                   loot.ts (was Gegner fallen lassen), souls.ts (Seelenschale)
    common.ts      Werte, die Game, Waffen, Mechaniken und KI teilen (Farben, Zustände der Monster)
    weapons/       die Waffe, je Sache eine Klasse mit Zustand, Konstanten und Verhalten: relic.ts (das Relikt: Stufen, Kerne,
                   Magazin, Schuss; game.rules.relic), gun.ts (Strahl, Auto-Feuer; game.gun), lead.ts (der Kern Blei: Leuchtspuren,
                   Hülsen), bolts.ts (Bolzen), blades.ts (Sägeblätter), cores.ts (Kettenblitz, Zünder), discharge.ts (Entladung und
                   Schockwelle); auf Stufe IV orbs.ts und bonds.ts (Kugelblitz, stehende Blitze), rams.ts (Widder),
                   serpents.ts (Schlangen), pyres.ts (Feuer am Boden); casings.ts (leere Hülsen, in der Luft und am Boden),
                   flare.ts (das Mündungslicht); arsenal.ts (die klassischen Waffen), plasma.ts (die Kugeln ihrer Plasmakanone),
                   laeufe.ts (die drehenden Läufe ihrer Chaingun), raketen.ts (ihre Raketen), granaten.ts (ihre Granaten und
                   Minen), riss.ts (der Riss der Gravitationsgranate), bolzen.ts (die Bolzen des Plasmagewehrs), laser.ts (der Strahl), klinge.ts (die Hiebe der Machete), wurf.ts (die geworfene Machete),
                   zweitschuss.ts (die zweite Taste, wo man sie hält: zielen, merken, schwenken, fächern)
    mechanics/     die Arena-Mechaniken, je eine Klasse mit Zustand, Konstanten, Update,
                   Lichtern und Zeichnen (Game hält sie als game.hell, game.mist …):
                   stationen.ts (eine Arena als Level: Orte hintereinander, siehe unten), gates.ts (Fallgitter), hell.ts (Funkenflug und Funkensturm,
                   Glutbrocken, Brandherde, Glut auf der Haut), water.ts (Wasser), torch.ts (Taschenlampe),
                   doors.ts, mist.ts (Nebelklamm: Steintüren, Nebel und Nebelflut),
                   gewitter.ts (Rabenstein und Dach der Zwingburg: Regen, Wetterleuchten, der Blitz in die Räder),
                   leere.ts, wurf.ts, sog.ts, irrsterne.ts (Sonnengrab: Sturz, Wurfkreise, Sog und wandernde Lichter; Sturz und Sog auch am Grund der Katakomben),
                   scene.ts (Kulisse: Requisiten),
                   portal.ts (das Tor am Altar, wenn eine Arena bezwungen ist: Ablauf, Bogen, Stufen – das Wurmloch
                   malt `GATE_FS` in gfx/shaders.ts),
                   yard.ts (Klosterhof: Raben; Ringe im Wasser), newts.ts (Glutkrypta und Hölle: Glutechsen), glut.ts (was auf der Glut lebt),
                   gaffer.ts (Beinhaus: Schädel, die sich umdrehen), orgel.ts (Beinhaus: Organist und Rose)
    ai/            die Gegner-KI, je Art eine Klasse mit Zustand, Konstanten und Verhalten
                   (Game hält sie als game.alb, game.lord …): foot.ts (Fußvolk: Ghul, Koloss,
                   Wiedergänger, Wicht, Irrlicht, Speier, Blähling), leaper.ts (Häscher), marauder.ts (Marodeur und Flaschenteufel),
                   rattler.ts (Gerippe: Feuerstoß und Rolle),
                   wraith.ts (Schemen), toad.ts (Unke, ihre Galle und deren Pfützen), ringer.ts
                   (Glöckner), thief.ts (Langfinger), alb.ts, basilisk.ts, banshee.ts (Klageweib),
                   flayer.ts (Schinder und Haken), pyro.ts (Feuerteufel), bat.ts (Blutschwingen), maw.ts (Rippenmaul),
                   lord.ts (Fürst des Blutmonds), gang.ts (die gezeichneten Figuren und ihre Toten)
                   Was alle betrifft: brood.ts (die Schleife über die Brut: Erscheinen, Fühlung,
                   Tempo, Gedränge), shots.ts (Geschosse der Brut), squads.ts (Rotten),
                   rifts.ts (Brutpforten), director.ts (Regie: führt durch eine Welle, Nachschub)
    draw/          Zeichnen, was in keine der Klassen oben gehört: brood.ts (die Monster samt Fürst:
                   Haltung, Schein, Mal, Schatten), loot.ts (Beute und Lichtsäulen), lamps.ts (Fackeln,
                   Laternen, Kristalle), effects.ts (flache Flecken, Leuchtspuren, Blitze, Ringe,
                   Feuerbälle), fumes.ts (Feuer, Rauch, Explosionen und Einschläge als gezeichnete Bilder, mit eigenem Zufall), theme.ts (Farbstimmung samt Blutmond und Finsternis),
                   bande.ts (gezeichnete Figuren – Ghul, Koloss, Speier, Blähling, Irrlicht, Häscher, Wicht,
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
(`gate`), die Klamm zu Treppen (`stair`), Wasser (`water`),
Steintüren (`door`), Finsternis (`dark`) und Nebel (`mist`).
Texturen dürfen je Zelle gewählt werden – bei Wänden auch je Blickrichtung.
Mit `stacked` bekommen hohe Blöcke auch zu einem niedrigeren Nachbarblock hin
eine Wandfläche, mit `readable` wird keine Wandtextur gespiegelt, damit
Kennungen lesbar bleiben.

Kulisse steht ebenfalls in der Arena: `props` sind Requisiten – Sprites, die
sich zur Kamera drehen, fest an einer Wand hängen (`face`, auf Wunsch mit
eigener Rückseite), von der Decke hängen (`hang`) oder flach am Boden liegen
(`flat`); sie können flattern (`frames`, `wind`), leuchten (`glow`), dampfen
oder tropfen (`emit`) und Geräusche machen (`sound`). `strings` sind Lichterketten zwischen
zwei Punkten, `ravens` Plätze, auf denen Raben hocken, `wet` sagt, wo man Ringe im Wasser zieht. Lichter
kennen neben dem Flackern drei Betriebsarten (`mode`): `blink` (Warnlicht),
`broken` (Wackelkontakt) und `steady`; mit `far` brennen sie auch jenseits von
`lightReach` (nur für Wahrzeichen). Gerät und Bauteile der Hölle stehen in `src/art/hell.ts`, die der übrigen Karten in `src/art/deko`.

Alles, was einen Körper hat, wächst oder verwest (Standbilder, Gerippe, Schädel,
Bäume, Farne, Getier), steht in `src/art/deko` und hat dieselbe Feinheit wie die
Gegner: 64 Bildpunkte je Schritt. Für alle Karten zusammen wäre das zu viel für
den Atlas, darum legt `Renderer.setScenery()` beim Laden nur die Bilder der
geladenen Karte hinein, jedes zweimal: voll für die Nähe und halb so groß
(`name~`) für die Ferne, damit es dort nicht flimmert; `prop()` wählt. Ein neues
Bild trägt man in seiner Datei unter dem Namen ein, den die `props` der Karte
nennen; gezeichnet wird es erst, wenn eine Karte es braucht. Was in jeder Karte
vorkommen kann (Geschosse, Flecken, Brocken, Beute), steht in `ueberall`. Passt es nicht mehr
in den Atlas, fehlt es im Spiel, und die Konsole meldet es (der Rauchtest schlägt
dann an). Am meisten braucht das Beinhaus: dort kann der Atlas nach unten noch
einmal wachsen, damit den Gegnern genug bleibt. In die Breite wächst er nicht, darum
ist er von Anfang an 2048 breit (`BREIT` in `atlas.ts`).

Kacheln haben 32 × 32 Bildpunkte. Klosterhof, Glutkrypta, Beinhaus, Rabenstein, Hölle und
Nebelklamm zeigen sie doppelt so fein, mit 64 × 64 (`fein: true` in der Karte).
Beides steht in `src/art/tiles/fein`:

- *Von Hand gezeichnet* ist, was ein Gesicht hat, aus Knochen ist, brennt oder fließt.
  Es ersetzt die Kachel seiner Nummer (`FEINE` in `index.ts`) in jeder Karte, auch in
  denen ohne `fein` – das trifft nur das Wasser (`fluss.ts`). Die Figuren stehen in
  der groben Datei nicht mehr. Das Mauerwerk um sie herum ist aus demselben Stein
  wie das daneben: gemeißelt.
- *Nur fein* gibt es die Kacheln einiger Orte der Hölle (`hoelle-orte.ts`): Sie haben eine
  Nummer, aber keine grobe Fassung, und taugen darum nur für Karten mit `fein: true`.
- *Gemeißelt* ist in allen Arenen der Stein: Keine ihrer Kacheln ist hochgerechnet, auch
  Mauern, Böden und Decken nicht (`kloster-` und `krypta-mauern.ts`, `-pfeiler.ts`, `-boeden.ts`, dazu `kloster-saeulen.ts`;
  `klamm-fels.ts`, `klamm-boeden.ts`, `klamm-mauern.ts` und `gruft.ts` für die Gebeinhallen; `beinhaus-mauern.ts`,
  `beinhaus-boeden.ts` und `siederei.ts` für Stein, Böden und Holz des Beinhauses; `hoelle-fels.ts` für den Krater,
  `hoelle-obsidian.ts` für Pfeiler, Nadeln, Dächer und Pyramide, `hoelle-bau.ts` für Pflaster, Torhalle, Sarkophage und
  Basalt der Hölle). Statt Farben setzt
  `meissel.ts` Höhen – Quader, Fugen, Risse, Zeichen –, und das Licht von links oben sucht die
  Farbstufe. Fugen und Gesimse liegen, wo sie in der groben Kachel liegen. Einige dieser Kacheln
  (Basalt, Gewölbe, Rost, Altar; aus dem Klosterhof Bruchstein, Pfeiler, Bohlendecke, Gesims; aus der Klamm
  der Stein der Gruft, ihr Gewölbe auf Rückgraten und die Asche) stehen auch in den anderen Arenen. Was gewachsen ist – Fels, Moos, Erde –,
  hat keine Fugen, an denen es aufhören könnte: Darum läuft es am Rand jeder Kachel nach demselben Rauschen und nur
  in der Mitte nach dem eigenen (`randgleich()` in `klamm-fels.ts`, `schollen()` in `klamm-boeden.ts`). So passt jede
  Kachel an jede, in beliebiger Reihenfolge.
- *Fehlt eine*, macht `verfeinern.ts` sie beim Laden aus der groben: gleiche Steine und Fugen, aber
  gebrochene Kanten, Haarrisse, Abplatzer und Korn. Das ist nur der Notbehelf für neue Kacheln, in den
  Arenen braucht ihn keine mehr.

Wer eine Kachel ändert, ändert also ihre feine Fassung (unter ihrer Nummer in `FEINE`); die grobe zeigt nur noch, wo Steine und
Fugen einmal lagen. Eine neue Arena wird mit `fein: true` fein. Kommt in einer Karte eine feine Kachel
vor, legt `Renderer` alle Lagen in 64 × 64 an, grobe einfach verdoppelt; aus der Ferne
gilt eine Fassung mit 32 × 32, damit nichts flimmert.

**Glut** ist keine Kachel mehr, sondern wird in jedem Bild gemalt. `src/art/glut.ts` liefert ein Muster aus
Zahlen (Adern, Relief der Kruste, Haarrisse, Schlieren; vier mal vier Felder groß), `src/gfx/glut.ts`
macht daraus im Shader Farbe: Darum wandert die Hitze, Adern schwellen an und Risse gehen auf und zu, und
alles bleibt trotzdem in ganzen Bildpunkten und festen Farbstufen. Wo Ufer ist und wo ein Fall aufschlägt,
sagt `Arena.glutMap()` je Zelle – eine Karte braucht dafür nichts weiter als `lava: true` und `T.LAVAFALL`.
Läuft Glut durch eine gezeichnete Kachel (die Lippe über einem Fall, das Maul in der Klamm), bekommen diese
Bildpunkte den Alphawert `GLUTFLUSS`, dann fließt sie dort mit.
Was darauf lebt, zeichnet `src/art/deko/glut.ts`; wann und wo es geschieht, bestimmt `src/game/mechanics/glut.ts`
allein aus Zeit und Zelle. Es zieht nie aus dem Zufall des Spiels: Sonst verschöbe jede Blase die Partie.

**Der Himmel** wird für jede Karte in `SKY_FS` (`src/gfx/shaders.ts`) aus ihren Farben (`theme.sky`) gerechnet.
Klosterhof, Glutkrypta, Rabenstein und Sonnengrab haben einen eigenen (die drei Level leihen sich davon, je Station): `ArenaDef.himmel` nennt ein Bild aus `src/art/himmel`, und
`src/gfx/himmel` malt daraus ein Panorama, 1536 Bildpunkte rundum und doppelt so fein wie der gerechnete. Gezeichnet
sind Mond, Wolken, Sterne, Gesichter und Horizont, gerechnet nur, was sich bewegt (Polarlicht, Feuer, Rauch,
Wetterleuchten). Das Bild kennt keine Farben, nur Mengen (wie hell, wie dicht, wie tief): Die Farben kommen auch
hier aus `theme.sky`, darum wirken Finsternis, Rausch und Blutmond von selbst. Wie weit der Mond aufreißt, sagt
`Sky.blood`; `Sky.blitz` sagt dem Himmel über dem Rabenstein, wie hell es gerade blitzt und der wievielte Blitz es ist, und dem über dem Sonnengrab, wie stark das Loch gerade zieht. Dieser Himmel
reicht auch unter den Horizont, weil man zwischen den Inseln hinabsieht. Die Himmelsrichtungen stehen fest (Osten 0, Süden 384, Westen 768, Norden mit dem Mond 1152); was
tiefer als gut 25 Bildpunkte über dem Horizont steht (in der Krypta 30 bis 40), verdecken die Mauern.

Ein weiterer Himmel ist ein Ordner in `src/art/himmel` (liefert Bild und Lagen, eingetragen in `MALER`) und ein
Shader in `src/gfx/himmel` (eingetragen in `HIMMEL_FS`). Übersetzt und gemalt wird er erst, wenn man seine Karte betritt.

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
(`LORD_*`, `ESCORT`), sein Zorn (`WRATH_PER_LORD`), Belohnung, Rotten, die Freischaltung (`UNLOCK_WAVE`) und das Ende (`WAVES`, `WON_SCORE`; eine einzelne
Arena weicht mit `ArenaDef.waves` davon ab – ein Vielfaches von vier, damit ein Fürst das Finale macht).

Den Ablauf führt die Regie (`Director` in `src/game/ai/director.ts`) in drei Phasen: `herald`, `fight`, `rest`. Was in einer
Welle steckt, wer nachrückt und was in der Pause geschieht, sagen ihr die Regeln (`src/game/rules/rules.ts`: `nextWave()`, `pick()`, `cleared()`, `rest()`).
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
(`PACK_SPLIT`). Ist der Spieler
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
`src/art/deko/geschosse.ts`. Gezeichnet ist der Basilisk (`src/art/basilisk.ts`): Der Strahl beginnt zwischen den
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
1120 Läufe, +3 % – am Rand der Streuung). Messbar härter macht der Schwarm
die Hölle (Templer, je 480 Läufe: 391 s gegen 425 s), in der schon die Umgebung
viel austeilt. Seine Bisse, knapp 3 Leben je Minute, kommen dort zum übrigen
Schaden hinzu. In der Krypta (454 s gegen 460 s) und den anderen Arenen
bleibt der Unterschied innerhalb der Streuung. Von rund 33 Stößen je
Templer-Partie trifft ihn jeder vierzehnte, knapp die Hälfte fängt er im
Sturz ab; ohne den Sprung trifft etwa jeder sechste. Ihre Klänge stehen in
`src/audio.ts` (`flutter()`, `screech()`, `stoop()`, `batDie()`) und in
`src/klang/blutschwinge.ts` (schlucken, aufschlagen, platzen).

Der Marodeur macht das Spiel weder schwerer noch leichter als der Gegner, dessen Platz er einnahm: je Stand 624 Partien in
Gruft, Krypta, Beinhaus, Hölle und einer früheren Arena, mit dem schwachen und dem starken Schützen von `npm run balance`, und nach dem
Umbau der ersten drei Arenen dort noch einmal je 648 mit dem schwachen. Bei der längsten Messreihe jeder Arena lag der Unterschied
innerhalb der Streuung; kürzere (48 bis 72 Partien) schlugen mal nach oben, mal nach unten aus. Der Bot hört allerdings das
Zischen nicht: Er stößt sich erst zur Seite, wenn die Kugel schon fliegt. Die Werte stehen in `ENEMIES` (`src/game/data/enemies.ts`), die Kugel, das Laden und das Pulver oben in `src/game/ai/marauder.ts`.

Das Gerippe kommt zusätzlich und macht das Spiel trotzdem nicht messbar schwerer. Über die damals neun Arenen schaffte der schwache
Schütze 7,8 Wellen ohne und 7,7 mit ihm (je 432 Partien), der starke 11,0 und 10,7 (je 288). Der Anteil der Partien, die vor
dem Ende der achten Welle endeten, stieg von 53 auf 55 % (±3) und von 8 auf 11 % (±2), beides innerhalb der Streuung.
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
Auslauf bieten. Mit den klassischen Waffen liegen sie ab der zweiten Arena um `KLASSISCH_LEICHTER` tiefer (`gradeOf`), im Deathmatch nicht. `&grund=N` probiert eine andere aus, auch mit `npm run balance -- klamm --mit='grund=4'`.

Glut ist Teil des Gitters: Läufer bekommen ein eigenes Wegfeld, das sie nie
betritt (`flowWalk`), Flieger nehmen das direkte (`flow`). Den Glutschein
berechnet die Arena einmal als Lichtkarte; der Level-Shader liest sie aus
derselben Textur wie die Deckenverschattung, Sprites bekommen ihn auf der CPU.

Ein Level aus mehreren Orten ist eine gewöhnliche Karte mit `ArenaDef.stations`: je Ort Name, Zahl der Wellen, Ankunft, Altar und die
Fallgitter zurück und voran, dazu, wenn gewünscht, Farbstimmung, Himmel, Fürst, Funkenflug, Räder fürs Gewitter und der Sog des Schwarzen Lochs. Ein Ort ist, was zwischen den Gittern zusammenhängt;
`Stations` (`mechanics/stationen.ts`) lässt die Brut nur dort antreten (`Arena.confine`). Die Karte setzt `plan()` in
`arenas/level/werk.ts` aus Teilen zusammen: Jeder Bau hat seine eigene Karte, Legende und Höhen und zählt seine Koordinaten von
seiner Ecke aus. Ein siebter Ort ist also eine Datei mehr und eine Zeile in `STATIONEN`. Die Karte benutzt mehr als die 256 Kacheln, die
WebGL2 zusichert; was auf den wenigen Geräten geschieht, die nicht mehr können, steht in `gfx/lagen.ts`.

Höhen stehen in einer zweiten Karte (`heights`), Zeile für Zeile parallel zur
ersten: je Zelle eine Ziffer in Viertelschritten (`4` = eine Einheit). Eine
Treppenzelle steigt in ihre Richtung um eine halbe Einheit an – gezeichnet in
vier Stufen, begangen als Rampe; alles andere über 0,3 ist eine Kante. Daraus
baut die Arena die Stirnflächen von Stufen, Terrassen und Ufern und eine
gerichtete Wegmaske (`walkMask`): Läufer kommen hinunter überall, hinauf nur
über Treppen, und ihr Wegfeld (`flowWalk`) weiß das. Schüsse und Blicke
prüfen das Gelände in drei Dimensionen (`sight`, `rayLevel`), Körper stehen
auf dem höchsten Boden unter sich (`groundBox`). Arenen ohne Höhenkarte
bleiben eben und rechnen wie zuvor.

Wasser ist wie Glut ein abgesenkter Boden, nur harmlos: es bremst, schimmert
über dieselbe Lichtkarte und fließt im Shader texelweise. `shade` regelt je
Zelle das Himmelslicht – 1 unter freiem Himmel, 0 unter Dächern, darunter für
Gassen, in die kaum Mondlicht fällt; die Übergänge weicht die Arena selbst
auf, und Sprites bekommen denselben Wert auf der CPU.
Fallgitter brauchen keine eigene Karte: Zellen mit `gate` sind Durchgänge,
benachbarte bilden ein Gitter, und die Arena findet selbst heraus, welche
Räume es verbindet. `Arena.planGates()` zieht für jeden Wechsel einen
zufälligen Spannbaum über die Räume – dessen Gitter bleiben offen, von den
übrigen fallen so viele wie gewünscht. Ist ein Gitter unten, steht es in
`solid` (hält Spieler, Läufer und Speier auf), aber nie in `shot` (Kugeln und
Blicke gehen durch); `hard` kennt nur die Mauern, und danach richten sich die
Irrlichter (`flowSlip`). Gezeichnet werden die Gitter nicht im Level-Mesh,
sondern jedes Bild neu als senkrechte Sprite-Flächen (`SpriteBatch.wallQuad`).

Der Funkenflug der Hölle (`embers: true`) braucht keine eigene Karte: Die Arena merkt sich jede begehbare
Zelle ohne Decke (`Arena.sky`). Zu sehen ist
ein Kasten aus Funken um die Kamera, die bei ruhigem Himmel träge aufsteigen
und im Sturm als Striche mit dem Wind herabjagen. Der Funkensturm ist ein
einziger Wert (`Hell.fury`), den `Game.theme()` in Nebel, Grundlicht und
Himmel mischt; `Theme.sky.hell` schaltet den Höllenhimmel ein (schwarze Sonne
mit Flammenkranz, Aschewolken, Vulkane am Horizont, Funken) und lässt ihn über
1 hinaus wüten (Ausbrüche, Lavabomben). Glutbrocken (`Hell.call()`)
fallen nur auf Zellen unter freiem Himmel und treffen nur, wer
dort steht; die Glut auf der Haut ist `Hell.sear`. Anders als in der Krypta
liegt die Lava hier auf mehreren Höhenstufen – ihre Oberfläche kennt
`Arena.surfaceAt()`. Mit `flanks` zeigen hohe Mauern, die auf verschieden
hohen Sockeln nebeneinanderstehen (die Kraterwand über drei Terrassen), ihre
Flanke zur niedrigeren Nachbarin, statt dort durchsichtig zu sein.

Das Gewitter am Rabenstein (`rods`: vier Räder, jedes mit den Halbachsen seiner Lache) besteht aus zwei
Teilen: Was trifft, rechnet `Gewitter.update()` je Rad (laden, einschlagen, Strom im Wasser); wie hell es ist, steht in einem
einzigen Wert (`Gewitter.flash`), den `Game.theme()` in Nebel, Grundlicht und Himmel mischt. Der Regen ist wie der
Funkenflug ein Kasten um die Kamera und fällt nur auf Zellen unter freiem Himmel. Er rechnet allein aus Zeit und Nummer des
Tropfens, ohne Zufall.

In den Kachelstapel der Grafikkarte kommen mit jeder Karte nur die Kacheln, die sie
benutzt (`Renderer.setLevel()`): zugesichert sind dort nur 256 Lagen.

Wo eine Karte `abyss` hat, ist kein Boden (`arena.ts` baut nur die Unterseite der Inseln, `undersides()`): Wege, Sicht und Schuss gehen
darüber hinweg, wer dort steht, fällt (`Arena.inAbyss()`). `leaps` nennt die Wurfkreise; im Wegenetz der Brut zählt ein
Wurf als ein paar Schritte (`linkLeaps()`). `pull` schaltet den Sog ein, `stars` setzt die Irrsterne. Weil unter solchen Karten der Himmel
weitergeht, malt der Renderer ihn dort zweimal, aufrecht und gespiegelt, und die Schablone des Tiefenpuffers trennt, was
Spiegelboden ist und was Leere (`punch()`).

Die Nebelklamm ist nicht als ASCII getippt, sondern aus Rechtecken und Ovalen gebaut (`planKlamm()`), dazu
bekommt jede Zelle einen Bereich (`KZ`), der Mauerwerk, Boden, Decke und
Mauerhöhe vorgibt. Am Ende rechnet der Plan ein Höhenfeld für alles, worüber
kein Himmel steht – Fels, aber auch Höhlen, Gänge und Arkaden: am Rand eines
Hofs steht das Gebirge so hoch wie dessen Mauer (in der Klamm gezackt),
dahinter steigt es in Stufen an. Damit das von jedem Hof aus lückenlos
aussieht, gibt es `CellType.over` („Fels über dem Dach“): eine überdachte
Zelle zählt für die Flanken (`flanks`) als Mauer dieser Höhe. Jede Mauer zeigt
dem Raum davor dessen Mauerwerk und darüber den Fels – die Textur wird je
Blickrichtung gewählt. Die Sprites der Klamm stehen in `src/art/deko/klamm.ts` und
`src/art/deko/klamm-stein.ts`, ihre Steintür in `src/art/deko/klamm-tuer.ts`.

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
Finsternis bleibt nur ein Rest. Wie stark beides ist, steht je Stufe der Einstellung `ENEMY CONTRAST` (gemerkt unter `kontrast`: 0 bis 2) in `LEVELS`.

### Hilfen zum Testen (URL-Parameter)

- `?arena=2` (oder `?arena=krypta`, `?arena=gruft`, `?arena=beinhaus`, `?arena=rabenstein`, `?arena=hoelle`, `?arena=klamm`, `?arena=sonnengrab`, `?arena=abstieg`, `?arena=zwingburg`, `?arena=katakomben`) – startet in dieser
  Arena, auch wenn sie noch gesperrt ist; `?unlock` öffnet für diesen Besuch
  alle Arenen
- `?stufe=1` (oder `?stufe=novize`, `pilger`, `templer`, `maertyrer`) – wählt
  für diesen Besuch den Schwierigkeitsgrad
- `?pforte` – stellt das Tor mit der Altersabfrage hin, auch wenn schon geantwortet ist oder es beim Testen sonst entfällt
- `?vorspann=0` – ohne den Vorspann gleich auf die Startseite; `?vorspann` zeigt ihn auch dort, wo er sonst entfällt
  (mit `?arena`, `?debug`, `?nohud`)
- `?bot` – Autopilot spielt; `?bot&t=60` spult 60 Sekunden vor (was kommen darf –
  `&nur`, `&ohne`, `&kern` – gilt dabei von Anfang an; Vorzeichen, Male,
  Rotte, Funkensturm und Nebelflut kommen danach)
- `&welle=8` – die Partie beginnt mit dieser Welle; `&pakt=glass` stellt jede Welle, für die der
  Altar ihn anbieten dürfte, unter diesen Pakt, samt Lohn (`haste`, `glass`, `dearth`, `host`, `brutes`, `marks`); `&grund=3` setzt die Grundschwierigkeit der Arena (alle drei nur mit
  `?bot` oder `?sim`)
- `&station=3` – in einem Level (Abstieg, Zwingburg, Katakomben) beginnt die Partie an dieser Station, mit ihrer ersten Welle (auch mit `?zoo`)
- `?sieg` – jede Partie beginnt damit, dass die Arena eben bezwungen ist: das Tor öffnet sich (`?sieg=4`: es ist schon vier
  Sekunden her). Geht von Hand – gemerkt wird davon nichts – und mit `?bot`, der dann hindurchgeht
- `?bot&boss` – der Fürst erwacht sofort; `?bot&segen` zeigt die Segenswahl;
  `&perk=vamp,ward` gibt der Partie diese Segen gleich mit
- `?mut=dark` – jede Welle steht unter diesem Vorzeichen, auch wenn man selbst spielt; mit `&t=` erst nach dem Vorspulen (`gold`, `swarm`,
  `dark`, `brittle`, `fever`, `hunt`, `powder`, `marked`); `&elite`
  zeichnet alle Monster, die gerade da sind (`&elite=shield` mit einem
  bestimmten Mal); `&taumel` lässt sie alle taumeln, bereit für den Gnadenstoß; `&funkensturm` lässt in der Hölle gleich den
  Funkensturm losbrechen (`&funkensturm=20`: er tobt 20 Sekunden); `&nebel` lässt
  in der Nebelklamm gleich die Nebelflut steigen (`&nebel=30`: sie steht 30
  Sekunden); `&gewitter` lädt am Rabenstein gleich alle vier Räder auf (`&gewitter=1`: nur eines); `&sog` lässt das
  Loch überm Sonnengrab gleich Atem holen (`&sog=20`: es zieht 20 Sekunden)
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
- `&kern=saw` – nur noch dieser Kern (`arc`, `blast`, `plasma`, `saw`, `burn`, `lead`); mit `?bot` und `?zoo` ist er gleich
  geladen. `&wuchs=4` hält [das Relikt](#das-relikt) auf dieser Stufe (1 bis 4), auch ohne Bot
- `?waffen=klassisch` – für diesen Besuch die [klassischen Waffen](#die-klassischen-waffen), `?waffen=relikt` das Relikt; `?arsenal=alle` hängt
  alles an den Gürtel, und nichts geht aus, `?arsenal=flinte` (`pistole2`, `uzi`, `uzi2`, `plasma`, `chaingun`, `doppelflinte`, `raketenwerfer`, `plasmagewehr`, `laser`, `machete`, `granatwerfer`, `gravitation`, `dumdum`, `spreng`, `superschrot`) legt nur diese in die Hand, mit der `2` als Paar
- `?deathmatch` – beginnt gleich ein [Deathmatch](#deathmatch): `&arena=krypta`, `&gegner=5`, `&koennen=veteran` (`futter`, `soeldner`, `veteran`, `henker` oder 1 bis 4), `&kills=20`
  oder `&minuten=10` (nur Werte, die es auch im Menü gibt); mit `&bot` spielt der Autopilot, `&t=40` spult vor
- `?andrang=0.3` – so voll ist der Turm (1 = wie ursprünglich gedacht; sonst gilt je Stufe, was in `src/game/turm/probe.ts` steht)
- `?turm` – beginnt gleich im [Turm](#der-turm), `?turm=3` auf der dritten Etage (1 bis 23) mit passender Bewaffnung; `&station=4` an deren vierter Station,
  mit `&bot` spielt der Autopilot, `&t=40` spult vor. `&geld=500` gibt so viel Geld mit, und `&fahrt` beginnt im Aufzug zu dieser Etage, also im Laden: `?turm=5&fahrt&geld=800`
- `?brut` – führt gleich in den Raum der Brut; `?brut=colossus`, `?brut=lord.ash` oder `?brut=7` schlägt diesen Gegner auf
- `?zoo` – stellt alle Monster und jede Beute nebeneinander auf (`?zoo=neu`: Häscher, Schemen,
  Unke, Glöckner, der Marodeur mit seinen beiden Flaschenteufeln und der Langfinger; `?zoo=grauen`: Wiedergänger – einer
  davon als Haufen Gebein –, Alb (enttarnt), Basilisk, Klageweib und Schinder; `?zoo=wichte`: ein
  Rudel Wichte und zwei Feuerteufel; `?zoo=schwarm`: sechs Blutschwingen – drei im Kreisen,
  eine im Schrei, eine im Sturz, eine benommen; `?zoo=ghul`, `?zoo=koloss`, `?zoo=speier`, `?zoo=blaehling`, `?zoo=irrlicht`, `?zoo=haescher`, `?zoo=wicht`, `?zoo=feuerteufel`, `?zoo=blutschwinge`, `?zoo=wiedergaenger`, `?zoo=schinder`, `?zoo=gloeckner`, `?zoo=klageweib`, `?zoo=basilisk`, `?zoo=alb`, `?zoo=schemen`, `?zoo=unke`, `?zoo=marodeur`, `?zoo=flaschenteufel`, `?zoo=gerippe`, `?zoo=rippenmaul`: einer davon in allen
  Bewegungen; `?zoo=fuerst`: ebenso der Fürst, alle paar Sekunden ein anderer der sieben; `?zoo=lord`: zum Zoo dazu der Fürst,
  `?zoo=male`: jedes mit einem Mal, `?zoo=glut`: Glutsäulen in vier Stadien,
  `?zoo=soeldner`: der Kämpfer aus dem Deathmatch in allen Bewegungen und mit jeder Waffe,
  `?zoo=brocken`: Glutbrocken der Hölle in vier Stadien samt zwei Brandherden (ohne Monster),
  `?zoo=leer`: nur die Arena)
- `&at=16,27,-90` – stellt den Spieler an diese Stelle (x, z, Blickrichtung in
  Grad); `&gitter=zu` lässt alle Fallgitter herab; `&nohud` blendet das HUD
  aus (für Bilder). In der Nebelklamm laufen nach `&at` noch ein paar
  Schritte Spielzeit, damit die Lampe brennt und Türen offen stehen
- `&visier` – schaltet für diesen Besuch das Helm-Visier ein (`&visier=0`:
  aus), gleich was eingestellt ist
- `?sim=3&turm=1` – der Autopilot steigt dreimal im Zeitraffer durch den Turm und kauft unterwegs ein; in der Konsole steht je Etage als JSON, was er verdient, gekauft und ausgehalten hat.
  `&bis=23` ist die letzte Etage (sonst acht), `&versuche=4`, so oft darf er auf einer fallen; mit `&laden=0` kauft er nichts, mit `&laden=segen` bekommt er stattdessen nach jeder Etage einen
  Segen umsonst, wie vor dem Laden. Ein ungeschickter Spieler ist `&turn=2&noise=0.3&rammen=0` (`src/dev/aufstieg.ts`)
- `?sim=5` – spielt 5 Partien im Zeitraffer, Ergebnis in der Konsole
  (`&cores=0` / `&alt=0` / `&dash=0`: der Bot ignoriert Kerne, die Entladung (oder den Zweitschuss)
  bzw. den Schub; `&rammen=0`: er benutzt ihn nur zum Ausweichen; `&arena=2` für die Glutkrypta, `&arena=3` fürs Beinhaus,
  `&arena=4` für den Rabenstein, `&arena=5` für die Hölle, `&arena=6` für die Nebelklamm, `&arena=7` für das Sonnengrab, `&arena=8` für den Abstieg, `&arena=9` für die Zwingburg, `&arena=10` für die Katakomben; `&stufe=...` und `&perk=...` wie oben;
  `&simmax=1800` lässt eine Partie höchstens so viele Sekunden dauern, sonst
  900; `&kern=burn` misst einen Kern allein; `&turn=1.6&noise=0.3` macht den Bot zu einem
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
  `kerne` (geladene Kerne je Art), `nova` (Kern-Entladungen), `sprung` (Schübe), `rammen` (Gerammte /
  dabei Getötete / Einschläge / vom Domino Umgerissene), `gnade` (Taumelnde / davon Große /
  Gnadenstöße / Leben dafür / vom Schlachtfest Angesteckte), `altar` (Segen aus der Seelenschale),
  `kraft` (aufgesammelte Kraftgaben), `licht` (gefundene Lebenslichter /
  abgewendete Tode), `dieb` (erlegte / gesichtete Langfinger), `galle`
  (Schläge durch Pfützen der Unken), `eigentor` (Monster, die an Galle,
  unter einem Häscher oder unter einem Glutbrocken starben), `funken` (Funkenstürme / wie oft der Spieler
  Feuer fing), `brocken` (vom Glutbrocken erschlagene Monster / Treffer am
  Spieler), `brand` (Schläge durch Brandherde), `nebel` (Nebelfluten), `blitz` (am Rabenstein: Einschläge, Treffer am Spieler, erschlagene Brut), `sog`, `leere`, `wurf` (im Sonnengrab:
  wie oft das Loch zog, Stürze des Spielers / der Brut, Würfe des Spielers / der Brut), `lampe` (wie oft die
  Taschenlampe anging), `türen` (wie oft eine Steintür auffuhr),
  `rotten` (eingezogene / zersprengte Rotten), `grauen` (aufgestandene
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
  (z. B. `game.hell.start(3, 12)` oder `game.hell.call(x, z, 1.5)` in der Hölle, `game.mist.start(3, 15)` in der Nebelklamm, `game.sog.start(1, 5)` im Sonnengrab)
  Kachel, `&je=4` setzt vier Kacheln lückenlos in eine Zeile (für Bilder aus
  mehreren Kacheln), `&spr=heart` zeigt nur die Sprites, deren Name so anfängt –
  jedes einzeln; `&zoom=3` vergrößert
