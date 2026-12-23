// Modus Turmsturm: der Weg durch eine Etage des Turms. Statt endloser Wellen gibt es eine Besatzung – Posten,
// die von Anfang an auf der Etage stehen (init), und Verstärkung, die über die Treppenhäuser nachrückt
// (entry), sobald Alarm ist (raise). Ist niemand mehr übrig, ist die Etage gesichert (secure): der Aufzug
// nach oben, bis dahin verriegelt, gibt die Fahrt frei. Wer einsteigt, fährt (update): die Tür schließt, in
// der Kabine wählt man eine Verstärkung – und die Hauptschleife lädt die nächste Etage (done).
//
// In den Arenen ist das alles aus (floor === null). Die Regie behandelt eine Etage wie eine einzige Welle
// (ai/director.ts); wie sich die Bande verhält, steht in ai/gang.ts; die Etagen selbst in game/tower/.
import type { FloorDef } from '../arena-def';
import type { Door } from '../arena';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { S_CHASE, WHITE } from '../common';
import { ENEMIES } from '../data/enemies';
import { FLOORS } from '../tower';

/** so lange dauert die Fahrt nach oben (s) */
export const RIDE_TIME = 1.7;
/** der Schein am Aufzug: verriegelt, frei */
const LOCKED: RGB = [1, 0.16, 0.1];
export const OPEN: RGB = [0.3, 1, 0.5];
/** so nah an einem Treppenhaus (oder mit freier Sicht darauf) kommt dort gerade keine Verstärkung */
const ENTRY_NEAR = 6.5;

export class Tower {
  /** die Etage dieser Partie – null in den Arenen */
  floor: FloorDef | null = null;
  /** Alarm: der erste Posten hat den Spieler bemerkt – ab jetzt rückt Verstärkung nach */
  alarm = false;
  /** gesichert: niemand ist mehr übrig, der Aufzug ist frei */
  secured = false;
  /** 0 = unterwegs auf der Etage, 1 = eingestiegen (die Tür schließt), 2 = die Kabine fährt, 3 = Wahl in der Kabine, 4 = oben */
  stage = 0;
  /** Restzeit der Fahrt (s) */
  ride = 0;
  /** die Etage ist geschafft: die Hauptschleife lädt die nächste (oder zeigt das Ende) */
  done = false;
  /** die Tür des Aufzugs nach oben */
  private exitDoor: Door | null = null;
  /** Kosten der Posten, wie sie zu Beginn dastanden (für die Leiste im HUD) */
  garrison = 0;

  constructor(private readonly g: Game) {}

  get on(): boolean {
    return this.floor !== null;
  }

  /** Ist dies die oberste Etage? */
  get last(): boolean {
    return this.floor !== null && this.floor.no >= FLOORS.length;
  }

  /** Zu Beginn der Partie: der Aufzug nach oben wird verriegelt, die Posten beziehen ihre Plätze. */
  init(): void {
    const g = this.g;
    const A = g.arena;
    const f = A.def.tower;
    if (!f) return;
    this.floor = f;
    let best = 1e9;
    for (const d of A.doors) {
      const dist = Math.hypot(d.x - f.exit.x, d.z - f.exit.z);
      if (dist < best) {
        best = dist;
        this.exitDoor = d;
      }
    }
    if (this.exitDoor) this.exitDoor.locked = true;
    for (const p of f.posts) {
      const e = g.brood.spawn(p.type, p.x, p.z);
      e.post = true;
      // (sie stehen schon da: niemand tritt erst aus der Tür)
      e.state = S_CHASE;
      e.t = 0;
      this.garrison += ENEMIES[p.type].cost;
    }
  }

  /** Steht dieser Punkt in der Kabine des Aufzugs nach oben? */
  inExit(x: number, z: number, margin = 0): boolean {
    const f = this.floor;
    return f !== null && Math.abs(x - f.exit.x) < f.exit.r - margin && Math.abs(z - f.exit.z) < f.exit.r - margin;
  }

  /** Alarm: ein Posten hat den Spieler bemerkt. */
  raise(): void {
    const g = this.g;
    if (this.alarm || !this.floor) return;
    this.alarm = true;
    g.popup = 'ALARM!';
    g.popupCol = LOCKED;
    g.popupT = 1.8;
  }

