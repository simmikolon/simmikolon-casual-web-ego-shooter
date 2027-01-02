// Aufträge: Auf manchen Kampfplätzen genügt es nicht, alles zu töten. Solange der Auftrag offen ist, rückt Brut nach; ist er erfüllt, versiegt sie, und
// was noch steht, ist der Rest der Arbeit. Keiner dauert länger als etwa eine Minute, und bei keinem muss man suchen: Ziele leuchten und stehen auf dem Radar.
//
//   halten        in der Zone bleiben, bis die Übertragung durch ist
//   abschalten    drei Anlagen zerstören, eine nach der anderen; die nächste geht immer dort auf, wo man gerade nicht ist
//   kurier        einer rennt mit der Karte für das Rolltor davon (ai/thief.ts führt ihn)
//   durchhalten   der Aufzug ist unterwegs; ist er da, geht die Tür auf, auch wenn noch alles lebt
//
// Welche Welle einen hat, sagt die Etage (TurmDef.auftraege). Die Regie hält die Welle so lange offen (Director.ziel), der Turm meldet Schüsse und Explosionen.
import { clamp, rand } from '../../core/util';
import type { Camera, Renderer, RGB } from '../../gfx/renderer';
import { faehrtHoch, knistert, sendet, schaltet } from '../../klang/turm';
import { PLAYER_R, S_DYING, SPARK } from '../common';
import { ENEMIES } from '../data/enemies';
import type { Enemy } from '../entities';
import type { Game } from '../game';
import type { Auftrag, AuftragArt } from './plan';

/** Halten: so groß ist die Zone, so lange (s) muss man darin gestanden haben */
const ZONE = 2.5,
  HAELT = 26;
/** Abschalten: so viel hält eine Anlage aus, so lange (s) braucht die nächste, bis sie aufgeht, so weit reicht der Knall */
const PANZER = 20,
  GEHT_AUF = [2.6, 3.4],
  KNALL = 3.2;
/** Der Kurier: so viel hält er aus (dazu je Welle), ab wann (s) ihm die Luft ausgeht */
const ZAEH = 13,
  JE_WELLE = 1.3,
  MUEDE = 38;
/** So lange (s) braucht der Aufzug */
const KOMMT = 48;
/** So viel mehr Nachschub liegt bereit: Er soll reichen, bis man fertig ist – endlos ist er nicht */
const VORRAT = 1.45;

const CYAN: RGB = [0.3, 0.92, 1],
  BERNSTEIN: RGB = [1, 0.72, 0.24],
  GRUEN: RGB = [0.36, 1, 0.7];
const tmpL: [number, number, number] = [1, 1, 1];

const TEXT: Record<AuftragArt, { name: string; sub: string; fertig: string; danach: string }> = {
  halten: { name: 'HOLD THE ZONE', sub: 'STAY IN THE CIRCLE UNTIL THE SIGNAL IS OUT', fertig: 'SIGNAL SENT', danach: 'NOW CLEAN UP' },
  abschalten: { name: 'SHUT IT DOWN', sub: 'DESTROY THREE UNITS AS THEY OPEN UP', fertig: 'ALL UNITS DOWN', danach: 'NOW CLEAN UP' },
  kurier: { name: 'THE COURIER', sub: 'HE RUNS WITH THE KEY TO THE SHUTTER', fertig: 'KEY SECURED', danach: 'NOW CLEAN UP' },
  durchhalten: { name: 'SURVIVE', sub: 'THE ELEVATOR IS ON ITS WAY', fertig: 'GET OUT', danach: 'LEAVE THEM BEHIND' },
};

interface Anlage {
  x: number;
  z: number;
  haelt: number;
  zustand: 'zu' | 'auf' | 'hin';
}

export class Auftraege {
  /** Was gerade zu tun ist (null: nur töten) – und wie weit man damit ist (0..1) */
  jetzt: Auftrag | null = null;
  k = 0;
  /** schon erfüllt (auf dieser Etage) */
  erledigt = 0;
  /** So lange (s) läuft er */
  t = 0;
  anlagen: Anlage[] = [];
  private naechste = 0;
  private kurier: Enemy | null = null;
  private tick = 0;
  private drin = false;

