// Testschalter in der Adresse (README, „Hilfen zum Testen“): was ?bot, ?zoo und ?sim einer Partie mitgeben.
import type { Bot } from '../bot';
import { IDLE } from '../app/controls';
import { CORES, relicOnly, WEAPONS, type CoreKind, type WeaponKind } from '../game/data/arms';
import { ENEMIES, MARKS, SQUADS, type EType, type Mark } from '../game/data/enemies';
import { MUTATORS, PERKS, type MutId, type PerkId } from '../game/data/perks';
import { PACTS, type PactId } from '../game/data/pacts';
import { DIFFICULTIES, inArena } from '../game/difficulty';
import type { Game } from '../game/game';
import { ARENAS } from '../game/arenas';
import { arenaOf, towerOf } from '../game/rules';
import { RELIC_CORES } from '../game/weapons/relic';
import { params } from '../params';

// ?waffen=neu: in jeder Arena trägt man das Relikt, ?waffen=alt: in keiner – zum Vergleichen, solange beide nebeneinander
// bestehen (docs/waffensystem.md)
const waffen = params.get('waffen');
if (waffen === 'neu' || waffen === 'alt') for (const d of ARENAS) d.relic = waffen === 'neu';

/** Zum Testen: ?perk=vamp,ward gibt der Partie diese Segen gleich mit. */
const given = new WeakSet<Game>();
export const testPerks = (g: Game): void => {
  if (given.has(g)) return;
  given.add(g);
  for (const id of (params.get('perk') ?? '').split(',')) if (id in PERKS) g.takePerk(id as PerkId);
};
/**
 * Zum Ausprobieren, auch ohne ?bot. Im Turm hat man von Anfang an in jeder Hand eine Pistole (?doppel), die Flinte (?flinte) oder
 * die Maschinenpistole (?mp, ?mp=2: in jeder Hand eine). In den Arenen bleibt das Relikt auf einer Stufe, gleich wie heiß es ist
 * (?wuchs=4: mit einem Kern erwacht es), ein Kern steckt darin (?kern=arc), und mit ?perk=twin,calm kommen Segen dazu.
 */
export const testArms = (g: Game): void => {
  const A = g.rules.arsenal;
  if (params.has('doppel')) A?.pistol.pair(true);
  if (params.has('flinte')) A?.arm('kaliber12');
  if (params.has('mp')) A?.arm('neun');
  if (params.get('mp') === '2') A?.arm('neun');
  const { relic } = g.rules;
  if (!relic) return;
  testPerks(g);
  if (params.has('wuchs')) relic.growTo(Number(params.get('wuchs')) || 3);
  const core = coreFor(g);
  if (core) {
    g.giveCore(core);
    // (&kern allein legt ihn nur hinein – am Altar kommen trotzdem alle)
    g.onlyCore = null;
  }
};
/** Zum Testen: ?kern=saw – es gibt nur noch diesen Kern (null: alle im Wechsel). */
const testCore = ((k) => (k in CORES ? (k as CoreKind) : null))(params.get('kern') ?? '');
/** ... sofern er in das passt, was man in dieser Partie trägt */
export const coreFor = (g: Game): CoreKind | null => (testCore && (g.rules.relic ? RELIC_CORES.some((k) => k === testCore) : !relicOnly(testCore)) ? testCore : null);
// ?waffe=rocket: diese Sonderwaffe liegt gleich in der Hand, und es kommt keine andere; ?waffe=aus: gar keine
const testArm = ((k) => (k in WEAPONS ? (k as WeaponKind) : null))(params.get('waffe') ?? '');
const noArms = params.get('waffe') === 'aus';
export const armTest = (g: Game, give: boolean): void => {
  g.arms.none ||= noArms;
  g.arms.only = testArm;
  if (testArm && give && !g.arms.none) g.arms.take(testArm);
};
/** Zum Testen: ?nur=toad lässt nur diese Art nachkommen, ?ohne=wraith,marauder lässt diese Arten weg. */
export const testBrood = (g: Game): void => {
  const only = params.get('nur') ?? '';
  if (only in ENEMIES && only !== 'lord') g.director.only = only as EType;
  for (const id of (params.get('ohne') ?? '').split(',')) if (id in ENEMIES) g.director.banned.add(id as EType);
};
const testMut = ((k) => (k in MUTATORS ? (k as MutId) : null))(params.get('mut') ?? '');
/** Zum Ausprobieren, auch ohne ?bot: ?mut=dark stellt jede Welle unter dieses Vorzeichen. */
export const testOmen = (g: Game, id = testMut): void => {
  const R = arenaOf(g);
  if (R) R.always = id;
};
/**
 * Zum Testen: ?mut=dark stellt auch die laufende Welle unter diesen Mutator, ?elite zeichnet alle Monster,
 * ?dieb schickt sofort einen Langfinger, ?rotte=wache eine Rotte (ohne Namen: irgendeine).
 */
