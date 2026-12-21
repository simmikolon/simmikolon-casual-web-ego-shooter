# Umbau: Übergabe für Stufe 2

Arbeitsnotiz für den laufenden Umbau. Wenn alle Stufen erledigt sind, wird diese Datei gelöscht.

## Ziel

Kleinere, übersichtliche Dateien, damit Mensch und KI den Code stabil indexieren und gezielt
lesen können. **Kein Verhalten ändern.** Kein Gameplay, keine Balance, keine Optik.

## Stand (erledigt)

- **Stufe 0:** Rauchtest `npm run smoke` (`scripts/smoke.mjs`). 29 Fälle: alle 9 Arenen im
  Zeitraffer (Bot, 4 Minuten) und als Bild, dazu Titel, Zoo und Arena-Ereignisse. `Math.random`,
  `performance.now` und `requestAnimationFrame` sind festgelegt, deshalb ist jeder Lauf
  deterministisch. Grundlinie: `scripts/smoke-baseline.json`.
- **Stufe 1:** reines Verschieben, Rauchtest danach unverändert (auch die Bilder):
  - `art/tiles.ts` → `art/tiles/` (je Arena eine Datei, `common.ts`, `ids.ts`)
  - `game/arena.ts` → `arena.ts` (Klasse) + `arena-def.ts` (Typen) + `arenas/<arena>.ts`
  - Tabellen aus `game.ts` → `game/data/{enemies,arms,perks}.ts`, Datenformen →
    `game/entities.ts`

`game/game.ts` hat noch ca. 10 100 Zeilen. Davon sind ca. 900 Zeilen Tuning-Konstanten, der
Rest ist die Klasse `Game` (ab Zeile ~940). Darum geht es jetzt.

## Stufe 2: Arena-Mechaniken aus `Game` herauslösen

Jede Mechanik besteht heute aus eigenen Feldern, einem Block Konstanten oben in `game.ts`,
Update- und Zeichen-Methoden und einem Stück Lichter in `draw()`. `update()` und `draw()`
rufen sie über Schalter auf (`if (A.hasStorm) this.updateStorm(dt)` usw.).

Ziel: je Mechanik eine Datei unter `src/game/mechanics/`, mit Zustand, Konstanten, Update,
Zeichnen, Lichtern und Farbstimmung. `Game` hält nur noch die Instanzen und ruft sie auf.

Grober Plan. Zeilennummern beziehen sich auf `game.ts` beim Start von Stufe 2. Die Methoden
liegen meist in Blöcken beisammen, Theme-, Licht- und Zeichenmethoden aber weiter hinten.

| Mechanik | Methoden (Startzeile) | Konstanten oben |
|---|---|---|
| Flut + Gischt | `startFlood` 4833 … `updateSpray` | `FLOOD_*`, `WATER_SLOW`, `SPRAY`, `TIDE` |
| Fallgitter | `gateCount` 6981 … `gateLands` | `GATE_*`, `DUST`, `gateVol` |
| Eissiegel | `initSeals` 7111 … `breakSeal` | `SEAL_*`, `RIME`, `sealVol` |
| Taschenlampe + Türen | `updateTorch` 7316 … `drawDoors` | `TORCH_*`, `DOOR_*` |
| Nebel | `initMist` 7480 … `drawMist` | `MIST_*` |
| Schnee, Eis, Eiszapfen | `skid` 7251 … `updateSnow`, `icefall`/`updateIcicles` 8787, `snowTheme` 8856, `drawSnow` 9765 | `ICE_*`, `SNOW_*`, `FLAKES`, `WHITE_*`, `ICICLE_*`, `NUMB_*`, `SQUALL_*` |
| Unwetter (Sturmfeste) | `startFront` 4084 … `thunderbolts`, `stormTheme` 8961, `drawStorm` 9855 | `BOLT_*`, `ROD_*`, `POOL_DMG`, `FRONT_*`, `RAIN*`, `VOLT` |
| Funkenflug, Brocken, Brand (Hölle) | `startCinders` 4435 … `hail`, `cinderTheme` 8888, `cinderLights` 9969, `drawCinders` 10000 | `CINDER*`, `SEAR_*`, `METEOR_*`, `FIRE_*`, `LAVA_SEAR`, `PITCH_SEAR` |
| Tech-Labor | `initLab` 7635 … `drawLab` | `LASER_*`, `LOCK_*`, `TANK*`, `KRYO_R`, `TESLA_N`, `PLASMA_R`, `CUT_*`, `laserState`, `laserDist2` |
| Kulisse (Requisiten, Getier, Tiefe, Fußspuren) | `initScene` 8277 … `drawScene` | `PROP_FAR`, `STRING_FAR`, `EYE_*`, `CRITTER_*`, `C_*`, `DEEP_*`, `STEP_*` |

