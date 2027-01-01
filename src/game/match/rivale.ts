// Ein Söldner im Deathmatch: was er sieht, wen er sich vornimmt, wohin er läuft und wann er abdrückt. Er stirbt und kommt wieder; sein Leib (Enemy)
// ist jedes Mal ein neuer, er selbst bleibt.
//
// Er schummelt nicht: Er sieht nur, was vor ihm liegt, und braucht einen Augenblick, bis er begreift. Er dreht sich so schnell, wie seine Stufe es
// erlaubt, zielt erst daneben und findet dann hin. Wo Waffen und Herzen liegen, weiß er: Er kennt die Arena. Wo die anderen sind, weiß er nicht. Und
// der Spieler ist für ihn einer wie alle anderen: Er nimmt den, der nah ist oder auf ihn schießt.
//
// Was er gerade tut (lage):
//   streift  niemand da: Er geht seine Runde, von einem Platz zum nächsten, und holt sich, was er braucht
//   kampf    er sieht einen: Nur dann verfolgt er ihn und schießt
//   sucht    er hat ihn aus den Augen verloren (oder hat Schüsse gehört): Er geht dorthin, wo der zuletzt war, und sieht in den Winkeln ringsum nach.
//            Findet er ihn nicht, gibt er auf
//   flieht   die Angst war größer: Er rennt außer Sicht, am liebsten dorthin, wo ein Herz liegt
//   lauert   er hat sich versteckt, lädt nach und behält den Zugang im Auge, bis er sich wieder traut
//
// Angst macht, was weh tut, und je weniger Leben er noch hat, desto weniger fehlt. Wie viel einer aushält, hängt an der Stufe und daran, wer er ist.
//
// Von außen: match.ts stellt ihn auf (steh), ai/brood.ts ruft step und bewegt den Leib dann selbst, waffen.ts und geschosse.ts schießen für ihn, und
// draw/soeldner.ts liest, was er gerade tut.
import { angDiff, clamp, rand } from '../../core/util';
import type { RGB } from '../../gfx/renderer';
import { tmpDir } from '../ai/common';
import { S_DYING } from '../common';
import { WAFFEN, WAHN, type WaffenId } from '../data/arsenal';
import type { Enemy, Pickup } from '../entities';
import type { Game } from '../game';
import { GRIFF, HERZ, type Koennen, RAUSCH } from './data';
import { Fuesse, gerade } from './gehen';
import { TEMPO } from './geschosse';
import type { Kaempfer } from './kaempfer';
import type { Match } from './match';
import { feuert } from './waffen';
import { Hand } from './zielen';

/** So oft (s) sieht er sich um, so oft überlegt er, wohin */
const SIEHT = 0.1,
  PLANT = 0.34;
/** So weit neben seiner Blickrichtung (Bogenmaß) sieht er noch etwas; so nah spürt er auch, wer hinter ihm steht; so weit hört er Schüsse */
const BLICK = 1.12,
  SPUERT = 2.2,
  HOERT = 15;
/** Was er nur hört, weiß er nicht genauer als so (Schritt) */
const UNGEFAEHR = 2.5;
/** Ab so viel Angst (0..1) flieht er, darunter traut er sich wieder; so viel je Sekunde legt sich, wenn er einen sieht und wenn nicht */
const FLIEHT = 0.54,
  TRAUT = 0.28,
  LEGT_SICH = [0.05, 0.13] as const;
/** So lange (s) bleibt er höchstens im Versteck. Danach hat er so lange keine Angst vor den eigenen Wunden */
const LAUERT = 9,
  TROTZ = 14;
/** Wer er ist: so leicht erschrickt jeder von ihnen im Vergleich zu den anderen */
const GEMUET = [0.85, 1.1, 1.35, 0.7, 1, 0.8, 1.2] as const;
/** Der Schub: so lange, so weit, so lange Pause danach – so weit wie der des Spielers */
const SCHUB = 0.28,
  SCHUB_WEIT = 3.3,
  SCHUB_PAUSE = 1.7;
/** So lange (s) greift er zu einer anderen Waffe */
const GREIFT = 0.36;
/** So lange reißt er die Waffe hoch, wenn er einen erwischt hat (wie JUBEL in draw/soeldner.ts) */
const JUBELT = 1.5;
const TROPFEN: RGB = [0.34, 0.02, 0.03];
/** Ab diesem Anteil seines Lebens denkt er zuerst an ein Herz */
const WUND = 0.45;

interface Traegt {
  mag: number;
  rest: number;
}
interface Spur {
  x: number;
  z: number;
  /** wohin er da lief */
  vx: number;
  vz: number;
  t: number;
}
export type Lage = 'streift' | 'kampf' | 'sucht' | 'flieht' | 'lauert';

export class Rivale implements Kaempfer {
  kills = 0;
  tode = 0;
  serie = 0;
  von: Kaempfer | null = null;
  womit = '';
  vonT = -99;
  laut = -99;
  leib: Enemy | null = null;
  /** so lange (s) liegt er noch, ehe er wiederkommt */
  liegt = 0;
  /** > 0: Er ist im Rausch */
  rausch = 0;