export const testWave = (g: Game): void => {
  if (testMut) {
    testOmen(g);
    arenaOf(g)?.setMutator(testMut);
  }
  if (params.has('dieb')) g.thief.appear();
  const rotte = params.get('rotte');
  if (rotte !== null) g.squads.send(rotte in SQUADS ? rotte : undefined);
  const mark = params.get('elite');
  if (mark !== null) for (const e of g.enemies) g.brood.brand(e, mark in MARKS ? (mark as Mark) : undefined);
  // &taumel: alle, die gerade da sind, taumeln und leuchten – bereit für den Gnadenstoß
  if (params.has('taumel')) for (const e of g.enemies) if (e.type !== 'lord' && !e.def.minor) g.mercy.begin(e);
  // &front: die Gewitterfront der Sturmfeste zieht gleich auf (&front=N: sie tobt N Sekunden)
  if (params.has('front') && g.arena.hasStorm) g.storm.start(2.5, Number(params.get('front')) || 12);
  // &whiteout: über der Frostwarte bricht gleich das Schneetreiben los (&whiteout=N: es tobt N Sekunden)
  if (params.has('whiteout') && g.arena.hasSnow) g.snow.start(Number(params.get('whiteout')) || 12);
  // &funkensturm: über der Hölle bricht gleich der Funkensturm los (&funkensturm=N: er tobt N Sekunden)
  if (params.has('funkensturm') && g.arena.hasEmbers) g.hell.start(2.5, Number(params.get('funkensturm')) || 12);
  // &siegel=auf: alle Eissiegel der Frostwarte sind schon gebrochen
  if (params.get('siegel') === 'auf') g.seals.openAll();
  // &alarm: im Tech-Labor heult gleich der Alarm, dann ist abgeriegelt (&alarm=N: N Sekunden lang)
  if (params.has('alarm')) g.lab.startLockdown(2.5, Number(params.get('alarm')) || 12);
  // &strahl: der Maschinenfürst (so einer da ist) zündet den Schneidstrahl – &strahl=heiss: er brennt schon
  if (params.has('strahl')) g.lab.castSweep(params.get('strahl') === 'heiss');
  // &nebel: in der Nebelklamm kündigt sich gleich die Nebelflut an (&nebel=N: sie steht N Sekunden)
  if (params.has('nebel')) g.mist.start(2.5, Number(params.get('nebel')) || 15);
  // &finsternis: über der Totenuhr verfinstert sich gleich der Mond, der Kristall zieht weiter (&finsternis=2: ins Pendelhaus, 3: in die Sternwarte …)
  if (params.has('finsternis') && g.arena.def.watch) g.watch.eclipse.start(2.5, Number(params.get('finsternis')) - 1);
};