  /**
   * Wo die Verstärkung antritt: in einem Treppenhaus, dem der Spieler nicht gerade vor der Tür steht. Sind
   * ihm alle zu nah, wartet sie – mit `force` nimmt sie das fernere.
   */
  entry(force: boolean): { x: number; z: number } | null {
    const g = this.g;
    const A = g.arena;
    const f = this.floor!;
    let pick: { x: number; z: number } | null = null,
      far: { x: number; z: number } | null = null;
    let farD = -1,
      n = 0;
    for (const p of f.entries) {
      const d = Math.hypot(p.x - g.x, p.z - g.z);
      if (d > farD) {
        farD = d;
        far = p;
      }
      if (d < ENTRY_NEAR || A.los(p.x, p.z, g.x, g.z, A.shot)) continue;
      // unter denen, die taugen, entscheidet der Zufall – so kommt sie nicht immer von derselben Seite
      n++;
      if (Math.random() * n < 1) pick = p;
    }
    const at = pick ?? (force ? far : null);
    if (!at) return null;
    // ein paar Schritte im Treppenhaus verteilt, damit sie nicht ineinander stehen
    for (let tries = 0; tries < 6; tries++) {
      const x = at.x + rand(-0.9, 0.9),
        z = at.z + rand(-1.2, 1.2);
      if (!A.collides(x, z, 0.42)) return { x, z };
    }
    return { x: at.x, z: at.z };
  }

  /** Niemand ist mehr übrig: die Etage ist gesichert, der Aufzug frei. */
  secure(): void {
    const g = this.g;
    if (this.secured) return;
    this.secured = true;
    if (this.exitDoor) this.exitDoor.locked = false;
    g.banner = 'ETAGE GESICHERT';
    g.bannerCol = OPEN;
    g.bannerSub = this.last ? 'ZUM AUFZUG - HOL DIR DAS DACH' : 'ZUM AUFZUG - ES GEHT NACH OBEN';
    g.bannerSubCol = WHITE;
    g.bannerT = 4.2;
    g.sfx.waveDone();
    g.sfx.liftBell();
    g.waveReward(false);
  }

  /** Jedes Bild: steigt der Spieler in den freien Aufzug, schließt die Tür, und die Kabine fährt. */
  update(dt: number): void {
    const g = this.g;
    const f = this.floor;
    const d = this.exitDoor;
    if (!f || !d || g.dead) return;
    if (this.stage === 0) {
      // eingestiegen ist, wer ganz in der Kabine steht – nicht mehr in der Tür
      if (this.secured && this.inExit(g.x, g.z, 0.3) && Math.abs(d.axis === 0 ? g.x - d.x : g.z - d.z) > 0.82) {
        this.stage = 1;
        d.locked = true;
        d.hold = 0;
      }
    } else if (this.stage === 1) {
      if (d.shut && d.pos <= 0) {
        this.stage = 2;
        this.ride = RIDE_TIME;
        g.sfx.liftRide();
      } else if (!this.inExit(g.x, g.z)) {
        // doch wieder ausgestiegen, bevor sie zu war
        this.stage = 0;
        d.locked = false;
      }
    } else if (this.stage === 2) {
      this.ride -= dt;
      g.shake = Math.max(g.shake, 0.22);
      if (this.ride <= 0) {
        // oben: in der Kabine gibt es eine Verstärkung zur Wahl – nach der letzten Etage nicht mehr
        if (!this.last && g.perkLeft) {
          this.stage = 3;
          g.liftChoice();
        } else this.stage = 4;
      }
    } else if (this.stage === 3) {
      if (!g.choice) this.stage = 4;
    }
    if (this.stage === 4) this.done = true;
  }

  /** Der Schein am Aufzug nach oben: rot, solange er verriegelt ist – grün, sobald die Etage gesichert ist. */
  lights(L: LightSet, time: number): void {
    const f = this.floor;
    const d = this.exitDoor;
    if (!f || !d) return;
    const c = this.secured ? OPEN : LOCKED;
    // (sitzt man schon in der Kabine, tritt er zurück: sonst überstrahlt er die Tür von innen)
    const k = this.stage > 0 ? 0.18 : this.secured ? 0.5 + 0.14 * Math.sin(time * 4) : 0.34;
    // vor der Tür, auf der Seite des Flurs
    const out = d.axis === 0 ? Math.sign(d.x - f.exit.x) : Math.sign(d.z - f.exit.z);
    L.add(d.axis === 0 ? d.x + out * 1.1 : d.x, 1.3, d.axis === 0 ? d.z : d.z + out * 1.1, this.secured ? 5.5 : 3.4, c[0] * k, c[1] * k, c[2] * k);
  }

  /** Ist die Etage gesichert, weist ein Pfeil über der Aufzugtür nach oben. */
  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const f = this.floor;
    const d = this.exitDoor;
    if (!f || !d || !this.secured || this.stage > 0) return;
    // (vor der Tür, auf der Seite, die nicht die Kabine ist)
    const out = d.axis === 0 ? Math.sign(d.x - f.exit.x) : Math.sign(d.z - f.exit.z);
    const x = d.axis === 0 ? d.x + out * 0.75 : d.x,
      z = d.axis === 0 ? d.z : d.z + out * 0.75;
    const bob = Math.sin(time * 3.2) * 0.05;
    const k = 0.8 + 0.2 * Math.sin(time * 6);
    r.world.billboard(r.rects['twpfeil' + (Math.floor(time * 3) & 1)], rx, rz, x, 0.72 + bob, z, 0.36, 0.36, WHITE, [OPEN[0] * k, OPEN[1] * k, OPEN[2] * k], 1, 0, 1);
  }
}
