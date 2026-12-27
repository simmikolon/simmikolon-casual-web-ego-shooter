// Was Gegner fallen lassen: Herzen, Kraftgaben, Kerne, Lebenslichter – wie oft, und wie lange danach nichts mehr.
//
// Von außen: die Regeln rufen falls(), wenn der Spieler einen erlegt hat; Game ruft cool() jedes Bild. Was am Altar
// erscheint, legt Game aus (altarCore, waveReward), die Beute des Fürsten er selbst (ai/lord.ts). Gezeichnet wird
// in draw/loot.ts. Bekommt ein Spiel seine eigene Beute, ist das eine zweite Klasse wie diese.
import type { Enemy, PickupKind } from '../entities';
import type { Game } from '../game';
import { BAT_HEART } from '../ai/bat';
import { LIFE_COOL } from '../common';

/**
 * Mindestabstand zwischen zwei Herzen bzw. Overdrives: viele Kills sollen nicht unbegrenzt
 * heilen. Die Gruft wird mit jeder Welle geiziger (HEART_COOL + Welle * HEART_COOL_WAVE).
 */
const HEART_COOL = 4;
const HEART_COOL_WAVE = 0.2;
/**
 * Kraftgaben fallen selten und reihum: Overdrive, Raureif, Schutzsiegel. So oft lässt ein Kill
 * eine fallen (Irrlichter nie) – und frühestens nach dieser Pause (s).
 */
const POWER_CHANCE = 0.016,
  POWER_COOL = 28;
const POWER_KINDS: PickupKind[] = ['over', 'frost', 'ward'];
/** ... ohne Rausch kein Overdrive */
const POWER_PLAIN: PickupKind[] = ['frost', 'ward'];
/** So viele Schutzsiegel trägt man höchstens */
export const WARD_MAX = 3;
/**
 * Lebenslichter: erlischt das Leben, erlischt stattdessen eine Kerze und man steht mit halbem
 * Leben wieder auf. Wie viele man mitbringt, bestimmt der Schwierigkeitsgrad. Wer welche
 * mitbringt, findet selten auch eine als Beute (oder bekommt eine verlorene vom Fürsten zurück)
 * und trägt höchstens eine mehr als zu Beginn. Die Gruft gibt aber nur so viele her, wie man
 * tragen kann – danach ist Schluss. Auf den Stufen ohne Lebenslicht gibt es keine.
 */
const LIFE_CHANCE = 0.003,
  LIFE_CHANCE_BIG = 0.08,
  LIFE_FIRST = 60;
/** Kernregen: so oft lässt ein Kill einen Kern fallen, frühestens nach dieser Pause (s) */
const CORE_RAIN = 0.22,
  CORE_RAIN_COOL = 2.5;

export class Loot {
  /** > 0: so lange (s) fällt kein Herz, keine Kraftgabe, kein Lebenslicht, kein Kern aus dem Kernregen */
  private heartCool = 0;
  private powerCool = 0;
  lifeCool = LIFE_FIRST;
  private coreRain = 0;
  private powerBag: PickupKind[] = [];
  /** so viele Lebenslichter gibt es in dieser Partie noch */
  lifeStock: number;

  constructor(private readonly g: Game) {
    this.lifeStock = g.livesMax;
  }

  /** Der Spieler kommt aus einer anderen Partie herüber: was schon ausgegeben ist, kommt nicht wieder. */
  inherit(prev: Loot): void {
    this.lifeStock = prev.lifeStock;
    this.lifeCool = prev.lifeCool;
  }

  cool(dt: number): void {
    this.heartCool = Math.max(0, this.heartCool - dt);
    this.powerCool = Math.max(0, this.powerCool - dt);
    this.lifeCool = Math.max(0, this.lifeCool - dt);
    this.coreRain = Math.max(0, this.coreRain - dt);
  }

  /** So lange (s) fällt nach einem Herzen keins mehr */
  private get heartWait(): number {
    const g = this.g;
    return ((HEART_COOL + g.wave * HEART_COOL_WAVE) * g.drought) / this.odds;
  }