/** Was kommen darf (?kern, ?waffe, ?nur, ?ohne), gilt von der ersten Sekunde an – in die Hand gibt das noch nichts. */
export const testLimits = (g: Game): void => {
  // ?welle=8: die Partie beginnt mit der achten Welle
  g.wave = Math.max(0, Math.floor(Number(params.get('welle') ?? 1) || 1) - 1);
  // ?pakt=glass: so oft der Altar ihn anbieten dürfte, steht die Welle unter diesem Pakt, samt Lohn
  const pakt = params.get('pakt') ?? '';
  if (pakt in PACTS) g.pact.always = pakt as PactId;
  // ?grund=3: Grundschwierigkeit der Arena, statt der aus ARENA_GRADE
  if (params.has('grund')) g.diff = inArena(DIFFICULTIES.find((d) => d.id === g.diff.id)!, Number(params.get('grund')) || 0);
  testBrood(g);
  g.onlyCore = coreFor(g);
  armTest(g, false);
};

/** ?sieg: eine Partie, die gleich dazu benutzt wird, das Ende anzusehen – was sie bringt, wird nicht gemerkt */
export const testWon = params.has('sieg');
/**
 * ... die letzte Welle ist geschafft, die Arena bezwungen, das Tor geht auf (im Turm geschieht nichts); ?sieg=3: und zwar
 * schon vor drei Sekunden.
 */
export const testWin = (g: Game): void => {
  const arena = testWon ? arenaOf(g) : null;
  if (!arena) return;
  g.enemies.length = 0;
  g.wave = g.cleared = arena.waves;
  g.director.phase = 'rest';
  g.notes.hush();
  arena.win();
  for (let i = 0; i < Number(params.get('sieg')) * 60; i++) g.update(1 / 60, { mx: 0, mz: 0, turn: 0, fire: false, alt: false, dash: false });
};

/** Für Tests: ?bot&t=45 spult 45 Spielsekunden vor – samt allem, was die Adresse der Partie mitgibt. */
export const skipAhead = (g: Game, pilot: Bot): void => {
  testPerks(g);
  testLimits(g);
  // ?boss: der Fürst erwacht sofort (danach lässt sich mit t=... in den Kampf vorspulen)
  if (params.has('boss')) g.director.heraldBoss();
  const ff = Number(params.get('t') ?? 0);
  // (was vorgespult wird, läuft noch ohne das Vorzeichen: testWave stellt es danach)
  testOmen(g, null);
  for (let i = 0; i < ff * 60 && !g.dead; i++) {
    g.update(1 / 60, pilot.controls(g, 1 / 60));
    pilot.pick(g);
  }
  if (params.has('hurt')) g.hurt(20, g.x + 1, g.z);
  testWave(g);
  // ?kern=pull: dieser Kern ist geladen, und es kommt kein anderer mehr
  const core = coreFor(g);
  if (core) g.giveCore(core);
  armTest(g, true);
  testWin(g);
  // ?segen: zeigt die Segenswahl, ohne dass der Bot sie gleich trifft
  if (params.has('segen')) g.choice = ['vamp', 'thorn', 'phoenix'];
};

/** Für Sichtprüfungen: &tueren=auf öffnet im Turm alle verriegelten Flügel (ohne ihre Posten) */
export const openWings = (g: Game): void => {
  if (params.get('tueren') === 'auf') towerOf(g)?.way.openAll();
};

/** Für Sichtprüfungen: &at=16,27,-90 stellt den Spieler an diese Stelle (x, z, Blickrichtung in Grad) */
export const standAt = (g: Game): void => {
  const at = (params.get('at') ?? '').split(',').map(Number);
  if (at.length >= 2 && at.every(Number.isFinite)) {
    g.place(at[0], at[1], at.length > 2 ? (at[2] * Math.PI) / 180 : g.yaw);
    // ... und was dem Spieler folgt, kommt nach: die Lampe geht an, Türen fahren auf
    if (g.arena.hasDark || g.rules.gloomy || g.arena.doors.length > 0) for (let i = 0; i < 45; i++) g.update(1 / 60, IDLE);
  }
};

/** ... und &gitter=zu lässt alle Fallgitter herab (bis zum nächsten Wechsel) */
export const dropGates = (g: Game): void => {
  if (params.get('gitter') === 'zu') {
    for (const gate of g.arena.gates) {
      g.arena.setGate(gate, true);
      gate.pos = 0;
    }
  }
};
