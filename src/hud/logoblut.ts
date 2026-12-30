// Das Blut am Logo: Es quillt über die Kanten der Lettern, aus den Einschüssen und aus dem Maul des Schädels, läuft
// stockend hinab, staut sich, wo der Stahl aufhört, und tropft – auf die nächste Letter oder daran vorbei. Was liegen
// bleibt, trocknet und verschwindet, darum bleibt der Name lesbar, so lange man auch zusieht.
//
// Gerechnet wird Punkt für Punkt im Raster des Logos, wie beim Blut auf dem Helm-Visier (game/helm.ts), und in festen
// Schritten mit eigenem Zufall: die Partien merken davon nichts.
import { AIR, type LogoArt, SKIN, type Spring } from '../art/logo';
import { clamp, mulberry32 } from '../core/util';
import { type Col, Pix, ramp } from '../gfx/pix';

/** getrocknet, Rand, dunkel, satt, hell, Glanz, Glanzlicht */
const GORE = ramp('#4a0a10', '#640a11', '#7d0910', '#b01116', '#dc2622', '#ff7a66', '#fff2ea');
/** Ein Schritt (s) */
const STEP = 1 / 30;
/** So dick bleibt die Spur eines Rinnsals */
const TRAIL = 0.75;
/** Darunter ist es angetrocknet */
const DRY = 0.36;
const FALL = 210;

/** Ein Rinnsal; hang > 0: es staut sich an einer Kante, so lange noch */
interface Run {
  x: number;
  y: number;
  v: number;
  vt: number;
  /** so viele Punkte weit reicht es noch */
  m: number;
  /** Breite der Spur: 1 bis 3; der Tropfen vorn ist breiter */
  w: number;
  hold: number;
  next: number;
  hang: number;
  /** so voll ist der Tropfen, der dort hängt (0..1) */
  full: number;
}
/** Was fliegt. stick: so lange noch, dann klebt es an dem, wovor es gerade ist (0 = es fällt, bis es auf etwas trifft) */
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  big: boolean;
  stick: number;
  life: number;
  /** es war schon frei in der Luft: erst danach kann es auf etwas landen */
  free: boolean;
}

export class LogoBlood {
  /** das Bild davon; dirty: es hat sich geändert */
  readonly pix: Pix;
  dirty = true;
  readonly drops: Drop[] = [];
  /** wo unter dem Logo etwas gelandet ist, seit zuletzt jemand nachsah */
  readonly landed: { x: number; big: boolean }[] = [];
  /** was haftet: Dicke je Punkt */
  private readonly wet: Float32Array;
  /** ... und beim Malen obendrauf die Tropfen, die gerade laufen oder hängen */
  private readonly top: Float32Array;
  private readonly runs: Run[] = [];
  /** Quellen: wann das nächste Rinnsal kommt; bei Kanten je Spalte, wo der Stahl beginnt und wie weit das Blut darüberhängt */
  private readonly wells: { s: Spring; t: number; roof: number[]; lap: number[] }[];
  private time = 0;
  private readonly rng = mulberry32(1993);
  private rest = 0;
  private spurt = 3;

  /** floor(x) = Zeile, auf der etwas liegen bleibt, das am Logo vorbeifällt */
  constructor(
    private readonly art: LogoArt,
    private readonly floor: (x: number) => number,
  ) {
    const { w, h } = art.logo;
    this.pix = new Pix(w, h);
    this.wet = new Float32Array(w * h);
    this.top = new Float32Array(w * h);
    this.wells = art.springs.map((s) => ({
      s,
      t: this.rand(0, 1.5),
      roof: s.kind !== 'edge' ? [] : Array.from({ length: s.x1 - s.x + 1 }, (_, i) => {
        for (let y = 0; y < h; y++) if (this.on(s.x + i, y) !== AIR) return y;
        return -1;
      }),
      lap: Array.from({ length: s.x1 - s.x + 1 }, (_, i) => (i % 3 === 1 ? this.rand(1.5, 7) : 0)),
    }));
  }

  private rand(a: number, b: number): number {
    return a + (b - a) * this.rng();
  }
  private on(x: number, y: number): number {
    const { w, h } = this.pix;
    return x < 0 || y < 0 || x >= w || y >= h ? AIR : this.art.surf[y * w + x];
  }

