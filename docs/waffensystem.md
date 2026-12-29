# Eine Waffe, die mit dem Spieler wächst (Plan)

Stand: Aussehen und Kerne der Spielprobe im Klosterhof passen. Die Stärke ist nach dem Urteil des Nutzers neu abgestimmt (schwächer und langsamer am
Anfang, mehr Bandbreite, Erkalten im Stillstand, zähere Fürsten) und wartet auf die nächste Partie. Die übrigen Arenen führen noch das alte
Arsenal (MG, Uzis, Sonderwaffen). Adler, Keiler und Wespe gehören dem Turm; mit den Arenen haben sie nichts mehr zu tun.

**In einem Satz:** Man hat eine einzige Waffe, das Relikt, und jede Entscheidung im Spiel sieht man ihr an.

## 1 Was gilt

Das formt das Relikt, und jedes hat seine eigene Quelle:

| | Quelle | bewirkt | hält |
| --- | --- | --- | --- |
| Stufe I – III | Kills (45, dann 110) | je Stufe **eine Mündung mehr**, und aus jeder fliegt etwas | die ganze Partie |
| Rosette | Kills, acht Blätter je Stufe | jedes Blatt ein wenig Tempo, Schaden oder Ladezeit | die ganze Partie |
| Stufe IV | 200 weitere Kills, und irgendein Kern steckt darin | **es erwacht:** ein Tier und ein Schuss, den sonst nichts hat | solange der Kern steckt |
| Form | Kern vom Altar | anderer Kopf, andere Farbe, anderer Schuss | bis man ihn tauscht |
| Schliff | am Altar behalten, was man hat | +8 % Tempo, höchstens dreimal | die ganze Partie |
| Ausbau | Segen | Schaden, Tempo; der passende **vollendet** den Kern, der Zwilling legt eine zweite in die Linke | die ganze Partie |
| Glut | Rausch | schießt bis zu **2,5-mal** so schnell und lädt schneller | solange man tötet |

**Die Kerne.** Zu jedem gehört ein Segen, der ihn vollendet:

| Kern | Schuss | vollendet durch | wird |
| --- | --- | --- | --- |
| – | ein schwerer Schuss; ab II schießen zwei, mit III sechs kleine Pfeifen mit | | |
| `BLITZ` | springt von Gegner zu Gegner | Langer Atem | `DAUERSTRAHL` |
| `SPRENG` | langsam, jeder Schuss explodiert | Schweres Kaliber | `MÖRSER`: danach gehen noch drei Ladungen hoch |
| `PLASMA` | Dauerfeuer, bricht Schilde | Zwilling | `DOPPELPLASMA`: aus zwei wird eine schnelle |
| `SÄGE` | Blätter, die alles durchschlagen und abprallen | Blutdurst | `BLUTSÄGE`: heilt |
| `BRAND` | ein Feuerstoß auf kurze Entfernung | Glutsprung | `FLAMMENWERFER` |
| `BLEI` | ein MG: ein Lauf, zwei Läufe, drei, die sich drehen | Schweres Kaliber | `SENSE`: Kugeln gehen durch die ganze Reihe |

- **Altar:** Nach jeder Welle kreisen dort zwei Kerne (die ersten beiden schon mitten in Welle 1). Man nimmt einen, oder man behält
  den alten: Dann wird das Relikt geschliffen (+8 % Tempo, höchstens dreimal, auch über einen Tausch hinaus) und man bekommt volle Magazine.
  Derselbe noch einmal macht ihn stärker, höchstens zweimal.
- **Der Rausch** macht den Unterschied. Kalt ist das Relikt schwer und langsam, mit jedem Kill wird es stufenlos schneller. Steht der Kampf still,
  erkaltet es, auch in der Pause und wenn niemand in Sicht ist: `ÜBERLADEN` ist nach gut 4 s weg, ganz kalt ist es nach 16 s. Einen Boden gibt
  es nicht. Wer lädt, kühlt langsamer ab. Wer die nächste Welle ruft, nimmt noch etwas Glut mit.
