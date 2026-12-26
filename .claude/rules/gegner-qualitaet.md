---
paths:
  - "src/art/*.ts"
  - "src/game/draw/bande.ts"
  - "docs/gegner-bauen.md"
---

# Gegner: So viel Detail ist Pflicht

Gilt für jeden neuen und jeden neu gezeichneten Gegner, in den Arenen wie im Turm. Wer in `src/art/` an etwas anderem arbeitet (Kacheln, Waffen,
alte Sprites), kann das hier übergehen.

**Ein Gegner, der diese Regeln nicht erfüllt, ist nicht fertig, auch wenn alle Tests grün sind.** Die Tests prüfen, ob er vollständig ist und sich
an seine Regeln hält. Ob er gut aussieht, prüfst nur du. Wie man baut, steht in `docs/gegner-bauen.md`; hier steht, wann es gut genug ist.

Der Anlass: Das Gerippe (Skelett mit Maschinengewehr) war in der ersten Fassung sauber gebaut und voll getestet, und trotzdem sah man sofort, dass es
neben den anderen abfällt. Von vorn ein geschlossener Brustkorb statt Rippen, der Schädel eine glatte Kugel, das Maschinengewehr im Anschlag ein
grauer Klumpen. Die Regeln unten kommen von solchen Fehlern.

## 1 „Schlicht“ heißt weniger Dinge, nicht weniger Zeichnung

„Einfach nur ein Skelett“ bestellt eine Figur ohne Helm, Umhang und Gags. Es bestellt keine einfache Zeichnung. Je weniger einer an sich hat, desto
mehr Arbeit gehört in das, was da ist: Knochen, Haut, Waffe, Bewegung.

## 2 Was man sehen muss

1. **Vorn entscheidet.** Im Kampf sieht man die Gegner zu 50 bis über 90 % der Zeit von vorn oder halb vorn (`npm run figur -- blick <typ>`). Alles, was
   ihn ausmacht, ist von dort zu erkennen, auch während er angreift und die Arme vor dem Leib hat.
2. **Jede Seite hat ihr eigenes Motiv.** Auch Rücken, Seite und Hinterkopf zeigen etwas, das nur er hat. Eine glatte Kugel als Kopf oder eine
   leere Fläche als Rücken gibt es nicht.
3. **Nichts unter zwei Bildpunkten.** Eine Einheit im Körper ist in der Nähe ein Bildpunkt, in der kleinen Fassung ein halber. Rippen, Zähne, Riemen,
   Patronen und die Lücken dazwischen sind mindestens zwei breit, sonst zerfallen sie zu Strichen und Punkten. Lieber vier dicke Rippen als acht dünne.
4. **Was hohl ist, ist hohl.** Durch Rippen, Löcher und offene Mäuler sieht man ins Dunkle oder auf das, was dahinter liegt. Aufgemalte Striche auf
   einem geschlossenen Körper sehen aus wie ein Kostüm.
5. **Flächen sind gezeichnet, nicht gesprenkelt.** Jede Fläche ab etwa acht mal acht Punkten hat eine Kante, einen Schatten und etwas, das eine
   Geschichte erzählt: Riss, Naht, Rost, Bissspur, Flicken. Zufälliges Rauschen zählt nicht, es sieht aus wie Bildstörung.
6. **Hell gegen dunkel.** Was ihn ausmacht, hebt sich von dem ab, was dahinter liegt. Dunkelrot vor Schwarz verschwindet in jeder Arena.
7. **Die Waffe erkennt man auch, wenn sie auf einen zeigt.** Dann ist sie auf ein paar Punkte verkürzt. Sie braucht eine eigene Mündung und etwas, das
   seitlich übersteht (Trommel, Gurt, Gabel, Hand), oder er hält sie schräg. Das Mündungsfeuer passt zum Kaliber.
8. **Mindestens zwei Dinge schwingen nach,** eins davon sieht man von vorn. In `wache`, `bereit` und `zielen` steht nie alles still.
9. **Er füllt sein Bild.** Üblich sind 65 bis 90 Punkte Höhe. Wer dünn ist, wird größer gebaut, denn auf wenig Fläche passt wenig Zeichnung.
10. **Angeschlagen sieht er anders aus,** und zwar deutlich und von vorn: Etwas fehlt, hängt herab oder liegt offen.
11. **Er ist gruselig.** Doom der 1990er: roh, blutig, eigen. Treffer und Tode zeigen, woraus er gemacht ist.

## 3 Umfang: die Untergrenze

