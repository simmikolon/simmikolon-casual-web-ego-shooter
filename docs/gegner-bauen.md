# Neue Gegner bauen

So entstehen die gezeichneten Figuren: der
Ghul, der Koloss, der Speier, der Blähling, das Irrlicht, der Häscher, der Wicht, der Feuerteufel, die Blutschwinge, der Wiedergänger, der Schinder, der Glöckner, das Klageweib, der Basilisk, der Alb, der Schemen, die Unke, der Marodeur mit seinen Flaschenteufeln, das Gerippe, das Rippenmaul und die fünf Fürsten der Arenen – und so baut man die nächste. Niemand malt hier Einzelbilder: Eine Figur ist eine **Gliederpuppe** mit Skelett, Kleidung und einer Liste von
Haltungen. Der Zeichner macht daraus Pixelbilder aus allen Richtungen, rund 500 bis 600 je Figur.

**Wann eine Figur gut genug ist, steht in [`.claude/rules/gegner-qualitaet.md`](../.claude/rules/gegner-qualitaet.md)**, und das ist Pflicht: was man von
jeder Seite sehen muss, wie viele Bilder und Bewegungen es mindestens sind (die ersten Figuren kamen mit 500 bis 600 Bildern aus, heute sind es
ab 1000) und wie man sie vor dem Einbau mit den fertigen vergleicht.

Kurz gefasst:

```
npm run figur -- neu sanitaeter sa          # Kopie der Vorlage: ein Mann, der schon alles kann
npm run figur -- bogen sa                   # ansehen, umziehen, wieder ansehen …
npm run figur -- gif sa                     # alle Bewegungen nebeneinander
npm run figur -- blick rattler              # was man im Kampf wirklich von ihm sieht: Richtungen, Bewegungen, verschiedene Bilder
# … einbauen (Abschnitt 6) …
npm run figur -- szene medic kampf          # im Spiel gefilmt
npm run figur -- pruefen                    # vollständig? eingebaut? die anderen unverändert?
```