- **Die Rosette:** Ihre Blätter gehen reihum an für Tempo, Laden, Tempo, Schaden. Mit allen 24 sind das 30 % Tempo, 16 % Schaden und 35 % schnelleres
  Laden. Ein einzelnes merkt man kaum, eine Stufe schon; im Ticker steht, was es war. Ohne Kern sind es höchstens 16.
- **Grenzen des Tempos** (`LEAST`): Ein Schuss je 0,2 s, der Zwilling einer je 0,24 s, sonst klingt er wie ein MG. Was die Waffe darüber hinaus
  schaffte, geht in den Schaden. Nur Blei und Plasma dürfen schneller.
- **Blei ist das MG im Arsenal,** die einzige Form, die mit Kugeln schießt: genau, weit und ohne Trick, dafür mit dem größten Magazin. Jede
  vierte Kugel zieht ein langes, grünes Band, was auf Stein trifft, prallt als Querschläger in den Nachthimmel. Beim ersten Altar liegt es
  immer dabei, sonst sähe man es in mancher Partie nie. Die drei Läufe fahren gut eine halbe Sekunde hoch: Dafür hält man drauf.
- **Wachsen:** Die Stufe zählt man an den Mündungen ab, im Bild wie beim Schuss, mit jedem Kern und auch beim Zwilling. Auf einen allein wird
  das Relikt so nur mäßig stärker, auf Gruppen deutlich. Der Augenblick selbst gehört ihm: Es hebt sich, glüht weiß, eine Druckwelle ohne
  Schaden macht Platz. Die Stufe steht dauerhaft in der Anzeige; ein verstärkter Kern trägt dort ein Plus, keine römische Zahl.
- **Erwachen (Stufe IV):** Leib, Hand und Magazin bleiben, wie sie auf Stufe III sind, und die Waffe nimmt nicht mehr Platz im Bild ein. Neu
  sind das gesprungene Glas und davor der Schädel eines Tiers, in jedem Kern ein anderes. Die Belohnung ist vor allem das Aussehen: Die Wellen
  gehen damit höchstens um 12 % schneller (Spreng), mit Säge und Blei kaum. Jeder schießt weiter wie auf Stufe III, dazu kommt, was das Tier tut (`AWAKE` in `relic.ts`
  gleicht es aus).
  - **Blitz ist der Hirsch.** Seine Blitze bleiben stehen: 2,4 s an jedem, den sie treffen, vom Geweih zum Ersten und weiter zum Nächsten. Das
    Netz geht mit ihnen mit und beißt; fällt einer, springt sein Blitz auf den Nächsten. An jedem hängt nur einer, wer weiterschießt, hält ihn
    nur. Dafür schlägt der erste Treffer nicht härter ein als auf Stufe III.
    Aus dem Geweih fliegt alle zwei Sekunden ein Kugelblitz mit, steigt über die Köpfe, wird langsam, wo jemand
    steht, und zuckt nach den zwei nächsten. Bis der nächste nachgewachsen ist, ist die Mitte des Geweihs leer.
  - **Blei ist der Stier.** Vier Läufe drehen sich zwischen den Hörnern. Jede vierte Kugel, die mit dem langen Band, stößt durch die ganze
    Reihe und wirft zurück.
  - **Spreng ist der Widder.** Im mittleren der drei Schüsse steckt er: Wo der einschlägt, rennt er weiter, zwei Hörner aus Licht, und sprengt
    alle 1,5 m, viermal. Er wirft die Meute vor sich her. An einer Mauer ist Schluss.
  - **Plasma ist die Kobra.** Alle knapp zwei Sekunden löst sich eine Schlange, gleitet über die Köpfe und beißt vier Gegner, jeden einmal; Schilde
    bricht sie wie das Plasma. Sie sucht selbst, auch wen man gerade nicht ansieht. Auch sie bleibt eine Waffe, nie ein Zwilling.
  - **Säge ist der Wolf.** Das Blatt steht hinter seinem Kopf. Was er wirft, fliegt gut 13 m hinaus oder bis zur Mauer, kehrt um und schneidet auf
    dem Rückweg jeden noch einmal. Das heimkehrende glänzt wie Stahl, nicht rot. Abprallen tut es dafür nicht mehr.
  - **Brand ist der Drache.** Jeder Stoß legt vier Brandflecken, einen vorn, drei dahinter; sie brennen gut drei Sekunden und zünden an, was
    durchläuft. Dem Spieler tun sie nichts. So entsteht eine Wand aus Feuer, hinter der man nachladen kann.
  - Die Kills zählen mit jedem Kern, auch ganz ohne. Ohne Kern bleibt es Stufe III, bis einer hineinkommt. Ein Tausch bringt sofort das andere Tier.
