// Der Zug im Turm (LockDef.train, Etage 3): nach der Welle, die das Schloss nennt, stellt man im Stellwerk das Signal auf Fahrt.
// Dann stehen seine Türen offen. Wer einsteigt, fährt ab: die Türen schließen, vor den Fenstern fallen Läden – und wenn sie
// wieder aufgehen, rauscht draußen der Turm vorbei. Die nächste Welle kommt an Bord; ist sie überstanden, bremst der Zug und
// hält an der Endstation, wo es zum Aufzug geht.
//
// Der Zug steht dabei immer an derselben Stelle der Karte. Es ist die Welt, die läuft: der Sims mit Gleis und Brüstung (Kacheln
// RUN, verschoben im Shader), Masten und zwei Reihen Stadt im Süden, die Fassade des Turms im Norden – ein Vorhang aus
// Fenstern, der sich hinter den geschlossenen Läden vor den Bahnsteig schiebt. Alles zählt denselben Weg (`way`), und weil es
// schon im Stand genau so gezeichnet wird, sieht man keinen Übergang.
import type { TrainDef } from '../arena-def';
import type { Door } from '../arena';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { clamp, rand } from '../../core/util';
import * as klang from '../../klang/zug';
import { INTRO_TIME, WHITE } from '../common';
import type { EType } from '../data/enemies';
import type { Lock } from './tower';

/** so nah muss man am Hebel stehen; so viel langsamer verfällt die Arbeit; in diesem Abstand rücken Störenfriede an (s) */
const NEAR = 1.35,
  FADE = 0.3,
  RAID = 1.5;
/** Fahrt (Einheiten je Sekunde), so lange zieht er an, so lange bremst er (s) */
const SPEED = 15,
  SPEED_UP = 6,
  BRAKE = 5;
/** Abfahrt: die Läden fallen, der Zug zieht an, die Läden gehen auf (s) */
const FALL = 0.45,
  START = 1.5,
  RISE = 3.4,
  BLIND = 0.75;
/** so lange nach der Abfahrt kommt die Welle */
const PAUSE = 5.5;
/** Abstand der Schienenstöße und der Masten; die Fassade: Ort, Breite und Höhe einer Kachel */
const JOINT = 12,
  MAST = 22;
const WALL = { z: 58, w: 4, y: 0.7, h: 6 };
export const GO: RGB = [0.3, 1, 0.5];
export const HONEY: RGB = [1, 0.78, 0.3];
const ALARM: RGB = [1, 0.16, 0.1],
  GLASS: RGB = [1, 0.88, 0.66];
/** (die Fenster der Fassade leuchten von selbst: so viel davon kommt an) */
const PANES: RGB = [0.5, 0.44, 0.4],
  FACADE: RGB = [0.6, 0.6, 0.66];
/** Höhe des Wagendachs */
const ROOF = 4.25;
const tmpL: [number, number, number] = [1, 1, 1];

type Phase = 'idle' | 'signal' | 'board' | 'leave' | 'ride' | 'brake' | 'stop';

export class Train {
  phase: Phase = 'idle';
  /** so weit ist er gefahren – und so schnell ist er */
  way = 0;
  speed = 0;
  /** Stellung der Läden: 0 = offen, 1 = zu */
  private shut = 0;
  private t = 0;
  /** der Hebel: wie weit er umgelegt ist (0..1), ob jemand davorsteht, und wer noch anrückt */
  k = 0;
  busy = false;
  private raid: EType[] = [];
  private raidT = 0;
  private rollT = 0;
  /** ein Funke am Fahrdraht: Restzeit, und bis zum nächsten */
  private arcT = 0;
  private arcIn = 5;
  private lock: Lock | null = null;
  private outDoor: Door | null = null;
  readonly def: TrainDef | null;

  constructor(
    private readonly g: Game,
    private readonly entry: () => { x: number; z: number } | null,
  ) {
    this.def = g.arena.def.tower?.locks?.find((l) => l.train)?.train ?? null;
  }

