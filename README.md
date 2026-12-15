# NEONGRUFT

Schneller Arena-Shooter für zwischendurch – läuft komplett im Browser.
Düsterer Klosterhof, bunte Neonlichter, Monster als Pixel-Sprites, eine MG,
die mit jedem Kill wächst. Du spielst, so lange du überlebst – und wer lange
genug durchhält, schaltet die nächste Arena frei.

## Spielen

| Eingabe | Aktion |
| --- | --- |
| `W` `A` `S` `D` | laufen |
| Maus | zielen (nur links/rechts, wie bei Doom) |
| Linksklick halten (oder `J`) | feuern |
| Rechtsklick (oder Leertaste) | Entladung – ab Feuerrate x3 |
| `P` / `Esc` | Pause |
| `A` `D` / `←` `→` / Klick auf `<` `>` | Arena wählen (im Titel und nach dem Tod) |
| `M` · `C` · `F` · `+` `-` | Ton · CRT-Effekt · Vollbild · Maus-Empfindlichkeit |

Touch: linke Bildschirmhälfte = laufen, rechte = zielen und Dauerfeuer,
runder Knopf am rechten Rand = Entladung.

**Der Kniff:** Die MG schießt anfangs langsam. Jeder Kill füllt die
Feuerraten-Leiste (x1 bis x6) – wer am Stück tötet, feuert immer schneller.
Ohne Kills kühlt sie wieder ab. Overdrive-Pickups (gelber Doppelpfeil) geben
8 Sekunden volle Feuerrate.

**Die Waffe wächst mit:** Mit dem Rausch steigt nicht nur die Feuerrate.

| Rausch | Waffe |
| --- | --- |
| x1 – x2 | die MG |
| x3 – x4 | Doppel-Uzis: die MG weicht zwei Uzis, eine in jeder Hand, die abwechselnd feuern |
| x5 – x6 | Rotglut: die Läufe glühen, jeder Schuss durchschlägt ein Monster und trifft das dahinter mit |

Fällt der Rausch unter x3, kommt die MG zurück.

**Munitionskerne:** Zu jeder Welle (ab Welle 2) erscheint über dem Altar in der
Hofmitte ein Kern; wer an den Altar tritt, lädt ihn für 10 Sekunden in die
Waffe. Jeder Kill lädt den Kern um eine halbe Sekunde nach (im HUD steht dann
ein `+` hinter dem Namen) – solange du tötest, bleibt er. Mit der nächsten
Welle lädt der alte Kern nicht mehr nach und läuft aus; am Altar wartet dann
schon der neue. Kolosse lassen ebenfalls einen Kern fallen. Ein neuer Kern
ersetzt den alten, und Kerne wirken in jeder Waffenform.

| Kern | Wirkung |
| --- | --- |
| Splitter (magenta) | Fächer aus 5 Projektilen, kurze Reichweite, etwas langsamere Salven |
| Blitz (cyan) | Treffer springt auf bis zu 3 Monster in der Nähe über |
| Brand (orange) | Schüsse durchschlagen alles und setzen Monster in Brand |

**Entladung:** Ab x3 lässt sich der Rausch als Schockwelle zünden. Je höher das
Level, desto größer und stärker; für einen Augenblick ist man unverwundbar.
Danach beginnt die Feuerrate wieder bei x1 – die Uzis sind also erst einmal
weg – und die nächste Entladung ist frühestens nach 4 Sekunden bereit.
Kills durch die Welle heizen gleich wieder etwas auf.

Je länger die Partie dauert, desto schneller kommt der Nachschub und desto
seltener fallen Herzen: irgendwann gewinnt die Gruft.

Monster: Ghul (Nahkampf), Irrlicht (schneller Schädelschwarm), Speier
(Fernkampf), Blähling (explodiert – reißt andere mit) und Koloss (dicker Brocken).

## Arenen

| Arena | Freischaltung |
| --- | --- |
| Der Klosterhof | von Anfang an offen |
| Die Glutkrypta | 3 Minuten im Klosterhof überleben |

Die nächste Arena öffnet sich noch während der Partie, sobald die Zeit
erreicht ist (Einblendung und Fanfare); bis dahin steht das Ziel unter der
Wellenanzeige. Nach dem Tod ist die neue Arena gleich vorgewählt. Bestwert und
längste Zeit werden je Arena gemerkt, Freischaltungen bleiben im Browser
gespeichert (`localStorage`).

