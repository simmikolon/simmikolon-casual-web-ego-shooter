# Umbau: Übergabe für Stufe 3c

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
- **Stufe 3a:** die Gegner-KI und die Spawn-Regie aus `Game` gelöst, je Art bzw. Gruppe eine Klasse
  unter `game/ai/`. Rauchtest nach jedem Commit unverändert, dazu je Klasse ein Szenario gegen den
  Ausgangsstand `c96b6d5`. Was wohin gezogen ist, steht unten.
- **Stufe 3b:** Waffen und Kerne aus `Game` gelöst, acht Klassen unter `game/weapons/`. Rauchtest nach jedem
  Commit unverändert, dazu vier neue Szenarien (56 Fälle) gegen den Ausgangsstand `5fb22fd`.
- **Nachgezogen:** zwei Branches, die vor Stufe 1 abgezweigt und nie in den Haupt-Branch
  gekommen waren: `claude/zealous-noether-g9h81k` (Balance: Pforten erst als Front, Zorn flacht
  ab) und `claude/pensive-meitner-y1vzg9` (neue Brut: das Grauen, die Wichte, der Schwarm).
  Gemergt, nicht neu geschrieben. Was der Umbau verschoben hatte, steht an seinem neuen Platz:
  Tabellen in `data/enemies.ts`, Typen in `entities.ts`, `S_DOWN` in `common.ts`, Beimischungen
  in `arenas/*.ts`, Blutschwingen über den Schranken in `mechanics/lab.ts` und im Funkensturm in
  `mechanics/hell.ts`. Die Grundlinie stammt jeweils aus dem Originalstand ohne Umbau (bei der
  neuen Brut: beide Branches zusammen im alten Code); der umgebaute Stand trifft sie genau, dazu
  Differenzläufe gegen dieselben Stände.

`game/game.ts` hat noch ca. 2 740 Zeilen (vor Stufe 2 ca. 10 100, vor 3a ca. 7 850, vor 3b ca. 4 130). Davon sind
ca. 160 Zeilen Tuning-Konstanten, der Rest ist die Klasse `Game`; `draw()` allein hat ca. 830.

## Stufe 2: Arena-Mechaniken (erledigt)

Je Mechanik eine Datei unter `src/game/mechanics/`, mit Zustand, Konstanten, Update, Zeichnen,
Lichtern und Farbstimmung. `Game` hält nur noch die Instanzen und ruft sie auf.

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
6. `tsc --noUnusedLocals` meldet schon vor dem Umbau vier Stellen. Die sind nicht neu; sie stehen
   heute in `audio.ts` (timer), `art/labor.ts` (RED_LO), `mechanics/hell.ts` („All variables are
   unused“ im Bild der Glutbrocken) und `ai/toad.ts` (`A` in `splat()`). Mehr als diese vier heißt: beim
   Umzug ist ein Import oder eine Variable übrig geblieben.