- **Segen:** Nur bei jeder zweiten Wahl ist einer eigens für die Waffe dabei, zuerst der Zwilling (ab Stufe II), dann der, der den Kern
  vollendet. Einer gehört wie immer zum Schub, der Rest ist Zufall, und keiner kommt zweimal hintereinander. Auf der Karte steht, was
  daraus würde. **Ist sie voll** (ab Stufe III und vollendet), stehen Kernschmied und Schweres Kaliber nicht mehr zur Wahl.
- **Der Zwilling bleibt,** egal welcher Kern danach kommt. Nur Plasma fügt die beiden zu einer zusammen; tauscht man es, sind es
  wieder zwei. Das Verschmelzen sieht man, und Karte und Altar sagen es dazu. Das bleibt so: Es bringt Abwechslung ins Arsenal.
- **Munition:** Ampullen im Magazin, die man leuchten sieht, beim MG ein Gurt. Wer schnell schießt, hat große Magazine (Plasma 24 bis 34,
  Blei 45 bis 130). Nachladen kostet eine gute Sekunde. Vorrat lassen Gegner fallen, und der Altar füllt nach jeder Welle auf. Ist alles
  leer, sammelt sich das Relikt langsam selbst ein halbes Magazin.
- **Der Arm beim Schub:** Nach vorn rammt man mit dem linken Unterarm, und man sieht ihn. Rammbock, Glutsprung und Schutzsiegel verändern ihn.
  Zur Seite und nach hinten bleibt er weg.
- **Keine Sonderwaffen** daneben. Kolosse tragen Ampullen, der Fürst einen Splitter, der den Kern stärkt.
- **Fürsten kämpfen in drei Akten** (`LORD_RELIC`). Bei zwei Dritteln und bei einem Drittel des Lebens entzieht er sich mit einem Sprung, und 2,6 s
  prallt alles an ihm ab, zu sehen an der blauen Blase und der blauen Leiste. Kein Treffer reicht über das Ende eines Akts hinaus: So bleibt er
  auch gegen eine weit gewachsene Waffe ein Kampf. Der letzte Akt ist seine Raserei.
  Jedes Mal lässt er eine Kiste Ampullen zurück, sonst ginge im langen Kampf die Munition aus. Auto-Feuer wartet, bis er wieder zu treffen ist.
- **Kein neues Rot.** Ohne Kern leuchtet es wie der Mond.

**Maß der Stärke ist das alte Arsenal** (`?waffen=alt`). Wellen und Nachschub bleiben, das Relikt richtet sich danach. Ohne Kern fällt
ein Ghul nie auf einen Schuss.

Auf ein einzelnes Ziel, ohne Nachladen, zu Beginn der Stufe, **Schuss/s · Schaden/s** (`npm run kampfzeit -- stand`):

| | kalt | voller Rausch | | I kalt | IV voller Rausch |
| --- | --- | --- | --- | --- | --- |
| ohne Kern I | 1,6 · 2,4 | 4,0 · 6,0 | Blitz | 1,3 · 1,9 | 4,4 · 15,5 |
| ohne Kern II | 1,8 · 3,3 | 4,4 · 8,1 | Spreng | 0,8 · 2,5 | 2,3 · 10,5 |
| ohne Kern III | 1,9 · 4,0 | 4,7 · 10,0 | Plasma | 3,8 · 3,3 | 12,4 · 16,1 |
| ... mit Zwilling, III | 2,5 · 5,3 | 4,2 · 12,2 | Säge | 0,8 · 1,5 | 2,8 · 16,6 |
| altes MG, x1 und x6 | 3,6 · 3,6 | 17 · 17 | Brand | 1,1 · 2,2 | 3,7 · 6,7 |
| | | | Blei | 5,2 · 3,1 | 29,4 · 16,2 |

Spreng und Brand treffen Gruppen, darum steht bei ihnen hier weniger.

