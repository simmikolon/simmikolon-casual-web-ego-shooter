# Umbau: Übergabe für Stufe 3b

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
- **Nachgezogen:** zwei Branches, die vor Stufe 1 abgezweigt und nie in den Haupt-Branch
  gekommen waren: `claude/zealous-noether-g9h81k` (Balance: Pforten erst als Front, Zorn flacht
  ab) und `claude/pensive-meitner-y1vzg9` (neue Brut: das Grauen, die Wichte, der Schwarm).
  Gemergt, nicht neu geschrieben. Was der Umbau verschoben hatte, steht an seinem neuen Platz:
  Tabellen in `data/enemies.ts`, Typen in `entities.ts`, `S_DOWN` in `common.ts`, Beimischungen
  in `arenas/*.ts`, Blutschwingen über den Schranken in `mechanics/lab.ts` und im Funkensturm in
  `mechanics/hell.ts`. Die Grundlinie stammt jeweils aus dem Originalstand ohne Umbau (bei der
  neuen Brut: beide Branches zusammen im alten Code); der umgebaute Stand trifft sie genau, dazu
  Differenzläufe gegen dieselben Stände.

`game/game.ts` hat noch ca. 4 130 Zeilen (vor Stufe 2 ca. 10 100, vor Stufe 3a ca. 7 850). Davon sind
ca. 310 Zeilen Tuning-Konstanten, der Rest ist die Klasse `Game` (ab Zeile ~360); `draw()` allein hat
ca. 830.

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
   - Die Szenarien liegen in `scripts/szenarien/`: je Mechanik und je KI-Klasse eine Datei, dazu
     `brut.mjs` für die neue Brut und die Balance; Helfer (einen Trupp aufstellen, töten, ablesen) in
     `lib/trupp.mjs`. Ihre Pfade haben Alternativen (`neu|alt`), sie laufen also auch gegen Stände vor
     Stufe 2 bzw. 3a. Beim nächsten Umzug die neuen Pfade **vorn** ergänzen, die alten stehen lassen.
   - Alle fahren (`<alter Stand>` = der Ausgangsstand der Stufe), vier zugleich:
     `ls scripts/szenarien/*.mjs | xargs -P 4 -I{} node scripts/diff-lauf.mjs {} <alter Stand>`
     (ca. 20 Minuten auf 4 Kernen). Derweil nichts in `src/` und `scripts/` ändern: der Arbeitsstand wird
     live ausgeliefert.
   - Ein Szenario, das sich im Zoo abspielt, misst nichts: dort steht die Zeit still. Ohne `&bot` läuft
     sie nur in den `update`-Schritten, `frames` zeichnet dann bloß.
   - Eine Weiche im Szenario nie nach `g.lord ?? g`: im alten Stand heißt oft eine **Methode** so wie
     heute die Klasse (`lord`, `leaper`, `alb` …), `squads` war eine Zahl. Also
     `typeof g.lord === 'object'` oder gleich `h.call('neu|alt')` / `h.get('neu|alt')`.
   - `nur=`, `ohne=`, `waffe=`, `perk=` und `mut=` in der Adresse greifen nur mit `&bot`, `?zoo` oder `?sim`
     (`main.ts`, `testWave`). Ohne Bot im `eval`-Schritt setzen: `director.only`, `noArms` …
   - „gleich“ heißt nur, dass beide Stände dasselbe tun – auch wenn das Szenario an seinem Zweck
     vorbeiläuft (ein Monster in der Mauer springt nie). Neue Szenarien einmal mit `--zeigen` ansehen;
     `bis()` aus `lib/trupp.mjs` schlägt fehl, wenn der erwartete Augenblick nicht eintritt.
   - Bricht ein Szenario mit „Target crashed“ ab, war der Speicher voll. `brut.mjs` darum ohne `--abdeckung`
     fahren: mit ihr kann der Fall „zorn“ mehrere GB brauchen (auch auf `c96b6d5`), ohne sie rund 215 MB.
   - Zählen, ob jeder Fall ein Ergebnis hat: ein abgebrochener Lauf meldet nur die Fälle davor.
   - Umbenannte Felder in `watch` still prüfen: gibt es den Pfad nicht, steht `undefined` in beiden
     Ständen, und die Messung sagt nichts mehr.
   - Die Prüfsumme zählt Zahlen und Wahrheitswerte des ganzen Spiels zusammen. Ein Feld umzuziehen ist
     neutral, eines dazuzuerfinden oder wegzulassen nicht.
