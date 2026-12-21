# Umbau: Übergabe für Stufe 3

Arbeitsnotiz für den laufenden Umbau. Wenn alle Stufen erledigt sind, wird diese Datei gelöscht.

## Ziel

Kleinere, übersichtliche Dateien, damit Mensch und KI den Code stabil indexieren und gezielt
lesen können. **Kein Verhalten ändern.** Kein Gameplay, keine Balance, keine Optik.

## Stand (erledigt)

- **Stufe 0:** Rauchtest `npm run smoke` (`scripts/smoke.mjs`). 32 Fälle: alle 9 Arenen im
  Zeitraffer (Bot, 4 Minuten) und als Bild, dazu Titel, Zoo (auch Grauen, Wichte, Schwarm) und
  Arena-Ereignisse. `Math.random`, `performance.now` und `requestAnimationFrame` sind festgelegt,
  deshalb ist jeder Lauf deterministisch. Grundlinie: `scripts/smoke-baseline.json`.
- **Stufe 1:** reines Verschieben, Rauchtest danach unverändert (auch die Bilder):
  - `art/tiles.ts` → `art/tiles/` (je Arena eine Datei, `common.ts`, `ids.ts`)
  - `game/arena.ts` → `arena.ts` (Klasse) + `arena-def.ts` (Typen) + `arenas/<arena>.ts`
  - Tabellen aus `game.ts` → `game/data/{enemies,arms,perks}.ts`, Datenformen →
    `game/entities.ts`
- **Stufe 2:** die Arena-Mechaniken aus `Game` gelöst, je Mechanik eine Klasse unter
  `game/mechanics/` (`flood`, `gates`, `seals`, `torch`, `doors`, `mist`, `storm`, `snow`,
  `hell`, `lab`, `scene`); Werte, die mehrere brauchen, in `game/common.ts`. Rauchtest
  unverändert, dazu je Mechanik ein Differenzlauf alt gegen neu. Muster und Fallstricke stehen
  unten und gelten auch für Stufe 3.
- **Nachgezogen:** zwei Branches, die vor Stufe 1 abgezweigt und nie in den Haupt-Branch
  gekommen waren: `claude/zealous-noether-g9h81k` (Balance: Pforten erst als Front, Zorn flacht
  ab) und `claude/pensive-meitner-y1vzg9` (neue Brut: das Grauen, die Wichte, der Schwarm).
  Gemergt, nicht neu geschrieben. Was der Umbau verschoben hatte, steht an seinem neuen Platz:
  Tabellen in `data/enemies.ts`, Typen in `entities.ts`, `S_DOWN` in `common.ts`, Beimischungen
  in `arenas/*.ts`, Blutschwingen über den Schranken in `mechanics/lab.ts` und im Funkensturm in
  `mechanics/hell.ts`. Die Grundlinie stammt jeweils aus dem Originalstand ohne Umbau (bei der
  neuen Brut: beide Branches zusammen im alten Code); der umgebaute Stand trifft sie genau, dazu
  Differenzläufe gegen dieselben Stände.

`game/game.ts` hat ca. 7 850 Zeilen (vor Stufe 2 ca. 10 100; die neue Brut brachte ca. 1 500
dazu). Davon sind ca. 740 Zeilen Tuning-Konstanten, der Rest ist die Klasse `Game` (ab Zeile ~744).

## Stufe 2: Arena-Mechaniken aus `Game` herauslösen (erledigt)

Vorher bestand jede Mechanik aus eigenen Feldern, einem Block Konstanten oben in `game.ts`,
Update- und Zeichen-Methoden und einem Stück Lichter in `draw()`. `update()` und `draw()`
riefen sie über Schalter auf (`if (A.hasStorm) this.updateStorm(dt)` usw.).

Ziel: je Mechanik eine Datei unter `src/game/mechanics/`, mit Zustand, Konstanten, Update,
Zeichnen, Lichtern und Farbstimmung. `Game` hält nur noch die Instanzen und ruft sie auf.

