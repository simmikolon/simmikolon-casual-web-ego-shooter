# Eine Waffe, die mit dem Spieler wächst

Stand: Das Relikt begann als Spielprobe im Klosterhof und ist jetzt die einzige Waffe in allen fünf Arenen. Das alte Arsenal (MG, Uzis,
Sonderwaffen) und die Waffen des Turms sind gelöscht. Wo hier noch Zahlen dazu stehen, sind es Messungen von damals: Daran ist das Relikt abgestimmt.

**In einem Satz:** Man hat eine einzige Waffe, das Relikt, und jede Entscheidung im Spiel sieht man ihr an.

## 1 Was gilt

Drei Dinge formen das Relikt, und jedes hat seine eigene Quelle:

| | Quelle | bewirkt | hält |
| --- | --- | --- | --- |
| **Rausch** | Kills, und Treffer auf den Fürsten | die Stufe I – IV: je Stufe **eine Mündung mehr**, auf IV **erwacht** ein Tier. Dazu schießt und lädt es schneller | solange man tötet |
| **Kern** | Altar | wie es schießt: anderer Kopf, andere Farbe, anderer Schuss, anderes Tier | bis man ihn tauscht |
| **Segen** | Wahl nach der Welle, Seelenschale | was es kann: Der passende **vollendet** den Kern, der Zwilling legt eine zweite in die Linke | die ganze Partie |

Mehr gibt es nicht. Verstärkte Kerne, Schliff, Kernschmied und die Boni der Rosette sind gestrichen: Sie machten es stärker, ohne dass man
sah, warum.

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

- **Altar:** Nach jeder Welle kreisen dort zwei Kerne (die ersten beiden schon mitten in Welle 1), nie der, den man schon hat. Man nimmt einen,
  oder man behält den alten: Dann sind alle Magazine voll.
- **Stufen kommen und gehen.** Jeder Kill heizt auf, bei 12, 32 und 76 % beginnt die nächste Stufe (`STAGES`). Das Tempo steigt dazwischen
  stufenlos mit, bis zum Zweieinhalbfachen. Die vier Felder über der Munition sind diese Hitze, die Rosette am Ende der Waffe zeigt den Weg
  zur nächsten Stufe.
- **Sie werden nacheinander frei** (`OPEN`): anfangs bis II, ab Welle 3 bis III, IV erst nach dem ersten Fürsten. In der Anzeige tragen gesperrte
  Felder ein Schloss, und wird eine Stufe frei, steht es im Bild. So hat man beim ersten Fürsten noch nicht alles.
- **Abkühlen:** Eine Sekunde nach dem letzten Kill lässt das Tempo nach, auch in der Pause und wenn niemand in Sicht ist (`WANES`). Die Stufe hält
  sich, wenn es für sie zu kalt ist, noch fünf Sekunden (`CLINGS`) und fällt dann um eine, nie um zwei; solange flackert sie in der Anzeige. Von
  voller Hitze sind es im Stillstand gut 8 s bis Stufe III, 13 bis II, 18 bis I. Wer lädt, kühlt langsamer ab. Wer die nächste Welle ruft, nimmt noch
  etwas Glut mit.
- **Beim Fürsten** gibt es wenig zu töten. Darum heizt jeder Treffer auf ihn, gemessen an seinem Leben (`HEAT_LORD`), und kälter als eine Stufe unter der
  höchsten freien wird es dort nicht. Ohne diesen Boden blieb ein schwacher Schütze am zweiten Fürsten auf Stufe I hängen und starb.
- **Die Entladung** (ab Stufe III) verbraucht die Hitze. Die Stufe fällt danach wie beim Abkühlen, eine nach der anderen, und solange sie sich nur
  noch hält, gibt es keine zweite.
- **Grenzen des Tempos** (`LEAST`): Ein Schuss je 0,2 s, der Zwilling einer je 0,24 s, sonst klingt er wie ein MG. Was die Waffe darüber hinaus
  schaffte, geht in den Schaden. Nur Blei und Plasma dürfen schneller.