8. **Vor jeder Stufe nach liegengebliebenen Branches schauen.** Zwei Branches mit Features waren
   vor Stufe 1 abgezweigt und nie gemergt; das fiel erst vor dem Merge von Stufe 2 auf. Vorher
   also `git fetch origin` und für jeden Branch
   `git rev-list --count origin/<Haupt-Branch>..origin/<branch>` prüfen und, was fehlt, zuerst
   hereinholen.
   Bewusst liegen geblieben ist in 3a `claude/pensive-gates-bop459` (Touch-Steuerung, ein Commit). Er ändert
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

**Muster** (gilt für 3b weiter):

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
`flowT`). Auch `wailRay`, `popWail` (die Kugeln treffen den Klageschrei) und `quell` (die Entladung löscht
Geschosse) stehen noch dort: das sind Waffen, sie ziehen mit ihnen um.

**Geprüft** am Ende von 3a gegen `c96b6d5`: Rauchtest 32 von 32 (Grundlinie unverändert), alle
200 Fälle aus `scripts/szenarien/` gleich. Dazu ein Textvergleich: die Rümpfe aller umgezogenen und
aller in `Game` gebliebenen Methoden sind dieselben, bis auf Umbenennungen, Aufrufe, die frühen `return` und
die ausgelagerten Stücke (`startWave`, `jostle`, `foot.falls`). In `ai/` bleiben als nie gelaufen nur
Absicherungen übrig: `|| 1` gegen Teilen durch null, ein doppelter Wächter in `crash()` und das letzte
`return 'grunt'` in `pickType()`, das nicht erreichbar ist.

## Plan für die nächsten Sitzungen

Stufe 3a liegt auf dem Haupt-Branch (`claude/admiring-heisenberg-wpxzzj`, Stand `5fb22fd`). Es bleiben drei
Teile, **je einer pro Sitzung**: 3a allein hat eine ganze Sitzung gefüllt, und jeder Teil braucht seinen
eigenen Ausgangsstand und eigene Szenarien.

| | Was | Ausgangsstand | Danach |
|---|---|---|---|
| **3b** | Waffen und Kerne nach `game/weapons/` | `5fb22fd` | `game.ts` ca. 2 800 Zeilen |
| **3c** | `draw()` zerlegen, Zeichnen in eigene Dateien | Ende von 3b | `game.ts` ca. 2 000 Zeilen |
| **3d** | `boot()` in `main.ts` aufteilen | Ende von 3c | Umbau fertig, diese Datei löschen |

Vor 3d ist der Touch-Branch dran (Fallstrick 8): entweder vorher hereinholen, als eigener Schritt außerhalb
des Umbaus, denn er ändert Verhalten, oder aufgeben.

**Ablauf je Teil** (hat sich in 3a bewährt): Plan zeigen, am kleinsten Stück das Muster vormachen und
bestätigen lassen; dann ein Stück pro Commit, nach jedem `tsc`, Rauchtest und das passende Szenario gegen den
Ausgangsstand; nach jedem Umzug die alten Rümpfe aus git mit den Umbenennungen gegen die neuen vergleichen
(kleines Skript, nicht im Repo: Methoden per Regex ausschneiden, `this.` → `g.`, `diff`) – das findet, was kein
Lauf erreicht. Am Ende alle Szenarien, Übergabe nachziehen.

## Stufe 3b: Waffen und Kerne (als Nächstes)

Zeilen: `game.ts` in `5fb22fd`. Vorgeschlagene Reihenfolge; die Entladung ist am kleinsten und setzt das Muster:

| | Datei | Was | Zeilen |
|---|---|---|---|
| 1 | `weapons/discharge.ts` | Entladung: `lance`, `nova`, `discharge`, `shock`, `quell`, `canDischarge`; `dischargeCool`, `discharges`, `novas`, `killMul`, `quiet`, `DISCHARGE_*`, `dischargeRadius`, `NOVA_CHILL` | 2247–2461, 839, 1315 |
| 2 | `weapons/cores.ts` | was die Kerne in die Welt setzen: Splitter (`updateFuses`, `updateShatters`), Geister (`haunt`, `ghostTarget`, `updateWisps`), Sägeblätter (`sawBlocked`, `throwBlade`, `updateBlades`), Schlünde (`openVortex`, `updateVortices`), Blitz (`chain`); ihre Listen, `haunted`. Darf auch in mehrere Dateien und Commits zerfallen | 1876–2246 |
| 3 | `weapons/arms.ts` | Sonderwaffen: `nextArm`, `spawnArm`, `takeArm`, `updateArm`, `armSpent`, `fireShotgun`, `sawCut`, `aimAt`, `solidAt`, `fireMissile`, `updateMissiles`, `missileEnds`; `arm*`, `saw*`, `missiles`, `SG_*`, `CS_*`, `NADE_*`, `PL_*`, `RK_*`, `M_*`, `ARM_*` | 1496–1875 |
| 4 | `weapons/gun.ts` | MG und Uzis: `updateWeapon`, `shoot`, `inSights`, `wailRay`, `popWail`, `fireRay`; `fireCool`, `kicks`, `muzzle`, `twin` … | 1159–1495 |