Grober Plan. Zeilennummern beziehen sich auf `game.ts` beim Start von Stufe 2. Die Methoden
liegen meist in Blöcken beisammen, Theme-, Licht- und Zeichenmethoden aber weiter hinten.

| Mechanik | Methoden (Startzeile) | Konstanten oben |
|---|---|---|
| ~~Flut + Gischt~~ (erledigt: `mechanics/flood.ts`) | `startFlood` 4833 … `updateSpray` | `FLOOD_*`, `WATER_SLOW`, `SPRAY`, `TIDE` |
| ~~Fallgitter~~ (erledigt: `mechanics/gates.ts`) | `gateCount` 6981 … `gateLands` | `GATE_*`, `DUST`, `gateVol` |
| ~~Eissiegel~~ (erledigt: `mechanics/seals.ts`) | `initSeals` 7111 … `breakSeal` | `SEAL_*`, `RIME`, `sealVol` |
| ~~Taschenlampe + Türen~~ (erledigt: `mechanics/torch.ts`, `mechanics/doors.ts`) | `updateTorch` 7316 … `drawDoors` | `TORCH_*`, `DOOR_*` |
| ~~Nebel~~ (erledigt: `mechanics/mist.ts`) | `initMist` 7480 … `drawMist` | `MIST_*` |
| ~~Schnee, Eis, Eiszapfen~~ (erledigt: `mechanics/snow.ts`) | `skid` 7251 … `updateSnow`, `icefall`/`updateIcicles` 8787, `snowTheme` 8856, `drawSnow` 9765 | `ICE_*`, `SNOW_*`, `FLAKES`, `WHITE_*`, `ICICLE_*`, `NUMB_*`, `SQUALL_*` |
| ~~Unwetter (Sturmfeste)~~ (erledigt: `mechanics/storm.ts`) | `startFront` 4084 … `thunderbolts`, `stormTheme` 8961, `drawStorm` 9855 | `BOLT_*`, `ROD_*`, `POOL_DMG`, `FRONT_*`, `RAIN*`, `VOLT` |
| ~~Funkenflug, Brocken, Brand (Hölle)~~ (erledigt: `mechanics/hell.ts`) | `startCinders` 4435 … `hail`, `cinderTheme` 8888, `cinderLights` 9969, `drawCinders` 10000 | `CINDER*`, `SEAR_*`, `METEOR_*`, `FIRE_*`, `LAVA_SEAR`, `PITCH_SEAR` |
| ~~Tech-Labor~~ (erledigt: `mechanics/lab.ts`) | `initLab` 7635 … `drawLab` | `LASER_*`, `LOCK_*`, `TANK*`, `KRYO_R`, `TESLA_N`, `PLASMA_R`, `CUT_*`, `laserState`, `laserDist2` |
| ~~Kulisse (Requisiten, Getier, Tiefe, Fußspuren)~~ (erledigt: `mechanics/scene.ts`) | `initScene` 8277 … `drawScene` | `PROP_FAR`, `STRING_FAR`, `EYE_*`, `CRITTER_*`, `C_*`, `DEEP_*`, `STEP_*` |

**Reihenfolge:** mit der Flut anfangen, sie ist klein und setzt das Muster. Danach die übrigen,
von klein nach groß – nur das Unwetter vor dem Schnee (Fallstrick 2). Je Mechanik ein Commit, nach jedem Commit `npx tsc --noEmit -p .` und
`npm run smoke`.

**Muster (festgelegt mit der Flut, Vorbild: `src/game/mechanics/flood.ts`):**

