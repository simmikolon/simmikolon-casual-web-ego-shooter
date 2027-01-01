// Die Brut: alle, denen man begegnet, in der Reihenfolge, in der man ihnen begegnet – und zuletzt die sieben Fürsten. Was über sie im Raum
// der Brut steht (hud/brut.ts); gezeigt und erlegt werden sie in schau.ts.
import type { ArenaDef } from '../arena-def';
import { ENEMIES, type EType } from './enemies';
import { LORD } from './waves';

export interface Kin {
  type: EType;
  /** Unter diesem Namen wird gezählt, wie viele man erlegt hat (Game.bag) */
  key: string;
  /** Fürst: welcher (ArenaDef.bossKind; beim Gruftfürsten fehlt er) */
  lord?: ArenaDef['bossKind'];
  name: string;
  /** wer er ist ... */
  alias: string;
  /** ... wo man ihn trifft ... */
  from: string;
  /** ... und wie man ihn übersteht (zwei Zeilen zu 29 Zeichen) */
  tip: string;
  /** So viele Schüsse hält er im Raum der Brut aus */
  shots: number;
  /** So weit steht die Kamera weg (Schritt); fehlt es, richtet es sich nach seiner Größe */
  far?: number;
}

const kin = (type: EType, name: string, alias: string, from: number | string, shots: number, tip: string, far?: number): Kin => ({
  type,
  key: type,
  name,
  alias,
  from: typeof from === 'number' ? 'FROM WAVE ' + from : from,
  tip,
  shots,
  far,
});
const lord = (kind: ArenaDef['bossKind'], name: string, alias: string, from: string, tip: string): Kin => ({
  ...kin('lord', name, alias, from, 7, tip),
  key: 'lord.' + (kind ?? 'gruft'),
  lord: kind,
});

