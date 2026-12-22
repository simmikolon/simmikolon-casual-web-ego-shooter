# Umbau: Übergabe für Stufe 3d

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
- **Stufe 3c:** `draw()` zerlegt. Gezeichnet wird in den Klassen, denen die Dinge gehören, der Rest unter
  `game/draw/`. Rauchtest nach jedem Commit unverändert, dazu misst der Differenzlauf jetzt jeden Zeichenaufruf und
  jedes Licht; ein neues Szenario (`zeichnen`, 29 Fälle) gegen den Ausgangsstand `fbbde5a`.
- **Nachgezogen:** zwei Branches, die vor Stufe 1 abgezweigt und nie in den Haupt-Branch
  gekommen waren: `claude/zealous-noether-g9h81k` (Balance: Pforten erst als Front, Zorn flacht
  ab) und `claude/pensive-meitner-y1vzg9` (neue Brut: das Grauen, die Wichte, der Schwarm).
  Gemergt, nicht neu geschrieben. Was der Umbau verschoben hatte, steht an seinem neuen Platz:
  Tabellen in `data/enemies.ts`, Typen in `entities.ts`, `S_DOWN` in `common.ts`, Beimischungen
  in `arenas/*.ts`, Blutschwingen über den Schranken in `mechanics/lab.ts` und im Funkensturm in
  `mechanics/hell.ts`. Die Grundlinie stammt jeweils aus dem Originalstand ohne Umbau (bei der
  neuen Brut: beide Branches zusammen im alten Code); der umgebaute Stand trifft sie genau, dazu
  Differenzläufe gegen dieselben Stände.

`game/game.ts` hat noch ca. 1 920 Zeilen (vor Stufe 2 ca. 10 100, vor 3a ca. 7 850, vor 3b ca. 4 130, vor 3c
ca. 2 740); `draw()` ist auf 90 Zeilen geschrumpft und nur noch das Inhaltsverzeichnis des Bildes. Offen ist `boot()`
in `main.ts` (ca. 1 470 Zeilen).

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
     `schuss`, `waffen`, `kerne` und `entladung` für die Waffen, `zeichnen` für das Bild (Schaukästen: jede Art in
     jedem Zustand, jede Beute, jedes Geschoss, alles zugleich, in allen Arenen), dazu `brut.mjs` für die neue Brut
     und die Balance; Helfer (einen Trupp aufstellen, töten, ablesen) in
     `lib/trupp.mjs`. Ihre Pfade haben Alternativen (`neu|alt`), sie laufen also auch gegen Stände vor
     Stufe 2, 3a bzw. 3b. Beim nächsten Umzug die neuen Pfade **vorn** ergänzen, die alten stehen lassen.
   - Alle fahren (`<alter Stand>` = der Ausgangsstand der Stufe), vier zugleich, je eine Browser-Seite:
     `ls scripts/szenarien/*.mjs | xargs -P 4 -I{} node scripts/diff-lauf.mjs {} <alter Stand> --seiten=1`
     (ca. 11 Minuten auf 4 Kernen, wenn die Messungen des alten Stands schon abgelegt sind; beim ersten Lauf gegen
     einen neuen Ausgangsstand deutlich länger). Derweil nichts in `src/` und `scripts/` ändern: der Arbeitsstand wird live ausgeliefert. Wer
     weiterarbeiten will, prüft eine Kopie: `git archive <commit> | tar -x -C <kopie>`, darin `node_modules` und
     `smoke-out/laeufe` als Verknüpfung, `GIT_DIR` auf das Repo gesetzt.
   - Die Messungen des alten Stands legt der Differenzlauf in `smoke-out/laeufe/` ab und nimmt sie beim nächsten
     Mal von dort, solange Szenario, Messcode und Browser dieselben sind; `--frisch` fährt ihn neu. Ein einzelner
     Fall: `--nur=<text>`. Mit `store: { auto: 1 }` startet ein Fall mit gespeicherten Einstellungen; so laufen auch
     Szenarien ohne Bot (Vorbild: der letzte Fall in `schuss.mjs`, er startet mit Enter und schaltet die Musik ab,
     weil sie nach der echten Uhr geht).
   - Gemessen werden seit 3b auch die **Töne** (welcher, womit, in welcher Reihenfolge). `h.heard('zap')` sagt im
     Szenario, wie oft einer kam.
   - Seit 3c misst er auch **das Bild**: jeden Zeichenaufruf mit allen Werten (ungerundet), jedes Licht, Grundlicht,
     Kamera, Farbstimmung und alles, was `r.render` bekommt, in einer Prüfsumme, die die Reihenfolge merkt – in jedem
     Bild aus `frames` und zusätzlich nach jedem `update`-Schritt und jedem `eval`. Wirklich gemalt wird nur, wovon
     ein Foto kommt (`--voll` malt alles). Im Szenario: `h.drawn('saw0')`, `h.lit(…)`, `h.paint()`; aus
     `lib/trupp.mjs` `zeigt(wenn, wert)` und `licht(radius, [r, g, b])`: sie schlagen fehl, wenn das Erwartete nicht im
     Bild ist.
   - Wer Messcode oder ein Szenario ändert, fährt den alten Stand einmal neu (die Ablage hängt daran).
   - Der Rauchtest nimmt Namen von Fällen (`npm run smoke -- sim-gruft bild-gruft …`): auf drei Prozesse verteilt
     braucht er ca. 55 statt 87 Sekunden. Nachzählen, dass zusammen 32 Fälle „ok“ melden.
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
   Vor 3b, 3c und 3d geprüft. Der letzte liegengebliebene, `claude/pensive-gates-bop459` (Touch-Steuerung), ist seit
   `1e70df0` drin (siehe Stufe 3d).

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