  // ---- was man ihm ansieht (draw/soeldner.ts)
  waffe: WaffenId = 'pistole';
  /** dorthin sieht und zielt er (Bogenmaß) */
  look = 0;
  /** er hat einen im Visier */
  scharf = false;
  /** seit dem letzten Schuss (s), und der wievielte es war */
  schussT = 9;
  schuesse = 0;
  /** so weit ist das Magazin gewechselt (−1: er lädt nicht) */
  laedtK = -1;
  schubT = 0;
  schubK = 0;
  jubelT = 0;
  /** 0..1: so genau zielt er schon */
  zielK = 0;
  /** Laser: so heiß ist er (s), und wohin der Strahl gerade reicht */
  hitze = 0;
  strahl: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; t: number } | null = null;

  /** der Weg zu seinem Ziel */
  private readonly feld: Int16Array;
  private feldX = -9;
  private feldZ = -9;
  private feldT = 0;
  private readonly traegt = new Map<WaffenId, Traegt>();
  private greift: WaffenId | null = null;
  private greiftT = 0;
  private cool = 0;
  private salve = 0;
  private pause = 0;
  private dreht = 0;
  private schlaege = 0;

  /** wen er sich vorgenommen hat; wie lange er jeden schon sieht; wo jeder zuletzt war */
  ziel: Kaempfer | null = null;
  private readonly sieht = new Map<Kaempfer, number>();
  private readonly weiss = new Map<Kaempfer, Spur>();
  private siehtT = 0;
  /** so weit (Bogenmaß) zielt er gerade daneben */
  /** auf sein Ziel schießen schon genug andere */
  private wartet = false;
  private readonly hand = new Hand();
  /** in diese Richtung (Bogenmaß) will er schießen */
  private haelt = 0;
  private uhr = 0;

  private plantT = 0;
  private will: { x: number; z: number; gabe: Pickup | null } | null = null;
  lage: Lage = 'streift';
  /** 0..1 */
  angst = 0;
  /** im Versteck: seit wann; > 0: Seine Wunden schrecken ihn gerade nicht */
  private lauertT = 0;
  private trotz = 0;
  /** dorthin flieht er */
  private loch: { x: number; z: number; t: number } | null = null;
  /** die Runde: wohin als Nächstes, und wie lange er es noch versucht */
  private runde: { x: number; z: number; t: number } | null = null;
  /** die Suche: nach wem, welcher Winkel ist dran, wie viele hat er schon durch */
  private suche: { nach: Spur; x: number; z: number; t: number; n: number } | null = null;
  private tropf = 0;
  private seite = 1;
  private seiteT = 0;
  private klebt = 0;
  private lx = 0;
  private lz = 0;
  private quer = 0;
  private querA = 0;
  private schubCool = 0;
  private sx = 0;
  private sz = 0;

  constructor(
    private readonly g: Game,
    private readonly m: Match,
    readonly nr: number,
    readonly name: string,
    readonly col: RGB,
    readonly k: Koennen,
  ) {
    this.feld = new Int16Array(g.arena.w * g.arena.h);
  }

  get lebt(): boolean {
    return !!this.leib && this.leib.state !== S_DYING && !this.leib.gone;
  }
  get gefeit(): boolean {
    return !!this.leib && this.leib.proof > 0;
  }
  get x(): number {
    return this.leib?.x ?? 0;
  }
  get y(): number {
    return this.leib?.y ?? 0;
  }
  get z(): number {
    return this.leib?.z ?? 0;
  }
  get vx(): number {
    return this.leib?.vx ?? 0;
  }
  get vz(): number {
    return this.leib?.vz ?? 0;
  }

  /** Er tritt (wieder) an */
  steh(e: Enemy, yaw: number): void {
    this.leib = e;
    e.rival = this;
    this.look = yaw;
    this.lx = e.x;
    this.lz = e.z;
    this.traegt.clear();
    this.traegt.set('machete', { mag: 1, rest: 0 });
    this.traegt.set('pistole', { mag: WAFFEN.pistole.magazin, rest: Infinity });
    this.waffe = 'pistole';
    this.greift = null;
    this.ziel = this.will = this.runde = this.loch = this.suche = null;
    this.lage = 'streift';
    this.sieht.clear();
    this.weiss.clear();
    this.scharf = false;
    this.schussT = 9;
    this.laedtK = -1;
    this.angst = this.trotz = this.lauertT = 0;
    this.serie = this.schubT = this.jubelT = this.rausch = this.hitze = this.dreht = this.cool = this.pause = this.feldT = this.plantT = this.quer = 0;
    this.siehtT = this.nr * 0.03;
    this.strahl = null;
    this.uhr = rand(0, 50);
  }

  /** Einmal je Bild (ai/brood.ts). Wohin er will, steht danach in tmpDir; spd = so schnell kommt er hier voran */
  step(e: Enemy, dt: number, spd: number): void {
    tmpDir.x = tmpDir.z = 0;
    this.uhren(e, dt);
    if (this.m.vorbei) {
      this.scharf = false;
      return;
    }
    if ((this.siehtT -= dt) <= 0) {
      this.siehtT += SIEHT;
      this.schaut(e);
      this.waehlt(e);
      this.duckt(e);
      this.fuehlt(e);
    }
    this.zielt(e, dt);
    if ((this.plantT -= dt) <= 0) {
      this.plantT = PLANT * rand(0.8, 1.2);
      this.plant(e);
    }
    if (this.schubT > 0) this.springt(e, dt, spd);
    else this.laeuft(e, dt, spd);
    this.schiesst(e, dt);
  }

  private uhren(e: Enemy, dt: number): void {
    this.uhr += dt;
    this.schussT += dt;
    this.cool = Math.max(-0.02, this.cool - dt);
    this.pause = Math.max(0, this.pause - dt);
    this.jubelT = this.ziel ? 0 : Math.max(0, this.jubelT - dt);
    this.rausch = Math.max(0, this.rausch - dt);
    this.schubCool = Math.max(0, this.schubCool - dt);
    e.proof = Math.max(0, e.proof - dt);
    if (this.strahl && (this.strahl.t += dt) > 0.07) this.strahl = null;
    const { dreht, strahl } = WAFFEN[this.waffe];
    // (drehende Läufe kommen in Fahrt, sobald er einen im Visier hat; der Laser wird nur heiß, solange er brennt)
    if (dreht) this.dreht = clamp(this.dreht + (this.scharf ? dt / dreht.an : -dt / dreht.aus), 0, 1);
    if (strahl && this.schussT > 0.15) this.hitze = Math.max(0, this.hitze - dt / strahl.aus);
    if (this.greift && (this.greiftT -= dt) <= 0) {
      this.waffe = this.greift;
      this.greift = null;
      this.dreht = this.hitze = 0;
      this.laedtK = -1;
    }
    if (this.laedtK < 0) return;
    this.laedtK += dt / (GRIFF[this.waffe]!.laedt * (this.rausch > 0 ? WAHN : 1));
    if (this.laedtK < 1) return;
    this.laedtK = -1;
    const t = this.traegt.get(this.waffe)!,
      n = Math.min(WAFFEN[this.waffe].magazin - t.mag, t.rest);
    t.mag += n;
    t.rest -= n;
  }

  // ---------------------------------------------------------------- Sehen

  private schaut(e: Enemy): void {
    const A = this.g.arena;
    const jetzt = this.m.zeit;
    let best: Kaempfer | null = null,
      bw = Infinity;
    for (const o of this.m.alle) {
      if (o === this) continue;
      if (!o.lebt) {
        this.sieht.delete(o);
        this.weiss.delete(o);
        continue;
      }
      const dx = o.x - e.x,
        dz = o.z - e.z,
        d = Math.hypot(dx, dz);
      const trafMich = this.von === o && jetzt - this.vonT < 1.2;
      const vorn = d < SPUERT || trafMich || Math.abs(angDiff(Math.atan2(dz, dx), this.look)) < BLICK;
      const was = this.sieht.get(o) ?? 0;
      if (!vorn || !A.sight(e.x, e.y + 0.95, e.z, o.x, o.y + 0.75, o.z)) {
        if (was > 0) this.sieht.set(o, Math.max(0, was - SIEHT * 1.6));
        // (Schüsse hört er durch die Wand)
        if (jetzt - o.laut < 0.25 && d < HOERT && jetzt - (this.weiss.get(o)?.t ?? -9) > 0.6)
          this.weiss.set(o, { x: o.x + rand(-UNGEFAEHR, UNGEFAEHR), z: o.z + rand(-UNGEFAEHR, UNGEFAEHR), vx: 0, vz: 0, t: jetzt });
        continue;
      }
      this.sieht.set(o, Math.min(2, was + SIEHT * (trafMich ? 2 : 1)));
      this.weiss.set(o, { x: o.x, z: o.z, vx: o.vx, vz: o.vz, t: jetzt });
      // wen nimmt er sich vor? Den Nächsten – eher den, der auf ihn schießt, und ungern wechselt er mitten im Kampf. Wer schon andere am Hals hat, den lässt er eher in Ruhe:
      // Sonst fallen alle über denselben her, und das ist meist der Spieler
      const wert = d + (o === this.ziel ? -3.5 : 0) + (trafMich ? -4 : 0) + (o.gefeit ? 12 : 0) + (o === this.ziel ? 0 : (this.m.bedraengt(o, this) >= this.k.zusammen ? 7 : 0) + 1.8 * this.m.bots.filter((b) => b !== this && b.ziel === o).length) + (was <= 0 ? 1.5 : 0);
      if (wert < bw) {
        bw = wert;
        best = o;
      }
    }
    // schießen schon genug andere auf ihn, lauert er nur – bis der ihn selbst trifft
    this.wartet = !!best && this.m.bedraengt(best, this) >= this.k.zusammen && !(this.von === best && jetzt - this.vonT < 2.5);
    if (best !== this.ziel) {
      // ein Neuer: erst einmal daneben
      if (best) this.hand.neu(this.k);
      this.ziel = best;
    }
    this.scharf = !!best && !this.panisch && (this.sieht.get(best) ?? 0) >= this.k.merkt;
  }

  /** Dreht sich dorthin, wo er hinzielt – oder dorthin, wohin er läuft */
  private zielt(e: Enemy, dt: number): void {
    const { k, ziel } = this;
    const t = this.uhr;
    let want = this.look,
      flott = 0.55;
    if (ziel && !this.panisch) {
      const laeuft = e.vx * e.vx + e.vz * e.vz > 6;
      want = this.hand.auf(k, e.x, e.z, ziel, TEMPO[this.waffe] ?? 0, laeuft, this.schussT < 0.2, this.m.zeit, dt);
      this.zielK = clamp(1 - Math.abs(this.hand.ab) / k.fehler, 0, 1);
      this.haelt = want;
      flott = 1;
    } else {
      this.zielK = 0;
      const w = this.witterung(e);
      const rennt = e.vx * e.vx + e.vz * e.vz > 1;
      // (im Versteck behält er den Zugang im Auge; eben erst verloren, sieht er noch dorthin; auf der Suche dreht er sich nach allen Seiten)
      if (w && this.lage === 'lauert') want = Math.atan2(w.z - e.z, w.x - e.x) + Math.sin(t * 0.9) * 0.5;
      else if (w && this.lage !== 'flieht' && this.m.zeit - w.t < 0.7 && Math.hypot(w.x - e.x, w.z - e.z) > 1) want = Math.atan2(w.z - e.z, w.x - e.x);
      else if (rennt) want = Math.atan2(e.vz, e.vx) + Math.sin(t * (this.lage === 'sucht' ? 2.1 : 1.3)) * (this.lage === 'flieht' ? 0.2 : this.lage === 'sucht' ? 1.15 : 0.75);
      else want = this.look + Math.sin(t * 1.7);
    }
    const off = angDiff(want, this.look);
    this.look += clamp(off * Math.min(1, 14 * dt), -k.dreht * flott * dt, k.dreht * flott * dt);
  }

  /** Wo er zuletzt einen sah oder hörte */
  private witterung(e: Enemy): Spur | null {
    let best: Spur | null = null,
      bw = Infinity;
    for (const s of this.weiss.values()) {
      const alt = this.m.zeit - s.t;
      if (alt > this.k.sucht) continue;
      const w = alt * 4 + Math.hypot(s.x - e.x, s.z - e.z);
      if (w < bw) {
        bw = w;
        best = s;
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- Waffen

  /** Kann er diese noch brauchen? */
  private hat(id: WaffenId): boolean {
    const t = this.traegt.get(id);
    return !!t && (id === 'machete' || t.mag + t.rest >= GRIFF[id]!.je);
  }

  /** Nimmt, womit er auf diese Entfernung am meisten ausrichtet */
  private waehlt(e: Enemy): void {
    if (this.greift) return;
    const d = this.ziel ? Math.hypot(this.ziel.x - e.x, this.ziel.z - e.z) : 7;
    let best: WaffenId = 'pistole',
      bw = -Infinity;
    for (const id of this.traegt.keys()) {
      if (!this.hat(id)) continue;
      const G = GRIFF[id]!;
      const w = G.wert - Math.max(0, G.nah - d) * 0.24 - Math.max(0, d - G.fern) * 0.32 - (d > G.weit ? 4 : 0) + (id === this.waffe ? 0.9 : 0);
      if (w > bw) {
        bw = w;
        best = id;
      }
    }
    if (best !== this.waffe) {
      this.greift = best;
      this.greiftT = GREIFT;
      this.cool = GREIFT;
      this.laedtK = -1;
      return;
    }
    const t = this.traegt.get(this.waffe)!;
    if (this.waffe === 'machete' || this.laedtK >= 0 || t.rest <= 0) return;
    // leer – oder es ist gerade ruhig
    if (t.mag < GRIFF[this.waffe]!.je || (!this.ziel && t.mag < WAFFEN[this.waffe].magazin * 0.7 && this.schussT > 0.8)) this.laedtK = 0;
  }

  private schiesst(e: Enemy, dt: number): void {
    const { ziel, waffe } = this;
    if (!ziel || !this.scharf || this.wartet || this.panisch || this.greift || this.laedtK >= 0 || e.daze > 0 || this.schubT > 0 || ziel.gefeit) return;
    const d = Math.hypot(ziel.x - e.x, ziel.z - e.z);
    const G = GRIFF[waffe]!,
      W = WAFFEN[waffe];
    if (d > G.weit) return;
    // (er drückt ab, wenn er glaubt, dass es passt: Wie sehr er sich irrt, weiß er nicht. Gemessen wird darum an dem, worauf er hält, nicht an dem, wo der andere steht)
    const nah = Math.atan2(0.45, Math.max(d, 0.6)) + 0.05 + (W.schrot ? 0.06 : 0);
    if (Math.abs(angDiff(this.haelt, this.look)) > nah) return;
    const serie = !!W.hagel || !!W.strahl || !!W.bolzen;
    if (serie) {
      // Feuerstöße: je besser er ist, desto länger hält er drauf
      if (this.pause > 0) return;
      if ((this.salve -= dt) < 0) {
        this.pause = rand(0.3, 0.9) * this.k.zoegert;
        this.salve = rand(0.5, 1.3) / (1 + 0.5 * this.k.zoegert) + this.pause;
        if (this.pause > 0.08) return;
      }
    }
    if (W.dreht && this.dreht < W.dreht.ab) return;
    const t = this.traegt.get(waffe)!;
    while (this.cool <= 0) {
      if (waffe !== 'machete') {
        if (t.mag < G.je) return;
        if (this.rausch <= 0) t.mag -= G.je;
      }
      this.cool += (W.eine.pace / (W.dreht ? Math.max(0.35, this.dreht) : 1)) * (this.rausch > 0 ? WAHN : 1) * (serie ? 1 : 1 + this.k.zoegert * rand(0.2, 1));
      if (W.strahl) this.hitze = Math.min(1, this.hitze + W.eine.pace / W.strahl.an);
      // (wer schießt, den schützt nichts mehr)
      e.proof = 0;
      feuert(this.g, this.m, this, e, waffe === 'machete' ? ++this.schlaege : 0);
    }
  }

  /** Was liegt herum, das er brauchen kann? */
  private gier(p: Pickup, hp: number): number {
    const { sammelt } = this.k;
    if (p.kind === 'heart') return hp < 0.9 ? (1 - hp) * (hp < WUND ? 16 : 8) * (0.5 + 0.5 * sammelt) : 0;
    if (p.kind === 'over') return 9 * sammelt;
    if (p.kind === 'waffe') {
      const G = GRIFF[p.waffe!];
      if (!G) return 0;
      const t = this.traegt.get(p.waffe!);
      if (!t) return G.wert * (this.traegt.size > 3 ? 1.1 : 2) * (0.4 + 0.6 * sammelt);
      return t.rest < G.vorrat * 0.5 ? G.wert * 0.9 * sammelt : 0;
    }
    if (p.kind === 'mun') {
      for (const [id, t] of this.traegt) if (WAFFEN[id].kaliber === p.cal && t.rest < GRIFF[id]!.vorrat) return 2 * sammelt;
    }
    return 0;
  }

  /** Nimmt auf, was er berührt. true: Es ist weg (match.ts) */
  nimmt(p: Pickup): boolean {
    const e = this.leib!;
    if (p.kind === 'heart') {
      if (e.hp >= e.maxHp) return false;
      e.hp = Math.min(e.maxHp, e.hp + HERZ);
      this.heilt();
      return true;
    }
    if (p.kind === 'over') {
      this.rausch = RAUSCH;
      return true;
    }
    if (p.kind === 'waffe') {
      const G = GRIFF[p.waffe!];
      if (!G) return false;
      const t = this.traegt.get(p.waffe!);
      if (t && t.rest >= G.vorrat) return false;
      if (t) t.rest = Math.min(G.vorrat * 1.5, t.rest + G.vorrat);
      else this.traegt.set(p.waffe!, { mag: WAFFEN[p.waffe!].magazin, rest: G.vorrat });
      return true;
    }
    if (p.kind !== 'mun') return false;
    for (const [id, t] of this.traegt) {
      if (WAFFEN[id].kaliber !== p.cal || t.rest >= GRIFF[id]!.vorrat * 1.5) continue;
      t.rest += Math.ceil(GRIFF[id]!.vorrat / 3);
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- Angst

  /** Alle Zehntelsekunde: Wie ist ihm zumute? Danach steht fest, was er tut (lage) */
  private fuehlt(e: Enemy): void {
    const { g, k } = this;
    const hp = e.hp / e.maxHp;
    this.trotz = Math.max(0, this.trotz - SIEHT);
    if (this.rausch > 0) this.angst = 0;
    // je weniger Leben, desto weniger legt sie sich – und solange er rennt, gar nicht: Erst im Versteck kommt er zu Atem
    const sockel = this.trotz > 0 ? 0 : clamp((0.7 - hp) * 1.5, 0, 0.85) * k.angst * GEMUET[this.nr];
    this.angst = Math.max(Math.min(1, sockel), this.angst - (this.lage === 'flieht' ? 0 : LEGT_SICH[this.ziel ? 0 : 1] * SIEHT));
    const flieht = this.lage === 'flieht' || this.lage === 'lauert';
    if (flieht) {
      // (ist ihm lange keiner gefolgt und hat er ein Herz gefunden, war es das auch so)
      if (this.trotz > 0 || (this.lage === 'lauert' ? this.angst < TRAUT : hp > 0.75 && !this.witterung(e))) {
        this.angst = Math.min(this.angst, TRAUT);
        this.lage = 'streift';
      }
    } else if (this.angst > FLIEHT && (this.ziel || this.witterung(e))) {
      this.lage = 'flieht';
      this.loch = null;
      this.plantT = 0;
      // er gibt Fersengeld
      if (this.schubCool <= 0 && this.ziel) this.schub(e, e.x - this.ziel.x, e.z - this.ziel.z);
    }
    if (this.lage !== 'flieht' && this.lage !== 'lauert') this.lage = this.ziel ? 'kampf' : this.witterung(e) ? 'sucht' : 'streift';
    if (this.lage !== 'sucht') this.suche = null;
    if (this.lage !== 'lauert') this.lauertT = 0;
    // schwer verwundet zieht er eine Spur hinter sich her: Man kann ihm folgen
    if (hp < 0.4 && e.vx * e.vx + e.vz * e.vz > 4 && (this.tropf += SIEHT) > 0.2 + hp) {
      this.tropf = 0;
      g.addDecal(e.x + rand(-0.15, 0.15), e.z + rand(-0.15, 0.15), rand(0.14, 0.3), TROPFEN);
    }
  }

  /** Hat er den Rücken zugekehrt und denkt nur noch ans Laufen? Die Guten schießen auf der Flucht weiter */
  private get panisch(): boolean {
    return this.lage === 'flieht' && (this.angst > 0.9 || this.k.versteckt < 0.6);
  }

  /** Sucht sich einen Winkel, den keiner einsieht, von dem er weiß – nicht am Feind vorbei, und gern in der Nähe eines Herzens */
  private winkel(e: Enemy): { x: number; z: number; t: number } {
    const A = this.g.arena;
    const { zellen } = this.m.plaetze;
    const feinde = [...this.weiss.values()].filter((s) => this.m.zeit - s.t < 6);
    const herzen = this.g.pickups.filter((p) => p.kind === 'heart');
    let best = zellen[0],
      bw = -Infinity;
    for (let i = 0; i < 10 + 26 * this.k.versteckt; i++) {
      const c = zellen[Math.floor(Math.random() * zellen.length)];
      const dx = c.x - e.x,
        dz = c.z - e.z,
        d = Math.hypot(dx, dz);
      if (d < 3 || d > 20) continue;
      let w = -d * 0.5 + Math.random() * 3;
      for (const f of feinde) {
        const fx = f.x - e.x,
          fz = f.z - e.z,
          fd = Math.hypot(fx, fz) || 1;
        w += Math.min(12, Math.hypot(c.x - f.x, c.z - f.z)) * 0.7;
        // (auf ihn zu läuft keiner, der Angst hat)
        w -= Math.max(0, (dx * fx + dz * fz) / (d * fd)) * 9;
        if (Math.random() < this.k.versteckt && A.los(c.x, c.z, f.x, f.z, A.shot)) w -= 14;
      }
      for (const h of herzen) w += Math.max(0, 5 - Math.hypot(h.x - c.x, h.z - c.z)) * this.k.versteckt * 1.6;
      if (w > bw) {
        bw = w;
        best = c;
      }
    }
    return { ...best, t: 6 };
  }

  // ---------------------------------------------------------------- Wohin

  /** Was von dem, was herumliegt, lohnt den Weg? `ab`: So viel muss es ihm mindestens wert sein */
  private holt(e: Enemy, ab: number, nurHerz = false): Pickup | null {
    const hp = e.hp / e.maxHp;
    const droht = nurHerz ? this.witterung(e) : null;
    let best: Pickup | null = null,
      bw = ab;
    for (const p of this.g.pickups) {
      if ((nurHerz && p.kind !== 'heart') || (p === this.meidet && this.m.zeit < this.meidetT)) continue;
      const will = this.gier(p, hp);
      if (will <= 0) continue;
      const dx = p.x - e.x,
        dz = p.z - e.z,
        d = Math.hypot(dx, dz);
      // (auf der Flucht holt er sich keins, vor dem einer steht)
      if (droht && dx * (droht.x - e.x) + dz * (droht.z - e.z) > 0 && Math.hypot(p.x - droht.x, p.z - droht.z) < 8) continue;
      const w = (will * 6) / (d + 4) + (p === this.will?.gabe ? 0.5 : 0);
      if (w > bw) {
        bw = w;
        best = p;
      }
    }
    return best;
  }

  private plant(e: Enemy): void {
    const zu = (q: { x: number; z: number }, gabe: Pickup | null = null): void => {
      this.will = { x: q.x, z: q.z, gabe };
    };
    const am = (q: { x: number; z: number }, d: number): boolean => Math.hypot(q.x - e.x, q.z - e.z) < d;
    this.will = null;
    if (this.lage === 'flieht' || this.lage === 'lauert') {
      // erst einmal weg, dann ein Herz – es sei denn, eins liegt am Weg
      const herz = this.lage === 'lauert' && this.lauertT < 2.5 ? null : this.holt(e, 1, true);
      const verfolgt = [...this.weiss.values()].some((s) => this.m.zeit - s.t < 2);
      if (herz && (!verfolgt || am(herz, 8))) {
        this.lage = 'flieht';
        zu(herz, herz);
        return;
      }
      if (this.lage === 'lauert') {
        this.lauertT += PLANT;
        if (this.ziel) {
          // entdeckt! Steht der andere schon vor ihm, kämpft er; sonst sucht er sich das nächste Loch
          if (am(this.ziel, 5)) this.fasst();
          else {
            this.lage = 'flieht';
            this.loch = null;
          }
        } else if (this.lauertT > LAUERT) this.fasst();
        else return;
        if (this.lage === 'lauert') return;
      }
      if (this.lage === 'flieht') {
        if (!this.loch || (this.loch.t -= PLANT) < 0) this.loch = this.winkel(e);
        if (am(this.loch, 1.3)) {
          if (this.ziel) this.loch = this.winkel(e);
          else {
            this.lage = 'lauert';
            return;
          }
        }
        zu(this.loch);
        return;
      }
    }
    const gabe = this.holt(e, this.lage === 'kampf' ? (e.hp < e.maxHp * WUND ? 2.2 : 3.4) : this.lage === 'sucht' ? 2.2 : 0.6);
    if (gabe) {
      zu(gabe, gabe);
      return;
    }
    if (this.ziel) return;
    if (this.lage === 'sucht') {
      const s = this.sucht(e);
      if (s) {
        zu(s);
        return;
      }
    }
    // niemand da: seine Runde, von Platz zu Platz. Wo die anderen sind, weiß er nicht
    if (!this.runde || (this.runde.t -= PLANT) < 0 || am(this.runde, 1.5)) {
      const { alle, zellen } = this.m.plaetze;
      let p: { x: number; z: number } = e;
      for (let i = 0; i < 6 && am(p, 6); i++) p = Math.random() < 0.65 ? alle[Math.floor(Math.random() * alle.length)] : zellen[Math.floor(Math.random() * zellen.length)];
      this.runde = { x: p.x, z: p.z, t: 9 };
    }
    zu(this.runde);
  }

  /** Er hat sich geheilt: Die Angst ist mit weg */
  private heilt(): void {
    this.angst *= 0.55;
  }

  /** Genug gezittert */
  private fasst(): void {
    this.angst = 0.1;
    this.trotz = TROTZ;
    this.lage = this.ziel ? 'kampf' : 'streift';
  }

  /** Wohin auf der Suche? Erst dorthin, wo er zuletzt war, dann in die Winkel, in die er gelaufen sein könnte. null: Er gibt auf */
  private sucht(e: Enemy): { x: number; z: number } | null {
    const s = this.witterung(e);
    if (!s) return null;
    const A = this.g.arena;
    let q = this.suche;
    if (!q || q.nach !== s) q = this.suche = { nach: s, ...A.landNear(s.x, s.z), t: 6, n: 0 };
    q.t -= PLANT;
    if (Math.hypot(q.x - e.x, q.z - e.z) > 1.2 && q.t > 0) return q;
    // dort ist er nicht (mehr)
    const weit = 3 + q.n * 2;
    let best: { x: number; z: number } | null = null,
      bw = -Infinity;
    for (const c of this.m.plaetze.zellen) {
      const dx = c.x - s.x,
        dz = c.z - s.z,
        d = Math.hypot(dx, dz);
      if (d < 1.5 || d > weit + 4 || Math.random() < 0.6) continue;
      // in seiner Richtung weiter, und lieber dorthin, wo er von hier aus nicht hinsieht
      const w = (dx * s.vx + dz * s.vz) / (d * 5) * 3 - Math.abs(d - weit) * 0.6 + (A.los(e.x, e.z, c.x, c.z, A.shot) ? 0 : 3) + Math.random() * 2;
      if (w > bw) {
        bw = w;
        best = c;
      }
    }
    if (!best) return null;
    q.x = best.x;
    q.z = best.z;
    q.t = 6;
    q.n++;
    return q;
  }

  /** In welche Richtung geht es nach (x, z)? Steht danach in tmpDir (Einheitsvektor, 0: hier gibt es keinen Weg) */
  private weg(e: Enemy, x: number, z: number, dt: number): void {
    const A = this.g.arena;
    const dx = x - e.x,
      dz = z - e.z,
      d = Math.hypot(dx, dz);
    if (d < 0.1) {
      tmpDir.x = tmpDir.z = 0;
      return;
    }
    if (this.quer <= 0 && d < 9 && gerade(A, e.x, e.z, x, z)) {
      tmpDir.x = dx / d;
      tmpDir.z = dz / d;
      return;
    }
    this.feldT -= dt;
    // (das Ziel wandert: Alle halbe Sekunde sieht er auf die Karte, und nicht alle im selben Bild)
    if ((this.feldT <= 0 || Math.hypot(x - this.feldX, z - this.feldZ) > 4) && this.m.karte()) {
      A.fillField(this.feld, x, z, true);
      this.feldX = x;
      this.feldZ = z;
      this.feldT = rand(0.5, 0.8);
    }
    A.fieldDir(this.feld, e.x, e.z, tmpDir, true);
  }

  /** So weit ist es auf seiner Karte noch (mechanics/wurf.ts: ein Wurfkreis nimmt ihn nur mit, wenn es ihn näher bringt) */
  schritte(x: number, z: number): number {
    return this.feld[Math.floor(z) * this.g.arena.w + Math.floor(x)];
  }

  /** Kann er dort hintreten? */
  private frei(x: number, z: number, e: Enemy): boolean {
    return this.fuesse.frei(this.g.arena, x, z, e);
  }

  private laeuft(e: Enemy, dt: number, spd: number): void {
    const { ziel, will } = this;
    const W = WAFFEN[this.waffe];
    // (die Angst macht Beine)
    const tempo = spd * (this.lage === 'flieht' ? 1.12 : this.waffe === 'machete' ? 1.1 : 1 - (W.dreht?.last ?? 0) * this.dreht);
    this.quer = Math.max(0, this.quer - dt);
    // hängt er fest, geht er ein Stück zur Seite
    if ((this.klebt += dt) > 0.5) {
      const kam = Math.hypot(e.x - this.lx, e.z - this.lz);
      if (kam < 0.3 && this.wollte && e.daze <= 0) {
        this.quer = rand(0.25, 0.5);
        this.querA = this.fuesse.irgendwohin(this.g.arena, e);
        this.seite = -this.seite;
        this.feldT = 0;
        // schon wieder? Dann lässt er es mit diesem Ziel
        if (this.m.zeit - this.hingT < 3) this.laesst();
        this.hingT = this.m.zeit;
      }
      this.lx = e.x;
      this.lz = e.z;
      this.klebt = 0;
    }
    if (will) this.weg(e, will.x, will.z, dt);
    else if (ziel && this.lage === 'kampf') this.ringt(e, ziel, dt);
    this.wollte = tmpDir.x !== 0 || tmpDir.z !== 0;
    if (this.quer > 0) {
      tmpDir.x = Math.cos(this.querA);
      tmpDir.z = Math.sin(this.querA);
    }
    // unterwegs im Kampf schlägt er Haken, auch wenn er eigentlich woandershin will
    else if (will && ziel && this.k.haken > 0.6 && will.gabe) {
      this.haken(dt);
      const s = Math.sin(this.uhr * 4.3 + this.nr) * 0.5 * this.k.haken;
      const { x, z } = tmpDir;
      if (this.frei(e.x + (x - z * s) * 0.6, e.z + (z + x * s) * 0.6, e)) {
        tmpDir.x = x - z * s;
        tmpDir.z = z + x * s;
      }
    }
    // (wer weit muss und niemanden sieht, nimmt den Schub dazu)
    if (will && (this.lage === 'flieht' || (!ziel && this.lage === 'streift')) && this.schubCool <= 0 && Math.random() < dt * (this.lage === 'flieht' ? 1.5 : 0.7) * this.k.weicht) this.schub(e, tmpDir.x, tmpDir.z);
    const l = Math.hypot(tmpDir.x, tmpDir.z);
    if (l < 0.01) return;
    tmpDir.x *= tempo / l;
    tmpDir.z *= tempo / l;
  }
  private wollte = false;
  private readonly fuesse = new Fuesse();
  /** wann er zuletzt festhing; was er darum eine Weile liegen lässt, und bis wann */
  private hingT = -9;
  private meidet: Pickup | null = null;
  private meidetT = 0;

  /** Er kommt dort nicht hin: ein anderes Ziel, ein anderer Winkel, eine andere Beute */
  private laesst(): void {
    if (this.will?.gabe) {
      this.meidet = this.will.gabe;
      this.meidetT = this.m.zeit + 8;
    }
    this.runde = this.loch = null;
    if (this.suche) this.suche.t = 0;
    this.plantT = 0;
  }

  /** Alle paar Augenblicke wechselt er die Seite – oder bleibt stehen, wenn er es nicht besser weiß */
  private haken(dt: number): void {
    if ((this.seiteT -= dt) > 0) return;
    this.seiteT = rand(0.35, 1.25);
    this.seite = Math.random() < this.k.haken ? (Math.random() < 0.5 ? 1 : -1) : 0;
  }

  /** Im Gefecht: hält den Abstand, in dem seine Waffe am besten ist, und läuft dabei um den anderen herum */
  private ringt(e: Enemy, ziel: Kaempfer, dt: number): void {
    const dx = ziel.x - e.x,
      dz = ziel.z - e.z,
      d = Math.hypot(dx, dz) || 0.01;
    const G = GRIFF[this.waffe]!;
    this.haken(dt);
    // er lädt, oder es steht schlecht um ihn: weg von dort
    const scheu = this.laedtK >= 0 && d < 7 ? 0.7 : this.waffe !== 'machete' ? Math.max(0, this.angst - 0.25) : 0;
    const vor = (d > G.fern ? 1 : d < G.nah ? -0.9 : 0) - scheu;
    if (vor > 0.5 && !this.g.arena.losWalk(e.x, e.z, ziel.x, ziel.z)) {
      this.weg(e, ziel.x, ziel.z, dt);
      return;
    }
    const ux = dx / d,
      uz = dz / d;
    const sx = ux * vor - uz * this.seite * 0.95,
      sz = uz * vor + ux * this.seite * 0.95;
    // steht dort eine Mauer, oder geht es hinab, sucht er sich den nächstbesten Weg ins Freie – und umkreist den anderen von nun an in dieser Richtung
    this.fuesse.waehlt(this.g.arena, e, sx, sz, dt, tmpDir);
    const herum = ux * tmpDir.z - uz * tmpDir.x;
    if (this.seite && herum * this.seite < -0.3) {
      this.seite = -this.seite;
      this.seiteT = rand(0.5, 1);
    }
  }

  // ---------------------------------------------------------------- Ausweichen

  /** Fliegt etwas auf ihn zu, das gleich platzt? Dann springt er zur Seite, wenn er es kommen sieht */
  private duckt(e: Enemy): void {
    if (this.schubCool > 0 || this.schubT > 0 || e.daze > 0) return;
    for (const s of this.m.geschosse.drohen(this)) {
      const dx = e.x - s.x,
        dz = e.z - s.z,
        vor = dx * s.dx + dz * s.dz;
      if (vor < 0.5 || vor > 8 || Math.abs(dx * s.dz - dz * s.dx) > 1.3 || Math.abs(angDiff(Math.atan2(-dz, -dx), this.look)) > BLICK) continue;
      if (Math.random() < this.k.weicht * 0.45) this.schub(e, -s.dz, s.dx, true);
      return;
    }
  }

  /** Jemand hat ihn getroffen (match.ts) */
  getroffen(von: Kaempfer, dmg: number): void {
    const e = this.leib;
    if (!e || !this.lebt) return;
    this.jubelT = 0;
    this.hand.zuckt(this.k);
    this.siehtT = Math.min(this.siehtT, 0.03);
    this.weiss.set(von, { x: von.x + rand(-1, 1), z: von.z + rand(-1, 1), vx: 0, vz: 0, t: this.m.zeit });
    // es tut weh – und von einem, den er nicht einmal sieht, erst recht
    this.angst = Math.min(1, this.angst + (dmg / e.maxHp) * 1.15 * this.k.angst * GEMUET[this.nr] * (von === this.ziel ? 1 : 1.35));
    // (je Kugel, nicht je Treffer eines Feuerstoßes: sonst spränge er unter einer Uzi ständig)
    if (this.schubCool <= 0 && this.m.zeit - this.wichT > 0.4) {
      this.wichT = this.m.zeit;
      if (Math.random() < this.k.weicht * 0.6) this.schub(e, -(von.z - e.z), von.x - e.x, true);
    }
  }
  private wichT = 0;

  /** Setzt zum Schub an. seitlich: auch die andere Seite ist recht */
  private schub(e: Enemy, dx: number, dz: number, seitlich = false): void {
    const l = Math.hypot(dx, dz);
    if (l < 0.01 || e.state === S_DYING) return;
    dx /= l;
    dz /= l;
    const geht = (k: number): boolean => this.frei(e.x + dx * k * 1.2, e.z + dz * k * 1.2, e) && this.frei(e.x + dx * k * 2.4, e.z + dz * k * 2.4, e);
    let k = seitlich && Math.random() < 0.5 ? -1 : 1;
    if (!geht(k)) {
      if (!seitlich || !geht(-k)) return;
      k = -k;
    }
    this.sx = dx * k;
    this.sz = dz * k;
    this.schubT = SCHUB;
    this.schubK = 0;
    this.schubCool = SCHUB + SCHUB_PAUSE;
  }

  private springt(e: Enemy, dt: number, spd: number): void {
    const A = this.g.arena;
    let left = (SCHUB_WEIT / SCHUB) * Math.min(dt, this.schubT);
    this.schubT -= dt;
    this.schubK = clamp(1 - this.schubT / SCHUB, 0, 1);
    while (left > 0) {
      const s = Math.min(0.2, left);
      left -= s;
      A.moveGround(e, this.sx * s, this.sz * s, e.def.radius * 0.8);
    }
    e.vx = this.sx * spd;
    e.vz = this.sz * spd;
    tmpDir.x = e.vx;
    tmpDir.z = e.vz;
  }

  /** Er hat einen erwischt: Das macht Mut */
  jubelt(): void {
    this.angst = Math.max(0, this.angst - 0.45);
    if (!this.ziel || !this.ziel.lebt) this.jubelT = JUBELT;
  }
}