  constructor(
    private readonly g: Game,
    private readonly def: readonly Auftrag[],
    private readonly fliegt: (x: number, y: number, z: number, da: () => void) => void,
  ) {}

  /** So viel mehr Nachschub braucht diese Welle der Etage (ab 0) */
  vorrat(welle: number): number {
    return this.def.some((a) => a.welle === welle) ? VORRAT : 1;
  }

  /** Eine Welle beginnt */
  beginne(welle: number): void {
    const { g } = this;
    this.jetzt = this.def.find((a) => a.welle === welle) ?? null;
    this.k = this.t = this.tick = 0;
    this.kurier = null;
    this.drin = false;
    if (!this.jetzt) return;
    const { art, orte } = this.jetzt;
    g.director.ziel = 0;
    this.anlagen = art === 'abschalten' ? orte.map((o) => ({ ...o, haelt: PANZER, zustand: 'zu' })) : [];
    this.naechste = GEHT_AUF[0];
    const { name, sub } = TEXT[art];
    g.notes.stage(name, 3.6, { look: 'glow', col: CYAN, over: g.stations!.now.name, sub, subCol: CYAN, instead: true });
  }

  private get laeuft(): boolean {
    return this.jetzt !== null && this.k < 1 && !this.g.dead;
  }

  update(dt: number): void {
    const { g, jetzt } = this;
    if (jetzt?.art === 'halten') this.weicht(jetzt.orte[0], 0.42);
    for (const a of this.anlagen) this.weicht(a, 0.5);
    if (!this.laeuft || g.director.phase === 'rest') return;
    this.t += dt;
    if (jetzt!.art === 'halten') this.haelt(dt);
    else if (jetzt!.art === 'abschalten') this.schaltetAb(dt);
    else if (jetzt!.art === 'kurier') this.jagt(dt);
    else this.haeltDurch(dt);
    if (this.k < 1) g.director.ziel = this.k;
  }

