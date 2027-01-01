// Ein Deathmatch: jeder gegen jeden, mit den klassischen Waffen. Wer fällt, steht woanders wieder auf und fängt mit der Pistole neu an. Was es sonst gibt,
// liegt in der Arena (plaetze.ts). Zu Ende ist es, wenn einer genug Kills hat oder die Zeit um ist.
//
// Der Kampf läuft im selben Spiel wie immer: Game mit `match` gesetzt. Der Direktor ruht dann, es kommen keine Wellen, kein Fürst und kein Segen. Die
// Söldner sind Gegner wie andere auch (`duelist`), nur denkt für jeden ein Rivale (rivale.ts). An diesen Stellen fragt Game hier nach: update und draw
// je Bild, schlaegt (der Spieler trifft einen), faellt (einer stirbt) und gefallen (der Spieler stirbt).
import { clamp } from '../../core/util';
import type { Camera, LightSet, Renderer, RGB } from '../../gfx/renderer';
import { erwischt, fuehrt, gong, tickt } from '../../klang/match';
import { S_DYING } from '../common';
import { KALIBER, WAFFEN, type WaffenId } from '../data/arsenal';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import { ANGERECHNET, type Aufstellung, AUSKLANG, BOT_LIEGT, COUNTDOWN, FALLEN, GEGNER, GLEICH, LIEGT, PUNKT, SCHUTZ, STUFEN, ZIELE } from './data';
import { Geschosse } from './geschosse';
import type { Kaempfer } from './kaempfer';
import { Plaetze } from './plaetze';
import { Rivale } from './rivale';

/** So heißt der Spieler auf der Tafel, und in dieser Farbe steht er dort */
const DU = 'DU',
  GOLD: RGB = [1, 0.86, 0.36];
/** So lange (s) steht eine Meldung */
const STEHT = 5;
/** Ab so vielen in Folge wird ausgerufen */
const FOLGEN: Record<number, string> = { 3: 'BLUTRAUSCH', 5: 'SCHLACHTFEST', 8: 'UNAUFHALTSAM', 12: 'HÖLLENFÜRST' };

/** Der Spieler, wie ihn die anderen sehen */
class Ich implements Kaempfer {
  readonly name = DU;
  readonly col = GOLD;
  readonly leib = null;
  kills = 0;
  tode = 0;
  serie = 0;
  von: Kaempfer | null = null;
  womit = '';
  vonT = -99;
  laut = -99;
  constructor(private readonly g: Game) {}
  get lebt(): boolean {
    return !this.g.dead;
  }
  get gefeit(): boolean {
    return this.g.match!.schutz > 0;
  }
  get x(): number {
    return this.g.x;
  }
  get y(): number {
    return this.g.y;
  }
  get z(): number {
    return this.g.z;
  }
  get vx(): number {
    return this.g.pvx;
  }
  get vz(): number {
    return this.g.pvz;
  }
}

/** Wer wen womit erledigt hat (wer === wen: er sich selbst) */
export interface Meldung {
  wer: Kaempfer;
  wen: Kaempfer;
  womit: string;
  t: number;
}

export class Match {
  readonly ich: Ich;
  readonly bots: Rivale[];
  /** alle, der Spieler zuerst */
  readonly alle: Kaempfer[];
  readonly geschosse: Geschosse;
  readonly plaetze: Plaetze;
  /** so lange läuft es schon (s) – auch, während der Spieler liegt */
  zeit = 0;
  meldungen: Meldung[] = [];
  /** Es ist entschieden; seit so vielen Sekunden */
  vorbei = false;
  vorbeiT = 0;
  /** so lange (s) liegt der Spieler noch; so lange geschieht ihm nichts, seit er wieder steht */
  liegt = 0;
  schutz = 0;
  /** Er ist eben wieder aufgestanden (app/play.ts putzt ihm das Visier) */
  frisch = false;
  /** seit dem letzten Treffer, den er einsteckte (s) */
  private trafT = 9;
  private schuesse = 0;
  private vorn: Kaempfer | null = null;
  private sagte = -1;
  /** wer in diesem Bild seinen Weg schon nachgesehen hat */
  private karten = 0;