- **Blei ist das MG im Arsenal,** die einzige Form, die mit Kugeln schießt: genau, weit und ohne Trick, dafür mit dem größten Magazin. Jede
  vierte Kugel zieht ein langes, grünes Band, was auf Stein trifft, prallt als Querschläger in den Nachthimmel. Beim ersten Altar liegt es
  immer dabei, sonst sähe man es in mancher Partie nie. Die drei Läufe fahren gut eine halbe Sekunde hoch: Dafür hält man drauf.
- **Der Wechsel** darf nicht stören. Das erste Mal je Stufe gehört ihm der Augenblick: Es hebt sich, glüht weiß, eine Druckwelle ohne Schaden macht
  Platz. Danach dauert er eine Viertelsekunde, man schießt und lädt dabei weiter, und das Magazin bleibt so voll, wie es war. Die Stufe zählt man an
  den Mündungen ab, im Bild wie beim Schuss, mit jedem Kern und auch beim Zwilling.
- **Jede Stufe trifft auch härter** (`POWER`: 1,2-, 1,5-, 1,65-fach), gleich mit welchem Kern. Sie hält ja nur, solange man tötet, und ersetzt, was
  Verstärkung, Schliff und Rosette dauerhaft gaben.
- **Erwachen (Stufe IV):** Leib, Hand und Magazin bleiben, wie sie auf Stufe III sind, und die Waffe nimmt nicht mehr Platz im Bild ein. Neu
  sind das gesprungene Glas und davor der Schädel eines Tiers, in jedem Kern ein anderes. Jeder schießt weiter wie auf Stufe III, dazu kommt, was
  das Tier tut (`AWAKE` in `relic.ts` gleicht es aus).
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
  - Ohne Kern bleibt es bei Stufe III, bis einer hineinkommt. Ein Tausch bringt sofort das andere Tier.
- **Segen:** Nur bei jeder zweiten Wahl ist einer eigens für die Waffe dabei, zuerst der Zwilling, dann der, der den Kern
  vollendet. Einer gehört wie immer zum Schub, der Rest ist Zufall, und keiner kommt zweimal hintereinander. Auf der Karte steht, was
  daraus würde. **Ist sie vollendet** und Stufe III frei, steht Schweres Kaliber nicht mehr zur Wahl.
- **Der Zwilling bleibt,** egal welcher Kern danach kommt. Nur Plasma fügt die beiden zu einer zusammen; tauscht man es, sind es
  wieder zwei. Das Verschmelzen sieht man, und Karte und Altar sagen es dazu. Das bleibt so: Es bringt Abwechslung ins Arsenal.
- **Munition:** Ampullen im Magazin, die man leuchten sieht, beim MG ein Gurt. Wer schnell schießt, hat große Magazine (Plasma 24 bis 34,
  Blei 45 bis 130). Nachladen kostet eine gute Sekunde. Vorrat lassen Gegner fallen, und der Altar füllt nach jeder Welle auf. Ist alles
  leer, sammelt sich das Relikt langsam selbst ein halbes Magazin.
- **Der Arm beim Schub:** Nach vorn rammt man mit dem linken Unterarm, und man sieht ihn. Rammbock, Glutsprung und Schutzsiegel verändern ihn.
  Zur Seite und nach hinten bleibt er weg.
- **Keine Sonderwaffen** daneben. Kolosse und Fürsten tragen Ampullen.
- **Fürsten kämpfen in drei Akten** (`LORD`, `LORD_PROOF`). Bei zwei Dritteln und bei einem Drittel des Lebens entzieht er sich mit einem Sprung, und 2,6 s
  prallt alles an ihm ab, zu sehen an der blauen Blase und der blauen Leiste. Kein Treffer reicht über das Ende eines Akts hinaus: So bleibt er
  auch gegen eine weit gewachsene Waffe ein Kampf. Der letzte Akt ist seine Raserei.
  Jedes Mal lässt er eine Kiste Ampullen zurück, sonst ginge im langen Kampf die Munition aus. Auto-Feuer wartet, bis er wieder zu treffen ist.
- **Kein neues Rot.** Ohne Kern leuchtet es wie der Mond.

**Maß der Stärke war das alte Arsenal.** Wellen und Nachschub blieben, das Relikt richtet sich danach. Ohne Kern fällt ein Ghul nie auf
einen Schuss.