  /** Zu Beginn der Partie: die Tür zur Endstation ist zu, bis er dort hält. */
  init(near: (x: number, z: number) => Door | null): void {
    if (!this.def) return;
    this.outDoor = near(this.def.out.x, this.def.out.z);
    if (this.outDoor) this.g.arena.lockDoor(this.outDoor, true);
  }

  /** Für Sichtprüfungen: alles steht offen. */
  openAll(): void {
    if (this.outDoor) this.g.arena.lockDoor(this.outDoor, false);
  }

  /** Darf er fahren? */
  get clear(): boolean {
    return this.phase !== 'idle' && this.phase !== 'signal';
  }

  /** ... und ist er unterwegs, vom Schließen der Türen bis er hält? */
  get riding(): boolean {
    return this.phase === 'leave' || this.phase === 'ride' || this.phase === 'brake';
  }

  /** Dorthin muss man, damit es weitergeht: zum Hebel, dann in den Zug */
  get goal(): { x: number; z: number } | null {
    return this.phase === 'signal' ? this.def : this.phase === 'board' ? this.def!.seat : null;
  }

  /** Er hält an der Endstation: diese Tür führt hinaus – solange man noch im Zug steht */
  get exitDoor(): Door | null {
    return this.phase === 'stop' && this.inside(this.g.x, this.g.z) ? this.outDoor : null;
  }

  private inside(x: number, z: number, margin = 0): boolean {
    const c = this.def!.car;
    return x > c.x0 && x < c.x1 + 1 && z > c.z0 + margin && z < c.z1 + 1;
  }

  /** Die Welle davor ist überstanden: am Hebel im Stellwerk geht es weiter. */
  start(lock: Lock): void {
    const g = this.g;
    this.lock = lock;
    this.phase = 'signal';
    this.k = 0;
    this.raid = [...this.def!.raid];
    this.raidT = 0.8;
    g.bannerSub = 'DAS SIGNAL STEHT AUF HALT - STELL ES IM STELLWERK';
    g.bannerSubCol = HONEY;
    g.introQueue.push({ title: 'DAS STELLWERK', tip: 'AM OSTENDE DES BAHNSTEIGS: BLEIB AM HEBEL, BIS DAS SIGNAL AUF FAHRT STEHT', col: HONEY, time: INTRO_TIME * 1.2 });
  }

  /** Die letzte Welle ist überstanden: er bremst. Hinaus geht es erst, wenn er steht. */
  arrive(): void {
    const g = this.g;
    this.phase = 'brake';
    this.t = 0;
    g.banner = 'DER ZUG IST FREI';
    g.bannerCol = GO;
    g.bannerSub = 'NÄCHSTER HALT: ENDSTATION';
    g.bannerSubCol = WHITE;
    g.bannerT = 4;
    g.sfx.play(klang.brake, BRAKE);
  }

  /** Jedes Bild. 'open' = das Signal steht, die Türen des Zuges gehen auf; 'there' = er hält an der Endstation. */
  update(dt: number): 'open' | 'there' | null {
    if (!this.def) return null;
    this.t += dt;
    if (this.phase === 'signal') return this.pull(dt) ? 'open' : null;
    if (this.phase === 'board') this.board();
    else if (this.phase === 'leave') this.leave(dt);
    if (this.phase === 'brake') {
      this.speed = SPEED * Math.max(0, 1 - this.t / BRAKE);
      if (this.t >= BRAKE) {
        this.speed = 0;
        this.phase = 'stop';
        this.g.shake = Math.max(this.g.shake, 0.7);
        if (this.outDoor) this.g.arena.lockDoor(this.outDoor, false);
        this.g.flowT = 0;
        return 'there';
      }
    } else if (this.riding && this.t > START) this.speed = Math.min(SPEED, this.speed + (SPEED / SPEED_UP) * dt);
    if (this.speed > 0) this.roll(dt);
    return null;
  }

