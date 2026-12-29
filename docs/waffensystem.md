# Eine Waffe, die mit dem Spieler wächst (Plan)

Stand: Die Spielprobe im Klosterhof ist gebaut und wartet auf das Urteil des Nutzers. Die übrigen Arenen führen noch das alte
Arsenal (MG, Uzis, Sonderwaffen). Adler, Keiler und Wespe gehören dem Turm; mit den Arenen haben sie nichts mehr zu tun.

**In einem Satz:** Man hat eine einzige Waffe, das Relikt, und jede Entscheidung im Spiel sieht man ihr an.

## 1 Was gilt

Vier Dinge formen das Relikt, und jedes hat seine eigene Quelle:

| | Quelle | bewirkt | hält |
| --- | --- | --- | --- |
| Stufe I – III | Kills (45, dann 110) | je Stufe **eine Mündung mehr**, und aus jeder fliegt etwas | die ganze Partie |
| Stufe IV | 200 weitere Kills, und irgendein Kern steckt darin | **es erwacht:** ein Tier und ein Schuss, den sonst nichts hat | solange der Kern steckt |
| Form | Kern vom Altar | anderer Kopf, andere Farbe, anderer Schuss | bis man ihn tauscht |
| Ausbau | Segen | Schaden, Tempo; der passende **vollendet** den Kern, der Zwilling legt eine zweite in die Linke | die ganze Partie |
| Glut | Rausch | schießt und lädt schneller | bis man abkühlt |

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
  den alten und bekommt volle Magazine. Derselbe noch einmal macht ihn stärker, höchstens zweimal.
- **Blei ist das MG im Arsenal,** die einzige Form, die mit Kugeln schießt: genau, weit und ohne Trick, dafür mit dem größten Magazin. Jede
  vierte Kugel zieht ein langes, grünes Band, was auf Stein trifft, prallt als Querschläger in den Nachthimmel. Beim ersten Altar liegt es
  immer dabei, sonst sähe man es in mancher Partie nie. Die drei Läufe fahren gut eine halbe Sekunde hoch: Dafür hält man drauf.
- **Wachsen:** Die Stufe zählt man an den Mündungen ab, im Bild wie beim Schuss, mit jedem Kern und auch beim Zwilling. Auf einen allein wird
  das Relikt so nur mäßig stärker, auf Gruppen deutlich. Der Augenblick selbst gehört ihm: Es hebt sich, glüht weiß, eine Druckwelle ohne
  Schaden macht Platz. Die Stufe steht dauerhaft in der Anzeige; ein verstärkter Kern trägt dort ein Plus, keine römische Zahl.
- **Erwachen (Stufe IV):** Leib, Hand und Magazin bleiben, wie sie auf Stufe III sind, und die Waffe nimmt nicht mehr Platz im Bild ein. Neu
  sind das gesprungene Glas und davor der Schädel eines Tiers, in jedem Kern ein anderes. Die Belohnung ist vor allem das Aussehen: Die Wellen
  gehen damit nur um die 3 bis 10 % schneller. Jeder schießt weiter wie auf Stufe III, dazu kommt, was das Tier tut (`AWAKE` in `relic.ts`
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
- **Kein neues Rot.** Ohne Kern leuchtet es wie der Mond.

**Maß der Stärke ist das alte Arsenal** (`?waffen=alt`). Wellen und Nachschub bleiben, das Relikt richtet sich danach. Ohne Kern fällt
ein Ghul nie auf einen Schuss.

| Klosterhof, Autopilot, Kampfzeit je Welle 1 – 8 in s | alt | Relikt |
| --- | --- | --- |
| schwacher Schütze | 49 62 61 146 75 58 80 204 | 49 61 64 91 73 62 85 157 |
| starker Schütze | 36 47 46 58 59 53 69 93 | 38 51 56 68 65 57 76 121 |
| Schaden je Minute, schwach und stark | 53, 16 | 36, 19 |

(12 bis 34 Partien, Schwierigkeit Pilger; der Autopilot wählt Kerne und Segen blind)

## 2 Wie es dazu kam

Zuerst trug man im Klosterhof die drei Waffen des Turms, mit Rausch und Kernen. Drei Proben haben gezeigt, was nicht geht:

- **Ein Kern muss zur Waffe passen.** Ein Sägeblatt aus einer Pistole ergibt keinen Sinn. Darum formt der Kern jetzt die Waffe um.
- **Zu starke Waffen** heilt man nicht mit mehr Gegnern. Fällt alles sofort um, merkt man weder den Rausch noch die Kerne.
- **Zwei Waffen dürfen nicht wie eine MG klingen.** Der Zwilling schießt darum nur um ein Drittel öfter als eine.
- **Eine Stufe muss man sehen.** In der ersten Fassung hatten alle Stufen mit Kern denselben Kopf, der Zwilling sah immer gleich aus, und in der
  Anzeige stand nur der Kern: Niemand merkte, dass die Waffe wuchs.
- **Nicht nur Waffensegen.** Ein fester Platz für einen passenden Segen bei jeder Wahl brachte immer dieselben und verdrängte die übrigen.
- **Ein Arm ist ein Strich, kein Winkel.** Der erste Rammarm kam mit dem Ellbogen voran: zwei Rohre mit einem Knick, die Hand vom Bildrand
  abgeschnitten. Er sah kaputt aus. Jetzt liegt der Unterarm quer wie beim Blick auf die Uhr, und man sieht ihn bis zu den Knöcheln.
- **Feines Korn:** ein Punkt der Zeichnung ist einen Bildpunkt breit, so fein wie Schrift und Anzeige.

## 3 Wo was liegt

| | |
| --- | --- |
| Regeln, Schuss, Zahlen | `src/game/weapons/relic.ts` (`CAST`, `SIDE`, `GROWN`, `GROW`, `LOAD`, `RESERVE`, `VIAL`) |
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

1. **Stärke neu abstimmen.** Das Urteil über die Probe: Aussehen und Kerne passen, aber das Relikt startet zu stark, wird über die Upgrades zu wenig
   schneller, bleibt auch bei Stillstand stark, und die Fürsten fallen zu schnell. Dazu passt: Kalt macht es 4,2 Schaden/s (das alte MG 3,6), und
   der Rausch macht es nur bis 1,36-mal so schnell (`paceAt`), das alte MG gut viermal. Die Kampfzeit je Welle zeigt das nicht, messen lässt es sich
   mit `npm run kampfzeit` (Schuss/s je Rausch-Stufe, Schaden/s je Gestalt, Fürstenkämpfe).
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
| Vollendet, verstärkt, Stufe III und Rausch zugleich ist zu viel | die Verstärkung begrenzen (`BOOST`), nicht die Wellen füllen |