| Klosterhof, Autopilot, Schwierigkeit Pilger | alt | Relikt |
| --- | --- | --- |
| Kampfzeit je Welle 1 – 8 in s, schwacher Schütze | 49 62 60 153 75 60 86 205 | 51 62 66 150 73 58 78 180 |
| ... starker Schütze | 35 47 45 54 59 52 67 88 | 42 55 55 80 64 53 68 124 |
| erster Fürst, erster Treffer bis Tod, schwach und stark | 71 – 94, 7 s | 82, 24 s |
| zweiter Fürst | 117 – 124, 17 – 22 s | 82 – 122, 55 s |
| Schaden je Minute, schwach und stark | 50, 14 | 38, 17 |

(65 bis 84 Partien je Wert mit dem Relikt, 40 bis 61 mit dem alten Arsenal; der Autopilot wählt Kerne und Segen blind. Auf Templer bezwingt der
starke Schütze den Klosterhof in 93 von 100 Partien, mit dem alten Arsenal in 60 von 60.)

## 2 Wie es dazu kam

Zuerst trug man im Klosterhof die drei Waffen des Turms, mit Rausch und Kernen. Drei Proben haben gezeigt, was nicht geht:

- **Ein Kern muss zur Waffe passen.** Ein Sägeblatt aus einer Pistole ergibt keinen Sinn. Darum formt der Kern jetzt die Waffe um.
- **Zu starke Waffen** heilt man nicht mit mehr Gegnern. Fällt alles sofort um, merkt man weder den Rausch noch die Kerne.
- **Zwei Waffen dürfen nicht wie eine MG klingen.** Der Zwilling schießt darum kalt nur um ein Drittel öfter als eine und im vollen
  Rausch gar nicht mehr öfter, dafür trifft er härter.
- **Eine Stufe muss man sehen.** In der ersten Fassung hatten alle Stufen mit Kern denselben Kopf, der Zwilling sah immer gleich aus, und in der
  Anzeige stand nur der Kern: Niemand merkte, dass die Waffe wuchs.
- **Nicht nur Waffensegen.** Ein fester Platz für einen passenden Segen bei jeder Wahl brachte immer dieselben und verdrängte die übrigen.
- **Ein Arm ist ein Strich, kein Winkel.** Der erste Rammarm kam mit dem Ellbogen voran: zwei Rohre mit einem Knick, die Hand vom Bildrand
  abgeschnitten. Er sah kaputt aus. Jetzt liegt der Unterarm quer wie beim Blick auf die Uhr, und man sieht ihn bis zu den Knöcheln.
- **Bandbreite spürt man, Kampfzeit nicht.** Je Welle brauchte die erste Abstimmung so lange wie das alte Arsenal, und doch fühlte sie sich zu stark an.
  Der Grund steht nicht in der Kampfzeit: Wer traf, fällte kalt einen Ghul in 0,36 s (altes MG: 0,56 s), im vollen Rausch aber erst in 0,26 s
  (altes MG: 0,12 s). Sie fing also zu hoch an und kam nie höher. Dazu war ein guter Schütze ab Welle 4 zwei Drittel der Zeit `ÜBERLADEN`. Darum misst
  `npm run kampfzeit` jetzt auch kalt gegen Rausch (`-- stand`) und den Zeitanteil je Rausch-Stufe.
- **Neue Segen sind kein Ausbau, den man merkt:** Mehr als vier gibt es in einer Partie kaum. Darum steckt der Ausbau in Rosette und Schliff.
- **Feines Korn:** ein Punkt der Zeichnung ist einen Bildpunkt breit, so fein wie Schrift und Anzeige.

## 3 Wo was liegt