## Stufe 3c: `draw()` (erledigt)

`Game.draw()` rechnet Grundlicht und Blickrichtung aus und ruft dann jedes Stück an seiner alten Stelle, je eine Zeile:
erst die Lichter, dann alles, was zu sehen ist. Vorbild ist `src/game/weapons/blades.ts`.

| Datei | Was | früher in `draw()` |
|---|---|---|
| `weapons/gun.ts` | `lights` | Mündungslicht |
| `weapons/blades.ts`, `wisps.ts`, `vortex.ts`, `missiles.ts` | `lights`, `draw` | Sägeblätter, Geister, Schlünde, Geschosse der Sonderwaffen |
| `ai/toad.ts` | `lights`, `drawPuddles`, `drawGlobs` | Pfützen (unter den Monstern) und Galle im Flug (nach den Geschossen) |
| `ai/flayer.ts` | `draw` | Haken und Kette |
| `ai/shots.ts` | `lights`, `draw` | Geschosse der Brut |
| `ai/lord.ts` | `lights`, `draw` | sein eigenes Leuchten, die Glutsäulen |
| `draw/brood.ts` | `broodLights`, `drawBrood` | Monster samt Fürst (knapp 290 Zeilen am Stück), `BAT_FLAP`, `TOXIC_TINT`, `FRENZY_TINT`, `FROST_TINT` |
| `draw/lamps.ts` | Klasse `Lamps` (`game.lamps`): `reach`, `lights`, `draw` | Lichter der Arena und „Dekoration“; `lightRank` → `lamps.rank` |
| `draw/loot.ts` | `altarLoot`, `lootLights`, `drawLoot`, `drawAltarBeam` | Pickups, was am Altar wartet, seine Lichtsäule |
| `draw/effects.ts` | `ringLights`, `flashLights`, `drawDecals`, `drawTracers`, `drawArcs`, `drawRings`, `drawFlashes` | Ringe, Feuerbälle, Blutflecken, Leuchtspuren, Kettenblitze (würfeln) |
| `draw/theme.ts` | `themeOf` | `theme`, `moonTheme`, `BLOOD_MOON`; `Game.theme()` ruft es |

- **Muster:** Parameter nur, was gebraucht wird, immer in der Folge `r, cam, time, rx, rz`; Lichter bekommen
  `L: LightSet`. Schalter auf die Arena (`if (A.hasStorm)`) bleiben in `Game.draw()`. In `draw/` ist alles ohne Zustand
  eine Funktion `f(g: Game, …)`; nur `Lamps` ist eine Klasse, weil sie sich die sortierten Abstände merkt.