  /** Am Hebel: solange jemand davorsteht, legt er sich um – und das hört man. */
  private pull(dt: number): boolean {
    const g = this.g;
    const def = this.def!;
    const near = Math.hypot(def.x - g.x, def.z - g.z) < NEAR;
    if (near !== this.busy) {
      this.busy = near;
      if (near) g.sfx.slide(0.8, true);
    }
    if (near) {
      const step = Math.floor(this.k * 5);
      this.k += dt / def.time;
      if (Math.floor(this.k * 5) > step && this.k < 1) g.sfx.breaker(step);
      const l = def.lever;
      if (Math.random() < dt * 9) g.parts.spawn(l.x + rand(-0.3, 0.3), l.y + rand(0, 0.3), l.z + rand(-0.2, 0.1), rand(-0.8, 0.8), rand(0.2, 1.4), rand(-1, 0), rand(0.2, 0.4), 0.025, HONEY, 9, 1);
    } else this.k = Math.max(0, this.k - (dt / def.time) * FADE);
    if (this.k > 0 && this.raid.length && (this.raidT -= dt) <= 0) {
      if (this.raid.length === def.raid.length) this.tell('SIE HABEN DICH GEHÖRT!', ALARM, 1.8);
      const at = this.entry();
      if (at) g.brood.spawn(this.raid.shift()!, at.x, at.z);
      this.raidT = RAID;
    }
    if (this.k < 1) return false;
    this.phase = 'board';
    this.t = 0;
    this.busy = false;
    g.sfx.play(klang.signal);
    this.tell('SIGNAL AUF FAHRT - STEIG IN DEN ZUG', GO, 3);
    return true;
  }

  private tell(text: string, col: RGB, time: number): void {
    const g = this.g;
    g.popup = text;
    g.popupCol = col;
    g.popupT = time;
  }

  /** Eingestiegen ist, wer ganz im Wagen steht – nicht mehr in der Tür */
  private board(): void {
    const g = this.g;
    if (g.dead || !this.inside(g.x, g.z, 0.32)) return;
    this.phase = 'leave';
    this.t = 0;
    for (const d of this.lock!.doors) {
      g.arena.lockDoor(d, true);
      if (d.pos > 0) d.moving = -1;
    }
    // (ab jetzt zählt nur noch, was man im Zug erreicht)
    g.arena.reachFrom(g.x, g.z);
    g.flowT = 0;
    this.tell('ZURÜCKBLEIBEN, BITTE!', HONEY, 2.4);
    g.sfx.play(klang.whistle);
  }

  private leave(dt: number): void {
    const g = this.g;
    const was = this.t - dt;
    // (wer noch in der Tür steht, wenn sie zugeht, wird hineingeschoben)
    const sill = this.def!.car.z0 + 0.4;
    if (g.z < sill) g.z = sill;
    for (const e of g.enemies) if (e.z < sill && this.inside(e.x, e.z)) e.z = sill;
    if (was < FALL && this.t >= FALL) g.sfx.play(klang.blinds, 0);
    if (was < START && this.t >= START) {
      // hinter den Läden bleibt der Bahnhof zurück – mit allen, die nicht mehr eingestiegen sind
      for (const e of g.enemies) if (!this.inside(e.x, e.z)) e.gone = true;
      g.rules.moved((x, z) => this.inside(x, z), this.def!.seat);
      g.director.restT = PAUSE;
      g.shake = Math.max(g.shake, 0.6);
    }
    if (was < RISE && this.t >= RISE) g.sfx.play(klang.blinds, 1);
    this.shut = this.t < RISE ? clamp((this.t - FALL) / BLIND, 0, 1) : 1 - clamp((this.t - RISE) / BLIND, 0, 1);
    if (this.t >= RISE + BLIND) this.phase = 'ride';
  }

  /** Der Weg wächst: Schienenstöße, das Rollen, ab und zu ein Funke am Fahrdraht */
  private roll(dt: number): void {
    const g = this.g;
    const fast = this.speed / SPEED;
    const at = Math.floor(this.way / JOINT);
    this.way += this.speed * dt;
    if (Math.floor(this.way / JOINT) > at) {
      g.sfx.play(klang.joint, fast);
      g.shake = Math.max(g.shake, 0.1 + 0.08 * fast);
    }
    this.rollT -= dt;
    if (this.rollT <= 0) {
      this.rollT = 0.8;
      g.sfx.play(klang.roll, fast, 0.8);
    }
    this.arcT -= dt;
    this.arcIn -= dt * fast;
    if (this.arcIn <= 0) {
      this.arcIn = rand(5, 12);
      this.arcT = 0.22;
    }
  }