Auf ein einzelnes Ziel, ohne Nachladen, **Schuss/s · Schaden/s** (`npm run kampfzeit -- stand`). Bis IV steht der Anfang jeder Stufe da, zuletzt
IV bei voller Hitze:

| | I, kalt | II | III | IV | IV, voll heiß |
| --- | --- | --- | --- | --- | --- |
| ohne Kern | 1,6 · 2,4 | 1,9 · 4,0 | 2,3 · 6,6 | – | (III) 3,4 · 9,8 |
| ... mit Zwilling | 2,1 · 3,1 | 2,5 · 5,2 | 3,1 · 8,9 | – | (III) 4,2 · 12,2 |
| Blitz | 1,3 · 1,9 | 1,6 · 3,9 | 2,0 · 8,2 | 2,9 · 15,5 | 3,4 · 17,7 |
| Spreng | 0,8 · 2,5 | 0,8 · 4,3 | 1,0 · 4,5 | 1,5 · 10,4 | 1,7 · 11,5 |
| Plasma | 3,8 · 3,4 | 4,5 · 5,6 | 5,7 · 10,0 | 8,2 · 15,6 | 9,5 · 17,6 |
| Säge | 0,8 · 1,5 | 1,0 · 3,2 | 1,3 · 6,7 | 1,8 · 15,7 | 2,1 · 18,4 |
| Brand | 1,1 · 2,4 | 1,3 · 3,5 | 1,7 · 6,1 | 2,5 · 9,8 | 2,8 · 10,7 |
| Blei | 5,2 · 3,1 | 8,8 · 5,3 | 14,2 · 9,5 | 19,4 · 15,1 | 22,8 · 17,8 |
| altes MG, x1 und x6 | 3,6 · 3,6 | | | | 17 · 17 |

Spreng und Brand treffen Gruppen, darum steht bei ihnen hier weniger.

| Klosterhof, Autopilot, Schwierigkeit Pilger | alt | Stufen für immer (vorher) | Stufen im Rausch (jetzt) |
| --- | --- | --- | --- |
| Kampfzeit je Welle 1 – 8 in s, schwacher Schütze | 49 62 60 153 75 60 86 205 | 52 63 66 152 72 59 80 190 | 53 62 67 142 77 65 85 202 |
| ... starker Schütze | 35 47 45 54 59 52 67 88 | 42 55 55 80 64 53 68 124 | 41 55 56 84 65 56 72 121 |
| erster Fürst, erster Treffer bis Tod, schwach und stark | 71 – 94, 7 s | 62 – 86, 25 s | 62, 25 s |
| zweiter Fürst | 117 – 124, 17 – 22 s | 91 – 109, 50 s | 95 – 124, 35 – 49 s |
| Schaden je Minute, schwach und stark | 50, 14 | 33 – 40, 17 | 43, 21 |
| Stufe II, III, IV zum ersten Mal in Welle | | | 1, 3 und 5 |
| Wechsel je Minute im Kampf | | | 2,1 hinauf, 0,7 – 1,2 hinab |

(48 und 60 Partien für den jetzigen Stand; der Autopilot wählt Kerne und Segen blind. Auf Templer bezwingt der starke Schütze den Klosterhof
in 92 von 100 Partien, vorher in 97, mit dem alten Arsenal in 60 von 60.)

## 2 Wie es dazu kam

Zuerst trug man im Klosterhof die drei Waffen des Turms, mit Rausch und Kernen. Drei Proben haben gezeigt, was nicht geht:

- **Ein Kern muss zur Waffe passen.** Ein Sägeblatt aus einer Pistole ergibt keinen Sinn. Darum formt der Kern jetzt die Waffe um.
- **Zu starke Waffen** heilt man nicht mit mehr Gegnern. Fällt alles sofort um, merkt man weder den Rausch noch die Kerne.
- **Zwei Waffen dürfen nicht wie eine MG klingen.** Der Zwilling schießt darum kalt nur um ein Drittel öfter als eine und im vollen
  Rausch kaum noch öfter (höchstens 4,2-mal in der Sekunde), dafür trifft er härter.