7. **Grün heißt nicht abgedeckt.** Der Rauchtest erreicht nicht jeden Zweig (bei der Flut z. B.
   nie das Ertrinken, weil der Bot die Flut meidet). Darum je Mechanik:
   - `npm run smoke -- --abdeckung` vor dem Umbau: `smoke-out/abdeckung.txt` listet je Datei die
     Zeilen, die in keinem Fall laufen (`~` = nur teilweise), mit der Methode davor.
   - Für die Zweige der Mechanik, die dort stehen, ein Szenario schreiben und mit
     `node scripts/diff-lauf.mjs <szenario.mjs> <alter Stand>` den alten gegen den neuen Stand
     fahren (Aufbau im Kopf der Datei). Mit `--selbst` vorher prüfen, ob das Szenario stabil ist.
   - Die Szenarien liegen in `scripts/szenarien/`: je Mechanik und je KI-Klasse eine Datei,
     `schuss`, `waffen`, `kerne` und `entladung` für die Waffen, dazu `brut.mjs` für die neue Brut und die
     Balance; Helfer (einen Trupp aufstellen, töten, ablesen) in
     `lib/trupp.mjs`. Ihre Pfade haben Alternativen (`neu|alt`), sie laufen also auch gegen Stände vor
     Stufe 2, 3a bzw. 3b. Beim nächsten Umzug die neuen Pfade **vorn** ergänzen, die alten stehen lassen.
   - Alle fahren (`<alter Stand>` = der Ausgangsstand der Stufe), vier zugleich, je eine Browser-Seite:
     `ls scripts/szenarien/*.mjs | xargs -P 4 -I{} node scripts/diff-lauf.mjs {} <alter Stand> --seiten=1`
     (ca. 26 Minuten auf 4 Kernen). Derweil nichts in `src/` und `scripts/` ändern: der Arbeitsstand wird
     live ausgeliefert.
   - Die Messungen des alten Stands legt der Differenzlauf in `smoke-out/laeufe/` ab und nimmt sie beim nächsten
     Mal von dort, solange Szenario, Messcode und Browser dieselben sind; `--frisch` fährt ihn neu. Ein einzelner
     Fall: `--nur=<text>`. Mit `store: { auto: 1 }` startet ein Fall mit gespeicherten Einstellungen; so laufen auch
     Szenarien ohne Bot (Vorbild: der letzte Fall in `schuss.mjs`, er startet mit Enter und schaltet die Musik ab,
     weil sie nach der echten Uhr geht).
   - Gemessen werden seit 3b auch die **Töne** (welcher, womit, in welcher Reihenfolge). `h.heard('zap')` sagt im
     Szenario, wie oft einer kam.
   - Ein Szenario, das sich im Zoo abspielt, misst nichts: dort steht die Zeit still. Ohne `&bot` läuft
     sie nur in den `update`-Schritten, `frames` zeichnet dann bloß.
   - Eine Weiche im Szenario nie nach `g.lord ?? g`: im alten Stand heißt oft eine **Methode** so wie
     heute die Klasse (`lord`, `leaper`, `alb` …), `squads` war eine Zahl. Also
     `typeof g.lord === 'object'` oder gleich `h.call('neu|alt')` / `h.get('neu|alt')`.
   - `nur=`, `ohne=`, `waffe=`, `perk=` und `mut=` in der Adresse greifen nur mit `&bot`, `?zoo` oder `?sim`
     (`main.ts`, `testWave`). Ohne Bot im `eval`-Schritt setzen: `director.only`, `arms.none` …
   - „gleich“ heißt nur, dass beide Stände dasselbe tun – auch wenn das Szenario an seinem Zweck
     vorbeiläuft (ein Monster in der Mauer springt nie). Neue Szenarien einmal mit `--zeigen` ansehen;
     `bis()` aus `lib/trupp.mjs` schlägt fehl, wenn der erwartete Augenblick nicht eintritt.
   - Bricht ein Szenario mit „Target crashed“ ab, war der Speicher voll. `brut.mjs` darum ohne `--abdeckung`
     fahren: mit ihr kann der Fall „zorn“ mehrere GB brauchen (auch auf `c96b6d5`), ohne sie rund 215 MB.
   - Zählen, ob jeder Fall ein Ergebnis hat: die letzte Zeile jedes Laufs lautet `n/m gleich – <szenario>`. Fehlt
     sie, ist er abgebrochen. Ein Fehler in einem Fall hält die übrigen nicht mehr auf.
   - Gegenprobe, wenn ein Szenario neu ist: im umgezogenen Code einen Wert ändern oder einen Ton streichen, der
     Lauf muss ANDERS melden; danach zurücknehmen.
   - Umbenannte Felder in `watch` still prüfen: gibt es den Pfad nicht, steht `undefined` in beiden
     Ständen, und die Messung sagt nichts mehr.
   - Die Prüfsumme zählt Zahlen und Wahrheitswerte des ganzen Spiels zusammen. Ein Feld umzuziehen ist
     neutral, eines dazuzuerfinden oder wegzulassen nicht.
8. **Vor jeder Stufe nach liegengebliebenen Branches schauen.** Zwei Branches mit Features waren
   vor Stufe 1 abgezweigt und nie gemergt; das fiel erst vor dem Merge von Stufe 2 auf. Vorher
   also `git fetch origin` und für jeden Branch
   `git rev-list --count origin/<Haupt-Branch>..origin/<branch>` prüfen und, was fehlt, zuerst
   hereinholen. In einer Cloud-Sitzung ist der Klon flach: erst `git fetch --unshallow origin`, sonst zählt der
   Befehl für alte Branches Unsinn.
   Vor 3b geprüft: alles ist im Haupt-Branch, bis auf einen. Bewusst liegen geblieben ist seit 3a
   `claude/pensive-gates-bop459` (Touch-Steuerung, ein Commit). Er ändert
   `input.ts`, `hud.ts` und `main.ts` – vor dem Aufteilen von `boot()` entscheiden, ob er zuerst hereinkommt.

## Stufe 3a: Gegner-KI und Spawn-Regie (erledigt)

