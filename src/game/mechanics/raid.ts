// Modus Überfall: der Weg durch die Konzernzentrale, Abteil für Abteil. Jedes hat dieselben Schritte (step):
//
//   weg     das Schott steht offen, im Abteil stehen Posten und ahnen nichts
//   kampf   man ist drin: hinter einem fällt das Schott zu (seal), und das Abteil schickt seine Wellen (nextWave, waveDone)
//   daten   niemand ist mehr übrig: am Terminal des Abteils muss man eine Weile stehen (work)
//   wahl    eine Verstärkung zur Wahl – dann öffnen sich die Schotten zum nächsten Abteil (advance)
//   ende    der Reaktor ist überladen: das Licht geht aus, was darin gefangen war, steigt auf (finale)
//
// Ihn hält das Regelwerk (rules/raid.ts: way); die Abteile selbst – Posten, Zugänge, Wellen, Türen – stehen in raid/acheron.ts.
// Was hinter verschlossenen Schotten liegt, gibt es für Wege, Beute und Verstärkung noch nicht (Arena.lockDoor).
import type { FloorWave, RaidDef, SectorDef } from '../arena-def';
import type { Door } from '../arena';
import type { Game } from '../game';
import type { LightSet, Renderer, RGB } from '../../gfx/renderer';
import { rand } from '../../core/util';
import { bits, granted, lockdown, meltdown } from '../../klang/konzern';
import { INTRO_TIME, S_CHASE, WHITE } from '../common';
import { muster } from './zugang';

/** Die Hausfarbe von ACHERON, das Blau der Terminals, das Grün offener Schotten, das Bernstein der Abriegelung */
export const LIME: RGB = [0.66, 1, 0.2],
  DATA: RGB = [0.36, 0.86, 1],
  FREE: RGB = [0.3, 1, 0.55],
  SHUT: RGB = [1, 0.66, 0.2];
/** Atempause zwischen zwei Wellen (s) */
const PAUSE = 5.5;
/** Terminal: so nah muss man stehen, und so viel langsamer verfällt, was schon übertragen ist */
const TERM_NEAR = 1.4,
  TERM_FADE = 0.25;
/** so weit im Abteil muss man stehen, bis es abriegelt */
const DEEP = 1.2;
/** so lange flackert das Licht, wenn der Strom weg ist oder zurückkommt (s) */
const FLICKER = 0.8;
/** Finale: dann schlägt der Kern durch, dann ist es vorbei (s); und so viele Seelen steigen auf */
const BLAST = 1.7,
  END = 7.5,
  SOULS = 26;
/** so nah an einem verschlossenen Schott sagt es, was ihm fehlt */
const HINT_NEAR = 1.75;

const tmpL: [number, number, number] = [1, 1, 1];

export type Step = 'weg' | 'kampf' | 'daten' | 'wahl' | 'ende';

export class Raid {
  /** das Abteil, um das es gerade geht (ab 0) – und die Welle darin (-1 = noch keine) */
  no: number;
  wave = -1;
  step: Step = 'weg';
  /** jemand hat den Spieler bemerkt */
  alarm = false;
  /** 0..1: so weit ist die Übertragung am Terminal – und ob gerade jemand davorsteht */
  load = 0;
  busy = false;
  /** 0..1: so weit ist das Licht erloschen; und > 0: es flackert */
  outage = 0;
  private flickT = 0;
  /** sie haben den Strom gekappt */
  dark = false;
  /** Sekunden, seit der Reaktor überladen ist */
  endT = 0;
  private blown = false;
  /** Atempause, bis ein verschlossenes Schott wieder sagt, was ihm fehlt */
  private hintT = 0;

  constructor(
    private readonly g: Game,
    readonly def: RaidDef,
  ) {
    this.no = def.from;
  }

  get sector(): SectorDef {
    return this.def.sectors[this.no];
  }

  get last(): boolean {
    return this.no >= this.def.sectors.length - 1;
  }

  /** die Welle, die gerade läuft (oder zuletzt lief) */
  get now(): FloorWave {
    return this.sector.waves[Math.max(0, this.wave)];
  }

