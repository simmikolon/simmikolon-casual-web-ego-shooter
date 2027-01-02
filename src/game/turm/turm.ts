// Der Turm: eine Partie aus Etagen. Jede ist eine Arena mit Stationen (mechanics/stationen.ts), deren erste und letzte Aufzugskabinen sind:
// oben aussteigen, sich durch die Flure zu den Kampfplätzen vorarbeiten, dort die Wellen überstehen – dann steht der nächste Aufzug offen.
// Was eine Etage mitbringt, steht in plan.ts (TurmDef), gebaut sind sie in etagen/. Hier liegt, was im Spiel dazukommt:
//
//   Lauer     in den Fluren wartet die Brut, bis man nahe genug ist
//   Funde     Waffen und Munition liegen herum (statt über dem Altar zu schweben)
//   Licht     flackernde Leuchtfelder: Bild und Licht gehen zusammen an und aus (das Licht selbst: draw/lamps.ts)
//   Türen     Aufzug und Glastüren fahren zur Seite, Rolltore nach oben
//   Hinterhalt  sie fallen aus der Decke, brechen durch Glas, stürmen aus einem Aufzug (hinterhalt.ts)
//   Auftritt  ein Fürst wartet sichtbar hinter Glas, bis er herausbricht (auftritt.ts)
//   Lüftung   ein Labyrinth ohne Welle: Der Luftzug zeigt den Weg, und es kommen immer neue nach (lueftung.ts, propeller.ts)
//   Jäger     einer ist von Anfang an hinter dem Spieler her (jaeger.ts)
//   Wasser    Sprinkler machen den Boden nass, und Strom läuft darin (sprinkler.ts)
//   Kasse     was die Toten bringen, und der Laden auf der Fahrt (kasse.ts, laden.ts)
//   Gepäck    was man in die nächste Etage mitnimmt (app/turm.ts baut sie)
import { rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { SPARK, WHITE } from '../common';
import type { Gate } from '../arena';
import { KALIBER } from '../data/arsenal';
import type { MutId, PerkId } from '../data/perks';
import type { WavePlan } from '../data/waves';
import type { Game } from '../game';
import type { Tasche } from '../weapons/arsenal';
import { gong } from '../../klang/turm';
import { ereignis } from '../../klang/raum';
import { Alarm } from './alarm';
import { Auftraege } from './auftrag';
import { Auftritt } from './auftritt';
import { Automaten } from './automaten';
import { Baender } from './band';
import { Dampf } from './dampf';
import { Faellt } from './faellt';
import { Fahrt } from './fahrt';
import { Funk } from './funk';
import { Geiseln } from './geisel';
import { Geschuetze } from './geschuetz';
import { Gewichte } from './gewicht';
import { Glas } from './glas';
import { Hinterhalte } from './hinterhalt';
import { Jaeger } from './jaeger';
import { Kameras } from './kamera';
import { Kasse } from './kasse';
import { Laden } from './laden';
import { Lagerraeume } from './lager';
import { Lueftung } from './lueftung';
import { Propeller } from './propeller';
import { Pulte } from './pult';
import { zeichneSchaechte } from './schacht';
import { Anzeigen } from './schirm';
import { Sprengt } from './sprengt';
import { Sprinkler } from './sprinkler';
import { Strahlen } from './strahlen';
import { helligkeit, type TurmDef } from './plan';
import { trupp } from './probe';

/** So nah (Schritte) muss man kommen, damit sich regt, was in den Fluren wartet – und so nah, wenn man es schon sehen kann */
const WACH = 6,
  WACH_SICHT = 11;
/** So lange (s) fährt der Aufzug, ehe die nächste Etage kommt */
const FAHRT = 1.5;
/** So oft (s) regt sich irgendwo etwas */
const EREIGNIS = [7, 19] as const;
/** Pause zwischen zwei Wellen – und nach einem Fürsten */
const PAUSE = 14,
  PAUSE_FUERST = 24;
/** So groß (Halbmesser) ist die runde Tür des Haupttresors */
const RUND = 1.78;
/** So lange (s) fährt die Kabine schon, wenn der Laden aufgeht */
const LADEN_AB = 0.8;
/** So viel vom fehlenden Leben bringt die Fahrt zurück */
const ERHOLT = 0.5;

const ZU: RGB = [1, 0.62, 0.16],
  AUF: RGB = [0.3, 1, 0.72];
const tmpL: [number, number, number] = [1, 1, 1];

/** Was man in die nächste Etage mitnimmt */
export interface Gepaeck {
  hp: number;
  maxHp: number;
  lives: number;
  wards: number;
  perks: Record<PerkId, number>;
  perkList: PerkId[];
  phoenixUsed: boolean;
  score: number;
  kills: number;
  time: number;
  eliteKills: number;
  bestMulti: number;
  bestLevel: number;
  fuersten: number;
  tasche: Tasche | null;
  /** (ältere Spielstände kennen keines) */
  geld?: number;
}

export class Turm {
  /** Der Aufzug ist oben: weiter mit der nächsten Etage */
  oben = false;
  /** So lange (s) fährt er schon (-1: noch nicht) */
  fahrt = -1;
  private geweckt = 0;
  private readonly wartet: boolean[];
  private aufzuege: Set<Gate> | null = null;
  private funkT = 1;
  private warOffen = false;

  /** Was er verdient hat – und auf der Fahrt der Laden, in dem er es ausgibt (sonst null) */
  readonly kasse: Kasse;
  laden: Laden | null = null;
  readonly glas: Glas;
  readonly sprengt: Sprengt;
  readonly faellt: Faellt;
  readonly automaten: Automaten;
  readonly dampf: Dampf;
  readonly strahlen: Strahlen;
  readonly alarm: Alarm;
  readonly baender: Baender;
  readonly geschuetze: Geschuetze;
  readonly gewichte: Gewichte;
  readonly auftraege: Auftraege;
  readonly lager: Lagerraeume;
  readonly geiseln: Geiseln;
  readonly kameras: Kameras;
  readonly pulte: Pulte;
  readonly hinterhalte: Hinterhalte;
  readonly sprinkler: Sprinkler;
  readonly jaeger: Jaeger;
  readonly auftritt: Auftritt;
  readonly propeller: Propeller;
  readonly lueftung: Lueftung;
  private readonly anzeigen: Anzeigen;
  readonly funk: Funk;
  /** zwischen zwei Etagen, im gläsernen Aufzug (sonst null) */
  readonly kabine: Fahrt | null;
  private ereignisT = 6;

  constructor(
    private readonly g: Game,
    readonly def: TurmDef,
  ) {
    this.kasse = new Kasse(g);
    this.glas = new Glas(g);
    this.sprengt = new Sprengt(g, def.sprengt);
    this.faellt = new Faellt(g, def.haengt);
    this.automaten = new Automaten(g, def.automaten);
    this.dampf = new Dampf(g, def.ventile);
    this.strahlen = new Strahlen(g, def.schranken, () => this.alarm.meldet());
    this.alarm = new Alarm(g, def.alarm, def.wachdienst ?? [], () => this.kameras.schaltetAus());
    this.baender = new Baender(g, def.baender);
    this.geschuetze = new Geschuetze(g, def.geschuetze);
    this.gewichte = new Gewichte(g, def.gewichte);
    this.lager = new Lagerraeume(g, def.lager);
    this.auftraege = new Auftraege(g, def.auftraege, (x, y, z, da) => this.lager.fliegt(x, y, z, da));
    this.geiseln = new Geiseln(g, def.geiseln);
    this.kameras = new Kameras(g, def.kameras, () => this.alarm.meldet());
    this.pulte = new Pulte(g, def.pulte, () => {
      this.geschuetze.schaltetUm();
      this.kameras.schaltetAus();
      this.strahlen.schaltetAus();
      this.alarm.schaltetAus();
    });
    this.hinterhalte = new Hinterhalte(g, def.hinterhalte);
    this.sprinkler = new Sprinkler(g, def.sprinkler);
    this.jaeger = new Jaeger(g, def.jaeger);
    this.auftritt = new Auftritt(g, def.auftritt);
    this.propeller = new Propeller(g, def.lueftung?.propeller ?? [], def.lueftung?.ausgang);
    this.lueftung = new Lueftung(g, def.lueftung, this.propeller);
    this.anzeigen = new Anzeigen(g, def.anzeigen);
    this.kabine = def.fahrt ? new Fahrt(g, ...def.fahrt, def.steckt) : null;
    this.funk = new Funk(g, def.etage ?? 0, !!def.fahrt);
    this.wartet = def.lauer.map(() => true);
  }

  /** Sobald alles steht: die Zählung der Wellen, und was herumliegt */
  init(): void {
    const { g, def } = this;
    g.wave = g.cleared = def.vor;
    this.lager.init();
    this.hinterhalte.init();
    this.lueftung.init();
    for (const f of def.funde) g.pickups.push({ ...f, y: g.arena.groundAt(f.x, f.z) + 0.3, t: Math.random() * 3, ttl: 1e9, orbit: false, homing: false });
  }

  // ---------------------------------------------------------------- Wellen

  /** die wievielte Welle dieser Etage (ab 0) */
  get n(): number {
    return this.g.wave - this.def.vor - 1;
  }
  get plan(): WavePlan {
    const { plaene } = this.def;
    return plaene[Math.max(0, Math.min(plaene.length - 1, this.n))];
  }
  get fuerst(): boolean {
    return this.def.fuersten.includes(this.n);
  }
  get vorzeichen(): MutId | null {
    return this.def.vorzeichen?.[this.n] ?? null;
  }
  /** So viel mehr Nachschub liegt für die laufende Welle bereit, weil sie eine Aufgabe hat */
  get mehr(): number {
    return this.auftraege.vorrat(this.n);
  }
  /** Die Regeln haben sie begonnen */
  welle(): void {
    this.auftraege.beginne(this.n);
  }
  get pause(): number {
    return this.fuerst ? PAUSE_FUERST : PAUSE;
  }

  // ---------------------------------------------------------------- Der Weg

  /** Oben im Bild: wo man ist */
  get ort(): string {
    // (in der Kabine zählen die Stockwerke mit)
    if (this.kabine) return this.def.label + ' - ' + Math.round(this.kabine.hoehe) + ' M UP';
    const S = this.g.stations!;
    const { waves } = S.now;
    if (!waves) return this.def.label;
    return this.def.label + ' - WAVE ' + Math.max(1, S.wave) + '/' + waves;
  }
  /** Was gerade ansteht, in einer Zeile, und wie weit es ist: der Auftrag; ein Lockdown; eine Geisel; ein Pult; die Karte in der Hand; der Jäger */
  get zeile(): { text: string; col: RGB; k?: number } | null {
    return this.pulte.zeile ?? this.auftraege.zeile ?? this.alarm.zeile ?? this.geiseln.zeile ?? this.lager.zeile ?? this.jaeger.zeile ?? this.lueftung.zeile;
  }
  /** ... und wo: Das Radar zeigt alles davon */
  ziele(): { x: number; z: number; col: RGB }[] {
    const out: { x: number; z: number; col: RGB }[] = [];
    const a = this.auftraege.ort,
      l = this.lager.ziel,
      h = this.geiseln.ziel;
    if (a) out.push({ x: a.x, z: a.z, col: [0.4, 0.95, 1] });
    if (l) out.push({ x: l.x, z: l.z, col: ZU });
    if (h) out.push({ x: h.x, z: h.z, col: AUF });
    const v = this.lueftung.ziel;
    if (v) out.push(v);
    const j = this.jaeger.ort;
    if (j) out.push(j);
    if (!this.pulte.unser) for (const p of this.pulte.list) if (this.g.stations!.hier(p.x, p.z) && Math.hypot(p.x - this.g.x, p.z - this.g.z) < 16) out.push({ x: p.x, z: p.z, col: [0.24, 0.9, 1] });
    return out;
  }

  // (für den Autopiloten)
  private geduld = { x: 0, z: 0, t: 0 };
  /** Dorthin muss er, auch wenn noch welche stehen */
  get drang(): { x: number; z: number } | null {
    const { g, auftraege: a, lager: l } = this;
    const weit = (p: { x: number; z: number }): number => Math.hypot(p.x - g.x, p.z - g.z);
    const o = a.ort;
    if (o) return weit(o) > a.nah || !g.arena.los(g.x, g.z, o.x, o.z, g.arena.shot) ? o : null;
    const k = l.ziel;
    if (k?.nah) return k;
    // (eine Geisel am Weg geht vor)
    return this.geduld.t < 25 && this.geiseln.list.some((h) => h.zustand === 'kniet') ? null : this.lueftung.drang;
  }
  /** ... und dorthin, wenn gerade niemand da ist: zu einer Geisel, an ein Pult (kommt er nicht hin, gibt er es irgendwann auf) */
  umweg(dt: number): { x: number; z: number } | null {
    const S = this.g.stations!;
    const o = this.geiseln.list.find((h) => h.zustand === 'kniet' && S.hier(h.x, h.z)) ?? (this.pulte.unser ? undefined : this.pulte.list.find((p) => S.hier(p.x, p.z)));
    if (!o) return null;
    const { geduld } = this;
    if (geduld.x !== o.x || geduld.z !== o.z) Object.assign(geduld, { x: o.x, z: o.z, t: 0 });
    geduld.t += dt;
    return geduld.t < 25 ? o : null;
  }

  /** ... und was sich eben geöffnet hat */
  get auf(): string {
    const S = this.g.stations!;
    return this.kabine ? 'CATCH YOUR BREATH' : S.at === S.list.length - 2 ? 'THE ELEVATOR IS HERE' : S.now.waves ? 'THE SHUTTER IS OPEN' : S.at ? 'FIND THE OPEN SHUTTER' : this.lueftung.an ? 'THE CAR IS STUCK - TAKE THE DUCT' : 'FIGHT YOUR WAY UP';
  }

  /** Der Spieler betritt die n-te Station. Ist es die Kabine nach oben, geht es los; sonst steht da, wo er ist */
  ankunft(n: number): true {
    const { g } = this;
    const S = g.stations!;
    if (n === S.list.length - 1 && !this.def.dach) {
      this.fahrt = 0;
      g.hp = Math.min(g.maxHp, g.hp + Math.round((g.maxHp - g.hp) * ERHOLT));
      const lohn = this.kasse.lohn('etage');
      this.kasse.gibt(lohn, g.x + Math.cos(g.yaw) * 1.5, g.y + 0.4, g.z + Math.sin(g.yaw) * 1.5);
      g.notes.stage('GOING UP', FAHRT + 0.6, { over: this.def.label + ' CLEARED - $' + lohn, sub: this.jaeger.lebt ? 'HE HAS TO TAKE THE STAIRS' : 'CATCH YOUR BREATH', subCol: AUF });
      return true;
    }
    const { name, tip, waves } = S.now;
    this.funk.ort(waves);
    if (!waves) {
      // (Flure: hier kommt keine Welle, nur, was darin wartet)
      g.notes.stage(name, 3, { over: this.def.label, sub: tip ?? 'SOMETHING IS IN HERE', subCol: WHITE });
      return true;
    }
    const kampf = S.list.filter((s) => s.waves);
    const orte = kampf.length,
      nr = kampf.indexOf(S.now) + 1;
    g.notes.stage(name, 3.4, { over: orte > 1 ? 'SECTION ' + nr + ' OF ' + orte : this.def.label, sub: tip ?? (waves === 1 ? 'ONE WAVE' : waves + ' WAVES'), subCol: WHITE });
    return true;
  }

  update(dt: number): void {
    const { g, def } = this;
    this.kasse.update(dt);
    this.glas.update(dt);
    this.sprengt.update(dt);
    this.faellt.update(dt);
    this.automaten.update(dt);
    this.dampf.update(dt);
    this.strahlen.update(dt);
    this.alarm.update(dt);
    this.baender.update(dt);
    this.geschuetze.update(dt);
    this.gewichte.update(dt);
    this.auftraege.update(dt);
    this.lager.update(dt);
    this.geiseln.update(dt);
    this.kameras.update(dt);
    this.pulte.update(dt);
    this.sprinkler.update(dt);
    // (solange der Laden offen ist, schweigt er)
    if (!this.laden?.offen) this.funk.update(dt);
    this.ereignisT -= dt;
    if (this.ereignisT <= 0) {
      this.ereignisT = rand(EREIGNIS[0], EREIGNIS[1]);
      g.sfx.play(ereignis, def.raum);
    }
    if (this.kabine) {
      if (this.laden?.offen) {
        this.kabine.gleitet(dt);
        return;
      }
      this.kabine.update(dt);
      if (!this.laden && this.kabine.t >= LADEN_AB) this.laden = new Laden(g, def.etage ?? 1);
      if (this.kabine.oben && !this.oben) {
        this.oben = true;
        g.sfx.play(gong);
      }
      return;
    }
    // (der Gong, sobald der nächste Aufzug aufgeht)
    const S = g.stations!;
    if (S.open !== this.warOffen) {
      this.warOffen = S.open;
      if (S.open && this.istAufzug(g.arena.gates.find((t) => S.now.forth && t.cells.includes(S.now.forth[1] * g.arena.w + S.now.forth[0]))!)) {
        g.sfx.play(gong);
        // (unten in der Kabine steht er ja schon)
        if (S.at) this.funk.ende();
      }
    }
    if (this.fahrt >= 0 && !g.dead) {
      this.fahrt += dt;
      g.shake = Math.max(g.shake, 0.16);
      // (die Tür ist zu: Wer noch davorsteht, kommt nicht mehr an ihn heran)
      g.iframes = Math.max(g.iframes, 0.3);
      if (this.fahrt >= FAHRT && !g.choice && g.choiceT <= 0) this.oben = true;
      return;
    }
    this.hinterhalte.update(dt);
    this.jaeger.update(dt);
    this.auftritt.update(dt);
    this.propeller.update(dt);
    this.lueftung.update(dt);
    if (g.dead) return;
    for (let i = 0; i < def.lauer.length; i++) {
      if (!this.wartet[i]) continue;
      const l = def.lauer[i];
      const d = Math.hypot(l.x - g.x, l.z - g.z);
      if (d > WACH_SICHT || (d > WACH && !g.arena.los(g.x, g.z, l.x, l.z, g.arena.shot))) continue;
      this.wartet[i] = false;
      this.geweckt += l.n;
      g.director.spawnPack(l.type, trupp(g.diff, l.n), { x: l.x, z: l.z });
    }
    // aus kaputten Leuchten in der Nähe sprühen hin und wieder Funken
    this.funkT -= dt;
    if (this.funkT > 0) return;
    this.funkT = rand(0.5, 1.6);
    const nah = def.tafeln.filter((t) => t.mode !== 'alarm' && Math.hypot(t.x - g.x, t.z - g.z) < 9);
    if (!nah.length) return;
    const t = nah[Math.floor(Math.random() * nah.length)];
    const x = t.x + rand(0.2, 0.8),
      z = t.z + rand(0.2, 0.8);
    for (let i = 0; i < 9; i++) g.parts.spawn(x, t.y - 0.05, z, rand(-0.9, 0.9), rand(-0.6, 0.3), rand(-0.9, 0.9), rand(0.35, 0.8), 0.028, SPARK, 6, 1);
  }

  /** Eine Kugel (oder eine Klinge) fliegt von (ax,az) nach (bx,bz) */
  schuss(ax: number, az: number, bx: number, bz: number): void {
    this.glas.schuss(ax, az, bx, bz);
    this.sprengt.schuss(ax, az, bx, bz);
    this.faellt.schuss(ax, az, bx, bz);
    this.automaten.schuss(ax, az, bx, bz);
    this.dampf.schuss(ax, az, bx, bz);
    this.strahlen.schuss(ax, az, bx, bz);
    this.geschuetze.schuss(ax, az, bx, bz);
    this.auftraege.schuss(ax, az, bx, bz);
    this.kameras.schuss(ax, az, bx, bz);
    this.sprinkler.schuss(ax, az, bx, bz);
    this.propeller.schuss(ax, az, bx, bz);
  }
  /** Eine Explosion */
  druckwelle(x: number, z: number, R: number): void {
    this.glas.druckwelle(x, z, R);
    this.sprengt.druckwelle(x, z, R);
    this.faellt.druckwelle(x, z, R);
    this.automaten.druckwelle(x, z, R);
    this.dampf.druckwelle(x, z, R);
    this.strahlen.druckwelle(x, z, R);
    this.geschuetze.druckwelle(x, z, R);
    this.auftraege.druckwelle(x, z, R);
    this.kameras.druckwelle(x, z, R);
    this.sprinkler.druckwelle(x, z);
    this.propeller.druckwelle(x, z, R);
  }

  // ---------------------------------------------------------------- Gepäck

  /** Was mit nach oben kommt */
  packt(): Gepaeck {
    const { g } = this;
    return {
      hp: g.hp,
      maxHp: g.maxHp,
      lives: g.lives,
      wards: g.wards,
      perks: { ...g.perks },
      perkList: [...g.perkList],
      phoenixUsed: g.phoenixUsed,
      score: g.score,
      kills: g.kills,
      time: g.time,
      eliteKills: g.eliteKills,
      bestMulti: g.bestMulti,
      bestLevel: g.bestLevel,
      fuersten: g.lord.kills,
      tasche: g.rules.arsenal?.tasche ?? null,
      geld: this.kasse.geld,
    };
  }
  /** ... und hier wieder aus */
  packtAus(p: Gepaeck): void {
    const { g } = this;
    const { tasche, fuersten, perks, perkList, geld, ...rest } = p;
    Object.assign(g, rest, { perks: { ...perks }, perkList: [...perkList] });
    // (ein alter Spielstand kennt den Fürsten noch nicht, der seither auf einer Etage darunter eingezogen ist)
    g.lord.kills = g.lord.count = Math.max(fuersten, this.def.gefallen ?? 0);
    if (tasche) g.rules.arsenal?.pack(tasche);
    this.kasse.geld = geld && geld > 0 ? Math.floor(geld) : 0;
  }
  /** Man steigt hier erst ein (Testen): mit dem, was man bis hierher gefunden hätte */
  ruestet(): void {
    const { arsenal } = this.g.rules;
    if (!arsenal) return;
    for (const id of this.def.gepaeck) arsenal.nimm(id);
    for (const k of arsenal.kaliber) arsenal.vorrat[k] = Math.min(KALIBER[k].most, arsenal.vorrat[k] + KALIBER[k].altar);
    this.g.lord.kills = this.g.lord.count = this.def.gefallen ?? 0;
  }

  // ---------------------------------------------------------------- Bild

  /** Die flackernden Leuchtfelder */
  draw(r: Renderer, cam: Camera, time: number): void {
    this.kasse.draw(r, cam, time);
    this.glas.draw(r, cam);
    this.sprengt.draw(r, cam, time);
    this.faellt.draw(r, cam, time);
    this.automaten.draw(r, cam, time);
    this.dampf.draw(r, cam, time);
    this.strahlen.draw(r, cam, time);
    this.alarm.draw(r, cam, time);
    this.baender.draw(r, cam);
    this.geschuetze.draw(r, cam, time);
    this.gewichte.draw(r, cam, time);
    this.auftraege.draw(r, cam, time);
    this.lager.draw(r, cam, time);
    this.geiseln.draw(r, cam, time);
    this.kameras.draw(r, cam, time);
    this.pulte.draw(r, cam, time);
    this.hinterhalte.draw(r, cam, time);
    this.sprinkler.draw(r, cam, time);
    this.jaeger.draw(r, cam, time);
    this.auftritt.draw(r, cam, time);
    this.propeller.draw(r, cam);
    this.lueftung.draw(r, cam, time);
    this.anzeigen.draw(r, cam, time);
    zeichneSchaechte(r, cam, time, this.def.schaechte);
    this.kabine?.draw(r, cam);
    const rect = r.rects.tu_leuchte;
    if (!rect) return;
    const hell = 1 - 0.95 * this.g.dark;
    const warnt = this.alarm.farbe(time);
    for (const t of this.def.tafeln) {
      if (Math.hypot(t.x - cam.x, t.z - cam.z) > 30) continue;
      const k = helligkeit(t.mode, t.phase, time) * hell;
      if (k < 0.06) continue;
      const f = warnt ?? t.col,
        m = 1.25 / Math.max(...f);
      const c: RGB = [Math.min(1, f[0] * m + 0.12) * k, Math.min(1, f[1] * m + 0.12) * k, Math.min(1, f[2] * m + 0.12) * k];
      r.world.quad(rect, [t.x, t.y, t.z], [t.x + 1, t.y, t.z], [t.x + 1, t.y, t.z + 1], [t.x, t.y, t.z + 1], 0, 0, rect.w, rect.h, WHITE, c, 1);
    }
  }

  private istAufzug(gt: Gate): boolean {
    if (!this.aufzuege) {
      const { list } = this.g.stations!;
      const A = this.g.arena;
      const enden = [list[0].forth, list[list.length - 1].waves ? undefined : list[list.length - 1].back];
      this.aufzuege = new Set(A.gates.filter((t) => enden.some((e) => e && t.cells.includes(e[1] * A.w + e[0]))));
    }
    return this.aufzuege.has(gt);
  }

  /** Rolltore und Aufzugtüren (statt der Fallgitter) */
  tore(r: Renderer, cam: Camera, time: number): void {
    const A = this.g.arena;
    for (const gt of A.gates) {
      const d = Math.hypot(gt.x - cam.x, gt.z - cam.z);
      if (d > 46) continue;
      const quer = gt.axis === 0;
      // von der Seite beleuchtet, auf der man steht
      const s = (quer ? cam.x - gt.x : cam.z - gt.z) >= 0 ? 0.6 : -0.6;
      r.lights.sample(gt.x + (quer ? s : 0), gt.y + 1.1, gt.z + (quer ? 0 : s), tmpL, 0.16);
      const wand = (sprite: string, von: number, bis: number, y0: number, y1: number, u0: number, v0: number, u1: number, v1: number, off = 0): void => {
        const rect = r.prop(sprite, d, 1);
        if (!rect) return;
        const fx = rect.w;
        if (quer) r.world.wallQuad(rect, gt.x + off, gt.z + von, gt.x + off, gt.z + bis, y0, y1, u0 * fx, v0 * fx, u1 * fx, v1 * fx, tmpL);
        else r.world.wallQuad(rect, gt.x + von, gt.z + off, gt.x + bis, gt.z + off, y0, y1, u0 * fx, v0 * fx, u1 * fx, v1 * fx, tmpL);
      };
      if (this.istAufzug(gt) || this.hinterhalte.tuer(gt)) {
        const weg = gt.pos * gt.half * 0.95;
        wand('tu_aufzugtuer', -gt.half - weg, -weg, gt.y, gt.y + gt.height, 0, 0, 1, 2.5);
        wand('tu_aufzugtuer', gt.half + weg, weg, gt.y, gt.y + gt.height, 0, 0, 1, 2.5);
      } else if (this.def.rundtuer && gt.cells.includes(this.def.rundtuer[1] * A.w + this.def.rundtuer[0])) this.rundtuer(r, gt, quer, d, s > 0 ? 1 : -1);
      else if (this.lager.tuer(gt)) {
        // (das Lager: eine Panzertür, die im Boden versinkt)
        const tief = gt.pos * (gt.height - 0.06);
        wand('tu_lagertor', -gt.half, gt.half, gt.y, gt.y + gt.height - tief, 0, 0, 1, 1.25 * (1 - tief / gt.height));
      } else {
        const hoch = gt.pos * (gt.height - 0.25);
        for (let c = 0; c < gt.cells.length; c++) wand('tu_rolltor', c - gt.half, c + 1 - gt.half, gt.y + hoch, gt.y + gt.height, 0, 4 - (gt.height - hoch), 1, 4);
      }
      // das Signal im Sturz: bernstein = zu, grün = frei
      const frei = !this.g.gates.down(gt);
      const k = frei ? 1 : 0.75 + 0.25 * Math.sin(time * 3);
      const c: RGB = frei ? AUF : [ZU[0] * k, ZU[1] * k, ZU[2] * k];
      const y = gt.y + gt.height + 0.06;
      for (const off of [-0.512, 0.512]) {
        const { white } = r.rects;
        if (quer) r.world.wallQuad(white, gt.x + off, gt.z - 0.4, gt.x + off, gt.z + 0.4, y, y + 0.09, 1, 1, 3, 3, WHITE, c, 1);
        else r.world.wallQuad(white, gt.x - 0.4, gt.z + off, gt.x + 0.4, gt.z + off, y, y + 0.09, 1, 1, 3, 3, WHITE, c, 1);
      }
    }
  }

  /** Die Tür des Haupttresors: eine Scheibe aus Stahl vor der Wand, die zur Seite rollt */
  private rundtuer(r: Renderer, gt: Gate, quer: boolean, d: number, s: number): void {
    const rect = r.prop('tu_grosstuer', d, RUND * 2);
    if (!rect) return;
    const weg = gt.pos * RUND * 2.1,
      w = weg / RUND + Math.PI / 4,
      off = s * 0.54;
    // (gesehen wird sie von der Seite s; rechts ist dort, wohin die Wand von links nach rechts läuft)
    const lauf = quer ? s : -s;
    const ecke = (k: number): [number, number, number] => {
      const a = Math.cos(w - k * (Math.PI / 2) + Math.PI / 2) * RUND * Math.SQRT2,
        y = gt.y + 1.3 + Math.sin(w - k * (Math.PI / 2) + Math.PI / 2) * RUND * Math.SQRT2,
        u = weg - a * lauf;
      return quer ? [gt.x + off, y, gt.z + u] : [gt.x + u, y, gt.z + off];
    };
    r.world.quad(rect, ecke(0), ecke(1), ecke(2), ecke(3), 0, 0, rect.w, rect.h, tmpL);
  }

  /** Glastüren: sie fahren zur Seite in die Wand */
  tueren(r: Renderer, cam: Camera): void {
    const A = this.g.arena;
    for (const t of A.doors) {
      const d = Math.hypot(t.x - cam.x, t.z - cam.z);
      if (d > 34) continue;
      const rect = r.prop('tu_glastuer', d, 1);
      if (!rect) continue;
      const y = A.groundAt(t.x, t.z);
      const quer = t.axis === 0;
      const s = (quer ? cam.x - t.x : cam.z - t.z) >= 0 ? 0.55 : -0.55;
      r.lights.sample(t.x + (quer ? s : 0), y + 1, t.z + (quer ? 0 : s), tmpL, 0.12);
      const n = t.cells.length;
      for (let c = 0; c < n; c++) {
        const links = n > 1 && c < n / 2;
        const weg = t.pos * (n / 2) * 0.95 * (links ? -1 : 1) * (n > 1 ? 1 : 2);
        const a = c - t.half + weg,
          b = a + 1;
        const [u0, u1] = links || n === 1 ? [0, rect.w] : [rect.w, 0];
        if (quer) r.world.wallQuad(rect, t.x, t.z + a, t.x, t.z + b, y, y + t.height, u0, 0, u1, rect.w * 2.25, tmpL);
        else r.world.wallQuad(rect, t.x + a, t.z, t.x + b, t.z, y, y + t.height, u0, 0, u1, rect.w * 2.25, tmpL);
      }
    }
  }
}