  /** much: wie viel fließt (die Einstellung Blut: 0 = gar nichts, 1 = wie gedacht) */
  update(dt: number, much: number): void {
    this.rest = Math.min(this.rest + dt, 0.25);
    while (this.rest >= STEP) {
      this.rest -= STEP;
      this.step(much);
    }
  }
  /** Spult vor: beim ersten Blick soll es schon eine Weile bluten */
  skip(time: number, much: number): void {
    for (let t = 0; t < time; t += STEP) this.step(much);
    this.landed.length = 0;
  }

  /** Mit einem Schlag fängt es an: aus allen Löchern schießt es, und über den Lettern spritzt es auf */
  burst(): void {
    for (const { s } of this.wells) {
      const n = s.kind === 'hole' ? 9 : 5;
      for (let i = 0; i < n; i++)
        this.drops.push({ x: this.rand(s.x, s.x1 + 1), y: s.y < 0 ? this.rand(20, 34) : s.y, vx: this.rand(-70, 70), vy: this.rand(-110, -30), big: i < 3, stick: this.rand(0.2, 0.7), life: 3, free: false });
    }
  }

  // ---------------------------------------------------------------- Fließen

  /** Ein Tropfen Blut auf der Fläche, um (x, y), Halbmesser r; dick in der Mitte */
  private dab(x: number, y: number, r: number, thick = r, to = this.wet): void {
    const { w, h } = this.pix;
    for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(h - 1, y + r); j++)
      for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, x + r); i++) {
        const d = Math.hypot(i + 0.5 - x, j + 0.5 - y) / r;
        if (d < 1) to[j * w + i] = Math.max(to[j * w + i], thick * Math.sqrt(1 - d * d) + 0.2);
      }
  }

  private flow(x: number, y: number, m: number, w: number): void {
    // (wo schon eines läuft, wird es kein zweites)
    if (this.runs.length >= 50 || this.runs.some((q) => Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 7)) return;
    this.runs.push({ x, y, v: 0, vt: this.rand(9, 26), m, w, hold: this.rand(0.1, 0.8), next: this.rand(0.3, 1), hang: 0, full: 0 });
  }

  private step(much: number): void {
    this.time += STEP;
    this.dirty = true;
    this.well(much);
    this.dry(much);
    for (const q of this.runs) this.run(q);
    for (let i = this.runs.length - 1; i >= 0; i--) if (this.runs[i].m <= 0) this.runs.splice(i, 1);
    for (const d of this.drops) this.fly(d);
    for (let i = this.drops.length - 1; i >= 0; i--) if (this.drops[i].life <= 0) this.drops.splice(i, 1);
  }

  /** Es quillt nach */
  private well(much: number): void {
    if (much <= 0) return;
    for (const q of this.wells) {
      const { s } = q;
      if (s.kind === 'edge')
        q.roof.forEach((y, i) => {
          if (y < 0) return;
          // zur Mitte hin dicker, und in Zungen hängt es über
          const k = Math.min(1, (i + 1) / 3, (q.roof.length - i) / 3);
          this.dab(s.x + i + 0.5, y + 1 + 0.5 * k, 1 + 0.9 * k);
          const lap = q.lap[i] * k * (0.8 + 0.25 * Math.sin(this.time * 0.5 + i));
          for (let n = 0; n < lap; n++) if (this.on(s.x + i, y + 2 + n) !== AIR) this.dab(s.x + i + 1, y + 2.5 + n, 1.1, n + 1 >= lap ? 1.5 : 0.8);
        });
      else if (s.kind === 'maw') for (let x = s.x; x <= s.x1; x++) this.dab(x + 0.5, s.y + 0.5 + ((x * 7) % 3), 0.9);
      else this.dab(s.x + 0.5, s.y + 0.5, 1.2);
      q.t -= STEP * much;
      if (q.t > 0) continue;
      const heavy = this.rng() < 0.34;
      if (s.kind === 'edge') {
        q.t = this.rand(3.4, 9);
        const i = Math.floor(this.rand(0.15, 0.85) * q.roof.length);
        if (q.roof[i] >= 0) this.flow(s.x + i, q.roof[i] + 2, heavy ? this.rand(36, 70) : this.rand(8, 30), heavy ? 3 : 2);
      } else if (s.kind === 'maw') {
        q.t = this.rand(0.7, 2);
        this.flow(Math.round(this.rand(s.x, s.x1)), s.y + 1, this.rand(8, 26), this.rng() < 0.6 ? 2 : 1);
      } else {
        q.t = this.rand(5, 12);
        // (aus der Stirn nur bis zum Auge: der Blick bleibt frei)
        const brow = this.on(s.x, s.y + 1) === SKIN;
        this.flow(s.x, s.y + 1, brow ? this.rand(4, 8) : this.rand(10, 30), brow ? 1 : 2);
      }
    }
    // ab und zu stößt es aus einem der Löcher
    this.spurt -= STEP * much;
    if (this.spurt > 0) return;
    this.spurt = this.rand(2.6, 6);
    const holes = this.wells.filter((q) => q.s.kind === 'hole');
    const { s } = holes[Math.floor(this.rng() * holes.length)];
    const lean = this.rand(-1, 1);
    for (let i = 0; i < 11; i++) this.drops.push({ x: s.x, y: s.y - 1, vx: lean * 34 + this.rand(-22, 22), vy: this.rand(-78, -22), big: i < 4, stick: this.rand(0.3, 0.8), life: 3, free: false });
  }

  /** Dickes läuft ab, Dünnes trocknet; was frei in der Luft hängt, hält gar nicht */
  private dry(much: number): void {
    const { wet } = this;
    const { surf } = this.art;
    const thin = STEP * (much > 0 ? 0.09 : 0.4);
    for (let i = 0; i < wet.length; i++) {
      const v = wet[i];
      if (v === 0) continue;
      let n = v > TRAIL ? v - (v - TRAIL) * STEP * 3.2 - thin : v - thin * (v < DRY ? 0.6 : 1);
      if (surf[i] === AIR) n = v - STEP * 9;
      wet[i] = n > 0.04 ? n : 0;
    }
  }

  /** Mitte der Spur */
  private mid(q: Run): number {
    return q.x + q.w / 2;
  }

  private run(q: Run): void {
    if (q.hang > 0) {
      this.drip(q);
      return;
    }
    if (q.hold > 0) {
      q.hold -= STEP;
      return;
    }
    // stockt und läuft wieder los
    q.next -= STEP;
    if (q.next <= 0) {
      q.next = this.rand(0.25, 0.9);
      q.vt = this.rand(7, 30) * (0.6 + q.m / 60);
      if (this.rng() < 0.24) {
        q.hold = this.rand(0.15, 0.7);
        q.v *= 0.2;
      }
    }
    q.v += (q.vt - q.v) * 0.12;
    const y0 = Math.floor(q.y);
    q.y += q.v * STEP;
    for (let y = y0; y < Math.floor(q.y); y++) {
      q.m--;
      if (this.on(q.x, y + 1) === AIR) {
        // hier hört der Stahl auf
        q.y = y;
        q.hang = this.rand(0.35, 1.3);
        return;
      }
      if (this.rng() < 0.06) {
        const x = q.x + (this.rng() < 0.5 ? -1 : 1);
        if (this.on(x, y + 1) !== AIR) q.x = x;
      }
      this.dab(this.mid(q), y + 0.5, q.w / 2 + 0.1, TRAIL);
    }
  }

  /** An der Kante: der Tropfen wird schwerer, zieht sich lang und reißt ab */
  private drip(q: Run): void {
    q.full += STEP / q.hang;
    const y = Math.floor(q.y);
    this.dab(this.mid(q), y + 0.5, q.w / 2 + 0.1, TRAIL);
    if (q.full < 1) return;
    this.drops.push({ x: q.x, y: y + 4, vx: 0, vy: 6, big: q.w > 1, stick: 0, life: 4, free: false });
    // ist noch etwas übrig, sammelt sich der nächste – jeder braucht länger
    q.m -= 9;
    q.full = 0;
    q.hang = Math.min(3, q.hang * 1.5 + 0.2);
    if (q.w > 1 && q.m < 24) q.w--;
  }

  private fly(d: Drop): void {
    d.life -= STEP;
    d.vy += FALL * STEP;
    const y0 = Math.floor(d.y);
    d.x += d.vx * STEP;
    d.y += d.vy * STEP;
    const x = Math.floor(d.x);
    if (d.stick > 0) {
      d.stick -= STEP;
      if (d.stick > 0) return;
      // klatscht gegen das, wovor es fliegt
      if (this.on(x, Math.floor(d.y)) !== AIR) {
        this.dab(d.x + 0.5, d.y + 0.5, d.big ? 1.7 : 1.1);
        if (d.big && this.rng() < 0.4 && this.on(x, Math.floor(d.y)) !== SKIN) this.flow(x, Math.floor(d.y), this.rand(4, 16), 1);
        d.life = 0;
      } else d.free = true;
      return;
    }
    const floor = this.floor(d.x);
    for (let y = y0 + 1; y <= Math.floor(d.y); y++) {
      if (y >= floor) {
        this.landed.push({ x: d.x, big: d.big });
        this.crown(d, floor - 1);
        return;
      }
      if (this.on(x, y) === AIR) d.free = true;
      else if (d.free) {
        this.dab(d.x + 0.5, y + 0.5, d.big ? 1.9 : 1.2);
        if ((d.big || this.rng() < 0.3) && this.on(x, y) !== SKIN) this.flow(x, y + 1, this.rand(4, 20), d.big && this.rng() < 0.4 ? 2 : 1);
        this.crown(d, y - 1);
        return;
      }
    }
  }
  /** Es schlägt auf und spritzt */
  private crown(d: Drop, y: number): void {
    d.life = 0;
    if (Math.abs(d.vx) > 0 && !d.big) return;
    for (let i = 0; i < (d.big ? 5 : 3); i++) this.drops.push({ x: d.x, y, vx: this.rand(-34, 34), vy: this.rand(-48, -20), big: false, stick: 0, life: this.rand(0.16, 0.34), free: false });
  }

  // ---------------------------------------------------------------- Malen

  /** Der Tropfen, der vorn an einem Rinnsal sitzt oder unten daran hängt */
  private bead(q: Run): void {
    const x = this.mid(q),
      y = Math.floor(q.y),
      slim = q.w / 2 + 0.1,
      fat = q.w / 2 + (q.w > 2 ? 0.55 : 0.75);
    if (q.hang === 0) {
      this.dab(x, y + 0.5, fat, fat, this.top);
      this.dab(x, y - 1, slim, 1, this.top);
      return;
    }
    if (q.full > 0.2) this.dab(x, y + 1.5, q.full > 0.55 ? fat : slim, fat, this.top);
    if (q.full > 0.55) this.dab(x, y + 2.5, fat, fat, this.top);
    if (q.full > 0.85) this.dab(x, y + 3.5, fat, fat, this.top);
  }

  paint(): Pix {
    const { pix, top } = this;
    const { w, h, d } = pix;
    top.set(this.wet);
    for (const q of this.runs) this.bead(q);
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : top[y * w + x]);
    d.fill(0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const v = top[y * w + x];
        if (v === 0) continue;
        if (v < DRY) {
          // angetrocknet: es bröckelt im Raster weg
          if (v > 0.27 || (v > 0.14 ? (x + y) & 1 : x & 1 && y & 1)) pix.set(x, y, GORE[v > 0.2 ? 1 : 0]);
          continue;
        }
        const l = at(x - 1, y),
          r = at(x + 1, y),
          o = at(x, y - 1),
          u = at(x, y + 1);
        let c: number;
        if (v > 1.05 && r > 0.6 && u > 0.6 && v >= l && o <= v && (l < 1.05 || o < 1.05)) c = l < DRY || o < DRY ? 6 : 5;
        else if (l < DRY && r < DRY) c = 3;
        else if (r < DRY || u < DRY) c = 2;
        else if (l < DRY || o < DRY) c = 4;
        else c = 3;
        pix.set(x, y, GORE[c] as Col);
      }
    this.dirty = false;
    return pix;
  }
}
