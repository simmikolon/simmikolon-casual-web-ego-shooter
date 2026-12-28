# Eine Waffe, die mit dem Spieler wächst (Plan)

Stand: Die Spielprobe im Klosterhof ist gebaut und wartet auf das Urteil des Nutzers. Die übrigen Arenen führen noch das alte
Arsenal (MG, Uzis, Sonderwaffen). Adler, Keiler und Wespe gehören dem Turm; mit den Arenen haben sie nichts mehr zu tun.

**In einem Satz:** Man hat eine einzige Waffe, das Relikt, und jede Entscheidung im Spiel sieht man ihr an.

## 1 Was gilt

Vier Dinge formen das Relikt, und jedes hat seine eigene Quelle:

| | Quelle | bewirkt | hält |
| --- | --- | --- | --- |
| Stufe I – III | Kills (45, dann 110) | je Stufe **eine Mündung mehr**, und aus jeder fliegt etwas | die ganze Partie |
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

- **Altar:** Nach jeder Welle kreisen dort zwei Kerne (die ersten beiden schon mitten in Welle 1). Man nimmt einen, oder man behält
  den alten und bekommt volle Magazine. Derselbe noch einmal macht ihn stärker, höchstens zweimal.
- **Wachsen:** Die Stufe zählt man an den Mündungen ab, im Bild wie beim Schuss, mit jedem Kern und auch beim Zwilling. Auf einen allein wird
  das Relikt so nur mäßig stärker, auf Gruppen deutlich. Der Augenblick selbst gehört ihm: Es hebt sich, glüht weiß, eine Druckwelle ohne
  Schaden macht Platz. Die Stufe steht dauerhaft in der Anzeige; ein verstärkter Kern trägt dort ein Plus, keine römische Zahl.
- **Segen:** Nur bei jeder zweiten Wahl ist einer eigens für die Waffe dabei, zuerst der Zwilling (ab Stufe II), dann der, der den Kern
  vollendet. Einer gehört wie immer zum Schub, der Rest ist Zufall, und keiner kommt zweimal hintereinander. Auf der Karte steht, was
  daraus würde.
- **Der Zwilling bleibt,** egal welcher Kern danach kommt. Nur Plasma fügt die beiden zu einer zusammen; tauscht man es, sind es
  wieder zwei. Das Verschmelzen sieht man, und Karte und Altar sagen es dazu.
- **Munition:** Ampullen im Magazin, die man leuchten sieht. Nachladen kostet eine gute Sekunde. Vorrat lassen Gegner fallen, und der
  Altar füllt nach jeder Welle auf. Ist alles leer, sammelt sich das Relikt langsam selbst ein halbes Magazin.
- **Keine Sonderwaffen** daneben. Kolosse tragen Ampullen, der Fürst einen Splitter, der den Kern stärkt.
- **Kein neues Rot.** Ohne Kern leuchtet es wie der Mond.

**Maß der Stärke ist das alte Arsenal** (`?waffen=alt`). Wellen und Nachschub bleiben, das Relikt richtet sich danach. Ohne Kern fällt
ein Ghul nie auf einen Schuss.

| Klosterhof, Autopilot, Kampfzeit je Welle 1 – 8 in s | alt | Relikt |
| --- | --- | --- |
| schwacher Schütze | 49 62 61 146 75 58 80 204 | 50 62 65 109 75 62 83 169 |
| starker Schütze | 36 47 46 58 59 53 69 93 | 41 53 55 71 66 58 80 116 |
| Schaden je Minute, schwach und stark | 53, 16 | 36, 23 |

(12 bis 34 Partien, Schwierigkeit Pilger; der Autopilot wählt Kerne und Segen blind)

## 2 Wie es dazu kam

Zuerst trug man im Klosterhof die drei Waffen des Turms, mit Rausch und Kernen. Drei Proben haben gezeigt, was nicht geht:

- **Ein Kern muss zur Waffe passen.** Ein Sägeblatt aus einer Pistole ergibt keinen Sinn. Darum formt der Kern jetzt die Waffe um.
- **Zu starke Waffen** heilt man nicht mit mehr Gegnern. Fällt alles sofort um, merkt man weder den Rausch noch die Kerne.
- **Zwei Waffen dürfen nicht wie eine MG klingen.** Der Zwilling schießt darum nur um ein Drittel öfter als eine.
- **Eine Stufe muss man sehen.** In der ersten Fassung hatten alle Stufen mit Kern denselben Kopf, der Zwilling sah immer gleich aus, und in der
  Anzeige stand nur der Kern: Niemand merkte, dass die Waffe wuchs.
- **Nicht nur Waffensegen.** Ein fester Platz für einen passenden Segen bei jeder Wahl brachte immer dieselben und verdrängte die übrigen.
- **Feines Korn:** ein Punkt der Zeichnung ist einen Bildpunkt breit, so fein wie Schrift und Anzeige.

## 3 Wo was liegt

| | |
| --- | --- |
| Regeln, Schuss, Zahlen | `src/game/weapons/relic.ts` (`CAST`, `SIDE`, `GROWN`, `GROW`, `LOAD`, `RESERVE`, `VIAL`) |
| Zeichnung | `src/art/waffen/relikt.ts` (alles zusammen, Magazingrößen), `relikt-teile.ts` (Leib, Hände), `relikt-koepfe.ts` (Köpfe) |
| Vorrat an Bildern | `src/art/waffen/relikt-vorrat.ts`, gezeichnet von einem Worker (`relikt-gehilfe.ts`): jede Gestalt erst, wenn sie gebraucht wird |
| im Bild, Anzeige, Karten am Altar | `src/hud/relic.ts` |
| Klang | `src/klang/relikt.ts` |
| Einbau | `src/game/rules/arena.ts` (`relic`), Schalter `relic: true` in der Arena |

Gezeichnet ist jede Gestalt in Lagen (Magazin, Ampullen, Kopf, Leib, Rosette, Glut), die `hud/relic.ts` jedes Bild neu
übereinanderlegt. So kostet Bewegung keine neuen Bilder.

## 4 Wie es weitergeht

1. **Urteil des Nutzers** über die Probe.
2. **Alle Arenen:** Schalter umlegen, abstimmen (`npm run balance`, schwacher und starker Schütze, gegen `?waffen=alt`), dann das Alte
   löschen: MG, Uzis, Sonderwaffen, `art/arsenal.ts`, `art/uzi.ts`, `hud/arsenal.ts`, der Schalter `?waffen`. Szenarien und Grundlinie des
   Rauchtests nachziehen.
3. **Weitere Kerne:** Frost, Geister, Sog und Splitter gibt es noch nicht als Kopf. Jeder braucht eine Zeichnung, einen Schuss und einen
   Segen, der ihn vollendet.
4. **Arenen mit eigenem Kern**, etwa Frost nur in der Frostwarte.

| Risiko | Antwort |
| --- | --- |
| Nachladen bremst die Horde aus | größere Magazine (`MAGAZIN`) oder kürzer laden (`LOAD`) |
| Eine Form ist klar die beste | Zahlen in `CAST`; der Autopilot meldet Schaden je Sekunde und Form nur grob, das zeigt sich beim Spielen |
| Vollendet, verstärkt, Stufe III und Rausch zugleich ist zu viel | die Verstärkung begrenzen (`BOOST`), nicht die Wellen füllen |