  private haelt(dt: number): void {
    const { g } = this;
    const [o] = this.jetzt!.orte;
    this.drin = Math.hypot(g.x - o.x, g.z - o.z) < ZONE;
    if (!this.drin) return;
    this.k = Math.min(1, this.k + dt / HAELT);
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 2;
      g.sfx.play(sendet, this.k);
      g.rings.push({ x: o.x, z: o.z, radius: ZONE, col: CYAN, t: 0, life: 0.5, glow: 0.5 });
    }
    if (this.k >= 1) this.fertig();
  }

  private schaltetAb(dt: number): void {
    const { g, anlagen } = this;
    if (this.offene) return;
    this.naechste -= dt;
    if (this.naechste > 0) return;
    // (die erste in der Nähe, danach immer die fernste: Man soll durch den Raum müssen)
    const weit = (a: Anlage): number => Math.hypot(a.x - g.x, a.z - g.z);
    const rest = anlagen.filter((a) => a.zustand === 'zu').sort((a, b) => weit(b) - weit(a));
    const a = rest[rest.length === anlagen.length ? rest.length - 1 : 0];
    a.zustand = 'auf';
    g.sfx.play(faehrtHoch, Math.max(0.5, g.volAt(a.x, a.z)));
    g.rings.push({ x: a.x, z: a.z, radius: 3, col: CYAN, t: 0, life: 0.6, glow: 1 });
  }
  private get offene(): Anlage | undefined {
    return this.anlagen.find((a) => a.zustand === 'auf');
  }

  schuss(ax: number, az: number, bx: number, bz: number): void {
    const a = this.laeuft ? this.offene : undefined;
    if (!a) return;
    const dx = bx - ax,
      dz = bz - az;
    const u = clamp(((a.x - ax) * dx + (a.z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    // (eine dicke Kugel reißt mehr heraus als eine kleine)
    if (Math.hypot(ax + dx * u - a.x, az + dz * u - a.z) < 0.62) this.trifft(a, clamp(this.g.rules.arsenal?.werte().dmg ?? 2, 0.6, 8));
  }
  druckwelle(x: number, z: number, R: number): void {
    const a = this.laeuft ? this.offene : undefined;
    if (a && Math.hypot(a.x - x, a.z - z) < R + 0.4) this.trifft(a, 9);
  }
  private trifft(a: Anlage, n: number): void {
    const { g } = this;
    a.haelt -= n;
    g.parts.burst(a.x, 0.95, a.z, a.haelt > 0 ? 4 : 46, a.haelt > 0 ? CYAN : SPARK, a.haelt > 0 ? 2.4 : 5, 0.6, 0.032, 6, 1, true);
    if (a.haelt > 0) return;
    a.zustand = 'hin';
    this.k = this.anlagen.filter((b) => b.zustand === 'hin').length / this.anlagen.length;
    this.naechste = GEHT_AUF[1];
    g.sfx.play(knistert, g.volAt(a.x, a.z));
    g.explode(a.x, 0.9, a.z, KNALL, 7 + 0.5 * g.wave, 6);
    g.rings.push({ x: a.x, z: a.z, radius: KNALL + 1, col: CYAN, t: 0, life: 0.5, glow: 1 });
    if (this.k >= 1) this.fertig();
    else g.notes.tick(Math.round(this.k * this.anlagen.length) + ' OF ' + this.anlagen.length + ' DOWN', CYAN, 2);
  }

  /** Der Kurier tritt an, wo man ihn sieht, und rennt. Irgendwann geht ihm die Luft aus: Niemand soll ihm eine Minute nachlaufen */
  private jagt(_dt: number): void {
    const { g, kurier: e } = this;
    if (!e) {
      if (this.t > 1.6) this.kurier = this.schickt();
      return;
    }
    if (e.state !== S_DYING && g.enemies.includes(e)) {
      const m = clamp((this.t - MUEDE) / 12, 0, 1);
      e.def.speed = 4.5 - 2.1 * m;
      this.k = 0.95 * clamp(1 - e.hp / e.maxHp, 0, 1);
      if (Math.random() < 0.3) g.parts.spawn(e.x + rand(-0.2, 0.2), e.y + rand(0.3, 1.2), e.z + rand(-0.2, 0.2), 0, rand(0.3, 0.9), 0, 0.5, 0.03, BERNSTEIN, -0.5, 1);
      return;
    }
    this.k = 0.99;
    if (this.tick) return;
    this.tick = 1;
    this.fliegt(e.x, e.y + 0.6, e.z, () => this.fertig());
  }
  private schickt(): Enemy {
    const { g } = this;
    const A = g.arena;
    let p = A.randomOpen(g.x, g.z, 6, 13);
    for (let i = 0; i < 20 && !A.los(p.x, p.z, g.x, g.z, A.shot); i++) p = A.randomOpen(g.x, g.z, 6, 13);
    // (er ist kein Beutelschneider: dessen Vorstellung gehört nicht hierher)
    const kennt = g.introMet.has('thief');
    g.introMet.add('thief');
    const e = g.brood.spawn('thief', p.x, p.z);
    if (!kennt) g.introMet.delete('thief');
    e.def = { ...ENEMIES.thief, frames: ['tu_kurier0', 'tu_kurier1'], attack: 'tu_kurier0', w: 0.95, h: 1.34, hitR: 0.42, animRate: 7, speed: 4.5 };
    e.hp = e.maxHp = ZAEH + JE_WELLE * g.wave;
    e.spawnT = 0.5;
    e.bote = true;
    g.sfx.thief();
    g.flashes.push({ x: p.x, y: 0.7, z: p.z, radius: 6, col: BERNSTEIN, t: 0, life: 0.5, ball: 0.4 });
    return e;
  }

  private haeltDurch(dt: number): void {
    this.k = Math.min(1, this.k + dt / KOMMT);
    if (this.k >= 1) this.fertig();
  }

  private fertig(): void {
    const { g } = this;
    const { art } = this.jetzt!;
    const { fertig, danach } = TEXT[art];
    this.k = 1;
    this.erledigt++;
    g.score += Math.round(400 * (1 + 0.15 * g.wave) * g.greed);
    g.sfx.play(schaltet);
    // (an den Anlagen hingen auch die Kameras des Saals)
    if (art === 'abschalten' && g.turm!.kameras.schaltetAus(true)) g.notes.tick('THE CAMERAS ARE DARK', CYAN, 2.6);
    if (art === 'durchhalten') g.director.bricht();
    else g.director.genug();
    g.notes.stage(fertig, 2.6, { look: 'glow', col: GRUEN, over: g.stations!.now.name, sub: danach, subCol: GRUEN, instead: true });
  }

  // ---------------------------------------------------------------- Wohin

  /** Worum es gerade geht, für Radar und Autopilot (null: nirgends besonders) */
  get ort(): { x: number; z: number } | null {
    if (!this.laeuft) return null;
    if (this.jetzt!.art === 'halten') return this.jetzt!.orte[0];
    return this.offene ?? (this.kurier && this.kurier.state !== S_DYING ? this.kurier : null);
  }
  /** Der Kurier, solange er rennt; `null`: Er kommt noch, `undefined`: Hier gibt es keinen */
  get bote(): Enemy | null | undefined {
    return this.jetzt?.art === 'kurier' && this.k < 1 ? this.kurier : undefined;
  }
  /** Für den Autopiloten: worauf er schießen soll */
  get scheibe(): { x: number; z: number } | null {
    return (this.laeuft && this.offene) || null;
  }
  /** So nah muss er heran */
  get nah(): number {
    return this.jetzt?.art === 'halten' ? ZONE * 0.6 : this.jetzt?.art === 'abschalten' ? 6 : 2.5;
  }

  /** Die Zeile oben im Bild */
  get zeile(): { text: string; col: RGB; k: number } | null {
    if (!this.laeuft || this.g.director.phase === 'rest') return null;
    const { art } = this.jetzt!;
    const n = Math.round(this.k * 100);
    if (art === 'halten') return { text: this.drin ? 'SENDING ' + n + '%' : this.k ? 'GET BACK IN THE CIRCLE' : 'GET IN THE CIRCLE', col: this.drin ? CYAN : BERNSTEIN, k: this.k };
    if (art === 'abschalten') return { text: this.offene ? 'DESTROY THE OPEN UNIT' : 'THE NEXT UNIT IS POWERING UP', col: this.offene ? CYAN : BERNSTEIN, k: this.k };
    if (art === 'kurier') return { text: 'KILL THE COURIER', col: BERNSTEIN, k: this.k };
    return { text: 'ELEVATOR IN ' + Math.max(1, Math.ceil(KOMMT * (1 - this.k))), col: CYAN, k: this.k };
  }

  /** Man geht um das Gerät herum, nicht hindurch */
  private weicht(o: { x: number; z: number }, r: number): void {
    const { g } = this;
    const dx = g.x - o.x,
      dz = g.z - o.z,
      d = Math.hypot(dx, dz);
    if (d >= r + PLAYER_R || d < 0.01) return;
    const x = o.x + (dx / d) * (r + PLAYER_R),
      z = o.z + (dz / d) * (r + PLAYER_R);
    if (g.arena.collides(x, z, PLAYER_R)) return;
    g.x = x;
    g.z = z;
  }

  // ---------------------------------------------------------------- Bild

  draw(r: Renderer, cam: Camera, time: number): void {
    const rx = -Math.sin(cam.yaw),
      rz = Math.cos(cam.yaw);
    for (const { art, orte } of this.def) {
      // (die Geräte stehen schon da, ehe es losgeht)
      if (art !== 'halten' && art !== 'abschalten') continue;
      orte.forEach((o, i) => {
        const d = Math.hypot(o.x - cam.x, o.z - cam.z);
        if (d > 34) return;
        const a = this.jetzt?.art === art && art === 'abschalten' ? this.anlagen[i] : undefined;
        const an = this.jetzt?.art === art && this.k < 1;
        const bild = art === 'halten' ? (an && Math.floor(time * 3) & 1 ? 'tu_uplink1' : 'tu_uplink0') : 'tu_anlage_' + (a?.zustand ?? 'zu');
        const b = art === 'halten' ? 0.92 : 1.3;
        const rect = r.prop(bild, d, b);
        if (!rect) return;
        r.lights.sample(o.x, 0.9, o.z, tmpL, 0.3);
        r.world.billboard(rect, rx, rz, o.x, 0, o.z, b, (b * rect.h) / rect.w, tmpL);
        r.shadows.floorDisc(o.x, 0.012, o.z, b * 0.5, 0, 0, 0, 0.5);
        if (art === 'halten' && an && this.laeuft) this.zone(r, cam, time, o);
        if (a?.zustand !== 'auf' || !this.laeuft) return;
        const k = 0.75 + 0.25 * Math.sin(time * 9);
        r.add.disc(rx, rz, o.x - Math.cos(cam.yaw) * 0.1, 1, o.z - Math.sin(cam.yaw) * 0.1, 0.5, CYAN[0], CYAN[1], CYAN[2], 0.4 * k);
        r.add.floorDisc(o.x, 0.03, o.z, 1.5, CYAN[0], CYAN[1], CYAN[2], 0.16 * k);
        r.add.beam(o.x, 1.9, o.z, o.x, 5, o.z, cam.x, cam.y, cam.z, 0.16, CYAN[0], CYAN[1], CYAN[2], 0.24 * k);
        r.lights.add(o.x, 1.2, o.z, 6, 0.3 * k, 0.95 * k, 1.1 * k);
      });
    }
    const e = this.kurier;
    if (!e || e.state === S_DYING || !this.laeuft) return;
    // er leuchtet durch das Gedränge: eine Säule über seinem Kopf
    const k = 0.75 + 0.25 * Math.sin(time * 8);
    r.add.beam(e.x, e.y + 1.5, e.z, e.x, e.y + 4.6, e.z, cam.x, cam.y, cam.z, 0.12, BERNSTEIN[0], BERNSTEIN[1], BERNSTEIN[2], 0.34 * k);
    const karte = r.prop('tu_karte', Math.hypot(e.x - cam.x, e.z - cam.z), 0.34);
    if (karte) r.world.billboard(karte, rx, rz, e.x, e.y + 1.5 + 0.05 * Math.sin(time * 4), e.z, 0.4 * Math.max(0.25, Math.abs(Math.cos(time * 3))), 0.27, tmpL, [1, 1, 1], 1, 0, 0.9);
  }

  /** Der Kreis auf dem Boden, darin wächst, was schon durch ist */
  private zone(r: Renderer, cam: Camera, time: number, o: { x: number; z: number }): void {
    const c = this.drin ? CYAN : BERNSTEIN,
      k = this.drin ? 1 : 0.7 + 0.3 * Math.sin(time * 5);
    r.add.floorDisc(o.x, 0.024, o.z, ZONE, c[0], c[1], c[2], 0.1 * k);
    if (this.k > 0) r.add.floorDisc(o.x, 0.03, o.z, ZONE * Math.sqrt(this.k), CYAN[0], CYAN[1], CYAN[2], 0.16);
    const n = 40;
    for (let i = 0; i < n; i++) {
      if (i % 4 === 3) continue;
      const a = ((i + time * 1.2) / n) * 6.2832,
        b = ((i + 1 + time * 1.2) / n) * 6.2832;
      r.add.beam(o.x + Math.cos(a) * ZONE, 0.05, o.z + Math.sin(a) * ZONE, o.x + Math.cos(b) * ZONE, 0.05, o.z + Math.sin(b) * ZONE, cam.x, cam.y, cam.z, 0.035, c[0], c[1], c[2], 0.8 * k);
    }
    r.add.beam(o.x, 1.2, o.z, o.x, 6, o.z, cam.x, cam.y, cam.z, 0.1, c[0], c[1], c[2], 0.26 * k);
    r.lights.add(o.x, 1, o.z, 5.5, c[0] * 0.6 * k, c[1] * 0.6 * k, c[2] * 0.6 * k);
  }
}
