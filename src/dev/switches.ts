// Testschalter in der Adresse (README, „Hilfen zum Testen“): was ?bot, ?zoo und ?sim einer Partie mitgeben.
import type { Bot } from '../bot';
import { IDLE } from '../app/controls';
import { CORES, type CoreKind } from '../game/data/arms';
import { ENEMIES, MARKS, SQUADS, type EType, type Mark } from '../game/data/enemies';
import { WAFFEN, type WaffenId } from '../game/data/arsenal';
import { MUTATORS, PERKS, type MutId, type PerkId } from '../game/data/perks';
import { PACTS, type PactId } from '../game/data/pacts';
import { DIFFICULTIES, inArena } from '../game/difficulty';
import type { Game } from '../game/game';
import { params } from '../params';

/** Zum Testen: ?perk=vamp,ward gibt der Partie diese Segen gleich mit. */
const given = new WeakSet<Game>();
export const testPerks = (g: Game): void => {
  if (given.has(g)) return;
  given.add(g);
  for (const id of (params.get('perk') ?? '').split(',')) if (id in PERKS) g.takePerk(id as PerkId);
};
/**
 * Zum Ausprobieren, auch ohne ?bot: Das Relikt bleibt auf einer Stufe, gleich wie heiß es ist
 * (?wuchs=4: mit einem Kern erwacht es), ein Kern steckt darin (?kern=arc), und mit ?perk=twin,calm kommen Segen dazu.
 */
export const testArms = (g: Game): void => {
  const { relic, arsenal } = g.rules;
  testPerks(g);
  // ?arsenal=alle: alles am Gürtel, und nichts geht aus; ?arsenal=uzi (flinte, pistole): nur die dazu, gleich in der Hand; mit einer 2 dahinter ein Paar
  const will = params.get('arsenal') ?? '';
  const [, art, zwei] = /^([a-z]*?)(2?)$/.exec(will) ?? [];
  if (will === 'alle') arsenal?.alles();
  else if (art in WAFFEN) arsenal?.gib(art as WaffenId, !!zwei);
  if (params.has('wuchs')) relic.growTo(Number(params.get('wuchs')) || 3);
  if (testCore) {
    g.giveCore(testCore);
    // (&kern allein legt ihn nur hinein – am Altar kommen trotzdem alle)
    g.onlyCore = null;
  }
};
/** Zum Testen: ?kern=saw – es gibt nur noch diesen Kern (null: alle im Wechsel). */
export const testCore = ((k) => (k in CORES ? (k as CoreKind) : null))(params.get('kern') ?? '');
/** Zum Testen: ?nur=toad lässt nur diese Art nachkommen, ?ohne=wraith,marauder lässt diese Arten weg. */
export const testBrood = (g: Game): void => {
  const only = params.get('nur') ?? '';
  if (only in ENEMIES && only !== 'lord') g.director.only = only as EType;
  for (const id of (params.get('ohne') ?? '').split(',')) if (id in ENEMIES) g.director.banned.add(id as EType);
};
const testMut = ((k) => (k in MUTATORS ? (k as MutId) : null))(params.get('mut') ?? '');
/** Zum Ausprobieren, auch ohne ?bot: ?mut=dark stellt jede Welle unter dieses Vorzeichen. */
export const testOmen = (g: Game, id = testMut): void => {
  g.rules.always = id;
};
/**
 * Zum Testen: ?mut=dark stellt auch die laufende Welle unter diesen Mutator, ?elite zeichnet alle Monster,
 * ?dieb schickt sofort einen Langfinger, ?rotte=wache eine Rotte (ohne Namen: irgendeine).
 */