`Game` hält je Klasse eine Instanz (`game.alb`, `game.lord` …). Vorbild ist `src/game/ai/alb.ts`.

| Datei | Was | früher in `Game` |
|---|---|---|
| `ai/foot.ts` | Fußvolk: Ghul, Koloss, Wiedergänger, Gallerte, Wicht (`step`), Irrlicht, Speier, Blähling | Fälle in `updateEnemies`, `collapse`, `arise`, `hatchOut` |
| `ai/leaper.ts` | Häscher | `leaper`, `plough`, `crash` |
| `ai/wraith.ts` | Schemen | `wraith` |
| `ai/toad.ts` | Unke, Galle, Pfützen | `toad`, `lob`, `updateBile` → `update`, `splat`, `corrode`, `soak`, `pool`, `globs`, `puddles` |
| `ai/ringer.ts` | Glöckner | `ringer`, `chime`, `hears`, `hush` → `falls` |
| `ai/thief.ts` | Langfinger | `thief`, `spawnThief` → `appear`, `planEscape`, `vanish` |
| `ai/alb.ts` | Alb | `alb`, `albT`, Schleier |
| `ai/basilisk.ts` | Basilisk | `basilisk`, `coverOf`, `gazes`, `stareVol`, `stareK` |
| `ai/banshee.ts` | Klageweib | `banshee` |
| `ai/flayer.ts` | Schinder und Haken | `flayer`, `updateHooks` → `update`, `hooks`, `hooked`, `drag` |
| `ai/pyro.ts` | Feuerteufel | `pyro`, `torchBrood` → `scorch` |
| `ai/bat.ts` | Blutschwingen | `bat`, `soar`, `batAir` → `air`, `aloft`, `stoops`, `swoopIn` |
| `ai/shots.ts` | Geschosse der Brut | `shots` → `shots.list`, `updateShots` → `update` |
| `ai/lord.ts` | Fürst des Blutmonds | `spawnBoss` → `appear`, `lord` → `step`, `volley`, `updateOmens` → `update`, `lordDying` → `dying`, `lordFalls` → `falls` |
| `ai/squads.ts` | Rotten | `sendSquad` → `send`, `follow`, `rally`, `scatter` |
| `ai/brood.ts` | die Schleife über die Brut | `updateEnemies` → `update`, `spawn`, `brand`, `settleEnemy` → `settle`, `recall`, `stun`, `ownGoal`; das Gedränge ist jetzt `jostle` |
| `ai/rifts.ts` | Brutpforten | `rifts` → `rifts.list`, `placeRift` → `place`, `updateRifts` → `update`, `entry` |
| `ai/director.ts` | Regie | `direct` → `update` (der Beginn einer Welle: `startWave`), `pickType`, `spawnPack`, `pickMutator`, `setMutator`, `heraldBoss`; `budget`, `press`, `nextWave`, `bossIn`, `calmT`, `only`, `banned` … |

Dazu `ai/common.ts` (`tmpDir`, `tmpAir`: Wunschbewegung und Luftraum des Monsters, das gerade an der
Reihe ist) und `data/lessons.ts` (Hinweise zum Zusammenspiel der Brut).

**Muster** (galt auch für 3b):

- Zustand der Art ohne Präfix in der Klasse (`albT` → `alb.t`), je Monster weiter an `Enemy`. Rümpfe 1:1,
  `this.x` → `g.x`, `const g = this.g` am Anfang. Parameter und Reihenfolge bleiben, auch wo die Liste
  lang ist: so lässt sich der alte Rumpf aus git mechanisch gegen den neuen vergleichen.
- Namen: `step(e, …)` das Verhalten eines Monsters, `tick(real)` einmal je Bild vor der Brut, `update(dt)`
  was die Klasse selbst führt (Geschosse, Haken, Omen), `falls(e, …)` was sein Tod auslöst – der Aufruf
  steht weiter in `kill()` an seiner Stelle.
- Exportiert wird nur, was Treffer, Waffen, `draw()` oder das HUD mitlesen. Keine Weiterleitungen auf
  `Game`; `private` fällt weg, wo eine Klasse etwas aus `Game` braucht.
- `game.ts` importiert die KI **nach** den Mechaniken (Fallstrick 2: der Fürst importiert Unwetter,
  Schnee und Hölle).