**Die Glutkrypta:** Der Altar steht auf einer Insel unter offenem Himmel,
ringsum ein Graben voller Glut. Vier Glutfälle speisen Rinnen, die den
Gewölbering in vier Räume teilen; jeder Raum hat eine Brücke zur Insel und
Stege zu beiden Nachbarräumen.

- Glut verbrennt: wer hindurchwatet, verliert rund 13 Leben pro Sekunde –
  als Abkürzung in der Not taugt sie trotzdem.
- Ghule, Blählinge und Kolosse meiden die Glut und müssen außen herum über
  die Brücken. Irrlichter und Speier fliegen einfach drüber; in der Krypta
  gibt es von beiden etwas mehr.
- Rückstoß (Schüsse, Entladung, platzende Blählinge) schleudert Bodenmonster
  auch hinein – dann brennen sie, bis sie wieder draußen sind.
- Pickups über der Glut lassen sich vom Ufer aus einsammeln.

## Entwickeln

```bash
npm install
npm run dev      # Dev-Server
npm run build    # Typprüfung + Produktions-Build nach dist/
npm run preview  # Build lokal ansehen
```

Deploy auf Vercel: Repo importieren, fertig – `vercel.json` setzt Vite als
Framework und `dist` als Ausgabeordner.

## Technik

- TypeScript + Vite, keine Laufzeit-Abhängigkeiten, keine Asset-Dateien.
- Eigener WebGL2-Renderer: Szene in 240 Zeilen Höhe, dann Bloom und
  CRT-Shader (Wölbung, Scanlines, Lochmaske, Farbsäume, Vignette).
- Beleuchtung pro Textur-Texel mit bis zu 48 Punktlichtern, gestuft und
  gedithert – dadurch bleibt alles „pixelig“.
- Sämtliche Grafiken (Monster, Waffen, Texturen, Schrift) entstehen beim Start
  aus Code (`src/art`), der Sound aus der WebAudio-API (`src/audio.ts`).
- Die Uzis sind ein kleines Klötzchenmodell (`src/art/uzi.ts`), das beim Start
  mit der Perspektive der Spielwelt zu Sprites gerendert wird – deshalb zeigen
  die Läufe aus den Bildecken wirklich auf das Fadenkreuz.

```
src/
  main.ts          Hauptschleife, Spielzustände
  hud.ts           HUD und Menüs
  input.ts         Tastatur, Maus, Touch
  audio.ts         Effekte + adaptive Musik
  art/             Pixel-Art-Generatoren (Sprites, Kacheln, Schrift)
  gfx/             Renderer, Shader, Atlas
  game/
    arena.ts       Arenen (Karte als ASCII), Kollision, Wegfindung
    game.ts        Spieler, Waffe (Formen, Kerne, Entladung), Monster, Spawn-Regisseur
    particles.ts   Partikel
```

Eine neue Arena ist ein weiterer Eintrag in `ARENAS` (`src/game/arena.ts`):
ASCII-Karte, Startpunkt, Altar (dort erscheinen die Munitionskerne),
Farbstimmung (Nebel, Himmel, Glutschein) und Lichter. `unlockMinutes` legt
fest, wie lange man in der Arena davor überleben muss. Eigene Zellentypen
(`cells`) dürfen die Karte umdeuten – so kommt die Krypta zu Glut (`lava`),
Brücken, Gewölbedecke und Sarkophagen. Optional: Monster-Mischung (`mix`),
Tonart der Musik (`musicKey`) und ein Hinweis zur ersten Welle (`tip`).

Glut ist Teil des Gitters: Läufer bekommen ein eigenes Wegfeld, das sie nie
betritt (`flowWalk`), Flieger nehmen das direkte (`flow`). Den Glutschein
berechnet die Arena einmal als Lichtkarte; der Level-Shader liest sie aus
derselben Textur wie die Deckenverschattung, Sprites bekommen ihn auf der CPU.

### Hilfen zum Testen (URL-Parameter)

- `?arena=2` (oder `?arena=krypta`) – startet in dieser Arena, auch wenn sie
  noch gesperrt ist; `?unlock` öffnet für diesen Besuch alle Arenen
- `?bot` – Autopilot spielt; `?bot&t=60` spult 60 Sekunden vor
- `?zoo` – stellt alle Monster nebeneinander auf
- `?sim=5` – spielt 5 Partien im Zeitraffer, Ergebnis in der Konsole
  (`&cores=0` / `&alt=0`: der Bot ignoriert Kerne bzw. die Entladung;
  `&arena=2` für die Glutkrypta)
- `?debug=art` – zeigt alle erzeugten Grafiken