- **Eine Stufe muss man sehen.** In der ersten Fassung hatten alle Stufen mit Kern denselben Kopf, der Zwilling sah immer gleich aus, und in der
  Anzeige stand nur der Kern: Niemand merkte, dass die Waffe wuchs.
- **Nicht nur Waffensegen.** Ein fester Platz für einen passenden Segen bei jeder Wahl brachte immer dieselben und verdrängte die übrigen.
- **Ein Arm ist ein Strich, kein Winkel.** Der erste Rammarm kam mit dem Ellbogen voran: zwei Rohre mit einem Knick, die Hand vom Bildrand
  abgeschnitten. Er sah kaputt aus. Jetzt liegt der Unterarm quer wie beim Blick auf die Uhr, und man sieht ihn bis zu den Knöcheln.
- **Bandbreite spürt man, Kampfzeit nicht.** Je Welle brauchte die erste Abstimmung so lange wie das alte Arsenal, und doch fühlte sie sich zu stark an.
  Der Grund steht nicht in der Kampfzeit: Wer traf, fällte kalt einen Ghul in 0,36 s (altes MG: 0,56 s), im vollen Rausch aber erst in 0,26 s
  (altes MG: 0,12 s). Sie fing also zu hoch an und kam nie höher. Dazu war ein guter Schütze ab Welle 4 zwei Drittel der Zeit `ÜBERLADEN`. Darum misst
  `npm run kampfzeit` jetzt auch jede Stufe für sich (`-- stand`) und den Zeitanteil je Stufe.
- **Stärke braucht eine Quelle, die man sieht.** Eine Zeit lang blieben die Stufen für immer (nach 45, 110 und 200 Kills), und daneben machten
  Verstärkung, Schliff, 24 Rosettenblätter und der Rausch die Waffe stärker. Der Nutzer konnte nicht mehr sagen, was wovon kommt („WIRD NOCH STÄRKER“,
  und nichts ändert sich). Jetzt hat jede Quelle eine Aufgabe, und was Kills geben, sieht man an der Waffe.
- **Eine Stufe, die kommt und geht, darf nicht zappeln.** Fiel sie genau mit der Hitze, wechselte sie sechs- bis siebenmal in der Minute. Darum hält sie
  sich fünf Sekunden und fällt nur um eine: gut zweimal hinauf, etwa einmal hinab.
- **Feines Korn:** ein Punkt der Zeichnung ist einen Bildpunkt breit, so fein wie Schrift und Anzeige.

## 3 Wo was liegt

| | |
| --- | --- |
| Regeln, Schuss, Zahlen | `src/game/weapons/relic.ts` (`CAST`, `SIDE`, `POWER`, `GROWN`, `LOAD`, `RESERVE`, `VIAL`) |
| Tempo: Rausch, Grenzen | `src/game/weapons/relic.ts` (`HOT`, `HOT_LOAD`, `LEAST`, zusammen in `beat`) |
| Stufen: ab welcher Hitze, ab welcher Welle, wie lange sie sich halten | `STAGES` in `src/game/data/arms.ts`, `OPEN` und `CLINGS` in `relic.ts` |
| Aufheizen und Abkühlen | `Game.addHeat`, `Game.simmer`; die Regeln dazu in `src/game/rules/rules.ts` (`wanes`, `clings`, `coldest`, `hottest`, `lordHeat`) |
| Leben und Akte der Fürsten | `src/game/data/waves.ts` (`LORD`, `LORD_PROOF`), `Lord.hit` in `src/game/ai/lord.ts` |
| das MG: Takt, Drehen, Leuchtspuren, Querschläger, Hülsen | `src/game/weapons/lead.ts` (`PACE`, `SHARE`, `SPIN_UP`, `BOUNCE`, `LONG`, `GORE`) |
| die stehenden Blitze | `src/game/weapons/bonds.ts` (`HOLD`, `BEAT`, `BITE`, `MOST`) |
| der Kugelblitz | `src/game/weapons/orbs.ts` (`REGROW`, `SPEED`, `LIFE`, `BEAT`), sein Schaden `ORB` in `relic.ts` |
| Widder, Schlangen, Brandflecken | `src/game/weapons/rams.ts`, `serpents.ts`, `pyres.ts`, ihr Schaden `RAM`, `BITE`, `PYRE` in `relic.ts` |
| die Blätter, die zurückkommen | `src/game/weapons/blades.ts` (`HOME_…`) |
| Zeichnung | `src/art/waffen/relikt.ts` (alles zusammen, Magazingrößen), `relikt-teile.ts` (Leib, Hände), `relikt-koepfe.ts` (Köpfe), `relikt-schaedel.ts` (der Schädel der Stufe III, je Kern), `relikt-erweckt.ts` (Stufe IV), `relikt-gurt.ts` (Gurt und Kasten), `alter.ts` (Ruß, Rost, Risse, Nieten) |
| Feuer, Explosion, Blitz, Einschlag | gezeichnet in `src/art/deko/schuss.ts` und `geister.ts`, bewegt von `src/game/draw/fumes.ts` (eigener Zufall: rechnet nichts am Spiel) und `drawBolt` in `draw/effects.ts` |
| Vorrat an Bildern | `src/art/waffen/relikt-vorrat.ts`, gezeichnet von einem Worker (`relikt-gehilfe.ts`): jede Gestalt erst, wenn sie gebraucht wird |
| im Bild, Anzeige, Karten am Altar | `src/hud/relic.ts` |
| Arm beim Schub | `src/art/waffen/schubarm.ts` (Zeichnung), `src/hud/schubarm.ts` (Bewegung) |
| Klang | `src/klang/relikt.ts` |
| Einbau | `src/game/rules/rules.ts` (`relic`) |