**In `Game` geblieben:** `damage`, `kill`, `markFalls`, `hurt` (Drehscheibe zwischen Waffen, Brut und
Beute), die Hinweise (`meet`, `learn`, `LORE`), `updateBlasts`, `splash`, `volAt`, der Zorn (`wrath`,
`wrathDmg`, `markChance` …) und der Stand der Partie (`wave`, `mutator`, `boss`, `moon`, `enemies`,
`flowT`).

**Geprüft** am Ende von 3a gegen `c96b6d5`: Rauchtest 32 von 32 (Grundlinie unverändert), alle
200 Fälle aus `scripts/szenarien/` gleich. Dazu ein Textvergleich: die Rümpfe aller umgezogenen und
aller in `Game` gebliebenen Methoden sind dieselben, bis auf Umbenennungen, Aufrufe, die frühen `return` und
die ausgelagerten Stücke (`startWave`, `jostle`, `foot.falls`). In `ai/` bleiben als nie gelaufen nur
Absicherungen übrig: `|| 1` gegen Teilen durch null, ein doppelter Wächter in `crash()` und das letzte
`return 'grunt'` in `pickType()`, das nicht erreichbar ist.

## Stufe 3b: Waffen und Kerne (erledigt)

`Game` hält je Klasse eine Instanz. Vorbild ist `src/game/weapons/discharge.ts`.

| Datei | Instanz | Was | früher in `Game` |
|---|---|---|---|
| `weapons/gun.ts` | `gun` | MG und Uzis | `shoot`, `fireRay` → `ray`, `inSights`, `wailRay`, `popWail`, `quell`, `fireRate` → `rate`, `shotColor` → `color`, `hot`; `fireCool` → `cool`, `gunFrame` → `frame`, `muzzle`, `muzzleLat`, `flashIdx`, `kicks`, `side`, `twin`, `autoLock` |
| `weapons/arms.ts` | `arms` | Sonderwaffen, Flinte, Kettensäge | `nextArm` → `next`, `spawnArm` → `spawn`, `takeArm` → `take`, `updateArm` → `update`, `armSpent` → `spent`, `fireShotgun` → `shotgun`, `sawCut`; `arm` → `kind`, `armAmmo` → `ammo`, `armOut` → `out`, `armUp` → `up`, `onlyArm` → `only`, `noArms` → `none`, `armLog` → `log`, `armRate` → `rate`, `armed`, `sawRev`, `sawBite` … |
| `weapons/missiles.ts` | `missiles` | Granaten, Plasma, Raketen | `missiles` → `list`, `fireMissile` → `fire`, `updateMissiles` → `update`, `missileEnds` → `ends`, `aimAt`, `solidAt`, `M_*` |
| `weapons/discharge.ts` | `discharge` | Entladung, Kern-Entladung, Schockwelle | `discharge` → `fire`, `canDischarge` → `ready`, `nova`, `lance`, `shock`; `dischargeCool` → `cool`, `discharges` → `count`, `novas`, `tipT`, `killMul`, `quiet` |
| `weapons/cores.ts` | `cores` | Kettenblitz, Eissplitter, Zünder | `chain`, `updateFuses`, `updateShatters`, `fuses`, `shatters` |
| `weapons/wisps.ts` | `wisps` | Geister | `wisps` → `list`, `haunt`, `ghostTarget` → `target`, `updateWisps` → `update`, `haunted` |
| `weapons/blades.ts` | `blades` | Sägeblätter | `blades` → `list`, `throwBlade` → `throw`, `sawBlocked` → `blocked`, `updateBlades` → `update` |
| `weapons/vortex.ts` | `vortices` | Schlünde | `vortices` → `list`, `openVortex` → `open`, `updateVortices` → `update` |

- **Neu als Methode:** der Abzug aus `updateWeapon()` ist `gun.update`, der Waffenwechsel `arms.swap`; was am Ende
  von `update()` abklingt, ist `gun.settle` und `arms.settle`. Sie werden an derselben Stelle gerufen.
- **Mitgezogen nach `data/`:** `levelOf` steht neben `LEVEL_AT` in `data/arms.ts`, `LORE` (welcher Hinweis wie oft
  gezeigt wurde) in `data/lessons.ts`. Sonst müssten die Klassen einen Wert aus `game.ts` importieren.
- **Anders als geplant:** die Kerne sind vier Dateien statt einer, die Geschosse haben eine eigene, und `quell`
  steht in `gun.ts` neben `popWail` (gerufen wird es von den Explosionen, nicht von der Entladung).