  // ---------------------------------------------------------------- Bild

  /** Ort des Masts, der von `x` aus der nächste nach Osten ist */
  private mast(x: number): number {
    return x + (((-this.way - x) % MAST) + MAST) % MAST;
  }

  lights(L: LightSet, time: number): void {
    const g = this.g;
    const def = this.def;
    if (!def) return;
    if (this.phase === 'signal') {
      const w = this.busy ? 0.5 : 0.42 + 0.2 * Math.sin(time * 5);
      L.add(def.x, g.arena.groundAt(def.x, def.z) + 1, def.z, 5, HONEY[0] * w, HONEY[1] * w, HONEY[2] * w);
    }
    if (g.z < def.car.z0 - 6 || g.x > def.car.x1 + 1) return;
    // die Lampen der Masten streichen durch die Wagen
    if (this.speed > 0) for (let x = this.mast(g.x - 22); x < g.x + 16; x += MAST) L.add(x, 3, def.car.z1 + 2.4, 7.5, GLASS[0] * 0.42, GLASS[1] * 0.42, GLASS[2] * 0.42);
    // ... und auf der anderen Seite der Schein aus den Fenstern des Turms
    if (this.moving) {
      const q = 0.2 + 0.09 * Math.sin((this.way + g.x) * 0.8);
      L.add(g.x, 2.4, def.car.z0 - 1.2, 6, GLASS[0] * q * (1 - this.shut), GLASS[1] * q * (1 - this.shut), GLASS[2] * q * (1 - this.shut));
    }
    if (this.arcT > 0 && Math.random() < 0.7) L.add(g.x + 5, 4.6, def.car.z1 + 1.6, 16, 0.7, 0.95, 1.5);
  }

  /** Hat er den Bahnhof verlassen? */
  private get moving(): boolean {
    return this.phase === 'ride' || this.phase === 'brake' || this.phase === 'stop' || (this.phase === 'leave' && this.t > START);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    const def = this.def;
    if (!def) return;
    this.lever(r, time, rx, rz);
    if (cam.z < def.car.z0 - 29) return;
    this.night(r, cam);
    // Läden vor den Fenstern zum Bahnsteig
    const { z, y0, y1, x } = def.blinds;
    if (this.shut > 0) {
      const rect = r.rects.e3rollo;
      const h = (y1 - y0) * this.shut;
      for (const [a, b] of x) {
        for (let q = a; q <= b; q++) {
          if (Math.abs(q - cam.x) > 26) continue;
          r.lights.sample(q + 0.5, 2, z + 0.6, tmpL, 0.4);
          r.world.wallQuad(rect, q, z, q + 1, z, y1 - h, y1, 0, 0, rect.w, Math.min(rect.h, h * 24), tmpL);
        }
      }
    }
    const end = def.car.x1 + 1;
    if (cam.x > end) return;
    // über dem Dach des letzten Wagens geht der Turm weiter: dahinter liegt die Endstation
    for (const [z0, z1, name] of [
      [def.car.z0 - 1, def.car.z0 + 3, 'e3fassade0'],
      [def.car.z0 + 3, def.car.z1 + 2, 'e3fassade1'],
    ] as const) {
      const rect = r.rects[name];
      r.world.wallQuad(rect, end, z0, end, z1, ROOF, ROOF + 4.75, 0, 0, (rect.w * (z1 - z0)) / WALL.w, (rect.h * 4.75) / WALL.h, FACADE, PANES, 0.1);
    }
    if (!this.moving) return;
    // die Fassade des Turms: sie steht ab der Abfahrt vor dem Bahnsteig – bis dorthin, wo die Endstation anfängt
    const from = Math.floor((cam.x - 34 + this.way) / WALL.w);
    for (let i = from; i * WALL.w - this.way < cam.x + 34; i++) {
      const rect = r.rects['e3fassade' + (((i % 5) + 5) % 5 < 2 ? 1 : 0)];
      const x0 = i * WALL.w - this.way,
        x1 = Math.min(end, x0 + WALL.w);
      if (x1 > x0) r.world.wallQuad(rect, x0, WALL.z, x1, WALL.z, WALL.y, WALL.y + WALL.h, 0, 0, (rect.w * (x1 - x0)) / WALL.w, rect.h, FACADE, PANES, 0.1);
    }
  }

