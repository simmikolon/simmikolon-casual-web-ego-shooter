# Umbau: Übergabe, Stufe 3a läuft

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

## Stufe 3a: Gegner-KI und Spawn-Regie (läuft)

Ziel: je Gegner (bzw. zusammengehöriger Gruppe) eine Datei unter `src/game/ai/`, dazu die Schleife
über die Brut und die Regie, die sie hereinschickt. Waffen, `draw()` und `boot()` bleiben liegen.
Ausgangsstand für alle Differenzläufe: `c96b6d5`.

**Muster (festgelegt mit dem Alb, Vorbild: `src/game/ai/alb.ts`):**

```ts
// src/game/ai/alb.ts – Kopfkommentar: was der Gegner tut, wer von außen liest
export const ALB_SHOWN = 1.1, …;    // exportiert wird nur, was Treffer, Waffen oder draw() mitlesen
export class Alb {
  t = 0;                            // Zustand der Art ohne Präfix: albT → alb.t (je Monster: weiter an Enemy)
  constructor(private readonly g: Game) {}
  tick(real: number): void { … }    // nur wenn nötig: einmal je Bild, bevor die Brut an der Reihe ist
  veil(e, real): void { … }         // nur wenn nötig: Sonderweg der Art in der Schleife, benannt nach dem, was er tut
  step(e, dt, dist, …): void { … }  // das Verhalten; Rumpf 1:1, this.x → g.x, schreibt nach tmpDir
}
// game.ts, bei den Feldern der Brut:
readonly alb = new Alb(this);
// game.ts updateEnemies(), jeweils an der alten Stelle:
this.alb.tick(real);
if (e.type === 'alb') this.alb.veil(e, real);
case 'alb': this.alb.step(e, dt, dist, ux, uz, nx, nz, spd, see, level, fast);
```

- Die Regeln der Stufe 2 gelten weiter: nur verschieben, keine Weiterleitungen auf `Game`, `private`
  fällt weg, wo eine KI etwas aus `Game` braucht.
- Parameter und ihre Reihenfolge bleiben, wie sie waren. So lässt sich der Rumpf mechanisch prüfen:
  alten Rumpf aus git holen, `this.` durch `g.` ersetzen, vergleichen.
- Was beim Tod einer Art geschieht und heute in `kill()` steht (Bann des Glöckners, Taumeln der
  Rotte), wird `falls(e, …)` der jeweiligen Klasse; der Aufruf bleibt an seiner Stelle in `kill()`.
- `tmpDir` (Wunschbewegung) liegt in `ai/common.ts`; `tmpAir` und was Spieler und Brut teilen
  (`EYE`, `GRAVITY`, `DASH_STEP`, `FROST_SLOW`) ziehen nach `common.ts` um, sobald eine KI sie braucht.
- `game.ts` importiert die KI **nach** den Mechaniken. Der Fürst importiert Unwetter, Schnee und Hölle;
  stünde er davor, würde die Reihenfolge aus Fallstrick 2 kippen.

**Reihenfolge** (Zeilennummern: `game.ts` beim Start von 3a). Erst die Einzelgänger, von klein nach
groß; dann, was mehrere betrifft; zuletzt Schleife und Regie, die alle anderen aufrufen.