Inhalt: [1 Der Weg zum Bild](#1-der-weg-zum-bild) · [2 Ablauf](#2-ablauf) · [3 Entwurf](#3-entwurf) ·
[4 Haltung und Skelett](#4-haltung-und-skelett) · [5 Kleidung und Bewegungen](#5-kleidung-und-bewegungen) ·
[6 Einbau](#6-einbau) · [7 Verhalten](#7-verhalten) · [8 Fallstricke](#8-fallstricke) · [9 Fertig?](#9-fertig) ·
[10 Andere Wesen, anderes Spiel](#10-andere-wesen-anderes-spiel)

## 1 Der Weg zum Bild

```
Pose ──bones()──▶ Gelenke ──dress()──▶ Puppet ──draw()──▶ Pixelbild ──frame()──▶ Atlas ──look()/put()──▶ Spiel
wie er steht      wo alles sitzt       Körper + Stoff     eine Richtung          beim ersten Mal        welches Bild wann
```

| Datei | Aufgabe | anfassen? |
| --- | --- | --- |
| `src/art/puppe.ts` | der Zeichner: Ellipsoide, Quader, Röhren, Glieder; Licht in Stufen, Schlagschatten, Kontur, Mündungsfeuer, Schweif | selten |
| `src/art/tuch.ts` | Tücher, die der Leib von innen ausbeult: Schleier, Hemd, Mantel, Schöße (Klageweib, Alb, Schemen) | mitbenutzen |
| `src/art/figur.ts` | `Pose`, `Build`, `bones()`, Schrittkurven, gemeinsame Stürze, die Klasse `Figur` | nur, wenn das Skelett etwas Neues können muss |
| `src/art/vorlage.ts` | die Vorlage: ein schlichter Mann mit allen Bewegungen (nicht im Spiel, nicht im Build) | kopieren |
| `src/art/<figur>.ts` | Farben, Körperbau, Kleidung, Waffe, Bewegungen einer Figur | **hier passiert die Arbeit** |
| `src/game/draw/bande.ts` | welche Bewegung er wann zeigt, Schritt, Blick, Hülsen, Stürze, die Toten | je Figur ein paar Zeilen |
| `src/game/ai/<typ>.ts` | wie er sich verhält, etwa `ai/maw.ts` | je Gegner eine Datei |
| `scripts/figur.mjs` | die Werkstatt: `npm run figur` | – |

Bilder entstehen erst, wenn man sie zum ersten Mal sieht (etwa 1 bis 2 ms, bei den großen Fürsten 7; zwei Größen: nah und fern, bei Ghul und Wicht drei). Eine weitere Figur kostet
beim Start also nichts. Ist der Atlas voll, fliegen die Bilder hinaus und werden bei Bedarf neu gezeichnet.

### Die feine Fassung

Wer dicht vor einem steht, füllt mehr Bildschirmpunkte, als sein Bild hat. Ghul und Wicht haben darum noch eine dritte Größe, doppelt so fein (128 statt 64 Punkte je
Schritt); bei der höchsten Auflösung sieht man sie, sobald er näher als gut vier Schritt ist, bei der kleinsten näher als zwei. Haltungen, Körper und
Bewegungen sind dieselben, nur die Zeichnung darauf ist neu. So bekommt eine Figur sie:

- **Einschalten:** letztes Argument von `new Figur(…, 1, true)` (`Figur.fine`). Nicht für Figuren mit `Puppet.big`: Ihr Bild passt doppelt so groß nicht auf die Leinwand.
- **`s.k`** sagt in jeder `tex` (und als viertes Argument in jedem `clip`), wie viele Bildpunkte eine Einheit hat: 0,5, 1 oder 2. `je(grob, nah)` aus `fein.ts` wählt danach
  die Zeichnung. Die grobe bleibt, wie sie war: Auf Entfernung wären Fasern und Haarrisse nur Gries.
- **`fine: true`** an einem Körper gibt es ihn nur in der feinen Fassung: Zähne, Knöchel, Fäden, also Dinge, die vorher zwei gemalte Punkte waren.
- **`p.shades`** ordnet einer Farbrampe eine feiner gestufte zu (`shades(…)` aus `fein.ts`: zwischen zwei Farben noch eine). Neue Farben kommen dadurch nicht hinzu.
- **Ansehen:** `npm run figur -- bogen gh rennen:1:0-3 --fein`. `pruefen` hält beide Größen fest.
- **Beweisen, dass nur Zeichnung dazukam:** Die alten Größen müssen Punkt für Punkt gleich geblieben sein (`sketch(…, 1)` und `sketch(…, 0.5)` gegen den alten Stand). `diff-lauf.mjs` meldet
  trotzdem „ANDERS“: Seine Quersumme über das Spiel zählt über `Body.who` (und in der Krypta über `glut.r`) auch die gemerkten Bilder mit, und die Prüfsumme der Aufrufe sieht ihre Maße. Zeit,
  Ort, Leben, Töne und die Zahl der Aufrufe müssen gleich sein.

## 2 Ablauf

1. **Entwurf** in ein paar Sätzen (Abschnitt 3): wer er ist, woran man ihn erkennt, seine eine Regel im Kampf.
2. **Anlegen:** `npm run figur -- neu <datei> <kennung>`. Die Kennung hat zwei Buchstaben und gehört nur ihm (sie steht vor
   jedem seiner Bilder im Atlas).
3. **Umziehen:** Farben, Körperbau, `dress()`. Nach jeder Änderung `bogen` ansehen – von vorn, von der Seite, von hinten.
4. **Bewegen:** Haltung für Haltung, erst Stand und Lauf, dann Angriff, Treffer, Tode. `gif` zeigt, ob es fließt.
   Dann neben zwei fertige Gegner halten und nachbessern, mindestens drei Runden (Abschnitt 4 der Qualitätsregeln). Erst wenn er dort besteht, geht es weiter.
5. **Einbauen** (Abschnitt 6) und mit `szene` filmen. `tsc` meckert über vieles, was fehlt; über den Rest `pruefen`.
6. **Verteilen:** in die Wellen (`pick()` in `src/game/rules/rules.ts`), in Rotten und in die Arenen (`mix`).
7. **Abschließen** (Abschnitt 9): Rauchtest, Grundlinien, README.

### Die Werkstatt

| Befehl | zeigt |
| --- | --- |
| `npm run figur` | alle Figuren, ihre Bewegungen (Richtungen × Bilder), Zeit je Bild |
| `… -- bogen sa` | zwei Übersichten: jede Bewegung von vorn, jede Bewegung ringsum |
| `… -- bogen sa rennen:0,2,4 todK:1:3-10 --zoom 6` | genau diese Zeilen: `bewegung:richtungen:von-bis`; auch `rennen:alle` |
| `… --fern`, `--fein`, `--angeschlagen`, `--hell`, `--name x` | kleine Fassung, feine Fassung (wer sie hat), beschädigt, heller Grund, eigener Dateiname |
| `… -- gif sa` | alle Bewegungen als GIF, 6,4 Sekunden in Schleife |
| `… -- szene medic kampf` (`treffer`, `tod`) | im Spiel gefilmt: GIF und dazu ein Bogen aus Einzelbildern |
| `… --arena hoelle` | in dieser Arena statt in der Gruft |
| `… --oben 0` | Bildausschnitt ab dem oberen Rand: für alles, was fliegt |
| `… -- blick medic --start "e.lives = 0"` | was man im Kampf von ihm sieht, auf Wunsch in einem bestimmten Zustand oder mit anderen daneben (gezählt wird nur er); `e` = jeder der drei |
| `… --sek 9 --start "…" --bild "…"` | eigene Szene; `g` Spiel, `e` Gegner, `t` Sekunden, `treff(schaden, explosion)` |
| `… -- pruefen` / `pruefen --update` | vergleicht mit `scripts/figur-baseline.json` / hält den Stand fest (auch hier nie zwei `--update` zugleich) |

Alles landet in `figur-out/` (nicht im Git). Neue Dateien in `src/art/` findet die Werkstatt von selbst. `szene` braucht
Playwright wie der Rauchtest.

Im Spiel selbst: `?arena=gruft&zoo=<name>` lässt einen alles vorführen.

## 3 Entwurf

Was bei den bisherigen gut funktioniert hat:

- **Umriss zuerst.** Auf zehn Schritt sieht man keine Orden, sondern Kopf, Schultern, Waffe. Jeder hat dort etwas Eigenes:
  Grabstein auf dem Rücken, brennender Pfahl, Schild und Helmbusch, eine Glocke als Haus, Trichterbüchse und Gabel.
- **Eine Leitfarbe**, die sonst keiner hat (fahles Grün, Schwefelgelb, Messing, Weinrot, Knochenweiß), und ein kräftiger Akzent.
- **Etwas, das nachschwingt:** Schleier, Mantelschöße, Ketten, ein Patronengurt. Das macht aus Haltungen Bewegung.
- **Zwei, drei Eigenheiten:** eine auf Wache (`wache` Bild 4 und 5), eine im Kampf (das Gerippe klappert und reißt am Spannhebel),
  eine im Tod (die Mütze des Albs fliegt davon; dem Glöckner fällt sein Turm vom Rücken).
- **Eine Regel im Kampf,** die ein anderer nicht hat, mit **Ankündigung** (man sieht und hört es kommen) und **Lücke** (danach
  ist er dran). Die Regel muss auf eine Karte passen: „DREI GERIPPE – LAUF WEITER!“.

| | Leben | Tempo | Kosten | Regel | Lücke |
| --- | --- | --- | --- | --- | --- |
| Ghul `grunt` | 3 | 2,7 | 1 | rennt heran, schlägt | Ausholen 0,24 s |
| Speier `spitter` | 4 | 2,0 | 2,2 | spuckt Galle aus der Entfernung | aus der Linie treten |
| Marodeur `marauder` | 10 | 2,1 | 3,5 | ein schwerer Schuss aus der Muskete | lädt in vierzehn Bildern nach |
| Gerippe `rattler` | 6 | 3,3 | 3 | wandernde Garbe, rollt sich ab | steht nach jedem zweiten Feuerstoß mit rauchendem Lauf |
| Koloss `brute` | 30 | 1,55 | 7 | wirft und stampft | langsam |

`cost` ist der Preis im Budget einer Welle. Der Spieler läuft 5,4 und ist nach einem Treffer 0,35 s unverwundbar: von einer
Salve zählt also nur eine Kugel, von einer langen Garbe drei bis vier.

## 4 Haltung und Skelett

### Raum und Vorzeichen

Einheit ist ein Bildpunkt; 64 sind eine Einheit der Welt. Ein Mann ist gut 60 hoch. **x = seine Linke, y = oben, z = nach vorn.**
Von vorn gesehen liegt seine Linke im Bild rechts.

Drehungen sind `[yaw, pitch, roll]` in Grad:

| | plus heißt | Beispiel |
| --- | --- | --- |
| yaw | zu seiner Linken gewandt | `nr: [44, 0, 0]` sieht nach links |
| pitch | nach vorn gebeugt (beim Fuß: Spitze nach unten; bei der Waffe: Mündung nach unten) | `cr: [0, 30, 0]` krümmt sich |
| roll | zu seiner Rechten geneigt | `hr: [0, 0, -90]` liegt auf seiner linken Seite |

Richtungen eines Bilds: 0 = er schaut den Betrachter an, dann je 45° weiter; 2 (90°) = er schaut nach rechts aus dem Bild,
4 = von hinten. Bewegungen mit drei Richtungen haben 0, 1, 2 = −45°, von vorn, +45°.

### `Pose`

`pose({...})` füllt alles, was man weglässt, aus `BASE`. Die wichtigsten Felder:

| Feld | Bedeutung | gute Werte |
| --- | --- | --- |
| `hip`, `hr` | Becken: Ort, Drehung | steht: y 28; geduckt 25; kniet 15; liegt 5–6 |
| `cr`, `nr` | Oberkörper gegen das Becken, Kopf gegen den Oberkörper | im Lauf gegeneinander verdreht |
| `fl`, `fr` | Knöchel links, rechts | **y = 4 steht auf dem Boden** |
| `tl`, `tr` | Drehung der Füße | Zehen: yaw ±15 |
| `kl`, `kr`, `el`, `er` | wohin Knie und Ellbogen zeigen | Knie `[±0.3, 0, 1]`, Ellbogen `[±1, -0.8, -0.3]` |
| `gp`, `gr`, `gm` | Waffe: Ort des Griffs, Drehung. `gm` 0 = hängt am Oberkörper, 1 = nur der Ort, 2 = frei im Raum | Anschlag: `gm: 1` |
| `al`, `ar` | 1 = die Hand hält die Waffe, 0 = sie ist frei | |
| `hl`, `hd`, `hm` | Ort der freien linken und rechten Hand. `hm` 0 = im Raum, 1 = am Oberkörper | |
| `fm` | 1 = die Füße hängen am Becken (Rolle, Luft, Umfallen) | |
| `lp`, `lr`, `stowed` | was sonst noch an ihm hängt: Schild, abgeschlagener Kopf, Flügel | bei jeder Figur etwas anderes, siehe `Pose` in `figur.ts` |
| `wind`, `wave` | Zug an allem Tuch, Phase des Flatterns | Lauf: `[0, 0.3, -1.5]` |
| `fire` | Mündungsfeuer in Gestalt 1–3 (4–6: aus der Linken) | |
| `hurt`, `spray` | Größe der Wunde, Blut in der Luft (0–1,4) | |
| `off` | 1 = tot, Leuchten aus | steckt in `LIMP` |
| `slide`, `shells`, `solo`, `worn`, `trail` | Sonderfälle: offenes Maul, Zittern, nur das abgerissene Stück, angeschlagen, Schweif eines Schlags | siehe Ghul, Koloss, Gerippe |

`bones(q, BUILD)` rechnet daraus alle Gelenke aus. Man setzt nur Hände und Füße, Knie und Ellbogen findet es selbst.
`BUILD` bestimmt die Gestalt: `k` Größe (Koloss 1,5), `arm` Länge der Arme (Ghul 1,22, Rippenmaul 1,32), `hip`, `shoulder` die Breite, `left`, `right` wo die Hände an der
Waffe greifen (in deren Raum, der Lauf zeigt nach +z).

Bausteine: `between(a, b, 0.5)` mischt zwei Haltungen. `loop(RUN, ph)` und `loop(WALK, ph)` liefern die Fußbahn, der andere Fuß
nimmt `ph + 0.5`. `film(schlüssel, zeiten)` liest Bilder aus Schlüsselhaltungen ab. `SPIN` und `BLAST` sind Stürze, die sich
alle teilen: nur das erste Bild ist eigen.

## 5 Kleidung und Bewegungen

### `dress(q)`

Fester Aufbau, wie in der Vorlage: Beine, Rumpf, Kopf, Waffe, Arme, Wunden. Die Körper:

| Aufruf | Form | `c`, `h` |
| --- | --- | --- |
| `p.ball(M, o, c, h, ramp, opt)` | Ellipsoid | Mitte im Raum des Teils, Halbachsen |
| `p.box(M, o, c, h, ramp, opt)` | Quader | Mitte, halbe Kanten |
| `p.tube(M, o, c, r, half, ramp, opt)` | Röhre längs z | Mitte, Radius, halbe Länge |
| `p.limb(a, b, ra, rb, front, ramp, opt)` | Glied von a nach b, sich verjüngend | – |
| `p.skin(a0, a1, b0, b1, bauch, bogen, ramp, opt)` | Haut zwischen zwei Kanten, durchscheinend | Kanten a0→a1 und b0→b1, Wölbung, Einzug am Saum |
| `p.lathe(M, o, c, profil, ramp, opt)` | hohler Körper von der Drehbank: Glocke, Topf, Kelch | Profil als Liste von `[Höhe, Radius]` längs y; man sieht hinein |
| `p.cloth(a0, a1, b0, b1, ramp, opt)` | ebener Flicken Stoff oder Haar | wie `skin`, nur ohne Wölbung und gut zweieinhalbmal so schnell: für Gewebe aus Hunderten davon |

`M`, `o` sind Achsen und Ursprung des Körperteils: `H, hip` · `C, waist` · `N, neck` · `G, g` (Waffe) · `T, a` (Fuß) ·
`kneeAxes(j, k, a, front), k` (Knie). Was am Oberkörper hängt, bekommt `C, waist` und geht dann bei jeder Haltung mit.

- **`ramp`**: Farben von dunkel nach hell, fünf bis sieben Stufen, Schatten kühler, Licht wärmer. Das Licht wählt eine Stufe,
  Zwischentöne gibt es nicht – das macht den Pixel-Look.
- **`tex: (s) => …`** zeichnet auf den Körper: `s.x, y, z` Ort, `s.nx, ny, nz` Normale, `s.t` 0–1 entlang eines Glieds,
  `s.l` Helligkeit. Entweder `s.l` ändern (Falten, Nähte), `s.ramp` tauschen (Ärmelaufschlag) oder eine feste Farbe
  zurückgeben (Knopf). `emi('#ff3a2a')` leuchtet im Dunkeln.
- **`group`**: Teile einer Gruppe werfen keine Kante aufeinander. Gleicher Stoff = gleiche Nummer; soll sich etwas absetzen
  (Gürtel, Tasche), eine eigene.
- **`clip`** schneidet weg: offener Kragen, Rockschoß, Mützenrand.
- **`warp`** verzieht alles, was schon an der Figur hängt: `f` nennt zu jedem Ort den neuen und die Größe dort. So zerfließt eine Figur oder
  verschwindet in einem Punkt, ohne dass ihre Zeichnung davon weiß. `clear` nimmt danach alles weg, etwa um nur Reste zu zeigen.
- **`lathe`** gibt `tex` in `s.t` den Ort entlang des Profils: außen 0–1, innen −2 bis −1. `clip` bricht echte Löcher hinein. `rim: 0.3` lässt nur stehen, was
  auf dem Schirm am Umriss liegt: So werden aus Ringen Schallbögen, die aus jeder Richtung links und rechts stehen.
- **Tuch** (Mantel, Schal, Bänder): eine Kette kurzer Glieder, deren Richtung `q.wind` und `q.wave` folgt; Höhe unten
  begrenzen (`if (b[1] < 1) …`), sonst hängt es im Boden.
- **`p.muzzle`** setzen: dort stehen Feuer, Glimmen und Laser.

### Welche Bewegungen es braucht

| Name | Richtungen | Bilder | wer |
| --- | --- | --- | --- |
| `wache` | 8 | 6: Atmen 0–3, Eigenheiten 4 und 5 | alle |
| `gehen`, `rennen` | 8 | 8 = ein Schrittpaar, `eight(f)` | alle (bei der Unke ist `rennen` ein Satz; beim Schemen `gehen` 64: acht Bilder für jede der acht Richtungen, in die sein Kopf gegen den Leib gedreht sein kann) |
| `bereit` | 3 | 2 | alle |
| `treffer` | 8 | 6: rechts, links, Bauch – je Schlag und Erholung | alle |
| `todR`, `todK`, `todD` | 5 | 9–15: rücklings, in die Knie, herumgerissen | alle; wer einen weglässt, braucht einen eigenen Zweig in `fall()` |
| `todX` | 5 | 10–11: Explosion | alle |
| `hoch`, `hieb` | 3 | ausholen, zuschlagen | Nahkampf |
| `seit`, `vor` | 3 | 8 | wer sich im Anschlag bewegt (bei Marodeur und Gerippe `seit` in 8 Richtungen und 16 Bildern: 0–7 Spieler links von ihm, 8–15 rechts) |
| `zielen`, `feuer`, `laden` | 3 | 4, 4–16, 4–8 | Schusswaffen (Marodeur 6, 7 und 14: Jeder Handgriff an der Muskete hat sein Bild; Gerippe 7 und 20: Jeder der zehn Schüsse hat ein Bild mit Feuer und eins ohne, und die Mündung wird dabei heißer) |
| `sturz` | 8 | 8: Überschlag 0–4, Landung 5, aufrappeln 6–7 | wer durch die Luft purzelt (Flaschenteufel, aus der Flasche und nach dem Stich zurück) |
| `quer`, `schwung`, `todS`, `rolle`, `hut` | | Sonderstücke: zweiter Schlag und sein Ausholen, in der Mitte entzwei, Rolle (Gerippe), abgerissenes Stück | fast alle Nahkämpfer |
| `maehen` | 3 | 8: ausholen 0–2, schlagen 3–7 | ein dritter Schlag (Wiedergänger, Schinder; bei Alb, Schemen und Unke 14 Bilder: 0–7 ausholen, 8–13 schlagen) |
| `zerfall`, `haufen`, `aufstehen`, `toben` | 8 | 10, 12, 10, 8 | wer noch einmal aufsteht (Wiedergänger; `toben` auch: der Basilisk, dem das Eisen abplatzt, der Alb, dem die Mütze davonfliegt, der Schemen, dem die Maske springt, die Unke, der die Krone abreißt, und der Fürst, dem das Horn bricht). Beim Schemen heißen Auflösen und Wiederkommen `zerfall` (64, wie `gehen`) und `aufstehen` (8), beim Fürsten `zerfall` (8) und `aufstehen` (10); sein `haufen` (3 Richtungen, 18 Bilder) ist das Erscheinen aus dem Boden |
| `schleuder`, `drehung`, `wurf`, `ziehen`, `einholen` | 8, 8, 5, 8, 5 | 8, 5, 3, 8, 6 | wer etwas an einer Leine wirft und wieder einholt (Schinder) |
| `sitz` | 8 | 8: hinfallen 0–1, dasitzen 2–5, aufstehen 6–7 | wen es auf den Hosenboden setzt (Schinder) |
| `taumel` | 8 | 8 | wer die Fassung verliert (Blutschwinge, Glöckner mit der Glocke über dem Kopf, Klageweib ohne Schleier, Basilisk mit gebrochenem Blick, geblendeter Alb, Schemen mit verrutschter Maske, Unke, die ihren Bauch zeigt, betäubtes Gerippe) |
| `wirbel` | 8 | 6–8 | wer sich beim Umkehren einmal herumwirft (Feuerteufel, Blutschwinge, Wiedergänger, Schinder, Klageweib, Basilisk; der Alb wickelt sich so in seinen Mantel) |
| `flucht` | 8 | 16: 0–7 Spieler links, 8–15 rechts | wer wegrennt und zurückschaut (der Marodeur nicht: 8 Bilder; Feuerteufel, Glöckner, Klageweib, Basilisk, Alb, Fürst) |
| `ruf` | 3 | 16: anheben 0–7, halten 8–15 | wer etwas vom Himmel holt (Fürst); beim Marodeur 8: Er jubelt, weil er getroffen hat; beim Gerippe 6 in 8 Richtungen: Es klappert und reißt am Spannhebel |

Eine Figur in mehreren Gestalten (Schemen: drei Masken, Fürst: sieben Arenen, Marodeur: zwei Röcke, Flaschenteufel: drei Kopfbedeckungen) hat jede Bewegung so oft hintereinander, wie es Gestalten gibt: das letzte Argument von
`new Figur(…)`, dazu eine Funktion wie `fivefold` in `fuerst.ts`. Bild n der Gestalt j ist dann `j * F.span(move) + n`; in `Body` steht sie als `face`.

Acht Richtungen für alles, was man von hinten sieht; drei für alles, wobei er den Spieler ansieht; fünf (gespiegelt) für
Stürze. Eine neue Art Bewegung bekommt einen Namen in `MoveName` (`figur.ts`).

**`stride`** (letzte Zeile der Datei) sagt, wie weit ihn ein Schrittpaar trägt, in Einheiten der Welt. Der Schritt folgt dem
zurückgelegten Weg. Stimmt die Zahl, steht der Fuß; stimmt sie nicht, rutscht er. Rechnen: Weg des Fußes am Boden in Punkten, geteilt durch den
Anteil des Zyklus, den er dafür braucht, geteilt durch 64. `WALK`: 16,5 Punkte in 0,52 → 0,5. `RUN`: 23 Punkte in 0,24 → 1,5.
Dann im Film nachstellen.

**`faces`** (letztes Argument von `new Figur(…)`): Hat eine Figur mehrere Gesichter, gibt es jede Bewegung so oft hintereinander, erst ganz mit dem ersten, dann
ganz mit dem zweiten. `span(move)` sagt, wie viele Bilder ein Durchgang hat; das Spiel zählt `gesicht × span(move)` dazu, und `pruefen` nimmt ein Vielfaches der
Pflichtzahl hin. Muster: `thrice` in `schemen.ts`, `Body.face` in `bande.ts`. Es kostet Bilder, keine Rechenzeit: Gezeichnet wird erst, was zu sehen ist.

## 6 Einbau

Typ im Spiel (englisch, `medic`) und Figur (`sanitaeter`, Kennung `sa`) sind zweierlei. „tsc“ = der Compiler zeigt die Lücke.

| Ort | was | wenn es fehlt |
| --- | --- | --- |
| `game/data/enemies.ts` | Typ in `EType`, Eintrag in `ENEMIES` (mit `drawn: true`, `frames: ['', '']`, `attack: ''`), `SOUL_OF` | tsc |
| `game/draw/bande.ts` `CAST` | Typ → Figur | **Absturz**, sobald er erscheint |
| … `FALLS` | je Tod: Bilder je Sekunde, Bild des Aufschlags, Lage der Lache | **Absturz**, sobald er fällt |
| … `HURT` | wie lange ihn ein Treffer herumreißt (0,15–0,26 s) | er zuckt nie |
| … `STEPS` | Endzeiten der Bilder von `hoch`, `hieb`, `zielen`, `laden` … – auch für alles, was in `CHAIN` steht (Marodeur und Flaschenteufel haben sie in `draw/marodeur.ts`, das Gerippe in `draw/gerippe.ts`, der Fürst rechnet sie aus) | **Absturz** beim Angriff oder im Zoo |
| … `animate()` | wohin er schaut, in welchem Gang | Vorgabe: rennt, sieht den Spieler an |
| … `look()` | welche Bewegung in welchem Zustand | Vorgabe: Nahkämpfer (`hoch`, `hieb`) |
| … `fall()` | welcher Tod wann | Vorgabe: eine Wahl aus `todR`, `todK`, `todD`, `todX` |
| … `CHAIN` | was im Zoo zusammengehört | er führt nur Einzelnes vor |
| `game/ai/brood.ts` | `case` im `switch` des Verhaltens; Wartezeit `cool` beim Erscheinen | er steht nur da |
| `game/ai/<typ>.ts` | eine eigene Klasse mit `step()` (Abschnitt 7), in `game.ts` angelegt (`readonly maw = new Maw(this)`), im `switch` von `brood.ts` gerufen | – |
| `game/draw/brood.ts` | nur Schusswaffen: Stärke des Mündungslichts, Glimmen beim Anlegen, Größe des Hofs | Vorgabewerte |
| `klang/<name>.ts` | seine Klänge, gespielt mit `sfx.play(…)` | – |
| `game/ai/shots.ts` | eigenes Geschoss: Art (`Shot.kind`, auch in `entities.ts`), Farbe, Sprite, Aufschlag, Licht | – |
| `dev/zoo.ts` | Zeile in `STAGE` | kein Zoo |
| `data/brut.ts`, `schau.ts` | Zeile in `BROOD` (Name, Beiname – beides Englisch wie alle Texte im Spiel, ab welcher Welle, ein Rat, wie viele Schüsse), Größe in `SIZES` | er fehlt im Raum der Brut (Titel) |
| `game/rules/rules.ts` `pick()` | ab welcher Welle, wie oft, höchstens wie viele zugleich | er kommt nie |
| `game/arenas/*.ts` `mix` | wo er öfter vorkommt | überall gleich oft |
| `game/data/enemies.ts` | `INTROS` und `DREAD_ORDER` (hinten anfügen) für den Hinweis beim ersten Mal; `SQUADS` für eine Rotte | – |
| `game/gore/juice.ts` `FLOWS` | was aus ihm spritzt und an den Wänden klebt; eine neue Sorte kommt mit ihren Farben in `JUICES` | rotes Blut |
| `dev/sim.ts` | was die Auswertung über seine Regel wissen soll | – |
| `README.md` | Tabelle der Gegner, Zoo-Schalter, Dateiübersicht | – |

**Ein Nahkämpfer** braucht am wenigsten: in `brood.ts` neben `case 'grunt':` eintragen, dazu `CAST`, `FALLS`, `HURT`, `STEPS`.
Tempo, Reichweite, Schaden, Ausholen und Erholung kommen aus `ENEMIES`.

**Ein Fernkämpfer** braucht zusätzlich eine Klasse in `ai/` und seine Zweige in `animate()` und `look()`. Am besten die
Stellen eines Verwandten suchen und danebenschreiben: `grep -rn "'rattler'" src` zeigt alle. Vorzeichen „Morsch“ (`brood.ts` und
`rules/rules.ts`): Wer viel aushält, steht dort neben Koloss und Schinder.

Alles in `draw/` ist nur Schau: dort **nie `Math.random`**, sondern `dice(e.seed, n)`. Sonst verläuft eine Partie mit Bild anders
als ohne, und der Rauchtest vergleicht Unvergleichliches.

## 7 Verhalten

`brood.ts` ruft je Bild die Methode des Typs. Sie liest den Zustand und schreibt, wohin er will, nach `tmpDir.x/z`
(Geschwindigkeit). Hindernisse, Rückstoß, Gedränge und Treppen erledigt der Rest.

| Zustand | `e.t` läuft ab Eintritt; Ende setzt man selbst |
| --- | --- |
| `S_CHASE` | rückt an, umkreist, entscheidet |
| `S_WINDUP` | holt aus oder legt an: die **Ankündigung** (`def.windup`) |
| `S_RECOVER` | schlägt, feuert, lädt nach: danach die **Lücke** (`def.recover`) |

Was sich bewährt hat:

- `nx, nz` ist der Weg zum Spieler (um Hindernisse herum), `ux, uz` die gerade Richtung zu ihm, `dist` der Abstand.
- `see` = freie Schussbahn. Geschossen wird nur damit, sonst läuft er weiter (`e.act = 0`).
- `e.act` unterscheidet Spielarten eines Zustands (rennt/umkreist, Schuss/Tritt/Rolle). `look()` und `animate()` lesen es mit.
- `e.wheel` (±1) und `e.wheelT`: zu welcher Seite er ausweicht und wie lange noch. `e.cool`: Pause bis zum nächsten Angriff.
- `e.aim`, `e.volley`, `e.leapT`: Schussrichtung, Kugeln übrig, Zeit bis zur nächsten. `e.fuse`: so lange steht das Feuer noch.
  `e.leapX/leapZ/leapD` sind frei verwendbar (`leapD` beginnt mit 1); was sie bei wem heißen, steht in `entities.ts`.
- `this.bullet(e, winkel, tempo, lebensdauer, schaden)` schießt; danach `fired(g, e)` für Hülse und Zähler, dann der Ton.
- Kugeln fliegen 9 bis 12,5 schnell: schnell genug, um zu drohen, langsam genug zum Ausweichen. Wer mitzielt, tut es
  **träge** (0,05–0,07 je Kugel), damit Bewegung schützt.
- `fast` (Raserei) verkürzt Zeiten, `g.dead` beendet Angriffe, `level` = steht auf gleicher Höhe.
- Alle Zahlen als benannte Konstanten oben in seiner Datei, mit einem Satz, was sie bewirken.

## 8 Fallstricke

Jeder davon hat schon einmal Zeit gekostet:

- **Innen und außen vertauscht.** An hängenden Gliedern zeigt x zu seiner *Rechten* (y läuft das Glied hinab). Ein Streifen
  außen am Bein ist `s.nx * side < -0.74`, nicht `>`.
- **Im Boden versunken.** Der Zeichner kennt keinen Boden. Knöchel y = 4, liegender Körper `hip` y 5–6, bei der Rolle jedes Bild
  einzeln prüfen (seitlich, Richtung 2).
- **Liegende von vorn sind ein Klumpen.** Wer längs zur Blickrichtung fällt, ist kaum zu erkennen. Lieber zur Seite fallen lassen.
- **Waffen verschwinden vor der Brust.** Von vorn zeigt der Lauf auf den Betrachter. Hilft: weiter nach außen halten, helle
  Mündung, dunkler Stoff dahinter.
- **Zu viel Kleinkram im Gesicht** flimmert. Große, ruhige Flächen und *ein* Glanzpunkt lesen sich besser. In der kleinen Fassung
  prüfen (`--fern`).
- **Mündungsfeuer frisst die Figur.** Schnelle Waffen brauchen kleines Feuer (`flame.size` um 6 statt 9), einen matten Hof und
  schwächeres Licht (`draw/brood.ts`).
- **Eine Änderung in `figur.ts` ändert alle.** Neue Felder brauchen in `BASE` einen Wert, der nichts bewirkt. Was sich nicht
  mischen lässt (Schalter), in `between()` überspringen. Danach `npm run figur -- pruefen`: die anderen müssen „ok“ bleiben.
- **Zahl der Bilder ist verabredet.** `look()` rechnet mit 8 Schrittbildern, 6 Treffern, 6 Wachbildern.
- **Frisch Erschienene können nicht alles sofort:** `leapD` beginnt mit 1, `cool` mit einem Zufallswert. In Proben selbst setzen.
- **Kein Zufall in der Zeichnung:** für Muster `noise(x, y)` benutzen, sonst sieht jedes Bild anders aus und es kribbelt.

- **Das Licht der Arena bleicht aus.** Was auf dem Bogen kräftig aussieht, ist im Spiel hell und blass: Lampen und der Schein um
  den Spieler heben jede Stufe an. Die Rampe dunkler anlegen, als es auf dem Bogen schön ist (die hellste Stufe höchstens bei
  etwa 200 von 255), und im Film nachsehen – in der Gruft (violett), der Hölle (rot) und der Nebelklamm (blau).
- **Hände in den Hüften.** Zeigen die Ellbogen zur Seite (`el: [1, 0, 0]`) und die Hände sind nah am Leib, stemmt er von vorn die
  Arme in die Seiten. Wer greift oder angreift, braucht Ellbogen nach unten (`[0.5, -1, -0.3]`) und Hände weit vorn und außen.
- **Neue feste Bilder verschieben die alten.** Ein Geschoss oder Teilchen mit eigenem Sprite gehört in `main.ts` in einen der *hinteren*
  Sätze von `buildAtlas` (etwa zu `slagSprites()`), nicht in `buildSprites()`. Sonst rückt in der Textur alles weiter, und der
  Rauchtest meldet Bilder als verändert, an denen niemand etwas getan hat.
- **Der Zoo geht eigene Wege.** `parade()` spielt `CHAIN` über `STEPS` ab, `look()` rechnet manches selbst. Beides laufen lassen:
  Kampf im Film, dann der Zoo mit offener Konsole.
- **Betäubt heißt: zurück auf `S_CHASE`,** mitten im Angriff und ohne dass das Verhalten gefragt wird. Was ein Angriff offen
  lässt (`volley`, `act`), in `S_CHASE` aufräumen, sonst schießt er nach dem Aufwachen ins Leere.
- **Funken vor dem Gesicht blenden.** Zerplatzt ein Geschoss am Spieler, die Teilchen eine Armlänge davor entstehen lassen.
- **Tote verdecken den Boden.** Wer in Scharen kommt, muss kürzer liegen (`Body.end`), darf dem Spieler nicht vor die Füße rutschen
  (`push` nach dem Abstand) und direkt vor ihm durchscheinen (`drawBodies`). Einen ganzen Trupp filmen, nicht nur einen.
- **Zu nah ist zu groß.** Eine breite Figur füllt aus 0,9 Schritt das ganze Bild. Lieber die Krallen weiter reichen und sie bei 1,1
  stehen bleiben lassen. Wo die Reichweite feststeht (alte Gegner, siehe Abschnitt 10): Die Mitte des Leibs trägt dann das Bild –
  dort gehören die Einzelheiten hin (Schloss, Flicken, Narben), und das Ausholen muss man hören, denn die Waffe ist oben aus dem Bild.
- **`clip` schneidet Löcher, keine Bruchkanten.** Geprüft wird nur die vorderste Fläche eines Teils. Was dahinter liegt, fehlt mit, und
  man sieht hindurch. Etwas Zerbrochenes aus Stücken bauen: Der Grabstein des Kolosses besteht aus neun Säulen, jede verschieden hoch.
- **Großes Gerät braucht einen Platz im Tod.** Was in der Hand liegt, muss am Ende auch irgendwo liegen. Lange Waffen fallen sonst durch
  den Leib oder stecken im Boden. Für jeden Tod vorher festlegen, wo es landet, und das Aufschlagbild in `FALLS` eintragen (`stone`):
  Dann staubt und kracht es, wo es hinfällt.
- **Wer fliegt, hat keinen Boden unter sich.** Der Nullpunkt der Bilder ist dann die Schwebehöhe (`fly`), nicht das Pflaster. Im Leben
  muss alles über y = 0 bleiben, sonst rückt `put` das Bild zur Kamera hin. Gestorben wird aber vom Boden aus: Jeder Tod beginnt um
  `fly` · 64 Bildpunkte höher und fällt von dort (`HOVER` im Speier). Der Schritt folgt nicht dem Weg, sondern der Uhr, und `seit` darf
  16 Bilder haben: acht nach links geneigt, acht nach rechts.
- **Grau geht im Dunkeln unter.** Stein, Eisen und Knochen nehmen die Farbe der Arena an und verschwinden vor ihr. Wer aus der Ferne
  schießt, muss zu sehen sein: ein paar gezielte leuchtende Stellen (`emi`) und etwas eigenes Licht in `draw/brood.ts` (`tmpL`). Gestreute
  Leuchtpunkte wirken wie Konfetti, ein einziger gezackter Riss liest sich auf acht Schritt.
  Ein Mindestlicht und einen Saum um den Umriss bekommt jeder von selbst (`draw/kontrast.ts`): Eigenes Licht braucht nur, wem das nicht reicht.
- **Bruchstücke nach der Uhr.** Was zerbricht, braucht keine eigenen Haltungen: `toss()` (`figur.ts`, benutzt von Speier, Blähling, Irrlicht und Wicht) rechnet aus Ort, Schwung und Zeit, wo ein
  Stück gerade ist und wann es liegt. Flache Stücke nicht platt hinlegen, sonst sind sie aus Augenhöhe nur ein Strich.
- **Schatten vor der Glut leuchten nicht.** Wer große leuchtende Flächen hat (`emi`), braucht für das Dunkle darauf eine gewöhnliche Farbe.
  Ein fast schwarzes `emi` hellt das Spiel auf: Der Schädel im Bauch des Blählings wurde rosa, der erkaltete Topf lila. Und Zeichen auf der
  Figur müssen auch in der kleinen Fassung stimmen (`--fern`): Eine Hand neben einem halben Schädel las sich wie Buchstaben, ein großer
  Schädel in der Mitte ist überall ein Schädel.
- **Aufblitzen ist nicht immer ein Treffer.** `animate()` merkt an `e.flash`, dass einer getroffen ist. Manche Alten blinken im Ausholen (der Blähling):
  dort die Abfrage ausnehmen, sonst zuckt er bei jedem Blinken.
- **`look()` muss jeden Zustand aushalten,** auch den, den es für ihn nicht gibt. Der Blähling kennt kein `S_RECOVER`, aber das Szenario
  `zeichnen.mjs` stellt jeden in jeden Zustand – und eine fehlende Bewegung wirft einen Fehler mitten im Bild.
- **Wer aus der Nähe stirbt, stirbt durchscheinend.** Direkt vor dem Spieler ist ein Toter nur ein Raster. Der schönste Tod nützt nichts, wenn er
  nur dort vorkommt (der Blähling, der selbst zündet): die Mühe in die Tode stecken, die man auf Abstand sieht.
- **Eine Flamme in eigener Farbe** zeichnet man selbst: `Puppet.flame` ist immer orange und gehört den Waffen. Zwei Glieder (`limb`) mit
  leuchtenden Farben genügen. `Spot.f` sagt, wie genau eine Stelle zum Betrachter schaut. Danach gestuft, hat die Flamme von jeder Seite
  einen hellen Kern und einen dunkleren Saum (`wisp` im Irrlicht).
- **Fast Weißes verliert die Form.** Wachs, Kreide und Knochen im eigenen Schein (`tmpL`) laufen im Spiel zu einer weißen Fläche zusammen, auch
  wenn der Bogen gut aussieht. Die hellste Farbe der Rampe deutlich unter Weiß halten und das eigene Licht klein.
- **Wer in Scharen kommt, muss sich zurücknehmen.** Sechs auf einmal heißt: Tote nach wenigen Sekunden weg, kleiner Schatten, Lache nur, wo sie
  etwas erzählt, und ein Mindestabstand für Klänge (`CHATTER_GAP`). Was dem Spieler vor den Füßen zerspringt, verschwindet noch schneller.
  Deshalb auch ein ganzes Rudel filmen, nicht nur einen.
- **Im Szenario kommt Besuch.** `ruhe` hält neue Wellen auf, aber wer schon angekündigt ist, erscheint noch. Nicht alle zählen, sondern nur
  die eigene Art (`e.type`, `b.who.id`).
- **Vier Beine brauchen ein eigenes Skelett.** `bones()` stellt Leute auf zwei Beine. Der Häscher rechnet seine Gelenke selbst aus
  (`frame` in `art/haescher.ts`), benutzt aber dieselben Felder der `Pose`: Becken, Brust, Hals, Kopf hintereinander statt übereinander,
  die Hände sind Vorderpfoten. Ein Hinterlauf hat drei Glieder. Man setzt die Pfote, stellt den Mittelfuß mit seinem Winkel darauf und
  lässt `joint` das Knie zwischen Hüfte und Ferse suchen. Die Phasen der vier Beine machen den Gang: Schritt 0, ½, ¾, ¼, Trab über Kreuz, Galopp
  hinten zusammen und vorn zusammen.
- **Für die Tode hängen die Pfoten am Leib** (`fm = hm = 1`), und zwar vom ersten Bild an. Dann lässt sich ein Tier drehen, rollen und auf den
  Rücken werfen, und die Beine kommen mit. `between()` springt, wenn mitten im Film der Bezugsraum wechselt.
- **Streifen und Muster brauchen Breite.** Was nur einen Bildpunkt breit ist, räumt der Zeichner als Fussel weg. Zwei Punkte Streifen auf fünf
  Punkte Abstand bleiben stehen; Flecken darüber machen aus dem Muster Kopfsteinpflaster.
- **Wer springt, fliegt in zwei Teilen:** Das Spiel hebt das Bild an (`arc` in `bande.ts`), und die Haltung hebt es noch einmal. Zusammen gerät
  der Kopf leicht über den Bildrand. Fällt er mitten im Satz, beginnt der Tod auf dieser Höhe, nicht am Boden.
- **Ein Rudel braucht mehr als ein Gesicht.** Fünf gleiche nebeneinander sehen aus wie gestempelt. Wer kein „angeschlagen“ kennt, weil ihn
  der erste Treffer fällt, hat `Pose.worn` frei für eine zweite Wuchsform: Der Wicht bekommt sie beim Erscheinen aus seinem Keim (`bare` in
  `figureOf`), und sein Toter behält sie. Andere Farbe, anderer Umriss am Kopf, ein Auge weniger: Das genügt.
- **Kleine Gegner sieht man von oben.** Wer dem Spieler bis zum Knie reicht, zeigt ihm aus der Nähe nur den Scheitel. In `bereit`, `hoch` und
  `hieb` reckt er sich deshalb, legt den Kopf in den Nacken (`hr` um −27) und springt zum Zuschlagen hoch.
- **Leuchtendes neben den Augen sind mehr Augen.** Die Beeren des Wichts glommen erst und sahen im Dunkeln aus wie ein zweites Gesicht. Was leuchtet,
  liest das Auge als Augen: `emi` sparen, wenn der Blick zählt.
- **In den Boden hinein** geht es mit `clip`: nur zeichnen, was über y = 0 liegt (`above` im Wicht), und alles weglassen, was ohnehin
  versunken ist. Ein Wulst aus Erde ringsum verdeckt die Schnittkante.
- **Was brennt, brennt auch am Toten weiter.** Bleibt der Tod auf dem letzten Bild stehen, gefriert die Flamme mit. Deshalb hat ein Fall in
  `FALLS` das Feld `burn: [ab Bild, so viele Bilder, so viele Sekunden]`: So lange laufen diese Bilder im Kreis, danach erst geht es weiter
  (`stage()` in `bande.ts`), beim Feuerteufel mit dem Verlöschen.
- **Zwei Flammen nebeneinander sind Hasenohren.** Gleich lang, gleich weit auseinander, schon ist der Schrecken dahin. Eine groß und weit
  draußen (die Fackel), die anderen klein und krumm (die Hörner). Dasselbe gilt für einen Feuerball: zwei Zungen oben, und er ist ein Katzenkopf.
- **Ein glühender Saum ist eine Armbinde,** ein glühendes Knie ein Knieschoner. Glut gehört in Risse, die quer über die Form laufen, nicht an
  ihren Rand.
- **Feuer, das nah herankommt, braucht dunkle Farben.** Im Spiel legt sich der Schein darüber: Was auf dem Bogen richtig aussieht, ist auf
  zwei Schritt ein weißer Fleck. Der Feuerball hat eine eigene, dunklere Rampe (`BRIM`) und Schollen aus Kohle; erst dann sieht man, dass er
  sich dreht. Auch den Schein drumherum (`spark` o. Ä.) klein halten.
- **Ein Geschoss kann eine Bewegung der Figur sein.** `ball` ist eine Reihe des Feuerteufels mit acht Richtungen und `solo = 2` (nur der Ball,
  ohne den Werfer). So passt er zu dem, den er über dem Kopf hält, und von der Seite zieht er einen Schweif. `drawBall()` wählt das Bild.
- **Zu Asche zerfallen** heißt schrumpfen, nicht zerbrechen: Der Leib sinkt in sich zusammen, während ein Haufen um ihn wächst, der ihn am Ende
  ganz schluckt. Wer von heilen Gliedern auf Bruchstücke umschaltet, sieht einen Sprung.
- **Wer Abstand hält, sieht den Spieler an – aber mit dem Kopf, nicht mit dem Leib.** Der erste Feuerteufel drehte sich beim Ausweichen ganz zum
  Spieler. Das sah vernünftig aus und kostete ihn alles: 982 Bilder hatte er, und im Kampf sah man 52 davon, zu 95 % von vorn. Jetzt geht der
  Leib in Laufrichtung, und der Kopf dreht sich nach (`dance`, `flee`, ebenso der Häscher): `seit` und `flucht` haben acht Richtungen und je
  sechzehn Bilder, acht für „der Spieler steht links“ (`turns = 0`), acht für rechts. Achtung beim Vorzeichen: Im Spiel liegt links von ihm,
  was `angDiff(foe, yaw) < 0` hat. Verwechselt man es, dreht er den Kopf genau weg.
- **Nicht die gezeichneten Bilder zählen, sondern die gesehenen.** `npm run figur -- blick <typ>` lässt drei von ihnen kämpfen und sagt, aus welchen
  Richtungen man sie sieht, in welchen Bewegungen und wie viele verschiedene Bilder vorkommen. Wer nur auf den Spieler zurennt (Ghul), den
  sieht man eben von vorn; wer kreist, ausweicht oder wirft, sollte ein Drittel der Zeit Seite und Rücken zeigen.
- **Ein Richtungswechsel ist ein Auftritt.** Statt sich auf der Stelle umzudrehen, macht der Feuerteufel einen Drehsprung (`wirbel`): Die Bilder
  zeigen nur den Sprung, das Drehen besorgt `yaw` in `bande.ts` (`whirl`, `sweep`). So sieht man ihn mit sechs Bildern aus allen acht
  Richtungen. Er springt nur, wenn bis zum nächsten Angriff Zeit bleibt: Die Ankündigung geht vor.
- **Wer über dem Spieler fliegt, wird von unten gezeichnet.** Alle anderen sieht man von leicht oben (`TILT` = 13°). Eine Blutschwinge, so
  gezeichnet, klebt am Himmel wie ein Käfer auf der Nadel. `new Figur(…, tilt)` nimmt deshalb für jede Bewegung einen eigenen Blickwinkel:
  im Kreisen −17° (Bauch und Unterseite der Schwingen), im Sturz −5°, die Toten wieder 13°.
- **Flughaut ist ein eigener Körper:** `p.skin(a0, a1, b0, b1, bauch, bogen, rampe, opt)` spannt sie zwischen zwei Kanten auf, mit Wölbung
  und eingezogenem Saum, und beleuchtet sie so, dass Licht hindurchscheint. In der Textur ist `spot.x` der Weg vom Gelenk zum Saum, `spot.y`
  der quer dazu, `spot.z` die Seite, die man sieht: außen Leder, innen rot mit Adern. Löcher macht `clip`. Aus dünnen Platten gebaut, sieht
  ein Flügel aus wie ein Fächer aus Brettern.
- **Die Ankündigung ist das größte Bild.** Eine Fledermaus im Schrei muss man auf acht Schritt aus dem Augenwinkel erkennen: Flügel so weit
  auf wie nie sonst, und im Sturz danach so schmal wie nie sonst. Der Wechsel im Umriss warnt, nicht das Gesicht.
- **Aus der Luft fallen:** `air: [ab Bild, so viele Bilder]` in `FALLS` lässt diese Bilder kreisen, bis der Boden kommt, dann geht es bei `hit`
  weiter. Der Körper fällt dabei mit `vy` in `stir()`. Nullpunkt ist in allen Bildern eines solchen Todes der Boden; im Reigen hängt der Leib
  knapp darüber, damit beim Aufschlag nichts springt.
- **Liegt er wirklich?** Wer auf die Seite kippt, bei dem steht ein Flügel (Arm, Horn, Schwanz) senkrecht nach oben, bis er verschwindet. Auf
  den Rücken oder den Bauch drehen und das letzte Stück nachsinken lassen.
- **Felder am Gegner haben mehrere Bedeutungen.** `e.fuse` ist bei Schusswaffen das Mündungsfeuer und bei der Blutschwinge, um wie viel enger sie
  kreist. Sie flog deshalb mit einem goldenen Schein vor dem Gesicht herum. Für jede Abfrage in `draw/`, die nicht nach dem Typ fragt, in
  `entities.ts` nachsehen, was das Feld bei diesem Gegner heißt.
- **Zeichnen darf nichts am Spiel ändern.** Ob eine Explosion traf, stand erst in `e.struck`. Das Feld sagt aber beim Häscher und bei der
  Blutschwinge auch, ob sie schon gebissen haben. Was nur das Bild braucht, bekommt ein eigenes Feld (`blown`).
- **Wer in Stücke fällt, braucht für jedes Stück zwei Plätze.** Beim Wiedergänger hat jedes Teil (Helm, Schild, Brustkorb, Schenkel …) einen
  Platz am Leib, den `bones()` ausrechnet, und einen im Haufen, der in einer Tabelle steht (`HEAP`). `tumble()` führt es auf einer Wurfbahn vom
  einen zum anderen: vorwärts ist das der Zerfall, rückwärts das Aufstehen. So passen erstes und letztes Bild von selbst an das, was davor und
  danach kommt, und der Haufen ist in allen Bewegungen derselbe.
- **Ein zweites Leben muss man auf zehn Schritt erkennen.** „Etwas ramponiert“ sieht im Kampf niemand. Der Kopf gehört in die Hand, die
  Flamme in den Hals, und was fehlt, bleibt sichtbar am Boden liegen: ein anderer Umriss, nicht nur andere Farben.
- **Kein Bein, das von selbst steht:** Bleibt ein Toter knien wie eine Statue, dürfen sich Hals und Schild nicht mehr mitdrehen, wenn der Helm
  davonrollt. Alles, was danach noch von `nr` oder `cr` abhängt, festhalten.
- **Eine Klinge verschwindet, wenn man genau auf die Schneide sieht.** `clip` auf einem dünnen Kasten nimmt auch die schmalen Seiten weg.
  Scharten nur aus der breiten Seite schneiden, oder die Klinge aus mehreren kurzen Kästen bauen.
- **Tuch aus Gliedern sieht aus wie Würste.** Umhang und Wappenrock sind Flicken aus `skin` (`drape()`, `weave()`), die an der Schulter hängen
  und dem Wind folgen. Was der Wind durch den Leib blasen würde, vorher abziehen.
- **Ausgeliehene Felder haben Vorgaben.** Wer ein Feld der `Pose` für etwas anderes benutzt (beim Wiedergänger ist `lp` der Schwung des Kopfes in
  der Hand), bekommt überall dort, wo er es weglässt, den Wert aus `BASE`. Beim Toten stand der Kopf deshalb waagerecht ab. In `LIMP`-artigen
  Grundhaltungen ausdrücklich auf null setzen.
- **Blanke Knochen und blankes Eisen laufen aus der Nähe ins Weiße.** Der Spieler trägt eine Lampe, und wer selbst noch leuchtet, bekommt beides
  ab. In `draw/brood.ts` nimmt der Wiedergänger deshalb sein Licht zurück, je dichter er vor einem steht (`far`, `dim`). Auf dem Bogen sieht man
  das nicht, nur im Film, wenn er direkt vor der Kamera steht.
- **Wer etwas ersetzt, filmt das Alte daneben.** Der neue Wiedergänger war auf dem Bogen viel schöner als der alte und im Spiel auf acht Schritt
  schlechter zu sehen: Rost auf dunklem Pflaster. Und das grüne Zucken, das vor dem Aufstehen warnt, verschwand, wenn der Helm wegschaute. Erst
  dieselbe Szene nebeneinander zeigte es. Was der Spieler zum Spielen braucht (sehe ich ihn, sehe ich die Warnung), muss mindestens so gut sein wie vorher.
- **Wer nur heranläuft, darf trotzdem tänzeln.** Der Weg gehört dem Verhalten, die Haltung dem Bild: Kurz vor dem Spieler wendet sich der
  Wiedergänger um gut 60° zur Seite und geht über Kreuz weiter geradeaus auf ihn zu, und wenn Platz ist, wirbelt er einmal herum. Das brachte
  ihn im `blick` von 66 auf rund 200 verschiedene Bilder und von 98 % auf 60 % „vorn“, ohne dass er einen Schritt anders geht.
- **Seitlich heißt seitlich.** Wer sich um 60° wegdreht, zählt noch als „halb vorn“, und auf acht Schritt sieht man den Unterschied kaum. Der
  Schinder wendet sich um knapp 80° ab (`ABEAM`) und sieht über die Schulter: Das machte aus 0 % „Seite“ im `blick` 24 %. Kopf und Augen müssen dabei
  beim Spieler bleiben, sonst wirkt er geistesabwesend.
- **Was an einer Leine hängt, fängt an der gezeichneten Hand an.** Die Kette des Schinders begann erst an einem festen Punkt neben ihm. Sobald er
  sich drehte, hing sie in der Luft. `chainHand()` fragt deshalb nach dem Bild, das gerade zu sehen ist, und rechnet dessen `p.muzzle` in die
  Welt um. Solange der Haken unterwegs ist, darf er in den Bildern nicht noch einmal vorkommen (`stowed: 1`).
- **Was am Auge vorbeifliegt, füllt das Bild.** Ein Kettenglied eine Handbreit vor der Kamera ist so groß wie der ganze Schirm. Was dichter als
  `CHAIN_NEAR` ist, wird nicht gezeichnet; dass man getroffen ist, sagen Schrift, Ton und Ruck.
- **Rot auf Rot ist ein Klumpen.** Fleisch, Blut und Leder lagen beim Schinder erst alle im selben Ton. Getrennt hat sie dreierlei: das Fleisch
  dunkler, helle Sehnen und Fettstreifen darauf und eine Schürze, die von unten noch etwas Licht bekommt. Blut sparsam: Es zählt nur, wo daneben keines ist.
- **Was nach hinten schwingt, sieht man von vorn nicht.** Die Glocke des Glöckners schwang im Ausholen erst vom Spieler weg und verschwand hinter dem
  Giebel. Jetzt steigt sie ihm entgegen und zeigt ihren glühenden Mund. Die Ankündigung muss auf den Spieler zeigen, denn er steht beim Ausholen immer davor.
- **Ringe sind von der Seite Striche.** Schallwellen als liegende Reifen sahen aus wie Draht um den Kopf. Mit `rim` stehen sie als Bögen neben der Glocke.
- **Hohles tastet man nicht Schritt für Schritt ab.** Die erste Glocke suchte jeden Bildpunkt mit kleinen Schritten und kostete allein 4,4 ms je Bild. Als Kette
  von Kegelstümpfen ausgerechnet sind es 0,9 ms, bei gleichem Bild.
- **Trümmer fallen schneller, als man denkt.** Ein Tod hat gut ein Dutzend Bilder. Mit echter Schwerkraft hing das Dach des Glöckners noch in der Luft, als er
  schon lag. In `wreck()` läuft die Zeit deshalb bis zu 1,9-mal so schnell.
- **Wer Abstand hält, läuft dorthin, wohin er läuft.** Der Glöckner umkreist den Spieler und weicht ihm aus. Dreht man den Leib in Laufrichtung und nur den Kopf
  zum Spieler (`seit`, `flucht`, dazu `turns` für die Seite), sieht man ihn im `blick` nur noch zu einem Drittel von vorn, ohne dass sich an seinem Weg etwas ändert.
- **Geduckt heißt kleiner.** Ein Riese mit krummem Rücken maß im Spiel nur zwei Drittel seiner Körperhöhe (`h` in `ENEMIES`) und wirkte neben seinem
  Vorgänger wie dessen kleiner Bruder. Höhe im Lauf messen (`sketch(…).ay / 64`), nicht aufrecht, und `K` danach wählen: gut drei Viertel
  von `h` sollten es sein. Mit `K` wachsen auch die Schrittlängen in `stride`. Was über 140 Punkte hoch reicht (ein Beil über dem Kopf), schneidet die
  Leinwand in `puppe.ts` ab (`UP`).
- **Haar aus Gliedern sieht aus wie Tentakel.** Einzelne Strähnen, jede für sich gezeichnet, bekommen jede ihren eigenen Umriss. Beim Klageweib sind es
  Bahnen (`drift` rechnet eine, `weave` spannt Flicken dazwischen), alle in *einer* Gruppe, die erst an den Enden ausfransen. Lose Haare nur wenige und kurz,
  sonst sind es Drähte.
- **Haar und Stoff haben ein Ziel.** `lp` sagt, wohin es sie zieht: beim Luftholen zum Mund hin, beim Schrei nach hinten, beim Treiben hinterher. Damit erzählt
  der Umriss, was sie tut, noch ehe man das Gesicht sieht. Am Boden muss der Zug kräftig nach unten gehen, sonst steht einer Toten das Haar zu Berge.
- **Hunderte Flicken kosten Zeit.** Hemd, Schleier und Haar aus `skin` brauchen 6,2 ms je Bild. Der kürzere Weg für ebene Stücke (`cloth`) macht daraus 2,9 ms.
  Er ist mit Absicht ein eigener Aufruf: Von selbst angewandt, änderte er einzelne Bildpunkte an der Blutschwinge.
- **Wer den Kopf senkt, verbirgt die Warnung.** Zum zweiten Luftholen krümmte sich das Klageweib erst mit dem Gesicht nach unten. Schleier und Haar lagen über dem
  Mund, und das Leuchten sah niemand. Jetzt schaut sie dabei von unten herauf,
  und der Schein aus dem Mund fällt aufs Haar ringsum (`shine`). Ebenso der Leib: Im Ausholen steht sie dem Spieler gerade gegenüber, die Drehung
  kommt erst mit dem Schrei.
- **Was leuchtet, leuchtet durch den Kopf.** Tropfen (`drops`) malt der Zeichner über alles. Tränen vor dem Gesicht sah man deshalb auch von hinten. `hide: true`
  lässt sie hinter dem verschwinden, was vor ihnen liegt.
- **Trümmer, die weit hinten liegen, hängen in der Luft.** Man sieht die Figuren von leicht oben, und das Bild steht senkrecht in der Welt: Was zwei Schritt hinter
  dem Fußpunkt liegt, rutscht auf Kopfhöhe. Bruchstücke dürfen schnell losfliegen, aber nicht weit kommen (`flutter` im Klageweib: höchstens 24 Punkte). Und jedes
  muss vor dem letzten Bild gelandet sein, denn das bleibt stehen.
- **Ein helles Tuch mit dunklem Rand ist ein Auge.** Das Taschentuch vor dem Mund sah aus der Ferne aus wie ein starrender Zyklop. Größer, mit dünnerem Rand und
  Zipfeln, ist es ein Tuch.
- **Wer keine Glieder hat, braucht kein Skelett, sondern einen Weg.** Der Basilisk ist eine Kurve durch 26 Orte vom Schwanz zum Nacken (`way`). `frame()` macht
  daraus 55 Wirbel und trägt den Rücken von einem zum nächsten weiter, damit sich der Leib nicht verdreht. Weil jede Haltung gleich viele Orte hat, lässt sich
  zwischen zwei beliebigen überblenden (`tween`): So zieht er sich aus dem Gleiten in seine Windungen zusammen (`gather`), ohne zu springen.
- **Liegt etwas auf sich selbst, braucht es Kanten.** Alle sieben Wirbel wechselt die Gruppe (`group`). Sonst verschmelzen zwei Windungen, die übereinanderliegen, zu
  einer Wurst.
- **Schlängeln sieht man von der Seite nicht.** Die Bögen gehen in die Tiefe, und im Profil stand der Leib still. Hebt er sich in jedem Bogen um ein paar Punkte
  vom Boden, läuft die Welle auch dort durch.
- **Was der Spieler beim Ausholen sieht, ist die Vorderseite.** Die gezeichneten Augen auf dem Nackenschild sitzen hinten. Beim Starren steht er dem Spieler aber
  gegenüber, und der Schild war von vorn nur ein dunkles Tuch. Jetzt scheint das Glühen durch.
- **Fliegt etwas davon, rechne nach, wann es landet.** Das Eisenband hing im letzten Bild noch in der Luft und blieb dort stehen: Nach `toss()` lag es gut neun
  Bilder nach dem Abplatzen am Boden, das letzte Bild war aber das achte. Auf dem Bogen fiel es nicht auf, erst im Film. Fallzeit:
  `(v + √(v² + 2·g·h)) / g` mit `g` = 2,5, `v` nach oben und `h` bis zum Boden.
- **Einen Kopf darf man in seinem eigenen Maß entwerfen.** Er war zu klein, als alles andere schon stimmte. Statt jede Zahl zu ändern, wird er für sich gezeichnet und
  vergrößert angehängt (`adopt()` in `puppe.ts`).
- **Ein Muster auf weitem Tuch misst man im Raum, nicht im Stoff.** Der Mond im Mantel des Albs war erst an Bahn und Stück des Tuchs festgemacht, und jede Falte
  zog ihn in die Länge. Jetzt fragt `drape`, wie weit der Bildpunkt im Raum von der Mitte des Mondes liegt, und er bleibt rund.
- **Ein liegendes Tuch darf keine Ecken haben.** Der Mantel am Boden sah aus wie ein Teppich, zusammengelegt wie eine Kiste. Mit runden Ecken und einem
  ausgefransten Saum ist er wieder ein Mantel.
- **Grinsen und Sterne dürfen nicht weiß sein.** Was mit `emi()` leuchtet, bekommt im Spiel noch einen Hof. Reinweiße Zähne waren aus der Nähe ein heller
  Klecks. Zwei Stufen dunkler sieht man jeden einzelnen, und auf dem Bogen fehlt nichts.
- **Was sich in nichts auflöst, lässt Krümel liegen.** Schrumpft man ein Glied auf null, malt der Zeichner immer noch einen Punkt und eine Kontur darum. `clear(weg)`
  in `puppe.ts` wirft alles weg, was an einem verschwundenen Ort hängt, und behält den Rest.
- **Wer sich versteckt, darf durch das neue Bild nicht besser zu sehen sein und nicht schlechter.** Beim Alb hängt die halbe Kampfregel daran. Also verschleiert filmen,
  einmal mit dem alten Bild, einmal mit dem neuen, einmal ohne ihn, und zählen, wie weit das Bild vom leeren abweicht: nah, mittel, fern und in einer hellen
  und einer dunklen Arena.
- **Wer geradewegs auf den Spieler zukommt, zeigt nur seine Vorderseite.** `blick` meldete beim Alb erst 71 % von vorn. Seit er mal die eine, mal die andere
  Schulter vorschiebt und sich nach dem Hieb abwendet, sind es 41 %. Am Weg ändert das nichts: Gedreht wird nur das Bild.
- **Was er schon verloren hat, verliert er im Tod nicht noch einmal.** Der Alb starb ohne Mütze, und trotzdem flog eine davon. Jeden Tod auch mit `--angeschlagen` ansehen.
- **Kein Gegner darf sich darauf verlassen, dass nur er etwas hat.** Einen Schleier trägt im Spiel nur der Alb, im Szenario `zeichnen.mjs` aber jeder. Dort suchte das Spiel bei
  Monstern mit festen Bildern nach einer Figur, die es nicht gibt, und stürzte ab. Nach jedem Umbau an `draw/brood.ts` also auch die Schaukästen laufen lassen.
- **Im Zoo muss man ihn sehen.** Zwanzig Albe standen vorbildlich da, und keiner war zu erkennen: Der Schleier galt auch dort.
- **Ein Muster braucht große Felder.** Die Rauten des Schemens waren erst so klein, dass aus dem Harlekin ein Mann in Tarnkleidung wurde. Ob ein
  Muster trägt, sieht man nur mit `--fern`; auf dem Rock ist jetzt jede Raute zwei Bahnen breit.
- **Ein Ring mit einem Licht in der Mitte ist ein Auge.** Das Loch hinter der Maske sah einen an, egal wie man die Farben drehte. Erst als es bis an den Rand schwarz
  war und nur der Rand leuchtete, wie bei einer Sonnenfinsternis, war es ein Loch.
- **Auf Armlänge sieht man keinen Kopf.** Wer größer ist als der Spieler und erst auf einen Schritt zugreift, dessen Gesicht liegt über dem Bildrand, und mit ihm die
  Warnung. Der Schemen beugt sich beim Ausholen aus der Hüfte herab (`stoop`), und der Kopf bleibt aufrecht. Den Angriff also immer auf die Entfernung filmen, auf
  die er wirklich kommt (`reach`), nicht nur auf die, auf der man ihn schön sieht.
- **Zusammengefallener Stoff ist kein platter Stoff.** Staucht man das Kostüm auf den Boden, bleibt von der Seite ein Strich. Was liegen bleibt, wird eigens gezeichnet:
  ein Haufen (`heap`), hoch genug, dass man ihn auch von der Seite erkennt.
- **Wer durch Wände geht, stirbt auch darin.** Dann läge er in der Mauer, und keiner sähe ihn. `fall()` schiebt ihn zum Spieler hin heraus, bis er im Freien liegt.
- **Hat der Alte geleuchtet, muss es der Neue auch.** Der alte Schemen hatte einen gleißenden Rand, den man quer durch jede Arena sah. Der Harlekin war schöner und ging in der
  Klamm auf sieben Schritt fast unter. `Puppet.rim` färbt die Außenkontur; mit `emi()` wird ein leuchtender Saum daraus. Weit weniger als halb so hell anfangen, wie man
  ihn haben will: Was nah vor einem leuchtet, wird im Spiel gut doppelt so hell. Und jeden Ersatz in der dunkelsten Arena neben dem Alten filmen.
- **Drei Spieluhren sind Lärm.** Alle Schemen tanzen und spielen nach derselben Uhr (`g.time`), und jeder Schlag erklingt nur einmal (`chimed`), so laut wie der nächste
  von ihnen. So darf ein Klang auch dann leise mitlaufen, wenn viele da sind.
- **Leuchtfarben halb so hell.** Die Galle der Unke war auf dem Bogen eine schöne Kugel mit Licht und Schatten und im Spiel eine türkise Scheibe: Was mit `emi()` gemalt ist,
  wird dort gut doppelt so hell und läuft in die Sättigung. Alle Stufen halbieren, bis auf dem Bogen auch die hellste noch nach etwas aussieht; dann bleibt das Gesicht
  darin zu sehen.
- **Was gebogen wird, muss alles mit.** `Puppet.warp` biegt Ellipsoide und Glieder, aber keine gedrehten Körper (`lathe`): Die Krone blieb in der Luft stehen, als der Kopf
  platt wurde. Solche Teile erst nach dem Biegen zeichnen, an der Stelle, an die `warp` sie geschoben hätte.
- **Ein offenes Maul sieht nach innen.** Legt sie den Kopf in den Nacken, liegt hinter dem Rachen ihr eigener Bauch und schaut heraus. Den Leib im Bereich des Mauls
  wegschneiden (`free` in `unke.ts`).
- **Ein Angriff darf dem Spieler den Rücken zeigen,** wenn der Rücken etwas zu sagen hat. Wer flieht und dann erst wenden muss, um zu warnen, warnt zu spät; bei der Unke
  glühen die Waben sofort, und zugleich kommen die Bilder von hinten endlich vor.
- **Große brauchen eine große Leinwand – und nur sie.** Mit `p.big = true` zeichnet `Puppet` auf 320 × 284 statt 224 × 184 Punkten. Die Leinwand für alle zu
  vergrößern, änderte auch die Bilder der anderen: Was bei denen bisher am Rand abgeschnitten war, tauchte plötzlich auf. Dazu `p.coarse` für dicke Glieder in
  weiteren Schritten (spart etwa ein Zehntel der Zeit), und `p.floor` für alles, was in der Erde steckt.
- **Neun Gestalten sind vierzehntausend Bilder.** `pruefen` und `liste` nehmen bei mehr als vier Gestalten von jeder Haltung nur eine, reihum eine andere. Ansehen muss
  man trotzdem alle neun, in derselben Haltung nebeneinander.
- **Was fliegt, wird in Punkten je Bild gerechnet.** `toss` nimmt die Geschwindigkeit so, wie sie ist, ohne Maßstab der Figur. Wer dort noch einmal mit `K` malnimmt,
  schießt alles aus dem Bild.
- **Rund und einfarbig ist ein Luftballon.** Der Bauch, die Knie und die Stümpfe des gesprengten Fürsten waren saubere Kugeln in Rot und Violett, und die Explosion sah aus wie ein
  Kindergeburtstag. Fleisch ist fleckig (`raw`), der Rand gerissen, Knochen stehen heraus, und etwas hängt. Dasselbe beim Gesicht, das ihn verschluckt hat:
  Erst seit hinten Fetzen dranhängen, ist es kein Ball mehr.
- **Hohle Schalen schneidet `clip`.** `warp` hält Ellipsoide rund; ein Gesicht ohne Hinterkopf entsteht, wenn man die hintere Hälfte wegschneidet und die Rückseite innen eigens ausmalt.
- **Auch die letzte Stelle hinter dem Komma zählt.** `Math.sqrt(x*x + …)` statt `Math.hypot` im gemeinsamen Zeichner, und fünf fremde Figuren hatten an einzelnen Punkten eine andere Farbe.
  Nach jedem Griff in `puppe.ts` oder `figur.ts` also `pruefen` für alle.
- **Ein Geschoss hat die Farbe dessen, der es wirft.** Türkise Flüche warfen violettes Licht an die Hauswand, weil Schein, Funken und Aufprall ihre Farben noch aus der alten Tabelle nahmen.
  Bei den Fürsten kommt jetzt alles aus `SHINE`. Und das Gesicht darin nur so hell malen, dass man es im Spiel noch sieht: Reif brauchte eine Stufe weniger als Glut.
- **Die Arme gehören zum Gang.** Beide Pranken nach vorn gestreckt, und der Teufel wurde zum Schlafwandler. Eine lockt, eine hängt und schwingt mit: Jetzt schleicht er.
- **Zwei Drehungen, eine Richtung.** Erst kreist der Haken über dem Kopf, dann dreht sich der ganze Kerl. Läuft das eine links- und das andere
  rechtsherum, ist der Schwung weg, obwohl jedes Bild für sich stimmt. Nebeneinander im Film ansehen.

- **Wer nachlenkt, darf den Vorhalt nicht verderben.** Die Freikugel zielte dorthin, wo der Spieler ankäme, und bog dann im Flug dorthin, wo er gerade war. Das zog sie von ihrem
  eigenen Ziel weg: Wer einfach geradeaus weiterlief, den traf eine von 24. Auch beim Nachlenken zählt, wo er sein wird. Solche Quoten im Szenario messen (`salven` in
  `marodeur.mjs`): stehen bleiben, geradeaus laufen, nach der Warnung einen Haken schlagen.
- **Wer zusticht, soll nicht im Spieler stehen bleiben.** Aus einem halben Schritt sieht man von einem Kniehohen nur den Helm. Der Satz endet jetzt am Spieler, und danach purzelt
  der Teufel wieder weg: So sieht man ihn, und man kann ihn treffen.
- **Rauch, der auf den Betrachter zufliegt, ist eine Handvoll großer Quadrate am Himmel.** Pulverdampf fast stehen lassen (unter einem halben Schritt je Sekunde), dann ist er eine Wolke und
  verdeckt den Schützen.
- **Bild und Regel brauchen dieselbe Uhr.** Die Flasche zerbricht im Sterben, und 0,42 Sekunden nach dem Schuss springen die beiden heraus. Also in jedem Tod nachsehen, in welchem
  Bild sie platzt, und danach die Bilder je Sekunde wählen (`stone` in `FALLS`), nicht umgekehrt.
- **Wer fliegend erscheint, darf nicht erscheinen.** In `S_SPAWN` rührt sich keiner von der Stelle. Was aus einem anderen herausspringt, beginnt gleich in `S_LEAP`.
- **Zahlen aus `ai/` in einer Tabelle von `draw/`.** Die Dateien laden sich gegenseitig, und beim Start ist die Zahl noch nicht da („Cannot access … before initialization“). In eine
  Funktion packen, dann wird erst beim Aufruf nachgesehen.
- **Was abreißt, ist schon gezeichnet.** Ein Arm, ein Helm, eine halbe Muskete, die davonfliegen: mit denselben Funktionen auf eine eigene Puppe zeichnen und mit `carry` (`puppe.ts`) starr gedreht
  dorthin tragen, wo sie gerade sind. Dann passt das Stück genau zu dem, der es verloren hat.
- **Leuchtende Augen sind auf zehn Schritt ein einziger Bildpunkt,** und den rundet die kleine Fassung weg. `Puppet.drops` mit `far: true` setzt ihn dort nachträglich, in seiner Farbe
  (`col`), und nur, wenn die Stelle zu sehen ist (`hide`). Reicht das nicht, kommt im Spiel ein Schein dazu, der mit der Entfernung *nicht* mitschrumpft (`eyes` in `draw/gerippe.ts`).
- **Wo ein Licht an der Figur sitzt, weiß nur das Bild.** `Puppet.glow` nimmt Punkte in 3D auf, `Frame.glow` nennt sie in Bildpunkten; was verdeckt ist, fehlt. Aus der Pose im Spiel nachrechnen
  geht schief. Und `put()` rückt Bilder, die unter den Fußpunkt reichen, zur Kamera: Wer etwas daraufsetzt, nimmt dieselbe Rechnung (`standing` in `bande.ts`), sonst schwebt der Schein neben dem Kopf.
- **Roter Schein auf hellem Knochen wird weiß.** Er addiert sich. Der Hof, der die Augen von weitem sichtbar macht, machte aus der Nähe den ganzen Schädel zur Glühbirne. Nah dran also fast nichts,
  erst ab fünf Schritt voll.
- **Splitter in Leibfarbe sieht man vor dem Leib nicht.** Knochensplitter vor Knochen: nichts zu sehen. Weiter hinaus werfen, heller machen als alles am Leib, und den Treffer auch an der Haltung zeigen.
- **Dauerfeuer trifft höchstens alle 0,35 Sekunden** (`iframes` nach jedem Treffer). Zehn Kugeln in 0,85 Sekunden sind also zwei bis drei Treffer. Schaden je Kugel danach wählen, nicht nach der Zahl der Kugeln.
- **Ein Feuerstoß ist nur fair, wenn man weiß, wohin.** Zielt er auf den Spieler und streut, trifft er alle gleich. Setzt er *hinter* einem Laufenden an und wandert träge nach, belohnt er, was man ohnehin tun
  soll: weiterlaufen. Das Szenario misst alle vier Fälle (`gerippe.mjs`): stehen, laufen, zu spät loslaufen, umkehren.
- **Fotos aus Szenarien zeigen den Titel.** Ohne `&bot` oder `&zoo` steht das Spiel im Titelbild, und das liegt über jedem Foto; geprüft wird trotzdem alles, was dahinter gezeichnet wird. Wer die
  Fotos auch ansehen will, nimmt `?arena=gruft&zoo=leer&nohud`: leere Bühne, keine Anzeige.
- **Was die KI herunterzählt, bleibt stehen, sobald einer benommen ist.** Dann ruft `brood.ts` seine Methode nicht mehr. Traf es das Gerippe mitten im Schuss, brannte das Mündungsfeuer weiter, bis es wieder zu
  sich kam. Alles, was nur in einem Zustand gilt, beim Zeichnen auch an den Zustand binden (`e.state === S_RECOVER`).
- **Wer ausweicht, braucht eine Zeit, in der er es nicht kann,** und die muss man sehen. Das Gerippe rollt höchstens jedes zweite Mal. Sonst steht es da, und der Lauf raucht.
- **Rippen sind Körper, kein Muster.** Mit `clip` in einen Rumpf geschnittene Lücken gaben einen Mann im Skelettkostüm: `clip` prüft nur den ersten Treffer, und die Lücken waren anderthalb
  Punkte hoch. Jetzt ist jede Rippe ein eigener Bogen aus ein paar `limb`, vier je Seite statt acht, alle fünf Bildpunkte eine. Dahinter steckt ein fast schwarzer Kern mit aufgemaltem Rückgrat. Erst der macht
  den Käfig leer: Ohne ihn sieht man durch die Lücken die Arena, und der Brustkorb zerfällt.
- **`t.nx`, `t.ny`, `t.nz` gelten im Raum des Teils, nicht in der Welt.** „Oben hell“ an einer schrägen Rippe gab mal oben, mal vorn, mal gar kein Licht. Die Richtung vorher in den Raum des Teils
  umrechnen (`upOn` in `gerippe.ts`).
- **Knochen brauchen zwei Helligkeiten und einen Grat, kein Rauschen.** Fein gestuftes Licht und zufällige Flecken auf vier Punkten Breite sehen gesprenkelt aus. Licht auf wenige Stufen runden (`carve`,
  `halve`), eine helle Kante stehen lassen, Risse nur an dicke Knochen und die Gelenke deutlich dicker als den Schaft.
- **Ein `limb` hat runde Enden.** Ein Trichter aus einem `limb` deckte das Loch der Mündung mit seiner eigenen Kugel zu. Was vorn offen sein soll, aus kurzen `tube` stapeln.
- **Von vorn zählt an der Mündung nur ein Ring um ein Loch.** Zacken, Rost und Glut auf zehn Bildpunkten zerfielen zu Krümeln. Ein geschlossener heller Rand, innen schwarz, außen höchstens drei Scharten:
  Das liest man noch in der kleinen Fassung.
- **Was hängt, dreht sich zum Betrachter.** Patronen, die längs zur Waffe hingen, waren von vorn goldene Punkte. Der Gurt dreht sich jetzt auf den ersten drei Gliedern quer. Und Fetzen aus `limb` sind Würste: flach
  aus `cloth` schneiden und so weit nach vorn setzen, dass sie *vor* den Rippen hängen.
- **Der Hals reicht nicht um den ganzen Leib.** In `seit` blickt der Kopf gut 90° zur Seite. Wich das Gerippe schräg zurück, stand sein Leib 145° vom Spieler weg, und es sah an ihm vorbei, obwohl die Bilder stimmten.
  Den Leib beim Laufen höchstens so weit wegdrehen, wie der Kopf nachkommt (`TWIST` in `draw/gerippe.ts`). Dass die Füße dabei etwas schräg aufsetzen, sieht man nicht.
- **`wache` hat genau sechs Bilder,** darauf besteht `figur -- pruefen`. Was einer zwischendurch tut (klappern, an der Waffe nesteln), ist eine eigene Bewegung (`ruf`).
- **Immer neben zwei anderen ansehen, im selben Maßstab und auf einer Linie.** Allein auf dem Bogen sah die erste Fassung ordentlich aus. Neben Wiedergänger und Marodeur sah man sofort, dass sie nur halb so viel
  Fläche hatte.
- **Feiner heißt genauer, nicht mehr.** Beim feinen Ghul standen in der ersten Runde plötzlich Blut an den Zehen, Flecken auf den Binden und Fäden bis zum Knie. Das war ein anderer
  Ghul. Was die feine Fassung zeigt, muss in der groben schon da sein, nur ungenauer. Ansehen lässt sich das nur nebeneinander: grob in Zoom 4, fein in Zoom 2.
- **Feine Zeichnung braucht Schatten, kein Licht.** Aus der Nähe steht er im Schein des Spielers, die hellen Stufen laufen zusammen, und Glanzlichter verschwinden darin. Tiefe
  kommt aus den Furchen: die Fläche etwas dunkler anlegen (`s.l * 0.93`), die Furche kräftig absetzen (−0,3 bis −0,45) und im Spiel nachsehen, nicht auf dem Bogen.
- **Zähne brauchen Lücken.** Einzelne Körper in einer Gruppe bekommen keine Kante gegeneinander und werden ein Block. Zwischen zwei Zähnen muss mindestens ein Punkt Zahnfleisch zu sehen sein.
- **Furchen machen dunkel.** Jede Runzel nimmt Licht weg: Die erste feine Fassung des Wichts war am Holz 10 % und am Laub 16 % dunkler als die grobe, ohne dass es auf dem Bogen
  auffiel. Mittlere Helligkeit beider Fassungen ausrechnen (ohne Kontur und Leuchtendes) und die Grundhelligkeit der Fläche so weit anheben, bis sie gleich sind.
- **Kugeln haben auch eine Seite.** Die Ringe am Rand des Auges lagen von vorn richtig und füllten von schräg die ganze dunkle Höhle. Was nach dem Abstand in x und y gezeichnet
  ist, auch in Richtung 0 und 2 einer Bewegung mit acht Richtungen ansehen.
- **Ein Strahl, der den Spieler trifft, endet vor seinem Auge.** Der Laser des Söldners ging bis in die Kamera: Auf dem letzten Schritt füllte er für ein Bild den halben Schirm mit Weiß. Auf Standbildern fällt
  das kaum je auf, im Film sofort. Darum hört das sichtbare Ende einen Schritt früher auf (`VORM_AUGE` in `match/waffen.ts`). Dasselbe gilt für Blitze am Ort des Spielers.
- **Viele von derselben Art, jeder in seiner Farbe:** nicht je Farbe eine Gestalt zeichnen. Was die Farbe trägt, steht in der Schlüsselfarbe im Bild, und der Shader setzt sie ein (negativer Farbton, `colorOf` in
  `draw/soeldner.ts`). Der siebte Söldner kostet so kein Bild mehr als der erste.

## 9 Fertig?

- [ ] **Qualitätsregeln** (`.claude/rules/gegner-qualitaet.md`) Punkt für Punkt durchgegangen, Vergleichsbild neben zwei fertigen Gegnern gemacht. Was er nicht
      erfüllt, steht mit Grund im Bericht
- [ ] `bogen` ringsum angesehen: Rücken, Seiten und kleine Fassung (und die feine, wenn er eine hat) stimmen, nichts steckt im Boden
- [ ] `gif` angesehen: Schritt läuft rund, Schläge haben Wucht, jeder Tod ist lesbar
- [ ] `szene <typ> kampf`, `treffer`, `tod` ohne Fehlermeldung, Füße rutschen nicht
- [ ] `npm run figur -- pruefen`: neue Figur vollständig und eingebaut, **alle anderen ok**; dann `pruefen --update`
- [ ] `npm run build`
- [ ] `npm run smoke`: erst alles einbauen, *ohne* ihn in `rules/rules.ts` und `SQUADS` einzutragen. Dann muss der ganze Rauchtest „ok“
      sein. Danach eintragen; abweichen dürfen nur noch `sim-*` und `bild-*`. Diese mit `npm run smoke -- --update <Fälle>` neu festhalten
- [ ] `npm run figur -- blick <typ>`: Kommt im Kampf auch vor, was gezeichnet ist?
- [ ] Szenario in `scripts/szenarien/` (Muster: `rippenmaul.mjs`, `ghul.mjs`, `koloss.mjs`, `speier.mjs`, `blaehling.mjs`, `irrlicht.mjs`, `haescher-bild.mjs`, `wicht.mjs`, `feuerteufel-bild.mjs`, `blutschwinge-bild.mjs`, `wiedergaenger-bild.mjs`, `schinder-bild.mjs`, `gloeckner-bild.mjs`, `klageweib-bild.mjs`, `basilisk-bild.mjs`, `alb-bild.mjs`, `schemen-bild.mjs`, `unke-bild.mjs`, `fuerst-bild.mjs`, `marodeur.mjs`, `marodeur-bild.mjs`, `gerippe.mjs`): Regel, Lücke, betäubt mitten im Angriff, jeder Tod, Zoo
- [ ] README ergänzt
- [ ] einmal selbst gespielt und **gehört**: `?arena=gruft`

`smoke` dauert ein paar Minuten; schneller geht es in drei Teilen nebeneinander: `-- sim-`, `-- bild- titel`, `-- zoo- kern- relikt`.
`--update` aber immer nur in einem Lauf: Zwei zugleich schreiben dieselbe Datei, und der zweite macht dem ersten alles rückgängig.

## 10 Andere Wesen, anderes Spiel

- **Andere Menschenartige** (Roboter, Zombie, Riese, Kind der Hölle): dasselbe Skelett, andere `BUILD`, Farben und Kleidung.
  Hörner, Klauen, Rüstung sind nur weitere Körper. Sollen es Funken statt Blut sein: `p.blood` und `p.sparks`.
- **Andere Gestalt** (Vierbeiner, Drohne): `puppe.ts` zeichnet alles, was aus Gliedern besteht. `Pose` und `bones()` sind auf zwei
  Beine ausgelegt; dafür braucht es ein eigenes Gegenstück und eine `Figur`, die mit dessen Haltungen umgeht. Zeichner,
  Atlas, `Move` und die Werkstatt bleiben.
- **Mit Schusswaffe:** Muster ist das Gerippe (`art/gerippe.ts`, `ai/rattler.ts`, `draw/gerippe.ts`), ohne das Rippenmaul (`art/rippenmaul.ts`,
  `ai/maw.ts`). Wie alle steigt der Neue aus dem Licht, kann Male und Banner tragen und wird betäubt und verbrannt.
- **Einen alten Gegner ersetzen** (Muster: der Ghul, `art/ghul.ts`, Typ `grunt`, der Koloss, `art/koloss.ts`, Typ `brute`, der Speier, `art/speier.ts`, Typ `spitter`, der Blähling, `art/blaehling.ts`, Typ `bloater`, das Irrlicht, `art/irrlicht.ts`, Typ `skull`, der Häscher, `art/haescher.ts`, Typ `leaper`, der Wicht, `art/wicht.ts`, Typ `imp`, der Feuerteufel, `art/feuerteufel.ts`, Typ `pyro`, die Blutschwinge, `art/blutschwinge.ts`, Typ `bat`, der Wiedergänger, `art/wiedergaenger.ts`, Typ `revenant`, der Schinder, `art/schinder.ts`, Typ `flayer`, der Glöckner, `art/gloeckner.ts`, Typ `ringer`, das Klageweib, `art/klageweib.ts`, Typ `banshee`, der Basilisk, `art/basilisk.ts`, Typ `basilisk`, der Alb, `art/alb.ts`, Typ `alb`, der Schemen, `art/schemen.ts`, Typ `wraith`, und die Unke, `art/unke.ts`, Typ `toad`). Viele Arten der Brut haben noch feste Bilder aus
  `art/sprites.ts`. Wer nur ihr Aussehen erneuern will, lässt Typ, Zahlen und Verhalten stehen und tauscht das Bild:

  1. In `ENEMIES` `drawn: true`, `frames: ['', '']`, `attack: ''` und die Blutfarbe `gore` (sie färbt auch das Licht beim Erscheinen,
     die Funken und den Punkt im Radar). Dazu die Zeilen in `bande.ts` und `zoo.ts` aus Abschnitt 6.
  2. In `brood.ts` bei `dieT` die alte Dauer behalten: So lange zählt ein Gefallener noch mit, davon hängt der Nachschub ab.
  3. **Beweisen, dass nur das Bild neu ist:** Alle `sim-*` des Rauchtests müssen „ok“ bleiben, ohne `--update`. Abweichen dürfen nur
     Bilder, auf denen er, sein Blut oder sein Punkt im Radar zu sehen ist.
  4. Erst danach die alten Sprites aus `sprites.ts` löschen. Das verschiebt den Atlas: Was gerade verblasst (Fußspuren, Blut, Tote),
     zerfällt dann in einem anderen Muster, denn der Shader würfelt es nach der Lage im Atlas aus. Deshalb in dieser Reihenfolge,
     sonst sieht man nicht mehr, was woher kommt. Dazu kippen einzelne Randpunkte, wo ein Bildschirmpunkt genau auf die Grenze
     zweier Spritepunkte fällt. Wer sichergehen will: beide Stände in Kopien ohne den Würfel zeichnen (`shaders.ts`,
     `hash(floor(vUV)) > vFx.x`) und um 0,013 versetzt abtasten (`vUV + 0.013`). Dann müssen die Bilder gleich sein.
  5. Nachsehen, wo er sonst noch vorkommt: Kacheln, `scripts/szenarien/zeichnen.mjs`, README.
- **Einen alten Gegner durch einen anderen ersetzen**, samt Typ und Regeln (Muster: der Marodeur, `ai/marauder.ts`, `draw/marodeur.ts`, statt des Gallerts). `grep -rni <typ> src scripts README.md`
  zeigt, was alles an ihm hing: Rotte, Lehrsätze, Reihenfolge der Vorstellung, Zoo, Klänge, Sonderfälle bei anderen (die Unke machte ihn giftig). Dann verlaufen Partien anders, und
  der Rauchtest beweist nichts mehr. Es bleiben die Szenarien, in denen er nicht vorkommt: Sie müssen gleich sein, solange die alten Sprites noch im Atlas liegen
  (`node scripts/diff-lauf.mjs <szenario> <alter Stand>`). Und `npm run balance` vorher und nachher.
