---
name: gegner-bauen
description: Baut einen neuen gezeichneten Gegner (Figur aus Skelett, Kleidung, Animationen) samt Verhalten und Einbau ins Spiel, oder zeichnet eine bestehende Figur um. Benutzen, wenn ein neuer Gegner, ein Monster, eine Figur, ein Sprite oder eine Animation gewünscht ist oder ein vorhandener Gegner besser aussehen soll, in den Arenen wie im Turm.
---

# Gegner bauen

Lies zuerst zwei Dateien ganz:

1. `.claude/rules/gegner-qualitaet.md`: **wie viel Detail Pflicht ist.** Ein Gegner, der das nicht erfüllt, ist nicht fertig, auch wenn alle Tests grün sind.
2. `docs/gegner-bauen.md`: Aufbau, Vorzeichen, Pflichtbewegungen, alle Einbaustellen und die Fallstricke.

Diese Datei sagt nur, wie du dabei arbeitest.

## Ablauf

1. **Entwerfen.** Aus dem Wunsch eine Figur machen: Umriss, Leitfarbe, etwas Schwingendes, zwei bis drei Eigenheiten, eine
   Kampfregel mit Ankündigung und Lücke. Sie muss sich von allen vorhandenen unterscheiden. Offene Gestaltungsfragen selbst
   entscheiden und im Bericht begründen, nicht zurückfragen.
2. **Verwandte lesen.** Die ähnlichste Figur in `src/art/` ganz lesen (zwei Waffen: `gardist.ts`; Mantel und Nachladen:
   `soeldner.ts`; Rüstung und Schadensstufe: `brecher.ts`; Nahkampf mit Schweif: `schlaeger.ts`; Gewehr: `schuetze.ts`; Dämon ohne Waffe,
   Monster der Arenen: `rippenmaul.ts` mit `src/game/ai/maw.ts`; ein alter Gegner, der nur neu gezeichnet ist: `ghul.ts`;
   groß und mit schwerem Gerät: `koloss.ts`; fliegt, hat Flügel und zerbricht: `speier.ts`; platzt, leuchtet von innen: `blaehling.ts`;
   klein, fliegt in Scharen, eigene Flamme: `irrlicht.ts`; Tier auf vier Beinen mit eigenem Skelett: `haescher.ts`;
   kniehoch, im Rudel, zwei Wuchsformen, zerfällt in Hälften und Scheiben: `wicht.ts`; brennt,
   wirft, was er sich vom Rücken holt, Geschoss als eigene Bewegung, zerfällt zu Asche: `feuerteufel.ts`;
   fliegt mit Flughaut: `blutschwinge.ts`; Ritter mit Schild, zerfällt und steht wieder auf: `wiedergaenger.ts`; wirft einen Haken an der Kette,
   trägt ein Tuch aus Häuten: `schinder.ts`; trägt ein halbes Haus auf dem Rücken, hohle Glocke, hält Abstand und flieht: `gloeckner.ts`;
   schwebt, wehendes Haar, Schleier und Hemd, zerfließt, Geschoss ist das eigene Gesicht: `klageweib.ts`;
   Schlange ohne Glieder, der Leib ist ein Weg, starrt, wird zu Stein: `basilisk.ts`;
   verbirgt sich, weiter Mantel an den Armen mit Himmel darin, drei Hiebe, löst sich auf: `alb.ts`;
   Kostüm ohne jemanden darin, drei Gesichter (jede Bewegung dreimal), dreht den Leib unter der Maske, zerfällt in Flicken: `schemen.ts`;
   hockt und hüpft, Hände statt Pfoten, Brut auf dem Rücken, speit auch rückwärts: `unke.ts`;
   Vorderlader mit Gabel, lädt in vierzehn Bildern, zwei Röcke, trägt andere Gegner auf dem Rücken: `marodeur.ts` mit `src/game/ai/marauder.ts`;
   klein, purzelt durch die Luft, drei Kopfbedeckungen: `flaschenteufel.ts`;
   offener Brustkorb aus einzelnen Rippen, Schädel mit Gebiss, Maschinengewehr mit schwingendem Gurt, das man auch von vorn erkennt, Dauerfeuer, Rolle, zerfällt in Stücke: `gerippe.ts` mit `src/game/ai/rattler.ts` und `src/game/draw/gerippe.ts`;
   Endgegner, doppelt so groß, Hufe, Schleppe, Ketten, ein Leib in neun Gestalten, fünf aufwendige Tode: `fuerst.ts`).
3. **Anlegen:** `npm run figur -- neu <datei> <kennung>`, dann umziehen und bewegen.
4. **Nach jedem Schritt ansehen.** `npm run figur -- bogen <kennung> …` erzeugt PNGs in `figur-out/`: mit Read öffnen und
   wirklich prüfen, von vorn, seitlich, hinten und mit `--fern`. GIFs kannst du nicht als Bewegung sehen; nimm die Bögen.
   Dann neben zwei fertige Gegner halten, die fünf schwächsten Stellen aufschreiben und beheben, mindestens drei Runden (Qualitätsregeln, Abschnitt 4).
   Die erste Fassung ist nie die beste. Wäre er in der Reihe der schwächste, wird er noch nicht eingebaut.
5. **Einbauen** nach der Tabelle in Abschnitt 6 (für die Arenen dazu Abschnitt 10). `grep -rn "'trooper'" src` zeigt, wo ein Fernkämpfer überall steht.
6. **Filmen:** `npm run figur -- szene <typ> kampf`, `treffer`, `tod` (nebeneinander starten, je 20 bis 40 s) und die Bögen lesen.
   Dann messen, was man im Kampf wirklich sieht: `npm run figur -- blick <typ>` (Richtungen, Bewegungen, verschiedene Bilder).
7. **Abschließen** nach der Liste in Abschnitt 9. `figur -- pruefen` und der Rauchtest müssen für alles andere „ok“ melden, bevor
   du mit `--update` neue Grundlinien schreibst.

## Worauf es ankommt

- Pixelgrafik mit viel Liebe zum Detail ist hier der Maßstab, nicht die schnelle Fassung. „Schlicht“ im Auftrag heißt weniger Dinge an der Figur, nicht weniger Zeichnung.
- Eigene Figuren erfinden: keine Namen, Gesichter oder Logos aus Filmen und anderen Spielen.
- Kommentare auf Deutsch, im Ton der Nachbardateien.
- Lange Balance-Messreihen nur auf Wunsch. Sag im Bericht, was nicht geprüft ist: von Hand gespielt, angehört.
- Dem Nutzer am Ende das Vergleichsbild neben zwei fertigen Gegnern, das GIF aller Bewegungen und eine Szene aus dem Spiel zeigen, dazu den Link zum Ausprobieren
  (`?modus=turm&etage=0&zoo=<name>`, für ein Monster der Arenen `?arena=gruft&zoo=<name>`).

Stößt du auf einen neuen Fallstrick, ergänze ihn in Abschnitt 8 der Anleitung.