export const testWave = (g: Game): void => {
  if (testMut) {
    testOmen(g);
    g.rules.setMutator(testMut);
  }
  if (params.has('dieb')) g.thief.appear();
  const rotte = params.get('rotte');
  if (rotte !== null) g.squads.send(rotte in SQUADS ? rotte : undefined);
  const mark = params.get('elite');
  if (mark !== null) for (const e of g.enemies) g.brood.brand(e, mark in MARKS ? (mark as Mark) : undefined);
  // &taumel: alle, die gerade da sind, taumeln und leuchten – bereit für den Gnadenstoß
  if (params.has('taumel')) for (const e of g.enemies) if (e.type !== 'lord' && !e.def.minor) g.mercy.begin(e);
  // &funkensturm: über der Hölle bricht gleich der Funkensturm los (&funkensturm=N: er tobt N Sekunden)
  if (params.has('funkensturm') && g.arena.hasEmbers) g.hell.start(2.5, Number(params.get('funkensturm')) || 12);
  // &nebel: in der Nebelklamm kündigt sich gleich die Nebelflut an (&nebel=N: sie steht N Sekunden)
  if (params.has('nebel')) g.mist.start(2.5, Number(params.get('nebel')) || 15);
  // &gewitter: am Rabenstein laden sich gleich Räder auf (&gewitter=N: so viele, sonst alle vier)
  if (params.has('gewitter')) g.gewitter.start(Number(params.get('gewitter')) || 4, 2.6);
  // &sog: überm Sonnengrab holt das Schwarze Loch gleich Atem (&sog=N: es zieht N Sekunden)
  if (params.has('sog') && g.sog.on) g.sog.start(2.5, Number(params.get('sog')) || 5);
};

/** ?station=3: ein Level mit Stationen beginnt an der dritten, was davor lag, ist geschafft */
export const testStation = (g: Game): void => {
  if (params.has('station')) g.stations?.jump(Math.floor(Number(params.get('station')) || 1) - 1);
};

/** Was kommen darf (?kern, ?nur, ?ohne), gilt von der ersten Sekunde an – in die Hand gibt das noch nichts. */
export const testLimits = (g: Game): void => {
  // ?welle=8: die Partie beginnt mit der achten Welle
  if (!g.turm) g.wave = Math.max(0, Math.floor(Number(params.get('welle') ?? 1) || 1) - 1);
  // ?pakt=glass: so oft der Altar ihn anbieten dürfte, steht die Welle unter diesem Pakt, samt Lohn
  const pakt = params.get('pakt') ?? '';
  if (pakt in PACTS) g.pact.always = pakt as PactId;
  // ?grund=3: Grundschwierigkeit der Arena, statt der aus ARENA_GRADE
  if (params.has('grund')) g.diff = inArena(DIFFICULTIES.find((d) => d.id === g.diff.id)!, Number(params.get('grund')) || 0);
  testBrood(g);
  testStation(g);
  g.onlyCore = testCore;
};

/** ?sieg: eine Partie, die gleich dazu benutzt wird, das Ende anzusehen – was sie bringt, wird nicht gemerkt */
export const testWon = params.has('sieg');
/**
 * ... die letzte Welle ist geschafft, die Arena bezwungen, das Tor geht auf; ?sieg=3: und zwar
 * schon vor drei Sekunden.
 */
export const testWin = (g: Game): void => {
  if (!testWon) return;
  const { rules } = g;
  g.stations?.jump(g.stations.list.length - 1);
  g.enemies.length = 0;
  if (!g.turm) g.wave = g.cleared = rules.waves;
  g.director.phase = 'rest';
  g.notes.hush();
  rules.win();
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
  // (im Deathmatch ist ein Tod nicht das Ende)
  for (let i = 0; i < ff * 60 && (!g.dead || g.match); i++) {
    g.update(1 / 60, pilot.controls(g, 1 / 60));
    pilot.pick(g);
  }
  if (params.has('hurt')) g.hurt(20, g.x + 1, g.z);
  testWave(g);
  // ?kern=saw: dieser Kern ist geladen, und es kommt kein anderer mehr
  if (testCore) g.giveCore(testCore);
  testWin(g);
  // ?segen: zeigt die Segenswahl, ohne dass der Bot sie gleich trifft
  if (params.has('segen')) g.choice = ['vamp', 'thorn', 'phoenix'];
};

/** Für Sichtprüfungen: &at=16,27,-90 stellt den Spieler an diese Stelle (x, z, Blickrichtung in Grad) */
export const standAt = (g: Game): void => {
  const at = (params.get('at') ?? '').split(',').map(Number);
  if (at.length >= 2 && at.every(Number.isFinite)) {
    g.place(at[0], at[1], at.length > 2 ? (at[2] * Math.PI) / 180 : g.yaw);
    // ... und was dem Spieler folgt, kommt nach: die Lampe geht an, Türen fahren auf
    if (g.arena.hasDark || g.mutator === 'dark' || g.arena.doors.length > 0) for (let i = 0; i < 45; i++) g.update(1 / 60, IDLE);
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