- **In `Game` lassen**, neben `damage` und `kill`: `explode`, `solidFoe` und `rayHit`, denn alle vier Klassen und
  `mechanics/lab.ts` brauchen sie; `heat` und `level` (Rausch: Brut, HUD und `main.ts` lesen sie); `tracers`,
  `arcs`, `rings`, `flashes` (auch Labor und Unwetter schreiben hinein); `loadCore`, `giveCore`, `nextCore`,
  `altarCore` (Beute).
- Die vier Klassen rufen einander im Kreis (die Entladung setzt Geister und Schlünde frei, der Schuss ruft die
  Entladung und die Sonderwaffe). Das ist kein Hindernis: jede geht über `this.g.<klasse>`, nicht über Importe.
- Von außen: `openVortex` und `explode` ruft `mechanics/lab.ts`, `spawnArm` die Regie, `takeArm` ruft `main.ts`;
  `main.ts` und vor allem `hud.ts` lesen `arm*`, `saw*`, `kicks`, `muzzle`, `twin`.
- Wann eine Sonderwaffe kommt (`ARM_FROM`, `ARM_EVERY`, `ARM_DELAY`), steht schon in `ai/director.ts`.
- Die Waffen würfeln viel. Die Reihenfolge in `update()` – Zünder, Splitter, Geister, Sägeblätter, Schlünde,
  Geschosse – muss bleiben, ebenso die der Abklinguhren am Ende. Schalter wie `if (this.wisps.length)` werden
  das frühe `return` in der Klasse.
- `game.ts` importiert `weapons/` wie die KI **nach** den Mechaniken (Fallstrick 2).

**Prüfung.** Der Bot benutzt alle Waffen, darum läuft fast jede Zeile schon in Rauchtest und Szenarien. Es gibt
aber kein Szenario, das eine Waffe gezielt fährt. Vor dem ersten Umzug anlegen: je Sonderwaffe
(`&bot&waffe=shotgun|chainsaw|launcher|plasma|rocket`) und je Kern (`&bot&kern=…`, Schlüssel von `CORES`) einen
Lauf, der Kern auch mit Entladung. Noch nie gelaufen sind:

- `inSights()` ganz (Auto-Feuer der Touch-Steuerung, `Controls.auto`),
- `discharge()` abgelehnt, weil noch nicht bereit,
- `shock()` gegen Galle im Flug,
- die Kettensäge am Versuchstank (`sawCut`),
- mehr als `GHOST_MAX` Geister, `takeArm()` mit derselben Waffe in der Hand.

## Stufe 3c: `draw()`

3296–4128. Die Abschnitte tragen schon Überschriften (`// ---- Lichter`, `Dekoration`, `Monster`, `Geschosse,
Pickups` …). Erst je Abschnitt eine Methode, dann entscheiden, was in eigene Dateien gehört (`Monster` 286
Zeilen, `Lichter` 196). Reihenfolge der Lichter (Fallstrick 3) und der `Math.random`-Aufrufe beim Zeichnen
(Kettenblitze) zählen mit. Die Töne der Arten (`BAT_FLAP`, `TOXIC_TINT`, `FRENZY_TINT`) stehen nur deshalb noch
in `game.ts`, weil `draw()` sie braucht.

**Hier sind die Lücken größer:** rund 75 Zeilen liefen beim Zeichnen nie, vor allem der Wiedergänger als Gebein
und beim Aufstehen, der entwischende Langfinger, der Haken im Spieler, Lebenslicht und Segen am Boden, Plasma,
der Blick des Basilisken im Augenblick des Brennens. Die Szenarien rechnen diese Lagen zwar durch, zeichnen sie
aber nicht: es fehlen `frames` und `shot` im richtigen Moment.

## Stufe 3d: `boot()`

`main.ts` 142–1617, fast ganz aus inneren Funktionen gebaut, die sich die Variablen teilen: Arenen und Bestwerte,
Einstellungen, der Bot (`bot*`, 461–836, gut abzutrennen), die Testschalter (`testPerks`, `armTest`, `testBrood`,
`testWave`), die Auswertung von `?sim`, die Hauptschleife. Der Bot würfelt (`botNoise`): seine Aufrufe gehören
zur Zufallsfolge des Rauchtests.