```ts
// src/game/mechanics/flood.ts – Kopfkommentar: was die Mechanik tut, wer von außen liest
const FLOOD_WARN = 3, …;            // Konstanten der Mechanik; nur was andere brauchen, wird exportiert
export const TIDE: RGB = […];
export class Flood {
  level = 0; phase = 0; t = 0; cool = 0;   // Zustand ohne Präfix: floodPhase → flood.phase
  constructor(private readonly g: Game) {}
  start(): void { … }               // Rümpfe 1:1, mit const g = this.g; this.x → g.x
  update(dt: number): void { if (this.phase === 0 && this.cool <= 0) return; … }
  draw?(…) / lights?(…)             // wo die Mechanik zeichnet; Aufruf an derselben Stelle wie bisher
}
// game.ts, an der Stelle der alten Felder:
readonly flood = new Flood(this);
// game.ts update(), an der alten Stelle:
this.flood.update(dt);
if (A.hasWater) this.flood.spray(dt);
```

- Die Mechanik bekommt eine Referenz auf `Game`. Was sie von dort braucht, wird in `Game`
  sichtbar gemacht: `private` fällt dort weg (bei der Flut: `sfx`, `toll`, `die`). Keine Logik
  umbauen, nur verschieben.
- Schalter auf den **Zustand** der Mechanik (`if (floodPhase > 0 || floodCool > 0)`) wandern als
  frühes `return` in ihr `update()`. Schalter auf die **Arena** (`if (A.hasWater)`) bleiben in
  `Game`.
- Ein Ausdruck über den Zustand, der an mehreren Stellen steht, darf zu einer kleinen Abfrage
  werden (`flood.deep(y)` für Spieler und Brut), wenn er weder Zufall zieht noch etwas ändert.
- `main.ts` und `hud.ts` greifen direkt auf die Instanz zu (`g.flood.dueIn`, `g.flood.up`,
  `game.flood.level`), keine Weiterleitungen auf `Game`.
- Öffentliche Einstiege, die `main.ts` für Tests aufruft (`startFront`, `startWhiteout`,
  `startCinders`, `openSeals`, `startLockdown`, `castSweep`, `startMist`): die Aufrufe in
  `main.ts` auf die Instanz umstellen, wie bei der Flut.
- `hud.ts` importiert viele Konstanten aus `game.ts` (`GATE_*`, `RIME`, `LASER_COL`, `TANKS`,
  `SEAR_OUT`, `TRACK_LOST`, `RIFT` …). Die Imports ziehen mit um.
- ~~Die Farbe `FROST` liegt seit Stufe 1 in `data/perks.ts`~~ – liegt jetzt in `common.ts` neben
  `RIME`; `data/perks.ts` importiert sie von dort. Ebenso `ICE` (Splitter, Frostnova, Kryotank).
- Böe (`gust`) und Wind (`windA`, `driftX`, `driftZ`) bleiben in Game: Unwetter, Schnee,
  Funkenflug und Kulisse lesen und setzen sie.

## Fallstricke (wichtig für einen grünen Rauchtest)

1. **Reihenfolge der Zufallszahlen.** Der Rauchtest merkt jede Verschiebung in der Folge der
   `Math.random`-Aufrufe. Code verschieben ist harmlos. Code in anderer Reihenfolge ausführen
   ist es nicht, also nie die Aufrufreihenfolge in `update()` oder `draw()` ändern.
2. **Zufall beim Laden des Moduls.** `game.ts` füllt beim Laden `RAIN`, `FLAKES` und `CINDERS`
   mit `Math.random()`, in dieser Reihenfolge. Ziehen sie in eigene Module um, müssen sie
   weiterhin in derselben Reihenfolge und vor allen anderen Zufallsaufrufen laufen. Also
   Import-Reihenfolge Unwetter → Schnee → Funken, und kein anderer Modul-Code mit Zufall
   dazwischen. Erledigt: `RAIN`, `FLAKES` und `CINDERS` stecken in `mechanics/storm.ts`,
   `snow.ts` und `hell.ts`; `game.ts` importiert sie in dieser Reihenfolge als letzte
   Mechaniken, und das muss so bleiben. `hud.ts` und `main.ts`
   dürfen diese Module nicht vor `game.ts` importieren.