- **In `Game` geblieben:** `damage`, `kill`, `hurt`, `explode` (mit `boomCool`), `solidFoe`, `rayHit`, der Rausch
  (`heat`, `level`, `addHeat`, `overdrive`), der geladene Kern (`core`, `coreT`, `loadCore`, `giveCore`, `nextCore`,
  `altarCore`), `rend`, die Listen `tracers`, `arcs`, `rings`, `flashes`. `updateWeapon()` lässt nur noch Rausch, Kern
  und Pausen abklingen und ruft dann Entladung, Sonderwaffe und Schuss.
- `game.ts` importiert `weapons/` zuletzt, nach Mechaniken und KI (Fallstrick 2). Untereinander: `arms` →
  `missiles` → `gun` → `cores`, nie zurück; gerufen wird über `this.g.<klasse>`.

**Geprüft** am Ende von 3b gegen `5fb22fd`: Rauchtest 32 von 32 (Grundlinie unverändert), alle 256 Fälle aus
`scripts/szenarien/` gleich, auch in den Tönen. Dazu mechanisch verglichen: die Rümpfe aller umgezogenen und aller
in `Game` gebliebenen Methoden sind dieselben bis auf Umbenennungen, Aufrufe und die frühen `return`; alle 137
Festwerte aus `game.ts` stehen genau einmal und mit demselben Ausdruck da. In `weapons/` ist jede
Zeile gelaufen, bis auf Absicherungen: Teilen durch null (`|| 1`, `|| 0.001`) und `arms.rate` ohne Waffe.

**Aufgefallen, nicht geändert:** `gun.frame` wird bei jedem Schuss umgeschaltet, aber nirgends gelesen.

## Plan für die nächsten Sitzungen

Es bleiben zwei Teile, **je einer pro Sitzung**, jeder mit eigenem Ausgangsstand und eigenen Szenarien.

| | Was | Ausgangsstand | Danach |
|---|---|---|---|
| **3c** | `draw()` zerlegen, Zeichnen in eigene Dateien | `fbbde5a` (Ende von 3b) | `game.ts` ca. 1 950 Zeilen |
| **3d** | `boot()` in `main.ts` aufteilen | Ende von 3c | Umbau fertig, diese Datei löschen |

Vor 3d ist der Touch-Branch dran (Fallstrick 8): entweder vorher hereinholen, als eigener Schritt außerhalb
des Umbaus, denn er ändert Verhalten, oder aufgeben.

**Ablauf je Teil** (hat sich in 3a und 3b bewährt): Plan zeigen, am kleinsten Stück das Muster vormachen und
bestätigen lassen; dann ein Stück pro Commit, nach jedem `tsc`, Rauchtest und das passende Szenario gegen den
Ausgangsstand; nach jedem Umzug die alten Rümpfe aus git mit den Umbenennungen gegen die neuen vergleichen
(kleines Skript, nicht im Repo: Methoden per Regex ausschneiden, `this.` → `g.`, `diff`; ebenso die Festwerte) –
das findet, was kein Lauf erreicht. Auch das Umziehen selbst geht am sichersten per Skript, erst an einer Kopie des
Repos. Am Ende alle Szenarien, Übergabe nachziehen.

## Stufe 3c: `draw()` (als Nächstes)

`game.ts` 1910–2741 (Stand `fbbde5a`), davor `camera()`, `theme()`, `moonTheme()` (ab 1831). Die Abschnitte tragen schon
Überschriften, in dieser Reihenfolge:

| Abschnitt | Zeilen | liest vor allem |
|---|---|---|
| Vorspann: Grundlicht, Himmelslicht, `rx`/`rz` | 1911 (23) | Arena, `theme` |
| Lichter | 1934 (196) | fast alles; ruft `torch.light` und die `lights()` von `hell`, `lab`, `storm`, `scene`, `seals`, `gates` |
| Dekoration: Fackeln, Laternen, Kristall | 2130 (46) | Arena; ruft `scene`, `lab`, `doors`, `mist` |
| Eissiegel, Fallgitter | 2176 (4) | ruft `seals`, `gates` |
| Blutflecken | 2180 (7) | `decals` |
| Pfützen der Unken | 2187 (12) | `toad.puddles` |
| Monster | 2199 (286) | `enemies` |
| Haken der Schinder | 2485 (32) | `flayer.hooks` |
| Geschosse, Pickups | 2517 (93) | `shots.list`, `toad.globs`, `lord.omens`, `pickups` |
| Sägeblätter, Geschosse der Sonderwaffen, Geister, Schlünde, Lichtsäule am Altar, Partikel | 2610 (60) | `blades`, `missiles`, `wisps`, `vortices` |
| Leuchtspuren | 2670 (14) | `tracers` |
| Unwetter, Schnee, Glut | 2684 (4) | ruft `storm`, `snow`, `hell` |
| Kettenblitze | 2688 (36) | `arcs`; **würfelt** |
| Ringe, Feuerbälle | 2724 (17) | `rings`, `flashes` |