- `SOUL` und `CANDLE` liegen jetzt in `common.ts` (`hud.ts` und `draw/` lesen sie). Wieder privat sind `GHOST_LIFE`,
  `PULL_R`, `PULL_CORE`, `SHOT_SPRITES`, `GLOB_R`, `OMEN_BURN`.
- `game.ts` importiert `draw/` zuletzt, nach den Waffen (Fallstrick 2). `draw/` importiert keinen Wert aus `game.ts`.

**Geprüft** am Ende von 3c gegen `fbbde5a`: Rauchtest 32 von 32 (Grundlinie unverändert), alle 285 Fälle aus den 36 Dateien
in `scripts/szenarien/` gleich, auch in jedem Zeichenaufruf und jedem Licht. Dazu mechanisch verglichen: setzt man die
neuen Rümpfe wieder in `draw()`, `theme()` und `moonTheme()` ein, steht Zeile für Zeile der alte Text da (ohne
Kommentare); alle Festwerte haben denselben Ausdruck. Gegenprobe an den neuen Orten: 27 einzeln geänderte Werte melden
alle ANDERS (der Blutmond nur dort, wo er scheint: `fuerst`, `zeichnen` „Funke des Sturmfürsten“), ebenso jedes
vertauschte Nachbarpaar in `draw()`. Ausgenommen sind nur die vier Zuweisungen an `L.glow…`, deren Folge egal ist, und
Stücke, die nie in derselben Arena laufen (Sturm, Schnee und Glut; Laser und Türen; Siegel und Gitter).
Von `draw/` und den neuen Methoden ist jede Zeile gelaufen, bis auf eine Absicherung (`|| 1` beim Blick des Basilisken).

**Aufgefallen, nicht geändert:** nichts Neues am Spiel. Im Code: `drawBrood` ist 1:1 umgezogen und darum mit knapp 290 Zeilen
ein großer Brocken geblieben; wer es teilen will, findet die Nahtstellen an den Kommentaren (Haltung, Ton, Schein je Art, Bild,
Sterne, Banner, Mal, Schatten).

## Stufe 3d: `boot()` (läuft, letzter Teil)

**Stand:** Schritt 1 bis 3 sind erledigt, das Muster (`src/bot.ts`) ist zur Bestätigung vorgelegt.

Leitidee: `App` hält den gemeinsamen Stand (`mode`, `game`, `sel` …), je Sache eine kleine Datei; `main.ts` behält den
Aufbau und die Hauptschleife. Was eigenen Stand hat, wird eine Klasse, der Rest `f(app, …)`.

| Schritt | was | wohin |
|---|---|---|
| 1 ✔ | Messung: Speicher, Touch-Ebene, Ablauf (Töne, Aufrufe, `mode`), echte Eingaben | `scripts/diff-lauf.mjs` |
| 2 ✔ | Szenarien für Menüs, Steuerung und Bot | `scripts/szenarien/menues.mjs`, `bot.mjs` |
| 3 ✔ | Bot | `src/bot.ts` |
| 4 | Prüfhilfen (`?debug=art`, Testschalter, `?sim`, `?zoo`, `?at`, `?gitter`), davor das Szenario `pruefhilfen.mjs` | `src/dev/art.ts`, `switches.ts`, `sim.ts`, `zoo.ts` |
| 5 | Speicher und Einstellungen (Regler, Schalter; Lesereihenfolge beibehalten) | `src/app/store.ts`, `settings.ts` |
| 6 | Bestwerte, Freischaltungen, Hinweise | `src/app/progress.ts`, `lore.ts` |
| 7 | gemeinsamer Stand, `load`, `start`, `select`, `setDiff`, `toTitle`, `pause` | `src/app/app.ts` |
| 8 | Zustände der Hauptschleife (je ein Commit), Steuerung des Menschen, globale Tasten | `src/app/menus/`, `play.ts`, `controls.ts` |
| 9 | Bild (Kamera, Helm, `Ui`, Touch-Ebene) und Klang der Arena | `src/app/picture.ts`, `ambience.ts` |
| 10 | alle Szenarien, Lücken, README, diese Datei löschen | |

**Aufgefallen, nicht geändert:** `record()` speichert den Bestwert auch für den Bot (`?bot`), während Zeit, Freischaltung
und Arena mit `!bot` geschützt sind. Beim Start entstehen zwei `Game`: die erste wird sofort durch `load(sel)` ersetzt (das
muss wegen der Zufallsfolge so bleiben). Mit Gamepad steht „START“ im Pausemenü leicht über „WEITERSPIELEN“.