| | Commit | Datei | Was |
|---|---|---|---|
| 1 | ~~Alb~~ (erledigt) | `ai/alb.ts` | `alb` 5305, `albT`, Schleier in `updateEnemies`, `ALB_*` |
| 2 | Glöckner | `ai/ringer.ts` | `ringer` 5244, `chime`, `hears`, `hush` 4859, `FRENZY_TIME`, `DAZE_TIME` |
| 3 | Klageweib | `ai/banshee.ts` | `banshee` 5481, `WAIL*` (`wailRay`, `popWail`, `quell` sind Waffen: 3b) |
| 4 | Schemen | `ai/wraith.ts` | `wraith` 5010, `FADE_TIME`, `WRAITH_DRAIN` |
| 5 | Langfinger | `ai/thief.ts` | `thief` 6010, `planEscape`, `vanish`, `spawnThief`, `thief*`, `THIEF_*` |
| 6 | Häscher | `ai/leaper.ts` | `leaper` 4920, `plough` 4721, `crash` 4746, `LEAP_*`, `BUMP_*` |
| 7 | Feuerteufel | `ai/pyro.ts` | `pyro` 5529, `torchBrood` 5578, `PYRO_*`, `BALL_*` |
| 8 | Basilisk | `ai/basilisk.ts` | `basilisk` 5382, `coverOf` 5360, `gazes`, `stareVol`, `stareK`, `GAZE_*` |
| 9 | Unke und Galle | `ai/toad.ts` | `toad` 5091 … `corrode` 5221, `soak` 4665, `pool` 4709, `globs`, `puddles`, `PUDDLE_*`, `ACID_*`, `TOXIC_POOL` |
| 10 | Schinder und Haken | `ai/flayer.ts` | `hookOf` 5813 … `updateHooks` 5924, `hooks`, `hooked`, `HOOK_*` |
| 11 | Blutschwingen | `ai/bat.ts` | `batAir` 5609 … `bat` 5672, `aloft` 1863, Takt des Schwarms in `updateEnemies`, `BAT_*` |
| 12 | Fußvolk | `ai/foot.ts` | die Fälle im `switch` ab 4339 (Ghul, Koloss, Wiedergänger, Gallerte, Wicht, Irrlicht, Speier, Blähbauch), `collapse` 3029, `arise` 3050, `hatchOut` 4888 |
| 13 | Geschosse der Brut | `ai/shots.ts` | `updateShots` 6105, `SHOT_*` |
| 14 | Fürst | `ai/lord.ts` | `spawnBoss` 3721, `lord` 3751 … `lordDying` 4058, `omens`, `BOSS_*`, `ACT_*`, `BLINK_TIME` |
| 15 | Rotten | `ai/squads.ts` | `follow` 4792, `rally`, `scatter`, `sendSquad` 6814, `ESCORT_*`, `ROUT_*` |
| 16 | die Schleife | `ai/brood.ts` | `updateEnemies` 4139, `settleEnemy` 4104 … `drift`, `stepsAt` 4618, `recall`, `ownGoal`, `stun` 4772, `spawn` 3610, `brand` 3707, Fühlung |
| 17 | Brutpforten | `ai/rifts.ts` | `riftCount` 6545 … `entry` 6674, `swoopIn` 6705, `rifts`, `RIFT_*` |
| 18 | Regie | `ai/director.ts` | `direct` 6367, `pickMutator` 6730 … `pickType` 6765, `spawnPack` 6900, Vorrat, Druck, Wellen, `FLOW_*`, `PRESS_*` |
| 19 | Abschluss | – | Lücken der Abdeckung mit Szenarien schließen, alle Szenarien gegen `c96b6d5`, Übergabe für 3b |

In `Game` bleiben: `damage`, `kill`, `markFalls`, `hurt` (Drehscheibe zwischen Waffen, Brut und Beute),
die Hinweise (`meet`, `learn`, `LESSONS`, `LORE`), `updateBlasts`, `volAt` und der Zorn (`wrath` …).

**Je Commit:** `npx tsc --noEmit -p .`, `npm run smoke` und das Szenario der Art
(`scripts/szenarien/<art>.mjs`) gegen `c96b6d5`. Welche Zweige noch fehlen, sagt die Abdeckung: erst
`npm run smoke -- --abdeckung`, dann `node scripts/diff-lauf.mjs <szenario> c96b6d5 --abdeckung`; der
Bericht zählt alle Läufe auf demselben Stand zusammen. Ohne `&bot` läuft die Zeit in einem Szenario
nur in den `update`-Schritten, `frames` zeichnet dann bloß.

## Stufe 3b (danach, eigene Sitzung)

Waffen und Kerne (`fireRay`, `shoot`, `nova`, `sawCut`, Missiles, Blades, Vortices) nach
`game/weapons/`, `draw()` (ca. 830 Zeilen) in benannte Schritte zerlegen, `boot()` in `main.ts`
(ca. 1 470 Zeilen) aufteilen. Ziel: `Game` mit ca. 3 000 bis 4 000 Zeilen.