Gezeichnet ist jede Gestalt in Lagen (Magazin, Ampullen, Kopf, Leib, Rosette, Glut), die `hud/relic.ts` jedes Bild neu
übereinanderlegt. So kostet Bewegung keine neuen Bilder.

## 4 Wie es weitergeht

1. **Die Stufen im Rausch spielen.** Abgestimmt und gemessen, das Urteil des Nutzers steht aus. Danach entscheidet er, wie oft es Segen gibt
   (heute vier je Partie).
2. **Die übrigen Arenen abstimmen:** Krypta, Beinhaus, Hölle und Nebelklamm führen das Relikt mit denselben Zahlen wie der Klosterhof. Abgestimmt
   ist es bisher nur dort. Der starke Schütze (`npm run balance -- --stark`,
   je 20 Partien) scheitert in den anderen vor dem Ende der achten Welle nun öfter als mit dem alten Arsenal: Krypta
   30 statt 5 %, Beinhaus 35 statt 5 %, Hölle 55 statt 30 %, Klamm 50 statt 5 %. Der Klosterhof ist gleich geblieben (0 %).
3. **Weitere Kerne:** Frost, Geister, Sog und Splitter gibt es noch nicht als Kopf. Jeder braucht eine Zeichnung, einen Schuss, einen Segen, der
   ihn vollendet, eine Wunde für den Schädel (`WUNDE` in `art/waffen/relikt-schaedel.ts`) und ein Tier für Stufe IV (`TIERE` in `art/waffen/relikt-erweckt.ts`, `BEAST` in `relic.ts`). Größer als auf Stufe III darf
   die Waffe dabei nicht werden: Ein erster Entwurf (Rippen wie Flügel, das Magazin als Strahlenkranz) war dem Nutzer zu viel.
4. **Arenen mit eigenem Kern**, etwa einer, den es nur in der Hölle gibt.

| Risiko | Antwort |
| --- | --- |
| Nachladen bremst die Horde aus | größere Magazine (`MAGAZIN`) oder kürzer laden (`LOAD`) |
| Eine Form ist klar die beste | Zahlen in `CAST`; der Autopilot meldet Schaden je Sekunde und Form nur grob, das zeigt sich beim Spielen |
| Vollendet, Stufe IV und voller Rausch zugleich ist zu viel | die Stufe schwächen (`POWER`), nicht die Wellen füllen |
| Kalt ist es zu zäh, gerade zu Beginn einer Welle | Stufen länger halten (`CLINGS`) oder kalt etwas schneller (`CAST`), nicht den Rausch schwächen |
| Stufen wechseln zu oft | `CLINGS` erhöhen; `npm run kampfzeit` nennt die Wechsel je Minute |