  /** Die Stadt im Süden, in zwei Reihen, und davor die Masten der Bahn */
  private night(r: Renderer, cam: Camera): void {
    for (const [name, z, w, y0, glow] of [
      ['e3ferne', 140, 92, -5, 0.5],
      ['e3stadt', 108, 84, -7, 0.4],
    ] as const) {
      const rect = r.rects[name];
      const h = (w * rect.h) / rect.w;
      const reach = (z - cam.z) * 1.9;
      for (let i = Math.floor((cam.x - reach + this.way) / w); i * w - this.way < cam.x + reach; i++) {
        const x0 = i * w - this.way;
        // (von Norden gesehen: links liegt im Osten)
        r.world.wallQuad(rect, x0 + w, z, x0, z, y0, y0 + h, 0, 0, rect.w, rect.h, [0.8, 0.84, 1], WHITE, glow);
      }
    }
    const rect = r.rects.e3mast;
    const z = this.def!.car.z1 + 5.4;
    for (let x = this.mast(cam.x - 60); x < cam.x + 60; x += MAST) {
      r.world.wallQuad(rect, x - 0.75, z, x + 0.75, z, 0, 6.6, 0, 0, rect.w, rect.h, [0.5, 0.54, 0.62], WHITE, 0.12);
      // (im Vorbeifahren zieht die Lampe einen Schweif)
      const s = 0.4 + this.speed * 0.05;
      r.add.beam(x + 0.6, 4.1, z, x + 0.6 + s, 4.1, z, cam.x, cam.y, cam.z, 0.24, GLASS[0], GLASS[1], GLASS[2], 0.3);
    }
  }

  /** Der Stellhebel – er steht immer da –, davor der Kreis, der sich füllt */
  private lever(r: Renderer, time: number, rx: number, rz: number): void {
    const def = this.def!;
    const l = def.lever;
    if (Math.hypot(l.x - this.g.x, l.z - this.g.z) < 30) {
      const rect = r.rects['e3hebel' + (this.clear || this.k > 0.6 ? 1 : 0)];
      r.lights.sample(l.x, l.y + 0.3, l.z, tmpL, 0.4);
      r.world.billboard(rect, rx, rz, l.x, l.y, l.z, 0.7, (0.7 * rect.h) / rect.w, tmpL, WHITE, 1, 0, 0.1);
    }
    if (this.phase !== 'signal') return;
    const y0 = this.g.arena.groundAt(def.x, def.z);
    r.add.floorDisc(def.x, y0 + 0.03, def.z, NEAR, HONEY[0], HONEY[1], HONEY[2], this.busy ? 0.2 : 0.12 + 0.06 * Math.sin(time * 5));
    r.add.ring(def.x, y0 + 0.035, def.z, NEAR * (0.7 + 0.3 * ((time * 0.7) % 1)), HONEY[0], HONEY[1], HONEY[2], 0.5 * (1 - ((time * 0.7) % 1)));
    if (this.k > 0) r.add.floorDisc(def.x, y0 + 0.04, def.z, NEAR * Math.sqrt(Math.min(1, this.k)), GO[0], GO[1], GO[2], 0.3);
    r.world.billboard(r.rects['twziel' + (Math.floor(time * 3) & 1)], rx, rz, def.x, y0 + 1.16 + 0.05 * Math.sin(time * 3.2), def.z, 0.36, 0.36, WHITE, HONEY, 1, 0, 1);
  }
}