**Reihenfolge:** mit der Flut anfangen, sie ist klein und setzt das Muster. Danach die übrigen,
von klein nach groß. Je Mechanik ein Commit, nach jedem Commit `npx tsc --noEmit -p .` und
`npm run smoke`.

**Muster (Vorschlag, beim ersten Schritt festlegen):**

```ts
// src/game/mechanics/flood.ts
export class Flood {
  // Zustand, der bisher als floodPhase, floodT … in Game lag
  constructor(private g: Game) {}
  update(dt: number): void { … }   // Rumpf 1:1 aus Game, this.<feld> → this.g.<feld> wo nötig
  draw?(r: Renderer, cam: Camera, time: number): void
  lights?(…): void
}
```

- Die Mechanik bekommt eine Referenz auf `Game`. Was sie von dort braucht (`hurt`, `damage`,
  `parts`, `enemies`, `audio`, Spielerposition …), wird in `Game` sichtbar gemacht: `private`
  fällt dort weg. Keine Logik umbauen, nur verschieben.
- Öffentliche Einstiege, die `main.ts` für Tests aufruft (`startFront`, `startWhiteout`,
  `startCinders`, `openSeals`, `startLockdown`, `castSweep`, `startMist`), entweder auf `Game`
  als Weiterleitung lassen oder die Aufrufe in `main.ts` umstellen.
- `hud.ts` importiert viele Konstanten aus `game.ts` (`GATE_*`, `RIME`, `LASER_COL`, `TANKS`,
  `SEAR_OUT`, `TRACK_LOST`, `RIFT` …). Die Imports ziehen mit um.
- Die Farbe `FROST` liegt seit Stufe 1 in `data/perks.ts`, weil `PERKS` sie braucht. Dort ist
  sie fehl am Platz; beim Umzug von Schnee und Eis einen besseren Ort finden.

## Fallstricke (wichtig für einen grünen Rauchtest)

1. **Reihenfolge der Zufallszahlen.** Der Rauchtest merkt jede Verschiebung in der Folge der
   `Math.random`-Aufrufe. Code verschieben ist harmlos. Code in anderer Reihenfolge ausführen
   ist es nicht, also nie die Aufrufreihenfolge in `update()` oder `draw()` ändern.
2. **Zufall beim Laden des Moduls.** `game.ts` füllt beim Laden `RAIN`, `FLAKES` und `CINDERS`
   mit `Math.random()`, in dieser Reihenfolge. Ziehen sie in eigene Module um, müssen sie
   weiterhin in derselben Reihenfolge und vor allen anderen Zufallsaufrufen laufen. Also
   Import-Reihenfolge Unwetter → Schnee → Funken, und kein anderer Modul-Code mit Zufall
   dazwischen.
3. **Reihenfolge der Lichter.** In `draw()` werden die Lichter nach Wichtigkeit gesammelt; das
   Limit schneidet hinten ab. Die Lichter einer Mechanik müssen an derselben Stelle
   eingesammelt werden wie bisher, sonst ändern sich die Bilder.
4. **Grundlinie nicht neu schreiben** (`npm run smoke -- --update`), außer nach einer gewollten
   Verhaltensänderung, und die gibt es hier nicht. Weicht der Rauchtest ab, ist der Umbau
   falsch.
5. Bild-Hashes gelten nur auf demselben Rechner (Browser-Version). Meldet der Test „anderer
   Rechner“, zählen nur die Spielstände; das ist in Ordnung.
6. `tsc --noUnusedLocals` meldet schon vor dem Umbau vier Stellen (`audio.ts` timer, zwei in
   `game.ts`, `art/labor.ts` RED_LO). Die sind nicht neu.

## Stufe 3 (später, eigene Sitzung)

Gegner-KI (`updateEnemies`, `lord`, `leaper`, `wraith`, `volley`, `direct` …) nach
`game/ai/`, Waffen und Kerne (`fireRay`, `shoot`, `nova`, `sawCut`, Missiles, Blades,
Vortices) nach `game/weapons/`, `draw()` (750 Zeilen) in benannte Schritte zerlegen,
`boot()` in `main.ts` (1 370 Zeilen) aufteilen. Ziel: `Game` mit ca. 3 000 bis 4 000 Zeilen.