| | |
| --- | --- |
| Regeln, Schuss, Zahlen | `src/game/weapons/relic.ts` (`CAST`, `SIDE`, `GROWN`, `GROW`, `LOAD`, `RESERVE`, `VIAL`) |
| Tempo: Rausch, Blätter, Schliff, Grenzen | `src/game/weapons/relic.ts` (`HOT`, `LEAF`, `LEAVES`, `HONE`, `LEAST`, zusammen in `beat`) |
| Erkalten im Stillstand | `Rules.wanes` (`WANES` in `src/game/rules/arena.ts`), `Game.simmer` |
| Leben und Akte der Fürsten | `src/game/data/waves.ts` (`LORD_RELIC`, `LORD_PROOF`), `Lord.hit` in `src/game/ai/lord.ts` |
| das MG: Takt, Drehen, Leuchtspuren, Querschläger, Hülsen | `src/game/weapons/lead.ts` (`PACE`, `SHARE`, `SPIN_UP`, `BOUNCE`, `LONG`, `GORE`) |
| die stehenden Blitze | `src/game/weapons/bonds.ts` (`HOLD`, `BEAT`, `BITE`, `MOST`) |
| der Kugelblitz | `src/game/weapons/orbs.ts` (`REGROW`, `SPEED`, `LIFE`, `BEAT`), sein Schaden `ORB` in `relic.ts` |
| Widder, Schlangen, Brandflecken | `src/game/weapons/rams.ts`, `serpents.ts`, `pyres.ts`, ihr Schaden `RAM`, `BITE`, `PYRE` in `relic.ts` |
| die Blätter, die zurückkommen | `src/game/weapons/blades.ts` (`HOME_…`) |
| Zeichnung | `src/art/waffen/relikt.ts` (alles zusammen, Magazingrößen), `relikt-teile.ts` (Leib, Hände), `relikt-koepfe.ts` (Köpfe), `relikt-erweckt.ts` (Stufe IV) |
| Vorrat an Bildern | `src/art/waffen/relikt-vorrat.ts`, gezeichnet von einem Worker (`relikt-gehilfe.ts`): jede Gestalt erst, wenn sie gebraucht wird |
| im Bild, Anzeige, Karten am Altar | `src/hud/relic.ts` |
| Arm beim Schub | `src/art/waffen/schubarm.ts` (Zeichnung), `src/hud/schubarm.ts` (Bewegung) |
| Klang | `src/klang/relikt.ts` |
| Einbau | `src/game/rules/arena.ts` (`relic`), Schalter `relic: true` in der Arena |

Gezeichnet ist jede Gestalt in Lagen (Magazin, Ampullen, Kopf, Leib, Rosette, Glut), die `hud/relic.ts` jedes Bild neu
übereinanderlegt. So kostet Bewegung keine neuen Bilder.

## 4 Wie es weitergeht

1. **Die neue Stärke spielen.** Sie ist abgestimmt und gemessen, das Urteil des Nutzers steht aus.
2. **Alle Arenen:** Schalter umlegen, abstimmen (`npm run balance`, schwacher und starker Schütze, gegen `?waffen=alt`), dann das Alte
   löschen: MG, Uzis, Sonderwaffen, `art/arsenal.ts`, `art/uzi.ts`, `hud/arsenal.ts`, der Schalter `?waffen`. Szenarien und Grundlinie des
   Rauchtests nachziehen.
3. **Weitere Kerne:** Frost, Geister, Sog und Splitter gibt es noch nicht als Kopf. Jeder braucht eine Zeichnung, einen Schuss, einen Segen, der
   ihn vollendet, und ein Tier für Stufe IV (`TIERE` in `art/waffen/relikt-erweckt.ts`, `BEAST` in `relic.ts`). Größer als auf Stufe III darf
   die Waffe dabei nicht werden: Ein erster Entwurf (Rippen wie Flügel, das Magazin als Strahlenkranz) war dem Nutzer zu viel.
4. **Arenen mit eigenem Kern**, etwa Frost nur in der Frostwarte.

| Risiko | Antwort |
| --- | --- |
| Nachladen bremst die Horde aus | größere Magazine (`MAGAZIN`) oder kürzer laden (`LOAD`) |
| Eine Form ist klar die beste | Zahlen in `CAST`; der Autopilot meldet Schaden je Sekunde und Form nur grob, das zeigt sich beim Spielen |
| Vollendet, verstärkt, Stufe III und Rausch zugleich ist zu viel | die Verstärkung begrenzen (`BOOST`, `HONE`), nicht die Wellen füllen |
| Kalt ist es zu zäh, gerade zu Beginn einer Welle | später erkalten lassen (`WANES`) oder kalt etwas schneller (`CAST`), nicht den Rausch schwächen |