  /** Eben gab es Leben auf anderem Weg (mercy.ts): die Gruft wartet so lange wie nach einem Herzen. */
  pause(): void {
    this.heartCool = Math.max(this.heartCool, this.heartWait);
  }

  /** Wie oft Beute fällt: Schwierigkeitsgrad mal Grabräuber */
  get odds(): number {
    return this.g.diff.loot * (1 + 0.4 * this.g.perks.rob);
  }

  /** Der Spieler hat ihn erlegt. Herzen fallen häufiger, wenn es eng wird. */
  falls(e: Enemy): void {
    const g = this.g;
    const d = e.def;
    const lord = e.type === 'lord',
      thief = e.type === 'thief',
      elite = e.mark !== null;
    const big = e.type === 'brute' || lord;
    const odds = this.odds;
    const left = g.hp / g.diff.hp;
    const need = (left < 0.4 ? 0.17 : left < 0.7 ? 0.08 : 0.035) * odds;
    const heartCool = this.heartWait;
    if (lord) {
      // seine Beute fällt erst, wenn er zerborsten ist (siehe lord.dying)
    } else if (big) {
      if (g.rules.crypt) g.drop('core', e.x, e.z, g.nextCore());
      if (this.heartCool <= 0) {
        g.drop('heart', e.x + 0.5, e.z + 0.3);
        this.heartCool = heartCool;
      }
      if (this.powerCool <= 0 && Math.random() < 0.4 * odds) {
        g.drop(this.nextPower(), e.x - 0.5, e.z + 0.3);
        this.powerCool = POWER_COOL;
      }
    } else if (e.type === 'flayer') {
      // an seinem Gürtel hängt, was er anderen genommen hat
      if (this.heartCool <= 0) {
        g.drop('heart', e.x, e.z);
        this.heartCool = heartCool;
      }
    } else if (thief) {
      // sein Sack: ein Kern, ein Herz – und oft eine Kraftgabe
      g.drop('core', e.x, e.z, g.nextCore());
      g.drop('heart', e.x + 0.45, e.z + 0.25);
      this.heartCool = heartCool;
      if (Math.random() < 0.6) {
        g.drop(this.nextPower(), e.x - 0.45, e.z + 0.25);
        this.powerCool = POWER_COOL;
      }
    } else if (this.heartCool <= 0 && Math.random() < (d.minor ? (e.type === 'bat' ? need * BAT_HEART : 0) : elite ? Math.max(need, 0.4) : need)) {
      // (vom Kleinvieh trägt nur die Blutschwinge etwas: sie hat sich vollgesogen)
      g.drop('heart', e.x, e.z);
      this.heartCool = heartCool;
    } else if (!d.minor && this.powerCool <= 0 && Math.random() < POWER_CHANCE * odds) {
      g.drop(this.nextPower(), e.x, e.z);
      this.powerCool = POWER_COOL;
    }
    // Lebenslicht: selten – und nur, solange noch Platz für eine Kerze ist
    if (!lord && !d.minor && this.lifeStock > 0 && g.lives < g.livesMax && this.lifeCool <= 0 && Math.random() < (big ? LIFE_CHANCE_BIG : LIFE_CHANCE) * odds) {
      g.drop('life', e.x + 0.3, e.z - 0.4);
      this.lifeCool = LIFE_COOL;
      this.lifeStock--;
    }
    // Kernregen: die Brut trägt Kerne in sich
    if (g.mutator === 'cores' && !big && !d.minor && !thief && this.coreRain <= 0 && Math.random() < CORE_RAIN) {
      g.drop('core', e.x, e.z, g.nextCore());
      this.coreRain = CORE_RAIN_COOL;
    }
  }

  /** Kraftgaben reihum, damit man alle zu sehen bekommt; ein Siegel nur, solange noch eins Platz hat. */
  nextPower(): PickupKind {
    for (let tries = 0; tries < 4; tries++) {
      if (this.powerBag.length === 0) {
        const bag = (this.g.rules.crypt ? POWER_KINDS : POWER_PLAIN).slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        this.powerBag = bag;
      }
      const kind = this.powerBag.pop()!;
      if (kind !== 'ward' || this.g.wards < WARD_MAX) return kind;
    }
    return this.g.rules.crypt ? 'over' : 'frost';
  }
}