  /** der Reaktor steht: es kommt nichts mehr, und nichts tut noch weh */
  get won(): boolean {
    return this.step === 'ende';
  }

  /** ... und alles ist gesagt: die Hauptschleife zeigt das Ergebnis */
  get done(): boolean {
    return this.endT >= END;
  }

  /** Dorthin geht es, wenn niemand mehr im Weg steht: zum Terminal oder ins nächste Abteil */
  get goal(): { x: number; z: number } | null {
    if (this.step === 'daten') return this.sector.term;
    return this.step === 'weg' ? this.sector.mid : null;
  }

  private door(p: { x: number; z: number }): Door {
    const doors = this.g.arena.doors;
    return doors.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), doors[0]);
  }

  /** Steht der Punkt im laufenden Abteil, mindestens so weit von seinem Rand? */
  inside(x: number, z: number, deep = 0): boolean {
    const [x0, z0, x1, z1] = this.sector.area;
    return x > x0 + deep && x < x1 - deep && z > z0 + deep && z < z1 - deep;
  }

  /** Zu Beginn der Partie: alle Schotten vor den späteren Abteilen sind zu, die ersten Posten stehen. */
  init(): void {
    const A = this.g.arena;
    this.def.sectors.forEach((s, i) => {
      if (i > this.no) for (const p of s.open) A.lockDoor(this.door(p), true);
    });
    this.post();
  }

  /** Die Posten des Abteils beziehen ihre Plätze. */
  private post(): void {
    for (const p of this.sector.posts) {
      const e = this.g.brood.spawn(p.type, p.x, p.z);
      e.post = true;
      // (sie stehen schon da: niemand tritt erst aus der Tür)
      e.state = S_CHASE;
      e.t = 0;
    }
  }

  // ---------------------------------------------------------------- Abriegelung und Wellen

  /** Ist der Spieler drin, beginnt die erste Welle – vorher steht die Uhr. */
  ready(): boolean {
    const { g } = this;
    if (this.step === 'kampf') return true;
    if (this.step !== 'weg' || !this.inside(g.x, g.z, DEEP)) return false;
    this.step = 'kampf';
    // hinter ihm fällt das Schott zu. (Nur für ihn: für die Wege bleibt die Tür eine Tür, siehe Door.locked.)
    for (const p of this.sector.seal) {
      const d = this.door(p);
      d.locked = true;
      d.hold = 0;
    }
    g.sfx.play(lockdown);
    g.shake = Math.min(2, g.shake + 0.5);
    return true;
  }

  /** Die nächste Welle; nennt ihre Nummer (ab 0). */
  nextWave(): number {
    this.wave++;
    if (this.now.dark) this.power(false);
    // (ab der zweiten weiß jeder Bescheid)
    if (this.wave > 0) this.raise('VERSTÄRKUNG!');
    return this.wave;
  }

  /** Die Welle ist überstanden: so viele Sekunden Pause. Nach der letzten geht es zum Terminal. */
  waveDone(): number {
    const g = this.g;
    const n = this.wave + 1,
      of = this.sector.waves.length;
    this.power(true);
    g.sfx.waveDone();
    g.waveReward(false);
    if (n < of) {
      this.alarm = false;
      g.notes.stage('ÜBERSTANDEN!', 3, { look: 'glow', col: FREE, over: 'WELLE ' + n + ' VON ' + of });
      return PAUSE;
    }
    this.step = 'daten';
    this.load = 0;
    const { term } = this.sector;
    g.notes.stage('ABTEIL GEKLÄRT', 4, { look: 'glow', col: FREE, over: this.sector.name, sub: 'ZUM TERMINAL: ' + term.name });
    g.flashes.push({ x: term.box[0], y: term.box[1] + 0.8, z: term.box[2], radius: 7, col: DATA, t: 0, life: 0.8, ball: 0 });
    return 0;
  }

  /** Der Strom fällt aus oder kommt zurück */
  private power(on: boolean): void {
    if (this.dark === !on) return;
    this.dark = !on;
    this.flickT = FLICKER;
    if (on) this.g.sfx.powerUp();
    else this.g.sfx.powerCut();
  }

  /** Alarm: ein Posten hat den Spieler bemerkt, oder eine neue Welle rückt an. */
  raise(text = 'ALARM!'): void {
    if (this.alarm || (this.step !== 'weg' && this.step !== 'kampf')) return;
    this.alarm = true;
    this.g.notes.shout(text, SHUT, 1.8);
  }

  entry(force: boolean): { x: number; z: number } | null {
    return muster(this.g, this.sector.entries, force);
  }

  // ---------------------------------------------------------------- Terminal, Wahl, nächstes Abteil

  update(dt: number): void {
    const g = this.g;
    if (this.flickT > 0) {
      this.flickT -= dt;
      const t = Math.max(0, this.flickT);
      this.outage = t > 0 ? (Math.sin(t * 61) + Math.sin(t * 23) > (this.dark ? 0.2 : -0.4) ? 0.1 : 1) : this.dark ? 1 : 0;
    }
    if (this.step === 'ende') return this.finale(dt);
    if (g.dead) return;
    if (this.step === 'daten') this.work(dt);
    else if (this.step === 'wahl' && !g.choice) this.advance();
    this.hints(dt);
  }

  /** Vor dem Terminal läuft die Übertragung; wer weggeht, verliert sie Stück für Stück wieder. */
  private work(dt: number): void {
    const g = this.g;
    const { term } = this.sector;
    const near = Math.hypot(term.x - g.x, term.z - g.z) < TERM_NEAR;
    if (near && !this.busy) g.sfx.keycard();
    this.busy = near;
    if (!near) {
      this.load = Math.max(0, this.load - (dt / term.time) * TERM_FADE);
      return;
    }
    const was = Math.floor(this.load * 9);
    this.load += dt / term.time;
    if (Math.floor(this.load * 9) > was) g.sfx.play(bits(was));
    const col = this.last ? LIME : DATA;
    const [bx, by, bz] = term.box;
    if (Math.random() < dt * 20) g.parts.spawn(bx + rand(-0.4, 0.4), by + rand(0.5, 1.1), bz + rand(-0.4, 0.4), rand(-0.3, 0.3), rand(0.6, 1.9), rand(-0.3, 0.3), rand(0.3, 0.6), 0.03, col, 0, 1);
    if (this.load < 1) return;
    this.busy = false;
    g.flashes.push({ x: bx, y: by + 0.9, z: bz, radius: 9, col, t: 0, life: 0.8, ball: 0.8 });
    g.screenFlash = Math.max(g.screenFlash, 0.16);
    if (this.last) {
      this.step = 'ende';
      this.endT = 0;
      g.notes.hush();
      g.notes.stage(term.done, 3, { look: 'glow', col: LIME, over: 'KERN ÜBERLADEN' });
      g.sfx.play(meltdown);
      return;
    }
    g.sfx.play(granted);
    g.notes.tick(term.done, DATA, 3.2);
    this.step = 'wahl';
    if (g.perkLeft) g.offer('lift');
  }

  /** Die Schotten zum nächsten Abteil gehen auf, dahinter stehen seine Posten. */
  private advance(): void {
    const g = this.g;
    for (const p of this.sector.seal) this.door(p).locked = false;
    this.no++;
    this.wave = -1;
    this.alarm = false;
    this.step = 'weg';
    for (const p of this.sector.open) {
      const d = this.door(p);
      g.arena.lockDoor(d, false);
      g.flashes.push({ x: d.x, y: 1.2, z: d.z, radius: 7, col: FREE, t: 0, life: 0.8, ball: 0 });
    }
    // (die Wege neu berechnen: eben war dort noch eine Wand)
    g.flowT = 0;
    this.post();
    g.sfx.unbolt();
    g.notes.hint({ title: 'SCHOTT OFFEN', tip: 'WEITER: ' + this.sector.name, col: FREE, time: INTRO_TIME });
  }

  /** Wer vor einem verschlossenen Schott steht, erfährt, was ihm fehlt. */
  private hints(dt: number): void {
    const g = this.g;
    this.hintT -= dt;
    if (this.hintT > 0) return;
    for (const d of g.arena.doors) {
      if (!d.locked || !g.doors.at(d, g.x, g.z, HINT_NEAR)) continue;
      this.hintT = 3.5;
      g.notes.shout(this.step === 'daten' ? 'VERRIEGELT - ERST ZUM TERMINAL' : 'ABGERIEGELT - KLÄRE DAS ABTEIL', SHUT, 1.8, true);
      g.sfx.deny();
      return;
    }
  }

  /** Der Kern schlägt durch: das Licht geht aus, und was sie darin verbrannt haben, steigt auf. */
  private finale(dt: number): void {
    const g = this.g;
    const { x, z } = this.def.core;
    this.endT += dt;
    g.iframes = Math.max(g.iframes, 1);
    if (this.endT < BLAST) {
      g.shake = Math.max(g.shake, 0.3 + 0.5 * (this.endT / BLAST));
      this.outage = Math.sin(this.endT * 47) + Math.sin(this.endT * 19) > 0.4 ? 0.7 : 0;
      return;
    }
    if (!this.blown) {
      this.blown = true;
      this.outage = 1;
      g.shake = 2;
      g.screenFlash = 0.8;
      for (const y of [1, 3, 5.5]) g.flashes.push({ x, y, z, radius: 26, col: LIME, t: 0, life: 1.4, ball: 3 });
      g.notes.stage('SIE SIND FREI', END - BLAST, { look: 'glow', col: LIME, sub: 'DER REAKTOR STEHT STILL' });
    }
    if (Math.random() < dt * 30) {
      const a = Math.random() * 6.283,
        r = 3 + Math.random() * 6;
      g.parts.spawn(x + Math.cos(a) * r, rand(0, 3), z + Math.sin(a) * r, 0, rand(1, 3), 0, rand(0.8, 1.6), 0.04, LIME, 0, 1);
    }
  }

  // ---------------------------------------------------------------- Licht und Bild

  lights(L: LightSet, time: number): void {
    const g = this.g;
    const { x, z } = this.def.core;
    if (this.step === 'ende') {
      const k = this.blown ? Math.max(0, 1 - (this.endT - BLAST) / (END - BLAST)) : 0.4 + 0.5 * Math.random();
      L.add(x, 2.6 + (this.blown ? (this.endT - BLAST) * 0.9 : 0), z, 22, LIME[0] * k, LIME[1] * k, LIME[2] * k);
      return;
    }
    const { box } = this.sector.term;
    if (Math.hypot(box[0] - g.x, box[2] - g.z) < 24) {
      const live = this.step === 'daten';
      const w = live ? (this.busy ? 0.5 + 0.4 * Math.random() : 0.5 + 0.22 * Math.sin(time * 5)) : 0.22;
      const c = this.last ? LIME : DATA;
      L.add(box[0], box[1] + 0.9, box[2], live ? 6 : 3.4, c[0] * w, c[1] * w, c[2] * w);
    }
    if (this.step !== 'weg') return;
    // die offenen Schotten: ein grüner Schein, dem man folgt
    for (const p of this.sector.open) {
      if (Math.hypot(p.x - g.x, p.z - g.z) > 26) continue;
      const w = 0.5 + 0.16 * Math.sin(time * 4);
      L.add(p.x, 1.4, p.z, 5, FREE[0] * w, FREE[1] * w, FREE[2] * w);
    }
  }

  draw(r: Renderer, time: number, rx: number, rz: number): void {
    const g = this.g;
    const pulse = Math.floor(time * 3) & 1;
    // die Terminale der Abteile
    this.def.sectors.forEach((s, i) => {
      const [x, y, z] = s.term.box;
      if (Math.hypot(x - g.x, z - g.z) > 30) return;
      const live = i === this.no && this.step === 'daten';
      const sp = r.rects['acterm' + (live ? 1 : 0)];
      r.lights.sample(x, y + 0.7, z, tmpL, 0.3);
      r.world.billboard(sp, rx, rz, x, y, z, 0.9, (0.9 * sp.h) / sp.w, tmpL, WHITE, 1, 0, 0);
      if (!live) return;
      const col = this.last ? LIME : DATA;
      const y0 = g.arena.groundAt(s.term.x, s.term.z);
      r.add.disc(rx, rz, x, y + 0.8, z, 0.6, col[0], col[1], col[2], 0.2 + 0.1 * Math.sin(time * 5));
      r.add.floorDisc(s.term.x, y0 + 0.03, s.term.z, TERM_NEAR, col[0], col[1], col[2], this.busy ? 0.22 : 0.14 + 0.05 * Math.sin(time * 5));
      const k = (time * 0.7) % 1;
      r.add.ring(s.term.x, y0 + 0.035, s.term.z, TERM_NEAR * (0.7 + 0.3 * k), col[0], col[1], col[2], 0.5 * (1 - k));
      if (this.load > 0) r.add.floorDisc(s.term.x, y0 + 0.04, s.term.z, TERM_NEAR * Math.sqrt(Math.min(1, this.load)), 0.9, 1, 0.9, 0.3);
      r.world.billboard(r.rects['twziel' + pulse], rx, rz, s.term.x, y0 + 1.16 + 0.05 * Math.sin(time * 3.2), s.term.z, 0.36, 0.36, WHITE, col, 1, 0, 1);
    });
    if (this.step === 'weg') {
      // der Pfeil am nächsten offenen Schott
      for (const p of this.sector.open) {
        const d = this.door(p);
        if (Math.hypot(d.x - g.x, d.z - g.z) > 30 || d.pos > 0.4) continue;
        const s = d.axis === 0 ? Math.sign(g.x - d.x) || 1 : Math.sign(g.z - d.z) || 1;
        r.world.billboard(r.rects['twpfeil' + pulse], rx, rz, d.axis === 0 ? d.x + s * 0.8 : d.x, g.arena.groundAt(d.x, d.z) + 0.95 + 0.05 * Math.sin(time * 3.2), d.axis === 0 ? d.z : d.z + s * 0.8, 0.4, 0.4, WHITE, FREE, 1, 0, 1);
      }
    }
    if (this.step === 'ende') this.drawSouls(r, rx, rz);
  }

  /** Sie steigen in Spiralen auf, eine nach der anderen, und verblassen unter dem Dach. */
  private drawSouls(r: Renderer, rx: number, rz: number): void {
    if (!this.blown) return;
    const { x, z } = this.def.core;
    const t0 = this.endT - BLAST;
    for (let i = 0; i < SOULS; i++) {
      const t = t0 - i * 0.11;
      if (t <= 0) continue;
      const a = i * 2.4 + t * (0.5 + (i % 3) * 0.2),
        d = 3.2 + (i % 5) * 1.2 + t * 0.7;
      const y = 0.3 + t * (0.9 + (i % 4) * 0.22);
      const k = Math.min(1, t * 2) * Math.max(0, 1 - y / 7.6);
      if (k <= 0) continue;
      const sx = x + Math.cos(a) * d,
        sz = z + Math.sin(a) * d;
      r.add.disc(rx, rz, sx, y + 0.7, sz, 0.9, LIME[0], LIME[1], LIME[2], 0.16 * k);
      const sp = r.rects['acseele' + (Math.floor(t * 6 + i) & 3)];
      r.world.billboard(sp, rx, rz, sx, y, sz, 1, sp.h / sp.w, WHITE, [0.9, 1, 0.7], k, 0, 0.9, (i & 1) === 0);
    }
  }

  /** Für Sichtprüfungen (?tueren=auf): alle Schotten stehen offen – ohne die Posten dahinter. */
  openAll(): void {
    for (const s of this.def.sectors) for (const p of s.open) this.g.arena.lockDoor(this.door(p), false);
    this.g.flowT = 0;
  }
}