3. **Reihenfolge der Lichter.** In `draw()` werden die Lichter nach Wichtigkeit gesammelt; das
   Limit schneidet hinten ab. Die Lichter einer Mechanik müssen an derselben Stelle
   eingesammelt werden wie bisher, sonst ändern sich die Bilder.
4. **Grundlinie nicht neu schreiben** (`npm run smoke -- --update`), außer nach einer gewollten
   Verhaltensänderung, und die gibt es hier nicht. Weicht der Rauchtest ab, ist der Umbau
   falsch. (Einzige Ausnahme bisher: die nachgezogenen Branches oben. Dort kam die neue
   Grundlinie aus dem Originalstand, nie aus dem umgebauten Code.)
5. Bild-Hashes gelten nur auf demselben Rechner (Browser-Version). Meldet der Test „anderer
   Rechner“, zählen nur die Spielstände; das ist in Ordnung.
6. `tsc --noUnusedLocals` meldet schon vor dem Umbau vier Stellen (`audio.ts` timer, zwei in
   `game.ts`, `art/labor.ts` RED_LO). Die sind nicht neu. Eine der beiden aus `game.ts`
   („All variables are unused“ im Bild der Glutbrocken) steht seit dem Umzug der Hölle in
   `mechanics/hell.ts`; es bleiben vier.
7. **Grün heißt nicht abgedeckt.** Der Rauchtest erreicht nicht jeden Zweig (bei der Flut z. B.
   nie das Ertrinken, weil der Bot die Flut meidet). Darum je Mechanik:
   - `npm run smoke -- --abdeckung` vor dem Umbau: `smoke-out/abdeckung.txt` listet je Datei die
     Zeilen, die in keinem Fall laufen (`~` = nur teilweise), mit der Methode davor.
   - Für die Zweige der Mechanik, die dort stehen, ein Szenario schreiben und mit
     `node scripts/diff-lauf.mjs <szenario.mjs> <alter Stand>` den alten gegen den neuen Stand
     fahren (Aufbau im Kopf der Datei). Mit `--selbst` vorher prüfen, ob das Szenario stabil ist.
   - Die Szenarien aus Stufe 2 liegen in `scripts/szenarien/` (je Mechanik eine Datei, dazu
     `brut.mjs` für die neue Brut und die Balance). Ihre Pfade haben Alternativen (`neu|alt`),
     sie laufen also auch gegen Stände vor Stufe 2. Nach jedem Schritt von Stufe 3 alle fahren:
     `for f in scripts/szenarien/*.mjs; do node scripts/diff-lauf.mjs $f <alter Stand>; done`
     (dauert rund eine halbe Stunde). Ein Szenario, das sich im Zoo abspielt, misst nichts: dort
     steht die Zeit still.
8. **Vor jeder Stufe nach liegengebliebenen Branches schauen.** Zwei Branches mit Features waren
   vor Stufe 1 abgezweigt und nie gemergt; das fiel erst vor dem Merge von Stufe 2 auf. Vorher
   also `git fetch origin` und für jeden Branch
   `git rev-list --count origin/<Haupt-Branch>..origin/<branch>` prüfen und, was fehlt, zuerst
   hereinholen.

## Stufe 3 (als Nächstes, eigene Sitzung)

Gegner-KI (`updateEnemies`, `lord`, `leaper`, `wraith`, `volley`, `direct` …, dazu die neue
Brut: `alb`, `basilisk`, `banshee`, `flayer` samt Haken, `pyro`, `bat` samt Flug, `collapse`/
`arise`) nach `game/ai/`, Waffen und Kerne (`fireRay`, `shoot`, `nova`, `sawCut`, Missiles,
Blades, Vortices) nach `game/weapons/`, `draw()` (ca. 830 Zeilen) in benannte Schritte
zerlegen, `boot()` in `main.ts` (ca. 1 470 Zeilen) aufteilen. Ziel: `Game` mit ca. 3 000 bis 4 000 Zeilen.
