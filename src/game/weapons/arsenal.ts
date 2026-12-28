// Was der Spieler bei sich trägt: Pistole, Flinte, Maschinenpistole (jede in ihrer Datei), ihre Munition (ammo.ts), die leeren
// Hülsen (casings.ts), der Gürtel, der weiß, welche in der Hand liegt (belt.ts), und die Kerne in den übrigen (charges.ts). Turm und Gruft benutzen dieselben Waffen –
// was daran verschieden ist, steht in den Bedingungen (Terms), und die gibt das Regelwerk hinein (rules/tower.ts, weapons/rage.ts).
//
// Eine neue Waffe kommt unten im Konstruktor dazu, als letzte in guns: Ihr Platz dort ist ihre Ziffer. Dazu ihre Werte in Terms.
//
// Von außen: die Regeln rufen belt.update (der Abzug), update, lights und draw; die Anzeige liest alles Übrige (hud/belt.ts).
import type { Sorte } from '../../art/waffen/munition';
import type { Camera, LightSet, Renderer } from '../../gfx/renderer';
import type { CoreKind } from '../data/arms';
import type { Game } from '../game';
import { Ammo } from './ammo';
import { Belt, type Weapon } from './belt';
import { Casings } from './casings';
import { Charges, HOME } from './charges';
import { Pistol } from './pistol';
import { Shotgun } from './shotgun';
import { Smg } from './smg';

/** Pause (s) der Pistole zwischen zwei Schüssen: höchstens so schnell geklickt, so ruhig bei gehaltener Taste – und dasselbe mit zweien, von der einen zur anderen */
export interface Trigger {
  click: number;
  hold: number;
  click2: number;
  hold2: number;
}

/** Unter welchen Bedingungen man sie trägt. Was mit dem Rausch steigt, fragen die Waffen in jedem Bild neu. */
export interface Terms {
  /** So viel vom Schaden einer Waffe zählt hier */
  power(s: Sorte): number;
  readonly trigger: Trigger;
  /** Lähmt jede Kugel, wen sie trifft? Im Turm hält das die Schützen nieder; in der Gruft stünde die ganze Brut still. */
  readonly pins: boolean;
  /** Dieser Vorrat geht nie aus */
  readonly endless: Sorte | null;
  /** So schnell läuft das Laden, so schnell folgt Schuss auf Schuss (1: wie gezeichnet) */
  readonly loads: number;
  readonly pace: number;
  /** Eine zweite in der linken Hand: Soll sie jetzt da sein? null: Er findet sie und behält sie. Lange Waffen schießen stattdessen doppelt. */
  readonly twin: boolean | null;
  /** Durchschlägt die Kugel der Pistole den ersten und trifft noch den dahinter? */
  readonly pierces: boolean;
  /** Durchschlägt jede Kugel alles, was in ihrer Bahn steht? */
  readonly through: boolean;
  /** Kann er noch eine solche tragen? */
  wants(w: Weapon): boolean;
}

/** Wie gezeichnet, ohne Rausch: So gilt es im Turm */
export const PLAIN: Omit<Terms, 'wants'> = {
  power: () => 1,
  trigger: { click: 0.17, hold: 0.3, click2: 0.1, hold2: 0.17 },
  pins: true,
  endless: null,
  loads: 1,
  pace: 1,
  twin: null,
  pierces: true,
  through: false,
};

export class Arsenal {
  readonly ammo: Ammo;
  readonly cases: Casings;
  readonly pistol: Pistol;
  readonly shotgun: Shotgun;
  readonly smg: Smg;
  /** alle, der Reihe nach */
  readonly guns: readonly Weapon[];
  readonly belt: Belt;
  /** Was in den Waffen steckt, die er nicht in der Hand hat */
  readonly charges: Charges;

  constructor(
    private readonly g: Game,
    readonly terms: Terms,
  ) {
    this.ammo = new Ammo(g, {
      sorts: () => this.guns.filter((w) => w.owned).map((w) => w.sort),
      loaded: (s) => this.gun(s).ammo,
      pair: (s) => this.gun(s).twin,
      wants: (s) => terms.wants(this.gun(s)),
      arm: (s) => this.arm(s),
    });
    if (terms.endless) this.ammo.stock[terms.endless] = Infinity;
    this.cases = new Casings(g);
    this.pistol = new Pistol(g, this.ammo, this.cases, terms);
    this.shotgun = new Shotgun(g, this.ammo, this.cases, terms);
    this.smg = new Smg(g, this.ammo, this.cases, terms);
    this.guns = [this.pistol, this.shotgun, this.smg];
    this.charges = new Charges(g);
    this.belt = new Belt(g, this.guns, this.charges);
  }

  /** Die Waffe zu dieser Munition */
  gun(s: Sorte): Weapon {
    return this.guns.find((w) => w.sort === s)!;
  }

  /** Er hat eine Waffe aufgehoben: sie kommt gleich in die Hand, eine zweite zur ersten */
  arm(s: Sorte): void {
    const w = this.gun(s);
    w.give();
    this.belt.take(w);
  }

  /** Hat er die Waffe, zu der dieser Kern gehört? */
  fits(kind: CoreKind): boolean {
    const home = HOME[kind];
    return !!home && this.gun(home).owned;
  }

  /**
   * Er hat einen Kern aufgehoben. true: er gehört in die Waffe in der Hand. Sonst steckt er jetzt in der anderen – und die kommt
   * gleich hoch, es sei denn, in der Hand läuft noch ein Kern: Mitten darin nimmt man ihm die Waffe nicht weg.
   */
  loads(kind: CoreKind): boolean {
    const home = HOME[kind];
    if (!home || this.belt.hand.sort === home) return true;
    const w = this.gun(home);
    this.charges.store(home, kind);
    if (!this.g.core && w.ammo + w.rest > 0) this.belt.take(w);
    return false;
  }

  /** Der Spieler kommt aus einer anderen Partie herüber: mit allem, was er trägt */
  inherit(from: Arsenal): void {
    this.pistol.inherit(from.pistol);
    this.shotgun.inherit(from.shotgun);
    this.smg.inherit(from.smg);
    this.belt.inherit(from.belt);
    this.ammo.inherit(from.ammo);
    this.charges.inherit(from.charges);
  }

  /** Jedes Bild, auch wenn der Spieler fällt. depot: Kann es ihm aushelfen, wenn er nichts mehr hat? */
  update(dt: number, depot: boolean): void {
    this.belt.hand.settle(dt);
    this.cases.update(dt);
    this.ammo.update(dt, depot);
  }

  lights(L: LightSet): void {
    this.ammo.lights(L);
  }

  draw(r: Renderer, rx: number, rz: number, cam: Camera): void {
    this.cases.draw(r, rx, rz);
    this.ammo.draw(r, rx, rz, cam);
  }
}