export const BROOD: readonly Kin[] = [
  kin('grunt', 'GHOUL', 'CORPSE EATER WITHOUT A BELLY', 1, 3, 'WHEN IT RAISES ITS CLAWS, TAKE A STEP BACK.'),
  kin('skull', 'CORPSE CANDLE', 'THE WICK STILL BURNS', 2, 1, "ONE HIT IS ENOUGH. DON'T WAIT UNTIL IT BITES."),
  kin('imp', 'IMP', 'HALF ROOT, HALF MAW', 2, 1, 'ONE IS NOTHING. BUT IT NEVER COMES ALONE.'),
  kin('spitter', 'GARGOYLE', 'BROKEN OFF THE CLOISTER', 3, 3, 'WHEN ITS CHEST LIGHTS UP, DODGE THE BILE.'),
  kin('leaper', 'HELLHOUND', 'OFF THE CHAIN', 3, 3, 'WHEN IT CROUCHES, SIDESTEP: IT FLIES RIGHT PAST YOU.'),
  kin('bat', 'BLOODWING', 'STARVING EVER SINCE IT DIED', 3, 2, 'AFTER THE SHRIEK IT DIVES. SHOOT IT OUT OF THE AIR.'),
  kin('bloater', 'BLOATER', 'A CELLARER FULL OF HELLFIRE', 4, 3, 'SHOOT HIM WHILE HE STANDS AMONG THE OTHERS.'),
  kin('marauder', 'MARAUDER', 'MERCENARY WITH HORN AND HOOF', 4, 4, 'WHEN THE POWDER HISSES IN THE PAN, SWERVE.'),
  kin('familiar', 'BOTTLE FIEND', 'FRESH OUT OF THE BOTTLE', 'FROM THE MARAUDER', 2, 'IT STABS AS IT LEAPS. KEEP MOVING.'),
  kin('pyro', 'PYREFIEND', 'STEPPED DOWN FROM THE STAKE', 4, 3, 'HIS FIRE BURNS THE HORDE TOO. PUT THEM IN BETWEEN.'),
  kin('thief', 'CUTPURSE', 'A SACK FULL OF LOOT', 4, 2, 'KILL HIM BEFORE HE SINKS INTO THE GROUND.'),
  kin('wraith', 'WRAITH', 'AN EMPTY COSTUME, DANCING', 5, 3, 'NO WALL CAN STOP IT. KILL IT FIRST.'),
  kin('revenant', 'REVENANT', 'LOST HIS LAST BATTLE', 5, 3, 'SMASH HIS BONES, OR HE RISES AGAIN.'),
  kin('maw', 'RIBMAW', 'ITS RIBS ARE THE TEETH', 5, 5, 'WHEN ITS CHEST GAPES OPEN, SHOOT INSIDE.'),
  kin('brute', 'COLOSSUS', 'NOT BURIED DEEP ENOUGH', 6, 6, 'WHEN THE TOMBSTONE GOES UP, STAY OUT OF REACH.'),
  kin('toad', 'PLAGUE TOAD', 'CROWN GROWN INTO HER SKULL', 6, 4, 'RUN OUT OF THE RING AND STAY OUT OF THE PUDDLE.'),
  kin('rattler', 'RATTLEBONES', 'BONES WITH A MACHINE GUN', 6, 3, "WHEN IT RACKS THE BOLT, KEEP RUNNING. DON'T TURN BACK."),
  kin('ringer', 'BELLRINGER', 'THE TOWER IS ON HIS BACK', 7, 4, 'HIS BELL DRIVES THEM ALL MAD. KILL HIM FIRST.'),
  kin('alb', 'NIGHTMARE', 'YOUR ALARM IS TICKING', 7, 3, 'YOU BARELY SEE IT. WHEN YOU HEAR IT HISS, DASH AWAY.'),
  kin('basilisk', 'BASILISK', "DON'T LOOK IT IN THE EYES", 8, 4, 'WHEN IT STARES, GET BEHIND A WALL BEFORE YOU BURN.'),
  kin('banshee', 'BANSHEE', "SHE DOESN'T WEEP FOR YOU", 9, 4, 'HER SCREAM HUNTS YOU. SHOOT IT DOWN.'),
  kin('flayer', 'FLAYER', 'NOT ONE SCRAP OF SKIN IS HIS', 10, 6, 'WHEN THE HOOK SPINS, SIDESTEP, OR HE HAS YOU.'),
  lord(undefined, 'CRYPT LORD', 'ONLY THE FACE CASTS SPELLS', 'IN THE CLOISTER', 'SLIP THROUGH THE GAPS IN HIS RING OF CURSES.'),
  lord('ash', 'ASH LORD', 'CHARRED, NOT BURNED OUT', 'IN THE EMBER CRYPT', 'NEVER STAND STILL: LAVA ERUPTS BENEATH YOU.'),
  lord('bone', 'BONE LORD', 'WEARS HIS BONES OUTSIDE', 'IN THE OSSUARY', 'WHEN HE CALLS HIS CORPSE CANDLES, THE GATES SHIFT.'),
  lord('storm', 'RAVEN LORD', "THE WHEEL DIDN'T KILL HIM", 'AT THE RAVENSTONE', 'WHEN HE CALLS THE LIGHTNING, GET OUT OF THE WATER.'),
  lord('hell', 'HELL LORD', 'THE MOST MASSIVE OF THEM ALL', 'IN HELL', 'WHEN THE CINDERSTORM RAGES, GET UNDER A ROOF.'),
  lord('mist', 'MIST LORD', 'THE FOREST GROWS OUT OF HIM', 'IN THE MIST GORGE', 'WHEN THE MIST TIDE COMES, RUN TO THE LAVA: IT STAYS CLEAR.'),
  lord('sun', 'SUN EATER', 'ONE SUN WAS NOT ENOUGH', 'IN THE SUNGRAVE', 'WHEN HE SUMMONS THE PULL, GET BEHIND A WALL.'),
];

/** Wie viele der Grenzen v überschreitet – und eins dazu: 1 bis 5 */
const rate = (v: number, steps: readonly number[]): number => 1 + steps.filter((s) => v > s).length;

/** Leben, Tempo und Schaden in Fünfteln, abgelesen an den Werten, mit denen gekämpft wird (0: Er tut einem selbst nichts) */
export function traits(k: Kin): { life: number; pace: number; harm: number } {
  const d = ENEMIES[k.type];
  return {
    life: rate(k.type === 'lord' ? LORD.hp : d.hp, [2, 4, 9, 25]),
    pace: rate(d.speed, [1.8, 2.4, 3.1, 4]),
    harm: d.damage > 0 ? rate(d.damage, [8, 10, 14, 20]) : 0,
  };
}