  constructor(
    private readonly g: Game,
    readonly wahl: Aufstellung,
  ) {
    g.match = this;
    g.diff = { ...g.diff, ...GLEICH };
    g.hp = g.maxHp = GLEICH.hp;
    g.lives = 0;
    g.director.off = true;
    this.ich = new Ich(g);
    const k = STUFEN[clamp(wahl.stufe, 0, STUFEN.length - 1)];
    this.bots = GEGNER.slice(0, wahl.bots).map((b, i) => new Rivale(g, this, i, b.name, b.col, k));
    this.alle = [this.ich, ...this.bots];
    this.geschosse = new Geschosse(g, this);
    this.plaetze = new Plaetze(g);
    // alle auf einmal, jeder in seiner Ecke
    for (const b of this.bots) this.stell(b);
    g.sfx.play(gong(false));
  }

  // ---------------------------------------------------------------- Stand

  /** Kills, die es zum Sieg braucht (0: es geht auf Zeit) */
  get bis(): number {
    return this.wahl.ende === 'kills' ? ZIELE.kills[this.wahl.ziel] : 0;
  }
  /** So viele Sekunden bleiben (null: es geht auf Kills) */
  get rest(): number | null {
    return this.wahl.ende === 'zeit' ? Math.max(0, ZIELE.zeit[this.wahl.ziel] * 60 - this.zeit) : null;
  }
  /** Die Tafel: wer vorn liegt, steht oben */
  get tafel(): Kaempfer[] {
    return [...this.alle].sort((a, b) => b.kills - a.kills || a.tode - b.tode || this.alle.indexOf(a) - this.alle.indexOf(b));
  }
  /** Der wievielte ist der Spieler? */
  get rang(): number {
    return 1 + this.alle.filter((o) => o.kills > this.ich.kills || (o.kills === this.ich.kills && o.tode < this.ich.tode)).length;
  }
  /** Zeit für das Ergebnis */
  get fertig(): boolean {
    return this.vorbei && this.vorbeiT >= AUSKLANG;
  }
  /** So schnell läuft die Zeit: Ist es entschieden, dehnt sie sich */
  get lauf(): number {
    return this.vorbei ? 0.3 : 1;
  }

  /** So laut spielt die Musik (0..3): je nachdem, wie viel um den Spieler herum los ist */
  get hitze(): number {
    return this.vorbei ? 0 : clamp(0.6 + this.bots.filter((b) => b.lebt && this.entdeckt(b)).length * 0.7 + (this.g.overdrive > 0 ? 1 : 0), 0, 3);
  }
  /** Weiß der Spieler gerade, wo der ist? Weil er ihn vor sich hat oder schießen hört (Radar) */
  entdeckt(b: Rivale): boolean {
    const { g } = this;
    const dx = b.x - g.x,
      dz = b.z - g.z,
      d = Math.hypot(dx, dz);
    if (d < 2.5 || (this.zeit - b.laut < 1 && d < 16)) return true;
    return dx * Math.cos(g.yaw) + dz * Math.sin(g.yaw) > d * 0.5 && g.arena.sight(g.x, g.y + 0.9, g.z, b.x, b.y + 0.8, b.z);
  }

  // ---------------------------------------------------------------- Ein Bild lang

  update(dt: number): void {
    const { g } = this;
    this.karten = 0;
    this.trafT += dt;
    for (const m of this.meldungen) m.t += dt;
    if (this.meldungen.length && this.meldungen[0].t > STEHT) this.meldungen.shift();
    this.geschosse.update(dt);
    if (this.vorbei) {
      // (gemessen in der Zeit des Spielers, nicht in der gedehnten)
      this.vorbeiT += dt / this.lauf;
      return;
    }
    this.zeit += dt;
    this.plaetze.update(dt);
    // wer schießt, den hört man – und den schützt nichts mehr
    const n = g.rules.arsenal?.log.shots ?? 0;
    if (n !== this.schuesse) {
      this.schuesse = n;
      this.ich.laut = this.zeit;
      this.schutz = 0;
    }
    if (this.schutz > 0) {
      this.schutz -= dt;
      g.iframes = Math.max(g.iframes, Math.min(0.05, this.schutz));
    }
    if (g.dead && (this.liegt -= dt) <= 0) this.aufstehen();
    for (const b of this.bots) {
      if (b.lebt) this.hebtAuf(b);
      else if ((b.liegt -= dt) <= 0) this.stell(b);
    }
    this.zaehlt();
  }

  /** Darf jetzt jemand seinen Weg neu suchen? Einer je Bild: Sonst stockt es, wenn es alle zugleich wollen */
  karte(): boolean {
    return this.karten++ < 1;
  }

