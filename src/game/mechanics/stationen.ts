// Stationen: eine Arena als Level (ArenaDef.stations). Statt eines großen Platzes liegen mehrere Orte hintereinander, jeder mit
// seinem Altar und einer festen Zahl von Wellen. Solange die nicht überstanden sind, ist sein Ausgang mit einem Fallgitter
// versperrt. Ist die letzte geschafft, geht das Gitter hoch und die Uhr bleibt stehen: Der Spieler geht weiter, wann er will. Betritt
// er den nächsten Ort, fällt hinter ihm das Gitter, und dort beginnt es von vorn.
//
// Ein Ort ist, was zwischen den Gittern zusammenhängt. Nur dort tritt die Brut an (Arena.confine: daran hängen Pforten, Schwarm,
// Langfinger und Fürst). Wer dort herrscht, liest ai/lord.ts hier ab, die Farbstimmung draw/theme.ts, den Altar rules/rules.ts.
import type { Himmelsname } from '../../art/himmel';
import type { StationDef } from '../arena-def';
import { DIRS, type Gate } from '../arena';
import type { Game } from '../game';
import type { Camera, LightSet, Renderer, Theme } from '../../gfx/renderer';
import { PLAYER_R, WHITE } from '../common';
import { GOLD } from '../data/enemies';
import { gateVol } from './gates';

/** So lange nach der letzten Welle (s) geht das Gitter hoch: erst der Jubel, dann der Weg */
const OPEN_AFTER = 2;
/** So lange (s) ist es am neuen Ort still, ehe dort die erste Welle kommt */
const CALM = 7;
/** So weit hinter dem Gitter muss man stehen, damit es fällt */
const PAST = 0.5 + PLAYER_R + 0.7;
/** So lange (s) wechselt die Farbstimmung von einem Ort zum nächsten */
const MOOD_TIME = 3;

/** Überblendet zwei Farbstimmungen, Zahl für Zahl; was nur eine von beiden hat, gilt gleich ganz */
function blend<V>(a: V, b: V, k: number): V {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * k) as V;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => blend(v, b[i], k)) as V;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const out = { ...a } as Record<string, unknown>;
    for (const [key, v] of Object.entries(b)) out[key] = key in a ? blend((a as Record<string, unknown>)[key], v, k) : v;
    return out as V;
  }
  return b ?? a;
}

export class Stations {
  /** An der wievielten ist man (ab 0) */
  at = 0;
  /** Ihre Wellen sind überstanden: die Uhr steht, bis der Spieler weitergeht */
  done = false;
  /** ... und das Gitter ist auf dem Weg nach oben */
  open = false;
  private openIn = 0;
  /** je Zelle: die Station, zu der sie gehört (-1: keine – Mauer, Gitter, Gang dazwischen) */
  private readonly roomOf: Int8Array;
  /** je Station: ihr Gitter zurück und das zur nächsten */
  private readonly back: (Gate | null)[];
  private readonly forth: (Gate | null)[];
  /** Farbstimmung: von – nach, und wie weit sie schon ist (0..1) */
  private from: Theme;
  private to: Theme;
  private k = 1;
  /** An welchen Ort Farbe und Himmel gerade gehören: schon im Gang an den nächsten */
  private look = 0;

  constructor(
    private readonly g: Game,
    readonly list: StationDef[],
  ) {
    const A = g.arena;
    this.roomOf = new Int8Array(A.w * A.h).fill(-1);
    const bars = new Set(A.gates.flatMap((gt) => gt.cells));
    // (Türen stehen noch zu, gehen aber jedem auf: Was dahinter liegt, gehört dazu)
    const tueren = new Set(A.doors.flatMap((d) => d.cells));
    list.forEach((s, n) => {
      const todo = [Math.floor(s.start.z) * A.w + Math.floor(s.start.x)];
      this.roomOf[todo[0]] = n;
      while (todo.length) {
        const i = todo.pop()!;
        for (const [dx, dz] of DIRS) {
          const j = i + dz * A.w + dx,
            x = (i % A.w) + dx;
          // (über der Leere reicht ein Ort bis an den Rand der Karte)
          if (x < 0 || x >= A.w || j < 0 || j >= A.hard.length) continue;
          if ((A.hard[j] && !A.glas[j] && !tueren.has(j)) || bars.has(j) || this.roomOf[j] >= 0) continue;
          this.roomOf[j] = n;
          todo.push(j);
        }
      }
    });
    const gate = (at?: [number, number]): Gate | null => (at ? A.gates.find((gt) => gt.cells.includes(Math.floor(at[1]) * A.w + Math.floor(at[0])))! : null);
    this.back = list.map((s) => gate(s.back));
    this.forth = list.map((s) => gate(s.forth));
    for (const gt of this.forth) if (gt) this.set(gt, true);
    this.from = this.to = this.mood(0);
    this.settle();
  }