**Vorschlag:**

1. *Muster am kleinsten Stück:* `blades.draw(…)` und `blades.lights(L)`, wie es die Mechaniken schon tun (Vorbild
   `mechanics/hell.ts`). Danach ebenso, was seine Klasse schon hat: `wisps`, `vortices`, `missiles`, `toad` (Pfützen,
   Galle), `flayer` (Haken), `shots`, `lord` (Glutsäulen). Viele der Festwerte, die heute nur für `draw()` exportiert
   sind (`GHOST_LIFE`, `PULL_R`, `PULL_CORE`, `SHOT_SPRITES`, `GLOB_R` …), werden damit wieder privat.
2. *Der Rest in eigene Dateien*, etwa `game/draw/`: Monster (das Licht- und Bildstück je Monster), Lichter, Beute und
   Altar, Effekte (Blutflecken, Leuchtspuren, Kettenblitze, Ringe, Feuerbälle), Stimmung (`theme`, `moonTheme`).
   `BAT_FLAP`, `TOXIC_TINT`, `FRENZY_TINT`, `FROST_TINT` stehen nur für `draw()` noch in `game.ts` und ziehen mit.

**Worauf es ankommt:**

- Die Reihenfolge der Lichter (Fallstrick 3), die der Zeichenaufrufe (Überlagerung) und die der
  `Math.random`-Aufrufe (nur Kettenblitze würfeln in `game.ts`, dazu die gerufenen Klassen). Die Geschosse stehen
  zwischen Sägeblättern und Geistern: also vier Aufrufe in dieser Folge, nicht nach Klassen umsortiert.
- Über Abschnitte hinweg geteilte Zwischenwerte: `A`, `L`, `rx`, `rz`; `dk`, `lamp`, `far`, `reach` rechnet „Lichter“
  aus und „Dekoration“ liest sie; `altar` (der wartende Kern) findet „Lichter“, die Lichtsäule am Altar braucht ihn.
- **Zuerst die Messung schärfen.** Ein Bild-Hash sagt nur, dass etwas anders ist, und nur im Augenblick des Fotos.
  Wie seit 3b bei den Tönen sollte `diff-lauf.mjs` jeden Zeichenaufruf mit seinen Werten in eine Prüfsumme nehmen
  (`r.world`, `r.add`, `r.shadows`, `r.lights.add` …, die Methoden am Prototyp umhüllen). Dann zählt jedes Bild aus
  `frames`, auch Reihenfolge und Lichter.
- `update`-Schritte zeichnen nicht. Szenarien für `draw()` brauchen `frames` und `shot` im richtigen Moment.

**Beim Zeichnen nie gelaufen** (Rauchtest und alle Szenarien, Ende von 3b): Die Zahlen stehen in
`smoke-out/abdeckung.txt` (nach dem Lauf mit `--abdeckung`), hier nach Sache:

- Wiedergänger: das Gebein, kurz bevor es wieder aufsteht (Licht, Zucken, Schein), und das zweite Aufstehen aus dem
  Boden (`lives === 0`)
- Langfinger, der vom Blitz getroffen zerfällt (`struck`)
- Funke des Sturmfürsten (Licht), der Blitz des Basilisken im Augenblick des Schlags (die ersten 0,16 s)
- Lebenslicht als Beute und der Segen über dem Altar, samt ihrem Licht und der Lichtsäule
- Teilweise: Feldzeichen (zweites Bild), Schildblase im Aufblitzen, Fundstück ohne Waffenangabe (`p.arm ?? …`)

Diese Fälle gehören in ein eigenes Szenario (`zeichnen.mjs`), **bevor** umgezogen wird.


## Stufe 3d: `boot()`

`main.ts` 143–1616, fast ganz aus inneren Funktionen gebaut, die sich die Variablen teilen: Arenen und Bestwerte,
Einstellungen, der Bot (`bot*`, 461–836, gut abzutrennen), die Testschalter (`testPerks`, `armTest`, `testBrood`,
`testWave`), die Auswertung von `?sim`, die Hauptschleife. Der Bot würfelt (`botNoise`): seine Aufrufe gehören
zur Zufallsfolge des Rauchtests.