Ausgangsstand ist `1e70df0`: das Ende von 3c (`e772c0b`) mit der Touch-Steuerung (danach kam nur noch diese Datei). Nach
3d ist der Umbau fertig, und diese Datei wird gelöscht.

**Vorab erledigt: die Touch-Steuerung** (`claude/pensive-gates-bop459`, gemergt). `src/touchpad.ts` (`TouchLayer`) legt auf
Mobilgeräten Stick, Zielfläche und Knöpfe als HTML über das Bild; `boot()` erzeugt sie nach `input` und ruft je Bild
`touchPad.update(…)`, gleich nach dem HUD. Dabei angepasst: der Ring des Sticks folgt dem Regler „Laufen“
(`input.stickRadius`), der Tipp auf die Munitionsanzeige bleibt, Knöpfe und Zielfläche weichen der Kern-Anzeige aus.
Auf dem Desktop ist alles wie an `e772c0b` (Rauchtest und alle 285 Fälle gleich). Neu in der Grundlinie sind nur die
Bilder `bild-gruft`, `bild-hoelle` und `waffen-kerne`: das Bildchen `touchbtn` ist weg, der Atlas packt sich um, und
einzelne Flecken am Boden werden anders gerundet. Aus demselben Grund melden Differenzläufe gegen Stände davor ANDERS.

`main.ts` 144–1625 (seit `fbbde5a` kam nur die Touch-Steuerung dazu), fast ganz aus inneren Funktionen gebaut, die sich
die Variablen teilen:

| Abschnitt | Zeilen | was er sich mit anderen teilt |
|---|---|---|
| Aufbau: Renderer, Atlas, Ton, Eingabe | 144 (31) | `r`, `audio`, `input`, `touchPad`, `perf`, `bot`, `zoo` – alle |
| Arenen, Bestwerte, Schwierigkeitsgrad, `load` | 175 (45) | `sel`, `dsel`, `shown`, `played`, `best`, `bestTime`, `open`, `game` |
| Einstellungen: Regler, Schalter | 220 (43) | `sl`, `autoFire`, `detail`, `crt`, `fx`, `showFps`, `visor` |
| Stand der Menüs | 263 (27) | `mode`, `menuSel`, `pauseSel`, `pickSel`, `setSel`, `setFrom`, `setPage`, `setDev`, `unlockT`, `denyT` |
| Partie: `start`, `select`, `setDiff`, `checkUnlock`, `record`, `toTitle`, `pause` | 290 (97) | alles davor |
| Einstellungsmenü: `openSettings`, `closeSettings`, `changeSetting` | 387 (55) | Einstellungen, `mode`, `helm` |
| Gesten, Fenster-Ereignisse | 442 (22) | `mode`, `pause`, Menüs |
| **Bot**: `botPath`, `botSafe`, `botDash`, `botControls`, `botFlee`, `botPick` | 464 (376) | nur `g` und eigener Stand (`botSkill`, `botNoise`, `botField`, `botGoal`, `botDir`, `fleeGoal`) |
| Steuerung des Menschen | 841 (25) | `input`, `sl`, `autoFire` |
| Testschalter: `testPerks`, `armTest`, `testBrood`, `testWave` | 867 (48) | nur `params` und `g` |
| `?sim` (Balance) | 916 (150) | Bot, Testschalter, `sel`, `dsel`; setzt `game` |
| `?bot&t=`, `?zoo`, `?at`, `?gitter`, Hinweise laden | 1066 (140) | `game`, Testschalter, Bot |
| Hauptschleife: Hinweise merken, globale Tasten | 1206 (79) | fast alles |
| … Zustände (`switch (mode)`) | 1285 (202) | fast alles |
| … Zeichnen, `Ui` für das HUD, Touch-Ebene, Ton | 1487 (136) | fast alles |

**Vorschlag:**

1. *Muster am Bot:* er ist groß, hängt nur an `g` und hat eigenen Stand – eine Klasse (`src/bot.ts`: `controls(g, dt)`,
   `flee`, `pick`, `skill`). Rümpfe 1:1, die Folge der Zufallszahlen bleibt (`botNoise` würfelt in `botControls`,
   `botPick` beim Segen, dazu `Math.random` in der Segenswahl der Hauptschleife).
