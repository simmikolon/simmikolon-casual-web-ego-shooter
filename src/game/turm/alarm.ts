// Der Alarm: Kameras und Lichtschranken melden, wen sie erwischen, und das Haus merkt es sich die ganze Etage lang.
//
//   Stufe 1    ein Trupp kommt nachsehen
//   Stufe 2    zwei Trupps, von zwei Seiten; das Licht wird bernsteinfarben
//   Stufe 3    LOCKDOWN: Das Licht geht aus, und eine Weile strömt nach, was das Haus hat. Wer das übersteht, bekommt einen Segen – und Ruhe:
//              Auf dieser Etage kommt danach niemand mehr
//
// Eine Wette also. Wer sie nicht will, schießt Kameras herunter (jede senkt die Stufe) oder geht ans Pult (pult.ts): Dann ist es still, aber auch ohne Lohn.
// Jede Etage schickt ihren eigenen Trupp (TurmDef.wachdienst), von Posten aus, die sie festlegt (TurmDef.alarm); wer dazugehört, hat mehr Munition dabei.
import { clamp } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { heult } from '../../klang/turm';
import { S_DYING } from '../common';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Trupp } from './plan';
import { trupp } from './probe';

/** So lange (s) nach einem Alarm merkt das Haus nichts Neues */
const RUHE = 8;
/** So lange (s) strömen sie im Lockdown nach, in diesem Takt (s) – aber nie mehr auf einmal, als so viele hier stehen */
const DAUER = 20,
  TAKT = 3.2,
  VOLL = 13;
/** Findet er die Letzten nicht, ist es nach so langer Zeit (s) auch gut */
const SUCHT = 16;
/** So weit weg vom Spieler müssen sie auftauchen */
const FERN = 5;
/** So oft (s) heult die Sirene, solange der Lockdown läuft; so finster wird es */
const SIRENE = 3.8,
  FINSTER = 0.5;
export const HOECHSTE = 3;
const BERNSTEIN: RGB = [1, 0.72, 0.26],
  VIOLETT: RGB = [0.95, 0.4, 1],
  /** ... und so die Leuchten, die ihr Licht ja noch aufhellen */
  LEUCHTE: RGB = [1, 0.42, 0.04],
  LEUCHTE_B: RGB = [0.8, 0.1, 1],
  GRUEN: RGB = [0.36, 1, 0.7];

export class Alarm {
  stufe = 0;
  /** so oft ging er los */
  alarme = 0;
  /** überstandene Lockdowns (höchstens einer je Etage) */
  ueberstanden = 0;
  /** Hier kommt niemand mehr: überstanden, oder am Pult abgeschaltet */
  still = false;
  /** Der Lockdown: so lange (s) läuft er schon (-1: nicht) */
  t = -1;
  private ruhe = 0;
  private takt = 0;
  private sirene = 0;
  /** der wievielte Trupp (sie wechseln sich ab, und die Posten auch) */
  private nr = 0;

  constructor(
    private readonly g: Game,
    private readonly posten: readonly { x: number; z: number }[],
    private readonly trupps: readonly Trupp[],
    private readonly aus: () => void,
  ) {}

  get lockdown(): boolean {
    return this.t >= 0;
  }
  /** Hört gerade niemand zu? Dann brauchen auch die Kameras niemanden zu melden */
  get taub(): boolean {
    return this.still || this.lockdown;
  }
  /** So weit (0..1) geht im Haus das Licht aus */
  get dunkel(): number {
    return this.lockdown ? FINSTER : 0;
  }
  private get strom(): boolean {
    return this.lockdown && this.t < DAUER;
  }

  /** Eine Kamera oder eine Schranke hat ihn */
  meldet(): void {
    const { g } = this;
    if (this.taub || this.ruhe > 0 || !this.trupps.length) return;
    this.ruhe = RUHE;
    this.alarme++;
    this.stufe++;
    g.sfx.play(heult);
    if (this.stufe < HOECHSTE) {
      for (let i = 0; i < this.stufe; i++) this.schickt();
      g.notes.tick(this.stufe === 1 ? 'ALARM - GUARDS ON THE WAY' : 'ALARM - ONE MORE AND IT LOCKS DOWN', BERNSTEIN, 3);
      return;
    }
    this.t = this.takt = 0;
    this.sirene = SIRENE;
    g.turm!.dampf.platzt();
    g.turm!.sprinkler.platzt();
    g.notes.stage('LOCKDOWN', 3, { look: 'glow', col: BERNSTEIN, over: 'THEY ARE ALL COMING', sub: 'SURVIVE IT AND A BOON IS YOURS', subCol: BERNSTEIN, instead: true });
  }

  /** Eine Kamera weniger: Das Haus weiß weniger */
  sinkt(): void {
    if (this.taub || !this.stufe) return;
    this.stufe--;
    this.g.notes.tick(this.stufe ? 'ALARM DOWN TO ' + this.stufe : 'THEY LOST YOU', GRUEN, 2.2);
  }
  /** Am Pult abgeblasen: kein Trupp mehr, aber auch kein Lohn */
  schaltetAus(): void {
    this.still = true;
    this.stufe = 0;
    this.t = -1;
  }