  private hebtAuf(b: Rivale): void {
    const { g } = this;
    for (const p of g.pickups) {
      if (p.ttl <= 0 || Math.hypot(p.x - b.x, p.z - b.z) > 0.75 || Math.abs(p.y - b.y) > 1.2 || !b.nimmt(p)) continue;
      p.ttl = 0;
      const c: RGB = p.kind === 'waffe' ? WAFFEN[p.waffe!].col : p.kind === 'mun' ? KALIBER[p.cal!].col : p.kind === 'over' ? [1, 0.9, 0.3] : [1, 0.5, 0.65];
      g.parts.burst(p.x, b.y + 0.5, p.z, 8, c, 2, 0.4, 0.045, 2);
    }
  }

  // ---------------------------------------------------------------- Kommen und Gehen

  /** Wo einer wieder aufsteht: weit weg von allen, die stehen, und möglichst, wo ihn keiner sieht */
  private ecke(): { x: number; z: number; yaw: number } {
    const A = this.g.arena;
    const { zellen } = this.plaetze;
    let best = zellen[0],
      bw = -Infinity;
    for (let i = 0; i < 14; i++) {
      const c = zellen[Math.floor(Math.random() * zellen.length)];
      let w = Math.random() * 4;
      for (const o of this.alle) {
        if (!o.lebt) continue;
        const d = Math.hypot(o.x - c.x, o.z - c.z);
        w -= 60 / (d + 1) + (d < 22 && A.los(c.x, c.z, o.x, o.z, A.shot) ? 5 : 0);
      }
      if (w > bw) {
        bw = w;
        best = c;
      }
    }
    // (den Blick dorthin, wo es am weitesten geht)
    let yaw = 0,
      weit = -1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        d = A.ray(best.x, best.z, Math.cos(a), Math.sin(a), 20, A.solid);
      if (d > weit) {
        weit = d;
        yaw = a;
      }
    }
    return { ...best, yaw };
  }

  private stell(b: Rivale): void {
    const { g } = this;
    const { x, z, yaw } = this.ecke();
    const e = g.brood.spawn('duelist', x, z);
    e.spawnT = 0.35;
    e.proof = SCHUTZ;
    b.steh(e, yaw);
    this.erscheint(x, e.y, z, b.col);
  }

  private aufstehen(): void {
    const { x, z, yaw } = this.ecke();
    this.g.wiederkehr(x, z, yaw);
    this.schutz = SCHUTZ;
    this.schuesse = 0;
    this.frisch = true;
    this.ich.serie = 0;
    // (um ihn selbst nur ein Schimmer: Er steht mittendrin und sähe sonst einen Augenblick gar nichts)
    this.erscheint(x, this.g.y, z, [GOLD[0] * 0.12, GOLD[1] * 0.12, GOLD[2] * 0.12]);
  }

  /** Eine Säule aus seiner Farbe: Dort steht gleich einer */
  private erscheint(x: number, y: number, z: number, c: RGB): void {
    const { g } = this;
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      g.parts.spawn(x + Math.cos(a) * 0.4, y + 0.05 + (i % 6) * 0.15, z + Math.sin(a) * 0.4, Math.cos(a) * 0.3, 1.4 + (i % 4) * 0.5, Math.sin(a) * 0.3, 0.5 + (i % 5) * 0.1, 0.04, c, -0.5, 1, true);
    }
    g.rings.push({ x, z, radius: 1.5, col: c, t: 0, life: 0.45, glow: 0.5 });
    g.flashes.push({ x, y: y + 0.7, z, radius: 5, col: c, t: 0, life: 0.35, ball: 0 });
  }

  /** Was er in der Hand hatte, liegt jetzt da */
  private laesstFallen(id: WaffenId, x: number, z: number): void {
    if (id === 'pistole' || id === 'machete') return;
    const A = this.g.arena;
    ({ x, z } = A.landNear(x, z));
    if (A.inPit(x, z)) return;
    this.g.pickups.push({ x, y: A.groundAt(x, z) + 0.28, z, kind: 'waffe', waffe: id, t: 0, ttl: FALLEN, orbit: false, homing: false });
  }

  // ---------------------------------------------------------------- Treffen und Fallen

  /** Ein Söldner trifft einen anderen oder den Spieler. wucht: eine Explosion */
  trifft(von: Kaempfer, wen: Kaempfer, dmg: number, womit: string, x: number, y: number, z: number, dx: number, dz: number, wucht = false): void {
    if (this.vorbei || wen.gefeit || dmg <= 0) return;
    const { g } = this;
    if (von instanceof Rivale) dmg *= von.k.wucht;
    if (wen.leib) {
      this.merkt(wen, von, womit);
      if (wucht) {
        wen.leib.kx += dx;
        wen.leib.kz += dz;
      }
      g.damage(wen.leib, dmg, wucht ? 0 : dx, wucht ? 0 : dz, x, y, z, false, wucht);
      if (wen instanceof Rivale) wen.getroffen(von, dmg);
      return;
    }
    // (im Schub geht alles durch ihn hindurch, wie sonst auch)
    if (g.iframes > 0) return;
    this.merkt(wen, von, womit);
    g.pvx += dx * 1.4;
    g.pvz += dz * 1.4;
    g.hurt(dmg * PUNKT, von.x, von.z, womit);
    this.trafT = 0;
  }

  /** Wie viele (außer `ohne`) schießen gerade auf ihn? */
  bedraengt(wen: Kaempfer, ohne: Rivale): number {
    let n = 0;
    for (const b of this.bots) if (b !== ohne && b.lebt && b.ziel === wen && b.schussT < 1.2) n++;
    return n;
  }

  private merkt(wen: Kaempfer, von: Kaempfer, womit: string): void {
    wen.von = von;
    wen.womit = womit;
    wen.vonT = this.zeit;
  }

  /** So stark rüttelt ein Treffer den Spieler noch durch: Unter Dauerfeuer bliebe sonst vom Bild nichts übrig */
  get ruettelt(): number {
    return clamp(this.trafT / 0.3, 0.16, 1);
  }

  /** Der Spieler hat einen getroffen */
  schlaegt(e: Enemy, dmg: number): void {
    const b = e.rival;
    if (!b || b.gefeit) return;
    this.merkt(b, this.ich, this.g.dash.t > 0 ? 'SCHUB' : this.g.rules.arsenal!.def.eine.name);
    b.getroffen(this.ich, dmg);
  }

  /** Ein Söldner fällt. Liefert, ob es dem Spieler gehört */
  faellt(e: Enemy): boolean {
    const b = e.rival;
    if (!b) return false;
    b.liegt = BOT_LIEGT;
    this.laesstFallen(b.waffe, e.x, e.z);
    return this.zaehltFuer(b) === this.ich;
  }

  /** Der Spieler fällt */
  gefallen(): void {
    const { g } = this;
    this.liegt = LIEGT;
    this.laesstFallen(g.rules.arsenal!.id, g.x, g.z);
    this.zaehltFuer(this.ich);
  }

  /** Auf wessen Konto geht das? Wer sich selbst umbringt – Glut, Leere –, verliert einen; hat ihn eben noch einer getroffen, war es der */
  private zaehltFuer(wen: Kaempfer): Kaempfer {
    const wer = wen.von && this.zeit - wen.vonT < ANGERECHNET ? wen.von : wen;
    wen.tode++;
    wen.serie = 0;
    if (wer === wen) wen.kills = Math.max(0, wen.kills - 1);
    else {
      wer.kills++;
      wer.serie++;
      if (wer instanceof Rivale) wer.jubelt();
    }
    this.meldungen.push({ wer, wen, womit: wer === wen ? '' : wen.womit, t: 0 });
    if (this.meldungen.length > 5) this.meldungen.shift();
    wen.von = null;
    const { g } = this;
    if (wer === this.ich && wen !== wer) {
      g.sfx.play(erwischt(wer.serie));
      const was = FOLGEN[wer.serie];
      if (was) g.notes.stage(was, 2, { look: 'glow', col: GOLD, sub: wer.serie + ' IN FOLGE', subCol: GOLD, slight: true });
    }
    this.fuehrt();
    if (this.bis && wer.kills >= this.bis) this.schluss();
    return wer;
  }

  /** Wer liegt vorn? Den Spieler geht es an, wenn er dabei ist */
  private fuehrt(): void {
    const [a, b] = this.tafel;
    // (bei Gleichstand führt keiner – wer bis eben vorn lag, hat es verloren)
    const vorn = !b || a.kills > b.kills ? a : null;
    if (vorn === this.vorn || this.bots.length === 0) return;
    const { g, ich } = this;
    const war = this.vorn;
    this.vorn = vorn;
    if (vorn === ich) {
      g.sfx.play(fuehrt(true));
      g.notes.tick('DU FÜHRST', GOLD, 2.6);
    } else if (war === ich) {
      g.sfx.play(fuehrt(false));
      g.notes.tick(vorn ? vorn.name + ' FÜHRT' : 'GLEICHSTAND', vorn?.col ?? [0.8, 0.8, 0.85], 2.6);
    }
  }

  /** Was an der Uhr oder am Stand hängt: Ansagen, die letzten Sekunden, das Ende */
  private zaehlt(): void {
    const { g, rest } = this;
    if (rest === null) {
      const fehlt = this.bis - this.tafel[0].kills;
      if (fehlt <= 3 && fehlt > 0 && this.bis > 5 && this.sagte !== fehlt) {
        this.sagte = fehlt;
        const a = this.tafel[0];
        g.notes.tick(`${a === this.ich ? 'DIR' : a.name} ${fehlt === 1 ? 'FEHLT' : 'FEHLEN'} NOCH ${fehlt}`, a.col, 2.6);
      }
      return;
    }
    const s = Math.ceil(rest);
    if (s === this.sagte) return;
    this.sagte = s;
    if (s === 60) g.notes.stage('NOCH EINE MINUTE', 2.4, { look: 'glow', col: [0.75, 0.9, 1], slight: true });
    else if (s <= COUNTDOWN && s > 0) g.sfx.play(tickt(s <= 3));
    if (rest <= 0) this.schluss();
  }

  private schluss(): void {
    if (this.vorbei) return;
    this.vorbei = true;
    this.vorbeiT = 0;
    const { g, rang } = this;
    g.iframes = 9;
    g.sfx.play(gong(true));
    g.notes.hush();
    const sieger = this.tafel[0];
    g.notes.stage(rang === 1 ? 'SIEG' : 'AUS', 4, { look: 'glow', col: rang === 1 ? GOLD : sieger.col, sub: rang === 1 ? 'KEINER WAR BESSER' : sieger.name + ' GEWINNT', subCol: sieger.col, urgent: true });
  }

  // ---------------------------------------------------------------- Bild

  lights(L: LightSet): void {
    this.geschosse.lights(L);
    for (const b of this.bots) if (b.strahl) L.add(b.strahl.bx, b.strahl.by, b.strahl.bz, 2.6, 0.2, 0.7, 0.25);
  }

  draw(r: Renderer, cam: Camera, time: number, rx: number, rz: number): void {
    this.plaetze.draw(r, time);
    this.geschosse.draw(r, rx, rz, cam);
    for (const b of this.bots) {
      const s = b.strahl;
      if (s) {
        // der Laser: steht, solange er drauf bleibt, und wird dicker, je heißer er ist
        const c = WAFFEN.laser.col,
          w = 0.022 + 0.03 * b.hitze,
          k = 1 - s.t / 0.08;
        r.add.beam(s.ax, s.ay, s.az, s.bx, s.by, s.bz, cam.x, cam.y, cam.z, w, c[0], c[1], c[2], 0.7 * k);
        r.add.beam(s.ax, s.ay, s.az, s.bx, s.by, s.bz, cam.x, cam.y, cam.z, w * 0.35, 0.9, 1, 0.9, 0.9 * k);
        r.add.disc(rx, rz, s.bx, s.by, s.bz, 0.16 + 0.1 * b.hitze, c[0], c[1], c[2], 0.5 * k);
      }
      const e = b.leib;
      if (!e || e.state === S_DYING) continue;
      // eben erschienen oder im Rausch: ein Schein um ihn, damit man es weiß, ehe man schießt
      if (e.proof > 0) {
        const k = Math.min(1, e.proof) * (0.7 + 0.3 * Math.sin(time * 20));
        r.add.ring(e.x, e.y + 0.03, e.z, 0.55, b.col[0], b.col[1], b.col[2], 0.5 * k);
        r.add.disc(rx, rz, e.x, e.y + 0.65, e.z, 0.75, b.col[0], b.col[1], b.col[2], 0.16 * k);
      }
      if (b.rausch > 0) r.add.disc(rx, rz, e.x, e.y + 0.7, e.z, 0.7 + 0.08 * Math.sin(time * 13), 1, 0.85, 0.25, 0.2);
    }
  }
}