2. Testschalter, `?sim`, `?zoo` und die übrigen Prüfhilfen in eine Datei: sie laufen nur mit Schaltern in der Adresse.
3. Einstellungen (Regler, Schalter, Speichern) und Bestwerte (`best`, `bestTime`, `open`, `record`, `checkUnlock`) als
   je ein Stück mit eigenem Stand; dann die Menüs, je Zustand eine Funktion.
4. Zuletzt die Hauptschleife: sie bleibt in `main.ts` und ruft nur noch.

**Worauf es ankommt:**

- `main.ts` lädt `game.ts` vor den Modulen mit Zufall beim Laden (Fallstrick 2): neue Dateien aus `boot()` dürfen
  `mechanics/storm`, `snow`, `hell` nicht vor `game.ts` importieren. `main.ts` importiert heute `BOLT_R` und `METEOR_R`
  von dort, für den Bot; `import { Game }` steht davor, und das muss so bleiben.
- Die Reihenfolge der Schritte in `frame()`: `Math.random` wird auch für das Wackeln der Kamera gezogen
  (`shakeX`, `shakeY`), je Bild zweimal, nach dem Zeichnen.
- Der Rauchtest spielt mit Bot, Zoo und `?sim`; die **Menüs** sieht er kaum. Vor dem Umzug ein Szenario dafür:
  Titel, Arena- und Stufenwahl, Einstellungen (alle Seiten und Geräte), Pause, Segenswahl, Tod, zurück in den Titel –
  mit Tasten, mit Klicks und mit Berührungen (Playwright mit `hasTouch`). Vorbild ist der letzte Fall in `schuss.mjs`
  (startet mit Enter, ohne Bot). Der Differenzlauf misst dabei schon jeden HUD-Aufruf und die Töne; **dazu nehmen**
  sollte er, was in `localStorage` landet (Einstellungen, Bestwerte, Freischaltungen), und was `touchPad.update` bekommt.
- `window.game` (`?debug`) und `__neongruft` sind die Griffe der Prüfwerkzeuge: sie müssen bleiben.

**In `main.ts` nie gelaufen** (Rauchtest und alle Szenarien, Ende von 3c; die Zeilen stehen nach einem Lauf mit
`--abdeckung` in `smoke-out/abdeckung.txt`), hier nach Sache:

- Titel und Menüs: `select`, `setDiff`, gesperrte Arena, `toTitle`, `pause`, `openSettings`, `closeSettings`,
  `changeSetting`, `setSlider`; von der Hauptschleife die Zustände `paused` und `settings` ganz, `title`, `choice` und
  `dead` bis auf den Weg des Bots bzw. den Start mit Enter
- Freischalten der nächsten Arena (`checkUnlock`), Vollbild (`F`), Pause beim Verlassen des Fensters
- globale Tasten: `C` (Röhre), `V` (Visier), Empfindlichkeit, `O`; Klicks auf Pfeile, Regler, Reiter
- die Hälfte der Steuerung (`humanControls`: Tasten zum Laufen und Drehen)
- Prüfhilfen: `?debug=art`, `?flucht` (`botFlee`), `?at`, `?gitter=zu`, `?kern` im Zoo, einzelne Zweige
  von `?ohne`, `?rotte`, `?elite`

**Ablauf** (hat sich in 3a bis 3c bewährt): Plan zeigen; Messung und Szenario zuerst; am kleinsten Stück das Muster
vormachen und bestätigen lassen; dann ein Stück pro Commit, nach jedem `tsc`, Rauchtest und das passende Szenario gegen
den Ausgangsstand; nach jedem Umzug die alten Rümpfe aus git mit den Umbenennungen gegen die neuen vergleichen (kleines
Skript, nicht im Repo) – das findet, was kein Lauf erreicht. In 3c setzte das Skript die neuen Rümpfe wieder in `draw()`
ein und verlangte denselben Text wie im Ausgangsstand. Auch das Umziehen selbst geht am sichersten per Skript. Am Ende
alle Szenarien fahren, dann diese Datei löschen und in der README nachziehen, was sich verschoben hat.