  /** Ein Trupp, vom nächsten Posten, der nicht vor der Nase liegt; der übernächste nimmt den anderen */
  private schickt(): void {
    const { g } = this;
    const weit = (p: { x: number; z: number }): number => Math.hypot(p.x - g.x, p.z - g.z);
    const hier = this.posten.filter((p) => weit(p) > FERN && g.stations!.hier(p.x, p.z)).sort((a, b) => weit(a) - weit(b));
    const n = this.nr++;
    // (gibt es nur einen Posten, kommt jeder zweite von irgendwo)
    const p = hier.length > 1 || (hier.length && !(n & 1)) ? hier[n % Math.min(hier.length, 3)] : g.arena.randomOpen(g.x, g.z, 7, 15);
    const vorher = g.enemies.length;
    for (const [type, zahl] of this.trupps[n % this.trupps.length]) g.director.spawnPack(type, trupp(g.diff, zahl), { x: p.x, z: p.z });
    for (let i = vorher; i < g.enemies.length; i++) g.enemies[i].wach = true;
  }

  private get uebrig(): Enemy[] {
    return this.g.enemies.filter((e) => e.wach && e.state !== S_DYING);
  }

  update(dt: number): void {
    const { g } = this;
    this.ruhe -= dt;
    if (!this.lockdown || g.dead) return;
    this.t += dt;
    if (this.strom) {
      this.sirene -= dt;
      if (this.sirene <= 0) {
        this.sirene = SIRENE;
        g.sfx.play(heult);
      }
      this.takt -= dt;
      if (this.takt > 0) return;
      // (steht ein Fürst, hat er seine eigene Brut)
      if (g.boss || g.enemies.filter((e) => e.state !== S_DYING).length >= VOLL) this.takt = 0.5;
      else {
        this.takt = TAKT;
        this.schickt();
      }
      return;
    }
    // (die Letzten verstecken sich nicht: Sie wissen, wo er ist)
    const da = this.uebrig;
    for (const e of da) e.track = Math.min(e.track, 0);
    if (!da.length || this.t > DAUER + SUCHT) this.vorbei();
  }

  /** Überstanden: der Lohn, und Ruhe für den Rest der Etage */
  private vorbei(): void {
    const { g } = this;
    this.ueberstanden++;
    this.still = true;
    this.stufe = 0;
    this.t = -1;
    this.aus();
    g.score += Math.round(1000 * g.greed);
    const leg = (kind: 'boon' | 'heart', dx: number, dz: number): void => {
      const p = g.arena.landNear(g.x + dx, g.z + dz);
      g.pickups.push({ ...p, y: g.arena.groundAt(p.x, p.z) + 0.3, t: 0, ttl: 1e9, orbit: false, homing: true, kind });
    };
    leg('heart', 0.9, 0.6);
    if (g.perkLeft) leg('boon', -0.9, 0.6);
    else {
      g.maxHp += 15;
      g.hp = g.maxHp;
      g.notes.tick('+15 MAX HEALTH', GRUEN, 2.6);
    }
    g.notes.stage('LOCKDOWN BROKEN', 3, { look: 'glow', col: GRUEN, sub: 'THE HOUSE HAS NOBODY LEFT TO SEND', subCol: GRUEN, instead: true });
  }

  /** Die Zeile oben im Bild */
  get zeile(): { text: string; col: RGB; k: number } | null {
    if (!this.lockdown) return null;
    if (this.strom) return { text: 'LOCKDOWN ' + Math.ceil(DAUER - this.t), col: BERNSTEIN, k: clamp(1 - this.t / DAUER, 0, 1) };
    const n = this.uebrig.length;
    return { text: n === 1 ? 'ONE GUARD LEFT' : n + ' GUARDS LEFT', col: BERNSTEIN, k: 0 };
  }

  /** So färbt er die Leuchten (null: gar nicht) */
  farbe(time: number): RGB | null {
    if (this.lockdown) return Math.floor(time * 2.2) & 1 ? LEUCHTE : LEUCHTE_B;
    return this.stufe >= 2 ? LEUCHTE : null;
  }

  /** Warnlichter kreisen unter der Decke um ihn herum: So sieht er auch in der Finsternis, wer kommt */
  draw(r: Renderer, cam: Camera, time: number): void {
    if (this.stufe < 2 && !this.lockdown) return;
    const k = this.lockdown ? 1.25 : 0.5;
    for (let i = 0; i < 2; i++) {
      const a = time * 2.6 + i * Math.PI,
        c = this.lockdown && i ? VIOLETT : BERNSTEIN;
      r.lights.add(cam.x + Math.cos(a) * 3.6, 2.2, cam.z + Math.sin(a) * 3.6, 8, c[0] * k, c[1] * k, c[2] * k);
    }
  }
}