  get now(): StationDef {
    return this.list[this.at];
  }

  /** Die letzte Welle vor dieser Station */
  private before(n: number): number {
    // (im Turm zählen die Wellen der Etagen darunter mit)
    let sum = this.g.arena.def.turm?.vor ?? 0;
    for (let i = 0; i < n; i++) sum += this.list[i].waves;
    return sum;
  }

  /** Die wievielte Welle dieser Station läuft (oder lief zuletzt; 0: noch keine) */
  get wave(): number {
    return Math.max(0, this.g.wave - this.before(this.at));
  }

  /** Alle Wellen des Levels */
  get waves(): number {
    return this.before(this.list.length);
  }

  /** Stand sie eben im Bild, war es die letzte dieser Station? */
  get last(): boolean {
    return this.wave >= this.now.waves;
  }

  /** Wohin es weitergeht: auf dem Radar und für den Autopiloten (null: hier ist noch zu tun) */
  get way(): { x: number; z: number } | null {
    if (!this.open) return null;
    const gt = this.forth[this.at];
    // (wer durch das Gitter ist, geht auf den nächsten Ort zu)
    return !gt ? null : this.room(this.g.x, this.g.z) === this.at ? gt : this.list[this.at + 1].start;
  }

  /** ... und der Autopilot geht gleich bis dorthin, wo hinter ihm das Gitter fällt */
  get goal(): { x: number; z: number } | null {
    return this.open ? this.list[this.at + 1].start : null;
  }

  get theme(): Theme {
    return this.k >= 1 ? this.to : blend(this.from, this.to, this.k * this.k * (3 - 2 * this.k));
  }

  get himmel(): Himmelsname | null {
    const { himmel } = this.list[this.look];
    return himmel === undefined ? (this.g.arena.def.himmel ?? null) : himmel;
  }

  private mood(n: number): Theme {
    return this.list[n].theme ?? this.g.arena.def.theme;
  }

  private room(x: number, z: number): number {
    return this.roomOf[Math.floor(z) * this.g.arena.w + Math.floor(x)] ?? -1;
  }

  /** Das Gitter, das hinter dem Spieler fiel (null: keins) */
  get zurueck(): Gate | null {
    return this.back[this.at];
  }

  /** Gehört dieser Ort zu der Station, an der man ist? */
  hier(x: number, z: number): boolean {
    return this.room(x, z) === this.at;
  }

  /** Ein verschlossener Nebenraum steht offen: Ab jetzt gehört er (beide Ecken eingeschlossen) samt seiner Tür zu dem Ort, an dem man ist */
  dazu([x0, z0, x1, z1]: readonly [number, number, number, number], tuer: Gate): void {
    const { w, hard } = this.g.arena;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (!hard[z * w + x]) this.roomOf[z * w + x] = this.at;
    for (const i of tuer.cells) this.roomOf[i] = this.at;
  }

  private set(gt: Gate, shut: boolean): void {
    this.g.arena.setGate(gt, shut);
    gt.next = shut;
    gt.moving = 0;
    gt.pos = shut ? 0 : 1;
  }

  /** Hier ist man jetzt: nur hier tritt die Brut an, und nur hier fällt Glut vom Himmel fährt der Blitz in die Räder oder zieht der Sog, wenn es der Ort will. */
  private settle(): void {
    const { g } = this;
    this.done = this.open = false;
    g.arena.confine((i) => this.roomOf[i] === this.at);
    const hot = this.now.embers === true;
    if (hot && !g.arena.hasEmbers) g.hell.wake();
    g.arena.hasEmbers = hot;
    g.gewitter.init();
    g.sog.init();
    g.rifts.list.length = 0;
    // (im Aufzug kommt keine Welle: gleich geht die Tür auf – oder es geht nach oben)
    if (!this.now.waves) {
      this.done = true;
      this.openIn = OPEN_AFTER;
    }
  }

  /** Eine Welle beginnt. Gehört sie zu einer anderen Station (nur zum Testen: ?welle=5), steht man gleich dort. */
  begin(wave: number): void {
    let n = 0;
    while (n < this.list.length - 1 && wave > this.before(n + 1)) n++;
    if (n !== this.at) this.jump(n);
  }