Gezählt mit `npm run figur -- liste <kennung>`, je Gestalt (wer drei Masken hat, teilt durch drei):

| | mindestens | zum Vergleich |
| --- | --- | --- |
| Bilder | 1000 | Marodeur 1043 je Rock, Feuerteufel 1319, Unke 1584, Alb 1848 |
| … kleine Beigabe eines anderen Gegners | 550 | Flaschenteufel 561 |
| Bewegungen | 18 | Blutschwinge 19, Marodeur 21, Wiedergänger 24 |
| Tode | 5, davon einer durch Explosion | |
| `wache`, `gehen`, `rennen`, `treffer` | 8 Richtungen | |
| `seit` | 8 Richtungen, 16 Bilder | für jeden, der um den Spieler herumläuft: Beine dorthin, Blick und Waffe zum Spieler |

Die Zahlen sind die Untergrenze und nicht das Ziel. Ein flacher Körper wird durch mehr Bilder nicht besser: erst die Zeichnung, dann die Menge. Die älteren
Figuren (die Bande im Turm, Ghul, Koloss, Speier, Blähling, Wicht) haben 475 bis 700 Bilder; daran misst man sich im Umfang nicht mehr.

## 4 So stellst du es sicher

1. **Vor dem Zeichnen** die zwei passendsten Vorbilder aus der Tabelle unten ganz lesen und als Bogen ansehen. Dann drei Merkmale aufschreiben, an denen
   man den Neuen erkennt.
2. **Vergleichen, nicht nur ansehen.** Nach jeder Runde denselben Bogen vom Neuen und von zwei fertigen Gegnern machen und nebeneinanderhalten:

   ```
   npm run figur -- bogen <kennung> rennen:0:0-1 rennen:1:0-1 rennen:2:0-1 rennen:4:0-1 wache:0:0-1 --name vergleich-neu
   npm run figur -- bogen wg        rennen:0:0-1 rennen:1:0-1 rennen:2:0-1 rennen:4:0-1 wache:0:0-1 --name vergleich-wg
   npm run figur -- bogen md        rennen:0:0-1 rennen:1:0-1 rennen:2:0-1 rennen:4:0-1 wache:0:0-1 --name vergleich-md
   ```

   Dazu der Angriff von schräg und von vorn (`feuer:0:0-1 feuer:1:0-1` oder `hieb:…`), einmal `--fern` und einmal `--angeschlagen`.
3. **Die fünf schwächsten Stellen aufschreiben,** mit Ansicht („Schädel von hinten: glatte Kugel“), und beheben. Dann von vorn. Mindestens drei Runden.
4. **Die Frage, die zählt:** Stünde er in einer Reihe mit Wiedergänger, Marodeur und Schinder, wäre er der schwächste? Bei Ja oder Vielleicht kommt noch eine
   Runde. Erst danach wird er eingebaut.
5. **Im Spiel ansehen:** `szene <typ> kampf` in einer dunklen und einer hellen Arena, Einzelbilder in echter Größe. Was man dort nicht erkennt, gibt es nicht.

## 5 In den Bericht gehört

- ein Vergleichsbild: der Neue neben mindestens zwei fertigen Gegnern im gleichen Maßstab, von vorn, seitlich und hinten
- Bilder und Bewegungen aus `liste`, daneben die Untergrenze
- was an ihm noch am schwächsten ist, ehrlich benannt
- jede Regel von hier, die er nicht erfüllt, mit dem Grund. Stillschweigend darunter zu bleiben ist nicht erlaubt.

## Vorbilder

| wofür | wo |
| --- | --- |
| Rippen mit dunklen Lücken, freies Rückgrat | `ghul.ts` |
| Brustkorb, in den man hineinsieht, mit Licht darin; Knochen, die einzeln fallen | `wiedergaenger.ts` |
| eigenes Motiv auf dem Rücken | `schinder.ts` (Gesicht im Balg), `unke.ts` (Brut) |
| Kopf, den man von jeder Seite erkennt | `wiedergaenger.ts` (Helmbusch, Rostflecken), `marodeur.ts` (Helm, Hörner, Feder) |
| Schusswaffe von vorn | `marodeur.ts` (Messingtrichter, brennende Lunte, Gabel) |
| Dauerfeuer, bei dem jeder Schuss anders aussieht; Rolle | `gardist.ts` |
| Material mit Alter: Rost, Beulen, Flicken | `wiedergaenger.ts`, `marodeur.ts` |
| Stoff und Anhängsel, die nachschwingen | `soeldner.ts`, `alb.ts`, `klageweib.ts` |