  /** Zum Testen (?station=3): stellt den Spieler an den Anfang dieser Station, was davor lag, ist geschafft. */
  jump(n: number): void {
    const { g } = this;
    this.at = Math.max(0, Math.min(this.list.length - 1, n));
    g.wave = Math.max(g.wave, this.before(this.at));
    this.list.forEach((_, i) => {
      const f = this.forth[i],
        b = this.back[i];
      if (f) this.set(f, i >= this.at);
      // (das Gitter zum nächsten Ort hin ist dessen hinteres: Es bleibt zu)
      if (b && (i <= this.at || b !== this.forth[i - 1])) this.set(b, i <= this.at);
    });
    this.settle();
    this.from = this.to = this.mood(this.at);
    this.k = 1;
    this.look = this.at;
    const { x, z, yaw } = this.now.start;
    g.place(x, z, yaw);
  }

  /** Eine Welle ist geschafft. War es die letzte hier, geht es weiter – true: die Pause hat keine Uhr. */
  cleared(): boolean {
    if (!this.last || !this.forth[this.at]) return false;
    this.done = true;
    this.openIn = OPEN_AFTER;
    return true;
  }

  update(dt: number): void {
    const { g } = this;
    if (this.k < 1) this.k = Math.min(1, this.k + dt / MOOD_TIME);
    if (!this.done || g.dead || !this.forth[this.at]) return;
    if (!this.open) {
      // (in der Lüftung steht erst der große Ventilator im Weg)
      if (g.turm?.lueftung.treibt) return;
      // (wer noch einen Segen wählt, soll sehen, wie es aufgeht)
      if (g.choiceT > 0 || g.choice || (this.openIn -= dt) > 0) return;
      this.open = true;
      const gt = this.forth[this.at]!;
      gt.next = false;
      gt.moving = 1;
      g.sfx.gateRise(Math.max(0.6, gateVol(Math.hypot(gt.x - g.x, gt.z - g.z))));
      return;
    }
    const n = this.at + 1;
    const here = this.room(g.x, g.z);
    // schon im Gang zieht die Stimmung des nächsten Ortes auf
    if (here !== this.at && this.to !== this.mood(n)) {
      this.from = this.to;
      this.to = this.mood(n);
      this.k = 0;
      this.look = n;
    }
    if (here === n) {
      const gt = this.back[n]!;
      if ((gt.axis === 0 ? Math.abs(g.x - gt.x) : Math.abs(g.z - gt.z)) > PAST) this.enter(n);
    }
  }

  /** Der Spieler ist da: hinter ihm fällt das Gitter, und gleich kommt hier die erste Welle. */
  private enter(n: number): void {
    const { g } = this;
    this.at = n;
    const gt = this.back[n]!;
    gt.next = true;
    gt.moving = -1;
    this.settle();
    g.rules.carry();
    g.director.restT = CALM;
    if (g.turm?.ankunft(n)) return;
    const { name, tip } = this.now;
    g.notes.stage(name, 3.6, { over: 'STATION ' + (n + 1) + ' OF ' + this.list.length, sub: tip ?? (this.now.waves === 1 ? 'ONE WAVE' : this.now.waves + ' WAVES'), subCol: WHITE });
  }

  // ---------------------------------------------------------------- Bild

  /** Der offene Ausgang leuchtet golden wie das Tor am Ende */
  lights(L: LightSet, time: number): void {
    if (!this.open) return;
    const gt = this.forth[this.at]!;
    const k = (0.75 + 0.2 * Math.sin(time * 2.6)) * gt.pos;
    L.add(gt.x, gt.y + 1.1, gt.z, 7, GOLD[0] * k, GOLD[1] * k, GOLD[2] * k);
  }

  draw(r: Renderer, cam: Camera, time: number): void {
    if (!this.open) return;
    const gt = this.forth[this.at]!;
    const k = (0.8 + 0.2 * Math.sin(time * 2.6)) * gt.pos;
    const [cr, cg, cb] = GOLD;
    r.add.floorDisc(gt.x, gt.y + 0.03, gt.z, gt.half + 0.5, cr, cg, cb, 0.3 * k);
    // ein Schleier aus Licht steht im Durchgang
    for (let i = 0; i < 3; i++) {
      const u = (i - 1) * gt.half * 0.6;
      const x = gt.x + (gt.axis === 0 ? 0 : u),
        z = gt.z + (gt.axis === 0 ? u : 0);
      r.add.beam(x, gt.y, z, x, gt.y + gt.height, z, cam.x, cam.y, cam.z, gt.half * 0.42, cr, cg, cb, 0.16 * k);
    }
  }
}
